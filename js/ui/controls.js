// The sound panel, built from the controls of the synth: one column per stage of the signal path,
// from the sources on the left to the modulation, all controls visible, as on synth2.html.
// Every control shows what moves it.

import { createDrawPad } from '../synth2/drawpad.js';
import { wake } from '../synth2/wake.js';
import { GROUPS, SOURCES, TARGETS, SLOT_COUNT, FX_ORDER } from '../synth2/params.js';

const COLUMNS = ['Sources', 'Resonators', 'Filters', 'Effects', 'LFOs', 'Modulation'];
export function createControls(container, onChange, prefix = 'p') {
  const inputs = {}; // id -> { input, display, def, mods, field }
  const values = {};
  const slotRows = [];
  const pads = []; // { def, pad, field }
  const titles = Object.fromEntries(GROUPS.flatMap((g) => g.controls.map((c) => [c.id, `${g.title}: ${c.label}`])));
  const columns = {};
  const panels = []; // { id, panel }
  for (const name of COLUMNS) {
    columns[name] = el('div', 'column');
    columns[name].append(el('h3', 'column-title', name));
    container.append(columns[name]);
  }

  for (const group of GROUPS) {
    const panel = el('div', 'panel');
    panel.append(el('h3', '', group.title), ...group.controls.map(buildField));
    columns[group.column].append(panel);
    panels.push({ id: group.id, panel });
  }

  const matrix = el('div', 'panel');
  matrix.append(el('h3', '', 'What moves what'));
  for (let n = 1; n <= SLOT_COUNT; n++) matrix.append(buildSlot(n));
  columns.Modulation.firstChild.after(matrix);

  function change(id, value) {
    values[id] = value;
    // the part this control belongs to is off: switch it on
    for (const [other, on] of Object.entries(wake(values, id))) {
      values[other] = on;
      const [, n, part] = other.match(/^mod(\d+)(Source|Target|Amount)$/) ?? [];
      if (n) {
        slotRows[n - 1][part.toLowerCase()].value = on;
        update();
      }
      if (inputs[other]) {
        inputs[other].input.value = on;
        showValue(other, on);
      }
      onChange(other, on);
    }
    update();
    onChange(id, value);
    // "drawn" chosen for the first time: keep what the field shows
    const chosen = value === 'drawn' && pads.find((p) => p.def.of === id);
    // the field still shows the previous shape here
    if (chosen && !values[chosen.def.id]) {
      values[chosen.def.id] = chosen.pad.value();
      onChange(chosen.def.id, values[chosen.def.id]);
    }
    showPads();
  }

  // drawing into the field switches the select to "drawn"
  function buildPad(def) {
    const field = el('div', 'field');
    const pad = createDrawPad((drawing) => {
      values[def.id] = drawing;
      onChange(def.id, drawing);
      if (values[def.of] !== 'drawn') {
        inputs[def.of].input.value = 'drawn';
        change(def.of, 'drawn');
      }
    });
    field.append(pad.element);
    pads.push({ def, pad, field });
    return field;
  }

  function showPads() {
    for (const { def, pad } of pads) {
      const width = values[def.of.replace('Wave', 'Width')];
      pad.show(values[def.of], values[def.id], { width, lfo: def.of.startsWith('lfo') });
    }
  }

  function buildField(def) {
    if (def.type === 'draw') return buildPad(def);
    const field = el('div', 'field');
    const id = `${prefix}-${def.id}`;
    const head = el('div', 'field-head');
    const label = el('label', '', def.label);
    label.htmlFor = id;
    head.append(label);
    let input, display = null;
    if (def.type === 'select') {
      input = el('select');
      for (const value of def.options) input.append(option(value, value));
    } else {
      input = el('input');
      input.type = 'range';
      input.min = def.min;
      input.max = def.max;
      input.step = def.step;
      display = el('span', 'field-value');
      head.append(display);
    }
    input.id = id;
    const mods = el('div', 'mods');
    inputs[def.id] = { input, display, def, mods, field };
    input.addEventListener('input', () => {
      const value = def.type === 'range' ? parseFloat(input.value) : input.value;
      showValue(def.id, value);
      change(def.id, value);
    });
    field.append(head, input, mods);
    return field;
  }

  function buildSlot(n) {
    const row = el('div', 'modslot');
    const choice = (id, list, name) => {
      const select = el('select');
      select.ariaLabel = `${name} ${n}`;
      for (const value of list) select.append(option(value, value === 'off' ? `${name} …` : titles[value] ?? value));
      select.addEventListener('input', () => change(id, select.value));
      return select;
    };
    const source = choice(`mod${n}Source`, SOURCES, 'Source');
    const target = choice(`mod${n}Target`, Object.keys(TARGETS), 'Target');
    const amount = el('input');
    Object.assign(amount, { type: 'range', min: -1, max: 1, step: 0.01, ariaLabel: `Amount ${n}` });
    amount.addEventListener('input', () => change(`mod${n}Amount`, parseFloat(amount.value)));
    const output = el('span', 'field-value');
    const line = el('div', 'modslot-amount');
    line.append(amount, output);
    row.append(source, target, line);
    slotRows.push({ n, source, target, amount, output });
    return row;
  }

  // dim the parts that are switched off: their values are not heard until one is turned
  function showActive() {
    const used = slotRows.filter((s) => s.source.value !== 'off' && s.target.value !== 'off');
    const sources = new Set(used.map((s) => s.source.value));
    const moved = new Set(used.map((s) => s.target.value));
    for (const { id, panel } of panels) panel.classList.toggle('off', !isHeard(id, values, sources, moved));
  }

  // list the modulation at the controls it moves, show the amounts
  function update() {
    showActive();
    for (const s of slotRows) s.output.textContent = s.amount.value;
    for (const { mods } of Object.values(inputs)) mods.textContent = '';
    for (const { source, target, amount } of slotRows) {
      if (source.value === 'off' || target.value === 'off') continue;
      const ids = target.value === 'pitch' ? ['osc1Semi', 'osc2Semi', 'osc3Semi'] : [target.value.replace(/^osc(\d)Pitch$/, 'osc$1Semi')];
      for (const id of ids) if (inputs[id]) inputs[id].mods.textContent += `← ${source.value} (${amount.value}) `;
    }
  }

  function showValue(id, value) {
    const { display, def } = inputs[id];
    if (display) display.textContent = `${Math.round(value * 1000) / 1000}${def.unit}`;
  }

  return {
    // set the controls to a sound's values (without firing onChange)
    show(shown) {
      for (const id of Object.keys(inputs)) {
        inputs[id].input.value = shown[id];
        values[id] = shown[id];
        showValue(id, shown[id]);
      }
      for (const { def } of pads) values[def.id] = shown[def.id];
      showPads();
      for (const s of slotRows) {
        s.source.value = shown[`mod${s.n}Source`];
        s.target.value = shown[`mod${s.n}Target`];
        s.amount.value = shown[`mod${s.n}Amount`];
        for (const part of ['Source', 'Target', 'Amount']) values[`mod${s.n}${part}`] = shown[`mod${s.n}${part}`];
      }
      update();
    },
  };
}

// is the part of the synth with this panel switched on? (see wake.js for what switches it on)
function isHeard(id, v, sources, moved) {
  const up = (...ids) => ids.some((i) => v[i] > 0 || moved.has(i));
  if (/^(lfo\d|env[234])$/.test(id)) return sources.has(id);
  if (/^filter\d$/.test(id)) return v[`${id}Type`] !== 'off';
  if (id === 'osc1') return up('osc1Level', 'fm2to1', 'ring');
  if (id === 'osc2') return up('osc2Level', 'fm2to1', 'ring');
  if (id === 'osc3') return up('osc3Level', 'fm3to2');
  if (id === 'mix') return up('noiseLevel', 'fm2to1', 'fm3to2', 'ring') || v.sync === 'on';
  if (id === 'string') return up('stringLevel');
  if (id === 'body') return up('bodyLevel');
  if (id === 'touch') return up('knockLevel');
  if (id === 'feedback') return up('fbAmount');
  if (id.startsWith('fx-')) {
    const type = id.slice(3);
    const amount = { drive: 'driveMix', compressor: 'compAmount', cabinet: 'cabMix', chorus: 'chorusMix', phaser: 'phaserMix', flanger: 'flangerMix', delay: 'delayMix', reverb: 'reverbMix', resonance: 'resonanceMix' }[type];
    return FX_ORDER.some((slot) => v[slot] === type) && (!amount || up(amount));
  }
  return true;
}

function option(value, text) {
  const o = el('option', '', text);
  o.value = value;
  return o;
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
