"""Match endpoints: list matches with last message + unread count, unmatch."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.matching import compatibility
from app.models import Match, Message, Profile, User
from app.schemas import MatchOut, ProfileOut

router = APIRouter(prefix="/api/matches", tags=["matches"])


def get_match_for_user(db: Session, match_id: str, user_id: str) -> Match:
    match = db.get(Match, match_id)
    if not match or user_id not in (match.user_a_id, match.user_b_id):
        raise HTTPException(status_code=404, detail="Match not found")
    return match


@router.get("")
def list_matches(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[MatchOut]:
    me = db.scalar(select(Profile).where(Profile.user_id == user.id))
    matches = db.scalars(
        select(Match).where(or_(Match.user_a_id == user.id, Match.user_b_id == user.id))
    ).all()

    out: list[MatchOut] = []
    for m in matches:
        other_id = m.user_b_id if m.user_a_id == user.id else m.user_a_id
        other = db.scalar(select(Profile).where(Profile.user_id == other_id))
        if not other:
            continue
        last = db.scalar(
            select(Message)
            .where(Message.match_id == m.id)
            .order_by(Message.created_at.desc())
            .limit(1)
        )
        unread = (
            db.scalars(
                select(Message.id).where(
                    Message.match_id == m.id,
                    Message.sender_id != user.id,
                    Message.read_at.is_(None),
                )
            ).all()
        )
        score = compatibility(me, other)[0] if me else 0
        out.append(
            MatchOut(
                id=m.id,
                created_at=m.created_at,
                other_profile=ProfileOut.from_orm_profile(other),
                score=score,
                last_message=last.content if last else None,
                last_message_at=last.created_at if last else None,
                unread_count=len(unread),
            )
        )
    out.sort(key=lambda m: (m.last_message_at or m.created_at), reverse=True)
    return out


@router.delete("/{match_id}")
def unmatch(
    match_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    match = get_match_for_user(db, match_id, user.id)
    db.delete(match)
    db.commit()
    return {"ok": True}
