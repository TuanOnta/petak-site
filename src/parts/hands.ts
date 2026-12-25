// Motion answers a hand, not a key. The root element says `data-by="keyboard"` while someone works with the keyboard.

const ALONE = new Set(['Shift', 'Control', 'Alt', 'Meta']);

const watch = { capture: true, passive: true };

window.addEventListener(
  'pointerdown',
  () => {
    document.documentElement.dataset.by = 'pointer';
  },
  watch,
);
window.addEventListener(
  'keydown',
  ({ key }) => {
    // Alone, these belong to a shortcut or to a click.
    if (!ALONE.has(key)) document.documentElement.dataset.by = 'keyboard';
  },
  watch,
);
