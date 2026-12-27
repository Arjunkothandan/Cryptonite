/**
 * Module 02: Digital Hash Generator
 * Dual-record live SHA-256 comparison with 64 coloured tiles, diff highlighting,
 * and nibble/bit avalanche metrics.
 */
import { compareHashes, sha256Hex } from '../core/crypto.js';
import { getState, markChallengeStep, updateHashInputs } from '../core/store.js';
import { bindHashTileInspectors, renderHashTilesMarkup } from '../components/hashTiles.js';
import { showToast } from '../components/toast.js';

export async function renderHashGenerator(container) {
  container.classList.remove('full-bleed');
  const state = getState();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-kicker build">Module 02 · Build Track</div>
        <h1 class="page-title">Digital Hash Generator</h1>
        <p class="page-lead">
          SHA-256 turns any input into a fixed 64-character hexadecimal fingerprint (256 bits). Change a single letter, space, or digit and watch the <strong>avalanche effect</strong> rewrite almost every coloured tile.
        </p>
      </div>
      <div class="row-wrap">
        <button type="button" id="preset-match" class="btn btn-ghost btn-sm">Set Identical</button>
        <button type="button" id="preset-one-char" class="btn btn-ghost btn-sm">1-Char Typo</button>
        <button type="button" id="preset-grade" class="btn btn-danger btn-sm">Tamper Course</button>
      </div>
    </div>

    <div class="stack" style="gap:20px">
      <div class="metric-strip" id="hash-metrics">
        <div class="metric-cell">
          <div class="metric-value" id="metric-status">—</div>
          <div class="metric-label">Comparison Status</div>
        </div>
        <div class="metric-cell">
          <div class="metric-value" id="metric-tiles">—</div>
          <div class="metric-label">Tiles Changed (of 64)</div>
        </div>
        <div class="metric-cell">
          <div class="metric-value" id="metric-bits">—</div>
          <div class="metric-label">Bit Avalanche Rate</div>
        </div>
      </div>

      <div class="split-grid">
        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title">Record A · Original</span>
            <button type="button" id="copy-hash-a" class="btn btn-ghost btn-sm">Copy Hash</button>
          </div>
          <div class="field">
            <label for="hash-input-a">Canonical text or fictional record</label>
            <textarea id="hash-input-a" class="textarea" spellcheck="false"></textarea>
          </div>
          <div id="tiles-slot-a"></div>
          <div class="hash-string-box" id="hex-out-a">—</div>
        </div>

        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title">Record B · Edited / Submitted</span>
            <button type="button" id="copy-hash-b" class="btn btn-ghost btn-sm">Copy Hash</button>
          </div>
          <div class="field">
            <label for="hash-input-b">Modify any character to compare</label>
            <textarea id="hash-input-b" class="textarea" spellcheck="false"></textarea>
          </div>
          <div id="tiles-slot-b"></div>
          <div class="hash-string-box" id="hex-out-b">—</div>
        </div>
      </div>

      <div class="callout ok">
        <div>
          <strong>Canonical workshop format:</strong>
          <code>certId|studentName|course|issuedDate</code>.
          Both this page and Registration / Verification use the exact same format so every participant gets an identical SHA-256 hash — including inside Remix IDE and Hardhat.
        </div>
      </div>
    </div>
  `;

  const inputA = container.querySelector('#hash-input-a');
  const inputB = container.querySelector('#hash-input-b');
  const slotA = container.querySelector('#tiles-slot-a');
  const slotB = container.querySelector('#tiles-slot-b');
  const hexA = container.querySelector('#hex-out-a');
  const hexB = container.querySelector('#hex-out-b');
  const mStatus = container.querySelector('#metric-status');
  const mTiles = container.querySelector('#metric-tiles');
  const mBits = container.querySelector('#metric-bits');

  inputA.value = state.lastHashInputA;
  inputB.value = state.lastHashInputB;

  let currentA = '';
  let currentB = '';

  async function recompute() {
    updateHashInputs(inputA.value, inputB.value);
    const [digestA, digestB] = await Promise.all([
      sha256Hex(inputA.value),
      sha256Hex(inputB.value)
    ]);
    currentA = digestA;
    currentB = digestB;

    const cmp = compareHashes(digestA, digestB);
    hexA.textContent = digestA;
    hexB.textContent = digestB;

    slotA.innerHTML = renderHashTilesMarkup(digestA, {
      label: 'Original Fingerprint (64 tiles)',
      idPrefix: 'gen-a'
    });
    slotB.innerHTML = renderHashTilesMarkup(digestB, {
      label: cmp.exactMatch
        ? 'Comparison Fingerprint — All 64 tiles match'
        : `Comparison Fingerprint — ${cmp.changedTiles} changed tiles pulsing`,
      diffIndices: cmp.exactMatch ? null : cmp.diffIndices,
      idPrefix: 'gen-b'
    });

    bindHashTileInspectors(slotA);
    bindHashTileInspectors(slotB);

    if (cmp.exactMatch) {
      mStatus.textContent = 'EXACT MATCH';
      mStatus.style.color = 'var(--lock)';
      mTiles.textContent = '0 / 64';
      mBits.textContent = '0%';
    } else {
      mStatus.textContent = 'MISMATCH';
      mStatus.style.color = '#ff5c85';
      mTiles.textContent = `${cmp.changedTiles} / 64`;
      mBits.textContent = `${cmp.bitAvalanchePercent}%`;
      if (inputA.value !== inputB.value) {
        markChallengeStep('tamperFound');
      }
    }
  }

  inputA.addEventListener('input', recompute);
  inputB.addEventListener('input', recompute);

  container.querySelector('#preset-match')?.addEventListener('click', () => {
    inputB.value = inputA.value;
    recompute();
  });

  container.querySelector('#preset-one-char')?.addEventListener('click', () => {
    inputA.value = 'CRYPT-2026-001|Maya Chen|Applied Cryptography Foundations|2026-04-12';
    inputB.value = 'CRYPT-2026-001|Maya Chen|Applied Cryptography Foundation|2026-04-12';
    recompute();
  });

  container.querySelector('#preset-grade')?.addEventListener('click', () => {
    inputA.value = 'CRYPT-2026-002|Arjun Nair|Smart Contract Security Lab|2026-04-12';
    inputB.value = 'CRYPT-2026-002|Arjun Nair|Principal Security Architect|2026-04-12';
    recompute();
  });

  const copyText = async (txt, label) => {
    try {
      await navigator.clipboard.writeText(txt);
      showToast(`${label} copied to clipboard.`, 'ok');
    } catch {
      showToast('Copy failed — select the hash text manually.', 'error');
    }
  };

  container.querySelector('#copy-hash-a')?.addEventListener('click', () => copyText(currentA, 'Hash A'));
  container.querySelector('#copy-hash-b')?.addEventListener('click', () => copyText(currentB, 'Hash B'));

  await recompute();
}
