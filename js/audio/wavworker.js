// Worker behind the WAV export: cuts and levels the rendered channels and encodes them.
// In: { channels: Float32Array[], rate, level, loop: { start, length } | null, min }. Out: the WAV Blob.

import { encodeWav } from './wav.js';

const QUIET = 3e-4;   // about -70 dB
const TARGET = 10 ** (-14 / 20); // loudness of an exported song (RMS of its sounding parts)

// RMS over the blocks that are not (nearly) silent
function loudness(data, rate) {
  const size = Math.round(rate * 0.4);
  let total = 0, blocks = 0;
  for (let at = 0; at + size <= data[0].length; at += size) {
    let sum = 0;
    for (const d of data) for (let i = at; i < at + size; i++) sum += d[i] * d[i];
    sum /= size * data.length;
    if (sum > 1e-4) { total += sum; blocks++; }
  }
  return blocks ? Math.sqrt(total / blocks) : 0;
}

// cut the silence after the end, but never the song itself, and end without a click
function trimTail(data, rate, min) {
  let last = min;
  for (const d of data) {
    for (let i = d.length - 1; i > last; i--) if (Math.abs(d[i]) > QUIET) { last = i; break; }
  }
  const out = data.map((d) => d.subarray(0, Math.min(d.length, last + Math.round(0.3 * rate))));
  const fade = Math.round(0.05 * rate);
  for (const d of out) for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade;
  return out;
}

onmessage = ({ data: { channels, rate, level, loop, min } }) => {
  const data = loop
    ? channels.map((d) => d.subarray(loop.start, loop.start + loop.length))
    : trimTail(channels, rate, min);

  // songs and bars leave at the same loudness, as far as the peaks allow; a single sound keeps its level
  let peak = 0;
  for (const d of data) for (const x of d) peak = Math.max(peak, Math.abs(x));
  const loud = level ? loudness(data, rate) : 0;
  const k = Math.min(loud > 0 ? TARGET / loud : 1, peak > 0 ? 0.98 / peak : 1);
  if (k !== 1) for (const d of data) for (let i = 0; i < d.length; i++) d[i] *= k;

  postMessage(encodeWav(data, rate));
};
