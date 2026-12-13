'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Eye,
  FolderKanban,
  GitCommitHorizontal,
  Images,
  Inbox,
  Mail,
  MousePointerClick,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi } from '@/lib/api';
import type { AdminOverview, Project } from '@/lib/types';
import { EmptyState, SpotlightCard, type SpotlightCardAccent } from '@/components/ui';
import { AdminOverviewSkeleton } from './AdminSkeleton';
import {
  AdminErrorBanner,
  AdminSegmentedControl,
  buildSafeMailtoHref,
  handleAdminApiError,
  normalizeProjectCategory,
  ROW_ACTION_BTN_CLASS,
  type AdminTabId,
} from './AdminPrimitives';
import { useToast } from './ToastProvider';
import { formatDateTime } from './validation';

export interface OverviewPanelProps {
  refreshKey: number;
  onAuthExpired: () => void;
  onNavigateTab: (tab: AdminTabId) => void;
  onCountsLoaded?: (counts: AdminOverview['counts']) => void;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: {
    date?: string;
    shortDate?: string;
    page_path?: string;
    label?: string;
    views?: number;
    count?: number;
  };
}

function TrafficTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const dateLabel = item.payload?.date ?? item.payload?.shortDate ?? '';
  const value = typeof item.value === 'number' ? item.value : 0;

  return (
    <div
      style={{
        backgroundColor: 'var(--chart-tooltip-bg)',
        borderColor: 'var(--chart-tooltip-border)',
        boxShadow: 'var(--specular-rim), var(--shadow-spatial)',
      }}
      className="rounded-xl border px-3.5 py-2.5 text-xs text-ink backdrop-blur-xl"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">{dateLabel}</p>
      <p className="font-mono text-sm font-semibold mt-1 tabular-nums text-primary dark:text-secondary">
        {value.toLocaleString()}{' '}
        <span className="font-sans text-xs font-normal text-body">
          {value === 1 ? 'view' : 'views'}
        </span>
      </p>
    </div>
  );
}

function BreakdownTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  unit: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const label = item.payload?.page_path ?? item.payload?.label ?? '';
  const value = typeof item.value === 'number' ? item.value : 0;

  return (
    <div
      style={{
        backgroundColor: 'var(--chart-tooltip-bg)',
        borderColor: 'var(--chart-tooltip-border)',
        boxShadow: 'var(--specular-rim), var(--shadow-spatial)',
      }}
      className="rounded-xl border px-3.5 py-2.5 text-xs text-ink backdrop-blur-xl"
    >
      <p className="font-mono text-[11px] text-body break-all">{label}</p>
      <p className="font-mono text-sm font-semibold mt-1 tabular-nums text-ink">
        {value.toLocaleString()}{' '}
        <span className="font-sans text-xs font-normal text-body">
          {value === 1 ? unit : `${unit}s`}
        </span>
      </p>
    </div>
  );
}

function formatAxisDate(isoDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [, m, d] = isoDate.split('-').map(Number);
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return `${months[(m - 1) % 12] ?? m} ${d}`;
  }
  return isoDate;
}

export function OverviewPanel({
  refreshKey,
  onAuthExpired,
  onNavigateTab,
  onCountsLoaded,
}: OverviewPanelProps) {
  const toast = useToast();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [barMode, setBarMode] = useState<'pages' | 'categories'>('pages');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, projectsRes] = await Promise.allSettled([
        adminApi.getOverview(),
        adminApi.listProjects(),
      ]);

      if (overviewRes.status === 'rejected') {
        throw overviewRes.reason;
      }

      setOverview(overviewRes.value);
      onCountsLoaded?.(overviewRes.value.counts);

      if (projectsRes.status === 'fulfilled') {
        setProjects(projectsRes.value);
      } else {
        setProjects([]);
      }
    } catch (err) {
      const msg = handleAdminApiError(err, {
        toast,
        onAuthExpired,
        title: 'Failed to load analytics overview',
        fallbackMessage: 'Unable to fetch dashboard analytics from the server.',
      });
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired, onCountsLoaded, toast]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const dailySeries = useMemo(() => {
    if (!overview) return [];
    return overview.daily_page_views.map((pt) => ({
      ...pt,
      shortDate: formatAxisDate(pt.date),
    }));
  }, [overview]);

  const total14DayViews = useMemo(
    () => dailySeries.reduce((acc, pt) => acc + (Number.isFinite(pt.views) ? pt.views : 0), 0),
    [dailySeries]
  );

  const topPagesData = useMemo(() => {
    if (!overview) return [];
    return overview.top_pages.slice(0, 6).map((item) => ({
      page_path: item.page_path,
      shortPath:
        item.page_path.length > 18 ? `${item.page_path.slice(0, 17)}…` : item.page_path,
      views: item.views,
    }));
  }, [overview]);

  const categoryBreakdown = useMemo(() => {
    const counts = { flagship: 0, hackathon: 0, small: 0 };
    for (const p of projects) {
      const cat = normalizeProjectCategory(p.category);
      counts[cat] += 1;
    }
    return [
      { label: 'Flagship', count: counts.flagship, fill: 'var(--chart-primary)' },
      { label: 'Hackathon', count: counts.hackathon, fill: 'var(--chart-secondary)' },
      { label: 'Small', count: counts.small, fill: 'var(--status-success)' },
    ];
  }, [projects]);

  if (loading && !overview) {
    return <AdminOverviewSkeleton />;
  }

  if (error && !overview) {
    return <AdminErrorBanner message={error} onRetry={() => void load()} />;
  }

  if (!overview) return null;

  const { counts, recent_contacts } = overview;

  const kpiCards: Array<{
    label: string;
    value: number;
    icon: React.ComponentType<{ className?: string }>;
    accent: SpotlightCardAccent;
    tab?: AdminTabId;
  }> = [
    {
      label: 'Page Views',
      value: counts.page_views,
      icon: Eye,
      accent: 'indigo',
    },
    {
      label: 'Project Views',
      value: counts.project_views,
      icon: MousePointerClick,
      accent: 'ice',
    },
    {
      label: 'Contacts',
      value: counts.contacts,
      icon: Inbox,
      accent: 'indigo',
      tab: 'contacts',
    },
    {
      label: 'Projects',
      value: counts.projects,
      icon: FolderKanban,
      accent: 'ice',
      tab: 'projects',
    },
    {
      label: 'Certifications',
      value: counts.certifications,
      icon: Award,
      accent: 'chrome',
      tab: 'certifications',
    },
    {
      label: 'Achievements',
      value: counts.achievements,
      icon: Trophy,
      accent: 'chrome',
      tab: 'achievements',
    },
    {
      label: 'Timeline',
      value: counts.timeline,
      icon: GitCommitHorizontal,
      accent: 'indigo',
      tab: 'timeline',
    },
    {
      label: 'Media Gallery',
      value: counts.gallery,
      icon: Images,
      accent: 'ice',
      tab: 'gallery',
    },
  ];

  const hasAnyProjects = projects.length > 0;

  return (
    <div className="space-y-6">
      {error && <AdminErrorBanner message={error} onRetry={() => void load()} />}

      {/* Spotlight KPI Metric Grid — Clean Linear × Stripe Hierarchy */}
      <section aria-label="Key portfolio metrics">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            const inner = (
              <div className="flex flex-col justify-between h-full gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-muted group-hover:text-body transition-colors">
                    {card.label}
                  </span>
                  <Icon
                    className="w-4 h-4 text-muted group-hover:text-primary dark:group-hover:text-secondary transition-colors shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex items-end justify-between gap-2">
                  <p className="font-mono text-2xl sm:text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-ink leading-none">
                    {card.value.toLocaleString()}
                  </p>
                  {card.tab && (
                    <ArrowUpRight
                      className="w-3.5 h-3.5 text-muted/60 group-hover:text-primary dark:group-hover:text-secondary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[transform,color] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
            );

            if (card.tab) {
              const targetTab = card.tab;
              return (
                <SpotlightCard
                  key={card.label}
                  variant="glass"
                  accent={card.accent}
                  padding="none"
                  spotlightSize={280}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateTab(targetTab)}
                    className="group w-full h-full text-left p-4 sm:p-5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    {inner}
                  </button>
                </SpotlightCard>
              );
            }

            return (
              <SpotlightCard
                key={card.label}
                variant="glass"
                accent={card.accent}
                padding="sm"
                spotlightSize={280}
                className="group"
              >
                {inner}
              </SpotlightCard>
            );
          })}
        </div>
      </section>

      {/* Stripe × Linear Recharts Analytics Row */}
      <section
        aria-label="Traffic and distribution analytics"
        className="grid grid-cols-1 xl:grid-cols-3 gap-6"
      >
        {/* 14-Day Traffic Area Chart */}
        <SpotlightCard
          variant="glass"
          accent="indigo"
          padding="md"
          spotlightSize={520}
          className="xl:col-span-2 flex flex-col"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold tracking-[-0.02em] text-ink flex items-center gap-2">
                <TrendingUp
                  className="w-4 h-4 text-primary dark:text-secondary"
                  aria-hidden="true"
                />
                <span>14-Day Page Traffic</span>
              </h2>
              <p className="text-xs text-body mt-0.5">
                Daily verified page views across public portfolio routes (UTC)
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-recessed/80 px-3 py-1 font-mono text-[11px] font-medium text-ink tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-primary dark:bg-secondary" aria-hidden="true" />
              <span>{total14DayViews.toLocaleString()} views · 14d</span>
            </span>
          </div>

          {total14DayViews === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                compact
                icon={<TrendingUp className="w-5 h-5" aria-hidden="true" />}
                title="No traffic recorded in last 14 days"
                description="Real visitor telemetry populates automatically as public portfolio routes receive page views."
              />
            </div>
          ) : (
            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="adminDailyTrafficGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="4%" stopColor="var(--chart-primary)" stopOpacity={0.32} />
                      <stop offset="55%" stopColor="var(--chart-secondary)" stopOpacity={0.09} />
                      <stop offset="96%" stopColor="var(--chart-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="var(--chart-grid)"
                    strokeDasharray="3 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="shortDate"
                    tick={{
                      fill: 'var(--chart-axis)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{
                      fill: 'var(--chart-axis)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                    tickLine={false}
                    axisLine={false}
                    width={42}
                  />
                  <Tooltip
                    content={<TrafficTooltip />}
                    cursor={{
                      stroke: 'var(--chart-primary)',
                      strokeDasharray: '4 4',
                      strokeOpacity: 0.45,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="var(--chart-primary)"
                    strokeWidth={2.25}
                    fillOpacity={1}
                    fill="url(#adminDailyTrafficGradient)"
                    activeDot={{
                      r: 5,
                      fill: 'var(--chart-primary)',
                      stroke: 'var(--surface-lowest)',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SpotlightCard>

        {/* Top Pages / Project Categories Bar Chart */}
        <SpotlightCard
          variant="glass"
          accent="ice"
          padding="md"
          spotlightSize={420}
          className="flex flex-col"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold tracking-[-0.02em] text-ink flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span>{barMode === 'pages' ? 'Top Pages' : 'Project Tiers'}</span>
              </h2>
              <p className="text-xs text-body mt-0.5">
                {barMode === 'pages'
                  ? 'Most visited routes (14d)'
                  : 'Distribution across build tiers'}
              </p>
            </div>

            <AdminSegmentedControl
              size="sm"
              ariaLabel="Breakdown chart mode"
              value={barMode}
              onChange={setBarMode}
              options={[
                { id: 'pages', label: 'Pages' },
                { id: 'categories', label: 'Projects' },
              ]}
            />
          </div>

          {barMode === 'pages' ? (
            topPagesData.length === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  compact
                  icon={<BarChart3 className="w-5 h-5" aria-hidden="true" />}
                  title="No route telemetry yet"
                  description="Top pages will populate once public routes receive views."
                />
              </div>
            ) : (
              <div className="w-full h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topPagesData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      stroke="var(--chart-grid)"
                      strokeDasharray="3 4"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{
                        fill: 'var(--chart-axis)',
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)',
                      }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortPath"
                      width={86}
                      tick={{
                        fill: 'var(--chart-axis)',
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)',
                      }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={<BreakdownTooltip unit="view" />}
                      cursor={{ fill: 'var(--chart-primary-soft)', opacity: 0.35 }}
                    />
                    <Bar
                      dataKey="views"
                      fill="var(--chart-secondary)"
                      radius={[0, 6, 6, 0]}
                      barSize={18}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )
          ) : !hasAnyProjects ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState
                compact
                icon={<FolderKanban className="w-5 h-5" aria-hidden="true" />}
                title="No projects categorized yet"
                description="Publish Flagship, Hackathon, or Small builds to view tier distribution."
              />
            </div>
          ) : (
            <div className="w-full h-[270px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryBreakdown}
                  margin={{ top: 12, right: 12, left: -16, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke="var(--chart-grid)"
                    strokeDasharray="3 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{
                      fill: 'var(--chart-axis)',
                      fontSize: 11,
                      fontFamily: 'var(--font-mono)',
                    }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={<BreakdownTooltip unit="project" />}
                    cursor={{ fill: 'var(--chart-primary-soft)', opacity: 0.35 }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={38}>
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.label} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SpotlightCard>
      </section>

      {/* Recent Inquiries Feed */}
      <SpotlightCard
        as="section"
        aria-label="Recent contact transmissions"
        variant="glass"
        accent="chrome"
        padding="md"
        spotlightSize={520}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-base font-semibold tracking-[-0.02em] text-ink flex items-center gap-2">
              <Inbox className="w-4 h-4 text-primary dark:text-secondary" aria-hidden="true" />
              <span>Recent Inquiries</span>
            </h2>
            <p className="text-xs text-body mt-0.5">
              Latest incoming portfolio transmissions and Zanqir private beta requests
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('contacts')}
            className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-recessed/70 px-3 py-1.5 text-xs font-medium text-ink hover:border-primary/40 hover:text-primary dark:hover:text-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
          >
            <span>Open Contacts Inbox</span>
            <ArrowRight
              className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
              aria-hidden="true"
            />
          </button>
        </div>

        {recent_contacts.length === 0 ? (
          <EmptyState
            compact
            icon={<Inbox className="w-5 h-5" aria-hidden="true" />}
            title="Inbox is clear"
            description="Incoming portfolio inquiries and Zanqir private beta requests will appear here."
          />
        ) : (
          <div className="divide-y divide-line/70">
            {recent_contacts.map((msg) => {
              const isZanqirBeta =
                msg.subject?.trim().toLowerCase() === 'zanqir beta sign up';
              const mailto = buildSafeMailtoHref(msg.email, msg.subject);

              return (
                <div
                  key={msg.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm text-ink truncate">
                        {msg.name}
                      </span>
                      <span className="font-mono text-xs text-primary dark:text-secondary truncate">
                        {msg.email}
                      </span>
                      {isZanqirBeta && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-medium uppercase tracking-[0.06em] bg-secondary/10 text-secondary border border-secondary/25">
                          Zanqir Beta
                        </span>
                      )}
                    </div>
                    {msg.subject && !isZanqirBeta && (
                      <p className="text-xs font-medium text-ink">{msg.subject}</p>
                    )}
                    <p className="text-xs text-body line-clamp-1">{msg.message}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] tabular-nums text-muted">
                      {formatDateTime(msg.created_at)}
                    </span>
                    {mailto && (
                      <a href={mailto} className={ROW_ACTION_BTN_CLASS}>
                        <Mail className="w-3.5 h-3.5 text-primary dark:text-secondary" aria-hidden="true" />
                        <span>Reply</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}
