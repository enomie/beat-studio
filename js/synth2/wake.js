// Every control works on every sound: turning one whose part of the synth is switched off
// switches that part on. No new controls, only values of the ones there are.

import { GROUPS, FX_ORDER, SLOT_COUNT } from './params.js';

const GROUP_OF = new Map(GROUPS.flatMap((g) => g.controls.map((c) => [c.id, g.id])));

// the other values to set so that turning control "id" can be heard: { id: value }
export function wake(values, id) {
  const out = {};
  const on = (other, off, value) => { if (other !== id && values[other] === off) out[other] = value; };
  const group = GROUP_OF.get(id) ?? '';
  const [, n] = id.match(/(\d)/) ?? [];

  // an LFO or envelope that moves nothing gets the first free modulation slot
  if (/^(lfo\d|env[234])$/.test(group)) {
    const slots = Array.from({ length: SLOT_COUNT }, (_, i) => `mod${i + 1}`);
    const moves = slots.some((m) => values[`${m}Source`] === group && values[`${m}Target`] !== 'off' && values[`${m}Amount`] !== 0);
    const free = !moves && slots.find((m) => values[`${m}Source`] === 'off' || values[`${m}Target`] === 'off');
    if (free) {
      const lfo = group.startsWith('lfo');
      Object.assign(out, { [`${free}Source`]: group, // noise alone has no pitch to move: there the LFO moves the volume
        [`${free}Target`]: !lfo ? 'cutoff1' : ['osc1Level', 'osc2Level', 'osc3Level', 'stringLevel', 'bodyLevel'].some((l) => values[l] > 0) ? 'pitch' : 'volume', [`${free}Amount`]: lfo ? 0.15 : 0.4 });
      on('filter1Type', 'off', 'lowpass');
    }
  }

  if (group.startsWith('fx-')) {
    if (id === 'eqMidFreq' || id === 'eqMidQ') on('eqMid', 0, 6);
    // an effect turned down to nothing comes back up
    const amount = { drive: ['driveMix', 1], compressor: ['compAmount', 0.4], cabinet: ['cabMix', 1], chorus: ['chorusMix', 0.5], phaser: ['phaserMix', 0.6], flanger: ['flangerMix', 0.6], delay: ['delayMix', 0.35], reverb: ['reverbMix', 0.25], resonance: ['resonanceMix', 0.3] }[group.slice(3)];
    if (amount) on(amount[0], 0, amount[1]);
    const type = group.slice(3);
    if (!FX_ORDER.some((slot) => values[slot] === type)) {
      const free = FX_ORDER.find((slot) => values[slot] === 'off');
      if (free) out[free] = type;
    }
  } else if (group.startsWith('osc')) {
    on(`${group}Level`, 0, 0.8);
    if (id.endsWith('Detune')) on(`${group}Unison`, 1, 3);
  } else if (group === 'string') {
    on('stringLevel', 0, 1);
    if (id === 'stringDetune') on('stringCount', 1, 2);
  }
  else if (group === 'body') {
    on('bodyLevel', 0, 1);
    if (id === 'bodyFeed') on('osc1Level', 0, 0.8);
  } else if (id === 'routing') on('filter2Type', 'off', 'lowpass');
  else if (group.startsWith('filter')) {
    const vowel = id.startsWith('vowel') || id.startsWith('throat');
    if (vowel && values[`filter${n}Type`] !== 'vowel') out[`filter${n}Type`] = 'vowel';
    else on(`filter${n}Type`, 'off', 'lowpass');
  } else if (group === 'touch') on('knockLevel', 0, 0.3);
  else if (group === 'feedback') {
    on('fbAmount', 0, 0.5);
    on('stringLevel', 0, 1);
  } else if (id === 'crackleRate') {
    if (values.noiseColor !== 'crackle') out.noiseColor = 'crackle';
    on('noiseLevel', 0, 0.5);
  } else if (id === 'fm2to1' || id === 'ring') on('osc1Level', 0, 0.8);
  else if (id === 'fm3to2') {
    on('osc1Level', 0, 0.8);
    on('fm2to1', 0, 0.3);
  } else if (id === 'sync') on('osc2Level', 0, 0.8);
  else if (id === 'noiseColor') on('noiseLevel', 0, 0.5);
  else if (id === 'env1Release') on('noteEnd', 'rings on', 'damps');
  else if (/^env\dDecay$/.test(id)) on(`env${n}Sustain`, 1, 0);
  else if (/^env[234]Release$/.test(id) && values.noteEnd === 'rings on') {
    // envelopes are only released when keys damp: a long volume release keeps the sound ringing
    Object.assign(out, { noteEnd: 'damps', env1Release: 4 });
  } else if (/^lfo\dRate$/.test(id)) {
    if (values[`lfo${n}Sync`] !== 'free') out[`lfo${n}Sync`] = 'free';
  }
  else if (id === 'duckRelease') on('duck', 0, 0.5);
  else if (id === 'glide') on('voiceMode', 'poly', 'mono');
  else if (id === 'rootNote') on('fixedPitch', 'no', 'yes');
  return out;
}
