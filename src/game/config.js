// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startGold: 100,
  startLives: 10,

  // Bug stats. speed is in tiles per second; the ant is the "normal" speed.
  enemies: {
    ant: { hp: 10, speed: 1.5 },
  },

  // TEMPORARY until waves exist (build step 4): one ant every N seconds.
  testSpawnInterval: 5,

  map: {
    cols: 20,
    rows: 12,
    // The path as corner points in tile coordinates [col, row].
    // Bugs walk from the first point (spawner) to the last (your castle).
    // Length: 56 tiles, so about 37 s for an ant.
    waypoints: [
      [0, 1], [3, 1], [3, 9], [6, 9], [6, 4], [9, 4], [9, 10],
      [13, 10], [13, 1], [17, 1], [17, 10], [19, 10],
    ],
  },
};
