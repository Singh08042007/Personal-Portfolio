'use client';

import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { EASE_APPLE, SPRING_SMOOTH } from '@/components/ui';

export interface AdminDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  busy?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AdminDrawer({
  open,
  onClose,
  title,
  description,
  busy = false,
  children,
  footer,
  maxWidthClass = 'max-w-xl',
}: AdminDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  onCloseRef.current = onClose;
  busyRef.current = busy;

  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      if (!panelRef.current) return;
      const firstInput = panelRef.current.querySelector<HTMLElement>(
        'input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])'
      );
      if (firstInput) {
        firstInput.focus();
        return;
      }
      const firstFocusable = panelRef.current.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!busyRef.current) {
          e.preventDefault();
          onCloseRef.current();
        }
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && typeof prev.focus === 'function') {
        requestAnimationFrame(() => prev.focus());
      }
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_APPLE }}
          className="fixed inset-0 z-[85] flex justify-end bg-black/50 dark:bg-black/70 backdrop-blur-md"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) {
              onClose();
            }
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            initial={prefersReducedMotion ? false : { x: '100%', opacity: 0.85 }}
            animate={{ x: 0, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { x: '100%', opacity: 0.85 }}
            transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SMOOTH}
            className={`relative w-full ${maxWidthClass} h-full flex flex-col spatial-glass-elevated border-y-0 border-r-0 rounded-none sm:rounded-l-3xl text-ink overflow-hidden`}
          >
            {/* Subtle top specular accent line */}
            <div
              aria-hidden="true"
              className="h-px w-full bg-gradient-to-r from-primary/45 via-secondary/40 to-transparent shrink-0"
            />

            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-line/80 bg-surface-raised/60 dark:bg-surface/40 backdrop-blur-xl shrink-0">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-display text-lg font-semibold tracking-[-0.025em] text-ink truncate"
                >
                  {title}
                </h2>
                {description && (
                  <p id={descId} className="text-xs text-body mt-1 leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!busy) onClose();
                }}
                disabled={busy}
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface-raised/70 text-body specular-rim hover:text-ink hover:border-ink/20 hover:bg-surface-container/70 transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {footer && (
              <div className="px-6 py-4 border-t border-line/80 bg-surface-raised/75 dark:bg-surface/65 backdrop-blur-xl shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
