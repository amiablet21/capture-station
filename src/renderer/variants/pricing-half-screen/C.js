window.halfPop = function (v) {
  if (v !== 'C') return;
  const dlg = document.getElementById('prPopDlg');
  for (const el of dlg.querySelectorAll('.pr-wwho *')) {
    if (el.children.length) continue;
    const t = el.textContent.trim();
    if (t === 'Losing on price') el.textContent = 'Losing';
    if (/^Walmart funded/.test(t)) el.textContent = 'WF';
    if (t === '· to Dec 31') el.textContent = '';
    if (/^Fee 4% under/.test(t)) el.textContent = 'Fee 4%';
    if (t === 'Losing, under your margin') el.textContent = 'Losing';
  }
};
