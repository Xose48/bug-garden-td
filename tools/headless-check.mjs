// Runs the game logic in Node, with no browser or screen.
// Proves src/game/ stays pure. Later this grows into automated playtests.

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { step } from '../src/game/sim.js';
import { pathLength } from '../src/game/path.js';

const state = createGame(42);
const seconds = 60;
for (let i = 0; i < seconds / CONFIG.TICK; i++) step(state, CONFIG.TICK);

console.log(`Simulated ${state.time.toFixed(2)}s of game time`);
console.log(`Path: ${state.map.pathTiles.size} tiles, length ${pathLength(state.map.waypoints)}`);
console.log(`Gold ${state.gold}, lives ${state.lives}`);
console.log('OK');
