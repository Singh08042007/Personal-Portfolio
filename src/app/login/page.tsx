'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { authApi, isApiError } from '@/lib/api';
import { ThemeToggle } from '@/components/theme';
import {
  EASE_APPLE,
  MagneticButton,
  PrismHorizon,
  SpotlightCard,
} from '@/components/ui';
import {
  INPUT_CLASS,
  INPUT_ERROR_CLASS,
} from '@/components/admin/AdminPrimitives';
import {
  extractRetryAfterSeconds,
  validateLoginInput,
  type FieldErrors,
} from '@/components/admin/validation';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // Redirect directly to /admin if an active server-verified session already exists
  useEffect(() => {
    let active = true;
    async function verifyExistingSession() {
      try {
        const session = await authApi.getSession();
        if (active && session.authenticated && session.user) {
          router.replace('/admin');
          return;
        }
      } catch {
        // Ignore network/401 errors while probing existing session
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    void verifyExistingSession();
    return () => {
      active = false;
    };
  }, [router]);

  // Live 429 Retry-After countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownSeconds > 0) return;

    const errs = validateLoginInput({ email, password });
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setAuthError(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setAuthError(null);

    try {
      const res = await authApi.login({
        email: email.trim(),
        password,
      });
      if (res.authenticated) {
        router.replace('/admin');
        router.refresh();
      } else {
        setAuthError('Invalid email or password.');
      }
    } catch (err) {
      if (isApiError(err)) {
        if (err.status === 429 || err.code === 'RATE_LIMITED') {
          const secs = extractRetryAfterSeconds(err.message, err.retryAfterSeconds, 60);
          setCooldownSeconds(secs);
          setAuthError(null);
        } else if (err.status === 401 || err.code === 'INVALID_CREDENTIALS') {
          // Uniform generic message to prevent account enumeration
          setAuthError('Invalid email or password.');
        } else if (err.status === 403 || err.code === 'FORBIDDEN') {
          setAuthError('This account is not authorized for Admin Studio access.');
        } else if (err.status === 400 || err.code === 'VALIDATION_ERROR') {
          setAuthError('Please enter a valid email address and password.');
        } else {
          setAuthError('Authentication service is temporarily unavailable. Please try again.');
        }
      } else {
        setAuthError('Authentication service is temporarily unavailable. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isLocked = submitting || cooldownSeconds > 0;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink relative overflow-hidden">
      {/* Dual-Theme Calm Prism Horizon Backdrop + Radial Micro-Dot Field */}
      <PrismHorizon intensity="subtle" position="top" calm />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-dot-grid opacity-55 [mask-image:radial-gradient(ellipse_62%_56%_at_50%_42%,black_15%,transparent_80%)]"
      />

      {/* Ultra-clean Floating Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 flex items-center justify-between">
        <Link
          href="/"
          className="group spatial-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-body hover:text-ink hover:border-[var(--glass-border-hover)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
        >
          <ArrowLeft
            className="w-3.5 h-3.5 text-muted group-hover:text-ink group-hover:-translate-x-0.5 transition-transform duration-150"
            aria-hidden="true"
          />
          <span>Return to Portfolio</span>
        </Link>

        <ThemeToggle variant="pill" />
      </header>

      {/* Centered VisionOS Spatial Glass Vault */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.52, ease: EASE_APPLE }}
          className="w-full max-w-[436px] space-y-5"
        >
          <SpotlightCard
            variant="elevated"
            accent="indigo"
            padding="none"
            spotlightSize={480}
            className="rounded-3xl overflow-hidden"
          >
            {/* 1px Specular Prism Top-Edge Shimmer */}
            <div
              aria-hidden="true"
              className="h-px w-full bg-gradient-to-r from-transparent via-primary/55 dark:via-secondary/60 to-transparent"
            />

            <div className="p-7 sm:p-9 space-y-6">
              {/* Vault Identity Header */}
              <div className="text-center space-y-3.5">
                <div className="relative mx-auto w-12 h-12 rounded-2xl border border-line bg-surface-raised/90 dark:bg-surface-container/90 specular-rim shadow-card flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-2xl bg-gradient-to-b from-primary/15 via-transparent to-secondary/10"
                  />
                  <span className="relative font-display font-bold text-base tracking-[-0.04em] text-ink">
                    DS
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-[-0.035em] text-ink">
                    Admin Studio Vault
                  </h1>
                  <p className="font-serif italic text-[16px] sm:text-[17px] leading-snug text-body">
                    Authorized command access for Deepinder Singh &amp; Zanqir
                  </p>
                </div>

                <div className="pt-0.5 flex justify-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-recessed/70 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-body">
                    <ShieldCheck className="w-3 h-3 text-primary dark:text-secondary" aria-hidden="true" />
                    <span>HttpOnly Session · CSRF Protected</span>
                  </span>
                </div>
              </div>

              {checkingSession ? (
                <div
                  className="py-10 flex flex-col items-center justify-center gap-3 text-body"
                  aria-busy="true"
                  aria-label="Verifying session status"
                >
                  <Loader2 className="w-5 h-5 text-primary dark:text-secondary animate-spin" aria-hidden="true" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
                    Verifying active session…
                  </p>
                </div>
              ) : (
                <>
                  {/* Animated Rate-Limit & Auth Error Banners */}
                  <AnimatePresence mode="wait">
                    {cooldownSeconds > 0 && (
                      <motion.div
                        key="rate-limit"
                        role="alert"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.24, ease: EASE_APPLE }}
                        className="rounded-2xl border border-warning/35 bg-warning/10 p-3.5 flex items-start gap-3 text-ink"
                      >
                        <Clock className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="text-xs leading-relaxed">
                          <p className="font-semibold text-ink">Too many sign-in attempts</p>
                          <p className="mt-0.5 text-body tabular-nums">
                            Please wait{' '}
                            <span className="font-mono font-semibold text-warning">
                              {cooldownSeconds}s
                            </span>{' '}
                            before attempting authentication again.
                          </p>
                        </div>
                      </motion.div>
                    )}

                    {authError && cooldownSeconds === 0 && (
                      <motion.div
                        key="auth-error"
                        role="alert"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.24, ease: EASE_APPLE }}
                        className="rounded-2xl border border-danger/35 bg-danger/[0.08] p-3.5 flex items-start gap-3 text-danger"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-xs sm:text-[13px] font-medium leading-relaxed">
                          {authError}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Credentials Form */}
                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-email"
                        className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-body"
                      >
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail
                          className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="login-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          spellCheck={false}
                          required
                          disabled={isLocked}
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) {
                              setFieldErrors((p) => ({ ...p, email: '' }));
                            }
                            if (authError) setAuthError(null);
                          }}
                          placeholder="admin@domain.com"
                          aria-invalid={Boolean(fieldErrors.email)}
                          className={`${fieldErrors.email ? INPUT_ERROR_CLASS : INPUT_CLASS} pl-10`}
                        />
                      </div>
                      {fieldErrors.email && (
                        <p role="alert" className="text-xs font-medium text-danger">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-password"
                        className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-body"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <Lock
                          className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="login-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          disabled={isLocked}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (fieldErrors.password) {
                              setFieldErrors((p) => ({ ...p, password: '' }));
                            }
                            if (authError) setAuthError(null);
                          }}
                          placeholder="Enter your password"
                          aria-invalid={Boolean(fieldErrors.password)}
                          className={`${
                            fieldErrors.password ? INPUT_ERROR_CLASS : INPUT_CLASS
                          } pl-10 pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          disabled={isLocked}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-container/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 disabled:opacity-40"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p role="alert" className="text-xs font-medium text-danger">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="pt-2">
                      <MagneticButton
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        loading={submitting}
                        disabled={isLocked}
                        strength={0.14}
                        leftIcon={
                          !submitting && cooldownSeconds > 0 ? (
                            <Clock className="w-4 h-4" aria-hidden="true" />
                          ) : undefined
                        }
                        rightIcon={
                          !submitting && cooldownSeconds === 0 ? (
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          ) : undefined
                        }
                        className="rounded-xl h-11"
                      >
                        {submitting ? (
                          <span>Verifying Credentials…</span>
                        ) : cooldownSeconds > 0 ? (
                          <span className="tabular-nums">Retry in {cooldownSeconds}s</span>
                        ) : (
                          <span>Authenticate Access</span>
                        )}
                      </MagneticButton>
                    </div>
                  </form>
                </>
              )}
            </div>
          </SpotlightCard>

          <p className="text-center font-mono text-[11px] tracking-[0.02em] text-muted">
            Validated live against the Rust API · Zero browser token storage
          </p>
        </motion.div>
      </main>
    </div>
  );
}
