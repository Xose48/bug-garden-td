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
