# Deepinder Singh Portfolio & Admin Studio — Stitch Dual-Theme UI/UX Design Specification

**Document Status:** Implementation-Ready Specification (Wave 2 Frontend & Admin Studio Blueprint)  
**Target Repository:** `d:\Deepinder Folder\Portfolio\Personal-Portfolio`  
**Subject Identity:** Deepinder Singh — B.Tech AI & Data Science Researcher (CGC Jhanjeri), Founder & CEO at Zanqir Systems, Capgemini Campus Ambassador  
**Backend Contract Alignment:** [`docs/api-contract.md`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/docs/api-contract.md) (`/api/v1/*`)  
**Security Hardening Alignment:** [`docs/security-audit.md`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/docs/security-audit.md) (`SEC-01` through `SEC-14`)

---

## 1. Stitch Project, Design Systems & Generated Screen Inventory

All screens and design systems were generated in a **brand-new** Google Stitch project tailored specifically for Deepinder Singh's dual-theme executive portfolio, venture showcase, and SaaS admin command center.

### 1.1 Stitch Project & Design System Asset IDs

| Resource Type | Resource Identifier | Display Title | Mode & Palette Summary |
|---------------|---------------------|---------------|------------------------|
| **Stitch Project** | `projects/2580656784621839518` | `Deepinder Singh Portfolio & Admin Studio — Dual Theme` | Desktop (`1440px`–`2560px`) Dual-Theme Suite |
| **Design System (Dark)** | `assets/7872737795567686363` | `Aetheric Precision — Dark` | Deep Obsidian Slate (`#07090E` / `#090D16`), Electric Cyan-Teal (`#06B6D4`), Royal Violet (`#8B5CF6`), `ROUND_TWELVE` |
| **Design System (Light A)** | `assets/7654196543051433642` | `Aetheric Precision — Light` | Warm Alabaster (`#FAF9F6`), Pure White Cards (`#FFFFFF`), Ocean Cyan-Blue (`#0284C7`), Deep Violet (`#7C3AED`) |
| **Design System (Light B)** | `assets/bee3bb89b91644d78fb1811b115550e8` | `Architectural Daylight` | Editorial Alabaster (`#FAF8FF`), Crisp Hairline Outlines (`#E2E8F0`), Ink Typography (`#0F172A`), `Plus Jakarta Sans` |

### 1.2 Generated Stitch Screens & Reference HTML Artifacts

| # | Screen Scope | Stitch Screen Resource Name | Variant / Companion ID | Local Reference HTML |
|---|--------------|-----------------------------|------------------------|----------------------|
| **1** | **Portfolio Home (Dark Mode)** | `projects/2580656784621839518/screens/d00b3c19e5da4468bac17b565a13f8cf` | `e8b85690fcae45e8a38d8238f47498d5` | [`docs/stitch-refs/home-dark.html`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/docs/stitch-refs/home-dark.html) |
| **2** | **Portfolio Home (Light / Daylight Mode)** | `projects/2580656784621839518/screens/38d3cd7e57a14717850add7aed5a84f6` | `08b9b093afff431bb0ab899629c2a63b` | [`docs/stitch-refs/home-light.html`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/docs/stitch-refs/home-light.html) |
| **3** | **Engineering Archive, Gallery & Zanqir Venture Showcase** | `projects/2580656784621839518/screens/0850d642f9304d10a5f7373310a65491` | — | [`docs/stitch-refs/archive-zanqir.html`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/docs/stitch-refs/archive-zanqir.html) |
| **4** | **Admin Command Center & Secure Login Studio (Dark & Light)** | `projects/2580656784621839518/screens/4b9b0d142c9c40e5a2d4a8e7007cb55a` | — | [`docs/stitch-refs/admin-login.html`](file:///d:/Deepinder%20Folder/Portfolio/Personal-Portfolio/docs/stitch-refs/admin-login.html) |

---

## 2. Visual Direction & Architectural Design Philosophy

The redesign transitions the portfolio away from heavy cyberpunk visual noise (neon scanlines, scroll-hijacking wheel locks, simulated CPU temperatures, and blocking boot screens) into **Aetheric Precision / Architectural Minimalism** — an executive aesthetic suited for an AI systems researcher and deep-tech startup founder:

1. **Dual-Theme Parity (First-Class Daylight & Obsidian Modes):**
   - **Light Mode (`:root` — *Architectural Daylight*):** A warm alabaster canvas (`#FAF9F6`) paired with pure white elevated surfaces (`#FFFFFF`), recessed cool-stone wells (`#F1F5F9`), crisp `1px solid #E2E8F0` architectural borders, deep slate-ink typography (`#0F172A`), and WCAG AA/AAA-compliant ocean cyan-blue (`#0284C7`) and deep violet (`#7C3AED`) accents.
   - **Dark Mode (`.dark` — *Aetheric Precision*):** A deep obsidian-slate canvas (`#07090E`) with tonal elevation layers (`#0E131B` cards, `#151C28` elevated containers, `#0B0F17` recessed inputs), crisp hairline borders (`rgba(255, 255, 255, 0.08)`), soft off-white ink (`#F1F5F9`), and luminous cyan-teal (`#06B6D4`) and royal violet (`#8B5CF6`) accents.
2. **Zero Dummy / Placeholder Content Policy (`SEC-12`):**
   - **Never** render hardcoded fallback arrays (`defaultProjects`, `defaultCertifications`, `defaultTimeline`, or hardcoded `Vault Heist`/`Hack-N-Win` cards) when an API collection is empty or loading.
   - Every dynamic section renders **structured skeleton placeholders** while fetching and **intentional architectural empty states** when the database table contains `0` rows.
   - All KPI metrics, charts, and counters in both public and admin views reflect authentic database records from `/api/v1/*`.
3. **Native Ergonomics & Security-First UX (`SEC-01`–`SEC-14`):**
   - Eliminate desktop wheel scroll-hijacking (`window.addEventListener('wheel', e.preventDefault())` in `src/app/page.tsx`) in favor of responsive native scrolling with `scroll-mt-24` anchor offsets.
   - Eliminate the blocking `InitializingScreen` boot overlay, simulated `coreTemp`/`systemLoad`/`HEAD /` ping timers, public `ADMIN` auth badge leak, and 10-click hidden admin redirect.

---

## 3. Complete Dual-Theme CSS Token System (`:root` & `.dark`)

To support Tailwind CSS opacity modifiers (e.g., `bg-primary/10`, `border-outline-variant/60`) across both themes without duplicating `dark:` classes on every element, define **RGB channel variables** (`R G B`) alongside **composite CSS custom properties** (shadows, glassmorphism, gradients) in `src/app/globals.css`.

### 3.1 Master Token Specification Table

| Token Purpose | CSS Variable (Composite) | Tailwind RGB Variable | `:root` (Light — Architectural Daylight) | `.dark` (Dark — Aetheric Precision) | Contrast / Usage Notes |
|---------------|--------------------------|-----------------------|------------------------------------------|-------------------------------------|------------------------|
| **Canvas Background** | `--bg-canvas` | `--c-background` | `#FAF9F6` (`250 249 246`) | `#07090E` (`7 9 14`) | Primary page `<body>` background |
| **Surface Lowest (Card)** | `--surface-lowest` | `--c-surface-lowest` | `#FFFFFF` (`255 255 255`) | `#0E131B` (`14 19 27`) | Elevated cards, drawers, tables, modals |
| **Surface Base** | `--surface-base` | `--c-surface` | `#F8FAFC` (`248 250 252`) | `#0B0F17` (`11 15 23`) | Admin sidebar, secondary section bands |
| **Surface Low (Well)** | `--surface-low` | `--c-surface-low` | `#F1F5F9` (`241 245 249`) | `#111722` (`17 23 34`) | Recessed form inputs, code blocks, metric wells |
| **Surface Container** | `--surface-container` | `--c-surface-container` | `#E9EEF5` (`233 238 245`) | `#161E2B` (`22 30 43`) | Chip backgrounds, inactive pill fills, hover rows |
| **Surface High** | `--surface-high` | `--c-surface-high` | `#E2E8F0` (`226 232 240`) | `#1E293B` (`30 41 59`) | Active subtle controls, skeleton bars |
| **Surface Highest** | `--surface-highest` | `--c-surface-highest` | `#CBD5E1` (`203 213 225`) | `#283548` (`40 53 72`) | Pressed neutral controls, scrollbar thumbs |
| **Text Primary** | `--text-primary` | `--c-on-surface` | `#0F172A` (`15 23 42`) | `#F1F5F9` (`241 245 249`) | >15:1 contrast on both light and dark surfaces |
| **Text Secondary** | `--text-secondary` | `--c-on-surface-variant` | `#475569` (`71 85 105`) | `#94A3B8` (`148 163 184`) | >7:1 (Light) / >6.5:1 (Dark) body & descriptions |
| **Text Muted** | `--text-muted` | `--c-outline` | `#64748B` (`100 116 139`) | `#64748B` (`100 116 139`) | Placeholders, timestamps, tertiary metadata |
| **Border Subtle** | `--border-subtle` | — | `rgba(15, 23, 42, 0.06)` | `rgba(255, 255, 255, 0.06)` | Section dividers, table row hairlines |
| **Border Default** | `--border-default` | `--c-outline-variant` | `#E2E8F0` (`226 232 240`) | `#1E293B` (`30 41 59`) | Standard `1px` card & input borders |
| **Border Strong** | `--border-strong` | — | `#CBD5E1` | `#334155` | Hovered neutral card borders |
| **Primary Accent** | `--accent-primary` | `--c-primary` | `#0284C7` (`2 132 199`) | `#06B6D4` (`6 182 212`) | Primary CTAs, active tabs, flagship badges, links |
| **Primary Hover** | `--accent-primary-hover` | `--c-primary-container` | `#0369A1` (`3 105 161`) | `#22D3EE` (`34 211 238`) | Button hover / active focus accent |
| **Text On Primary** | `--text-on-primary` | `--c-on-primary` | `#FFFFFF` (`255 255 255`) | `#061318` (`6 19 24`) | High-contrast label on solid primary CTA |
| **Secondary Accent** | `--accent-secondary` | `--c-secondary` | `#7C3AED` (`124 58 237`) | `#8B5CF6` (`139 92 246`) | Zanqir venture accents, AI/LLM tags, hackathon tier |
| **Secondary Hover** | `--accent-secondary-hover` | `--c-secondary-container`| `#6D28D9` (`109 40 217`) | `#A78BFA` (`167 139 250`) | Secondary interactive hover |
| **Text On Secondary** | `--text-on-secondary` | `--c-on-secondary` | `#FFFFFF` (`255 255 255`) | `#FFFFFF` (`255 255 255`) | Text on solid secondary badges/CTAs |
| **Status Success** | `--status-success` | `--c-success` | `#059669` (`5 150 105`) | `#10B981` (`16 185 129`) | Verified badges, active session dot, small/practice tier |
| **Status Success Soft** | `--status-success-bg` | — | `rgba(5, 150, 105, 0.10)` | `rgba(16, 185, 129, 0.14)` | Success alert & pill fill |
| **Status Warning** | `--status-warning` | `--c-warning` | `#D97706` (`217 119 6`) | `#F59E0B` (`245 158 11`) | Rate-limit notices, paused state, pending alerts |
| **Status Warning Soft** | `--status-warning-bg` | — | `rgba(217, 119, 6, 0.10)` | `rgba(245, 158, 11, 0.14)` | Warning banner fill |
| **Status Error** | `--status-error` | `--c-error` | `#DC2626` (`220 38 38`) | `#F87171` (`248 113 113`) | Form errors, delete actions, auth failures |
| **Status Error Soft** | `--status-error-bg` | `--c-error-container` | `#FEE2E2` (`254 226 226`) | `#451217` (`69 18 23`) | Error alert background |
| **Navbar Frosted Fill** | `--glass-nav-bg` | — | `rgba(250, 249, 246, 0.84)` | `rgba(7, 9, 14, 0.82)` | `backdrop-filter: blur(16px)` sticky header |
| **Glass Card Fill** | `--glass-card-bg` | — | `rgba(255, 255, 255, 0.88)` | `rgba(14, 19, 27, 0.76)` | `backdrop-filter: blur(16px)` hero/floating cards |
| **Glass Border** | `--glass-border` | — | `rgba(15, 23, 42, 0.08)` | `rgba(255, 255, 255, 0.09)` | Hairline glass perimeter |
| **Card Resting Shadow** | `--shadow-card` | — | `0 1px 3px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)` | `0 4px 20px rgba(0, 0, 0, 0.35)` | Subtle architectural elevation |
| **Card Hover Shadow** | `--shadow-card-hover` | — | `0 10px 28px -6px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(2, 132, 199, 0.06)` | `0 12px 32px -6px rgba(0, 0, 0, 0.55), 0 0 20px rgba(6, 182, 212, 0.10)` | Interactive card hover lift |
| **Modal / Drawer Shadow**| `--shadow-elevated` | — | `0 24px 48px -12px rgba(15, 23, 42, 0.16)` | `0 24px 56px -12px rgba(0, 0, 0, 0.75)` | Lightbox, Admin Drawer, Login Card |
| **Ambient Dot Matrix** | `--grid-dot-color` | — | `rgba(2, 132, 199, 0.09)` | `rgba(6, 182, 212, 0.11)` | `32px x 32px` radial dot grid background |

### 3.2 Ready-to-Paste `src/app/globals.css` Token Definition

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    color-scheme: light;

    /* RGB Channel Tokens for Tailwind <alpha-value> Support */
    --c-background: 250 249 246;         /* #FAF9F6 Warm Alabaster */
    --c-surface: 248 250 252;            /* #F8FAFC Cool Alabaster */
    --c-surface-lowest: 255 255 255;     /* #FFFFFF Pure Elevated Card */
    --c-surface-low: 241 245 249;        /* #F1F5F9 Recessed Input / Well */
    --c-surface-container: 233 238 245;  /* #E9EEF5 Chip / Hover Row */
    --c-surface-high: 226 232 240;       /* #E2E8F0 Active Neutral */
    --c-surface-highest: 203 213 225;    /* #CBD5E1 Strong Neutral */

    --c-on-surface: 15 23 42;            /* #0F172A Deep Slate Ink */
    --c-on-surface-variant: 71 85 105;   /* #475569 Slate Secondary */
    --c-outline: 100 116 139;            /* #64748B Muted Metadata */
    --c-outline-variant: 226 232 240;    /* #E2E8F0 Architectural 1px Border */

    --c-primary: 2 132 199;              /* #0284C7 Ocean Cyan-Blue */
    --c-primary-container: 3 105 161;    /* #0369A1 Deep Ocean Hover */
    --c-primary-fixed: 2 132 199;        /* #0284C7 Backwards-Compat Alias */
    --c-on-primary: 255 255 255;         /* #FFFFFF */
    --c-on-primary-fixed: 255 255 255;   /* #FFFFFF */

    --c-secondary: 124 58 237;           /* #7C3AED Deep Royal Violet */
    --c-secondary-container: 109 40 217; /* #6D28D9 */
    --c-on-secondary: 255 255 255;       /* #FFFFFF */
    --c-tertiary: 14 116 144;            /* #0E7490 Deep Teal Accent */

    --c-success: 5 150 105;              /* #059669 */
    --c-warning: 217 119 6;              /* #D97706 */
    --c-error: 220 38 38;                /* #DC2626 */
    --c-error-container: 254 226 226;    /* #FEE2E2 */

    /* Composite Tokens */
    --bg-canvas: #FAF9F6;
    --surface-lowest: #FFFFFF;
    --surface-base: #F8FAFC;
    --surface-low: #F1F5F9;
    --surface-container: #E9EEF5;
    --border-subtle: rgba(15, 23, 42, 0.06);
    --border-default: #E2E8F0;
    --border-strong: #CBD5E1;
    --border-accent: rgba(2, 132, 199, 0.45);
    --ring-focus: rgba(2, 132, 199, 0.18);

    --glass-nav-bg: rgba(250, 249, 246, 0.84);
    --glass-card-bg: rgba(255, 255, 255, 0.88);
    --glass-border: rgba(15, 23, 42, 0.08);
    --glass-blur: 16px;

    --shadow-card: 0 1px 3px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03);
    --shadow-card-hover: 0 10px 28px -6px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(2, 132, 199, 0.06);
    --shadow-elevated: 0 24px 48px -12px rgba(15, 23, 42, 0.16);
    --grid-dot-color: rgba(2, 132, 199, 0.09);

    /* Recharts Dynamic Palette */
    --chart-primary: #0284C7;
    --chart-secondary: #7C3AED;
    --chart-grid: #E2E8F0;
    --chart-axis: #64748B;
    --chart-tooltip-bg: #FFFFFF;
    --chart-tooltip-border: #E2E8F0;
  }

  .dark {
    color-scheme: dark;

    /* RGB Channel Tokens for Tailwind <alpha-value> Support */
    --c-background: 7 9 14;              /* #07090E Deep Obsidian Canvas */
    --c-surface: 11 15 23;               /* #0B0F17 Sidebar / Secondary Band */
    --c-surface-lowest: 14 19 27;        /* #0E131B Elevated Slate Card */
    --c-surface-low: 17 23 34;           /* #111722 Recessed Input / Well */
    --c-surface-container: 22 30 43;     /* #161E2B Chip / Hover Row */
    --c-surface-high: 30 41 59;          /* #1E293B Active Neutral */
    --c-surface-highest: 40 53 72;       /* #283548 Strong Neutral */

    --c-on-surface: 241 245 249;         /* #F1F5F9 Crisp Off-White Ink */
    --c-on-surface-variant: 148 163 184; /* #94A3B8 Cool Slate Secondary */
    --c-outline: 100 116 139;            /* #64748B Muted Metadata */
    --c-outline-variant: 30 41 59;       /* #1E293B Architectural 1px Border */

    --c-primary: 6 182 212;              /* #06B6D4 Electric Cyan-Teal */
    --c-primary-container: 34 211 238;   /* #22D3EE Luminous Cyan Hover */
    --c-primary-fixed: 6 182 212;        /* #06B6D4 Backwards-Compat Alias */
    --c-on-primary: 6 19 24;             /* #061318 High-Contrast Dark Ink */
    --c-on-primary-fixed: 6 19 24;       /* #061318 */

    --c-secondary: 139 92 246;           /* #8B5CF6 Luminous Royal Violet */
    --c-secondary-container: 167 139 250;/* #A78BFA */
    --c-on-secondary: 255 255 255;       /* #FFFFFF */
    --c-tertiary: 56 189 248;            /* #38BDF8 Sky Cyan Accent */

    --c-success: 16 185 129;             /* #10B981 */
    --c-warning: 245 158 11;             /* #F59E0B */
    --c-error: 248 113 113;              /* #F87171 */
    --c-error-container: 69 18 23;       /* #451217 */

    /* Composite Tokens */
    --bg-canvas: #07090E;
    --surface-lowest: #0E131B;
    --surface-base: #0B0F17;
    --surface-low: #111722;
    --surface-container: #161E2B;
    --border-subtle: rgba(255, 255, 255, 0.06);
    --border-default: rgba(255, 255, 255, 0.09);
    --border-strong: rgba(255, 255, 255, 0.16);
    --border-accent: rgba(6, 182, 212, 0.45);
    --ring-focus: rgba(6, 182, 212, 0.22);

    --glass-nav-bg: rgba(7, 9, 14, 0.82);
    --glass-card-bg: rgba(14, 19, 27, 0.76);
    --glass-border: rgba(255, 255, 255, 0.09);
    --glass-blur: 16px;

    --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.35);
    --shadow-card-hover: 0 12px 32px -6px rgba(0, 0, 0, 0.55), 0 0 20px rgba(6, 182, 212, 0.10);
    --shadow-elevated: 0 24px 56px -12px rgba(0, 0, 0, 0.75);
    --grid-dot-color: rgba(6, 182, 212, 0.11);

    /* Recharts Dynamic Palette */
    --chart-primary: #06B6D4;
    --chart-secondary: #8B5CF6;
    --chart-grid: #1E293B;
    --chart-axis: #94A3B8;
    --chart-tooltip-bg: #0E131B;
    --chart-tooltip-border: #1E293B;
  }

  html {
    scroll-behavior: smooth;
  }

  body {
    background-color: rgb(var(--c-background));
    color: rgb(var(--c-on-surface));
    font-family: var(--font-inter), system-ui, -apple-system, sans-serif;
    overflow-x: hidden;
    transition: background-color 200ms ease, color 200ms ease;
  }

  h1, h2, h3, h4, h5, h6 {
    font-family: var(--font-jakarta), system-ui, -apple-system, sans-serif;
    letter-spacing: -0.02em;
  }
}
```

### 3.3 `tailwind.config.js` Semantic Variable Mapping

Map Tailwind semantic color tokens to the RGB CSS variables so every utility (`bg-surface-lowest`, `text-on-surface`, `border-outline-variant`, `bg-primary/10`, `text-secondary`, etc.) automatically adapts to Light and Dark mode:

```js
colors: {
  /* Ergonomic Semantic Tokens (Primary Wave 2 Frontend & Admin Kit) */
  canvas: "rgb(var(--c-background) / <alpha-value>)",
  surface: "rgb(var(--c-surface) / <alpha-value>)",
  "surface-raised": "rgb(var(--c-surface-lowest) / <alpha-value>)",
  recessed: "rgb(var(--c-surface-low) / <alpha-value>)",
  ink: "rgb(var(--c-on-surface) / <alpha-value>)",
  body: "rgb(var(--c-on-surface-variant) / <alpha-value>)",
  muted: "rgb(var(--c-outline) / <alpha-value>)",
  line: "rgb(var(--c-outline-variant) / <alpha-value>)",
  primary: "rgb(var(--c-primary) / <alpha-value>)",
  secondary: "rgb(var(--c-secondary) / <alpha-value>)",
  tertiary: "rgb(var(--c-tertiary) / <alpha-value>)",
  success: "rgb(var(--c-success) / <alpha-value>)",
  warning: "rgb(var(--c-warning) / <alpha-value>)",
  danger: "rgb(var(--c-error) / <alpha-value>)",

  /* Stitch / Material Semantic Aliases (Full Compatibility) */
  background: "rgb(var(--c-background) / <alpha-value>)",
  "surface-container-lowest": "rgb(var(--c-surface-lowest) / <alpha-value>)",
  "surface-container-low": "rgb(var(--c-surface-low) / <alpha-value>)",
  "surface-container": "rgb(var(--c-surface-container) / <alpha-value>)",
  "surface-container-high": "rgb(var(--c-surface-high) / <alpha-value>)",
  "surface-container-highest": "rgb(var(--c-surface-highest) / <alpha-value>)",
  "on-surface": "rgb(var(--c-on-surface) / <alpha-value>)",
  "on-surface-variant": "rgb(var(--c-on-surface-variant) / <alpha-value>)",
  outline: "rgb(var(--c-outline) / <alpha-value>)",
  "outline-variant": "rgb(var(--c-outline-variant) / <alpha-value>)",
  "primary-container": "rgb(var(--c-primary-container) / <alpha-value>)",
  "primary-fixed": "rgb(var(--c-primary-fixed) / <alpha-value>)",
  "on-primary": "rgb(var(--c-on-primary) / <alpha-value>)",
  "on-primary-fixed": "rgb(var(--c-on-primary-fixed) / <alpha-value>)",
  "secondary-container": "rgb(var(--c-secondary-container) / <alpha-value>)",
  "on-secondary": "rgb(var(--c-on-secondary) / <alpha-value>)",
  error: "rgb(var(--c-error) / <alpha-value>)",
  "error-container": "rgb(var(--c-error-container) / <alpha-value>)",
}
```

### 3.4 Theme Persistence & Hydration Architecture (`ThemeProvider`)

- **Storage Key:** `localStorage.getItem('ds-theme')` with allowed values `'dark' | 'light'`.
- **Default Resolution Order:**
  1. Explicit user preference in `localStorage.getItem('ds-theme')` (validated strictly against `'dark' | 'light'`).
  2. System preference `window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'` (defaults to `'dark'` on SSR initial class if unset, with `suppressHydrationWarning` on `<html lang="en">`).
- **Context API (`src/components/theme/ThemeProvider.tsx` & `ThemeToggle.tsx`):**
  - Exposes `{ theme: 'dark' | 'light', toggleTheme: () => void, setTheme: (t: 'dark' | 'light') => void }`.
  - Updates `document.documentElement.classList.toggle('dark', theme === 'dark')` and persists to `localStorage` (`ds-theme`).
  - Shared seamlessly across public routes (`/`, `/archive`, `/zanqir`), `/login`, and `/admin`.

---

## 4. Typography, Spacing, Radii & Motion System

### 4.1 Google Fonts Pairing (`next/font/google`)

Load three variable fonts via `next/font/google` in `src/app/layout.tsx` (self-hosted at build time by Next.js, eliminating external Google Font CSS requests and simplifying `Content-Security-Policy` `font-src 'self'`!):

| Role | Font Family | CSS Variable | Weights | Character & Usage |
|------|-------------|--------------|---------|-------------------|
| **Display & Headlines** | `Plus Jakarta Sans` | `--font-jakarta` | `500, 600, 700, 800` | Crisp geometric authority for hero titles, section headers, KPI figures, and card titles |
| **Body & UI Controls** | `Inter` | `--font-inter` | `400, 500, 600, 700` | Neutral editorial legibility for research descriptions, tables, drawers, and form inputs |
| **Technical & Telemetry** | `JetBrains Mono` | `--font-mono` | `400, 500, 600, 700` | Tabular numerals (`tabular-nums`), dates, phase indices (`01`–`04`), tech stack tags, URLs |

*(Iconography Note: `lucide-react` `^0.395.0` is already installed in `package.json`. Prefer `lucide-react` SVG icons across all rebuilt components for crisp `1.75px` stroke precision, zero font-flash, and strict CSP compliance.)*

### 4.2 Type Scale Specification

| Token Name | Desktop Size / Line-Height | Mobile Size / Line-Height | Font Family | Weight | Tracking | Primary Usage |
|------------|----------------------------|---------------------------|-------------|--------|----------|---------------|
| `display-xl` | `64px / 68px` (`4rem`) | `40px / 44px` (`2.5rem`) | `Plus Jakarta Sans` | `800` | `-0.03em` | Homepage Hero Name (`DEEPINDER SINGH`) |
| `display-lg` | `48px / 56px` (`3rem`) | `32px / 40px` (`2rem`) | `Plus Jakarta Sans` | `700` | `-0.025em` | `/archive` and `/zanqir` Hero Headlines |
| `headline-lg` | `36px / 44px` (`2.25rem`) | `28px / 36px` (`1.75rem`) | `Plus Jakarta Sans` | `700` | `-0.02em` | Major Section Headings (`Core Expertise Matrix`, etc.) |
| `headline-md` | `24px / 32px` (`1.5rem`) | `20px / 28px` (`1.25rem`) | `Plus Jakarta Sans` | `700` | `-0.015em` | Flagship Project Titles, Admin Header, KPI Values |
| `headline-sm` | `20px / 28px` (`1.25rem`) | `18px / 26px` (`1.125rem`) | `Plus Jakarta Sans` | `600` | `-0.01em` | Bento Card Titles, Timeline Detail Title, Drawer Header |
| `title-md` | `16px / 24px` (`1rem`) | `16px / 24px` (`1rem`) | `Plus Jakarta Sans` | `600` | `-0.005em` | Table Row Primary Titles, Credential Card Titles |
| `body-lg` | `18px / 28px` (`1.125rem`) | `16px / 26px` (`1rem`) | `Inter` | `400` | `0em` | Hero & Venture Lead Paragraphs |
| `body-md` | `15px / 24px` (`0.9375rem`)| `14px / 22px` (`0.875rem`)| `Inter` | `400` | `0em` | Card Summaries, Timeline Descriptions, Form Inputs |
| `label-lg` | `14px / 20px` (`0.875rem`) | `14px / 20px` (`0.875rem`) | `Inter` | `600` | `0.01em` | Primary/Secondary Buttons, Navbar Links, Sidebar Tabs |
| `label-md` | `12px / 16px` (`0.75rem`) | `12px / 16px` (`0.75rem`) | `Inter` | `600` | `0.04em` | Form Labels, Filter Pills, Table Column Headers |
| `mono-xs` | `11px / 16px` (`0.6875rem`)| `11px / 16px` (`0.6875rem`)| `JetBrains Mono` | `600` | `0.06em` | Eyebrow Section Tags, Tech Stack Chips, Dates, Status Badges |

### 4.3 Spacing, Grid & Border Radii (`ROUND_TWELVE`)

- **Public Container Grid:** `max-w-7xl` (`1280px`) centered container with `px-4 sm:px-6 lg:px-8` horizontal padding and `12`-column CSS grid (`gap-6 lg:gap-8`).
- **Section Rhythm:** `py-20 lg:py-24` separated by `1px solid var(--border-subtle)` horizontal architectural hairlines (`scroll-mt-20` on anchored `<section id="...">` targets).
- **Admin Command Canvas:** Fixed `w-64` (`256px`) left sidebar on `lg+` (`hidden lg:flex`, with slide-over sheet on mobile) + `flex-1 min-w-0` scrollable main pane (`max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6`).
- **Border Radius Scale:**
  - Tech chips & compact tags: `6px` (`rounded-md`)
  - Status & filter pills: `9999px` (`rounded-full`)
  - Buttons, inputs, selects, icon boxes: `8px`–`10px` (`rounded-lg`)
  - Standard cards, KPI tiles, table wrappers: `12px` (`rounded-xl`)
  - Hero Profile Card, Featured Showcase, Zanqir Hero, Modals: `16px` (`rounded-2xl`)

### 4.4 Motion & Micro-Interaction Rules

1. **Architectural Surface Recipe (`.arch-card`):**
   - Background: `bg-surface-container-lowest` (`#FFFFFF` Light / `#0E131B` Dark)
   - Border: `1px solid var(--border-default)`
   - Shadow: `shadow-[var(--shadow-card)]`
   - Hover state (interactive cards only): `transition-all duration-200 ease-out hover:border-primary/45 hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5`
   - *Remove* the legacy `skewX(-25deg)` white-flash sweep (`glass-card::before`) and `.scanlines` overlay from `globals.css`.
2. **Tactile Controls:**
   - Primary Button: `bg-primary text-on-primary font-semibold rounded-lg px-5 py-2.5 shadow-sm hover:bg-primary-container active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background`
   - Secondary Button: `bg-surface-container-lowest text-on-surface border border-outline-variant font-semibold rounded-lg px-5 py-2.5 hover:bg-surface-container-low hover:border-primary/40 active:scale-[0.98] transition-all duration-150`
3. **Reduced Motion Compliance:**
   - Wrap all transforms, marquee animations, and pulsing dots in `@media (prefers-reduced-motion: reduce) { *, ::before, ::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }`.

---

## 5. Exact Component & Page-by-Page Implementation Blueprints

### 5.1 Route-Aware Navigation Bar (`src/components/Navbar.tsx`)

**Route Visibility Rule:**
- Render the public sticky `Navbar` on `/`, `/archive`, and `/zanqir`.
- **Suppress** the public `Navbar` on `/admin` (which uses its own full-viewport SaaS sidebar + sticky top app bar) and `/login` (which renders a minimal distraction-free header with `← Back to Portfolio` and `ThemeToggle`). Check `usePathname()` at the top of `Navbar`: `if (pathname?.startsWith('/admin') || pathname === '/login') return null;`.

**Desktop & Mobile Structure (`h-16 md:h-20`, `sticky top-0 z-50`):**
- **Surface:** `style={{ backgroundColor: 'var(--glass-nav-bg)', backdropFilter: 'blur(16px)' }}` + `border-b border-outline-variant/70`.
- **Left (Brand Identity):**
  - `DS` Monogram Badge: `w-9 h-9 rounded-lg bg-primary/12 border border-primary/30 text-primary font-extrabold text-sm flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors`.
  - Wordmark Stack:
    - Line 1: `Deepinder Singh` (`font-bold text-base tracking-tight text-on-surface`)
    - Line 2: `AI Researcher • Zanqir` (`font-mono text-[10px] uppercase tracking-wider text-on-surface-variant hidden sm:block`)
- **Center Navigation (`hidden lg:flex items-center gap-1`):**
  - Links:
    1. `Research` → `/#about`
    2. `Expertise` → `/#skills`
    3. `Timeline` → `/#experience`
    4. `Projects` → `/archive` *(active state when `pathname === '/archive'`: `text-primary bg-primary/10 font-semibold`)*
    5. `Zanqir` → `/zanqir` *(active state when `pathname === '/zanqir'`: `text-secondary bg-secondary/10 font-semibold`)*
    6. `Resume` → `https://deepindersinghresume.netlify.app/` (`target="_blank" rel="noopener noreferrer"`, trailing subtle `ArrowUpRight` `13px` icon)
- **Right Trailing Controls:**
  1. **Dual-Theme Toggle Button (`ThemeToggle`):**
     - `h-9 px-3 rounded-full bg-surface-container/70 border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary/40 flex items-center gap-1.5 text-xs font-medium transition-all`
     - Displays `Sun` icon + `"Light"` (or compact icon pill) when in Dark mode, and `Moon` icon + `"Dark"` when in Light mode, with `aria-label="Toggle color theme"`.
  2. **Primary CTA:** `Initiate Contact` → `/#contact` (`px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold tracking-wide`).
  3. **Mobile Hamburger Toggle (`lg:hidden`):** Opens a clean frosted dropdown drawer containing all 6 links, the Theme Toggle row, and full-width `Initiate Contact` CTA.

---

### 5.2 Portfolio Home (`src/app/page.tsx`)

**Data & Analytics Binding:**
- On mount:
  1. Fetch `GET /api/v1/portfolio` (`{ data: PortfolioBundle }`) in a single request instead of 4 separate browser-to-Supabase calls.
  2. Fire non-blocking `POST /api/v1/analytics/page-view` with `{ page_path: "/", visitor_id }`.
- **Decommission Legacy Anti-Patterns:**
  - Remove `InitializingScreen`, `handleSecretClick` (10-click `/admin` redirect), `supabase.auth.getSession()` public HUD polling (`SEC-13`), `measurePing` `HEAD /` polling (`SEC-14`), simulated `coreTemp`/`systemLoad` timers, and the desktop `wheel` event interceptor.
  - Keep background ambiance lightweight: subtle static radial dot-grid (`--grid-dot-color`) + soft top-right primary radial glow (`bg-primary/8 blur-3xl`), or theme-aware subtle canvas particles that respect `prefers-reduced-motion` and light/dark contrast.

**Section-by-Section Blueprint:**

1. **Hero Section (`#hero`, `pt-12 pb-20 lg:pt-20 lg:pb-28`):**
   - **Grid:** `grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center`.
   - **Left Column (`lg:col-span-7 space-y-6`):**
     - Eyebrow Pill: `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary font-mono text-[11px] font-semibold uppercase tracking-wider` → `● AI & DATA SCIENCE RESEARCHER • FOUNDER & CEO AT ZANQIR`.
     - Display Headline (`h1`, `display-xl`):
       ```tsx
       <h1>
         DEEPINDER <span className="text-primary">SINGH</span>
       </h1>
       ```
     - Editorial Thesis (`body-lg text-on-surface-variant max-w-2xl`):
       *"Architecting resilient machine learning systems, cognitive compute infrastructure, and applied deep learning research. Leading technical strategy as Founder & CEO at Zanqir Systems while pursuing B.Tech AI & Data Science research at CGC Jhanjeri."*
     - Action Row (`flex flex-wrap gap-3.5 pt-2`):
       - Primary CTA: `Initiate Contact` (`/#contact` with `ArrowRight` icon)
       - Secondary CTA: `Explore Archive` (`/archive` with `FolderGit2` icon)
       - Tertiary Ghost Link: `Zanqir Venture →` (`/zanqir`)
   - **Right Column — Founder & Systems Profile Card (`lg:col-span-5`):**
     - Container: `rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-card)] p-6 sm:p-7 space-y-5 relative overflow-hidden`.
     - **Header Row:**
       - Avatar (`w-16 h-16 rounded-xl overflow-hidden border border-primary/30 bg-surface-container shrink-0`): Renders `<img src={safeUrl(profile?.avatar_url)} alt={profile?.name || 'Deepinder Singh'} />` when `profile?.avatar_url` is a valid `http(s)` URL; otherwise renders clean architectural `DS` monogram tile (no hardcoded external fallback URL required, though existing DB `profile.avatar_url` loads automatically!).
       - Name & Role: `profile?.name || 'Deepinder Singh'` + verified badge icon + `"Systems Architect & AI Researcher"`.
     - **Verified Affiliations Block (`border-y border-outline-variant/70 py-4 space-y-2.5 text-xs`):**
       - `Zanqir Systems` — `Founder & CEO`
       - `CGC Jhanjeri` — `B.Tech AI & Data Science`
       - `Capgemini` — `Campus Ambassador`
     - **Live Registry Summary Tiles (`grid-cols-3 gap-2.5`):**
       - Derived strictly from `PortfolioBundle` arrays (shows skeleton shimmer while `loading === true`, and real counts `0`, `1`, `2`... once loaded):
         - `Projects`: `bundle.projects.length`
         - `Credentials`: `bundle.certifications.length`
         - `Honors`: `bundle.achievements.length`
     - **Core Stack Focus Chips:** Compact mono pills (`Python`, `PyTorch`, `Rust / Axum`, `TypeScript / Next.js`, `SQL`, `Power BI & Tableau`).

2. **Research & Executive Identity (`#about`, `py-20 border-t border-outline-variant/60`):**
   - **Grid:** `grid-cols-1 lg:grid-cols-12 gap-10 items-center`.
   - **Left (`lg:col-span-5`):** Architectural portrait card (`aspect-[4/5] max-w-sm mx-auto rounded-2xl overflow-hidden bg-surface-container-lowest border border-outline-variant p-2 shadow-[var(--shadow-card)]`) displaying `safeUrl(profile?.avatar_url)` (or structured monogram portrait placeholder if `profile` row is `null`) with subtle `16px` L-bracket corner accents in `border-primary`.
   - **Right (`lg:col-span-7 space-y-5`):**
     - Eyebrow: `RESEARCH & LEADERSHIP`
     - Heading (`headline-lg`): `Bridging Applied AI Research & Venture Execution`
     - Narrative prose detailing Deepinder Singh's work across neural architectures, data science analytics, enterprise campus leadership (Capgemini), and founding Zanqir Systems.
     - Two structured Pillar Cards (`grid-cols-1 sm:grid-cols-2 gap-4`):
       1. `Academic Research` — *B.Tech AI & Data Science @ CGC Jhanjeri*
       2. `Venture Leadership` — *Founder & CEO @ Zanqir Systems*

3. **Core Expertise Matrix (`#skills`, `py-20 border-t border-outline-variant/60`):**
   - **Grid:** 4-card architectural Bento Grid (`grid-cols-1 md:grid-cols-2 gap-6`).
   - **Cards:**
     1. **Systems & Full-Stack Engineering** (`Terminal` icon, `primary` accent): `Python`, `C / C++`, `Rust (Axum)`, `TypeScript / Next.js`, `Node.js`, `SQL / PostgreSQL`.
     2. **Deep Learning & Applied AI** (`BrainCircuit` icon, `secondary` accent): `Deep Neural Networks`, `PyTorch & TensorFlow`, `LLM Orchestration & APIs`, `Model Deployment`.
     3. **Data Science & Business Intelligence** (`BarChart3` icon, `primary` accent): `Pandas & NumPy`, `Power BI`, `Tableau`, `Predictive Modeling & EDA`.
     4. **Venture Execution & Technical Strategy** (`Rocket` icon, `secondary` accent): `0-to-1 Product Architecture`, `Cross-Functional Team Leadership`, `Technical Public Speaking`, `Agile Execution`.

4. **Operational Timeline (`#experience`, `py-20 border-t border-outline-variant/60`):**
   - **Data Source:** `bundle.timeline` (`TimelineEvent[]`, ordered by `order_index ASC`).
   - **When `timeline.length > 0`:**
     - Top selector strip: Responsive horizontal grid/scroll of milestone buttons (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`). Each button shows `01`, `02`... (`String(idx + 1).padStart(2, '0')` in `font-mono text-xs text-primary`), `item.company` (`font-bold text-on-surface`), and `item.role` (`text-xs text-on-surface-variant`). Active button uses `border-primary bg-primary/8 shadow-sm`.
     - Active Detail Panel below (`rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 sm:p-8`): Shows role badge, company title, full `item.description`, and `Milestone {activeIndex + 1} of {timeline.length}` mono chip.
   - **When `timeline.length === 0` (Zero-Dummy Empty State):**
     - Render `<EmptyStateCard icon={GitCommitHorizontal} title="No operational timeline milestones yet" description="Timeline records added in Admin Studio will appear here in chronological sequence." />`.

5. **Competitive Achievements (`#achievements`, `py-20 border-t border-outline-variant/60`):**
   - **Data Source:** `bundle.achievements` (`Achievement[]`, ordered by `date DESC`).
   - **When `achievements.length > 0`:**
     - `grid-cols-1 md:grid-cols-2 gap-6`.
     - Each card (`rounded-xl bg-surface-container-lowest border border-outline-variant p-6 flex items-start gap-4 hover:border-primary/40 transition-all`):
       - Leading `48x48` icon/thumbnail box (renders `safeUrl(ach.image_url)` if provided, else `Trophy` icon in `bg-primary/10 text-primary`).
       - `ach.date` in `font-mono text-xs text-primary`, `ach.title` (`headline-sm`), and `ach.description` (`body-md text-on-surface-variant`).
   - **When `achievements.length === 0` (Zero-Dummy Empty State):**
     - Render `<EmptyStateCard icon={Trophy} title="No achievements published yet" description="Verified competition honors and distinctions will populate automatically once recorded." />`.

6. **Featured Flagship Projects (`#projects`, `py-20 border-t border-outline-variant/60`):**
   - **Data Source:** `const featuredProjects = bundle.projects.filter(p => p.featured);`
   - **When `featuredProjects.length > 0`:**
     - Section header with slide counter (`01 / 0N`), Previous/Next circular buttons, and `View All Projects →` (`/archive`) link.
     - 12-column showcase card (`rounded-2xl bg-surface-container-lowest border border-outline-variant overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[var(--shadow-card)]`):
       - Media column (`lg:col-span-7 bg-surface-container-low relative min-h-[280px] lg:min-h-[380px]`): Validated `<img src={safeUrl(project.image_url)} />` (or sleek architectural blueprint fallback icon if URL invalid), category badge overlay (`Flagship Build` / `Hackathon Sprint` / `Small Build`).
       - Content column (`lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between`): `project.title`, `project.description`, `project.tech_stack` mono chips, and validated action buttons (`Live Demo` if `safeUrl(project.live_url)`, `GitHub Repository` if `safeUrl(project.github_url)`). Clicking outbound links or card triggers `POST /api/v1/analytics/project-view` with `{ project_id: project.id, visitor_id }`.
   - **When `featuredProjects.length === 0` (Zero-Dummy Empty State):**
     - Render `<EmptyStateCard icon={Layers} title="No featured flagship projects highlighted" description={bundle.projects.length > 0 ? "Explore all published engineering builds in the Archive." : "Projects marked as Featured in Admin Studio will showcase here."} actionHref="/archive" actionLabel="Open Engineering Archive" />`.

7. **Direct Transmission / Contact (`#contact`, `py-20 border-t border-outline-variant/60`) & Footer:**
   - **Grid:** `grid-cols-1 lg:grid-cols-12 gap-10`.
   - **Left (`lg:col-span-5 space-y-5`):**
     - Heading: `Initiate Contact`
     - Direct Info Cards (`rounded-xl bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5`):
       1. Email: `singdeepinder416@gmail.com` (`mailto:singdeepinder416@gmail.com`)
       2. Operational Base: `Mohali / Chandigarh, India • Global Remote`
       3. Status: `Open for AI Research & Venture Collaborations` (emerald pulse dot)
   - **Right (`lg:col-span-7`):**
     - Form card (`rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 sm:p-8 space-y-5`) submitting to `POST /api/v1/contact`:
       - Inputs: `name` (`required`, max `120`), `email` (`type="email"`, `required`, max `254`), `subject` (optional, max `200`), `message` (`rows={4}`, `required`, max `5000`).
       - **Honeypot Input (`SEC-08`):**
         ```tsx
         <div className="sr-only" aria-hidden="true">
           <label htmlFor="contact-website">Website</label>
           <input
             id="contact-website"
             name="website"
             type="text"
             tabIndex={-1}
             autoComplete="off"
             value={website}
             onChange={(e) => setWebsite(e.target.value)}
           />
         </div>
         ```
       - Status banner: emerald success alert on `201`, amber warning with `Retry-After` seconds on `429 RATE_LIMITED`, red validation alert on `400` (`error.message`).
   - **Footer:** Clean architectural single-bar footer with `DS` monogram, copyright, navigation links, and validated external social links (`LinkedIn`, `GitHub`, `HackerRank`, `YouTube`, `Instagram` with `rel="noopener noreferrer"`).

---

### 5.3 Engineering Archive, Certifications & Media Gallery (`src/app/archive/page.tsx`)

**Data & Analytics Binding:**
- Fetch `GET /api/v1/portfolio` (or `Promise.all` on `/api/v1/projects`, `/api/v1/certifications`, `/api/v1/gallery`) and fire `POST /api/v1/analytics/page-view` (`page_path: "/archive"`).
- **Strict Cleanup (`SEC-11`, `SEC-12`):**
  - Delete `defaultProjects` and `defaultCertifications` completely.
  - Delete `localStorage.getItem('ds_project_categories')` override logic; trust `project.category` from the Rust API (`'flagship' | 'hackathon' | 'small' | null`).
  - **Never** overwrite `cert.created_at` with `'ai' | 'cloud' | 'web-dev'`. Use a pure helper function `getCertDomain(cert: Certification): 'ai' | 'cloud' | 'web-dev'` for client-side filtering and badge display while keeping `cert.created_at` untouched.

**Page Sections:**

1. **Archive Header:**
   - Eyebrow badge: `SYSTEM ARCHIVE`
   - Title (`display-lg`): `Engineering Archive & Credentials`
   - Subtitle: *"Production architectures, hackathon sprint prototypes, experimental builds, verified technical certifications, and media artifacts."*

2. **Projects Repository (`#projects`):**
   - **Filter Pill Bar:**
     - `All Projects ({projects.length})`
     - `Flagship Builds ({flagship.length})` — Primary Cyan accent
     - `Hackathon Sprints ({hackathon.length})` — Secondary Violet accent
     - `Small & Practice ({small.length})` — Success Emerald accent
   - **Category Grouping:**
     - **Flagship Builds (`grid-cols-1 lg:grid-cols-2 gap-8`):** Prominent cards with `aspect-[16/10]` preview image, `Flagship Build` pill, title (`headline-md`), full summary, tech stack mono tags, and footer bar with validated `Live Demo` & `GitHub` links.
     - **Hackathon Sprints (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`):** Structured sprint cards with `aspect-video` image, violet `Hackathon Sprint` badge, 3-line description clamp, tech tags, and links.
     - **Small & Practice (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`):** Compact cards with emerald `Small & Practice` badge.
   - **Empty States:**
     - If `projects.length === 0`: Full-width architectural empty state (`"No projects published in repository yet."`).
     - If a specific category filter is selected and has `0` items: Category empty state with `"Show All Projects"` reset button. When `"All Projects"` is active and `projects.length > 0`, hide empty sub-tiers cleanly rather than showing broken empty rows, or show a subtle 1-line tier empty note.

3. **Validated Certifications (`#certifications`):**
   - **Toolbar:** Search input (`Search title or issuer...`), Domain Filter Pills (`All`, `AI & ML`, `Cloud`, `Web & Systems`), and View Mode Toggle (`Grid` vs `Carousel`, defaulting to `Grid` on mobile / reduced-motion and toggleable on desktop).
   - **Cards:** `rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden cursor-pointer hover:border-primary/50 transition-all` showing `h-48` certificate preview, computed domain badge, `issue_date` (`font-mono`), `cert.title`, and `cert.issuer` with verified icon.
   - **Certificate Lightbox Modal:** Accessible modal (`role="dialog" aria-modal="true"`, Escape-key & backdrop close) displaying full `object-contain` certificate image, title, issuer, issue date, and validated `Verify Credential` button (`safeUrl(cert.certificate_url)`).
   - **Empty State:** Shown when `certifications.length === 0` or search/filter returns `0` matches (with `"Clear filters"` action).

4. **Visual Media & Event Gallery (`#gallery` — Bound to `GET /api/v1/gallery`):**
   - Surfaces `GalleryItem[]` (`title`, `category`, `description`, `image_url`).
   - Category filter pills dynamically computed from `Array.from(new Set(gallery.map(g => g.category).filter(Boolean)))`.
   - `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6` `aspect-video` cards with subtle hover zoom, category chip, title, optional description, and click-to-expand lightbox.
   - **Empty State:** Clean architectural empty state if `gallery.length === 0` (*"No media artifacts uploaded to gallery yet."*).

---

### 5.4 Zanqir Venture Showcase (`src/app/zanqir/page.tsx`)

**Layout & Theme Upgrade:**
- Replace the legacy fixed left `w-64` fake app sidebar (which had dead `#dashboard`, `#nexus`, `#terminal`, `#settings` links) with a clean, executive, full-width `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 space-y-24` venture microsite layout that works identically in **Light Mode** and **Dark Mode**.
- Track page view via `POST /api/v1/analytics/page-view` (`page_path: "/zanqir"`).

**Section Structure:**
1. **Venture Hero:**
   - Badge: `ZANQIR VENTURES • COGNITIVE COMPUTE` (`bg-secondary/10 border-secondary/30 text-secondary`).
   - Headline (`display-lg`): `Zanqir: Cognitive Compute & Distributed Intelligence`
   - Lead Copy: *"Revolutionizing human-AI interaction through low-latency neural telemetry, distributed inference fabrics, and autonomous workflow orchestration."*
   - CTAs: `Request Private Beta Access` (`#beta`, primary CTA) + `Architecture Overview` (`#technologies`, secondary button).
   - Visual Preview Frame: Elevated architectural card (`rounded-2xl bg-surface-container-lowest border border-outline-variant p-3 shadow-[var(--shadow-elevated)]`) framing the venture system preview without fixed dark-only borders.
2. **Core Technologies 5-Card Bento Grid (`#technologies`):**
   - `grid-cols-1 md:grid-cols-3 gap-6`:
     - `Synaptic Bridge V2` (`md:col-span-2`, primary cyan accent)
     - `Nexus Grid` (`md:col-span-1`, secondary violet accent)
     - `Void Terminal`, `Guardian Protocol`, `Orbit Deploy` (3 equal bottom cards)
   - All cards use `bg-surface-container-lowest border border-outline-variant` so Light Mode renders crisp white cards on warm alabaster and Dark Mode renders deep slate cards on obsidian.
3. **Interface Blueprints Carousel (`#blueprints`):**
   - `16:9` interactive frame with accessible `Previous` / `Next` buttons, slide index pills (`01`–`03`), title, and architectural caption bar.
4. **Private Beta Waitlist (`#beta`):**
   - Elevated callout card (`rounded-2xl bg-surface-container-lowest border border-secondary/30 p-8 md:p-12 text-center max-w-4xl mx-auto`).
   - Form posts `{ name: "Zanqir Beta Signature", email: betaEmail, subject: "Zanqir Beta Sign Up", message: "Requesting early private beta access to cognitive compute nodes.", website: honeypot }` to `POST /api/v1/contact`.
   - Displays sanitized confirmation, validation (`400`), or rate-limit (`429`) feedback.

---

### 5.5 Secure Login Studio (`src/app/login/page.tsx`)

**Security & Auth Flow (`SEC-01`, `SEC-02`, `SEC-08`, `SEC-10`):**
- Zero `@supabase/supabase-js` imports.
- On mount (or via `src/middleware.ts`): optional check `GET /api/v1/auth/session` (`credentials: 'include'`); if `authenticated === true`, redirect via `router.replace('/admin')`.
- Top utility bar: `← Return to Portfolio` link (`/`) on left + `ThemeToggle` on right.
- Centered Auth Card (`max-w-md w-full rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-[var(--shadow-elevated)] p-8 space-y-6`):
  - Header: `DS` monogram (`w-11 h-11 rounded-xl bg-primary/12 border border-primary/30 text-primary font-extrabold text-lg mx-auto`), title `Admin Studio Sign In`, subtitle `Authorized access protected by server-verified HttpOnly session`.
  - Form (`POST /api/v1/auth/login` with `credentials: 'include'`):
    - `Email Address` (`type="email"`, `autoComplete="email"`, `required`)
    - `Password` (`type="password"`, `autoComplete="current-password"`, `required`, with show/hide eye icon toggle)
    - Primary full-width submit button: `Authenticate Access` (spinner + `"Verifying Credentials..."` when loading).
  - Error Alert (`role="alert"`):
    - `401 INVALID_CREDENTIALS`: *"Invalid email or password."*
    - `403 FORBIDDEN`: *"This account is not authorized for Admin Studio access."*
    - `429 RATE_LIMITED`: *"Too many sign-in attempts. Please wait before trying again."* (include `Retry-After` seconds if header present).
    - Network/5xx: *"Authentication service temporarily unavailable."*

---

### 5.6 Admin Dashboard Command Center (`src/app/admin/page.tsx`)

**Security & API Architecture (`SEC-01`–`SEC-11`):**
- Guarded server-side by `src/middleware.ts` (`GET /api/v1/auth/session` live cookie check) AND verified client-side on mount (`GET /api/v1/auth/session` with `credentials: 'include'`) to populate `user.email` and `csrf_token`.
- Every mutating request (`POST`, `PUT`, `PATCH`, `DELETE`) automatically attaches `X-CSRF-Token: <csrf_token>` (from `ds_csrf_token` cookie or session response) and `credentials: 'include'`. If a request returns `401 UNAUTHORIZED`, automatically attempt `POST /api/v1/auth/refresh` once; if refresh fails, redirect to `/login`.
- Remove ALL `localStorage.getItem('ds_project_categories')` hacks and ALL `window.alert()` / `window.confirm()` dialogs.

**App Shell Layout:**
- **Left Sidebar (`w-64 bg-surface border-r border-outline-variant flex-shrink-0 flex flex-col justify-between h-screen sticky top-0`):**
  - Header: `DS` badge + `DS Admin Studio` + `Portfolio & Zanqir CMS`.
  - **8 Navigation Tabs:**
    1. `Overview` (`overview`)
    2. `Contacts Inbox` (`contacts` — badge showing total count)
    3. `Projects` (`projects`)
    4. `Certifications` (`certifications`)
    5. `Achievements` (`achievements`)
    6. `Operational Timeline` (`timeline`)
    7. `Media Gallery` (`gallery` — **full CRUD for `gallery` table**)
    8. `Profile` (`profile` — singleton `profile` editor)
  - Footer:
    - Session indicator (`emerald` dot + truncated `user.email`)
    - Row with `ThemeToggle` + `Live Site ↗` (`/`)
    - `Sign Out` button (`POST /api/v1/auth/logout` with `X-CSRF-Token` → `router.replace('/login')`)
- **Top Sticky App Bar (`h-16 px-6 bg-surface/90 backdrop-blur-md border-b border-outline-variant flex items-center justify-between`):**
  - Mobile sidebar hamburger (`lg:hidden`) + Active Tab Title + Security Pill (`ShieldCheck` icon + `"HttpOnly Session • CSRF Protected"`).
  - Trailing actions: `Refresh` icon button + primary `+ Add <Entity>` button (opens the slide-over Create Drawer for the active CRUD tab).

**Tab Blueprints:**

1. **Tab 1 — Overview (`GET /api/v1/admin/overview` → `AdminOverview`):**
   - **KPI Grid (`grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-4` or `2` rows of `4` cards):**
     - Displays authentic integer counts from `overview.counts`:
       `Page Views`, `Project Views`, `Projects`, `Certifications`, `Achievements`, `Timeline`, `Media Gallery`, `Contacts`.
   - **Analytics Charts Row (`grid-cols-1 lg:grid-cols-3 gap-6`):**
     - **14-Day Traffic AreaChart (`lg:col-span-2`, Recharts `<ResponsiveContainer width="100%" height={260}>`):**
       - Data: `overview.daily_page_views` (`Array<{ date: string; views: number }>`).
       - Stroke: `var(--chart-primary)` (`2.5px`), linear gradient fill (`0.30` → `0.0`), `CartesianGrid` (`stroke="var(--chart-grid)" strokeDasharray="3 3"`), themed `Tooltip` (`backgroundColor: 'var(--chart-tooltip-bg)'`, `borderColor: 'var(--chart-tooltip-border)'`).
     - **Top Pages BarChart (`lg:col-span-1`, Recharts `<ResponsiveContainer width="100%" height={260}>`):**
       - Data: `overview.top_pages` (`Array<{ page_path: string; views: number }>`).
       - Renders horizontal or vertical bars in `var(--chart-secondary)`, or a clean empty chart state if `top_pages.length === 0`.
   - **Recent Contacts Table (`overview.recent_contacts`):**
     - Shows latest 5 submissions (`name`, `email`, `subject`, formatted `created_at`, `Zanqir Beta` pill when `subject === 'Zanqir Beta Sign Up'`) + `"Open Full Inbox →"` button switching to `contacts` tab.

2. **Tab 2 — Contacts Inbox (`GET /api/v1/admin/contacts`, `DELETE /api/v1/admin/contacts/{id}`):**
   - Filter tabs: `All Submissions`, `Portfolio Inquiries`, `Zanqir Beta Signups` (filtered by `subject === 'Zanqir Beta Sign Up'`) + Search input (`name`, `email`, `subject`, `message`).
   - Expandable message cards or structured table with `mailto:` reply action and themed Delete Confirmation dialog.

3. **Tab 3 — Projects (`GET/POST /api/v1/admin/projects`, `PATCH/DELETE /api/v1/admin/projects/{id}`):**
   - Toolbar: Search input + Category filter (`All`, `Flagship`, `Hackathon`, `Small`) + `+ New Project` button.
   - Data Table / Row Cards: `56x56` thumbnail, `title`, inline `category` selector or badge (`flagship` cyan, `hackathon` violet, `small` emerald), `featured` star toggle button (`PATCH { featured: !r.featured }`), `tech_stack` chips, validated external link icons, `Edit` (opens Drawer) and `Delete` (opens Confirm Modal).
   - **Slide-Over Drawer Fields:** `title` (1..160), `description` (1..4000), `category` (`flagship | hackathon | small`), `featured` toggle switch, `tech_stack` (comma-separated or tag input, max 30 tags), `<ImageUploadDropzone folder="projects" />` + `image_url` (`http/https` required), `live_url` (`http/https` optional), `github_url` (`http/https` optional).

4. **Tab 4 — Certifications (`GET/POST /api/v1/admin/certifications`, `PATCH/DELETE /api/v1/admin/certifications/{id}`):**
   - Supports **both Create and Edit** (`PATCH` was missing in legacy UI — include full Edit drawer!).
   - Drawer Fields: `title`, `issuer`, `issue_date` (`YYYY-MM-DD`), `<ImageUploadDropzone folder="certifications" />` + `image_url`, `certificate_url` (optional `http/https`).

5. **Tab 5 — Achievements (`GET/POST /api/v1/admin/achievements`, `PATCH/DELETE /api/v1/admin/achievements/{id}`):**
   - Supports **both Create and Edit** (`PATCH`).
   - Drawer Fields: `title`, `date` (`YYYY-MM-DD`), `description`, `<ImageUploadDropzone folder="achievements" />` + optional `image_url`.

6. **Tab 6 — Operational Timeline (`GET/POST /api/v1/admin/timeline`, `PATCH/DELETE /api/v1/admin/timeline/{id}`):**
   - Ordered list sorted by `order_index ASC` showing phase index pill, `company`, `role`, `description`, quick move-up/move-down or `order_index` number field, `Edit` drawer, and `Delete` confirmation.

7. **Tab 7 — Media Gallery (`GET/POST /api/v1/admin/gallery`, `PATCH/DELETE /api/v1/admin/gallery/{id}`):**
   - Visual grid of `GalleryItem` cards (`image_url`, `title`, `category` pill, `description`, `Edit` & `Delete`).
   - Drawer Fields: `title`, `category` (e.g., `events`, `research`, `zanqir`, `campus`), `description` (optional), `<ImageUploadDropzone folder="gallery" />` + `image_url`.

8. **Tab 8 — Profile Singleton (`GET/PUT /api/v1/admin/profile`):**
   - Elevated editor card (`max-w-2xl`) showing live `128x128` rounded-2xl avatar preview, `name` input (`Deepinder Singh`), `<ImageUploadDropzone folder="profile" />` drag-and-drop uploader, direct `https://` `avatar_url` input, and `Save Profile` button (`PUT /api/v1/admin/profile`).

9. **Reusable `<ImageUploadDropzone>` Specification (`POST /api/v1/admin/upload`):**
   - Dashed dropzone (`border-2 border-dashed border-outline-variant hover:border-primary/50 rounded-xl p-5 bg-surface-container-low/50 text-center transition-colors`).
   - **Pre-Upload Client Checks (`SEC-06`):**
     - Allowed MIME types: `['image/png', 'image/jpeg', 'image/webp', 'image/gif']` (explicitly block `image/svg+xml`).
     - Max file size: `5 * 1024 * 1024` bytes (`5 MB`).
   - Uploads `FormData` (`file`, `folder`) to `POST /api/v1/admin/upload` with `X-CSRF-Token` and `credentials: 'include'`, then sets the parent form's URL field to `res.data.url`.

---

## 6. Comprehensive Zero-Dummy-Data Empty State Matrix

Every dynamic component MUST handle `0` rows gracefully without falling back to fake records:

| Route / Tab | Condition | Empty State Title | Empty State Copy & Primary Action |
|-------------|-----------|-------------------|-----------------------------------|
| **Home `#experience`** | `timeline.length === 0` | `No operational milestones published` | *"Leadership and engineering milestones will appear here once added in Admin Studio."* (No CTA on public view) |
| **Home `#achievements`** | `achievements.length === 0` | `No competitive achievements recorded` | *"Hackathon honors and research distinctions will display here automatically when published."* |
| **Home `#projects`** | `featuredProjects.length === 0` | `No featured builds highlighted` | If `projects.length > 0`: CTA `Explore Full Engineering Archive` (`/archive`). Else: *"Flagship builds will appear here once published."* |
| **Archive — Projects** | `projects.length === 0` | `Project repository is currently empty` | *"Engineering builds categorized across Flagship, Hackathon, and Small tiers will appear here once published."* |
| **Archive — Filtered Tier**| `filteredProjects.length === 0` | `No builds in this category` | *"No projects match the selected tier filter."* + Button: `Show All Projects` |
| **Archive — Certs** | `filteredCerts.length === 0` | `No matching credentials found` | If `certifications.length === 0`: *"Verified certifications will appear here once recorded."* Else: Button `Reset Search & Filters` |
| **Archive — Gallery** | `gallery.length === 0` | `No media artifacts in gallery` | *"Keynote photos, architecture diagrams, and event media will display here once uploaded."* |
| **Admin — Overview Charts**| All 14 days `views === 0` / `top_pages.length === 0` | `No traffic recorded in last 14 days` | Renders clean zero-baseline chart / empty card note (*"Real visitor telemetry will populate as public pages receive views."*) |
| **Admin — Contacts** | `contacts.length === 0` | `Inbox is clear` | *"Incoming portfolio inquiries and Zanqir private beta requests will appear here."* |
| **Admin — Projects** | `projects.length === 0` | `No projects in database` | *"Create your first Flagship, Hackathon, or Small project build."* + CTA `+ New Project` |
| **Admin — Certifications** | `certifications.length === 0` | `No certifications recorded` | *"Upload and verify technical credentials for the public archive."* + CTA `+ New Certification` |
| **Admin — Achievements** | `achievements.length === 0` | `No achievements recorded` | *"Document hackathon wins, distinctions, and competitive awards."* + CTA `+ New Achievement` |
| **Admin — Timeline** | `timeline.length === 0` | `No timeline milestones` | *"Add roles and leadership phases ordered by sequence index."* + CTA `+ New Milestone` |
| **Admin — Media Gallery** | `gallery.length === 0` | `Media gallery is empty` | *"Upload PNG, JPEG, WebP, or GIF artifacts to the gallery-images bucket."* + CTA `+ Upload Media` |
| **Admin — Profile** | `profile === null` | `Profile record not initialized` | Pre-fills `name: "Deepinder Singh"` with empty avatar preview; saving creates the singleton row via `PUT /api/v1/admin/profile`. |

---

## 7. Security-Safe Rendering Helpers Required in Frontend UI (`SEC-05`, `SEC-09`, `SEC-10`)

1. **Strict Outbound & Media URL Guard (`safeExternalUrl(url?: string | null): string | null`):**
   - Parse with `new URL(url)` and return `url` **only** when `parsed.protocol === 'https:' || parsed.protocol === 'http:'`.
   - Return `null` for `javascript:`, `data:`, `vbscript:`, `#`, empty strings, or malformed URLs so no `<a href>` or `<img src>` can ever execute DOM XSS or navigate to dead `#` anchors.
   - Always include `target="_blank" rel="noopener noreferrer"` on external `<a>` elements.
2. **Sanitized Toast / Alert Feedback:**
   - Read `json?.error?.message` from backend error responses, falling back to generic domain-appropriate copy—never render raw `Error.stack` or upstream network dumps.
3. **CSP-Compatible Styling:**
   - Use Tailwind utility classes and CSS custom properties rather than dynamic `eval` or external runtime CDN scripts (the Tailwind CDN `<script>` tags inside `docs/stitch-refs/*.html` are Stitch static preview artifacts only and MUST NOT be copied into Next.js `src/`).
