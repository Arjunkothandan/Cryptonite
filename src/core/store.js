/**
 * Central state store for Cryptonite Workshop Simulator.
 * Persists to localStorage so refreshes preserve registered records,
 * audit events, and mini-challenge progress.
 */
import {
  GENESIS_HASH,
  buildCanonicalRecord,
  createPseudoTxHash,
  normalizeHash,
  sha256Hex
} from './crypto.js';
import { ACCOUNTS, SEED_CERTIFICATES } from './seedData.js';

const STORAGE_KEY = 'cryptonite_workshop_state_v1';

const listeners = new Set();

function makeDefaultState() {
  return {
    activeAccountId: 'admin',
    contractMode: 'locked', // 'locked' | 'break'
    certificates: [],
    auditEvents: [],
    challengeProgress: {
      tamperFound: false,
      unregisteredChecked: false,
      unauthTested: false,
      fixAnswered: false
    },
    lastHashInputA: 'CRYPT-2026-001|Maya Chen|Applied Cryptography Foundations|2026-04-12',
    lastHashInputB: 'CRYPT-2026-001|Maya Chen|Applied Cryptography Foundation|2026-04-12',
    seeded: false
  };
}

let state = makeDefaultState();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

function notify() {
  persist();
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function getAccounts() {
  return ACCOUNTS;
}

export function getActiveAccount() {
  return ACCOUNTS.find((a) => a.id === state.activeAccountId) || ACCOUNTS[0];
}

export async function buildSeedState() {
  const certs = [];
  const events = [];
  let prevHash = GENESIS_HASH;

  for (let i = 0; i < SEED_CERTIFICATES.length; i += 1) {
    const raw = SEED_CERTIFICATES[i];
    const canonical = buildCanonicalRecord(raw);
    const recordHash = await sha256Hex(canonical);
    const blockIndex = i + 1;

    certs.push({
      ...raw,
      canonical,
      recordHash,
      previousHash: prevHash,
      blockIndex,
      tamperedFields: null,
      issuedRole: 'ADMIN'
    });

    events.push({
      id: `evt-seed-${blockIndex}`,
      type: 'CertificateIssued',
      certId: raw.certId,
      actor: raw.issuedBy,
      actorRole: 'ADMIN',
      mode: 'LOCKED',
      blockIndex,
      timestamp: raw.issuedAt,
      txHash: raw.txHash,
      detail: `Registered SHA-256 fingerprint for ${raw.studentName} (${raw.course})`
    });

    if (raw.revoked) {
      events.push({
        id: `evt-seed-rev-${blockIndex}`,
        type: 'CertificateRevoked',
        certId: raw.certId,
        actor: raw.issuedBy,
        actorRole: 'ADMIN',
        mode: 'LOCKED',
        blockIndex,
        timestamp: raw.revokedAt,
        txHash: createPseudoTxHash(`revoke-${raw.certId}`),
        detail: `Revoked: ${raw.revokeReason}`
      });
    }

    prevHash = recordHash;
  }

  return {
    ...makeDefaultState(),
    certificates: certs,
    auditEvents: events.reverse(), // newest first
    seeded: true
  };
}

export async function initStore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.certificates) && parsed.seeded) {
        state = { ...makeDefaultState(), ...parsed };
        notify();
        return state;
      }
    }
  } catch {
    // Fallback to clean seed
  }
  state = await buildSeedState();
  notify();
  return state;
}

export async function resetDemoState() {
  state = await buildSeedState();
  notify();
  return state;
}

export function setActiveAccount(accountId) {
  if (ACCOUNTS.some((a) => a.id === accountId)) {
    state = { ...state, activeAccountId: accountId };
    notify();
  }
}

export function setContractMode(mode) {
  if (mode === 'locked' || mode === 'break') {
    state = { ...state, contractMode: mode };
    notify();
  }
}

export function updateHashInputs(a, b) {
  state = { ...state, lastHashInputA: a, lastHashInputB: b };
  persist();
}

export function markChallengeStep(key) {
  if (key in state.challengeProgress && !state.challengeProgress[key]) {
    state = {
      ...state,
      challengeProgress: {
        ...state.challengeProgress,
        [key]: true
      }
    };
    notify();
  }
}

/**
 * Simulated smart-contract call: issueCertificate
 * Enforces `onlyAdmin` in LOCKED mode; allows unauthorized writes in BREAK mode.
 */
export async function issueCertificate({ certId, studentName, course, issuedDate, providedHash }) {
  const cleanId = String(certId ?? '').trim().toUpperCase();
  const cleanName = String(studentName ?? '').trim();
  const cleanCourse = String(course ?? '').trim();
  const cleanDate = String(issuedDate ?? '').trim() || new Date().toISOString().slice(0, 10);

  const actor = getActiveAccount();
  const isAdmin = actor.id === 'admin';
  const mode = state.contractMode;
  const nowIso = new Date().toISOString();

  if (!cleanId || !cleanName || !cleanCourse) {
    return {
      ok: false,
      reason: 'CertificateRegistry: certId, studentName, and course are required.'
    };
  }

  // Enforce Access Control in LOCKED mode
  if (mode === 'locked' && !isAdmin) {
    const deniedEvt = {
      id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      type: 'AccessDenied',
      certId: cleanId,
      actor: actor.address,
      actorRole: actor.shortLabel,
      mode: 'LOCKED',
      blockIndex: state.certificates.length,
      timestamp: nowIso,
      txHash: createPseudoTxHash(`revert-${cleanId}-${actor.address}`),
      detail: 'REVERT: AccessControl: caller is not the admin (blocked by onlyAdmin modifier).'
    };
    state = {
      ...state,
      auditEvents: [deniedEvt, ...state.auditEvents]
    };
    notify();
    return {
      ok: false,
      reverted: true,
      event: deniedEvt,
      reason: 'AccessControl: caller is not the admin'
    };
  }

  const canonical = buildCanonicalRecord({
    certId: cleanId,
    studentName: cleanName,
    course: cleanCourse,
    issuedDate: cleanDate
  });
  const recordHash = providedHash ? normalizeHash(providedHash) : await sha256Hex(canonical);

  const existingIndex = state.certificates.findIndex((c) => c.certId === cleanId);
  if (existingIndex !== -1 && mode === 'locked') {
    return {
      ok: false,
      reason: `CertificateRegistry: certId "${cleanId}" already exists (duplicate blocked).`
    };
  }

  const prevCert = state.certificates[state.certificates.length - 1];
  const previousHash = prevCert ? prevCert.recordHash : GENESIS_HASH;
  const blockIndex = existingIndex !== -1 ? state.certificates[existingIndex].blockIndex : state.certificates.length + 1;
  const txHash = createPseudoTxHash(`issue-${cleanId}-${recordHash}`);

  const newCert = {
    certId: cleanId,
    studentName: cleanName,
    course: cleanCourse,
    issuedDate: cleanDate,
    issuedAt: nowIso,
    issuedBy: actor.address,
    issuedRole: actor.shortLabel,
    canonical,
    recordHash,
    previousHash: existingIndex !== -1 ? state.certificates[existingIndex].previousHash : previousHash,
    blockIndex,
    revoked: false,
    revokedAt: null,
    revokeReason: '',
    txHash,
    insecureWrite: mode === 'break' && !isAdmin
  };

  let nextCerts;
  if (existingIndex !== -1 && mode === 'break') {
    nextCerts = [...state.certificates];
    nextCerts[existingIndex] = newCert;
  } else {
    nextCerts = [...state.certificates, newCert];
  }

  const evt = {
    id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    type: mode === 'break' && !isAdmin ? 'UnauthorizedIssue' : 'CertificateIssued',
    certId: cleanId,
    actor: actor.address,
    actorRole: actor.shortLabel,
    mode: mode.toUpperCase(),
    blockIndex,
    timestamp: nowIso,
    txHash,
    detail:
      mode === 'break' && !isAdmin
        ? `VULNERABILITY EXPLOITED: Non-admin ${existingIndex !== -1 ? 'overwrote' : 'issued'} certificate for ${cleanName} (${cleanCourse})`
        : `Registered SHA-256 fingerprint for ${cleanName} (${cleanCourse})`
  };

  state = {
    ...state,
    certificates: nextCerts,
    auditEvents: [evt, ...state.auditEvents]
  };
  notify();
  return { ok: true, cert: newCert, event: evt };
}

/**
 * Simulated smart-contract call: verifyCertificate
 * Compares SHA-256 hash against the stored hash and checks revocation.
 */
export async function verifyCertificate({ certId, submittedData, submittedHash }) {
  const cleanId = String(certId ?? '').trim().toUpperCase();
  const cert = state.certificates.find((c) => c.certId === cleanId);

  let computedHash = '';
  if (submittedHash && String(submittedHash).trim().length > 0) {
    computedHash = normalizeHash(submittedHash);
  } else {
    computedHash = await sha256Hex(submittedData ?? '');
  }

  if (!cert) {
    return {
      status: 'NOT_FOUND',
      certId: cleanId,
      computedHash,
      storedHash: null,
      cert: null,
      message: 'No certificate with this ID exists in the registry.'
    };
  }

  if (cert.revoked) {
    return {
      status: 'REVOKED',
      certId: cleanId,
      computedHash,
      storedHash: cert.recordHash,
      cert,
      message: cert.revokeReason
        ? `This certificate was revoked by an administrator: ${cert.revokeReason}`
        : 'This certificate was revoked and is no longer valid.'
    };
  }

  if (computedHash !== cert.recordHash) {
    return {
      status: 'HASH_MISMATCH',
      certId: cleanId,
      computedHash,
      storedHash: cert.recordHash,
      cert,
      message: 'Fingerprint mismatch! Even a single altered character changes the SHA-256 hash.'
    };
  }

  return {
    status: 'VERIFIED',
    certId: cleanId,
    computedHash,
    storedHash: cert.recordHash,
    cert,
    message: 'The submitted SHA-256 fingerprint matches the registered on-chain hash exactly.'
  };
}

/**
 * Simulated smart-contract call: revokeCertificate
 * Admin-only in LOCKED mode; anyone can revoke in BREAK mode.
 */
export function revokeCertificate({ certId, reason }) {
  const cleanId = String(certId ?? '').trim().toUpperCase();
  const cleanReason = String(reason ?? '').trim() || 'Revoked by administrator';
  const actor = getActiveAccount();
  const isAdmin = actor.id === 'admin';
  const mode = state.contractMode;
  const nowIso = new Date().toISOString();

  if (mode === 'locked' && !isAdmin) {
    const deniedEvt = {
      id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      type: 'AccessDenied',
      certId: cleanId,
      actor: actor.address,
      actorRole: actor.shortLabel,
      mode: 'LOCKED',
      blockIndex: state.certificates.length,
      timestamp: nowIso,
      txHash: createPseudoTxHash(`revert-rev-${cleanId}`),
      detail: 'REVERT: AccessControl: caller is not the admin (revocation blocked).'
    };
    state = { ...state, auditEvents: [deniedEvt, ...state.auditEvents] };
    notify();
    return {
      ok: false,
      reverted: true,
      event: deniedEvt,
      reason: 'AccessControl: caller is not the admin'
    };
  }

  const idx = state.certificates.findIndex((c) => c.certId === cleanId);
  if (idx === -1) {
    return { ok: false, reason: `CertificateRegistry: "${cleanId}" not found.` };
  }

  if (state.certificates[idx].revoked) {
    return { ok: false, reason: `CertificateRegistry: "${cleanId}" is already revoked.` };
  }

  const txHash = createPseudoTxHash(`revoke-${cleanId}-${actor.address}`);
  const updated = {
    ...state.certificates[idx],
    revoked: true,
    revokedAt: nowIso,
    revokeReason: cleanReason
  };

  const nextCerts = [...state.certificates];
  nextCerts[idx] = updated;

  const evt = {
    id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    type: mode === 'break' && !isAdmin ? 'UnauthorizedRevoke' : 'CertificateRevoked',
    certId: cleanId,
    actor: actor.address,
    actorRole: actor.shortLabel,
    mode: mode.toUpperCase(),
    blockIndex: updated.blockIndex,
    timestamp: nowIso,
    txHash,
    detail:
      mode === 'break' && !isAdmin
        ? `VULNERABILITY EXPLOITED: Non-admin revoked certificate (${cleanReason})`
        : `Revoked: ${cleanReason}`
  };

  state = {
    ...state,
    certificates: nextCerts,
    auditEvents: [evt, ...state.auditEvents]
  };
  notify();
  return { ok: true, cert: updated, event: evt };
}
