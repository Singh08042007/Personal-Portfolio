# Security Audit & Hardening Specification

**Repository:** `Personal-Portfolio`  
**Audit Scope:** Full static line-by-line review of `src/middleware.ts`, `src/lib/supabaseClient.ts`, `src/services/portfolioService.ts`, `src/app/**/*.tsx`, `src/components/*.tsx`, `next.config.js`, `package.json`, and `.gitignore` (plus key-name-only verification of `.env.local`).  
**Target Architecture:** Zero browser-side Supabase access; Next.js frontend communicates exclusively with an Axum Rust API backend (`/api/v1/*`) using `HttpOnly` cookie sessions, constant-time CSRF verification, strict input/URL/upload validation, and hardened Next.js security headers/middleware.

---

## Executive Summary & Vulnerability Inventory

| ID | Severity | Finding | Location(s) | Target Owner |
|----|----------|---------|-------------|--------------|
| **SEC-01** | **CRITICAL** | No-op Next.js middleware delivers `/admin` bundle & UI unauthenticated | [`src/middleware.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/middleware.ts#L4-L11) | Next.js Middleware (`frontend-core`) |
| **SEC-02** | **CRITICAL** | Bearer JWTs written to JS-readable `document.cookie` & `localStorage` with hardcoded Supabase ref | [`src/lib/supabaseClient.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/lib/supabaseClient.ts#L11-L33) | Rust Backend + `frontend-core` + `admin-studio` |
| **SEC-03** | **CRITICAL** | Direct browser-to-Supabase DB, Auth & Storage access; no server-side enforcement | [`src/services/portfolioService.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/services/portfolioService.ts#L1-L253), [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L25-L896) | Rust Backend + `frontend-core` + `admin-studio` |
| **SEC-04** | **CRITICAL** | Any authenticated Supabase user passes `/admin` check (missing admin allowlist/role check) | [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L882-L891) | Rust Backend + `admin-studio` |
| **SEC-05** | **HIGH** | Stored/DOM XSS risk via unvalidated `href`/`src` URLs (`javascript:`, `data:` allowed) | [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L409-L966), [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx#L385-L786), [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L386-L702) | Rust Backend + `frontend-core` + `admin-studio` |
| **SEC-06** | **HIGH** | Unvalidated file uploads (no magic-byte check, no size cap, SVG/HTML risk, predictable filename) | [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L655-L684), [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L717-L723) | Rust Backend + `admin-studio` |
| **SEC-07** | **HIGH** | Missing CSRF double-submit protection and `Origin`/`Referer` validation for cookie-backed mutations | Architecture-wide (required on migration to cookies) | Rust Backend + `admin-studio` |
| **SEC-08** | **HIGH** | Missing rate limiting, payload bounds & bot friction on login, contact, and analytics endpoints | [`src/app/login/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/login/page.tsx#L26-L52), [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L83-L305), [`src/app/zanqir/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/zanqir/page.tsx#L43-L80) | Rust Backend + `frontend-core` + `admin-studio` |
| **SEC-09** | **HIGH** | Missing CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and exposed `X-Powered-By` | [`next.config.js`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/next.config.js#L1-L22), [`src/app/layout.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/layout.tsx#L33-L40) | `frontend-core` |
| **SEC-10** | **MEDIUM** | Raw upstream/Supabase error messages & stack/infra hints exposed to users | [`src/app/login/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/login/page.tsx#L42-L48), [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L298-L301), [`src/app/zanqir/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/zanqir/page.tsx#L73-L76), [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L648-L680), [`src/components/InitializingScreen.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/components/InitializingScreen.tsx#L22) | Rust Backend + `frontend-core` + `admin-studio` |
| **SEC-11** | **MEDIUM** | `localStorage` tampering (`ds_project_categories`, `ds_visitor_id`) & silent error swallowing | [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx#L162-L170), [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L157-L278) | `frontend-core` + `admin-studio` |
| **SEC-12** | **MEDIUM** | Hardcoded dummy fallback arrays mask real DB outages/empty states & emit fake IDs to analytics | [`src/services/portfolioService.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/services/portfolioService.ts#L69-L122), [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx#L8-L193), [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L738-L872) | `frontend-core` |
| **SEC-13** | **MEDIUM** | Public homepage leaks live `ADMIN` session state in HUD & relies on 10-click obscurity trigger | [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L16-L25), [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L143-L165) | `frontend-core` |
| **SEC-14** | **LOW** | Missing `no-store` caching on auth/admin responses, periodic `HEAD /` ping polling, `.gitignore` backend coverage | [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L129-L141), [`.gitignore`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/.gitignore#L12-L41) | Rust Backend + `frontend-core` |

---

## Observed Schema & Legacy Behavior Notes (Critical for Integration)

1. **`projects.category` column may be absent or optional in Supabase:** In [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L232-L277), `ProjectsTab` catches Supabase update errors with `console.warn` and falls back to `localStorage` (`ds_project_categories`). `PortfolioService` marks `category` optional ([`src/services/portfolioService.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/services/portfolioService.ts#L12)). The Rust backend must gracefully handle `category` if the PostgREST schema lacks the column (e.g., retry insert/update without `category` on schema-cache/unknown-column error rather than failing CRUD).
2. **`certifications` category overloading:** [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx#L176-L186) overwrites `cert.created_at` in memory to store `'ai' | 'cloud' | 'web-dev'`. Do **not** replicate this hack in backend models; keep `created_at` an authentic timestamp and compute UI category badges separately in the frontend.
3. **Zanqir beta signup reuses `contacts`:** [`src/app/zanqir/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/zanqir/page.tsx#L62-L67) posts `{ name: 'Zanqir Beta Signature', email, subject: 'Zanqir Beta Sign Up', message: '...' }` to `contacts`. Contact validation in Rust must permit this payload.
4. **`profile` singleton & image hosts:** [`src/services/portfolioService.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/services/portfolioService.ts#L212-L252) expects a single-row `profile` table (`name`, `avatar_url`). Existing records and UI assets reference `tetumljensphppsstist.supabase.co` (`gallery-images` bucket), `i.postimg.cc`, `lh3.googleusercontent.com`, and `images.unsplash.com`.
5. **PostgREST filter safety:** Current admin deletes/updates pass `id` to `.eq('id', id)`. In raw PostgREST HTTP calls from Rust, unvalidated `id` values interpolated into `?id=eq.<id>` can cause PostgREST filter/operator injection unless strictly validated and percent-encoded.
6. **`.env.local` verified key names:** Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` exist in `.env.local`. Never expose `SUPABASE_SERVICE_ROLE_KEY` to Next.js client code or `NEXT_PUBLIC_*` variables.

---

## Rust Backend Requirements

**Owner:** `@rust-backend` (`backend/**`, `docs/api-contract.md`)

### P0 — Critical Requirements
1. **Eliminate Client Supabase Exposure & Isolate Secrets:**
   - Load `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` exclusively server-side in `backend/src/config.rs`.
   - Never include Supabase keys, service-role tokens, or raw upstream response bodies in HTTP responses or error payloads.
   - Use `SUPABASE_SERVICE_ROLE_KEY` only on the server for validated public reads/inserts, admin DB operations (after server-side JWT + allowlist verification), and `gallery-images` storage uploads.
2. **Server-Side Session Management via `HttpOnly` Cookies:**
   - `POST /api/v1/auth/login`: Authenticate via Supabase Auth (`/auth/v1/token?grant_type=password`) using the anon key.
   - Enforce `ADMIN_ALLOWED_EMAILS` allowlist (case-insensitive trimmed comparison) before issuing cookies; return generic `401 Unauthorized` / `403 Forbidden` without leaking whether an email exists.
   - Set `ds_access_token` and `ds_refresh_token` with `HttpOnly; SameSite=Lax; Path=/` (and `Secure` when `COOKIE_SECURE=true` or non-local HTTPS).
   - Set non-`HttpOnly` `ds_csrf_token` (32+ bytes CSPRNG hex/base64url) with `SameSite=Lax; Path=/` so the frontend can echo it in `X-CSRF-Token`.
   - `GET /api/v1/auth/session`: Validate `ds_access_token` live against Supabase `/auth/v1/user` (and re-check `ADMIN_ALLOWED_EMAILS`); do **not** trust unverified JWT payloads or cookie presence alone.
   - `POST /api/v1/auth/refresh`: Validate CSRF/Origin, refresh via Supabase `/auth/v1/token?grant_type=refresh_token`, re-verify `ADMIN_ALLOWED_EMAILS`, rotate cookies.
   - `POST /api/v1/auth/logout`: Validate CSRF/Origin, call Supabase `/auth/v1/logout` to revoke the token server-side, and clear all three `ds_*` cookies (`Max-Age=0`).
3. **Admin Authorization Gate on All `/api/v1/admin/*` Routes (Fail-Closed):**
   - Extract `ds_access_token` cookie, verify live with Supabase `/auth/v1/user`, and verify user email against `ADMIN_ALLOWED_EMAILS` before executing any handler.
   - **An empty `ADMIN_ALLOWED_EMAILS` must deny all admin access.** It must never mean "any authenticated user". The legacy anon key was shipped in the public JS bundle (`NEXT_PUBLIC_SUPABASE_ANON_KEY`), and Supabase has public sign-up turned on by default. So anyone can call `/auth/v1/signup` directly, get a valid session, and (under a fail-open default) reach service-role-backed admin CRUD. Any "allow all users" mode must require an explicit opt-in such as `ADMIN_ALLOW_ANY_AUTH_USER=true` and log a loud startup warning.

### P1 — High Requirements
4. **Constant-Time CSRF & Origin/Referer Enforcement:**
   - On all mutating admin endpoints (`POST`, `PUT`, `PATCH`, `DELETE` under `/api/v1/admin/*`) plus `POST /api/v1/auth/logout` and `POST /api/v1/auth/refresh`:
     - Validate `Origin` header (or `Referer` origin if `Origin` is absent on same-origin requests) against configured `CORS_ALLOWED_ORIGINS`. Reject missing/mismatched origins on cross-site state changes.
     - Require `X-CSRF-Token` header matching the `ds_csrf_token` cookie using constant-time equality (`subtle::ConstantTimeEq`), rejecting empty or mismatched tokens with `403 Forbidden`.
   - Configure `tower_http::cors::CorsLayer` with an explicit origin allowlist (`CORS_ALLOWED_ORIGINS`), `allow_credentials(true)`, explicit methods (`GET, POST, PATCH, PUT, DELETE, OPTIONS`), and explicit headers (`Content-Type, X-CSRF-Token`). Never use wildcard `*` with credentials.
5. **PostgREST Filter Injection Prevention:**
   - Enforce strict ID validation (`uuid` or safe alphanumeric/hyphen/underscore `^[A-Za-z0-9_-]{1,64}$`, rejecting `.`, `,`, `(`, `)`, `:`, `*`, whitespace) on all `:id` path parameters and `project_id` analytics inputs.
   - URL percent-encode every identifier before constructing PostgREST query strings (`?id=eq.<encoded>`).
6. **Strict URL & Input Sanitization:**
   - Validate all URL fields (`image_url`, `live_url`, `github_url`, `certificate_url`, `avatar_url`) with a strict parser allowing **only** `http://` and `https://` schemes with a valid host; reject `javascript:`, `data:`, `vbscript:`, `file:`, protocol-relative `//`, and `#` (or normalize/disallow unsafe values).
   - Strip ASCII control characters (`\x00-\x1F`, `\x7F` except `\n`/`\t` in descriptions/messages), trim whitespace, and enforce tight length bounds on all strings (`name`, `email`, `subject`, `message`, `title`, `description`, `tech_stack` array size & item length, `page_path`, `visitor_id`).
   - Validate email format on `POST /api/v1/contact` and `POST /api/v1/auth/login`.
7. **Hardened Multipart Image Upload (`POST /api/v1/admin/upload`):**
   - Enforce a 6 MB multipart body limit and 5 MB max decoded file size.
   - Inspect **magic bytes** (not `Content-Type` header or filename extension alone) to allow only **PNG, JPEG, WebP, and GIF**.
   - Explicitly reject **SVG** (`<svg` / XML), HTML, scripts, and executables.
   - Ignore client filenames; generate a random UUID v4 filename with extension derived strictly from the verified magic-byte type (e.g., `profile/<uuid>.webp`).
8. **Sliding-Window Per-IP Rate Limiting & Bot Friction:**
   - Enforce in-memory sliding-window rate limits per client IP (parsing `X-Forwarded-For`/`X-Real-IP` safely only when behind trusted proxy or falling back to socket peer IP):
     - When proxy headers are trusted, take the **right-most** `X-Forwarded-For` entry, or the entry N hops from the right for N trusted proxies. That is the address the trusted proxy appended. The **left-most** entry is set by the client and can be spoofed to dodge rate limits.
     - When the backend sits behind the recommended Next.js `rewrites()` proxy, every request arrives from `127.0.0.1`. If proxy headers are not trusted, all visitors share one bucket, so a single attacker can lock everyone out of login (5/60s) and the contact form (5/600s). Document that this topology needs trusted proxy headers.
     - `POST /api/v1/auth/login`: 5 requests / 60s
     - `POST /api/v1/contact`: 5 requests / 600s + silent honeypot field check (e.g., if optional `website` / `hp` field is non-empty, return `200`/`201` no-op or reject without writing to DB)
     - `POST /api/v1/analytics/*`: 60 requests / 60s
     - `/api/v1/admin/*` mutations: 120 requests / 60s
9. **Payload Limits & Security Response Headers:**
   - Enforce `DefaultBodyLimit::max(256 * 1024)` (256 KB) globally on JSON routes, overriding to `6 * 1024 * 1024` only on `/api/v1/admin/upload`.
   - Set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store` on all `/api/v1/auth/*` and `/api/v1/admin/*` responses.

### P2 — Medium / Operational Requirements
10. **Sanitized Errors & Safe Logging:**
    - Return uniform, non-leaky JSON errors (`{ "error": { "code": "...", "message": "..." } }`); log detailed upstream errors server-side via `tracing` without logging passwords, tokens, cookies, or `SUPABASE_SERVICE_ROLE_KEY`.
11. **Graceful Schema Handling & Unit Test Suite:**
    - Handle optional `projects.category` column gracefully if absent in Supabase.
    - Add `cargo test` unit tests covering URL XSS rejection, ID/PostgREST injection blocking, constant-time CSRF checks, magic-byte upload validation (including SVG/HTML rejection), sliding-window rate limiter, and contact/honeypot validation.
    - Ensure `backend/.env` is never committed (document in `backend/.env.example` and ensure `.gitignore` covers `backend/.env` and `backend/target/`).

---

## Next.js Middleware, Headers & Public Frontend Requirements

**Owner:** Wave 2 `frontend-core` (`src/middleware.ts`, `next.config.js`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/archive/page.tsx`, `src/app/zanqir/page.tsx`, `src/components/*.tsx`, shared API client)

### P0 — Critical Requirements
1. **Enforce Server-Side Auth Verification in `src/middleware.ts`:**
   - Replace the no-op `return NextResponse.next()` in [`src/middleware.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/middleware.ts#L4-L7) with real server-side session verification for `/admin/:path*`:
     - Check for `ds_access_token` cookie; if missing, immediately redirect (`307`/`302`) to `/login` before serving `/admin` HTML/RSC payload.
     - Verify the session server-side against the Rust backend (`GET ${BACKEND_URL}/api/v1/auth/session` forwarding the `Cookie` header, with `cache: 'no-store'`) so forged, expired, or revoked cookies cannot load `/admin`.
     - If authenticated and visiting `/login`, optionally redirect to `/admin`.
2. **Remove Browser Supabase Client & Cookie/Token Leakage:**
   - Delete or decommission [`src/lib/supabaseClient.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/lib/supabaseClient.ts) and remove `@supabase/supabase-js` usage from all `src/**` files (`page.tsx`, `archive/page.tsx`, `zanqir/page.tsx`, `admin/page.tsx`, `login/page.tsx`, `portfolioService.ts`).
   - Never write auth tokens to `document.cookie` or `localStorage`.
   - Route all public portfolio reads, contact submissions, and analytics through a clean backend API client (`src/lib/apiClient.ts` / `portfolioService.ts`) using `credentials: 'include'` (or Next.js same-origin rewrites `/api/v1/*` -> Rust backend so cookies are first-party!).

### P1 — High Requirements
3. **Configure Security Headers & Disable `X-Powered-By` in `next.config.js`:**
   - Set `poweredByHeader: false` in [`next.config.js`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/next.config.js).
   - Add `async headers()` applying to `/(.*)`:
     - `X-Content-Type-Options: nosniff`
     - `X-Frame-Options: DENY`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`
     - `Content-Security-Policy` (strict policy tailored to the app):
       - `default-src 'self'`
       - `script-src 'self' 'unsafe-inline'` (note: avoid `'unsafe-eval'` in production; tighten further with nonces if feasible)
       - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`
       - `font-src 'self' https://fonts.gstatic.com data:`
       - `img-src 'self' data: https://tetumljensphppsstist.supabase.co https://lh3.googleusercontent.com https://images.unsplash.com https://i.postimg.cc`
       - `connect-src 'self' http://localhost:8080` (or configured `NEXT_PUBLIC_API_URL` / empty if proxied via Next.js `rewrites()`)
       - `frame-ancestors 'none'`
       - `base-uri 'self'`
       - `form-action 'self'`
       - `object-src 'none'`
   - Add `Cache-Control: no-store, no-cache, must-revalidate, private` on `/admin/:path*` and `/login`.
   - Add `i.postimg.cc` to `images.remotePatterns` if `next/image` is adopted, and add Next.js `rewrites()` for `/api/v1/:path*` if proxying to `http://127.0.0.1:8080/api/v1/:path*` (which makes cookies strictly same-origin!).
4. **Client-Side Safe URL Sanitization Helper (`safeExternalUrl` / `safeImageUrl`):**
   - Add a shared URL sanitizer in `src/lib/` used before rendering **every** dynamic `href` or `src` in [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx), [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx), and [`src/app/zanqir/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/zanqir/page.tsx):
     - Parse with `new URL(url)` and allow **only** `protocol === 'http:' || protocol === 'https:'`.
     - If invalid or `#` / `javascript:` / `data:`, omit the `<a href>` link (or use safe fallback placeholder image for `<img>`) and always enforce `rel="noopener noreferrer"` on `target="_blank"`.
5. **Contact Form Honeypot & Client Validation:**
   - Add a hidden honeypot input (e.g., `aria-hidden="true"`, `tabIndex={-1}`, off-screen) in both [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L1018-L1084) and [`src/app/zanqir/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/zanqir/page.tsx#L288-L305) wired to the Rust backend contact endpoint.
   - Enforce client `maxLength` attributes matching backend limits and render generic user-friendly error messages instead of raw server/network exception strings.

### P2 — Medium Requirements
6. **Eliminate Dummy Fallback Arrays Masking Real DB State:**
   - Update `portfolioService` to propagate fetch failures clearly instead of silently returning `[]` ([`src/services/portfolioService.ts`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/services/portfolioService.ts#L69-L122)).
   - Remove hardcoded `defaultProjects` / `defaultCertifications` / fallback timeline / fallback achievements in [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx#L8-L193) and [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L738-L872); display proper empty states or retryable error states so real database contents are never masked and fake IDs (`default-1`) are never sent to `/api/v1/analytics/project-view`.
7. **Remove `localStorage` Category Overrides & Auth Status Disclosure:**
   - Remove `ds_project_categories` `localStorage` overrides from [`src/app/archive/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/archive/page.tsx#L162-L170) — use authoritative backend data.
   - Remove `supabase.auth.getSession()` / `ADMIN` status badge disclosure from the public homepage HUD in [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L143-L165) (keep static `'SECURED'` or non-sensitive status).
   - Remove `Authenticating Supabase Neural Data Pipeline...` wording from [`src/components/InitializingScreen.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/components/InitializingScreen.tsx#L22) and `PORT 3000` (`line 86`) to avoid unnecessary stack disclosure.
   - Replace `Math.random()` visitor ID generation with `crypto.randomUUID()` (when available) and validate it is non-sensitive; eliminate the 5-second `HEAD /?t=...` polling loop in [`src/app/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/page.tsx#L129-L141) or measure once against `/api/v1/health`.

---

## Admin Dashboard & Auth Flow Requirements

**Owner:** Wave 2 `admin-studio` (`src/app/login/page.tsx`, `src/app/admin/page.tsx`, admin API client helpers)

### P0 — Critical Requirements
1. **Replace Direct Supabase Auth in `/login` & `/admin` with Rust Backend Session Flow:**
   - [`src/app/login/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/login/page.tsx):
     - Check existing session via `GET /api/v1/auth/session` (`credentials: 'include'`).
     - Submit credentials to `POST /api/v1/auth/login` (`credentials: 'include'`).
     - Add `autoComplete="email"` and `autoComplete="current-password"` on form fields.
     - Display a generic error message (`Invalid credentials or unauthorized access.`) instead of raw `authError.message` (`line 43`) or `err.message` (`line 48`).
   - [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx):
     - Remove all `supabase.from(...)`, `supabase.storage`, and `supabase.auth` calls.
     - Verify session on mount via `GET /api/v1/auth/session` (`credentials: 'include'`); redirect to `/login` on `401`/`403` or `authenticated: false`.
     - If an admin API call returns `401`, attempt a single `POST /api/v1/auth/refresh` (with CSRF token) or immediately redirect to `/login`.
     - Implement `handleLogout` via `POST /api/v1/auth/logout` with CSRF header + `credentials: 'include'`, then redirect to `/login`.

### P1 — High Requirements
2. **CSRF Token Injection on All Admin Mutations & Logout/Refresh:**
   - Read the non-`HttpOnly` `ds_csrf_token` cookie on the client and attach `X-CSRF-Token: <token>` to every `POST`, `PUT`, `PATCH`, `DELETE` request to `/api/v1/admin/*`, `/api/v1/auth/logout`, and `/api/v1/auth/refresh`.
   - Always send `credentials: 'include'` on all auth and admin `fetch` calls.
3. **Hardened Profile Image Upload (`ProfileTab`):**
   - Replace direct `supabase.storage.from('gallery-images').upload(...)` in [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L655-L684) with `POST /api/v1/admin/upload` (`FormData` + `X-CSRF-Token` + `credentials: 'include'`).
   - Restrict client file picker to `accept="image/png,image/jpeg,image/webp,image/gif"` (excluding `image/svg+xml`) and pre-check file size `<= 5 MB` and allowed MIME type before uploading.
4. **URL & Input Validation in All Admin Forms (`ProjectsTab`, `CertificationsTab`, `AchievementsTab`, `TimelineTab`, `ProfileTab`):**
   - Validate all URL inputs (`image_url`, `live_url`, `github_url`, `certificate_url`, `avatar_url`) before submission using `http:`/`https:`-only validation (and render previews/links through `safeExternalUrl` / `safeImageUrl` so an untrusted DB row cannot trigger XSS inside the admin session itself).
   - Enforce length bounds and required field validation on all forms.

### P2 — Medium Requirements
5. **Remove `localStorage` Category Overrides & Silent Error Swallowing:**
   - Remove all `ds_project_categories` `localStorage` reads/writes from [`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L157-L278).
   - Always check API responses across all tabs (`OverviewTab`, `ContactsTab`, `ProjectsTab`, `CertificationsTab`, `AchievementsTab`, `TimelineTab`, `ProfileTab`): revert optimistic UI updates if the backend request fails, and display sanitized inline toast/banner feedback instead of `window.alert()` / raw `error.message` ([`src/app/admin/page.tsx`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/src/app/admin/page.tsx#L648-L680)).
   - Replace browser-native `confirm()` calls (`lines 86, 246, 481, 563, 803`) with accessible in-app confirmation modals or explicit inline confirm buttons.

---

## Phase 2 Verification Sign-Off Checklist (To Be Executed After Wave 1 & Wave 2)

- [ ] **Zero Client Supabase:** Search `src/**` for `supabase`, `NEXT_PUBLIC_SUPABASE`, `sb-tetumljensphppsstist`, `document.cookie` — must return **0 matches**.
- [ ] **Middleware & Auth Gate:** `GET /admin` without cookies returns `307`/`302` redirect to `/login` with no admin HTML/data leaked; forged `ds_access_token` cookie is rejected via live Rust `/api/v1/auth/session` check.
- [ ] **Admin Allowlist:** Non-allowlisted Supabase user cannot obtain admin cookies or access `/api/v1/admin/*`.
- [ ] **CSRF & Origin Enforcement:** Mutating `/api/v1/admin/*` or `/api/v1/auth/logout` without `X-CSRF-Token`, with mismatched `X-CSRF-Token`, or with disallowed `Origin` returns `403`.
- [ ] **Injection & XSS Checks:** `javascript:`/`data:` URLs rejected (`400`/`422`) by Rust backend and neutralized in React UI; non-UUID/filter-injection IDs rejected (`400`) by Rust backend.
- [ ] **Upload Security:** Uploading `.svg`, `.html`, or >5MB payload to `/api/v1/admin/upload` is rejected (`400`/`413`/`415`); valid PNG/JPEG/WebP/GIF succeeds with UUID filename.
- [ ] **Rate Limits & Headers:** Rate limits verified via unit tests and live/integration checks; Next.js and Rust responses include required security headers and omit `X-Powered-By`.
- [ ] **No Secrets Exposed:** `.env.local` and `backend/.env` remain untracked and unexposed in code, logs, docs, or git status.
