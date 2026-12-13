import { ApiError, apiGet, apiPost, isApiError } from '@/lib/api';
import type {
  Achievement,
  ApiEnvelope,
  Certification,
  ContactSubmissionInput,
  GalleryItem,
  OkResponse,
  PortfolioBundle,
  Profile,
  Project,
  TimelineEvent,
} from '@/lib/types';

export type {
  Achievement,
  Certification,
  ContactMessage,
  ContactSubmissionInput,
  GalleryItem,
  PortfolioBundle,
  Profile,
  Project,
  ProjectCategory,
  TimelineEvent,
} from '@/lib/types';

export type ContactForm = ContactSubmissionInput;

const VISITOR_STORAGE_KEY = 'ds_visitor_id';
const SAFE_VISITOR_ID_RE = /^[A-Za-z0-9_.:-]{1,128}$/;
const SAFE_PROJECT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const SAFE_PAGE_PATH_RE = /^\/[A-Za-z0-9/_-]*$/;

function generateSecureVisitorId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return 'anonymous';
}

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'anonymous';
  try {
    const existing = window.sessionStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && SAFE_VISITOR_ID_RE.test(existing)) {
      return existing;
    }
    const created = generateSecureVisitorId();
    window.sessionStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return generateSecureVisitorId();
  }
}

export interface ContactSubmitResult {
  success: boolean;
  message?: string;
  error?: string;
  code?: string;
  status?: number;
  retryAfterSeconds?: number | null;
}

export const portfolioService = {
  async getPortfolio(): Promise<PortfolioBundle> {
    const res = await apiGet<ApiEnvelope<PortfolioBundle>>('/portfolio', {
      retryOn401: false,
    });
    return res.data;
  },

  async getProjects(): Promise<Project[]> {
    const res = await apiGet<ApiEnvelope<Project[]>>('/projects', {
      retryOn401: false,
    });
    return res.data;
  },

  async getCertifications(): Promise<Certification[]> {
    const res = await apiGet<ApiEnvelope<Certification[]>>('/certifications', {
      retryOn401: false,
    });
    return res.data;
  },

  /** Backwards-compatible alias for `getCertifications()` */
  async getCertificates(): Promise<Certification[]> {
    return this.getCertifications();
  },

  async getGallery(): Promise<GalleryItem[]> {
    const res = await apiGet<ApiEnvelope<GalleryItem[]>>('/gallery', {
      retryOn401: false,
    });
    return res.data;
  },

  async getAchievements(): Promise<Achievement[]> {
    const res = await apiGet<ApiEnvelope<Achievement[]>>('/achievements', {
      retryOn401: false,
    });
    return res.data;
  },

  async getTimelineEvents(): Promise<TimelineEvent[]> {
    const res = await apiGet<ApiEnvelope<TimelineEvent[]>>('/timeline', {
      retryOn401: false,
    });
    return res.data;
  },

  /** Alias for `getTimelineEvents()` */
  async getTimeline(): Promise<TimelineEvent[]> {
    return this.getTimelineEvents();
  },

  async getProfile(): Promise<Profile | null> {
    const res = await apiGet<ApiEnvelope<Profile | null>>('/profile', {
      retryOn401: false,
    });
    return res.data;
  },

  /**
   * Direct contact submission throwing `ApiError` on failure.
   */
  async submitContact(form: ContactSubmissionInput): Promise<OkResponse> {
    return apiPost<OkResponse>(
      '/contact',
      {
        name: form.name.trim(),
        email: form.email.trim(),
        ...(form.subject?.trim() ? { subject: form.subject.trim() } : {}),
        message: form.message.trim(),
        website: form.website ?? '',
      },
      { retryOn401: false }
    );
  },

  /**
   * Result-object contact submission helper returning sanitized feedback + rate-limit metadata.
   */
  async submitContactForm(form: ContactSubmissionInput): Promise<ContactSubmitResult> {
    try {
      const res = await this.submitContact(form);
      return {
        success: true,
        message: res.message || 'Transmission received.',
      };
    } catch (err) {
      if (isApiError(err)) {
        return {
          success: false,
          error: err.message,
          code: err.code,
          status: err.status,
          retryAfterSeconds: err.retryAfterSeconds,
        };
      }
      return {
        success: false,
        error: 'Unable to send message right now. Please try again shortly.',
      };
    }
  },

  /**
   * Non-blocking page-view telemetry (`POST /api/v1/analytics/page-view`).
   */
  async trackPageView(pagePath: string, visitorId?: string): Promise<void> {
    if (
      !pagePath ||
      pagePath.length > 256 ||
      pagePath.includes('..') ||
      pagePath.includes('//') ||
      !SAFE_PAGE_PATH_RE.test(pagePath)
    ) {
      return;
    }
    const vid =
      visitorId && SAFE_VISITOR_ID_RE.test(visitorId)
        ? visitorId
        : getOrCreateVisitorId();
    try {
      await apiPost<OkResponse>(
        '/analytics/page-view',
        { page_path: pagePath, visitor_id: vid },
        { retryOn401: false }
      );
    } catch (err) {
      if (!(err instanceof ApiError)) {
        // Non-critical telemetry; do not interrupt UI rendering
      }
    }
  },

  /**
   * Non-blocking project-view telemetry (`POST /api/v1/analytics/project-view`).
   * Rejects fake `default-*` placeholder IDs before network dispatch.
   */
  async trackProjectView(projectId: string, visitorId?: string): Promise<void> {
    if (
      !projectId ||
      projectId.startsWith('default-') ||
      !SAFE_PROJECT_ID_RE.test(projectId)
    ) {
      return;
    }
    const vid =
      visitorId && SAFE_VISITOR_ID_RE.test(visitorId)
        ? visitorId
        : getOrCreateVisitorId();
    try {
      await apiPost<OkResponse>(
        '/analytics/project-view',
        { project_id: projectId, visitor_id: vid },
        { retryOn401: false }
      );
    } catch {
      // Non-critical telemetry; do not interrupt UI rendering
    }
  },
};
