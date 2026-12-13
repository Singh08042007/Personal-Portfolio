'use client';

import React from 'react';
import { AlertOctagon, RefreshCw } from 'lucide-react';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <head>
        <script
          id="ds-theme-init-global"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-screen flex items-center justify-center bg-canvas prism-horizon text-ink font-sans antialiased p-6">
        <main className="spatial-glass-elevated w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger">
            <AlertOctagon className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-danger">
            Application Error
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-[-0.04em] text-ink">
            Unable to load application
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-body">
            A critical rendering issue occurred. Reload this view to recover your session.
          </p>

          {error?.digest && (
            <p className="mt-4 inline-block rounded-full border border-line bg-recessed/80 px-3 py-1 font-mono text-[11px] text-muted">
              Reference: {error.digest}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-on-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-colors hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Reload View</span>
            </button>
            <a
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-full border border-line bg-surface-raised/85 px-5 text-sm font-medium text-ink transition-colors hover:border-ink/20"
            >
              Return Home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
