"""Seed the database with an admin and 12 sample interns.

Run:  python -m app.seed

Creates:
  * admin@internroomie.com / Admin123!
  * 12 verified interns (Password123!) in San Francisco and Seattle
  * a few pre-existing likes so swiping right as Alice produces instant matches
  * one existing match (Alice ↔ Ben) with a starter conversation
"""

import json
from datetime import date, datetime, timedelta, timezone

from app.database import Base, SessionLocal, engine
from app.models import (
    DrinkingPreference,
    GuestsPreference,
    Match,
    Message,
    Profile,
    SleepSchedule,
    Swipe,
    User,
    VerificationDocument,
    VerificationStatus,
)
from app.security import hash_password

ADMIN_EMAIL = "admin@internroomie.com"
ADMIN_PASSWORD = "Admin123!"
INTERN_PASSWORD = "Password123!"

SF = "San Francisco, CA"
SEA = "Seattle, WA"

INTERNS = [
    dict(
        email="alice@example.com", name="Alice Chen", school="MIT", company="Google",
        city=SF, start=date(2026, 6, 1), end=date(2026, 8, 21),
        budget=(1200, 1800), clean=4, sleep=SleepSchedule.EARLY_BIRD,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.OCCASIONALLY, smoke=False,
        photo="https://randomuser.me/api/portraits/women/44.jpg",
        bio="CS intern at Google, love hiking and cooking. Looking for a chill roommate who keeps the space tidy.",
    ),
    dict(
        email="ben@example.com", name="Ben Park", school="Stanford", company="Meta",
        city=SF, start=date(2026, 5, 25), end=date(2026, 8, 14),
        budget=(1000, 1600), clean=3, sleep=SleepSchedule.FLEXIBLE,
        guests=GuestsPreference.OFTEN, drink=DrinkingPreference.YES, smoke=False,
        photo="https://randomuser.me/api/portraits/men/32.jpg",
        bio="Product intern at Meta. Big Warriors fan. Happy to host friends on weekends.",
    ),
    dict(
        email="claire@example.com", name="Claire Liu", school="Carnegie Mellon", company="Amazon",
        city=SEA, start=date(2026, 6, 8), end=date(2026, 9, 4),
        budget=(900, 1400), clean=5, sleep=SleepSchedule.EARLY_BIRD,
        guests=GuestsPreference.NEVER, drink=DrinkingPreference.NO, smoke=False,
        photo="https://randomuser.me/api/portraits/women/68.jpg",
        bio="SDE intern at Amazon. Bookworm and coffee enthusiast. Prefer a quiet place.",
    ),
    dict(
        email="david@example.com", name="David Kim", school="UC Berkeley", company="Stripe",
        city=SF, start=date(2026, 6, 1), end=date(2026, 8, 21),
        budget=(1500, 2200), clean=4, sleep=SleepSchedule.NIGHT_OWL,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.OCCASIONALLY, smoke=False,
        photo="https://randomuser.me/api/portraits/men/75.jpg",
        bio="Fintech intern at Stripe. Into jazz and photography. Night owl who codes best after midnight.",
    ),
    dict(
        email="eva@example.com", name="Eva Rodriguez", school="Harvard", company="Salesforce",
        city=SF, start=date(2026, 6, 15), end=date(2026, 9, 4),
        budget=(1200, 1700), clean=4, sleep=SleepSchedule.EARLY_BIRD,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.OCCASIONALLY, smoke=False,
        photo="https://randomuser.me/api/portraits/women/26.jpg",
        bio="Design intern at Salesforce. Yoga at sunrise, farmers markets on weekends. Tidy but not obsessive.",
    ),
    dict(
        email="felix@example.com", name="Felix Nguyen", school="Georgia Tech", company="OpenAI",
        city=SF, start=date(2026, 6, 1), end=date(2026, 8, 28),
        budget=(1400, 2000), clean=3, sleep=SleepSchedule.NIGHT_OWL,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.OCCASIONALLY, smoke=False,
        photo="https://randomuser.me/api/portraits/men/22.jpg",
        bio="ML research intern. Bouldering, ramen hunting, and side projects. Quiet on weekdays, out on weekends.",
    ),
    dict(
        email="grace@example.com", name="Grace Okafor", school="Princeton", company="Airbnb",
        city=SF, start=date(2026, 5, 25), end=date(2026, 8, 14),
        budget=(1300, 1900), clean=5, sleep=SleepSchedule.EARLY_BIRD,
        guests=GuestsPreference.NEVER, drink=DrinkingPreference.NO, smoke=False,
        photo="https://randomuser.me/api/portraits/women/65.jpg",
        bio="Data science intern at Airbnb. Marathon training this summer — early nights, early runs.",
    ),
    dict(
        email="henry@example.com", name="Henry Zhao", school="UT Austin", company="Databricks",
        city=SF, start=date(2026, 6, 8), end=date(2026, 8, 28),
        budget=(1100, 1650), clean=3, sleep=SleepSchedule.FLEXIBLE,
        guests=GuestsPreference.OFTEN, drink=DrinkingPreference.YES, smoke=False,
        photo="https://randomuser.me/api/portraits/men/45.jpg",
        bio="SWE intern at Databricks. Board game nights and pickup basketball. Easygoing about most things.",
    ),
    dict(
        email="isabel@example.com", name="Isabel Torres", school="UCLA", company="Microsoft",
        city=SEA, start=date(2026, 6, 15), end=date(2026, 9, 4),
        budget=(1000, 1500), clean=4, sleep=SleepSchedule.FLEXIBLE,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.OCCASIONALLY, smoke=False,
        photo="https://randomuser.me/api/portraits/women/12.jpg",
        bio="PM intern at Microsoft. Hiking the PNW every weekend. Looking for someone chill and reliable.",
    ),
    dict(
        email="jack@example.com", name="Jack Miller", school="UW", company="Boeing",
        city=SEA, start=date(2026, 6, 1), end=date(2026, 8, 21),
        budget=(800, 1300), clean=2, sleep=SleepSchedule.NIGHT_OWL,
        guests=GuestsPreference.OFTEN, drink=DrinkingPreference.YES, smoke=False,
        photo="https://randomuser.me/api/portraits/men/18.jpg",
        bio="Aero intern at Boeing. Guitar, video games, and late-night food runs. Live and let live.",
    ),
    dict(
        email="kira@example.com", name="Kira Patel", school="Cornell", company="Anthropic",
        city=SF, start=date(2026, 6, 1), end=date(2026, 8, 21),
        budget=(1300, 1850), clean=4, sleep=SleepSchedule.EARLY_BIRD,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.OCCASIONALLY, smoke=False,
        photo="https://randomuser.me/api/portraits/women/47.jpg",
        bio="Research intern at Anthropic. Rock climbing and specialty coffee. Clean kitchen non-negotiable.",
    ),
    dict(
        email="leo@example.com", name="Leo Fischer", school="Waterloo", company="Nvidia",
        city=SEA, start=date(2026, 5, 25), end=date(2026, 8, 28),
        budget=(950, 1450), clean=3, sleep=SleepSchedule.FLEXIBLE,
        guests=GuestsPreference.RARELY, drink=DrinkingPreference.NO, smoke=False,
        photo="https://randomuser.me/api/portraits/men/64.jpg",
        bio="GPU systems intern. Cycling everywhere, cooking most nights. Happy to split groceries.",
    ),
]

# Interns who already liked Alice — swipe right on them for an instant match
PRE_LIKED_ALICE = ["david@example.com", "eva@example.com", "kira@example.com"]

STARTER_CHAT = [
    ("ben@example.com", "Hey Alice! Saw we matched — are you looking near Mission Bay?"),
    ("alice@example.com", "Hey Ben! Yeah, ideally within biking distance of the Google shuttle stops."),
    ("ben@example.com", "Nice, I found a 2BR in Dogpatch for $3.1k total. Want me to send the listing?"),
    ("alice@example.com", "That's right in my budget — send it over!"),
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).count() > 0:
            print("Database already has users — skipping seed. Delete internroomie.db to reseed.")
            return

        admin = User(
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            is_admin=True,
            is_verified=True,
        )
        db.add(admin)

        users: dict[str, User] = {}
        for it in INTERNS:
            user = User(
                email=it["email"],
                password_hash=hash_password(INTERN_PASSWORD),
                is_verified=True,
            )
            db.add(user)
            db.flush()
            db.add(
                Profile(
                    user_id=user.id,
                    name=it["name"],
                    school=it["school"],
                    company=it["company"],
                    bio=it["bio"],
                    internship_city=it["city"],
                    start_date=it["start"],
                    end_date=it["end"],
                    photo_urls=json.dumps([it["photo"]]),
                    budget_min=it["budget"][0],
                    budget_max=it["budget"][1],
                    cleanliness=it["clean"],
                    sleep_schedule=it["sleep"],
                    guests_preference=it["guests"],
                    smoking=it["smoke"],
                    drinking=it["drink"],
                )
            )
            db.add(
                VerificationDocument(
                    user_id=user.id,
                    file_url="/uploads/seed-offer-letter.pdf",
                    file_name="offer-letter.pdf",
                    mime_type="application/pdf",
                    file_size=48_213,
                    status=VerificationStatus.APPROVED,
                    admin_note="Seed data — auto-approved",
                )
            )
            users[it["email"]] = user

        # One intern still in the verification queue, so the admin demo has work to do
        noah = User(email="noah@example.com", password_hash=hash_password(INTERN_PASSWORD))
        db.add(noah)
        db.flush()
        db.add(
            Profile(
                user_id=noah.id,
                name="Noah Wright",
                school="Michigan",
                company="Uber",
                bio="Backend intern at Uber. Runner, amateur barista, tidy-ish.",
                internship_city=SF,
                start_date=date(2026, 6, 8),
                end_date=date(2026, 8, 28),
                photo_urls=json.dumps(["https://randomuser.me/api/portraits/men/85.jpg"]),
                budget_min=1200,
                budget_max=1700,
                cleanliness=4,
                sleep_schedule=SleepSchedule.FLEXIBLE,
                guests_preference=GuestsPreference.RARELY,
                smoking=False,
                drinking=DrinkingPreference.OCCASIONALLY,
            )
        )
        db.add(
            VerificationDocument(
                user_id=noah.id,
                file_url="/uploads/seed-offer-letter.pdf",
                file_name="uber-offer-letter.pdf",
                mime_type="application/pdf",
                file_size=51_402,
                status=VerificationStatus.PENDING,
            )
        )

        alice = users["alice@example.com"]
        ben = users["ben@example.com"]

        for email in PRE_LIKED_ALICE:
            db.add(Swipe(from_user_id=users[email].id, to_user_id=alice.id, liked=True))

        # Existing match Alice ↔ Ben with a short conversation
        db.add(Swipe(from_user_id=alice.id, to_user_id=ben.id, liked=True))
        db.add(Swipe(from_user_id=ben.id, to_user_id=alice.id, liked=True))
        a_id, b_id = sorted([alice.id, ben.id])
        match = Match(user_a_id=a_id, user_b_id=b_id)
        db.add(match)
        db.flush()

        base_time = datetime.now(timezone.utc) - timedelta(hours=3)
        for i, (sender_email, content) in enumerate(STARTER_CHAT):
            db.add(
                Message(
                    match_id=match.id,
                    sender_id=users[sender_email].id,
                    content=content,
                    created_at=base_time + timedelta(minutes=7 * i),
                )
            )

        db.commit()
        print(f"Seeded admin + {len(INTERNS)} verified interns + 1 pending (noah@example.com).")
        print(f"  Admin : {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
        print(f"  Intern: alice@example.com / {INTERN_PASSWORD} (has 1 match + 3 pending likes)")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
