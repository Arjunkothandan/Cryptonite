/**
 * Module 05: Blockchain Record Viewer
 * Visualizes hash-linked blocks (blockIndex, previousHash, recordHash).
 * Includes an interactive non-destructive Tamper Demo: edit any block's payload
 * to watch its hash change and EVERY subsequent block link fracture in real time.
 */
import { GENESIS_HASH, buildCanonicalRecord, sha256Hex } from '../core/crypto.js';
import { escapeHtml, formatTime, shortAddr, shortHash } from '../core/escape.js';
import { getState } from '../core/store.js';
import { renderHashTilesMarkup } from '../components/hashTiles.js';

export async function renderBlockViewer(container) {
  container.classList.remove('full-bleed');
  const state = getState();

  // Ephemeral local overrides for teaching tamper-evidence without corrupting registry
  const tamperedDrafts = new Map();

  async function renderChain() {
    const blocks = [];
    let runningPrev = GENESIS_HASH;
    let chainBrokenFrom = null;

    for (let i = 0; i < state.certificates.length; i += 1) {
      const cert = state.certificates[i];
      const draft = tamperedDrafts.get(cert.certId);
      const effectiveCourse = draft !== undefined ? draft : cert.course;
      const effectiveCanonical = buildCanonicalRecord({
        certId: cert.certId,
        studentName: cert.studentName,
        course: effectiveCourse,
        issuedDate: cert.issuedDate
      });
      const recomputedHash = await sha256Hex(effectiveCanonical);
      const selfTampered = recomputedHash !== cert.recordHash;
      const linkBroken = cert.previousHash !== runningPrev;

      if ((selfTampered || linkBroken) && chainBrokenFrom === null) {
        chainBrokenFrom = cert.blockIndex;
      }

      const isInvalid = chainBrokenFrom !== null;

      blocks.push({
        cert,
        effectiveCourse,
        recomputedHash,
        selfTampered,
        linkBroken,
        isInvalid,
        expectedPrev: runningPrev
      });

      runningPrev = recomputedHash;
    }

    const chainStatusHtml = chainBrokenFrom === null
      ? `<span class="badge badge-verified">CHAIN INTACT · ${blocks.length} BLOCKS VALID</span>`
      : `<span class="badge badge-revoked">CHAIN BROKEN FROM BLOCK #${chainBrokenFrom}</span>`;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-kicker build">Module 05 · Build &amp; Break</div>
          <h1 class="page-title">Blockchain Record Viewer</h1>
          <p class="page-lead">
            Each block stores its own SHA-256 fingerprint <em>and</em> the hash of the block right before it (<code>previousHash</code>). Edit any course title below to see why changing history breaks every link that follows.
          </p>
        </div>
        <div class="row-wrap">
          ${chainStatusHtml}
          ${tamperedDrafts.size > 0 ? '<button type="button" id="restore-chain-btn" class="btn btn-primary btn-sm">Restore Chain</button>' : ''}
        </div>
      </div>

      <div class="chain-flow">
        <div class="panel panel-tight" style="border-style:dashed;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div class="mono" style="font-size:0.8rem;color:var(--ink-secondary)">
            <strong style="color:var(--ink-primary)">GENESIS ANCHOR (Block #0)</strong> · previousHash = <code>0x00000000…00000000</code>
          </div>
          <span class="badge badge-neutral">ROOT</span>
        </div>

        ${blocks.map((b) => {
          const stateClass = b.isInvalid ? 'is-broken' : b.cert.revoked ? 'is-revoked' : 'is-valid';
          return `
            <div class="chain-connector">
              <div class="chain-link-bar${b.isInvalid ? ' broken' : ''}"></div>
              <span style="color:${b.isInvalid ? '#ff6b8f' : 'var(--lock)'}">
                ${b.linkBroken
                  ? 'BROKEN LINK — previousHash does not match Block #' + (b.cert.blockIndex - 1)
                  : b.selfTampered
                    ? 'PAYLOAD ALTERED — current hash recomputed!'
                    : b.isInvalid
                      ? 'DOWNSTREAM IMPACT — ancestor block invalidated'
                      : 'HASH LINK VERIFIED → matches previous block'}
              </span>
            </div>

            <article class="block-card ${stateClass}" data-cert-id="${escapeHtml(b.cert.certId)}">
              <div class="block-head">
                <div class="row-wrap">
                  <span class="block-num">Block #${b.cert.blockIndex}</span>
                  <span class="mono" style="color:var(--ink-secondary);font-size:0.86rem">${escapeHtml(b.cert.certId)}</span>
                  ${b.cert.revoked ? '<span class="badge badge-revoked">REVOKED</span>' : ''}
                  ${b.cert.insecureWrite ? '<span class="badge badge-break">UNAUTH WRITE</span>' : ''}
                </div>
                <span class="badge ${b.isInvalid ? 'badge-revoked' : 'badge-verified'}">
                  ${b.isInvalid ? 'INVALID' : 'LINKED'}
                </span>
              </div>

              <div class="block-meta">
                <div class="block-kv">
                  <div class="block-kv-k">Student (Fictional)</div>
                  <div class="block-kv-v">${escapeHtml(b.cert.studentName)}</div>
                </div>
                <div class="block-kv">
                  <div class="block-kv-k">Issuer · Timestamp</div>
                  <div class="block-kv-v">${escapeHtml(shortAddr(b.cert.issuedBy))} · ${escapeHtml(formatTime(b.cert.issuedAt))}</div>
                </div>
                <div class="block-kv">
                  <div class="block-kv-k">Stored previousHash</div>
                  <div class="block-kv-v" style="color:${b.linkBroken ? '#ff6b8f' : 'var(--build)'}">${escapeHtml(shortHash(b.cert.previousHash, 14, 10))}</div>
                </div>
                <div class="block-kv">
                  <div class="block-kv-k">${b.selfTampered ? 'Recomputed Hash (CHANGED!)' : 'Current recordHash'}</div>
                  <div class="block-kv-v" style="color:${b.selfTampered ? '#ff6b8f' : 'var(--lock)'}">${escapeHtml(shortHash(b.recomputedHash, 14, 10))}</div>
                </div>
              </div>

              <div class="field" style="margin-bottom:12px">
                <label for="tamper-${escapeHtml(b.cert.certId)}">Tamper Demo — Edit course title to test chain integrity</label>
                <div class="row-wrap" style="flex-wrap:nowrap">
                  <input id="tamper-${escapeHtml(b.cert.certId)}" class="input mono tamper-input" type="text"
                         data-cert-id="${escapeHtml(b.cert.certId)}"
                         value="${escapeHtml(b.effectiveCourse)}" />
                  ${b.selfTampered ? `<button type="button" class="btn btn-ghost btn-sm reset-block-btn" data-cert-id="${escapeHtml(b.cert.certId)}">Revert</button>` : ''}
                </div>
              </div>

              ${renderHashTilesMarkup(b.recomputedHash, { compact: true, showInspector: false, idPrefix: `blk-${b.cert.blockIndex}` })}
            </article>
          `;
        }).join('')}
      </div>
    `;

    container.querySelector('#restore-chain-btn')?.addEventListener('click', () => {
      tamperedDrafts.clear();
      renderChain();
    });

    container.querySelectorAll('.reset-block-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        tamperedDrafts.delete(btn.dataset.certId);
        renderChain();
      });
    });

    container.querySelectorAll('.tamper-input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const cid = inp.dataset.certId;
        const original = state.certificates.find((c) => c.certId === cid);
        if (original && inp.value === original.course) {
          tamperedDrafts.delete(cid);
        } else {
          tamperedDrafts.set(cid, inp.value);
        }
        renderChain();
      });
    });
  }

  await renderChain();
}
