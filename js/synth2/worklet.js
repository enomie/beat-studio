// Runs one sound of the synth in the audio thread. Events may carry a time (context seconds),
// then they happen exactly on that sample. For the WAV export they are all handed over at the start.

import { Synth } from './dsp.js';

class SynthProcessor extends AudioWorkletProcessor {
  constructor({ processorOptions = {} }) {
    super();
    this.synth = new Synth(sampleRate);
    if (processorOptions.name) this.synth.name = processorOptions.name;
    this.queue = [];
    this.head = 0;
    if (processorOptions.params) this.synth.setParams(processorOptions.params);
    if (processorOptions.bpm) this.synth.bpm = processorOptions.bpm;
    for (const e of processorOptions.events ?? []) this.queue.push(this.timed(e));
    this.queue.sort((a, b) => a.frame - b.frame);
    this.port.onmessage = ({ data }) => {
      if (data.type === 'panic') { this.queue = []; this.head = 0; this.synth.panic(); return; }
      const event = this.timed(data);
      let at = this.queue.length;
      while (at > this.head && this.queue[at - 1].frame > event.frame) at--;
      this.queue.splice(at, 0, event);
    };
  }

  timed(e) { return { ...e, frame: e.time ? Math.round(e.time * sampleRate) : 0 }; }

  apply(e) {
    const s = this.synth;
    if (e.type === 'on') s.noteOn(e.note, e.velocity, e.id ?? e.note);
    else if (e.type === 'off') s.noteOff(e.id ?? e.note);
    else if (e.type === 'params') s.setParams(e.params);
    else if (e.type === 'bpm') s.bpm = e.bpm;
    else if (e.type === 'bend') s.bend = e.semitones;
    else if (e.type === 'duck') s.duck();
    else if (e.type === 'stop') s.stop();
  }

  process(inputs, [output]) {
    const [left, right = left] = output;
    let at = 0;
    while (at < left.length) {
      while (this.head < this.queue.length && this.queue[this.head].frame <= currentFrame + at) this.apply(this.queue[this.head++]);
      const next = this.head < this.queue.length ? Math.min(left.length, this.queue[this.head].frame - currentFrame) : left.length;
      this.synth.render(left, right, at, next);
      at = next;
    }
    if (this.head > 500) { this.queue.splice(0, this.head); this.head = 0; }
    return true;
  }
}

registerProcessor('synth2', SynthProcessor);
