// Balance experiments: change CONFIG numbers in memory, replay the bots, and
// print one line per setting. Nothing is saved: copy the winners into
// config.js by hand. Run with: node tools/tune.mjs
//
// Each result shows the wave reached (W = won) and lives left, per bot,
// averaged over a few seeds so one lucky run doesn't fool us.

import { CONFIG } from '../src/game/config.js';
import { playPlan, cuts, upgrader, noUpgrades, onlyThorns, onlySun } from './bots.mjs';

const bots = { thorns: onlyThorns, sun: onlySun, mixed: noUpgrades, upgr: upgrader, 'upgr+cuts': [...upgrader.slice(0, 4), ...cuts, ...upgrader.slice(4)] };
const seeds = [1, 2, 3];

function score(plan) {
  const runs = seeds.map((s) => playPlan(plan, s));
  const wins = runs.filter((r) => r.won).length;
  const wave = runs.reduce((sum, r) => sum + r.wave, 0) / runs.length;
  const lives = runs.reduce((sum, r) => sum + r.lives, 0) / runs.length;
  const leak1 = runs.reduce((sum, r) => sum + (CONFIG.startLives - (r.livesAtWave[1] ?? 0)), 0) / runs.length;
  return `${wins ? `W${wins}/${runs.length}` : `w${wave.toFixed(1)}`} L${lives.toFixed(0)} (w1 -${leak1.toFixed(0)})`.padEnd(22);
}

// Try every combination of these settings. A setting is a path into CONFIG
// ("towers.thornbush.damage") and the values to try.
export function sweep(settings) {
  const paths = Object.keys(settings);
  const combos = paths.reduce((acc, p) => acc.flatMap((c) => settings[p].map((v) => ({ ...c, [p]: v }))), [{}]);
  console.log(paths.join(' / ').padEnd(40), Object.keys(bots).map((b) => b.padEnd(22)).join(''));
  for (const combo of combos) {
    const saved = {};
    for (const [p, v] of Object.entries(combo)) { saved[p] = get(p); set(p, v); }
    const line = Object.values(bots).map(score).join('');
    console.log(Object.values(combo).join(' / ').padEnd(40), line);
    for (const [p, v] of Object.entries(saved)) set(p, v); // put the old values back
  }
}

// Read/write a nested CONFIG value from a dotted path like "towers.wall.cost".
function get(path) { return path.split('.').reduce((o, k) => o[k], CONFIG); }
function set(path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], CONFIG)[last] = value;
}

// Edit this block to try other things.
sweep(JSON.parse(process.argv[2] ?? '{"levels.0.startGold":[100,150],"rewardMultiplier":[1,1.5]}'));
