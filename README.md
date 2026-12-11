# ☕ MentorChai

> **Short, flexible, affordable live mentorship — learn in real time, in minutes, not months.**

[![Laravel](https://img.shields.io/badge/Laravel-13.46-FF2D20?logo=laravel&logoColor=white)](https://laravel.com)
[![PHP](https://img.shields.io/badge/PHP-8.4-777BB4?logo=php&logoColor=white)](https://www.php.net)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-4.24-000000?logo=shadcnui&logoColor=white)](https://ui.shadcn.com)
[![Zustand](https://img.shields.io/badge/Zustand-5.1-000000)](https://zustand.docs.pmnd.rs)
[![TanStack Query](https://img.shields.io/badge/TanStack_Query-5.108-FF4154?logo=reactquery&logoColor=white)](https://tanstack.com/query)

![MentorChai light theme — TODO screenshot](docs/screenshots/home-light.png)
![MentorChai dark theme — TODO screenshot](docs/screenshots/home-dark.png)

> 📸 **Screenshots:** run both apps (below), open <http://localhost:5173>, and capture
> `docs/screenshots/home-light.png` / `home-dark.png` here.

---

## Overview

Online education is full of long, expensive courses nobody finishes. **MentorChai** flips
that: book a mentor for a focused **15–60 minute live session**, get unstuck fast, and pay
per session — from just ৳150.

Both sides (mentor *and* student) are live simultaneously: bookings, session status changes
(`scheduled → live → completed`) and reviews appear on the other side instantly via
**Laravel Reverb** WebSocket broadcasting.

## Key features

- 🔴 **Real-time sessions** — mentor & student dashboards sync instantly (Reverb broadcasting)
- 🕐 **Short, flexible slots** — 15 / 30 / 45 / 60-minute sessions, booked around your day
- 💸 **Affordable pricing** — pay-per-session, transparent mentor-set rates, no subscription
- ✅ **Verified mentors** — reviewed profiles, expertise tags, cached ratings
- ⭐ **Reviews & progress** — one review per completed session, mentor rating stays in sync
- 👤 **Professional public profiles** for both roles — education history (SSC→PhD, institution + result),
  preferred working hours, achievements, occupation — with student reviews on mentor profiles
- 🪪 **Verified mentors** — badge + listing only when the profile is 100% complete **and** manually
  verified in the database (`is_verified`); NID/occupation documents are stored privately
- 🟢 **Online/offline presence** — heartbeat keeps mentor cards/profiles showing who's live now
- 📊 **Dashboard charts (Recharts)** — earnings (mentors) / spending (students) + session minutes, last 6 months
- 🔐 **Token auth** — Laravel Sanctum Bearer tokens, role-based (`mentor` / `student`) accounts
- 🌓 **Teal + Amber design system** with a persistent Light / Dark / System theme toggle (no flash)
- 📱 **Accessible & responsive** — semantic HTML, focus rings, `prefers-reduced-motion` support, mobile sheet menu

## Tech stack (exact installed versions)

### Backend — `MentorChai-API`

| Package | Version | Purpose |
|---|---|---|
| PHP | 8.4.4 | Runtime |
| Laravel Framework | 13.46.0 | API framework |
| Laravel Sanctum | 4.5.0 | Token / SPA authentication |
| Laravel Reverb | 1.15.0 | Real-time WebSockets |
| Laravel Boost | 2.11.1 (dev) | AI-assisted dev guidelines |

### Frontend — `MentorChai-UI`

| Package | Version | Purpose |
|---|---|---|
| React / React DOM | 19.3.1 | UI library |
| TypeScript | 7.0.2 | Strict-mode types |
| Vite | 8.4.2 | Dev server & build |
| Tailwind CSS | 4.3.5 | Styling (`@tailwindcss/vite`) |
| shadcn/ui | 4.24.1 CLI / radix-ui 1.8.4 | Component library (14 components) |
| React Router | 7.18.7 | Data router (`createBrowserRouter`) |
| Zustand | 5.1.0 | Client state (auth + theme, persisted) |
| TanStack Query | 5.108.7 | Server state |
| Axios | 1.22.0 | Typed API client + interceptors |
| React Hook Form | 7.93.0 | Forms |
| Zod | 4.6.7 (+ `@hookform/resolvers` 7.0.13) | Validation schemas |
| Lucide | 1.89.0 | Icons |
| oxlint | 1.97.0 | Lint (`npm run lint`) |

### Tooling

Composer 2.8.9 · Node 24.18.0 · npm 11.16.0 · MySQL 8.0 (optional) · SQLite (local default) · Pint · PHPUnit

## Architecture

```mermaid
flowchart LR
    subgraph UI["MentorChai-UI :5173 (React 19 + Vite)"]
        Pages["Pages & features"]
        RQ["TanStack Query"]
        ZS["Zustand stores<br/>auth · theme"]
    end
    subgraph API["MentorChai-API :8000 (Laravel 13)"]
        REST["REST /api/v1<br/>Sanctum bearer tokens"]
        EV["SessionStatusUpdated<br/>broadcast event"]
    end
    DB[("MySQL 8<br/>or SQLite")]
    REV["Laravel Reverb<br/>WebSockets :8080"]

    Pages --> RQ -->|"VITE_API_URL"| REST
    Pages --> ZS
    REST --> DB
    REST --> EV --> REV
    REV -.->|"private-session.{id} · private-mentor.{id}"| Pages
```

```
┌──────────────────────────────┐   REST /api/v1    ┌──────────────────────────────┐
│ React UI (Vite :5173)        │ ────────────────▶ │ Laravel API (:8000)          │
│ TanStack Query · Zustand     │ ◀──────────────── │ Sanctum · Policies · Events  │
└──────────────┬───────────────┘   JSON resources  └───────┬──────────────┬───────┘
               │ WebSocket (Reverb channels)               │              │
               └──────────────────────────────────────────▶│ ◀────────────┘
                                                     MySQL / SQLite   Reverb :8080
```

## Folder structure

```
MentorChai-V2/
├── README.md
├── MentorChai-API/                 # Laravel 13 API-only backend
│   ├── app/
│   │   ├── Events/                 # SessionStatusUpdated (Reverb)
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/ # Auth, Mentor, Session, Review, Health
│   │   │   ├── Requests/           # Auth / Session / Review Form Requests
│   │   │   └── Resources/          # User, Mentor, Session, Review…
│   │   ├── Models/                 # User, MentorProfile, StudentProfile, Session, Review
│   │   └── Policies/               # SessionPolicy
│   ├── config/                     # cors.php, sanctum.php, reverb.php, broadcasting.php
│   ├── database/
│   │   ├── factories/ migrations/ seeders/   # demo mentors, students, sessions, reviews
│   ├── routes/                     # api.php (/api/v1), channels.php
│   └── tests/Feature/Auth/         # auth + health + broadcast test
└── MentorChai-UI/                  # React 19 + Vite + TS frontend
    └── src/
        ├── app/                    # router.tsx, providers.tsx
        ├── components/
        │   ├── ui/                 # shadcn/ui primitives (do not hand-edit)
        │   ├── layout/             # Navbar, Footer, ThemeToggle
        │   └── common/             # ProtectedRoute
        ├── features/
        │   ├── auth/               # api, zod schemas, LoginForm, RegisterForm
        │   ├── mentors/            # api, MentorCard, fallback data
        │   ├── sessions/           # api
        │   └── landing/            # Hero, Stats, Features, HowItWorks, Pricing…
        ├── hooks/  lib/            # api-client (axios), utils
        ├── stores/                 # auth-store, theme-store (zustand persist)
        ├── types/                  # api types
        └── pages/                  # Home, Login, Register, Mentors, Dashboard, 404
```

## 🎨 Color scheme — Teal + Amber

Teal is primary (navigation, links, primary buttons, focus rings); Amber is the accent
(main CTA, ratings, badges, highlights). A subtle teal→amber gradient is used **only** for
the hero headline accent and decorative blobs. Both themes meet WCAG AA contrast for text.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--background` | `#F8FAFA` | `#0B1517` | Page background |
| `--foreground` | `#0F2A2E` | `#E6F4F3` | Body text |
| `--card` | `#FFFFFF` | `#112123` | Cards |
| `--border` | `#D5E4E4` | `#1E3A3D` | Borders |
| `--muted` / fg | `#EAF3F3` / `#4A6B6F` | `#162B2E` / `#8FB3B5` | Subtle surfaces / secondary text |
| `--primary` 🟩 | `#0D9488` (Teal 600) | `#2DD4BF` (Teal 400) | Nav, links, primary buttons |
| `--secondary` | `#F0FDFA` / fg `#115E59` | `#12302F` / fg `#99F6E4` | Soft teal surfaces |
| `--accent` 🟨 | `#F59E0B` (Amber 500) | `#FBBF24` (Amber 400) | **CTA buttons**, stars, LIVE badge |
| `--ring` | `#14B8A6` | `#2DD4BF` | Focus rings |
| `--destructive` | `#DC2626` | `#F87171` | Errors |

Tokens live in `MentorChai-UI/src/index.css` as CSS variables mapped through Tailwind v4's
`@theme inline`. The theme toggle (Zustand + `persist`, `light|dark|system`) sets the
`dark` class on `<html>`; an inline script in `index.html` applies it **before React
mounts**, so there is never a flash of the wrong theme.

## Getting started

### Prerequisites

- PHP ≥ 8.3 (built & verified on 8.4.4) + Composer 2
- Node ≥ 20 + npm
- MySQL 8 *(optional — SQLite works out of the box locally)*

### 1 · API (`MentorChai-API`)

```powershell
cd MentorChai-API
copy .env.example .env        # ships with MySQL; switch the DB block to SQLite for a quick start
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve             # http://localhost:8000  (health: /api/v1/health)
php artisan reverb:start      # optional — real-time WebSockets on :8080
php artisan test              # 12 tests
```

> **SQLite quick start:** in `.env`, use `DB_CONNECTION=sqlite` (and
> `DB_DATABASE=database/database.sqlite`), then `migrate:fresh --seed` just works.
> For MySQL: create the `mentorchai` database first, keep the MySQL block from
> `.env.example`, and run `php artisan reverb:install` once to generate Reverb keys
> (fills `REVERB_APP_ID/KEY/SECRET` + `VITE_REVERB_*`).

### 2 · UI (`MentorChai-UI`)

```powershell
cd MentorChai-UI
copy .env.example .env        # VITE_API_URL=http://localhost:8000/api/v1
npm install
npm run dev                   # http://localhost:5173
npm run build                 # production build (tsc + vite)
npm run lint                  # oxlint
```

### Demo credentials (seeded)

| Role | Email | Password |
|---|---|---|
| Mentor | `mentor@mentorchai.test` | `password` |
| Student | `student@mentorchai.test` | `password` |

The seeder also creates 5 more Bangladeshi mentors (HSC Physics, IELTS English, Laravel,
React/TypeScript, data science — mentor rates ৳400–800/hr, sessions from ৳150), 3 more
students, completed/scheduled/**live** sessions and reviews. All prices are BDT (৳);
the logo is an open book with an amber live-play badge.
If the API is offline, the UI gracefully falls back to sample mentors.

### Environment variables

| File | Variable | Default |
|---|---|---|
| `MentorChai-API/.env` | `DB_CONNECTION` / `DB_DATABASE` | `sqlite` locally · `mysql` / `mentorchai` in `.env.example` |
| | `FRONTEND_URL` | `http://localhost:5173` (CORS origin) |
| | `BROADCAST_CONNECTION` | `reverb` |
| | `REVERB_APP_ID/KEY/SECRET`, `REVERB_PORT` | generated by `reverb:install`, port `8080` |
| `MentorChai-UI/.env` | `VITE_API_URL` | `http://localhost:8000/api/v1` |
| | `VITE_REVERB_*` | optional, for Echo/Reverb client |

## 📡 Real-time foundation

`PATCH /api/v1/sessions/{id}/status` fires **`SessionStatusUpdated`**
(`app/Events/SessionStatusUpdated.php`), broadcast over Reverb (Pusher-compatible) to:

- `private-session.{sessionId}` — both mentor & student of that session
- `private-mentor.{mentorId}` — the mentor's dashboard

Channel authorization lives in `routes/channels.php`. To consume it from the UI, add
Laravel Echo + `pusher-js` with the `VITE_REVERB_*` env vars and subscribe on the
dashboard — both sides then update simultaneously without polling. Run
`php artisan reverb:start` locally (or point `BROADCAST_CONNECTION` at Pusher in production).

## API endpoints (`/api/v1`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | public | `{status, app, version, timestamp}` |
| POST | `/auth/register` | public | Register as mentor/student (+ profile), returns token |
| POST | `/auth/login` | public | Returns Bearer token |
| POST | `/auth/logout` | Sanctum | Revokes current token |
| GET | `/auth/me` | Sanctum | Current user + profile |
| GET | `/mentors?search=&topic=&institution=&min_price=&max_price=&min_rating=&status=online\|offline&sort=price_asc\|price_desc\|rating_desc\|students_desc\|newest` | public | Filterable/sortable mentors (verified+complete only); each row includes `students_taught` (distinct students in completed sessions) |
| GET | `/mentors/meta` | public | Distinct topics + institutions from listed mentors' profiles, price bounds — feeds the filter dropdowns |
| GET | `/mentors/{user}` | public* | Mentor showcase (education, achievements, hours) — \*404 unless verified+complete (owner preview allowed) |
| GET | `/mentors/{user}/sessions` · `/reviews` | public* | Mentor's sessions / student reviews |
| GET | `/students/{user}` · `/reviews` | public | Student profile + stats / reviews they wrote |
| PATCH | `/profile/mentor` · `/profile/student` | Sanctum | Update own profile (education history, hours, occupation…) |
| POST/GET/DELETE | `/profile/avatar`, `/profile/documents/{nid\|occupation}` | Sanctum (owner) | Avatar (public) · documents (**private disk**, owner-only view) |
| POST/PUT/DELETE | `/achievements/{id}` | Sanctum (owner mentor) | Achievement CRUD with image |
| POST | `/auth/presence` | Sanctum | Heartbeat → `is_online` (seen < 3 min) |
| GET | `/auth/stats` | Sanctum | 6-month earnings/spending + minutes series + totals (completed only) |
| GET | `/sessions?status=` | Sanctum | Your sessions (by role) |
| POST | `/sessions` | Sanctum (mentor) | Create session (15/30/45/60 min) |
| GET / DELETE | `/sessions/{session}` | Sanctum (owner) | Show / delete |
| PATCH | `/sessions/{session}/status` | Sanctum (owner) | Update status + **broadcast** |
| POST | `/sessions/{session}/reviews` | Sanctum (booked student) | Review a completed session (1–5★) |

Mentorship sessions are stored in `mentorship_sessions` (the framework reserves `sessions`
for web sessions) — the `Session` model maps to it via `protected $table`.

## 🪪 Mentor verification (manual, by design)

A mentor gets the **verified badge** and appears on the Mentors page only when **both** hold:

1. **Profile 100% complete** — headline, bio, expertise, ৳ rate, highest education level,
   education history (SSC + HSC minimum, each with institution/result/year), working hours
   from–to, ≥1 achievement, occupation + its ID proof, and NID photo. The % and missing
   items are computed server-side (`completion_percent`) and shown as a checklist on `/profile`.
2. **`is_verified = 1`** — toggled manually in the database by the site owner (there is no
   admin UI yet). Either flip the column:
   `UPDATE mentor_profiles SET is_verified = 1 WHERE user_id = (SELECT id FROM users WHERE email = 'mentor@mentorchai.test');`
   or use the helper: `php artisan mentors:verify mentor@mentorchai.test` (`--unverify` to undo).

NID photos and occupation ID proofs are stored on the **private** disk and are never
included in public API responses — public profiles only show "NID verified" / "Occupation
ID verified" ticks. Presence: the UI heartbeats `POST /auth/presence` every 60 s while
logged in; `is_online` = last seen within 3 minutes.

## Roadmap

- [ ] Echo/Reverb client in the UI (live status on dashboards)
- [ ] Booking flow: student books an open mentor slot from the mentor card
- [ ] Payments (Stripe) per session
- [ ] Video sessions (LiveKit / Jitsi) embedded in the session room
- [ ] Mentor availability calendar + reminders
- [ ] Admin moderation for mentor verification
- [ ] Code-splitting & bundle budget (currently one ~740 kB chunk)

## What I learned / engineering decisions

- **Laravel 13 + Sanctum tokens** for a stateless SPA-friendly API; `install:api` +
  CORS for the Vite origin; Form Requests mirror Zod schemas on the client.
- **Reverb over Pusher** — self-hosted, Pusher-compatible protocol, zero external account;
  the interactive installer was completed manually via config/env (documented above).
- **shadcn/ui v4 quirks** — the interactive `init`/`add` CLIs don't run well headless on
  Windows, so `components.json` was authored by hand and components generated with
  `shadcn add`; generated imports were normalized to `@/lib/utils` and Sonner was rewired
  from `next-themes` to the Zustand theme store.
- **Tailwind v4** is CSS-first (`@theme`, `@custom-variant`) — the Teal/Amber palette is
  pure CSS variables, switched by a single `.dark` class with a no-flash inline script.
- **State separation** — Zustand (client: auth/theme, persisted) vs TanStack Query
  (server: mentors/sessions) vs React Hook Form + Zod (forms) keeps each concern simple.
- **Resilience** — mentors grid shows skeletons while loading and typed fallback data if
  the API is down, so the landing page never looks broken in a demo.
- **Version surprises handled** — TypeScript 7 removed `baseUrl`, Lucide dropped brand
  icons; both fixed at build time (see git history / build output).

## Author

- GitHub: [@your-username](https://github.com/your-username) *(TODO)*
- LinkedIn: [your-linkedin](https://www.linkedin.com/in/your-linkedin) *(TODO)*
- Built with ☕ — appropriately.

## License

GNU General Public License v3.0 — see `LICENSE`.
