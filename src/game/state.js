// Creates a fresh game state: one plain object holding everything about a game.
// Rendering and UI only read it; only sim.js changes it.

import { CONFIG } from './config.js';
import { parseMap, computeField } from './path.js';
import { createRng } from './rng.js';

// level = index into CONFIG.levels (0 = the first level).
export function createGame(seed = 1, level = 0) {
  const def = CONFIG.levels[level];
  const map = parseMap(def.layout);       // { cols, rows, dirt, rocks, spawn, goal }
  map.castleTiles = def.castleTiles;      // no planting there
  map.blocked = new Set();                 // dirt tiles with a tower or wall on them
  map.field = computeField(map, map.blocked); // distance to the castle per tile
  return {
    time: 0,                 // seconds of game time elapsed
    level,                   // which level this game is
    gold: def.startGold,
    lives: CONFIG.startLives,
    map,
    towers: [],
    enemies: [],
    projectiles: [],
    patches: [],     // Caltrops thorn patches on the path: { c, r, time, dps, owner }
    // Things that happened, for visual effects (e.g. kills). The renderer
    // reads and empties this list; the logic never reads it back.
    events: [],
    kills: 0,
    nextId: 1,               // unique id for each spawned thing
    // Game flow: 'build' (between waves) -> 'wave' -> 'build' ... -> 'won' / 'lost'
    phase: 'build',
    wave: 0,                 // waves started so far (shown as "wave 3 / 10")
    waveTime: 0,             // seconds since the current wave started
    spawnQueue: [],          // upcoming bugs this wave: { type, at } sorted by time
    unpaidBonus: 0,          // wave-clear gold, paid once the field is empty
    autoWaveAt: null,        // game time when the next wave starts by itself
    rng: createRng(seed),
  };
}
