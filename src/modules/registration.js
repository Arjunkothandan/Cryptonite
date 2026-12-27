/**
 * Module 03: Certificate Registration
 * Register fictional certificate records and their SHA-256 hash into the simulated
 * registry (no wallet required) or optionally via MetaMask + ethers.js.
 */
import { buildCanonicalRecord, sha256Hex } from '../core/crypto.js';
import { escapeHtml, shortAddr, shortHash } from '../core/escape.js';
import { getActiveAccount, getState, issueCertificate } from '../core/store.js';
import { connectWallet, getContractInstance, hasMetaMask } from '../core/wallet.js';
import { bindHashTileInspectors, renderHashTilesMarkup } from '../components/hashTiles.js';
import { showToast } from '../components/toast.js';

export async function renderRegistration(container) {
  container.classList.remove('full-bleed');
  const state = getState();
  const actor = getActiveAccount();
  const nextId = `CRYPT-2026-${String(state.certificates.length + 1).padStart(3, '0')}`;
  const today = new Date().toISOString().slice(0, 10);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-kicker build">Module 03 · Build Track</div>
        <h1 class="page-title">Certificate Registration</h1>
        <p class="page-lead">
          Enter fictional certificate details to compute the canonical SHA-256 fingerprint and anchor it into the registry.
          Active account: <strong>${escapeHtml(actor.label)}</strong> (${escapeHtml(shortAddr(actor.address))}) · Mode:
          <strong>${state.contractMode.toUpperCase()}</strong>.
        </p>
      </div>
      <span class="badge ${actor.id === 'admin' ? 'badge-lock' : 'badge-break'}">
        ${actor.id === 'admin' ? 'ADMIN AUTHORIZED' : 'NON-ADMIN CALLER'}
      </span>
    </div>

    ${actor.id !== 'admin' && state.contractMode === 'locked' ? `
      <div class="callout warn" style="margin-bottom:20px">
        <div>
          <strong>Access control active:</strong> You are currently acting as <code>${escapeHtml(actor.shortLabel)}</code> in <strong>LOCKED</strong> mode. Submitting will demonstrate an on-chain <code>onlyAdmin</code> revert. Switch to <strong>ADMIN</strong> in the top bar to register normally.
        </div>
      </div>
    ` : ''}

    ${state.contractMode === 'break' && actor.id !== 'admin' ? `
      <div class="callout danger" style="margin-bottom:20px">
        <div>
          <strong>Vulnerable contract active (BREAK mode):</strong> <code>onlyAdmin</code> is disabled in this teaching demo. A non-admin account can forge or overwrite records!
        </div>
      </div>
    ` : ''}

    <div class="split-grid-asym">
      <form id="register-form" class="panel stack">
        <div class="panel-head" style="margin-bottom:0">
          <span class="panel-title">Fictional Certificate Details</span>
          <button type="button" id="fill-fictional-btn" class="btn btn-ghost btn-sm">Random Fictional</button>
        </div>

        <div class="field">
          <label for="reg-id">Certificate ID</label>
          <input id="reg-id" class="input mono" type="text" value="${escapeHtml(nextId)}" required maxlength="40" />
        </div>

        <div class="field">
          <label for="reg-name">Student Name (Fictional Only)</label>
          <input id="reg-name" class="input" type="text" value="Sora Takahashi" required maxlength="80" />
        </div>

        <div class="field">
          <label for="reg-course">Course / Workshop Track</label>
          <input id="reg-course" class="input" type="text" value="Zero-Trust & Smart Contracts" required maxlength="100" />
        </div>

        <div class="field">
          <label for="reg-date">Issued Date</label>
          <input id="reg-date" class="input mono" type="date" value="${today}" required />
        </div>

        <div class="row-wrap" style="padding-top:6px">
          <button type="submit" class="btn btn-primary">Register Certificate →</button>
          <button type="button" id="copy-canonical-btn" class="btn btn-ghost">Copy Canonical String</button>
        </div>

        <div id="register-result"></div>
      </form>

      <div class="stack">
        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title">Live Fingerprint Preview</span>
            <span class="badge badge-build">AUTO-HASHED</span>
          </div>
          <div class="field">
            <label>Canonical Record String</label>
            <div class="hash-string-box" id="reg-canonical-preview">—</div>
          </div>
          <div id="reg-tiles-preview"></div>
          <div class="hash-string-box" id="reg-hash-preview">—</div>
        </div>

        <div class="panel stack">
          <div class="panel-head" style="margin-bottom:0">
            <span class="panel-title">Optional Live Mode · MetaMask / Remix</span>
            <span class="badge badge-neutral">OPTIONAL</span>
          </div>
          <p style="font-size:0.86rem;color:var(--ink-secondary)">
            Simulation Mode works offline with zero wallet. When ready for a live testnet (Sepolia) or deployed contract, connect MetaMask and paste your deployed <code>CertificateRegistry</code> address.
          </p>
          <div class="field">
            <label for="live-contract-addr">Deployed Contract Address (0x...)</label>
            <input id="live-contract-addr" class="input mono" type="text" placeholder="0x0000000000000000000000000000000000000000" />
          </div>
          <div class="row-wrap">
            <button type="button" id="connect-wallet-btn" class="btn btn-ghost btn-sm">
              ${hasMetaMask() ? 'Connect MetaMask' : 'MetaMask Not Installed'}
            </button>
            <button type="button" id="live-issue-btn" class="btn btn-build btn-sm" disabled>Send On-Chain Tx</button>
          </div>
          <div id="wallet-status" class="field-hint mono">Using local Workshop Simulation Mode (default).</div>
        </div>
      </div>
    </div>
  `;

  const idEl = container.querySelector('#reg-id');
  const nameEl = container.querySelector('#reg-name');
  const courseEl = container.querySelector('#reg-course');
  const dateEl = container.querySelector('#reg-date');
  const canonEl = container.querySelector('#reg-canonical-preview');
  const hashEl = container.querySelector('#reg-hash-preview');
  const tilesEl = container.querySelector('#reg-tiles-preview');
  const resultEl = container.querySelector('#register-result');

  let currentCanonical = '';
  let currentHash = '';

  async function updatePreview() {
    currentCanonical = buildCanonicalRecord({
      certId: idEl.value.trim().toUpperCase(),
      studentName: nameEl.value,
      course: courseEl.value,
      issuedDate: dateEl.value
    });
    currentHash = await sha256Hex(currentCanonical);
    canonEl.textContent = currentCanonical;
    hashEl.textContent = currentHash;
    tilesEl.innerHTML = renderHashTilesMarkup(currentHash, {
      label: 'Computed SHA-256 Digest',
      idPrefix: 'reg'
    });
    bindHashTileInspectors(tilesEl);
  }

  [idEl, nameEl, courseEl, dateEl].forEach((el) => el.addEventListener('input', updatePreview));

  const fictionalSamples = [
    ['Liam O’Connor', 'Network Defense & TLS Internals'],
    ['Priya Kapoor', 'Cryptographic Protocols Lab'],
    ['Noah Lindqvist', 'Incident Response Foundations'],
    ['Zara Al-Mansoor', 'Web3 Threat Modelling']
  ];

  container.querySelector('#fill-fictional-btn')?.addEventListener('click', () => {
    const pick = fictionalSamples[Math.floor(Math.random() * fictionalSamples.length)];
    nameEl.value = pick[0];
    courseEl.value = pick[1];
    idEl.value = `CRYPT-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    updatePreview();
  });

  container.querySelector('#copy-canonical-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentCanonical);
      showToast('Canonical record string copied.', 'ok');
    } catch {
      showToast('Could not copy automatically.', 'error');
    }
  });

  container.querySelector('#register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await issueCertificate({
      certId: idEl.value,
      studentName: nameEl.value,
      course: courseEl.value,
      issuedDate: dateEl.value
    });

    if (!res.ok) {
      resultEl.innerHTML = `
        <div class="callout danger">
          <div>
            <strong>Transaction Reverted:</strong> ${escapeHtml(res.reason)}
            ${res.reverted ? '<br/><span class="field-hint">This blocked attempt has been logged in Module 08 (Audit Trail).</span>' : ''}
          </div>
        </div>
      `;
      showToast(`Blocked: ${res.reason}`, 'error');
      return;
    }

    const exploited = res.cert.insecureWrite;
    resultEl.innerHTML = `
      <div class="callout ${exploited ? 'danger' : 'ok'}">
        <div>
          <strong>${exploited ? 'UNAUTHORIZED WRITE SUCCEEDED (BREAK MODE)' : 'Certificate Registered!'}</strong><br/>
          <span class="mono" style="font-size:0.78rem">
            Block #${res.cert.blockIndex} · ID: ${escapeHtml(res.cert.certId)} · Tx: ${escapeHtml(shortHash(res.cert.txHash, 10, 6))}
          </span><br/>
          <a href="#/verify" style="color:var(--lock);text-decoration:underline;font-size:0.84rem">Verify this certificate →</a>
          &nbsp;·&nbsp;
          <a href="#/blocks" style="color:var(--build);text-decoration:underline;font-size:0.84rem">View in Block Chain →</a>
        </div>
      </div>
    `;
    showToast(
      exploited
        ? `Exploit succeeded: ${res.cert.certId} written by non-admin!`
        : `Registered ${res.cert.certId} at Block #${res.cert.blockIndex}.`,
      exploited ? 'error' : 'ok'
    );
  });

  // Optional MetaMask wiring
  let walletSession = null;
  const walletStatus = container.querySelector('#wallet-status');
  const liveIssueBtn = container.querySelector('#live-issue-btn');
  const contractAddrInput = container.querySelector('#live-contract-addr');

  container.querySelector('#connect-wallet-btn')?.addEventListener('click', async () => {
    try {
      walletSession = await connectWallet();
      walletStatus.textContent = `Connected: ${shortAddr(walletSession.address)} (Chain ID ${walletSession.chainId})`;
      liveIssueBtn.disabled = false;
      showToast('MetaMask connected.', 'ok');
    } catch (err) {
      walletStatus.textContent = err.message;
      showToast(err.message, 'error');
    }
  });

  liveIssueBtn?.addEventListener('click', async () => {
    const addr = contractAddrInput.value.trim();
    if (!walletSession || !/^0x[0-9a-fA-F]{40}$/.test(addr)) {
      showToast('Enter a valid deployed contract address first.', 'error');
      return;
    }
    try {
      const contract = getContractInstance(addr, walletSession.signer);
      const tx = await contract.issueCertificate(idEl.value.trim().toUpperCase(), `0x${currentHash}`);
      walletStatus.textContent = `Pending tx: ${shortHash(tx.hash)}...`;
      await tx.wait();
      walletStatus.textContent = `Confirmed on-chain! Tx: ${shortHash(tx.hash)}`;
      showToast('On-chain certificate registered!', 'ok');
    } catch (err) {
      const msg = err?.shortMessage || err?.message || 'Transaction failed';
      walletStatus.textContent = `On-chain error: ${msg}`;
      showToast(msg, 'error');
    }
  });

  await updatePreview();
}
