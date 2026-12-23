// Drawn waves: one cycle as 128 points (-100..100), stored as text "a,b,c,...".

export const DRAW_POINTS = 128;
const SIZE = 2048;

export const isDrawn = (value) => /^-?\d{1,3}(,-?\d{1,3}){127}$/.test(value);

const parsed = new Map();
const tables = new Map();
function cached(map, key, make) {
  let value = map.get(key);
  if (!value) {
    if (map.size >= 32) map.clear(); // drawing makes many short-lived versions
    map.set(key, (value = make()));
  }
  return value;
}

// the points as -1..1; without a drawing: a sine
export const drawnPoints = (csv) => cached(parsed, csv, () => (isDrawn(csv)
  ? Float32Array.from(csv.split(','), (x) => Math.max(-1, Math.min(1, x / 100)))
  : Float32Array.from({ length: DRAW_POINTS }, (_, i) => Math.sin((2 * Math.PI * i) / DRAW_POINTS))));

const SINE = Float32Array.from({ length: SIZE }, (_, i) => Math.sin((2 * Math.PI * i) / SIZE));

// For oscillators: the drawing rebuilt from its partials, one table per limit (1, 2, 4 ... 64),
// so that high notes do not alias. No constant offset.
function build(csv) {
  const points = drawnPoints(csv);
  const table = new Float32Array(SIZE);
  const levels = [];
  for (let h = 1; h <= DRAW_POINTS / 2; h++) {
    let re = 0, im = 0;
    for (let i = 0; i < DRAW_POINTS; i++) {
      const at = (h * i * (SIZE / DRAW_POINTS)) % SIZE;
      re += points[i] * SINE[(at + SIZE / 4) % SIZE];
      im += points[i] * SINE[at];
    }
    const scale = (h === DRAW_POINTS / 2 ? 1 : 2) / DRAW_POINTS;
    for (let i = 0; i < SIZE; i++) {
      const at = (h * i) % SIZE;
      table[i] += scale * (re * SINE[(at + SIZE / 4) % SIZE] + im * SINE[at]);
    }
    if ((h & (h - 1)) === 0) levels.push(table.slice());
  }
  return levels;
}

// dt = cycles per sample of the note
export function drawnTable(csv, dt) {
  const levels = cached(tables, csv, () => build(csv));
  const partials = Math.max(1, 0.5 / dt);
  return levels[Math.min(levels.length - 1, Math.floor(Math.log2(partials)))];
}

// read a table or the points at phase 0..1
export function readCycle(data, phase) {
  const at = phase * data.length;
  const i = Math.floor(at) % data.length;
  const a = data[i];
  return a + (data[(i + 1) % data.length] - a) * (at - Math.floor(at));
}
