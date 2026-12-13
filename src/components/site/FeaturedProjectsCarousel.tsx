'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ExternalLink, Github, Layers } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Project } from '@/lib/types';
import { safeExternalUrl } from '@/lib/url';
import { portfolioService } from '@/services/portfolioService';
import {
  EmptyState,
  MagneticButton,
  SafeImage,
  SafeLink,
  ScrollReveal,
  SectionHeader,
  SpotlightCard,
  StickyDeckCard,
  buttonVariants,
} from '@/components/ui';
import { getProjectCategoryMeta, resolveProjectCategory } from './site-data';

interface FeaturedProjectsCarouselProps {
  projects: Project[];
  totalProjectsCount: number;
}

interface FeaturedProjectCardProps {
  project: Project;
  idx: number;
  total: number;
  onTrackView: (projectId: string) => void;
}

function FeaturedProjectCard({ project, idx, total, onTrackView }: FeaturedProjectCardProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'end start'],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], [-32, 32]);

  const category = resolveProjectCategory(project);
  const categoryMeta = getProjectCategoryMeta(category);
  const hasLiveUrl = Boolean(safeExternalUrl(project.live_url));
  const hasGithubUrl = Boolean(safeExternalUrl(project.github_url));
  const indexLabel = String(idx + 1).padStart(2, '0');
  const reverseLayout = idx % 2 === 1;

  return (
    <StickyDeckCard index={idx} total={total}>
      <SpotlightCard
        as="article"
        variant="elevated"
        accent={idx % 2 === 0 ? 'indigo' : 'ice'}
        padding="none"
        spotlightSize={560}
        onClick={() => onTrackView(project.id)}
        className="group overflow-hidden rounded-3xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* 16:10 Widescreen Visual Stage with GPU Scroll Parallax */}
          <div
            ref={frameRef}
            className={cn(
              'relative aspect-[16/10] w-full overflow-hidden border-b border-line/70 bg-recessed lg:col-span-7 lg:aspect-auto lg:min-h-[400px] lg:border-b-0',
              reverseLayout ? 'lg:order-2 lg:border-l' : 'lg:order-1 lg:border-r'
            )}
          >
            <motion.div
              style={{ y: parallaxY, scale: 1.14 }}
              className="h-full w-full"
            >
              <SafeImage
                src={project.image_url}
                alt={project.title}
                fallbackLabel={categoryMeta.label}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                fallbackClassName="h-full w-full min-h-[260px] lg:min-h-[400px]"
              />
            </motion.div>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute left-5 top-5 flex items-center gap-2.5">
              <span className="spatial-glass rounded-full px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
                {categoryMeta.label}
              </span>
            </div>
          </div>

          {/* Editorial Copy, Tech Stack & Actions */}
          <div
            className={cn(
              'flex flex-col justify-between gap-8 p-6 sm:p-8 lg:col-span-5 lg:p-10',
              reverseLayout ? 'lg:order-1' : 'lg:order-2'
            )}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold tracking-[0.16em] tabular-nums text-primary">
                  {indexLabel}
                </span>
                <span className="h-px flex-1 bg-line/70" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                  {categoryMeta.shortLabel}
                </span>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-2xl font-bold tracking-[-0.035em] text-ink sm:text-3xl">
                  {project.title}
                </h3>
                <p className="text-sm leading-[1.75] text-body sm:text-[15px]">
                  {project.description}
                </p>
              </div>

              {(project.tech_stack ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(project.tech_stack ?? []).map((tech, tIdx) => (
                    <span
                      key={`${project.id}-tech-${tIdx}`}
                      className="rounded-md border border-line/80 bg-recessed/75 px-2.5 py-1 font-mono text-[11px] text-body"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line/70 pt-6">
              {hasLiveUrl && (
                <MagneticButton
                  href={project.live_url ?? undefined}
                  external
                  variant="primary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTrackView(project.id);
                  }}
                  rightIcon={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  <span>Live Demo</span>
                </MagneticButton>
              )}
              {hasGithubUrl && (
                <SafeLink
                  href={project.github_url}
                  external
                  onClick={(e) => {
                    e.stopPropagation();
                    onTrackView(project.id);
                  }}
                  className={buttonVariants({ variant: 'glass', size: 'sm' })}
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Source</span>
                </SafeLink>
              )}
              {!hasLiveUrl && !hasGithubUrl && (
                <SafeLink
                  href="/archive#projects"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTrackView(project.id);
                  }}
                  className={buttonVariants({ variant: 'glass', size: 'sm' })}
                >
                  <span>Inspect in Archive</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </SafeLink>
              )}
            </div>
          </div>
        </div>
      </SpotlightCard>
    </StickyDeckCard>
  );
}

/**
 * Dramatic widescreen Apple/Stripe-style horizontal showcase stack for `featured === true` builds.
 * Preserves live project-view telemetry and `SafeLink`/`SafeImage` guards.
 */
export function FeaturedProjectsCarousel({
  projects,
  totalProjectsCount,
}: FeaturedProjectsCarouselProps) {
  const handleTrackView = (projectId: string) => {
    void portfolioService.trackProjectView(projectId);
  };

  return (
    <div className="space-y-12">
      <ScrollReveal>
        <SectionHeader
          index="05"
          eyebrow="Selected Works"
          title="Featured Architectures"
          subtitle="Production systems and applied AI engineering highlighted from the live repository."
          action={
            <MagneticButton
              href="/archive"
              variant="glass"
              size="sm"
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              <span>
                Full Archive ({String(totalProjectsCount).padStart(2, '0')})
              </span>
            </MagneticButton>
          }
        />
      </ScrollReveal>

      {projects.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No featured builds highlighted"
          description={
            totalProjectsCount > 0
              ? 'Explore all published engineering builds in the Archive.'
              : 'Projects marked as Featured in Admin Studio will showcase here.'
          }
          actionLabel={totalProjectsCount > 0 ? 'Explore Full Engineering Archive' : undefined}
          actionHref={totalProjectsCount > 0 ? '/archive' : undefined}
        />
      ) : (
        <div className="pb-4">
          {projects.map((project, idx) => (
            <FeaturedProjectCard
              key={project.id}
              project={project}
              idx={idx}
              total={projects.length}
              onTrackView={handleTrackView}
            />
          ))}
        </div>
      )}
    </div>
  );
}
