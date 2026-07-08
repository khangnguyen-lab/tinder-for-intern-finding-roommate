"""Shared test fixtures — in-memory SQLite database and a TestClient."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def override_get_db():
    db = TestSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


PROFILE_PAYLOAD = {
    "name": "Test Intern",
    "school": "MIT",
    "company": "Google",
    "bio": "Testing things.",
    "internship_city": "San Francisco, CA",
    "start_date": "2026-06-01",
    "end_date": "2026-08-21",
    "budget_min": 1200,
    "budget_max": 1800,
    "cleanliness": 4,
    "sleep_schedule": "EARLY_BIRD",
    "guests_preference": "RARELY",
    "smoking": False,
    "drinking": "OCCASIONALLY",
}


@pytest.fixture
def profile_payload():
    return dict(PROFILE_PAYLOAD)


def signup(client, email, password="Password123!"):
    res = client.post("/api/auth/register", json={"email": email, "password": password})
    assert res.status_code == 201, res.text
    return res.json()


def make_verified_user(client, email, profile_overrides=None):
    """Register + create profile + force-verify directly in the DB."""
    user = signup(client, email)
    payload = dict(PROFILE_PAYLOAD)
    if profile_overrides:
        payload.update(profile_overrides)
    res = client.post("/api/profile", json=payload)
    assert res.status_code == 201, res.text

    from app.models import User

    db = TestSession()
    db_user = db.get(User, user["id"])
    db_user.is_verified = True
    db.commit()
    db.close()
    return user
