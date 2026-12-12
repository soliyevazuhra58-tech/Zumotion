"""Python SDK for the Zumotion CLI.

Install the Zumotion Node CLI separately (npm install -g zumotion), then
install this package with: pip install ./python-sdk.
"""
from __future__ import annotations

import json
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional, Union

PathLike = Union[str, Path]


class ZumotionError(RuntimeError):
    """Raised when the Zumotion CLI reports an error."""


@dataclass
class Project:
    """A local .zum project that can be validated, previewed and rendered."""
    path: Path

    @classmethod
    def open(cls, path: PathLike) -> "Project":
        target = Path(path).expanduser().resolve()
        if not target.is_file():
            raise FileNotFoundError(target)
        if target.suffix != ".zum":
            raise ValueError("Zumotion project files must use the .zum extension")
        return cls(target)

    @classmethod
    def create(cls, path: PathLike, source: str) -> "Project":
        target = Path(path).expanduser().resolve()
        if target.suffix != ".zum":
            raise ValueError("Zumotion project files must use the .zum extension")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(source, encoding="utf-8")
        return cls(target)

    @property
    def source(self) -> str:
        return self.path.read_text(encoding="utf-8")

    @source.setter
    def source(self, value: str) -> None:
        self.path.write_text(value, encoding="utf-8")

    def _run(self, *args: str) -> str:
        executable = shutil.which("zumotion")
        if not executable:
            raise ZumotionError("Zumotion CLI not found. Install it with: npm install -g zumotion")
        result = subprocess.run([executable, *args], cwd=self.path.parent,
                                text=True, capture_output=True, check=False)
        if result.returncode:
            raise ZumotionError((result.stderr or result.stdout).strip())
        return result.stdout.strip()

    def validate(self) -> dict[str, Any]:
        """Compile the project and return its parsed AST as a Python dictionary."""
        output = self._run(str(self.path))
        try:
            return json.loads(output)
        except json.JSONDecodeError as exc:
            raise ZumotionError("CLI did not return valid compiled project JSON") from exc

    def preview(self) -> str:
        """Return the scene timeline summary."""
        return self._run("preview", str(self.path))

    def render(self, output: PathLike = "frame.svg", *, time: float = 0.0,
               scene: Optional[str] = None) -> Path:
        """Render one SVG frame and return its output path."""
        target = Path(output).expanduser().resolve()
        args = ["render", str(self.path), "--time", str(float(time)), "--output", str(target)]
        if scene:
            args.extend(["--scene", scene])
        self._run(*args)
        return target

    def build(self, output: Optional[PathLike] = None, *, format: Optional[str] = None) -> str:
        """Export the project as a video or GIF using the installed CLI."""
        args = ["build", str(self.path)]
        if output is not None:
            args.extend(["--output", str(Path(output).expanduser().resolve())])
        if format is not None:
            if format not in {"mp4", "webm", "gif"}:
                raise ValueError("format must be mp4, webm or gif")
            args.extend(["--format", format])
        return self._run(*args)


def open_project(path: PathLike) -> Project:
    return Project.open(path)


def create_project(path: PathLike, source: str) -> Project:
    return Project.create(path, source)

__all__ = ["Project", "ZumotionError", "open_project", "create_project"]
