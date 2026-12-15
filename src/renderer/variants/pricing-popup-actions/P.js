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
    else if (n === 'eBay') { s.classList.add('pmk-eb'); s.title = 'eBay';
      // eBay's own wordmark (simple-icons' ebay.svg), its four letters in eBay's colours
      s.innerHTML = '<svg viewBox="0 4.6 24 13" aria-label="eBay"><defs><linearGradient id="pmkEb" gradientUnits="userSpaceOnUse" x1="0" x2="24" y1="0" y2="0"><stop offset=".252" class="s1"/><stop offset=".252" class="s2"/><stop offset=".5" class="s2"/><stop offset=".5" class="s3"/><stop offset=".742" class="s3"/><stop offset=".742" class="s4"/></linearGradient></defs><path fill="url(#pmkEb)" d="M6.056 12.132v-4.92h1.2v3.026c.59-.703 1.402-.906 2.202-.906 1.34 0 2.828.904 2.828 2.855 0 .233-.015.457-.06.668.24-.953 1.274-1.305 2.896-1.344.51-.018 1.095-.018 1.56-.018v-.135c0-.885-.556-1.244-1.53-1.244-.72 0-1.245.3-1.305.81h-1.275c.136-1.29 1.5-1.62 2.686-1.62 1.064 0 1.995.27 2.415 1.02l-.436-.84h1.41l2.055 4.125 2.055-4.126H24l-3.72 7.305h-1.346l1.07-2.04-2.33-4.38c.13.255.2.555.2.93v2.46c0 .346.01.69.04 1.005H16.8a6.543 6.543 0 01-.046-.765c-.603.734-1.32.96-2.32.96-1.48 0-2.272-.78-2.272-1.695 0-.15.015-.284.037-.405-.3 1.246-1.36 2.086-2.767 2.086-.87 0-1.694-.315-2.2-.93 0 .24-.015.494-.04.734h-1.18c.02-.39.04-.855.04-1.245v-1.05h-4.83c.065 1.095.818 1.74 1.853 1.74.718 0 1.355-.3 1.568-.93h1.24c-.24 1.29-1.61 1.725-2.79 1.725C.95 15.009 0 13.822 0 12.232c0-1.754.982-2.91 3.116-2.91 1.688 0 2.93.886 2.94 2.806v.005zm9.137.183c-1.095.034-1.77.233-1.77.95 0 .465.36.97 1.305.97 1.26 0 1.935-.69 1.935-1.814v-.13c-.45 0-.99.006-1.484.022h.012zm-6.06 1.875c1.11 0 1.876-.806 1.876-2.02s-.768-2.02-1.893-2.02c-1.11 0-1.89.806-1.89 2.02s.765 2.02 1.875 2.02h.03zm-4.35-2.514c-.044-1.125-.854-1.546-1.725-1.546-.944 0-1.694.474-1.815 1.546z"/></svg>'; }
    else if (n === 'Temu') { s.classList.add('pmk-tmi'); s.title = 'Temu'; s.innerHTML = '<img src="variants/pricing-popup-actions/temu.png" alt="Temu">'; }
    else return; b.replaceWith(s); });
  // Profit under the 5% minimum margin turns amber
  qa('.pr-wpft').forEach(p => { const pct = parseFloat(q('span', p)?.textContent); if (pct < 5) p.classList.add('is-low'); });
  // To fix
  const fixes = [
    { cls: '', who: W1, text: 'loses on price', note: 'Buy Box $729.00, your min $739.00', eff: 'Profit $92.62', btn: 'Set min to $729.00', sel: `[data-prmin="${W1}"]`, val: '729.00' },
    { cls: 'is-amber', who: W1, text: 'max is above the approved break price', note: '$789.00, approved $769.00', eff: 'keeps the 2% break', btn: 'Set max to $769.00', sel: `[data-prmax="${W1}"]`, val: '769.00' },
    { cls: 'is-amber', who: 'eBay', text: 'Profit is under your 5% margin', note: '1.7% at $759.00', eff: 'Profit $40.04 (5.1%)', btn: 'Set price to $791.00', sel: '[data-prch="X230-256GB-GRAY|ebay"]', val: '791.00' },
  ];
  const box = document.createElement('div'); box.className = 'pfx is-folded'; // owner 2026-12-14: "always have this compressed"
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
  old?.remove(); bxs.prepend(tab); bxs.prepend(box);
  // owner 2026-12-14: charts removed for now; cost, shipping and stock get their own box
  const item = q('.pr-bxitem'); if (item) { const ib = document.createElement('div'); ib.className = 'pitem'; ib.append(item); tab.prepend(ib); }
})();
// live walmart.com pane beside the stacked boxes (owner 2026-12-14: a button
// to see the live Walmart page, like a split screen); in the build the app's
// own walmart.com view (wmSiteView) is laid over .plive, in phone mode
(() => {
  const d = document.querySelector('#prPopDlg'); const qa = (s) => [...d.querySelectorAll(s)];
  qa('.pr-bx.is-wm .pr-wl:not(.pr-wheads) .pr-wwho').forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'plv' + (i === 0 ? ' is-on' : ''); b.title = 'Open the live walmart.com page'; b.innerHTML = ICONS.spark; w.querySelector('.pr-mono').after(b); });
  window.pLive = () => {
    const bxs = d.querySelector('.pr-bxs'); const main = document.createElement('div'); main.className = 'pmain';
    [...bxs.children].forEach(c => main.append(c)); bxs.append(main);
    const pane = document.createElement('div'); pane.className = 'plive';
    pane.innerHTML = `<div class="plv-bar"><span>‹</span><span>›</span><span>↻</span><span class="plv-u">walmart.com/ip/5551234567</span><span class="plv-sw"><b>Phone</b><i>Desktop</i></span><span title="Open in your browser">↗</span><span>×</span></div>
      <div class="plv-ph"><div class="plv-top">${ICONS.spark}<span>Search Walmart</span></div><div class="plv-img"><i></i></div><div class="plv-t">Tablet X230 10.4", 256GB, Gray, Wi-Fi + LTE, Unlocked</div><div class="plv-p">$729.00</div><div class="plv-by">Sold and shipped by <u>TechHub Direct</u></div><div class="plv-cta">Add to cart</div><div class="plv-cmp">Compare all sellers (3)</div><div class="plv-note">Stand-in: the real walmart.com page (mobile) shows here</div></div>`;
    bxs.append(pane); d.classList.add('is-live');
  };
})();
// eBay and Temu prices that make Walmart's average Profit (owner 2026-12-14:
// "Walmart is the pricing I use to follow for eBay and Temu ... suggestions
// that will match the same profit (avg) of Walmart"). Mock numbers:
// Walmart avg = (92.62 + 69.10 + 98.50 + 98.50) / 4 = 89.68
// eBay: price x (1 - 13% - 3%) - 612 - 12.40 = 89.68 -> 850.10
// Temu: price x (1 - 0%) - 612 - 11.00 = 89.68 -> 712.68
window.pSug = (v) => {
  const d = document.querySelector('#prPopDlg'); d.classList.add('sg-' + v);
  const S = { ebay: { to: '850.10', pNow: '$13.16', diff: '+$76.52' }, temu: { to: '712.68', pNow: '$76.00', diff: '+$13.68' } };
  const wmHead = d.querySelector('.pr-bx.is-wm .pr-wheads .pr-whm');
  const avg = document.createElement('span'); avg.className = 'psg-avg'; avg.innerHTML = 'avg Profit <b>$89.68</b>'; wmHead.append(avg);
  ['ebay', 'temu'].forEach(k => {
    const inp = d.querySelector('[data-prch="X230-256GB-GRAY|' + k + '"]'); const row = inp.closest('.pr-wl'); const box = row.closest('.pr-bx'); const head = box.querySelector('.pr-wheads'); const s = S[k];
    if (v === 1) { // a column beside the price
      head.children[1].textContent = 'Suggested'; head.children[1].title = 'Price that makes Walmart\'s average Profit'; head.children[1].classList.add('psg-hd');
      row.children[1].innerHTML = '<button type="button" class="psg-chip" title="Price that makes Walmart\'s average Profit, $89.68">' + s.to + '</button>';
    }
    if (v === 2) { // a line in the marketplace's header
      const l = document.createElement('div'); l.className = 'psg-line';
      l.innerHTML = 'To make Walmart\'s average Profit ($89.68): <b>$' + s.to + '</b> <span class="psg-diff">' + s.diff + ' Profit</span><button type="button" class="psg-use">Use</button>';
      head.after(l);
    }
  });
  if (v === 3) { // the To fix list, opened
    const box = d.querySelector('.pfx'); box.classList.remove('is-folded');
    [...box.querySelectorAll('.pfx-r')].forEach(r => { if (/eBay/.test(r.textContent)) r.remove(); });
    const add = (k, name) => { const s = S[k]; const r = document.createElement('div'); r.className = 'pfx-r is-amber';
      r.innerHTML = '<span class="pfx-d"></span><span class="pfx-t"><b>' + name + '</b> makes less than Walmart<small>Profit ' + s.pNow + ', Walmart avg $89.68</small></span><span class="pfx-ef">' + s.diff + ' Profit</span><button type="button" class="pfx-go">Set price to $' + s.to + '</button>'; box.append(r); };
    add('ebay', 'eBay'); add('temu', 'Temu');
    box.querySelector('.pfx-n').textContent = '4'; box.querySelector('.pfx-all').textContent = 'Do all 4';
    const all = document.createElement('button'); all.type = 'button'; all.className = 'pr-match psg-all'; all.textContent = 'Match Walmart on eBay and Temu';
    box.querySelector('.pfx-h').insertBefore(all, box.querySelector('.pfx-all'));
  }
};

// Item box looks (owner 2026-12-15: "I want to make this container look better").
window.pItem = (v) => {
  const d = document.querySelector('#prPopDlg'); d.classList.add('it-' + v);
  const box = d.querySelector('.pitem'); const it = box.querySelector('.pr-bxitem');
  const [cost, ship, stock] = it.children;
  const hint = (el, t) => { const s = document.createElement('small'); s.className = 'pit-hint'; s.textContent = t; el.append(s); };
  if (v === 1 || v === 3) {
    hint(cost, 'per unit'); hint(ship, 'avg of last 10 orders');
    const st = stock.querySelector('.pr-bxstock'); st.innerHTML = '<b>39</b>'; hint(stock, '18 here · 21 at WFS');
  }
  if (v === 2) {
    const st = stock.querySelector('.pr-bxstock'); st.innerHTML = '<b>18</b><span class="pit-sep">here</span><b>21</b><span class="pit-sep">at WFS</span>';
  }
  if (v === 3) {
    const h = document.createElement('div'); h.className = 'pit-h'; h.innerHTML = '<span>Item</span><span>Cost</span><span>Shipping</span><span>Stock</span>';
    const sku = document.createElement('div'); sku.className = 'pit-sku'; sku.textContent = 'X230-256GB-GRAY';
    it.prepend(sku); box.prepend(h);
  }
};
// Small looks (owner: "it doesnt have to be the whole container").
window.pItemS = (v) => {
  const d = document.querySelector('#prPopDlg'); d.classList.add('is-' + v);
  const box = d.querySelector('.pitem'); const it = box.querySelector('.pr-bxitem');
  const st = it.children[2].querySelector('.pr-bxstock');
  if (v === 'a') st.innerHTML = '<b>18</b><span class="pit-wfs">+ 21 WFS</span>';
  if (v === 'b') st.innerHTML = '<b>18</b><span class="pit-wfs">· 21 WFS</span>';
  if (v === 'c') { st.innerHTML = '<b>18</b><span class="pit-wfs">+ 21 WFS</span>';
    const h = document.createElement('div'); h.className = 'pit-h'; h.innerHTML = '<span>Cost</span><span>Shipping</span><span>Stock</span>'; box.prepend(h); }
};

// Owner picked B (three pills) 2026-12-15: "B looks good honestyl".
if (document.querySelector('#prPopDlg .pitem')) window.pItemS('b');
// Boxed models of the item row (owner 2026-12-15: "put it in a container", "make me 3 models").
window.pItemM = (v) => {
  const d = document.querySelector('#prPopDlg'); d.classList.add('im-' + v);
  const box = d.querySelector('.pitem');
  if (v === 2) { const h = document.createElement('div'); h.className = 'pim-h'; h.textContent = 'Item'; box.prepend(h); }
};
