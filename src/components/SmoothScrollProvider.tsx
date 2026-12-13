'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';

const LenisContext = createContext<Lenis | null>(null);

export function useLenis(): Lenis | null {
  return useContext(LenisContext);
}

function isSuppressedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/login' ||
    pathname.startsWith('/login/')
  );
}

function easeExpoOut(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

/**
 * Integrates Lenis inertia wheel & anchor smooth scrolling on public routes
 * (`/`, `/archive`, `/zanqir`), while keeping native scroll on `/admin` and `/login`.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const pathname = usePathname();
  const suppressed = isSuppressedPath(pathname);

  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (suppressed || typeof window === 'undefined') {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
      return;
    }

    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      duration: 1.2,
      wheelMultiplier: 0.9,
      easing: easeExpoOut,
      syncTouch: true,
      syncTouchLerp: 0.15,
      touchMultiplier: 1.2,
      touchInertiaExponent: 1.55,
      respectReducedMotion: false,
      autoResize: true,
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const targetEl = event.target as HTMLElement | null;
      const anchor = targetEl?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref) return;

      let hash = '';
      if (rawHref.startsWith('#')) {
        hash = rawHref;
      } else if (rawHref.startsWith('/#') && window.location.pathname === '/') {
        hash = rawHref.slice(1);
      } else {
        try {
          const parsed = new URL(anchor.href, window.location.origin);
          if (
            parsed.origin === window.location.origin &&
            parsed.pathname === window.location.pathname &&
            parsed.hash
          ) {
            hash = parsed.hash;
          }
        } catch {
          return;
        }
      }

      if (!hash || hash === '#') return;
      const targetId = decodeURIComponent(hash.slice(1));
      const destination = document.getElementById(targetId);
      if (!destination) return;

      event.preventDefault();
      lenis.scrollTo(destination, {
        offset: -88,
        duration: 1.2,
        easing: easeExpoOut,
      });

      const nextUrl = `${window.location.pathname}${window.location.search}${hash}`;
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', nextUrl);
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      lenis.destroy();
      if (lenisRef.current === lenis) {
        lenisRef.current = null;
      }
      setLenisInstance(null);
    };
  }, [suppressed]);

  // Reset scroll position or glide to hash on route transitions
  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = pathname;

    if (suppressed || !lenisInstance || typeof window === 'undefined') return;

    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      const targetId = decodeURIComponent(hash.slice(1));
      const timer = window.setTimeout(() => {
        const destination = document.getElementById(targetId);
        if (destination) {
          lenisInstance.scrollTo(destination, {
            offset: -88,
            duration: 1.2,
            easing: easeExpoOut,
          });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }

    if (prevPath !== null && prevPath !== pathname) {
      lenisInstance.scrollTo(0, { immediate: true });
    }
  }, [pathname, suppressed, lenisInstance]);

  return (
    <LenisContext.Provider value={lenisInstance}>
      {children}
    </LenisContext.Provider>
  );
}

export default SmoothScrollProvider;
