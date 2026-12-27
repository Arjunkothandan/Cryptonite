# CRYPTONITE: Build, Break & Lock

An interactive workshop web application covering **SHA-256 cryptographic hashing**, **certificate integrity verification**, **hash-linked blockchain records**, **smart-contract access control**, **revocation**, and **audit trails**.

> **Educational Prototype · Fictional Data Only**
> Never enter real student names, grades, certificates, personal data, or private keys.

---

## Modules Included

| # | Module | Purpose |
|---|--------|---------|
| 01 | **Home** | Conference-style overview, live 64-tile hash teaser, Build / Break / Lock tracks |
| 02 | **Hash Generator** | Real Web Crypto SHA-256, dual comparison, glowing 64-tile diff & avalanche rate |
| 03 | **Registration** | Canonical certificate hashing, simulated registry (no wallet) + optional MetaMask |
| 04 | **Verification** | Hash comparison reporting `VERIFIED`, `HASH MISMATCH`, `NOT FOUND`, or `REVOKED` |
| 05 | **Block Viewer** | Hash-linked chain with live Tamper Demo showing downstream link breaks |
| 06 | **Access Control** | Toggle `LOCKED` (`onlyAdmin`) vs `BREAK` (vulnerable contract) with Solidity diff |
| 07 | **Revocation** | Admin-only revocation while preserving historical records |
| 08 | **Audit Trail** | Filterable event log (`CertificateIssued`, `CertificateRevoked`, `AccessDenied`) + CSV export |
| 09 | **Mini Challenge** | 4 hands-on missions with automatic progress tracking |

---

## Quick Start (Windows · PowerShell · npm)

```powershell
# 1. Install dependencies
npm install

# 2. Run the app locally
npm run dev

# 3. Run automated core tests
npm run test:core

# 4. Build for production
npm run build
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

---

## Keyboard Shortcuts

- Press keys **`1`–`9`** anywhere (outside an input field) to jump straight to Modules 01–09.
- Click the **Role pill** (`ADMIN` / `NON-ADMIN` / `AUDITOR`) or **Mode pill** (`LOCKED` / `BREAK`) in the top bar at any time.

---

## Remix IDE & Remix VM Walkthrough (No Wallet Required)

Both Solidity contracts are ready to copy directly into [Remix IDE](https://remix.ethereum.org):

1. Open Remix IDE and create two files inside `contracts/`:
   - `CertificateRegistry.sol` (copy from `contracts/CertificateRegistry.sol`)
   - `VulnerableCertificateRegistry.sol` (copy from `contracts/VulnerableCertificateRegistry.sol`)
2. Open the **Solidity Compiler** tab, choose compiler **`0.8.20`**, and click **Compile**.
3. Open **Deploy & Run Transactions** and set **Environment** to **Remix VM**.
4. Select **Account #1** (this becomes `admin`) and click **Deploy** on `CertificateRegistry`.
5. Compute a certificate's SHA-256 hash in Module 02 of this web app, prefix it with `0x`, and call `issueCertificate("CRYPT-2026-001", 0x...)`.
6. Call `verifyCertificate("CRYPT-2026-001", 0x...)` with the same hash (`VERIFIED`) and with a slightly modified hash (`HASH_MISMATCH`).
7. Switch **Account** in Remix to **Account #2** (non-admin) and try calling `issueCertificate` — observe the revert: `AccessControl: caller is not the admin`.
8. Repeat step 7 on `VulnerableCertificateRegistry` to demonstrate **Broken Access Control**.

---

## Optional Hardhat Tests

If you want to run the Solidity contract tests locally:

```powershell
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npm run test:contracts
```

Tests live in `test/CertificateRegistry.test.js`.

---

## Security Notes

- **Canonical hash format:** `certId|studentName|course|issuedDate`
- **Integrity limitation:** A matching SHA-256 hash proves the submitted data matches the registered fingerprint. It does **not** prove the certificate's claims are true or that the issuer is trustworthy.
- **Public events:** Solidity events are publicly readable on-chain and are **not** private application logs.
- **No secrets:** Never commit `.env` files or private keys.
- **Vulnerable contract:** `VulnerableCertificateRegistry.sol` is strictly for local teaching. Never deploy it to production.

---

## Supporting Workshop Documents

- [Facilitator Guide](docs/FACILITATOR_GUIDE.md)
- [Participant Worksheet](docs/PARTICIPANT_WORKSHEET.md)
