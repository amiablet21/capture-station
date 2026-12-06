'use strict';
// Walmart orders Linnworks never imported (owner 2026-12-04).
//
// A label bought on Walmart Seller Center marks the order shipped on Walmart
// at once. Linnworks takes a Walmart order in 30 to 45 minutes after it was
// placed, and an order that is already shipped when it looks is never
// imported: no open order, no processed order, no stock taken off. Walmart
// then keeps selling a unit that has left the building (207 of 4,545 shipped
// orders between Oct 21 and Dec 4 2026; 204 of them labelled within 45
// minutes of the order).
//
// Every pass this reads Walmart's own order list, keeps the orders that
// shipped a while ago, and looks each one up in Linnworks. An order Linnworks
// holds nowhere is added there under the source "WALMART MISSED" (Linnworks
// keeps "WALMART" for its own connection and refuses it), linked through the
// Walmart listing mapping, given its tracking number and processed, so the
// stock comes off like any other sale. Nothing is sent to Walmart.
//
// What it never does:
//  - add an order unless the open orders at every location AND the processed
//    search (by PO# and by customer order number) hold nothing, and a search
//    for an order Linnworks is known to hold proves the search works;
//  - leave an order it created open: anything short of "processed" takes the
//    order out again and files it under "needs a look";
//  - touch an order placed before it was switched on (cfg.since). The backlog
//    before that is a list the owner approves line by line;
//  - keep a customer's details: the ship-to goes from Walmart straight into
//    the Linnworks order and nowhere else.

const fs = require('node:fs');

const SOURCE = 'WALMART MISSED';      // the source the added orders carry in Linnworks
const MAPPING_SOURCE = 'WALMART';     // whose listing-to-stock links they use
const PREFIX = 'wmmissed';            // wmmissed-<STATION>.jsonl in the shared folder
const LOOKBACK_DAYS = 7;              // how far back Walmart's list is read
const WAIT_MS = 60 * 60 * 1000;       // shipped this long before an order counts as missed
const RETRY_MS = 30 * 60 * 1000;      // a failed order waits this long for its next try
const MAX_TRIES = 3;                  // then it stays under "needs a look" until asked again
const MAX_PER_PASS = 10;              // orders added in one pass; the rest wait for the next
const MAX_WAITING = 40;               // more missed orders than this is not normal: stop
const BULK_AT = 8;                    // above this many lookups, read Linnworks in pages
const KEEP_DAYS = 120;                // how long a record stays in the list
const ZERO_GUID = '00000000-0000-0000-0000-000000000000';
const NOTE = 'Added by Capture Station: the label was bought on Walmart before Linnworks imported the order';
// what to do about an order this check can never add
const BY_HAND = 'It cannot be added from here. Add it in Linnworks by hand, then press Skip.';

const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const cents = (v) => Math.round(num(v) * 100) / 100;
const text = (v) => String(v == null ? '' : v).trim();
const isGuid = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || '')) && String(v) !== ZERO_GUID;

/* ---------- what stays in memory between passes ---------- */

// POs Linnworks is known to hold (never looked up again), and one of them
// kept as the order a search must find before anything is added
let mem = { seen: new Set(), proof: '', running: false, told: new Set() };
function reset() { mem = { seen: new Set(), proof: '', running: false, told: new Set() }; }

/* ---------- reading a Walmart order ---------- */

// The facts of one order as Walmart's Orders API answers it. Only lines with
// units that were not cancelled are kept. No customer detail is read here.
function readOrder(o) {
  const lines = [];
  for (const l of arr(o && o.orderLines && o.orderLines.orderLine)) {
    const qty = num(l.orderLineQuantity && l.orderLineQuantity.amount) || 1;
    let cancelled = 0; let shipped = 0; let shipAt = 0; let tracking = ''; let carrier = '';
    for (const s of arr(l.orderLineStatuses && l.orderLineStatuses.orderLineStatus)) {
      const n = num(s.statusQuantity && s.statusQuantity.amount) || qty;
      const status = text(s.status);
      if (/cancel/i.test(status)) cancelled += n;
      else if (/^(shipped|delivered)$/i.test(status)) {
        shipped += n;
        const t = s.trackingInfo || {};
        shipAt = Math.max(shipAt, num(t.shipDateTime));
        if (!tracking) tracking = text(t.trackingNumber);
        if (!carrier) carrier = text(t.carrierName && (t.carrierName.carrier || t.carrierName.otherCarrier));
      }
    }
    const live = qty - Math.min(qty, cancelled);
    if (live <= 0) continue;
    let price = 0; let tax = 0; let shipPrice = 0; let shipTax = 0;
    for (const c of arr(l.charges && l.charges.charge)) {
      const amount = num(c.chargeAmount && c.chargeAmount.amount);
      const t = num(c.tax && c.tax.taxAmount && c.tax.taxAmount.amount);
      if (/^product$/i.test(text(c.chargeType))) { price += amount; tax += t; }
      else if (/^shipping$/i.test(text(c.chargeType))) { shipPrice += amount; shipTax += t; }
    }
    lines.push({
      line: text(l.lineNumber), sku: text(l.item && l.item.sku), name: text(l.item && l.item.productName),
      qty, live, shipped: Math.min(live, shipped), shipAt, tracking, carrier,
      price, tax, shipPrice, shipTax,
    });
  }
  const si = (o && o.shippingInfo) || {};
  return {
    po: text(o && o.purchaseOrderId),
    co: text(o && o.customerOrderId),
    placedAt: num(o && o.orderDate),
    shipNode: text(o && o.shipNode && o.shipNode.id),
    method: text(si.methodCode) || 'Standard',
    shipBy: num(si.estimatedShipDate),
    lines,
    units: lines.reduce((n, l) => n + l.live, 0),
    // every unit that was not cancelled has left
    shippedAll: lines.length > 0 && lines.every(l => l.shipped >= l.live && l.shipAt > 0),
    // the last label made (a second box an hour later resets the wait)
    shipAt: lines.reduce((t, l) => Math.max(t, l.shipAt), 0),
    tracking: (lines.find(l => l.tracking) || {}).tracking || '',
    carrier: (lines.find(l => l.carrier) || {}).carrier || '',
  };
}

// shipped long enough ago that Linnworks is not going to import it any more
const isDue = (f, now) => !!f.po && f.shippedAll && now - f.shipAt >= WAIT_MS;

/* ---------- the order as Linnworks takes it ---------- */

// The same shape Linnworks' own Walmart download gives an order: PO# as the
// reference, the customer order number as the external reference, one item
// per Walmart line under its listing SKU, prices before tax.
function buildOrder(o, f, subSource) {
  const si = (o && o.shippingInfo) || {};
  const a = si.postalAddress || {};
  if (a.country && !/^(us|usa|united states)$/i.test(text(a.country))) throw Object.assign(new Error(`The ship-to is outside the US (${text(a.country)}).`), { final: true, todo: BY_HAND });
  if (!text(a.address1) || !text(a.postalCode)) throw Object.assign(new Error('Walmart gave no ship-to address for this order.'), { final: true, todo: BY_HAND });
  const address = {
    FullName: text(a.name), Company: '', Address1: text(a.address1), Address2: text(a.address2), Address3: '',
    Town: text(a.city), Region: text(a.state), PostCode: text(a.postalCode),
    Country: 'United States', MatchCountryCode: 'US', MatchCountryName: 'United States',
    PhoneNumber: text(si.phone), EmailAddress: text(o.customerEmailId),
  };
  const shipPrice = f.lines.reduce((n, l) => n + l.shipPrice, 0);
  const shipTax = f.lines.reduce((n, l) => n + l.shipTax, 0);
  const placed = new Date(f.placedAt).toISOString();
  return {
    UseChannelTax: true, AutomaticallyLinkBySKU: false, Site: '',
    MatchPostalServiceTag: f.method, PostalServiceName: f.method, SavePostalServiceIfNotExist: false,
    MatchPaymentMethodTag: '', PaymentMethodName: '', SavePaymentMethodIfNotExist: false,
    OrderState: 'None', PaymentStatus: 'Paid',
    Source: SOURCE, MappingSource: MAPPING_SOURCE, SubSource: text(subSource) || f.shipNode,
    ChannelBuyerName: '',
    ReferenceNumber: f.po, SecondaryReferenceNumber: f.po, ExternalReference: f.co,
    Currency: 'USD', ConversionRate: 1,
    ReceivedDate: placed,
    DispatchBy: f.shipBy ? new Date(f.shipBy).toISOString() : placed,
    PostalServiceCost: cents(shipPrice), PostalServiceTaxRate: shipPrice > 0 ? (shipTax / shipPrice) * 100 : 0,
    PostalServiceDiscount: 0, Discount: 0,
    BillingAddress: address, DeliveryAddress: address,
    OrderItems: f.lines.map(l => ({
      ItemNumber: l.line, ChannelSKU: l.sku, ItemTitle: l.name, Qty: l.live,
      // Walmart's product charge covers the whole line
      PricePerUnit: cents(l.price / l.qty),
      // the rate at full precision, as on the orders Linnworks imports itself: rounded to four places, a $37.80 tax read back as $37.79984
      TaxRate: l.price > 0 ? (l.tax / l.price) * 100 : 0,
      TaxCostInclusive: false, UseChannelTax: true, LineDiscount: 0, PostalServiceCost: 0, IsService: false, Options: [],
    })),
    ExtendedProperties: [], Notes: [],
  };
}

/* ---------- the record of what was handled ---------- */

// One file per computer, in the data folder: { records: { PO#: record } }.
// A record: { po, state, at, placed, shipped, mins, lines: [{ sku, stock,
// qty, before, after, short }], tracking, carrier, lwOrder, reason, todo,
// tries }. Nothing about the customer. state: 'added'; 'attention' (not
// added: tried again on its own until the tries run out, then it waits for
// a person, see needsLook); 'skipped' (a person said to leave it out);
// 'found' (it turned up in Linnworks by another way). reason says what went
// wrong and todo what to do about it, both in plain words for the list.
const stores = new Map(); // one store per file, so every reader sees the same records
function fileStore(file) {
  if (stores.has(file)) return stores.get(file);
  const store = openStore(file);
  stores.set(file, store);
  return store;
}

function openStore(file) {
  let data = null;
  const load = () => {
    if (data) return data;
    try { data = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { data = {}; }
    if (!data.records || typeof data.records !== 'object') data.records = {};
    return data;
  };
  const save = () => { try { fs.writeFileSync(file, JSON.stringify(data)); } catch { /* the next change writes it */ } };
  return {
    get: (po) => load().records[String(po)] || null,
    all: () => Object.values(load().records),
    put: (rec) => {
      const d = load();
      d.records[String(rec.po)] = rec;
      const cut = Date.now() - KEEP_DAYS * 86400000;
      for (const [k, r] of Object.entries(d.records)) if (Date.parse(r.at) < cut) delete d.records[k];
      save();
    },
    // "try again" from the list: the order gets its tries back
    retry: (po) => {
      const d = load();
      const r = again(d.records[String(po)]);
      if (!r) return false;
      d.records[String(po)] = r;
      save();
      return true;
    },
    // "skip" from the list: a person said to leave this one out
    skip: (po) => {
      const d = load();
      const r = skipped(d.records[String(po)]);
      if (!r) return null;
      d.records[String(po)] = r;
      save();
      return r;
    },
    drop: (po) => { const d = load(); delete d.records[String(po)]; save(); },
  };
}

// a record given its tries back, or null when it is not one that can be tried again
const again = (r) => (r && (r.state === 'attention' || r.state === 'skipped')
  ? { ...r, state: 'attention', tries: 0, at: new Date(0).toISOString(), askedAgain: true } : null);
const skipped = (r) => (r && r.state === 'attention' ? { ...r, state: 'skipped', at: new Date().toISOString() } : null);

function memoryStore() {
  const records = {};
  return {
    get: (po) => records[String(po)] || null,
    all: () => Object.values(records),
    put: (rec) => { records[String(rec.po)] = rec; },
    retry: (po) => { const r = again(records[String(po)]); if (!r) return false; records[String(po)] = r; return true; },
    skip: (po) => { const r = skipped(records[String(po)]); if (!r) return null; records[String(po)] = r; return r; },
    drop: (po) => { delete records[String(po)]; },
  };
}

// done with for now: added, skipped, found, or failed too recently or too
// often to try again
function settled(rec, now) {
  if (!rec) return false;
  if (rec.state === 'added' || rec.state === 'skipped' || rec.state === 'found') return true;
  if (rec.state !== 'attention') return false;
  return (rec.tries || 0) >= MAX_TRIES || now - (Date.parse(rec.at) || 0) < RETRY_MS;
}

// Waiting for a person: not added and out of tries. One that is still being
// tried again on its own is nobody's job yet.
function needsLook(rec) {
  return !!rec && rec.state === 'attention' && (rec.tries || 0) >= MAX_TRIES;
}

/* ---------- Linnworks lookups ---------- */

// The processed search, by PO# and by Walmart's customer order number. Any
// answer at all counts as "Linnworks has it": when in doubt, nothing is added.
async function inProcessed(lw, f) {
  for (const term of [f.po, f.co].filter(Boolean)) {
    const rows = await lw.searchProcessedRefs(term);
    if (rows && rows.length) return true;
  }
  return false;
}

// the Walmart connection's sub-source, which the listing links hang on
async function walmartSubSource(lw, f) {
  const channels = (await lw.getMappingChannels()).filter(c => String(c.source).toUpperCase() === MAPPING_SOURCE);
  const mine = channels.find(c => c.subSource === f.shipNode) || channels[0];
  return (mine && mine.subSource) || f.shipNode;
}

/* ---------- adding one order ---------- */

// Returns a record ('added' or 'attention'), { dry: record } in dry-run mode,
// or null when the order turned out not to need adding.
async function addOne(f0, ctx) {
  const { wm, lw, cfg, store, locations, sleep } = ctx;
  const now = ctx.now();
  const prev = store.get(f0.po);
  const rec = {
    po: f0.po, state: 'attention', at: new Date(now).toISOString(),
    placed: new Date(f0.placedAt).toISOString(), shipped: new Date(f0.shipAt).toISOString(),
    mins: Math.round((f0.shipAt - f0.placedAt) / 60000),
    lines: f0.lines.map(l => ({ sku: l.sku, stock: '', qty: l.live, before: null, after: null })),
    tracking: f0.tracking, carrier: f0.carrier, lwOrder: 0, reason: '', todo: '', tries: ((prev && prev.tries) || 0) + 1,
  };
  let orderId = '';
  let numOrderId = 0;
  let ours = false; // set once the order is known to be one this check added
  const adopted = ctx.orphans.get(f0.po) || null; // an order of ours a broken pass left open
  // a failure another try will not change: it waits for "Try again"
  const final = (msg, todo) => Object.assign(new Error(msg), { final: true, todo: todo || '' });
  // units put into the count for this order (see "the count" below): [{ sku, qty }]
  const lent = [];
  const read = async () => {
    let full = await lw.getOrderRaw(orderId);
    if (!full) { await sleep(2000); full = await lw.getOrderRaw(orderId); }
    if (!full) throw new Error('The new order could not be read back from Linnworks.');
    return full;
  };
  // An order of ours that did not get as far as "processed" comes out again.
  // Read first: a process call whose answer was lost may still have gone through.
  const undo = async () => {
    let full = null;
    try { full = await lw.getOrderRaw(orderId); } catch { /* try the removal anyway */ }
    if (full && full.Processed) return 'processed';
    // What was put into the count comes back out first, while the open order
    // still holds it. If that fails the order stays open (nothing can sell)
    // and the next pass picks it up and finishes it.
    while (lent.length) {
      const l = lent[lent.length - 1];
      try { await lw.changeStockLevels([{ sku: l.sku, delta: -l.qty }], cfg.locationId, `${SOURCE} PO ${rec.po}: not added, count put back`, { ref: rec.po, note: 'the order was not added, so the count went back to what it was' }); } catch { return 'stuck'; }
      lent.pop();
    }
    try { await lw.deleteOrder(orderId); return 'removed'; } catch { /* no delete permission: cancel instead */ }
    try { await lw.cancelOrder(orderId, (full && full.FulfilmentLocationId) || cfg.locationId, 'Added by Capture Station in error; removed'); return 'removed'; } catch { return 'stuck'; }
  };
  try {
    // the order again, as it is now: still shipped in full, nothing cancelled since
    const o = await wm.rawOrder(f0.po);
    const f = readOrder(o);
    if (f.po !== f0.po || !isDue(f, now)) return null;
    rec.lines = f.lines.map(l => ({ sku: l.sku, stock: '', qty: l.live, before: null, after: null }));
    rec.tracking = f.tracking; rec.carrier = f.carrier;

    if (adopted) {
      if (cfg.dryRun) return { dry: { ...rec, state: 'dry', tries: 0 } }; // a dry run finishes nothing either
      orderId = adopted.orderId;
    } else {
      // the last look, right before adding
      if (await inProcessed(lw, f)) { mem.seen.add(f.po); return null; }
      for (const loc of locations) {
        for (const ref of [f.po, f.co].filter(Boolean)) {
          if ((await lw.openOrdersByReference(ref, loc.id)).length) return null;
        }
      }
      if (ctx.subSource === undefined) ctx.subSource = await walmartSubSource(lw, f); // once a pass
      const order = buildOrder(o, f, ctx.subSource);
      if (cfg.dryRun) return { dry: { ...rec, state: 'dry', tries: 0 } };
      const made = await lw.createOrders([order], cfg.locationName);
      if (!isGuid(made[0])) throw new Error('Linnworks did not answer with the new order.');
      orderId = made[0];
      ours = true;
      await sleep(3000); // Linnworks runs its own order rules (the dropship move) right after an order arrives
    }
    let full = await read();
    numOrderId = Number(full.NumOrderId) || 0;
    rec.lwOrder = numOrderId;
    if (full.Processed) { mem.seen.add(f.po); rec.state = 'added'; return rec; } // an earlier pass got that far
    const gi = full.GeneralInfo || {};
    if (text(gi.ReferenceNum) !== f.po) throw new Error('The new order does not carry the PO#.');
    if (text(gi.Source).toUpperCase() !== SOURCE) throw new Error('The order found under this PO# is not one this check added.');
    ours = true;

    // The same order twice: Linnworks imported it after all, or another
    // computer ran this check at the same moment. Ours goes unless it is the
    // only one, or the older of two that this check added.
    const twins = (await lw.openOrdersByReference(f.po, full.FulfilmentLocationId)).filter(t => t.orderId !== orderId);
    const yields = twins.some(t => text(t.source).toUpperCase() !== SOURCE || (t.numOrderId && t.numOrderId < numOrderId));
    if (yields || await inProcessed(lw, f)) {
      const how = await undo();
      if (how === 'stuck') throw new Error('The order is in Linnworks twice.');
      return null;
    }

    // every line linked to a stock item, with Walmart's quantities per listing
    const items = arr(full.Items).filter(it => !it.IsService);
    const want = new Map();
    for (const l of f.lines) want.set(l.sku.toUpperCase(), (want.get(l.sku.toUpperCase()) || 0) + l.live);
    const got = new Map();
    const stock = new Map(); // stock item id -> { sku, stock, qty }
    for (const it of items) {
      const sku = text(it.ChannelSKU).toUpperCase();
      const sid = [it.StockItemId, it.ItemId].find(isGuid);
      if (it.IsUnlinked || !sid) throw final(`The Walmart listing ${text(it.ChannelSKU) || text(it.SKU)} is not linked to a SKU in Linnworks.`, 'Link it under Stock › Actions › Mappings. Then press Try again.');
      got.set(sku, (got.get(sku) || 0) + num(it.Quantity));
      // a bundle holds no stock of its own: its parts are what leaves the shelf
      const parts = arr(it.CompositeSubItems).filter(c => !c.IsService);
      for (const p of parts.length ? parts : [it]) {
        const psid = [p.StockItemId, p.ItemId].find(isGuid);
        if (!psid) throw final(`A part of the Walmart listing ${text(it.ChannelSKU)} is not a SKU in Linnworks.`, 'Fix the bundle in Linnworks. Then press Try again.');
        const k = String(psid).toLowerCase();
        const row = stock.get(k) || { sid: psid, sku: text(it.ChannelSKU), stock: text(p.SKU), qty: 0 };
        row.qty += num(p.Quantity) || num(it.Quantity);
        stock.set(k, row);
      }
    }
    if (got.size !== want.size || [...want].some(([sku, qty]) => got.get(sku) !== qty)) {
      throw new Error('The order in Linnworks does not have the same lines as on Walmart.');
    }
    const linked = [...stock.values()];
    rec.lines = linked.map(k => ({ sku: k.sku, stock: k.stock, qty: k.qty, before: null, after: null }));

    // at the warehouse, wherever a Linnworks rule sent it
    if (String(full.FulfilmentLocationId).toLowerCase() !== String(cfg.locationId).toLowerCase()) {
      await lw.moveOrdersToLocation([orderId], cfg.locationId);
      full = await read();
      if (String(full.FulfilmentLocationId).toLowerCase() !== String(cfg.locationId).toLowerCase()) throw new Error(`The order could not be moved to ${cfg.locationName}.`);
    }
    // The count. Processing takes the units off, and a count never goes
    // below zero: where Linnworks holds fewer than left (it shows 0 and one
    // shipped), the units it never counted are put in first and the order
    // takes them straight out again. The order is on record and the count
    // ends where it can: at zero, or where it was if it was already below.
    // The open order holds those units meanwhile, so nothing more can sell.
    for (let i = 0; i < linked.length; i++) {
      const before = await lw.getLevelAt(linked[i].sid, cfg.locationId);
      rec.lines[i].before = before;
      const short = linked[i].qty - Math.min(linked[i].qty, Math.max(0, before));
      if (short > 0) {
        await lw.changeStockLevels([{ sku: linked[i].stock, delta: short }], cfg.locationId, `${SOURCE} PO ${f.po}: shipped but not in the count`,
          { ref: f.po, note: `${short} shipped on a Walmart order that Linnworks had not counted; the order takes ${short === 1 ? 'it' : 'them'} off again` });
        lent.push({ sku: linked[i].stock, qty: short });
        rec.lines[i].short = short;
      }
    }

    // tracking and the note, as on any order the app processes
    if (f.tracking) {
      const map = cfg.carrierServices || {};
      const key = Object.keys(map).find(k => k.toLowerCase() === f.carrier.toLowerCase());
      const svc = key && map[key] && map[key].id ? map[key].id : null;
      await lw.setTracking(orderId, full.ShippingInfo, f.tracking, svc);
    }
    try { await lw.addOrderNote(orderId, f.tracking ? `${NOTE} (${f.tracking})` : NOTE); } catch { /* the note is not worth failing for */ }
    if ((full.GeneralInfo || {}).IsParked) await lw.unparkOrders([orderId]);

    const res = await lw.processOrder(String(numOrderId), cfg.locationId);
    if (res.processedState !== 'PROCESSED') throw new Error(`Linnworks would not process it: ${text(res.message) || res.processedState}`);

    await sleep(2500);
    for (let i = 0; i < linked.length; i++) {
      try { rec.lines[i].after = await lw.getLevelAt(linked[i].sid, cfg.locationId); } catch { /* shown as unknown */ }
    }
    mem.seen.add(f.po);
    rec.state = 'added';
    return rec;
  } catch (e) {
    if (cfg.dryRun) return null; // a dry run changes nothing and records nothing
    rec.reason = text(e && e.message).slice(0, 240) || 'It could not be added.';
    rec.todo = text(e && e.todo).slice(0, 240);
    if (e && e.final) rec.tries = MAX_TRIES;
    if (orderId && ours) {
      const how = await undo();
      if (how === 'processed') { mem.seen.add(rec.po); rec.state = 'added'; rec.reason = ''; rec.todo = ''; return rec; }
      if (how === 'stuck') rec.reason += ` Open order ${numOrderId || ''} is still in Linnworks.`.replace('  ', ' ');
    }
    return rec;
  }
}

/* ---------- one pass ---------- */

// deps: { wm, lw, cfg: { locationId, locationName, since, dryRun,
// carrierServices }, store, now, sleep }. Answers { ok, checked, added: [],
// attention: [], dry: [], waiting, error }.
async function run(deps) {
  if (mem.running) return { ok: true, busy: true, checked: 0, added: [], attention: [], dry: [], waiting: 0 };
  mem.running = true;
  try { return await pass(deps); }
  catch (e) { return { ok: false, error: text(e && e.message).slice(0, 240) || 'The check failed.', checked: 0, added: [], attention: [], dry: [], waiting: 0 }; }
  finally {
    try { foundSince(deps); } catch { /* the next pass clears them */ }
    mem.running = false;
  }
}

// An order that could not be added and has since turned up in Linnworks
// (added there by hand, or imported after all) stops waiting for anyone.
function foundSince(deps) {
  const { store } = deps;
  if (!store || (deps.cfg && deps.cfg.dryRun)) return;
  const now = (deps.now || (() => Date.now()))();
  for (const r of store.all()) {
    if (r.state !== 'attention' || !mem.seen.has(r.po)) continue;
    const rec = { ...r, state: 'found', reason: '', todo: '', at: new Date(now).toISOString() };
    store.put(rec);
    if (deps.publish) { try { deps.publish(rec); } catch { /* the local record stands */ } }
  }
}

async function pass(deps) {
  const { wm, lw, cfg, store } = deps;
  const clock = deps.now || (() => Date.now());
  const sleep = deps.sleep || ((ms) => new Promise(r => setTimeout(r, ms)));
  const now = clock();
  const out = { ok: true, at: new Date(now).toISOString(), checked: 0, added: [], attention: [], dry: [], waiting: 0 };
  const stop = (error) => ({ ...out, ok: false, error });
  const sinceMs = Date.parse(cfg.since);
  if (!Number.isFinite(sinceMs)) return stop('It has no start time yet. Untick it and tick it again in Settings.');
  if (!cfg.locationId) return stop('No Linnworks stock location is set.');

  // Walmart: every seller-fulfilled order of the last days, newest answer per PO
  const byPo = new Map();
  for (const o of await wm.sellerOrdersSince(new Date(now - LOOKBACK_DAYS * 86400000).toISOString())) {
    const f = readOrder(o);
    if (f.po) byPo.set(f.po, f);
  }
  const shipped = [...byPo.values()].filter(f => f.shippedAll);
  // An order that waits for a person may have turned up in Linnworks since
  // (added there by hand): one search each, and it stops waiting (foundSince).
  for (const f of shipped) {
    if (mem.seen.has(f.po) || !needsLook(store.get(f.po))) continue;
    if (await inProcessed(lw, f)) mem.seen.add(f.po);
  }
  const todo = shipped.filter(f => isDue(f, now) && f.placedAt >= sinceMs && !mem.seen.has(f.po) && !settled(store.get(f.po), now));
  out.checked = todo.length;
  if (!todo.length) return out;

  // Linnworks, in pages when there is a lot to look up (the first pass after
  // a start) or when no order is known yet that proves the search works
  if (todo.length > BULK_AT || !mem.proof) {
    const from = Math.min(now - 2 * 86400000, ...todo.map(f => f.placedAt)) - 86400000;
    const refs = await lw.processedRefsSince(new Date(from).toISOString());
    for (const f of shipped.sort((a, b) => a.placedAt - b.placedAt)) {
      if (!refs.has(f.po)) continue;
      mem.seen.add(f.po);
      mem.proof = f.po;
    }
  }
  let rest = todo.filter(f => !mem.seen.has(f.po));
  if (!rest.length) return out;

  // the open orders at every location. One of ours left open by a pass that
  // broke off is picked up again; anything else open is Linnworks' own.
  const locations = await lw.getLocations();
  // Linnworks only searches "Default" when no location is named, so it is always in the list
  if (!locations.some(l => l.id === ZERO_GUID)) locations.push({ id: ZERO_GUID, name: 'Default' });
  const home = locations.find(l => String(l.id).toLowerCase() === String(cfg.locationId).toLowerCase());
  const locationName = text(cfg.locationName) || text(home && home.name);
  if (!locationName) return stop('The Linnworks stock location set on this computer was not found.');
  const open = new Map();
  for (const loc of locations) {
    for (const o of await lw.listOpenOrders(loc.id)) {
      const ref = text(o.reference);
      if (ref && !open.has(ref)) open.set(ref, o);
    }
  }
  const orphans = new Map();
  rest = rest.filter(f => {
    const o = open.get(f.po) || (f.co && open.get(f.co));
    if (!o) return true;
    if (text(o.source).toUpperCase() === SOURCE && text(o.reference) === f.po) { orphans.set(f.po, o); return true; }
    return false;
  });

  // one by one against the processed search
  const missing = [];
  for (const f of rest) {
    if (orphans.has(f.po)) { missing.push(f); continue; }
    if (await inProcessed(lw, f)) { mem.seen.add(f.po); if (!mem.proof) mem.proof = f.po; continue; }
    missing.push(f);
  }
  if (!missing.length) return out;

  // Before anything is added: the search has to find an order Linnworks holds.
  // A search that answers nothing for everything would otherwise add every
  // order a second time.
  if (!mem.proof) return stop('No recent Walmart order was found in Linnworks to check the search against, so nothing was added.');
  const proven = await lw.searchProcessedRefs(mem.proof);
  if (!(proven && proven.length)) { mem.proof = ''; return stop('Linnworks did not find an order it holds, so nothing was added. It is tried again on the next check.'); }
  // far more than usual is not a missed label, it is something else
  if (missing.length > MAX_WAITING || (todo.length >= 10 && missing.length > todo.length / 2)) {
    return stop(`${missing.length} of ${todo.length} shipped Walmart orders look missing from Linnworks. That is far more than usual, so nothing was added.`);
  }

  missing.sort((a, b) => a.placedAt - b.placedAt);
  const ctx = { wm, lw, cfg: { ...cfg, locationName }, store, locations, orphans, sleep, now: clock };
  let done = 0;
  for (const f of missing.slice(0, MAX_PER_PASS)) {
    const res = await addOne(f, ctx);
    done++;
    if (!res) continue;
    if (res.dry) { if (!mem.told.has(res.dry.po)) { mem.told.add(res.dry.po); out.dry.push(res.dry); } continue; }
    store.put(res);
    if (deps.publish) { try { deps.publish(res); } catch { /* the local record stands */ } }
    (res.state === 'added' ? out.added : out.attention).push(res);
  }
  out.waiting = missing.length - done;
  return out;
}

/* ---------- the list ---------- */

// This computer's records plus what the other stations published, newest
// first. `shared` is retsync.readAux(PREFIX): [{ op, po, ts, row, station }].
function list(store, shared, station) {
  const by = new Map();
  for (const e of shared || []) {
    if (!e || e.op !== 'put' || !e.row || !e.row.po || e.station === station) continue;
    const prev = by.get(e.row.po);
    if (!prev || (Number(prev.ts) || 0) <= (Number(e.ts) || 0)) by.set(e.row.po, { ...e.row, station: e.station, ts: Number(e.ts) || 0 });
  }
  for (const r of store ? store.all() : []) by.set(r.po, { ...r, station: station || '', mine: true });
  return [...by.values()].map(r => ({ ...r, look: needsLook(r) })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

module.exports = {
  SOURCE, PREFIX, WAIT_MS, MAX_TRIES, MAX_PER_PASS,
  readOrder, isDue, buildOrder, fileStore, memoryStore, settled, needsLook, run, list, reset,
};
