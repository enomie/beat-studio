// Song editor: place clips (bars) on song lanes.
//   LMB on empty space     puts the selected bar here
//   LMB drag on a clip     moves by measures, short bars by beats (also to another lane)
//   LMB on a clip edge     trims from the left or right
//   LMB on a clip          (also after a drag) selects its bar above
//   RMB on a clip          deletes
// A clip occupies the length of its bar (dashed frame), so bars of 4 or 8 steps sit side by side.
// Trimmed parts are a pause. Clips on a lane never overlap.

import { muteButton } from './mutebutton.js';
import { clipSlot, clipSpan, barById } from '../model.js';
import { MAX_LANES, SONG_STEPS, SONG_MEASURES, STEP_COUNT, BEAT_TICKS, TICKS_PER_STEP, slotGrid } from '../constants.js';

const ZOOM = [3, 5, 8, 12, 16, 24, 32]; // width of a 16th in px per step
const LANE_H = 36;
const RULER_H = 22;

export function createSongEditor(container, model, { onChange, onPick, isMuted, onMute, onRemoveLane }) {
  let level = ZOOM.indexOf(16);
  let stepW = ZOOM[level];
  let playStep = null;
  const scroll = el('div', 'song-scroll');
  const canvas = el('div', 'song-canvas');
  canvas.style.setProperty('--lane-h', `${LANE_H}px`);
  canvas.style.setProperty('--ruler-h', `${RULER_H}px`);

  const cells = [];
  for (let b = 0; b < SONG_MEASURES; b++) {
    const cell = el('div', 'ruler-cell', String(b + 1));
    canvas.append(cell);
    cells.push(cell);
  }
  const clipLayer = el('div', 'clip-layer');
  const playhead = el('div', 'playhead');
  playhead.hidden = true;
  canvas.append(clipLayer, playhead);
  scroll.append(canvas);

  // left of the grid: name and M per lane, as wide as the column left of the grid
  const heads = el('div', 'song-heads');
  heads.style.paddingTop = `${RULER_H + 1}px`;
  const addBtn = el('button', 'chip chip-action song-add', '+');
  addBtn.type = 'button';
  addBtn.setAttribute('aria-label', 'New song lane');
  addBtn.addEventListener('click', () => {
    if (model.song.lanes >= MAX_LANES) return;
    model.song.lanes++;
    render();
    onChange();
  });

  const lanes = []; // per lane { line, head }
  let pending = null; // lane that the next right click deletes
  let pendingTimer = null;

  function cancelPending() {
    clearTimeout(pendingTimer);
    if (pending !== null && lanes[pending]) lanes[pending].head.firstChild.textContent = `Lane ${pending + 1}`;
    pending = null;
  }

  // delete a lane with its clips, the lanes below move up
  function removeLane(l) {
    model.song.clips = model.song.clips.filter((c) => c.lane !== l);
    for (const c of model.song.clips) if (c.lane > l) c.lane--;
    model.song.lanes--;
    onRemoveLane(l);
    // rebuild all rows so numbers and M are right
    for (const { line, head } of lanes.splice(0)) { line.remove(); head.remove(); }
    render();
    onChange();
  }

  // adapt rows to model.song.lanes
  function syncLanes() {
    while (lanes.length < model.song.lanes) {
      const l = lanes.length;
      const line = el('div', 'song-lane');
      line.style.top = `${RULER_H + l * LANE_H}px`;
      canvas.insertBefore(line, clipLayer);
      const head = el('div', 'song-head group');
      const name = el('button', 'chip song-name', `Lane ${l + 1}`);
      name.type = 'button';
      head.append(name);
      head.style.height = `${LANE_H}px`;
      head.append(muteButton(`Mute song lane ${l + 1}`, isMuted(l), () => onMute(l)));
      // right click deletes, but only the second time (× shows in between)
      head.addEventListener('pointerdown', (e) => {
        if (e.button !== 2) return;
        e.preventDefault();
        if (model.song.lanes <= 1) return;
        if (pending === l) {
          cancelPending();
          removeLane(l);
          return;
        }
        cancelPending();
        pending = l;
        head.firstChild.textContent = '×';
        pendingTimer = setTimeout(cancelPending, 3000);
      });
      heads.append(head);
      lanes.push({ line, head });
    }
    while (lanes.length > model.song.lanes) {
      const { line, head } = lanes.pop();
      line.remove();
      head.remove();
    }
    canvas.style.height = `${RULER_H + lanes.length * LANE_H}px`;
    addBtn.hidden = lanes.length >= MAX_LANES;
  }
  const wrap = el('div', 'song-wrap');
  wrap.append(heads, scroll, addBtn); // per CSS the "+" sits directly below the last lane
  container.append(wrap);

  let drag = null;

  // everything that depends on the zoom step
  function layout() {
    canvas.style.width = `${SONG_STEPS * stepW}px`;
    canvas.style.setProperty('--step-w', `${stepW}px`);
    const beat = BEAT_TICKS / TICKS_PER_STEP;
    canvas.style.setProperty('--measure-steps', STEP_COUNT);
    canvas.style.setProperty('--beat-steps', STEP_COUNT % beat ? STEP_COUNT : beat); // 7/8: no beat lines
    cells.forEach((cell, b) => {
      cell.style.left = `${b * STEP_COUNT * stepW}px`;
      cell.style.width = `${STEP_COUNT * stepW}px`;
    });
    if (playStep !== null) playhead.style.transform = `translateX(${playStep * stepW}px)`;
    render();
  }

  function render() {
    syncLanes();
    clipLayer.replaceChildren();
    const selectedId = model.bars[model.selectedBar]?.id;
    for (const clip of model.song.clips) {
      const index = model.bars.findIndex((b) => b.id === clip.bar);
      const slot = el('div', 'slot');
      slot.style.left = `${clipSlot(clip) * stepW}px`;
      slot.style.width = `${clipSpan(model, clip) * stepW}px`;
      slot.style.top = `${RULER_H + clip.lane * LANE_H}px`;
      clipLayer.append(slot);

      const c = el('div', 'clip');
      c.dataset.id = String(clip.id);
      c.classList.toggle('active', clip.bar === selectedId);
      c.style.left = `${clip.start * stepW}px`;
      c.style.width = `${clip.length * stepW}px`;
      c.style.top = `${RULER_H + clip.lane * LANE_H}px`;
      c.append(el('span', 'handle handle-l'), el('span', 'clip-label', model.bars[index].name || String(index + 1)), el('span', 'handle handle-r'));
      clipLayer.append(c);
    }
  }

  // are the steps from slot still free on this lane (except for the clip itself)?
  function isFree(lane, slot, span, exceptId) {
    return model.song.clips.every((c) => c.id === exceptId || c.lane !== lane
      || clipSlot(c) >= slot + span || slot >= clipSlot(c) + clipSpan(model, c));
  }

  function position(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function laneAt(y) {
    return Math.min(model.song.lanes - 1, Math.max(0, Math.floor((y - RULER_H) / LANE_H)));
  }

  function place(x, y) {
    const lane = laneAt(y);
    const bar = model.bars[model.selectedBar];
    const at = x / stepW;
    const size = Math.min(bar.steps, STEP_COUNT);
    let slot = Math.floor(at / size) * size;
    // a clip ending between the grid line and the click: attach to it
    for (const c of model.song.clips) {
      const end = clipSlot(c) + clipSpan(model, c);
      if (c.lane === lane && end > slot && end <= at && end % slotGrid(bar) === 0) slot = end;
    }
    if (slot + bar.steps > SONG_STEPS || !isFree(lane, slot, bar.steps)) return;
    model.song.clips.push({ id: model.nextId++, bar: bar.id, lane, start: slot, length: bar.steps, offset: 0 });
    render();
    onChange();
  }

  canvas.addEventListener('pointerdown', (e) => {
    const left = e.button === 0 || e.pointerType === 'touch';
    if (!left && e.button !== 2) return;
    e.preventDefault();

    const { x, y } = position(e);
    if (y < RULER_H) return;

    const clipEl = e.target.closest?.('.clip');
    const clip = clipEl && model.song.clips.find((c) => c.id === Number(clipEl.dataset.id));

    if (!clip) {
      if (left) place(x, y);
      return;
    }
    if (!left) {
      model.song.clips = model.song.clips.filter((c) => c !== clip);
      render();
      onChange();
      return;
    }
    const mode = e.target.classList.contains('handle-l') ? 'left'
      : e.target.classList.contains('handle-r') ? 'right' : 'move';
    drag = { clip, mode, x0: x, orig: { ...clip } };
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const { x, y } = position(e);
    const dx = Math.round((x - drag.x0) / stepW);
    const { clip, orig } = drag;
    let next;

    if (drag.mode === 'move') {
      const grid = slotGrid(barById(model, clip.bar));
      const slot = Math.min(SONG_STEPS - clipSpan(model, clip), Math.max(0, Math.round((clipSlot(orig) + dx) / grid) * grid));
      next = { start: slot + orig.offset, lane: laneAt(y), length: orig.length, offset: orig.offset };
      if (!isFree(next.lane, slot, clipSpan(model, clip), clip.id)) return;
    } else if (drag.mode === 'right') {
      const length = Math.min(barById(model, clip.bar).steps - orig.offset, Math.max(1, orig.length + dx));
      next = { start: orig.start, lane: orig.lane, length, offset: orig.offset };
    } else {
      const d = Math.min(orig.length - 1, Math.max(-orig.offset, dx));
      next = { start: orig.start + d, lane: orig.lane, length: orig.length - d, offset: orig.offset + d };
    }

    if (['start', 'lane', 'length', 'offset'].every((k) => next[k] === clip[k])) return;
    Object.assign(clip, next);
    render();
  });

  function endDrag() {
    if (!drag) return;
    const { clip, orig } = drag;
    const changed = ['start', 'lane', 'length', 'offset'].some((k) => clip[k] !== orig[k]);
    drag = null;
    if (changed) onChange();
    onPick(clip.bar);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  layout();

  return {
    render,
    // dir = +1 in, -1 out; the left edge stays at the same place in the song.
    // returns whether there is room to go further in each direction.
    zoom(dir = 0) {
      const left = scroll.scrollLeft / stepW;
      level = Math.min(ZOOM.length - 1, Math.max(0, level + dir));
      stepW = ZOOM[level];
      layout();
      scroll.scrollLeft = left * stepW;
      return { out: level > 0, in: level < ZOOM.length - 1 };
    },
    // step = position in the song in 16ths (fractions allowed), null = hide
    setPlayhead(step) {
      const last = playStep;
      playStep = step;
      if (step === null) { playhead.hidden = true; return; }
      const px = step * stepW;
      playhead.hidden = false;
      playhead.style.transform = `translateX(${px}px)`; // moves in fractions of a pixel
      // follow only while the playhead was in view: after scrolling away the view stays there
      const hidden = (x) => x < scroll.scrollLeft || x > scroll.scrollLeft + scroll.clientWidth - 24;
      if (hidden(px) && (last === null || !hidden(last * stepW))) {
        scroll.scrollLeft = Math.max(0, px - 24);
      }
    },
  };
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
