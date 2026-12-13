# Deepinder Singh — Executive Portfolio & Admin Studio

A dual-theme personal portfolio, Zanqir venture showcase, and hardened SaaS Admin Studio built with **Next.js 14 (App Router, TypeScript, Tailwind CSS)** and a dedicated **Rust (Axum)** security gateway backend.

---

## Architecture Overview

- **Design System (Stitch Dual-Theme):**
  - **Light Mode (*Architectural Daylight*):** Warm alabaster canvas, pure elevated surfaces, hairline slate borders, and WCAG AA ocean-blue / violet accents.
  - **Dark Mode (*Aetheric Precision*):** Deep obsidian canvas, layered slate surfaces, electric cyan-teal / royal violet accents, and flicker-free pre-hydration theme persistence (`ds-theme` in `localStorage` with `prefers-color-scheme` fallback).
  - Self-hosted typography via `next/font/google`: `Plus Jakarta Sans`, `Inter`, and `JetBrains Mono`.
- **Zero Client-Side Supabase Exposure:**
  - The browser never imports `@supabase/supabase-js` or holds Supabase tokens in `localStorage` / JS-readable cookies.
  - Next.js `rewrites()` proxies `/api/v1/:path*` to the internal Rust Axum API (`API_INTERNAL_URL`, default `http://127.0.0.1:8080`), keeping auth and CSRF cookies strictly first-party same-origin.
- **Hardened Rust Axum Backend (`backend/`):**
  - Live `HttpOnly` session cookies (`ds_access_token`, `ds_refresh_token`) verified against Supabase Auth plus a fail-closed `ADMIN_ALLOWED_EMAILS` allowlist.
  - Double-submit constant-time CSRF (`ds_csrf_token` + `X-CSRF-Token`) and `Origin`/`Referer` enforcement on all mutating admin/auth endpoints.
  - Magic-byte verified image uploads (`POST /api/v1/admin/upload`: PNG, JPEG, WebP, GIF <= 5 MB; SVG/HTML/script blocked; random UUID paths).
  - Proxy-aware sliding-window per-IP rate limiting (`TRUSTED_PROXIES`), PostgREST filter-injection guards, strict `http(s)` URL validation, and silent contact honeypot protection.
- **Server-Side Route Protection (`src/middleware.ts`):**
  - Protects `/admin` and `/admin/:path*` by verifying `ds_access_token` live against `${API_INTERNAL_URL}/api/v1/auth/session` before serving any admin page payload.
  - Applies `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow` to `/admin` and `/login`.

---

## Technology Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, `lucide-react`, `recharts`
- **Backend API:** Rust, Axum, Tokio, Reqwest, Tower HTTP (`backend/`)
- **Data & Storage (Server-Side Only):** Supabase PostgreSQL + Supabase Auth + `gallery-images` Storage bucket

---

## Local Development Setup

### Prerequisites

- Node.js 18+ and npm
- Rust toolchain (`cargo`, `rustc`) — on Windows, Visual Studio C++ Build Tools (MSVC)
- A configured Supabase project (tables created via `supabase/schema.sql`)

### 1. Configure Environment Variables

Never commit `.env.local` or `backend/.env` to source control.

#### Root `.env.local` (Next.js server & backend fallback)
```env
# Internal URL used by Next.js Server Components, middleware, and /api/v1 rewrites
API_INTERNAL_URL=http://127.0.0.1:8080

# Optional: set to "true" behind HTTPS production deployments (auto-enabled on Vercel)
# to include CSP `upgrade-insecure-requests` without breaking local `next start` over HTTP
ENABLE_HTTPS_HEADERS=false

# Server-side Supabase settings (used by the Rust backend; never used in browser code)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

#### Backend `backend/.env` (copy from `backend/.env.example`)
```env
HOST=0.0.0.0
PORT=8080

# Supabase credentials (also falls back automatically to ../.env.local)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Allowed origins for CORS and Origin/Referer validation
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# REQUIRED (fail-closed): comma-separated admin email allowlist
ADMIN_ALLOWED_EMAILS=your-admin-email@example.com
ADMIN_ALLOW_ANY_AUTH_USER=false

# Cookie Secure flag mode: auto | true | false
COOKIE_SECURE=auto

# Trusted reverse-proxy IPs/CIDRs (default matches local Next.js rewrites proxy)
TRUSTED_PROXIES=127.0.0.1,::1

RUST_LOG=portfolio_backend=info,tower_http=info
```

### 2. Start the Rust Backend API

**Windows (PowerShell):**
```powershell
.\backend\run-dev.ps1
```

**macOS / Linux (or directly with Cargo):**
```bash
cd backend
cargo run
```

Verify the backend health probe at `http://127.0.0.1:8080/api/v1/health`.

### 3. Install Dependencies & Start Next.js Frontend

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser:
- `/` — Portfolio Home
- `/archive` — Engineering Archive, Validated Certifications & Media Gallery
- `/zanqir` — Zanqir Venture Showcase & Private Beta Waitlist
- `/login` — Secure Admin Studio Sign In
- `/admin` — Dual-Theme Admin Studio (requires authenticated allowlisted admin session)

---

## Verification & Quality Checks

- **Backend unit tests:** `cargo test --manifest-path backend/Cargo.toml`
- **Frontend typecheck:** `npx tsc --noEmit`
- **Production build:** `npm run build`

---

## Reference Documentation

- API Contract: [`docs/api-contract.md`](docs/api-contract.md)
- Dual-Theme Design Specification: [`docs/stitch-design-spec.md`](docs/stitch-design-spec.md)
- Security Audit & Hardening Checklist: [`docs/security-audit.md`](docs/security-audit.md)
