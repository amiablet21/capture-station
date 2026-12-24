'use strict';
// The invoice's paper (Invoice Studio's layout), drawn from one place for the
// Invoices page and for print (main.js reads this file too). With edit on,
// every value is typed in place: data-ivf names the field, data-ivi its line.
(() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => `$${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const total = (inv) => inv.items.reduce((s, i) => s + Math.round(i.qty * i.price * 100) / 100, 0);

  function html(inv, edit) {
    const credit = inv.type === 'credit';
    const f = (k, ph, i, v = i == null ? inv[k] : inv.items[i][k]) => (edit
      ? `<span class="ivs-e" contenteditable="plaintext-only" spellcheck="false" role="textbox" aria-label="${ph}" data-ph="${ph}" data-ivf="${k}"${i == null ? '' : ` data-ivi="${i}"`}>${esc(v)}</span>` : esc(v));
    const row = (k, ph) => (edit || inv[k] ? `<p>${f(k, ph)}</p>` : '');
    const meta = (label, k) => (edit || inv[k] ? `<div><span class="ivs-g">${label}</span>${edit ? f(k, label) : `<span>${esc(inv[k])}</span>`}</div>` : '');
    const tag = (label, k) => (edit || inv[k] ? `<p><span class="ivs-g">${label}: </span>${f(k, label).replace(`data-ph="${label}"`, 'data-ph="—"')}</p>` : '');
    const who = `<p class="ivs-who">${f('customer', 'Customer')}</p>${row('address', 'Address')}${row('city', 'City, state, ZIP')}`;
    return `<div class="ivs"><div class="ivs-hd"><div><h1>${f('vendorName', 'Your company')}</h1><div class="ivs-from">${row('vendorAddress', 'Your address')}${row('vendorCity', 'City, state, ZIP')}${row('vendorPhone', 'Phone')}${row('vendorEmail', 'Email')}</div></div>
<div><h2 class="${credit ? 'is-long' : ''}">${credit ? 'CREDIT MEMO' : 'INVOICE'}</h2><div class="ivs-meta">${meta(credit ? 'Credit Memo #' : 'Invoice #', 'number')}${meta('Date', 'date')}${credit ? meta('Original Invoice #', 'related') : ''}${meta('PO #', 'po')}</div></div></div>
<div class="ivs-two"><div><h3>Bill To</h3>${who}</div><div><h3>Ship To</h3>${who}${tag('Tracking #', 'tracking')}${tag('Order #', 'order')}</div></div>
<table><thead><tr><th class="ivs-n">#</th><th>Description</th><th class="ivs-r ivs-q">Qty</th><th class="ivs-r ivs-m">Rate</th><th class="ivs-r ivs-m">Amount</th></tr></thead><tbody>${inv.items.map((it, i) => `<tr><td class="ivs-g">${i + 1}</td><td class="ivs-d">${f('desc', 'Item', i)}</td><td class="ivs-r">${f('qty', 'Qty', i)}</td><td class="ivs-r">${f('price', 'Price', i, money(it.price))}</td><td class="ivs-r"><span data-ivamt="${i}">${money(it.qty * it.price)}</span>${edit && inv.items.length > 1 ? `<button type="button" class="ivs-x" data-ivdel="${i}" title="Remove this line" aria-label="Remove line ${i + 1}">×</button>` : ''}</td></tr>`).join('')}</tbody></table>
${edit ? '<button type="button" class="ivs-add" data-ivadd>+ Add line</button>' : ''}
<div class="ivs-tt"><div><span class="ivs-g">Subtotal</span><span data-ivsum>${money(total(inv))}</span></div><div><span>${credit ? 'Total Credit' : 'Total'}</span><span data-ivsum>${money(total(inv))}</span></div></div>
${edit || inv.terms || inv.notes ? `<div class="ivs-ft">${edit || inv.terms ? `<p><b>Terms: </b>${f('terms', 'Terms')}</p>` : ''}${edit || inv.notes ? `<p class="ivs-g">${f('notes', 'Notes')}</p>` : ''}</div>` : ''}</div>`;
  }
  const api = { html, money, total };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.invoiceSheet = api;
})();
