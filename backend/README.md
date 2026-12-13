# Portfolio & Admin Studio — Rust Backend (`portfolio-backend`)

Production-hardened **Axum + Tokio + Reqwest + Tower-HTTP** API backend (`/api/v1/*`) isolating all Supabase PostgreSQL (PostgREST), Supabase Auth, and Supabase Storage (`gallery-images`) operations on the server.

Full endpoint documentation, request/response JSON schemas, cookie/CSRF protocol, rate limits, and error codes are specified in [`../docs/api-contract.md`](../docs/api-contract.md).

## Quick Start (Windows PowerShell)

1. Copy `.env.example` to `.env` if overriding defaults (otherwise the backend automatically falls back to `../.env.local`):
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
2. Build & run the server (defaults to `http://0.0.0.0:8080`):
   ```powershell
   .\backend\run-dev.ps1
   ```
   Or once compiled, launch the binary directly:
   ```powershell
   .\backend\target\debug\portfolio-backend.exe
   ```

## Running Unit & Router Integration Tests

*(On systems with Visual Studio 18 / v145 MSVC tools where `link.exe` is not yet in the global `PATH`, invoke via `vcvars64.bat`)*:

```powershell
cmd.exe /c """C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat"" >nul && cargo test --manifest-path backend/Cargo.toml"
```

## Module Layout

- `src/main.rs` — Server bootstrap, graceful shutdown, and end-to-end router/mock-Supabase integration tests.
- `src/config.rs` — Environment loader (`backend/.env` + `../.env.local` fallback), origin normalization, `COOKIE_SECURE` auto-detection, fail-closed `ADMIN_ALLOWED_EMAILS` check, `TRUSTED_PROXIES` (IP/CIDR) parsing, and secret-redacted `Debug`.
- `src/error.rs` — Uniform sanitized `{ "error": { "code", "message" } }` error responses (`Retry-After` on `429`).
- `src/models.rs` — Domain structs (`Project`, `Certification`, `Achievement`, `TimelineEvent`, `GalleryItem`, `Profile`, `ContactMessage`, `PortfolioBundle`, `AdminOverview`, `UploadResult`) and request DTOs.
- `src/security.rs` — `HttpOnly` cookie builders, constant-time CSRF (`subtle`), `Origin`/`Referer` validation, strict `http(s)` URL validation, PostgREST ID validation + percent-encoding, PNG/JPEG/WebP/GIF magic-byte upload inspection, per-IP sliding-window rate limiters, and security response headers middleware.
- `src/supabase.rs` — Server-side Supabase Auth, PostgREST (with graceful optional `projects.category` fallback and `Content-Range` exact counting), and `gallery-images` Storage client.
- `src/routes/{mod,public,auth,admin}.rs` — Public, Auth, and Admin `/api/v1/*` route handlers and body size limits (`256 KB` JSON, `6 MB` multipart).
