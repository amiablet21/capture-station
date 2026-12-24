'use strict';
// Returns › Invoices (owner 2026-12-23): the Invoice Studio app inside DWS
// Stock. A PO# fills the invoice from Walmart's own order, else from
// Linnworks. Invoices stay on this computer (invoices.json in the data
// folder); nothing here goes to the shared folder.

const fs = require('node:fs');
const path = require('node:path');
const { readOrder } = require('./wmmissed');

const VENDOR = ['vendorName', 'vendorAddress', 'vendorCity', 'vendorPhone', 'vendorEmail'];
const FIELDS = ['number', 'related', 'po', 'order', 'date', 'customer', 'address', 'city', 'tracking', 'terms', 'notes', ...VENDOR];
const text = (v, n = 300) => String(v == null ? '' : v).trim().slice(0, n);
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const cents = (v) => Math.round(num(v) * 100) / 100;

// what may be saved: known fields only, numbers as numbers
function clean(inv) {
  const o = { id: text(inv && inv.id, 60), type: inv && inv.type === 'credit' ? 'credit' : 'invoice' };
  for (const f of FIELDS) o[f] = text(inv && inv[f], f === 'notes' || f === 'terms' ? 1000 : 300);
  o.items = (Array.isArray(inv && inv.items) ? inv.items : []).slice(0, 100)
    .map(i => ({ desc: text(i && i.desc, 1000), qty: Math.max(0, num(i && i.qty)), price: cents(i && i.price) }));
  return o;
}

/* ---------- an order -> the invoice's fields ---------- */

// 12/16/2026, on this computer's calendar
const usDate = (d) => (Number.isNaN(d.getTime()) ? '' : `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`);
const cityLine = (city, state, zip) => [text(city), [text(state), text(zip)].filter(Boolean).join(' ')].filter(Boolean).join(', ');

// the same item on several order lines is one invoice line
function mergeItems(items) {
  const out = [];
  for (const i of items) {
    const same = out.find(x => x.desc === i.desc && x.price === i.price);
    if (same) same.qty += i.qty; else out.push({ ...i });
  }
  return out;
}

// The sale price only, never tax or shipping (as Invoice Studio does). An
// order in another currency (Walmart Mexico) gets no price: `currency` says why.
function fromWalmart(raw) {
  const f = readOrder(raw); // leaves cancelled units out
  const a = (raw.shippingInfo && raw.shippingInfo.postalAddress) || {};
  const list = [].concat((raw.orderLines && raw.orderLines.orderLine) || []);
  const byNo = new Map(list.map(l => [text(l.lineNumber), l]));
  let currency = '';
  for (const l of list) for (const c of [].concat((l.charges && l.charges.charge) || [])) {
    const cur = text(c.chargeAmount && c.chargeAmount.currency).toUpperCase();
    if (cur && cur !== 'USD') currency = cur;
  }
  const items = f.lines.map(l => {
    const cond = text(((byNo.get(l.line) || {}).item || {}).condition);
    return { desc: [l.name, [l.sku, cond && `Condition: ${cond}`].filter(Boolean).join(' | ')].filter(Boolean).join('\n'), qty: l.live, price: currency ? 0 : cents(l.price / l.qty) };
  });
  return {
    po: f.po, order: f.co, date: f.placedAt ? usDate(new Date(f.placedAt)) : '',
    customer: text(a.name), address: [text(a.address1), text(a.address2)].filter(Boolean).join(', '), city: cityLine(a.city, a.state, a.postalCode),
    tracking: [f.carrier, f.tracking].filter(Boolean).join(' '),
    items: mergeItems(items), from: 'Walmart', currency, cancelled: list.length > 0 && !items.length,
  };
}

// findOrderForLabel's answer (linnworks.js labelOrder)
function fromLinnworks(o) {
  const p = o.party || {};
  const cur = text(o.currency).toUpperCase();
  const currency = cur && cur !== 'USD' ? cur : '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(o.orderedOn || '');
  return {
    po: text(o.reference), order: text(o.external) === text(o.reference) ? '' : text(o.external), date: m ? `${m[2]}/${m[3]}/${m[1]}` : '',
    customer: text(p.name || p.company), address: [text(p.line1), text(p.line2)].filter(Boolean).join(', '), city: cityLine(p.city, p.state, p.zip),
    tracking: text(o.tracking),
    items: mergeItems((o.items || []).map(i => ({ desc: [text(i.title), text(i.sku)].filter(Boolean).join('\n'), qty: num(i.quantity) || 1, price: currency ? 0 : cents(num(i.lineTotal) / (num(i.quantity) || 1)) }))),
    from: 'Linnworks', currency, cancelled: false,
  };
}

// Walmart, then Linnworks. `walmart` and `linnworks` each take the PO# and
// answer an order or null; walmart is null where its keys aren't set.
// notFound is said only when everything asked really answered.
async function lookup(po, { walmart, linnworks }) {
  const ref = text(po, 60);
  if (!ref) return { ok: false, error: 'Type a PO#.' };
  const down = [];
  if (walmart && /^\d{9,20}$/.test(ref)) {
    try {
      const raw = await walmart(ref);
      if (raw) return { ok: true, invoice: fromWalmart(raw) };
    } catch (e) {
      // 400 / 404 is Walmart saying it has no such order
      if (e.status !== 404 && e.status !== 400) down.push(['Walmart', e.message]);
    }
  }
  try {
    const o = await linnworks(ref);
    // Linnworks' search also matches other fields: an order with another
    // number must never fill the wrong customer in
    if (o && [o.reference, o.external].map(v => text(v)).includes(ref)) return { ok: true, invoice: fromLinnworks(o) };
  } catch (e) { down.push(['Linnworks', e.message]); }
  if (down.length) return { ok: false, down: true, error: `${down.map(d => d[0]).join(' and ')} didn't answer, so try again. (${down[0][1]})` };
  return { ok: false, notFound: true, error: 'No order found for this PO#.' };
}

/* ---------- invoices.json ---------- */

function create(dir) {
  const file = path.join(dir, 'invoices.json');
  // a file that can't be read is an error, never an empty list to save over
  const read = () => {
    if (!fs.existsSync(file)) return { invoices: [], vendor: null };
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { invoices: Array.isArray(d.invoices) ? d.invoices : [], vendor: d.vendor || null };
  };
  const write = (d) => { fs.writeFileSync(`${file}.tmp`, JSON.stringify(d, null, 1)); fs.renameSync(`${file}.tmp`, file); };
  const sorted = (d) => ({ invoices: d.invoices.slice().sort((a, b) => b.savedAt - a.savedAt), vendor: d.vendor });
  return {
    file,
    list: () => sorted(read()),
    // your company details as last saved start every new invoice
    save(inv, setVendor) {
      const d = read();
      const row = clean(inv);
      if (!row.id) throw new Error('This invoice has no id.');
      if (!row.number) throw new Error('Give it a number first.');
      if (d.invoices.some(x => x.id !== row.id && x.number.toLowerCase() === row.number.toLowerCase())) throw new Error(`${row.number} is already used by another invoice.`);
      row.savedAt = Date.now();
      const i = d.invoices.findIndex(x => x.id === row.id);
      if (i >= 0) d.invoices[i] = row; else d.invoices.push(row);
      if (setVendor || !d.vendor) d.vendor = Object.fromEntries(VENDOR.map(f => [f, row[f]]));
      write(d);
      return { ...sorted(d), invoice: row };
    },
    remove(id) { const d = read(); d.invoices = d.invoices.filter(x => x.id !== id); write(d); return sorted(d); },
  };
}

module.exports = { create, lookup, fromWalmart, fromLinnworks, clean, VENDOR };
