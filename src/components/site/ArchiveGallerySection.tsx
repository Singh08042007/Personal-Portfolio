'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Images, ZoomIn } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { GalleryItem } from '@/lib/types';
import {
  Button,
  EmptyState,
  Modal,
  SPRING_SNAPPY,
  SafeImage,
  ScrollColumnDrift,
  SectionHeader,
  SpotlightCard,
} from '@/components/ui';
import { formatDisplayDate } from './site-data';

interface ArchiveGallerySectionProps {
  items: GalleryItem[];
}

export function ArchiveGallerySection({ items }: ArchiveGallerySectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  const categories = useMemo(() => {
    return Array.from(
      new Set(
        items
          .map((item) => item.category?.trim())
          .filter((cat): cat is string => Boolean(cat))
      )
    );
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return items;
    return items.filter(
      (item) => item.category?.trim().toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [items, selectedCategory]);

  return (
    <section
      id="gallery"
      className="scroll-mt-28 space-y-10"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader
          index="03"
          eyebrow="Visual Artifacts"
          title="Media & Event Gallery"
          subtitle="Keynote moments, hackathon builds, architectural diagrams, and venture milestones."
        />

        {categories.length > 0 && (
          <div
            role="group"
            aria-label="Filter gallery by category"
            className="spatial-glass inline-flex flex-wrap items-center gap-1 self-start rounded-full p-1.5 lg:self-end"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                selectedCategory === 'all' ? 'text-on-primary' : 'text-body hover:text-ink'
              )}
            >
              {selectedCategory === 'all' && (
                <motion.span
                  layoutId="archive-gallery-cat-pill"
                  transition={SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                />
              )}
              <span className="relative z-10">All</span>
              <span
                className={cn(
                  'relative z-10 text-[10px] tabular-nums',
                  selectedCategory === 'all' ? 'text-on-primary/80' : 'text-muted'
                )}
              >
                {items.length}
              </span>
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    'relative rounded-full px-3.5 py-1.5 font-mono text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    isSelected ? 'text-on-primary' : 'text-body hover:text-ink'
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="archive-gallery-cat-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Images}
          title="No media artifacts in gallery"
          description="Keynote photos, architecture diagrams, and event media will display here once uploaded."
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Images}
          title="No artifacts in this category"
          description="No gallery records matched the selected category."
          actionLabel="Show All Media"
          onAction={() => setSelectedCategory('all')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => (
            <ScrollColumnDrift
              key={item.id}
              offset={idx % 3 === 0 ? 16 : idx % 3 === 1 ? -12 : 22}
            >
              <SpotlightCard
                variant="glass"
                accent={idx % 2 === 0 ? 'indigo' : 'ice'}
                padding="none"
                className="h-full overflow-hidden rounded-3xl"
              >
                <button
                  type="button"
                  onClick={() => setActiveItem(item)}
                  className="group flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line/70 bg-recessed">
                    <SafeImage
                      src={item.image_url}
                      alt={item.title}
                      fallbackLabel="Media Artifact"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      fallbackClassName="h-full w-full"
                    />
                    <div
                      className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/35"
                      aria-hidden="true"
                    >
                      <span className="spatial-glass inline-flex h-11 w-11 items-center justify-center rounded-full text-ink opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <ZoomIn className="h-4 w-4" />
                      </span>
                    </div>
                    {item.category && (
                      <div className="absolute left-3.5 top-3.5">
                        <span className="spatial-glass rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-ink">
                          {item.category}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-1.5 p-6">
                    <h3 className="font-display text-base font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-primary">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-body sm:text-sm">
                        {item.description}
                      </p>
                    )}
                  </div>
                </button>
              </SpotlightCard>
            </ScrollColumnDrift>
          ))}
        </div>
      )}

      {/* VisionOS Lightbox Modal */}
      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        size="xl"
        title={activeItem?.title}
        description={activeItem?.category ? `Category — ${activeItem.category}` : undefined}
        footer={
          <Button variant="glass" size="sm" onClick={() => setActiveItem(null)}>
            Close
          </Button>
        }
      >
        {activeItem && (
          <div className="space-y-4">
            <div className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-line bg-recessed p-4">
              <SafeImage
                src={activeItem.image_url}
                alt={activeItem.title}
                fallbackLabel="Media preview unavailable"
                className="max-h-[520px] w-auto max-w-full rounded-xl object-contain"
                fallbackClassName="h-64 w-full"
              />
            </div>

            {activeItem.description && (
              <p className="text-sm leading-relaxed text-body">{activeItem.description}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
              {activeItem.category && (
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  {activeItem.category}
                </span>
              )}
              {activeItem.created_at && (
                <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-muted">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDisplayDate(activeItem.created_at)}
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
