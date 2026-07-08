"""InternRoomie — Tinder-style roommate matching for interns.

FastAPI application entry point: REST API, WebSocket endpoint for real-time
chat, and the static single-page frontend.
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

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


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
            # Relay typing indicators to the other participant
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
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")
