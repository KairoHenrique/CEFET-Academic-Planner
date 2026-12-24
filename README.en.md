<p align="center"><a href="README.md">🇧🇷 Português</a> · <b>🇺🇸 English</b> · <a href="README.es.md">🇪🇸 Español</a></p>

<p align="center">
  <img src="app/public/logo_v2.png" alt="ACME HUB" width="180" />
</p>

<h1 align="center">ACME HUB</h1>

<p align="center">
  <strong>Free academic planner</strong> for <strong>UFCIMG</strong> students<br />
  Web + Android · synchronization with <a href="https://sig.cefetmg.br/">SIGAA</a>
</p>

<p align="center">
  <a href="https://acmehub.com.br"><img src="https://img.shields.io/badge/site-acmehub.com.br-0B3D91?style=for-the-badge" alt="Website" /></a>
  <a href="https://play.google.com/store/apps/details?id=br.cefethub.acme"><img src="https://img.shields.io/badge/Google%20Play-download-34A853?style=for-the-badge&logo=googleplay&logoColor=white" alt="Google Play" /></a>
  <a href="https://github.com/KairoHenrique/CEFET-Academic-Planner/releases/tag/v1.17"><img src="https://img.shields.io/badge/version-1.17-e9b949?style=for-the-badge" alt="Version 1.17" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-active-success" alt="status" />
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="AGPL-3.0" />
  <a href="https://github.com/KairoHenrique"><img src="https://img.shields.io/badge/GitHub-KairoHenrique-181717?logo=github" alt="GitHub" /></a>
</p>

| | |
|---|---|
| **Website** | https://acmehub.com.br |
| **Google Play** | https://play.google.com/store/apps/details?id=br.cefethub.acme |
| **Version** | `1.17` |
| **Repository** | [github.com/KairoHenrique/CEFET-Academic-Planner](https://github.com/KairoHenrique/CEFET-Academic-Planner) |
| **License** | AGPL-3.0 |
| **Contact / LGPD** | acme.hubsuporte@gmail.com |
| **Privacy** | https://acmehub.com.br/privacidade |
| **Terms** | https://acmehub.com.br/termos |

---

## Table of Contents

<table>
<tr>
<td width="50%" valign="top">

1. [Overview](#1-overview)
2. [Features](#2-features)
3. [Architecture](#3-architecture)
4. [Design decisions (ADR)](#4-design-decisions-adr)
5. [Repository structure](#5-repository-structure)
6. [Code map](#6-code-map)
7. [Prerequisites](#7-prerequisites)
8. [Clone and setup](#8-clone-and-setup)
9. [Local development](#9-local-development)
10. [ACME Server (SIGAA sync)](#10-acme-server-sigaa-sync)
11. [Timeouts (Termux-first)](#11-timeouts-termux-first)
12. [APIs and robots](#12-apis-and-robots)

</td>
<td width="50%" valign="top" style="border-left: 2px solid #888888; padding-left: 24px;">

13. [Deployment](#13-deployment)
14. [Android app](#14-android-app)
15. [Tests](#15-tests)
16. [Environment variables](#16-environment-variables)
17. [Main flows](#17-main-flows)
18. [Data model](#18-data-model)
19. [Security and LGPD](#19-security-and-lgpd)
20. [Troubleshooting](#20-troubleshooting)
21. [Contributing](#21-contributing)
22. [Glossary](#22-glossary)
23. [Author](#23-author)
24. [License](#24-license)

</td>
</tr>
</table>

---

## 1. Overview

**ACME HUB** brings together the academic life of CEFET-MG students in a modern interface:

- **Web** — Next.js on Cloudflare (OpenNext)
- **Android** — Expo / React Native
- **Sync** — data from the [SIGAA](https://sig.cefetmg.br/) portal via **ACME Server** (Playwright) or on-device fallback

The product is **free**: academic features have no paywall. There are ads on the web (AdSense) and on Android (AdMob); ad removal is offered via plans (PIX on the web / Play Billing in the app).

### Stack in one sentence

Next.js 16 + Cloudflare Workers · Supabase (Auth + Postgres + RLS) · Expo 54 · Playwright/Chromium on home-worker · cloudflared.

### Product decisions (recent sessions)

| Decision | Reason |
|----------|--------|
| Custom domain **acmehub.com.br** (not `*.workers.dev`) | AdSense / AdMob and store require a real website; stable brand for students and portfolio |
| Forever-free + ads | Students use everything for free; lightweight monetization; ad removal is optional |
| Web first, then mobile | Validate AdSense + `ads.txt` on the domain; then AdMob + Play Billing in the APK |
| Public repo (AGPL-3.0) | Code transparency; secrets only in env / Cloudflare / EAS |

---

## 2. Features

### For the student

| Area | What it offers |
|------|----------------|
| **Account** | Sign up / login with CPF + SIGAA password, email, phone, and legal consent (LGPD) |
| **Sync** | Portal, grades, absences, assignments, calendar, transcript, classes, and RU balance (when enabled) |
| **Dashboard** | Consolidated semester overview |
| **Courses** | Grades, absences, assignments, grade average simulation |
| **Calendar** | Class schedule + agenda / events |
| **Course map** | Course dependency graph / PPC |
| **Completion** | Curriculum progress |
| **Simulator** | Schedule conflicts and eligibility |
| **Assignments** | File upload + comment submission to SIGAA |
| **Notifications** | In-app and push (Android) for deadlines and sync |
| **External calendar** | Classes, deadlines, exams, and academic calendar in Google Calendar (`.ics` link) and Android calendar (Samsung/Google), with student-selected categories and reminders |

### Courses / PPC

Course map and completion use the **PPC** of the course chosen at sign-up (e.g., Computer Engineering).  
Seeds: `app/scripts/ppc_data*.txt` → `npm run db:seed-ppc` (with `DATABASE_URL`).

### UX / product decisions

| Decision | Reason |
|----------|--------|
| Public `/inicio` page | AdSense requires a public URL; the logged-in dashboard cannot be used for review |
| Side ad rails (≥1400px) | Monetize web without cramping the academic layout; no dismiss button on the rails |
| "Remove ads" → `/planos` | Clear upsell to `ads_free` (PIX on web / Play in app) |
| Simulator: live "X pts remaining" | Immediate feedback when editing grades; no hint under max grade (less noise) |
| AuthGate lets public paths through without "Preparing session" | Avoid loading screen on `/inicio`, legal pages, and download |

---

## 3. Architecture

### System overview

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "16px", "lineColor": "#FACC15", "primaryTextColor": "#FFFFFF"}, "flowchart": {"curve": "basis", "padding": 18, "nodeSpacing": 48, "rankSpacing": 56}}}%%
flowchart LR
  WEB[Web]
  MOB[Android]
  CF[Cloudflare]
  SB[(Supabase)]
  ACME[ACME Server]
  SIGAA[(SIGAA)]

  WEB <--> CF
  MOB <--> CF
  CF <--> SB
  CF --> ACME
  ACME --> SIGAA
  ACME --> SB
  MOB -.->|fallback| SIGAA
  MOB -.->|ingest| CF

  classDef web fill:#EF4444,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef mob fill:#D946EF,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef cf fill:#F97316,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef sb fill:#22C55E,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef acme fill:#EAB308,stroke:#FACC15,color:#111827,stroke-width:3px
  classDef sig fill:#F43F5E,stroke:#FACC15,color:#FFFFFF,stroke-width:3px

  class WEB web
  class MOB mob
  class CF cf
  class SB sb
  class ACME acme
  class SIGAA sig

  linkStyle default stroke:#FACC15,stroke-width:3px
```

Preferred flow: clients → Cloudflare → ACME Server → SIGAA, mirroring to Supabase. If the worker is offline, Android falls back and sends an ingest.

### Roles

| Component | Role | Location |
|-----------|------|----------|
| **Cloud (Workers)** | API, auth, web UI, sync queue, crons, push | `app/` → OpenNext |
| **Supabase** | Accounts, multi-tenant academic data, RLS | `supabase/migrations/` |
| **ACME Server** | Real SIGAA login, scrape, mirror, SMTP email | `app/worker/` + Termux/PC scripts |
| **Mobile** | Same API; on-device sync if the worker is offline | `mobile/` |

### Why this split?

Cloudflare does **not** run SIGAA's Chromium reliably (TLS/edge limits; TLS scraping in the Worker caused **Error 1102** and was abandoned).  
Heavy scraping runs on the **ACME Server**. The cloud **dispatches** jobs and **persists** the result in Postgres.

### Architecture decisions (finalized)

| Decision | Reason / consequence |
|----------|----------------------|
| OpenNext on Workers + `workers_dev` enabled | Cheap edge deploy; custom domain `acmehub.com.br` / `www` without losing test URL |
| ACME Server preferred on **24/7 Termux** | Parity with Windows tray; Chromium on tablet; a single `SIGAA_WORKER_URL` |
| Hybrid sync (worker → device) | Web without Chromium at the edge; Android covers when the tunnel goes down |
| Async jobs (`202` + ~25 min poll) | Long scrapes don't hit edge HTTP timeouts |
| Postgres in the cloud; SQLite local only | `o2` guard prevents SQLite from being used as source of truth in Workers |
| `ads.txt` + `app-ads.txt` at domain root | AdSense/AdMob requirement; `text/plain` headers; crawling may take time ("Getting ready" status) |
| Single `ads_free` entitlement | Same rule for web (AdSense) and mobile (AdMob) after PIX or Play |

### Sync flow

```mermaid
%%{init: {"theme": "base", "themeVariables": {"actorBkg": "#EF4444", "actorTextColor": "#FFFFFF", "actorBorder": "#FACC15", "actorLineColor": "#FACC15", "signalColor": "#FACC15", "signalTextColor": "#FACC15", "labelBoxBkgColor": "#D946EF", "labelBoxBorderColor": "#FACC15", "labelTextColor": "#FFFFFF", "loopTextColor": "#FACC15", "activationBkgColor": "#FB923C", "activationBorderColor": "#FACC15", "sequenceNumberColor": "#111827", "noteBkgColor": "#EAB308", "noteTextColor": "#111827", "noteBorderColor": "#FACC15"}}}%%
sequenceDiagram
  autonumber
  actor Student
  participant App as Client
  participant API as Cloudflare
  participant Worker as ACME Server
  participant SIGAA
  participant DB as Postgres

  Student->>App: Request sync
  App->>API: Enqueue job
  API->>Worker: Health check

  alt Worker online
    API->>Worker: POST /jobs
    Worker->>SIGAA: Login and scrape
    Worker->>DB: Mirror
    App->>API: Poll status
    API-->>App: completed
  else Worker offline
    App->>SIGAA: Device fallback
    App->>API: ingest
    API->>DB: Persist
  end

  App-->>Student: UI updated
```

### Task submission to SIGAA

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#FACC15"}, "flowchart": {"curve": "basis", "nodeSpacing": 36, "rankSpacing": 44}}}%%
flowchart LR
  A[Upload] --> B[Queue]
  B --> C[Cloud]
  C --> D[Worker]
  D --> E[SIGAA]
  E --> F{Status}

  classDef a fill:#EF4444,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef b fill:#D946EF,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef c fill:#F97316,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef d fill:#EAB308,stroke:#FACC15,color:#111827,stroke-width:3px
  classDef e fill:#F43F5E,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef f fill:#22C55E,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  class A a
  class B b
  class C c
  class D d
  class E e
  class F f

  linkStyle default stroke:#FACC15,stroke-width:3px
```

### Deployment layers

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#FACC15"}, "flowchart": {"curve": "basis", "nodeSpacing": 44, "rankSpacing": 52}}}%%
flowchart LR
  APP[app/] -->|deploy:cf| CF[Cloudflare]
  APP -->|deploy:crons| CRON[Crons]
  APP -->|db:migrate| DB[(Supabase)]
  MOB[mobile/] -->|EAS| PLAY[Google Play]
  SQL[migrations/] --> DB

  classDef app fill:#EF4444,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef mob fill:#D946EF,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef sql fill:#F43F5E,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef cf fill:#F97316,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef cron fill:#EAB308,stroke:#FACC15,color:#111827,stroke-width:3px
  classDef play fill:#22C55E,stroke:#FACC15,color:#FFFFFF,stroke-width:3px
  classDef db fill:#14B8A6,stroke:#FACC15,color:#111827,stroke-width:3px
  class APP app
  class MOB mob
  class SQL sql
  class CF cf
  class CRON cron
  class PLAY play
  class DB db

  linkStyle default stroke:#FACC15,stroke-width:3px
```

---

## 4. Design decisions (ADR)

Each item has a short mirror in the code (header comments).  
The decisions below are **finalized product decisions** (not TODOs): forever-free, hybrid sync, Termux-first, custom domain, and unified `ads_free`.

### D1 — Forever-free

| | |
|---|---|
| **Where** | `app/src/lib/billing/free-mode.ts`, `resolve-ads-free.ts` |
| **Flags** | `APP_IS_FREE = true`, `BILLING_ENFORCED = false`, `ADS_REMOVAL_CHECKOUT_ENABLED = true` |
| **Effect** | Academic features always unlocked; checkout (PIX / Play) only for ad removal (`ads_free`) |
| **Why** | Forever-free product; code under AGPL-3.0 |
| **Operational** | Active test plans were bulk-revoked (cron / script) when switching to the `ads_free` model |

### D2 — Hybrid sync (worker preferred → device)

1. Cloud tries `SIGAA_WORKER_URL` (ACME Server tunnel).
2. If offline → **Android** makes HTTP requests to SIGAA and sends snapshot (`POST /api/sync/ingest`).
3. Web without worker: message to wait / use the app (no scraping at the edge).

Files: `app/src/lib/sync-queue/`, `device-sync/`.

### D3 — Encrypted SIGAA credentials

- Password encrypted (AES-GCM) with `CREDENTIALS_ENCRYPTION_KEY` (same key cloud ↔ worker).
- Prefer `passwordEnc` in the job payload.
- **Never** log PII (CPF, password, email) in plain text.

### D4 — Playwright on home-worker (not at the edge)

SIGAA is a legacy portal (sessions, JS, forms). Playwright + Chromium on Termux (`pkg`) or Chrome on PC is the stable path.

### D5 — Only one active ACME Server

PC **or** Termux — never both. Both update `SIGAA_WORKER_URL`; two tunnels = broken sync.

### D6 — Termux-first timeouts (~22–25 min)

Chromium on ARM is slower. Defaults aligned so it doesn't declare failure while scraping is still running. See [§11](#11-timeouts-termux-first).

### D7 — Postgres in the cloud; SQLite local/dev only

- Production: `PLANNER_DATABASE=postgres` + `PLANNER_CLOUD=true`.
- `o2-cloud-sqlite-guard` prevents SQLite as source of truth in Workers.
- Mirror: `SYNC_MIRROR_POSTGRES=true` on the worker.

### D8 — Asynchronous jobs

`POST /jobs` with `execution: "async"` returns **202**; status in `sync_jobs` / `task_submissions`. Avoids HTTP timeout at the edge.

### D9 — Email via home-worker

`ACCOUNT_EMAIL_VIA_HOME_WORKER=true` + Gmail SMTP on the worker (`POST /email/send`).

### D10 — Web + mobile monetization

| Layer | Decision |
|-------|----------|
| Web | AdSense in `layout` + side rails (`WebAdsChrome`); lateral slots; CMP/consent per Google policy |
| Files | `ads.txt` (web) and `app-ads.txt` (app) at root of `acmehub.com.br` |
| Mobile | AdMob: **App Open** (1×/session) + **Interstitial** post-sync (~30 min cooldown) |
| Gate | `shouldShowAds()` / `useAdsFreeClient` → hidden if `ads_free` is active |
| Play | Subscription SKUs aligned with catalog; verify at `POST /api/billing/play/verify` |
| Console | Developer website in Play Console must be `https://acmehub.com.br` for `app-ads.txt` crawling |

---

## 5. Repository structure

```
CEFET-Academic-Planner/          (product: ACME HUB)
├── README.md
├── LICENSE                      ← AGPL-3.0
├── app/                         ← Next.js + API + scraper + home-worker + crons
│   ├── src/app/                 ← App Router + /api/*
│   ├── src/components/          ← Web UI (+ ads)
│   ├── src/lib/                 ← domain (see §6)
│   ├── public/                  ← static files, ads.txt, app-ads.txt, logo
│   ├── scripts/                 ← migrate, deploy, Termux, tray
│   ├── worker/                  ← HTTP Playwright (:8787)
│   ├── workers/                 ← Cloudflare cron Workers
│   ├── tests/                   ← tsx --test
│   ├── wrangler.jsonc
│   └── .env.example
├── mobile/                      ← Expo Android
│   ├── app.json / app.config.js / eas.json
│   ├── src/ads/                 ← AdMob + ads_free gate
│   └── .env.example
├── packages/api-contracts/      ← shared types web ↔ mobile
└── supabase/migrations/         ← versioned SQL
```

### Termux / PC scripts

| Script | Purpose | Safe in public repo? |
|--------|---------|----------------------|
| `termux-servidor-acme.sh` | Worker + tunnel + secret + crons | Yes (no secrets) |
| `termux-form-env.sh` | Chromium/timeout overrides | Yes |
| `termux-export-env-from-pc.mjs` | Generates `.env.termux.local` from PC | Yes (the **generated file** is not) |
| `home-server-tray.ps1` | Windows tray | Yes |
| `start-home-worker.mjs` / `start-temp-worker.mjs` | Worker (+ tunnel) | Yes |

**Decision:** Termux scripts in the repo **without** hardcoded secrets — the tablet imports `.env` generated on the PC (`termux:export-env`). Auto-git was intentionally turned off.

---

## 6. Code map

### `app/src/lib`

| Folder | Responsibility |
|--------|----------------|
| `auth/` | Session, CPF, post-login |
| `billing/` | Free mode, `ads_free`, PIX, Play verify |
| `ads/` | Web AdSense config |
| `crypto/` | AES-GCM SIGAA credentials |
| `db/` | Postgres / SQLite / bootstrap |
| `scraper/` | Playwright SIGAA |
| `worker/` | Config, job types, runners |
| `sync-queue/` | Queue, dispatch, poll, device fallback |
| `sync/`, `sync-mirror/`, `sync-ingest/`, `sync-orchestrator/` | Sync pipeline |
| `task-submissions/` | Assignment submission + poll |
| `push/`, `notifications/`, `email/` | Push, reminders, SMTP |
| `device-sync/` | On-device HTTP sync |
| `legal/` | Consent / legal pages |
| `calendar/` | Event / session expansion |
| `retention/` | Inactive data purge |

Decision points in code: `billing/free-mode.ts`, `scraper/constants.ts`, `worker/config.ts`, `worker/server.ts`, `sync-queue/poll-sync-job-client.ts`, `scripts/termux-servidor-acme.sh`.

### `mobile/src`

| Folder | Responsibility |
|--------|----------------|
| `screens/` | Screens (dashboard, plans, courses, …) |
| `sync/` | Lite / classes sync |
| `navigation/` | Shell + drawer |
| `api/` | Typed HTTP client |

---

## 7. Prerequisites

- **Node.js** 20+ and **npm**
- **Supabase** account (`DATABASE_URL` from *Session pooler*)
- **Cloudflare** account (Workers)
- **Chromium** on Termux (`pkg`) **or** Chrome/Playwright on PC
- **Expo / EAS** account for store builds
- `cloudflared` on Termux/PC

---

## 8. Clone and setup

```bash
git clone https://github.com/KairoHenrique/CEFET-Academic-Planner.git
cd CEFET-Academic-Planner
```

### Web / API

```bash
cd app
npm install
npx playwright install chromium   # optional on PC; Termux uses Chromium from pkg
cp .env.example .env.local
# Fill in .env.local — NEVER commit
```

### Mobile

```bash
cd mobile
npm install
cp .env.example .env
# EXPO_PUBLIC_API_BASE_URL=https://acmehub.com.br
# Firebase: EAS secret GOOGLE_SERVICES_JSON (production)
```

---

## 9. Local development

### Website

```bash
cd app
npm run dev
# http://localhost:3000
```

With `PLANNER_DATABASE=sqlite` and `SIGAA_SCRAPER_MOCK=true`, you can explore the UI without a real SIGAA connection.

### Mobile (Expo)

```bash
cd mobile
npx expo start
```

> AdMob and Play Billing require a native build (EAS). Expo Go does not load the ads SDK.

---

## 10. ACME Server (SIGAA sync)

Process called by the cloud to scrape SIGAA. **Preferred: 24/7 Termux.**

### Operational decisions

| Decision | Reason |
|----------|--------|
| Termux as main path | Stays online 24/7; Chromium from `pkg`; less reliance on keeping the PC on |
| No periodic auto-`git pull` | Avoids surprises in production; updates only via `[r]` on demand |
| Local crons aligned with CF (30m / 60m) | Previously spammed push/email every 5 min |
| Only one tunnel | Two `SIGAA_WORKER_URL` instances = broken sync / 1016 |
| Local **and** public health check before secret | Never publishes a dead tunnel to Cloudflare |

### Termux (recommended)

```bash
pkg install -y git nodejs python make clang curl cloudflared chromium

cd ~
git clone https://github.com/KairoHenrique/CEFET-Academic-Planner.git
cd CEFET-Academic-Planner

# Bring .env from PC (once):
# On PC: cd app && npm run termux:export-env
# Copy app/.env.termux.local → tablet at app/.env.local

cd app
bash scripts/termux-form-env.sh
bash scripts/termux-servidor-acme.sh
```

The script:

1. Kills old worker/cloudflared processes  
2. Applies `termux-form-env`  
3. Runs `npm install` + rebuilds `better-sqlite3` if needed  
4. Starts `worker:home` on `:8787`  
5. Starts `cloudflared`  
6. Waits for local and public health → `wrangler secret put SIGAA_WORKER_URL`  
7. Runs local cron loops (reminders 30m, account-emails 60m, orchestrator 15m)  
8. Monitors quick tunnel rotation  

| Key | Action |
|-----|--------|
| `[r]` | `git fetch` + `reset --hard origin/main` and restart |
| `[c]` | CPU/RAM + local health |
| `[q]` | Stops worker/tunnel/crons |

There is **no** periodic git auto-update (same as "open and leave running" on PC).

```bash
cd ~/CEFET-Academic-Planner
git fetch origin
git reset --hard origin/main
```

### Windows (PC / tray) — `ServidorACME.exe`

```bash
powershell -ExecutionPolicy Bypass -File app\scripts\build-tray-exe.ps1   # outputs ServidorACME.exe in root
```

| Behavior | Why |
|----------|-----|
| Starts worker + tunnel **on launch** (without clicking "Run") | Rebooted PC comes back online automatically |
| Registers in **Run at Windows startup** (HKCU `Run`, no admin) | Toggleable in the menu; choice persists in `.data/autostart-disabled` |
| Waits for network/DNS, checks local **and** public `/health` before `wrangler secret put` | Avoids publishing a dead URL (530/1016) right after boot |
| 15 s watchdog with backoff (10 s → 5 min) restarts crashed worker/tunnel | Isolated crash doesn't break sync until someone notices |
| After 1st secret OK: **general sync** (`POST /api/cron/sync-orchestrator?force=1`, Bearer `CRON_SECRET` from `.env.local`) | Calendar, classes, and active students refresh after every restart |
| **Prevent sleep (displays can turn off)** — enabled by default while server runs | `SetThreadExecutionState(ES_SYSTEM_REQUIRED)`: monitors turn off, PC doesn't sleep on idle; toggleable in menu (`.data/keep-awake-disabled`) |
| On startup (boot/opening tray): Womier keyboard returns to profile 1 ("Config padrao") after ~20 s | Driver may start after tray; PC shut down during Sleep Mode won't leave keyboard stuck in sleep profile |
| **Sleep Mode** button (with confirmation) or global hotkey **Ctrl+Shift+F12** (no confirmation; `RegisterHotKey`, waits for key release) | Switches Womier-SK80 keyboard to profile 2 ("config dormir") and back to profile 1 later — real click on the driver's *Key light customization* tab (its UI ignores background clicks; driver must be open). Turns off displays and makes PC quiet: max CPU 50% in power plan (+ passive cooling if exposed) so BIOS Smart Fan lowers fans. Mouse/keyboard wake displays and restore values (saved in `.data/quiet-mode.state`, also restored on tray open/close) |
| On **wake from sleep/hibernation**: new tunnel, worker checked, secret and general sync again | Quick tunnel returns "half-dead" or with a different hostname after sleep |
| Single instance (mutex) | Autostart + manual launch won't spin up two tunnels |

Logs: `app/.data/home-server-tray.log` and `app/.data/home-worker.log` (automatic rotation).

Manual (without tray): `npm run worker:home` + `npm run worker:tunnel`.

### Health

- Local: `GET http://127.0.0.1:8787/health`  
- Public: `GET https://acmehub.com.br/api/sync/worker-health`

---

## 11. Timeouts (Termux-first)

Code defaults (overridable via env), tuned for a slower tablet + UI that doesn't give up too early.

| Layer | Default | Where |
|-------|---------|-------|
| Playwright login | **150 s** | `SIGAA_LOGIN_TIMEOUT_MS` |
| Navigation | **120 s** | `SIGAA_NAVIGATION_TIMEOUT_MS` |
| SIGAA TLS fetch | **45 s** | `sigaa-tls-fetch.ts` |
| Assignment submit (nav floor) | **≥ 90 s** | `submit-portal-tarefa.ts` |
| Entire job (worker) | **22 min** | `SIGAA_WORKER_JOB_TIMEOUT_MS` |
| Graceful shutdown | **25 min** | `SIGAA_WORKER_SHUTDOWN_MS` |
| Orphan `running` job (reclaim) | **25 min** | `reclaim-stale-sync-jobs.ts` |
| Unclaimed `queued` job | **20 min** | `reclaim-stale-sync-jobs.ts` |
| Sync poll (web/mobile client) | **25 min** | `poll-sync-job-client.ts`, `manual-lite-sync.ts` |
| Sync wait (server) | **25 min** | `wait-for-sync-job.ts` |
| Assignment submission poll | **≈ 15 min** | `poll-submission-status.ts` |
| Worker health probe | **8 s** | `probe-sigaa-worker-health.ts` |

> After changing polls in the app: **`npm run deploy:cf`**. The Termux/PC worker picks up defaults on restart.

**Decision:** "Termux-first" defaults because Chromium on ARM is slow — failing early caused false sync failures while scraping was still running. Mandatory order: **job (22) < reclaim running (25) ≤ polls (25)** — previously reclaim (10 min) killed live jobs that the worker could still finish up to 15 min.

---

## 12. APIs and robots

### Home-worker (`:8787`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/health` | — | Liveness |
| `GET` | `/status` | — | busy / acceptingJobs |
| `POST` | `/jobs` | Bearer | Triggers robot (sync or async 202) |
| `POST` | `/email/send` | Bearer | Gmail SMTP |

Robots: `r1` (main sync), `turmas`, `calendario`, `turmas-selecionadas`, `submit-tarefa`, `ru`.

### Cloud (sample)

| Path | Purpose |
|------|---------|
| `POST /api/sync/queue` | Enqueues sync |
| `GET /api/sync/worker-health` | Probes the tunnel |
| `POST /api/sync/ingest` | Device snapshot |
| `POST /api/billing/play/verify` | Validates Play purchase → `ads_free` |
| `GET/PATCH /api/calendar-sync/settings` | External calendar categories and reminder mode |
| `POST/DELETE /api/calendar-sync/feed-token` | Generates (revoking previous) / revokes `.ics` link |
| `GET /api/calendar-sync/items` | Filtered items for the app to write to Android calendar |
| `GET /api/calendar-feed/:token` | Public `.ics` feed (token in URL; rate limit per token and IP) |
| `POST /api/cron/*` | Crons (`CRON_SECRET`) |

---

## 13. Deployment

```bash
cd app
npm run build:cf      # OpenNext
npm run deploy:cf     # Production Worker
npm run deploy:crons  # ping, emails, orchestrator, reminders, …
npm run db:migrate    # supabase/migrations
```

Production typically requires:

- `PLANNER_CLOUD=true`, `PLANNER_DATABASE=postgres`
- `DATABASE_URL`, Supabase keys, `CRON_SECRET`
- `CREDENTIALS_ENCRYPTION_KEY`, `WORKER_SHARED_SECRET` (**identical** on Termux)
- `SIGAA_WORKER_URL` updated by the tunnel script
- `PLANNER_APP_URL=https://acmehub.com.br`

Crons in `app/workers/`: `cron-ping`, `cron-account-emails`, `cron-notification-reminders`, `cron-sync-orchestrator`, `cron-app-update-notify`, `cron-ru-saldo`, `cron-purge-inactive-academic`.

### Deployment decisions

| Decision | Reason |
|----------|--------|
| Custom domain on Worker + Cloudflare DNS | Canonical site for students, AdSense, and Play |
| Keep `workers_dev` | Don't lose smoke test URL after enabling custom domain |
| Publish `ads.txt` / `app-ads.txt` / `robots.txt` on deploy | Google crawl; `Content-Type: text/plain; charset=utf-8` |
| `PLANNER_APP_URL` secret | Email links and crons point to the real domain |
| Purge + revoke-all cron | LGPD retention and subscription cleanup on the `ads_free` switch |

---

## 14. Android app

| Field | Value |
|-------|-------|
| Name | ACME HUB |
| Version | `1.17` |
| Store | [Google Play](https://play.google.com/store/apps/details?id=br.cefethub.acme) |

```powershell
cd mobile
npx eas-cli@latest build --platform android --profile production --non-interactive
```

| Profile | Artifact |
|---------|----------|
| **production** | AAB (store) |
| **preview** | Internal APK |
| **development** | Debug / dev client APK |

`app.config.js` injects `GOOGLE_SERVICES_JSON` via EAS env. Do not commit real `google-services.json`.

Bump: increment `version` (+ `versionCode` in `app.json`) → commit → EAS → Play Console.

### Mobile / store decisions

| Decision | Reason |
|----------|--------|
| No ads | Clean experience on web and Android app |
| Play Billing | Optional native support on Android |
| Subscriptions testable in **internal testing** | No need to wait for production approval to create SKUs and validate |

---

## 15. Tests

Node test runner via `tsx` in `app/tests/`.

```bash
cd app
npm test                 # fast suite (SIGAA mock)
npm run test:o1          # health
npm run test:o2          # cloud SQLite guard
npm run test:worker      # worker
npm run test:sync-queue  # queue
npm run test:f31         # auth / free mode
npm run test:t2          # RLS (needs .env.local)
npm run test:scraper:live  # real SIGAA — careful
```

Smokes: `npm run smoke:cloud-sync` · `smoke:cron` · `smoke:t2`

| Type | What it validates |
|------|-------------------|
| Parsers / domain | HTML/SIGAA → models |
| Calendar / reminders | Deadlines and sessions |
| Worker / queue | Dispatch and hybrid sync |
| Postgres / RLS | Schema and isolation |
| Auth / free | Post-login and consent |
| Ops | Health and cloud guard |
| Push | Dedup / history |

Do **not** commit HTML/PDF dumps (`.data/`, `scrape-debug/`).

---

## 16. Environment variables

Template: `app/.env.example` → `app/.env.local`.

### Required in production

| Variable | Purpose |
|----------|---------|
| `CREDENTIALS_ENCRYPTION_KEY` | Encrypt SIGAA password (≥ 16) |
| `WORKER_SHARED_SECRET` | Bearer cloud ↔ worker (≥ 16) |
| `DATABASE_URL` | Postgres (Session pooler) |
| `NEXT_PUBLIC_SUPABASE_URL` | Client / auth |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only |
| `CRON_SECRET` | Protects `/api/cron/*` |
| `SIGAA_WORKER_URL` | ACME Server tunnel |
| `PLANNER_CLOUD=true` | Workers mode |
| `PLANNER_DATABASE=postgres` | Data backend |

### Worker / Termux

| Variable | Purpose |
|----------|---------|
| `SYNC_MIRROR_POSTGRES=true` | Mirror to Postgres |
| `SIGAA_BROWSER_EXECUTABLE_PATH` | Termux Chromium |
| `SIGAA_HEADLESS=true` | Headless |
| `SIGAA_*_TIMEOUT_MS` | See §11 |
| `ACCOUNT_EMAIL_VIA_HOME_WORKER` | SMTP via worker |
| `GMAIL_SMTP_*` | Email sending |
| `CLOUDFLARE_API_TOKEN` | Tunnel secret |

### Mobile / EAS

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_BASE_URL` | API URL |
| `GOOGLE_SERVICES_JSON` | Firebase (EAS secret) |
| `ADMOB_*` | App ID and unit IDs (production) |

### Play Billing (server)

| Variable | Purpose |
|----------|---------|
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Validates purchases |
| `GOOGLE_PLAY_PACKAGE_NAME` | Store package (optional; has default) |

**Never** commit `.env*`, real `google-services.json`, or scripts that write secrets.

---

## 17. Main flows

### Sign up

1. Email, phone, CPF, course, SIGAA password + legal consent.  
2. Creates Auth user + `app_profiles`.  
3. Access granted (free mode).  
4. Initial sync enqueued (worker or device).

### Login

1. CPF + password → JWT/session.  
2. Redirect to dashboard.

### Sync

See diagram in [§3](#sync-flow).

### Ad removal

1. Web: PIX checkout → webhook → `ads_free`.  
2. Android: Play subscription → `POST /api/billing/play/verify` → `ads_free`.  
3. Clients read the entitlement and hide AdSense / AdMob.

**Decision:** a single entitlement (`ads_free`) for web and app — avoids divergent states ("I paid on Play and still see AdSense").

### External calendar (Google Calendar / Samsung)

Configured in **Profile** (app) or **My profile** (website). The student chooses the categories (classes, assignments, personal events, academic calendar) and reminder mode:

| Mode | Alarms |
|------|--------|
| Default | Class 15 min before; untimed assignment/exam on the eve at 18:00 (+ same day at 08:00 in `.ics`); timed event 1 h before |
| Deadlines only | Only assignments, exams, and student-created events |
| None | No alarms (the app already notifies) |

Two paths:

1. **`.ics` link** — `POST /api/calendar-sync/feed-token` returns the link once; in Google Calendar: *Other calendars → + → From URL*. Google updates automatically (a few hours). Samsung Calendar shows it if the Google account is synced.
2. **Direct Android** — the app creates local calendars (expo-calendar): one per course (`ACME HUB · <course>`, with the course's color) and the general `ACME HUB` calendar (academic calendar and items without a course). Applies diffs only after each SIGAA sync, on app launch (at most every 6 h), via "Update calendar now", and in a background task (`expo-background-task`, ~3 h, timing decided by Android) that runs with the app closed. Turning it off removes the calendars and the task.

Google Calendar does not support per-event colors in URL-subscribed calendars, so in `.ics` everything uses the color the student chooses for the calendar; per-course colors are only in direct Android sync.

Exported window: 30 days back and 200 days forward. Times in `America/Sao_Paulo` (−03:00).

**Decision:** the feed token is 256 random bits and only the **SHA-256 hash** is stored in the database (`calendar_sync_settings`); generating a new link revokes the previous one. The feed respects the subscription gate and returns a generic 404 for an invalid token.

### Notifications / crons

CF Workers **and/or** Termux loops:

- `POST /api/cron/notification-reminders`
- `POST /api/cron/account-emails`
- `POST /api/cron/sync-orchestrator`

Header: `Authorization: Bearer $CRON_SECRET`.

**Decision:** 30m (reminders) / 60m (emails) intervals on Termux and CF Workers — aligned after push spam on short intervals.

---

## 18. Data model

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#EF4444", "primaryTextColor": "#FFFFFF", "primaryBorderColor": "#FACC15", "lineColor": "#FACC15", "secondaryColor": "#D946EF", "tertiaryColor": "#22C55E"}}}%%
erDiagram
  APP_PROFILES ||--o{ DISCIPLINAS : owns
  APP_PROFILES ||--o{ SYNC_JOBS : triggers
  APP_PROFILES ||--o{ TASK_SUBMISSIONS : submits
  APP_PROFILES ||--o{ SUBSCRIPTIONS : ads_free
  DISCIPLINAS ||--o{ NOTAS : has
  DISCIPLINAS ||--o{ FALTAS : has
  DISCIPLINAS ||--o{ TAREFAS : has
```

| Area | Idea |
|------|------|
| Auth | Supabase Auth + `app_profiles` |
| Academic | Courses, grades, absences, assignments, classes (tenant = `user_id`) |
| Sync | `sync_jobs` (status, robot, errors) |
| Submissions | `task_submissions` |
| Billing | Subscriptions / `ads_free` |
| Push | Tokens and fingerprints |
| PPC | Curriculum for course map and completion |

RLS isolates by user; `test:t2` suite validates.

---

## 19. Security and LGPD

- Minimize PII in logs.  
- Secrets only in `.env.local` / Cloudflare Secrets / EAS.  
- Public repo: do **not** commit academic transcripts, SIGAA dumps, tokens, or real CPFs.  
- If a secret leaks: **rotate** it and clean history if needed.  
- LGPD: `/privacidade`, `/termos`; consent at sign-up (`legal/`).  
- Git history already underwent a purge before making the repo public — even so, rotate old credentials if there was exposure.

### Compliance / repo decisions

| Decision | Reason |
|----------|--------|
| **Public** repo + AGPL-3.0 | Open source; commercial product continues on domain / store |
| GitHub About with site + topics | Discovery; canonical link `acmehub.com.br` |
| No prices in README | Prices change on Play/PIX; README doesn't become an outdated catalog |
| Document AdMob/Play in legal pages | Transparency about formats (App Open, interstitial) |
| Inactive data purge (cron) | LGPD minimization + operational cleanup |

---

## 20. Troubleshooting

| Symptom | Common cause | Action |
|---------|--------------|--------|
| `worker-health` offline | Dead tunnel / old secret | Restart Termux; check public health |
| Web sync "please wait" | No ACME Server | Start Termux (or use Android) |
| Public tunnel not responding | Slow trycloudflare | Script retries; `[q]` and start again |
| Divergent `git pull` | Local history ≠ origin | `git fetch && git reset --hard origin/main` |
| Sync failed early | Cloud without 25 min polls | `npm run deploy:cf` |
| `password authentication failed` | Stale `DATABASE_URL` | Regenerate Supabase password |
| Push not arriving | Missing Firebase in EAS | `GOOGLE_SERVICES_JSON` secret |
| Error 1102 on Workers | TLS scrape at edge | Do not reintroduce scraping in Worker |
| better-sqlite3 on Termux | Wrong binary | `npm rebuild` via script |

---

## 21. Contributing

1. Branch from `main`.  
2. Do not commit `.env*`, `.data/`, APK/AAB, or dumps.  
3. Run `npm test` (and relevant suites) in `app/`.  
4. Small PR; describe impact on sync/auth/mobile/Termux.  
5. Conventional commits (`feat`, `fix`, `docs`, `chore`, `test`).  

### Pre-push checklist

- [ ] No secrets in diff  
- [ ] Timeouts/docs aligned if sync changed  
- [ ] Tests for touched area  
- [ ] Termux scripts without secret values  

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **ACME Server** | Home-worker (Termux/PC) with Playwright + tunnel |
| **Robot** | Job type (`r1`, `submit-tarefa`, …) |
| **Mirror** | Writing scrape directly to Postgres |
| **Ingest** | Device sends HTTP snapshot to the cloud |
| **Quick tunnel** | Temporary `*.trycloudflare.com` URL |
| **Free mode** | Academic features without paywall |
| **ads_free** | Entitlement that hides ads |
| **OpenNext** | Next.js → Cloudflare Workers adapter |

---

## 23. Author

Project developed and maintained by:

<div align="center">
  <a href="https://github.com/KairoHenrique">
    <img src="https://github.com/KairoHenrique.png?size=120" width="120" alt="Kairo Henrique" />
  </a>
  <br />
  <strong>Kairo Henrique Ferreira Martins</strong>
  <br />
  Computer Engineering Student — UEMG, Divinópolis Campus
  <br />
  <a href="https://github.com/KairoHenrique">github.com/KairoHenrique</a>
  ·
  <a href="mailto:kairohenrique293@gmail.com">kairohenrique293@gmail.com</a>
  ·
  <a href="mailto:acme.hubsuporte@gmail.com">acme.hubsuporte@gmail.com</a>
</div>

---

## 24. License

This repository is licensed under **[AGPL-3.0](LICENSE)**.

© Kairo Henrique Ferreira Martins — ACME HUB
