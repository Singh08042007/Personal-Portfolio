import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  showCount?: boolean;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    id,
    label,
    hint,
    error,
    showCount = false,
    required,
    maxLength,
    value,
    containerClassName,
    className,
    rows = 4,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = error ? `${textareaId}-error` : undefined;
  const hintId = hint && !error ? `${textareaId}-hint` : undefined;
  const currentLength = typeof value === 'string' ? value.length : 0;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {(label || (showCount && maxLength)) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label
              htmlFor={textareaId}
              className="block text-xs font-medium tracking-[0.01em] text-ink"
            >
              {label}
              {required && (
                <span className="ml-1 text-danger" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          ) : (
            <span />
          )}
          {showCount && typeof maxLength === 'number' && (
            <span className="font-mono text-[11px] tabular-nums text-muted">
              {currentLength}/{maxLength}
            </span>
          )}
        </div>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        maxLength={maxLength}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId ?? hintId}
        className={cn(
          'w-full rounded-xl border bg-recessed/90 px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/85 shadow-[inset_0_1px_2px_rgba(10,11,15,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus:bg-surface-raised focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
          error
            ? 'border-danger focus:border-danger focus:ring-danger/20'
            : 'border-line hover:border-ink/20 focus:border-primary focus:ring-primary/20',
          className
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
});

export default Textarea;
