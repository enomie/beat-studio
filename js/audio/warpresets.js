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

// jet thrust: mostly a low growl, with only a muffled rush of air over it
const JET = noise('brown', {
  noiseLevel: 0.55, osc2Level: 0.45, osc2Wave: 'triangle', osc2Fine: 14, osc3Level: 0.6, osc3Wave: 'saw', rootNote: 36,
  filter1Type: 'lowpass', cutoff1: 0.34, reso1: 0.15, lfo1Shape: 'drift', lfo1Rate: 9,
  fx1: 'drive', driveType: 'soft', driveAmount: 0.3, driveTone: 0.4, ...slots(['lfo1', 'cutoff1', 0.05]),
});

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

// a bullet glancing off: a sharp crack off the stone, then a whine that falls, wavering more slowly as the bullet tumbles away
const ricochet = (id, label, values, ...extra) => once(id, label, 2.1, 0.75, {
  osc1Wave: 'sine', osc1Level: 0.7, osc2Wave: 'sine', osc2Level: 0.22, osc2Semi: 7, osc2Fine: 18, noiseLevel: 0.06, filter1Type: 'off',
  knockLevel: 0.7, knockTone: 1700, knockLength: 0.006, rootNote: 94,
  env2Attack: 0.001, env2Decay: 0.45, env3Attack: 0.001, env3Decay: 0.025, lfo1Shape: 'sine', lfo1Rate: 24, fx1: 'reverb', reverbMix: 0.26, reverbSize: 0.7, ...values,
  ...slots(['env3', 'noiseLevel', 0.8], ['env2', 'pitch', 0.56], ['env2', 'lfo1Rate', 0.3], ['lfo1', 'pitch', 0.13], ['lfo1', 'volume', 0.3],
    ['random', 'pitch', 0.24], ['random', 'lfo1Rate', 0.15], ...extra),
});

export const WAR_PRESETS = [
  // ---- shots ----
  // sharper and drier than the machine gun, with a lower, longer knock and a little tail
  shot('pistol', 'Pistol', 1.3, { env1Decay: 0.14, cutoff1: 0.82, knockLevel: 1, knockTone: 110, knockLength: 0.05, driveAmount: 0.55, reverbMix: 0.14, reverbSize: 0.5 }),
  shot('mg', 'Machine gun', 1.4, {}),
  shot('rifle', 'Rifle', 1.3, { env1Decay: 0.11, cutoff1: 0.86, knockLevel: 0.9, knockTone: 170, knockLength: 0.025, driveAmount: 0.6, reverbMix: 0.12, reverbSize: 0.45 }),
  // a heavy one: a bright crack that darkens at once over a falling boom and a low knock
  once('heavy-mg', 'Heavy machine gun', 1.2, 0.22, noise('pink', {
    rootNote: 34, osc1Wave: 'sine', osc1Level: 0.3, filter1Type: 'lowpass', cutoff1: 0.62, env2Attack: 0.001, env2Decay: 0.065,
    env3Attack: 0.001, env3Decay: 0.035, knockLevel: 0.7, knockTone: 90, knockLength: 0.055,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.5, driveTone: 0.75, fx2: 'compressor', compAmount: 0.4, fx3: 'reverb', reverbMix: 0.12, reverbSize: 0.5, reverbDamp: 0.7,
    ...slots(['env2', 'cutoff1', 0.32], ['env3', 'pitch', 0.6]),
  })),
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
  // ---- fruits ----
  // a bullet into a taut juicy skin: a soft low plop with a short wet smack
  once('fruit-hit', 'Fruit hit', 1.8, 0.14, noise('pink', {
    rootNote: 50, osc1Wave: 'sine', osc1Level: 0.7, noiseLevel: 0.5, filter1Type: 'lowpass', cutoff1: 0.42, reso1: 0.3,
    env1Attack: 0.004, env2Attack: 0.001, env2Decay: 0.07, env3Attack: 0.001, env3Decay: 0.06, knockLevel: 0.35, knockTone: 140, knockLength: 0.03,
    ...slots(['env2', 'cutoff1', 0.25], ['env3', 'pitch', 0.6]),
  })),
  // it bursts: a wet splash that closes, then gurgling drops coming down
  once('fruit-burst', 'Fruit burst', 1.8, 0.6, noise('pink', {
    rootNote: 45, osc1Wave: 'sine', osc1Level: 0.4, noiseLevel: 0.6, filter1Type: 'lowpass', cutoff1: 0.45, reso1: 0.45,
    env1Attack: 0.003, env2Attack: 0.001, env2Decay: 0.09, env3Attack: 0.14, env3Decay: 0.35, env3Sustain: 0, env4Attack: 0.001, env4Decay: 0.07,
    lfo1Shape: 'random', lfo1Rate: 22, knockLevel: 0.5, knockTone: 110, knockLength: 0.045,
    ...slots(['env2', 'cutoff1', 0.35], ['env3', 'noiseLevel', 0.4], ['lfo1', 'cutoff1', 0.14], ['lfo1', 'volume', 0.6], ['env4', 'pitch', 0.55]),
  })),
  // ---- ricochets ----
  ricochet('ricochet-high', 'Ricochet high', {}),
  ricochet('ricochet-low', 'Ricochet low', { rootNote: 83, env1Decay: 1, env2Decay: 0.65, lfo1Rate: 16, knockTone: 1100 }),
  ricochet('ricochet-buzz', 'Ricochet buzz', { osc1Wave: 'saw', filter1Type: 'bandpass', cutoff1: 0.68, reso1: 0.45, lfo1Rate: 42, rootNote: 86 }),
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
  held('jetpack', 'Jetpack', 1.4, JET),
  // the same thrust, choking: for a tank that runs dry
  held('jetpack-sputter', 'Jetpack sputtering', 1.6, { ...JET, lfo2Shape: 'random', lfo2Rate: 17, ...slots(['lfo1', 'cutoff1', 0.08], ['lfo2', 'volume', 0.9], ['lfo2', 'cutoff1', 0.15]) }),
  once('jetpack-ignite', 'Jetpack ignition', 1.2, 0.5, noise('pink', {
    env1Attack: 0.012, filter1Type: 'lowpass', cutoff1: 0.3, env2Attack: 0.07, env2Decay: 0.4, knockLevel: 1, knockTone: 75, knockLength: 0.09,
    fx1: 'drive', driveType: 'hard', driveAmount: 0.45, driveTone: 0.6, ...slots(['env2', 'cutoff1', 0.35]),
  })),
  once('jetpack-cutout', 'Jetpack cut-out', 1.1, 0.55, noise('pink', {
    osc3Level: 0.35, osc3Wave: 'saw', filter1Type: 'lowpass', cutoff1: 0.48, env2Attack: 0.001, env2Decay: 0.45, rootNote: 45,
    fx1: 'drive', driveAmount: 0.35, ...slots(['env2', 'cutoff1', -0.1], ['env2', 'pitch', 0.3]),
  })),
  // ---- wind ----
  // two loops to be mixed by the game: the rumble is always there, the sand hiss comes with gusts and speed
  held('wind', 'Wind', 1.3, noise('brown', {
    filter1Type: 'lowpass', cutoff1: 0.3, reso1: 0.3, lfo1Shape: 'drift', lfo1Rate: 0.7, lfo2Shape: 'drift', lfo2Rate: 1.3,
    ...slots(['lfo1', 'cutoff1', 0.12], ['lfo2', 'volume', 0.35]),
  })),
  held('wind-sand', 'Wind with sand', 1.2, noise('pink', {
    filter1Type: 'bandpass', cutoff1: 0.62, reso1: 0.35, lfo1Shape: 'drift', lfo1Rate: 1.1, lfo2Shape: 'random', lfo2Rate: 23,
    ...slots(['lfo1', 'cutoff1', 0.1], ['lfo2', 'volume', 0.2]),
  })),
  // grains hitting the helmet: single high ticks at random moments, coming in little flurries
  held('wind-grit', 'Wind grit', 1.2, noise('crackle', {
    crackleRate: 35, filter1Type: 'highpass', cutoff1: 0.8, reso1: 0.2, lfo1Shape: 'drift', lfo1Rate: 1.7, ...slots(['lfo1', 'volume', 0.5]),
  })),
  // ---- soldier ----
  // a boot on gritty sand in two phases: the heel thuds (envelope 2), then the sole rolls off and crunches (envelope 3)
  ...[
    ['boot-sand-step', 'Boot on sand · step', 2.7, { env2Decay: 0.06, env3Decay: 0.11, crackleRate: 900, cutoff1: 0.64, knockLevel: 0.22, knockTone: 80, knockLength: 0.05, crunch: 0.5 }],
    ['boot-sand-land', 'Boot on sand · landing', 2, { env2Decay: 0.11, env3Decay: 0.2, crackleRate: 1100, cutoff1: 0.6, knockLevel: 0.5, knockTone: 65, knockLength: 0.11, crunch: 0.7 }],
  ].map(([id, label, outLevel, { crunch, ...values }]) => once(id, label, outLevel, 1.1, {
    rootNote: 48, env1Attack: 0.002, volume: 2, osc1Level: 0, noiseLevel: 0, noiseColor: 'crackle', filter1Type: 'bandpass', reso1: 0.05,
    env2Attack: 0.001, env3Attack: 0.09, ...values, ...slots(['env2', 'noiseLevel', 0.7], ['env3', 'noiseLevel', crunch]),
  })),
  // a change of magazine, one sound per movement; the game places them in its animation
  // the sleeve of a synthetic suit as the arm moves
  once('reload-rustle', 'Reload · suit rustle', 2.6, 0.3, noise('pink', {
    env1Attack: 0.07, filter1Type: 'bandpass', cutoff1: 0.68, reso1: 0.1, lfo1Shape: 'random', lfo1Rate: 28, lfo2Shape: 'drift', lfo2Rate: 7,
    ...slots(['lfo1', 'volume', 0.45], ['lfo2', 'cutoff1', 0.1]),
  })),
  // plastic dragged over plastic: it catches and slips
  once('reload-scrape', 'Reload · plastic scrape', 4, 0.5, noise('crackle', {
    volume: 2, crackleRate: 2000, env1Attack: 0.03, filter1Type: 'bandpass', cutoff1: 0.6, reso1: 0.4, lfo1Shape: 'random', lfo1Rate: 46, lfo2Shape: 'drift', lfo2Rate: 9,
    ...slots(['lfo1', 'volume', 0.5], ['lfo2', 'cutoff1', 0.08]),
  })),
  // the catch touches, then snaps in: dry knocks without a ringing pitch
  once('reload-click', 'Reload · catch click', 4, 0.045, noise('white', {
    filter1Type: 'bandpass', cutoff1: 0.66, reso1: 0.15, knockLevel: 0.25, knockTone: 420, knockLength: 0.008,
  })),
  once('reload-clack', 'Reload · magazine locks', 3.6, 0.08, noise('white', {
    filter1Type: 'bandpass', cutoff1: 0.56, reso1: 0.2, knockLevel: 0.8, knockTone: 190, knockLength: 0.022,
  })),
  once('reload', 'Reload click', 1.2, 0.2, {
    osc1Level: 0, noiseLevel: 0.2, filter1Type: 'off', bodyLevel: 1, bodyMaterial: 'bar', bodyDecay: 0.08, bodyHard: 1, bodyNoise: 0.9, rootNote: 84, env1Decay: 0.12,
  }),
];
