// Background music, synthesized live (no audio files): a short, cheerful,
// casual RPG-style loop. 8 bars in C major: plucked chord arpeggios, a soft
// bass, and a simple flute-like melody that plays every other round so the
// loop doesn't wear thin.
//
// How it plays: Web Audio can schedule notes at exact future times. A timer
// wakes up every 200 ms and schedules everything due in the next half
// second ("look-ahead scheduling"), so timing stays steady even if the page
// is busy.

const BPM = 100;
const BEAT = 60 / BPM;   // seconds per beat
const VOLUME = 0.22;

// One chord per bar, as MIDI note numbers (60 = middle C).
// C, G, Am, F, C, G, F, G: a classic happy progression.
const CHORDS = [
  [60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60],
  [60, 64, 67], [55, 59, 62], [53, 57, 60], [55, 59, 62],
];
// Melody per bar: [start beat, MIDI note, length in beats].
const MELODY = [
  [[0, 76, 1], [1, 79, 1], [2, 81, 2]],
  [[0, 79, 1.5], [1.5, 76, 0.5], [2, 74, 2]],
  [[0, 72, 1], [1, 74, 1], [2, 76, 2]],
  [[0, 72, 3]],
  [[0, 76, 1], [1, 79, 1], [2, 84, 1], [3, 81, 1]],
  [[0, 79, 2], [2, 74, 2]],
  [[0, 77, 1], [1, 76, 1], [2, 74, 1], [3, 72, 1]],
  [[0, 74, 3]],
];
const ARP = [0, 1, 2, 1, 0, 1, 2, 1]; // which chord note on each eighth note

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12); // ** = power, like Python

// `ac` = the AudioContext, `out` = the node to play into.
export function createMusic(ac, out) {
  const gain = ac.createGain();
  let on = localStorage.getItem('musicOff') !== '1'; // remembered between visits
  gain.gain.value = on ? VOLUME : 0;
  gain.connect(out);

  let bar = 0, round = 0;
  let nextBarAt = ac.currentTime + 0.1;

  function scheduler() {
    // After the tab slept, don't try to catch up on missed bars.
    if (nextBarAt < ac.currentTime) nextBarAt = ac.currentTime + 0.05;
    while (nextBarAt < ac.currentTime + 0.5) {
      if (on) scheduleBar(bar, round, nextBarAt);
      nextBarAt += 4 * BEAT;
      bar = (bar + 1) % CHORDS.length;
      if (bar === 0) round++;
    }
  }
  setInterval(scheduler, 200);

  function scheduleBar(b, r, t) {
    const chord = CHORDS[b];
    // Bass: the chord's root, an octave down, on beats 1 and 3.
    note(t, freq(chord[0] - 12), 'sine', 0.01, 1.6 * BEAT, 0.5);
    note(t + 2 * BEAT, freq(chord[0] - 12), 'sine', 0.01, 1.6 * BEAT, 0.4);
    // Plucked arpeggio on every eighth note.
    ARP.forEach((i, k) => note(t + k * BEAT / 2, freq(chord[i]), 'triangle', 0.005, 0.35, 0.22));
    // Melody on every other round.
    if (r % 2 === 1) {
      for (const [beat, midi, len] of MELODY[b]) {
        note(t + beat * BEAT, freq(midi), 'sine', 0.03, len * BEAT * 0.95, 0.3, true);
      }
    }
  }

  // One note: rises over `attack`, fades out over `dur`. `vibrato` adds a
  // slight wobble that makes the sine sound like a soft flute.
  function note(t, f, type, attack, dur, vol, vibrato = false) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    if (vibrato) {
      const lfo = ac.createOscillator();
      const depth = ac.createGain();
      lfo.frequency.value = 5;
      depth.gain.value = f * 0.006;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env).connect(gain);
    osc.start(t);
    osc.stop(t + dur + 0.1);
  }

  function setOn(value) {
    on = value;
    localStorage.setItem('musicOff', on ? '0' : '1');
    gain.gain.setTargetAtTime(on ? VOLUME : 0, ac.currentTime, 0.1); // quick fade
  }

  return { setOn, isOn: () => on };
}
