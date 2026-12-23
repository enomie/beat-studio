// Sequencer with look-ahead scheduling on the audio clock.
// A timer (every 25 ms) schedules all ticks of the next 100 ms into the AudioContext.
// Much more precise than one setTimeout per step.
// The source decides what is played (see playback.js). One tick = 1/12 beat.

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1;

export function createSequencer({ getContext, getBpm, onNote, onAuto, onStop, onTick }) {
  let source = null;
  let timer = null;
  let rafId = null;
  let tick = 0;
  let nextTime = 0;
  let queue = []; // for the display
  let shownAt = null; // { tick, time } of the last tick shown
  let clockOffset = null; // audio clock minus frame clock, averaged

  function schedule() {
    const ctx = getContext();
    while (nextTime < ctx.currentTime + SCHEDULE_AHEAD) {
      const time = nextTime;
      const tickSeconds = 60 / getBpm() / 12;
      source.at(
        tick,
        (synthIndex, note, ticks, synth, offset) => onNote(synthIndex, note, time + offset * tickSeconds, ticks * tickSeconds, synth),
        (synth) => onAuto(synth, time),
        (synthIndex, synth, offset) => onStop(synth, time + offset * tickSeconds),
      );
      queue.push({ tick, time });
      nextTime += 60 / getBpm() / 12;
      tick = (tick + 1) % source.ticks;
    }
  }

  // audible position in ticks (with decimals)
  function position(now = getContext().currentTime) {
    if (!shownAt || !source) return 0;
    const frac = (now - shownAt.time) / (60 / getBpm() / 12);
    return (shownAt.tick + Math.max(0, Math.min(1, frac))) % source.ticks;
  }

  // The audio clock moves in uneven blocks (6 to 23 ms per frame). The display runs on the
  // frame clock and only slowly follows the audio clock, so the playhead moves evenly.
  function displayTime(frameMs) {
    const measured = getContext().currentTime - frameMs / 1000;
    if (clockOffset === null || Math.abs(measured - clockOffset) > 0.1) clockOffset = measured; // start or dropout
    else clockOffset += (measured - clockOffset) * 0.03;
    return frameMs / 1000 + clockOffset;
  }

  function draw(frameMs) {
    const now = displayTime(frameMs);
    while (queue.length && queue[0].time <= now) shownAt = queue.shift();
    // every frame, between the ticks too, so the playhead glides
    if (shownAt) onTick(position(now));
    rafId = requestAnimationFrame(draw);
  }

  return {
    get playing() { return timer !== null; },

    position: () => position(), // on the audio clock, for recording

    start(newSource) {
      if (timer !== null) this.stop();
      source = newSource;
      tick = 0;
      queue = [];
      shownAt = null;
      clockOffset = null;
      nextTime = getContext().currentTime + 0.05;
      schedule();
      timer = setInterval(schedule, LOOKAHEAD_MS);
      rafId = requestAnimationFrame(draw);
    },

    stop() {
      clearInterval(timer);
      cancelAnimationFrame(rafId);
      timer = null;
      queue = [];
      onTick(-1);
    },
  };
}
