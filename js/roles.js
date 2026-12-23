// Which drum role (kick, snare, hi-hat ...) a sound has. Rhythm patterns name roles, not sounds.

import { SYNTH_PRESETS } from './audio/presets.js';
import { KITS } from './kits.js';

const DRUMS = SYNTH_PRESETS.filter((p) => p.id.startsWith('drum-')).map((p) => ({ id: p.id.replace(/^drum-/, ''), label: p.label, role: p.role }));
// drum preset id -> role; presets not listed are their own role
const ROLE_OF = {
  boom: 'sub', hihat: 'hat', openhat: 'open', cowbell: 'perc',
  ...Object.fromEntries(DRUMS.filter((p) => p.role).map((p) => [p.id, p.role])),
  ...Object.fromEntries(KITS.flatMap((k) => k.parts.map(([id, role]) => [id, role]))),
};

// drum preset used when a pattern needs a role no sound has yet
export const ROLE_SOUND = {
  kick: 'kick', sub: 'boom', snare: 'snare', clap: 'clap', hat: 'hihat', open: 'openhat', crash: 'crash',
  ride: 'ride', pedalhat: 'pedalhat', perc: 'cowbell', rim: 'rim', tomhigh: 'tomhigh', tommid: 'tommid', tomlow: 'tomlow',
  ridebell: 'ridebell', splash: 'splash', snap: 'snap', swirl: 'besen', clave: 'clave', timbale: 'timbale',
};

export const roleOfPreset = (id) => (DRUMS.some((p) => p.id === id) ? ROLE_OF[id] ?? id : null);

export const isRole = (role) => typeof role === 'string' && Object.hasOwn(ROLE_SOUND, role);

// stored role, otherwise by the name ("Kick Rock", "Hi-Hat 2")
export function roleOf(synth) {
  if (synth.role) return synth.role;
  const name = synth.label.replace(/ \d+$/, '');
  const preset = DRUMS.find((p) => p.label === synth.label || p.label === name);
  return preset ? roleOfPreset(preset.id) : null;
}
