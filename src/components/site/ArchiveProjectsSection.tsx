'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ExternalLink,
  FilterX,
  FlaskConical,
  FolderGit2,
  Github,
  Rocket,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Project, ProjectCategory } from '@/lib/types';
import { safeExternalUrl } from '@/lib/url';
import { portfolioService } from '@/services/portfolioService';
import {
  EmptyState,
  MagneticButton,
  ParallaxImageFrame,
  SPRING_SNAPPY,
  SafeImage,
  SafeLink,
  ScrollReveal,
  SectionHeader,
  SpotlightCard,
  StickyDeckCard,
  buttonVariants,
} from '@/components/ui';
import { getProjectCategoryMeta, resolveProjectCategory } from './site-data';

type FilterTab = 'all' | ProjectCategory;

interface ArchiveProjectsSectionProps {
  projects: Project[];
}

export function ArchiveProjectsSection({ projects }: ArchiveProjectsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  const grouped = useMemo(() => {
    const flagship: Project[] = [];
    const hackathon: Project[] = [];
    const small: Project[] = [];

    for (const project of projects) {
      const tier = resolveProjectCategory(project);
      if (tier === 'flagship') flagship.push(project);
      else if (tier === 'hackathon') hackathon.push(project);
      else small.push(project);
    }

    return { flagship, hackathon, small };
  }, [projects]);

  const handleTrackView = (projectId: string) => {
    void portfolioService.trackProjectView(projectId);
  };

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: projects.length },
    { id: 'flagship', label: 'Flagship', count: grouped.flagship.length },
    { id: 'hackathon', label: 'Hackathon', count: grouped.hackathon.length },
    { id: 'small', label: 'Small', count: grouped.small.length },
  ];

  const filteredCount =
    activeFilter === 'all'
      ? projects.length
      : activeFilter === 'flagship'
        ? grouped.flagship.length
        : activeFilter === 'hackathon'
          ? grouped.hackathon.length
          : grouped.small.length;

  const renderTierHeader = (
    tier: ProjectCategory,
    count: number,
    icon: React.ReactNode
  ) => {
    const meta = getProjectCategoryMeta(tier);
    return (
      <div className="flex flex-col gap-3 border-b border-line/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line/80 bg-surface-raised/75 text-primary shadow-card specular-rim">
            {icon}
          </span>
          <div className="space-y-1">
            <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink">
              {meta.label}s
            </h3>
            <p className="text-sm text-body">{meta.description}</p>
          </div>
        </div>
        <span className="font-mono text-xs font-medium uppercase tracking-[0.14em] tabular-nums text-muted">
          {String(count).padStart(2, '0')} {count === 1 ? 'Build' : 'Builds'}
        </span>
      </div>
    );
  };

  const renderFlagshipShowcase = (items: Project[]) => {
    if (items.length === 0) return null;
    const meta = getProjectCategoryMeta('flagship');

    return (
      <div className="space-y-8">
        {renderTierHeader('flagship', items.length, <Rocket className="h-4 w-4" aria-hidden="true" />)}

        <div className="pb-10">
          {items.map((project, idx) => {
            const hasLive = Boolean(safeExternalUrl(project.live_url));
            const hasGithub = Boolean(safeExternalUrl(project.github_url));
            const reverse = idx % 2 === 1;

            return (
              <StickyDeckCard key={project.id} index={idx} total={items.length}>
                <SpotlightCard
                  as="article"
                  variant="elevated"
                  accent={idx % 2 === 0 ? 'indigo' : 'ice'}
                  padding="none"
                  spotlightSize={560}
                  onClick={() => handleTrackView(project.id)}
                  className="group overflow-hidden rounded-3xl"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div
                      className={cn(
                        'relative aspect-[16/10] w-full overflow-hidden border-b border-line/70 bg-recessed lg:col-span-7 lg:aspect-auto lg:min-h-[380px] lg:border-b-0',
                        reverse ? 'lg:order-2 lg:border-l' : 'lg:order-1 lg:border-r'
                      )}
                    >
                      <ParallaxImageFrame
                        offset={26}
                        className="h-full w-full min-h-[260px] lg:min-h-[380px]"
                      >
                        <SafeImage
                          src={project.image_url}
                          alt={project.title}
                          loading={idx < 2 ? 'eager' : 'lazy'}
                          fallbackLabel={meta.label}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                          fallbackClassName="h-full w-full min-h-[260px] lg:min-h-[380px]"
                        />
                      </ParallaxImageFrame>
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent"
                        aria-hidden="true"
                      />
                      <div className="absolute left-5 top-5 flex items-center gap-2">
                        <span className="spatial-glass rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
                          {meta.label}
                        </span>
                        {project.featured && (
                          <span className="spatial-glass rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-primary">
                            Featured
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className={cn(
                        'flex flex-col justify-between gap-7 p-6 sm:p-8 lg:col-span-5 lg:p-9',
                        reverse ? 'lg:order-1' : 'lg:order-2'
                      )}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-semibold tracking-[0.16em] tabular-nums text-primary">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="h-px flex-1 bg-line/70" aria-hidden="true" />
                        </div>

                        <h4 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
                          {project.title}
                        </h4>
                        <p className="text-sm leading-[1.75] text-body sm:text-[15px]">
                          {project.description}
                        </p>

                        {(project.tech_stack ?? []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(project.tech_stack ?? []).map((tech, tIdx) => (
                              <span
                                key={`${project.id}-t-${tIdx}`}
                                className="rounded-md border border-line/80 bg-recessed/75 px-2.5 py-1 font-mono text-[11px] text-body"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {(hasLive || hasGithub) && (
                        <div className="flex flex-wrap items-center gap-3 border-t border-line/70 pt-5">
                          {hasLive && (
                            <MagneticButton
                              href={project.live_url ?? undefined}
                              external
                              variant="primary"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTrackView(project.id);
                              }}
                              rightIcon={
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              }
                            >
                              <span>Live Demo</span>
                            </MagneticButton>
                          )}
                          {hasGithub && (
                            <SafeLink
                              href={project.github_url}
                              external
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTrackView(project.id);
                              }}
                              className={buttonVariants({ variant: 'glass', size: 'sm' })}
                            >
                              <Github className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Source</span>
                            </SafeLink>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </SpotlightCard>
              </StickyDeckCard>
            );
          })}
        </div>
      </div>
    );
  };

  const renderGridTier = (
    tier: 'hackathon' | 'small',
    items: Project[],
    icon: React.ReactNode
  ) => {
    if (items.length === 0) return null;
    const meta = getProjectCategoryMeta(tier);

    return (
      <div className="space-y-8">
        {renderTierHeader(tier, items.length, icon)}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((project, idx) => {
            const hasLive = Boolean(safeExternalUrl(project.live_url));
            const hasGithub = Boolean(safeExternalUrl(project.github_url));

            return (
              <ScrollReveal
                key={project.id}
                direction="up"
                y={18}
                delay={Math.min(idx * 0.05, 0.2)}
              >
                <SpotlightCard
                  as="article"
                  variant="glass"
                  accent={tier === 'hackathon' ? 'ice' : 'indigo'}
                  padding="none"
                  onClick={() => handleTrackView(project.id)}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line/70 bg-recessed">
                    <SafeImage
                      src={project.image_url}
                      alt={project.title}
                      fallbackLabel={meta.shortLabel}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      fallbackClassName="h-full w-full"
                    />
                    <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                      <span className="spatial-glass rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink">
                        {meta.shortLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                    <div className="space-y-3">
                      <h4 className="font-display text-lg font-bold tracking-[-0.025em] text-ink">
                        {project.title}
                      </h4>
                      <p className="line-clamp-3 text-sm leading-relaxed text-body">
                        {project.description}
                      </p>

                      {(project.tech_stack ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(project.tech_stack ?? []).map((tech, tIdx) => (
                            <span
                              key={`${project.id}-t-${tIdx}`}
                              className="rounded-md border border-line/80 bg-recessed/75 px-2 py-0.5 font-mono text-[11px] text-body"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {(hasLive || hasGithub) && (
                      <div className="flex flex-wrap items-center gap-2.5 border-t border-line/60 pt-4">
                        {hasLive && (
                          <SafeLink
                            href={project.live_url}
                            external
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTrackView(project.id);
                            }}
                            className={buttonVariants({ variant: 'primary', size: 'xs' })}
                          >
                            <span>Live</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </SafeLink>
                        )}
                        {hasGithub && (
                          <SafeLink
                            href={project.github_url}
                            external
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTrackView(project.id);
                            }}
                            className={buttonVariants({ variant: 'glass', size: 'xs' })}
                          >
                            <Github className="h-3 w-3" aria-hidden="true" />
                            <span>Code</span>
                          </SafeLink>
                        )}
                      </div>
                    )}
                  </div>
                </SpotlightCard>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section id="projects" className="scroll-mt-28 space-y-10">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader
          index="01"
          eyebrow="Engineering Repository"
          title="Projects Archive"
          subtitle="Software systems organized by architectural depth, competition sprints, and focused builds."
        />

        {/* Floating VisionOS Spring Category Filter Pill Dock */}
        <div
          role="group"
          aria-label="Filter projects by category"
          className="spatial-glass inline-flex flex-wrap items-center gap-1 self-start rounded-full p-1.5 lg:self-end"
        >
          {tabs.map((tab) => {
            const isSelected = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveFilter(tab.id)}
                className={cn(
                  'relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isSelected ? 'text-on-primary' : 'text-body hover:text-ink'
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="archive-project-filter-pill"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={cn(
                    'relative z-10 font-mono text-[10px] tabular-nums',
                    isSelected ? 'text-on-primary/80' : 'text-muted'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="Project repository is currently empty"
          description="Engineering builds categorized across Flagship, Hackathon, and Small tiers will appear here once published."
        />
      ) : filteredCount === 0 ? (
        <EmptyState
          icon={FilterX}
          title="No builds in this category"
          description="No projects match the selected tier filter."
          actionLabel="Show All Projects"
          onAction={() => setActiveFilter('all')}
        />
      ) : (
        <div className="space-y-16">
          {(activeFilter === 'all' || activeFilter === 'flagship') &&
            renderFlagshipShowcase(grouped.flagship)}

          {(activeFilter === 'all' || activeFilter === 'hackathon') &&
            renderGridTier(
              'hackathon',
              grouped.hackathon,
              <Zap className="h-4 w-4" aria-hidden="true" />
            )}

          {(activeFilter === 'all' || activeFilter === 'small') &&
            renderGridTier(
              'small',
              grouped.small,
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
            )}
        </div>
      )}
    </section>
  );
}
