/**
 * Core automated tests for Cryptonite crypto, escaping, and canonical record helpers.
 * Run with: npm run test:core
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCanonicalRecord,
  compareHashes,
  isValidSha256,
  normalizeHash,
  sha256Hex
} from '../src/core/crypto.js';
import { escapeHtml, sanitizeCsvCell } from '../src/core/escape.js';
import {
  initStore,
  issueCertificate,
  resetDemoState,
  revokeCertificate,
  setActiveAccount,
  setContractMode,
  verifyCertificate
} from '../src/core/store.js';

test('sha256Hex computes standard NIST SHA-256 vector', async () => {
  const empty = await sha256Hex('');
  assert.equal(empty, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');

  const abc = await sha256Hex('abc');
  assert.equal(abc, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(isValidSha256(abc), true);
});

test('compareHashes detects exact match and avalanche mismatch', async () => {
  const h1 = await sha256Hex('CRYPT-2026-001|Maya Chen|Cyber Lab|2026-04-12');
  const h2 = await sha256Hex('CRYPT-2026-001|Maya Chen|Cyber La|2026-04-12');

  const same = compareHashes(h1, `0x${h1.toUpperCase()}`);
  assert.equal(same.exactMatch, true);
  assert.equal(same.changedTiles, 0);

  const diff = compareHashes(h1, h2);
  assert.equal(diff.exactMatch, false);
  assert.ok(diff.changedTiles > 40, `Expected strong avalanche, got ${diff.changedTiles}/64`);
  assert.ok(diff.differingBits > 80, `Expected ~128 bit flips, got ${diff.differingBits}/256`);
});

test('buildCanonicalRecord trims fields consistently', () => {
  const s = buildCanonicalRecord({
    certId: ' CRYPT-01 ',
    studentName: ' Maya Chen ',
    course: ' Security ',
    issuedDate: ' 2026-04-12 '
  });
  assert.equal(s, 'CRYPT-01|Maya Chen|Security|2026-04-12');
  assert.equal(normalizeHash('0xABCDEF'), 'abcdef');
});

test('escapeHtml and sanitizeCsvCell neutralize dangerous payloads', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(sanitizeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
});

test('store enforces LOCKED onlyAdmin, permits BREAK exploit, and verifies statuses', async () => {
  await initStore();
  await resetDemoState();

  // Verify seeded valid cert
  const validCanon = buildCanonicalRecord({
    certId: 'CRYPT-2026-001',
    studentName: 'Maya Chen',
    course: 'Applied Cryptography Foundations',
    issuedDate: '2026-04-12'
  });
  const ok = await verifyCertificate({ certId: 'CRYPT-2026-001', submittedData: validCanon });
  assert.equal(ok.status, 'VERIFIED');

  // Verify tampered cert
  const bad = await verifyCertificate({ certId: 'CRYPT-2026-001', submittedData: validCanon + '!' });
  assert.equal(bad.status, 'HASH_MISMATCH');

  // Verify unknown cert
  const missing = await verifyCertificate({ certId: 'CRYPT-DOES-NOT-EXIST', submittedData: validCanon });
  assert.equal(missing.status, 'NOT_FOUND');

  // Verify seeded revoked cert
  const rev = await verifyCertificate({
    certId: 'CRYPT-2026-003',
    submittedData: 'CRYPT-2026-003|Elena Vance|Blockchain Integrity & Audit|2026-04-12'
  });
  assert.equal(rev.status, 'REVOKED');

  // Non-admin blocked in LOCKED mode
  setContractMode('locked');
  setActiveAccount('student');
  const blockedIssue = await issueCertificate({
    certId: 'FORGED-1',
    studentName: 'Eve',
    course: 'Fake Degree',
    issuedDate: '2026-04-12'
  });
  assert.equal(blockedIssue.ok, false);
  assert.equal(blockedIssue.reverted, true);

  const blockedRevoke = revokeCertificate({ certId: 'CRYPT-2026-001', reason: 'Sabotage' });
  assert.equal(blockedRevoke.ok, false);
  assert.equal(blockedRevoke.reverted, true);

  // Non-admin succeeds in BREAK mode (teaching vulnerability)
  setContractMode('break');
  const exploited = await issueCertificate({
    certId: 'FORGED-2',
    studentName: 'Eve',
    course: 'Fake Degree',
    issuedDate: '2026-04-12'
  });
  assert.equal(exploited.ok, true);
  assert.equal(exploited.cert.insecureWrite, true);
});
