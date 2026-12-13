'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  CornerDownLeft,
  ExternalLink,
  FolderKanban,
  GitCommitHorizontal,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Trophy,
  UserCircle2,
  X,
} from 'lucide-react';
import type { AdminOverviewCounts } from '@/lib/types';
import { useTheme } from '@/components/theme';
import { EASE_APPLE, SPRING_SNAPPY } from '@/components/ui';
import type { AdminTabId } from './AdminPrimitives';

export interface AdminCommandSwitcherProps {
  open: boolean;
  onClose: () => void;
  activeTab: AdminTabId;
  counts: Partial<AdminOverviewCounts>;
  onNavigateTab: (tab: AdminTabId) => void;
  onTriggerCreate: (tab: AdminTabId) => void;
  onRefresh: () => void;
  onLogout: () => void;
}

interface CommandAction {
  id: string;
  group: 'Navigate' | 'Create & Publish' | 'Studio & Session';
  label: string;
  description: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  active?: boolean;
  danger?: boolean;
  run: () => void;
}

const GROUPS: ReadonlyArray<CommandAction['group']> = [
  'Navigate',
  'Create & Publish',
  'Studio & Session',
];

export function AdminCommandSwitcher({
  open,
  onClose,
  activeTab,
  counts,
  onNavigateTab,
  onTriggerCreate,
  onRefresh,
  onLogout,
}: AdminCommandSwitcherProps) {
  const prefersReducedMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const isDark = theme === 'dark';
    const formatCount = (key: keyof AdminOverviewCounts) =>
      typeof counts[key] === 'number' ? String(counts[key]) : undefined;

    return [
      // Navigate (all 8 tabs)
      {
        id: 'nav-overview',
        group: 'Navigate',
        label: 'Overview',
        description: 'Live KPIs, 14-day traffic analytics, and recent contacts',
        keywords: 'dashboard analytics telemetry kpi home overview',
        icon: LayoutDashboard,
        active: activeTab === 'overview',
        run: () => onNavigateTab('overview'),
      },
      {
        id: 'nav-contacts',
        group: 'Navigate',
        label: 'Contacts Inbox',
        description: 'Portfolio inquiries and Zanqir private beta requests',
        keywords: 'inbox messages emails zanqir beta contacts',
        icon: Inbox,
        badge: formatCount('contacts'),
        active: activeTab === 'contacts',
        run: () => onNavigateTab('contacts'),
      },
      {
        id: 'nav-projects',
        group: 'Navigate',
        label: 'Projects',
        description: 'Flagship, Hackathon, and Small engineering builds',
        keywords: 'projects flagship hackathon builds featured archive',
        icon: FolderKanban,
        badge: formatCount('projects'),
        active: activeTab === 'projects',
        run: () => onNavigateTab('projects'),
      },
      {
        id: 'nav-certifications',
        group: 'Navigate',
        label: 'Certifications',
        description: 'Verified credentials, issuers, and verification links',
        keywords: 'certifications credentials diplomas certificates',
        icon: Award,
        badge: formatCount('certifications'),
        active: activeTab === 'certifications',
        run: () => onNavigateTab('certifications'),
      },
      {
        id: 'nav-achievements',
        group: 'Navigate',
        label: 'Achievements',
        description: 'Hackathon awards, honors, and competitive distinctions',
        keywords: 'achievements awards trophies honors wins',
        icon: Trophy,
        badge: formatCount('achievements'),
        active: activeTab === 'achievements',
        run: () => onNavigateTab('achievements'),
      },
      {
        id: 'nav-timeline',
        group: 'Navigate',
        label: 'Operational Timeline',
        description: 'Sequence-ordered leadership and engineering milestones',
        keywords: 'timeline experience career roles order sequence',
        icon: GitCommitHorizontal,
        badge: formatCount('timeline'),
        active: activeTab === 'timeline',
        run: () => onNavigateTab('timeline'),
      },
      {
        id: 'nav-gallery',
        group: 'Navigate',
        label: 'Media Gallery',
        description: 'Curated visual artifacts and verified bucket assets',
        keywords: 'gallery media photos images uploads assets',
        icon: Images,
        badge: formatCount('gallery'),
        active: activeTab === 'gallery',
        run: () => onNavigateTab('gallery'),
      },
      {
        id: 'nav-profile',
        group: 'Navigate',
        label: 'Profile',
        description: 'Public display identity and executive portrait asset',
        keywords: 'profile avatar portrait identity settings',
        icon: UserCircle2,
        active: activeTab === 'profile',
        run: () => onNavigateTab('profile'),
      },

      // Create & Publish
      {
        id: 'create-project',
        group: 'Create & Publish',
        label: 'New Project',
        description: 'Open project drawer to publish a new build',
        keywords: 'add create new project build flagship',
        icon: Plus,
        badge: 'Create',
        run: () => onTriggerCreate('projects'),
      },
      {
        id: 'create-certification',
        group: 'Create & Publish',
        label: 'New Certification',
        description: 'Add a verified credential and certificate preview',
        keywords: 'add create new certification credential',
        icon: Plus,
        badge: 'Create',
        run: () => onTriggerCreate('certifications'),
      },
      {
        id: 'create-achievement',
        group: 'Create & Publish',
        label: 'New Achievement',
        description: 'Record a hackathon win or distinction',
        keywords: 'add create new achievement award honor',
        icon: Plus,
        badge: 'Create',
        run: () => onTriggerCreate('achievements'),
      },
      {
        id: 'create-timeline',
        group: 'Create & Publish',
        label: 'New Timeline Milestone',
        description: 'Insert a leadership or engineering milestone',
        keywords: 'add create new timeline milestone role experience',
        icon: Plus,
        badge: 'Create',
        run: () => onTriggerCreate('timeline'),
      },
      {
        id: 'create-gallery',
        group: 'Create & Publish',
        label: 'Upload Media Artifact',
        description: 'Upload a verified image to the media gallery',
        keywords: 'add upload new gallery image media photo',
        icon: Plus,
        badge: 'Upload',
        run: () => onTriggerCreate('gallery'),
      },

      // Studio & Session
      {
        id: 'action-refresh',
        group: 'Studio & Session',
        label: 'Refresh Active Data',
        description: 'Re-fetch live records from the Rust API',
        keywords: 'refresh reload sync fetch api data',
        icon: RefreshCw,
        run: onRefresh,
      },
      {
        id: 'action-theme',
        group: 'Studio & Session',
        label: isDark ? 'Switch to Sunlit Porcelain Light' : 'Switch to Obsidian Dark',
        description: isDark
          ? 'Toggle Studio appearance to Light mode'
          : 'Toggle Studio appearance to Dark mode',
        keywords: 'theme light dark appearance mode color toggle',
        icon: isDark ? Sun : Moon,
        badge: isDark ? 'Light' : 'Dark',
        run: toggleTheme,
      },
      {
        id: 'action-portfolio',
        group: 'Studio & Session',
        label: 'Open Live Portfolio',
        description: 'Launch the public portfolio site in a new tab',
        keywords: 'live site public portfolio preview open home',
        icon: ExternalLink,
        run: () => {
          window.open('/', '_blank', 'noopener,noreferrer');
        },
      },
      {
        id: 'action-logout',
        group: 'Studio & Session',
        label: 'Sign Out',
        description: 'Revoke HttpOnly admin session and return to Vault login',
        keywords: 'logout sign out exit lock session',
        icon: LogOut,
        danger: true,
        run: onLogout,
      },
    ];
  }, [activeTab, counts, onLogout, onNavigateTab, onRefresh, onTriggerCreate, theme, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    setQuery('');
    setSelectedIndex(0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && typeof prev.focus === 'function') {
        requestAnimationFrame(() => prev.focus());
      }
    };
  }, [open]);

  // Keep active keyboard selection scrolled into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-cmd-index="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, open]);

  const executeItem = (item: CommandAction) => {
    onClose();
    item.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (filtered.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[selectedIndex];
      if (target) executeItem(target);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16, ease: EASE_APPLE }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[88] flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-4 bg-black/50 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Admin Studio Command Switcher"
            onKeyDown={handleKeyDown}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: -6 }}
            transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SNAPPY}
            className="w-full max-w-xl rounded-3xl spatial-glass-elevated overflow-hidden text-ink"
          >
            {/* Specular Prism Top Edge */}
            <div
              aria-hidden="true"
              className="h-px w-full bg-gradient-to-r from-transparent via-primary/60 dark:via-secondary/65 to-transparent"
            />

            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-line/80">
              <Search className="w-4 h-4 text-primary dark:text-secondary shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to tab, create record, toggle theme, or sign out…"
                aria-label="Search Admin Studio commands"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear command search"
                  className="p-1 rounded-lg text-muted hover:text-ink hover:bg-surface-container/70 transition-colors"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex items-center rounded-md border border-line bg-recessed/80 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                ESC
              </kbd>
            </div>

            {/* Command List */}
            <div
              ref={listRef}
              role="listbox"
              aria-label="Available commands"
              className="max-h-[380px] overflow-y-auto p-2 space-y-3"
            >
              {filtered.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-ink">No matching commands</p>
                  <p className="text-xs text-muted mt-1">
                    Try searching for Projects, Inbox, New, Theme, or Sign Out.
                  </p>
                </div>
              ) : (
                GROUPS.map((group) => {
                  const groupItems = filtered.filter((item) => item.group === group);
                  if (groupItems.length === 0) return null;

                  return (
                    <div key={group} className="space-y-0.5">
                      <p className="px-3 pt-1 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
                        {group}
                      </p>
                      {groupItems.map((item) => {
                        const globalIdx = filtered.indexOf(item);
                        const isSelected = globalIdx === selectedIndex;
                        const Icon = item.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            data-cmd-index={globalIdx}
                            onMouseEnter={() => setSelectedIndex(globalIdx)}
                            onClick={() => executeItem(item)}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors duration-100 ${
                              isSelected
                                ? item.danger
                                  ? 'bg-danger/12 text-danger'
                                  : 'bg-surface-container/85 dark:bg-white/[0.08] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                                : item.danger
                                  ? 'text-danger/85 hover:bg-danger/10'
                                  : 'text-body hover:text-ink'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? item.danger
                                      ? 'border-danger/35 bg-danger/15 text-danger'
                                      : 'border-primary/35 bg-primary/12 text-primary dark:text-secondary'
                                    : 'border-line bg-surface-raised/70 text-muted'
                                }`}
                              >
                                <Icon className="w-4 h-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium truncate">
                                    {item.label}
                                  </span>
                                  {item.active && (
                                    <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-primary dark:text-secondary">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-muted truncate mt-0.5">
                                  {item.description}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {item.badge && (
                                <span className="font-mono text-[11px] tabular-nums text-muted px-2 py-0.5 rounded-md border border-line bg-recessed/70">
                                  {item.badge}
                                </span>
                              )}
                              {isSelected && (
                                <CornerDownLeft
                                  className="w-3.5 h-3.5 text-muted"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Keyboard Legend */}
            <div className="px-4 sm:px-5 py-2.5 border-t border-line/75 bg-recessed/50 flex items-center justify-between text-[11px] font-mono text-muted">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-line bg-surface-raised/80 px-1 py-0.5 text-[10px]">
                    ↑↓
                  </kbd>
                  <span>Navigate</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-line bg-surface-raised/80 px-1 py-0.5 text-[10px]">
                    ↵
                  </kbd>
                  <span>Run</span>
                </span>
              </div>
              <span className="text-[10px] uppercase tracking-[0.08em]">DS Studio Command</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
