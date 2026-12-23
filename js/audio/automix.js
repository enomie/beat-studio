// Auto mix: measures every sound on its own, then sets the level after the effects, low end, Pan and ducking by its role.
// Only normal controls are changed, so everything can be adjusted afterwards and taken back with Undo.

import { Synth } from '../synth2/dsp.js';
import { Biquad } from '../synth2/effects.js';
import { roleOf } from '../roles.js';

// id, label, target loudness in dB (relative to each other, from the mixes of the example songs), low shelf in dB
export const MIX_ROLES = [
  ['kick', 'Kick', -13, 0], ['sub', 'Sub / 808', -14, 0], ['bass', 'Bass', -15, 0], ['snare', 'Snare / clap', -18, -3],
  ['tom', 'Tom', -16, 0], ['hat', 'Hi-hat / shaker', -35, -12], ['cymbal', 'Cymbal', -21, -9], ['perc', 'Percussion', -18, -6],
  ['melody', 'Melody / lead', -16, -5], ['chords', 'Chords / pad', -19, -7], ['fx', 'FX / atmosphere', -26, -4],
  ['keep', 'Keep balance (moves as one)', null, null],
];
const BY_ID = Object.fromEntries(MIX_ROLES.map(([id, , target, low]) => [id, { target, low }]));
export const isMixRole = (id) => Object.hasOwn(BY_ID, id);

const DRUM_ROLES = { kick: 'kick', sub: 'sub', snare: 'snare', clap: 'snare', rim: 'perc', hat: 'hat', open: 'hat', pedalhat: 'hat', crash: 'cymbal', ride: 'cymbal', tomhigh: 'tom', tommid: 'tom', tomlow: 'tom' };
const BY_NAME = [
  [/kick|bass drum/, 'kick'], [/808|sub|boom/, 'sub'], [/bass|reese|wob|growl|dundun|rumble/, 'bass'], [/snare|clap|snap|gate/, 'snare'],
  [/\btom/, 'tom'], [/hat|shaker|shekere|tambourine|sleigh/, 'hat'], [/crash|ride|splash|cymbal/, 'cymbal'],
  [/rim|conga|djembe|cowbell|clave|block|drum|triangle|hands/, 'perc'], [/pad|choir|chord|strings|stab|skank|organ|horizon|aurora/, 'chords'],
  [/riser|impact|zap|laser|wind|rain|surf|thunder|crackle|fire|fx|atmos|air/, 'fx'], [/lead|melody|theme|solo|voice|hook|arp/, 'melody'],
];

const notesOf = (model, synth) => model.bars.map((bar) => bar.synths[synth.id] ?? []);

// what a sound is for, unless the user has said so
export function guessRole(model, synth) {
  const name = synth.label.toLowerCase();
  const drum = DRUM_ROLES[roleOf(synth)];
  if (drum) return drum;
  const named = BY_NAME.find(([pattern]) => pattern.test(name));
  if (named) return named[1];
  if (synth.params.fixedPitch === 'yes') return 'perc';
  const notes = notesOf(model, synth).flatMap((list, bar) => list.map((n) => ({ ...n, bar })));
  if (!notes.length) return 'melody';
  const pitches = notes.map((n) => n.pitch).sort((a, b) => a - b);
  if (pitches[pitches.length >> 1] < 48) return 'bass';
  const starts = new Set(notes.map((n) => `${n.bar}:${n.start}`));
  const length = notes.reduce((sum, n) => sum + n.length, 0) / notes.length;
  return notes.length / starts.size > 1.7 || length > 24 ? 'chords' : 'melody';
}

export const mixRoleOf = (model, synth) => synth.mix ?? guessRole(model, synth);

// Loudness of a sound playing its busiest bar, in dB; null if it has no notes or stays silent.
export async function loudness(model, synth) {
  const bars = notesOf(model, synth);
  const notes = bars.reduce((a, b) => (b.length > a.length ? b : a), []);
  if (!notes.length) return null;
  const rate = 32000; // high enough for every filter setting
  const tick = 60 / model.bpm / 12;
  const from = Math.min(...notes.map((n) => n.start));
  const part = notes.filter((n) => n.start < from + 4 * 48).sort((a, b) => a.start - b.start);
  const end = Math.max(...part.map((n) => n.start + n.length)) - from;
  await new Promise((done) => setTimeout(done, 0)); // let the page breathe between two sounds
  const engine = new Synth(rate);
  engine.bpm = model.bpm;
  engine.setParams({ ...synth.params, duck: 0 });
  const length = Math.ceil(rate * (end * tick + 1));
  const data = new Float32Array(length), right = new Float32Array(length);
  const events = part.flatMap((n, id) => [[(n.start - from) * tick, () => engine.noteOn(n.pitch, n.level, id)], [(n.start - from + n.length) * tick, () => engine.noteOff(id)]])
    .sort((a, b) => a[0] - b[0]);
  let done = 0;
  for (const [time, apply] of [...events, [length / rate, () => {}]]) {
    const until = Math.min(length, Math.round(time * rate));
    if (until > done) { engine.render(data, right, done, until); done = until; }
    apply();
  }
  // heard roughly like the ear does: little deep bass, a bit more presence
  const low = new Biquad().set('highpass', 90, 0.7, 0, rate);
  const high = new Biquad().set('highshelf', 1700, 0.7, 4, rate);
  for (let i = 0; i < length; i++) data[i] = high.run(low.run((data[i] + right[i]) / 2));
  // the louder moments count, not the pauses
  const size = Math.round(rate * 0.2);
  const blocks = [];
  for (let at = 0; at + size <= data.length; at += size >> 1) {
    let sum = 0;
    for (let i = at; i < at + size; i++) sum += data[i] * data[i];
    if (sum / size > 1e-7) blocks.push(sum / size);
  }
  if (!blocks.length) return null;
  blocks.sort((a, b) => b - a);
  const loud = blocks.slice(0, Math.ceil(blocks.length / 4));
  return 10 * Math.log10(loud.reduce((a, b) => a + b, 0) / loud.length);
}

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// sets a control and moves its drawn curves by the same factor
function scaleControl(model, synth, id, value, max) {
  const old = synth.params[id];
  for (const bar of model.bars) {
    const key = `s:${synth.id}:${id}`;
    const curve = bar.auto?.[key];
    if (curve && old > 0) bar.auto[key] = curve.map((v) => Math.min(max, (v * value) / old));
  }
  synth.params[id] = value;
}

// Sets the controls of every sound that has notes. Returns how many were mixed.
export async function autoMix(model) {
  const items = [];
  for (const synth of model.synths) {
    const level = await loudness(model, synth);
    if (level !== null && synth.params.outLevel > 0) items.push({ synth, level, role: mixRoleOf(model, synth) });
  }
  if (!items.length) return 0;
  const count = (role) => items.filter((i) => i.role === role).length;
  const mixed = items.filter((i) => i.role !== 'keep');
  // several sounds with one role share its place
  for (const i of mixed) i.target = BY_ID[i.role].target - 5 * Math.log10(count(i.role));
  // overall the song stays about as loud as it was
  const offset = mixed.length ? median(mixed.map((i) => i.level - i.target)) : 0;
  // sounds that keep their balance move together, their loudest one to where a melody belongs
  const kept = items.filter((i) => i.role === 'keep');
  const together = kept.length && mixed.length ? BY_ID.melody.target + offset - Math.max(...kept.map((i) => i.level)) : 0;
  for (const i of items) i.gain = 10 ** (clamp(i.role === 'keep' ? together : i.target + offset - i.level, -30, 9) / 20);
  let side = 1;
  for (const { synth, role, gain } of items) {
    const p = synth.params;
    scaleControl(model, synth, 'outLevel', clamp(Math.round(p.outLevel * gain * 100) / 100, 0.01, 4), 4);
    if (role === 'keep') continue;
    p.lowCut = Math.min(p.lowCut, BY_ID[role].low);
    if (['kick', 'sub', 'bass', 'snare'].includes(role)) p.pan = 0;
    else if (p.pan === 0) {
      if (role === 'hat') p.pan = 0.18;
      if (role === 'chords' && count('chords') > 1) p.pan = 0.3 * (side = -side);
      if (role === 'perc') p.pan = 0.28 * (side = -side);
    }
  }
  // the bass steps back for a moment when the kick hits
  const kick = items.find((i) => i.role === 'kick');
  const basses = items.filter((i) => i.role === 'bass' || i.role === 'sub');
  if (kick && basses.length) {
    kick.synth.params.duckSource = 'on';
    for (const { synth } of basses) {
      synth.params.duck = Math.max(synth.params.duck, 0.3);
    }
  }
  return items.length;
}
