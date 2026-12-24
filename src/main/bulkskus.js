'use strict';

// Stock › Actions › Create SKUs (owner 2026-12-18: "my employee wants to make
// listings in bulk (linnworks SKUs in bulk via spreadsheet or just writing it
// down"). Pure helpers, shared by the main process and its checks: a sheet's
// rows into SKU lines, and the per-line rules the single New SKU sheet uses.

const SKU_RE = /^[A-Z0-9][A-Z0-9\-_./]*$/;

// "Barcode (optional)" reads as Barcode: the template marks the optional columns
const norm = (h) => String(h == null ? '' : h).toLowerCase().replace(/\(optional\)/g, '').replace(/[^a-z]/g, '');
const HEADS = {
  sku: ['sku', 'linnworkssku', 'itemnumber', 'inventorysku', 'newsku'],
  title: ['title', 'itemtitle', 'name', 'productname', 'description'], // a sheet with no title column: its description is the title
  barcode: ['barcode', 'upc', 'ean', 'gtin', 'barcodenumber'],
  retail: ['retail', 'retailprice', 'price'],
  cost: ['cost', 'purchaseprice', 'unitcost'],
  desc: ['description', 'itemdescription', 'desc'],
};
const money = (v) => {
  const n = Number(String(v == null ? '' : v).replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};
const cell = (v) => String(v == null ? '' : v).trim();

const DESC_MAX = 2000; // as the Edit item pop-up's box
const descText = (v) => cell(String(v == null ? '' : v).replace(/\r\n?/g, '\n'));

// rows = arrays of cells. A header row (SKU, Title, Barcode, Retail, Cost, Description in
// any order and spelling above) is looked for in the first ten rows; with
// none, column A is the SKU and column B the title.
function rowsFromSheet(rows) {
  rows = (Array.isArray(rows) ? rows : []).filter(r => Array.isArray(r));
  let col = { sku: 0, title: 1, barcode: -1, retail: -1, cost: -1, desc: -1 }, start = 0;
  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const h = rows[i].map(norm);
    const s = HEADS.sku.map(n => h.indexOf(n)).find(x => x >= 0);
    if (s == null) continue;
    const at = (k) => { const x = HEADS[k].map(n => h.indexOf(n)).find(y => y >= 0); return x == null ? -1 : x; };
    col = { sku: s, title: at('title'), barcode: at('barcode'), retail: at('retail'), cost: at('cost'), desc: at('desc') };
    if (col.desc === col.title) col.desc = -1;
    start = i + 1;
    break;
  }
  const get = (r, c) => (c >= 0 ? cell(r[c]) : '');
  const out = [];
  for (const r of rows.slice(start)) {
    const sku = get(r, col.sku).toUpperCase();
    if (!sku) continue;
    out.push({ sku, title: get(r, col.title).slice(0, 300), barcode: get(r, col.barcode).slice(0, 60), retail: money(get(r, col.retail)), cost: money(get(r, col.cost)), desc: col.desc >= 0 ? descText(r[col.desc]) : '' });
  }
  return out;
}

// '' when the line can be created; existing = Linnworks SKUs (any case)
function lineProblem(line, existing, seen) {
  const sku = cell(line && line.sku).toUpperCase();
  if (!sku) return 'SKU is required.';
  if (sku.length > 80) return 'SKU is too long.';
  if (!SKU_RE.test(sku)) return 'Only letters, numbers and - _ . /';
  if (!cell(line.title)) return 'Title is required.';
  if (existing && existing.has(sku)) return 'Already in Linnworks.';
  if (seen && seen.has(sku)) return 'Twice in this list.';
  if (descText(line.desc).length > DESC_MAX) return 'Description is over 2,000 characters.';
  return '';
}

module.exports = { rowsFromSheet, lineProblem, descText, SKU_RE };
