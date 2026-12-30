'use strict';

(() => {
  const preferenceKey = 'roomscan-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let savedTheme;
  try { savedTheme = localStorage.getItem(preferenceKey); } catch {}
  let explicit = savedTheme === 'dark' || savedTheme === 'light';
  let theme = explicit ? savedTheme : system.matches ? 'dark' : 'light';

  function apply() {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content =
      theme === 'dark' ? '#111525' : '#f3f7ff';
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.setAttribute('aria-checked', String(theme === 'dark'));
      toggle.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    }
  }

  apply();
  system.addEventListener('change', event => {
    if (explicit) return;
    theme = event.matches ? 'dark' : 'light';
    apply();
  });

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('themeToggle');
    apply();
    toggle.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      explicit = true;
      try { localStorage.setItem(preferenceKey, theme); } catch {}
      apply();
    });
  });
})();
