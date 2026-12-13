export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIMES)[number];

export type UploadFolder =
  | 'profile'
  | 'gallery'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'uploads';

export type ProjectCategory = 'flagship' | 'hackathon' | 'small';

export type FieldErrors = Record<string, string>;

const CONTROL_CHARS_SINGLE_LINE = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const ISO_OR_HUMAN_DATE_RE = /^[A-Za-z0-9\-/, ]+$/;

export function stripSingleLine(raw: string): string {
  return raw.replace(CONTROL_CHARS_SINGLE_LINE, '').trim();
}

export function stripMultiline(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(CONTROL_CHARS_MULTILINE, '')
    .trim();
}

/**
 * Validates and normalizes an external http:// or https:// URL, mirroring
 * backend/src/security.rs `validate_http_url`. Rejects javascript:, data:,
 * vbscript:, file:, protocol-relative //, #, control chars, and credentials.
 */
export function sanitizeHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  if (trimmed.startsWith('//')) return null;
  if (CONTROL_CHARS_SINGLE_LINE.test(trimmed)) {
    CONTROL_CHARS_SINGLE_LINE.lastIndex = 0;
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.trim()) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isSafeHttpUrl(raw?: string | null): boolean {
  return sanitizeHttpUrl(raw) !== null;
}

export function validateRequiredUrl(raw: string, label: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  if (trimmed.length > 2048) {
    return `${label} must be 2048 characters or fewer.`;
  }
  if (!isSafeHttpUrl(trimmed)) {
    return `${label} must be a valid http:// or https:// URL without embedded credentials.`;
  }
  return null;
}

export function validateOptionalUrl(raw: string, label: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 2048) {
    return `${label} must be 2048 characters or fewer.`;
  }
  if (!isSafeHttpUrl(trimmed)) {
    return `${label} must be a valid http:// or https:// URL.`;
  }
  return null;
}

export function validateSingleLineField(
  raw: string,
  label: string,
  minLen: number,
  maxLen: number
): string | null {
  const cleaned = stripSingleLine(raw);
  const len = Array.from(cleaned).length;
  if (len < minLen) {
    return minLen === 1
      ? `${label} is required.`
      : `${label} must be at least ${minLen} characters.`;
  }
  if (len > maxLen) {
    return `${label} must be ${maxLen} characters or fewer.`;
  }
  return null;
}

export function validateMultilineField(
  raw: string,
  label: string,
  minLen: number,
  maxLen: number
): string | null {
  const cleaned = stripMultiline(raw);
  const len = Array.from(cleaned).length;
  if (len < minLen) {
    return minLen === 1
      ? `${label} is required.`
      : `${label} must be at least ${minLen} characters.`;
  }
  if (len > maxLen) {
    return `${label} must be ${maxLen} characters or fewer.`;
  }
  return null;
}

export function validateDateField(raw: string, label: string): string | null {
  const cleaned = stripSingleLine(raw);
  if (!cleaned) return `${label} is required.`;
  if (cleaned.length < 4 || cleaned.length > 32) {
    return `${label} must be between 4 and 32 characters (e.g. YYYY-MM-DD).`;
  }
  if (!ISO_OR_HUMAN_DATE_RE.test(cleaned)) {
    return `${label} must use a valid date format (e.g. 2025-04-12).`;
  }
  return null;
}

export function validateEmailAddress(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Email address is required.';
  if (trimmed.length < 3 || trimmed.length > 254) {
    return 'Please enter a valid email address.';
  }
  if (/\s/.test(trimmed) || CONTROL_CHARS_SINGLE_LINE.test(trimmed)) {
    CONTROL_CHARS_SINGLE_LINE.lastIndex = 0;
    return 'Email address contains invalid characters.';
  }
  const parts = trimmed.split('@');
  if (parts.length !== 2) return 'Please enter a valid email address.';
  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !/^[A-Za-z0-9._%+-]+$/.test(local)
  ) {
    return 'Please enter a valid email address.';
  }
  if (!domain || domain.length < 4 || !domain.includes('.')) {
    return 'Please enter a valid email domain.';
  }
  const labels = domain.split('.');
  for (const seg of labels) {
    if (
      !seg ||
      seg.length > 63 ||
      seg.startsWith('-') ||
      seg.endsWith('-') ||
      !/^[A-Za-z0-9-]+$/.test(seg)
    ) {
      return 'Please enter a valid email domain.';
    }
  }
  const tld = labels[labels.length - 1] ?? '';
  if (tld.length < 2 || !/^[A-Za-z]+$/.test(tld)) {
    return 'Please enter a valid email domain.';
  }
  return null;
}

export function parseTechStack(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\n]/)) {
    const cleaned = stripSingleLine(part);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const emailErr = validateEmailAddress(input.email);
  if (emailErr) errors.email = emailErr;

  if (!input.password) {
    errors.password = 'Password is required.';
  } else if (input.password.length > 512) {
    errors.password = 'Password exceeds maximum length.';
  }
  return errors;
}

export interface ProjectFormValues {
  title: string;
  description: string;
  techStackText: string;
  image_url: string;
  live_url: string;
  github_url: string;
  featured: boolean;
  category: ProjectCategory;
}

export function validateProjectForm(values: ProjectFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const titleErr = validateSingleLineField(values.title, 'Project title', 1, 160);
  if (titleErr) errors.title = titleErr;

  const descErr = validateMultilineField(values.description, 'Description', 1, 4000);
  if (descErr) errors.description = descErr;

  const stack = parseTechStack(values.techStackText);
  if (stack.length === 0) {
    errors.tech_stack = 'Add at least one technology tag.';
  } else if (stack.length > 30) {
    errors.tech_stack = 'Tech stack cannot exceed 30 tags.';
  } else if (stack.some((item) => Array.from(item).length > 64)) {
    errors.tech_stack = 'Each technology tag must be 64 characters or fewer.';
  }

  if (!['flagship', 'hackathon', 'small'].includes(values.category)) {
    errors.category = 'Category must be Flagship, Hackathon, or Small.';
  }

  const imgErr = validateRequiredUrl(values.image_url, 'Preview image URL');
  if (imgErr) errors.image_url = imgErr;

  const liveErr = validateOptionalUrl(values.live_url, 'Live deployment URL');
  if (liveErr) errors.live_url = liveErr;

  const gitErr = validateOptionalUrl(values.github_url, 'Repository URL');
  if (gitErr) errors.github_url = gitErr;

  return errors;
}

export interface CertificationFormValues {
  title: string;
  issuer: string;
  issue_date: string;
  image_url: string;
  certificate_url: string;
}

export function validateCertificationForm(
  values: CertificationFormValues
): FieldErrors {
  const errors: FieldErrors = {};
  const titleErr = validateSingleLineField(values.title, 'Certification title', 1, 160);
  if (titleErr) errors.title = titleErr;

  const issuerErr = validateSingleLineField(values.issuer, 'Issuing organization', 1, 160);
  if (issuerErr) errors.issuer = issuerErr;

  const dateErr = validateDateField(values.issue_date, 'Issue date');
  if (dateErr) errors.issue_date = dateErr;

  const imgErr = validateRequiredUrl(values.image_url, 'Certificate image URL');
  if (imgErr) errors.image_url = imgErr;

  const verifyErr = validateOptionalUrl(values.certificate_url, 'Verification URL');
  if (verifyErr) errors.certificate_url = verifyErr;

  return errors;
}

export interface AchievementFormValues {
  title: string;
  description: string;
  date: string;
  image_url: string;
}

export function validateAchievementForm(values: AchievementFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const titleErr = validateSingleLineField(values.title, 'Achievement title', 1, 160);
  if (titleErr) errors.title = titleErr;

  const dateErr = validateDateField(values.date, 'Date');
  if (dateErr) errors.date = dateErr;

  const descErr = validateMultilineField(values.description, 'Description', 1, 4000);
  if (descErr) errors.description = descErr;

  const imgErr = validateOptionalUrl(values.image_url, 'Media image URL');
  if (imgErr) errors.image_url = imgErr;

  return errors;
}

export interface TimelineFormValues {
  role: string;
  company: string;
  description: string;
  order_index: number;
}

export function validateTimelineForm(values: TimelineFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const roleErr = validateSingleLineField(values.role, 'Role / title', 1, 160);
  if (roleErr) errors.role = roleErr;

  const compErr = validateSingleLineField(values.company, 'Organization / company', 1, 160);
  if (compErr) errors.company = compErr;

  const descErr = validateMultilineField(values.description, 'Description', 1, 4000);
  if (descErr) errors.description = descErr;

  if (
    !Number.isInteger(values.order_index) ||
    values.order_index < -1000 ||
    values.order_index > 10000
  ) {
    errors.order_index = 'Sequence order must be a whole number between -1000 and 10000.';
  }

  return errors;
}

export interface GalleryFormValues {
  title: string;
  category: string;
  description: string;
  image_url: string;
}

export function validateGalleryForm(values: GalleryFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const titleErr = validateSingleLineField(values.title, 'Artifact title', 1, 160);
  if (titleErr) errors.title = titleErr;

  const catCleaned = stripSingleLine(values.category);
  if (catCleaned && Array.from(catCleaned).length > 64) {
    errors.category = 'Category must be 64 characters or fewer.';
  }

  const descCleaned = stripMultiline(values.description);
  if (descCleaned && Array.from(descCleaned).length > 2000) {
    errors.description = 'Description must be 2000 characters or fewer.';
  }

  const imgErr = validateRequiredUrl(values.image_url, 'Image URL');
  if (imgErr) errors.image_url = imgErr;

  return errors;
}

export interface ProfileFormValues {
  name: string;
  avatar_url: string;
  timeline_watermark: string;
}

export function validateProfileForm(values: ProfileFormValues): FieldErrors {
  const errors: FieldErrors = {};
  const nameErr = validateSingleLineField(values.name, 'Display name', 1, 120);
  if (nameErr) errors.name = nameErr;

  const avatarErr = validateRequiredUrl(values.avatar_url, 'Portrait image URL');
  if (avatarErr) errors.avatar_url = avatarErr;

  if (stripSingleLine(values.timeline_watermark)) {
    const watermarkErr = validateSingleLineField(
      values.timeline_watermark,
      'Timeline background watermark',
      1,
      80
    );
    if (watermarkErr) errors.timeline_watermark = watermarkErr;
  }

  return errors;
}

export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (
    lowerName.endsWith('.svg') ||
    lowerName.endsWith('.svgz') ||
    lowerName.endsWith('.html') ||
    lowerName.endsWith('.htm') ||
    lowerName.endsWith('.xml') ||
    file.type === 'image/svg+xml'
  ) {
    return 'SVG, XML, and HTML files are blocked for security. Upload PNG, JPEG, WebP, or GIF.';
  }

  if (!ALLOWED_IMAGE_MIMES.includes(file.type as AllowedImageMime)) {
    return 'Unsupported format. Only PNG, JPEG, WebP, and GIF images are permitted (SVG is blocked).';
  }

  if (file.size <= 0) {
    return 'Selected file is empty.';
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return `File size (${formatBytes(file.size)}) exceeds the 5 MB maximum limit.`;
  }

  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  // Handle YYYY-MM-DD directly without timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, day] = iso.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1, day));
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function extractRetryAfterSeconds(
  message?: string | null,
  retryAfterHeader?: number | string | null,
  fallback = 60
): number {
  if (typeof retryAfterHeader === 'number' && Number.isFinite(retryAfterHeader) && retryAfterHeader > 0) {
    return Math.min(600, Math.max(1, Math.ceil(retryAfterHeader)));
  }
  if (typeof retryAfterHeader === 'string') {
    const parsed = Number.parseInt(retryAfterHeader, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(600, Math.max(1, parsed));
    }
  }
  if (message) {
    const match = message.match(/wait\s+(\d+)\s+second/i) ?? message.match(/(\d+)\s*s(?:ec)?/i);
    if (match) {
      const secs = Number.parseInt(match[1], 10);
      if (Number.isFinite(secs) && secs > 0) {
        return Math.min(600, Math.max(1, secs));
      }
    }
  }
  return fallback;
}
