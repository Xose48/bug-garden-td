// The static ground: textured grass and the worn dirt corridor.
// It never changes during a game, so it is drawn ONCE into an off-screen
// canvas (re-drawn only when the tile size changes) and each frame just
// copies that image: much cheaper than redrawing thousands of grass blades.
//
// Uses the seeded rng so the texture looks the same every time (no
// "shimmering" when the window is resized).

import { key } from '../game/path.js';
import { createRng } from '../game/rng.js';

const EDGE = '#9a7048', DIRT = '#c99a62';

export function buildTerrain(map, tile, dpr) {
  const { cols, rows, rocks } = map;
  // Rocks sit on dirt, so for drawing the ground they count as dirt too.
  const dirt = new Set([...map.dirt, ...rocks]);
  const w = cols * tile, h = rows * tile;
  const canvas = document.createElement('canvas'); // never added to the page
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const rand = createRng(7);
  const between = (a, b) => a + rand() * (b - a);

  // Every dirt tile, and every border where dirt meets grass (not the map
  // edge: there the dirt just runs off-screen).
  const dirtTiles = [...dirt].map((k) => k.split(',').map(Number)); // "3,4" -> [3, 4]
  const isDirt = (c, r) => dirt.has(key(c, r));
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
  const borders = []; // { x, y } start in pixels, { dx, dy } along, { nx, ny } outwards
  for (const [c, r] of dirtTiles) {
    if (inside(c, r - 1) && !isDirt(c, r - 1)) borders.push({ x: c * tile, y: r * tile, dx: 1, dy: 0, nx: 0, ny: -1 });
    if (inside(c, r + 1) && !isDirt(c, r + 1)) borders.push({ x: c * tile, y: (r + 1) * tile, dx: 1, dy: 0, nx: 0, ny: 1 });
    if (inside(c - 1, r) && !isDirt(c - 1, r)) borders.push({ x: c * tile, y: r * tile, dx: 0, dy: 1, nx: -1, ny: 0 });
    if (inside(c + 1, r) && !isDirt(c + 1, r)) borders.push({ x: (c + 1) * tile, y: r * tile, dx: 0, dy: 1, nx: 1, ny: 0 });
  }

  drawGrass();
  drawDirt();
  drawEdgeTufts();
  for (const k of rocks) drawRock(...k.split(',').map(Number)); // "...": pass [c, r] as two arguments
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

  // ---------- Dirt corridor ----------
  function drawDirt() {
    // Worn, darker grass just around the dirt.
    ctx.fillStyle = 'rgba(70,95,35,0.28)';
    for (const b of borders) {
      ctx.fillRect(b.x + Math.min(0, b.nx) * tile * 0.12, b.y + Math.min(0, b.ny) * tile * 0.12,
        b.dx * tile + Math.abs(b.nx) * tile * 0.12, b.dy * tile + Math.abs(b.ny) * tile * 0.12);
    }

    // The dirt is built on its own layer so the texture can be clipped to it.
    const layer = document.createElement('canvas');
    layer.width = canvas.width;
    layer.height = canvas.height;
    const lc = layer.getContext('2d');
    lc.scale(dpr, dpr);

    // Shape: dark edge colour under every dirt tile, then lighter dirt on top
    // pulled in a little from the borders, so a darker rim shows there.
    lc.fillStyle = EDGE;
    for (const [c, r] of dirtTiles) lc.fillRect(c * tile, r * tile, tile, tile);
    lc.fillStyle = DIRT;
    const inset = tile * 0.09;
    for (const [c, r] of dirtTiles) {
      const top = inside(c, r - 1) && !isDirt(c, r - 1) ? inset : 0;
      const bottom = inside(c, r + 1) && !isDirt(c, r + 1) ? inset : 0;
      const left = inside(c - 1, r) && !isDirt(c - 1, r) ? inset : 0;
      const right = inside(c + 1, r) && !isDirt(c + 1, r) ? inset : 0;
      lc.fillRect(c * tile + left, r * tile + top, tile - left - right, tile - top - bottom);
    }
    // Rough borders: random bumps poking out (edge colour) and in (dirt colour).
    for (const b of borders) {
      for (let t = 0; t <= 1; t += 0.12) {
        const x = b.x + b.dx * t * tile, y = b.y + b.dy * t * tile;
        lc.fillStyle = EDGE;
        dot(x + b.nx * tile * 0.02, y + b.ny * tile * 0.02, tile * between(0.04, 0.09), lc);
        lc.fillStyle = DIRT;
        dot(x - b.nx * inset, y - b.ny * inset, tile * between(0.03, 0.08), lc);
      }
    }

    // "source-atop": from here on, paint only where the dirt already is.
    lc.globalCompositeOperation = 'source-atop';
    const inDirtTile = () => { // a random point inside a random dirt tile
      const [c, r] = dirtTiles[Math.floor(rand() * dirtTiles.length)];
      return { x: (c + rand()) * tile, y: (r + rand()) * tile };
    };
    // Some whole tiles a shade darker (damper, more trodden earth): breaks
    // the dirt into a gentle patchwork that still reads as tiles.
    for (const [c, r] of dirtTiles) {
      if (rand() < 0.35) {
        lc.fillStyle = `rgba(95,60,30,${between(0.1, 0.2)})`;
        lc.fillRect(c * tile, r * tile, tile, tile);
      }
    }
    // Light and dark blotches.
    for (let i = 0; i < dirtTiles.length * 1.5; i++) {
      const { x, y } = inDirtTile(), rad = tile * between(0.15, 0.5);
      lc.fillStyle = rand() < 0.5 ? 'rgba(120,80,40,0.16)' : 'rgba(240,210,160,0.16)';
      lc.beginPath();
      lc.ellipse(x, y, rad, rad * between(0.5, 1), between(0, 3), 0, Math.PI * 2);
      lc.fill();
    }
    // Grit: lots of tiny dark and light specks.
    for (let i = 0; i < dirtTiles.length * 50; i++) {
      const { x, y } = inDirtTile();
      lc.fillStyle = rand() < 0.6 ? 'rgba(90,55,25,0.35)' : 'rgba(255,235,200,0.35)';
      const s = Math.max(1, tile * between(0.015, 0.03));
      lc.fillRect(x, y, s, s);
    }
    // Little footprint marks: pairs of dots, any direction (bugs go everywhere).
    for (let i = 0; i < dirtTiles.length * 4; i++) {
      const { x, y } = inDirtTile(), a = between(0, Math.PI * 2);
      const nx = Math.cos(a) * tile * 0.03, ny = Math.sin(a) * tile * 0.03;
      lc.fillStyle = 'rgba(80,50,20,0.22)';
      dot(x + nx, y + ny, tile * 0.018, lc);
      dot(x - nx, y - ny, tile * 0.018, lc);
    }
    // Pebbles: small stones with a shadow and a highlight.
    for (let i = 0; i < dirtTiles.length * 0.9; i++) {
      const { x, y } = inDirtTile(), r = tile * between(0.03, 0.06);
      lc.fillStyle = 'rgba(60,40,20,0.35)';
      lc.beginPath(); lc.ellipse(x + r * 0.3, y + r * 0.4, r, r * 0.7, 0, 0, Math.PI * 2); lc.fill();
      lc.fillStyle = `hsl(${between(25, 40)}, 15%, ${between(55, 72)}%)`;
      lc.beginPath(); lc.ellipse(x, y, r, r * 0.75, between(0, 3), 0, Math.PI * 2); lc.fill();
      lc.fillStyle = 'rgba(255,255,255,0.4)';
      dot(x - r * 0.3, y - r * 0.3, r * 0.3, lc);
    }
    // Shadow along top and left borders: the dirt sits slightly lower.
    lc.fillStyle = 'rgba(60,35,15,0.22)';
    for (const b of borders) {
      if (b.ny === -1) lc.fillRect(b.x, b.y, tile, tile * 0.1);
      if (b.nx === -1) lc.fillRect(b.x, b.y, tile * 0.1, tile);
    }

    ctx.drawImage(layer, 0, 0, w, h);
  }

  // Grass tufts overhanging the dirt borders.
  function drawEdgeTufts() {
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, tile * 0.035);
    for (const b of borders) {
      for (let t = between(0, 0.3); t < 1; t += between(0.3, 0.6)) {
        const x = b.x + b.dx * t * tile - b.nx * tile * 0.03;
        const y = b.y + b.dy * t * tile - b.ny * tile * 0.03;
        ctx.strokeStyle = rand() < 0.5 ? '#5a9e46' : '#7cc260';
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + tile * (k - 1) * 0.05, y - tile * between(0.08, 0.14));
          ctx.stroke();
        }
      }
    }
  }

  // A chunky boulder filling most of its tile: shadow, a few shaded lumps,
  // highlights, an outline and a bit of moss.
  function drawRock(c, r) {
    const cx = (c + 0.5) * tile, cy = (r + 0.5) * tile, s = tile;
    ctx.fillStyle = 'rgba(40,25,10,0.35)';                      // shadow down-right
    ctx.beginPath(); ctx.ellipse(cx + s * 0.06, cy + s * 0.2, s * 0.44, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    // Main body: a radial gradient lit from the top-left.
    const g = ctx.createRadialGradient(cx - s * 0.15, cy - s * 0.18, s * 0.05, cx, cy, s * 0.5);
    g.addColorStop(0, '#b9b4aa');
    g.addColorStop(0.6, '#8d877d');
    g.addColorStop(1, '#5f5a52');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#3e3a34';
    ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath();
    // An irregular outline: points around a circle at random distances.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rad = s * between(0.34, 0.44);
      const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad * 0.85;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // A crack and a smaller lump for shape.
    ctx.strokeStyle = 'rgba(50,45,40,0.6)';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.05, cy - s * 0.25); ctx.lineTo(cx + s * 0.02, cy - s * 0.05); ctx.lineTo(cx - s * 0.06, cy + s * 0.12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';                    // highlight
    ctx.beginPath(); ctx.ellipse(cx - s * 0.14, cy - s * 0.18, s * 0.12, s * 0.06, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(80,130,55,0.75)';                      // moss at the base
    dot(cx - s * 0.25, cy + s * 0.22, s * 0.06);
    dot(cx - s * 0.17, cy + s * 0.27, s * 0.05);
  }

  function dot(x, y, r, c = ctx) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}
