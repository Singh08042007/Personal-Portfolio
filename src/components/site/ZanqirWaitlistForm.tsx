'use client';

import React, { useEffect, useId, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Mail } from 'lucide-react';
import { cn } from '@/lib/cn';
import { portfolioService } from '@/services/portfolioService';
import { MagneticButton } from '@/components/ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type WaitlistStatus =
  | { type: 'idle' }
  | { type: 'success'; message: string }
  | { type: 'rate_limit'; message: string }
  | { type: 'error'; message: string };

export function ZanqirWaitlistForm() {
  const [email, setEmail] = useState('');
  // Hidden honeypot input (SEC-08)
  const [website, setWebsite] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<WaitlistStatus>({ type: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const emailInputId = useId();
  const errorId = `${emailInputId}-error`;

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || cooldownSeconds > 0) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFieldError('Please enter your email address to join the waitlist.');
      return;
    }
    if (trimmedEmail.length > 254 || !EMAIL_RE.test(trimmedEmail)) {
      setFieldError('Please enter a valid email address.');
      return;
    }

    setFieldError(undefined);
    setSubmitting(true);
    setStatus({ type: 'idle' });

    const result = await portfolioService.submitContactForm({
      name: 'Zanqir Beta Waitlist',
      email: trimmedEmail,
      subject: 'Zanqir Beta Sign Up',
      message: 'Requesting early private beta access to Zanqir cognitive compute nodes.',
      website,
    });

    setSubmitting(false);

    if (result.success) {
      setStatus({
        type: 'success',
        message:
          'Private beta request recorded. We will notify you as early access waves open.',
      });
      setEmail('');
      setWebsite('');
      return;
    }

    if (result.status === 429 || result.code === 'RATE_LIMITED') {
      const wait = result.retryAfterSeconds ?? 60;
      setCooldownSeconds(wait);
      setStatus({
        type: 'rate_limit',
        message: `Rate limit reached. Please wait ${wait} seconds before trying again.`,
      });
      return;
    }

    setStatus({
      type: 'error',
      message:
        result.error ||
        'Unable to process your waitlist registration right now. Please try again shortly.',
    });
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        {/* Hidden Honeypot Input (SEC-08) */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="zanqir-website">Website</label>
          <input
            id="zanqir-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {/* Luminous Floating VisionOS Spatial-Glass Pill Bar */}
        <div
          className={cn(
            'spatial-glass-elevated flex flex-col gap-2 rounded-2xl p-2 transition-[border-color,box-shadow] duration-200 focus-within:ring-2 sm:flex-row sm:items-center sm:rounded-full',
            fieldError
              ? 'border-danger/60 focus-within:ring-danger/25'
              : 'focus-within:border-primary/55 focus-within:ring-primary/20'
          )}
        >
          <div className="relative flex flex-1 items-center">
            <Mail
              className="pointer-events-none absolute left-4 h-4 w-4 text-muted"
              aria-hidden="true"
            />
            <input
              id={emailInputId}
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              required
              disabled={submitting}
              aria-label="Email address for Zanqir private beta"
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? errorId : undefined}
              placeholder="Enter your email for early access"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldError) setFieldError(undefined);
              }}
              className="h-11 w-full bg-transparent pl-11 pr-4 text-sm text-ink placeholder:text-muted/85 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <MagneticButton
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            disabled={cooldownSeconds > 0}
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            wrapperClassName="w-full sm:w-auto shrink-0"
            className="w-full whitespace-nowrap sm:w-auto"
          >
            {cooldownSeconds > 0
              ? `Wait ${cooldownSeconds}s`
              : submitting
                ? 'Registering...'
                : 'Request Access'}
          </MagneticButton>
        </div>

        {fieldError && (
          <p id={errorId} role="alert" className="px-4 text-left text-xs font-medium text-danger">
            {fieldError}
          </p>
        )}
      </form>

      {status.type === 'success' && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-success/30 bg-success/10 px-4 py-3 text-left text-xs font-medium text-success sm:text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{status.message}</p>
        </div>
      )}

      {status.type === 'rate_limit' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-warning/35 bg-warning/10 px-4 py-3 text-left text-xs font-medium text-warning sm:text-sm"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            {cooldownSeconds > 0
              ? `Too many waitlist requests from this connection. Please wait ${cooldownSeconds}s.`
              : status.message}
          </p>
        </div>
      )}

      {status.type === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-danger/35 bg-error-container/60 px-4 py-3 text-left text-xs font-medium text-danger sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{status.message}</p>
        </div>
      )}
    </div>
  );
}
