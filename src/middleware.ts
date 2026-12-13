import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'ds_access_token';
const CSRF_COOKIE_NAME = 'ds_csrf_token';
const SESSION_CHECK_TIMEOUT_MS = 5000;
const ACCESS_TOKEN_SHAPE_RE = /^[\x21-\x7E]{16,4096}$/;
const CSRF_TOKEN_SHAPE_RE = /^[A-Za-z0-9_-]{32,256}$/;

function getInternalApiOrigin(): string {
  return (process.env.API_INTERNAL_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
}

function applyPrivateNoStoreHeaders(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

interface SessionCheckResult {
  authenticated: boolean;
  setCookies: string[];
}

async function verifyAdminSession(request: NextRequest): Promise<SessionCheckResult> {
  const accessToken = request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim();
  if (!accessToken || !ACCESS_TOKEN_SHAPE_RE.test(accessToken)) {
    return { authenticated: false, setCookies: [] };
  }

  const csrfToken = request.cookies.get(CSRF_COOKIE_NAME)?.value?.trim();
  const forwardedCookie =
    csrfToken && CSRF_TOKEN_SHAPE_RE.test(csrfToken)
      ? `${SESSION_COOKIE_NAME}=${accessToken}; ${CSRF_COOKIE_NAME}=${csrfToken}`
      : `${SESSION_COOKIE_NAME}=${accessToken}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SESSION_CHECK_TIMEOUT_MS);

  try {
    const res = await fetch(`${getInternalApiOrigin()}/api/v1/auth/session`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        Cookie: forwardedCookie,
      },
    });

    if (res.status !== 200) {
      return { authenticated: false, setCookies: [] };
    }

    const payload = (await res.json()) as {
      authenticated?: unknown;
      user?: { email?: unknown } | null;
    };

    const authenticated =
      payload?.authenticated === true &&
      typeof payload?.user?.email === 'string' &&
      payload.user.email.trim().length > 0;

    if (!authenticated) {
      return { authenticated: false, setCookies: [] };
    }

    const setCookies: string[] = [];
    const headersWithGetSetCookie = res.headers as Headers & {
      getSetCookie?: () => string[];
    };
    if (typeof headersWithGetSetCookie.getSetCookie === 'function') {
      setCookies.push(...headersWithGetSetCookie.getSetCookie());
    } else {
      const single = res.headers.get('set-cookie');
      if (single) setCookies.push(single);
    }

    return { authenticated: true, setCookies };
  } catch {
    // Fail closed if the backend session verifier is unreachable or times out
    return { authenticated: false, setCookies: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isLoginRoute = pathname === '/login' || pathname.startsWith('/login/');

  if (isAdminRoute) {
    const session = await verifyAdminSession(request);
    if (!session.authenticated) {
      const loginUrl = new URL('/login', request.url);
      return applyPrivateNoStoreHeaders(NextResponse.redirect(loginUrl, 307));
    }

    const response = applyPrivateNoStoreHeaders(NextResponse.next());
    for (const cookie of session.setCookies) {
      response.headers.append('Set-Cookie', cookie);
    }
    return response;
  }

  if (isLoginRoute) {
    // Redirect already-authenticated admins away from /login to /admin
    const session = await verifyAdminSession(request);
    if (session.authenticated) {
      const adminUrl = new URL('/admin', request.url);
      return applyPrivateNoStoreHeaders(NextResponse.redirect(adminUrl, 307));
    }
    return applyPrivateNoStoreHeaders(NextResponse.next());
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/login', '/login/:path*'],
};
