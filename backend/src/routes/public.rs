use axum::{
    extract::State,
    http::{Extensions, HeaderMap, StatusCode},
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;

use crate::{
    error::AppError,
    models::{
        Achievement, Certification, ContactSubmissionInput, DataResponse, GalleryItem,
        HealthResponse, OkResponse, PageViewInput, PortfolioBundle, Profile, Project,
        ProjectViewInput, TimelineEvent,
    },
    routes::AppState,
    security::{
        extract_client_ip, sanitize_multiline, sanitize_single_line, validate_and_encode_id,
        validate_email, validate_page_path, validate_visitor_id, verify_origin,
    },
};

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/health", get(health))
        .route("/portfolio", get(get_portfolio))
        .route("/projects", get(get_projects))
        .route("/certifications", get(get_certifications))
        .route("/achievements", get(get_achievements))
        .route("/timeline", get(get_timeline))
        .route("/gallery", get(get_gallery))
        .route("/profile", get(get_profile))
        .route("/contact", post(submit_contact))
        .route("/analytics/page-view", post(track_page_view))
        .route("/analytics/project-view", post(track_project_view))
}

async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "portfolio-backend",
        version: env!("CARGO_PKG_VERSION"),
        timestamp: Utc::now().to_rfc3339(),
    })
}

async fn get_portfolio(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<PortfolioBundle>>, AppError> {
    let data = state.supabase.get_portfolio_bundle().await?;
    Ok(Json(DataResponse { data }))
}

async fn get_projects(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<Project>>>, AppError> {
    let data = state.supabase.list_projects().await?;
    Ok(Json(DataResponse { data }))
}

async fn get_certifications(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<Certification>>>, AppError> {
    let data = state.supabase.list_certifications().await?;
    Ok(Json(DataResponse { data }))
}

async fn get_achievements(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<Achievement>>>, AppError> {
    let data = state.supabase.list_achievements().await?;
    Ok(Json(DataResponse { data }))
}

async fn get_timeline(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<TimelineEvent>>>, AppError> {
    let data = state.supabase.list_timeline().await?;
    Ok(Json(DataResponse { data }))
}

async fn get_gallery(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<GalleryItem>>>, AppError> {
    let data = state.supabase.list_gallery().await?;
    Ok(Json(DataResponse { data }))
}

async fn get_profile(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Option<Profile>>>, AppError> {
    let data = state.supabase.get_profile().await?;
    Ok(Json(DataResponse { data }))
}

async fn submit_contact(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
    Json(input): Json<ContactSubmissionInput>,
) -> Result<(StatusCode, Json<OkResponse>), AppError> {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    state.rate_limiters.contact.check(client_ip)?;
    verify_origin(&headers, &state.config.cors_allowed_origins, false)?;

    // Silent honeypot trap: bots filling hidden `website` / `hp` field get a decoy 200 OK
    // without touching the database.
    if input
        .website
        .as_deref()
        .map(str::trim)
        .is_some_and(|v| !v.is_empty())
    {
        return Ok((
            StatusCode::OK,
            Json(OkResponse {
                ok: true,
                message: Some("Transmission received.".to_string()),
            }),
        ));
    }

    let name = sanitize_single_line(&input.name, "name", 1, 120)?;
    let email = validate_email(&input.email)?;
    let subject = match input.subject.as_deref() {
        None => None,
        Some(raw) if raw.trim().is_empty() => None,
        Some(raw) => Some(sanitize_single_line(raw, "subject", 1, 200)?),
    };
    let message = sanitize_multiline(&input.message, "message", 1, 5000)?;

    state
        .supabase
        .create_contact(name, email, subject, message)
        .await?;

    Ok((
        StatusCode::CREATED,
        Json(OkResponse {
            ok: true,
            message: Some("Transmission received.".to_string()),
        }),
    ))
}

async fn track_page_view(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
    Json(input): Json<PageViewInput>,
) -> Result<(StatusCode, Json<OkResponse>), AppError> {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    state.rate_limiters.analytics.check(client_ip)?;

    let page_path = validate_page_path(&input.page_path)?;
    let visitor_id = validate_visitor_id(input.visitor_id.as_deref())?;

    state
        .supabase
        .record_page_view(page_path, visitor_id)
        .await?;

    Ok((
        StatusCode::CREATED,
        Json(OkResponse {
            ok: true,
            message: None,
        }),
    ))
}

async fn track_project_view(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
    Json(input): Json<ProjectViewInput>,
) -> Result<(StatusCode, Json<OkResponse>), AppError> {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    state.rate_limiters.analytics.check(client_ip)?;

    let trimmed_id = input.project_id.trim();
    if trimmed_id.starts_with("default-") {
        return Err(AppError::InvalidId(
            "Placeholder project identifiers cannot be recorded.".to_string(),
        ));
    }
    let _ = validate_and_encode_id(trimmed_id)?;
    let visitor_id = validate_visitor_id(input.visitor_id.as_deref())?;

    state
        .supabase
        .record_project_view(trimmed_id.to_string(), visitor_id)
        .await?;

    Ok((
        StatusCode::CREATED,
        Json(OkResponse {
            ok: true,
            message: None,
        }),
    ))
}
