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
  setupDock();
}

// Scrolling down, the headers of the panels stay below the top bar, stacked. A click brings the panel back.
function setupDock() {
  const top = document.querySelector('header');
  const sections = [...document.querySelectorAll('.panel-head')].map((head) => head.parentElement);
  const dock = document.createElement('div');
  dock.className = 'panel-dock';
  document.body.append(dock);

  const bars = new Map(sections.map((section) => {
    const head = section.querySelector('.panel-head');
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'dock-bar';
    if (section.dataset.tone) bar.dataset.tone = section.dataset.tone;
    bar.innerHTML = '<span></span><i class="fold"></i>';
    bar.firstChild.textContent = head.querySelector('h2').textContent;
    bar.addEventListener('click', () => {
      if (section.classList.contains('collapsed')) head.click();
      const y = section.getBoundingClientRect().top + scrollY - parseFloat(section.style.scrollMarginTop);
      scrollTo({ top: y });
    });
    dock.append(bar);
    return [section, bar];
  }));

  function update() {
    let slot = top.getBoundingClientRect().bottom;
    dock.style.top = `${slot}px`;
    const box = document.querySelector('main > section').getBoundingClientRect();
    dock.style.left = `${box.left}px`;
    dock.style.width = `${box.width}px`;
    for (const [section, bar] of bars) {
      section.style.scrollMarginTop = `${slot}px`; // nothing jumps to a place below the stack
      const rect = section.getBoundingClientRect();
      const stuck = !section.hidden && rect.top < slot - 1;
      bar.hidden = !stuck;
      if (!stuck) continue;
      slot += bar.offsetHeight;
      bar.classList.toggle('passed', rect.bottom <= slot + 1);
    }
  }

  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  const sizes = new ResizeObserver(update);
  sizes.observe(top);
  sizes.observe(document.querySelector('main'));
}

// something inside a collapsed panel is asked for: open it
export function unfold(element) {
  const section = element.closest('.collapsed');
  if (section) show(section, true);
}
