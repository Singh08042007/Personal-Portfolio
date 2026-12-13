'use client';

import { useEffect, useRef } from 'react';
import { portfolioService } from '@/services/portfolioService';

interface PageViewTrackerProps {
  pagePath: string;
}

/**
 * Lightweight, non-blocking client island that records a single page view
 * through `/api/v1/analytics/page-view` without impacting SSR rendering.
 */
export function PageViewTracker({ pagePath }: PageViewTrackerProps) {
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pagePath || trackedRef.current === pagePath) return;
    trackedRef.current = pagePath;
    void portfolioService.trackPageView(pagePath);
  }, [pagePath]);

  return null;
}
