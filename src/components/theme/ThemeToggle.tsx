'use client';

import React, { useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useTheme } from './ThemeProvider';

export interface ThemeToggleProps {
  /** 'pill' renders a tactile VisionOS Sun-Moon sliding switch; 'icon' renders a compact glass icon control */
  variant?: 'pill' | 'icon';
  className?: string;
}

const SPRING_THUMB = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.75,
};

export function ThemeToggle({ variant = 'pill', className }: ThemeToggleProps) {
  const { theme, mounted, setTheme, toggleTheme } = useTheme();
  const switchId = useId();
  const thumbLayoutId = `theme-toggle-thumb-${switchId}`;
  const isDark = theme === 'dark';

  const nextLabel = isDark ? 'Switch to Light mode' : 'Switch to Dark mode';

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={mounted ? nextLabel : 'Toggle color theme'}
        title={mounted ? nextLabel : 'Toggle color theme'}
        className={cn(
          'relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-raised/80 text-body specular-rim transition-[color,border-color,background-color,transform] duration-150 hover:border-ink/20 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:scale-[0.95]',
          className
        )}
      >
        {mounted ? (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={{ opacity: 0.9, rotate: -20, scale: 0.86 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0.9, rotate: 20, scale: 0.86 }}
              transition={{ duration: 0.18 }}
              className="inline-flex items-center justify-center"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              )}
            </motion.span>
          </AnimatePresence>
        ) : (
          <span className="h-3.5 w-3.5 rounded-full bg-surface-container-high" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Color appearance"
      className={cn(
        'relative inline-flex h-8 items-center rounded-full border border-line bg-recessed/90 p-0.5 shadow-[inset_0_1px_2px_rgba(10,11,15,0.06)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={mounted ? !isDark : undefined}
        aria-label="Light mode"
        title="Light mode"
        className={cn(
          'relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
          mounted && !isDark ? 'text-ink' : 'text-muted hover:text-body'
        )}
      >
        {mounted && !isDark && (
          <motion.span
            layoutId={thumbLayoutId}
            transition={SPRING_THUMB}
            aria-hidden="true"
            className="absolute inset-0 -z-10 rounded-full bg-surface-raised border border-line/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(10,11,15,0.1)]"
          />
        )}
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={mounted ? isDark : undefined}
        aria-label="Dark mode"
        title="Dark mode"
        className={cn(
          'relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
          mounted && isDark ? 'text-ink' : 'text-muted hover:text-body'
        )}
      >
        {mounted && isDark && (
          <motion.span
            layoutId={thumbLayoutId}
            transition={SPRING_THUMB}
            aria-hidden="true"
            className="absolute inset-0 -z-10 rounded-full bg-surface-container-high border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(0,0,0,0.5)]"
          />
        )}
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export default ThemeToggle;
