/**
 * Persistent top navigation bar and footer shell.
 */
import { getActiveAccount, getState, resetDemoState, setActiveAccount, setContractMode } from '../core/store.js';
import { escapeHtml } from '../core/escape.js';
import { showToast } from './toast.js';

export const ROUTES = [
  { path: '/', num: '01', label: 'Home', key: '1' },
  { path: '/hash', num: '02', label: 'Hash', key: '2' },
  { path: '/register', num: '03', label: 'Register', key: '3' },
  { path: '/verify', num: '04', label: 'Verify', key: '4' },
  { path: '/blocks', num: '05', label: 'Blocks', key: '5' },
  { path: '/access', num: '06', label: 'Access', key: '6' },
  { path: '/revoke', num: '07', label: 'Revoke', key: '7' },
  { path: '/audit', num: '08', label: 'Audit', key: '8' },
  { path: '/challenge', num: '09', label: 'Challenge', key: '9' }
];

let mobileOpen = false;

export function renderHeader(activePath) {
  const header = document.getElementById('site-header');
  if (!header) return;

  const state = getState();
  const account = getActiveAccount();
  const modeClass = state.contractMode === 'locked' ? 'locked' : 'break';
  const modeLabel = state.contractMode === 'locked' ? 'LOCKED' : 'BREAK';

  const navItems = ROUTES.map((r) => `
    <a href="#${r.path}" class="nav-link${activePath === r.path ? ' active' : ''}"
       ${activePath === r.path ? 'aria-current="page"' : ''}
       title="${escapeHtml(r.label)} (Shortcut: ${r.key})">
      <span class="nav-num">${r.num}</span>
      <span>${escapeHtml(r.label)}</span>
    </a>
  `).join('');

  header.innerHTML = `
    <div class="header-inner">
      <a href="#/" class="brand" aria-label="Cryptonite Home">
        <span class="brand-mark" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
        </span>
        <span>Cryptonite</span>
      </a>

      <nav class="nav-links" aria-label="Workshop modules">
        ${navItems}
      </nav>

      <div class="header-controls">
        <button type="button" id="quick-role-btn" class="role-chip ${escapeHtml(account.id)}"
                title="Click to cycle simulated account (Admin / Non-Admin / Auditor)">
          <span class="dot" aria-hidden="true"></span>
          <span class="label-text">${escapeHtml(account.shortLabel)}</span>
        </button>

        <button type="button" id="quick-mode-btn" class="mode-chip ${modeClass}"
                title="Click to toggle contract security mode (LOCKED secure vs BREAK vulnerable)">
          <span class="dot" aria-hidden="true"></span>
          <span>${modeLabel}</span>
        </button>

        <button type="button" id="menu-toggle-btn" class="menu-toggle" aria-expanded="${mobileOpen}" aria-controls="mobile-nav-drawer">
          Menu
        </button>
      </div>
    </div>

    <div id="mobile-nav-drawer" class="mobile-nav${mobileOpen ? ' open' : ''}" role="navigation" aria-label="Mobile navigation">
      ${navItems}
    </div>
  `;

  header.querySelector('#quick-role-btn')?.addEventListener('click', () => {
    const order = ['admin', 'student', 'auditor'];
    const next = order[(order.indexOf(account.id) + 1) % order.length];
    setActiveAccount(next);
    const updated = getActiveAccount();
    showToast(`Switched account to ${updated.label} (${updated.shortLabel})`, 'info');
  });

  header.querySelector('#quick-mode-btn')?.addEventListener('click', () => {
    const next = state.contractMode === 'locked' ? 'break' : 'locked';
    setContractMode(next);
    showToast(
      next === 'locked'
        ? 'Contract Mode: LOCKED — onlyAdmin modifier enforced.'
        : 'Contract Mode: BREAK — Vulnerable contract active (teaching demo).',
      next === 'locked' ? 'ok' : 'error'
    );
  });

  header.querySelector('#menu-toggle-btn')?.addEventListener('click', () => {
    mobileOpen = !mobileOpen;
    const drawer = header.querySelector('#mobile-nav-drawer');
    const btn = header.querySelector('#menu-toggle-btn');
    drawer?.classList.toggle('open', mobileOpen);
    btn?.setAttribute('aria-expanded', String(mobileOpen));
  });

  header.querySelectorAll('#mobile-nav-drawer a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileOpen = false;
    });
  });
}

export function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  footer.innerHTML = `
    <div class="footer-inner">
      <p class="footer-disclaimer">
        <strong style="color:var(--ink-primary)">Educational prototype · Fictional data only.</strong>
        A matching SHA-256 hash verifies integrity against the registered fingerprint — it does not prove that a certificate's claims are true or that an issuer is genuine.
        Do not enter real personal information.
      </p>
      <div class="footer-actions">
        <button type="button" id="reset-demo-btn" class="btn btn-ghost btn-sm">Reset Demo Data</button>
      </div>
    </div>
  `;

  footer.querySelector('#reset-demo-btn')?.addEventListener('click', async () => {
    await resetDemoState();
    showToast('Workshop demo data reset to clean initial state.', 'info');
  });
}
