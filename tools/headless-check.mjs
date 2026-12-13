// Runs the game logic in Node, with no browser: rule checks plus simple bot
// playtests for balance. Run with: npm run check

import { CONFIG } from '../src/game/config.js';
import { createGame } from '../src/game/state.js';
import { playPlan, describe, cuts, upgrader, noUpgrades, onlyThorns, onlySun, thornTwinBarb } from './bots.mjs';
import { step, placeTower, placeProblem, sellTower, sellValue, spawnEnemy, startWave, setPriority,
  towerAt, towerStats, upgradeOptions, buyUpgrade } from '../src/game/sim.js';

// ---------- Rule checks ----------

// Most checks start like a player would: with the hole in the grass strip
// near the start (3,2) walled off, so bugs walk the full route.
function plugged(seed) {
  const g = createGame(seed);
  placeTower(g, 'wall', 3, 2);
  return g;
}

const g0 = createGame();
const routeLen = g0.map.field[g0.map.spawn.r * g0.map.cols + g0.map.spawn.c];
const full = plugged().map.field[0];
console.log(`Route: ${routeLen.toFixed(1)} tiles with the start hole open, ${full.toFixed(1)} walled (an ant: ${(full / CONFIG.enemies.ant.speed).toFixed(1)}s)`);

const s = plugged();
const t = placeTower(s, 'thornbush', 5, 2); // grass
console.log('Plant on grass works:', t !== null, '| gold now', s.gold);
console.log('Same tile twice refused:', placeTower(s, 'thornbush', 5, 2) === null);
console.log('Wall on grass refused:', placeProblem(s, 'wall', 4, 2) !== null);
sellTower(s, t.id);
console.log('Sold, gold back to', s.gold);

// Blocking: the run along the top is 2 tiles wide. One wall is fine, the
// second would seal it and must be refused. Walls lengthen the route.
const b0 = plugged();
const before = b0.map.field[0];
console.log('First wall across the top run:', placeTower(b0, 'wall', 5, 0) !== null);
console.log('Second wall (would seal it) refused:', placeProblem(b0, 'wall', 5, 1));
const cut = plugged();
for (const [c, r] of [[11, 2], [12, 2], [13, 2]]) placeTower(cut, 'wall', c, r);
console.log('Corner-room cut with 3 walls adds', (cut.map.field[0] - before).toFixed(1), 'tiles');

// A bug walks from the spawner to the castle and costs a life.
const w = plugged();
spawnEnemy(w, 'ant');
let steps = 0;
while (w.enemies.length > 0 && steps < 60 * 120) { step(w, CONFIG.TICK); steps++; }
console.log('Ant reaches the castle in', (steps / 60).toFixed(1), 's, lives', w.lives, '/', CONFIG.startLives);

// Brood beetle: a nearly dead one next to a Sunflower releases 4 ants.
const b = plugged();
spawnEnemy(b, 'broodBeetle', { x: 5, y: 1, c: 6, r: 1 });
b.enemies[0].hp = 0.01;
placeTower(b, 'sunflower', 5, 2);
for (let i = 0; i < 10; i++) step(b, CONFIG.TICK);
const ants = b.enemies.filter((e) => e.type === 'ant').length;
console.log('Brood beetle death releases 4 ants:', ants === 4, `(${ants})`);

// Caterpillar regenerates when not burned.
const c = plugged();
spawnEnemy(c, 'caterpillar');
c.enemies[0].hp = 10;
for (let i = 0; i < 60; i++) step(c, CONFIG.TICK);
console.log('Caterpillar regenerates ~3 HP/s:', c.enemies[0].hp.toFixed(1));

// Termites spread sideways across the path.
const sw = plugged();
for (let i = 0; i < 10; i++) spawnEnemy(sw, 'termite');
const offs = sw.enemies.map((e) => e.oy);
console.log('Termite spread:', (Math.max(...offs) - Math.min(...offs)).toFixed(2), 'tiles wide');

// Targeting priorities: three bugs in range, each priority picks a different one.
// Thornbush is hitscan, so the hit bug is the one whose HP dropped.
const picks = CONFIG.priorities.map((p) => {
  const g = plugged();
  const tw = placeTower(g, 'thornbush', 5, 2);
  setPriority(g, tw.id, p);
  // Along the top run, further right = further along the route.
  spawnEnemy(g, 'ant', { x: 4, y: 1, c: 5, r: 1 });
  spawnEnemy(g, 'cockroach', { x: 5, y: 1, c: 6, r: 1 });
  spawnEnemy(g, 'ant', { x: 6, y: 1, c: 7, r: 1 });
  g.enemies[0].hp = 5; // a wounded ant at the back
  const hp = g.enemies.map((e) => e.hp);
  step(g, CONFIG.TICK);
  return `${p}=${['backAnt', 'roach', 'frontAnt'][g.enemies.findIndex((e, i) => e.hp < hp[i])]}`;
});
console.log('Priorities:', picks.join(' '),
  picks.join() === 'first=frontAnt,last=backAnt,strong=roach,weak=backAnt' ? 'OK' : 'WRONG');

// Auto wave: after wave 1 is cleared with no clicks, wave 2 starts by itself.
const aw = plugged();
startWave(aw);
aw.enemies.length = 0; aw.spawnQueue.length = 0; // pretend wave 1 is cleared
step(aw, CONFIG.TICK);
const clearedAt = aw.time;
while (aw.wave === 1 && aw.time < clearedAt + 10) step(aw, CONFIG.TICK);
console.log('Next wave auto-starts after', (aw.time - clearedAt).toFixed(1), 's:', aw.wave === 2);

// ---------- Upgrade checks ----------

// Rules: tier 2 first, then any two of the three paths; the third closes.
const u = plugged();
u.gold = 1000;
const ut = placeTower(u, 'thornbush', 5, 2);
const offered = () => upgradeOptions(u, ut).map((o) => `${o.id}${o.problem ? '(' + o.problem + ')' : ''}`).join(' ');
const rules = [offered()];
buyUpgrade(u, ut.id, 'tier2');
rules.push(`dmg ${towerStats(ut).damage} range ${towerStats(ut).range.toFixed(1)}`);
buyUpgrade(u, ut.id, 'A');
buyUpgrade(u, ut.id, 'B');
rules.push(offered(), `third path bought: ${buyUpgrade(u, ut.id, 'C')}`, `sells for ${sellValue(ut)} of ${ut.spent}`);
console.log('Upgrade rules:', rules.join(' | '));

// Set up a game with one upgraded tower at (3,2) and bugs on the top run
// (row 1), with the given paths. Returns the game.
function upgradeTest(type, paths, bugs) {
  const g = plugged();
  g.gold = 1000;
  const tw = placeTower(g, type, 5, 2);
  buyUpgrade(g, tw.id, 'tier2');
  for (const p of paths) buyUpgrade(g, tw.id, p);
  for (const [kind, x0] of bugs) { const x = x0 + 2; spawnEnemy(g, kind, { x, y: 1, c: Math.ceil(x + 0.01), r: 1 }); }
  return g;
}
const hurt = (g) => g.enemies.filter((e) => e.hp < e.maxHp).length;
const ticks = (g, n) => { for (let i = 0; i < n; i++) step(g, CONFIG.TICK); };

const twin = upgradeTest('thornbush', ['A'], [['ant', 2], ['ant', 3]]);
ticks(twin, 1);
console.log('Twin Thorns hits 2 bugs with one shot:', hurt(twin) === 2);

const barb = upgradeTest('thornbush', ['B'], [['cockroach', 3]]);
ticks(barb, 1);
const roach = barb.enemies[0];
console.log('Barbed Thorns ignores cockroach armor: took', (roach.maxHp - roach.hp).toFixed(1), '(4 = full damage)');

const cal = upgradeTest('thornbush', ['C'], [['snail', 1]]);
cal.phase = 'wave'; // patches are only dropped during a wave
ticks(cal, 60 * 3);
console.log('Caltrops: patches on the path after 3 s:', cal.patches.length);

const burst = upgradeTest('frostbloom', ['A'], [['ant', 3], ['ant', 3.5]]);
ticks(burst, 60);
console.log('Frost Burst slows the neighbour too:', burst.enemies.every((e) => e.slowTimer > 0));

const brit = upgradeTest('frostbloom', ['B'], [['snail', 3]]);
ticks(brit, 60);
const sn = brit.enemies[0];
console.log('Brittle marks the bug for +20%:', sn.brittleTimer > 0, sn.brittle);

const aura = upgradeTest('frostbloom', ['C'], [['ant', 3]]);
ticks(aura, 1);
console.log('Chill Aura slows a bug in range at once:', aura.enemies[0].slowAmount);

// Charged shot: a Frostbloom idle for 2 s hits x3; the next shot is plain.
const ch = plugged();
const fb = placeTower(ch, 'frostbloom', 5, 2);
for (let i = 0; i < 150; i++) step(ch, CONFIG.TICK); // 2.5 s with nothing to shoot
spawnEnemy(ch, 'snail', { x: 5, y: 1, c: 6, r: 1 });
const shots = [];
for (let i = 0; i < 60 * 4 && shots.length < 2; i++) {
  const before = ch.enemies[0].hp;
  step(ch, CONFIG.TICK);
  if (ch.enemies[0].hp < before) shots.push(Math.round(before - ch.enemies[0].hp));
}
console.log('Frostbloom charged shot, then a plain one:', shots.join(' then '), '(12 then 4)', fb.charge === 0);

const emb = upgradeTest('sunflower', ['B'], [['snail', 3]]);
ticks(emb, 30);
console.log('Embers: the beamed bug burns:', emb.enemies[0].burnTimer > 0);

const fl = upgradeTest('sunflower', ['C'], [['snail', 3], ['snail', 3.8]]);
ticks(fl, 60 * 3);
console.log('Solar Flare hurts the bug the beam is not on:', fl.enemies.every((e) => e.hp < e.maxHp));

// ---------- Bot playtests (bots live in tools/bots.mjs) ----------

const bots = [
  ['No plants         ', []],
  ['Only Thornbush    ', onlyThorns],
  ['Only Sunflower    ', onlySun],
  ['Mixed, no upgrades', noUpgrades],
  ['Mixed + upgrades  ', upgrader],
  ['Upgrades + 2 cuts ', [...upgrader.slice(0, 4), ...cuts, ...upgrader.slice(4)]], // cuts after the first plants
  ['Thorns: Twin+Barbed', thornTwinBarb],
];
for (const [label, plan] of bots) console.log(`${label}: ${describe(playPlan(plan), plan)}`);

// Level 2 (Hairpins): same waves, longer road, less gold. Walls in the plans
// don't fit this map and are skipped.
const g2 = createGame(1, 1);
console.log('Level 2 starts with its own gold:', g2.gold === CONFIG.levels[1].startGold, g2.gold);
console.log('--- Level 2 ---');
for (const [label, plan] of bots.slice(1)) console.log(`${label}: ${describe(playPlan(plan, 42, 1), plan)}`);
console.log('OK');
