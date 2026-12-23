// Guitar test, 84 BPM: four measures around E7#9 in a late-60s fuzz blues style, to hear and tune
// the electric guitar. Own music, every sound is only synth controls. Drums, bass and the two guitars
// sit on their own lanes, so each can be muted.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { fitLength } from '../check.js';

const SOFT = 2 / 3;
const MEASURES = 4;

export function buildGuitarTest(model, { add: create, newBar }) {
  const make = (preset, label, params, extra) => create(preset, label, params, { root: 4, scale: 'minor-pent', ...extra });
  model.bpm = 84;

  const string = { osc1Level: 0, stringLevel: 1, filter1Type: 'off', env1Attack: 0.002, env1Sustain: 1 };
  // lead: wah (the note's bandpass, in front of the effects) into fuzz, amp and cabinet, a swirling phaser, slapback and a little room
  const lead = make('guitar', 'Fuzz lead', {
    ...string, filter1Type: 'bandpass', cutoff1: 0.55, reso1: 0.45, stringDecay: 9, stringBright: 0.7, stringPos: 0.13, stringHard: 0.7, env1Release: 0.15,
    voiceMode: 'mono', glide: 0.05, bendRange: 2,
    knockLevel: 0.08, knockTone: 900, knockLength: 0.012,
    lfo1Rate: 5.4, lfo1Fade: 0.45, mod1Source: 'lfo1', mod1Target: 'pitch', mod1Amount: 0.09,
    fx1: 'drive', driveType: 'fuzz', driveAmount: 0.85, driveTone: 0.65,
    fx2: 'amp', ampGain: 0.75, ampBass: 2, ampMid: 3,
    fx3: 'cabinet', fx4: 'phaser', phaserMix: 0.45, phaserRate: 1.4, phaserFeedback: 0.35,
    fx5: 'delay', delayMix: 0.16, delayTime: '1/16', delayFeedback: 0.2,
    fx6: 'reverb', reverbMix: 0.16, reverbSize: 0.5,
    fbAmount: 0.45, fbHarmonic: 2, fbSwell: 1.1, outLevel: LEVEL.lead,
  });
  // rhythm: the same guitar with less gain, so the chord stays readable
  const rhythm = make('guitar', 'Rhythm guitar', {
    ...string, stringDecay: 4, stringBright: 0.65, stringPos: 0.16, env1Release: 0.07,
    fx1: 'amp', ampGain: 0.4, ampMid: 1, fx2: 'cabinet', fx3: 'phaser', phaserMix: 0.35, phaserRate: 0.8,
    fx4: 'reverb', reverbMix: 0.12, reverbSize: 0.45, outLevel: LEVEL.rhythm,
  });
  const bass = make('bass', 'Bass', { osc3Level: 0.55, cutoff1: 0.36, reso1: 0.15, fx1: 'drive', driveAmount: 0.15, env1Decay: 0.3, env1Sustain: 0.65, env1Release: 0.06, outLevel: LEVEL.bass });
  const drum = (id, label, role, params = {}) => make(`drum-${id}`, label, { ...params, outLevel: LEVEL[id] }, { role });
  const kick = drum('kick', 'Kick', 'kick');
  const snare = drum('snare', 'Snare', 'snare', { fx1: 'reverb', reverbMix: 0.18, reverbSize: 0.5 });
  const hat = drum('hihat', 'Hat', 'hat', { human: 8 });
  const crash = drum('crash', 'Crash', 'crash');

  // positions and lengths in 16ths, counted from the start of the song part
  const n = (synth, pitch, at, len, level = 1) => [synth, at * TICKS_PER_STEP, len * TICKS_PER_STEP, level, pitch];
  const hit = (synth, at, level = 1) => [synth, at * TICKS_PER_STEP, 1, level];
  const each = (fn) => Array.from({ length: MEASURES }, (_, m) => fn(m * STEP_COUNT, m)).flat();

  const drums = [
    hit(crash, 0),
    ...each((at, m) => {
      const fill = m === MEASURES - 1;
      return [
        ...[0, 7, 10].map((s) => hit(kick, at + s)),
        hit(snare, at + 4), hit(snare, at + 12),
        ...(fill ? [hit(snare, at + 13, SOFT), hit(snare, at + 14), hit(snare, at + 15)] : [hit(snare, at + 15, 0.35)]),
        ...[0, 2, 4, 6, 8, 10, 12, 14].map((s) => hit(hat, at + s, s % 4 ? SOFT : 1)),
      ];
    }),
  ];

  // E7#9: low E thumbed, then G#, D and the sharp ninth G
  const chord = (at, len, level = 1) => [56, 62, 67].map((p) => n(rhythm, p, at, len, level));
  const rhythmPart = each((at, m) => [
    n(rhythm, 40, at, 3), ...chord(at + 4, 2), ...chord(at + 7, 1, SOFT), ...chord(at + 10, 3),
    ...(m === MEASURES - 1 ? chord(at + 14, 2) : [n(rhythm, 43, at + 14, 1, SOFT), n(rhythm, 45, at + 15, 1, SOFT)]),
  ]);

  const bassPart = each((at) => [
    n(bass, 28, at, 3), n(bass, 28, at + 7, 2, SOFT), n(bass, 40, at + 10, 2), n(bass, 31, at + 12, 2), n(bass, 33, at + 14, 2),
  ]);

  // lead: low riff, the answer with a bend, a run down, and one long note that howls
  const leadPart = [
    n(lead, 52, 0, 3), n(lead, 55, 3, 1, SOFT), n(lead, 57, 4, 2), n(lead, 58, 6, 1, SOFT), n(lead, 57, 7, 1, SOFT),
    n(lead, 55, 8, 2), n(lead, 52, 10, 2), n(lead, 50, 12, 2, SOFT), n(lead, 52, 14, 2),
    n(lead, 62, 18, 2), n(lead, 64, 20, 2), n(lead, 69, 22, 8), n(lead, 67, 30, 2, SOFT),
    n(lead, 76, 32, 2), n(lead, 74, 34, 1), n(lead, 71, 35, 1, SOFT), n(lead, 69, 36, 2), n(lead, 67, 38, 1), n(lead, 64, 39, 1, SOFT),
    n(lead, 67, 40, 2), n(lead, 64, 42, 1), n(lead, 62, 43, 1, SOFT), n(lead, 64, 44, 4),
    n(lead, 62, 48, 2), n(lead, 64, 50, 14),
  ];

  const add = (name, events, lane) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = MEASURES * STEP_COUNT;
    for (const [synth, start, length, level, pitch] of events) {
      bar.synths[synth.id].push({ pitch: pitch ?? synth.params.rootNote, start, length: fitLength(`${name}, ${synth.label}`, start, length, bar.steps * TICKS_PER_STEP), level });
    }
    model.bars.push(bar);
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane, start: 0, length: bar.steps, offset: 0 });
    return bar;
  };

  add('Drums', drums, 0);
  add('Bass', bassPart, 1);
  add('Rhythm', rhythmPart, 2);
  const leadBar = add('Lead', leadPart, 3);

  // wah pedal: slow, one opening per phrase instead of rocking with the beat [16th, cutoff]
  const WAH = [[0, 0.4], [8, 0.7], [16, 0.45], [22, 0.35], [27, 0.75], [32, 0.7], [40, 0.45], [48, 0.4], [50, 0.35], [57, 0.75], [64, 0.45]];
  // one value per tick, straight lines between the points
  const curve = (points) => Array.from({ length: leadBar.steps * TICKS_PER_STEP }, (_, t) => {
    const s = t / TICKS_PER_STEP;
    const i = points.findLastIndex(([at]) => at <= s);
    const [a, from] = points[i], [b, to] = points[i + 1] ?? points[i];
    return b === a ? from : from + (to - from) * (s - a) / (b - a);
  });
  leadBar.auto ??= {};
  leadBar.auto[`s:${lead.id}:cutoff1`] = curve(WAH).map((v) => Math.round(v * 100) / 100);

  // string bends: [16th, percent of the bend range]; straight lines in between
  const BENDS = [[0, 0], [22, 0], [25, 100], [28, 100], [30, 0], [50, 0], [54, 100], [64, 100]];
  leadBar.auto[`s:${lead.id}:bend`] = curve(BENDS).map(Math.round);
}

// level after the effects per sound, set by measuring
const LEVEL = { lead: 0.5, rhythm: 0.42, bass: 1.3, kick: 2.2, snare: 0.9, hihat: 1, crash: 0.6 };
