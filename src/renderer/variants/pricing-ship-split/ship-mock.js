window.shipLook = function (v) {
  const dlg = document.getElementById('prPopDlg');
  const lab = dlg.querySelector('.pr-pitem label:nth-of-type(2)') || [...dlg.querySelectorAll('.pr-pitem label')].find(l => /Shipping/.test(l.textContent));
  const S = { wm: 9.80, ebay: 12.40, temu: 11.00 };
  const src = { wm: 'avg of 10 labels', ebay: 'avg of 6 labels', temu: 'default' };
  const mk = (k) => `<span class="sm-mk">${PR_MK[k]()}</span>`;
  const inp = (val, on) => `<span class="sm-in${on ? ' on' : ''}"><i>$</i><input value="${val.toFixed(2)}"></span>`;
  // band headers: each marketplace's own shipping
  const heads = [...dlg.querySelectorAll('span')].filter(s => !s.children.length && /^shipping \$/.test(s.textContent.trim()));
  const kinds = ['ebay', 'temu'];
  heads.forEach((h, i) => { const k = kinds[i]; if (!k) return; h.textContent = `shipping $${S[k].toFixed(2)}`; if (v === 'C') { h.outerHTML = `<span class="sm-hship">shipping ${inp(S[k])}</span>`; } });
  if (v === 'A' || v === 'A0') {
    lab.innerHTML = `<span>Shipping</span><span class="sm-wrap"><button class="sm-btn"><span class="sm-rng">$9.80 – 12.40</span><span class="car">▾</span></button>${v === 'A' ? `<div class="sm-pop">
      ${['wm', 'ebay', 'temu'].map((k, i) => `<div class="sm-row">${mk(k)}<span style="display:flex;align-items:center;gap:10px">${inp(S[k], i === 1)}</span></div>`).join('')}
      <div class="sm-foot"><a>Same for all</a></div></div>` : ''}</span>`;
  }
  if (v === 'B' || v === 'B0') {
    lab.innerHTML = `<span>Shipping</span><span class="sm-wrap"><button class="sm-btn">${mk('ebay')}<span class="car">▾</span></button>${v === 'B' ? `<div class="sm-pop" style="min-width:210px">
      ${['wm', 'ebay', 'temu'].map(k => `<div class="sm-mi${k === 'ebay' ? ' hov' : ''}"><span class="ck">${k === 'ebay' ? '✓' : ''}</span>${mk(k)}<span class="v">$${S[k].toFixed(2)}</span></div>`).join('')}
      <div class="sm-sep"></div><div class="sm-mi"><span class="ck"></span><span>All marketplaces</span><span class="v"></span></div></div>` : ''}</span>${inp(S.ebay)}`;
  }
  if (v === 'C') {
    lab.remove();
    // Walmart band: shipping beside the strategy name
    const wmHead = dlg.querySelector('.pr-bx.is-wm .pr-mk-wm');
    if (wmHead) wmHead.parentElement.insertAdjacentHTML('beforeend', `<span class="sm-hship">shipping ${inp(S.wm)}</span>`);
  }
  const pop = dlg.querySelector('.sm-pop'); if (pop) { for (let e = pop.parentElement; e && e !== document.body; e = e.parentElement) e.style.overflow = 'visible'; }
};
