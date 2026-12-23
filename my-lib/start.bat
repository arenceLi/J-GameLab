@echo off
cd /d "%~dp0backend"
echo Jeffrey的游戏博物馆: http://127.0.0.1:8765
python -m uvicorn app.main:app --host 127.0.0.1 --port 8765
