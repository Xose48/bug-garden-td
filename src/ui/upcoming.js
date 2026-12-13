// The "upcoming waves" strip under the map: the next few waves, each with
// icons of up to 3 kinds of bugs in it, the toughest first (by kill
// reward, a good stand-in for how dangerous a bug is).

import { CONFIG } from '../game/config.js';
import { drawBug, BUG_SIZE } from '../render/bugs.js';

const SHOW_WAVES = 4;   // how many waves ahead
const MAX_KINDS = 3;    // bug kinds shown per wave
const ICON_PX = 72;     // drawn at this size, shown smaller (stays sharp on big screens)

// Each bug type drawn once onto a small canvas, turned into an image URL
// ("data:" URL = the picture itself encoded as text) and reused.
const icons = {};
function iconFor(type) {
  if (!icons[type]) {
    const dpr = window.devicePixelRatio || 1;
    const c = document.createElement('canvas');
    c.width = c.height = ICON_PX * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.translate(ICON_PX / 2, ICON_PX / 2); // drawBug draws around (0, 0)
    // A pretend bug: full health, not slowed. drawBug scales bugs by the
    // tile size and their own size; dividing it back out makes every kind
    // fill its icon.
    const tile = (ICON_PX * 1.25) / BUG_SIZE[type];
    drawBug(ctx, { type, id: 0, hp: 1, maxHp: 1, slowTimer: 0, regenBlock: 1 }, tile, 0);
    icons[type] = c.toDataURL();
  }
  return icons[type];
}

// The bug kinds in a wave, toughest first, with how many of each.
function summary(wave) {
  const counts = {};
  for (const g of wave.groups) counts[g.type] = (counts[g.type] ?? 0) + g.count;
  return Object.entries(counts)
    .sort(([a], [b]) => CONFIG.enemies[b].reward - CONFIG.enemies[a].reward)
    .slice(0, MAX_KINDS);
}

// HTML for the strip, given how many waves have started (state.wave).
export function upcomingHtml(started) {
  const items = [];
  for (let i = started; i < Math.min(started + SHOW_WAVES, CONFIG.waves.length); i++) {
    const bugs = summary(CONFIG.waves[i]).map(([type, n]) => `
      <span class="bug" title="${CONFIG.enemies[type].name} ×${n}">
        <img src="${iconFor(type)}" alt=""><small>${n}</small>
      </span>`).join('');
    // Compact labels: "Next 3" for the coming wave, then just "4", "5"...
    const label = i === started ? `Next ${i + 1}` : `${i + 1}`;
    items.push(`<div class="wave-card ${i === started ? 'next' : ''}">
      <span class="wave-label">${label}</span>${bugs}</div>`);
  }
  return items.length ? items.join('') : '<div class="wave-card next"><span class="wave-label">Last wave!</span></div>';
}
