'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Compass,
  FolderGit2,
  Hash,
  Home,
  Layers,
  Lock,
  Mail,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { publicApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { PortfolioBundle } from '@/lib/types';
import { safeExternalUrl } from '@/lib/url';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useLenis } from '@/components/SmoothScrollProvider';
import { EASE_APPLE, SafeLink } from '@/components/ui';

export const OPEN_COMMAND_PALETTE_EVENT = 'ds:open-command-palette';

export function openCommandPalette(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
}

const RESUME_URL = 'https://deepindersinghresume.netlify.app/';

type CommandGroup = 'Navigate' | 'Sections' | 'Projects' | 'Certifications' | 'Preferences';

interface CommandItem {
  id: string;
  group: CommandGroup;
  title: string;
  subtitle?: string;
  keywords: string;
  icon: React.ReactNode;
  kind: 'internal' | 'external' | 'action';
  href?: string;
  onSelect?: () => void;
}

const GROUP_ORDER: CommandGroup[] = [
  'Navigate',
  'Sections',
  'Projects',
  'Certifications',
  'Preferences',
];

function isSuppressedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname.startsWith('/admin') || pathname === '/login' || pathname.startsWith('/login/');
}

export default function CommandPalette() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const lenis = useLenis();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [portfolio, setPortfolio] = useState<PortfolioBundle | null>(null);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const suppressed = isSuppressedPath(pathname);

  const closePalette = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  }, []);

  // Global keyboard shortcut (⌘K / Ctrl+K) + custom trigger event
  useEffect(() => {
    if (suppressed) {
      setOpen(false);
      return;
    }

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    const handleCustomOpen = () => {
      setOpen(true);
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    };
  }, [suppressed]);

  // Close palette on route change
  useEffect(() => {
    if (open) {
      closePalette();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Lazy-fetch real DB portfolio data on first open
  useEffect(() => {
    if (!open || hasFetched || loadingPortfolio) return;

    let cancelled = false;
    setLoadingPortfolio(true);

    publicApi
      .getPortfolio()
      .then((bundle) => {
        if (!cancelled) {
          setPortfolio(bundle);
          setHasFetched(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPortfolio(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPortfolio(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, hasFetched, loadingPortfolio]);

  useEffect(() => {
    if (!open || !lenis) return;
    lenis.stop();
    return () => {
      lenis.start();
    };
  }, [open, lenis]);

  // Focus input, lock scroll, restore previous focus on close
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && typeof prev.focus === 'function') {
        requestAnimationFrame(() => prev.focus());
      }
    };
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = [
      {
        id: 'route-home',
        group: 'Navigate',
        title: 'Home Overview',
        subtitle: 'Portfolio showcase and research overview',
        keywords: 'home overview portfolio deepinder singh main',
        icon: <Home className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/',
      },
      {
        id: 'route-archive',
        group: 'Navigate',
        title: 'Engineering Archive',
        subtitle: 'All projects, validated certifications, and gallery',
        keywords: 'archive projects certifications gallery builds',
        icon: <FolderGit2 className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/archive',
      },
      {
        id: 'route-zanqir',
        group: 'Navigate',
        title: 'Zanqir Systems',
        subtitle: 'Cognitive compute venture and architecture blueprints',
        keywords: 'zanqir venture founder ceo cognitive compute beta',
        icon: <Layers className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/zanqir',
      },
      {
        id: 'route-resume',
        group: 'Navigate',
        title: 'Curriculum Vitae / Resume',
        subtitle: 'Open external resume document',
        keywords: 'resume cv pdf experience qualifications',
        icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
        kind: 'external',
        href: RESUME_URL,
      },
      {
        id: 'route-login',
        group: 'Navigate',
        title: 'Admin Studio Sign In',
        subtitle: 'Authenticated studio portal',
        keywords: 'admin login studio dashboard auth',
        icon: <Lock className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/login',
      },
    ];

    const sectionItems: CommandItem[] = [
      {
        id: 'sec-about',
        group: 'Sections',
        title: 'About & Research Identity',
        subtitle: '/#about',
        keywords: 'about research identity cgc jhanjeri bio',
        icon: <Hash className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/#about',
      },
      {
        id: 'sec-skills',
        group: 'Sections',
        title: 'Core Expertise Matrix',
        subtitle: '/#skills',
        keywords: 'skills expertise stack python pytorch nextjs data science',
        icon: <Hash className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/#skills',
      },
      {
        id: 'sec-experience',
        group: 'Sections',
        title: 'Operational Timeline',
        subtitle: '/#experience',
        keywords: 'experience timeline career roles milestones',
        icon: <Hash className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/#experience',
      },
      {
        id: 'sec-achievements',
        group: 'Sections',
        title: 'Competitive Achievements',
        subtitle: '/#achievements',
        keywords: 'achievements awards hackathons honors',
        icon: <Hash className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/#achievements',
      },
      {
        id: 'sec-projects',
        group: 'Sections',
        title: 'Featured Works',
        subtitle: '/#projects',
        keywords: 'featured projects works showcase',
        icon: <Hash className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/#projects',
      },
      {
        id: 'sec-contact',
        group: 'Sections',
        title: 'Direct Contact Studio',
        subtitle: '/#contact',
        keywords: 'contact email message collaboration inquiry',
        icon: <Mail className="h-4 w-4" aria-hidden="true" />,
        kind: 'internal',
        href: '/#contact',
      },
    ];

    const projectItems: CommandItem[] = (portfolio?.projects ?? []).map((project) => {
      const externalHref = safeExternalUrl(project.live_url) ?? safeExternalUrl(project.github_url);
      const stackSummary = project.tech_stack.slice(0, 3).join(', ');
      return {
        id: `project-${project.id}`,
        group: 'Projects',
        title: project.title,
        subtitle:
          stackSummary || (project.category ? `${project.category} build` : 'Engineering build'),
        keywords: `${project.title} ${project.description} ${project.tech_stack.join(' ')} ${project.category ?? ''}`,
        icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
        kind: externalHref ? 'external' : 'internal',
        href: externalHref ?? '/archive',
      };
    });

    const certItems: CommandItem[] = (portfolio?.certifications ?? []).map((cert) => {
      const certHref = safeExternalUrl(cert.certificate_url);
      return {
        id: `cert-${cert.id}`,
        group: 'Certifications',
        title: cert.title,
        subtitle: cert.issue_date ? `${cert.issuer} — ${cert.issue_date}` : cert.issuer,
        keywords: `${cert.title} ${cert.issuer} ${cert.issue_date} certification credential`,
        icon: <Award className="h-4 w-4" aria-hidden="true" />,
        kind: certHref ? 'external' : 'internal',
        href: certHref ?? '/archive#certifications',
      };
    });

    const prefItems: CommandItem[] = [
      {
        id: 'pref-theme',
        group: 'Preferences',
        title:
          theme === 'dark'
            ? 'Switch to Sunlit Porcelain (Light)'
            : 'Switch to Obsidian Noir (Dark)',
        subtitle: 'Toggle color appearance across the portfolio',
        keywords: 'theme dark light mode appearance porcelain obsidian switch',
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ),
        kind: 'action',
        onSelect: () => {
          toggleTheme();
        },
      },
    ];

    return [...navItems, ...sectionItems, ...projectItems, ...certItems, ...prefItems];
  }, [portfolio, theme, toggleTheme]);

  const filteredItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return allItems;
    const terms = trimmed.split(/\s+/).filter(Boolean);
    return allItems.filter((item) => {
      const haystack = `${item.title} ${item.subtitle ?? ''} ${item.keywords} ${item.group}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep active command scrolled cleanly into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-cmd-idx="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, filteredItems.length, open]);

  const groupedSections = useMemo(() => {
    const map = new Map<CommandGroup, Array<{ item: CommandItem; flatIndex: number }>>();
    filteredItems.forEach((item, flatIndex) => {
      const list = map.get(item.group) ?? [];
      list.push({ item, flatIndex });
      map.set(item.group, list);
    });
    return GROUP_ORDER.filter((group) => map.has(group)).map((group) => ({
      group,
      entries: map.get(group)!,
    }));
  }, [filteredItems]);

  const executeItem = useCallback(
    (item: CommandItem, flatIndex: number) => {
      if (item.kind === 'action') {
        item.onSelect?.();
        closePalette();
        return;
      }
      if (item.kind === 'internal' && item.href) {
        closePalette();
        router.push(item.href);
        return;
      }
      if (item.kind === 'external') {
        const anchorEl = listRef.current?.querySelector<HTMLAnchorElement>(
          `a[data-cmd-idx="${flatIndex}"]`
        );
        if (anchorEl) {
          anchorEl.click();
          closePalette();
        }
      }
    },
    [closePalette, router]
  );

  const handlePanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePalette();
      return;
    }

    if (filteredItems.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const current = filteredItems[activeIndex];
      if (current) {
        executeItem(current, activeIndex);
      }
    }
  };

  if (suppressed) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="command-palette-backdrop"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_APPLE }}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/45 dark:bg-black/70 px-4 pt-[10vh] sm:pt-[14vh] pb-6 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closePalette();
            }
          }}
        >
          <motion.div
            key="command-palette-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            data-lenis-prevent
            onKeyDown={handlePanelKeyDown}
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_APPLE }}
            className="spatial-glass-elevated relative flex w-full max-w-xl flex-col overflow-hidden rounded-3xl text-ink"
          >
            {/* Top Search Bar */}
            <div className="flex items-center gap-3 border-b border-line/80 px-4 py-3.5 sm:px-5">
              <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search routes, sections, projects, certifications..."
                aria-label="Search commands"
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-container hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={closePalette}
                className="hidden sm:inline-flex items-center rounded-md border border-line bg-recessed/80 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-muted transition-colors hover:text-ink"
              >
                ESC
              </button>
            </div>

            {/* Command List */}
            <div
              ref={listRef}
              role="listbox"
              aria-label="Available commands"
              data-lenis-prevent
              className="max-h-[58vh] overflow-y-auto px-2.5 py-2.5 sm:px-3"
            >
              {groupedSections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Compass className="mb-3 h-6 w-6 text-muted/70" aria-hidden="true" />
                  <p className="font-display text-sm font-medium text-ink">
                    No matching commands
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Try searching for a route, project stack, certification, or theme.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {groupedSections.map(({ group, entries }) => (
                    <div key={group}>
                      <div className="px-3 pb-1.5 pt-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                        {group}
                      </div>
                      <div className="space-y-0.5">
                        {entries.map(({ item, flatIndex }) => {
                          const isActive = flatIndex === activeIndex;
                          const rowClass = cn(
                            'group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-100 focus:outline-none',
                            isActive
                              ? 'bg-primary/10 text-ink shadow-[inset_0_0_0_1px_rgba(99,102,241,0.28)]'
                              : 'text-body hover:bg-surface-container/60 hover:text-ink'
                          );

                          const rowBody = (
                            <>
                              <div className="flex min-w-0 items-center gap-3">
                                <span
                                  className={cn(
                                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                                    isActive
                                      ? 'border-primary/30 bg-primary/15 text-primary'
                                      : 'border-line/80 bg-surface-raised/80 text-muted group-hover:text-ink'
                                  )}
                                >
                                  {item.icon}
                                </span>
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-medium text-ink">
                                    {item.title}
                                  </div>
                                  {item.subtitle && (
                                    <div className="truncate font-mono text-[11px] text-muted">
                                      {item.subtitle}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {item.kind === 'external' ? (
                                  <ArrowUpRight
                                    className={cn(
                                      'h-3.5 w-3.5 transition-colors',
                                      isActive ? 'text-primary' : 'text-muted'
                                    )}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <span
                                    className={cn(
                                      'font-mono text-[10px] uppercase tracking-[0.06em] transition-opacity',
                                      isActive ? 'text-primary opacity-100' : 'opacity-0'
                                    )}
                                  >
                                    ↵
                                  </span>
                                )}
                              </div>
                            </>
                          );

                          if (item.kind === 'external' && item.href) {
                            return (
                              <SafeLink
                                key={item.id}
                                href={item.href}
                                external
                                role="option"
                                aria-selected={isActive}
                                data-cmd-idx={flatIndex}
                                onMouseEnter={() => setActiveIndex(flatIndex)}
                                onClick={() => closePalette()}
                                className={rowClass}
                              >
                                {rowBody}
                              </SafeLink>
                            );
                          }

                          if (item.kind === 'internal' && item.href) {
                            return (
                              <Link
                                key={item.id}
                                href={item.href}
                                role="option"
                                aria-selected={isActive}
                                data-cmd-idx={flatIndex}
                                onMouseEnter={() => setActiveIndex(flatIndex)}
                                onClick={() => closePalette()}
                                className={rowClass}
                              >
                                {rowBody}
                              </Link>
                            );
                          }

                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              data-cmd-idx={flatIndex}
                              onMouseEnter={() => setActiveIndex(flatIndex)}
                              onClick={() => executeItem(item, flatIndex)}
                              className={rowClass}
                            >
                              {rowBody}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {loadingPortfolio && (
                <div className="mt-2 flex items-center justify-center gap-2 border-t border-line/60 py-2.5 font-mono text-[11px] text-muted">
                  <span className="h-3 w-3 animate-spin rounded-full border border-primary/40 border-t-primary" />
                  <span>Indexing live projects and credentials...</span>
                </div>
              )}
            </div>

            {/* Bottom Keyboard Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/80 bg-surface/55 px-4 py-2.5 text-[11px] text-muted sm:px-5">
              <div className="flex items-center gap-3 font-mono">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-line bg-recessed px-1 py-0.5 text-[10px] text-ink">
                    ↑↓
                  </kbd>
                  <span>Move</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-line bg-recessed px-1 py-0.5 text-[10px] text-ink">
                    ↵
                  </kbd>
                  <span>Open</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-line bg-recessed px-1 py-0.5 text-[10px] text-ink">
                    ESC
                  </kbd>
                  <span>Close</span>
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                Deepinder Singh
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
