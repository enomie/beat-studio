// Render the song or the selected bar offline and save as WAV (stereo).

import { createMaster } from './master.js';
import { createPlayer } from './player.js';
import { songSource, barSource } from '../playback.js';
import { getContext, addSynthModule } from './engine.js';
import { download } from './wav.js';

const STEP = 1;       // seconds between two progress reports
const TAIL = 4;       // seconds a bar is pre-rolled, so reverb and delay have settled
const SONG_TAIL = 15; // seconds rendered after a song, the silent rest is cut off
// Muted lanes and sounds are left out, as in playback. muted = { lanes: Set, synths: Set }
// All exports report their progress as onProgress(percent).
// The export works on a copy, so that editing during the rendering does not end up in the file.
export const exportSong = (model, name, muted, onProgress) => {
  const copy = structuredClone(model), lanes = new Set(muted.lanes);
  return render(copy, songSource(copy, (lane) => lanes.has(lane)), name, { muted: new Set(muted.synths), onProgress });
};

// selected bar, cut to exactly one bar so it can be looped
export const exportBar = (model, name, muted, onProgress) => {
  const copy = structuredClone(model);
  return render(copy, barSource(copy), `${name}-bar-${copy.selectedBar + 1}`, { loop: true, muted: new Set(muted.synths), onProgress });
};

// one note of a sound with its effects
export const exportSound = (model, synth, pitch, name, onProgress) =>
  render(model, { ticks: 24, at: (tick, emitNote) => { if (tick === 0) emitNote(0, { pitch, level: 1 }, 24, synth); } }, name, { level: false, onProgress });

async function render(model, source, name, { loop = false, level = true, muted = new Set(), onProgress = () => {} } = {}) {
  onProgress(0);
  await new Promise((done) => setTimeout(done, 30)); // let the button show it before the notes are scheduled
  const bpm = Math.min(300, Math.max(30, model.bpm)); // as in the sequencer
  const tickSeconds = 60 / bpm / 12;
  const loopSeconds = source.ticks * tickSeconds;
  // A bar is cut to exactly one bar length: first pre-roll until reverb and delay
  // have settled, then keep only the last pass. That way the tail continues at the start.
  const lead = loop ? Math.ceil(TAIL / loopSeconds) : 0;
  const seconds = loop ? (lead + 1) * loopSeconds + 0.1 : loopSeconds + SONG_TAIL;
  const rate = getContext().sampleRate; // as heard: the same rate as live playback
  const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate);
  const master = createMaster(ctx, ctx.destination);
  await addSynthModule(ctx);
  const player = createPlayer(ctx, master, () => bpm, { offline: true });

  for (const synth of model.synths) if (!muted.has(synth.id)) player.prepare(synth);

  // all events of all passes, then the synth nodes get them at once
  for (let next = 0; next < (lead + 1) * source.ticks; next++) {
    const pass = Math.floor(next / source.ticks);
    const tick = next % source.ticks;
    const time = pass * loopSeconds + tick * tickSeconds;
    source.at(
      tick,
      (i, n, ticks, synth, offset = 0) => { if (!muted.has(synth.id)) player.note(synth, n, time + offset * tickSeconds, ticks * tickSeconds); },
      (synth) => { player.refreshBus(synth, time); },
      (i, synth, offset) => player.stop(synth, time + offset * tickSeconds),
    );
  }
  player.flush();
  if (ctx.suspend) { // pauses every STEP seconds, only to report the progress
    for (let at = STEP; at < ctx.length / rate; at += STEP) {
      ctx.suspend(at).then(() => { onProgress(Math.floor((95 * at * rate) / ctx.length)); ctx.resume(); });
    }
  }
  const buffer = await ctx.startRendering();
  onProgress(95);
  const wav = await finishWav(buffer, {
    level,
    loop: loop ? { start: Math.round(lead * loopSeconds * rate), length: Math.round(loopSeconds * rate) } : null,
    min: Math.round(loopSeconds * rate),
  });
  onProgress(100);
  download(wav, `${name}.wav`);
}

// levelling, trimming and encoding run in a worker (wavworker.js), so the page stays usable
function finishWav(buffer, options) {
  const channels = [...Array(buffer.numberOfChannels)].map((_, c) => buffer.getChannelData(c).slice()); // copies, to hand over
  const worker = new Worker(new URL('./wavworker.js', import.meta.url), { type: 'module' });
  return new Promise((resolve, reject) => {
    worker.onmessage = (e) => resolve(e.data);
    worker.onerror = (e) => reject(new Error(e.message || 'WAV worker failed'));
    worker.postMessage({ channels, rate: buffer.sampleRate, ...options }, channels.map((d) => d.buffer));
  }).finally(() => worker.terminate());
}
