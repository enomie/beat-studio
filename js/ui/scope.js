// Oscilloscope: draws the analyser output.

import { themeColors } from './theme.js';

export function startScope(canvas, getAnalyser) {
  const g = canvas.getContext('2d');
  const color = themeColors(canvas);
  const bg = color('bg');
  const line = color('accent');
  let data = null;
  let flat = false; // the resting line is already on the canvas

  function frame() {
    requestAnimationFrame(frame);

    const analyser = getAnalyser();
    if (analyser) {
      data ??= new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteTimeDomainData(data);
    }
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const silent = !data || data.every((v) => v === 128);
    const resized = canvas.width !== w || canvas.height !== h;
    if (silent && flat && !resized) return; // nothing new to draw: no work while it is quiet
    flat = silent && !!data;
    if (resized) { canvas.width = w; canvas.height = h; }

    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (!data) return;

    g.lineWidth = 2;
    g.strokeStyle = line;
    g.beginPath();
    const dx = w / data.length;
    for (let i = 0; i < data.length; i++) {
      const y = (data[i] / 128) * (h / 2);
      if (i === 0) g.moveTo(0, y); else g.lineTo(i * dx, y);
    }
    g.stroke();
  }

  frame();
}
