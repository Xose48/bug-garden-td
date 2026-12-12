// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startGold: 100,
  startLives: 10,
  sellRefund: 0.7, // selling a tower gives back 70% of its cost

  // Bug stats. speed is in tiles per second; the ant (1.5) is "normal" speed.
  // reward = gold for a kill. mult = damage taken per element:
  // above 1 = weak to it, below 1 = resists it. Never 0: no immunities.
  enemies: {
    ant: {
      name: 'Worker Ant', hp: 10, speed: 1.5, reward: 5,
      mult: { physical: 1, frost: 1, fire: 1 },
    },
    termite: { // comes in swarms: weaker than an ant alone, never alone
      name: 'Termite', hp: 4, speed: 1.65, reward: 1,
      mult: { physical: 1, frost: 1, fire: 1 },
    },
    silverfish: { // fast and fragile
      name: 'Silverfish', hp: 9, speed: 3.0, reward: 5,
      mult: { physical: 1, frost: 1, fire: 1.5 },
    },
    fireAnt: { // laughs at sunbeams
      name: 'Fire Ant', hp: 18, speed: 1.65, reward: 7,
      mult: { physical: 1, frost: 1.5, fire: 0.5 },
    },
    cockroach: { // armored tank
      name: 'Cockroach', hp: 45, speed: 1.05, reward: 15,
      mult: { physical: 0.5, frost: 1, fire: 1.25 },
    },
    caterpillar: { // regenerates; fire stops it
      name: 'Caterpillar', hp: 30, speed: 1.2, reward: 10,
      mult: { physical: 1, frost: 1, fire: 1 },
      regen: 3,            // HP per second
      fireStopsRegen: 3,   // seconds without regen after a fire hit
    },
    snail: { // slow, huge HP, slime halves slows
      name: 'Snail', hp: 90, speed: 0.6, reward: 20,
      mult: { physical: 1.25, frost: 1, fire: 0.6 },
      slowResist: 0.5,     // slow effects are 50% weaker
    },
    broodBeetle: { // mini-boss, releases ants on death
      name: 'Brood Beetle', hp: 60, speed: 0.9, reward: 25,
      mult: { physical: 0.75, frost: 1, fire: 1 },
      onDeath: { type: 'ant', count: 4 },
    },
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

  // TEMPORARY until waves exist: a parade of every bug type, one group every
  // `groupInterval` seconds, looping. [type, how many].
  testParade: {
    groupInterval: 6,
    groups: [
      ['ant', 3], ['termite', 8], ['silverfish', 3], ['fireAnt', 2],
      ['cockroach', 1], ['caterpillar', 1], ['snail', 1], ['broodBeetle', 1],
    ],
  },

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
