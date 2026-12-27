/**
 * Strict HTML escaping utility for safe rendering of all user-supplied text.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function shortHash(hash, head = 10, tail = 8) {
  if (!hash) return '—';
  const clean = String(hash);
  if (clean.length <= head + tail + 3) return clean;
  return `${clean.slice(0, head)}…${clean.slice(-tail)}`;
}

export function shortAddr(addr) {
  if (!addr) return '—';
  const clean = String(addr);
  if (clean.length <= 13) return clean;
  return `${clean.slice(0, 6)}…${clean.slice(-4)}`;
}

export function formatTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-AU', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return iso;
  }
}

export function sanitizeCsvCell(val) {
  const s = String(val ?? '');
  const escaped = s.replaceAll('"', '""');
  if (/^[=+\-@\t\r]/.test(escaped)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
}
