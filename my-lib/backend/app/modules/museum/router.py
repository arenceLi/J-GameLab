from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, Response

from app.core.modules import AppModule, module_manifest, register_module
from app.modules.museum.service import cover_path, get_game, list_games

router = APIRouter(prefix="/api", tags=["museum"])


@router.get("/modules")
def api_modules():
    return {"modules": module_manifest()}


@router.get("/games")
def api_games():
    games = list_games()
    return {"count": len(games), "games": games}


@router.get("/games/{game_id}")
def api_game(game_id: str):
    game = get_game(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="找不到这件作品")
    return game


@router.get("/games/{game_id}/cover")
def api_cover(game_id: str):
    path = cover_path(game_id)
    if not path or not path.exists():
        svg = (
            "<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500'>"
            "<rect width='100%' height='100%' fill='#f6d58a'/>"
            "<text x='50%' y='50%' text-anchor='middle' fill='#8a5a12' "
            "font-size='42' font-family='Microsoft YaHei'>小小游戏</text></svg>"
        )
        return Response(content=svg, media_type="image/svg+xml")
    media = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".gif": "image/gif",
        ".svg": "image/svg+xml",
    }.get(path.suffix.lower(), "application/octet-stream")
    return FileResponse(path, media_type=media, headers={"Cache-Control": "no-store"})


def register() -> None:
    register_module(
        AppModule(
            id="museum",
            title="游戏博物馆",
            description="用卡片展示 games 目录里每件作品的最新可玩版本。",
            router=router,
            frontend_entry="museum",
        )
    )
