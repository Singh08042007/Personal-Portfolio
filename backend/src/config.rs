use std::{
    env, fmt,
    net::{IpAddr, Ipv4Addr, Ipv6Addr},
    path::Path,
};
use url::Url;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CookieSecureMode {
    Auto,
    True,
    False,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TrustedProxy {
    Exact(IpAddr),
    CidrV4 { network: u32, mask: u32 },
    CidrV6 { network: u128, mask: u128 },
}

pub fn normalize_ip(ip: IpAddr) -> IpAddr {
    match ip {
        IpAddr::V4(v4) => IpAddr::V4(v4),
        IpAddr::V6(v6) => match v6.to_ipv4_mapped() {
            Some(v4) => IpAddr::V4(v4),
            None => IpAddr::V6(v6),
        },
    }
}

impl TrustedProxy {
    pub fn parse(raw: &str) -> Result<Self, String> {
        let trimmed = raw.trim();
        if let Some((addr_part, prefix_part)) = trimmed.split_once('/') {
            let ip: IpAddr = addr_part
                .trim()
                .parse()
                .map_err(|_| format!("Invalid proxy CIDR IP '{addr_part}'"))?;
            let prefix: u32 = prefix_part
                .trim()
                .parse()
                .map_err(|_| format!("Invalid proxy CIDR prefix '{prefix_part}'"))?;

            match normalize_ip(ip) {
                IpAddr::V4(v4) => {
                    if prefix > 32 {
                        return Err(format!("IPv4 CIDR prefix out of range: /{prefix}"));
                    }
                    let mask = if prefix == 0 {
                        0
                    } else {
                        u32::MAX << (32 - prefix)
                    };
                    let network = u32::from(v4) & mask;
                    Ok(TrustedProxy::CidrV4 { network, mask })
                }
                IpAddr::V6(v6) => {
                    if prefix > 128 {
                        return Err(format!("IPv6 CIDR prefix out of range: /{prefix}"));
                    }
                    let mask = if prefix == 0 {
                        0
                    } else {
                        u128::MAX << (128 - prefix)
                    };
                    let network = u128::from(v6) & mask;
                    Ok(TrustedProxy::CidrV6 { network, mask })
                }
            }
        } else {
            let ip: IpAddr = trimmed
                .parse()
                .map_err(|_| format!("Invalid trusted proxy IP '{trimmed}'"))?;
            Ok(TrustedProxy::Exact(normalize_ip(ip)))
        }
    }

    pub fn contains(&self, candidate: IpAddr) -> bool {
        let norm = normalize_ip(candidate);
        match (*self, norm) {
            (TrustedProxy::Exact(expected), actual) => expected == actual,
            (TrustedProxy::CidrV4 { network, mask }, IpAddr::V4(v4)) => {
                (u32::from(v4) & mask) == network
            }
            (TrustedProxy::CidrV6 { network, mask }, IpAddr::V6(v6)) => {
                (u128::from(v6) & mask) == network
            }
            _ => false,
        }
    }
}

pub fn parse_trusted_proxies(raw: &str) -> Result<Vec<TrustedProxy>, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty()
        || matches!(
            trimmed.to_ascii_lowercase().as_str(),
            "none" | "off" | "false" | "0"
        )
    {
        return Ok(Vec::new());
    }

    let mut rules = Vec::new();
    for part in trimmed.split(',') {
        let item = part.trim();
        if item.is_empty() {
            continue;
        }
        let parsed = TrustedProxy::parse(item)?;
        if !rules.contains(&parsed) {
            rules.push(parsed);
        }
    }
    Ok(rules)
}

pub fn default_trusted_proxies() -> Vec<TrustedProxy> {
    vec![
        TrustedProxy::Exact(IpAddr::V4(Ipv4Addr::LOCALHOST)),
        TrustedProxy::Exact(IpAddr::V6(Ipv6Addr::LOCALHOST)),
    ]
}

#[derive(Clone)]
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub supabase_url: String,
    pub supabase_anon_key: String,
    pub supabase_service_role_key: String,
    pub cors_allowed_origins: Vec<String>,
    pub admin_allowed_emails: Vec<String>,
    pub admin_allow_any_auth_user: bool,
    pub cookie_secure: bool,
    pub trusted_proxies: Vec<TrustedProxy>,
}

impl fmt::Debug for AppConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("AppConfig")
            .field("host", &self.host)
            .field("port", &self.port)
            .field("supabase_url", &self.supabase_url)
            .field("supabase_anon_key", &"[REDACTED]")
            .field("supabase_service_role_key", &"[REDACTED]")
            .field("cors_allowed_origins", &self.cors_allowed_origins)
            .field("admin_allowed_emails", &self.admin_allowed_emails)
            .field(
                "admin_allow_any_auth_user",
                &self.admin_allow_any_auth_user,
            )
            .field("cookie_secure", &self.cookie_secure)
            .field("trusted_proxies", &self.trusted_proxies)
            .finish()
    }
}

pub fn load_dotenv_files() {
    let candidates = [".env", "backend/.env", "../.env.local", ".env.local"];
    for candidate in candidates {
        let p = Path::new(candidate);
        if p.is_file() {
            let _ = dotenvy::from_path(p);
        }
    }
}

fn first_non_empty_env(keys: &[&str]) -> Option<String> {
    for key in keys {
        if let Ok(val) = env::var(key) {
            let trimmed = val.trim().to_string();
            if !trimmed.is_empty() {
                return Some(trimmed);
            }
        }
    }
    None
}

pub fn normalize_origin(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim().trim_end_matches('/');
    let parsed = Url::parse(trimmed).map_err(|_| format!("Invalid origin URL: {trimmed}"))?;
    match parsed.scheme() {
        "http" | "https" => {}
        other => return Err(format!("Unsupported origin scheme: {other}")),
    }
    let host = parsed
        .host_str()
        .ok_or_else(|| format!("Origin missing host: {trimmed}"))?;
    let origin = match parsed.port() {
        Some(port) => format!("{}://{}:{}", parsed.scheme(), host.to_ascii_lowercase(), port),
        None => format!("{}://{}", parsed.scheme(), host.to_ascii_lowercase()),
    };
    Ok(origin)
}

impl AppConfig {
    pub fn from_env() -> Result<Self, String> {
        load_dotenv_files();

        let host = first_non_empty_env(&["HOST"]).unwrap_or_else(|| "127.0.0.1".to_string());
        let port = match first_non_empty_env(&["PORT"]) {
            Some(raw) => raw
                .parse::<u16>()
                .map_err(|_| format!("Invalid PORT value: {raw}"))?,
            None => 8080,
        };

        let raw_supabase_url = first_non_empty_env(&["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"])
            .ok_or_else(|| {
                "Missing SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) environment variable"
                    .to_string()
            })?;
        let parsed_url = Url::parse(&raw_supabase_url)
            .map_err(|_| "SUPABASE_URL is not a valid URL".to_string())?;
        if parsed_url.scheme() != "https" && parsed_url.scheme() != "http" {
            return Err("SUPABASE_URL must use https:// or http://".to_string());
        }
        let supabase_url = raw_supabase_url.trim_end_matches('/').to_string();

        let supabase_anon_key =
            first_non_empty_env(&["SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"])
                .ok_or_else(|| {
                    "Missing SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) environment variable"
                        .to_string()
                })?;

        let supabase_service_role_key = first_non_empty_env(&["SUPABASE_SERVICE_ROLE_KEY"])
            .ok_or_else(|| "Missing SUPABASE_SERVICE_ROLE_KEY environment variable".to_string())?;

        let raw_origins = first_non_empty_env(&["CORS_ALLOWED_ORIGINS"])
            .unwrap_or_else(|| "http://localhost:3000,http://127.0.0.1:3000".to_string());

        let mut cors_allowed_origins = Vec::new();
        for part in raw_origins.split(',') {
            let trimmed = part.trim();
            if trimmed.is_empty() {
                continue;
            }
            let normalized = normalize_origin(trimmed)?;
            if !cors_allowed_origins.contains(&normalized) {
                cors_allowed_origins.push(normalized);
            }
        }
        if cors_allowed_origins.iter().any(|o| o == "http://localhost:3000")
            && !cors_allowed_origins.iter().any(|o| o == "http://127.0.0.1:3000")
        {
            cors_allowed_origins.push("http://127.0.0.1:3000".to_string());
        }
        if cors_allowed_origins.is_empty() {
            return Err("CORS_ALLOWED_ORIGINS must contain at least one valid origin".to_string());
        }

        let admin_allowed_emails = first_non_empty_env(&["ADMIN_ALLOWED_EMAILS"])
            .map(|raw| {
                raw.split(',')
                    .map(|e| e.trim().to_ascii_lowercase())
                    .filter(|e| !e.is_empty())
                    .collect::<Vec<_>>()
            })
            .unwrap_or_default();

        let admin_allow_any_auth_user = matches!(
            first_non_empty_env(&["ADMIN_ALLOW_ANY_AUTH_USER"])
                .unwrap_or_else(|| "false".to_string())
                .to_ascii_lowercase()
                .as_str(),
            "true" | "1" | "yes"
        );

        let cookie_mode = match first_non_empty_env(&["COOKIE_SECURE"])
            .unwrap_or_else(|| "auto".to_string())
            .to_ascii_lowercase()
            .as_str()
        {
            "true" | "1" | "yes" => CookieSecureMode::True,
            "false" | "0" | "no" => CookieSecureMode::False,
            "auto" => CookieSecureMode::Auto,
            other => {
                return Err(format!(
                    "Invalid COOKIE_SECURE value '{other}' (expected auto, true, or false)"
                ))
            }
        };

        let cookie_secure = match cookie_mode {
            CookieSecureMode::True => true,
            CookieSecureMode::False => false,
            CookieSecureMode::Auto => cors_allowed_origins
                .iter()
                .all(|origin| origin.starts_with("https://")),
        };

        let trusted_proxies = match env::var("TRUSTED_PROXIES") {
            Ok(raw) => parse_trusted_proxies(&raw)?,
            Err(_) => default_trusted_proxies(),
        };

        Ok(Self {
            host,
            port,
            supabase_url,
            supabase_anon_key,
            supabase_service_role_key,
            cors_allowed_origins,
            admin_allowed_emails,
            admin_allow_any_auth_user,
            cookie_secure,
            trusted_proxies,
        })
    }

    /// Fail-closed admin email check:
    /// - If `ADMIN_ALLOWED_EMAILS` is non-empty, requires a case-insensitive exact match.
    /// - If `ADMIN_ALLOWED_EMAILS` is empty, DENIES all access unless `ADMIN_ALLOW_ANY_AUTH_USER=true`
    ///   was explicitly opted into.
    pub fn is_admin_email_allowed(&self, email: &str) -> bool {
        let normalized = email.trim().to_ascii_lowercase();
        if normalized.is_empty() {
            return false;
        }
        if !self.admin_allowed_emails.is_empty() {
            return self.admin_allowed_emails.iter().any(|e| e == &normalized);
        }
        self.admin_allow_any_auth_user
    }
}
