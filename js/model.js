// The whole app state and its validation on load.
//
// synths: the sounds (name, generator settings, piano roll view). The UI calls them "Sound".
// bars:   building blocks. Notes live in each bar: bar.synths[id] = [{ pitch, start, length, level }]
//         start/length count in ticks (48 per 4/4 measure).
//         bar.stops[id] = [tick]: stop marks, everything the sound has ringing is damped there.
// song:   clips. A clip puts a bar (or part of it) on a song lane.
//         start/length count in 16ths within the song, offset = how many 16ths are cut from the bar start.

import { DEFAULTS, GROUPS, SOURCES, TARGETS } from './synth2/params.js';
import { isDrawn } from './synth2/draw.js';
import { SYNTH_PRESETS } from './audio/presets.js';
import { buildArena } from './songs/arena.js';
import { buildArenaShort } from './songs/arenashort.js';
import { buildNocturne } from './songs/nocturne.js';
import { buildGuitarTest } from './songs/guitartest.js';
import { buildAcid } from './songs/acid.js';
import { buildOpera } from './songs/opera.js';
import { buildExplosions } from './songs/explosions.js';
import { buildCar } from './songs/car.js';
import { buildAltiplano } from './songs/altiplano.js';
import { buildGenres } from './songs/genres.js';
import { SCALES } from './music.js';
import { roleOfPreset, isRole } from './roles.js';
import { isMixRole } from './audio/automix.js';
import { restoreAuto } from './automation.js';
import { checkModel } from './check.js';
import { STEP_COUNT, TICKS_PER_MEASURE, LANES, MAX_LANES, SONG_STEPS, METER, setMeter, MAX_NAME, MAX_SYNTHS, MAX_NOTES, BAR_STEPS, MAX_BAR_TICKS, slotGrid, SOUND_COLORS } from './constants.js';

// Allowed values per control. Loaded files can contain anything: numbers are clamped to the
// allowed range, choices must exist. So no file can break the sound.
const SPECS = new Map(GROUPS.flatMap((g) => g.controls).map((c) => [c.id, c.type === 'select' ? { options: c.options } : c]));
const SOURCE_IDS = new Set(SOURCES);

// return the checked value, or undefined if it does not fit
function checkedParam(id, value) {
  const def = DEFAULTS[id];
  if (typeof value !== typeof def) return undefined;
  if (SPECS.get(id)?.type === 'draw') return value === '' || isDrawn(value) ? value : undefined;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
    const spec = SPECS.get(id) ?? { min: -1, max: 1 }; // modulation amounts
    return Math.min(spec.max, Math.max(spec.min, value));
  }
  const options = SPECS.get(id)?.options;
  if (options) return options.includes(value) ? value : undefined;
  if (id.endsWith('Source')) return SOURCE_IDS.has(value) ? value : undefined;
  return Object.hasOwn(TARGETS, value) ? value : undefined;
}

// Project templates for the start state.
export const TEMPLATES = [
  { id: 'arena', label: 'Arena Rock 114', build: (model) => buildArena(model, songTools(model)) },
  { id: 'arenashort', label: 'Arena Rock 100 s', build: (model) => buildArenaShort(model, songTools(model)) },
  { id: 'nocturne', label: 'Lantern Nocturne 72', build: (model) => buildNocturne(model, songTools(model)) },
  { id: 'guitartest', label: 'Guitar Test 84', build: (model) => buildGuitarTest(model, songTools(model)) },
  { id: 'acid', label: 'Acid Test 132', build: (model) => buildAcid(model, songTools(model)) },
  { id: 'opera', label: 'Two Voices 72', build: (model) => buildOpera(model, songTools(model)) },
  { id: 'explosions', label: 'Explosion Test 60', build: (model) => buildExplosions(model, songTools(model)) },
  { id: 'car', label: 'Car Test 60', build: (model) => buildCar(model, songTools(model)) },
  { id: 'altiplano', label: 'Altiplano 140', build: (model) => buildAltiplano(model, songTools(model)) },
  { id: 'genres', label: 'Five Floors 140', build: (model) => buildGenres(model, songTools(model)) },
  { id: 'empty', label: 'Empty', build: buildEmpty },
];
export const DEFAULT_TEMPLATE = 'nocturne';

export function createModel(templateId = DEFAULT_TEMPLATE) {
  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
  const open = METER; // templates are written in 4/4, the open song keeps its meter
  setMeter(template.meter);
  const model = { meter: METER, bpm: 120, selectedBar: 0, selectedSynth: 0, nextId: 1, synths: [], bars: [], song: { lanes: LANES, clips: [] } };
  template.build(model);
  checkModel(template.label, model);
  setMeter(open);
  return model;
}

const synthPreset = (id) => SYNTH_PRESETS.find((p) => p.id === id);

// a synth in A minor (piano roll default)
function addPresetSynth(model, presetId, label) {
  const synth = makeSynth(model, synthPreset(presetId), label);
  model.synths.push(synth);
  return synth;
}

// what the songs in js/songs/ build with
function songTools(model) {
  return {
    newBar,
    add(presetId, label, params, extra) {
      const synth = addPresetSynth(model, presetId, label);
      Object.assign(synth.params, params);
      Object.assign(synth, extra);
      return synth;
    },
  };
}

// Empty: one synth, one empty bar, no song
function buildEmpty(model) {
  addPresetSynth(model, 'lead', 'Instrument');
  model.bars.push(newBar(model));
}

export function makeSynth(model, preset, label = 'Instrument') {
  const last = model.synths.at(-1);
  return {
    color: last ? (last.color + 1) % SOUND_COLORS : 0,
    id: `y${model.nextId++}`,
    label,
    params: { ...DEFAULTS, ...preset.values },
    root: preset.root ?? 9, // A
    scale: 'minor-pent',
    octave: preset.octave,
  };
}

// "Bass", and if that exists "Bass 2", "Bass 3", ... (except = synth being renamed)
export function freeSynthName(model, base, except) {
  const taken = (name) => model.synths.some((s) => s !== except && s.label === name);
  let name = base;
  for (let n = 2; taken(name); n++) name = `${base} ${n}`;
  return name;
}

// add a ready synth with a drum role; every bar gets an empty note list. False if there is no room.
export function addSynthFrom(model, synth, role) {
  if (model.synths.length >= MAX_SYNTHS) return false;
  synth.role = role;
  model.synths.push(synth);
  for (const bar of model.bars) bar.synths[synth.id] = [];
  return true;
}

// New synth at the end, every bar gets an empty note list for it. Returns the index or -1.
export function addSynth(model) {
  if (model.synths.length >= MAX_SYNTHS) return -1;
  const synth = makeSynth(model, SYNTH_PRESETS[0], freeSynthName(model, 'Instrument'));
  model.synths.push(synth);
  for (const bar of model.bars) bar.synths[synth.id] = [];
  return model.synths.length - 1;
}

export const INSTRUMENT_FORMAT = 'beat-studio-instrument';

// Adds an instrument from a file as a new one, none is overwritten: a taken name gets a number.
// Returns the index, or -1 if there is no room. Throws if the file is not an instrument.
export function importSynth(model, data) {
  if (data?.format !== INSTRUMENT_FORMAT || !data.synth?.params) throw new Error('not an instrument file');
  if (model.synths.length >= MAX_SYNTHS) return -1;
  const temp = { nextId: 1, synths: [] };
  restoreSynths(temp, [{ ...data.synth, id: 'y1' }]); // same checks as for songs
  const synth = temp.synths[0];
  synth.id = `y${model.nextId++}`;
  synth.color = (model.synths.at(-1).color + 1) % SOUND_COLORS;
  // a longer name would be dropped on the next load: shorten it so the number still fits
  let name = synth.label.trim();
  for (let n = 2; model.synths.some((s) => s.label === name); n++) name = `${synth.label.slice(0, MAX_NAME - String(n).length - 1).trim()} ${n}`;
  synth.label = name;
  model.synths.push(synth);
  for (const bar of model.bars) bar.synths[synth.id] = [];
  return model.synths.length - 1;
}

// Delete a synth including its notes in all bars. The last one always stays.
export function removeSynth(model, index) {
  if (model.synths.length <= 1) return false;
  const [synth] = model.synths.splice(index, 1);
  for (const bar of model.bars) {
    delete bar.synths[synth.id];
    delete bar.stops?.[synth.id];
  }
  if (index < model.selectedSynth) model.selectedSynth -= 1;
  model.selectedSynth = Math.min(model.selectedSynth, model.synths.length - 1);
  return true;
}

// apply a preset to a synth (name, sound and start octave)
export function applyPreset(model, synth, preset) {
  // drum for drum: the hits move along with the note the new one is tuned at, so they keep their pitch relation
  const shift = synth.params.fixedPitch === 'yes' && preset.values.fixedPitch === 'yes' ? preset.values.rootNote - synth.params.rootNote : 0;
  if (shift) {
    for (const bar of model.bars) {
      for (const n of bar.synths[synth.id] ?? []) n.pitch = Math.min(127, Math.max(0, n.pitch + shift));
    }
  }
  synth.label = freeSynthName(model, preset.label, synth);
  synth.params = { ...DEFAULTS, ...preset.values };
  synth.octave = preset.octave;
  if (preset.root !== undefined) synth.root = preset.root;
  const role = roleOfPreset(preset.id.replace(/^drum-/, ''));
  if (preset.id.startsWith('drum-') && role) synth.role = role;
  else delete synth.role;
}

// empty bar (not inserted)
export function newBar(model) {
  const bar = { id: model.nextId++, steps: STEP_COUNT, synths: {}, stops: {} };
  for (const s of model.synths) bar.synths[s.id] = [];
  return bar;
}

export function copyBar(model, bar) {
  const copy = newBar(model);
  copy.steps = bar.steps;
  if (bar.name) copy.name = bar.name;
  for (const s of model.synths) copy.synths[s.id] = (bar.synths[s.id] ?? []).map((n) => ({ ...n }));
  copy.auto = structuredClone(bar.auto ?? {});
  copy.stops = structuredClone(bar.stops ?? {});
  return copy;
}

export function barById(model, id) {
  return model.bars.find((b) => b.id === id);
}

// Delete a bar; its clips disappear with it. The last bar always stays.
export function removeBar(model, index) {
  if (model.bars.length <= 1) return;
  const [bar] = model.bars.splice(index, 1);
  model.song.clips = model.song.clips.filter((c) => c.bar !== bar.id);
  model.selectedBar = Math.min(model.selectedBar, model.bars.length - 1);
}

// Start of the bar the clip is in (in 16ths). A clip always occupies the length of its bar:
// what it does not play (cut start or end) remains a rest.
export function clipSlot(clip) {
  return clip.start - clip.offset;
}

// end of the last occupied measure in 16ths (0 = song is empty)
export function songSteps(model) {
  const end = model.song.clips.reduce((max, c) => Math.max(max, clipSlot(c) + clipSpan(model, c)), 0);
  return Math.ceil(end / STEP_COUNT) * STEP_COUNT;
}

// 16ths a clip occupies: the length of its bar
export function clipSpan(model, clip) {
  return barById(model, clip.bar).steps;
}

// Moves clips right until none overlaps another on its lane and each starts on the grid of its bar.
// barOf(id) gives the bar. Returns false if the song would get too long.
function settleClips(clips, barOf) {
  const end = new Map(); // lane -> first free 16th
  for (const c of [...clips].sort((a, b) => clipSlot(a) - clipSlot(b))) {
    const bar = barOf(c.bar);
    const grid = slotGrid(bar);
    const slot = Math.ceil(Math.max(clipSlot(c), end.get(c.lane) ?? 0) / grid) * grid;
    if (slot + bar.steps > SONG_STEPS) return false;
    c.start = slot + c.offset;
    end.set(c.lane, slot + bar.steps);
  }
  return true;
}

// Change the length of a bar. Notes beyond the end stay stored (hidden, not played) and come back
// when the bar gets longer. Full clips follow the new length, later clips on a lane move right if needed.
// Returns false (nothing changed) if the song would get too long.
export function setBarSteps(model, bar, steps) {
  if (!BAR_STEPS.includes(steps) || steps === bar.steps) return false;
  const old = bar.steps;
  const clips = model.song.clips.map((c) => {
    if (c.bar !== bar.id) return { ...c };
    const slot = clipSlot(c);
    const full = c.offset === 0 && c.length === old;
    const offset = Math.min(c.offset, steps - 1);
    return { ...c, offset, start: slot + offset, length: full ? steps : Math.min(c.length, steps - offset) };
  });
  if (!settleClips(clips, (id) => (id === bar.id ? { steps } : barById(model, id)))) return false;
  bar.steps = steps;
  model.song.clips = clips;
  return true;
}

// New time signature. Bars and clips keep their number of measures, notes keep their position
// from the bar start; what lies beyond a shorter bar is hidden, not deleted.
export function changeMeter(model, id) {
  const old = STEP_COUNT;
  const clips = model.song.clips.map((c) => ({ c, measure: clipSlot(c) / old, full: c.offset === 0 && c.length === barById(model, c.bar).steps }));
  setMeter(id);
  model.meter = METER;
  for (const bar of model.bars) {
    const steps = Math.max(1, Math.ceil(bar.steps / old)) * STEP_COUNT;
    bar.steps = BAR_STEPS.filter((n) => n <= steps).pop() ?? STEP_COUNT;
  }
  for (const { c, measure, full } of clips) {
    const { steps } = barById(model, c.bar);
    c.offset = Math.min(c.offset, steps - 1);
    c.length = full ? steps : Math.min(c.length, steps - c.offset);
    c.start = Math.floor(measure * STEP_COUNT) + c.offset;
  }
  // short bars became whole measures in other meters: push apart what now overlaps
  settleClips(model.song.clips, (id) => barById(model, id));
  model.song.clips = model.song.clips.filter((c) => clipSlot(c) + clipSpan(model, c) <= SONG_STEPS);
}

// ---- save / load ----

export const FORMAT = 'beat-studio';

export function snapshot(model) {
  return {
    format: FORMAT,
    meter: model.meter,
    bpm: model.bpm,
    selectedBar: model.selectedBar,
    selectedSynth: model.selectedSynth,
    nextId: model.nextId,
    synths: model.synths,
    bars: model.bars,
    song: model.song,
  };
}

// Check stored data and apply it to a fresh model. Everything invalid is ignored.
export function restore(model, raw) {
  if (!raw || typeof raw !== 'object') return model;

  checkModel('stored song', raw);
  setMeter(raw.meter); // first: bar lengths and clip positions depend on it
  model.meter = METER;

  if (Number.isFinite(raw.bpm)) model.bpm = Math.min(300, Math.max(30, Math.round(raw.bpm)));

  restoreSynths(model, raw.synths);

  const rawBars = Array.isArray(raw.bars) ? raw.bars : [];
  const bars = rawBars.map((b) => restoreBar(model, b)).filter(Boolean);
  if (bars.length) {
    model.bars = bars;
    model.nextId = Math.max(model.nextId, ...bars.map((b) => b.id + 1));
  }

  // every bar has a note list for exactly the existing synths (also for old states without synths)
  for (const bar of model.bars) {
    for (const id of Object.keys(bar.synths)) if (!model.synths.some((s) => s.id === id)) delete bar.synths[id];
    for (const s of model.synths) bar.synths[s.id] ??= [];
  }

  const clips = Array.isArray(raw.song?.clips) ? raw.song.clips : [];
  model.song.clips = [];
  for (const c of clips) {
    const clip = restoreClip(model, c);
    const taken = clip && model.song.clips.some((o) => o.lane === clip.lane
      && clipSlot(o) < clipSlot(clip) + clipSpan(model, clip) && clipSlot(clip) < clipSlot(o) + clipSpan(model, o));
    if (clip && !taken) model.song.clips.push(clip);
  }
  model.nextId = Math.max(model.nextId, ...model.song.clips.map((c) => c.id + 1));
  // number of lanes: the stored one, at least as many as the clips need
  const lanes = Number.isInteger(raw.song?.lanes) ? raw.song.lanes : LANES;
  model.song.lanes = Math.min(MAX_LANES, Math.max(1, lanes, ...model.song.clips.map((c) => c.lane + 1)));

  if (Number.isInteger(raw.selectedSynth) && raw.selectedSynth >= 0 && raw.selectedSynth < model.synths.length) {
    model.selectedSynth = raw.selectedSynth;
  }
  if (Number.isInteger(raw.selectedBar) && raw.selectedBar >= 0 && raw.selectedBar < model.bars.length) {
    model.selectedBar = raw.selectedBar;
  }
  return model;
}

function restoreBar(model, raw) {
  if (!raw || !Number.isInteger(raw.id)) return null;
  const steps = BAR_STEPS.includes(raw.steps) ? raw.steps : STEP_COUNT; // older songs: one measure
  const bar = { id: raw.id, steps, synths: {}, stops: {}, auto: restoreAuto(model, raw.auto) };
  for (const s of model.synths) {
    bar.synths[s.id] = restoreNotes(raw.synths?.[s.id]);
    const stops = restoreStops(raw.stops?.[s.id]);
    if (stops.length) bar.stops[s.id] = stops;
  }
  if (typeof raw.name === 'string' && raw.name.trim()) bar.name = raw.name.slice(0, MAX_NAME);
  return bar;
}

// Synths from stored data. Without valid entries the default synth stays.
function restoreSynths(model, rawSynths) {
  if (!Array.isArray(rawSynths)) return;
  const validName = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= MAX_NAME;
  const synths = [];
  for (const raw of rawSynths) {
    if (synths.length >= MAX_SYNTHS) break;
    if (!raw || !/^y\d+$/.test(raw.id) || synths.some((s) => s.id === raw.id)) continue;
    const synth = {
      id: raw.id,
      label: validName(raw.label) ? raw.label.replace(/^Sound( \d+)?$/, 'Instrument$1') : 'Instrument', // old default name
      color: Number.isInteger(raw.color) && raw.color >= 0 && raw.color < SOUND_COLORS ? raw.color : synths.length % SOUND_COLORS,
      params: { ...DEFAULTS },
      root: Number.isInteger(raw.root) && raw.root >= 0 && raw.root < 12 ? raw.root : 9,
      scale: raw.scale in SCALES ? raw.scale : 'minor-pent',
      octave: Number.isInteger(raw.octave) && raw.octave >= 0 && raw.octave <= 7 ? raw.octave : 3,
    };
    if (isRole(raw.role)) synth.role = raw.role;
    if (isMixRole(raw.mix)) synth.mix = raw.mix;
    for (const id of Object.keys(DEFAULTS)) {
      const v = checkedParam(id, raw.params?.[id]);
      if (v !== undefined) synth.params[id] = v;
    }
    synths.push(synth);
    model.nextId = Math.max(model.nextId, Number(raw.id.slice(1)) + 1);
  }
  if (synths.length) model.synths = synths;
}

// stop marks: positions in the bar, in half ticks like notes, each once
function restoreStops(raw) {
  if (!Array.isArray(raw)) return [];
  const valid = raw.filter((t) => Number.isInteger(t * 2) && t >= 0 && t < MAX_BAR_TICKS);
  return [...new Set(valid)].slice(0, MAX_NOTES);
}

// check notes: integers, inside the bar, no overlap of equal pitches
function restoreNotes(raw) {
  const notes = [];
  if (!Array.isArray(raw)) return notes;
  for (const n of raw) {
    if (notes.length >= MAX_NOTES) break;
    // start and length in half ticks: a 32nd is 1.5 ticks
    if (!n || !Number.isInteger(n.pitch) || ![n.start * 2, n.length * 2].every(Number.isInteger)) continue;
    if (n.pitch < 0 || n.pitch > 127 || n.start < 0 || n.length < 1 || n.start + n.length > MAX_BAR_TICKS) continue;
    if (!(n.level > 0 && n.level <= 1)) continue;
    const overlap = notes.some((o) => o.pitch === n.pitch && o.start < n.start + n.length && n.start < o.start + o.length);
    if (!overlap) notes.push({ pitch: n.pitch, start: n.start, length: n.length, level: n.level });
  }
  return notes;
}

function restoreClip(model, c) {
  if (!c || ![c.id, c.bar, c.lane, c.start, c.length, c.offset].every(Number.isInteger)) return null;
  const bar = barById(model, c.bar);
  if (!bar) return null;
  if (c.lane < 0 || c.lane >= MAX_LANES) return null;
  if (c.offset < 0 || c.length < 1 || c.offset + c.length > bar.steps) return null;
  const slot = c.start - c.offset;
  if (slot < 0 || slot % slotGrid(bar) !== 0 || slot + bar.steps > SONG_STEPS) return null;
  return { id: c.id, bar: c.bar, lane: c.lane, start: c.start, length: c.length, offset: c.offset };
}
