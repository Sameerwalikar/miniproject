"""Quick Share API Router.

Endpoints:
- POST /api/quick-share/upload
- POST /api/quick-share/claim
- GET /api/quick-share/download/{code}
- GET /api/quick-share/status/{sender_token}
"""

import re
import logging
import urllib.parse
from fastapi import APIRouter, UploadFile, File, Request, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.services.quick_share import quick_share_store

logger = logging.getLogger("quick_share")

router = APIRouter(prefix="/api/quick-share", tags=["quick-share"])


class ClaimRequest(BaseModel):
    code: str = Field(..., min_length=6, max_length=6, description="6-digit transfer code")


class ClaimResponse(BaseModel):
    filename: str
    size_bytes: int


class UploadResponse(BaseModel):
    code: str
    expires_in_seconds: int
    sender_token: str


class StatusResponse(BaseModel):
    status: str
    seconds_left: int


def _get_client_ip(request: Request) -> str:
    """Extract client IP for rate limiting."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "127.0.0.1"


@router.post(
    "/upload",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload file to Quick Share",
)
async def upload_file(file: UploadFile = File(...)):
    """Uploads a file, stores it temporarily, and returns a 6-digit code and sender token."""
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file was provided.",
        )

    # Save to disk streamingly to enforce 25MB limit without blowing up memory
    file_path, size_bytes = await quick_share_store.save_uploaded_file(file)

    # Create session with 5-minute (300s) TTL
    session = quick_share_store.create_session(
        file_path=file_path,
        raw_filename=file.filename,
        content_type=file.content_type,
        size_bytes=size_bytes,
    )

    return UploadResponse(
        code=session.code,
        expires_in_seconds=quick_share_store.expiry_seconds,
        sender_token=session.sender_token,
    )


@router.post(
    "/claim",
    response_model=ClaimResponse,
    summary="Verify code and return safe file metadata",
)
async def claim_file(payload: ClaimRequest, request: Request):
    """Verifies that the code is valid, unexpired, and available without consuming the session."""
    client_ip = _get_client_ip(request)
    if not quick_share_store.rate_limiter.check_rate_limit(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many attempts. Please wait a moment and try again.",
        )

    cleaned_code = payload.code.strip()
    if not re.match(r"^\d{6}$", cleaned_code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Transfer code must be exactly 6 digits.",
        )

    session = quick_share_store.claim_session(cleaned_code)
    return ClaimResponse(
        filename=session.filename,
        size_bytes=session.size_bytes,
    )


@router.get(
    "/download/{code}",
    summary="Download the file and consume the session (one-time download)",
)
async def download_file(code: str, request: Request):
    """Atomically reserves and streams the file. Once delivered, session is marked consumed."""
    client_ip = _get_client_ip(request)
    if not quick_share_store.rate_limiter.check_rate_limit(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many attempts. Please wait a moment and try again.",
        )

    cleaned_code = code.strip()
    if not re.match(r"^\d{6}$", cleaned_code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Transfer code must be exactly 6 digits.",
        )

    # Atomic reservation
    session = quick_share_store.reserve_for_download(cleaned_code)

    def file_iterator():
        try:
            with open(session.file_path, "rb") as f:
                while True:
                    chunk = f.read(64 * 1024)
                    if not chunk:
                        break
                    yield chunk
            # Successfully delivered entire stream
            quick_share_store.mark_consumed(cleaned_code)
            logger.info("File delivered successfully. Session consumed.")
        except Exception:
            # Client disconnected or error occurred during transmission
            quick_share_store.mark_failed(cleaned_code)
            logger.warning("Download interrupted. Session invalidated.")
            raise

    # Encode Content-Disposition according to RFC 5987 / RFC 6266
    ascii_filename = re.sub(r"[^\x20-\x7e]", "_", session.filename).replace('"', '\\"')
    encoded_filename = urllib.parse.quote(session.filename)
    content_disposition = (
        f'attachment; filename="{ascii_filename}"; filename*=UTF-8\'\'{encoded_filename}'
    )

    headers = {
        "Content-Disposition": content_disposition,
        "Content-Length": str(session.size_bytes),
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
    }

    return StreamingResponse(
        file_iterator(),
        media_type=session.content_type or "application/octet-stream",
        headers=headers,
    )


@router.get(
    "/status/{sender_token}",
    response_model=StatusResponse,
    summary="Sender polling endpoint for transfer status",
)
async def get_transfer_status(sender_token: str):
    """Allows the sender to poll whether the receiver has claimed and downloaded the file."""
    status_data = quick_share_store.get_sender_status(sender_token)
    logger.info("Transfer status check: status=%s, seconds_left=%d", status_data["status"], status_data["seconds_left"])
    return StatusResponse(
        status=str(status_data["status"]),
        seconds_left=int(status_data["seconds_left"]),
    )
