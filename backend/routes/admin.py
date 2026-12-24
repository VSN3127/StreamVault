
from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException
)

from uuid import uuid4, UUID
from pydantic import BaseModel, Field

import subprocess
import logging

from dependencies.auth import require_admin
from services.supabase_client import supabase
from services.video_processor import process_video
from services.video_compressor import compress_video
from routes.videos import get_thumbnail_url


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"]
)

logger = logging.getLogger(__name__)

MAX_VIDEO_SIZE = 50 * 1024 * 1024


# ==========================================
# UPLOAD VIDEO WITH SMART COMPRESSION
# ==========================================

@router.post("/videos")
def upload_video(
    title: str = Form(...),
    description: str = Form(""),
    category_id: int = Form(...),
    video: UploadFile = File(...),
    compression_enabled: bool = Form(True),
    compression_quality: int = Form(18),
    admin: dict = Depends(require_admin)
):

    title = title.strip()

    # Validate title
    if not title or len(title) > 200:

        raise HTTPException(
            status_code=400,
            detail="Invalid video title"
        )

    # Validate compression quality
    if compression_quality not in (16, 18, 23):

        raise HTTPException(
            status_code=400,
            detail="Invalid compression quality"
        )

    # Validate video type
    if video.content_type != "video/mp4":

        raise HTTPException(
            status_code=400,
            detail="Only MP4 videos are allowed"
        )

    # Validate file size
    video_data = video.file.read(MAX_VIDEO_SIZE + 1)

    if len(video_data) > MAX_VIDEO_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Video size must not exceed 50 MB"
        )

    # Validate MP4 signature
    if len(video_data) < 12 or video_data[4:8] != b"ftyp":

        raise HTTPException(
            status_code=400,
            detail="Invalid MP4 file"
        )

    # Check category
    category = (
        supabase.table("categories")
        .select("id")
        .eq("id", category_id)
        .execute()
    )

    if not category.data:

        raise HTTPException(
            status_code=400,
            detail="Invalid category"
        )

    # ==========================================
    # SMART VIDEO COMPRESSION
    # ==========================================

    original_size = len(video_data)

    compression_result = {
        "original_size_bytes": original_size,
        "compressed_size_bytes": original_size,
        "saved_bytes": 0,
        "saved_percentage": 0.0,
        "compression_applied": False,
        "compression_quality": compression_quality,
        "quality_score": None,
        "message": "Compression disabled."
    }

    if compression_enabled:

        logger.info(
            "Video compression started: %s bytes",
            original_size
        )

        try:

            video_data, compression_result = compress_video(
                video_data,
                crf=compression_quality
            )

            logger.info(
                "Compression completed: %s",
                compression_result["message"]
            )

            logger.info(
                "Original size: %s bytes",
                compression_result["original_size_bytes"]
            )

            logger.info(
                "Final size: %s bytes",
                compression_result["compressed_size_bytes"]
            )

            logger.info(
                "Storage saved: %s%%",
                compression_result["saved_percentage"]
            )

            logger.info(
                "SSIM quality score: %s",
                compression_result["quality_score"]
            )

        except Exception:

            logger.exception("Video compression failed")

            compression_result["message"] = (
                "Compression failed. Original video retained."
            )

    # Include compression preference in response
    compression_result["compression_enabled"] = (
        compression_enabled
    )

    # Validate final video size
    if len(video_data) > MAX_VIDEO_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Final video exceeds storage limit"
        )

    # ==========================================
    # GENERATE THUMBNAIL AND DURATION
    # ==========================================

    try:

        processed = process_video(video_data)

        duration_seconds = processed["duration_seconds"]
        thumbnail_data = processed["thumbnail_data"]

    except FileNotFoundError:

        raise HTTPException(
            status_code=503,
            detail="FFmpeg or FFprobe is not available"
        )

    except subprocess.TimeoutExpired:

        raise HTTPException(
            status_code=422,
            detail="Video processing timed out"
        )

    except Exception:

        logger.exception("Video processing failed")

        raise HTTPException(
            status_code=422,
            detail="Unable to process video"
        )

    # Generate unique file names
    file_id = str(uuid4())

    storage_path = f"{file_id}.mp4"
    thumbnail_path = f"{file_id}.jpg"

    uploaded_files = []

    # ==========================================
    # UPLOAD TO SUPABASE PRIVATE STORAGE
    # ==========================================

    try:

        # Upload final video
        supabase.storage.from_("videos").upload(
            path=storage_path,
            file=video_data,
            file_options={
                "content-type": "video/mp4"
            }
        )

        uploaded_files.append(
            ("videos", storage_path)
        )

        # Upload thumbnail
        supabase.storage.from_("thumbnails").upload(
            path=thumbnail_path,
            file=thumbnail_data,
            file_options={
                "content-type": "image/jpeg"
            }
        )

        uploaded_files.append(
            ("thumbnails", thumbnail_path)
        )

        # Save video and compression information

        final_size = len(video_data)

        saved_bytes = original_size - final_size

        applied = compression_result.get(
            "compression_applied", False
        )

        result = supabase.table("videos").insert({

            "title": title,
            "description": description,
            "category_id": category_id,
            "storage_path": storage_path,
            "thumbnail_path": thumbnail_path,
            "duration_seconds": duration_seconds,
            "uploaded_by": admin["id"],

            # Compression statistics

            "original_size_bytes": original_size,

            "compressed_size_bytes": final_size,

            "saved_bytes": saved_bytes,

            "saved_percentage": round(
                saved_bytes * 100 / original_size, 2
            ),

            "compression_enabled": compression_enabled,

            "compression_applied": applied,

            "compression_quality": (
                compression_result.get("compression_quality")
                if applied else None
            ),

            "quality_score": (
                compression_result.get("quality_score")
                if applied else None
            ),

            "compression_preset": compression_result.get(
                "compression_preset"
            ),

            "processing_time_seconds": compression_result.get(
                "processing_time_seconds"
            ),

            "total_attempts": compression_result.get(
                "total_attempts",
                0 if not compression_enabled else None
            ),

            "resolution_width": compression_result.get("width"),

            "resolution_height": compression_result.get("height"),

            "fps": compression_result.get("fps"),

            "compression_details": compression_result

        }).execute()

    except Exception:

        logger.exception(
            "Video upload or database insert failed"
        )

        # Clean up uploaded files if upload fails
        for bucket, path in uploaded_files:

            try:

                supabase.storage.from_(bucket).remove(
                    [path]
                )

            except Exception:

                logger.exception("Storage cleanup failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to upload video or thumbnail"
        )

    # Return video and compression information
    return {

        "status": "success",

        "message": "Video uploaded successfully",

        "video": result.data[0],

        "compression": compression_result

    }


# ==========================================
# VIDEO UPDATE MODEL
# ==========================================

class VideoUpdate(BaseModel):

    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    category_id: int


# ==========================================
# GET ALL VIDEOS FOR ADMIN
# ==========================================

@router.get("/videos")
def get_admin_videos(
    admin: dict = Depends(require_admin)
):

    result = (
        supabase.table("videos")
        .select(
            "id, title, description, category_id, "
            "duration_seconds, thumbnail_path, "
            "created_at, categories(name)"
        )
        .order("created_at", desc=True)
        .execute()
    )

    videos = result.data

    for video in videos:

        thumbnail_path = video.pop(
            "thumbnail_path",
            None
        )

        video["thumbnail_url"] = get_thumbnail_url(
            thumbnail_path
        )

    return {
        "status": "success",
        "videos": videos
    }


# ==========================================
# GET SINGLE VIDEO DETAILS
# ==========================================

@router.get("/videos/{video_id}")
def get_admin_video(
    video_id: UUID,
    admin: dict = Depends(require_admin)
):

    result = (
        supabase.table("videos")
        .select(
            "id, title, description, category_id, "
            "duration_seconds, thumbnail_path, "
            "categories(name)"
        )
        .eq("id", str(video_id))
        .execute()
    )

    if not result.data:

        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    video = result.data[0]

    thumbnail_path = video.pop(
        "thumbnail_path",
        None
    )

    video["thumbnail_url"] = get_thumbnail_url(
        thumbnail_path
    )

    return {
        "status": "success",
        "video": video
    }


# ==========================================
# UPDATE VIDEO DETAILS
# ==========================================

@router.put("/videos/{video_id}")
def update_video(
    video_id: UUID,
    video: VideoUpdate,
    admin: dict = Depends(require_admin)
):

    title = video.title.strip()

    if not title:

        raise HTTPException(
            status_code=400,
            detail="Video title is required"
        )

    # Validate category
    category = (
        supabase.table("categories")
        .select("id")
        .eq("id", video.category_id)
        .execute()
    )

    if not category.data:

        raise HTTPException(
            status_code=400,
            detail="Invalid category"
        )

    # Update database record
    result = (
        supabase.table("videos")
        .update({
            "title": title,
            "description": video.description,
            "category_id": video.category_id
        })
        .eq("id", str(video_id))
        .execute()
    )

    if not result.data:

        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    return {
        "status": "success",
        "message": "Video updated successfully"
    }


# ==========================================
# DELETE VIDEO PERMANENTLY
# ==========================================

@router.delete("/videos/{video_id}")
def delete_video(
    video_id: UUID,
    admin: dict = Depends(require_admin)
):

    # Get existing video information
    result = (
        supabase.table("videos")
        .select("id, storage_path, thumbnail_path")
        .eq("id", str(video_id))
        .execute()
    )

    if not result.data:

        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    video = result.data[0]

    # Delete database record first
    try:

        deleted = (
            supabase.table("videos")
            .delete()
            .eq("id", str(video_id))
            .execute()
        )

        if not deleted.data:

            raise HTTPException(
                status_code=404,
                detail="Video not found"
            )

    except HTTPException:
        raise

    except Exception:

        logger.exception("Database deletion failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to delete video"
        )

    # Remove private storage files
    cleanup_failed = False

    files = [
        ("videos", video["storage_path"]),
        ("thumbnails", video["thumbnail_path"])
    ]

    for bucket, path in files:

        if not path:
            continue

        try:

            supabase.storage.from_(bucket).remove(
                [path]
            )

        except Exception:

            cleanup_failed = True

            logger.exception(
                "Storage cleanup failed: %s / %s",
                bucket,
                path
            )

    if cleanup_failed:

        return {
            "status": "partial_success",
            "message": (
                "Video removed from library, "
                "but storage cleanup requires attention"
            )
        }

    return {
        "status": "success",
        "message": "Video deleted successfully"
    }
