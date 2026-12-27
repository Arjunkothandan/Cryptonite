/**
 * Module 09: Mini Challenge
 * Four practical workshop missions applying hashing, verification, access control,
 * and security reasoning with live completion tracking.
 */
import { getState, markChallengeStep } from '../core/store.js';
import { showToast } from '../components/toast.js';

export async function renderMiniChallenge(container) {
  container.classList.remove('full-bleed');
  const state = getState();
  const p = state.challengeProgress;
  const doneCount = Object.values(p).filter(Boolean).length;
  const pct = Math.round((doneCount / 4) * 100);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-kicker amber">Module 09 · Practical Assessment</div>
        <h1 class="page-title">Mini Challenge</h1>
        <p class="page-lead">
          Apply everything from Build, Break &amp; Lock across four quick missions. Progress updates automatically as you complete hands-on actions inside the app.
        </p>
      </div>
      <div style="min-width:220px">
        <div class="row-wrap" style="justify-content:space-between;margin-bottom:6px">
          <span class="panel-label">Mission Progress</span>
          <span class="mono" style="font-size:0.86rem;color:var(--lock)">${doneCount} / 4 (${pct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    </div>

    ${doneCount === 4 ? `
      <div class="callout ok" style="margin-bottom:20px">
        <div>
          <strong>All 4 Missions Complete!</strong> You've demonstrated SHA-256 avalanche detection, unregistered-record verification, unauthorized access testing, and Solidity access-control remediation.
        </div>
      </div>
    ` : ''}

    <div class="stack" style="gap:16px">
      <div class="mission-item${p.tamperFound ? ' completed' : ''}">
        <div class="mission-head">
          <div>
            <span class="panel-label">Mission 01 · Hashing</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Trigger the SHA-256 Avalanche Effect</h2>
          </div>
          <span class="badge ${p.tamperFound ? 'badge-verified' : 'badge-neutral'}">${p.tamperFound ? 'COMPLETE' : 'PENDING'}</span>
        </div>
        <div class="mission-body">
          <p style="color:var(--ink-secondary)">
            Open <strong>Module 02 (Hash Generator)</strong>, compare Record A and Record B, and edit at least one character to observe how many of the 64 coloured tiles change.
          </p>
          <a href="#/hash" class="btn btn-build btn-sm" style="align-self:flex-start">Open Hash Generator →</a>
        </div>
      </div>

      <div class="mission-item${p.unregisteredChecked ? ' completed' : ''}">
        <div class="mission-head">
          <div>
            <span class="panel-label">Mission 02 · Verification</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Catch an Unregistered Certificate</h2>
          </div>
          <span class="badge ${p.unregisteredChecked ? 'badge-verified' : 'badge-neutral'}">${p.unregisteredChecked ? 'COMPLETE' : 'PENDING'}</span>
        </div>
        <div class="mission-body">
          <p style="color:var(--ink-secondary)">
            Go to <strong>Module 04 (Verification)</strong> and verify a fake certificate ID (such as <code>CRYPT-9999-404</code>) so the registry returns <code>CERTIFICATE NOT FOUND</code>.
          </p>
          <a href="#/verify" class="btn btn-primary btn-sm" style="align-self:flex-start">Open Verification →</a>
        </div>
      </div>

      <div class="mission-item${p.unauthTested ? ' completed' : ''}">
        <div class="mission-head">
          <div>
            <span class="panel-label">Mission 03 · Access Control</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Test an Unauthorized Action</h2>
          </div>
          <span class="badge ${p.unauthTested ? 'badge-verified' : 'badge-neutral'}">${p.unauthTested ? 'COMPLETE' : 'PENDING'}</span>
        </div>
        <div class="mission-body">
          <p style="color:var(--ink-secondary)">
            In <strong>Module 06 (Access Control)</strong>, switch to <code>NON-ADMIN</code> or <code>AUDITOR</code> and attempt to issue or revoke a certificate. Compare the result in both <code>BREAK</code> and <code>LOCKED</code> modes.
          </p>
          <a href="#/access" class="btn btn-danger btn-sm" style="align-self:flex-start">Open Access Control Lab →</a>
        </div>
      </div>

      <div class="mission-item${p.fixAnswered ? ' completed' : ''}">
        <div class="mission-head">
          <div>
            <span class="panel-label">Mission 04 · Security Lesson</span>
            <h2 style="font-size:1.25rem;margin-top:4px">Why is Hash Verification Alone Not Enough?</h2>
          </div>
          <span class="badge ${p.fixAnswered ? 'badge-verified' : 'badge-neutral'}">${p.fixAnswered ? 'COMPLETE' : 'PENDING'}</span>
        </div>
        <div class="mission-body">
          <p style="color:var(--ink-secondary)">
            Choose the most accurate security takeaway for real-world certificate registries:
          </p>
          <div class="option-grid">
            <button type="button" class="option-btn quiz-opt" data-correct="false">
              A. Hiding the Issue button in CSS stops attackers from calling the contract.
            </button>
            <button type="button" class="option-btn quiz-opt" data-correct="true">
              B. On-chain <code>onlyAdmin</code> checks prevent unauthorized writes, and a matching hash proves integrity — not that the claims are true or the issuer is trustworthy.
            </button>
            <button type="button" class="option-btn quiz-opt" data-correct="false">
              C. Checking if a certificate ID exists in a mapping is enough to prove it was never tampered with.
            </button>
          </div>
          <div id="quiz-feedback"></div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('.quiz-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ok = btn.dataset.correct === 'true';
      const fb = container.querySelector('#quiz-feedback');
      if (ok) {
        markChallengeStep('fixAnswered');
        showToast('Correct! Mission 04 complete.', 'ok');
        renderMiniChallenge(container);
      } else {
        fb.innerHTML = `<div class="callout danger"><div><strong>Not quite.</strong> Remember: anyone can call a smart contract directly without using your frontend UI, and checking only existence skips hash integrity comparison.</div></div>`;
        showToast('Try another option!', 'error');
      }
    });
  });
}
