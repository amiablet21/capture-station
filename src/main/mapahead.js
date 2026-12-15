'use strict';
// Listings Linnworks has not downloaded yet, for the Mappings window
// (owner 2026-12-15: "I create a new listing on eBay, press refresh on the
// mapping, and I don't see it. Is there no way to do it faster? Same with
// Walmart").
//
// The window's list is Linnworks' own copy of each marketplace's listings,
// which Linnworks refreshes on its schedule: hours, sometimes overnight, and
// its public API has no call that asks for a download now. A link does not
// need that copy, though: Linnworks keeps a link by source + subSource +
// listing SKU (Orders/UpdateLinkItem), the same record its own Product
// Details screen writes. So a listing can be linked the minute it exists:
//
//   Walmart   the app reads Walmart's own item list beside Linnworks' and
//             shows an ACTIVE listing Linnworks lacks as a row tagged "new".
//             Archived and retired items are left out: Linnworks never
//             carries those (599 active = 599 in Linnworks, 441 others, on
//             the owner's account that day).
//   eBay,     nothing here can read the marketplace, so the listing's SKU is
//   Temu      typed in the window and linked as typed. That link is written
//             to the stock history as MAPPED with `ahead` in its data, and
//             read back here as a row until Linnworks' copy has the SKU.
//
// Until Linnworks downloads the listing it cannot send it stock counts; an
// order for it links from the first minute.
//
// Pure: no Linnworks, no Walmart, no files. main.js feeds it.

const AHEAD_DAYS = 14; // a typed link still absent from Linnworks after this is dropped from the list
const LATE_MS = 48 * 3600 * 1000; // past this a typed link is shown as "check the SKU"

const up = (s) => String(s || '').trim().toUpperCase();

// The app's own latest word on each listing of one channel, from the stock
// history's MAPPED / UNMAPPED lines (oldest first, any station):
// Map<LISTING SKU, { linked, sku, at, ahead }>
function logLinks(rows, source, subSource) {
  const out = new Map();
  for (const r of rows || []) {
    let d = r && r.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
    if (!d || !d.channelSku) continue;
    if (up(d.source) !== up(source) || up(d.subSource) !== up(subSource)) continue;
    const at = Date.parse(r.created_at || r.createdAt || '') || 0;
    out.set(up(d.channelSku), {
      linked: r.reason === 'mapped', sku: String(r.sku || ''), at, ahead: !!d.ahead, channelSku: String(d.channelSku),
    });
  }
  return out;
}

// stockItemId holding a link record for this listing, from the link scan's
// records ({ stockItemId: [{ sku, source, subSource }] }), or ''
function recordOwner(chrecs, source, subSource, channelSku) {
  const want = up(channelSku);
  for (const [id, recs] of Object.entries(chrecs || {})) {
    if ((recs || []).some(r => up(r.sku) === want && up(r.source) === up(source) && up(r.subSource) === up(subSource))) return id;
  }
  return '';
}

// The rows to show ahead of Linnworks' list.
//   feed      Linnworks' downloaded listings of this channel ([{ sku }])
//   own       the marketplace's own list, or null when it could not be read
//             ([{ sku, title, price, published, lifecycle, itemId }]; Walmart)
//   links     logLinks() of this channel
//   chrecs    the link scan's records
//   now       ms
function rows({ feed, own, links, chrecs, source, subSource, now }) {
  const t = Number(now) || Date.now();
  const have = new Set((feed || []).map(i => up(i.sku)));
  const out = [];
  const taken = new Set();
  const state = (channelSku) => {
    const l = links && links.get(up(channelSku));
    if (l) return l.linked ? { linked: true, linkedSkuOverride: l.sku, linkedItemId: '', aheadAt: l.at } : { linked: false, linkedSkuOverride: '', linkedItemId: '' };
    const id = recordOwner(chrecs, source, subSource, channelSku);
    return id ? { linked: true, linkedSkuOverride: '', linkedItemId: id } : { linked: false, linkedSkuOverride: '', linkedItemId: '' };
  };
  for (const it of own || []) {
    const k = up(it && it.sku);
    if (!k || have.has(k) || taken.has(k)) continue;
    if (it.lifecycle && it.lifecycle !== 'ACTIVE') continue;
    taken.add(k);
    out.push({
      sku: String(it.sku), title: String(it.title || ''), qty: 0, price: Number(it.price) > 0 ? Number(it.price) : 0,
      wfs: false, rowId: '', ignoreSync: false, channelRefId: String(it.itemId || ''),
      ahead: 'own', status: String(it.published || ''), ...state(it.sku),
    });
  }
  // links typed for a listing nothing here can read
  for (const [k, l] of links || []) {
    if (!l.linked || !l.ahead || have.has(k) || taken.has(k)) continue;
    if (t - l.at > AHEAD_DAYS * 86400000) continue;
    taken.add(k);
    out.push({
      sku: l.channelSku, title: '', qty: 0, price: 0, wfs: false, rowId: '', ignoreSync: false, channelRefId: '',
      ahead: 'typed', late: t - l.at > LATE_MS, linked: true, linkedSkuOverride: l.sku, linkedItemId: '', aheadAt: l.at,
    });
  }
  return order(out);
}

// the ones still to link first, then by SKU (main sorts again once it has
// checked the unlinked ones against Linnworks' own records)
function order(list) {
  return list.sort((a, b) => (a.linked ? 1 : 0) - (b.linked ? 1 : 0) || a.sku.localeCompare(b.sku));
}

module.exports = { rows, order, logLinks, recordOwner, AHEAD_DAYS, LATE_MS };
