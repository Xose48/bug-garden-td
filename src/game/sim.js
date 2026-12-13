// The simulation: advances the game state by one fixed slice of time,
// plus "commands" (place/sell tower) that the UI or a test script can call.
// No drawing, no browser APIs — this runs in Node too.

import { CONFIG } from './config.js';
import { computeField, nextStep, key } from './path.js';

export function step(state, dt) {
  if (state.phase === 'won' || state.phase === 'lost') return; // game over: freeze
  state.time += dt;
  // Between waves: the next one starts by itself when the countdown ends.
  if (state.phase === 'build' && state.autoWaveAt !== null && state.time >= state.autoWaveAt) {
    startWave(state);
  }
  spawnFromQueue(state, dt);
  updateStatus(state, dt);
  moveEnemies(state, dt);
  updateTowers(state, dt);
  moveProjectiles(state, dt);
  updatePatches(state, dt);
  // Remove bugs that died or reached the castle this tick.
  state.enemies = state.enemies.filter((e) => !e.dead && !e.reachedEnd);
  checkWaveEnd(state);
  // Nobody empties the event list in headless runs: keep it bounded.
  if (state.events.length > 1000) state.events.splice(0, state.events.length - 1000);
}

// ---------- Waves ----------

// Can the player start the next wave right now? Between waves always; during
// a wave only once all its bugs have spawned ("call early" for bonus gold).
export function canStartWave(state) {
  if (state.wave >= CONFIG.waves.length) return false;
  return state.phase === 'build' || (state.phase === 'wave' && state.spawnQueue.length === 0);
}

export function isEarlyCall(state) {
  return state.phase === 'wave';
}

// Command: start the next wave (possibly early, overlapping the current one).
export function startWave(state) {
  if (!canStartWave(state)) return false;
  state.autoWaveAt = null; // any running countdown is done
  if (isEarlyCall(state)) {
    state.gold += CONFIG.earlyCallBonus;
  } else {
    state.waveTime = 0;
  }
  const wave = CONFIG.waves[state.wave];
  state.wave++;
  state.phase = 'wave';
  state.unpaidBonus += wave.bonus; // paid when the field is clear
  // Expand the groups into a timeline of single spawns, sorted by time.
  const now = state.waveTime;
  const spawns = wave.groups.flatMap((g) =>
    Array.from({ length: g.count }, (_, i) => ({ type: g.type, at: now + (g.delay ?? 0) + i * g.gap })));
  state.spawnQueue.push(...spawns); // "..." spreads the array into arguments
  state.spawnQueue.sort((a, b) => a.at - b.at); // comparator, like Java's Comparator
  return true;
}

function spawnFromQueue(state, dt) {
  if (state.phase !== 'wave') return;
  state.waveTime += dt;
  while (state.spawnQueue.length > 0 && state.spawnQueue[0].at <= state.waveTime) {
    spawnEnemy(state, state.spawnQueue.shift().type); // shift() = remove first item
  }
}

function checkWaveEnd(state) {
  if (state.lives <= 0) {
    state.phase = 'lost';
  } else if (state.phase === 'wave' && state.spawnQueue.length === 0 && state.enemies.length === 0) {
    state.gold += state.unpaidBonus;
    state.unpaidBonus = 0;
    state.phase = state.wave >= CONFIG.waves.length ? 'won' : 'build';
    // Field is clear: the next wave starts on its own after a short breather.
    // (The very first wave still waits for the player's click.)
    if (state.phase === 'build') state.autoWaveAt = state.time + CONFIG.autoWaveDelay;
  }
}

// Stars earned: 0 unless the game is won, then 1-3 by lives left.
export function starsEarned(state) {
  if (state.phase !== 'won') return 0;
  if (state.lives >= CONFIG.stars.three) return 3;
  if (state.lives >= CONFIG.stars.two) return 2;
  return 1;
}

// Seconds until the next wave starts by itself, or null if none is counting.
export function autoWaveIn(state) {
  return state.autoWaveAt === null ? null : Math.max(0, state.autoWaveAt - state.time);
}

// ---------- Commands ----------

export function towerAt(state, col, row) {
  // find() returns the first match or undefined (JS's "null-ish" for missing).
  return state.towers.find((t) => t.col === col && t.row === row);
}

// Why a plant can't go on a tile: null if it can, otherwise a short reason
// (shown in the panel). Planting on dirt blocks the bugs' route, so it is
// refused if it would close the route completely or land on a bug.
export function placeProblem(state, type, col, row) {
  const { map } = state;
  const inside = col >= 0 && row >= 0 && col < map.cols && row < map.rows;
  if (!inside) return 'Outside the map';
  if (CONFIG.map.castleTiles.some(([c, r]) => c === col && r === row)) return 'The castle stands here';
  if ((col === map.spawn.c && row === map.spawn.r) || (col === map.goal.c && row === map.goal.r)) return 'Keep this tile free';
  if (map.rocks.has(key(col, row))) return 'A rock is here';
  if (towerAt(state, col, row)) return 'Already planted';
  const onDirt = map.dirt.has(key(col, row));
  if (CONFIG.towers[type]?.dirtOnly && !onDirt) return 'Walls go on the dirt path';
  if (!onDirt) return null; // grass: always fine
  if (state.enemies.some((e) => Math.hypot(e.x - col, e.y - row) < 0.75)) return 'A bug is in the way';
  // Try it: would the spawner and every bug still have a route?
  const blocked = new Set(map.blocked).add(key(col, row));
  const field = computeField(map, blocked);
  if (field[map.spawn.r * map.cols + map.spawn.c] === Infinity) return 'That would block the path';
  for (const e of state.enemies) {
    const c = Math.round(e.x), r = Math.round(e.y);
    const stuck = field[r * map.cols + c] === Infinity && !nextStep(map, field, blocked, c, r);
    if (stuck) return 'That would trap a bug';
  }
  return null;
}

export function canPlace(state, col, row, type = 'thornbush') {
  return placeProblem(state, type, col, row) === null;
}

// Returns the new tower, or null if the spot is taken or gold is short.
export function placeTower(state, type, col, row) {
  const def = CONFIG.towers[type];
  if (!def || !canPlace(state, col, row, type) || state.gold < def.cost) return null;
  state.gold -= def.cost;
  const tower = {
    id: state.nextId++, type, col, row,
    priority: 'first', // which bug in range to attack; see CONFIG.priorities
    cooldown: 0, targetId: null, beamTime: 0,
    tier: 1,           // 1 as bought, 2 after the plain upgrade
    paths: [],         // tier-3 paths bought: 'A', 'B', 'C' (at most CONFIG.maxPaths)
    spent: def.cost,   // all gold put in, for the sell price
    patchTimer: 0,     // Caltrops: seconds until the next thorn patch
    charge: 0,         // Frostbloom: seconds charged while idle
    flareCharge: 0,    // Solar Flare: seconds of beaming since the last blast
  };
  state.towers.push(tower);
  // A plant on a thorn patch removes the patch.
  state.patches = state.patches.filter((p) => p.c !== col || p.r !== row);
  if (state.map.dirt.has(key(col, row))) updateBlocked(state);
  return tower;
}

// ---------- Upgrades ----------

// A tower's current stats: its base stats from CONFIG with every upgrade it
// owns applied in order. Each upgrade can `add` to numbers, `mul`tiply
// them, and `set` new abilities (e.g. caltrops).
export function towerStats(t) {
  const def = CONFIG.towers[t.type];
  const s = { ...def }; // shallow copy, like Python's dict(def)
  const ups = def.upgrades;
  if (!ups) return s;
  const owned = [];
  if (t.tier >= 2) owned.push(ups.tier2);
  for (const p of t.paths) owned.push(ups.paths[p]);
  for (const u of owned) {
    for (const [k, v] of Object.entries(u.add ?? {})) s[k] += v;
    for (const [k, v] of Object.entries(u.mul ?? {})) s[k] *= v;
    Object.assign(s, u.set); // copies u.set's fields into s (skips if undefined)
  }
  return s;
}

// Upgrades the player could look at for this tower: tier 2 first, then the
// three paths. Each has `problem` = why it can't be bought now (or null).
export function upgradeOptions(state, t) {
  const ups = CONFIG.towers[t.type].upgrades;
  if (!ups) return [];
  if (t.tier < 2) {
    return [{ id: 'tier2', ...ups.tier2, problem: state.gold < ups.tier2.cost ? 'Not enough gold' : null }];
  }
  return Object.entries(ups.paths).map(([id, u]) => {
    let problem = null;
    if (t.paths.includes(id)) problem = 'Owned';
    else if (t.paths.length >= CONFIG.maxPaths) problem = 'Closed: two paths max';
    else if (state.gold < u.cost) problem = 'Not enough gold';
    return { id, ...u, problem };
  });
}

// Command: buy an upgrade ('tier2', 'A', 'B' or 'C'). Works any time.
export function buyUpgrade(state, towerId, id) {
  const t = state.towers.find((x) => x.id === towerId);
  if (!t) return false;
  const option = upgradeOptions(state, t).find((o) => o.id === id);
  if (!option || option.problem) return false;
  state.gold -= option.cost;
  t.spent += option.cost;
  if (id === 'tier2') t.tier = 2;
  else t.paths.push(id);
  state.events.push({ kind: 'upgrade', x: t.col, y: t.row });
  return true;
}

// Recompute what blocks the dirt, and the route field, after a change.
function updateBlocked(state) {
  const { map } = state;
  map.blocked = new Set(state.towers.filter((t) => map.dirt.has(key(t.col, t.row))).map((t) => key(t.col, t.row)));
  map.field = computeField(map, map.blocked);
  for (const e of state.enemies) updateLeft(state, e);
}

// Command: change a tower's targeting priority.
export function setPriority(state, towerId, priority) {
  const tower = state.towers.find((t) => t.id === towerId);
  if (!tower || !CONFIG.priorities.includes(priority)) return false;
  tower.priority = priority;
  return true;
}

export function sellValue(tower) {
  return Math.floor(tower.spent * CONFIG.sellRefund);
}

export function sellTower(state, towerId) {
  const tower = state.towers.find((t) => t.id === towerId);
  if (!tower) return false;
  state.gold += sellValue(tower);
  state.towers = state.towers.filter((t) => t !== tower);
  updateBlocked(state); // the route may get shorter again
  return true;
}

// ---------- Bugs ----------

// Spawns a bug at the spawner, or at `at` = { x, y, c, r } (position plus
// the tile it is heading for), used for the brood beetle's ants.
// Swarm bugs get a random personal offset so they spread across the path.
export function spawnEnemy(state, type, at = null) { // default parameter
  const def = CONFIG.enemies[type];
  const spread = def.swarm ? CONFIG.swarmSpread : 0;
  const ox = (state.rng() - 0.5) * spread, oy = (state.rng() - 0.5) * spread;
  const { spawn } = state.map;
  const enemy = {
    id: state.nextId++,
    type,
    hp: def.hp * CONFIG.hpMultiplier,
    maxHp: def.hp * CONFIG.hpMultiplier,
    speed: def.speed,
    x: at ? at.x : spawn.c + ox, // position in tile coordinates
    y: at ? at.y : spawn.r + oy,
    tc: at ? at.c : spawn.c,     // the tile it is walking towards
    tr: at ? at.r : spawn.r,
    ox, oy,                      // personal offset from tile centers
    angle: 0,                    // facing direction, turns smoothly
    left: 0,                     // tiles left to the castle (smaller = further along)
    // Tiny bugs cost fewer lives: swarm bugs, and brood ants (spawned "at" a dead beetle).
    lifeCost: def.swarm || at ? CONFIG.leakCost.small : CONFIG.leakCost.normal,
    slowTimer: 0,     // seconds of slow left
    slowAmount: 0,    // 0.4 = 40% slower
    regenBlock: 0,    // seconds until regeneration resumes (caterpillar)
    burnTimer: 0,     // Embers: seconds of burning left
    burnDps: 0,
    brittleTimer: 0,  // Brittle: seconds of taking extra damage left
    brittle: 0,       // 0.2 = takes 20% more damage
  };
  updateLeft(state, enemy);
  state.enemies.push(enemy);
}

// Tiles left to walk: route distance from the target tile, plus the way to it.
function updateLeft(state, e) {
  const { field, cols } = state.map;
  e.left = field[e.tr * cols + e.tc] + Math.hypot(e.tc - e.x, e.tr - e.y);
}

// Timed effects on bugs from upgrades: Embers burning, Brittle running out.
function updateStatus(state, dt) {
  // A copy of the list: a burning brood beetle can die and add ants to it.
  for (const e of [...state.enemies]) {
    if (e.brittleTimer > 0) e.brittleTimer -= dt;
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      damageEnemy(state, e, e.burnDps * dt, 'fire');
    }
  }
}

// Walk every bug forward along the shortest route. A bug that reaches the
// castle costs one life.
function moveEnemies(state, dt) {
  const { map } = state;
  for (const e of state.enemies) {
    const def = CONFIG.enemies[e.type];
    let speed = e.speed;
    if (e.slowTimer > 0) {
      speed *= 1 - e.slowAmount * (1 - (def.slowResist ?? 0)); // snail slime
      e.slowTimer -= dt;
    }
    if (def.regen) {
      if (e.regenBlock > 0) e.regenBlock -= dt;
      else e.hp = Math.min(e.maxHp, e.hp + def.regen * dt);
    }
    // Steer towards the target tile (plus personal offset). Shortly before
    // arriving, switch to the next tile on the route: that rounds corners
    // instead of touching every tile center.
    let budget = speed * dt; // distance to walk this tick
    for (let i = 0; i < 3 && budget > 0; i++) {
      const atGoal = e.tc === map.goal.c && e.tr === map.goal.r;
      const dx = e.tc + e.ox - e.x, dy = e.tr + e.oy - e.y;
      const d = Math.hypot(dx, dy);
      if (atGoal && d <= CONFIG.cornerCut) {
        e.reachedEnd = true;
        state.lives = Math.max(0, state.lives - e.lifeCost);
        break;
      }
      if (d <= CONFIG.cornerCut && !atGoal) {
        const next = nextStep(map, map.field, map.blocked, e.tc, e.tr);
        if (next) { e.tc = next.c; e.tr = next.r; continue; }
      }
      const move = Math.min(budget, d);
      if (d > 0) {
        e.x += (dx / d) * move;
        e.y += (dy / d) * move;
        turnTowards(e, Math.atan2(dy, dx), dt);
      }
      budget -= move;
      if (move < 1e-9) break; // nowhere to go (shouldn't happen)
    }
    updateLeft(state, e);
  }
}

// Rotate the facing angle smoothly (shortest way round) instead of snapping.
function turnTowards(e, target, dt) {
  let diff = target - e.angle;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // wrap into -π..π
  const maxTurn = CONFIG.turnSpeed * dt;
  e.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
}

// All damage goes through here, so element multipliers apply everywhere.
// ignoreResist (Barbed Thorns): resistances below 1 count as 1.
function damageEnemy(state, e, amount, element, ignoreResist = false) {
  if (e.dead) return;
  const def = CONFIG.enemies[e.type];
  let mult = def.mult[element];
  if (ignoreResist) mult = Math.max(1, mult);
  if (e.brittleTimer > 0) mult *= 1 + e.brittle; // Brittle: frozen bugs crack
  e.hp -= amount * mult;
  if (element === 'fire' && def.fireStopsRegen) e.regenBlock = def.fireStopsRegen;
  if (e.hp <= 0) {
    e.dead = true;
    const reward = Math.round(def.reward * CONFIG.rewardMultiplier);
    state.gold += reward;
    state.kills++;
    state.events.push({ kind: 'kill', type: e.type, id: e.id, x: e.x, y: e.y, angle: e.angle, reward });
    // Brood beetle: release its passengers around where it fell; they carry
    // on towards the same tile it was heading for.
    if (def.onDeath) {
      for (let i = 0; i < def.onDeath.count; i++) {
        const jx = (state.rng() - 0.5) * 0.5, jy = (state.rng() - 0.5) * 0.5;
        spawnEnemy(state, def.onDeath.type, { x: e.x + jx, y: e.y + jy, c: e.tc, r: e.tr });
      }
    }
  }
}

// ---------- Towers ----------

function updateTowers(state, dt) {
  for (const t of state.towers) {
    if (!CONFIG.towers[t.type].attack) continue; // walls don't attack
    const s = towerStats(t);
    if (s.aura) updateAura(state, t, s);
    if (s.caltrops) updateCaltrops(state, t, s, dt);
    if (s.attack === 'beam') updateBeam(state, t, s, dt);
    else updateShooter(state, t, s, dt);
  }
}

function inRange(t, e, range) {
  const dx = e.x - t.col, dy = e.y - t.row;
  return !e.dead && dx * dx + dy * dy <= range * range; // compare squared: no sqrt
}

// How each priority compares two bugs: true if `a` is a better pick than `b`.
// Ties on HP go to the bug further along the path.
const BETTER = {
  first: (a, b) => a.left < b.left,  // closest to the castle
  last: (a, b) => a.left > b.left,
  strong: (a, b) => a.hp > b.hp || (a.hp === b.hp && a.left < b.left),
  weak: (a, b) => a.hp < b.hp || (a.hp === b.hp && a.left < b.left),
};

// The best bug in range according to the tower's priority (or null),
// skipping bugs in `exclude`. Re-evaluated every time, so Strong/Weak
// follow HP as it changes.
function findTarget(state, t, range, exclude = []) {
  const better = BETTER[t.priority ?? 'first'];
  let best = null;
  for (const e of state.enemies) {
    if (inRange(t, e, range) && !exclude.includes(e) && (!best || better(e, best))) best = e;
  }
  return best;
}

// What a hit from this tower does when it lands. Projectiles keep a copy,
// so an upgrade bought mid-flight doesn't change shards already flying.
function hitInfo(s) {
  return {
    damage: s.damage, element: s.element, ignoreResist: s.ignoreResist ?? false,
    slow: s.slow ?? 0, slowDuration: s.slowDuration ?? 0, // ?? = "use 0 if undefined"
    brittle: s.brittle ?? 0, burstRadius: s.burstRadius ?? 0,
  };
}

// Thornbush and Frostbloom: shoot every 1/fireRate seconds.
// 'hitscan' hits instantly (Thornbush); 'projectile' launches a shard that
// travels to the target (Frostbloom). Twin Thorns adds extra targets.
function updateShooter(state, t, s, dt) {
  t.cooldown = Math.max(0, t.cooldown - dt);
  if (t.cooldown > 0) return;
  const target = findTarget(state, t, s.range);
  if (!target) {
    // Stay ready: fire the moment a bug walks in. Frostbloom charges up
    // meanwhile (t.charge in seconds, capped at chargeTime).
    if (s.chargeTime) t.charge = Math.min(s.chargeTime, (t.charge ?? 0) + dt);
    return;
  }
  const targets = [target];
  for (let i = 0; i < (s.extraTargets ?? 0); i++) {
    const extra = findTarget(state, t, s.range, targets);
    if (extra) targets.push(extra);
  }
  t.cooldown = 1 / s.fireRate;
  state.events.push({ kind: 'shot', tower: t.type });
  const hit = hitInfo(s);
  if (s.chargeTime) { // charged shot: more damage, then the charge is spent
    const power = (t.charge ?? 0) / s.chargeTime; // 0..1
    hit.damage *= 1 + s.chargeBonus * power;
    hit.charged = power >= 1; // for a bigger-looking shard
    t.charge = 0;
  }
  for (const e of targets) {
    if (s.attack === 'hitscan') {
      // The renderer draws a quick streak from the tower to the bug.
      state.events.push({ kind: 'streak', tower: t.type, x1: t.col, y1: t.row, x2: e.x, y2: e.y });
      applyHit(state, e, hit);
    } else {
      state.projectiles.push({ id: state.nextId++, kind: t.type, x: t.col, y: t.row,
        targetId: e.id, speed: s.projectileSpeed, hit });
    }
  }
}

// A slow only replaces a weaker one; the longer remaining time is kept.
function applySlow(e, amount, duration) {
  if (e.slowTimer <= 0 || amount >= e.slowAmount) e.slowAmount = amount;
  e.slowTimer = Math.max(e.slowTimer, duration);
}

// One hit landing on a bug: damage, plus a slow if the attack has one.
// Brittle marks the bug for extra damage while the slow lasts; Frost Burst
// also slows the bugs around it.
function applyHit(state, target, hit) {
  target.lastHit = state.time; // for the renderer's hit flash
  damageEnemy(state, target, hit.damage, hit.element, hit.ignoreResist);
  if (hit.slow <= 0) return;
  applySlow(target, hit.slow, hit.slowDuration);
  if (hit.brittle > 0) { target.brittle = hit.brittle; target.brittleTimer = hit.slowDuration; }
  if (hit.burstRadius > 0) {
    state.events.push({ kind: 'frostBurst', x: target.x, y: target.y, radius: hit.burstRadius });
    for (const e of state.enemies) {
      if (e !== target && !e.dead && Math.hypot(e.x - target.x, e.y - target.y) <= hit.burstRadius) {
        applySlow(e, hit.slow, hit.slowDuration);
        if (hit.brittle > 0) { e.brittle = hit.brittle; e.brittleTimer = hit.slowDuration; }
      }
    }
  }
}

// Chill Aura: every bug in range is slowed a little, refreshed every tick.
function updateAura(state, t, s) {
  for (const e of state.enemies) {
    if (inRange(t, e, s.range)) applySlow(e, s.aura, 0.25);
  }
}

// Sunflower: burn the best bug by priority; damage ramps up the longer it
// stays on the same one. Switching targets starts it cold again.
function updateBeam(state, t, s, dt) {
  const target = findTarget(state, t, s.range);
  const newId = target ? target.id : null;
  if (newId !== t.targetId) {
    t.targetId = newId;
    t.beamTime = 0; // new target: start cold again
    if (target) state.events.push({ kind: 'beamStart', tower: t.type });
  }
  if (!target) {
    t.flareCharge = 0; // nothing in range: Solar Flare loses its charge
    return;
  }
  t.beamTime += dt;
  const heat = Math.min(1, t.beamTime / s.rampTime); // 0..1
  const dps = s.dpsStart + (s.dpsMax - s.dpsStart) * heat;
  damageEnemy(state, target, dps * dt, s.element);
  if (s.embers) { // Embers: the bug keeps burning after the beam leaves
    target.burnTimer = s.embers.time;
    target.burnDps = s.embers.dps;
  }
  if (s.flare) {
    // Solar Flare: every `every` seconds of non-stop beaming, blast every bug
    // in range. Switching targets keeps the charge; an empty range resets it.
    t.flareCharge += dt;
    if (t.flareCharge >= s.flare.every) {
      t.flareCharge = 0;
      state.events.push({ kind: 'flare', x: t.col, y: t.row, radius: s.range });
      for (const e of [...state.enemies]) {
        if (inRange(t, e, s.range)) damageEnemy(state, e, s.flare.damage, s.element);
      }
    }
  }
}

// Projectiles home in on their target. If it dies first, they fizzle out.
function moveProjectiles(state, dt) {
  for (const p of state.projectiles) {
    const target = state.enemies.find((e) => e.id === p.targetId && !e.dead);
    if (!target) { p.done = true; continue; }
    const dx = target.x - p.x, dy = target.y - p.y;
    const distance = Math.hypot(dx, dy);
    const move = p.speed * dt;
    if (distance <= move) {
      applyHit(state, target, p.hit);
      p.done = true;
    } else {
      p.x += (dx / distance) * move;
      p.y += (dy / distance) * move;
      p.angle = Math.atan2(dy, dx); // for drawing the shard pointing forward
    }
  }
  state.projectiles = state.projectiles.filter((p) => !p.done);
}

// ---------- Caltrops (Thornbush path C) ----------

// During a wave, every few seconds the tower drops a thorn patch on a free
// dirt tile in its range that bugs can walk on. Oldest patch goes first
// when it has too many.
function updateCaltrops(state, t, s, dt) {
  if (state.phase !== 'wave') return;
  t.patchTimer -= dt;
  if (t.patchTimer > 0) return;
  t.patchTimer = s.caltrops.every;
  const { map } = state;
  const free = [];
  for (const k of map.dirt) {
    const [c, r] = k.split(',').map(Number);
    const near = Math.hypot(c - t.col, r - t.row) <= s.range;
    const walkable = map.field[r * map.cols + c] !== Infinity && !map.blocked.has(k);
    const taken = state.patches.some((p) => p.c === c && p.r === r);
    if (near && walkable && !taken) free.push({ c, r });
  }
  if (free.length === 0) return;
  const spot = free[Math.floor(state.rng() * free.length)];
  state.patches.push({ ...spot, time: s.caltrops.life, dps: s.caltrops.dps, owner: t.id });
  const mine = state.patches.filter((p) => p.owner === t.id);
  if (mine.length > s.caltrops.max) state.patches.splice(state.patches.indexOf(mine[0]), 1);
}

// Patches hurt every bug standing on their tile and stop regeneration.
function updatePatches(state, dt) {
  for (const p of state.patches) {
    p.time -= dt;
    for (const e of [...state.enemies]) {
      if (!e.dead && Math.round(e.x) === p.c && Math.round(e.y) === p.r) {
        damageEnemy(state, e, p.dps * dt, 'physical');
        e.regenBlock = Math.max(e.regenBlock, 0.5);
      }
    }
  }
  state.patches = state.patches.filter((p) => p.time > 0);
}
