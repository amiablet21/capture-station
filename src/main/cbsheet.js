'use strict';
// The CB Creation tab (owner 2026-12-22: "a do it yourself CB creation ...
// the Columns will be: SKU, BEFORE, DURING, % CHANGE", "The account manager
// only looks at item ids"): one sheet of Walmart SKUs with the price before
// and during a commission break, sent to the account managers as their own
// 13-column file. No Electron here; main.js gathers the item numbers.

const pricing = require('./pricing.js');

const MIN_CUT = 4; // During has to be at least this % under Before (owner)
const PARTNER_ID = '10001467995'; // our seller account in the account managers' file
const SHEET_NAME = 'Item & Partner Level Comm Break';
// what the account managers cut the usual commissions to: every row of the
// owner's list of 2026-12-22 is 6 → 2 (tablets) or 8 → 4 (phones)
// (its two SKUs that are neither, HKOS9BLKAM, are 8 → 4 too)
const CUT_TO = { tablet: 2, phone: 4, other: 4 };

// the commission while the break runs, unless a line has its own (cut, typed
// on that line of that draft; owner 2026-12-22: "double clikc on the SKU and
// change the cost and commission")
const rate = (sku) => CUT_TO[pricing.kindOf(sku)];
const cutOf = (r) => (r.cut == null ? rate(r.sku) : r.cut);

const up = (s) => String(s == null ? '' : s).trim().toUpperCase();
const price = (v) => { const n = Math.round(Number(String(v == null ? '' : v).replace(/[$,\s]/g, '')) * 100) / 100; return n > 0 ? n : null; };
const percent = (v) => { const t = String(v == null ? '' : v).replace(/[%\s]/g, ''), n = Math.round(Number(t) * 100) / 100; return t !== '' && n >= 0 && n <= 50 ? n : null; };
const digits = (v) => { const t = String(v == null ? '' : v).trim(); return /^\d{4,15}$/.test(t) ? t : ''; };

// Walmart Listing Browser's rule: the smallest .99 price that makes During
// at least 4.1% off. renderer.js has the same sum (cbSuggest); change both.
function suggest(during) {
  if (!(during > 0)) return null;
  const x = during / (1 - 0.041);
  let c = Math.floor(x) + 0.99;
  if (c < x - 1e-9) c += 1;
  return Math.round(c * 100) / 100;
}
const change = (before, during) => (before > 0 && during > 0 ? (before - during) / before * 100 : null);

// a row as it is shared: only the fields given, so two computers typing in
// one row at once both land. null clears a price, or puts the commission back
// to the usual one.
function clean(r) {
  const sku = String((r && r.sku) || '').trim().slice(0, 100);
  if (!sku) return null;
  const out = { sku };
  if ('itemId' in r) out.itemId = digits(r.itemId);
  for (const k of ['before', 'during']) if (k in r) out[k] = price(r[k]);
  if ('cut' in r) { const c = percent(r.cut); out.cut = c === rate(sku) ? null : c; }
  return out;
}

const ready = (r) => !!(r.itemId && r.before && r.during && change(r.before, r.during) >= MIN_CUT);

// the account managers' columns (pricing.CB_TEMPLATE) for the rows that are
// ready; dates and the two unit counts are left for them
function fileRows(rows, settings) {
  const seen = new Set();
  const out = [];
  for (const r of rows || []) {
    if (!ready(r)) continue;
    const cond = { 1: 1, 9: 9 }[pricing.wmCond('', r.sku)] || '';
    const same = `${r.itemId}|${cond}|${r.before}|${r.during}|${cutOf(r)}`;
    if (seen.has(same)) continue; // two SKUs on one item at the same prices are one line
    seen.add(same);
    const kind = pricing.kindOf(r.sku);
    const regular = settings[kind === 'tablet' ? 'wmTablet' : kind === 'phone' ? 'wmPhone' : 'wmOther'];
    out.push(['US', r.itemId, r.itemId, cond, PARTNER_ID, regular, '', r.before, '', '', cutOf(r), '', r.during]);
  }
  return out;
}
function workbook(rows, settings) {
  const kinds = ['text', 'int', 'int', 'int', 'int', 'dec', 'int', 'money', 'text', 'text', 'dec', 'int', 'money'];
  const widths = [12, 16, 16, 12, 16, 12, 16, 16, 20, 20, 14, 16, 14];
  return require('./xlsxwrite.js').buildWorkbook({
    sheetName: SHEET_NAME,
    columns: pricing.CB_TEMPLATE.map((h, i) => ({ header: h, width: widths[i], kind: kinds[i] })),
    rows: fileRows(rows, settings),
  });
}

module.exports = { MIN_CUT, suggest, change, clean, ready, rate, fileRows, workbook, up };
