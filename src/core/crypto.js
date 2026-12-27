/**
 * Cryptographic helpers powered by the browser Web Crypto API (SHA-256).
 * Works seamlessly in modern browsers and Node 20+ (globalThis.crypto.subtle).
 */

export async function sha256Hex(input) {
  const text = String(input ?? '');
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Canonical certificate string used consistently across Hash Generator,
 * Registration, Verification, and Solidity/Remix examples.
 */
export function buildCanonicalRecord({ certId, studentName, course, issuedDate }) {
  return [
    String(certId ?? '').trim(),
    String(studentName ?? '').trim(),
    String(course ?? '').trim(),
    String(issuedDate ?? '').trim()
  ].join('|');
}

export function normalizeHash(value) {
  return String(value ?? '').trim().toLowerCase().replace(/^0x/, '');
}

export function isValidSha256(value) {
  return /^[0-9a-f]{64}$/.test(normalizeHash(value));
}

/**
 * Count differing hex nibbles (out of 64) and differing bits (out of 256)
 * to quantify the SHA-256 avalanche effect.
 */
export function compareHashes(hashA, hashB) {
  const a = normalizeHash(hashA);
  const b = normalizeHash(hashB);
  const len = Math.max(a.length, b.length, 64);

  const diffIndices = new Set();
  let matchingTiles = 0;
  let differingBits = 0;

  for (let i = 0; i < len; i += 1) {
    const chA = a[i] ?? '';
    const chB = b[i] ?? '';
    if (chA === chB && chA !== '') {
      matchingTiles += 1;
    } else {
      diffIndices.add(i);
      const vA = parseInt(chA || '0', 16);
      const vB = parseInt(chB || '0', 16);
      if (!Number.isNaN(vA) && !Number.isNaN(vB)) {
        let xor = vA ^ vB;
        while (xor) {
          differingBits += xor & 1;
          xor >>= 1;
        }
      }
    }
  }

  return {
    exactMatch: a.length === 64 && a === b,
    matchingTiles,
    changedTiles: diffIndices.size,
    changedPercent: Number(((diffIndices.size / 64) * 100).toFixed(1)),
    differingBits,
    bitAvalanchePercent: Number(((differingBits / 256) * 100).toFixed(1)),
    diffIndices
  };
}

/**
 * Curated cyber-neon palette mapping each hex nibble (0-f) to a distinct,
 * high-contrast luminous color for the signature 64-tile hash mosaic.
 */
const NIBBLE_COLORS = {
  '0': '#1f2937',
  '1': '#334155',
  '2': '#2563eb',
  '3': '#38bdf8',
  '4': '#06b6d4',
  '5': '#14b8a6',
  '6': '#00f5a0',
  '7': '#4ade80',
  '8': '#a3e635',
  '9': '#facc15',
  'a': '#fb923c',
  'b': '#f97316',
  'c': '#ff6b4a',
  'd': '#ff2e63',
  'e': '#e879f9',
  'f': '#818cf8'
};

export function nibbleColor(ch) {
  return NIBBLE_COLORS[String(ch ?? '').toLowerCase()] || '#334155';
}

export function nibbleTextColor(ch) {
  const c = String(ch ?? '').toLowerCase();
  if (c === '0' || c === '1' || c === '2' || c === 'd' || c === 'f') {
    return '#f8fafc';
  }
  return '#05070d';
}

export function nibbleToBinary(ch) {
  const val = parseInt(ch, 16);
  if (Number.isNaN(val)) return '0000';
  return val.toString(2).padStart(4, '0');
}

export function createPseudoTxHash(seedStr) {
  // Deterministic-looking local simulation tx hash (NOT a real on-chain tx)
  const chars = '0123456789abcdef';
  let h = 2166136261;
  const s = `${seedStr}|${Date.now()}|${Math.random()}`;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let out = '0x';
  for (let i = 0; i < 64; i += 1) {
    h ^= h >>> 13;
    h = Math.imul(h, 1274126177);
    h ^= h >>> 16;
    out += chars[Math.abs(h) % 16];
  }
  return out;
}

export const GENESIS_HASH = '0'.repeat(64);
