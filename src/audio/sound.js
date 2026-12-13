// Sound effects, synthesized live with the Web Audio API: no audio files.
// Building blocks: oscillators (pure tones), white noise, filters that shape
// noise into whooshes, and gain "envelopes" that fade each sound in and out.
//
// Browsers only allow audio after the player interacts with the page, so
// the AudioContext is created on the first tap or click (unlock()).

// Shortest time between two sounds of the same kind (seconds). The kill pop
// is capped at ~8 per second so a dying swarm patters instead of rattling.
import { createMusic } from './music.js';

const MIN_GAP = { thornbush: 0.05, frostbloom: 0.08, fire: 0.15, pop: 0.12 };

export function createSound() {
  let ac = null;          // the AudioContext, created on first interaction
  let master = null;      // master volume
  let noise = null;       // 1 s of white noise, reused by every sound
  let fireLoop = null;    // gain node of the continuous beam roar
  let music = null;       // background music, started on unlock
  let muted = localStorage.getItem('muted') === '1'; // remembered between visits
  const lastPlayed = {};  // per sound kind, to avoid machine-gun spam

  function unlock() {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      startFireLoop();
      music = createMusic(ac, master); // the Sound button mutes music too
    }
    if (ac.state === 'suspended') ac.resume();
  }

  function setMuted(value) {
    muted = value;
    localStorage.setItem('muted', value ? '1' : '0');
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ac.currentTime, 0.02);
  }

  // Called once per frame with the game state: plays sounds for new events.
  function handle(state) {
    if (!ac || muted) return;
    for (const ev of state.events) {
      if (ev.kind === 'shot' && ev.tower === 'thornbush') play('thornbush', thorn);
      else if (ev.kind === 'shot' && ev.tower === 'frostbloom') play('frostbloom', frost);
      else if (ev.kind === 'beamStart') play('fire', fireCast);
      else if (ev.kind === 'kill') play('pop', pop);
    }
    // The beam roar is on while any Sunflower is burning something.
    const running = state.phase === 'wave' || state.phase === 'build';
    const beaming = running && state.towers.some((t) => t.type === 'sunflower' && t.targetId);
    fireLoop.gain.setTargetAtTime(beaming ? 0.07 : 0, ac.currentTime, 0.08);
  }

  function play(kind, makeSound) {
    const now = ac.currentTime;
    if (now - (lastPlayed[kind] ?? -1) < MIN_GAP[kind]) return;
    lastPlayed[kind] = now;
    makeSound(now, 0.9 + Math.random() * 0.2); // slight random pitch: less robotic
  }

  // ---------- The sounds ----------

  // Thornbush: a sharp, punchy arrow. A snap of bright noise plus a quick
  // falling "twang".
  function thorn(t, pitch) {
    noiseBurst(t, 0.06, 'bandpass', 3200 * pitch, 1.5, 0.5);
    tone(t, 'triangle', 1100 * pitch, 280 * pitch, 0.09, 0.22);
  }

  // Frostbloom: an ice spell. Three chiming tones (a crystalline chord), a
  // frosty high whoosh sweeping down, and a tiny crack at the start.
  function frost(t, pitch) {
    for (const [mult, vol] of [[1, 0.12], [1.5, 0.08], [2.01, 0.06]]) {
      tone(t, 'sine', 1300 * pitch * mult, 1250 * pitch * mult, 0.5, vol);
    }
    sweep(t, 0.35, 'bandpass', 7000, 2200, 0.18);
    noiseBurst(t, 0.03, 'bandpass', 5000, 2, 0.25);
  }

  // Sunflower lock-on: a fire mage's cast. A roaring whoosh that swells
  // open, plus a deep falling boom underneath.
  function fireCast(t) {
    sweep(t, 0.7, 'lowpass', 300, 2600, 0.55, 800);
    tone(t, 'sine', 130, 45, 0.45, 0.45);
  }

  // Kill: a quiet, soft, low "bloop" (was brighter and louder: tiring in
  // big waves).
  function pop(t, pitch) {
    tone(t, 'sine', 420 * pitch, 160, 0.07, 0.08);
  }

  // Continuous fire roar for active beams: filtered noise with a flicker.
  function startFireLoop() {
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const flicker = ac.createOscillator(); // wobbles the filter: crackling feel
    flicker.frequency.value = 7;
    const depth = ac.createGain();
    depth.gain.value = 350;
    flicker.connect(depth).connect(filter.frequency);
    fireLoop = ac.createGain();
    fireLoop.gain.value = 0;
    src.connect(filter).connect(fireLoop).connect(master);
    src.start();
    flicker.start();
  }

  // ---------- Building blocks ----------

  // A tone gliding from f1 to f2 Hz, fading out over `dur` seconds.
  function tone(t, type, f1, f2, dur, vol) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
    osc.connect(envelope(t, dur, vol));
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // A short burst of filtered noise.
  function noiseBurst(t, dur, type, freq, q, vol) {
    const src = ac.createBufferSource();
    src.buffer = noise;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    src.connect(filter).connect(envelope(t, dur, vol));
    src.start(t, Math.random() * 0.5); // random spot in the noise: never identical
    src.stop(t + dur + 0.05);
  }

  // Noise through a filter whose frequency sweeps f1 -> f2 (-> f3): a whoosh.
  function sweep(t, dur, type, f1, f2, vol, f3) {
    const src = ac.createBufferSource();
    src.buffer = noise;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(f1, t);
    if (f3) {
      filter.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.35);
      filter.frequency.exponentialRampToValueAtTime(f3, t + dur);
    } else {
      filter.frequency.exponentialRampToValueAtTime(f2, t + dur);
    }
    src.connect(filter).connect(envelope(t, dur, vol, dur * 0.25));
    src.start(t, Math.random() * 0.3);
    src.stop(t + dur + 0.05);
  }

  // Volume shape: rise over `attack`, then fade to silence by t + dur.
  function envelope(t, dur, vol, attack = 0.004) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    return g;
  }

  // Music on/off (separate from Sound). Works before unlock too: the choice
  // is stored, and the music reads it when it starts.
  function setMusicOn(value) {
    if (music) music.setOn(value);
    else localStorage.setItem('musicOff', value ? '0' : '1');
  }
  const isMusicOn = () => localStorage.getItem('musicOff') !== '1';

  return { unlock, handle, setMuted, isMuted: () => muted, setMusicOn, isMusicOn };
}
