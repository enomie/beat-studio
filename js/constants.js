// Shared dimensions. A 16th is 3 ticks, an eighth triplet 4.

export const TICKS_PER_STEP = 3;
export const TICKS_PER_TRIPLET = 4;
export const TRIPLET_COUNT = 12;   // eighth triplets per 4/4 measure (drum patterns)

// Time signature of the open song: [16ths per measure, 16ths per beat]
export const METERS = { '4/4': [16, 4], '3/4': [12, 4], '5/4': [20, 4], '6/8': [12, 6], '7/8': [14, 4] };
export const SONG_MEASURES = 256;      // length of the song editor in measures

// these follow the time signature (live bindings, set by setMeter)
export let METER, STEP_COUNT, TICKS_PER_MEASURE, BEAT_TICKS, SONG_STEPS;
export let BAR_STEPS;              // possible bar lengths in 16ths (bar.steps)

export function setMeter(id) {
  METER = id in METERS ? id : '4/4';
  const [steps, beat] = METERS[METER];
  STEP_COUNT = steps;
  TICKS_PER_MEASURE = steps * TICKS_PER_STEP;
  BEAT_TICKS = beat * TICKS_PER_STEP;
  SONG_STEPS = SONG_MEASURES * steps;
  const whole = [1, 2, 4, 8, 16, 32].map((n) => n * steps).filter((n) => n <= 512);
  BAR_STEPS = METER === '4/4' ? [4, 8, ...whole] : whole;
}
setMeter('4/4');
export const MAX_BAR_TICKS = 512 * TICKS_PER_STEP;
export const barTicks = (bar) => bar.steps * TICKS_PER_STEP;
// where a bar may start in the song, in 16ths: short bars (4, 8) on any beat, all others on a measure
export const slotGrid = (bar) => (bar.steps < STEP_COUNT ? BEAT_TICKS / TICKS_PER_STEP : STEP_COUNT);

export const LANES = 4;            // lanes in the song editor at the start
export const MAX_LANES = 99;       // no more can be added with "+"

export const MAX_TRACKS = 16;         // drum instruments in old songs
export const MAX_NAME = 16;           // characters in an sound name

export const MAX_SYNTHS = 32;          // sounds in total
export const MAX_NOTES = 4096;        // notes per sound and bar
export const MAX_VOICES = 8;          // simultaneous voices per sound

export const SOUND_COLORS = 9; // the colors are in styles.css ([data-color])
