// List of bars: select (LMB), new (+), copy, delete (RMB, twice).

const CONFIRM_MS = 3000;

export function createBarList(container, model, { onSelect, onAdd, onCopy, onRemove }) {
  let pending = null; // index of the bar that the next right click deletes
  let timer = null;

  function cancelPending() {
    clearTimeout(timer);
    pending = null;
  }

  function render() {
    container.replaceChildren();

    model.bars.forEach((bar, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.classList.toggle('selected', i === model.selectedBar);
      b.classList.toggle('confirm', i === pending);
      b.textContent = i === pending ? '×' : bar.name || String(i + 1);
      b.classList.add('chip-name');
      b.setAttribute('aria-label', `Bar ${i + 1}`);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (e.button === 2) {
          if (model.bars.length <= 1) return;
          if (pending === i) {
            cancelPending();
            onRemove(i);
          } else {
            cancelPending();
            pending = i;
            timer = setTimeout(() => { pending = null; render(); }, CONFIRM_MS);
            render();
          }
        } else if (e.button === 0 || e.pointerType === 'touch') {
          cancelPending();
          onSelect(i);
        }
      });
      container.append(b);
    });

    container.append(
      action('+', 'New bar', onAdd),
      action('', 'Copy selected bar', onCopy, 'ico-copy'),
    );
  }

  function action(text, label, handler, icon) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip chip-action';
    b.textContent = text;
    b.setAttribute('aria-label', label);
    b.title = label;
    if (icon) b.classList.add(icon);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.button === 0 || e.pointerType === 'touch') {
        cancelPending();
        handler();
      }
    });
    return b;
  }

  render();
  return { render };
}
