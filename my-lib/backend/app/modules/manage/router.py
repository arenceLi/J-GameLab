from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.core.modules import AppModule, register_module
from app.modules.museum.service import delete_game, rename_game

router = APIRouter(prefix="/api", tags=["manage"])


class RenameBody(BaseModel):
    name: str = Field(min_length=1, max_length=30)


class DeleteBody(BaseModel):
    password: str = Field(min_length=1, max_length=20)


@router.patch("/games/{game_id}")
def api_rename(game_id: str, body: RenameBody):
    try:
        game = rename_game(game_id, body.name)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    if not game:
        raise HTTPException(status_code=404, detail="找不到这件作品")
    return game


@router.post("/games/{game_id}/delete")
def api_delete(game_id: str, body: DeleteBody):
    try:
        deleted = delete_game(game_id, body.password)
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    if not deleted:
        raise HTTPException(status_code=404, detail="找不到这件作品")
    return {"ok": True, "id": game_id}


def register() -> None:
    register_module(
        AppModule(
            id="manage",
            title="作品管理",
            description="修改展厅里的游戏名称，或在家长口令确认后删除作品文件夹。",
            router=router,
            frontend_entry="manage",
        )
    )
