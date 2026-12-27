/**
 * Module 04: Certificate Verification
 * Compares the recalculated SHA-256 hash against the stored hash and checks revocation.
 * Reports exact verdict: VERIFIED, HASH MISMATCH, NOT FOUND, or REVOKED.
 */
import { buildCanonicalRecord, compareHashes } from '../core/crypto.js';
import { escapeHtml, formatTime, shortAddr } from '../core/escape.js';
import { getState, markChallengeStep, verifyCertificate } from '../core/store.js';
import { bindHashTileInspectors, renderHashTilesMarkup } from '../components/hashTiles.js';

export async function renderVerification(container) {
  container.classList.remove('full-bleed');
  const state = getState();

  const certOptions = state.certificates
    .map((c) => `<option value="${escapeHtml(c.certId)}">${escapeHtml(c.certId)} — ${escapeHtml(c.studentName)}${c.revoked ? ' (REVOKED)' : ''}</option>`)
    .join('');

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-kicker lock">Module 04 · Lock Track</div>
        <h1 class="page-title">Certificate Verification</h1>
        <p class="page-lead">
          Checking whether a Certificate ID exists is <strong>never enough</strong>. Verification recalculates the SHA-256 hash of the submitted data, compares all 64 hex tiles against the registered fingerprint, and checks revocation status.
        </p>
      </div>
      <div class="row-wrap">
        <button type="button" id="load-valid-btn" class="btn btn-ghost btn-sm">Load Valid</button>
        <button type="button" id="load-tampered-btn" class="btn btn-danger btn-sm">Load Tampered</button>
        <button type="button" id="load-revoked-btn" class="btn btn-ghost btn-sm">Load Revoked</button>
        <button type="button" id="load-missing-btn" class="btn btn-ghost btn-sm">Load Unknown</button>
      </div>
    </div>

    <div class="split-grid-asym">
      <form id="verify-form" class="panel stack">
        <div class="panel-title">Submitted Certificate</div>

        <div class="field">
          <label for="ver-id">Certificate ID</label>
          <input id="ver-id" class="input mono" list="cert-id-list" value="CRYPT-2026-001" required />
          <datalist id="cert-id-list">${certOptions}</datalist>
        </div>

        <div class="field">
          <label for="ver-mode">Verification Input Method</label>
          <select id="ver-mode" class="select">
            <option value="fields">Structured Certificate Fields (auto-hash)</option>
            <option value="raw">Raw Canonical String</option>
            <option value="hash">Direct SHA-256 Hash</option>
          </select>
        </div>

        <div id="fields-group" class="stack">
          <div class="field">
            <label for="ver-name">Student Name</label>
            <input id="ver-name" class="input" type="text" value="Maya Chen" />
          </div>
          <div class="field">
            <label for="ver-course">Course</label>
            <input id="ver-course" class="input" type="text" value="Applied Cryptography Foundations" />
          </div>
          <div class="field">
            <label for="ver-date">Issued Date</label>
            <input id="ver-date" class="input mono" type="date" value="2026-04-12" />
          </div>
        </div>

        <div id="raw-group" class="field" hidden>
          <label for="ver-raw">Canonical String</label>
          <textarea id="ver-raw" class="textarea" placeholder="CRYPT-2026-001|Maya Chen|Applied Cryptography Foundations|2026-04-12"></textarea>
        </div>

        <div id="hash-group" class="field" hidden>
          <label for="ver-hash">Submitted SHA-256 Hash (64 hex chars)</label>
          <textarea id="ver-hash" class="textarea" placeholder="Paste 64-character hex SHA-256 digest"></textarea>
        </div>

        <button type="submit" class="btn btn-primary">Verify Integrity →</button>

        <div class="callout">
          <div>
            <strong>Integrity limitation:</strong> A matching hash proves the submitted data matches the registered fingerprint — it does <em>not</em> prove the certificate's claims are true or that the issuer is trustworthy.
          </div>
        </div>
      </form>

      <div id="verify-output" class="stack">
        <div class="panel">
          <p style="color:var(--ink-muted)">Select a sample button or submit the form to run hash verification.</p>
        </div>
      </div>
    </div>
  `;

  const idEl = container.querySelector('#ver-id');
  const modeEl = container.querySelector('#ver-mode');
  const fieldsGroup = container.querySelector('#fields-group');
  const rawGroup = container.querySelector('#raw-group');
  const hashGroup = container.querySelector('#hash-group');
  const nameEl = container.querySelector('#ver-name');
  const courseEl = container.querySelector('#ver-course');
  const dateEl = container.querySelector('#ver-date');
  const rawEl = container.querySelector('#ver-raw');
  const hashEl = container.querySelector('#ver-hash');
  const outputEl = container.querySelector('#verify-output');

  const syncMode = () => {
    fieldsGroup.hidden = modeEl.value !== 'fields';
    rawGroup.hidden = modeEl.value !== 'raw';
    hashGroup.hidden = modeEl.value !== 'hash';
  };
  modeEl.addEventListener('change', syncMode);

  async function runVerify() {
    let submittedData = '';
    let submittedHash = '';

    if (modeEl.value === 'fields') {
      submittedData = buildCanonicalRecord({
        certId: idEl.value.trim().toUpperCase(),
        studentName: nameEl.value,
        course: courseEl.value,
        issuedDate: dateEl.value
      });
    } else if (modeEl.value === 'raw') {
      submittedData = rawEl.value.trim();
    } else {
      submittedHash = hashEl.value.trim();
    }

    const res = await verifyCertificate({
      certId: idEl.value,
      submittedData,
      submittedHash
    });

    if (res.status === 'NOT_FOUND') {
      markChallengeStep('unregisteredChecked');
    }

    const verdictClass = res.status.toLowerCase();
    const verdictLabel =
      res.status === 'VERIFIED' ? 'VERIFIED' :
      res.status === 'HASH_MISMATCH' ? 'HASH MISMATCH' :
      res.status === 'REVOKED' ? 'REVOKED' : 'CERTIFICATE NOT FOUND';

    const badgeClass =
      res.status === 'VERIFIED' ? 'badge-verified' :
      res.status === 'NOT_FOUND' ? 'badge-notfound' : 'badge-revoked';

    let compareHtml = '';
    if (res.storedHash) {
      const cmp = compareHashes(res.storedHash, res.computedHash);
      compareHtml = `
        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title">Hash Comparison (64 Tiles)</span>
            <span class="badge ${cmp.exactMatch ? 'badge-verified' : 'badge-mismatch'}">
              ${cmp.exactMatch ? '64 / 64 MATCH' : `${cmp.changedTiles} / 64 DIFFER (${cmp.bitAvalanchePercent}% bits)`}
            </span>
          </div>
          ${renderHashTilesMarkup(res.storedHash, { label: 'Registered On-Chain Hash', idPrefix: 'ver-stored' })}
          <div class="hash-string-box">${escapeHtml(res.storedHash)}</div>
          ${renderHashTilesMarkup(res.computedHash, {
            label: 'Submitted Hash (recalculated)',
            diffIndices: cmp.exactMatch ? null : cmp.diffIndices,
            idPrefix: 'ver-sub'
          })}
          <div class="hash-string-box">${escapeHtml(res.computedHash)}</div>
        </div>
      `;
    }

    outputEl.innerHTML = `
      <div class="verdict ${verdictClass}">
        <span class="badge ${badgeClass}">${verdictLabel}</span>
        <div class="verdict-title">${verdictLabel}</div>
        <p style="color:var(--ink-secondary);max-width:60ch">${escapeHtml(res.message)}</p>
        ${res.cert ? `
          <div class="block-meta" style="margin-top:16px;margin-bottom:0">
            <div class="block-kv">
              <div class="block-kv-k">Certificate ID / Block</div>
              <div class="block-kv-v">${escapeHtml(res.cert.certId)} · Block #${res.cert.blockIndex}</div>
            </div>
            <div class="block-kv">
              <div class="block-kv-k">Issued By / Date</div>
              <div class="block-kv-v">${escapeHtml(shortAddr(res.cert.issuedBy))} · ${escapeHtml(formatTime(res.cert.issuedAt))}</div>
            </div>
          </div>
        ` : ''}
      </div>
      ${compareHtml}
    `;

    bindHashTileInspectors(outputEl);
  }

  container.querySelector('#verify-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    runVerify();
  });

  container.querySelector('#load-valid-btn')?.addEventListener('click', () => {
    modeEl.value = 'fields';
    syncMode();
    idEl.value = 'CRYPT-2026-001';
    nameEl.value = 'Maya Chen';
    courseEl.value = 'Applied Cryptography Foundations';
    dateEl.value = '2026-04-12';
    runVerify();
  });

  container.querySelector('#load-tampered-btn')?.addEventListener('click', () => {
    modeEl.value = 'fields';
    syncMode();
    idEl.value = 'CRYPT-2026-001';
    nameEl.value = 'Maya Chen';
    courseEl.value = 'Principal Cryptography Architect'; // altered!
    dateEl.value = '2026-04-12';
    runVerify();
  });

  container.querySelector('#load-revoked-btn')?.addEventListener('click', () => {
    modeEl.value = 'fields';
    syncMode();
    idEl.value = 'CRYPT-2026-003';
    nameEl.value = 'Elena Vance';
    courseEl.value = 'Blockchain Integrity & Audit';
    dateEl.value = '2026-04-12';
    runVerify();
  });

  container.querySelector('#load-missing-btn')?.addEventListener('click', () => {
    modeEl.value = 'fields';
    syncMode();
    idEl.value = 'CRYPT-9999-404';
    nameEl.value = 'Ghost User';
    courseEl.value = 'Nonexistent Course';
    dateEl.value = '2026-04-12';
    runVerify();
  });

  await runVerify();
}
