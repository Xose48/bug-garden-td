// Entry point: wires logic, rendering and UI together, runs the loop.

import { CONFIG } from './game/config.js';
import { createGame } from './game/state.js';
import { step } from './game/sim.js';
import { createRenderer } from './render/renderer.js';
import { createPanel } from './ui/panel.js';
import { createHud } from './ui/hud.js';
import { createSound } from './audio/sound.js';

const canvas = document.getElementById('game');

let state = createGame();
const getState = () => state; // a getter, so restart can swap in a new state
const renderer = createRenderer(canvas);
renderer.resize(state);
window.addEventListener('resize', () => renderer.resize(state)); // arrow function = lambda

const ui = createPanel({ canvas, panel: document.getElementById('panel'), renderer, getState });
const hud = createHud({ getState, onRestart: restart });

// Sound: audio may only start after a user gesture, so unlock on any tap.
const sound = createSound();
document.addEventListener('pointerdown', () => sound.unlock());
const muteButton = document.getElementById('mute');
const showMute = () => { muteButton.textContent = sound.isMuted() ? '🔇 Sound off' : '🔊 Sound on'; };
muteButton.addEventListener('click', () => { sound.setMuted(!sound.isMuted()); showMute(); });
showMute();

function restart() {
  state = createGame();
  ui.reset();
}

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
  renderer.draw(state, ui.view); // visual effects read state.events here
  sound.handle(state);           // ...and sounds here
  state.events.length = 0;       // then the events are used up
  hud.update();
  ui.refresh();
  requestAnimationFrame(frame); // ask for the next frame
}

requestAnimationFrame(frame);
