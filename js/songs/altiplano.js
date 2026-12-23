// Altiplano, 140 BPM, E minor, 64 measures, half time. Dub with Andean colours: deep round sub,
// wooden percussion, a plucked small guitar, a breathy flute, echo and reverb throws, much room.
// Intro 8, Rise 8, First 16, Echo break 8, Second 16, Out 8. Own music.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { fitLength } from '../check.js';

// level after the effects per sound, set by measuring
const LEVEL = { kick: 1.6, snare: 1.4, rim: 1.4, cajon: 1.4, shaker: 0.4, hat: 1.2, tom: 1.2, sub: 1.7, charango: 1.6, flute: 0.9, stab: 1.4, wind: 1.2 };

export function buildAltiplano(model, { add: create, newBar }) {
  model.bpm = 140;
  model.song.lanes = 6;
  const make = (preset, id, label, params, extra) => create(preset, label, { ...params, outLevel: LEVEL[id] }, { root: 4, scale: 'minor', ...extra });
  const drum = (preset, id, label, role, params) => make(`drum-${preset}`, id, label, params, { role });

  const kick = drum('kick', 'kick', 'Kick', 'kick', {
    env1Decay: 0.34, env2Decay: 0.05, knockLevel: 0.2, knockTone: 700, knockLength: 0.012, fx1: 'drive', driveType: 'tube', driveAmount: 0.3,
  });
  // dry and woody, the echo is thrown on it by automation
  const snare = drum('snare', 'snare', 'Snare', 'snare', {
    rootNote: 57, env1Decay: 0.18, bodyDecay: 0.2, noiseLevel: 0.5, fx1: 'delay', delayTime: '1/4', delayMix: 0, delayFeedback: 0.55, delayTone: 0.35, delayPingpong: 'on',
    fx2: 'reverb', reverbMix: 0.16, reverbSize: 0.7,
  });
  // wood and hand drum: uneven partials, a lot of hand noise, a thump, never twice the same
  const hand = { bodyLive: 0.85, bodyWidth: 0.4, bodyPartials: 40, env1Sustain: 0, noiseColor: 'pink', filter1Type: 'lowpass', reso1: 0, mod3Source: 'random', mod3Target: 'pitch', mod3Amount: 0.14, mod4Source: 'random', mod4Target: 'cutoff1', mod4Amount: 0.08, mod5Source: 'velocity', mod5Target: 'cutoff1', mod5Amount: 0.2 };
  const rim = drum('rim', 'rim', 'Wood click', 'perc', {
    ...hand, rootNote: 66, bodyDecay: 0.05, bodyDamp: 0.55, bodyHard: 0.6, bodyNoise: 0.7, noiseLevel: 0.35, knockLevel: 0.2, knockTone: 420, knockLength: 0.012,
    cutoff1: 0.62, env1Decay: 0.07, pan: 0.35, human: 3, fx1: 'delay', delayTime: '1/8.', delayMix: 0.14, delayFeedback: 0.35, delayPingpong: 'on', fx2: 'reverb', reverbMix: 0.18, reverbSize: 0.4,
  });
  // cajon: the slap of a hand on a box, more thump and rustle than tone
  const cajon = drum('rim', 'cajon', 'Cajon', 'perc', {
    ...hand, rootNote: 45, bodyMaterial: 'skin', bodyDecay: 0.13, bodyDamp: 0.65, bodyHard: 0.35, bodyNoise: 0.8, noiseLevel: 0.45, knockLevel: 0.4, knockTone: 150, knockLength: 0.025,
    cutoff1: 0.56, env1Decay: 0.13, pan: -0.25, human: 3, fx1: 'compressor', compAmount: 0.3, compAttack: 0.015, fx2: 'reverb', reverbMix: 0.14, reverbSize: 0.4,
  });
  // seed shaker: short crisp grains, each a little different
  const shaker = drum('hihat', 'shaker', 'Seed shaker', 'hat', {
    bodyLevel: 0, noiseLevel: 0.8, filter1Type: 'highpass', cutoff1: 0.74, reso1: 0.35, env1Attack: 0.004, env1Decay: 0.045, pan: -0.45, human: 3,
    mod3Source: 'random', mod3Target: 'cutoff1', mod3Amount: 0.07,
  });
  const hat = drum('hihat', 'hat', 'Hat', 'hat', { pan: 0.4 });
  const tom = drum('tomlow', 'tom', 'Low drum', 'perc', { rootNote: 40, bodyDecay: 0.8, fx1: 'reverb', reverbMix: 0.3, reverbSize: 0.85 });

  const sub = make('bass', 'sub', 'Sub', {
    osc1Wave: 'triangle', osc1Level: 0.3, osc3Level: 0, filter1Type: 'lowpass', cutoff1: 0.3, reso1: 0, mod1Amount: 0, mod2Source: 'env2', mod2Target: 'pitch', mod2Amount: 0,
    osc2Wave: 'sine', osc2Level: 1, osc2Octave: 0, osc2Fine: 0, env1Attack: 0.008, env1Sustain: 1, env1Release: 0.16,
    voiceMode: 'mono', glide: 0.05, duck: 0.45, duckRelease: 0.18, fx1: 'drive', driveType: 'tube', driveAmount: 0.35,
  });
  // charango: short bright paired strings
  const charango = make('guitar', 'charango', 'Charango', {
    stringDecay: 1.3, stringBright: 0.8, stringPos: 0.09, stringCount: 2, stringDetune: 7, env1Release: 0.1, human: 9, pan: -0.2, duck: 0.2,
    fx1: 'delay', delayTime: '1/8.', delayMix: 0.22, delayFeedback: 0.4, delayPingpong: 'on', fx2: 'reverb', reverbMix: 0.22, reverbSize: 0.75,
  });
  // cane flute: a soft tone with breath and late vibrato
  const flute = make('lead', 'flute', 'Cane flute', {
    osc1Wave: 'triangle', osc2Wave: 'sine', osc2Level: 0.25, osc2Octave: 1, noiseLevel: 0.1, noiseColor: 'pink', cutoff1: 0.55, reso1: 0.12,
    env1Attack: 0.07, env1Sustain: 0.85, env1Release: 0.18, voiceMode: 'legato', glide: 0.07, lfo1Rate: 5.2, lfo1Fade: 0.7,
    mod1Source: 'lfo1', mod1Target: 'pitch', mod1Amount: 0.08, mod2Source: 'env2', mod2Target: 'pitch', mod2Amount: -0.12, env2Attack: 0.001, env2Decay: 0.08,
    pan: 0.2, duck: 0.2, fx1: 'delay', delayTime: '1/4', delayMix: 0.22, delayFeedback: 0.45, fx2: 'reverb', reverbMix: 0.35, reverbSize: 0.85,
  });
  // dub stab: a short dark chord, mostly heard in its echoes
  const stab = make('lead', 'stab', 'Dub stab', {
    osc1Wave: 'saw', osc2Wave: 'pulse', osc2Level: 0.4, osc2Fine: 9, cutoff1: 0.32, reso1: 0.3, env1Sustain: 0, env1Decay: 0.2, env1Release: 0.1,
    env2Decay: 0.1, mod1Source: 'env2', mod1Target: 'cutoff1', mod1Amount: 0.25, duck: 0.3,
    fx1: 'delay', delayTime: '1/8.', delayMix: 0.4, delayFeedback: 0.6, delayTone: 0.35, delayPingpong: 'on', fx2: 'reverb', reverbMix: 0.25, reverbSize: 0.8,
  });
  const wind = make('lead', 'wind', 'Mountain wind', {
    osc1Level: 0, osc2Level: 0, noiseLevel: 0.7, noiseColor: 'pink', filter1Type: 'bandpass', cutoff1: 0.42, reso1: 0.45, env1Attack: 1.5, env1Sustain: 1, env1Release: 2,
    lfo1Shape: 'drift', lfo1Rate: 0.3, mod1Source: 'lfo1', mod1Target: 'cutoff1', mod1Amount: 0.2, lfo2Rate: 0.11, mod2Source: 'lfo2', mod2Target: 'pan', mod2Amount: 0.6,
    fx1: 'reverb', reverbMix: 0.4, reverbSize: 0.9,
  });

  // events are [sound, pitch, at, length, level]; at and length in 16ths within a bar of 4 measures
  const hit = (synth, at, level = 1) => [synth, synth.params.rootNote, at, 0.5, level];
  const each = (fn) => [0, 1, 2, 3].flatMap((m) => fn(m * STEP_COUNT, m));
  // late off-16ths give the swing
  const swung = (s) => (s % 2 ? s + 1 / 3 : s);

  const bar = (name, events, curves = []) => {
    const b = newBar(model);
    b.name = name;
    b.steps = 4 * STEP_COUNT;
    const ticks = b.steps * TICKS_PER_STEP;
    for (const [synth, pitch, at, len, level] of events) {
      const start = Math.round(at * TICKS_PER_STEP * 2) / 2;
      const length = Math.max(1, Math.round(len * TICKS_PER_STEP * 2) / 2);
      b.synths[synth.id].push({ pitch, start, length: fitLength(`${name}, ${synth.label}`, start, length, ticks), level });
    }
    // curves: [sound, control, [16th, value] points], straight lines between them
    for (const [synth, control, points] of curves) {
      (b.auto ??= {})[`s:${synth.id}:${control}`] = Array.from({ length: ticks }, (_, t) => {
        const at = t / TICKS_PER_STEP;
        const i = points.findLastIndex(([x]) => x <= at);
        const [a, from] = points[i], [z, to] = points[i + 1] ?? points[i];
        return Math.round((z === a ? from : from + (to - from) * (at - a) / (z - a)) * 100) / 100;
      });
    }
    model.bars.push(b);
    return b;
  };
  const place = (b, lane, ...measures) => {
    for (const m of measures) model.song.clips.push({ id: model.nextId++, bar: b.id, lane, start: m * STEP_COUNT, length: b.steps, offset: 0 });
  };

  // drums: kick on one, snare on three
  const groove = each((at, m) => [
    hit(kick, at), ...(m % 2 ? [hit(kick, at + 11, 0.7)] : []), ...(m === 2 ? [hit(kick, at + 7, 0.55)] : []),
    hit(snare, at + 8), ...(m === 3 ? [hit(snare, at + 15, 0.35)] : []),
  ]);
  // the last snare of every four measures flies into the echo
  const throws = [[snare, 'delayMix', [[0, 0], [55, 0], [56, 0.55], [60, 0.55], [63, 0.2]]]];
  const drums = bar('Half step', groove, throws);
  const drums2 = bar('Half step 2', [...groove, ...each((at, m) => [hit(hat, at + 4, 0.35), hit(hat, at + 12, 0.45), ...(m % 2 ? [hit(hat, at + swung(15), 0.3)] : [])])], throws);
  const lone = bar('Lone drum', each((at, m) => [hit(kick, at, 0.7), hit(rim, at + 8, 0.6), ...(m === 0 ? [hit(tom, at, 0.6)] : [])]));

  // percussion: cajon in three-three-two against the half step
  const cajonLine = each((at, m) => [[3, 0.6], [6, 0.8], [11, 0.45], [14, 0.7], ...(m === 3 ? [[15, 0.35]] : [])]
    .map(([s, l]) => hit(cajon, at + swung(s), l)));
  const shake = each((at, m) => [[2, 0.8], [3, 0.25], [6, 0.45], [10, 0.9], [11, 0.3], [14, 0.5], ...(m % 2 ? [[15, 0.35]] : [])]
    .map(([s, l]) => hit(shaker, at + swung(s), l)));
  const clicks = each((at, m) => (m % 2 ? [hit(rim, at + 14, 0.4)] : []));
  const percThin = bar('Cajon', cajonLine);
  const percFull = bar('Cajon and seeds', [...cajonLine, ...shake, ...clicks]);

  // sub: E, C, D, B, one root per measure, long and round
  const ROOTS = [28, 24, 26, 23];
  const subLine = bar('Sub', each((at, m) => {
    const r = ROOTS[m];
    // low and held; the last measure climbs back up to E
    return [[sub, r, at, 9, 1], [sub, r, at + 10, 4, 0.85], [sub, m === 3 ? 26 : r, at + 14, 2, 0.7]];
  }));
  const subSoft = bar('Sub alone', each((at, m) => [[sub, ROOTS[m], at, 14, 0.8]]));

  // charango: broken chords Em, C, D, Bm in three-three-two
  const CHORDS = [[59, 64, 67, 71], [60, 64, 67, 72], [57, 62, 66, 69], [59, 62, 66, 71]];
  const pick = bar('Charango', each((at, m) => [[0, 0], [3, 2], [6, 1], [8, 3], [11, 2], [14, 1]]
    .map(([s, i], k) => [charango, CHORDS[m][i], at + swung(s), 2, k % 3 === 0 ? 0.75 : 0.5])));
  const strum = bar('Charango strum', each((at, m) => [[0, 0.8], [6, 0.5], [12, 0.6], [14, 0.4]]
    .flatMap(([s, l]) => CHORDS[m].map((p, i) => [charango, p, at + s + i / 6, 1.5, l]))));

  // flute: a call of two measures and its answer
  const line = (list) => list.map(([p, at, len, l = 0.75]) => [flute, p, at, len, l]);
  const call = bar('Flute call', line([
    [71, 4, 4], [69, 8, 2, 0.6], [67, 10, 10], [64, 24, 6, 0.6],
    [69, 36, 4], [71, 40, 2, 0.6], [69, 42, 4], [66, 46, 14],
  ]));
  const answer = bar('Flute answer', line([
    [64, 0, 3, 0.6], [67, 3, 3], [71, 6, 10, 0.85], [72, 16, 6, 0.8], [71, 22, 2, 0.6], [67, 24, 8],
    [66, 32, 3, 0.6], [69, 35, 3], [66, 38, 4], [62, 42, 6, 0.6], [64, 48, 14],
  ]));

  // stabs off the beat, the echo does the rest
  const STABS = [[55, 59, 64], [55, 60, 64], [54, 57, 62], [54, 59, 62]];
  const chord = (at, m, l) => STABS[m].map((p) => [stab, p, at, 1, l]);
  const stabs = bar('Stabs', each((at, m) => [...chord(at + 4, m, 0.65), ...(m % 2 ? chord(at + 14, m, 0.4) : [])]));
  const stabOpen = bar('Stab echoes', [0, 2].flatMap((m) => chord(m * STEP_COUNT + 4, m, 0.7)),
    [[stab, 'cutoff1', [[0, 0.22], [64, 0.55]]], [stab, 'delayFeedback', [[0, 0.6], [48, 0.8], [64, 0.6]]]]);

  const air = bar('Wind', [[wind, 48, 0, 62, 0.7]]);

  // lanes: 0 drums, 1 percussion, 2 sub, 3 charango, 4 flute, 5 stabs and wind
  place(air, 5, 0, 4, 32, 56);
  // Intro 0-7: wind, charango, then the flute
  place(pick, 3, 0, 4);
  place(call, 4, 4);
  // Rise 8-15: wood, then the sub from below
  place(lone, 0, 8, 12);
  place(percThin, 1, 8, 12);
  place(subSoft, 2, 12);
  place(pick, 3, 8, 12);
  place(answer, 4, 12);
  // First 16-31
  place(drums, 0, 16, 20);
  place(drums2, 0, 24, 28);
  place(percFull, 1, 16, 20, 24, 28);
  place(subLine, 2, 16, 20, 24, 28);
  place(stabs, 5, 16, 20, 24, 28);
  place(call, 4, 20);
  place(answer, 4, 28);
  place(pick, 3, 24, 28);
  // Echo break 32-39
  place(stabOpen, 5, 36);
  place(strum, 3, 32, 36);
  place(answer, 4, 32);
  place(lone, 0, 36);
  place(percThin, 1, 36);
  // Second 40-55
  place(drums2, 0, 40, 44, 48, 52);
  place(percFull, 1, 40, 44, 48, 52);
  place(subLine, 2, 40, 44, 48, 52);
  place(stabs, 5, 40, 44, 48, 52);
  place(pick, 3, 40, 44);
  place(strum, 3, 48, 52);
  place(call, 4, 44, 52);
  place(answer, 4, 48);
  // Out 56-63
  place(percThin, 1, 56);
  place(subSoft, 2, 56);
  place(pick, 3, 56, 60);
  place(call, 4, 60);
}
