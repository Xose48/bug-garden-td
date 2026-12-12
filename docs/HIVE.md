# 🐝 Honeybee Hive: first draft (for discussion)

The 4th tower, and a core part of the game: the money plant. Nothing built
yet; numbers are placeholders.

## Role

A flowering plant with a beehive. It makes **honey gold** instead of
fighting. Planting one is an investment: weaker defense now, more gold later.

Balance rules (from our talks):
- Building Hives must earn more than not building them, but never runaway
  money like fully invested Bloons TD6 banks.
- The game must stay winnable with one Hive, or none, thanks to normal
  income growing over the waves (see DESIGN.md "Economy").

## Tier 1 (as bought)

- Cost: about 75 gold, a bit more than a Sunflower.
- Makes **12 honey gold per wave, trickled out during the wave** (a little
  every few seconds while bugs are walking). It pays for itself in about
  6 waves, so an early Hive is a real choice in a 10-wave game (wave amount still tbd).
- No attack: pure economy.

## Tier 2: Bigger Hive

- Honey per wave 12 → 20.

## Tier 3–4: the split (three paths, partly combinable, like the other towers)

| | Path A: Beekeeper (active) | Path B: Busy Colony (passive) | Path C: Pollinator (support) |
|---|---|---|---|
| Idea | Pays more, but you have to tap to collect | Pays less, but by itself | Trades some honey for helping nearby plants; still no attack |
| Tier 3 | **Honeycombs**: instead of trickling automatically, the hive drops honeycombs on the map during the wave. Tap one to collect it at full value; untapped combs collect themselves after a while at half value | **Nectar Trail**: +1 gold for every bug killed by a tower within the range of the hive, on top of the wave honey | **Pollen Cloud**: towers within 2 tiles attack 10% faster; it barely makes more money vs T2 |
| Tier 4 | **Royal Jelly**: combs come faster, and sometimes a golden comb appears worth ×5 | **Honey Stores**: at the end of a wave, also pays 5% of your banked gold (capped at +50 per wave) | **Queen's Blessing**: nearby towers +20% attack speed, +0.3 range and 1 pierce armor (ideally a super endgame ultrasetup could have up to ~9 flat pierce so work on what those numbers mean on armor) |

The active path should earn clearly more if you collect diligently, maybe
+40–60%, without feeling mandatory.

## Anti-snowball

**Caps only**: no limit on how many Hives you build and no diminishing
returns; percentage-based income (like Honey Stores) is capped. The real
limiter is **difficulty** (below).

## Difficulty decides how much economy you get

The same map is played on several difficulties, Bloons-style. On **easy**
you can spam Hives freely; on the **hardest** you may have to win with no
Hives at all. Ways a difficulty can do this (to decide later): bug HP and
speed, start gold, kill-gold multiplier, Hive price, or a Hive count limit
per difficulty.

## Decided

- Pure economy: no attack.
- Honey trickles out **during the wave**.
- Anti-snowball: **caps only**, with difficulty as the real limiter.
- Untapped honeycombs (active path) **auto-collect at half value**.
