
from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException,
    Response
)

from uuid import uuid4, UUID
from pydantic import BaseModel, Field

import subprocess
import logging
import threading
import time

from dependencies.auth import require_admin
from services.supabase_client import supabase
from services.video_processor import process_video
from services.video_compressor import compress_video
from routes.videos import (
    get_thumbnail_url,
    get_thumbnail_urls,
    invalidate_videos_cache
)


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"]
)

logger = logging.getLogger(__name__)

MAX_VIDEO_SIZE = 50 * 1024 * 1024

COMPRESSION_COLUMNS = (
    "original_size_bytes, compressed_size_bytes, saved_bytes, "
    "saved_percentage, compression_enabled, compression_applied, "
    "compression_quality, quality_score, compression_preset, "
    "processing_time_seconds, total_attempts, "
    "resolution_width, resolution_height, fps, compression_details"
)


def is_completed_watch(progress_seconds, duration_seconds):
    progress = progress_seconds or 0
    duration = duration_seconds or 0
    return duration > 0 and progress > 0 and progress >= duration - 1


def get_video_view_counts():
    """Return per-video viewer and completion counts from watch_history."""
    try:
        rows = (
            supabase.table("watch_history")
            .select("video_id, user_id, progress_seconds")
            .execute()
        ).data or []
    except Exception:
        logger.exception("Unable to load watch history counts")
        return {}, set(), 0

    counts = {}
    unique_users = set()

    for row in rows:
        vid = row.get("video_id")
        uid = row.get("user_id")
        if vid:
            counts.setdefault(vid, []).append(row.get("progress_seconds") or 0)
        if uid:
            unique_users.add(uid)

    return counts, unique_users, len(rows)


_email_cache_lock = threading.Lock()
_email_cache: tuple[float, dict[str, str | None]] | None = None
EMAIL_CACHE_TTL_SECONDS = 60


def get_user_email_map(user_ids):
    """Best-effort cached lookup of user emails from Supabase Auth Admin API."""
    global _email_cache
    target_ids = {str(uid) for uid in user_ids if uid}
    if not target_ids:
        return {}

    now = time.monotonic()
    with _email_cache_lock:
        if _email_cache and now < _email_cache[0]:
            cached_map = _email_cache[1]
            if target_ids.issubset(cached_map.keys()):
                return {uid: cached_map[uid] for uid in target_ids}

    emails = {}
    try:
        page = 1
        per_page = 1000
        while True:
            users = supabase.auth.admin.list_users(
                page=page,
                per_page=per_page
            )
            if not users:
                break
            for user in users:
                uid = str(getattr(user, "id", ""))
                if uid:
                    emails[uid] = getattr(user, "email", None)
            if len(users) < per_page:
                break
            page += 1
        with _email_cache_lock:
            _email_cache = (time.monotonic() + EMAIL_CACHE_TTL_SECONDS, emails)
    except Exception:
        logger.warning(
            "Unable to list auth users for email lookup",
            exc_info=True
        )

    return {uid: emails.get(uid) for uid in target_ids}


def build_compression_summary(videos):
    """Compute aggregate compression statistics across videos."""
    total_videos = len(videos)
    videos_with_stats = 0
    compressed_videos = 0
    retained_original_videos = 0
    disabled_videos = 0

    total_original_bytes = 0
    total_compressed_bytes = 0
    total_saved_bytes = 0

    ssim_scores = []
    processing_times = []

    for video in videos:
        orig = video.get("original_size_bytes")
        comp = video.get("compressed_size_bytes")
        enabled = video.get("compression_enabled")
        applied = bool(video.get("compression_applied"))

        if orig is not None and comp is not None:
            videos_with_stats += 1
            total_original_bytes += int(orig)
            total_compressed_bytes += int(comp)
            saved = video.get("saved_bytes")
            total_saved_bytes += int(saved) if saved is not None else (int(orig) - int(comp))

        if applied:
            compressed_videos += 1
        elif enabled is False:
            disabled_videos += 1
        elif orig is not None:
            retained_original_videos += 1

        score = video.get("quality_score")
        if applied and score is not None:
            ssim_scores.append(float(score))

        proc_time = video.get("processing_time_seconds")
        if proc_time is not None:
            processing_times.append(float(proc_time))

    overall_saved_percentage = (
        round(total_saved_bytes * 100 / total_original_bytes, 2)
        if total_original_bytes > 0
        else 0.0
    )

    average_ssim = (
        round(sum(ssim_scores) / len(ssim_scores), 6)
        if ssim_scores
        else None
    )

    total_processing_time = round(sum(processing_times), 2)
    average_processing_time = (
        round(sum(processing_times) / len(processing_times), 2)
        if processing_times
        else None
    )

    return {
        "total_videos": total_videos,
        "videos_with_stats": videos_with_stats,
        "compressed_videos": compressed_videos,
        "retained_original_videos": retained_original_videos,
        "disabled_videos": disabled_videos,
        "total_original_bytes": total_original_bytes,
        "total_compressed_bytes": total_compressed_bytes,
        "total_saved_bytes": total_saved_bytes,
        "overall_saved_percentage": overall_saved_percentage,
        "average_ssim": average_ssim,
        "average_processing_time_seconds": average_processing_time,
        "total_processing_time_seconds": total_processing_time
    }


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

    invalidate_videos_cache()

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
# GET ADMIN OVERVIEW STATS
# ==========================================

@router.get("/overview")
def get_admin_overview(
    response: Response,
    admin: dict = Depends(require_admin)
):

    videos = (
        supabase.table("videos")
        .select(f"id, {COMPRESSION_COLUMNS}")
        .execute()
    ).data or []

    compression_summary = build_compression_summary(videos)
    _, unique_users, total_views = get_video_view_counts()

    response.headers["Cache-Control"] = "no-store"

    return {
        "status": "success",
        "overview": {
            "total_videos": compression_summary["total_videos"],
            "compressed_videos": compression_summary["compressed_videos"],
            "total_saved_bytes": compression_summary["total_saved_bytes"],
            "overall_saved_percentage": compression_summary["overall_saved_percentage"],
            "total_views": total_views,
            "unique_viewers": len(unique_users)
        }
    }


# ==========================================
# GET COMPRESSION STATISTICS
# ==========================================

@router.get("/compression-stats")
def get_compression_stats(
    response: Response,
    admin: dict = Depends(require_admin)
):

    result = (
        supabase.table("videos")
        .select(
            "id, title, duration_seconds, created_at, "
            f"categories(name), {COMPRESSION_COLUMNS}"
        )
        .order("created_at", desc=True)
        .execute()
    )

    videos = result.data or []
    summary = build_compression_summary(videos)

    response.headers["Cache-Control"] = "no-store"

    return {
        "status": "success",
        "summary": summary,
        "videos": videos
    }


# ==========================================
# GET ALL VIDEOS FOR ADMIN
# ==========================================

@router.get("/videos")
def get_admin_videos(
    response: Response,
    admin: dict = Depends(require_admin)
):

    result = (
        supabase.table("videos")
        .select(
            "id, title, description, category_id, "
            "duration_seconds, thumbnail_path, "
            f"created_at, categories(name), {COMPRESSION_COLUMNS}"
        )
        .order("created_at", desc=True)
        .execute()
    )

    videos = result.data or []
    thumb_map = get_thumbnail_urls([v.get("thumbnail_path") for v in videos])
    view_counts, _, _ = get_video_view_counts()

    for video in videos:

        thumbnail_path = video.pop(
            "thumbnail_path",
            None
        )

        video["thumbnail_url"] = thumb_map.get(thumbnail_path)

        progress_list = view_counts.get(video["id"], [])
        duration = video.get("duration_seconds") or 0

        video["view_count"] = len(progress_list)
        video["completed_count"] = sum(
            1 for p in progress_list
            if is_completed_watch(p, duration)
        )

    response.headers["Cache-Control"] = "no-store"

    return {
        "status": "success",
        "videos": videos
    }


# ==========================================
# GET VIEWERS FOR A VIDEO
# ==========================================

@router.get("/videos/{video_id}/viewers")
def get_video_viewers(
    video_id: UUID,
    response: Response,
    admin: dict = Depends(require_admin)
):

    video_result = (
        supabase.table("videos")
        .select(
            "id, title, duration_seconds, thumbnail_path, "
            "created_at, categories(name)"
        )
        .eq("id", str(video_id))
        .execute()
    )

    if not video_result.data:

        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    video = video_result.data[0]
    thumbnail_path = video.pop("thumbnail_path", None)
    video["thumbnail_url"] = get_thumbnail_url(thumbnail_path)

    duration = video.get("duration_seconds") or 0

    history_rows = (
        supabase.table("watch_history")
        .select("user_id, progress_seconds, watched_at")
        .eq("video_id", str(video_id))
        .order("watched_at", desc=True)
        .execute()
    ).data or []

    user_ids = list({
        row["user_id"]
        for row in history_rows
        if row.get("user_id")
    })

    profiles_by_id = {}

    if user_ids:
        profiles_rows = (
            supabase.table("profiles")
            .select("id, full_name, role")
            .in_("id", user_ids)
            .execute()
        ).data or []

        profiles_by_id = {
            row["id"]: row
            for row in profiles_rows
        }

    emails_by_id = get_user_email_map(user_ids)

    viewers = []
    completed_count = 0
    progress_percentages = []

    for row in history_rows:
        uid = row["user_id"]
        profile = profiles_by_id.get(uid, {})
        progress = row.get("progress_seconds") or 0

        if duration > 0:
            pct = min(100, round(progress * 100 / duration))
            progress_percentages.append(pct)
        else:
            pct = 0

        completed = is_completed_watch(progress, duration)
        if completed:
            completed_count += 1

        viewers.append({
            "user_id": uid,
            "full_name": profile.get("full_name") or "Unknown User",
            "email": emails_by_id.get(str(uid)),
            "role": profile.get("role") or "user",
            "progress_seconds": progress,
            "duration_seconds": duration,
            "progress_percent": pct,
            "completed": completed,
            "watched_at": row.get("watched_at")
        })

    total_viewers = len(viewers)
    avg_progress = (
        round(sum(progress_percentages) / len(progress_percentages), 1)
        if progress_percentages
        else 0.0
    )

    response.headers["Cache-Control"] = "no-store"

    return {
        "status": "success",
        "video": video,
        "summary": {
            "total_viewers": total_viewers,
            "completed_viewers": completed_count,
            "in_progress_viewers": total_viewers - completed_count,
            "average_progress_percent": avg_progress
        },
        "viewers": viewers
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
            f"categories(name), {COMPRESSION_COLUMNS}"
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

    invalidate_videos_cache()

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
        invalidate_videos_cache()

        return {
            "status": "partial_success",
            "message": (
                "Video removed from library, "
                "but storage cleanup requires attention"
            )
        }

    invalidate_videos_cache()

    return {
        "status": "success",
        "message": "Video deleted successfully"
    }
