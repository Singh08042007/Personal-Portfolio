'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BadgeCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  Search,
  SearchX,
  SlidersHorizontal,
  ZoomIn,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Certification } from '@/lib/types';
import { safeExternalUrl } from '@/lib/url';
import {
  Button,
  EASE_APPLE,
  EmptyState,
  Input,
  MagneticButton,
  Modal,
  SPRING_SNAPPY,
  SafeImage,
  SafeLink,
  ScrollReveal,
  SectionHeader,
  SpotlightCard,
  buttonVariants,
} from '@/components/ui';
import {
  type CertificationDomain,
  formatDisplayDate,
  getCertificationDomain,
  getCertificationDomainLabel,
} from './site-data';

type DomainFilter = 'all' | CertificationDomain;

interface ArchiveCertificationsSectionProps {
  certifications: Certification[];
}

export function ArchiveCertificationsSection({
  certifications,
}: ArchiveCertificationsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'carousel'>('grid');
  const [slideIndex, setSlideIndex] = useState(0);
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);

  // Derive domain cleanly in memo without mutating `cert.created_at`
  const indexedCerts = useMemo(
    () =>
      certifications.map((cert) => ({
        cert,
        domain: getCertificationDomain(cert),
      })),
    [certifications]
  );

  const filteredCerts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return indexedCerts.filter(({ cert, domain }) => {
      const matchesDomain = domainFilter === 'all' || domain === domainFilter;
      const matchesQuery =
        !query ||
        cert.title.toLowerCase().includes(query) ||
        cert.issuer.toLowerCase().includes(query);
      return matchesDomain && matchesQuery;
    });
  }, [indexedCerts, searchQuery, domainFilter]);

  const safeSlideIndex =
    filteredCerts.length > 0 ? Math.min(slideIndex, filteredCerts.length - 1) : 0;

  const domainOptions: Array<{ id: DomainFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'ai', label: 'AI & ML' },
    { id: 'cloud', label: 'Cloud' },
    { id: 'web-dev', label: 'Web & Systems' },
  ];

  const resetFilters = () => {
    setSearchQuery('');
    setDomainFilter('all');
    setSlideIndex(0);
  };

  const renderCertCard = (cert: Certification, domain: CertificationDomain, idx: number) => {
    const formattedDate = formatDisplayDate(cert.issue_date);

    return (
      <ScrollReveal
        key={cert.id}
        direction="up"
        y={18}
        delay={Math.min(idx * 0.04, 0.2)}
      >
        <SpotlightCard
          variant="glass"
          accent={domain === 'cloud' ? 'ice' : 'indigo'}
          padding="none"
          className="h-full overflow-hidden rounded-3xl"
        >
          <button
            type="button"
            onClick={() => setSelectedCert(cert)}
            className="group flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-line/70 bg-recessed">
              <SafeImage
                src={cert.image_url}
                alt={cert.title}
                fallbackLabel="Credential Preview"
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
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-primary">
                    {getCertificationDomainLabel(domain)}
                  </span>
                  {formattedDate && (
                    <span className="font-mono text-[11px] tabular-nums text-muted">
                      {formattedDate}
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-primary">
                  {cert.title}
                </h3>
              </div>

              <p className="flex items-center gap-2 border-t border-line/60 pt-3.5 text-xs font-medium text-body">
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{cert.issuer}</span>
              </p>
            </div>
          </button>
        </SpotlightCard>
      </ScrollReveal>
    );
  };

  const selectedDomain = selectedCert ? getCertificationDomain(selectedCert) : null;
  const selectedVerifyUrl = selectedCert ? safeExternalUrl(selectedCert.certificate_url) : null;

  return (
    <section
      id="certifications"
      className="scroll-mt-28 space-y-10"
    >
      <SectionHeader
        index="02"
        eyebrow="Verified Credentials"
        eyebrowAccent="secondary"
        title="Validated Certifications"
        subtitle="Industry credentials across AI, machine learning, cloud architecture, and software systems."
      />

      {/* VisionOS Spatial-Glass Search, Spring Domain Pills & View Mode Toolbar */}
      <div className="spatial-glass flex flex-col gap-4 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSlideIndex(0);
            }}
            placeholder="Search title or issuer..."
            aria-label="Search certifications by title or issuer"
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter certifications by domain"
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-line/80 bg-recessed/75 p-1"
          >
            {domainOptions.map((opt) => {
              const isSelected = domainFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setDomainFilter(opt.id);
                    setSlideIndex(0);
                  }}
                  className={cn(
                    'relative rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    isSelected ? 'text-on-primary' : 'text-body hover:text-ink'
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="archive-cert-domain-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {filteredCerts.length > 0 && (
            <div
              role="group"
              aria-label="Certifications layout view"
              className="inline-flex items-center gap-1 rounded-full border border-line/80 bg-recessed/75 p-1"
            >
              {(
                [
                  { id: 'grid', label: 'Grid', Icon: LayoutGrid },
                  { id: 'carousel', label: 'Stage', Icon: SlidersHorizontal },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isSelected = viewMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setViewMode(id)}
                    className={cn(
                      'relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      isSelected ? 'text-ink' : 'text-muted hover:text-ink'
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="archive-cert-view-pill"
                        transition={SPRING_SNAPPY}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border border-line bg-surface-raised shadow-card"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Results Display */}
      {certifications.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No credentials published yet"
          description="Verified certifications will appear here once recorded."
        />
      ) : filteredCerts.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No matching credentials found"
          description="No certifications matched your current search query or domain filter."
          actionLabel="Reset Search & Filters"
          onAction={resetFilters}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCerts.map(({ cert, domain }, idx) => renderCertCard(cert, domain, idx))}
        </div>
      ) : (
        <div className="space-y-5">
          {(() => {
            const current = filteredCerts[safeSlideIndex];
            const verifyUrl = safeExternalUrl(current.cert.certificate_url);
            const formattedDate = formatDisplayDate(current.cert.issue_date);

            return (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.cert.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: EASE_APPLE }}
                >
                  <SpotlightCard
                    variant="elevated"
                    accent="ice"
                    padding="none"
                    className="overflow-hidden rounded-3xl"
                  >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <button
                    type="button"
                    onClick={() => setSelectedCert(current.cert)}
                    aria-label={`Inspect ${current.cert.title} certificate full size`}
                    className="group relative min-h-[280px] border-b border-line/70 bg-recessed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary lg:col-span-7 lg:min-h-[360px] lg:border-b-0 lg:border-r"
                  >
                    <SafeImage
                      src={current.cert.image_url}
                      alt={current.cert.title}
                      fallbackLabel="Credential Preview"
                      className="h-full w-full object-contain p-5 transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      fallbackClassName="h-full w-full min-h-[280px]"
                    />
                    <span className="spatial-glass absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] font-medium text-ink">
                      <ZoomIn className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Inspect
                    </span>
                  </button>

                  <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                          {getCertificationDomainLabel(current.domain)}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-muted">
                          {String(safeSlideIndex + 1).padStart(2, '0')} /{' '}
                          {String(filteredCerts.length).padStart(2, '0')}
                        </span>
                      </div>

                      <h3 className="font-display text-2xl font-bold tracking-[-0.03em] text-ink">
                        {current.cert.title}
                      </h3>

                      <div className="space-y-2 text-sm text-body">
                        <p className="flex items-center gap-2 font-medium text-ink">
                          <BadgeCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>{current.cert.issuer}</span>
                        </p>
                        {formattedDate && (
                          <p className="flex items-center gap-2 font-mono text-xs text-muted">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Issued {formattedDate}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-5">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="glass"
                          size="icon"
                          disabled={filteredCerts.length <= 1}
                          onClick={() =>
                            setSlideIndex(
                              (prev) => (prev - 1 + filteredCerts.length) % filteredCerts.length
                            )
                          }
                          aria-label="Previous certification"
                          className="rounded-full"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="glass"
                          size="icon"
                          disabled={filteredCerts.length <= 1}
                          onClick={() =>
                            setSlideIndex((prev) => (prev + 1) % filteredCerts.length)
                          }
                          aria-label="Next certification"
                          className="rounded-full"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="glass"
                          size="sm"
                          onClick={() => setSelectedCert(current.cert)}
                        >
                          Expand
                        </Button>
                        {verifyUrl && (
                          <MagneticButton
                            href={verifyUrl}
                            external
                            variant="primary"
                            size="sm"
                            rightIcon={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            <span>Verify</span>
                          </MagneticButton>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                  </SpotlightCard>
                </motion.div>
              </AnimatePresence>
            );
          })()}
        </div>
      )}

      {/* VisionOS Frosted Lightbox Modal */}
      <Modal
        open={Boolean(selectedCert)}
        onClose={() => setSelectedCert(null)}
        size="xl"
        title={selectedCert?.title}
        description={
          selectedCert
            ? `${selectedCert.issuer}${
                selectedCert.issue_date
                  ? ` — Issued ${formatDisplayDate(selectedCert.issue_date)}`
                  : ''
              }`
            : undefined
        }
        footer={
          <>
            <Button variant="glass" size="sm" onClick={() => setSelectedCert(null)}>
              Close
            </Button>
            {selectedVerifyUrl && (
              <SafeLink
                href={selectedVerifyUrl}
                external
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                <span>Verify Credential</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </SafeLink>
            )}
          </>
        }
      >
        {selectedCert && (
          <div className="space-y-5">
            <div className="flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl border border-line bg-recessed p-4">
              <SafeImage
                src={selectedCert.image_url}
                alt={selectedCert.title}
                fallbackLabel="Certificate image unavailable"
                className="max-h-[480px] w-auto max-w-full rounded-xl object-contain"
                fallbackClassName="h-64 w-full"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
              <div className="flex flex-wrap items-center gap-4">
                {selectedDomain && (
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                    {getCertificationDomainLabel(selectedDomain)}
                  </span>
                )}
                {selectedCert.issue_date && (
                  <span className="font-mono text-xs tabular-nums text-muted">
                    Issued {formatDisplayDate(selectedCert.issue_date)}
                  </span>
                )}
              </div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
                <BadgeCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{selectedCert.issuer}</span>
              </p>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
