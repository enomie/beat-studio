// Two Voices, 72 BPM, 4 measures in A minor: he calls, she answers, a duet and a long last note.
// A test song for the sung voices, made only of synth controls: saws into the vowel filter, breath noise, late vibrato; legato keeps one voice through a phrase.
// The singers have their own lanes; vowel and loudness are automation curves.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { fitLength } from '../check.js';

const MEASURES = 4;

export function buildOpera(model, { add: create, newBar }) {
  const make = (preset, label, params, extra) => create(preset, label, params, { root: 9, scale: 'minor', ...extra });
  model.bpm = 72;

  const voice = {
    filter1Type: 'vowel', cutoff1: 0.45,
    // a saw is much brighter than vocal cords: this takes the buzz off the top
    filter2Type: 'lowpass', cutoff2: 0.6, reso2: 0, reso1: 0, noiseLevel: 0.012,
    env1Attack: 0.07, env1Decay: 0.3, env1Sustain: 0.9, env1Release: 0.22, voiceMode: 'legato', glide: 0.08,
    lfo1Rate: 5.4, lfo1Fade: 0.7, mod1Source: 'lfo1', mod1Target: 'pitch', mod1Amount: 0.11,
    mod2Source: 'lfo1', mod2Target: 'volume', mod2Amount: 0.06, fx1: 'reverb', reverbSize: 0.75, reverbMix: 0.28,
  };
  // the man: a bigger throat
  const him = make('voice', 'Man', { ...voice, osc1Wave: 'saw', cutoff1: 0.4, pan: -0.25, outLevel: LEVEL.man });
  // the woman: a smaller throat, a faster vibrato
  const her = make('voice', 'Woman', { ...voice, osc1Wave: 'saw', cutoff2: 0.64, lfo1Rate: 5.8, mod1Amount: 0.12, pan: 0.25, outLevel: LEVEL.woman });

  // positions and lengths in 16ths
  const n = (synth, pitch, at, len, level = 1) => [synth, at * TICKS_PER_STEP, len * TICKS_PER_STEP, level, pitch];
  // [at, pitch, length]; a note that starts where the last one ends is slurred by the legato voice
  const sing = (synth, list) => list.map(([at, p, len]) => n(synth, p, at, len));

  const man = sing(him, [
    [0, 52, 4], [4, 57, 6], [10, 59, 2], [12, 60, 4],
    [32, 62, 6], [38, 57, 6], [44, 59, 4], [48, 57, 15],
  ]);
  const woman = sing(her, [
    [16, 69, 6], [22, 72, 4], [26, 71, 2], [28, 68, 4],
    [32, 69, 6], [38, 72, 6], [44, 71, 4], [48, 69, 15],
  ]);

  // one value per tick, straight lines between the points [16th, value]
  const curve = (bar, synth, control, points) => {
    (bar.auto ??= {})[`s:${synth.id}:${control}`] = Array.from({ length: bar.steps * TICKS_PER_STEP }, (_, t) => {
      const at = t / TICKS_PER_STEP;
      const i = points.findLastIndex(([x]) => x <= at);
      const [a, from] = points[i], [b, to] = points[i + 1] ?? points[i];
      return Math.round((b === a ? from : from + (to - from) * (at - a) / (b - a)) * 100) / 100;
    });
  };
  const add = (name, events, lane) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = MEASURES * STEP_COUNT;
    for (const [synth, start, length, level, pitch] of events) {
      bar.synths[synth.id].push({ pitch, start, length: fitLength(`${name}, ${synth.label}`, start, length, bar.steps * TICKS_PER_STEP), level });
    }
    model.bars.push(bar);
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane, start: 0, length: bar.steps, offset: 0 });
    return bar;
  };

  const manBar = add('Man', man, 0);
  const womanBar = add('Woman', woman, 1);

  // vowels: A = 0, E = 0.25, I = 0.5, O = 0.75, U = 1
  curve(manBar, him, 'vowel1', [[0, 0], [9, 0], [12, 0.75], [16, 0.75], [32, 0], [44, 0.25], [48, 0], [56, 0], [63, 1], [64, 1]]);
  curve(womanBar, her, 'vowel1', [[0, 0], [22, 0], [28, 0.25], [32, 0], [38, 0.75], [44, 0.25], [48, 0], [56, 0], [63, 1], [64, 1]]);
  // swelling and fading
  curve(manBar, him, 'volume', [[0, 0.7], [8, 1.1], [16, 0.8], [32, 0.7], [40, 1.1], [48, 0.7], [56, 1.2], [64, 0.5]]);
  curve(womanBar, her, 'volume', [[0, 0.8], [16, 0.7], [23, 1.1], [32, 0.7], [41, 1.1], [48, 0.7], [56, 1.2], [64, 0.5]]);
}

// level after the effects per sound, set by measuring
const LEVEL = { man: 1.2, woman: 1.4 };
