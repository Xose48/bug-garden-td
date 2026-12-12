// Player input: tap/click the map to select a tile, then use the side panel
// to plant or sell. Pointer events cover mouse, touch and pen with one API.

import { CONFIG } from '../game/config.js';
import { canPlace, placeTower, sellTower, sellValue, towerAt, setPriority } from '../game/sim.js';

const ICONS = { thornbush: '🌿', frostbloom: '❄️', sunflower: '🌻' };
const PRIORITY_LABELS = { first: 'First', last: 'Last', strong: 'Strong', weak: 'Weak' };

export function createPanel({ canvas, panel, renderer, getState }) {
  // Shared with the renderer: selected tile, and which tower button is
  // hovered (preview = tower type) to draw a ghost tower with its range.
  const view = { selected: null, preview: null };

  panel.addEventListener('pointerover', (ev) => {
    const button = ev.target.closest('button[data-build]');
    view.preview = button ? button.dataset.build : null;
  });
  panel.addEventListener('pointerleave', () => { view.preview = null; });

  canvas.addEventListener('pointerdown', (ev) => {
    const tile = renderer.tileAt(ev.clientX, ev.clientY);
    const state = getState();
    const selectable = tile && (towerAt(state, tile.col, tile.row) || canPlace(state, tile.col, tile.row));
    // Tapping the selected tile again, the path, or outside clears the selection.
    const same = view.selected && tile && view.selected.col === tile.col && view.selected.row === tile.row;
    view.selected = selectable && !same ? tile : null;
    rebuild();
  });

  // One click listener for the whole panel ("event delegation"): it reads which
  // button was hit from its data-* attributes instead of wiring each button.
  panel.addEventListener('click', (ev) => {
    const button = ev.target.closest('button'); // nearest <button> ancestor
    if (!button || !view.selected) return;
    const state = getState();
    const { col, row } = view.selected;
    if (button.dataset.build) {
      placeTower(state, button.dataset.build, col, row); // stays selected: shows range
    } else if (button.dataset.priority) {
      const tower = towerAt(state, col, row);
      if (tower) setPriority(state, tower.id, button.dataset.priority);
    } else if (button.dataset.sell) {
      sellTower(state, Number(button.dataset.sell));
      view.selected = null;
    }
    rebuild();
  });

  // Rebuild the panel's HTML for the current selection.
  function rebuild() {
    view.preview = null; // buttons are about to be replaced
    const state = getState();
    const sel = view.selected;
    const tower = sel && towerAt(state, sel.col, sel.row);
    if (!sel) {
      panel.innerHTML = '<span class="hint">Tap a grass tile to plant a tower.</span>';
    } else if (tower) {
      const def = CONFIG.towers[tower.type];
      // Segmented control: the active priority gets the "active" class.
      const priorityButtons = CONFIG.priorities.map((p) => `
        <button class="prio ${tower.priority === p ? 'active' : ''}" data-priority="${p}">
          ${PRIORITY_LABELS[p]}
        </button>`).join('');
      panel.innerHTML = `
        <span class="info">${ICONS[tower.type]} <b>${def.name}</b> — ${def.blurb}</span>
        <span class="label">Target</span>
        <div class="prio-row">${priorityButtons}</div>
        <button data-sell="${tower.id}">Sell for 🪙 ${sellValue(tower)}</button>`;
    } else {
      // Object.entries gives [key, value] pairs, like Python's dict.items().
      panel.innerHTML = Object.entries(CONFIG.towers).map(([type, def]) => `
        <button data-build="${type}" data-cost="${def.cost}">
          <span class="icon">${ICONS[type]}</span>
          <span><b>${def.name}</b><small>${def.blurb}</small></span>
          <span class="cost">🪙 ${def.cost}</span>
        </button>`).join('');
    }
    refresh();
  }

  // Called every frame: grey out towers you can't afford right now.
  function refresh() {
    const gold = getState().gold;
    for (const b of panel.querySelectorAll('button[data-build]')) {
      b.disabled = gold < Number(b.dataset.cost);
    }
  }

  // After a restart: clear the selection and show the default panel.
  function reset() {
    view.selected = null;
    rebuild();
  }

  rebuild();
  return { view, refresh, reset };
}
