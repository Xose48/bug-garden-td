// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startGold: 100,
  startLives: 10,

  map: {
    cols: 16,
    rows: 10,
    // The path as corner points in tile coordinates [col, row].
    // Bugs walk from the first point to the last, in straight segments.
    // It starts and ends just outside the grid so bugs walk in and out.
    waypoints: [
      [-1, 2], [2, 2], [2, 7], [6, 7], [6, 2], [10, 2],
      [10, 7], [13, 7], [13, 4], [16, 4],
    ],
  },
};
