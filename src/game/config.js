// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startGold: 100,
  startLives: 30,
  // Every bug's HP is multiplied by this. Turned up to make the game very
  // hard on purpose while the towers get developed.
  hpMultiplier: 2,
  sellRefund: 0.7, // selling a tower gives back 70% of its cost

  // Targeting priorities a tower can use. First = furthest along the path,
  // Last = least far, Strong = most HP right now, Weak = least HP right now.
  priorities: ['first', 'last', 'strong', 'weak'],

  // Bug stats. speed is in tiles per second; the ant (1.5) is "normal" speed.
  // reward = gold for a kill. mult = damage taken per element:
  // above 1 = weak to it, below 1 = resists it. Never 0: no immunities.
  enemies: {
    ant: {
      name: 'Worker Ant', hp: 10, speed: 1.5, reward: 3,
      mult: { physical: 1, frost: 1, fire: 1 },
    },
    termite: { // comes in swarms: weaker than an ant alone, never alone
      name: 'Termite', hp: 4, speed: 1.65, reward: 1,
      swarm: true,         // spreads across the path width instead of a single file
      mult: { physical: 1, frost: 1, fire: 1 },
    },
    silverfish: { // fast and fragile
      name: 'Silverfish', hp: 9, speed: 3.0, reward: 3,
      mult: { physical: 1, frost: 1, fire: 1.5 },
    },
    fireAnt: { // laughs at sunbeams
      name: 'Fire Ant', hp: 18, speed: 1.65, reward: 4,
      mult: { physical: 1, frost: 1.5, fire: 0.5 },
    },
    cockroach: { // armored tank
      name: 'Cockroach', hp: 60, speed: 1.05, reward: 8,
      mult: { physical: 0.5, frost: 1, fire: 1.25 },
    },
    caterpillar: { // regenerates; fire stops it
      name: 'Caterpillar', hp: 35, speed: 1.2, reward: 6,
      mult: { physical: 1, frost: 1, fire: 1 },
      regen: 3,            // HP per second
      fireStopsRegen: 3,   // seconds without regen after a fire hit
    },
    snail: { // slow, huge HP, slime halves slows
      name: 'Snail', hp: 120, speed: 0.6, reward: 10,
      mult: { physical: 1.25, frost: 1, fire: 0.6 },
      slowResist: 0.5,     // slow effects are 50% weaker
    },
    broodBeetle: { // mini-boss, releases ants on death
      name: 'Brood Beetle', hp: 110, speed: 0.9, reward: 15,
      mult: { physical: 0.75, frost: 1, fire: 1 },
      onDeath: { type: 'ant', count: 4 },
    },
  },

  // Towers. range is in tiles from the tower's center.
  // Range proportions: Sunflower shortest, Thornbush medium, Frostbloom
  // longest (about 45 : 55 : 65).
  towers: {
    // Fast, weak hits. Great against many weak bugs.
    // Hitscan: the thorn hits instantly, it can never miss.
    thornbush: {
      name: 'Thornbush', element: 'physical', cost: 45, range: 2.5,
      attack: 'hitscan', damage: 2, fireRate: 2.5,
      blurb: 'Fast, light thorns',
    },
    // Slow, modest hits that chill bugs. Lowest damage: the slow is its power.
    // Its ice shard travels, and is lost if the target dies first, so each
    // hit punches a bit harder.
    frostbloom: {
      name: 'Frostbloom', element: 'frost', cost: 50, range: 3.0,
      attack: 'projectile', damage: 4, fireRate: 0.8, projectileSpeed: 6,
      slow: 0.4, slowDuration: 1.5, // 40% slower for 1.5 s
      blurb: 'Slows bugs',
    },
    // Continuous fire beam on one bug, heating up the longer it holds on.
    // Short range; weak against swarms, deadly against tough single bugs.
    sunflower: {
      name: 'Sunflower', element: 'fire', cost: 60, range: 1.8,
      // Range cut 2.0 -> 1.8 means ~11% less time on each bug: damage +11% to match.
      attack: 'beam', dpsStart: 3.3, dpsMax: 13.3, rampTime: 2.5, // 3.3 -> 13.3 dmg/s over 2.5 s
      blurb: 'Sun beam, heats up',
    },
  },

  // Calling the next wave while bugs are still walking pays this much gold.
  earlyCallBonus: 15,
  // When a wave is cleared, the next one starts by itself after this many
  // seconds (a breather to plant a tower). 0 = immediately.
  autoWaveDelay: 3,

  // Waves. Each group: `count` bugs of `type`, one every `gap` seconds,
  // starting `delay` seconds into the wave. bonus = gold for clearing it.
  // Pacing: ants first, silverfish mix in, then one new bug type at a time.
  waves: [
    { bonus: 20, groups: [{ type: 'ant', count: 8, gap: 1.4 }] },
    { bonus: 20, groups: [{ type: 'ant', count: 14, gap: 1.0 }] },
    { bonus: 25, groups: [
      { type: 'ant', count: 10, gap: 1.0 },
      { type: 'silverfish', count: 4, gap: 2.0, delay: 4 },
    ] },
    { bonus: 25, groups: [
      { type: 'ant', count: 8, gap: 1.0 },
      { type: 'termite', count: 16, gap: 0.12, delay: 10 },
    ] },
    { bonus: 30, groups: [
      { type: 'silverfish', count: 8, gap: 1.2 },
      { type: 'ant', count: 10, gap: 0.8, delay: 2 },
      { type: 'fireAnt', count: 3, gap: 2, delay: 8 },
    ] },
    { bonus: 30, groups: [
      { type: 'ant', count: 16, gap: 0.7 },
      { type: 'cockroach', count: 4, gap: 3, delay: 5 },
      { type: 'termite', count: 14, gap: 0.12, delay: 14 },
    ] },
    { bonus: 35, groups: [
      { type: 'fireAnt', count: 10, gap: 1.0 },
      { type: 'caterpillar', count: 3, gap: 4, delay: 4 },
      { type: 'silverfish', count: 12, gap: 0.7, delay: 10 },
    ] },
    { bonus: 35, groups: [
      { type: 'termite', count: 30, gap: 0.1 },
      { type: 'snail', count: 3, gap: 5, delay: 5 },
      { type: 'cockroach', count: 6, gap: 2, delay: 12 },
    ] },
    { bonus: 40, groups: [
      { type: 'cockroach', count: 8, gap: 2 },
      { type: 'caterpillar', count: 5, gap: 2.5, delay: 3 },
      { type: 'fireAnt', count: 12, gap: 0.7, delay: 8 },
      { type: 'silverfish', count: 14, gap: 0.5, delay: 14 },
    ] },
    { bonus: 0, groups: [ // finale: the brood mothers arrive
      { type: 'ant', count: 20, gap: 0.5 },
      { type: 'broodBeetle', count: 3, gap: 6, delay: 6 },
      { type: 'snail', count: 3, gap: 5, delay: 10 },
      { type: 'cockroach', count: 8, gap: 1.8, delay: 16 },
      { type: 'termite', count: 30, gap: 0.1, delay: 22 },
    ] },
  ],

  map: {
    cols: 18,
    rows: 10,
    // The path as corner points in tile coordinates [col, row].
    // Bugs walk from the first point (spawner) to the last (your castle).
    // Length: 54 tiles, so about 36 s for an ant.
    waypoints: [
      [0, 0], [2, 0], [2, 8], [5, 8], [5, 3], [8, 3], [8, 9],
      [12, 9], [12, 0], [16, 0], [16, 9], [17, 9],
    ],
    // The castle stands on the last path tile and the grass above it:
    // no planting on these tiles.
    castleTiles: [
      [17, 7], [17, 8], [17, 9],
    ],
  },
};
