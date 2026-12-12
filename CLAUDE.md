# Bug Garden TD — notes for Claude

A small tower defense web game in plain JavaScript.

## Working style
- Keep code readable, with short comments.
- Write code directly; summarize each change.
- Must work with mouse and touch (desktop, phone and tablet).

## Rules of the codebase
- Plain HTML + JavaScript ES modules. No frameworks, no build step, no npm deps.
- `src/game/` is pure logic: never touches `window`, `document`, or canvas.
  It must run in Node unchanged (see `tools/headless-check.mjs`).
- Logic works in **tile units** and **seconds**; only the renderer knows pixels.
- Fixed timestep: the game advances with `step(state, dt)` in equal slices.
- All randomness goes through `src/game/rng.js` (seeded) so runs are replayable.
- All balance numbers live in `src/game/config.js`. No magic numbers elsewhere.

## Commands
- `npm start` — local server at http://localhost:8080
- `npm run check` — runs the game logic headless in Node

## Design and scope
See `docs/DESIGN.md`. Build only what's in the current version's scope;
new ideas go to the "Later" list there, not into code.
