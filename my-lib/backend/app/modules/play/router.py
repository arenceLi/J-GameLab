from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from app.config import GAMES_DIR
from app.core.fs import is_game_id, is_version, safe_under
from app.core.modules import AppModule, register_module

router = APIRouter(tags=["play"])

MEDIA_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
}


@router.get("/play/{game_id}/{version}/{file_path:path}")
def play_file(game_id: str, version: str, file_path: str):
    if not is_game_id(game_id) or not is_version(version):
        raise HTTPException(status_code=404, detail="找不到游戏")
    relative = file_path or "index.html"
    target = safe_under(GAMES_DIR, game_id, version, relative)
    version_root = safe_under(GAMES_DIR, game_id, version)
    if not target or not version_root or not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="找不到游戏文件")
    media = MEDIA_TYPES.get(target.suffix.lower(), "application/octet-stream")
    return FileResponse(target, media_type=media)


def register() -> None:
    register_module(
        AppModule(
            id="play",
            title="试玩窗口",
            description="按作品编号和版本，安全地打开本地游戏文件。",
            router=router,
            frontend_entry="play",
        )
    )
