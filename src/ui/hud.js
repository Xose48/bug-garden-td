// The stats area of the side panel: wave counter, gold, lives, the wave
// button, and the victory/defeat screen. Updated every frame from the state.

import { CONFIG } from '../game/config.js';
import { startWave, canStartWave, isEarlyCall, autoWaveIn, starsEarned } from '../game/sim.js';
import { saveIfBetter } from './progress.js';

export function createHud({ getState, onRestart, onNextLevel, onLevels }) {
  const $ = (id) => document.getElementById(id); // tiny helper; "$" is a legal name
  const gold = $('gold'), lives = $('lives'), wave = $('wave');
  const startButton = $('start-wave');
  const overlay = $('overlay'), title = $('overlay-title'), text = $('overlay-text');
  const stars = $('overlay-stars');
  // The game whose win was already saved, so each win is saved only once
  // (update() runs every frame), and whether it was a new best.
  let savedFor = null, newBest = false;

  startButton.addEventListener('click', () => startWave(getState()));
  $('restart').addEventListener('click', onRestart);
  $('next-level').addEventListener('click', onNextLevel);
  $('levels-btn').addEventListener('click', onLevels);
  const nextButton = $('next-level');

  // Only touch the DOM when text actually changes (avoids needless work).
  function setHtml(el, html) {
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  function update() {
    const s = getState();
    const total = CONFIG.waves.length;
    gold.textContent = s.gold;
    lives.textContent = s.lives;
    wave.textContent = `${s.wave} / ${total}`;

    const bugsLeft = s.enemies.length + s.spawnQueue.length;
    startButton.disabled = !canStartWave(s);
    startButton.classList.toggle('early', canStartWave(s) && isEarlyCall(s));
    if (s.wave >= total) {
      setHtml(startButton, `Final wave! <small>${bugsLeft} bugs left</small>`);
    } else if (!canStartWave(s)) {
      setHtml(startButton, `Wave in progress <small>${bugsLeft} bugs left</small>`);
    } else if (isEarlyCall(s)) {
      setHtml(startButton, `⏩ Call wave ${s.wave + 1} early <small>+${CONFIG.earlyCallBonus} gold</small>`);
    } else if (autoWaveIn(s) !== null) {
      // Countdown: Math.ceil shows 3, 2, 1 rather than 2.4, 1.4...
      setHtml(startButton, `▶ Wave ${s.wave + 1} in ${Math.ceil(autoWaveIn(s))}… <small>tap to start now</small>`);
    } else {
      setHtml(startButton, `▶ Start wave ${s.wave + 1}`);
    }

    const over = s.phase === 'won' || s.phase === 'lost';
    overlay.hidden = !over;
    // "Next level" only after a win, and only if there is one.
    nextButton.hidden = !(s.phase === 'won' && s.level + 1 < CONFIG.levels.length);
    // Three star slots: earned ones gold, the rest grey (see .star in style.css).
    const n = starsEarned(s);
    setHtml(stars, [1, 2, 3].map((i) => `<span class="star ${i <= n ? 'on' : ''}">★</span>`).join(''));
    if (s.phase === 'won') {
      if (savedFor !== s) { savedFor = s; newBest = saveIfBetter(n, s.level); }
      title.textContent = newBest ? '🌻 Victory! New best!' : '🌻 Victory!';
      const next = n === 3 ? 'A perfect garden!' :
        `${n === 2 ? CONFIG.stars.three : CONFIG.stars.two}+ lives left earns ${n + 1} stars.`;
      text.textContent = `Your garden survived all ${total} waves with ${s.lives} lives left. ${next}`;
    } else if (s.phase === 'lost') {
      title.textContent = '🐜 The bugs got through!';
      text.textContent = `You held out until wave ${s.wave} of ${total}.`;
    }
  }

  return { update };
}
