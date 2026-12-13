import React from 'react';
import { Inbox, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button, buttonVariants } from './Button';
import { SafeLink } from './SafeLink';

type IconComponentType = LucideIcon | React.ComponentType<{ className?: string }>;

function isComponentLike(value: unknown): value is IconComponentType {
  if (typeof value === 'function') return true;
  if (typeof value === 'object' && value !== null && !React.isValidElement(value)) {
    return 'render' in value || '$$typeof' in value;
  }
  return false;
}

export interface EmptyStateProps {
  icon?: IconComponentType | React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  let renderedIcon: React.ReactNode;
  if (!icon) {
    renderedIcon = <Inbox className="h-5 w-5" />;
  } else if (React.isValidElement(icon)) {
    renderedIcon = icon;
  } else if (isComponentLike(icon)) {
    const IconComp = icon;
    renderedIcon = <IconComp className="h-5 w-5" />;
  } else {
    renderedIcon = icon;
  }

  return (
    <div
      className={cn(
        'spatial-glass flex flex-col items-center justify-center rounded-2xl text-center',
        compact ? 'px-5 py-9' : 'px-6 py-14 sm:py-16',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface-raised/90 text-muted shadow-card specular-rim"
      >
        {renderedIcon}
      </div>
      <h3 className="font-display text-base sm:text-lg font-semibold tracking-[-0.02em] text-ink">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-body">{description}</p>
      )}
      {action ? (
        <div className="mt-5">{action}</div>
      ) : actionLabel && actionHref ? (
        <div className="mt-5">
          <SafeLink
            href={actionHref}
            className={buttonVariants({ variant: 'glass', size: 'sm' })}
          >
            {actionLabel}
          </SafeLink>
        </div>
      ) : actionLabel && onAction ? (
        <div className="mt-5">
          <Button variant="glass" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default EmptyState;
