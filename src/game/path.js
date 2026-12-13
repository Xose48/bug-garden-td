// The map's walkable ground and the bugs' route through it.
//
// The map is a grid of tiles: dirt (walkable) or grass. Bugs don't follow a
// fixed line: they always take the SHORTEST route to the castle across the
// dirt, around anything planted on it. That route comes from a "flow field":
// for every dirt tile we compute how far it is from the castle; a bug just
// keeps stepping to the neighbouring tile that is closest to the castle.
//
// The distances are computed with Dijkstra's algorithm, starting from the
// castle and spreading outwards (like BFS, but diagonal steps cost √2).

const SQRT2 = Math.SQRT2;
// The 8 neighbours of a tile: [dx, dy]. First 4 straight, then 4 diagonal.
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export const key = (c, r) => `${c},${r}`; // tiles in Sets are stored as "c,r" strings

// Turns the ASCII map from config into data.
// '#' dirt, 'S' spawner (dirt), 'G' goal = castle gate (dirt),
// 'o' rock (part of the path's shape: not walkable, can't plant on it),
// anything else grass.
export function parseMap(lines) {
  const rows = lines.length, cols = lines[0].length;
  const dirt = new Set(), rocks = new Set();
  let spawn = null, goal = null;
  lines.forEach((line, r) => {
    [...line].forEach((ch, c) => { // [...str] splits a string into characters
      if (ch === '#' || ch === 'S' || ch === 'G') dirt.add(key(c, r));
      if (ch === 'o') rocks.add(key(c, r));
      if (ch === 'S') spawn = { c, r };
      if (ch === 'G') goal = { c, r };
    });
  });
  return { cols, rows, dirt, rocks, spawn, goal };
}

// Distance (in tiles) from every walkable tile to the goal.
// `blocked` = Set of "c,r" keys that bugs can't walk on (towers, walls).
// Returns a Float64Array indexed by r * cols + c; Infinity = no route.
export function computeField(map, blocked) {
  const { cols, rows, dirt, goal } = map;
  const dist = new Float64Array(cols * rows).fill(Infinity);
  const walkable = (c, r) => dirt.has(key(c, r)) && !blocked.has(key(c, r));
  // Dijkstra with a plain array as the "open list". The grid is small
  // (180 tiles), so picking the smallest each time is fast enough.
  const open = [[goal.c, goal.r]];
  dist[goal.r * cols + goal.c] = 0;
  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      const [c, r] = open[i], [bc, br] = open[best];
      if (dist[r * cols + c] < dist[br * cols + bc]) best = i;
    }
    const [c, r] = open.splice(best, 1)[0]; // remove and take the closest tile
    const d = dist[r * cols + c];
    for (const [dx, dy] of DIRS) {
      const nc = c + dx, nr = r + dy;
      if (!walkable(nc, nr) || !canStep(walkable, c, r, dx, dy)) continue;
      const nd = d + (dx !== 0 && dy !== 0 ? SQRT2 : 1);
      if (nd < dist[nr * cols + nc]) {
        dist[nr * cols + nc] = nd;
        open.push([nc, nr]);
      }
    }
  }
  return dist;
}

// A diagonal step is only allowed if both straight tiles beside it are
// walkable: bugs can't squeeze between two plants touching at a corner.
function canStep(walkable, c, r, dx, dy) {
  if (dx === 0 || dy === 0) return true;
  return walkable(c + dx, r) && walkable(c, r + dy);
}

// The neighbouring tile a bug at (c, r) should step to next, or null.
// Works even if (c, r) itself just got blocked: it only looks at neighbours.
export function nextStep(map, field, blocked, c, r) {
  const { cols, dirt } = map;
  const walkable = (x, y) => dirt.has(key(x, y)) && !blocked.has(key(x, y));
  let best = null, bestDist = walkable(c, r) ? field[r * map.cols + c] : Infinity;
  for (const [dx, dy] of DIRS) {
    const nc = c + dx, nr = r + dy;
    if (!walkable(nc, nr) || !canStep(walkable, c, r, dx, dy)) continue;
    const nd = field[nr * cols + nc];
    if (nd < bestDist) { bestDist = nd; best = { c: nc, r: nr }; }
  }
  return best;
}

// The tiles of the current shortest route from the spawner (for drawing it).
export function routeFrom(map, field, blocked, start) {
  const route = [start];
  let cur = start;
  for (let i = 0; i < map.cols * map.rows; i++) { // safety limit
    const next = nextStep(map, field, blocked, cur.c, cur.r);
    if (!next) break;
    route.push(next);
    cur = next;
  }
  return route;
}
