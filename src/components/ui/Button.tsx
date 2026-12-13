import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'monochrome'
  | 'glass'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'subtle';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary border border-primary/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_2px_rgba(10,11,15,0.12),0_6px_16px_-6px_rgba(67,56,202,0.38)] hover:bg-primary-container hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_8px_20px_-6px_rgba(79,70,229,0.44)] dark:border-white/10 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.4),0_8px_20px_-6px_rgba(99,102,241,0.42)]',
  secondary:
    'bg-secondary text-on-secondary border border-secondary/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(10,11,15,0.08)] hover:bg-secondary-container',
  monochrome:
    'bg-ink text-canvas border border-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_10px_-3px_rgba(10,11,15,0.22)] hover:opacity-90 dark:shadow-[inset_0_1px_0_rgba(10,11,15,0.08),0_4px_14px_-4px_rgba(0,0,0,0.5)]',
  glass:
    'spatial-glass text-ink hover:border-[var(--glass-border-hover)] hover:shadow-card-hover',
  outline:
    'bg-surface-raised/80 text-ink border border-line/85 specular-rim hover:bg-surface-container/65 hover:border-ink/20 dark:border-white/10 dark:hover:border-white/20',
  subtle:
    'bg-primary/[0.08] text-primary border border-primary/20 hover:bg-primary/[0.13] hover:border-primary/35 dark:bg-primary/15 dark:border-primary/25 dark:hover:bg-primary/20',
  ghost:
    'bg-transparent text-body border border-transparent hover:text-ink hover:bg-surface-container/60',
  danger:
    'bg-danger text-white border border-danger/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_10px_-3px_rgba(225,29,72,0.32)] hover:opacity-90 focus-visible:ring-danger',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs rounded-lg gap-1.5',
  sm: 'h-8 px-3.5 text-xs rounded-full gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-6 text-sm rounded-full gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl',
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function buttonVariants({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    'inline-flex items-center justify-center font-medium tracking-[-0.01em] transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-150 ease-out select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth && 'w-full',
    className
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    Omit<ButtonStyleOptions, 'className'> {
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    loading = false,
    leftIcon,
    rightIcon,
    disabled,
    type = 'button',
    className,
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonVariants({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      {children}
      {!loading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
    </button>
  );
});

export default Button;
