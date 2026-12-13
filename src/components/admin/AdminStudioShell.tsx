'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  Command,
  ExternalLink,
  FolderKanban,
  GitCommitHorizontal,
  Images,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserCircle2,
  X,
} from 'lucide-react';
import { adminApi, authApi } from '@/lib/api';
import type { AdminOverviewCounts, AuthUser } from '@/lib/types';
import { ThemeToggle } from '@/components/theme';
import {
  EASE_APPLE,
  MagneticButton,
  PrismHorizon,
  SPRING_SMOOTH,
  SPRING_SNAPPY,
} from '@/components/ui';
import { AchievementsPanel } from './AchievementsPanel';
import { AdminCommandSwitcher } from './AdminCommandSwitcher';
import { isAdminTabId, type AdminTabId } from './AdminPrimitives';
import { CertificationsPanel } from './CertificationsPanel';
import { ContactsPanel } from './ContactsPanel';
import { GalleryPanel } from './GalleryPanel';
import { OverviewPanel } from './OverviewPanel';
import { ProfilePanel } from './ProfilePanel';
import { ProjectsPanel } from './ProjectsPanel';
import { TimelinePanel } from './TimelinePanel';
import { useToast } from './ToastProvider';

interface NavTabConfig {
  id: AdminTabId;
  label: string;
  shortTitle: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  countKey?: keyof AdminOverviewCounts;
  createLabel?: string;
}

const NAV_TABS: ReadonlyArray<NavTabConfig> = [
  {
    id: 'overview',
    label: 'Overview',
    shortTitle: 'Command Center',
    subtitle: 'Live database telemetry, 14-day traffic curves, and recent inquiries.',
    icon: LayoutDashboard,
    createLabel: 'New Project',
  },
  {
    id: 'contacts',
    label: 'Contacts Inbox',
    shortTitle: 'Contacts Inbox',
    subtitle: 'Review, filter, reply to, and moderate incoming portfolio and Zanqir messages.',
    icon: Inbox,
    countKey: 'contacts',
    createLabel: 'New Project',
  },
  {
    id: 'projects',
    label: 'Projects',
    shortTitle: 'Projects',
    subtitle: 'Curate Flagship, Hackathon, and Small engineering builds and featured placement.',
    icon: FolderKanban,
    countKey: 'projects',
    createLabel: 'New Project',
  },
  {
    id: 'certifications',
    label: 'Certifications',
    shortTitle: 'Certifications',
    subtitle: 'Maintain verified credentials, issuers, and proof-of-completion links.',
    icon: Award,
    countKey: 'certifications',
    createLabel: 'New Certification',
  },
  {
    id: 'achievements',
    label: 'Achievements',
    shortTitle: 'Achievements',
    subtitle: 'Publish hackathon awards, research honors, and competitive distinctions.',
    icon: Trophy,
    countKey: 'achievements',
    createLabel: 'New Achievement',
  },
  {
    id: 'timeline',
    label: 'Operational Timeline',
    shortTitle: 'Operational Timeline',
    subtitle: 'Curate and reorder leadership and engineering roles by sequence index.',
    icon: GitCommitHorizontal,
    countKey: 'timeline',
    createLabel: 'New Milestone',
  },
  {
    id: 'gallery',
    label: 'Media Gallery',
    shortTitle: 'Media Gallery',
    subtitle: 'Upload verified image assets and organize archive media categories.',
    icon: Images,
    countKey: 'gallery',
    createLabel: 'Upload Media',
  },
  {
    id: 'profile',
    label: 'Profile',
    shortTitle: 'Profile Settings',
    subtitle: 'Manage singleton public identity name and executive portrait asset.',
    icon: UserCircle2,
    createLabel: 'New Project',
  },
];

export function AdminStudioShell() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const prefersReducedMotion = useReducedMotion();

  const rawTab = searchParams.get('tab');
  const activeTab: AdminTabId = isAdminTabId(rawTab) ? rawTab : 'overview';

  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshSpinning, setRefreshSpinning] = useState(false);
  const [counts, setCounts] = useState<Partial<AdminOverviewCounts>>({});
  const [pendingCreateTab, setPendingCreateTab] = useState<AdminTabId | null>(null);

  const redirectingRef = useRef(false);

  const handleAuthExpired = useCallback(() => {
    if (redirectingRef.current) return;
    redirectingRef.current = true;
    toast.warning('Session expired', 'Please sign in again to continue.');
    router.replace('/login');
  }, [router, toast]);

  // Verify live session via Rust API on mount (with single refresh attempt if 401)
  useEffect(() => {
    let active = true;
    async function verifySession() {
      try {
        const session = await authApi.getSession();
        if (session.authenticated && session.user) {
          if (!active) return;
          setUser(session.user);
          setAuthChecked(true);
          return;
        }

        // If access token expired (not a 403 allowlist denial), attempt a single refresh
        if (session.error?.code !== 'FORBIDDEN') {
          try {
            const refreshed = await authApi.refresh();
            if (active && refreshed.authenticated && refreshed.user) {
              setUser(refreshed.user);
              setAuthChecked(true);
              return;
            }
          } catch {
            // Fall through to login redirect
          }
        }

        if (active && !redirectingRef.current) {
          redirectingRef.current = true;
          router.replace('/login');
        }
      } catch {
        if (active && !redirectingRef.current) {
          redirectingRef.current = true;
          router.replace('/login');
        }
      }
    }

    void verifySession();
    return () => {
      active = false;
    };
  }, [router]);

  // Prime sidebar counts when landing directly on a non-overview tab
  useEffect(() => {
    if (!authChecked || activeTab === 'overview') return;
    let active = true;
    adminApi
      .getOverview()
      .then((res) => {
        if (active) setCounts(res.counts);
      })
      .catch(() => {
        // Active panel handles its own errors/auth expiry
      });
    return () => {
      active = false;
    };
  }, [authChecked, activeTab, refreshKey]);

  // Global ⌘K / Ctrl+K shortcut for Admin Command Switcher
  useEffect(() => {
    if (!authChecked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileMenuOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authChecked]);

  // Close mobile sidebar drawer on Escape & lock background scroll
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const navigateTab = useCallback(
    (nextTab: AdminTabId) => {
      setMobileMenuOpen(false);
      if (nextTab === activeTab && rawTab === nextTab) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', nextTab);
      router.push(`/admin?${params.toString()}`, { scroll: false });
    },
    [activeTab, rawTab, router, searchParams]
  );

  const clearPendingCreate = useCallback(() => {
    setPendingCreateTab(null);
  }, []);

  const triggerCreateOnTab = useCallback(
    (targetTab: AdminTabId) => {
      setPendingCreateTab(targetTab);
      if (targetTab !== activeTab) {
        navigateTab(targetTab);
      }
    },
    [activeTab, navigateTab]
  );

  const handleQuickNew = () => {
    const crudTabs: ReadonlyArray<AdminTabId> = [
      'projects',
      'certifications',
      'achievements',
      'timeline',
      'gallery',
    ];
    const targetTab: AdminTabId = crudTabs.includes(activeTab) ? activeTab : 'projects';
    triggerCreateOnTab(targetTab);
  };

  const handleRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
    setRefreshSpinning(true);
    window.setTimeout(() => setRefreshSpinning(false), 550);
  }, []);

  const handleLogout = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authApi.logout();
    } catch {
      // Proceed to /login even if session was already revoked server-side
    } finally {
      redirectingRef.current = true;
      router.replace('/login');
      router.refresh();
    }
  }, [router, signingOut]);

  const handleOverviewCountsLoaded = useCallback((nextCounts: AdminOverviewCounts) => {
    setCounts(nextCounts);
  }, []);

  const updateSingleCount = useCallback(
    (key: keyof AdminOverviewCounts) => (count: number) => {
      setCounts((prev) => (prev[key] === count ? prev : { ...prev, [key]: count }));
    },
    []
  );

  if (!authChecked) {
    return (
      <div
        className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center px-4 relative overflow-hidden"
        aria-busy="true"
        aria-label="Verifying Admin Studio session"
      >
        <PrismHorizon intensity="subtle" position="top" calm />
        <div className="relative z-10 spatial-glass-elevated rounded-3xl px-8 py-7 flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl border border-line bg-surface-raised/90 specular-rim shadow-card font-display font-bold text-base tracking-[-0.04em] text-ink flex items-center justify-center">
            DS
          </div>
          <div className="flex items-center gap-2.5 text-body">
            <Loader2
              className="w-4 h-4 text-primary dark:text-secondary animate-spin"
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.1em]">
              Verifying HttpOnly Session…
            </span>
          </div>
        </div>
      </div>
    );
  }

  const currentTabConfig = NAV_TABS.find((t) => t.id === activeTab) ?? NAV_TABS[0];

  const renderNavItems = (collapsed: boolean, scope: 'desktop' | 'mobile') => (
    <nav aria-label="Admin sections" className="space-y-1">
      {NAV_TABS.map((item) => {
        const Icon = item.icon;
        const isActive = item.id === activeTab;
        const badgeCount = item.countKey !== undefined ? counts[item.countKey] : undefined;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigateTab(item.id)}
            aria-current={isActive ? 'page' : undefined}
            title={collapsed ? item.label : undefined}
            className={`relative w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2.5 rounded-xl text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 ${
              isActive ? 'text-ink' : 'text-body hover:text-ink hover:bg-surface-container/55'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`admin-nav-active-${scope}`}
                transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SNAPPY}
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-xl bg-surface-raised dark:bg-white/[0.08] border border-line/90 dark:border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_1px_3px_rgba(10,11,15,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_4px_14px_rgba(0,0,0,0.45)]"
              />
            )}

            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                  isActive ? 'text-primary dark:text-secondary' : 'text-muted'
                }`}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </span>

            {!collapsed && typeof badgeCount === 'number' && (
              <span
                className={`ml-2 px-1.5 py-0.5 rounded-md font-mono text-[10px] tabular-nums transition-colors ${
                  isActive
                    ? 'bg-primary/12 text-primary dark:text-secondary font-semibold'
                    : 'bg-recessed/80 text-muted'
                }`}
              >
                {badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const renderSidebarFooter = (collapsed: boolean) => (
    <div className="pt-4 border-t border-line/75 space-y-2">
      {!collapsed && user?.email && (
        <div className="px-3 py-2.5 rounded-2xl border border-line/80 bg-recessed/65">
          <div className="flex items-center gap-2">
            <span
              className="w-1.5 h-1.5 rounded-full bg-success shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-success">
              HttpOnly Active
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-ink truncate" title={user.email}>
            {user.email}
          </p>
        </div>
      )}

      <Link
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        title={collapsed ? 'Open live portfolio' : undefined}
        className={`w-full flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-3'
        } py-2 rounded-xl border border-line bg-surface-raised/70 specular-rim text-xs font-medium text-body hover:text-ink hover:border-ink/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70`}
      >
        {!collapsed && <span>View Live Portfolio</span>}
        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-muted" aria-hidden="true" />
      </Link>

      <button
        type="button"
        disabled={signingOut}
        onClick={() => void handleLogout()}
        title={collapsed ? 'Sign out' : undefined}
        aria-label="Sign out"
        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-line bg-recessed/60 text-xs font-medium text-body hover:bg-danger/10 hover:text-danger hover:border-danger/35 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60"
      >
        {signingOut ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        {!collapsed && <span>{signingOut ? 'Signing Out…' : 'Sign Out'}</span>}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink flex relative">
      {/* Subtle Ambient Prism Horizon behind Admin Workspace */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <PrismHorizon intensity="subtle" position="top" calm />
      </div>

      {/* Desktop Collapsible VisionOS Translucent Spatial Glass Sidebar */}
      <aside
        aria-label="Admin Studio sidebar"
        className={`hidden lg:flex flex-col justify-between sticky top-0 h-screen z-20 bg-surface/75 dark:bg-surface/65 backdrop-blur-2xl border-r border-line/80 shrink-0 transition-[width] duration-200 ease-out p-3.5 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        <div className="space-y-6 overflow-y-auto no-scrollbar">
          {/* Brand Header */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-1.5'
            } py-1.5`}
          >
            <div className="relative w-9 h-9 rounded-xl border border-line bg-surface-raised/90 dark:bg-surface-container/90 specular-rim shadow-card flex items-center justify-center shrink-0">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-gradient-to-b from-primary/15 via-transparent to-secondary/10"
              />
              <span className="relative font-display font-bold text-sm tracking-[-0.04em] text-ink">
                DS
              </span>
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-display font-semibold text-sm tracking-[-0.02em] text-ink truncate">
                  DS Studio
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted truncate">
                  Portfolio · Zanqir CMS
                </p>
              </div>
            )}
          </div>

          {renderNavItems(sidebarCollapsed, 'desktop')}
        </div>

        {renderSidebarFooter(sidebarCollapsed)}
      </aside>

      {/* Mobile / Tablet Animated Frosted-Glass Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_APPLE }}
            className="fixed inset-0 z-[75] lg:hidden flex bg-black/50 dark:bg-black/75 backdrop-blur-md"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation menu"
              initial={prefersReducedMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '-100%' }}
              transition={prefersReducedMotion ? { duration: 0.01 } : SPRING_SMOOTH}
              className="w-72 max-w-[85vw] h-full spatial-glass-elevated border-y-0 border-l-0 rounded-r-3xl p-4 flex flex-col justify-between"
            >
              <div className="space-y-5 overflow-y-auto no-scrollbar">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl border border-line bg-surface-raised/90 specular-rim shadow-card font-display font-bold text-sm tracking-[-0.04em] text-ink flex items-center justify-center shrink-0">
                      DS
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-sm tracking-[-0.02em] text-ink truncate">
                        DS Studio
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted truncate">
                        Portfolio · Zanqir CMS
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface-raised/70 text-body hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {renderNavItems(false, 'mobile')}
              </div>

              {renderSidebarFooter(false)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Workspace */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Sticky VisionOS Spatial Glass Command Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-canvas/75 dark:bg-canvas/70 backdrop-blur-2xl border-b border-line/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised/80 specular-rim text-body hover:text-ink hover:border-ink/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-raised/80 specular-rim text-body hover:text-ink hover:border-ink/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <h1 className="font-display text-base sm:text-lg font-semibold tracking-[-0.025em] text-ink truncate">
              {currentTabConfig.shortTitle}
            </h1>

            {/* Subtle Hairline Security Status Chip */}
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-line bg-recessed/75 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.07em] text-body shrink-0">
              <ShieldCheck
                className="w-3 h-3 text-primary dark:text-secondary"
                aria-hidden="true"
              />
              <span>HttpOnly · CSRF</span>
            </span>
          </div>

          {/* Trailing Controls: ⌘K Switcher, ThemeToggle, Refresh, + New Magnetic CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open Admin Command Switcher"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-recessed/75 px-3 text-xs font-medium text-body hover:text-ink hover:border-ink/20 hover:bg-surface-raised/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              <Command className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
              <span className="hidden md:inline text-muted">Jump or run…</span>
              <kbd className="inline-flex items-center rounded-md border border-line bg-surface-raised/80 px-1.5 py-0.5 font-mono text-[10px] text-body">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh active view"
              title="Refresh data"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface-raised/80 specular-rim text-body hover:text-ink hover:border-ink/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 transition-transform duration-500 ${
                  refreshSpinning ? 'rotate-180 text-primary dark:text-secondary' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <div className="hidden sm:inline-flex">
              <ThemeToggle variant="pill" />
            </div>
            <div className="sm:hidden inline-flex">
              <ThemeToggle variant="icon" />
            </div>

            <MagneticButton
              type="button"
              variant="primary"
              size="sm"
              strength={0.16}
              onClick={handleQuickNew}
              leftIcon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
              className="h-9 px-3.5 rounded-full"
            >
              <span className="hidden sm:inline">{currentTabConfig.createLabel ?? 'New'}</span>
            </MagneticButton>
          </div>
        </header>

        {/* Sub-header Context Strip */}
        <div className="px-4 sm:px-6 lg:px-8 pt-6 max-w-[1600px] w-full mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-line/70">
            <p className="text-xs sm:text-sm text-body leading-relaxed">
              {currentTabConfig.subtitle}
            </p>
            {user?.email && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface-raised/60 px-2.5 py-1 font-mono text-[10px] text-body">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span className="truncate max-w-[200px]">{user.email}</span>
              </span>
            )}
          </div>
        </div>

        {/* Active Domain Panel */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewPanel
              refreshKey={refreshKey}
              onAuthExpired={handleAuthExpired}
              onNavigateTab={navigateTab}
              onCountsLoaded={handleOverviewCountsLoaded}
            />
          )}
          {activeTab === 'contacts' && (
            <ContactsPanel
              refreshKey={refreshKey}
              onAuthExpired={handleAuthExpired}
              onCountChange={updateSingleCount('contacts')}
            />
          )}
          {activeTab === 'projects' && (
            <ProjectsPanel
              refreshKey={refreshKey}
              openCreateSignal={pendingCreateTab === 'projects'}
              onCreateSignalConsumed={clearPendingCreate}
              onAuthExpired={handleAuthExpired}
              onCountChange={updateSingleCount('projects')}
            />
          )}
          {activeTab === 'certifications' && (
            <CertificationsPanel
              refreshKey={refreshKey}
              openCreateSignal={pendingCreateTab === 'certifications'}
              onCreateSignalConsumed={clearPendingCreate}
              onAuthExpired={handleAuthExpired}
              onCountChange={updateSingleCount('certifications')}
            />
          )}
          {activeTab === 'achievements' && (
            <AchievementsPanel
              refreshKey={refreshKey}
              openCreateSignal={pendingCreateTab === 'achievements'}
              onCreateSignalConsumed={clearPendingCreate}
              onAuthExpired={handleAuthExpired}
              onCountChange={updateSingleCount('achievements')}
            />
          )}
          {activeTab === 'timeline' && (
            <TimelinePanel
              refreshKey={refreshKey}
              openCreateSignal={pendingCreateTab === 'timeline'}
              onCreateSignalConsumed={clearPendingCreate}
              onAuthExpired={handleAuthExpired}
              onCountChange={updateSingleCount('timeline')}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryPanel
              refreshKey={refreshKey}
              openCreateSignal={pendingCreateTab === 'gallery'}
              onCreateSignalConsumed={clearPendingCreate}
              onAuthExpired={handleAuthExpired}
              onCountChange={updateSingleCount('gallery')}
            />
          )}
          {activeTab === 'profile' && (
            <ProfilePanel refreshKey={refreshKey} onAuthExpired={handleAuthExpired} />
          )}
        </main>
      </div>

      {/* Raycast-Grade ⌘K Admin Command Switcher */}
      <AdminCommandSwitcher
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        activeTab={activeTab}
        counts={counts}
        onNavigateTab={navigateTab}
        onTriggerCreate={triggerCreateOnTab}
        onRefresh={handleRefresh}
        onLogout={() => void handleLogout()}
      />
    </div>
  );
}
