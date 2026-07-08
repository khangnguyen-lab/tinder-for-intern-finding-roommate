"""Safety endpoints: block/unblock and report users."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Block, Report, User
from app.schemas import ReportRequest

router = APIRouter(prefix="/api/users", tags=["safety"])


@router.post("/{user_id}/block", status_code=201)
def block_user(
    user_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    if user_id == user.id:
        raise HTTPException(status_code=400, detail="Cannot block yourself")
    if not db.get(User, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    existing = db.scalar(
        select(Block).where(Block.from_user_id == user.id, Block.to_user_id == user_id)
    )
    if not existing:
        db.add(Block(from_user_id=user.id, to_user_id=user_id))
        db.commit()
    return {"ok": True}


@router.delete("/{user_id}/block")
def unblock_user(
    user_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    block = db.scalar(
        select(Block).where(Block.from_user_id == user.id, Block.to_user_id == user_id)
    )
    if block:
        db.delete(block)
        db.commit()
    return {"ok": True}


@router.post("/{user_id}/report", status_code=201)
def report_user(
    user_id: str,
    body: ReportRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if not db.get(User, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    db.add(
        Report(
            from_user_id=user.id,
            about_user_id=user_id,
            reason=body.reason,
            description=body.description,
        )
    )
    db.commit()
    return {"ok": True}
