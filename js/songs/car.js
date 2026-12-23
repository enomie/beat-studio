// Car Test, 60 BPM: one bar of four measures (16 s), not a song: key in, ignition, the starter
// cranks, the engine catches, idles, gets some gas, is switched off and runs out.
// The revs are a drawn LFO over the length of the engine note (pitch, chop speed and filter follow
// it), so they glide without steps. One 16th is a quarter second.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { slots } from '../synth2/params.js';

const RUN_FROM = 4.2;  // seconds: the engine catches
const RUN_TO = 14.6;   // and stands still
const PERIOD = 16;     // one cycle of the drawn curves, longer than the engine note
const SPAN = 17.28;    // semitones the revs curve reaches at 100 (pitch amount 0.6)

// [second, semitones from idle]: cranking speed, flare, idle, gas, idle, key off
const REVS = [[4.2, -7], [4.55, 10], [5, 7], [5.8, 0], [8, 0], [9.2, 12], [9.6, 14], [10, 12.5], [11.2, -1.5], [11.8, 0], [13, 0], [13.6, -5], [14.6, -14]];
// [second, loudness 0 to 1]
const LOUD = [[4.2, 0.5], [4.5, 1], [5.8, 0.75], [8, 0.75], [9.3, 1], [10.2, 0.95], [11.4, 0.75], [13, 0.72], [13.8, 0.45], [14.2, 0.55], [14.6, 0]];

const at = (points, t) => {
  const i = points.findIndex(([x]) => x > t);
  if (i === 0) return points[0][1];
  if (i < 0) return points.at(-1)[1];
  const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
  return y0 + ((y1 - y0) * (t - x0)) / (x1 - x0);
};
const draw = (fn) => Array.from({ length: 128 }, (_, i) => Math.round(Math.max(-100, Math.min(100, 100 * fn(RUN_FROM + (i / 128) * PERIOD))))).join(',');

export function buildCar(model, { add: create, newBar }) {
  model.bpm = 60;
  const make = (label, params) => create('drum-kick', label, {
    duckSource: 'off', fixedPitch: 'no', env2Decay: 0.01, volume: 1, velocitySense: 0.8, ...slots(['off', 'off', 0]), ...params,
  });
  const noise = { osc1Level: 0, noiseLevel: 1 };
  const room = { reverbSize: 0.25, reverbDamp: 0.6, reverbMix: 0.1 };

  // the engine sounds hold one note; lfo3 = revs, lfo4 = loudness
  const curves = {
    noteEnd: 'damps', env1Attack: 0.03, env1Sustain: 1, env1Release: 0.08,
    lfo3Shape: 'drawn', lfo3Rate: 1 / PERIOD, lfo3Draw: draw((t) => at(REVS, t) / SPAN),
    lfo4Shape: 'drawn', lfo4Rate: 1 / PERIOD, lfo4Draw: draw((t) => at(LOUD, t) - 1),
  };
  const revs = (cutoff, ...more) => slots(['lfo3', 'pitch', 0.6], ['lfo3', 'cutoff1', cutoff], ['lfo4', 'volume', 1], ...more);
  // a chop at the firing rate follows the revs: 4 octaves of rate at amount 1
  const follow = ['lfo3', 'lfo1Rate', 0.36];

  // the firing itself: a narrow pulse at about 29 Hz, uneven
  const engine = make('Engine', {
    ...curves, osc1Wave: 'pulse', osc1Width: 0.18, osc1Level: 0.8, osc2Level: 0.5, osc2Wave: 'saw', osc2Octave: 1, osc2Fine: 14,
    filter1Type: 'lowpass', cutoff1: 0.34, reso1: 0.3, lfo2Shape: 'random', lfo2Rate: 11,
    ...revs(0.2, ['lfo2', 'volume', 0.12], ['lfo2', 'pitch', 0.07]),
    fx1: 'drive', driveType: 'tube', driveAmount: 0.55, driveTone: 0.55, fx2: 'eq', eqLow: 3, eqMid: 4, eqMidFreq: 320, fx3: 'reverb', ...room,
  });
  // the exhaust: brown noise cut into single bangs
  const exhaust = make('Exhaust', {
    ...curves, ...noise, noiseColor: 'brown', filter1Type: 'lowpass', cutoff1: 0.36, reso1: 0.2,
    lfo1Shape: 'saw', lfo1Rate: 29.1,
    ...revs(0.25, ['lfo1', 'volume', 0.6], follow),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.4, driveTone: 0.5, fx2: 'reverb', ...room,
  });
  // the body of the car shaking
  const sub = make('Sub', { ...curves, osc1Wave: 'sine', osc1Level: 1, ...revs(0), fx1: 'drive', driveType: 'soft', driveAmount: 0.25 });
  // belt and valves: a thin ticking on top, faster with the revs
  const valves = make('Valves', {
    ...curves, ...noise, noiseColor: 'pink', filter1Type: 'bandpass', cutoff1: 0.62, reso1: 0.35,
    lfo1Shape: 'saw', lfo1Rate: 14.6,
    ...revs(0.15, ['lfo1', 'volume', 0.9], follow),
    fx1: 'reverb', ...room,
  });

  // the starter motor whines and chugs against the compression
  const starter = make('Starter', {
    noteEnd: 'damps', env1Attack: 0.05, env1Sustain: 1, env1Release: 0.06,
    osc1Wave: 'pulse', osc1Width: 0.25, osc1Level: 0.6, osc2Wave: 'saw', osc2Level: 0.35, osc2Octave: 2, osc2Semi: 7,
    noiseLevel: 0.25, noiseColor: 'pink', filter1Type: 'lowpass', cutoff1: 0.55, reso1: 0.35,
    lfo1Shape: 'sine', lfo1Rate: 6.3, env2Attack: 0.3, env2Sustain: 1,
    ...slots(['lfo1', 'volume', 0.4], ['lfo1', 'pitch', -0.22], ['lfo1', 'cutoff1', 0.1], ['env2', 'pitch', 0.2]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.35, driveTone: 0.6, fx2: 'reverb', ...room,
  });
  // the lock turning into its detents: a dull mechanical clack with a little metal in it
  const clack = make('Clack', {
    osc1Level: 0, noiseLevel: 0.7, noiseColor: 'pink', bodyLevel: 0.8, bodyMaterial: 'bar', bodyPartials: 12, bodyDecay: 0.06, bodyDamp: 0.6,
    bodyHard: 0.85, bodyNoise: 0.6, filter1Type: 'lowpass', cutoff1: 0.68, env1Decay: 0.05, env1Sustain: 0,
    knockLevel: 0.9, knockTone: 190, knockLength: 0.018, fx1: 'drive', driveType: 'soft', driveAmount: 0.3, fx2: 'reverb', ...room,
  });
  // the whoomp of catching and the last shudder
  const thud = make('Thud', {
    osc1Level: 0.8, osc1Wave: 'sine', noiseLevel: 0.8, noiseColor: 'brown', filter1Type: 'lowpass', cutoff1: 0.3,
    env1Decay: 0.4, env2Attack: 0.001, env2Decay: 0.2, ...slots(['env2', 'pitch', 0.5], ['env2', 'cutoff1', 0.2]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.35, fx2: 'reverb', ...room,
  });

  const LEVEL = [[engine, 0.9], [exhaust, 1], [sub, 0.6], [valves, 0.5], [starter, 0.7], [clack, 1.6], [thud, 1.2]];
  for (const [synth, level] of LEVEL) synth.params.outLevel = level;

  const bar = newBar(model);
  bar.name = 'Car';
  bar.steps = 4 * STEP_COUNT;
  // [second, pitch, loudness, seconds long]
  const play = (synth, events) => {
    for (const [from, pitch, level, len = 0.1] of events) {
      const tick = (s) => Math.round(s * 4 * TICKS_PER_STEP * 2) / 2;
      bar.synths[synth.id].push({ pitch, level, start: tick(from), length: Math.max(1, tick(len)) });
    }
  };
  // the key, one clack each: ignition on, turn to start, let go, turn off
  play(clack, [[1.2, 67, 0.55], [2, 50, 1], [4.6, 57, 0.6], [13, 53, 0.9]]);
  play(starter, [[2.1, 40, 0.9, 2.3]]);
  play(thud, [[4.3, 33, 0.9, 0.4], [14.35, 28, 0.6, 0.3]]);
  for (const [synth, pitch] of [[engine, 22], [exhaust, 34], [sub, 34], [valves, 60]]) play(synth, [[RUN_FROM, pitch, 1, RUN_TO - RUN_FROM]]);

  model.bars.push(bar);
  model.song.clips.push({ id: model.nextId++, bar: bar.id, lane: 0, start: 0, length: bar.steps, offset: 0 });
}
