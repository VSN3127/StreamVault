import logging
import threading
import time
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response

from dependencies.auth import get_current_user
from services.supabase_client import supabase

router = APIRouter(
    prefix="/api",
    tags=["Videos"]
)

logger = logging.getLogger(__name__)

SIGNED_URL_EXPIRES_IN = 1800  # 30 minutes
THUMBNAIL_CACHE_TTL = 1200    # cache for 20 minutes
CATEGORIES_CACHE_TTL = 300    # 5 minutes
VIDEOS_CACHE_TTL = 30         # 30 seconds

_cache_lock = threading.Lock()
_thumbnail_cache: dict[str, tuple[float, str]] = {}
_categories_cache: tuple[float, list] | None = None
_videos_cache: tuple[float, list] | None = None


def invalidate_videos_cache():
    global _videos_cache
    with _cache_lock:
        _videos_cache = None


def get_thumbnail_urls(thumbnail_paths):
    """Batch-sign and cache private thumbnail URLs in a single Supabase call."""
    unique_paths = list({p for p in thumbnail_paths if p})
    if not unique_paths:
        return {}

    now = time.monotonic()
    result = {}
    missing = []

    with _cache_lock:
        for path in unique_paths:
            entry = _thumbnail_cache.get(path)
            if entry and now < entry[0]:
                result[path] = entry[1]
            else:
                missing.append(path)

    if not missing:
        return result

    try:
        signed_list = (
            supabase.storage
            .from_("thumbnails")
            .create_signed_urls(missing, SIGNED_URL_EXPIRES_IN)
        ) or []

        expires_at = time.monotonic() + THUMBNAIL_CACHE_TTL
        new_entries = {}

        for item in signed_list:
            path = item.get("path")
            signed_url = item.get("signedURL") or item.get("signedUrl")
            if path and signed_url and not item.get("error"):
                result[path] = signed_url
                new_entries[path] = (expires_at, signed_url)

        if new_entries:
            with _cache_lock:
                _thumbnail_cache.update(new_entries)
    except Exception:
        logger.exception("Batch thumbnail URL generation failed")

    return result


def get_thumbnail_url(thumbnail_path):
    """Return a cached signed thumbnail URL for a single path."""
    if not thumbnail_path:
        return None
    return get_thumbnail_urls([thumbnail_path]).get(thumbnail_path)


# Get all categories (cached 5 minutes)
@router.get("/categories")
def get_categories(
    response: Response,
    current_user: dict = Depends(get_current_user)
):
    global _categories_cache
    now = time.monotonic()

    with _cache_lock:
        if _categories_cache and now < _categories_cache[0]:
            categories = _categories_cache[1]
            response.headers["Cache-Control"] = "private, max-age=120"
            return {
                "status": "success",
                "categories": categories
            }

    result = (
        supabase.table("categories")
        .select("id, name")
        .order("name")
        .execute()
    )

    categories = result.data or []
    with _cache_lock:
        _categories_cache = (time.monotonic() + CATEGORIES_CACHE_TTL, categories)

    response.headers["Cache-Control"] = "private, max-age=120"

    return {
        "status": "success",
        "categories": categories
    }


# Get all uploaded videos (batch-signed thumbnails + short cache)
@router.get("/videos")
def get_videos(
    response: Response,
    current_user: dict = Depends(get_current_user)
):
    global _videos_cache
    now = time.monotonic()

    with _cache_lock:
        if _videos_cache and now < _videos_cache[0]:
            response.headers["Cache-Control"] = "private, max-age=30"
            return {
                "status": "success",
                "videos": _videos_cache[1]
            }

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

    rows = result.data or []
    thumb_map = get_thumbnail_urls([v.get("thumbnail_path") for v in rows])

    videos = []
    for row in rows:
        item = dict(row)
        thumbnail_path = item.pop("thumbnail_path", None)
        item["thumbnail_url"] = thumb_map.get(thumbnail_path)
        videos.append(item)

    with _cache_lock:
        _videos_cache = (time.monotonic() + VIDEOS_CACHE_TTL, videos)

    response.headers["Cache-Control"] = "private, max-age=30"

    return {
        "status": "success",
        "videos": videos
    }


# Generate secure video streaming URL
@router.get("/videos/{video_id}/stream")
def stream_video(
    video_id: UUID,
    response: Response,
    current_user: dict = Depends(get_current_user)
):
    try:
        result = (
            supabase.table("videos")
            .select(
                "id, title, description, storage_path, "
                "duration_seconds, thumbnail_path, "
                "categories(name)"
            )
            .eq("id", str(video_id))
            .execute()
        )
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve video"
        )

    if not result.data:
        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    video = result.data[0]
    expires_in = SIGNED_URL_EXPIRES_IN

    try:
        signed = (
            supabase.storage
            .from_("videos")
            .create_signed_url(
                video["storage_path"],
                expires_in
            )
        )

        signed_url = signed.get("signedURL") or signed.get("signedUrl")

        if not signed_url:
            raise ValueError("Signed URL missing")

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to generate video access"
        )

    response.headers["Cache-Control"] = "no-store"

    return {
        "status": "success",
        "video": {
            "id": video["id"],
            "title": video["title"],
            "description": video["description"],
            "duration_seconds": video["duration_seconds"],
            "categories": video["categories"],
            "thumbnail_url": get_thumbnail_url(video["thumbnail_path"])
        },
        "stream_url": signed_url,
        "expires_in": expires_in
    }
