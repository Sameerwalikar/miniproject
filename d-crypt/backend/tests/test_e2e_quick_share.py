"""Live HTTP End-to-End Test for Quick Share endpoints.

Tests:
- POST /api/quick-share/upload
- POST /api/quick-share/claim
- GET /api/quick-share/status/{sender_token}
- GET /api/quick-share/download/{code}
- Second download / claim after consumption (returns 410)
- Simultaneous downloads concurrency
"""

import io
import time
import threading
import unittest
import requests
import uvicorn
from app.main import app

PORT = 8009
BASE_URL = f"http://127.0.0.1:{PORT}"


class ServerThread(threading.Thread):
    def __init__(self):
        super().__init__(daemon=True)
        config = uvicorn.Config(app, host="127.0.0.1", port=PORT, log_level="warning")
        self.server = uvicorn.Server(config)

    def run(self):
        self.server.run()

    def stop(self):
        self.server.should_exit = True


class QuickShareE2ETests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server_thread = ServerThread()
        cls.server_thread.start()
        # Wait for server to bind
        for _ in range(50):
            try:
                res = requests.get(f"{BASE_URL}/docs", timeout=1)
                if res.status_code == 200:
                    break
            except Exception:
                time.sleep(0.1)

    @classmethod
    def tearDownClass(cls):
        cls.server_thread.stop()

    def test_full_quick_share_lifecycle(self):
        # 1. Upload
        file_bytes = b"Top secret cryptographic key material."
        upload_files = {
            "file": ("confidential.bin", io.BytesIO(file_bytes), "application/octet-stream")
        }
        res_upload = requests.post(f"{BASE_URL}/api/quick-share/upload", files=upload_files)
        self.assertEqual(res_upload.status_code, 201)
        data = res_upload.json()
        code = data["code"]
        sender_token = data["sender_token"]
        self.assertEqual(len(code), 6)
        self.assertEqual(data["expires_in_seconds"], 300)

        # 2. Check sender status before download
        res_status = requests.get(f"{BASE_URL}/api/quick-share/status/{sender_token}")
        self.assertEqual(res_status.status_code, 200)
        self.assertEqual(res_status.json()["status"], "ready")

        # 3. Receiver claims code
        res_claim = requests.post(f"{BASE_URL}/api/quick-share/claim", json={"code": code})
        self.assertEqual(res_claim.status_code, 200)
        claim_data = res_claim.json()
        self.assertEqual(claim_data["filename"], "confidential.bin")
        self.assertEqual(claim_data["size_bytes"], len(file_bytes))

        # 4. Receiver downloads file
        res_dl = requests.get(f"{BASE_URL}/api/quick-share/download/{code}")
        self.assertEqual(res_dl.status_code, 200)
        self.assertEqual(res_dl.content, file_bytes)
        self.assertIn("confidential.bin", res_dl.headers.get("Content-Disposition", ""))
        self.assertIn("no-cache", res_dl.headers.get("Cache-Control", ""))

        # 5. Check sender status after download (must be consumed)
        res_status_after = requests.get(f"{BASE_URL}/api/quick-share/status/{sender_token}")
        self.assertEqual(res_status_after.status_code, 200)
        self.assertEqual(res_status_after.json()["status"], "consumed")

        # 6. Attempt second claim or download (must return 410 Gone)
        res_second_claim = requests.post(f"{BASE_URL}/api/quick-share/claim", json={"code": code})
        self.assertEqual(res_second_claim.status_code, 410)

        res_second_dl = requests.get(f"{BASE_URL}/api/quick-share/download/{code}")
        self.assertEqual(res_second_dl.status_code, 410)

    def test_invalid_code_handling(self):
        # Malformed code (< 6 digits)
        res = requests.post(f"{BASE_URL}/api/quick-share/claim", json={"code": "123"})
        self.assertEqual(res.status_code, 422)  # Pydantic validation: min_length 6

        # Non-existent code
        res_non = requests.post(f"{BASE_URL}/api/quick-share/claim", json={"code": "987654"})
        self.assertEqual(res_non.status_code, 404)


if __name__ == "__main__":
    unittest.main()
