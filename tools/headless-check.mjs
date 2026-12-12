// Runs the game logic in Node, with no browser or screen: rule checks plus
// bot playtests of all the waves. The start of automated playtesting.

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { step, placeTower, sellTower, spawnEnemy, startWave, setPriority } from '../src/game/sim.js';
import { pathLength } from '../src/game/path.js';

// ---------- Rule checks ----------

const length = pathLength(CONFIG.map.waypoints);
const crossSeconds = length / CONFIG.enemies.ant.speed;
console.log(`Path length ${length}, an ant crosses it in ${crossSeconds.toFixed(1)}s`);
if (crossSeconds < 30) console.log('WARNING: path is shorter than the 30 s target');

const s = createGame();
console.log('Place on path refused:', placeTower(s, 'thornbush', 2, 2) === null);
const t = placeTower(s, 'thornbush', 3, 2);
console.log('Place on grass works:', t !== null, '| gold now', s.gold);
console.log('Same tile twice refused:', placeTower(s, 'thornbush', 3, 2) === null);
sellTower(s, t.id);
console.log('Sold, gold back to', s.gold);

// Brood beetle: a nearly dead one next to a Sunflower releases 4 ants.
const b = createGame();
spawnEnemy(b, 'broodBeetle', 5); // 5 tiles in: at (2, 3)
b.enemies[0].hp = 0.01;
placeTower(b, 'sunflower', 3, 3);
for (let i = 0; i < 10; i++) step(b, CONFIG.TICK);
const ants = b.enemies.filter((e) => e.type === 'ant').length;
console.log('Brood beetle death releases 4 ants:', ants === 4, `(${ants})`);

// Caterpillar regenerates when not burned.
const c = createGame();
spawnEnemy(c, 'caterpillar', 5);
c.enemies[0].hp = 10;
for (let i = 0; i < 60; i++) step(c, CONFIG.TICK);
console.log('Caterpillar regenerates ~3 HP/s:', c.enemies[0].hp.toFixed(1));

// Termites spread sideways across the path.
const sw = createGame();
for (let i = 0; i < 10; i++) spawnEnemy(sw, 'termite', 5);
const lanes = sw.enemies.map((e) => e.lane);
console.log('Termite lanes spread:', (Math.max(...lanes) - Math.min(...lanes)).toFixed(2), 'tiles wide');

// Targeting priorities: three bugs in range, each priority picks a different one.
// Thornbush is hitscan, so the hit bug is the one whose HP dropped.
const picks = CONFIG.priorities.map((p) => {
  const g = createGame();
  const tw = placeTower(g, 'thornbush', 3, 4);
  setPriority(g, tw.id, p);
  spawnEnemy(g, 'ant', 5); spawnEnemy(g, 'cockroach', 6); spawnEnemy(g, 'ant', 7);
  g.enemies[0].hp = 5; // a wounded ant at the back
  const before = g.enemies.map((e) => e.hp);
  step(g, CONFIG.TICK);
  return `${p}=${['backAnt', 'roach', 'frontAnt'][g.enemies.findIndex((e, i) => e.hp < before[i])]}`;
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
// A bot follows a fixed build order: before each wave it buys the next towers
// on its list while it can afford them, then starts the wave (or calls it early).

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
  console.log(`${label}: ${result} | towers ${st.towers.length}, kills ${st.kills}, gold left ${st.gold}, time ${st.time.toFixed(0)}s`);
  console.log(`   lives at each wave start: ${livesAtWave.join(' ')}`);
}

// A sensible mixed build: covers both early path columns, then spreads out.
const mixed = [
  ['thornbush', 3, 4], ['thornbush', 3, 6], ['frostbloom', 4, 5], ['sunflower', 3, 3],
  ['thornbush', 7, 5], ['sunflower', 6, 4], ['thornbush', 10, 5], ['frostbloom', 7, 7],
  ['sunflower', 4, 7], ['thornbush', 10, 7], ['sunflower', 9, 4], ['frostbloom', 10, 3],
  ['thornbush', 14, 4], ['sunflower', 13, 2], ['thornbush', 14, 6], ['frostbloom', 15, 5],
  ['sunflower', 11, 8], ['thornbush', 6, 6], ['sunflower', 7, 2], ['thornbush', 1, 4],
];
const onlyThorns = mixed.map(([, col, row]) => ['thornbush', col, row]);
const onlySun = mixed.map(([, col, row]) => ['sunflower', col, row]);

playBot('No towers        ', []);
playBot('Only Thornbush   ', onlyThorns);
playBot('Only Sunflower   ', onlySun);
playBot('Mixed            ', mixed);
playBot('Mixed, call early', mixed, { callEarly: true });
console.log('OK');
