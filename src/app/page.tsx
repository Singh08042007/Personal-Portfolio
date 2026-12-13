import React from 'react';
import type { Metadata } from 'next';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Mail,
  MapPin,
  Rocket,
  Terminal,
  Trophy,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { fetchServerPortfolioSafe } from '@/lib/server-api';
import { safeImageUrl } from '@/lib/url';
import {
  ArchitecturalBand,
  EmptyState,
  HeroEntranceStage,
  MagneticButton,
  OverlapSheet,
  ParallaxImageFrame,
  ParallaxLayer,
  PrismHorizon,
  SafeImage,
  ScrollCinemaFrame,
  ScrollColumnDrift,
  ScrollConvergenceCard,
  ScrollExpandStage,
  ScrollHairline,
  ScrollHorizontalDrift,
  ScrollReveal,
  SectionHeader,
  SpotlightCard,
  StickyRecedeStage,
  TextMaskReveal,
} from '@/components/ui';
import { ContactTransmissionForm } from '@/components/site/ContactTransmissionForm';
import { FeaturedProjectsCarousel } from '@/components/site/FeaturedProjectsCarousel';
import { HeroShowcaseStage } from '@/components/site/HeroShowcaseStage';
import { OperationalTimeline } from '@/components/site/OperationalTimeline';
import { PageViewTracker } from '@/components/site/PageViewTracker';
import {
  AFFILIATIONS,
  EXPERTISE_MATRIX,
  SITE_IDENTITY,
  formatDisplayDate,
  sortTimelineEvents,
} from '@/components/site/site-data';

export const revalidate = 60;

export const metadata: Metadata = {
  title: {
    absolute: 'Deepinder Singh — AI & Data Science Researcher | Founder & CEO at Zanqir',
  },
  description:
    'Portfolio of Deepinder Singh — B.Tech AI & Data Science researcher at CGC Jhanjeri, Founder & CEO at Zanqir Systems, and Capgemini Campus Ambassador.',
};

function ExpertiseIcon({ icon }: { icon: 'terminal' | 'brain' | 'chart' | 'rocket' }) {
  switch (icon) {
    case 'terminal':
      return <Terminal className="h-4 w-4" aria-hidden="true" />;
    case 'brain':
      return <BrainCircuit className="h-4 w-4" aria-hidden="true" />;
    case 'chart':
      return <BarChart3 className="h-4 w-4" aria-hidden="true" />;
    case 'rocket':
      return <Rocket className="h-4 w-4" aria-hidden="true" />;
  }
}

export default async function HomePage() {
  const { data: bundle, error: apiError } = await fetchServerPortfolioSafe({ revalidate: 60 });

  const profileName = bundle.profile?.name?.trim() || SITE_IDENTITY.fullName;
  const profileAvatarUrl = bundle.profile?.avatar_url ?? null;
  const orderedTimeline = sortTimelineEvents(bundle.timeline);
  const featuredProjects = bundle.projects.filter((project) => project.featured);
  const timelineDriftText = bundle.profile?.timeline_watermark?.trim() || 'Zanqir';

  return (
    <main className="relative overflow-x-clip">
      <PageViewTracker pagePath="/" />

      {/* =====================================================================
          1. CINEMATIC HERO + HEAVY GLASS DROP IMPACT STAGE (#hero, z-0)
          Fits 100% above the fold on 1366x720 laptops & 1440x900 desktops;
          pins cleanly on desktop and recedes as #about glides straight over it.
         ===================================================================== */}
      <StickyRecedeStage>
        <section
          id="hero"
          className="hero-stage-shell relative isolate scroll-mt-28"
        >
          <PrismHorizon intensity="dramatic" position="top" showNameBar />
          <ParallaxLayer
            offset={-24}
            className="pointer-events-none absolute inset-x-0 top-0"
          >
            <div
              className="bg-dot-grid h-[560px] opacity-40 [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)]"
              aria-hidden="true"
            />
          </ParallaxLayer>

          {/* Non-blocking API connectivity notice (never substitutes dummy records) */}
          {apiError && (
            <div className="relative z-10 mx-auto mb-5 max-w-4xl px-4 sm:px-6 lg:px-8">
              <div
                role="status"
                className="spatial-glass flex items-center gap-3 rounded-2xl border-warning/35 px-4 py-3 text-xs font-medium text-warning sm:text-sm"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Live portfolio registry is temporarily unreachable. Dynamic sections will populate
                  automatically once connectivity returns.
                </span>
              </div>
            </div>
          )}

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Monumental Typography — 100% immediately visible on first paint */}
            <HeroEntranceStage className="mx-auto flex max-w-4xl flex-col items-center text-center">
              <h1 className="font-display text-[2.75rem] font-bold leading-[0.98] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.15rem] xl:text-[4.55rem]">
                {profileName}
              </h1>

              <p className="mt-2.5 font-serif text-xl leading-[1.2] tracking-[-0.015em] text-body sm:mt-3.5 sm:text-2xl lg:text-[1.75rem]">
                {SITE_IDENTITY.subtitle}
              </p>

              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-body sm:mt-3 sm:text-[0.95rem] lg:text-base">
                {SITE_IDENTITY.heroThesis}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6 sm:gap-3.5">
                <MagneticButton
                  href="#contact"
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  <span>Initiate Contact</span>
                </MagneticButton>

                <MagneticButton
                  href="/archive"
                  variant="glass"
                  size="md"
                  rightIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                >
                  <span>Explore Archive</span>
                </MagneticButton>
              </div>
            </HeroEntranceStage>

            {/* Heavy Glass Drop + Glowing Hairline Fractures Founder Card */}
            <HeroShowcaseStage
              profileName={profileName}
              profileAvatarUrl={profileAvatarUrl}
              projectsCount={bundle.projects.length}
              achievementsCount={bundle.achievements.length}
              milestonesCount={orderedTimeline.length}
            />
          </div>
        </section>
      </StickyRecedeStage>

      {/* =====================================================================
          2. RESEARCH & IDENTITY STRAIGHT HORIZON OVERLAP (#about, z-14)
          Single deliberate straight-edge overlap gliding over the receding Hero,
          paired with editorial baseline mask & counter-scroll portrait depth.
         ===================================================================== */}
      <OverlapSheet variant="surface" zIndex={14} recedeOnExit={false}>
        <section
          id="about"
          className="scroll-mt-28 py-24 lg:py-32"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <SectionHeader
                index="01"
                eyebrow="Identity & Research"
                title={SITE_IDENTITY.aboutHeading}
              />
            </ScrollReveal>

            <div className="mt-14 grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
              {/* Editorial Pull-Quote, Prose & Hairline Dossier */}
              <div className="lg:col-span-7">
                <blockquote className="border-l-2 border-primary/50 pl-6 sm:pl-8">
                  <TextMaskReveal
                    as="p"
                    className="font-serif text-3xl leading-[1.18] tracking-[-0.015em] text-ink sm:text-4xl lg:text-[2.5rem]"
                  >
                    {SITE_IDENTITY.aboutQuote}
                  </TextMaskReveal>
                </blockquote>

                <ScrollReveal direction="up" y={14} delay={0.08} className="mt-8">
                  <p className="max-w-2xl text-base leading-[1.8] text-body sm:text-[1.0625rem]">
                    {SITE_IDENTITY.aboutParagraph}
                  </p>
                </ScrollReveal>

                {/* Scroll-Drawn Hairline Framing the Affiliation Ledger */}
                <ScrollHairline className="mt-10" />

                {/* Hairline Affiliation Ledger (Zero Card-in-Card Clutter) */}
                <dl className="divide-y divide-line/70 border-b border-line/70">
                  {AFFILIATIONS.map((item, idx) => (
                    <div
                      key={item.organization}
                      className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                    >
                      <dt className="flex items-baseline gap-3 sm:col-span-5">
                        <span className="font-mono text-[11px] tabular-nums text-muted">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-display text-base font-semibold tracking-[-0.02em] text-ink">
                          {item.organization}
                        </span>
                      </dt>
                      <dd className="space-y-0.5 sm:col-span-7">
                        <p className="font-mono text-xs font-medium text-primary">{item.role}</p>
                        <p className="text-xs leading-relaxed text-body sm:text-sm">{item.detail}</p>
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-10 flex flex-wrap items-center gap-3.5">
                  <MagneticButton
                    href={SITE_IDENTITY.resumeUrl}
                    external
                    variant="glass"
                    size="md"
                    rightIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    <span>View Curriculum Vitae</span>
                  </MagneticButton>
                  <MagneticButton
                    href="/zanqir"
                    variant="ghost"
                    size="md"
                    rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  >
                    <span>Zanqir Systems</span>
                  </MagneticButton>
                </div>
              </div>

              {/* Architectural Spatial-Glass Portrait Framing with Parallax Depth */}
              <div className="lg:col-span-5">
                <ParallaxLayer offset={28} className="mx-auto max-w-md lg:ml-auto lg:mr-0">
                  <SpotlightCard
                    variant="elevated"
                    accent="ice"
                    padding="none"
                    className="overflow-hidden rounded-3xl"
                  >
                    <ParallaxImageFrame offset={22} className="aspect-[4/5] w-full bg-recessed">
                      <SafeImage
                        src={profileAvatarUrl}
                        alt={`${profileName} portrait`}
                        className="h-full w-full object-cover"
                        fallback={
                          <div
                            role="img"
                            aria-label={`${profileName} architectural monogram`}
                            className="bg-dot-grid flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center"
                          >
                            <div className="spatial-glass flex h-24 w-24 items-center justify-center rounded-3xl font-display text-4xl font-bold tracking-[-0.04em] text-primary">
                              {SITE_IDENTITY.monogram}
                            </div>
                            <div className="space-y-1">
                              <p className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
                                {profileName}
                              </p>
                              <p className="font-serif text-base text-body">
                                AI &amp; Data Science Researcher
                              </p>
                            </div>
                          </div>
                        }
                      />
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/50 via-black/15 to-transparent"
                        aria-hidden="true"
                      />
                    </ParallaxImageFrame>

                    <div className="flex items-center justify-between gap-4 border-t border-line/70 px-6 py-4">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold tracking-[-0.02em] text-ink">
                          {profileName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted">
                          {SITE_IDENTITY.location}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
                        CGC Jhanjeri
                      </span>
                    </div>
                  </SpotlightCard>
                </ParallaxLayer>
              </div>
            </div>
          </div>
        </section>
      </OverlapSheet>

      {/* =====================================================================
          3. CORE EXPERTISE MATRIX (#skills, straight band)
          Distinct Effect: Asymmetric Scroll-Scrubbed Column Velocity Drift
         ===================================================================== */}
      <ArchitecturalBand variant="canvas" zIndex={16}>
        <section
          id="skills"
          className="scroll-mt-28 py-24 lg:py-32"
        >
          <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <SectionHeader
                index="02"
                eyebrow="Capabilities"
                title="Core Expertise Matrix"
                subtitle="Technical competencies across systems programming, deep neural networks, data intelligence, and venture execution."
              />
            </ScrollReveal>

            <ScrollExpandStage accent="primary">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
                {EXPERTISE_MATRIX.map((domain, idx) => (
                  <ScrollColumnDrift
                    key={domain.id}
                    offset={idx % 2 === 0 ? -14 : 22}
                    className={domain.colSpanClass}
                  >
                  <SpotlightCard
                    variant="glass"
                    accent={domain.accent === 'secondary' ? 'ice' : 'indigo'}
                    padding="lg"
                    className="group relative flex h-full flex-col justify-between gap-8 overflow-hidden rounded-3xl"
                  >
                    {/* Subtle 1px Top-Edge Hover Hairline Reveal */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none absolute inset-x-8 top-0 h-px origin-center scale-x-0 opacity-0 transition-[transform,opacity] duration-500 ease-out group-hover:scale-x-100 group-hover:opacity-100',
                        domain.accent === 'secondary'
                          ? 'bg-gradient-to-r from-transparent via-secondary/80 to-transparent'
                          : 'bg-gradient-to-r from-transparent via-primary/80 to-transparent'
                      )}
                    />

                    <div className="space-y-6">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-mono text-xs font-semibold tracking-[0.16em] tabular-nums text-primary">
                          {domain.index}
                        </span>
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line/80 bg-surface-raised/70 text-ink shadow-card specular-rim">
                          <ExpertiseIcon icon={domain.icon} />
                        </span>
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink">
                          {domain.title}
                        </h3>
                        <p className="max-w-lg text-sm leading-relaxed text-body">
                          {domain.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-line/60 pt-5">
                      {domain.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-line/80 bg-recessed/75 px-3 py-1.5 font-mono text-xs text-ink/90"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </SpotlightCard>
                </ScrollColumnDrift>
                ))}
              </div>
            </ScrollExpandStage>
          </div>
        </section>
      </ArchitecturalBand>

      {/* =====================================================================
          4. OPERATIONAL TIMELINE (#experience, straight band)
          Distinct Effect: Monumental Horizontal Scroll Drift + Trajectory Spine
         ===================================================================== */}
      <ArchitecturalBand variant="surface" zIndex={18}>
        <section
          id="experience"
          className="relative overflow-x-clip scroll-mt-28 py-24 lg:py-32"
        >
          <ScrollHorizontalDrift
            text={timelineDriftText}
            className="pointer-events-none absolute inset-x-0 top-10 sm:top-12"
          />

          <div className="relative z-10 mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <SectionHeader
                index="03"
                eyebrow="Trajectory"
                eyebrowAccent="secondary"
                title="Operational Timeline"
                subtitle="Leadership roles, engineering milestones, and technical community contributions ordered chronologically."
              />
            </ScrollReveal>

            <ScrollReveal direction="up" delay={0.06}>
              <OperationalTimeline events={orderedTimeline} />
            </ScrollReveal>
          </div>
        </section>
      </ArchitecturalBand>

      {/* =====================================================================
          5. COMPETITIVE ACHIEVEMENTS (#achievements, straight band)
          Distinct Effect: Editorial Counter-Drift Convergence + Image Parallax
         ===================================================================== */}
      <ArchitecturalBand variant="canvas" zIndex={20}>
        <section
          id="achievements"
          className="scroll-mt-28 py-24 lg:py-32"
        >
          <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <SectionHeader
                index="04"
                eyebrow="Distinctions"
                title="Competitive Achievements"
                subtitle="Verified hackathon outcomes, technical awards, and research honors."
              />
            </ScrollReveal>

            <ScrollHairline origin="center" accent="ice" />

            {bundle.achievements.length === 0 ? (
              <EmptyState
                icon={Trophy}
                title="No competitive achievements recorded"
                description="Hackathon honors and research distinctions will display here automatically when published."
              />
            ) : bundle.achievements.length === 1 ? (
              (() => {
                const achievement = bundle.achievements[0];
                const hasValidThumb = Boolean(safeImageUrl(achievement.image_url));
                const formattedDate = formatDisplayDate(achievement.date);

                return (
                  <ScrollCinemaFrame>
                    <SpotlightCard
                      as="article"
                      variant="elevated"
                      accent="indigo"
                      padding="none"
                      spotlightSize={560}
                      className="group overflow-hidden rounded-3xl"
                    >
                      {hasValidThumb ? (
                        <div className="grid grid-cols-1 lg:grid-cols-12">
                          <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line/70 bg-recessed lg:col-span-6 lg:aspect-auto lg:min-h-[340px] lg:border-b-0 lg:border-r">
                            <ParallaxImageFrame
                              offset={24}
                              className="h-full w-full min-h-[240px] lg:min-h-[340px]"
                            >
                              <SafeImage
                                src={achievement.image_url}
                                alt={achievement.title}
                                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                                fallbackClassName="h-full w-full min-h-[240px] lg:min-h-[340px]"
                              />
                            </ParallaxImageFrame>
                          </div>

                          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-6 lg:p-10">
                            <div className="space-y-5">
                              <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-4">
                                <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] tabular-nums text-primary">
                                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                                  01
                                </span>
                                {formattedDate && (
                                  <span className="font-mono text-xs tabular-nums text-muted">
                                    {formattedDate}
                                  </span>
                                )}
                              </div>

                              <div className="space-y-3">
                                <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
                                  {achievement.title}
                                </h3>
                                <p className="text-sm leading-[1.8] text-body sm:text-base">
                                  {achievement.description}
                                </p>
                              </div>
                            </div>

                            <div className="border-t border-line/60 pt-4">
                              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                                Verified Distinction
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="mx-auto max-w-3xl space-y-5 p-6 sm:p-10">
                          <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-4">
                            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] tabular-nums text-primary">
                              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                              01
                            </span>
                            {formattedDate && (
                              <span className="font-mono text-xs tabular-nums text-muted">
                                {formattedDate}
                              </span>
                            )}
                          </div>

                          <div className="space-y-3">
                            <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
                              {achievement.title}
                            </h3>
                            <p className="text-sm leading-[1.8] text-body sm:text-base">
                              {achievement.description}
                            </p>
                          </div>

                          <div className="border-t border-line/60 pt-4">
                            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                              Verified Distinction
                            </span>
                          </div>
                        </div>
                      )}
                    </SpotlightCard>
                  </ScrollCinemaFrame>
                );
              })()
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {bundle.achievements.map((achievement, idx) => {
                  const hasValidThumb = Boolean(safeImageUrl(achievement.image_url));
                  const formattedDate = formatDisplayDate(achievement.date);
                  const indexNum = String(idx + 1).padStart(2, '0');

                  return (
                    <ScrollConvergenceCard
                      key={achievement.id}
                      side={idx % 2 === 0 ? 'left' : 'right'}
                      distance={44}
                    >
                      <SpotlightCard
                        as="article"
                        variant="glass"
                        accent={idx % 2 === 0 ? 'indigo' : 'ice'}
                        padding="none"
                        className="group flex h-full flex-col overflow-hidden rounded-3xl"
                      >
                        {hasValidThumb && (
                          <ParallaxImageFrame
                            offset={22}
                            className="aspect-[16/9] w-full border-b border-line/70 bg-recessed"
                          >
                            <SafeImage
                              src={achievement.image_url}
                              alt={achievement.title}
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                              fallbackClassName="h-full w-full"
                            />
                          </ParallaxImageFrame>
                        )}

                        <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-8">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-3.5">
                              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] tabular-nums text-primary">
                                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                                {indexNum}
                              </span>
                              {formattedDate && (
                                <span className="font-mono text-xs tabular-nums text-muted">
                                  {formattedDate}
                                </span>
                              )}
                            </div>

                            <div className="space-y-2">
                              <h3 className="font-display text-xl font-bold tracking-[-0.03em] text-ink sm:text-2xl">
                                {achievement.title}
                              </h3>
                              <p className="text-sm leading-[1.75] text-body">
                                {achievement.description}
                              </p>
                            </div>
                          </div>
                        </div>
                      </SpotlightCard>
                    </ScrollConvergenceCard>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </ArchitecturalBand>

      {/* =====================================================================
          6. FEATURED WORKS (#projects, straight band)
          Distinct Effect: Sticky Stacked Architectural Deck + Widescreen Parallax
         ===================================================================== */}
      <ArchitecturalBand variant="surface" zIndex={22}>
        <section
          id="projects"
          className="scroll-mt-28 pb-24 pt-24 lg:pb-32 lg:pt-32"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <FeaturedProjectsCarousel
              projects={featuredProjects}
              totalProjectsCount={bundle.projects.length}
            />
          </div>
        </section>
      </ArchitecturalBand>

      {/* =====================================================================
          7. DIRECT CONTACT STUDIO (#contact, straight band)
          Distinct Effect: Calm Grounded Horizon Illumination
         ===================================================================== */}
      <ArchitecturalBand variant="canvas" zIndex={24}>
        <section
          id="contact"
          className="relative isolate scroll-mt-28 py-24 lg:py-32"
        >
          <PrismHorizon intensity="subtle" position="bottom" calm />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
              {/* Left Typographic Invitation & Direct Channels */}
              <ScrollConvergenceCard
                side="left"
                distance={34}
                className="flex flex-col justify-between gap-10 lg:col-span-5"
              >
                <div className="space-y-5">
                  <SectionHeader
                    index="06"
                    eyebrow="Direct Studio"
                    title="Initiate Contact"
                    subtitle="Let’s build intelligent systems worth shipping."
                    description="Ready to discuss applied AI research, systems engineering collaborations, or Zanqir? Transmit a message directly or connect via email."
                  />
                </div>

                <div>
                  <ScrollHairline accent="subtle" />
                  <dl className="divide-y divide-line/70 border-b border-line/70">
                    <div className="py-5">
                      <dt className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                        <Mail className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        Direct Email
                      </dt>
                      <dd className="mt-2">
                        <a
                          href={`mailto:${SITE_IDENTITY.email}`}
                          className="group inline-flex items-center gap-1.5 font-display text-lg font-semibold tracking-[-0.02em] text-ink transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className="break-all">{SITE_IDENTITY.email}</span>
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                            aria-hidden="true"
                          />
                        </a>
                      </dd>
                    </div>

                    <div className="py-5">
                      <dt className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                        <MapPin className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                        Operational Base
                      </dt>
                      <dd className="mt-2 text-sm font-medium text-ink">
                        {SITE_IDENTITY.location} — {SITE_IDENTITY.workMode}
                      </dd>
                    </div>

                    <div className="py-5">
                      <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                        Availability
                      </dt>
                      <dd className="mt-2 font-serif text-xl text-ink">
                        {SITE_IDENTITY.availability}
                      </dd>
                    </div>
                  </dl>
                </div>
              </ScrollConvergenceCard>

              {/* Right Spatial-Glass Transmission Form */}
              <ScrollConvergenceCard
                side="right"
                distance={34}
                className="lg:col-span-7"
              >
                <ContactTransmissionForm />
              </ScrollConvergenceCard>
            </div>
          </div>
        </section>
      </ArchitecturalBand>
    </main>
  );
}
