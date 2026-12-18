
from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException
)

from uuid import uuid4
from dependencies.auth import require_admin
from services.supabase_client import supabase

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"]
)

MAX_VIDEO_SIZE = 50 * 1024 * 1024


@router.post("/videos")
def upload_video(
    title: str = Form(...),
    description: str = Form(""),
    category_id: int = Form(...),
    video: UploadFile = File(...),
    admin: dict = Depends(require_admin)
):

    title = title.strip()

    # Validate title
    if not title or len(title) > 200:
        raise HTTPException(
            status_code=400,
            detail="Invalid video title"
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
            detail="Video size must be below 50 MB"
        )

    # Basic MP4 signature validation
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

    # Generate unique file name
    storage_path = f"{uuid4()}.mp4"

    # Upload video to private storage
    try:
        supabase.storage.from_("videos").upload(
            path=storage_path,
            file=video_data,
            file_options={
                "content-type": "video/mp4"
            }
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Video upload failed"
        )

    # Save video information in database
    try:
        result = supabase.table("videos").insert({
            "title": title,
            "description": description,
            "category_id": category_id,
            "storage_path": storage_path,
            "uploaded_by": admin["id"]
        }).execute()

    except Exception:
        # Remove uploaded file if database insert fails
        try:
            supabase.storage.from_("videos").remove(
                [storage_path]
            )
        except Exception:
            pass

        raise HTTPException(
            status_code=500,
            detail="Unable to save video information"
        )

    return {
        "status": "success",
        "message": "Video uploaded successfully",
        "video": result.data[0]
    }
