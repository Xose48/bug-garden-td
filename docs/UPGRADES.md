# Tower upgrades: first draft (for discussion)

Nothing here is built yet. Numbers are placeholders; the open questions at
the bottom decide the final shape.

## Structure

| Tier | What it is | How you get it |
|------|------------|----------------|
| 1 | The tower as bought | Plant it |
| 2 | Plain upgrade: same job, a bit better (more damage, a bit more range) | One upgrade button |
| 3 | **The split**: choose path A or path B, each a different specialty | Two buttons, pick one |
| 4 | The capstone of the chosen path: the tower's "big moment" | Continue the chosen path |

Guiding ideas:
- Specialists stay specialists. Paths sharpen a tower's job (or give it a
  second, narrow job). No path turns a tower into an all-rounder.
- Each path should be readable at a glance: the tower's look changes per tier.
- Path A and B should both be good, for different bugs/situations, so the
  choice depends on the wave mix and on your other towers.

Rough cost scale (placeholder): tier 2 ≈ 60% of the tower's price, tier 3 ≈
120%, tier 4 ≈ 250%. Selling refunds 70% of everything spent, as today.

## 🌿 Thornbush: physical, hitscan, fast light hits

**Tier 2: Sharper Thorns.** +1 damage, +0.2 range.

| | Path A: Bramble Storm (crowds) | Path B: Ironwood (tough bugs) |
|---|---|---|
| Idea | More targets per shot | Bigger, armor-piercing hits |
| Tier 3 | **Twin Thorns**: each shot also hits a second bug | **Barbed Thorns**: ignores physical resistance (cockroach and brood beetle take full damage) |
| Tier 4 | **Thorn Storm**: each shot hits up to 4 bugs | **Impaler**: every 5th shot is a huge spike (×8 damage) |

## ❄️ Frostbloom: frost, slows, travelling shard

**Tier 2: Colder Bloom.** Slow 40% → 45%, +0.2 range.

| | Path A: Permafrost (control) | Path B: Shatter (setup for damage) |
|---|---|---|
| Idea | Stronger, wider crowd control | Turns frost into damage for the other towers |
| Tier 3 | **Frost Burst**: shard bursts on hit, slowing nearby bugs too | **Brittle**: slowed bugs take +15% damage from every tower |
| Tier 4 | **Glacier**: every 4th shard freezes its target solid for 1 s (snails: 0.5 s) | **Shatter**: hitting a slowed bug deals a frost explosion around it |

## 🌻 Sunflower: fire beam that heats up, shortest range

**Tier 2: Brighter Bloom.** Max heat damage +25%, ramp a bit faster.

| | Path A: Solar Lance (single tank) | Path B: Wildfire (spreading fire) |
|---|---|---|
| Idea | Even deadlier on one huge bug | Fire that lingers and spreads |
| Tier 3 | **Focus**: higher max heat, and heat is kept for 1 s when switching targets | **Embers**: burned bugs keep burning for 2 s after the beam leaves |
| Tier 4 | **Sunpiercer**: at full heat the beam melts armor; the target takes +50% from everything | **Chain Flame**: the beam jumps from its target to a second bug at half power |

## 🐝 Honeybee Hive (4th tower, later)

Same structure fits: tier 2 = more honey; split at tier 3 into the
**active** path (you tap to collect, pays better) and the **passive** path
(pays by itself, less). See DESIGN.md "Later" for its balance rules.

## Open questions

1. Are the paths exclusive (pick one forever), or partly combinable
   (e.g. your path to tier 4 plus the other path's tier 3)?
2. Can you upgrade during a wave, or only between waves?
3. Should every tier change the tower's look, or only the path choice?
4. How expensive should a fully upgraded tower be compared to its base price?
5. Do the path ideas above feel right per tower? Any you'd swap?
