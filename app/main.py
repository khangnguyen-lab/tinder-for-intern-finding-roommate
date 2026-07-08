"""InternRoomie — Tinder-style roommate matching for interns.

FastAPI application entry point: REST API, WebSocket endpoint for real-time
chat, and the React SPA frontend (built into web/dist, with static/ fallback).
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import UPLOAD_DIR
from app.database import Base, engine
from app.deps import COOKIE_NAME
from app.routers import admin, auth, matches, messages, profiles, safety, swipes
from app.security import decode_token
from app.ws import manager

ROOT = Path(__file__).resolve().parent.parent
WEB_DIST = ROOT / "web" / "dist"
LEGACY_STATIC = ROOT / "static"
FRONTEND_DIR = WEB_DIST if (WEB_DIST / "index.html").exists() else LEGACY_STATIC


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="InternRoomie", version="2.0.0", lifespan=lifespan)

app.include_router(auth.router)
app.include_router(profiles.router)
app.include_router(swipes.router)
app.include_router(matches.router)
app.include_router(messages.router)
app.include_router(admin.router)
app.include_router(safety.router)


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    token = ws.cookies.get(COOKIE_NAME) or ws.query_params.get("token")
    payload = decode_token(token) if token else None
    if not payload:
        await ws.close(code=4401)
        return
    user_id = payload["sub"]
    await manager.connect(user_id, ws)
    try:
        while True:
            data = await ws.receive_json()
            if data.get("type") == "typing" and data.get("to_user_id"):
                await manager.send_to_user(
                    data["to_user_id"],
                    {"type": "typing", "match_id": data.get("match_id"), "user_id": user_id},
                )
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(user_id, ws)


app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

if (FRONTEND_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")
if LEGACY_STATIC.exists():
    app.mount("/static", StaticFiles(directory=LEGACY_STATIC), name="static")


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/{full_path:path}", include_in_schema=False)
def spa_fallback(full_path: str) -> FileResponse:
    """Serve the SPA for client-side routes; keep API/WS/uploads alone."""
    if full_path.startswith(("api/", "ws", "uploads/", "docs", "openapi", "redoc", "assets/", "static/")):
        from fastapi import HTTPException

        raise HTTPException(status_code=404)
    candidate = FRONTEND_DIR / full_path
    if candidate.is_file():
        return FileResponse(candidate)
    return FileResponse(FRONTEND_DIR / "index.html")
