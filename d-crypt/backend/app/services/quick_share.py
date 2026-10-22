"""Quick Share service module.

Handles:
- In-memory session tracking with strict 5-minute (300s) TTL.
- Atomic state machine: READY -> RESERVED -> CONSUMED (or EXPIRED).
- Cryptographically secure 6-digit code generation using Python's `secrets` module.
- Sender session token generation and tracking.
- Safe chunked file streaming with 25MB max size limit and path traversal prevention.
- Single-use download enforcement with per-session synchronization.
- Opportunistic and periodic cleanup of expired sessions and temporary files.
- Basic in-memory IP rate limiting for claim and download endpoints.
"""

import os
import re
import time
import secrets
import threading
import logging
from pathlib import Path
from typing import Dict, Optional, Tuple, Literal
from dataclasses import dataclass, field
from fastapi import UploadFile, HTTPException, status
from app.config import settings

logger = logging.getLogger("quick_share")

SessionState = Literal["READY", "RESERVED", "CONSUMED", "EXPIRED"]


@dataclass
class ShareSession:
    code: str
    sender_token: str
    file_path: Path
    filename: str
    content_type: str
    size_bytes: int
    created_at: float
    expires_at: float
    status: SessionState = "READY"
    reserved_at: Optional[float] = None
    consumed_at: Optional[float] = None
    lock: threading.Lock = field(default_factory=threading.Lock)


class InMemoryRateLimiter:
    """Sliding-window in-memory rate limiter per client IP."""

    def __init__(self, max_requests: int = 30, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: Dict[str, list[float]] = {}
        self._lock = threading.Lock()

    def check_rate_limit(self, client_ip: str) -> bool:
        """Returns True if within limit, False if rate-limited."""
        now = time.time()
        with self._lock:
            timestamps = self._requests.get(client_ip, [])
            # Purge expired timestamps
            cutoff = now - self.window_seconds
            timestamps = [ts for ts in timestamps if ts > cutoff]
            if len(timestamps) >= self.max_requests:
                self._requests[client_ip] = timestamps
                return False
            timestamps.append(now)
            self._requests[client_ip] = timestamps
            return True


class QuickShareStore:
    def __init__(
        self,
        expiry_seconds: int = 300,
        max_file_size: int = 25 * 1024 * 1024,
        temp_dir: Optional[Path] = None,
    ):
        self.expiry_seconds = expiry_seconds
        self.max_file_size = max_file_size

        if temp_dir is None:
            import tempfile
            self.temp_dir = Path(tempfile.gettempdir()) / "dcrypt_quick_share"
        else:
            self.temp_dir = temp_dir

        self.temp_dir.mkdir(parents=True, exist_ok=True)

        # Store sessions by 6-digit code
        self._sessions: Dict[str, ShareSession] = {}
        # Reverse mapping: sender_token -> 6-digit code
        self._sender_map: Dict[str, str] = {}
        # Global store lock for dictionary operations & code assignment
        self._global_lock = threading.Lock()
        # Rate limiter
        self.rate_limiter = InMemoryRateLimiter(max_requests=30, window_seconds=60)

        # Clean any stale files from previous runs
        self._purge_temp_dir()

    def _purge_temp_dir(self) -> None:
        """Remove any leftover temporary files on startup."""
        try:
            for item in self.temp_dir.glob("qs_*"):
                if item.is_file():
                    try:
                        item.unlink(missing_ok=True)
                    except OSError:
                        pass
        except Exception:
            pass

    def _generate_unique_code(self) -> str:
        """Generates a cryptographically random 6-digit code (preserving leading zeros)."""
        max_retries = 25
        for _ in range(max_retries):
            # Formatted with 6 digits, e.g. '004281'
            code = f"{secrets.randbelow(1000000):06d}"
            if code not in self._sessions:
                return code
            # Check if existing session with this code is expired
            existing = self._sessions[code]
            if time.time() >= existing.expires_at or existing.status in ("CONSUMED", "EXPIRED"):
                self._delete_session_file(existing)
                self._sender_map.pop(existing.sender_token, None)
                del self._sessions[code]
                return code

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not generate unique code. Please try again.",
        )

    @staticmethod
    def _sanitize_filename(raw_name: Optional[str]) -> str:
        """Sanitizes user filename, removing paths and invalid characters."""
        if not raw_name:
            return "download"
        # Take basename to prevent directory traversal
        base = os.path.basename(raw_name).strip()
        # Remove null bytes and control chars
        base = re.sub(r"[\x00-\x1f\x7f-\x9f]", "", base)
        # Replace dangerous path delimiters
        base = re.sub(r'[\\/:*?"<>|]', "_", base)
        base = base.strip(". ")
        return base or "download"

    def _delete_session_file(self, session: ShareSession) -> None:
        """Safely delete the on-disk file for a session."""
        try:
            if session.file_path.exists():
                session.file_path.unlink(missing_ok=True)
        except OSError as e:
            logger.warning("Failed to delete temp file %s: %s", session.file_path, e)

    async def save_uploaded_file(self, file: UploadFile) -> Tuple[Path, int]:
        """Streams upload file chunk-by-chunk to enforce size limits and avoid high memory usage."""
        # Generate private randomized file name
        internal_filename = f"qs_{secrets.token_hex(16)}.tmp"
        file_path = self.temp_dir / internal_filename

        total_bytes = 0
        chunk_size = 64 * 1024  # 64 KB

        try:
            with open(file_path, "wb") as dest:
                while True:
                    chunk = await file.read(chunk_size)
                    if not chunk:
                        break
                    total_bytes += len(chunk)
                    if total_bytes > self.max_file_size:
                        status_code = getattr(status, "HTTP_413_CONTENT_TOO_LARGE", status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
                        raise HTTPException(
                            status_code=status_code,
                            detail=f"File exceeds maximum allowed size of {self.max_file_size // (1024 * 1024)} MB",
                        )
                    dest.write(chunk)

            if total_bytes == 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot share an empty file",
                )

            return file_path, total_bytes

        except Exception:
            # Clean up partial file on failure
            if file_path.exists():
                try:
                    file_path.unlink(missing_ok=True)
                except OSError:
                    pass
            raise

    def create_session(
        self,
        file_path: Path,
        raw_filename: Optional[str],
        content_type: Optional[str],
        size_bytes: int,
    ) -> ShareSession:
        """Creates session under lock with 5-minute (300s) TTL."""
        self.cleanup_expired()

        now = time.time()
        expires_at = now + self.expiry_seconds
        sender_token = secrets.token_urlsafe(32)
        sanitized_filename = self._sanitize_filename(raw_filename)

        with self._global_lock:
            code = self._generate_unique_code()
            session = ShareSession(
                code=code,
                sender_token=sender_token,
                file_path=file_path,
                filename=sanitized_filename,
                content_type=content_type or "application/octet-stream",
                size_bytes=size_bytes,
                created_at=now,
                expires_at=expires_at,
                status="READY",
            )
            self._sessions[code] = session
            self._sender_map[sender_token] = code
            return session

    def claim_session(self, code: str) -> ShareSession:
        """Validates code and returns metadata without consuming or reserving the session."""
        self.cleanup_expired()
        now = time.time()

        with self._global_lock:
            session = self._sessions.get(code)
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid or expired code. Check with the sender.",
                )

            # Check expiry
            if now >= session.expires_at:
                self._delete_session_file(session)
                session.status = "EXPIRED"
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid or expired code. Check with the sender.",
                )

            if session.status == "CONSUMED":
                raise HTTPException(
                    status_code=status.HTTP_410_GONE,
                    detail="This file has already been downloaded.",
                )

            if session.status == "RESERVED":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This file is currently being downloaded.",
                )

            if session.status != "READY":
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid or expired code. Check with the sender.",
                )

            return session

    def reserve_for_download(self, code: str) -> ShareSession:
        """Atomically transitions session from READY -> RESERVED to prevent concurrent downloads."""
        self.cleanup_expired()
        now = time.time()

        with self._global_lock:
            session = self._sessions.get(code)
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid or expired code. Check with the sender.",
                )

        # Acquire per-session lock for atomic reservation
        with session.lock:
            if now >= session.expires_at:
                self._delete_session_file(session)
                session.status = "EXPIRED"
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid or expired code. Check with the sender.",
                )

            if session.status == "CONSUMED":
                raise HTTPException(
                    status_code=status.HTTP_410_GONE,
                    detail="This file has already been downloaded.",
                )

            if session.status == "RESERVED":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This file is currently being downloaded.",
                )

            if session.status != "READY":
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid or expired code. Check with the sender.",
                )

            if not session.file_path.exists():
                session.status = "EXPIRED"
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="File not found or expired.",
                )

            # Atomically reserve session
            session.status = "RESERVED"
            session.reserved_at = now
            return session

    def mark_consumed(self, code: str) -> None:
        """Marks session CONSUMED and immediately removes temporary file."""
        now = time.time()
        with self._global_lock:
            session = self._sessions.get(code)
            if not session:
                return

        with session.lock:
            session.status = "CONSUMED"
            session.consumed_at = now
            self._delete_session_file(session)

    def mark_failed(self, code: str) -> None:
        """Invalidates session on stream failure / disconnect and cleans up file."""
        with self._global_lock:
            session = self._sessions.get(code)
            if not session:
                return

        with session.lock:
            session.status = "EXPIRED"
            self._delete_session_file(session)

    def get_sender_status(self, sender_token: str) -> Dict[str, object]:
        """Provides status for the sender poll using sender_token."""
        now = time.time()

        with self._global_lock:
            code = self._sender_map.get(sender_token)
            if not code:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Invalid session token.",
                )
            session = self._sessions.get(code)
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Session not found.",
                )

        with session.lock:
            # Check expiry if not yet consumed
            if session.status != "CONSUMED" and now >= session.expires_at:
                session.status = "EXPIRED"
                self._delete_session_file(session)

            seconds_left = max(0, int(session.expires_at - now))
            return {
                "status": session.status.lower(),
                "seconds_left": seconds_left,
            }

    def cleanup_expired(self) -> int:
        """Opportunistic and periodic cleanup of expired/consumed sessions. Returns count purged."""
        now = time.time()
        purged = 0
        to_delete = []

        with self._global_lock:
            for code, session in list(self._sessions.items()):
                # If expired and not yet cleaned up
                if session.status != "CONSUMED" and now >= session.expires_at:
                    to_delete.append(session)
                # If consumed over 10 minutes ago, purge metadata too
                elif session.status == "CONSUMED" and session.consumed_at and (now - session.consumed_at > 600):
                    to_delete.append(session)

            for session in to_delete:
                self._delete_session_file(session)
                self._sender_map.pop(session.sender_token, None)
                self._sessions.pop(session.code, None)
                purged += 1

        return purged


# Global singleton instance
quick_share_store = QuickShareStore(expiry_seconds=300)
