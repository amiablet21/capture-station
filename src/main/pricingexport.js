'use strict';
// Pricing › ⋯ › Export to Excel (owner 2026-12-22: "export this view so I can
// determine which items I have not yet listed on ebay and on temu", with "the
// Walmart channel SKUS (and their respective item ids"). One line per Walmart
// listing; an item with none keeps one line. "Not listed" and a listing
// Linnworks holds no price for are two different things.
const { buildWorkbook } = require('./xlsxwrite.js');

const COLUMNS = [
  { header: 'SKU', width: 34, kind: 'text' },
  { header: 'Walmart SKU', width: 34, kind: 'text' },
  { header: 'Item ID', width: 15, kind: 'text' },
  { header: 'Cost', width: 11, kind: 'money' },
  { header: 'Walmart price', width: 16, kind: 'money' },
  { header: 'eBay', width: 16, kind: 'flag' },
  { header: 'eBay price', width: 13, kind: 'money' },
  { header: 'Temu', width: 16, kind: 'flag' },
  { header: 'Temu price', width: 13, kind: 'money' },
];

const money = (v) => (Number(v) > 0 ? Number(v) : '');
// { price, wait } or null; wait = the price is still being read
function state(li) {
  if (!li) return 'Not listed';
  return Number(li.price) > 0 || li.wait ? 'Listed' : 'Listed, no price';
}

// items: [{ sku, cost, wm: [{ sku, itemId, price }], ebay, temu }] in screen order
function rows(items) {
  return (items || []).flatMap((r) => {
    const wm = r.wm && r.wm.length ? r.wm : [{ sku: '', itemId: '', price: null }];
    return wm.map(l => [r.sku, l.sku, l.itemId || '', r.cost == null ? '' : Number(r.cost), money(l.price),
      state(r.ebay), money(r.ebay && r.ebay.price), state(r.temu), money(r.temu && r.temu.price)]);
  });
}

const workbook = (items) => buildWorkbook({ sheetName: 'Pricing', columns: COLUMNS, rows: rows(items) });

module.exports = { COLUMNS, rows, workbook };
