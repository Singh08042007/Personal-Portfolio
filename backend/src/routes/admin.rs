use axum::{
    body::Body,
    extract::{DefaultBodyLimit, Multipart, Path, State},
    http::{Method, Request, StatusCode},
    middleware::{self, Next},
    response::Response,
    routing::{delete, get, patch, post},
    Json, Router,
};
use bytes::{Bytes, BytesMut};
use serde_json::{json, Map, Value};

use crate::{
    error::AppError,
    models::{
        Achievement, AdminOverview, Certification, ContactMessage, CreateAchievementInput,
        CreateCertificationInput, CreateGalleryInput, CreateProjectInput, CreateTimelineInput,
        DataResponse, GalleryItem, OkResponse, Profile, Project, TimelineEvent,
        UpdateAchievementInput, UpdateCertificationInput, UpdateGalleryInput, UpdateProjectInput,
        UpdateTimelineInput, UploadResult, UpsertProfileInput,
    },
    routes::AppState,
    security::{
        extract_client_ip, extract_cookie, sanitize_multiline, sanitize_single_line,
        sanitize_tech_stack, validate_date_string, validate_http_url, validate_image_upload,
        validate_optional_http_url, validate_project_category, validate_upload_folder,
        verify_csrf, verify_origin, ACCESS_COOKIE, MAX_IMAGE_FILE_BYTES, UPLOAD_ROUTE_LIMIT_BYTES,
    },
};

pub fn router(state: AppState) -> Router<AppState> {
    Router::new()
        .route("/overview", get(get_overview))
        .route("/contacts", get(list_contacts))
        .route("/contacts/:id", delete(delete_contact))
        .route("/projects", get(list_projects).post(create_project))
        .route("/projects/:id", patch(update_project).delete(delete_project))
        .route(
            "/certifications",
            get(list_certifications).post(create_certification),
        )
        .route(
            "/certifications/:id",
            patch(update_certification).delete(delete_certification),
        )
        .route(
            "/achievements",
            get(list_achievements).post(create_achievement),
        )
        .route(
            "/achievements/:id",
            patch(update_achievement).delete(delete_achievement),
        )
        .route("/timeline", get(list_timeline).post(create_timeline))
        .route(
            "/timeline/:id",
            patch(update_timeline).delete(delete_timeline),
        )
        .route("/gallery", get(list_gallery).post(create_gallery))
        .route("/gallery/:id", patch(update_gallery).delete(delete_gallery))
        .route("/profile", get(get_profile).put(upsert_profile))
        .route(
            "/upload",
            post(upload_image).layer(DefaultBodyLimit::max(UPLOAD_ROUTE_LIMIT_BYTES)),
        )
        .route_layer(middleware::from_fn_with_state(
            state,
            require_admin_middleware,
        ))
}

async fn require_admin_middleware(
    State(state): State<AppState>,
    mut req: Request<Body>,
    next: Next,
) -> Result<Response, AppError> {
    let is_mutation = matches!(
        *req.method(),
        Method::POST | Method::PUT | Method::PATCH | Method::DELETE
    );

    if is_mutation {
        let client_ip =
            extract_client_ip(req.headers(), req.extensions(), &state.config.trusted_proxies);
        state.rate_limiters.admin.check(client_ip)?;
        verify_origin(req.headers(), &state.config.cors_allowed_origins, true)?;
        verify_csrf(req.headers())?;
    }

    let access_token = extract_cookie(req.headers(), ACCESS_COOKIE)
        .ok_or(AppError::Unauthorized("Authentication required."))?;

    let admin_user = state.supabase.verify_access_token(&access_token).await?;
    if !state.config.is_admin_email_allowed(&admin_user.email) {
        return Err(AppError::Forbidden("Admin access denied."));
    }

    req.extensions_mut().insert(admin_user);
    Ok(next.run(req).await)
}

// ── Overview & Contacts ─────────────────────────────────────────────────────

async fn get_overview(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<AdminOverview>>, AppError> {
    let data = state.supabase.get_admin_overview().await?;
    Ok(Json(DataResponse { data }))
}

async fn list_contacts(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<ContactMessage>>>, AppError> {
    let data = state.supabase.list_contacts().await?;
    Ok(Json(DataResponse { data }))
}

async fn delete_contact(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OkResponse>, AppError> {
    state.supabase.delete_contact(&id).await?;
    Ok(Json(OkResponse {
        ok: true,
        message: None,
    }))
}

// ── Projects CRUD ───────────────────────────────────────────────────────────

async fn list_projects(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<Project>>>, AppError> {
    let data = state.supabase.list_projects().await?;
    Ok(Json(DataResponse { data }))
}

async fn create_project(
    State(state): State<AppState>,
    Json(input): Json<CreateProjectInput>,
) -> Result<(StatusCode, Json<DataResponse<Project>>), AppError> {
    let title = sanitize_single_line(&input.title, "title", 1, 160)?;
    let description = sanitize_multiline(&input.description, "description", 1, 4000)?;
    let tech_stack = sanitize_tech_stack(&input.tech_stack)?;
    let image_url = validate_http_url(&input.image_url, "image_url")?;
    let live_url = validate_optional_http_url(input.live_url.as_deref(), "live_url")?;
    let github_url = validate_optional_http_url(input.github_url.as_deref(), "github_url")?;
    let category = validate_project_category(input.category.as_deref())?
        .or_else(|| Some("flagship".to_string()));

    let mut payload = Map::new();
    payload.insert("title".to_string(), Value::String(title));
    payload.insert("description".to_string(), Value::String(description));
    payload.insert("tech_stack".to_string(), json!(tech_stack));
    payload.insert("image_url".to_string(), Value::String(image_url));
    if let Some(u) = live_url {
        payload.insert("live_url".to_string(), Value::String(u));
    }
    if let Some(u) = github_url {
        payload.insert("github_url".to_string(), Value::String(u));
    }
    payload.insert("featured".to_string(), Value::Bool(input.featured));

    let data = state.supabase.create_project(payload, category).await?;
    Ok((StatusCode::CREATED, Json(DataResponse { data })))
}

async fn update_project(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(input): Json<UpdateProjectInput>,
) -> Result<Json<DataResponse<Project>>, AppError> {
    let mut payload = Map::new();

    if let Some(raw_title) = input.title.as_deref() {
        let title = sanitize_single_line(raw_title, "title", 1, 160)?;
        payload.insert("title".to_string(), Value::String(title));
    }
    if let Some(raw_desc) = input.description.as_deref() {
        let description = sanitize_multiline(raw_desc, "description", 1, 4000)?;
        payload.insert("description".to_string(), Value::String(description));
    }
    if let Some(ref raw_stack) = input.tech_stack {
        let tech_stack = sanitize_tech_stack(raw_stack)?;
        payload.insert("tech_stack".to_string(), json!(tech_stack));
    }
    if let Some(raw_img) = input.image_url.as_deref() {
        let image_url = validate_http_url(raw_img, "image_url")?;
        payload.insert("image_url".to_string(), Value::String(image_url));
    }
    if let Some(raw_live) = input.live_url.as_deref() {
        match validate_optional_http_url(Some(raw_live), "live_url")? {
            Some(url) => payload.insert("live_url".to_string(), Value::String(url)),
            None => payload.insert("live_url".to_string(), Value::Null),
        };
    }
    if let Some(raw_github) = input.github_url.as_deref() {
        match validate_optional_http_url(Some(raw_github), "github_url")? {
            Some(url) => payload.insert("github_url".to_string(), Value::String(url)),
            None => payload.insert("github_url".to_string(), Value::Null),
        };
    }
    if let Some(featured) = input.featured {
        payload.insert("featured".to_string(), Value::Bool(featured));
    }

    let category = validate_project_category(input.category.as_deref())?;
    let data = state.supabase.update_project(&id, payload, category).await?;
    Ok(Json(DataResponse { data }))
}

async fn delete_project(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OkResponse>, AppError> {
    state.supabase.delete_project(&id).await?;
    Ok(Json(OkResponse {
        ok: true,
        message: None,
    }))
}

// ── Certifications CRUD ─────────────────────────────────────────────────────

async fn list_certifications(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<Certification>>>, AppError> {
    let data = state.supabase.list_certifications().await?;
    Ok(Json(DataResponse { data }))
}

async fn create_certification(
    State(state): State<AppState>,
    Json(input): Json<CreateCertificationInput>,
) -> Result<(StatusCode, Json<DataResponse<Certification>>), AppError> {
    let title = sanitize_single_line(&input.title, "title", 1, 160)?;
    let issuer = sanitize_single_line(&input.issuer, "issuer", 1, 160)?;
    let issue_date = validate_date_string(&input.issue_date, "issue_date")?;
    let image_url = validate_http_url(&input.image_url, "image_url")?;
    let certificate_url =
        validate_optional_http_url(input.certificate_url.as_deref(), "certificate_url")?;

    let mut obj = Map::new();
    obj.insert("title".to_string(), Value::String(title));
    obj.insert("issuer".to_string(), Value::String(issuer));
    obj.insert("issue_date".to_string(), Value::String(issue_date));
    obj.insert("image_url".to_string(), Value::String(image_url));
    if let Some(u) = certificate_url {
        obj.insert("certificate_url".to_string(), Value::String(u));
    }

    let data = state
        .supabase
        .create_certification(Value::Object(obj))
        .await?;
    Ok((StatusCode::CREATED, Json(DataResponse { data })))
}

async fn update_certification(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(input): Json<UpdateCertificationInput>,
) -> Result<Json<DataResponse<Certification>>, AppError> {
    let mut obj = Map::new();
    if let Some(raw) = input.title.as_deref() {
        obj.insert(
            "title".to_string(),
            Value::String(sanitize_single_line(raw, "title", 1, 160)?),
        );
    }
    if let Some(raw) = input.issuer.as_deref() {
        obj.insert(
            "issuer".to_string(),
            Value::String(sanitize_single_line(raw, "issuer", 1, 160)?),
        );
    }
    if let Some(raw) = input.issue_date.as_deref() {
        obj.insert(
            "issue_date".to_string(),
            Value::String(validate_date_string(raw, "issue_date")?),
        );
    }
    if let Some(raw) = input.image_url.as_deref() {
        obj.insert(
            "image_url".to_string(),
            Value::String(validate_http_url(raw, "image_url")?),
        );
    }
    if let Some(raw) = input.certificate_url.as_deref() {
        match validate_optional_http_url(Some(raw), "certificate_url")? {
            Some(url) => obj.insert("certificate_url".to_string(), Value::String(url)),
            None => obj.insert("certificate_url".to_string(), Value::Null),
        };
    }

    let data = state.supabase.update_certification(&id, obj).await?;
    Ok(Json(DataResponse { data }))
}

async fn delete_certification(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OkResponse>, AppError> {
    state.supabase.delete_certification(&id).await?;
    Ok(Json(OkResponse {
        ok: true,
        message: None,
    }))
}

// ── Achievements CRUD ───────────────────────────────────────────────────────

async fn list_achievements(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<Achievement>>>, AppError> {
    let data = state.supabase.list_achievements().await?;
    Ok(Json(DataResponse { data }))
}

async fn create_achievement(
    State(state): State<AppState>,
    Json(input): Json<CreateAchievementInput>,
) -> Result<(StatusCode, Json<DataResponse<Achievement>>), AppError> {
    let title = sanitize_single_line(&input.title, "title", 1, 160)?;
    let description = sanitize_multiline(&input.description, "description", 1, 4000)?;
    let date = validate_date_string(&input.date, "date")?;
    let image_url = validate_optional_http_url(input.image_url.as_deref(), "image_url")?;

    let mut obj = Map::new();
    obj.insert("title".to_string(), Value::String(title));
    obj.insert("description".to_string(), Value::String(description));
    obj.insert("date".to_string(), Value::String(date));
    if let Some(u) = image_url {
        obj.insert("image_url".to_string(), Value::String(u));
    }

    let data = state
        .supabase
        .create_achievement(Value::Object(obj))
        .await?;
    Ok((StatusCode::CREATED, Json(DataResponse { data })))
}

async fn update_achievement(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(input): Json<UpdateAchievementInput>,
) -> Result<Json<DataResponse<Achievement>>, AppError> {
    let mut obj = Map::new();
    if let Some(raw) = input.title.as_deref() {
        obj.insert(
            "title".to_string(),
            Value::String(sanitize_single_line(raw, "title", 1, 160)?),
        );
    }
    if let Some(raw) = input.description.as_deref() {
        obj.insert(
            "description".to_string(),
            Value::String(sanitize_multiline(raw, "description", 1, 4000)?),
        );
    }
    if let Some(raw) = input.date.as_deref() {
        obj.insert(
            "date".to_string(),
            Value::String(validate_date_string(raw, "date")?),
        );
    }
    if let Some(raw) = input.image_url.as_deref() {
        match validate_optional_http_url(Some(raw), "image_url")? {
            Some(url) => obj.insert("image_url".to_string(), Value::String(url)),
            None => obj.insert("image_url".to_string(), Value::Null),
        };
    }

    let data = state.supabase.update_achievement(&id, obj).await?;
    Ok(Json(DataResponse { data }))
}

async fn delete_achievement(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OkResponse>, AppError> {
    state.supabase.delete_achievement(&id).await?;
    Ok(Json(OkResponse {
        ok: true,
        message: None,
    }))
}

// ── Timeline CRUD ───────────────────────────────────────────────────────────

async fn list_timeline(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<TimelineEvent>>>, AppError> {
    let data = state.supabase.list_timeline().await?;
    Ok(Json(DataResponse { data }))
}

async fn create_timeline(
    State(state): State<AppState>,
    Json(input): Json<CreateTimelineInput>,
) -> Result<(StatusCode, Json<DataResponse<TimelineEvent>>), AppError> {
    let role = sanitize_single_line(&input.role, "role", 1, 160)?;
    let company = sanitize_single_line(&input.company, "company", 1, 160)?;
    let description = sanitize_multiline(&input.description, "description", 1, 4000)?;
    if !(-1_000..=10_000).contains(&input.order_index) {
        return Err(AppError::Validation(
            "order_index must be between -1000 and 10000.".to_string(),
        ));
    }

    let data = state
        .supabase
        .create_timeline(json!({
            "role": role,
            "company": company,
            "description": description,
            "order_index": input.order_index,
        }))
        .await?;
    Ok((StatusCode::CREATED, Json(DataResponse { data })))
}

async fn update_timeline(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(input): Json<UpdateTimelineInput>,
) -> Result<Json<DataResponse<TimelineEvent>>, AppError> {
    let mut obj = Map::new();
    if let Some(raw) = input.role.as_deref() {
        obj.insert(
            "role".to_string(),
            Value::String(sanitize_single_line(raw, "role", 1, 160)?),
        );
    }
    if let Some(raw) = input.company.as_deref() {
        obj.insert(
            "company".to_string(),
            Value::String(sanitize_single_line(raw, "company", 1, 160)?),
        );
    }
    if let Some(raw) = input.description.as_deref() {
        obj.insert(
            "description".to_string(),
            Value::String(sanitize_multiline(raw, "description", 1, 4000)?),
        );
    }
    if let Some(idx) = input.order_index {
        if !(-1_000..=10_000).contains(&idx) {
            return Err(AppError::Validation(
                "order_index must be between -1000 and 10000.".to_string(),
            ));
        }
        obj.insert("order_index".to_string(), json!(idx));
    }

    let data = state.supabase.update_timeline(&id, obj).await?;
    Ok(Json(DataResponse { data }))
}

async fn delete_timeline(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OkResponse>, AppError> {
    state.supabase.delete_timeline(&id).await?;
    Ok(Json(OkResponse {
        ok: true,
        message: None,
    }))
}

// ── Gallery CRUD ────────────────────────────────────────────────────────────

async fn list_gallery(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Vec<GalleryItem>>>, AppError> {
    let data = state.supabase.list_gallery().await?;
    Ok(Json(DataResponse { data }))
}

async fn create_gallery(
    State(state): State<AppState>,
    Json(input): Json<CreateGalleryInput>,
) -> Result<(StatusCode, Json<DataResponse<GalleryItem>>), AppError> {
    let title = sanitize_single_line(&input.title, "title", 1, 160)?;
    let image_url = validate_http_url(&input.image_url, "image_url")?;
    let category = match input.category.as_deref() {
        None => "general".to_string(),
        Some(s) if s.trim().is_empty() => "general".to_string(),
        Some(s) => sanitize_single_line(s, "category", 1, 64)?,
    };
    let description = match input.description.as_deref() {
        None => None,
        Some(s) if s.trim().is_empty() => None,
        Some(s) => Some(sanitize_multiline(s, "description", 1, 2000)?),
    };

    let mut obj = Map::new();
    obj.insert("title".to_string(), Value::String(title));
    obj.insert("image_url".to_string(), Value::String(image_url));
    obj.insert("category".to_string(), Value::String(category));
    if let Some(desc) = description {
        obj.insert("description".to_string(), Value::String(desc));
    }

    let data = state
        .supabase
        .create_gallery_item(Value::Object(obj))
        .await?;
    Ok((StatusCode::CREATED, Json(DataResponse { data })))
}

async fn update_gallery(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(input): Json<UpdateGalleryInput>,
) -> Result<Json<DataResponse<GalleryItem>>, AppError> {
    let mut obj = Map::new();
    if let Some(raw) = input.title.as_deref() {
        obj.insert(
            "title".to_string(),
            Value::String(sanitize_single_line(raw, "title", 1, 160)?),
        );
    }
    if let Some(raw) = input.image_url.as_deref() {
        obj.insert(
            "image_url".to_string(),
            Value::String(validate_http_url(raw, "image_url")?),
        );
    }
    if let Some(raw) = input.category.as_deref() {
        obj.insert(
            "category".to_string(),
            Value::String(sanitize_single_line(raw, "category", 1, 64)?),
        );
    }
    if let Some(raw) = input.description.as_deref() {
        if raw.trim().is_empty() {
            obj.insert("description".to_string(), Value::Null);
        } else {
            obj.insert(
                "description".to_string(),
                Value::String(sanitize_multiline(raw, "description", 1, 2000)?),
            );
        }
    }

    let data = state.supabase.update_gallery_item(&id, obj).await?;
    Ok(Json(DataResponse { data }))
}

async fn delete_gallery(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<OkResponse>, AppError> {
    state.supabase.delete_gallery_item(&id).await?;
    Ok(Json(OkResponse {
        ok: true,
        message: None,
    }))
}

// ── Profile & Multipart Image Upload ────────────────────────────────────────

async fn get_profile(
    State(state): State<AppState>,
) -> Result<Json<DataResponse<Option<Profile>>>, AppError> {
    let data = state.supabase.get_profile().await?;
    Ok(Json(DataResponse { data }))
}

async fn upsert_profile(
    State(state): State<AppState>,
    Json(input): Json<UpsertProfileInput>,
) -> Result<Json<DataResponse<Profile>>, AppError> {
    let avatar_url = validate_http_url(&input.avatar_url, "avatar_url")?;
    let name = match input.name.as_deref() {
        None => None,
        Some(raw) if raw.trim().is_empty() => None,
        Some(raw) => Some(sanitize_single_line(raw, "name", 1, 120)?),
    };
    let timeline_watermark = match input.timeline_watermark.as_deref() {
        None => None,
        Some(raw) if raw.trim().is_empty() => Some("Zanqir".to_string()),
        Some(raw) => Some(sanitize_single_line(raw, "timeline_watermark", 1, 80)?),
    };

    let data = state
        .supabase
        .upsert_profile(name, avatar_url, timeline_watermark)
        .await?;
    Ok(Json(DataResponse { data }))
}

async fn upload_image(
    State(state): State<AppState>,
    mut multipart: Multipart,
) -> Result<(StatusCode, Json<DataResponse<UploadResult>>), AppError> {
    let mut folder: Option<String> = None;
    let mut file_bytes: Option<Bytes> = None;

    while let Some(mut field) = multipart
        .next_field()
        .await
        .map_err(|_| AppError::Validation("Invalid multipart upload payload.".to_string()))?
    {
        let field_name = field.name().unwrap_or("").to_string();
        match field_name.as_str() {
            "folder" => {
                let text = field
                    .text()
                    .await
                    .map_err(|_| AppError::Validation("Invalid folder field.".to_string()))?;
                folder = Some(text);
            }
            "file" => {
                if file_bytes.is_some() {
                    return Err(AppError::Validation(
                        "Only a single file may be uploaded per request.".to_string(),
                    ));
                }
                let mut buf = BytesMut::new();
                while let Some(chunk) = field.chunk().await.map_err(|_| {
                    AppError::PayloadTooLarge("Upload stream exceeded maximum size.")
                })? {
                    if buf.len() + chunk.len() > MAX_IMAGE_FILE_BYTES {
                        return Err(AppError::PayloadTooLarge(
                            "Image exceeds maximum allowed size of 5 MB.",
                        ));
                    }
                    buf.extend_from_slice(&chunk);
                }
                file_bytes = Some(buf.freeze());
            }
            _ => {
                // Drain and ignore unknown fields safely
            }
        }
    }

    let verified_folder = validate_upload_folder(folder.as_deref())?;
    let bytes = file_bytes
        .ok_or_else(|| AppError::Validation("Multipart field 'file' is required.".to_string()))?;
    let kind = validate_image_upload(&bytes)?;

    let data = state
        .supabase
        .upload_image(verified_folder, kind, bytes)
        .await?;

    Ok((StatusCode::CREATED, Json(DataResponse { data })))
}
