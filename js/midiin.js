// USB MIDI input (Web MIDI). Every connected device is used, also one plugged in later.
// Also copied into Backroom Billard (its _Scripts/sync-synth.mjs), so it depends on nothing.

const listeners = new Set();
let access = null;
let asking = null;
let names = '';
let onDevicesChange = () => {};

// one message -> { type, note, velocity (0 to 1), channel (0 to 15), device, value }
export function parseMidi([status, a, b = 0], device = '') {
  const kind = status & 0xf0;
  const channel = status & 0x0f;
  const base = { channel, device };
  if (kind === 0x90 && b > 0) return { ...base, type: 'on', note: a, velocity: b / 127 };
  if (kind === 0x80 || kind === 0x90) return { ...base, type: 'off', note: a, velocity: 0 };
  if (kind === 0xb0 && a === 64) return { ...base, type: 'sustain', value: b >= 64 };
  if (kind === 0xb0 && (a === 120 || a === 123)) return { ...base, type: 'alloff' };
  if (kind === 0xe0) return { ...base, type: 'bend', value: Math.max(-1, (((b << 7) | a) - 8192) / 8191) };
  return null;
}

const send = (event) => listeners.forEach((fn) => fn(event));

// Octave of the keyboard, for keyboards with few keys. It is applied here, once, so that every listener gets
// the note that sounds. Each profile (an app or an instrument) remembers its own.
const MAX_OCTAVE = 4;
let profile = 'studio';
let octave = 0;
const sounding = new Map(); // device:channel:key -> the note it started, so its end matches after a change

function stored() {
  try { return localStorage.getItem(`midi-octave:${profile}`); } catch { return null; }
}

export function setOctaveProfile(name, fallback = 0) {
  profile = name;
  const value = stored();
  octave = value === null ? fallback : Number(value) || 0;
  return octave;
}

export function stepOctave(by) {
  octave = Math.max(-MAX_OCTAVE, Math.min(MAX_OCTAVE, octave + by));
  try { localStorage.setItem(`midi-octave:${profile}`, octave); } catch { /* not remembered */ }
  return octave;
}

export const getOctave = () => octave;

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = (note) => `${NAMES[note % 12]}${Math.floor(note / 12) - 1}`;

// Web MIDI is no click: until the page had one, the browser plays nothing.
export const needsClick = () => globalThis.navigator?.userActivation?.hasBeenActive === false;

// A parsed event as the listeners get it, or null if it is not for this page.
export function route(event) {
  if (event.type !== 'on' && event.type !== 'off') return event;
  const key = `${event.device}:${event.channel}:${event.note}`;
  if (event.type === 'off') {
    const note = sounding.get(key);
    sounding.delete(key);
    return note === undefined ? null : { ...event, note };
  }
  // only the page in front plays: every open tab gets the keyboard, and they would all sound at once
  if (globalThis.document?.hasFocus && !document.hasFocus()) return null;
  // drum pads (channel 10) say which drum, not which pitch
  const note = event.channel === 9 ? event.note : Math.max(0, Math.min(127, event.note + 12 * octave));
  sounding.set(key, note);
  return { ...event, note, key: event.note }; // key: as the device sent it
}

function connect() {
  const present = [];
  for (const input of access.inputs.values()) {
    if (input.state !== 'connected') continue;
    present.push(input.name ?? 'MIDI');
    input.onmidimessage ??= ({ data }) => {
      const parsed = parseMidi(data, input.id);
      const event = parsed && route(parsed);
      if (event) send(event);
    };
  }
  const next = present.join(', ');
  if (next !== names) onDevicesChange(present);
  names = next;
}

export function onMidi(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Asks the browser for MIDI (once; it remembers the answer) and connects everything.
// onDevices(names) is called whenever the set of devices changes. Returns false if not possible.
export function startMidi(onDevices) {
  if (onDevices) onDevicesChange = onDevices;
  if (!navigator.requestMIDIAccess) return Promise.resolve(false);
  return (asking ??= navigator.requestMIDIAccess().then((midi) => {
    access = midi;
    access.onstatechange = ({ port }) => {
      // a pulled cable sends no note off: end everything that device holds
      if (port.type === 'input' && port.state === 'disconnected') {
        port.onmidimessage = null;
        send({ type: 'alloff', device: port.id, channel: null });
      }
      connect();
    };
    connect();
    return true;
  }, (error) => {
    console.warn('[midi] no access:', error.message);
    asking = null;
    return false;
  }));
}
