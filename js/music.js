// Music basics: note names, scales, frequencies.

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// distances from the root in semitones
export const SCALES = {
  'minor-pent': { label: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  'major-pent': { label: 'Major pentatonic', steps: [0, 2, 4, 7, 9] },
  minor: { label: 'Minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  major: { label: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  blues: { label: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
};

export const noteName = (pitch) => `${NOTE_NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`;
export const isBlackKey = (pitch) => [1, 3, 6, 8, 10].includes(pitch % 12);
export const frequency = (pitch) => 440 * 2 ** ((pitch - 69) / 12);

// Lowest note of the window: octave 3 starts at C3 = MIDI 48. The window has 2 octaves plus the octave note.
// The piano roll shows the whole keyboard and scrolls to the window.
export const windowBase = (octave) => 12 * (octave + 1);
export const WINDOW_SPAN = 24;
const LOWEST = 12;   // C0, lowest octave
const HIGHEST = 127; // highest MIDI note

export function inScale(pitch, root, scale) {
  const steps = (SCALES[scale] ?? SCALES['minor-pent']).steps;
  return steps.includes((((pitch - root) % 12) + 12) % 12);
}

// notes of the piano roll: always all, high to low
export function rowPitches() {
  const rows = [];
  for (let p = HIGHEST; p >= LOWEST; p--) {
    rows.push(p);
  }
  return rows;
}

// chords: distances from the clicked note in semitones
export const CHORDS = {
  off: { label: 'Single note', steps: [0] },
  major: { label: 'Major', steps: [0, 4, 7] },
  minor: { label: 'Minor', steps: [0, 3, 7] },
  seventh: { label: 'Major 7', steps: [0, 4, 7, 10] },
  minor7: { label: 'Minor 7', steps: [0, 3, 7, 10] },
  power: { label: 'Power (fifth)', steps: [0, 7, 12] },
  sus: { label: 'Sus4', steps: [0, 5, 7] },
};
