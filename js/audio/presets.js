// Ready sounds. Every one is only a set of controls of the synth, no special models.
// values = what differs from the defaults (js/synth2/params.js).

import { slots } from '../synth2/params.js';
import { DRUM_FITS } from './drumfits.js';
import { GENRES, GENRE_PRESETS } from './genrepresets.js';

export const CATEGORIES = [...GENRES, ['synth', 'Synths'], ['keys', 'Keys & mallets'], ['guitar', 'Strings & guitars'], ['drums', 'Drums'], ['fx', 'Voices & FX']];

const preset = (cat, id, label, octave, values) => ({ cat, id, label, octave, values });

// a drum sounds at its own pitch and rings out however short the note is
const drum = (id, label, rootNote, values) => preset('drums', `drum-${id}`, label, Math.max(0, Math.floor(rootNote / 12) - 2), {
  fixedPitch: 'yes', rootNote, noteEnd: 'rings on', env1Attack: 0.001, env1Sustain: 1, filter1Type: 'off', osc1Level: 0, ...values,
});
const body = (material, decay, values) => ({ bodyLevel: 1, bodyMaterial: material, bodyDecay: decay, ...values });
// noise and oscillators that die away by themselves
const shot = (decay) => ({ env1Sustain: 0, env1Decay: decay });
const cymbal = (decay, values) => body('cymbal', decay, {
  bodyPartials: 64, bodyDamp: 0.02, bodyBright: 1, bodyHard: 0.95, bodyNoise: 0.6, filter1Type: 'highpass', cutoff1: 0.4, ...values,
});
const tom = (id, label, note) => drum(id, label, note, {
  ...body('skin', 0.6, { bodyDamp: 0.5, bodyNoise: 0.7 }), env2Attack: 0.001, env2Decay: 0.09, volume: 1, ...slots(['env2', 'pitch', 0.3]),
});
const guitar = {
  osc1Level: 0, stringLevel: 1, filter1Type: 'off', env1Sustain: 1,
};

// one shot of a firearm: a driven noise burst with a knock. The machine gun is the one of the song Explosion Test
export const MG_SHOT = {
  osc1Level: 0, noiseLevel: 1, env1Attack: 0.001, env1Decay: 0.09, filter1Type: 'lowpass', cutoff1: 0.74, knockLevel: 0.8, knockTone: 140, knockLength: 0.03,
  fx1: 'drive', driveType: 'hard', driveAmount: 0.45, driveTone: 0.8,
  fx2: 'delay', delayTime: '1/8', delayMix: 0, delayFeedback: 0.3, delayTone: 0.3, fx3: 'reverb', reverbMix: 0.08, reverbSize: 0.35, reverbDamp: 0.6,
};
// a single shot: sharper and drier than the machine gun, with a lower, longer knock and a little tail
const PISTOL_SHOT = {
  ...MG_SHOT, env1Decay: 0.14, cutoff1: 0.82, knockLevel: 1, knockTone: 110, knockLength: 0.05, driveAmount: 0.55, reverbMix: 0.14, reverbSize: 0.5,
};
const firearm = (id, label, outLevel, values) => preset('fx', id, label, 3, {
  fixedPitch: 'yes', rootNote: 58, noteEnd: 'rings on', env1Sustain: 0, volume: 1, velocitySense: 0.8, outLevel, ...values,
});

export const SYNTH_PRESETS = [
  ...GENRE_PRESETS,
  preset('synth', 'lead', 'Lead', 3, { osc2Level: 0.5, osc2Fine: 8, cutoff1: 0.7 }),
  preset('synth', 'vibrato', 'Vibrato lead', 3, { osc2Level: 0.6, osc2Fine: 9, cutoff1: 0.65, reso1: 0.25, lfo1Fade: 0.6, ...slots(['lfo1', 'pitch', 0.09]) }),
  preset('synth', 'bass', 'Bass', 1, { osc3Level: 0.6, osc3Wave: 'sine', cutoff1: 0.3, reso1: 0.3, env1Sustain: 0.8, env2Decay: 0.25, ...slots(['env2', 'cutoff1', 0.3]) }),
  preset('synth', 'wobble', 'Wobble bass', 1, { osc3Level: 0.7, osc3Wave: 'sine', cutoff1: 0.3, reso1: 0.6, env1Sustain: 1, lfo1Sync: '1/8', ...slots(['lfo1', 'cutoff1', 0.35]) }),
  preset('synth', 'acid', 'Acid', 2, { voiceMode: 'mono', glide: 0.06, cutoff1: 0.28, reso1: 0.85, env2Decay: 0.18, fx1: 'drive', driveAmount: 0.3, ...slots(['env2', 'cutoff1', 0.45]) }),
  preset('synth', 'pad', 'Pad', 3, { osc1Unison: 5, osc1Detune: 18, osc2Level: 0.5, osc2Octave: 1, cutoff1: 0.55, env1Attack: 0.6, env1Release: 1.2, fx1: 'chorus', fx2: 'reverb', reverbMix: 0.35 }),
  preset('synth', 'echo', 'Echo lead', 3, { osc1Wave: 'pulse', osc1Width: 0.3, cutoff1: 0.6, fx1: 'chorus', fx2: 'delay', delayPingpong: 'on', fx3: 'reverb' }),
  preset('synth', 'pluck', 'Pluck', 3, { env1Sustain: 0, env1Decay: 0.35, cutoff1: 0.35, env2Decay: 0.2, ...slots(['env2', 'cutoff1', 0.4]) }),

  preset('keys', 'grand', 'Grand piano', 3, {
    osc1Level: 0, bodyLevel: 1, bodyMaterial: 'string', bodyPartials: 32, bodyDecay: 4, bodyDamp: 0.09, bodyBright: 0.5, bodyHard: 0.8, bodyNoise: 0.2,
    bodyStiff: 0.36, bodyPos: 0.122, bodyChorus: 1.1, bodyAfter: 0.3, bodyKeyDecay: 1, bodyFelt: 1, bodyBoard: 1, bodyLive: 0.6, bodyWidth: 0.9,
    knockLevel: 0.6, knockTone: 120, knockLength: 0.1, brightLow: -8, brightMid: 4,
    filter1Type: 'off', env1Attack: 0.003, env1Decay: 1, env1Sustain: 0.7, env1Release: 0.3, velocitySense: 0.8, volume: 0.35, outLevel: 1.5, fx1: 'resonance', resonanceMix: 0.2, resonanceDecay: 3, fx2: 'reverb', reverbMix: 0.08, reverbSize: 0.7,
  }),
  preset('keys', 'keys', 'E-piano', 3, { osc1Wave: 'sine', osc2Wave: 'sine', osc2Octave: 1, fm2to1: 0.25, filter1Type: 'off', env1Decay: 1.5, env1Sustain: 0.2, env2Decay: 0.4, fx1: 'chorus', ...slots(['env2', 'fm2to1', 0.2]) }),
  preset('keys', 'bell', 'FM bell', 4, { osc1Wave: 'sine', osc2Wave: 'sine', osc2Semi: 7, osc2Octave: 1, filter1Type: 'off', env1Decay: 2.5, env1Sustain: 0, env1Release: 1.5, env2Decay: 1.2, ...slots(['env2', 'fm2to1', 0.7]) }),
  preset('keys', 'marimba', 'Marimba', 3, { osc1Level: 0, ...body('wood', 1.4, { bodyHard: 0.35, bodyPartials: 6 }), filter1Type: 'off', env1Sustain: 1, noteEnd: 'rings on', volume: 1 }),

  preset('guitar', 'guitar', 'Plucked guitar', 2, { ...guitar, stringDecay: 4, stringBright: 0.65, env1Release: 0.15, volume: 0.9 }),
  preset('guitar', 'rock', 'Rock guitar', 2, { ...guitar, stringDecay: 7, stringBright: 0.65, env1Release: 0.12, volume: 0.9, fx1: 'amp', ampGain: 0.6, ampMid: 2, fx2: 'cabinet', fx3: 'reverb', reverbMix: 0.12, reverbSize: 0.4 }),
  preset('guitar', 'feedback', 'Feedback guitar', 2, {
    ...guitar, stringDecay: 8, env1Release: 0.25, volume: 0.9, fx1: 'amp', ampGain: 0.75, fx2: 'cabinet', fx3: 'reverb', reverbMix: 0.15,
    fbAmount: 0.7, fbHarmonic: 2, fbSwell: 1.2, lfo1Rate: 5.5, lfo1Fade: 1.5, ...slots(['lfo1', 'pitch', 0.07]),
  }),
  preset('guitar', 'strings', 'Bowed string', 3, {
    osc1Level: 0, stringLevel: 1, stringExcite: 'bow', stringBright: 0.6, stringPos: 0.13, stringHard: 0.5, stringDecay: 6, filter1Type: 'off',
    env1Attack: 0.12, env1Sustain: 0.8, env1Release: 0.2, lfo1Fade: 0.8, volume: 0.9, ...slots(['lfo1', 'pitch', 0.07]),
  }),
  // double bass: the same string, plucked or bowed. "strike" for the pluck: the noise of "pluck" left the fundamental
  // far below the overtones, and the notes sounded an octave high
  preset('guitar', 'kontrabass', 'Kontrabass (pizzicato)', 1, {
    ...guitar, stringExcite: 'strike', stringDecay: 3.5, stringBright: 0.35, stringPos: 0.25, stringHard: 0.6, env1Release: 0.12,
    knockLevel: 0.25, knockTone: 90, knockLength: 0.04, volume: 1.1,
    fx1: 'eq', eqLow: 3, eqMid: 2, eqMidFreq: 220, fx2: 'reverb', reverbMix: 0.06, reverbSize: 0.4,
    ...slots(['velocity', 'stringHard', 0.25]),
  }),
  preset('guitar', 'kontrabassarco', 'Kontrabass (arco)', 1, {
    osc1Level: 0, stringLevel: 1, stringExcite: 'bow', stringBright: 0.45, stringPos: 0.12, stringHard: 0.55, stringDecay: 5, filter1Type: 'off',
    env1Attack: 0.14, env1Sustain: 0.8, env1Release: 0.18, lfo1Rate: 4.8, lfo1Fade: 1.2, volume: 0.75,
    fx1: 'eq', eqLow: 3, eqMid: 2, eqMidFreq: 250, fx2: 'reverb', reverbMix: 0.08, reverbSize: 0.45,
    ...slots(['lfo1', 'pitch', 0.06]),
  }),

  drum('kick', 'Kick', 33, { osc1Wave: 'sine', osc1Level: 1, ...shot(0.45), env2Attack: 0.001, env2Decay: 0.07, volume: 1.2, duckSource: 'on', ...slots(['env2', 'pitch', 0.75]) }),
  drum('boom', 'Boom (808)', 31, { osc1Wave: 'sine', osc1Level: 1, ...shot(2), env2Attack: 0.001, env2Decay: 0.09, fx1: 'drive', driveAmount: 0.15, volume: 1.1, ...slots(['env2', 'pitch', 0.55]) }),
  drum('snare', 'Snare', 55, { ...body('skin', 0.25, { bodyDamp: 0.3, bodyNoise: 0.5 }), noiseLevel: 0.7, filter1Type: 'highpass', cutoff1: 0.3, ...shot(0.22), volume: 1.2 }),
  drum('clap', 'Clap', 60, { noiseLevel: 1, filter1Type: 'bandpass', cutoff1: 0.57, reso1: 0.25, ...shot(0.3), lfo1Shape: 'saw', lfo1Rate: 70, env2Attack: 0.001, env2Decay: 0.05, volume: 2, ...slots(['lfo1', 'volume', 0.2], ['env2', 'volume', 0.3]) }),
  drum('rim', 'Rimshot', 72, { ...body('wood', 0.09, { bodyHard: 1, bodyNoise: 0.8, bodyPartials: 6 }), volume: 1 }),
  drum('hihat', 'Hi-hat', 84, { noiseLevel: 0.6, ...cymbal(0.12, { cutoff1: 0.75 }), ...shot(0.07), volume: 0.8 }),
  drum('pedalhat', 'Pedal hi-hat', 84, { noiseLevel: 0.4, ...cymbal(0.08, { cutoff1: 0.7 }), ...shot(0.05), volume: 0.6 }),
  drum('openhat', 'Open hi-hat', 84, { noiseLevel: 0.6, ...cymbal(0.8, { cutoff1: 0.72 }), ...shot(0.45), volume: 0.8 }),
  drum('crash', 'Crash', 72, { noiseLevel: 0.5, ...cymbal(3, { bodyDamp: 0.04 }), ...shot(2.2), volume: 0.9 }),
  drum('ride', 'Ride', 74, { ...cymbal(6), volume: 0.8 }),
  tom('tomhigh', 'Tom high', 52),
  tom('tommid', 'Tom mid', 47),
  tom('tomlow', 'Tom low', 41),
  drum('cowbell', 'Cowbell', 73, { osc1Wave: 'pulse', osc1Level: 0.7, osc2Wave: 'pulse', osc2Level: 0.7, osc2Semi: 7, osc2Fine: -18, filter1Type: 'bandpass', cutoff1: 0.55, reso1: 0.3, ...shot(0.35), volume: 1.2 }),

  preset('fx', 'voice', 'Voice "ah-oh"', 3, { filter1Type: 'vowel', cutoff1: 0.5, reso1: 0.3, env1Attack: 0.08, env2Attack: 0.6, env2Sustain: 1, lfo1Fade: 0.5, volume: 1.4, ...slots(['env2', 'vowel1', 0.75], ['lfo1', 'pitch', 0.08]) }),
  preset('fx', 'growl', 'Growl', 2, {
    osc1Wave: 'pulse', osc1Width: 0.2, osc1Octave: -2, noiseLevel: 0.12, filter1Type: 'vowel', reso1: 0.3, cutoff1: 0.3, volume: 1,
    env1Attack: 0.4, env1Sustain: 1, env1Release: 0.8, env2Attack: 1.2, env2Decay: 2, lfo1Shape: 'random', lfo1Rate: 27, lfo2Shape: 'drift', lfo2Rate: 7,
    ...slots(['env2', 'vowel1', 0.6], ['lfo1', 'volume', 0.35], ['lfo2', 'pitch', 0.12], ['env2', 'pitch', 0.2]),
  }),
  preset('fx', 'flyby', 'Fly-by', 3, {
    osc1Unison: 3, osc1Detune: 40, noiseLevel: 0.5, cutoff1: 0.35, env1Attack: 2, env1Decay: 2.4, env1Sustain: 0, env1Release: 1,
    env2Attack: 2.2, env2Decay: 1, env3Attack: 4, lfo1Shape: 'square', lfo1Rate: 17,
    ...slots(['env2', 'cutoff1', 0.45], ['env3', 'pitch', -0.45], ['env3', 'pan', 1], ['lfo1', 'volume', 0.3]),
  }),
  firearm('pistol', 'Pistol', 1.3, PISTOL_SHOT),
  firearm('mg', 'Machine gun', 1.4, MG_SHOT),
  preset('fx', 'laser', 'Laser', 4, { osc1Wave: 'sine', osc2Wave: 'sine', osc2Semi: 7, fm2to1: 0.4, filter1Type: 'off', noteEnd: 'rings on', ...shot(0.35), env2Attack: 0.001, env2Decay: 0.12, fx1: 'delay', ...slots(['env2', 'pitch', 0.85]) }),

  // the other drums of the drumkits, only values as well
  ...DRUM_FITS.map(([id, label, values]) => preset('drums', `drum-${id}`, label, Math.max(0, Math.floor(values.rootNote / 12) - 2), values)),
];

// menu group of a drum, by its id
const KINDS = [['Kicks', /kick|boom|bass808/], ['Snares & rims', /snare|rim|brushtap|brushslap|brushswirl|besen/], ['Claps & snaps', /clap|snap/],
  ['Hi-hats', /hat/], ['Cymbals', /crash|ride|splash/], ['Toms', /tom(?!bourine)/], ['Percussion', /./]];
for (const p of SYNTH_PRESETS) if (p.cat === 'drums') p.group = KINDS.find(([, id]) => id.test(p.id))[0];
