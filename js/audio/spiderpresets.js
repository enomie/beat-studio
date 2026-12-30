// Giant hostile spiders: three kinds (warrior, tank, harvestman), each with lurking, attack, pain, death and a step on
// sand and on rock. Only values of the synth, as in presets.js. Irregular on purpose, nothing like a human or a dog.

import { slots } from '../synth2/params.js';

export const SPIDERS = ['spiders', 'Spiders'];

// sounds once, at its own pitch: swells for "attack" seconds and dies away within "decay"
const once = (id, label, rootNote, attack, decay, values) => ({
  cat: SPIDERS[0], id: `spider-${id}`, label, octave: Math.max(0, Math.floor(rootNote / 12) - 2), values: {
    fixedPitch: 'yes', rootNote, noteEnd: 'rings on', env1Attack: attack, env1Sustain: 0, env1Decay: decay, volume: 1, velocitySense: 0.6, ...values,
  },
});
const noise = (color, values) => ({ osc1Level: 0, noiseLevel: 1, noiseColor: color, ...values });
const reverb = (slot, mix, size, damp = 0.6) => ({ [slot]: 'reverb', reverbMix: mix, reverbSize: size, reverbDamp: damp });

export const SPIDER_PRESETS = [
  // ---- warrior: quick, sharp, nervous ----
  // mandibles: hard dry clicks in bursts whose speed drifts, a thin hiss under them
  once('warrior-lurk', 'Warrior · lurking', 62, 0.02, 2.6, noise('white', {
    noiseLevel: 0.04, knockLevel: 0, lfo1Shape: 'square', lfo1Rate: 17, lfo2Shape: 'drift', lfo2Rate: 3, lfo3Shape: 'random', lfo3Rate: 2.3,
    filter1Type: 'bandpass', cutoff1: 0.72, reso1: 0.75, env2Attack: 1.2, env2Sustain: 0,
    ...slots(['lfo1', 'noiseLevel', 0.95], ['lfo3', 'noiseLevel', 0.6], ['lfo2', 'lfo1Rate', 0.7], ['lfo2', 'cutoff1', 0.15], ['random', 'cutoff1', 0.08]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.6, driveTone: 0.8, ...reverb('fx2', 0.22, 0.6),
  })),
  // a tearing screech that tips upwards
  once('warrior-attack', 'Warrior · attack', 76, 0.03, 1.1, {
    osc1Wave: 'saw', osc1Unison: 5, osc1Detune: 45, osc2Wave: 'pulse', osc2Level: 0.6, osc2Semi: 6, noiseLevel: 0.5, ring: 0.45, fm2to1: 0.3,
    filter1Type: 'bandpass', cutoff1: 0.7, reso1: 0.45, env2Attack: 0.45, env2Decay: 0.7, env2Sustain: 0.3, lfo1Shape: 'random', lfo1Rate: 43, lfo2Shape: 'drift', lfo2Rate: 9,
    ...slots(['env2', 'pitch', 0.42], ['lfo1', 'volume', 0.55], ['lfo2', 'pitch', 0.14], ['env2', 'cutoff1', 0.2], ['random', 'pitch', 0.12]),
    fx1: 'drive', driveType: 'fold', driveAmount: 0.45, driveTone: 0.75, ...reverb('fx2', 0.25, 0.65),
  }),
  // hit: a short shrill yelp that snaps down, with a rattle of the mandibles
  once('warrior-pain', 'Warrior · pain', 80, 0.004, 0.45, {
    outLevel: 1.8,
    osc1Wave: 'saw', osc1Unison: 3, osc1Detune: 45, osc2Wave: 'pulse', osc2Level: 0.6, osc2Semi: 6, noiseLevel: 0.4, ring: 0.5, fm2to1: 0.35,
    filter1Type: 'bandpass', cutoff1: 0.74, reso1: 0.55, env2Attack: 0.001, env2Decay: 0.3, lfo1Shape: 'square', lfo1Rate: 38, lfo2Shape: 'random', lfo2Rate: 29,
    ...slots(['env2', 'pitch', 0.4], ['lfo1', 'volume', 0.4], ['lfo2', 'pitch', 0.16], ['env2', 'cutoff1', 0.15], ['random', 'pitch', 0.15]),
    fx1: 'drive', driveType: 'fold', driveAmount: 0.4, driveTone: 0.75, ...reverb('fx2', 0.22, 0.6),
  }),
  // the screech falls and breaks into gurgling
  once('warrior-death', 'Warrior · death', 72, 0.01, 2.2, {
    osc1Wave: 'saw', osc1Unison: 3, osc1Detune: 40, osc2Wave: 'pulse', osc2Level: 0.5, osc2Semi: -5, noiseLevel: 0.45, noiseColor: 'pink', ring: 0.4,
    filter1Type: 'bandpass', cutoff1: 0.68, reso1: 0.55, env2Attack: 0.001, env2Decay: 1.8, env3Attack: 1.1, env3Sustain: 1,
    lfo1Shape: 'square', lfo1Rate: 24, lfo2Shape: 'random', lfo2Rate: 17,
    ...slots(['env2', 'pitch', 0.45], ['env3', 'lfo1Rate', -0.6], ['lfo1', 'volume', 0.6], ['lfo2', 'pitch', 0.2], ['env3', 'cutoff1', -0.3], ['lfo2', 'cutoff1', 0.2]),
    fx1: 'drive', driveType: 'fuzz', driveAmount: 0.4, driveTone: 0.55, ...reverb('fx2', 0.28, 0.7),
  }),
  // a claw stabbing into sand: short hiss of grains
  once('warrior-step-sand', 'Warrior · step on sand', 50, 0.002, 0.16, noise('crackle', {
    crackleRate: 1600, volume: 2, outLevel: 2, filter1Type: 'bandpass', cutoff1: 0.66, reso1: 0.15, knockLevel: 0.45, knockTone: 130, knockLength: 0.03,
  })),
  // a claw on stone: a hard double-edged clack
  once('warrior-step-rock', 'Warrior · step on rock', 84, 0.001, 0.12, noise('white', {
    noiseLevel: 0.3, bodyLevel: 1, bodyMaterial: 'bar', bodyDecay: 0.09, bodyHard: 1, bodyNoise: 0.9, filter1Type: 'highpass', cutoff1: 0.45,
    knockLevel: 0.6, knockTone: 900, knockLength: 0.008, ...reverb('fx1', 0.18, 0.45),
  })),

  // ---- tank: deep, slow, felt in the stomach ----
  // heavy wet breathing over a rumble
  once('tank-lurk', 'Tank · lurking', 28, 1.3, 2.4, noise('brown', {
    osc3Level: 0.7, osc3Wave: 'saw', env1Sustain: 0, filter1Type: 'lowpass', cutoff1: 0.27, reso1: 0.5, filter2Type: 'vowel', throat2: 'bass', cutoff2: 0.25, vowel2: 0.75, routing: 'parallel',
    lfo1Shape: 'random', lfo1Rate: 19, lfo2Shape: 'drift', lfo2Rate: 1.4, env2Attack: 1.6, env2Decay: 1.5,
    ...slots(['lfo1', 'volume', 0.35], ['lfo2', 'vowel2', 0.3], ['env2', 'cutoff1', 0.14], ['lfo2', 'pitch', 0.08]),
    fx1: 'drive', driveType: 'tube', driveAmount: 0.5, driveTone: 0.4, ...reverb('fx2', 0.2, 0.75, 0.8),
  })),
  // a roar from below, then a burst of air
  once('tank-attack', 'Tank · attack', 31, 0.12, 2, {
    osc1Wave: 'saw', osc1Unison: 5, osc1Detune: 40, osc2Wave: 'pulse', osc2Level: 0.7, osc2Semi: 1, osc3Level: 0.8, osc3Wave: 'saw', noiseLevel: 0.4, noiseColor: 'pink', ring: 0.3,
    filter1Type: 'lowpass', cutoff1: 0.34, reso1: 0.45, env2Attack: 0.25, env2Decay: 1.2, env3Attack: 1, env3Decay: 0.8, lfo1Shape: 'random', lfo1Rate: 29, lfo2Shape: 'drift', lfo2Rate: 7,
    ...slots(['env2', 'cutoff1', 0.3], ['env2', 'pitch', 0.2], ['lfo1', 'volume', 0.5], ['lfo2', 'pitch', 0.13], ['env3', 'noiseLevel', 0.6], ['env3', 'cutoff1', 0.3]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.6, driveTone: 0.5, fx2: 'compressor', compAmount: 0.5, ...reverb('fx3', 0.3, 0.8),
  }),
  // hit: an angry bellow from deep inside, the armour knocks
  once('tank-pain', 'Tank · pain', 34, 0.02, 0.9, {
    osc1Wave: 'saw', osc1Unison: 5, osc1Detune: 45, osc2Wave: 'pulse', osc2Level: 0.6, osc2Semi: 1, osc3Level: 0.7, osc3Wave: 'saw', noiseLevel: 0.35, noiseColor: 'pink', ring: 0.35,
    filter1Type: 'lowpass', cutoff1: 0.38, reso1: 0.55, env2Attack: 0.001, env2Decay: 0.6, lfo1Shape: 'random', lfo1Rate: 23, lfo2Shape: 'drift', lfo2Rate: 8,
    knockLevel: 0.8, knockTone: 65, knockLength: 0.12,
    ...slots(['env2', 'cutoff1', 0.3], ['env2', 'pitch', 0.28], ['lfo1', 'volume', 0.45], ['lfo2', 'pitch', 0.14], ['random', 'pitch', 0.1]),
    fx1: 'drive', driveType: 'hard', driveAmount: 0.55, driveTone: 0.5, ...reverb('fx2', 0.24, 0.7),
  }),
  // a long outflow of air while the armour cracks
  once('tank-death', 'Tank · death', 29, 0.02, 3.8, noise('brown', {
    osc1Level: 0.55, osc1Wave: 'saw', osc3Level: 0.6, osc3Wave: 'pulse', bodyLevel: 0.7, bodyMaterial: 'wood', bodyDecay: 0.25, bodyHard: 1, bodyNoise: 1,
    filter1Type: 'lowpass', cutoff1: 0.48, reso1: 0.3, env2Attack: 0.001, env2Decay: 3.2, lfo1Shape: 'square', lfo1Rate: 14, lfo2Shape: 'random', lfo2Rate: 11,
    knockLevel: 1, knockTone: 55, knockLength: 0.18,
    ...slots(['env2', 'pitch', 0.3], ['env2', 'cutoff1', 0.2], ['env2', 'lfo1Rate', 0.5], ['lfo1', 'volume', 0.35], ['lfo2', 'noiseLevel', 0.6]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.55, driveTone: 0.45, ...reverb('fx2', 0.32, 0.85),
  })),
  // a dull impact, sand trickling after it
  once('tank-step-sand', 'Tank · step on sand', 36, 0.004, 0.55, noise('crackle', {
    crackleRate: 700, volume: 2, filter1Type: 'lowpass', cutoff1: 0.55, knockLevel: 1, knockTone: 48, knockLength: 0.2, ...reverb('fx1', 0.1, 0.4),
  })),
  // stone breaking under the weight
  once('tank-step-rock', 'Tank · step on rock', 34, 0.002, 0.45, noise('brown', {
    bodyLevel: 0.8, bodyMaterial: 'wood', bodyDecay: 0.2, bodyHard: 0.9, bodyNoise: 1, filter1Type: 'lowpass', cutoff1: 0.5,
    knockLevel: 1, knockTone: 60, knockLength: 0.16, fx1: 'drive', driveType: 'hard', driveAmount: 0.4, driveTone: 0.6, ...reverb('fx2', 0.22, 0.6),
  })),

  // ---- harvestman: thin, high, uncanny ----
  // single ticks, then a long creak of stretched sinews
  once('harvestman-lurk', 'Harvestman · lurking', 44, 0.9, 2.4, {
    osc1Level: 0, stringLevel: 1, stringExcite: 'bow', stringBright: 0.75, stringPos: 0.05, stringHard: 1, stringStiff: 0.8, stringDecay: 1.5,
    noiseLevel: 0.03, noiseColor: 'crackle', crackleRate: 6, filter1Type: 'highpass', cutoff1: 0.4,
    lfo1Shape: 'random', lfo1Rate: 31, lfo2Shape: 'drift', lfo2Rate: 2.1, env2Attack: 2.8, env2Sustain: 1,
    ...slots(['lfo1', 'volume', 0.6], ['lfo2', 'pitch', 0.14], ['env2', 'pitch', 0.18], ['lfo2', 'stringHard', 0.4]),
    ...reverb('fx1', 0.3, 0.75, 0.35),
  }),
  // a whirr that gets faster and faster, ending in a needle scream
  once('harvestman-attack', 'Harvestman · attack', 84, 0.9, 0.7, {
    osc1Wave: 'sine', osc2Wave: 'sine', osc2Level: 0.6, osc2Semi: 1, osc2Fine: 30, fm2to1: 0.35, noiseLevel: 0.15,
    filter1Type: 'highpass', cutoff1: 0.45, lfo1Shape: 'square', lfo1Rate: 9, env2Attack: 1, env2Sustain: 1, env3Attack: 1.2, env3Sustain: 1,
    ...slots(['env2', 'lfo1Rate', 0.8], ['lfo1', 'volume', 0.8], ['env2', 'pitch', 0.3], ['env3', 'fm2to1', 0.4], ['random', 'pitch', 0.1]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.35, ...reverb('fx2', 0.3, 0.7, 0.35),
  }),
  // hit: a thin high shriek that trembles, with a brittle snap
  once('harvestman-pain', 'Harvestman · pain', 90, 0.006, 0.6, {
    osc1Wave: 'sine', osc2Wave: 'sine', osc2Level: 0.5, osc2Semi: 1, osc2Fine: 35, fm2to1: 0.4, noiseLevel: 0.5, noiseColor: 'crackle', crackleRate: 500,
    filter1Type: 'highpass', cutoff1: 0.45, env2Attack: 0.001, env2Decay: 0.4, lfo1Shape: 'sine', lfo1Rate: 19, lfo2Shape: 'random', lfo2Rate: 33,
    ...slots(['env2', 'pitch', 0.3], ['lfo1', 'pitch', 0.16], ['lfo2', 'volume', 0.35], ['random', 'pitch', 0.14]),
    fx1: 'drive', driveType: 'soft', driveAmount: 0.3, ...reverb('fx2', 0.32, 0.7, 0.35),
  }),
  // brittle splintering and a whimper that fades
  once('harvestman-death', 'Harvestman · death', 82, 0.01, 2.8, {
    osc1Wave: 'triangle', osc1Level: 0.55, osc2Wave: 'sine', osc2Level: 0.3, osc2Semi: 6, noiseLevel: 0.7, noiseColor: 'crackle', crackleRate: 260,
    filter1Type: 'highpass', cutoff1: 0.35, env2Attack: 0.001, env2Decay: 0.5, env3Attack: 0.001, env3Decay: 2.6, lfo1Shape: 'sine', lfo1Rate: 11, lfo2Shape: 'drift', lfo2Rate: 5,
    ...slots(['env2', 'noiseLevel', 0.3], ['env3', 'pitch', 0.35], ['lfo1', 'pitch', 0.12], ['lfo2', 'volume', 0.5]),
    ...reverb('fx1', 0.35, 0.8, 0.35),
  }),
  // a needle tick in sand
  once('harvestman-step-sand', 'Harvestman · step on sand', 60, 0.001, 0.05, noise('crackle', {
    crackleRate: 1400, volume: 2, filter1Type: 'highpass', cutoff1: 0.68, ...reverb('fx1', 0.1, 0.3),
  })),
  // a needle tick on stone
  once('harvestman-step-rock', 'Harvestman · step on rock', 100, 0.001, 0.05, noise('white', {
    noiseLevel: 0.15, bodyLevel: 0.8, bodyMaterial: 'bar', bodyDecay: 0.06, bodyHard: 1, bodyNoise: 0.6, filter1Type: 'highpass', cutoff1: 0.55,
    ...reverb('fx1', 0.25, 0.55, 0.3),
  })),
];
