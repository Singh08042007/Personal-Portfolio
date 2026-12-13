import 'server-only';

import { ApiError } from './api';
import type {
  Achievement,
  ApiEnvelope,
  Certification,
  GalleryItem,
  HealthResponse,
  PortfolioBundle,
  Profile,
  Project,
  TimelineEvent,
} from './types';

const DEFAULT_SERVER_FETCH_TIMEOUT_MS = 5000;

export function getInternalApiOrigin(): string {
  return (process.env.API_INTERNAL_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
}

export function getInternalApiBase(): string {
  return `${getInternalApiOrigin()}/api/v1`;
}

export interface ServerFetchOptions {
  /**
   * Defaults to `'no-store'` so pages render fresh database state dynamically
   * and never fail static build prerendering when the API server is offline.
   * Pass a number (e.g. `60`) to opt into ISR revalidation.
   */
  revalidate?: number | false;
  tags?: string[];
  headers?: HeadersInit;
  timeoutMs?: number;
}

export async function serverApiGet<T>(
  path: string,
  options: ServerFetchOptions = {}
): Promise<T> {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const target = clean.startsWith('/api/v1')
    ? `${getInternalApiOrigin()}${clean}`
    : `${getInternalApiBase()}${clean}`;

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_SERVER_FETCH_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const fetchInit: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {
    method: 'GET',
    signal: controller.signal,
    headers: {
      Accept: 'application/json',
      ...options.headers,
    },
  };

  if (typeof options.revalidate === 'number') {
    fetchInit.next = {
      revalidate: options.revalidate,
      ...(options.tags ? { tags: options.tags } : {}),
    };
  } else {
    fetchInit.cache = 'no-store';
    if (options.tags) {
      fetchInit.next = { tags: options.tags };
    }
  }

  let res: Response;
  try {
    res = await fetch(target, fetchInit);
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'AbortError';
    throw new ApiError({
      status: timedOut ? 504 : 503,
      code: 'UPSTREAM_ERROR',
      message: timedOut
        ? 'Portfolio API service timed out.'
        : 'Portfolio API service is currently unreachable.',
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    let code = 'UPSTREAM_ERROR';
    let message = `Backend returned HTTP ${res.status}.`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.code) code = String(errBody.error.code);
      if (errBody?.error?.message) message = String(errBody.error.message);
    } catch {
      // ignore non-JSON body
    }
    throw new ApiError({
      status: res.status,
      code,
      message,
    });
  }

  return (await res.json()) as T;
}

export const EMPTY_PORTFOLIO_BUNDLE: PortfolioBundle = {
  profile: null,
  projects: [],
  certifications: [],
  achievements: [],
  timeline: [],
  gallery: [],
};

export async function fetchServerPortfolio(
  options?: ServerFetchOptions
): Promise<PortfolioBundle> {
  const res = await serverApiGet<ApiEnvelope<PortfolioBundle>>('/portfolio', options);
  return res.data;
}

/**
 * Non-throwing Server Component helper that returns `{ data, error }` so public pages
 * can render clean architectural empty/offline banners without crashing SSR if the
 * Rust API process is temporarily stopped. Never returns fake/dummy records.
 */
export async function fetchServerPortfolioSafe(
  options?: ServerFetchOptions
): Promise<{ data: PortfolioBundle; error: string | null }> {
  try {
    const data = await fetchServerPortfolio(options);
    return { data, error: null };
  } catch (err) {
    const message =
      err instanceof ApiError
        ? err.message
        : 'Portfolio API service is temporarily unavailable.';
    return {
      data: EMPTY_PORTFOLIO_BUNDLE,
      error: message,
    };
  }
}

export async function fetchServerProjects(options?: ServerFetchOptions): Promise<Project[]> {
  const res = await serverApiGet<ApiEnvelope<Project[]>>('/projects', options);
  return res.data;
}

export async function fetchServerCertifications(
  options?: ServerFetchOptions
): Promise<Certification[]> {
  const res = await serverApiGet<ApiEnvelope<Certification[]>>('/certifications', options);
  return res.data;
}

export async function fetchServerAchievements(
  options?: ServerFetchOptions
): Promise<Achievement[]> {
  const res = await serverApiGet<ApiEnvelope<Achievement[]>>('/achievements', options);
  return res.data;
}

export async function fetchServerTimeline(
  options?: ServerFetchOptions
): Promise<TimelineEvent[]> {
  const res = await serverApiGet<ApiEnvelope<TimelineEvent[]>>('/timeline', options);
  return res.data;
}

export async function fetchServerGallery(
  options?: ServerFetchOptions
): Promise<GalleryItem[]> {
  const res = await serverApiGet<ApiEnvelope<GalleryItem[]>>('/gallery', options);
  return res.data;
}

export async function fetchServerProfile(
  options?: ServerFetchOptions
): Promise<Profile | null> {
  const res = await serverApiGet<ApiEnvelope<Profile | null>>('/profile', options);
  return res.data;
}

export async function fetchServerHealth(): Promise<HealthResponse> {
  return serverApiGet<HealthResponse>('/health');
}
