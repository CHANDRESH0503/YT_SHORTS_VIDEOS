#!/usr/bin/env python3
"""Create contact sheets and a presentation-order index for one local video."""

import argparse
import csv
import json
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory


def write_review(source: Path, destination: Path, width: int, columns: int, rows: int) -> None:
    if destination.exists() or destination.is_symlink():
        raise ValueError(f"output already exists: {destination}")

    probe = subprocess.run(
        [
            "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_frames",
            "-show_entries", "frame=best_effort_timestamp_time", "-of", "json",
            str(source),
        ],
        check=True, capture_output=True, text=True,
    )
    frames = json.loads(probe.stdout).get("frames", [])
    if not frames or any(frame.get("best_effort_timestamp_time", "N/A") == "N/A" for frame in frames):
        raise ValueError("the first video stream must have timestamped frames")

    page_size = columns * rows
    destination.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".frame-review-", dir=destination.parent) as temp:
        staging = Path(temp) / "review"
        staging.mkdir()
        filters = f"scale={width}:-2,tile={columns}x{rows}:padding=2:margin=2"
        subprocess.run(
            [
                "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(source),
                "-map", "0:v:0", "-vf", filters, "-fps_mode", "passthrough",
                "-c:v", "mjpeg", "-q:v", "3", str(staging / "sheet-%05d.jpg"),
            ],
            check=True,
        )
        pages = sorted(staging.glob("sheet-*.jpg"))
        expected_pages = (len(frames) + page_size - 1) // page_size
        if len(pages) != expected_pages:
            raise ValueError(f"expected {expected_pages} sheets for {len(frames)} frames, got {len(pages)}")

        with (staging / "frames.csv").open("w", newline="", encoding="utf-8") as index:
            writer = csv.writer(index)
            writer.writerow(["frame", "timestamp_seconds", "sheet", "row", "column"])
            for number, frame in enumerate(frames):
                page, tile = divmod(number, page_size)
                row, column = divmod(tile, columns)
                writer.writerow([number, frame["best_effort_timestamp_time"], pages[page].name, row + 1, column + 1])

        if destination.exists() or destination.is_symlink():
            raise ValueError(f"output already exists: {destination}")
        staging.rename(destination)
    print(f"{len(frames)} frames across {expected_pages} sheets in {destination}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path, help="new directory for the sheets and frames.csv")
    parser.add_argument("--width", type=int, default=120, help="thumbnail width in pixels")
    parser.add_argument("--columns", type=int, default=10)
    parser.add_argument("--rows", type=int, default=6)
    args = parser.parse_args()
    if min(args.width, args.columns, args.rows) < 1:
        parser.error("width, columns and rows must be positive")
    if not args.video.is_file():
        parser.error(f"video does not exist: {args.video}")
    for executable in ("ffmpeg", "ffprobe"):
        if not shutil.which(executable):
            parser.error(f"{executable} is required")

    try:
        write_review(args.video.resolve(), args.output.absolute(), args.width, args.columns, args.rows)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
