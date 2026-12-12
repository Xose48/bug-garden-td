// Cartoon bug art. Each bug is drawn seen from above, facing +x (forward),
// in a coordinate system already moved and rotated onto the bug.
// Style: bold colors, dark outlines, big eyes, one prop or trait each.

const OUTLINE = '#1e1410';

// Visual size relative to one tile (the ant is 1).
export const BUG_SIZE = {
  ant: 1, termite: 0.65, silverfish: 1, fireAnt: 1.05,
  cockroach: 1.35, caterpillar: 1.1, snail: 1.25, broodBeetle: 1.6,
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

// Worker Ant: cheerful little laborer in a yellow hard hat.
function ant(ctx, u, t) {
  legs(ctx, u, [0.07, 0, -0.07], 0.19, t, '#3a2216');
  blob(ctx, -0.16 * u, 0, 0.12 * u, 0.095 * u, '#9c4a2a');
  blob(ctx, 0, 0, 0.06 * u, 0.05 * u, '#9c4a2a');
  blob(ctx, 0.12 * u, 0, 0.08 * u, 0.075 * u, '#b0573a');
  antennae(ctx, u, 0.17, 0.3, 0.1, t);
  blob(ctx, 0.09 * u, 0, 0.065 * u, 0.08 * u, '#f6c33b'); // hard hat
  ctx.fillStyle = '#d9a21f';
  ctx.fillRect(0.075 * u, -0.08 * u, 0.03 * u, 0.16 * u); // hat ridge
  eyes(ctx, u, 0.16, 0.04, 0.03);
}

// Termite: pale, tiny, all teeth. Chomps nonstop.
function termite(ctx, u, t) {
  legs(ctx, u, [0.05, 0, -0.05], 0.17, t * 1.3, '#8a6a40');
  blob(ctx, -0.13 * u, 0, 0.13 * u, 0.09 * u, '#f1e2bf');
  blob(ctx, 0.08 * u, 0, 0.09 * u, 0.085 * u, '#d2914a');
  const open = 0.25 + 0.2 * Math.sin(t * 1.5); // mandibles open and close
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(0.15 * u, side * 0.035 * u);
    ctx.rotate(side * open);
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.moveTo(0, -0.02 * u);
    ctx.lineTo(0.09 * u, 0);
    ctx.lineTo(0, 0.02 * u);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  eyes(ctx, u, 0.1, 0.04, 0.022);
}

// Silverfish: sleek, determined speedster leaving streaks behind it.
function silverfish(ctx, u, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; // speed streaks
  for (const y of [-0.06, 0, 0.06]) {
    const len = 0.18 + 0.06 * Math.sin(t + y * 50);
    line(ctx, -0.3 * u, y * u, -(0.3 + len) * u, y * u);
  }
  ctx.strokeStyle = OUTLINE;
  for (const a of [-0.35, 0, 0.35]) { // tail bristles
    line(ctx, -0.22 * u, 0, -0.22 * u - Math.cos(a) * 0.15 * u, Math.sin(a) * 0.15 * u);
  }
  blob(ctx, 0, 0, 0.25 * u, 0.085 * u, '#b9c6d8');
  ctx.strokeStyle = 'rgba(80,95,120,0.6)'; // body segments
  for (const x of [-0.12, -0.04, 0.04]) line(ctx, x * u, -0.07 * u, x * u, 0.07 * u);
  ctx.strokeStyle = OUTLINE;
  for (const side of [-1, 1]) { // antennae swept back by the wind
    line(ctx, 0.22 * u, side * 0.03 * u, 0.12 * u, side * 0.16 * u);
  }
  eyes(ctx, u, 0.17, 0.035, 0.026, { angry: true });
}

// Fire Ant: hot-headed punk with a flickering flame mohawk.
function fireAnt(ctx, u, t) {
  legs(ctx, u, [0.07, 0, -0.07], 0.19, t * 1.1, '#5a1a10');
  blob(ctx, -0.16 * u, 0, 0.125 * u, 0.1 * u, '#d8341f');
  blob(ctx, 0, 0, 0.06 * u, 0.05 * u, '#d8341f');
  blob(ctx, 0.12 * u, 0, 0.08 * u, 0.075 * u, '#e8452c');
  antennae(ctx, u, 0.17, 0.3, 0.1, t);
  const f = 1 + 0.2 * Math.sin(t * 1.7);
  flame(ctx, 0.04 * u, 0, 0.17 * u * f, 0.05 * u, '#ff9a1f');
  flame(ctx, 0.06 * u, 0, 0.1 * u * f, 0.028 * u, '#ffe066');
  eyes(ctx, u, 0.16, 0.04, 0.03, { angry: true });
}

// Cockroach: glossy armored tough guy in shades.
function cockroach(ctx, u, t) {
  legs(ctx, u, [0.1, 0, -0.1], 0.24, t * 0.8, '#3a2010');
  blob(ctx, -0.04 * u, 0, 0.22 * u, 0.14 * u, '#5c3519');
  ctx.strokeStyle = '#2a1608'; // wing split
  line(ctx, -0.25 * u, 0, 0.1 * u, 0);
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; // shine
  ellipse(ctx, -0.08 * u, -0.06 * u, 0.09 * u, 0.025 * u);
  blob(ctx, 0.15 * u, 0, 0.07 * u, 0.11 * u, '#7a4a22'); // head shield
  const wave = Math.sin(t * 0.5) * 0.06;
  for (const side of [-1, 1]) { // long sweeping antennae
    ctx.beginPath();
    ctx.moveTo(0.2 * u, side * 0.04 * u);
    ctx.quadraticCurveTo(0.42 * u, side * (0.1 + wave) * u, 0.38 * u, side * (0.26 + wave) * u);
    ctx.stroke();
  }
  line(ctx, 0.19 * u, -0.05 * u, 0.19 * u, 0.05 * u); // sunglasses bridge
  for (const side of [-1, 1]) {
    blob(ctx, 0.19 * u, side * 0.055 * u, 0.04 * u, 0.04 * u, '#111');
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; // lens glint
    circle(ctx, 0.205 * u, side * 0.055 * u - 0.015 * u, 0.012 * u);
  }
}

// Caterpillar: happy wiggly chain that heals itself. Turns ashy when scorched.
function caterpillar(ctx, u, t, e) {
  const scorched = e.regenBlock > 0;
  const body = scorched ? '#9a9a72' : '#7cc843';
  for (let i = 4; i >= 1; i--) { // tail first, so the head is drawn on top
    const y = Math.sin(t * 0.5 - i * 0.9) * 0.035 * u;
    blob(ctx, -i * 0.085 * u, y, 0.065 * u, 0.065 * u, i % 2 ? body : (scorched ? '#8a8a66' : '#6ab535'));
  }
  blob(ctx, 0.08 * u, 0, 0.085 * u, 0.085 * u, scorched ? '#a8a882' : '#9ad65a');
  for (const side of [-1, 1]) { // antenna nubs
    line(ctx, 0.12 * u, side * 0.04 * u, 0.18 * u, side * 0.08 * u);
    ctx.fillStyle = '#ffd23f';
    circle(ctx, 0.18 * u, side * 0.08 * u, 0.018 * u);
  }
  eyes(ctx, u, 0.11, 0.038, 0.03);
  if (!scorched && e.hp < e.maxHp) { // healing sparkle
    ctx.fillStyle = `rgba(150,255,120,${0.5 + 0.5 * Math.sin(t * 0.6)})`;
    ctx.fillRect(-0.24 * u, -0.012 * u, 0.06 * u, 0.024 * u);
    ctx.fillRect(-0.222 * u, -0.03 * u, 0.024 * u, 0.06 * u);
  }
}

// Snail: sleepy, slimy, in no hurry, with a big purple spiral shell.
function snail(ctx, u, t) {
  const stretch = 1 + 0.04 * Math.sin(t * 0.25); // slow inch-worm stretch
  blob(ctx, 0, 0, 0.26 * u * stretch, 0.085 * u, '#d6c2a4');
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; // slime shine
  ellipse(ctx, 0.05 * u, -0.04 * u, 0.12 * u, 0.02 * u);
  blob(ctx, -0.05 * u, 0, 0.17 * u, 0.17 * u, '#b061c9');
  ctx.strokeStyle = '#7a3a92'; // spiral
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.2) {
    const r = 0.15 * u * (1 - a / (Math.PI * 5.5));
    const x = -0.05 * u + Math.cos(a) * r, y = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  for (const side of [-1, 1]) { // eye stalks
    line(ctx, 0.2 * u, side * 0.03 * u, 0.31 * u, side * 0.08 * u);
  }
  eyes(ctx, u, 0.31, 0.08, 0.03, { sleepy: '#d6c2a4' });
}

// Brood Beetle: crowned, iridescent mother beetle, babies peeking from her back.
function broodBeetle(ctx, u, t) {
  legs(ctx, u, [0.09, 0, -0.09], 0.24, t * 0.6, '#1a2a36');
  for (const side of [-1, 1]) { // two shell halves
    blob(ctx, -0.04 * u, side * 0.07 * u, 0.2 * u, 0.08 * u, side < 0 ? '#3b6e8f' : '#35658a');
  }
  ctx.fillStyle = 'rgba(160,255,230,0.25)'; // iridescent sheen
  ellipse(ctx, -0.07 * u, -0.08 * u, 0.1 * u, 0.025 * u);
  ctx.fillStyle = '#ffe9b0'; // little passengers
  for (const [x, y] of [[-0.12, -0.07], [0, -0.08], [-0.12, 0.07], [0, 0.08]]) {
    circle(ctx, x * u, y * u, 0.022 * u);
  }
  for (const side of [-1, 1]) { // mandibles
    line(ctx, 0.2 * u, side * 0.04 * u, 0.28 * u, side * 0.015 * u);
  }
  blob(ctx, 0.17 * u, 0, 0.06 * u, 0.07 * u, '#22394a');
  ctx.fillStyle = '#f4c430'; // crown: a zigzag band with points facing back
  ctx.beginPath();
  ctx.moveTo(0.15 * u, -0.07 * u);
  for (let i = 0; i <= 6; i++) {
    ctx.lineTo((i % 2 ? 0.1 : 0.04) * u, (-0.07 + i * 0.0233) * u);
  }
  ctx.lineTo(0.15 * u, 0.07 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e04848'; // jewel
  circle(ctx, 0.12 * u, 0, 0.018 * u);
  eyes(ctx, u, 0.19, 0.035, 0.022, { angry: true });
}

// ---------- Drawing helpers ----------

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

// Filled, outlined ellipse: the basic cartoon shape.
function blob(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Big cartoon eyes on the head at x, pupils looking forward.
// opts.angry adds brows; opts.sleepy = lid color covering the back half.
function eyes(ctx, u, x, spread, r, opts = {}) {
  for (const side of [-1, 1]) {
    const ex = x * u, ey = side * spread * u, er = r * u;
    blob(ctx, ex, ey, er, er, '#fff');
    ctx.fillStyle = '#111';
    circle(ctx, ex + er * 0.35, ey, er * 0.5);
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
function legs(ctx, u, xs, reach, t, color) {
  ctx.strokeStyle = color;
  xs.forEach((lx, i) => {
    for (const side of [-1, 1]) {
      const swing = Math.sin(t + i * Math.PI + (side > 0 ? Math.PI : 0)) * 0.05;
      line(ctx, lx * u, side * 0.03 * u, (lx + 0.05 + swing) * u, side * reach * u);
    }
  });
  ctx.strokeStyle = OUTLINE;
}

function antennae(ctx, u, x, len, spread, t) {
  const bob = Math.sin(t * 0.7) * 0.02;
  for (const side of [-1, 1]) {
    line(ctx, x * u, side * 0.02 * u, (x + len * 0.4) * u, side * (spread + bob) * u);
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
