import type { Certification, Project, ProjectCategory, TimelineEvent } from '@/lib/types';

export type CertificationDomain = 'ai' | 'cloud' | 'web-dev';

export interface AffiliationItem {
  organization: string;
  role: string;
  detail: string;
  accent: 'primary' | 'secondary';
}

export interface ExpertiseCategory {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  icon: 'terminal' | 'brain' | 'chart' | 'rocket';
  accent: 'primary' | 'secondary';
  colSpanClass: string;
  skills: string[];
}

export interface ZanqirBlueprint {
  num: string;
  title: string;
  caption: string;
  imageUrl: string;
  alt: string;
}

export interface ZanqirTechModule {
  id: string;
  index: string;
  title: string;
  description: string;
  icon: 'cpu' | 'network' | 'terminal' | 'shield' | 'rocket';
  accent: 'primary' | 'secondary';
  featured?: boolean;
  spanWide?: boolean;
  colSpanClass: string;
  tags?: string[];
}

export const SITE_IDENTITY = {
  fullName: 'Deepinder Singh',
  firstName: 'Deepinder',
  lastName: 'Singh',
  monogram: 'DS',
  subtitle: 'AI & Data Science Researcher — Founder & CEO at Zanqir',
  eyebrow: 'AI & Data Science Researcher — Founder & CEO at Zanqir',
  roleSummary: 'Systems Architect & AI Researcher',
  heroThesis:
    'Architecting resilient machine learning systems, cognitive compute infrastructure, and applied deep learning research across CGC Jhanjeri and Zanqir Systems.',
  aboutQuote:
    'Bridging applied machine learning research with resilient cognitive compute systems and zero-to-one venture execution.',
  aboutHeading: 'Bridging Applied AI Research & Venture Execution',
  aboutParagraph:
    'Deepinder Singh is a B.Tech AI & Data Science student at CGC Jhanjeri, Founder & CEO at Zanqir Systems, and Capgemini Campus Ambassador. Focused on high-throughput cognitive systems, applied machine learning architectures, data intelligence, and scalable full-stack software.',
  email: 'singdeepinder416@gmail.com',
  location: 'Mohali / Chandigarh, India',
  workMode: 'Global Remote',
  availability: 'Open for AI Research & Venture Collaborations',
  resumeUrl: 'https://deepindersinghresume.netlify.app/',
  socialLinks: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/deepinder-singh-april2007/' },
    { label: 'GitHub', href: 'https://github.com/Singh08042007' },
    { label: 'HackerRank', href: 'https://www.hackerrank.com/profile/Singh2007' },
    { label: 'YouTube', href: 'https://www.youtube.com/@cheema3364' },
    { label: 'Instagram', href: 'https://www.instagram.com/deep__cheema__2007/' },
  ],
  coreStackChips: [
    'Python',
    'PyTorch',
    'C / C++',
    'TypeScript / Next.js',
    'SQL',
    'Power BI & Tableau',
  ],
} as const;

export const AFFILIATIONS: AffiliationItem[] = [
  {
    organization: 'Zanqir Systems',
    role: 'Founder & CEO',
    detail: 'Cognitive compute architecture & venture leadership',
    accent: 'secondary',
  },
  {
    organization: 'CGC Jhanjeri',
    role: 'B.Tech AI & Data Science',
    detail: 'Applied machine learning & neural systems research',
    accent: 'primary',
  },
  {
    organization: 'Capgemini',
    role: 'Campus Ambassador',
    detail: 'Enterprise engineering liaison & technical community leadership',
    accent: 'primary',
  },
];

export const EXPERTISE_MATRIX: ExpertiseCategory[] = [
  {
    id: 'systems-programming',
    index: '01',
    title: 'Core Programming & Systems',
    subtitle: 'High-performance algorithms, APIs & full-stack engineering',
    icon: 'terminal',
    accent: 'primary',
    colSpanClass: 'lg:col-span-7',
    skills: ['Python', 'C / C++', 'SQL', 'TypeScript', 'Node.js / React', 'Next.js'],
  },
  {
    id: 'artificial-intelligence',
    index: '02',
    title: 'Deep Learning & Applied AI',
    subtitle: 'Neural architectures, LLM orchestration & model deployment',
    icon: 'brain',
    accent: 'secondary',
    colSpanClass: 'lg:col-span-5',
    skills: [
      'Deep Neural Networks',
      'PyTorch / TensorFlow',
      'LLMs & APIs',
      'Model Deployment',
    ],
  },
  {
    id: 'data-science',
    index: '03',
    title: 'Data Science & Analytics',
    subtitle: 'Business intelligence, statistical modeling & data visualization',
    icon: 'chart',
    accent: 'primary',
    colSpanClass: 'lg:col-span-5',
    skills: ['Pandas / NumPy', 'Power BI', 'Tableau', 'Advanced Excel'],
  },
  {
    id: 'strategic-leadership',
    index: '04',
    title: 'Venture Execution & Strategy',
    subtitle: '0-to-1 product architecture & cross-functional team execution',
    icon: 'rocket',
    accent: 'secondary',
    colSpanClass: 'lg:col-span-7',
    skills: ['Product Architecture', 'Team Leadership', 'Public Speaking', 'Agile Strategy'],
  },
];

export const ZANQIR_COPY = {
  eyebrow: 'Zanqir Systems — Cognitive Compute Venture',
  title: 'Zanqir',
  subtitle: 'The Future of Cognitive Compute',
  fullTitle: 'Zanqir: The Future of Cognitive Compute',
  lead: "Revolutionizing human-AI interaction through direct neural integration and distributed intelligence systems. Zanqir isn't just software; it's the bridge to the next stage of human evolution.",
  heroImageUrl:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuApWcyl4k2XPupG5ZT9K9Ev7qTH6hWyZoqJ8_PsPs37pefqk5daPxDuBX4c_xpa6RP2F_TFpLV6ikovli44pXP3874RbxWgR27xlz6EQ2ejrLm-zGBrAKBdKUlaB_8twUffqyRARS4uJRNf6_ny_IxAkg3x7uxDM_R9LSv20_HsKBswXS0hHELu1OL1owJ1PQetslA3lXsPKmdT3-y5W2pXGLI_tzcwNvmDphWMV17Y6A9SvBlbMascfpsQZeib8uGlhYuLI8H7K_M',
  heroImageAlt: 'Zanqir Neural Compute Architecture Concept Preview',
  technologiesSubtitle:
    'Engineered with proprietary architectures designed for extreme low-latency and high-density neural data processing.',
  blueprintsSubtitle: 'A glimpse into the Zanqir Ecosystem UI architecture.',
  betaHeading: 'Ready to transcend?',
  betaCopy:
    'Join the waiting list for the next phase of the Zanqir Private Beta. Request early access to cognitive compute nodes and engineering updates.',
} as const;

export const ZANQIR_TECHNOLOGIES: ZanqirTechModule[] = [
  {
    id: 'synaptic-bridge',
    index: '01',
    title: 'Synaptic Bridge V2',
    description:
      'Our flagship API enables sub-10ms latency communication between biological thought patterns and LLM execution cores. Built on a decentralized fabric that ensures total privacy and data sovereignty.',
    icon: 'cpu',
    accent: 'primary',
    featured: true,
    spanWide: true,
    colSpanClass: 'lg:col-span-7',
    tags: ['Sub-10ms Architecture', 'End-to-End Encryption', 'Data Sovereignty'],
  },
  {
    id: 'nexus-grid',
    index: '02',
    title: 'Nexus Grid',
    description:
      'Connect multiple consciousness streams into a single workspace for unprecedented collaborative problem-solving.',
    icon: 'network',
    accent: 'secondary',
    featured: true,
    colSpanClass: 'lg:col-span-5',
    tags: ['Shared Neural Nodes'],
  },
  {
    id: 'void-terminal',
    index: '03',
    title: 'Void Terminal',
    description: 'Zero-UI command interface for pure thought execution.',
    icon: 'terminal',
    accent: 'primary',
    colSpanClass: 'lg:col-span-4',
  },
  {
    id: 'guardian-protocol',
    index: '04',
    title: 'Guardian Protocol',
    description: 'Real-time firewall for neural signal interference.',
    icon: 'shield',
    accent: 'secondary',
    colSpanClass: 'lg:col-span-4',
  },
  {
    id: 'orbit-deploy',
    index: '05',
    title: 'Orbit Deploy',
    description: 'Instant scaling for planetary-scale consciousness nodes.',
    icon: 'rocket',
    accent: 'primary',
    colSpanClass: 'lg:col-span-4',
  },
];

export const ZANQIR_BLUEPRINTS: ZanqirBlueprint[] = [
  {
    num: '01',
    title: 'Neural Diagnostics Hub',
    caption:
      'Neural operating system telemetry interface displaying signal maps and distributed cognitive flows.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDrVr0wVSq0pb9yQ87zE9-4R0ykfUIcKrigtDylUiSsQ1Yol-lpg35IekDKo_6Rpi38yhAiud-oUUYMXsqZpEuoqhMGHOPXnKm8JaiXSkEh2LKH3U4LASxMjWe98MGZ3sTtTpXLueRFJaVjNfCzs1c6oW5sSYdrb3idY-MyJfBBw1Wh6I7uYtfQs5wSbWqEs-TkYs-BJJKkF1Qrkjq4RWLbx87bLlt3-TDL6l2CsvMXPS4wiufZeuXhLcKDLqftceJfnRue7RNR-eI',
    alt: 'Neural operating system dashboard displaying cognitive signal maps and telemetry flows',
  },
  {
    num: '02',
    title: 'Core Architecture Mapping',
    caption:
      'Hardware-level neural processor topology engineered for dense parallel inference.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA1N96V3u5_3mb04FIFcwDvEXthLYjh0brd0B3bewA9apL245Dn2eAt7t6CIY71y5Nf4gTxsWjeKcUrvuJm-vODhvZf_r6QRB9Nouza5cbIzFCSRcY_SrJ10wls5MEnkYYO43MU2J7rqCo6Lofmpfpi_yXEQna2GibSIVDhXOrUwo5XqTsMiWaicVDuU9nSVicoSW3NpOKyXtPUUvXNkmvm0c7HrCK17qRw81CjvrebMhc9SSa_zdlEUPA7uOSvUw1nI3b8rwKgajY',
    alt: 'Microscopic neural processor architecture visualization with high-density pathways',
  },
  {
    num: '03',
    title: 'Planetary Consciousness Grid',
    caption:
      'Global distributed compute network connecting low-latency nodes across regions.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCgJUTcaMP_NEQ8LEZWxvU92X0zJkthBMNTMvmyMpIROjF0qT2bJUWkxLtOVlYLH3Kgvnd9DfYPe7GlP0q7UKNUfKDhjtp59BYK3t05ObYX2YPRaleCUS6xxCevJy0907YhILYZoiO49Cc2b2gXmCs0zqegHfjgR7lGSCak1U8DhU9ZBSRLuDk5PExuSmSYjtDRCjSIcXQovcPvrXuR_KX8YAZVDxakeunY3Yfe6DZengfiLs8Pz_quMadjHCAtd2OCJhMIngig8HE',
    alt: 'Global distributed compute network map with interconnected telemetry nodes',
  },
];

/**
 * Resolves a project's tier strictly from its database `category` field when valid,
 * with deterministic fallback only when `category` is null/unspecified.
 */
export function resolveProjectCategory(project: Project): ProjectCategory {
  const normalized = (project.category ?? '').trim().toLowerCase();
  if (normalized === 'flagship' || normalized === 'hackathon' || normalized === 'small') {
    return normalized;
  }

  const combined = `${project.title} ${project.description}`.toLowerCase();
  if (combined.includes('hackathon') || combined.includes('sprint')) {
    return 'hackathon';
  }
  if (project.featured) {
    return 'flagship';
  }
  return 'small';
}

export function getProjectCategoryMeta(category: ProjectCategory): {
  label: string;
  shortLabel: string;
  description: string;
  badgeVariant: 'primary' | 'secondary' | 'success';
} {
  switch (category) {
    case 'flagship':
      return {
        label: 'Flagship Build',
        shortLabel: 'Flagship',
        description:
          'Production-grade software architectures engineered with deep technical investment.',
        badgeVariant: 'primary',
      };
    case 'hackathon':
      return {
        label: 'Hackathon Sprint',
        shortLabel: 'Hackathon',
        description:
          'Rapid engineering prototypes built and shipped under intensive competition constraints.',
        badgeVariant: 'secondary',
      };
    case 'small':
      return {
        label: 'Small & Practice',
        shortLabel: 'Small',
        description:
          'Focused utilities, experimental prototypes, and algorithmic exploration builds.',
        badgeVariant: 'success',
      };
  }
}

/**
 * Derives a display domain for a certification purely from its title and issuer
 * without mutating `cert.created_at`.
 */
export function getCertificationDomain(cert: Certification): CertificationDomain {
  const text = `${cert.title} ${cert.issuer}`.toLowerCase();
  if (
    text.includes('ai') ||
    text.includes('neural') ||
    text.includes('machine learning') ||
    text.includes('deep learning') ||
    text.includes('data science') ||
    text.includes('tensorflow') ||
    text.includes('pytorch') ||
    text.includes('nvidia') ||
    text.includes('llm') ||
    text.includes('intelligence') ||
    text.includes('analytics') ||
    text.includes('tableau') ||
    text.includes('power bi')
  ) {
    return 'ai';
  }
  if (
    text.includes('aws') ||
    text.includes('cloud') ||
    text.includes('azure') ||
    text.includes('gcp') ||
    text.includes('google cloud') ||
    text.includes('kubernetes') ||
    text.includes('docker') ||
    text.includes('devops') ||
    text.includes('amazon web services')
  ) {
    return 'cloud';
  }
  return 'web-dev';
}

export function getCertificationDomainLabel(domain: CertificationDomain): string {
  switch (domain) {
    case 'ai':
      return 'AI & Data Science';
    case 'cloud':
      return 'Cloud & Infra';
    case 'web-dev':
      return 'Web & Systems';
  }
}

export function sortTimelineEvents(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => a.order_index - b.order_index);
}

/**
 * Deterministic UTC date formatter safe across Server Components and client hydration.
 */
export function formatDisplayDate(rawDate: string | null | undefined): string {
  if (!rawDate) return '';
  const trimmed = rawDate.trim();
  if (!trimmed) return '';

  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const date = isoDateOnly
    ? new Date(
        Date.UTC(
          Number(isoDateOnly[1]),
          Number(isoDateOnly[2]) - 1,
          Number(isoDateOnly[3])
        )
      )
    : new Date(trimmed);

  if (Number.isNaN(date.getTime())) {
    return trimmed;
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
