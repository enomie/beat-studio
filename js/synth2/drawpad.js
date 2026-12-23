// The field to draw a wave in, used by the app and by the test page. It always shows the
// current shape; drawing into it starts from there. Line color = CSS color of the canvas.

import { DRAW_POINTS as N, drawnPoints, isDrawn } from './draw.js';

const SHAPES = {
  sine: (t) => Math.sin(2 * Math.PI * t),
  triangle: (t) => 1 - 4 * Math.abs(t - 0.5),
  lfoTriangle: (t) => (t < 0.25 ? 4 * t : t < 0.75 ? 2 - 4 * t : 4 * t - 4),
  saw: (t) => 2 * t - 1,
  lfoSaw: (t) => 1 - 2 * t,
  pulse: (t, width) => (t < width ? 1 : -1),
  square: (t) => (t < 0.5 ? 1 : -1),
  // chance: an example of how it may run
  random: (t) => [0.3, -0.7, 0.9, -0.2, 0.5, -0.9, 0.1, 0.7][Math.floor(t * 8)],
  drift: (t) => Math.sin(2 * Math.PI * t) * 0.6 + Math.sin(6 * Math.PI * t + 1) * 0.3,
};

export function createDrawPad(onDraw) {
  const canvas = document.createElement('canvas');
  canvas.className = 'drawpad';
  canvas.width = 384;
  canvas.height = 160;
  let points = new Array(N).fill(0);
  let last = null;

  function paintCanvas() {
    const g = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = getComputedStyle(canvas).color;
    g.globalAlpha = 0.25;
    g.fillRect(0, h / 2, w, 2);
    g.globalAlpha = 1;
    g.lineWidth = 3;
    g.beginPath();
    points.forEach((v, i) => g.lineTo((i / (N - 1)) * w, h / 2 - (v / 100) * (h / 2 - 3)));
    g.stroke();
  }

  function paint(e) {
    const r = canvas.getBoundingClientRect();
    const i = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (N - 1));
    const value = Math.round(Math.max(-1, Math.min(1, 1 - (2 * (e.clientY - r.top)) / r.height)) * 100);
    // fill the gaps of fast dragging with a straight line
    const from = last ?? { i, value };
    for (let k = Math.min(from.i, i); k <= Math.max(from.i, i); k++) {
      points[k] = Math.round(i === from.i ? value : from.value + ((value - from.value) * (k - from.i)) / (i - from.i));
    }
    last = { i, value };
    paintCanvas();
    onDraw(points.join(','));
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    last = null;
    paint(e);
  });
  canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) paint(e); });

  // shape as chosen in the select; lfo = triangle and saw run differently there
  function show(shape, drawing, { width = 0.5, lfo = false } = {}) {
    if (shape === 'drawn') {
      points = Array.from(drawnPoints(isDrawn(drawing) ? drawing : ''), (v) => Math.round(v * 100));
    } else {
      const f = SHAPES[lfo && (shape === 'saw' || shape === 'triangle') ? `lfo${shape[0].toUpperCase()}${shape.slice(1)}` : shape];
      points = Array.from({ length: N }, (_, i) => Math.round(100 * f(i / N, width)));
    }
    paintCanvas();
  }

  return { element: canvas, show, value: () => points.join(',') };
}
