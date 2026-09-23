import urllib.request
import json

url = "http://localhost:8000/api/v1/prompts/analyze"
payload = {
    "prompt": (
        "Hello team, please process customer record: "
        "Name: Alex Johnson, Email: alex.johnson@corp.org, Phone: +91 98450 12345, "
        "Aadhaar Number: 1234 5678 9010, PAN: ABCDE1234F, "
        "Credit Card: 4532 0151 1283 0366, "
        "OpenAI API Key: sk-abcdefghijklmnopqrstuvwxyz123456, "
        "Server: 10.0.4.12, DB password is: SuperP@ssw0rd! "
        "Created on Jan 15, 2025."
    )
}

req = urllib.request.Request(
    url,
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json"}
)

try:
    with urllib.request.urlopen(req) as resp:
        status_code = resp.getcode()
        body = json.loads(resp.read().decode("utf-8"))
        print(f"HTTP Status: {status_code}")
        print("Response prompt_id:", body.get("prompt_id"))
        print("Response risk_score_before:", body.get("risk_score_before"))
        print("Total findings detected:", len(body.get("findings", [])))
        for f in body.get("findings", []):
            print(f" - [{f['id']}] {f['category']}: '{f['text']}' (conf: {f['confidence']}, action: {f['suggested_action']}, span: {f['start']}..{f['end']})")
except Exception as e:
    print("Error calling endpoint:", e)
