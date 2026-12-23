// Arena Rock 114 arranged to be over by 100 s: the sounds of arena.js, 46 measures, and a little
// Hammond organ under the palm mute and the power chords.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { fitLength } from '../check.js';

const SOFT = 2 / 3;

// tools: add(presetId, label, params, extra) makes a sound, newBar(model) an empty bar
export function buildArenaShort(model, { add: create, newBar }) {
  const make = (preset, label, params, extra) => create(preset, label, params, { root: 4, scale: 'minor', ...extra });
  model.bpm = 114;
  const string = { osc1Level: 0, stringLevel: 1, filter1Type: 'off', env1Attack: 0.002, env1Sustain: 1 };
  const amp = (drive, gain) => ({ ...string, fx1: 'drive', driveType: 'fuzz', driveAmount: drive, driveTone: 0.65, fx2: 'amp', ampGain: gain, ampMid: 2, fx3: 'cabinet' });
  const guitar = (label, params) => make('guitar', label, params);
  const mute = guitar('Palm mute', { ...amp(0.25, 0.6), driveType: 'tube', stringDecay: 0.55, stringBright: 0.55, stringPos: 0.12, env1Release: 0.05,
    // thump of the pick and the palm, more low end, and the width of a chorus
    knockLevel: 0.25, knockTone: 140, knockLength: 0.04, ampBass: 5, ampMid: 0, ampTreble: 3, fx4: 'chorus', chorusMix: 0.35, chorusRate: 0.3, chorusDepth: 1.6, outLevel: LEVEL.mute });
  const open = guitar('Power chords', { ...amp(0.2, 0.5), driveType: 'tube', ampBass: -3, ampTreble: 3, stringDecay: 7, stringBright: 0.65, env1Release: 0.12, fx4: 'phaser', phaserMix: 0.2, phaserRate: 0.5, outLevel: LEVEL.open });
  const solo = guitar('Fuzz lead', {
    ...amp(0.85, 0.75), filter1Type: 'bandpass', cutoff1: 0.55, reso1: 0.45, ampBass: 2, ampMid: 3,
    stringDecay: 9, stringBright: 0.7, stringPos: 0.13, stringHard: 0.7, env1Release: 0.15, voiceMode: 'mono', glide: 0.05, bendRange: 2,
    knockLevel: 0.08, knockTone: 900, knockLength: 0.012, lfo1Rate: 5.4, lfo1Fade: 0.45,
    mod1Source: 'lfo1', mod1Target: 'pitch', mod1Amount: 0.09, fbAmount: 0.45, fbHarmonic: 2, fbSwell: 1.1,
    fx4: 'phaser', phaserMix: 0.45, phaserRate: 1.4, phaserFeedback: 0.35, fx5: 'delay', delayMix: 0.18, delayTime: '1/8.',
    fx6: 'reverb', reverbMix: 0.18, outLevel: LEVEL.solo,
  });
  // long chord tones under the chorus, swirling
  const swirl = guitar('Swirl guitar', {
    ...string, stringDecay: 9, stringBright: 0.6, stringPos: 0.2, env1Release: 0.3, fx1: 'amp', ampGain: 0.35, fx2: 'cabinet',
    fx3: 'phaser', phaserMix: 0.6, phaserRate: 0.9, phaserFeedback: 0.45, fx4: 'reverb', reverbMix: 0.25, outLevel: LEVEL.swirl,
  });
  // Hammond: drawbars 8', 4', 2 2/3' and 2' in a drawn wave, 16' one octave down, key click, turning speaker
  const drawbars = Array.from({ length: 128 }, (_, i) => Math.round([1, 0.6, 0.4, 0.3].reduce((v, a, h) => v + a * Math.sin(2 * Math.PI * (h + 1) * i / 128), 0) * 55)).join(',');
  const organ = (label, params) => make('lead', label, {
    osc1Wave: 'drawn', osc1Draw: drawbars, osc1Level: 0.7, osc2Level: 0, osc3Level: 0.4, osc3Wave: 'sine', filter1Type: 'lowpass', cutoff1: 0.75, reso1: 0,
    env1Attack: 0.004, env1Sustain: 1, env1Release: 0.05, knockLevel: 0.08, knockTone: 1800, knockLength: 0.008,
    fx1: 'drive', driveType: 'tube', driveAmount: 0.2, fx2: 'chorus', chorusMix: 0.5, chorusRate: 5.8, chorusDepth: 1.2, fx3: 'reverb', reverbMix: 0.12, ...params,
  });
  const organMute = organ('Organ mute', { env1Sustain: 0.6, env1Decay: 0.12, outLevel: LEVEL.organMute });
  const organOpen = organ('Organ chords', { outLevel: LEVEL.organOpen });
  const bass = make('bass', 'Bass', { osc3Level: 0.55, cutoff1: 0.38, reso1: 0.15, fx1: 'drive', driveAmount: 0.15, env1Decay: 0.3, env1Sustain: 0.65, env1Release: 0.06, outLevel: LEVEL.bass });
  const drum = (id, label, role, params = {}) => make(`drum-${id}`, label, { ...params, outLevel: LEVEL[id] }, { role });
  const kick = drum('kick', 'Kick', 'kick');
  const snare = drum('snare', 'Snare', 'snare', { fx1: 'reverb', reverbMix: 0.18, reverbSize: 0.5 });
  const hat = drum('hihat', 'Hat', 'hat');
  const crash = drum('crash', 'Crash', 'crash');
  const tomH = drum('tomhigh', 'Tom high', 'tomhigh');
  const tomM = drum('tommid', 'Tom mid', 'tommid', { volume: 0.75 });
  const tomL = drum('tomlow', 'Tom low', 'tomlow', { volume: 0.75 });

  // events are [sound, start, length, level, pitch] in ticks; positions below are 16ths
  const hit = (synth, steps, level = 1) => steps.map((st) => [synth, st * 3, 1, level]);
  const n = (synth, pitch, at, len, level = 1) => [synth, at * 3, len * 3, level, pitch];
  const each = (measures, fn) => Array.from({ length: measures }, (_, m) => fn(m * 16, m)).flat();
  const chord = (root, at, len) => [root, root + 7, root + 12].map((p) => n(open, p, at, len));

  // the riff, two measures per root: chugging eighths, then two chords pushed ahead of the beat
  const chug = (at, root, steps) => steps.flatMap((st) => {
    const level = st % 4 ? SOFT : 1;
    return [n(mute, root, at + st, 2, level), n(bass, root - 12 < 28 ? root : root - 12, at + st, 2, level)];
  });
  const stab = (at, root, len) => [...chord(root, at, len), n(bass, root - 12 < 28 ? root : root - 12, at, len)];
  const riff = (roots) => roots.flatMap((root, i) => {
    const at = i * 32;
    return [...chug(at, root, [0, 2, 4, 6, 8]), ...stab(at + 11, root + 3, 3), ...stab(at + 14, root + 5, 4),
      ...chug(at, root, [18, 20, 22, 24, 26]), ...stab(at + 28, root - 2, 2), ...stab(at + 30, root, 2)];
  });
  const VERSE = [40, 40, 36, 38];

  // drums
  const beat = (measures, fill) => each(measures, (at, m) => {
    const last = fill && m === measures - 1;
    const out = [...hit(kick, (m % 2 ? [0, 6, 8, 11] : [0, 8, 10]).map((x) => at + x)), ...hit(snare, [at + 4])];
    for (let st = 0; st < (last ? 8 : 16); st += 2) out.push(...hit(hat, [at + st], st % 4 ? SOFT : 1));
    if (!last) return [...out, ...hit(snare, [at + 12])];
    return [...out, ...hit(snare, [at + 8, at + 9]), ...hit(tomH, [at + 10, at + 11]), ...hit(tomM, [at + 12, at + 13]), ...hit(tomL, [at + 14, at + 15])];
  });

  // chorus: C D Em, open chords ringing, bass pumping eighths
  const CHORUS = [36, 38, 40, 40, 36, 38, 43, 47];
  const chorus = CHORUS.flatMap((root, m) => {
    const at = m * 16;
    const r = root < 40 ? root + 12 : root;
    return [...chord(r, at, 6), ...chord(r, at + 6, 6), ...chord(r, at + 12, 4),
      ...[0, 2, 4, 6, 8, 10, 12, 14].map((st) => n(bass, root < 40 ? root : root - 12, at + st, 2)),
      // muted eighths under the ringing chords, so the chorus hits harder than the verse
      ...[0, 2, 4, 6, 8, 10, 12, 14].flatMap((st) => [n(mute, r, at + st, 2)]),
      ...[r + 12, r + 19].map((p) => n(swirl, p, at, 16, SOFT))];
  });
  // own hook, [pitch, start, length]
  const HOOK = [[76, 0, 6], [79, 6, 4], [76, 10, 6], [78, 16, 6], [81, 22, 10], [83, 32, 12], [81, 44, 4], [79, 48, 8], [76, 56, 8],
    [76, 64, 6], [79, 70, 4], [84, 74, 6], [83, 80, 6], [81, 86, 10], [79, 96, 4], [81, 100, 4], [83, 104, 8], [86, 112, 4], [83, 116, 12]];
  const hook = HOOK.map(([p, at, len]) => n(solo, p - 12, at, len));

  // solo: pentatonic runs climbing to a long bent note
  const run = (at, pitches, len) => pitches.map((p, i) => n(solo, p, at + i * len, len + (i % 3 === 0 ? 1 : 0), i % 4 ? SOFT : 1));
  const lick = [
    n(solo, 71, 0, 3), n(solo, 74, 2, 6), n(solo, 76, 8, 8),
    ...run(16, [76, 79, 81, 79, 76, 74, 71, 74], 2),
    ...run(32, [76, 79, 81, 83, 79, 81, 83, 86, 81, 83, 86, 88, 83, 86, 88, 91], 1), n(solo, 88, 48, 16),
    ...run(64, [88, 86, 83, 86, 83, 81, 83, 81, 79, 81, 79, 76, 79, 76, 74, 71], 1), n(solo, 76, 80, 14),
    ...run(96, [83, 88, 83, 88, 86, 91, 86, 91], 2), n(solo, 90, 112, 2), n(solo, 91, 113, 15),
  ];

  // the lick was written high; an octave down it sounds like a guitar
  for (const note of lick) note[4] -= 12;

  // one value per tick, straight lines between the points [16th, value]
  const curve = (bar, control, points, step) => {
    (bar.auto ??= {})[`s:${solo.id}:${control}`] = Array.from({ length: bar.steps * TICKS_PER_STEP }, (_, t) => {
      const at = t / TICKS_PER_STEP;
      const i = points.findLastIndex(([x]) => x <= at);
      const [a, from] = points[i], [b, to] = points[i + 1] ?? points[i];
      const v = b === a ? from : from + (to - from) * (at - a) / (b - a);
      return Math.round(v / step) * step;
    });
  };
  // wah pedal: one slow opening every two measures, so it sings and does not gurgle
  const wah = (measures) => [...Array.from({ length: measures / 2 }, (_, i) => [[i * 32, 0.4], [i * 32 + 20, 0.72]]).flat(), [measures * 16, 0.4]];

  const add = (name, measures, events, lane, at) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = measures * STEP_COUNT;
    for (const [synth, start, length, level, pitch] of events) {
      bar.synths[synth.id].push({ pitch: pitch ?? synth.params.rootNote, start, length: fitLength(`${name}, ${synth.label}`, start, length, bar.steps * TICKS_PER_STEP), level });
    }
    model.bars.push(bar);
    for (const slot of at) model.song.clips.push({ id: model.nextId++, bar: bar.id, lane, start: slot * STEP_COUNT, length: bar.steps, offset: 0 });
    return bar;
  };

  // the organ plays the same notes as the two guitars
  const withOrgan = (events) => [...events, ...events.filter(([s]) => s === mute || s === open)
    .map(([s, ...rest]) => [s === mute ? organMute : organOpen, ...rest])];
  const chugs = (measures) => each(measures, (at, m) => chug(at, m < 2 ? 40 : m === 2 ? 36 : 38, [0, 2, 4, 6, 8, 10, 12, 14]));

  // drums, lane 1
  add('Count in', 2, [...hit(hat, [0, 4, 8, 12, 16, 20]), ...hit(kick, [16, 24]), ...hit(snare, [24, 26, 28, 29, 30, 31])], 0, [0]);
  add('Beat', 8, beat(8, true), 0, [2]);
  add('Chorus beat', 8, beat(8, true), 0, [10, 26, 34]);
  add('Short beat', 4, beat(4, true), 0, [18]);
  add('Half time', 4, each(4, (at, m) => [...hit(kick, [at, at + 10]), ...hit(snare, [at + 8]), ...hit(tomL, m > 1 ? [at + 12, at + 14] : [])]), 0, [22]);
  add('Last push', 2, beat(2, true), 0, [42]);
  add('Crash', 1, hit(crash, [0]), 2, [2, 10, 18, 26, 34, 42]);
  // guitars, organ and bass, lane 2
  add('Verse riff', 8, withOrgan(riff(VERSE)), 1, [2]);
  add('Chorus', 8, withOrgan(chorus), 1, [10, 34]);
  add('Short riff', 4, withOrgan(riff(VERSE.slice(2))), 1, [18]);
  add('Break', 4, withOrgan(chugs(4)), 1, [22]);
  add('Solo backing', 8, withOrgan(riff(VERSE)), 1, [26]);
  add('Last push riff', 2, withOrgan([...chord(48, 0, 16), ...chord(50, 16, 16), n(bass, 36, 0, 16), n(bass, 38, 16, 16)]), 1, [42]);
  // the last chord at 92.6 s, let go at 95.8 s, silent before 100 s
  add('End', 2, withOrgan([...chord(40, 0, 24), n(bass, 28, 0, 24), ...hit(crash, [0]), ...hit(kick, [0])]), 1, [44]);
  // lead, lane 4
  const hookBar = add('Hook', 8, hook, 3, [10, 34]);
  const soloBar = add('Solo', 8, lick, 3, [26]);
  curve(hookBar, 'cutoff1', wah(8), 0.01);
  curve(soloBar, 'cutoff1', wah(8), 0.01);
  // string bends on the long notes, percent of the bend range: up, hold, back before the next note
  curve(soloBar, 'bend', [[0, 0], [48, 0], [52, 100], [62, 100], [64, 0], [80, 0], [84, 100], [92, 100], [94, 0], [113, 0], [118, 100], [128, 100]], 1);
}

// level after the effects per sound, set by measuring
const LEVEL = { mute: 0.42, open: 0.38, solo: 0.5, bass: 1.3, swirl: 0.4, kick: 2.2, snare: 0.9, hihat: 1, crash: 0.7, tomhigh: 0.7, tommid: 0.93, tomlow: 0.87, organMute: 0.22, organOpen: 0.18 };
