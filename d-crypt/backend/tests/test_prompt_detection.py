from app.prompts.detect import detector, validate_verhoeff, validate_luhn


def test_verhoeff_aadhaar():
    # 12345678901 with Verhoeff check digit 0 -> 123456789010
    assert validate_verhoeff("123456789010") is True
    assert validate_verhoeff("123456789012") is False
    assert validate_verhoeff("111122223334") is False


def test_luhn_credit_card():
    # Standard Luhn test card: 4532015112830366
    assert validate_luhn("4532015112830366") is True
    # Standard invalid card
    assert validate_luhn("4532015112830367") is False


def test_detector_layers():
    sample_text = (
        "User Sameer Walikar with email sameer@example.com and phone +91 98450 12345, "
        "Aadhaar 1234 5678 9010, PAN ABCDE1234F. "
        "API Key is sk-abcdefghijklmnopqrstuvwxyz123456. "
        "Server IP 192.168.1.50 and database password is: MySuperSecretPassword123! "
        "Created on Jan 15, 2025."
    )

    findings = detector.detect(sample_text)
    categories = {f["category"] for f in findings}

    assert "EMAIL" in categories
    assert "PHONE" in categories
    assert "AADHAAR" in categories
    assert "PAN" in categories
    assert "API_KEY" in categories
    assert "IP_ADDRESS" in categories
    assert "SECRET" in categories
    assert "DATE_TIME" in categories

    # Check finding contract
    for f in findings:
        assert "id" in f
        assert "category" in f
        assert "text" in f
        assert "start" in f
        assert "end" in f
        assert "confidence" in f
        assert "suggested_action" in f
        assert f["suggested_action"] in ["mask", "drop", "keep"]
        assert f["confidence"] in ["high", "medium", "low"]
        # Verify exact substring offset match
        assert sample_text[f["start"]:f["end"]] == f["text"]

    # Suggested action defaults check
    api_key_finding = next(f for f in findings if f["category"] == "API_KEY")
    assert api_key_finding["suggested_action"] == "mask"
    assert api_key_finding["confidence"] == "high"

    secret_finding = next(f for f in findings if f["category"] == "SECRET")
    assert secret_finding["suggested_action"] == "mask"
    assert secret_finding["text"] == "MySuperSecretPassword123!"

    date_finding = next(f for f in findings if f["category"] == "DATE_TIME")
    assert date_finding["suggested_action"] == "keep"

    # Risk score calculation
    risk_score = detector.calculate_risk_score(findings)
    assert 0 <= risk_score <= 100
    assert risk_score >= 100 # Has API_KEY which is 100 base score


def test_ip_vs_phone_regression():
    """
    Regression test:
    Confirm dotted-quad IPv4 strings (e.g. 192.168.1.105) are classified as IP_ADDRESS,
    never falsely claimed as PHONE numbers.
    Also test adjacent phone and IPv6 edge cases.
    """
    # 1. Isolated and context IP address
    text_ip = "Internal Server IP: 192.168.1.105"
    findings_ip = detector.detect(text_ip)
    assert len(findings_ip) == 1
    assert findings_ip[0]["category"] == "IP_ADDRESS"
    assert findings_ip[0]["text"] == "192.168.1.105"

    # 2. Coexistence of real phone number and IP address in the same text
    text_both = "Contact admin at +91 98450 12345 regarding gateway at 192.168.1.105."
    findings_both = detector.detect(text_both)
    cats = {f["category"]: f["text"] for f in findings_both}
    assert "PHONE" in cats
    assert cats["PHONE"] == "+91 98450 12345"
    assert "IP_ADDRESS" in cats
    assert cats["IP_ADDRESS"] == "192.168.1.105"

    # 3. IPv6 address test
    text_ipv6 = "Server IPv6 is 2001:0db8:85a3:0000:0000:8a2e:0370:7334."
    findings_ipv6 = detector.detect(text_ipv6)
    assert any(f["category"] == "IP_ADDRESS" and f["text"] == "2001:0db8:85a3:0000:0000:8a2e:0370:7334" for f in findings_ipv6)


if __name__ == "__main__":
    test_verhoeff_aadhaar()
    test_luhn_credit_card()
    test_detector_layers()
    test_ip_vs_phone_regression()
    print("All unit tests passed successfully!")
