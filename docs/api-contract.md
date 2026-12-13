# Portfolio & Admin Studio — Rust API Contract (`/api/v1`)

**Backend Crate:** `portfolio-backend` (`backend/`)  
**Default Base URL:** `http://localhost:8080/api/v1`  
**Recommended Next.js Integration:** Proxy `/api/v1/:path*` to `http://127.0.0.1:8080/api/v1/:path*` via `next.config.js` `rewrites()` (making cookies strictly first-party same-origin) **or** call `NEXT_PUBLIC_API_URL` (`http://localhost:8080`) with `credentials: 'include'`. Both topologies are fully supported out of the box.

---

## 1. Environment Variables

`backend/src/config.rs` loads `backend/.env` (or `.env`) first and automatically falls back to `../.env.local` (or `.env.local`). Secret keys are redacted in `Debug` output and never emitted in logs or responses.

| Variable | Fallback | Default | Description |
|----------|----------|---------|-------------|
| `HOST` | — | `0.0.0.0` | TCP bind address |
| `PORT` | — | `8080` | TCP listen port |
| `SUPABASE_URL` | `NEXT_PUBLIC_SUPABASE_URL` | *(required)* | Supabase project base URL (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | *(required)* | Supabase anon key (used server-side for Auth endpoints) |
| `SUPABASE_SERVICE_ROLE_KEY` | — | *(required)* | Supabase service-role key (server-only PostgREST & `gallery-images` Storage) |
| `CORS_ALLOWED_ORIGINS` | — | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed browser origins for CORS & `Origin`/`Referer` checks |
| `ADMIN_ALLOWED_EMAILS` | — | *(required — fail-closed)* | Comma-separated case-insensitive admin email allowlist. **Empty denies all admin logins & `/api/v1/admin/*` calls.** |
| `ADMIN_ALLOW_ANY_AUTH_USER` | — | `false` | Explicit dev-only opt-in (`true`) to allow any project Auth user when `ADMIN_ALLOWED_EMAILS` is empty (logs loud startup warning) |
| `COOKIE_SECURE` | — | `auto` | `auto` (enables `Secure` when all allowed origins use `https://`), `true`, or `false` |
| `TRUSTED_PROXIES` | — | `127.0.0.1,::1` | Comma-separated trusted proxy IPs/CIDRs (or `none` to disable). Only when the socket peer matches `TRUSTED_PROXIES` does rate limiting use the **right-most untrusted** `X-Forwarded-For` IP (fallback `X-Real-IP`), working out of the box behind Next.js `rewrites()` while ignoring spoofed left-most `X-Forwarded-For` entries and untrusted direct peers. |
| `RUST_LOG` | — | `portfolio_backend=info,tower_http=info` | Tracing filter |

---

## 2. Security Controls, Headers, Rate Limits & Error Format

### Response Security Headers
Applied automatically to every response:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-XSS-Protection: 0`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- Plus on all `/api/v1/auth/*` and `/api/v1/admin/*` routes:
  - `Cache-Control: no-store, no-cache, must-revalidate, private`
  - `Pragma: no-cache`

### Payload Size Limits
- **All JSON routes:** `256 KB` max request body (`413 Payload Too Large` if exceeded).
- **`POST /api/v1/admin/upload`:** `6 MB` max multipart envelope; `5 MB` max decoded image file bytes.

### Per-IP Sliding-Window Rate Limits
Exceeding a limit returns HTTP `429 Too Many Requests` with a `Retry-After: <seconds>` header. Client IP keying is proxy-aware via `TRUSTED_PROXIES` (default `127.0.0.1,::1` for the Next.js `rewrites()` proxy): when the TCP socket peer matches `TRUSTED_PROXIES`, the backend extracts the **right-most untrusted** `X-Forwarded-For` entry (falling back to `X-Real-IP`), preventing both single-bucket lockout behind `127.0.0.1` rewrites and rate-limit evasion via spoofed left-most `X-Forwarded-For` headers. When the socket peer is not in `TRUSTED_PROXIES`, forwarded headers are ignored.

| Scope | Limit | Window | Notes |
|-------|-------|--------|-------|
| `POST /api/v1/auth/login` | `5` requests | `60s` | Per client IP |
| `POST /api/v1/contact` | `5` requests | `600s` (10 min) | Includes silent `website` / `hp` honeypot field trap |
| `POST /api/v1/analytics/*` | `60` requests | `60s` | Shared across `page-view` and `project-view` |
| `/api/v1/admin/*` mutations | `120` requests | `60s` | `POST`, `PUT`, `PATCH`, `DELETE` |

### Uniform Error Schema
Every non-2xx error returns a sanitized JSON body (upstream stack traces, SQL/PostgREST internals, and keys are never leaked):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "live_url uses a disallowed URL scheme (only http:// and https:// are allowed)."
  }
}
```

*(Note: `GET /api/v1/auth/session` additionally includes `"authenticated": false, "user": null` alongside `"error"` on `401`/`403` so both `!res.ok` and `!json.authenticated` checks behave identically.)*

| HTTP Status | `error.code` | Meaning |
|-------------|--------------|---------|
| `400` | `VALIDATION_ERROR` | Field missing, out of bounds, invalid email/date, or unsafe URL scheme |
| `400` | `INVALID_ID` | Malformed record ID, PostgREST injection characters, or fake `default-*` ID |
| `401` | `UNAUTHORIZED` | Missing, expired, or revoked `ds_access_token` / `ds_refresh_token` |
| `401` | `INVALID_CREDENTIALS` | Wrong login email/password **or** non-allowlisted login email (uniform response prevents account enumeration) |
| `403` | `FORBIDDEN` | Session token belongs to an email not in `ADMIN_ALLOWED_EMAILS` (or `ADMIN_ALLOWED_EMAILS` is empty — fail-closed) |
| `403` | `CSRF_FORBIDDEN` | Missing, malformed, or mismatched `ds_csrf_token` cookie vs `X-CSRF-Token` header |
| `403` | `ORIGIN_FORBIDDEN` | Missing or disallowed `Origin` / `Referer` header on state-changing cookie request |
| `404` | `NOT_FOUND` | Target record does not exist |
| `413` | `PAYLOAD_TOO_LARGE` | Body > 256 KB or uploaded image > 5 MB |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Uploaded file failed PNG/JPEG/WebP/GIF magic-byte check (or contained SVG/HTML/XML/script) |
| `429` | `RATE_LIMITED` | Per-IP sliding-window quota exceeded (inspect `Retry-After` header) |
| `500` | `INTERNAL_ERROR` | Unexpected internal error |
| `502` | `UPSTREAM_ERROR` | Upstream database/auth/storage service error |

---

## 3. Cookie Session & Double-Submit CSRF Flow

### Cookies Issued on Login & Refresh

| Cookie Name | `HttpOnly` | `SameSite` | `Path` | `Max-Age` | Purpose |
|-------------|------------|------------|--------|-----------|---------|
| `ds_access_token` | **Yes** | `Lax` | `/` | `expires_in` (clamped `60..=86400`, default `3600`) | Supabase JWT verified live against `/auth/v1/user` |
| `ds_refresh_token` | **Yes** | `Lax` | `/` | `2592000` (30 days) | Refresh token used exclusively by `POST /api/v1/auth/refresh` |
| `ds_csrf_token` | **No** | `Lax` | `/` | `2592000` (30 days) | 64-char hex CSPRNG token echoed in `X-CSRF-Token` header |

*(All three cookies also include `; Secure` when `COOKIE_SECURE=true` or when `COOKIE_SECURE=auto` and all `CORS_ALLOWED_ORIGINS` use `https://`.)*

### Client & Next.js Middleware Requirements

1. **Next.js `src/middleware.ts` (`/admin/:path*` gate):**
   - Read `request.cookies.get('ds_access_token')`; if absent, immediately redirect (`307`) to `/login`.
   - Forward the incoming `cookie` header to `GET ${BACKEND_INTERNAL_URL}/api/v1/auth/session` with `cache: 'no-store'`.
   - Proceed to `/admin` **only** if `res.status === 200` and `(await res.json()).authenticated === true`; otherwise redirect to `/login`.
2. **Client Mutations (`POST`, `PUT`, `PATCH`, `DELETE` on `/api/v1/admin/*`, plus `/api/v1/auth/refresh` and `/api/v1/auth/logout`):**
   - Always pass `credentials: 'include'`.
   - Read `ds_csrf_token` from `document.cookie` (or from the `csrf_token` field returned by `/api/v1/auth/login`, `/api/v1/auth/session`, or `/api/v1/auth/refresh`) and send header:
     ```http
     X-CSRF-Token: <64-char-csrf-token>
     ```
   - Browser `fetch` automatically attaches `Origin`, which the backend validates against `CORS_ALLOWED_ORIGINS`.

---

## 4. TypeScript Domain Schemas

```ts
export interface Project {
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  image_url: string;
  live_url: string | null;
  github_url: string | null;
  featured: boolean;
  category: 'flagship' | 'hackathon' | 'small' | string | null;
  created_at: string | null;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  issue_date: string;
  certificate_url: string | null;
  image_url: string;
  created_at: string | null; // Authentic DB timestamp (never overloaded with UI category tags)
}

export interface GalleryItem {
  id: string;
  image_url: string;
  title: string;
  category: string;
  description: string | null;
  created_at: string | null;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  date: string;
  image_url: string | null;
  created_at: string | null;
}

export interface TimelineEvent {
  id: string;
  role: string;
  company: string;
  description: string;
  order_index: number;
  created_at: string | null;
}

export interface Profile {
  id: string;
  name: string;
  avatar_url: string;
  created_at: string | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  created_at: string | null;
}

export interface PortfolioBundle {
  profile: Profile | null;
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  timeline: TimelineEvent[];
  gallery: GalleryItem[];
}

export interface AdminOverview {
  counts: {
    contacts: number;
    projects: number;
    certifications: number;
    achievements: number;
    timeline: number;
    gallery: number;
    page_views: number;
    project_views: number;
  };
  daily_page_views: Array<{ date: string; views: number }>; // Last 14 UTC days, chronological
  top_pages: Array<{ page_path: string; views: number }>;   // Top 10 paths over last 14 days
  recent_contacts: ContactMessage[];                        // Latest 5 contact submissions
}

export interface UploadResult {
  url: string;          // Public Supabase Storage URL in `gallery-images`
  path: string;         // e.g. "profile/550e8400-e29b-41d4-a716-446655440000.webp"
  content_type: string; // Verified magic-byte MIME ("image/png" | "image/jpeg" | "image/webp" | "image/gif")
  size: number;         // Byte size
}
```

---

## 5. Public Endpoints

### `GET /api/v1/health`
Health & liveness probe.
- **Response `200 OK`:**
  ```json
  {
    "status": "ok",
    "service": "portfolio-backend",
    "version": "0.1.0",
    "timestamp": "2026-12-08T08:30:00+00:00"
  }
  ```

### `GET /api/v1/portfolio`
Fetches the complete public portfolio dataset concurrently in a single request.
- **Response `200 OK`:** `{ "data": PortfolioBundle }`

### Individual Collection & Singleton Reads
All return `200 OK` with `{ "data": ... }`:
- `GET /api/v1/projects` → `{ "data": Project[] }` *(ordered by `created_at DESC`)*
- `GET /api/v1/certifications` → `{ "data": Certification[] }` *(ordered by `issue_date DESC`)*
- `GET /api/v1/achievements` → `{ "data": Achievement[] }` *(ordered by `date DESC`)*
- `GET /api/v1/timeline` → `{ "data": TimelineEvent[] }` *(ordered by `order_index ASC`)*
- `GET /api/v1/gallery` → `{ "data": GalleryItem[] }` *(ordered by `created_at DESC`)*
- `GET /api/v1/profile` → `{ "data": Profile | null }` *(singleton row or `null` if table is empty)*

### `POST /api/v1/contact`
Handles both portfolio contact submissions and Zanqir private beta signups (`name: "Zanqir Beta Signature"`, `subject: "Zanqir Beta Sign Up"`).
- **Rate Limit:** `5` requests / `600s` per IP.
- **Request Body:**
  ```json
  {
    "name": "Ada Lovelace",
    "email": "ada@analytical.engine",
    "subject": "Research Collaboration",
    "message": "Interested in discussing distributed neural systems.",
    "website": ""
  }
  ```
  - `name`: `1..=120` chars (required)
  - `email`: valid email, `<= 254` chars (required)
  - `subject`: `1..=200` chars (optional)
  - `message`: `1..=5000` chars (required)
  - `website` (or alias `hp`): optional hidden honeypot field. Must be empty `""` or omitted for real users; if non-empty, backend returns `200 OK` `{ "ok": true, "message": "Transmission received." }` without inserting into Supabase.
- **Response `201 Created`:**
  ```json
  {
    "ok": true,
    "message": "Transmission received."
  }
  ```

### `POST /api/v1/analytics/page-view`
- **Rate Limit:** `60` requests / `60s` per IP.
- **Request Body:**
  ```json
  {
    "page_path": "/archive",
    "visitor_id": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```
  - `page_path`: must start with `/`, `1..=256` chars, `[A-Za-z0-9/_-]`, no `..` or `//`.
  - `visitor_id`: optional (`"anonymous"` default), `1..=128` chars, `[A-Za-z0-9_.:-]`.
- **Response `201 Created`:** `{ "ok": true }`

### `POST /api/v1/analytics/project-view`
- **Rate Limit:** `60` requests / `60s` per IP.
- **Request Body:**
  ```json
  {
    "project_id": "550e8400-e29b-41d4-a716-446655440000",
    "visitor_id": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```
  - `project_id`: `1..=64` chars matching `^[A-Za-z0-9_-]+$`; fake fallback IDs starting with `default-` are rejected with `400 INVALID_ID`.
- **Response `201 Created`:** `{ "ok": true }`

---

## 6. Authentication Endpoints

### `POST /api/v1/auth/login`
Authenticates against Supabase Auth (`/auth/v1/token?grant_type=password`), enforces `ADMIN_ALLOWED_EMAILS` (revoking the upstream token immediately if disallowed), and sets `ds_access_token`, `ds_refresh_token`, and `ds_csrf_token` cookies.
- **Rate Limit:** `5` requests / `60s` per IP.
- **Request Body:**
  ```json
  {
    "email": "admin@example.com",
    "password": "your-password"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "authenticated": true,
    "user": {
      "id": "d0c24d1e-...",
      "email": "admin@example.com"
    },
    "csrf_token": "8f3c2b..."
  }
  ```

### `GET /api/v1/auth/session`
Verifies `ds_access_token` cookie **live** with Supabase `/auth/v1/user` and re-checks `ADMIN_ALLOWED_EMAILS`. Also ensures a valid `ds_csrf_token` cookie is present.
- **Response `200 OK` (valid admin session):**
  ```json
  {
    "authenticated": true,
    "user": {
      "id": "d0c24d1e-...",
      "email": "admin@example.com"
    },
    "csrf_token": "8f3c2b..."
  }
  ```
- **Response `401 Unauthorized` / `403 Forbidden` (missing/expired/unauthorized):**
  ```json
  {
    "authenticated": false,
    "user": null,
    "error": {
      "code": "UNAUTHORIZED",
      "message": "No active session."
    }
  }
  ```

### `POST /api/v1/auth/refresh`
Requires valid `Origin`/`Referer`, `X-CSRF-Token` matching `ds_csrf_token` cookie, and `ds_refresh_token` cookie. Refreshes tokens with Supabase, re-verifies `ADMIN_ALLOWED_EMAILS`, and rotates all three `ds_*` cookies.
- **Response `200 OK`:** Same schema as `POST /api/v1/auth/login`.

### `POST /api/v1/auth/logout`
Requires valid `Origin`/`Referer` and `X-CSRF-Token` matching `ds_csrf_token`. Revokes `ds_access_token` at Supabase `/auth/v1/logout` and clears all three `ds_*` cookies (`Max-Age=0`).
- **Response `200 OK`:** `{ "ok": true, "message": "Signed out." }`

---

## 7. Admin Endpoints (`/api/v1/admin/*`)

**All `/api/v1/admin/*` endpoints require:**
1. Valid `ds_access_token` cookie verified live against Supabase `/auth/v1/user` + `ADMIN_ALLOWED_EMAILS`.
2. On `POST`, `PUT`, `PATCH`, `DELETE`:
   - Allowed `Origin` (or `Referer`) header matching `CORS_ALLOWED_ORIGINS`.
   - `X-CSRF-Token` header matching `ds_csrf_token` cookie (constant-time verified).

**URL validation rule for all admin mutations:** Every URL field (`image_url`, `live_url`, `github_url`, `certificate_url`, `avatar_url`) must parse as `http://` or `https://` with a valid hostname and no embedded credentials. `javascript:`, `data:`, `vbscript:`, `file:`, `#`, and `//` are rejected with `400 VALIDATION_ERROR`. For optional URL fields (`live_url`, `github_url`, `certificate_url`, `achievements.image_url`), passing `""` or `null` clears/omits the link.

### Overview & Contacts
- **`GET /api/v1/admin/overview`** → `200 OK` `{ "data": AdminOverview }`
- **`GET /api/v1/admin/contacts`** → `200 OK` `{ "data": ContactMessage[] }`
- **`DELETE /api/v1/admin/contacts/{id}`** → `200 OK` `{ "ok": true }`

### Projects *(Gracefully handles optional `projects.category` column in PostgREST)*
- **`GET /api/v1/admin/projects`** → `200 OK` `{ "data": Project[] }`
- **`POST /api/v1/admin/projects`** → `201 Created` `{ "data": Project }`
  ```json
  {
    "title": "Zanqir Cognitive Runtime",
    "description": "Low-latency neural orchestration engine.",
    "tech_stack": ["Rust", "Python", "PyTorch"],
    "image_url": "https://images.unsplash.com/photo-1451187580459-43490279c0fa",
    "live_url": "https://zanqir.ai",
    "github_url": "https://github.com/Singh08042007",
    "featured": true,
    "category": "flagship"
  }
  ```
  - `title`: `1..=160` chars; `description`: `1..=4000` chars; `tech_stack`: `<= 30` items (`<= 64` chars each); `category`: `"flagship" | "hackathon" | "small"` (defaults to `"flagship"`).
- **`PATCH /api/v1/admin/projects/{id}`** → `200 OK` `{ "data": Project }` *(any subset of fields from `POST`)*
- **`DELETE /api/v1/admin/projects/{id}`** → `200 OK` `{ "ok": true }`

### Certifications
- **`GET /api/v1/admin/certifications`** → `200 OK` `{ "data": Certification[] }`
- **`POST /api/v1/admin/certifications`** → `201 Created` `{ "data": Certification }`
  ```json
  {
    "title": "Deep Neural Networks Specialist",
    "issuer": "NVIDIA Deep Learning Institute",
    "issue_date": "2024-03-12",
    "image_url": "https://example.com/cert.png",
    "certificate_url": "https://nvidia.com/verify/123"
  }
  ```
- **`PATCH /api/v1/admin/certifications/{id}`** → `200 OK` `{ "data": Certification }` *(partial update)*
- **`DELETE /api/v1/admin/certifications/{id}`** → `200 OK` `{ "ok": true }`

### Achievements
- **`GET /api/v1/admin/achievements`** → `200 OK` `{ "data": Achievement[] }`
- **`POST /api/v1/admin/achievements`** → `201 Created` `{ "data": Achievement }`
  ```json
  {
    "title": "Hack-N-Win 3.0 Finalist",
    "description": "Built 3D AI chess adversary in 36-hour sprint.",
    "date": "2024-04-10",
    "image_url": ""
  }
  ```
- **`PATCH /api/v1/admin/achievements/{id}`** → `200 OK` `{ "data": Achievement }` *(partial update)*
- **`DELETE /api/v1/admin/achievements/{id}`** → `200 OK` `{ "ok": true }`

### Timeline
- **`GET /api/v1/admin/timeline`** → `200 OK` `{ "data": TimelineEvent[] }`
- **`POST /api/v1/admin/timeline`** → `201 Created` `{ "data": TimelineEvent }`
  ```json
  {
    "role": "Founder & CEO",
    "company": "Zanqir",
    "description": "Architecting next-generation cognitive compute systems.",
    "order_index": 0
  }
  ```
- **`PATCH /api/v1/admin/timeline/{id}`** → `200 OK` `{ "data": TimelineEvent }` *(partial update)*
- **`DELETE /api/v1/admin/timeline/{id}`** → `200 OK` `{ "ok": true }`

### Gallery
- **`GET /api/v1/admin/gallery`** → `200 OK` `{ "data": GalleryItem[] }`
- **`POST /api/v1/admin/gallery`** → `201 Created` `{ "data": GalleryItem }`
  ```json
  {
    "title": "Hackathon Mainstage",
    "image_url": "https://tetumljensphppsstist.supabase.co/storage/v1/object/public/gallery-images/gallery/abc.webp",
    "category": "events",
    "description": "Presenting neural systems architecture."
  }
  ```
- **`PATCH /api/v1/admin/gallery/{id}`** → `200 OK` `{ "data": GalleryItem }` *(partial update)*
- **`DELETE /api/v1/admin/gallery/{id}`** → `200 OK` `{ "ok": true }`

### Profile (Singleton)
- **`GET /api/v1/admin/profile`** → `200 OK` `{ "data": Profile | null }`
- **`PUT /api/v1/admin/profile`** → `200 OK` `{ "data": Profile }` *(updates existing singleton row or inserts one if empty)*
  ```json
  {
    "name": "Deepinder Singh",
    "avatar_url": "https://tetumljensphppsstist.supabase.co/storage/v1/object/public/gallery-images/profile/550e8400.webp"
  }
  ```

### Multipart Image Upload (`gallery-images` Bucket)
- **`POST /api/v1/admin/upload`**
  - **Content-Type:** `multipart/form-data` (send `FormData` without manually setting `Content-Type` so browser sets boundary; include `X-CSRF-Token` header and `credentials: 'include'`).
  - **Form Fields:**
    - `file` *(required)*: Binary image file (`<= 5 MB`). Magic bytes strictly verified as **PNG, JPEG, WebP, or GIF**. SVG, HTML, XML, script polyglots, and executables are rejected with `415 UNSUPPORTED_MEDIA_TYPE`. Client filename is ignored and replaced with `{folder}/{uuid_v4}.{verified_ext}`.
    - `folder` *(optional)*: One of `"profile"` (default), `"gallery"`, `"projects"`, `"certifications"`, `"achievements"`, `"uploads"`.
  - **Response `201 Created`:**
    ```json
    {
      "data": {
        "url": "https://tetumljensphppsstist.supabase.co/storage/v1/object/public/gallery-images/profile/550e8400-e29b-41d4-a716-446655440000.webp",
        "path": "profile/550e8400-e29b-41d4-a716-446655440000.webp",
        "content_type": "image/webp",
        "size": 148290
      }
    }
    ```
