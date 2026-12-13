'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { ArrowUpRight, MapPin, RotateCcw } from 'lucide-react';
import { AnimatedCounter, SafeImage, SafeLink, SpotlightCard } from '@/components/ui';
import { AFFILIATIONS, SITE_IDENTITY } from './site-data';

export interface HeroShowcaseStageProps {
  profileName: string;
  profileAvatarUrl: string | null;
  projectsCount: number;
  achievementsCount: number;
  milestonesCount: number;
}

interface FracturePathSpec {
  id: string;
  d: string;
  tier: 'primary' | 'secondary';
  delay: number;
}

/**
 * 12 crisp architectural glass hairline fractures radiating cleanly from the
 * card perimeter (`1120 × 540` coordinate frame where the card sits at
 * roughly `x: 135..985`, `y: 78..462`). Zero SVG blur filters.
 */
const FRACTURE_PATHS: ReadonlyArray<FracturePathSpec> = [
  // Top-left perimeter
  {
    id: 'tl-primary',
    d: 'M 148 92 L 106 60 L 62 40 L 14 14',
    tier: 'primary',
    delay: 0,
  },
  {
    id: 'tl-secondary',
    d: 'M 106 60 L 118 24 L 106 6',
    tier: 'secondary',
    delay: 0.035,
  },
  // Top-right perimeter
  {
    id: 'tr-primary',
    d: 'M 972 90 L 1018 58 L 1060 36 L 1108 12',
    tier: 'primary',
    delay: 0.01,
  },
  {
    id: 'tr-secondary',
    d: 'M 1018 58 L 1004 22 L 1016 4',
    tier: 'secondary',
    delay: 0.04,
  },
  // Left mid-plane
  {
    id: 'l-primary',
    d: 'M 136 266 L 88 252 L 46 268 L 6 254',
    tier: 'primary',
    delay: 0.02,
  },
  {
    id: 'l-secondary',
    d: 'M 88 252 L 62 218 L 28 202',
    tier: 'secondary',
    delay: 0.05,
  },
  // Right mid-plane
  {
    id: 'r-primary',
    d: 'M 984 274 L 1034 260 L 1076 276 L 1114 262',
    tier: 'primary',
    delay: 0.02,
  },
  {
    id: 'r-secondary',
    d: 'M 1034 260 L 1060 226 L 1094 210',
    tier: 'secondary',
    delay: 0.05,
  },
  // Bottom-left perimeter
  {
    id: 'bl-primary',
    d: 'M 148 448 L 104 480 L 58 502 L 12 528',
    tier: 'primary',
    delay: 0.015,
  },
  {
    id: 'bl-secondary',
    d: 'M 104 480 L 116 516 L 104 534',
    tier: 'secondary',
    delay: 0.045,
  },
  // Bottom-right perimeter
  {
    id: 'br-primary',
    d: 'M 972 450 L 1016 482 L 1062 504 L 1108 530',
    tier: 'primary',
    delay: 0.015,
  },
  {
    id: 'br-secondary',
    d: 'M 1016 482 L 1002 518 L 1014 534',
    tier: 'secondary',
    delay: 0.045,
  },
];

const WEIGHTED_DROP_SPRING = {
  type: 'spring' as const,
  stiffness: 210,
  damping: 24,
  mass: 1.15,
};

const SILK_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Translucent spatial-glass founder showcase featuring silky 60fps weighted
 * drop-crack choreography, restrained prism touchdown bloom, 12 GPU-clean
 * architectural glass hairline fractures, animated live registry counters,
 * and quiet Apple × Linear minimalist chrome.
 */
export function HeroShowcaseStage({
  profileName,
  profileAvatarUrl,
  projectsCount,
  achievementsCount,
  milestonesCount,
}: HeroShowcaseStageProps) {
  const cardControls = useAnimationControls();
  const settleControls = useAnimationControls();
  const ringControls = useAnimationControls();

  const [impactRun, setImpactRun] = useState(0);
  const [cracksPropagated, setCracksPropagated] = useState(false);
  const [crackFlashKey, setCrackFlashKey] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);

  const impactTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const runImpactSequence = useCallback(() => {
    if (impactTimerRef.current !== null) {
      window.clearTimeout(impactTimerRef.current);
      impactTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    // Reset decorative impact layers cleanly before weighted drop
    setCracksPropagated(false);
    settleControls.set({ y: 0 });
    ringControls.set({ opacity: 0, scale: 0.97 });

    // Phase 1: Smooth weighted vertical settle (always opacity: 1, SSR clean)
    cardControls.set({ y: -64, scale: 1.028, rotate: 0 });
    rafRef.current = window.requestAnimationFrame(() => {
      void cardControls.start({
        y: 0,
        scale: 1,
        rotate: 0,
        transition: WEIGHTED_DROP_SPRING,
      });
    });

    // Phase 2: Tactile micro-settle + subtle hairline ring + 12 fractures
    impactTimerRef.current = window.setTimeout(() => {
      setCracksPropagated(true);
      setCrackFlashKey((prev) => prev + 1);

      void settleControls.start({
        y: [0, 3, -0.8, 0],
        transition: {
          duration: 0.24,
          times: [0, 0.36, 0.72, 1],
          ease: SILK_EASE,
        },
      });

      void ringControls.start({
        opacity: [0, 0.42, 0],
        scale: [0.97, 1.05],
        transition: {
          duration: 0.65,
          times: [0, 0.22, 1],
          ease: SILK_EASE,
        },
      });
    }, 260);
  }, [cardControls, settleControls, ringControls]);

  useEffect(() => {
    runImpactSequence();
    return () => {
      if (impactTimerRef.current !== null) {
        window.clearTimeout(impactTimerRef.current);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [impactRun, runImpactSequence]);

  const handleReplayImpact = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent('ds:replay-hero-entry'));
    setImpactRun((prev) => prev + 1);
  };

  const triggerCrackPulse = useCallback(() => {
    setCracksPropagated(true);
    setPulseKey((prev) => prev + 1);
  }, []);

  const handleCardSurfaceClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button, input, textarea, select')) return;
    triggerCrackPulse();
  };

  const metrics = [
    {
      label: 'Projects',
      value: projectsCount,
      href: '/archive#projects',
    },
    {
      label: 'Achievements',
      value: achievementsCount,
      href: '#achievements',
    },
    {
      label: 'Milestones',
      value: milestonesCount,
      href: '#experience',
    },
  ];

  const focusChips = SITE_IDENTITY.coreStackChips.slice(0, 4);

  return (
    <div className="relative mx-auto mt-5 w-full max-w-4xl sm:mt-6">
      <div className="relative">
        {/* =================================================================
            SINGLE HAIRLINE PERIMETER PULSE RING (zero box-shadow blur)
           ================================================================= */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={ringControls}
          className="pointer-events-none absolute -inset-2 z-0 rounded-[30px] border border-[color:var(--crack-stroke-flash)] opacity-0 will-change-transform sm:-inset-3"
        />

        {/* =================================================================
            12 CRISP ARCHITECTURAL GLASS HAIRLINE FRACTURES
            Zero SVG blur filters; layered double-stroke opacity for flash/pulse.
           ================================================================= */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1120 540"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-x-10 -inset-y-10 z-0 h-[calc(100%+5rem)] w-[calc(100%+5rem)] sm:-inset-x-24 sm:-inset-y-14 sm:h-[calc(100%+7rem)] sm:w-[calc(100%+12rem)]"
        >
          {/* Layer A: Subtle Resting Etched Hairlines */}
          <g stroke="var(--crack-stroke-rest)" strokeLinecap="round" strokeLinejoin="round">
            {FRACTURE_PATHS.map((crack) => {
              const strokeWidth = crack.tier === 'primary' ? 1.15 : 0.7;
              const restOpacity = crack.tier === 'primary' ? 0.85 : 0.6;

              return (
                <motion.path
                  key={`rest-${crack.id}`}
                  d={crack.d}
                  strokeWidth={strokeWidth}
                  vectorEffect="non-scaling-stroke"
                  initial={false}
                  animate={
                    cracksPropagated
                      ? { pathLength: 1, opacity: restOpacity }
                      : { pathLength: 0, opacity: 0 }
                  }
                  transition={{
                    pathLength: {
                      duration: 0.24,
                      delay: crack.delay,
                      ease: SILK_EASE,
                    },
                    opacity: { duration: 0.12, delay: crack.delay },
                  }}
                />
              );
            })}
          </g>

          {/* Layer B: Touchdown Double-Stroke Prism Flash (zero SVG filter) */}
          {crackFlashKey > 0 && (
            <g
              key={`flash-group-${crackFlashKey}`}
              stroke="var(--crack-stroke-flash)"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {FRACTURE_PATHS.map((crack) => (
                <React.Fragment key={`flash-${crack.id}`}>
                  {/* Soft wide opacity halo stroke */}
                  <motion.path
                    d={crack.d}
                    strokeWidth={crack.tier === 'primary' ? 3.2 : 2}
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: [0, 1, 1],
                      opacity: [0, 0.24, 0],
                    }}
                    transition={{
                      duration: 0.9,
                      delay: crack.delay,
                      times: [0, 0.24, 1],
                      ease: SILK_EASE,
                    }}
                  />
                  {/* Crisp inner filament stroke */}
                  <motion.path
                    d={crack.d}
                    strokeWidth={crack.tier === 'primary' ? 1.35 : 0.85}
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{
                      pathLength: [0, 1, 1],
                      opacity: [0, 0.92, 0],
                    }}
                    transition={{
                      duration: 0.9,
                      delay: crack.delay,
                      times: [0, 0.24, 1],
                      ease: SILK_EASE,
                    }}
                  />
                </React.Fragment>
              ))}
            </g>
          )}

          {/* Layer C: Interactive Card-Surface Click Hairline Pulse (zero SVG filter) */}
          {pulseKey > 0 && (
            <g
              key={`pulse-group-${pulseKey}`}
              stroke="var(--crack-stroke-flash)"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {FRACTURE_PATHS.map((crack) => (
                <React.Fragment key={`pulse-${crack.id}`}>
                  <motion.path
                    d={crack.d}
                    strokeWidth={crack.tier === 'primary' ? 3.2 : 2}
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0.2, pathOffset: 0, opacity: 0 }}
                    animate={{
                      pathOffset: [0, 0.8],
                      pathLength: [0.2, 0.38, 0.14],
                      opacity: [0, 0.22, 0],
                    }}
                    transition={{
                      duration: 0.72,
                      delay: crack.delay * 0.55,
                      times: [0, 0.3, 1],
                      ease: SILK_EASE,
                    }}
                  />
                  <motion.path
                    d={crack.d}
                    strokeWidth={crack.tier === 'primary' ? 1.35 : 0.85}
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0.2, pathOffset: 0, opacity: 0 }}
                    animate={{
                      pathOffset: [0, 0.8],
                      pathLength: [0.2, 0.38, 0.14],
                      opacity: [0, 0.9, 0],
                    }}
                    transition={{
                      duration: 0.72,
                      delay: crack.delay * 0.55,
                      times: [0, 0.3, 1],
                      ease: SILK_EASE,
                    }}
                  />
                </React.Fragment>
              ))}
            </g>
          )}
        </svg>

        {/* =================================================================
            WEIGHTED DROP + TACTILE MICRO-SETTLE CARD (SSR-safe at y: 0, opacity: 1)
           ================================================================= */}
        <motion.div
          initial={false}
          animate={settleControls}
          className="relative z-10 will-change-transform"
        >
          <motion.div
            initial={false}
            animate={cardControls}
            className="relative will-change-transform"
          >
            <SpotlightCard
              variant="glass"
              accent="indigo"
              padding="none"
              spotlightSize={460}
              onClick={handleCardSurfaceClick}
              className="overflow-hidden rounded-3xl"
            >
              {/* Minimalist Top Bar: Monogram, Role, Location & Compact Replay */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line/55 px-5 py-2.5 sm:px-6 sm:py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/[0.08] font-display text-[11px] font-bold tracking-tight text-primary">
                    {SITE_IDENTITY.monogram}
                  </span>
                  <span className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                    {SITE_IDENTITY.roleSummary}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    <span>{SITE_IDENTITY.location}</span>
                  </div>

                  <span
                    className="hidden h-3.5 w-px bg-line/65 sm:inline-block"
                    aria-hidden="true"
                  />

                  <button
                    type="button"
                    onClick={handleReplayImpact}
                    aria-label="Replay"
                    className="group/replay inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-transparent px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted transition-[border-color,color,background-color] duration-150 hover:border-line hover:bg-surface-container/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <RotateCcw
                      className="h-3 w-3 text-muted transition-[transform,color] duration-200 group-hover/replay:-rotate-45 group-hover/replay:text-primary"
                      aria-hidden="true"
                    />
                    <span>Replay</span>
                  </button>
                </div>
              </div>

              {/* Clean 2-Column Body */}
              <div className="grid grid-cols-1 divide-y divide-line/55 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                {/* Left Identity Column */}
                <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 lg:col-span-6">
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-line/65 bg-recessed sm:h-[4.5rem] sm:w-[4.5rem]">
                      <SafeImage
                        src={profileAvatarUrl}
                        alt={profileName}
                        loading="eager"
                        className="h-full w-full object-cover"
                        fallback={
                          <div
                            role="img"
                            aria-label={profileName}
                            className="flex h-full w-full items-center justify-center bg-primary/10 font-display text-2xl font-bold tracking-tight text-primary"
                          >
                            {SITE_IDENTITY.monogram}
                          </div>
                        }
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-display text-xl font-bold tracking-[-0.03em] text-ink sm:text-2xl">
                        {profileName}
                      </p>
                      <p className="mt-0.5 font-serif text-base italic leading-snug text-body sm:text-lg">
                        Founder &amp; CEO at Zanqir
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {focusChips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-lg border border-line/65 bg-recessed/40 px-2.5 py-1 font-mono text-[11px] text-body"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right Affiliations Column */}
                <div className="flex flex-col justify-between gap-2.5 p-5 sm:p-6 lg:col-span-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    Affiliations &amp; Roles
                  </p>

                  <dl className="divide-y divide-line/55">
                    {AFFILIATIONS.map((item) => (
                      <div
                        key={item.organization}
                        className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0.5 last:pb-0"
                      >
                        <dt className="text-xs font-semibold tracking-[-0.01em] text-ink sm:text-sm">
                          {item.organization}
                        </dt>
                        <dd className="text-right font-mono text-[11px] text-body">
                          {item.role}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              {/* Bottom 3-Column Live Registry Strip with Animated Real Counters */}
              <div className="grid grid-cols-3 divide-x divide-line/55 border-t border-line/55">
                {metrics.map((metric) => (
                  <SafeLink
                    key={metric.label}
                    href={metric.href}
                    className="group flex flex-col justify-between px-4 py-3 transition-colors duration-200 hover:bg-surface-container/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:px-6 sm:py-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted transition-colors duration-150 group-hover:text-ink sm:text-[11px]">
                        {metric.label}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-muted opacity-0 transition-[opacity,transform,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="mt-1.5 block font-display text-2xl font-bold tracking-[-0.04em] tabular-nums text-ink sm:text-3xl">
                      <AnimatedCounter value={metric.value} padStart={2} />
                    </span>
                  </SafeLink>
                ))}
              </div>
            </SpotlightCard>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
