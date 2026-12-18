
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from dependencies.auth import get_current_user
from services.supabase_client import supabase

router = APIRouter(
    prefix="/api",
    tags=["Videos"]
)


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
    current_user: dict = Depends(get_current_user)
):

    result = (
        supabase.table("videos")
        .select(
            "id, title, description, category_id, "
            "duration_seconds, created_at, categories(name)"
        )
        .order("created_at", desc=True)
        .execute()
    )

    return {
        "status": "success",
        "videos": result.data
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
                "duration_seconds, categories(name)"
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
            "categories": video["categories"]
        },

        "stream_url": signed_url,
        "expires_in": expires_in
    }
