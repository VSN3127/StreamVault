import base64
import json
import logging
import re
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Response,
    UploadFile
)

from dependencies.auth import get_current_user
from services.video_compressor import compress_video

router = APIRouter(
    prefix="/api",
    tags=["Video Compression"]
)

logger = logging.getLogger(__name__)

MAX_VIDEO_SIZE = 50 * 1024 * 1024


def build_download_filename(original_name: str | None) -> str:
    stem = Path(original_name or "video").stem
    safe_stem = re.sub(r"[^A-Za-z0-9._-]+", "_", stem).strip("._-")
    if not safe_stem:
        safe_stem = "video"
    return f"{safe_stem[:80]}_compressed.mp4"


def encode_stats_header(stats: dict) -> str:
    payload = json.dumps(stats, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(payload).decode("ascii")


@router.post("/compress")
def compress_uploaded_video(
    video: UploadFile = File(...),
    compression_quality: int = Form(18),
    current_user: dict = Depends(get_current_user)
):
    if compression_quality not in (16, 18, 23):
        raise HTTPException(
            status_code=400,
            detail="Invalid compression quality. Choose 16, 18, or 23."
        )

    if video.content_type != "video/mp4":
        raise HTTPException(
            status_code=400,
            detail="Only MP4 videos are allowed."
        )

    video_data = video.file.read(MAX_VIDEO_SIZE + 1)

    if not video_data:
        raise HTTPException(
            status_code=400,
            detail="Uploaded video file is empty."
        )

    if len(video_data) > MAX_VIDEO_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Video size must not exceed 50 MB."
        )

    if len(video_data) < 12 or video_data[4:8] != b"ftyp":
        raise HTTPException(
            status_code=400,
            detail="Invalid MP4 file."
        )

    try:
        output_data, compression_result = compress_video(
            video_data,
            crf=compression_quality
        )
    except FileNotFoundError:
        raise HTTPException(
            status_code=503,
            detail="FFmpeg or FFprobe is not available."
        )
    except Exception:
        logger.exception("Video compression failed for user %s", current_user.get("id"))
        raise HTTPException(
            status_code=500,
            detail="Video compression failed."
        )

    download_name = build_download_filename(video.filename)
    compression_result["download_filename"] = download_name
    compression_result["original_filename"] = video.filename or "video.mp4"

    headers = {
        "Content-Disposition": f'attachment; filename="{download_name}"',
        "X-Compression-Stats": encode_stats_header(compression_result),
        "Cache-Control": "no-store"
    }

    return Response(
        content=output_data,
        media_type="video/mp4",
        headers=headers
    )
