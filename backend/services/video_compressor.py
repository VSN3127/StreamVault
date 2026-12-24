import subprocess
import json
import re
import math
import time

from pathlib import Path
from fractions import Fraction
from tempfile import TemporaryDirectory


# ==========================================
# COMPRESSION SETTINGS
# ==========================================

DEFAULT_CRF = 18
MIN_SSIM = 0.98
COMPRESSION_TIMEOUT = 600
COMPRESSION_PRESET = "veryfast"


# ==========================================
# EXECUTE FFMPEG AND FFPROBE COMMANDS
# ==========================================

def run_command(command, timeout=60):

    return subprocess.run(
        command,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
        check=True
    )


# ==========================================
# GET VIDEO INFORMATION
# ==========================================

def get_video_info(video_path):

    command = [
        "ffprobe",
        "-v", "error",
        "-show_streams",
        "-show_format",
        "-of", "json",
        str(video_path)
    ]

    result = run_command(command)

    data = json.loads(result.stdout)

    video = next(
        stream for stream in data["streams"]
        if stream["codec_type"] == "video"
        and not stream.get(
            "disposition", {}
        ).get("attached_pic")
    )

    return {
        "width": video["width"],
        "height": video["height"],
        "fps": float(
            Fraction(video["avg_frame_rate"])
        ),
        "codec": video["codec_name"],
        "pixel_format": video.get("pix_fmt"),
        "color_transfer": video.get("color_transfer"),
        "duration": float(data["format"]["duration"]),
        "size_bytes": Path(video_path).stat().st_size
    }


# ==========================================
# SSIM QUALITY VERIFICATION
# ==========================================

def calculate_ssim(original_path, compressed_path):

    command = [
        "ffmpeg",
        "-nostdin",
        "-hide_banner",

        "-i", str(original_path),
        "-i", str(compressed_path),

        "-filter_complex",
        "[0:v:0]settb=AVTB,setpts=PTS-STARTPTS[original];"
        "[1:v:0]settb=AVTB,setpts=PTS-STARTPTS[compressed];"
        "[original][compressed]ssim",

        "-an",
        "-f", "null",
        "-"
    ]

    result = run_command(
        command,
        timeout=COMPRESSION_TIMEOUT
    )

    matches = re.findall(
        r"All:([0-9.]+)",
        result.stderr
    )

    if not matches:
        raise RuntimeError("SSIM score not found")

    return float(matches[-1])


# ==========================================
# SINGLE VIDEO COMPRESSION ATTEMPT
# ==========================================

def compress_single_attempt(video_data, crf=DEFAULT_CRF):

    if crf not in (16, 18, 20, 23):
        raise ValueError("Invalid compression quality")

    original_size = len(video_data)

    if original_size == 0:
        raise ValueError("Video is empty")

    metadata = {
        "original_size_bytes": original_size,
        "compressed_size_bytes": original_size,
        "saved_bytes": 0,
        "saved_percentage": 0.0,
        "compression_applied": False,
        "compression_quality": crf,
        "compression_preset": COMPRESSION_PRESET,
        "quality_score": None,
        "message": ""
    }

    with TemporaryDirectory() as temp_dir:

        input_path = Path(temp_dir) / "original.mp4"

        output_path = Path(temp_dir) / "compressed.mp4"

        try:

            input_path.write_bytes(video_data)

            original_info = get_video_info(input_path)

            metadata["width"] = original_info["width"]
            metadata["height"] = original_info["height"]
            metadata["fps"] = original_info["fps"]

            # Avoid unsupported formats and HDR
            if (
                original_info["pixel_format"] != "yuv420p"
                or original_info["color_transfer"]
                in ("smpte2084", "arib-std-b67")
            ):

                metadata["message"] = (
                    "Unsupported format for safe compression. "
                    "Original video retained."
                )

                return video_data, metadata

            # FFmpeg compression command
            command = [
                "ffmpeg",

                "-nostdin",
                "-hide_banner",
                "-y",

                "-i", str(input_path),

                "-map", "0:V:0",
                "-map", "0:a?",

                "-c:v", "libx264",
                "-crf", str(crf),

                "-preset", COMPRESSION_PRESET,

                "-pix_fmt", "yuv420p",

                "-fps_mode", "passthrough",

                "-c:a", "copy",

                "-movflags", "+faststart",

                str(output_path)
            ]

            print(
                "FFmpeg encoding started",
                flush=True
            )

            run_command(
                command,
                timeout=COMPRESSION_TIMEOUT
            )

            compressed_info = get_video_info(output_path)

            compressed_size = compressed_info["size_bytes"]

            metadata["candidate_size_bytes"] = compressed_size

            # Check whether compression reduces size
            if compressed_size >= original_size:

                metadata["message"] = (
                    "Compression did not reduce file size. "
                    "Original video retained."
                )

                return video_data, metadata

            # Verify resolution
            same_resolution = (
                original_info["width"]
                == compressed_info["width"]
                and
                original_info["height"]
                == compressed_info["height"]
            )

            # Verify frame rate
            same_fps = math.isclose(
                original_info["fps"],
                compressed_info["fps"],
                rel_tol=0.001,
                abs_tol=0.01
            )

            # Verify duration
            same_duration = math.isclose(
                original_info["duration"],
                compressed_info["duration"],
                rel_tol=0,
                abs_tol=0.1
            )

            # Reject if video properties changed
            if not (
                same_resolution
                and same_fps
                and same_duration
            ):

                metadata["message"] = (
                    "Video properties changed. "
                    "Original video retained."
                )

                return video_data, metadata

            print(
                "SSIM quality verification started",
                flush=True
            )

            # SSIM quality verification
            quality_score = calculate_ssim(
                input_path,
                output_path
            )

            metadata["quality_score"] = round(
                quality_score, 6
            )

            # Reject low-quality compression
            if quality_score < MIN_SSIM:

                metadata["message"] = (
                    "Quality verification failed. "
                    "Original video retained."
                )

                return video_data, metadata

            # Read compressed video
            compressed_data = output_path.read_bytes()

            # Calculate storage savings
            saved_bytes = original_size - compressed_size

            saved_percentage = (
                saved_bytes / original_size
            ) * 100

            # Update compression metadata
            metadata.update({

                "compressed_size_bytes": compressed_size,

                "saved_bytes": saved_bytes,

                "saved_percentage": round(
                    saved_percentage, 2
                ),

                "compression_applied": True,

                "message": "Video compressed successfully."

            })

            return compressed_data, metadata

        except (
            subprocess.CalledProcessError,
            subprocess.TimeoutExpired,
            OSError,
            RuntimeError,
            ValueError,
            KeyError,
            StopIteration,
            ZeroDivisionError
        ) as error:

            metadata["message"] = (
                f"Compression failed ({type(error).__name__}). "
                "Original video retained."
            )

            return video_data, metadata


# ==========================================
# FAST ADAPTIVE SMART VIDEO COMPRESSION
# ==========================================

def compress_video(video_data, crf=DEFAULT_CRF):

    start_time = time.perf_counter()

    # Maximum two compression attempts
    quality_levels = {
        16: [16, 23],
        18: [18, 23],
        23: [23]
    }

    if crf not in quality_levels:
        raise ValueError("Invalid compression quality")

    attempts = []

    final_result = None

    print("\n====================================")

    print("Fast adaptive compression started")

    print(f"Original size: {len(video_data)} bytes")

    print(f"Encoding preset: {COMPRESSION_PRESET}")

    print(f"Requested CRF: {crf}")

    print("====================================", flush=True)

    # Try different compression quality levels
    for current_crf in quality_levels[crf]:

        attempt_start_time = time.perf_counter()

        print(
            f"\nTrying compression with CRF {current_crf}",
            flush=True
        )

        compressed_data, result = compress_single_attempt(
            video_data,
            crf=current_crf
        )

        # Calculate individual attempt time
        attempt_time = round(
            time.perf_counter() - attempt_start_time,
            2
        )

        # Store attempt information
        attempt_info = {

            "crf": current_crf,

            "candidate_size_bytes": result.get(
                "candidate_size_bytes"
            ),

            "quality_score": result.get(
                "quality_score"
            ),

            "compression_applied": result[
                "compression_applied"
            ],

            "processing_time_seconds": attempt_time,

            "message": result["message"]

        }

        attempts.append(attempt_info)

        final_result = result

        print(f"Result: {result['message']}")

        print(f"Attempt time: {attempt_time} seconds")

        # Stop when compression succeeds
        if result["compression_applied"]:

            result["adaptive_compression"] = True

            result["requested_quality"] = crf

            result["selected_crf"] = current_crf

            result["total_attempts"] = len(attempts)

            result["attempts"] = attempts

            result["processing_time_seconds"] = round(
                time.perf_counter() - start_time,
                2
            )

            print("\n====================================")

            print("Adaptive compression successful")

            print(f"Selected CRF: {current_crf}")

            print(
                f"Original size: "
                f"{result['original_size_bytes']} bytes"
            )

            print(
                f"Compressed size: "
                f"{result['compressed_size_bytes']} bytes"
            )

            print(
                f"Storage saved: "
                f"{result['saved_percentage']}%"
            )

            print(
                f"SSIM score: "
                f"{result['quality_score']}"
            )

            print(
                f"Total processing time: "
                f"{result['processing_time_seconds']} seconds"
            )

            print("====================================", flush=True)

            return compressed_data, result

        # Stop retrying unsupported formats
        if result["message"].startswith(
            "Unsupported format"
        ):
            break

        # Stop retrying processing errors
        if result["message"].startswith(
            "Compression failed"
        ):
            break

    # Retain original if all attempts fail
    final_result["adaptive_compression"] = True

    final_result["requested_quality"] = crf

    final_result["selected_crf"] = None

    final_result["total_attempts"] = len(attempts)

    final_result["attempts"] = attempts

    final_result["quality_score"] = None

    # Preserve the actual fallback reason
    final_result["fallback_reason"] = final_result["message"]

    final_result["message"] = (
        "Adaptive compression could not safely "
        "reduce file size. Original video retained."
    )

    final_result["processing_time_seconds"] = round(
        time.perf_counter() - start_time,
        2
    )

    print("\n====================================")

    print("Original video retained")

    print(f"Total attempts: {len(attempts)}")

    print(
        f"Reason: {final_result['fallback_reason']}"
    )

    print(
        f"Total processing time: "
        f"{final_result['processing_time_seconds']} seconds"
    )

    print("====================================", flush=True)

    return video_data, final_result