
import subprocess
import tempfile
import math
from pathlib import Path


def get_video_duration(video_path):

    command = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(video_path)
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        check=True,
        timeout=30
    )

    duration = float(result.stdout.strip())

    if not math.isfinite(duration) or duration <= 0:
        raise ValueError("Invalid video duration")

    return duration


def generate_thumbnail(video_path, thumbnail_path, duration):

    timestamp = min(duration * 0.1, 5)

    command = [
        "ffmpeg",
        "-nostdin",
        "-y",
        "-ss", str(timestamp),
        "-i", str(video_path),
        "-map", "0:v:0",
        "-frames:v", "1",
        "-vf", "scale=640:-2",
        "-q:v", "3",
        str(thumbnail_path)
    ]

    subprocess.run(
        command,
        capture_output=True,
        check=True,
        timeout=60
    )

    if not thumbnail_path.is_file():
        raise ValueError("Thumbnail generation failed")


def process_video(video_data):

    with tempfile.TemporaryDirectory() as temp_dir:

        video_path = Path(temp_dir) / "video.mp4"
        thumbnail_path = Path(temp_dir) / "thumbnail.jpg"

        video_path.write_bytes(video_data)

        duration = get_video_duration(video_path)

        generate_thumbnail(
            video_path,
            thumbnail_path,
            duration
        )

        thumbnail_data = thumbnail_path.read_bytes()

        return {
            "duration_seconds": math.ceil(duration),
            "thumbnail_data": thumbnail_data
        }
