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
