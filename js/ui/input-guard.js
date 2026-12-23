// Turns off browser input. Only the app's input applies.
// Limits: reserved browser shortcuts (Cmd/Ctrl+W, T, N, Q, tab switching) cannot be
// intercepted by a page.

// fields where normal typing stays allowed (tempo input, menus, sliders).
export function isEditable(target) {
  return target instanceof Element && target.matches('input, select, textarea');
}

// fields holding text: selecting, the context menu and the clipboard keys work there.
const isText = (target) => target instanceof Element && target.matches('input:not([type]), input[type="text"], input[type="number"], textarea');

export function installInputGuard() {
  // context menu (right click) off; right click belongs to the app.
  window.addEventListener('contextmenu', (e) => { if (!isText(e.target)) e.preventDefault(); });

  // middle mouse button (autoscroll) and extra buttons.
  window.addEventListener('auxclick', (e) => e.preventDefault());
  window.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });

  // dragging elements, text selection.
  window.addEventListener('dragstart', (e) => e.preventDefault());
  window.addEventListener('selectstart', (e) => { if (!isEditable(e.target)) e.preventDefault(); });

  // zooming via Ctrl/Cmd + mouse wheel and touch gesture.
  window.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false });
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    window.addEventListener(type, (e) => e.preventDefault());
  }

  // keyboard: everything off except normal typing in input fields.
  window.addEventListener('keydown', (e) => {
    const typing = isEditable(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d+$/.test(e.key);
    const editing = isText(e.target) && (e.ctrlKey || e.metaKey) && !e.altKey && ['KeyA', 'KeyC', 'KeyV', 'KeyX', 'KeyZ', 'KeyY'].includes(e.code);
    if (!typing && !editing) e.preventDefault();
  }, { capture: true });
  window.addEventListener('keyup', (e) => {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });
}
