"""Pydantic request/response schemas."""

import json
import re
from datetime import date, datetime

from pydantic import BaseModel, Field, field_validator

from app.models import (
    DrinkingPreference,
    GuestsPreference,
    Profile,
    SleepSchedule,
    VerificationStatus,
)

EMAIL_RE = re.compile(r"^[\w.+-]+@[\w-]+\.[\w.-]+$")


# ── Auth ──────────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def valid_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_RE.match(v):
            raise ValueError("Invalid email address")
        return v


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    is_verified: bool
    is_admin: bool
    has_profile: bool
    document_status: VerificationStatus | None = None


# ── Profile ───────────────────────────────────────────────────────────────────

class ProfileIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    school: str | None = Field(default=None, max_length=120)
    company: str = Field(min_length=1, max_length=120)
    bio: str | None = Field(default=None, max_length=1000)
    internship_city: str = Field(min_length=1, max_length=120)
    start_date: date
    end_date: date
    budget_min: int = Field(ge=0, le=20000)
    budget_max: int = Field(ge=0, le=20000)
    cleanliness: int = Field(ge=1, le=5)
    sleep_schedule: SleepSchedule
    guests_preference: GuestsPreference
    smoking: bool = False
    drinking: DrinkingPreference

    @field_validator("end_date")
    @classmethod
    def end_after_start(cls, v: date, info) -> date:
        start = info.data.get("start_date")
        if start and v < start:
            raise ValueError("End date must be after start date")
        return v

    @field_validator("budget_max")
    @classmethod
    def budget_range_valid(cls, v: int, info) -> int:
        bmin = info.data.get("budget_min")
        if bmin is not None and v < bmin:
            raise ValueError("Max budget must be at least min budget")
        return v


class ProfileOut(BaseModel):
    id: str
    user_id: str
    name: str
    school: str | None
    company: str
    bio: str | None
    internship_city: str
    start_date: date
    end_date: date
    photo_urls: list[str]
    budget_min: int
    budget_max: int
    cleanliness: int
    sleep_schedule: SleepSchedule
    guests_preference: GuestsPreference
    smoking: bool
    drinking: DrinkingPreference

    @classmethod
    def from_orm_profile(cls, p: Profile) -> "ProfileOut":
        return cls(
            id=p.id,
            user_id=p.user_id,
            name=p.name,
            school=p.school,
            company=p.company,
            bio=p.bio,
            internship_city=p.internship_city,
            start_date=p.start_date,
            end_date=p.end_date,
            photo_urls=json.loads(p.photo_urls or "[]"),
            budget_min=p.budget_min,
            budget_max=p.budget_max,
            cleanliness=p.cleanliness,
            sleep_schedule=p.sleep_schedule,
            guests_preference=p.guests_preference,
            smoking=p.smoking,
            drinking=p.drinking,
        )


# ── Swipe / Match ─────────────────────────────────────────────────────────────

class CandidateOut(BaseModel):
    profile: ProfileOut
    score: int
    reasons: list[str]


class SwipeRequest(BaseModel):
    to_user_id: str
    liked: bool


class SwipeResult(BaseModel):
    matched: bool
    match_id: str | None = None
    matched_profile: ProfileOut | None = None


class MatchOut(BaseModel):
    id: str
    created_at: datetime
    other_profile: ProfileOut
    score: int
    last_message: str | None = None
    last_message_at: datetime | None = None
    unread_count: int = 0


# ── Messages ──────────────────────────────────────────────────────────────────

class MessageIn(BaseModel):
    content: str = Field(min_length=1, max_length=2000)


class MessageOut(BaseModel):
    id: str
    match_id: str
    sender_id: str
    content: str
    read_at: datetime | None
    created_at: datetime


# ── Admin ─────────────────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: str
    user_id: str
    user_email: str
    user_name: str | None
    file_url: str
    file_name: str
    mime_type: str
    file_size: int
    status: VerificationStatus
    admin_note: str | None
    created_at: datetime


class VerifyRequest(BaseModel):
    document_id: str
    approve: bool
    note: str | None = Field(default=None, max_length=500)


class AdminStats(BaseModel):
    total_users: int
    verified_users: int
    pending_documents: int
    total_matches: int
    total_messages: int
    total_swipes: int


# ── Safety ────────────────────────────────────────────────────────────────────

class ReportRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
