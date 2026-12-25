// Automation curve: draw the curve of a control for the selected bar.
// Clicking a slider's title opens it, a second click closes it.

import { autoDef, autoKey, clampValue } from '../automation.js';
import { themeColors } from './theme.js';
import { unfold } from './fold.js';
import { barTicks, STEP_COUNT, BEAT_TICKS, TICKS_PER_STEP } from '../constants.js';

export function createAutomationCurve(section, { sources, getBar, getBarNumber, onChange }) {
  const title = section.querySelector('h2');
  const canvas = section.querySelector('canvas');
  const clearBtn = section.querySelector('[data-auto="clear"]');
  let open = null; // { kind, param }
  let playhead = -1;
  let last = null; // last drawn point

  // everything belonging to the open curve (follows the selected sound and bar)
  function current() {
    if (!open) return null;
    const { kind, param } = open;
    const item = sources[kind].getItem();
    return { item, def: autoDef(kind, param), key: autoKey(kind, item.id, param) };
  }

  const fieldOf = (kind, param) => (param === 'bend' ? document.querySelector('#bend').closest('.bend')
    : param === 'outLevel' ? document.querySelector('.master-vol')
    : sources[kind].container.querySelector(`#${sources[kind].prefix}-${param}`)?.closest('.field'));
  // value without a curve: the control, for bend the middle
  const base = (c) => c.item.params[open.param] ?? 0;

  // yellow dot on every control that has a curve in this bar (for the selected sound)
  function mark() {
    for (const el of document.querySelectorAll('.has-auto')) el.classList.remove('has-auto');
    for (const key of Object.keys(getBar().auto ?? {})) {
      const [kind, id, param] = key.split(':');
      if (sources[kind].getItem().id === id) fieldOf(kind, param)?.classList.add('has-auto');
    }
  }

  function render() {
    mark();
    for (const el of document.querySelectorAll('.automating')) el.classList.remove('automating');
    section.hidden = !open;
    const c = current();
    if (!c) return;
    fieldOf(open.kind, open.param)?.classList.add('automating');
    title.textContent = `${c.item.label}\n${c.def.label}\nBar ${getBarNumber()}`;
    clearBtn.disabled = !getBar().auto?.[c.key];
    draw();
  }

  function draw() {
    const c = current();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!c || !w || !h) return;
    // long bars zoomed in get very wide: stay below the size limit of a canvas
    const dpr = Math.min(window.devicePixelRatio || 1, 16000 / w);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const color = themeColors(canvas);
    const ticks = barTicks(getBar());
    const bw = w / ticks;

    // grid: 16ths, beats stronger; long bars only show what still has room
    const every = [1, 4, 16, 64].find((n) => n * 3 * bw >= 6) ?? 64; // in 16ths
    for (let i = every; i < getBar().steps; i += every) {
      g.fillStyle = color((i % STEP_COUNT) % (every < 4 ? BEAT_TICKS / TICKS_PER_STEP : STEP_COUNT) === 0 ? 'dim' : 'line');
      g.fillRect(i * 3 * bw, 0, 1, h);
    }

    // without a curve: dashed line at the control's value
    const values = getBar().auto?.[c.key];
    const y = (v) => h - 4 - ((v - c.def.min) / (c.def.max - c.def.min)) * (h - 8);
    const point = (i) => y(values ? values[Math.min(i, values.length - 1)] : base(c));
    g.strokeStyle = color('accent');
    g.lineWidth = 2;
    g.setLineDash(values ? [] : [6, 6]);
    g.beginPath();
    g.moveTo(0, point(0));
    for (let i = 0; i < ticks; i++) g.lineTo((i + 0.5) * bw, point(i));
    g.lineTo(w, point(ticks - 1));
    g.stroke();
    g.setLineDash([]);
    if (values) {
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.globalAlpha = 0.2;
      g.fillStyle = color('accent');
      g.fill();
      g.globalAlpha = 1;
    }

    g.fillStyle = color('dim');
    g.font = '11px ui-monospace, monospace';
    g.fillText(`${c.def.max}${c.def.unit}`, 4, 12);
    g.fillText(`${c.def.min}${c.def.unit}`, 4, h - 5);

    if (playhead >= 0) {
      g.fillStyle = color('text');
      g.fillRect(playhead * bw, 0, 2, h);
    }
  }

  function paint(e) {
    const c = current();
    const r = canvas.getBoundingClientRect();
    const ticks = barTicks(getBar());
    const tick = Math.min(ticks - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * ticks)));
    const ratio = Math.min(1, Math.max(0, (r.bottom - 4 - e.clientY) / (r.height - 8)));
    const value = c.def.min + ratio * (c.def.max - c.def.min);
    const bar = getBar();
    bar.auto ??= {};
    const values = (bar.auto[c.key] ??= Array(ticks).fill(base(c)));
    while (values.length < ticks) values.push(values[values.length - 1]); // bar got longer
    // fill gaps from fast dragging with a straight line
    const from = last ?? { tick, value };
    const lo = Math.min(from.tick, tick);
    const hi = Math.max(from.tick, tick);
    for (let i = lo; i <= hi; i++) {
      const t = tick === from.tick ? 1 : (i - from.tick) / (tick - from.tick);
      values[i] = clampValue(c.def, from.value + (value - from.value) * t);
    }
    last = { tick, value };
    clearBtn.disabled = false;
    mark();
    onChange();
    draw();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    last = null;
    paint(e);
  });
  canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) paint(e); });

  clearBtn.addEventListener('click', () => {
    const c = current();
    delete getBar().auto?.[c.key];
    onChange();
    render();
  });
  section.querySelector('[data-auto="close"]').addEventListener('click', () => { open = null; render(); });

  function toggle(kind, param) {
    open = open?.kind === kind && open.param === param ? null : { kind, param };
    render();
    if (!open) return;
    unfold(section);
    reveal();
  }

  // bring the curve into view: the note editor it sits in goes right above the keyboard and foot.
  // The curve itself is sticky, so scrolling to it would do nothing.
  function reveal() {
    const frame = section.closest('.roll-frame');
    const foot = document.querySelector('.foot');
    frame.style.scrollMarginBottom = `${innerHeight - foot.getBoundingClientRect().top + 8}px`;
    const { top, bottom } = frame.getBoundingClientRect();
    const curveTop = bottom - section.offsetHeight;
    const covered = document.querySelector('header').getBoundingClientRect().bottom; // the sticky top bar
    if (curveTop < covered || bottom > foot.getBoundingClientRect().top || top > innerHeight) {
      frame.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }
  }

  // click on a control title
  for (const [kind, { container, prefix }] of Object.entries(sources)) {
    container.addEventListener('click', (e) => {
      const label = e.target.closest('.field-head label');
      const param = label?.htmlFor.slice(prefix.length + 1);
      if (!param || !autoDef(kind, param)) return;
      e.preventDefault();
      toggle(kind, param);
    });
  }

  new ResizeObserver(draw).observe(canvas);

  return {
    render,
    draw,
    toggle,
    setPlayhead(tick) {
      if (tick === playhead) return;
      playhead = tick;
      draw();
    },
  };
}
