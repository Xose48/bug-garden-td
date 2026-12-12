// Creates a fresh game state: one plain object holding everything about a game.
// Rendering and UI only read it; only sim.js changes it.

import { CONFIG } from './config.js';
import { pathTiles, pathLength } from './path.js';
import { createRng } from './rng.js';

export function createGame(seed = 1) {
  return {
    time: 0,                 // seconds of game time elapsed
    gold: CONFIG.startGold,
    lives: CONFIG.startLives,
    map: {
      cols: CONFIG.map.cols,
      rows: CONFIG.map.rows,
      waypoints: CONFIG.map.waypoints,
      pathTiles: pathTiles(CONFIG.map.waypoints),
      length: pathLength(CONFIG.map.waypoints),
    },
    towers: [],
    enemies: [],
    projectiles: [],
    kills: 0,
    nextId: 1,               // unique id for each spawned thing
    spawnTimer: 0,           // seconds until the next test group (0 = right away)
    paradeIndex: 0,          // which test group comes next
    rng: createRng(seed),
  };
}
