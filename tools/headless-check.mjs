// Runs the game logic in Node, with no browser or screen.
// Proves src/game/ stays pure. Later this grows into automated playtests.

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { step, placeTower, sellTower, spawnEnemy } from '../src/game/sim.js';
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
console.log('Place on path refused:', placeTower(s, 'thornbush', 2, 2) === null);
const t = placeTower(s, 'thornbush', 3, 2);
console.log('Place on grass works:', t !== null, '| gold now', s.gold);
console.log('Same tile twice refused:', placeTower(s, 'thornbush', 3, 2) === null);
sellTower(s, t.id);
console.log('Sold, gold back to', s.gold);

// The test parade (every bug type) for 2 minutes, against different defenses.
// Towers sit beside the first vertical stretch of path (column 2).
const T = 120;
run('No towers       ', () => {}, T);
run('3x Thornbush    ', (st) => { st.gold = 999; for (const r of [2, 4, 6]) placeTower(st, 'thornbush', 3, r); }, T);
run('3x Sunflower    ', (st) => { st.gold = 999; for (const r of [2, 4, 6]) placeTower(st, 'sunflower', 3, r); }, T);
run('Mixed 3+2+2     ', (st) => {
  st.gold = 999;
  for (const r of [2, 4, 6]) placeTower(st, 'thornbush', 3, r);
  for (const r of [1, 5]) placeTower(st, 'frostbloom', 1, r);
  for (const r of [4, 7]) placeTower(st, 'sunflower', 4, r);
}, T);

// Abilities. Brood beetle: put a nearly dead one next to a Sunflower.
const b = createGame();
b.spawnTimer = 999; // no parade
spawnEnemy(b, 'broodBeetle', 5); // 5 tiles in: on the first vertical stretch, at (2, 3)
b.enemies[0].hp = 0.01;
placeTower(b, 'sunflower', 3, 3);
for (let i = 0; i < 10; i++) step(b, CONFIG.TICK);
const ants = b.enemies.filter((e) => e.type === 'ant').length;
console.log('Brood beetle death releases 4 ants:', ants === 4, `(${ants})`);

// Caterpillar: regenerates when not burned.
const c = createGame();
spawnEnemy(c, 'caterpillar', 5);
c.enemies[0].hp = 10;
c.spawnTimer = 999; // no parade
for (let i = 0; i < 60; i++) step(c, CONFIG.TICK);
console.log('Caterpillar regenerates ~3 HP/s:', c.enemies[0].hp.toFixed(1));
console.log('OK');
