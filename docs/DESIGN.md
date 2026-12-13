# Design

## Vision
Bugs march along wide dirt corridors through a garden; you plant defensive
plants beside and on them, building a maze that makes the bugs walk longer.
Inspired by the simple 2000s Flash tower defense games (Flash Element TD:
mazing, elemental towers, upgrades), with smoother modern 2D visuals:
clean shapes, soft shadows, a bit of animation. Simple, readable, charming.

Core principles:
- **Strong specialists.** Each tower is excellent at its job and poor outside it.
- **Elements, no immunities.** Every tower can hit every bug; damage is scaled
  by a multiplier (never 0). No flying enemies.
- **Flavor.** Each tower and bug should feel distinct in look and behavior.

## Version 1.0 scope (current)
- One map (18×10), drawn as text in `config.js`: zigzag dirt corridors 2–4
  tiles wide, grass, and fixed rocks (obstacles: no walking, no planting).
  Bugs come out of a purple spawner (top left) and walk to your castle
  (bottom right), always on the shortest route, cutting corners (a flow
  field, recomputed when you build). A faint dotted line shows the route.
- Mazing (see docs/PATH.md): plants on grass don't block; plants and cheap
  5-gold walls on the dirt do, and bugs walk around them. You can never
  fully block the route, trap a bug, or build on a bug.
  - Level 1 teaches it: a thin grass strip near the start has a one-tile
    gap. Left open, bugs take it as a shortcut (~16 s for an ant); one wall
    there gives the full route (~24 s). A start tip explains this.
  - Two more easy cuts: the big room top-right (3 walls, +6 tiles) and the
    bend on the left (3 walls, +5.4 tiles).
- Towers:
  Towers are the stars. Inspired by how Cursed Treasure gives every tower a
  clear personality and job (our own plants, not a copy of its towers).
  | Tower      | Element  | Role                                              |
  |------------|----------|---------------------------------------------------|
  | Thornbush  | Physical | Fast, light hits. Cheap. Good vs. swarms. Hitscan: never misses |
  | Frostbloom | Frost    | Slower hits that slow bugs. Charges up while idle (2 s): a full charge hits ×3, rewarding spaced-out bugs |
  | Sunflower  | Fire     | Constant beam that heats up on one target. Shortest range, hardest punch, tank killer |
  - Range proportions: Sunflower < Thornbush < Frostbloom (about 45 : 55 : 65).
  - Every tower has a targeting priority: First, Last, Strong (most HP),
    Weak (least HP), re-checked continuously.
  - Upgrades (details in docs/UPGRADES.md): tier 2, then three tier-3
    paths per tower, of which you can buy two. Upgrade any time. Tier 2
    makes the plant bigger; each path adds a coloured badge (A/B/C).
    Tier 4 is not in 1.0.
  - Wall: 5 gold, dirt only, no attack; just blocks.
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
  - Victory / defeat screen with "Play again" and a star rating by lives
    left: 3 stars from 28, 2 from 15, 1 for any other win, 0 for a loss.
  - Speed button next to the wave button: 1× / 2×.
  - Levels (after 1.0's first one): Level 2 "Hairpins", a long road
    folding up and down; the lesson is where to plant (a grass pocket that
    sees the road twice). Three folds are two tiles wide, room for walls. Same waves, 110 start gold.
    Title screen lists the levels with best stars; a level unlocks once
    the one before is won. Victory screen: Next level / Play again / Levels.
  - Upcoming waves strip in the map's bottom-left corner (see-through
    gradient, taps pass through): the next 4 waves, each with icons
    of up to 3 bug kinds (toughest first) and counts. Changes per wave.
  - Balance check: `npm run check` runs rule checks and bot playtests
    (tools/bots.mjs: bots pick the best spots and follow build/upgrade
    plans). `node tools/tune.mjs` compares settings side by side.
- Look: textured grass (blades, flowers, soft patches) and a worn dirt path
  (grit, pebbles, footprints, trodden middle, rough edges with grass tufts),
  pre-drawn once, with some darker dirt tiles and mossy rocks. A 3-tile
  brick castle with a roofed tower, torch and gate stands over the path's
  end; no planting on its tiles.
- Difficulty: hard but fair. 60 lives (tiny bugs cost 1, others 2), 150 start
  gold, bug HP ×2
  (`hpMultiplier`). Bots: single-tower spam barely wins or loses; good
  builds with upgrades and cuts win with 13–23 lives.
- Feedback ("juice"): simple soft shadows under everything; towers recoil
  when firing; hit flash; on death a squish, a pop ring and particles, a
  floating "+gold" number, and a corpse that lies 10 s then fades.
- Sound: synthesized live (Web Audio, no files), RPG spell feel. Thornbush
  = sharp arrow snap; Frostbloom = icy chime + frosty whoosh; Sunflower =
  fire-mage cast on lock-on + roar while beaming; a quiet, capped "bloop"
  on kills (never more than ~8/s). Background music: a synthesized happy
  RPG-style loop (src/audio/music.js). Sound and Music buttons.
- Building: hovering a tower button shows a ghost tower and its range on
  the selected tile (green = affordable, red = not).
- Gold per kill + wave-clear bonus; sell for 70% of everything spent on
  the tower (upgrades included).
- Tap/click a tile, then pick a plant (or a wall, on dirt). Same flow for
  touch and mouse. Side panel on the right (stats + choices), map on the
  left; made for desktop, and meant for landscape phones/tablets too.

## Build order (1.0)
1. ~~Setup: grid, path, rendering, game loop~~ ✔
2. ~~One bug walking the path (spawner + castle)~~ ✔
3. ~~Placing towers (all three), shooting, gold, selling; side panel~~ ✔
4. ~~All 8 bugs, damage multipliers, abilities~~ ✔
5. ~~Waves, lives, win/lose, call early~~ ✔
6. ~~Mazing: corridors, walls, rocks, route finding~~ ✔
7. ~~Upgrades (tiers 2–3), balance pass, stars, 2× speed~~ ✔
- Dropped from 1.0: the debug panel (bots and tune.mjs cover testing) and
  the phone/tablet polish pass (moved to Later; untested on small screens).

## Later (parking lot — not in 1.0)
- Phone/tablet pass: test touch on small screens; layout polish
- Tier 4 upgrades (ideas in docs/UPGRADES.md)
- Put it online (static files: GitHub Pages, Netlify or similar)
- Pause button: done (also the Space bar)
- GemCraft inspiration: lots of levels with real variety, many different
  ways to play them, and difficulty modifiers you can stack.
- Difficulties per map (Bloons style)
- More levels beyond the two built (CONFIG.levels): same waves, new layout
  and starting gold each. Maybe own star thresholds per level later.
- Economy: normal income (kill gold, wave bonuses) should grow in an
  interesting way over a game.
- (Scrapped: a 4th "money" tower, the Honeybee Hive. Dropped to keep the
  project small; its draft is in the Git history.)
- Pillbug: curls up and rolls faster after being hit (Frostbloom counters)
- Bugs look small at the current tile size: consider bigger art or zoom
- More elements (poison, lightning...) and elemental combo towers
- More maps
- Save games
- Ghost preview for touch (no hover on phones: maybe press-and-hold)
