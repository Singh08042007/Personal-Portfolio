// Domain & API contract types mirroring docs/api-contract.md

export type ProjectCategory = 'flagship' | 'hackathon' | 'small';

export interface Project {
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  image_url: string;
  live_url: string | null;
  github_url: string | null;
  featured: boolean;
  category: ProjectCategory | string | null;
  created_at: string | null;
}

export interface ProjectInput {
  title: string;
  description: string;
  tech_stack: string[];
  image_url: string;
  live_url?: string | null;
  github_url?: string | null;
  featured?: boolean;
  category?: ProjectCategory | string | null;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  issue_date: string;
  certificate_url: string | null;
  image_url: string;
  created_at: string | null;
}

export interface CertificationInput {
  title: string;
  issuer: string;
  issue_date: string;
  image_url: string;
  certificate_url?: string | null;
}

export interface GalleryItem {
  id: string;
  image_url: string;
  title: string;
  category: string;
  description: string | null;
  created_at: string | null;
}

export interface GalleryItemInput {
  title: string;
  image_url: string;
  category: string;
  description?: string | null;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  date: string;
  image_url: string | null;
  created_at: string | null;
}

export interface AchievementInput {
  title: string;
  description: string;
  date: string;
  image_url?: string | null;
}

export interface TimelineEvent {
  id: string;
  role: string;
  company: string;
  description: string;
  order_index: number;
  created_at: string | null;
}

export interface TimelineEventInput {
  role: string;
  company: string;
  description: string;
  order_index: number;
}

export interface Profile {
  id: string;
  name: string;
  avatar_url: string;
  timeline_watermark?: string | null;
  created_at: string | null;
}

export interface ProfileInput {
  name: string;
  avatar_url: string;
  timeline_watermark?: string | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  created_at: string | null;
}

export interface ContactSubmissionInput {
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  /** Hidden honeypot field — must remain empty "" or omitted for real visitors */
  website?: string;
}

export interface PortfolioBundle {
  profile: Profile | null;
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  timeline: TimelineEvent[];
  gallery: GalleryItem[];
}

export interface AdminOverviewCounts {
  contacts: number;
  projects: number;
  certifications: number;
  achievements: number;
  timeline: number;
  gallery: number;
  page_views: number;
  project_views: number;
}

export interface DailyPageViewPoint {
  date: string;
  views: number;
}

export interface TopPagePoint {
  page_path: string;
  views: number;
}

export interface AdminOverview {
  counts: AdminOverviewCounts;
  daily_page_views: DailyPageViewPoint[];
  top_pages: TopPagePoint[];
  recent_contacts: ContactMessage[];
}

export type UploadFolder =
  | 'profile'
  | 'gallery'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'uploads';

export interface UploadResult {
  url: string;
  path: string;
  content_type: string;
  size: number;
}

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
  csrf_token?: string;
  error?: {
    code: string;
    message: string;
  };
}

export interface AuthLoginInput {
  email: string;
  password: string;
}

export interface AuthLoginResponse {
  authenticated: true;
  user: AuthUser;
  csrf_token: string;
}

export interface OkResponse {
  ok: boolean;
  message?: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  timestamp: string;
}

export interface ApiEnvelope<T> {
  data: T;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_ID'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'CSRF_FORBIDDEN'
  | 'ORIGIN_FORBIDDEN'
  | 'NOT_FOUND'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'INTERNAL_ERROR'
  | 'UPSTREAM_ERROR'
  | string;
