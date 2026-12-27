// Vim-style keys: j and k move, gg and G jump to the top and bottom, Escape
// lets go. Moving only shifts keyboard focus, so Enter follows a link as usual.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const blocks = '.post :is(p, h2, h3, h4, li, pre, blockquote)';
  const items = [...document.querySelectorAll(`.wrap a, .wrap button, ${blocks}`)].filter(
    // Links inside a paragraph are reached with Tab, so j moves by paragraph.
    (el) => !(el.matches('a') && el.closest(blocks))
  );
  let lastG = 0;

  const moveTo = (index) => {
    const el = items[Math.max(0, Math.min(index, items.length - 1))];
    if (!el) return;
    if (!el.matches('a, button')) el.tabIndex = -1;
    el.focus({ preventScroll: true, focusVisible: true });
    el.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  };

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable]')) return;

    const current = items.indexOf(document.activeElement);
    switch (event.key) {
      case 'j':
        moveTo(current + 1);
        break;
      case 'k':
        moveTo(current - 1);
        break;
      case 'G':
        moveTo(items.length - 1);
        break;
      case 'g':
        if (event.timeStamp - lastG < 500) moveTo(0);
        lastG = event.timeStamp;
        break;
      case 'Escape':
        document.activeElement?.blur();
        break;
    }
  });
})();
