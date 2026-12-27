// Light is the default. The button in the header switches, and the choice is
// remembered on this device. setTheme is defined in the page head.
document.querySelector('.theme-toggle').addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try { localStorage.setItem('theme', theme); } catch {}
});
