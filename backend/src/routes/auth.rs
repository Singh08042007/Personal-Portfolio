use axum::{
    extract::State,
    http::{header, Extensions, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use serde::Serialize;

use crate::{
    error::{AppError, ErrorDetail},
    models::{AuthenticatedAdmin, LoginInput, OkResponse, SessionResponse},
    routes::AppState,
    security::{
        build_clear_cookies, build_csrf_cookie, build_session_cookies, extract_client_ip,
        extract_cookie, generate_csrf_token, is_well_formed_csrf_token, validate_email,
        verify_csrf, verify_origin, ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE,
    },
};

#[derive(Serialize)]
struct UnauthenticatedSessionBody {
    authenticated: bool,
    user: Option<AuthenticatedAdmin>,
    error: ErrorDetail,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/login", post(login))
        .route("/refresh", post(refresh))
        .route("/logout", post(logout))
        .route("/session", get(session))
}

async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
    Json(input): Json<LoginInput>,
) -> Result<Response, AppError> {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    state.rate_limiters.login.check(client_ip)?;

    verify_origin(&headers, &state.config.cors_allowed_origins, false)?;

    let email = validate_email(&input.email)?;
    if input.password.is_empty() || input.password.len() > 512 {
        return Err(AppError::InvalidCredentials);
    }

    let auth_res = state
        .supabase
        .sign_in_with_password(&email, &input.password)
        .await?;

    let user_email = auth_res
        .user
        .email
        .as_deref()
        .map(str::trim)
        .filter(|e| !e.is_empty())
        .ok_or(AppError::InvalidCredentials)?
        .to_string();

    if !state.config.is_admin_email_allowed(&user_email) {
        state
            .supabase
            .revoke_access_token(&auth_res.access_token)
            .await;
        tracing::warn!("Rejected login attempt from non-allowlisted account");
        // Return 401 INVALID_CREDENTIALS (identical to bad password) so login never acts as an oracle
        return Err(AppError::InvalidCredentials);
    }

    let csrf_token = generate_csrf_token();
    let cookies = build_session_cookies(
        &auth_res.access_token,
        auth_res.expires_in,
        &auth_res.refresh_token,
        &csrf_token,
        state.config.cookie_secure,
    );

    let body = Json(SessionResponse {
        authenticated: true,
        user: Some(AuthenticatedAdmin {
            id: auth_res.user.id,
            email: user_email,
        }),
        csrf_token: Some(csrf_token),
    });

    let mut response = (StatusCode::OK, body).into_response();
    for cookie in cookies {
        response.headers_mut().append(header::SET_COOKIE, cookie);
    }
    Ok(response)
}

async fn refresh(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
) -> Result<Response, AppError> {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    state.rate_limiters.session.check(client_ip)?;

    verify_origin(&headers, &state.config.cors_allowed_origins, true)?;
    verify_csrf(&headers)?;

    let refresh_token = extract_cookie(&headers, REFRESH_COOKIE).ok_or(
        AppError::Unauthorized("Refresh session cookie is missing."),
    )?;

    let auth_res = state.supabase.refresh_session(&refresh_token).await?;
    let user_email = auth_res
        .user
        .email
        .as_deref()
        .map(str::trim)
        .filter(|e| !e.is_empty())
        .ok_or(AppError::Unauthorized("Session user has no email."))?
        .to_string();

    if !state.config.is_admin_email_allowed(&user_email) {
        state
            .supabase
            .revoke_access_token(&auth_res.access_token)
            .await;
        let clear = build_clear_cookies(state.config.cookie_secure);
        let mut resp = AppError::Forbidden("Unauthorized account.").into_response();
        for c in clear {
            resp.headers_mut().append(header::SET_COOKIE, c);
        }
        return Ok(resp);
    }

    let csrf_token = generate_csrf_token();
    let cookies = build_session_cookies(
        &auth_res.access_token,
        auth_res.expires_in,
        &auth_res.refresh_token,
        &csrf_token,
        state.config.cookie_secure,
    );

    let body = Json(SessionResponse {
        authenticated: true,
        user: Some(AuthenticatedAdmin {
            id: auth_res.user.id,
            email: user_email,
        }),
        csrf_token: Some(csrf_token),
    });

    let mut response = (StatusCode::OK, body).into_response();
    for cookie in cookies {
        response.headers_mut().append(header::SET_COOKIE, cookie);
    }
    Ok(response)
}

async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
) -> Result<Response, AppError> {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    state.rate_limiters.session.check(client_ip)?;

    verify_origin(&headers, &state.config.cors_allowed_origins, true)?;
    verify_csrf(&headers)?;

    if let Some(access_token) = extract_cookie(&headers, ACCESS_COOKIE) {
        state.supabase.revoke_access_token(&access_token).await;
    }

    let clear = build_clear_cookies(state.config.cookie_secure);
    let mut response = (
        StatusCode::OK,
        Json(OkResponse {
            ok: true,
            message: Some("Signed out.".to_string()),
        }),
    )
        .into_response();
    for cookie in clear {
        response.headers_mut().append(header::SET_COOKIE, cookie);
    }
    Ok(response)
}

async fn session(
    State(state): State<AppState>,
    headers: HeaderMap,
    extensions: Extensions,
) -> Response {
    let client_ip = extract_client_ip(&headers, &extensions, &state.config.trusted_proxies);
    if let Err(err) = state.rate_limiters.session.check(client_ip) {
        return err.into_response();
    }

    let Some(access_token) = extract_cookie(&headers, ACCESS_COOKIE) else {
        return unauth_session_response(
            StatusCode::UNAUTHORIZED,
            "UNAUTHORIZED",
            "No active session.",
        );
    };

    let admin = match state.supabase.verify_access_token(&access_token).await {
        Ok(user) => user,
        Err(AppError::Unauthorized(msg)) => {
            return unauth_session_response(StatusCode::UNAUTHORIZED, "UNAUTHORIZED", msg);
        }
        Err(other) => return other.into_response(),
    };

    if !state.config.is_admin_email_allowed(&admin.email) {
        return unauth_session_response(
            StatusCode::FORBIDDEN,
            "FORBIDDEN",
            "Account is not authorized for admin access.",
        );
    }

    let existing_csrf = extract_cookie(&headers, CSRF_COOKIE)
        .filter(|t| is_well_formed_csrf_token(t));
    let mut minted_cookie = None;
    let csrf_token = match existing_csrf {
        Some(t) => t,
        None => {
            let fresh = generate_csrf_token();
            minted_cookie = Some(build_csrf_cookie(&fresh, state.config.cookie_secure));
            fresh
        }
    };

    let mut response = (
        StatusCode::OK,
        Json(SessionResponse {
            authenticated: true,
            user: Some(admin),
            csrf_token: Some(csrf_token),
        }),
    )
        .into_response();

    if let Some(cookie) = minted_cookie {
        response.headers_mut().append(header::SET_COOKIE, cookie);
    }
    response
}

fn unauth_session_response(status: StatusCode, code: &'static str, message: &str) -> Response {
    (
        status,
        Json(UnauthenticatedSessionBody {
            authenticated: false,
            user: None,
            error: ErrorDetail {
                code,
                message: message.to_string(),
            },
        }),
    )
        .into_response()
}
