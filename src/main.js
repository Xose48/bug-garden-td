// Entry point: wires logic, rendering and the HUD together, runs the loop.

import { CONFIG } from './game/config.js';
import { createGame } from './game/state.js';
import { step } from './game/sim.js';
import { createRenderer } from './render/renderer.js';
import { createPanel } from './ui/panel.js';

const canvas = document.getElementById('game');
const hud = {
  gold: document.getElementById('gold'),
  lives: document.getElementById('lives'),
  time: document.getElementById('time'),
};

let state = createGame();
const renderer = createRenderer(canvas);
renderer.resize(state);
window.addEventListener('resize', () => renderer.resize(state)); // arrow function = lambda

const ui = createPanel({
  canvas,
  panel: document.getElementById('panel'),
  renderer,
  getState: () => state, // a getter, so a restart can swap in a new state later
});

// Fixed-timestep loop. The browser calls frame() ~60 times a second (more on
// 120 Hz screens). We collect real elapsed time and run the simulation in
// equal TICK slices, so game behavior never depends on the frame rate.
let speed = 1;          // the debug panel will change this
let accumulator = 0;
let lastTime = performance.now();

function frame(now) {
  const elapsed = Math.min((now - lastTime) / 1000, 0.25); // cap after tab sleeps
  lastTime = now;
  accumulator += elapsed * speed;
  while (accumulator >= CONFIG.TICK) {
    step(state, CONFIG.TICK);
    accumulator -= CONFIG.TICK;
  }
  renderer.draw(state, ui.view);
  updateHud();
  ui.refresh();
  requestAnimationFrame(frame); // ask for the next frame
}

function updateHud() {
  hud.gold.textContent = state.gold;
  hud.lives.textContent = state.lives;
  hud.time.textContent = state.time.toFixed(1);
}

requestAnimationFrame(frame);
