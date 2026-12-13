'use client';

import React, { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import { isApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { ProjectCategory } from '@/lib/types';
import { SPRING_SNAPPY } from '@/components/ui';
import { extractRetryAfterSeconds, validateEmailAddress } from './validation';

export type AdminTabId =
  | 'overview'
  | 'contacts'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'timeline'
  | 'gallery'
  | 'profile';

export const ADMIN_TABS: ReadonlyArray<AdminTabId> = [
  'overview',
  'contacts',
  'projects',
  'certifications',
  'achievements',
  'timeline',
  'gallery',
  'profile',
];

export function isAdminTabId(raw: string | null | undefined): raw is AdminTabId {
  return typeof raw === 'string' && (ADMIN_TABS as ReadonlyArray<string>).includes(raw);
}

/* =============================================================================
   LINEAR × VISIONOS INPUT & BUTTON RECIPES
   Tuned for both Obsidian Dark (#050507) & Sunlit Porcelain Light (#F7F7F5).
   ============================================================================= */
export const INPUT_CLASS =
  'w-full rounded-xl border border-line bg-recessed/75 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 shadow-[inset_0_1px_2px_rgba(10,11,15,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-ink/15 focus:bg-surface-raised/95 dark:focus:bg-recessed focus:border-primary/65 focus:outline-none focus:ring-[3px] focus:ring-primary/20 disabled:opacity-55';

export const INPUT_ERROR_CLASS =
  'w-full rounded-xl border border-danger/70 bg-recessed/75 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 shadow-[inset_0_1px_2px_rgba(10,11,15,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] transition-[border-color,background-color,box-shadow] duration-150 focus:border-danger focus:outline-none focus:ring-[3px] focus:ring-danger/20 disabled:opacity-55';

export const PRIMARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs sm:text-sm font-medium tracking-[-0.01em] text-on-primary border border-primary/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(10,11,15,0.12),0_8px_20px_-6px_rgba(79,70,229,0.42)] transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-150 hover:bg-primary-container hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_24px_-6px_rgba(99,102,241,0.48)] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas';

export const SECONDARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-raised/85 specular-rim px-3.5 py-2 text-xs sm:text-sm font-medium tracking-[-0.01em] text-ink transition-[transform,background-color,border-color,color] duration-150 hover:bg-surface-container/75 hover:border-ink/20 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70';

export const DANGER_BTN_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-danger/25 bg-danger/[0.06] px-3 py-1.5 text-xs font-medium text-danger transition-[transform,background-color,border-color,color] duration-150 hover:bg-danger/15 hover:border-danger/45 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60';

export const ROW_ACTION_BTN_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-raised/70 px-2.5 py-1.5 text-xs font-medium text-body specular-rim transition-[transform,background-color,border-color,color] duration-150 hover:border-ink/20 hover:text-ink hover:bg-surface-container/60 active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70';

export const ROW_ICON_BTN_CLASS =
  'inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface-raised/70 text-body specular-rim transition-[transform,background-color,border-color,color] duration-150 hover:border-ink/20 hover:text-ink hover:bg-surface-container/60 active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70';

/* =============================================================================
   SPRING SEGMENTED FILTER CONTROL (Framer Motion layoutId pill)
   ============================================================================= */
export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface AdminSegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function AdminSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className,
}: AdminSegmentedControlProps<T>) {
  const uid = useId();
  const prefersReducedMotion = useReducedMotion();
  const indicatorId = `admin-seg-${uid}`;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex flex-wrap items-center gap-0.5 rounded-full border border-line bg-recessed/85 p-1 shadow-[inset_0_1px_2px_rgba(10,11,15,0.05)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]',
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'relative z-10 inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
              size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs',
              active ? 'text-ink' : 'text-body hover:text-ink'
            )}
          >
            {active && (
              <motion.span
                layoutId={indicatorId}
                transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-full bg-surface-raised dark:bg-surface-container-high border border-line/90 dark:border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_1px_3px_rgba(10,11,15,0.08)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.45)]"
              />
            )}
            <span className="capitalize">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'font-mono text-[10px] tabular-nums transition-colors',
                  active ? 'text-primary dark:text-secondary font-semibold' : 'text-muted'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* =============================================================================
   REFINED SEARCH INPUT
   ============================================================================= */
export interface AdminSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
}

export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
}: AdminSearchInputProps) {
  return (
    <div className={cn('relative w-full', className)}>
      <Search
        className="w-3.5 h-3.5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`${INPUT_CLASS} pl-9 pr-9 py-2 text-xs sm:text-sm`}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-muted hover:text-ink hover:bg-surface-container/70 transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-body"
        >
          {label}
          {required && (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {hint && <span className="font-mono text-[11px] text-muted tabular-nums">{hint}</span>}
      </div>
      {children}
      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export interface AdminErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function AdminErrorBanner({ message, onRetry }: AdminErrorBannerProps) {
  return (
    <div
      role="alert"
      className="spatial-glass rounded-2xl border-danger/30 bg-danger/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-ink">Request could not be completed</p>
          <p className="text-xs text-body mt-0.5 leading-relaxed">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${SECONDARY_BTN_CLASS} shrink-0`}>
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export interface ToastLike {
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
}

/**
 * Central sanitized API error handler for all Admin Studio panels.
 * Handles 401 session expiry, 403 authorization/CSRF errors, 429 rate limits,
 * and falls back to domain-safe messages (never exposing raw stack traces).
 */
export function handleAdminApiError(
  err: unknown,
  opts: {
    toast: ToastLike;
    onAuthExpired: () => void;
    title?: string;
    fallbackMessage?: string;
  }
): string {
  const title = opts.title ?? 'Action failed';
  const fallback = opts.fallbackMessage ?? 'Unable to complete the request. Please try again.';

  if (isApiError(err)) {
    if (err.status === 401) {
      opts.onAuthExpired();
      return 'Your session has expired. Please sign in again.';
    }
    if (err.status === 429) {
      const secs = extractRetryAfterSeconds(err.message, err.retryAfterSeconds, 60);
      const msg = `Rate limit reached. Please wait ${secs}s before retrying.`;
      opts.toast.warning('Too many requests', msg);
      return msg;
    }
    if (err.status === 403) {
      const msg =
        err.code === 'CSRF_FORBIDDEN'
          ? 'Security token expired. Refresh the page and try again.'
          : err.message || 'You are not authorized to perform this action.';
      opts.toast.error('Access denied', msg);
      return msg;
    }
    const msg = err.message || fallback;
    opts.toast.error(title, msg);
    return msg;
  }

  opts.toast.error(title, fallback);
  return fallback;
}

/**
 * Builds a strictly sanitized mailto: URI, validating email format and stripping control chars.
 */
export function buildSafeMailtoHref(email: string, subject?: string | null): string | null {
  if (validateEmailAddress(email) !== null) {
    return null;
  }
  const cleanEmail = email.trim();
  const cleanSubject = subject
    ? subject.replace(/[\r\n\u0000-\u001F\u007F]/g, '').trim()
    : '';
  if (!cleanSubject) {
    return `mailto:${encodeURIComponent(cleanEmail)}`;
  }
  const replySubject = cleanSubject.toLowerCase().startsWith('re:')
    ? cleanSubject
    : `Re: ${cleanSubject}`;
  return `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(replySubject)}`;
}

export function normalizeProjectCategory(raw?: string | null): ProjectCategory {
  if (raw === 'hackathon' || raw === 'small' || raw === 'flagship') {
    return raw;
  }
  return 'flagship';
}

export function getProjectCategoryBadge(category?: string | null): {
  label: string;
  value: ProjectCategory;
  className: string;
} {
  const value = normalizeProjectCategory(category);
  if (value === 'hackathon') {
    return {
      value,
      label: 'Hackathon',
      className: 'bg-secondary/10 text-secondary border-secondary/25',
    };
  }
  if (value === 'small') {
    return {
      value,
      label: 'Small',
      className: 'bg-success/10 text-success border-success/25',
    };
  }
  return {
    value: 'flagship',
    label: 'Flagship',
    className: 'bg-primary/10 text-primary dark:text-secondary border-primary/25',
  };
}
