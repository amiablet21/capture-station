'use strict';

// Light / Dark / System (owner 2026-11-30). The choice is per computer
// (localStorage 'uiTheme'), like the zoom level. Loaded in <head> so the
// page never paints in the wrong theme. "System" follows the computer's
// own light or dark setting and changes with it. theme.css holds the colours.
// splash.html loads this too, so the start-up window draws in the same theme.
(() => {
  const KEY = 'uiTheme';
  const sys = window.matchMedia('(prefers-color-scheme: dark)');
  const get = () => {
    try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'system' ? v : 'light'; } catch { return 'light'; }
  };
  const apply = () => {
    const v = get();
    const theme = v === 'dark' || (v === 'system' && sys.matches) ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    // the desktop window keeps its blank background in step, so the next launch opens in this theme
    try { if (window.api && typeof window.api.themeApplied === 'function') window.api.themeApplied(theme, v); } catch { /* a browser tab, or the splash: no window to tell */ }
  };
  window.uiTheme = {
    get,
    set(v) { try { localStorage.setItem(KEY, v); } catch { /* private mode: this window only */ } apply(); },
  };
  sys.addEventListener('change', apply);
  apply();

  // Menu on the left side (owner 2026-12-11): also per computer, and set
  // here in <head> so the window never paints with the wrong menu first.
  // styles.css keys the layout on html[data-menu="left"] (sidenav block)
  const MKEY = 'uiMenu';
  const getMenu = () => { try { return localStorage.getItem(MKEY) === 'left' ? 'left' : 'top'; } catch { return 'top'; } };
  // a New Window (index.html?solo=...) keeps the menu this computer uses, left or
  // top (owner 2026-12-22: "the menu should still be there to access")
  const SOLO = /[?&]solo=/.test(location.search);
  if (SOLO) document.documentElement.dataset.solo = '1';
  const applyMenu = () => { document.documentElement.dataset.menu = getMenu(); };
  window.uiMenu = {
    get: getMenu,
    set(v) { try { localStorage.setItem(MKEY, v === 'left' ? 'left' : 'top'); } catch { /* private mode: this window only */ } applyMenu(); },
  };
  applyMenu();
  // the left menu folded to icons (owner 2026-12-20), per computer; set here
  // too so the window never paints the wide menu first. styles.css keys on html[data-snfold]
  const FKEY = 'snFold';
  const applyFold = (on) => { if (on) document.documentElement.dataset.snfold = '1'; else delete document.documentElement.dataset.snfold; };
  window.uiMenuFold = {
    get: () => { try { return localStorage.getItem(FKEY) === '1'; } catch { return false; } },
    set(on) { try { localStorage.setItem(FKEY, on ? '1' : '0'); } catch { /* private mode: this window only */ } applyFold(on); },
  };
  applyFold(window.uiMenuFold.get());
})();
