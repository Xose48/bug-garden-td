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
import { ICONS } from './ui/icons.js';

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
  // Shifted one tile right when the bug spawner sits in the bottom-left corner.
  const tile = canvas.offsetWidth / state.map.cols;
  const { spawn } = state.map;
  const skip = spawn.c === 0 && spawn.r === state.map.rows - 1 ? tile : 0;
  upcoming.style.left = `${canvas.offsetLeft + skip}px`;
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
const hud = createHud({ getState, onRestart: restart, onNextLevel: () => startLevel(state.level + 1), onLevels: showTitle });

// Sound: audio may only start after a user gesture, so unlock on any tap.
const sound = createSound();
document.addEventListener('pointerdown', () => sound.unlock());
const muteButton = document.getElementById('mute');
const showMute = () => {
  muteButton.innerHTML = sound.isMuted() ? ICONS.hornOff : ICONS.horn;
  muteButton.classList.toggle('off', sound.isMuted());
};
muteButton.addEventListener('click', () => { sound.setMuted(!sound.isMuted()); showMute(); });
showMute();
// Music button: same idea; an "off" button is dimmed (class off in CSS).
const musicButton = document.getElementById('music');
const showMusic = () => {
  musicButton.innerHTML = sound.isMusicOn() ? ICONS.note : ICONS.noteOff;
  musicButton.classList.toggle('off', !sound.isMusicOn());
};
musicButton.addEventListener('click', () => { sound.setMusicOn(!sound.isMusicOn()); showMusic(); });
showMusic();

// Title screen: one button per level with its best stars (saved in the
// browser). A level unlocks once the one before it has been won.
const titleScreen = document.getElementById('title');
const levelList = document.getElementById('levels');
const starsHtml = (n) => [1, 2, 3].map((i) => `<span class="star ${i <= n ? 'on' : ''}">★</span>`).join('');
function showTitle() {
  levelList.innerHTML = CONFIG.levels.map((lvl, i) => {
    const locked = i > 0 && loadBest(i - 1) === 0;
    return `<button class="level-btn" data-level="${i}" ${locked ? 'disabled' : ''}>
      <span class="level-name">${locked ? '🔒 ' : ''}Level ${i + 1} · ${lvl.name}</span>
      <span class="level-stars">${starsHtml(loadBest(i))}</span></button>`;
  }).join('');
  titleScreen.hidden = false;
}
// One listener for the whole list: closest() finds the clicked level button.
levelList.addEventListener('click', (ev) => {
  const btn = ev.target.closest('.level-btn');
  if (btn && !btn.disabled) startLevel(Number(btn.dataset.level));
});
showTitle();

// A fresh game of the given level (index into CONFIG.levels).
function startLevel(level) {
  setPaused(false);
  state = createGame(1, level);
  ui.reset();
  fit();
  titleScreen.hidden = true;
}

function restart() {
  setPaused(false);
  state = createGame(1, state.level);
  ui.reset();
}

// Restart button: asks first (confirm() is the browser's built-in OK/Cancel
// box), so a stray tap can't throw a game away.
document.getElementById('reset').innerHTML = ICONS.restart;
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
// Pause: the loop keeps drawing, but no game time passes. You can still
// look around and plant while paused. Space bar toggles it too.
let paused = false;
const pauseButton = document.getElementById('pause');
const board = document.getElementById('board');
function setPaused(on) {
  paused = on;
  pauseButton.innerHTML = paused ? ICONS.play : ICONS.hourglass;
  pauseButton.title = paused ? 'Resume (Space)' : 'Pause (Space)';
  pauseButton.classList.toggle('active', paused); // glows gold while paused
  board.classList.toggle('paused', paused);      // dims the map, shows "Paused"
}
pauseButton.addEventListener('click', () => setPaused(!paused));
document.addEventListener('keydown', (ev) => {
  if (ev.code !== 'Space' || !titleScreen.hidden) return;
  ev.preventDefault(); // stop the browser scrolling or re-pressing a focused button
  setPaused(!paused);
});
setPaused(false);

let lastTime = performance.now();

function frame(now) {
  const elapsed = Math.min((now - lastTime) / 1000, 0.25); // cap after tab sleeps
  lastTime = now;
  if (!paused) accumulator += elapsed * speed;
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
