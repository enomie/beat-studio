// Playback sources for the sequencer. A source says how long it is (in ticks)
// and what is played at a tick: at(tick, emitNote, emitAuto) calls emitNote(...) for the notes starting there.
// The current state is always read, changes during playback take effect at once.

import { TICKS_PER_MEASURE, TICKS_PER_STEP, barTicks } from './constants.js';
import { barById, songSteps } from './model.js';
import { automated } from './automation.js';

// emitNote(synthIndex, note, lengthInTicks, synth, offset) for every note starting within this tick
// (offset = fraction of a tick, a 32nd starts between two ticks),
// emitAuto(synth) on every tick of a sound with automation. The sound carries the curve values.
// emitStop(synthIndex, synth, offset) for every stop mark within this tick, before its notes:
// a note starting at the same moment sounds.
// last = first tick of the bar that is no longer played (end of a shortened clip).
function emitBar(model, bar, local, emitNote, emitAuto, emitStop, last = barTicks(bar)) {
  model.synths.forEach((synth, i) => {
    const now = automated(bar, synth, local);
    if (now !== synth) emitAuto?.(now);
    for (const stop of bar.stops?.[synth.id] ?? []) {
      const offset = stop - local;
      if (offset >= 0 && offset < 1) emitStop?.(i, now, offset);
    }
    for (const note of bar.synths[synth.id] ?? []) {
      const offset = note.start - local;
      if (offset >= 0 && offset < 1) emitNote(i, note, Math.min(note.length, last - note.start), now, offset);
    }
  });
}

// the selected bar as a loop
export function barSource(model) {
  return {
    get ticks() { return barTicks(model.bars[model.selectedBar]); },
    at(tick, emitNote, emitAuto, emitStop) {
      emitBar(model, model.bars[model.selectedBar], tick, emitNote, emitAuto, emitStop);
    },
  };
}

// The whole song up to the end of the last clip, then from the start again.
// isLaneMuted(lane) skips muted lanes (playback and WAV export; MIDI contains everything).
export function songSource(model, isLaneMuted = () => false) {
  return {
    get ticks() {
      return Math.max(TICKS_PER_MEASURE, songSteps(model) * TICKS_PER_STEP);
    },
    at(tick, emitNote, emitAuto, emitStop) {
      for (const clip of model.song.clips) {
        if (isLaneMuted(clip.lane)) continue;
        const from = clip.start * TICKS_PER_STEP;
        if (tick < from || tick >= from + clip.length * TICKS_PER_STEP) continue;
        const bar = barById(model, clip.bar);
        if (bar) emitBar(model, bar, clip.offset * TICKS_PER_STEP + (tick - from), emitNote, emitAuto, emitStop, (clip.offset + clip.length) * TICKS_PER_STEP);
      }
    },
  };
}

// Where inside "bar" the song is at "tick": the position in the bar of the first clip of that bar
// playing there, or -1 if the bar is silent at that moment.
export function barTickInSong(model, tick, bar, isLaneMuted = () => false) {
  for (const clip of model.song.clips) {
    if (clip.bar !== bar.id || isLaneMuted(clip.lane)) continue;
    const local = tick - clip.start * TICKS_PER_STEP;
    if (local >= 0 && local < clip.length * TICKS_PER_STEP) return clip.offset * TICKS_PER_STEP + local;
  }
  return -1;
}
