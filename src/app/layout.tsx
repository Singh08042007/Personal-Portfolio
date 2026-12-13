import type { Metadata } from 'next';
import {
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Space_Grotesk,
} from 'next/font/google';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { AmbientPointerGlow, MotionProvider, ScrollProgressBeam } from '@/components/ui';
import Navbar from '@/components/Navbar';
import CommandPalette from '@/components/CommandPalette';
import Footer from '@/components/Footer';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Deepinder Singh | AI Researcher & Founder',
    template: '%s | Deepinder Singh',
  },
  description:
    'B.Tech AI & Data Science researcher at CGC Jhanjeri, Founder & CEO at Zanqir Systems. Engineering resilient machine learning systems and cognitive compute infrastructure.',
  icons: {
    icon: 'https://i.postimg.cc/RhFFpxdP/Round-Profile-image.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} dark`}
    >
      <head>
        {/* Static compile-time pre-hydration theme bootstrap (prevents light/dark flash) */}
        <script
          id="ds-theme-init"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-canvas text-ink font-sans antialiased selection:bg-primary/20 selection:text-ink">
        <div
          aria-hidden="true"
          className="ambient-glass-field pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        />
        <ThemeProvider>
          <MotionProvider>
            <SmoothScrollProvider>
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-on-primary focus:shadow-elevated"
              >
                Skip to main content
              </a>
              <AmbientPointerGlow />
              <ScrollProgressBeam />
              <Navbar />
              <CommandPalette />
              <div id="main-content" className="flex flex-1 flex-col">
                {children}
              </div>
              <Footer />
            </SmoothScrollProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
