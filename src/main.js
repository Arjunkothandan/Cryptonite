/**
 * Cryptonite: Build, Break & Lock — Application Router & Bootstrap
 */
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/modules.css';

import { initStore, subscribe } from './core/store.js';
import { ROUTES, renderFooter, renderHeader } from './components/nav.js';
import { renderHome } from './modules/home.js';
import { renderHashGenerator } from './modules/hashGenerator.js';
import { renderRegistration } from './modules/registration.js';
import { renderVerification } from './modules/verification.js';
import { renderBlockViewer } from './modules/blockViewer.js';
import { renderAccessControl } from './modules/accessControl.js';
import { renderRevocation } from './modules/revocation.js';
import { renderAuditTrail } from './modules/auditTrail.js';
import { renderMiniChallenge } from './modules/miniChallenge.js';

const ROUTE_HANDLERS = {
  '/': renderHome,
  '/hash': renderHashGenerator,
  '/register': renderRegistration,
  '/verify': renderVerification,
  '/blocks': renderBlockViewer,
  '/access': renderAccessControl,
  '/revoke': renderRevocation,
  '/audit': renderAuditTrail,
  '/challenge': renderMiniChallenge
};

function getCurrentPath() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  return ROUTE_HANDLERS[raw] ? raw : '/';
}

async function renderCurrentRoute() {
  const path = getCurrentPath();
  const main = document.getElementById('main-content');
  if (!main) return;

  renderHeader(path);
  const handler = ROUTE_HANDLERS[path] || renderHome;
  await handler(main);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function bindKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }
    const route = ROUTES.find((r) => r.key === e.key);
    if (route) {
      window.location.hash = `#${route.path}`;
    }
  });
}

async function bootstrap() {
  await initStore();
  renderFooter();
  subscribe(() => {
    renderHeader(getCurrentPath());
  });
  window.addEventListener('hashchange', renderCurrentRoute);
  bindKeyboardShortcuts();
  await renderCurrentRoute();
}

bootstrap();
