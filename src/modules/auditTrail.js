/**
 * Module 08: Audit Trail
 * Displays emitted smart-contract events (issuance, revocation, and blocked attempts)
 * with filtering and safe CSV export.
 */
import { escapeHtml, formatTime, sanitizeCsvCell, shortAddr, shortHash } from '../core/escape.js';
import { getState } from '../core/store.js';
import { showToast } from '../components/toast.js';

export async function renderAuditTrail(container) {
  container.classList.remove('full-bleed');
  const state = getState();
  let filterType = 'ALL';

  const badgeForType = (type) => {
    if (type === 'CertificateIssued') return 'badge-verified';
    if (type === 'CertificateRevoked') return 'badge-notfound';
    if (type === 'AccessDenied') return 'badge-build';
    return 'badge-break';
  };

  function renderView() {
    const filtered = filterType === 'ALL'
      ? state.auditEvents
      : state.auditEvents.filter((e) => e.type === filterType);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-kicker lock">Module 08 · Lock Track</div>
          <h1 class="page-title">Audit Trail</h1>
          <p class="page-lead">
            Every issuance, revocation, and access-control rejection emits a structured event showing <strong>who</strong> acted, <strong>what</strong> changed, and <strong>when</strong>.
          </p>
        </div>
        <div class="row-wrap">
          <select id="audit-filter" class="select" style="width:auto">
            <option value="ALL"${filterType === 'ALL' ? ' selected' : ''}>All Events (${state.auditEvents.length})</option>
            <option value="CertificateIssued"${filterType === 'CertificateIssued' ? ' selected' : ''}>CertificateIssued</option>
            <option value="CertificateRevoked"${filterType === 'CertificateRevoked' ? ' selected' : ''}>CertificateRevoked</option>
            <option value="AccessDenied"${filterType === 'AccessDenied' ? ' selected' : ''}>AccessDenied (Blocked)</option>
            <option value="UnauthorizedIssue"${filterType === 'UnauthorizedIssue' ? ' selected' : ''}>UnauthorizedIssue (Exploit)</option>
            <option value="UnauthorizedRevoke"${filterType === 'UnauthorizedRevoke' ? ' selected' : ''}>UnauthorizedRevoke (Exploit)</option>
          </select>
          <button type="button" id="export-csv-btn" class="btn btn-ghost btn-sm">Export CSV</button>
        </div>
      </div>

      <div class="callout" style="margin-bottom:20px">
        <div>
          <strong>Important distinction:</strong> Blockchain events are <em>public and permanently readable</em> — they are not the same as a private application audit log. Never emit sensitive personal details inside Solidity events.
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Event</th>
              <th>Cert ID</th>
              <th>Actor</th>
              <th>Mode</th>
              <th>Block / Timestamp</th>
              <th>Details &amp; Tx Hash</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0
              ? '<tr><td colspan="6" style="color:var(--ink-muted);text-align:center;padding:28px">No matching audit events yet.</td></tr>'
              : filtered.map((evt) => `
                <tr>
                  <td><span class="badge ${badgeForType(evt.type)}">${escapeHtml(evt.type)}</span></td>
                  <td class="mono">${escapeHtml(evt.certId)}</td>
                  <td class="mono" style="font-size:0.78rem">
                    ${escapeHtml(evt.actorRole)}<br/>
                    <span style="color:var(--ink-muted)">${escapeHtml(shortAddr(evt.actor))}</span>
                  </td>
                  <td><span class="badge ${evt.mode === 'BREAK' ? 'badge-break' : 'badge-neutral'}">${escapeHtml(evt.mode)}</span></td>
                  <td class="mono" style="font-size:0.76rem;color:var(--ink-secondary)">
                    #${evt.blockIndex}<br/>${escapeHtml(formatTime(evt.timestamp))}
                  </td>
                  <td style="font-size:0.84rem">
                    ${escapeHtml(evt.detail)}<br/>
                    <span class="mono" style="font-size:0.72rem;color:var(--ink-muted)">tx: ${escapeHtml(shortHash(evt.txHash, 10, 6))}</span>
                  </td>
                </tr>
              `).join('')}
          </tbody>
        </table>
      </div>
    `;

    container.querySelector('#audit-filter')?.addEventListener('change', (e) => {
      filterType = e.target.value;
      renderView();
    });

    container.querySelector('#export-csv-btn')?.addEventListener('click', () => {
      const headers = ['Event', 'CertID', 'Actor', 'Role', 'Mode', 'BlockIndex', 'Timestamp', 'TxHash', 'Detail'];
      const rows = filtered.map((e) => [
        e.type, e.certId, e.actor, e.actorRole, e.mode, e.blockIndex, e.timestamp, e.txHash, e.detail
      ].map(sanitizeCsvCell).join(','));
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cryptonite-audit-trail.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported audit trail CSV.', 'ok');
    });
  }

  renderView();
}
