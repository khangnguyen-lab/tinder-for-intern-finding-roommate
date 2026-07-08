# InternRoomie 🏠

> **Tinder-style roommate matching for interns.** Swipe on verified interns in your city with overlapping dates, compatible budgets, and lifestyles that actually fit.

Built with a **Python / FastAPI** backend, real-time **WebSocket** chat, and a dependency-free vanilla-JS frontend wrapped in an **Apple-grade design system** — automatic light & dark themes, glass materials, and spring physics. Runs out of the box with SQLite — no database setup, no build step.

---

## ✨ Features

- 🎨 **Apple-grade design** — auto light/dark with a toggle, SF system typography, frosted-glass nav, spring-based motion, and iMessage-style chat. The full design language lives in `.claude/skills/`
- 🪪 **Offer-letter verification** — every intern uploads proof of their internship; an admin reviews it before they can swipe
- 🧮 **Compatibility scoring (0–100)** — budget overlap, cleanliness, sleep schedule, guests, smoking, and drinking, each weighted — with "why you match" reasons shown on every card
- 🔥 **Swipe deck** — drag-physics cards with LIKE/NOPE stamps, keyboard shortcuts (← → and space), a live score ring, and a restrained spring-pop "It's a match." moment
- ⚡ **Real-time chat** — WebSocket-powered messaging with typing indicators, Delivered/Read receipts, and live match notifications
- 🛡️ **Safety tools** — block, report, and unmatch
- 📊 **Admin dashboard** — verification queue plus live platform stats
- 🧪 **Test suite** — pytest coverage of the matching algorithm and the full API surface

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+ · FastAPI · SQLAlchemy 2.0 |
| Database | SQLite by default (any SQLAlchemy URL works, e.g. Postgres) |
| Auth | JWT (PyJWT) in httpOnly cookies · PBKDF2-SHA256 password hashing |
| Real-time | Native FastAPI WebSockets |
| Frontend | Vanilla JS single-page app served by FastAPI — no framework, no build step |
| Design | Hand-rolled token-based design system (light + dark), documented as reusable skills in `.claude/skills/` |
| Tests | pytest + httpx TestClient |

## 🚀 Quick start

```bash
# 1. Create a virtualenv and install dependencies
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 2. Seed the database (admin + 12 verified interns + 1 pending)
python -m app.seed

# 3. Run the server
uvicorn app.main:app --reload

# → open http://localhost:8000
```

Interactive API docs are at `http://localhost:8000/docs`.

### Demo accounts (after seeding)

| Role | Email | Password | Notes |
|---|---|---|---|
| Intern | `alice@example.com` | `Password123!` | Has 1 match with a conversation + 3 interns who already liked her |
| Intern | `ben@example.com` | `Password123!` | Matched with Alice |
| Intern | `noah@example.com` | `Password123!` | Offer letter still in review — shows the pending flow |
| Admin | `admin@internroomie.com` | `Admin123!` | Sees the verification queue (Noah is waiting) + stats |

**Try the full loop:** log in as Alice → swipe right on David, Eva, or Kira → instant *It's a match!* 🎉 Then open two browsers (Alice + Ben) and watch messages, typing indicators, and read receipts sync live.

## 🧭 How it works

### Sign-up → verification → swipe

1. Sign up, then complete the 4-step onboarding (basics → internship → lifestyle → offer letter upload)
2. An admin reviews the offer letter at `/#/admin` and approves or rejects it
3. Once approved, the swipe deck unlocks

### Matching algorithm (`app/matching.py`)

Candidates pass **hard filters** first — same city, overlapping internship dates, overlapping budgets, verified, not already swiped or blocked — then get ranked by a weighted score:

| Factor | Points |
|---|---|
| Budget range overlap | 30 |
| Cleanliness gap | 20 |
| Sleep schedule | 15 |
| Guests preference | 15 |
| Smoking | 10 |
| Drinking | 10 |

A mutual right-swipe creates a `Match`, notifies the other user over WebSocket in real time, and opens a chat.

## 📁 Project structure

```
├── app/
│   ├── main.py            # FastAPI app, WebSocket endpoint, static serving
│   ├── config.py          # Env-based settings (tiny built-in .env loader)
│   ├── database.py        # SQLAlchemy engine + session
│   ├── models.py          # User, Profile, Swipe, Match, Message, Document, Block, Report
│   ├── schemas.py         # Pydantic request/response models
│   ├── security.py        # PBKDF2 hashing + JWT
│   ├── matching.py        # Compatibility scoring + hard filters
│   ├── deps.py            # Auth dependencies (user / verified / admin)
│   ├── ws.py              # WebSocket connection manager
│   ├── seed.py            # Demo data seeder
│   └── routers/
│       ├── auth.py        # register / login / logout / me
│       ├── profiles.py    # profile CRUD, photo + document uploads
│       ├── swipes.py      # ranked candidates, swipe → match
│       ├── matches.py     # match list with unread counts, unmatch
│       ├── messages.py    # chat history + send (broadcasts over WS)
│       ├── admin.py       # verification queue, stats
│       └── safety.py      # block / report
├── static/                # Single-page frontend (HTML/CSS/JS, no build step)
│   ├── css/style.css      # Token-based design system — light + dark themes
│   └── js/                # api.js (REST + WS client) · app.js (SPA)
├── .claude/skills/        # Design-language skills (see below)
├── tests/                 # pytest suite (matching unit tests + API e2e)
├── requirements.txt
└── .env.example
```

## 🎨 Design system

The UI follows an Apple-style design language, written down as three reusable skill documents that any future contributor (human or AI) should follow:

| Skill | Covers |
|---|---|
| `.claude/skills/apple-design/SKILL.md` | Tokens (light + dark palettes), SF type scale, glass materials, layout, component standards |
| `.claude/skills/apple-motion/SKILL.md` | Easing curves, durations, swipe-deck physics, choreography, reduced motion |
| `.claude/skills/apple-copy/SKILL.md` | Voice rules and the microcopy inventory used across the app |

`static/css/style.css` is the direct implementation of those documents: every color is a CSS custom property with a light and dark value, the theme follows `prefers-color-scheme` until the user picks one with the nav toggle, and all motion uses the three sanctioned easing curves.

## 🔌 API overview

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` · `/login` · `/logout` | Auth (JWT cookie) |
| GET | `/api/auth/me` | Current user |
| GET/POST/PATCH | `/api/profile` | Own profile |
| POST/DELETE | `/api/profile/photo` | Photos (max 6) |
| POST | `/api/profile/document` | Upload offer letter |
| GET | `/api/swipe/candidates` | Filtered + scored candidates |
| POST | `/api/swipe` | Swipe (creates match on mutual like) |
| GET | `/api/matches` | Matches with last message + unread count |
| DELETE | `/api/matches/{id}` | Unmatch |
| GET/POST | `/api/messages/{match_id}` | Chat history / send |
| GET | `/api/admin/documents` · `/stats` | Admin queue + stats |
| POST | `/api/admin/verify` | Approve / reject a document |
| POST/DELETE | `/api/users/{id}/block` | Block / unblock |
| POST | `/api/users/{id}/report` | Report |
| WS | `/ws` | `new_message`, `new_match`, `typing`, `read` events |

## 🧪 Running the tests

```bash
pip install -r requirements-dev.txt
python -m pytest
```

## ⚙️ Configuration

Everything works with zero config. To customize, copy `.env.example` to `.env`:

```env
DATABASE_URL=sqlite:///./internroomie.db   # or any SQLAlchemy URL
JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRE_DAYS=7
UPLOAD_DIR=./uploads
```

**Production notes:** set a strong `JWT_SECRET`, put the app behind HTTPS (cookies are `SameSite=Lax`, add `Secure` at your proxy), switch `DATABASE_URL` to Postgres (`pip install psycopg`), and serve uploads from object storage if you outgrow local disk.

## 🔒 Security

- Passwords hashed with PBKDF2-SHA256 (260k iterations) and constant-time comparison
- JWTs live in httpOnly cookies — not readable from JavaScript
- Uploads validated by MIME type and size (5 MB cap) and stored under randomized names
- Only verified users can access candidates and swiping
- Users can only read/write messages in their own matches
- Blocked users are excluded from each other's decks
