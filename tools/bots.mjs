// Bot players for balance testing in Node (used by headless-check.mjs and
// tune.mjs). A bot follows a plan, buying each step as soon as it has the
// gold, and starts every wave as soon as it can.
//
// Plan steps:
//   ['build', type]    plant on the best free grass tile (see bestSpot)
//   ['up', n, id]      buy upgrade id ('tier2', 'A', 'B', 'C') for the n-th plant built
//   ['wall', col, row] put a wall on a dirt tile

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { step, placeTower, placeProblem, startWave, upgradeOptions, buyUpgrade } from '../src/game/sim.js';
import { routeFrom, key } from '../src/game/path.js';

// The free grass tile whose range covers the most tiles of the current route.
function bestSpot(st, range) {
  const { map } = st;
  const route = routeFrom(map, map.field, map.blocked, map.spawn);
  let best = null, bestScore = -1;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (map.dirt.has(key(c, r)) || placeProblem(st, 'thornbush', c, r)) continue;
      const score = route.filter((p) => Math.hypot(p.c - c, p.r - r) <= range).length;
      if (score > bestScore) { best = { c, r }; bestScore = score; }
    }
  }
  return best;
}

// Plays one game. Returns { won, wave, lives, livesAtWave, stepsDone, kills, gold }.
// level: index into CONFIG.levels. Wall steps that don't fit the level's
// map (e.g. level 1's gap is road elsewhere) are skipped.
export function playPlan(plan, seed = 42, level = 0) {
  const st = createGame(seed, level);
  const built = [];
  let next = 0;
  const buy = () => {
    while (next < plan.length) {
      const [kind, a, b] = plan[next];
      if (kind === 'wall') {
        if (st.gold < CONFIG.towers.wall.cost) return;
        if (placeProblem(st, 'wall', a, b)) { next++; continue; } // not possible here: skip
        placeTower(st, 'wall', a, b);
      } else if (kind === 'build') {
        if (st.gold < CONFIG.towers[a].cost) return;
        const spot = bestSpot(st, CONFIG.towers[a].range);
        if (!spot) return;
        built.push(placeTower(st, a, spot.c, spot.r));
      } else {
        const option = upgradeOptions(st, built[a]).find((o) => o.id === b);
        if (!option || st.gold < option.cost) return;
        buyUpgrade(st, built[a].id, b);
      }
      next++;
    }
  };
  const livesAtWave = [];
  while (st.phase === 'build' || st.phase === 'wave') {
    buy();
    if (st.phase === 'build' && startWave(st)) livesAtWave.push(st.lives);
    step(st, CONFIG.TICK);
    if (st.time > 3600) break; // safety net
  }
  return { won: st.phase === 'won', wave: st.wave, lives: st.lives, livesAtWave,
    stepsDone: next, kills: st.kills, gold: st.gold };
}

export function describe(res, plan) {
  const head = res.won ? `WON with ${res.lives} lives` : `LOST at wave ${res.wave}`;
  return `${head} | plan ${res.stepsDone}/${plan.length}, kills ${res.kills}, gold left ${res.gold}\n` +
    `   lives at each wave start: ${res.livesAtWave.join(' ')}`;
}

// ---------- Plans ----------

// The one wall every player should place first: the hole in the grass strip
// near the start. Every plan below starts with it.
const gate = [['wall', 3, 2]];

// Walls across the two easy cuts (6 walls = 30 gold).
export const cuts = [...gate, ...[[11, 2], [12, 2], [13, 2], [3, 6], [4, 6], [5, 6]].map(([c, r]) => ['wall', c, r])];

// Build a plant, tier 2, then two paths (n = its index among built plants).
const grow = (n, type, p1, p2) => [['build', type], ['up', n, 'tier2'], ['up', n, p1], ['up', n, p2]];

// A decent player: a few plants early, then mixes upgrades and new plants.
export const upgrader = [
  ...gate,
  ['build', 'thornbush'], ['build', 'thornbush'], ['up', 0, 'tier2'], ['build', 'frostbloom'],
  ['up', 1, 'tier2'], ['build', 'sunflower'], ['up', 0, 'A'], ['up', 2, 'tier2'], ['up', 3, 'tier2'],
  ['up', 1, 'B'], ['up', 2, 'B'], ['up', 3, 'A'],
  ...grow(4, 'thornbush', 'A', 'C'), ...grow(5, 'sunflower', 'A', 'B'), ...grow(6, 'frostbloom', 'C', 'B'),
  ['up', 0, 'C'], ['up', 3, 'C'],
  ...grow(7, 'thornbush', 'A', 'B'), ...grow(8, 'sunflower', 'A', 'C'), ...grow(9, 'thornbush', 'A', 'C'),
];

// Strongest found so far: Thornbushes, each taken to Twin + Barbed Thorns.
export const thornTwinBarb = [...gate, ...Array.from({ length: 14 }, (_, i) => grow(i, 'thornbush', 'A', 'B')).flat()];

// Only new plants, never upgrades (a mix, or a single type).
const many = (types) => [...gate, ...Array.from({ length: 24 }, (_, i) => ['build', types[i % types.length]])];
export const noUpgrades = many(['thornbush', 'thornbush', 'frostbloom', 'sunflower']);
export const onlyThorns = many(['thornbush']);
export const onlySun = many(['sunflower']);
