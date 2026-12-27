/**
 * Module 01: Home Page / Dashboard
 * Flagship dark conference hero, live 64-tile SHA-256 teaser, bold BUILD / BREAK / LOCK
 * track panels, and clean editorial index of all 9 interactive modules.
 */
import { sha256Hex } from '../core/crypto.js';
import { getState } from '../core/store.js';
import { bindHashTileInspectors, renderHashTilesMarkup } from '../components/hashTiles.js';

const MODULE_INDEX = [
  { num: '02', title: 'Hash Generator', track: 'BUILD', desc: 'Type any fictional record and watch a single character scramble all 64 SHA-256 colour tiles.', href: '#/hash' },
  { num: '03', title: 'Certificate Registration', track: 'BUILD', desc: 'Compute a canonical SHA-256 fingerprint and anchor it into the simulated registry or MetaMask.', href: '#/register' },
  { num: '04', title: 'Certificate Verification', track: 'LOCK', desc: 'Compare submitted record data or raw hashes against the registry: Verified, Mismatch, Not Found, or Revoked.', href: '#/verify' },
  { num: '05', title: 'Block Viewer', track: 'BUILD', desc: 'Inspect hash-linked blocks and tamper with an earlier record to watch every downstream link fracture.', href: '#/blocks' },
  { num: '06', title: 'Access Control Lab', track: 'BREAK', desc: 'Toggle between the vulnerable and locked Solidity contracts and test unauthorized issuance as a non-admin.', href: '#/access' },
  { num: '07', title: 'Certificate Revocation', track: 'LOCK', desc: 'Revoke a previously issued certificate as admin and verify it immediately reports as invalid.', href: '#/revoke' },
  { num: '08', title: 'Audit Trail', track: 'LOCK', desc: 'Inspect emitted issuance, revocation, and blocked access events — with CSV export and privacy notes.', href: '#/audit' },
  { num: '09', title: 'Mini Challenge', track: 'BREAK', desc: 'Four hands-on missions testing tampering detection, missing records, unauthorized writes, and Solidity fixes.', href: '#/challenge' }
];

export async function renderHome(container) {
  const state = getState();
  const initialText = 'CRYPT-2026-001|Maya Chen|Applied Cryptography Foundations|2026-04-12';
  const initialHash = await sha256Hex(initialText);

  const completedMissions = Object.values(state.challengeProgress).filter(Boolean).length;

  container.classList.add('full-bleed');
  container.innerHTML = `
    <section class="hero">
      <div class="hero-inner">
        <div>
          <div class="hero-eyebrow">
            <span class="pulse" aria-hidden="true"></span>
            <span>Interactive Security &amp; Blockchain Workshop</span>
          </div>
          <h1 class="hero-title">
            BUILD.<br />
            <span class="grad-break">BREAK.</span><br />
            <span class="grad-lock">LOCK.</span>
          </h1>
          <p class="hero-sub">
            Hands-on lab for cryptographic hashing, certificate integrity, hash-linked blockchain records, and smart-contract access control. No wallet or local blockchain required.
          </p>
          <div class="hero-actions">
            <a href="#/hash" class="btn btn-primary">Launch Hash Lab →</a>
            <a href="#/access" class="btn btn-danger">Try Break Mode</a>
            <a href="#/challenge" class="btn btn-ghost">Mini Challenge (${completedMissions}/4)</a>
          </div>
          <div class="hero-meta-row">
            <div>
              <div class="hero-stat-val">${state.certificates.length}</div>
              <div class="hero-stat-lbl">Registered Blocks</div>
            </div>
            <div>
              <div class="hero-stat-val">${state.auditEvents.length}</div>
              <div class="hero-stat-lbl">Audit Events</div>
            </div>
            <div>
              <div class="hero-stat-val">${state.contractMode === 'locked' ? 'LOCKED' : 'BREAK'}</div>
              <div class="hero-stat-lbl">Contract Mode</div>
            </div>
          </div>
        </div>

        <div class="hero-live-panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <div>
              <div class="panel-label">Signature Element · Live Web Crypto SHA-256</div>
              <div class="panel-title">64-Tile Fingerprint Visualizer</div>
            </div>
            <span class="badge badge-lock">REAL SHA-256</span>
          </div>
          <div class="field">
            <label for="hero-hash-input">Edit one character to watch the avalanche effect</label>
            <input id="hero-hash-input" class="input mono" type="text" value="${initialText}" autocomplete="off" spellcheck="false" />
          </div>
          <div id="hero-tiles-slot">
            ${renderHashTilesMarkup(initialHash, { label: '256-bit Digest · 64 Hex Nibbles', idPrefix: 'hero' })}
          </div>
          <div class="hash-string-box" id="hero-hash-hex">${initialHash}</div>
        </div>
      </div>
    </section>

    <section class="tracks-section" aria-label="Workshop tracks">
      <div class="track-strip">
        <div class="track-band build">
          <div class="stack" style="gap:10px">
            <span class="panel-label" style="color:var(--build)">Track 01 · Foundations</span>
            <h3>Build</h3>
            <p>Generate real SHA-256 fingerprints, register fictional certificate hashes, and observe how each record links to the one before it.</p>
          </div>
          <div class="track-links">
            <a class="track-link" href="#/hash"><span>02 · Digital Hash Generator</span><span>→</span></a>
            <a class="track-link" href="#/register"><span>03 · Certificate Registration</span><span>→</span></a>
            <a class="track-link" href="#/blocks"><span>05 · Blockchain Record Viewer</span><span>→</span></a>
          </div>
        </div>

        <div class="track-band break">
          <div class="stack" style="gap:10px">
            <span class="panel-label" style="color:#ff5c85">Track 02 · Adversarial Lab</span>
            <h3>Break</h3>
            <p>Tamper with a single letter in a certificate, break a block link, and exploit a deliberately vulnerable contract missing access control.</p>
          </div>
          <div class="track-links">
            <a class="track-link" href="#/access"><span>06 · Access Control Lab</span><span>→</span></a>
            <a class="track-link" href="#/blocks"><span>05 · Live Tamper Demo</span><span>→</span></a>
            <a class="track-link" href="#/challenge"><span>09 · Mini Challenge</span><span>→</span></a>
          </div>
        </div>

        <div class="track-band lock">
          <div class="stack" style="gap:10px">
            <span class="panel-label" style="color:var(--lock)">Track 03 · Defense &amp; Audit</span>
            <h3>Lock</h3>
            <p>Enforce <code>onlyAdmin</code> in Solidity, verify certificates by hash comparison, revoke invalid records, and inspect emitted events.</p>
          </div>
          <div class="track-links">
            <a class="track-link" href="#/verify"><span>04 · Certificate Verification</span><span>→</span></a>
            <a class="track-link" href="#/revoke"><span>07 · Certificate Revocation</span><span>→</span></a>
            <a class="track-link" href="#/audit"><span>08 · Audit Trail</span><span>→</span></a>
          </div>
        </div>
      </div>
    </section>

    <section class="module-index" aria-label="All workshop modules">
      <div class="page-header" style="margin-bottom:0">
        <div>
          <div class="page-kicker lock">Workshop Curriculum</div>
          <h2 style="font-size:clamp(1.7rem,3vw,2.5rem)">Nine Modules. One Seamless Flow.</h2>
        </div>
        <span class="panel-label">Keyboard shortcuts: press keys 1–9</span>
      </div>
      <div class="module-rows">
        ${MODULE_INDEX.map((m) => `
          <a href="${m.href}" class="module-row">
            <span class="module-row-num">${m.num}</span>
            <span class="module-row-title">${m.title}</span>
            <span class="module-row-desc">${m.desc}</span>
            <span class="module-row-cta">Open ${m.track} →</span>
          </a>
        `).join('')}
      </div>
    </section>
  `;

  bindHashTileInspectors(container.querySelector('#hero-tiles-slot'));

  const input = container.querySelector('#hero-hash-input');
  const slot = container.querySelector('#hero-tiles-slot');
  const hexBox = container.querySelector('#hero-hash-hex');

  input?.addEventListener('input', async () => {
    const digest = await sha256Hex(input.value);
    if (slot) {
      slot.innerHTML = renderHashTilesMarkup(digest, { label: '256-bit Digest · 64 Hex Nibbles', idPrefix: 'hero' });
      bindHashTileInspectors(slot);
    }
    if (hexBox) {
      hexBox.textContent = digest;
    }
  });
}
