// Things that ring by themselves: a string (plucked, struck, bowed or fed by the oscillators)
// and a body with many partials (wood, metal, skin, cymbal, bell). Computed sample by sample.

const clamp = (v, lo, hi) => (v > lo ? (v < hi ? v : hi) : lo);
const STIFF = 4; // allpasses that make the upper partials of a stiff string sharp

class Line {
  constructor(size) { this.data = new Float32Array(size); this.at = 0; }

  // the value written "delay" samples ago (delay >= 1)
  read(delay) {
    const size = this.data.length;
    let pos = this.at - delay;
    if (pos < 0) pos += size;
    const i = pos | 0;
    const f = pos - i;
    return this.data[i] * (1 - f) + this.data[(i + 1) % size] * f;
  }

  write(x) {
    this.data[this.at] = x;
    this.at = (this.at + 1) % this.data.length;
  }
}

// delay in samples that the loop filters add at the angle w (radians per sample)
const lowpassDelay = (c, w) => Math.atan2(c * Math.sin(w), 1 - c * Math.cos(w)) / w;
const allpassDelay = (a, w) => -(Math.atan2(-Math.sin(w), a + Math.cos(w)) - Math.atan2(-a * Math.sin(w), 1 + a * Math.cos(w))) / w;

// one string: a delay line of one period, fed back through a lowpass
class Wire {
  lp = 0; dcIn = 0; dc = 0;

  constructor(rate) {
    this.rate = rate;
    this.line = new Line(Math.ceil(rate / 16));
    this.neck = new Line(Math.ceil(rate / 16)); // bowing needs the string in two halves
    this.ap = new Float32Array(STIFF * 2);
    this.excite = null;
    this.pos = 0;
  }

  set(hz, decay, bright, stiff) {
    const f = clamp(hz, 20, this.rate / 8);
    const w = (2 * Math.PI * f) / this.rate;
    this.c = 0.85 * (1 - bright) ** 1.5;
    this.a = -0.6 * stiff;
    const extra = lowpassDelay(this.c, w) + (stiff > 0 ? STIFF * allpassDelay(this.a, w) : 0);
    this.period = this.rate / f;
    this.delay = Math.max(2, this.period - extra);
    this.stiff = stiff > 0;
    // lose 60 dB within "decay" seconds; make up for what the lowpass takes at the fundamental
    const loss = (1 - this.c) / Math.sqrt(1 - 2 * this.c * Math.cos(w) + this.c * this.c);
    this.gain = Math.min(0.9998, 0.001 ** (1 / (f * decay)) / loss);
  }

  pluck(how, position, hard, velocity) {
    const length = Math.max(2, Math.round(how === 'pluck' ? this.period : this.period * (0.08 + 0.6 * (1 - hard * velocity))));
    const raw = new Float32Array(length);
    let smooth = 0;
    const open = 0.08 + 0.92 * hard * (0.4 + 0.6 * velocity);
    for (let i = 0; i < length; i++) {
      if (how === 'pluck') {
        smooth += open * (Math.random() * 2 - 1 - smooth);
        raw[i] = smooth;
      } else {
        raw[i] = Math.sin((Math.PI * (i + 0.5)) / length); // the hammer
      }
    }
    // hitting at "position" removes the partials with a knot there
    const gap = Math.max(1, Math.round(position * this.period));
    const out = new Float32Array(length + gap);
    for (let i = 0; i < length; i++) { out[i] += raw[i]; out[i + gap] -= raw[i]; }
    let max = 0;
    for (const v of out) max = Math.max(max, Math.abs(v));
    for (let i = 0; i < out.length; i++) out[i] *= velocity / (max || 1);
    this.excite = out;
    this.pos = 0;
  }

  loop(x) {
    this.lp = (1 - this.c) * x + this.c * this.lp;
    let y = this.lp;
    if (this.stiff) {
      for (let i = 0; i < STIFF; i++) {
        const z = this.ap[i * 2];
        const out = this.a * y + z - this.a * this.ap[i * 2 + 1];
        this.ap[i * 2] = y;
        this.ap[i * 2 + 1] = out;
        y = out;
      }
    }
    return y * this.gain;
  }

  run(input) {
    let x = input;
    if (this.excite && this.pos < this.excite.length) x += this.excite[this.pos++];
    const y = this.line.read(this.delay);
    this.line.write(x + this.loop(y));
    return y;
  }

  // friction of a bow: it sticks to the string and slips off again
  bow(speed, pressure, position) {
    const near = Math.max(1, this.delay * clamp(position, 0.03, 0.5));
    const far = Math.max(1, this.delay - near);
    const bridge = -this.loop(this.line.read(near));
    const nut = -this.neck.read(far);
    const dv = speed - (bridge + nut);
    const grip = Math.min(1, (Math.abs(dv * (5 - 4 * pressure) + 0.001) + 0.75) ** -4);
    const push = dv * grip;
    this.neck.write(bridge + push);
    this.line.write(nut + push);
    // the output rides on an offset from the bow, take it out
    const out = bridge * 2;
    this.dc = out - this.dcIn + 0.995 * this.dc;
    this.dcIn = out;
    return this.dc;
  }
}

export class Strings {
  wires = [];
  struck = false;

  constructor(rate) { this.rate = rate; }

  // p: the sound's parameters, hz: pitch of the note
  set(p, hz, stiffness, pressure) {
    const count = p.stringCount;
    while (this.wires.length < count) this.wires.push(new Wire(this.rate));
    this.wires.length = count;
    this.how = p.stringExcite;
    this.position = p.stringPos;
    this.pressure = pressure;
    this.wires.forEach((wire, i) => {
      const side = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      wire.set(hz * 2 ** ((side * p.stringDetune) / 1200), p.stringDecay, p.stringBright, stiffness);
    });
  }

  start(hard, velocity) {
    if (this.how === 'pluck' || this.how === 'strike') this.wires.forEach((w) => w.pluck(this.how, this.position, hard, velocity));
  }

  // "input": hardness = how hard the oscillators drive, position = where (a comb, as with a pluck)
  fed(input) {
    this.comb ??= new Line(Math.ceil(this.rate / 16));
    const x = input * 0.03 * (0.4 + this.pressure);
    this.comb.write(x);
    return x - 0.5 * this.comb.read(Math.max(1, this.position * this.wires[0].period) + 1);
  }

  // input: the mixer signal (only "input" uses it), drive: envelope of the voice (only the bow uses it)
  // back: what returns from the speaker, it shakes the string whatever plays it
  run(input, drive, back = 0) {
    let sum = 0;
    for (const wire of this.wires) {
      if (this.how === 'bow') sum += back * 0.1 + wire.bow(0.03 + 0.2 * drive, this.pressure, this.position) * 1.5;
      else sum += wire.run((this.how === 'input' ? this.fed(input) : 0) + back * 0.02);
    }
    return sum / Math.sqrt(this.wires.length);
  }
}

// ---- body: a bank of ringing partials ----

// fixed pseudo random numbers, so a cymbal is the same cymbal every time
function scattered(count, from, to, seed) {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => from * (to / from) ** ((i + random()) / count));
}

export const MATERIALS = {
  wood: [1, 3.93, 9.54, 16.8, 24.2, 31.5],
  bar: [1, 2.76, 5.4, 8.93, 13.34, 18.64, 24.81, 31.87],
  skin: [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5, 3.6, 4.06, 4.15, 4.6, 4.9, 5.13, 5.4, 5.65],
  bell: [0.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.43, 6.8, 8.21],
  cymbal: scattered(64, 1, 38, 4711),
  string: Array.from({ length: 40 }, (_, i) => (i + 1) * Math.sqrt(1 + 0.0004 * (i + 1) ** 2)),
};

const MAX_MODES = 320; // up to 64 partials, each up to three strings and one long after ring

export class Body {
  count = 0;
  time = 0;
  low = 0;

  constructor(rate) {
    this.rate = rate;
    for (const name of ['y1', 'y2', 'k1', 'k2', 'in', 'pos']) this[name] = new Float32Array(MAX_MODES);
  }

  set(p, hz, spread, velocity, revision) {
    // many partials are costly to set up: only when something has changed
    if (this.revision === revision && this.spread === spread && Math.abs(hz - this.hz) < hz * 0.0003) return;
    Object.assign(this, { revision, spread, hz });
    const table = MATERIALS[p.bodyMaterial] ?? MATERIALS.wood;
    const partials = p.bodyPartials;
    // beyond the measured partials of a material the series goes on
    const ratios = Array.from({ length: partials }, (_, i) => table[i] ?? table.at(-1) * ((i + 1) / table.length) ** 1.5);
    // stiffness grows towards the high keys
    const stiff = p.bodyStiff ** 2 * 0.004 * clamp(2 ** ((hz - 261) / 500), 0.3, 6);
    const twins = p.bodyChorus > 0 ? [[-1, 0.34], [0.1, 0.33], [1.1, 0.33]] : [[0, 1]];
    // felt: a soft blow reaches fewer high partials than a hard one
    const corner = (330 + 3300 * (p.bodyHard * (0.35 + 0.65 * velocity)) ** 1.6) * (hz / 261) ** 0.25;
    const long = p.bodyDecay * (220 / hz) ** (0.55 * p.bodyKeyDecay);
    let n = 0, total = 0, power = 0;
    // liveliness: every partial of every key is a little different, but the same each time it is struck
    const key = Math.round(69 + 12 * Math.log2(hz / 440));
    const uneven = (i, what) => {
      const x = Math.sin(key * 12.9898 + i * 78.233 + what * 37.719) * 43758.5453;
      return (x - Math.floor(x)) * 2 - 1;
    };
    const mode = (f, amp, seconds, place = 0) => {
      if (f > this.rate * 0.45 || n >= MAX_MODES || amp < 0.0003) return;
      const w = (2 * Math.PI * f) / this.rate;
      const r = 0.001 ** (1 / (seconds * this.rate));
      this.k1[n] = 2 * r * Math.cos(w);
      this.k2[n] = -r * r;
      this.in[n] = amp * Math.sin(w);
      this.pos[n] = place * p.bodyWidth;
      n++;
    };
    for (let i = 0; i < partials; i++) {
      const k = i + 1;
      const base = p.bodyMaterial === 'string' ? k : ratios[i];
      const ratio = (base * Math.sqrt((1 + stiff * k * k) / (1 + stiff))) ** (1 + spread * 0.5);
      const f = hz * ratio;
      let amp = Math.max(0.02, ratios[i]) ** (-1.2 * (1 - p.bodyBright));
      // hitting at a point removes the partials with a knot there
      if (p.bodyPos > 0) amp *= Math.abs(Math.sin(Math.PI * k * p.bodyPos)) + 0.04;
      amp *= 1 - p.bodyFelt + p.bodyFelt / (1 + (f / corner) ** 2.2);
      // soundboard: weak in the deepest tones, a few broad resonances
      const hump = (at, wide) => Math.exp(-(((f - at) / wide) ** 2));
      amp *= 1 - p.bodyBoard + p.bodyBoard * ((f * f) / (f * f + 85 * 85)) * (1 + 0.5 * hump(190, 90) + 0.35 * hump(520, 200) + 0.25 * hump(1700, 600));
      // high partials die sooner, the more so the stronger the damping
      const seconds = long / (1 + p.bodyDamp * 1.5 * Math.max(0, ratio - 1));
      const live = p.bodyLive;
      const loud = amp * 2 ** (uneven(i, 1) * 0.7 * live);
      const rings = seconds * 2 ** (uneven(i, 2) * 0.9 * live);
      const apart = p.bodyChorus * (1 + uneven(i, 3) * 0.8 * live);
      // the lowest partials stay nearer to the middle
      const wide = Math.min(1, 0.35 + i / 6);
      twins.forEach(([side, share], t) => mode(f * 2 ** ((side * apart) / 1200), loud * share * (1 - p.bodyAfter), rings, uneven(i, 4 + t) * wide));
      if (p.bodyAfter > 0) mode(f * (1 + 0.0002 * (1 + uneven(i, 7) * 3 * live)), loud * p.bodyAfter, rings * 4.2, uneven(i, 8) * wide);
      total += amp;
      power++;
    }
    this.count = n;
    this.norm = 2.5 / Math.sqrt(total * total * 0.15 + total || 1);
  }

  // the blow: a short push (harder = shorter) plus some noise
  start(hard, noise, velocity) {
    this.width = Math.max(1, Math.round(this.rate * (0.0002 + 0.006 * (1 - hard) ** 2)));
    this.noise = noise;
    this.soft = 0.03 + 0.97 * hard * hard;
    this.noiseLeft = Math.round(this.rate * 0.012);
    this.velocity = velocity;
    this.time = 0;
  }

  run(input) {
    let x = input;
    if (this.time < this.width) x += ((Math.sin((Math.PI * (this.time + 0.5)) / this.width) * 2) / this.width) * 1.6 * this.velocity;
    if (this.time < this.noiseLeft) {
      // duller for a soft mallet
      this.low += this.soft * (Math.random() * 2 - 1 - this.low);
      x += this.low * this.noise * this.velocity * (1 - this.time / this.noiseLeft) * 0.15;
    }
    this.time++;
    let sum = 0, side = 0;
    for (let i = 0; i < this.count; i++) {
      const y = this.k1[i] * this.y1[i] + this.k2[i] * this.y2[i] + this.in[i] * x;
      this.y2[i] = this.y1[i];
      this.y1[i] = y;
      sum += y;
      side += y * this.pos[i];
    }
    this.side = side * this.norm; // difference between left and right
    return sum * this.norm;
  }
}

