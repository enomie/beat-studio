// Ready sounds for acid, trance, goa, dubstep and drum & bass. As in presets.js: only values of the synth.
// Grouped by genre in the preset menu. Levels (outLevel) are matched by measurement.

import { slots } from '../synth2/params.js';

export const GENRES = [['acid', 'Acid'], ['trance', 'Trance'], ['goa', 'Goa / Psy'], ['dubstep', 'Dubstep'], ['dnb', 'Drum & Bass']];

const preset = (cat, id, label, octave, values) => ({ cat, id: `${cat}-${id}`, label, octave, values });
// ids of drums start with "drum-", role tells the rhythm patterns what they are
const drum = (cat, id, label, role, rootNote, values) => ({
  cat, id: `drum-${cat}-${id}`, label, role, octave: Math.max(0, Math.floor(rootNote / 12) - 2),
  values: { fixedPitch: 'yes', rootNote, noteEnd: 'rings on', env1Attack: 0.001, env1Sustain: 0, filter1Type: 'off', osc1Level: 0, ...values },
});

// the 303: mono with slides, envelope and touch open the filter
const acid = (values, env = 0.45, touch = 0.2, more = []) => ({
  voiceMode: 'mono', glide: 0.06, cutoff1: 0.28, reso1: 0.85, keytrack1: 0.3, env1Decay: 0.3, env1Sustain: 0.6, env1Release: 0.05, env2Decay: 0.18,
  velocitySense: 0.4, duck: 0.4, ...slots(['env2', 'cutoff1', env], ['velocity', 'cutoff1', touch], ...more), ...values,
});
// seven saws twice, the second an octave up
const supersaw = (values) => ({
  osc1Unison: 7, osc1Detune: 22, osc2Level: 0.7, osc2Unison: 7, osc2Detune: 28, osc2Octave: 1, duck: 0.45, ...values,
});
const psyBass = (values, env = 0.4) => ({
  voiceMode: 'mono', cutoff1: 0.22, reso1: 0.25, keytrack1: 0.5, env1Attack: 0.002, env1Decay: 0.16, env1Sustain: 0.35, env1Release: 0.02,
  env2Attack: 0.001, env2Decay: 0.07, velocitySense: 0.3, duck: 0.6, duckRelease: 0.12, ...slots(['env2', 'cutoff1', env]), ...values,
});
// a low bass with a sine an octave below, for wobbles and growls
const bassline = (values) => ({
  voiceMode: 'mono', glide: 0.05, osc3Level: 0.6, osc3Wave: 'sine', volume: 0.4, env1Attack: 0.01, env1Sustain: 1, env1Release: 0.06, velocitySense: 0.3, duck: 0.7, duckRelease: 0.18, ...values,
});

export const GENRE_PRESETS = [
  // ---- acid ----
  preset('acid', 'classic', '303 Classic', 2, acid({ fx1: 'drive', driveType: 'tube', driveAmount: 0.3, fx2: 'delay', delayMix: 0.12, delayFeedback: 0.45 })),
  preset('acid', 'dirty', '303 Distorted', 2, acid({ reso1: 0.9, fx1: 'drive', driveType: 'hard', driveAmount: 0.6, driveTone: 0.65, fx2: 'eq', eqLow: 4, eqMid: 2, fx3: 'compressor', fx4: 'delay', delayMix: 0.12 }, 0.5, 0.25)),
  preset('acid', 'square', '303 Square', 2, acid({ osc1Wave: 'pulse', osc1Width: 0.5, cutoff1: 0.3, fx1: 'drive', driveAmount: 0.45, fx2: 'delay', delayTime: '1/16', delayMix: 0.18 })),
  preset('acid', 'scream', '303 Screamer', 2, acid({ cutoff1: 0.42, reso1: 0.93, env2Decay: 0.35, fx1: 'drive', driveType: 'fuzz', driveAmount: 0.45, driveTone: 0.6, fx2: 'delay', delayPingpong: 'on', delayMix: 0.25, fx3: 'reverb', reverbMix: 0.12 }, 0.4)),
  preset('acid', 'rubber', 'Rubber acid', 1, acid({ glide: 0.11, cutoff1: 0.22, reso1: 0.75, env2Decay: 0.3, osc3Level: 0.5, osc3Wave: 'sine', fx1: 'drive', driveType: 'tube', driveAmount: 0.4 }, 0.38)),
  preset('acid', 'stab', 'Acid chord stab', 3, { osc1Unison: 3, osc1Detune: 14, osc2Level: 0.6, osc2Wave: 'pulse', cutoff1: 0.32, reso1: 0.65, env1Decay: 0.22, env1Sustain: 0, env2Decay: 0.14, fx1: 'drive', driveAmount: 0.25, fx2: 'delay', delayPingpong: 'on', delayMix: 0.3, ...slots(['env2', 'cutoff1', 0.42]) }),

  // ---- trance ----
  preset('trance', 'supersaw', 'Supersaw lead', 3, supersaw({ cutoff1: 0.82, env1Attack: 0.01, env1Sustain: 0.85, env1Release: 0.35, fx1: 'eq', eqLow: -4, eqHigh: 3, fx2: 'delay', delayPingpong: 'on', delayMix: 0.22, fx3: 'reverb', reverbMix: 0.25, reverbSize: 0.75 })),
  preset('trance', 'pluck', 'Trance pluck', 3, supersaw({ osc1Unison: 5, osc2Unison: 3, cutoff1: 0.34, reso1: 0.25, env1Decay: 0.3, env1Sustain: 0, env1Release: 0.2, env2Decay: 0.16, fx1: 'delay', delayPingpong: 'on', delayMix: 0.35, delayFeedback: 0.5, fx2: 'reverb', reverbMix: 0.22, ...slots(['env2', 'cutoff1', 0.48]) })),
  preset('trance', 'pad', 'Trance pad', 3, supersaw({ cutoff1: 0.56, env1Attack: 0.5, env1Sustain: 0.9, env1Release: 1.6, lfo1Rate: 0.15, lfo1Restart: 'no', fx1: 'chorus', fx2: 'reverb', reverbMix: 0.4, reverbSize: 0.85, ...slots(['lfo1', 'cutoff1', 0.1]) })),
  preset('trance', 'gate', 'Gated pad', 3, supersaw({ cutoff1: 0.66, env1Attack: 0.01, env1Sustain: 1, env1Release: 0.15, lfo1Shape: 'square', lfo1Sync: '1/16', lfo1Restart: 'no', fx1: 'delay', delayPingpong: 'on', delayMix: 0.25, fx2: 'reverb', reverbMix: 0.3, ...slots(['lfo1', 'volume', 0.7]) })),
  preset('trance', 'bass', 'Rolling bass', 1, psyBass({ cutoff1: 0.27, env1Sustain: 0.55, env1Decay: 0.2, osc3Level: 0.6, osc3Wave: 'sine', fx1: 'drive', driveType: 'tube', driveAmount: 0.25 }, 0.33)),
  preset('trance', 'stab', 'Anthem stab', 3, supersaw({ osc3Level: 0.5, osc3Octave: 0, osc3Semi: 7, cutoff1: 0.6, env1Decay: 0.45, env1Sustain: 0.2, env1Release: 0.3, env2Decay: 0.3, fx1: 'reverb', reverbMix: 0.28, ...slots(['env2', 'cutoff1', 0.25]) })),
  preset('trance', 'riser', 'Noise riser', 3, { volume: 1.6, osc1Level: 0, noiseLevel: 1, filter1Type: 'bandpass', cutoff1: 0.3, reso1: 0.55, env1Attack: 3, env1Sustain: 1, env1Release: 0.1, env2Attack: 4, env2Sustain: 1, fx1: 'flanger', flangerRate: 0.15, fx2: 'reverb', reverbMix: 0.35, ...slots(['env2', 'cutoff1', 0.5]) }),
  drum('trance', 'kick', 'Trance kick', 'kick', 33, { osc1Wave: 'sine', osc1Level: 1, env1Decay: 0.42, env2Attack: 0.001, env2Decay: 0.06, knockLevel: 0.35, knockTone: 900, knockLength: 0.012, fx1: 'drive', driveType: 'tube', driveAmount: 0.4, fx2: 'eq', eqLow: 4, eqMid: -4, eqMidFreq: 320, fx3: 'compressor', compAttack: 0.02, duckSource: 'on', ...slots(['env2', 'pitch', 0.72]) }),
  drum('trance', 'clap', 'Trance clap', 'clap', 60, { volume: 2, noiseLevel: 1, filter1Type: 'bandpass', cutoff1: 0.58, reso1: 0.2, env1Decay: 0.34, lfo1Shape: 'saw', lfo1Rate: 70, env2Attack: 0.001, env2Decay: 0.06, fx1: 'reverb', reverbMix: 0.3, reverbSize: 0.7, ...slots(['lfo1', 'volume', 0.2], ['env2', 'volume', 0.3]) }),
  drum('trance', 'hat', 'Offbeat open hat', 'open', 84, { noiseLevel: 1, filter1Type: 'highpass', cutoff1: 0.83, env1Decay: 0.24 }),

  // ---- goa / psytrance ----
  preset('goa', 'bass', 'Psy bass', 1, psyBass({ volume: 1.2, fx1: 'drive', driveType: 'tube', driveAmount: 0.4, fx2: 'compressor' })),
  preset('goa', 'fatbass', 'Psy bass fat', 1, psyBass({ osc2Level: 0.6, osc2Wave: 'pulse', osc2Fine: 6, osc3Level: 0.5, osc3Wave: 'sine', cutoff1: 0.24, fx1: 'drive', driveType: 'tube', driveAmount: 0.4, fx2: 'eq', eqLow: 3, eqMid: -3, eqMidFreq: 300, fx3: 'compressor' }, 0.38)),
  preset('goa', 'squelch', 'Goa squelch', 2, acid({ cutoff1: 0.34, reso1: 0.9, env2Decay: 0.12, lfo1Rate: 0.12, lfo1Restart: 'no', fx1: 'drive', driveAmount: 0.35, fx2: 'phaser', phaserRate: 0.2, phaserFeedback: 0.6, fx3: 'delay', delayPingpong: 'on', delayMix: 0.3, delayFeedback: 0.55 }, 0.45, 0.2, [['lfo1', 'cutoff1', 0.18]])),
  preset('goa', 'lead', 'Goa lead', 3, { voiceMode: 'mono', glide: 0.07, osc1Unison: 3, osc1Detune: 16, osc2Level: 0.7, osc2Wave: 'pulse', osc2Width: 0.3, osc2Semi: 7, cutoff1: 0.48, reso1: 0.6, env1Sustain: 0.7, env1Release: 0.15, env2Decay: 0.2, fx1: 'drive', driveAmount: 0.25, fx2: 'flanger', flangerRate: 0.18, fx3: 'delay', delayPingpong: 'on', delayMix: 0.35, delayFeedback: 0.55, fx4: 'reverb', reverbMix: 0.2, ...slots(['env2', 'cutoff1', 0.3]) }),
  preset('goa', 'alien', 'Alien FM', 3, { volume: 1.4, osc1Wave: 'sine', osc2Wave: 'sine', osc2Semi: 6, osc2Octave: 1, filter1Type: 'bandpass', cutoff1: 0.55, reso1: 0.35, env1Decay: 0.3, env1Sustain: 0.3, env2Decay: 0.25, lfo1Shape: 'random', lfo1Sync: '1/16', lfo2Rate: 0.3, lfo2Restart: 'no', fx1: 'delay', delayTime: '1/8T', delayPingpong: 'on', delayMix: 0.4, fx2: 'reverb', reverbMix: 0.2, ...slots(['env2', 'fm2to1', 0.8], ['lfo1', 'cutoff1', 0.25], ['lfo2', 'pan', 0.8]) }),
  preset('goa', 'zap', 'Psy zap', 3, { osc1Wave: 'saw', cutoff1: 0.7, reso1: 0.8, env1Decay: 0.18, env1Sustain: 0, env2Attack: 0.001, env2Decay: 0.09, noteEnd: 'rings on', fx1: 'delay', delayPingpong: 'on', delayTime: '1/8.', delayMix: 0.4, ...slots(['env2', 'pitch', 0.9], ['env2', 'cutoff1', 0.3]) }),
  preset('goa', 'atmos', 'Goa atmosphere', 3, { volume: 1.4, osc1Unison: 5, osc1Detune: 30, noiseLevel: 0.15, filter1Type: 'bandpass', cutoff1: 0.45, reso1: 0.55, env1Attack: 1.5, env1Sustain: 1, env1Release: 3, lfo1Rate: 0.11, lfo1Restart: 'no', lfo2Rate: 0.07, lfo2Restart: 'no', fx1: 'phaser', phaserRate: 0.09, phaserFeedback: 0.7, fx2: 'delay', delayPingpong: 'on', fx3: 'reverb', reverbMix: 0.45, reverbSize: 0.9, ...slots(['lfo1', 'cutoff1', 0.3], ['lfo2', 'pan', 0.6]) }),
  drum('goa', 'kick', 'Psy kick', 'kick', 31, { osc1Wave: 'sine', osc1Level: 1, env1Decay: 0.3, env2Attack: 0.001, env2Decay: 0.035, knockLevel: 0.4, knockTone: 1400, knockLength: 0.008, fx1: 'drive', driveType: 'tube', driveAmount: 0.45, fx2: 'eq', eqLow: 3, eqMid: -5, eqMidFreq: 300, fx3: 'compressor', compAttack: 0.02, duckSource: 'on', ...slots(['env2', 'pitch', 0.85]) }),
  drum('goa', 'hat', 'Psy hat', 'hat', 84, { noiseLevel: 1, filter1Type: 'highpass', cutoff1: 0.88, env1Decay: 0.06 }),

  // ---- dubstep ----
  preset('dubstep', 'wobble', 'Wobble 1/8', 1, bassline({ osc1Unison: 3, osc1Detune: 18, osc2Level: 0.7, osc2Wave: 'pulse', osc2Octave: -1, cutoff1: 0.42, reso1: 0.45, lfo1Sync: '1/8', fx1: 'drive', driveType: 'tube', driveAmount: 0.15, driveTone: 0.5, ...slots(['lfo1', 'cutoff1', 0.3]) })),
  preset('dubstep', 'wobbleslow', 'Wobble 1/4 fat', 1, bassline({ osc1Unison: 5, osc1Detune: 20, osc2Level: 0.8, osc2Semi: 7, osc2Octave: -1, cutoff1: 0.4, reso1: 0.45, lfo1Sync: '1/4', fx1: 'drive', driveType: 'soft', driveAmount: 0.18, driveTone: 0.5, fx2: 'chorus', chorusMix: 0.3, ...slots(['lfo1', 'cutoff1', 0.34]) })),
  preset('dubstep', 'talk', 'Talking bass', 1, bassline({ volume: 1, osc1Wave: 'saw', osc2Level: 0.7, osc2Wave: 'pulse', osc2Width: 0.25, filter1Type: 'vowel', cutoff1: 0.42, reso1: 0.45, lfo1Sync: '1/4', lfo1Shape: 'triangle', fx1: 'drive', driveType: 'tube', driveAmount: 0.2, driveTone: 0.55, fx3: 'eq', eqLow: 5, ...slots(['lfo1', 'vowel1', 0.8]) })),
  preset('dubstep', 'growl', 'Growl bass', 1, bassline({ osc1Wave: 'sine', osc2Wave: 'sine', osc2Octave: 1, fm2to1: 0.35, filter1Type: 'lowpass', cutoff1: 0.55, reso1: 0.5, lfo1Sync: '1/8T', fx1: 'drive', driveType: 'soft', driveAmount: 0.18, driveTone: 0.55, fx2: 'phaser', phaserRate: 0.5, ...slots(['lfo1', 'fm2to1', 0.4], ['lfo1', 'cutoff1', 0.2]) })),
  preset('dubstep', 'screech', 'Screech', 2, bassline({ osc3Level: 0, osc1Wave: 'saw', osc2Wave: 'sine', osc2Semi: 7, osc2Octave: 1, fm2to1: 0.45, cutoff1: 0.6, reso1: 0.65, lfo1Sync: '1/16', lfo2Rate: 0.5, fx1: 'drive', driveType: 'tube', driveAmount: 0.2, driveTone: 0.45, fx2: 'delay', delayMix: 0.15, ...slots(['lfo1', 'cutoff1', 0.25], ['lfo2', 'pitch', 0.12]) })),
  preset('dubstep', 'sub', 'Sub drop', 1, { voiceMode: 'mono', glide: 0.15, osc1Wave: 'sine', osc1Level: 1, filter1Type: 'off', env1Sustain: 0.9, env1Release: 0.2, env2Attack: 0.001, env2Decay: 0.5, fx1: 'drive', driveType: 'tube', driveAmount: 0.15, duck: 0.7, ...slots(['env2', 'pitch', 0.45]) }),
  preset('dubstep', 'stab', 'Dub chord', 3, { osc1Unison: 3, osc1Detune: 12, osc2Level: 0.6, osc2Semi: 7, cutoff1: 0.36, reso1: 0.3, env1Decay: 0.25, env1Sustain: 0, env2Decay: 0.2, fx1: 'delay', delayTime: '1/8.', delayFeedback: 0.65, delayMix: 0.45, delayPingpong: 'on', fx2: 'reverb', reverbMix: 0.3, ...slots(['env2', 'cutoff1', 0.3]) }),
  drum('dubstep', 'kick', 'Dubstep kick', 'kick', 31, { osc1Wave: 'sine', osc1Level: 1, env1Decay: 0.6, env2Attack: 0.001, env2Decay: 0.08, knockLevel: 0.45, knockTone: 500, knockLength: 0.015, fx1: 'drive', driveType: 'tube', driveAmount: 0.55, fx2: 'eq', eqLow: 5, eqMid: -4, eqMidFreq: 350, fx3: 'compressor', compAttack: 0.025, duckSource: 'on', ...slots(['env2', 'pitch', 0.68]) }),
  drum('dubstep', 'snare', 'Dubstep snare', 'snare', 54, { osc1Wave: 'triangle', osc1Level: 0.8, bodyLevel: 0.5, bodyMaterial: 'skin', bodyDecay: 0.4, noiseLevel: 0.8, filter1Type: 'highpass', cutoff1: 0.26, env1Decay: 0.42, env2Attack: 0.001, env2Decay: 0.05, knockLevel: 0.7, knockTone: 210, knockLength: 0.08, fx1: 'drive', driveType: 'tube', driveAmount: 0.4, fx2: 'compressor', fx3: 'reverb', reverbMix: 0.28, reverbSize: 0.65, ...slots(['env2', 'pitch', 0.4]) }),

  // ---- drum & bass ----
  preset('dnb', 'reese', 'Reese bass', 1, bassline({ glide: 0.08, osc1Unison: 3, osc1Detune: 24, osc2Level: 0.8, osc2Fine: -18, cutoff1: 0.36, reso1: 0.25, lfo1Rate: 0.3, lfo1Restart: 'no', fx1: 'chorus', chorusMix: 0.35, fx2: 'drive', driveType: 'tube', driveAmount: 0.15, driveTone: 0.5, ...slots(['lfo1', 'cutoff1', 0.12]) })),
  preset('dnb', 'neuro', 'Neuro bass', 1, bassline({ volume: 0.25, osc1Unison: 3, osc1Detune: 20, osc2Level: 0.8, osc2Wave: 'pulse', osc2Width: 0.3, fm2to1: 0.15, cutoff1: 0.5, reso1: 0.45, filter2Type: 'notch', cutoff2: 0.45, reso2: 0.3, lfo1Sync: '1/4', lfo2Sync: '1/8', lfo2Shape: 'triangle', fx1: 'drive', driveType: 'soft', driveAmount: 0.18, driveTone: 0.5, fx2: 'phaser', phaserRate: 0.3, phaserFeedback: 0.6, ...slots(['lfo1', 'cutoff1', 0.22], ['lfo2', 'cutoff2', 0.3]) })),
  preset('dnb', 'jumpup', 'Jump-up wobble', 1, bassline({ osc1Wave: 'pulse', osc1Width: 0.5, osc2Level: 0.7, osc2Octave: 1, cutoff1: 0.38, reso1: 0.5, lfo1Sync: '1/8T', lfo1Shape: 'saw', fx1: 'drive', driveType: 'soft', driveAmount: 0.15, driveTone: 0.45, ...slots(['lfo1', 'cutoff1', 0.35]) })),
  preset('dnb', 'sub', 'Liquid sub', 1, { voiceMode: 'mono', glide: 0.09, osc1Wave: 'sine', osc1Level: 1, osc2Level: 0.15, osc2Wave: 'triangle', osc2Octave: 1, filter1Type: 'off', env1Sustain: 1, env1Release: 0.1, duck: 0.6 }),
  preset('dnb', 'pad', 'Liquid pad', 3, { osc1Unison: 5, osc1Detune: 14, osc2Level: 0.5, osc2Wave: 'triangle', osc2Octave: 1, cutoff1: 0.48, env1Attack: 0.8, env1Sustain: 0.9, env1Release: 2, lfo1Rate: 0.2, lfo1Restart: 'no', fx1: 'chorus', fx2: 'reverb', reverbMix: 0.45, reverbSize: 0.85, duck: 0.3, ...slots(['lfo1', 'cutoff1', 0.1]) }),
  preset('dnb', 'hoover', 'Hoover', 2, { voiceMode: 'mono', glide: 0.12, osc1Wave: 'pulse', osc1Unison: 5, osc1Detune: 35, osc2Level: 0.8, osc2Unison: 3, osc2Octave: -1, cutoff1: 0.68, reso1: 0.2, env1Attack: 0.02, env1Sustain: 1, env1Release: 0.2, env2Attack: 0.001, env2Decay: 0.18, lfo1Rate: 6, fx1: 'chorus', chorusDepth: 1.8, fx2: 'drive', driveAmount: 0.3, fx3: 'reverb', reverbMix: 0.15, ...slots(['env2', 'pitch', -0.35], ['lfo1', 'osc1Width', 0.5]) }),
  drum('dnb', 'kick', 'DnB kick', 'kick', 36, { osc1Wave: 'sine', osc1Level: 1, env1Decay: 0.26, env2Attack: 0.001, env2Decay: 0.05, knockLevel: 0.55, knockTone: 800, knockLength: 0.012, fx1: 'drive', driveType: 'tube', driveAmount: 0.45, fx2: 'eq', eqLow: 3, eqMid: -3, eqMidFreq: 400, fx3: 'compressor', compAttack: 0.02, duckSource: 'on', ...slots(['env2', 'pitch', 0.7]) }),
  drum('dnb', 'snare', 'DnB snare', 'snare', 57, { osc1Wave: 'triangle', osc1Level: 0.9, noiseLevel: 0.7, filter1Type: 'highpass', cutoff1: 0.3, env1Decay: 0.24, env2Attack: 0.001, env2Decay: 0.03, knockLevel: 0.6, knockTone: 240, knockLength: 0.05, fx1: 'drive', driveType: 'hard', driveAmount: 0.3, fx2: 'eq', eqMid: 3, eqMidFreq: 3500, eqHigh: 3, fx3: 'compressor', compAttack: 0.012, fx4: 'reverb', reverbMix: 0.1, reverbSize: 0.3, ...slots(['env2', 'pitch', 0.35]) }),
  drum('dnb', 'hat', 'DnB hat', 'hat', 84, { noiseLevel: 0.7, bodyLevel: 0.6, bodyMaterial: 'cymbal', bodyPartials: 48, bodyDecay: 0.1, bodyBright: 1, bodyDamp: 0.02, filter1Type: 'highpass', cutoff1: 0.8, env1Decay: 0.05 }),
];

// level after effects (the instrument volume), where it differs from 1
const LEVEL = {
  'dnb-neuro': 1.5, 'dnb-reese': 2.1, 'dubstep-growl': 1.6, 'dubstep-wobble': 1.5, 'acid-classic': 0.85, 'acid-dirty': 0.6, 'acid-square': 0.6, 'acid-scream': 0.65, 'acid-rubber': 0.7, 'acid-stab': 1.6, 'trance-pluck': 1.8, 'trance-pad': 0.65, 'trance-gate': 0.55, 'trance-bass': 1.5, 'trance-stab': 1.6, 'drum-trance-kick': 1.35, 'drum-trance-clap': 1.8, 'drum-trance-hat': 0.7, 'goa-bass': 1.8, 'goa-squelch': 0.6, 'goa-lead': 0.55, 'goa-alien': 2.2, 'goa-zap': 1.4, 'goa-atmos': 1.8, 'drum-goa-kick': 1.35, 'dubstep-wobbleslow': 1.5, 'dubstep-talk': 2.4, 'dubstep-screech': 1.4, 'dubstep-sub': 1.6, 'dubstep-stab': 2, 'drum-dubstep-kick': 1.35, 'drum-dubstep-snare': 1.2, 'dnb-jumpup': 1.4, 'dnb-sub': 1.6, 'dnb-pad': 0.7, 'dnb-hoover': 0.7, 'drum-dnb-kick': 1.35, 'drum-dnb-snare': 1.2, 'drum-dnb-hat': 0.8,
};
for (const p of GENRE_PRESETS) if (p.id in LEVEL) p.values.outLevel = LEVEL[p.id];
