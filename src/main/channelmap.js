// The channel map: every marketplace listing's SKU (upper-cased) and the
// Linnworks SKU it is linked to. Recovery's Profit screen and the Walmart
// tab's break-even find a listing's cost through it.
//
// It comes from the channel catalogs (the same rows the Mappings dialog
// shows) plus the link records of the hourly link scan, which still know a
// listing the catalog scan missed. main.js builds it and keeps it in
// channel-map.json; this file holds the two pure steps so they can be tested.
const fs = require('fs');

const isWalmart = (source) => /walmart/i.test(String(source || ''));

// inventory: [{ stockItemId, sku }]
// catalogs:  [{ source, rows: [{ sku, linked, linkedItemId }] }]
// linkRecs:  { stockItemId: [{ sku, source }] }
// A listing SKU can exist on two marketplaces and be linked to different
// items. Both readers ask about Walmart listings, so Walmart's links are read
// first and the first link found for a listing SKU stands.
function build(inventory, catalogs, linkRecs) {
  const skuById = new Map((inventory || []).map(i => [String(i.stockItemId), String(i.sku || '')]));
  const map = {};
  const put = (listingSku, stockItemId) => {
    const k = String(listingSku || '').trim().toUpperCase();
    const sku = skuById.get(String(stockItemId));
    if (k && sku && !(k in map)) map[k] = sku;
  };
  for (const walmart of [true, false]) {
    for (const c of catalogs || []) {
      if (isWalmart(c && c.source) !== walmart) continue;
      for (const li of (c && c.rows) || []) if (li && li.linked && li.linkedItemId) put(li.sku, li.linkedItemId);
    }
    for (const [id, recs] of Object.entries(linkRecs || {})) {
      for (const r of recs || []) if (r && isWalmart(r.source) === walmart) put(r.sku, id);
    }
  }
  return map;
}

// { map: Map(LISTING SKU -> Linnworks SKU), at: when it was built (0 = never) }.
// oldFile is the snapshot the retired Pricing page left behind: it holds the
// same links, so a computer that had it is not left without a map between
// the update and the first build.
function read(file, oldFile) {
  const map = new Map();
  try {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [k, v] of Object.entries((j && j.map) || {})) if (k && v) map.set(String(k).toUpperCase(), String(v));
    return { map, at: Date.parse(j && j.at) || 0 };
  } catch { /* not built on this computer yet */ }
  try {
    const snap = JSON.parse(fs.readFileSync(oldFile, 'utf8'));
    for (const p of (snap && snap.products) || []) {
      for (const lines of Object.values(p.channels || {})) {
        for (const l of lines || []) if (l && l.csku && p.sku) map.set(String(l.csku).toUpperCase(), String(p.sku));
      }
    }
  } catch { /* nothing yet: a listing that is itself a Linnworks SKU still matches */ }
  return { map, at: 0 };
}

module.exports = { build, read };
