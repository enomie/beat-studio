// Effects of one sound, computed on the sum of its voices. The order is free: the slots fx1..fx8
// name what comes first, second and so on. All stereo, processed in place.

export const FX_SLOTS = 8;
export const FX_TYPES = ['off', 'drive', 'amp', 'cabinet', 'eq', 'compressor', 'chorus', 'phaser', 'flanger', 'delay', 'reverb', 'resonance'];
export const DRIVES = ['soft', 'tube', 'hard', 'fuzz', 'fold', 'octave', 'crush'];
const BEATS = { '1/4': 1, '1/8.': 0.75, '1/8': 0.5, '1/8T': 1 / 3, '1/16': 0.25 };

const clamp = (v, lo, hi) => (v > lo ? (v < hi ? v : hi) : lo);

// filter after the usual cookbook formulas
export class Biquad {
  x1 = 0; x2 = 0; y1 = 0; y2 = 0;

  set(type, hz, q, db, rate) {
    const w = (2 * Math.PI * clamp(hz, 10, rate * 0.45)) / rate;
    const cos = Math.cos(w);
    const al = Math.sin(w) / (2 * q);
    const A = 10 ** (db / 40);
    const s = 2 * Math.sqrt(A) * al;
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lowpass') [b0, b1, b2, a0, a1, a2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + al, -2 * cos, 1 - al];
    else if (type === 'highpass') [b0, b1, b2, a0, a1, a2] = [(1 + cos) / 2, -1 - cos, (1 + cos) / 2, 1 + al, -2 * cos, 1 - al];
    else if (type === 'peak') [b0, b1, b2, a0, a1, a2] = [1 + al * A, -2 * cos, 1 - al * A, 1 + al / A, -2 * cos, 1 - al / A];
    else if (type === 'lowshelf') {
      [b0, b1, b2] = [A * (A + 1 - (A - 1) * cos + s), 2 * A * (A - 1 - (A + 1) * cos), A * (A + 1 - (A - 1) * cos - s)];
      [a0, a1, a2] = [A + 1 + (A - 1) * cos + s, -2 * (A - 1 + (A + 1) * cos), A + 1 + (A - 1) * cos - s];
    } else {
      [b0, b1, b2] = [A * (A + 1 + (A - 1) * cos + s), -2 * A * (A - 1 + (A + 1) * cos), A * (A + 1 + (A - 1) * cos - s)];
      [a0, a1, a2] = [A + 1 - (A - 1) * cos + s, 2 * (A - 1 - (A + 1) * cos), A + 1 - (A - 1) * cos - s];
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }

  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = Math.abs(y) < 1e-20 ? 0 : y;
    return y;
  }
}

class Delay {
  constructor(size) { this.data = new Float32Array(size); this.at = 0; }

  read(samples) {
    const size = this.data.length;
    let pos = this.at - clamp(samples, 1, size - 2);
    if (pos < 0) pos += size;
    const i = pos | 0;
    return this.data[i] + (this.data[(i + 1) % size] - this.data[i]) * (pos - i);
  }

  write(x) {
    this.data[this.at] = x;
    this.at = (this.at + 1) % this.data.length;
  }
}

const SHAPES = {
  soft: (x) => Math.tanh(x),
  tube: (x) => (x >= 0 ? Math.tanh(x) : 0.8 * Math.tanh(1.4 * x)),
  hard: (x) => clamp(x, -1, 1),
  fuzz: (x) => (x >= 0 ? Math.tanh(4 * x) : 0.7 * Math.tanh(9 * x)),
  fold: (x) => Math.sin(x * 1.5),
  octave: (x) => Math.tanh(Math.abs(x) * 2),
  crush: (x) => Math.round(clamp(x, -1, 1) * 6) / 6,
};

// a shaper computed at twice the rate (less false tones), its offset taken out again
function shaper(shape) {
  let last = 0, dcIn = 0, dc = 0;
  return (x) => {
    const y = (shape((x + last) / 2) + shape(x)) / 2;
    last = x;
    dc = y - dcIn + 0.997 * dc;
    dcIn = y;
    return dc;
  };
}

// every effect: make(rate) -> set(p, bpm, mod) and run(left, right, from, to)
const perSide = (make) => [make(), make()];
const each = (sides, buffers, from, to) => {
  for (let c = 0; c < 2; c++) {
    const buf = buffers[c], run = sides[c];
    for (let i = from; i < to; i++) buf[i] = run(buf[i]);
  }
};
const get = (p, mod, id, lo = 0, hi = 1) => clamp(p[id] + (mod[id] ?? 0), lo, hi);

const EFFECTS = {
  drive(rate) {
    let type, sides, gain = 1, level = 1, mix = 1;
    const tone = perSide(() => new Biquad());
    return {
      set(p, bpm, mod) {
        if (type !== p.driveType) { type = p.driveType; sides = perSide(() => shaper(SHAPES[type] ?? SHAPES.soft)); }
        gain = 1 + get(p, mod, 'driveAmount') ** 2 * 80;
        level = p.driveLevel;
        mix = p.driveMix;
        tone.forEach((f) => f.set('lowpass', 600 * 30 ** p.driveTone, 0.7, 0, rate));
      },
      run(buffers, from, to) {
        each(sides.map((shape, c) => (x) => x * (1 - mix) + tone[c].run(shape(x * gain)) * level * 0.5 * mix), buffers, from, to);
      },
    };
  },
  // guitar amp: three tube stages with filters between them, then tone controls
  amp(rate) {
    let g1 = 1, g2 = 1, level = 1;
    const sides = perSide(() => {
      const f = Array.from({ length: 8 }, () => new Biquad());
      f[0].set('highpass', 90, 0.7, 0, rate);
      f[1].set('peak', 750, 0.7, 7, rate);
      f[2].set('highpass', 140, 0.7, 0, rate);
      f[3].set('lowpass', 6500, 0.7, 0, rate);
      f[4].set('highpass', 80, 0.7, 0, rate);
      return { f, t1: shaper((x) => SHAPES.tube(3 * x)), t2: shaper((x) => SHAPES.tube(3 * x)), t3: shaper((x) => SHAPES.tube(3 * x)) };
    });
    return {
      set(p, bpm, mod) {
        const gain = get(p, mod, 'ampGain');
        g1 = 1 + gain * 22;
        g2 = 1 + gain * 5;
        level = p.ampLevel;
        for (const { f } of sides) {
          f[5].set('lowshelf', 200, 0.7, p.ampBass, rate);
          f[6].set('peak', 700, 0.8, p.ampMid, rate);
          f[7].set('highshelf', 2500, 0.7, p.ampTreble, rate);
        }
      },
      run(buffers, from, to) {
        each(sides.map(({ f, t1, t2, t3 }) => (x) => {
          let y = t1(f[1].run(f[0].run(x)) * g1);
          y = t2(f[2].run(y) * g2);
          y = t3(f[3].run(y) * 2);
          y = f[4].run(y);
          return f[7].run(f[6].run(f[5].run(y))) * level * 0.3;
        }), buffers, from, to);
      },
    };
  },
  cabinet(rate) {
    let mix = 1;
    const sides = perSide(() => [new Biquad().set('highpass', 95, 0.7, 0, rate), new Biquad().set('peak', 2200, 1.1, 6, rate),
      new Biquad().set('lowpass', 4300, 0.7, 0, rate), new Biquad().set('lowpass', 4800, 0.7, 0, rate)]);
    return {
      set(p) { mix = p.cabMix; },
      run(buffers, from, to) {
        each(sides.map((f) => (x) => x + (f[3].run(f[2].run(f[1].run(f[0].run(x)))) - x) * mix), buffers, from, to);
      },
    };
  },
  eq(rate) {
    const sides = perSide(() => [new Biquad(), new Biquad(), new Biquad()]);
    return {
      set(p, bpm, mod) {
        const mid = p.eqMidFreq * 2 ** ((mod.eqMidFreq ?? 0) * 3);
        for (const f of sides) {
          f[0].set('lowshelf', 150, 0.7, p.eqLow, rate);
          f[1].set('peak', mid, p.eqMidQ, p.eqMid, rate);
          f[2].set('highshelf', 4000, 0.7, p.eqHigh, rate);
        }
      },
      run(buffers, from, to) { each(sides.map((f) => (x) => f[2].run(f[1].run(f[0].run(x)))), buffers, from, to); },
    };
  },
  compressor(rate) {
    let env = 0, threshold = 1, slope = 0, attack = 1, release = 1, makeup = 1;
    return {
      set(p) {
        threshold = 10 ** ((-36 * p.compAmount) / 20);
        slope = 1 - 1 / (1 + 11 * p.compAmount);
        attack = 1 - Math.exp(-1 / (p.compAttack * rate));
        release = 1 - Math.exp(-1 / (p.compRelease * rate));
        makeup = 10 ** ((12 * p.compAmount) / 20);
      },
      run([left, right], from, to) {
        for (let i = from; i < to; i++) {
          const size = Math.max(Math.abs(left[i]), Math.abs(right[i]));
          env += (size - env) * (size > env ? attack : release);
          const gain = (env > threshold ? (threshold / env) ** slope : 1) * makeup;
          left[i] *= gain;
          right[i] *= gain;
        }
      },
    };
  },
  chorus: (rate) => wavering(rate, (p) => ({ base: 0.022, depth: 0.004 * p.chorusDepth, speed: p.chorusRate, feedback: 0, mix: p.chorusMix }), 'chorusMix'),
  flanger: (rate) => wavering(rate, (p) => ({ base: 0.004, depth: 0.003, speed: p.flangerRate, feedback: p.flangerFeedback, mix: p.flangerMix }), 'flangerMix'),
  phaser(rate) {
    let phase = 0, speed = 0.4, mix = 0.5, feedback = 0;
    const sides = perSide(() => ({ x: new Float32Array(6), y: new Float32Array(6), back: 0 }));
    return {
      set(p) { speed = p.phaserRate; mix = p.phaserMix; feedback = p.phaserFeedback; },
      run(buffers, from, to) {
        for (let i = from; i < to; i++) {
          phase = (phase + speed / rate) % 1;
          for (let c = 0; c < 2; c++) {
            const s = sides[c];
            const hz = 1000 * 2 ** (1.8 * Math.sin(2 * Math.PI * (phase + c * 0.15)));
            const t = Math.tan((Math.PI * hz) / rate);
            const a = (t - 1) / (t + 1);
            let y = buffers[c][i] + s.back * feedback;
            for (let k = 0; k < 6; k++) {
              const out = a * y + s.x[k] - a * s.y[k];
              s.x[k] = y;
              s.y[k] = out;
              y = out;
            }
            s.back = y;
            buffers[c][i] = buffers[c][i] * (1 - mix * 0.4) + y * mix;
          }
        }
      },
    };
  },
  delay(rate) {
    const lines = perSide(() => new Delay(Math.ceil(rate * 2.6)));
    const dark = [0, 0];
    let time = 0, goal = 1, feedback = 0, mix = 0, tone = 1, cross = false;
    return {
      set(p, bpm, mod) {
        goal = Math.min(2.5, (60 / bpm) * (BEATS[p.delayTime] ?? 0.75)) * rate;
        time ||= goal;
        feedback = p.delayFeedback;
        mix = get(p, mod, 'delayMix');
        tone = 0.1 + 0.9 * p.delayTone;
        cross = p.delayPingpong === 'on';
      },
      run([left, right], from, to) {
        for (let i = from; i < to; i++) {
          time += (goal - time) * 0.0005;
          const a = lines[0].read(time), b = lines[1].read(time);
          dark[0] += (a - dark[0]) * tone;
          dark[1] += (b - dark[1]) * tone;
          lines[0].write(cross ? (left[i] + right[i]) / 2 + dark[1] * feedback : left[i] + dark[0] * feedback);
          lines[1].write(cross ? dark[0] * feedback : right[i] + dark[1] * feedback);
          left[i] += dark[0] * mix;
          right[i] += dark[1] * mix;
        }
      },
    };
  },
  // sympathetic resonance: a set of open strings, one per half tone, that ring along with what is played
  resonance(rate) {
    const strings = [];
    for (let note = 33; note <= 96; note++) {
      for (let k = 1; k <= 3; k++) {
        const hz = 440 * 2 ** ((note - 69) / 12) * k;
        // low strings sit on the left, high ones on the right, as seen from the keys
        const at = ((note - 33) / 63) * 0.8 + 0.1;
        if (hz < rate * 0.45) strings.push({ w: (2 * Math.PI * hz) / rate, k, low: (220 * k / hz) ** 0.3, left: Math.cos((at * Math.PI) / 2), right: Math.sin((at * Math.PI) / 2) });
      }
    }
    const count = strings.length;
    const [y1, y2, k1, k2, input, left, right] = Array.from({ length: 7 }, () => new Float64Array(count));
    strings.forEach((s, i) => { left[i] = s.left; right[i] = s.right; });
    let decay = 0, mix = 0;
    return {
      set(p) {
        mix = p.resonanceMix;
        if (decay === p.resonanceDecay) return;
        decay = p.resonanceDecay;
        strings.forEach((s, i) => {
          const r = 0.001 ** (1 / (decay * clamp(s.low, 0.3, 1.8) * rate));
          k1[i] = 2 * r * Math.cos(s.w);
          k2[i] = -r * r;
          input[i] = ((1 - r) * Math.sin(s.w)) / s.k;
        });
      },
      run([outLeft, outRight], from, to) {
        for (let n = from; n < to; n++) {
          const x = (outLeft[n] + outRight[n]) * 0.5;
          let l = 0, r = 0;
          for (let i = 0; i < count; i++) {
            let y = k1[i] * y1[i] + k2[i] * y2[i] + input[i] * x;
            if (y < 1e-20 && y > -1e-20) y = 0;
            y2[i] = y1[i];
            y1[i] = y;
            l += y * left[i];
            r += y * right[i];
          }
          outLeft[n] += l * mix * 3;
          outRight[n] += r * mix * 3;
        }
      },
    };
  },
  // room: eight echoes with feedback side by side, then four that smear them
  reverb(rate) {
    const scale = rate / 44100;
    const sides = [0, 23].map((spread) => ({
      combs: [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((n) => ({ data: new Float32Array(Math.round((n + spread) * scale)), at: 0, low: 0 })),
      passes: [556, 441, 341, 225].map((n) => ({ data: new Float32Array(Math.round((n + spread) * scale)), at: 0 })),
    }));
    let feedback = 0.8, damp = 0.3, mix = 0;
    return {
      set(p, bpm, mod) {
        feedback = 0.7 + 0.28 * p.reverbSize;
        damp = p.reverbDamp * 0.7;
        mix = get(p, mod, 'reverbMix');
      },
      run([left, right], from, to) {
        for (let i = from; i < to; i++) {
          const input = (left[i] + right[i]) * 0.015;
          for (let c = 0; c < 2; c++) {
            let sum = 0;
            for (const comb of sides[c].combs) {
              const y = comb.data[comb.at];
              comb.low = y * (1 - damp) + comb.low * damp;
              comb.data[comb.at] = input + comb.low * feedback;
              if (++comb.at === comb.data.length) comb.at = 0;
              sum += y;
            }
            for (const pass of sides[c].passes) {
              const held = pass.data[pass.at];
              pass.data[pass.at] = sum + held * 0.5;
              if (++pass.at === pass.data.length) pass.at = 0;
              sum = held - sum;
            }
            const buf = c ? right : left;
            buf[i] = buf[i] * (1 - mix * 0.4) + sum * mix * 2.5;
          }
        }
      },
    };
  },
};

// chorus and flanger: a copy with a short, wavering delay
function wavering(rate, settings, mixId) {
  const lines = perSide(() => new Delay(Math.ceil(rate * 0.05)));
  let s = null, mix = 0, phase = 0;
  return {
    set(p, bpm, mod) {
      s = settings(p);
      mix = clamp(s.mix + (mod[mixId] ?? 0), 0, 1);
    },
    run(buffers, from, to) {
      for (let i = from; i < to; i++) {
        phase = (phase + s.speed / rate) % 1;
        for (let c = 0; c < 2; c++) {
          const x = buffers[c][i];
          const y = lines[c].read((s.base + s.depth * Math.sin(2 * Math.PI * (phase + c * 0.25))) * rate);
          lines[c].write(x + y * s.feedback);
          buffers[c][i] = x * (1 - mix * 0.3) + y * mix * 0.8;
        }
      }
    },
  };
}

export class Effects {
  made = new Map(); // "slot:type" -> effect, so a moved control does not clear echoes

  constructor(rate) { this.rate = rate; }

  run(p, bpm, mod, left, right, from, to) {
    const buffers = [left, right];
    for (let n = 1; n <= FX_SLOTS; n++) {
      const type = p[`fx${n}`];
      if (!(type in EFFECTS)) continue;
      const key = `${n}:${type}`;
      let fx = this.made.get(key);
      if (!fx) this.made.set(key, (fx = EFFECTS[type](this.rate)));
      fx.set(p, bpm, mod);
      fx.run(buffers, from, to);
    }
  }
}

// ---- feedback: what comes out of the effects finds its way back, in tune with the note ----

export class Feedback {
  band = new Biquad();

  constructor(rate) {
    this.rate = rate;
    this.line = new Delay(Math.ceil(rate * 0.2));
    this.out = new Float32Array(128); // what goes back into the voices for this block
  }

  // before the voices: take from the line what left the speaker a whole number of periods ago
  prepare(p, mod, hz, from, to) {
    const amount = clamp(p.fbAmount + (mod.fbAmount ?? 0), 0, 1);
    const harmonic = hz * Math.round(p.fbHarmonic);
    const period = this.rate / harmonic;
    const delay = Math.ceil((this.rate * 0.004) / period) * period;
    this.band.set('peak', harmonic, 6, 18, this.rate);
    this.swell += (amount - this.swell) * Math.min(1, (to - from) / (this.rate * p.fbSwell));
    for (let i = from; i < to; i++) this.out[i - from] = Math.tanh(this.band.run(this.line.read(delay - (i - from))) * 0.4) * this.swell ** 2;
    return this.out;
  }

  // after the effects
  store(left, right, from, to) {
    for (let i = from; i < to; i++) this.line.write((left[i] + right[i]) / 2);
  }

  swell = 0;
}
