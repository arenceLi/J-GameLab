"""Capture a cover screenshot for each playable game. Optional helper."""

from __future__ import annotations

import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
COVERS = ROOT / "data" / "covers"
BASE = "http://127.0.0.1:8765"


def main() -> int:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("playwright unavailable")
        return 1

    COVERS.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(f"{BASE}/api/games") as response:
        payload = json.loads(response.read().decode("utf-8"))

    games = [game for game in payload.get("games", []) if game.get("playable")]
    if not games:
        print("no playable games")
        return 0

    with sync_playwright() as playwright:
        try:
            browser = playwright.chromium.launch(channel="msedge")
        except Exception:
            browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        for game in games:
            url = BASE + game["play_url"]
            version = game.get("version") or "latest"
            target = COVERS / f"{game['id']}-{version}.png"
            try:
                page.goto(url, wait_until="domcontentloaded", timeout=15000)
                page.wait_for_timeout(800)
                page.screenshot(path=str(target), full_page=False)
                print(f"captured {game['id']}")
            except Exception as error:
                print(f"skip {game['id']}: {error}")
        browser.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
