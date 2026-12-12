// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startGold: 100,
  startLives: 10,

  // Bug movement speed in tiles per second. Ant = the "normal" speed.
  enemies: {
    ant: { speed: 1.5 },
  },

  map: {
    cols: 20,
    rows: 12,
    // The path as corner points in tile coordinates [col, row].
    // Bugs walk from the first point to the last, in straight segments.
    // It starts and ends just outside the grid so bugs walk in and out.
    // Length: 58 tiles, so about 39 s for an ant.
    waypoints: [
      [-1, 1], [3, 1], [3, 9], [6, 9], [6, 4], [9, 4], [9, 10],
      [13, 10], [13, 1], [17, 1], [17, 10], [20, 10],
    ],
  },
};
