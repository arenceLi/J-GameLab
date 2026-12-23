from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

from fastapi import APIRouter, FastAPI


@dataclass
class AppModule:
    """One extensible feature. Add a new module instead of editing old ones."""

    id: str
    title: str
    description: str
    router: APIRouter
    frontend_entry: str = ""
    enabled: bool = True
    extras: dict = field(default_factory=dict)


_REGISTRY: list[AppModule] = []


def register_module(module: AppModule) -> None:
    if any(item.id == module.id for item in _REGISTRY):
        raise ValueError(f"module already registered: {module.id}")
    _REGISTRY.append(module)


def list_modules() -> list[AppModule]:
    return [item for item in _REGISTRY if item.enabled]


def mount_modules(app: FastAPI) -> None:
    for module in list_modules():
        app.include_router(module.router)


def module_manifest() -> list[dict]:
    return [
        {
            "id": module.id,
            "title": module.title,
            "description": module.description,
            "frontend_entry": module.frontend_entry,
        }
        for module in list_modules()
    ]


def load_modules(importers: list[Callable[[], None]]) -> None:
    for importer in importers:
        importer()
