// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startGold: 100,
  startLives: 10,
  sellRefund: 0.7, // selling a tower gives back 70% of its cost

  // Bug stats. speed is in tiles per second; the ant is the "normal" speed.
  // reward = gold for a kill.
  enemies: {
    ant: { hp: 10, speed: 1.5, reward: 5 },
  },

  // Damage multiplier per bug type and element. Never 0: no immunities.
  // Cockroach and silverfish will add their strengths and weaknesses here.
  damageMultipliers: {
    ant: { physical: 1, frost: 1, fire: 1 },
  },

  // Towers. range is in tiles from the tower's center.
  towers: {
    // Fast, weak hits. Great against many weak bugs.
    thornbush: {
      name: 'Thornbush', element: 'physical', cost: 40, range: 2.5,
      attack: 'projectile', damage: 2, fireRate: 2.5, projectileSpeed: 9,
      blurb: 'Fast, light thorns',
    },
    // Slow, modest hits that chill bugs. Lowest damage: the slow is its power.
    frostbloom: {
      name: 'Frostbloom', element: 'frost', cost: 50, range: 2.5,
      attack: 'projectile', damage: 3, fireRate: 0.8, projectileSpeed: 6,
      slow: 0.4, slowDuration: 1.5, // 40% slower for 1.5 s
      blurb: 'Slows bugs',
    },
    // Continuous fire beam on one bug, heating up the longer it holds on.
    // Short range; weak against swarms, deadly against tough single bugs.
    sunflower: {
      name: 'Sunflower', element: 'fire', cost: 60, range: 2.0,
      attack: 'beam', dpsStart: 2, dpsMax: 8, rampTime: 3, // 2 -> 8 dmg/s over 3 s
      blurb: 'Sun beam, heats up',
    },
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
