// The new synth, computed sample by sample. No Web Audio and no DOM, so it runs in the
// AudioWorklet and in node. Signal: oscillators + noise -> two filters -> envelope 1 -> pan.
// Modulation is worked out every BLOCK samples.

import { report } from '../report.js';
import { DEFAULTS, TARGETS, SOURCES, LFO_COUNT, ENV_COUNT, SLOT_COUNT } from './params.js';

import { drawnTable, drawnPoints, readCycle } from './draw.js';
import { Strings, Body } from './resonators.js';
import { Effects, Feedback, Biquad } from './effects.js';

const BLOCK = 16;
const MAX_VOICES = 24;
// control names are built once, not in every block
const keys = (count, name, parts) => Array.from({ length: count }, (_, i) => Object.fromEntries(parts.map((part) => [part, name(i + 1, part)])));
const joined = (prefix) => (n, part) => `${prefix}${n}${part}`;
const ENV = keys(ENV_COUNT, joined('env'), ['', 'Attack', 'Decay', 'Sustain', 'Release']);
const LFO = keys(LFO_COUNT, joined('lfo'), ['', 'Sync', 'Rate', 'Shape', 'Draw', 'Restart', 'Fade']);
const OSC = keys(3, joined('osc'), ['Octave', 'Semi', 'Fine', 'Unison', 'Wave', 'Level', 'Width', 'Detune', 'Draw', 'Pitch']);
const BEATS = { '1/1': 4, '1/2': 2, '1/4': 1, '1/8': 0.5, '1/8T': 1 / 3, '1/16': 0.25 };
const VOWELS = [[800, 1150, 2900], [400, 1600, 2700], [350, 2300, 3000], [450, 800, 2830], [325, 700, 2530]];
const FORMANT = [[7, 1], [9, 0.7], [11, 0.3]]; // q, gain
// five resonances of sung voices per vowel A E I O U: [Hz, dB, width in Hz] (the usual published tables)
const vowels = (hz, db, bw) => hz.map((list, v) => list.map((f, n) => [f, 10 ** (db[v][n] / 20), bw[v][n]]));
const THROATS = {
  bass: vowels(
    [[600, 1040, 2250, 2450, 2750], [400, 1620, 2400, 2800, 3100], [250, 1750, 2600, 3050, 3340], [400, 750, 2400, 2600, 2900], [350, 600, 2400, 2675, 2950]],
    [[0, -7, -9, -9, -20], [0, -12, -9, -12, -18], [0, -30, -16, -22, -28], [0, -11, -21, -20, -40], [0, -20, -32, -28, -36]],
    [[60, 70, 110, 120, 130], [40, 80, 100, 120, 120], [60, 90, 100, 120, 120], [40, 80, 100, 120, 120], [40, 80, 100, 120, 120]]),
  tenor: vowels(
    [[650, 1080, 2650, 2900, 3250], [400, 1700, 2600, 3200, 3580], [290, 1870, 2800, 3250, 3540], [400, 800, 2600, 2800, 3000], [350, 600, 2700, 2900, 3300]],
    [[0, -6, -7, -8, -22], [0, -14, -12, -14, -20], [0, -15, -18, -20, -30], [0, -10, -12, -12, -26], [0, -20, -17, -14, -26]],
    [[80, 90, 120, 130, 140], [70, 80, 100, 120, 120], [40, 90, 100, 120, 120], [40, 80, 100, 120, 120], [40, 60, 100, 120, 120]]),
  alto: vowels(
    [[800, 1150, 2800, 3500, 4950], [400, 1600, 2700, 3300, 4950], [350, 1700, 2700, 3700, 4950], [450, 800, 2830, 3500, 4950], [325, 700, 2530, 3500, 4950]],
    [[0, -4, -20, -36, -60], [0, -24, -30, -35, -60], [0, -20, -30, -36, -60], [0, -9, -16, -28, -55], [0, -12, -30, -40, -64]],
    [[80, 90, 120, 130, 140], [60, 80, 120, 150, 200], [50, 100, 120, 150, 200], [70, 80, 100, 130, 135], [50, 60, 170, 180, 200]]),
  soprano: vowels(
    [[800, 1150, 2900, 3900, 4950], [350, 2000, 2800, 3600, 4950], [270, 2140, 2950, 3900, 4950], [450, 800, 2830, 3800, 4950], [325, 700, 2700, 3800, 4950]],
    [[0, -6, -32, -20, -50], [0, -20, -15, -40, -56], [0, -12, -26, -26, -44], [0, -11, -22, -22, -50], [0, -16, -35, -40, -60]],
    [[80, 90, 120, 130, 140], [60, 100, 120, 150, 200], [60, 90, 100, 120, 120], [70, 80, 100, 130, 135], [50, 60, 170, 180, 200]]),
};

const clamp = (v, lo, hi) => (v > lo ? (v < hi ? v : hi) : lo);
const noteHz = (note) => 440 * 2 ** ((note - 69) / 12);
const cutoffHz = (c) => 30 * (18000 / 30) ** clamp(c, 0, 1);

// smooths the jumps of saw and pulse, which would otherwise alias
function blep(t, dt) {
  if (t < dt) { const x = t / dt; return x + x - x * x - 1; }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; }
  return 0;
}

function wave(shape, phase, dt, width, table) {
  if (shape === 'drawn') return readCycle(table, phase);
  // width bends every wave: the first half of the cycle takes "width" of the time (0.5 = unchanged)
  if (shape !== 'pulse' && width !== 0.5) phase = phase < width ? (0.5 * phase) / width : 0.5 + (0.5 * (phase - width)) / (1 - width);
  if (shape === 'sine') return Math.sin(2 * Math.PI * phase);
  if (shape === 'triangle') return 1 - 4 * Math.abs(phase - 0.5);
  if (shape === 'saw') return 2 * phase - 1 - blep(phase, dt);
  return (phase < width ? 1 : -1) + blep(phase, dt) - blep((phase - width + 1) % 1, dt) - (2 * width - 1);
}

// state variable filter (zero delay), stable when the cutoff moves fast
class Svf {
  a = 0; b = 0; g = 0; k = 1;

  set(hz, q, rate) {
    this.g = Math.tan(Math.PI * clamp(hz / rate, 0.0001, 0.45));
    this.k = 1 / q;
  }

  run(x, type) {
    const { g, k } = this;
    const hp = (x - this.a * (g + k) - this.b) / (1 + g * (g + k));
    const bp = g * hp + this.a;
    const lp = g * bp + this.b;
    this.a = g * hp + bp;
    this.b = g * bp + lp;
    if (type === 'lowpass') return lp;
    if (type === 'highpass') return hp;
    if (type === 'bandpass') return bp * k;
    return hp + lp; // notch
  }
}

class Filter {
  svf = [new Svf(), new Svf(), new Svf(), new Svf(), new Svf()];
  gains = [0, 0, 0, 0, 0];
  count = 3;
  type = 'off';

  set(type, cutoff, reso, vowel, track, rate, throat, note) {
    this.type = type;
    if (type === 'off') return;
    if (type === 'vowel') { // three resonances of a throat; cutoff makes it bigger or smaller
      const pos = clamp(vowel, 0, 1) * 4;
      const i = Math.min(3, Math.floor(pos));
      const size = 2 ** ((cutoff - 0.5) * 2) * track;
      const table = THROATS[throat];
      this.count = table ? 5 : 3;
      if (table) {
        const t = pos - i;
        for (let n = 0; n < 5; n++) {
          const [f0, g0, w0] = table[i][n], [f1, g1, w1] = table[i + 1][n];
          let hz = (f0 + (f1 - f0) * t) * size;
          const q = (hz / ((w0 + (w1 - w0) * t) * size)) * (0.3 + 1.3 * reso);
          // as singers do: the lowest resonance never stays below the note, or high notes would turn thin
          const lifted = n === 0 && note > hz;
          if (lifted) hz = note;
          this.svf[n].set(hz, q, rate);
          this.gains[n] = (g0 + (g1 - g0) * t) * (lifted ? 0.5 : 1); // on the note it is loud enough
        }
        return;
      }
      FORMANT.forEach(([q, gain], n) => {
        this.gains[n] = gain;
        const hz = VOWELS[i][n] + (VOWELS[i + 1][n] - VOWELS[i][n]) * (pos - i);
        this.svf[n].set(hz * size, q * (0.5 + 2 * reso), rate);
      });
    } else {
      this.svf[0].set(cutoffHz(cutoff) * track, 0.55 + reso * reso * 25, rate);
    }
  }

  run(x) {
    if (this.type === 'off') return x;
    if (this.type !== 'vowel') return this.svf[0].run(x, this.type);
    let sum = 0;
    for (let n = 0; n < this.count; n++) sum += this.svf[n].run(x, 'bandpass') * this.gains[n] * 3.5;
    return sum;
  }
}

// linear attack, exponential decay and release
class Envelope {
  level = 0; stage = 'attack';

  step(seconds, a, d, s, r) {
    if (this.stage === 'attack') {
      this.level += seconds / a;
      if (this.level >= 1) { this.level = 1; this.stage = 'decay'; }
    } else if (this.stage === 'decay') {
      this.level = s + (this.level - s) * Math.exp((-4 * seconds) / d);
    } else if (this.stage === 'release') {
      this.level *= Math.exp((-6 * seconds) / r);
      if (this.level < 0.0001) { this.level = 0; this.stage = 'done'; }
    }
    return this.level;
  }

  release() { if (this.stage !== 'done') this.stage = 'release'; }
}

class Lfo {
  phase = 0; from = 0; to = Math.random() * 2 - 1; out = null;

  // shapes with jumps get edges of a few milliseconds, a hard jump of loudness would crackle
  step(seconds, hz, shape, drawing) {
    const value = this.raw(seconds, hz, shape, drawing);
    if (this.out === null || !(shape === 'square' || shape === 'random' || shape === 'saw' || shape === 'drawn')) this.out = value;
    else this.out += (value - this.out) * Math.min(1, seconds / 0.004);
    return this.out;
  }

  raw(seconds, hz, shape, drawing) {
    this.phase += seconds * hz;
    if (this.phase >= 1) {
      this.phase %= 1;
      this.from = this.to;
      this.to = Math.random() * 2 - 1;
    }
    const x = this.phase;
    if (shape === 'drawn') return readCycle(drawnPoints(drawing), x);
    if (shape === 'sine') return Math.sin(2 * Math.PI * x);
    if (shape === 'triangle') return x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4;
    if (shape === 'saw') return 1 - 2 * x;
    if (shape === 'square') return x < 0.5 ? 1 : -1;
    if (shape === 'random') return this.to;
    return this.from + (this.to - this.from) * (x * x * (3 - 2 * x)); // drift: slides between random values
  }
}

class Voice {
  constructor(synth, note, velocity) {
    this.synth = synth;
    this.note = note;
    this.velocity = velocity;
    this.age = 0;
    this.random = Math.random() * 2 - 1;
    this.envs = Array.from({ length: ENV_COUNT }, () => new Envelope());
    this.lfos = Array.from({ length: LFO_COUNT }, () => new Lfo());
    this.lfoValues = new Array(LFO_COUNT).fill(0);
    // unison voices start at different points, a single oscillator always at 0
    this.phases = [1, 2, 3].map(() => Array.from({ length: 7 }, (_, i) => (i ? Math.random() : 0)));
    this.filters = [new Filter(), new Filter()];
    this.oscs = [{}, {}, {}];
    this.strings = null;
    this.body = null;
    this.started = false;
    this.released = false;
    this.quiet = 0; // seconds without any sound
    this.from = null; // pitch glided from
    this.fade = 1;
    this.knockTime = 0;  // seconds since the start of the knock
    this.knockPhase = 0;
    this.knockNoise = 0;
    this.brown = 0;      // running sum of the brown noise
    this.pink = [0, 0, 0]; // the three slow parts of the pink noise
    this.shelf = null;   // brightness by pitch
    this.side = null;    // filters of the stereo difference of the body
    this.done = false;
  }

  // cut off within a few milliseconds (mono)
  choke() { this.choked = true; this.released = true; }

  release() {
    if (!this.released) { this.releasedAt = this.synth.clock; this.stages = this.envs.map((e) => e.stage); }
    this.released = true;
    if (this.synth.params.noteEnd === 'damps') this.envs.forEach((e) => e.release());
  }

  // legato: the same voice goes on to another pitch, nothing starts again
  slur(note) {
    if (this.released) this.envs.forEach((e, i) => { e.stage = this.stages[i]; });
    this.released = false;
    const part = this.from === null ? 1 : Math.min(1, this.glided / this.synth.params.glide);
    const now = this.from === null ? this.note : this.from + (this.note - this.from) * part;
    this.note = note;
    this.from = this.synth.params.glide > 0 ? now : null;
    this.glided = 0;
  }

  // all values that stay constant for one block
  control(seconds) {
    const { params: p, rate, bpm, freeLfos } = this.synth;
    let mod = {};
    const sources = { velocity: this.velocity, key: (this.note - 60) / 48, random: this.random };
    for (let n = 1; n <= ENV_COUNT; n++) {
      const k = ENV[n - 1];
      sources[k['']] = this.envs[n - 1].step(seconds, p[k.Attack], p[k.Decay], p[k.Sustain], p[k.Release]);
    }
    for (let n = 1; n <= LFO_COUNT; n++) sources[LFO[n - 1]['']] = this.lfoValues[n - 1];
    const used = this.synth.slots();
    const add = () => {
      mod = {};
      for (const [source, target, amount] of used) mod[target] = (mod[target] ?? 0) + sources[source] * amount;
    };
    let base = this.note;
    if (this.from !== null) { // glide from the previous note
      this.glided += seconds;
      const part = p.glide > 0 ? Math.min(1, this.glided / p.glide) : 1;
      base = this.from + (this.note - this.from) * part;
      if (part >= 1) this.from = null;
    }
    base += this.synth.bend;
    add(); // first pass: needed for LFOs that change the speed of LFOs
    for (let n = 1; n <= LFO_COUNT; n++) {
      const k = LFO[n - 1];
      const sync = p[k.Sync];
      const hz = (sync === 'free' ? p[k.Rate] : bpm / 60 / BEATS[sync]) * 2 ** (mod[k.Rate] ?? 0);
      const own = this.lfos[n - 1].step(seconds, hz, p[k.Shape], p[k.Draw]);
      const value = p[k.Restart] === 'yes' ? own : freeLfos[n - 1];
      const fade = p[k.Fade];
      this.lfoValues[n - 1] = sources[k['']] = value * (fade > 0 ? Math.min(1, this.age / fade) : 1);
    }
    add();
    const get = (id) => p[id] + (mod[id] ?? 0);
    this.mod = mod; // the effects follow the newest voice

    for (let n = 1; n <= 3; n++) {
      const osc = this.oscs[n - 1];
      const k = OSC[n - 1];
      const semis = base + 12 * p[k.Octave] + p[k.Semi] + p[k.Fine] / 100 + (mod.pitch ?? 0) + (mod[k.Pitch] ?? 0);
      const count = p[k.Unison];
      osc.shape = p[k.Wave];
      osc.level = clamp(get(k.Level), 0, 1);
      osc.width = clamp(get(k.Width), 0.05, 0.95);
      const dt = noteHz(semis) / rate;
      osc.dt = Array.from({ length: count }, (_, i) => dt * (count === 1 ? 1 : 2 ** (((i / (count - 1)) * 2 - 1) * p[k.Detune] / 1200)));
      if (osc.shape === 'drawn') osc.table = drawnTable(p[k.Draw], Math.max(...osc.dt));
    }
    this.noise = clamp(get('noiseLevel'), 0, 1);
    this.color = p.noiseColor;
    this.crackle = p.crackleRate / this.synth.rate; // chance of a crackle per sample
    this.fm21 = clamp(get('fm2to1'), 0, 1);
    this.fm32 = clamp(get('fm3to2'), 0, 1);
    this.ring = clamp(get('ring'), 0, 1);
    const pitch = base + (mod.pitch ?? 0);
    this.stringLevel = clamp(get('stringLevel'), 0, 1);
    this.bodyLevel = clamp(get('bodyLevel'), 0, 1);
    if (this.stringLevel > 0 || this.strings) {
      this.strings ??= new Strings(rate);
      this.strings.set(p, noteHz(pitch), clamp(get('stringStiff'), 0, 1), clamp(get('stringHard'), 0, 1));
      if (!this.started) this.strings.start(clamp(get('stringHard'), 0, 1), this.velocity);
    }
    if (this.bodyLevel > 0 || this.body) {
      this.body ??= new Body(rate);
      this.body.set(p, noteHz(pitch), clamp(get('bodySpread'), -0.5, 0.5), this.velocity, this.synth.revision);
      if (!this.started) this.body.start(p.bodyHard, p.bodyNoise, this.velocity);
    }
    this.started = true;
    this.filters.forEach((f, i) => {
      const n = i + 1;
      const track = 2 ** (((this.note - 60) / 12) * p[`keytrack${n}`]);
      f.set(p[`filter${n}Type`], clamp(get(`cutoff${n}`), 0, 1), clamp(get(`reso${n}`), 0, 1), get(`vowel${n}`), track, rate, p[`throat${n}`], noteHz(pitch));
    });
    // brightness by pitch: more or less of the overtones, set for low, middle and high notes
    const at = clamp((pitch - 36) / 24, 0, 2);
    const tilt = at < 1 ? p.brightLow + (p.brightMid - p.brightLow) * at : p.brightMid + (p.brightHigh - p.brightMid) * (at - 1);
    if (tilt !== 0 || this.shelf) (this.shelf ??= new Biquad()).set('highshelf', noteHz(pitch) * 2.5, 0.7, tilt, rate);
    if (this.body && (p.bodyWidth > 0 || this.side)) {
      // the difference goes through the same filters as the sound itself
      this.side ??= { filters: [new Filter(), new Filter()], shelf: null };
      this.side.filters.forEach((f, i) => {
        const n = i + 1;
        const track = 2 ** (((this.note - 60) / 12) * p[`keytrack${n}`]);
        f.set(p[`filter${n}Type`], clamp(get(`cutoff${n}`), 0, 1), clamp(get(`reso${n}`), 0, 1), get(`vowel${n}`), track, rate, p[`throat${n}`], noteHz(pitch));
      });
      if (this.shelf) (this.side.shelf ??= new Biquad()).set('highshelf', noteHz(pitch) * 2.5, 0.7, tilt, rate);
    }
    const touch = 1 - p.velocitySense * (1 - this.velocity);
    if (this.choked) this.fade = Math.max(0, this.fade - seconds / 0.012);
    const gain = clamp(get('volume'), 0, 2) * touch * 0.4 * this.fade;
    const angle = ((clamp(get('pan'), -1, 1) + 1) * Math.PI) / 4;
    this.left = gain * Math.cos(angle);
    this.right = gain * Math.sin(angle);
    this.amp = sources.env1;
    this.age += seconds;
  }

  render(left, right, from, to, back) {
    const { params: p, rate } = this.synth;
    if (this.envs[0].stage === 'done') { this.done = true; return; }
    const before = this.amp ?? 0;
    const wasLeft = this.left, wasRight = this.right;
    this.control((to - from) / rate);
    const rise = (this.amp - before) / (to - from);
    let amp = before;
    // volume and pan glide across the block instead of jumping
    let gl = wasLeft ?? this.left, gr = wasRight ?? this.right;
    const stepL = (this.left - gl) / (to - from), stepR = (this.right - gr) / (to - from);
    const [o1, o2, o3] = this.oscs;
    const [p1, p2, p3] = this.phases;
    const hard = p.sync === 'on';
    const need3 = o3.level > 0 || this.fm32 > 0;
    const need2 = o2.level > 0 || this.fm21 > 0 || this.ring > 0;
    const parallel = p.routing === 'parallel' && this.filters[1].type !== 'off';
    // attack knock: a short low blow next to the tone, whatever makes the tone
    const knock = this.knockTime < p.knockLength * 2 ? p.knockLevel * this.velocity : 0;
    const knockStep = (2 * Math.PI * p.knockTone) / rate;
    const knockNoise = Math.min(1, knockStep * 2);
    let peak = 0;
    for (let i = from; i < to; i++) {
      let s3 = 0, s2 = 0, s1 = 0, wrapped = false;
      if (need3) {
        for (let u = 0; u < o3.dt.length; u++) {
          s3 += wave(o3.shape, p3[u], o3.dt[u], o3.width, o3.table);
          p3[u] = (p3[u] + o3.dt[u]) % 1;
        }
        s3 /= Math.sqrt(o3.dt.length);
      }
      // oscillator 1 first decides whether oscillator 2 restarts
      const push1 = this.fm21;
      if (need2) {
        for (let u = 0; u < o2.dt.length; u++) {
          const at = this.fm32 ? (p2[u] + this.fm32 * this.fm32 * s3 * 2 + 8) % 1 : p2[u];
          s2 += wave(o2.shape, at, o2.dt[u], o2.width, o2.table);
          p2[u] = (p2[u] + o2.dt[u]) % 1;
        }
        s2 /= Math.sqrt(o2.dt.length);
      }
      for (let u = 0; u < o1.dt.length; u++) {
        const at = push1 ? (p1[u] + push1 * push1 * s2 * 2 + 8) % 1 : p1[u];
        s1 += wave(o1.shape, at, o1.dt[u], o1.width, o1.table);
        p1[u] += o1.dt[u];
        if (p1[u] >= 1) { p1[u] %= 1; if (u === 0) wrapped = true; }
      }
      s1 /= Math.sqrt(o1.dt.length);
      if (hard && wrapped) p2.fill(p1[0] * (o2.dt[0] / o1.dt[0]));
      let x = s1 * o1.level + s2 * o2.level + s3 * o3.level;
      if (this.ring) x += (s1 * s2 - x) * this.ring;
      if (this.noise) {
        let n = Math.random() * 2 - 1;
        // brown: white summed up with a small leak, 6 dB less per octave, raised to a similar loudness
        if (this.color === 'brown') n = (this.brown = (this.brown + 0.02 * n) / 1.02) * 3.5;
        // pink: 3 dB less per octave, three leaky sums added to the white (Paul Kellet's filter)
        else if (this.color === 'pink') {
          const b = this.pink;
          b[0] = 0.99765 * b[0] + n * 0.099046;
          b[1] = 0.963 * b[1] + n * 0.2965164;
          b[2] = 0.57 * b[2] + n * 1.0526913;
          n = (b[0] + b[1] + b[2] + n * 0.1848) * 0.32;
        // crackle: single clicks at random moments, most of them small, a few big
        } else if (this.color === 'crackle') n = Math.random() < this.crackle ? n * Math.abs(n) * 4 : 0;
        x += n * this.noise;
      }
      // the oscillators can excite string and body instead of (or besides) being heard
      const dry = x;
      const fed = back ? back[i - from] : 0;
      if (this.strings) x += this.strings.run(dry, amp, fed) * this.stringLevel;
      else x += fed * 0.5;
      if (this.body) x += this.body.run(dry * p.bodyFeed * 0.05) * this.bodyLevel;
      const [f1, f2] = this.filters;
      let y = parallel ? (f1.run(x) + f2.run(x)) * 0.7 : f2.run(f1.run(x));
      if (this.shelf) y = this.shelf.run(y);
      amp += rise;
      const size = Math.abs(y * amp);
      if (size > peak) peak = size;
      gl += stepL;
      gr += stepR;
      let out = y * amp;
      if (knock) {
        const t = this.knockTime + (i - from) / rate;
        this.knockPhase += knockStep;
        this.knockNoise += (Math.random() * 2 - 1 - this.knockNoise) * knockNoise;
        // two milliseconds in, so that it does not click
        out += knock * (Math.sin(this.knockPhase) + this.knockNoise) * Math.exp((-5 * t) / p.knockLength) * Math.min(1, t / 0.002);
      }
      let wide = 0;
      if (this.side) {
        const [s1f, s2f] = this.side.filters;
        const d = this.body.side * this.bodyLevel;
        wide = parallel ? (s1f.run(d) + s2f.run(d)) * 0.7 : s2f.run(s1f.run(d));
        if (this.side.shelf) wide = this.side.shelf.run(wide);
        wide *= amp;
      }
      left[i] += (out + wide) * gl;
      right[i] += (out - wide) * gr;
    }
    this.knockTime += (to - from) / rate;
    // a released voice that rings on ends when it can no longer be heard (at the latest after 30 s)
    this.quiet = peak < 0.0002 ? this.quiet + (to - from) / rate : 0;
    if ((this.released && (this.quiet > 0.3 || this.age > 30)) || this.fade <= 0) this.done = true;
  }
}

export class Synth {
  constructor(rate) {
    this.rate = rate;
    this.bpm = 120;
    this.name = 'sound';  // for reports
    this.revision = 0; // counts changes of the parameters
    this.params = { ...DEFAULTS };
    this.voices = [];
    this.lfos = Array.from({ length: LFO_COUNT }, () => new Lfo()); // those that do not restart
    this.freeLfos = new Array(LFO_COUNT).fill(0);
    this.effects = new Effects(rate);
    this.feedback = new Feedback(rate);
    this.lastNote = 48;
    this.bend = 0;        // semitones
    this.clock = 0;       // samples rendered, to tell whether a note ended just now
    this.ducking = false;
    this.duckGain = 1;
    this.idle = 100;      // seconds without voices: then nothing is computed any more
    this.quiet = 0;      // seconds without voices and without an audible tail: stops it sooner
    this.low = [new Biquad(), new Biquad()];
    this.mod = {};
  }

  setParams(params) { Object.assign(this.params, params); this.revision++; }

  // the modulation slots in use, as [source, target, reach]
  slots() {
    if (this.slotsAt === this.revision) return this.used;
    this.slotsAt = this.revision;
    const p = this.params;
    this.used = [];
    for (let n = 1; n <= SLOT_COUNT; n++) {
      const source = p[`mod${n}Source`];
      const target = p[`mod${n}Target`];
      if (source === 'off' || target === 'off' || !(target in TARGETS)) continue;
      let amount = p[`mod${n}Amount`];
      if (TARGETS[target] === 48) amount *= Math.abs(amount); // pitch: fine near 0
      this.used.push([source, target, amount * TARGETS[target]]);
    }
    return this.used;
  }

  // id: tells two notes of the same pitch apart, so that a late "off" does not end the new one
  noteOn(note, velocity = 1, id = note) {
    const p = this.params;
    if (p.voiceMode === 'legato') {
      // held, or ended this very moment (the next note starts where the last one stops)
      const v = this.voices.at(-1);
      if (v && !v.choked && !v.done && (!v.released || this.clock - v.releasedAt <= 0.02 * this.rate)) {
        v.slur(note);
        v.id = id;
        this.lastNote = note;
        this.idle = 0;
        return;
      }
    }
    const mono = p.voiceMode !== 'poly';
    const held = this.voices.filter((v) => !v.released);
    const last = held.at(-1);
    for (const v of this.voices) {
      if (mono) v.choke();
      else if (v.note === note) v.release();
    }
    this.lastNote = note;
    if (this.voices.length >= MAX_VOICES) this.voices.shift();
    const voice = new Voice(this, note, velocity);
    voice.id = id;
    if (p.voiceMode === 'mono' && last && p.glide > 0) { voice.from = last.note; voice.glided = 0; }
    this.voices.push(voice);
    this.idle = 0;
  }

  noteOff(id) {
    for (const v of this.voices) if (v.id === id) v.release();
  }

  // sidechain: dip now and swell back
  duck() { this.ducking = true; }

  // all ringing notes are damped within 12 ms; what is already in the effects rings out
  stop() { for (const v of this.voices) v.choke(); }

  panic() {
    this.voices = [];
    this.effects = new Effects(this.rate);
    this.feedback = new Feedback(this.rate);
  }

  // adds nothing to old content: left and right are filled from "from" to "to"
  render(left, right, from = 0, to = left.length) {
    this.clock += to - from;
    left.fill(0, from, to);
    right.fill(0, from, to);
    const p = this.params;
    this.idle = this.voices.length ? 0 : this.idle + (to - from) / this.rate;
    // the longest tails have died away; an echo is never silent for as long as 2.5 s
    if (this.idle > 12 || (!this.voices.length && this.quiet > 2.5)) return;
    for (let i = 0; i < 2; i++) this.low[i].set('lowshelf', 150, 0.7, p.lowCut, this.rate);
    for (let start = from; start < to; start += BLOCK) {
      const end = Math.min(to, start + BLOCK);
      this.lfos.forEach((lfo, i) => {
        const sync = p[`lfo${i + 1}Sync`];
        const hz = sync === 'free' ? p[`lfo${i + 1}Rate`] : this.bpm / 60 / BEATS[sync];
        this.freeLfos[i] = lfo.step((end - start) / this.rate, hz, p[`lfo${i + 1}Shape`], p[`lfo${i + 1}Draw`]);
      });
      const newest = this.voices.at(-1);
      // only the newest note is fed back: one string at a time takes off
      const back = p.fbAmount > 0 || this.feedback.swell > 0.001 ? this.feedback.prepare(p, this.mod, noteHz(this.lastNote), start, end) : null;
      for (const voice of this.voices) voice.render(left, right, start, end, voice === newest ? back : null);
      this.mod = newest?.mod ?? {};
      this.effects.run(p, this.bpm, this.mod, left, right, start, end);
      this.feedback.store(left, right, start, end);
      this.voices = this.voices.filter((v) => !v.done);
    }
    let peak = 0;
    for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    this.quiet = this.voices.length || peak > 1e-4 ? 0 : this.quiet + (to - from) / this.rate;
    const depth = clamp(p.duck, 0, 1);
    const back = 1 - Math.exp(-3 / (clamp(p.duckRelease, 0.05, 1) * this.rate));
    for (let i = from; i < to; i++) {
      if (this.ducking) {
        this.duckGain += (1 - depth - this.duckGain) * 0.01;
        if (this.duckGain < 1 - depth + 0.02) this.ducking = false;
      } else this.duckGain += (1 - this.duckGain) * back;
      let l = left[i], r = right[i];
      if (p.lowCut < 0) { l = this.low[0].run(l); r = this.low[1].run(r); }
      const g = p.outLevel * this.duckGain;
      if (!Number.isFinite(l + r)) {
        report(`audio, ${this.name}: not a number at ${(this.clock / this.rate).toFixed(2)} s`, `nan ${this.name}`);
        l = r = 0;
      } else if (Math.abs(l) > 2 || Math.abs(r) > 2) {
        report(`audio, ${this.name}: far into the limiter (${Math.max(Math.abs(l), Math.abs(r)).toFixed(1)}, 1 = full) at ${(this.clock / this.rate).toFixed(2)} s`, `over ${this.name}`);
      }
      left[i] = Math.tanh(l) * g; // soft limit, so chords cannot clip
      right[i] = Math.tanh(r) * g;
    }
  }
}

export { SOURCES };
