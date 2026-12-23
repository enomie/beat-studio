// Checks of what somebody has set: sound controls, notes and automation curves of a model or of
// stored data. Modulation may push values past their limits, that is intended and not checked here.

import { report } from './report.js';
import { DEFAULTS, GROUPS, SOURCES, TARGETS } from './synth2/params.js';
import { autoDef } from './automation.js';
import { TICKS_PER_STEP } from './constants.js';

const SPECS = new Map(GROUPS.flatMap((g) => g.controls).map((c) => [c.id, c]));
const show = (v) => JSON.stringify(v)?.slice(0, 40);

export function checkParams(where, params) {
  for (const [id, value] of Object.entries(params ?? {})) {
    if (id === 'bend') continue;
    if (!Object.hasOwn(DEFAULTS, id)) { report(`${where}: unknown control "${id}"`); continue; }
    const spec = SPECS.get(id);
    const bad = () => report(`${where}: ${id} = ${show(value)} is not allowed`);
    if (typeof value !== typeof DEFAULTS[id]) bad();
    else if (spec?.type === 'select') { if (!spec.options.includes(value)) bad(); }
    else if (spec?.type === 'draw') continue;
    else if (typeof value === 'number') {
      const { min, max } = spec ?? { min: -1, max: 1 }; // modulation amounts
      if (!(value >= min && value <= max)) report(`${where}: ${id} = ${value}, allowed ${min} to ${max}`);
    } else if (!(id.endsWith('Source') ? SOURCES.includes(value) : Object.hasOwn(TARGETS, value))) bad();
  }
}

function checkNotes(where, notes, barTicks) {
  notes.forEach((n, i) => {
    const at = `${where}, note ${i + 1} (pitch ${n.pitch}, start ${n.start}, length ${n.length})`;
    if (!Number.isInteger(n.pitch) || n.pitch < 0 || n.pitch > 127) report(`${at}: pitch not 0 to 127`);
    if (!(n.level > 0 && n.level <= 1)) report(`${at}: level ${n.level} not above 0 up to 1`);
    if (!Number.isInteger(n.start * 2) || !Number.isInteger(n.length * 2) || n.start < 0 || n.length < 1) report(`${at}: start or length invalid`);
    if (n.start + n.length > barTicks) report(`${at}: reaches beyond the end of the bar (${barTicks} ticks)`);
    const other = notes.slice(0, i).find((o) => o.pitch === n.pitch && o.start < n.start + n.length && n.start < o.start + o.length);
    if (other) report(`${at}: overlaps a note of the same pitch at ${other.start}`);
  });
}

// a note of a song in js/songs/ is cut at the end of its bar: say so
export function fitLength(where, start, length, barTicks) {
  if (start + length > barTicks) report(`${where}: note at tick ${start} with length ${length} is cut at the end of the bar (${barTicks})`);
  return Math.min(length, barTicks - start);
}

export function checkModel(source, model) {
  const synths = Array.isArray(model?.synths) ? model.synths : [];
  const label = (id) => synths.find((s) => s.id === id)?.label;
  for (const s of synths) checkParams(`${source}, ${s.label}`, s.params);
  (Array.isArray(model?.bars) ? model.bars : []).forEach((bar, i) => {
    const where = `${source}, bar ${bar.name ?? i + 1}`;
    for (const [id, notes] of Object.entries(bar.synths ?? {})) {
      if (label(id) === undefined) { if (notes.length) report(`${where}: notes for a sound that does not exist (${id})`); continue; }
      checkNotes(`${where}, ${label(id)}`, notes, bar.steps * TICKS_PER_STEP);
    }
    for (const [key, values] of Object.entries(bar.auto ?? {})) {
      const [kind, id, param] = key.split(':');
      const def = autoDef(kind, param);
      if (!def || label(id) === undefined) { report(`${where}: curve "${key}" has no sound or control`); continue; }
      const wrong = values.find((v) => !(v >= def.min && v <= def.max));
      if (wrong !== undefined) report(`${where}, ${label(id)}: curve ${param} reaches ${wrong}, allowed ${def.min} to ${def.max}`);
    }
  });
}
