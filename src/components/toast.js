/**
 * Accessible toast notifications (aria-live polite).
 */
export function showToast(message, variant = 'ok', durationMs = 3400) {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const el = document.createElement('div');
  el.className = `toast ${variant === 'error' ? 'error' : variant === 'info' ? 'info' : ''}`;
  el.setAttribute('role', variant === 'error' ? 'alert' : 'status');
  el.textContent = String(message);
  region.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'opacity 180ms, transform 180ms';
    setTimeout(() => el.remove(), 200);
  }, durationMs);
}
