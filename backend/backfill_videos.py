
from uuid import uuid4

from services.supabase_client import supabase
from services.video_processor import process_video


def backfill_videos():

    result = (
        supabase.table("videos")
        .select(
            "id, title, storage_path, "
            "thumbnail_path, duration_seconds"
        )
        .execute()
    )

    updated = 0
    skipped = 0
    failed = 0

    for video in result.data:

        # Skip already processed videos
        if (
            video["thumbnail_path"]
            and video["duration_seconds"] > 0
        ):
            print("Skipped:", video["title"])
            skipped += 1
            continue

        print("Processing:", video["title"])

        thumbnail_path = None
        uploaded = False
        update_started = False

        try:

            # Read existing private video
            video_data = (
                supabase.storage
                .from_("videos")
                .download(video["storage_path"])
            )

            # Generate thumbnail and duration
            processed = process_video(video_data)

            thumbnail_path = video["thumbnail_path"]

            # Upload thumbnail only if missing
            if not thumbnail_path:

                thumbnail_path = f"{uuid4()}.jpg"

                supabase.storage.from_("thumbnails").upload(
                    path=thumbnail_path,
                    file=processed["thumbnail_data"],
                    file_options={
                        "content-type": "image/jpeg"
                    }
                )

                uploaded = True

            # Update existing database record
            update_started = True

            supabase.table("videos").update({

                "thumbnail_path": thumbnail_path,

                "duration_seconds":
                    processed["duration_seconds"]

            }).eq("id", video["id"]).execute()

            updated += 1

            print("Success:", video["title"])

        except Exception as error:

            if uploaded and not update_started:

                try:
                    supabase.storage.from_("thumbnails").remove(
                        [thumbnail_path]
                    )
                except Exception:
                    pass

            failed += 1

            print("Failed:", video["title"])
            print("Error type:", type(error).__name__)

    print("\nBackfill completed")
    print("Updated:", updated)
    print("Skipped:", skipped)
    print("Failed:", failed)


if __name__ == "__main__":

    backfill_videos()
