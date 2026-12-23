from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import COVERS_DIR, FRONTEND_DIR, GAMES_DIR
from app.core.modules import load_modules, mount_modules
from app.modules.manage.router import register as register_manage
from app.modules.memory.router import register as register_memory
from app.modules.museum.router import register as register_museum
from app.modules.play.router import register as register_play

COVERS_DIR.mkdir(parents=True, exist_ok=True)
GAMES_DIR.mkdir(parents=True, exist_ok=True)

load_modules([register_museum, register_memory, register_play, register_manage])

app = FastAPI(title="Jeffrey的游戏博物馆", version="1.0.0")
mount_modules(app)


@app.get("/")
def index():
    return FileResponse(FRONTEND_DIR / "index.html")


app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
