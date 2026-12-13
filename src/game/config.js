// All game balance numbers live here. Logic code reads from CONFIG,
// so tuning the game (by hand or by automated playtests) touches one file.

export const CONFIG = {
  // Simulation advances in fixed slices of this many seconds (60 per second).
  TICK: 1 / 60,

  startLives: 60,
  // Lives a bug costs when it reaches the castle: tiny ones (swarm termites,
  // ants released by a dead Brood Beetle) cost `small`, the rest `normal`.
  leakCost: { normal: 2, small: 1 },
  // Stars for a win, by lives left: 3 stars from `three`, 2 from `two`,
  // otherwise 1. A loss gives 0.
  stars: { three: 56, two: 30 },
  // Every bug's HP is multiplied by this. Turned up to make the game very
  // hard on purpose while the towers get developed.
  hpMultiplier: 2,
  // Every bug's kill gold is multiplied by this (tunes the economy as a whole).
  rewardMultiplier: 1,
  sellRefund: 0.7, // selling a tower gives back 70% of all gold spent on it
  maxPaths: 2,     // a tower can buy at most this many of its three tier-3 paths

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
      upgrades: {
        tier2: { name: 'Sharper Thorns', cost: 25, blurb: '+1 damage, a bit more range', add: { damage: 1, range: 0.2 } },
        // Path prices follow measured strength: the weakest is the cheap first step.
        paths: {
          A: { name: 'Twin Thorns', cost: 55, blurb: 'Each shot also hits a 2nd bug', set: { extraTargets: 1 } },
          B: { name: 'Barbed Thorns', cost: 45, blurb: '+1 damage, ignores armor', add: { damage: 1 }, set: { ignoreResist: true } },
          C: { name: 'Caltrops', cost: 35, blurb: 'Drops thorn patches on the path',
            // every `every` s a patch lands on a dirt tile in range; it hurts
            // bugs on it (dps) and stops their regeneration, for `life` s.
            set: { caltrops: { every: 2.5, life: 7, dps: 6, max: 3 } } },
        },
      },
    },
    // Slow, modest hits that chill bugs. Lowest damage: the slow is its power.
    // Its ice shard travels, and is lost if the target dies first, so each
    // hit punches a bit harder.
    frostbloom: {
      name: 'Frostbloom', element: 'frost', cost: 50, range: 3.0,
      attack: 'projectile', damage: 4, fireRate: 0.8, projectileSpeed: 6,
      slow: 0.4, slowDuration: 1.5, // 40% slower for 1.5 s
      // Charged shot: while it's ready but has nothing to shoot, it charges
      // up. Full charge (after chargeTime s) = +chargeBonus damage (2 = x3).
      // Every shot empties the charge. The slow never changes.
      chargeTime: 2, chargeBonus: 2,
      blurb: 'Slows bugs; charges up while idle',
      upgrades: {
        tier2: { name: 'Colder Bloom', cost: 30, blurb: 'Stronger slow, a bit more range', add: { slow: 0.08, range: 0.2 } },
        // Path prices follow measured strength: the weakest is the cheap first step.
        paths: {
          A: { name: 'Frost Burst', cost: 55, blurb: 'Shards also slow bugs nearby', set: { burstRadius: 0.9 } },
          B: { name: 'Brittle', cost: 35, blurb: 'Its bugs take +20% from all towers', set: { brittle: 0.2 } },
          C: { name: 'Chill Aura', cost: 45, blurb: 'Every bug in range is slowed 25%', set: { aura: 0.25 } },
        },
      },
    },
    // Continuous fire beam on one bug, heating up the longer it holds on.
    // Short range; weak against swarms, deadly against tough single bugs.
    sunflower: {
      name: 'Sunflower', element: 'fire', cost: 60, range: 1.8,
      // Shortest range, so it hits hard. Buffed (3.3->13.3 before) after bot tests showed it was too weak.
      attack: 'beam', dpsStart: 5, dpsMax: 20, rampTime: 2.5, // 5 -> 20 dmg/s over 2.5 s
      blurb: 'Sun beam, heats up',
      upgrades: {
        tier2: { name: 'Brighter Bloom', cost: 35, blurb: '+25% max heat, heats faster', mul: { dpsMax: 1.25, rampTime: 0.8 } },
        // Path prices follow measured strength: the weakest is the cheap first step.
        paths: {
          A: { name: 'Focus', cost: 45, blurb: '+40% max heat, heats twice as fast', mul: { dpsMax: 1.4, rampTime: 0.5 } },
          B: { name: 'Embers', cost: 65, blurb: 'Burned bugs keep burning 2 s', set: { embers: { time: 2, dps: 5 } } },
          // Counts beaming time on any bug (switching targets doesn't reset it).
          C: { name: 'Solar Flare', cost: 80, blurb: 'After 2.5 s of non-stop beaming, blasts every bug in range', set: { flare: { every: 2.5, damage: 12 } } },
        },
      },
    },
    // Cheap plain block for the dirt path: no attack, just makes bugs walk
    // around it. Towers on the dirt block too.
    wall: {
      name: 'Wall', cost: 5, range: 0, dirtOnly: true,
      blurb: 'Blocks the path',
    },
  },

  // Bug movement on the open path.
  swarmSpread: 0.6,  // swarm bugs spread up to ±0.3 tiles around the route
  cornerCut: 0.45,   // switch to the next tile this close to the current one (rounds corners)
  turnSpeed: 10,     // how fast bugs turn to face where they walk (radians/s)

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
      { type: 'ant', count: 10, gap: 1.0 },
      { type: 'termite', count: 21, gap: 0.12, delay: 10 },
    ] },
    { bonus: 30, groups: [
      { type: 'silverfish', count: 10, gap: 1.2 },
      { type: 'ant', count: 13, gap: 0.8, delay: 2 },
      { type: 'fireAnt', count: 4, gap: 2, delay: 8 },
    ] },
    { bonus: 30, groups: [
      { type: 'ant', count: 18, gap: 0.7 },
      { type: 'cockroach', count: 4, gap: 3, delay: 5 },
      { type: 'termite', count: 15, gap: 0.12, delay: 14 },
    ] },
    { bonus: 35, groups: [
      { type: 'fireAnt', count: 14, gap: 1.0 },
      { type: 'caterpillar', count: 4, gap: 4, delay: 4 },
      { type: 'silverfish', count: 17, gap: 0.7, delay: 10 },
    ] },
    { bonus: 35, groups: [
      { type: 'termite', count: 42, gap: 0.1 },
      { type: 'snail', count: 4, gap: 5, delay: 5 },
      { type: 'cockroach', count: 8, gap: 2, delay: 12 },
    ] },
    { bonus: 40, groups: [
      { type: 'cockroach', count: 8, gap: 2 },
      { type: 'caterpillar', count: 5, gap: 2.5, delay: 3 },
      { type: 'fireAnt', count: 12, gap: 0.7, delay: 8 },
      { type: 'silverfish', count: 14, gap: 0.5, delay: 14 },
    ] },
    { bonus: 0, groups: [ // finale, much harder on purpose: the brood mothers arrive
      { type: 'ant', count: 26, gap: 0.5 },
      { type: 'broodBeetle', count: 7, gap: 6, delay: 6 },
      { type: 'snail', count: 7, gap: 5, delay: 10 },
      { type: 'cockroach', count: 15, gap: 1.8, delay: 16 },
      { type: 'termite', count: 40, gap: 0.1, delay: 22 },
    ] },
  ],

  // The levels, in order. Each has its own ground and starting gold; all
  // share the same waves. The castle is always drawn bottom-right, so every
  // layout ends at 'G' in the bottom-right corner.
  levels: [
    {
      name: 'Garden Path',
      startGold: 150,
      tip: 'the dotted line is their route. A single 🧱 wall in the gap near the start sends them the long way.',
      // The ground, drawn as text: '#' dirt corridor (bugs walk here, and you
      // can block it), '.' grass, 'S' spawner, 'G' castle gate,
      // 'o' rock (fixed part of the path's shape: no walking, no planting).
      // Bugs take the shortest route across the dirt, cutting corners.
      // Spots designed to be "cut" for a longer detour:
      //  - the hole in the thin grass strip near the start (col 3, row 2):
      //    open, bugs take it as a shortcut; ONE wall there doubles the walk
      //    (teaches walls on the first level),
      //  - the big corner room top-right (block cols 11-13 on row 2),
      //  - the bend on the left (block cols 3-5 on row 6).
      layout: [
        'S##############o..',
        '################..',
        '...#.......#####..',
        '################..',
        '################..',
        'o###############..',
        '######............',
        '######o#####......',
        '################..',
        '#########o#######G',
      ],
      // The castle stands on the gate tile and the grass above it:
      // no planting on these tiles.
      castleTiles: [
        [17, 7], [17, 8], [17, 9],
      ],
    },
    {
      name: 'Hairpins',
      tip: 'look for grass that sees the road twice, or more: a 🌻 Sunflower loves a tight pocket. The wide stretches have room for 🧱 walls.',
      // A long road folding up and down (about twice level 1's walk). The
      // lesson is WHERE to plant: grass pockets between folds see the road
      // twice. The pocket top-middle (col 7) is the jackpot: a Sunflower at
      // its tip (7,1) touches 7 road tiles. Three folds are two tiles wide,
      // room for walls to zigzag the bugs; rocks sit on the tips of the thin
      // pockets beside them so the jackpot stays the single best spot.
      // The long road makes waves easier, so less starting gold (bots: good
      // builds win with 20-30 lives, Sunflower-heavy ones ~50).
      startGold: 110,
      layout: [
        '####..###...####..',
        '##o#..#.#...##o#..',
        '##.#..#.#...##.#..',
        '##.#.o#.###.##.#.o',
        '##.#..#..##.##.#..',
        '##.#..#..##.##.#..',
        '##.#..#..##.##.#..',
        '##.#..#..##.##.#..',
        '##.#..#..##o##.#..',
        'S#.####..#####.##G',
      ],
      castleTiles: [
        [17, 7], [17, 8], [17, 9],
      ],
    },
  ],
};
