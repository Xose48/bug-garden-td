# Making the path interesting: options (for discussion)

## The problem

Today the path is a fixed line. Bugs follow it at full speed and nothing
can stop them; the only answer is "more damage". Where you plant matters
only a little (corners give a bit more coverage). That makes the towers,
which are getting interesting, feel less so.

Two separate wishes:
1. **Something that stops or holds bugs**, so positioning and timing matter.
2. **A real path instead of a line**: bugs choose the best route and cut
   corners, so the layout itself becomes part of the puzzle.

## Option A: open ground + pathfinding ("mazing")

The map has an open dirt field between spawner and castle instead of a
fixed line. Bugs always take the **shortest route** across it, cutting
corners. You change that route by planting: plants (or cheap hedges) block
tiles, and the bugs re-route around them. You build the maze; the towers
are the walls. (Classic in Desktop TD / Fieldrunners; GemCraft has walls
for the same reason.)

- Great: the path becomes your design. Huge depth, every map plays
  differently. Bugs cutting corners comes for free.
- Rule needed: you may never fully block the route (placement refused).
- Cost: big change. Bugs move by a grid "flow field" (each tile knows its
  next step to the castle, computed with BFS) instead of distance along a
  line. A great thing to learn, but it touches movement, placement, the
  renderer and the bots.
- Risk: whole games become "build the longest maze", which can overshadow
  the towers' personalities if not limited (e.g. only some areas buildable).

## Option B: fixed path + blockers (hold the line)

Keep the designed path, but add a way to **stop** bugs on it: a blocking
plant placed on the path (e.g. a **Bramble Wall** or a **Venus Flytrap**).
Bugs must chew through it (it has HP) or get held for a while; meanwhile
your towers hit them. Like Kingdom Rush's soldiers, but as plants.

- Great: small change to the current code (bugs just pause while blocked).
  Gives positioning and timing real weight immediately.
- Fits the specialists: Sunflower ramps up on a bug held still; Thornbush
  Briar Patch traps already go on the path.
- Limits: the route itself stays the same every game.

## Option C: fixed but richer layouts

Keep fixed paths, but make the maps themselves more interesting: forks
where bugs pick a branch, crossings where one tower covers two passes,
terrain such as mud (slow) or bridges, a wider path where bugs
spread out and **cut corners along a racing line**.

- Great: mostly map data and a little movement code; strong variety
  across many maps (fits the GemCraft "many levels" idea).
- Limits: does not stop bugs by itself.

## Decided: Option A, mazing

- **Replaces the current map**: mazing is the core of the game.
- **Wide corridors**: a designed route 3–4 tiles wide, from spawner to
  castle. You maze inside it; outside it is grass for normal planting.
- **Towers block** the route, and so do **cheap tile walls**: no
  personality, they look like plain map tiles (a raised dirt/stone tile).
- **Smooth diagonals**: bugs take the truly shortest route and cut corners,
  but can't squeeze diagonally between two touching blockers.
- Rule: you can never fully block the route (placement refused if it would).

### Build plan (one step at a time, each committed)
1. New map data: corridor tiles instead of a waypoint line.
2. Flow field in `src/game/`: for every corridor tile, distance to the
   castle and next step (Dijkstra with diagonal cost √2), recomputed when
   something is placed or sold. Headless-tested.
3. Bug movement follows the flow field, steering smoothly toward the next
   tile centers (corner cutting); "First"/"Last" targeting uses distance
   to the castle instead of distance along the line.
4. Placement: towers and walls allowed in the corridor unless they would
   close the route; walls added to the build panel.
5. Renderer: draw the corridor ground, walls, and (optional) a faint arrow
   preview of the current route.
6. Bots and balance re-check.

## These combine

B and C fit together naturally. A is the big one and changes the game's
identity. One possible order: **B now** (stopping is what's missing most),
corner-cutting from C next, and decide on A as the core of the game or a
special map mode later.
