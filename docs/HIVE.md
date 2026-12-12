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
- Pays **+12 honey gold at the end of each wave**. It pays for itself in
  about 6 waves, so an early Hive is a real choice in a 10-wave game.
- No attack (see question 1).

## Tier 2: Bigger Hive

- Honey per wave 12 → 20.

## Tier 3–4: the split (partly combinable, like the other towers)

| | Path A: Beekeeper (active) | Path B: Busy Colony (passive) |
|---|---|---|
| Idea | Pays more, but you have to tap to collect | Pays less, but by itself |
| Tier 3 | **Honeycombs**: instead of paying automatically, the hive drops honeycombs on the map during the wave. Tap one to collect. Uncollected combs melt after ~10 s | **Nectar Trail**: +1 gold for every bug killed within 2 tiles of the hive, on top of the wave honey |
| Tier 4 | **Royal Jelly**: combs come faster, and sometimes a golden comb appears worth ×5 | **Honey Stores**: at the end of a wave, also pays 5% of your banked gold (capped at +30 per wave) |

The active path should earn clearly more if you collect diligently, maybe
+40–60%, without feeling mandatory.

## Anti-snowball ideas (pick one or two)

- **Diminishing hives**: every extra Hive makes 15% less honey than the
  previous one.
- **Hard limit**: at most N Hives per map (e.g. 3).
- **Caps** on percentage-based income (as in Honey Stores above).

## Open questions

1. Pure economy (no attack at all), or a tiny bee sting so it is not
   completely helpless?
2. Pay out at the end of the wave, during the wave, or both?
3. Which anti-snowball rule: diminishing returns, a hard limit, or caps only?
4. Active path: should uncollected honeycombs melt away, or slowly
   collect themselves at a lower value?
