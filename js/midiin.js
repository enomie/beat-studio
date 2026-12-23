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

function connect() {
  const present = [];
  for (const input of access.inputs.values()) {
    if (input.state !== 'connected') continue;
    present.push(input.name ?? 'MIDI');
    input.onmidimessage ??= ({ data }) => {
      const event = parseMidi(data, input.id);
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
