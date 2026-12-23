// Output stage against clipping (live and WAV export):
// some headroom -> compressor for peaks -> soft limiter that never exceeds 1.
// Low levels pass unchanged, only peaks are rounded instead of hard clipped (which would click).

const CLIP_POWER = 8;

// soft curve: y = u / (1 + |u|^8)^(1/8). Practically linear up to about 0.7, tends to 1.
function softClipCurve() {
  const n = 4096;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const u = ((i / (n - 1)) * 2 - 1) * 4; // shaper input corresponds to -4 to 4
    curve[i] = u / (1 + Math.abs(u) ** CLIP_POWER) ** (1 / CLIP_POWER);
  }
  return curve;
}

// Returns the input; the output is connected to dest.
export function createMaster(ctx, dest) {
  const input = ctx.createGain();
  input.gain.value = 0.7;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 8;
  comp.ratio.value = 6;
  comp.attack.value = 0.003;
  comp.release.value = 0.12;

  const pre = ctx.createGain();
  pre.gain.value = 0.25; // shaper sees -1..1, the curve uses four times that
  const shaper = ctx.createWaveShaper();
  shaper.curve = softClipCurve();
  shaper.oversample = '4x';

  const out = ctx.createGain();
  out.gain.value = 0.92; // oversampling in the shaper can overshoot by a few percent

  // tidy up the sum: nothing below hearing, a little less boxiness. The highs stay as they are.
  const rumble = ctx.createBiquadFilter();
  rumble.type = 'highpass';
  rumble.frequency.value = 28;
  rumble.Q.value = -3;
  const box = ctx.createBiquadFilter();
  box.type = 'peaking';
  box.frequency.value = 320;
  box.Q.value = 0.8;
  box.gain.value = -1.5;

  input.connect(rumble);
  rumble.connect(box);
  box.connect(comp);
  comp.connect(pre);
  pre.connect(shaper);
  shaper.connect(out);
  out.connect(dest);
  return input;
}
