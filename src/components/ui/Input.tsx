import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hint,
    error,
    leftIcon,
    rightElement,
    required,
    containerClassName,
    className,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = hint && !error ? `${inputId}-hint` : undefined;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-[0.01em] text-ink"
        >
          {label}
          {required && (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3.5 inline-flex text-muted"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId ?? hintId}
          className={cn(
            'w-full rounded-xl border bg-recessed/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/85 shadow-[inset_0_1px_2px_rgba(10,11,15,0.04)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus:bg-surface-raised focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/20'
              : 'border-line hover:border-ink/20 focus:border-primary focus:ring-primary/20',
            Boolean(leftIcon) && 'pl-10',
            Boolean(rightElement) && 'pr-10',
            className
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2 flex items-center">{rightElement}</div>
        )}
      </div>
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

export default Input;
