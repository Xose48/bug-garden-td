// Path helpers: turn the waypoint list into things the game needs.

// Returns a Set of "col,row" strings for every grid tile the path covers.
// JS Sets compare objects by reference, so we key tiles as strings instead.
export function pathTiles(waypoints) {
  const tiles = new Set();
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [c1, r1] = waypoints[i];          // array destructuring
    const [c2, r2] = waypoints[i + 1];
    const dc = Math.sign(c2 - c1);          // -1, 0 or 1
    const dr = Math.sign(r2 - r1);
    let c = c1, r = r1;
    while (true) {
      tiles.add(`${c},${r}`);               // template string, like f"{c},{r}"
      if (c === c2 && r === r2) break;
      c += dc;
      r += dr;
    }
  }
  return tiles;
}

// The point reached after walking `dist` tiles along the path.
// Returns an object literal { x, y } (like an anonymous class instance).
export function pointAtDistance(waypoints, dist) {
  let left = Math.max(0, dist);
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [c1, r1] = waypoints[i];
    const [c2, r2] = waypoints[i + 1];
    const segLen = Math.abs(c2 - c1) + Math.abs(r2 - r1);
    if (left <= segLen) {
      const t = left / segLen; // 0..1 along this segment
      return { x: c1 + (c2 - c1) * t, y: r1 + (r2 - r1) * t };
    }
    left -= segLen;
  }
  const [cx, cy] = waypoints[waypoints.length - 1]; // past the end: clamp
  return { x: cx, y: cy };
}

// Total path length in tiles (segments are horizontal or vertical).
export function pathLength(waypoints) {
  let total = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [c1, r1] = waypoints[i];
    const [c2, r2] = waypoints[i + 1];
    total += Math.abs(c2 - c1) + Math.abs(r2 - r1);
  }
  return total;
}
