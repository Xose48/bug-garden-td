// The simulation: advances the game state by one fixed slice of time.
// No drawing, no browser APIs — this runs in Node too.

export function step(state, dt) {
  state.time += dt;
  // Next steps will add here: spawn bugs, move bugs, towers shoot, check lives.
}
