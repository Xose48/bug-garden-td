// Draws the game state onto a <canvas>. Reads state, never changes it.
// The only place that converts tile units to pixels.

import { pointAtDistance } from '../game/path.js'; // pure helper, safe to share
import { CONFIG } from '../game/config.js';
import { drawBug, BUG_SIZE } from './bugs.js';
import { createEffects } from './effects.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const effects = createEffects();
  let tile = 40; // pixels per tile, recomputed on resize

  // Fit the canvas to its container, keeping the map's aspect ratio.
  // devicePixelRatio > 1 on phones/retina screens: draw at full sharpness.
  function resize(state) {
    const { cols, rows } = state.map;
    currentMap = state.map; // remembered for tileAt()
    const box = canvas.parentElement.getBoundingClientRect();
    tile = Math.floor(Math.min(box.width / cols, box.height / rows));
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${tile * cols}px`;
    canvas.style.height = `${tile * rows}px`;
    canvas.width = tile * cols * dpr;
    canvas.height = tile * rows * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS pixels from now on
  }

  // view = UI-only info, e.g. { selected: { col, row } }. Not game state.
  function draw(state, view = {}) {
    effects.sync(state); // pick up kills, advance particles and corpses
    drawGrass(state);
    drawPath(state);
    const wps = state.map.waypoints;
    drawSpawner(wps[0], state.time);
    drawCastle(wps[wps.length - 1]);
    if (view.selected) drawSelection(state, view.selected, view.preview);
    effects.drawGround(ctx, tile, px); // corpses lie under everything alive
    for (const t of state.towers) drawTower(state, t);
    // Draw the bugs furthest behind first, so leaders are on top.
    for (const e of [...state.enemies].sort((a, b) => a.dist - b.dist)) drawEnemy(state, e);
    for (const t of state.towers) if (t.type === 'sunflower') drawBeam(state, t);
    for (const p of state.projectiles) drawProjectile(p);
    for (const e of state.enemies) drawHealthBar(e);
    effects.drawAir(ctx, tile, px); // pops, particles, gold numbers on top
  }

  // Screen point (from a click/tap) -> tile { col, row }, or null if outside.
  function tileAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const col = Math.floor((clientX - rect.left) / tile);
    const row = Math.floor((clientY - rect.top) / tile);
    const { cols, rows } = currentMap;
    return col >= 0 && row >= 0 && col < cols && row < rows ? { col, row } : null;
  }
  let currentMap = { cols: 0, rows: 0 };

  // Tile coordinates -> pixel coordinates of that tile's center.
  const px = (v) => (v + 0.5) * tile;

  // Selected tile outline. For a built tower: its range. For an empty tile
  // with a tower button hovered: a see-through "ghost" tower and its range,
  // green if affordable, red if not.
  function drawSelection(state, { col, row }, preview) {
    const tower = state.towers.find((t) => t.col === col && t.row === row);
    if (tower) {
      drawRange(col, row, CONFIG.towers[tower.type].range, '255,255,255');
    } else if (preview) {
      const affordable = state.gold >= CONFIG.towers[preview].cost;
      drawRange(col, row, CONFIG.towers[preview].range, affordable ? '140,255,140' : '255,110,110');
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawTower(state, { type: preview, col, row, cooldown: 0, targetId: null, beamTime: 0 });
      ctx.restore();
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(col * tile + 2, row * tile + 2, tile - 4, tile - 4);
  }

  function drawRange(col, row, range, rgb) {
    const r = range * tile;
    ctx.fillStyle = `rgba(${rgb},0.14)`;
    circle(px(col), px(row), r);
    ctx.strokeStyle = `rgba(${rgb},0.75)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]); // dashed outline
    ctx.beginPath();
    ctx.arc(px(col), px(row), r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawTower(state, t) {
    const x = px(t.col), y = px(t.row), s = tile;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';                 // shadow, cast down-right
    ellipse(x + s * 0.05, y + s * 0.2, s * 0.36, s * 0.15);
    // Recoil: a quick squish right after firing (wide and short, then back).
    const def = CONFIG.towers[t.type];
    let squish = 0;
    if (def.fireRate && t.cooldown > 0) {
      const sinceShot = 1 / def.fireRate - t.cooldown;
      squish = Math.max(0, 1 - sinceShot / 0.15);
    } else if (def.attack === 'beam' && t.targetId) {
      squish = 0.25 + 0.15 * Math.sin(state.time * 20); // gentle throb while beaming
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + 0.14 * squish, 1 - 0.12 * squish);
    ctx.translate(-x, -y);
    if (t.type === 'thornbush') drawThornbush(x, y, s);
    else if (t.type === 'frostbloom') drawFrostbloom(x, y, s, state.time);
    else drawSunflower(x, y, s, t);
    ctx.restore();
  }

  // Round dark bush ringed with pale thorns.
  function drawThornbush(x, y, s) {
    ctx.fillStyle = '#d9c9a0';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42);
      ctx.lineTo(x + Math.cos(a + 0.25) * s * 0.26, y + Math.sin(a + 0.25) * s * 0.26);
      ctx.lineTo(x + Math.cos(a - 0.25) * s * 0.26, y + Math.sin(a - 0.25) * s * 0.26);
      ctx.fill();
    }
    ctx.fillStyle = '#2f6b2c';
    circle(x, y, s * 0.3);
    ctx.fillStyle = '#3f8a3a';
    circle(x - s * 0.06, y - s * 0.06, s * 0.18);
  }

  // Six icy petals that slowly turn, with a white core.
  function drawFrostbloom(x, y, s, time) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.4;
      ctx.fillStyle = i % 2 ? '#bfe6ff' : '#9fd4f5';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.2, y + Math.sin(a) * s * 0.2, s * 0.17, s * 0.09, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    circle(x, y, s * 0.1);
  }

  // Yellow petals around a brown disc; the disc glows while the beam is hot.
  function drawSunflower(x, y, s, t) {
    ctx.fillStyle = '#f4c430';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.25, y + Math.sin(a) * s * 0.25, s * 0.12, s * 0.06, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4220';
    circle(x, y, s * 0.17);
    const heat = t.targetId ? Math.min(1, t.beamTime / CONFIG.towers.sunflower.rampTime) : 0;
    if (heat > 0) {
      ctx.fillStyle = `rgba(255,140,0,${0.3 + 0.5 * heat})`;
      circle(x, y, s * 0.12);
    }
  }

  // The beam gets thicker and whiter as it heats up.
  function drawBeam(state, t) {
    const target = state.enemies.find((e) => e.id === t.targetId);
    if (!target) return;
    const heat = Math.min(1, t.beamTime / CONFIG.towers.sunflower.rampTime);
    const flicker = 0.85 + 0.15 * Math.sin(state.time * 40);
    ctx.lineCap = 'round';
    for (const [width, color] of [[0.16, 'rgba(255,120,0,0.35)'], [0.07, 'rgba(255,220,120,0.95)']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = tile * width * (0.6 + 0.8 * heat) * flicker;
      ctx.beginPath();
      ctx.moveTo(px(t.col), px(t.row));
      ctx.lineTo(px(target.x), px(target.y));
      ctx.stroke();
    }
  }

  function drawProjectile(p) {
    const x = px(p.x), y = px(p.y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; // small shadow on the ground below
    ellipse(x + tile * 0.04, y + tile * 0.14, tile * 0.07, tile * 0.03);
    if (p.kind === 'thornbush') {
      // A small thorn pointing where it flies.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.angle ?? 0);
      ctx.fillStyle = '#efe2bd';
      ctx.beginPath();
      ctx.moveTo(tile * 0.12, 0);
      ctx.lineTo(-tile * 0.06, -tile * 0.04);
      ctx.lineTo(-tile * 0.06, tile * 0.04);
      ctx.fill();
      ctx.restore();
    } else {
      // A frost shard: pale blue orb with a white center.
      ctx.fillStyle = 'rgba(160,215,255,0.9)';
      circle(x, y, tile * 0.09);
      ctx.fillStyle = '#fff';
      circle(x, y, tile * 0.04);
    }
  }

  // Only shown once a bug is hurt, to keep the screen calm.
  function drawHealthBar(e) {
    if (e.hp >= e.maxHp) return;
    const w = tile * 0.5, h = Math.max(3, tile * 0.07);
    const x = px(e.x) - w / 2, y = px(e.y) - tile * 0.32 * BUG_SIZE[e.type] - h;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = e.hp / e.maxHp > 0.4 ? '#7ee05a' : '#ff6b4a';
    ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), h);
  }

  // A purple portal with a slowly pulsing ring.
  function drawSpawner([c, r], time) {
    const x = px(c), y = px(r);
    const pulse = 1 + 0.08 * Math.sin(time * 3);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';                  // soft shadow
    ellipse(x, y + tile * 0.08, tile * 0.42, tile * 0.3);
    ctx.fillStyle = '#5a2fa8';
    circle(x, y, tile * 0.4);
    ctx.fillStyle = '#8d5cf0';
    circle(x, y, tile * 0.28 * pulse);
    ctx.fillStyle = '#d6c2ff';
    circle(x, y, tile * 0.1);
  }

  // A small stone keep with a red flag: the base you defend.
  function drawCastle([c, r]) {
    const x = px(c), y = px(r), s = tile;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ellipse(x, y + s * 0.38, s * 0.5, s * 0.14);
    // Keep body and three battlements on top.
    ctx.fillStyle = '#9aa0a8';
    ctx.fillRect(x - s * 0.4, y - s * 0.25, s * 0.8, s * 0.62);
    for (const dx of [-0.4, -0.08, 0.24]) ctx.fillRect(x + dx * s, y - s * 0.4, s * 0.16, s * 0.16);
    ctx.fillStyle = '#80868e';                            // darker side for depth
    ctx.fillRect(x + s * 0.22, y - s * 0.25, s * 0.18, s * 0.62);
    // Arched door.
    ctx.fillStyle = '#4a3322';
    ctx.beginPath();
    ctx.arc(x - s * 0.04, y + s * 0.15, s * 0.12, Math.PI, 0);
    ctx.lineTo(x + s * 0.08, y + s * 0.37);
    ctx.lineTo(x - s * 0.16, y + s * 0.37);
    ctx.fill();
    // Flag pole and flag.
    ctx.strokeStyle = '#5b4636';
    ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.4);
    ctx.lineTo(x, y - s * 0.78);
    ctx.stroke();
    ctx.fillStyle = '#e04848';
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.78);
    ctx.lineTo(x + s * 0.3, y - s * 0.68);
    ctx.lineTo(x, y - s * 0.58);
    ctx.fill();
  }

  // Any bug: place and rotate it to face its walking direction, then draw it.
  function drawEnemy(state, e) {
    const s = tile;
    // Heading from a point slightly behind to slightly ahead: this makes the
    // ant turn smoothly through corners instead of snapping 90 degrees.
    const a = pointAtDistance(state.map.waypoints, e.dist - 0.25);
    const b = pointAtDistance(state.map.waypoints, e.dist + 0.25);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const size = BUG_SIZE[e.type];

    ctx.save();                                // save transform, restore later
    ctx.translate(px(e.x), px(e.y));
    ctx.fillStyle = 'rgba(0,0,0,0.2)';         // shadow, not rotated
    ellipse(0, s * 0.08 * size, s * 0.26 * size, s * 0.1 * size);
    ctx.rotate(angle);                         // now +x is "forward"
    drawBug(ctx, e, tile, state.time);         // the art lives in bugs.js
    // Hit flash: a quick white blink when a thorn or frost shard lands.
    const sinceHit = state.time - (e.lastHit ?? -1);
    if (sinceHit < 0.08) {
      ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - sinceHit / 0.08)})`;
      circle(0, 0, s * 0.22 * size);
    }
    ctx.restore();
  }

  function circle(x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGrass(state) {
    const { cols, rows } = state.map;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Two close greens in a checkerboard: reads as a grid without lines.
        ctx.fillStyle = (r + c) % 2 === 0 ? '#7cc36a' : '#74bb62';
        ctx.fillRect(c * tile, r * tile, tile, tile);
      }
    }
  }

  // The path is one thick line through the waypoint centers, with rounded
  // corners: smoother than painting square tiles.
  function drawPath(state) {
    const pts = state.map.waypoints.map(([c, r]) => [(c + 0.5) * tile, (r + 0.5) * tile]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    strokePolyline(pts, tile * 0.9, '#a77b4f');  // darker edge
    strokePolyline(pts, tile * 0.72, '#d4a76a'); // dirt
  }

  function strokePolyline(pts, width, color) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y); // for...of iterates values
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  return { resize, draw, tileAt }; // a tiny "object" exposing its functions (closure style)
}
