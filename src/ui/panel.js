// Player input: tap/click the map to select a tile, then use the side panel
// to plant or sell. Pointer events cover mouse, touch and pen with one API.

import { CONFIG } from '../game/config.js';
import { placeProblem, placeTower, sellTower, sellValue, towerAt, setPriority, upgradeOptions, buyUpgrade } from '../game/sim.js';
import { key } from '../game/path.js';

const ICONS = { thornbush: '🌿', frostbloom: '❄️', sunflower: '🌻', wall: '🧱' };
// Tiles that can never be planted on, so tapping them selects nothing.
const NEVER = ['Outside the map', 'The castle stands here', 'Keep this tile free', 'A rock is here'];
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
    const selectable = tile && (towerAt(state, tile.col, tile.row) ||
      !NEVER.includes(placeProblem(state, 'thornbush', tile.col, tile.row)));
    // Tapping the selected tile again, the castle, or outside clears the selection.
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
    } else if (button.dataset.upgrade) {
      const tower = towerAt(state, col, row);
      if (tower) buyUpgrade(state, tower.id, button.dataset.upgrade);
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
      panel.innerHTML = '<span class="hint">Tap a tile to plant. Plants on the dirt path block the bugs, and they walk around them.</span>' +
        '<span class="hint">Tip: the dotted line is their route. A single 🧱 wall in the gap near the start sends them the long way.</span>';
    } else if (tower) {
      const def = CONFIG.towers[tower.type];
      // Segmented control: the active priority gets the "active" class.
      const priorityButtons = CONFIG.priorities.map((p) => `
        <button class="prio ${tower.priority === p ? 'active' : ''}" data-priority="${p}">
          ${PRIORITY_LABELS[p]}
        </button>`).join('');
      const targeting = def.attack ? `
        <span class="label">Target</span>
        <div class="prio-row">${priorityButtons}</div>` : ''; // walls don't target
      // Upgrades: tier 2 first, then the three paths (two can be bought).
      const options = upgradeOptions(state, tower);
      const upgradeButtons = options.map((o) => {
        const owned = o.problem === 'Owned', closed = o.problem?.startsWith('Closed'); // ?. = skip if null
        const right = owned ? '✓' : closed ? '—' : `🪙 ${o.cost}`;
        const letter = o.id === 'tier2' ? '' : `<span class="path-letter">${o.id}</span>`;
        return `
        <button class="upgrade ${owned ? 'owned' : ''}" data-upgrade="${o.id}" data-cost="${o.cost}"
          ${owned || closed ? 'data-static' : ''}>
          ${letter}<span><b>${o.name}</b><small>${o.blurb}</small></span>
          <span class="cost">${right}</span>
        </button>`;
      }).join('');
      const tierText = !def.upgrades ? '' : tower.tier < 2 ? 'Tier 1' : `Tier ${tower.paths.length ? 3 : 2}`;
      const upgrades = def.upgrades ? `
        <span class="label">Upgrades · ${tierText}</span>${upgradeButtons}` : '';
      panel.innerHTML = `
        <span class="info">${ICONS[tower.type]} <b>${def.name}</b> — ${def.blurb}</span>
        ${targeting}
        ${upgrades}
        <button data-sell="${tower.id}">Sell for 🪙 ${sellValue(tower)}</button>`;
    } else {
      // Walls only make sense on the dirt, so they are only offered there.
      const onDirt = state.map.dirt.has(key(sel.col, sel.row));
      // Object.entries gives [key, value] pairs, like Python's dict.items().
      panel.innerHTML = Object.entries(CONFIG.towers)
        .filter(([, def]) => onDirt || !def.dirtOnly) // [, def] skips the first item
        .map(([type, def]) => `
        <button data-build="${type}" data-cost="${def.cost}">
          <span class="icon">${ICONS[type]}</span>
          <span><b>${def.name}</b><small>${def.blurb}</small></span>
          <span class="cost">🪙 ${def.cost}</span>
        </button>`).join('') + '<span class="hint" id="place-problem"></span>';
    }
    refresh();
  }

  // Called every frame: grey out plants you can't afford or can't place
  // right now (e.g. a bug is in the way), and say why.
  function refresh() {
    const state = getState();
    const sel = view.selected;
    let reason = '';
    for (const b of panel.querySelectorAll('button[data-build]')) {
      const problem = sel && placeProblem(state, b.dataset.build, sel.col, sel.row);
      b.disabled = state.gold < Number(b.dataset.cost) || Boolean(problem);
      if (problem) reason = problem;
    }
    // Upgrade buttons: owned/closed ones stay off; the rest need the gold.
    for (const b of panel.querySelectorAll('button[data-upgrade]')) {
      b.disabled = b.hasAttribute('data-static') || state.gold < Number(b.dataset.cost);
    }
    const line = panel.querySelector('#place-problem');
    if (line && line.textContent !== reason) line.textContent = reason;
  }

  // After a restart: clear the selection and show the default panel.
  function reset() {
    view.selected = null;
    rebuild();
  }

  rebuild();
  return { view, refresh, reset };
}
