// Visual-only effects: death pop, particles, corpses, floating gold numbers.
// They react to `state.events` but never change the game, so they can use
// Math.random() freely (game logic must use the seeded rng instead).

import { drawBug, BUG_SIZE, BUG_COLOR } from './bugs.js';

const CORPSE_SECONDS = 10;  // how long a corpse stays
const CORPSE_FADE = 3;      // fades out during its last 3 seconds
const SQUISH_SECONDS = 0.15;
const STREAK_SECONDS = 0.12; // hitscan thorn streak: a brief flash

export function createEffects() {
  let corpses = [], particles = [], texts = [], rings = [], streaks = [], blasts = [];
  let lastState = null, lastTime = 0;

  // Read new events and advance all effects by the game time that passed.
  // Using game time means effects pause on game over and speed up with
  // the debug speed control.
  function sync(state) {
    if (state !== lastState) { // a restart swapped in a new game: start clean
      corpses = []; particles = []; texts = []; rings = []; streaks = []; blasts = [];
      lastState = state;
      lastTime = state.time;
    }
    const dt = state.time - lastTime;
    lastTime = state.time;

    // main.js empties the list after effects and sound have both seen it.
    for (const ev of state.events) {
      if (ev.kind === 'kill') onKill(state, ev);
      else if (ev.kind === 'streak') streaks.push({ ...ev, age: 0 });
      // Expanding filled rings: Frost Burst (icy), Solar Flare (fiery),
      // and a golden pop when a tower is upgraded.
      else if (ev.kind === 'frostBurst') blasts.push({ ...ev, rgb: '170,225,255', life: 0.3, age: 0 });
      else if (ev.kind === 'flare') blasts.push({ ...ev, rgb: '255,150,40', life: 0.45, age: 0 });
      else if (ev.kind === 'upgrade') blasts.push({ ...ev, radius: 0.7, rgb: '255,215,80', life: 0.4, age: 0 });
    }
    for (const b of blasts) b.age += dt;
    blasts = blasts.filter((b) => b.age < b.life);

    for (const c of corpses) c.age += dt;
    for (const p of particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.9; // drag: particles slow down quickly
      p.vy *= 0.9;
    }
    for (const t of texts) t.age += dt;
    for (const r of rings) r.age += dt;
    for (const s of streaks) s.age += dt;
    streaks = streaks.filter((s) => s.age < STREAK_SECONDS);
    // Keep only effects that are still alive.
    corpses = corpses.filter((c) => c.age < CORPSE_SECONDS);
    particles = particles.filter((p) => p.age < p.life);
    texts = texts.filter((t) => t.age < 0.9);
    rings = rings.filter((r) => r.age < 0.25);
  }

  function onKill(state, ev) {
    corpses.push({
      ...ev, // copy all event fields (spread syntax), including its facing angle
      tilt: (Math.random() - 0.5) * 0.6, // lands slightly askew
      age: 0,
    });
    const size = BUG_SIZE[ev.type];
    const count = Math.round(8 + 6 * size);
    for (let i = 0; i < count; i++) {
      const dir = Math.random() * Math.PI * 2;
      const speed = (1.5 + Math.random() * 2.5) * size; // tiles per second
      particles.push({
        x: ev.x, y: ev.y,
        vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed,
        r: (0.03 + Math.random() * 0.04) * size, // radius in tiles
        color: Math.random() < 0.3 ? '#ffffff' : BUG_COLOR[ev.type],
        age: 0, life: 0.35 + Math.random() * 0.25,
      });
    }
    rings.push({ x: ev.x, y: ev.y, size, age: 0 });
    texts.push({ x: ev.x, y: ev.y, text: `+${ev.reward}`, age: 0 });
  }

  // Drawn under the living bugs.
  function drawGround(ctx, tile, px) {
    for (const c of corpses) {
      const fade = Math.min(1, (CORPSE_SECONDS - c.age) / CORPSE_FADE);
      // Squish: flattened and wide at first, settling over SQUISH_SECONDS.
      const k = Math.max(0, 1 - c.age / SQUISH_SECONDS);
      ctx.save();
      ctx.globalAlpha = 0.85 * fade;
      ctx.translate(px(c.x), px(c.y));
      ctx.rotate(c.angle + c.tilt);
      ctx.scale(1 + 0.35 * k, 0.85 - 0.3 * k);
      ctx.filter = 'grayscale(0.6) brightness(0.55)'; // dead and dull
      // Frozen pose: animation time fixed, no slow or healing effects.
      drawBug(ctx, { type: c.type, id: c.id, hp: 1, maxHp: 1, slowTimer: 0, regenBlock: 1 }, tile, 0);
      ctx.restore();
    }
  }

  // Drawn on top of everything on the map.
  function drawAir(ctx, tile, px) {
    // Hitscan thorn: a sharp streak from the bush to the bug that thins and
    // fades fast, with a bright tip where it struck.
    ctx.lineCap = 'round';
    for (const s of streaks) {
      const k = 1 - s.age / STREAK_SECONDS; // 1 -> 0
      ctx.strokeStyle = `rgba(230,255,190,${0.9 * k})`;
      ctx.lineWidth = Math.max(1, tile * 0.09 * k);
      ctx.beginPath();
      ctx.moveTo(px(s.x1), px(s.y1));
      ctx.lineTo(px(s.x2), px(s.y2));
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${k})`;
      ctx.beginPath();
      ctx.arc(px(s.x2), px(s.y2), tile * 0.12 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of blasts) {
      const t = b.age / b.life; // 0 -> 1
      const radius = tile * b.radius * (0.3 + 0.7 * Math.sqrt(t)); // fast at first
      ctx.fillStyle = `rgba(${b.rgb},${0.3 * (1 - t)})`;
      ctx.strokeStyle = `rgba(${b.rgb},${0.9 * (1 - t)})`;
      ctx.lineWidth = Math.max(1, tile * 0.07 * (1 - t));
      ctx.beginPath();
      ctx.arc(px(b.x), px(b.y), radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const r of rings) { // quick expanding white "pop" ring
      const t = r.age / 0.25;
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - t)})`;
      ctx.lineWidth = Math.max(1, tile * 0.06 * (1 - t));
      ctx.beginPath();
      ctx.arc(px(r.x), px(r.y), tile * r.size * (0.15 + 0.35 * t), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px(p.x), px(p.y), p.r * tile, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = `bold ${Math.round(tile * 0.38)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = Math.max(2, tile * 0.08);
    for (const t of texts) { // "+3" rising and fading
      const a = 1 - t.age / 0.9;
      const x = px(t.x), y = px(t.y) - tile * (0.3 + 0.7 * (t.age / 0.9));
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#3a2a05';
      ctx.strokeText(t.text, x, y);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(t.text, x, y);
    }
    ctx.globalAlpha = 1;
  }

  return { sync, drawGround, drawAir };
}
