// Synth tabs: select (LMB), new (+), delete (RMB, twice).

import { MAX_SYNTHS } from '../constants.js';
import { muteButton } from './mutebutton.js';

const CONFIRM_MS = 3000;

export function createSynthList(container, model, { onSelect, onAdd, onRemove, isMuted, onMute }) {
  let pending = null;
  let timer = null;

  function cancelPending() {
    clearTimeout(timer);
    pending = null;
  }

  function render() {
    container.replaceChildren();
    model.synths.forEach((synth, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip chip-name';
      b.classList.toggle('selected', i === model.selectedSynth);
      b.classList.toggle('confirm', i === pending);
      b.textContent = i === pending ? '×' : synth.label;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (e.button === 2) {
          if (model.synths.length <= 1) return;
          if (pending === i) {
            cancelPending();
            onRemove(i);
          } else {
            cancelPending();
            pending = i;
            timer = setTimeout(() => { pending = null; render(); }, CONFIRM_MS);
            render();
          }
        } else if (e.button === 0) {
          cancelPending();
          onSelect(i);
        }
      });
      const pair = document.createElement('span');
      pair.className = 'group synth-tab';
      pair.dataset.color = synth.color;
      pair.append(b, muteButton(`${synth.label} mute`, isMuted(synth.id), () => onMute(synth.id)));
      container.append(pair);
    });

    if (model.synths.length < MAX_SYNTHS) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'chip chip-action';
      add.textContent = '+';
      add.setAttribute('aria-label', 'New sound');
      add.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (e.button === 0) { cancelPending(); onAdd(); }
      });
      container.append(add);
    }
  }

  render();
  return { render };
}
