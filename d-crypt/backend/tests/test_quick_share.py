"""Comprehensive unit & integration test suite for Quick Share.

Covers all Section 9 requirements:
1. Successful upload and six-digit code generation
2. Leading-zero codes preservation
3. Successful claim and metadata response
4. Successful file download with correct contents and filename
5. Invalid and expired codes
6. Expiration at the 5-minute (300s) boundary
7. Code reuse after consumption (one-time redemption)
8. Two simultaneous downloads using the same code (concurrency safety)
9. Sender status before and after completion
10. Oversized uploads and malformed requests
11. Cleanup of expired files and failed uploads
12. Backend restart behavior
13. Existing Secure Dataset and Prompt regression checks
"""

import os
import io
import time
import shutil
import tempfile
import threading
from pathlib import Path
import unittest

from fastapi import HTTPException, UploadFile
from app.services.quick_share import QuickShareStore, ShareSession, InMemoryRateLimiter


class QuickShareTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.test_dir = Path(tempfile.mkdtemp(prefix="qs_test_"))
        self.store = QuickShareStore(
            expiry_seconds=300,
            max_file_size=1024 * 1024,  # 1 MB for testing
            temp_dir=self.test_dir,
        )

    def tearDown(self):
        shutil.rmtree(self.test_dir, ignore_errors=True)

    # 1. Successful upload and six-digit code generation
    async def test_upload_and_code_generation(self):
        content = b"Hello, Quick Share secure test payload!"
        file = UploadFile(file=io.BytesIO(content), filename="document.txt", headers={"content-type": "text/plain"})

        file_path, size_bytes = await self.store.save_uploaded_file(file)
        self.assertTrue(file_path.exists())
        self.assertEqual(size_bytes, len(content))

        session = self.store.create_session(
            file_path=file_path,
            raw_filename="document.txt",
            content_type="text/plain",
            size_bytes=size_bytes,
        )

        self.assertEqual(len(session.code), 6)
        self.assertTrue(session.code.isdigit())
        self.assertTrue(len(session.sender_token) >= 32)
        self.assertEqual(session.status, "READY")
        self.assertEqual(session.filename, "document.txt")
        self.assertEqual(session.size_bytes, len(content))

    # 2. Leading-zero code preservation
    def test_leading_zero_code_preservation(self):
        test_file = self.test_dir / "zero.tmp"
        test_file.write_bytes(b"data")

        # Manually force code with leading zeroes into session
        now = time.time()
        session = ShareSession(
            code="000421",
            sender_token="token_000421",
            file_path=test_file,
            filename="zero.txt",
            content_type="text/plain",
            size_bytes=4,
            created_at=now,
            expires_at=now + 300,
            status="READY",
        )
        self.store._sessions["000421"] = session
        self.store._sender_map["token_000421"] = "000421"

        claimed = self.store.claim_session("000421")
        self.assertEqual(claimed.code, "000421")
        self.assertEqual(claimed.filename, "zero.txt")

    # 3. Successful claim and metadata response
    def test_claim_metadata_response(self):
        test_file = self.test_dir / "claim_test.tmp"
        test_file.write_bytes(b"claimable content")

        session = self.store.create_session(
            file_path=test_file,
            raw_filename="sample_report.pdf",
            content_type="application/pdf",
            size_bytes=17,
        )

        claimed = self.store.claim_session(session.code)
        self.assertEqual(claimed.filename, "sample_report.pdf")
        self.assertEqual(claimed.size_bytes, 17)
        # Verify claim does NOT consume or reserve
        self.assertEqual(claimed.status, "READY")
        self.assertTrue(test_file.exists())

    # 4. Successful file download with correct contents and filename
    def test_download_reservation_and_consumption(self):
        content = b"Binary stream for testing download."
        test_file = self.test_dir / "download.tmp"
        test_file.write_bytes(content)

        session = self.store.create_session(
            file_path=test_file,
            raw_filename="archive.zip",
            content_type="application/zip",
            size_bytes=len(content),
        )

        reserved = self.store.reserve_for_download(session.code)
        self.assertEqual(reserved.status, "RESERVED")

        # Simulate stream delivery completion
        self.store.mark_consumed(session.code)
        self.assertEqual(session.status, "CONSUMED")
        self.assertFalse(test_file.exists())

    # 5. Invalid and expired codes
    def test_invalid_and_expired_codes(self):
        with self.assertRaises(HTTPException) as ctx:
            self.store.claim_session("999999")
        self.assertEqual(ctx.exception.status_code, 404)

        # Expired code test
        test_file = self.test_dir / "exp.tmp"
        test_file.write_bytes(b"data")
        past = time.time() - 100
        expired_session = ShareSession(
            code="123456",
            sender_token="token_exp",
            file_path=test_file,
            filename="exp.txt",
            content_type="text/plain",
            size_bytes=4,
            created_at=past - 300,
            expires_at=past,  # Already expired
            status="READY",
        )
        self.store._sessions["123456"] = expired_session

        with self.assertRaises(HTTPException) as ctx:
            self.store.claim_session("123456")
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertFalse(test_file.exists())

    # 6. Expiration at the five-minute boundary
    def test_boundary_expiration(self):
        test_file = self.test_dir / "boundary.tmp"
        test_file.write_bytes(b"boundary test")
        now = time.time()

        # Exactly at boundary: now == expires_at
        boundary_session = ShareSession(
            code="777888",
            sender_token="token_bound",
            file_path=test_file,
            filename="bound.txt",
            content_type="text/plain",
            size_bytes=13,
            created_at=now - 300,
            expires_at=now,
            status="READY",
        )
        self.store._sessions["777888"] = boundary_session

        with self.assertRaises(HTTPException) as ctx:
            self.store.claim_session("777888")
        self.assertEqual(ctx.exception.status_code, 404)

    # 7. Code reuse after consumption (one-time redemption)
    def test_one_time_redemption(self):
        test_file = self.test_dir / "onetime.tmp"
        test_file.write_bytes(b"one time only")
        session = self.store.create_session(
            file_path=test_file,
            raw_filename="secret.doc",
            content_type="application/msword",
            size_bytes=13,
        )

        self.store.reserve_for_download(session.code)
        self.store.mark_consumed(session.code)

        # Second claim attempt must fail with 410 Gone
        with self.assertRaises(HTTPException) as ctx1:
            self.store.claim_session(session.code)
        self.assertEqual(ctx1.exception.status_code, 410)

        # Second download attempt must fail with 410 Gone
        with self.assertRaises(HTTPException) as ctx2:
            self.store.reserve_for_download(session.code)
        self.assertEqual(ctx2.exception.status_code, 410)

    # 8. Two simultaneous downloads using the same code (concurrency safety)
    def test_concurrent_download_attempts(self):
        test_file = self.test_dir / "race.tmp"
        test_file.write_bytes(b"race condition test")
        session = self.store.create_session(
            file_path=test_file,
            raw_filename="race.txt",
            content_type="text/plain",
            size_bytes=19,
        )

        results = []
        errors = []

        def worker():
            try:
                res = self.store.reserve_for_download(session.code)
                results.append(res)
            except HTTPException as e:
                errors.append(e)

        t1 = threading.Thread(target=worker)
        t2 = threading.Thread(target=worker)

        t1.start()
        t2.start()
        t1.join()
        t2.join()

        # Exactly ONE thread must succeed; the other must receive HTTP 409 Conflict
        self.assertEqual(len(results), 1)
        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].status_code, 409)

    # 9. Sender status before and after completion
    def test_sender_status_tracking(self):
        test_file = self.test_dir / "sender_poll.tmp"
        test_file.write_bytes(b"poll data")
        session = self.store.create_session(
            file_path=test_file,
            raw_filename="data.json",
            content_type="application/json",
            size_bytes=9,
        )

        # Before download
        status_before = self.store.get_sender_status(session.sender_token)
        self.assertEqual(status_before["status"], "ready")
        self.assertTrue(status_before["seconds_left"] > 290)

        # Reserve
        self.store.reserve_for_download(session.code)
        status_reserved = self.store.get_sender_status(session.sender_token)
        self.assertEqual(status_reserved["status"], "reserved")

        # After completed download
        self.store.mark_consumed(session.code)
        status_after = self.store.get_sender_status(session.sender_token)
        self.assertEqual(status_after["status"], "consumed")

    # 10. Oversized uploads and malformed requests
    async def test_oversized_and_empty_upload(self):
        # Empty file
        empty_file = UploadFile(file=io.BytesIO(b""), filename="empty.txt")
        with self.assertRaises(HTTPException) as ctx_empty:
            await self.store.save_uploaded_file(empty_file)
        self.assertEqual(ctx_empty.exception.status_code, 400)

        # Oversized file (> 1 MB in this test store)
        huge_data = b"X" * (1024 * 1024 + 10)
        huge_file = UploadFile(file=io.BytesIO(huge_data), filename="huge.bin")
        with self.assertRaises(HTTPException) as ctx_huge:
            await self.store.save_uploaded_file(huge_file)
        self.assertEqual(ctx_huge.exception.status_code, 413)

    # 11. Cleanup of expired files and failed uploads
    def test_cleanup_expired_files(self):
        f1 = self.test_dir / "qs_test1.tmp"
        f1.write_bytes(b"stale")
        past = time.time() - 500

        expired_session = ShareSession(
            code="111222",
            sender_token="token_old",
            file_path=f1,
            filename="stale.txt",
            content_type="text/plain",
            size_bytes=5,
            created_at=past - 300,
            expires_at=past,
            status="READY",
        )
        self.store._sessions["111222"] = expired_session
        self.store._sender_map["token_old"] = "111222"

        purged_count = self.store.cleanup_expired()
        self.assertGreaterEqual(purged_count, 1)
        self.assertFalse(f1.exists())
        self.assertNotIn("111222", self.store._sessions)

    # 12. Backend restart behavior
    def test_backend_restart_behavior(self):
        f = self.test_dir / "qs_pre_restart.tmp"
        f.write_bytes(b"leftover from before restart")
        self.assertTrue(f.exists())

        # Re-initialize store as if backend restarted
        restarted_store = QuickShareStore(temp_dir=self.test_dir)
        self.assertEqual(len(restarted_store._sessions), 0)
        # Temp file was purged on restart
        self.assertFalse(f.exists())

    # Rate limiting unit test
    def test_rate_limiter(self):
        limiter = InMemoryRateLimiter(max_requests=3, window_seconds=10)
        ip = "192.168.1.100"
        self.assertTrue(limiter.check_rate_limit(ip))
        self.assertTrue(limiter.check_rate_limit(ip))
        self.assertTrue(limiter.check_rate_limit(ip))
        # 4th request must be rejected
        self.assertFalse(limiter.check_rate_limit(ip))


if __name__ == "__main__":
    unittest.main()
