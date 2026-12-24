'use strict';
// Ship › Manifest › Insurance (owner 2026-12-23, from the Package Manifest
// app): a PO file downloaded from Walmart Seller Center becomes the file
// InsureShield's SmartUpload takes, one line per tracking number. Nothing is
// kept: the customers' addresses live only on the open page.

const { buildWorkbook } = require('./xlsxwrite');

const text = (v) => String(v == null ? '' : v).trim();
const norm = (v) => text(v).toLowerCase().replace(/\s+/g, ' ');
const cents = (v) => Math.round(v * 100) / 100;
const pad = (n) => String(n).padStart(2, '0');

// SmartUpload wants MM/DD/YYYY; the export has 2026-12-23, or Excel's own
// day number
function usDate(v) {
  const s = text(v);
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${pad(iso[2])}/${pad(iso[3])}/${iso[1]}`;
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Math.round((Number(s) - 25569) * 86400000)); return `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${d.getUTCFullYear()}`; }
  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return us ? `${pad(us[1])}/${pad(us[2])}/${us[3]}` : s;
}

// The PO file's rows -> one insured shipment per tracking number. Two
// products in one box are one loss, so Item Cost × Qty adds up over its
// lines. Cancelled lines and lines without a tracking number are counted.
function read(sheets) {
  const rows = sheets.find(r => { const h = (r[0] || []).map(norm); return h.includes('tracking number') && h.includes('item cost'); });
  if (!rows) throw new Error('That is not a PO file: it has no Tracking Number and Item Cost columns.');
  const at = new Map();
  rows[0].forEach((h, i) => { if (norm(h) && !at.has(norm(h))) at.set(norm(h), i); });
  const out = { lines: 0, hasQty: at.has('qty'), unshipped: 0, canceled: 0, shipments: [] };
  const by = new Map();
  for (const r of rows.slice(1)) {
    if (!r.some(c => text(c))) continue;
    out.lines++;
    const g = (h) => text(r[at.get(norm(h))]);
    if (/^cancell?ed$/.test(norm(g('Status')))) { out.canceled++; continue; }
    const t = g('Tracking Number');
    if (!t) { out.unshipped++; continue; }
    const qty = parseInt(g('Qty').replace(/\D/g, ''), 10) || 1;
    const cost = parseFloat(g('Item Cost').replace(/[^0-9.-]/g, '')) || 0;
    const k = t.toUpperCase();
    // the box's first line gives what all its lines share
    if (!by.has(k)) by.set(k, { t, carrier: g('Carrier'), date: usDate(g('Ship By')), name: g('Customer Name'), line1: g('Ship to Address 1'), city: g('City'), state: g('State'), zip: g('Zip'), country: g('Ship to Country'), lines: 0, units: 0, value: 0, pos: [], orders: [] });
    const s = by.get(k);
    s.lines++; s.units += qty; s.value = cents(s.value + cost * qty);
    if (g('PO#') && !s.pos.includes(g('PO#'))) s.pos.push(g('PO#'));
    if (g('Order#') && !s.orders.includes(g('Order#'))) s.orders.push(g('Order#'));
  }
  out.shipments = [...by.values()];
  return out;
}

// SmartUpload's own headers, in its order
const HEADERS = ['TRACKINGNUMBER', 'TRANSPORTATIONCARRIER', 'SHIPDATE', 'SERVICELEVEL', 'INSUREDVALUE', 'CONSIGNEE', 'SHIPTOADDRESSLINE1', 'SHIPTOCITY', 'SHIPTOSTATE', 'SHIPTOZIP', 'SHIPTOCOUNTRY',
  'SHIPFROMADDRESSLINE1', 'SHIPFROMCITY', 'SHIPFROMSTATE', 'SHIPFROMZIP', 'SHIPFROMCOUNTRY', 'REF1', 'REF2'];
const SERVICES = ['SMP', 'AIR', 'FTL'];

function fileRow(s, service, from) {
  return [s.t, s.carrier, s.date, SERVICES.includes(service) ? service : 'SMP', Number(s.value) || 0, s.name, s.line1, s.city, s.state, s.zip, s.country,
    text(from.address), text(from.city), text(from.state), text(from.zip), text(from.country), (s.pos || []).join(' / '), (s.orders || []).join(' / ')];
}
const workbook = (list, service, from) => buildWorkbook({ sheetName: 'Sheet1', columns: HEADERS.map(h => ({ header: h, width: 20, kind: h === 'INSUREDVALUE' ? 'dec' : 'text' })), rows: list.map(s => fileRow(s, service, from)) });

module.exports = { read, fileRow, workbook, HEADERS };
