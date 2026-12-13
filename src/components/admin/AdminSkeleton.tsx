'use client';

import React from 'react';

export function AdminOverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading analytics overview">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="spatial-glass rounded-2xl p-5 space-y-4 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded-full bg-surface-container-high/80" />
              <div className="h-4 w-4 rounded-md bg-surface-container-high/70" />
            </div>
            <div className="h-8 w-16 rounded-lg bg-surface-container-high/80" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 spatial-glass rounded-2xl p-6 h-80 animate-pulse">
          <div className="h-4 w-44 rounded-full bg-surface-container-high/80 mb-6" />
          <div className="h-56 w-full rounded-xl bg-recessed/80" />
        </div>
        <div className="spatial-glass rounded-2xl p-6 h-80 animate-pulse">
          <div className="h-4 w-36 rounded-full bg-surface-container-high/80 mb-6" />
          <div className="space-y-3.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-7 rounded-lg bg-recessed/80" />
            ))}
          </div>
        </div>
      </div>

      <div className="spatial-glass rounded-2xl p-6 space-y-3 animate-pulse">
        <div className="h-4 w-40 rounded-full bg-surface-container-high/80 mb-4" />
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-12 rounded-xl bg-recessed/70" />
        ))}
      </div>
    </div>
  );
}

export function AdminListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="spatial-glass rounded-2xl p-4 sm:p-5 flex items-center gap-4 animate-pulse"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-container-high/80 shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-1/3 rounded-full bg-surface-container-high/80" />
            <div className="h-3 w-2/3 rounded-full bg-recessed/90" />
          </div>
          <div className="h-8 w-20 rounded-xl bg-surface-container-high/70 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function AdminGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
      aria-busy="true"
      aria-label="Loading cards"
    >
      {Array.from({ length: cards }).map((_, idx) => (
        <div
          key={idx}
          className="spatial-glass rounded-2xl overflow-hidden animate-pulse"
        >
          <div className="h-44 w-full bg-surface-container-high/70" />
          <div className="p-5 space-y-2.5">
            <div className="h-4 w-2/3 rounded-full bg-surface-container-high/80" />
            <div className="h-3 w-1/2 rounded-full bg-recessed/90" />
            <div className="h-3 w-1/3 rounded-full bg-recessed/90" />
          </div>
        </div>
      ))}
    </div>
  );
}
