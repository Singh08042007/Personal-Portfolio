'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button, PrismHorizon, SpotlightCard, buttonVariants } from '@/components/ui';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log only in client console during local debugging; never render stack traces in UI
    if (process.env.NODE_ENV !== 'production') {
      console.error('Route error boundary caught an exception:', error.digest ?? 'unknown');
    }
  }, [error]);

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-canvas px-4 pt-28 pb-20 text-ink">
      <PrismHorizon intensity="subtle" position="top" />

      <SpotlightCard
        variant="elevated"
        accent="chrome"
        padding="lg"
        className="relative z-10 w-full max-w-md rounded-3xl text-center"
      >
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-danger/25 bg-danger/10 text-danger specular-rim">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-danger">
          Runtime Exception
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-[-0.04em] text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 font-serif text-lg leading-snug text-body">
          An unexpected interruption prevented this view from rendering.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Retry the current request or return to the portfolio overview.
        </p>

        {error.digest && (
          <p className="mt-4 inline-block rounded-full border border-line bg-recessed/80 px-3 py-1 font-mono text-[11px] text-muted">
            Reference: {error.digest}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="primary"
            size="md"
            onClick={() => reset()}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Try Again
          </Button>
          <Link
            href="/"
            className={buttonVariants({ variant: 'glass', size: 'md' })}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back Home</span>
          </Link>
        </div>
      </SpotlightCard>
    </main>
  );
}
