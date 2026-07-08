"""Swipe endpoints: ranked candidate feed and swipe recording (creates matches)."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_verified
from app.matching import budgets_overlap, compatibility, dates_overlap
from app.models import Block, Match, Profile, Swipe, User
from app.schemas import CandidateOut, ProfileOut, SwipeRequest, SwipeResult
from app.ws import manager

router = APIRouter(prefix="/api/swipe", tags=["swipe"])


@router.get("/candidates")
def candidates(
    user: User = Depends(require_verified), db: Session = Depends(get_db)
) -> list[CandidateOut]:
    me = db.scalar(select(Profile).where(Profile.user_id == user.id))
    if not me:
        raise HTTPException(status_code=400, detail="Complete your profile first")

    swiped_ids = select(Swipe.to_user_id).where(Swipe.from_user_id == user.id)
    blocked_ids = select(Block.to_user_id).where(Block.from_user_id == user.id)
    blocker_ids = select(Block.from_user_id).where(Block.to_user_id == user.id)

    rows = db.scalars(
        select(Profile)
        .join(User, User.id == Profile.user_id)
        .where(
            Profile.user_id != user.id,
            User.is_verified.is_(True),
            func.lower(Profile.internship_city) == me.internship_city.lower(),
            Profile.user_id.not_in(swiped_ids),
            Profile.user_id.not_in(blocked_ids),
            Profile.user_id.not_in(blocker_ids),
        )
    ).all()

    scored = []
    for p in rows:
        if not dates_overlap(me, p) or not budgets_overlap(me, p):
            continue
        score, reasons = compatibility(me, p)
        scored.append(
            CandidateOut(profile=ProfileOut.from_orm_profile(p), score=score, reasons=reasons)
        )
    scored.sort(key=lambda c: c.score, reverse=True)
    return scored[:20]


@router.post("")
def swipe(
    body: SwipeRequest, user: User = Depends(require_verified), db: Session = Depends(get_db)
) -> SwipeResult:
    if body.to_user_id == user.id:
        raise HTTPException(status_code=400, detail="Cannot swipe on yourself")
    target = db.get(User, body.to_user_id)
    if not target or not target.profile:
        raise HTTPException(status_code=404, detail="User not found")

    existing = db.scalar(
        select(Swipe).where(Swipe.from_user_id == user.id, Swipe.to_user_id == body.to_user_id)
    )
    if existing:
        raise HTTPException(status_code=409, detail="Already swiped on this user")

    db.add(Swipe(from_user_id=user.id, to_user_id=body.to_user_id, liked=body.liked))

    if not body.liked:
        db.commit()
        return SwipeResult(matched=False)

    they_liked_me = db.scalar(
        select(Swipe).where(
            Swipe.from_user_id == body.to_user_id,
            Swipe.to_user_id == user.id,
            Swipe.liked.is_(True),
        )
    )
    if not they_liked_me:
        db.commit()
        return SwipeResult(matched=False)

    # Mutual like → create the match (pair stored in sorted order for uniqueness)
    a_id, b_id = sorted([user.id, body.to_user_id])
    match = db.scalar(select(Match).where(Match.user_a_id == a_id, Match.user_b_id == b_id))
    if not match:
        match = Match(user_a_id=a_id, user_b_id=b_id)
        db.add(match)
    db.commit()

    my_profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    manager.send_to_user_threadsafe(
        body.to_user_id,
        {
            "type": "new_match",
            "match": {
                "id": match.id,
                "other_profile": ProfileOut.from_orm_profile(my_profile).model_dump(mode="json"),
            },
        },
    )
    return SwipeResult(
        matched=True,
        match_id=match.id,
        matched_profile=ProfileOut.from_orm_profile(target.profile),
    )
