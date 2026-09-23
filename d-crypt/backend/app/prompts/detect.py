import re
from typing import List, Dict, Any, Optional
import uuid

# --- Verhoeff Algorithm for Aadhaar ---
VERHOEFF_D = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
    [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
    [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
    [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
    [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
    [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
]

VERHOEFF_P = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
    [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
    [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
    [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
    [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
]

VERHOEFF_INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9]

def validate_verhoeff(num_str: str) -> bool:
    digits = [int(c) for c in num_str if c.isdigit()]
    if len(digits) != 12:
        return False
    # Verhoeff checksum calculation: sum should end with check digit 0
    c = 0
    for i, item in enumerate(reversed(digits)):
        c = VERHOEFF_D[c][VERHOEFF_P[i % 8][item]]
    return c == 0

# --- Luhn Algorithm for Credit Card ---
def validate_luhn(num_str: str) -> bool:
    digits = [int(c) for c in num_str if c.isdigit()]
    if len(digits) < 13 or len(digits) > 19:
        return False
    checksum = 0
    reverse_digits = digits[::-1]
    for i, d in enumerate(reverse_digits):
        if i % 2 == 1:
            d = d * 2
            if d > 9:
                d -= 9
        checksum += d
    return checksum % 10 == 0

# --- Risk Weight Table ---
CATEGORY_RISK_WEIGHTS: Dict[str, int] = {
    "API_KEY": 100,
    "SECRET": 95,
    "AADHAAR": 90,
    "CREDIT_CARD": 85,
    "PAN": 80,
    "JWT": 75,
    "PHONE": 60,
    "EMAIL": 50,
    "IP_ADDRESS": 40,
    "PERSON": 30,
    "DATE_TIME": 20,
    "LOC": 20,
    "ORG": 20,
}

CONFIDENCE_WEIGHT_MULTIPLIER = {
    "high": 1.0,
    "medium": 0.8,
    "low": 0.5,
    "ambiguous": 0.4,
}

# --- Optional phonenumbers import ---
try:
    import phonenumbers
    PHONENUMBERS_AVAILABLE = True
except ImportError:
    PHONENUMBERS_AVAILABLE = False

# --- Optional spaCy / Presidio import ---
try:
    import presidio_analyzer
    PRESIDIO_AVAILABLE = True
except ImportError:
    PRESIDIO_AVAILABLE = False

try:
    import spacy
    SPACY_AVAILABLE = True
except ImportError:
    SPACY_AVAILABLE = False


class RawFinding:
    def __init__(
        self,
        category: str,
        text: str,
        start: int,
        end: int,
        confidence: str,
        layer: int
    ):
        self.category = category
        self.text = text
        self.start = start
        self.end = end
        self.confidence = confidence
        self.layer = layer

    def to_dict(self, finding_id: str) -> Dict[str, Any]:
        return {
            "id": finding_id,
            "category": self.category,
            "text": self.text,
            "start": self.start,
            "end": self.end,
            "confidence": self.confidence,
            "suggested_action": self.get_suggested_action(),
        }

    def get_suggested_action(self) -> str:
        # Suggested-action defaults:
        # High-confidence structured categories (API_KEY, AADHAAR, CREDIT_CARD, PAN, SECRET) -> "mask"
        # PERSON and other NLP-only categories -> "keep"
        # Everything else -> "mask"
        high_conf_structured = {"API_KEY", "AADHAAR", "CREDIT_CARD", "PAN", "SECRET"}
        nlp_only = {"PERSON", "LOC", "ORG", "DATE_TIME"}

        if self.category in high_conf_structured and self.confidence == "high":
            return "mask"
        elif self.category in high_conf_structured:
            return "mask"
        elif self.category in nlp_only:
            return "keep"
        else:
            return "mask"


class LayeredPromptDetector:
    def __init__(self):
        # Compiled regexes for Layer 1
        self.email_regex = re.compile(r'[\w.+-]+@[\w-]+\.[\w.-]+')
        self.aadhaar_regex = re.compile(r'\b\d{4}\s?\d{4}\s?\d{4}\b')
        self.pan_regex = re.compile(r'\b[A-Z]{5}[0-9]{4}[A-Z]\b')
        
        # API Keys / secrets patterns
        # sk-[a-zA-Z0-9]{20,}, AKIA[0-9A-Z]{16}, ghp_[a-zA-Z0-9]{36}, sk_live_/pk_live_
        self.api_key_regex = re.compile(
            r'\b(?:sk-[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{36}|(?:sk|pk)_live_[a-zA-Z0-9]+)\b'
        )

        # Credit card digit-group pattern
        self.credit_card_regex = re.compile(r'\b(?:\d{4}[-\s]?){3}\d{4}\b|\b\d{13,19}\b')

        # IP address (IPv4 and IPv6)
        self.ipv4_regex = re.compile(
            r'\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b'
        )
        self.ipv6_regex = re.compile(
            r'\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b'
        )

        # JWT regex
        self.jwt_regex = re.compile(
            r'\beyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\b'
        )

        # Context-keyword heuristic for Layer 2:
        # Near labeling phrase: password|secret|key|token|pin within small word-distance of '=', ':', or 'is'
        self.context_secret_regex = re.compile(
            r'(?i)\b(?:password|secret|key|token|pin)\b(?:\s+\w+){0,3}?\s*(?:=|:|\bis\b(?:\s*:)?)?\s*["\']?([a-zA-Z0-9_\-!@#$%^&*+=?~]{4,})["\']?'
        )

        # Date-time patterns for Layer 3 fallback
        self.date_regex = re.compile(
            r'\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4})\b',
            re.IGNORECASE
        )

    def detect(self, text: str) -> List[Dict[str, Any]]:
        raw_findings: List[RawFinding] = []

        # --- LAYER 1: Regex & Checksums ---
        # 1. Email
        for m in self.email_regex.finditer(text):
            raw_findings.append(RawFinding("EMAIL", m.group(), m.start(), m.end(), "high", layer=1))

        # 2. Aadhaar with Verhoeff
        for m in self.aadhaar_regex.finditer(text):
            val = m.group()
            clean_digits = re.sub(r'\s+', '', val)
            if len(clean_digits) == 12 and validate_verhoeff(clean_digits):
                raw_findings.append(RawFinding("AADHAAR", val, m.start(), m.end(), "high", layer=1))

        # 3. PAN
        for m in self.pan_regex.finditer(text):
            raw_findings.append(RawFinding("PAN", m.group(), m.start(), m.end(), "high", layer=1))

        # 4. API Keys (vendor-specific) -> confidence "high" always
        for m in self.api_key_regex.finditer(text):
            raw_findings.append(RawFinding("API_KEY", m.group(), m.start(), m.end(), "high", layer=1))

        # 5. Credit Card with Luhn validation
        for m in self.credit_card_regex.finditer(text):
            val = m.group()
            clean_digits = re.sub(r'[\s-]+', '', val)
            if validate_luhn(clean_digits):
                # Don't flag if it's already an Aadhaar match
                raw_findings.append(RawFinding("CREDIT_CARD", val, m.start(), m.end(), "high", layer=1))

        # 6. IP Addresses
        ip_spans = []
        for m in self.ipv4_regex.finditer(text):
            raw_findings.append(RawFinding("IP_ADDRESS", m.group(), m.start(), m.end(), "high", layer=1))
            ip_spans.append((m.start(), m.end()))
        for m in self.ipv6_regex.finditer(text):
            raw_findings.append(RawFinding("IP_ADDRESS", m.group(), m.start(), m.end(), "high", layer=1))
            ip_spans.append((m.start(), m.end()))

        # 7. JWT
        for m in self.jwt_regex.finditer(text):
            raw_findings.append(RawFinding("JWT", m.group(), m.start(), m.end(), "high", layer=1))

        # 8. Phone numbers using phonenumbers library
        # Explicitly exclude spans already claimed by confirmed IP_ADDRESS matches
        # and use STRICT_GROUPING for region "IN" to prevent dotted-quad IPs from matching as phone numbers.
        if PHONENUMBERS_AVAILABLE:
            for region in ["IN", None]:
                try:
                    leniency = (
                        phonenumbers.Leniency.STRICT_GROUPING
                        if region == "IN"
                        else phonenumbers.Leniency.VALID
                    )
                    for match in phonenumbers.PhoneNumberMatcher(text, region, leniency=leniency):
                        # Verify span does not overlap any confirmed IP address span
                        m_start, m_end = match.start, match.end
                        overlaps_ip = any(
                            (m_start < ip_end and m_end > ip_start)
                            for ip_start, ip_end in ip_spans
                        )
                        if overlaps_ip:
                            continue

                        num = match.number
                        if phonenumbers.is_valid_number(num):
                            raw_findings.append(
                                RawFinding(
                                    "PHONE",
                                    match.raw_string,
                                    m_start,
                                    m_end,
                                    "high",
                                    layer=1
                                )
                            )
                except Exception:
                    pass

        # --- LAYER 2: Context-Keyword Heuristic ---
        # Detect unstructured secrets (e.g. passwords like "Tr0ub4dor&3") near label
        for m in self.context_secret_regex.finditer(text):
            secret_val = m.group(1)
            # Find the exact span of secret_val within the match
            start_offset = m.start(1)
            end_offset = m.end(1)
            raw_findings.append(
                RawFinding("SECRET", secret_val, start_offset, end_offset, "high", layer=2)
            )

        # --- LAYER 3: NLP / Named Entity Recognition ---
        # If Presidio or spaCy is available, run them; otherwise run graceful patterns
        nlp_processed = False
        if PRESIDIO_AVAILABLE:
            try:
                analyzer = presidio_analyzer.AnalyzerEngine()
                results = analyzer.analyze(text=text, language='en')
                for res in results:
                    cat = res.entity_type
                    if cat in ["PERSON", "LOCATION", "ORGANIZATION", "DATE_TIME"]:
                        mapped_cat = "LOC" if cat == "LOCATION" else ("ORG" if cat == "ORGANIZATION" else cat)
                        matched_text = text[res.start:res.end]
                        # Extension point for a future batched model-escalation pass for ambiguous/uncertain NER findings
                        if res.score > 0.8:
                            conf = "high"
                        elif res.score > 0.5:
                            conf = "medium"
                        elif res.score > 0.3:
                            conf = "low"
                        else:
                            conf = "ambiguous"
                        raw_findings.append(
                            RawFinding(mapped_cat, matched_text, res.start, res.end, conf, layer=3)
                        )
                nlp_processed = True
            except Exception:
                pass

        if not nlp_processed and SPACY_AVAILABLE:
            try:
                import spacy
                nlp = spacy.load("en_core_web_sm")
                doc = nlp(text)
                for ent in doc.ents:
                    if ent.label_ in ["PERSON", "GPE", "LOC", "ORG", "DATE", "TIME"]:
                        cat = "PERSON" if ent.label_ == "PERSON" else ("LOC" if ent.label_ in ["GPE", "LOC"] else ("ORG" if ent.label_ == "ORG" else "DATE_TIME"))
                        raw_findings.append(
                            RawFinding(cat, ent.text, ent.start_char, ent.end_char, "medium", layer=3)
                        )
                nlp_processed = True
            except Exception:
                pass

        if not nlp_processed:
            # Fallback for DATE_TIME and basic PERSON context if spaCy not available
            for m in self.date_regex.finditer(text):
                raw_findings.append(
                    RawFinding("DATE_TIME", m.group(), m.start(), m.end(), "medium", layer=3)
                )

        # --- LAYER 4: Merge & Deduplicate Overlapping Spans ---
        merged = self._merge_and_deduplicate(raw_findings)

        # Format into final contract shape with sequential IDs (f1, f2, ...)
        formatted_findings = []
        for i, item in enumerate(merged, start=1):
            formatted_findings.append(item.to_dict(f"f{i}"))

        return formatted_findings

    def _merge_and_deduplicate(self, findings: List[RawFinding]) -> List[RawFinding]:
        if not findings:
            return []

        # Sort findings by start offset ascending, then by span length descending
        # Priorities for confidence: high > medium > low > ambiguous
        conf_priority = {"high": 3, "medium": 2, "low": 1, "ambiguous": 0}

        # Deduplicate exact identical spans & categories first
        unique_findings = []
        seen = set()
        for f in findings:
            key = (f.start, f.end, f.category, f.text)
            if key not in seen:
                seen.add(key)
                unique_findings.append(f)

        # Sort by start asc, end desc
        unique_findings.sort(key=lambda x: (x.start, -x.end))

        merged: List[RawFinding] = []

        for candidate in unique_findings:
            if not merged:
                merged.append(candidate)
                continue

            last = merged[-1]

            # Check overlap: candidate.start < last.end
            if candidate.start < last.end:
                # Spans overlap: decide winner
                # 1. Higher confidence wins
                last_conf = conf_priority.get(last.confidence, 1)
                cand_conf = conf_priority.get(candidate.confidence, 1)

                if cand_conf > last_conf:
                    # Candidate wins
                    merged[-1] = candidate
                elif cand_conf < last_conf:
                    # Last wins, skip candidate
                    continue
                else:
                    # Equal confidence:
                    # 1. Prioritize lower layer number (Layer 1 deterministic > Layer 2 heuristic > Layer 3 NLP)
                    if candidate.layer < last.layer:
                        merged[-1] = candidate
                    elif candidate.layer > last.layer:
                        continue
                    else:
                        # Prefer structurally distinctive, unambiguous patterns (like IP_ADDRESS with exact octet ranges)
                        # over broader digit patterns like PHONE when both are Layer 1 with equal confidence.
                        structured_prio = {
                            "API_KEY": 6,
                            "SECRET": 5,
                            "AADHAAR": 5,
                            "CREDIT_CARD": 5,
                            "PAN": 5,
                            "IP_ADDRESS": 4,
                            "JWT": 4,
                            "PHONE": 3,
                            "EMAIL": 3,
                        }
                        last_struct = structured_prio.get(last.category, 1)
                        cand_struct = structured_prio.get(candidate.category, 1)

                        if cand_struct > last_struct:
                            merged[-1] = candidate
                        elif cand_struct < last_struct:
                            continue
                        else:
                            # Tie break by span length
                            if (candidate.end - candidate.start) > (last.end - last.start):
                                merged[-1] = candidate
                            else:
                                continue
            else:
                merged.append(candidate)

        return merged

    @staticmethod
    def calculate_risk_score(findings: List[Dict[str, Any]]) -> int:
        """
        Calculate an overall risk score (0-100) based on detected findings.
        Takes the highest risk weight of detected categories, with modest incremental additions
        for multiple sensitive findings, capped at 100.
        """
        if not findings:
            return 0

        scores = []
        for f in findings:
            cat = f.get("category", "")
            base_weight = CATEGORY_RISK_WEIGHTS.get(cat, 20)
            conf = f.get("confidence", "medium")
            multiplier = CONFIDENCE_WEIGHT_MULTIPLIER.get(conf, 0.8)
            scores.append(base_weight * multiplier)

        if not scores:
            return 0

        max_score = max(scores)
        additional_score = (sum(scores) - max_score) * 0.15
        return min(100, int(round(max_score + additional_score)))


# Global detector instance
detector = LayeredPromptDetector()
