
from uuid import UUID
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from dependencies.auth import get_current_user
from services.supabase_client import supabase
from routes.videos import get_thumbnail_urls


router = APIRouter(
    prefix="/api/history",
    tags=["Watch History"]
)


# Playback progress model
class WatchProgress(BaseModel):

    progress_seconds: int = Field(
        ge=0,
        le=2147483647
    )


# Get user's complete watch history
@router.get("")
def get_watch_history(
    response: Response,
    current_user: dict = Depends(get_current_user)
):

    result = (
        supabase.table("watch_history")
        .select(
            "video_id, progress_seconds, watched_at, "
            "videos(id, title, description, category_id, "
            "duration_seconds, thumbnail_path, categories(name))"
        )
        .eq("user_id", current_user["id"])
        .order("watched_at", desc=True)
        .execute()
    )

    history = result.data or []

    # Batch-sign private thumbnail URLs in one request
    thumb_paths = [
        item["videos"].get("thumbnail_path")
        for item in history
        if item.get("videos")
    ]
    thumb_map = get_thumbnail_urls(thumb_paths)

    for item in history:
        video = item.get("videos")
        if video:
            thumbnail_path = video.pop("thumbnail_path", None)
            video["thumbnail_url"] = thumb_map.get(thumbnail_path)

    response.headers["Cache-Control"] = "no-store"

    return {
        "status": "success",
        "history": history
    }


# Get saved playback position
@router.get("/{video_id}")
def get_video_progress(
    video_id: UUID,
    current_user: dict = Depends(get_current_user)
):

    result = (
        supabase.table("watch_history")
        .select("progress_seconds")
        .eq("user_id", current_user["id"])
        .eq("video_id", str(video_id))
        .execute()
    )

    progress = 0

    if result.data:
        progress = result.data[0]["progress_seconds"]

    return {
        "status": "success",
        "progress_seconds": progress
    }


# Save or update playback progress
@router.put("/{video_id}")
def save_video_progress(
    video_id: UUID,
    progress: WatchProgress,
    current_user: dict = Depends(get_current_user)
):

    video = (
        supabase.table("videos")
        .select("id, duration_seconds")
        .eq("id", str(video_id))
        .execute()
    )

    if not video.data:

        raise HTTPException(
            status_code=404,
            detail="Video not found"
        )

    seconds = progress.progress_seconds

    duration = video.data[0].get("duration_seconds") or 0

    if duration > 0:
        seconds = min(seconds, duration)

    supabase.table("watch_history").upsert(
        {
            "user_id": current_user["id"],
            "video_id": str(video_id),
            "progress_seconds": seconds,
            "watched_at": datetime.now(
                timezone.utc
            ).isoformat()
        },
        on_conflict="user_id,video_id"
    ).execute()

    return {
        "status": "success",
        "message": "Playback progress saved",
        "progress_seconds": seconds
    }


# Clear user's watch history
@router.delete("")
def clear_watch_history(
    current_user: dict = Depends(get_current_user)
):

    (
        supabase.table("watch_history")
        .delete()
        .eq("user_id", current_user["id"])
        .execute()
    )

    return {
        "status": "success",
        "message": "Watch history cleared successfully"
    }
