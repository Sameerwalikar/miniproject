import uuid
from typing import List, Literal, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.prompts.detect import detector
from app.prompts.storage import prompt_session_store

router = APIRouter()


class FindingItem(BaseModel):
    id: str = Field(..., description="Unique finding identifier, e.g. f1, f2")
    category: str = Field(..., description="Finding category (e.g. AADHAAR, PHONE, EMAIL, API_KEY, etc.)")
    text: str = Field(..., description="Exact matched substring")
    start: int = Field(..., description="Starting character offset in the original prompt")
    end: int = Field(..., description="Ending character offset in the original prompt")
    confidence: Literal["high", "medium", "low", "ambiguous"] = Field(..., description="Confidence level")
    suggested_action: Literal["mask", "drop", "keep"] = Field(..., description="Recommended handling action")


class PromptAnalyzeRequest(BaseModel):
    prompt: str = Field(..., description="Raw prompt text to analyze")


class PromptAnalyzeResponse(BaseModel):
    prompt_id: str = Field(..., description="Generated temporary session id (UUID4)")
    original_prompt: str = Field(..., description="The raw prompt string that was analyzed")
    findings: List[FindingItem] = Field(..., description="Detected privacy/PII findings")
    risk_score_before: int = Field(..., ge=0, le=100, description="Computed risk score before redaction (0-100)")


class DecisionItem(BaseModel):
    finding_id: str = Field(..., description="ID of finding being decided on, e.g. f1")
    action: Literal["mask", "drop", "keep"] = Field(..., description="Decision action")


class PromptSecureRequest(BaseModel):
    prompt_id: str = Field(..., description="UUID4 session identifier returned from analyze step")
    decisions: Optional[List[DecisionItem]] = Field(default=None, description="User decisions for findings")


class SummaryModel(BaseModel):
    masked: int
    dropped: int
    kept: int


class DiffModel(BaseModel):
    original: str
    secured: str
    findings: List[Dict[str, Any]]


class PromptSecureResponse(BaseModel):
    secured_prompt: str
    risk_score_before: int
    risk_score_after: int
    summary: SummaryModel
    diff: DiffModel


def _clean_dropped_text(text: str) -> str:
    """Clean up dangling punctuation and spaces after spans are dropped."""
    import re
    # Collapse multiple consecutive spaces or tabs
    text = re.sub(r'[ \t]+', ' ', text)
    # Remove space before punctuation
    text = re.sub(r'\s+([,.:;?!])', r'\1', text)
    # Deduplicate repeated commas (e.g. "a,, b" -> "a, b")
    text = re.sub(r',(\s*,)+', ',', text)
    # Clean dangling "and/or" before punctuation (e.g. "and ," -> ",")
    text = re.sub(r'(?i)\b(?:and|or)\s*([,.:;?!])', r'\1', text)
    # Clean dangling comma before "and/or" (e.g. ", and" when items before were dropped)
    lines = []
    for line in text.split('\n'):
        l = line.strip()
        # Strip lone leading/trailing comma or 'and'/'or' left dangling by removal
        l = re.sub(r'^[,\s]+', '', l)
        l = re.sub(r'(?i)^(?:and|or)\s+', '', l)
        l = re.sub(r'[, \t]+$', '', l)
        l = re.sub(r'(?i)\s+(?:and|or)$', '', l)
        lines.append(l)
    return '\n'.join(lines)


@router.post(
    "/analyze",
    response_model=PromptAnalyzeResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze prompt for PII and secrets",
)
async def analyze_prompt(request: PromptAnalyzeRequest):
    if not request.prompt or not request.prompt.strip():
        # Handle empty prompt
        prompt_id = str(uuid.uuid4())
        prompt_session_store.save_prompt(prompt_id, request.prompt, [])
        return PromptAnalyzeResponse(
            prompt_id=prompt_id,
            original_prompt=request.prompt,
            findings=[],
            risk_score_before=0,
        )

    try:
        findings = detector.detect(request.prompt)
        risk_score = detector.calculate_risk_score(findings)
        prompt_id = str(uuid.uuid4())

        # Save to in-memory session store so subsequent transform calls can reference it
        prompt_session_store.save_prompt(prompt_id, request.prompt, findings)

        return PromptAnalyzeResponse(
            prompt_id=prompt_id,
            original_prompt=request.prompt,
            findings=findings,
            risk_score_before=risk_score,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error analyzing prompt: {str(e)}"
        )


@router.post(
    "/secure",
    response_model=PromptSecureResponse,
    status_code=status.HTTP_200_OK,
    summary="Secure prompt according to user decisions",
)
async def secure_prompt(request: PromptSecureRequest):
    # 1. Check if prompt_id exists in PromptSessionStore (not found or TTL-expired)
    session_data = prompt_session_store.get_prompt(request.prompt_id)
    if not session_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Prompt session '{request.prompt_id}' not found or expired. Please re-analyze."
        )

    original_prompt = session_data.get("original_prompt", "")
    stored_findings = session_data.get("findings", [])
    stored_finding_map = {f["id"]: f for f in stored_findings}

    # 2. Cross-check finding_ids in decisions against stored findings
    decision_map = {}
    if request.decisions:
        invalid_ids = []
        for d in request.decisions:
            if d.finding_id not in stored_finding_map:
                invalid_ids.append(d.finding_id)
            else:
                decision_map[d.finding_id] = d.action

        if invalid_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid finding_id(s) provided: {invalid_ids}. Must match findings from analyze step."
            )

    # 3. For any finding without an explicit decision, fall back to suggested_action
    resolved_edits = []
    summary_counts = {"masked": 0, "dropped": 0, "kept": 0}
    kept_findings = []

    action_to_summary_key = {
        "mask": "masked",
        "drop": "dropped",
        "keep": "kept",
    }

    for f in stored_findings:
        fid = f["id"]
        action = decision_map.get(fid, f.get("suggested_action", "mask"))
        if action not in action_to_summary_key:
            action = "mask"

        summary_counts[action_to_summary_key[action]] += 1
        if action == "keep":
            kept_findings.append(f)

        resolved_edits.append({
            "finding": f,
            "action": action,
            "start": f["start"],
            "end": f["end"],
            "category": f.get("category", ""),
        })

    # Critical implementation detail:
    # Edits are sorted by start offset DESCENDING and applied back-to-front.
    # Applying left-to-right shifts string lengths and invalidates subsequent offsets, corrupting text.
    resolved_edits.sort(key=lambda x: x["start"], reverse=True)

    secured_prompt = original_prompt
    has_drops = False

    for edit in resolved_edits:
        action = edit["action"]
        start = edit["start"]
        end = edit["end"]
        category = edit["category"]

        if action == "keep":
            continue
        elif action == "mask":
            placeholder = f"[{category}]"
            secured_prompt = secured_prompt[:start] + placeholder + secured_prompt[end:]
        elif action == "drop":
            has_drops = True
            secured_prompt = secured_prompt[:start] + secured_prompt[end:]

    if has_drops:
        secured_prompt = _clean_dropped_text(secured_prompt)

    # Compute risk scores
    risk_score_before = detector.calculate_risk_score(stored_findings)
    risk_score_after = detector.calculate_risk_score(kept_findings)

    return PromptSecureResponse(
        secured_prompt=secured_prompt,
        risk_score_before=risk_score_before,
        risk_score_after=risk_score_after,
        summary=SummaryModel(
            masked=summary_counts["masked"],
            dropped=summary_counts["dropped"],
            kept=summary_counts["kept"],
        ),
        diff=DiffModel(
            original=original_prompt,
            secured=secured_prompt,
            findings=stored_findings,
        )
    )
