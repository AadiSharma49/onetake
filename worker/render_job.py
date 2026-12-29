import subprocess
import tempfile
from pathlib import Path

from db import fetch_recording, save_render_output, set_render_status
from ffmpeg_filters import build_trim_filter
from storage import download_and_concatenate_raw, upload_file

CAMERA_BUBBLE_WIDTH = 320


def render_project(job: dict) -> None:
    """Render job entrypoint - see worker.py, which owns retry/dead-letter
    handling on failure. The cut list, protected point segments, and SRT
    text are already computed by the Next.js app (see src/lib/render) —
    this job is purely mechanical: download tracks, run ffmpeg, upload.
    """
    render_id = job["renderId"]
    project_id = job["projectId"]

    set_render_status(render_id, "PROCESSING")
    with tempfile.TemporaryDirectory() as tmp_str:
        tmp = Path(tmp_str)

        screen_path = _download_track(job.get("screenRecordingId"), tmp, "screen.raw")
        camera_path = _download_track(job.get("cameraRecordingId"), tmp, "camera.raw")
        mic_recording = fetch_recording(job["micRecordingId"])
        mic_path = download_and_concatenate_raw(mic_recording["storage_key_prefix"], tmp, "mic.raw")

        combined_path = _combine_tracks(screen_path, camera_path, mic_path, tmp)
        trimmed_path = _apply_keep_ranges(combined_path, job["keepRangesMs"], tmp, "final.mp4")

        srt_path = tmp / "output.srt"
        srt_path.write_text(job["srt"], encoding="utf-8")

        output_key = f"renders/{project_id}/{render_id}/output.mp4"
        srt_key = f"renders/{project_id}/{render_id}/output.srt"
        upload_file(trimmed_path, output_key)
        upload_file(srt_path, srt_key)

        highlight_key = None
        highlight_ranges = job.get("highlightKeepRangesMs") or []
        if highlight_ranges:
            highlight_path = _apply_keep_ranges(combined_path, highlight_ranges, tmp, "highlight.mp4")
            highlight_key = f"renders/{project_id}/{render_id}/highlight.mp4"
            upload_file(highlight_path, highlight_key)

    save_render_output(render_id, output_key, srt_key, highlight_key)


def _download_track(recording_id: str | None, work_dir: Path, output_name: str) -> Path | None:
    if recording_id is None:
        return None
    recording = fetch_recording(recording_id)
    if recording is None:
        return None
    return download_and_concatenate_raw(recording["storage_key_prefix"], work_dir, output_name)


def _combine_tracks(
    screen_path: Path | None, camera_path: Path | None, mic_path: Path, work_dir: Path
) -> Path:
    """Screen (or camera, if that's all there is) as the main video, camera
    overlaid as a corner bubble when both exist. Mic is the only audio
    track used — the screen/camera captures' own audio, if any, is dropped
    so there's no echo against the dedicated mic track.
    """
    output_path = work_dir / "combined.mp4"

    if screen_path and camera_path:
        filter_complex = (
            f"[1:v]scale={CAMERA_BUBBLE_WIDTH}:-1[cam];"
            "[0:v][cam]overlay=W-w-20:H-h-20[v]"
        )
        cmd = [
            "ffmpeg", "-y",
            "-i", str(screen_path),
            "-i", str(camera_path),
            "-i", str(mic_path),
            "-filter_complex", filter_complex,
            "-map", "[v]", "-map", "2:a",
            "-c:v", "libx264", "-c:a", "aac", "-shortest",
            str(output_path),
        ]
    else:
        main_video = screen_path or camera_path
        cmd = [
            "ffmpeg", "-y",
            "-i", str(main_video),
            "-i", str(mic_path),
            "-map", "0:v", "-map", "1:a",
            "-c:v", "libx264", "-c:a", "aac", "-shortest",
            str(output_path),
        ]

    subprocess.run(cmd, check=True, capture_output=True)
    return output_path


def _apply_keep_ranges(
    input_path: Path, keep_ranges_ms: list[dict], work_dir: Path, output_name: str
) -> Path:
    """Cuts input_path down to just keep_ranges_ms via ffmpeg trim+concat —
    the same technique for both video and audio streams, stitched back
    together with the concat filter rather than the concat demuxer since
    these are in-memory trims of one file, not separate files on disk.
    """
    if not keep_ranges_ms:
        raise RuntimeError("No keep ranges — nothing to render")

    output_path = work_dir / output_name
    filter_complex = build_trim_filter(keep_ranges_ms)

    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", str(input_path),
            "-filter_complex", filter_complex,
            "-map", "[outv]", "-map", "[outa]",
            str(output_path),
        ],
        check=True,
        capture_output=True,
    )
    return output_path
