// Piano roll for the selected synth in the selected bar.
// LMB on empty space places a note (drag = length). LMB on a note: drag moves it,
// dragging the right edge changes the length, a click cycles the volume level (full, 2/3, 1/3, off).
// RMB deletes. Clicking the keyboard on the left plays the pitch. Notes are in ticks (48 per 4/4 measure),
// the grid (16ths, triplets or 32nds) only decides where they snap.
// Several notes: Shift+drag draws a selection frame, Shift+click adds or removes one, see handleKey().
// Alt+drag up or down changes the volume level freely. Notes of the other sounds are shown faintly.
// Stop marks (a line with ✕) damp the sound: in stop mode a click places one, drag moves, RMB deletes.

import { TICKS_PER_MEASURE, TICKS_PER_STEP, TICKS_PER_TRIPLET, MAX_NOTES, BEAT_TICKS } from '../constants.js';
import { themeColors } from './theme.js';
import { rowPitches, windowBase, WINDOW_SPAN, isBlackKey, noteName, inScale } from '../music.js';

// The keyboard is as wide as the column left of the grid (110px + 8px gap, minus 1px border),
// so both grids start at the same place. Narrow as in styles.css: short keys.
const KEY_W_WIDE = 117;
const KEY_W_NARROW = 64;
const NARROW = '(max-width: 720px)';
const LEVELS = [1, 2 / 3, 1 / 3];
const MIN_LEVEL = 0.05;
const LEVEL_PX = 150;   // Alt+drag this far for the whole range
const LOWEST_PITCH = 12;
const ZOOM = [0.25, 0.35, 0.5, 0.7, 1, 1.5, 2, 3, 4.5]; // factors on the normal step width
const NARROWEST_STEP = 6;
const MIDDLE_C = 60;      // C4, marked across the whole width
const DRAG_PX = 4;
const EDGE_PX = 8;
const MIN_STEP_W = 24; // below this a long bar scrolls instead of getting narrower

// the color of a sound, as defined in styles.css ([data-color])
const tones = [];
function toneOf(index) {
  if (!tones[index]) {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.dataset.color = index;
    tones[index] = themeColors(probe)('tone');
    probe.remove();
  }
  return tones[index];
}

export function createPianoRoll(canvas, { getSynth, getBar, getNotes, onChange, onAudition, onPreview = () => {}, getChord = () => [0], getGhosts = () => [], getStops = () => [], isStopMode = () => false }) {
  const g = canvas.getContext('2d');
  let raster = 'step'; // 'step' | 'triplet' | 'fine'
  const selected = new Set(); // selected note objects
  let clipboard = [];         // copied notes, start relative to the first one
  let frame = null;           // selection frame while dragging { x0, y0, x1, y1 } in ticks and rows
  let hover = null;           // grid position under the mouse, for paste
  let ghosts = true;
  let zoomLevel = ZOOM.indexOf(1);
  let narrowest = false; // no room to zoom out further
  let playhead = -1;
  let rows = [];
  const rowH = 20;
  let width = 0;
  let KEY_W = KEY_W_WIDE;
  let drag = null;
  let shown = null; // what was last shown: { synth, bar, octave, notes }
  let hidden = false; // the panel was collapsed
  const content = canvas.parentElement; // as wide as the whole bar; the canvas sticks to the left of the view
  const scroller = content.parentElement;
  let pxPerTick = 1;
  let shownBar = null;
  const ticks = () => getBar().steps * TICKS_PER_STEP;

  // The part of the view that is really seen: inside the window, between the top bar and the keyboard
  // at the bottom (both stick over the page), above the automation curves. Offsets within the view.
  // With the page scrolled away from the roll: the whole view.
  function visible() {
    const box = scroller.getBoundingClientRect();
    const dock = content.querySelector('.auto-dock')?.offsetHeight ?? 0;
    const edge = (selector, side, fallback) => document.querySelector(selector)?.getBoundingClientRect()[side] ?? fallback;
    const top = Math.max(0, edge('.bar', 'bottom', 0) - box.top);
    const bottom = Math.min(scroller.clientHeight - dock, edge('.foot', 'top', innerHeight) - box.top, innerHeight - box.top);
    return bottom - top >= 3 * rowH ? { top, height: bottom - top } : { top: 0, height: scroller.clientHeight - dock };
  }

  // scroll so that "pitch" is in the middle
  function scrollToPitch(pitch, behavior = 'instant') {
    const i = rows.findIndex((p) => p <= pitch);
    const view = visible();
    const top = (i < 0 ? rows.length : i) * rowH + rowH / 2 - view.top - view.height / 2;
    scroller.scrollTo({ top, behavior });
  }

  const inBar = () => getNotes().filter((n) => n.start < ticks());
  const inColumns = (n) => n.start + n.length > tickAt(KEY_W) && n.start < tickAt(width);
  const inRows = (n) => {
    const y = rows.indexOf(n.pitch) * rowH;
    const view = visible();
    return y >= scroller.scrollTop + view.top && y + rowH <= scroller.scrollTop + view.top + view.height;
  };

  // scroll to the notes: horizontally only if none is in view, vertically to where the most of them are
  function showNotes(notes) {
    if (!notes.some(inColumns)) scroller.scrollLeft = Math.min(...notes.map((n) => n.start)) * pxPerTick - 24;
    const pitches = notes.filter(inColumns).map((n) => n.pitch).sort((a, b) => a - b);
    if (!pitches.length) return;
    const span = Math.max(1, Math.floor(visible().height / rowH) - 2);
    let best = [0, 0]; // first and last index of the fullest window
    for (let lo = 0, hi = 0; hi < pitches.length; hi++) {
      while (pitches[hi] - pitches[lo] > span) lo++;
      if (hi - lo > best[1] - best[0]) best = [lo, hi];
    }
    scrollToPitch(Math.round((pitches[best[0]] + pitches[best[1]]) / 2));
  }

  const cell = () => (raster === 'step' ? TICKS_PER_STEP : raster === 'triplet' ? TICKS_PER_TRIPLET : TICKS_PER_STEP / 2);
  // x is relative to the view (the canvas), the keyboard stays at the left
  const xOf = (tick) => KEY_W + tick * pxPerTick - scroller.scrollLeft;
  const tickAt = (x) => (x - KEY_W + scroller.scrollLeft) / pxPerTick;
  const rowAt = (y) => Math.min(rows.length - 1, Math.max(0, Math.floor(y / rowH)));

  // edited: the change was made in the roll itself, then the view never moves
  function render(edited = false) {
    const synth = getSynth();
    // forget selected notes that are gone (other bar or sound, undo)
    const present = new Set(getNotes());
    for (const n of selected) if (!present.has(n)) selected.delete(n);
    rows = rowPitches();
    width = scroller.clientWidth;
    if (!width) { hidden = true; return; }
    KEY_W = matchMedia(NARROW).matches ? KEY_W_NARROW : KEY_W_WIDE;
    const steps = getBar().steps;
    const stepW = Math.max(MIN_STEP_W, (width - KEY_W) / steps);
    // the fine grid needs wider steps
    const wide = raster === 'fine' ? Math.max(stepW, MIN_STEP_W * 1.5) : stepW;
    // zooming out stops where the whole bar fits into the view
    const floor = Math.max(NARROWEST_STEP, (width - KEY_W) / steps);
    const zoomed = Math.max(floor, wide * ZOOM[zoomLevel]);
    narrowest = zoomed <= floor;
    pxPerTick = zoomed / TICKS_PER_STEP;
    content.style.width = `${Math.max(width, Math.floor(KEY_W + steps * zoomed))}px`;
    canvas.style.width = `${width}px`;
    if (shownBar !== getBar().id) { scroller.scrollLeft = 0; shownBar = getBar().id; }
    const height = rows.length * rowH;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // The view follows the notes: always to them on another sound or bar, otherwise only if something
    // outside the roll (preset, melody, recording, undo, reopening the panel) left none of them in view.
    // Without notes it shows the octave of the sound.
    const notes = inBar();
    const now = { synth: synth.id, bar: getBar().id, octave: synth.octave, notes: notes.map((n) => `${n.pitch}:${n.start}`).join() };
    if (!edited) {
      const otherSound = shown?.synth !== now.synth;
      const octave = shown?.octave !== now.octave;
      if (notes.length) {
        const lost = (hidden || octave || shown?.notes !== now.notes) && !notes.some((n) => inColumns(n) && inRows(n));
        if (otherSound || shown.bar !== now.bar || lost) showNotes(notes);
      } else if (otherSound || octave) scrollToPitch(windowBase(synth.octave) + WINDOW_SPAN / 2);
    }
    shown = now;
    hidden = false;
    draw(synth);
  }

  function draw(synth) {
    const color = themeColors(canvas);
    g.clearRect(0, 0, width, rows.length * rowH);

    rows.forEach((pitch, i) => {
      const y = i * rowH;
      const root = (((pitch - synth.root) % 12) + 12) % 12 === 0;
      // row
      g.fillStyle = color(inScale(pitch, synth.root, synth.scale) ? 'panel' : 'bg-deep');
      g.fillRect(KEY_W, y, width - KEY_W, rowH);
      if (root) {
        g.fillStyle = color('accent');
        g.globalAlpha = 0.14;
        g.fillRect(KEY_W, y, width - KEY_W, rowH);
        g.globalAlpha = 1;
      }
      g.fillStyle = color('line');
      g.fillRect(KEY_W, y, width - KEY_W, 1);
      // key: black ones are shorter than white ones, like on a piano
      const black = isBlackKey(pitch);
      const keyW = KEY_W - 2;
      g.fillStyle = color('light');
      const key = (w) => {
        g.beginPath();
        g.roundRect(0, y + 1, w, rowH - 1, [0, 4, 4, 0]); // rounded on the right, flush on the left
        g.fill();
      };
      key(keyW);
      if (black) {
        g.fillStyle = color('line');
        key(Math.round(keyW * 0.62));
      }
      g.fillStyle = color(black ? (root ? 'accent' : 'light') : 'on-accent');
      g.font = '12px ui-monospace, monospace';
      g.textBaseline = 'middle';
      g.fillText(noteName(pitch), 8, y + rowH / 2 + 1);
    });

    // middle C: a band in the color of the sound over keyboard and grid, a bit stronger than the root rows
    g.fillStyle = color('accent');
    g.globalAlpha = 0.28;
    g.fillRect(0, rows.indexOf(MIDDLE_C) * rowH + 1, width, rowH - 1);
    g.globalAlpha = 1;

    // vertical lines: grid, beats stronger, measures strongest (only the visible part)
    const first = Math.max(0, Math.floor(tickAt(KEY_W) / cell()));
    const last = Math.min(ticks() / cell(), Math.ceil(tickAt(width) / cell()));
    for (let k = first; k <= last; k++) {
      const tick = k * cell();
      const measure = tick % TICKS_PER_MEASURE === 0;
      const beat = (tick % TICKS_PER_MEASURE) % BEAT_TICKS === 0;
      if (cell() * pxPerTick < 6 && !beat) continue; // too dense: beats only
      g.fillStyle = color(measure && ticks() > TICKS_PER_MEASURE ? 'light' : beat ? 'dim' : 'line');
      g.fillRect(Math.round(xOf(tick)), 0, 1, rows.length * rowH);
    }
    g.save();
    g.beginPath();
    g.rect(KEY_W, 0, width - KEY_W, rows.length * rowH);
    g.clip(); // notes and playhead do not cover the keyboard

    // notes of the other sounds, only as outlines
    if (ghosts) {
      g.lineWidth = 1;
      for (const n of getGhosts()) {
        const i = rows.indexOf(n.pitch);
        if (i < 0 || n.start >= ticks()) continue;
        g.strokeStyle = toneOf(n.color);
        g.beginPath();
        g.roundRect(xOf(n.start) + 1.5, i * rowH + 5.5, Math.max(3, n.length * pxPerTick - 2), rowH - 10, 3);
        g.stroke();
      }
    }

    // notes
    for (const n of getNotes()) {
      const i = rows.indexOf(n.pitch);
      if (i < 0 || n.start >= ticks() || xOf(n.start) > width || xOf(n.start + n.length) < KEY_W) continue;
      const fill = color(n.start % TICKS_PER_STEP === 0 ? 'accent' : 'light');
      const x1 = xOf(n.start) + 1;
      const w = Math.max(3, xOf(Math.min(ticks(), n.start + n.length)) - x1 - 1);
      const alpha = Math.max(0.15, Math.min(1, n.level));
      g.fillStyle = fill;
      g.globalAlpha = alpha;
      g.beginPath();
      g.roundRect(x1, i * rowH + 2, w, rowH - 3, 4);
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = fill;
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(x1 + 0.5, i * rowH + 2.5, w - 1, rowH - 4, 4);
      g.stroke();
      if (selected.has(n)) {
        g.strokeStyle = color('text');
        g.lineWidth = 2;
        g.beginPath();
        g.roundRect(x1, i * rowH + 1, w, rowH - 1, 4);
        g.stroke();
      }
    }

    // stop marks over the whole height, with a ✕ in every octave so one is always in view
    g.fillStyle = color('accent');
    g.font = 'bold 14px ui-monospace, monospace';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    for (const stop of getStops()) {
      if (stop >= ticks()) continue;
      const x = Math.round(xOf(stop));
      g.fillRect(x, 0, 2, rows.length * rowH);
      for (let i = 2; i < rows.length; i += 6) {
        g.fillStyle = color('bg-deep');
        g.fillRect(x - 6, i * rowH + 3, 14, rowH - 6);
        g.fillStyle = color('accent');
        g.fillText('✕', x + 1, i * rowH + rowH / 2 + 1);
      }
    }
    g.textAlign = 'start';

    if (frame) {
      g.strokeStyle = color('text');
      g.lineWidth = 1;
      g.setLineDash([4, 3]);
      g.strokeRect(xOf(frame.x0), frame.y0, (frame.x1 - frame.x0) * pxPerTick, frame.y1 - frame.y0);
      g.setLineDash([]);
    }
    if (drag?.mode === 'level') {
      g.fillStyle = color('text');
      g.font = '12px ui-monospace, monospace';
      g.textBaseline = 'bottom';
      g.fillText(`${Math.round(drag.note.level * 100)} %`, xOf(drag.note.start) + 2, rows.indexOf(drag.note.pitch) * rowH);
    }

    if (playhead >= 0) {
      g.fillStyle = color('text');
      g.fillRect(xOf(playhead), 0, 2, rows.length * rowH);
    }
    g.restore();
  }

  const find = (pitch, tick) => tick < ticks() && getNotes().find((n) => n.pitch === pitch && tick >= n.start && tick < n.start + n.length);
  const overlaps = (pitch, start, length, except) =>
    getNotes().some((o) => o !== except && o.pitch === pitch && o.start < start + length && start < o.start + o.length);
  // start of the next note of the same pitch after "start" (or end of bar)
  const nextStart = (pitch, start, except) =>
    getNotes().reduce((min, o) => (o !== except && o.pitch === pitch && o.start >= start ? Math.min(min, o.start) : min), ticks());

  const stopAt = (x, reach) => getStops().findIndex((t) => t < ticks() && Math.abs(xOf(t) - x) <= reach);
  // a stop mark sits on a grid line
  const snapStop = (tick) => Math.max(0, Math.min(ticks() - cell(), Math.round(tick / cell()) * cell()));

  // Mouse down for stop marks. Returns true if it was one. Outside stop mode notes come first,
  // and only a click right on the line takes the mark.
  function stopDown(e, x, tick, onNote) {
    const placing = isStopMode();
    if (!placing && onNote) return false;
    const stops = getStops();
    let index = stopAt(x, placing ? 7 : 4);
    if (e.button === 2) {
      if (index < 0) return placing;
      stops.splice(index, 1);
    } else {
      if (e.button !== 0 || (index < 0 && !placing)) return false;
      canvas.setPointerCapture(e.pointerId);
      selected.clear();
      if (index < 0) {
        const at = snapStop(tick);
        index = stops.indexOf(at);
        if (index < 0) index = stops.push(at) - 1;
      }
      drag = { mode: 'stop', index };
    }
    onChange();
    render(true);
    return true;
  }

  // Places the selected chord (or single note) and returns the new notes. Notes on these pitches
  // that are in the way are replaced, with "replaceStart" also all starting at the same time (old chord).
  function placeChord(pitch, start, length, replaceStart = false) {
    const notes = getNotes();
    const pitches = getChord().map((step) => pitch + step).filter((p) => p <= 127);
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      const inWay = pitches.includes(n.pitch) && n.start < start + length && start < n.start + n.length;
      if (inWay || (replaceStart && n.start === start)) notes.splice(i, 1);
    }
    const group = pitches.slice(0, Math.max(0, MAX_NOTES - notes.length)).map((p) => ({ pitch: p, start, length, level: 1 }));
    notes.push(...group);
    return group;
  }

  function local(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const { x, y } = local(e);
    const row = rowAt(y);
    const pitch = rows[row];
    if (pitch === undefined) return;

    if (x < KEY_W) {
      if (e.button === 0) onAudition(pitch);
      return;
    }
    const tick = tickAt(x);
    if (tick >= ticks()) return;
    const target = find(pitch, tick);
    for (const n of selected) if (!getNotes().includes(n)) selected.delete(n);
    if (stopDown(e, x, tick, target)) return;

    if (e.button === 2) {
      if (target) {
        getNotes().splice(getNotes().indexOf(target), 1);
        onChange();
        render(true);
      }
      return;
    }
    if (e.button !== 0) return;

    canvas.setPointerCapture(e.pointerId);
    if (e.shiftKey) {
      if (target) {
        if (!selected.delete(target)) selected.add(target);
      } else {
        frame = { x0: tick, y0: y, x1: tick, y1: y };
        drag = { mode: 'frame', from: { tick, y }, before: new Set(selected), moved: true };
      }
      draw(getSynth());
      return;
    }
    if (e.altKey && target) {
      const group = selected.has(target) ? [...selected] : [target];
      drag = { mode: 'level', note: target, group, levels: group.map((n) => n.level), startY: y, startX: x, moved: true };
      draw(getSynth());
      return;
    }
    if (selected.size && !selected.has(target)) { // a click elsewhere only drops the selection
      selected.clear();
      draw(getSynth());
      if (!target) return;
    }
    if (target && selected.has(target)) {
      const edge = x >= xOf(target.start + target.length) - EDGE_PX;
      drag = { mode: edge ? 'groupResize' : 'groupMove', note: target, startX: x, startY: y, startTick: tick, startRow: row, moved: false,
        origin: [...selected].map((n) => ({ n, start: n.start, pitch: n.pitch, length: n.length })) };
      return;
    }
    if (target) {
      const edge = x >= xOf(target.start + target.length) - EDGE_PX;
      drag = { note: target, mode: edge ? 'resize' : 'move', startX: x, startY: y, moved: false, grab: tick - target.start, created: false };
    } else {
      if (getNotes().length >= MAX_NOTES) return;
      const start = Math.max(0, Math.min(ticks() - cell(), Math.floor(tick / cell() + 1e-9) * cell()));
      // with a chord the other notes are added on top and overwrite what is there
      const group = placeChord(pitch, start, cell());
      if (!group.length) return;
      group.forEach((n) => onPreview(n.pitch));
      drag = { note: group[0], group, mode: 'resize', startX: x, startY: y, moved: true, grab: 0, created: true };
      onChange();
      render(true);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = local(e);
    hover = x >= KEY_W ? { tick: tickAt(x), pitch: rows[rowAt(y)] } : null;
    if (!drag) {
      const pitch = rows[rowAt(y)];
      const target = x >= KEY_W && pitch !== undefined ? find(pitch, tickAt(x)) : null;
      if (x >= KEY_W && (isStopMode() || !target) && stopAt(x, 4) >= 0) { canvas.style.cursor = 'ew-resize'; return; }
      if (isStopMode()) { canvas.style.cursor = 'crosshair'; return; }
      canvas.style.cursor = target && x >= xOf(target.start + target.length) - EDGE_PX ? 'ew-resize' : target ? 'grab' : 'crosshair';
      return;
    }
    if (drag.mode === 'frame') {
      const t = Math.max(0, tickAt(x));
      const { from } = drag;
      frame = { x0: Math.min(from.tick, t), x1: Math.max(from.tick, t), y0: Math.min(from.y, y), y1: Math.max(from.y, y) };
      selected.clear();
      drag.before.forEach((n) => selected.add(n));
      const top = rowAt(frame.y0);
      const bottom = rowAt(frame.y1);
      for (const n of getNotes()) {
        const i = rows.indexOf(n.pitch);
        if (i >= top && i <= bottom && n.start < frame.x1 && n.start + n.length > frame.x0) selected.add(n);
      }
      draw(getSynth());
      return;
    }
    if (drag.mode === 'stop') {
      const stops = getStops();
      const at = snapStop(tickAt(x));
      if (at !== stops[drag.index] && !stops.includes(at)) {
        stops[drag.index] = at;
        onChange();
        draw(getSynth());
      }
      return;
    }
    if (drag.mode === 'level') {
      const delta = (drag.startY - y) / LEVEL_PX;
      drag.group.forEach((n, i) => { n.level = Math.min(1, Math.max(MIN_LEVEL, Math.round((drag.levels[i] + delta) * 100) / 100)); });
      onChange();
      draw(getSynth());
      return;
    }
    const { note } = drag;
    if (Math.abs(x - drag.startX) > DRAG_PX || Math.abs(y - drag.startY) > DRAG_PX) drag.moved = true;
    if (!drag.moved) return;

    // scroll along while dragging near the top or bottom edge
    const side = scroller.getBoundingClientRect();
    if (e.clientX < side.left + KEY_W + 16) scroller.scrollLeft -= 12;
    else if (e.clientX > side.right - 40) scroller.scrollLeft += 12;
    if (drag.mode === 'move' || drag.mode === 'groupMove') {
      const view = scroller.getBoundingClientRect();
      if (e.clientY < view.top + rowH) scroller.scrollTop -= rowH / 2;
      else if (e.clientY > view.bottom - rowH) scroller.scrollTop += rowH / 2;
    }

    if (drag.mode === 'groupMove') {
      const dt = Math.round((tickAt(x) - drag.startTick) / cell()) * cell();
      shift(drag.origin, dt, drag.startRow - rowAt(y));
      return;
    }
    if (drag.mode === 'groupResize') {
      const dt = Math.round((tickAt(x) - drag.startTick) / cell()) * cell();
      for (const o of drag.origin) {
        const max = Math.min(ticks() - o.start, nextStart(o.n.pitch, o.start + 1, o.n) - o.start);
        o.n.length = Math.min(max, Math.max(1, o.length + dt));
      }
      onChange();
      render(true);
      return;
    }

    if (drag.mode === 'resize') {
      const cells = Math.floor((tickAt(x) - note.start) / cell()) + 1;
      const grp = drag.group ?? [note];
      const length = Math.min(Math.max(1, cells) * cell(), ticks() - note.start, ...grp.map((m) => nextStart(m.pitch, m.start + 1, m) - m.start));
      if (length >= 1 && length !== note.length) {
        grp.forEach((m) => { m.length = length; });
        onChange();
        render(true);
      }
    } else {
      const start = Math.min(ticks() - note.length, Math.max(0, Math.round((tickAt(x) - drag.grab) / cell()) * cell()));
      const pitch = rows[rowAt(y)];
      if ((start !== note.start || pitch !== note.pitch) && !overlaps(pitch, start, note.length, note)) {
        if (pitch !== note.pitch) onPreview(pitch);
        note.start = start;
        note.pitch = pitch;
        onChange();
        render(true);
      }
    }
  });

  function end() {
    if (!drag) return;
    const { note, moved, mode } = drag;
    drag = null;
    frame = null;
    if (mode === 'stop') return;
    if (mode === 'frame' || mode === 'level') draw(getSynth());
    if (moved || mode === 'groupMove' || mode === 'groupResize') return;
    // with a chord selected, clicking a note overwrites it with the chord
    if (getChord().length > 1) {
      placeChord(note.pitch, note.start, note.length, true).forEach((n) => onPreview(n.pitch));
      onChange();
      render(true);
      return;
    }
    // simple click on an existing note: next volume level, after the last one remove
    const idx = LEVELS.reduce((best, l, i) => (Math.abs(l - note.level) < Math.abs(LEVELS[best] - note.level) ? i : best), 0);
    if (idx + 1 < LEVELS.length) note.level = LEVELS[idx + 1];
    else getNotes().splice(getNotes().indexOf(note), 1);
    onChange();
    render(true);
  }
  // Moves the notes in "origin" (their state before the move) by ticks and semitones, all or none:
  // the group stays inside the bar and keyboard and does not land on a note outside of it.
  function shift(origin, dt, dp) {
    const limit = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const t = limit(dt, -Math.min(...origin.map((o) => o.start)), Math.min(...origin.map((o) => ticks() - o.start - o.length)));
    const d = limit(dp, LOWEST_PITCH - Math.min(...origin.map((o) => o.pitch)), 127 - Math.max(...origin.map((o) => o.pitch)));
    const moving = new Set(origin.map((o) => o.n));
    const blocked = origin.some((o) => getNotes().some((m) => !moving.has(m) && m.pitch === o.pitch + d && m.start < o.start + t + o.length && o.start + t < m.start + m.length));
    if (blocked || origin.every((o) => o.n.start === o.start + t && o.n.pitch === o.pitch + d)) return;
    origin.forEach((o) => { o.n.start = o.start + t; o.n.pitch = o.pitch + d; });
    onChange();
    render(true);
  }

  const copy = () => {
    const first = Math.min(...[...selected].map((n) => n.start));
    clipboard = [...selected].map((n) => ({ ...n, start: n.start - first }));
    return first;
  };

  const remove = () => {
    const notes = getNotes();
    for (let i = notes.length - 1; i >= 0; i--) if (selected.has(notes[i])) notes.splice(i, 1);
    selected.clear();
    onChange();
    render(true);
  };

  // notes in the way are replaced, what does not fit into the bar is left out or cut
  function paste(at) {
    const notes = getNotes();
    const added = clipboard.map((n) => ({ ...n, start: at + n.start }))
      .filter((n) => n.start <= ticks() - 1)
      .map((n) => ({ ...n, length: Math.min(n.length, ticks() - n.start) }));
    if (!added.length) return;
    for (let i = notes.length - 1; i >= 0; i--) {
      const o = notes[i];
      if (added.some((n) => n.pitch === o.pitch && n.start < o.start + o.length && o.start < n.start + n.length)) notes.splice(i, 1);
    }
    selected.clear();
    for (const n of added.slice(0, Math.max(0, MAX_NOTES - notes.length))) { notes.push(n); selected.add(n); }
    onChange();
    render(true);
  }

  // Keyboard for the selection. Returns true if the key was used.
  // Cmd/Ctrl+A all, C copy, X cut, V paste (at the mouse), D duplicate behind the selection.
  // Delete removes, arrows move (Shift+up/down = octave), Escape drops the selection.
  function handleKey(e) {
    const present = new Set(getNotes());
    for (const n of selected) if (!present.has(n)) selected.delete(n);
    if (e.ctrlKey || e.metaKey) {
      if (e.code === 'KeyA') {
        getNotes().forEach((n) => selected.add(n));
        draw(getSynth());
        return true;
      }
      if (e.code === 'KeyV' && clipboard.length) {
        const start = Math.min(...clipboard.map((n) => n.start));
        paste(hover ? Math.max(0, Math.floor(hover.tick / cell()) * cell()) : start);
        return true;
      }
      if (!selected.size) return false;
      if (e.code === 'KeyC') { copy(); return true; }
      if (e.code === 'KeyX') { copy(); remove(); return true; }
      if (e.code === 'KeyD') {
        const first = copy();
        const end = Math.max(...[...selected].map((n) => n.start + n.length));
        const beat = BEAT_TICKS; // the copy starts a whole number of beats later
        paste(first + Math.ceil((end - first) / beat) * beat);
        return true;
      }
      return false;
    }
    if (!selected.size) return false;
    if (e.code === 'Escape') { selected.clear(); draw(getSynth()); return true; }
    if (e.code === 'Delete' || e.code === 'Backspace') { remove(); return true; }
    const move = { ArrowUp: [0, e.shiftKey ? 12 : 1], ArrowDown: [0, e.shiftKey ? -12 : -1], ArrowLeft: [-cell(), 0], ArrowRight: [cell(), 0] }[e.code];
    if (!move) return false;
    shift([...selected].map((n) => ({ n, start: n.start, pitch: n.pitch, length: n.length })), ...move);
    return true;
  }

  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  new ResizeObserver(() => render()).observe(scroller);
  let scrolled = 0;
  scroller.addEventListener('scroll', () => {
    if (scroller.scrollLeft === scrolled) return; // vertical scrolling needs no redraw
    scrolled = scroller.scrollLeft;
    if (width) draw(getSynth());
  });

  return {
    render,
    setRaster(next) { raster = next; render(); },
    setGhosts(on) { ghosts = on; render(); },
    // dir = +1 in, -1 out; the middle of the view stays at the same place in the bar.
    // returns whether there is room to go further in each direction.
    zoom(dir = 0) {
      const half = (scroller.clientWidth - KEY_W) / 2;
      const center = (scroller.scrollLeft + half) / pxPerTick;
      // skip levels that would look the same because the bar already fits
      if (!(dir < 0 && narrowest)) {
        const before = pxPerTick;
        do {
          const next = Math.min(ZOOM.length - 1, Math.max(0, zoomLevel + dir));
          if (next === zoomLevel) break;
          zoomLevel = next;
          render(true);
        } while (dir && pxPerTick === before);
      }
      scroller.scrollLeft = center * pxPerTick - half;
      if (width) draw(getSynth());
      return { out: !narrowest && zoomLevel > 0, in: zoomLevel < ZOOM.length - 1 };
    },
    handleKey,
    cell,
    setPlayhead(tick) {
      if (tick === playhead) return;
      const last = playhead;
      playhead = tick;
      if (!width) return;
      // follow the playhead through long bars, but only while it was in view: after scrolling away it stays
      const hidden = (t) => xOf(t) < KEY_W || xOf(t) > width - 24;
      if (tick >= 0 && !drag && hidden(tick) && (last < 0 || !hidden(last))) scroller.scrollLeft = tick * pxPerTick - 24;
      draw(getSynth());
    },
  };
}
