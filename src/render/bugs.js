// Bug art: creatures of an RPG world. Still animals (no clothes, no props),
// but with exaggerated monster features: big jaws, spikes, horns, glowing
// parts, and soft shaded bodies. Each bug is drawn seen from above, facing +x,
// in a coordinate system already moved and rotated onto the bug.

const OUTLINE = '#1e1410';

// Visual size relative to one tile (the ant is 1).
export const BUG_SIZE = {
  ant: 1, termite: 0.7, silverfish: 1, fireAnt: 1.05,
  cockroach: 1.35, caterpillar: 1.1, snail: 1.25, broodBeetle: 1.6,
};

// Main body color of each bug, for death particles.
export const BUG_COLOR = {
  ant: '#a5482a', termite: '#f1e2bf', silverfish: '#b9c6d8', fireAnt: '#ff7a1a',
  cockroach: '#5c3519', caterpillar: '#7cc843', snail: '#8f4fb0', broodBeetle: '#2f6a8c',
};

// Draws bug `e`. u = pixels for "one ant-size unit", t = animation clock.
export function drawBug(ctx, e, tile, time) {
  const u = tile * BUG_SIZE[e.type];
  const t = time * 14 + e.id * 1.7; // per-bug phase so a swarm doesn't march in sync
  ctx.lineWidth = Math.max(1, tile * 0.025);
  ctx.strokeStyle = OUTLINE;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Lookup table of functions instead of a big switch statement.
  const draw = { ant, termite, silverfish, fireAnt, cockroach, caterpillar, snail, broodBeetle }[e.type];
  draw(ctx, u, t, e);
  if (e.slowTimer > 0) { // chilled: frosty overlay
    ctx.fillStyle = 'rgba(170,220,255,0.45)';
    circle(ctx, 0, 0, u * 0.24);
  }
}

// ---------- The bugs ----------

// Worker Ant: the common grunt. Oversized snapping mandibles, striped abdomen.
function ant(ctx, u, t) {
  legs(ctx, u, [0.07, 0, -0.07], 0.19, t, '#3a2216');
  blob(ctx, -0.17 * u, 0, 0.13 * u, 0.1 * u, '#a5482a');
  bands(ctx, u, [-0.21, -0.14], 0.085, '#6e2a14');
  blob(ctx, 0, 0, 0.06 * u, 0.05 * u, '#a5482a');
  mandibles(ctx, u, 0.17, 0.11, 0.035, 0.2 + 0.15 * Math.sin(t * 0.8), '#5a2414');
  blob(ctx, 0.12 * u, 0, 0.085 * u, 0.08 * u, '#b9583a');
  elbowAntennae(ctx, u, 0.17, t);
  eyes(ctx, u, 0.15, 0.045, 0.03);
}

// Termite: pale, soft-bodied, with a huge armored head and chomping jaws.
function termite(ctx, u, t) {
  legs(ctx, u, [0.05, 0, -0.05], 0.17, t * 1.3, '#8a6a40');
  blob(ctx, -0.13 * u, 0, 0.14 * u, 0.095 * u, '#f1e2bf');
  bands(ctx, u, [-0.2, -0.13, -0.06], 0.08, 'rgba(160,120,70,0.5)');
  mandibles(ctx, u, 0.14, 0.12, 0.04, 0.25 + 0.25 * Math.sin(t * 1.5), '#fff5dc');
  blob(ctx, 0.08 * u, 0, 0.1 * u, 0.095 * u, '#d2914a');
  eyes(ctx, u, 0.1, 0.045, 0.022);
}

// Silverfish: sleek darting predator with fin-like scales and whip antennae.
function silverfish(ctx, u, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; // speed streaks
  for (const y of [-0.06, 0, 0.06]) {
    const len = 0.18 + 0.06 * Math.sin(t + y * 50);
    line(ctx, -0.3 * u, y * u, -(0.3 + len) * u, y * u);
  }
  ctx.strokeStyle = OUTLINE;
  for (const a of [-0.4, 0, 0.4]) { // tail bristles
    line(ctx, -0.22 * u, 0, -0.22 * u - Math.cos(a) * 0.17 * u, Math.sin(a) * 0.17 * u);
  }
  for (const side of [-1, 1]) { // side fins, rippling
    for (let i = 0; i < 4; i++) {
      const x = (0.1 - i * 0.08) * u;
      const ripple = Math.sin(t * 1.2 - i) * 0.015 * u;
      spike(ctx, x, side * 0.07 * u, x - 0.06 * u, side * (0.13 * u + ripple), 0.025 * u, '#8fa3bf');
    }
  }
  blob(ctx, 0, 0, 0.25 * u, 0.085 * u, '#b9c6d8');
  ctx.strokeStyle = 'rgba(80,95,120,0.6)'; // body segments
  for (const x of [-0.12, -0.04, 0.04]) line(ctx, x * u, -0.07 * u, x * u, 0.07 * u);
  ctx.strokeStyle = OUTLINE;
  const whip = Math.sin(t * 0.9) * 0.04;
  for (const side of [-1, 1]) { // long whip antennae, swept back
    ctx.beginPath();
    ctx.moveTo(0.22 * u, side * 0.03 * u);
    ctx.quadraticCurveTo(0.34 * u, side * 0.1 * u, 0.2 * u, side * (0.22 + whip) * u);
    ctx.stroke();
  }
  eyes(ctx, u, 0.17, 0.035, 0.026, { angry: true });
}

// Fire Ant: a living ember. Lava cracks glow through its dark shell,
// a plume of fire streams off its head.
function fireAnt(ctx, u, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 0.6);
  glow(ctx, -0.12 * u, 0, 0.3 * u, `rgba(255,120,30,${0.25 + 0.15 * pulse})`); // heat aura
  legs(ctx, u, [0.07, 0, -0.07], 0.19, t * 1.1, '#3a0e08');
  blob(ctx, -0.17 * u, 0, 0.135 * u, 0.105 * u, '#7a1a0e');
  ctx.save(); // lava cracks, glowing
  ctx.shadowColor = '#ff8a1f';
  ctx.shadowBlur = u * 0.06;
  ctx.strokeStyle = `rgb(255,${150 + 60 * pulse},40)`;
  ctx.lineWidth = Math.max(1, u * 0.02);
  ctx.beginPath();
  ctx.moveTo(-0.27 * u, -0.02 * u);
  ctx.lineTo(-0.2 * u, 0.03 * u);
  ctx.lineTo(-0.14 * u, -0.03 * u);
  ctx.lineTo(-0.07 * u, 0.02 * u);
  ctx.moveTo(-0.2 * u, 0.03 * u);
  ctx.lineTo(-0.18 * u, 0.08 * u);
  ctx.stroke();
  ctx.restore();
  blob(ctx, 0, 0, 0.06 * u, 0.05 * u, '#9a2414');
  mandibles(ctx, u, 0.17, 0.1, 0.035, 0.25 + 0.15 * Math.sin(t), '#3a0e08');
  blob(ctx, 0.12 * u, 0, 0.08 * u, 0.075 * u, '#c4321c');
  const f = 1 + 0.25 * Math.sin(t * 1.7);
  flame(ctx, 0.08 * u, 0, 0.22 * u * f, 0.055 * u, '#ff7a1a');
  flame(ctx, 0.09 * u, 0, 0.13 * u * f, 0.03 * u, '#ffe066');
  eyes(ctx, u, 0.16, 0.042, 0.028, { angry: true, pupil: '#ffcc33' });
}

// Cockroach: a heavy armored brute. Thick chitin plates and a ramming horn.
function cockroach(ctx, u, t) {
  legs(ctx, u, [0.1, 0, -0.1], 0.25, t * 0.8, '#2a1608', true);
  blob(ctx, -0.04 * u, 0, 0.23 * u, 0.145 * u, '#5c3519');
  ctx.strokeStyle = 'rgba(30,15,5,0.7)'; // overlapping armor plates
  for (const x of [-0.18, -0.1, -0.02]) {
    ctx.beginPath();
    ctx.ellipse(x * u, 0, 0.05 * u, 0.13 * u, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  line(ctx, -0.26 * u, 0, 0.06 * u, 0);
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; // glossy shine
  ellipse(ctx, -0.08 * u, -0.07 * u, 0.1 * u, 0.025 * u);
  spike(ctx, 0.2 * u, 0, 0.33 * u, 0, 0.04 * u, '#3a2010'); // ramming horn
  blob(ctx, 0.15 * u, 0, 0.075 * u, 0.115 * u, '#7a4a22'); // head shield
  const wave = Math.sin(t * 0.5) * 0.06;
  for (const side of [-1, 1]) { // long sweeping antennae
    ctx.beginPath();
    ctx.moveTo(0.18 * u, side * 0.06 * u);
    ctx.quadraticCurveTo(0.42 * u, side * (0.12 + wave) * u, 0.38 * u, side * (0.28 + wave) * u);
    ctx.stroke();
  }
  eyes(ctx, u, 0.17, 0.07, 0.025, { angry: true, pupil: '#ffd23f' });
}

// Caterpillar: a regenerating spiny crawler with warning eyespots.
// Glows green while healing; turns ashy while fire blocks the healing.
function caterpillar(ctx, u, t, e) {
  const scorched = e.regenBlock > 0;
  const healing = !scorched && e.hp < e.maxHp;
  if (healing) glow(ctx, -0.12 * u, 0, 0.32 * u, `rgba(140,255,110,${0.25 + 0.15 * Math.sin(t * 0.6)})`);
  for (let i = 4; i >= 1; i--) { // tail first, so the head is drawn on top
    const y = Math.sin(t * 0.5 - i * 0.9) * 0.035 * u;
    const x = -i * 0.085 * u;
    for (const side of [-1, 1]) { // spiny tufts with yellow tips
      spike(ctx, x, y + side * 0.05 * u, x - 0.02 * u, y + side * 0.11 * u, 0.02 * u, scorched ? '#777760' : '#ffd23f');
    }
    blob(ctx, x, y, 0.065 * u, 0.065 * u, scorched ? '#9a9a72' : (i % 2 ? '#7cc843' : '#5fae32'));
    if (i % 2 === 0) { // false eyespots to scare predators
      ctx.fillStyle = scorched ? '#55554a' : '#1e3a8a';
      circle(ctx, x, y, 0.025 * u);
      ctx.fillStyle = '#fff';
      circle(ctx, x + 0.008 * u, y - 0.008 * u, 0.008 * u);
    }
  }
  for (const side of [-1, 1]) { // little horns
    spike(ctx, 0.12 * u, side * 0.05 * u, 0.2 * u, side * 0.1 * u, 0.02 * u, scorched ? '#777760' : '#e05a2a');
  }
  blob(ctx, 0.08 * u, 0, 0.085 * u, 0.085 * u, scorched ? '#a8a882' : '#9ad65a');
  eyes(ctx, u, 0.11, 0.038, 0.03);
}

// Snail: an ancient, sleepy giant. Its shell has grown magic crystals.
function snail(ctx, u, t) {
  const stretch = 1 + 0.04 * Math.sin(t * 0.25); // slow inch-worm stretch
  blob(ctx, 0, 0, 0.27 * u * stretch, 0.09 * u, '#cdb79a');
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; // slime shine
  ellipse(ctx, 0.07 * u, -0.045 * u, 0.12 * u, 0.02 * u);
  blob(ctx, -0.05 * u, 0, 0.17 * u, 0.17 * u, '#8f4fb0');
  ctx.strokeStyle = '#5e2a7a'; // spiral
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.2) {
    const r = 0.15 * u * (1 - a / (Math.PI * 5.5));
    const x = -0.05 * u + Math.cos(a) * r, y = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  // Crystals growing out of the shell, softly glowing.
  const shimmer = 0.6 + 0.4 * Math.sin(t * 0.3);
  ctx.save();
  ctx.shadowColor = '#7ff3ff';
  ctx.shadowBlur = u * 0.05 * shimmer;
  for (const [x, y, len] of [[-0.13, -0.08, 0.13], [0.0, -0.1, 0.1], [-0.11, 0.09, 0.12]]) {
    spike(ctx, x * u, y * u, x * u - 0.03 * u, (y + Math.sign(y) * len) * u, 0.07 * u, '#9ff4ff');
  }
  ctx.restore();
  for (const side of [-1, 1]) { // eye stalks
    line(ctx, 0.2 * u, side * 0.03 * u, 0.31 * u, side * 0.08 * u);
  }
  eyes(ctx, u, 0.31, 0.08, 0.03, { sleepy: '#cdb79a' });
}

// Brood Beetle: the hive mother. Massive stag jaws, a horned crest,
// and glowing egg sacs on her back that hatch when she falls.
function broodBeetle(ctx, u, t) {
  legs(ctx, u, [0.09, 0, -0.09], 0.25, t * 0.6, '#1a2a36', true);
  for (const side of [-1, 1]) { // two shell halves
    blob(ctx, -0.04 * u, side * 0.075 * u, 0.2 * u, 0.085 * u, side < 0 ? '#2f6a8c' : '#2a5f84');
  }
  ctx.fillStyle = 'rgba(160,255,230,0.25)'; // iridescent sheen
  ellipse(ctx, -0.07 * u, -0.09 * u, 0.1 * u, 0.025 * u);
  const pulse = 0.5 + 0.5 * Math.sin(t * 0.4);
  for (const [x, y] of [[-0.14, -0.07], [-0.02, -0.085], [-0.14, 0.07], [-0.02, 0.085]]) {
    glow(ctx, x * u, y * u, 0.07 * u, `rgba(255,235,150,${0.4 + 0.35 * pulse})`);
    blob(ctx, x * u, y * u, 0.034 * u, 0.034 * u, '#fff1b8'); // egg sacs
  }
  mandibles(ctx, u, 0.2, 0.16, 0.06, 0.15 + 0.1 * Math.sin(t * 0.5), '#132029', true);
  blob(ctx, 0.16 * u, 0, 0.07 * u, 0.085 * u, '#1d3445');
  spike(ctx, 0.14 * u, 0, 0.02 * u, 0, 0.035 * u, '#132029'); // crest horn, swept back
  eyes(ctx, u, 0.19, 0.05, 0.024, { angry: true, pupil: '#ff5a5a' });
}

// ---------- Drawing helpers ----------

// Mix a "#rrggbb" color toward white (amt > 0) or black (amt < 0).
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255]; // >> and & pick out bytes, like Java
  const f = (c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  return `rgb(${ch.map(f).join(',')})`;
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The basic shape: an outlined ellipse with soft shading, so it looks round.
function blob(ctx, x, y, rx, ry, color) {
  if (!color.startsWith('#')) { // rgba colors: flat fill
    ctx.fillStyle = color;
  } else {
    const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 0, x, y, Math.max(rx, ry));
    g.addColorStop(0, shade(color, 0.35));
    g.addColorStop(0.55, color);
    g.addColorStop(1, shade(color, -0.35));
    ctx.fillStyle = g;
  }
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// A soft radial glow (fades to transparent at the edge).
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  circle(ctx, x, y, r);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// A filled, outlined triangle from a base point (x1,y1) to a tip (x2,y2).
function spike(ctx, x1, y1, x2, y2, width, color) {
  const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
  const dx = Math.cos(a) * width / 2, dy = Math.sin(a) * width / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 + dx, y1 + dy);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x1 - dx, y1 - dy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// Dark curved stripes across an abdomen.
function bands(ctx, u, xs, half, color) {
  ctx.strokeStyle = color;
  for (const x of xs) {
    ctx.beginPath();
    ctx.moveTo(x * u, -half * u);
    ctx.quadraticCurveTo((x + 0.025) * u, 0, x * u, half * u);
    ctx.stroke();
  }
  ctx.strokeStyle = OUTLINE;
}

// Curved pincers starting at x, `len` long, opening by `open` radians.
function mandibles(ctx, u, x, len, spread, open, color, thick = false) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x * u, side * spread * u);
    ctx.rotate(side * open);
    ctx.fillStyle = color;
    ctx.beginPath(); // crescent shape curving inward
    ctx.moveTo(0, side * -0.015 * u);
    ctx.quadraticCurveTo(len * 0.7 * u, side * (thick ? 0.05 : 0.035) * u, len * u, side * -0.03 * u);
    ctx.quadraticCurveTo(len * 0.6 * u, side * 0.005 * u, 0, side * 0.02 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// Big eyes on the head at x, pupils looking forward.
// opts.angry adds brows; opts.sleepy = lid color over the back half;
// opts.pupil = glowing pupil color for menacing bugs.
function eyes(ctx, u, x, spread, r, opts = {}) {
  for (const side of [-1, 1]) {
    const ex = x * u, ey = side * spread * u, er = r * u;
    blob(ctx, ex, ey, er, er, '#ffffff');
    ctx.save();
    if (opts.pupil) { ctx.shadowColor = opts.pupil; ctx.shadowBlur = er; }
    ctx.fillStyle = opts.pupil ?? '#111';
    circle(ctx, ex + er * 0.35, ey, er * 0.5);
    ctx.restore();
    ctx.fillStyle = '#fff';
    circle(ctx, ex + er * 0.5, ey - er * 0.2, er * 0.15); // sparkle
    if (opts.sleepy) {
      ctx.fillStyle = opts.sleepy;
      ctx.beginPath();
      ctx.arc(ex, ey, er, Math.PI / 2, Math.PI * 1.5);
      ctx.fill();
      ctx.stroke();
    }
    if (opts.angry) {
      ctx.lineWidth *= 1.6;
      line(ctx, ex - er * 0.3, ey + side * er * 1.05, ex + er * 0.9, ey + side * er * 0.2);
      ctx.lineWidth /= 1.6;
    }
  }
}

// Pairs of legs at the given x positions, swinging in a walking rhythm.
// spiky = little barbs on the legs (heavy bugs).
function legs(ctx, u, xs, reach, t, color, spiky = false) {
  ctx.strokeStyle = color;
  const w = ctx.lineWidth;
  ctx.lineWidth = w * 1.3;
  xs.forEach((lx, i) => {
    for (const side of [-1, 1]) {
      const swing = Math.sin(t + i * Math.PI + (side > 0 ? Math.PI : 0)) * 0.05;
      const kx = (lx + 0.03 + swing * 0.5) * u, ky = side * reach * 0.55 * u; // knee
      const fx = (lx + 0.05 + swing) * u, fy = side * reach * u;           // foot
      ctx.beginPath();
      ctx.moveTo(lx * u, side * 0.03 * u);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      if (spiky) line(ctx, kx, ky, kx + 0.03 * u, ky - side * 0.01 * u);
    }
  });
  ctx.lineWidth = w;
  ctx.strokeStyle = OUTLINE;
}

// Antennae with an elbow joint, like real ants have.
function elbowAntennae(ctx, u, x, t) {
  const bob = Math.sin(t * 0.7) * 0.02;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x * u, side * 0.03 * u);
    ctx.lineTo((x + 0.05) * u, side * 0.11 * u);
    ctx.lineTo((x + 0.13) * u, side * (0.13 + bob) * u);
    ctx.stroke();
  }
}

// Teardrop flame pointing backwards (-x) from (x, y).
function flame(ctx, x, y, len, width, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + width, y);
  ctx.quadraticCurveTo(x, y - width * 1.6, x - len, y);
  ctx.quadraticCurveTo(x, y + width * 1.6, x + width, y);
  ctx.fill();
}
