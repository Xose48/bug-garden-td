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
  moveEnemies(state, dt);
  updateTowers(state, dt);
  moveProjectiles(state, dt);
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
  };
  state.towers.push(tower);
  if (state.map.dirt.has(key(col, row))) updateBlocked(state);
  return tower;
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
  return Math.floor(CONFIG.towers[tower.type].cost * CONFIG.sellRefund);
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
    slowTimer: 0,     // seconds of slow left
    slowAmount: 0,    // 0.4 = 40% slower
    regenBlock: 0,    // seconds until regeneration resumes (caterpillar)
  };
  updateLeft(state, enemy);
  state.enemies.push(enemy);
}

// Tiles left to walk: route distance from the target tile, plus the way to it.
function updateLeft(state, e) {
  const { field, cols } = state.map;
  e.left = field[e.tr * cols + e.tc] + Math.hypot(e.tc - e.x, e.tr - e.y);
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
        state.lives = Math.max(0, state.lives - 1);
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
function damageEnemy(state, e, amount, element) {
  if (e.dead) return;
  const def = CONFIG.enemies[e.type];
  e.hp -= amount * def.mult[element];
  if (element === 'fire' && def.fireStopsRegen) e.regenBlock = def.fireStopsRegen;
  if (e.hp <= 0) {
    e.dead = true;
    state.gold += def.reward;
    state.kills++;
    state.events.push({ kind: 'kill', type: e.type, id: e.id, x: e.x, y: e.y, angle: e.angle, reward: def.reward });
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
    const def = CONFIG.towers[t.type];
    if (def.attack === 'beam') updateBeam(state, t, def, dt);
    else if (def.attack) updateShooter(state, t, def, dt); // walls don't attack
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

// The best bug in range according to the tower's priority (or null).
// Re-evaluated every time, so Strong/Weak follow HP as it changes.
function findTarget(state, t, range) {
  const better = BETTER[t.priority ?? 'first'];
  let best = null;
  for (const e of state.enemies) {
    if (inRange(t, e, range) && (!best || better(e, best))) best = e;
  }
  return best;
}

// Thornbush and Frostbloom: shoot every 1/fireRate seconds.
// 'hitscan' hits instantly (Thornbush); 'projectile' launches a shard that
// travels to the target (Frostbloom).
function updateShooter(state, t, def, dt) {
  t.cooldown = Math.max(0, t.cooldown - dt);
  if (t.cooldown > 0) return;
  const target = findTarget(state, t, def.range);
  if (!target) return; // stay ready: fire the moment a bug walks in
  t.cooldown = 1 / def.fireRate;
  state.events.push({ kind: 'shot', tower: t.type });
  if (def.attack === 'hitscan') {
    // The renderer draws a quick streak from the tower to the bug.
    state.events.push({ kind: 'streak', tower: t.type, x1: t.col, y1: t.row, x2: target.x, y2: target.y });
    applyHit(state, target, def.damage, def.element, def.slow ?? 0, def.slowDuration ?? 0);
    return;
  }
  state.projectiles.push({
    id: state.nextId++,
    kind: t.type,
    x: t.col,
    y: t.row,
    targetId: target.id,
    speed: def.projectileSpeed,
    damage: def.damage,
    element: def.element,
    slow: def.slow ?? 0,              // ?? = "use 0 if undefined"
    slowDuration: def.slowDuration ?? 0,
  });
}

// One hit landing on a bug: damage, plus a slow if the attack has one.
function applyHit(state, target, damage, element, slow, slowDuration) {
  target.lastHit = state.time; // for the renderer's hit flash
  damageEnemy(state, target, damage, element);
  if (slow > 0) {
    target.slowAmount = slow;
    target.slowTimer = slowDuration; // refresh, doesn't stack
  }
}

// Sunflower: burn the best bug by priority; damage ramps up the longer it
// stays on the same one. Switching targets starts it cold again.
function updateBeam(state, t, def, dt) {
  const target = findTarget(state, t, def.range);
  const newId = target ? target.id : null;
  if (newId !== t.targetId) {
    t.targetId = newId;
    t.beamTime = 0; // new target: start cold again
    if (target) state.events.push({ kind: 'beamStart', tower: t.type });
  }
  if (!target) return;
  t.beamTime += dt;
  const heat = Math.min(1, t.beamTime / def.rampTime); // 0..1
  const dps = def.dpsStart + (def.dpsMax - def.dpsStart) * heat;
  damageEnemy(state, target, dps * dt, def.element);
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
      applyHit(state, target, p.damage, p.element, p.slow, p.slowDuration);
      p.done = true;
    } else {
      p.x += (dx / distance) * move;
      p.y += (dy / distance) * move;
      p.angle = Math.atan2(dy, dx); // for drawing the thorn pointing forward
    }
  }
  state.projectiles = state.projectiles.filter((p) => !p.done);
}
