'use strict';
// Linnworks API client. Endpoints verified against apidocs.linnworks.net OpenAPI.
// Auth returns a regional Server URL; all subsequent calls go to that server.

const crypto = require('crypto');
const { rateOf, toUsd } = require('./orderfx');

const AUTH_URL = 'https://api.linnworks.net/api/Auth/AuthorizeByApplication';
// Heaviest endpoints allow 150/min; 450ms spacing keeps us safely under.
const MIN_CALL_SPACING_MS = 450;

// The DropShip program's source of truth: an extended property with this
// name on each enrolled stock item, value = pad qty. Living in Linnworks
// means every Capture Station install sees the same program.
const DS_PAD_PROP = 'DropshipPad';
const DESC_PROP = 'Description'; // the Edit item pop-up's optional description

class LinnworksError extends Error {
  constructor(message, { status, endpoint } = {}) {
    super(message);
    this.name = 'LinnworksError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

// Stock history (owner 2026-09-23): every level change the app makes goes
// through changeStockLevels / setStockLevel below, so one hook here sees
// them all. main.js installs the recorder; the client stays free of the db.
let stockLogHook = null;
function setStockLogHook(fn) { stockLogHook = typeof fn === 'function' ? fn : null; }
function emitStockLog(event) {
  if (!stockLogHook) return;
  try { stockLogHook(event); } catch { /* history is a bonus, never a blocker */ }
}
// Linnworks answers a level write with the new StockItemLevel rows; pick the
// post-change level per SKU out of whatever shape it returns
function levelsBySku(res) {
  const map = new Map();
  const rows = Array.isArray(res) ? res : (res && Array.isArray(res.Items)) ? res.Items : [];
  for (const r of rows) {
    if (!r || !r.SKU) continue;
    const lvl = Number(r.StockLevel ?? r.Level);
    if (Number.isFinite(lvl)) map.set(String(r.SKU).toUpperCase(), lvl);
  }
  return map;
}

// A processed-order line's sale value excluding sales tax. Cost is the
// ex-tax line total, CostIncTax the inc-tax one and Tax the tax amount; a
// channel that fills only some of them still resolves to the ex-tax figure.
function lineExTax(it, qty) {
  const r2 = (v) => Math.round(v * 100) / 100;
  const cost = Number(it.Cost) || 0;
  const incTax = Number(it.CostIncTax) || 0;
  const tax = Math.max(0, Number(it.Tax) || 0);
  if (cost > 0 && (incTax <= 0 || cost <= incTax)) return r2(cost);
  if (incTax > 0) return r2(Math.max(0, incTax - tax));
  return r2((Number(it.PricePerUnit) || 0) * (qty || 1));
}

// An order's charge with its sales tax taken back out (Linnworks keeps the
// order's total tax beside the total charge on both books).
function orderNetCharge(totalCharge, tax) {
  const total = Number(totalCharge) || 0;
  const t = Math.max(0, Number(tax) || 0);
  return Math.round(Math.max(0, total - Math.min(t, total)) * 100) / 100;
}

// an order (open or full processed shape — both carry CustomerInfo,
// TotalsInfo and Items) as the Ship tab's party + summary
// a Linnworks date as a local YYYY-MM-DD; '' when unset (Linnworks fills
// empty dates with 0001-01-01 or the epoch)
function dayOf(v) {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2010) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// one Linnworks order (GetOrdersById shape) as a customer's order with its
// buyer (ordersWithBuyer)
function buyerOrder(o) {
  const ci = o.CustomerInfo || {};
  const a = ci.Address || {};
  const gi = o.GeneralInfo || {};
  const t = (v) => String(v || '').trim();
  const street = [a.Address1, a.Address2, a.Address3].map(t).filter(Boolean).join(', ');
  const city = [t(a.Town), [t(a.Region), t(a.PostCode)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const lines = (o.Items || []).filter(it => !it.IsService).map(it => {
    const qty = it.Quantity || 1;
    return { sku: it.SKU || it.ItemNumber || '', qty, price: Math.round((lineExTax(it, qty) / qty) * 100) / 100 };
  });
  return {
    orderId: o.OrderId,
    reference: t(gi.ReferenceNum),
    source: t(gi.Source),
    day: dayOf(gi.ReceivedDate) || dayOf(o.ProcessedDateTime),
    units: lines.reduce((n, l) => n + l.qty, 0),
    buyer: {
      name: t(a.FullName || ci.ChannelBuyerName),
      company: t(a.Company),
      email: t(a.EmailAddress || ci.EmailAddress),
      phone: t(a.PhoneNumber),
      address: [street, city, t(a.Country)].filter(Boolean).join(', '),
      postcode: t(a.PostCode),
    },
    lines,
  };
}

function labelOrder(o, status, ref) {
  const ci = o.CustomerInfo || {};
  const gi = o.GeneralInfo || {};
  // the marketplace's delivery window, when the channel sends one (Amazon,
  // Walmart and eBay scheduled/estimated delivery); the despatch-by date always
  const sd = gi.ScheduledDelivery || {};
  const a = ci.Address || {};
  const t = (v) => String(v || '').trim();
  const items = (o.Items || []).filter(it => !it.IsService).map(it => ({
    sku: it.SKU || it.ItemNumber || '',
    title: it.Title || '',
    quantity: it.Quantity || 1,
    // what the line sold for before sales tax (the Ship drawer shows it
    // beside the item; owner 2026-12-19: "the sales price, not the one with tax")
    lineTotal: lineExTax(it, it.Quantity || 1),
  }));
  return {
    reference: o.GeneralInfo ? t(o.GeneralInfo.ReferenceNum) || ref : ref,
    source: o.GeneralInfo ? t(o.GeneralInfo.Source) : '',
    status,
    // what Linnworks already holds for the shipment (the Ship tab warns
    // before a label is made for an order that is already shipped)
    tracking: t((o.ShippingInfo || {}).TrackingNumber),
    processedOn: '', // filled by findOrderForLabel for an order that is already processed
    // the marketplace's second number (Walmart's customer order #) and the
    // order's currency, for Returns › Invoices
    external: t(gi.ExternalReferenceNum),
    currency: t(o.TotalsInfo && o.TotalsInfo.Currency),
    orderedOn: dayOf(gi.ReceivedDate),
    deliverBy: dayOf(sd.To) || dayOf(sd.From),
    shipBy: dayOf(gi.DespatchByDate),
    // what the buyer paid before sales tax — the label's declared value
    // starts here and the owner can change it
    total: orderNetCharge(o.TotalsInfo && (o.TotalsInfo.TotalCharge ?? o.TotalsInfo.fTotalCharge), o.TotalsInfo && o.TotalsInfo.Tax),
    items,
    party: {
      name: t(a.FullName || ci.ChannelBuyerName),
      company: t(a.Company),
      line1: t(a.Address1),
      line2: [t(a.Address2), t(a.Address3)].filter(Boolean).join(', '),
      city: t(a.Town),
      state: t(a.Region),
      zip: t(a.PostCode),
      country: t(a.Country),
      phone: t(a.PhoneNumber),
      email: t(a.EmailAddress || ci.EmailAddress),
    },
  };
}

class LinnworksClient {
  constructor({ applicationId, applicationSecret, token }) {
    this.creds = { applicationId, applicationSecret, token };
    this.session = null; // { token, server }
    this.lastCallAt = 0;
  }

  async throttle() {
    const wait = this.lastCallAt + MIN_CALL_SPACING_MS - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    this.lastCallAt = Date.now();
  }

  async auth() {
    const { applicationId, applicationSecret, token } = this.creds;
    if (!applicationId || !applicationSecret || !token) {
      throw new LinnworksError('Linnworks credentials are not configured (Settings).');
    }
    await this.throttle();
    const res = await fetch(AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ApplicationId: applicationId,
        ApplicationSecret: applicationSecret,
        Token: token,
      }),
      // a stalled sign-in must end in an error too, never a wait forever
      signal: AbortSignal.timeout(45000),
    });
    const body = await res.text();
    if (!res.ok) {
      throw new LinnworksError(`Auth failed (${res.status}): ${trim(body)}`, { status: res.status, endpoint: 'Auth' });
    }
    const data = JSON.parse(body);
    if (!data.Token || !data.Server) {
      throw new LinnworksError(`Auth response missing Token/Server: ${trim(body)}`, { endpoint: 'Auth' });
    }
    this.session = { token: data.Token, server: data.Server.replace(/\/+$/, '') };
    return this.session;
  }

  async call(endpoint, payload, { method = 'POST', attempt = 0 } = {}) {
    if (!this.session) await this.auth();
    await this.throttle();
    const url = `${this.session.server}/api/${endpoint}`;
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: this.session.token,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: method === 'GET' ? undefined : JSON.stringify(payload ?? {}),
      // a stalled request must surface as an error, never an eternal spinner
      // (the receive popup once sat on "Receiving…" forever, 2026-08-11)
      signal: AbortSignal.timeout(45000),
    });
    const body = await res.text();
    if (res.status === 401) {
      // session expired: re-auth once and retry
      await this.auth();
      return this.call(endpoint, payload, { method });
    }
    if (res.status === 429 && (attempt || 0) < 4) {
      // rate limited: a long walk (30 days of sales, a year of headers)
      // used to die here and start over on the next open. Wait out the
      // window Linnworks names (or 5s) and carry on, a few times.
      const ra = Number(res.headers.get('retry-after'));
      const wait = Math.min(30000, Math.max(2000, Number.isFinite(ra) && ra > 0 ? ra * 1000 : 5000));
      await new Promise(r => setTimeout(r, wait));
      return this.call(endpoint, payload, { method, attempt: (attempt || 0) + 1 });
    }
    if (!res.ok) {
      throw new LinnworksError(`${endpoint} failed (${res.status}): ${trim(body)}`, { status: res.status, endpoint });
    }
    if (!body) return null;
    try { return JSON.parse(body); } catch { return body; }
  }

  // Find one open order whose channel reference number equals `reference`.
  // fulfilmentCenter is required in practice: without it Linnworks searches the
  // "Default" location only, so orders held in any other location come back empty.
  // Returns { orderId, numOrderId, reference, items:[{rowId, sku, title, quantity}], shippingInfo } or null.
  async findOpenOrder(reference, fulfilmentCenter, wantOrderId) {
    const data = await this.call('Orders/GetOpenOrders', {
      entriesPerPage: 10,
      pageNumber: 1,
      fulfilmentCenter: fulfilmentCenter || '00000000-0000-0000-0000-000000000000',
      filters: {
        TextFields: [{
          FieldCode: 'GENERAL_INFO_REFERENCE_NUMBER',
          Type: 'Equal',
          Text: String(reference),
        }],
      },
    });
    const hits = (data && data.Data) || [];
    // The filter should be exact, but double-check the reference matches.
    // SPLIT orders put TWO parts under one reference at the same location
    // (owner hit it 2026-08-17): when the caller names its part, pick THAT
    // one — returning whichever came first starved the sibling into a
    // phantom "Not found in open orders".
    const matches = hits.filter(o =>
      o.GeneralInfo && String(o.GeneralInfo.ReferenceNum).trim() === String(reference).trim());
    const order = (wantOrderId && matches.find(o => String(o.OrderId) === String(wantOrderId)))
      || matches[0] || hits[0] || null;
    if (!order) return null;
    return {
      orderId: order.OrderId,
      numOrderId: order.NumOrderId,
      reference: order.GeneralInfo ? order.GeneralInfo.ReferenceNum : reference,
      source: order.GeneralInfo ? order.GeneralInfo.Source : '',
      items: (order.Items || []).map(it => ({
        rowId: it.RowId,
        // for open-order items the stock item GUID is ItemId (StockItemId is zeros)
        stockItemId: it.ItemId,
        sku: it.SKU || it.ItemNumber || '',
        title: it.Title || '',
        quantity: it.Quantity || 1,
        // substitution reversal must skip lines that never deducted stock
        isService: !!it.IsService,
        unlinked: !!it.IsUnlinked,
      })),
      shippingInfo: order.ShippingInfo || {},
    };
  }

  // Preserve existing shipping fields; only replace the tracking number -
  // and the shipping method when postalServiceId is given. Linnworks tells
  // the marketplace the carrier from the shipping method, so a label bought
  // off-channel (own UPS account) under the channel's default method reaches
  // Walmart/Temu with the wrong carrier and the despatch is rejected there.
  async setTracking(orderId, existingShippingInfo, trackingNumber, postalServiceId) {
    const s = existingShippingInfo || {};
    return this.call('Orders/SetOrderShippingInfo', {
      orderId,
      info: {
        PostalServiceId: postalServiceId || s.PostalServiceId || '00000000-0000-0000-0000-000000000000',
        TotalWeight: s.TotalWeight || 0,
        ItemWeight: s.ItemWeight || 0,
        PostageCost: s.PostageCost || 0,
        TrackingNumber: trackingNumber,
        ManualAdjust: false,
      },
    });
  }

  // Append an internal note to an order. SetOrderNotes overwrites the full
  // note list, so existing notes are fetched and preserved. Skips if a note
  // with identical text already exists (safe on sync retries).
  async addOrderNote(orderId, noteText) {
    let existing = [];
    try {
      existing = await this.call(`Orders/GetOrderNotes?orderId=${encodeURIComponent(orderId)}`, undefined, { method: 'GET' }) || [];
    } catch { existing = []; }
    if (existing.some(n => n && n.Note === noteText)) return null;
    return this.call('Orders/SetOrderNotes', {
      orderId,
      orderNotes: [
        ...existing,
        {
          OrderNoteId: '00000000-0000-0000-0000-000000000000',
          OrderId: orderId,
          NoteDate: new Date().toISOString(),
          Internal: true,
          Note: noteText,
          CreatedBy: 'Capture Station',
        },
      ],
    });
  }

  // serialsByItem: [{ orderItemRowId, serials: ['355...', ...] }]
  // One inner collection per physical unit; values overwrite, so re-runs are safe.
  async createSerials(serialsByItem) {
    return this.call('Orders/CreateSerialisedValuesForOrderItems', {
      OrderItemSerialData: serialsByItem.map(x => ({
        OrderItemRowId: x.orderItemRowId,
        CorrelationSerials: x.serials.map(v => ([{ Type: serialType(v), Value: v }])),
      })),
    });
  }

  // Returns { processedState, message } — states: PROCESSED, NOT_FOUND, SCAN_REQUIRED, ...
  async processOrder(orderOrReferenceId, locationId) {
    const data = await this.call('Orders/ProcessOrderByOrderOrReferenceId', {
      request: {
        OrderOrReferenceId: String(orderOrReferenceId),
        LocationId: locationId,
        ScansPerformed: true,
        OrderProcessingNotesAcknowledged: true,
      },
    });
    return {
      processedState: (data && data.ProcessedState) || 'UNKNOWN',
      message: (data && data.Message) || '',
      raw: data,
    };
  }

  // Cancel one open order (the Orders page's delete button, owner
  // 2026-12-01). Orders/CancelOrder per apidocs.linnworks.net: top-level
  // orderId, fulfilmentCenter (the location the order sits at), refund and
  // note. refund stays 0: the marketplace refunds the buyer, and a figure
  // here could be passed on to a channel as a second refund. The answer is
  // a bare string, so the caller looks the order up again to confirm.
  async cancelOrder(orderId, fulfilmentCenter, note) {
    return this.call('Orders/CancelOrder', {
      orderId,
      fulfilmentCenter: fulfilmentCenter || '00000000-0000-0000-0000-000000000000',
      refund: 0,
      note: String(note || '').slice(0, 300),
    });
  }

  // All open orders at a location with the item info routing and the Stock
  // page's per-SKU order list need.
  // Rename an inventory item's SKU. The item id survives, so stock levels,
  // history and channel links all hold — only string-matched config needs
  // updating (the caller handles that).
  async renameSku(stockItemId, newSku) {
    await this.call('Inventory/UpdateInventoryItemField', {
      inventoryItemId: stockItemId,
      fieldName: 'SKU',
      fieldValue: String(newSku).trim().toUpperCase(),
    });
  }

  // List on Walmart saves the proven UPC as the item's barcode. The field
  // name is not confirmed in Linnworks' docs: 'Barcode' first, then the
  // GetStockItemsFull spelling. The caller treats a failure as a note.
  async setBarcode(stockItemId, code) {
    let last = null;
    for (const fieldName of ['Barcode', 'BarcodeNumber']) {
      try {
        await this.call('Inventory/UpdateInventoryItemField', { inventoryItemId: stockItemId, fieldName, fieldValue: String(code) });
        return;
      } catch (e) { last = e; }
    }
    throw last;
  }

  // The item's title (owner 2026-10-22, the rename dialog edits it too).
  // 'Title' is the documented field name; 'ItemTitle' is the spelling
  // GetStockItemsFull answers with, tried if the first is refused.
  async setTitle(stockItemId, title) {
    let last = null;
    for (const fieldName of ['Title', 'ItemTitle']) {
      try {
        await this.call('Inventory/UpdateInventoryItemField', { inventoryItemId: stockItemId, fieldName, fieldValue: String(title) });
        return;
      } catch (e) { last = e; }
    }
    throw last;
  }

  // The optional description in the Edit item pop-up (owner 2026-12-23), kept
  // as the item's extended property "Description". Not Linnworks' own MetaData
  // description: the only call that writes that one (UpdateInventoryItem)
  // replaces the whole item, prices and quantities included.
  async itemPropRow(stockItemId, name) {
    const rows = await this.call(
      `Inventory/GetInventoryItemExtendedProperties?inventoryItemId=${encodeURIComponent(stockItemId)}`,
      undefined, { method: 'GET' }
    );
    return (rows || []).find(r => (r.ProperyName || r.PropertyName) === name) || null;
  }

  async getDescription(stockItemId) {
    const row = await this.itemPropRow(stockItemId, DESC_PROP);
    return row ? String(row.PropertyValue || '') : '';
  }

  // Empty text takes the description off. Answers with what Linnworks holds after.
  // fresh = an item made a moment ago, which holds none yet: no reads around it.
  async setDescription(stockItemId, text, { fresh = false } = {}) {
    const row = fresh ? null : await this.itemPropRow(stockItemId, DESC_PROP);
    if (!text) {
      if (row) {
        await this.call('Inventory/DeleteInventoryItemExtendedProperties', {
          inventoryItemId: stockItemId,
          inventoryItemExtendedPropertyIds: [row.pkRowId],
        });
      }
    } else if (!row || row.PropertyValue !== text) {
      await this.call(`Inventory/${row ? 'Update' : 'Create'}InventoryItemExtendedProperties`, {
        inventoryItemExtendedProperties: [{
          pkRowId: row ? row.pkRowId : crypto.randomUUID(),
          fkStockItemId: stockItemId,
          ProperyName: DESC_PROP, // the API's own spelling
          PropertyValue: text,
          PropertyType: 'Attribute',
        }],
      });
    }
    return fresh ? text : this.getDescription(stockItemId);
  }

  // The item's cost (owner 2026-10-05): the Linnworks purchase price, so it
  // is one number on every desktop
  async setPurchasePrice(stockItemId, price) {
    await this.call('Inventory/UpdateInventoryItemField', {
      inventoryItemId: stockItemId,
      fieldName: 'PurchasePrice',
      fieldValue: String(Number(price) || 0),
    });
  }

  // Un-park AND unlock in one go: the PARKED chip covers both states (the
  // router's refusal string does not say which one it hit).
  // ChangeOrderTag with tag:null clears the parked tag; LockOrder false unlocks.
  async unparkOrder(orderId) {
    await this.call('Orders/ChangeOrderTag', { orderIds: [orderId], tag: null });
    await this.call('Orders/LockOrder', { orderIds: [orderId], lockOrder: false });
  }

  async listOpenOrders(fulfilmentCenter) {
    const out = [];
    for (let page = 1; ; page++) {
      const data = await this.call('Orders/GetOpenOrders', {
        entriesPerPage: 200, pageNumber: page, fulfilmentCenter,
      });
      const hits = (data && data.Data) || [];
      for (const o of hits) {
        // an order in another currency (Walmart's Mexico orders are in pesos):
        // Linnworks' rate for that order, else its rate table's
        let fx = rateOf(o.TotalsInfo);
        if (!fx) fx = Number((await this.fxTable())[String((o.TotalsInfo && o.TotalsInfo.Currency) || '').toUpperCase()]) || 0;
        out.push({
          orderId: o.OrderId,
          numOrderId: o.NumOrderId,
          reference: o.GeneralInfo ? o.GeneralInfo.ReferenceNum : '',
          source: o.GeneralInfo ? (o.GeneralInfo.Source || '') : '',
          receivedDate: o.GeneralInfo ? (o.GeneralInfo.ReceivedDate || '') : '',
          totalCharge: Number(o.TotalsInfo && (o.TotalsInfo.TotalCharge ?? o.TotalsInfo.fTotalCharge)) || 0,
          // what the sale is worth before sales tax — the Overview's Gross $
          // (owner 2026-09-25: tax out of every money figure)
          netCharge: orderNetCharge(o.TotalsInfo && (o.TotalsInfo.TotalCharge ?? o.TotalsInfo.fTotalCharge), o.TotalsInfo && o.TotalsInfo.Tax),
          currency: String((o.TotalsInfo && o.TotalsInfo.Currency) || ''),
          // the same before-tax worth in dollars, for anything that adds
          // orders up (owner 2026-12-21); 0 when no rate is known. totalCharge,
          // netCharge and the lines stay in the order's own currency: the
          // Orders list shows them with it.
          netUsd: toUsd(orderNetCharge(o.TotalsInfo && (o.TotalsInfo.TotalCharge ?? o.TotalsInfo.fTotalCharge), o.TotalsInfo && o.TotalsInfo.Tax), fx) ?? 0,
          despatchBy: o.GeneralInfo ? (o.GeneralInfo.DespatchByDate || '') : '',
          // the buyer and the ship-to (owner 2026-09-24: the "i" on the PO)
          customer: (() => {
            const ci = o.CustomerInfo || {};
            const a = ci.Address || {};
            const lines = [a.Address1, a.Address2, a.Address3].map(x => String(x || '').trim()).filter(Boolean);
            const cityLine = [String(a.Town || '').trim(), [String(a.Region || '').trim(), String(a.PostCode || '').trim()].filter(Boolean).join(' ')].filter(Boolean).join(', ');
            if (cityLine) lines.push(cityLine);
            if (a.Country) lines.push(String(a.Country).trim());
            return {
              name: String(a.FullName || ci.ChannelBuyerName || '').trim(),
              company: String(a.Company || '').trim(),
              address: lines,
              phone: String(a.PhoneNumber || '').trim(),
            };
          })(),
          // ALL lines are returned, flagged: unlinked lines still reserve stock
          // (they carry a SKU and count in InOrders), so the Stock page's
          // per-SKU order list must see them. Consumers that need a live stock
          // item (the router) filter on the flags themselves.
          items: (o.Items || []).map(it => ({
            // for open-order items the stock item GUID is ItemId (StockItemId is zeros)
            stockItemId: it.ItemId,
            sku: it.SKU || it.ItemNumber || '',
            channelSku: it.ChannelSKU || '',
            title: it.Title || '',
            quantity: it.Quantity || 1,
            // what the line sold for before sales tax, the same rule as
            // the sales lines (lineExTax); the Orders list's item "i" shows
            // it (owner 2026-12-19: "the sales price, not the one with tax")
            lineTotal: lineExTax(it, it.Quantity || 1),
            isService: !!it.IsService,
            unlinked: !!it.IsUnlinked,
            // composite/bundle lines carry their children (recursive OrderItem
            // shape) — a bundle's child SKU reserves stock without ever being
            // a top-level line, so per-SKU searches must see them
            children: (it.CompositeSubItems || []).map(c => ({
              sku: c.SKU || c.ItemNumber || '',
              channelSku: c.ChannelSKU || '',
              quantity: c.Quantity || 1,
              unlinked: !!c.IsUnlinked,
            })),
          })),
        });
      }
      if (hits.length < 200) return out;
    }
  }

  // Full inventory with per-location stock levels and images (paged, 200 per call),
  // mirroring the columns of Linnworks' My Inventory grid.
  async listInventory() {
    const out = [];
    for (let page = 1; ; page++) {
      let items;
      try {
        items = await this.call('Stock/GetStockItemsFull', {
          keyword: '',
          // composite parents (a listing that draws from other items) are
          // real inventory rows too (owner 2026-10-14: the case listing
          // vanished from the Stock page the moment it became a composite)
          loadCompositeParents: true,
          loadVariationParents: false,
          entriesPerPage: 200,
          pageNumber: page,
          dataRequirements: ['StockLevels', 'Images', 'ExtendedProperties'],
          searchTypes: ['SKU', 'Title', 'Barcode'],
        });
      } catch (e) {
        // an empty result set is a 400 ("No items found with given filter"),
        // not an empty list - both a bare inventory and a page one past the
        // end (item count an exact multiple of 200) land here
        if (/no items found/i.test(e.message || '')) return out;
        throw e;
      }
      for (const it of items || []) {
        const img = (it.Images || []).find(i => i.IsMain) || (it.Images || [])[0] || null;
        // NB the API's property-name field really is spelt "ProperyName"
        const pad = (it.ItemExtendedProperties || [])
          .find(p => (p.ProperyName || p.PropertyName) === DS_PAD_PROP);
        out.push({
          dsPad: pad ? { rowId: pad.pkRowId, value: pad.PropertyValue || '' } : null,
          stockItemId: it.StockItemId,
          sku: it.ItemNumber || '',
          title: it.ItemTitle || '',
          barcode: it.BarcodeNumber || '',
          category: it.CategoryName || '',
          isComposite: !!it.IsComposite,
          purchasePrice: it.PurchasePrice || 0,
          retailPrice: it.RetailPrice || 0,
          image: img ? (img.Source || img.FullSource || '') : '',
          levels: (it.StockLevels || []).map(l => ({
            locationId: l.Location && l.Location.StockLocationId,
            locationName: l.Location && l.Location.LocationName,
            stockLevel: l.StockLevel || 0,
            inOrders: l.InOrders || 0,
            due: l.Due || 0,
            minimumLevel: l.MinimumLevel || 0,
            available: l.Available || 0,
          })),
        });
      }
      if (!items || items.length < 200) return out;
    }
  }

  // Write one SKU's dropship pad to the program's source of truth (the
  // DropshipPad extended property). qty null = remove the SKU from the
  // program. Field spelling "ProperyName" is the API's own.
  async setDropshipPad(sku, qty) {
    const found = await this.call('Inventory/GetStockItemIdsBySKU', { request: { SKUS: [sku] } });
    const hit = ((found && found.Items) || [])[0];
    if (!hit || !hit.StockItemId) throw new LinnworksError(`${sku} is not in Linnworks inventory.`);
    const id = hit.StockItemId;
    const rows = await this.call(
      `Inventory/GetInventoryItemExtendedProperties?inventoryItemId=${encodeURIComponent(id)}`,
      undefined, { method: 'GET' }
    );
    const row = (rows || []).find(r => (r.ProperyName || r.PropertyName) === DS_PAD_PROP);
    if (qty === null) {
      if (row) {
        await this.call('Inventory/DeleteInventoryItemExtendedProperties', {
          inventoryItemId: id,
          inventoryItemExtendedPropertyIds: [row.pkRowId],
        });
      }
      return;
    }
    const prop = {
      pkRowId: row ? row.pkRowId : crypto.randomUUID(),
      fkStockItemId: id,
      ProperyName: DS_PAD_PROP,
      PropertyValue: String(qty),
      PropertyType: 'Attribute',
    };
    if (row) {
      if (row.PropertyValue === String(qty)) return; // already right
      await this.call('Inventory/UpdateInventoryItemExtendedProperties', {
        inventoryItemExtendedProperties: [prop],
      });
    } else {
      await this.call('Inventory/CreateInventoryItemExtendedProperties', {
        inventoryItemExtendedProperties: [prop],
      });
    }
  }

  // Channel integrations (Walmart / eBay / Temu…): id + source + subsource.
  // The objects are property bags; unwrap PropertyValue where present.
  async getMappingChannels() {
    const raw = await this.call('Inventory/GetChannels', undefined, { method: 'GET' });
    const val = (v) => (v && typeof v === 'object' && 'PropertyValue' in v) ? v.PropertyValue : v;
    return (raw || []).map(c => ({
      id: Number(val(c.PkChannelId)) || 0,
      source: String(val(c.Source) || ''),
      subSource: String(val(c.SubSource) || ''),
    })).filter(c => c.id && c.source);
  }

  // The channel's SCANNED listing catalog — the same feed Linnworks' own
  // mapping screen uses, unlinked listings included. Paged until dry.
  async getChannelItems(channelId, source, subSource) {
    const out = [];
    const seen = new Set(); // the server caps pages at its own size (50 seen
    // live, whatever EntriesPerPage asks for) - so a short page is NOT the
    // last page. Page until empty, dedupe in case the cursor is ignored.
    const PAGE = 200;
    for (let page = 1; page <= 200; page++) {
      const rows = await this.call('ChannelMapping/GetChannelItems', {
        channelOptions: {
          ChannelId: channelId,
          Source: source,
          SubSource: subSource,
          Page: page, // NOT PageNumber - that spelling is silently ignored
          EntriesPerPage: PAGE,
        },
      });
      if (!rows || !rows.length) break;
      let fresh = 0;
      for (const r of rows) {
        const key = `${r.ChannelSKURowId || ''}|${r.SKU || ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        fresh += 1;
        out.push({
          sku: r.SKU || '',
          title: r.Title || '',
          qty: Number(r.Quantity) || 0, // listed qty on the channel
          // the channel scan's own listing price where the feed carries one
          // (field name varies by channel; 0 = the feed didn't say)
          price: (() => {
            const p = Number(r.Price ?? r.SalePrice ?? r.RetailPrice ?? r.ListPrice);
            return Number.isFinite(p) && p > 0 ? Math.round(p * 100) / 100 : 0;
          })(),
          wfs: !!r.WFS,
          linked: !!r.IsLinked,
          linkedItemId: r.LinkedItemId && r.LinkedItemId !== '00000000-0000-0000-0000-000000000000' ? r.LinkedItemId : '',
          rowId: r.ChannelSKURowId && r.ChannelSKURowId !== '00000000-0000-0000-0000-000000000000' ? r.ChannelSKURowId : '',
          ignoreSync: !!r.IgnoreSync,
          // the marketplace's own listing id (eBay item number / Walmart
          // item id) — the create call binds the listing with it
          channelRefId: r.ChannelReferenceId || r.ItemNumber || '',
        });
      }
      if (!fresh) break; // page cursor ignored - nothing new, stop
    }
    return out;
  }

  // Create a channel-SKU → stock-item link. Orders/UpdateLinkItem is the
  // route that actually works (verified live 2026-08-08): the documented
  // CreateInventoryItemChannelSKUs 500s "Could not update channel mappings"
  // for eBay and only sometimes lands. pkStockId zeroed = create-by-key
  // (source + subSource + channelSKU).
  async linkChannelSku(channelSku, source, subSource, stockItemId) {
    await this.call('Orders/UpdateLinkItem', {
      pkStockId: '00000000-0000-0000-0000-000000000000',
      pkStockItemId: stockItemId,
      source,
      subSource,
      channelSKU: channelSku,
    });
  }

  async unlinkChannelSku(channelSkuRowId) {
    await this.call('Inventory/DeleteInventoryItemChannelSKUs', {
      inventoryItemChannelSKUIds: [channelSkuRowId],
    });
  }

  // Resolve a SKU to its stock item GUID (exact ItemNumber match, case-blind).
  // Substitution routing needs this: rows store the substitute as a SKU string
  // but availability reads (Stock/GetStockLevel) are keyed by stock item id.
  async findStockItemIdBySku(sku) {
    const wanted = String(sku || '').trim().toLowerCase();
    if (!wanted) return null;
    let items;
    try {
      items = await this.call('Stock/GetStockItemsFull', {
        keyword: String(sku).trim(),
        loadCompositeParents: true,
        loadVariationParents: false,
        entriesPerPage: 50,
        pageNumber: 1,
        dataRequirements: ['StockLevels'],
        searchTypes: ['SKU'],
      });
    } catch (e) {
      // an unknown keyword is a 400 ("No items found with given filter"),
      // not an empty list - that is a miss, not an error
      if (/no items found/i.test(e.message || '')) return null;
      throw e;
    }
    const hit = (items || []).find(it => String(it.ItemNumber || '').trim().toLowerCase() === wanted);
    return hit ? hit.StockItemId : null;
  }

  // Physical StockLevel for one stock item at one location (what despatch
  // deducts from - it floors at zero, so reversals must know the pre-level).
  async getLevelAt(stockItemId, locationId) {
    const levels = await this.call(`Stock/GetStockLevel?stockItemId=${encodeURIComponent(stockItemId)}`, undefined, { method: 'GET' });
    const row = (levels || []).find(l => l.Location && l.Location.StockLocationId === locationId);
    return row ? (row.StockLevel || 0) : 0;
  }

  // Available (StockLevel - InOrders) for one stock item at one location.
  async getAvailableAt(stockItemId, locationId) {
    const levels = await this.call(`Stock/GetStockLevel?stockItemId=${encodeURIComponent(stockItemId)}`, undefined, { method: 'GET' });
    const row = (levels || []).find(l => l.Location && l.Location.StockLocationId === locationId);
    return row ? (row.Available || 0) : 0;
  }

  // Set an absolute stock level for one SKU at one location.
  // Returns { stockLevel, inOrders, available } from Linnworks' response.
  async setStockLevel(sku, locationId, level, meta) {
    const res = await this.call('Stock/SetStockLevel', {
      stockLevels: [{ SKU: sku, LocationId: locationId, Level: level }],
      changeSource: 'Capture Station stock page',
    });
    const row = (res || [])[0] || {};
    emitStockLog({
      kind: 'set', locationId, changeSource: 'Capture Station stock page', meta: meta || {},
      entries: [{ sku, delta: null, after: Number.isFinite(Number(row.StockLevel)) ? Number(row.StockLevel) : level, set: level }],
    });
    return {
      stockLevel: row.StockLevel ?? level,
      inOrders: row.InOrders ?? 0,
      available: row.Available ?? Math.max(0, level - (row.InOrders || 0)),
    };
  }

  // Upload a local image file to Linnworks' uploader, then attach it to a
  // stock item. Verified flow: Uploader/UploadFile -> FileId ->
  // Inventory/UploadImagesToInventoryItem.
  async addItemImage(stockItemId, fileBuffer, fileName, mimeType) {
    if (!this.session) await this.auth();
    await this.throttle();
    const form = new FormData();
    form.append('file', new Blob([fileBuffer], { type: mimeType || 'application/octet-stream' }), fileName || 'image.png');
    const res = await fetch(`${this.session.server}/api/Uploader/UploadFile?type=Image&expiredInHours=24`, {
      method: 'POST',
      headers: { Authorization: this.session.token },
      body: form,
    });
    const body = await res.text();
    if (!res.ok) {
      throw new LinnworksError(`UploadFile failed (${res.status}): ${trim(body)}`, { status: res.status, endpoint: 'Uploader/UploadFile' });
    }
    const up = JSON.parse(body);
    const fileId = ((Array.isArray(up) ? up[0] : up) || {}).FileId;
    if (!fileId) throw new LinnworksError('UploadFile returned no FileId');
    await this.call('Inventory/UploadImagesToInventoryItem', { inventoryItemId: stockItemId, imageIds: [fileId] });
    // the fresh image becomes MAIN so it REPLACES what the grid shows
    // (best effort — the upload itself already succeeded)
    try {
      const imgs = await this.call(`Inventory/GetInventoryItemImages?inventoryItemId=${encodeURIComponent(stockItemId)}`, undefined, { method: 'GET' });
      const newest = (imgs || [])[imgs.length - 1];
      if (newest && newest.pkRowId && !newest.IsMain) {
        await this.call('Inventory/SetInventoryItemImageAsMain', { inventoryItemId: stockItemId, mainImageId: newest.pkRowId });
      }
    } catch { /* main-flag is cosmetic; the image is attached either way */ }
    return { fileId };
  }

  // Attach an image by URL: Linnworks downloads it itself (handy for reusing
  // an existing listing's image). Some deployments expect a `request` wrapper.
  async addItemImageByUrl(sku, stockItemId, imageUrl) {
    // IsMain: the added image replaces what the grid shows (owner request
    // 2026-08-11 — adding without replacing looked like nothing happened)
    const payload = { ItemNumber: sku, StockItemId: stockItemId, ImageUrl: imageUrl, IsMain: true };
    try {
      return await this.call('Inventory/AddImageToInventoryItem', payload);
    } catch {
      return this.call('Inventory/AddImageToInventoryItem', { request: payload });
    }
  }

  // Find a PROCESSED order by its channel reference (for returns): search,
  // then pull the full order for its item lines.
  // opts.light: skip the per-order items fetch (the sync's already-processed
  // reconfirmation only needs existence + the processed date)
  async findProcessedOrder(reference, opts) {
    const search = await this.call('ProcessedOrders/SearchProcessedOrders', {
      request: {
        SearchTerm: String(reference),
        DateField: 'processed',
        FromDate: '2000-01-01T00:00:00Z',
        ToDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        PageNumber: 1,
        ResultsPerPage: 20,
      },
    });
    const rows = (search && search.ProcessedOrders && search.ProcessedOrders.Data) || [];
    const hit = rows.find(o => String(o.cShortOrderId || o.ReferenceNum || '').trim() === String(reference).trim()) || rows[0];
    if (!hit) return null;
    const out = {
      orderId: hit.pkOrderID,
      numOrderId: hit.nOrderId,
      reference: String(reference),
      source: hit.Source || '',
      customer: hit.cFullName || '',
      processedOn: hit.dProcessedOn || '',
      tracking: hit.PostalTrackingNumber || '',
      items: [],
    };
    if (opts && opts.light) return out;
    try {
      const full = await this.call('Orders/GetOrdersById', { pkOrderIds: [hit.pkOrderID] });
      const order = (full || [])[0];
      out.items = ((order && order.Items) || []).filter(it => !it.IsService).map(it => ({
        sku: it.SKU || it.ItemNumber || '',
        channelSku: it.ItemNumber || '', // the marketplace listing SKU (Walmart's)
        title: it.Title || '',
        quantity: it.Quantity || 1,
        // sold price per unit for the returns sheet: PricePerUnit when the
        // channel provides it, otherwise the line total divided down
        price: Math.round(((Number(it.PricePerUnit) > 0
          ? Number(it.PricePerUnit)
          : (Number(it.CostIncTax) || 0) / (it.Quantity || 1))) * 100) / 100,
      }));
    } catch { /* items stay empty; the UI lets the user pick the SKU */ }
    return out;
  }

  // Ship tab (owner 2026-10-19): one order by its channel reference, open
  // or already processed, with the ship-to address split into fields and
  // the order's value — everything a UPS label needs. Open orders are
  // looked up at each of the station's locations in turn (Linnworks only
  // searches "Default" without one — the dropship location holds orders
  // too); a processed order is read in full by id.
  async findOrderForLabel(reference, fulfilmentCenters) {
    const ref = String(reference || '').trim();
    if (!ref) return null;
    const centers = [...new Set((fulfilmentCenters || []).filter(Boolean))];
    for (const fc of centers.length ? centers : ['00000000-0000-0000-0000-000000000000']) {
      const open = await this.call('Orders/GetOpenOrders', {
        entriesPerPage: 10,
        pageNumber: 1,
        fulfilmentCenter: fc,
        filters: { TextFields: [{ FieldCode: 'GENERAL_INFO_REFERENCE_NUMBER', Type: 'Equal', Text: ref }] },
      });
      const hit = ((open && open.Data) || []).find(o => o.GeneralInfo && String(o.GeneralInfo.ReferenceNum).trim() === ref);
      if (hit) return labelOrder(hit, 'open', ref);
    }
    const done = await this.findProcessedOrder(ref, { light: true });
    if (!done || !done.orderId) return null;
    const full = await this.call('Orders/GetOrdersById', { pkOrderIds: [done.orderId] });
    const order = (full || [])[0];
    if (!order) return null;
    const out = labelOrder(order, 'processed', ref);
    out.processedOn = dayOf(done.processedOn);
    if (!out.tracking) out.tracking = String(done.tracking || '').trim();
    return out;
  }

  // Sales page: every processed-order item line in a date window.
  // Verified against apidocs.linnworks.net: SearchProcessedOrders takes a
  // `request` wrapper (SearchTerm, DateField 'processed', FromDate/ToDate,
  // PageNumber, ResultsPerPage) and returns paged HEADERS only (pkOrderID,
  // Source, dProcessedOn, TotalPages, no item lines) — the per-item SKU /
  // Quantity / CostIncTax come from Orders/GetOrdersById, batched.
  // Both endpoints are heavy (150/min); the shared throttle spaces the calls.
  async listProcessedLines(fromIso, toIso, onProgress) {
    const headers = [];
    const tell = (p) => { if (typeof onProgress === 'function') { try { onProgress(p); } catch { /* progress is cosmetic */ } } };
    for (let page = 1; ; page++) {
      tell({ stage: 'pages', page, pages: 0 });
      const data = await this.call('ProcessedOrders/SearchProcessedOrders', {
        request: {
          SearchTerm: '',
          DateField: 'processed',
          FromDate: fromIso,
          ToDate: toIso,
          PageNumber: page,
          ResultsPerPage: 200,
        },
      });
      const po = (data && data.ProcessedOrders) || {};
      const hits = po.Data || [];
      for (const o of hits) {
        headers.push({
          orderId: o.pkOrderID,
          source: o.Source || '',
          processedOn: o.dProcessedOn || '',
          reference: o.cReferenceNum || o.ReferenceNum || '', // marketplace order number (stock history's SOLD rows)
        });
      }
      tell({ stage: 'pages', page, pages: po.TotalPages || 1, orders: headers.length });
      if (!hits.length || page >= (po.TotalPages || 1)) break;
    }
    return this.linesForOrders(headers, onProgress);
  }

  // Item lines for known processed-order headers ({ orderId, source,
  // processedOn }), 50 orders per GetOrdersById call
  async linesForOrders(headers, onProgress) {
    const headById = new Map(headers.map(h => [h.orderId, h]));
    const lines = [];
    for (let i = 0; i < headers.length; i += 50) {
      if (typeof onProgress === 'function') {
        try { onProgress({ stage: 'orders', done: i, orders: headers.length }); } catch { /* cosmetic */ }
      }
      const ids = headers.slice(i, i + 50).map(h => h.orderId);
      const full = await this.call('Orders/GetOrdersById', { pkOrderIds: ids });
      for (const order of full || []) {
        const head = headById.get(order.OrderId) || {};
        const source = head.source || (order.GeneralInfo ? order.GeneralInfo.Source : '') || '';
        // which location despatched it (drives dropship-velocity stats).
        // Verified live 2026-08-08: the REAL field is FulfilmentLocationId —
        // the old FulfilledLocationId guesses never existed, so every order
        // read as zero-GUID and dropship velocity counted nothing.
        const locationId = order.FulfilmentLocationId
          || order.FulfilledLocationId || order.FulfilledLocation
          || (order.GeneralInfo && order.GeneralInfo.Location) || '';
        // the order's own rate where it is not in dollars (owner 2026-12-21)
        const fx = rateOf(order.TotalsInfo);
        for (const it of order.Items || []) {
          if (it.IsService) continue;
          const qty = it.Quantity || 1;
          lines.push({
            orderId: order.OrderId,
            source,
            locationId,
            processedOn: head.processedOn || '',
            reference: head.reference || (order.GeneralInfo && order.GeneralInfo.ReferenceNum) || '',
            // the Capture history shows every order, captured or not
            tracking: (order.ShippingInfo && order.ShippingInfo.TrackingNumber) || '',
            carrier: (order.ShippingInfo && (order.ShippingInfo.Vendor || order.ShippingInfo.PostalServiceName)) || '',
            receivedOn: (order.GeneralInfo && order.GeneralInfo.ReceivedDate) || '',
            sku: it.SKU || it.ItemNumber || '',
            channelSku: it.ChannelSKU || '',
            // not linked to a stock item: SKU falls back to Linnworks' line
            // ItemNumber (often just "1"), so readers show the channel SKU
            // (either id field may carry the stock item on processed orders)
            unmapped: ![it.ItemId, it.StockItemId].some(v => v && !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(String(v))),
            title: it.Title || '',
            qty,
            // line revenue BEFORE sales tax (owner 2026-09-25: the tax-inclusive
            // total made every state's tax look like a new selling price).
            // Linnworks carries the ex-tax line total
            // as Cost; failing that, the inc-tax total minus its Tax; failing
            // that, the unit price times quantity.
            // and in dollars: a Mexico order's line is in pesos
            revenue: toUsd(lineExTax(it, qty), fx) ?? 0,
            // a composite line's children: the items its sale really took
            // from the shelf (owner 2026-10-14) — readers credit their
            // pace from this, never as lines of their own
            children: (it.CompositeSubItems || []).map(c => ({ sku: c.SKU || c.ItemNumber || '', qty: (c.Quantity || 1) })).filter(c => c.sku),
          });
        }
      }
    }
    return lines;
  }

  // Headers only — order id + processed date, no per-order detail fetch —
  // cheap enough to page a whole year for the Overview's history curve.
  // Linnworks' own rate for each order, by order id: how many of the order's
  // currency make a dollar (1 for a dollar order). Fifty orders a call.
  async orderRates(orderIds) {
    const out = new Map();
    const ids = [...new Set((orderIds || []).filter(Boolean))];
    for (let i = 0; i < ids.length; i += 50) {
      const full = await this.call('Orders/GetOrdersById', { pkOrderIds: ids.slice(i, i + 50) });
      for (const o of full || []) { const r = rateOf(o.TotalsInfo); if (o.OrderId && r > 0) out.set(o.OrderId, r); }
    }
    return out;
  }

  // Linnworks' rate table, { MXN: 19.96, … }: the stand-in where an order
  // carries no rate of its own. Kept twelve hours; {} when it cannot be read.
  async fxTable() {
    const c = LinnworksClient.fx || (LinnworksClient.fx = { at: 0, rates: null });
    if (c.rates && Date.now() - c.at < 12 * 3600 * 1000) return c.rates;
    try {
      const rows = await this.call('Settings/GetCurrencyConversionRates?getCurrenciesFromOrders=false&currency=', undefined, { method: 'GET' });
      const rates = {};
      for (const r of rows || []) if (r && r.Currency && Number(r.ConversionRate) > 0) rates[String(r.Currency).toUpperCase()] = Number(r.ConversionRate);
      c.rates = rates; c.at = Date.now();
      return rates;
    } catch { return c.rates || {}; }
  }

  async listProcessedHeaders(fromIso, toIso) {
    const out = [];
    for (let page = 1; ; page++) {
      const data = await this.call('ProcessedOrders/SearchProcessedOrders', {
        request: {
          SearchTerm: '', DateField: 'processed', FromDate: fromIso, ToDate: toIso,
          PageNumber: page, ResultsPerPage: 200,
        },
      });
      const po = (data && data.ProcessedOrders) || {};
      for (const o of po.Data || []) {
        out.push({
          orderId: o.pkOrderID,
          processedOn: o.dProcessedOn || '',
          // the day the ORDER ARRIVED — what "orders that day" actually means
          receivedOn: o.dReceivedDate || o.dReceievedDate || '',
          source: o.Source || '',
          totalCharge: Number(o.fTotalCharge ?? o.TotalCharge) || 0,
          netCharge: orderNetCharge(o.fTotalCharge ?? o.TotalCharge, o.fTax ?? o.Tax),
          // totalCharge and netCharge are in THIS currency until
          // orderfx.headsToUsd turns them into dollars (the search row has
          // the currency but not the rate)
          currency: String(o.cCurrency || ''),
        });
      }
      if (!(po.Data || []).length || page >= (po.TotalPages || 1)) break;
    }
    return out;
  }

  // Set the minimum (reorder alert) level for one stock item at one location.
  // Verified: POST Stock/UpdateStockMinimumLevel { stockItemId, locationId,
  // minimumLevel } returns 204 No Content.
  async setStockMinimumLevel(stockItemId, locationId, minimumLevel) {
    return this.call('Stock/UpdateStockMinimumLevel', { stockItemId, locationId, minimumLevel });
  }

  // Bulk SKU -> StockItemId (one call). Unknown SKUs are simply absent.
  async getStockItemIdsBySkus(skus) {
    const data = await this.call('Inventory/GetStockItemIdsBySKU', { request: { SKUS: skus } });
    const map = new Map();
    for (const it of (data && data.Items) || []) {
      if (it.SKU && it.StockItemId) map.set(String(it.SKU).toUpperCase(), it.StockItemId);
    }
    return map;
  }

  // Channel SKUs linked to a stock item (what Channel Mapping points here).
  async getChannelSkus(stockItemId) {
    const data = await this.call(`Inventory/GetInventoryItemChannelSKUs?inventoryItemId=${encodeURIComponent(stockItemId)}`, undefined, { method: 'GET' });
    return (data || []).map(c => ({
      sku: c.SKU || '',
      source: c.Source || '',
      subSource: c.SubSource || '',
      listedQuantity: c.ListedQuantity ?? null,
      ignoreSync: !!c.IgnoreSync,
      refId: String(c.ChannelReferenceId || c.ChannelReferenceID || '').trim(), // eBay item number etc.
      // the link record's own id: Unlink needs it, and a link made before
      // Linnworks downloaded the listing has it nowhere else
      rowId: c.ChannelSKURowId && c.ChannelSKURowId !== '00000000-0000-0000-0000-000000000000' ? String(c.ChannelSKURowId) : '',
    }));
  }

  // Channel prices stored in Linnworks for a stock item (Listing Descriptions:
  // one row per Source/SubSource; a row with an empty SubSource is that
  // channel's default price). These are what Linnworks pushes to channels —
  // NOT read back from the marketplace.
  async getChannelPrices(stockItemId) {
    const data = await this.call(`Inventory/GetInventoryItemPrices?inventoryItemId=${encodeURIComponent(stockItemId)}`, undefined, { method: 'GET' });
    return (data || []).map(p => ({
      source: p.Source || '',
      subSource: p.SubSource || '',
      price: Number(p.Price),
    })).filter(p => Number.isFinite(p.price));
  }

  // Set the Linnworks channel price for one Source/SubSource: the price
  // Linnworks pushes to that marketplace (the Pricing tab, eBay and Temu).
  // Updates the existing row; with no exact row, the channel's default row
  // (empty SubSource); with neither, adds one. Brought back from v1.32.156.
  // A new row goes to Inventory/CreateInventoryItemPrices with its own row id
  // (owner 2026-12-15: the first price ever typed for a SKU failed with a 404,
  // "AddInventoryItemPrices" is not a Linnworks call).
  async setChannelPrice(stockItemId, source, subSource, price) {
    const rows = await this.call(`Inventory/GetInventoryItemPrices?inventoryItemId=${encodeURIComponent(stockItemId)}`, undefined, { method: 'GET' }) || [];
    const same = (a, b) => String(a || '').trim().toUpperCase() === String(b || '').trim().toUpperCase();
    const hit = rows.find(p => same(p.Source, source) && same(p.SubSource, subSource))
      || rows.find(p => same(p.Source, source) && !String(p.SubSource || '').trim());
    if (hit) {
      const was = Number(hit.Price);
      hit.Price = Number(price);
      await this.call('Inventory/UpdateInventoryItemPrices', { inventoryItemPrices: [hit] });
      return { updated: true, was: Number.isFinite(was) ? was : null };
    }
    await this.call('Inventory/CreateInventoryItemPrices', {
      inventoryItemPrices: [{
        pkRowId: crypto.randomUUID(),
        StockItemId: stockItemId,
        Source: source,
        SubSource: subSource || '',
        Price: Number(price),
        Tag: '',
      }],
    });
    return { created: true, was: null };
  }

  // Adjust stock levels by a delta per SKU at one location (negative = deduct).
  async changeStockLevels(entries, locationId, changeSource, meta) {
    const res = await this.call('Stock/UpdateStockLevelsBySKU', {
      stockLevels: entries.map(e => ({ SKU: e.sku, LocationId: locationId, Level: e.delta })),
      changeSource: changeSource || 'Capture Station',
    });
    const after = levelsBySku(res);
    emitStockLog({
      kind: 'delta', locationId, changeSource: changeSource || 'Capture Station', meta: meta || {},
      entries: entries.map(e => ({ sku: e.sku, delta: Number(e.delta) || 0, after: after.has(String(e.sku).toUpperCase()) ? after.get(String(e.sku).toUpperCase()) : null })),
    });
    return res;
  }

  // Unpark orders: parked status is order tag 7; a null tag clears it.
  async unparkOrders(orderIds) {
    return this.call('Orders/ChangeOrderTag', { orderIds, tag: null });
  }

  async moveOrdersToLocation(orderIds, locationId) {
    return this.call('Orders/MoveToLocation', { orderIds, pkStockLocationId: locationId });
  }

  // Add orders the way a channel would (wmmissed.js: a Walmart order that
  // shipped before Linnworks imported it). Verified 2026-12-04: POST
  // Orders/CreateOrders { orders: [ChannelOrder], location: <location name> }
  // answers the new orders' ids, in the order sent. The source WALMART is
  // kept for Linnworks' own Walmart connection and is refused with a 400.
  async createOrders(orders, locationName) {
    const made = await this.call('Orders/CreateOrders', { orders, location: locationName });
    return (Array.isArray(made) ? made : made ? [made] : []).map(String);
  }

  // every OPEN order at one location under a channel reference (a split
  // order, or the same order added twice, answers more than one)
  async openOrdersByReference(reference, fulfilmentCenter) {
    const ref = String(reference || '').trim();
    const data = await this.call('Orders/GetOpenOrders', {
      entriesPerPage: 20,
      pageNumber: 1,
      fulfilmentCenter: fulfilmentCenter || '00000000-0000-0000-0000-000000000000',
      filters: { TextFields: [{ FieldCode: 'GENERAL_INFO_REFERENCE_NUMBER', Type: 'Equal', Text: ref }] },
    });
    return ((data && data.Data) || [])
      .filter(o => o.GeneralInfo && String(o.GeneralInfo.ReferenceNum).trim() === ref)
      .map(o => ({ orderId: o.OrderId, numOrderId: Number(o.NumOrderId) || 0, source: String(o.GeneralInfo.Source || '') }));
  }

  // one order, open or processed, exactly as Linnworks holds it
  async getOrderRaw(orderId) {
    const full = await this.call('Orders/GetOrdersById', { pkOrderIds: [orderId] });
    return (full || [])[0] || null;
  }

  // removes an OPEN order outright (no cancellation is recorded)
  async deleteOrder(orderId) {
    return this.call('Orders/DeleteOrder', { orderId });
  }

  // Customers (owner 2026-12-14): full orders with their buyer, for the
  // large-order rule and a customer's history. GetOrdersById, 50 a call.
  // [{ orderId, reference, source, day, units, buyer: { name, company, email,
  //   phone, address }, lines: [{ sku, qty, price }] }]
  async ordersWithBuyer(orderIds) {
    const out = [];
    const ids = [...new Set((orderIds || []).filter(Boolean))];
    for (let i = 0; i < ids.length; i += 50) {
      const full = await this.call('Orders/GetOrdersById', { pkOrderIds: ids.slice(i, i + 50) });
      for (const o of full || []) out.push(buyerOrder(o));
    }
    return out;
  }

  // processed order ids whose search hits `term` (a buyer's email or name),
  // any age, newest first; the caller checks each order's buyer itself
  async searchProcessedIds(term, max = 200) {
    const ids = [];
    for (let page = 1; page <= Math.ceil(max / 100); page++) {
      const data = await this.call('ProcessedOrders/SearchProcessedOrders', {
        request: {
          SearchTerm: String(term), DateField: 'processed', FromDate: '2000-01-01T00:00:00Z',
          ToDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(), PageNumber: page, ResultsPerPage: 100,
        },
      });
      const po = (data && data.ProcessedOrders) || {};
      for (const o of po.Data || []) if (o.pkOrderID) ids.push(o.pkOrderID);
      if (!(po.Data || []).length || page >= (po.TotalPages || 1)) break;
    }
    return ids.slice(0, max);
  }

  // processed orders whose references hold `term`:
  // [{ orderId, numOrderId, source, refs: [reference, secondary, external] }]
  async searchProcessedRefs(term) {
    const data = await this.call('ProcessedOrders/SearchProcessedOrders', {
      request: {
        SearchTerm: String(term), DateField: 'processed', FromDate: '2000-01-01T00:00:00Z',
        ToDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(), PageNumber: 1, ResultsPerPage: 20,
      },
    });
    return ((data && data.ProcessedOrders && data.ProcessedOrders.Data) || []).map(o => ({
      orderId: o.pkOrderID,
      numOrderId: o.nOrderId,
      source: o.Source || '',
      refs: [o.ReferenceNum, o.SecondaryReference, o.ExternalReference].map(v => String(v || '').trim()).filter(Boolean),
    }));
  }

  // every reference (channel, secondary, external) on the orders processed
  // since `fromIso`, as a Set
  async processedRefsSince(fromIso) {
    const refs = new Set();
    const toIso = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    for (let page = 1; page <= 400; page++) {
      const data = await this.call('ProcessedOrders/SearchProcessedOrders', {
        request: { SearchTerm: '', DateField: 'processed', FromDate: fromIso, ToDate: toIso, PageNumber: page, ResultsPerPage: 200 },
      });
      const po = (data && data.ProcessedOrders) || {};
      for (const o of po.Data || []) {
        for (const v of [o.ReferenceNum, o.SecondaryReference, o.ExternalReference]) {
          const k = String(v || '').trim();
          if (k) refs.add(k);
        }
      }
      if (!(po.Data || []).length || page >= (po.TotalPages || 1)) break;
    }
    return refs;
  }

  // Create a bare stock item. Verified: POST Inventory/AddInventoryItem with
  // { inventoryItem: StockItem } returns 204 No Content, so the StockItemId
  // GUID is generated client-side and returned for follow-up calls.
  // MinimumLevel null = the account's default; TaxRate -1 = country rate.
  async createInventoryItem({ sku, title, barcode, retailPrice, purchasePrice }) {
    const stockItemId = globalThis.crypto.randomUUID();
    await this.call('Inventory/AddInventoryItem', {
      inventoryItem: {
        StockItemId: stockItemId,
        ItemNumber: sku,
        ItemTitle: title,
        BarcodeNumber: barcode || '',
        RetailPrice: Number(retailPrice) || 0,
        PurchasePrice: Number(purchasePrice) || 0,
        MinimumLevel: null,
        TaxRate: -1,
      },
    });
    return { stockItemId };
  }

  // Shipping methods ("postal services") for the carrier -> method mapping
  // in Settings. [{ id, name, vendor }]
  async getPostalServices() {
    const data = await this.call('PostalServices/GetPostalServices', {});
    return (Array.isArray(data) ? data : [])
      .map(p => ({
        id: p.pkPostalServiceId || p.id || '',
        name: p.PostalServiceName || '',
        vendor: p.Vendor || '',
      }))
      .filter(p => p.id && p.name)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getLocations() {
    let data;
    try {
      data = await this.call('Inventory/GetStockLocations', undefined, { method: 'GET' });
    } catch (e) {
      // some deployments only accept POST here
      data = await this.call('Inventory/GetStockLocations', {});
    }
    return (data || []).map(l => ({
      id: l.StockLocationId,
      name: l.LocationName,
    }));
  }
}

function serialType(value) {
  return /^\d{15}$/.test(value) ? 'IMEI' : 'SerialNumber';
}

function trim(s) {
  return String(s || '').replace(/\s+/g, ' ').slice(0, 300);
}

module.exports = { LinnworksClient, LinnworksError, serialType, setStockLogHook };
