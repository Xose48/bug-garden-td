// The static ground: textured grass and a worn dirt path.
// It never changes during a game, so it is drawn ONCE into an off-screen
// canvas (re-drawn only when the tile size changes) and each frame just
// copies that image: much cheaper than redrawing thousands of grass blades.
//
// Uses the seeded rng so the texture looks the same every time (no
// "shimmering" when the window is resized).

import { pointAtDistance, pathLength } from '../game/path.js';
import { createRng } from '../game/rng.js';

export function buildTerrain(map, tile, dpr) {
  const { cols, rows, waypoints } = map;
  const w = cols * tile, h = rows * tile;
  const canvas = document.createElement('canvas'); // never added to the page
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const rand = createRng(7);
  const between = (a, b) => a + rand() * (b - a);
  const P = (v) => (v + 0.5) * tile; // tile center coordinate -> pixels

  drawGrass();
  drawPath();
  drawEdgeTufts();
  return canvas;

  // ---------- Grass ----------
  function drawGrass() {
    // Checkerboard base (keeps the grid readable), each tile slightly varied.
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const light = (r + c) % 2 === 0 ? 50 : 47; // HSL lightness %
        ctx.fillStyle = `hsl(${between(96, 104)}, 42%, ${light + between(-1.5, 1.5)}%)`;
        ctx.fillRect(c * tile, r * tile, tile, tile);
      }
    }
    // Big soft light/dark patches: breaks up the flat look.
    for (let i = 0; i < cols * rows * 0.25; i++) {
      const x = between(0, w), y = between(0, h), rad = tile * between(0.8, 2);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const tint = rand() < 0.5 ? '40,80,20' : '220,255,170';
      g.addColorStop(0, `rgba(${tint},0.09)`);
      g.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // Grass blades: short leaning strokes, dark and light.
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, tile * 0.03);
    for (let i = 0; i < cols * rows * 22; i++) {
      const x = between(0, w), y = between(0, h);
      const len = tile * between(0.07, 0.15), lean = tile * between(-0.05, 0.05);
      ctx.strokeStyle = rand() < 0.6 ? 'rgba(50,110,40,0.55)' : 'rgba(170,225,130,0.55)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - len);
      ctx.stroke();
    }
    // A few tiny flowers and clover clumps for personality.
    for (let i = 0; i < cols * rows * 0.35; i++) {
      const x = between(0, w), y = between(0, h);
      if (rand() < 0.5) {
        ctx.fillStyle = rand() < 0.5 ? '#fff8e8' : '#ffe066';
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          dot(x + Math.cos(a) * tile * 0.035, y + Math.sin(a) * tile * 0.035, tile * 0.028);
        }
        ctx.fillStyle = '#f2a33a';
        dot(x, y, tile * 0.018);
      } else {
        ctx.fillStyle = 'rgba(60,130,50,0.7)';
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2 + 0.5;
          dot(x + Math.cos(a) * tile * 0.04, y + Math.sin(a) * tile * 0.04, tile * 0.035);
        }
      }
    }
  }

  // ---------- Dirt path ----------
  function drawPath() {
    // Worn, darker grass just around the path.
    strokePath(ctx, tile * 1.08, 'rgba(70,95,35,0.28)');

    // The path is built on its own layer so the texture can be clipped to it.
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const lc = layer.getContext('2d');
    lc.scale(dpr, dpr);

    // Shape: edge and dirt strokes, plus random bumps so the border is rough.
    strokePath(lc, tile * 0.9, '#9a7048');
    bumpsAlongPath(lc, 0.42, 0.05, 0.1, '#9a7048');
    strokePath(lc, tile * 0.72, '#c99a62');
    bumpsAlongPath(lc, 0.34, 0.04, 0.09, '#c99a62');

    // "source-atop": from here on, paint only where the path already is.
    lc.globalCompositeOperation = 'source-atop';
    // Light and dark blotches in the dirt.
    for (let i = 0; i < cols * rows * 0.8; i++) {
      const x = between(0, w), y = between(0, h), rad = tile * between(0.15, 0.5);
      lc.fillStyle = rand() < 0.5 ? 'rgba(120,80,40,0.16)' : 'rgba(240,210,160,0.16)';
      lc.beginPath();
      lc.ellipse(x, y, rad, rad * between(0.5, 1), between(0, 3), 0, Math.PI * 2);
      lc.fill();
    }
    // Trodden middle: many feet have packed it down darker.
    strokePath(lc, tile * 0.4, 'rgba(110,70,35,0.14)');
    // Grit: lots of tiny dark and light specks.
    for (let i = 0; i < cols * rows * 60; i++) {
      lc.fillStyle = rand() < 0.6 ? 'rgba(90,55,25,0.35)' : 'rgba(255,235,200,0.35)';
      const s = Math.max(1, tile * between(0.015, 0.03));
      lc.fillRect(between(0, w), between(0, h), s, s);
    }
    // Little footprint marks: pairs of dots, facing along the path.
    const length = pathLength(waypoints);
    for (let d = 0; d < length; d += between(0.12, 0.3)) {
      const { x, y, nx, ny } = alongPath(d, between(-0.25, 0.25));
      lc.fillStyle = 'rgba(80,50,20,0.22)';
      dot(x + nx * tile * 0.03, y + ny * tile * 0.03, tile * 0.018, lc);
      dot(x - nx * tile * 0.03, y - ny * tile * 0.03, tile * 0.018, lc);
    }
    // Pebbles: small stones with a shadow and a highlight.
    for (let d = 0; d < length; d += between(0.25, 0.7)) {
      const { x, y } = alongPath(d, between(-0.38, 0.38));
      const r = tile * between(0.03, 0.06);
      lc.fillStyle = 'rgba(60,40,20,0.35)';
      lc.beginPath(); lc.ellipse(x + r * 0.3, y + r * 0.4, r, r * 0.7, 0, 0, Math.PI * 2); lc.fill();
      lc.fillStyle = `hsl(${between(25, 40)}, 15%, ${between(55, 72)}%)`;
      lc.beginPath(); lc.ellipse(x, y, r, r * 0.75, between(0, 3), 0, Math.PI * 2); lc.fill();
      lc.fillStyle = 'rgba(255,255,255,0.4)';
      dot(x - r * 0.3, y - r * 0.3, r * 0.3, lc);
    }
    // Inner shadow along the top-left edge: the path sits slightly lower.
    lc.lineJoin = 'round';
    lc.lineCap = 'round';
    lc.save();
    lc.translate(-tile * 0.04, -tile * 0.04);
    lc.globalCompositeOperation = 'source-atop';
    strokeRing(lc, 'rgba(60,35,15,0.25)');
    lc.restore();

    ctx.drawImage(layer, 0, 0, w, h);
  }

  // Grass tufts overhanging the path border.
  function drawEdgeTufts() {
    const length = pathLength(waypoints);
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, tile * 0.035);
    for (let d = 0; d < length; d += between(0.15, 0.4)) {
      const side = rand() < 0.5 ? -1 : 1;
      const { x, y } = alongPath(d, side * between(0.4, 0.47));
      ctx.strokeStyle = rand() < 0.5 ? '#5a9e46' : '#7cc260';
      for (let k = 0; k < 3; k++) {
        const lean = tile * (k - 1) * 0.05;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y - tile * between(0.08, 0.14));
        ctx.stroke();
      }
    }
  }

  // ---------- Helpers ----------

  // A point on the path at distance d, shifted sideways by `lane` tiles.
  // Also returns the sideways (normal) direction nx, ny.
  function alongPath(d, lane) {
    const a = pointAtDistance(waypoints, d - 0.05);
    const b = pointAtDistance(waypoints, d + 0.05);
    const p = pointAtDistance(waypoints, d);
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
    return { x: P(p.x + nx * lane), y: P(p.y + ny * lane), nx, ny };
  }

  function bumpsAlongPath(c, lane, rMin, rMax, color) {
    c.fillStyle = color;
    const length = pathLength(waypoints);
    for (let d = 0; d < length; d += 0.12) {
      for (const side of [-1, 1]) {
        const { x, y } = alongPath(d, side * lane);
        dot(x, y, tile * between(rMin, rMax), c);
      }
    }
  }

  function strokePath(c, width, color) {
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = width;
    c.strokeStyle = color;
    c.beginPath();
    waypoints.forEach(([col, row], i) => (i === 0 ? c.moveTo(P(col), P(row)) : c.lineTo(P(col), P(row))));
    c.stroke();
  }

  // A thin line around the dirt border (used for the inner shadow).
  function strokeRing(c, color) {
    c.globalCompositeOperation = 'source-atop';
    c.lineWidth = tile * 0.06;
    c.strokeStyle = color;
    const length = pathLength(waypoints);
    for (const side of [-1, 1]) {
      c.beginPath();
      for (let d = 0; d <= length; d += 0.1) {
        const { x, y } = alongPath(d, side * 0.4);
        if (d === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    }
  }

  function dot(x, y, r, c = ctx) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}
