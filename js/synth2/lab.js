// Test page for the new synth (synth2.html): all controls, the modulation slots and a keyboard.

import { createDrawPad } from './drawpad.js';
import { GROUPS, DEFAULTS, SOURCES, TARGETS, SLOT_COUNT } from './params.js';

const STORE = 'synth2-lab';
import { SYNTH_PRESETS } from '../audio/presets.js';

const PRESETS = Object.fromEntries(SYNTH_PRESETS.map((p) => [p.label, p.values]));

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let params = { ...DEFAULTS };
try { params = { ...params, ...JSON.parse(localStorage.getItem(STORE)) }; } catch { /* start fresh */ }

let audio = null; // { ctx, node, analyser }
async function start() {
  const ctx = new AudioContext();
  await ctx.audioWorklet.addModule(new URL('./worklet.js', import.meta.url));
  const node = new AudioWorkletNode(ctx, 'synth2', { numberOfInputs: 0, outputChannelCount: [2] });
  const analyser = new AnalyserNode(ctx, { fftSize: 1024 });
  node.connect(analyser).connect(ctx.destination);
  node.port.postMessage({ type: 'params', params });
  node.port.postMessage({ type: 'bpm', bpm: Number($('bpm').value) });
  node.onprocessorerror = () => { $('status').textContent = 'The synth stopped with an error. Reload the page.'; };
  audio = { ctx, node, analyser };
  draw();
}
let starting = null;
async function send(message) {
  await (starting ??= start());
  if (audio.ctx.state === 'suspended') await audio.ctx.resume();
  audio.node.port.postMessage(message);
}

function set(id, value) {
  params[id] = value;
  localStorage.setItem(STORE, JSON.stringify(params));
  if (audio) audio.node.port.postMessage({ type: 'params', params: { [id]: value } });
  if (id.startsWith('mod')) showMods();
}

// ---- controls ----
const inputs = {};
const badges = {};
const labels = Object.fromEntries(GROUPS.flatMap((g) => g.controls.map((c) => [c.id, `${g.title}: ${c.label}`])));

const pads = [];
function showPads() {
  for (const { def, pad } of pads) {
    pad.show(params[def.of], params[def.id], { width: params[def.of.replace('Wave', 'Width')], lfo: def.of.startsWith('lfo') });
  }
}
// drawing into the field switches the select to "drawn"
function drawControl(def) {
  const pad = createDrawPad((drawing) => {
    set(def.id, drawing);
    if (params[def.of] !== 'drawn') { set(def.of, 'drawn'); inputs[def.of](); }
  });
  pads.push({ def, pad });
  return el('div', { className: 'field' }, pad.element);
}

function control(def) {
  if (def.type === 'draw') return drawControl(def);
  const output = el('output');
  const input = def.type === 'select'
    ? el('select', {}, ...def.options.map((o) => el('option', { value: o, textContent: o })))
    : el('input', { type: 'range', min: def.min, max: def.max, step: def.step });
  input.id = def.id;
  const show = () => { if (def.type === 'range') output.textContent = `${Number(input.value)}${def.unit}`; };
  input.addEventListener('input', () => {
    const value = def.type === 'range' ? Number(input.value) : input.value;
    const chosen = value === 'drawn' && pads.find((p) => p.def.of === def.id);
    if (chosen && !params[chosen.def.id]) set(chosen.def.id, chosen.pad.value()); // keep the shape shown
    set(def.id, value);
    show();
    showPads();
  });
  inputs[def.id] = () => { input.value = params[def.id]; show(); };
  badges[def.id] = el('div', { className: 'mods' });
  return el('div', { className: 'field' }, el('label', { htmlFor: def.id, textContent: def.label }), input, ...(def.type === 'range' ? [output] : []), badges[def.id]);
}

const columns = {};
for (const name of ['Sources', 'Resonators', 'Filters', 'Effects', 'LFOs', 'Modulation']) {
  columns[name] = el('div', {}, el('h2', { textContent: name }));
  $('panels').append(columns[name]);
}
for (const group of GROUPS) columns[group.column].append(el('section', {}, el('h3', { textContent: group.title }), ...group.controls.map(control)));

const matrix = el('section', {}, el('h3', { textContent: 'What moves what' }));
for (let n = 1; n <= SLOT_COUNT; n++) {
  const choice = (id, values, name) => {
    const s = el('select', { ariaLabel: `${name} ${n}` }, ...values.map((v) => el('option', { value: v, textContent: v === 'off' ? `${name} …` : labels[v] ?? v })));
    s.addEventListener('input', () => set(id, s.value));
    inputs[id] = () => { s.value = params[id]; };
    return s;
  };
  const output = el('output');
  const amount = el('input', { type: 'range', min: -1, max: 1, step: 0.01, ariaLabel: `Amount ${n}` });
  amount.addEventListener('input', () => { output.textContent = amount.value; set(`mod${n}Amount`, Number(amount.value)); });
  inputs[`mod${n}Amount`] = () => { amount.value = params[`mod${n}Amount`]; output.textContent = amount.value; };
  matrix.append(el('div', { className: 'slot' }, choice(`mod${n}Source`, SOURCES, 'Source'), choice(`mod${n}Target`, Object.keys(TARGETS), 'Target'), el('label', {}, amount, output)));
}
columns.Modulation.prepend(columns.Modulation.firstChild, matrix);

// every control shows what moves it
function showMods() {
  for (const node of Object.values(badges)) node.textContent = '';
  for (let n = 1; n <= SLOT_COUNT; n++) {
    const source = params[`mod${n}Source`];
    const target = params[`mod${n}Target`];
    if (source === 'off' || target === 'off') continue;
    const ids = target === 'pitch' ? [1, 2, 3].map((o) => `osc${o}Semi`) : [target.replace(/^osc(\d)Pitch$/, 'osc$1Semi')];
    for (const id of ids) if (badges[id]) badges[id].textContent += `← ${source} (${params[`mod${n}Amount`]}) `;
  }
}

function showAll() {
  Object.values(inputs).forEach((f) => f());
  showPads();
  showMods();
}
showAll();

$('preset').append(el('option', { value: '', textContent: '…' }), ...Object.keys(PRESETS).map((name) => el('option', { textContent: name })));
$('preset').addEventListener('change', () => {
  if (!($('preset').value in PRESETS)) return;
  params = { ...DEFAULTS, ...PRESETS[$('preset').value] };
  localStorage.setItem(STORE, JSON.stringify(params));
  audio?.node.port.postMessage({ type: 'params', params });
  showAll();
  $('preset').blur();
});
$('bpm').addEventListener('change', () => audio?.node.port.postMessage({ type: 'bpm', bpm: Number($('bpm').value) }));
$('panic').addEventListener('click', () => send({ type: 'panic' }));

// ---- keyboard ----
const CODES = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK'];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const held = new Map(); // key or pointer -> { note, button }
let base = 48;

const buttons = Array.from({ length: 25 }, (_, i) => {
  const b = el('button', { type: 'button', textContent: NAMES[i % 12], className: NAMES[i % 12].includes('#') ? 'black' : '' });
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(`p${e.pointerId}`, base + i, b); });
  $('keys').append(b);
  return b;
});
function press(key, note, button) {
  if (held.has(key)) return;
  held.set(key, { note, button });
  button?.classList.add('down');
  send({ type: 'on', note, velocity: 0.9 });
}
function lift(key) {
  const h = held.get(key);
  if (!h) return;
  held.delete(key);
  h.button?.classList.remove('down');
  send({ type: 'off', note: h.note });
}
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (e) => lift(`p${e.pointerId}`));
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyZ') { base = Math.max(24, base - 12); return; }
  if (e.code === 'KeyX') { base = Math.min(72, base + 12); return; }
  const i = CODES.indexOf(e.code);
  if (i >= 0) { e.preventDefault(); press(e.code, base + i, buttons[i]); }
});
window.addEventListener('keyup', (e) => lift(e.code));
window.addEventListener('blur', () => [...held.keys()].forEach(lift));

function draw() {
  const data = new Float32Array(audio.analyser.fftSize);
  const g = $('scope').getContext('2d');
  const frame = () => {
    audio.analyser.getFloatTimeDomainData(data);
    g.clearRect(0, 0, 240, 40);
    g.strokeStyle = '#ffb454';
    g.beginPath();
    for (let x = 0; x < 240; x++) g.lineTo(x, 20 - data[x * 4] * 20);
    g.stroke();
    requestAnimationFrame(frame);
  };
  frame();
}
