// Automation: one drawn curve per bar and control, one value per tick.
// bar.auto[key] = [one value per tick, a curve shorter than the bar holds its last value], key = 's:<sound id>:<parameter>'.

import { GROUPS } from './synth2/params.js';
import { TICKS_PER_MEASURE, MAX_BAR_TICKS } from './constants.js';

const ranges = (groups) => new Map(groups.flatMap((g) => g.controls)
  .filter((c) => c.type === 'range')
  .map((c) => [c.id, c]));
const DEFS = { s: ranges(GROUPS) };
// Bend is not a sound control (it springs back) but has a curve too: percent of the bend range
DEFS.s.set('bend', { id: 'bend', label: 'Bend', min: -100, max: 100, step: 1, unit: ' %' });

export const autoDef = (kind, param) => DEFS[kind]?.get(param);
export const autoKey = (kind, id, param) => `${kind}:${id}:${param}`;

export function clampValue(def, v) {
  const snapped = def.min + Math.round((v - def.min) / def.step) * def.step;
  return Math.min(def.max, Math.max(def.min, Number(snapped.toFixed(4))));
}

// the sound with the curve values at this tick. Without a curve the original is returned.
export function automated(bar, item, tick) {
  const prefix = `s:${item.id}:`;
  let params = null;
  for (const [key, values] of Object.entries(bar.auto ?? {})) {
    if (!key.startsWith(prefix)) continue;
    params ??= { ...item.params };
    params[key.slice(prefix.length)] = values[Math.min(tick, values.length - 1)];
  }
  return params ? { ...item, params } : item;
}

// validate stored curves
export function restoreAuto(model, raw) {
  const auto = {};
  for (const [key, values] of Object.entries(raw ?? {})) {
    const [kind, id, param] = key.split(':');
    const items = kind === 's' ? model.synths : null;
    const def = items && autoDef(kind, param);
    if (!def || !items.some((x) => x.id === id)) continue;
    if (!Array.isArray(values) || values.length < TICKS_PER_MEASURE / 4 || values.length > MAX_BAR_TICKS || !values.every(Number.isFinite)) continue;
    auto[key] = values.map((v) => clampValue(def, v));
  }
  return auto;
}
