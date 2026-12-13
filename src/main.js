// Entry point: wires logic, rendering and UI together, runs the loop.

import { CONFIG } from './game/config.js';
import { createGame } from './game/state.js';
import { step } from './game/sim.js';
import { createRenderer } from './render/renderer.js';
import { createPanel } from './ui/panel.js';
import { createHud } from './ui/hud.js';
import { createSound } from './audio/sound.js';
import { loadBest } from './ui/progress.js';
import { upcomingHtml } from './ui/upcoming.js';

const canvas = document.getElementById('game');

let state = createGame();
const getState = () => state; // a getter, so restart can swap in a new state
const renderer = createRenderer(canvas);
// The upcoming-waves strip sits over the map's bottom-left corner. The map
// is centered in its area, so after each resize we read where the canvas
// ended up (offsetLeft/Top) and pin the strip there.
const upcoming = document.getElementById('upcoming');
function fit() {
  renderer.resize(state);
  upcoming.style.left = `${canvas.offsetLeft}px`;
  upcoming.style.top = `${canvas.offsetTop + canvas.offsetHeight}px`; // CSS lifts it up by its own height
  // Its size follows the map's tile size (bigger screen = bigger strip).
  // A CSS variable: the stylesheet reads it with var(--tile).
  upcoming.style.setProperty('--tile', `${canvas.offsetWidth / state.map.cols}px`);
}
fit();
window.addEventListener('resize', fit); // runs fit() whenever the window changes size

// Rebuilt only when a new wave starts (or after a restart), not every frame.
let shownWave = null, shownState = null;
function updateUpcoming() {
  if (state.wave === shownWave && state === shownState) return;
  shownWave = state.wave;
  shownState = state;
  upcoming.innerHTML = upcomingHtml(state.wave);
}

const ui = createPanel({ canvas, panel: document.getElementById('panel'), renderer, getState });
const hud = createHud({ getState, onRestart: restart });

// Sound: audio may only start after a user gesture, so unlock on any tap.
const sound = createSound();
document.addEventListener('pointerdown', () => sound.unlock());
const muteButton = document.getElementById('mute');
const showMute = () => { muteButton.textContent = sound.isMuted() ? '🔇 Sound' : '🔊 Sound'; };
muteButton.addEventListener('click', () => { sound.setMuted(!sound.isMuted()); showMute(); });
showMute();
// Music button: same idea; an "off" button is dimmed (class off in CSS).
const musicButton = document.getElementById('music');
const showMusic = () => musicButton.classList.toggle('off', !sound.isMusicOn());
musicButton.addEventListener('click', () => { sound.setMusicOn(!sound.isMusicOn()); showMusic(); });
showMusic();

// Title screen: best stars (saved in the browser), Play hides it. The game
// sits idle behind it, since the first wave waits for the player anyway.
const titleScreen = document.getElementById('title');
const best = loadBest();
document.getElementById('title-stars').innerHTML =
  [1, 2, 3].map((i) => `<span class="star ${i <= best ? 'on' : ''}">★</span>`).join('');
document.getElementById('play').addEventListener('click', () => { titleScreen.hidden = true; });

function restart() {
  state = createGame();
  ui.reset();
}

// Restart button: asks first (confirm() is the browser's built-in OK/Cancel
// box), so a stray tap can't throw a game away.
document.getElementById('reset').addEventListener('click', () => {
  if (confirm('Restart the game from wave 1?')) restart();
});

// Fixed-timestep loop. The browser calls frame() ~60 times a second (more on
// 120 Hz screens). We collect real elapsed time and run the simulation in
// equal TICK slices, so game behavior never depends on the frame rate.
let speed = 1;          // 1 = normal, 2 = fast forward (the 1×/2× button)
let accumulator = 0;

// Speed button: toggles 1× / 2×. At 2× the loop simply runs twice as many
// TICKs per real second; the simulation itself doesn't know.
const speedButton = document.getElementById('speed');
speedButton.addEventListener('click', () => {
  speed = speed === 1 ? 2 : 1;
  speedButton.textContent = `${speed}×`;
  speedButton.classList.toggle('fast', speed === 2); // highlighted while fast
});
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
  updateUpcoming();
  requestAnimationFrame(frame); // ask for the next frame
}

requestAnimationFrame(frame);
