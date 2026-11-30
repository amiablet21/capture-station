'use strict';

// Light / Dark / System (owner 2026-11-30). The choice is per computer
// (localStorage 'uiTheme'), like the zoom level. Loaded in <head> so the
// page never paints in the wrong theme. "System" follows the computer's
// own light or dark setting and changes with it. theme.css holds the colours.
(() => {
  const KEY = 'uiTheme';
  const sys = window.matchMedia('(prefers-color-scheme: dark)');
  const get = () => {
    try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'system' ? v : 'light'; } catch { return 'light'; }
  };
  const apply = () => {
    const v = get();
    document.documentElement.dataset.theme = v === 'dark' || (v === 'system' && sys.matches) ? 'dark' : 'light';
  };
  window.uiTheme = {
    get,
    set(v) { try { localStorage.setItem(KEY, v); } catch { /* private mode: this window only */ } apply(); },
  };
  sys.addEventListener('change', apply);
  apply();
})();
