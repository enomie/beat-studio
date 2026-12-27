// Explosion Test, 60 BPM: four bars in a row, each a bigger explosion (firecracker, grenade,
// car bomb, huge); size sets how long every layer rings, not only how loud it is. Layers: crack, body (crushed noise with an echo), fire (torn crackle), boom (a
// whoomp of resonant brown noise), the deep hit (a falling sine), rubble and shards, ground (the roll underneath), a suck-in before the last one.
// On further lanes: machine gun salvos near and far, lasers and howling fighters passing by.

import { STEP_COUNT, TICKS_PER_STEP } from '../constants.js';
import { slots } from '../synth2/params.js';
import { MG_SHOT } from '../audio/warpresets.js';
import { BATTLE_LEVEL, BLAST_LEVELS, blastEvents, blastSizing, createBlastSounds, hit, songMake } from '../audio/battle.js';

export function buildExplosions(model, { add: create, newBar }) {
  model.bpm = 60; // one measure = 4 seconds
  const noise = { osc1Level: 0, noiseLevel: 1 };
  const make = songMake(create, LEVEL);
  const sounds = createBlastSounds(make);
  // the levels per bar below belong to the explosions only: the sounds made after this line are
  // the other lanes of the battle
  const blasts = model.synths.slice();

  const mg = make('MG', MG_SHOT);
  // the sound at a distance from 0 (right here) to 1 (far off): duller, less bang, more echo and hall
  const gunAt = (d, pan) => ({
    cutoff1: 0.76 - 0.36 * d, env1Decay: 0.09 + 0.04 * d, knockLevel: 0.8 * (1 - d), delayMix: 0.2 * d,
    reverbMix: 0.06 + 0.4 * d, reverbSize: 0.35 + 0.5 * d, pan, outLevel: LEVEL.MG * (1 - 0.82 * d),
  });
  // lasers: a zap. High up, falling very fast and over almost at once. No FM, ring or folding (that
  // sounds sour): a filter that closes with the pitch, a flanger for the metal and a small click.
  // The second one is bigger and lower
  const blaster = (label, params) => make(label, {
    osc1Level: 0.6, osc1Wave: 'saw', osc1Octave: 1, osc2Level: 0.4, osc2Wave: 'pulse', osc2Width: 0.3, osc2Octave: 1, osc2Fine: 9, noiseLevel: 0.1, noiseColor: 'pink',
    filter1Type: 'lowpass', cutoff1: 0.62, reso1: 0.55, keytrack1: 0.5, knockLevel: 0.25, knockTone: 900, knockLength: 0.01,
    env2Attack: 0.001, ...params,
  });
  const laser = blaster('Laser', {
    env1Decay: 0.16, env2Decay: 0.1, ...slots(['env2', 'pitch', 0.78], ['env2', 'cutoff1', 0.3], ['random', 'pan', 0.7]),
    fx1: 'flanger', flangerMix: 0.6, flangerRate: 0.1, flangerFeedback: 0.8, fx2: 'reverb', reverbMix: 0.16, reverbSize: 0.55,
  });
  const cannon = blaster('Laser heavy', {
    osc3Level: 0.6, osc3Wave: 'sine', noiseLevel: 0.3, env1Decay: 0.4, env2Decay: 0.22,
    ...slots(['env2', 'pitch', 0.72], ['env2', 'cutoff1', 0.25], ['random', 'pan', 0.5]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.2, fx2: 'flanger', flangerMix: 0.5, flangerRate: 0.1, flangerFeedback: 0.75,
    fx3: 'reverb', reverbMix: 0.25, reverbSize: 0.7,
  });
  // fighters passing by: a howl that swells, sags in pitch as it goes past and crosses the stereo
  // field (envelope 3 moves pitch and pan). A square LFO chops the volume so it rattles, oscillator 3
  // growls two octaves below, let through by the second filter beside the bandpass
  const fighter = (label, side) => make(label, {
    osc1Level: 0.6, osc1Wave: 'saw', osc1Unison: 3, osc1Detune: 40, osc2Level: 0.5, osc2Wave: 'pulse', osc2Width: 0.2, osc2Semi: 6,
    noiseLevel: 0.5, noiseColor: 'pink', filter1Type: 'bandpass', cutoff1: 0.42, reso1: 0.5,
    osc3Level: 0.9, osc3Wave: 'saw', osc3Octave: -2, routing: 'parallel', filter2Type: 'lowpass', cutoff2: 0.34, reso2: 0.25,
    lfo2Shape: 'square', lfo2Rate: 22,
    env1Attack: 1.5, env1Decay: 2.2, env2Attack: 1.5, env2Decay: 1.6, env3Attack: 2.8, env3Sustain: 1, pan: -0.95 * side,
    lfo1Shape: 'triangle', lfo1Rate: 23, outLevel: LEVEL.Fighter,
    ...slots(['env2', 'cutoff1', 0.25], ['env3', 'pitch', -0.5], ['env3', 'pan', side], ['env3', 'pan', side], ['lfo1', 'pitch', 0.07], ['lfo2', 'volume', 1], ['env3', 'lfo2Rate', -0.36]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.08, fx2: 'flanger', flangerMix: 0.3, fx3: 'reverb', reverbMix: 0.06,
  });
  const fighterRight = fighter('Fighter >', 1), fighterLeft = fighter('Fighter <', -1);
  // their howl: a long high scream, without a vowel throat (it croaks like a frog). It is chopped
  // together with the fighter, less deeply: the rattle slows down as they pass. Two saws rub a semitone apart, a resonant filter and the flanger
  // make it screech; the pitch climbs as they come and falls a long way once they are past
  const howling = (label, side) => make(label, {
    osc1Level: 0.8, osc1Wave: 'saw', osc1Unison: 5, osc1Detune: 28, osc2Level: 0.55, osc2Wave: 'saw', osc2Semi: 1,
    noiseLevel: 0.15, noiseColor: 'pink', filter1Type: 'bandpass', cutoff1: 0.56, reso1: 0.55,
    env1Attack: 0.9, env1Decay: 3.2, env2Attack: 1.2, env2Decay: 2.6, env3Attack: 2.8, env3Sustain: 1, pan: -0.95 * side, lfo2Shape: 'square', lfo2Rate: 22,
    lfo1Shape: 'drift', lfo1Rate: 6, outLevel: LEVEL.Howl,
    ...slots(['env2', 'pitch', 0.45], ['env3', 'pitch', -0.65], ['env3', 'pan', side], ['env3', 'pan', side], ['env2', 'cutoff1', 0.18], ['lfo1', 'pitch', 0.1], ['lfo2', 'volume', 0.7], ['env3', 'lfo2Rate', -0.36]),
    fx1: 'drive', driveType: 'tube', driveAmount: 0.3, fx2: 'flanger', flangerMix: 0.55, flangerRate: 0.2, flangerFeedback: 0.75,
    fx3: 'reverb', reverbMix: 0.2, reverbSize: 0.7,
  });
  const howlRight = howling('Howl >', 1), howlLeft = howling('Howl <', -1);

  // a four-barrelled anti-aircraft gun about 500 m away on the right: the bang arrives without its
  // bite, as a dull thump, with the echo of the land and a lot of air around it
  const flakGun = make('Flak', {
    ...noise, noiseColor: 'pink', filter1Type: 'lowpass', cutoff1: 0.42, env1Attack: 0.004, env1Decay: 0.22,
    env2Attack: 0.001, env2Decay: 0.08, ...slots(['env2', 'cutoff1', 0.14], ['random', 'cutoff1', 0.05]),
    knockLevel: 0.8, knockTone: 85, knockLength: 0.09, pan: 0.75,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.3, driveTone: 0.4, fx2: 'delay', delayTime: '1/8T', delayMix: 0.16, delayFeedback: 0.25, delayTone: 0.15,
    fx3: 'reverb', reverbMix: 0.32, reverbSize: 0.75, reverbDamp: 0.7,
  });

  const { small, medium, big, huge } = blastEvents(sounds);
  const sized = blastSizing(sounds);
  let at = 0;
  // the drive squeezes soft and hard hits to almost the same level, so each bar sets the level
  // after the effects: that is what makes the four steps
  const add = (name, measures, size, events) => {
    const bar = newBar(model);
    bar.name = name;
    bar.steps = measures * STEP_COUNT;
    for (const [sound, start, pitch, level, len] of events) {
      for (const synth of [sound].flat()) bar.synths[synth.id].push({
        // notes sit on half ticks and last at least one, or loading a saved song drops them
        pitch, level, start: Math.round(start * TICKS_PER_STEP * 2) / 2, length: Math.max(1, Math.round(len * TICKS_PER_STEP * 2) / 2),
      });
    }
    const blastSize = model.bars.length;
    bar.auto = Object.fromEntries(blasts.flatMap((synth) => Object.entries(sized(synth, blastSize, size)).map(([key, value]) => [
      `s:${synth.id}:${key}`, Array(bar.steps * TICKS_PER_STEP).fill(value),
    ])));
    model.bars.push(bar);
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane: 0, start: at, length: bar.steps, offset: 0 });
    at += bar.steps;
  };
  add('1 Small', 1, BLAST_LEVELS[0], small);
  add('2 Medium', 1, BLAST_LEVELS[1], medium);
  add('3 Big', 1, BLAST_LEVELS[2], big);
  add('4 Huge', 2, BLAST_LEVELS[3], huge); // twice as long, so it can die away

  // the other lanes are written over the whole length (in 16ths) and cut into the same four bars
  // every salvo from somewhere else: [start, shots, 16ths between shots, distance, side]. Salvos do
  // not overlap, so each has the sound to itself
  const SALVOS = [
    [5, 7, 2 / 3, 0.55, -0.6], [11, 9, 0.5, 0.85, 0.7], [20, 6, 1 / 3, 0.2, 0.35], [23.5, 9, 1 / 3, 0.05, -0.2],
    [29, 8, 2 / 3, 0.7, -0.8], [40, 10, 0.5, 1, 0.5], [46, 12, 1 / 3, 0, 0.3], [56, 9, 2 / 3, 0.45, -0.4],
    [66, 7, 1 / 3, 0.3, 0.8], [70, 14, 1 / 3, 0.12, -0.5], [76, 8, 0.5, 0.95, -0.1],
  ];
  const guns = SALVOS.flatMap(([from, shots, every, d]) => Array.from({ length: shots },
    (_, i) => hit(mg, from + i * every, 58 + ((i * 5) % 3), (1 - 0.45 * d) * (i % 3 ? 0.8 : 1), 1 / 3)));
  const lasers = [
    ...[[9, 57], [10, 57], [11, 55]].map(([t, p]) => hit(laser, t, p, 0.8, 0.5)),
    hit(cannon, 27, 45, 0.9), hit(cannon, 30, 43, 0.8),
    ...[[35, 60], [35.5, 60], [37, 57], [37.5, 57]].map(([t, p]) => hit(laser, t, p, 0.9, 0.5)),
    hit(cannon, 46, 41, 1),
    ...[[52, 62], [53, 55], [54, 62], [55, 55]].map(([t, p]) => hit(laser, t, p, 0.7, 0.5)),
    ...[[62, 57], [62.5, 57], [63, 57]].map(([t, p]) => hit(laser, t, p, 0.9, 0.5)), hit(cannon, 76, 40, 0.9),
  ];
  const fighters = [hit(fighterRight, 6, 57, 0.7, 12), hit(fighterLeft, 33, 55, 0.85, 12), hit(fighterRight, 58, 60, 1, 12), hit(fighterLeft, 62, 53, 0.8, 12)];
  // each pass gets its howl on the same note, an octave up
  for (const [sound, start, pitch, level, len] of [...fighters]) {
    fighters.push(hit(sound === fighterRight ? howlRight : howlLeft, start, pitch + 14, level, len));
  }
  // bursts of [start, rounds]: a round every quarter second, the four barrels a hair apart
  const flak = [[3, 5], [17, 7], [37, 3], [50, 8], [71, 5]].flatMap(([from, rounds]) => Array.from({ length: rounds },
    (_, r) => [0, 1, 2, 3].map((barrel) => hit(flakGun, from + r + barrel / 6, 48 + barrel, barrel % 2 ? 0.75 : 1, 1 / 6))).flat());
  model.song.lanes = 5;
  [['Guns', guns], ['Lasers', lasers], ['Fighters', fighters], ['Flak', flak]].forEach(([name, events], i) => {
    let from = 0;
    for (const [n, steps] of [16, 16, 16, 32].entries()) {
      const bar = newBar(model);
      bar.name = `${name} ${n + 1}`;
      bar.steps = steps;
      for (const [sound, start, pitch, level, len] of events) {
        if (start < from || start >= from + steps) continue;
        const tick = Math.round((start - from) * TICKS_PER_STEP * 2) / 2;
        bar.synths[sound.id].push({
          pitch, level, start: tick, length: Math.min(steps * TICKS_PER_STEP - tick, Math.max(1, Math.round(len * TICKS_PER_STEP * 2) / 2)),
        });
      }
      if (name === 'Guns') {
        // one value per tick: the distance of the salvo that started last, set half a 16th early
        const values = Array.from({ length: steps * TICKS_PER_STEP }, (_, t) => {
          const now = from + t / TICKS_PER_STEP + 0.5;
          const [, , , d, pan] = SALVOS.findLast(([at]) => at <= now) ?? SALVOS[0];
          return gunAt(d, pan);
        });
        bar.auto = Object.fromEntries(Object.keys(values[0]).map((key) => [`s:${mg.id}:${key}`, values.map((v) => Math.round(v[key] * 1000) / 1000)]));
      }
      model.bars.push(bar);
      model.song.clips.push({ id: model.nextId++, bar: bar.id, lane: i + 1, start: from, length: steps, offset: 0 });
      from += steps;
    }
  });
}

// level after the effects per sound, set by measuring (explosions and machine gun: audio/battle.js)
const LEVEL = { ...BATTLE_LEVEL, Flak: 0.6, Laser: 1.2, 'Laser heavy': 1, Fighter: 1.8, Howl: 3.6 };
