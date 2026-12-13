'use client';

import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminStudioShell } from '@/components/admin/AdminStudioShell';
import { ConfirmDialogProvider } from '@/components/admin/ConfirmDialog';
import { ToastProvider } from '@/components/admin/ToastProvider';

function AdminFallback() {
  return (
    <div
      className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-4 px-4 relative overflow-hidden"
      aria-busy="true"
      aria-label="Loading Admin Studio"
    >
      <div className="spatial-glass rounded-3xl px-7 py-6 flex flex-col items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl border border-line bg-surface-raised/90 specular-rim shadow-card font-display font-bold text-base tracking-[-0.04em] text-ink flex items-center justify-center">
          DS
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-body">
          <Loader2 className="w-3.5 h-3.5 text-primary dark:text-secondary animate-spin" aria-hidden="true" />
          <span>Initializing Admin Studio…</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ToastProvider>
      <ConfirmDialogProvider>
        <Suspense fallback={<AdminFallback />}>
          <AdminStudioShell />
        </Suspense>
      </ConfirmDialogProvider>
    </ToastProvider>
  );
}
