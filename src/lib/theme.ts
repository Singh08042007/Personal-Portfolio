export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'ds-theme';

/**
 * Flicker-free pre-hydration theme bootstrap script.
 * Static compile-time literal (zero dynamic/user interpolation).
 * SHA-256: sha256-wONakcIWn4yGR/6Yf+qb+DS7XqQgczu1MFuf2JnK7Ak=
 */
export const THEME_INIT_SCRIPT =
  "(function(){try{var k='ds-theme';var s=window.localStorage.getItem(k);var t=(s==='dark'||s==='light')?s:(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');var r=document.documentElement;r.classList.toggle('dark',t==='dark');r.dataset.theme=t;r.style.colorScheme=t;}catch(e){}})();";

export const THEME_INIT_SCRIPT_SHA256 =
  'sha256-wONakcIWn4yGR/6Yf+qb+DS7XqQgczu1MFuf2JnK7Ak=';
