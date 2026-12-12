// The simulation: advances the game state by one fixed slice of time,
// plus "commands" (place/sell tower) that the UI or a test script can call.
// No drawing, no browser APIs — this runs in Node too.

import { CONFIG } from './config.js';
import { pointAtDistance } from './path.js';

export function step(state, dt) {
  state.time += dt;
  spawnTestParade(state, dt);
  moveEnemies(state, dt);
  updateTowers(state, dt);
  moveProjectiles(state, dt);
  // Remove bugs that died or reached the castle this tick.
  state.enemies = state.enemies.filter((e) => !e.dead && !e.reachedEnd);
}

// ---------- Commands ----------

export function towerAt(state, col, row) {
  // find() returns the first match or undefined (JS's "null-ish" for missing).
  return state.towers.find((t) => t.col === col && t.row === row);
}

export function canPlace(state, col, row) {
  const { cols, rows, pathTiles } = state.map;
  const inside = col >= 0 && row >= 0 && col < cols && row < rows;
  return inside && !pathTiles.has(`${col},${row}`) && !towerAt(state, col, row);
}

// Returns the new tower, or null if the spot is taken or gold is short.
export function placeTower(state, type, col, row) {
  const def = CONFIG.towers[type];
  if (!def || !canPlace(state, col, row) || state.gold < def.cost) return null;
  state.gold -= def.cost;
  const tower = { id: state.nextId++, type, col, row, cooldown: 0, targetId: null, beamTime: 0 };
  state.towers.push(tower);
  return tower;
}

export function sellValue(tower) {
  return Math.floor(CONFIG.towers[tower.type].cost * CONFIG.sellRefund);
}

export function sellTower(state, towerId) {
  const tower = state.towers.find((t) => t.id === towerId);
  if (!tower) return false;
  state.gold += sellValue(tower);
  state.towers = state.towers.filter((t) => t !== tower);
  return true;
}

// ---------- Bugs ----------

// TEMPORARY: a looping parade of every bug type until waves exist.
function spawnTestParade(state, dt) {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;
  const { groups, groupInterval } = CONFIG.testParade;
  const [type, count] = groups[state.paradeIndex % groups.length];
  // Members start at negative distances: they wait inside the spawner
  // and walk out one after another, 0.6 tiles apart.
  for (let i = 0; i < count; i++) spawnEnemy(state, type, -i * 0.6);
  state.paradeIndex++;
  state.spawnTimer += groupInterval;
}

export function spawnEnemy(state, type, dist = 0) { // "= 0": default parameter
  const def = CONFIG.enemies[type];
  const start = pointAtDistance(state.map.waypoints, dist);
  state.enemies.push({
    id: state.nextId++,
    type,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    dist,             // tiles walked along the path: the bug's "progress"
    x: start.x,       // position in tile coordinates, for towers and drawing
    y: start.y,
    slowTimer: 0,     // seconds of slow left
    slowAmount: 0,    // 0.4 = 40% slower
    regenBlock: 0,    // seconds until regeneration resumes (caterpillar)
  });
}

// Walk every bug forward. A bug that reaches the castle costs one life.
function moveEnemies(state, dt) {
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
    e.dist += speed * dt;
    const p = pointAtDistance(state.map.waypoints, e.dist);
    e.x = p.x;
    e.y = p.y;
    if (e.dist >= state.map.length) {
      e.reachedEnd = true;
      state.lives = Math.max(0, state.lives - 1); // no game over yet (step 4)
    }
  }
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
    // Brood beetle: release its passengers just behind where it fell.
    if (def.onDeath) {
      for (let i = 0; i < def.onDeath.count; i++) {
        spawnEnemy(state, def.onDeath.type, e.dist - i * 0.35);
      }
    }
  }
}

// ---------- Towers ----------

function updateTowers(state, dt) {
  for (const t of state.towers) {
    const def = CONFIG.towers[t.type];
    if (def.attack === 'beam') updateBeam(state, t, def, dt);
    else updateShooter(state, t, def, dt);
  }
}

function inRange(t, e, range) {
  const dx = e.x - t.col, dy = e.y - t.row;
  return !e.dead && dx * dx + dy * dy <= range * range; // compare squared: no sqrt
}

// Target the bug in range that is furthest along: the most dangerous one.
function findTarget(state, t, range) {
  let best = null;
  for (const e of state.enemies) {
    if (inRange(t, e, range) && (!best || e.dist > best.dist)) best = e;
  }
  return best;
}

// Thornbush and Frostbloom: fire a projectile every 1/fireRate seconds.
function updateShooter(state, t, def, dt) {
  t.cooldown = Math.max(0, t.cooldown - dt);
  if (t.cooldown > 0) return;
  const target = findTarget(state, t, def.range);
  if (!target) return; // stay ready: fire the moment a bug walks in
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
  t.cooldown = 1 / def.fireRate;
}

// Sunflower: keep burning the same bug; damage ramps up the longer it holds.
function updateBeam(state, t, def, dt) {
  let target = state.enemies.find((e) => e.id === t.targetId);
  if (!target || !inRange(t, target, def.range)) {
    target = findTarget(state, t, def.range);
    t.targetId = target ? target.id : null;
    t.beamTime = 0; // new target: start cold again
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
      damageEnemy(state, target, p.damage, p.element);
      if (p.slow > 0) {
        target.slowAmount = p.slow;
        target.slowTimer = p.slowDuration; // refresh, doesn't stack
      }
      p.done = true;
    } else {
      p.x += (dx / distance) * move;
      p.y += (dy / distance) * move;
      p.angle = Math.atan2(dy, dx); // for drawing the thorn pointing forward
    }
  }
  state.projectiles = state.projectiles.filter((p) => !p.done);
}
