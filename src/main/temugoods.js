'use strict';
// Temu Goods IDs (owner 2026-12-20). Linnworks keeps each Temu listing's
// SKU ID (the variation), but a temu.com product page needs the Goods ID
// (goods.html?goods_id=<SKU ID> shows "This item is sold out"), and nothing
// we can call hands one out. Seller Center › Manage products › Export does:
// its "Goods ID", "SKU ID" and "SKU" columns. Imported rows are kept in
// temu-goods.json in the data folder and, one line per listing, in
// temugoods-<STATION>.jsonl in returns-sync, so every computer knows them.
const fs = require('fs');
const path = require('path');

const PREFIX = 'temugoods';
const FILE = 'temu-goods.json';
const digits = (v) => {
  const s = String(v == null ? '' : v).trim().replace(/\.0+$/, '');
  return /^\d{6,20}$/.test(s) ? s : '';
};

// [{ skuId, goodsId, sku }] from one sheet's rows (arrays of cells): the
// heading row is found in the first ten rows by its "Goods ID" and "SKU ID"
function rowsFromSheet(rows) {
  const norm = (c) => String(c == null ? '' : c).trim().toLowerCase().replace(/\s+/g, ' ');
  for (let h = 0; h < Math.min(10, rows.length); h++) {
    const head = (rows[h] || []).map(norm);
    const g = head.indexOf('goods id');
    const s = head.indexOf('sku id');
    if (g < 0 || s < 0) continue;
    const k = head.indexOf('sku');
    const out = [];
    for (const r of rows.slice(h + 1)) {
      const goodsId = digits(r && r[g]);
      const skuId = digits(r && r[s]);
      if (!goodsId || !skuId) continue;
      out.push({ skuId, goodsId, sku: k >= 0 ? String(r[k] == null ? '' : r[k]).trim() : '' });
    }
    return out;
  }
  return [];
}

function create(dataDir, retsync) {
  const file = () => path.join(dataDir, FILE);
  let local = null;
  const loadLocal = () => {
    if (local) return local;
    try { local = JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { local = {}; }
    if (!local || typeof local !== 'object') local = {};
    return local;
  };
  let shared = { at: 0, rows: [] };
  const sharedRows = () => {
    if (Date.now() - shared.at < 60 * 1000) return shared.rows;
    let rows = [];
    try { rows = retsync && retsync.readAux ? retsync.readAux(PREFIX) : []; } catch { rows = []; }
    shared = { at: Date.now(), rows: rows.sort((a, b) => (a.ts || 0) - (b.ts || 0)) };
    return shared.rows;
  };
  // skuId -> { goodsId, sku, ts }, newest wins
  const map = () => {
    const out = {};
    for (const r of sharedRows()) if (digits(r.skuId) && digits(r.goodsId)) out[r.skuId] = { goodsId: r.goodsId, sku: r.sku || '', ts: r.ts || 0 };
    for (const [k, v] of Object.entries(loadLocal())) if (!out[k] || (v.ts || 0) >= out[k].ts) out[k] = v;
    return out;
  };
  // the Goods ID for a listing: by the SKU ID Linnworks holds, else by the
  // listing's SKU as Temu shows it
  function goodsFor(ref, sku) {
    const m = map();
    const id = digits(ref);
    if (id && m[id]) return m[id].goodsId;
    const want = String(sku || '').trim().toUpperCase();
    if (!want) return '';
    for (const v of Object.values(m)) if (v.sku && v.sku.toUpperCase() === want) return v.goodsId;
    return '';
  }
  // keep an import; returns how many listings were new or changed
  function save(lines) {
    const cur = loadLocal();
    const ts = Date.now();
    let changed = 0;
    for (const l of lines) {
      const old = cur[l.skuId];
      if (old && old.goodsId === l.goodsId && old.sku === l.sku) continue;
      cur[l.skuId] = { goodsId: l.goodsId, sku: l.sku, ts };
      changed += 1;
      try { if (retsync && retsync.appendAux) retsync.appendAux(PREFIX, { ts, skuId: l.skuId, goodsId: l.goodsId, sku: l.sku }); } catch { /* offline: the local copy stands */ }
    }
    try { fs.writeFileSync(file(), JSON.stringify(cur)); } catch { /* read-only data folder */ }
    shared.at = 0;
    return changed;
  }
  return { goodsFor, save, count: () => Object.keys(map()).length };
}

module.exports = { PREFIX, rowsFromSheet, create };
