import React from 'react';
import type { Metadata } from 'next';
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Network,
  Rocket,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  ArchitecturalBand,
  HeroEntranceStage,
  MagneticButton,
  OverlapSheet,
  ParallaxImageFrame,
  PrismHorizon,
  SafeImage,
  SafeLink,
  ScrollColumnDrift,
  ScrollDepthCard,
  ScrollExpandStage,
  ScrollHorizonReveal,
  ScrollHorizontalDrift,
  ScrollReveal,
  SectionHeader,
  SpotlightCard,
  StickyRecedeStage,
} from '@/components/ui';
import { PageViewTracker } from '@/components/site/PageViewTracker';
import { ZanqirBlueprintsCarousel } from '@/components/site/ZanqirBlueprintsCarousel';
import { ZanqirWaitlistForm } from '@/components/site/ZanqirWaitlistForm';
import {
  ZANQIR_COPY,
  ZANQIR_TECHNOLOGIES,
  type ZanqirTechModule,
} from '@/components/site/site-data';

export const metadata: Metadata = {
  title: 'Zanqir — Cognitive Compute & Distributed Intelligence',
  description:
    'Zanqir Systems, founded by Deepinder Singh — revolutionizing human-AI interaction through low-latency neural integration and distributed intelligence systems.',
};

function TechModuleIcon({ icon }: { icon: ZanqirTechModule['icon'] }) {
  switch (icon) {
    case 'cpu':
      return <Cpu className="h-4 w-4" aria-hidden="true" />;
    case 'network':
      return <Network className="h-4 w-4" aria-hidden="true" />;
    case 'terminal':
      return <Terminal className="h-4 w-4" aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className="h-4 w-4" aria-hidden="true" />;
    case 'rocket':
      return <Rocket className="h-4 w-4" aria-hidden="true" />;
  }
}

export default function ZanqirPage() {
  return (
    <main className="relative overflow-x-clip">
      <PageViewTracker pagePath="/zanqir" />

      {/* =====================================================================
          1. APPLE KEYNOTE / LINEAR CENTERED VENTURE REVEAL HERO
         ===================================================================== */}
      <StickyRecedeStage>
        <section
          id="vision"
          className="relative isolate scroll-mt-28 pb-24 pt-24 sm:pb-28 sm:pt-28 lg:pb-28 lg:pt-32"
        >
          <PrismHorizon intensity="dramatic" position="top" showNameBar />
          <div
            className="bg-dot-grid pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-45 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <HeroEntranceStage className="mx-auto flex max-w-4xl flex-col items-center text-center">
              <div className="inline-flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                <span className="font-semibold text-primary">Zanqir Systems</span>
                <span className="h-px w-6 bg-line" aria-hidden="true" />
                <span>Private Beta</span>
              </div>

              <h1 className="mt-5 font-display text-5xl font-bold leading-[0.96] tracking-[-0.045em] text-ink sm:text-7xl lg:text-[5.5rem]">
                <span className="text-gradient-prism">{ZANQIR_COPY.title}</span>
              </h1>

              <p className="mt-4 font-serif text-2xl leading-[1.2] tracking-[-0.015em] text-body sm:mt-5 sm:text-3xl lg:text-[2.25rem]">
                {ZANQIR_COPY.subtitle}
              </p>

              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-body sm:text-base lg:text-[1.0625rem]">
                {ZANQIR_COPY.lead}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:mt-9">
                <MagneticButton
                  href="#beta"
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  <span>Request Private Beta</span>
                </MagneticButton>

                <MagneticButton
                  href="#technologies"
                  variant="glass"
                  size="lg"
                  rightIcon={<ArrowDown className="h-4 w-4" aria-hidden="true" />}
                >
                  <span>Core Technologies</span>
                </MagneticButton>
              </div>

              <p className="mt-7 font-mono text-xs text-muted">
                Founded and led by{' '}
                <SafeLink
                  href="/"
                  className="font-semibold text-ink underline decoration-line underline-offset-4 transition-colors hover:text-primary"
                >
                  Deepinder Singh
                </SafeLink>{' '}
                — Founder &amp; CEO
              </p>
            </HeroEntranceStage>

            {/* Cinematic Spatial-Glass Venture Preview Stage */}
            <ScrollDepthCard className="mx-auto mt-10 max-w-5xl sm:mt-14">
            <SpotlightCard
              variant="elevated"
              accent="ice"
              padding="none"
              spotlightSize={560}
              className="overflow-hidden rounded-3xl"
            >
              <ParallaxImageFrame
                offset={26}
                className="aspect-[16/9] w-full border-b border-line/70 bg-recessed"
              >
                <SafeImage
                  src={ZANQIR_COPY.heroImageUrl}
                  alt={ZANQIR_COPY.heroImageAlt}
                  loading="eager"
                  className="h-full w-full object-cover"
                  fallback={
                    <div
                      role="img"
                      aria-label={ZANQIR_COPY.heroImageAlt}
                      className="bg-dot-grid flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center"
                    >
                      <div className="spatial-glass flex h-16 w-16 items-center justify-center rounded-2xl text-secondary">
                        <Cpu className="h-8 w-8" aria-hidden="true" />
                      </div>
                      <p className="font-display text-lg font-bold text-ink">
                        Zanqir Compute Core
                      </p>
                      <p className="max-w-sm text-xs text-body">
                        Distributed neural integration and low-latency cognitive execution fabric.
                      </p>
                    </div>
                  }
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/40 to-transparent"
                  aria-hidden="true"
                />
              </ParallaxImageFrame>

              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 sm:px-8">
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                  Zanqir Architecture Concept
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                  Private Beta Phase
                </span>
              </div>
            </SpotlightCard>
          </ScrollDepthCard>
        </div>
      </section>
      </StickyRecedeStage>

      {/* =====================================================================
          2. CORE TECHNOLOGIES STRAIGHT OVERLAP PLANE (#technologies, z-14)
         ===================================================================== */}
      <OverlapSheet variant="surface" zIndex={14} recedeOnExit={false}>
        <section
          id="technologies"
          className="mx-auto max-w-7xl scroll-mt-28 px-4 py-24 sm:px-6 lg:px-8 lg:py-32"
        >
          <div className="space-y-12">
            <ScrollReveal>
              <SectionHeader
                index="01"
                eyebrow="System Architecture"
                eyebrowAccent="secondary"
                title="Core Technologies"
                subtitle={ZANQIR_COPY.technologiesSubtitle}
              />
            </ScrollReveal>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
              {ZANQIR_TECHNOLOGIES.map((module, idx) => (
                <ScrollColumnDrift
                  key={module.id}
                  offset={idx % 2 === 0 ? -14 : 26}
                  className={module.colSpanClass}
                >
                  <SpotlightCard
                    variant={module.featured ? 'elevated' : 'glass'}
                    accent={module.accent === 'secondary' ? 'ice' : 'indigo'}
                    padding="lg"
                    className="flex h-full flex-col justify-between gap-8 rounded-3xl"
                  >
                    <div className="space-y-6">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-mono text-xs font-semibold tracking-[0.16em] tabular-nums text-primary">
                          {module.index}
                        </span>
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line/80 bg-surface-raised/70 text-ink shadow-card specular-rim">
                          <TechModuleIcon icon={module.icon} />
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        <h3
                          className={cn(
                            'font-display font-bold tracking-[-0.03em] text-ink',
                            module.featured ? 'text-2xl sm:text-[1.7rem]' : 'text-xl'
                          )}
                        >
                          {module.title}
                        </h3>
                        <p className="text-sm leading-[1.75] text-body">{module.description}</p>
                      </div>
                    </div>

                    {module.tags && module.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 border-t border-line/60 pt-5">
                        {module.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg border border-line/80 bg-recessed/75 px-3 py-1 font-mono text-[11px] text-ink/90"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </SpotlightCard>
                </ScrollColumnDrift>
              ))}
            </div>
          </div>
        </section>
      </OverlapSheet>

      {/* =====================================================================
          3. INTERFACE BLUEPRINTS (#blueprints, straight band)
          Distinct Effect: Scroll-Linked Cinema Aperture Expansion
         ===================================================================== */}
      <ArchitecturalBand variant="canvas" zIndex={16}>
        <section
          id="blueprints"
          className="mx-auto max-w-7xl scroll-mt-28 px-4 py-24 sm:px-6 lg:px-8 lg:py-32"
        >
          <div className="space-y-12">
            <ScrollReveal>
              <SectionHeader
                index="02"
                eyebrow="Ecosystem Preview"
                title="Interface Blueprints"
                subtitle={ZANQIR_COPY.blueprintsSubtitle}
              />
            </ScrollReveal>

            <ScrollExpandStage accent="ice">
              <ZanqirBlueprintsCarousel />
            </ScrollExpandStage>
          </div>
        </section>
      </ArchitecturalBand>

      {/* =====================================================================
          4. PRIVATE BETA WAITLIST (#beta, straight band)
          Distinct Effect: Reversed Horizontal Drift Watermark + Grounded Horizon
         ===================================================================== */}
      <ArchitecturalBand variant="surface" zIndex={18}>
        <section
          id="beta"
          className="relative overflow-x-clip scroll-mt-28 py-24 lg:py-32"
        >
          <ScrollHorizontalDrift
            text="ZANQIR SYSTEMS · PRIVATE BETA"
            reverse
            className="pointer-events-none absolute inset-x-0 top-8 sm:top-10"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollHorizonReveal>
              <SpotlightCard
                variant="elevated"
                accent="indigo"
                padding="none"
                spotlightSize={640}
                className="relative isolate mx-auto max-w-5xl overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-20"
              >
                <PrismHorizon intensity="subtle" position="bottom" calm />

                <div className="relative z-10 mx-auto max-w-2xl space-y-8">
                  <div className="space-y-4">
                    <div className="inline-flex items-center justify-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                      <span className="font-semibold text-primary">03</span>
                      <span className="h-px w-6 bg-line" aria-hidden="true" />
                      <span>Zanqir Private Beta</span>
                    </div>

                    <h2 className="font-display text-3xl font-bold leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl">
                      {ZANQIR_COPY.betaHeading}
                    </h2>

                    <p className="font-serif text-xl leading-snug text-body sm:text-2xl">
                      {ZANQIR_COPY.betaCopy}
                    </p>
                  </div>

                  <ZanqirWaitlistForm />
                </div>
              </SpotlightCard>
            </ScrollHorizonReveal>
          </div>
        </section>
      </ArchitecturalBand>
    </main>
  );
}
