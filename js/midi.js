// MIDI export (Standard MIDI File, format 1): a tempo track and one track per sound.
// Only notes are saved, not sounds. Our ticks (12 per beat) become 96 per quarter.

import { METER } from './constants.js';
import { barSource, songSource } from './playback.js';

const PPQ = 96;
const MIDI_PER_TICK = PPQ / 12;
const SYNTH_CHANNELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];

const vlq = (n) => {
  const bytes = [n & 0x7f];
  while ((n >>= 7) > 0) bytes.unshift((n & 0x7f) | 0x80);
  return bytes;
};
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16 = (n) => [(n >> 8) & 255, n & 255];
const text = (s) => [...new TextEncoder().encode(s)];
const meta = (type, data) => [0xff, type, ...vlq(data.length), ...data];

// events: [{ time, order, bytes }] -> track as byte list. Times are absolute, converted to deltas here.
function trackChunk(events) {
  events.sort((a, b) => a.time - b.time || a.order - b.order);
  const body = [];
  let last = 0;
  for (const e of events) {
    body.push(...vlq(e.time - last), ...e.bytes);
    last = e.time;
  }
  body.push(...vlq(0), ...meta(0x2f, []));
  return [...text('MTrk'), ...u32(body.length), ...body];
}

// Notes { pitch, start, length, vel } of a track to on and off events. Overlapping equal notes
// are shortened, otherwise it would be unclear which off belongs to which on.
function noteEvents(notes, channel) {
  const byPitch = new Map();
  for (const n of notes) {
    if (!byPitch.has(n.pitch)) byPitch.set(n.pitch, []);
    byPitch.get(n.pitch).push(n);
  }
  const events = [];
  for (const list of byPitch.values()) {
    list.sort((a, b) => a.start - b.start);
    list.forEach((n, i) => {
      let end = n.start + n.length;
      if (list[i + 1]) end = Math.min(end, list[i + 1].start);
      if (end <= n.start) return;
      const vel = Math.min(127, Math.max(1, n.vel));
      events.push({ time: n.start, order: 1, bytes: [0x90 | channel, n.pitch, vel] });
      events.push({ time: end, order: 0, bytes: [0x80 | channel, n.pitch, 0] });
    });
  }
  return events;
}

// which: 'song' | 'bar'. Returns the file as bytes.
export function buildMidi(model, which) {
  const source = which === 'bar' ? barSource(model) : songSource(model);
  const bpm = Math.min(300, Math.max(30, model.bpm));

  const synthNotes = model.synths.map(() => []);
  const synthStops = model.synths.map(() => []);
  for (let tick = 0; tick < source.ticks; tick++) {
    source.at(tick, (synthIndex, note, length, synth, offset) => synthNotes[synthIndex].push({
      pitch: note.pitch, start: (tick + offset) * MIDI_PER_TICK, length: length * MIDI_PER_TICK, vel: Math.round(127 * note.level),
    }), undefined, (synthIndex, synth, offset) => synthStops[synthIndex].push((tick + offset) * MIDI_PER_TICK));
  }

  // a stop mark ends the notes sounding there
  synthNotes.forEach((notes, i) => {
    for (const stop of synthStops[i]) {
      for (const n of notes) if (n.start < stop && n.start + n.length > stop) n.length = stop - n.start;
    }
  });

  const tracks = [];
  // tempo track
  tracks.push(trackChunk([
    { time: 0, order: 0, bytes: meta(0x03, text('Beat Studio')) },
    { time: 0, order: 0, bytes: meta(0x51, u32(Math.round(60e6 / bpm)).slice(1)) },
    { time: 0, order: 0, bytes: meta(0x58, [Number(METER.split('/')[0]), Math.log2(Number(METER.split('/')[1])), 24, 8]) },
  ]));
  model.synths.forEach((synth, i) => {
    const channel = SYNTH_CHANNELS[i % SYNTH_CHANNELS.length];
    const events = [{ time: 0, order: -1, bytes: meta(0x03, text(synth.label)) }, ...noteEvents(synthNotes[i], channel)];
    tracks.push(trackChunk(events));
  });
  const header = [...text('MThd'), ...u32(6), ...u16(1), ...u16(tracks.length), ...u16(PPQ)];
  return new Uint8Array([...header, ...tracks.flat()]);
}
