// Parameters of the new synth. One flat object per sound; the lab page builds its controls from this.

import { FX_SLOTS, FX_TYPES, DRIVES } from './effects.js';

export const LFO_COUNT = 4;
export const ENV_COUNT = 4; // envelope 1 is always the volume
export const SLOT_COUNT = 12;

const range = (id, label, min, max, value, step = 0.01, unit = '') => ({ id, label, type: 'range', min, max, value, step, unit });
const select = (id, label, options, value) => ({ id, label, type: 'select', options, value });
const each = (count, fn) => Array.from({ length: count }, (_, i) => fn(i + 1));

export const WAVES = ['sine', 'triangle', 'saw', 'pulse', 'drawn'];
export const FX_ORDER = Array.from({ length: FX_SLOTS }, (_, i) => `fx${i + 1}`);
export const LFO_SHAPES = ['sine', 'triangle', 'saw', 'square', 'random', 'drift', 'drawn'];
export const FILTERS = ['off', 'lowpass', 'highpass', 'bandpass', 'notch', 'vowel'];
export const DIVISIONS = { '1/1': 4, '1/2': 2, '1/4': 1, '1/8.': 0.75, '1/8': 0.5, '1/8T': 1 / 3, '1/16': 0.25 };
export const SYNCS = ['free', '1/1', '1/2', '1/4', '1/8', '1/8T', '1/16'];

export const SOURCES = ['off', ...each(LFO_COUNT, (n) => `lfo${n}`), ...each(ENV_COUNT, (n) => `env${n}`), 'velocity', 'key', 'random'];

// What can be modulated: how far amount 1 reaches, in the unit of the parameter ("pitch" in semitones).
export const TARGETS = {
  off: 0, pitch: 48,
  osc1Pitch: 48, osc2Pitch: 48, osc3Pitch: 48,
  osc1Level: 1, osc2Level: 1, osc3Level: 1, noiseLevel: 1,
  osc1Width: 0.45, osc2Width: 0.45, osc3Width: 0.45,
  fm2to1: 1, fm3to2: 1, ring: 1,
  cutoff1: 1, reso1: 1, vowel1: 1, cutoff2: 1, reso2: 1, vowel2: 1,
  pan: 1, volume: 1,
  driveAmount: 1, ampGain: 1, chorusMix: 1, flangerMix: 1, delayMix: 1, reverbMix: 1, eqMidFreq: 1, fbAmount: 1,
  stringLevel: 1, stringHard: 1, stringStiff: 1, bodyLevel: 1, bodySpread: 0.5,
  lfo1Rate: 4, lfo2Rate: 4, lfo3Rate: 4, lfo4Rate: 4, // in octaves
};

// a field to draw the wave of the select "of"; the value is the drawing as text
const draw = (id, of) => ({ id, label: 'Draw', type: 'draw', of, value: '' });

const osc = (n, level, octave) => ({
  id: `osc${n}`, title: `Oscillator ${n}`, column: 'Sources',
  controls: [
    select(`osc${n}Wave`, 'Wave', WAVES, 'saw'),
    draw(`osc${n}Draw`, `osc${n}Wave`),
    range(`osc${n}Level`, 'Level', 0, 1, level),
    range(`osc${n}Octave`, 'Octave', -3, 3, octave, 1),
    range(`osc${n}Semi`, 'Semitone', -12, 12, 0, 1),
    range(`osc${n}Fine`, 'Fine', -50, 50, 0, 1, ' ct'),
    range(`osc${n}Width`, 'Width', 0.05, 0.5, 0.5),
    range(`osc${n}Unison`, 'Voices', 1, 7, 1, 1),
    range(`osc${n}Detune`, 'Detune', 0, 50, 12, 1, ' ct'),
  ],
});

const filter = (n, type, cutoff) => ({
  id: `filter${n}`, title: `Filter ${n}`, column: 'Filters',
  controls: [
    select(`filter${n}Type`, 'Type', FILTERS, type),
    range(`cutoff${n}`, 'Cutoff', 0, 1, cutoff),
    range(`reso${n}`, 'Resonance', 0, 1, 0.1),
    range(`vowel${n}`, 'Vowel A E I O U', 0, 1, 0),
    select(`throat${n}`, 'Throat (vowel)', ['simple', 'bass', 'tenor', 'alto', 'soprano'], 'simple'),
    range(`keytrack${n}`, 'Follows pitch', 0, 1, 0),
    // how the two filters are wired belongs to the second one
    ...(n === 2 ? [select('routing', 'Filters', ['serial', 'parallel'], 'serial')] : []),
  ],
});

const envelope = (n) => ({
  id: `env${n}`, title: n === 1 ? 'Envelope 1 (volume)' : `Envelope ${n}`, column: 'Modulation',
  controls: [
    range(`env${n}Attack`, 'Attack', 0.001, 4, n === 1 ? 0.005 : 0.01, 0.001, ' s'),
    range(`env${n}Decay`, 'Decay', 0.001, 6, 0.3, 0.001, ' s'),
    range(`env${n}Sustain`, 'Sustain', 0, 1, n === 1 ? 0.7 : 0),
    range(`env${n}Release`, 'Release', 0.001, 6, 0.2, 0.001, ' s'),
    ...(n === 1 ? [select('noteEnd', 'Key released', ['damps', 'rings on'], 'damps')] : []),
  ],
});

const lfo = (n) => ({
  id: `lfo${n}`, title: `LFO ${n}`, column: 'LFOs',
  controls: [
    select(`lfo${n}Shape`, 'Shape', LFO_SHAPES, 'sine'),
    draw(`lfo${n}Draw`, `lfo${n}Shape`),
    select(`lfo${n}Sync`, 'Tempo', SYNCS, 'free'),
    range(`lfo${n}Rate`, 'Rate', 0.05, 80, [5, 1, 0.25, 12][n - 1], 0.05, ' Hz'),
    range(`lfo${n}Fade`, 'Fade in', 0, 4, 0, 0.05, ' s'),
    select(`lfo${n}Restart`, 'Restarts with each note', ['yes', 'no'], 'yes'),
  ],
});

export const GROUPS = [
  osc(1, 0.8, 0), osc(2, 0, 0), osc(3, 0, -1),
  {
    id: 'mix', title: 'Noise, FM, ring', column: 'Sources',
    controls: [
      range('noiseLevel', 'Noise', 0, 1, 0),
      select('noiseColor', 'Noise colour', ['white', 'pink', 'brown', 'crackle'], 'white'),
      range('crackleRate', 'Crackles per second', 2, 2000, 80, 1),
      range('fm2to1', 'FM: osc 2 → 1', 0, 1, 0),
      range('fm3to2', 'FM: osc 3 → 2', 0, 1, 0),
      range('ring', 'Ring: osc 1 × 2', 0, 1, 0),
      select('sync', 'Osc 1 restarts osc 2', ['off', 'on'], 'off'),
    ],
  },
  {
    id: 'string', title: 'String', column: 'Resonators',
    controls: [
      range('stringLevel', 'Level', 0, 1, 0),
      select('stringExcite', 'Played by', ['pluck', 'strike', 'bow', 'input'], 'pluck'),
      range('stringDecay', 'Rings for', 0.1, 20, 3, 0.1, ' s'),
      range('stringBright', 'Brightness', 0, 1, 0.6),
      range('stringPos', 'Position', 0.03, 0.5, 0.18),
      range('stringHard', 'Hardness / bow pressure', 0, 1, 0.6),
      range('stringStiff', 'Stiffness', 0, 1, 0),
      range('stringCount', 'Strings', 1, 3, 1, 1),
      range('stringDetune', 'Detune', 0, 15, 2, 0.1, ' ct'),
    ],
  },
  {
    id: 'body', title: 'Body', column: 'Resonators',
    controls: [
      range('bodyLevel', 'Level', 0, 1, 0),
      select('bodyMaterial', 'Material', ['wood', 'bar', 'skin', 'bell', 'cymbal', 'string'], 'wood'),
      range('bodyPartials', 'Partials', 1, 64, 16, 1),
      range('bodyDecay', 'Rings for', 0.05, 12, 1, 0.05, ' s'),
      range('bodyDamp', 'High damping', 0, 1, 0.3),
      range('bodyBright', 'Brightness', 0, 1, 0.5),
      range('bodySpread', 'Stretch', -0.5, 0.5, 0),
      range('bodyStiff', 'Stiffness', 0, 1, 0),
      range('bodyPos', 'Hit position (0 = all)', 0, 0.5, 0),
      range('bodyChorus', 'Strings out of tune', 0, 5, 0, 0.05, ' ct'),
      range('bodyAfter', 'Long after ring', 0, 0.7, 0),
      range('bodyKeyDecay', 'High notes die sooner', 0, 1, 0),
      range('bodyFelt', 'Felt (touch → brightness)', 0, 1, 0),
      range('bodyBoard', 'Soundboard', 0, 1, 0),
      range('bodyLive', 'Liveliness (uneven partials)', 0, 1, 0),
      range('bodyWidth', 'Width (partials in stereo)', 0, 1, 0),
      range('bodyHard', 'Mallet hardness', 0, 1, 0.6),
      range('bodyNoise', 'Mallet noise', 0, 1, 0.2),
      range('bodyFeed', 'Oscillators feed it', 0, 1, 0),
    ],
  },
  filter(1, 'lowpass', 0.7), filter(2, 'off', 0.5),
  {
    id: 'touch', title: 'Attack knock', column: 'Sources',
    controls: [
      range('knockLevel', 'Level', 0, 1, 0),
      range('knockTone', 'Pitch', 30, 2000, 120, 5, ' Hz'),
      range('knockLength', 'Length', 0.005, 0.2, 0.03, 0.005, ' s'),
    ],
  },
  {
    id: 'register', title: 'Brightness by pitch', column: 'Filters',
    controls: [
      range('brightLow', 'Low notes (C2)', -18, 18, 0, 0.5, ' dB'),
      range('brightMid', 'Middle (C4)', -18, 18, 0, 0.5, ' dB'),
      range('brightHigh', 'High notes (C6)', -18, 18, 0, 0.5, ' dB'),
    ],
  },
  {
    id: 'out', title: 'Output', column: 'Filters',
    controls: [
      range('volume', 'Volume', 0, 2, 0.7),
      range('pan', 'Pan', -1, 1, 0),
      range('velocitySense', 'Velocity → volume', 0, 1, 0.7),
      range('outLevel', 'Instrument volume (after effects)', 0, 4, 1),
      range('lowCut', 'Low end after effects', -15, 0, 0, 0.5, ' dB'),
    ],
  },
  {
    id: 'playing', title: 'Playing', column: 'Filters',
    controls: [
      select('voiceMode', 'Voices', ['poly', 'mono', 'legato'], 'poly'),
      range('glide', 'Glide (mono, legato)', 0, 1, 0, 0.01, ' s'),
      range('bendRange', 'Bend range', 0, 12, 2, 1, ' st'),
      select('fixedPitch', 'Drum (own pitch)', ['no', 'yes'], 'no'),
      range('rootNote', 'Own pitch (MIDI)', 12, 120, 48, 1),
      range('human', 'Human timing', 0, 30, 0, 1, ' ms'),
      select('duckSource', 'Ducks others', ['off', 'on'], 'off'),
      range('duck', 'Gets ducked', 0, 1, 0),
      range('duckRelease', 'Comes back within', 0.05, 1, 0.25, 0.01, ' s'),
    ],
  },
  {
    id: 'order', title: 'Effect order (top first)', column: 'Effects',
    controls: each(FX_SLOTS, (n) => select(`fx${n}`, `${n}.`, FX_TYPES, 'off')),
  },
  {
    id: 'feedback', title: 'Feedback (speaker → string)', column: 'Effects',
    controls: [
      range('fbAmount', 'Amount', 0, 1, 0),
      range('fbHarmonic', 'Takes off on partial', 1, 6, 1, 1),
      range('fbSwell', 'Builds up in', 0.05, 4, 0.6, 0.05, ' s'),
    ],
  },
  ...[
    ['drive', 'Drive', [select('driveType', 'Type', DRIVES, 'soft'), range('driveAmount', 'Amount', 0, 1, 0.4), range('driveTone', 'Tone', 0, 1, 0.7), range('driveMix', 'Mix', 0, 1, 1), range('driveLevel', 'Level', 0, 1.5, 0.8)]],
    ['amp', 'Amp', [range('ampGain', 'Gain', 0, 1, 0.5), range('ampBass', 'Bass', -15, 15, 0, 0.5, ' dB'), range('ampMid', 'Mid', -15, 15, 0, 0.5, ' dB'), range('ampTreble', 'Treble', -15, 15, 0, 0.5, ' dB'), range('ampLevel', 'Level', 0, 1.5, 0.8)]],
    ['cabinet', 'Cabinet', [range('cabMix', 'Amount', 0, 1, 1)]],
    ['eq', 'EQ', [range('eqLow', 'Low', -15, 15, 0, 0.5, ' dB'), range('eqMid', 'Mid', -15, 15, 0, 0.5, ' dB'), range('eqMidFreq', 'Mid at', 200, 8000, 1000, 10, ' Hz'), range('eqMidQ', 'Mid width (Q)', 0.3, 8, 0.9, 0.1), range('eqHigh', 'High', -15, 15, 0, 0.5, ' dB')]],
    ['compressor', 'Compressor', [range('compAmount', 'Amount', 0, 1, 0.4), range('compAttack', 'Attack', 0.001, 0.1, 0.008, 0.001, ' s'), range('compRelease', 'Release', 0.02, 1, 0.15, 0.01, ' s')]],
    ['chorus', 'Chorus', [range('chorusMix', 'Mix', 0, 1, 0.5), range('chorusRate', 'Speed', 0.05, 8, 0.7, 0.05, ' Hz'), range('chorusDepth', 'Depth', 0, 2, 1)]],
    ['phaser', 'Phaser', [range('phaserMix', 'Mix', 0, 1, 0.6), range('phaserRate', 'Speed', 0.02, 8, 0.4, 0.02, ' Hz'), range('phaserFeedback', 'Feedback', 0, 0.9, 0.3)]],
    ['flanger', 'Flanger', [range('flangerMix', 'Mix', 0, 1, 0.6), range('flangerRate', 'Speed', 0.02, 8, 0.25, 0.02, ' Hz'), range('flangerFeedback', 'Feedback', 0, 0.9, 0.6)]],
    ['delay', 'Delay', [range('delayMix', 'Mix', 0, 1, 0.35), select('delayTime', 'Time', ['1/4', '1/8.', '1/8', '1/8T', '1/16'], '1/8.'), range('delayFeedback', 'Feedback', 0, 0.9, 0.4), range('delayTone', 'Brightness', 0, 1, 0.5), select('delayPingpong', 'Left-right', ['off', 'on'], 'off')]],
    ['resonance', 'Resonance (open strings)', [range('resonanceMix', 'Mix', 0, 1, 0.3), range('resonanceDecay', 'Rings for', 0.3, 10, 2.5, 0.1, ' s')]],
    ['reverb', 'Reverb', [range('reverbMix', 'Mix', 0, 1, 0.25), range('reverbSize', 'Size', 0, 1, 0.6), range('reverbDamp', 'Damping', 0, 1, 0.5)]],
  ].map(([id, title, controls]) => ({ id: `fx-${id}`, title, column: 'Effects', controls })),
  ...each(LFO_COUNT, lfo),
  ...each(ENV_COUNT, envelope),
];

const slotDefaults = Object.fromEntries(each(SLOT_COUNT, (n) => [[`mod${n}Source`, 'off'], [`mod${n}Target`, 'off'], [`mod${n}Amount`, 0]]).flat());

export const DEFAULTS = { ...Object.fromEntries(GROUPS.flatMap((g) => g.controls.map((c) => [c.id, c.value]))), ...slotDefaults };

// modulation slots as a short list: [source, target, amount]
export const slots = (...list) => Object.fromEntries(list.flatMap(([source, target, amount], i) =>
  [[`mod${i + 1}Source`, source], [`mod${i + 1}Target`, target], [`mod${i + 1}Amount`, amount]]));
