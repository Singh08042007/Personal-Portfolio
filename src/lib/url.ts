/**
 * Strict URL validation and sanitization helpers.
 * Only permits http:// and https:// URLs with valid hostnames and zero embedded credentials.
 * Blocks javascript:, data:, vbscript:, file:, protocol-relative //, and # vectors.
 */

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isDisallowedIpv4Octets(a: number, b: number): boolean {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function isDisallowedHostname(rawHostname: string): boolean {
  const host = rawHostname.trim().replace(/\.$/, '').toLowerCase();
  if (!host) return true;

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipv4Match = IPV4_RE.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    return isDisallowedIpv4Octets(a, b);
  }

  if (host.startsWith('[') && host.endsWith(']')) {
    const inner = host.slice(1, -1);
    if (inner === '::' || inner === '::1' || inner === '0:0:0:0:0:0:0:1') {
      return true;
    }
    if (/^fe[89ab]/i.test(inner) || /^f[cd]/i.test(inner) || /^ff/i.test(inner)) {
      return true;
    }
    const mappedHex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(inner);
    if (mappedHex) {
      const hi = Number.parseInt(mappedHex[1], 16);
      return isDisallowedIpv4Octets((hi >> 8) & 0xff, hi & 0xff);
    }
    const mappedV4 = /^::ffff:(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/i.exec(inner);
    if (mappedV4) {
      return isDisallowedIpv4Octets(Number(mappedV4[1]), Number(mappedV4[2]));
    }
  }

  return false;
}

export function safeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === '#' || trimmed.startsWith('//') || trimmed.length > 2048) {
    return null;
  }
  if (CONTROL_CHARS_RE.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname || parsed.username || parsed.password) {
      return null;
    }
    if (isDisallowedHostname(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safeImageUrl(rawUrl: string | null | undefined): string | null {
  return safeExternalUrl(rawUrl);
}

export function isValidHttpUrl(value: string, options?: { optional?: boolean }): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return Boolean(options?.optional);
  }
  return safeExternalUrl(trimmed) !== null;
}

export function safeRelativePath(rawPath: string | null | undefined): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  // Must start with single '/' (not '//') or '#' anchor, with no control characters or backslashes
  if (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    (trimmed.startsWith('#') && trimmed.length > 1)
  ) {
    if (/[\u0000-\u001F\u007F\\]/.test(trimmed)) {
      return null;
    }
    return trimmed;
  }
  return null;
}
