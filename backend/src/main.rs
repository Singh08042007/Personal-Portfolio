use std::{net::SocketAddr, sync::Arc};

use tokio::net::TcpListener;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

mod config;
mod error;
mod models;
mod routes;
mod security;
mod supabase;

use config::AppConfig;
use routes::{build_router, AppState};
use security::RateLimiters;
use supabase::SupabaseClient;

#[tokio::main]
async fn main() {
    tracing_subscriber::registry()
        .with(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("portfolio_backend=info,tower_http=info")),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let cfg = match AppConfig::from_env() {
        Ok(c) => c,
        Err(err) => {
            tracing::error!("Configuration error: {err}");
            std::process::exit(1);
        }
    };

    if !cfg.admin_allowed_emails.is_empty() {
        tracing::info!(
            allowlist_count = cfg.admin_allowed_emails.len(),
            "ADMIN_ALLOWED_EMAILS allowlist active (fail-closed)"
        );
    } else if cfg.admin_allow_any_auth_user {
        tracing::warn!(
            "SECURITY WARNING: ADMIN_ALLOW_ANY_AUTH_USER=true with empty ADMIN_ALLOWED_EMAILS; any authenticated Supabase Auth user is permitted"
        );
    } else {
        tracing::error!(
            "ADMIN_ALLOWED_EMAILS is empty! Failing closed: all admin logins and /api/v1/admin/* requests will be denied until ADMIN_ALLOWED_EMAILS is configured"
        );
    }

    let supabase = match SupabaseClient::new(&cfg) {
        Ok(client) => client,
        Err(err) => {
            tracing::error!("Failed to initialize Supabase client: {err}");
            std::process::exit(1);
        }
    };

    let bind_addr: SocketAddr = format!("{}:{}", cfg.host, cfg.port)
        .parse()
        .unwrap_or_else(|_| SocketAddr::from(([0, 0, 0, 0], cfg.port)));

    let state = AppState {
        config: Arc::new(cfg),
        supabase: Arc::new(supabase),
        rate_limiters: Arc::new(RateLimiters::new()),
    };

    let app = build_router(state);

    let listener = match TcpListener::bind(bind_addr).await {
        Ok(l) => l,
        Err(err) => {
            tracing::error!(%bind_addr, "Failed to bind TCP listener: {err}");
            std::process::exit(1);
        }
    };

    tracing::info!(%bind_addr, "Portfolio Rust API backend listening");

    if let Err(err) = axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(shutdown_signal())
    .await
    {
        tracing::error!("Server exited with error: {err}");
    }
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("Shutdown signal received; draining connections");
}

#[cfg(test)]
mod router_tests {
    use super::*;
    use axum::{
        body::{to_bytes, Body},
        http::{header, Request, StatusCode},
    };
    use tower::ServiceExt;

    fn test_state() -> AppState {
        let cfg = AppConfig {
            host: "127.0.0.1".to_string(),
            port: 8080,
            supabase_url: "https://example.supabase.co".to_string(),
            supabase_anon_key: "test-anon-key".to_string(),
            supabase_service_role_key: "test-service-role-key".to_string(),
            cors_allowed_origins: vec!["http://localhost:3000".to_string()],
            admin_allowed_emails: vec!["admin@zanqir.ai".to_string()],
            admin_allow_any_auth_user: false,
            cookie_secure: false,
            trusted_proxies: config::default_trusted_proxies(),
        };
        let supabase = SupabaseClient::new(&cfg).unwrap();
        AppState {
            config: Arc::new(cfg),
            supabase: Arc::new(supabase),
            rate_limiters: Arc::new(RateLimiters::new()),
        }
    }

    #[tokio::test]
    async fn health_endpoint_sets_security_headers() {
        let app = build_router(test_state());
        let res = app
            .oneshot(
                Request::builder()
                    .uri("/api/v1/health")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(res.status(), StatusCode::OK);
        assert_eq!(
            res.headers().get(header::X_CONTENT_TYPE_OPTIONS).unwrap(),
            "nosniff"
        );
        assert_eq!(res.headers().get(header::X_FRAME_OPTIONS).unwrap(), "DENY");
        assert_eq!(
            res.headers().get(header::REFERRER_POLICY).unwrap(),
            "strict-origin-when-cross-origin"
        );
    }

    #[tokio::test]
    async fn admin_routes_block_unauthenticated_and_missing_csrf_with_no_store() {
        let app = build_router(test_state());

        // GET /api/v1/admin/overview without cookie -> 401 + Cache-Control: no-store
        let get_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/admin/overview")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(get_res.status(), StatusCode::UNAUTHORIZED);
        let cc = get_res
            .headers()
            .get(header::CACHE_CONTROL)
            .unwrap()
            .to_str()
            .unwrap();
        assert!(cc.contains("no-store"));

        // POST /api/v1/admin/projects with disallowed Origin -> 403 ORIGIN_FORBIDDEN
        let bad_origin_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/projects")
                    .header(header::ORIGIN, "https://evil.example")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from("{}"))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(bad_origin_res.status(), StatusCode::FORBIDDEN);

        // POST /api/v1/admin/projects with valid Origin but missing CSRF -> 403 CSRF_FORBIDDEN
        let no_csrf_res = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/projects")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from("{}"))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(no_csrf_res.status(), StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn session_endpoint_returns_unauthenticated_when_cookie_missing() {
        let app = build_router(test_state());
        let res = app
            .oneshot(
                Request::builder()
                    .uri("/api/v1/auth/session")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);
        assert!(res
            .headers()
            .get(header::CACHE_CONTROL)
            .unwrap()
            .to_str()
            .unwrap()
            .contains("no-store"));

        let body_bytes = to_bytes(res.into_body(), 16 * 1024).await.unwrap();
        let json_val: serde_json::Value = serde_json::from_slice(&body_bytes).unwrap();
        assert_eq!(json_val["authenticated"], false);
        assert!(json_val["user"].is_null());
    }

    #[tokio::test]
    async fn contact_honeypot_short_circuits_without_upstream_write() {
        let app = build_router(test_state());
        let res = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/contact")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"name":"Spam Bot","email":"bot@spam.test","message":"Buy links","website":"https://spambot.test"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();

        // Returns 200 OK immediately without calling example.supabase.co
        assert_eq!(res.status(), StatusCode::OK);
        let body_bytes = to_bytes(res.into_body(), 16 * 1024).await.unwrap();
        let json_val: serde_json::Value = serde_json::from_slice(&body_bytes).unwrap();
        assert_eq!(json_val["ok"], true);
    }

    #[tokio::test]
    async fn contact_and_login_rate_limits_enforce_429_and_retry_after() {
        let app = build_router(test_state());

        // 5 honeypot requests succeed, 6th within 600s returns 429 Too Many Requests
        for _ in 0..5 {
            let ok_res = app
                .clone()
                .oneshot(
                    Request::builder()
                        .method("POST")
                        .uri("/api/v1/contact")
                        .header(header::CONTENT_TYPE, "application/json")
                        .body(Body::from(
                            r#"{"name":"Bot","email":"b@example.com","message":"hi","hp":"trap"}"#,
                        ))
                        .unwrap(),
                )
                .await
                .unwrap();
            assert_eq!(ok_res.status(), StatusCode::OK);
        }

        let limited_res = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/contact")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"name":"Bot","email":"b@example.com","message":"hi","hp":"trap"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();

        assert_eq!(limited_res.status(), StatusCode::TOO_MANY_REQUESTS);
        assert!(limited_res.headers().contains_key(header::RETRY_AFTER));
    }

    #[tokio::test]
    async fn enforces_256kb_json_body_limit_and_blocks_fake_project_view_ids() {
        let app = build_router(test_state());

        // > 256 KB JSON payload rejected with 413 Payload Too Large
        let huge_msg = "x".repeat(300 * 1024);
        let payload = format!(
            r#"{{"name":"Test","email":"t@example.com","message":"{huge_msg}"}}"#
        );
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/contact")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(payload))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::PAYLOAD_TOO_LARGE);

        // Dummy `default-1` project view ID rejected with 400 Bad Request
        let pv_res = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/analytics/project-view")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(r#"{"project_id":"default-1"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(pv_res.status(), StatusCode::BAD_REQUEST);
    }

    #[test]
    fn app_config_debug_redacts_supabase_keys() {
        let state = test_state();
        let debug_output = format!("{:?}", state.config);
        assert!(!debug_output.contains("test-anon-key"));
        assert!(!debug_output.contains("test-service-role-key"));
        assert!(debug_output.contains("[REDACTED]"));
    }

    async fn spawn_mock_supabase() -> String {
        use axum::{
            body::Bytes,
            extract::{DefaultBodyLimit, Path as AxumPath},
            http::HeaderMap,
            response::IntoResponse,
            routing::{get, post},
            Json, Router,
        };
        use serde_json::{json, Value};

        let mock = Router::new()
            .route(
                "/auth/v1/token",
                post(|Json(body): Json<Value>| async move {
                    let email = body
                        .get("email")
                        .and_then(|v| v.as_str())
                        .unwrap_or("admin@zanqir.ai");
                    (
                        StatusCode::OK,
                        Json(json!({
                            "access_token": format!("tok-for-{email}"),
                            "refresh_token": "refresh-tok-123",
                            "expires_in": 3600,
                            "user": {
                                "id": "user-uuid-1",
                                "email": email
                            }
                        })),
                    )
                }),
            )
            .route(
                "/auth/v1/user",
                get(|headers: HeaderMap| async move {
                    let auth = headers
                        .get(header::AUTHORIZATION)
                        .and_then(|v| v.to_str().ok())
                        .unwrap_or("");
                    if auth == "Bearer tok-for-admin@zanqir.ai" {
                        (
                            StatusCode::OK,
                            Json(json!({
                                "id": "user-uuid-1",
                                "email": "admin@zanqir.ai"
                            })),
                        )
                            .into_response()
                    } else {
                        StatusCode::UNAUTHORIZED.into_response()
                    }
                }),
            )
            .route(
                "/auth/v1/logout",
                post(|| async { StatusCode::NO_CONTENT }),
            )
            // Simulate a Supabase project whose `projects` table lacks the optional `category` column
            .route(
                "/rest/v1/projects",
                get(|| async {
                    Json(json!([{
                        "id": "proj-1",
                        "title": "Zanqir Core",
                        "description": "Cognitive compute",
                        "tech_stack": ["Rust"],
                        "image_url": "https://example.com/img.png",
                        "featured": true
                    }]))
                })
                .post(|Json(body): Json<Value>| async move {
                    if body.get("category").is_some() {
                        (
                            StatusCode::BAD_REQUEST,
                            Json(json!({
                                "code": "PGRST204",
                                "message": "Could not find the 'category' column of 'projects' in the schema cache"
                            })),
                        )
                            .into_response()
                    } else {
                        (
                            StatusCode::CREATED,
                            Json(json!([{
                                "id": "proj-new-1",
                                "title": body["title"],
                                "description": body["description"],
                                "tech_stack": body["tech_stack"],
                                "image_url": body["image_url"],
                                "featured": body["featured"]
                            }])),
                        )
                            .into_response()
                    }
                })
                .patch(|Json(body): Json<Value>| async move {
                    if body.get("category").is_some() {
                        (
                            StatusCode::BAD_REQUEST,
                            Json(json!({
                                "code": "PGRST204",
                                "message": "Could not find the 'category' column of 'projects' in the schema cache"
                            })),
                        )
                            .into_response()
                    } else {
                        (
                            StatusCode::OK,
                            Json(json!([{
                                "id": "proj-1",
                                "title": body.get("title").cloned().unwrap_or(json!("Zanqir Core")),
                                "description": "Cognitive compute",
                                "tech_stack": ["Rust"],
                                "image_url": "https://example.com/img.png",
                                "featured": true
                            }])),
                        )
                            .into_response()
                    }
                }),
            )
            .route(
                "/storage/v1/object/gallery-images/*object_path",
                post(
                    |AxumPath(object_path): AxumPath<String>, body: Bytes| async move {
                        (
                            StatusCode::OK,
                            Json(json!({
                                "Key": format!("gallery-images/{object_path}"),
                                "bytes": body.len()
                            })),
                        )
                    },
                )
                .layer(DefaultBodyLimit::max(6 * 1024 * 1024)),
            );

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = axum::serve(listener, mock).await;
        });
        format!("http://{addr}")
    }

    #[tokio::test]
    async fn full_auth_allowlist_project_category_fallback_and_multipart_upload_flow() {
        let mock_url = spawn_mock_supabase().await;
        let cfg = AppConfig {
            host: "127.0.0.1".to_string(),
            port: 8080,
            supabase_url: mock_url,
            supabase_anon_key: "test-anon".to_string(),
            supabase_service_role_key: "test-service".to_string(),
            cors_allowed_origins: vec!["http://localhost:3000".to_string()],
            admin_allowed_emails: vec!["admin@zanqir.ai".to_string()],
            admin_allow_any_auth_user: false,
            cookie_secure: false,
            trusted_proxies: config::default_trusted_proxies(),
        };
        let supabase = SupabaseClient::new(&cfg).unwrap();
        let app = build_router(AppState {
            config: Arc::new(cfg),
            supabase: Arc::new(supabase),
            rate_limiters: Arc::new(RateLimiters::new()),
        });

        // 1. Non-allowlisted email login is blocked with 401 INVALID_CREDENTIALS (no oracle) and no cookies
        let denied_login = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/auth/login")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"email":"intruder@example.com","password":"secret"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(denied_login.status(), StatusCode::UNAUTHORIZED);
        assert!(denied_login.headers().get(header::SET_COOKIE).is_none());

        // 2. Allowlisted admin login succeeds and issues HttpOnly access/refresh + CSRF cookies
        let ok_login = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/auth/login")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"email":"ADMIN@zanqir.ai","password":"secret"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(ok_login.status(), StatusCode::OK);

        let set_cookies: Vec<String> = ok_login
            .headers()
            .get_all(header::SET_COOKIE)
            .iter()
            .map(|v| v.to_str().unwrap().to_string())
            .collect();
        assert_eq!(set_cookies.len(), 3);
        assert!(set_cookies
            .iter()
            .any(|c| c.starts_with("ds_access_token=") && c.contains("HttpOnly")));
        assert!(set_cookies
            .iter()
            .any(|c| c.starts_with("ds_refresh_token=") && c.contains("HttpOnly")));
        assert!(set_cookies
            .iter()
            .any(|c| c.starts_with("ds_csrf_token=") && !c.contains("HttpOnly")));

        let login_bytes = to_bytes(ok_login.into_body(), 16 * 1024).await.unwrap();
        let login_json: serde_json::Value = serde_json::from_slice(&login_bytes).unwrap();
        let csrf = login_json["csrf_token"].as_str().unwrap().to_string();
        let cookie_header = format!(
            "ds_access_token=tok-for-admin@zanqir.ai; ds_csrf_token={csrf}"
        );

        // 3. Live /api/v1/auth/session verification succeeds
        let sess_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/auth/session")
                    .header(header::COOKIE, &cookie_header)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(sess_res.status(), StatusCode::OK);

        // 4. Admin project creation with javascript: URL is rejected (400)
        let xss_proj = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/projects")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::COOKIE, &cookie_header)
                    .header("x-csrf-token", &csrf)
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"title":"Evil","description":"Desc","tech_stack":["JS"],"image_url":"https://example.com/a.png","live_url":"javascript:alert(1)"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(xss_proj.status(), StatusCode::BAD_REQUEST);

        // 5. Admin project creation gracefully retries when PostgREST lacks `category` column
        let create_proj = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/projects")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::COOKIE, &cookie_header)
                    .header("x-csrf-token", &csrf)
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"title":"Neural Runtime","description":"Built in sprint","tech_stack":["Rust"],"image_url":"https://example.com/a.png","featured":true,"category":"hackathon"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(create_proj.status(), StatusCode::CREATED);
        let proj_bytes = to_bytes(create_proj.into_body(), 16 * 1024).await.unwrap();
        let proj_json: serde_json::Value = serde_json::from_slice(&proj_bytes).unwrap();
        assert_eq!(proj_json["data"]["category"], "hackathon");

        // Category-only PATCH also succeeds gracefully when PostgREST lacks `category`
        let patch_cat = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("PATCH")
                    .uri("/api/v1/admin/projects/proj-1")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::COOKIE, &cookie_header)
                    .header("x-csrf-token", &csrf)
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(r#"{"category":"small"}"#))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(patch_cat.status(), StatusCode::OK);

        // 6. Multipart upload > 256 KB (400 KB PNG) succeeds on /api/v1/admin/upload, while SVG is rejected (415)
        let boundary = "----PortfolioTestBoundary987654";
        let mut png_data = vec![0u8; 400 * 1024];
        png_data[..8].copy_from_slice(&[0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A]);

        let mut mp_body = Vec::new();
        mp_body.extend_from_slice(
            format!(
                "--{boundary}\r\nContent-Disposition: form-data; name=\"folder\"\r\n\r\nprofile\r\n--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"evil_name.svg\"\r\nContent-Type: image/svg+xml\r\n\r\n"
            )
            .as_bytes(),
        );
        mp_body.extend_from_slice(&png_data);
        mp_body.extend_from_slice(format!("\r\n--{boundary}--\r\n").as_bytes());

        let upload_ok = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/upload")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::COOKIE, &cookie_header)
                    .header("x-csrf-token", &csrf)
                    .header(
                        header::CONTENT_TYPE,
                        format!("multipart/form-data; boundary={boundary}"),
                    )
                    .body(Body::from(mp_body))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(upload_ok.status(), StatusCode::CREATED);
        let up_bytes = to_bytes(upload_ok.into_body(), 16 * 1024).await.unwrap();
        let up_json: serde_json::Value = serde_json::from_slice(&up_bytes).unwrap();
        // Client filename/MIME (.svg) ignored; verified magic bytes produce profile/<uuid>.png
        assert_eq!(up_json["data"]["content_type"], "image/png");
        assert!(up_json["data"]["path"]
            .as_str()
            .unwrap()
            .starts_with("profile/"));
        assert!(up_json["data"]["path"]
            .as_str()
            .unwrap()
            .ends_with(".png"));

        // Actual SVG payload rejected with 415 Unsupported Media Type
        let svg_mp = format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"avatar.png\"\r\nContent-Type: image/png\r\n\r\n<svg xmlns=\"http://www.w3.org/2000/svg\" onload=\"alert(1)\"></svg>\r\n--{boundary}--\r\n"
        );
        let upload_svg = app
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/admin/upload")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::COOKIE, &cookie_header)
                    .header("x-csrf-token", &csrf)
                    .header(
                        header::CONTENT_TYPE,
                        format!("multipart/form-data; boundary={boundary}"),
                    )
                    .body(Body::from(svg_mp))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(upload_svg.status(), StatusCode::UNSUPPORTED_MEDIA_TYPE);
    }

    #[tokio::test]
    async fn empty_admin_allowlist_fails_closed_on_login_session_and_admin_routes() {
        let mock_url = spawn_mock_supabase().await;
        let cfg = AppConfig {
            host: "127.0.0.1".to_string(),
            port: 8080,
            supabase_url: mock_url,
            supabase_anon_key: "test-anon".to_string(),
            supabase_service_role_key: "test-service".to_string(),
            cors_allowed_origins: vec!["http://localhost:3000".to_string()],
            admin_allowed_emails: Vec::new(), // Empty allowlist -> must fail closed!
            admin_allow_any_auth_user: false,
            cookie_secure: false,
            trusted_proxies: config::default_trusted_proxies(),
        };
        let supabase = SupabaseClient::new(&cfg).unwrap();
        let app = build_router(AppState {
            config: Arc::new(cfg),
            supabase: Arc::new(supabase),
            rate_limiters: Arc::new(RateLimiters::new()),
        });

        // Login with valid Supabase credentials still fails closed when allowlist is empty
        let login_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/auth/login")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"email":"admin@zanqir.ai","password":"secret"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(login_res.status(), StatusCode::UNAUTHORIZED);
        assert!(login_res.headers().get(header::SET_COOKIE).is_none());

        // Even a pre-existing valid Supabase token is rejected with 403 on /auth/session and /admin/*
        let valid_token_cookie = "ds_access_token=tok-for-admin@zanqir.ai";
        let sess_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/auth/session")
                    .header(header::COOKIE, valid_token_cookie)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(sess_res.status(), StatusCode::FORBIDDEN);

        let admin_res = app
            .oneshot(
                Request::builder()
                    .uri("/api/v1/admin/projects")
                    .header(header::COOKIE, valid_token_cookie)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(admin_res.status(), StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn router_rate_limit_uses_rightmost_untrusted_xff_only_from_trusted_proxy() {
        use axum::extract::ConnectInfo;

        let app = build_router(test_state());

        // (A) Trusted loopback proxy (127.0.0.1): attacker rotates spoofed left-most XFF while proxy
        //     appends real client IP 198.51.100.42 on the right -> all 5 hit the same bucket, 6th gets 429
        for i in 1..=5 {
            let mut req = Request::builder()
                .method("POST")
                .uri("/api/v1/contact")
                .header(header::CONTENT_TYPE, "application/json")
                .header(
                    "x-forwarded-for",
                    format!("10.20.30.{i}, 198.51.100.42"),
                )
                .body(Body::from(
                    r#"{"name":"Bot","email":"b@example.com","message":"hi","hp":"trap"}"#,
                ))
                .unwrap();
            req.extensions_mut()
                .insert(ConnectInfo("127.0.0.1:55000".parse::<SocketAddr>().unwrap()));

            let res = app.clone().oneshot(req).await.unwrap();
            assert_eq!(res.status(), StatusCode::OK);
        }

        let mut sixth_proxied = Request::builder()
            .method("POST")
            .uri("/api/v1/contact")
            .header(header::CONTENT_TYPE, "application/json")
            .header("x-forwarded-for", "99.88.77.66, 198.51.100.42")
            .body(Body::from(
                r#"{"name":"Bot","email":"b@example.com","message":"hi","hp":"trap"}"#,
            ))
            .unwrap();
        sixth_proxied
            .extensions_mut()
            .insert(ConnectInfo("127.0.0.1:55000".parse::<SocketAddr>().unwrap()));
        let limited = app.clone().oneshot(sixth_proxied).await.unwrap();
        assert_eq!(limited.status(), StatusCode::TOO_MANY_REQUESTS);

        // Meanwhile a different real visitor behind the same Next.js loopback proxy is NOT locked out!
        let mut legit_visitor = Request::builder()
            .method("POST")
            .uri("/api/v1/contact")
            .header(header::CONTENT_TYPE, "application/json")
            .header("x-forwarded-for", "203.0.113.99")
            .body(Body::from(
                r#"{"name":"Real","email":"r@example.com","message":"hi","hp":"trap"}"#,
            ))
            .unwrap();
        legit_visitor
            .extensions_mut()
            .insert(ConnectInfo("127.0.0.1:55000".parse::<SocketAddr>().unwrap()));
        let legit_res = app.clone().oneshot(legit_visitor).await.unwrap();
        assert_eq!(legit_res.status(), StatusCode::OK);

        // (B) Untrusted direct peer (198.51.100.77): rotating spoofed X-Forwarded-For is completely ignored
        let direct_peer: SocketAddr = "198.51.100.77:41234".parse().unwrap();
        for i in 1..=5 {
            let mut req = Request::builder()
                .method("POST")
                .uri("/api/v1/contact")
                .header(header::CONTENT_TYPE, "application/json")
                .header("x-forwarded-for", format!("203.0.113.{i}"))
                .body(Body::from(
                    r#"{"name":"Bot","email":"b@example.com","message":"hi","hp":"trap"}"#,
                ))
                .unwrap();
            req.extensions_mut().insert(ConnectInfo(direct_peer));
            let res = app.clone().oneshot(req).await.unwrap();
            assert_eq!(res.status(), StatusCode::OK);
        }

        let mut sixth_direct = Request::builder()
            .method("POST")
            .uri("/api/v1/contact")
            .header(header::CONTENT_TYPE, "application/json")
            .header("x-forwarded-for", "203.0.113.250")
            .body(Body::from(
                r#"{"name":"Bot","email":"b@example.com","message":"hi","hp":"trap"}"#,
            ))
            .unwrap();
        sixth_direct
            .extensions_mut()
            .insert(ConnectInfo(direct_peer));
        let direct_limited = app.oneshot(sixth_direct).await.unwrap();
        assert_eq!(direct_limited.status(), StatusCode::TOO_MANY_REQUESTS);
    }

    #[tokio::test]
    async fn profile_timeline_watermark_persists_with_missing_column_fallback() {
        use axum::{
            http::HeaderMap,
            response::IntoResponse,
            routing::{get, post},
            Json, Router,
        };
        use serde_json::{json, Value};

        let mock = Router::new()
            .route(
                "/auth/v1/token",
                post(|| async {
                    Json(json!({
                        "access_token": "tok-for-admin@zanqir.ai",
                        "refresh_token": "refresh-tok-123",
                        "expires_in": 3600,
                        "user": { "id": "user-uuid-1", "email": "admin@zanqir.ai" }
                    }))
                }),
            )
            .route(
                "/auth/v1/user",
                get(|headers: HeaderMap| async move {
                    let auth = headers
                        .get(header::AUTHORIZATION)
                        .and_then(|v| v.to_str().ok())
                        .unwrap_or("");
                    if auth == "Bearer tok-for-admin@zanqir.ai" {
                        (
                            StatusCode::OK,
                            Json(json!({ "id": "user-uuid-1", "email": "admin@zanqir.ai" })),
                        )
                            .into_response()
                    } else {
                        StatusCode::UNAUTHORIZED.into_response()
                    }
                }),
            )
            .route(
                "/rest/v1/profile",
                get(|| async {
                    Json(json!([{
                        "id": "profile-1",
                        "name": "Deepinder Singh",
                        "avatar_url": "https://example.com/avatar.png"
                    }]))
                })
                .patch(|Json(body): Json<Value>| async move {
                    if body.get("timeline_watermark").is_some() {
                        (
                            StatusCode::BAD_REQUEST,
                            Json(json!({
                                "code": "PGRST204",
                                "message": "Could not find the 'timeline_watermark' column of 'profile' in the schema cache"
                            })),
                        )
                            .into_response()
                    } else {
                        (
                            StatusCode::OK,
                            Json(json!([{
                                "id": "profile-1",
                                "name": body.get("name").cloned().unwrap_or(json!("Deepinder Singh")),
                                "avatar_url": body.get("avatar_url").cloned().unwrap_or(json!("https://example.com/avatar.png"))
                            }])),
                        )
                            .into_response()
                    }
                }),
            );

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = axum::serve(listener, mock).await;
        });

        let cfg = AppConfig {
            host: "127.0.0.1".to_string(),
            port: 8080,
            supabase_url: format!("http://{addr}"),
            supabase_anon_key: "test-anon".to_string(),
            supabase_service_role_key: "test-service".to_string(),
            cors_allowed_origins: vec!["http://localhost:3000".to_string()],
            admin_allowed_emails: vec!["admin@zanqir.ai".to_string()],
            admin_allow_any_auth_user: false,
            cookie_secure: false,
            trusted_proxies: config::default_trusted_proxies(),
        };
        let supabase = SupabaseClient::new(&cfg).unwrap();
        let app = build_router(AppState {
            config: Arc::new(cfg),
            supabase: Arc::new(supabase),
            rate_limiters: Arc::new(RateLimiters::new()),
        });

        // 1. Public GET /api/v1/profile defaults timeline_watermark to "Zanqir"
        let get_initial = app
            .clone()
            .oneshot(
                Request::builder()
                    .uri("/api/v1/profile")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(get_initial.status(), StatusCode::OK);
        let init_json: Value =
            serde_json::from_slice(&to_bytes(get_initial.into_body(), 16 * 1024).await.unwrap())
                .unwrap();
        assert_eq!(init_json["data"]["timeline_watermark"], "Zanqir");

        // 2. Login to get session + CSRF token
        let login_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("POST")
                    .uri("/api/v1/auth/login")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"email":"admin@zanqir.ai","password":"secret"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(login_res.status(), StatusCode::OK);
        let login_json: Value =
            serde_json::from_slice(&to_bytes(login_res.into_body(), 16 * 1024).await.unwrap())
                .unwrap();
        let csrf = login_json["csrf_token"].as_str().unwrap().to_string();
        let cookie_header = format!("ds_access_token=tok-for-admin@zanqir.ai; ds_csrf_token={csrf}");

        // 3. Authenticated PUT /api/v1/admin/profile updates timeline_watermark via fallback
        let put_res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method("PUT")
                    .uri("/api/v1/admin/profile")
                    .header(header::ORIGIN, "http://localhost:3000")
                    .header(header::COOKIE, &cookie_header)
                    .header("x-csrf-token", &csrf)
                    .header(header::CONTENT_TYPE, "application/json")
                    .body(Body::from(
                        r#"{"name":"Deepinder Singh","avatar_url":"https://example.com/avatar.png","timeline_watermark":"Zanqir Labs"}"#,
                    ))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(put_res.status(), StatusCode::OK);
        let put_json: Value =
            serde_json::from_slice(&to_bytes(put_res.into_body(), 16 * 1024).await.unwrap())
                .unwrap();
        assert_eq!(put_json["data"]["timeline_watermark"], "Zanqir Labs");

        // 4. Subsequent GET /api/v1/profile returns the updated watermark
        let get_updated = app
            .oneshot(
                Request::builder()
                    .uri("/api/v1/profile")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(get_updated.status(), StatusCode::OK);
        let updated_json: Value =
            serde_json::from_slice(&to_bytes(get_updated.into_body(), 16 * 1024).await.unwrap())
                .unwrap();
        assert_eq!(updated_json["data"]["timeline_watermark"], "Zanqir Labs");
    }
}
