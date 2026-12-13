'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Cpu } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  Button,
  EASE_APPLE,
  SPRING_SNAPPY,
  SafeImage,
  SpotlightCard,
} from '@/components/ui';
import { ZANQIR_BLUEPRINTS } from './site-data';

export function ZanqirBlueprintsCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const total = ZANQIR_BLUEPRINTS.length;
  const activeSlide = ZANQIR_BLUEPRINTS[activeIndex] ?? ZANQIR_BLUEPRINTS[0];

  const selectIndex = (nextIdx: number) => {
    setActiveIndex(nextIdx);
    tabRefs.current[nextIdx]?.focus();
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectIndex((idx + 1) % total);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectIndex((idx - 1 + total) % total);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectIndex(total - 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* Spring VisionOS Tab Switcher & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Zanqir interface blueprint slides"
          className="spatial-glass inline-flex flex-wrap items-center gap-1 self-start rounded-full p-1.5"
        >
          {ZANQIR_BLUEPRINTS.map((slide, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={slide.num}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`zanqir-blueprint-tab-${slide.num}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`zanqir-blueprint-panel-${slide.num}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={cn(
                  'relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isSelected ? 'text-on-primary' : 'text-body hover:text-ink'
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="zanqir-blueprint-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]"
                  />
                )}
                <span className="relative z-10 tabular-nums">{slide.num}</span>
                <span className="relative z-10 hidden sm:inline">{slide.title}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <Button
            variant="glass"
            size="icon"
            onClick={handlePrev}
            aria-label="Previous interface blueprint"
            className="rounded-full"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="min-w-[4rem] text-center font-mono text-xs font-medium tabular-nums text-muted">
            {activeSlide.num} / {String(total).padStart(2, '0')}
          </span>
          <Button
            variant="glass"
            size="icon"
            onClick={handleNext}
            aria-label="Next interface blueprint"
            className="rounded-full"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Spatial-Glass Blueprint Cinema Stage */}
      <SpotlightCard
        id={`zanqir-blueprint-panel-${activeSlide.num}`}
        role="tabpanel"
        aria-labelledby={`zanqir-blueprint-tab-${activeSlide.num}`}
        variant="elevated"
        accent="ice"
        padding="none"
        spotlightSize={560}
        className="overflow-hidden rounded-3xl"
      >
        <div className="relative aspect-video max-h-[540px] w-full overflow-hidden border-b border-line/70 bg-recessed">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSlide.num}
              initial={{ opacity: 0, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.32, ease: EASE_APPLE }}
              className="h-full w-full"
            >
              <SafeImage
                src={activeSlide.imageUrl}
                alt={activeSlide.alt}
                className="h-full w-full object-cover"
                fallback={
                  <div
                    role="img"
                    aria-label={activeSlide.alt}
                    className="bg-dot-grid flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center"
                  >
                    <div className="spatial-glass flex h-14 w-14 items-center justify-center rounded-2xl text-secondary">
                      <Cpu className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                      Blueprint {activeSlide.num} — {activeSlide.title}
                    </p>
                    <p className="max-w-md text-xs text-body">{activeSlide.caption}</p>
                  </div>
                }
              />
            </motion.div>
          </AnimatePresence>

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute left-5 top-5">
            <span className="spatial-glass rounded-full px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
              Blueprint {activeSlide.num}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-6">
          <div className="space-y-1">
            <p className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
              {activeSlide.title}
            </p>
            <p className="text-xs leading-relaxed text-body sm:text-sm">
              {activeSlide.caption}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {ZANQIR_BLUEPRINTS.map((slide, idx) => (
              <button
                key={`indicator-${slide.num}`}
                type="button"
                aria-label={`Show blueprint ${slide.num}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'h-1.5 rounded-full transition-[width,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  idx === activeIndex ? 'w-8 bg-primary' : 'w-2 bg-line hover:bg-muted'
                )}
              />
            ))}
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
