# Design

## Vision
Bugs march along a single dirt path through a garden; you plant defensive
plants beside it. Inspired by the simple 2000s Flash tower defense games
(single path, elemental towers, upgrades), with smoother modern 2D visuals:
clean shapes, soft shadows, a bit of animation. Simple, readable, charming.

Core principles:
- **Strong specialists.** Each tower is excellent at its job and poor outside it.
- **Elements, no immunities.** Every tower can hit every bug; damage is scaled
  by a multiplier (never 0). No flying enemies.
- **Flavor.** Each tower and bug should feel distinct in look and behavior.

## Version 1 scope (current)
- One map (20×12), one winding path on a grid. Build only on grass.
  Bugs come out of a purple spawner (top left) and walk to your castle
  (bottom right). The path takes an ant at least 30 s to cross.
- Towers:
  | Tower     | Element  | Role                                     |
  |-----------|----------|------------------------------------------|
  | Thornbush | Physical | Fast single-target damage, cheap         |
  | Frostbloom| Frost    | Slows bugs, very low damage              |
  | Chili     | Fire     | Slow-firing splash, weak vs. single tanks|
- Bugs:
  | Bug        | Role    | Notes                                   |
  |------------|---------|-----------------------------------------|
  | Ant        | Default | Balanced                                |
  | Cockroach  | Tank    | Slow, lots of HP, armored vs. physical  |
  | Silverfish | Fast    | Low HP, quick, fragile vs. fire         |
- 8 waves of increasing difficulty.
- Gold per kill + wave-clear bonus; sell towers for a partial refund. 10 lives.
- Tap/click a grass tile, then pick a tower. Same flow for touch and mouse.
- Debug panel: time speed (1/2/4/8×), add gold, jump to wave, restart.

## Build order (v1)
1. ~~Setup: grid, path, rendering, game loop~~ ✔
2. ~~One bug walking the path (spawner + castle)~~ ✔
3. Placing towers, shooting, gold
4. Waves, lives, win/lose
5. All three towers and bugs, damage multipliers
6. Debug panel
7. Touch + phone layout polish

## Later (parking lot — not in v1)
- Tower upgrades and upgrade paths
- More elements (poison, lightning...) and elemental combo towers
- More maps
- Sound, save games
- Automated headless playtests, balance agents
