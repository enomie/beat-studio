// Live arpeggiator: held notes are played one by one in the chosen tempo grid.
// Runs on the audio clock (timer every 25 ms schedules 100 ms ahead) while at least one note is held.

import { DIVISIONS } from './synth2/params.js';

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.1;

export const ARP_RATES = { '1/4': '1/4', '1/8': '1/8', '1/8T': '1/8 triplet', '1/16': '1/16' };

// note order: by pitch, over 1 to 3 octaves, then by direction
export function arpSequence(pitches, mode, octaves) {
  const base = [...new Set(pitches)].sort((a, b) => a - b);
  const up = [];
  for (let o = 0; o < octaves; o++) for (const p of base) if (p + 12 * o <= 127) up.push(p + 12 * o);
  if (mode === 'down') return up.reverse();
  if (mode === 'updown') return up.length > 2 ? [...up, ...up.slice(1, -1).reverse()] : up;
  return up; // 'random' is picked by the caller per step
}

// getSettings() -> { mode, rate, octaves }; play(pitch, time, gateSeconds); align(stepSeconds) -> seconds until the next grid step
export function createArpLive({ getContext, getBpm, getSettings, play, align = () => 0 }) {
  const keys = [];   // notes in the arpeggio
  const down = new Set(); // keys that are really pressed right now
  let latch = false; // latch: notes stay in the arpeggio after release
  let timer = null;
  let nextTime = 0;
  let step = 0;

  function stepSeconds() {
    return (60 / getBpm()) * (DIVISIONS[getSettings().rate] ?? 0.25);
  }

  function schedule() {
    const ctx = getContext();
    while (nextTime < ctx.currentTime + SCHEDULE_AHEAD) {
      const { mode, octaves } = getSettings();
      const seq = arpSequence(keys, mode, octaves);
      if (seq.length) {
        const pitch = mode === 'random' ? seq[Math.floor(Math.random() * seq.length)] : seq[step % seq.length];
        const len = stepSeconds();
        play(pitch, nextTime, Math.max(0.03, len * 0.7));
        step++;
        nextTime += len;
      } else {
        nextTime += stepSeconds();
      }
    }
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  return {
    get active() { return keys.length > 0; },
    // latch on: released notes keep running until a new key group starts or latch is turned off
    setLatch(on) {
      latch = on;
      if (!on && down.size === 0) {
        keys.length = 0;
        stop();
      }
    },
    press(pitch) {
      if (latch && down.size === 0) keys.length = 0; // a new group replaces the old one
      down.add(pitch);
      if (!keys.includes(pitch)) keys.push(pitch);
      if (timer === null) {
        step = 0;
        nextTime = getContext().currentTime + 0.02 + align(stepSeconds());
        schedule();
        timer = setInterval(schedule, LOOKAHEAD_MS);
      }
    },
    release(pitch) {
      down.delete(pitch);
      if (latch) return;
      const i = keys.indexOf(pitch);
      if (i >= 0) keys.splice(i, 1);
      if (keys.length === 0) stop();
    },
    clear() {
      keys.length = 0;
      down.clear();
      stop();
    },
  };
}
