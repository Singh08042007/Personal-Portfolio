'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Send } from 'lucide-react';
import { portfolioService } from '@/services/portfolioService';
import { Input, MagneticButton, SpotlightCard, Textarea } from '@/components/ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

type BannerState =
  | { type: 'idle' }
  | { type: 'success'; message: string }
  | { type: 'rate_limit'; message: string }
  | { type: 'error'; message: string };

export function ContactTransmissionForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  // Hidden honeypot field (SEC-08)
  const [website, setWebsite] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [banner, setBanner] = useState<BannerState>({ type: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const validate = (): FormErrors => {
    const errors: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      errors.name = 'Please enter your name.';
    } else if (trimmedName.length > 120) {
      errors.name = 'Name must be 120 characters or fewer.';
    }

    if (!trimmedEmail) {
      errors.email = 'Please enter your email address.';
    } else if (trimmedEmail.length > 254 || !EMAIL_RE.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (trimmedSubject.length > 200) {
      errors.subject = 'Subject must be 200 characters or fewer.';
    }

    if (!trimmedMessage) {
      errors.message = 'Please include a brief message.';
    } else if (trimmedMessage.length > 5000) {
      errors.message = 'Message must be 5,000 characters or fewer.';
    }

    return errors;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || cooldownSeconds > 0) return;

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setBanner({
        type: 'error',
        message: 'Please review the highlighted fields before transmitting.',
      });
      return;
    }

    setSubmitting(true);
    setBanner({ type: 'idle' });

    const result = await portfolioService.submitContactForm({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim() || undefined,
      message: message.trim(),
      website,
    });

    setSubmitting(false);

    if (result.success) {
      setBanner({
        type: 'success',
        message:
          result.message ||
          'Transmission received. Thank you for reaching out — I will respond shortly.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setWebsite('');
      setFieldErrors({});
      return;
    }

    if (result.status === 429 || result.code === 'RATE_LIMITED') {
      const wait = result.retryAfterSeconds ?? 60;
      setCooldownSeconds(wait);
      setBanner({
        type: 'rate_limit',
        message: `Rate limit reached. Please wait ${wait} seconds before sending another transmission.`,
      });
      return;
    }

    setBanner({
      type: 'error',
      message:
        result.error || 'Unable to send your message right now. Please try again shortly.',
    });
  };

  return (
    <SpotlightCard
      variant="elevated"
      accent="indigo"
      padding="none"
      className="rounded-3xl p-6 sm:p-8 lg:p-10"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {banner.type === 'success' && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-success/25 bg-success/[0.08] px-4 py-3.5 text-sm text-success"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="font-medium leading-relaxed">{banner.message}</p>
          </div>
        )}

        {banner.type === 'rate_limit' && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/[0.08] px-4 py-3.5 text-sm text-warning"
          >
            <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="font-medium leading-relaxed">
              {cooldownSeconds > 0
                ? `Too many submissions from this connection. Please wait ${cooldownSeconds}s before trying again.`
                : banner.message}
            </p>
          </div>
        )}

        {banner.type === 'error' && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-danger/30 bg-error-container/50 px-4 py-3.5 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="font-medium leading-relaxed">{banner.message}</p>
          </div>
        )}

        {/* Hidden Honeypot Input (SEC-08) */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Full Name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            maxLength={120}
            required
            value={name}
            error={fieldErrors.name}
            disabled={submitting}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }}
          />
          <Input
            label="Email Address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@domain.com"
            maxLength={254}
            required
            value={email}
            error={fieldErrors.email}
            disabled={submitting}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
          />
        </div>

        <Input
          label="Subject"
          name="subject"
          type="text"
          placeholder="Research collaboration, engineering role, or venture inquiry"
          maxLength={200}
          value={subject}
          error={fieldErrors.subject}
          disabled={submitting}
          onChange={(e) => {
            setSubject(e.target.value);
            if (fieldErrors.subject) setFieldErrors((prev) => ({ ...prev, subject: undefined }));
          }}
        />

        <Textarea
          label="Message"
          name="message"
          placeholder="Share a brief overview of your project, research topic, or inquiry..."
          rows={5}
          maxLength={5000}
          showCount
          required
          value={message}
          error={fieldErrors.message}
          disabled={submitting}
          onChange={(e) => {
            setMessage(e.target.value);
            if (fieldErrors.message) setFieldErrors((prev) => ({ ...prev, message: undefined }));
          }}
        />

        <div className="flex flex-col gap-4 border-t border-line/55 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] tracking-[0.02em] text-muted">
            Delivered directly to Deepinder Singh&apos;s inbox.
          </p>
          <MagneticButton
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            disabled={cooldownSeconds > 0}
            rightIcon={<Send className="h-4 w-4" aria-hidden="true" />}
            wrapperClassName="w-full sm:w-auto"
            className="w-full sm:w-auto"
          >
            {cooldownSeconds > 0
              ? `Retry in ${cooldownSeconds}s`
              : submitting
                ? 'Transmitting...'
                : 'Send Transmission'}
          </MagneticButton>
        </div>
      </form>
    </SpotlightCard>
  );
}
