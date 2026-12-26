// The Pricing tab's sums (owner 2026-12-11, approved mockup
// src/renderer/variants/pricing-tab-options.html, B one grid): commission,
// profit, floor, the weekly sales of a SKU, the shipping estimate and the
// Walmart commission-break list. No Electron here, so it can be tested on
// its own; main.js gathers the data and calls these.

// Defaults, changed under Settings › Pricing (owner 2026-12-11: "the base of
// phones is typically 8% for Walmart, and 6% for tablets, and other is
// around 8% as well")
const DEFAULTS = {
  wmPhone: 8, wmTablet: 6, wmOther: 8, // Walmart commission %
  ebay: 13, ebayAd: 3, // eBay commission % and promoted-listing ad %
  temu: 0, // Temu pays the base price; no commission
  minMargin: 5, // the floor: the lowest profit, % of the price
  shipPhone: 8.5, shipTablet: 11, shipOther: 14, // shipping when a SKU has under 3 labels
};

const num = (v) => { const t = String(v == null ? '' : v).replace(/[$,%\s]/g, ''); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
const r2 = (v) => Math.round(v * 100) / 100;

function settings(cfgPricing) {
  const out = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) {
    const v = num(cfgPricing && cfgPricing[k]);
    if (v != null && v >= 0) out[k] = v;
  }
  return out;
}

// ⋯ › Margins (owner 2026-12-17): [{ k, skus?, wm, ebay, temu }]. k is an
// item set of the Pricing tab ('all', 'new', 'open', 'used', 'scrap',
// 'inc:…', 'list:…', 'saved:…'), 'pfx:<SKU start>' or 'skus' with its own
// SKUs; a blank marketplace (null) leaves it to the rules above
const MG_KINDS = ['wm', 'ebay', 'temu'];
function marginRules(list) {
  const out = [];
  for (const x of Array.isArray(list) ? list.slice(0, 200) : []) {
    let k = String((x && x.k) || '').trim().slice(0, 140);
    if (!k) continue;
    if (k.startsWith('pfx:')) { k = 'pfx:' + k.slice(4).trim().toUpperCase(); if (k === 'pfx:') continue; }
    const o = { k };
    if (k === 'skus') o.skus = [...new Set((Array.isArray(x.skus) ? x.skus : []).map(v => String(v || '').trim().replace(/\s+/g, ' ').toUpperCase()).filter(Boolean))].slice(0, 5000);
    for (const m of MG_KINDS) { const v = num(x[m]); o[m] = v != null && v >= 0 && v < 100 ? r2(v) : null; }
    out.push(o);
  }
  return out;
}

// phone, tablet or other, from the SKU (MODEL-STORAGE-COLOR; graded stock
// carries an OPEN-BOX- / USED- / SCRAP- prefix)
function kindOf(sku) {
  const s = String(sku || '').toUpperCase().replace(/^(OPEN-BOX-|USED-|SCRAP-)+/, '');
  if (/^(X\d|T\d|P\d|TAB|IPAD|SM-X|SM-T|SM-P|ACTIVE ?\d)/.test(s)) return 'tablet';
  // Tab A9+ and Tab S9 FE named without TAB (owner's list of 2026-12-22 has
  // them at the tablet commission); the phones S20 FE to S25 FE stay phones
  if (/^(A\d{1,2}\+|S([6-9]|1[01])\+?[ -]?FE)/.test(s)) return 'tablet';
  if (/^(S\d|A\d|M\d|Z|FOLD|FLIP|IPHONE|PIXEL|G\d|SM-S|SM-A|SM-F)/.test(s)) return 'phone';
  return 'other';
}
const cap = (k) => k[0].toUpperCase() + k.slice(1);
const wmDefault = (sku, st) => st[`wm${cap(kindOf(sku))}`];
const shipDefault = (sku, st) => st[`ship${cap(kindOf(sku))}`];

// a rate written as 4, "4%", 0.04 → 4
function pct(v) {
  const n = num(v);
  if (n == null) return null;
  return n > 0 && n < 1 ? r2(n * 100) : n;
}

// a date cell: 2026-11-05, 11/05/2026, or an Excel serial number
function dateOf(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const d = new Date(Math.round((Number(s) - 25569) * 86400000));
    return d.toISOString().slice(0, 10);
  }
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return '';
}

// Walmart's commission-break file from the account managers, or the app's
// template, which has the same columns (rows of cell strings, the header
// anywhere in the first 10 rows). Columns by name: Item ID, Item Condition
// Code (1 new, 9 open box), Regular Commission Rate, Avg. Price Before
// Incentive, Incentive Start Date, Incentive End Date, Incentive Commission
// Rate, Price During Incentive (the cap), and where a file has them Walmart
// SKU and Status. The template of v1.32.236-262 (Walmart SKU, Commission
// break %, Normal commission %, Before price, Break price, Starts, Ends) is
// read the same way, and so is the price list Walmart Listing Browser exports
// (owner 2026-12-22: "some times it look like this"): SKU, Item ID, Before
// Price, During Incentive, Regular Commission, During Incentive Commission,
// no dates and no condition. Returns { breaks: [...], skipped } or { error }.
const CB_RATE = ['incentivecommissionrate', 'duringincentivecommission', 'commissionbreak', 'cbcommission', 'cb'];
// the template's columns, in order (pricing:cbTemplate writes it): the
// account managers' own file (owner 2026-12-18: "This is the real template
// for the Commission Breaks ... I mean the same columns and rows")
const CB_TEMPLATE = ['Marketplace Country', 'Base ID', 'Item ID', 'Item Condition Code', 'Partner ID', 'Regular Commission Rate', 'Avg. Units Sold Before Incentive (Past 90 days)', 'Avg. Price Before Incentive (Past 90 days)', 'Incentive Start Date', 'Incentive End Date', 'Incentive Commission Rate', 'Expected Unit Sales During Incentive', 'Price During Incentive'];
function parseBreaks(rows) {
  const norm = (h) => String(h || '').toLowerCase().replace(/[^a-z]/g, '');
  let hi = -1, cols = null;
  for (let i = 0; i < Math.min(10, (rows || []).length); i++) {
    const h = (rows[i] || []).map(norm);
    if (CB_RATE.some(n => h.includes(n))) { hi = i; cols = h; break; }
  }
  if (hi < 0) return { error: 'No commission break column. Use Walmart\'s commission-break status file or the template.' };
  const at = (...names) => { for (const n of names) { const i = cols.indexOf(n); if (i >= 0) return i; } return -1; };
  const c = {
    sku: at('walmartsku', 'sku', 'sellersku'),
    item: at('itemid'), cond: at('itemconditioncode'), regular: at('regularcommissionrate', 'normalcommission', 'regularcommission'),
    start: at('incentivestartdate', 'starts', 'start', 'startdate'), end: at('incentiveenddate', 'ends', 'end', 'enddate'), rate: at(...CB_RATE),
    capPrice: at('priceduringincentive', 'duringincentive', 'breakprice', 'cbprice'), status: at('status'),
    before: at('beforeprice', 'avgpricebeforeincentivepastdays', 'avgpricebeforeincentive', 'pricebeforeincentive', 'regularprice', 'pricebefore'),
  };
  const breaks = [];
  let skipped = 0;
  for (const r of rows.slice(hi + 1)) {
    if (!r || !r.some(x => String(x || '').trim())) continue;
    const g = (i) => (i != null && i >= 0 ? String(r[i] == null ? '' : r[i]).trim() : '');
    const rate = pct(g(c.rate));
    const sku = g(c.sku).toUpperCase();
    const itemId = g(c.item);
    if (rate == null || (!sku && !itemId)) { skipped++; continue; }
    if (/reject|declin|cancel/i.test(g(c.status))) { skipped++; continue; }
    const start = dateOf(g(c.start)), end = dateOf(g(c.end));
    breaks.push({
      // no condition in the file: read it from the SKU, since an item's new
      // and open-box offers share its Item ID
      sku, itemId, cond: g(c.cond) || (sku ? wmCond('', sku) : ''), regular: pct(g(c.regular)), rate,
      start, end, cap: num(g(c.capPrice)) || null, ...(num(g(c.before)) ? { before: num(g(c.before)) } : {}),
      // no dates but Walmart calls it active (8 of the November file's rows,
      // owner 2026-12-16), or a template row with no dates: running until
      // the next file replaces it
      ...(!start && !end && (c.status < 0 || /active/i.test(g(c.status))) ? { open: true } : {}),
    });
  }
  return { breaks, skipped };
}

// a Walmart listing's condition as the break files write it: 9 open box,
// 1 new, 'g' other graded stock (matches neither), from its listing SKU and
// its Linnworks SKU (same reading as prSellCond in the renderer)
function wmCond(lwSku, sku) {
  const r = String(lwSku || '').toUpperCase();
  const t = `${r} ${String(sku || '').toUpperCase()}`;
  if (/^OPEN-?BOX-/.test(r) || /OPEN-?BOX/.test(t)) return '9';
  if (/^(USED|SCRAP)-/.test(r) || /\b(USED|REFURB|RESTORED|PRE-?OWNED)\b/.test(t)) return 'g';
  return '1';
}
// the break for one Walmart listing on a day: matched by Walmart SKU, else
// Item ID. Walmart's file names no SKU, and an item's new and open-box
// offers share its Item ID, so by Item ID the row's condition code must be
// the listing's (wmCond) where both are known. An undated row counts as
// ended (Walmart's own file leaves the dates off breaks that are over),
// unless it was read as active (open); a missing start or end alone leaves
// that side open.
function breakHits(b, listing) {
  const sku = String(listing.sku || '').toUpperCase();
  if (b.sku && b.sku === sku) return true;
  const id = String(listing.itemId || '');
  if (!id || !b.itemId || b.itemId !== id) return false;
  const bc = String(b.cond || '');
  if (!/^[19g]$/.test(bc)) return true;
  const cond = listing.cond || (listing.lwSku || listing.sku ? wmCond(listing.lwSku, listing.sku) : '');
  return !cond || cond === bc;
}
// is each break's listing in Pricing (owner 2026-12-25: "as long as all of
// them are accounted for ... there might be some unmapped or unrecgonized")?
// skus: the listing SKUs each row reaches; listings: [{ sku, lwSku }];
// wmCat: every Walmart listing SKU Linnworks holds, linked or not. link: 'ok'
// linked to a Linnworks SKU (lw), 'no' a Walmart listing none is linked to,
// 'none' no such listing known, '' can't tell (wmCat not read yet). A row's
// own SKU decides where it names one: several listings share an Item ID.
function breakLinks(rows, skus, listings, wmCat) {
  if (!wmCat || !wmCat.size) return rows.map(() => ({ link: '', lw: '' }));
  const up = (s) => String(s || '').trim().toUpperCase();
  const lwOf = new Map(listings.filter(l => l.lwSku).map(l => [up(l.sku), l.lwSku]));
  const known = new Set([...wmCat, ...listings.map(l => up(l.sku))]);
  return rows.map((_b, i) => {
    const ks = (skus[i] || []).map(up);
    const hit = ks.find(k => lwOf.has(k));
    return hit ? { link: 'ok', lw: lwOf.get(hit) } : { link: ks.some(k => known.has(k)) ? 'no' : 'none', lw: '' };
  });
}
function breakFor(breaks, listing, day) {
  const sku = String(listing.sku || '').toUpperCase();
  let byItem = null;
  for (const b of breaks || []) {
    if (!breakHits(b, listing)) continue;
    if (!b.open && !b.start && !b.end) continue;
    if ((b.start && day < b.start) || (b.end && day > b.end)) continue;
    // a row naming this very SKU wins over one that only shares its Item ID
    if (b.sku && b.sku === sku) return b;
    if (!byItem) byItem = b;
  }
  return byItem;
}

// a Walmart listing's commission at a price, and where it came from:
// typed on the line > the break list (only at or under its price cap) > the
// default for phones / tablets / other. Walmart deal files are not imported
// (owner 2026-12-17: "The only thing worth importing is the account manager
// approved commission break"): a deal's commission is typed by hand
function wmCommission({ listing, price, typed, breaks, st, day }) {
  if (typed != null) return { pct: typed, src: 'typed' };
  const b = breakFor(breaks, listing, day);
  if (b && (!b.cap || price == null || price <= b.cap + 0.005)) return { pct: b.rate, src: 'break', end: b.end, cap: b.cap, regular: b.regular };
  const out = { pct: wmDefault(listing.lwSku || listing.sku, st), src: 'default' };
  if (b) out.missed = { rate: b.rate, cap: b.cap, end: b.end };
  return out;
}

// what is left after commission, ads, shipping and cost
function profit(price, { commission = 0, ad = 0, ship = 0, cost = 0 }) {
  const p = Number(price) || 0;
  return r2(p - p * (commission + ad) / 100 - ship - cost);
}
// the lowest price that still keeps the minimum margin
function floor({ commission = 0, ad = 0, ship = 0, cost = 0, minMargin = 0 }) {
  const k = 1 - (commission + ad + minMargin) / 100;
  if (k <= 0) return null;
  return Math.ceil(((cost + ship) / k) * 100) / 100;
}

// units per week for the last `weeks` weeks, oldest first; the last bucket
// is this week so far (weeks start on the day `now` falls on, minus 7n)
function weekly(lines, now, weeks = 12) {
  const out = new Array(weeks).fill(0);
  const end = Number(now) || Date.now();
  for (const l of lines || []) {
    const t = Date.parse(l.processedOn || l.t || '') || Number(l.t) || 0;
    const q = Number(l.qty) || 0;
    if (!t || q <= 0 || t > end) continue;
    const w = Math.floor((end - t) / (7 * 86400000));
    if (w < weeks) out[weeks - 1 - w] += q;
  }
  return out;
}

// month by month for the pricing pop-ups (owner 2026-12-14 picked G2 of
// variants/pricing-graph-looks.html: "month of month sales and the price
// changes"). The last `months` calendar months, this one included, in local
// time: units sold, and the average price (revenue / units of the lines that
// carry a price; $0 Temu lines are left out). `from` (ms) is where the sales
// read begins, so a month cut by it is marked part. The current month also
// carries what the month before had sold by the same day (`prevSoFar`).
function monthly(lines, now, months = 4, from = 0) {
  const end = new Date(Number(now) || Date.now());
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, y: d.getFullYear(), m: d.getMonth(), sold: 0, rev: 0, pq: 0, part: d.getTime() < from });
  }
  const cur = out[out.length - 1];
  cur.prevSoFar = 0;
  const day = end.getDate();
  for (const l of lines || []) {
    const t = new Date(Date.parse(l.processedOn || '') || 0);
    const q = Number(l.qty) || 0;
    if (!t.getTime() || q <= 0 || t > end) continue;
    const b = out.find(x => x.y === t.getFullYear() && x.m === t.getMonth());
    if (!b) continue;
    b.sold += q;
    const rv = Number(l.revenue) || 0;
    if (rv > 0) { b.rev += rv; b.pq += q; }
    if (out.length > 1 && b === out[out.length - 2] && t.getDate() <= day) cur.prevSoFar += q;
  }
  return out.map(b => ({ key: b.key, sold: b.sold, avg: b.pq ? r2(b.rev / b.pq) : null, part: b.part, ...(b === cur ? { prevSoFar: b.prevSoFar, now: true } : {}) }));
}

function median(xs) {
  const a = (xs || []).map(Number).filter(n => Number.isFinite(n) && n > 0).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return r2(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2);
}

// a SKU's shipping estimate on one channel: typed > the average label cost
// of its last 7 orders on that channel (owner 2026-12-16: "the last 7 order
// average", was 10 since 2026-12-12) > the phone / tablet / other default.
// `labels` is newest first: [{ cost, channel, day }]; `last` is those 7, for
// the pop-up's clock.
const SHIP_LAST = 7;
function shipFor(sku, { typed, labels, channel, st }) {
  if (typed != null) return { ship: typed, src: 'typed' };
  const last = (labels || []).filter(l => (!channel || l.channel === channel) && Number(l.cost) > 0).slice(0, SHIP_LAST);
  if (last.length) return { ship: r2(last.reduce((a, l) => a + Number(l.cost), 0) / last.length), src: 'labels', n: last.length, last: last.map(l => ({ cost: r2(Number(l.cost)), day: l.day || '' })) };
  return { ship: shipDefault(sku, st), src: 'default' };
}


// Walmart listings Linnworks links to a SKU that Pricing Insights left out
// (owner 2026-12-14: X610-128GB-BLACK read "not listed" with 2 linked
// listings). wmCat: Linnworks' Walmart catalog rows; have: listing SKUs
// (upper-case) Insights returned; byId: stockItemId -> inventory item.
// -> Map(LISTING SKU -> { li, inv })
function wmMissing(wmCat, have, byId) {
  const out = new Map();
  for (const li of wmCat || []) {
    const k = String((li && li.sku) || '').trim().toUpperCase();
    if (!k || have.has(k) || out.has(k) || !li.linked || !li.linkedItemId) continue;
    const inv = byId.get(String(li.linkedItemId));
    if (inv) out.set(k, { li, inv });
  }
  return out;
}

// the price of the last sale with money on it ({ price, on }), for an eBay
// or Temu listing Linnworks holds no price for; null when none
function lastSold(lines) {
  const last = (lines || []).filter(l => (Number(l.revenue) || 0) > 0 && (Number(l.qty) || 0) > 0)
    .sort((a, b) => (Date.parse(b.processedOn) || 0) - (Date.parse(a.processedOn) || 0))[0];
  return last ? { price: Math.round(Number(last.revenue) / Number(last.qty) * 100) / 100, on: last.processedOn } : null;
}

module.exports = { marginRules, CB_TEMPLATE, wmCond, breakHits, breakLinks, SHIP_LAST, wmMissing, lastSold, DEFAULTS, settings, kindOf, pct, dateOf, parseBreaks, breakFor, wmCommission, profit, floor, weekly, monthly, median, shipFor };
