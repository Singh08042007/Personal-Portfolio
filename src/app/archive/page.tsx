import React from 'react';
import type { Metadata } from 'next';
import { AlertTriangle, ArrowDownRight, Award, FolderGit2, Images } from 'lucide-react';
import { fetchServerPortfolioSafe } from '@/lib/server-api';
import {
  AnimatedCounter,
  ArchitecturalBand,
  OverlapSheet,
  PrismHorizon,
  SafeLink,
  ScrollExpandStage,
  ScrollHorizontalDrift,
  ScrollReveal,
  StickyRecedeStage,
} from '@/components/ui';
import { ArchiveCertificationsSection } from '@/components/site/ArchiveCertificationsSection';
import { ArchiveGallerySection } from '@/components/site/ArchiveGallerySection';
import { ArchiveProjectsSection } from '@/components/site/ArchiveProjectsSection';
import { PageViewTracker } from '@/components/site/PageViewTracker';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Engineering Archive & Credentials',
  description:
    'Dynamic repository of Flagship Builds, Hackathon Sprints, Small Practice projects, validated technical certifications, and visual gallery artifacts by Deepinder Singh.',
};

export default async function ArchivePage() {
  const { data: bundle, error: apiError } = await fetchServerPortfolioSafe({ revalidate: 60 });

  const inventoryLinks = [
    {
      href: '#projects',
      label: 'Projects',
      count: bundle.projects.length,
      icon: FolderGit2,
      accentClass: 'text-primary',
    },
    {
      href: '#certifications',
      label: 'Certifications',
      count: bundle.certifications.length,
      icon: Award,
      accentClass: 'text-secondary',
    },
    {
      href: '#gallery',
      label: 'Gallery',
      count: bundle.gallery.length,
      icon: Images,
      accentClass: 'text-primary',
    },
  ];

  return (
    <main className="relative overflow-x-clip">
      <PageViewTracker pagePath="/archive" />

      {/* Editorial Cinema Hero Header (Sticky Recede Stage) */}
      <StickyRecedeStage>
        <section className="relative isolate pb-16 pt-28 sm:pb-20 sm:pt-32 lg:pt-36">
          <PrismHorizon intensity="medium" position="top" />
          <div
            className="bg-dot-grid pointer-events-none absolute inset-x-0 top-0 h-[440px] opacity-45 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {apiError && (
              <div
                role="status"
                className="spatial-glass mb-8 flex items-center gap-3 rounded-2xl border-warning/35 px-4 py-3 text-xs font-medium text-warning sm:text-sm"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Live archive registry is temporarily unreachable. Records will appear automatically
                  once connectivity returns.
                </span>
              </div>
            )}

            <header className="space-y-10 pb-8 lg:pb-10">
              <div className="max-w-4xl space-y-4">
                <ScrollReveal y={12} duration={0.45} amount={0}>
                  <div className="inline-flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                    <span className="font-semibold text-primary">Repository</span>
                    <span className="h-px w-6 bg-line" aria-hidden="true" />
                    <span>Complete Index</span>
                  </div>
                </ScrollReveal>

                <ScrollReveal delay={0.05} y={14} duration={0.5} amount={0}>
                  <h1 className="font-display text-4xl font-bold leading-[1.0] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.25rem]">
                    Engineering Archive
                  </h1>
                </ScrollReveal>

                <ScrollReveal delay={0.1} y={14} duration={0.5} amount={0}>
                  <p className="font-serif text-2xl leading-[1.25] tracking-[-0.015em] text-body sm:text-3xl">
                    Production architectures, hackathon prototypes, validated credentials, and visual
                    artifacts.
                  </p>
                </ScrollReveal>
              </div>

              {/* Spatial-Glass Live Registry Inventory Bar */}
              <ScrollReveal delay={0.15} y={12} duration={0.45} amount={0}>
                <nav
                  aria-label="Archive sections"
                  className="spatial-glass grid grid-cols-1 divide-y divide-line/70 overflow-hidden rounded-2xl sm:grid-cols-3 sm:divide-x sm:divide-y-0"
                >
                  {inventoryLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SafeLink
                        key={item.href}
                        href={item.href}
                        className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors duration-200 hover:bg-surface-container/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:px-6 sm:py-5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${item.accentClass}`}
                            aria-hidden="true"
                          />
                          <span className="truncate font-display text-sm font-semibold tracking-[-0.015em] text-ink">
                            {item.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <AnimatedCounter
                            value={item.count}
                            padStart={2}
                            className="font-mono text-lg font-bold tabular-nums text-ink"
                          />
                          <ArrowDownRight
                            className="h-3.5 w-3.5 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-primary"
                            aria-hidden="true"
                          />
                        </div>
                      </SafeLink>
                    );
                  })}
                </nav>
              </ScrollReveal>
            </header>
          </div>
        </section>
      </StickyRecedeStage>

      {/* 1. Projects Repository Straight-Edge Overlap Plane */}
      <OverlapSheet variant="surface" zIndex={14} recedeOnExit={false}>
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
          <ArchiveProjectsSection projects={bundle.projects} />
        </div>
      </OverlapSheet>

      {/* 2. Validated Certifications (Straight Architectural Band — Expanding Stage) */}
      <ArchitecturalBand variant="canvas" zIndex={16}>
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
          <ScrollExpandStage accent="ice">
            <ArchiveCertificationsSection certifications={bundle.certifications} />
          </ScrollExpandStage>
        </div>
      </ArchitecturalBand>

      {/* 3. Visual Media & Event Gallery (Straight Architectural Band — Horizontal Drift) */}
      <ArchitecturalBand variant="surface" zIndex={18}>
        <div className="relative overflow-x-clip">
          <ScrollHorizontalDrift
            text="VISUAL ARTIFACTS · ARCHIVE"
            className="pointer-events-none absolute inset-x-0 top-8 sm:top-10"
          />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
            <ArchiveGallerySection items={bundle.gallery} />
          </div>
        </div>
      </ArchitecturalBand>
    </main>
  );
}
