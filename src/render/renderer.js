// Draws the game state onto a <canvas>. Reads state, never changes it.
// The only place that converts tile units to pixels.

import { routeFrom } from '../game/path.js'; // pure helper, safe to share
import { CONFIG } from '../game/config.js';
import { towerStats } from '../game/sim.js'; // pure function: reads a tower, changes nothing

// Path badge colours (the panel's path letters use the same ones).
const PATH_COLORS = { A: '#f0c64a', B: '#e06a5a', C: '#7fc7f0' };
import { drawBug, BUG_SIZE } from './bugs.js';
import { createEffects } from './effects.js';
import { buildTerrain } from './terrain.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const effects = createEffects();
  let tile = 40; // pixels per tile, recomputed on resize
  let terrain = null, terrainTile = 0; // cached ground image and its tile size

  // Fit the canvas to its container, keeping the map's aspect ratio.
  // devicePixelRatio > 1 on phones/retina screens: draw at full sharpness.
  function resize(state) {
    const { cols, rows } = state.map;
    currentMap = state.map; // remembered for tileAt()
    const box = canvas.parentElement.getBoundingClientRect();
    // Leave room for whatever sits under the map (the upcoming-waves strip).
    const below = canvas.nextElementSibling ? canvas.nextElementSibling.offsetHeight + 12 : 0;
    tile = Math.floor(Math.min(box.width / cols, (box.height - below) / rows));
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
    // Textured grass + path, pre-drawn once per tile size (see terrain.js).
    if (!terrain || terrainTile !== tile) {
      terrain = buildTerrain(state.map, tile, window.devicePixelRatio || 1);
      terrainTile = tile;
    }
    ctx.drawImage(terrain, 0, 0, tile * state.map.cols, tile * state.map.rows);
    drawRoute(state);
    drawSpawner([state.map.spawn.c, state.map.spawn.r], state.time);
    if (view.selected) drawSelection(state, view.selected, view.preview);
    effects.drawGround(ctx, tile, px); // corpses lie under everything alive
    for (const p of state.patches) drawPatch(p);
    for (const t of state.towers) drawAura(state, t);
    for (const t of state.towers) drawTower(state, t);
    // Draw the bugs furthest behind first, so leaders are on top.
    for (const e of [...state.enemies].sort((a, b) => b.left - a.left)) drawEnemy(state, e);
    for (const e of state.enemies) if (e.burnTimer > 0) drawFlames(e, state.time);
    drawCastle(state.time); // after the bugs: they walk in through its gate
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
      drawRange(col, row, towerStats(tower).range, '255,255,255');
    } else if (preview) {
      const affordable = state.gold >= CONFIG.towers[preview].cost;
      drawRange(col, row, CONFIG.towers[preview].range, affordable ? '140,255,140' : '255,110,110');
      // (walls have range 0: drawRange skips them)
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawTower(state, { type: preview, col, row, cooldown: 0, targetId: null, beamTime: 0, tier: 1, paths: [] });
      ctx.restore();
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(col * tile + 2, row * tile + 2, tile - 4, tile - 4);
  }

  function drawRange(col, row, range, rgb) {
    if (!range) return;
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
    if (t.type === 'wall') return drawWall(t);
    const x = px(t.col), y = px(t.row), s = tile;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';                 // shadow, cast down-right
    ellipse(x + s * 0.05, y + s * 0.2, s * 0.36, s * 0.15);
    // Recoil: a quick squish right after firing (wide and short, then back).
    const st = towerStats(t);
    let squish = 0;
    if (st.fireRate && t.cooldown > 0) {
      const sinceShot = 1 / st.fireRate - t.cooldown;
      squish = Math.max(0, 1 - sinceShot / 0.15);
    } else if (st.attack === 'beam' && t.targetId) {
      squish = 0.25 + 0.15 * Math.sin(state.time * 20); // gentle throb while beaming
    }
    const grow = t.tier >= 2 ? 1.15 : 1; // tier 2 and up: a bigger plant
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(grow * (1 + 0.14 * squish), grow * (1 - 0.12 * squish));
    ctx.translate(-x, -y);
    if (t.type === 'thornbush') drawThornbush(x, y, s);
    else if (t.type === 'frostbloom') drawFrostbloom(x, y, s, state.time, (t.charge ?? 0) / st.chargeTime);
    else drawSunflower(x, y, s, t, st);
    ctx.restore();
    // One coloured badge per path bought, along the bottom of the tile.
    t.paths.forEach((p, i) => {
      const bx = x + s * (0.28 - i * 0.2), by = y + s * 0.32;
      ctx.fillStyle = '#1d1d1d';
      circle(bx, by, s * 0.1);
      ctx.fillStyle = PATH_COLORS[p];
      circle(bx, by, s * 0.075);
    });
  }

  // Chill Aura: a faint frosty disc showing the area it slows.
  function drawAura(state, t) {
    if (t.type !== 'frostbloom' || !t.paths.includes('C')) return;
    const r = towerStats(t).range * tile;
    const pulse = 0.08 + 0.03 * Math.sin(state.time * 2);
    ctx.fillStyle = `rgba(180,225,255,${pulse})`;
    circle(px(t.col), px(t.row), r);
  }

  // Caltrops: a scatter of pale thorns on a dirt tile, fading near the end.
  function drawPatch(p) {
    const x = p.c * tile, y = p.r * tile;
    ctx.globalAlpha = Math.min(1, p.time); // fades out in its last second
    ctx.strokeStyle = '#e8dcb5';
    ctx.lineWidth = Math.max(1, tile * 0.04);
    ctx.beginPath();
    // Fixed spots inside the tile (no randomness: same look every frame).
    for (const [u, v, a] of [[0.25, 0.3, 0.4], [0.6, 0.22, 2.0], [0.4, 0.6, 1.1], [0.75, 0.65, 2.6], [0.2, 0.78, 0.2], [0.55, 0.85, 1.7]]) {
      const cx = x + u * tile, cy = y + v * tile, len = tile * 0.09;
      for (let k = 0; k < 3; k++) { // three-pointed caltrop
        const ang = a + (k * Math.PI * 2) / 3;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Embers: little flickering flames on a burning bug.
  function drawFlames(e, time) {
    for (let k = 0; k < 3; k++) {
      const wob = Math.sin(time * 18 + k * 2.1 + e.id);
      const fx = px(e.x) + tile * (k - 1) * 0.12, fy = px(e.y) - tile * (0.12 + 0.05 * wob);
      ctx.fillStyle = k === 1 ? 'rgba(255,220,90,0.9)' : 'rgba(255,120,20,0.8)';
      ellipse(fx, fy, tile * 0.05, tile * (0.09 + 0.03 * wob));
    }
  }

  // Wall: a plain raised block of packed earth, like a map tile pushed up.
  function drawWall(t) {
    const x = t.col * tile, y = t.row * tile, s = tile, m = s * 0.05;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';                  // shadow down-right
    ctx.fillRect(x + m * 2, y + m * 2, s - m * 2, s - m * 2);
    ctx.fillStyle = '#7a5434';                           // front face (the raised side)
    ctx.fillRect(x + m, y + m, s - m * 2, s - m * 2);
    ctx.fillStyle = '#b48558';                           // top face
    ctx.fillRect(x + m, y + m, s - m * 2, s * 0.74);
    ctx.fillStyle = 'rgba(255,240,210,0.25)';            // light catching the top-left edges
    ctx.fillRect(x + m, y + m, s - m * 2, s * 0.05);
    ctx.fillRect(x + m, y + m, s * 0.05, s * 0.74);
    ctx.strokeStyle = 'rgba(70,45,25,0.5)';              // a couple of cracks
    ctx.lineWidth = Math.max(1, s * 0.025);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.3, y + s * 0.2); ctx.lineTo(x + s * 0.42, y + s * 0.38); ctx.lineTo(x + s * 0.36, y + s * 0.55);
    ctx.moveTo(x + s * 0.65, y + s * 0.5); ctx.lineTo(x + s * 0.78, y + s * 0.6);
    ctx.stroke();
  }

  // The bugs' current route from the spawner: faint dots, one per tile.
  // Helps you see what your maze does.
  function drawRoute(state) {
    const { map } = state;
    const route = routeFrom(map, map.field, map.blocked, map.spawn);
    ctx.fillStyle = 'rgba(255,250,230,0.3)';
    for (const { c, r } of route) circle(px(c), px(r), tile * 0.06);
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
  // charge 0..1: the white core swells and glows as it charges up, and
  // pulses once full.
  function drawFrostbloom(x, y, s, time, charge = 0) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.4;
      ctx.fillStyle = i % 2 ? '#bfe6ff' : '#9fd4f5';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.2, y + Math.sin(a) * s * 0.2, s * 0.17, s * 0.09, a, 0, Math.PI * 2);
      ctx.fill();
    }
    if (charge > 0) {
      const pulse = charge >= 1 ? 0.04 * Math.sin(time * 8) : 0;
      ctx.fillStyle = `rgba(210,240,255,${0.25 + 0.4 * charge})`;
      circle(x, y, s * (0.12 + 0.1 * charge + pulse));
    }
    ctx.fillStyle = '#ffffff';
    circle(x, y, s * (0.1 + 0.03 * charge));
  }

  // Yellow petals around a brown disc; the disc glows while the beam is hot.
  function drawSunflower(x, y, s, t, st) {
    ctx.fillStyle = '#f4c430';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.25, y + Math.sin(a) * s * 0.25, s * 0.12, s * 0.06, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4220';
    circle(x, y, s * 0.17);
    // Solar Flare: an orange ring around the flower fills up towards the next blast.
    if (st.flare && t.flareCharge > 0) {
      ctx.strokeStyle = 'rgba(255,140,30,0.85)';
      ctx.lineWidth = Math.max(1.5, s * 0.05);
      ctx.beginPath();
      ctx.arc(x, y, s * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (t.flareCharge / st.flare.every));
      ctx.stroke();
    }
    const heat = t.targetId ? Math.min(1, t.beamTime / st.rampTime) : 0;
    if (heat > 0) {
      ctx.fillStyle = `rgba(255,140,0,${0.3 + 0.5 * heat})`;
      circle(x, y, s * 0.12);
    }
  }

  // The beam gets thicker and whiter as it heats up.
  function drawBeam(state, t) {
    const target = state.enemies.find((e) => e.id === t.targetId);
    if (!target) return;
    const heat = Math.min(1, t.beamTime / towerStats(t).rampTime);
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
      // A frost shard: pale blue orb with a white center. A fully charged
      // one is bigger, with a glow around it.
      const big = p.hit?.charged ? 1.7 : 1; // ?. = undefined if p.hit is missing
      if (big > 1) {
        ctx.fillStyle = 'rgba(200,235,255,0.35)';
        circle(x, y, tile * 0.18);
      }
      ctx.fillStyle = 'rgba(160,215,255,0.9)';
      circle(x, y, tile * 0.09 * big);
      ctx.fillStyle = '#fff';
      circle(x, y, tile * 0.04 * big);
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

  // The castle you defend: a brick keep with a tall roofed tower, standing
  // over the last tiles of the path (see CONFIG.map.castleTiles). The path
  // runs into its gate. Coordinates below are in tiles; T() turns them
  // into pixels (tile edges, not centers).
  function drawCastle(time) {
    const T = (v) => v * tile;
    const left = 16.8, right = 18, ground = 10;

    // Soft shadow on the grass to the lower left.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ellipse(T(16.95), T(9.85), T(0.35), T(0.5));

    // Main keep with battlements.
    brickWall(left, 8.4, right - left, ground - 8.4, 28);
    battlements(left, 8.4, right - left);
    // Tall tower rising from the keep, with its own battlements and a roof.
    brickWall(17.08, 7.45, 0.72, 0.95, 32);
    battlements(17.08, 7.45, 0.72);
    ctx.fillStyle = '#8a2f2a';                       // pointed slate-red roof
    ctx.beginPath();
    ctx.moveTo(T(17.0), T(7.3));
    ctx.lineTo(T(17.44), T(6.75));
    ctx.lineTo(T(17.88), T(7.3));
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';              // its shaded right half
    ctx.beginPath();
    ctx.moveTo(T(17.44), T(6.75));
    ctx.lineTo(T(17.88), T(7.3));
    ctx.lineTo(T(17.44), T(7.3));
    ctx.fill();

    // Waving flag on the roof tip.
    ctx.strokeStyle = '#4a3828';
    ctx.lineWidth = Math.max(1, T(0.035));
    ctx.beginPath();
    ctx.moveTo(T(17.44), T(6.78));
    ctx.lineTo(T(17.44), T(6.45));
    ctx.stroke();
    const wave = Math.sin(time * 5) * T(0.03);
    ctx.fillStyle = '#e04848';
    ctx.beginPath();
    ctx.moveTo(T(17.44), T(6.45));
    ctx.quadraticCurveTo(T(17.58), T(6.47) + wave, T(17.72), T(6.52));
    ctx.quadraticCurveTo(T(17.58), T(6.57) - wave, T(17.44), T(6.6));
    ctx.fill();

    // Glowing windows: arrow slits in the keep, a round-topped one up top.
    const glow = 0.75 + 0.25 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255,190,90,${glow})`;
    for (const [wx, wy, ww, wh] of [[17.0, 8.65, 0.07, 0.22], [17.82, 8.65, 0.07, 0.22], [17.38, 7.7, 0.12, 0.2]]) {
      ctx.fillRect(T(wx), T(wy), T(ww), T(wh));
    }

    // Gate where the path enters: dark arch with a wooden portcullis.
    const gx = 17.42, gw = 0.5, gTop = 9.2;
    ctx.fillStyle = '#5a5048';                       // stone arch frame
    archPath(gx, gw + 0.12, gTop - 0.06);
    ctx.fill();
    ctx.fillStyle = '#1e140c';                       // dark inside
    archPath(gx, gw, gTop);
    ctx.fill();
    ctx.save();
    archPath(gx, gw, gTop);
    ctx.clip();                                      // keep the bars inside the arch
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = Math.max(1, T(0.035));
    for (let i = 1; i < 5; i++) {
      const bx = T(gx - gw / 2 + (gw * i) / 5);
      ctx.beginPath(); ctx.moveTo(bx, T(gTop)); ctx.lineTo(bx, T(9.75)); ctx.stroke();
    }
    for (const by of [9.45, 9.65]) {
      ctx.beginPath(); ctx.moveTo(T(gx - gw / 2), T(by)); ctx.lineTo(T(gx + gw / 2), T(by)); ctx.stroke();
    }
    ctx.restore();

    // Torch beside the gate, flickering.
    const flick = 0.8 + 0.2 * Math.sin(time * 17) * Math.sin(time * 7);
    const tx = T(16.98), ty = T(9.35);
    const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, T(0.35));
    g.addColorStop(0, `rgba(255,170,60,${0.45 * flick})`);
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    circle(tx, ty, T(0.35));
    ctx.fillStyle = '#4a3828';
    ctx.fillRect(tx - T(0.02), ty, T(0.04), T(0.14));
    ctx.fillStyle = '#ffb347';
    ellipse(tx, ty - T(0.02), T(0.045) * flick, T(0.08) * flick);
    ctx.fillStyle = '#fff2b0';
    ellipse(tx, ty, T(0.02), T(0.035));

    // A bit of moss creeping up the bottom corner.
    ctx.fillStyle = 'rgba(70,120,50,0.8)';
    for (const [mx, my, mr] of [[16.84, 9.92, 0.08], [16.9, 9.82, 0.06], [16.85, 9.72, 0.05], [17.92, 9.9, 0.07]]) {
      circle(T(mx), T(my), T(mr));
    }

    // Helpers, scoped to the castle.
    function brickWall(x, y, w, h, hue) {
      const bh = 0.13, bw = 0.26; // brick size in tiles
      ctx.fillStyle = '#5c544c';  // mortar
      ctx.fillRect(T(x), T(y), T(w), T(h));
      ctx.save();
      ctx.beginPath();
      ctx.rect(T(x), T(y), T(w), T(h));
      ctx.clip();
      const gap = Math.max(1, T(0.018));
      for (let row = 0; y + row * bh < y + h; row++) {
        const offset = row % 2 ? bw / 2 : 0;  // staggered rows, like real bricks
        for (let col = -1; x + col * bw < x + w; col++) {
          const light = 52 + noise(row, col + Math.round(x * 10)) * 14;
          ctx.fillStyle = `hsl(${hue}, 12%, ${light}%)`;
          ctx.fillRect(T(x + col * bw + offset) + gap / 2, T(y + row * bh) + gap / 2, T(bw) - gap, T(bh) - gap);
        }
      }
      // Lighting from the top-left: lighter left, darker right edge.
      const shade = ctx.createLinearGradient(T(x), 0, T(x + w), 0);
      shade.addColorStop(0, 'rgba(255,255,255,0.12)');
      shade.addColorStop(0.6, 'rgba(0,0,0,0)');
      shade.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = shade;
      ctx.fillRect(T(x), T(y), T(w), T(h));
      ctx.restore();
      ctx.strokeStyle = 'rgba(40,30,25,0.8)';  // outline
      ctx.lineWidth = Math.max(1, T(0.025));
      ctx.strokeRect(T(x), T(y), T(w), T(h));
    }

    function battlements(x, y, w) {
      const n = Math.max(2, Math.round(w / 0.22)), mw = w / (n * 2 - 1);
      for (let i = 0; i < n; i++) {
        const mx = x + i * 2 * mw;
        ctx.fillStyle = i === n - 1 ? '#7d746b' : '#958b81';
        ctx.fillRect(T(mx), T(y - 0.16), T(mw), T(0.17));
        ctx.strokeStyle = 'rgba(40,30,25,0.8)';
        ctx.lineWidth = Math.max(1, T(0.02));
        ctx.strokeRect(T(mx), T(y - 0.16), T(mw), T(0.17));
      }
    }

    function archPath(cx, w, top) {
      ctx.beginPath();
      ctx.moveTo(T(cx - w / 2), T(ground));
      ctx.lineTo(T(cx - w / 2), T(top + w / 2));
      ctx.arc(T(cx), T(top + w / 2), T(w / 2), Math.PI, 0);
      ctx.lineTo(T(cx + w / 2), T(ground));
      ctx.closePath();
    }
  }

  // Cheap repeatable "random" in 0..1 for a pair of numbers (same input,
  // same output), so brick colours don't flicker between frames.
  function noise(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // Any bug: place and rotate it to face its walking direction, then draw it.
  function drawEnemy(state, e) {
    const s = tile;
    const angle = e.angle; // the logic turns bugs smoothly towards where they walk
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

  return { resize, draw, tileAt }; // a tiny "object" exposing its functions (closure style)
}
