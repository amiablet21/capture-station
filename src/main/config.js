'use strict';
// Config stored in userData/config.json. Credentials never hardcoded.
// Linnworks API credentials are encrypted at rest with the OS user's key
// (Electron safeStorage / Windows DPAPI): config.json holds `linnworksEnc`
// and is useless if copied to another machine or user account.
const { app, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const SECRET_FIELDS = ['applicationId', 'applicationSecret', 'token'];

function encryptCreds(linnworks) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    const secrets = {};
    for (const f of SECRET_FIELDS) secrets[f] = linnworks[f] || '';
    return safeStorage.encryptString(JSON.stringify(secrets)).toString('base64');
  } catch {
    return null;
  }
}

// the UPS client IDs and secrets ride the same OS-key encryption, one
// blob for both accounts (upsEnc)
function encryptUps(ups) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    const secrets = ((ups && ups.accounts) || []).map(a => ({ clientId: a.clientId || '', clientSecret: a.clientSecret || '' }));
    return safeStorage.encryptString(JSON.stringify(secrets)).toString('base64');
  } catch {
    return null;
  }
}

// the office-server sign-in token (serverLinkEnc)
function encryptLink(l) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    return safeStorage.encryptString(JSON.stringify({ token: (l && l.token) || '' })).toString('base64');
  } catch {
    return null;
  }
}

// the Walmart key pair too (walmartEnc)
function encryptWalmart(w) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    return safeStorage.encryptString(JSON.stringify({ clientId: (w && w.clientId) || '', clientSecret: (w && w.clientSecret) || '' })).toString('base64');
  } catch {
    return null;
  }
}

// the manifest emails' webhook and its password (manifestEnc)
function encryptManifest(m) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    return safeStorage.encryptString(JSON.stringify({ webhookUrl: (m && m.webhookUrl) || '', token: (m && m.token) || '' })).toString('base64');
  } catch {
    return null;
  }
}

// Grok Bot's listing webhook and its key (grokBotEnc)
function encryptGrokBot(g) {
  try {
    if (!safeStorage.isEncryptionAvailable()) return null;
    return safeStorage.encryptString(JSON.stringify({ webhookUrl: (g && g.webhookUrl) || '', webhookKey: (g && g.webhookKey) || '' })).toString('base64');
  } catch {
    return null;
  }
}

function decryptCreds(b64) {
  try {
    return JSON.parse(safeStorage.decryptString(Buffer.from(b64, 'base64')));
  } catch {
    return null;
  }
}

const DEFAULTS = {
  // Order-number patterns, tested against trimmed clipboard text (full match).
  orderPatterns: [
    // Exactly 15 digits: a partial highlight (14 digits or fewer) must NOT match,
    // otherwise a clipped Ctrl+C creates a bogus order that fails at sync time.
    { channel: 'walmart', pattern: '^\\d{15}$' },
    { channel: 'ebay', pattern: '^\\d{2}-\\d{5}-\\d{5}$' },
    { channel: 'temu', pattern: '^PO-\\d{3}-\\d{5,}$' },
  ],
  trackingPatterns: [
    { carrier: 'UPS', pattern: '^1Z[A-HJ-NP-Z0-9]{16}$' },
    { carrier: 'USPS', pattern: '^9[2345]\\d{20,24}$' },
    { carrier: 'FedEx', pattern: '^\\d{12}$|^\\d{15}$|^\\d{20,22}$' },
  ],
  serialPatterns: [
    { type: 'IMEI', pattern: '^\\d{15}$' },
    { type: 'Serial', pattern: '^[A-Za-z0-9\\-/\\.]{6,30}$' },
  ],
  linnworks: {
    applicationId: '',
    applicationSecret: '',
    token: '',
    locationId: '',
    locationName: '',
  },
  dryRun: true,
  // Carrier (as detected from the tracking number) -> Linnworks shipping
  // method set on the order at Process: { UPS: { id, name }, ... }. The
  // marketplace learns the carrier from the method, so labels bought outside
  // Walmart/Temu need the right one or the despatch never shows there.
  carrierServices: {},
  // Route open orders the primary location can't cover to a fallback
  // (dropship) location; move them back when the primary is replenished.
  stockRouting: { enabled: false, fallbackLocationId: '', fallbackLocationName: '' },
  // Condition views on the Stock page: filter chips matching SKU or title
  // against a regex. Word-boundary guards keep USED from matching UNUSED.
  // tint = muted badge palette for the active chip (blue/yellow/red).
  stockViews: [
    { label: 'Open Box', pattern: 'OPEN[\\s-]?BOX', tint: 'blue' },
    { label: 'Used', pattern: '(^|[^A-Za-z])USED($|[^A-Za-z])', tint: 'yellow' },
    { label: 'Scrap', pattern: '(^|[^A-Za-z])SCRAP($|[^A-Za-z])', tint: 'red' },
  ],
  // SHA-256 hex of the Settings PIN; empty = no PIN required.
  settingsPinHash: '',
  // Capture-only: hide all Linnworks sync UI; the station just records and
  // mirrors today's rows to a CSV after every change.
  captureOnly: true,
  // Per-install page flags. Capture is always on; capture-only mode overrides
  // all of these and shows Capture alone. (Receiving lives inside the Stock
  // page; the third tab is Returns.)
  // (Recovery is opt-in too and needs Returns, since it reads the Returns log.)
  // (Profit is the Profit screen inside Recovery: on unless unticked, owner 2026-12-04.)
  // (overviewSales is the revenue card on the Overview: off unless ticked, owner 2026-12-21.)
  // (Overview is off unless ticked, owner 2026-12-21; overviewOffDone marks that
  // the one-time untick below has been applied on this computer. Customers the
  // same, owner 2026-12-22, customersOffDone.)
  pages: { overview: false, overviewSales: false, stock: true, history: true, returns: false, wholesale: false, cost: false, recovery: false, profit: true, ship: false, hubx: false, customers: false },
  overviewOffDone: false,
  customersOffDone: false,
  // Ship tab (owner 2026-10-19): UPS labels on either company's account.
  // Each account is its own UPS developer app (client ID + secret) billed to
  // its shipper number; name is what the Ship tab shows. shipFrom is the
  // warehouse (and the Shipper on every label); returnTo is where return
  // labels send the parcel. test = UPS's test servers (no charge, labels
  // not valid). printer: '' = ask with the print dialog every time.
  ups: {
    test: false,
    printer: '',
    accounts: [
      { id: 'a', name: '', accountNumber: '', clientId: '', clientSecret: '' },
      { id: 'b', name: '', accountNumber: '', clientId: '', clientSecret: '' },
    ],
    shipFrom: { name: '', company: '', phone: '', email: '', line1: '', line2: '', city: '', state: '', zip: '' },
    returnTo: { name: '', company: '', phone: '', line1: '', line2: '', city: '', state: '', zip: '' },
    boxes: [
      { name: 'Phone box', length: 8, width: 6, height: 4 },
      { name: 'Tablet box', length: 13, width: 10, height: 4 },
      { name: '2-phone box', length: 10, width: 8, height: 5 },
    ],
  },
  // Ship with Walmart (owner 2026-10-20): the seller's own Walmart key pair
  // (Seller Center → API Key Management) for Walmart's label rates on
  // Walmart orders. Empty = Walmart rates simply don't show.
  walmart: { clientId: '', clientSecret: '' },
  // HubX stock tab (owner 2026-12-12): the HubX Customer API key pair from
  // HubX's onboarding email; live=false reads HubX's sandbox. Encrypted like
  // the Walmart pair (hubxEnc).
  hubx: { clientId: '', clientSecret: '', live: false },
  // Customers page (owner 2026-12-14): an order of bigOrderUnits or more
  // makes its buyer a customer by itself; samplesSeeded = the sample
  // customers were put in once on this computer
  customers: { bigOrderUnits: 5, samplesSeeded: false },
  // Browser access (owner 2026-10-20): the whole app at http://localhost:<port>
  // on this computer only, opened with a private key (the link in Settings)
  web: { enabled: false, port: 47391, key: '' },
  // Office server (owner 2026-11-18): this computer holds the one shared
  // database every DWS Stock computer will use (src/main/officeserver.js).
  // backupDir: a second place for its daily backup, e.g. a Drive folder.
  server: { enabled: false, port: 8790, backupDir: '' },
  // This computer's sign-in to the office server (src/main/serverlink.js):
  // the server's address, who signed in, and the token it gave (kept
  // encrypted like the other credentials, serverLinkEnc). No password.
  serverLink: { url: '', username: '', token: '' },
  // Ship › Manifest's gear (owner 2026-12-23): the Make.com webhook that
  // sends the emails, its password, who gets them, and the sheet's heading.
  // The first two are encrypted like the other credentials (manifestEnc).
  manifest: { webhookUrl: '', token: '', toEmail: '', ccEmails: '', carrier: 'UPS', businessName: '', businessAddress: '' },
  // Pricing › Listings: Grok Bot's webhook. Encrypted like the other
  // credentials (grokBotEnc). Empty until Settings › Grok Bot is filled in.
  // syncDrive copies the URL and key into the private returns-sync folder
  // so other stations pick them up; driveAt is the Drive copy's updatedAt.
  grokBot: { webhookUrl: '', webhookKey: '', syncDrive: false, driveAt: '' },
  // Low-stock alerting: optional webhook POSTed once per SKU when Available
  // crosses below the minimum level (re-armed when it recovers above).
  lowStock: { webhookUrl: '' },
  // Receiving sessions: local JSON audit trail of goods received; empty
  // folder = Documents\Capture Station\receiving.
  // webhookUrl: optional Make.com webhook POSTed on "Finish receiving".
  receiving: { folder: '', webhookUrl: '' },
  // Walmart orders that shipped before Linnworks imported them are added to
  // Linnworks and processed (wmmissed.js). Per computer, off unless ticked,
  // and for ONE computer only. since: when it was switched on; orders placed
  // before that are left alone.
  wmMissed: { enabled: false, since: '' },
  listingFolder: '', // the owner's Claude Code listing folder on this computer (listhand.js)
  // Daily carrier cutoff (24h HH:MM): "Due today" chips turn red as it nears.
  shipCutoff: '16:00',
  // Auto-drop Linnworks open orders onto the Capture page as pending rows.
  // excludeLocationNames: orders at these stock locations never enter the
  // queue (WFS = fulfilled by Walmart, no label to make here).
  orderImport: { enabled: true, excludeLocationNames: ['WFS FULFILLED'] },
  // shared returns across desktops: a file-synced folder (Google Drive /
  // OneDrive / network share) + this station's name. Both empty = sync off.
  returnsSync: { folder: '', station: '' },
  // Recovery page: the alert email for "Email me this list", the make.com
  // webhook the dispute digest POSTs to, and the digest's last-sent memory
  // (so the same set of cases is not re-sent within 20 hours)
  // (the tab itself is unlocked with the Settings PIN — no code of its own)
  recovery: { email: '', webhookUrl: '', lastDigestKey: '', lastDigestAt: 0 },
  // Click a PO# -> open the order on its marketplace. {po} is replaced with
  // the order number. Empty template = clicking just selects the row.
  orderUrlTemplates: {
    walmart: 'https://seller.walmart.com/orders/manage-orders?orderGroups=All&poNumber={po}',
    ebay: 'https://www.ebay.com/sh/ord/details?orderid={po}',
    // Temu's order page keys off the parent order number; the session and
    // referrer params in a copied URL are disposable
    temu: 'https://seller.temu.com/order-detail.html?parent_order_sn={po}',
  },
  // Same idea for RETURNS: the Returns page's PO# buttons open the return,
  // not the order. {from}/{to} are filled with a rolling 180-day window
  // (Walmart's returns search is date-bounded). Empty = fall back to the
  // order link above.
  returnUrlTemplates: {
    walmart: 'https://seller.walmart.com/orders/returns?appliedFilters=%257B%2522pageSize%2522%253A25%252C%2522pageNum%2522%253A0%252C%2522offset%2522%253A0%252C%2522returnGroup%2522%253A%2522ALL%2522%252C%2522filter%2522%253Atrue%252C%2522startDate%2522%253A%2522{from}%2522%252C%2522endDate%2522%253A%2522{to}%2522%252C%2522id%2522%253A%2522{po}%2522%252C%2522searchIdType%2522%253A%2522PO_NO%2522%252C%2522limit%2522%253A25%252C%2522resetFilter%2522%253Atrue%252C%2522tabIndex%2522%253A4%257D&returnGroup=ALL',
    ebay: 'https://www.ebay.com/mesh/ord/details?orderid={po}',
    temu: '', // no return seen yet — falls back to the order page
  },
  // And for DISPUTE CASES: a "case: 16160042" chip on the Returns page
  // opens the marketplace's case screen directly. {case} is replaced.
  // Empty template = clicking the chip copies the case number instead.
  caseUrlTemplates: {
    walmart: 'https://seller.walmart.com/orders/disputes?status=ALL&viewCase={case}',
    ebay: '',
    temu: '',
  },
  // Recovery's PO# menu (owner 2026-10-12: "order page or transaction
  // page"): its second entry opens the PO in Seller Center's payments
  // transactions. {po} is replaced; editable in Settings → Recovery.
  txnUrlTemplates: {
    // the PO search form (owner 2026-10-13), not the free-text searchTerm
    walmart: 'https://seller.walmart.com/payments/transactions?searchType=poNo&searchValue={po}',
  },
  // Click a channel SKU in the Stock popup -> open that listing on the
  // marketplace, searched by the channel SKU. {sku} is replaced.
  // Walmart: the legacy manage-items URL now redirects into the new Catalog
  // page, which restores the PREVIOUS session's search text on top of the
  // redirect (owner-seen 2026-09-20: stale searchQuery + new SKU mixed).
  // Deep-link the new page directly, exactly as its own SKU search writes
  // the URL: blank searchQuery (kills the restored text) + a double-encoded
  // productOfferId filter carrying the SKU.
  listingUrlTemplates: {
    walmart: 'https://seller.walmart.com/catalog/list-items?searchQuery=&filters=%257B%2522productOfferId%2522%253A%2522{sku}%2522%257D',
    ebay: 'https://www.ebay.com/sh/lst/active?keyword={sku}&source=filterbar&action=search',
    temu: '', // Temu seller search URL unknown yet — clicking copies the SKU
  },
  // SKUs deliberately excluded from the "needs marketplace listings"
  // machinery (claim bins, fakes, write-offs — never to be listed)
  unlistedIgnore: [],
  // "Received by" initials on the Returns worksheet: last-used value becomes
  // the default for the next return.
  returnsReceivedBy: '',
  // DropShip program: SKUs the supplier can fulfil, each with a pad — the
  // level the app keeps topped up at the DropShip location so the listing
  // stays live with zero warehouse stock. Pad 0 = listing dark (supplier
  // out). Router only sends orders to DropShip when every line is enrolled
  // with a pad > 0.
  // The program itself lives in Linnworks (DropshipPad extended property on
  // each enrolled item) so every install sees it; this map is the local
  // mirror the UI reads, refreshed on every pad pass.
  dropshipPads: {}, // { SKU: qty }
  // one-time: pads set before the extended property existed migrate up
  dropshipPadsMigrated: false,
  // Reorder points from sales velocity: Min = perDay × leadTimeDays × 1.5,
  // buy quantity ≈ perDay × (coverDays + leadTimeDays). suggest shows them
  // in the Min column; auto applies them nightly (only when ±20% off).
  reorder: { suggest: true, auto: false, leadTimeDays: 7, coverDays: 21 },
  // Overview "Send to WFS": suggest a top-up when WFS stock (plus units on
  // the way) covers fewer than triggerDays of WFS sales; send enough to
  // reach targetDays. Ignore hides a suggestion for ignoreDays.
  wfs: { targetDays: 30, triggerDays: 14, ignoreDays: 7 },
  // one-per-crossing latch for dropship BUY alerts (like lowStockBelow)
  dropshipAlerted: {},
  // Embedded marketplace browser pane on the Capture page (sync mode only):
  // width and open/collapsed state survive restarts.
  browserPane: { visible: false, width: 480, zoom: 1 },
  csvFolder: '', // empty = Documents\Capture Station
  clipboardPollMs: 300,
  // List on Walmart (owner 2026-10-22): the offer's default shipping weight
  // in lb — Walmart requires one on every offer. The API keys are the Ship
  // with Walmart ones (walmart.clientId / clientSecret).
  walmartListing: { shipWeightLb: 1, feePct: 8 }, // feePct: Walmart's referral fee for the break-even under Walmart › Pricing
  lastSync: null, // { at, synced, failed, dryRun }
};

let cached = null;

function configPath() {
  return path.join(app.getPath('userData'), 'config.json');
}

function load() {
  if (cached) return cached;
  let stored = {};
  try {
    stored = JSON.parse(fs.readFileSync(configPath(), 'utf8'));
  } catch {
    /* first run or corrupt file: fall back to defaults */
  }
  if (stored.linnworksEnc) {
    const secrets = decryptCreds(stored.linnworksEnc);
    if (secrets) stored.linnworks = { ...(stored.linnworks || {}), ...secrets };
    delete stored.linnworksEnc;
  }
  // the Recovery tab's own access code retired (owner 2026-10-20): the
  // Settings PIN unlocks it, so an old saved code is dropped
  if (stored.recovery) delete stored.recovery.codeHash;
  if (stored.upsEnc) {
    let secrets = null;
    try { secrets = JSON.parse(safeStorage.decryptString(Buffer.from(stored.upsEnc, 'base64'))); } catch { /* other machine */ }
    if (Array.isArray(secrets) && stored.ups && Array.isArray(stored.ups.accounts)) {
      stored.ups.accounts.forEach((a, i) => { if (a && secrets[i]) Object.assign(a, secrets[i]); });
    }
    delete stored.upsEnc;
  }
  if (stored.serverLinkEnc) {
    let l = null;
    try { l = JSON.parse(safeStorage.decryptString(Buffer.from(stored.serverLinkEnc, 'base64'))); } catch { /* other machine */ }
    if (l) stored.serverLink = { ...(stored.serverLink || {}), ...l };
    delete stored.serverLinkEnc;
  }
  if (stored.hubxEnc) {
    let h = null;
    try { h = JSON.parse(safeStorage.decryptString(Buffer.from(stored.hubxEnc, 'base64'))); } catch { /* other machine */ }
    if (h) stored.hubx = { ...(stored.hubx || {}), ...h };
    delete stored.hubxEnc;
  }
  if (stored.walmartEnc) {
    let w = null;
    try { w = JSON.parse(safeStorage.decryptString(Buffer.from(stored.walmartEnc, 'base64'))); } catch { /* other machine */ }
    if (w) stored.walmart = { ...(stored.walmart || {}), ...w };
    delete stored.walmartEnc;
  }
  if (stored.manifestEnc) {
    let m = null;
    try { m = JSON.parse(safeStorage.decryptString(Buffer.from(stored.manifestEnc, 'base64'))); } catch { /* other machine */ }
    if (m) stored.manifest = { ...(stored.manifest || {}), ...m };
    delete stored.manifestEnc;
  }
  if (stored.grokBotEnc) {
    let g = null;
    try { g = JSON.parse(safeStorage.decryptString(Buffer.from(stored.grokBotEnc, 'base64'))); } catch { /* other machine */ }
    if (g) stored.grokBot = { ...(stored.grokBot || {}), ...g };
    delete stored.grokBotEnc;
  }
  // migration: Temu shipped with no order URL; fill in the real one for
  // configs saved before it was known (a blank means "never set", not
  // "deliberately cleared" — clearing it just makes the PO# copy instead)
  if (stored.orderUrlTemplates && !String(stored.orderUrlTemplates.temu || '').trim()) {
    stored.orderUrlTemplates.temu = DEFAULTS.orderUrlTemplates.temu;
  }
  // migration: the eBay listing search needs the filterbar form (the bare
  // ?q= form ignored the query, owner-verified 2026-08-11)
  if (stored.listingUrlTemplates
      && stored.listingUrlTemplates.ebay === 'https://www.ebay.com/sh/lst/active?q={sku}') {
    stored.listingUrlTemplates.ebay = DEFAULTS.listingUrlTemplates.ebay;
  }
  // migration: Walmart's manage-items redirect started resurrecting the
  // previous search over the SKU the app passed — saved configs still on
  // the legacy URL move to the direct Catalog deep link (2026-09-20)
  if (stored.listingUrlTemplates
      && stored.listingUrlTemplates.walmart === 'https://seller.walmart.com/items-and-inventory/manage-items?searchQuery={sku}') {
    stored.listingUrlTemplates.walmart = DEFAULTS.listingUrlTemplates.walmart;
  }
  // migration: the Transaction page link moves from the free-text search to
  // Seller Center's PO search (owner 2026-10-13)
  if (stored.txnUrlTemplates
      && stored.txnUrlTemplates.walmart === 'https://seller.walmart.com/payments/transactions?searchTerm={po}') {
    stored.txnUrlTemplates.walmart = DEFAULTS.txnUrlTemplates.walmart;
  }
  // migration: the Receiving tab became Returns (receiving moved into Stock)
  if (stored.pages && stored.pages.returns === undefined && stored.pages.receiving !== undefined) {
    stored.pages.returns = !!stored.pages.receiving;
  }
  overviewOffOnce(stored);
  customersOffOnce(stored);
  // migration: stock condition views gained Used and Scrap - add any default
  // view a saved config is missing (dedupe by label), and backfill tints
  if (Array.isArray(stored.stockViews)) {
    for (const def of DEFAULTS.stockViews) {
      const mine = stored.stockViews.find(v => v && String(v.label || '').toLowerCase() === def.label.toLowerCase());
      if (!mine) stored.stockViews.push(structuredClone(def));
      else if (!mine.tint) mine.tint = def.tint;
    }
  }
  cached = deepMerge(structuredClone(DEFAULTS), stored);
  // the Ship tab always has its two account slots, whatever was saved
  const accts = Array.isArray(cached.ups.accounts) ? cached.ups.accounts : [];
  cached.ups.accounts = DEFAULTS.ups.accounts.map((def, i) => ({ ...def, ...(accts[i] || {}), id: def.id }));
  return cached;
}

// one-time (owner 2026-12-21: "unticked on all computers"): Overview used to be
// on unless unticked, so every computer that ever saved Settings holds a tick.
// It comes off once; a tick made after that is saved beside the mark and stays.
function overviewOffOnce(stored) {
  if (stored.overviewOffDone) return stored;
  stored.pages = { ...(stored.pages || {}), overview: false };
  stored.overviewOffDone = true;
  return stored;
}
// the same for Customers (owner 2026-12-22: "make it also automatically unticked")
function customersOffOnce(stored) {
  if (stored.customersOffDone) return stored;
  stored.pages = { ...(stored.pages || {}), customers: false };
  stored.customersOffDone = true;
  return stored;
}

// maps whose keys must be able to LEAVE: deepMerge only adds and overwrites,
// so a SKU deleted from these would silently resurrect on save (dropship
// removal looked like it "didn't work" for exactly this reason). Every
// caller passes the complete map, which replaces wholesale here.
const REPLACE_KEYS = ['dropshipPads', 'dropshipAlerted'];

function save(patch) {
  const cfg = deepMerge(load(), patch || {});
  for (const k of REPLACE_KEYS) {
    if (patch && patch[k] && typeof patch[k] === 'object') cfg[k] = patch[k];
  }
  cached = cfg;
  const persisted = structuredClone(cfg);
  const enc = encryptCreds(cfg.linnworks);
  if (enc) {
    persisted.linnworksEnc = enc;
    for (const f of SECRET_FIELDS) persisted.linnworks[f] = '';
  }
  const upsEnc = encryptUps(cfg.ups);
  if (upsEnc && persisted.ups && Array.isArray(persisted.ups.accounts)) {
    persisted.upsEnc = upsEnc;
    for (const a of persisted.ups.accounts) { a.clientId = ''; a.clientSecret = ''; }
  }
  const wEnc = encryptWalmart(cfg.walmart);
  if (wEnc) {
    persisted.walmartEnc = wEnc;
    persisted.walmart = { ...(persisted.walmart || {}), clientId: '', clientSecret: '' };
  }
  const hEnc = encryptWalmart(cfg.hubx); // same shape: a client ID and secret
  if (hEnc) {
    persisted.hubxEnc = hEnc;
    persisted.hubx = { ...(persisted.hubx || {}), clientId: '', clientSecret: '' };
  }
  const mEnc = encryptManifest(cfg.manifest);
  if (mEnc) {
    persisted.manifestEnc = mEnc;
    persisted.manifest = { ...(persisted.manifest || {}), webhookUrl: '', token: '' };
  }
  const gEnc = encryptGrokBot(cfg.grokBot);
  if (gEnc) {
    persisted.grokBotEnc = gEnc;
    persisted.grokBot = { ...(persisted.grokBot || {}), webhookUrl: '', webhookKey: '' };
  }
  const lEnc = encryptLink(cfg.serverLink);
  if (lEnc) {
    persisted.serverLinkEnc = lEnc;
    persisted.serverLink = { ...(persisted.serverLink || {}), token: '' };
  }
  fs.mkdirSync(path.dirname(configPath()), { recursive: true });
  fs.writeFileSync(configPath(), JSON.stringify(persisted, null, 2), 'utf8');
  return cfg;
}

function deepMerge(base, patch) {
  for (const [k, v] of Object.entries(patch || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      deepMerge(base[k], v);
    } else {
      base[k] = v;
    }
  }
  return base;
}

// Compile a pattern list, skipping invalid regexes rather than crashing capture.
function compile(list) {
  const out = [];
  for (const entry of list || []) {
    try {
      out.push({ ...entry, re: new RegExp(entry.pattern, 'i') });
    } catch {
      /* invalid user regex: skip */
    }
  }
  return out;
}

module.exports = { load, save, compile, DEFAULTS, _test: { overviewOffOnce, customersOffOnce } };
