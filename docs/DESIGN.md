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
- One map (18×10), one winding path on a grid. Build only on grass.
  Bugs come out of a purple spawner (top left) and walk to your castle
  (bottom right). The path takes an ant at least 30 s to cross.
- Towers:
  Towers are the stars. Inspired by how Cursed Treasure gives every tower a
  clear personality and job (our own plants, not a copy of its towers).
  | Tower      | Element  | Role                                              |
  |------------|----------|---------------------------------------------------|
  | Thornbush  | Physical | Fast, light hits. Cheap. Good vs. swarms. Hitscan: never misses |
  | Frostbloom | Frost    | Slower hits that slow bugs. Its shard travels and is lost if the target dies, so it hits a bit harder |
  | Sunflower  | Fire     | Constant beam that heats up on one target. Shortest range, hardest punch, tank killer |
  - Range proportions: Sunflower < Thornbush < Frostbloom (about 45 : 55 : 65).
  - Every tower has a targeting priority: First, Last, Strong (most HP),
    Weak (least HP), re-checked continuously.
- Bugs: 8 types. Art direction: creatures of an RPG world. Still animals
  (no clothes, props or gear), but with exaggerated monster features — big
  jaws, spikes, horns, glowing parts — and soft shaded bodies with outlines.
  Preview them all at /tools/gallery.html.
  | Bug          | Look                                         | Mechanic                             |
  |--------------|----------------------------------------------|--------------------------------------|
  | Worker Ant   | Common grunt, oversized snapping mandibles   | Baseline; the weakest single bug     |
  | Termite      | Pale soft body, huge head, chomping jaws     | Comes in swarms                      |
  | Silverfish   | Darting predator, rippling fins, whip antennae | 2× speed; weak to fire             |
  | Fire Ant     | Living ember: glowing lava cracks, fire plume | Resists fire, weak to frost         |
  | Cockroach    | Armored brute, chitin plates, ramming horn   | Tank; resists physical, weak to fire |
  | Caterpillar  | Spiny crawler with eyespots, glows when healing | Regenerates; fire stops it for 3 s |
  | Snail        | Ancient sleepy giant, crystals on its shell  | Very slow, huge HP; slows are halved |
  | Brood Beetle | Hive mother: stag jaws, glowing egg sacs     | Mini-boss; releases 4 ants on death  |
- Waves: 10, of increasing difficulty. Open with ants only, then mix in
  silverfish, then introduce the special bugs one at a time. Later bugs are
  stronger at baseline than the ant. Termites swarm across the path width.
  - Big wave counter at the top of the side panel; "Start wave" button.
  - Call early: once a wave has fully spawned you can start the next one
    for +15 gold (risk vs. reward). Wave-clear bonus paid when the field is empty.
  - Auto waves: once the field is clear, the next wave starts by itself after
    a 3 s countdown (tap to skip). The first wave waits for the player.
  - Victory / defeat screen with "Play again".
  - Balance check: `npm run check` runs bot playtests (no towers, single
    tower types, mixed, mixed + calling early).
- Look: textured grass (blades, flowers, soft patches) and a worn dirt path
  (grit, pebbles, footprints, trodden middle, rough edges with grass tufts),
  pre-drawn once. A 3-tile brick castle with a roofed tower, torch and gate
  stands over the path's end; no planting on its tiles.
- Difficulty (for now): 30 lives, bug HP ×2 (`hpMultiplier`) to make the game
  very hard on purpose while the towers get developed.
- Feedback ("juice"): simple soft shadows under everything; towers recoil
  when firing; hit flash; on death a squish, a pop ring and particles, a
  floating "+gold" number, and a corpse that lies 10 s then fades.
- Sound: synthesized live (Web Audio, no files), RPG spell feel. Thornbush
  = sharp arrow snap; Frostbloom = icy chime + frosty whoosh; Sunflower =
  fire-mage cast on lock-on + roar while beaming; soft pop on kills. Mute button.
- Building: hovering a tower button shows a ghost tower and its range on
  the selected tile (green = affordable, red = not).
- Gold per kill + wave-clear bonus; sell towers for a partial refund. 10 lives.
- Tap/click a grass tile, then pick a tower. Same flow for touch and mouse.
  Side panel on the right (stats + tower choices), map on the left;
  made for desktop and landscape phones/tablets.
- Debug panel: time speed (1/2/4/8×), add gold, jump to wave, restart.

## Build order (v1)
1. ~~Setup: grid, path, rendering, game loop~~ ✔
2. ~~One bug walking the path (spawner + castle)~~ ✔
3. ~~Placing towers (all three), shooting, gold, selling; side panel~~ ✔
4. ~~All 8 bugs, damage multipliers, abilities~~ ✔
5. ~~Waves, lives, win/lose, call early~~ ✔
6. Debug panel
7. Touch + phone layout polish

## Later (parking lot — not in v1)
- Tower upgrades, with two specialization paths per tower that can be
  partly combined (Bloons TD 6 style)
- 4th tower: Honeybee Hive, the money plant (chosen over Golden Acorn Tree
  and Coin Lily). A flowering plant with a hive that makes honey gold.
  Its two upgrade paths: one active (you interact with it to collect the
  money) and one passive (pays out by itself).
  Balance: building Hives must out-earn not building them (a real
  investment), but never runaway money like fully invested Bloons TD6 banks.
- GemCraft inspiration: lots of levels with real variety, many different
  ways to play them, and difficulty modifiers you can stack.
- Difficulties per map (Bloons style): easy lets you spam Hives; the
  hardest may need a win with no Hives at all. Details in docs/HIVE.md.
- Economy: normal income (kill gold, wave bonuses) should itself grow in an
  interesting way over a game, so progression works even with just one Hive
  (likely all you can afford on a really hard level).
- Pillbug: curls up and rolls faster after being hit (Frostbloom counters)
- Bugs look small at the current tile size: consider bigger art or zoom
- More elements (poison, lightning...) and elemental combo towers
- More maps
- Save games
- Music; ghost preview for touch (no hover on phones: maybe press-and-hold)
- Automated headless playtests, balance agents
