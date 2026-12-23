// Piano study (own music, from v2): D flat major, 72 BPM, 24 measures, one concert grand on three
// sounds for the hands. Singing line over pedalled arpeggios, repeated notes, a trill, runs over
// five octaves, fortissimo chords, a long last chord.

import { STEP_COUNT, TICKS_PER_MEASURE } from '../constants.js';

// level after the effects, set by measuring
const LEVEL = 1.6;

export function buildNocturne(model, { add: make, newBar }) {
  model.bpm = 72;
  const hand = (label, pan) => make('grand', label, { pan, volume: 0.22, outLevel: LEVEL, reverbMix: 0.15 }, { root: 1, scale: 'major' });
  const right = hand('Right hand', 0.14);
  const middle = hand('Middle voice', 0);
  const left = hand('Left hand', -0.16);
  const M = TICKS_PER_MEASURE;
  // all events: [pitch, start, length, level]; m = measure within the four of a bar, t = tick in it
  const at = (m, t) => m * M + t;
  // held by the pedal until the measure ends
  const ped = (m, t, pitches, level) => pitches.map((p, i) => [p, at(m, t) + i * 4, M - t - i * 4, level]);
  // the bass rings a little into the next measure, so no hole opens at the bar line
  const bass = (m, t, pitches, level) => ped(m, t, pitches, level).map(([p, s, len, l]) => [p, s, len + 2, l]);
  // an arpeggio that swells to its middle note, and a singing line a breath behind the bass
  const swell = (notes) => notes.map(([p, s, len, l], i) => [p, s, len, l * [0.9, 1.15, 0.95][i % 3]]);
  const late = (notes) => notes.map(([p, s, len, l]) => [p, s + 0.5, len - 0.5, l]);
  const chord = (m, t, len, pitches, level, roll = 0) => pitches.map((p, i) => [p, at(m, t) + i * roll, len - i * roll, level]);
  const line = (m, list) => list.map(([t, p, len, level]) => [p, at(m, t), len, level]);
  // even notes, level going from a to b
  const run = (start, step, pitches, a, b, len = step) => pitches.map((p, i) => [p, start + i * step, len, a + ((b - a) * i) / Math.max(1, pitches.length - 1)]);
  const add = (name, slot, hands) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = 4 * STEP_COUNT;
    [right, middle, left].forEach((synth, h) => {
      const notes = (hands[h] ?? []).map(([pitch, start, length, level]) => ({ pitch, start, length, level: Math.round(level * 100) / 100 }));
      // a key struck again ends the note it was holding
      notes.sort((a, b) => a.start - b.start);
      notes.forEach((n, i) => {
        const next = notes.slice(i + 1).find((x) => x.pitch === n.pitch && x.start > n.start);
        n.length = Math.min(n.length, (next?.start ?? 4 * M) - n.start, 4 * M - n.start);
      });
      bar.synths[synth.id] = notes;
    });
    model.bars.push(bar);
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane: 0, start: slot * STEP_COUNT, length: bar.steps, offset: 0 });
  };

  // 1-4: Dbmaj9 | Bbm9 | Gbmaj7#11 | Ab13sus, Ab7b9
  add('Nocturne', 0, [
    [
      ...late(line(0, [[8, 65, 16, 0.42], [24, 68, 8, 0.45], [32, 72, 16, 0.55]])),
      ...late(line(1, [[0, 73, 12, 0.6], [12, 72, 4, 0.45], [16, 68, 16, 0.5], [32, 65, 16, 0.4]])),
      ...late(line(2, [[8, 70, 8, 0.45], [16, 72, 8, 0.52], [24, 77, 18, 0.62], [42, 75, 6, 0.45]])),
      ...late(line(3, [[0, 73, 16, 0.55], [16, 70, 8, 0.45], [24, 69, 12, 0.5], [36, 68, 12, 0.35]])),
    ],
    [...swell(ped(0, 12, [53, 56, 60], 0.2)), ...swell(ped(1, 12, [53, 56, 60], 0.2)), ...swell(ped(2, 12, [53, 58, 60], 0.22)),
      // the pedal changes before the Ab7b9, so the B flat does not ring against its A
      ...swell(ped(3, 12, [54, 58, 61], 0.22)).map(([p, s, len, l]) => [p, s, at(3, 28) - s, l]), ...swell(ped(3, 28, [54, 57, 60], 0.2))],
    [...bass(0, 0, [37, 44], 0.4), ...bass(1, 0, [34, 41], 0.4), ...bass(2, 0, [30, 37], 0.42), ...bass(3, 0, [32, 39], 0.42), [32, at(3, 24), 24, 0.35]],
  ]);
  // 5-8: Fm7 | Bbm7 Eb9 | Ebm9 | Ab7b9 with a trill
  const trill = run(at(3, 12), 2, Array.from({ length: 15 }, (_, i) => (i % 2 ? 69 : 68)), 0.3, 0.62);
  add('Song', 4, [
    [
      ...line(0, [[0, 68, 12, 0.55], [12, 72, 6, 0.55], [18, 75, 6, 0.6], [24, 80, 18, 0.7], [42, 79, 6, 0.5]]),
      ...line(1, [[0, 77, 16, 0.65], [16, 73, 8, 0.5], [24, 72, 8, 0.55], [32, 67, 16, 0.45]]),
      ...line(2, [[0, 70, 8, 0.5], [8, 73, 8, 0.55], [16, 77, 8, 0.62], [24, 82, 16, 0.55], [40, 80, 8, 0.45]]),
      ...line(3, [[0, 73, 12, 0.6]]), ...trill, ...line(3, [[42, 66, 3, 0.45], [45, 68, 3, 0.5]]),
    ],
    [
      ...[0, 1, 2, 3].flatMap((m) => {
        const c = [[56, 60, 63], [56, 58, 61], [54, 58, 61], [54, 57, 60]][m];
        return [8, 20, 32].flatMap((t, i) => chord(m, t, 10, i === 1 && m === 1 ? [55, 58, 61] : c, 0.2 + i * 0.03, 1));
      }),
    ],
    [...bass(0, 0, [29, 41, 48], 0.45), ...bass(1, 0, [34, 46], 0.45), [39, at(1, 24), 24, 0.45], ...bass(2, 0, [27, 39, 46], 0.48), ...bass(3, 0, [32, 44], 0.5)],
  ]);
  // 9-12: Bbm | Gbmaj7 | Ebm7b5 | C7, dry and growing
  const BEAT = [[58, 61, 65], [58, 61, 65], [57, 61, 66], [58, 64, 67]];
  add('Staccato', 8, [
    [
      // repeated notes, three to the eighth
      ...[[70, 0], [73, 1], [75, 2], [76, 3]].flatMap(([p, m]) => [0, 12, 24, 36].flatMap((t, i) => run(at(m, t), 2, [p, p, p], 0.35 + m * 0.14, 0.45 + m * 0.14, 1.5).concat(line(m, [[t + 8, p + [3, 5, 7, 3][i], 3, 0.45 + m * 0.15]])))),
    ],
    BEAT.flatMap((c, m) => [6, 18, 30, 42].flatMap((t) => chord(m, t, 3, c, 0.25 + m * 0.14))),
    [[34, 41], [30, 42], [27, 39], [24, 36]].flatMap((o, m) => [0, 24].flatMap((t) => [...chord(m, t, 4, [o[0] + (m === 3 ? 0 : 0), o[0] + 12], 0.4 + m * 0.16), ...chord(m, t + 12, 3, [o[1]], 0.3 + m * 0.14)])),
  ]);
  // 13-16: runs. Fm | Dbmaj7 | Gbmaj7 | Ab7
  const scale = (lo, hi, pcs) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((p) => pcs.includes(p % 12));
  const FM = [5, 8, 0, 3], DB = [1, 5, 8, 0], GB = [6, 10, 1, 5], AB = [8, 10, 0, 1, 3, 5, 6];
  add('Runs', 12, [
    [
      ...run(at(0, 0), 3, scale(53, 84, FM).concat(scale(53, 83, FM).reverse()).slice(0, 16), 0.4, 0.75),
      ...run(at(1, 0), 3, scale(56, 89, DB).concat(scale(56, 87, DB).reverse()).slice(0, 16), 0.45, 0.8),
      ...run(at(2, 0), 1.5, scale(54, 90, GB).concat(scale(54, 89, GB).reverse(), scale(54, 89, GB)).slice(0, 32), 0.3, 0.7),
      ...run(at(3, 0), 1.5, scale(44, 92, AB).reverse().slice(0, 30), 0.9, 0.35),
      [44, at(3, 45), 3, 0.5],
    ],
    [],
    [[29, 41], [25, 37], [30, 42], [32, 44]].flatMap((o, m) => [...bass(m, 0, o, 0.55 + m * 0.07), ...chord(m, 24, 20, [o[1] + 12, o[1] + 16 - (m === 0 ? 1 : 0)], 0.35)]),
  ]);
  // 17-20: Db/F | Gbmaj7 | Ebm9 Ab13 | Amaj7#11 Ab7b9, everything the instrument has
  const big = (m, t, len, hi, lo, level) => [chord(m, t, len, hi, level), lo.map((p) => [p, at(m, t), len, level])];
  const hits = [
    big(0, 0, 18, [65, 68, 73, 77], [29, 41], 1), big(0, 18, 6, [68, 72, 77, 80], [41, 53], 0.75), big(0, 24, 24, [68, 73, 77, 80], [25, 37], 0.95),
    big(1, 0, 18, [70, 73, 77, 82], [30, 42], 1), big(1, 18, 6, [66, 70, 73, 78], [42, 49], 0.7), big(1, 24, 24, [65, 68, 70, 77], [30, 37], 0.85),
    big(2, 0, 24, [66, 70, 73, 77], [27, 39], 0.92), big(2, 24, 24, [66, 72, 77, 80], [32, 44], 0.96),
    big(3, 0, 24, [68, 73, 75, 80], [33, 45], 1), big(3, 24, 24, [66, 69, 72, 80], [20, 32], 1),
  ];
  add('Grand', 16, [
    hits.flatMap((h) => h[0]),
    [...run(at(0, 24), 4, [49, 53, 56, 61, 56, 53], 0.6, 0.6, 6), ...run(at(1, 24), 4, [49, 53, 58, 61, 58, 53], 0.55, 0.55, 6), ...run(at(3, 24), 3, [48, 54, 57, 60, 54, 57, 60, 63], 0.7, 0.4, 5)],
    hits.flatMap((h) => h[1]),
  ]);
  // 21-24: home. Dbmaj9 | Gbm6 over Db | Dbmaj9, one rolled chord over six octaves
  add('Lanterns', 20, [
    [
      ...line(0, [[8, 72, 16, 0.3], [24, 77, 8, 0.25], [32, 84, 16, 0.2]]),
      ...line(1, [[8, 73, 16, 0.3], [24, 75, 8, 0.24], [32, 81, 16, 0.18]]),
      ...chord(2, 8, 2 * M - 8, [65, 68, 72, 75, 80], 0.3, 4),
      [85, at(2, 36), M, 0.12],
    ],
    [...ped(0, 6, [53, 56, 60], 0.18), ...ped(1, 6, [54, 57, 61], 0.16), ...chord(2, 0, 2 * M, [49, 53, 56, 60], 0.25, 2)],
    [...bass(0, 0, [37, 44], 0.35), ...bass(1, 0, [37, 45], 0.3), ...chord(2, 0, 2 * M, [25, 32, 37], 0.45, 3)],
  ]);
}
