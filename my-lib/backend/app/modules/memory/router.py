from fastapi import APIRouter, HTTPException

from app.core.modules import AppModule, register_module
from app.modules.museum.service import memory_payload

router = APIRouter(prefix="/api", tags=["memory"])


@router.get("/games/{game_id}/memory")
def api_memory(game_id: str):
    payload = memory_payload(game_id)
    if not payload:
        raise HTTPException(status_code=404, detail="找不到这件作品")
    return payload


def register() -> None:
    register_module(
        AppModule(
            id="memory",
            title="创作记录",
            description="读取作品目录里的 memory.md，给小朋友和家长查看。",
            router=router,
            frontend_entry="memory",
        )
    )
