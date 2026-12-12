// Runs the game logic in Node, with no browser: rule checks plus simple bot
// playtests for balance. Run with: npm run check

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { step, placeTower, placeProblem, sellTower, spawnEnemy, startWave, setPriority } from '../src/game/sim.js';

// ---------- Rule checks ----------

const g0 = createGame();
const routeLen = g0.map.field[g0.map.spawn.r * g0.map.cols + g0.map.spawn.c];
console.log(`Route length ${routeLen.toFixed(1)} tiles, an ant walks it in ${(routeLen / CONFIG.enemies.ant.speed).toFixed(1)}s`);

const s = createGame();
const t = placeTower(s, 'thornbush', 3, 2); // grass
console.log('Plant on grass works:', t !== null, '| gold now', s.gold);
console.log('Same tile twice refused:', placeTower(s, 'thornbush', 3, 2) === null);
console.log('Wall on grass refused:', placeProblem(s, 'wall', 4, 2) !== null);
sellTower(s, t.id);
console.log('Sold, gold back to', s.gold);

// Blocking: the run along the top is 2 tiles wide. One wall is fine, the
// second would seal it and must be refused. Walls lengthen the route.
const b0 = createGame();
const before = b0.map.field[0];
console.log('First wall across the top run:', placeTower(b0, 'wall', 5, 0) !== null);
console.log('Second wall (would seal it) refused:', placeProblem(b0, 'wall', 5, 1));
const cut = createGame();
for (const [c, r] of [[11, 3], [12, 3], [13, 3]]) placeTower(cut, 'wall', c, r);
console.log('Corner-room cut with 3 walls adds', (cut.map.field[0] - before).toFixed(1), 'tiles');

// A bug walks from the spawner to the castle and costs a life.
const w = createGame();
spawnEnemy(w, 'ant');
let steps = 0;
while (w.enemies.length > 0 && steps < 60 * 120) { step(w, CONFIG.TICK); steps++; }
console.log('Ant reaches the castle in', (steps / 60).toFixed(1), 's, lives', w.lives, '/', CONFIG.startLives);

// Brood beetle: a nearly dead one next to a Sunflower releases 4 ants.
const b = createGame();
spawnEnemy(b, 'broodBeetle', { x: 3, y: 1, c: 4, r: 1 });
b.enemies[0].hp = 0.01;
placeTower(b, 'sunflower', 3, 2);
for (let i = 0; i < 10; i++) step(b, CONFIG.TICK);
const ants = b.enemies.filter((e) => e.type === 'ant').length;
console.log('Brood beetle death releases 4 ants:', ants === 4, `(${ants})`);

// Caterpillar regenerates when not burned.
const c = createGame();
spawnEnemy(c, 'caterpillar');
c.enemies[0].hp = 10;
for (let i = 0; i < 60; i++) step(c, CONFIG.TICK);
console.log('Caterpillar regenerates ~3 HP/s:', c.enemies[0].hp.toFixed(1));

// Termites spread sideways across the path.
const sw = createGame();
for (let i = 0; i < 10; i++) spawnEnemy(sw, 'termite');
const offs = sw.enemies.map((e) => e.oy);
console.log('Termite spread:', (Math.max(...offs) - Math.min(...offs)).toFixed(2), 'tiles wide');

// Targeting priorities: three bugs in range, each priority picks a different one.
// Thornbush is hitscan, so the hit bug is the one whose HP dropped.
const picks = CONFIG.priorities.map((p) => {
  const g = createGame();
  const tw = placeTower(g, 'thornbush', 3, 2);
  setPriority(g, tw.id, p);
  // Along the top run, further right = further along the route.
  spawnEnemy(g, 'ant', { x: 2, y: 1, c: 3, r: 1 });
  spawnEnemy(g, 'cockroach', { x: 3, y: 1, c: 4, r: 1 });
  spawnEnemy(g, 'ant', { x: 4, y: 1, c: 5, r: 1 });
  g.enemies[0].hp = 5; // a wounded ant at the back
  const hp = g.enemies.map((e) => e.hp);
  step(g, CONFIG.TICK);
  return `${p}=${['backAnt', 'roach', 'frontAnt'][g.enemies.findIndex((e, i) => e.hp < hp[i])]}`;
});
console.log('Priorities:', picks.join(' '),
  picks.join() === 'first=frontAnt,last=backAnt,strong=roach,weak=backAnt' ? 'OK' : 'WRONG');

// Auto wave: after wave 1 is cleared with no clicks, wave 2 starts by itself.
const aw = createGame();
startWave(aw);
aw.enemies.length = 0; aw.spawnQueue.length = 0; // pretend wave 1 is cleared
step(aw, CONFIG.TICK);
const clearedAt = aw.time;
while (aw.wave === 1 && aw.time < clearedAt + 10) step(aw, CONFIG.TICK);
console.log('Next wave auto-starts after', (aw.time - clearedAt).toFixed(1), 's:', aw.wave === 2);

// ---------- Bot playtests ----------
// A bot follows a fixed build order: before each wave it buys the next
// plants on its list while it can afford them, then starts the wave (or
// calls it early).

function playBot(label, buildOrder, { callEarly = false } = {}) {
  const st = createGame(42);
  let next = 0;
  const buy = () => {
    while (next < buildOrder.length) {
      const [type, col, row] = buildOrder[next];
      if (st.gold < CONFIG.towers[type].cost) break;
      placeTower(st, type, col, row);
      next++;
    }
  };
  const livesAtWave = [];
  while (st.phase === 'build' || st.phase === 'wave') {
    buy();
    const early = callEarly && st.phase === 'wave';
    if (st.phase === 'build' || early) {
      if (startWave(st)) livesAtWave.push(st.lives);
    }
    step(st, CONFIG.TICK);
    if (st.time > 3600) break; // safety net
  }
  const result = st.phase === 'won' ? `WON with ${st.lives} lives` : `LOST at wave ${st.wave}`;
  console.log(`${label}: ${result} | plants ${st.towers.length}, kills ${st.kills}, gold left ${st.gold}, time ${st.time.toFixed(0)}s`);
  console.log(`   lives at each wave start: ${livesAtWave.join(' ')}`);
}

// A sensible mixed build on grass between the corridor runs.
const mixed = [
  ['thornbush', 3, 2], ['thornbush', 4, 3], ['frostbloom', 5, 2], ['sunflower', 6, 3],
  ['thornbush', 8, 2], ['sunflower', 9, 3], ['thornbush', 7, 6], ['frostbloom', 8, 6],
  ['sunflower', 10, 6], ['thornbush', 12, 7], ['sunflower', 14, 6], ['frostbloom', 16, 4],
  ['sunflower', 2, 3], ['thornbush', 10, 2], ['frostbloom', 13, 7], ['thornbush', 16, 2],
  ['sunflower', 15, 6], ['thornbush', 16, 8], ['frostbloom', 1, 2], ['thornbush', 11, 6],
];
const onlyThorns = mixed.map(([, col, row]) => ['thornbush', col, row]);
const onlySun = mixed.map(([, col, row]) => ['sunflower', col, row]);
// Same build, but first it walls off the two easy cuts (6 walls = 30 gold).
const mazed = [
  ['wall', 11, 3], ['wall', 12, 3], ['wall', 13, 3], ['wall', 3, 6], ['wall', 4, 6], ['wall', 5, 6],
  ...mixed, // "..." spreads the array's items into this one
];

playBot('No towers        ', []);
playBot('Only Thornbush   ', onlyThorns);
playBot('Only Sunflower   ', onlySun);
playBot('Mixed            ', mixed);
playBot('Mixed + 2 cuts   ', mazed);
playBot('Mixed, call early', mixed, { callEarly: true });
console.log('OK');
