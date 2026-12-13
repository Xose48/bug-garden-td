# Tower upgrades

**Built: tiers 2 and 3** (all numbers in `src/game/config.js`). Tier 4 is
not built: it stays here as ideas for later.

Changes made while building (simpler than the first draft):
- Sunflower **Focus** = +40% max heat and heats twice as fast (no "keeps
  heat when switching").
- **Caltrops** patches cover one whole dirt tile.
- **Chill Aura** keeps shooting (so it combines with the other paths).
- **Brittle** is +20% (was +15%).
- **Solar Flare** blasts every 2.5 s of beaming on any bug (full heat was
  too hard to reach, since heat resets when the target changes).
- Frostbloom itself (all tiers) has a **charged shot**: while ready with
  nothing to shoot it charges for up to 2 s, and a full charge hits ×3.
  Every shot empties it; the slow is unchanged.
- Looks: tier 2 is a bigger plant; each path bought adds a coloured
  badge (A yellow, B red, C blue). No full new drawings.
- Costs are lower than the draft (bot tests: with lots of free grass,
  expensive upgrades lost to just planting more): tier 2 ≈ 0.55× the
  plant's price, each path ≈ 1.1×.

## Structure

| Tier | What it is | How you get it |
|------|------------|----------------|
| 1 | The tower as bought | Plant it |
| 2 | Plain upgrade: same job, a bit better (more damage, a bit more range) | One upgrade button |
| 3 | **The split**: three paths (A, B, C), each a different specialty | Three buttons |
| 4 | The capstone of a path: the tower's "big moment" | Continue that path |

Guiding ideas:
- Specialists stay specialists. Paths sharpen a tower's job (or give it a
  second, narrow job). No path turns a tower into an all-rounder.
- Each path should be readable at a glance: the tower's look changes per tier.
- All three paths should be good, for different bugs/situations, so the
  choice depends on the wave mix and on your other towers.

Cost scale: see "Decided" below. Selling refunds 90% of everything spent,
as today.

## 🌿 Thornbush: physical, hitscan, fast light hits

**Tier 2: Sharper Thorns.** +1 damage, +0.2 range.

| | Path A: Bramble Storm (crowds) | Path B: Ironwood (tough bugs) | Path C: Briar Patch (traps) |
|---|---|---|---|
| Idea | More targets per shot | Bigger, armor-piercing hits | Thorns left on the path hurt whatever walks over them |
| Tier 3 | **Twin Thorns**: each shot also hits a second bug | **Barbed Thorns**: ignores physical resistance (cockroach and brood beetle take full damage) | **Caltrops**: every few seconds drops a thorn patch on the path in range; bugs crossing it take damage and can't regen for a moment |
| Tier 4 | **Thorn Storm**: each shot hits up to 4 bugs | **Impaler**: every 5th shot is a huge spike (×8 damage) | **Bramble Thicket**: patches last longer, are bigger, and briefly snag (slow) bugs |

## ❄️ Frostbloom: frost, slows, travelling shard

**Tier 2: Colder Bloom.** Slow 40% → 48%, +0.2 range.

| | Path A: Permafrost (control) | Path B: Shatter (setup for damage) | Path C: Winter Aura (zone) |
|---|---|---|---|
| Idea | Stronger, wider crowd control | Turns frost into damage for the other towers | Stops shooting; chills everything around it |
| Tier 3 | **Frost Burst**: shard bursts on hit, slowing nearby bugs too | **Brittle**: slowed bugs take +15% damage from every tower | **Chill Aura**: every bug in range is constantly slowed 25% (no shards) |
| Tier 4 | **Glacier**: every 4th shard freezes its target solid for 1 s (snails: 0.5 s) | **Shatter**: hitting a slowed bug deals a frost explosion around it | **Blizzard**: every few seconds a random bug in range gets frozen |

## 🌻 Sunflower: fire beam that heats up, shortest range

**Tier 2: Brighter Bloom.** Max heat damage +25%, ramp a bit faster.

| | Path A: Solar Lance (single tank) | Path B: Wildfire (spreading fire) | Path C: Solar Flare (bursts) |
|---|---|---|---|
| Idea | Even deadlier on one huge bug | Fire that lingers and spreads | Stores heat and releases it as a blast around itself |
| Tier 3 | **Focus**: higher max heat, and heat is kept for 1 s when switching targets | **Embers**: burned bugs keep burning for 2 s after the beam leaves | **Flare**: on reaching full heat, releases a fire burst hitting every bug in range |
| Tier 4 | **Sunpiercer**: at full heat the beam melts armor; the target takes +50% from everything | **Chain Flame**: the beam jumps from its target to a second bug at half power | **Supernova**: bigger, more frequent bursts that also leave the ground burning briefly |


## Decided

- **Three paths per tower** (A, B, C), splitting at tier 3.
- **Paths are partly combinable** (Bloons style): one path can go to tier 4,
  a second path to tier 3, and the third stays closed.
- **Upgrade any time**, even mid-wave.
- **Every tier changes the tower's look** (tier 2 a bit bigger, each path
  its own look at tiers 3 and 4).
- Tier 4 (later): fully upgraded was meant to be ≈ 8× the base price.

## Balance notes (bot results, start gold 120)

Run `npm run check` for the current numbers. At the time of building:
only Thornbushes wins with 1 life; only Sunflowers loses at wave 9; a
plain mix with no upgrades wins with 3; a build with upgrades and the two
cuts wins with 9; Thornbushes taken to Twin + Barbed wins with 24 (the
strongest found). Frostbloom and Sunflower paths look weaker than the
Thornbush ones: worth watching when you play. `node tools/tune.mjs`
compares settings side by side.
