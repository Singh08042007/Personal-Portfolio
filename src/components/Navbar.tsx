'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { EASE_APPLE, SafeLink, SPRING_SNAPPY } from '@/components/ui';
import { openCommandPalette } from '@/components/CommandPalette';

const RESUME_URL = 'https://deepindersinghresume.netlify.app/';

interface NavItem {
  label: string;
  href: string;
  matchExact?: boolean;
  matchPrefix?: string;
  external?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', href: '/', matchExact: true },
  { label: 'Archive', href: '/archive', matchPrefix: '/archive' },
  { label: 'Zanqir', href: '/zanqir', matchPrefix: '/zanqir' },
  { label: 'Resume', href: RESUME_URL, external: true },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile spatial sheet on route navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close mobile sheet on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  // Suppress public navigation dock on Admin Studio and Login routes
  if (pathname?.startsWith('/admin') || pathname === '/login' || pathname?.startsWith('/login/')) {
    return null;
  }

  const isRouteActive = (item: NavItem): boolean => {
    if (!pathname) return false;
    if (item.matchExact) return pathname === item.href;
    if (item.matchPrefix) {
      return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
    }
    return false;
  };

  return (
    <header className="fixed top-4 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 sm:top-5 md:w-auto md:max-w-none">
      {/* Whisper-Quiet Apple × Linear Translucent Spatial Pill Dock */}
      <nav
        aria-label="Primary navigation"
        className="glass-nav flex h-11 items-center justify-between gap-1.5 rounded-full border px-1.5 shadow-dock md:justify-start md:gap-1"
      >
        {/* Left: Compact Architectural DS Mark */}
        <Link
          href="/"
          aria-label="Deepinder Singh — Home"
          className="group inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line/75 bg-surface-raised/85 font-display text-xs font-bold tracking-[-0.04em] text-ink specular-rim transition-[border-color,color,transform] duration-150 hover:border-primary/35 hover:text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 dark:border-white/10 dark:bg-white/[0.06]"
        >
          DS
        </Link>

        {/* Center: Desktop Route Pills with Spring layoutId Indicator */}
        <div className="hidden md:flex items-center gap-0.5 px-1">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item);

            if (item.external) {
              return (
                <SafeLink
                  key={item.label}
                  href={item.href}
                  external
                  className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-body transition-colors duration-150 hover:bg-surface-container/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                </SafeLink>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex h-8 items-center rounded-full px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                  active ? 'text-ink' : 'text-body hover:text-ink'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-full border border-line/80 bg-surface-raised/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_1px_2px_rgba(10,11,15,0.06)] dark:border-white/[0.12] dark:bg-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_8px_rgba(0,0,0,0.4)]"
                  />
                )}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Hairline Divider */}
        <span
          aria-hidden="true"
          className="hidden md:block mx-1 h-3.5 w-px bg-line/70"
        />

        {/* Right Controls: ⌘K Trigger, Tactile ThemeToggle, Contact CTA & Mobile Trigger */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openCommandPalette()}
            aria-label="Open command palette"
            title="Command Palette (⌘K)"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line/70 bg-recessed/65 px-2.5 text-xs text-body transition-[border-color,color,background-color] duration-150 hover:border-ink/15 hover:bg-surface-container/75 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20"
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <kbd className="hidden sm:inline font-mono text-[10px] font-medium tracking-[0.04em] text-muted">
              ⌘K
            </kbd>
          </button>

          <div className="hidden sm:flex">
            <ThemeToggle variant="pill" />
          </div>
          <div className="flex sm:hidden">
            <ThemeToggle variant="icon" />
          </div>

          <Link
            href="/#contact"
            className="hidden sm:inline-flex h-8 items-center justify-center rounded-full bg-ink px-3.5 text-xs font-medium tracking-[-0.01em] text-canvas shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas dark:shadow-[inset_0_1px_0_rgba(10,11,15,0.1)]"
          >
            Contact
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-spatial-sheet"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line/70 bg-surface-raised/80 text-ink transition-[border-color,background-color,color] duration-150 hover:border-ink/20 hover:bg-surface-container/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 dark:border-white/10 dark:bg-white/[0.05] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile VisionOS Spatial Glass Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-spatial-sheet"
            key="mobile-spatial-sheet"
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.22, ease: EASE_APPLE }}
            className="glass-nav mt-2.5 overflow-hidden rounded-3xl border p-2.5 md:hidden"
          >
            <div className="flex flex-col gap-0.5">
              {NAV_ITEMS.map((item) => {
                const active = isRouteActive(item);
                const mobileClass = cn(
                  'flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150',
                  active
                    ? 'bg-primary/[0.09] text-primary dark:bg-primary/15'
                    : 'text-body hover:bg-surface-container/65 hover:text-ink'
                );

                if (item.external) {
                  return (
                    <SafeLink
                      key={item.label}
                      href={item.href}
                      external
                      onClick={() => setMobileOpen(false)}
                      className={mobileClass}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-4 w-4 opacity-65" aria-hidden="true" />
                    </SafeLink>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={mobileClass}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-primary">
                        Current
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line/60 pt-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openCommandPalette();
                }}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line/75 bg-recessed/70 px-3.5 text-xs font-medium text-body transition-[border-color,color,background-color] duration-150 hover:border-ink/15 hover:bg-surface-container/75 hover:text-ink dark:border-white/10 dark:bg-white/[0.04]"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quick Jump</span>
                <kbd className="font-mono text-[10px] text-muted">⌘K</kbd>
              </button>

              <Link
                href="/#contact"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-ink px-4 text-xs font-medium text-canvas transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
              >
                Contact
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
