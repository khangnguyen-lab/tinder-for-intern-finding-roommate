"""Admin endpoints: verification queue, approve/reject, platform stats."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models import (
    Match,
    Message,
    Swipe,
    User,
    VerificationDocument,
    VerificationStatus,
)
from app.schemas import AdminStats, DocumentOut, VerifyRequest

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/documents")
def list_documents(
    status: VerificationStatus | None = None,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    q = select(VerificationDocument).order_by(VerificationDocument.created_at.asc())
    if status:
        q = q.where(VerificationDocument.status == status)
    docs = db.scalars(q).all()
    out = []
    for d in docs:
        user = db.get(User, d.user_id)
        out.append(
            DocumentOut(
                id=d.id,
                user_id=d.user_id,
                user_email=user.email if user else "?",
                user_name=user.profile.name if user and user.profile else None,
                file_url=d.file_url,
                file_name=d.file_name,
                mime_type=d.mime_type,
                file_size=d.file_size,
                status=d.status,
                admin_note=d.admin_note,
                created_at=d.created_at,
            )
        )
    return out


@router.post("/verify")
def verify(
    body: VerifyRequest, _: User = Depends(require_admin), db: Session = Depends(get_db)
) -> dict:
    doc = db.get(VerificationDocument, body.document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    doc.status = VerificationStatus.APPROVED if body.approve else VerificationStatus.REJECTED
    doc.admin_note = body.note
    user = db.get(User, doc.user_id)
    if user:
        user.is_verified = body.approve
    db.commit()
    return {"status": doc.status}


@router.get("/stats")
def stats(_: User = Depends(require_admin), db: Session = Depends(get_db)) -> AdminStats:
    return AdminStats(
        total_users=db.scalar(select(func.count(User.id))) or 0,
        verified_users=db.scalar(
            select(func.count(User.id)).where(User.is_verified.is_(True))
        )
        or 0,
        pending_documents=db.scalar(
            select(func.count(VerificationDocument.id)).where(
                VerificationDocument.status == VerificationStatus.PENDING
            )
        )
        or 0,
        total_matches=db.scalar(select(func.count(Match.id))) or 0,
        total_messages=db.scalar(select(func.count(Message.id))) or 0,
        total_swipes=db.scalar(select(func.count(Swipe.id))) or 0,
    )
