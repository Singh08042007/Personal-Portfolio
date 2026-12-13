use axum::{
    http::{header, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;

#[derive(Debug)]
#[allow(dead_code)]
pub enum AppError {
    Validation(String),
    InvalidId(String),
    Unauthorized(&'static str),
    InvalidCredentials,
    Forbidden(&'static str),
    CsrfViolation(&'static str),
    OriginViolation(&'static str),
    NotFound(&'static str),
    PayloadTooLarge(&'static str),
    UnsupportedMediaType(&'static str),
    RateLimited { retry_after_secs: u64 },
    Upstream(String),
    Internal(String),
}

#[derive(Debug, Serialize)]
pub struct ErrorBody {
    pub error: ErrorDetail,
}

#[derive(Debug, Serialize)]
pub struct ErrorDetail {
    pub code: &'static str,
    pub message: String,
}

impl AppError {
    pub fn status_and_code(&self) -> (StatusCode, &'static str, String) {
        match self {
            AppError::Validation(msg) => (StatusCode::BAD_REQUEST, "VALIDATION_ERROR", msg.clone()),
            AppError::InvalidId(msg) => (StatusCode::BAD_REQUEST, "INVALID_ID", msg.clone()),
            AppError::Unauthorized(msg) => {
                (StatusCode::UNAUTHORIZED, "UNAUTHORIZED", (*msg).to_string())
            }
            AppError::InvalidCredentials => (
                StatusCode::UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid credentials or unauthorized access.".to_string(),
            ),
            AppError::Forbidden(msg) => (StatusCode::FORBIDDEN, "FORBIDDEN", (*msg).to_string()),
            AppError::CsrfViolation(msg) => {
                (StatusCode::FORBIDDEN, "CSRF_FORBIDDEN", (*msg).to_string())
            }
            AppError::OriginViolation(msg) => (
                StatusCode::FORBIDDEN,
                "ORIGIN_FORBIDDEN",
                (*msg).to_string(),
            ),
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, "NOT_FOUND", (*msg).to_string()),
            AppError::PayloadTooLarge(msg) => (
                StatusCode::PAYLOAD_TOO_LARGE,
                "PAYLOAD_TOO_LARGE",
                (*msg).to_string(),
            ),
            AppError::UnsupportedMediaType(msg) => (
                StatusCode::UNSUPPORTED_MEDIA_TYPE,
                "UNSUPPORTED_MEDIA_TYPE",
                (*msg).to_string(),
            ),
            AppError::RateLimited { retry_after_secs } => (
                StatusCode::TOO_MANY_REQUESTS,
                "RATE_LIMITED",
                format!(
                    "Too many requests. Please wait {} seconds before retrying.",
                    retry_after_secs
                ),
            ),
            AppError::Upstream(internal_detail) => {
                tracing::error!(detail = %internal_detail, "Upstream data service error");
                (
                    StatusCode::BAD_GATEWAY,
                    "UPSTREAM_ERROR",
                    "Upstream data service temporarily unavailable.".to_string(),
                )
            }
            AppError::Internal(internal_detail) => {
                tracing::error!(detail = %internal_detail, "Internal backend error");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "INTERNAL_ERROR",
                    "An unexpected server error occurred.".to_string(),
                )
            }
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let retry_after = match &self {
            AppError::RateLimited { retry_after_secs } => Some(*retry_after_secs),
            _ => None,
        };
        let (status, code, message) = self.status_and_code();
        let body = Json(ErrorBody {
            error: ErrorDetail { code, message },
        });

        let mut response = (status, body).into_response();
        if let Some(secs) = retry_after {
            if let Ok(val) = HeaderValue::from_str(&secs.to_string()) {
                response.headers_mut().insert(header::RETRY_AFTER, val);
            }
        }
        response
    }
}
