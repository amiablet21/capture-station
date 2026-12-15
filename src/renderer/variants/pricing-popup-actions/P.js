// Mock-up stand-in for the renderer changes of look P (pricing-popup-actions).
// Run in the page once the all-marketplaces pop-up is open.
(() => {
  const d = document.querySelector('#prPopDlg'); d.classList.add('lk-P');
  const q = (s, r = d) => r.querySelector(s), qa = (s, r = d) => [...r.querySelectorAll(s)];
  const W1 = 'X230-256GB-GRAY-W1';
  // header: a one-line summary instead of "Every marketplace"
  const sub = q('.pr-pp-hd .pr-faint');
  const cbb = q('[data-prbbone]', sub);
  sub.textContent = '';
  const s = document.createElement('span'); s.className = 'pr-hsum';
  s.innerHTML = '6 listings · <b>1 losing</b> · Profit $13.16 to $98.50 · ';
  sub.append(s, cbb);
  // rows: notes become marks, losing rows tinted
  const row = (sel) => q(sel).closest('.pr-wl');
  const r1 = row(`[data-prmin="${W1}"]`); r1.classList.add('is-bad');
  const mx = q(`[data-prmax="${W1}"]`).closest('.pr-wc');
  const w = document.createElement('span'); w.className = 'pwarn'; w.textContent = '!'; w.title = 'Over the $769.00 commission-break cap: above it the break is lost';
  mx.append(w);
  qa('.pr-wl').forEach(l => { const sm = qa('small', l).map(x => x.textContent.trim()).join(' ');
    const fee = q('[data-prov="wm"]', l)?.closest('.pr-wc');
    // owner 2026-12-14: a commission under the normal rate with a max set is a break, the max its approved price
    if (fee && (/break/.test(sm) || /reset/.test(sm))) { const b = document.createElement('span'); b.className = 'pcb'; b.textContent = 'CB'; b.title = 'Commission break: 2% while the price is at or under the max ($789.00)'; fee.prepend(b); }
  });
  // marketplace marks in the header rows
  qa('.pr-whm > b').forEach(b => { const n = b.textContent.trim(); const s = document.createElement('span'); s.className = 'pmk';
    if (n === 'Walmart') { s.classList.add('pmk-wm'); s.innerHTML = ICONS.spark + '<b>Walmart</b>'; }
    else if (n === 'eBay') { s.classList.add('pmk-eb'); s.title = 'eBay'; s.innerHTML = '<i>e</i><i>b</i><i>a</i><i>y</i>'; }
    else if (n === 'Temu') { s.classList.add('pmk-tm'); s.textContent = 'TEMU'; }
    else return; b.replaceWith(s); });
  // Profit under the 5% minimum margin turns amber
  qa('.pr-wpft').forEach(p => { const pct = parseFloat(q('span', p)?.textContent); if (pct < 5) p.classList.add('is-low'); });
  // To fix
  const fixes = [
    { cls: '', who: W1, text: 'loses on price', note: 'Buy Box $729.00, your min $739.00', eff: 'Profit $92.62', btn: 'Set min to $729.00', sel: `[data-prmin="${W1}"]`, val: '729.00' },
    { cls: 'is-amber', who: W1, text: 'max is above the approved break price', note: '$789.00, approved $769.00', eff: 'keeps the 2% break', btn: 'Set max to $769.00', sel: `[data-prmax="${W1}"]`, val: '769.00' },
    { cls: 'is-amber', who: 'eBay', text: 'Profit is under your 5% margin', note: '1.7% at $759.00', eff: 'Profit $40.04 (5.1%)', btn: 'Set price to $791.00', sel: '[data-prch="X230-256GB-GRAY|ebay"]', val: '791.00' },
  ];
  const box = document.createElement('div'); box.className = 'pfx';
  box.innerHTML = `<div class="pfx-h">To fix <span class="pfx-n">${fixes.length}</span><span class="pfx-peek">1 losing on price · 1 max above the break price · eBay under 5%</span><button type="button" class="pr-match pfx-all">Do all 3</button></div>`;
  fixes.forEach(f => { const r = document.createElement('div'); r.className = 'pfx-r ' + f.cls;
    r.innerHTML = `<span class="pfx-d"></span><span class="pfx-t">${f.who === 'eBay' ? '<b>eBay</b>' : `<span class="pr-mono">${f.who}</span>`} ${f.text}<small>${f.note}</small></span><span class="pfx-ef">${f.eff}</span><button type="button" class="pfx-go">${f.btn}</button>`;
    r.querySelector('.pfx-go').onclick = () => { const i = q(f.sel); i.value = f.val; i.closest('.pr-pfv').classList.add('is-staged'); i.closest('.pr-pfv').classList.remove('is-warn');
      r.classList.add('is-done'); r.querySelector('.pfx-go').textContent = 'Undo'; r.querySelector('.pfx-ef').textContent = 'set, waiting for Review';
      if (f.sel.includes('prmax')) q('.pwarn', mx)?.remove(); };
    box.append(r); });
  box.querySelector('.pfx-h').onclick = (e) => { if (!e.target.closest('.pfx-all')) box.classList.toggle('is-folded'); };
  box.querySelector('.pfx-all').onclick = () => qa('.pfx-r:not(.is-done) .pfx-go', box).forEach(b => b.click());
  // one table: the marketplaces and a slimmer chart strip share one frame
  const bxs = q('.pr-bxs'); const tab = document.createElement('div'); tab.className = 'ptab';
  qa(':scope > .pr-bx', bxs).forEach(b => tab.append(b));
  const r = pr.data.rows.find(x => x.sku === 'X230-256GB-GRAY');
  const old = q(':scope > .pr-tr', bxs); const t = document.createElement('div'); t.innerHTML = prTrend(r, 'all', 856, 64);
  old?.remove(); tab.append(t.firstElementChild); bxs.prepend(tab); bxs.prepend(box);
})();
