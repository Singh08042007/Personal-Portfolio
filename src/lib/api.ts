import type {
  Achievement,
  AchievementInput,
  AdminOverview,
  ApiEnvelope,
  ApiErrorCode,
  AuthLoginInput,
  AuthLoginResponse,
  AuthSessionResponse,
  Certification,
  CertificationInput,
  ContactMessage,
  ContactSubmissionInput,
  GalleryItem,
  GalleryItemInput,
  HealthResponse,
  OkResponse,
  PortfolioBundle,
  Profile,
  ProfileInput,
  Project,
  ProjectInput,
  TimelineEvent,
  TimelineEventInput,
  UploadFolder,
  UploadResult,
} from './types';

export { safeExternalUrl, safeImageUrl, safeRelativePath, isValidHttpUrl } from './url';

const PUBLIC_API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const API_BASE = `${PUBLIC_API_ORIGIN}/api/v1`;
const CSRF_COOKIE_NAME = 'ds_csrf_token';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly retryAfterSeconds: number | null;

  constructor(params: {
    status: number;
    code: ApiErrorCode;
    message: string;
    retryAfterSeconds?: number | null;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.retryAfterSeconds = params.retryAfterSeconds ?? null;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/**
 * Ephemeral in-memory CSRF token synced from `/auth/{login,session,refresh}` responses.
 * Never persisted to localStorage or sessionStorage.
 */
let inMemoryCsrfToken: string | null = null;
let inflightRefresh: Promise<boolean> | null = null;

export function setCsrfTokenMemory(token: string | null | undefined): void {
  if (typeof token === 'string' && token.trim().length > 0) {
    inMemoryCsrfToken = token.trim();
  } else if (token === null) {
    inMemoryCsrfToken = null;
  }
}

export function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return inMemoryCsrfToken;
  const rawCookie = document.cookie;
  if (rawCookie) {
    const parts = rawCookie.split(';');
    for (const part of parts) {
      const eqIdx = part.indexOf('=');
      if (eqIdx === -1) continue;
      const name = part.slice(0, eqIdx).trim();
      if (name === CSRF_COOKIE_NAME) {
        const value = decodeURIComponent(part.slice(eqIdx + 1).trim());
        if (value) {
          inMemoryCsrfToken = value;
          return value;
        }
      }
    }
  }
  return inMemoryCsrfToken;
}

function normalizePath(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (clean.startsWith('/api/v1/')) {
    return `${PUBLIC_API_ORIGIN}${clean}`;
  }
  if (clean === '/api/v1') {
    return API_BASE;
  }
  return `${API_BASE}${clean}`;
}

function isMutatingMethod(method: string): boolean {
  const upper = method.toUpperCase();
  return upper === 'POST' || upper === 'PUT' || upper === 'PATCH' || upper === 'DELETE';
}

function isAdminOrSessionPath(path: string): boolean {
  const clean = path.startsWith('/api/v1') ? path.slice('/api/v1'.length) : path;
  return clean.startsWith('/admin') || clean === '/auth/logout';
}

function parseRetryAfter(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const parsed = Number.parseInt(headerValue, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  const retryAfterSeconds = parseRetryAfter(res.headers.get('Retry-After'));
  let code: ApiErrorCode = res.status === 429 ? 'RATE_LIMITED' : 'INTERNAL_ERROR';
  let message = 'Request could not be completed.';

  try {
    const json = await res.json();
    if (json && typeof json === 'object' && 'error' in json && json.error) {
      const errObj = json.error as { code?: string; message?: string };
      if (typeof errObj.code === 'string' && errObj.code) {
        code = errObj.code;
      }
      if (typeof errObj.message === 'string' && errObj.message) {
        message = errObj.message;
      }
    }
  } catch {
    if (res.status === 401) {
      code = 'UNAUTHORIZED';
      message = 'Authentication required.';
    } else if (res.status === 403) {
      code = 'FORBIDDEN';
      message = 'Access denied.';
    } else if (res.status === 413) {
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Payload exceeds maximum allowed size.';
    } else if (res.status === 429) {
      code = 'RATE_LIMITED';
      message = 'Too many requests. Please wait before trying again.';
    }
  }

  return new ApiError({
    status: res.status,
    code,
    message,
    retryAfterSeconds,
  });
}

async function tryRefreshSession(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    try {
      const csrf = readCsrfCookie();
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (csrf) {
        headers['X-CSRF-Token'] = csrf;
      }

      const res = await fetch(normalizePath('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers,
      });

      if (!res.ok) {
        return false;
      }

      const data = (await res.json()) as Partial<AuthLoginResponse>;
      if (data?.csrf_token) {
        setCsrfTokenMemory(data.csrf_token);
      }
      return Boolean(data?.authenticated);
    } catch {
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

async function tryPrimeCsrfFromSession(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch(normalizePath('/auth/session'), {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<AuthSessionResponse>;
    if (data?.csrf_token) {
      setCsrfTokenMemory(data.csrf_token);
      return data.csrf_token;
    }
    return readCsrfCookie();
  } catch {
    return null;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body' | 'method'> {
  /** Override automatic single 401 refresh-retry behavior (defaults to true for `/admin/*`) */
  retryOn401?: boolean;
  /** Internal recursion guard */
  _isRetry?: boolean;
}

async function requestJson<T>(
  method: string,
  path: string,
  body?: unknown,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { retryOn401, _isRetry = false, headers: customHeaders, ...restInit } = options;
  const url = normalizePath(path);
  const mutating = isMutatingMethod(method);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = new Headers(customHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (mutating && !headers.has('X-CSRF-Token')) {
    const csrf = readCsrfCookie();
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...restInit,
      method,
      credentials: 'include',
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Check your connection and try again.',
    });
  }

  const shouldRetry401 =
    !_isRetry &&
    res.status === 401 &&
    (retryOn401 ?? isAdminOrSessionPath(path));

  if (shouldRetry401) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return requestJson<T>(method, path, body, {
        ...options,
        _isRetry: true,
      });
    }
  }

  if (!res.ok) {
    const apiErr = await parseErrorResponse(res);

    // Single automatic recovery on stale/missing CSRF token for authenticated mutations
    if (
      !_isRetry &&
      mutating &&
      res.status === 403 &&
      apiErr.code === 'CSRF_FORBIDDEN'
    ) {
      const primed = await tryPrimeCsrfFromSession();
      if (primed) {
        const retryHeaders = new Headers(customHeaders);
        retryHeaders.set('X-CSRF-Token', primed);
        return requestJson<T>(method, path, body, {
          ...options,
          headers: retryHeaders,
          _isRetry: true,
        });
      }
    }

    throw apiErr;
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const json = (await res.json()) as T;

  // Automatically sync in-memory CSRF token whenever auth endpoints return one
  if (
    json &&
    typeof json === 'object' &&
    'csrf_token' in json &&
    typeof (json as { csrf_token?: unknown }).csrf_token === 'string'
  ) {
    setCsrfTokenMemory((json as { csrf_token: string }).csrf_token);
  }

  if (path === '/auth/logout' || path.endsWith('/auth/logout')) {
    setCsrfTokenMemory(null);
  }

  return json;
}

export function apiGet<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  return requestJson<T>('GET', path, undefined, options);
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options?: ApiRequestOptions
): Promise<T> {
  return requestJson<T>('POST', path, body, options);
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: ApiRequestOptions
): Promise<T> {
  return requestJson<T>('PATCH', path, body, options);
}

export function apiPut<T>(
  path: string,
  body?: unknown,
  options?: ApiRequestOptions
): Promise<T> {
  return requestJson<T>('PUT', path, body, options);
}

export function apiDelete<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  return requestJson<T>('DELETE', path, undefined, options);
}

const ALLOWED_UPLOAD_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validated multipart image upload to `POST /api/v1/admin/upload`.
 * Pre-validates <= 5 MB and PNG/JPEG/WebP/GIF MIME (rejecting SVG/HTML) before network send.
 * Unwraps `{ data: UploadResult }` and returns `UploadResult`.
 */
export async function apiUpload(
  file: File,
  folder: UploadFolder = 'uploads',
  options?: ApiRequestOptions
): Promise<UploadResult> {
  if (!file) {
    throw new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Please select an image file to upload.',
    });
  }

  if (!ALLOWED_UPLOAD_MIMES.has(file.type)) {
    throw new ApiError({
      status: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Only PNG, JPEG, WebP, and GIF images are supported (SVG is not permitted).',
    });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError({
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Image exceeds the 5 MB maximum file size limit.',
    });
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const envelope = await requestJson<ApiEnvelope<UploadResult>>(
    'POST',
    '/admin/upload',
    formData,
    options
  );
  return envelope.data;
}

/**
 * Convenience typed Auth client (`/api/v1/auth/*`)
 */
export const authApi = {
  login(input: AuthLoginInput): Promise<AuthLoginResponse> {
    return apiPost<AuthLoginResponse>('/auth/login', input, { retryOn401: false });
  },
  async getSession(): Promise<AuthSessionResponse> {
    try {
      return await apiGet<AuthSessionResponse>('/auth/session', {
        cache: 'no-store',
        retryOn401: false,
      });
    } catch (err) {
      if (isApiError(err) && (err.status === 401 || err.status === 403)) {
        return {
          authenticated: false,
          user: null,
          error: { code: err.code, message: err.message },
        };
      }
      throw err;
    }
  },
  refresh(): Promise<AuthLoginResponse> {
    return apiPost<AuthLoginResponse>('/auth/refresh', undefined, { retryOn401: false });
  },
  logout(): Promise<OkResponse> {
    return apiPost<OkResponse>('/auth/logout', undefined, { retryOn401: false });
  },
};

/**
 * Convenience typed Admin CRUD client (`/api/v1/admin/*`, auto-unwrapping `{ data }`)
 */
export const adminApi = {
  async getOverview(): Promise<AdminOverview> {
    const res = await apiGet<ApiEnvelope<AdminOverview>>('/admin/overview', {
      cache: 'no-store',
    });
    return res.data;
  },

  // Contacts
  async listContacts(): Promise<ContactMessage[]> {
    const res = await apiGet<ApiEnvelope<ContactMessage[]>>('/admin/contacts', {
      cache: 'no-store',
    });
    return res.data;
  },
  deleteContact(id: string): Promise<OkResponse> {
    return apiDelete<OkResponse>(`/admin/contacts/${encodeURIComponent(id)}`);
  },

  // Projects
  async listProjects(): Promise<Project[]> {
    const res = await apiGet<ApiEnvelope<Project[]>>('/admin/projects', {
      cache: 'no-store',
    });
    return res.data;
  },
  async createProject(input: ProjectInput): Promise<Project> {
    const res = await apiPost<ApiEnvelope<Project>>('/admin/projects', input);
    return res.data;
  },
  async updateProject(id: string, input: Partial<ProjectInput>): Promise<Project> {
    const res = await apiPatch<ApiEnvelope<Project>>(
      `/admin/projects/${encodeURIComponent(id)}`,
      input
    );
    return res.data;
  },
  deleteProject(id: string): Promise<OkResponse> {
    return apiDelete<OkResponse>(`/admin/projects/${encodeURIComponent(id)}`);
  },

  // Certifications
  async listCertifications(): Promise<Certification[]> {
    const res = await apiGet<ApiEnvelope<Certification[]>>('/admin/certifications', {
      cache: 'no-store',
    });
    return res.data;
  },
  async createCertification(input: CertificationInput): Promise<Certification> {
    const res = await apiPost<ApiEnvelope<Certification>>('/admin/certifications', input);
    return res.data;
  },
  async updateCertification(
    id: string,
    input: Partial<CertificationInput>
  ): Promise<Certification> {
    const res = await apiPatch<ApiEnvelope<Certification>>(
      `/admin/certifications/${encodeURIComponent(id)}`,
      input
    );
    return res.data;
  },
  deleteCertification(id: string): Promise<OkResponse> {
    return apiDelete<OkResponse>(`/admin/certifications/${encodeURIComponent(id)}`);
  },

  // Achievements
  async listAchievements(): Promise<Achievement[]> {
    const res = await apiGet<ApiEnvelope<Achievement[]>>('/admin/achievements', {
      cache: 'no-store',
    });
    return res.data;
  },
  async createAchievement(input: AchievementInput): Promise<Achievement> {
    const res = await apiPost<ApiEnvelope<Achievement>>('/admin/achievements', input);
    return res.data;
  },
  async updateAchievement(
    id: string,
    input: Partial<AchievementInput>
  ): Promise<Achievement> {
    const res = await apiPatch<ApiEnvelope<Achievement>>(
      `/admin/achievements/${encodeURIComponent(id)}`,
      input
    );
    return res.data;
  },
  deleteAchievement(id: string): Promise<OkResponse> {
    return apiDelete<OkResponse>(`/admin/achievements/${encodeURIComponent(id)}`);
  },

  // Timeline
  async listTimeline(): Promise<TimelineEvent[]> {
    const res = await apiGet<ApiEnvelope<TimelineEvent[]>>('/admin/timeline', {
      cache: 'no-store',
    });
    return res.data;
  },
  async createTimelineEvent(input: TimelineEventInput): Promise<TimelineEvent> {
    const res = await apiPost<ApiEnvelope<TimelineEvent>>('/admin/timeline', input);
    return res.data;
  },
  async updateTimelineEvent(
    id: string,
    input: Partial<TimelineEventInput>
  ): Promise<TimelineEvent> {
    const res = await apiPatch<ApiEnvelope<TimelineEvent>>(
      `/admin/timeline/${encodeURIComponent(id)}`,
      input
    );
    return res.data;
  },
  deleteTimelineEvent(id: string): Promise<OkResponse> {
    return apiDelete<OkResponse>(`/admin/timeline/${encodeURIComponent(id)}`);
  },

  // Gallery
  async listGallery(): Promise<GalleryItem[]> {
    const res = await apiGet<ApiEnvelope<GalleryItem[]>>('/admin/gallery', {
      cache: 'no-store',
    });
    return res.data;
  },
  async createGalleryItem(input: GalleryItemInput): Promise<GalleryItem> {
    const res = await apiPost<ApiEnvelope<GalleryItem>>('/admin/gallery', input);
    return res.data;
  },
  async updateGalleryItem(
    id: string,
    input: Partial<GalleryItemInput>
  ): Promise<GalleryItem> {
    const res = await apiPatch<ApiEnvelope<GalleryItem>>(
      `/admin/gallery/${encodeURIComponent(id)}`,
      input
    );
    return res.data;
  },
  deleteGalleryItem(id: string): Promise<OkResponse> {
    return apiDelete<OkResponse>(`/admin/gallery/${encodeURIComponent(id)}`);
  },

  // Profile singleton
  async getProfile(): Promise<Profile | null> {
    const res = await apiGet<ApiEnvelope<Profile | null>>('/admin/profile', {
      cache: 'no-store',
    });
    return res.data;
  },
  async upsertProfile(input: ProfileInput): Promise<Profile> {
    const res = await apiPut<ApiEnvelope<Profile>>('/admin/profile', input);
    return res.data;
  },

  // Image Upload
  uploadImage: apiUpload,
};

/**
 * Public API helpers for client islands (contact form, analytics)
 */
export const publicApi = {
  checkHealth(): Promise<HealthResponse> {
    return apiGet<HealthResponse>('/health', { cache: 'no-store', retryOn401: false });
  },
  async getPortfolio(): Promise<PortfolioBundle> {
    const res = await apiGet<ApiEnvelope<PortfolioBundle>>('/portfolio', {
      retryOn401: false,
    });
    return res.data;
  },
  submitContact(input: ContactSubmissionInput): Promise<OkResponse> {
    return apiPost<OkResponse>('/contact', input, { retryOn401: false });
  },
  trackPageView(pagePath: string, visitorId?: string): Promise<OkResponse> {
    return apiPost<OkResponse>(
      '/analytics/page-view',
      { page_path: pagePath, visitor_id: visitorId },
      { retryOn401: false }
    );
  },
  trackProjectView(projectId: string, visitorId?: string): Promise<OkResponse> {
    return apiPost<OkResponse>(
      '/analytics/project-view',
      { project_id: projectId, visitor_id: visitorId },
      { retryOn401: false }
    );
  },
};
