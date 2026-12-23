from __future__ import annotations

import re
from pathlib import Path

GAME_ID_RE = re.compile(r"^G-[A-Za-z0-9-]+$")
VERSION_RE = re.compile(r"^v\d+$")


def is_game_id(value: str) -> bool:
    return bool(GAME_ID_RE.fullmatch(value or ""))


def is_version(value: str) -> bool:
    return bool(VERSION_RE.fullmatch(value or ""))


def safe_under(root: Path, *parts: str) -> Path | None:
    """Resolve a path and reject anything that escapes root."""
    root = root.resolve()
    candidate = root.joinpath(*parts).resolve()
    try:
        candidate.relative_to(root)
    except ValueError:
        return None
    return candidate


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")
