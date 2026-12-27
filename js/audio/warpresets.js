// War noises: shots, explosions, impacts, ricochets, bullets and rockets in flight, soldier sounds.
// As in presets.js: only values of the synth. Sustaining sounds (rocket, jetpack) last as long as the note.

import { slots } from '../synth2/params.js';

export const WAR = ['war', 'War Noises'];

const preset = (id, label, values) => ({ cat: WAR[0], id, label, octave: 3, values });
// sounds once at its own pitch and dies away by itself
const once = (id, label, outLevel, decay, values) => preset(id, label, {
  fixedPitch: 'yes', rootNote: 58, noteEnd: 'rings on', env1Attack: 0.001, env1Sustain: 0, env1Decay: decay, volume: 1, velocitySense: 0.8, outLevel, ...values,
});
// lasts while the note is held
const held = (id, label, outLevel, values) => preset(id, label, {
  fixedPitch: 'yes', rootNote: 45, env1Attack: 0.15, env1Sustain: 1, env1Release: 0.3, volume: 1, outLevel, ...values,
});
const noise = (color, values) => ({ osc1Level: 0, noiseLevel: 1, noiseColor: color, ...values });

// one shot of a firearm: a driven noise burst with a knock. The machine gun is the one of the song Explosion Test
export const MG_SHOT = {
  osc1Level: 0, noiseLevel: 1, env1Attack: 0.001, env1Decay: 0.09, filter1Type: 'lowpass', cutoff1: 0.74, knockLevel: 0.8, knockTone: 140, knockLength: 0.03,
  fx1: 'drive', driveType: 'hard', driveAmount: 0.45, driveTone: 0.8,
  fx2: 'delay', delayTime: '1/8', delayMix: 0, delayFeedback: 0.3, delayTone: 0.3, fx3: 'reverb', reverbMix: 0.08, reverbSize: 0.35, reverbDamp: 0.6,
};
const shot = (id, label, outLevel, values) => once(id, label, outLevel, MG_SHOT.env1Decay, { ...MG_SHOT, ...values });

// one synth instead of the many layers of audio/battle.js: thinner, but rendered in a moment
const explosion = (id, label, size, values) => once(id, label, 1.25, size, noise('brown', {
  filter1Type: 'lowpass', cutoff1: 0.4, env2Attack: 0.001, env2Decay: size * 0.6, knockLevel: 0.9, knockTone: 70, knockLength: 0.14,
  fx1: 'drive', driveType: 'hard', driveAmount: 0.5, driveTone: 0.55, fx2: 'compressor', compAmount: 0.4, fx3: 'reverb', reverbMix: 0.25, reverbSize: 0.75, reverbDamp: 0.7,
  ...slots(['env2', 'cutoff1', 0.45]), ...values,
}));

// a bullet glancing off: a whine that falls, wavering as the bullet tumbles
const ricochet = (id, label, values) => once(id, label, 2.6, 0.5, {
  osc1Wave: 'sine', osc1Level: 0.8, noiseLevel: 0.12, filter1Type: 'off', knockLevel: 0.4, knockTone: 1400, knockLength: 0.008, rootNote: 92,
  env2Attack: 0.001, env2Decay: 0.3, lfo1Shape: 'sine', lfo1Rate: 34, fx1: 'reverb', reverbMix: 0.18, reverbSize: 0.55, ...values,
});

export const WAR_PRESETS = [
  // ---- shots ----
  // sharper and drier than the machine gun, with a lower, longer knock and a little tail
  shot('pistol', 'Pistol', 1.3, { env1Decay: 0.14, cutoff1: 0.82, knockLevel: 1, knockTone: 110, knockLength: 0.05, driveAmount: 0.55, reverbMix: 0.14, reverbSize: 0.5 }),
  shot('mg', 'Machine gun', 1.4, {}),
  shot('rifle', 'Rifle', 1.3, { env1Decay: 0.11, cutoff1: 0.86, knockLevel: 0.9, knockTone: 170, knockLength: 0.025, driveAmount: 0.6, reverbMix: 0.12, reverbSize: 0.45 }),
  once('launcher', 'Rocket launcher', 1.4, 0.6, noise('pink', {
    filter1Type: 'lowpass', cutoff1: 0.35, env2Attack: 0.08, env2Decay: 0.4, knockLevel: 1, knockTone: 65, knockLength: 0.1,
    fx1: 'drive', driveAmount: 0.4, fx2: 'reverb', reverbMix: 0.18, ...slots(['env2', 'cutoff1', 0.35]),
  })),
  once('flak', 'Flak', 1.6, 0.22, noise('pink', {
    filter1Type: 'lowpass', cutoff1: 0.42, knockLevel: 0.8, knockTone: 85, knockLength: 0.09,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.3, driveTone: 0.4, fx2: 'reverb', reverbMix: 0.3, reverbSize: 0.75,
  })),
  // ---- explosions ----
  explosion('explosion-small-single', 'Explosion small (one sound)', 0.45, { cutoff1: 0.5 }),
  explosion('explosion-medium-single', 'Explosion medium (one sound)', 1, {}),
  explosion('explosion-big-single', 'Explosion big (one sound)', 1.8, { cutoff1: 0.34, knockTone: 55 }),
  explosion('explosion-huge-single', 'Explosion huge (one sound)', 3, { cutoff1: 0.3, knockTone: 45, knockLength: 0.2, reverbSize: 0.9 }),
  // ---- impacts ----
  once('impact-rock', 'Impact on rock', 1.1, 0.12, noise('crackle', {
    crackleRate: 900, filter1Type: 'bandpass', cutoff1: 0.6, reso1: 0.25, knockLevel: 0.7, knockTone: 420, knockLength: 0.015,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.4, fx2: 'reverb', reverbMix: 0.12, reverbSize: 0.35,
  })),
  once('impact-sand', 'Impact on sand', 1.4, 0.16, noise('pink', {
    env1Attack: 0.006, filter1Type: 'bandpass', cutoff1: 0.55, knockLevel: 0.35, knockTone: 90, knockLength: 0.03,
  })),
  once('impact-metal', 'Impact on metal', 0.9, 0.7, {
    osc1Level: 0, noiseLevel: 0.25, filter1Type: 'off', bodyLevel: 1, bodyMaterial: 'bell', bodyDecay: 0.6, bodyHard: 1, bodyNoise: 0.6, rootNote: 76, env1Decay: 0.8,
    knockLevel: 0.5, knockTone: 700, knockLength: 0.01,
  }),
  once('impact-body', 'Impact on a body', 1.6, 0.1, noise('brown', {
    filter1Type: 'lowpass', cutoff1: 0.3, knockLevel: 0.9, knockTone: 95, knockLength: 0.04, fx1: 'drive', driveAmount: 0.3,
  })),
  // ---- ricochets ----
  ricochet('ricochet-high', 'Ricochet high', slots(['env2', 'pitch', 0.45], ['lfo1', 'pitch', 0.12], ['random', 'pitch', 0.2])),
  ricochet('ricochet-low', 'Ricochet low', { rootNote: 80, env1Decay: 0.7, env2Decay: 0.45, lfo1Rate: 22, ...slots(['env2', 'pitch', 0.5], ['lfo1', 'pitch', 0.18], ['random', 'pitch', 0.2]) }),
  ricochet('ricochet-buzz', 'Ricochet buzz', { osc1Wave: 'saw', filter1Type: 'bandpass', cutoff1: 0.65, reso1: 0.5, lfo1Rate: 55, rootNote: 84, ...slots(['env2', 'pitch', 0.4], ['lfo1', 'volume', 0.6], ['random', 'pitch', 0.25]) }),
  // ---- bullets in flight ----
  once('bullet-zip', 'Bullet zip', 4, 0.14, noise('white', {
    volume: 2, env1Attack: 0.04, filter1Type: 'bandpass', cutoff1: 0.62, reso1: 0.6, env2Attack: 0.001, env2Decay: 0.14, ...slots(['env2', 'cutoff1', 0.3], ['random', 'pan', 0.4]),
  })),
  once('bullet-whistle', 'Bullet whistle', 4, 0.3, {
    osc1Wave: 'sine', osc1Level: 0.6, noiseLevel: 0.3, filter1Type: 'bandpass', cutoff1: 0.7, reso1: 0.5, rootNote: 90, env1Attack: 0.09, volume: 2,
    env2Attack: 0.001, env2Decay: 0.3, ...slots(['env2', 'pitch', 0.3], ['random', 'pitch', 0.15]),
  }),
  // ---- rockets and jetpack ----
  held('rocket-engine', 'Rocket engine', 1.2, noise('brown', {
    osc3Level: 0.3, osc3Wave: 'saw', filter1Type: 'lowpass', cutoff1: 0.42, reso1: 0.2, lfo1Shape: 'drift', lfo1Rate: 14, lfo2Shape: 'random', lfo2Rate: 30,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.4, ...slots(['lfo1', 'cutoff1', 0.1], ['lfo2', 'volume', 0.25]),
  })),
  once('rocket-flyby', 'Rocket fly-by', 4, 2, noise('pink', {
    osc1Level: 0.35, osc1Wave: 'saw', osc1Unison: 3, osc1Detune: 35, filter1Type: 'bandpass', cutoff1: 0.4, reso1: 0.35, env1Attack: 0.9,
    env2Attack: 1, env2Decay: 0.8, env3Attack: 2, env3Sustain: 1, pan: -0.9, fx1: 'flanger', flangerMix: 0.4, volume: 2,
    ...slots(['env2', 'cutoff1', 0.3], ['env3', 'pitch', -0.45], ['env3', 'pan', 1], ['env3', 'pan', 1]),
  })),
  held('jetpack', 'Jetpack', 1, noise('pink', {
    filter1Type: 'bandpass', cutoff1: 0.45, reso1: 0.2, lfo1Shape: 'drift', lfo1Rate: 9, ...slots(['lfo1', 'cutoff1', 0.08]),
    fx1: 'drive', driveAmount: 0.3,
  })),
  // ---- soldier ----
  once('reload', 'Reload click', 1.2, 0.2, {
    osc1Level: 0, noiseLevel: 0.2, filter1Type: 'off', bodyLevel: 1, bodyMaterial: 'bar', bodyDecay: 0.08, bodyHard: 1, bodyNoise: 0.9, rootNote: 84, env1Decay: 0.12,
  }),
  once('step-sand', 'Step on sand', 1.3, 0.11, noise('pink', { env1Attack: 0.012, filter1Type: 'bandpass', cutoff1: 0.52, ...slots(['random', 'cutoff1', 0.06]) })),
  once('step-rock', 'Step on rock', 3, 0.07, noise('crackle', {
    crackleRate: 600, filter1Type: 'bandpass', cutoff1: 0.5, knockLevel: 0.5, knockTone: 130, knockLength: 0.02, ...slots(['random', 'cutoff1', 0.08]),
  })),
  once('landing', 'Landing', 1.6, 0.3, noise('brown', {
    filter1Type: 'lowpass', cutoff1: 0.34, knockLevel: 1, knockTone: 60, knockLength: 0.09, fx1: 'drive', driveAmount: 0.3,
  })),
];
