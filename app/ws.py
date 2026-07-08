"""WebSocket connection manager for real-time chat and match notifications.

Events pushed to clients (JSON):
    {"type": "new_message", "message": {...}}
    {"type": "new_match",   "match": {...}}
    {"type": "typing",      "match_id": "...", "user_id": "..."}
    {"type": "read",        "match_id": "...", "reader_id": "..."}
"""

import asyncio
import json
from collections import defaultdict

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)
        self._loop: asyncio.AbstractEventLoop | None = None

    async def connect(self, user_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self._loop = asyncio.get_running_loop()
        self._connections[user_id].add(ws)

    def disconnect(self, user_id: str, ws: WebSocket) -> None:
        self._connections[user_id].discard(ws)
        if not self._connections[user_id]:
            self._connections.pop(user_id, None)

    def is_online(self, user_id: str) -> bool:
        return user_id in self._connections

    async def send_to_user(self, user_id: str, event: dict) -> None:
        payload = json.dumps(event, default=str)
        dead = []
        for ws in self._connections.get(user_id, set()).copy():
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(user_id, ws)

    def send_to_user_threadsafe(self, user_id: str, event: dict) -> None:
        """Schedule a send from sync (request-handler) code."""
        if self._loop and self._loop.is_running():
            asyncio.run_coroutine_threadsafe(self.send_to_user(user_id, event), self._loop)


manager = ConnectionManager()
