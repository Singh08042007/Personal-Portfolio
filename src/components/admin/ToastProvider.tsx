'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { SPRING_SNAPPY } from '@/components/ui';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  push: (item: Omit<ToastItem, 'id'>, durationMs?: number) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (item: Omit<ToastItem, 'id'>, durationMs = 4500) => {
      counterRef.current += 1;
      const id = `toast-${Date.now()}-${counterRef.current}`;
      setToasts((prev) => [...prev.slice(-4), { ...item, id }]);
      if (durationMs > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    []
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      push,
      dismiss,
      success: (title, description) => push({ tone: 'success', title, description }),
      error: (title, description) => push({ tone: 'error', title, description }, 6000),
      warning: (title, description) => push({ tone: 'warning', title, description }, 5500),
      info: (title, description) => push({ tone: 'info', title, description }),
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-5 right-5 z-[95] flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon =
              t.tone === 'success'
                ? CheckCircle2
                : t.tone === 'error'
                  ? AlertCircle
                  : t.tone === 'warning'
                    ? AlertTriangle
                    : Info;

            const iconColor =
              t.tone === 'success'
                ? 'text-success'
                : t.tone === 'error'
                  ? 'text-danger'
                  : t.tone === 'warning'
                    ? 'text-warning'
                    : 'text-primary dark:text-secondary';

            const accentGlow =
              t.tone === 'success'
                ? 'via-success/55'
                : t.tone === 'error'
                  ? 'via-danger/60'
                  : t.tone === 'warning'
                    ? 'via-warning/55'
                    : 'via-primary/50';

            return (
              <motion.div
                key={t.id}
                layout={!prefersReducedMotion}
                role={t.tone === 'error' ? 'alert' : 'status'}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
                transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SNAPPY}
                className="pointer-events-auto relative rounded-2xl spatial-glass-elevated overflow-hidden text-ink"
              >
                <div
                  aria-hidden="true"
                  className={`h-px w-full bg-gradient-to-r from-transparent ${accentGlow} to-transparent`}
                />
                <div className="p-3.5 flex items-start gap-3">
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold leading-5 text-ink">{t.title}</p>
                    {t.description && (
                      <p className="text-xs leading-relaxed text-body mt-0.5 break-words">
                        {t.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    aria-label="Dismiss notification"
                    className="p-1 rounded-lg text-muted hover:text-ink hover:bg-surface-container/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
