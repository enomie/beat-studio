// Shared AudioContext, output with analyser (for the oscilloscope).

import { createMaster } from './master.js';

export const addSynthModule = (context) => context.audioWorklet.addModule(new URL('../synth2/worklet.js', import.meta.url));
let loading = null;
let ready = false;
export const isReady = () => ready;

let ctx = null;
let analyser = null;
let master = null;

export function getContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.connect(ctx.destination);
    master = createMaster(ctx, analyser);
  }
  return ctx;
}

// Must be called from a user action (click, key).
export async function unlock() {
  const c = getContext();
  if (c.state === 'suspended') await c.resume();
  await (loading ??= addSynthModule(c));
  ready = true;
  return c;
}

export function getOutput() {
  getContext();
  return master;
}

export function getAnalyser() {
  return analyser;
}
