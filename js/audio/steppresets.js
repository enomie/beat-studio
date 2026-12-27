// Footsteps: a material struck by a foot. Every preset is a material recipe shaped by a kind of movement
// (both after the sound bank of Ragdoll Fun); the result is only values of the synth, as in presets.js.

import { slots } from '../synth2/params.js';

export const STEPS = ['steps', 'Footsteps'];

/* thump: [Hz, decay s, gain] the low body. noise: [color, gain, decay s] the contact, filter: [type, Hz, resonance].
   modes: [Hz, decay s, gain] up to three ringing partials. crumbs: crackles per second when crumbs are heard. */
const MATERIALS = {
  concrete: { label: 'Concrete', thump: [110, 0.025, 0.7], noise: ['white', 0.8, 0.018], filter: ['bandpass', 1800, 0.1], crumbs: 200 },
  metal: { label: 'Metal', thump: [95, 0.04, 0.7], noise: ['pink', 0.4, 0.01], modes: [[223, 0.07, 0.3], [353, 0.065, 0.45], [911, 0.04, 0.18]] },
  wood: { label: 'Wood', thump: [115, 0.028, 0.7], noise: ['pink', 0.8, 0.012], modes: [[187, 0.045, 0.4], [268, 0.038, 0.35], [437, 0.03, 0.25]] },
  plastic: { label: 'Plastic', thump: [180, 0.018, 0.6], noise: ['pink', 0.7, 0.007], modes: [[392, 0.028, 0.45], [617, 0.022, 0.3], [1046, 0.014, 0.16]] },
  glass: { label: 'Glass', thump: [140, 0.015, 0.3], noise: ['white', 0.55, 0.004], modes: [[2130, 0.07, 0.3], [3370, 0.055, 0.22], [5210, 0.04, 0.14]] },
  earth: { label: 'Earth', thump: [75, 0.045, 0.9], noise: ['white', 0.8, 0.04], filter: ['lowpass', 700, 0], crumbs: 220, volume: 2 },
  // a soft slurp: no knock, a narrow band that swells and glides up
  mud: { label: 'Mud', noise: ['pink', 1, 0.09], filter: ['lowpass', 500, 0.55], attack: 0.03, sweep: 0.3, crumbs: 90, volume: 2 },
  sand: { label: 'Sand', thump: [70, 0.035, 0.35], noise: ['crackle', 1, 0.05], filter: ['bandpass', 2600, 0.05], crumbs: 1800 },
  ice: { label: 'Ice', thump: [120, 0.015, 0.35], noise: ['white', 0.8, 0.012], modes: [[3900, 0.02, 0.12]], crumbs: 260 },
};

/* gain: peak; low: weight of the thump; ring: stretch of all decays; pitch: all frequencies; noise: weight of the contact. */
const KINDS = {
  step: { label: 'step', gain: 0.7, low: 1, ring: 1, pitch: 1, noise: 1 },
  toe: { label: 'toe', gain: 0.45, low: 0.35, ring: 0.6, pitch: 1.18, noise: 0.8 },
  lift: { label: 'foot lifting', gain: 0.25, low: 0, ring: 0.3, pitch: 1.3, noise: 0.25 },
  land: { label: 'landing', gain: 0.95, low: 1.8, ring: 1.8, pitch: 0.85, noise: 1.1 },
  hit: { label: 'impact', gain: 0.85, low: 1.5, ring: 1.3, pitch: 0.7, noise: 0.7 },
  slip: { label: 'slip', gain: 0.55, low: 0.2, ring: 0.8, pitch: 1.1, noise: 0.6, crumbs: true },
  shatter: { label: 'breaking', gain: 1, low: 0.8, ring: 3, pitch: 1.05, noise: 2, crumbs: true, only: ['glass'] },
};

// level after the effects per preset, set by measuring so that every kind has its peak
const LEVELS = {
  'foot-concrete-step': 2.66,
  'foot-concrete-toe': 3.59,
  'foot-concrete-lift': 4,
  'foot-concrete-land': 2.96,
  'foot-concrete-hit': 2.95,
  'foot-concrete-slip': 4,
  'foot-metal-step': 1.33,
  'foot-metal-toe': 1.09,
  'foot-metal-lift': 0.73,
  'foot-metal-land': 1.6,
  'foot-metal-hit': 1.56,
  'foot-metal-slip': 1.31,
  'foot-wood-step': 1.25,
  'foot-wood-toe': 0.99,
  'foot-wood-lift': 0.69,
  'foot-wood-land': 1.46,
  'foot-wood-hit': 1.46,
  'foot-wood-slip': 1.17,
  'foot-plastic-step': 1.28,
  'foot-plastic-toe': 0.96,
  'foot-plastic-lift': 0.68,
  'foot-plastic-land': 1.54,
  'foot-plastic-hit': 1.49,
  'foot-plastic-slip': 1.24,
  'foot-glass-step': 1.67,
  'foot-glass-toe': 1.23,
  'foot-glass-lift': 0.76,
  'foot-glass-land': 1.9,
  'foot-glass-hit': 2.01,
  'foot-glass-slip': 1.51,
  'foot-glass-shatter': 2,
  'foot-earth-step': 1.49,
  'foot-earth-toe': 2,
  'foot-earth-lift': 4,
  'foot-earth-land': 1.85,
  'foot-earth-hit': 1.75,
  'foot-earth-slip': 4,
  'foot-mud-step': 0.95,
  'foot-mud-toe': 0.75,
  'foot-mud-lift': 1.14,
  'foot-mud-land': 1.34,
  'foot-mud-hit': 1.63,
  'foot-mud-slip': 4,
  'foot-sand-step': 2.31,
  'foot-sand-toe': 1.99,
  'foot-sand-lift': 4,
  'foot-sand-land': 2.89,
  'foot-sand-hit': 3.43,
  'foot-sand-slip': 3.32,
  'foot-ice-step': 2.18,
  'foot-ice-toe': 2.02,
  'foot-ice-lift': 2.52,
  'foot-ice-land': 2.35,
  'foot-ice-hit': 2.83,
  'foot-ice-slip': 3.69,
};

const round = (value) => Math.round(value * 1000) / 1000;
const unit = (value) => round(Math.min(1, Math.max(0, value)));
const note = (hz) => 69 + 12 * Math.log2(hz / 440);
const cutoff = (hz) => unit(Math.log(hz / 30) / Math.log(600)); // the inverse of the filter's scale

/** The ringing partials as sine oscillators, tuned against the first one. */
function partials(modes, root) {
  const values = { osc1Level: 0 };
  modes.forEach(([hz, , gain], i) => {
    const semitones = note(hz) - root;
    const octave = Math.round(semitones / 12);
    const semi = Math.round(semitones - octave * 12);
    Object.assign(values, {
      [`osc${i + 1}Wave`]: 'sine', [`osc${i + 1}Level`]: unit(gain * 2), [`osc${i + 1}Octave`]: Math.min(3, Math.max(-3, octave)),
      [`osc${i + 1}Semi`]: semi, [`osc${i + 1}Fine`]: Math.round((semitones - octave * 12 - semi) * 100),
    });
  });
  return values;
}

function values(material, kind, id) {
  const m = MATERIALS[material], k = KINDS[kind];
  const root = m.modes ? Math.round(note(m.modes[0][0] * k.pitch)) : 48;
  const [color, gain, decay] = m.noise;
  const contact = decay * k.ring;
  // the envelopes fall by a factor e^-4 within their decay time
  const length = 4 * Math.max(contact, ...(m.modes ?? []).map((mode) => mode[1] * k.ring));
  const attack = Math.max(0.001, (m.attack ?? 0.001) * (kind === 'land' ? 0.5 : 1));
  const level = unit(gain * k.noise);
  const isCrumbly = (k.crumbs && m.crumbs) || color === 'crackle';
  return {
    fixedPitch: 'yes', rootNote: root, noteEnd: 'rings on', env1Attack: attack, env1Sustain: 0, env1Decay: round(Math.max(0.02, length)), volume: m.volume ?? 1,
    velocitySense: 0.8, outLevel: LEVELS[id] ?? 1, osc1Level: 0,
    ...(m.modes ? partials(m.modes, note(m.modes[0][0])) : {}),
    noiseColor: isCrumbly ? 'crackle' : color, ...(isCrumbly ? { crackleRate: m.crumbs } : {}),
    // the contact dies faster than what rings: envelope 2 alone carries the noise
    noiseLevel: 0, env2Attack: attack, env2Decay: round(Math.max(0.01, 4 * contact)),
    filter1Type: m.filter?.[0] ?? 'off', ...(m.filter ? { cutoff1: cutoff(m.filter[1] * k.pitch), reso1: m.filter[2] } : {}),
    ...(m.thump && k.low > 0
      ? { knockLevel: unit(m.thump[2] * k.low), knockTone: Math.round(m.thump[0] * k.pitch / 5) * 5, knockLength: round(Math.min(0.2, 5 * m.thump[1] * k.ring)) }
      : {}),
    ...(m.sweep ? { env3Attack: round(length), env3Sustain: 1 } : {}),
    ...slots(['env2', 'noiseLevel', level], ...(m.sweep ? [['env3', 'cutoff1', m.sweep]] : [])),
  };
}

export const STEP_PRESETS = Object.keys(MATERIALS).flatMap((material) => Object.entries(KINDS)
  .filter(([, kind]) => !kind.only || kind.only.includes(material))
  .map(([kind, { label }]) => {
    const id = `foot-${material}-${kind}`;
    return { cat: STEPS[0], id, label: `${MATERIALS[material].label} · ${label}`, octave: 3, values: values(material, kind, id) };
  }));
