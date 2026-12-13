import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'DS Admin Studio | Command Center',
  description: 'Executive CMS and analytics command center for Deepinder Singh & Zanqir.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
