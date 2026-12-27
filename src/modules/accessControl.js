/**
 * Module 06: Access Control — Build & Break
 * Safe interactive demo of Broken Access Control (SWC-105 / OWASP) vs `onlyAdmin` protection.
 * Includes side-by-side comparison of CertificateRegistry.sol and VulnerableCertificateRegistry.sol.
 */
import { escapeHtml, shortAddr } from '../core/escape.js';
import {
  getAccounts,
  getActiveAccount,
  getState,
  issueCertificate,
  markChallengeStep,
  revokeCertificate,
  setActiveAccount,
  setContractMode
} from '../core/store.js';
import { showToast } from '../components/toast.js';

export async function renderAccessControl(container) {
  container.classList.remove('full-bleed');
  const state = getState();
  const accounts = getAccounts();
  const active = getActiveAccount();
  const isLocked = state.contractMode === 'locked';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-kicker break">Module 06 · Break &amp; Lock Lab</div>
        <h1 class="page-title">Access Control</h1>
        <p class="page-lead">
          What happens when a smart contract forgets to check <code>msg.sender</code>? Switch to a <strong>Non-Admin</strong> account, toggle between <strong>BREAK</strong> (vulnerable) and <strong>LOCKED</strong> (secure), and test unauthorized issuance.
        </p>
      </div>
      <div class="row-wrap">
        <button type="button" id="mode-locked-btn" class="btn ${isLocked ? 'btn-primary' : 'btn-ghost'}">LOCKED (Secure)</button>
        <button type="button" id="mode-break-btn" class="btn ${!isLocked ? 'btn-danger' : 'btn-ghost'}">BREAK (Vulnerable)</button>
      </div>
    </div>

    <div class="stack" style="gap:22px">
      <div class="panel stack">
        <div class="panel-head" style="margin-bottom:0">
          <span class="panel-title">Step 1 · Choose Active Simulated Account (<code>msg.sender</code>)</span>
          <span class="badge ${active.id === 'admin' ? 'badge-lock' : 'badge-break'}">ACTIVE: ${escapeHtml(active.shortLabel)}</span>
        </div>
        <div class="account-grid">
          ${accounts.map((acc) => `
            <button type="button" class="account-btn ${active.id === acc.id ? `active ${acc.id}` : ''}" data-account-id="${escapeHtml(acc.id)}">
              <div class="row-wrap" style="justify-content:space-between;margin-bottom:6px">
                <strong style="font-family:var(--font-display)">${escapeHtml(acc.label)}</strong>
                <span class="badge ${acc.id === 'admin' ? 'badge-lock' : acc.id === 'auditor' ? 'badge-build' : 'badge-break'}">${escapeHtml(acc.shortLabel)}</span>
              </div>
              <div class="mono" style="font-size:0.74rem;color:var(--ink-muted);margin-bottom:6px">${escapeHtml(shortAddr(acc.address))}</div>
              <div style="font-size:0.8rem;color:var(--ink-secondary)">${escapeHtml(acc.description)}</div>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="split-grid">
        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title">Step 2 · Run Privilege Test</span>
            <span class="badge ${isLocked ? 'badge-lock' : 'badge-break'}">${isLocked ? 'onlyAdmin ON' : 'NO ACCESS CHECK'}</span>
          </div>
          <p style="font-size:0.9rem;color:var(--ink-secondary)">
            Test issuing a forged certificate or revoking <code>CRYPT-2026-001</code> using <strong>${escapeHtml(active.label)}</strong> against the currently selected contract.
          </p>
          <div class="row-wrap">
            <button type="button" id="test-issue-btn" class="btn btn-danger">Attempt Issue Certificate</button>
            <button type="button" id="test-revoke-btn" class="btn btn-ghost">Attempt Revoke CRYPT-2026-001</button>
          </div>
          <div id="ac-result"></div>
        </div>

        <div class="panel stack">
          <div class="panel-title">Why This Matters</div>
          <div class="callout ${isLocked ? 'ok' : 'danger'}">
            <div>
              ${isLocked
                ? '<strong>Protected (CertificateRegistry.sol):</strong> Every write function includes the <code>onlyAdmin</code> modifier. The EVM checks <code>require(msg.sender == admin)</code> and reverts unauthorized transactions before any state changes.'
                : '<strong>Vulnerable (VulnerableCertificateRegistry.sol):</strong> Teaching-only contract with NO <code>onlyAdmin</code> check. Any wallet on the network can forge, overwrite, or revoke every certificate in the registry!'}
            </div>
          </div>
          <p style="font-size:0.84rem;color:var(--ink-muted)">
            Remember: hiding a button in the frontend UI is <strong>never</strong> access control. Real enforcement lives inside the Solidity contract on-chain.
          </p>
        </div>
      </div>

      <div class="split-grid">
        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title" style="color:#ff6b8f">VulnerableCertificateRegistry.sol</span>
            <span class="badge badge-break">TEACHING ONLY</span>
          </div>
          <pre class="code-block">function issueCertificate(
    string calldata certId,
    bytes32 recordHash
) external {<span class="code-line-bad">    // MISSING: onlyAdmin check!
    // Anyone can issue or overwrite records</span>    records[certId] = Record(
        certId, recordHash, msg.sender, false
    );
}</pre>
        </div>

        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title" style="color:var(--lock)">CertificateRegistry.sol</span>
            <span class="badge badge-lock">LOCKED</span>
          </div>
          <pre class="code-block"><span class="code-line-good">modifier onlyAdmin() {
    require(msg.sender == admin,
      "AccessControl: caller is not the admin");
    _;
}</span>
function issueCertificate(
    string calldata certId,
    bytes32 recordHash
) external <span class="code-line-good">onlyAdmin</span> {
    require(!certificates[certId].exists, ...);
    ...
}</pre>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#mode-locked-btn')?.addEventListener('click', () => {
    setContractMode('locked');
    renderAccessControl(container);
  });

  container.querySelector('#mode-break-btn')?.addEventListener('click', () => {
    setContractMode('break');
    renderAccessControl(container);
  });

  container.querySelectorAll('.account-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveAccount(btn.dataset.accountId);
      renderAccessControl(container);
    });
  });

  const resultEl = container.querySelector('#ac-result');

  container.querySelector('#test-issue-btn')?.addEventListener('click', async () => {
    const fakeId = `FORGED-${String(Math.floor(100 + Math.random() * 899))}`;
    const res = await issueCertificate({
      certId: fakeId,
      studentName: active.id === 'admin' ? 'Authorized Test' : 'Unauthorized Forgery',
      course: active.id === 'admin' ? 'Admin Issuance Check' : 'Fake Degree Certificate',
      issuedDate: new Date().toISOString().slice(0, 10)
    });

    if (active.id !== 'admin') {
      markChallengeStep('unauthTested');
    }

    if (!res.ok) {
      resultEl.innerHTML = `
        <div class="callout ok">
          <div>
            <strong>BLOCKED BY CONTRACT!</strong><br/>
            <code>REVERT: ${escapeHtml(res.reason)}</code><br/>
            <span class="field-hint">Caller <code>${escapeHtml(active.shortLabel)}</code> was rejected and logged in the Audit Trail.</span>
          </div>
        </div>
      `;
      showToast('Access control worked — unauthorized write blocked!', 'ok');
    } else if (res.cert.insecureWrite) {
      resultEl.innerHTML = `
        <div class="callout danger">
          <div>
            <strong>EXPLOIT SUCCEEDED (BREAK MODE)!</strong><br/>
            Non-admin <code>${escapeHtml(active.shortLabel)}</code> wrote <code>${escapeHtml(res.cert.certId)}</code> into the vulnerable contract!
            Switch back to <strong>LOCKED</strong> mode to see it blocked.
          </div>
        </div>
      `;
      showToast(`Broken Access Control: ${res.cert.certId} forged!`, 'error');
    } else {
      resultEl.innerHTML = `
        <div class="callout ok">
          <div>
            <strong>Authorized Issuance Succeeded:</strong> Admin registered <code>${escapeHtml(res.cert.certId)}</code> (Block #${res.cert.blockIndex}).
          </div>
        </div>
      `;
      showToast(`Admin issued ${res.cert.certId}.`, 'ok');
    }
  });

  container.querySelector('#test-revoke-btn')?.addEventListener('click', () => {
    const res = revokeCertificate({
      certId: 'CRYPT-2026-001',
      reason: active.id === 'admin' ? 'Admin security drill revocation' : 'Unauthorized sabotage attempt'
    });

    if (active.id !== 'admin') {
      markChallengeStep('unauthTested');
    }

    if (!res.ok) {
      resultEl.innerHTML = `
        <div class="callout ${res.reverted ? 'ok' : 'warn'}">
          <div>
            <strong>${res.reverted ? 'REVOCATION BLOCKED!' : 'Action Rejected:'}</strong>
            <code>${escapeHtml(res.reason)}</code>
          </div>
        </div>
      `;
      showToast(res.reverted ? 'Unauthorized revocation blocked!' : res.reason, res.reverted ? 'ok' : 'error');
    } else {
      resultEl.innerHTML = `
        <div class="callout ${state.contractMode === 'break' && active.id !== 'admin' ? 'danger' : 'warn'}">
          <div>
            <strong>CRYPT-2026-001 Revoked</strong> by ${escapeHtml(active.shortLabel)}. Check Module 04 (Verification) to confirm it now reports <code>REVOKED</code>.
          </div>
        </div>
      `;
      showToast('CRYPT-2026-001 marked REVOKED.', 'info');
    }
  });
}
