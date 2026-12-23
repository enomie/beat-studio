// Arpeggio: chords (simultaneous notes) become notes one after another.

export const ARP_MODES = { up: 'Up', down: 'Down', updown: 'Up and down', random: 'Random' };

function sequence(pitches, mode) {
  const up = [...pitches].sort((a, b) => a - b);
  if (mode === 'down') return up.reverse();
  if (mode === 'updown') return up.length > 2 ? [...up, ...up.slice(1, -1).reverse()] : up;
  if (mode === 'random') return up.map((p) => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return up;
}

// notes: [{ pitch, start, length, level }]. Chords = at least 2 notes with the same start and length.
// Each chord is spread over its length in steps of "cell" ticks. Returns a new list.
export function arpeggiate(notes, mode, cell) {
  const groups = new Map();
  for (const n of notes) {
    const key = `${n.start}:${n.length}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(n);
  }
  const result = [];
  const free = (n) => !result.some((o) => o.pitch === n.pitch && o.start < n.start + n.length && n.start < o.start + o.length);

  for (const group of groups.values()) {
    if (group.length < 2) result.push(...group.map((n) => ({ ...n })));
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const { start, length } = group[0];
    const level = Math.max(...group.map((n) => n.level));
    const seq = sequence(group.map((n) => n.pitch), mode);
    for (let i = 0, t = start; t < start + length; i++, t += cell) {
      const note = { pitch: seq[i % seq.length], start: t, length: Math.min(cell, start + length - t), level };
      if (free(note)) result.push(note);
    }
  }
  return result;
}
