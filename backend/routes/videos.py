
from uuid import UUID
import logging

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response
)

from dependencies.auth import get_current_user
from services.supabase_client import supabase

router = APIRouter(
    prefix="/api",
    tags=["Videos"]
)

logger = logging.getLogger(__name__)


# Generate private thumbnail URL
def get_thumbnail_url(thumbnail_path):

    if not thumbnail_path:
        return None

    try:

        signed = (
            supabase.storage
            .from_("thumbnails")
            .create_signed_url(
                thumbnail_path,
                1800
            )
        )

        return signed.get("signedURL")

    except Exception:

        logger.exception("Thumbnail URL generation failed")

        return None


# Get all categories
@router.get("/categories")
def get_categories(
    current_user: dict = Depends(get_current_user)
):

    result = (
        supabase.table("categories")
        .select("id, name")
        .order("name")
        .execute()
    )

    return {
        "status": "success",
        "categories": result.data
    }


# Get all uploaded videos
@router.get("/videos")
def get_videos(
    response: Response,
    current_user: dict = Depends(get_current_user)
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

    # Generate signed thumbnail URLs
    for video in videos:

        thumbnail_path = video.pop(
            "thumbnail_path",
            None
        )

        video["thumbnail_url"] = get_thumbnail_url(
            thumbnail_path
        )

    response.headers["Cache-Control"] = "no-store"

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

    # Signed URL valid for 30 minutes
    expires_in = 1800

    try:

        signed = (
            supabase.storage
            .from_("videos")
            .create_signed_url(
                video["storage_path"],
                expires_in
            )
        )

        signed_url = signed.get("signedURL")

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

            "thumbnail_url": get_thumbnail_url(
                video["thumbnail_path"]
            )

        },

        "stream_url": signed_url,

        "expires_in": expires_in

    }
