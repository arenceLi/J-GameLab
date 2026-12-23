$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $Root "backend")
Write-Host "Jeffrey的游戏博物馆: http://127.0.0.1:8765"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8765
