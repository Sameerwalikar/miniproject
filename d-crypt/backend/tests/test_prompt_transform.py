from app.prompts.detect import detector
from app.prompts.storage import prompt_session_store
from app.routers.prompts import (
    secure_prompt,
    PromptSecureRequest,
    DecisionItem,
    _clean_dropped_text
)
from fastapi import HTTPException


def test_multiple_findings_and_offsets_descending():
    """
    Test 1 & 2: Multiple findings transformed correctly.
    Verifies that back-to-front replacement produces the exact expected string without shifting/offset corruption.
    """
    prompt = "Contact Alice at alice@example.com, phone +91 98450 12345, pin 1234."
    # Offsets in prompt:
    # "alice@example.com" -> start: 17, end: 34 (len 17) -> replace with [EMAIL] (len 7, diff -10)
    # "+91 98450 12345"   -> start: 42, end: 57 (len 15) -> replace with [PHONE] (len 7, diff -8)
    # "1234"             -> start: 63, end: 67 (len 4)  -> replace with [SECRET] (len 8, diff +4)

    prompt_id = "test-session-1"
    findings = [
        {"id": "f1", "category": "EMAIL", "text": "alice@example.com", "start": 17, "end": 34, "confidence": "high", "suggested_action": "mask"},
        {"id": "f2", "category": "PHONE", "text": "+91 98450 12345", "start": 42, "end": 57, "confidence": "high", "suggested_action": "mask"},
        {"id": "f3", "category": "SECRET", "text": "1234", "start": 63, "end": 67, "confidence": "high", "suggested_action": "mask"},
    ]
    prompt_session_store.save_prompt(prompt_id, prompt, findings)

    # Naive left-to-right replacement would have replaced:
    # 17..34 -> "[EMAIL]" (shortens string by 10)
    # next edit at 42..57 would now hit the wrong characters!
    # Back-to-front starts at 63..67, then 42..57, then 17..34.

    req = PromptSecureRequest(
        prompt_id=prompt_id,
        decisions=[
            DecisionItem(finding_id="f1", action="mask"),
            DecisionItem(finding_id="f2", action="mask"),
            DecisionItem(finding_id="f3", action="mask"),
        ]
    )

    import asyncio
    res = asyncio.run(secure_prompt(req))
    expected = "Contact Alice at [EMAIL], phone [PHONE], pin [SECRET]."
    assert res.secured_prompt == expected
    assert res.summary.masked == 3
    assert res.summary.dropped == 0
    assert res.summary.kept == 0


def test_drop_whitespace_and_punctuation_cleanup():
    """
    Test 3: Drop leaving clean whitespace/punctuation.
    Tests drop at start of sentence, mid-sentence, and line-end.
    """
    # 1. Drop at start of sentence
    p1 = "Alex, please submit the report."
    # "Alex" starts at 0, end: 4
    # Dropping "Alex" leaves ", please submit the report." -> cleaned to "please submit the report."
    f1 = [{"id": "f1", "category": "PERSON", "text": "Alex", "start": 0, "end": 4, "confidence": "high", "suggested_action": "mask"}]
    prompt_session_store.save_prompt("test-drop-1", p1, f1)

    import asyncio
    res1 = asyncio.run(secure_prompt(PromptSecureRequest(
        prompt_id="test-drop-1",
        decisions=[DecisionItem(finding_id="f1", action="drop")]
    )))
    assert res1.secured_prompt == "please submit the report."

    # 2. Drop mid-sentence with commas and spaces
    p2 = "Include items: email test@example.com, and phone +91 98450 12345 in database."
    # Let's drop both email and phone
    f2 = [
        {"id": "f1", "category": "EMAIL", "text": "test@example.com", "start": 21, "end": 37, "confidence": "high", "suggested_action": "mask"},
        {"id": "f2", "category": "PHONE", "text": "+91 98450 12345", "start": 49, "end": 64, "confidence": "high", "suggested_action": "mask"},
    ]
    prompt_session_store.save_prompt("test-drop-2", p2, f2)
    res2 = asyncio.run(secure_prompt(PromptSecureRequest(
        prompt_id="test-drop-2",
        decisions=[
            DecisionItem(finding_id="f1", action="drop"),
            DecisionItem(finding_id="f2", action="drop"),
        ]
    )))
    assert "  " not in res2.secured_prompt
    assert ",," not in res2.secured_prompt
    assert res2.summary.dropped == 2


def test_unknown_finding_id_returns_422():
    """Test 4: Unknown finding_id in decisions raises 422 with invalid ids named."""
    prompt_id = "test-session-422"
    prompt_session_store.save_prompt(prompt_id, "Some text", [
        {"id": "f1", "category": "EMAIL", "text": "a@b.com", "start": 0, "end": 7, "confidence": "high", "suggested_action": "mask"}
    ])

    req = PromptSecureRequest(
        prompt_id=prompt_id,
        decisions=[
            DecisionItem(finding_id="f1", action="mask"),
            DecisionItem(finding_id="f999", action="drop"),
            DecisionItem(finding_id="finvalid", action="keep")
        ]
    )

    import asyncio
    try:
        asyncio.run(secure_prompt(req))
        assert False, "Should have raised HTTPException"
    except HTTPException as exc:
        assert exc.status_code == 422
        assert "f999" in exc.detail
        assert "finvalid" in exc.detail


def test_unknown_prompt_id_returns_404():
    """Test 5: prompt_id not found / expired returns 404."""
    req = PromptSecureRequest(
        prompt_id="non-existent-session-id",
        decisions=[]
    )

    import asyncio
    try:
        asyncio.run(secure_prompt(req))
        assert False, "Should have raised HTTPException"
    except HTTPException as exc:
        assert exc.status_code == 404
        assert "not found or expired" in exc.detail


def test_omitted_decision_falls_back_to_suggested_action():
    """Test 6: Finding omitted from decisions falls back to its suggested_action."""
    prompt = "Data: key sk-123456789012345678901234 and date Jan 15, 2025."
    # f1: API_KEY suggested_action = "mask"
    # f2: DATE_TIME suggested_action = "keep"
    f1 = {"id": "f1", "category": "API_KEY", "text": "sk-123456789012345678901234", "start": 10, "end": 37, "confidence": "high", "suggested_action": "mask"}
    f2 = {"id": "f2", "category": "DATE_TIME", "text": "Jan 15, 2025", "start": 47, "end": 59, "confidence": "medium", "suggested_action": "keep"}
    prompt_id = "test-fallback-session"
    prompt_session_store.save_prompt(prompt_id, prompt, [f1, f2])

    import asyncio
    # decisions is None or empty list
    res = asyncio.run(secure_prompt(PromptSecureRequest(prompt_id=prompt_id, decisions=[])))
    assert res.summary.masked == 1
    assert res.summary.kept == 1
    assert "[API_KEY]" in res.secured_prompt
    assert "Jan 15, 2025" in res.secured_prompt


def test_risk_score_after_math():
    """
    Test 7: risk_score_after math is correct for a mix of keep/mask/drop.
    Only 'keep' findings contribute to risk_score_after.
    """
    prompt = "API key sk-123456789012345678901234, email test@corp.com, phone +91 98450 12345."
    findings = [
        {"id": "f1", "category": "API_KEY", "text": "sk-123456789012345678901234", "start": 8, "end": 35, "confidence": "high", "suggested_action": "mask"},
        {"id": "f2", "category": "EMAIL", "text": "test@corp.com", "start": 43, "end": 56, "confidence": "high", "suggested_action": "mask"},
        {"id": "f3", "category": "PHONE", "text": "+91 98450 12345", "start": 64, "end": 79, "confidence": "high", "suggested_action": "mask"},
    ]
    prompt_id = "test-risk-math"
    prompt_session_store.save_prompt(prompt_id, prompt, findings)

    # 1. If all are masked/dropped, risk_score_after should be 0
    import asyncio
    res_masked = asyncio.run(secure_prompt(PromptSecureRequest(
        prompt_id=prompt_id,
        decisions=[
            DecisionItem(finding_id="f1", action="mask"),
            DecisionItem(finding_id="f2", action="drop"),
            DecisionItem(finding_id="f3", action="mask"),
        ]
    )))
    assert res_masked.risk_score_before > 0
    assert res_masked.risk_score_after == 0

    # 2. If API_KEY is masked and PHONE is kept, risk_score_after reflects only PHONE
    res_phone_kept = asyncio.run(secure_prompt(PromptSecureRequest(
        prompt_id=prompt_id,
        decisions=[
            DecisionItem(finding_id="f1", action="mask"),
            DecisionItem(finding_id="f2", action="mask"),
            DecisionItem(finding_id="f3", action="keep"),
        ]
    )))
    expected_phone_score = detector.calculate_risk_score([findings[2]])
    assert res_phone_kept.risk_score_after == expected_phone_score
    assert res_phone_kept.risk_score_after < res_phone_kept.risk_score_before


if __name__ == "__main__":
    test_multiple_findings_and_offsets_descending()
    test_drop_whitespace_and_punctuation_cleanup()
    test_unknown_finding_id_returns_422()
    test_unknown_prompt_id_returns_404()
    test_omitted_decision_falls_back_to_suggested_action()
    test_risk_score_after_math()
    print("All 7 transform unit tests passed successfully!")
