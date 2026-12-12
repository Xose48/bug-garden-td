// The simulation: advances the game state by one fixed slice of time.
// No drawing, no browser APIs — this runs in Node too.

import { CONFIG } from './config.js';
import { pointAtDistance } from './path.js';

export function step(state, dt) {
  state.time += dt;
  spawnTestAnts(state, dt);
  moveEnemies(state, dt);
}

// TEMPORARY: a steady trickle of ants until waves exist.
function spawnTestAnts(state, dt) {
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnEnemy(state, 'ant');
    state.spawnTimer += CONFIG.testSpawnInterval;
  }
}

export function spawnEnemy(state, type) {
  const def = CONFIG.enemies[type];
  const start = pointAtDistance(state.map.waypoints, 0);
  state.enemies.push({
    id: state.nextId++,
    type,
    hp: def.hp,
    speed: def.speed,
    dist: 0,          // tiles walked along the path: the bug's "progress"
    x: start.x,       // position in tile coordinates, for towers and drawing
    y: start.y,
  });
}

// Walk every bug forward. A bug that reaches the castle costs one life.
function moveEnemies(state, dt) {
  for (const e of state.enemies) {
    e.dist += e.speed * dt;
    const p = pointAtDistance(state.map.waypoints, e.dist);
    e.x = p.x;
    e.y = p.y;
    if (e.dist >= state.map.length) {
      e.reachedEnd = true;
      state.lives = Math.max(0, state.lives - 1); // no game over yet (step 4)
    }
  }
  // filter() returns a new array with only the bugs still walking.
  state.enemies = state.enemies.filter((e) => !e.reachedEnd);
}
