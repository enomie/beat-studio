// Battle sounds (explosions in four sizes, machine gun): the layers of synth sounds and when each plays.
// Used by the song Explosion Test and by games, which render them ahead of time (battleSound).

import { DEFAULTS, slots } from '../synth2/params.js';
import { SYNTH_PRESETS } from './presets.js';

// level after the effects per layer, set by measuring
export const BATTLE_LEVEL = { Crack: 1.6, Body: 1.15, Fire: 0.35, Boom: 2.6, Sub: 1.6, Rubble: 1.2, Shards: 1.2, Ground: 1.5, 'Suck-in': 0.8, MG: 1.4 };
export const BLAST_LEVELS = [0.3, 0.42, 0.52, 0.8]; // loudness of the four sizes
const SIZES = [[0.25, 0.14], [0.75, 0.03], [1.25, -0.02], [1.8, -0.05]]; // [time factor, brightness]
const LAYER_BASE = 'drum-kick'; // a drum without pitch fall that dies away by itself

/** A layer is a drum preset with its own values; `create` is how the caller makes a sound of one. */
export const songMake = (create, levels = BATTLE_LEVEL) => (label, params) => create(LAYER_BASE, label, {
  duckSource: 'off', env2Decay: 0.01, volume: 1, velocitySense: 0.8, ...slots(['off', 'off', 0]), outLevel: levels[label], ...params,
});

export function createBlastSounds(make) {
  const LEVEL = BATTLE_LEVEL;
  const noise = { osc1Level: 0, noiseLevel: 1 };

  // Few layers, each with its own time: crack, body, fire, whoomp, ground.
  // the crack of the front
  const crack = make('Crack', {
    ...noise, filter1Type: 'highpass', cutoff1: 0.45, env1Decay: 0.12, knockLevel: 0.5, knockTone: 500, knockLength: 0.02,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.6, driveTone: 0.9,
  });
  // left and right with their own noise, which makes them wide
  const wide = (label, params) => [['L', -0.85], ['R', 0.85]].map(([side, pan]) => make(`${label} ${side}`, { ...params, pan, outLevel: LEVEL[label] }));
  // the body: noise crushed hard by the drive and pressed by the compressor, darkening fast. The
  // echo one beat later is the wall of the landscape answering
  const body = wide('Body', {
    ...noise, noiseColor: 'pink', duck: 0.4, duckRelease: 0.4, filter1Type: 'lowpass', cutoff1: 0.32, reso1: 0.1, keytrack1: 0.6,
    env1Attack: 0.001, env1Decay: 1, env2Attack: 0.001, env2Decay: 0.7, ...slots(['env2', 'cutoff1', 0.5]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.4, driveTone: 0.65, fx2: 'compressor', compAmount: 0.4, compAttack: 0.05,
    fx3: 'eq', eqLow: 5, eqMid: 3, eqMidFreq: 250, fx4: 'delay', delayTime: '1/4', delayMix: 0.14, delayFeedback: 0.3, delayTone: 0.15,
    fx5: 'reverb', reverbMix: 0.2, reverbSize: 0.8, reverbDamp: 0.7,
  });
  // the fire: thousands of irregular cracks, torn by a fuzz. This is what makes it ragged instead
  // of a smooth hiss
  const fire = wide('Fire', {
    ...noise, noiseColor: 'crackle', crackleRate: 700, duck: 0.6, duckRelease: 0.5, filter1Type: 'lowpass', cutoff1: 0.55, keytrack1: 0.4,
    env1Attack: 0.08, env1Decay: 2, env2Attack: 0.001, env2Decay: 2, ...slots(['env2', 'cutoff1', 0.2]),
    fx1: 'drive', driveType: 'fuzz', driveAmount: 0.45, driveTone: 0.5, fx2: 'reverb', reverbMix: 0.25, reverbSize: 0.75,
  });
  // the whoomp: air more than tone, through a resonant lowpass closing downwards
  const boom = make('Boom', {
    osc1Level: 0.3, osc1Wave: 'sine', fixedPitch: 'no', noiseLevel: 1, noiseColor: 'brown', filter1Type: 'lowpass', cutoff1: 0.1, reso1: 0.5,
    env1Attack: 0.04, env1Decay: 1.4, env2Attack: 0.001, env2Decay: 1.3, ...slots(['env2', 'cutoff1', 0.36], ['env2', 'pitch', 0.3]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.3, driveTone: 0.4, duckSource: 'on',
  });
  // the deep hit in three parts: a thump in the chest (the knock), a sine that drops very fast from
  // high up, and a tail that goes on sliding down and flutters like the pressure in the air
  const sub = make('Sub', {
    osc1Level: 0.9, osc1Wave: 'sine', noiseLevel: 0.35, noiseColor: 'brown', filter1Type: 'lowpass', cutoff1: 0.2, fixedPitch: 'no',
    knockLevel: 0.7, knockTone: 75, knockLength: 0.14, env1Decay: 2, env2Attack: 0.001, env2Decay: 0.11,
    env3Attack: 1.4, env3Sustain: 1, lfo1Shape: 'drift', lfo1Rate: 11,
    ...slots(['env2', 'pitch', 0.78], ['env3', 'pitch', -0.38], ['lfo1', 'volume', 0.3]),
    fx1: 'drive', driveType: 'tube', driveAmount: 0.4, driveTone: 0.35, fx2: 'compressor', compAmount: 0.45, compAttack: 0.05, duckSource: 'on',
  });
  // what comes down afterwards: clumps of earth and stone left and right, and single shards
  // (metal, glass) that land somewhere else every time
  const rubble = wide('Rubble', {
    ...noise, noiseColor: 'crackle', crackleRate: 30, filter1Type: 'bandpass', cutoff1: 0.42, reso1: 0.25,
    volume: 1, env1Attack: 0.3, env1Decay: 3.2, lfo1Shape: 'drift', lfo1Rate: 7, ...slots(['lfo1', 'cutoff1', 0.12]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.3, fx2: 'eq', eqMid: 3, eqMidFreq: 1400, fx3: 'reverb', reverbMix: 0.15, reverbSize: 0.5,
  });
  const shards = make('Shards', {
    ...noise, noiseColor: 'crackle', crackleRate: 14, filter1Type: 'bandpass', cutoff1: 0.68, reso1: 0.6,
    volume: 1, env1Attack: 0.01, env1Decay: 1.1, ...slots(['random', 'pan', 0.8], ['random', 'cutoff1', 0.12]),
    fx1: 'eq', eqMid: 8, eqMidFreq: 3200, eqMidQ: 0.4, fx2: 'reverb', reverbMix: 0.2, reverbSize: 0.55,
  });
  // the ground: what rolls on underneath
  const ground = make('Ground', {
    ...noise, noiseColor: 'brown', duck: 0.6, duckRelease: 0.6, filter1Type: 'lowpass', cutoff1: 0.22, filter2Type: 'lowpass', cutoff2: 0.3,
    env1Attack: 0.3, env1Decay: 3, env1Release: 0.6, lfo1Shape: 'drift', lfo1Rate: 2, ...slots(['lfo1', 'cutoff1', 0.07]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.35, fx2: 'reverb', reverbMix: 0.2, reverbSize: 0.85, reverbDamp: 0.8,
  });
  const suck = make('Suck-in', {
    ...noise, filter1Type: 'lowpass', cutoff1: 0.3, env1Attack: 1.4, env1Sustain: 1, env1Release: 0.02, noteEnd: 'damps',
    env2Attack: 1.4, env2Sustain: 1, ...slots(['env2', 'cutoff1', 0.4]),
  });
  return { crack, body, fire, boom, sub, rubble, shards, ground, suck };
}

// events are [sound, 16th, pitch, level, length in 16ths]; one 16th is a quarter second
export const hit = (synth, at, pitch, level = 1, len = 1) => [synth, at, pitch, level, len];

export function blastEvents({ crack, body, fire, boom, sub, rubble, shards, ground, suck }) {
  // one bang. The body hits twice in a row, a twentieth of a second apart: a front is never clean.
  // note = size: bigger is lower
  const bang = (at, note, level, { full = true } = {}) => [
    hit(crack, at, note + 40, level), hit(body, at, note + 40, level * 0.6), hit(body, at + 0.2, note + 36, level),
    hit(boom, at, note + 8, level), hit(sub, at, note + (full ? 7 : 12), full ? level : level * 0.6), hit(fire, at + 0.5, note + 38, level * 0.8),
    ...(full ? [hit(ground, at + 0.5, note + 36, level)] : []),
  ];
  // rubble starts after the bang, the shards land one by one: drops are [16ths after, level]
  const debris = (at, level, drops) => [
    hit(rubble, at + 1.2, 60, level), ...drops.map(([t, l]) => hit(shards, at + t, 60, level * l)),
  ];
  const small = [...bang(0, 30, 0.7, { full: false }), ...debris(0, 0.5, [[1.5, 0.7]])];
  const medium = [...bang(0, 24, 0.85), ...debris(0, 0.8, [[2, 1], [3.7, 0.7], [5.2, 0.5]])];
  const big = [
    ...bang(0, 19, 1), ...bang(5, 25, 0.55, { full: false }),
    ...debris(0, 0.9, [[2.3, 1], [3.4, 0.8], [6.8, 0.9], [8.1, 0.6], [10.5, 0.4]]),
  ];
  // the last one: air sucked in, a short gap, then the hit and what it sets off
  const huge = [
    hit(suck, 0, 60, 0.45, 5.5),
    ...bang(6, 16, 1),
    ...bang(12, 24, 0.5, { full: false }),
    ...bang(17, 20, 0.6, { full: false }),
    ...debris(6, 1, [[2.5, 1], [3.8, 0.8], [8, 0.9], [9.6, 1], [13.5, 0.7], [15, 0.8], [17.3, 0.5], [20, 0.4]]),
    hit(rubble, 14, 60, 0.7),
  ];
  return { small, medium, big, huge };
}

/** Returns (sound, size 0..3, level) -> the values that sound has in an explosion of that size. */
export function blastSizing({ fire, sub, rubble, shards, suck }) {
  const debrisSounds = [...rubble, shards]; // their level is set by their notes alone
  const round = (v) => Math.round(v * 100) / 100;
  return (synth, step, level) => {
    let [time, bright] = SIZES[step];
    const { env1Decay, env2Decay, cutoff1, filter1Type, outLevel } = synth.params;
    if (synth === suck) return { outLevel: round(outLevel * level) };
    if (fire.includes(synth)) time = Math.min(time, 1); // a longer fire is only more crackle
    const limit = (v, max) => Math.round(Math.min(max, Math.max(0.001, v)) * 1000) / 1000;
    return {
      env1Decay: limit(env1Decay * time, 6),
      // a very short second envelope is only an unused one
      ...(env2Decay > 0.05 ? { env2Decay: limit(env2Decay * time, 6) } : {}),
      ...(filter1Type === 'lowpass' ? { cutoff1: limit(cutoff1 + bright, 1) } : {}),
      outLevel: round(outLevel * (debrisSounds.includes(synth) ? 1 : synth === sub ? Math.sqrt(level) : level)),
    };
  };
}

const SECONDS_PER_16TH = 0.25;
const BLAST_NAMES = ['small', 'medium', 'big', 'huge'];
export const BATTLE_SOUNDS = BLAST_NAMES.map((name) => `explosion-${name}`);

/** A battle sound ready to render: { bpm, layers: [{ name, params, notes: [{ at, seconds, pitch, level }] }] } (times in seconds). */
export function battleSound(id) {
  const step = BATTLE_SOUNDS.indexOf(id);
  if (step < 0) return null;
  const base = SYNTH_PRESETS.find((p) => p.id === LAYER_BASE).values;
  const sounds = createBlastSounds(songMake((_, label, params) => ({ label, params: { ...DEFAULTS, ...base, ...params } })));
  const size = blastSizing(sounds);
  const events = blastEvents(sounds)[BLAST_NAMES[step]];
  const layers = Object.values(sounds).flat().map((sound) => ({
    name: sound.label,
    params: { ...sound.params, ...size(sound, step, BLAST_LEVELS[step]) },
    notes: events.filter(([target]) => [target].flat().includes(sound))
      .map(([, at, pitch, level, len]) => ({ at: at * SECONDS_PER_16TH, seconds: len * SECONDS_PER_16TH, pitch, level })),
  })).filter((layer) => layer.notes.length);
  return { bpm: 60, layers };
}
