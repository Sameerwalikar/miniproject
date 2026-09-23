import urllib.request
import json

# 1. First call /api/v1/prompts/analyze
analyze_url = "http://localhost:8000/api/v1/prompts/analyze"
payload = {
    "prompt": (
        "Customer contact: email sameer@example.com, phone +91 98450 12345, "
        "Aadhaar: 1234 5678 9010, and AWS key AKIAIOSFODNN7EXAMPLE. "
        "Password is: MySecret123!"
    )
}

req = urllib.request.Request(
    analyze_url,
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"}
)

with urllib.request.urlopen(req) as resp:
    analyze_res = json.loads(resp.read().decode("utf-8"))

prompt_id = analyze_res["prompt_id"]
findings = analyze_res["findings"]
print("Analyze OK. prompt_id:", prompt_id)
print("Initial Risk Score:", analyze_res["risk_score_before"])
print(f"Detected {len(findings)} findings.")

# 2. Call /api/v1/prompts/secure with custom decisions
# We will:
# - mask EMAIL (f1)
# - drop PHONE (f2)
# - keep AADHAAR (f3)
# - mask API_KEY (f4)
# - omit SECRET (f5) -> should fallback to suggested_action ('mask')
secure_url = "http://localhost:8000/api/v1/prompts/secure"
secure_payload = {
    "prompt_id": prompt_id,
    "decisions": [
        {"finding_id": findings[0]["id"], "action": "mask"},
        {"finding_id": findings[1]["id"], "action": "drop"},
        {"finding_id": findings[2]["id"], "action": "keep"},
        {"finding_id": findings[3]["id"], "action": "mask"},
        # finding 4 omitted deliberately to verify fallback
    ]
}

req2 = urllib.request.Request(
    secure_url,
    data=json.dumps(secure_payload).encode("utf-8"),
    headers={"Content-Type": "application/json"}
)

with urllib.request.urlopen(req2) as resp2:
    secure_res = json.loads(resp2.read().decode("utf-8"))

print("\n--- SECURE ENDPOINT RESPONSE ---")
print(json.dumps(secure_res, indent=2))
print("Secured prompt string:")
print(secure_res["secured_prompt"])
