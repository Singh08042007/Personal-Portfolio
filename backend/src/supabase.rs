use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    sync::RwLock,
    time::Duration,
};

use axum::http::StatusCode;
use bytes::Bytes;
use chrono::{Days, NaiveDate, Utc};
use reqwest::Client;
use serde::{de::DeserializeOwned, Deserialize};
use serde_json::{json, Map, Value};
use uuid::Uuid;

use crate::{
    config::AppConfig,
    error::AppError,
    models::{
        Achievement, AdminOverview, AuthenticatedAdmin, Certification, ContactMessage,
        DailyViewPoint, GalleryItem, OverviewCounts, PagePathCount, PortfolioBundle, Profile,
        Project, TimelineEvent, UploadResult,
    },
    security::{sanitize_single_line, validate_and_encode_id, VerifiedImageKind},
};

const STORAGE_BUCKET: &str = "gallery-images";
const DEFAULT_TIMELINE_WATERMARK: &str = "Zanqir";

#[derive(Debug, Deserialize)]
pub struct SupabaseAuthTokenResponse {
    pub access_token: String,
    pub refresh_token: String,
    #[serde(default = "default_expires_in")]
    pub expires_in: u64,
    pub user: SupabaseRawUser,
}

fn default_expires_in() -> u64 {
    3600
}

#[derive(Debug, Deserialize)]
pub struct SupabaseRawUser {
    pub id: String,
    #[serde(default)]
    pub email: Option<String>,
}

#[derive(Debug, Deserialize)]
struct PageViewRow {
    #[serde(default)]
    created_at: Option<String>,
    #[serde(default)]
    page_path: Option<String>,
}

pub struct SupabaseClient {
    http: Client,
    supabase_url: String,
    anon_key: String,
    service_role_key: String,
    /// Fallback in-memory category map used ONLY when the upstream `projects` table
    /// does not yet have a `category` column in PostgREST's schema cache.
    project_category_fallback: RwLock<HashMap<String, String>>,
    /// Fallback cache & optional local settings file used when the upstream `profile` table
    /// does not yet have a `timeline_watermark` column in PostgREST's schema cache.
    timeline_watermark_fallback: RwLock<Option<String>>,
    settings_file_path: Option<PathBuf>,
}

impl SupabaseClient {
    pub fn new(cfg: &AppConfig) -> Result<Self, String> {
        let mut builder = Client::builder()
            .timeout(Duration::from_secs(15))
            .connect_timeout(Duration::from_secs(5));

        let is_test_client = cfg.supabase_url.starts_with("http://127.0.0.1")
            || cfg.supabase_url.starts_with("http://localhost")
            || cfg.supabase_url.contains("example.supabase.co");

        // Bypass proxy for loopback mock/local Supabase endpoints
        if cfg.supabase_url.starts_with("http://127.0.0.1")
            || cfg.supabase_url.starts_with("http://localhost")
        {
            builder = builder.no_proxy();
        } else if let Ok(cert_path) =
            std::env::var("SSL_CERT_FILE").or_else(|_| std::env::var("CURL_CA_BUNDLE"))
        {
            if let Ok(pem_bytes) = std::fs::read(cert_path.trim()) {
                if let Ok(certs) = reqwest::Certificate::from_pem_bundle(&pem_bytes) {
                    for cert in certs {
                        builder = builder.add_root_certificate(cert);
                    }
                } else if let Ok(cert) = reqwest::Certificate::from_pem(&pem_bytes) {
                    builder = builder.add_root_certificate(cert);
                }
            }
        }

        let http = builder
            .build()
            .map_err(|e| format!("Failed to construct HTTP client: {e}"))?;

        let settings_file_path = if is_test_client {
            None
        } else if Path::new("backend").is_dir() {
            Some(PathBuf::from("backend/.site-settings.json"))
        } else {
            Some(PathBuf::from(".site-settings.json"))
        };

        let initial_watermark = settings_file_path.as_ref().and_then(|path| {
            let meta = std::fs::metadata(path).ok()?;
            if meta.len() > 4096 {
                return None;
            }
            let raw = std::fs::read_to_string(path).ok()?;
            let parsed: Value = serde_json::from_str(&raw).ok()?;
            let candidate = parsed.get("timeline_watermark")?.as_str()?;
            sanitize_single_line(candidate, "timeline_watermark", 1, 80).ok()
        });

        Ok(Self {
            http,
            supabase_url: cfg.supabase_url.clone(),
            anon_key: cfg.supabase_anon_key.clone(),
            service_role_key: cfg.supabase_service_role_key.clone(),
            project_category_fallback: RwLock::new(HashMap::new()),
            timeline_watermark_fallback: RwLock::new(initial_watermark),
            settings_file_path,
        })
    }

    fn rest_url(&self, table_and_query: &str) -> String {
        format!("{}/rest/v1/{}", self.supabase_url, table_and_query)
    }

    fn auth_url(&self, path_and_query: &str) -> String {
        format!("{}/auth/v1/{}", self.supabase_url, path_and_query)
    }

    fn storage_object_url(&self, object_path: &str) -> String {
        format!(
            "{}/storage/v1/object/{}/{}",
            self.supabase_url, STORAGE_BUCKET, object_path
        )
    }

    pub fn storage_public_url(&self, object_path: &str) -> String {
        format!(
            "{}/storage/v1/object/public/{}/{}",
            self.supabase_url, STORAGE_BUCKET, object_path
        )
    }

    // ── Supabase Auth API ───────────────────────────────────────────────────

    pub async fn sign_in_with_password(
        &self,
        email: &str,
        password: &str,
    ) -> Result<SupabaseAuthTokenResponse, AppError> {
        let res = self
            .http
            .post(self.auth_url("token?grant_type=password"))
            .header("apikey", &self.anon_key)
            .header("Content-Type", "application/json")
            .json(&json!({
                "email": email,
                "password": password,
            }))
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("Auth login request failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() {
            res.json::<SupabaseAuthTokenResponse>()
                .await
                .map_err(|_| AppError::Upstream("Failed to decode Supabase auth token response".to_string()))
        } else if matches!(
            status.as_u16(),
            400 | 401 | 403 | 422
        ) {
            Err(AppError::InvalidCredentials)
        } else if status.as_u16() == 429 {
            Err(AppError::RateLimited {
                retry_after_secs: 60,
            })
        } else {
            Err(AppError::Upstream(format!(
                "Supabase Auth returned HTTP {}",
                status.as_u16()
            )))
        }
    }

    pub async fn refresh_session(
        &self,
        refresh_token: &str,
    ) -> Result<SupabaseAuthTokenResponse, AppError> {
        let res = self
            .http
            .post(self.auth_url("token?grant_type=refresh_token"))
            .header("apikey", &self.anon_key)
            .header("Content-Type", "application/json")
            .json(&json!({ "refresh_token": refresh_token }))
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("Auth refresh request failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() {
            res.json::<SupabaseAuthTokenResponse>()
                .await
                .map_err(|_| AppError::Upstream("Failed to decode Supabase refresh response".to_string()))
        } else if matches!(status.as_u16(), 400 | 401 | 403 | 422) {
            Err(AppError::Unauthorized(
                "Session expired. Please sign in again.",
            ))
        } else {
            Err(AppError::Upstream(format!(
                "Supabase Auth refresh returned HTTP {}",
                status.as_u16()
            )))
        }
    }

    pub async fn verify_access_token(
        &self,
        access_token: &str,
    ) -> Result<AuthenticatedAdmin, AppError> {
        let res = self
            .http
            .get(self.auth_url("user"))
            .header("apikey", &self.anon_key)
            .bearer_auth(access_token)
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("Auth user check failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() {
            let raw: SupabaseRawUser = res
                .json()
                .await
                .map_err(|_| AppError::Upstream("Failed to decode Supabase user payload".to_string()))?;
            let email = raw
                .email
                .map(|e| e.trim().to_string())
                .filter(|e| !e.is_empty())
                .ok_or(AppError::Unauthorized("Authenticated user has no email."))?;
            Ok(AuthenticatedAdmin { id: raw.id, email })
        } else if matches!(status.as_u16(), 400 | 401 | 403 | 404) {
            Err(AppError::Unauthorized("Session invalid or expired."))
        } else {
            Err(AppError::Upstream(format!(
                "Supabase Auth user check returned HTTP {}",
                status.as_u16()
            )))
        }
    }

    pub async fn revoke_access_token(&self, access_token: &str) {
        let _ = self
            .http
            .post(self.auth_url("logout"))
            .header("apikey", &self.anon_key)
            .bearer_auth(access_token)
            .send()
            .await;
    }

    // ── Low-Level PostgREST Helpers ─────────────────────────────────────────

    async fn get_rows<T: DeserializeOwned>(&self, table: &str, query: &str) -> Result<Vec<T>, AppError> {
        let url = self.rest_url(&format!("{table}?{query}"));
        let res = self
            .http
            .get(url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Accept", "application/json")
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("GET {table} failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() {
            res.json::<Vec<T>>()
                .await
                .map_err(|e| AppError::Upstream(format!("Failed decoding {table} JSON: {e}")))
        } else {
            let text = res.text().await.unwrap_or_default();
            Err(map_postgrest_error(table, status, &text))
        }
    }

    async fn insert_row_raw(&self, table: &str, payload: &Value) -> Result<(StatusCode, String), AppError> {
        let url = self.rest_url(table);
        let res = self
            .http
            .post(url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Content-Type", "application/json")
            .header("Prefer", "return=representation")
            .json(payload)
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("POST {table} failed: {}", e.without_url())))?;

        let status = res.status();
        let text = res.text().await.unwrap_or_default();
        Ok((status, text))
    }

    async fn insert_row<T: DeserializeOwned>(&self, table: &str, payload: &Value) -> Result<T, AppError> {
        let (status, text) = self.insert_row_raw(table, payload).await?;
        if status.is_success() {
            let mut rows: Vec<T> = serde_json::from_str(&text)
                .map_err(|e| AppError::Upstream(format!("Decode insert {table} failed: {e}")))?;
            rows.pop()
                .ok_or_else(|| AppError::Upstream(format!("Insert into {table} returned empty array")))
        } else {
            Err(map_postgrest_error(table, status, &text))
        }
    }

    async fn insert_no_return(&self, table: &str, payload: &Value) -> Result<(), AppError> {
        let url = self.rest_url(table);
        let res = self
            .http
            .post(url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Content-Type", "application/json")
            .header("Prefer", "return=minimal")
            .json(payload)
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("POST {table} failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() {
            Ok(())
        } else {
            let text = res.text().await.unwrap_or_default();
            Err(map_postgrest_error(table, status, &text))
        }
    }

    async fn update_row_raw(
        &self,
        table: &str,
        encoded_id: &str,
        payload: &Value,
    ) -> Result<(StatusCode, String), AppError> {
        let url = self.rest_url(&format!("{table}?id=eq.{encoded_id}"));
        let res = self
            .http
            .patch(url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Content-Type", "application/json")
            .header("Prefer", "return=representation")
            .json(payload)
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("PATCH {table} failed: {}", e.without_url())))?;

        let status = res.status();
        let text = res.text().await.unwrap_or_default();
        Ok((status, text))
    }

    async fn update_row<T: DeserializeOwned>(
        &self,
        table: &str,
        encoded_id: &str,
        payload: &Value,
    ) -> Result<T, AppError> {
        let (status, text) = self.update_row_raw(table, encoded_id, payload).await?;
        if status.is_success() {
            let mut rows: Vec<T> = serde_json::from_str(&text)
                .map_err(|e| AppError::Upstream(format!("Decode update {table} failed: {e}")))?;
            rows.pop().ok_or(AppError::NotFound("Record not found."))
        } else {
            Err(map_postgrest_error(table, status, &text))
        }
    }

    async fn delete_row_by_encoded_id(&self, table: &str, encoded_id: &str) -> Result<(), AppError> {
        let url = self.rest_url(&format!("{table}?id=eq.{encoded_id}"));
        let res = self
            .http
            .delete(url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Prefer", "return=representation")
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("DELETE {table} failed: {}", e.without_url())))?;

        let status = res.status();
        let text = res.text().await.unwrap_or_default();
        if status.is_success() {
            let deleted: Vec<Value> = serde_json::from_str(&text).unwrap_or_default();
            if deleted.is_empty() {
                return Err(AppError::NotFound("Record not found."));
            }
            Ok(())
        } else {
            Err(map_postgrest_error(table, status, &text))
        }
    }

    async fn count_table(&self, table: &str, allow_missing_table: bool) -> Result<u64, AppError> {
        let url = self.rest_url(&format!("{table}?select=id"));
        let res = self
            .http
            .head(url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Prefer", "count=exact")
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("HEAD {table} failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() || status == StatusCode::PARTIAL_CONTENT {
            let count = res
                .headers()
                .get("content-range")
                .and_then(|v| v.to_str().ok())
                .and_then(parse_content_range_total)
                .unwrap_or(0);
            Ok(count)
        } else if allow_missing_table && (status == StatusCode::NOT_FOUND || status == StatusCode::BAD_REQUEST) {
            Ok(0)
        } else {
            Err(AppError::Upstream(format!(
                "Count query on {table} returned HTTP {}",
                status.as_u16()
            )))
        }
    }

    // ── Domain Reads ────────────────────────────────────────────────────────

    pub async fn list_projects(&self) -> Result<Vec<Project>, AppError> {
        let mut rows: Vec<Project> = self
            .get_rows("projects", "select=*&order=created_at.desc")
            .await?;
        if let Ok(fallback) = self.project_category_fallback.read() {
            if !fallback.is_empty() {
                for proj in &mut rows {
                    if proj.category.is_none() {
                        if let Some(cat) = fallback.get(&proj.id) {
                            proj.category = Some(cat.clone());
                        }
                    }
                }
            }
        }
        Ok(rows)
    }

    pub async fn list_certifications(&self) -> Result<Vec<Certification>, AppError> {
        self.get_rows("certifications", "select=*&order=issue_date.desc")
            .await
    }

    pub async fn list_gallery(&self) -> Result<Vec<GalleryItem>, AppError> {
        self.get_rows("gallery", "select=*&order=created_at.desc")
            .await
    }

    pub async fn list_achievements(&self) -> Result<Vec<Achievement>, AppError> {
        self.get_rows("achievements", "select=*&order=date.desc")
            .await
    }

    pub async fn list_timeline(&self) -> Result<Vec<TimelineEvent>, AppError> {
        self.get_rows("timeline", "select=*&order=order_index.asc")
            .await
    }

    fn resolve_timeline_watermark(&self, db_val: Option<String>) -> String {
        if let Some(raw) = db_val {
            let trimmed = raw.trim();
            if !trimmed.is_empty() {
                return trimmed.to_string();
            }
        }
        if let Ok(guard) = self.timeline_watermark_fallback.read() {
            if let Some(ref cached) = *guard {
                let trimmed = cached.trim();
                if !trimmed.is_empty() {
                    return trimmed.to_string();
                }
            }
        }
        DEFAULT_TIMELINE_WATERMARK.to_string()
    }

    fn persist_timeline_watermark(&self, value: &str) {
        if let Ok(mut guard) = self.timeline_watermark_fallback.write() {
            *guard = Some(value.to_string());
        }
        if let Some(ref path) = self.settings_file_path {
            let payload = json!({ "timeline_watermark": value });
            if let Ok(serialized) = serde_json::to_string_pretty(&payload) {
                let tmp_path = path.with_extension("json.tmp");
                match std::fs::write(&tmp_path, serialized) {
                    Ok(()) => {
                        if let Err(err) = std::fs::rename(&tmp_path, path) {
                            let _ = std::fs::remove_file(&tmp_path);
                            tracing::warn!(
                                "Failed to atomically rename fallback timeline watermark to {}: {err}",
                                path.display()
                            );
                        }
                    }
                    Err(err) => {
                        tracing::warn!(
                            "Failed to persist fallback timeline watermark to {}: {err}",
                            path.display()
                        );
                    }
                }
            }
        }
    }

    pub async fn get_profile(&self) -> Result<Option<Profile>, AppError> {
        let rows: Vec<Profile> = self.get_rows("profile", "select=*&limit=1").await?;
        Ok(rows.into_iter().next().map(|mut profile| {
            profile.timeline_watermark =
                Some(self.resolve_timeline_watermark(profile.timeline_watermark));
            profile
        }))
    }

    pub async fn list_contacts(&self) -> Result<Vec<ContactMessage>, AppError> {
        self.get_rows("contacts", "select=*&order=created_at.desc")
            .await
    }

    pub async fn get_portfolio_bundle(&self) -> Result<PortfolioBundle, AppError> {
        let (profile, projects, certifications, achievements, timeline, gallery) = tokio::try_join!(
            self.get_profile(),
            self.list_projects(),
            self.list_certifications(),
            self.list_achievements(),
            self.list_timeline(),
            self.list_gallery(),
        )?;

        Ok(PortfolioBundle {
            profile,
            projects,
            certifications,
            achievements,
            timeline,
            gallery,
        })
    }

    // ── Public Writes (Contacts & Analytics) ────────────────────────────────

    pub async fn create_contact(
        &self,
        name: String,
        email: String,
        subject: Option<String>,
        message: String,
    ) -> Result<(), AppError> {
        let mut obj = Map::new();
        obj.insert("name".to_string(), Value::String(name));
        obj.insert("email".to_string(), Value::String(email));
        if let Some(sub) = subject {
            obj.insert("subject".to_string(), Value::String(sub));
        }
        obj.insert("message".to_string(), Value::String(message));

        self.insert_no_return("contacts", &Value::Object(obj)).await
    }

    pub async fn record_page_view(&self, page_path: String, visitor_id: String) -> Result<(), AppError> {
        self.insert_no_return(
            "page_views",
            &json!({
                "page_path": page_path,
                "visitor_id": visitor_id,
            }),
        )
        .await
    }

    pub async fn record_project_view(
        &self,
        project_id: String,
        visitor_id: String,
    ) -> Result<(), AppError> {
        self.insert_no_return(
            "project_views",
            &json!({
                "project_id": project_id,
                "visitor_id": visitor_id,
            }),
        )
        .await
    }

    // ── Admin Overview & Analytics Aggregation ──────────────────────────────

    async fn get_14_day_page_views(
        &self,
    ) -> Result<(Vec<DailyViewPoint>, Vec<PagePathCount>), AppError> {
        let today: NaiveDate = Utc::now().date_naive();
        let start_date = today
            .checked_sub_days(Days::new(13))
            .unwrap_or(today);

        let mut day_buckets: Vec<(NaiveDate, u64)> = (0..14)
            .map(|offset| {
                let d = start_date
                    .checked_add_days(Days::new(offset))
                    .unwrap_or(today);
                (d, 0u64)
            })
            .collect();

        let start_iso = format!("{}T00:00:00Z", start_date.format("%Y-%m-%d"));
        let query = format!(
            "select=created_at,page_path&created_at=gte.{start_iso}&order=created_at.asc&limit=10000"
        );

        let rows: Vec<PageViewRow> = match self.get_rows("page_views", &query).await {
            Ok(r) => r,
            Err(_) => {
                // Gracefully degrade to zero-filled 14-day series if page_views lacks created_at
                let zero_series = day_buckets
                    .into_iter()
                    .map(|(d, views)| DailyViewPoint {
                        date: d.format("%Y-%m-%d").to_string(),
                        views,
                    })
                    .collect();
                return Ok((zero_series, Vec::new()));
            }
        };

        let mut path_counts: HashMap<String, u64> = HashMap::new();
        for row in rows {
            if let Some(ts) = row.created_at.as_deref() {
                if let Some(date_prefix) = ts.get(0..10) {
                    if let Ok(parsed_date) = NaiveDate::parse_from_str(date_prefix, "%Y-%m-%d") {
                        if let Some(bucket) = day_buckets.iter_mut().find(|(d, _)| *d == parsed_date)
                        {
                            bucket.1 += 1;
                        }
                    }
                }
            }
            if let Some(path) = row.page_path {
                let trimmed = path.trim();
                if !trimmed.is_empty() {
                    *path_counts.entry(trimmed.to_string()).or_insert(0) += 1;
                }
            }
        }

        let daily_series = day_buckets
            .into_iter()
            .map(|(d, views)| DailyViewPoint {
                date: d.format("%Y-%m-%d").to_string(),
                views,
            })
            .collect();

        let mut top_pages: Vec<PagePathCount> = path_counts
            .into_iter()
            .map(|(page_path, views)| PagePathCount { page_path, views })
            .collect();
        top_pages.sort_by(|a, b| b.views.cmp(&a.views).then_with(|| a.page_path.cmp(&b.page_path)));
        top_pages.truncate(10);

        Ok((daily_series, top_pages))
    }

    pub async fn get_admin_overview(&self) -> Result<AdminOverview, AppError> {
        let (
            contacts_count,
            projects_count,
            certs_count,
            achievements_count,
            timeline_count,
            gallery_count,
            page_views_count,
            project_views_count,
            (daily_page_views, top_pages),
            recent_contacts,
        ) = tokio::try_join!(
            self.count_table("contacts", false),
            self.count_table("projects", false),
            self.count_table("certifications", false),
            self.count_table("achievements", false),
            self.count_table("timeline", false),
            self.count_table("gallery", true),
            self.count_table("page_views", true),
            self.count_table("project_views", true),
            self.get_14_day_page_views(),
            self.get_rows::<ContactMessage>("contacts", "select=*&order=created_at.desc&limit=5"),
        )?;

        Ok(AdminOverview {
            counts: OverviewCounts {
                contacts: contacts_count,
                projects: projects_count,
                certifications: certs_count,
                achievements: achievements_count,
                timeline: timeline_count,
                gallery: gallery_count,
                page_views: page_views_count,
                project_views: project_views_count,
            },
            daily_page_views,
            top_pages,
            recent_contacts,
        })
    }

    // ── Admin CRUD Operations ───────────────────────────────────────────────

    pub async fn delete_contact(&self, raw_id: &str) -> Result<(), AppError> {
        let encoded = validate_and_encode_id(raw_id)?;
        self.delete_row_by_encoded_id("contacts", &encoded).await
    }

    /// Inserts a project and gracefully retries without `category` if the upstream
    /// PostgREST schema lacks the optional `projects.category` column.
    pub async fn create_project(
        &self,
        mut payload: Map<String, Value>,
        requested_category: Option<String>,
    ) -> Result<Project, AppError> {
        if let Some(ref cat) = requested_category {
            payload.insert("category".to_string(), Value::String(cat.clone()));
        }

        let (status, text) = self
            .insert_row_raw("projects", &Value::Object(payload.clone()))
            .await?;

        if status.is_success() {
            let mut rows: Vec<Project> = serde_json::from_str(&text)
                .map_err(|e| AppError::Upstream(format!("Decode project insert failed: {e}")))?;
            return rows
                .pop()
                .ok_or_else(|| AppError::Upstream("Project insert returned empty array".to_string()));
        }

        if requested_category.is_some() && is_missing_column_error(status, &text, "category") {
            tracing::warn!("Upstream 'projects.category' column absent in PostgREST; retrying insert without category");
            payload.remove("category");
            let mut created: Project = self
                .insert_row("projects", &Value::Object(payload))
                .await?;
            if let Some(cat) = requested_category {
                if let Ok(mut fallback) = self.project_category_fallback.write() {
                    fallback.insert(created.id.clone(), cat.clone());
                }
                created.category = Some(cat);
            }
            return Ok(created);
        }

        Err(map_postgrest_error("projects", status, &text))
    }

    /// Updates a project and gracefully handles missing `projects.category` column in PostgREST.
    pub async fn update_project(
        &self,
        raw_id: &str,
        mut payload: Map<String, Value>,
        requested_category: Option<String>,
    ) -> Result<Project, AppError> {
        let encoded_id = validate_and_encode_id(raw_id)?;
        if let Some(ref cat) = requested_category {
            payload.insert("category".to_string(), Value::String(cat.clone()));
        }
        if payload.is_empty() {
            return Err(AppError::Validation(
                "At least one field must be provided for update.".to_string(),
            ));
        }

        let (status, text) = self
            .update_row_raw("projects", &encoded_id, &Value::Object(payload.clone()))
            .await?;

        if status.is_success() {
            let mut rows: Vec<Project> = serde_json::from_str(&text)
                .map_err(|e| AppError::Upstream(format!("Decode project update failed: {e}")))?;
            return rows.pop().ok_or(AppError::NotFound("Project not found."));
        }

        if requested_category.is_some() && is_missing_column_error(status, &text, "category") {
            tracing::warn!("Upstream 'projects.category' column absent in PostgREST; handling category update gracefully");
            payload.remove("category");

            let mut project: Project = if payload.is_empty() {
                let mut rows: Vec<Project> = self
                    .get_rows("projects", &format!("select=*&id=eq.{encoded_id}&limit=1"))
                    .await?;
                rows.pop().ok_or(AppError::NotFound("Project not found."))?
            } else {
                self.update_row("projects", &encoded_id, &Value::Object(payload))
                    .await?
            };

            if let Some(cat) = requested_category {
                if let Ok(mut fallback) = self.project_category_fallback.write() {
                    fallback.insert(project.id.clone(), cat.clone());
                }
                project.category = Some(cat);
            }
            return Ok(project);
        }

        Err(map_postgrest_error("projects", status, &text))
    }

    pub async fn delete_project(&self, raw_id: &str) -> Result<(), AppError> {
        let encoded = validate_and_encode_id(raw_id)?;
        self.delete_row_by_encoded_id("projects", &encoded).await?;
        if let Ok(mut fallback) = self.project_category_fallback.write() {
            fallback.remove(raw_id.trim());
        }
        Ok(())
    }

    pub async fn create_certification(
        &self,
        payload: Value,
    ) -> Result<Certification, AppError> {
        self.insert_row("certifications", &payload).await
    }

    pub async fn update_certification(
        &self,
        raw_id: &str,
        payload: Map<String, Value>,
    ) -> Result<Certification, AppError> {
        if payload.is_empty() {
            return Err(AppError::Validation(
                "At least one field must be provided for update.".to_string(),
            ));
        }
        let encoded = validate_and_encode_id(raw_id)?;
        self.update_row("certifications", &encoded, &Value::Object(payload))
            .await
    }

    pub async fn delete_certification(&self, raw_id: &str) -> Result<(), AppError> {
        let encoded = validate_and_encode_id(raw_id)?;
        self.delete_row_by_encoded_id("certifications", &encoded)
            .await
    }

    pub async fn create_achievement(&self, payload: Value) -> Result<Achievement, AppError> {
        self.insert_row("achievements", &payload).await
    }

    pub async fn update_achievement(
        &self,
        raw_id: &str,
        payload: Map<String, Value>,
    ) -> Result<Achievement, AppError> {
        if payload.is_empty() {
            return Err(AppError::Validation(
                "At least one field must be provided for update.".to_string(),
            ));
        }
        let encoded = validate_and_encode_id(raw_id)?;
        self.update_row("achievements", &encoded, &Value::Object(payload))
            .await
    }

    pub async fn delete_achievement(&self, raw_id: &str) -> Result<(), AppError> {
        let encoded = validate_and_encode_id(raw_id)?;
        self.delete_row_by_encoded_id("achievements", &encoded)
            .await
    }

    pub async fn create_timeline(&self, payload: Value) -> Result<TimelineEvent, AppError> {
        self.insert_row("timeline", &payload).await
    }

    pub async fn update_timeline(
        &self,
        raw_id: &str,
        payload: Map<String, Value>,
    ) -> Result<TimelineEvent, AppError> {
        if payload.is_empty() {
            return Err(AppError::Validation(
                "At least one field must be provided for update.".to_string(),
            ));
        }
        let encoded = validate_and_encode_id(raw_id)?;
        self.update_row("timeline", &encoded, &Value::Object(payload))
            .await
    }

    pub async fn delete_timeline(&self, raw_id: &str) -> Result<(), AppError> {
        let encoded = validate_and_encode_id(raw_id)?;
        self.delete_row_by_encoded_id("timeline", &encoded).await
    }

    pub async fn create_gallery_item(&self, payload: Value) -> Result<GalleryItem, AppError> {
        self.insert_row("gallery", &payload).await
    }

    pub async fn update_gallery_item(
        &self,
        raw_id: &str,
        payload: Map<String, Value>,
    ) -> Result<GalleryItem, AppError> {
        if payload.is_empty() {
            return Err(AppError::Validation(
                "At least one field must be provided for update.".to_string(),
            ));
        }
        let encoded = validate_and_encode_id(raw_id)?;
        self.update_row("gallery", &encoded, &Value::Object(payload))
            .await
    }

    pub async fn delete_gallery_item(&self, raw_id: &str) -> Result<(), AppError> {
        let encoded = validate_and_encode_id(raw_id)?;
        self.delete_row_by_encoded_id("gallery", &encoded).await
    }

    pub async fn upsert_profile(
        &self,
        name: Option<String>,
        avatar_url: String,
        timeline_watermark: Option<String>,
    ) -> Result<Profile, AppError> {
        let target_watermark = timeline_watermark
            .clone()
            .unwrap_or_else(|| self.resolve_timeline_watermark(None));

        if let Some(current) = self.get_profile().await? {
            let encoded_id = validate_and_encode_id(&current.id)?;
            let mut obj = Map::new();
            obj.insert("avatar_url".to_string(), Value::String(avatar_url));
            if let Some(n) = name {
                obj.insert("name".to_string(), Value::String(n));
            }
            obj.insert(
                "timeline_watermark".to_string(),
                Value::String(target_watermark.clone()),
            );

            let (status, text) = self
                .update_row_raw("profile", &encoded_id, &Value::Object(obj.clone()))
                .await?;

            if status.is_success() {
                let mut rows: Vec<Profile> = serde_json::from_str(&text).map_err(|e| {
                    AppError::Upstream(format!("Decode update profile failed: {e}"))
                })?;
                let mut profile = rows.pop().ok_or(AppError::NotFound("Record not found."))?;
                self.persist_timeline_watermark(&target_watermark);
                profile.timeline_watermark =
                    Some(self.resolve_timeline_watermark(profile.timeline_watermark));
                return Ok(profile);
            }

            if is_missing_column_error(status, &text, "timeline_watermark") {
                tracing::warn!("Upstream 'profile.timeline_watermark' column absent in PostgREST; persisting locally");
                obj.remove("timeline_watermark");
                let mut profile: Profile = self
                    .update_row("profile", &encoded_id, &Value::Object(obj))
                    .await?;
                self.persist_timeline_watermark(&target_watermark);
                profile.timeline_watermark = Some(target_watermark);
                return Ok(profile);
            }

            Err(map_postgrest_error("profile", status, &text))
        } else {
            let resolved_name = name.unwrap_or_else(|| "Deepinder Singh".to_string());
            let mut obj = Map::new();
            obj.insert("name".to_string(), Value::String(resolved_name));
            obj.insert("avatar_url".to_string(), Value::String(avatar_url));
            obj.insert(
                "timeline_watermark".to_string(),
                Value::String(target_watermark.clone()),
            );

            let (status, text) = self.insert_row_raw("profile", &Value::Object(obj.clone())).await?;
            if status.is_success() {
                let mut rows: Vec<Profile> = serde_json::from_str(&text).map_err(|e| {
                    AppError::Upstream(format!("Decode insert profile failed: {e}"))
                })?;
                let mut profile = rows.pop().ok_or_else(|| {
                    AppError::Upstream("Insert into profile returned empty array".to_string())
                })?;
                self.persist_timeline_watermark(&target_watermark);
                profile.timeline_watermark =
                    Some(self.resolve_timeline_watermark(profile.timeline_watermark));
                return Ok(profile);
            }

            if is_missing_column_error(status, &text, "timeline_watermark") {
                tracing::warn!("Upstream 'profile.timeline_watermark' column absent in PostgREST; inserting without column");
                obj.remove("timeline_watermark");
                let mut profile: Profile = self
                    .insert_row("profile", &Value::Object(obj))
                    .await?;
                self.persist_timeline_watermark(&target_watermark);
                profile.timeline_watermark = Some(target_watermark);
                return Ok(profile);
            }

            Err(map_postgrest_error("profile", status, &text))
        }
    }

    // ── Supabase Storage (`gallery-images` bucket) ──────────────────────────

    pub async fn upload_image(
        &self,
        folder: &str,
        kind: VerifiedImageKind,
        bytes: Bytes,
    ) -> Result<UploadResult, AppError> {
        let size = bytes.len();
        let object_path = format!("{}/{}.{}", folder, Uuid::new_v4(), kind.extension());
        let upload_url = self.storage_object_url(&object_path);

        let res = self
            .http
            .post(upload_url)
            .header("apikey", &self.service_role_key)
            .bearer_auth(&self.service_role_key)
            .header("Content-Type", kind.mime_type())
            .header("x-upsert", "false")
            .header("Cache-Control", "max-age=3600")
            .body(bytes)
            .send()
            .await
            .map_err(|e| AppError::Upstream(format!("Storage upload request failed: {}", e.without_url())))?;

        let status = res.status();
        if status.is_success() {
            let url = self.storage_public_url(&object_path);
            Ok(UploadResult {
                url,
                path: object_path,
                content_type: kind.mime_type().to_string(),
                size,
            })
        } else {
            let body_snippet: String = res
                .text()
                .await
                .unwrap_or_default()
                .chars()
                .take(200)
                .collect();
            Err(AppError::Upstream(format!(
                "Supabase Storage upload returned HTTP {}: {}",
                status.as_u16(),
                body_snippet
            )))
        }
    }
}

pub fn parse_content_range_total(header_val: &str) -> Option<u64> {
    let (_, total_str) = header_val.split_once('/')?;
    let trimmed = total_str.trim();
    if trimmed == "*" {
        return None;
    }
    trimmed.parse::<u64>().ok()
}

pub fn is_missing_column_error(status: StatusCode, body_text: &str, column_name: &str) -> bool {
    if status != StatusCode::BAD_REQUEST && status != StatusCode::NOT_FOUND {
        return false;
    }
    let lower = body_text.to_ascii_lowercase();
    let col_lower = column_name.to_ascii_lowercase();
    lower.contains(&col_lower)
        && (lower.contains("pgrst204")
            || lower.contains("42703")
            || lower.contains("schema cache")
            || lower.contains("does not exist"))
}

fn map_postgrest_error(table: &str, status: StatusCode, body_text: &str) -> AppError {
    if body_text.contains("22P02") {
        return AppError::InvalidId("Identifier does not match expected record type.".to_string());
    }
    if body_text.contains("23503") {
        return AppError::NotFound("Referenced record does not exist.");
    }
    let snippet: String = body_text.chars().take(240).collect();
    AppError::Upstream(format!(
        "PostgREST {table} HTTP {}: {snippet}",
        status.as_u16()
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_postgrest_content_range_headers() {
        assert_eq!(parse_content_range_total("0-9/42"), Some(42));
        assert_eq!(parse_content_range_total("*/0"), Some(0));
        assert_eq!(parse_content_range_total("0-0/*"), None);
        assert_eq!(parse_content_range_total("invalid"), None);
    }

    #[test]
    fn detects_missing_category_column_errors() {
        let pgrst_err = r#"{"code":"PGRST204","details":null,"hint":null,"message":"Could not find the 'category' column of 'projects' in the schema cache"}"#;
        assert!(is_missing_column_error(
            StatusCode::BAD_REQUEST,
            pgrst_err,
            "category"
        ));

        let pg_err = r#"{"code":"42703","message":"column projects.category does not exist"}"#;
        assert!(is_missing_column_error(
            StatusCode::BAD_REQUEST,
            pg_err,
            "category"
        ));

        assert!(!is_missing_column_error(
            StatusCode::INTERNAL_SERVER_ERROR,
            pgrst_err,
            "category"
        ));
    }
}
