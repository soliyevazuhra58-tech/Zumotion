"""Minimal Python-to-Zumotion CLI bridge."""
from __future__ import annotations

import argparse
import subprocess
from pathlib import Path


def render_frame(source: Path, timestamp: float, output: Path) -> None:
    subprocess.run(
        [
            "zumotion",
            "render",
            str(source),
            "--time",
            str(timestamp),
            "--output",
            str(output),
        ],
        check=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Render a Zumotion SVG frame")
    parser.add_argument("source", type=Path)
    parser.add_argument("--time", type=float, default=0.0)
    parser.add_argument("--output", type=Path, default=Path("frame.svg"))
    args = parser.parse_args()
    render_frame(args.source, args.time, args.output)


if __name__ == "__main__":
    main()
