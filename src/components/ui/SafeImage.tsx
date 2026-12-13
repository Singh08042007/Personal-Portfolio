'use client';

import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/cn';
import { safeImageUrl } from '@/lib/url';

export interface SafeImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string | null | undefined;
  alt: string;
  /** Custom fallback rendered when URL is invalid/unsafe or fails to load */
  fallback?: React.ReactNode;
  /** Optional short caption shown inside the default fallback box */
  fallbackLabel?: string;
  /** Class override for the default fallback container */
  fallbackClassName?: string;
}

/**
 * Security-hardened image renderer.
 * Strictly validates `src` via `safeImageUrl` (`http://` and `https://` only) and renders
 * a clean architectural fallback when missing, unsafe, or broken.
 */
export function SafeImage({
  src,
  alt,
  fallback,
  fallbackLabel,
  fallbackClassName,
  className,
  loading = 'lazy',
  decoding = 'async',
  onError,
  ...rest
}: SafeImageProps) {
  const validatedSrc = safeImageUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [validatedSrc]);

  if (!validatedSrc || failed) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center gap-2 bg-recessed text-muted select-none',
          fallbackClassName ?? className
        )}
      >
        <ImageOff className="h-5 w-5 opacity-60" aria-hidden="true" />
        {fallbackLabel && (
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] opacity-75">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={validatedSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={className}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
      {...rest}
    />
  );
}

export default SafeImage;
