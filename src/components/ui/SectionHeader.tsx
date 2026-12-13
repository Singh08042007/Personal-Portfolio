import React from 'react';
import { cn } from '@/lib/cn';

export interface SectionHeaderProps {
  /** Optional architectural mono index (e.g. "01") */
  index?: string;
  eyebrow?: string;
  eyebrowAccent?: 'primary' | 'secondary';
  title: string;
  /** Optional standalone editorial Instrument Serif statement below the title */
  subtitle?: string;
  description?: string;
  align?: 'left' | 'center';
  headingAs?: 'h1' | 'h2' | 'h3';
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  index,
  eyebrow,
  eyebrowAccent = 'primary',
  title,
  subtitle,
  description,
  align = 'left',
  headingAs: Heading = 'h2',
  action,
  className,
}: SectionHeaderProps) {
  const isCentered = align === 'center';

  const headingClasses =
    Heading === 'h1'
      ? 'font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[1.02] text-ink'
      : Heading === 'h2'
        ? 'font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.04em] leading-[1.06] text-ink'
        : 'font-display text-xl sm:text-2xl font-semibold tracking-[-0.025em] leading-[1.2] text-ink';

  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        !isCentered && Boolean(action) && 'sm:flex-row sm:items-end sm:justify-between',
        isCentered && 'items-center text-center',
        className
      )}
    >
      <div className={cn('space-y-3', isCentered ? 'max-w-2xl' : 'max-w-3xl')}>
        {(index || eyebrow) && (
          <div
            className={cn(
              'inline-flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em]',
              isCentered && 'justify-center',
              eyebrowAccent === 'secondary' ? 'text-secondary' : 'text-muted'
            )}
          >
            {index && (
              <span className="tabular-nums text-primary font-semibold">{index}</span>
            )}
            {index && eyebrow && (
              <span className="h-px w-6 bg-line" aria-hidden="true" />
            )}
            {eyebrow && (
              <span className={eyebrowAccent === 'secondary' ? 'text-secondary' : 'text-muted'}>
                {eyebrow}
              </span>
            )}
          </div>
        )}

        <Heading className={headingClasses}>{title}</Heading>

        {subtitle && (
          <p className="font-serif text-xl sm:text-2xl leading-[1.3] tracking-[-0.01em] text-body">
            {subtitle}
          </p>
        )}

        {description && (
          <p className="text-sm sm:text-base leading-relaxed text-body max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export default SectionHeader;
