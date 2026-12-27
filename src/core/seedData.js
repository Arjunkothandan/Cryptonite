/**
 * Fictional workshop accounts and initial seed records.
 * ZERO real personal data, ZERO real private keys.
 */
export const ACCOUNTS = [
  {
    id: 'admin',
    label: 'Admin / Issuer',
    shortLabel: 'ADMIN',
    role: 'Authorized Issuer',
    address: '0xA1D0F7C9204E5B8819D32C1104F8B9C6E2110A01',
    description: 'Contract deployer. Allowed to issue and revoke certificates in LOCKED mode.'
  },
  {
    id: 'student',
    label: 'Participant / Attacker',
    shortLabel: 'NON-ADMIN',
    role: 'Unprivileged Account',
    address: '0xB4D1009C44FE82AA31701B29D54E63F08C920042',
    description: 'Ordinary account. Blocked by `onlyAdmin` in LOCKED mode — succeeds in BREAK mode.'
  },
  {
    id: 'auditor',
    label: 'External Auditor',
    shortLabel: 'AUDITOR',
    role: 'Read-Only Reviewer',
    address: '0x0D1755A8B29C14E7630F9A8210C4D33E11840099',
    description: 'Can inspect hashes, verify records, and read the event trail — cannot issue or revoke.'
  }
];

export const SEED_CERTIFICATES = [
  {
    certId: 'CRYPT-2026-001',
    studentName: 'Maya Chen',
    course: 'Applied Cryptography Foundations',
    issuedDate: '2026-04-12',
    issuedAt: '2026-04-12T09:15:00.000Z',
    issuedBy: '0xA1D0F7C9204E5B8819D32C1104F8B9C6E2110A01',
    revoked: false,
    revokedAt: null,
    revokeReason: '',
    txHash: '0x4a9e8f12c3b4d5e67890a1b2c3d4e5f67890123456789abcdef01234567890ab'
  },
  {
    certId: 'CRYPT-2026-002',
    studentName: 'Arjun Nair',
    course: 'Smart Contract Security Lab',
    issuedDate: '2026-04-12',
    issuedAt: '2026-04-12T09:42:18.000Z',
    issuedBy: '0xA1D0F7C9204E5B8819D32C1104F8B9C6E2110A01',
    revoked: false,
    revokedAt: null,
    revokeReason: '',
    txHash: '0x7c1d4b88e2a0f9345678b1c2d3e4f5061728394a5b6c7d8e9f00112233445566'
  },
  {
    certId: 'CRYPT-2026-003',
    studentName: 'Elena Vance',
    course: 'Blockchain Integrity & Audit',
    issuedDate: '2026-04-12',
    issuedAt: '2026-04-12T10:11:05.000Z',
    issuedBy: '0xA1D0F7C9204E5B8819D32C1104F8B9C6E2110A01',
    revoked: true,
    revokedAt: '2026-04-12T11:05:44.000Z',
    revokeReason: 'Duplicate enrollment record issued during lab rehearsal',
    txHash: '0x91e3a6f0b7c2d8456712349876543210fedcba9876543210abcdef1234567890'
  }
];
