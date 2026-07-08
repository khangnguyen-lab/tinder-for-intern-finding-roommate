# InternRoomie 🏠

> **Tinder-style roommate matching for interns.** Swipe on verified interns in your city with overlapping dates, compatible budgets, and lifestyles that actually fit.

Built with a **Python / FastAPI** backend, real-time **WebSocket** chat, and a **React + Framer Motion** frontend with 21st.dev-style layouts. Runs out of the box with SQLite.

---

## ✨ Features

- 🎨 **Motion-first UI** with Framer Motion + 21st.dev-style layouts, light/dark themes, and spring physics
- 🪪 **Offer-letter verification**: every intern uploads proof; an admin reviews it before they can swipe
- 🧮 **Compatibility scoring (0-100)** on budget, cleanliness, sleep, guests, smoking, and drinking, with reasons on every card
- 🔥 **Swipe deck** with drag physics, LIKE/NOPE stamps, keyboard shortcuts, and a springy match moment
- ⚡ **Real-time chat** with typing indicators, Delivered/Read receipts, and live match pings
- 🛡️ **Safety tools**: block, report, and unmatch
- 📊 **Admin dashboard** for the verification queue plus live stats
- 🧪 **Test suite** covering matching and the API surface

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+ · FastAPI · SQLAlchemy 2.0 |
| Database | SQLite by default (any SQLAlchemy URL works, e.g. Postgres) |
| Auth | JWT (PyJWT) in httpOnly cookies · PBKDF2-SHA256 password hashing |
| Real-time | Native FastAPI WebSockets |
| Frontend | React + Vite + Tailwind + Framer Motion (21st.dev-style layouts) |
| Design | Warm editorial tokens, Syne + Instrument Sans, motion-first UI |
| Tests | pytest + httpx TestClient |

## 🚀 Quick start

```bash
# 1. Backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload

# 2. Frontend (new terminal)
cd web
npm install
npm run dev
# → open http://localhost:5173  (proxies API to :8000)
```

Or build the React app and let FastAPI serve it from one port:

```bash
cd web && npm run build
uvicorn app.main:app --reload
# → open http://localhost:8000
```

Interactive API docs are at `http://localhost:8000/docs`.

### Demo accounts (after seeding)

| Role | Email | Password | Notes |
|---|---|---|---|
| Intern | `alice@example.com` | `Password123!` | Has 1 match with a conversation + 3 interns who already liked her |
| Intern | `ben@example.com` | `Password123!` | Matched with Alice |
| Intern | `noah@example.com` | `Password123!` | Offer letter still in review (pending flow) |
| Admin | `admin@internroomie.com` | `Admin123!` | Sees the verification queue (Noah is waiting) + stats |

**Try the full loop:** log in as Alice, swipe right on David, Eva, or Kira, then open two browsers (Alice + Ben) and watch messages, typing, and read receipts sync live.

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
