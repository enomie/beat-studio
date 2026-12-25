// Wiring: model, audio, sequencer and interface.

import { autoMix, guessRole, MIX_ROLES } from './audio/automix.js';
import { unlock, getContext, getOutput, getAnalyser, isReady } from './audio/engine.js';
import { createPlayer } from './audio/player.js';
import { exportSong, exportBar, exportSound } from './audio/render.js';
import { buildMidi } from './midi.js';
import { startMidi, onMidi, setOctaveProfile, stepOctave, noteName as midiName, needsClick } from './midiin.js';
import { createHistory } from './history.js';
import { download } from './audio/wav.js';
import { arpeggiate, ARP_MODES } from './arp.js';
import { createArpLive, ARP_RATES } from './arplive.js';
import { SYNTH_PRESETS, CATEGORIES } from './audio/presets.js';
import { createModel, TEMPLATES, restore, snapshot, FORMAT, newBar, copyBar, removeBar, addSynth, removeSynth, applyPreset, importSynth, INSTRUMENT_FORMAT, setBarSteps, songSteps, changeMeter } from './model.js';
import { BAR_PATTERNS, MELODIES, applyRhythm, applyMelody, applyKit } from './patterns.js';
import { KITS } from './kits.js';
import { barSource, songSource, barTickInSong } from './playback.js';
import { load, save, clear, store, songs, currentId, currentTitle, loadSong, addSong, selectSong, renameSong, removeSong, keepOriginal } from './storage.js';
import { downloadJson, readJsonFile, fileName } from './file.js';
import { createSequencer } from './sequencer.js';
import { createControls } from './ui/controls.js';
import { createBarList } from './ui/barlist.js';
import { createPianoRoll } from './ui/pianoroll.js';
import { createSynthList } from './ui/synthlist.js';
import { DIVISIONS } from './synth2/params.js';
import { roleOf } from './roles.js';
import { NOTE_NAMES, SCALES, CHORDS, windowBase, noteName } from './music.js';
import { createSongEditor } from './ui/songeditor.js';
import { startScope } from './ui/scope.js';
import { setupFolding } from './ui/fold.js';
import { createAutomationCurve } from './ui/automationcurve.js';
import { installInputGuard, isEditable } from './ui/input-guard.js';
import { TICKS_PER_STEP, TICKS_PER_TRIPLET, SONG_STEPS, BAR_STEPS, barTicks, slotGrid, METER, METERS, STEP_COUNT, setMeter } from './constants.js';

installInputGuard();

const $ = (id) => document.getElementById(id);

const stored = load();
if (stored?.tracks) keepOriginal(stored); // older song with drum instruments
const model = restore(createModel(stored ? 'empty' : undefined), stored);
store(snapshot(model)); // so even an untouched song is stored completely
let history = null; // created at the end, once the interface is up
const persist = () => {
  save(() => snapshot(model));
  history?.changed();
};

const bpmInput = $('bpm');
bpmInput.value = model.bpm;
const clampBpm = (v) => Math.min(300, Math.max(30, v || 120));
function setBpm(value) {
  model.bpm = clampBpm(value);
  model.synths.forEach((s) => refreshBus(s));
  persist();
}
bpmInput.addEventListener('input', () => setBpm(parseInt(bpmInput.value, 10)));
// correct the field only after typing, otherwise "90" could not be entered
bpmInput.addEventListener('change', () => { bpmInput.value = model.bpm; });
for (const b of document.querySelectorAll('[data-bpm]')) {
  b.addEventListener('click', () => {
    setBpm(model.bpm + Number(b.dataset.bpm));
    bpmInput.value = model.bpm;
  });
}

// ---- Interface ----

const currentBar = () => model.bars[model.selectedBar];

// Muted sounds (synth.id) and song lanes. Only affects playback and is not saved.
const mutedLanes = new Set();
const mutedSynths = new Set();
// toggle, returns the new state
const flip = (set, key) => !set.delete(key) && !!set.add(key);

const song = createSongEditor($('song'), model, {
  onChange: persist,
  onPick: (barId) => {
    const i = model.bars.findIndex((b) => b.id === barId);
    if (i < 0 || i === model.selectedBar) return;
    model.selectedBar = i;
    barsChanged();
  },
  isMuted: (lane) => mutedLanes.has(lane),
  onMute: (lane) => flip(mutedLanes, lane),
  // muting moves up along with the lanes
  onRemoveLane: (removed) => {
    const rest = [...mutedLanes].filter((l) => l !== removed).map((l) => (l > removed ? l - 1 : l));
    mutedLanes.clear();
    for (const l of rest) mutedLanes.add(l);
  },
});
// the song zoom belongs directly below the timeline, which the song editor builds
const songColumn = document.createElement('div');
songColumn.className = 'song-column';
const songScroll = $('song').querySelector('.song-scroll');
songScroll.before(songColumn);
songColumn.append(songScroll, $('songZoom'));
for (const [id, dir] of [['rollZoomOut', -1], ['rollZoomIn', 1]]) {
  $(id).addEventListener('click', () => {
    const can = roll.zoom(dir);
    $('rollZoomOut').disabled = !can.out;
    $('rollZoomIn').disabled = !can.in;
  });
}
for (const [id, dir] of [['songZoomOut', -1], ['songZoomIn', 1]]) {
  $(id).addEventListener('click', () => {
    const can = song.zoom(dir);
    $('songZoomOut').disabled = !can.out;
    $('songZoomIn').disabled = !can.in;
  });
}

const bars = createBarList($('bars'), model, {
  onSelect: (i) => { model.selectedBar = i; barsChanged(); },
  onAdd: () => {
    model.bars.push(newBar(model));
    model.selectedBar = model.bars.length - 1;
    barsChanged();
  },
  onCopy: () => {
    model.bars.splice(model.selectedBar + 1, 0, copyBar(model, currentBar()));
    model.selectedBar += 1;
    barsChanged();
  },
  onRemove: (i) => {
    removeBar(model, i);
    barsChanged();
  },
});

// name of the selected bar (empty = its number)
const barName = $('barName');
barName.value = currentBar().name ?? '';
barName.addEventListener('input', () => {
  currentBar().name = barName.value.trim() ? barName.value : '';
  bars.render();
  song.render();
  persist();
});
barName.addEventListener('keydown', (e) => { if (e.key === 'Enter') barName.blur(); });

// length of the selected bar
const barSteps = $('barSteps');
for (const n of BAR_STEPS) {
  const measures = n / STEP_COUNT;
  barSteps.append(new Option(measures < 1 ? `${n} steps` : `${measures} measure${measures > 1 ? 's' : ''} (${n} steps)`, String(n)));
}
barSteps.value = String(currentBar().steps);
barSteps.addEventListener('change', () => {
  const ok = setBarSteps(model, currentBar(), Number(barSteps.value));
  barSteps.blur(); // so the computer keyboard plays again
  if (ok) barsChanged();
  else {
    barSteps.value = String(currentBar().steps);
    alert('The song would get too long with this bar length.');
  }
});

// time signature of the song. Changing it reloads, so everything is built for the new measure.
const meterSelect = $('meter');
for (const id of Object.keys(METERS)) meterSelect.append(new Option(id, id));
meterSelect.value = METER;
meterSelect.addEventListener('change', () => {
  changeMeter(model, meterSelect.value);
  store(snapshot(model));
  location.reload();
});
// the ready patterns are written for 4/4, triplets do not fit into a 7/8 measure
for (const id of ['rhythm', 'melody']) {
  $(id).disabled = METER !== '4/4';
  if (METER !== '4/4') $(id).title = 'Patterns are written for 4/4';
}
$('rasterTriplet').disabled = METER === '7/8';

// pattern menus: drum rhythms for the bar, melodies for the selected sound
function patternMenu(select, title, patterns, apply) {
  select.append(new Option(title, ''));
  for (const group of new Set(patterns.map((p) => p.group))) {
    const og = document.createElement('optgroup');
    og.label = group;
    for (const p of patterns.filter((x) => x.group === group)) og.append(new Option(p.label, p.id));
    select.append(og);
  }
  select.addEventListener('change', () => {
    const pattern = patterns.find((p) => p.id === select.value);
    select.value = '';
    select.blur(); // so the computer keyboard plays again
    if (pattern) apply(pattern);
  });
}
patternMenu($('rhythm'), 'Drum pattern …', BAR_PATTERNS, (pattern) => {
  const { missing } = applyRhythm(model, pattern);
  synthList.render();
  barsChanged();
  if (missing.length) alert(`No room for more sounds, left out: ${missing.join(', ')}.`);
});
const drumkit = $('drumkit');
drumkit.append(new Option('Drumkit …', ''), ...KITS.map((k) => new Option(k.label, k.id)));
drumkit.addEventListener('change', () => {
  const kit = KITS.find((k) => k.id === drumkit.value);
  drumkit.value = '';
  drumkit.blur();
  if (!kit) return;
  const { missing } = applyKit(model, kit);
  model.synths.forEach((s) => refreshBus(s));
  selectSynth(model.selectedSynth);
  barsChanged();
  if (missing.length) alert(`No room for more sounds, left out: ${missing.join(', ')}.`);
});
patternMenu($('melody'), 'Melody presets …', MELODIES, (melody) => {
  applyMelody(model, currentSynth(), melody);
  barsChanged();
});

// after every change to the bar selection or bar list
function barsChanged() {
  bars.render();
  barName.value = currentBar().name ?? '';
  barSteps.value = String(currentBar().steps);
  roll.render();
  song.render();
  autoCurve.render();
  persist();
}

// ---- Synth ----

const currentSynth = () => model.synths[model.selectedSynth];

let chordId = 'off'; // chord placed on click
const roll = createPianoRoll($('roll'), {
  getSynth: currentSynth,
  getBar: currentBar,
  getNotes: () => currentBar().synths[currentSynth().id],
  onChange: persist,
  getChord: () => CHORDS[chordId]?.steps ?? [0],
  isStopMode: () => chordId === 'stop',
  getStops: () => ((currentBar().stops ??= {})[currentSynth().id] ??= []),
  getGhosts: () => model.synths.filter((s) => s !== currentSynth()).flatMap((s) => (currentBar().synths[s.id] ?? []).map((n) => ({ ...n, color: s.color }))),
  onPreview: async (pitch) => {
    if (sequencer.playing) return;
    await unlock();
    playSynth(currentSynth(), { pitch, level: 1 }, getContext().currentTime, 0.3);
  },
  onAudition: async (pitch) => {
    await unlock();
    const ctx = getContext();
    playSynth(currentSynth(), { pitch, level: 1 }, ctx.currentTime, 0.3);
  },
});

// The player is created on the first sound (the AudioContext may only be created after user input).
let player = null;
const getPlayer = () => (player ??= createPlayer(getContext(), getOutput(), () => Math.min(300, Math.max(30, model.bpm))));
const refreshBus = (synth) => player?.refreshBus(synth);
const playSynth = (synth, note, when, seconds) => getPlayer().note(synth, note, when, seconds);

// Mute: only Bar and Song playback go silent, playing on the keyboard or keys stays audible
const muted = { Bar: false, Song: false };
// all buttons with the same data-mute show the same state
for (const btn of document.querySelectorAll('[data-mute]')) {
  const kind = btn.dataset.mute;
  btn.addEventListener('click', () => {
    muted[kind] = !muted[kind];
    for (const b of document.querySelectorAll(`[data-mute="${kind}"]`)) {
      b.classList.toggle('selected', muted[kind]);
      b.setAttribute('aria-pressed', String(muted[kind]));
    }
  });
}

const synthList = createSynthList($('synths'), model, {
  onSelect: (i) => selectSynth(i),
  isMuted: (id) => mutedSynths.has(id),
  onMute: (id) => flip(mutedSynths, id),
  onAdd: () => {
    const i = addSynth(model);
    if (i >= 0) selectSynth(i);
  },
  onRemove: (i) => {
    const id = model.synths[i].id;
    if (!removeSynth(model, i)) return;
    player?.removeSynth(id);
    mutedSynths.delete(id);
    selectSynth(model.selectedSynth);
  },
});

const synthControls = createControls($('synthPanels'), (id, value) => {
  const synth = currentSynth();
  // a drum's hits move with the note it is tuned at
  if (id === 'rootNote') {
    const shift = value - synth.params.rootNote;
    for (const bar of model.bars) for (const n of bar.synths[synth.id] ?? []) n.pitch = Math.min(127, Math.max(0, n.pitch + shift));
  }
  synth.params[id] = value;
  if (id === 'outLevel') showVolume();
  if (id === 'rootNote' || id === 'fixedPitch') roll.render();
  // ducking needs two sounds: one that ducks the others and one that gets ducked
  if ((id === 'duck' || id === 'duckRelease') && synth.params.duck > 0 && !model.synths.some((s) => s !== synth && s.params.duckSource === 'on')) {
    const trigger = model.synths.find((s) => s !== synth && roleOf(s) === 'kick') ?? model.synths.find((s) => s !== synth);
    if (trigger) {
      trigger.params.duckSource = 'on';
      refreshBus(trigger);
    }
  }
  if (id === 'duckSource' && value === 'on' && !model.synths.some((s) => s !== synth && s.params.duck > 0)) {
    for (const other of model.synths) {
      if (other === synth || roleOf(other)) continue; // drums keep their level
      other.params.duck = 0.5;
      refreshBus(other);
    }
  }
  refreshBus(currentSynth());
  persist();
  auditionLater();
}, 'sp');

// instrument volume in the head of the sound settings: the control outLevel, always in reach
const volume = $('synthVolume');
const showVolume = () => {
  const level = currentSynth().params.outLevel;
  volume.value = level;
  $('synthVolumeValue').textContent = `${Math.round(level * 100)} %`;
};
function setVolume(level) {
  currentSynth().params.outLevel = level;
  showVolume();
  synthControls.show(currentSynth().params);
  autoCurve.draw();
  refreshBus(currentSynth());
  persist();
  auditionLater();
}
volume.addEventListener('input', () => setVolume(parseFloat(volume.value)));
volume.addEventListener('dblclick', () => setVolume(1));

// drums have their own pitch, others the root in the middle of the window
const testPitch = (s) => (s.params.fixedPitch === 'yes' ? s.params.rootNote : windowBase(s.octave) + 12 + s.root);

// short test note when turning a synth control (not during playback)
let auditionTimer = null;
function auditionLater() {
  clearTimeout(auditionTimer);
  auditionTimer = setTimeout(async () => {
    if (sequencer.playing) return;
    await unlock();
    const ctx = getContext();
    const s = currentSynth();
    playSynth(s, { pitch: testPitch(s), level: 1 }, ctx.currentTime, 0.4);
  }, 250);
}

// role of a sound in the mix: guessed until chosen
const mixRole = $('mixRole');
mixRole.append(new Option('Mix: automatic', ''));
for (const [id, label] of MIX_ROLES) mixRole.append(new Option(`Mix: ${label}`, id));
const showMixRole = () => {
  const s = currentSynth();
  mixRole.options[0].textContent = `Mix: automatic (${MIX_ROLES.find(([id]) => id === guessRole(model, s))[1]})`;
  mixRole.value = s.mix ?? '';
};
mixRole.addEventListener('change', () => {
  if (mixRole.value) currentSynth().mix = mixRole.value;
  else delete currentSynth().mix;
  persist();
});
$('autoMix').addEventListener('click', async () => {
  const button = $('autoMix');
  button.disabled = true;
  button.textContent = 'Mixing …';
  try {
    await autoMix(model);
    model.synths.forEach((s) => refreshBus(s));
    showVolume();
    synthControls.show(currentSynth().params);
    autoCurve.render();
    persist();
    button.textContent = 'Auto mix';
  } catch (error) {
    console.error(error);
    button.textContent = 'Auto mix failed';
  }
  button.disabled = false;
});

const synthName = $('synthName');
synthName.addEventListener('input', () => {
  currentSynth().label = synthName.value;
  synthList.render();
  persist();
});
synthName.addEventListener('change', () => {
  if (synthName.value.trim() === '') {
    synthName.value = 'Instrument';
    synthName.dispatchEvent(new Event('input'));
  }
});

const presetSelect = $('synthPreset');
presetSelect.append(new Option('Preset …', ''));
for (const [cat, title] of CATEGORIES) {
  const list = SYNTH_PRESETS.filter((x) => x.cat === cat);
  // the drums are many: one group per kind
  for (const group of new Set(list.map((p) => p.group))) {
    const options = document.createElement('optgroup');
    options.label = group ?? title;
    for (const p of list.filter((x) => x.group === group)) options.append(new Option(p.label, p.id));
    presetSelect.append(options);
  }
}
presetSelect.addEventListener('change', () => {
  const preset = SYNTH_PRESETS.find((p) => p.id === presetSelect.value);
  presetSelect.value = '';
  if (!preset) return;
  applyPreset(model, currentSynth(), preset);
  showMixRole();
  scaleRoot.value = String(currentSynth().root);
  showKbBase();
  $('synthName').value = currentSynth().label;
  synthList.render();
  refreshBus(currentSynth());
  showVolume();
  synthControls.show(currentSynth().params);
  roll.render();
  persist();
  auditionLater();
});

// grid, scale, octave
const scaleRoot = $('scaleRoot');
NOTE_NAMES.forEach((n, i) => scaleRoot.append(new Option(n, String(i))));
const scaleType = $('scaleType');
for (const [id, s] of Object.entries(SCALES)) scaleType.append(new Option(s.label, id));

function setRaster(kind) {
  $('rasterStep').classList.toggle('selected', kind === 'step');
  $('rasterTriplet').classList.toggle('selected', kind === 'triplet');
  $('rasterFine').classList.toggle('selected', kind === 'fine');
  roll.setRaster(kind);
}
$('rasterStep').addEventListener('click', () => setRaster('step'));
$('rasterTriplet').addEventListener('click', () => setRaster('triplet'));
$('rasterFine').addEventListener('click', () => setRaster('fine'));
$('ghosts').addEventListener('click', () => {
  const on = $('ghosts').classList.toggle('selected');
  $('ghosts').setAttribute('aria-pressed', String(on));
  roll.setGhosts(on);
});
// selection keys of the piano roll. Captured first, so arrows do not bend and Cmd+X is not the octave key.
window.addEventListener('keydown', (e) => {
  if (!isEditable(e.target) && roll.handleKey(e)) e.stopImmediatePropagation();
}, { capture: true });

function viewChanged() {
  roll.render();
  showKbBase();
  persist();
}
scaleRoot.addEventListener('change', () => { currentSynth().root = parseInt(scaleRoot.value, 10); viewChanged(); });
scaleType.addEventListener('change', () => { currentSynth().scale = scaleType.value; viewChanged(); });

function selectSynth(i) {
  model.selectedSynth = i;
  const s = currentSynth();
  // the sounds panel and the sound settings take the color of the sound
  document.querySelectorAll('[data-tone="synth"]').forEach((el) => { el.dataset.color = s.color; });
  synthList.render();
  synthControls.show(s.params);
  showVolume();
  synthName.value = s.label;
  showMixRole();
  scaleRoot.value = String(s.root);
  scaleType.value = s.scale;
  roll.render();
  showKbBase();
  autoCurve?.render();
  persist();
}

// ---- Playback ----

let mode = null; // null | 'bar' | 'song'
const songMuted = () => mode === 'song' && muted.Song;

const sequencer = createSequencer({
  getContext,
  getBpm: () => Math.min(300, Math.max(30, model.bpm)),
  onNote: (synthIndex, note, when, seconds, synth) => {
    if (!songMuted() && !(mode === 'bar' && muted.Bar) && !mutedSynths.has(synth.id)) playSynth(synth, note, when, seconds);
  },
  onAuto: (synth, when) => player?.refreshBus(synth, when),
  onStop: (synth, when) => player?.stop(synth, when),
  onTick: (tick) => {
    // in the song, the notes and curves follow while the selected bar is playing
    const inBar = mode === 'song' && tick >= 0 ? barTickInSong(model, tick, currentBar(), (l) => mutedLanes.has(l)) : -1;
    autoCurve.setPlayhead(mode === 'bar' ? tick : inBar);
    if (mode === 'song') {
      roll.setPlayhead(inBar);
      song.setPlayhead(tick < 0 ? null : tick / TICKS_PER_STEP);
    } else {
      roll.setPlayhead(tick);
      song.setPlayhead(null);
    }
  },
});

// Play Bar is in the top bar; Song is there too
const playBtns = [$('playTop')];
const songBtns = [$('songPlayTop')];

function setMode(next) {
  if (next !== 'bar') stopRecording();
  if (sequencer.playing) sequencer.stop();
  autoCurve.setPlayhead(-1);
  model.synths.forEach((s) => refreshBus(s)); // effects back to the control values
  mode = next;
  playBtns.forEach((b) => { b.classList.toggle('playing', mode === 'bar'); b.textContent = mode === 'bar' ? 'Stop' : 'Bar'; });
  songBtns.forEach((b) => { b.classList.toggle('playing', mode === 'song'); b.textContent = mode === 'song' ? 'Stop' : 'Song'; });
  if (mode === 'bar') sequencer.start(barSource(model));
  if (mode === 'song') sequencer.start(songSource(model, (lane) => mutedLanes.has(lane)));
}

async function toggle(which) {
  await unlock();
  if (mode === which) setMode(null);
  else {
    if (which === 'song' && model.song.clips.length === 0) fillSong();
    setMode(which);
  }
}

// empty song: place all bars in order on the first lane
function fillSong() {
  let start = songSteps(model); // 0, the song is empty
  for (const bar of model.bars) {
    start = Math.ceil(start / slotGrid(bar)) * slotGrid(bar);
    if (start + bar.steps > SONG_STEPS) break;
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane: 0, start, length: bar.steps, offset: 0 });
    start += bar.steps;
  }
  song.render();
  persist();
}
playBtns.forEach((b) => b.addEventListener('click', () => toggle('bar')));
songBtns.forEach((b) => b.addEventListener('click', () => toggle('song')));

// space = start / stop song (not while typing in input fields)
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !e.repeat && !isEditable(e.target)) toggle('song');
});

// ---- Playing: computer keyboard, recording, chords, arpeggio ----

// key row like a piano: A = C, W = C#, S = D ... ; = E (an octave and a third)
const KEYS = {
  KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11,
  KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16,
};
let kbShift = 0; // octave shift of the keyboard (Z and X)
const kbBase = () => Math.min(108, Math.max(0, windowBase(currentSynth().octave) + 12 * kbShift));
// on-screen keyboard above the footer: two octaves from the same C as the computer keys
const pianoKeys = Array.from({ length: 25 }, (_, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = NOTE_NAMES[i % 12].includes('#') ? 'piano-key black' : 'piano-key';
  b.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    b.releasePointerCapture?.(e.pointerId);
    pressKey(`p${e.pointerId}`, Math.min(127, kbBase() + i), b);
  });
  $('pianoKeys').append(b);
  return b;
});
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (e) => releaseKey(`p${e.pointerId}`));
function showKbBase() {
  $('kbBase').textContent = noteName(kbBase());
  pianoKeys.forEach((b, i) => {
    b.textContent = b.ariaLabel = noteName(Math.min(127, kbBase() + i));
  });
}
// lowest key: C0 to C8 (MIDI 12 to 108)
function shiftKeyboard(octaves) {
  const next = kbBase() + 12 * octaves;
  if (next < 12 || next > 108) return;
  kbShift = Math.round((next - windowBase(currentSynth().octave)) / 12);
  showKbBase();
}
$('pianoDown').addEventListener('click', () => shiftKeyboard(-1));
$('pianoUp').addEventListener('click', () => shiftKeyboard(1));

const held = new Map(); // key code -> { voice, pitch, released, note, notes, startPos }
let recording = false;
const recBtn = $('rec');

function updateRecButtons() {
  recBtn.classList.toggle('selected', recording);
  recBtn.setAttribute('aria-pressed', String(recording));
}

// while recording, the nearest 16th or triplet step wins
function snap(pos) {
  const step = Math.round(pos / TICKS_PER_STEP) * TICKS_PER_STEP;
  const triplet = Math.round(pos / TICKS_PER_TRIPLET) * TICKS_PER_TRIPLET;
  return Math.abs(step - pos) <= Math.abs(triplet - pos)
    ? { tick: step, cell: TICKS_PER_STEP }
    : { tick: triplet, cell: TICKS_PER_TRIPLET };
}

// one key while recording: snap the start, length on release
function startRecord(entry, level = 1) {
  const pos = sequencer.position();
  const { tick, cell } = snap(pos);
  const ticks = barTicks(currentBar());
  const start = tick % ticks; // just before the end of the bar counts as beat 1
  entry.cell = cell;
  const notes = currentBar().synths[entry.synth.id];
  removeOverlap(notes, entry.pitch, start, cell, null);
  entry.note = { pitch: entry.pitch, start, length: Math.min(cell, ticks - start), level: Math.round(level * 100) / 100 };
  entry.ticks = ticks;
  entry.notes = notes;
  entry.startPos = pos;
  notes.push(entry.note);
  roll.render();
  persist();
}

function finishRecord(entry) {
  if (!entry.note) return;
  let d = sequencer.position() - entry.startPos;
  if (d < 0) d += entry.ticks;
  // end also on a 16th or triplet, at least one step
  const end = snap(entry.startPos + d).tick - snap(entry.startPos).tick;
  const length = Math.min(Math.max(entry.cell, end), entry.ticks - entry.note.start);
  removeOverlap(entry.notes, entry.pitch, entry.note.start, length, entry.note);
  entry.note.length = length;
  entry.note = null;
  roll.render();
  persist();
}

function removeOverlap(notes, pitch, start, length, keep) {
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (n !== keep && n.pitch === pitch && n.start < start + length && start < n.start + n.length) notes.splice(i, 1);
  }
}

function stopRecording() {
  if (!recording) return;
  recording = false;
  held.forEach(finishRecord);
  updateRecButtons();
}

recBtn.addEventListener('click', async () => {
  if (recording) return stopRecording();
  if (mode !== 'bar') await toggle('bar');
  recording = true;
  updateRecButtons();
});

// Notes keep playing after a menu or slider was used (it stays focused); only real typing wins
const isTyping = (target) => isEditable(target) && !target.matches('select, input[type="range"]');
window.addEventListener('keydown', async (e) => {
  if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  // a focused menu must not jump to an entry with that letter
  if (e.code in KEYS || e.code === 'KeyZ' || e.code === 'KeyX') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyZ' || e.code === 'KeyX') {
    shiftKeyboard(e.code === 'KeyX' ? 1 : -1);
    return;
  }
  const offset = KEYS[e.code];
  if (offset !== undefined) pressKey(e.code, Math.min(127, kbBase() + offset), pianoKeys[offset]);
});

// a note played live, from the computer keys or the on-screen keyboard
async function pressKey(id, pitch, button, level = 1, synth = currentSynth()) {
  if (held.has(id)) return;
  const entry = { pitch, synth, button, voice: null, released: false, note: null };
  held.set(id, entry);
  button?.classList.add('down');
  await unlock();
  if (entry.released) return;
  if (arpOn) { // arpeggio: the key feeds the arpeggiator instead of sounding itself
    entry.arp = true;
    arp.press(entry.pitch);
    return;
  }
  entry.voice = playSynth(synth, { pitch: entry.pitch, level }, getContext().currentTime, Infinity);
  if (recording && mode === 'bar') startRecord(entry, level);
}

function releaseKey(code) {
  const entry = held.get(code);
  if (!entry) return;
  held.delete(code);
  entry.released = true;
  if (![...held.values()].some((e) => e.button === entry.button)) entry.button?.classList.remove('down');
  if (entry.arp) {
    arp.release(entry.pitch);
    return;
  }
  // with legato several keys share one voice: release only when none is held
  const shared = entry.voice && [...held.values()].some((e) => e.voice === entry.voice);
  if (!shared) entry.voice?.release(getContext().currentTime);
  if (recording) finishRecord(entry);
}
window.addEventListener('keyup', (e) => releaseKey(e.code));
window.addEventListener('blur', () => [...held.keys()].filter((id) => !id.startsWith('midi:')).forEach(releaseKey));

// Pitch bend: the slider springs back to the middle, arrow up and down bend while held.
// The range (semitones) is in the sound under Playing. Bending is not recorded.
const bendInput = $('bend');
function setBend(amount) { // -1 to 1
  const synth = currentSynth();
  const range = synth.params.bendRange;
  bendInput.value = Math.round(amount * 100);
  if (isReady()) getPlayer().setBend(synth, amount * range * 100);
}
bendInput.addEventListener('input', () => setBend(parseInt(bendInput.value, 10) / 100));
const resetBend = () => setBend(0);
bendInput.addEventListener('pointerup', resetBend);
bendInput.addEventListener('pointercancel', resetBend);
bendInput.addEventListener('blur', resetBend);
const BEND_KEYS = { ArrowUp: 1, ArrowDown: -1 };
window.addEventListener('keydown', (e) => {
  if (e.repeat || isEditable(e.target) || !(e.code in BEND_KEYS)) return;
  setBend(BEND_KEYS[e.code]);
});
window.addEventListener('keyup', (e) => { if (e.code in BEND_KEYS) setBend(0); });

// USB MIDI: every connected device plays the selected sound (and records like the keyboard).
// Channel 10 (drum pads) plays the drum sound of the song that has the General MIDI role.
const GM_ROLES = {
  35: 'kick', 36: 'kick', 37: 'rim', 38: 'snare', 39: 'clap', 40: 'snare', 41: 'tomlow', 42: 'hat', 43: 'tomlow',
  44: 'pedalhat', 45: 'tommid', 46: 'open', 47: 'tommid', 48: 'tomhigh', 49: 'crash', 50: 'tomhigh', 51: 'ride',
  53: 'ridebell', 55: 'splash', 56: 'perc', 57: 'crash', 59: 'ride',
};
const pedals = new Set(); // devices and channels with the sustain pedal down
const sustained = new Set(); // ids of keys let go while the pedal is down

onMidi((e) => {
  if (e.type === 'on') $('midiNote').textContent = needsClick() ? 'Click the page once for sound' : `${midiName(e.key)} → ${midiName(e.note)}`;
  const source = `midi:${e.device}:${e.channel}`;
  if (e.type === 'on') {
    const drum = e.channel === 9 && model.synths.find((s) => roleOf(s) === GM_ROLES[e.note]);
    const id = `${source}:${e.note}`;
    if (sustained.delete(id)) releaseKey(id); // struck again under the pedal
    pressKey(id, drum ? drum.params.rootNote : e.note, drum ? null : pianoKeys[e.note - kbBase()], e.velocity, drum || currentSynth());
  } else if (e.type === 'off') {
    const id = `${source}:${e.note}`;
    if (pedals.has(source)) sustained.add(id);
    else releaseKey(id);
  } else if (e.type === 'sustain') {
    if (e.value) pedals.add(source);
    else {
      pedals.delete(source);
      for (const id of [...sustained]) if (id.startsWith(`${source}:`)) { sustained.delete(id); releaseKey(id); }
    }
  } else if (e.type === 'bend') {
    setBend(e.value);
  } else if (e.type === 'alloff') {
    const prefix = e.channel === null ? `midi:${e.device}:` : `${source}:`;
    for (const set of [pedals, sustained]) for (const id of set) if (`${id}:`.startsWith(prefix)) set.delete(id);
    for (const id of [...held.keys()]) if (id.startsWith(prefix)) releaseKey(id);
  }
});
function showMidiOctave(octave) {
  $('midiOctaveLabel').textContent = `Oct ${octave > 0 ? '+' : ''}${octave}`;
}
showMidiOctave(setOctaveProfile('studio'));
for (const [id, by] of [['midiOctaveDown', -1], ['midiOctaveUp', 1]]) {
  $(id).addEventListener('mousedown', (e) => e.preventDefault()); // the keys stay with the instrument
  $(id).addEventListener('click', () => showMidiOctave(stepOctave(by)));
}
startMidi((devices) => {
  $('midiOctave').hidden = !devices.length;
  const info = $('midiDevices');
  info.textContent = devices.length ? `MIDI: ${devices.join(', ')}` : '';
});

// chord selection and arpeggio
const chordType = $('chordType');
const CHORD_SHORT = { off: '1 note', power: 'Power' };
function setChord(id) {
  chordId = id;
  selectChip(chordType, id);
}
for (const [id, c] of Object.entries(CHORDS)) addChip(chordType, id, CHORD_SHORT[id] ?? c.label, `Chord on click: ${c.label}`, setChord);
addChip(chordType, 'stop', '✕ Stop', 'Place a stop mark: damps everything ringing there', setChord);
setChord(chordId);

const arpMode = $('arpMode');
let arpModeId = 'up';
function setArpMode(id) {
  arpModeId = id;
  selectChip(arpMode, id);
}
for (const [id, label] of Object.entries(ARP_MODES)) addChip(arpMode, id, label, `Arpeggio direction: ${label}`, setArpMode);
setArpMode(arpModeId);

// button group as single choice
function addChip(group, id, text, title, onPick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.dataset.id = id;
  b.textContent = text;
  b.title = title;
  b.addEventListener('click', () => onPick(id));
  group.append(b);
}
function selectChip(group, id) {
  for (const b of group.children) {
    b.classList.toggle('selected', b.dataset.id === id);
    b.setAttribute('aria-pressed', String(b.dataset.id === id));
  }
}

// real-time arpeggiator
const arpRate = $('arpRate');
for (const [id, label] of Object.entries(ARP_RATES)) arpRate.append(new Option(`Rate: ${label}`, id));
arpRate.value = '1/16';
const arpOct = $('arpOct');
[1, 2, 3].forEach((n) => arpOct.append(new Option(n === 1 ? '1 octave' : `${n} octaves`, String(n))));

let arpOn = false;
const arp = createArpLive({
  getContext,
  getBpm: () => Math.min(300, Math.max(30, model.bpm)),
  getSettings: () => ({ mode: arpModeId, rate: arpRate.value, octaves: parseInt(arpOct.value, 10) }),
  // during playback the arpeggiator starts on the next grid step
  align(stepSeconds) {
    if (!sequencer.playing) return 0;
    const tickSeconds = 60 / Math.min(300, Math.max(30, model.bpm)) / 12;
    const stepTicks = stepSeconds / tickSeconds;
    const pos = sequencer.position();
    return (Math.ceil(pos / stepTicks - 1e-6) * stepTicks - pos) * tickSeconds;
  },
  play(pitch, time, gate) {
    playSynth(currentSynth(), { pitch, level: 1 }, time, gate);
    if (!recording || mode !== 'bar') return;
    // while recording, every arpeggio note lands in the roll as soon as it sounds
    const entry = { pitch, note: null };
    setTimeout(() => {
      if (!recording || mode !== 'bar') return;
      startRecord(entry);
      setTimeout(() => finishRecord(entry), gate * 1000);
    }, Math.max(0, (time - getContext().currentTime) * 1000));
  },
});
$('arpLive').addEventListener('click', () => {
  arpOn = !arpOn;
  if (!arpOn) arp.clear();
  $('arpLive').classList.toggle('selected', arpOn);
  $('arpLive').setAttribute('aria-pressed', String(arpOn));
});

$('arpLatch').addEventListener('click', () => {
  const on = $('arpLatch').getAttribute('aria-pressed') !== 'true';
  $('arpLatch').classList.toggle('selected', on);
  $('arpLatch').setAttribute('aria-pressed', String(on));
  arp.setLatch(on);
});

let arpUndo = null; // { notes, before }
$('arpApply').addEventListener('click', () => {
  const notes = currentBar().synths[currentSynth().id];
  const cell = Math.max(1, Math.round((DIVISIONS[arpRate.value] ?? 0.25) * 12)); // the rate selection sets the step size
  const result = arpeggiate(notes, arpModeId, cell);
  if (!notes.some((a) => a.length > cell && notes.filter((b) => b.start === a.start && b.length === a.length).length > 1)) {
    const btn = $('arpApply'); // nothing to do: short hint instead of silently doing nothing
    btn.textContent = 'Chord too short';
    setTimeout(() => { btn.textContent = 'Arpeggio'; }, 1800);
    return;
  }
  arpUndo = { notes, before: notes.map((n) => ({ ...n })) };
  notes.splice(0, notes.length, ...result);
  $('arpUndo').disabled = false;
  roll.render();
  persist();
});
$('arpUndo').addEventListener('click', () => {
  if (!arpUndo) return;
  arpUndo.notes.splice(0, arpUndo.notes.length, ...arpUndo.before);
  arpUndo = null;
  $('arpUndo').disabled = true;
  roll.render();
  persist();
});

// ---- Header ----

// button that only acts on the second click
function confirmButton(btn, question, action) {
  const content = [...btn.childNodes]; // text or icon
  let wait = null;
  btn.addEventListener('click', () => {
    if (wait === null) {
      btn.textContent = question;
      wait = setTimeout(() => { btn.replaceChildren(...content); wait = null; }, 3000);
      return;
    }
    clearTimeout(wait);
    wait = null;
    btn.replaceChildren(...content);
    action();
  });
}

// briefly show a message on the button
function flash(btn, text) {
  const content = [...btn.childNodes];
  btn.textContent = text;
  setTimeout(() => { btn.replaceChildren(...content); }, 2500);
}

confirmButton($('reset'), 'Delete all songs?', () => {
  clear();
  location.reload();
});

// ---- Songs ----

const songSelect = $('songSelect');
const titleInput = $('songTitle');
// one menu for both: "Empty" at the top, then your own songs, below them new ones from templates
function group(label, options) {
  const el = document.createElement('optgroup');
  el.label = label;
  el.append(...options);
  return el;
}
function showSongs() {
  const option = (t) => new Option(t.label, `new:${t.id}`);
  songSelect.replaceChildren(
    new Option('Songs …', ''),
    ...TEMPLATES.map(option),
    document.createElement('hr'),
    group('My songs', songs().map((s) => new Option(s.id === currentId() ? `✓ ${s.title}` : s.title, `song:${s.id}`))),
  );
  titleInput.value = currentTitle();
}
showSongs();

// save the current state, select another song and reload
function openSong(id) {
  store(snapshot(model));
  selectSong(id);
  location.reload();
}
function newSong(btn, title, data) {
  try {
    openSong(addSong(title, data));
  } catch {
    flash(btn, 'Storage full');
  }
}

titleInput.addEventListener('change', () => {
  if (titleInput.value.trim()) renameSong(titleInput.value);
  showSongs();
});
titleInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') titleInput.blur(); });

$('songCopy').addEventListener('click', (e) => newSong(e.currentTarget, `${currentTitle()} copy`, snapshot(model)));
confirmButton($('songDelete'), 'Sure?', () => {
  // there is always a song: after the last one comes an empty one
  if (!removeSong()) selectSong(addSong('Untitled', snapshot(createModel())));
  location.reload();
});

// open a song or create one from a template (existing ones are kept)
songSelect.addEventListener('change', () => {
  const [kind, id] = songSelect.value.split(':');
  songSelect.value = '';
  if (kind === 'song' && id !== currentId()) openSong(id);
  const t = kind === 'new' && TEMPLATES.find((o) => o.id === id);
  if (t) newSong($('songCopy'), t.id === 'empty' ? 'Untitled' : t.label, snapshot(createModel(t.id)));
});

// ---- Files ----

const BACKUP_FORMAT = 'beat-studio-backup';
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD
const isSong = (data) => data?.format === FORMAT && Array.isArray(data.bars);
// checked state from file data
const cleanSong = (data) => {
  const open = METER;
  const song = snapshot(restore(createModel('empty'), data));
  setMeter(open);
  return song;
};

function onFile(btn, input, maxBytes, handle) {
  btn.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = ''; // so the same file can be chosen again later
    if (!file) return;
    try {
      handle(await readJsonFile(file, maxBytes), file);
    } catch (e) {
      flash(btn, e?.name === 'QuotaExceededError' ? 'Storage full' : 'Invalid');
    }
  });
}

$('download').addEventListener('click', () => {
  downloadJson({ ...snapshot(model), title: currentTitle() }, `${fileName(currentTitle())}.json`);
});

// import always creates a new song
onFile($('upload'), $('uploadFile'), undefined, (data, file) => {
  if (!isSong(data)) throw new Error('not a Beat Studio file');
  const title = typeof data.title === 'string' ? data.title : file.name.replace(/\.json$/i, '');
  openSong(addSong(title, cleanSong(data)));
});

$('backup').addEventListener('click', () => {
  store(snapshot(model));
  const all = songs().map((s) => ({ ...loadSong(s.id), title: s.title })).filter(isSong);
  downloadJson({ format: BACKUP_FORMAT, songs: all }, `beat-studio-all-${today()}.json`);
});

// adds the songs from the backup; identical ones are skipped
onFile($('restore'), $('restoreFile'), 50 * 1024 * 1024, (data) => {
  if (data?.format !== BACKUP_FORMAT || !Array.isArray(data.songs)) throw new Error('not a backup');
  store(snapshot(model));
  const key = (title, song) => JSON.stringify([title, cleanSong(song)]);
  const have = new Set(songs().map((s) => key(s.title, loadSong(s.id))));
  for (const song of data.songs.filter(isSong)) {
    if (!have.has(key(song.title, song))) addSong(song.title, cleanSong(song));
  }
  location.reload();
});

// one instrument (name and sound, no notes)
$('synthDownload').addEventListener('click', () => {
  const { id, color, ...synth } = currentSynth();
  downloadJson({ format: INSTRUMENT_FORMAT, synth }, `${fileName(synth.label)}.instrument.json`);
});
onFile($('synthUpload'), $('synthFile'), undefined, (data) => {
  const i = importSynth(model, data);
  if (i < 0) return flash($('synthUpload'), 'No room');
  selectSynth(i);
  refreshBus(currentSynth());
  auditionLater();
});

// MIDI: notes only, no sounds
$('songMidi').addEventListener('click', () => {
  if (model.song.clips.length === 0) return;
  download(new Blob([buildMidi(model, 'song')], { type: 'audio/midi' }), `${fileName(currentTitle())}.mid`);
});
$('barMidi').addEventListener('click', () => {
  download(new Blob([buildMidi(model, 'bar')], { type: 'audio/midi' }), `${fileName(currentTitle())}-bar-${model.selectedBar + 1}.mid`);
});

// runs a WAV export while its button counts the percent; a second click is ignored meanwhile
function wavButton(id, run) {
  const button = $(id);
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    const label = button.textContent;
    button.style.minWidth = `${button.offsetWidth}px`; // no jumping while the number changes
    button.disabled = true;
    try {
      await run((percent) => { button.textContent = `${percent} %`; });
    } finally {
      button.disabled = false;
      button.textContent = label;
      button.style.minWidth = '';
    }
  });
}

wavButton('exportSong', (progress) => {
  if (model.song.clips.length === 0) return;
  return exportSong(model, fileName(currentTitle()), { lanes: mutedLanes, synths: mutedSynths }, progress);
});
// selected bar as WAV (muted sounds are left out)
wavButton('barWav', (progress) => exportBar(model, fileName(currentTitle()), { synths: mutedSynths }, progress));
wavButton('export', (progress) => exportSound(model, currentSynth(), testPitch(currentSynth()), fileName(currentSynth().label), progress));

// ---- Undo ----

// apply a remembered state to the running model (without reload) and redraw everything
function applyState(data) {
  const next = restore(createModel('empty'), data);
  for (const y of model.synths) if (!next.synths.some((x) => x.id === y.id)) player?.removeSynth(y.id);
  for (const y of next.synths) y.octave = model.synths.find((x) => x.id === y.id)?.octave ?? y.octave;
  const { nextId, ...rest } = next;
  Object.assign(model, rest, { nextId: Math.max(model.nextId, nextId) });

  bpmInput.value = model.bpm;
  barsChanged();
  selectSynth(model.selectedSynth);
  model.synths.forEach((y) => refreshBus(y));
}

// ---- Automation ----

const autoCurve = createAutomationCurve($('automation'), {
  sources: {
    s: { container: $('synthPanels'), prefix: 'sp', getItem: currentSynth },
  },
  getBar: currentBar,
  getBarNumber: () => model.selectedBar + 1,
  onChange: persist,
});
$('bendTitle').addEventListener('click', () => autoCurve.toggle('s', 'bend'));
$('volumeTitle').addEventListener('click', () => autoCurve.toggle('s', 'outLevel'));
// the dashed line follows the control
$('synthPanels').addEventListener('input', () => autoCurve.draw());

// ---- Start ----

startScope($('scope'), getAnalyser);
setupFolding();
selectSynth(model.selectedSynth);
history = createHistory(model, { undoButton: $('undo'), redoButton: $('redo'), snapshot, apply: applyState });
