<p align="center">
  <img src="MentorChai-UI/public/favicon.svg" width="96" height="96" alt="MentorChai logo — an open book with a live play symbol on a teal tile" />
</p>

# MentorChai <i>(I want a mentor)</i>

> **Short, flexible, affordable live mentorship — learn in real time, in minutes, not months.**

> **MentorChai V2** — the successor to [MentorChai V1](https://github.com/Mr-Explorer142/MentorChai).

[![Laravel](https://img.shields.io/badge/Laravel-13.46-FF2D20?logo=laravel&logoColor=white)](https://laravel.com)
[![PHP](https://img.shields.io/badge/PHP-8.4-777BB4?logo=php&logoColor=white)](https://www.php.net)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-4.24-000000?logo=shadcnui&logoColor=white)](https://ui.shadcn.com)
[![Zustand](https://img.shields.io/badge/Zustand-5.1-000000)](https://zustand.docs.pmnd.rs)
[![TanStack Query](https://img.shields.io/badge/TanStack_Query-5.108-FF4154?logo=reactquery&logoColor=white)](https://tanstack.com/query)

---

## Overview

Online education is full of long, expensive courses nobody finishes. **MentorChai** flips
that: book a mentor for a focused **30 minute – 3 hour live session**, get unstuck fast, and pay
per session — from just ৳150, via **SSLCommerz (BDT)** or **Paddle (USD, sandbox demonstration)**.

Both sides (mentor *and* student) are live simultaneously: bookings, session status changes
(`scheduled → live → completed`) and reviews appear on the other side instantly via
**Laravel Reverb** WebSocket broadcasting. Once a session is paid, mentor and student join a
built-in **Agora** video room (mic, camera, screen share, in-call chat) at
`/sessions/{id}/video` — no external meeting link needed.

## Key features

- **Real-time sessions** — mentor & student dashboards sync instantly (Reverb broadcasting)
- **Short, flexible slots** — 30 min to 3-hour sessions (30-minute steps), booked around your day
- **Affordable pricing** — pay-per-session, transparent mentor-set rates, no subscription
- **Dual payments** — students choose **SSLCommerz** (BDT: bKash, Nagad, cards) or **Paddle** (USD sandbox overlay, converted at the live Frankfurter rate); if SSLCommerz isn't working, the booking page suggests Paddle for the payment demonstration
- **Verified mentors** — reviewed profiles, expertise tags, cached ratings
- **Live video calling (Agora)** — paid sessions unlock a 1-to-1 video room with mic/camera
  toggles, screen sharing and in-call chat; the session only completes once **both** sides
  have left, so a network drop never ends a paid session by accident
- **Booking note** — students can attach an optional note/questions to their booking request,
  which the mentor reads (dashboard + notification) before accepting or rejecting
- **Reviews & progress** — students get an optional review prompt right after leaving the
  call; one review per session, mentor rating stays in sync and shows on the mentor's profile
- **Professional public profiles** for both roles — education history (SSC→PhD, institution + result),
  preferred working hours, achievements, occupation — with student reviews on mentor profiles
- **Verified mentors** — badge + listing only when the profile is 100% complete **and** manually
  verified in the database (`is_verified`); NID/occupation documents are stored privately.
  Listing cards show each mentor's highest education level and the institution it was earned at,
  and the mentors page offers one-click filters for the **top 10 most common skills** in the database
- **Online/offline presence** — heartbeat keeps mentor cards/profiles showing who's live now
- **Dashboard charts (Recharts)** — earnings (mentors) / spending (students) + session minutes, last 6 months
- **Token auth** — Laravel Sanctum Bearer tokens, role-based (`mentor` / `student`) accounts
- **Teal + Amber design system** with a persistent Light / Dark / System theme toggle (no flash)
- **Accessible & responsive** — semantic HTML, focus rings, `prefers-reduced-motion` support, mobile sheet menu

## Tech stack (exact installed versions)

### Backend — `MentorChai-API`

| Package | Version | Purpose |
|---|---|---|
| PHP | 8.4.4 | Runtime |
| Laravel Framework | 13.46.0 | API framework |
| Laravel Sanctum | 4.5.0 | Token / SPA authentication |
| Laravel Reverb | 1.15.0 | Real-time WebSockets |
| Laravel Boost | 2.11.1 (dev) | AI-assisted dev guidelines |
| SSLCommerz | sandbox/live (`SSLCZ_*`) | BDT payment gateway (bKash, Nagad, cards) with server-side validation + IPN |
| Paddle Billing | sandbox (`PADDLE_*`) | USD payment demonstration — per-booking dynamic transactions via Paddle.js overlay |
| Frankfurter API | `api.frankfurter.dev/v2` (no key) | Live BDT→USD reference rates for Paddle conversion (cached server-side) |
| Agora RTC | `boogiefromzk/agora-token` 1.0.4 (`AGORA_*`) | Server-side RTC token generation (007 tokens) — the App Certificate never reaches the browser; tokens are issued only for paid sessions |
| Cloudinary | production target | Photo/image uploads — avatars & achievement images |
| Cloudflare R2 | production target (S3-compatible disk) | Private file uploads — NID & occupation-proof documents |

> Local development uses Laravel's `local`/`public` disks. The production storage
> targets are **Cloudinary for photos** and **Cloudflare R2 for files** (R2 is
> reached through Laravel's S3-compatible `s3` disk via `AWS_*` env vars).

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
| Paddle.js | CDN v2 (`cdn.paddle.com`) | Paddle sandbox overlay checkout |
| Agora RTC Web SDK | 4.24.10 (`agora-rtc-sdk-ng`) | Video-calling client (lazy-loaded chunk — only on the video page) |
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
    PAY["SSLCommerz (BDT) · Paddle (USD sandbox)<br/>Frankfurter live BDT→USD rates"]
    AGO["Agora RTC<br/>per-session channel + tokens"]

    Pages --> RQ -->|"VITE_API_URL"| REST
    Pages --> ZS
    Pages -->|"mic/cam/screen"| AGO
    REST --> DB
    REST --> PAY
    REST -->|"RTC token (paid only)"| AGO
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
│   │   ├── Events/                 # SessionStatusUpdated, SessionVideoMessage (Reverb, queued + fail-safe dispatch)
│   │   ├── Http/
│   │   │   ├── Controllers/Api/V1/ # Auth, Mentor, Session, Review, Booking, Payment, PaddlePayment, VideoCall, Health
│   │   ├── Services/               # SslCommerzService, PaddleService, ExchangeRateService (Frankfurter), AgoraService (RTC tokens)
│   │   │   ├── Requests/           # Auth / Session / Review Form Requests
│   │   │   └── Resources/          # User, Mentor, Session, Review…
│   │   ├── Models/                 # User, MentorProfile, StudentProfile, Session, SessionMessage, Review
│   │   └── Policies/               # SessionPolicy
│   ├── config/                     # cors.php, sanctum.php, reverb.php, broadcasting.php
│   ├── database/
│   │   ├── factories/ migrations/ seeders/   # demo mentors, students, sessions, reviews
│   ├── routes/                     # api.php (/api/v1), channels.php
│   └── tests/Feature/              # auth, profiles, filters, booking & payments (SSLCommerz + Paddle)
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
        │   ├── booking/            # booking form (+ optional student note), gateway selector, Paddle.js loader
        │   ├── sessions/           # api (incl. video token/end/leave/chat, review submit)
        │   ├── video/              # ReviewPrompt (post-call student review modal)
        │   └── landing/            # Hero, Stats, Features, HowItWorks, Pricing…
        ├── hooks/  lib/            # api-client (axios), echo (Reverb), utils
        ├── stores/                 # auth-store, theme-store (zustand persist)
        ├── types/                  # api types
        └── pages/                  # Home, Login, Register, Mentors, Dashboard, VideoSessionPage (Agora, lazy), 404
```

## Color scheme — Teal + Amber

Teal is primary (navigation, links, primary buttons, focus rings); Amber is the accent
(main CTA, ratings, badges, highlights). A subtle teal→amber gradient is used **only** for
the hero headline accent and decorative blobs. Both themes meet WCAG AA contrast for text.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--background` | `#F8FAFA` | `#0B1517` | Page background |
| `--foreground` | `#0F2A2E` | `#E6F4F3` | Body text |
| `--card` | `#FFFFFF` | `#122528` | Cards |
| `--border` | `#DBE7E7` | `#23484C` | Borders |
| `--muted` / fg | `#EAF3F3` / `#456368` | `#162B2E` / `#A3C2C4` | Subtle surfaces / secondary text |
| `--primary` | `#0D9488` (Teal 600) | `#2DD4BF` (Teal 400) | Nav, links, primary buttons |
| `--secondary` | `#F0FDFA` / fg `#115E59` | `#12302F` / fg `#99F6E4` | Soft teal surfaces |
| `--accent` | `#F59E0B` (Amber 500) | `#FBBF24` (Amber 400) | **CTA buttons**, stars, LIVE badge |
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
php artisan reverb:start      # optional — instant chat/status push on :8080 (polling fallbacks cover dev without it)
php artisan test              # 74 tests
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

> **Video calling (Agora):** create a project at [console.agora.io](https://console.agora.io)
> (RTC use case), then copy its **App ID** and **Primary Certificate** (make sure the
> certificate is enabled) into `MentorChai-API/.env` as `AGORA_APP_ID` /
> `AGORA_APP_CERTIFICATE`, and the same App ID into `MentorChai-UI/.env` as
> `VITE_AGORA_APP_ID`. No per-session tokens are stored anywhere — Laravel mints a
> short-lived token per join.

### Demo credentials (seeded)

| Role | Email | Password |
|---|---|---|
| Mentor | `mentor@mentorchai.test` | `password` |
| Student | `student@mentorchai.test` | `password` |

The seeder also creates 5 more Bangladeshi mentors (HSC Physics, IELTS English, Laravel,
React/TypeScript, data science — mentor rates ৳400–800/hr, sessions from ৳150), 3 more
students, completed/scheduled/**live** sessions and reviews. All prices are BDT (৳);
the logo is a minimal open book with an integrated amber live-play triangle on a teal tile.
If the API is offline, the UI gracefully falls back to sample mentors.

### Environment variables

| File | Variable | Default |
|---|---|---|
| `MentorChai-API/.env` | `DB_CONNECTION` / `DB_DATABASE` | `sqlite` locally · `mysql` / `mentorchai` in `.env.example` |
| | `FRONTEND_URL` | `http://localhost:5173` (CORS origin) |
| | `BROADCAST_CONNECTION` | `reverb` |
| | `REVERB_APP_ID/KEY/SECRET`, `REVERB_PORT` | generated by `reverb:install`, port `8080` |
| | `SSLCZ_STORE_ID/PASSWORD`, `SSLCZ_TESTMODE` | SSLCommerz sandbox/live store credentials |
| | `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`, `PADDLE_ENVIRONMENT`, `PADDLE_CURRENCY` | Paddle sandbox keys (`_sdbx` API key, `test_` client token); webhook secret from the notification destination |
| | `PADDLE_BDT_USD_RATE` | optional emergency fallback — normally the live Frankfurter rate is fetched & cached |
| | `AGORA_APP_ID`, `AGORA_APP_CERTIFICATE` | Agora project credentials (console.agora.io → Project Overview; certificate enabled) — secret, API-only, used to mint per-session RTC tokens |
| | `FILESYSTEM_DISK`, `AWS_*` | storage disk; point the S3-compatible disk at **Cloudflare R2** in production (photos target **Cloudinary**) |
| `MentorChai-UI/.env` | `VITE_API_URL` | `http://localhost:8000/api/v1` |
| | `VITE_REVERB_*` | optional, for Echo/Reverb client |
| | `VITE_PADDLE_CLIENT_TOKEN`, `VITE_PADDLE_ENVIRONMENT` | public-safe Paddle.js token (`test_…` in sandbox) + environment |
| | `VITE_AGORA_APP_ID` | public-safe Agora App ID (same value as `AGORA_APP_ID`); join tokens come from the API, never put the certificate here |

## Real-time foundation

`PATCH /api/v1/sessions/{id}/status` fires **`SessionStatusUpdated`**
(`app/Events/SessionStatusUpdated.php`), broadcast over Reverb (Pusher-compatible) to:

- `private-session.{sessionId}` — both mentor & student of that session
- `private-mentor.{mentorId}` — the mentor's dashboard

Channel authorization lives in `routes/channels.php`. The UI consumes it via Laravel Echo +
`pusher-js` (`src/lib/echo.ts`, `VITE_REVERB_*` env vars) for dashboard notifications and
in-call chat (`SessionVideoMessage` on `private-session.{id}`). Session/chat broadcasts are
dispatched fail-safely (queued, try/catch + log, notifications sent first), so a Reverb outage can
never block a request or skip a notification. If Reverb isn't running
(dev setups often skip it), the call page falls back to polling — chat history every ~4s and
session status every ~5s — so calls still work end-to-end. Run
`php artisan reverb:start` locally for instant push (or point `BROADCAST_CONNECTION` at
Pusher in production).

## API endpoints (`/api/v1`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | public | `{status, app, version, timestamp}` |
| POST | `/auth/register` | public | Register as mentor/student (+ profile), returns token |
| POST | `/auth/login` | public | Returns Bearer token |
| POST | `/auth/logout` | Sanctum | Revokes current token |
| GET | `/auth/me` | Sanctum | Current user + profile |
| GET | `/mentors?search=&topic=&institution=&min_price=&max_price=&min_rating=&status=online\|offline&sort=price_asc\|price_desc\|rating_desc\|students_desc\|newest` | public | Filterable/sortable mentors (verified+complete only); **online mentors always rank first**, chosen sort applies within each group; each row includes `students_taught` (distinct students in completed sessions) |
| GET | `/mentors/meta` | public | Distinct topics + institutions from listed mentors' profiles, price bounds, and `top_skills` (top 10 most common expertise tags with mentor counts, among listed mentors) — feeds the mentors-page filter sidebar |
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
| POST | `/sessions/{session}/reviews` | Sanctum (booked student) | Review a completed session — or right after leaving the video call (1–5 stars, optional comment) |
| POST | `/sessions/{session}/video/token` | Sanctum (participant) | Agora RTC token for the session channel — **403 unless paid**, 409 unless `scheduled/live` and caller hasn't left; flips `scheduled → live` |
| POST | `/sessions/{session}/video/end` | Sanctum (participant) | Record "end this call" intent + broadcast so the partner leaves too (session completes only after both leave) |
| POST | `/sessions/{session}/video/leave` | Sanctum (participant) | Idempotent per-side leave; completes the session when both sides have left |
| GET/POST | `/sessions/{session}/video/messages` | Sanctum (participant) | In-call chat history (last 100) / send message (persisted + broadcast) |
| POST | `/mentors/{user}/book` `{topic, duration_minutes, gateway, student_note?}` | Sanctum (student) | Instant booking: creates a `pending_approval` session (optional student note ≤1000 chars shown to the mentor), notifies the mentor — payment happens after acceptance via `/sessions/{id}/pay` |
| POST | `/payments/sslcommerz/{success,fail,cancel,ipn}` | gateway | Browser callbacks + IPN; server re-validates with the SSLCommerz validator before marking paid (idempotent) |
| GET | `/payments/paddle/exchange-rate` | public | Cached live BDT→USD rate + date from Frankfurter (powers the booking form estimate) |
| POST | `/payments/paddle/verify` | Sanctum (owner student) | Verify-on-return: server re-fetches the transaction from Paddle and marks the session paid only on exact match |
| POST | `/payments/paddle/webhook` | signature-verified | `transaction.paid` webhook (HMAC) — same paid-marking path |

Mentorship sessions are stored in `mentorship_sessions` (the framework reserves `sessions`
for web sessions) — the `Session` model maps to it via `protected $table`.

## Payments — SSLCommerz + Paddle

The booking form lets the student pick a gateway; both complete the same pending-payment
session, and the price is always recomputed server-side (mentor hourly rate × duration):

- **SSLCommerz (BDT)** — redirect to the hosted gateway (bKash, Nagad, cards). Success/IPN
  callbacks are never trusted directly: the server re-validates `val_id` with the SSLCommerz
  validator API and checks amount/currency/`tran_id` before marking `paid` (idempotent).
- **Paddle (USD, sandbox demonstration)** — the server creates a Paddle Transaction with a
  dynamic non-catalog inline price (no dashboard catalog needed), converting the BDT total at
  the **live Frankfurter rate** (`api.frankfurter.dev/v2/rate/bdt/usd`, cached 6h with
  stale/env fallbacks; the rate and charged cents are stored on the session for audit). The
  student pays in the Paddle.js overlay, then the server verifies by re-fetching the
  transaction — plus a signature-verified `transaction.paid` webhook for
  production-grade confirmation.

  > **Paddle sandbox test card** — during the Paddle payment, use:
  >
  > - **Card number:** `4242 4242 4242 4242`
  > - **Expiry date:** any date (`MM/YYYY`)
  > - **CVV:** any 3 digits (e.g. `123`)

- **Fallback message** — the booking page tells users: *"SSLCommerz not working? Choose
  Paddle instead — both gateways complete the same booking. Paddle is included as a payment
  gateway demonstration."*

Abandoned pending payments are cancelled by `php artisan sessions:prune-pending-payments`.

## Video calling — Agora (paid sessions only)

Once a session is `paid`, both sides get a **Join Session** button leading to
`/sessions/:id/video`, a built-in 1-to-1 Agora room (channel `mentorchai-session-{id}`, both
participants publish mic/cam):

- **Token-gated joining** — `POST /sessions/{id}/video/token` mints a short-lived (4h) RTC
  token server-side (`AgoraService`, App Certificate stays in the API `.env`). Unpaid
  sessions, non-participants, and anyone who already left get 403/409.
- **Both-leave completion** — *Leave* exits only your side; *End session* records an end
  request and broadcasts it so the partner leaves too. The session flips to `completed`
  only when **both** `mentor_left_at` and `student_left_at` are set — a dropped connection
  never calls `/video/leave`, so a participant with network trouble simply rejoins with a
  fresh token. (The dashboard status control remains as a manual override.)
- **In-call chat** — messages persist in `session_messages` and broadcast over the existing
  `private-session.{id}` Reverb channel; with Reverb stopped, the page polls history every
  ~4s and session status every ~5s instead.
- **Post-call review** — when the student leaves, an optional review prompt appears
  immediately (skippable); the review then shows on the mentor's public profile.
- **Dev notes** — the join is StrictMode-safe (single-flight, ref-counted teardown) and
  sweeps already-publishing remote users after joining, so both join orders work. The Agora
  SDK is lazy-loaded so it stays out of the initial bundle. Camera/mic/screen-share need a
  secure context (localhost counts).

## Mentor verification (manual, by design)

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

- [x] Echo/Reverb client in the UI (live status on dashboards, notifications, in-call chat)
- [x] Booking flow: student books an online mentor from the mentor card/profile (+ optional student note)
- [x] Payments per session — SSLCommerz (BDT) + Paddle (USD sandbox demonstration)
- [x] Video sessions embedded in the session room — Agora RTC, paid-only tokens, both-leave completion, in-call chat, post-call review prompt
- [ ] Production storage: Cloudinary for photo uploads, Cloudflare R2 for file uploads
- [ ] Mentor availability calendar + reminders
- [ ] Admin panel — mentor verification moderation + misuse-report review queue
- [ ] AssemblyAI voice moderation for live sessions (see planned design below)
- [ ] Code-splitting & bundle budget (video page already lazy-loaded; main chunk still large)

### Planned: voice moderation with AssemblyAI + admin panel

> **Not yet implemented.** No AssemblyAI integration, admin panel, moderation tables, or
> related endpoints/env vars exist in the codebase today — this section documents the intended
> design so the future build has a spec to follow.

- **Detection:** live-session audio is transcribed via the **AssemblyAI API**; abusive, profane,
  or otherwise misused language is detected automatically from the transcript.
- **Reporting:** each flagged segment is sent to the **admin panel** with context — session ID,
  participants, timestamp, and the flagged transcript excerpt — for human review.
- **No automatic punishment:** detection only *reports*; whether to warn, suspend, or ban a user
  is always an admin decision in the panel (which will also host the existing mentor-verification
  moderation queue).
- **Secrets:** the AssemblyAI key will live API-side only (planned `ASSEMBLYAI_API_KEY`), never
  in the UI bundle — same principle as the Agora App Certificate and payment keys.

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
- **Two gateways, one booking** — SSLCommerz charges BDT natively; Paddle has no BDT, so its
  per-booking dynamic prices are converted server-side at the live Frankfurter rate
  (cached, with stale/env fallbacks) and the charged cents + rate are stored on the session
  for exact webhook/verify matching. Neither gateway's browser callback is ever trusted —
  both confirm server-side, idempotently.
- **Paid-gated video, both-leave completion** — Agora tokens are minted server-side only
  after payment (the browser callback is never trusted, same principle as the gateways).
  A session completes only when *both* sides have explicitly left, so a network drop can't
  burn a paid session; session/chat broadcasts are dispatched fail-safely (queued + caught)
  with polling fallbacks so calls work even without a queue worker or Reverb running locally,
  and the status endpoint rejects invalid transitions (e.g. `completed → live`).

## Author

**Tahmid Alam Tamim**

- GitHub: [@Mr-Explorer142](https://github.com/Mr-Explorer142)
- LinkedIn: [Tahmid Alam Tamim](https://www.linkedin.com/in/tahmid-alam-tamim142)

## License

GNU General Public License v3.0 — see `LICENSE`.
