from __future__ import annotations

import json
import re
import shutil
from datetime import datetime
from html import escape
from pathlib import Path

from app.config import COVERS_DIR, GAMES_DIR, NAMES_FILE, PARENT_DELETE_PIN
from app.core.fs import is_game_id, is_version, read_text, safe_under

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}
COVER_NAMES = ("cover.png", "cover.jpg", "screenshot.png", "screenshot.jpg")
ASSET_HINTS = (
    "bg",
    "background",
    "victory",
    "sky",
    "maze",
    "house",
    "night",
    "hero",
    "prince",
)


def list_game_dirs() -> list[Path]:
    if not GAMES_DIR.exists():
        return []
    dirs = [path for path in GAMES_DIR.iterdir() if path.is_dir() and is_game_id(path.name)]
    return sorted(dirs, key=lambda path: path.name, reverse=True)


def list_versions(game_dir: Path) -> list[str]:
    versions = [
        path.name
        for path in game_dir.iterdir()
        if path.is_dir() and is_version(path.name) and (path / "index.html").exists()
    ]
    return sorted(versions, key=lambda name: int(name[1:]))


def parse_memory_fields(text: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    for line in text.splitlines():
        match = re.match(r"^-+\s*(?:[\U0001F300-\U0001FAFF]\s*)?(.+?)：\s*(.*)$", line)
        if match:
            fields[match.group(1).strip()] = match.group(2).strip()
    return fields


def section_text(text: str, heading: str) -> str:
    pattern = rf"^#+\s*.*{re.escape(heading)}.*$"
    lines = text.splitlines()
    start = None
    for index, line in enumerate(lines):
        if re.match(pattern, line.strip()):
            start = index + 1
            break
    if start is None:
        return ""
    collected: list[str] = []
    for line in lines[start:]:
        if line.startswith("#"):
            break
        collected.append(line)
    return "\n".join(collected).strip()


def table_value(text: str, label: str) -> str:
    for line in text.splitlines():
        if label in line and "|" in line:
            cells = [cell.strip() for cell in line.strip("|").split("|")]
            if len(cells) >= 2:
                return cells[1]
    return ""


def html_title(index_path: Path) -> str:
    if not index_path.exists():
        return ""
    match = re.search(r"<title>(.*?)</title>", read_text(index_path), re.I | re.S)
    return match.group(1).strip() if match else ""


def clean_name(value: str) -> str:
    value = (value or "").strip()
    value = value.strip("《》")
    value = re.sub(r"（暂定）|\(暂定\)", "", value).strip()
    return value


def parse_created_at(game_id: str, game_dir: Path) -> str:
    match = re.match(r"^G-(\d{8})-(\d{6})$", game_id)
    if match:
        stamp = datetime.strptime(match.group(1) + match.group(2), "%Y%m%d%H%M%S")
        return stamp.strftime("%Y-%m-%d %H:%M")
    stamp = datetime.fromtimestamp(game_dir.stat().st_mtime)
    return stamp.strftime("%Y-%m-%d %H:%M")


def pick_latest_version(game_dir: Path, memory_text: str = "") -> str | None:
    versions = list_versions(game_dir)
    if not versions:
        return None
    return versions[-1]


def load_name_overrides() -> dict[str, str]:
    if not NAMES_FILE.exists():
        return {}
    try:
        data = json.loads(NAMES_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    if not isinstance(data, dict):
        return {}
    return {str(key): str(value) for key, value in data.items() if str(value).strip()}


def save_name_overrides(data: dict[str, str]) -> None:
    NAMES_FILE.parent.mkdir(parents=True, exist_ok=True)
    NAMES_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def find_cover_file(game_id: str, game_dir: Path, version: str | None) -> Path | None:
    if version:
        cached = COVERS_DIR / f"{game_id}-{version}.png"
        if cached.exists():
            return cached
    cached = COVERS_DIR / f"{game_id}.png"
    if cached.exists():
        return cached
    search_roots = [game_dir]
    if version:
        search_roots.append(game_dir / version)
        search_roots.append(game_dir / version / "assets")
    for root in search_roots:
        if not root.exists():
            continue
        for name in COVER_NAMES:
            candidate = root / name
            if candidate.exists():
                return candidate
    if version:
        assets = game_dir / version / "assets"
        if assets.exists():
            images = [path for path in assets.iterdir() if path.suffix.lower() in IMAGE_EXTS]
            for hint in ASSET_HINTS:
                for image in images:
                    if hint in image.stem.lower():
                        return image
            if images:
                return sorted(images, key=lambda path: path.name)[0]
    return None


def summarize_game(game_dir: Path) -> dict:
    game_id = game_dir.name
    memory_path = game_dir / "memory.md"
    memory_text = read_text(memory_path) if memory_path.exists() else ""
    fields = parse_memory_fields(memory_text) if memory_text else {}
    version = pick_latest_version(game_dir, memory_text)
    index_path = game_dir / version / "index.html" if version else None
    handbook_name = clean_name(table_value(memory_text, "游戏名称"))
    title_match = re.search(r"《([^》]+)》", memory_text.splitlines()[0] if memory_text else "")
    page_title = html_title(index_path) if index_path else ""
    override_name = clean_name(load_name_overrides().get(game_id, ""))
    name = (
        override_name
        or page_title
        or handbook_name
        or (title_match.group(1) if title_match else "")
        or game_id
    )
    story = table_value(memory_text, "故事背景") or section_text(memory_text, "故事梗概")
    story = re.sub(r"\s+", " ", story).strip()
    if not story:
        story = "这是一座刚放进博物馆的小游戏。"
    cover = find_cover_file(game_id, game_dir, version)
    playable = bool(version and index_path and index_path.exists())
    status = "可以玩" if playable else "还在做"
    return {
        "id": game_id,
        "name": name,
        "created_at": parse_created_at(game_id, game_dir),
        "summary": story,
        "version": version,
        "status": status,
        "playable": playable,
        "has_memory": memory_path.exists(),
        "cover_url": f"/api/games/{game_id}/cover?v={int(cover.stat().st_mtime)}" if cover else "",
        "play_url": f"/play/{game_id}/{version}/index.html" if playable else "",
        "progress": fields.get("当前进度", ""),
    }


def list_games() -> list[dict]:
    return [summarize_game(path) for path in list_game_dirs()]


def get_game(game_id: str) -> dict | None:
    game_dir = safe_under(GAMES_DIR, game_id)
    if not game_dir or not game_dir.is_dir() or not is_game_id(game_id):
        return None
    return summarize_game(game_dir)


def cover_path(game_id: str) -> Path | None:
    game_dir = safe_under(GAMES_DIR, game_id)
    if not game_dir or not game_dir.is_dir():
        return None
    memory_path = game_dir / "memory.md"
    memory_text = read_text(memory_path) if memory_path.exists() else ""
    version = pick_latest_version(game_dir)
    return find_cover_file(game_id, game_dir, version)


def markdown_to_html(text: str) -> str:
    html: list[str] = []
    in_list = False
    in_table = False
    for raw in text.splitlines():
        line = raw.rstrip()
        if line.startswith("|"):
            cells = [cell.strip() for cell in line.strip("|").split("|")]
            if all(re.fullmatch(r":?-{3,}:?", cell.replace(" ", "")) for cell in cells):
                continue
            tag_row = "".join(f"<td>{inline(cell)}</td>" for cell in cells)
            if not in_table:
                html.append("<table>")
                in_table = True
            html.append(f"<tr>{tag_row}</tr>")
            continue
        if in_table:
            html.append("</table>")
            in_table = False
        if line.startswith("- "):
            if not in_list:
                html.append("<ul>")
                in_list = True
            html.append(f"<li>{inline(line[2:])}</li>")
            continue
        if in_list:
            html.append("</ul>")
            in_list = False
        if not line.strip():
            continue
        if line.startswith("### "):
            html.append(f"<h3>{inline(line[4:])}</h3>")
        elif line.startswith("## "):
            html.append(f"<h2>{inline(line[3:])}</h2>")
        elif line.startswith("# "):
            html.append(f"<h1>{inline(line[2:])}</h1>")
        else:
            html.append(f"<p>{inline(line)}</p>")
    if in_list:
        html.append("</ul>")
    if in_table:
        html.append("</table>")
    return "\n".join(html)


def inline(text: str) -> str:
    text = escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"`(.+?)`", r"<code>\1</code>", text)
    return text


def memory_payload(game_id: str) -> dict | None:
    game = get_game(game_id)
    if not game:
        return None
    memory_path = GAMES_DIR / game_id / "memory.md"
    if not memory_path.exists():
        return {
            "id": game_id,
            "name": game["name"],
            "has_memory": False,
            "html": "<p>这件作品还没有创作记录本。</p>",
            "raw": "",
        }
    raw = read_text(memory_path)
    return {
        "id": game_id,
        "name": game["name"],
        "has_memory": True,
        "html": markdown_to_html(raw),
        "raw": raw,
    }


def rename_game(game_id: str, name: str) -> dict | None:
    game = get_game(game_id)
    if not game:
        return None
    clean = clean_name(name)
    if not clean:
        raise ValueError("名字不能为空")
    if len(clean) > 30:
        raise ValueError("名字太长了")
    overrides = load_name_overrides()
    overrides[game_id] = clean
    save_name_overrides(overrides)
    return get_game(game_id)


def delete_game(game_id: str, password: str) -> bool:
    if password != PARENT_DELETE_PIN:
        raise PermissionError("家长口令不对")
    game_dir = safe_under(GAMES_DIR, game_id)
    if not game_dir or not game_dir.is_dir() or not is_game_id(game_id):
        return False
    shutil.rmtree(game_dir)
    overrides = load_name_overrides()
    if game_id in overrides:
        overrides.pop(game_id)
        save_name_overrides(overrides)
    if COVERS_DIR.exists():
        for cover in COVERS_DIR.glob(f"{game_id}*.png"):
            cover.unlink(missing_ok=True)
    return True
