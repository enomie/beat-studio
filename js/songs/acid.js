// Acid Test, 132 BPM, 16 measures in A minor with a flat second: intro, groove, break, build, drop.
// A test track for listening: the parts are named bars, drums, acid, effects and sub have their own
// lanes, and the filter, resonance, drive, echo and pan moves are automation curves. Own music.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { fitLength } from '../check.js';

const SOFT = 2 / 3;

export function buildAcid(model, { add: create, newBar }) {
  const make = (preset, label, params, extra) => create(preset, label, params, { root: 9, scale: 'minor', ...extra });
  model.bpm = 132;

  const acid = make('acid', 'Acid', {
    osc1Wave: 'saw', voiceMode: 'mono', glide: 0.06, cutoff1: 0.3, reso1: 0.8, keytrack1: 0.3, env1Decay: 0.25, env1Sustain: 0.5, env1Release: 0.05,
    env2Decay: 0.16, mod1Source: 'env2', mod1Target: 'cutoff1', mod1Amount: 0.4, mod2Source: 'velocity', mod2Target: 'cutoff1', mod2Amount: 0.2,
    fx1: 'drive', driveType: 'tube', driveAmount: 0.3, fx2: 'delay', delayTime: '1/8.', delayMix: 0.12, delayFeedback: 0.45,
    duck: 0.65, outLevel: LEVEL.acid,
  });
  const answer = make('acid', 'Acid answer', {
    osc1Wave: 'pulse', osc1Width: 0.3, voiceMode: 'mono', glide: 0.04, cutoff1: 0.4, reso1: 0.75, env1Sustain: 0, env1Decay: 0.2,
    env2Decay: 0.12, mod1Source: 'env2', mod1Target: 'cutoff1', mod1Amount: 0.35,
    fx1: 'drive', driveAmount: 0.2, fx2: 'delay', delayTime: '1/8', delayMix: 0.3, delayPingpong: 'on', duck: 0.4, outLevel: LEVEL.answer,
  });
  const riser = make('lead', 'Riser', {
    osc1Level: 0, osc2Level: 0, noiseLevel: 1, filter1Type: 'bandpass', cutoff1: 0.3, reso1: 0.55, env1Attack: 1.5, env1Sustain: 1, env1Release: 0.05,
    fx1: 'reverb', reverbMix: 0.25, outLevel: LEVEL.riser,
  });
  const sub = make('bass', 'Sub', {
    osc1Level: 0, osc3Level: 0.9, osc3Wave: 'sine', filter1Type: 'off', env1Sustain: 1, env1Release: 0.04, mod1Amount: 0, duck: 0.8, duckRelease: 0.2, outLevel: LEVEL.sub,
  });
  const drum = (id, label, role, params = {}) => make(`drum-${id}`, label, { ...params, outLevel: LEVEL[id] }, { role });
  // punch: a fast hard pitch fall, a click on top, saturation and more low end
  const kick = drum('kick', 'Kick', 'kick', {
    env1Decay: 0.38, env2Decay: 0.045, knockLevel: 0.35, knockTone: 1100, knockLength: 0.012,
    fx1: 'drive', driveType: 'tube', driveAmount: 0.55, fx2: 'eq', eqLow: 5, eqMid: -3, eqMidFreq: 350, fx3: 'compressor', compAmount: 0.4, compAttack: 0.02,
  });
  const clap = drum('clap', 'Clap', 'snare', { fx1: 'reverb', reverbMix: 0.18, reverbSize: 0.5 });
  const hat = drum('hihat', 'Hat', 'hat');
  const open = drum('openhat', 'Open hat', 'hat');
  const rim = drum('rim', 'Rim', 'perc', { fx1: 'delay', delayMix: 0.25, delayTime: '1/8.' });
  const crash = drum('crash', 'Crash', 'crash');

  // events are [sound, start, length, level, pitch] in ticks; positions below are 16ths
  const n = (synth, pitch, at, len, level = 1) => [synth, at * TICKS_PER_STEP, len * TICKS_PER_STEP, level, pitch];
  const hit = (synth, at, level = 1) => [synth, at * TICKS_PER_STEP, 1, level];
  const each = (measures, fn) => Array.from({ length: measures }, (_, m) => fn(m * STEP_COUNT, m)).flat();

  // the acid line: one motif (root, octave jump, falling G-E), the second measure answers it with the
  // flat second on top. One measure: [16th, pitch, length, level]. A length over 1 is a slide
  const MOTIF = [[0, 45, 1], [2, 45, 1, 0.5], [3, 57, 1.5], [4, 55, 1], [6, 52, 2]];
  const LINE_A = [...MOTIF, [8, 45, 1], [10, 45, 1, 0.5], [11, 57, 1.5], [12, 55, 1], [14, 52, 1.5], [15, 48, 1]];
  const LINE_B = [...MOTIF, [8, 45, 1], [10, 45, 1, 0.5], [11, 58, 1.5], [12, 57, 3], [15, 55, 1, 0.5]];
  const line = (measures, until = Infinity) => each(measures, (at, m) => (m % 2 ? LINE_B : LINE_A)
    .filter(([s]) => at + s < until).map(([s, p, len, level]) => n(acid, p, at + s, len, level ?? 1)));

  // drums
  const four = (at) => [0, 4, 8, 12].map((s) => hit(kick, at + s));
  const claps = (at) => [hit(clap, at + 4), hit(clap, at + 12)];
  const hats = (at) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((s) => hit(hat, at + s, s % 4 === 2 ? 1 : 0.35));
  const rims = (at) => [3, 6, 11].map((s) => hit(rim, at + s, SOFT));

  const introDrums = each(2, (at) => [...four(32 + at), ...[2, 6, 10, 14].map((s) => hit(hat, 32 + at + s, SOFT))]);
  const grooveDrums = each(4, (at, m) => [...four(at), ...claps(at), ...hats(at), ...(m % 2 ? rims(at) : []), ...(m === 3 ? [hit(clap, at + 15, SOFT)] : [])]);
  // build: claps from quarters to 32nds, kick in the first measure only, the last half measure is empty
  const roll = [0, 4, 8, 12, 16, 18, 20, 22, ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map((s) => 20 + 4 + s)];
  const buildDrums = [...four(0), ...roll.filter((s) => s < 24).map((s) => hit(clap, s, 0.35 + 0.65 * (s / 24)))];
  const dropDrums = [hit(crash, 0), ...each(4, (at, m) => [...four(at), ...claps(at), ...hats(at), ...rims(at),
    ...[2, 6, 10, 14].map((s) => hit(open, at + s, SOFT)), ...(m === 3 ? [hit(kick, at + 14), hit(clap, at + 14), hit(clap, at + 15)] : [])])];

  // sub: between the kicks
  const subLine = (measures) => each(measures, (at, m) => [2, 6, 10, 14].map((s) => n(sub, m % 4 === 3 && s > 8 ? 34 : 33, at + s, 2)));
  // answer: higher and sparse, every second measure
  const ANSWER = [[2, 69, 1], [5, 70, 1], [6, 69, 2], [11, 64, 1], [14, 72, 1], [18, 69, 1], [21, 70, 2], [24, 72, 1], [27, 69, 1], [29, 67, 1], [30, 64, 2]];
  const answerLine = [0, 32].flatMap((at) => ANSWER.map(([s, p, len]) => n(answer, p, at + s, len)));

  // one value per tick, straight lines between the points [16th, value]
  const curve = (bar, synth, control, points) => {
    (bar.auto ??= {})[`s:${synth.id}:${control}`] = Array.from({ length: bar.steps * TICKS_PER_STEP }, (_, t) => {
      const at = t / TICKS_PER_STEP;
      const i = points.findLastIndex(([x]) => x <= at);
      const [a, from] = points[i], [b, to] = points[i + 1] ?? points[i];
      return Math.round((b === a ? from : from + (to - from) * (at - a) / (b - a)) * 100) / 100;
    });
  };
  const add = (name, measures, events, lane, at, curves = []) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = measures * STEP_COUNT;
    for (const [synth, start, length, level, pitch] of events) {
      bar.synths[synth.id].push({ pitch: pitch ?? synth.params.rootNote, start, length: fitLength(`${name}, ${synth.label}`, start, length, bar.steps * TICKS_PER_STEP), level });
    }
    for (const [synth, control, points] of curves) curve(bar, synth, control, points);
    model.bars.push(bar);
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane, start: at * STEP_COUNT, length: bar.steps, offset: 0 });
  };
  // every acid bar sets all four moving controls, so nothing is left over from the bar before
  const moves = (cutoff, reso, drive, echo) => [[acid, 'cutoff1', cutoff], [acid, 'reso1', reso], [acid, 'driveAmount', drive], [acid, 'delayMix', echo]];

  // lane 1: drums
  add('Intro drums', 4, introDrums, 0, 0);
  add('Groove drums', 4, grooveDrums, 0, 4);
  add('Build drums', 2, buildDrums, 0, 10);
  add('Drop drums', 4, dropDrums, 0, 12);
  // lane 2: the acid line
  add('Intro acid', 4, line(4), 1, 0, moves([[0, 0.1], [32, 0.2], [64, 0.32]], [[0, 0.7], [64, 0.78]], [[0, 0.2]], [[0, 0.15]]));
  add('Groove acid', 4, line(4), 1, 4, moves(
    [[0, 0.3], [14, 0.42], [16, 0.28], [30, 0.5], [32, 0.3], [46, 0.45], [48, 0.32], [62, 0.6], [64, 0.35]],
    [[0, 0.78], [24, 0.88], [32, 0.78], [56, 0.9], [64, 0.8]], [[0, 0.3]], [[0, 0.1]]));
  add('Break', 2, line(2, 28), 1, 8, moves(
    [[0, 0.22], [28, 0.55]], [[0, 0.75], [28, 0.93]], [[0, 0.25]],
    // the echo grows, then the last beat is silent
    [[0, 0.2], [26, 0.55], [27.5, 0.55], [28, 0], [32, 0]]));
  add('Build acid', 2, line(2, 24), 1, 10, moves(
    [[0, 0.25], [24, 0.7]], [[0, 0.8], [24, 0.9]], [[0, 0.3], [24, 0.7]], [[0, 0.15], [23, 0.35], [24, 0], [32, 0]]));
  add('Drop acid', 4, line(4), 1, 12, moves(
    [[0, 0.62], [8, 0.4], [16, 0.68], [24, 0.45], [32, 0.72], [40, 0.45], [48, 0.75], [64, 0.15]],
    [[0, 0.85], [48, 0.88], [64, 0.7]], [[0, 0.65], [64, 0.4]], [[0, 0.1], [56, 0.1], [64, 0.4]]));
  // lane 3: riser and answer
  add('Riser', 2, [n(riser, 60, 0, 24)], 2, 10, [[riser, 'cutoff1', [[0, 0.25], [24, 0.85], [32, 0.85]]], [riser, 'volume', [[0, 0.15], [23, 1], [24, 0], [32, 0]]]]);
  add('Answer', 4, answerLine, 2, 12, [[answer, 'cutoff1', [[0, 0.35], [32, 0.65], [48, 0.5], [64, 0.25]]], [answer, 'pan', [[0, -0.5], [16, 0.5], [32, -0.5], [48, 0.5], [64, 0]]]]);
  // lane 4: sub
  add('Groove sub', 4, subLine(4), 3, 4);
  add('Drop sub', 4, subLine(4), 3, 12);
}

// level after the effects per sound, set by measuring
const LEVEL = { acid: 0.8, answer: 0.6, riser: 1.4, sub: 1.8, kick: 2.5, clap: 1.6, hihat: 0.8, openhat: 0.6, rim: 0.6, crash: 0.6 };
