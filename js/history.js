// Undo and redo: remembers the state before every change. Changes in quick succession and everything
// that happens while the mouse button is down (dragging, painting, controls) form one step.
// Pure view state (selection, piano roll octave) does not count.

const LIMIT = 50;
const IDLE_MS = 300;

export function createHistory(model, { undoButton, redoButton, snapshot, apply }) {
  const state = () => JSON.stringify(snapshot(model));
  const content = (json) => {
    const { bpm, synths, bars, song } = JSON.parse(json);
    return JSON.stringify({ bpm, synths: synths.map(({ octave, ...s }) => s), bars, song });
  };

  const undoStack = [];
  const redoStack = [];
  let last = state();
  let timer = null;
  let down = false;
  let dirty = false;

  // state including selection, so you can see what happens when undoing
  const entry = (json) => {
    const { selectedBar, selectedSynth } = model;
    return { json, selection: { selectedBar, selectedSynth } };
  };

  function updateButtons() {
    undoButton.disabled = undoStack.length === 0;
    redoButton.disabled = redoStack.length === 0;
  }

  function commit() {
    clearTimeout(timer);
    dirty = false;
    const now = state();
    if (content(now) !== content(last)) {
      undoStack.push(entry(last));
      if (undoStack.length > LIMIT) undoStack.shift();
      redoStack.length = 0; // a new change discards redo
      updateButtons();
    }
    last = now;
  }

  function schedule() {
    clearTimeout(timer);
    if (!down) timer = setTimeout(commit, IDLE_MS);
  }

  window.addEventListener('pointerdown', (e) => {
    if (dirty && !undoButton.contains(e.target) && !redoButton.contains(e.target)) commit(); // finish the previous change
    down = true;
  }, true);
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, () => { down = false; if (dirty) schedule(); }, true);
  }

  // apply the top state of "from", put the current one onto "to"
  function step(from, to) {
    if (dirty) commit();
    const target = from.pop();
    if (target) {
      to.push(entry(last));
      apply({ ...JSON.parse(target.json), ...target.selection });
      clearTimeout(timer);
      dirty = false;
      last = state();
    }
    updateButtons();
  }

  updateButtons();
  undoButton.addEventListener('click', () => step(undoStack, redoStack));
  redoButton.addEventListener('click', () => step(redoStack, undoStack));

  return {
    changed() {
      dirty = true;
      schedule();
    },
  };
}
