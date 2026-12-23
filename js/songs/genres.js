// Five Floors, 140 BPM, 16 measures in A minor: acid, trance, goa, dubstep, drum & bass and a last hit.
// One named bar (or two) per genre, all sounds are the genre presets. Own music.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { fitLength } from '../check.js';

const SOFT = 2 / 3;

export function buildGenres(model, { add: create, newBar }) {
  model.bpm = 140;
  const make = (preset, label, params = {}) => create(preset, label, params, { root: 9, scale: 'minor' });
  const drum = (preset, label, role) => create(preset, label, {}, { role });

  const acid = make('acid-classic', '303', {});
  const scream = make('acid-scream', '303 Scream', {});
  const saw = make('trance-supersaw', 'Supersaw');
  const pluck = make('trance-pluck', 'Pluck');
  const roll = make('trance-bass', 'Rolling bass');
  const psy = make('goa-fatbass', 'Psy bass');
  const squelch = make('goa-squelch', 'Squelch');
  const zap = make('goa-zap', 'Zap');
  // higher than the presets: the line sits an octave up and the sine below is turned down
  const wobble = make('dubstep-wobble', 'Wobble', { osc3Level: 0.25 });
  const talk = make('dubstep-talk', 'Talking bass', { osc3Level: 0.2 });
  const stab = make('dubstep-stab', 'Dub chord');
  const drop = make('dubstep-sub', 'Sub drop');
  const reese = make('dnb-reese', 'Reese');
  const neuro = make('dnb-neuro', 'Neuro');
  const pad = make('dnb-pad', 'Liquid pad');
  const riser = make('trance-riser', 'Riser');

  const kick = drum('drum-trance-kick', 'Kick', 'kick');
  const clap = drum('drum-trance-clap', 'Clap', 'clap');
  const open = drum('drum-trance-hat', 'Open hat', 'open');
  const psyKick = drum('drum-goa-kick', 'Psy kick', 'kick');
  const hat = drum('drum-goa-hat', 'Hat', 'hat');
  const dubKick = drum('drum-dubstep-kick', 'Dub kick', 'kick');
  const dubSnare = drum('drum-dubstep-snare', 'Dub snare', 'snare');
  const dnbKick = drum('drum-dnb-kick', 'DnB kick', 'kick');
  const dnbSnare = drum('drum-dnb-snare', 'DnB snare', 'snare');
  const dnbHat = drum('drum-dnb-hat', 'DnB hat', 'hat');
  const crash = make('drum-crash', 'Crash');

  // events are [sound, start, length, level, pitch] in ticks; positions below are 16ths from the start of the bar
  const n = (synth, pitch, at, len, level = 1) => [synth, at * TICKS_PER_STEP, len * TICKS_PER_STEP, level, pitch];
  const hits = (synth, steps, level = 1) => steps.map((at) => [synth, at * TICKS_PER_STEP, 1, level]);
  const each = (measures, fn) => Array.from({ length: measures }, (_, m) => fn(m * STEP_COUNT, m)).flat();
  const at = (from, steps) => steps.map((s) => from + s);
  const ALL = Array.from({ length: STEP_COUNT }, (_, i) => i);

  let measure = 0;
  const part = (name, measures, events, curves = []) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = measures * STEP_COUNT;
    for (const [synth, start, length, level, pitch] of events) {
      bar.synths[synth.id].push({ pitch: pitch ?? synth.params.rootNote, start, length: fitLength(`${name}, ${synth.label}`, start, length, bar.steps * TICKS_PER_STEP), level });
    }
    // one value per tick, straight lines between the points [16th, value]
    for (const [synth, control, points] of curves) {
      (bar.auto ??= {})[`s:${synth.id}:${control}`] = Array.from({ length: bar.steps * TICKS_PER_STEP }, (_, t) => {
        const x = t / TICKS_PER_STEP;
        const i = points.findLastIndex(([p]) => p <= x);
        const [a, from] = points[i], [b, to] = points[i + 1] ?? points[i];
        return Math.round((b === a ? from : from + ((to - from) * (x - a)) / (b - a)) * 100) / 100;
      });
    }
    model.bars.push(bar);
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane: 0, start: measure * STEP_COUNT, length: bar.steps, offset: 0 });
    measure += measures;
  };

  // ---- acid: the 303 opens up over three measures ----
  const LINE = [[0, 45, 1], [2, 45, 1], [3, 57, 1.5], [4, 55, 1], [6, 52, 2], [8, 45, 1], [10, 45, 1], [11, 58, 1.5], [12, 57, 2], [14, 52, 1.5], [15, 48, 1]];
  const line = (synth, from) => LINE.map(([s, p, len]) => n(synth, p, from + s, len, s % 4 === 3 ? 1 : 0.8));
  const acidDrums = (from) => [...hits(kick, at(from, [0, 4, 8, 12])), ...hits(hat, at(from, [2, 6, 10, 14]))];
  part('Acid', 2, each(2, (s, m) => [...line(acid, s), ...acidDrums(s), ...(m ? hits(clap, at(s, [4, 12])) : [])]),
    [[acid, 'cutoff1', [[0, 0.12], [32, 0.4]]]]);
  part('Acid peak', 1, [...line(scream, 0), ...acidDrums(0), ...hits(clap, [4, 12, 14, 15], SOFT), n(riser, 60, 0, 16)],
    [[scream, 'cutoff1', [[0, 0.3], [16, 0.7]]]]);

  // ---- trance: Am, F, G ----
  const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 59, 62]];
  const ROOTS = [33, 29, 31];
  const trance = (s, c) => [
    ...hits(kick, at(s, [0, 4, 8, 12])), ...hits(clap, at(s, [4, 12])), ...hits(open, at(s, [2, 6, 10, 14])),
    ...ALL.filter((i) => i % 4).map((i) => n(roll, ROOTS[c], s + i, 0.75 + 0.25, i % 4 === 2 ? 1 : 0.7)),
    ...[0, 6, 12].flatMap((i, k) => CHORDS[c].map((p) => n(saw, p, s + i, k === 2 ? 4 : 5, 0.85))),
    ...[0, 3, 6, 9, 12, 14].map((i, k) => n(pluck, CHORDS[c][k % 3] + 12, s + i, 1, 0.8)),
  ];
  part('Trance', 2, [...hits(crash, [0]), ...each(2, (s, m) => trance(s, m))]);
  part('Trance lift', 1, [...trance(0, 2), ...hits(clap, [13, 14, 15], SOFT)]);

  // ---- goa: kick, then three bass notes, in every beat ----
  const goa = (s, m) => [
    ...hits(psyKick, at(s, [0, 4, 8, 12])), ...hits(hat, at(s, [2, 6, 10, 14])), ...hits(hat, at(s, [3, 7, 11, 15]), 0.35),
    ...ALL.filter((i) => i % 4).map((i) => n(psy, 33, s + i, 1, i % 4 === 1 ? 0.8 : 1)),
    ...[0, 3, 6, 8, 11, 14].map((i, k) => n(squelch, [57, 58, 64, 57, 61, 58][k], s + i, k % 2 ? 2 : 1, 0.85)),
    ...(m % 2 ? [n(zap, 69, s + 15, 1, 0.7)] : []),
  ];
  part('Goa', 2, [...hits(crash, [0]), ...each(2, goa)], [[squelch, 'cutoff1', [[0, 0.2], [32, 0.55]]]]);
  part('Goa twist', 1, [...goa(0, 1), n(zap, 72, 7, 1, 0.7)], [[squelch, 'cutoff1', [[0, 0.55], [12, 0.7], [16, 0.25]]]]);

  // ---- dubstep: half time, the snare on the third beat ----
  const dubDrums = (s) => [...hits(dubKick, at(s, [0])), ...hits(dubKick, at(s, [11]), SOFT), ...hits(dubSnare, at(s, [8])), ...hits(hat, at(s, [0, 2, 4, 6, 8, 10, 12, 14]), SOFT)];
  // chords off the beat, the echo answers; the bass talks in short calls between them
  const skank = (s, pitches) => [4, 12].flatMap((i) => pitches.map((p) => n(stab, p, s + i, 2, 0.8)));
  part('Dubstep', 2, [
    ...hits(crash, [0]), ...each(2, (s) => dubDrums(s)), ...skank(0, [57, 60, 64]), ...skank(16, [53, 57, 60]),
    n(wobble, 45, 0, 3), n(wobble, 45, 3, 3), n(wobble, 52, 6, 2), n(talk, 48, 10, 2), n(talk, 45, 14, 2),
    n(wobble, 41, 16, 3), n(wobble, 41, 19, 3), n(wobble, 48, 22, 2), n(talk, 43, 26, 2), n(talk, 50, 28, 2), n(talk, 52, 30, 2),
  ]);
  part('Dubstep fill', 1, [
    ...dubDrums(0), ...skank(0, [55, 59, 62]),
    n(talk, 45, 0, 2), n(talk, 48, 2, 2), n(talk, 52, 4, 2), n(wobble, 43, 6, 4), n(talk, 55, 10, 2), n(talk, 52, 12, 2), n(talk, 50, 14, 2),
    ...hits(dubSnare, [13, 14, 15], SOFT),
  ]);

  // ---- drum & bass: the two step ----
  const dnbDrums = (s) => [
    ...hits(dnbKick, at(s, [0, 10])), ...hits(dnbSnare, at(s, [4, 12])), ...hits(dnbSnare, at(s, [7, 9]), 0.33),
    ...hits(dnbHat, at(s, [0, 2, 4, 6, 8, 10, 12, 14])), ...hits(dnbHat, at(s, [3, 11, 15]), SOFT),
  ];
  const chord = (pitches, s, len) => pitches.map((p) => n(pad, p, s, len, 0.8));
  part('DnB', 2, [
    ...hits(crash, [0]), ...each(2, (s) => dnbDrums(s)),
    n(reese, 33, 0, 10), n(reese, 36, 10, 6), n(reese, 29, 16, 10), n(reese, 31, 26, 6),
    ...chord([57, 60, 64, 71], 0, 16), ...chord([53, 57, 60, 64], 16, 16),
  ], [[reese, 'cutoff1', [[0, 0.3], [32, 0.5]]]]);
  part('DnB neuro', 1, [
    ...dnbDrums(0), n(neuro, 33, 0, 6), n(neuro, 33, 6, 2), n(neuro, 36, 8, 4), n(neuro, 31, 12, 4),
    ...chord([55, 59, 62, 69], 0, 16), ...hits(dnbSnare, [13, 14, 15], SOFT), n(riser, 60, 0, 16),
  ]);

  // ---- the last hit: everybody once ----
  part('Finale', 1, [
    ...hits(kick, [0]), ...hits(dubSnare, [0]), ...hits(crash, [0]), n(drop, 33, 0, 12),
    ...[57, 60, 64, 69].map((p) => n(saw, p, 0, 8)), ...chord([57, 60, 64], 0, 14), n(scream, 45, 0, 2), n(scream, 57, 2, 2), n(zap, 69, 8, 1),
  ]);
}
