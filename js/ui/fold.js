// Panel headers: a click on the header collapses or opens the panel. Remembered in the browser.

const KEY = 'beatstudio2.folded';

function load() {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return new Set();
  }
}

function show(section, open) {
  section.classList.toggle('collapsed', !open);
  section.querySelector('.fold')?.setAttribute('aria-expanded', String(open));
}

export function setupFolding() {
  const folded = load();
  for (const head of document.querySelectorAll('.panel-head')) {
    const section = head.parentElement;
    const name = section.getAttribute('aria-label');
    // the help starts closed every time, only the user opens it
    show(section, !section.classList.contains('help') && !folded.has(name));
    head.addEventListener('click', () => {
      const open = section.classList.contains('collapsed');
      show(section, open);
      if (open) folded.delete(name);
      else folded.add(name);
      try { localStorage.setItem(KEY, JSON.stringify([...folded])); } catch { /* private mode */ }
    });
  }
}

// something inside a collapsed panel is asked for: open it
export function unfold(element) {
  const section = element.closest('.collapsed');
  if (section) show(section, true);
}
