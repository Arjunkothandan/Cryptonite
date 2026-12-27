/**
 * Signature Cryptonite Component: 64 Coloured Hash Tiles.
 * Every SHA-256 hex digest (256 bits = 64 hex nibbles) renders as 64 luminous tiles.
 * Supports diff highlighting against a comparison hash and live keyboard/hover inspection.
 */
import { escapeHtml } from '../core/escape.js';
import { nibbleColor, nibbleTextColor, nibbleToBinary, normalizeHash } from '../core/crypto.js';

export function renderHashTilesMarkup(hash, options = {}) {
  const {
    compact = false,
    diffIndices = null,
    label = 'SHA-256 Fingerprint (64 tiles · 256 bits)',
    showInspector = true,
    idPrefix = `tiles-${Math.random().toString(36).slice(2, 8)}`
  } = options;

  const clean = normalizeHash(hash).padEnd(64, '0').slice(0, 64);
  const tiles = [];

  for (let i = 0; i < 64; i += 1) {
    const ch = clean[i] || '0';
    const bg = nibbleColor(ch);
    const fg = nibbleTextColor(ch);
    const bin = nibbleToBinary(ch);
    const byteIdx = Math.floor(i / 2);
    let cls = 'hash-tile';
    if (diffIndices) {
      cls += diffIndices.has(i) ? ' is-diff' : ' is-match';
    }
    const statusTxt = diffIndices ? (diffIndices.has(i) ? 'CHANGED' : 'MATCH') : '';
    tiles.push(
      `<button type="button" class="${cls}" tabindex="${compact ? '-1' : '0'}" ` +
        `style="background:${bg};color:${fg}" ` +
        `data-idx="${i}" data-hex="${escapeHtml(ch)}" data-bin="${bin}" data-byte="${byteIdx}" ` +
        `data-status="${statusTxt}" ` +
        `aria-label="Tile ${i + 1}, hex ${escapeHtml(ch)}, binary ${bin}${statusTxt ? ', ' + statusTxt : ''}">` +
        `${compact ? '' : escapeHtml(ch)}` +
      `</button>`
    );
  }

  return `
    <div class="hash-tile-wrap" data-tile-group="${escapeHtml(idPrefix)}">
      ${showInspector ? `
        <div class="hash-tile-inspector">
          <span>${escapeHtml(label)}</span>
          <span class="tile-readout mono">Hover or focus any tile to inspect nibble</span>
        </div>
      ` : ''}
      <div class="hash-tiles${compact ? ' compact' : ''}" role="group" aria-label="${escapeHtml(label)}">
        ${tiles.join('')}
      </div>
    </div>
  `;
}

export function bindHashTileInspectors(container) {
  if (!container) return;
  container.querySelectorAll('.hash-tile-wrap').forEach((wrap) => {
    const readout = wrap.querySelector('.tile-readout');
    if (!readout) return;
    const defaultText = readout.textContent;

    const show = (tile) => {
      const idx = Number(tile.dataset.idx) + 1;
      const byteIdx = Number(tile.dataset.byte) + 1;
      const hex = tile.dataset.hex;
      const bin = tile.dataset.bin;
      const status = tile.dataset.status ? ` · ${tile.dataset.status}` : '';
      readout.textContent = `Tile #${idx}/64 (Byte ${byteIdx}) · hex '${hex}' · bin ${bin}${status}`;
    };

    wrap.addEventListener('mouseover', (e) => {
      const tile = e.target.closest('.hash-tile');
      if (tile) show(tile);
    });
    wrap.addEventListener('focusin', (e) => {
      const tile = e.target.closest('.hash-tile');
      if (tile) show(tile);
    });
    wrap.addEventListener('mouseleave', () => {
      readout.textContent = defaultText;
    });
  });
}
