<p align="center"><a href="README.md">🇧🇷 Português</a> · <a href="README.en.md">🇺🇸 English</a> · <b>🇪🇸 Español</b></p>

<p align="center">
  <img src="app/public/logo_v2.png" alt="ACME HUB" width="180" />
</p>

<h1 align="center">ACME HUB</h1>

<p align="center">
  <strong>Planificador académico gratuito</strong> para estudiantes de la <strong>UFCIMG</strong><br />
  Web + Android · sincronización con <a href="https://sig.cefetmg.br/">SIGAA</a>
</p>

<p align="center">
  <a href="https://acmehub.com.br"><img src="https://img.shields.io/badge/sitio-acmehub.com.br-0B3D91?style=for-the-badge" alt="Sitio" /></a>
  <a href="https://play.google.com/store/apps/details?id=br.cefethub.acme"><img src="https://img.shields.io/badge/Google%20Play-descargar-34A853?style=for-the-badge&logo=googleplay&logoColor=white" alt="Google Play" /></a>
  <a href="https://github.com/KairoHenrique/CEFET-Academic-Planner/releases/tag/v1.17"><img src="https://img.shields.io/badge/versión-1.17-e9b949?style=for-the-badge" alt="Versión 1.17" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/estado-activo-success" alt="estado" />
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white" alt="Playwright" />
  <img src="https://img.shields.io/badge/licencia-AGPL--3.0-blue" alt="AGPL-3.0" />
  <a href="https://github.com/KairoHenrique"><img src="https://img.shields.io/badge/GitHub-KairoHenrique-181717?logo=github" alt="GitHub" /></a>
</p>

| | |
|---|---|
| **Sitio** | https://acmehub.com.br |
| **Google Play** | https://play.google.com/store/apps/details?id=br.cefethub.acme |
| **Versión** | `1.17` |
| **Repositorio** | [github.com/KairoHenrique/CEFET-Academic-Planner](https://github.com/KairoHenrique/CEFET-Academic-Planner) |
| **Licencia** | AGPL-3.0 |
| **Contacto / LGPD** | acme.hubsuporte@gmail.com |
| **Privacidad** | https://acmehub.com.br/privacidade |
| **Términos** | https://acmehub.com.br/termos |

---

## Índice

<table>
<tr>
<td width="50%" valign="top">

1. [Visión general](#1-visión-general)
2. [Funcionalidades](#2-funcionalidades)
3. [Arquitectura](#3-arquitectura)
4. [Decisiones de diseño (ADR)](#4-decisiones-de-diseño-adr)
5. [Estructura del repositorio](#5-estructura-del-repositorio)
6. [Mapa del código](#6-mapa-del-código)
7. [Prerrequisitos](#7-prerrequisitos)
8. [Clonar y configurar](#8-clonar-y-configurar)
9. [Desarrollo local](#9-desarrollo-local)
10. [Servidor ACME (sync SIGAA)](#10-servidor-acme-sync-sigaa)
11. [Timeouts (Termux-first)](#11-timeouts-termux-first)
12. [APIs y robots](#12-apis-y-robots)

</td>
<td width="50%" valign="top" style="border-left: 2px solid #888888; padding-left: 24px;">

13. [Despliegue](#13-despliegue)
14. [App Android](#14-app-android)
15. [Pruebas](#15-pruebas)
16. [Variables de entorno](#16-variables-de-entorno)
17. [Flujos principales](#17-flujos-principales)
18. [Modelo de datos](#18-modelo-de-datos)
19. [Seguridad y LGPD](#19-seguridad-y-lgpd)
20. [Solución de problemas](#20-solución-de-problemas)
21. [Cómo contribuir](#21-cómo-contribuir)
22. [Glosario](#22-glosario)
23. [Autor](#23-autor)
24. [Licencia](#24-licencia)

</td>
</tr>
</table>

---

## 1. Visión general

**ACME HUB** concentra la vida académica del estudiante de CEFET-MG en una interfaz moderna:

- **Web** — Next.js en Cloudflare (OpenNext)
- **Android** — Expo / React Native
- **Sync** — datos del portal [SIGAA](https://sig.cefetmg.br/) vía **Servidor ACME** (Playwright) o fallback en el dispositivo

El producto es **gratuito**: las funciones académicas no tienen muro de pago (paywall). Hay anuncios en la web (AdSense) y en Android (AdMob); la eliminación de anuncios se ofrece mediante planes (PIX en la web / Play Billing en la app).

### Stack en una frase

Next.js 16 + Cloudflare Workers · Supabase (Auth + Postgres + RLS) · Expo 54 · Playwright/Chromium en home-worker · cloudflared.

### Decisiones de producto (sesiones recientes)

| Decisión | Motivo |
|----------|--------|
| Dominio propio **acmehub.com.br** (no `*.workers.dev`) | AdSense / AdMob y la tienda exigen un sitio real; marca estable para estudiantes y portafolio |
| Forever-free + anuncios | El estudiante usa todo sin pagar; monetización ligera; la eliminación de anuncios es opcional |
| Web primero, luego móvil | Validar AdSense + `ads.txt` en el dominio; luego AdMob + Play Billing en el APK |
| Repo público (AGPL-3.0) | Transparencia del código; secretos solo en env / Cloudflare / EAS |

---

## 2. Funcionalidades

### Para el estudiante

| Área | Qué ofrece |
|------|------------|
| **Cuenta** | Registro / inicio de sesión con CPF + contraseña de SIGAA, correo electrónico, teléfono y aceptación legal (LGPD) |
| **Sync** | Portal, notas, faltas, tareas, calendario, historial académico, grupos y saldo del RU (cuando está habilitado) |
| **Dashboard** | Vista consolidada del semestre |
| **Asignaturas** | Notas, faltas, tareas, simulación de promedios |
| **Calendario** | Horario de clases + agenda / eventos |
| **Mapa del curso** | Grafo de asignaturas / PPC |
| **Integralización** | Progreso curricular |
| **Simulador** | Choques de horario y elegibilidad |
| **Tareas** | Envío de archivo + comentario a SIGAA |
| **Notificaciones** | In-app y push (Android) para plazos y sync |
| **Agenda externa** | Clases, plazos, exámenes y calendario académico en Google Calendar (enlace `.ics`) y en el calendario de Android (Samsung/Google), con categorías y recordatorios elegidos por el estudiante |

### Carreras / PPC

El mapa y la integralización usan el **PPC** de la carrera elegida en el registro (ej.: Ingeniería en Computación).  
Seeds: `app/scripts/ppc_data*.txt` → `npm run db:seed-ppc` (con `DATABASE_URL`).

### Decisiones de UX / producto

| Decisión | Motivo |
|----------|--------|
| Página pública `/inicio` | AdSense exige URL pública; el dashboard con sesión iniciada no sirve para revisión |
| Carriles laterales de anuncios (≥1400px) | Monetizar la web sin comprimir el diseño académico; sin botón de cierre en los carriles |
| «Quitar anuncios» → `/planos` | Upsell claro hacia `ads_free` (PIX web / Play en la app) |
| Simulador: «Faltan X pts» en vivo | Retroalimentación inmediata al editar notas; sin sugerencia bajo la nota máxima (menos ruido) |
| AuthGate libera rutas públicas sin «Preparando sesión» | Evitar pantalla de carga en `/inicio`, páginas legales y descarga |

---

## 3. Arquitectura

### Visión general del sistema

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "16px", "lineColor": "#FACC15", "primaryTextColor": "#FFFFFF"}, "flowchart": {"curve": "basis", "padding": 18, "nodeSpacing": 48, "rankSpacing": 56}}}%%
flowchart LR
  WEB[Web]
  MOB[Android]
  CF[Cloudflare]
  SB[(Supabase)]
  ACME[Servidor ACME]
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

Flujo preferido: clientes → Cloudflare → Servidor ACME → SIGAA, con espejo (mirror) en Supabase. Si el worker está fuera de línea, Android hace fallback y envía el ingest.

### Roles

| Pieza | Función | Dónde |
|-------|---------|-------|
| **Cloud (Workers)** | API, auth, UI web, cola de sync, crons, push | `app/` → OpenNext |
| **Supabase** | Cuentas, datos académicos multi-tenant, RLS | `supabase/migrations/` |
| **Servidor ACME** | Login real en SIGAA, scrape, mirror, correo SMTP | `app/worker/` + scripts Termux/PC |
| **Mobile** | Misma API; sync en el dispositivo si el worker está offline | `mobile/` |

### ¿Por qué esta división?

Cloudflare **no** ejecuta el Chromium de SIGAA de forma fiable (límites de TLS/edge; el scrape TLS en el Worker generó **Error 1102** y fue abandonado).  
El scrape pesado queda en el **Servidor ACME**. La nube **despacha** jobs y **persiste** el resultado en Postgres.

### Decisiones de arquitectura (ya cerradas)

| Decisión | Motivo / consecuencia |
|----------|------------------------|
| OpenNext en Workers + `workers_dev` activado | Despliegue edge económico; dominio propio `acmehub.com.br` / `www` sin perder la URL de pruebas |
| Servidor ACME preferido en **Termux 24/7** | Paridad con la bandeja de Windows; Chromium en la tableta; una única `SIGAA_WORKER_URL` |
| Sync híbrido (worker → dispositivo) | Web sin Chromium en el edge; Android cubre cuando cae el túnel |
| Jobs async (`202` + poll ~25 min) | Un scrape largo no excede el timeout HTTP del borde |
| Postgres en la nube; SQLite solo local | La guarda `o2` impide usar SQLite como fuente de verdad en Workers |
| `ads.txt` + `app-ads.txt` en la raíz del dominio | Exigencia de AdSense/AdMob; cabeceras `text/plain`; el rastreo puede tardar (estado «Preparando») |
| Entitlement único `ads_free` | Misma regla en web (AdSense) y móvil (AdMob) tras pago por PIX o Play |

### Flujo de sincronización

```mermaid
%%{init: {"theme": "base", "themeVariables": {"actorBkg": "#EF4444", "actorTextColor": "#FFFFFF", "actorBorder": "#FACC15", "actorLineColor": "#FACC15", "signalColor": "#FACC15", "signalTextColor": "#FACC15", "labelBoxBkgColor": "#D946EF", "labelBoxBorderColor": "#FACC15", "labelTextColor": "#FFFFFF", "loopTextColor": "#FACC15", "activationBkgColor": "#FB923C", "activationBorderColor": "#FACC15", "sequenceNumberColor": "#111827", "noteBkgColor": "#EAB308", "noteTextColor": "#111827", "noteBorderColor": "#FACC15"}}}%%
sequenceDiagram
  autonumber
  actor Estudiante
  participant App as Cliente
  participant API as Cloudflare
  participant Worker as Servidor ACME
  participant SIGAA
  participant DB as Postgres

  Estudiante->>App: Solicitar sync
  App->>API: Encola job
  API->>Worker: Health check

  alt Worker en línea
    API->>Worker: POST /jobs
    Worker->>SIGAA: Login y scrape
    Worker->>DB: Mirror
    App->>API: Poll de estado
    API-->>App: completed
  else Worker fuera de línea
    App->>SIGAA: Fallback en dispositivo
    App->>API: ingest
    API->>DB: Persiste
  end

  App-->>Estudiante: UI actualizada
```

### Envío de tarea a SIGAA

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#FACC15"}, "flowchart": {"curve": "basis", "nodeSpacing": 36, "rankSpacing": 44}}}%%
flowchart LR
  A[Carga] --> B[Cola]
  B --> C[Cloud]
  C --> D[Worker]
  D --> E[SIGAA]
  E --> F{Estado}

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

### Capas de despliegue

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

## 4. Decisiones de diseño (ADR)

Cada ítem tiene un espejo breve en el código (comentarios de cabecera).  
Las decisiones siguientes están **cerradas en producto** (no son TODOs): forever-free, sync híbrido, Termux-first, dominio propio y `ads_free` unificado.

### D1 — Forever-free

| | |
|---|---|
| **Dónde** | `app/src/lib/billing/free-mode.ts`, `resolve-ads-free.ts` |
| **Flags** | `APP_IS_FREE = true`, `BILLING_ENFORCED = false`, `ADS_REMOVAL_CHECKOUT_ENABLED = true` |
| **Efecto** | Funciones académicas siempre desbloqueadas; checkout (PIX / Play) solo para eliminar anuncios (`ads_free`) |
| **Por qué** | Producto forever-free; código bajo AGPL-3.0 |
| **Operacional** | Los planes de prueba activos fueron revocados en masa (cron / script) al pasar al modelo `ads_free` |

### D2 — Sync híbrido (worker preferido → dispositivo)

1. Cloud intenta `SIGAA_WORKER_URL` (túnel del Servidor ACME).
2. Si está offline → **Android** hace HTTP a SIGAA y envía un snapshot (`POST /api/sync/ingest`).
3. Web sin worker: mensaje de esperar / usar la app (sin scrape en el edge).

Archivos: `app/src/lib/sync-queue/`, `device-sync/`.

### D3 — Credenciales de SIGAA cifradas

- Contraseña cifrada (AES-GCM) con `CREDENTIALS_ENCRYPTION_KEY` (misma clave cloud ↔ worker).
- Preferir `passwordEnc` en el payload del job.
- **Nunca** registrar PII (CPF, contraseña, correo electrónico) en texto plano.

### D4 — Playwright en el home-worker (no en el edge)

SIGAA es un portal heredado (sesión, JS, formularios). Playwright + Chromium en Termux (`pkg`) o Chrome en PC es la ruta estable.

### D5 — Un único Servidor ACME activo

PC **o** Termux — nunca ambos. Los dos actualizan `SIGAA_WORKER_URL`; dos túneles = sync roto.

### D6 — Timeouts Termux-first (~22–25 min)

Chromium en ARM es más lento. Valores por defecto alineados para no declarar fallo mientras el scrape sigue corriendo. Ver [§11](#11-timeouts-termux-first).

### D7 — Postgres en la nube; SQLite solo local/dev

- Producción: `PLANNER_DATABASE=postgres` + `PLANNER_CLOUD=true`.
- La guarda `o2-cloud-sqlite-guard` impide usar SQLite como fuente de verdad en Workers.
- Mirror: `SYNC_MIRROR_POSTGRES=true` en el worker.

### D8 — Jobs asíncronos

`POST /jobs` con `execution: "async"` responde **202**; estado en `sync_jobs` / `task_submissions`. Evita timeout HTTP en el borde.

### D9 — Correo electrónico vía home-worker

`ACCOUNT_EMAIL_VIA_HOME_WORKER=true` + Gmail SMTP en el worker (`POST /email/send`).

### D10 — Monetización web + móvil

| Capa | Decisión |
|------|----------|
| Web | AdSense en `layout` + carriles (`WebAdsChrome`); espacios laterales; CMP/consentimiento según política de Google |
| Archivos | `ads.txt` (web) y `app-ads.txt` (app) en la raíz de `acmehub.com.br` |
| Móvil | AdMob: **App Open** (1×/sesión) + **Interstitial** post-sync (cooldown ~30 min) |
| Gate | `shouldShowAds()` / `useAdsFreeClient` → se oculta si `ads_free` está activo |
| Play | SKUs de suscripción alineados al catálogo; verificación en `POST /api/billing/play/verify` |
| Console | El sitio del desarrollador en Play debe ser `https://acmehub.com.br` para el rastreo de `app-ads.txt` |

---

## 5. Estructura del repositorio

```
CEFET-Academic-Planner/          (producto: ACME HUB)
├── README.md
├── LICENSE                      ← AGPL-3.0
├── app/                         ← Next.js + API + scraper + home-worker + crons
│   ├── src/app/                 ← App Router + /api/*
│   ├── src/components/          ← UI web (+ ads)
│   ├── src/lib/                 ← dominio (ver §6)
│   ├── public/                  ← estáticos, ads.txt, app-ads.txt, logo
│   ├── scripts/                 ← migrate, deploy, Termux, bandeja
│   ├── worker/                  ← HTTP Playwright (:8787)
│   ├── workers/                 ← cron Workers Cloudflare
│   ├── tests/                   ← tsx --test
│   ├── wrangler.jsonc
│   └── .env.example
├── mobile/                      ← Expo Android
│   ├── app.json / app.config.js / eas.json
│   ├── src/ads/                 ← AdMob + gate ads_free
│   └── .env.example
├── packages/api-contracts/      ← tipos compartidos web ↔ móvil
└── supabase/migrations/         ← SQL versionado
```

### Scripts Termux / PC

| Script | Función | ¿Seguro en repo público? |
|--------|---------|--------------------------|
| `termux-servidor-acme.sh` | Worker + túnel + secret + crons | Sí (sin secretos) |
| `termux-form-env.sh` | Overrides de Chromium/timeouts | Sí |
| `termux-export-env-from-pc.mjs` | Genera `.env.termux.local` a partir del PC | Sí (el **archivo generado** no) |
| `home-server-tray.ps1` | Bandeja de Windows | Sí |
| `start-home-worker.mjs` / `start-temp-worker.mjs` | Worker (+ túnel) | Sí |

**Decisión:** scripts Termux en el repo **sin** secretos codificados — la tableta importa el `.env` generado en el PC (`termux:export-env`). El auto-git se desactivó intencionadamente.

---

## 6. Mapa del código

### `app/src/lib`

| Carpeta | Responsabilidad |
|---------|-----------------|
| `auth/` | Sesión, CPF, post-login |
| `billing/` | Free mode, `ads_free`, PIX, Play verify |
| `ads/` | Config AdSense web |
| `crypto/` | AES-GCM credenciales SIGAA |
| `db/` | Postgres / SQLite / bootstrap |
| `scraper/` | Playwright SIGAA |
| `worker/` | Config, tipos de job, runners |
| `sync-queue/` | Cola, despacho, poll, fallback en dispositivo |
| `sync/`, `sync-mirror/`, `sync-ingest/`, `sync-orchestrator/` | Pipeline de sync |
| `task-submissions/` | Envío de tarea + poll |
| `push/`, `notifications/`, `email/` | Push, recordatorios, SMTP |
| `device-sync/` | Sync HTTP en el dispositivo |
| `legal/` | Consentimiento / páginas legales |
| `calendar/` | Expansión de eventos / sesiones |
| `retention/` | Purga de datos inactivos |

Puntos de decisión en el código: `billing/free-mode.ts`, `scraper/constants.ts`, `worker/config.ts`, `worker/server.ts`, `sync-queue/poll-sync-job-client.ts`, `scripts/termux-servidor-acme.sh`.

### `mobile/src`

| Carpeta | Responsabilidad |
|---------|-----------------|
| `screens/` | Pantallas (dashboard, planes, asignaturas, …) |
| `sync/` | Sync lite / grupos |
| `navigation/` | Shell + drawer |
| `api/` | Cliente HTTP tipado |

---

## 7. Prerrequisitos

- **Node.js** 20+ y **npm**
- Cuenta de **Supabase** (`DATABASE_URL` del *Session pooler*)
- Cuenta de **Cloudflare** (Workers)
- **Chromium** en Termux (`pkg`) **o** Chrome/Playwright en PC
- Cuenta de **Expo / EAS** para el build de la tienda
- `cloudflared` en Termux/PC

---

## 8. Clonar y configurar

```bash
git clone https://github.com/KairoHenrique/CEFET-Academic-Planner.git
cd CEFET-Academic-Planner
```

### Web / API

```bash
cd app
npm install
npx playwright install chromium   # opcional en PC; Termux usa Chromium de pkg
cp .env.example .env.local
# Completa .env.local — NUNCA hacer commit
```

### Móvil

```bash
cd mobile
npm install
cp .env.example .env
# EXPO_PUBLIC_API_BASE_URL=https://acmehub.com.br
# Firebase: secreto EAS GOOGLE_SERVICES_JSON (producción)
```

---

## 9. Desarrollo local

### Sitio web

```bash
cd app
npm run dev
# http://localhost:3000
```

Con `PLANNER_DATABASE=sqlite` y `SIGAA_SCRAPER_MOCK=true` se puede explorar la UI sin un SIGAA real.

### Móvil (Expo)

```bash
cd mobile
npx expo start
```

> AdMob y Play Billing exigen build nativo (EAS). Expo Go no carga el SDK de anuncios.

---

## 10. Servidor ACME (sync SIGAA)

Proceso al que llama la nube para hacer scraping de SIGAA. **Preferencia: Termux 24/7.**

### Decisiones operativas

| Decisión | Motivo |
|----------|--------|
| Termux como ruta principal | Permanece encendido 24/7; Chromium de `pkg`; menor dependencia de tener el PC encendido |
| Sin auto-`git pull` periódico | Evita sorpresas en producción; actualización solo con `[r]` bajo demanda |
| Crons locales alineados con CF (30m / 60m) | Antes enviaba spam de push/correo cada 5 min |
| Un solo túnel | Dos `SIGAA_WORKER_URL` = sync roto / 1016 |
| Health local **y** público antes del secret | No publica un túnel muerto en Cloudflare |

### Termux (recomendado)

```bash
pkg install -y git nodejs python make clang curl cloudflared chromium

cd ~
git clone https://github.com/KairoHenrique/CEFET-Academic-Planner.git
cd CEFET-Academic-Planner

# Traer .env del PC (una vez):
# En PC: cd app && npm run termux:export-env
# Copia app/.env.termux.local → tableta en app/.env.local

cd app
bash scripts/termux-form-env.sh
bash scripts/termux-servidor-acme.sh
```

El script:

1. Mata procesos antiguos de worker/cloudflared  
2. Aplica `termux-form-env`  
3. `npm install` + rebuild de `better-sqlite3` si es necesario  
4. Inicia `worker:home` en `:8787`  
5. Inicia `cloudflared`  
6. Espera health local y público → `wrangler secret put SIGAA_WORKER_URL`  
7. Bucles de cron locales (reminders 30m, account-emails 60m, orchestrator 15m)  
8. Monitorea la rotación del quick tunnel  

| Tecla | Acción |
|-------|--------|
| `[r]` | `git fetch` + `reset --hard origin/main` y reinicia |
| `[c]` | CPU/RAM + health local |
| `[q]` | Detiene worker/túnel/crons |

**No** hay actualización automática periódica de git (igual que «abrir y dejar ejecutando» en PC).

```bash
cd ~/CEFET-Academic-Planner
git fetch origin
git reset --hard origin/main
```

### Windows (PC / bandeja) — `ServidorACME.exe`

```bash
powershell -ExecutionPolicy Bypass -File app\scripts\build-tray-exe.ps1   # genera ServidorACME.exe en la raíz
```

| Comportamiento | Por qué |
|----------------|---------|
| Inicia worker + túnel **al abrir** (sin hacer clic en «Executar») | El PC reiniciado vuelve a estar en línea solo |
| Se registra en **Iniciar con Windows** (HKCU `Run`, sin admin) | Desactivable en el menú; la elección persiste en `.data/autostart-disabled` |
| Espera red/DNS, valida `/health` local **y** público antes de `wrangler secret put` | Evita publicar una URL muerta (530/1016) justo después del arranque |
| Watchdog 15 s con backoff (10 s → 5 min) reinicia worker/túnel si caen | Una caída aislada no tumba el sync hasta que alguien lo note |
| Tras el 1.er secret OK: **sync general** (`POST /api/cron/sync-orchestrator?force=1`, Bearer `CRON_SECRET` de `.env.local`) | Calendario, grupos y estudiantes activos se actualizan tras cada reinicio |
| **Impedir suspensión (las pantallas pueden apagarse)** — activado por defecto mientras el servidor corre | `SetThreadExecutionState(ES_SYSTEM_REQUIRED)`: monitores se apagan, el PC no entra en suspensión por inactividad; desactivable en el menú (`.data/keep-awake-disabled`) |
| Al iniciar (arranque/abrir la bandeja): el teclado Womier vuelve al perfil 1 («Config padrao») tras ~20 s | El controlador puede arrancar después de la bandeja; un PC apagado en medio del Modo dormir no deja el teclado atrapado en el perfil de dormir |
| Botón **Modo dormir** (con confirmación) o atajo global **Ctrl+Shift+F12** (sin confirmación; `RegisterHotKey`, espera a soltar las teclas) | Cambia el teclado Womier-SK80 al perfil 2 («config dormir») y vuelve al perfil 1 después — clic real en la pestaña *Key light customization* del controlador (su UI ignora clics en segundo plano; el controlador debe estar abierto). Apaga los monitores y deja el PC silencioso: CPU máx. 50% en el plan de energía (+ enfriamiento pasivo si está expuesto) para que el Smart Fan de la BIOS baje los ventiladores. Ratón/teclado reactivan y restauran los valores (guardados en `.data/quiet-mode.state`, restaurados también al abrir/cerrar la bandeja) |
| Al **despertar de la suspensión/hibernación**: túnel nuevo, worker verificado, secret y sync general de nuevo | El quick tunnel vuelve «medio muerto» o con otro hostname tras el sleep |
| Instancia única (mutex) | Autostart + apertura manual no levantan dos túneles |

Logs: `app/.data/home-server-tray.log` y `app/.data/home-worker.log` (rotación automática).

Manual (sin bandeja): `npm run worker:home` + `npm run worker:tunnel`.

### Health

- Local: `GET http://127.0.0.1:8787/health`  
- Público: `GET https://acmehub.com.br/api/sync/worker-health`

---

## 11. Timeouts (Termux-first)

Valores por defecto en el código (sobreescribibles vía env), alineados a una tableta lenta + UI que no se rinde pronto.

| Capa | Por defecto | Dónde |
|------|-------------|-------|
| Login Playwright | **150 s** | `SIGAA_LOGIN_TIMEOUT_MS` |
| Navegación | **120 s** | `SIGAA_NAVIGATION_TIMEOUT_MS` |
| Fetch TLS SIGAA | **45 s** | `sigaa-tls-fetch.ts` |
| Envío de tarea (piso nav) | **≥ 90 s** | `submit-portal-tarefa.ts` |
| Job completo (worker) | **22 min** | `SIGAA_WORKER_JOB_TIMEOUT_MS` |
| Cierre controlado (shutdown) | **25 min** | `SIGAA_WORKER_SHUTDOWN_MS` |
| Job `running` huérfano (reclaim) | **25 min** | `reclaim-stale-sync-jobs.ts` |
| Job `queued` sin reclamar | **20 min** | `reclaim-stale-sync-jobs.ts` |
| Poll de sync (cliente web/móvil) | **25 min** | `poll-sync-job-client.ts`, `manual-lite-sync.ts` |
| Espera de sync (servidor) | **25 min** | `wait-for-sync-job.ts` |
| Poll de envío de tarea | **≈ 15 min** | `poll-submission-status.ts` |
| Sonda health worker | **8 s** | `probe-sigaa-worker-health.ts` |

> Tras cambiar polls en la app: **`npm run deploy:cf`**. El worker Termux/PC toma los valores por defecto al reiniciar.

**Decisión:** valores por defecto «Termux-first» porque Chromium en ARM es lento — fallar pronto generaba falsos negativos de sync mientras el scrape aún corría. Orden obligatorio: **job (22) < reclaim running (25) ≤ polls (25)** — antes el reclaim (10 min) mataba jobs vivos que el worker aún podía terminar hasta los 15 min.

---

## 12. APIs y robots

### Home-worker (`:8787`)

| Método | Ruta | Auth | Función |
|--------|------|------|---------|
| `GET` | `/health` | — | Liveness |
| `GET` | `/status` | — | busy / acceptingJobs |
| `POST` | `/jobs` | Bearer | Dispara robot (sync o async 202) |
| `POST` | `/email/send` | Bearer | SMTP Gmail |

Robots: `r1` (sync principal), `turmas`, `calendario`, `turmas-selecionadas`, `submit-tarefa`, `ru`.

### Cloud (muestra)

| Ruta | Función |
|------|---------|
| `POST /api/sync/queue` | Encola sync |
| `GET /api/sync/worker-health` | Sondea el túnel |
| `POST /api/sync/ingest` | Snapshot del dispositivo |
| `POST /api/billing/play/verify` | Valida compra Play → `ads_free` |
| `GET/PATCH /api/calendar-sync/settings` | Categorías y modo de recordatorio de la agenda externa |
| `POST/DELETE /api/calendar-sync/feed-token` | Genera (revocando el anterior) / revoca el enlace `.ics` |
| `GET /api/calendar-sync/items` | Elementos filtrados para que la app los grabe en la agenda de Android |
| `GET /api/calendar-feed/:token` | Feed `.ics` público (token en la URL; límite de tasa por token e IP) |
| `POST /api/cron/*` | Crons (`CRON_SECRET`) |

---

## 13. Despliegue

```bash
cd app
npm run build:cf      # OpenNext
npm run deploy:cf     # Worker de producción
npm run deploy:crons  # ping, correos, orchestrator, reminders, …
npm run db:migrate    # supabase/migrations
```

Producción típicamente exige:

- `PLANNER_CLOUD=true`, `PLANNER_DATABASE=postgres`
- `DATABASE_URL`, claves Supabase, `CRON_SECRET`
- `CREDENTIALS_ENCRYPTION_KEY`, `WORKER_SHARED_SECRET` (**iguales** en Termux)
- `SIGAA_WORKER_URL` actualizado por el script del túnel
- `PLANNER_APP_URL=https://acmehub.com.br`

Crons en `app/workers/`: `cron-ping`, `cron-account-emails`, `cron-notification-reminders`, `cron-sync-orchestrator`, `cron-app-update-notify`, `cron-ru-saldo`, `cron-purge-inactive-academic`.

### Decisiones de despliegue

| Decisión | Motivo |
|----------|--------|
| Dominio propio en Worker + DNS Cloudflare | Sitio canónico para estudiantes, AdSense y Play |
| Mantener `workers_dev` | No perder URL de smoke tras activar el dominio |
| Publicar `ads.txt` / `app-ads.txt` / `robots.txt` en el despliegue | Rastreo de Google; `Content-Type: text/plain; charset=utf-8` |
| Secreto `PLANNER_APP_URL` | Los enlaces de correo y crons apuntan al dominio real |
| Cron de purga + revoke-all | Retención LGPD y limpieza de suscripciones en el cambio a `ads_free` |

---

## 14. App Android

| Campo | Valor |
|-------|-------|
| Nombre | ACME HUB |
| Versión | `1.17` |
| Tienda | [Google Play](https://play.google.com/store/apps/details?id=br.cefethub.acme) |

```powershell
cd mobile
npx eas-cli@latest build --platform android --profile production --non-interactive
```

| Perfil | Artefacto |
|--------|-----------|
| **production** | AAB (tienda) |
| **preview** | APK interno |
| **development** | APK debug / dev client |

`app.config.js` inyecta `GOOGLE_SERVICES_JSON` vía env EAS. No versionar `google-services.json` real.

Bump: incrementar `version` (+ `versionCode` en `app.json`) → commit → EAS → Play Console.

### Decisiones móvil / tienda

| Decisión | Motivo |
|----------|--------|
| Sin anuncios | Experiencia limpia en la web y en la app Android |
| Play Billing | Soporte opcional nativo en Android |
| Suscripciones probables en **prueba interna** | No hace falta esperar aprobación de producción para crear SKUs y validar |

---

## 15. Pruebas

Ejecutor de pruebas de Node vía `tsx` en `app/tests/`.

```bash
cd app
npm test                 # suite rápida (mock SIGAA)
npm run test:o1          # health
npm run test:o2          # guarda SQLite en la nube
npm run test:worker      # worker
npm run test:sync-queue  # cola
npm run test:f31         # auth / free mode
npm run test:t2          # RLS (necesita .env.local)
npm run test:scraper:live  # SIGAA real — cuidado
```

Smokes: `npm run smoke:cloud-sync` · `smoke:cron` · `smoke:t2`

| Tipo | Qué valida |
|------|------------|
| Parsers / dominio | HTML/SIGAA → modelos |
| Calendario / recordatorios | Plazos y sesiones |
| Worker / cola | Despacho y sync híbrido |
| Postgres / RLS | Esquema y aislamiento |
| Auth / free | Post-login y consentimiento |
| Ops | Health y guarda en la nube |
| Push | Dedup / historial |

**No** hacer commit de volcados HTML/PDF (`.data/`, `scrape-debug/`).

---

## 16. Variables de entorno

Plantilla: `app/.env.example` → `app/.env.local`.

### Obligatorias en producción

| Variable | Para qué |
|----------|----------|
| `CREDENTIALS_ENCRYPTION_KEY` | Cifrar contraseña SIGAA (≥ 16) |
| `WORKER_SHARED_SECRET` | Bearer cloud ↔ worker (≥ 16) |
| `DATABASE_URL` | Postgres (Session pooler) |
| `NEXT_PUBLIC_SUPABASE_URL` | Cliente / auth |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Cliente |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor |
| `CRON_SECRET` | Protege `/api/cron/*` |
| `SIGAA_WORKER_URL` | Túnel del Servidor ACME |
| `PLANNER_CLOUD=true` | Modo Workers |
| `PLANNER_DATABASE=postgres` | Backend de datos |

### Worker / Termux

| Variable | Para qué |
|----------|----------|
| `SYNC_MIRROR_POSTGRES=true` | Mirror en Postgres |
| `SIGAA_BROWSER_EXECUTABLE_PATH` | Chromium Termux |
| `SIGAA_HEADLESS=true` | Sin UI |
| `SIGAA_*_TIMEOUT_MS` | Ver §11 |
| `ACCOUNT_EMAIL_VIA_HOME_WORKER` | SMTP vía worker |
| `GMAIL_SMTP_*` | Envío de correo |
| `CLOUDFLARE_API_TOKEN` | Secreto del túnel |

### Móvil / EAS

| Variable | Para qué |
|----------|----------|
| `EXPO_PUBLIC_API_BASE_URL` | URL de la API |
| `GOOGLE_SERVICES_JSON` | Firebase (secreto EAS) |
| `ADMOB_*` | App ID y unit IDs (producción) |

### Play Billing (servidor)

| Variable | Para qué |
|----------|----------|
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Valida compras |
| `GOOGLE_PLAY_PACKAGE_NAME` | Paquete de la tienda (opcional; hay valor por defecto) |

**Nunca** hacer commit de `.env*`, `google-services.json` real o scripts que escriben secretos.

---

## 17. Flujos principales

### Registro

1. Correo electrónico, teléfono, CPF, carrera, contraseña SIGAA + aceptación legal.  
2. Crea usuario Auth + `app_profiles`.  
3. Acceso liberado (modo free).  
4. Sync inicial encolado (worker o dispositivo).

### Login

1. CPF + contraseña → JWT/sesión.  
2. Redirección al dashboard.

### Sync

Ver diagrama en [§3](#flujo-de-sincronización).

### Eliminación de anuncios

1. Web: checkout PIX → webhook → `ads_free`.  
2. Android: suscripción Play → `POST /api/billing/play/verify` → `ads_free`.  
3. Los clientes leen el entitlement y ocultan AdSense / AdMob.

**Decisión:** un único entitlement (`ads_free`) para web y app — evita estados divergentes («pagué en Play y sigo viendo AdSense»).

### Agenda externa (Google Calendar / Samsung)

Configuración en **Perfil** (app) o **Mi perfil** (sitio web). El estudiante elige las categorías (clases, tareas, sus eventos, calendario académico) y el modo de recordatorio:

| Modo | Alarmas |
|------|---------|
| Estándar | Clase 15 min antes; plazo/examen sin hora la víspera a las 18:00 (+ el mismo día a las 8:00 en el `.ics`); evento con hora 1 h antes |
| Solo plazos | Solo tareas, exámenes y eventos creados por el estudiante |
| Ninguno | Sin alarmas (la app ya notifica) |

Dos caminos:

1. **Enlace `.ics`** — `POST /api/calendar-sync/feed-token` devuelve el enlace una única vez; en Google Calendar: *Otros calendarios → + → Desde URL*. Google se actualiza solo (algunas horas). Samsung Calendar lo muestra si la cuenta de Google está sincronizada.
2. **Android directo** — la app crea calendarios locales (expo-calendar): uno por asignatura (`ACME HUB · <asignatura>`, con el color de la asignatura) y el general `ACME HUB` (calendario académico y elementos sin asignatura). Aplica solo las diferencias después de cada sync de SIGAA, al abrir la app (como máx. cada 6 h), en «Actualizar agenda ahora» y en una tarea en segundo plano (`expo-background-task`, ~3 h, horario decidido por Android) que corre con la app cerrada. Desactivarlo elimina los calendarios y la tarea.

Google Calendar no acepta color por evento en calendarios suscritos por enlace, así que en el `.ics` todo queda en el color que el estudiante elija para el calendario; el color por asignatura es solo en Android directo.

Ventana exportada: 30 días hacia atrás y 200 hacia adelante. Horarios en `America/Sao_Paulo` (−03:00).

**Decisión:** el token del feed es de 256 bits aleatorios y solo el **hash SHA-256** queda en la base de datos (`calendar_sync_settings`); generar un nuevo enlace revoca el anterior. El feed respeta el gate de suscripción y responde 404 genérico para token inválido.

### Notificaciones / crons

Workers CF **y/o** bucles de Termux:

- `POST /api/cron/notification-reminders`
- `POST /api/cron/account-emails`
- `POST /api/cron/sync-orchestrator`

Cabecera: `Authorization: Bearer $CRON_SECRET`.

**Decisión:** intervalos de 30m (reminders) / 60m (correos) en Termux y en los Workers CF — alineados tras spam de push en intervalos cortos.

---

## 18. Modelo de datos

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#EF4444", "primaryTextColor": "#FFFFFF", "primaryBorderColor": "#FACC15", "lineColor": "#FACC15", "secondaryColor": "#D946EF", "tertiaryColor": "#22C55E"}}}%%
erDiagram
  APP_PROFILES ||--o{ DISCIPLINAS : posee
  APP_PROFILES ||--o{ SYNC_JOBS : dispara
  APP_PROFILES ||--o{ TASK_SUBMISSIONS : envia
  APP_PROFILES ||--o{ SUBSCRIPTIONS : ads_free
  DISCIPLINAS ||--o{ NOTAS : tiene
  DISCIPLINAS ||--o{ FALTAS : tiene
  DISCIPLINAS ||--o{ TAREFAS : tiene
```

| Área | Idea |
|------|------|
| Auth | Supabase Auth + `app_profiles` |
| Académico | Asignaturas, notas, faltas, tareas, grupos (tenant = `user_id`) |
| Sync | `sync_jobs` (estado, robot, errores) |
| Envíos | `task_submissions` |
| Facturación | Suscripciones / `ads_free` |
| Push | Tokens y huellas digitales (fingerprints) |
| PPC | Currículo para mapa e integralización |

RLS aísla por usuario; la suite `test:t2` valida.

---

## 19. Seguridad y LGPD

- Minimiza PII en logs.  
- Secretos solo en `.env.local` / Cloudflare Secrets / EAS.  
- Repo público: **no** versionar historiales académicos, volcados de SIGAA, tokens ni CPF reales.  
- Si se filtra un secreto: **rótalo** y limpia el historial si hace falta.  
- LGPD: `/privacidade`, `/termos`; consentimiento en el registro (`legal/`).  
- El historial de Git ya pasó por un purge antes de hacer público el repo — aun así, rota credenciales antiguas si hubo exposición.

### Decisiones de cumplimiento / repo

| Decisión | Motivo |
|----------|--------|
| Repo **público** + AGPL-3.0 | Código abierto; el producto comercial continúa en el dominio / tienda |
| About de GitHub con sitio + topics | Descubrimiento; enlace canónico `acmehub.com.br` |
| Sin precios en el README | El precio cambia en Play/PIX; el README no se vuelve un catálogo desactualizado |
| Documentar AdMob/Play en los legales | Transparencia sobre formatos (App Open, interstitial) |
| Purga de datos inactivos (cron) | Minimización LGPD + limpieza operativa |

---

## 20. Solución de problemas

| Síntoma | Causa común | Acción |
|---------|-------------|--------|
| `worker-health` offline | Túnel muerto / secreto antiguo | Reiniciar Termux; comprobar health público |
| Sync web «espere» | Sin Servidor ACME | Iniciar Termux (o usar Android) |
| Túnel público no responde | trycloudflare lento | El script reintenta; `[q]` y volver a iniciar |
| `git pull` divergente | Historial local ≠ origin | `git fetch && git reset --hard origin/main` |
| Sync falló pronto | Cloud sin polls de 25 min | `npm run deploy:cf` |
| `password authentication failed` | `DATABASE_URL` antigua | Regenerar contraseña de Supabase |
| Push no llega | Falta Firebase en EAS | Secreto `GOOGLE_SERVICES_JSON` |
| Error 1102 en Workers | Scrape TLS en el edge | No reintroducir scrape en el Worker |
| better-sqlite3 en Termux | Binario incorrecto | `npm rebuild` vía script |

---

## 21. Cómo contribuir

1. Rama a partir de `main`.  
2. No hacer commit de `.env*`, `.data/`, APK/AAB ni volcados.  
3. Ejecutar `npm test` (y suites relevantes) en `app/`.  
4. PR pequeño; describir impacto en sync/auth/mobile/Termux.  
5. Commits convencionales (`feat`, `fix`, `docs`, `chore`, `test`).  

### Lista de verificación antes del push

- [ ] Sin secretos en el diff  
- [ ] Timeouts/docs alineados si cambió el sync  
- [ ] Pruebas del área tocada  
- [ ] Scripts de Termux sin valores secretos  

---

## 22. Glosario

| Término | Significado |
|---------|-------------|
| **Servidor ACME** | Home-worker (Termux/PC) con Playwright + túnel |
| **Robot** | Tipo de job (`r1`, `submit-tarefa`, …) |
| **Mirror** | Guardar el scrape directamente en Postgres |
| **Ingest** | El dispositivo envía un snapshot HTTP a la nube |
| **Quick tunnel** | URL temporal `*.trycloudflare.com` |
| **Free mode** | Funciones académicas sin paywall |
| **ads_free** | Entitlement que oculta anuncios |
| **OpenNext** | Adaptador Next.js → Cloudflare Workers |

---

## 23. Autor

Proyecto desarrollado y mantenido por:

<div align="center">
  <a href="https://github.com/KairoHenrique">
    <img src="https://github.com/KairoHenrique.png?size=120" width="120" alt="Kairo Henrique" />
  </a>
  <br />
  <strong>Kairo Henrique Ferreira Martins</strong>
  <br />
  Estudiante de Ingeniería en Computación — UEMG, Unidad Divinópolis
  <br />
  <a href="https://github.com/KairoHenrique">github.com/KairoHenrique</a>
  ·
  <a href="mailto:kairohenrique293@gmail.com">kairohenrique293@gmail.com</a>
  ·
  <a href="mailto:acme.hubsuporte@gmail.com">acme.hubsuporte@gmail.com</a>
</div>

---

## 24. Licencia

Este repositorio está bajo la licencia **[AGPL-3.0](LICENSE)**.

© Kairo Henrique Ferreira Martins — ACME HUB
