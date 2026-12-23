from pathlib import Path

LIB_ROOT = Path(__file__).resolve().parents[2]
PROJECT_ROOT = LIB_ROOT.parent
GAMES_DIR = PROJECT_ROOT / "games"
FRONTEND_DIR = LIB_ROOT / "frontend"
COVERS_DIR = LIB_ROOT / "data" / "covers"
NAMES_FILE = LIB_ROOT / "data" / "names.json"
PARENT_DELETE_PIN = "1212"
HOST = "127.0.0.1"
PORT = 8765
