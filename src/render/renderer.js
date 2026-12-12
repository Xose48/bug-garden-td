// Draws the game state onto a <canvas>. Reads state, never changes it.
// The only place that converts tile units to pixels.

import { pointAtDistance } from '../game/path.js'; // pure helper, safe to share

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let tile = 40; // pixels per tile, recomputed on resize

  // Fit the canvas to its container, keeping the map's aspect ratio.
  // devicePixelRatio > 1 on phones/retina screens: draw at full sharpness.
  function resize(state) {
    const { cols, rows } = state.map;
    const box = canvas.parentElement.getBoundingClientRect();
    tile = Math.floor(Math.min(box.width / cols, box.height / rows));
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${tile * cols}px`;
    canvas.style.height = `${tile * rows}px`;
    canvas.width = tile * cols * dpr;
    canvas.height = tile * rows * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS pixels from now on
  }

  function draw(state) {
    drawGrass(state);
    drawPath(state);
    const wps = state.map.waypoints;
    drawSpawner(wps[0], state.time);
    drawCastle(wps[wps.length - 1]);
    for (const e of state.enemies) drawAnt(state, e);
  }

  // Tile coordinates -> pixel coordinates of that tile's center.
  const px = (v) => (v + 0.5) * tile;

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

  // An ant seen from above, facing its walking direction, legs wiggling.
  function drawAnt(state, e) {
    const s = tile;
    // Heading from a point slightly behind to slightly ahead: this makes the
    // ant turn smoothly through corners instead of snapping 90 degrees.
    const a = pointAtDistance(state.map.waypoints, e.dist - 0.25);
    const b = pointAtDistance(state.map.waypoints, e.dist + 0.25);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const wiggle = Math.sin(state.time * 18 + e.id) * 0.35; // per-ant phase

    ctx.save();                                // save transform, restore later
    ctx.translate(px(e.x), px(e.y));
    ctx.rotate(angle);                         // now +x is "forward"
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ellipse(0, s * 0.06, s * 0.3, s * 0.12);
    // Legs: three pairs, alternating swing like a real tripod gait.
    ctx.strokeStyle = '#2a1a12';
    ctx.lineWidth = Math.max(1, s * 0.03);
    for (const [lx, phase] of [[0.08, 1], [0, -1], [-0.08, 1]]) {
      for (const side of [-1, 1]) {
        const swing = wiggle * phase * side;
        ctx.beginPath();
        ctx.moveTo(lx * s, 0);
        ctx.lineTo((lx + 0.06 + swing * 0.1) * s, side * 0.17 * s);
        ctx.stroke();
      }
    }
    // Body: abdomen, thorax, head.
    ctx.fillStyle = '#3a2418';
    ellipse(-s * 0.15, 0, s * 0.13, s * 0.095);
    ellipse(0, 0, s * 0.07, s * 0.05);
    ellipse(s * 0.12, 0, s * 0.065, s * 0.06);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';  // little shine on the abdomen
    ellipse(-s * 0.18, -s * 0.03, s * 0.05, s * 0.03);
    // Antennae.
    ctx.beginPath();
    ctx.moveTo(s * 0.16, -s * 0.02);
    ctx.lineTo(s * 0.26, -s * 0.09);
    ctx.moveTo(s * 0.16, s * 0.02);
    ctx.lineTo(s * 0.26, s * 0.09);
    ctx.stroke();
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

  return { resize, draw }; // a tiny "object" exposing two functions (closure style)
}
