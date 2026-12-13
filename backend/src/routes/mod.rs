use std::sync::Arc;

use axum::{
    extract::DefaultBodyLimit,
    http::{header, HeaderName, HeaderValue, Method},
    middleware,
    Router,
};
use tower_http::{
    cors::{AllowOrigin, CorsLayer},
    trace::TraceLayer,
};

use crate::{
    config::AppConfig,
    security::{security_headers_middleware, JSON_BODY_LIMIT_BYTES, RateLimiters},
    supabase::SupabaseClient,
};

pub mod admin;
pub mod auth;
pub mod public;

#[derive(Clone)]
pub struct AppState {
    pub config: Arc<AppConfig>,
    pub supabase: Arc<SupabaseClient>,
    pub rate_limiters: Arc<RateLimiters>,
}

pub fn build_cors_layer(cfg: &AppConfig) -> CorsLayer {
    let allowed_origins: Vec<HeaderValue> = cfg
        .cors_allowed_origins
        .iter()
        .filter_map(|o| HeaderValue::from_str(o).ok())
        .collect();

    CorsLayer::new()
        .allow_origin(AllowOrigin::list(allowed_origins))
        .allow_credentials(true)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([
            header::CONTENT_TYPE,
            header::ACCEPT,
            header::COOKIE,
            HeaderName::from_static("x-csrf-token"),
            HeaderName::from_static("x-requested-with"),
        ])
}

pub fn build_router(state: AppState) -> Router {
    let cors_layer = build_cors_layer(&state.config);

    let api_v1 = Router::new()
        .merge(public::router())
        .nest("/auth", auth::router())
        .nest("/admin", admin::router(state.clone()));

    Router::new()
        .nest("/api/v1", api_v1)
        .layer(DefaultBodyLimit::max(JSON_BODY_LIMIT_BYTES))
        .layer(middleware::from_fn(security_headers_middleware))
        .layer(cors_layer)
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
