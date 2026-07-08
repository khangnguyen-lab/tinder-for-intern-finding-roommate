"""Profile endpoints: create/read/update own profile, photo and document uploads."""

import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import (
    ALLOWED_DOCUMENT_TYPES,
    ALLOWED_PHOTO_TYPES,
    MAX_UPLOAD_BYTES,
    UPLOAD_DIR,
)
from app.database import get_db
from app.deps import get_current_user
from app.models import Profile, User, VerificationDocument, VerificationStatus
from app.schemas import ProfileIn, ProfileOut

router = APIRouter(prefix="/api/profile", tags=["profile"])

EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
}


async def _save_upload(file: UploadFile, allowed_types: set[str]) -> tuple[str, int]:
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=415, detail=f"Unsupported file type: {file.content_type}")
    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 5 MB)")
    name = uuid.uuid4().hex + EXTENSIONS[file.content_type]
    (UPLOAD_DIR / name).write_bytes(data)
    return f"/uploads/{name}", len(data)


@router.get("")
def get_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ProfileOut:
    profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="No profile yet")
    return ProfileOut.from_orm_profile(profile)


@router.post("", status_code=201)
def create_profile(
    body: ProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ProfileOut:
    if db.scalar(select(Profile).where(Profile.user_id == user.id)):
        raise HTTPException(status_code=409, detail="Profile already exists — use PATCH")
    profile = Profile(user_id=user.id, **body.model_dump())
    db.add(profile)
    db.commit()
    return ProfileOut.from_orm_profile(profile)


@router.patch("")
def update_profile(
    body: ProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ProfileOut:
    profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="No profile yet — use POST")
    for key, value in body.model_dump().items():
        setattr(profile, key, value)
    db.commit()
    return ProfileOut.from_orm_profile(profile)


@router.post("/photo")
async def add_photo(
    file: UploadFile, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ProfileOut:
    profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="Create a profile first")
    photos = json.loads(profile.photo_urls or "[]")
    if len(photos) >= 6:
        raise HTTPException(status_code=400, detail="Maximum 6 photos")
    url, _ = await _save_upload(file, ALLOWED_PHOTO_TYPES)
    photos.append(url)
    profile.photo_urls = json.dumps(photos)
    db.commit()
    return ProfileOut.from_orm_profile(profile)


@router.delete("/photo")
def remove_photo(
    url: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ProfileOut:
    profile = db.scalar(select(Profile).where(Profile.user_id == user.id))
    if not profile:
        raise HTTPException(status_code=404, detail="No profile yet")
    photos = json.loads(profile.photo_urls or "[]")
    if url not in photos:
        raise HTTPException(status_code=404, detail="Photo not found")
    photos.remove(url)
    profile.photo_urls = json.dumps(photos)
    db.commit()
    return ProfileOut.from_orm_profile(profile)


@router.post("/document", status_code=201)
async def upload_document(
    file: UploadFile, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict:
    """Upload an internship offer letter for admin verification."""
    existing = db.scalar(
        select(VerificationDocument).where(VerificationDocument.user_id == user.id)
    )
    if existing and existing.status == VerificationStatus.APPROVED:
        raise HTTPException(status_code=409, detail="Already verified")

    url, size = await _save_upload(file, ALLOWED_DOCUMENT_TYPES)
    if existing:  # re-submission after rejection
        existing.file_url = url
        existing.file_name = file.filename or "document"
        existing.mime_type = file.content_type or ""
        existing.file_size = size
        existing.status = VerificationStatus.PENDING
        existing.admin_note = None
    else:
        db.add(
            VerificationDocument(
                user_id=user.id,
                file_url=url,
                file_name=file.filename or "document",
                mime_type=file.content_type or "",
                file_size=size,
            )
        )
    db.commit()
    return {"status": "PENDING"}
