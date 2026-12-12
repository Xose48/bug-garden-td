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
const length = pathLength(state.map.waypoints);
const crossSeconds = length / CONFIG.enemies.ant.speed;
console.log(`Path: ${state.map.pathTiles.size} tiles, length ${length}`);
console.log(`An ant crosses it in ${crossSeconds.toFixed(1)}s`);
if (state.map.pathTiles.size !== length + 1) console.log('WARNING: path crosses itself');
if (crossSeconds < 30) console.log('WARNING: path is shorter than the 30 s target');
console.log(`Gold ${state.gold}, lives ${state.lives}, bugs on the path ${state.enemies.length}`);
console.log('OK');
