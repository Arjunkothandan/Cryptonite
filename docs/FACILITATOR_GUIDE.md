# Cryptonite: Build, Break & Lock — Facilitator Guide

## Workshop Duration
60–90 minutes (adjustable). Designed for 1–2 participants per laptop with a projector.

## Learning Objectives
By the end of the session, participants can:
1. Explain why a tiny edit changes almost every bit of a SHA-256 hash (avalanche effect).
2. Verify certificate integrity by comparing hashes — not merely checking if an ID exists.
3. Explain how `previousHash` links records into a tamper-evident chain.
4. Contrast Broken Access Control (`VulnerableCertificateRegistry.sol`) with on-chain `onlyAdmin` enforcement (`CertificateRegistry.sol`).
5. Explain why revocation preserves history and why blockchain events are public, not private logs.

## Suggested Agenda

| Time | Segment | Module |
|------|---------|--------|
| 00–05 min | Intro, theme & fictional-data rule | 01 Home |
| 05–15 min | Live avalanche demo on projector (64 coloured tiles) | 02 Hash Generator |
| 15–25 min | Register a fictional certificate & inspect canonical format | 03 Registration |
| 25–35 min | Run all 4 verdicts: Valid, Tampered, Revoked, Unknown | 04 Verification |
| 35–45 min | Live Tamper Demo in Block Viewer | 05 Block Viewer |
| 45–60 min | **Break & Lock** Access Control lab (+ optional Remix VM) | 06 Access Control |
| 60–70 min | Revocation & Audit Trail CSV inspection | 07 & 08 |
| 70–85 min | Hands-on Mini Challenge & group debrief | 09 Mini Challenge |

## Facilitator Tips
- Use keyboard shortcuts **`1`–`9`** while presenting so transitions look seamless on the projector.
- In Module 02, invite a volunteer to delete a **single letter** and count how many of the 64 tiles pulse crimson.
- In Module 06, emphasize: *"Hiding the button in HTML is not security. The smart contract itself must reject unauthorized callers."*
- Remind participants to click **Reset Demo Data** in the footer if their sandbox gets messy.

## Key Integrity Caveat to Cover
State clearly before wrap-up:
> "A matching hash tells us the data has not changed since registration. It does **not** guarantee the certificate's claim is honest or that the issuer key belongs to a legitimate organization."
