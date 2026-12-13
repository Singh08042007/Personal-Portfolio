'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { EASE_APPLE, SPRING_SNAPPY } from '@/components/ui';
import { SECONDARY_BTN_CLASS } from './AdminPrimitives';

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [active, setActive] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  const titleId = useId();
  const descId = useId();

  const close = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setActive(null);
    if (resolve) resolve(result);
    const prev = previousFocusRef.current;
    previousFocusRef.current = null;
    if (prev && typeof prev.focus === 'function') {
      requestAnimationFrame(() => prev.focus());
    }
  }, []);

  const confirm = useCallback<ConfirmFn>((options) => {
    if (resolverRef.current) {
      resolverRef.current(false);
    }
    previousFocusRef.current =
      typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    setActive(options);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      cancelBtnRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const nodes = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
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
    };
  }, [active, close]);

  const isDanger = (active?.tone ?? 'danger') === 'danger';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_APPLE }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-md"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close(false);
            }}
          >
            <motion.div
              ref={dialogRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={descId}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 6 }}
              transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SNAPPY}
              className="w-full max-w-md rounded-3xl spatial-glass-elevated overflow-hidden text-ink"
            >
              <div
                aria-hidden="true"
                className={`h-px w-full bg-gradient-to-r from-transparent ${
                  isDanger ? 'via-danger/60' : 'via-primary/60'
                } to-transparent`}
              />
              <div className="p-6">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border specular-rim ${
                      isDanger
                        ? 'bg-danger/10 border-danger/25 text-danger'
                        : 'bg-primary/10 border-primary/25 text-primary dark:text-secondary'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2
                      id={titleId}
                      className="font-display text-base font-semibold tracking-[-0.02em] text-ink"
                    >
                      {active.title}
                    </h2>
                    <p
                      id={descId}
                      className="mt-1.5 text-sm leading-relaxed text-body"
                    >
                      {active.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                  <button
                    ref={cancelBtnRef}
                    type="button"
                    onClick={() => close(false)}
                    className={SECONDARY_BTN_CLASS}
                  >
                    {active.cancelLabel ?? 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => close(true)}
                    className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-[transform,opacity,background-color] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
                      isDanger
                        ? 'bg-danger text-white border border-danger/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_18px_-6px_rgba(225,29,72,0.5)] hover:opacity-90 focus-visible:ring-danger'
                        : 'bg-primary text-on-primary border border-primary/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_18px_-6px_rgba(79,70,229,0.45)] hover:bg-primary-container focus-visible:ring-primary'
                    }`}
                  >
                    {active.confirmLabel ?? 'Delete'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within ConfirmDialogProvider');
  }
  return ctx;
}
