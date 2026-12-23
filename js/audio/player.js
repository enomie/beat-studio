// Plays notes: one synth node (audio thread) per sound. Live the events are sent as they come,
// for the WAV export they are collected and the nodes are built with them (flush).

let ids = 0;

export function createPlayer(ctx, out, getBpm, { offline = false } = {}) {
  const buses = new Map(); // synth id -> { node, events, sent, duck }
  const bends = new Map(); // synth id -> pitch bend in cents

  // bend in semitones: the curve (params.bend, percent of range) overrides control and arrow keys
  function bendOf(synth) {
    const { bend, bendRange } = synth.params;
    return Number.isFinite(bend) ? (bend / 100) * bendRange : (bends.get(synth.id) ?? 0) / 100;
  }

  const makeNode = (processorOptions) => {
    const node = new AudioWorkletNode(ctx, 'synth2', { numberOfInputs: 0, outputChannelCount: [2], processorOptions });
    node.connect(out);
    return node;
  };
  const send = (bus, event) => (bus.node ? bus.node.port.postMessage(event) : bus.events.push(event));

  function busFor(synth, when) {
    let bus = buses.get(synth.id);
    if (!bus) {
      const params = { ...synth.params };
      bus = { name: synth.label, events: [], params, sent: JSON.stringify(params), bpm: getBpm(), bend: 0 };
      if (!offline) bus.node = makeNode({ params, bpm: bus.bpm, name: bus.name });
      buses.set(synth.id, bus);
    }
    bus.duck = synth.params.duck;
    const text = JSON.stringify(synth.params);
    if (text !== bus.sent) {
      bus.sent = text;
      send(bus, { type: 'params', params: { ...synth.params }, time: when });
    }
    if (getBpm() !== bus.bpm) send(bus, { type: 'bpm', bpm: (bus.bpm = getBpm()), time: when });
    if (bendOf(synth) !== bus.bend) send(bus, { type: 'bend', semitones: (bus.bend = bendOf(synth)), time: when });
    return bus;
  }

  // seconds = Infinity: held note, the caller calls voice.release(time). Returns the voice.
  function note(synth, n, when, seconds) {
    // a player is never exactly on the grid, nor hits twice with the same force
    let level = n.level;
    if (synth.params.human > 0 && seconds !== Infinity) {
      when += (Math.random() * synth.params.human) / 1000;
      level = Math.min(1, level * (0.9 + Math.random() * 0.2));
    }
    const bus = busFor(synth, when);
    // sidechain: a note of a trigger sound (usually the kick) dips every other sound that asks for it
    if (synth.params.duckSource === 'on') {
      for (const [id, other] of buses) if (id !== synth.id && other.duck > 0) send(other, { type: 'duck', time: when });
    }
    const id = ++ids;
    send(bus, { type: 'on', note: n.pitch, velocity: level, id, time: when });
    const release = (time) => send(bus, { type: 'off', id, time });
    if (seconds !== Infinity) release(when + seconds);
    return { release };
  }

  return {
    note,
    // damps everything the sound has ringing at that moment (stop mark)
    stop(synth, when) {
      const bus = buses.get(synth.id);
      if (bus) send(bus, { type: 'stop', time: when });
    },
    // builds the bus before the first note, so that sidechain and free LFOs run from the start
    prepare(synth) { busFor(synth); },
    // pitch bend (in cents) for all sounding and new notes of the synth
    setBend(synth, cents) {
      bends.set(synth.id, cents);
      busFor(synth);
    },
    // controls or tempo changed (only if the bus already exists)
    refreshBus(synth, when) {
      if (buses.has(synth.id)) busFor(synth, when);
    },
    removeSynth(id) {
      const bus = buses.get(id);
      bus?.node?.port.postMessage({ type: 'panic' });
      bus?.node?.disconnect();
      buses.delete(id);
      bends.delete(id);
    },
    // offline: now build the nodes, each with everything it has to play
    flush() {
      for (const bus of buses.values()) bus.node = makeNode({ params: bus.params, bpm: bus.bpm, events: bus.events, name: bus.name });
    },
  };
}
