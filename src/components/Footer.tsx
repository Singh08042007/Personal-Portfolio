'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, Command, Mail } from 'lucide-react';
import { SafeLink } from '@/components/ui';
import { openCommandPalette } from '@/components/CommandPalette';

const SOCIAL_LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/deepinder-singh-april2007/' },
  { label: 'GitHub', href: 'https://github.com/Singh08042007' },
  { label: 'HackerRank', href: 'https://www.hackerrank.com/profile/Singh2007' },
  { label: 'YouTube', href: 'https://www.youtube.com/@cheema3364' },
  { label: 'Instagram', href: 'https://www.instagram.com/deep__cheema__2007/' },
] as const;

const SITE_LINKS = [
  { label: 'Overview', href: '/' },
  { label: 'Engineering Archive', href: '/archive' },
  { label: 'Zanqir Systems', href: '/zanqir' },
  { label: 'Direct Contact', href: '/#contact' },
] as const;

const RESUME_URL = 'https://deepindersinghresume.netlify.app/';
const CONTACT_EMAIL = 'singdeepinder416@gmail.com';

function PublicFooter() {
  const footerRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  });

  const y = useTransform(scrollYProgress, [0, 1], ['-16%', '0%']);
  const scale = useTransform(scrollYProgress, [0, 1], [0.975, 1]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.68, 1]);

  return (
    <footer
      ref={footerRef}
      className="relative z-[40] w-full overflow-hidden border-t border-line/65 bg-surface/55"
    >
      {/* Whisper-quiet top specular hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/25 to-transparent dark:via-secondary/25"
      />

      <motion.div
        style={{ y, scale, opacity }}
        className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Monumental Brand Masthead */}
          <div className="space-y-5 lg:col-span-6">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line/75 bg-surface-raised/90 font-display text-xs font-bold tracking-[-0.04em] text-ink specular-rim transition-[border-color,color] duration-150 group-hover:border-primary/35 group-hover:text-primary dark:border-white/10 dark:bg-white/[0.05]"
              >
                DS
              </span>
              <span className="font-display text-2xl font-bold tracking-[-0.04em] text-ink transition-colors duration-150 group-hover:text-primary sm:text-3xl">
                Deepinder Singh
              </span>
            </Link>

            <p className="max-w-md font-serif text-xl leading-[1.32] text-body sm:text-2xl">
              AI &amp; Data Science Researcher — Founder &amp; CEO at Zanqir Systems.
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 rounded font-mono text-xs text-ink transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
              >
                <Mail className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>{CONTACT_EMAIL}</span>
              </a>
              <span className="hidden h-3 w-px bg-line/70 sm:inline-block" aria-hidden="true" />
              <span className="font-mono text-xs text-muted">
                Mohali, India — Global Remote
              </span>
            </div>
          </div>

          {/* Index Column */}
          <div className="space-y-4 lg:col-span-3">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Index
            </h2>
            <nav aria-label="Footer navigation" className="flex flex-col gap-2.5">
              {SITE_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="w-fit rounded text-sm text-body transition-colors duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                >
                  {item.label}
                </Link>
              ))}
              <SafeLink
                href={RESUME_URL}
                external
                className="group inline-flex w-fit items-center gap-1 rounded text-sm text-body transition-colors duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
              >
                <span>Resume</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-muted opacity-65 transition-[transform,color,opacity] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100"
                  aria-hidden="true"
                />
              </SafeLink>
            </nav>
          </div>

          {/* Real Social Channels */}
          <div className="space-y-4 lg:col-span-3">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Connect
            </h2>
            <div className="flex flex-col gap-2.5">
              {SOCIAL_LINKS.map((social) => (
                <SafeLink
                  key={social.label}
                  href={social.href}
                  external
                  className="group inline-flex w-fit items-center gap-1 rounded text-sm text-body transition-colors duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                >
                  <span>{social.label}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-muted opacity-65 transition-[transform,color,opacity] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </SafeLink>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Precision Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-line/60 pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-muted">
            © {new Date().getFullYear()} Deepinder Singh. Applied AI &amp; Systems Research.
          </p>

          <button
            type="button"
            onClick={() => openCommandPalette()}
            className="inline-flex items-center gap-2 rounded-full border border-line/75 bg-recessed/60 px-3 py-1.5 font-mono text-[11px] text-body transition-[border-color,color,background-color] duration-150 hover:border-ink/15 hover:bg-surface-container/75 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20"
          >
            <Command className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>Press</span>
            <kbd className="rounded border border-line/80 bg-surface-raised/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink dark:border-white/10 dark:bg-white/[0.07]">
              ⌘K
            </kbd>
            <span>to navigate</span>
          </button>
        </div>
      </motion.div>
    </footer>
  );
}

export default function Footer() {
  const pathname = usePathname();

  // Suppress public mast footer on Admin Studio and Login routes
  if (pathname?.startsWith('/admin') || pathname === '/login' || pathname?.startsWith('/login/')) {
    return null;
  }

  return <PublicFooter />;
}
