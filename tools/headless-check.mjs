// Runs the game logic in Node, with no browser or screen.
// Proves src/game/ stays pure. Later this grows into automated playtests.

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { step, placeTower, sellTower } from '../src/game/sim.js';
import { pathLength } from '../src/game/path.js';

function run(label, setup, seconds = 60) {
  const state = createGame(42);
  setup(state);
  for (let i = 0; i < seconds / CONFIG.TICK; i++) step(state, CONFIG.TICK);
  console.log(`${label}: kills ${state.kills}, lives ${state.lives}, gold ${state.gold}, bugs left ${state.enemies.length}`);
  return state;
}

// Path sanity.
const length = pathLength(CONFIG.map.waypoints);
const crossSeconds = length / CONFIG.enemies.ant.speed;
console.log(`Path length ${length}, an ant crosses it in ${crossSeconds.toFixed(1)}s`);
if (crossSeconds < 30) console.log('WARNING: path is shorter than the 30 s target');

// Placement rules.
const s = createGame();
console.log('Place on path refused:', placeTower(s, 'thornbush', 3, 3) === null);
const t = placeTower(s, 'thornbush', 4, 3);
console.log('Place on grass works:', t !== null, '| gold now', s.gold);
console.log('Same tile twice refused:', placeTower(s, 'thornbush', 4, 3) === null);
sellTower(s, t.id);
console.log('Sold, gold back to', s.gold);

// Each tower alone, next to the first vertical stretch of path, for 60 s.
run('No towers  ', () => {});
run('Thornbush  ', (st) => placeTower(st, 'thornbush', 4, 5));
run('Frostbloom ', (st) => placeTower(st, 'frostbloom', 4, 5));
run('Sunflower  ', (st) => placeTower(st, 'sunflower', 4, 5));
console.log('OK');
