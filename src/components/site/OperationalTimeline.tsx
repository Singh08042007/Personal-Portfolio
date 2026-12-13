'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, GitCommitHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { TimelineEvent } from '@/lib/types';
import {
  EASE_APPLE,
  EmptyState,
  SPRING_SNAPPY,
  ScrollHairline,
  SpotlightCard,
} from '@/components/ui';
import { sortTimelineEvents } from './site-data';

interface OperationalTimelineProps {
  events: TimelineEvent[];
}

export function OperationalTimeline({ events }: OperationalTimelineProps) {
  const orderedEvents = useMemo(() => sortTimelineEvents(events), [events]);
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (orderedEvents.length === 0) {
    return (
      <EmptyState
        icon={GitCommitHorizontal}
        title="No operational milestones published"
        description="Leadership and engineering milestones will appear here once added in Admin Studio."
      />
    );
  }

  const safeIndex = Math.min(activeIndex, orderedEvents.length - 1);
  const activeItem = orderedEvents[safeIndex];
  const activePhase = String(safeIndex + 1).padStart(2, '0');
  const totalPhases = String(orderedEvents.length).padStart(2, '0');

  const selectIndex = (nextIdx: number) => {
    setActiveIndex(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectIndex((idx + 1) % orderedEvents.length);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectIndex((idx - 1 + orderedEvents.length) % orderedEvents.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectIndex(orderedEvents.length - 1);
    }
  };

  const progressRatio = (safeIndex + 1) / orderedEvents.length;

  return (
    <div className="space-y-6">
      {/* Scroll-Tracked Architectural Progress Hairline */}
      <ScrollHairline accent="primary" />

      {/* Kinetic Spring-Tracked Architectural Selector Rail */}
      <div
        role="tablist"
        aria-label="Operational timeline milestones"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {orderedEvents.map((item, idx) => {
          const isActive = idx === safeIndex;
          const phaseNum = String(idx + 1).padStart(2, '0');

          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`timeline-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`timeline-panel-${item.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIndex(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                'group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition-[border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
                isActive
                  ? 'border-primary/45 text-ink'
                  : 'border-line bg-surface-raised/65 text-body hover:border-ink/20 hover:text-ink'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="timeline-active-selector"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="spatial-glass-elevated pointer-events-none absolute inset-0 rounded-2xl border border-primary/35"
                />
              )}

              <div className="relative z-10 mb-5 flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'font-mono text-xs font-semibold tracking-[0.14em] tabular-nums transition-colors',
                    isActive ? 'text-primary' : 'text-muted group-hover:text-ink'
                  )}
                >
                  {phaseNum}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-px w-8 transition-colors',
                    isActive ? 'bg-primary/60' : 'bg-line group-hover:bg-muted'
                  )}
                />
              </div>

              <div className="relative z-10 min-w-0 space-y-1">
                <p className="truncate font-display text-base font-semibold tracking-[-0.02em] text-ink">
                  {item.company}
                </p>
                <p className="truncate text-xs text-body">{item.role}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* VisionOS Spatial-Glass Milestone Detail Stage */}
      <SpotlightCard
        id={`timeline-panel-${activeItem.id}`}
        role="tabpanel"
        aria-labelledby={`timeline-tab-${activeItem.id}`}
        variant="elevated"
        accent="indigo"
        padding="lg"
        className="relative overflow-hidden rounded-3xl"
      >
        {/* Spring-driven Top Phase Progress Indicator */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-line/40"
        >
          <motion.div
            animate={{ scaleX: progressRatio }}
            transition={SPRING_SNAPPY}
            style={{
              backgroundImage:
                'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
            }}
            className="h-full w-full origin-left"
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeItem.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_APPLE }}
            className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
          >
            {/* Left Phase Index & Organization */}
            <div className="space-y-4 lg:col-span-5 lg:border-r lg:border-line/70 lg:pr-8">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary tabular-nums">
                  Phase {activePhase}
                </span>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs tabular-nums text-muted">
                    {activePhase} / {totalPhases}
                  </span>
                  {orderedEvents.length > 1 && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveIndex(
                            (safeIndex - 1 + orderedEvents.length) % orderedEvents.length
                          )
                        }
                        aria-label="Previous milestone"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line/75 bg-recessed/70 text-body transition-colors hover:border-primary/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveIndex((safeIndex + 1) % orderedEvents.length)}
                        aria-label="Next milestone"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line/75 bg-recessed/70 text-body transition-colors hover:border-primary/40 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-bold tracking-[-0.035em] text-ink sm:text-3xl">
                  {activeItem.company}
                </h3>
                <p className="font-serif text-xl leading-snug text-body sm:text-2xl">
                  {activeItem.role}
                </p>
              </div>
            </div>

            {/* Right Architectural Narrative */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-sm leading-[1.8] text-body sm:text-base">
                {activeItem.description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </SpotlightCard>
    </div>
  );
}
