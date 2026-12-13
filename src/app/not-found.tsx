import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, FolderGit2, Layers } from 'lucide-react';
import {
  MagneticButton,
  PrismHorizon,
  SpotlightCard,
  buttonVariants,
} from '@/components/ui';

export default function NotFound() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-canvas px-4 pt-28 pb-24 text-ink">
      <PrismHorizon intensity="medium" position="top" />

      <SpotlightCard
        variant="elevated"
        accent="indigo"
        padding="lg"
        className="relative z-10 w-full max-w-lg rounded-3xl text-center"
      >
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary specular-rim">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
          404 — Route Not Found
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.04em] text-ink">
          Page not found
        </h1>
        <p className="mt-2 font-serif text-xl leading-snug text-body">
          The destination you requested does not exist or has moved.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Navigate back to the portfolio overview, browse the engineering archive, or explore
          Zanqir Systems.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <MagneticButton
            href="/"
            variant="primary"
            size="md"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          >
            Return Home
          </MagneticButton>
          <Link
            href="/archive"
            className={buttonVariants({ variant: 'glass', size: 'md' })}
          >
            <FolderGit2 className="h-4 w-4" aria-hidden="true" />
            <span>Archive</span>
          </Link>
          <Link
            href="/zanqir"
            className={buttonVariants({ variant: 'ghost', size: 'md' })}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Zanqir</span>
          </Link>
        </div>
      </SpotlightCard>
    </main>
  );
}
