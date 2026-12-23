// Patterns for a bar. Rhythms name drum roles and write into the drum sounds; melodies write into one sound,
// in its root, scale and octave. Every pattern has its own length: it repeats in a longer bar and is cut
// off in a shorter one.
//
// Rhythms: steps = 16ths 0 to 15, triplets 0 to 11. Strength 1 / S / GHOST.
// from: a fill, it replaces only the end of the bar (from this 16th of its own measure on).

import { STEP_COUNT, TICKS_PER_MEASURE, TICKS_PER_STEP, TICKS_PER_TRIPLET, MAX_NOTES, barTicks } from './constants.js';
import { makeSynth, freeSynthName, addSynthFrom, applyPreset } from './model.js';
import { SYNTH_PRESETS } from './audio/presets.js';
import { ROLE_SOUND, roleOf } from './roles.js';
import { KITS } from './kits.js';
import { SCALES, windowBase } from './music.js';

const G = 1 / 3;
const S = 2 / 3;
const at = (steps, level = 1) => steps.map((s) => [s, level]);
const eighths = (soft = S) => [0, 2, 4, 6, 8, 10, 12, 14].map((s) => [s, s % 4 === 0 ? 1 : soft]);
const sixteenths = () => Array.from({ length: 16 }, (_, s) => [s, s % 4 === 0 ? 1 : s % 2 === 0 ? S : G]);
const floor = at([0, 4, 8, 12]);

export const BAR_PATTERNS = [
  { id: 'rock', label: 'Rock', group: 'Basic beats', roles: {
    kick: [[0, 1], [8, 1], [10, S]], snare: at([4, 12]), hat: eighths() } },
  { id: 'halftime', label: 'Half-time', group: 'Basic beats', roles: {
    kick: [[0, 1], [10, S]], snare: at([8]), hat: eighths() } },
  { id: 'boombap', label: 'Boom Bap', group: 'Basic beats', roles: {
    kick: [[0, 1], [6, S], [10, 1]], snare: at([4, 12]), clap: at([4, 12], S), hat: eighths(), sub: at([0, 10]) } },
  { id: 'funk', label: 'Funk', group: 'Basic beats', roles: {
    kick: [[0, 1], [3, S], [10, 1]], snare: [[4, 1], [7, G], [9, G], [12, 1], [15, G]], hat: sixteenths() } },
  { id: 'break', label: 'Breakbeat', group: 'Basic beats', roles: {
    kick: [[0, 1], [2, 1], [10, 1]], snare: [[4, 1], [7, G], [9, G], [12, 1], [15, G]], hat: eighths() } },

  { id: 'four', label: 'Four on the floor', group: 'Dance', roles: {
    kick: floor, clap: at([4, 12]), hat: eighths(0.5) } },
  { id: 'house', label: 'House', group: 'Dance', roles: {
    kick: floor, clap: at([4, 12]), open: at([2, 6, 10, 14], S), hat: at([1, 3, 5, 7, 9, 11, 13, 15], G) } },
  { id: 'techno', label: 'Techno', group: 'Dance', roles: {
    kick: floor, clap: at([4, 12], S), open: at([2, 6, 10, 14], S), hat: sixteenths(), rim: at([3, 11], G) } },
  { id: 'disco', label: 'Disco', group: 'Dance', roles: {
    kick: floor, snare: at([4, 12]), open: at([2, 6, 10, 14], S), hat: at([0, 4, 8, 12], S) } },
  { id: 'trap', label: 'Trap', group: 'Dance', roles: {
    kick: [[0, 1], [7, S], [10, 1]], snare: at([8]), clap: at([8], S),
    hat: [...eighths(0.5), [11, G], [13, G], [14, S], [15, G]], open: at([14], S) } },

  { id: 'shuffle', label: 'Shuffle', group: 'Swing', roles: {
    kick: { triplets: at([0, 6]) }, snare: { triplets: at([3, 9]) }, hat: { triplets: [[0, 1], [2, S], [3, 1], [5, S], [6, 1], [8, S], [9, 1], [11, S]] } } },
  { id: 'jazz', label: 'Jazz Swing', group: 'Swing', roles: {
    ride: { triplets: [[0, 1], [3, S], [5, G], [6, S], [9, S], [11, G]] }, pedalhat: at([4, 12], S),
    kick: at([0, 4, 8, 12], G), snare: { triplets: [[8, G]] } } },
  { id: 'bossa', label: 'Bossa Nova', group: 'Swing', roles: {
    kick: [[0, 1], [6, S], [8, 1], [14, S]], rim: at([0, 3, 6, 10, 13]), hat: eighths(0.5) } },

  { id: 'jungle', label: 'Jungle', group: 'Electronic', roles: {
    kick: [[0, 1], [3, S], [10, 1]], snare: [[4, 1], [7, G], [9, G], [12, 1], [14, S], [15, G]], hat: sixteenths(), rim: at([7], G) } },
  { id: 'dnb', label: 'Drum and Bass', group: 'Electronic', roles: {
    kick: at([0, 10]), snare: at([4, 12]), hat: eighths(), crash: at([0], G) } },
  { id: 'dnb-triplet', label: 'DnB with triplets', group: 'Electronic', roles: {
    kick: at([0, 10]), snare: at([4, 12]),
    hat: { triplets: Array.from({ length: 12 }, (_, i) => [i, i % 3 === 0 ? 1 : i % 3 === 1 ? G : S]) } } },
  { id: 'dubstep', label: 'Dubstep', group: 'Electronic', roles: {
    kick: [[0, 1], [11, S]], snare: at([8]), clap: at([8], S), hat: at([2, 6, 10, 14], S), sub: at([0]) } },
  { id: 'edm', label: 'EDM', group: 'Electronic', roles: {
    kick: floor, clap: at([4, 12]), open: at([2, 6, 10, 14], S), hat: at([1, 3, 5, 7, 9, 11, 13, 15], G), crash: at([0]) } },
  { id: 'minimal', label: 'Minimal', group: 'Electronic', roles: {
    kick: floor, hat: at([2, 6, 10, 14], S), rim: [[7, G], [11, S], [15, G]], clap: at([12], S) } },
  { id: 'electrofunk', label: 'Electro Funk', group: 'Electronic', roles: {
    kick: [[0, 1], [3, S], [6, 1], [10, 1]], snare: at([4, 12]), clap: at([12], S), open: at([14], S),
    hat: Array.from({ length: 16 }, (_, st) => [st, st % 2 ? G : S]) } },
  { id: 'idm', label: 'IDM', group: 'Electronic', roles: {
    kick: [[0, 1], [3, S], [7, 1], [11, S]], snare: [[4, 1], [9, S], [14, 1], [15, G]],
    hat: [[1, S], [2, G], [5, G], [6, S], [8, G], [10, S], [12, G], [13, G]], rim: [[2, G], [7, S], [12, G]] } },
  { id: 'breakcore', label: 'Breakcore', group: 'Electronic', roles: {
    kick: [[0, 1], [3, S], [6, 1], [10, 1], [11, S], [14, S]],
    snare: [[2, S], [4, 1], [7, S], [9, S], [12, 1], [13, S], [14, 1], [15, S]], hat: sixteenths(), crash: at([0], S) } },

  { id: 'hiphop-triplet', label: 'Hip-Hop with triplets', group: 'Hip-Hop', roles: {
    kick: [[0, 1], [10, 1]], snare: at([4, 12]), clap: at([4, 12], S),
    hat: { triplets: Array.from({ length: 12 }, (_, i) => [i, i % 3 === 0 ? 1 : i % 3 === 1 ? G : S]) } } },

  { id: 'reggae', label: 'Reggae One Drop', group: 'World', roles: {
    kick: at([8]), rim: at([8], S), hat: Array.from({ length: 8 }, (_, i) => [i * 2, i % 2 ? 1 : G]) } },
  { id: 'dub', label: 'Dub', group: 'World', roles: {
    kick: at([8]), snare: at([8], S), rim: [[12, G]], hat: at([2, 6, 10], S), open: at([14], S) } },
  { id: 'afro', label: 'Afrobeat', group: 'World', roles: {
    kick: [[0, 1], [7, S], [10, 1]], snare: at([12]), rim: at([0, 3, 6, 10, 12], S), hat: sixteenths(),
    tomhigh: [[2, S], [5, G], [9, S], [13, G]], tomlow: at([7, 15], S) } },

  { id: 'pop', label: 'Pop', group: 'Pop', roles: {
    kick: at([0, 10]), snare: at([4, 12]), clap: at([4, 12], S), hat: eighths(), open: at([14], S) } },

  { id: 'fill-tom', label: 'Fill: Toms', group: 'Fills', from: 8, roles: {
    kick: at([8]), hat: [], snare: [[14, S], [15, 1]],
    tomhigh: [[8, 1], [9, S]], tommid: [[10, 1], [11, S]], tomlow: [[12, 1], [13, S]] } },
  { id: 'fill-roll', label: 'Fill: Snare roll', group: 'Fills', from: 8, roles: {
    kick: [], hat: [], snare: Array.from({ length: 8 }, (_, i) => [8 + i, 0.4 + i * 0.085]) } },
  { id: 'fill-crash', label: 'Fill: Stop + Crash', group: 'Fills', from: 12, roles: {
    kick: at([12]), hat: [], snare: at([14, 15], S), crash: at([12]) } },
];

// Melodies: notes [degree of the scale, start in 16ths, length in 16ths, level]. Degree 0 = root,
// negative = below. measures = own length.
const line = (degrees, size, level = 1) => degrees.map((d, i) => (d === null ? null : [d, i * size, size, level])).filter(Boolean);
const chordAt = (root, start, length, level = 1) => [0, 2, 4].map((d) => [root + d, start, length, level]);

export const MELODIES = [
  { id: 'bass-roots', label: 'Root eighths', group: 'Bass', measures: 1, notes: line([0, 0, 0, 0, 0, 0, 0, 0], 2) },
  { id: 'bass-octave', label: 'Octave bounce', group: 'Bass', measures: 1, notes: line([0, 'o', 0, 'o', 0, 'o', 0, 'o'], 2) },
  { id: 'bass-synco', label: 'Syncopated', group: 'Bass', measures: 1,
    notes: [[0, 0, 3, 1], [0, 3, 2, S], [2, 6, 2, 1], [0, 10, 2, 1], [-1, 12, 2, S], [1, 14, 2, 1]] },
  { id: 'bass-walk', label: 'Walking (2 bars)', group: 'Bass', measures: 2, notes: line([0, 1, 2, 3, 4, 3, 2, 1, 3, 4, 5, 6, 'o', 4, 2, 1], 2) },

  { id: 'chord-hold', label: 'Long chords (4 bars)', group: 'Chords', measures: 4,
    notes: [...chordAt(0, 0, 16), ...chordAt(3, 16, 16), ...chordAt(4, 32, 16), ...chordAt(2, 48, 16)] },
  { id: 'chord-offbeat', label: 'Offbeat stabs', group: 'Chords', measures: 1,
    notes: [2, 6, 10, 14].flatMap((s) => chordAt(0, s, 1)) },
  { id: 'chord-push', label: 'Pushed chords (2 bars)', group: 'Chords', measures: 2,
    notes: [...chordAt(0, 0, 3), ...chordAt(0, 3, 3, S), ...chordAt(3, 6, 8), ...chordAt(4, 16, 3), ...chordAt(4, 19, 3, S), ...chordAt(2, 22, 8)] },

  { id: 'arp-up', label: 'Up', group: 'Arpeggios', measures: 1, notes: line([0, 2, 4, 'o', 0, 2, 4, 'o', 0, 2, 4, 'o', 0, 2, 4, 'o'], 1, S) },
  { id: 'arp-updown', label: 'Up and down', group: 'Arpeggios', measures: 1, notes: line([0, 2, 4, 'o', 'p', 'o', 4, 2, 0, 2, 4, 'o', 'p', 'o', 4, 2], 1, S) },
  { id: 'arp-rise', label: 'Rising (2 bars)', group: 'Arpeggios', measures: 2,
    notes: line([0, 2, 4, 2, 1, 3, 5, 3, 2, 4, 6, 4, 3, 5, 7, 5, 4, 6, 8, 6, 3, 5, 7, 5, 2, 4, 6, 4, 1, 3, 5, 3], 1, S) },

  { id: 'lead-call', label: 'Question and answer (2 bars)', group: 'Leads', measures: 2,
    notes: [[4, 0, 3, 1], [5, 3, 1, S], [4, 4, 2, 1], [2, 6, 4, 1], [3, 12, 2, S], [2, 16, 3, 1], [1, 19, 1, S], [2, 20, 2, 1], [0, 22, 8, 1]] },
  { id: 'lead-hook', label: 'Short hook', group: 'Leads', measures: 1,
    notes: [[0, 0, 2, 1], [3, 3, 2, 1], [2, 6, 2, S], [4, 8, 4, 1], [1, 14, 2, S]] },
  { id: 'lead-wide', label: 'Wide line (4 bars)', group: 'Leads', measures: 4,
    notes: [[0, 0, 6, 1], [4, 6, 6, 1], [3, 12, 4, S], [5, 16, 8, 1], [4, 24, 4, S], [2, 28, 4, 1],
      [3, 32, 6, 1], [6, 38, 6, 1], [5, 44, 4, S], [4, 48, 4, 1], [2, 52, 4, S], [1, 56, 8, 1]] },
];

// repeat notes of a pattern with its own length (ticks) until the bar is full, cut at the bar end
function tile(notes, own, total) {
  const out = [];
  for (let from = 0; from < total; from += own) {
    for (const n of notes) {
      const start = from + n.start;
      if (start < total && out.length < MAX_NOTES) out.push({ ...n, start, length: Math.min(n.length, total - start) });
    }
  }
  return out;
}

// step and triplet hits of one measure as notes without overlaps
function hitNotes(value) {
  const { steps = [], triplets = [] } = Array.isArray(value) ? { steps: value } : value;
  const at = new Map(); // tick -> level
  for (const [list, size] of [[steps, TICKS_PER_STEP], [triplets, TICKS_PER_TRIPLET]]) {
    for (const [i, level] of list) at.set(i * size, { size, level: Math.max(level, at.get(i * size)?.level ?? 0) });
  }
  const starts = [...at.keys()].sort((a, b) => a - b);
  return starts.map((start, i) => ({ start, length: Math.min(at.get(start).size, (starts[i + 1] ?? TICKS_PER_MEASURE) - start), level: at.get(start).level }));
}

// a drum preset with the volume and place it has in a kit
function kitSound(synth, volume, pan) {
  const loud = synth.params.volume * volume;
  synth.params.volume = Math.min(2, loud);
  synth.params.outLevel = Math.min(4, synth.params.outLevel * Math.max(1, loud / 2));
  synth.params.pan = pan;
}

const drumPreset = (id) => SYNTH_PRESETS.find((p) => p.id === `drum-${id}`);

// the kit most of the drum sounds come from, or null
export function kitOf(model) {
  const names = model.synths.filter(roleOf).map((s) => s.label.replace(/ \d+$/, ''));
  const hits = (kit) => kit.parts.filter(([id]) => names.includes(drumPreset(id).label)).length;
  const best = [...KITS].sort((a, b) => hits(b) - hits(a))[0];
  return hits(best) ? best : null;
}

// Kit into the song: the sound of each role gets the kit's preset (its notes stay), missing roles
// are added. Returns { missing } = roles with no room for a sound.
export function applyKit(model, kit) {
  const missing = [];
  for (const [id, role, volume, pan] of kit.parts) {
    const preset = drumPreset(id);
    let synth = model.synths.find((s) => roleOf(s) === role);
    if (synth) applyPreset(model, synth, preset);
    else {
      synth = makeSynth(model, preset, freeSynthName(model, preset.label));
      if (!addSynthFrom(model, synth, role)) { missing.push(role); continue; }
    }
    synth.role = role;
    kitSound(synth, volume, pan);
  }
  return { missing };
}

// Rhythm into the current bar: all drum sounds are replaced, roles the pattern does not name become empty,
// sounds without a role stay. Missing roles are created. Returns { missing } = roles with no room for a sound.
export function applyRhythm(model, pattern) {
  const bar = model.bars[model.selectedBar];
  const missing = [];
  for (const [role, value] of Object.entries(pattern.roles)) {
    if (!hitNotes(value).length || model.synths.some((s) => roleOf(s) === role)) continue;
    // a missing sound comes from the kit in use
    const [id, , volume, pan] = kitOf(model)?.parts.find((part) => part[1] === role) ?? [ROLE_SOUND[role], role, 1, 0];
    const preset = drumPreset(id);
    const synth = preset && makeSynth(model, preset, freeSynthName(model, preset.label));
    if (!synth || !addSynthFrom(model, synth, role)) missing.push(role);
    else kitSound(synth, volume, pan);
  }

  const total = barTicks(bar);
  // a fill covers the end of the bar, at most as long as its own part of the measure
  const region = pattern.from ? Math.min(total, (STEP_COUNT - pattern.from) * TICKS_PER_STEP) : total;
  const cut = total - region;
  const used = new Set();
  for (const synth of model.synths) {
    const role = roleOf(synth);
    if (!role) continue;
    const own = role in pattern.roles && !used.has(role); // only the first sound of a role gets the hits
    used.add(role);
    const hits = own ? hitNotes(pattern.roles[role]) : [];
    const pitch = synth.params.rootNote;
    let notes;
    if (pattern.from) {
      const kept = (bar.synths[synth.id] ?? []).filter((n) => n.start < cut).map((n) => ({ ...n, length: Math.min(n.length, cut - n.start) }));
      const fill = hits.map((n) => ({ ...n, start: n.start + total - TICKS_PER_MEASURE })).filter((n) => n.start >= cut);
      notes = [...kept, ...fill.map((n) => ({ pitch, ...n }))];
    } else {
      notes = tile(hits, TICKS_PER_MEASURE, total).map((n) => ({ pitch, ...n }));
    }
    bar.synths[synth.id] = notes;
  }
  return { missing };
}

// Melody into the current bar of one sound, replacing its notes there
export function applyMelody(model, synth, melody) {
  const bar = model.bars[model.selectedBar];
  const { steps } = SCALES[synth.scale];
  const size = steps.length;
  const base = windowBase(synth.octave) + synth.root;
  // 'o' = root one octave up, 'p' = one step above that
  const pitchOf = (d) => {
    const degree = d === 'o' ? size : d === 'p' ? size + 1 : d;
    const pitch = base + 12 * Math.floor(degree / size) + steps[((degree % size) + size) % size];
    return Math.min(127, Math.max(12, pitch));
  };
  const notes = melody.notes.map(([degree, start, length, level]) => (
    { pitch: pitchOf(degree), start: start * TICKS_PER_STEP, length: length * TICKS_PER_STEP, level }
  ));
  bar.synths[synth.id] = tile(notes, melody.measures * TICKS_PER_MEASURE, barTicks(bar));
}
