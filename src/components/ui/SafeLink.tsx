import React from 'react';
import Link from 'next/link';
import { safeExternalUrl, safeRelativePath } from '@/lib/url';

export interface SafeLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string | null | undefined;
  /** Force external `http(s)` validation even if a relative path is passed */
  external?: boolean;
  /** Optional fallback node rendered when `href` is missing or fails URL validation */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Security-hardened link renderer.
 * - External URLs are validated strictly via `safeExternalUrl` (`http://` and `https://` only)
 *   and always include `target="_blank" rel="noopener noreferrer"`.
 * - Internal routes/anchors are validated via `safeRelativePath` and rendered via Next.js `<Link>`.
 * - Unsafe protocols (`javascript:`, `data:`, `vbscript:`, `file:`, `//`, `#`) render `fallback ?? null`.
 */
export function SafeLink({
  href,
  external = false,
  fallback = null,
  rel,
  target,
  children,
  ...rest
}: SafeLinkProps) {
  if (!external) {
    const internalPath = safeRelativePath(href);
    if (internalPath) {
      return (
        <Link href={internalPath} {...rest}>
          {children}
        </Link>
      );
    }
  }

  const externalUrl = safeExternalUrl(href);
  if (!externalUrl) {
    return <>{fallback}</>;
  }

  // Always enforce noopener + noreferrer on external links
  const relTokens = new Set(
    (rel ?? '')
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean)
  );
  relTokens.add('noopener');
  relTokens.add('noreferrer');

  return (
    <a
      href={externalUrl}
      target={target ?? '_blank'}
      rel={Array.from(relTokens).join(' ')}
      {...rest}
    >
      {children}
    </a>
  );
}

export default SafeLink;
