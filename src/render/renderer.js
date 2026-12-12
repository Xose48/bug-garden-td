// Draws the game state onto a <canvas>. Reads state, never changes it.
// The only place that converts tile units to pixels.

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
