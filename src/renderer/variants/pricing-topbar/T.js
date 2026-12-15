// Mock-up (owner 2026-12-15 on the Pricing top: "I hate how this looks",
// "so crowded", then "you can make the history more subtle perhaps").
// window.tb(v) restyles the live page in place; T.css carries the looks.
window.tb = (v) => {
  const pg = document.querySelector('#pricingPage'); pg.classList.add('tb-' + v);
  const head = pg.querySelector('.wl-head'), ut = pg.querySelector('.pr-utabs');
  const chips = pg.querySelector('#prChips'), fx = pg.querySelector('#prFx');
  // History stays, but small (owner: "you can make the history more subtle perhaps"):
  // a plain link beside the icons, or a clock icon
  pg.querySelector('.wlp-tabs').remove();
  const hist = document.createElement('button'); hist.type = 'button';
  if (v === 2) { hist.className = 'tb-hist'; hist.textContent = 'History'; }
  else { hist.className = 'pr-ico tb-hico'; hist.title = 'History: prices sent from here'; hist.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'; }
  head.querySelector('#prRefreshBtn').before(hist);
  // counts as on the owner's screen
  const n = { all: 234, winning: 140, losing: 50 };
  chips.querySelectorAll('[data-prchip]').forEach(b => { b.querySelector('b').textContent = n[b.dataset.prchip]; });
  fx.querySelectorAll('.pr-fxs').forEach(c => c.remove()); // suggestion chips move into the Filters pop-up
  const fb = fx.querySelector('.pr-fxbtn');
  const title = head.querySelector('h2');
  if (v === 1) { // one line: tabs and Filters beside the title
    fb.innerHTML = 'Filter<span class="tb-on">New<i>×</i></span>';
    title.after(chips, fx); ut.hidden = true;
  }
  if (v === 2) { // two quiet lines: tabs left, a plain Filter link right
    fb.innerHTML = 'Filter: <b>New</b> <span class="tb-car">▾</span>';
    ut.querySelector('.pr-utsep').remove();
    ut.querySelector('.pr-headsp').after(fx);
  }
  if (v === 3) { // one line of two drop-downs
    chips.hidden = true;
    const sh = document.createElement('button'); sh.type = 'button'; sh.className = 'tb-dd'; sh.innerHTML = 'All <b>234</b> <span class="tb-car">▾</span>';
    fb.className = 'tb-dd'; fb.innerHTML = 'Filter: <b>New</b> <span class="tb-car">▾</span>';
    title.after(sh, fx); ut.hidden = true;
  }
};
// History, Refresh and Settings as one menu (owner 2026-12-15 on look 1's
// three icons: "these can all be like one button or dropdown or something")
window.tbMenu = (open) => {
  const head = document.querySelector('#pricingPage .wl-head');
  const ics = [...head.querySelectorAll('.pr-ico')];
  const wrap = document.createElement('div'); wrap.className = 'tb-more';
  wrap.innerHTML = '<button type="button" class="pr-ico tb-dots" title="More" aria-label="More"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>'
    + `<div class="tb-menu"${open ? '' : ' hidden'}>`
    + '<button type="button"><svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg><span>Refresh</span></button>'
    + '<button type="button"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span>History</span></button>'
    + '<button type="button"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg><span>Settings</span></button></div>';
  ics[0].before(wrap); ics.forEach(b => b.remove());
};
// "All" becomes a drop-down of item sets (owner 2026-12-15: "make a dropdown
// for ALL, where I can select incentive, and then it will filter to only
// items in an incentive that i import via excel/csv. The winning and losing
// will also reflect"). Mock: the set picked, its counts, the menu open or not.
window.tbSet = (pick, open) => {
  const chips = document.querySelector('#pricingPage #prChips');
  // the Filter button goes too (owner: "remove this"): New and Open box join the sets
  document.querySelector('#pricingPage #prFx').remove();
  const sets = [['all', 'All items', 234, 140, 50], ['new', 'New', 143, 92, 28], ['open', 'Open box', 71, 40, 17], ['used', 'Used', 14, 6, 4], ['scrap', 'Scrap', 6, 1, 1], ['inc', 'Incentive', 61, 38, 14], ['dec', 'December breaks', 42, 30, 9]];
  const cur = sets.find(s => s[0] === pick);
  const all = chips.querySelector('[data-prchip="all"]');
  all.innerHTML = `${cur[0] === 'all' ? 'All' : cur[1]}<b>${cur[2]}</b><span class="tb-car">▾</span>`;
  all.classList.add('tb-setbtn');
  chips.querySelector('[data-prchip="winning"] b').textContent = cur[3];
  chips.querySelector('[data-prchip="losing"] b').textContent = cur[4];
  const wrap = document.createElement('span'); wrap.className = 'tb-setwrap'; all.before(wrap); wrap.append(all);
  const m = document.createElement('div'); m.className = 'tb-menu tb-setmenu'; if (!open) m.hidden = true;
  m.innerHTML = sets.map((s, i) => (i === 5 ? '<div class="tb-sep"></div>' : '') + `<button type="button" class="${s[0] === pick ? 'is-on' : ''}"><span class="tb-tick">${s[0] === pick ? '✓' : ''}</span><span>${s[1]}</span><small>${s[2]}</small></button>`).join('')
    + '<div class="tb-sep"></div><button type="button" class="tb-imp"><span class="tb-tick">+</span><span>Import a list (Excel or CSV)…</span><small></small></button>'
    + '<button type="button" class="tb-imp tb-more2"><span class="tb-tick"></span><span>Custom filter…</span><small></small></button>';
  wrap.append(m);
};
