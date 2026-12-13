use std::{
    collections::{HashMap, VecDeque},
    net::{IpAddr, Ipv4Addr, SocketAddr},
    sync::Mutex,
    time::{Duration, Instant},
};

use axum::{
    body::Body,
    extract::ConnectInfo,
    http::{header, Extensions, HeaderMap, HeaderName, HeaderValue, Request},
    middleware::Next,
    response::Response,
};
use once_cell::sync::Lazy;
use percent_encoding::{utf8_percent_encode, NON_ALPHANUMERIC};
use rand::{rngs::OsRng, RngCore};
use regex::Regex;
use subtle::ConstantTimeEq;
use url::{Host, Url};

use crate::{
    config::{normalize_ip, normalize_origin, TrustedProxy},
    error::AppError,
};

pub const ACCESS_COOKIE: &str = "ds_access_token";
pub const REFRESH_COOKIE: &str = "ds_refresh_token";
pub const CSRF_COOKIE: &str = "ds_csrf_token";
pub const CSRF_HEADER: &str = "x-csrf-token";

pub const JSON_BODY_LIMIT_BYTES: usize = 256 * 1024; // 256 KB
pub const UPLOAD_ROUTE_LIMIT_BYTES: usize = 6 * 1024 * 1024; // 6 MB multipart envelope
pub const MAX_IMAGE_FILE_BYTES: usize = 5 * 1024 * 1024; // 5 MB decoded file bytes

const REFRESH_MAX_AGE_SECS: u64 = 30 * 24 * 60 * 60; // 30 days

static SAFE_ID_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^[A-Za-z0-9_-]{1,64}$").expect("valid SAFE_ID_RE"));
static PAGE_PATH_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^/[A-Za-z0-9/_-]{0,255}$").expect("valid PAGE_PATH_RE"));
static VISITOR_ID_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^[A-Za-z0-9_.:-]{1,128}$").expect("valid VISITOR_ID_RE"));
static DATE_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^\d{4}-\d{2}-\d{2}$").expect("valid DATE_RE"));

// ── Cookies & CSRF Tokens ───────────────────────────────────────────────────

pub fn generate_csrf_token() -> String {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    let mut out = String::with_capacity(64);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(&mut out, "{:02x}", b);
    }
    out
}

pub fn extract_cookie(headers: &HeaderMap, target_name: &str) -> Option<String> {
    for val in headers.get_all(header::COOKIE) {
        let Ok(raw) = val.to_str() else { continue };
        for segment in raw.split(';') {
            let trimmed = segment.trim();
            if let Some((name, value)) = trimmed.split_once('=') {
                if name.trim() == target_name {
                    let v = value.trim().trim_matches('"');
                    if !v.is_empty() {
                        return Some(v.to_string());
                    }
                }
            }
        }
    }
    None
}

fn format_cookie(
    name: &str,
    value: &str,
    max_age_secs: u64,
    http_only: bool,
    secure: bool,
) -> HeaderValue {
    let mut cookie = format!(
        "{name}={value}; Path=/; SameSite=Lax; Max-Age={max_age_secs}"
    );
    if http_only {
        cookie.push_str("; HttpOnly");
    }
    if secure {
        cookie.push_str("; Secure");
    }
    HeaderValue::from_str(&cookie).expect("valid cookie HeaderValue")
}

pub fn build_session_cookies(
    access_token: &str,
    access_expires_in: u64,
    refresh_token: &str,
    csrf_token: &str,
    secure: bool,
) -> [HeaderValue; 3] {
    let access_max_age = access_expires_in.clamp(60, 86_400);
    [
        format_cookie(ACCESS_COOKIE, access_token, access_max_age, true, secure),
        format_cookie(
            REFRESH_COOKIE,
            refresh_token,
            REFRESH_MAX_AGE_SECS,
            true,
            secure,
        ),
        format_cookie(CSRF_COOKIE, csrf_token, REFRESH_MAX_AGE_SECS, false, secure),
    ]
}

pub fn build_csrf_cookie(csrf_token: &str, secure: bool) -> HeaderValue {
    format_cookie(CSRF_COOKIE, csrf_token, REFRESH_MAX_AGE_SECS, false, secure)
}

pub fn build_clear_cookies(secure: bool) -> [HeaderValue; 3] {
    [
        format_cookie(ACCESS_COOKIE, "", 0, true, secure),
        format_cookie(REFRESH_COOKIE, "", 0, true, secure),
        format_cookie(CSRF_COOKIE, "", 0, false, secure),
    ]
}

pub fn is_well_formed_csrf_token(token: &str) -> bool {
    let len = token.len();
    (32..=256).contains(&len)
        && token
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_')
}

/// Constant-time double-submit CSRF verification comparing `ds_csrf_token` cookie and `X-CSRF-Token` header.
pub fn verify_csrf(headers: &HeaderMap) -> Result<(), AppError> {
    let cookie_token = extract_cookie(headers, CSRF_COOKIE)
        .ok_or(AppError::CsrfViolation("Missing CSRF cookie."))?;
    let header_token = headers
        .get(CSRF_HEADER)
        .and_then(|h| h.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or(AppError::CsrfViolation("Missing X-CSRF-Token header."))?;

    if !is_well_formed_csrf_token(&cookie_token) || !is_well_formed_csrf_token(header_token) {
        return Err(AppError::CsrfViolation("Malformed CSRF token."));
    }

    let cookie_bytes = cookie_token.as_bytes();
    let header_bytes = header_token.as_bytes();
    if cookie_bytes.len() != header_bytes.len() {
        return Err(AppError::CsrfViolation("CSRF token verification failed."));
    }

    if bool::from(cookie_bytes.ct_eq(header_bytes)) {
        Ok(())
    } else {
        Err(AppError::CsrfViolation("CSRF token verification failed."))
    }
}

// ── Origin & Referer Verification ───────────────────────────────────────────

pub fn verify_origin(
    headers: &HeaderMap,
    allowed_origins: &[String],
    require_present: bool,
) -> Result<(), AppError> {
    if let Some(origin_val) = headers.get(header::ORIGIN) {
        let raw_origin = origin_val
            .to_str()
            .map_err(|_| AppError::OriginViolation("Invalid Origin header."))?
            .trim();

        if raw_origin.is_empty() || raw_origin.eq_ignore_ascii_case("null") {
            return Err(AppError::OriginViolation("Null or empty Origin rejected."));
        }

        let normalized = normalize_origin(raw_origin)
            .map_err(|_| AppError::OriginViolation("Malformed Origin header."))?;

        if allowed_origins.iter().any(|o| o == &normalized) {
            return Ok(());
        }
        return Err(AppError::OriginViolation(
            "Request origin is not permitted.",
        ));
    }

    if let Some(referer_val) = headers.get(header::REFERER) {
        let raw_referer = referer_val
            .to_str()
            .map_err(|_| AppError::OriginViolation("Invalid Referer header."))?
            .trim();

        let parsed = Url::parse(raw_referer)
            .map_err(|_| AppError::OriginViolation("Malformed Referer header."))?;
        let host = parsed
            .host_str()
            .ok_or(AppError::OriginViolation("Referer missing host."))?;
        let referer_origin = match parsed.port() {
            Some(port) => format!("{}://{}:{}", parsed.scheme(), host.to_ascii_lowercase(), port),
            None => format!("{}://{}", parsed.scheme(), host.to_ascii_lowercase()),
        };

        if allowed_origins.iter().any(|o| o == &referer_origin) {
            return Ok(());
        }
        return Err(AppError::OriginViolation(
            "Request referer origin is not permitted.",
        ));
    }

    if require_present {
        Err(AppError::OriginViolation(
            "Origin or Referer header is required for state-changing requests.",
        ))
    } else {
        Ok(())
    }
}

// ── Identifier, URL, Email & Text Validation ────────────────────────────────

/// Validates a database record ID (UUID or safe alphanumeric/hyphen/underscore, max 64 chars)
/// and returns its percent-encoded representation safe for PostgREST `?id=eq.<encoded>`.
pub fn validate_and_encode_id(raw_id: &str) -> Result<String, AppError> {
    let trimmed = raw_id.trim();
    if !SAFE_ID_RE.is_match(trimmed) {
        return Err(AppError::InvalidId(
            "Invalid identifier format.".to_string(),
        ));
    }
    Ok(utf8_percent_encode(trimmed, NON_ALPHANUMERIC).to_string())
}

/// Validates external/asset URLs allowing ONLY `http://` and `https://` with a non-empty host
/// and no embedded credentials. Rejects `javascript:`, `data:`, `vbscript:`, `file:`, `#`, `//`.
pub fn validate_http_url(raw: &str, field_name: &str) -> Result<String, AppError> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(AppError::Validation(format!(
            "{field_name} is required and must be a valid http(s) URL."
        )));
    }
    if trimmed.len() > 2048 {
        return Err(AppError::Validation(format!(
            "{field_name} exceeds maximum URL length of 2048 characters."
        )));
    }
    if trimmed.chars().any(|c| c.is_control()) {
        return Err(AppError::Validation(format!(
            "{field_name} contains disallowed control characters."
        )));
    }
    if trimmed.starts_with("//") {
        return Err(AppError::Validation(format!(
            "{field_name} must specify an explicit http:// or https:// scheme."
        )));
    }

    let parsed = Url::parse(trimmed).map_err(|_| {
        AppError::Validation(format!("{field_name} must be a valid http:// or https:// URL."))
    })?;

    match parsed.scheme() {
        "http" | "https" => {}
        _ => {
            return Err(AppError::Validation(format!(
                "{field_name} uses a disallowed URL scheme (only http:// and https:// are allowed)."
            )))
        }
    }

    if !parsed.username().is_empty() || parsed.password().is_some() {
        return Err(AppError::Validation(format!(
            "{field_name} must not contain embedded credentials."
        )));
    }

    let is_disallowed = match parsed.host() {
        Some(Host::Domain(domain)) => is_disallowed_domain(domain),
        Some(Host::Ipv4(v4)) => is_disallowed_ipv4(v4),
        Some(Host::Ipv6(v6)) => is_disallowed_ipv6(v6),
        None => true,
    };

    if is_disallowed {
        return Err(AppError::Validation(format!(
            "{field_name} cannot target loopback, private, link-local, or internal network hosts."
        )));
    }

    Ok(parsed.to_string())
}

fn is_disallowed_domain(domain: &str) -> bool {
    let normalized = domain.trim().trim_end_matches('.').to_ascii_lowercase();
    normalized.is_empty()
        || normalized == "localhost"
        || normalized.ends_with(".localhost")
        || normalized.ends_with(".local")
        || normalized.ends_with(".internal")
}

fn is_disallowed_ipv4(v4: Ipv4Addr) -> bool {
    let [a, b, _, _] = v4.octets();
    let is_cgnat = a == 100 && (64..=127).contains(&b);
    v4.is_loopback()
        || v4.is_private()
        || v4.is_link_local()
        || v4.is_unspecified()
        || v4.is_broadcast()
        || v4.is_multicast()
        || is_cgnat
}

fn is_disallowed_ipv6(v6: std::net::Ipv6Addr) -> bool {
    if let Some(mapped) = v6.to_ipv4_mapped() {
        return is_disallowed_ipv4(mapped);
    }
    let segs = v6.segments();
    let is_ula = (segs[0] & 0xfe00) == 0xfc00;
    let is_link_local = (segs[0] & 0xffc0) == 0xfe80;
    v6.is_loopback() || v6.is_unspecified() || v6.is_multicast() || is_ula || is_link_local
}

/// Validates an optional URL field. Blank strings normalize to `None`.
pub fn validate_optional_http_url(
    raw: Option<&str>,
    field_name: &str,
) -> Result<Option<String>, AppError> {
    match raw {
        None => Ok(None),
        Some(s) if s.trim().is_empty() => Ok(None),
        Some(s) => validate_http_url(s, field_name).map(Some),
    }
}

pub fn sanitize_single_line(
    raw: &str,
    field_name: &str,
    min_len: usize,
    max_len: usize,
) -> Result<String, AppError> {
    let cleaned: String = raw.chars().filter(|c| !c.is_control()).collect();
    let trimmed = cleaned.trim().to_string();
    let char_count = trimmed.chars().count();
    if char_count < min_len {
        return Err(AppError::Validation(format!(
            "{field_name} must be at least {min_len} character(s)."
        )));
    }
    if char_count > max_len {
        return Err(AppError::Validation(format!(
            "{field_name} must not exceed {max_len} characters."
        )));
    }
    Ok(trimmed)
}

pub fn sanitize_multiline(
    raw: &str,
    field_name: &str,
    min_len: usize,
    max_len: usize,
) -> Result<String, AppError> {
    let normalized = raw.replace("\r\n", "\n").replace('\r', "\n");
    let cleaned: String = normalized
        .chars()
        .filter(|c| *c == '\n' || *c == '\t' || !c.is_control())
        .collect();
    let trimmed = cleaned.trim().to_string();
    let char_count = trimmed.chars().count();
    if char_count < min_len {
        return Err(AppError::Validation(format!(
            "{field_name} must be at least {min_len} character(s)."
        )));
    }
    if char_count > max_len {
        return Err(AppError::Validation(format!(
            "{field_name} must not exceed {max_len} characters."
        )));
    }
    Ok(trimmed)
}

pub fn sanitize_tech_stack(items: &[String]) -> Result<Vec<String>, AppError> {
    if items.len() > 30 {
        return Err(AppError::Validation(
            "tech_stack cannot contain more than 30 items.".to_string(),
        ));
    }
    let mut out = Vec::with_capacity(items.len());
    for item in items {
        let cleaned: String = item.chars().filter(|c| !c.is_control()).collect();
        let trimmed = cleaned.trim();
        if trimmed.is_empty() {
            continue;
        }
        if trimmed.chars().count() > 64 {
            return Err(AppError::Validation(
                "Each tech_stack entry must be 64 characters or fewer.".to_string(),
            ));
        }
        out.push(trimmed.to_string());
    }
    Ok(out)
}

pub fn validate_email(raw: &str) -> Result<String, AppError> {
    let trimmed = raw.trim();
    if trimmed.len() < 3 || trimmed.len() > 254 {
        return Err(AppError::Validation(
            "Please provide a valid email address.".to_string(),
        ));
    }
    if trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err(AppError::Validation(
            "Email address contains invalid characters.".to_string(),
        ));
    }
    let mut parts = trimmed.split('@');
    let local = parts
        .next()
        .ok_or_else(|| AppError::Validation("Invalid email format.".to_string()))?;
    let domain = parts
        .next()
        .ok_or_else(|| AppError::Validation("Invalid email format.".to_string()))?;
    if parts.next().is_some() {
        return Err(AppError::Validation("Invalid email format.".to_string()));
    }

    if local.is_empty()
        || local.len() > 64
        || local.starts_with('.')
        || local.ends_with('.')
        || local.contains("..")
        || !local.bytes().all(|b| {
            b.is_ascii_alphanumeric()
                || matches!(b, b'.' | b'_' | b'%' | b'+' | b'-')
        })
    {
        return Err(AppError::Validation("Invalid email local part.".to_string()));
    }

    if domain.len() < 4 || !domain.contains('.') {
        return Err(AppError::Validation("Invalid email domain.".to_string()));
    }
    let labels: Vec<&str> = domain.split('.').collect();
    for label in &labels {
        if label.is_empty()
            || label.len() > 63
            || label.starts_with('-')
            || label.ends_with('-')
            || !label
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-')
        {
            return Err(AppError::Validation("Invalid email domain.".to_string()));
        }
    }
    let tld = labels.last().copied().unwrap_or("");
    if tld.len() < 2 || !tld.bytes().all(|b| b.is_ascii_alphabetic()) {
        return Err(AppError::Validation("Invalid email top-level domain.".to_string()));
    }

    Ok(trimmed.to_ascii_lowercase())
}

pub fn validate_date_string(raw: &str, field_name: &str) -> Result<String, AppError> {
    let cleaned = sanitize_single_line(raw, field_name, 4, 32)?;
    // Accept ISO YYYY-MM-DD as well as existing formatted year/date strings without control chars
    if DATE_RE.is_match(&cleaned)
        || cleaned
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '/' | ' ' | ','))
    {
        Ok(cleaned)
    } else {
        Err(AppError::Validation(format!(
            "{field_name} must be a valid date (e.g. YYYY-MM-DD)."
        )))
    }
}

pub fn validate_project_category(raw: Option<&str>) -> Result<Option<String>, AppError> {
    let Some(s) = raw else {
        return Ok(None);
    };
    let trimmed = s.trim().to_ascii_lowercase();
    if trimmed.is_empty() {
        return Ok(None);
    }
    match trimmed.as_str() {
        "flagship" | "hackathon" | "small" => Ok(Some(trimmed)),
        _ => Err(AppError::Validation(
            "category must be one of: flagship, hackathon, small.".to_string(),
        )),
    }
}

pub fn validate_page_path(raw: &str) -> Result<String, AppError> {
    let trimmed = raw.trim();
    if trimmed.is_empty()
        || !PAGE_PATH_RE.is_match(trimmed)
        || trimmed.contains("..")
        || trimmed.contains("//")
    {
        return Err(AppError::Validation(
            "Invalid page_path format.".to_string(),
        ));
    }
    Ok(trimmed.to_string())
}

pub fn validate_visitor_id(raw: Option<&str>) -> Result<String, AppError> {
    match raw.map(str::trim).filter(|s| !s.is_empty()) {
        None => Ok("anonymous".to_string()),
        Some(v) => {
            if VISITOR_ID_RE.is_match(v) {
                Ok(v.to_string())
            } else {
                Err(AppError::Validation(
                    "Invalid visitor_id format.".to_string(),
                ))
            }
        }
    }
}

pub fn validate_upload_folder(raw: Option<&str>) -> Result<&'static str, AppError> {
    match raw.map(str::trim).filter(|s| !s.is_empty()) {
        None => Ok("profile"),
        Some(folder) => match folder.to_ascii_lowercase().as_str() {
            "profile" => Ok("profile"),
            "gallery" => Ok("gallery"),
            "projects" => Ok("projects"),
            "certifications" => Ok("certifications"),
            "achievements" => Ok("achievements"),
            "uploads" => Ok("uploads"),
            _ => Err(AppError::Validation(
                "Unsupported upload folder.".to_string(),
            )),
        },
    }
}

// ── Magic-Byte Image Upload Verification ────────────────────────────────────

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum VerifiedImageKind {
    Png,
    Jpeg,
    Webp,
    Gif,
}

impl VerifiedImageKind {
    pub fn mime_type(self) -> &'static str {
        match self {
            VerifiedImageKind::Png => "image/png",
            VerifiedImageKind::Jpeg => "image/jpeg",
            VerifiedImageKind::Webp => "image/webp",
            VerifiedImageKind::Gif => "image/gif",
        }
    }

    pub fn extension(self) -> &'static str {
        match self {
            VerifiedImageKind::Png => "png",
            VerifiedImageKind::Jpeg => "jpg",
            VerifiedImageKind::Webp => "webp",
            VerifiedImageKind::Gif => "gif",
        }
    }
}

/// Validates decoded upload bytes using strict magic-byte signatures (PNG, JPEG, WebP, GIF),
/// enforces <= 5 MB size, and blocks SVG/HTML/XML/script/executable payloads & polyglots.
pub fn validate_image_upload(bytes: &[u8]) -> Result<VerifiedImageKind, AppError> {
    if bytes.is_empty() {
        return Err(AppError::Validation("Uploaded file is empty.".to_string()));
    }
    if bytes.len() > MAX_IMAGE_FILE_BYTES {
        return Err(AppError::PayloadTooLarge(
            "Image exceeds maximum allowed size of 5 MB.",
        ));
    }

    // Scan leading & trailing windows for markup/script/SVG polyglots or executables
    let head_len = bytes.len().min(4096);
    let head_lower = String::from_utf8_lossy(&bytes[..head_len]).to_ascii_lowercase();
    let tail_start = bytes.len().saturating_sub(512);
    let tail_lower = if tail_start > 0 {
        String::from_utf8_lossy(&bytes[tail_start..]).to_ascii_lowercase()
    } else {
        String::new()
    };
    for forbidden in [
        "<svg",
        "<!doctype",
        "<html",
        "<script",
        "<?xml",
        "<?php",
        "<iframe",
    ] {
        if head_lower.contains(forbidden) || tail_lower.contains(forbidden) {
            return Err(AppError::UnsupportedMediaType(
                "SVG, HTML, XML, and script uploads are not allowed.",
            ));
        }
    }

    if bytes.len() >= 8 && bytes[..8] == [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A] {
        return Ok(VerifiedImageKind::Png);
    }

    if bytes.len() >= 3 && bytes[..3] == [0xFF, 0xD8, 0xFF] {
        return Ok(VerifiedImageKind::Jpeg);
    }

    if bytes.len() >= 6 && (&bytes[..6] == b"GIF87a" || &bytes[..6] == b"GIF89a") {
        return Ok(VerifiedImageKind::Gif);
    }

    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        return Ok(VerifiedImageKind::Webp);
    }

    Err(AppError::UnsupportedMediaType(
        "Unsupported file format. Only PNG, JPEG, WebP, and GIF images are allowed.",
    ))
}

// ── Per-IP Sliding Window Rate Limiter ──────────────────────────────────────

pub struct SlidingWindowRateLimiter {
    max_requests: usize,
    window: Duration,
    buckets: Mutex<HashMap<IpAddr, VecDeque<Instant>>>,
}

impl SlidingWindowRateLimiter {
    pub fn new(max_requests: usize, window: Duration) -> Self {
        Self {
            max_requests,
            window,
            buckets: Mutex::new(HashMap::new()),
        }
    }

    pub fn check(&self, ip: IpAddr) -> Result<(), AppError> {
        self.check_at(ip, Instant::now())
    }

    pub fn check_at(&self, ip: IpAddr, now: Instant) -> Result<(), AppError> {
        let mut map = self
            .buckets
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());

        // Opportunistic GC to prevent unbounded growth across long uptimes
        if map.len() > 4096 {
            let window = self.window;
            map.retain(|_, q| {
                while let Some(&front) = q.front() {
                    if now.saturating_duration_since(front) >= window {
                        q.pop_front();
                    } else {
                        break;
                    }
                }
                !q.is_empty()
            });
        }

        let queue = map.entry(ip).or_default();
        while let Some(&front) = queue.front() {
            if now.saturating_duration_since(front) >= self.window {
                queue.pop_front();
            } else {
                break;
            }
        }

        if queue.len() >= self.max_requests {
            let oldest = queue.front().copied().unwrap_or(now);
            let elapsed = now.saturating_duration_since(oldest);
            let remaining = self.window.saturating_sub(elapsed);
            let retry_after_secs = remaining.as_secs().max(1);
            return Err(AppError::RateLimited { retry_after_secs });
        }

        queue.push_back(now);
        Ok(())
    }
}

pub struct RateLimiters {
    pub login: SlidingWindowRateLimiter,
    pub session: SlidingWindowRateLimiter,
    pub contact: SlidingWindowRateLimiter,
    pub analytics: SlidingWindowRateLimiter,
    pub admin: SlidingWindowRateLimiter,
}

impl RateLimiters {
    pub fn new() -> Self {
        Self {
            login: SlidingWindowRateLimiter::new(5, Duration::from_secs(60)),
            session: SlidingWindowRateLimiter::new(30, Duration::from_secs(60)),
            contact: SlidingWindowRateLimiter::new(5, Duration::from_secs(600)),
            analytics: SlidingWindowRateLimiter::new(60, Duration::from_secs(60)),
            admin: SlidingWindowRateLimiter::new(120, Duration::from_secs(60)),
        }
    }
}

impl Default for RateLimiters {
    fn default() -> Self {
        Self::new()
    }
}

fn is_trusted_proxy_ip(ip: IpAddr, trusted_proxies: &[TrustedProxy]) -> bool {
    trusted_proxies.iter().any(|rule| rule.contains(ip))
}

/// Extracts the effective client IP for per-IP rate limiting:
/// - Only inspects `X-Forwarded-For` / `X-Real-IP` when the socket peer IP itself is in
///   `trusted_proxies` (default `127.0.0.1, ::1` for the local Next.js `rewrites()` proxy).
/// - When trusted, walks `X-Forwarded-For` from RIGHT to LEFT and returns the right-most
///   untrusted IP (ignoring any spoofed left-most entries prepended by the remote client).
/// - Falls back to `X-Real-IP` (when `X-Forwarded-For` is absent) and then to `peer_ip`.
/// - When the socket peer is NOT in `trusted_proxies`, forwarded headers are completely ignored.
pub fn extract_client_ip(
    headers: &HeaderMap,
    extensions: &Extensions,
    trusted_proxies: &[TrustedProxy],
) -> IpAddr {
    let peer_ip = extensions
        .get::<ConnectInfo<SocketAddr>>()
        .map(|ConnectInfo(addr)| normalize_ip(addr.ip()))
        .unwrap_or(IpAddr::V4(Ipv4Addr::LOCALHOST));

    if !is_trusted_proxy_ip(peer_ip, trusted_proxies) {
        return peer_ip;
    }

    let mut xff_tokens: Vec<&str> = Vec::new();
    for val in headers.get_all("x-forwarded-for") {
        if let Ok(raw) = val.to_str() {
            for part in raw.split(',') {
                let trimmed = part.trim();
                if !trimmed.is_empty() {
                    xff_tokens.push(trimmed);
                }
            }
        }
    }

    if !xff_tokens.is_empty() {
        let mut last_trusted_seen: Option<IpAddr> = None;
        let mut malformed_encountered = false;

        for token in xff_tokens.iter().rev() {
            match token.parse::<IpAddr>() {
                Ok(parsed) => {
                    let candidate = normalize_ip(parsed);
                    if !is_trusted_proxy_ip(candidate, trusted_proxies) {
                        return candidate;
                    }
                    last_trusted_seen = Some(candidate);
                }
                Err(_) => {
                    // Never skip leftward past a malformed token appended or injected on the right
                    malformed_encountered = true;
                    break;
                }
            }
        }

        if !malformed_encountered {
            if let Some(trusted_client) = last_trusted_seen {
                return trusted_client;
            }
        }
    }

    if let Some(real_ip) = headers.get("x-real-ip").and_then(|h| h.to_str().ok()) {
        if let Ok(ip) = real_ip.trim().parse::<IpAddr>() {
            return normalize_ip(ip);
        }
    }

    peer_ip
}

// ── Security Response Headers Middleware ────────────────────────────────────

pub async fn security_headers_middleware(req: Request<Body>, next: Next) -> Response {
    let path = req.uri().path().to_string();
    let is_sensitive_route =
        path.starts_with("/api/v1/auth") || path.starts_with("/api/v1/admin");

    let mut res = next.run(req).await;
    let headers = res.headers_mut();

    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(header::X_FRAME_OPTIONS, HeaderValue::from_static("DENY"));
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("strict-origin-when-cross-origin"),
    );
    headers.insert(
        HeaderName::from_static("x-xss-protection"),
        HeaderValue::from_static("0"),
    );
    headers.insert(
        HeaderName::from_static("permissions-policy"),
        HeaderValue::from_static("camera=(), microphone=(), geolocation=()"),
    );
    headers.insert(
        HeaderName::from_static("content-security-policy"),
        HeaderValue::from_static("default-src 'none'; frame-ancestors 'none'"),
    );
    headers.insert(
        HeaderName::from_static("cross-origin-resource-policy"),
        HeaderValue::from_static("same-site"),
    );

    if is_sensitive_route {
        headers.insert(
            header::CACHE_CONTROL,
            HeaderValue::from_static("no-store, no-cache, must-revalidate, private"),
        );
        headers.insert(header::PRAGMA, HeaderValue::from_static("no-cache"));
    }

    res
}

// ── Unit Tests ──────────────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderMap;

    #[test]
    fn rejects_xss_and_unsafe_url_schemes() {
        assert!(validate_http_url("javascript:alert(1)", "live_url").is_err());
        assert!(validate_http_url("JAVASCRIPT:alert(document.cookie)", "live_url").is_err());
        assert!(validate_http_url("data:text/html,<script>alert(1)</script>", "image_url").is_err());
        assert!(validate_http_url("vbscript:msgbox(1)", "live_url").is_err());
        assert!(validate_http_url("file:///etc/passwd", "image_url").is_err());
        assert!(validate_http_url("//evil.example.com/payload.js", "image_url").is_err());
        assert!(validate_http_url("#", "live_url").is_err());
        assert!(validate_http_url("https://user:pass@example.com/img.png", "image_url").is_err());

        // Valid HTTP/HTTPS URLs succeed
        assert!(validate_http_url("https://github.com/Singh08042007", "github_url").is_ok());
        assert!(validate_http_url(
            "https://tetumljensphppsstist.supabase.co/storage/v1/object/public/gallery-images/profile/abc.webp",
            "avatar_url"
        )
        .is_ok());

        // Empty optional URLs normalize to None
        assert_eq!(
            validate_optional_http_url(Some("   "), "live_url").unwrap(),
            None
        );
    }

    #[test]
    fn blocks_postgrest_filter_injection_in_ids() {
        // PostgREST operator/filter injection payloads
        assert!(validate_and_encode_id("1,id.neq.0").is_err());
        assert!(validate_and_encode_id("1)&or=(id.gt.0").is_err());
        assert!(validate_and_encode_id("abc.def").is_err());
        assert!(validate_and_encode_id("*").is_err());
        assert!(validate_and_encode_id("../etc/passwd").is_err());
        assert!(validate_and_encode_id("123 456").is_err());
        assert!(validate_and_encode_id("").is_err());
        assert!(validate_and_encode_id(&"a".repeat(65)).is_err());

        // Valid UUID and safe IDs pass and are percent-encoded
        let uuid = "550e8400-e29b-41d4-a716-446655440000";
        let encoded = validate_and_encode_id(uuid).unwrap();
        assert!(!encoded.contains('.'));
        assert!(!encoded.contains(','));
        assert!(encoded.contains("550e8400"));
    }

    #[test]
    fn enforces_constant_time_csrf_matching() {
        let token = generate_csrf_token();
        assert_eq!(token.len(), 64);

        let mut ok_headers = HeaderMap::new();
        ok_headers.insert(
            header::COOKIE,
            HeaderValue::from_str(&format!("ds_access_token=abc; {CSRF_COOKIE}={token}")).unwrap(),
        );
        ok_headers.insert(CSRF_HEADER, HeaderValue::from_str(&token).unwrap());
        assert!(verify_csrf(&ok_headers).is_ok());

        // Mismatched token of identical length fails
        let mut bad_token = token.clone();
        bad_token.replace_range(0..1, if &token[0..1] == "a" { "b" } else { "a" });
        let mut mismatch_headers = ok_headers.clone();
        mismatch_headers.insert(CSRF_HEADER, HeaderValue::from_str(&bad_token).unwrap());
        assert!(verify_csrf(&mismatch_headers).is_err());

        // Missing header fails
        let mut no_header = HeaderMap::new();
        no_header.insert(
            header::COOKIE,
            HeaderValue::from_str(&format!("{CSRF_COOKIE}={token}")).unwrap(),
        );
        assert!(verify_csrf(&no_header).is_err());

        // Too-short token fails
        let mut short_headers = HeaderMap::new();
        short_headers.insert(
            header::COOKIE,
            HeaderValue::from_static("ds_csrf_token=shorttoken"),
        );
        short_headers.insert(CSRF_HEADER, HeaderValue::from_static("shorttoken"));
        assert!(verify_csrf(&short_headers).is_err());
    }

    #[test]
    fn enforces_origin_and_referer_allowlist() {
        let allowed = vec![
            "http://localhost:3000".to_string(),
            "https://deepindersingh.dev".to_string(),
        ];

        let mut good = HeaderMap::new();
        good.insert(
            header::ORIGIN,
            HeaderValue::from_static("http://localhost:3000"),
        );
        assert!(verify_origin(&good, &allowed, true).is_ok());

        let mut good_referer = HeaderMap::new();
        good_referer.insert(
            header::REFERER,
            HeaderValue::from_static("https://deepindersingh.dev/admin?tab=projects"),
        );
        assert!(verify_origin(&good_referer, &allowed, true).is_ok());

        let mut evil = HeaderMap::new();
        evil.insert(
            header::ORIGIN,
            HeaderValue::from_static("https://attacker.example"),
        );
        assert!(verify_origin(&evil, &allowed, true).is_err());

        let mut null_origin = HeaderMap::new();
        null_origin.insert(header::ORIGIN, HeaderValue::from_static("null"));
        assert!(verify_origin(&null_origin, &allowed, true).is_err());

        let empty = HeaderMap::new();
        assert!(verify_origin(&empty, &allowed, true).is_err());
        assert!(verify_origin(&empty, &allowed, false).is_ok());
    }

    #[test]
    fn validates_magic_bytes_and_blocks_svg_html_and_oversized_uploads() {
        // Valid PNG
        let png = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00];
        assert_eq!(validate_image_upload(&png).unwrap(), VerifiedImageKind::Png);

        // Valid JPEG
        let jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10];
        assert_eq!(
            validate_image_upload(&jpeg).unwrap(),
            VerifiedImageKind::Jpeg
        );

        // Valid WebP
        let webp = b"RIFF\x24\x00\x00\x00WEBPVP8 ";
        assert_eq!(
            validate_image_upload(webp).unwrap(),
            VerifiedImageKind::Webp
        );

        // Valid GIF
        let gif = b"GIF89a\x01\x00\x01\x00";
        assert_eq!(validate_image_upload(gif).unwrap(), VerifiedImageKind::Gif);

        // Reject SVG
        let svg = br#"<?xml version="1.0"?><svg onload="alert(1)" xmlns="http://www.w3.org/2000/svg"></svg>"#;
        assert!(validate_image_upload(svg).is_err());

        // Reject GIF-header XSS polyglot containing <script>
        let polyglot = b"GIF89a<!--><script>alert(1)</script>";
        assert!(validate_image_upload(polyglot).is_err());

        // Reject HTML & Windows PE executable
        assert!(validate_image_upload(b"<!DOCTYPE html><html><body>xss</body></html>").is_err());
        assert!(validate_image_upload(b"MZ\x90\x00\x03\x00\x00\x00").is_err());

        // Reject > 5MB payload
        let mut oversized = vec![0u8; MAX_IMAGE_FILE_BYTES + 1];
        oversized[..8].copy_from_slice(&png[..8]);
        assert!(matches!(
            validate_image_upload(&oversized),
            Err(AppError::PayloadTooLarge(_))
        ));
    }

    #[test]
    fn sliding_window_rate_limiter_enforces_quota_and_recovers() {
        let limiter = SlidingWindowRateLimiter::new(3, Duration::from_secs(60));
        let ip: IpAddr = "203.0.113.42".parse().unwrap();
        let t0 = Instant::now();

        assert!(limiter.check_at(ip, t0).is_ok());
        assert!(limiter.check_at(ip, t0 + Duration::from_secs(10)).is_ok());
        assert!(limiter.check_at(ip, t0 + Duration::from_secs(20)).is_ok());

        // 4th request within 60s window is blocked
        let fourth = limiter.check_at(ip, t0 + Duration::from_secs(30));
        assert!(matches!(
            fourth,
            Err(AppError::RateLimited {
                retry_after_secs: 30
            })
        ));

        // After 61s from t0, oldest slot expires so next request succeeds
        assert!(limiter.check_at(ip, t0 + Duration::from_secs(61)).is_ok());
    }

    #[test]
    fn validates_emails_and_paths() {
        assert_eq!(
            validate_email("  Deepinder.Singh+beta@Zanqir.ai ").unwrap(),
            "deepinder.singh+beta@zanqir.ai"
        );
        assert!(validate_email("not-an-email").is_err());
        assert!(validate_email("bad@domain").is_err());
        assert!(validate_email("header\r\ninjection@example.com").is_err());

        assert_eq!(validate_page_path("/archive").unwrap(), "/archive");
        assert!(validate_page_path("archive").is_err());
        assert!(validate_page_path("/../../etc/passwd").is_err());
        assert!(validate_page_path("/path?query=1").is_err());
    }

    #[test]
    fn proxy_aware_client_ip_ignores_untrusted_peers_and_spoofed_leftmost_xff() {
        use crate::config::{default_trusted_proxies, parse_trusted_proxies};

        let loopback_proxies = default_trusted_proxies(); // 127.0.0.1, ::1

        // 1. Direct untrusted peer sending spoofed X-Forwarded-For & X-Real-IP -> completely ignored
        let mut untrusted_ext = Extensions::new();
        let attacker_peer: SocketAddr = "198.51.100.77:54321".parse().unwrap();
        untrusted_ext.insert(ConnectInfo(attacker_peer));

        let mut spoofed_headers = HeaderMap::new();
        spoofed_headers.insert(
            "x-forwarded-for",
            HeaderValue::from_static("203.0.113.1, 203.0.113.2"),
        );
        spoofed_headers.insert("x-real-ip", HeaderValue::from_static("203.0.113.3"));

        assert_eq!(
            extract_client_ip(&spoofed_headers, &untrusted_ext, &loopback_proxies),
            "198.51.100.77".parse::<IpAddr>().unwrap()
        );

        // 2. Trusted loopback peer (Next.js rewrites proxy) with spoofed left-most XFF entries:
        //    takes the RIGHT-MOST untrusted entry appended by the proxy, so rotating left-most
        //    spoofed IPs cannot evade the rate-limit bucket.
        let mut trusted_ext = Extensions::new();
        trusted_ext.insert(ConnectInfo("127.0.0.1:51234".parse::<SocketAddr>().unwrap()));

        let mut xff_a = HeaderMap::new();
        xff_a.insert(
            "x-forwarded-for",
            HeaderValue::from_static("1.1.1.1, 198.51.100.42"),
        );
        let mut xff_b = HeaderMap::new();
        xff_b.insert(
            "x-forwarded-for",
            HeaderValue::from_static("8.8.8.8, 9.9.9.9, 198.51.100.42"),
        );

        let ip_a = extract_client_ip(&xff_a, &trusted_ext, &loopback_proxies);
        let ip_b = extract_client_ip(&xff_b, &trusted_ext, &loopback_proxies);
        assert_eq!(ip_a, "198.51.100.42".parse::<IpAddr>().unwrap());
        assert_eq!(ip_a, ip_b);

        // 3. Multi-hop trusted proxy chain (CIDR 10.0.0.0/8 + loopback) skips trusted hops on right
        let multi_hop = parse_trusted_proxies("127.0.0.1, ::1, 10.0.0.0/8").unwrap();
        let mut multi_headers = HeaderMap::new();
        multi_headers.insert(
            "x-forwarded-for",
            HeaderValue::from_static("4.4.4.4, 203.0.113.88, 10.12.34.56"),
        );
        assert_eq!(
            extract_client_ip(&multi_headers, &trusted_ext, &multi_hop),
            "203.0.113.88".parse::<IpAddr>().unwrap()
        );

        // 4. Malformed right-most XFF token never skips leftward to a spoofed IP
        let mut malformed = HeaderMap::new();
        malformed.insert(
            "x-forwarded-for",
            HeaderValue::from_static("1.2.3.4, garbage_token"),
        );
        assert_eq!(
            extract_client_ip(&malformed, &trusted_ext, &loopback_proxies),
            "127.0.0.1".parse::<IpAddr>().unwrap()
        );

        // 5. Fallback to X-Real-IP when X-Forwarded-For is absent from trusted proxy
        let mut real_only = HeaderMap::new();
        real_only.insert("x-real-ip", HeaderValue::from_static("203.0.113.55"));
        assert_eq!(
            extract_client_ip(&real_only, &trusted_ext, &loopback_proxies),
            "203.0.113.55".parse::<IpAddr>().unwrap()
        );
    }

    #[test]
    fn blocks_private_loopback_imds_urls_and_trailing_script_polyglots() {
        assert!(validate_http_url("http://127.0.0.1:8080/api", "image_url").is_err());
        assert!(validate_http_url("http://localhost:3000/admin", "live_url").is_err());
        assert!(validate_http_url("http://169.254.169.254/latest/meta-data", "live_url").is_err());
        assert!(validate_http_url("http://10.0.0.5/internal", "live_url").is_err());
        assert!(validate_http_url("http://192.168.1.10/img.png", "image_url").is_err());
        assert!(validate_http_url("http://[::1]:8080/", "live_url").is_err());
        assert!(validate_http_url("https://metadata.google.internal/compute", "live_url").is_err());

        // Trailing-bytes `<script>` injection appended to valid PNG header fails
        let mut polyglot = vec![0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
        polyglot.extend_from_slice(&[0u8; 600]);
        polyglot.extend_from_slice(b"<script>alert(1)</script>");
        assert!(validate_image_upload(&polyglot).is_err());
    }
}
