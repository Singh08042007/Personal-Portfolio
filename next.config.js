/** @type {import('next').NextConfig} */

const isProd = process.env.NODE_ENV === 'production';
const enableHttpsUpgrade =
  process.env.ENABLE_HTTPS_HEADERS === 'true' || process.env.VERCEL === '1';

const apiInternalOrigin = (
  process.env.API_INTERNAL_URL || 'http://127.0.0.1:8080'
).replace(/\/+$/, '');

function getOptionalPublicApiOrigin() {
  const raw = (process.env.NEXT_PUBLIC_API_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Ignore malformed NEXT_PUBLIC_API_URL
  }
  return null;
}

const publicApiOrigin = getOptionalPublicApiOrigin();

function buildContentSecurityPolicy() {
  // Note: Next.js 14 App Router emits inline hydration scripts (`self.__next_f.push(...)`)
  // alongside the static compile-time pre-hydration theme script (`#ds-theme-init`).
  // Never emit `'unsafe-eval'` in production; keep `'unsafe-eval'` only for Next.js dev Fast Refresh.
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline'"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

  const connectSources = ["'self'"];
  if (publicApiOrigin) {
    connectSources.push(publicApiOrigin);
  }
  if (!isProd) {
    connectSources.push('ws:', 'wss:');
  }

  const directives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https://tetumljensphppsstist.supabase.co https://lh3.googleusercontent.com https://images.unsplash.com https://i.postimg.cc",
    `connect-src ${connectSources.join(' ')}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ];

  if (isProd && enableHttpsUpgrade) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: buildContentSecurityPolicy(),
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin',
  },
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'same-origin',
  },
  {
    key: 'X-Permitted-Cross-Domain-Policies',
    value: 'none',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'off',
  },
  ...(isProd
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
];

const privateNoStoreHeaders = [
  {
    key: 'Cache-Control',
    value: 'no-store, no-cache, must-revalidate, private',
  },
  {
    key: 'Pragma',
    value: 'no-cache',
  },
  {
    key: 'X-Robots-Tag',
    value: 'noindex, nofollow',
  },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'tetumljensphppsstist.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'i.postimg.cc',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiInternalOrigin}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/admin',
        headers: privateNoStoreHeaders,
      },
      {
        source: '/admin/:path*',
        headers: privateNoStoreHeaders,
      },
      {
        source: '/login',
        headers: privateNoStoreHeaders,
      },
      {
        source: '/login/:path*',
        headers: privateNoStoreHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
