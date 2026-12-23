// Small yellow "M" button: mutes a sound or a song lane.
export function muteButton(label, muted, onToggle) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip mute-small';
  b.dataset.tone = 'yellow';
  b.textContent = 'M';
  const show = (on) => {
    b.classList.toggle('selected', on);
    b.setAttribute('aria-pressed', String(on));
  };
  b.setAttribute('aria-label', label);
  show(muted);
  b.addEventListener('click', () => show(onToggle()));
  return b;
}
