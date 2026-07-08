"""Message endpoints: paginated history and sending (broadcast over WebSocket)."""

from fastapi import APIRouter, Depends
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Message, User, utcnow
from app.routers.matches import get_match_for_user
from app.schemas import MessageIn, MessageOut
from app.ws import manager

router = APIRouter(prefix="/api/messages", tags=["messages"])


def _out(m: Message) -> MessageOut:
    return MessageOut(
        id=m.id,
        match_id=m.match_id,
        sender_id=m.sender_id,
        content=m.content,
        read_at=m.read_at,
        created_at=m.created_at,
    )


@router.get("/{match_id}")
def get_messages(
    match_id: str,
    limit: int = 50,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MessageOut]:
    match = get_match_for_user(db, match_id, user.id)
    other_id = match.user_b_id if match.user_a_id == user.id else match.user_a_id

    # Mark incoming messages as read, and tell the sender their messages were seen
    unread = db.scalars(
        select(Message).where(
            Message.match_id == match_id,
            Message.sender_id == other_id,
            Message.read_at.is_(None),
        )
    ).all()
    if unread:
        now = utcnow()
        for m in unread:
            m.read_at = now
        db.commit()
        manager.send_to_user_threadsafe(
            other_id, {"type": "read", "match_id": match_id, "reader_id": user.id}
        )

    rows = db.scalars(
        select(Message)
        .where(Message.match_id == match_id)
        .order_by(Message.created_at.desc())
        .limit(min(limit, 200))
    ).all()
    return [_out(m) for m in reversed(rows)]


@router.post("/{match_id}", status_code=201)
def send_message(
    match_id: str,
    body: MessageIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageOut:
    match = get_match_for_user(db, match_id, user.id)
    message = Message(match_id=match_id, sender_id=user.id, content=body.content.strip())
    db.add(message)
    db.commit()

    other_id = match.user_b_id if match.user_a_id == user.id else match.user_a_id
    event = {"type": "new_message", "message": _out(message).model_dump(mode="json")}
    manager.send_to_user_threadsafe(other_id, event)
    return _out(message)
