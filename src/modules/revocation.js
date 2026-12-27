/**
 * Module 07: Certificate Revocation
 * Admin-only revocation workflow ensuring revoked certificates report as invalid
 * during verification while preserving the historical record for auditability.
 */
import { escapeHtml, formatTime, shortAddr } from '../core/escape.js';
import { getActiveAccount, getState, revokeCertificate } from '../core/store.js';
import { showToast } from '../components/toast.js';

export async function renderRevocation(container) {
  container.classList.remove('full-bleed');
  const state = getState();
  const actor = getActiveAccount();

  const activeCerts = state.certificates.filter((c) => !c.revoked);
  const revokedCerts = state.certificates.filter((c) => c.revoked);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-kicker lock">Module 07 · Lock Track</div>
        <h1 class="page-title">Certificate Revocation</h1>
        <p class="page-lead">
          Blockchains are append-only: you don't silently delete a mistake. Instead, an authorized administrator marks the certificate as <strong>REVOKED</strong>, leaving a transparent audit record.
        </p>
      </div>
      <span class="badge ${actor.id === 'admin' ? 'badge-lock' : 'badge-break'}">
        CALLER: ${escapeHtml(actor.shortLabel)}
      </span>
    </div>

    <div class="split-grid-asym">
      <form id="revoke-form" class="panel stack">
        <div class="panel-title">Revoke a Certificate</div>
        <div class="field">
          <label for="rev-id">Select Certificate ID</label>
          <select id="rev-id" class="select mono" required>
            ${activeCerts.length === 0
              ? '<option value="">No active certificates remaining</option>'
              : activeCerts.map((c) => `<option value="${escapeHtml(c.certId)}">${escapeHtml(c.certId)} — ${escapeHtml(c.studentName)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="rev-reason">Revocation Reason</label>
          <input id="rev-reason" class="input" type="text" placeholder="e.g., Issued in error / credential expired" value="Superseded by corrected workshop record" maxlength="140" />
        </div>
        <button type="submit" class="btn btn-danger" ${activeCerts.length === 0 ? 'disabled' : ''}>
          Revoke Certificate
        </button>
        <div id="rev-result"></div>
      </form>

      <div class="panel stack">
        <div class="panel-head" style="margin-bottom:0">
          <span class="panel-title">Registry Status Overview</span>
          <span class="mono" style="font-size:0.78rem;color:var(--ink-muted)">
            ${activeCerts.length} Active · ${revokedCerts.length} Revoked
          </span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Cert ID</th>
                <th>Student</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${state.certificates.map((c) => `
                <tr>
                  <td class="mono">${escapeHtml(c.certId)}</td>
                  <td>${escapeHtml(c.studentName)}</td>
                  <td>
                    <span class="badge ${c.revoked ? 'badge-revoked' : 'badge-verified'}">
                      ${c.revoked ? 'REVOKED' : 'ACTIVE'}
                    </span>
                  </td>
                  <td style="font-size:0.8rem;color:var(--ink-secondary)">
                    ${c.revoked
                      ? `${escapeHtml(c.revokeReason)}<br/><span class="mono" style="color:var(--ink-muted)">${escapeHtml(formatTime(c.revokedAt))}</span>`
                      : `Issued by ${escapeHtml(shortAddr(c.issuedBy))}`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#revoke-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const certId = container.querySelector('#rev-id')?.value;
    const reason = container.querySelector('#rev-reason')?.value;
    const res = revokeCertificate({ certId, reason });
    const out = container.querySelector('#rev-result');

    if (!res.ok) {
      out.innerHTML = `<div class="callout danger"><div><strong>Blocked:</strong> ${escapeHtml(res.reason)}</div></div>`;
      showToast(`Revocation blocked: ${res.reason}`, 'error');
      return;
    }

    showToast(`${certId} revoked successfully.`, 'ok');
    renderRevocation(container);
  });
}
