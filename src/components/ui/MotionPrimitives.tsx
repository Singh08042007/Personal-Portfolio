'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  MotionConfig,
  motion,
  useAnimationControls,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { buttonVariants, type ButtonProps, type ButtonStyleOptions } from './Button';
import { SafeLink } from './SafeLink';

/* =============================================================================
   SHARED APPLE / VISIONOS MOTION CURVES & SPRINGS
   Strictly GPU-composited (`transform`, `opacity`).
   ============================================================================= */
export const EASE_APPLE = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 280,
  damping: 28,
  mass: 0.9,
};

/* =============================================================================
   MOTION PROVIDER
   Global `<MotionConfig reducedMotion="never">` wrapper for App Router layout so
   heavy drop-crack physics, side-slides, and spatial springs always animate.
   ============================================================================= */
export interface MotionProviderProps {
  children: React.ReactNode;
}

export function MotionProvider({ children }: MotionProviderProps) {
  return (
    <MotionConfig
      reducedMotion="never"
      transition={{ ease: EASE_APPLE, duration: 0.45 }}
    >
      {children}
    </MotionConfig>
  );
}

/* =============================================================================
   SPOTLIGHT CARD (Raycast × VisionOS Cursor-Tracked Spatial Surface)
   Tracks real pointer `--mx`/`--my` via DOM ref (zero React re-renders).
   Illuminates a 1px razor-thin border beam + soft internal ambient refraction
   tuned for both Obsidian Dark and Sunlit Porcelain Light themes.
   ============================================================================= */
export type SpotlightCardVariant = 'glass' | 'elevated' | 'surface' | 'recessed';
export type SpotlightCardAccent = 'indigo' | 'ice' | 'chrome';
export type SpotlightCardPadding = 'none' | 'sm' | 'md' | 'lg';

const SPOTLIGHT_VARIANT_CLASSES: Record<SpotlightCardVariant, string> = {
  glass: 'spatial-glass',
  elevated: 'spatial-glass-elevated',
  surface: 'bg-surface-raised border border-line shadow-card specular-rim',
  recessed: 'bg-recessed border border-line',
};

const SPOTLIGHT_PADDING_CLASSES: Record<SpotlightCardPadding, string> = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section' | 'aside';
  variant?: SpotlightCardVariant;
  accent?: SpotlightCardAccent;
  padding?: SpotlightCardPadding;
  spotlightSize?: number;
  interactive?: boolean;
  children: React.ReactNode;
}

export function SpotlightCard({
  as = 'div',
  variant = 'glass',
  accent = 'indigo',
  padding = 'none',
  spotlightSize = 420,
  interactive = true,
  className,
  style,
  onPointerMove,
  children,
  ...rest
}: SpotlightCardProps) {
  const containerRef = useRef<HTMLElement | null>(null);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (interactive && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        containerRef.current.style.setProperty('--mx', `${x}px`);
        containerRef.current.style.setProperty('--my', `${y}px`);
      }
      onPointerMove?.(event);
    },
    [interactive, onPointerMove]
  );

  const mergedStyle = {
    '--spotlight-size': `${spotlightSize}px`,
    ...style,
  } as React.CSSProperties;

  const Component = as as React.ElementType;

  return (
    <Component
      ref={containerRef}
      data-accent={accent}
      data-interactive={interactive ? 'true' : 'false'}
      onPointerMove={handlePointerMove}
      style={mergedStyle}
      className={cn(
        'spotlight-surface rounded-2xl text-ink',
        SPOTLIGHT_VARIANT_CLASSES[variant],
        SPOTLIGHT_PADDING_CLASSES[padding],
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

/* =============================================================================
   MAGNETIC BUTTON
   Subtle spring cursor attraction (GPU `transform` only, clamped displacement).
   Supports both native `<button>` actions (including form submit + loading)
   and internal/external navigation via optional `href` (uses `SafeLink`).
   ============================================================================= */
export interface MagneticButtonProps
  extends Omit<ButtonProps, 'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'> {
  /** Optional URL: renders a security-validated `SafeLink` instead of `<button>` */
  href?: string;
  /** Force external `http(s)` link validation when `href` is provided */
  external?: boolean;
  /** Pull intensity multiplier (default 0.22; displacement clamped to ±8px) */
  strength?: number;
  /** Wrapper class override when magnetic outer frame needs custom sizing */
  wrapperClassName?: string;
}

const MAX_MAGNETIC_OFFSET = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function MagneticButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  type = 'button',
  href,
  external = false,
  strength = 0.22,
  wrapperClassName,
  className,
  children,
  onClick,
  ...rest
}: MagneticButtonProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.45 });
  const springY = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.45 });

  const isInteractive = !disabled && !loading;

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!isInteractive || event.pointerType === 'touch' || !wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      const relX = event.clientX - (rect.left + rect.width / 2);
      const relY = event.clientY - (rect.top + rect.height / 2);
      rawX.set(clamp(relX * strength, -MAX_MAGNETIC_OFFSET, MAX_MAGNETIC_OFFSET));
      rawY.set(clamp(relY * strength, -MAX_MAGNETIC_OFFSET, MAX_MAGNETIC_OFFSET));
    },
    [isInteractive, strength, rawX, rawY]
  );

  const handleReset = useCallback(() => {
    rawX.set(0);
    rawY.set(0);
  }, [rawX, rawY]);

  const styleOptions: ButtonStyleOptions = { variant, size, fullWidth, className };
  const classes = buttonVariants(styleOptions);

  const innerContent = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </>
  );

  return (
    <motion.div
      ref={wrapperRef}
      style={{ x: springX, y: springY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handleReset}
      onBlur={handleReset}
      className={cn('inline-flex', fullWidth && 'w-full', wrapperClassName)}
    >
      {href ? (
        <SafeLink
          href={href}
          external={external}
          aria-disabled={disabled || undefined}
          className={cn(classes, disabled && 'pointer-events-none opacity-50')}
          onClick={
            onClick as unknown as React.MouseEventHandler<HTMLAnchorElement> | undefined
          }
        >
          {innerContent}
        </SafeLink>
      ) : (
        <button
          type={type}
          disabled={disabled || loading}
          aria-busy={loading || undefined}
          className={classes}
          onClick={onClick}
          {...rest}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}

/* =============================================================================
   SCROLL REVEAL
   GPU-only (`opacity` + `transform`) viewport entrance driven purely by
   `IntersectionObserver` (zero per-instance scroll listeners).
   Visible by default on SSR and initial paint so above-the-fold content never
   stalls invisible; clears `willChange` once entrance settles for crisp 60fps.
   ============================================================================= */
export type ScrollRevealDirection = 'up' | 'left' | 'right' | 'none';

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
  duration?: number;
  y?: number;
  direction?: ScrollRevealDirection;
  distance?: number;
  rotate?: number;
  scale?: number;
  once?: boolean;
  amount?: 'some' | 'all' | number;
  as?: 'div' | 'section' | 'article' | 'header' | 'li';
}

export function ScrollReveal({
  children,
  className,
  id,
  delay = 0,
  duration = 0.62,
  y,
  direction = 'up',
  distance,
  rotate = 0,
  scale = 0.985,
  once = true,
  amount,
  as = 'div',
}: ScrollRevealProps) {
  const elementRef = useRef<HTMLElement | null>(null);
  const [revealState, setRevealState] = useState<'visible' | 'hidden' | 'revealed' | 'settled'>(
    'visible'
  );

  useEffect(() => {
    const el = elementRef.current;
    if (!el || typeof window === 'undefined') return;

    const initialRect = el.getBoundingClientRect();
    if (initialRect.top <= window.innerHeight * 0.94) {
      setRevealState('visible');
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setRevealState('visible');
      return;
    }

    setRevealState('hidden');

    const observerThreshold =
      typeof amount === 'number'
        ? clamp(amount, 0, 1)
        : amount === 'all'
          ? 1
          : 0.05;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealState('revealed');
            if (once) {
              observer.disconnect();
            }
          } else if (!once) {
            setRevealState('hidden');
          }
        }
      },
      { rootMargin: '0px 0px -48px 0px', threshold: observerThreshold }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [once, amount]);

  useEffect(() => {
    if (revealState !== 'revealed') return;
    const settleMs = Math.max(Math.round((duration + delay) * 1000) + 80, 120);
    const timer = window.setTimeout(() => {
      setRevealState('settled');
    }, settleMs);
    return () => window.clearTimeout(timer);
  }, [revealState, duration, delay]);

  const Tag = as as React.ElementType;

  let offsetX = 0;
  let offsetY = 0;
  if (direction === 'left') {
    offsetX = -(distance ?? 44);
    offsetY = y ?? 0;
  } else if (direction === 'right') {
    offsetX = distance ?? 44;
    offsetY = y ?? 0;
  } else if (direction === 'up') {
    offsetY = distance ?? y ?? 20;
  } else if (direction === 'none') {
    offsetY = y ?? 0;
  }

  const effectiveRotate = rotate ?? 0;
  const effectiveScale = scale ?? 0.985;

  const hiddenTransform =
    effectiveRotate !== 0
      ? `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${effectiveScale}) rotate(${effectiveRotate}deg)`
      : `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${effectiveScale})`;

  const revealedTransform =
    effectiveRotate !== 0
      ? 'translate3d(0, 0, 0) scale(1) rotate(0deg)'
      : 'translate3d(0, 0, 0) scale(1)';

  let inlineStyle: React.CSSProperties | undefined;
  if (revealState === 'hidden') {
    inlineStyle = {
      opacity: 0,
      transform: hiddenTransform,
      willChange: 'opacity, transform',
    };
  } else if (revealState === 'revealed') {
    const timing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    inlineStyle = {
      opacity: 1,
      transform: revealedTransform,
      transition: `opacity ${duration}s ${timing} ${delay}s, transform ${duration}s ${timing} ${delay}s`,
      willChange: 'opacity, transform',
    };
  }

  return (
    <Tag ref={elementRef} id={id} style={inlineStyle} className={className}>
      {children}
    </Tag>
  );
}

/* =============================================================================
   TEXT MASK REVEAL
   Editorial baseline clip-mask reveal (`overflow-hidden` outer wrapper + inner
   GPU `translate3d` rise). Always SSR-safe at `opacity: 1`.
   ============================================================================= */
export interface TextMaskRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  as?: 'div' | 'p' | 'h1' | 'h2' | 'blockquote' | 'span';
}

export function TextMaskReveal({
  children,
  className,
  delay = 0,
  duration = 0.72,
  as = 'div',
}: TextMaskRevealProps) {
  const outerRef = useRef<HTMLElement | null>(null);
  const [phase, setPhase] = useState<'visible' | 'above-start' | 'hidden' | 'revealed' | 'settled'>(
    'visible'
  );

  useEffect(() => {
    const el = outerRef.current;
    if (!el || typeof window === 'undefined') return;

    const initialRect = el.getBoundingClientRect();

    // Above-the-fold: subtle smooth rise while staying fully readable (opacity: 1)
    if (initialRect.top <= window.innerHeight * 0.94) {
      let innerRaf = 0;
      setPhase('above-start');
      const outerRaf = window.requestAnimationFrame(() => {
        innerRaf = window.requestAnimationFrame(() => {
          setPhase('revealed');
        });
      });
      return () => {
        window.cancelAnimationFrame(outerRaf);
        if (innerRaf) window.cancelAnimationFrame(innerRaf);
      };
    }

    if (typeof IntersectionObserver === 'undefined') {
      setPhase('visible');
      return;
    }

    // Below-the-fold: full editorial baseline clip-mask reveal
    setPhase('hidden');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setPhase('revealed');
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '0px 0px -48px 0px', threshold: 0.05 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'revealed') return;
    const settleMs = Math.max(Math.round((duration + delay) * 1000) + 80, 120);
    const timer = window.setTimeout(() => {
      setPhase('settled');
    }, settleMs);
    return () => window.clearTimeout(timer);
  }, [phase, duration, delay]);

  const isPhrasingOuter = as === 'p' || as === 'h1' || as === 'h2' || as === 'span';
  const OuterTag = as as React.ElementType;
  const InnerTag = (isPhrasingOuter ? 'span' : 'div') as React.ElementType;

  let innerStyle: React.CSSProperties | undefined;
  if (phase === 'hidden') {
    innerStyle = {
      transform: 'translate3d(0, 102%, 0)',
      willChange: 'transform',
    };
  } else if (phase === 'above-start') {
    innerStyle = {
      transform: 'translate3d(0, 20%, 0)',
      willChange: 'transform',
    };
  } else if (phase === 'revealed') {
    innerStyle = {
      transform: 'translate3d(0, 0, 0)',
      transition: `transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
      willChange: 'transform',
    };
  }

  return (
    <OuterTag
      ref={outerRef}
      className={cn(
        as === 'span' ? 'inline-block align-bottom' : 'block',
        'overflow-hidden pb-[0.08em] -mb-[0.08em]',
        className
      )}
    >
      <InnerTag
        style={innerStyle}
        className={as === 'span' ? 'inline-block' : isPhrasingOuter ? 'block' : undefined}
      >
        {children}
      </InnerTag>
    </OuterTag>
  );
}

/* =============================================================================
   ANIMATED COUNTER
   Tabular-nums odometer count-up (`00 -> value` via cubic ease-out rAF).
   SSR & initial hydration render the final padded value for zero mismatch;
   animates cleanly once when entering the viewport.
   ============================================================================= */
export interface AnimatedCounterProps {
  value: number;
  padStart?: number;
  duration?: number;
  className?: string;
}

export function AnimatedCounter({
  value,
  padStart = 2,
  duration = 850,
  className,
}: AnimatedCounterProps) {
  const safeTarget = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const durationMs = duration <= 10 ? Math.max(duration * 1000, 120) : duration;

  const spanRef = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || typeof window === 'undefined') return;

    if (safeTarget <= 0) {
      setDisplayValue(0);
      return;
    }

    // Keep live updates in sync if target changes after initial count-up
    if (hasAnimatedRef.current) {
      setDisplayValue(safeTarget);
      return;
    }

    const startCountUp = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      setDisplayValue(0);

      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - startTime) / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const nextValue = Math.round(eased * safeTarget);

        setDisplayValue((prev) => (prev === nextValue ? prev : nextValue));

        if (progress < 1) {
          rafIdRef.current = window.requestAnimationFrame(tick);
        } else {
          setDisplayValue(safeTarget);
          rafIdRef.current = null;
        }
      };

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.96 && rect.bottom >= 0) {
      rafIdRef.current = window.requestAnimationFrame(startCountUp);
      return () => {
        if (rafIdRef.current !== null) {
          window.cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
      };
    }

    if (typeof IntersectionObserver === 'undefined') {
      setDisplayValue(safeTarget);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            observer.disconnect();
            startCountUp();
            break;
          }
        }
      },
      { rootMargin: '0px 0px -36px 0px', threshold: 0.1 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [safeTarget, durationMs]);

  return (
    <span ref={spanRef} className={cn('inline-block tabular-nums', className)}>
      {String(displayValue).padStart(padStart, '0')}
    </span>
  );
}

/* =============================================================================
   SCROLL HAIRLINE
   1px GPU `scaleX` scroll-drawing architectural hairline rule.
   ============================================================================= */
export interface ScrollHairlineProps {
  className?: string;
  origin?: 'left' | 'center';
  accent?: 'primary' | 'ice' | 'subtle';
}

const HAIRLINE_ACCENT_LEFT: Record<NonNullable<ScrollHairlineProps['accent']>, string> = {
  subtle: 'bg-gradient-to-r from-primary/45 via-line to-transparent',
  primary: 'bg-gradient-to-r from-primary via-secondary/75 to-transparent',
  ice: 'bg-gradient-to-r from-secondary via-primary/50 to-transparent',
};

const HAIRLINE_ACCENT_CENTER: Record<NonNullable<ScrollHairlineProps['accent']>, string> = {
  subtle: 'bg-gradient-to-r from-transparent via-primary/40 to-transparent',
  primary: 'bg-gradient-to-r from-transparent via-primary to-transparent',
  ice: 'bg-gradient-to-r from-transparent via-secondary to-transparent',
};

export function ScrollHairline({
  className,
  origin = 'left',
  accent = 'subtle',
}: ScrollHairlineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 94%', 'start 52%'],
  });

  const scaleX = useTransform(scrollYProgress, [0, 1], [0.08, 1]);

  const accentClasses =
    origin === 'center' ? HAIRLINE_ACCENT_CENTER[accent] : HAIRLINE_ACCENT_LEFT[accent];

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn('relative h-px w-full overflow-hidden bg-line/35', className)}
    >
      <motion.div
        style={{ scaleX }}
        className={cn(
          'h-full w-full',
          origin === 'center' ? 'origin-center' : 'origin-left',
          accentClasses
        )}
      />
    </div>
  );
}

/* =============================================================================
   SCROLL DEPTH CARD
   Smooth scroll-scrubbed elevation wrapper (`scale: 0.968 -> 1`, `y: 22 -> 0`,
   `opacity: 0.85 -> 1`). Synced directly to Lenis scroll progress for zero lag.
   ============================================================================= */
export interface ScrollDepthCardProps {
  children: React.ReactNode;
  className?: string;
}

export function ScrollDepthCard({ children, className }: ScrollDepthCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 95%', 'start 42%'],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.968, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [22, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.85, 1]);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <motion.div style={{ scale, y, opacity }} className="h-full">
        {children}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL PROGRESS BEAM
   Global fixed top-edge 2px hairline reading progress beam driven purely by
   GPU `scaleX` transform synced directly with Lenis scroll progress.
   ============================================================================= */
export function ScrollProgressBeam() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX: scrollYProgress,
        backgroundImage:
          'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
      }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left opacity-85 dark:opacity-90"
    />
  );
}

/* =============================================================================
   HERO ENTRANCE STAGE
   Synchronized SSR-safe keynote entrance (`initial={false}`, always `opacity: 1`)
   that settles on mount and replays cleanly on `ds:replay-hero-entry`.
   ============================================================================= */
export interface HeroEntranceStageProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  replayEventName?: string;
}

export function HeroEntranceStage({
  children,
  className,
  delay = 0,
  replayEventName = 'ds:replay-hero-entry',
}: HeroEntranceStageProps) {
  const controls = useAnimationControls();
  const rafRef = useRef<number | null>(null);

  const play = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    controls.set({ y: 14, scale: 0.992 });
    rafRef.current = window.requestAnimationFrame(() => {
      void controls.start({
        y: 0,
        scale: 1,
        transition: { duration: 0.72, delay, ease: EASE_APPLE },
      });
    });
  }, [controls, delay]);

  useEffect(() => {
    play();
    const handleReplay = () => play();
    window.addEventListener(replayEventName, handleReplay);
    return () => {
      window.removeEventListener(replayEventName, handleReplay);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [play, replayEventName]);

  return (
    <motion.div
      initial={false}
      animate={controls}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* =============================================================================
   STICKY RECEDE STAGE & OVERLAP SHEET
   Architectural overlapping-pages choreography: hero/intro pins cleanly at
   top on desktop and subtly recedes in scale/opacity while the next elevated
   rounded-top sheet glides seamlessly over it (1:1 synced with Lenis).
   ============================================================================= */
export interface StickyRecedeStageProps {
  children: React.ReactNode;
  className?: string;
}

export function StickyRecedeStage({ children, className }: StickyRecedeStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState<{ stickyTop: number; startRatio: number }>({
    stickyTop: 0,
    startRatio: 0.001,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const measure = () => {
      const stageHeight = el.offsetHeight;
      const viewportHeight = window.innerHeight || 900;
      const overflow = Math.max(0, stageHeight - viewportHeight);
      const startRatio =
        stageHeight > 0 ? clamp(overflow / stageHeight, 0.001, 0.72) : 0.001;

      setMetrics((prev) =>
        Math.abs(prev.stickyTop - -overflow) < 1 && Math.abs(prev.startRatio - startRatio) < 0.002
          ? prev
          : { stickyTop: -overflow, startRatio }
      );
    };

    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const inputRange: [number, number, number] = [0, metrics.startRatio, 1];
  const scale = useTransform(scrollYProgress, inputRange, [1, 1, 0.945]);
  const y = useTransform(scrollYProgress, inputRange, [0, 0, 36]);
  const opacity = useTransform(scrollYProgress, inputRange, [1, 1, 0.45]);

  return (
    <div
      ref={containerRef}
      style={{ ['--sticky-top' as string]: `${metrics.stickyTop}px` }}
      className={cn('relative z-0 lg:sticky lg:top-[var(--sticky-top)]', className)}
    >
      <motion.div style={{ scale, y, opacity }}>
        {children}
      </motion.div>
    </div>
  );
}

export interface OverlapSheetProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  variant?: 'canvas' | 'surface';
  zIndex?: number;
  /** Enables subtle receding depth on the sheet's tail if another overlapping sheet follows */
  recedeOnExit?: boolean;
}

export function OverlapSheet({
  children,
  className,
  id,
  variant = 'canvas',
  zIndex = 20,
  recedeOnExit = false,
}: OverlapSheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sheetRef,
    offset: ['end end', 'end start'],
  });

  const exitY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const exitScale = useTransform(scrollYProgress, [0, 1], [1, 0.975]);
  const exitOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.7]);

  return (
    <div
      ref={sheetRef}
      id={id}
      style={{ zIndex }}
      className={cn(
        'relative rounded-none',
        variant === 'surface' ? 'overlap-sheet-surface' : 'overlap-sheet-canvas',
        className
      )}
    >
      {/* 1px Straight Prism Top-Edge Architectural Rim */}
      <div
        aria-hidden="true"
        className="overlap-sheet-rim pointer-events-none absolute inset-x-0 top-0 h-px"
      />
      <motion.div
        style={recedeOnExit ? { y: exitY, scale: exitScale, opacity: exitOpacity } : undefined}
        className="origin-bottom"
      >
        {children}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   ARCHITECTURAL BAND
   Straight, flush, non-overlapping section container with alternating canvas /
   surface rhythm and a crisp 1px horizontal hairline seam.
   ============================================================================= */
export interface ArchitecturalBandProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  variant?: 'canvas' | 'surface';
  zIndex?: number;
  seam?: boolean;
}

export function ArchitecturalBand({
  children,
  className,
  id,
  variant = 'canvas',
  zIndex = 16,
  seam = true,
}: ArchitecturalBandProps) {
  return (
    <div
      id={id}
      style={{ zIndex }}
      className={cn(
        'relative rounded-none',
        variant === 'surface' ? 'arch-band-surface' : 'arch-band-canvas',
        seam && 'arch-band-seam',
        className
      )}
    >
      {children}
    </div>
  );
}

/* =============================================================================
   STICKY DECK CARD
   Layered architectural card deck where each flagship card pins cleanly on
   desktop and recedes smoothly in scale + subtle veil as the next card rises.
   ============================================================================= */
export interface StickyDeckCardProps {
  children: React.ReactNode;
  index: number;
  total: number;
  className?: string;
}

export function StickyDeckCard({
  children,
  index,
  total,
  className,
}: StickyDeckCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start 88%', 'end 16%'],
  });

  const hasFollower = index < total - 1;
  const exitScale = hasFollower ? 0.962 : 1;
  const scale = useTransform(scrollYProgress, [0, 0.32, 1], [0.985, 1, exitScale]);
  const y = useTransform(scrollYProgress, [0, 0.3], [18, 0]);
  const veilOpacity = useTransform(scrollYProgress, [0.45, 1], [0, hasFollower ? 0.18 : 0]);

  return (
    <div
      ref={cardRef}
      style={{
        zIndex: 10 + index,
        ['--deck-top' as string]: `${5.25 + Math.min(index, 4) * 0.9}rem`,
      }}
      className={cn(
        'relative mb-8 last:mb-0 sm:mb-12 lg:sticky lg:top-[var(--deck-top)] lg:mb-24',
        className
      )}
    >
      <motion.div style={{ scale, y }} className="relative">
        {children}
        {hasFollower && (
          <motion.div
            aria-hidden="true"
            style={{ opacity: veilOpacity }}
            className="pointer-events-none absolute inset-0 z-20 rounded-3xl bg-canvas"
          />
        )}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL COLUMN DRIFT
   Distinct scroll-scrubbed vertical velocity & subtle scale settle for bento
   and multi-column grids (`useScroll` + `useTransform`, GPU only).
   ============================================================================= */
export interface ScrollColumnDriftProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

export function ScrollColumnDrift({
  children,
  offset = 22,
  className,
}: ScrollColumnDriftProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset * 0.7]);
  const scale = useTransform(scrollYProgress, [0, 0.32, 0.78, 1], [0.976, 1, 1, 0.988]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <motion.div style={{ y, scale }} className="h-full">
        {children}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL CONVERGENCE CARD
   Editorial counter-drift convergence: paired left/right plates glide from
   slight lateral & vertical offset into crisp central alignment on scroll.
   ============================================================================= */
export interface ScrollConvergenceCardProps {
  children: React.ReactNode;
  side?: 'left' | 'right';
  distance?: number;
  className?: string;
}

export function ScrollConvergenceCard({
  children,
  side = 'left',
  distance = 38,
  className,
}: ScrollConvergenceCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 96%', 'start 42%'],
  });

  const startX = side === 'left' ? -distance : distance;
  const startY = side === 'left' ? 14 : 24;
  const x = useTransform(scrollYProgress, [0, 1], [startX, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [startY, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.974, 1]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.76, 1]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <motion.div style={{ x, y, scale, opacity }} className="h-full">
        {children}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL CINEMA FRAME
   Scroll-linked focal aperture expansion for widescreen showcases & blueprints.
   ============================================================================= */
export interface ScrollCinemaFrameProps {
  children: React.ReactNode;
  className?: string;
}

export function ScrollCinemaFrame({ children, className }: ScrollCinemaFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 94%', 'center 56%'],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.952, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [22, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.84, 1]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <motion.div style={{ scale, y, opacity }}>{children}</motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL HORIZON REVEAL
   Calm grounded bottom-of-page arrival veil synced to Lenis scroll progress.
   ============================================================================= */
export interface ScrollHorizonRevealProps {
  children: React.ReactNode;
  className?: string;
}

export function ScrollHorizonReveal({ children, className }: ScrollHorizonRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 96%', 'start 52%'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [16, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.48, 1]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <motion.div style={{ y, opacity }}>{children}</motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL EXPAND STAGE
   GPU-composited architectural aperture expansion (`scale`, `y`, `opacity`)
   paired with a center-expanding top shutter hairline.
   ============================================================================= */
export interface ScrollExpandStageProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'primary' | 'ice';
}

export function ScrollExpandStage({
  children,
  className,
  accent = 'primary',
}: ScrollExpandStageProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 94%', 'start 36%'],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.945, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.76, 1]);
  const frameScaleX = useTransform(scrollYProgress, [0, 1], [0.22, 1]);
  const frameOpacity = useTransform(scrollYProgress, [0, 1], [0.25, 0.9]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <motion.div
        aria-hidden="true"
        style={{ scaleX: frameScaleX, opacity: frameOpacity }}
        className={cn(
          'pointer-events-none mx-auto mb-8 h-px w-full origin-center',
          accent === 'ice'
            ? 'bg-gradient-to-r from-transparent via-secondary/80 to-transparent'
            : 'bg-gradient-to-r from-transparent via-primary/80 to-transparent'
        )}
      />
      <motion.div style={{ scale, y, opacity }} className="origin-top">
        {children}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   SCROLL HORIZONTAL DRIFT
   Whisper-subtle monumental background editorial watermark gliding along X
   as the user scrolls through a chapter.
   ============================================================================= */
export interface ScrollHorizontalDriftProps {
  text: string;
  reverse?: boolean;
  className?: string;
}

export function ScrollHorizontalDrift({
  text,
  reverse = false,
  className,
}: ScrollHorizontalDriftProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const x = useTransform(scrollYProgress, [0, 1], reverse ? ['5%', '-5%'] : ['-5%', '5%']);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn('pointer-events-none select-none overflow-hidden', className)}
    >
      <motion.p
        data-scroll-drift="true"
        style={{ x }}
        className="whitespace-nowrap text-center font-display text-[clamp(3rem,7.8vw,6.5rem)] font-bold uppercase leading-none tracking-[-0.04em] text-[#090B10]/[0.042] dark:text-[#F5F6FA]/[0.045]"
      >
        {text}
      </motion.p>
    </div>
  );
}

/* =============================================================================
   PARALLAX LAYER & PARALLAX IMAGE FRAME
   Smooth 1:1 Lenis-synced GPU depth parallax (`useScroll` + `useTransform`).
   ============================================================================= */
export interface ParallaxLayerProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

export function ParallaxLayer({
  children,
  offset = 24,
  className,
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const hasExplicitPosition = /\b(absolute|fixed|sticky)\b/.test(className ?? '');

  return (
    <div ref={ref} className={cn(!hasExplicitPosition && 'relative', className)}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
}

export interface ParallaxImageFrameProps {
  children: React.ReactNode;
  offset?: number;
  scale?: number;
  className?: string;
}

export function ParallaxImageFrame({
  children,
  offset = 28,
  scale = 1.12,
  className,
}: ParallaxImageFrameProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      <motion.div style={{ y, scale }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}

/* =============================================================================
   AMBIENT POINTER GLOW
   Featherweight desktop fine-pointer aura using direct DOM `translate3d`
   (zero React re-renders, pauses during scroll, invisible on touch/SSR).
   ============================================================================= */
export function AmbientPointerGlow() {
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = glowRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;

    let rafId: number | null = null;
    let scrollTimer: number | null = null;
    let isScrolling = false;
    let latestX = 0;
    let latestY = 0;

    const commit = () => {
      rafId = null;
      if (isScrolling) return;
      el.style.transform = `translate3d(${latestX}px, ${latestY}px, 0) translate3d(-50%, -50%, 0)`;
    };

    const handleMove = (event: PointerEvent) => {
      latestX = event.clientX;
      latestY = event.clientY;
      if (!isScrolling && el.style.opacity !== '1') {
        el.style.opacity = '1';
      }
      if (!isScrolling && rafId === null) {
        rafId = window.requestAnimationFrame(commit);
      }
    };

    const handleScroll = () => {
      if (!isScrolling) {
        isScrolling = true;
        if (el.style.opacity !== '0') {
          el.style.opacity = '0';
        }
      }
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        isScrolling = false;
        scrollTimer = null;
      }, 140);
    };

    const handleLeave = () => {
      el.style.opacity = '0';
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('pointerleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('pointerleave', handleLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden md:block"
    >
      <div
        ref={glowRef}
        style={{
          opacity: 0,
          transition: 'opacity 260ms ease',
          background:
            'radial-gradient(closest-side, var(--pointer-aura-color) 0%, var(--pointer-aura-secondary) 46%, transparent 100%)',
        }}
        className="h-[400px] w-[400px] rounded-full"
      />
    </div>
  );
}

/* =============================================================================
   PRISM HORIZON
   Quiet monochrome curved architectural hairline frame.
   ============================================================================= */
export interface PrismHorizonProps {
  className?: string;
  intensity?: 'subtle' | 'medium' | 'dramatic';
  position?: 'top' | 'center' | 'bottom';
  calm?: boolean;
  showNameBar?: boolean;
  replayEventName?: string;
}

const INTENSITY_OPACITY: Record<NonNullable<PrismHorizonProps['intensity']>, string> = {
  subtle: 'opacity-45 dark:opacity-50',
  medium: 'opacity-65 dark:opacity-70',
  dramatic: 'opacity-80 dark:opacity-85',
};

const POSITION_CLASSES: Record<NonNullable<PrismHorizonProps['position']>, string> = {
  top: 'items-start',
  center: 'items-center',
  bottom: 'items-end',
};

export function PrismHorizon({
  className,
  intensity = 'medium',
  position = 'top',
  calm = false,
}: PrismHorizonProps) {
  const uid = useId().replace(/:/g, '');
  const strokeGradId = `prism-stroke-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden select-none flex justify-center',
        POSITION_CLASSES[position],
        calm ? 'opacity-30 dark:opacity-35' : INTENSITY_OPACITY[intensity],
        className
      )}
    >
      {/* Subtle Monochrome Architectural Horizon Hairline Arcs */}
      <svg
        viewBox="0 0 1440 360"
        fill="none"
        preserveAspectRatio="none"
        className={cn(
          'relative w-[1360px] max-w-[140vw] h-[220px] sm:h-[290px] shrink-0 text-ink/[0.14] dark:text-white/[0.14]',
          position === 'bottom' && 'rotate-180'
        )}
      >
        <defs>
          <linearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="18%" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="50%" stopColor="currentColor" stopOpacity="1" />
            <stop offset="82%" stopColor="currentColor" stopOpacity="0.45" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M -60 290 Q 720 32 1500 290"
          stroke={`url(#${strokeGradId})`}
          strokeWidth="1"
        />

        <path
          d="M 40 318 Q 720 96 1400 318"
          stroke={`url(#${strokeGradId})`}
          strokeWidth="0.75"
          className="opacity-55"
        />
      </svg>
    </div>
  );
}
