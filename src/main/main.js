'use strict';
const { app, BrowserWindow, Menu, ipcMain, clipboard, dialog, shell, WebContentsView, session, screen, nativeTheme, nativeImage } = require('electron');
// every IPC handler is also kept here, so the browser version of the app
// (webserve.js, owner 2026-10-20) runs the very same code as this window
const ipcHandlers = new Map();
{
  const handle = ipcMain.handle.bind(ipcMain);
  ipcMain.handle = (channel, fn) => { ipcHandlers.set(channel, fn); return handle(channel, fn); };
}
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');
const config = require('./config');
const db = require('./db');
const { runSync, testConnection, isRunning } = require('./sync');
const { runRouting } = require('./router');
const { LinnworksClient, setStockLogHook } = require('./linnworks');
const { buildBuyPlan } = require('./buyplan');
const { wfsByItem, applyWfs } = require('./wfscount');
const pricing = require('./pricing.js');
const ups = require('./ups');
const tracking = require('./tracking');
const walmart = require('./walmart');
const orderfx = require('./orderfx');
const wmSellers = require('./wmsellers');
const hubx = require('./hubx');
const webserve = require('./webserve');
const officeserver = require('./officeserver');
const serverlink = require('./serverlink');
const returnsImport = require('./returns-import');
const retsync = require('./retsync');
const { scrapSerial, SCRAP_SERIAL_MSG } = require('./scrapserial');
const labelshare = require('./labelshare');
const wmmissed = require('./wmmissed');
const channelmap = require('./channelmap');
const mapahead = require('./mapahead');
const listhand = require('./listhand');
const listingboard = require('./listingboard');
const listingdrafts = require('./listingdrafts');
const grokbot = require('./grokbot');
const grokbotsync = require('./grokbotsync');
const recovery = require('./recovery');
const wfsrecv = require('./wfsrecv');
const presence = require('./presence');
// in-place updates (owner 2026-10-08: "why can't it update within itself?")
// — electron-updater downloads the new NSIS build in the background and
// installs it on restart. Windows only: the Mac build is unsigned, so the
// Mac keeps downloading the DMG and opening it.
let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch { /* dev checkout without the module */ }
// every local returns save already tells the shared folder (emitRow /
// emitPutFor / emitDel) — the wrapper tells the LAN peers too, so their
// rescan fires ahead of the cloud drive (presence pings carry no data)
for (const fn of ['emitRow', 'emitPutFor', 'emitDel']) {
  const orig = retsync[fn];
  retsync[fn] = (...args) => { const r = orig(...args); try { presence.pushEdit([]); } catch { /* ping only */ } return r; };
}

let win = null;
let soloRestore = null; // the main window's size before New Window split the screen
const soloWins = new Set(); // New Window: one page in a window of its own (owner 2026-12-12)
let clipboardTimer = null;
let testClipboardAllow = null; // e2e-written clipboard values (test isolation)
let unlistedCache = { at: 0, skus: null, detail: null, channels: [] }; // in-stock SKUs with no linked listing
let runUnlistedScanShared = async () => unlistedCache; // bound to registerIpc's runUnlistedScan once it exists
let pendingNotice = ''; // startup housekeeping message, shown once the UI is up
let retsyncMissed = 0; // foreign shared-returns changes found at boot, toasted once
const mappingCache = new Map(); // channel key -> { at, items } (10-min TTL)
let wmSiteZoomHook = null; // set in registerIpc: the Walmart tab's walmart.com view takes the menu's zoom
let lastClipboardText = null; // null = not primed yet; prime with current content on start
let currentRowId = null;
const undoStack = []; // { type: 'createRow'|'setTracking'|'addSerial', rowId, prev? }
const ignoredLog = []; // debug ring buffer of non-matching clipboard text

// E2E and smoke runs are throwaway test boots that may coexist with a
// normal instance: isolated userData, no single-instance lock.
const IS_DEMO = process.env.CAPTURE_DEMO === '1'; // dummy-data review boot
const IS_TEST_RUN = process.env.CAPTURE_E2E === '1' || process.env.CAPTURE_SMOKE === '1' || IS_DEMO;

if (process.env.CAPTURE_E2E === '1') {
  // keep compositing while the window is occluded so capturePage works in tests
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
}

// A second copy must NEVER touch the database. quit() only QUEUES shutdown:
// ready still fired, and the synchronous health-check dialog then blocked the
// event loop — so the "closing" copy sat fully alive, dialog up, importers
// running against the live db beside the first instance (the 2026-09-05
// corruption, and the duplicate-order minting before it). exit() ends the
// process before any of that starts, and the whenReady guard backstops it.
// "DWS Stock" replaced the "Capture Station" product name (owner 2026-10-08).
// Electron keys the data folder on that name, so the first launch under the
// new name carries the old folder across — database, settings, caches,
// window state — and the station starts exactly where it left off. The copy
// lands in a staging folder and is renamed into place only once complete, so
// a half-copied database can never be opened. Chromium's own caches are left
// behind (rebuilt on first run). If anything goes wrong the app keeps using
// the old folder rather than starting empty.
const OLD_PRODUCT_DIR = 'Capture Station';
const SKIP_ON_MOVE = new Set(['Cache', 'Code Cache', 'GPUCache', 'DawnCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'blob_storage', 'Service Worker', 'Crashpad', 'logs']);
function carryUserDataAcross(newDir, oldDir) {
  if (path.basename(newDir) === OLD_PRODUCT_DIR) return newDir;
  if (!fs.existsSync(path.join(oldDir, 'capture-station.db'))) return newDir; // nothing to bring
  if (fs.existsSync(path.join(newDir, 'capture-station.db'))) return newDir; // already here
  const staging = `${newDir}.moving`;
  try {
    fs.rmSync(staging, { recursive: true, force: true });
    fs.cpSync(oldDir, staging, {
      recursive: true,
      filter: (src) => !SKIP_ON_MOVE.has(path.basename(src)) || path.dirname(src) !== oldDir,
    });
    fs.rmSync(newDir, { recursive: true, force: true }); // only ever Chromium's empty profile
    fs.renameSync(staging, newDir);
    try { fs.writeFileSync(path.join(oldDir, 'MOVED TO DWS STOCK.txt'), `This app is now DWS Stock. Its data was copied to:\n${newDir}\non ${new Date().toISOString()}.\nThis folder is no longer used and can be deleted.\n`); } catch { /* note only */ }
    return newDir;
  } catch {
    try { fs.rmSync(staging, { recursive: true, force: true }); } catch { /* best effort */ }
    return oldDir; // keep running on the old folder
  }
}
if (!IS_TEST_RUN) {
  try {
    const cur = app.getPath('userData');
    const use = carryUserDataAcross(cur, path.join(path.dirname(cur), OLD_PRODUCT_DIR));
    if (use !== cur) app.setPath('userData', use);
  } catch { /* default folder */ }
}

const SECOND_INSTANCE = !IS_TEST_RUN && !app.requestSingleInstanceLock();
if (SECOND_INSTANCE) {
  app.exit(0);
} else if (!IS_TEST_RUN) {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
}

/* ---------- state ---------- */

function buildState() {
  const cfg = config.load();
  const current = currentRowId ? db.getRow(currentRowId) : null;
  if (!current) currentRowId = null;
  const rows = cfg.captureOnly ? db.todayRows() : db.activeRows();
  return {
    // Sync mode: processed rows leave the active list (see History); the list
    // also carries over unpushed rows from previous days so nothing is missed.
    // Capture-only mode: plain view of today's captures, as before.
    rows,
    todayCount: db.todayRows().length,
    todayProcessed: db.todayRows().filter(r => r.status === 'synced').length,
    currentRowId,
    expecting: current && !current.tracking ? 'tracking' : null,
    canUndo: undoStack.length > 0,
    lastSync: cfg.lastSync,
    dryRun: !!cfg.dryRun,
    syncRunning: isRunning(),
    captureOnly: !!cfg.captureOnly,
    pages: cfg.pages,
    csv: lastCsv,
    version: app.getVersion(), // the footer's version chip (owner 2026-10-09)
    orderMeta,
    wmCancelReq,
    orderUrlTemplates: cfg.orderUrlTemplates || {},
    returnUrlTemplates: cfg.returnUrlTemplates || {},
    shipCutoff: cfg.shipCutoff || '16:00',
    rowLabels: rowLabelsFor(cfg),
    tabLabels: tabLabelsFor(cfg, rows),
    wmMissed: wmMissedBadge(cfg),
    locations: {
      primaryId: cfg.linnworks.locationId || '',
      primaryName: cfg.linnworks.locationName || '',
      fallbackName: (cfg.stockRouting || {}).fallbackLocationName || '',
      fallbackSet: !!(cfg.stockRouting || {}).fallbackLocationId
        && (cfg.stockRouting || {}).fallbackLocationId !== cfg.linnworks.locationId,
    },
  };
}

// order line -> the live label made for it here (Reprint / Void on the line)
function rowLabelsFor(cfg) {
  if (cfg.captureOnly || !(cfg.pages && cfg.pages.ship)) return {};
  try {
    const out = {};
    for (const l of db.shipLabelsForRows()) out[l.row_id] = { id: l.id, tracking: l.tracking };
    return out;
  } catch { return {}; }
}

// order line -> the label its PO# already has, so the line can take that
// tracking instead of buying a second label (owner 2026-11-12). Since
// 2026-11-14 that is a label made anywhere: here in the Ship tab, here for
// a line that lost its tracking again, or on another computer (its label,
// or tracking it put on the same order) through the shared folder. Only
// lines still waiting for tracking. A Ship-tab label made here is offered
// first, since the line can take it over whole; otherwise the newest.
const poKey = labelshare.poKey;
function haveView(have) {
  if (!have || !have.length) return null;
  const l = have.find(h => !h.station && h.kind === 'tab') || have[0];
  return {
    id: l.id, tracking: l.tracking, service: l.service, account: l.account, cost: l.cost, at: l.at, weight: l.weight, dims: l.dims,
    station: l.station || '', kind: l.kind, processed: !!l.processed, more: have.length - 1,
  };
}
const upsTestMode = (cfg) => !!((cfg || config.load()).ups || {}).test;
// every sign that an order line's PO# already has a label; fresh = read the
// shared folder now (a purchase), not the copy from the last pass
function labelsForRow(row, { fresh = false } = {}) {
  if (fresh) labelshare.refresh(true);
  return labelshare.finder({ test: upsTestMode() })(row.order_number, { part: row.lw_order_id || '', rowId: row.id });
}
function tabLabelsFor(cfg, rows) {
  if (cfg.captureOnly || !(cfg.pages && cfg.pages.ship)) return {};
  try {
    const open = rows.filter(r => !r.tracking && r.status !== 'synced' && poKey(r.order_number));
    if (!open.length) return {};
    const find = labelshare.finder({ test: upsTestMode(cfg) });
    const out = {};
    for (const r of open) {
      const v = haveView(find(r.order_number, { part: r.lw_order_id || '', rowId: r.id }));
      if (v) out[r.id] = v;
    }
    return out;
  } catch { return {}; }
}

// The shared folder, both ways. Out: this station's labels and captured
// tracking, a few seconds after anything changes (and every 2 minutes, in
// case the folder was offline). In: what the other stations wrote, every
// 30 seconds; the Orders page is redrawn only when a line's "already has a
// label" notice actually changed.
let shareTimer = null;
function shareSoon() {
  if (shareTimer) return;
  shareTimer = setTimeout(() => {
    shareTimer = null;
    try { publishCaptures(); } catch { /* next pass */ }
    try { labelshare.publish(); } catch { /* next pass */ }
  }, 3000);
}
let lastHaveSig = '';
function sharedLabelsTick() {
  try {
    if (!labelshare.refresh()) return;
    const cfg = config.load();
    const sig = JSON.stringify(tabLabelsFor(cfg, cfg.captureOnly ? db.todayRows() : db.activeRows()));
    if (sig === lastHaveSig) return;
    lastHaveSig = sig;
    pushState();
  } catch { /* the folder is offline: this computer's own labels still count */ }
}

function pushState() {
  shareSoon();
  writeDailyCsv();
  if (win && !win.isDestroyed()) win.webContents.send('state:changed', buildState());
}

// "Captured today" is counted when the state is pushed, and nothing pushed it
// at midnight: a station left open overnight kept showing the evening's count
// into the next day (owner 2026-12-20 at 1:57 AM: "6 captured today ... I
// haven't captured anything yet"). A new local day pushes the state once.
let stateDay = db.localDay();
setInterval(() => {
  const d = db.localDay();
  if (d === stateDay) return;
  stateDay = d;
  try { pushState(); } catch { /* the next capture pushes it anyway */ }
}, 30 * 1000);

/* ---------- continuous daily CSV mirror ---------- */

let lastCsv = null; // { path, at, error }

function csvFolder() {
  return config.load().csvFolder || path.join(app.getPath('documents'), 'Capture Station');
}

function buildCsvContent(rows) {
  const header = 'time,channel,order_number,items,tracking,carrier,notes,status,fail_reason,synced_at';
  const lines = rows.slice().reverse().map(r => [
    r.created_at, r.channel, r.order_number,
    (r.items || []).map(i => `${i.sku}${i.qty > 1 ? ` x${i.qty}` : ''}`).join('; '),
    r.tracking, r.carrier,
    // the substitution marker rides in the notes column (internal audit trail)
    [r.notes || '', r.sub_sku ? `SUB: ${r.sub_note || `shipped ${r.sub_sku}${r.sub_for ? ` instead of ${r.sub_for}` : ''}`} (×${r.sub_qty || 1})` : '']
      .filter(Boolean).join(' | '),
    r.status, r.fail_reason, r.synced_at,
  ].map(csvEscape).join(','));
  return [header, ...lines].join('\r\n');
}

function writeDailyCsv() {
  const folder = csvFolder();
  const file = path.join(folder, `capture-${db.localDay()}.csv`);
  try {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(file, buildCsvContent(db.todayRows()), 'utf8');
    lastCsv = { path: file, at: new Date().toISOString(), error: null };
  } catch (e) {
    // most common cause: the file is open and locked in Excel
    lastCsv = { path: file, at: lastCsv ? lastCsv.at : null, error: e.code === 'EBUSY' ? 'CSV locked, close it in Excel' : e.message };
  }
}

// Mirror the WFS shipment log to a CSV beside the daily capture CSVs.
function writeWfsCsv() {
  try {
    const folder = csvFolder();
    fs.mkdirSync(folder, { recursive: true });
    const lines = ['date,note,sku,channel_sku,gtin,qty'];
    for (const s of db.listWfsShipments(1000).slice().reverse()) {
      for (const it of s.items) {
        lines.push([s.created_at, s.note, it.sku, it.channelSku || '', it.gtin, it.qty].map(csvEscape).join(','));
      }
    }
    fs.writeFileSync(path.join(folder, 'wfs-shipments.csv'), lines.join('\r\n'), 'utf8');
  } catch { /* CSV locked in Excel: the DB still has the log */ }
}

/* ---------- wholesale invoices (owner 2026-09-30) ---------- */

// Mirror every invoice line to wholesale-orders.csv beside the daily CSVs:
// one row per line, serials for that line joined with ";".
function writeWholesaleCsv() {
  try {
    const folder = csvFolder();
    fs.mkdirSync(folder, { recursive: true });
    const lines = ['date,invoice,customer,sku,title,qty,rate,amount,carrier,tracking,shipping,note,station,voided,serials'];
    for (const inv of db.wsListInvoices(5000).slice().reverse()) {
      const serials = db.wsListSerials(inv.gid);
      for (const l of inv.lines) {
        const sn = serials.filter(x => x.sku === l.sku).map(x => x.serial).reverse().join(';');
        lines.push([inv.created_at, inv.number, inv.customer_name, l.sku, l.title, l.qty, l.rate === null ? '' : l.rate.toFixed(2),
          l.rate === null ? '' : (l.rate * l.qty).toFixed(2), inv.carrier, inv.tracking, inv.shipping ? inv.shipping.toFixed(2) : '',
          inv.note, inv.station, inv.voided_at ? 'yes' : '', sn].map(csvEscape).join(','));
      }
    }
    fs.writeFileSync(path.join(folder, 'wholesale-orders.csv'), lines.join('\r\n'), 'utf8');
  } catch { /* CSV locked in Excel: the DB still has the invoices */ }
}

// The shared folder carries customers, invoices and serials as full-record
// snapshots, one file per station per kind; every read folds every
// station's file with newest-wins, then seeds this station's own files
// once so its pre-sync records reach the others. Same contract as returns
// and WFS: no two desktops ever write the same file.
const WS_AUX = [['wholesale-customers', 'wholesale_customers', 'wsUpsertCustomer'], ['wholesale-invoices', 'wholesale_invoices', 'wsUpsertInvoice'], ['wholesale-serials', 'wholesale_serials', 'wsUpsertSerial']];
let wsSyncBusy = false;
function syncWholesale() {
  if (wsSyncBusy || !retsync.enabled()) return;
  wsSyncBusy = true;
  try {
    const mine = [retsync.stationName(), os.hostname(), stockLogComputer()];
    for (const [prefix, table, fn] of WS_AUX) {
      for (const rec of retsync.readAuxNew(prefix, auxState(prefix))) { if (rec && rec.gid) db[fn](rec); }
      retsync.auxBackfill(prefix, () => db.wsOwnRows(table, mine));
    }
  } catch { /* folder unreachable: the local records stand alone */ }
  wsSyncBusy = false;
}
// one door for every wholesale write: local db, then the shared folder
function wsPut(kind, rec) {
  const [prefix, , fn] = WS_AUX.find(x => x[0] === kind);
  const row = db[fn](rec);
  if (row) retsync.appendAux(prefix, row);
  return row;
}
const wsNow = () => new Date().toISOString();

// Customers (owner 2026-12-14): the same snapshot contract as wholesale,
// in customers-<STATION>.jsonl
let cuSyncBusy = false;
function syncCustomers() {
  if (cuSyncBusy || !retsync.enabled()) return;
  cuSyncBusy = true;
  try {
    for (const rec of retsync.readAuxNew('customers', auxState('customers'))) { if (rec && rec.gid) db.cuUpsert(rec); }
    retsync.auxBackfill('customers', () => db.wsOwnRows('customers', [retsync.stationName(), os.hostname(), stockLogComputer()])
      .map(r => db.cuGet(r.gid)).filter(Boolean));
  } catch { /* folder unreachable: the local records stand alone */ }
  cuSyncBusy = false;
}
function cuPut(rec) {
  const row = db.cuUpsert(rec);
  if (row) retsync.appendAux('customers', row);
  return row;
}
const cuOn = (cfg) => !cfg.captureOnly && !!(cfg.pages && cfg.pages.stock && cfg.pages.customers);
const cuKeyOf = (b) => {
  const email = String((b && b.email) || '').trim().toLowerCase();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return email;
  const name = String((b && b.name) || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return name ? `${name}|${String((b && b.postcode) || '').trim().toLowerCase()}` : '';
};
// an order's buyer becomes (or adds to) a customer. A customer someone
// deleted stays deleted; what a person typed is never overwritten.
function cuFromOrder(o, tag) {
  const key = cuKeyOf(o.buyer);
  if (!key) return null;
  const email = String(o.buyer.email || '').trim().toLowerCase();
  const all = db.cuList();
  const gid = `AUTO:${require('crypto').createHash('sha1').update(key).digest('hex').slice(0, 16)}`;
  const prev = db.cuGet(gid) || (email && all.find(c => String(c.email).trim().toLowerCase() === email)) || null;
  if (prev && prev.deleted) return null;
  const now = new Date().toISOString();
  const order = { orderId: o.orderId, reference: o.reference, source: o.source, day: o.day, lines: o.lines };
  const base = prev || { gid, created_at: now, tags: [], orders: [], auto: 1, notes: '' };
  const fill = (k, v) => (base[k] && String(base[k]).trim()) ? base[k] : (v || '');
  return cuPut({
    ...base,
    name: fill('name', o.buyer.name), company: fill('company', o.buyer.company), email: fill('email', o.buyer.email),
    phone: fill('phone', o.buyer.phone), address: fill('address', o.buyer.address), channel: fill('channel', o.source),
    tags: tag && !(base.tags || []).some(t => t.toLowerCase() === tag.toLowerCase()) ? [...(base.tags || []), tag] : base.tags,
    orders: [order, ...(base.orders || []).filter(x => x.orderId !== o.orderId)],
    updated_at: now, deleted: 0,
  });
}
// The large-order rule: every processed order in the sales cache with
// bigOrderUnits or more units, looked at once (customers-scan.json), makes
// its buyer a customer with the details Linnworks holds. Runs after each
// sales read, in the same queue, so it never walks Linnworks beside one.
let temuGoodsStore = null;
const temuGoods = () => temuGoodsStore || (temuGoodsStore = require('./temugoods.js').create(app.getPath('userData'), retsync));
const cuScanPath = () => path.join(app.getPath('userData'), 'customers-scan.json');
let cuScanned = null;
function cuScanSave() { try { fs.writeFileSync(cuScanPath(), JSON.stringify([...cuScanned].slice(-20000))); } catch { /* next run looks again */ } }
async function customersScan() {
  const cfg = config.load();
  if (!cuOn(cfg)) return { ok: true, added: 0 };
  if (!cuScanned) { try { cuScanned = new Set(JSON.parse(fs.readFileSync(cuScanPath(), 'utf8'))); } catch { cuScanned = new Set(); } }
  salesCacheLoad();
  const min = Math.max(2, Math.round(Number(cfg.customers && cfg.customers.bigOrderUnits) || 5));
  const units = new Map();
  for (const l of salesCache.lines || []) if (l.orderId) units.set(l.orderId, (units.get(l.orderId) || 0) + (Number(l.qty) || 0));
  const todo = [...units].filter(([id, n]) => n >= min && !cuScanned.has(id)).map(([id]) => id).slice(0, 500);
  if (!todo.length) return { ok: true, added: 0 };
  let added = 0;
  try {
    const orders = await new LinnworksClient(cfg.linnworks).ordersWithBuyer(todo);
    for (const o of orders) if (o.units >= min && cuFromOrder(o, 'Large order')) added++;
    for (const id of todo) cuScanned.add(id);
    cuScanSave();
  } catch (e) { return { ok: false, error: e.message, added }; }
  return { ok: true, added };
}
const customersScanQueued = () => { const run = salesWalk.then(() => customersScan()); salesWalk = run.catch(() => {}); return run; };
// sample customers (owner 2026-12-14: "add sample customers"), put in once
// per computer under fixed gids so every station's copy is the same record
// and a delete anywhere sticks
const CU_SAMPLES = [
  { gid: 'SAMPLE:1', name: 'Kevin Tran', company: 'Bay Area Wireless', email: 'kevin@bayareawireless.example', phone: '(510) 555-0142', address: '2210 International Blvd, Oakland, CA 94606', channel: 'Wholesale', tags: ['Sample', 'Wholesaler', 'Tablets'], notes: 'Buys 20 to 50 at a time. Call before shipping.',
    orders: [{ orderId: 'S1-3', reference: 'INV-1042', source: 'Wholesale', day: '2026-12-02', lines: [{ sku: 'T10-128GB-BLACK', qty: 30, price: 104 }] }, { orderId: 'S1-2', reference: 'INV-1017', source: 'Wholesale', day: '2026-11-06', lines: [{ sku: 'X230-256GB-GRAY', qty: 20, price: 172 }, { sku: 'OPEN-BOX-X135-64GB-GRAY', qty: 10, price: 82 }] }] },
  { gid: 'SAMPLE:2', name: 'Marcus Reed', company: '', email: 'm.reed@example.com', phone: '(713) 555-0198', address: '4410 Westheimer Rd, Houston, TX 77027', channel: 'EBAY', tags: ['Sample', 'Repeat buyer'], notes: 'Buys every 2 to 3 months, mostly X230 and X135.',
    orders: [{ orderId: 'S2-2', reference: '24-11982-55103', source: 'EBAY', day: '2026-11-28', lines: [{ sku: 'X230-256GB-GRAY', qty: 2, price: 189 }] }, { orderId: 'S2-1', reference: '24-10377-01822', source: 'EBAY', day: '2026-10-02', lines: [{ sku: 'OPEN-BOX-X135-64GB-GRAY', qty: 1, price: 94 }] }] },
  { gid: 'SAMPLE:3', name: 'Devon King', company: 'DK Mobile', email: 'dking@example.com', phone: '(973) 555-0110', address: '88 Ferry St, Newark, NJ 07105', channel: 'WALMART', tags: ['Sample', 'Large order'], notes: '', auto: 1,
    orders: [{ orderId: 'S3-2', reference: '108829441207731', source: 'WALMART', day: '2026-12-02', lines: [{ sku: 'X230-256GB-GRAY', qty: 5, price: 186 }] }, { orderId: 'S3-1', reference: '108828870031985', source: 'WALMART', day: '2026-10-30', lines: [{ sku: 'X230-256GB-GRAY', qty: 1, price: 189 }] }] },
];
function cuSeedSamples() {
  const cfg = config.load();
  if (cfg.customers && cfg.customers.samplesSeeded) return;
  for (const s of CU_SAMPLES) cuPut({ auto: 0, ...s, created_at: '2026-12-14T00:00:00.000Z', updated_at: '2026-12-14T00:00:00.000Z', deleted: 0 });
  config.save({ customers: { samplesSeeded: true } });
}

// Item costs live in the software, not in Linnworks (owner 2026-10-07):
// one row per SKU in SQLite, newest write wins, every station's writes
// appended to costs-<STATION>.jsonl in the shared folder and merged on read
let costSyncBusy = false;
// how far each shared aux file has been read, per prefix (append-only files)
const auxStates = {};
const auxState = (prefix) => (auxStates[prefix] = auxStates[prefix] || {});
function syncCosts() {
  if (costSyncBusy || !retsync.enabled()) return;
  costSyncBusy = true;
  try {
    for (const rec of retsync.readAuxNew('costs', auxState('costs'))) { if (rec && rec.sku) db.costUpsert(rec); }
    retsync.auxBackfill('costs', () => db.costOwnRows([retsync.stationName(), os.hostname(), stockLogComputer()]));
  } catch { /* folder unreachable: the local costs stand alone */ }
  costSyncBusy = false;
}
// src 'pricing' marks a cost typed on the Pricing tab: Pricing history lists only those
function costPut(sku, cost, by, src) {
  const row = db.costUpsert({ sku, cost, updated_at: wsNow(), station: retsync.enabled() ? retsync.stationName() : stockLogComputer(), by: by || '' });
  if (row) retsync.appendAux('costs', src ? { ...row, src } : row);
  return row;
}
// the Stock sheet and the exports read `cost` off each inventory item;
// Linnworks' own purchasePrice no longer drives anything
function attachCosts(items) {
  syncCosts();
  const costs = db.costsAll();
  for (const it of items || []) {
    const c = costs[String(it.sku || '').toUpperCase()];
    it.cost = c ? Number(c.cost) || 0 : 0;
  }
  return items;
}

// WFS counts from Walmart itself (owner 2026-11-05; why in wfscount.js).
// Walmart's WFS stock is one quick call; the Linnworks listing links that
// say which item each Walmart listing belongs to take seconds, so they ride
// mappingCache for up to 30 minutes. Any failure leaves Linnworks' numbers.
const WFS_TTL_MS = 2 * 60 * 1000;
let wfsTruth = { at: 0, byItem: null, promise: null };
function walmartWfsByItem(cfg) {
  const w = cfg.walmart || {};
  if (!w.clientId || !w.clientSecret) return Promise.resolve(null);
  if (Date.now() - wfsTruth.at < WFS_TTL_MS) return Promise.resolve(wfsTruth.byItem);
  if (wfsTruth.promise) return wfsTruth.promise;
  wfsTruth.promise = (async () => {
    let byItem = wfsTruth.byItem; // a failed read keeps the last good counts
    try {
      const rows = await new walmart.WalmartClient(w).wfsInventory();
      const c = new LinnworksClient(cfg.linnworks);
      const catalog = [];
      for (const ch of (await c.getMappingChannels()).filter(x => /walmart/i.test(x.source))) {
        const key = `${ch.id}|${ch.source}|${ch.subSource}`;
        const hit = mappingCache.get(key);
        let items = hit && Date.now() - hit.at < 30 * 60 * 1000 ? hit.items : null;
        if (!items) { items = await c.getChannelItems(ch.id, ch.source, ch.subSource); mappingCache.set(key, { at: Date.now(), items }); }
        catalog.push(...items);
      }
      byItem = wfsByItem(rows, catalog);
    } catch { /* retried after WFS_TTL_MS */ }
    wfsTruth = { at: Date.now(), byItem, promise: null };
    return byItem;
  })();
  return wfsTruth.promise;
}
// the inventory list with each item's WFS level set from Walmart; the
// Walmart read runs alongside the Linnworks one
async function withWalmartWfs(cfg, itemsPromise) {
  const [items, byItem] = await Promise.all([itemsPromise, walmartWfsByItem(cfg).catch(() => null)]);
  applyWfs(items, byItem);
  return items;
}

// an invoice of Returns › Invoices as a page to print: the page's own sheet
// (renderer/invoicesheet.js and .css) with half-inch margins
function invoicePaper(inv) {
  const r = path.join(__dirname, '..', 'renderer');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${String(inv.number).replace(/[^\w .-]/g, '')}</title><style>${fs.readFileSync(path.join(r, 'invoicesheet.css'), 'utf8')}
@page { size: Letter; margin: 0.5in; } body { margin: 0; } .ivs { width: auto; min-height: 0; padding: 0; }</style></head><body>${require('../renderer/invoicesheet').html(inv, false)}</body></html>`;
}

// the customer's paper: a printable invoice as a PDF the owner picks a
// place for, then opens (Print / Save as PDF)
function wholesaleInvoiceHtml(inv, serials) {
  const money = (n) => `$${Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  const h = (v) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cust = db.wsGetCustomer(inv.customer_gid) || { name: inv.customer_name };
  const goods = inv.lines.reduce((a, l) => a + (l.rate === null ? 0 : l.rate * l.qty), 0);
  const units = inv.lines.reduce((a, l) => a + l.qty, 0);
  const priced = inv.lines.some(l => l.rate !== null) || inv.shipping > 0;
  const rows = inv.lines.map(l => {
    const sn = serials.filter(x => x.sku === l.sku).map(x => x.serial).reverse();
    return `<tr><td class="m">${h(l.sku)}${sn.length ? `<div class="sn">S/N: ${h(sn.join(', '))}</div>` : ''}</td><td>${h(l.title)}</td><td class="r">${l.qty}</td>
      <td class="r">${l.rate === null ? '' : money(l.rate)}</td><td class="r">${l.rate === null ? '' : money(l.rate * l.qty)}</td></tr>`;
  }).join('');
  const d = new Date(inv.created_at);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${h(inv.number)}</title><style>
    body{font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#2F3437;font-size:13px;margin:36px 44px}
    h1{font-size:24px;font-weight:600;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:26px}
    .meta{text-align:right;font-size:13px}.meta b{display:block;font-size:18px}.k{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#787774;margin-bottom:4px}
    .bill{line-height:1.45}.m{font-family:Consolas,Menlo,monospace;font-size:12.5px}
    table{width:100%;border-collapse:collapse;margin-top:6px}th{font-size:10.5px;text-align:left;letter-spacing:.06em;text-transform:uppercase;color:#787774;padding:6px 8px;border-bottom:1.5px solid #2F3437}
    td{padding:8px;border-bottom:1px solid #E4E2DD;vertical-align:top}.r{text-align:right}.sn{font-size:11px;color:#787774;margin-top:3px;font-family:Consolas,Menlo,monospace}
    .tot{width:280px;margin-left:auto;margin-top:14px}.tot div{display:flex;justify-content:space-between;padding:4px 0}.tot .big{border-top:1px solid #2F3437;margin-top:4px;padding-top:8px;font-weight:700;font-size:16px}
    .note{margin-top:26px;font-size:12.5px;color:#555}.void{color:#9F2F2D;font-weight:700;letter-spacing:.1em}
  </style></head><body>
  <div class="top"><div><h1>Invoice${inv.voided_at ? ' <span class="void">VOIDED</span>' : ''}</h1><div class="k" style="margin-top:14px">Bill to</div>
    <div class="bill"><b>${h(cust.name)}</b>${cust.contact ? `<br>${h(cust.contact)}` : ''}${cust.address ? `<br>${h(cust.address).replace(/\n/g, '<br>')}` : ''}${cust.email ? `<br>${h(cust.email)}` : ''}${cust.phone ? `<br>${h(cust.phone)}` : ''}</div></div>
    <div class="meta"><div class="k">Invoice no.</div><b>${h(inv.number || '—')}</b><div class="k" style="margin-top:10px">Date</div>${d.toLocaleDateString('en-US')}${inv.carrier || inv.tracking ? `<div class="k" style="margin-top:10px">Ship via</div>${h([inv.carrier, inv.tracking].filter(Boolean).join(' · '))}` : ''}</div></div>
  <table><thead><tr><th>SKU</th><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="tot"><div><span>Units</span><span>${units}</span></div>${priced ? `<div><span>Goods</span><span>${money(goods)}</span></div>${inv.shipping ? `<div><span>Shipping</span><span>${money(inv.shipping)}</span></div>` : ''}<div class="big"><span>Total</span><span>${money(goods + (inv.shipping || 0))}</span></div>` : ''}</div>
  ${inv.note ? `<div class="note">${h(inv.note).replace(/\n/g, '<br>')}</div>` : ''}
  </body></html>`;
}

/* ---------- open-orders cache (Stock page per-SKU order list) ---------- */

// GetOpenOrders pages through the whole order book, so clicking several SKUs
// in a row reuses one fetch for a minute instead of re-paging every time.
// The fetch covers EVERY stock location (stock routing parks orders at the
// dropship location, and the grid's "In orders" number spans all locations),
// deduped by orderId and tagged with the location they sit at.
const OPEN_ORDERS_TTL_MS = 60 * 1000;
const ZERO_GUID = '00000000-0000-0000-0000-000000000000';
let openOrdersCache = { at: 0, data: null, promise: null };

async function getOpenOrdersCached(cfg) {
  if (openOrdersCache.data && Date.now() - openOrdersCache.at < OPEN_ORDERS_TTL_MS) {
    return openOrdersCache.data;
  }
  if (openOrdersCache.promise) return openOrdersCache.promise; // fetch already in flight
  openOrdersCache.promise = (async () => {
    try {
      const client = new LinnworksClient(cfg.linnworks);
      let locations = [];
      try { locations = await client.getLocations(); } catch { /* fall back to Default only */ }
      // real locations first (their names win the dedupe), zero-GUID Default last
      const targets = [...locations, { id: ZERO_GUID, name: 'Default' }];
      const byOrderId = new Map();
      for (const loc of targets) {
        const orders = await client.listOpenOrders(loc.id);
        for (const o of orders) {
          if (!byOrderId.has(o.orderId)) {
            byOrderId.set(o.orderId, { ...o, locationId: loc.id, locationName: loc.name });
          }
        }
      }
      const data = [...byOrderId.values()];
      openOrdersCache = { at: Date.now(), data, promise: null };
      return data;
    } catch (e) {
      openOrdersCache.promise = null; // failed fetches are not cached
      throw e;
    }
  })();
  return openOrdersCache.promise;
}

/* ---------- embedded marketplace browser pane (Capture page) ---------- */

// A WebContentsView docked beside the capture sheet so the packer opens the
// order's marketplace page (and prints the shipping label) without leaving
// the app. Own persistent session: seller logins survive restarts. Fully
// isolated from app internals - no preload, no node, sandboxed.
const PANE_PARTITION = 'persist:marketplace';
let paneView = null;
let paneAttached = false;

function paneUniquePath(dir, name) {
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  let candidate = path.join(dir, name);
  for (let i = 1; fs.existsSync(candidate); i++) candidate = path.join(dir, `${base} (${i})${ext}`);
  return candidate;
}

function sendPaneState() {
  if (!win || win.isDestroyed() || !paneView) return;
  const wc = paneView.webContents;
  let domain = '';
  try { domain = new URL(wc.getURL()).hostname.replace(/^www\./, ''); } catch { /* about:blank */ }
  win.webContents.send('browser:state', {
    domain, // domain only: raw URLs never reach the UI
    loading: wc.isLoading(),
    canGoBack: wc.navigationHistory.canGoBack(),
    canGoForward: wc.navigationHistory.canGoForward(),
  });
}

// Pane zoom: buttons and Ctrl+wheel share one persisted factor, reapplied on
// every navigation so Chromium's per-site zoom memory can't drift from it.
let paneZoomSaveTimer = null;

function paneSetZoom(dir) {
  const wc = paneView.webContents;
  const cur = wc.getZoomFactor();
  const next = dir === 'reset' ? 1 : dir === 'in' ? cur * 1.1 : cur / 1.1;
  const factor = Math.round(Math.min(3, Math.max(0.3, next)) * 100) / 100;
  wc.setZoomFactor(factor);
  clearTimeout(paneZoomSaveTimer); // wheel spins fire in bursts - settle first
  paneZoomSaveTimer = setTimeout(() => config.save({ browserPane: { zoom: factor } }), 400);
  if (win && !win.isDestroyed()) win.webContents.send('browser:zoom', { factor });
  return factor;
}

function ensurePane() {
  if (paneView) return paneView;
  const ses = session.fromPartition(PANE_PARTITION);
  // Marketplaces distrust the default Electron UA token and expire those
  // logins aggressively: present as the Chrome build this actually is.
  ses.setUserAgent(ses.getUserAgent()
    .replace(/\sElectron\/\S+/i, '')
    .replace(/\s(?:capture[- ]?station|Capture ?Station)\/\S+/i, ''));
  // Login cookies are written lazily; a hard shutdown can lose a fresh
  // sign-in. Flush every 5 minutes (and again at quit) so they stick.
  if (!ensurePane.flushTimer) {
    ensurePane.flushTimer = setInterval(() => ses.cookies.flushStore().catch(() => {}), 5 * 60 * 1000);
  }
  // shipping labels: downloads land in Downloads, the renderer gets a toast
  ses.removeAllListeners('will-download');
  ses.on('will-download', (_e, item) => {
    try {
      item.setSavePath(paneUniquePath(app.getPath('downloads'), item.getFilename() || 'download'));
    } catch { /* Electron picks a path itself */ }
    item.once('done', (_ev, dlState) => {
      if (win && !win.isDestroyed()) {
        win.webContents.send('browser:download', { file: path.basename(item.getSavePath()), state: dlState });
      }
    });
  });
  paneView = new WebContentsView({
    webPreferences: {
      partition: PANE_PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  const wc = paneView.webContents;
  // Ctrl+wheel zooms (Chromium reports it as zoom-changed); the saved factor
  // survives restarts and is re-imposed after every navigation
  wc.on('zoom-changed', (_e, direction) => {
    paneSetZoom(direction === 'in' ? 'in' : 'out');
  });
  wc.on('did-navigate', () => {
    const z = Number((config.load().browserPane || {}).zoom) || 1;
    wc.setZoomFactor(z);
    if (win && !win.isDestroyed()) win.webContents.send('browser:zoom', { factor: z });
  });
  // same copy/paste menu inside the marketplace pane — WITHOUT priming the
  // clipboard watcher: tracking numbers copied here are meant to be captured
  wc.on('context-menu', (_e, params) => {
    const items = [];
    if (params.isEditable) {
      items.push(
        { role: 'cut', enabled: params.editFlags.canCut },
        { role: 'copy', enabled: params.editFlags.canCopy },
        { role: 'paste', enabled: params.editFlags.canPaste },
      );
    } else if ((params.selectionText || '').trim()) {
      items.push({ role: 'copy' });
    }
    if (items.length) items.push({ type: 'separator' });
    items.push({ label: 'Print…', click: () => wc.print() });
    Menu.buildFromTemplate(items).popup({ window: win });
  });
  // Owner privacy filter (2026-08-07): Seller Center's money/performance
  // pages stay hidden from whoever works the pane. The menu links vanish via
  // injected CSS, and any navigation that still reaches them (typed URL, SPA
  // route, popup) bounces back to the order list with a notice. This guards
  // the PANE only — a real browser outside the app is not covered.
  const HIDDEN_PANE_PATHS = [
    '/payments/statements',
    '/payments/capital',
    '/analytics/overview/executive-dashboard',
    '/analytics/sales-insights',
  ];
  const paneHiddenUrl = (u) => {
    try {
      const url = new URL(u);
      return url.hostname.replace(/^www\./, '') === 'seller.walmart.com'
        && HIDDEN_PANE_PATHS.some(p => url.pathname.startsWith(p));
    } catch { return false; }
  };
  const PANE_SAFE_URL = 'https://seller.walmart.com/orders/manage-orders';
  const paneBlockNote = () => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('app:notice', { message: 'That Seller Center page is hidden in DWS Stock' });
    }
  };
  wc.on('will-navigate', (e, u) => {
    if (paneHiddenUrl(u)) { e.preventDefault(); paneBlockNote(); }
  });
  wc.on('did-navigate', (_e, u) => {
    if (paneHiddenUrl(u)) { paneBlockNote(); wc.loadURL(PANE_SAFE_URL).catch(() => {}); }
  });
  wc.on('did-navigate-in-page', (_e, u, isMainFrame) => {
    if (isMainFrame && paneHiddenUrl(u)) { paneBlockNote(); wc.loadURL(PANE_SAFE_URL).catch(() => {}); }
  });
  wc.on('did-finish-load', () => {
    let host = '';
    try { host = new URL(wc.getURL()).hostname.replace(/^www\./, ''); } catch { /* not a page */ }
    if (host !== 'seller.walmart.com') return;
    wc.insertCSS(
      HIDDEN_PANE_PATHS.map(p => `a[href*="${p}"]`).join(', ') + ' { display: none !important; }'
    ).catch(() => { /* purely cosmetic — the nav block is the real gate */ });
  });
  // marketplace login flows open popups; allow them, same isolated session —
  // except popups aimed at hidden pages, which are refused outright
  wc.setWindowOpenHandler(({ url }) => {
    if (paneHiddenUrl(url)) { paneBlockNote(); return { action: 'deny' }; }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        autoHideMenuBar: true,
        webPreferences: { partition: PANE_PARTITION, contextIsolation: true, nodeIntegration: false, sandbox: true },
      },
    };
  });
  for (const ev of ['did-navigate', 'did-navigate-in-page', 'did-start-loading', 'did-stop-loading']) {
    wc.on(ev, sendPaneState);
  }
  // loading-screen lifecycle: the renderer swaps the native view for a DOM
  // panel while a page loads (domain only, never the raw URL)
  const paneDomain = (u) => {
    try { return new URL(u || wc.getURL()).hostname.replace(/^www\./, ''); } catch { return ''; }
  };
  const sendPane = (channel, payload) => {
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
  };
  wc.on('did-start-loading', () => sendPane('browser:loadstart', { domain: paneDomain() }));
  wc.on('did-finish-load', () => sendPane('browser:loadend', { ok: true }));
  wc.on('did-stop-loading', () => sendPane('browser:loadend', { ok: true, fallback: true }));
  wc.on('did-fail-load', (_e, code, desc, url, isMainFrame) => {
    if (!isMainFrame || code === -3) return; // -3 = aborted (redirects, next nav)
    sendPane('browser:loadfail', { code, desc: String(desc || ''), domain: paneDomain(url) });
  });
  // Ctrl+P inside the pane -> Electron print dialog (window.print() from the
  // page itself already opens it natively)
  wc.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.control || input.meta) && String(input.key).toLowerCase() === 'p') {
      event.preventDefault();
      wc.print();
    }
  });
  // popups (packing slips, labels, login flows) need their own print paths:
  // there is no Chrome print preview in Electron, so a popup's in-page print
  // button can come up silent — Ctrl+P and right-click Print… both reach the
  // system dialog instead
  wc.on('did-create-window', (child) => {
    const cwc = child.webContents;
    cwc.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && String(input.key).toLowerCase() === 'p') {
        event.preventDefault();
        cwc.print();
      }
    });
    cwc.on('context-menu', (_e, params) => {
      const items = [];
      if (params.isEditable) {
        items.push(
          { role: 'cut', enabled: params.editFlags.canCut },
          { role: 'copy', enabled: params.editFlags.canCopy },
          { role: 'paste', enabled: params.editFlags.canPaste },
        );
      } else if ((params.selectionText || '').trim()) {
        items.push({ role: 'copy' });
      }
      if (items.length) items.push({ type: 'separator' });
      items.push({ label: 'Print…', click: () => cwc.print() });
      Menu.buildFromTemplate(items).popup({ window: child });
    });
  });
  return paneView;
}

// The renderer owns the pane's geometry: it reserves layout space and reports
// the rectangle (and hides the pane while any dialog is open, since a native
// view always draws above the DOM).
function layoutPane(b) {
  if (!win || win.isDestroyed()) return { ok: false };
  const visible = !!b.visible && !config.load().captureOnly; // sync-mode tool
  if (!visible) {
    if (paneView && paneAttached) {
      win.contentView.removeChildView(paneView);
      paneAttached = false;
      // detaching a FOCUSED native view strands keyboard focus: nothing in
      // the window receives keystrokes until the window refocuses. Hand
      // focus back to the app so dialog inputs type immediately.
      win.webContents.focus();
    }
    return { ok: true, visible: false };
  }
  ensurePane();
  if (!paneAttached) {
    win.contentView.addChildView(paneView);
    paneAttached = true;
  }
  // never past the window's own content box, whatever the renderer sent
  const [cw, ch] = win.getContentSize();
  const x = Math.min(cw, Math.max(0, Math.round(b.x || 0)));
  const y = Math.min(ch, Math.max(0, Math.round(b.y || 0)));
  paneView.setBounds({
    x, y,
    width: Math.max(0, Math.min(cw - x, Math.round(b.width || 0))),
    height: Math.max(0, Math.min(ch - y, Math.round(b.height || 0))),
  });
  sendPaneState();
  return { ok: true, visible: true };
}
// window geometry and zoom changes the renderer's observers might miss:
// ask it to re-measure the pane (the DOM has to be the one to measure)
function wirePaneResync(w) {
  const ask = () => { if (paneAttached && w && !w.isDestroyed()) w.webContents.send('browser:resync'); };
  for (const ev of ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'restore']) w.on(ev, () => setTimeout(ask, 50));
  w.webContents.on('zoom-changed', () => setTimeout(ask, 50));
}

/* ---------- product image add (download in-app: progress, cancel) ---------- */

let imgAbort = null; // AbortController for the in-flight image download

function sendImgProgress(p) {
  if (win && !win.isDestroyed()) win.webContents.send('image:progress', p);
}

// Magic-byte sniff so a 200 OK that is actually an HTML page never gets
// attached to a stock item as its "image".
function imageKind(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return 'png';
  if (buf.slice(0, 4).toString('latin1') === 'GIF8') return 'gif';
  if (buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

// Download an image URL ourselves (instead of letting Linnworks fetch it):
// gives real progress, a cancel button, size/type validation, and keeps the
// raw URL out of the UI. Uploads via the verified Uploader flow afterwards.
async function addImageFromUrl(cfg, { sku, stockItemId, url }) {
  let domain = '';
  try { domain = new URL(url).hostname.replace(/^www\./, ''); } catch { /* fetch will reject it */ }
  imgAbort = new AbortController();
  const userSignal = imgAbort.signal;
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { Accept: 'image/*,*/*;q=0.8' },
      signal: AbortSignal.any([userSignal, AbortSignal.timeout(30000)]),
    });
    if (!res.ok) return { ok: false, error: `Download failed (HTTP ${res.status})` };
    const total = Number(res.headers.get('content-length')) || 0;
    const ctype = String(res.headers.get('content-type') || '').toLowerCase();
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    let lastTick = 0;
    sendImgProgress({ phase: 'downloading', source: domain, received: 0, total });
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(Buffer.from(value));
      received += value.length;
      if (received > 8 * 1024 * 1024) {
        imgAbort.abort();
        return { ok: false, error: 'Image is larger than 8 MB - use a smaller one.' };
      }
      const now = Date.now();
      if (now - lastTick > 120) {
        lastTick = now;
        sendImgProgress({ phase: 'downloading', source: domain, received, total });
      }
    }
    const buf = Buffer.concat(chunks);
    const kind = imageKind(buf) || (ctype.startsWith('image/') ? ctype.split(';')[0].slice(6) : null);
    if (!kind) return { ok: false, error: 'That link is not an image.' };
    sendImgProgress({ phase: 'uploading', source: domain, received: buf.length, total: buf.length });
    const client = new LinnworksClient(cfg.linnworks);
    const ext = kind === 'jpeg' ? 'jpg' : kind;
    const mime = `image/${kind}`;
    await client.addItemImage(stockItemId, buf, `${sku || 'item'}.${ext}`, mime);
    return { ok: true, bytes: buf.length, domain, dataUrl: `data:${mime};base64,${buf.toString('base64')}` };
  } catch (e) {
    if (userSignal.aborted) return { ok: false, canceled: true };
    if (e.name === 'TimeoutError' || (e.cause && e.cause.name === 'TimeoutError')) {
      return { ok: false, error: 'Download timed out after 30s.' };
    }
    return { ok: false, error: e.message };
  } finally {
    imgAbort = null;
  }
}

/* ---------- receiving sessions ---------- */

// A receiving session is the list of goods checked in at the warehouse door.
// Finishing writes a JSON audit file locally and (optionally) notifies the
// owner via a Make.com webhook; POs are raised manually in Linnworks from that.

function receivingFolder() {
  const cfg = config.load();
  return (cfg.receiving && cfg.receiving.folder)
    || path.join(app.getPath('documents'), 'Capture Station', 'receiving');
}

// POST a JSON body to a webhook: 10s timeout, one retry (receiving sessions
// and low-stock alerts share this).
async function postJsonWebhook(url, session) {
  let lastError = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(session),
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) return { ok: true };
      lastError = `webhook responded ${res.status}`;
    } catch (e) {
      lastError = e.name === 'TimeoutError' ? 'webhook timed out after 10s' : e.message;
    }
  }
  return { ok: false, error: lastError };
}

async function finishReceiving(payload) {
  const lines = ((payload && payload.lines) || [])
    .map(l => ({
      sku: String(l.sku || '').trim().slice(0, 100),
      title: String(l.title || '').trim().slice(0, 300),
      qty: Number(l.qty),
    }))
    .filter(l => l.sku && Number.isInteger(l.qty) && l.qty > 0);
  if (!lines.length) return { ok: false, error: 'Add at least one line with a SKU and quantity.' };

  const now = new Date();
  const session = {
    id: `rcv-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    station: os.hostname(),
    finishedAt: now.toISOString(),
    // shipment-level extras from the worksheet header/notes (empty when unused)
    reference: String((payload && payload.reference) || '').trim().slice(0, 200),
    trackingNumber: String((payload && payload.trackingNumber) || '').trim().slice(0, 100),
    notes: String((payload && payload.notes) || '').trim().slice(0, 1000),
    lines,
    status: 'pending',
  };
  const folder = receivingFolder();
  // ISO timestamp in the filename, with ':' swapped out for Windows
  const file = path.join(folder, `receiving-session-${now.toISOString().replace(/:/g, '-')}.json`);
  try {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(session, null, 2), 'utf8');
  } catch (e) {
    return { ok: false, error: `Could not save the session file: ${e.message}` };
  }

  const url = ((config.load().receiving || {}).webhookUrl || '').trim();
  const webhook = url ? await postJsonWebhook(url, session) : null; // null = not configured
  if (webhook) {
    // audit the webhook outcome into the session file for the history list
    try {
      session.webhook = { ...webhook, at: new Date().toISOString() };
      fs.writeFileSync(file, JSON.stringify(session, null, 2), 'utf8');
    } catch { /* file already saved; webhook result still returned live */ }
  }
  return { ok: true, id: session.id, path: file, lines: lines.length, webhook };
}

// Past receipts: parse every session file in the folder, newest first.
// Malformed or unreadable files are skipped rather than breaking the list.
function listReceivingSessions(limit = 200) {
  const folder = receivingFolder();
  let names = [];
  try {
    names = fs.readdirSync(folder).filter(f => /^receiving-session-.+\.json$/i.test(f));
  } catch {
    return { ok: true, folder, sessions: [] }; // folder missing = nothing received yet
  }
  const sessions = [];
  for (const name of names) {
    try {
      const s = JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
      if (!s || typeof s !== 'object') continue;
      sessions.push({
        file: name,
        id: String(s.id || ''),
        station: String(s.station || ''),
        finishedAt: String(s.finishedAt || ''),
        reference: String(s.reference || ''),
        trackingNumber: String(s.trackingNumber || ''),
        notes: String(s.notes || ''),
        status: String(s.status || 'pending'),
        webhook: s.webhook && typeof s.webhook === 'object'
          ? { ok: !!s.webhook.ok, error: String(s.webhook.error || '') }
          : null,
        lines: (Array.isArray(s.lines) ? s.lines : []).map(l => ({
          sku: String((l && l.sku) || ''),
          title: String((l && l.title) || ''),
          qty: Number(l && l.qty) || 0,
        })),
      });
    } catch { /* malformed JSON: skip this file */ }
  }
  sessions.sort((a, b) => String(b.finishedAt).localeCompare(String(a.finishedAt)));
  return { ok: true, folder, sessions: sessions.slice(0, limit) };
}

// Pull the Grok Bot webhook from returns-sync when another station wrote a
// newer copy, and write this computer's copy when Settings has Drive sync on.
function syncGrokBotDrive({ write = false } = {}) {
  const cfg = config.load();
  const folder = String((cfg.returnsSync || {}).folder || '').trim();
  if (!folder) return cfg;
  const gb = cfg.grokBot || {};
  const remote = grokbotsync.read(folder);
  const localReady = !!(gb.webhookUrl && gb.webhookKey);
  const remoteReady = !!(remote && remote.webhookUrl && remote.webhookKey);
  const remoteNewer = remoteReady && remote.updatedAt && String(remote.updatedAt) > String(gb.driveAt || '');
  if (remoteReady && (!localReady || remoteNewer)) {
    config.save({ grokBot: { webhookUrl: remote.webhookUrl, webhookKey: remote.webhookKey, driveAt: remote.updatedAt || new Date().toISOString() } });
  }
  const now = config.load().grokBot || {};
  if (write && now.syncDrive && now.webhookUrl && now.webhookKey) {
    const wrote = grokbotsync.write(folder, now, String((cfg.returnsSync || {}).station || '').trim());
    if (wrote && wrote.ok) config.save({ grokBot: { driveAt: wrote.updatedAt } });
  }
  return config.load();
}

// Mirror the returns ledger to a CSV beside the other exports.
// shared returns folder (Google Drive / OneDrive / a network share):
// boot + every settings change re-point the sync engine; folder events
// wake the renderer with exactly which returns moved
function startRetSync() {
  const cfg = config.load();
  const res = retsync.configure({
    sync: cfg.captureOnly ? null : cfg.returnsSync,
    database: db,
    userData: app.getPath('userData'),
    writeCsv: writeReturnsCsv,
    changed: (summary) => { if (win && !win.isDestroyed()) win.webContents.send('returns:syncChanged', summary); },
  });
  retsyncMissed = (res && res.missed) || 0;
  // the shared label record reads and writes the same folder
  labelshare.configure({ sync: retsync, database: db, userData: app.getPath('userData') });
  // LAN presence rides the same folder: online avatars, who-is-in-which-row,
  // and edit pings that poke the rescan ahead of the cloud drive. An edit
  // ping carries no data — the peer's file may not have SYNCED yet, so the
  // rescan retries a few times; the folder watcher covers the stragglers.
  const sync = cfg.captureOnly ? null : cfg.returnsSync;
  listingdrafts.configure({ userData: app.getPath('userData') });
  syncGrokBotDrive({ write: false });
  presence.configure({
    folder: sync && sync.folder,
    station: retsync.stationName(),
    onUpdate: (snap) => { if (win && !win.isDestroyed()) win.webContents.send('presence:update', snap); },
    onRemoteEdit: () => {
      for (const delay of [400, 2500, 7000]) {
        setTimeout(() => { try { retsync.rescan(writeReturnsCsv); } catch { /* watcher covers it */ } }, delay);
      }
    },
  });
}

function writeReturnsCsv() {
  try {
    const folder = csvFolder();
    fs.mkdirSync(folder, { recursive: true });
    const lines = ['date,order_number,source,customer,tracking,sku,condition,target_sku,qty,price,received_by,note,unmatched,dispute_settlement'];
    // every return, not the newest 1000: past that the oldest silently
    // fell off the CSV (owner 2026-10-22; the returns room logs ~30 a day)
    for (const r of db.listReturns(1e9).slice().reverse()) {
      // a PO-only return has no item lines: one placeholder row keeps it in the CSV
      const its = r.items.length ? r.items : [{ sku: '', condition: '', targetSku: '', qty: '', price: null, note: '' }];
      for (const it of its) {
        lines.push([
          r.created_at, r.order_number, r.source, r.customer, r.tracking || '',
          it.sku, it.condition, it.targetSku, it.qty,
          it.price != null ? it.price : '', r.received_by || '',
          it.note || r.note || '', r.unmatched ? 'yes' : '',
          it.settle ? it.settle : '',
        ].map(csvEscape).join(','));
      }
    }
    fs.writeFileSync(path.join(folder, 'returns.csv'), lines.join('\r\n'), 'utf8');
  } catch { /* CSV locked in Excel: the DB still has the log */ }
}

/* ---------- clipboard watcher ---------- */

function matchOrder(text) {
  const cfg = config.load();
  for (const p of config.compile(cfg.orderPatterns)) {
    if (p.re.test(text)) return p.channel;
  }
  return null;
}

function startClipboardWatcher() {
  // test isolation: whatever is on the DESKTOP's clipboard when a test run
  // launches is not test input — prime the watcher so it only reacts to
  // changes made during the run (a real PO# on the clipboard once seeded a
  // phantom row into an e2e queue check, 2026-08-05)
  if (IS_TEST_RUN) {
    try { lastClipboardText = clipboard.readText(); } catch { /* ignore */ }
  }
  const poll = () => {
    // Clipboard auto-capture belongs to capture-only stations, where copying
    // IS the input method. In sync mode the queue is fed by the Linnworks
    // import and tracking goes into the row's inline box - a background
    // clipboard reader would only invite accidental captures.
    if (!config.load().captureOnly) return;
    let text;
    try { text = clipboard.readText(); } catch { return; }
    if (lastClipboardText === null) { lastClipboardText = text; return; } // ignore whatever was copied before launch
    if (text === lastClipboardText) return;
    lastClipboardText = text;
    // test isolation: the desktop clipboard stays live during a suite run
    // (the user keeps working) — only values the suite itself wrote count
    if (IS_TEST_RUN && text !== testClipboardAllow) return;
    const trimmed = (text || '').trim();
    if (!trimmed || trimmed.length > 200) return;
    const channel = matchOrder(trimmed);
    if (channel) {
      ingestOrder(channel, trimmed);
      return;
    }
    // Copied tracking fills the open row, so tracking can be copied from the
    // marketplace page just like the order number (no scanner needed).
    if (currentRowId) {
      if (classifyTracking(trimmed)) {
        const res = handleScan({ text: trimmed, force: false });
        if (res.ok && win && !win.isDestroyed()) {
          win.webContents.send('tracking:detected', { row: res.row, carrier: res.carrier });
        }
        return;
      }
      const clipped = detectClippedTracking(trimmed);
      if (clipped) {
        if (win && !win.isDestroyed()) {
          win.webContents.send('tracking:clipped', {
            message: `POSSIBLE COPY MISTAKE: ${trimmed} ${clipped}. Not saved - copy it again.`,
          });
        }
        return;
      }
    }
    ignoredLog.push({ at: new Date().toISOString(), text: trimmed.slice(0, 120) });
    if (ignoredLog.length > 200) ignoredLog.shift();
    if (win && !win.isDestroyed()) win.webContents.send('clipboard:ignored', { text: trimmed.slice(0, 120) });
  };
  clipboardTimer = setInterval(poll, config.load().clipboardPollMs || 300);
}

function ingestOrder(channel, orderNumber, { force = false } = {}) {
  const existing = db.findByOrderNumber(orderNumber);
  if (existing) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('order:duplicate', { orderNumber, existing });
    }
    return;
  }
  if (!force) {
    const similar = db.findSimilarOrder(orderNumber);
    if (similar) {
      if (win && !win.isDestroyed()) {
        win.webContents.send('order:similar', { channel, orderNumber, similar });
      }
      return;
    }
  }
  const row = db.createRow({ channel, orderNumber });
  currentRowId = row.id;
  undoStack.push({ type: 'createRow', rowId: row.id });
  if (win && !win.isDestroyed()) win.webContents.send('order:detected', { row });
  pushState();
}

/* ---------- scan classification ---------- */

function classifyTracking(text) {
  const cfg = config.load();
  for (const p of config.compile(cfg.trackingPatterns)) {
    if (p.re.test(text)) return p.carrier;
  }
  return null;
}

// A value one character away from a valid tracking format is almost certainly
// a clipped copy/scan (e.g. "ZF98..." = UPS missing its leading 1), not some
// unknown carrier. These are rejected outright instead of offering Save anyway.
function detectClippedTracking(value) {
  if (value.length < 10 || classifyTracking(value)) return null;
  const front1 = classifyTracking('1' + value);
  if (front1) return `looks like ${front1} tracking missing its first character`;
  const front9 = classifyTracking('9' + value);
  if (front9) return `looks like ${front9} tracking missing its first character`;
  if (/^1Z[A-HJ-NP-Z0-9]{15}$/i.test(value)) return 'looks like UPS tracking missing its last character';
  return null;
}

function handleScan({ text, force }) {
  const value = String(text || '').trim();
  if (!value) return { ok: false, error: 'Empty scan.' };
  if (!currentRowId) {
    // No row waiting for tracking: an order number typed/pasted into the scan
    // box opens a new order, same as copying it from the marketplace page.
    // (With a row open, tracking wins - a 15-digit PO and FedEx tracking are
    // format-identical, and the open row means a label scan is expected.)
    const channel = matchOrder(value);
    if (channel) {
      const existing = db.findByOrderNumber(value);
      if (existing) {
        return { ok: false, clipped: true, error: `DUPLICATE ORDER: ${value} was already captured (${existing.status}). Not added.` };
      }
      const similar = db.findSimilarOrder(value);
      if (similar) {
        return { ok: false, clipped: true, error: `POSSIBLE COPY MISTAKE: ${value} looks like a piece of ${similar.order_number}. Not added - check the number.` };
      }
      ingestOrder(channel, value, { force: true });
      return { ok: true, kind: 'order' };
    }
    return { ok: false, error: 'No open order. Copy the order number from the marketplace page first.' };
  }
  const row = db.getRow(currentRowId);
  if (!row) { currentRowId = null; return { ok: false, error: 'Open order disappeared. Copy the order number again.' }; }

  const carrier = classifyTracking(value);
  if (!carrier && !force) {
    const clipped = detectClippedTracking(value);
    if (clipped) {
      return {
        ok: false, clipped: true,
        error: `POSSIBLE COPY MISTAKE: ${value} ${clipped}. Not saved - copy or scan it again.`,
      };
    }
    return {
      ok: false, needsConfirm: true, kind: 'tracking', value,
      reason: 'That does not match any known tracking format (UPS 1Z…, USPS, FedEx). Save it as tracking anyway?',
    };
  }
  const updated = db.setTracking(row.id, value, carrier || '');
  undoStack.push({ type: 'setTracking', rowId: row.id, prev: { tracking: row.tracking, carrier: row.carrier } });
  currentRowId = null; // order complete: copy the next PO# to continue
  pushState();
  return { ok: true, kind: 'tracking', carrier: carrier || '', row: updated };
}

function handleUndo() {
  const action = undoStack.pop();
  if (!action) return { ok: false, error: 'Nothing to undo.' };
  const row = db.getRow(action.rowId);
  let message = '';
  switch (action.type) {
    case 'createRow':
      if (row) db.deleteRow(row.id);
      if (currentRowId === action.rowId) currentRowId = null;
      message = row ? `Removed order ${row.order_number}` : 'Removed order';
      break;
    case 'setTracking':
      if (row) {
        db.setTracking(row.id, action.prev.tracking || '', action.prev.carrier || '');
        currentRowId = row.id; // reopen so the corrected label can be scanned
        message = `Cleared tracking on ${row.order_number}`;
      }
      break;
  }
  pushState();
  return { ok: true, message };
}

/* ---------- CSV export ---------- */

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function exportCsv() {
  const rows = db.todayRows();
  const day = db.localDay();
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export today to CSV',
    defaultPath: path.join(app.getPath('documents'), `capture-${day}.csv`),
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  fs.writeFileSync(filePath, buildCsvContent(rows), 'utf8');
  return { ok: true, path: filePath, count: rows.length };
}

/* ---------- channel SKU export ----------
   Every listing on one marketplace channel as a CSV (owner 2026-09-30: "I
   just want a list of all the channel SKUs"). Row building lives in
   chskus-csv.js; this is the Linnworks fetch + save dialog around it. */
// condition: '' = every mapped listing; 'New' or a stockViews label = only
// that slice (the Stock page's active chip rides along on the button)
async function exportChannelSkus(channel, condition = '') {
  const { LABELS, buildChannelSkuRows, buildChannelSkuCsv, buildChannelSkuXlsx } = require('./chskus-csv.js');
  const key = String(channel || '').toLowerCase();
  const label = LABELS[key];
  if (!label) return { ok: false, error: `Unknown channel: ${channel}` };
  const cfg = config.load();
  if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
  const day = db.localDay();
  const cond = String(condition || '').trim();
  const slug = cond ? '-' + cond.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : '';
  // Excel workbook by default (styled header, sized columns, filters —
  // owner 2026-09-30: the CSV opened "too plain"); CSV stays a pick away
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: `Export ${label} channel SKUs${cond ? ` (${cond})` : ''}`,
    defaultPath: path.join(app.getPath('documents'), `${key}-channel-skus${slug}-${day}.xlsx`),
    filters: [{ name: 'Excel workbook', extensions: ['xlsx'] }, { name: 'CSV', extensions: ['csv'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  try {
    const client = new LinnworksClient(cfg.linnworks);
    const items = attachCosts(await client.listInventory());
    const channels = (await client.getMappingChannels()).filter(c => new RegExp(key, 'i').test(c.source));
    const feeds = [];
    for (const ch of channels) {
      try { feeds.push({ channel: ch, rows: await client.getChannelItems(ch.id, ch.source, ch.subSource) }); } catch { /* the link records still export */ }
    }
    // the link records cover in-stock items; a stale scan refreshes first so
    // a listing linked today is in the file
    let recs = {};
    try { recs = (await runUnlistedScanShared(cfg)).chrecs || {}; } catch { /* feed rows alone */ }
    // the Cost column rides along only from a station with the Cost tick
    const withCost = !!(cfg.pages && cfg.pages.cost);
    const rows = buildChannelSkuRows(key, items, feeds, recs, { views: cfg.stockViews, condition: cond, locationId: cfg.linnworks.locationId });
    if (/\.csv$/i.test(filePath)) fs.writeFileSync(filePath, buildChannelSkuCsv(rows, { cost: withCost }), 'utf8');
    else fs.writeFileSync(filePath, buildChannelSkuXlsx(rows, `${label} channel SKUs`, { cost: withCost }));
    return { ok: true, path: filePath, count: rows.length, channel: label, condition: cond };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// Every Linnworks inventory item with its channel mappings (owner
// 2026-10-09): SKUs sheet + Mappings sheet. The catalog feeds and the
// unlisted scan's link records cover the in-stock items; items the scan
// skipped (zero stock) get their link records read one by one here, with
// progress, so an out-of-stock SKU's mappings are in the file too.
async function exportLinnworksSkus() {
  const { buildSkuExport, buildSkuExportXlsx, buildSkuExportCsv } = require('./chskus-csv.js');
  const cfg = config.load();
  if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
  const day = db.localDay();
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export Linnworks SKUs with channel mappings',
    defaultPath: path.join(app.getPath('documents'), `linnworks-skus-${day}.xlsx`),
    filters: [{ name: 'Excel workbook', extensions: ['xlsx'] }, { name: 'CSV (two files)', extensions: ['csv'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  const tell = (p) => { if (win && !win.isDestroyed()) win.webContents.send('export:progress', p); };
  try {
    const client = new LinnworksClient(cfg.linnworks);
    tell({ stage: 'inventory' });
    const items = attachCosts(await client.listInventory());
    const channels = await client.getMappingChannels();
    const feeds = [];
    for (const ch of channels) {
      tell({ stage: 'feed', detail: `${ch.source}${ch.subSource ? ' · ' + ch.subSource : ''}` });
      try { feeds.push({ channel: ch, rows: await client.getChannelItems(ch.id, ch.source, ch.subSource) }); } catch { /* the link records still export */ }
    }
    let recs = {};
    tell({ stage: 'links' });
    try { recs = (await runUnlistedScanShared(cfg)).chrecs || {}; } catch { /* feed rows alone */ }
    // items the scan did not cover and no feed row points at: read their links now
    const linkedByFeed = new Set();
    for (const f of feeds) for (const r of f.rows) if (r.linkedItemId) linkedByFeed.add(r.linkedItemId);
    const todo = items.filter(it => it.stockItemId && !recs[it.stockItemId] && !linkedByFeed.has(it.stockItemId));
    const extra = {};
    for (let i = 0; i < todo.length; i++) {
      tell({ stage: 'items', done: i, total: todo.length });
      try { extra[todo[i].stockItemId] = await client.getChannelSkus(todo[i].stockItemId); } catch { /* that item exports without mappings */ }
    }
    tell({ stage: 'write' });
    const withCost = !!(cfg.pages && cfg.pages.cost);
    const data = buildSkuExport(items, feeds, recs, extra, { locationId: cfg.linnworks.locationId });
    if (/\.csv$/i.test(filePath)) {
      const csv = buildSkuExportCsv(data, { cost: withCost });
      fs.writeFileSync(filePath, csv.skus, 'utf8');
      fs.writeFileSync(filePath.replace(/\.csv$/i, '-mappings.csv'), csv.mappings, 'utf8');
    } else {
      fs.writeFileSync(filePath, buildSkuExportXlsx(data, { cost: withCost }));
    }
    return { ok: true, path: filePath, skus: data.skuRows.length, mappings: data.mapRows.length };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    tell({ stage: 'done' });
  }
}

// Every Linnworks SKU with its last 30 days of sales (owner 2026-10-19):
// stock, pace, days left and a suggested order per SKU, a Daily sheet and
// an About sheet, built to decide purchasing from (in Claude too). The
// sales come through querySales, so a station whose Overview already
// walked the 30 days answers from its cache.
async function exportSalesStock() {
  const { buildSalesExport, buildSalesExportXlsx, buildSalesExportCsv } = require('./sales-export.js');
  const cfg = config.load();
  if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
  const day = db.localDay();
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export SKUs with 30-day sales',
    defaultPath: path.join(app.getPath('documents'), `skus-sales-30d-${day}.xlsx`),
    filters: [{ name: 'Excel workbook', extensions: ['xlsx'] }, { name: 'CSV (three files)', extensions: ['csv'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  const tell = (p) => { if (win && !win.isDestroyed()) win.webContents.send('export:progress', p); };
  try {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    tell({ stage: 'sales' });
    const sales = await querySales(db.localDay(from), day, false, (p) => {
      if (p.stage === 'pages') tell({ stage: 'sales', detail: p.pages ? `page ${p.page} of ${p.pages}` : `page ${p.page}` });
      else if (p.stage === 'orders') tell({ stage: 'sales', detail: `order ${Math.min(p.orders, p.done + 1).toLocaleString()} of ${p.orders.toLocaleString()}` });
    });
    if (!sales.ok) throw new Error(sales.error || 'sales unavailable');
    tell({ stage: 'inventory' });
    const items = attachCosts(await withWalmartWfs(cfg, new LinnworksClient(cfg.linnworks).listInventory()));
    tell({ stage: 'write' });
    const withCost = !!(cfg.pages && cfg.pages.cost);
    const data = buildSalesExport(items, sales.lines, {
      now, days: 30,
      locationId: cfg.linnworks.locationId, locationName: cfg.linnworks.locationName,
      leadDays: (cfg.reorder || {}).leadTimeDays, coverDays: (cfg.reorder || {}).coverDays,
    });
    if (/\.csv$/i.test(filePath)) {
      const csv = buildSalesExportCsv(data, { cost: withCost });
      fs.writeFileSync(filePath, csv.skus, 'utf8');
      fs.writeFileSync(filePath.replace(/\.csv$/i, '-daily.csv'), csv.daily, 'utf8');
      fs.writeFileSync(filePath.replace(/\.csv$/i, '-about.csv'), csv.about, 'utf8');
    } else {
      fs.writeFileSync(filePath, buildSalesExportXlsx(data, { cost: withCost }));
    }
    const toBuy = data.rows.filter(r => r.status === 'Out of stock' || r.status === 'Order now').length;
    return { ok: true, path: filePath, skus: data.rows.length, toBuy };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    tell({ stage: 'done' });
  }
}

/* ---------- sync ---------- */

async function triggerSync(trigger, ids) {
  if (isRunning()) return { error: 'Sync already running' };
  pushState();
  const summary = await runSync({
    trigger,
    ids,
    onProgress: (p) => { if (win && !win.isDestroyed()) win.webContents.send('sync:progress', p); },
  });
  if (win && !win.isDestroyed()) win.webContents.send('sync:done', summary);
  pushState();
  return summary;
}

/* ---------- open-order auto-import (Capture work queue) ---------- */

// Linnworks open orders drop onto the Capture page as pending rows, so the
// packer's list IS the to-do list: click the PO#, make the label, copy the
// tracking. Rows the user never touched disappear again if their order
// leaves open orders (cancelled / processed elsewhere).
let orderMeta = {}; // reference -> { source, locationId, locationName, items: [{sku, qty}] }

/* ---------- delete an order line = cancel it in Linnworks (owner
   2026-12-01: "make the delete button cancel it on linnworks too. Before
   deleting, give a warning as well") ----------
   The line's order is looked up fresh for the warning (rows:deleteCheck),
   and rows:delete cancels only the order that warning named. */

// Orders cancelled from here in the last few minutes. An order list fetched
// just before the cancel can still carry them, and importing from it would
// put the deleted line straight back.
const cancelledHere = new Map(); // Linnworks order id -> when
const CANCELLED_HOLD_MS = 10 * 60 * 1000;
function justCancelled(orderId) {
  const at = cancelledHere.get(String(orderId));
  if (!at) return false;
  if (Date.now() - at < CANCELLED_HOLD_MS) return true;
  cancelledHere.delete(String(orderId));
  return false;
}

// The open Linnworks order behind an order line: { orderId, numOrderId,
// locationId, locationName, items }, null when it is open nowhere,
// { ambiguous: true } when the PO# has several open parts and the line
// names none of them, or { excluded: true, locationName } when it sits at
// a location the order list leaves out (WFS FULFILLED: Walmart ships and
// cancels those itself). A part that belongs to another line is never
// returned: a split order's parts each have their own line and are
// cancelled one at a time.
async function openOrderForRow(client, cfg, row) {
  const ref = String(row.order_number || '').trim();
  if (!ref) return null;
  const want = String(row.lw_order_id || '');
  const m = (want && orderMeta[`${ref}#${want}`]) || orderMeta[ref] || {};
  const at = async (id, name) => {
    const o = await client.findOpenOrder(ref, id, want);
    // findOpenOrder falls back to a near match; only the exact PO# counts
    if (!o || String(o.reference || '').trim() !== ref) return null;
    return { orderId: String(o.orderId), numOrderId: o.numOrderId, locationId: id, locationName: name || '', items: o.items || [] };
  };
  // the usual case in one call: the line's own part, where the order list last saw it
  if (want && m.locationId) {
    const o = await at(m.locationId, m.locationName);
    if (o && o.orderId === want) return o;
  }
  let locations = [];
  try { locations = await client.getLocations(); } catch { /* the locations already known are still searched */ }
  const sr = cfg.stockRouting || {};
  const names = new Map(locations.map(l => [l.id, l.name]));
  if (cfg.linnworks.locationId) names.set(cfg.linnworks.locationId, names.get(cfg.linnworks.locationId) || cfg.linnworks.locationName || '');
  if (sr.fallbackLocationId) names.set(sr.fallbackLocationId, names.get(sr.fallbackLocationId) || sr.fallbackLocationName || '');
  // real locations first; the zero id ("Default") repeats orders held elsewhere
  const ids = [...new Set([cfg.linnworks.locationId, sr.fallbackLocationId, ...locations.map(l => l.id)].filter(id => id && id !== ZERO_GUID)), ZERO_GUID];
  const leftOut = new Set(((cfg.orderImport || {}).excludeLocationNames || []).map(n => String(n).trim().toLowerCase()).filter(Boolean));
  const found = new Map();
  let excluded = null;
  for (const id of ids) {
    const o = await at(id, id === ZERO_GUID ? 'Default' : names.get(id));
    if (!o || found.has(o.orderId) || (excluded && excluded.orderId === o.orderId)) continue;
    if (leftOut.has(String(o.locationName || '').trim().toLowerCase())) { excluded = o; continue; }
    if (want && o.orderId === want) return o;
    found.set(o.orderId, o);
  }
  const mine = [...found.values()].filter(o => {
    const owner = db.findByOrderAndPart(ref, o.orderId);
    return !owner || owner.id === row.id;
  });
  if (mine.length > 1) return { ambiguous: true };
  return mine[0] || (excluded ? { excluded: true, locationName: excluded.locationName } : null);
}

// why a delete leaves Linnworks alone on this computer, or '' when it may cancel there
function deleteStaysLocal(cfg, row) {
  if (cfg.captureOnly) return 'captureOnly';
  if (!cfg.linnworks.applicationId) return 'notConnected';
  if (cfg.dryRun) return 'dryRun';
  if (row.status === 'synced') return 'processed';
  return '';
}

// Orders the router WANTED to move but Linnworks refused (locked/parked):
// refreshed after every routing pass from its error strings, surfaced as a
// PARKED chip on the row. Self-clears once the order unparks or moves.
let routerRefusedRefs = new Set();

// Marketplace deep links. kind 'return' uses the returns templates (falling
// back to the order link when a channel has none). Walmart's returns search
// is date-bounded, so {from}/{to} carry a rolling 180-day window — doubly
// encoded, because the whole filter blob is an encoded JSON string.
function buildMarketUrl(cfg, channel, po, kind) {
  const ch = String(channel || '').toLowerCase();
  // kind 'case': po carries the dispute case number, and there is no
  // fallback — a case number means nothing to the order-search pages
  // kind 'txn': the marketplace's payments / transactions search for the
  // PO (Recovery's PO# menu); no fallback to the order page either
  const tpl = String(kind === 'case'
    ? (cfg.caseUrlTemplates || {})[ch] || ''
    : kind === 'txn'
      ? (cfg.txnUrlTemplates || {})[ch] || ''
      : (kind === 'return' ? (cfg.returnUrlTemplates || {})[ch] : '')
        || (cfg.orderUrlTemplates || {})[ch] || ''
  ).trim();
  if (!tpl || !/^https:\/\//i.test(tpl)) return '';
  if (kind === 'case') return tpl.replace('{case}', encodeURIComponent(String(po)));
  const pad = (n) => String(n).padStart(2, '0');
  const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const enc2 = (s) => encodeURIComponent(encodeURIComponent(s));
  const now = new Date();
  return tpl
    .replace('{po}', encodeURIComponent(String(po)))
    .replace('{from}', enc2(`${day(new Date(now.getTime() - 180 * 86400000))}T00:00:00+00:00`))
    .replace('{to}', enc2(`${day(now)}T23:59:59+00:00`));
}

function updateRouterRefusals(res) {
  const refused = new Set();
  for (const err of (res && res.errors) || []) {
    const m = /Order '(\d+)'/.exec(String(err));
    if (!m) continue;
    const numId = Number(m[1]);
    const hit = (openOrdersCache.data || []).find(o => o.numOrderId === numId);
    if (hit) refused.add(String(hit.reference).trim());
  }
  routerRefusedRefs = refused;
}

// sku -> main image URL, from the inventory list (cached 10 min): gives the
// capture queue its item thumbnails without hammering the API
let skuImageCache = { at: 0, map: null, skus: null, promise: null };

async function loadInventoryCache(cfg) {
  if (skuImageCache.map && Date.now() - skuImageCache.at < 10 * 60 * 1000) return skuImageCache;
  if (skuImageCache.promise) return skuImageCache.promise;
  skuImageCache.promise = (async () => {
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const items = await client.listInventory();
      const map = {};
      const skus = [];
      for (const it of items) {
        if (it.sku) skus.push(it.sku);
        if (it.image) map[it.sku] = it.image;
      }
      skuImageCache = { at: Date.now(), map, skus, promise: null };
      return skuImageCache;
    } catch {
      skuImageCache.promise = null;
      return skuImageCache;
    }
  })();
  return skuImageCache.promise;
}

async function getSkuImages(cfg) {
  return (await loadInventoryCache(cfg)).map || {};
}

async function getInventorySkus(cfg) {
  return (await loadInventoryCache(cfg)).skus || [];
}

function sourceToChannel(source) {
  const s = String(source || '').toLowerCase();
  if (s.includes('walmart')) return 'walmart';
  if (s.includes('ebay')) return 'ebay';
  if (s.includes('temu')) return 'temu';
  return s || 'other';
}

/* ---- saved packages (owner 2026-10-20): the box, weight and size an item
   ships in, remembered for the next time it ships. Keyed by the item, or by
   the exact mix of items on a multi-item order ("A15-64GB-BLACK×2 +
   CHG-25W-USBC"). Kept here and in the shared folder, so every desktop has
   them; not in Linnworks, whose weight units belong to its own shipping
   rules. Newest save for a key wins. */
function shipPkgPath() { return path.join(app.getPath('userData'), 'ship-packages.json'); }
function loadShipPkgs() {
  try { const j = JSON.parse(fs.readFileSync(shipPkgPath(), 'utf8')); return Array.isArray(j) ? j : []; }
  catch { return []; }
}
function shipPkgKey(items) {
  const parts = (items || []).filter(it => it && it.sku)
    .map(it => `${String(it.sku).trim().toUpperCase()}${(Number(it.quantity ?? it.qty) || 1) > 1 ? `×${Number(it.quantity ?? it.qty)}` : ''}`);
  return parts.sort().join(' + ');
}
function shipPkgKeyClean(key) { return String(key || '').trim().toUpperCase().slice(0, 400); }
function shipPkgClean(pkg) {
  const n = (v) => Math.round((Number(v) || 0) * 100) / 100;
  const p = { box: String((pkg && pkg.box) || '').slice(0, 60), weight: n(pkg && pkg.weight), length: n(pkg && pkg.length), width: n(pkg && pkg.width), height: n(pkg && pkg.height) };
  return p.weight > 0 ? p : null;
}
function shipPkgLog(key, pkg) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ts: new Date().toISOString(),
    station: retsync.stationName() || 'this desktop',
    key, pkg,
  };
  try { fs.writeFileSync(shipPkgPath(), JSON.stringify([entry, ...loadShipPkgs()].slice(0, 5000))); } catch { /* best effort */ }
  try { retsync.appendAux('shippkgs', entry); } catch { /* offline: local copy stands */ }
  return entry;
}
function shipPkgState() {
  const seen = new Set();
  const out = {};
  const stamp = {};
  let aux = [];
  try { aux = retsync.readAux('shippkgs'); } catch { aux = []; }
  for (const e of [...aux, ...loadShipPkgs()]) {
    if (!e || !e.id || !e.key || !e.pkg || seen.has(e.id)) continue;
    seen.add(e.id);
    if (!stamp[e.key] || String(e.ts) > stamp[e.key]) { stamp[e.key] = String(e.ts); out[e.key] = e.pkg; }
  }
  return out;
}

async function runOrderImport() {
  const cfg = config.load();
  if (cfg.captureOnly || !(cfg.orderImport && cfg.orderImport.enabled)) return;
  if (!cfg.linnworks.applicationId) return;
  try {
    const orders = await getOpenOrdersCached(cfg);
    const skuImages = await getSkuImages(cfg);
    const fallbackId = (cfg.stockRouting || {}).fallbackLocationId || '';
    // orders at excluded locations (e.g. WFS FULFILLED, shipped by Walmart)
    // never enter the queue; leaving them out of openRefs also cleans up any
    // untouched rows previously imported from there
    const excluded = new Set(((cfg.orderImport || {}).excludeLocationNames || [])
      .map(n => String(n).trim().toLowerCase()).filter(Boolean));
    const openRefs = new Set();
    const openParts = new Set(); // "ref#lwOrderId" for every live split part
    let added = 0;
    const meta = {};
    // SPLIT support (2026-08-07): Linnworks' fulfillment network may split
    // one marketplace order across locations — several open orders sharing
    // one reference. Group first; each part gets its own row and meta entry
    // (keyed ref#orderId), so parts ship and process independently.
    const byRef = new Map();
    for (const o of orders) {
      const ref = String(o.reference || '').trim();
      if (!ref) continue;
      if (excluded.has(String(o.locationName || '').trim().toLowerCase())) continue;
      if (justCancelled(o.orderId)) continue; // cancelled from here a moment ago: this list predates it
      // an order the missed-Walmart-orders check is adding has shipped already:
      // it is open for a few seconds and must never look like one to pack
      if (String(o.source || '').trim().toUpperCase() === wmmissed.SOURCE) continue;
      if (!byRef.has(ref)) byRef.set(ref, []);
      byRef.get(ref).push(o);
    }
    for (const [ref, parts] of byRef) {
      openRefs.add(ref);
      const isSplit = parts.length > 1;
      parts.forEach((o, pi) => {
        const key = isSplit ? `${ref}#${o.orderId}` : ref;
        if (isSplit) openParts.add(key);
        meta[key] = {
          source: o.source || '',
          locationId: o.locationId || '',
          locationName: o.locationName || '',
          dropship: !!fallbackId && o.locationId === fallbackId,
          parked: routerRefusedRefs.has(ref),
          despatchBy: o.despatchBy || '',
          customer: o.customer && (o.customer.name || o.customer.address.length) ? o.customer : null,
          split: isSplit ? { part: pi + 1, of: parts.length } : null,
          items: (o.items || []).filter(it => !it.isService).map(it => {
            const linked = it.stockItemId && it.stockItemId !== ZERO_GUID;
            return {
              sku: it.sku || '',
              channelSku: it.channelSku || '',
              title: it.title || '',
              qty: it.quantity || 1,
              lineTotal: Number(it.lineTotal) || 0,
              currency: o.currency || '',
              unmapped: !linked,
              img: (it.sku && skuImages[it.sku]) || '',
            };
          }),
        };
        let row;
        if (isSplit) {
          row = db.findByOrderAndPart(ref, o.orderId);
          if (!row) {
            // the order split AFTER an earlier import: the legacy row (no
            // part id yet) becomes the first part instead of a new one
            const legacy = db.findByOrderNumber(ref);
            if (legacy && !legacy.lw_order_id) {
              row = db.setRowPart(legacy.id, o.orderId);
              db.setRowItems(row.id, meta[key].items.map(i => ({ sku: i.sku || i.channelSku || i.title, qty: i.qty })));
            } else {
              row = db.createRow({ channel: sourceToChannel(o.source), orderNumber: ref, origin: 'linnworks', lwOrderId: o.orderId });
              added++;
            }
          }
        } else {
          row = db.findByOrderNumber(ref);
          if (!row) {
            row = db.createRow({ channel: sourceToChannel(o.source), orderNumber: ref, origin: 'linnworks', lwOrderId: o.orderId });
            added++;
          } else if (!row.lw_order_id) {
            row = db.setRowPart(row.id, o.orderId); // backfill for older rows
          }
        }
        // snapshot the item lines onto the row while the order is still open,
        // so the Items column survives after the order leaves the open book
        if (row && (!row.items || !row.items.length) && meta[key].items.length) {
          db.setRowItems(row.id, meta[key].items.map(i => ({ sku: i.sku || i.channelSku || i.title, qty: i.qty })));
        }
      });
    }
    // untouched imported rows whose order left open orders: cancelled or
    // handled elsewhere - remove them so the queue stays truthful. A split
    // part vanishes when ITS part id is gone AND it isn't the surviving
    // unsplit order (parts can merge back on the Linnworks side).
    let removed = 0;
    for (const row of db.untouchedImportedRows()) {
      const partGone = row.lw_order_id
        && openParts.size > 0
        && (byRef.get(row.order_number) || []).length > 1
        && !openParts.has(`${row.order_number}#${row.lw_order_id}`);
      const refGone = !openRefs.has(row.order_number);
      const mergedBack = row.lw_order_id
        && (byRef.get(row.order_number) || []).length === 1
        && (byRef.get(row.order_number) || [])[0].orderId !== row.lw_order_id
        && !!db.findByOrderAndPart(row.order_number, (byRef.get(row.order_number) || [])[0].orderId);
      if (refGone || partGone || mergedBack) {
        if (currentRowId === row.id) currentRowId = null;
        db.deleteRow(row.id);
        removed++;
      }
    }
    orderMeta = meta;
    if (added || removed) {
      if (win && !win.isDestroyed()) win.webContents.send('orders:imported', { added, removed });
    }
    pushState();
  } catch { /* offline or auth hiccup: next pass retries */ }
}

// Saving or clearing a substitution changes where the order belongs, so the
// badge should flip immediately (same instant feel as stock corrections).
// Judged by the substitute's availability when one is set; by the listed
// lines when cleared. Best-effort: a routing hiccup never fails the save.
async function reRouteAfterSubstitution(orderNumber) {
  const cfg = config.load();
  const sr = cfg.stockRouting || {};
  const primary = cfg.linnworks.locationId;
  if (cfg.captureOnly || !sr.enabled || !sr.fallbackLocationId || !primary) return { moved: null };
  const ref = String(orderNumber || '').trim();
  try {
    const orders = await getOpenOrdersCached(cfg);
    const order = orders.find(o => String(o.reference).trim() === ref);
    if (!order) return { moved: null };
    const client = new LinnworksClient(cfg.linnworks);
    const row = db.findByOrderNumber(ref);
    let desired;
    if (row && row.sub_sku && row.sub_qty > 0) {
      const subId = await client.findStockItemIdBySku(row.sub_sku);
      if (!subId) return { moved: null }; // unresolvable SKU: leave it be
      const a = await client.getAvailableAt(subId, primary);
      let ok = a >= row.sub_qty;
      // a per-line substitution (sub_for) replaces ONE line; the order still
      // needs the OTHER listed lines available at the primary to come home
      if (ok && row.sub_for) {
        for (const it of (order.items || [])) {
          if (it.isService || !it.stockItemId || it.stockItemId === ZERO_GUID) continue;
          if (String(it.sku || '').trim() === row.sub_for) continue; // replaced line
          const la = await client.getAvailableAt(it.stockItemId, primary);
          if (order.locationId === primary ? la < 0 : la < it.quantity) { ok = false; break; }
        }
      }
      desired = ok ? primary : sr.fallbackLocationId;
    } else {
      // cleared: judge the listed lines the same way the router does
      const lines = (order.items || []).filter(it =>
        !it.isService && it.stockItemId && it.stockItemId !== ZERO_GUID);
      if (!lines.length) return { moved: null };
      let ok = true;
      for (const it of lines) {
        const a = await client.getAvailableAt(it.stockItemId, primary);
        // at the primary the order already reserves its lines (short = a < 0);
        // at the fallback it does not, so coming home needs a >= quantity
        if (order.locationId === primary ? a < 0 : a < it.quantity) { ok = false; break; }
      }
      desired = ok ? primary : sr.fallbackLocationId;
    }
    if (desired === order.locationId) return { moved: null };
    const res = await client.moveOrdersToLocation([order.orderId], desired);
    const moved = res && res.OrdersMoved ? res.OrdersMoved.length : 0;
    if (!moved) return { moved: null };
    openOrdersCache = { at: 0, data: null, promise: null };
    await runOrderImport(); // refresh meta so the DS badge flips now
    return { moved: desired === primary ? 'primary' : 'fallback' };
  } catch {
    return { moved: null };
  }
}

// Walmart orders whose customer asked to cancel (owner 2026-12-16; Linnworks
// never passes these on). Read from Walmart every 15 minutes; the Orders list
// tags the line (A of variants/orders-cancel-flag.html). Read only: nothing is
// cancelled from here. `seen` is when this computer first saw the request.
let wmCancelReq = {}; // PO -> { reason, skus, seen }
let wmCancelBusy = false;
async function runWmCancelCheck() {
  const cfg = config.load();
  const w = cfg.walmart || {};
  if (cfg.captureOnly || IS_DEMO || !(w.clientId && w.clientSecret) || wmCancelBusy) return;
  wmCancelBusy = true;
  try {
    const got = await new walmart.WalmartClient(w).cancelRequests();
    const next = {};
    for (const [po, r] of Object.entries(got)) next[po] = { ...r, seen: (wmCancelReq[po] && wmCancelReq[po].seen) || new Date().toISOString() };
    const changed = JSON.stringify(Object.keys(next).sort()) !== JSON.stringify(Object.keys(wmCancelReq).sort());
    wmCancelReq = next;
    if (changed) pushState();
  } catch { /* offline or a Walmart hiccup: the last answer stands, next pass retries */ }
  finally { wmCancelBusy = false; }
}

function startOrderImporter() {
  const tick = () => { runOrderImport(); };
  setTimeout(tick, 5000);
  setInterval(tick, 5 * 60 * 1000);
  setTimeout(runWmCancelCheck, 20000);
  setInterval(runWmCancelCheck, 15 * 60 * 1000);
}

/* ---------- stock routing scheduler ---------- */

// Periodically move out-of-stock orders to the fallback location and pull
// them back once the primary is replenished (see router.js). Silent unless
// something actually moved.
function startStockRouter() {
  const tick = async () => {
    const cfg = config.load();
    if (cfg.captureOnly || !cfg.stockRouting || !cfg.stockRouting.enabled) return;
    const res = await runRouting();
    updateRouterRefusals(res);
    if (res && (res.movedOut || res.movedBack || (res.errors && res.errors.length))) {
      // badges (DS/PARKED) follow the order list: refresh it NOW instead of
      // letting moved orders wear stale badges until the next import cycle
      openOrdersCache = { at: 0, data: null, promise: null };
      await runOrderImport();
      if (win && !win.isDestroyed()) win.webContents.send('routing:done', res);
    }
    // dropship pads ride the same cadence; nightly reorder pass piggybacks
    runPadMaintenance().catch(() => { /* next tick retries */ });
    runReorderAuto().catch(() => { /* next tick retries */ });
  };
  setTimeout(tick, 8000); // shortly after launch
  setInterval(tick, 5 * 60 * 1000);
}

/* ---------- Walmart orders Linnworks never imported ---------- */

// A label bought on Seller Center can ship an order before Linnworks imports
// it, and Linnworks then never takes the stock off (see wmmissed.js). On the
// one computer where Settings › Linnworks › Sync has the tick, this checks
// Walmart every 15 minutes and adds what Linnworks missed.
const WM_MISSED_EVERY_MS = 15 * 60 * 1000;
let wmMissedLast = null;  // the last pass: { at, ok, error, checked, waiting, added, attention, dry }
let wmMissedTold = '';    // the last problem shown, so one problem is one notice
let wmMissedStoreRef = null;

function wmMissedStore() {
  if (!wmMissedStoreRef) wmMissedStoreRef = wmmissed.fileStore(path.join(app.getPath('userData'), 'wm-missed.json'));
  return wmMissedStoreRef;
}

// '' when the check can run on this computer, else why it cannot
function wmMissedWhyOff(cfg) {
  if (cfg.captureOnly) return 'This computer is in Capture only mode.';
  if (!(cfg.wmMissed && cfg.wmMissed.enabled)) return 'It is not switched on on this computer.';
  const w = cfg.walmart || {};
  if (!(w.clientId && w.clientSecret)) return 'The Walmart keys are not set (Settings › Shipping).';
  if (!cfg.linnworks.applicationId || !cfg.linnworks.locationId) return 'Linnworks is not connected.';
  return '';
}

// this computer's records plus the other stations', read from the shared
// folder at most every 30 seconds (the page state asks on every redraw)
let wmMissedCache = { at: 0, records: [] };
function wmMissedRecords(fresh) {
  if (!fresh && Date.now() - wmMissedCache.at < 30000) return wmMissedCache.records;
  let shared = [];
  try { shared = retsync.readAux(wmmissed.PREFIX); } catch { /* this computer's own records still show */ }
  wmMissedCache = { at: Date.now(), records: wmmissed.list(wmMissedStore(), shared, retsync.stationName()) };
  return wmMissedCache.records;
}

// the Orders header button: shown where the check runs or has ever caught
// something, with a count of the orders that need a look
function wmMissedBadge(cfg) {
  let records = [];
  try { records = wmMissedRecords(); } catch { /* no button rather than a broken page */ }
  return {
    on: !!(cfg.wmMissed && cfg.wmMissed.enabled) && !cfg.captureOnly,
    count: records.length,
    attention: records.filter(r => r.look).length, // waiting for a person, not the ones still tried on their own
  };
}

async function runWmMissed(manual) {
  const cfg = config.load();
  const why = wmMissedWhyOff(cfg);
  if (why) return { ok: false, off: true, error: why };
  const res = await wmmissed.run({
    wm: new walmart.WalmartClient(cfg.walmart || {}),
    lw: new LinnworksClient(cfg.linnworks),
    cfg: {
      locationId: cfg.linnworks.locationId,
      locationName: cfg.linnworks.locationName || '',
      since: (cfg.wmMissed || {}).since || '',
      dryRun: !!cfg.dryRun,
      carrierServices: cfg.carrierServices || {},
    },
    store: wmMissedStore(),
    publish: (rec) => { retsync.appendAux(wmmissed.PREFIX, { op: 'put', po: rec.po, ts: Date.now(), row: rec }); },
  });
  if (res.busy) return res;
  wmMissedLast = {
    at: new Date().toISOString(), ok: !!res.ok, error: res.error || '', checked: res.checked || 0, waiting: res.waiting || 0,
    added: res.added.length, attention: res.attention.length, dry: res.dry.length,
  };
  const something = res.added.length || res.attention.length || res.dry.length;
  // one problem is told once, not every 15 minutes
  const newProblem = !res.ok && res.error && res.error !== wmMissedTold;
  wmMissedTold = res.ok ? '' : (res.error || '');
  if (res.added.length) openOrdersCache = { at: 0, data: null, promise: null };
  if (something) { wmMissedRecords(true); pushState(); }
  if ((something || newProblem || manual) && win && !win.isDestroyed()) {
    win.webContents.send('wmmissed:done', {
      manual: !!manual, ok: !!res.ok, error: res.error || '', dryRun: !!cfg.dryRun, waiting: res.waiting || 0,
      added: res.added.map(r => ({ po: r.po, lines: r.lines })),
      attention: res.attention.map(r => ({ po: r.po, reason: r.reason, look: wmmissed.needsLook(r) })),
      dry: res.dry.map(r => ({ po: r.po, lines: r.lines })),
    });
  }
  return res;
}

function startWmMissed() {
  const tick = () => { runWmMissed(false).catch(() => { /* the next pass tries again */ }); };
  setTimeout(tick, 60 * 1000); // once start-up has settled
  setInterval(tick, WM_MISSED_EVERY_MS);
}

/* ---------- low-stock watcher ---------- */

// Alerts once per SKU when Available crosses below the minimum level at the
// primary warehouse (db.lowStockCrossings is the pure engine). The latch is
// persisted to userData so restarts never respam; recovering above the
// minimum re-arms the alert. Silent and visual-only in the app — the webhook
// (Settings) is the notification channel, skipped when empty.
let lowStockRunning = false;
let lowStockLastAt = 0;

function lowStockStatePath() {
  return path.join(app.getPath('userData'), 'lowstock-state.json');
}

function loadLowStockState() {
  try {
    const s = JSON.parse(fs.readFileSync(lowStockStatePath(), 'utf8'));
    return { below: (s && typeof s.below === 'object' && s.below) || {} };
  } catch {
    return { below: {} };
  }
}

function saveLowStockState(below) {
  try {
    fs.writeFileSync(lowStockStatePath(), JSON.stringify({ below, at: new Date().toISOString() }, null, 2), 'utf8');
  } catch { /* best effort; the next pass rewrites it */ }
}

// items = pre-fetched inventory (stock:get piggybacks its own fetch);
// omitted = fetch fresh. minIntervalMs guards the manual-refresh path.
async function runLowStockCheck(itemsOpt, minIntervalMs = 0) {
  const cfg = config.load();
  if (cfg.captureOnly || !cfg.linnworks.applicationId || !cfg.linnworks.locationId) return;
  if (lowStockRunning) return;
  if (minIntervalMs && Date.now() - lowStockLastAt < minIntervalMs) return;
  lowStockRunning = true;
  try {
    let inv = itemsOpt;
    if (!inv) {
      const client = new LinnworksClient(cfg.linnworks);
      inv = await client.listInventory();
    }
    lowStockLastAt = Date.now();
    const locId = cfg.linnworks.locationId;
    const items = inv.map(it => {
      const l = (it.levels || []).find(x => x.locationId === locId) || {};
      return { sku: it.sku, title: it.title || '', available: l.available || 0, min: l.minimumLevel || 0 };
    });
    const prev = loadLowStockState();
    const { below, crossed } = db.lowStockCrossings(items, prev.below);
    saveLowStockState(below);
    const url = ((cfg.lowStock || {}).webhookUrl || '').trim();
    if (url) {
      for (const it of crossed) {
        await postJsonWebhook(url, {
          sku: it.sku, title: it.title, available: it.available, min: it.min,
          at: new Date().toISOString(),
        });
      }
    }
  } catch { /* silent: the next scheduled pass retries */ }
  finally { lowStockRunning = false; }
}

/* ---------- shared capture log (owner 2026-09-25: "show all captured
   orders from every computer") ----------
   Each station appends snapshots of its CAPTURED rows (tracking, or past
   pending) to captures-<STATION>.jsonl in the shared folder - the same
   own-file-per-station contract as the stock history, so the sync service
   never conflicts. Only rows whose snapshot changed since the last publish
   are appended; a row that disappears gets a 'del'. The Capture history
   folds every station's file. */
const CAP_PUBLISH_DAYS = 60;
function capPubPath() { return path.join(app.getPath('userData'), 'captures-published.json'); }
const capIsCaptured = (r) => !!r && (r.status !== 'pending' || !!r.tracking);
function capSnap(r) {
  return {
    order_number: r.order_number, lw_order_id: r.lw_order_id || '', channel: r.channel, items: r.items || [],
    tracking: r.tracking || '', carrier: r.carrier || '', notes: r.notes || '', status: r.status,
    created_at: r.created_at, synced_at: r.synced_at || '', day: r.day,
    sub_sku: r.sub_sku || '', sub_qty: r.sub_qty || 0, sub_for: r.sub_for || '', sub_note: r.sub_note || '',
  };
}
function publishCaptures() {
  if (!retsync.enabled()) return;
  let pub = {};
  try { pub = JSON.parse(fs.readFileSync(capPubPath(), 'utf8')) || {}; } catch { /* first run: publish everything */ }
  const from = db.localDay(new Date(Date.now() - CAP_PUBLISH_DAYS * 86400000));
  const live = new Map(db.rowsInDays(from, '9999-99-99').filter(capIsCaptured).map(r => [String(r.id), r]));
  const ts = Date.now();
  let changed = false;
  for (const [id, r] of live) {
    const snap = capSnap(r);
    const sig = JSON.stringify(snap);
    if (pub[id] === sig) continue;
    if (!retsync.appendAux('captures', { op: 'put', id: Number(id), ts, row: snap })) return; // folder offline: retry next pass
    pub[id] = sig;
    changed = true;
  }
  for (const id of Object.keys(pub)) {
    if (live.has(id)) continue;
    const r = db.getRow(Number(id));
    if (r && capIsCaptured(r)) continue; // just aged out of the window - still there
    if (!retsync.appendAux('captures', { op: 'del', id: Number(id), ts })) return;
    delete pub[id];
    changed = true;
  }
  if (changed) { try { fs.writeFileSync(capPubPath(), JSON.stringify(pub)); } catch { /* republishes next pass */ } }
}
// the other stations' captured rows in a day window: newest event per
// station:id wins, deletes drop out
function foreignCaptures(from, to) {
  if (!retsync.enabled()) return [];
  const me = retsync.stationName();
  const last = new Map();
  for (const e of retsync.readAux('captures')) {
    if (!e || e.station === me || e.id === undefined) continue;
    const k = `${e.station}:${e.id}`;
    const prev = last.get(k);
    if (!prev || (Number(e.ts) || 0) >= (Number(prev.ts) || 0)) last.set(k, e);
  }
  const out = [];
  for (const e of last.values()) {
    if (e.op !== 'put' || !e.row) continue;
    const d = String(e.row.day || '');
    if (d < from || d > to) continue;
    out.push({ ...e.row, station: e.station, remote: true });
  }
  return out;
}
// Capture history (owner 2026-09-25: "I just want to see all orders,
// processed or not"): every Linnworks order in the window - processed ones
// by their processed day, open ones by their received day - with each
// station's capture (tracking, notes, who) laid over it; captures Linnworks
// no longer lists still show. One row per order reference.
async function captureHistoryRange(from, to) {
  try { publishCaptures(); } catch { /* the view still shows the local rows */ }
  const f = String(from || '0000-00-00');
  const t = String(to || '9999-99-99');
  const me = retsync.stationName() || '';
  // captures: the station that got furthest wins
  const caps = [
    ...db.rowsInDays(f, t).filter(capIsCaptured).map(r => ({ ...r, station: me })),
    ...foreignCaptures(f, t),
  ];
  const score = (r) => (r.status === 'synced' ? 4 : 0) + (r.tracking ? 2 : 0) + (r.remote ? 0 : 1);
  const capBy = new Map();
  for (const r of caps) {
    const k = String(r.order_number || '').trim();
    const prev = capBy.get(k);
    if (!prev || score(r) > score(prev)) capBy.set(k, r);
  }
  // Linnworks: processed lines (shared sales cache) + the open book
  const lw = new Map(); // reference -> order
  const cfg = config.load();
  if (!cfg.captureOnly) {
    const dayOf = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : db.localDay(d); };
    const addLine = (ref, base, sku, qty) => {
      const o = lw.get(ref) || { ...base, items: [] };
      const hit = o.items.find(i => i.sku === sku);
      if (hit) hit.qty += qty; else if (sku) o.items.push({ sku, qty });
      lw.set(ref, o);
    };
    try {
      const sq = await querySales(f < '2000-01-01' ? db.localDay(new Date(Date.now() - 365 * 86400000)) : f, t);
      for (const l of (sq.ok ? sq.lines : [])) {
        const ref = String(l.reference || '').trim();
        if (!ref) continue;
        const day = dayOf(l.processedOn);
        if (!day || day < f || day > t) continue;
        addLine(ref, {
          order_number: ref, channel: sourceToChannel(l.source), status: 'lw-processed',
          created_at: l.processedOn, synced_at: l.processedOn, day,
          tracking: l.tracking || '', carrier: l.carrier || '',
        }, l.unmapped ? (l.channelSku || l.sku) : (l.sku || l.channelSku), Number(l.qty) || 1);
      }
    } catch { /* Linnworks unreachable: captures only */ }
    try {
      for (const o of await getOpenOrdersCached(cfg)) {
        const ref = String(o.reference || '').trim();
        if (!ref || lw.has(ref)) continue;
        const day = dayOf(o.receivedDate);
        if (!day || day < f || day > t) continue;
        for (const it of o.items || []) {
          if (it.isService) continue;
          const um = !it.stockItemId || it.stockItemId === ZERO_GUID;
          addLine(ref, {
            order_number: ref, channel: sourceToChannel(o.source), status: 'open',
            created_at: o.receivedDate, synced_at: '', day, tracking: '', carrier: '',
          }, um ? (it.channelSku || it.sku) : (it.sku || it.channelSku), Number(it.quantity) || 1);
        }
        if (!lw.has(ref)) lw.set(ref, { order_number: ref, channel: sourceToChannel(o.source), status: 'open', created_at: o.receivedDate, synced_at: '', day, tracking: '', carrier: '', items: [] });
      }
    } catch { /* open book unreachable */ }
  }
  let n = 0;
  const out = [];
  for (const [ref, o] of lw) {
    const c = capBy.get(ref);
    capBy.delete(ref);
    if (!c) { out.push({ ...o, id: -(++n), remote: true }); continue; }
    // captured: the capture's details, Linnworks' processed state when the
    // app never pushed it (label bought on the channel, shipped elsewhere)
    const row = c.remote ? { ...c, id: -(++n) } : { ...c };
    if (row.status !== 'synced' && o.status === 'lw-processed') { row.status = 'lw-processed'; row.synced_at = o.synced_at; }
    if (!row.tracking && o.tracking) { row.tracking = o.tracking; row.carrier = o.carrier; }
    if (!(Array.isArray(row.items) && row.items.length)) row.items = o.items;
    out.push(row);
  }
  for (const c of capBy.values()) out.push(c.remote ? { ...c, id: -(++n) } : c);
  return out.sort((a, b) => String(b.day).localeCompare(String(a.day)) || String(b.created_at).localeCompare(String(a.created_at)));
}

function startLowStockWatcher() {
  setTimeout(() => runLowStockCheck(), 15000);
  // the shared capture log rides the same startup: publish soon, then every 2 min
  setTimeout(() => { try { publishCaptures(); } catch { /* next pass */ } }, 20000);
  setInterval(() => { try { publishCaptures(); } catch { /* next pass */ } try { labelshare.publish(); } catch { /* next pass */ } }, 2 * 60 * 1000);
  // the other stations' labels and tracking (the shared label record)
  setTimeout(sharedLabelsTick, 4000);
  setInterval(sharedLabelsTick, 30 * 1000);
  setInterval(() => runLowStockCheck(), 15 * 60 * 1000);
}

/* ---------- claim photos: LAN upload server ---------- */

// The phone scans a QR from the app and shoots straight into
// Documents\Capture Station\claim photos\<PO# or typed name> (kept 5 days). The QR token rotates
// every app session, so an old QR (or a photo of one) dies on restart.
let claimsRun = null; // { url, token, port, dir, todayCount, close }

async function startClaims() {
  const claims = require('./claims');
  const dir = path.join(app.getPath('documents'), 'Capture Station', 'claim photos');
  try {
    claimsRun = await claims.start({
      dir,
      port: 0, // ephemeral — the QR carries the port, nobody types the URL
      // tap chips on the phone: today's received returns, newest first
      listToday: () => {
        const today = new Date().toDateString();
        const seen = new Set();
        const out = [];
        for (const r of db.listReturns(200)) {
          if (new Date(r.created_at).toDateString() !== today) continue;
          const po = String(r.order_number || '').trim();
          if (!po || seen.has(po)) continue;
          seen.add(po);
          const d = new Date(r.created_at);
          out.push({
            po,
            sku: (r.items[0] && r.items[0].sku) || '',
            tm: `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${d.getHours() < 12 ? 'a' : 'p'}`,
          });
          if (out.length >= 12) break;
        }
        return out;
      },
      onUpload: ({ po, name, todayCount }) => {
        if (win && !win.isDestroyed()) win.webContents.send('claims:uploaded', { po, name, todayCount });
      },
    });
  } catch (err) {
    console.error('claims upload server failed to start:', err.message);
  }
}

/* ---------- DropShip program: pad engine ---------- */

// Keeps every enrolled SKU's DropShip level at its pad. One inventory fetch
// per pass; only mismatched levels get a delta. Pad 0 = hold the level at
// zero (listing dark) until the SKU is removed from the program.
let padRunning = false;

async function runPadMaintenance() {
  const cfg = config.load();
  const dsLoc = (cfg.stockRouting || {}).fallbackLocationId;
  if (cfg.captureOnly || !dsLoc || padRunning) return { skipped: true };
  padRunning = true;
  try {
    const client = new LinnworksClient(cfg.linnworks);
    const items = await client.listInventory();
    // the program lives in Linnworks (DropshipPad extended property), so
    // every install sees the same enrollment; local config just mirrors it
    // for the UI. Pads set before the property existed migrate up once.
    const pads = {};
    for (const it of items) {
      if (it.dsPad) pads[String(it.sku).toUpperCase()] = Math.max(0, Number(it.dsPad.value) || 0);
    }
    if (!cfg.dropshipPadsMigrated) {
      for (const [sku, qtyRaw] of Object.entries(cfg.dropshipPads || {})) {
        const key = String(sku).toUpperCase();
        if (key in pads) continue;
        const qty = Math.max(0, Number(qtyRaw) || 0);
        try {
          await client.setDropshipPad(key, qty);
          pads[key] = qty;
        } catch { /* SKU no longer in inventory - drop it */ }
      }
      config.save({ dropshipPadsMigrated: true, dropshipPads: pads });
    } else {
      config.save({ dropshipPads: pads });
    }
    if (!Object.keys(pads).length) return { ok: true, adjusted: 0 };
    const bySku = new Map(items.map(i => [String(i.sku).toUpperCase(), i]));
    const deltas = [];
    for (const [sku, qtyRaw] of Object.entries(pads)) {
      const target = Math.max(0, Number(qtyRaw) || 0);
      const it = bySku.get(String(sku).toUpperCase());
      if (!it) continue; // SKU no longer in inventory
      const lvl = (it.levels || []).find(l => l.locationId === dsLoc);
      const cur = lvl ? Number(lvl.stockLevel) || 0 : 0;
      if (cur !== target) deltas.push({ sku: it.sku, delta: target - cur });
    }
    if (deltas.length) {
      await client.changeStockLevels(deltas, dsLoc, 'Capture Station dropship pad');
    }
    return { ok: true, adjusted: deltas.length };
  } catch (e) {
    return { error: e.message };
  } finally {
    padRunning = false;
  }
}

/* ---------- reorder points from sales velocity ---------- */

// Min = perDay × leadTimeDays × 1.5 (rounded up). Guards: no suggestion
// before 14 days of sales history; dropship-enrolled SKUs with zero owned
// stock suggest 0 (the DS BUY signal owns that case, not the low-stock
// alarm). Pure math on the shared sales cache.
async function computeReorderStats() {
  const cfg = config.load();
  if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
  const rc = { leadTimeDays: 7, coverDays: 21, ...(cfg.reorder || {}) };
  const dsLoc = (cfg.stockRouting || {}).fallbackLocationId || '';
  const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const res = await querySales(day(new Date(Date.now() - 89 * 86400000)), day(new Date()));
  if (!res.ok) return res;
  const now = Date.now();
  const per = {};
  for (const l of res.lines) {
    const sku = String(l.sku || '').trim().toUpperCase();
    if (!sku) continue;
    const t = Date.parse(l.processedOn);
    if (Number.isNaN(t)) continue;
    const age = (now - t) / 86400000;
    const p = per[sku] || (per[sku] = { total7: 0, total30: 0, ds1: 0, ds7: 0, ds30: 0, ds90: 0, oldest: 0 });
    p.oldest = Math.max(p.oldest, age);
    if (age <= 7) p.total7 += l.qty;
    if (age <= 30) p.total30 += l.qty;
    if (l.locationId && l.locationId === dsLoc) {
      if (age <= 1) p.ds1 += l.qty;
      if (age <= 7) p.ds7 += l.qty;
      if (age <= 30) p.ds30 += l.qty;
      p.ds90 += l.qty;
    }
  }
  const pads = cfg.dropshipPads || {};
  const stats = {};
  for (const [sku, p] of Object.entries(per)) {
    const perDay = p.total30 / 30;
    stats[sku] = {
      ...p,
      perDay: Math.round(perDay * 10) / 10,
      trend: p.total7 / 7 > perDay * 1.15 ? 'up' : p.total7 / 7 < perDay * 0.85 ? 'down' : 'flat',
      tooNew: p.oldest < 14,
      suggestMin: p.oldest < 14 ? null : Math.ceil(perDay * rc.leadTimeDays * 1.5),
      buyQty: Math.ceil(perDay * (rc.coverDays + rc.leadTimeDays)),
      enrolled: sku in pads,
      pad: Number(pads[sku]) || 0,
    };
  }
  return { ok: true, stats, leadTimeDays: rc.leadTimeDays, coverDays: rc.coverDays, dsLocationId: dsLoc };
}

// nightly auto-apply + dropship BUY webhook crossings (once per day)
let lastReorderAutoDay = '';

async function runReorderAuto() {
  const cfg = config.load();
  const rc = cfg.reorder || {};
  const today = db.localDay();
  if (cfg.captureOnly || lastReorderAutoDay === today) return;
  lastReorderAutoDay = today;
  try {
    const res = await computeReorderStats();
    if (!res.ok) return;
    const client = new LinnworksClient(cfg.linnworks);
    const items = await client.listInventory();
    const changes = [];
    if (rc.auto) {
      for (const it of items) {
        const s = res.stats[String(it.sku).toUpperCase()];
        if (!s || s.tooNew || s.suggestMin === null) continue;
        const lvl = (it.levels || []).find(l => l.locationId === cfg.linnworks.locationId);
        if (!lvl) continue;
        // dropship SKUs with zero owned stock keep Min 0 (BUY signal owns them)
        const target = (s.pad > 0 && (Number(lvl.stockLevel) || 0) === 0) ? 0 : s.suggestMin;
        const cur = Number(lvl.minimumLevel) || 0;
        const diff = Math.abs(target - cur);
        if (diff >= 2 && (cur === 0 ? target > 0 : diff / cur > 0.2)) {
          try {
            await client.setStockMinimumLevel(it.stockItemId, cfg.linnworks.locationId, target);
            changes.push(`${it.sku} ${cur}→${target}`);
          } catch { /* one bad SKU never stops the pass */ }
        }
      }
    }
    // dropship BUY crossings: once per crossing, latched like low stock
    const alerted = { ...(cfg.dropshipAlerted || {}) };
    const crossings = [];
    for (const [sku, s] of Object.entries(res.stats)) {
      if (!(sku in (cfg.dropshipPads || {}))) continue;
      if (s.ds7 >= 25 && !alerted[sku]) {
        alerted[sku] = true;
        crossings.push(`${sku}: ${s.ds7}/week dropshipped — BUY ~${s.buyQty}`);
      } else if (s.ds7 < 10 && alerted[sku]) {
        delete alerted[sku]; // cooled off: re-arm
      }
    }
    config.save({ dropshipAlerted: alerted });
    if (changes.length || crossings.length) {
      const summary = [
        changes.length ? `Minimums updated for ${changes.length} SKUs: ${changes.slice(0, 4).join(', ')}${changes.length > 4 ? ` +${changes.length - 4} more` : ''}` : '',
        ...crossings.map(c => `DropShip alert: ${c}`),
      ].filter(Boolean).join('\n');
      if (win && !win.isDestroyed()) win.webContents.send('reorder:applied', { summary });
      const hook = ((cfg.lowStock || {}).webhookUrl || '').trim();
      if (hook && /^https:\/\//i.test(hook)) {
        try {
          await fetch(hook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'reorder-summary', summary, at: new Date().toISOString() }),
          });
        } catch { /* webhook is best effort */ }
      }
    }
  } catch { /* next day retries */ }
}

/* ---------- Sales page: processed-order line cache ---------- */

// SearchProcessedOrders + GetOrdersById are heavy (150/min): fetched item
// lines are cached in memory per range and overlapping requests reuse or
// extend the cache instead of re-paging the whole window.
const SALES_CACHE_TTL_MS = 10 * 60 * 1000;
let salesCache = { from: 0, to: 0, at: 0, lines: [] }; // epoch-ms range

function salesSlice(f, t) {
  return salesCache.lines.filter(l => {
    const ts = Date.parse(l.processedOn);
    return !Number.isNaN(ts) && ts >= f && ts <= t;
  });
}

// merge a fetched segment, skipping orders the cache already holds
// (boundary overlap between segments duplicates whole orders, never lines)
function salesMerge(segment) {
  const have = new Set(salesCache.lines.map(l => l.orderId));
  for (const l of segment) {
    if (!have.has(l.orderId)) salesCache.lines.push(l);
  }
}

// One walk at a time (owner 2026-12-08: "Why don't I see sales?"). The
// Overview, Stock history and the exports each asked for 30 days of orders
// on their own; opened together they walked Linnworks side by side, each
// with its own throttle, and ran into its rate limit, so Stock history sat
// on "reading 30 days of sales…" for minutes. A request the cache can
// answer is answered at once; any other waits for the walk in progress and
// then reads what it left in the cache.
let salesWalk = Promise.resolve();

// Every walk tells the windows how far it is, whoever asked for it, so a
// dialog waiting on another page's walk can still show progress.
function salesProgressFan(onProgress) {
  return (p) => {
    if (typeof onProgress === 'function') { try { onProgress(p); } catch { /* cosmetic */ } }
    try { if (win && !win.isDestroyed()) win.webContents.send('sales:progress', p); } catch { /* cosmetic */ }
  };
}

function salesCacheHit(f, t) {
  const stale = !!salesCache.at && Date.now() - salesCache.at > SALES_CACHE_TTL_MS;
  return !!salesCache.at && !stale && f >= salesCache.from && t <= salesCache.to;
}

async function querySales(from, to, force, onProgress) {
  const cfg = config.load();
  if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
  const f = Date.parse(`${from}T00:00:00`);
  const t = Date.parse(`${to}T23:59:59.999`);
  if (Number.isNaN(f) || Number.isNaN(t) || f > t) return { ok: false, error: 'Pick a valid date range.' };
  if (t - f > 366 * 24 * 3600 * 1000) return { ok: false, error: 'Range too long — one year at most.' };
  salesCacheLoad();
  if (!force && salesCacheHit(f, t)) return { ok: true, lines: salesSlice(f, t), cached: true };
  const run = salesWalk.then(() => querySalesWalk(cfg, f, t, force, salesProgressFan(onProgress)));
  salesWalk = run.catch(() => {});
  return run;
}

async function querySalesWalk(cfg, f, t, force, onProgress) {
  try {
    // the walk before this one may have filled the window already
    if (!force && salesCacheHit(f, t)) return { ok: true, lines: salesSlice(f, t), cached: true };
    const client = new LinnworksClient(cfg.linnworks);
    if (force) salesCache = { from: 0, to: 0, at: 0, lines: [] };
    // past the TTL the cache is not thrown away any more (owner 2026-10-08:
    // every tenth minute the next history open re-walked 30 days of orders):
    // processed orders never change, so only the last day is re-read for
    // anything processed since, and the rest stands
    const stale = !!salesCache.at && Date.now() - salesCache.at > SALES_CACHE_TTL_MS;
    if (salesCache.at && t >= salesCache.from && f <= salesCache.to) {
      // overlap: fetch only the missing head / tail segments
      if (f < salesCache.from) {
        salesMerge(await client.listProcessedLines(new Date(f).toISOString(), new Date(salesCache.from).toISOString(), onProgress));
      }
      const tailFrom = stale ? Math.min(salesCache.to, Date.now() - 86400000) : salesCache.to;
      if (t > tailFrom) {
        salesMerge(await client.listProcessedLines(new Date(tailFrom).toISOString(), new Date(t).toISOString(), onProgress));
      }
      salesCache.from = Math.min(salesCache.from, f);
      salesCache.to = Math.max(salesCache.to, t);
      salesCache.at = Date.now();
    } else {
      const lines = await client.listProcessedLines(new Date(f).toISOString(), new Date(t).toISOString(), onProgress);
      salesCache = { from: f, to: t, at: Date.now(), lines };
    }
    salesCacheSave();
    // the large-order rule looks at what this read brought (customers)
    setTimeout(() => { customersScanQueued().catch(() => {}); }, 0);
    return { ok: true, lines: salesSlice(f, t) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// The cache is kept in sales-cache.json in the data folder, so a restart
// re-reads only the days since the app last ran, not 30 days of orders.
// Lines older than 120 days are dropped when it is written (the longest
// reader, the reorder alarm, looks back 90).
const SALES_KEEP_MS = 120 * 86400000;
const salesCachePath = () => path.join(app.getPath('userData'), 'sales-cache.json');
let salesCacheLoaded = false;
function salesCacheLoad() {
  if (salesCacheLoaded) return;
  salesCacheLoaded = true;
  try {
    const c = JSON.parse(fs.readFileSync(salesCachePath(), 'utf8'));
    if (c && c.v === 1 && Number(c.from) && Number(c.to) && Array.isArray(c.lines) && !salesCache.at) {
      // an old "at" makes the first read re-check from the last day it held
      salesCache = { from: Number(c.from), to: Number(c.to), at: 1, lines: c.lines };
    }
  } catch { /* no file yet, or a bad one: the next walk writes it */ }
}
let salesSaveTimer = null;
function salesCacheSave() {
  clearTimeout(salesSaveTimer);
  salesSaveTimer = setTimeout(() => {
    try {
      const cut = Date.now() - SALES_KEEP_MS;
      const from = Math.max(salesCache.from, cut);
      const lines = salesCache.lines.filter(l => { const ts = Date.parse(l.processedOn); return !Number.isNaN(ts) && ts >= from; });
      const tmp = `${salesCachePath()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ v: 1, from, to: salesCache.to, lines }));
      fs.renameSync(tmp, salesCachePath());
    } catch { /* the memory cache still serves this run */ }
  }, 2000);
}

/* ---------- IPC ---------- */

function registerIpc() {
  ipcMain.handle('state:get', () => buildState());
  ipcMain.handle('scan:submit', (_e, payload) => handleScan(payload || {}));
  ipcMain.handle('order:next', () => {
    currentRowId = null;
    pushState();
    return { ok: true };
  });
  ipcMain.handle('order:forceAdd', (_e, { channel, orderNumber }) => {
    ingestOrder(channel, orderNumber, { force: true });
    return { ok: true };
  });
  // Permanently delete a stock item from Linnworks (guarded by a consent
  // dialog in the UI — this is irreversible)
  // Rename a Linnworks SKU in place: the stockItemId anchors everything, so
  // levels/history/links survive; string-matched config follows the rename
  ipcMain.handle('stock:renameSku', async (_e, { stockItemId, oldSku, newSku }) => {
    invCacheClear();
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    const next = String(newSku || '').trim().toUpperCase();
    const prev = String(oldSku || '').trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{1,49}$/.test(next)) return { ok: false, error: 'SKUs are letters, numbers, dashes and underscores.' };
    if (next === prev) return { ok: false, error: 'That is already the SKU.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const clash = await client.findStockItemIdBySku(next).catch(() => null);
      if (clash) return { ok: false, error: `${next} already exists in Linnworks.` };
      await client.renameSku(stockItemId, next);
      // the returns condition map stores SKU STRINGS — follow the rename
      // through base keys AND landing targets, or stale names 400 every
      // later stock move (owner-hit 2026-09-21)
      try {
        const map = db.getConditionMap();
        for (const [base, conds] of Object.entries(map)) {
          for (const [cond, target] of Object.entries(conds || {})) {
            const baseHit = String(base).toUpperCase() === prev;
            const tgtHit = String(target || '').toUpperCase() === prev;
            if (!baseHit && !tgtHit) continue;
            if (baseHit) db.deleteConditionMapping(base, cond);
            db.saveConditionMapping(baseHit ? next : base, cond, tgtHit ? next : target);
          }
        }
      } catch { /* mappings can be re-picked by hand */ }
      // string-matched local config follows the item to its new name
      const patch = {};
      if ((cfg.unlistedIgnore || []).includes(prev)) {
        patch.unlistedIgnore = cfg.unlistedIgnore.map(s => (s === prev ? next : s));
      }
      if (cfg.dropshipPads && prev in cfg.dropshipPads) {
        const pads = { ...cfg.dropshipPads };
        pads[next] = pads[prev];
        delete pads[prev];
        patch.dropshipPads = pads;
      }
      if (Object.keys(patch).length) config.save(patch);
      mappingCache.clear();
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      skuImageCache = { at: 0, map: null, skus: null, promise: null };
      return { ok: true, sku: next };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // the item's title, edited beside its SKU (owner 2026-10-22)
  ipcMain.handle('stock:setTitle', async (_e, { stockItemId, title }) => {
    invCacheClear();
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    const next = String(title || '').replace(/\s+/g, ' ').trim();
    if (next.length > 255) return { ok: false, error: 'Titles are 255 characters at most.' };
    try {
      await new LinnworksClient(cfg.linnworks).setTitle(stockItemId, next);
      skuImageCache = { at: 0, map: null, skus: null, promise: null };
      return { ok: true, title: next };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // the optional description in the Edit item pop-up (owner 2026-12-23)
  ipcMain.handle('stock:description', async (_e, { stockItemId }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    try {
      return { ok: true, text: await new LinnworksClient(cfg.linnworks).getDescription(stockItemId) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('stock:setDescription', async (_e, { stockItemId, text }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    const next = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (next.length > 2000) return { ok: false, error: 'Descriptions are 2,000 characters at most.' };
    try {
      const held = (await new LinnworksClient(cfg.linnworks).setDescription(stockItemId, next)).replace(/\r\n?/g, '\n').trim();
      if (held !== next) return { ok: false, error: 'Linnworks did not keep the text as typed.' };
      return { ok: true, text: next };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('stock:deleteSku', async (_e, { stockItemId, sku }) => {
    invCacheClear();
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      await client.call('Inventory/DeleteInventoryItems', { inventoryItemIds: [stockItemId] });
      mappingCache.clear();
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      // a deleted SKU leaves the dropship program implicitly
      const pads = { ...(cfg.dropshipPads || {}) };
      if (sku && String(sku).toUpperCase() in pads) {
        delete pads[String(sku).toUpperCase()];
        config.save({ dropshipPads: pads });
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // Stock › Actions › Import Temu products: Seller Center's Manage products
  // export, for each listing's Goods ID (owner 2026-12-20)
  ipcMain.handle('temu:goodsFile', async (_e, dropped) => {
    let file = typeof dropped === 'string' ? dropped : '';
    if (!file) {
      const pick = await dialog.showOpenDialog(win, { title: 'Temu product export', properties: ['openFile'], filters: [{ name: 'Excel or CSV', extensions: ['xlsx', 'csv'] }] });
      if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
      file = pick.filePaths[0];
    }
    if (!/\.(xlsx|csv)$/i.test(file) || !fs.existsSync(file)) return { ok: false, error: 'Pick an Excel (.xlsx) or CSV file.' };
    try {
      const tg = require('./temugoods.js');
      let lines = [];
      for (const rows of require('./shipfile.js').fileSheets(file)) { const l = tg.rowsFromSheet(rows); if (l.length > lines.length) lines = l; }
      if (!lines.length) return { ok: false, error: 'No Goods ID and SKU ID columns in that file. Use Seller Center › Manage products › Export.' };
      const changed = temuGoods().save(lines);
      return { ok: true, listings: lines.length, products: new Set(lines.map(l => l.goodsId)).size, changed };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // A listing page for a channel SKU, in the pane or externally. With an
  // eBay item number (ChannelReferenceId) the exact product page opens;
  // otherwise the channel's SKU-search template.
  ipcMain.handle('listing:open', (_e, { sku, channel, external, refId }) => {
    const cfg = config.load();
    let url = '';
    // "TEMU US" / "EBAY" / "WALMART" column names -> the template keys
    const ch = String(channel || '').toLowerCase();
    const key = ch.includes('walmart') ? 'walmart' : ch.includes('ebay') ? 'ebay' : ch.includes('temu') ? 'temu' : ch;
    const ref = String(refId || '').trim();
    // the public product page when Linnworks carries the marketplace's
    // numeric item id (owner 2026-09-25: click the channel SKU -> product page)
    if (key === 'ebay' && /^\d{9,15}$/.test(ref)) {
      url = `https://www.ebay.com/itm/${ref}`;
    } else if (key === 'walmart' && /^\d{5,15}$/.test(ref)) {
      url = `https://www.walmart.com/ip/${ref}`;
    } else if (key === 'temu' && /^\d{6,20}$/.test(ref)) {
      // Linnworks holds Temu's SKU ID (variation), not the Goods ID a
      // temu.com page needs (owner 2026-12-20: goods_id=<SKU ID> shows
      // "sold out", sku_id= alone opens nothing). The Goods ID comes from
      // Seller Center's product export (Stock › Actions › Import Temu
      // products, temugoods.js); without one, open Seller Center and hand
      // the SKU ID back for the clipboard, to paste in Manage products.
      const goods = temuGoods().goodsFor(ref, sku);
      if (goods) {
        url = `https://www.temu.com/goods.html?goods_id=${goods}`;
      } else {
        shell.openExternal('https://seller.temu.com/');
        return { ok: true, external: true, copy: ref, note: `Temu SKU ID ${ref} copied. Paste it in Seller Center's Manage products search, or import Temu's product export under Stock › Actions so this opens the product page.` };
      }
    } else {
      const tpl = String((cfg.listingUrlTemplates || {})[key] || '').trim();
      if (!tpl || !/^https:\/\//i.test(tpl)) return { ok: false, error: 'No listing link set for this channel.' };
      url = tpl.replaceAll('{sku}', encodeURIComponent(String(sku)));
    }
    if (external || cfg.captureOnly) {
      shell.openExternal(url);
      return { ok: true, external: true };
    }
    ensurePane().webContents.loadURL(url).catch(() => { /* nav errors show in-pane */ });
    return { ok: true };
  });
  // Which stock items carry a link on each channel — for the per-channel
  // "No eBay / No Walmart" stock filters. Derived from the item-level link
  // records via the shared unlisted scan (the channel scan feed lies).
  ipcMain.handle('mapping:linkedSets', async () => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const c = await runUnlistedScan(cfg);
      // the channel SKU strings ride along for the stock search box
      return { ok: true, sets: c.sets || {}, chskus: c.chskus || {} };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // Channel mapping (the in-app Linnworks mapping screen): catalog feed,
  // link, unlink. The catalog is cached per channel — filtering is local.
  ipcMain.handle('mapping:channels', async () => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      return { ok: true, channels: await client.getMappingChannels() };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Cross-check unlinked feed rows against Inventory's channel-SKU records
  // (the truth the Stock page uses). Candidates: unlinked listings whose SKU
  // exists as an inventory SKU - one bulk id lookup, then one throttled
  // per-item call each. Mutates the cached items so later opens keep it.
  async function overlayMappingLinks(cfg, key, items, channelId, source, subSource) {
    const unlinked = items.filter(i => !i.linked && i.sku);
    if (!unlinked.length) return;
    const client = new LinnworksClient(cfg.linnworks);
    const ids = await client.getStockItemIdsBySkus(unlinked.map(i => i.sku));
    for (const it of unlinked) {
      if (mappingCache.get(key)?.items !== items) return; // superseded fetch
      const id = ids.get(String(it.sku).toUpperCase());
      if (!id) continue;
      let records = [];
      try { records = await client.getChannelSkus(id); } catch { continue; }
      const hit = records.some(r =>
        r.source === source && r.subSource === subSource
        && String(r.sku).toUpperCase() === String(it.sku).toUpperCase());
      if (!hit) continue;
      it.linked = true;
      it.linkedItemId = id;
      if (win && !win.isDestroyed()) {
        win.webContents.send('mapping:overlay', { channelId, sku: it.sku, stockItemId: id });
      }
    }
  }

  // Listings Linnworks has not downloaded yet (why and how: mapahead.js).
  // Walmart's own item list, read with the app's Walmart keys and kept ten
  // minutes like Linnworks' list; Refresh reads it again. null = no keys.
  let wmOwn = { at: 0, items: null, promise: null };
  function wmOwnListings(force) {
    if (!wmKeys()) return Promise.resolve(null);
    if (!force && wmOwn.items && Date.now() - wmOwn.at < 10 * 60 * 1000) return Promise.resolve(wmOwn);
    if (wmOwn.promise) return wmOwn.promise;
    wmOwn.promise = wmClient().allItems()
      .then((items) => { wmOwn = { at: Date.now(), items, promise: null }; return wmOwn; })
      .catch((e) => { wmOwn.promise = null; throw e; });
    return wmOwn.promise;
  }
  // The rows ahead of Linnworks' list for one channel. A row that looks
  // unlinked and is named exactly like a Linnworks SKU is checked against
  // that item's real link records first: Linnworks' list can drop a live
  // listing for one scan, and such a row must not read "not linked".
  async function aheadRows(cfg, feed, own, source, subSource) {
    let log = [];
    try { log = db.mappingLogRows(new Date(Date.now() - mapahead.AHEAD_DAYS * 86400000).toISOString()); } catch { /* no history: the lists alone */ }
    const rows = mapahead.rows({
      feed, own, links: mapahead.logLinks(log, source, subSource),
      chrecs: (unlistedCache && unlistedCache.chrecs) || {}, source, subSource, now: Date.now(),
    });
    const open = rows.filter(r => !r.linked).slice(0, 25);
    if (open.length) {
      try {
        const client = new LinnworksClient(cfg.linnworks);
        const ids = await client.getStockItemIdsBySkus(open.map(r => r.sku));
        for (const r of open) {
          const id = ids.get(String(r.sku).toUpperCase());
          if (!id) continue;
          const rec = (await client.getChannelSkus(id).catch(() => [])).find(c => c.source === source && c.subSource === subSource
            && String(c.sku).toUpperCase() === String(r.sku).toUpperCase());
          if (rec) { r.linked = true; r.linkedItemId = id; r.rowId = rec.rowId || ''; }
        }
      } catch { /* the rows stay as the lists gave them */ }
    }
    return mapahead.order(rows);
  }

  ipcMain.handle('mapping:items', async (_e, { channelId, source, subSource, force }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const key = `${channelId}|${source}|${subSource}`;
    const hit = mappingCache.get(key);
    const kept = !force && hit && Date.now() - hit.at < 10 * 60 * 1000;
    // the marketplace's own list is read beside Linnworks', not after it
    let ownErr = '';
    const ownP = /walmart/i.test(source) ? wmOwnListings(!!force).catch((e) => { ownErr = e.message || 'Walmart did not answer.'; return null; }) : Promise.resolve(null);
    try {
      let items = kept ? hit.items : null;
      let at = kept ? hit.at : 0;
      if (!kept) {
        const client = new LinnworksClient(cfg.linnworks);
        items = await client.getChannelItems(channelId, source, subSource);
        at = Date.now(); // when Linnworks gave this list: the dialog shows it and reloads by it
        mappingCache.set(key, { at, items });
        // The scan feed lags: a link made in Linnworks' Product Details (or
        // seconds ago in this dialog) stays "not linked" until the channel's
        // next listing scan. Overlay the REAL link records in the background;
        // confirmed links stream to the dialog as they are found.
        overlayMappingLinks(cfg, key, items, channelId, source, subSource).catch(() => {});
      }
      const own = await ownP;
      const ahead = await aheadRows(cfg, items, own && own.items, source, subSource);
      // `own`: the marketplace itself was read, so a listing missing here is
      // missing there too. The newer of the two reads dates the list.
      return {
        ok: true, items: ahead.concat(items), at: Math.max(at, (own && own.at) || 0), cached: kept,
        own: !!own, ownErr, ahead: ahead.length,
      };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // One signed-in client for a run of links, not a new sign-in per listing
  let mapClient = { key: '', client: null };
  function mappingClient(cfg) {
    const key = JSON.stringify(cfg.linnworks || {});
    if (mapClient.key !== key) mapClient = { key, client: new LinnworksClient(cfg.linnworks) };
    return mapClient.client;
  }
  // `targetId`: the target's stock item id where the window already holds it,
  // which saves a slow search by SKU
  ipcMain.handle('mapping:link', async (_e, { channelSku, source, subSource, targetSku, targetId, channelRefId, ahead }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const client = mappingClient(cfg);
      const stockItemId = targetId || await client.findStockItemIdBySku(targetSku);
      if (!stockItemId) return { ok: false, error: `${targetSku} not found in Linnworks.` };
      const already = (r) => r.source === source && r.subSource === subSource
        && String(r.sku).toUpperCase() === String(channelSku).toUpperCase();
      // duplicate guard: a repeat click (or a half-landed earlier attempt)
      // must not stack a second record
      try {
        const had = (await client.getChannelSkus(stockItemId)).find(already);
        if (had) {
          mappingCache.clear();
          // a listing Linnworks has not downloaded is shown from the history
          // alone: say it is linked there, once, or its row keeps reading
          // "not linked" (linked in Linnworks itself, or on another computer)
          if (ahead) {
            let known = null;
            try { known = mapahead.logLinks(db.mappingLogRows(new Date(Date.now() - mapahead.AHEAD_DAYS * 86400000).toISOString()), source, subSource).get(String(channelSku).trim().toUpperCase()); } catch { /* write the line */ }
            if (!known || !known.linked || String(known.sku).toUpperCase() !== String(targetSku).toUpperCase()) {
              recordMappingRow('mapped', { sku: targetSku, channelSku, source, subSource, ahead: true });
            }
          }
          return { ok: true, alreadyLinked: true, stockItemId, rowId: had.rowId || '' };
        }
      } catch { /* pre-check is best-effort */ }
      try {
        await client.linkChannelSku(channelSku, source, subSource, stockItemId, channelRefId);
      } catch (e) {
        // Linnworks 500s "Could not update channel mappings" and STILL
        // creates the record (verified live) — trust the re-check, not
        // the status code
        const landed = (await client.getChannelSkus(stockItemId).catch(() => [])).some(already);
        if (!landed) throw e;
      }
      // a link made ahead of Linnworks' download is trusted only once its
      // record reads back: there is no listing row to show it otherwise
      let rowId = '';
      if (ahead) {
        const rec = (await client.getChannelSkus(stockItemId)).find(already);
        if (!rec) return { ok: false, error: `Linnworks did not keep the link for ${channelSku}. Nothing was changed.` };
        rowId = rec.rowId || '';
      }
      mappingCache.clear();
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] }; // links change what is unlisted
      recordMappingRow('mapped', { sku: targetSku, channelSku, source, subSource, ahead: !!ahead });
      kickChannelMapRebuild(20000); // Profit's SKU map follows, once the dialog has re-read the catalog
      // the renderer patches its missing-listing sets with this id at once —
      // the scan feed lags far behind the real link records
      return { ok: true, stockItemId, rowId };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Retro-link check (owner 2026-08-14): whether Linnworks attaches a NEW
  // link to open orders that already carried this channel SKU was an open
  // question — so it is verified instead of assumed. Their lines are re-read
  // fresh; unlinked lines ship without deducting stock, and the renderer
  // warns with the exact unit count. Its own call, once for a whole run of
  // links: it reads every open order, and inside mapping:link it held each
  // link up (owner 2026-12-22: "everytime I map there is a delay").
  ipcMain.handle('mapping:linkOrders', async (_e, channelSkus) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const want = new Set((channelSkus || []).map(x => String(x).toUpperCase()));
      const match = (li) => want.has(String(li.channelSku || li.sku || '').toUpperCase());
      const read = async () => {
        openOrdersCache = { at: 0, data: null, promise: null }; // linkage flags must be re-read
        const all = await getOpenOrdersCached(cfg);
        const lines = [];
        for (const o of all) {
          for (const li of o.items || []) {
            if (li.isService) continue;
            if (match(li)) lines.push(li);
            for (const ch of li.children || []) if (match(ch)) lines.push(ch);
          }
        }
        return lines;
      };
      let lines = await read();
      if (lines.some(l => l.unlinked)) {
        await new Promise(r => setTimeout(r, 2500)); // Linnworks may attach lazily
        lines = await read();
      }
      const orders = {
        count: lines.length,
        units: lines.reduce((s, l) => s + (Number(l.quantity) || 0), 0),
        pending: lines.filter(l => l.unlinked).length,
      };
      return { ok: true, orders };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('mapping:unlink', async (_e, { rowId, sku, channelSku, source, subSource, stockItemId }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      // a link made before Linnworks downloaded the listing has its id only
      // on the item's own link records: find it there by the listing's SKU
      if (!rowId && channelSku && (stockItemId || sku)) {
        const id = stockItemId || await client.findStockItemIdBySku(sku);
        const rec = id && (await client.getChannelSkus(id)).find(r => r.source === source && r.subSource === subSource
          && String(r.sku).toUpperCase() === String(channelSku).toUpperCase());
        rowId = (rec && rec.rowId) || '';
      }
      if (!rowId) return { ok: false, error: 'This listing carries no link id — rescan the channel in Linnworks.' };
      await client.unlinkChannelSku(rowId);
      mappingCache.clear();
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      recordMappingRow('unmapped', { sku, channelSku, source, subSource });
      kickChannelMapRebuild(20000);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  /* ---------- in-app updater (owner 2026-09-18: "instead of needing to go
     to GitHub... install it here") — checks the latest GitHub release; one
     click downloads the right installer and opens it. ---------- */
  const UPDATE_REPO = 'amiablet21/capture-station';
  let updateInfo = null; // { version, url, name }
  const verNewer = (a, b) => { // is a newer than b (x.y.z strings)
    const pa = String(a).split('.').map(Number);
    const pb = String(b).split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return true;
      if ((pa[i] || 0) < (pb[i] || 0)) return false;
    }
    return false;
  };
  // one check, reported back so the footer's "Check for updates" button
  // can say what it found (owner 2026-10-01: "instead of waiting for it";
  // ported from the trusting-mccarthy branch 2026-10-08 after the owner
  // asked why a station could not pull v1.30.2)
  async function checkForUpdate() {
    const current = app.getVersion();
    try {
      const res = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
        headers: { 'User-Agent': 'CaptureStation', Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) return { ok: false, current, error: res.status === 403 ? 'GitHub is rate-limiting this station — try again in a few minutes.' : `GitHub answered HTTP ${res.status}.` };
      const j = await res.json();
      const latest = String(j.tag_name || '').replace(/^v/, '');
      if (!latest) return { ok: false, current, error: 'No release found.' };
      if (!verNewer(latest, current)) return { ok: true, current, latest, update: false };
      const want = process.platform === 'darwin' ? /\.dmg$/i : /\.exe$/i;
      const asset = (j.assets || []).find(a => want.test(String(a.name || '')));
      if (!asset) return { ok: true, current, latest, update: false, building: true }; // the platform's installer hasn't finished building yet
      updateInfo = { version: latest, url: asset.browser_download_url, name: asset.name };
      if (useMacAuto()) {
        // in-place on the Mac too (owner 2026-10-08: "I want it to be like
        // an update now"); the DMG downloads only when Update now is pressed
        // (owner 2026-10-09: "I prefer that I press on the button myself")
        macPending = { version: latest, url: asset.browser_download_url, name: asset.name };
        if (macReady.version !== latest && !(macDl.promise && macDl.version === latest)) {
          if (win && !win.isDestroyed()) win.webContents.send('update:available', { version: latest, current, auto: true });
        }
        return { ok: true, current, latest, update: true, auto: true, ready: macReady.version === latest, downloading: !!(macDl.promise && macDl.version === latest) };
      }
      if (process.platform === 'darwin') {
        // the installer route, and why (owner 2026-10-09: "why is it asking
        // for an installer?") — the menu shows the reason
        const why = macWhyNotInPlace();
        if (win && !win.isDestroyed()) win.webContents.send('update:available', { version: latest, current, why });
        return { ok: true, current, latest, update: true, why };
      }
      if (useAuto() && (j.assets || []).some(a => /^latest\.yml$/i.test(String(a.name || '')))) {
        // in-place: electron-updater downloads it now and the footer says
        // "Restart to update" when it is on disk
        if (updateReady !== latest) autoCheck();
        return { ok: true, current, latest, update: true, auto: true, ready: updateReady === latest };
      }
      if (win && !win.isDestroyed()) win.webContents.send('update:available', { version: latest, current });
      return { ok: true, current, latest, update: true };
    } catch (e) {
      return { ok: false, current, error: 'Could not reach GitHub — offline?' }; // next pass tries again
    }
  }
  ipcMain.handle('update:check', () => checkForUpdate());
  // ---- the in-place path (Windows, packaged): background download, install on restart ----
  let updateReady = ''; // version downloaded and waiting for a restart
  // the in-place path failed (no latest.yml, a dropped connection, disk):
  // the installer download stands in for the next 20 minutes, then the
  // in-place path is tried again — a one-off hiccup must not pin a station
  // on installers until it is restarted
  let autoBrokenAt = 0;
  const useAuto = () => !!autoUpdater && process.platform === 'win32' && app.isPackaged && Date.now() - autoBrokenAt > 20 * 60 * 1000;
  if (autoUpdater && process.platform === 'win32' && app.isPackaged) {
    autoUpdater.autoDownload = false; // the download waits for Update now (owner 2026-10-09)
    autoUpdater.autoInstallOnAppQuit = true; // once downloaded, a quit installs it
    autoUpdater.logger = null;
    const tell = (ch, payload) => { if (win && !win.isDestroyed()) win.webContents.send(ch, payload); };
    autoUpdater.on('update-available', (info) => tell('update:available', { version: info.version, current: app.getVersion(), auto: true }));
    autoUpdater.on('download-progress', (p) => tell('update:progress', { percent: Math.round(p.percent || 0) }));
    autoUpdater.on('update-downloaded', (info) => { updateReady = info.version; tell('update:downloaded', { version: info.version }); });
    autoUpdater.on('error', (e) => {
      autoBrokenAt = Date.now(); // the next checks use the installer-download path for a while
      console.log(`[update] in-place updater failed, falling back to the installer download: ${e && e.message}`);
      checkForUpdate().catch(() => {});
    });
  }
  async function autoCheck() {
    try { await autoUpdater.checkForUpdates(); } catch (e) { autoBrokenAt = Date.now(); }
  }
  // ---- the Mac in-place path: the build is unsigned, so electron-updater
  // (Squirrel.Mac) refuses it. Instead the DMG downloads to a temp folder
  // and "Restart to update" hands a small shell script the job: wait for
  // the app to exit, mount the DMG, copy the new bundle in beside the old
  // one, swap them, clear quarantine, relaunch. A copy that fails leaves
  // the old bundle in place, reopens it and opens the DMG for a hand install.
  let macReady = { version: '', path: '' };
  let macDl = { version: '', promise: null };
  let macPending = { version: '', url: '', name: '' }; // the newest release on record, downloaded on request
  let macBrokenAt = 0;
  let macFailReason = ''; // why the installer route is standing in (shown in the update menu)
  const updLogPath = () => path.join(app.getPath('temp'), 'dws-stock-update', 'update.log');
  const updLog = (msg) => { try { fs.mkdirSync(path.dirname(updLogPath()), { recursive: true }); fs.appendFileSync(updLogPath(), `${new Date().toISOString()} ${msg}\n`); } catch { /* best effort */ } };
  const macBundle = () => {
    // /Applications/DWS Stock.app/Contents/MacOS/DWS Stock -> the .app
    const b = path.resolve(process.execPath, '..', '..', '..');
    return /\.app$/i.test(b) ? b : '';
  };
  const macInstallDir = () => {
    const cur = macBundle();
    for (const d of [cur ? path.dirname(cur) : '', '/Applications']) {
      if (!d) continue;
      try { fs.accessSync(d, fs.constants.W_OK); return d; } catch { /* next */ }
    }
    return '';
  };
  const useMacAuto = () => process.platform === 'darwin' && app.isPackaged && !!macBundle() && !!macInstallDir() && Date.now() - macBrokenAt > 20 * 60 * 1000;
  const macWhyNotInPlace = () => {
    if (!app.isPackaged) return 'development build';
    if (!macBundle()) return 'the app is not running from a .app bundle';
    if (!macInstallDir()) return 'neither the app\'s folder nor Applications is writable — drag DWS Stock into Applications';
    if (Date.now() - macBrokenAt <= 20 * 60 * 1000) return `the in-place download failed ${Math.round((Date.now() - macBrokenAt) / 60000)} min ago (${macFailReason || 'unknown error'}); it is tried again 20 min after that`;
    return '';
  };
  const tellUpd = (ch, payload) => { if (win && !win.isDestroyed()) win.webContents.send(ch, payload); };
  async function downloadTo(url, dest, onPct) {
    const res = await fetch(url, { headers: { 'User-Agent': 'CaptureStation' }, redirect: 'follow' });
    if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`);
    const total = Number(res.headers.get('content-length')) || 0;
    const tmp = `${dest}.part`;
    const out = fs.createWriteStream(tmp);
    let got = 0;
    let lastPct = -1;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.length;
      if (!out.write(Buffer.from(value))) await new Promise(r => out.once('drain', r));
      const pct = total ? Math.floor(got / total * 100) : 0;
      if (pct !== lastPct) { lastPct = pct; onPct(pct); }
    }
    await new Promise((resolve, reject) => { out.on('error', reject); out.end(resolve); });
    if (total && got !== total) throw new Error('Download ended early.');
    fs.renameSync(tmp, dest);
  }
  function macDownload(version, url, name) {
    if (macDl.promise && macDl.version === version) return macDl.promise;
    const dir = path.join(app.getPath('temp'), 'dws-stock-update');
    const dest = path.join(dir, name);
    macDl = {
      version,
      promise: (async () => {
        try {
          fs.mkdirSync(dir, { recursive: true });
          // older downloads go; the logs and the install script stay for diagnosis
          for (const f of fs.readdirSync(dir)) { if (f !== name && !/^(install|update)\./.test(f)) { try { fs.rmSync(path.join(dir, f), { recursive: true, force: true }); } catch { /* old download */ } } }
          updLog(`download v${version} start ${url}`);
          // a dropped connection is retried before the installer route stands in
          let lastErr = null;
          for (let attempt = 1; attempt <= 3 && !fs.existsSync(dest); attempt++) {
            try {
              await downloadTo(url, dest, (pct) => tellUpd('update:progress', { percent: pct }));
              lastErr = null;
            } catch (e) {
              lastErr = e;
              updLog(`download v${version} attempt ${attempt} failed: ${e && e.message}`);
              try { fs.rmSync(`${dest}.part`, { force: true }); } catch { /* best effort */ }
              if (attempt < 3) await new Promise(r => setTimeout(r, 5000 * attempt));
            }
          }
          if (lastErr) throw lastErr;
          macReady = { version, path: dest };
          updLog(`download v${version} done ${dest}`);
          tellUpd('update:downloaded', { version });
        } catch (e) {
          macBrokenAt = Date.now(); // the installer-download button stands in for a while
          macFailReason = String((e && e.message) || e || 'unknown error').slice(0, 160);
          console.log(`[update] Mac in-place download failed, falling back to the installer download: ${macFailReason}`);
          updLog(`download v${version} gave up: ${macFailReason}`);
          try { fs.rmSync(`${dest}.part`, { force: true }); } catch { /* best effort */ }
          tellUpd('update:available', { version, current: app.getVersion(), why: macWhyNotInPlace() });
        } finally {
          macDl = { version: '', promise: null };
        }
      })(),
    };
    return macDl.promise;
  }
  function macSwap(dmg) {
    const cur = macBundle();
    const dir = macInstallDir();
    if (!cur || !dir) return { ok: false, error: 'Drag DWS Stock into Applications first, then update from there.' };
    const log = path.join(app.getPath('temp'), 'dws-stock-update', 'install.log');
    const script = `#!/bin/bash
# DWS Stock in-place update: runs after the app closes
PID="$1"; DMG="$2"; CUR="$3"; DIR="$4"
exec >"$5" 2>&1
echo "waiting for pid $PID"
for i in $(seq 1 60); do kill -0 "$PID" 2>/dev/null || break; sleep 0.5; done
MNT=$(mktemp -d /tmp/dws-stock-update.XXXXXX)
if ! hdiutil attach -nobrowse -noverify -noautoopen -quiet -mountpoint "$MNT" "$DMG"; then echo "mount failed"; open "$CUR"; open "$DMG"; exit 1; fi
APP=$(/bin/ls -d "$MNT"/*.app 2>/dev/null | head -1)
if [ -z "$APP" ]; then echo "no app in dmg"; hdiutil detach "$MNT" -quiet; open "$CUR"; open "$DMG"; exit 1; fi
NAME=$(basename "$APP")
DEST="$DIR/$NAME"
NEW="$DIR/.$NAME.new"
OLD="$DIR/.$NAME.old"
rm -rf "$NEW" "$OLD"
if ditto "$APP" "$NEW"; then
  xattr -cr "$NEW" 2>/dev/null
  [ -e "$DEST" ] && mv "$DEST" "$OLD"
  if mv "$NEW" "$DEST"; then
    rm -rf "$OLD"
    if [ "$CUR" != "$DEST" ] && [ -d "$CUR" ]; then rm -rf "$CUR"; fi
    echo "installed $DEST"
    hdiutil detach "$MNT" -quiet || hdiutil detach "$MNT" -force -quiet
    rmdir "$MNT" 2>/dev/null
    open "$DEST"
    exit 0
  fi
  [ -e "$OLD" ] && mv "$OLD" "$DEST"
fi
echo "copy failed"
rm -rf "$NEW"
hdiutil detach "$MNT" -quiet || hdiutil detach "$MNT" -force -quiet
open "$CUR"; open "$DMG"
exit 1
`;
    const sh = path.join(app.getPath('temp'), 'dws-stock-update', 'install.sh');
    try {
      fs.writeFileSync(sh, script, { mode: 0o755 });
      const child = spawn('/bin/bash', [sh, String(process.pid), dmg, cur, dir, log], { detached: true, stdio: 'ignore' });
      child.unref();
      updLog(`swap script started for ${dmg} -> ${dir} (current ${cur})`);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
  // Update now: start the download (owner 2026-10-09 — nothing downloads on
  // its own); progress and update:downloaded follow, the restart is a
  // separate press (or automatic when the menu's Update now was used)
  ipcMain.handle('update:download', async () => {
    if (process.platform === 'darwin') {
      if (macReady.version && macPending.version === macReady.version) return { ok: true, ready: true, version: macReady.version };
      if (!macPending.version) return { ok: false, error: 'No update on record — press the version button to check.' };
      if (!useMacAuto()) return { ok: false, error: macWhyNotInPlace() || 'In-place updates are not available on this station.' };
      macDownload(macPending.version, macPending.url, macPending.name);
      return { ok: true, version: macPending.version };
    }
    if (useAuto()) {
      if (updateReady) return { ok: true, ready: true, version: updateReady };
      try { await autoUpdater.downloadUpdate(); return { ok: true }; } catch (e) { autoBrokenAt = Date.now(); return { ok: false, error: e.message }; }
    }
    return { ok: false, error: 'In-place updates are not available on this station.' };
  });
  ipcMain.handle('update:install', async () => {
    if (process.platform === 'darwin' && macReady.version && macReady.path && fs.existsSync(macReady.path)) {
      const r = macSwap(macReady.path);
      if (!r.ok) return r;
      setTimeout(() => app.quit(), 400); // the script takes over once this process is gone
      return { ok: true, restart: true, version: macReady.version };
    }
    if (updateReady) {
      // the new build is on disk: close and let the installer run silently
      setImmediate(() => autoUpdater.quitAndInstall(true, true));
      return { ok: true, restart: true, version: updateReady };
    }
    if (!updateInfo) return { ok: false, error: 'No update on record — try again in a minute.' };
    try {
      const res = await fetch(updateInfo.url, { headers: { 'User-Agent': 'CaptureStation' }, redirect: 'follow' });
      if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`);
      const buf = Buffer.from(await res.arrayBuffer());
      const dest = paneUniquePath(app.getPath('downloads'), updateInfo.name);
      fs.writeFileSync(dest, buf);
      await shell.openPath(dest);
      return { ok: true, file: path.basename(dest), version: updateInfo.version };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  setTimeout(() => { checkForUpdate(); }, 20 * 1000); // let startup settle first
  // every 30 minutes, not 4 hours (owner 2026-10-08: "I have to wait?");
  // GitHub allows 60 anonymous calls an hour per address, this is two
  setInterval(() => { checkForUpdate(); }, 30 * 60 * 1000);

  // Walmart shipped-orders file: pick the Seller Center download, fill
  // tracking onto matching queue rows in bulk (see shipfile.js)
  ipcMain.handle('ship:importFile', async () => {
    const pick = await dialog.showOpenDialog(win, {
      title: 'Import shipped orders (Walmart download)',
      filters: [{ name: 'Shipped orders', extensions: ['xlsx', 'csv'] }],
      properties: ['openFile'],
    });
    if (pick.canceled || !pick.filePaths[0]) return { ok: true, canceled: true };
    try {
      const shipfile = require('./shipfile.js');
      const records = shipfile.extractShipped(pick.filePaths[0]);
      const summary = shipfile.applyShipped(db, records);
      if (summary.filled) writeDailyCsv(); // the CSV mirror carries tracking
      pushState();
      return { ok: true, ...summary };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Walmart orders Linnworks never imported (wmmissed.js): the list, a
  // check on demand, and another try for an order that needed a look
  ipcMain.handle('wmMissed:state', () => {
    const cfg = config.load();
    const m = cfg.wmMissed || {};
    return {
      enabled: !!m.enabled, since: m.since || '', dryRun: !!cfg.dryRun, off: wmMissedWhyOff(cfg),
      last: wmMissedLast, everyMin: Math.round(WM_MISSED_EVERY_MS / 60000), waitMin: Math.round(wmmissed.WAIT_MS / 60000),
      station: retsync.stationName() || '', records: wmMissedRecords(true).slice(0, 400),
    };
  });
  ipcMain.handle('wmMissed:run', async () => {
    try {
      const res = await runWmMissed(true);
      return { ok: !!res.ok, busy: !!res.busy, off: !!res.off, error: res.error || '', added: (res.added || []).length, attention: (res.attention || []).length, dry: (res.dry || []).length, checked: res.checked || 0, waiting: res.waiting || 0 };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('wmMissed:retry', async (_e, po) => {
    if (!wmMissedStore().retry(String(po || '').trim())) return { ok: false, error: 'That order is not waiting for another try on this computer.' };
    try {
      const res = await runWmMissed(true);
      return { ok: !!res.ok, error: res.error || '' };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  // "Skip" in the list: a person said to leave this order out. Nothing is
  // written to Linnworks; the order just stops waiting for anyone.
  ipcMain.handle('wmMissed:skip', (_e, po) => {
    const rec = wmMissedStore().skip(String(po || '').trim());
    if (!rec) return { ok: false, error: 'That order is not waiting for anyone on this computer.' };
    try { retsync.appendAux(wmmissed.PREFIX, { op: 'put', po: rec.po, ts: Date.now(), row: rec }); } catch { /* the local record stands */ }
    wmMissedRecords(true);
    pushState();
    return { ok: true };
  });
  // focus rescue: a click on an app input while the native pane holds the
  // keyboard hands it back (the input then focuses normally)
  ipcMain.handle('app:focus', () => {
    if (win && !win.isDestroyed()) win.webContents.focus();
    return { ok: true };
  });
  ipcMain.handle('order:openExternal', (_e, { orderNumber, channel, kind }) => {
    const url = buildMarketUrl(config.load(), channel, orderNumber, kind);
    if (!url) return { ok: false, error: 'No marketplace link set for this channel.' };
    shell.openExternal(url);
    return { ok: true };
  });
  ipcMain.handle('orders:refresh', async () => {
    runWmCancelCheck(); // the cancel tags come along, without holding up the list
    // Refresh = "make everything right, now": run a routing pass first so
    // stock changes made OUTSIDE the app (Linnworks edits, marketplace
    // sales) take effect immediately instead of waiting the 5-minute tick
    const cfg = config.load();
    if (!cfg.captureOnly && cfg.stockRouting && cfg.stockRouting.enabled) {
      try {
        const routed = await runRouting();
        updateRouterRefusals(routed);
        if (routed && (routed.movedOut || routed.movedBack || (routed.errors && routed.errors.length))) {
          if (win && !win.isDestroyed()) win.webContents.send('routing:done', routed);
        }
      } catch { /* routing hiccups never block the refresh itself */ }
    }
    openOrdersCache = { at: 0, data: null, promise: null }; // force a fresh fetch
    await runOrderImport();
    // manual refresh also sweeps for new low-stock crossings (own throttle:
    // at most once per 5 minutes, so spamming Refresh stays cheap)
    runLowStockCheck(null, 5 * 60 * 1000).catch(() => { /* silent */ });
    return { ok: true };
  });
  // Per-order location move (same Orders/MoveToLocation call the router uses):
  // DS chip -> back to the warehouse; row action -> out to the fallback.
  // Unpark: clear the parked tag AND the lock in Linnworks so the stock
  // router can move the order again. The chip clears at once; the next
  // routing pass (or a manual refresh) does the actual moving.
  ipcMain.handle('orders:unpark', async (_e, { orderNumber }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const ref = String(orderNumber || '').trim();
    if (!ref) return { ok: false, error: 'Missing order number.' };
    try {
      const orders = await getOpenOrdersCached(cfg);
      const hit = (orders || []).find(o => String(o.reference).trim() === ref);
      if (!hit) return { ok: false, error: 'Order not found among open orders — refresh and try again.' };
      const client = new LinnworksClient(cfg.linnworks);
      await client.unparkOrder(hit.orderId);
      routerRefusedRefs.delete(ref);
      pushState();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('orders:move', async (_e, { orderNumber, target, force }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const ref = String(orderNumber || '').trim();
    if (!ref) return { ok: false, error: 'Missing order number.' };
    const sr = cfg.stockRouting || {};
    const primaryId = cfg.linnworks.locationId;
    const toId = target === 'primary' ? primaryId : sr.fallbackLocationId;
    const toName = target === 'primary'
      ? (cfg.linnworks.locationName || 'the warehouse')
      : (sr.fallbackLocationName || 'the fallback location');
    if (!toId) {
      return {
        ok: false,
        error: target === 'primary'
          ? 'No stock location selected (Settings).'
          : 'No fallback location selected (Settings > Sync).',
      };
    }
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const orders = await getOpenOrdersCached(cfg);
      const order = orders.find(o => String(o.reference).trim() === ref);
      if (!order) return { ok: false, error: 'Order not found in open orders - refresh and retry.' };
      if (order.locationId === toId) return { ok: false, error: `Order is already at ${toName}.` };
      // moving back to the warehouse: warn, never block - the owner may have
      // restocked seconds ago and Linnworks still shows zero
      if (target === 'primary' && !force) {
        const short = [];
        for (const it of order.items) {
          if (it.isService || it.unlinked || !it.stockItemId || it.stockItemId === ZERO_GUID) continue;
          const avail = await client.getAvailableAt(it.stockItemId, primaryId);
          if (avail < it.quantity) short.push(it.sku || it.channelSku || 'item');
        }
        if (short.length) {
          return {
            ok: false, needsConfirm: true,
            warn: `${toName} shows no available stock for ${short.join(', ')} — move anyway?`,
          };
        }
      }
      const res = await client.moveOrdersToLocation([order.orderId], toId);
      const moved = res && res.OrdersMoved ? res.OrdersMoved.length : 0;
      if (!moved) {
        const errs = ((res && res.Errors) || []).join('; ');
        return { ok: false, error: errs || 'Linnworks did not move the order.' };
      }
      openOrdersCache = { at: 0, data: null, promise: null }; // location changed
      await runOrderImport(); // refresh meta + queue so the chip updates
      return { ok: true, toName };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('order:open', (_e, id) => {
    const row = db.getRow(id);
    if (!row) return { ok: false, error: 'Row not found' };
    currentRowId = row.id;
    pushState();
    return { ok: true, row };
  });
  ipcMain.handle('undo', () => handleUndo());
  ipcMain.handle('rows:update', (_e, { id, fields }) => {
    fields = fields || {};
    if (typeof fields.tracking === 'string' && fields.carrier === undefined) {
      fields.carrier = classifyTracking(fields.tracking) || '';
    }
    const row = db.updateRow(id, fields);
    pushState();
    return { ok: !!row, row };
  });
  // "Shipped different item": save the substitution intent on the row.
  // Stock is corrected at process time; a SUBSTITUTION note goes on the
  // Linnworks order; routing follows the substitute's availability at once.
  ipcMain.handle('rows:substitute', async (_e, { id, sku, qty, note, clear, subFor }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const row = db.getRow(Number(id));
    if (!row) return { ok: false, error: 'Row not found.' };
    if (row.status === 'synced') return { ok: false, error: 'Already processed - the stock has moved.' };
    if (clear) {
      const cleared = db.setSubstitution(row.id, '', 0, '', '');
      pushState();
      // routing runs in the BACKGROUND: it pages the whole open-order book,
      // which took long enough to look like a frozen dialog. The row (and
      // its DS badge) update themselves when the pass finishes.
      reRouteAfterSubstitution(row.order_number).catch(() => { /* next tick retries */ });
      return { ok: true, row: cleared, moved: null };
    }
    const subSku = String(sku || '').trim();
    const subQty = Number(qty);
    if (!subSku) return { ok: false, error: 'Pick the SKU that actually shipped.' };
    if (!Number.isInteger(subQty) || subQty < 1) return { ok: false, error: 'Quantity must be a whole number of 1 or more.' };
    // sub_for: which listed line the substitute replaces — required on
    // multi-line orders (the renderer sends the clicked line's SKU)
    const updated = db.setSubstitution(row.id, subSku, subQty, String(note || '').trim().slice(0, 300), String(subFor || '').trim());
    pushState();
    // background routing (see the clear branch): the dialog closes at once
    reRouteAfterSubstitution(row.order_number).catch(() => { /* next tick retries */ });
    return { ok: true, row: updated, moved: null };
  });
  ipcMain.handle('rows:clearFailed', () => {
    const removed = db.clearFailedNotFound();
    if (removed && currentRowId && !db.getRow(currentRowId)) currentRowId = null;
    pushState();
    return { ok: true, removed };
  });
  // the Cancel order button on the red "Customer wants to cancel" tag (owner
  // 2026-12-17: "i want to be able to cancel this walmart order"; the flow of
  // variants/orders-cancel-button.html). The window asks wmCancel:check for
  // the warning, then wmCancel:run, then rows:delete for the Linnworks side:
  // Linnworks is only touched once Walmart shows the lines cancelled.
  function wmCancelWhyOff(cfg) {
    const w = cfg.walmart || {};
    if (cfg.captureOnly) return 'This computer is in Capture only mode.';
    if (!(w.clientId && w.clientSecret)) return 'The Walmart keys are not set (Settings › Shipping).';
    return '';
  }
  ipcMain.handle('wmCancel:check', async (_e, po) => {
    const cfg = config.load();
    const why = wmCancelWhyOff(cfg);
    if (why) return { ok: false, error: why };
    try {
      const plan = walmart.cancelPlan(await new walmart.WalmartClient(cfg.walmart).rawOrder(String(po || '')));
      return { ok: true, dryRun: !!cfg.dryRun, ...plan };
    } catch (e) {
      return { ok: false, error: `Could not read the order from Walmart: ${e.message}` };
    }
  });
  ipcMain.handle('wmCancel:run', async (_e, po) => {
    po = String(po || '').trim();
    const cfg = config.load();
    const why = wmCancelWhyOff(cfg);
    if (why) return { ok: false, error: why };
    const client = new walmart.WalmartClient(cfg.walmart);
    let plan;
    try { plan = walmart.cancelPlan(await client.rawOrder(po)); } catch (e) {
      return { ok: false, error: `Could not read the order from Walmart, so nothing was cancelled: ${e.message}` };
    }
    if (!plan.cancel.length) {
      return { ok: false, error: plan.done.length && !plan.others.length
        ? 'Walmart shows this order cancelled already. Use the trash to cancel it in Linnworks.'
        : 'Walmart no longer shows a cancel request on this order. Nothing was changed.' };
    }
    if (cfg.dryRun) return { ok: true, dry: true, lines: plan.cancel, partial: plan.others.length > 0 };
    let after;
    try {
      after = walmart.cancelPlan(await client.cancelLines(po, plan.cancel));
    } catch (e) {
      return { ok: false, error: `Walmart didn't cancel it: ${e.message}. Nothing was changed.` };
    }
    // read back: the cancel only counts once Walmart lists those lines cancelled
    const isDone = (p) => plan.cancel.every(l => p.done.some(d => d.lineNumber === l.lineNumber));
    if (!isDone(after)) {
      await new Promise(r => setTimeout(r, 2000));
      try { after = walmart.cancelPlan(await client.rawOrder(po)); } catch { /* judged below */ }
    }
    if (!isDone(after)) {
      return { ok: false, error: 'Walmart took the request but does not show the lines cancelled yet. Check the order on Seller Center before anything else. Linnworks was not touched.' };
    }
    const who = retsync.enabled() ? retsync.stationName() : stockLogComputer();
    retsync.appendAux('wmcancel', { op: 'cancel', po, ts: Date.now(), at: new Date().toISOString(), station: who || '',
      lines: plan.cancel.map(l => ({ lineNumber: l.lineNumber, sku: l.sku, qty: l.qty })), partial: plan.others.length > 0 });
    delete wmCancelReq[po];
    pushState();
    return { ok: true, lines: plan.cancel, partial: plan.others.length > 0 };
  });
  // what deleting this line will do, for the warning: mode 'cancel' names
  // the open Linnworks order that goes with it; mode 'line' says why only
  // the line goes (why: captureOnly | notConnected | dryRun | processed |
  // notOpen | parts | excluded | unreachable)
  ipcMain.handle('rows:deleteCheck', async (_e, id) => {
    const row = db.getRow(Number(id));
    if (!row) return { ok: false, error: 'That line is already gone.' };
    const cfg = config.load();
    const local = deleteStaysLocal(cfg, row);
    if (local) return { ok: true, mode: 'line', why: local };
    try {
      const order = await openOrderForRow(new LinnworksClient(cfg.linnworks), cfg, row);
      if (!order) return { ok: true, mode: 'line', why: 'notOpen' };
      if (order.ambiguous) return { ok: true, mode: 'line', why: 'parts' };
      if (order.excluded) return { ok: true, mode: 'line', why: 'excluded', locationName: order.locationName };
      const m = orderMeta[`${String(row.order_number).trim()}#${order.orderId}`];
      return {
        ok: true, mode: 'cancel',
        order: {
          orderId: order.orderId, numOrderId: order.numOrderId,
          locationId: order.locationId, locationName: order.locationName,
          split: (m && m.split) || null,
          items: order.items.filter(it => !it.isService).map(it => ({ sku: it.sku || it.title || 'unknown item', qty: Number(it.quantity) || 1 })),
        },
      };
    } catch (e) {
      return { ok: true, mode: 'line', why: 'unreachable', error: e.message };
    }
  });
  // opts.cancelOrderId: the open Linnworks order the warning named. It is
  // cancelled first, and the line goes only once Linnworks no longer lists
  // it. Without it, only the line is removed (as before).
  ipcMain.handle('rows:delete', async (_e, id, opts) => {
    const cancelId = String((opts && opts.cancelOrderId) || '');
    let cancelled = false;
    if (cancelId) {
      const row = db.getRow(Number(id));
      if (!row) return { ok: false, error: 'That line is already gone.' };
      const cfg = config.load();
      if (deleteStaysLocal(cfg, row)) return { ok: false, error: 'This computer does not write to Linnworks. Nothing was changed.' };
      const ref = String(row.order_number || '').trim();
      const locId = String((opts && opts.locationId) || '');
      const isIt = (o) => !!o && String(o.orderId) === cancelId && String(o.reference || '').trim() === ref;
      const client = new LinnworksClient(cfg.linnworks);
      try {
        // still the open order the warning showed, at the same location
        if (!isIt(await client.findOpenOrder(ref, locId, cancelId))) {
          return { ok: false, error: 'The order changed in Linnworks since the warning. Nothing was cancelled. Press delete again to see where it stands.' };
        }
      } catch (e) {
        return { ok: false, error: `Could not reach Linnworks, so nothing was cancelled: ${e.message}` };
      }
      try {
        const who = retsync.enabled() ? retsync.stationName() : stockLogComputer();
        await client.cancelOrder(cancelId, locId, `Cancelled from DWS Stock${who ? ` (${who})` : ''}`);
        // read back: the cancel only counts once the open orders no longer list it
        let open = isIt(await client.findOpenOrder(ref, locId, cancelId));
        if (open) {
          await new Promise(r => setTimeout(r, 1500));
          open = isIt(await client.findOpenOrder(ref, locId, cancelId));
        }
        if (open) return { ok: false, error: 'Linnworks still lists the order as open, so it was not cancelled. The line is kept.' };
      } catch (e) {
        // a refusal, or an answer that never arrived: either way unconfirmed
        return { ok: false, error: `Linnworks did not confirm the cancel: ${e.message}. The line is kept. Press delete again to see where the order stands.` };
      }
      cancelled = true;
      cancelledHere.set(cancelId, Date.now());
      openOrdersCache = { at: 0, data: null, promise: null }; // the order list changed
      delete orderMeta[`${ref}#${cancelId}`];
      if (!db.rowsByOrderNumber(ref).some(r => r.id !== row.id)) delete orderMeta[ref];
    }
    if (currentRowId === id) currentRowId = null;
    db.deleteRow(id);
    // drop undo entries pointing at the deleted row
    for (let i = undoStack.length - 1; i >= 0; i--) {
      if (undoStack[i].rowId === id) undoStack.splice(i, 1);
    }
    pushState();
    return { ok: true, cancelled };
  });
  ipcMain.handle('sync:run', (_e, payload) => {
    if (config.load().captureOnly) return { error: 'Capture-only mode: syncing is turned off.' };
    return triggerSync('manual', payload && payload.ids);
  });
  ipcMain.handle('csv:openFolder', () => {
    writeDailyCsv();
    if (lastCsv && !lastCsv.error) shell.showItemInFolder(lastCsv.path);
    else shell.openPath(csvFolder());
    return { ok: true };
  });
  ipcMain.handle('csv:chooseFolder', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose CSV folder',
      defaultPath: csvFolder(),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (canceled || !filePaths[0]) return { ok: false, folder: csvFolder() };
    config.save({ csvFolder: filePaths[0] });
    pushState();
    return { ok: true, folder: filePaths[0] };
  });
  // saved keys never travel to the window (owner 2026-10-20: "Saved ✓ ·
  // Replace", not the key): the renderer gets has* flags, and a save that
  // leaves a key out keeps the stored one
  function publicConfig(cfg) {
    const out = structuredClone(cfg);
    const lw = out.linnworks || {};
    lw.hasApplicationSecret = !!lw.applicationSecret; lw.hasToken = !!lw.token;
    lw.applicationSecret = ''; lw.token = '';
    for (const a of (out.ups && out.ups.accounts) || []) {
      a.hasClientId = !!a.clientId; a.hasClientSecret = !!a.clientSecret;
      a.clientId = ''; a.clientSecret = '';
    }
    const w = out.walmart || (out.walmart = {});
    w.hasClientId = !!w.clientId; w.hasClientSecret = !!w.clientSecret;
    w.clientId = ''; w.clientSecret = '';
    const h = out.hubx || (out.hubx = {});
    h.hasClientId = !!h.clientId; h.hasClientSecret = !!h.clientSecret;
    h.clientId = ''; h.clientSecret = '';
    const pm = out.manifest || (out.manifest = {});
    pm.hasWebhookUrl = !!pm.webhookUrl; pm.hasToken = !!pm.token;
    pm.webhookUrl = ''; pm.token = '';
    const gb = out.grokBot || (out.grokBot = {});
    gb.hasWebhookUrl = !!gb.webhookUrl; gb.hasWebhookKey = !!gb.webhookKey;
    gb.syncDrive = !!gb.syncDrive;
    gb.webhookUrl = ''; gb.webhookKey = '';
    if (out.serverLink) out.serverLink.token = ''; // the sign-in token never reaches the window
    return out;
  }
  ipcMain.handle('config:get', () => publicConfig(config.load()));
  ipcMain.handle('config:set', (_e, patch) => {
    patch = patch || {};
    // the UPS account list is saved whole: carry each stored key over
    // unless the patch brings a replacement
    if (patch.ups && Array.isArray(patch.ups.accounts)) {
      const cur = config.load().ups.accounts;
      patch.ups.accounts = patch.ups.accounts.map((a, i) => {
        const was = cur.find(c => c.id === a.id) || cur[i] || {};
        const keep = { ...a };
        for (const f of ['clientId', 'clientSecret']) if (!keep[f]) keep[f] = was[f] || '';
        delete keep.hasClientId; delete keep.hasClientSecret;
        return keep;
      });
    }
    if (patch.walmart) {
      for (const f of ['clientId', 'clientSecret']) if (!patch.walmart[f]) delete patch.walmart[f];
      delete patch.walmart.hasClientId; delete patch.walmart.hasClientSecret;
    }
    if (patch.hubx) {
      for (const f of ['clientId', 'clientSecret']) if (!patch.hubx[f]) delete patch.hubx[f];
      delete patch.hubx.hasClientId; delete patch.hubx.hasClientSecret;
      if ('live' in patch.hubx) patch.hubx.live = !!patch.hubx.live;
    }
    if (patch.manifest) {
      for (const f of ['webhookUrl', 'token']) if (!patch.manifest[f]) delete patch.manifest[f];
      delete patch.manifest.hasWebhookUrl; delete patch.manifest.hasToken;
    }
    if (patch.grokBot) {
      for (const f of ['webhookUrl', 'webhookKey']) if (!patch.grokBot[f]) delete patch.grokBot[f];
      delete patch.grokBot.hasWebhookUrl; delete patch.grokBot.hasWebhookKey;
      if ('syncDrive' in patch.grokBot) patch.grokBot.syncDrive = !!patch.grokBot.syncDrive;
      delete patch.grokBot.driveAt;
    }
    delete patch.serverLink; // set only by signing in (link:signIn), never by a settings save
    if (patch.linnworks) {
      for (const f of ['applicationSecret', 'token']) if (!patch.linnworks[f]) delete patch.linnworks[f];
      delete patch.linnworks.hasApplicationSecret; delete patch.linnworks.hasToken;
    }
    // The missed-Walmart-orders check only handles orders placed after it was
    // switched on: ticking it stamps that moment. `since` is never taken
    // from the window.
    if (patch.wmMissed) {
      const was = config.load().wmMissed || {};
      patch.wmMissed = { enabled: !!patch.wmMissed.enabled };
      if (patch.wmMissed.enabled && (!was.enabled || !was.since)) patch.wmMissed.since = new Date().toISOString();
    }
    const wasWebOn = !!(config.load().web || {}).enabled; // load() is the live object save() changes
    const serverKey = (v) => [!!(v || {}).enabled, Number((v || {}).port) || 0, String((v || {}).backupDir || '')];
    const wasServer = JSON.stringify(serverKey(config.load().server));
    const cfg = config.save(patch);
    if (patch && patch.grokBot) syncGrokBotDrive({ write: true });
    if (patch && patch.returnsSync) startRetSync(); // folder/station changed
    if (patch.web && patch.web.enabled !== undefined && !!patch.web.enabled !== wasWebOn) startWeb();
    const nowServer = JSON.stringify(serverKey(config.load().server));
    if (patch.server && nowServer !== wasServer) startOfficeServer(); // on/off, port or backup folder changed
    pushState();
    return publicConfig(cfg);
  });
  ipcMain.handle('csv:export', () => exportCsv());
  ipcMain.handle('channelSkus:export', (_e, { channel, condition } = {}) => exportChannelSkus(channel, condition));
  ipcMain.handle('skus:export', () => exportLinnworksSkus());
  ipcMain.handle('salesStock:export', () => exportSalesStock());
  ipcMain.handle('linnworks:test', async (_e, creds) => {
    try {
      // a key left blank in Settings means the saved one
      const saved = config.load().linnworks;
      const c = creds || {};
      const result = await testConnection({
        applicationId: c.applicationId || saved.applicationId,
        applicationSecret: c.applicationSecret || saved.applicationSecret,
        token: c.token || saved.token,
      });
      return { ok: true, ...result };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('debug:get', () => ignoredLog.slice().reverse());
  ipcMain.handle('history:get', () => db.historyRows());
  ipcMain.handle('history:range', (_e, { from, to } = {}) => captureHistoryRange(from, to));
  // where each History parcel is (owner 2026-12-09; src/main/tracking.js):
  // the cache answers at once, the rest arrive as tracking:update
  let tracker = null;
  ipcMain.handle('tracking:get', (_e, list) => {
    if (!tracker) {
      tracker = new tracking.Tracker({
        file: path.join(app.getPath('userData'), 'tracking-status.json'),
        upsClient: () => {
          const a = ((config.load().ups || {}).accounts || []).find(x => x && x.clientId && x.clientSecret && x.accountNumber);
          return a ? new ups.UpsClient(a) : null;
        },
        send: (u) => { try { if (win && !win.isDestroyed()) win.webContents.send('tracking:update', u); } catch { /* window closing */ } },
      });
    }
    return tracker.get(list);
  });
  // Condition SKUs inherit the New listing's photo (owner 2026-09-15):
  // whenever the stock loads, any OPEN-BOX-/USED-/SCRAP- Linnworks item with
  // NO image whose base SKU (the name after the prefix, exact match) has one
  // gets that image attached by URL, set as main. Runs in the background per
  // load; each SKU is attempted once per app session, and the renderer gets
  // the new thumbnails pushed so the grid fills in without a refresh.
  const IMG_INHERIT_PREFIXES = ['OPEN-BOX-', 'USED-', 'SCRAP-'];
  const imgInheritTried = new Set();
  let imgInheritBusy = false;

  async function inheritConditionImages(client, items) {
    if (imgInheritBusy) return;
    imgInheritBusy = true;
    try {
      const bySku = new Map(items.map(i => [String(i.sku || '').toUpperCase(), i]));
      const pairs = [];
      for (const it of items) {
        if (it.image) continue;
        const sku = String(it.sku || '').toUpperCase();
        const pre = IMG_INHERIT_PREFIXES.find(p => sku.startsWith(p));
        if (!pre || imgInheritTried.has(sku)) continue;
        const base = bySku.get(sku.slice(pre.length));
        if (!base || !base.image) continue;
        imgInheritTried.add(sku);
        try {
          await client.addItemImageByUrl(it.sku, it.stockItemId, base.image);
          pairs.push({ sku: it.sku, image: base.image });
        } catch { /* once per session; the next app launch retries */ }
      }
      if (pairs.length && win && !win.isDestroyed()) {
        win.webContents.send('stock:imgInherited', { pairs });
        win.webContents.send('app:notice', {
          message: `${pairs.length} condition SKU${pairs.length === 1 ? '' : 's'} took the New listing's photo`,
        });
      }
    } finally {
      imgInheritBusy = false;
    }
  }

  // The Stock page re-walked the whole inventory on every tab entry
  // (owner 2026-10-08: a SKU click from the Overview "always lags"). One
  // minute of reuse: a second open inside that window answers at once;
  // every stock change the app makes drops the copy (invCacheClear), and
  // the Refresh button passes fresh:true.
  const INV_TTL_MS = 60 * 1000;
  let invCache = { at: 0, res: null, promise: null };
  const invCacheClear = () => { invCache = { at: 0, res: null, promise: null }; };
  invCacheClearHook = invCacheClear;
  ipcMain.handle('stock:get', async (_e, opts) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const fresh = !!(opts && opts.fresh);
    if (!fresh && invCache.res && Date.now() - invCache.at < INV_TTL_MS) return invCache.res;
    if (!fresh && invCache.promise) return invCache.promise;
    const run = (async () => {
      try {
        const client = new LinnworksClient(cfg.linnworks);
        const items = attachCosts(await withWalmartWfs(cfg, client.listInventory()));
        // fresh levels for free: run the low-stock crossing check on them
        runLowStockCheck(items).catch(() => { /* silent */ });
        inheritConditionImages(client, items).catch(() => { /* silent */ });
        const res = {
          ok: true,
          locationId: cfg.linnworks.locationId,
          locationName: cfg.linnworks.locationName || 'warehouse',
          items,
        };
        invCache = { at: Date.now(), res, promise: null };
        return res;
      } catch (e) {
        invCache.promise = null;
        return { ok: false, error: e.message };
      }
    })();
    invCache.promise = run;
    return run;
  });
  // Shelf tab: the sell-through radar (owner design sessions 2026-08-25 —
  // "what's rotting on the shelf?"; sales-rate upgrade signed off from the
  // demo, owner 2026-09-12). One row per stocked SKU — plus SOLD-OUT
  // condition SKUs, so a return that sold through still shows its numbers —
  // with every sale in the 90-day window riding along ([ts, qty, revenue]
  // triplets) so the renderer can aggregate any period without a refetch.
  // No new API surface: sales ride the salesCache window, stock rides
  // listInventory, arrival dates come from the returns log (condition SKUs)
  // and receiving sessions (everything else).
  ipcMain.handle('shelf:get', async (_e, payload) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    try {
      const day = (ms) => new Date(ms).toISOString().slice(0, 10);
      const now = Date.now();
      const windowDays = 90;
      const sales = await querySales(day(now - windowDays * 86400000), day(now), !!(payload && payload.force));
      if (!sales.ok) return sales;
      const client = new LinnworksClient(cfg.linnworks);
      const items = await client.listInventory();
      // every sale per SKU inside the window, newest first
      const perSku = new Map();
      for (const l of sales.lines) {
        const k = String(l.sku || '').toUpperCase();
        const ts = Date.parse(l.processedOn);
        if (!k || Number.isNaN(ts)) continue;
        if (!perSku.has(k)) perSku.set(k, []);
        perSku.get(k).push([ts, Number(l.qty) || 0, Math.round((Number(l.revenue) || 0) * 100) / 100]);
      }
      for (const list of perSku.values()) list.sort((a, b) => b[0] - a[0]);
      // when stock last ARRIVED: latest return routed into the SKU, or the
      // latest receiving session that carried it — whichever is newer
      const arrived = new Map();
      const bump = (sku, ts) => {
        const k = String(sku || '').toUpperCase();
        if (!k || Number.isNaN(ts)) return;
        if (!arrived.has(k) || ts > arrived.get(k)) arrived.set(k, ts);
      };
      for (const r of db.listReturns(1e9)) { // all of them: a SKU's last return may be old
        const ts = Date.parse(r.created_at);
        for (const it of r.items || []) bump(it.targetSku || it.sku, ts);
      }
      for (const s of (listReceivingSessions(500).sessions || [])) {
        const ts = Date.parse(s.finishedAt);
        for (const l of s.lines || []) bump(l.sku, ts);
      }
      // condition classification: prefix first, the mapping table as backstop
      const mapped = new Map(); // target SKU -> condition
      for (const conds of Object.values(db.getConditionMap())) {
        for (const [cond, target] of Object.entries(conds)) mapped.set(String(target).toUpperCase(), cond);
      }
      const condOf = (k) => k.startsWith('OPEN-BOX-') ? 'openbox'
        : k.startsWith('USED-') ? 'used'
          : k.startsWith('SCRAP-') ? 'scrap'
            : mapped.get(k) || 'new';
      const homeLoc = cfg.linnworks.locationId;
      const rows = [];
      for (const it of items) {
        const k = String(it.sku || '').toUpperCase();
        const home = (it.levels || []).find(l => l.locationId === homeLoc) || {};
        const units = Math.max(0, Number(home.stockLevel) || 0);
        const cond = condOf(k);
        if (cond === 'new') continue; // returns only (owner 2026-09-12 trim)
        const skuSales = perSku.get(k) || [];
        // the shelf shows what is ON it — plus condition SKUs that SOLD OUT
        // inside the window (the win would otherwise vanish from the page)
        if (!units && !skuSales.length) continue;
        rows.push({
          sku: it.sku, title: it.title || '', units,
          price: Number(it.retailPrice) || 0,
          cond,
          sales: skuSales,
          arrivedTs: arrived.get(k) || 0,
        });
      }
      return { ok: true, rows, windowDays };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Open orders containing one SKU, for the Stock page's "In orders" drill-down.
  ipcMain.handle('stock:openOrders', async (_e, { sku }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const wanted = String(sku || '').trim().toLowerCase();
    if (!wanted) return { ok: false, error: 'Missing SKU.' };
    try {
      const orders = await getOpenOrdersCached(cfg);
      const hits = [];
      for (const o of orders) {
        for (const line of o.items) {
          if (line.isService) continue; // service lines never reserve stock
          const base = {
            source: o.source,
            reference: o.reference,
            date: o.receivedDate,
            locationId: o.locationId || '',
            locationName: o.locationName || '',
          };
          // channel-SKU-mapped AND unlinked lines count: the grid's InOrders does
          if ((line.sku || '').toLowerCase() === wanted || (line.channelSku || '').toLowerCase() === wanted) {
            hits.push({ ...base, channelSku: line.channelSku, quantity: line.quantity });
            continue;
          }
          // composite/bundle children: the SKU reserves stock via the parent line
          for (const child of line.children || []) {
            if ((child.sku || '').toLowerCase() === wanted || (child.channelSku || '').toLowerCase() === wanted) {
              hits.push({ ...base, channelSku: child.channelSku, quantity: child.quantity, via: line.sku });
            }
          }
        }
      }
      hits.sort((a, b) => String(b.date).localeCompare(String(a.date))); // newest first
      return {
        ok: true,
        sku,
        orders: hits,
        primaryLocationId: cfg.linnworks.locationId || '',
      };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // filePath set = drag-and-drop onto the stage; unset = OS file picker
  ipcMain.handle('stock:addImage', async (_e, { sku, stockItemId, filePath }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    let fp = filePath ? String(filePath) : '';
    if (!fp) {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, {
        title: `Choose an image for ${sku}`,
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }],
        properties: ['openFile'],
      });
      if (canceled || !filePaths[0]) return { ok: false, canceled: true };
      fp = filePaths[0];
    }
    try {
      const buf = fs.readFileSync(fp);
      if (buf.length > 8 * 1024 * 1024) return { ok: false, error: 'Image is larger than 8 MB - use a smaller file.' };
      const kind = imageKind(buf);
      if (!kind) return { ok: false, error: 'That file is not an image.' };
      const mime = `image/${kind}`;
      sendImgProgress({ phase: 'uploading', source: path.basename(fp), received: buf.length, total: buf.length });
      const client = new LinnworksClient(cfg.linnworks);
      await client.addItemImage(stockItemId, buf, path.basename(fp), mime);
      return { ok: true, bytes: buf.length, dataUrl: `data:${mime};base64,${buf.toString('base64')}` };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('stock:addImageUrl', (_e, { sku, stockItemId, url }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!/^https?:\/\//i.test(String(url || ''))) return { ok: false, error: 'Paste a full image URL starting with http(s)://' };
    if (!stockItemId) return { ok: false, error: 'Missing stock item id.' };
    return addImageFromUrl(cfg, { sku, stockItemId, url: String(url) });
  });
  ipcMain.handle('stock:cancelImage', () => {
    if (imgAbort) imgAbort.abort();
    return { ok: true };
  });
  ipcMain.handle('stock:saveImage', async (_e, { sku, url }) => {
    if (!/^https?:\/\//i.test(String(url || ''))) return { ok: false, error: 'This SKU has no image yet.' };
    const ext = (String(url).match(/\.(png|jpe?g|gif|webp)(\?|$)/i) || [, 'jpg'])[1].toLowerCase();
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: `Save image of ${sku}`,
      defaultPath: path.join(app.getPath('downloads'), `${sku}.${ext}`),
      filters: [{ name: 'Image', extensions: [ext] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    try {
      const res = await fetch(url);
      if (!res.ok) return { ok: false, error: `Download failed (${res.status})` };
      fs.writeFileSync(filePath, Buffer.from(await res.arrayBuffer()));
      return { ok: true, path: filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('returns:lookup', async (_e, { ref }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const reference = String(ref || '').trim();
    if (!reference) return { ok: false, error: 'Enter the original PO# / order number.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const order = await client.findProcessedOrder(reference);
      if (!order) return { ok: false, error: 'No processed order found for that number.' };
      // resolve each item's condition targets via the shared mapping engine
      // (manual picks beat the -OPENBOX/-USED/-SCRAP suffix auto-derivation)
      const skus = await getInventorySkus(cfg);
      for (const it of order.items) {
        it.targets = db.resolveConditionTargets(it.sku, skus);
      }
      return { ok: true, order, skus };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  /* ---- returns-history import (owner 2026-09-09): the RETURNS-2 sheet
     becomes log entries — units counted from rows, all condition openbox,
     dated today, NO stock movements (that history is long settled) ---- */

  // pick + parse + collapse + dedup; no network, so it works offline too
  ipcMain.handle('returns:importPick', async () => {
    const pick = await dialog.showOpenDialog(win, {
      title: 'Import the returns history sheet',
      filters: [{ name: 'Returns sheet', extensions: ['xlsx', 'csv'] }],
      properties: ['openFile'],
    });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    try {
      const { records, entries } = returnsImport.parseReturnsFile(pick.filePaths[0]);
      // a PO already in the log was imported (or received) before — skip
      // it so re-running the import can never double the history
      const have = new Set(db.listReturns(100000).map(r => String(r.order_number || '').trim()).filter(Boolean));
      const fresh = entries.filter(e => !e.po || !have.has(e.po));
      return {
        ok: true,
        entries: fresh,
        stats: {
          rows: records.length,
          entries: fresh.length,
          units: fresh.reduce((a, e) => a + e.units, 0),
          skippedDup: entries.length - fresh.length,
          noPo: fresh.filter(e => !e.po).length,
        },
      };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // look every PO up in Linnworks: the order line pairs the sheet's
  // Walmart SKU with the real inventory SKU, and the order's tracking
  // fills rows the sheet left blank. NEVER the quantity — units stay
  // exactly what the sheet's rows counted.
  ipcMain.handle('returns:importResolve', async (_e, { entries }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = Array.isArray(entries) ? entries : [];
    const client = new LinnworksClient(cfg.linnworks);
    let invSet = new Set();
    try { invSet = new Set((await getInventorySkus(cfg)).map(s => String(s).toUpperCase())); }
    catch { /* the inventory pass is best-effort */ }
    const orders = new Map(); // po -> order | null, one lookup per PO
    const pos = [...new Set(list.filter(e => e.po).map(e => e.po))];
    for (let i = 0; i < pos.length; i++) {
      try { orders.set(pos[i], await client.findProcessedOrder(pos[i])); }
      catch { orders.set(pos[i], null); }
      win.webContents.send('returns:importProgress', { done: i + 1, total: pos.length });
    }
    const stats = { orders: pos.length, found: 0, skuFromOrder: 0, skuKnown: 0, skuUnknown: 0, trackingFilled: 0 };
    for (const po of pos) if (orders.get(po)) stats.found++;
    for (const e of list) {
      const o = e.po ? orders.get(e.po) : null;
      e.matched = !!o;
      e.source = o ? o.source : '';
      const want = String(e.sku || '').toUpperCase();
      let line = null;
      if (o) {
        if (o.customer && !e.customer) e.customer = o.customer;
        if (o.tracking && !e.tracking) { e.tracking = o.tracking; stats.trackingFilled++; }
        const items = o.items || [];
        line = items.find(it => String(it.sku || '').toUpperCase() === want
          || String(it.channelSku || '').toUpperCase() === want)
          // a one-line order IS the returned item, however the SKU was typed
          || (new Set(items.map(it => String(it.sku || '').toUpperCase())).size === 1 ? items[0] : null);
      }
      if (line) {
        e.sku = line.sku;
        if (!e.price) e.price = line.price || 0;
        stats.skuFromOrder++;
      } else if (invSet.has(want)) {
        stats.skuKnown++; // the sheet already used the Linnworks name
      } else {
        e.skuUnknown = true;
        stats.skuUnknown++;
      }
    }
    return { ok: true, entries: list, stats };
  });

  // write the log entries: condition openbox across the board (owner),
  // received today by the configured initials, and targetSku EMPTY so
  // nothing touches Linnworks stock — old returns were settled long ago
  ipcMain.handle('returns:importCommit', async (_e, { entries }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = Array.isArray(entries) ? entries : [];
    const by = String(cfg.returnsReceivedBy || '').trim();
    let made = 0;
    let units = 0;
    for (const e of list) {
      const sku = String(e.sku || '').trim();
      const qty = Math.max(1, parseInt(e.units, 10) || 1);
      if (!e.po && !sku && !String(e.customer || '').trim()) continue;
      db.createReturn({
        orderNumber: String(e.po || ''),
        source: String(e.source || ''),
        customer: String(e.customer || ''),
        tracking: String(e.tracking || ''),
        receivedBy: by,
        unmatched: !e.matched,
        note: sku ? '' : String(e.note || ''),
        items: sku ? [{
          sku: sku.toUpperCase(),
          condition: 'openbox',
          targetSku: '', // log-only: imported history moves no stock
          qty,
          price: Math.max(0, Number(e.price) || 0),
          settle: Math.max(0, Number(e.settle) || 0),
          note: String(e.note || ''),
        }] : [],
      });
      made++;
      units += sku ? qty : 0;
    }
    return { ok: true, made, units };
  });

  // log units with a condition but NO landing listing (imported history,
  // mostly): anything the resolver can NOW place gets relinked in the log
  // — no stock, those units never moved any — and what's left comes back
  // as the gaps for the missing-listings slider to create or pick
  ipcMain.handle('returns:listingGaps', async () => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    let skus = [];
    try { skus = await getInventorySkus(cfg); } catch { /* resolver still works from saved mappings */ }
    const gaps = new Map();
    let relinked = 0;
    for (const rec of db.listReturns(100000)) {
      let changed = false;
      const items = (rec.items || []).map(it => {
        // 'different' returns of unlisted junk are legitimately target-less
        if (!it.sku || it.targetSku || !it.condition || it.condition === 'new' || it.condition === 'different') return it;
        const target = (db.resolveConditionTargets(it.sku, skus) || {})[it.condition] || '';
        if (target) { changed = true; relinked++; return { ...it, targetSku: target }; }
        const key = `${String(it.sku).toUpperCase()}|${it.condition}`;
        const g = gaps.get(key) || { sku: String(it.sku).toUpperCase(), condition: it.condition, units: 0, entries: 0, customer: '' };
        g.units += Number(it.qty) || 1;
        g.entries += 1;
        if (!g.customer && rec.customer) g.customer = rec.customer;
        gaps.set(key, g);
        return it;
      });
      if (changed) {
        db.saveReturn(rec.id, {
          orderNumber: rec.order_number, createdAt: rec.created_at,
          customer: rec.customer, tracking: rec.tracking, note: rec.note,
          items, unmatched: rec.unmatched, receivedBy: rec.received_by,
        });
      }
    }
    return { ok: true, gaps: [...gaps.values()], relinked };
  });

  ipcMain.handle('presence:editing', (_e, { gid, on }) => {
    presence.setEditing(gid, !!on);
    return { ok: true };
  });

  ipcMain.handle('returns:create', async (_e, payload) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const items = ((payload && payload.items) || [])
      .map(i => ({
        sku: String(i.sku || '').trim(),
        condition: String(i.condition || '').trim(),
        received: String(i.received || '').trim().slice(0, 120), // Different return: what actually came back
        targetSku: String(i.targetSku || '').trim(),
        qty: Number(i.qty),
        price: Math.max(0, Math.round((Number(i.price) || 0) * 100) / 100),
        settle: Math.max(0, Math.round((Number(i.settle) || 0) * 100) / 100),
        note: String(i.note || '').trim().slice(0, 300),
      }))
      .filter(i => i.sku && Number.isInteger(i.qty) && i.qty > 0);
    // no single field is mandatory (owner 2026-09-09: log entries can start
    // from ANY column, PO# included but not required) — only a fully empty
    // entry is refused; lines carry stock moves only when SKU and target
    // are both known
    const hasDetail = String(payload.orderNumber || '').trim() || items.length
      || String(payload.customer || '').trim() || String(payload.tracking || '').trim()
      || String(payload.note || '').trim();
    if (!hasDetail) return { ok: false, error: 'Nothing to log.' };
    // Scrap is logged with the unit's serial at the front of its note
    // (owner 2026-12-04) — the Returns page asks for it before it gets
    // here; this holds for every other way in
    if (items.some(i => i.condition === 'scrap' && !scrapSerial(i.note))) {
      return { ok: false, error: `${SCRAP_SERIAL_MSG}.` };
    }
    // a typed Date Received (owner 2026-09-10: every entry cell takes
    // typing) backdates the entry; empty or today = the real timestamp
    const day = String(payload.receivedDay || '').trim();
    let createdAt = '';
    if (day) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: 'Date must look like 2026-09-10.' };
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      if (day !== today) createdAt = `${day}T12:00:00.000Z`;
    }
    const stockItems = items.filter(i => i.targetSku);
    // remember non-new mappings so the next return of this SKU is one click
    for (const i of stockItems) {
      if (i.condition !== 'new' && i.targetSku !== i.sku) {
        db.saveConditionMapping(i.sku, i.condition, i.targetSku);
      }
    }
    const receivedBy = String(payload.receivedBy || '').trim().slice(0, 60);
    let id;
    try {
      id = db.createReturn({
        orderNumber: String(payload.orderNumber || ''),
        source: String(payload.source || ''),
        customer: String(payload.customer || ''),
        note: String(payload.note || '').slice(0, 500),
        items,
        unmatched: !!payload.unmatched, // arrived without a Linnworks order
        tracking: String(payload.tracking || '').trim().slice(0, 100),
        receivedBy,
        createdAt, // backdated when a past Date Received was typed
      });
      // the worksheet's "Received by" remembers the last-used initials
      if (receivedBy) config.save({ returnsReceivedBy: receivedBy });
      writeReturnsCsv();
      retsync.emitRow(db.getReturn(id)); // the shared folder hears about it
    } catch (e) {
      return { ok: false, error: e.message };
    }
    // The two Linnworks round-trips (restock + order note) used to sit
    // between Enter and the row appearing — seconds of dead air per return
    // (owner 2026-09-17). The entry is logged and synced above, so they run
    // in the background now; a restock that still fails after retries is
    // stamped LOUDLY on the row itself (synced to every station) + toasted.
    (async () => {
      const client = new LinnworksClient(cfg.linnworks);
      if (stockItems.length) {
        let lastErr = '';
        for (const wait of [0, 2000, 8000]) {
          if (wait) await new Promise(r => setTimeout(r, wait));
          try {
            await client.changeStockLevels(
              stockItems.map(i => ({ sku: i.targetSku, delta: i.qty })),
              cfg.linnworks.locationId,
              'Capture Station return',
              { ref: String(payload.orderNumber || '').trim(), by: receivedBy,
                note: stockItems.map(i => `${i.condition}${i.targetSku !== i.sku ? ` · ordered ${i.sku}` : ''}`).join('; ').slice(0, 300) }
            );
            lastErr = '';
            break;
          } catch (e) { lastErr = e.message; }
        }
        if (lastErr) {
          const what = stockItems.map(i => `+${i.qty} ${i.targetSku}`).join(', ');
          try {
            const r = db.getReturn(id);
            if (r) {
              const warn = `⚠ STOCK NOT ADJUSTED (${what}) — add the units in Linnworks by hand`;
              db.saveReturn(id, {
                orderNumber: r.order_number, createdAt: r.created_at, customer: r.customer,
                tracking: r.tracking, note: r.note ? `${r.note} | ${warn}` : warn,
                items: r.items, unmatched: r.unmatched, receivedBy: r.received_by,
              });
              writeReturnsCsv();
              retsync.emitRow(db.getReturn(id));
            }
          } catch { /* the toast below still fires */ }
          if (win && !win.isDestroyed()) {
            win.webContents.send('app:notice', { message: `Return saved, but Linnworks stock was NOT adjusted (${what}): ${lastErr}` });
          }
        }
      }
      // best effort: stamp the original order (processed orders may refuse)
      if (payload.orderId) {
        try {
          const summary = items.map(i => `${i.sku} -> ${i.condition}${i.targetSku ? ` (${i.targetSku})` : ''} x${i.qty}`).join('; ') || 'no items recorded';
          await client.addOrderNote(payload.orderId, `Return received: ${summary}${payload.note ? ` | ${payload.note}` : ''}`);
        } catch { /* order note is a bonus, not a requirement */ }
      }
    })().catch(() => {});
    return { ok: true, id, noted: false };
  });
  ipcMain.handle('returns:list', () => {
    // sync off: the legacy bare array (e2e and old callers know this shape)
    if (!retsync.enabled()) return db.listReturns();
    const missed = retsyncMissed;
    retsyncMissed = 0; // the catch-up toast shows once
    return { rows: retsync.list(), sync: { ...retsync.status(), missed } };
  });

  // Claim photos: QR + status for the Upload Photos corner button. The QR is
  // rendered here (qrcode lib) and handed over as a data URL; po locks the
  // phone page to one order so the row-level 📷 needs zero typing.
  ipcMain.handle('claims:info', async (_e, { po } = {}) => {
    if (!claimsRun) return { ok: false, error: 'The upload server is not running — restart the app.' };
    const url = claimsRun.url + (po ? `&po=${encodeURIComponent(String(po))}` : '');
    try {
      const qr = await require('qrcode').toDataURL(url, { margin: 1, width: 300, color: { dark: '#2f3437', light: '#ffffff' } });
      return { ok: true, url, qr, dir: claimsRun.dir, todayCount: claimsRun.todayCount() };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });
  ipcMain.handle('claims:openFolder', () => {
    if (!claimsRun) return { ok: false };
    shell.openPath(claimsRun.dir);
    return { ok: true };
  });

  /* ---------- Walmart tab: list, uploads (owner 2026-10-22 / 23) ----------
     Approved clickable mockup: variants/walmart-tab-clickable.html.
     List: the search bar opens walmart.com itself in a view inside the tab
     (its own session, never the Seller Center pane's); a "List this" button
     on every product sends its item number here. The picked item's page is
     read once for its UPC (proven through the API: only a UPC that leads
     back to that item number is used), sellers, Buy Box holder and rating.
     The owner types ANY SKU for the listing: nothing is read from or written
     to Linnworks while listing (owner 2026-10-23). Uploads: one MP_ITEM_MATCH
     feed per batch, kept in userData/walmart-feeds.json (newest first, last
     50); a 15-minute check settles open uploads, sets each accepted SKU's
     starting stock once, reads whether it is live, and says when an upload
     finishes. Once Linnworks has downloaded a live listing it can be mapped
     to a Linnworks item from the Uploads tab (same link call as Channel
     mapping). */
  const wmT = walmart; // the shared Walmart client module
  const wmClient = () => new wmT.WalmartClient(config.load().walmart || {});
  const wmKeys = () => { const w = config.load().walmart || {}; return !!(w.clientId && w.clientSecret); };
  const wmFeedsPath = () => path.join(app.getPath('userData'), 'walmart-feeds.json');
  const wmReadFeeds = () => { try { return JSON.parse(fs.readFileSync(wmFeedsPath(), 'utf8')) || []; } catch { return []; } };
  const wmWriteFeeds = (list) => fs.writeFileSync(wmFeedsPath(), JSON.stringify(list.slice(0, 50), null, 2), 'utf8');
  const wmSettled = (f) => f.offers.every(o => wmT.isFinal(((f.items || {})[o.sku] || {}).status)) || f.status === 'ERROR';
  const wmSend = (channel, payload) => { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); };

  ipcMain.handle('walmart:status', () => {
    const l = config.load().walmartListing || {};
    return { configured: wmKeys(), shipWeightLb: Number(l.shipWeightLb) || 1, feePct: Number(l.feePct) || 8 };
  });

  /* ----- WFS inbound shipments (owner 2026-10-27): the Overview's Sent to
     WFS tab. One card per shipping plan, as Seller Center's Shipping Plans
     page draws them, each with its shipments and their channel SKUs. The
     read is cached 10 minutes; Refresh forces it. ----- */
  let wfsPlans = { at: 0, plans: null, error: '', promise: null };
  async function readWfsPlans() {
    const client = wmClient();
    // the entire history (owner 2026-10-28): page until Walmart runs dry,
    // capped at 1000 shipments so a huge account stays a handful of calls
    let ships = [];
    for (let offset = 0; offset < 1000; offset += 50) {
      const page = await client.inboundShipments({ limit: 50, offset });
      ships = ships.concat(page);
      if (page.length < 50) break;
    }
    ships.sort((a, b) => String(b.created).localeCompare(String(a.created)));
    // the SKUs ride along for the 15 newest; older shipments load theirs
    // on demand (wfs:items) — 137 eager item reads would trip the rate limit
    for (const s of ships.slice(0, 15)) {
      try { s.items = s.id ? await client.inboundShipmentItems(s.id) : []; } catch { s.items = null; }
    }
    const byPlan = new Map();
    for (const s of ships) {
      const key = s.orderId || s.id;
      if (!byPlan.has(key)) byPlan.set(key, { plan: key, created: s.created, shipments: [] });
      byPlan.get(key).shipments.push(s);
    }
    return [...byPlan.values()];
  }
  // SKUs for one older shipment, fetched when its plan card asks and kept
  // on the cached plan so the next render has them
  ipcMain.handle('wfs:items', async (_e, { shipmentId } = {}) => {
    if (!wmKeys() || !shipmentId) return { ok: false, error: 'No shipment named.' };
    try {
      const items = await wmClient().inboundShipmentItems(String(shipmentId));
      for (const p of wfsPlans.plans || []) {
        const s = p.shipments.find(x => x.id === String(shipmentId));
        if (s) s.items = items;
      }
      return { ok: true, shipmentId: String(shipmentId), items };
    } catch (e) {
      return { ok: false, error: (e && e.message) || 'Walmart did not answer.' };
    }
  });
  ipcMain.handle('wfs:plans', async (_e, { force } = {}) => {
    if (IS_DEMO) {
      // the review boot shows the layout without touching Walmart
      const day = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
      return { ok: true, at: Date.now(), plans: [
        { plan: 'HOT-1793127280517', created: day(0), shipments: [{ id: '3841479WFB', orderId: 'HOT-1793127280517', status: 'Awaiting transit', created: day(0), eta: day(-2), shipTo: 'PHL5s · Greencastle, US', carrier: 'WFS-FedEx', tracking: '271932441398', unitsExpected: 16, unitsReceived: 0, items: [{ sku: 'X230-256GB-GRAY-WM', desc: 'Demo tablet 256GB Gray', expected: 10, received: 0 }, { sku: 'SM-X133-64GB-GREY', desc: 'Demo tablet 64GB Grey', expected: 6, received: 0 }] }] },
        { plan: 'HOT-1793126974814', created: day(3), shipments: [{ id: '3841288WFB', orderId: 'HOT-1793126974814', status: 'Receiving in progress', created: day(3), eta: day(1), shipTo: 'PHL5s · Greencastle, US', carrier: 'WFS-FedEx', tracking: '', unitsExpected: 24, unitsReceived: 15, items: [{ sku: 'X400-128GB-GRAY-WM', desc: 'Demo tablet 128GB Gray', expected: 24, received: 15 }] }] },
      ] };
    }
    if (!wmKeys()) return { ok: false, needsKeys: true };
    const fresh = wfsPlans.plans && Date.now() - wfsPlans.at < 10 * 60000;
    if (fresh && !force) return { ok: true, at: wfsPlans.at, plans: wfsPlans.plans };
    if (!wfsPlans.promise) {
      wfsPlans.promise = readWfsPlans()
        .then((plans) => { wfsPlans = { at: Date.now(), plans, error: '', promise: null }; })
        .catch((e) => { wfsPlans = { ...wfsPlans, error: (e && e.message) || 'Walmart did not answer.', promise: null }; });
    }
    await wfsPlans.promise;
    if (!wfsPlans.plans) return { ok: false, error: wfsPlans.error || 'Walmart did not answer.' };
    // stale-but-served: a failed refresh keeps the last read on screen
    return { ok: true, at: wfsPlans.at, plans: wfsPlans.plans, error: wfsPlans.error };
  });

  /* ----- Send to WFS from a Stock row (owner 2026-11-07; approved
     mock-up variants/wfs-send-from-stock.html). The Walmart spark in a
     row's hover tray opens one wide popup: the item's stock and its WFS
     shipments on the left, Send to WFS on the right - pick the Walmart
     listing (always, even with one), convert it to WFS when it isn't
     (OMNI_WFS feed), then create the inbound shipment at Walmart; the
     units come off the warehouse the way WFS Shipments always did. ----- */
  const wfsxJson = (name) => ({
    read: () => { try { return JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), name), 'utf8')); } catch { return null; } },
    write: (v) => { try { fs.writeFileSync(path.join(app.getPath('userData'), name), JSON.stringify(v, null, 2), 'utf8'); } catch { /* best effort */ } },
  });
  const wfsxConv = wfsxJson('wfs-conversions.json'); // [{ feedId, channelSku, sku, at, status, errors, checkedAt }]
  const wfsxPrefs = wfsxJson('wfs-convert-prefs.json'); // { family: last convert form }
  const wfsxItemCache = wfsxJson('wfs-shipment-items.json'); // { shipmentId: items } for settled shipments
  // the last shipment's packing per model ({ family: { perBox, l, w, h, lb,
  // prep } }) and its distribution choice (its: true = ITS)
  const wfsxPack = wfsxJson('wfs-pack-prefs.json');
  const wfsxPackFor = (sku) => { const all = wfsxPack.read() || {}; return { pack: all[wfsxFamily(sku)] || null, its: !!all.__its }; };
  // the next listing of the same tablet (X133 of X133-64GB-GRAY) starts
  // from the last convert form
  const wfsxFamily = (sku) => String(sku || '').toUpperCase().split(/[-_ ]/)[0];
  // the return address on the inbound order: the Ship tab's return-to, else
  // its ship-from (the warehouse)
  const wfsxReturnTo = (cfg) => {
    const u = cfg.ups || {};
    const ok = (a) => a && a.line1 && a.city && a.state && a.zip;
    return ok(u.returnTo) ? u.returnTo : ok(u.shipFrom) ? u.shipFrom : (u.shipFrom || {});
  };
  const wfsxSettled = (status) => /closed|cancel/i.test(String(status || ''));

  // the shipping plans, read the way Sent to WFS reads them (10 min cache)
  async function wfsxPlans() {
    if (wfsPlans.plans && Date.now() - wfsPlans.at < 10 * 60000) return;
    if (!wfsPlans.promise) {
      wfsPlans.promise = readWfsPlans()
        .then((plans) => { wfsPlans = { at: Date.now(), plans, error: '', promise: null }; })
        .catch((e) => { wfsPlans = { ...wfsPlans, error: (e && e.message) || 'Walmart did not answer.', promise: null }; });
    }
    await wfsPlans.promise;
    if (!wfsPlans.plans) throw new Error(wfsPlans.error || 'Walmart did not answer.');
  }
  // which listings each shipment carried: Sent to WFS only reads the 15
  // newest eagerly, so the rest are read here one at a time in the
  // background; settled shipments never change, so theirs are kept on disk
  let wfsxFill = null;
  function wfsxApplyItemCache() {
    const cache = wfsxItemCache.read() || {};
    for (const p of wfsPlans.plans || []) for (const s of p.shipments) if (s.id && !Array.isArray(s.items) && Array.isArray(cache[s.id])) s.items = cache[s.id];
  }
  function wfsxKeepItems() {
    const cache = wfsxItemCache.read() || {};
    let n = 0;
    for (const p of wfsPlans.plans || []) for (const s of p.shipments) if (s.id && Array.isArray(s.items) && wfsxSettled(s.status) && !cache[s.id]) { cache[s.id] = s.items; n++; }
    if (n) wfsxItemCache.write(cache);
  }
  function wfsxFillItems() {
    if (wfsxFill || !wfsPlans.plans) return;
    const todo = [];
    for (const p of wfsPlans.plans) for (const s of p.shipments) if (s.id && !Array.isArray(s.items) && !s.itemsFailed) todo.push(s);
    if (!todo.length) return;
    wfsxFill = (async () => {
      const client = wmClient();
      for (const s of todo.slice(0, 150)) {
        try { s.items = await client.inboundShipmentItems(s.id); } catch (e) {
          if (e && e.rateLimited) break; // picked up again on the next open
          s.itemsFailed = true;
        }
      }
      wfsxKeepItems();
    })().finally(() => { wfsxFill = null; });
  }

  // the review boot (CAPTURE_DEMO) shows the popup without Walmart
  const wfsxDemo = (sku) => {
    const day = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
    const base = String(sku || 'DEMO').toUpperCase();
    return {
      ok: true, demo: true, sold: 84, unknown: 0, returnSet: true, its: true, pack: { perBox: 20, l: 22, w: 17, h: 13, lb: 44, prep: '' },
      listings: [
        { sku: `${base}-WFS`, onWfs: true, atWfs: 260, sold30: 84, conversion: null },
        { sku: base.toLowerCase().replace(/[^a-z0-9]/g, ''), onWfs: false, atWfs: 0, sold30: null, conversion: null },
      ],
      shipments: [
        { id: '4417190WFB', orderId: 'HOT-1', created: day(3), status: 'In transit', eta: day(-5), shipTo: 'LAX2 · Perris, CA', carrier: 'UPS', lines: [{ sku: `${base}-WFS`, expected: 50, received: 0 }] },
        { id: '4398102WFB', orderId: 'HOT-2', created: day(35), status: 'Closed', eta: day(30), shipTo: 'PHL5 · Bethlehem, PA', carrier: 'FedEx', lines: [{ sku: `${base}-WFS`, expected: 60, received: 60 }] },
        { id: '4389915WFB', orderId: 'HOT-3', created: day(38), status: 'Closed', eta: day(33), shipTo: 'LAX2 · Perris, CA', carrier: 'FedEx', lines: [{ sku: `${base}-WFS`, expected: 25, received: 24 }] },
      ],
    };
  };

  ipcMain.handle('wfsx:info', async (_e, { sku, stockItemId } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (IS_DEMO) return wfsxDemo(sku);
    if (!wmKeys()) return { ok: false, needsKeys: true, error: 'Add the Walmart API keys first (Settings › Shipping).' };
    if (!stockItemId) return { ok: false, error: 'This row has no Linnworks item to look up.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const [links, byItem] = await Promise.all([client.getChannelSkus(stockItemId), walmartWfsByItem(cfg).catch(() => null)]);
      const seen = new Set();
      const walmartLinks = links.filter(c => /walmart/i.test(c.source) && c.sku && !seen.has(c.sku.toUpperCase()) && seen.add(c.sku.toUpperCase()));
      // a listing in Walmart's WFS inventory is on WFS (count 0 or more)
      const w = byItem && byItem.get(String(stockItemId).toLowerCase());
      const wfsQty = new Map(((w && w.listings) || []).map(l => [String(l.sku).toUpperCase(), l.qty]));
      const sold = ((overviewCache.money && overviewCache.money.wfsSold) || {})[String(sku || '').toUpperCase()] || null;
      const soldCh = new Map(Object.entries((sold && sold.ch) || {}).map(([k, v]) => [k.toUpperCase(), v]));
      const conv = wfsxConv.read() || [];
      // the item's shipments first: a listing that ever went to WFS is on WFS
      let plansError = '';
      try { await wfsxPlans(); wfsxApplyItemCache(); } catch (e) { plansError = e.message; }
      const keys = new Set(walmartLinks.map(l => l.sku.toUpperCase()));
      const shipments = [];
      let unknown = 0;
      for (const p of wfsPlans.plans || []) {
        for (const s of p.shipments) {
          if (!Array.isArray(s.items)) { if (!s.itemsFailed) unknown++; continue; }
          const mine = s.items.filter(i => keys.has(String(i.sku).toUpperCase()));
          if (!mine.length) continue;
          shipments.push({ id: s.id, orderId: s.orderId, created: s.created, status: s.status, eta: s.eta, shipTo: s.shipTo, carrier: s.carrier, lines: mine.map(i => ({ sku: i.sku, expected: i.expected, received: i.received })) });
        }
      }
      shipments.sort((a, b) => String(b.created).localeCompare(String(a.created)));
      if (unknown) wfsxFillItems();
      const shipped = new Set(shipments.flatMap(s => s.lines.map(l => String(l.sku).toUpperCase())));
      // On WFS (owner 2026-11-07: SM-X133-64GB-GREY, 429 sold at WFS, read
      // "Not on WFS"): in Walmart's WFS stock, sold from WFS, sent to WFS
      // before, or converted here; failing all of those, Walmart is asked
      // about that one SKU before the popup offers to convert it
      const listings = walmartLinks.map(l => {
        const K = l.sku.toUpperCase();
        const c = conv.find(x => String(x.channelSku).toUpperCase() === K);
        const soldHere = soldCh.has(K) ? soldCh.get(K) : 0;
        return {
          sku: l.sku, atWfs: wfsQty.get(K) || 0,
          onWfs: wfsQty.has(K) || soldHere > 0 || shipped.has(K) || !!(c && c.status === 'APPROVED'),
          sold30: soldCh.has(K) ? soldCh.get(K) : (overviewCache.money && overviewCache.money.wfsSold ? 0 : null),
          conversion: c && c.status !== 'APPROVED' ? { feedId: c.feedId, status: c.status, at: c.at, checkedAt: c.checkedAt || 0, errors: c.errors || [] } : null,
        };
      });
      const wm = wmClient();
      await Promise.all(listings.filter(l => !l.onWfs || !wfsQty.has(l.sku.toUpperCase())).slice(0, 6).map(async (l) => {
        try {
          const n = await wm.wfsInventoryFor(l.sku);
          if (n !== null) { l.onWfs = true; l.atWfs = n; }
        } catch { /* the other signals stand */ }
      }));
      return { ok: true, listings, shipments, unknown, sold: sold ? sold.q : null, plansError, returnSet: !!wfsxReturnTo(cfg).line1, ...wfsxPackFor(sku) };
    } catch (e) {
      return { ok: false, error: (e && e.message) || 'Could not read this item.' };
    }
  });

  // what the convert form starts from: the listing as Walmart has it, then
  // the last form for the same tablet family
  ipcMain.handle('wfsx:facts', async (_e, { channelSku, sku } = {}) => {
    const prefs = (wfsxPrefs.read() || {})[wfsxFamily(sku)] || null;
    let facts = {};
    if (!IS_DEMO && wmKeys() && channelSku) {
      try { facts = await wmClient().itemFacts(channelSku); } catch (e) { facts = { error: e.message }; }
    }
    if (IS_DEMO) facts = { productName: 'Demo tablet 64GB Gray', brand: 'SAMSUNG', gtin: '195949183522', price: 129, productType: 'Tablet Computers', condition: 'New', imageUrl: 'https://example.com/demo.jpg' };
    return { ok: true, facts, prefs, productTypes: walmart.WFS_PRODUCT_TYPES, conditions: walmart.WFS_CONDITIONS,
      origins: ['CN - China', 'VN - Viet Nam', 'KR - South Korea', 'IN - India', 'TW - Taiwan', 'MY - Malaysia', 'TH - Thailand', 'ID - Indonesia', 'MX - Mexico', 'BR - Brazil', 'JP - Japan', 'HK - Hong Kong', 'US - United States'] };
  });

  ipcMain.handle('wfsx:convert', async (_e, form = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!IS_DEMO && !wmKeys()) return { ok: false, error: 'Add the Walmart API keys first (Settings › Shipping).' };
    const f = { ...form, sku: String(form.channelSku || '').trim() };
    const problems = walmart.convertProblems(f);
    if (problems.length) return { ok: false, error: `Still needed: ${problems.join(' ')}` };
    let feedId;
    try { feedId = IS_DEMO ? `DEMO-${Date.now()}` : await wmClient().submitConvertFeed(f); } catch (e) { return { ok: false, error: e.message }; }
    const list = (wfsxConv.read() || []).filter(x => String(x.channelSku).toUpperCase() !== f.sku.toUpperCase());
    list.unshift({ feedId, channelSku: f.sku, sku: String(form.itemSku || ''), at: Date.now(), status: IS_DEMO ? 'APPROVED' : 'SENT', errors: [], checkedAt: 0 });
    wfsxConv.write(list.slice(0, 200));
    // remembered for the next listing of the same tablet (never the SKU,
    // ids or price)
    const prefs = wfsxPrefs.read() || {};
    const keep = ['brand', 'productType', 'condition', 'length', 'width', 'height', 'weight', 'origin', 'battery', 'wh', 'batteryGrams', 'cells', 'batteryModel', 'sdsUrl'];
    prefs[wfsxFamily(form.itemSku)] = Object.fromEntries(keep.map(k => [k, form[k]]));
    wfsxPrefs.write(prefs);
    return { ok: true, feedId, status: IS_DEMO ? 'APPROVED' : 'SENT' };
  });

  // one conversion asked again: SUCCESS = on WFS, *_ERROR = Walmart said
  // no (its reasons kept), anything else = still reviewing
  async function wfsxCheckConversion(feedId) {
    const list = wfsxConv.read() || [];
    const c = list.find(x => x.feedId === feedId);
    if (!c) return null;
    if (c.status === 'APPROVED' || c.status === 'REJECTED') return c;
    const st = await wmClient().feedStatus(feedId);
    const item = st.items[c.channelSku] || Object.entries(st.items).find(([k]) => k.toUpperCase() === String(c.channelSku).toUpperCase())?.[1];
    if (item && item.status === 'SUCCESS') c.status = 'APPROVED';
    else if (item && /ERROR$/.test(item.status)) { c.status = 'REJECTED'; c.errors = item.errors; }
    else if (st.status === 'ERROR') { c.status = 'REJECTED'; c.errors = st.feedErrors.length ? st.feedErrors : ['Walmart could not process the request.']; }
    else c.status = 'REVIEWING';
    c.checkedAt = Date.now();
    wfsxConv.write(list);
    return c;
  }
  ipcMain.handle('wfsx:convertCheck', async (_e, { feedId } = {}) => {
    if (IS_DEMO) return { ok: true, status: 'APPROVED', errors: [], checkedAt: Date.now() };
    try {
      const c = await wfsxCheckConversion(String(feedId || ''));
      if (!c) return { ok: false, error: 'That conversion is not on this computer.' };
      return { ok: true, status: c.status, errors: c.errors || [], checkedAt: c.checkedAt || 0 };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // the Stock rows' "Converting" tags: open conversions, and refusals from
  // the last two weeks
  ipcMain.handle('wfsx:conversions', () => {
    const cut = Date.now() - 14 * 86400000;
    return { ok: true, list: (wfsxConv.read() || []).filter(c => c.status !== 'APPROVED' && c.at > cut) };
  });
  // open conversions are asked about every 15 minutes in the background
  setInterval(() => {
    if (IS_DEMO || !wmKeys()) return;
    for (const c of (wfsxConv.read() || []).filter(x => x.status === 'SENT' || x.status === 'REVIEWING')) {
      wfsxCheckConversion(c.feedId).catch(() => { /* asked again next round */ });
    }
  }, 15 * 60000).unref();

  // create the inbound shipment at Walmart, then take the units off the
  // warehouse (the WFS Shipments path); Walmart splits the order into one
  // or more shipments, each to a warehouse it picks
  // the popup's Packing -> the inbound order (the preview and the create
  // send the same one)
  const wfsxGtin = new Map(); // channel SKU -> the GTIN Walmart has on it
  async function wfsxOrder(cfg, p) {
    const box = p.box || {};
    const line = { sku: String(p.channelSku || '').trim(), gtin: String(p.gtin || ''), desc: String(p.desc || ''), qty: Number(p.qty), perBox: Number(p.perBox),
      prep: walmart.WFS_PREP.includes(p.prep) ? p.prep : '', box: { l: Number(box.l), w: Number(box.w), h: Number(box.h), lb: Number(box.lb) } };
    // the GTIN Walmart has on the listing beats the Linnworks barcode
    if (!IS_DEMO && line.sku) {
      try {
        if (!wfsxGtin.has(line.sku)) { const facts = await wmClient().itemFacts(line.sku); wfsxGtin.set(line.sku, { gtin: facts.gtin, name: facts.productName }); }
        const f = wfsxGtin.get(line.sku);
        if (f.gtin) line.gtin = f.gtin;
        if (!line.desc) line.desc = f.name;
      } catch { /* the barcode it is */ }
    }
    return { line, order: { orderId: `DWS-${Date.now()}`, returnTo: wfsxReturnTo(cfg), arriveBy: String(p.arriveBy || ''), its: !!p.its, lines: [line] } };
  }
  // Distribution: Walmart's own estimate of both routes before anything is
  // made (Fetch Inbound Preview) - the ITS fee and where self-distribution
  // would send the units
  ipcMain.handle('wfsx:preview', async (_e, p = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (IS_DEMO) {
      const q = Number(p.qty) || 0;
      return { ok: true, its: { fee: Math.round(q * 25) / 100, to: 'LAX2T · Chino, CA', units: q }, self: [{ to: 'PHL5s · Greencastle, PA', units: q }] };
    }
    if (!wmKeys()) return { ok: false, error: 'Add the Walmart API keys first (Settings › Shipping).' };
    const { order } = await wfsxOrder(cfg, p);
    const problems = walmart.inboundProblems(order);
    if (problems.length) return { ok: false, error: problems.join(' ') };
    try {
      return { ok: true, ...(await wmClient().inboundPreview(order)) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('wfsx:create', async (_e, p = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!IS_DEMO && !wmKeys()) return { ok: false, error: 'Add the Walmart API keys first (Settings › Shipping).' };
    const { line, order } = await wfsxOrder(cfg, p);
    const problems = walmart.inboundProblems(order);
    if (problems.length) return { ok: false, error: problems.join(' ') };
    // the next shipment of this model starts from these boxes
    const packs = wfsxPack.read() || {};
    packs[wfsxFamily(p.sku || line.sku)] = { perBox: line.perBox, ...line.box, prep: line.prep };
    packs.__its = order.its;
    wfsxPack.write(packs);
    let shipments;
    try {
      shipments = IS_DEMO
        ? [{ id: '4420001WFB', shipTo: 'NJ3T · Pedricktown, NJ', address: '7 Sorbello Rd, Pedricktown NJ 08067', to: { name: 'NJ3T', line1: '7 Sorbello Rd', city: 'Pedricktown', state: 'NJ', zip: '08067' }, eta: order.arriveBy, items: [{ sku: line.sku, qty: line.qty }] }]
        : await wmClient().createInboundShipment(order);
    } catch (e) {
      let more = [];
      try { more = await wmClient().inboundErrors(order.orderId); } catch { /* the first message stands */ }
      return { ok: false, error: [e.message, ...more].filter(Boolean).join(' · ') };
    }
    let warn = '';
    try {
      await wfsLogShipment(cfg, `Walmart ${order.orderId} · ${shipments.map(s => s.id).join(', ')}`.slice(0, 500),
        [{ sku: String(p.sku || '').trim(), channelSku: line.sku, gtin: line.gtin, qty: line.qty }]);
    } catch (e) {
      warn = `Created at Walmart, but Linnworks did not take the ${line.qty} units off the warehouse: ${e.message}`;
    }
    wfsPlans.at = 0; // the next read brings the new shipments in
    const from = cfg.ups && cfg.ups.shipFrom ? cfg.ups.shipFrom : {};
    return {
      ok: true, orderId: order.orderId, shipments, boxes: Math.round(line.qty / line.perBox), warn, its: order.its,
      from: [from.line1, [from.city, from.state].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
      contact: { name: from.name || from.company || '', phone: from.phone || '', email: from.email || '' },
    };
  });

  /* Shipping and Review (Seller Center's Shipping, Contact and Review
     steps): Walmart's preferred carrier quotes a shipment's boxes or
     pallets, the seller accepts it (Walmart bills the seller), and the
     carrier's labels come back as a PDF; or the seller's own carrier's
     tracking goes to Walmart. */
  // open a label PDF in the PC's viewer without waiting on the viewer: the
  // popup goes on once the file is handed over (test runs only write it)
  const wfsxOpenPdf = (file) => (IS_TEST_RUN ? Promise.resolve('')
    : Promise.race([shell.openPath(file), new Promise(res => setTimeout(() => res(''), 4000))]));
  const wfsxFrom = (cfg) => (cfg.ups && cfg.ups.shipFrom) || {};
  const wfsxQuoted = new Map(); // shipmentId -> { p, quote }: what Accept books
  ipcMain.handle('wfsx:quote', async (_e, p = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const req = { ...p, shipFrom: wfsxFrom(cfg), shipTo: p.to || {} };
    const problems = walmart.quoteProblems(req);
    if (problems.length) return { ok: false, error: problems.join(' ') };
    try {
      const quote = IS_DEMO
        ? { quoteId: 'DEMO', carrier: p.mode === 'PARCEL' ? 'FedEx' : 'Walmart LTL', total: p.mode === 'PARCEL' ? 38.4 : 212.5, eta: '', expires: '' }
        : await wmClient().carrierQuote(req);
      wfsxQuoted.set(String(p.shipmentId), { p: req, quote, at: Date.now() });
      return { ok: true, quote };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Accept: books the quote this window was shown (Walmart bills the seller)
  ipcMain.handle('wfsx:book', async (_e, { shipmentId } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const q = wfsxQuoted.get(String(shipmentId || ''));
    if (!q) return { ok: false, error: 'Get a quote first.' };
    if (IS_DEMO) return { ok: true, carrier: q.quote.carrier };
    try {
      const r = await wmClient().carrierBook(q.p, q.quote);
      return { ok: true, carrier: r.carrier || q.quote.carrier || '' };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // undo a booking (Walmart allows 24 hours for a parcel, 1 for pallets)
  ipcMain.handle('wfsx:cancelBooking', async (_e, { shipmentId, mode } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (IS_DEMO) return { ok: true };
    try {
      await wmClient().cancelCarrierBooking(String(shipmentId || ''), String(mode || ''));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('wfsx:carrierLabels', async (_e, { shipmentId, mode } = {}) => {
    if (IS_DEMO) return { ok: false, error: 'Labels are not drawn in the demo.' };
    try {
      const pdf = await wmClient().carrierLabels(String(shipmentId || ''), String(mode || 'PARCEL'));
      const file = path.join(os.tmpdir(), `WFS-${mode === 'LTL' || mode === 'FTL' ? 'BOL' : 'carrier'}-${String(shipmentId).replace(/[^\w-]/g, '')}.pdf`);
      fs.writeFileSync(file, pdf);
      const err = await wfsxOpenPdf(file);
      return err ? { ok: false, error: err } : { ok: true, file };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('wfsx:tracking', async (_e, { shipmentId, carrier, numbers } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = (Array.isArray(numbers) ? numbers : []).map(n => String(n).trim()).filter(Boolean).slice(0, 200);
    if (!list.length) return { ok: false, error: 'Enter the tracking numbers.' };
    if (IS_DEMO) return { ok: true };
    try {
      await wmClient().shipmentTracking(String(shipmentId || ''), String(carrier || ''), list);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // cancel a just-made inbound order and put the units back on the shelf
  ipcMain.handle('wfsx:cancel', async (_e, { orderId, sku, qty } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      if (!IS_DEMO) await wmClient().cancelInboundOrder(String(orderId || ''));
      const n = Number(qty);
      if (!IS_DEMO && sku && Number.isInteger(n) && n > 0) {
        await new LinnworksClient(cfg.linnworks).changeStockLevels([{ sku: String(sku), delta: n }], cfg.linnworks.locationId,
          'Capture Station WFS shipment cancelled', { note: `Walmart ${orderId} cancelled` });
      }
      wfsPlans.at = 0;
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // the receiving labels for a shipment's boxes, opened as a PDF
  ipcMain.handle('wfsx:labels', async (_e, { shipmentId, boxes } = {}) => {
    if (IS_DEMO) return { ok: false, error: 'Labels are not drawn in the demo.' };
    try {
      const pdf = await wmClient().shipmentLabels(String(shipmentId || ''), boxes);
      const file = path.join(os.tmpdir(), `WFS-labels-${String(shipmentId).replace(/[^\w-]/g, '')}.pdf`);
      fs.writeFileSync(file, pdf);
      const err = await wfsxOpenPdf(file);
      return err ? { ok: false, error: err } : { ok: true, file };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  /* ----- walmart.com inside the tab ----- */
  const WM_SITE_PARTITION = 'persist:walmart-site';
  const WM_SITE = process.env.CAPTURE_WALMART_SITE || 'https://www.walmart.com'; // a stand-in in test runs only
  const wmSiteOk = (u) => {
    try {
      const url = new URL(u);
      if (process.env.CAPTURE_WALMART_SITE && url.origin === new URL(WM_SITE).origin) return true;
      return url.protocol === 'https:' && (url.hostname === 'walmart.com' || url.hostname.endsWith('.walmart.com'));
    } catch { return false; }
  };
  const wmSiteSession = () => {
    const ses = session.fromPartition(WM_SITE_PARTITION);
    // present as the Chrome build this is: walmart.com distrusts Electron
    ses.setUserAgent(ses.getUserAgent()
      .replace(/\sElectron\/\S+/i, '')
      .replace(/\s(?:capture[- ]?station|Capture ?Station|dws[- ]?stock)\/\S+/i, ''));
    return ses;
  };
  // the "List this" buttons: CSS from here (the page's own CSP can't refuse it)
  const WM_SITE_CSS = `
    .dws-list { position: absolute; top: 8px; left: 50%; transform: translateX(-50%); z-index: 50; opacity: 0;
      font: 600 13px/1 system-ui, sans-serif; color: #fff; background: #1E3A66; border: none; border-radius: 999px;
      padding: 9px 16px; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,.25); transition: opacity .12s; white-space: nowrap; }
    [data-dws-card]:hover .dws-list, .dws-list:focus { opacity: 1; }
    .dws-list:hover { background: #152B4E; }
    #dws-list-page { position: fixed; top: auto; left: auto; right: 24px; bottom: 24px; transform: none; opacity: 1; font-size: 15px; padding: 13px 22px; }`;
  let wmSiteView = null;
  let wmSiteAttached = false;
  let wmSitePlain = false; // CB Creation shows the page alone, without "List this"
  function wmSiteState() {
    if (!wmSiteView) return;
    const wc = wmSiteView.webContents;
    let page = '';
    try {
      const u = new URL(wc.getURL());
      const id = /\/ip\/(?:[^/]+\/)?(\d{5,})/.exec(u.pathname);
      page = id ? `item ${id[1]}` : u.searchParams.get('q') ? `search: ${u.searchParams.get('q')}` : u.hostname.replace(/^www\./, '');
    } catch { /* about:blank */ }
    wmSend('wmsite:state', {
      page, loading: wc.isLoading(),
      canGoBack: wc.navigationHistory.canGoBack(), canGoForward: wc.navigationHistory.canGoForward(),
      zoom: wmSiteZoomNow(),
    });
  }
  let wmZoom = 0; // walmart.com's own zoom, 1 = 100%
  const wmSiteZoomNow = () => wmZoom || (wmZoom = Number((config.load().walmartListing || {}).siteZoom) || 1);
  function ensureWmSite() {
    if (wmSiteView) return wmSiteView;
    wmSiteSession();
    wmSiteView = new WebContentsView({
      webPreferences: {
        partition: WM_SITE_PARTITION,
        preload: path.join(__dirname, 'wmsite-preload.js'),
        contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false,
      },
    });
    const wc = wmSiteView.webContents;
    wc.on('dom-ready', () => {
      wc.insertCSS(WM_SITE_CSS + (wmSitePlain ? '\n.dws-list { display: none !important; }' : '')).catch(() => {});
      if (wmSitePhoneOn) wc.enableDeviceEmulation(WM_PHONE_EMU);
      // two fingers on a trackpad zoom in on it as in Chrome (Electron has that off)
      wc.setVisualZoomLevelLimits(1, 4).catch(() => {});
    });
    // Cmd/Ctrl + / - / 0 and Cmd/Ctrl + wheel zoom walmart.com itself
    // (owner 2026-10-23), remembered across restarts
    wc.on('did-navigate', () => wc.setZoomFactor(wmSiteZoomNow()));
    wc.on('zoom-changed', (_e, dir) => wmSiteZoom(dir === 'in' ? 'in' : 'out'));
    wc.on('before-input-event', (e, input) => {
      if (input.type !== 'keyDown' || !(input.control || input.meta)) return;
      const dir = input.key === '=' || input.key === '+' ? 'in' : input.key === '-' ? 'out' : input.key === '0' ? 'reset' : '';
      if (dir) { e.preventDefault(); wmSiteZoom(dir); }
    });
    // walmart.com only: anything else opens in the real browser
    wc.on('will-navigate', (e, u) => {
      if (wmSiteOk(u)) return;
      e.preventDefault();
      if (/^https?:\/\//i.test(u)) shell.openExternal(u).catch(() => {});
    });
    wc.setWindowOpenHandler(({ url }) => {
      if (wmSiteOk(url)) wc.loadURL(url).catch(() => {});
      else if (/^https?:\/\//i.test(url)) shell.openExternal(url).catch(() => {});
      return { action: 'deny' };
    });
    wc.on('context-menu', (_e, params) => {
      const items = [];
      if (params.isEditable) items.push({ role: 'cut', enabled: params.editFlags.canCut }, { role: 'copy', enabled: params.editFlags.canCopy }, { role: 'paste', enabled: params.editFlags.canPaste });
      else if ((params.selectionText || '').trim()) items.push({ role: 'copy' });
      if (items.length) Menu.buildFromTemplate(items).popup({ window: win });
    });
    for (const ev of ['did-navigate', 'did-navigate-in-page', 'did-start-loading', 'did-stop-loading']) wc.on(ev, wmSiteState);
    return wmSiteView;
  }
  // the Pricing pop-up shows walmart.com as a phone sees it (owner
  // 2026-12-14: "can i open a mobile view version", then "it should always
  // be on the phone view"): the same Chrome on Android, a phone-sized screen
  let wmSitePhoneOn = false;
  const WM_PHONE_EMU = { screenPosition: 'mobile', screenSize: { width: 412, height: 915 }, viewPosition: { x: 0, y: 0 }, deviceScaleFactor: 0, viewSize: { width: 0, height: 0 }, scale: 1 };
  function wmSitePhone(on) {
    const wc = ensureWmSite().webContents;
    if (on === wmSitePhoneOn) return;
    wmSitePhoneOn = on;
    const ua = wmSiteSession().getUserAgent();
    wc.setUserAgent(on ? ua.replace(/\([^)]*\)/, '(Linux; Android 10; K)').replace(/ Safari\//, ' Mobile Safari/') : ua);
    // Electron crashes the whole app (SIGSEGV) when emulation is set on a view
    // that has never loaded a page, which is the Pricing pane's first open
    // (the Walmart tab that used to load it is hidden; owner 2026-12-15:
    // "why does it shut down the program"). Until a page is in, dom-ready
    // applies it.
    if (!wc.getURL()) return;
    if (on) wc.enableDeviceEmulation(WM_PHONE_EMU); else wc.disableDeviceEmulation();
  }
  let wmZoomSave = null;
  function wmSiteZoom(dir) {
    if (!wmSiteView) return;
    const wc = wmSiteView.webContents;
    const cur = Math.round(wmSiteZoomNow() * 10);
    const f = dir === 'reset' ? 1 : Math.min(30, Math.max(3, cur + (dir === 'in' ? 1 : -1))) / 10; // 10% a step
    wmZoom = f;
    wc.setZoomFactor(f);
    wmSiteState();
    clearTimeout(wmZoomSave);
    wmZoomSave = setTimeout(() => config.save({ walmartListing: { ...(config.load().walmartListing || {}), siteZoom: f } }), 400);
  }
  // the app menu's Zoom In / Out / Actual Size act on walmart.com while it
  // has the keyboard (on a Mac the menu sees Cmd + before the page does)
  wmSiteZoomHook = (dir) => {
    if (!wmSiteView || !wmSiteAttached || !wmSiteView.webContents.isFocused()) return false;
    wmSiteZoom(dir);
    return true;
  };
  // the renderer owns the geometry (and hides the view while a dialog is
  // open: a native view always draws above the page)
  ipcMain.handle('wmsite:layout', (_e, b = {}) => {
    if (!win || win.isDestroyed()) return { ok: false };
    if (!b.visible || config.load().captureOnly) {
      if (wmSiteView && wmSiteAttached) { win.contentView.removeChildView(wmSiteView); wmSiteAttached = false; win.webContents.focus(); }
      return { ok: true, visible: false };
    }
    ensureWmSite();
    if (!wmSiteAttached) { win.contentView.addChildView(wmSiteView); wmSiteAttached = true; }
    const [cw, ch] = win.getContentSize();
    const x = Math.min(cw, Math.max(0, Math.round(b.x || 0)));
    const y = Math.min(ch, Math.max(0, Math.round(b.y || 0)));
    wmSiteView.setBounds({ x, y, width: Math.max(0, Math.min(cw - x, Math.round(b.width || 0))), height: Math.max(0, Math.min(ch - y, Math.round(b.height || 0))) });
    return { ok: true, visible: true };
  });
  // a search, an item number or a walmart.com link -> that page
  ipcMain.handle('wmsite:go', (_e, { text, plain } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const t = String(text || '').trim();
    if (!t) return { ok: false, error: 'Type what to search for.' };
    let url;
    if (/^https?:\/\//i.test(t)) {
      if (!wmSiteOk(t)) return { ok: false, error: 'Only walmart.com links open here.' };
      url = t;
    } else if (/^\d{6,}$/.test(t)) {
      url = `${WM_SITE}/ip/${t}`;
    } else {
      url = `${WM_SITE}/search?q=${encodeURIComponent(t)}`;
    }
    wmSitePhone(false); // the List tab is the desktop site
    wmSitePlain = !!plain;
    ensureWmSite().webContents.loadURL(url).catch(() => {}); // a slow sub-resource is no failure
    return { ok: true };
  });
  ipcMain.handle('wmsite:nav', (_e, { action } = {}) => {
    if (!wmSiteView) return { ok: false };
    const wc = wmSiteView.webContents;
    if (action === 'back' && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
    else if (action === 'forward' && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
    else if (action === 'reload') wc.reload();
    else if (action === 'in' || action === 'out' || action === 'reset') wmSiteZoom(action);
    return { ok: true };
  });
  // "List this" from the page: only that view may send it, and only an item
  // number plus what the card showed passes on
  ipcMain.on('wmsite:pick', (e, d = {}) => {
    if (!wmSiteView || e.sender !== wmSiteView.webContents) return;
    const itemId = String(d.itemId || '').replace(/\D/g, '').slice(0, 20);
    if (!itemId) return;
    wmSend('wmsite:pick', {
      itemId,
      title: String(d.title || '').replace(/\s+/g, ' ').trim().slice(0, 300),
      price: Number(d.price) > 0 ? Math.round(Number(d.price) * 100) / 100 : 0,
      image: /^https:\/\//i.test(String(d.image || '')) ? String(d.image).slice(0, 1000) : '',
    });
  });

  /* ----- the List tab's results, read off walmart.com out of sight -----
     Owner 2026-10-23: "strip down the look to not slow down the software,
     essentially just getting the information". walmart.com's own search
     page runs in one hidden window (no images, never shown) on the tab's
     session; only the results come back — item number, title, price,
     photo link, rating, reviews, seller, sponsored — in walmart.com's order,
     and the List tab draws them itself. The page's own data block is read
     first (it survives redesigns); the product cards are the fallback. */
  let wmSearchWin = null;
  let wmSearchSeq = 0;
  ipcMain.handle('walmart:siteSearch', async (_e, { query, page } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const q = String(query || '').trim();
    if (!q) return { ok: false, error: 'Type what to search for.' };
    const pg = Math.max(1, Math.min(25, Math.floor(Number(page) || 1)));
    const seq = ++wmSearchSeq;
    if (!wmSearchWin || wmSearchWin.isDestroyed()) {
      wmSearchWin = new BrowserWindow({ show: false, width: 1280, height: 1600, webPreferences: { session: wmSiteSession(), sandbox: true, contextIsolation: true, javascript: true, images: false } });
    }
    const wc = wmSearchWin.webContents;
    try {
      await wc.loadURL(`${WM_SITE}/search?q=${encodeURIComponent(q)}${pg > 1 ? `&page=${pg}` : ''}`).catch(() => {});
      let got = null;
      for (let i = 0; i < 16; i++) {
        if (seq !== wmSearchSeq) return { ok: false, superseded: true };
        got = await wc.executeJavaScript(`(${wmReadResults.toString()})()`, true).catch(() => null);
        if (got && (got.blocked || got.items.length || got.done)) break;
        await new Promise(r => setTimeout(r, 500));
      }
      if (seq !== wmSearchSeq) return { ok: false, superseded: true };
      if (!got) return { ok: false, error: 'walmart.com did not answer. Try again.' };
      if (got.blocked && !got.items.length) return { ok: false, blocked: true, error: 'walmart.com asked to check this computer is not a robot.' };
      return { ok: true, query: q, page: pg, total: got.total, maxPage: got.maxPage, items: got.items };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // runs inside the hidden walmart.com page (stringified): results as data
  function wmReadResults() {
    const body = document.body ? document.body.innerText : '';
    const blocked = /robot or human|press (?:&|and) hold|verify (?:you are|you're) (?:a )?human|access denied/i.test(document.title + ' ' + body.slice(0, 2000));
    const num = (v) => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 ? n : 0; };
    const items = [];
    const seen = new Set();
    let total = 0;
    let maxPage = 0;
    const nd = document.getElementById('__NEXT_DATA__');
    if (nd) {
      let data = null;
      try { data = JSON.parse(nd.textContent); } catch { /* a page mid-update */ }
      // a product's colour / size options carry their own usItemId and a
      // name like "Gray" (owner 2026-10-23: "why do some of the boxes just
      // say Gray?"): never descend into them, and only take an entry with
      // the price or photo block a result tile has
      const VARIANTS = /^(variantList|variants|variantCriteria|variantsMap|swatches|swatchList|colors)$/i;
      const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || depth > 14) return;
        if (Array.isArray(o)) { for (const v of o) walk(v, depth + 1); return; }
        const id = String(o.usItemId || '');
        if (/^\d{5,}$/.test(id) && typeof o.name === 'string' && (o.__typename === 'Product' || o.priceInfo || o.imageInfo) && !seen.has(id)) {
          seen.add(id);
          const pi = o.priceInfo || {};
          const cur = pi.currentPrice || {};
          items.push({
            itemId: id, title: o.name.slice(0, 300),
            price: num(cur.price ?? o.price ?? pi.linePrice),
            image: String((o.imageInfo && o.imageInfo.thumbnailUrl) || o.image || ''),
            rating: o.averageRating != null ? Number(o.averageRating) || 0 : null,
            reviews: o.numberOfReviews != null ? Number(o.numberOfReviews) || 0 : null,
            seller: String(o.sellerName || ''),
            sponsored: !!(o.isSponsoredFlag || o.sponsoredProduct || (o.sponsored && o.sponsored !== false)),
          });
          return;
        }
        if (!total && Number.isFinite(Number(o.aggregatedCount))) total = Number(o.aggregatedCount);
        if (o.paginationV2 && Number(o.paginationV2.maxPage)) maxPage = Number(o.paginationV2.maxPage);
        for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object' && !VARIANTS.test(k)) walk(v, depth + 1);
      };
      if (data) walk(data, 0);
    }
    // fallback: the product cards themselves
    if (!items.length) {
      const idOf = (h) => { const m = /\/ip\/(?:[^/?#]+\/)?(\d{5,})(?:[/?#&]|$)/.exec(h || ''); return m ? m[1] : ''; };
      for (const a of document.querySelectorAll('a[href*="/ip/"], a[href*="%2Fip%2F"], a[link-identifier]')) {
        let id = /^\d{5,}$/.test(a.getAttribute('link-identifier') || '') ? a.getAttribute('link-identifier') : idOf(a.getAttribute('href'));
        if (!id) { try { id = idOf(decodeURIComponent(a.getAttribute('href') || '')); } catch { /* not encoded */ } }
        if (!id || seen.has(id)) continue;
        const card = a.closest('[data-item-id]') || a.parentElement;
        if (!card) continue;
        seen.add(id);
        const text = card.innerText || '';
        const titles = [...card.querySelectorAll('a')].map(x => (x.getAttribute('aria-label') || x.innerText || '').trim()).sort((x, y) => y.length - x.length);
        const img = card.querySelector('img');
        const price = /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/.exec(text);
        const rate = /(\d(?:\.\d)?) out of 5 Stars?\.?\s*([\d,]+) reviews?/i.exec(card.innerHTML.replace(/<[^>]+>/g, ' '));
        items.push({
          itemId: id, title: (titles[0] || (img && img.alt) || '').slice(0, 300), price: price ? num(price[1]) : 0,
          image: img ? (img.getAttribute('src') || '') : '', rating: rate ? Number(rate[1]) : null, reviews: rate ? num(rate[2]) : null,
          seller: '', sponsored: /\bSponsored\b/.test(text),
        });
      }
    }
    const done = document.readyState === 'complete' && (!!nd || /no results/i.test(body));
    return { blocked, items: items.slice(0, 60), total: total || items.length, maxPage, done };
  }
  app.on('will-quit', () => { if (wmSearchWin && !wmSearchWin.isDestroyed()) wmSearchWin.destroy(); });

  // what this seller already sells, by Walmart item number: the listings
  // Linnworks has downloaded (their item number) plus everything sent from
  // the Walmart tab -> { itemId: [{ sku, price }] } for the "Listed by you" badges
  ipcMain.handle('walmart:mine', async () => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const mine = {};
    const add = (id, sku, price) => {
      const k = String(id || '').replace(/\D/g, '');
      if (!k || !sku) return;
      const list = mine[k] || (mine[k] = []);
      if (!list.some(x => x.sku.toUpperCase() === String(sku).toUpperCase())) list.push({ sku: String(sku), price: Number(price) || 0 });
    };
    for (const f of wmReadFeeds()) {
      for (const o of f.offers) {
        if (!/ERROR/.test(String(((f.items || {})[o.sku] || {}).status || '').toUpperCase())) add(o.itemId, o.sku, o.price);
      }
    }
    let linnworks = true;
    try {
      const c = new LinnworksClient(cfg.linnworks);
      const chans = (await c.getMappingChannels()).filter(ch => /walmart/i.test(ch.source));
      for (const ch of chans) {
        const key = `${ch.id}|${ch.source}|${ch.subSource}`;
        const hit = mappingCache.get(key);
        let items = hit && Date.now() - hit.at < 10 * 60 * 1000 ? hit.items : null;
        if (!items) { items = await c.getChannelItems(ch.id, ch.source, ch.subSource); mappingCache.set(key, { at: Date.now(), items }); }
        for (const it of items) add(it.channelRefId, it.sku, it.price);
      }
    } catch { linnworks = false; /* the tab's own uploads still count */ }
    return { ok: true, mine, linnworks };
  });

  /* ----- the picked item: UPC + what its page says ----- */
  // the item's own walmart.com page, read once in a hidden window on the
  // same session as the tab's view (its robot check, once passed, holds)
  // kept 3 minutes: the product view reads a page, then "List this" on it
  // reads the same page again
  const wmPageCache = new Map();
  async function wmReadProductPage(id) {
    const hit = wmPageCache.get(id);
    if (hit && Date.now() - hit.at < 3 * 60000) return hit.found;
    const found = await wmReadProductPageNow(id);
    if (found.page && !found.blocked) {
      wmPageCache.set(id, { at: Date.now(), found });
      if (wmPageCache.size > 20) wmPageCache.delete(wmPageCache.keys().next().value);
    }
    return found;
  }
  // any other walmart.com page's JSON (the "Compare all sellers" page),
  // read the same way, out of sight with images off
  async function wmReadPageJson(url) {
    const w = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { session: wmSiteSession(), sandbox: true, contextIsolation: true, javascript: true, images: false } });
    try {
      await w.loadURL(url).catch(() => {});
      for (let i = 0; i < 8; i++) {
        const r = await w.webContents.executeJavaScript(`(() => {
          const body = document.body ? document.body.innerText : '';
          const blocked = /robot or human|press (?:&|and) hold|verify (?:you are|you're) (?:a )?human|access denied/i.test(document.title + ' ' + body.slice(0, 2000));
          const nd = document.getElementById('__NEXT_DATA__');
          const json = [...document.querySelectorAll('script[type="application/ld+json"]')].map(x => x.textContent).concat(nd ? nd.textContent : '');
          return { blocked, ready: !!nd, json: json.map(t => t.slice(0, 3000000)) };
        })()`, true).catch(() => ({ blocked: false, ready: false, json: [] }));
        if (r.blocked || r.ready) return r;
        await new Promise(res => setTimeout(res, 750));
      }
      return { blocked: false, ready: false, json: [] };
    } finally {
      w.destroy();
    }
  }
  async function wmReadProductPageNow(id) {
    // the item's page is already on screen ("List this item" on it): read
    // that one, no second load
    const onScreen = wmSiteView && new RegExp(`/ip/(?:[^/]+/)?${id}(?:[/?#]|$)`).test(wmSiteView.webContents.getURL());
    // otherwise a hidden window without images (faster, lighter)
    const w = onScreen ? null : new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { session: wmSiteSession(), sandbox: true, contextIsolation: true, javascript: true, images: false } });
    const wc = onScreen ? wmSiteView.webContents : w.webContents;
    let found = { codes: [], blocked: false, page: null };
    try {
      if (w) await w.loadURL(`${WM_SITE}/ip/${id}`).catch(() => {});
      for (let i = 0; i < 8; i++) {
        found = await wc.executeJavaScript(`(() => {
          const body = document.body ? document.body.innerText : '';
          const blocked = /robot or human|press (?:&|and) hold|verify (?:you are|you're) (?:a )?human|access denied/i.test(document.title + ' ' + body.slice(0, 2000));
          const codes = [];
          const add = (c) => { c = String(c || '').replace(/\\D/g, ''); if (c.length >= 8 && c.length <= 14 && !codes.includes(c)) codes.push(c); };
          const json = [...document.querySelectorAll('script[type="application/ld+json"]')].map(x => x.textContent)
            .concat((document.getElementById('__NEXT_DATA__') || {}).textContent || '');
          for (const t of json) {
            const re = /"(?:upc|productUpc|gtin|gtin8|gtin12|gtin13|gtin14)"\\s*:\\s*"?(\\d{8,14})"?/g;
            for (let m = re.exec(t); m; m = re.exec(t)) add(m[1]);
          }
          const spec = /\\bUPC\\b[^0-9]{0,24}(\\d{8,14})/i.exec(body);
          if (spec) add(spec[1]);
          const meta = (p) => { const m = document.querySelector('meta[property="' + p + '"]'); return m ? m.content : ''; };
          return { codes, blocked, ready: !!(document.getElementById('__NEXT_DATA__') || codes.length),
            page: { json: json.map(t => t.slice(0, 3000000)), body: body.slice(0, 200000), title: meta('og:title') || ((document.querySelector('h1') || {}).innerText || ''), image: meta('og:image') } };
        })()`, true).catch(() => ({ codes: [], blocked: false, ready: false, page: null }));
        if (found.codes.length || found.blocked || found.ready) break;
        await new Promise(r => setTimeout(r, 750));
      }
    } finally {
      if (w) w.destroy();
    }
    return found;
  }
  // a clicked search result, plain (owner 2026-10-23: "press into each
  // individual listing ... see the prices and the other sellers, but
  // stripped down"): the page's own details plus every seller's offer,
  // from the "Compare all sellers" page when the product page shows fewer.
  // `myPrices` (this seller's prices for the item) mark the offers at one
  // of them: a price match, not proof the offer is theirs
  ipcMain.handle('walmart:productView', async (_e, { itemId, myPrices = [] } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    return wmProductView(itemId, myPrices);
  });
  async function wmProductView(itemId, myPrices = []) {
    const id = String(itemId || '').replace(/\D/g, '');
    if (!id) return { ok: false, error: 'Pick a Walmart item first.' };
    try {
      const found = await wmReadProductPage(id);
      if (found.blocked) return { ok: false, blocked: true, error: 'walmart.com asked to check this computer is not a robot.' };
      if (!found.page) return { ok: false, error: 'walmart.com did not answer. Try again.' };
      const d = wmT.parseProductPage(found.page);
      let offers = wmT.parseOffers(found.page.json, id);
      // the product page often names only the Buy Box seller (owner
      // 2026-10-23: "1 seller"): the Compare all sellers page unless the
      // page says there is just the one
      let more = null;
      if (d.sellers !== 1 && offers.length < (d.sellers || 2)) {
        more = await wmReadPageJson(`${WM_SITE}/product/${id}/sellers`).catch(() => null);
        if (more && more.json.length) {
          const all = wmT.parseOffers(found.page.json.concat(more.json), id);
          if (all.length > offers.length) offers = all;
        }
      }
      // what the page held, for when a view looks wrong
      try {
        fs.writeFileSync(path.join(app.getPath('userData'), 'walmart-product-last.json'), JSON.stringify({ at: new Date().toISOString(), itemId: id,
          page: found.page.json.map(t => t.slice(0, 1500000)), sellersPage: more ? more.json.map(t => t.slice(0, 1500000)) : null }));
      } catch { /* diagnosis only */ }
      const variants = wmT.parseVariantSet(found.page.json, id);
      const same = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
      for (const o of offers) {
        o.buyBox = same(o.seller, d.buyBoxSeller);
        o.atMyPrice = myPrices.some(p => Math.abs(Number(p) - o.price) < 0.005);
      }
      const rank = (c) => (/^new$/i.test(c) || !c ? 0 : 1);
      offers.sort((a, b) => b.buyBox - a.buyBox || rank(a.condition) - rank(b.condition) || a.price - b.price);
      // the Buy Box offer's own price is the Buy Box price (the page's
      // first "price" can be another figure: $229.99 shown beside a $209.99
      // Buy Box offer, owner 2026-10-23)
      const bb = offers.find(o => o.buyBox && d.price && Math.abs(o.price - d.price) < 0.005) || offers.find(o => o.buyBox);
      for (const o of offers) o.buyBox = o === bb;
      if (bb) d.price = bb.price;
      offers.sort((a, b) => b.buyBox - a.buyBox || rank(a.condition) - rank(b.condition) || a.price - b.price);
      return { ok: true, ...d, offers, variants, sellers: Math.max(d.sellers || 0, offers.length) || null };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
  ipcMain.handle('walmart:itemDetails', async (_e, { itemId } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const id = String(itemId || '').replace(/\D/g, '');
    if (!id) return { ok: false, error: 'Pick a Walmart item first.' };
    const c = wmClient();
    // the 12-digit UPC first (what the box shows): leading zeros of a 13/14
    // digit GTIN dropped, the GTIN itself kept as a fallback
    const twelve = (codes) => [...new Set(codes.flatMap(c => (c.length > 12 && /^0+\d{12}$/.test(c) ? [c.slice(-12), c] : [c])))]
      .sort((a, b) => (b.length === 12) - (a.length === 12));
    const prove = async (codes) => {
      for (const code of twelve(codes).slice(0, 6)) {
        const item = await c.lookupUpc(code).catch(() => null);
        if (item && String(item.itemId) === id) return { code, item };
      }
      return null;
    };
    try {
      // the page first: it carries the sellers and the Buy Box holder, and
      // usually the UPC; Get an item (the seller's own catalog) is the
      // fallback for the UPC when the page shows none
      const found = await wmReadProductPage(id);
      const details = found.page ? wmT.parseProductPage(found.page) : null;
      let hit = await prove(found.codes);
      if (!hit) hit = await prove(await c.itemIdentifiers(id).catch(() => []));
      const api = hit ? hit.item : null;
      const d = details || {};
      const out = {
        ok: true, itemId: id,
        upc: hit ? hit.code : '',
        title: d.title || (api && api.title) || '', image: d.image || (api && api.image) || '',
        brand: d.brand || (api && api.brand) || '', price: d.price || (api && api.price) || 0,
        rating: d.rating ?? (api && api.reviews ? api.rating : null), reviews: d.reviews ?? (api ? api.reviews : null),
        sellers: d.sellers ?? null, buyBoxSeller: d.buyBoxSeller || '',
        blocked: !!found.blocked && !found.page,
      };
      if (!out.upc) {
        out.upcNote = found.blocked
          ? 'walmart.com asked to check this computer is not a robot, so the page could not be read. Solve the check in the page, then pick the item again, or type the UPC from the box.'
          : found.codes.length
            ? `The page lists ${found.codes.length === 1 ? 'a barcode' : 'barcodes'} (${found.codes.slice(0, 3).join(', ')}) but none leads back to item ${id}. Type the UPC from the box.`
            : "This item's page doesn't show a UPC. Type the one from the box.";
      }
      return out;
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // a UPC typed by hand: proven against the picked item like the page's
  ipcMain.handle('walmart:upc', async (_e, { upc } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!wmT.idParam(upc)) return { ok: false, error: 'A UPC is 12 digits (8–14 for other barcodes).' };
    try {
      return { ok: true, item: await wmClient().lookupUpc(upc) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  /* ----- sending + following uploads ----- */
  ipcMain.handle('walmart:submit', async (_e, { offers } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = (offers || []).map(o => ({
      sku: String(o.sku || '').trim(), itemId: String(o.itemId || ''), title: String(o.title || '').slice(0, 300),
      image: String(o.image || ''), upc: String(o.upc || '').replace(/\D/g, ''),
      price: Number(o.price), qty: Math.floor(Number(o.qty)), shipLb: Number(o.shipLb),
      condition: String(o.condition || ''), mainImageUrl: String(o.mainImageUrl || '').trim(),
    }));
    if (!list.length) return { ok: false, error: 'Nothing to send.' };
    const bad = list.find(o => !o.sku || !wmT.toGtin14(o.upc) || !(o.price > 0) || !(o.shipLb > 0) || !(o.qty >= 0));
    if (bad) return { ok: false, error: `${bad.sku || 'A listing'} is missing its SKU, UPC, price, quantity or shipping weight.` };
    const dupe = list.find((o, i) => list.findIndex(x => x.sku.toUpperCase() === o.sku.toUpperCase()) !== i);
    if (dupe) return { ok: false, error: `${dupe.sku} is in the batch twice. Each listing needs its own SKU.` };
    // Pre-Owned offers (the owner is approved, 2026-10-22) must carry a photo
    const badCond = list.find(o => !wmT.MATCH_CONDITIONS.includes(o.condition)
      || (o.condition !== 'New' && !/^https:\/\//i.test(o.mainImageUrl)));
    if (badCond) {
      return { ok: false, error: wmT.MATCH_CONDITIONS.includes(badCond.condition)
        ? `${badCond.sku}: ${badCond.condition} listings need a photo link (https://…).`
        : `${badCond.sku}: choose its condition.` };
    }
    try {
      const feedId = await wmClient().submitMatchFeed(list);
      const feed = { feedId, at: new Date().toISOString(), status: 'RECEIVED', items: {}, counts: {}, invSet: {}, live: {}, mapped: {}, offers: list };
      wmWriteFeeds([feed, ...wmReadFeeds().filter(f => f.feedId !== feedId)]);
      return { ok: true, feed };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('walmart:feeds', () => ({ ok: true, feeds: wmReadFeeds() }));

  // re-read one upload's per-SKU results; accepted SKUs get their starting
  // stock once (an offer set up by match has no quantity of its own) and
  // their live status (published / unpublished, with Walmart's reasons)
  async function wmCheckFeed(feedId) {
    const list = wmReadFeeds();
    const f = list.find(x => x.feedId === feedId);
    if (!f) throw new Error('That upload is not on this computer.');
    const c = wmClient();
    if (!wmSettled(f)) {
      const st = await c.feedStatus(feedId);
      f.status = st.status;
      f.counts = st.counts;
      f.items = { ...(f.items || {}), ...st.items };
      f.error = st.feedErrors.join('; ');
    }
    f.checkedAt = new Date().toISOString();
    f.invSet = f.invSet || {};
    f.live = f.live || {};
    for (const o of f.offers) {
      const s = (f.items || {})[o.sku];
      if (!s || s.status !== 'SUCCESS') continue;
      if (!f.invSet[o.sku]) {
        try {
          await c.setInventory(o.sku, o.qty);
          f.invSet[o.sku] = true;
        } catch (e) {
          s.errors = [...(s.errors || []), `Listed, but the starting stock didn't save (${e.message}). Set it in Seller Center or map it to Linnworks.`];
          f.invSet[o.sku] = 'failed';
        }
      }
      if ((f.live[o.sku] || {}).published !== 'PUBLISHED') {
        try { f.live[o.sku] = { ...(await c.itemStatus(o.sku)), at: new Date().toISOString() }; } catch { /* next check */ }
      }
    }
    wmWriteFeeds(list);
    wmSend('walmart:feed', f);
    return f;
  }

  ipcMain.handle('walmart:feedCheck', async (_e, { feedId } = {}) => {
    try {
      return { ok: true, feed: await wmCheckFeed(feedId) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // the 15-minute check: uploads under a week old that are open or have a
  // listing not live yet; a finished upload says so once
  async function wmPoll() {
    const cfg = config.load();
    if (cfg.captureOnly || !wmKeys()) return;
    for (const f of wmReadFeeds()) {
      if (Date.now() - new Date(f.at).getTime() > 7 * 86400000) continue;
      const waitingLive = f.offers.some(o => ((f.items || {})[o.sku] || {}).status === 'SUCCESS' && ((f.live || {})[o.sku] || {}).published !== 'PUBLISHED');
      if (f.notified && !waitingLive) continue;
      try {
        const g = await wmCheckFeed(f.feedId);
        if (!wmSettled(g) || g.notified) continue;
        const sts = g.offers.map(o => ((g.items || {})[o.sku] || {}).status);
        const ok = sts.filter(s => s === 'SUCCESS').length;
        const list = wmReadFeeds();
        const rec = list.find(x => x.feedId === g.feedId);
        if (rec) { rec.notified = true; wmWriteFeeds(list); }
        wmSend('app:notice', { message: `Walmart upload finished: ${ok} accepted${sts.length - ok ? `, ${sts.length - ok} turned down (Walmart → Uploads)` : ''}.` });
      } catch { /* next round retries */ }
    }
  }
  if (!IS_TEST_RUN) {
    setTimeout(() => wmPoll().catch(() => {}), 60 * 1000);
    setInterval(() => wmPoll().catch(() => {}), 15 * 60 * 1000);
  }

  /* ----- mapping a live listing to Linnworks ----- */
  // every Walmart channel's downloaded listings in Linnworks (the feed the
  // Channel mapping screen reads, same 10-minute cache): SKU -> listing
  async function wmLinnworksListings(force) {
    const cfg = config.load();
    const client = new LinnworksClient(cfg.linnworks);
    const chans = (await client.getMappingChannels()).filter(c => /walmart/i.test(c.source));
    const bySku = {};
    for (const ch of chans) {
      const key = `${ch.id}|${ch.source}|${ch.subSource}`;
      const hit = mappingCache.get(key);
      let items = hit && !force && Date.now() - hit.at < 10 * 60 * 1000 ? hit.items : null;
      if (!items) {
        items = await client.getChannelItems(ch.id, ch.source, ch.subSource);
        mappingCache.set(key, { at: Date.now(), items });
      }
      for (const it of items) {
        if (!it.sku) continue;
        bySku[String(it.sku).toUpperCase()] = { linked: !!it.linked, source: ch.source, subSource: ch.subSource, refId: it.channelRefId || '' };
      }
    }
    return { channels: chans.length, bySku };
  }
  // for each sent listing: has Linnworks downloaded it yet, is it linked
  ipcMain.handle('walmart:mapState', async (_e, { skus, force } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const { channels, bySku } = await wmLinnworksListings(!!force);
      if (!channels) return { ok: false, error: 'Linnworks has no Walmart channel connected.' };
      const out = {};
      for (const s of skus || []) {
        const r = bySku[String(s).toUpperCase()];
        out[s] = r ? { state: r.linked ? 'linked' : 'ready', source: r.source, subSource: r.subSource, refId: r.refId } : { state: 'waiting' };
      }
      return { ok: true, states: out };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // remember which Linnworks SKU a sent listing was mapped to here, so the
  // Uploads tab names it before Linnworks' next listing download says so
  ipcMain.handle('walmart:noteMapped', (_e, { sku, targetSku } = {}) => {
    const list = wmReadFeeds();
    for (const f of list) {
      if (f.offers.some(o => o.sku === sku)) { f.mapped = { ...(f.mapped || {}), [sku]: String(targetSku || '') }; }
    }
    wmWriteFeeds(list);
    return { ok: true };
  });

  /* ----- Pricing: repricer strategies + the items losing the Buy Box -----
     Pricing Insights gives every listing's price, Buy Box price and win
     rate, and its repricer strategy with min / max, in one paged call.
     Break-even = the listing's cost (the cost store, by the Walmart SKU or
     the Linnworks SKU it maps to) plus Walmart's referral fee. */
  const wmFeePct = () => Math.min(50, Math.max(0, Number((config.load().walmartListing || {}).feePct) || 8));
  // each item's cost (break-even) and the fee, added to a Pricing answer
  function wmPricingCosts(items) {
    syncCosts();
    const costs = db.costsAll();
    const map = recoveryChannelMap();
    for (const it of items) {
      const k = it.sku.toUpperCase();
      const row = costs[k] || costs[String(map.get(k) || '').toUpperCase()];
      it.cost = row && Number(row.cost) > 0 ? Number(row.cost) : null;
    }
    return { items, feePct: wmFeePct() };
  }
  // which strategy each item is on, from Walmart's Item report: asked for
  // in the background (at start, then whenever the last one is 12 hours
  // old) and when Pricing opens, checked every 4 minutes until
  // Walmart has made it, then kept in walmart-repricer-map.json and sent to
  // the page ({ at, items: { SKU: { strategy, min, max, status } } } or
  // { pendingSince } / { error })
  const wmRepFile = () => path.join(app.getPath('userData'), 'walmart-repricer-map.json');
  const wmRepRead = () => { try { return JSON.parse(fs.readFileSync(wmRepFile(), 'utf8')); } catch { return {}; } };
  const wmRepWrite = (st) => { try { fs.writeFileSync(wmRepFile(), JSON.stringify(st)); } catch { /* next time */ } };
  const wmRepPublic = (st) => ({ at: st.at || '', items: st.items || null, pendingSince: st.requestId ? st.requestedAt : '', error: st.error || '' });
  let wmRepTimer = null;
  async function wmRepricerReport(force) {
    const st = wmRepRead();
    const c = wmClient();
    try {
      if (st.requestId) {
        const status = await c.reportStatus(st.requestId);
        if (status === 'READY') {
          let buf = await c.reportFile(st.requestId);
          if (buf[0] === 0x50 && buf[1] === 0x4b) {
            const z = require('./shipfile.js').readZip(buf);
            const name = [...z.entries.keys()].find(n => /\.csv$/i.test(n)) || [...z.entries.keys()][0];
            buf = z.read(name);
          }
          const rows = require('./shipfile.js').parseCsv(buf.toString('utf8').replace(/^\uFEFF/, ''));
          const itemIds = {};
          const items = wmT.parseRepricerReport(rows, itemIds);
          const next = items ? { at: new Date().toISOString(), items, itemIds } : { at: st.at || '', items: st.items || null, itemIds: st.itemIds, error: "Walmart's item report had no Repricer Strategy column." };
          wmRepWrite(next);
          wmSend('walmart:repricer', wmRepPublic(next));
          return;
        }
        if (/ERROR|FAIL/.test(status)) {
          const next = { at: st.at || '', items: st.items || null, itemIds: st.itemIds, error: 'Walmart could not make the item report. It will be asked for again within the hour.' };
          wmRepWrite(next);
          wmSend('walmart:repricer', wmRepPublic(next));
          return;
        }
        // still being made: look again in 4 minutes (a request older than
        // 3 hours is given up and asked again)
        if (Date.now() - new Date(st.requestedAt).getTime() > 3 * 3600 * 1000) { wmRepWrite({ at: st.at || '', items: st.items || null, itemIds: st.itemIds }); return wmRepricerReport(true); }
        clearTimeout(wmRepTimer);
        wmRepTimer = setTimeout(() => { wmRepricerReport().catch(() => {}); }, 4 * 60000);
        return;
      }
      if (!force && st.items && Date.now() - new Date(st.at).getTime() < 12 * 3600 * 1000) return;
      const requestId = await c.requestItemReport();
      const next = { at: st.at || '', items: st.items || null, itemIds: st.itemIds, requestId, requestedAt: new Date().toISOString() };
      wmRepWrite(next);
      wmSend('walmart:repricer', wmRepPublic(next));
      clearTimeout(wmRepTimer);
      wmRepTimer = setTimeout(() => { wmRepricerReport().catch(() => {}); }, 4 * 60000);
    } catch (e) {
      // the limit or a hiccup: try again in 4 minutes while one is pending;
      // one failing for 3 hours is dropped so the next pass asks afresh
      if (st.requestId && Date.now() - new Date(st.requestedAt).getTime() > 3 * 3600 * 1000) wmRepWrite({ at: st.at || '', items: st.items || null, itemIds: st.itemIds });
      else if (st.requestId) { clearTimeout(wmRepTimer); wmRepTimer = setTimeout(() => { wmRepricerReport().catch(() => {}); }, 4 * 60000); }
      else { wmRepWrite({ ...st, error: `The item report could not be asked for: ${e.message}` }); }
    }
  }
  // background (owner 2026-10-25: "is there no better way" than waiting on
  // Pricing): shortly after start, then hourly — a pass only asks Walmart
  // when the map is missing or 12 hours old, or picks up a pending one, so
  // the report is normally made before Pricing is opened
  const wmRepBackground = () => {
    if (config.load().captureOnly || !wmKeys()) return;
    // a map made before the app kept the report's Item ID column is asked
    // for again at once: the sellers list needs those item numbers
    const st = wmRepRead();
    wmRepricerReport(!!(st.items && !st.itemIds && !st.requestId)).catch(() => { /* the next pass retries */ });
  };
  setTimeout(wmRepBackground, 30000);
  setInterval(wmRepBackground, 60 * 60000);
  // the app's own strategy / min / max moves land in the map at once, so
  // they hold until the next report instead of reverting to the last one
  function wmRepApplyMoves(moves) {
    const st = wmRepRead();
    if (!st.items) return;
    for (const m of moves) {
      const k = String(m.sku || '').toUpperCase();
      if (!k) continue;
      if (m.strategy && m.strategy !== wmT.NO_STRATEGY) {
        st.items[k] = { strategy: m.strategy, min: Number(m.min) || null, max: Number(m.max) || null, status: (st.items[k] && st.items[k].status) || '' };
      } else {
        delete st.items[k];
      }
    }
    wmRepWrite(st);
  }
  ipcMain.handle('walmart:repricerReport', async () => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    await wmRepricerReport(true).catch(() => {});
    return { ok: true, repricer: wmRepPublic(wmRepRead()) };
  });
  ipcMain.handle('walmart:pricing', () => wmPricingRead());
  // Pricing Insights for every listing (with the repricer map and costs);
  // shared by Walmart › Pricing and the Pricing tab
  // listings Pricing Insights leaves out: their own price, kept 30 minutes
  const wmOwnPrice = new Map();
  async function wmPricingRead() {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const c = wmClient();
      const cacheFile = path.join(app.getPath('userData'), 'walmart-pricing-cache.json');
      let cached = null;
      try { cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch { /* none yet */ }
      // Walmart's request limit, or Walmart itself failing (a 5xx such as the
      // 520 of 2026-12-16, or no answer at all): the last good answer, marked
      // as old, rather than every listing gone
      const down = (e) => !!e && (e.rateLimited || !e.status || e.status >= 500);
      const fromCache = (e) => {
        if (!down(e) || !cached || !Array.isArray(cached.items)) throw e;
        return { ...cached, items: cached.items.map(x => ({ ...x })), stale: true, staleWhy: e.rateLimited ? 'limit' : 'down', staleStatus: e.status || 0 };
      };
      let first, strategies;
      try {
        [first, strategies] = await Promise.all([c.pricingInsights(), c.strategies().catch(e => { if (down(e) && cached) return cached.strategies || []; throw e; })]);
      } catch (e) {
        const old = fromCache(e);
        return { ok: true, ...old, repricer: wmRepPublic(wmRepRead()), ...wmPricingCosts(old.items) };
      }
      const partial = !!c.insightsPartial;
      let items = first;
      // stopped part-way: the listings not reached keep the last full read
      let filled = 0;
      if (partial && cached && Array.isArray(cached.items)) {
        const got = new Set(items.map(x => String(x.sku).toUpperCase()));
        const old = cached.items.filter(x => !got.has(String(x.sku).toUpperCase()));
        filled = old.length;
        items = items.concat(old.map(x => ({ ...x })));
      }
      let source = 'insights';
      // nothing back (the owner's first run, 2026-10-23): ask again SKU by
      // SKU from the catalog; failing that, show the catalog's prices alone
      if (!items.length) {
        const catalog = await c.allItems().catch(() => []);
        const skus = catalog.filter(x => x.published !== 'UNPUBLISHED').map(x => x.sku);
        items = skus.length ? await c.insightsBySku(skus.slice(0, 2000)).catch(() => []) : [];
        source = 'insights-sku';
        if (!items.length) {
          source = 'catalog';
          items = catalog.map(x => wmT.parseInsight({ sku: x.sku, itemName: x.title, currentPrice: x.price }));
        }
      }
      // the raw first answer, for when the numbers look wrong
      try { fs.writeFileSync(path.join(app.getPath('userData'), 'walmart-insights-last.json'), JSON.stringify({ at: new Date().toISOString(), source, rows: items.length, strategies: c.lastStrategies, first: c.lastInsights }, null, 2).slice(0, 400000)); } catch { /* diagnosis only */ }
      const at = new Date().toISOString();
      if (!partial) { try { fs.writeFileSync(cacheFile, JSON.stringify({ items, strategies, source, at })); } catch { /* the cache is optional */ } }
      if (!items.some(it => it.strategy) && strategies.some(x => x.count > 0)) wmRepricerReport().catch(() => {});
      return { ok: true, items, strategies, source, at, partial, filled, filledAt: filled ? cached.at : null, repricer: wmRepPublic(wmRepRead()), ...wmPricingCosts(items) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
  /* ---------- the Pricing tab (owner 2026-12-11, approved mockup B of
     src/renderer/variants/pricing-tab-options.html) ----------
     One row per Linnworks SKU: its Walmart listings (Buy Box, win rate,
     repricer min / max), its eBay and Temu listing, cost, shipping estimate
     and 12 weeks of sales. Walmart changes are the min on the strategy the
     listing already has (a repricer feed; max is never changed). eBay and
     Temu changes are the Linnworks channel price. Nothing goes out without
     the page's Review. The sums are in src/main/pricing.js. */
  const prPath = (n) => path.join(app.getPath('userData'), n);
  const prRead = (n, d) => { try { return JSON.parse(fs.readFileSync(prPath(n), 'utf8')); } catch { return d; } };
  const prWrite = (n, v) => { try { fs.writeFileSync(prPath(n), JSON.stringify(v)); } catch { /* next time */ } };
  // Price history is shared (owner 2026-12-15: "does adjusting the min and
  // max show in the price history ... And who changed it (which computer)").
  // Each computer keeps its own pricing-log.json and appends every real
  // (not dry-run) change to pricinglog-<STATION>.jsonl in returns-sync; the
  // History and the pop-up's price marks read every computer's file.
  const prStation = () => (retsync.enabled() ? retsync.stationName() : stockLogComputer());
  const prLogKey = (e) => [Date.parse(e.at || '') || 0, e.where, String(e.listing || '').toUpperCase(), e.field || 'price', e.now].join('|');
  const prLogAll = () => {
    const own = prRead('pricing-log.json', []);
    const me = prStation();
    // rows sent before sharing began join the folder once
    retsync.auxBackfill('pricinglog', () => own.filter(e => !e.dry).map(e => ({ ...e, station: e.station || me })).reverse());
    const seen = new Set();
    const out = [];
    for (const e of [...own.map(e => ({ ...e, station: e.station || me })), ...retsync.readAux('pricinglog')]) {
      const k = prLogKey(e);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(e);
    }
    return out.sort((a, b) => (Date.parse(b.at || '') || 0) - (Date.parse(a.at || '') || 0));
  };
  // typed on a line: { wm: { LISTING: % }, ebayFee: { SKU: % }, ebayAd: { SKU: % }, temu: { SKU: % }, ship: { SKU: $ } }
  // Everything typed or chosen in Pricing is shared between computers
  // (owner 2026-12-15: "make sure literally everything is sycned with other
  // computers"; how in src/main/prshare.js). This computer's own steps are
  // in pricing-share.jsonl (so nothing is lost while the folder is away) and
  // in prshare-<STATION>.jsonl in returns-sync; the state is every
  // computer's steps folded, oldest first. What a computer had before (its
  // lists, typed commissions, break file, settings) joins once as a seed.
  const prshare = require('./prshare.js');
  const PRS_SEED_AT = '1970-01-01T00:00:00.000Z';
  const prsS = { journal: null, aux: {}, folder: [], ensured: false, fold: { n: -1, v: null } };
  const prsJournalPath = () => prPath('pricing-share.jsonl');
  function prsAll() {
    if (prsS.journal == null) {
      prsS.journal = [];
      try { for (const ln of fs.readFileSync(prsJournalPath(), 'utf8').split('\n')) { if (!ln.trim()) continue; try { prsS.journal.push(JSON.parse(ln)); } catch { /* torn line */ } } } catch { /* none yet */ }
      // the other computers first, so a seed can see what is shared already
      if (retsync.enabled()) prsS.folder.push(...retsync.readAuxNew('prshare', prsS.aux));
      prsSeedMain();
    }
    if (retsync.enabled()) {
      // this computer's folder file holds every step it made, also those made
      // while the folder was off or an append failed
      if (!prsS.ensured && prsS.journal.length) {
        // unreadable is not empty: with Google Drive stopped on the owner's Mac
        // (2026-12-20), every start wrote the whole journal in again
        const own = retsync.readOwnAux('prshare');
        const there = new Set((own || []).map(e => e.u));
        let ok = !!own;
        if (own) for (const e of prsS.journal) if (!there.has(e.u) && !retsync.appendAux('prshare', e)) ok = false;
        prsS.ensured = ok;
      }
      const n = retsync.readAuxNew('prshare', prsS.aux);
      if (n.length) prsS.folder.push(...n);
    }
    return prsS.journal.concat(prsS.folder);
  }
  function prsState() {
    const ev = prsAll();
    if (ev.length !== prsS.fold.n) prsS.fold = { n: ev.length, v: prshare.fold(ev) };
    return prsS.fold.v;
  }
  let prsLastMs = 0;
  function prsPut(steps, opts = {}) {
    if (!steps || !steps.length) return;
    const station = prStation();
    const by = String(config.load().returnsReceivedBy || '').trim();
    for (const st of steps) {
      // every step a millisecond after the one before: steps fold by time,
      // so two in the same millisecond (a list made, then renamed) could
      // otherwise swap places on the random id
      let at = opts.at;
      if (!at) { const t = Math.max(Date.now(), prsLastMs + 1); prsLastMs = t; at = new Date(t).toISOString(); }
      const e = { u: require('crypto').randomUUID(), at, station, by, ...st };
      if (opts.seed) e.seed = true;
      try { fs.appendFileSync(prsJournalPath(), JSON.stringify(e) + '\n'); } catch { /* the folder copy still carries it */ }
      if (prsS.journal) prsS.journal.push(e);
      if (!retsync.appendAux('prshare', e)) prsS.ensured = false;
    }
    prsS.fold.n = -1;
  }
  // what this computer had before sharing joins once, at its own old time,
  // so it never beats a change someone made since (seeds are not History)
  const prsSeeded = () => prRead('pricing-share-seeded.json', {});
  function prsSeedMain() {
    const done = prsSeeded();
    if (done.main) return;
    const steps = [];
    // a list another computer shared already under the same name: the same
    // SKUs is the same list (left out); other SKUs keep this computer's
    // copy under the name with this computer's name after it
    const have = prshare.fold(prsS.journal.concat(prsS.folder)).lists;
    const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
    for (const l of (prRead('pricing-lists.json', { lists: [] }).lists || [])) {
      if (!l || !l.id) continue;
      const skus = [...new Set((l.skus || []).map(x => String(x).toUpperCase()))];
      const twin = have.find(h => h.id !== l.id && h.name === l.name);
      if (twin && same(twin.skus, skus)) continue;
      steps.push({ t: 'lnew', id: l.id, name: twin ? `${l.name} (${prStation()})`.slice(0, 60) : l.name, skus, lockCb: !!l.lockCb, cb: l.cb || {}, at: l.at });
    }
    const o = prRead('pricing-overrides.json', {});
    for (const k of prshare.OV_KINDS) for (const [key, value] of Object.entries(o[k] || {})) steps.push({ t: 'ov', kind: k, key, value });
    const b = prRead('pricing-breaks.json', null);
    if (b && Array.isArray(b.breaks) && b.breaks.length) steps.push({ t: 'breaks', breaks: b.breaks, file: b.file || '', count: b.breaks.length, at: b.at });
    for (const [key, value] of Object.entries(config.load().pricing || {})) if (value != null && value !== '') steps.push({ t: 'set', key, value });
    for (const st of steps) { const at = st.at || PRS_SEED_AT; delete st.at; prsPut([st], { seed: true, at }); }
    prWrite('pricing-share-seeded.json', { ...done, main: true, at: new Date().toISOString() });
  }
  const prOverrides = () => { const o = prsState().ov; const out = {}; for (const k of prshare.OV_KINDS) out[k] = { ...(o[k] || {}) }; return out; };
  // Pricing settings: this computer's, with the shared ones over them
  const prSettings = (cfg) => ({ ...((cfg || config.load()).pricing || {}), ...prsState().settings });
  const prBreaks = () => prsState().breaks || { breaks: [], file: '', at: '' };
  // every Walmart listing SKU -> item number the app already holds, without
  // asking Walmart: Linnworks' Walmart listings, Walmart's catalog and the
  // lookups kept in walmart-itemids.json, then Walmart's Item report (the
  // repricer map's itemIds), which wins. Walmart's commission-break files
  // name the Item ID only (owner 2026-12-18), so a break reaches a listing
  // through this.
  const wmIdsKnown = () => {
    const c = prRead('walmart-itemids.json', {});
    const out = {};
    const cat = {};
    for (const [k, v] of Object.entries(c.cat || {})) cat[k] = v && v.id;
    for (const src of [c.lw || {}, cat, c.map || {}, wmRepRead().itemIds || {}]) {
      for (const [k, v] of Object.entries(src)) { const id = wmDigits(v); if (id) out[String(k).toUpperCase()] = id; }
    }
    return out;
  };
  const prPromoCache = new Map(); // Walmart SKU -> { at, list } (pricing:promos)
  let prLast = null; // the last list built: Send reads strategy, max and Linnworks ids from it, never from the page
  let prSalesBusy = false;
  const prDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // 84 days of Linnworks sales, as weekly units per SKU and marketplace.
  // From the shared sales cache when it holds them; otherwise the read runs
  // behind the page and 'pricing:refreshed' repaints when it lands.
  // four calendar months back (the pop-ups' month by month), but never past
  // what the 120-day sales cache keeps
  const prSalesFrom = () => { const n = new Date(); return Math.max(new Date(n.getFullYear(), n.getMonth() - 3, 1).getTime(), Date.now() - 115 * 86400000); };
  async function prSales(wait) {
    const from = prDay(new Date(prSalesFrom()));
    const to = prDay(new Date());
    const run = querySales(from, to).catch(e => ({ ok: false, error: e.message }));
    const res = wait ? await run : await Promise.race([run, new Promise(r => setTimeout(() => r(null), 2500))]);
    let lines;
    if (!res) {
      if (!prSalesBusy) { prSalesBusy = true; run.finally(() => { prSalesBusy = false; wmSend('pricing:refreshed', {}); }); }
      // topping up with the newest orders can take a while: meanwhile the
      // table keeps the sales already read, and "Reading sales…" shows only
      // when there are none (owner 2026-12-17: "why is it randomly reading sales?")
      const f0 = Date.parse(from);
      if (!(salesCache.at && salesCache.lines.length && salesCache.from <= f0 + 86400000)) return null;
      lines = salesSlice(f0, salesCache.to);
    } else if (!res.ok) return null;
    else lines = res.lines || [];
    const by = {}; // SKU -> { wm: [lines], ebay: [...], temu: [...] }
    for (const l of lines) {
      const src = String(l.source || '').toUpperCase();
      const ch = /WALMART/.test(src) ? 'wm' : /EBAY/.test(src) ? 'ebay' : /TEMU/.test(src) ? 'temu' : 'other';
      const k = String(l.sku || '').toUpperCase();
      if (!k) continue;
      ((by[k] = by[k] || {})[ch] = by[k][ch] || []).push(l);
    }
    return by;
  }
  let prFillBusy = false;
  async function prFillPrices(client, ids) {
    if (prFillBusy) return;
    prFillBusy = true;
    try {
      const cache = prRead('pricing-lwprices.json', {});
      let n = 0;
      for (const id of ids) {
        try { cache[id] = { at: Date.now(), prices: await client.getChannelPrices(id) }; n += 1; } catch { /* next time */ }
        if (n && n % 25 === 0) { prWrite('pricing-lwprices.json', cache); wmSend('pricing:refreshed', {}); }
        await new Promise(r => setTimeout(r, 300)); // gentle on Linnworks' rate limit
      }
      prWrite('pricing-lwprices.json', cache);
      if (n) wmSend('pricing:refreshed', {});
    } finally {
      prFillBusy = false;
    }
  }
  // what labels cost per Linnworks SKU, newest first, over the last year
  function prLabelCosts(chMap) {
    const labelCosts = db.labelCostsBySku(prDay(new Date(Date.now() - 365 * 86400000)));
    // labels bought on the other computers (owner 2026-12-17: "why is it not
    // pulling the average for the shipping prices ... Labels have been made
    // for these already"): this computer's order lines don't hold them, so
    // each is matched to its sale by tracking number, else PO#, in the sales
    // read; single-SKU orders only, like this computer's own
    try {
      labelshare.refresh(false); salesCacheLoad();
      const since = prDay(new Date(Date.now() - 365 * 86400000));
      const far = labelshare.listFar(since).filter(l => l.kind === 'ship' && Number(l.cost) > 0 && !l.voided_at && !l.test);
      if (far.length && salesCache.lines.length) {
        const byTrk = new Map(), byRef = new Map();
        for (const ln of salesCache.lines) {
          const t = String(ln.tracking || '').trim().toUpperCase(), r = poKey(ln.reference || '');
          if (t) (byTrk.get(t) || byTrk.set(t, []).get(t)).push(ln);
          if (r) (byRef.get(r) || byRef.set(r, []).get(r)).push(ln);
        }
        let added = 0;
        for (const l of far) {
          const ls = byTrk.get(String(l.tracking || '').trim().toUpperCase()) || byRef.get(poKey(l.reference || '')) || [];
          const skus = [...new Set(ls.map(x => String((x.unmapped ? chMap.get(String(x.channelSku || '').toUpperCase()) : x.sku) || '').toUpperCase()).filter(Boolean))];
          if (skus.length !== 1) continue;
          (labelCosts[skus[0]] = labelCosts[skus[0]] || []).push({ cost: Number(l.cost), channel: sourceToChannel(ls[0].source), day: String(l.day || ''), far: true });
          added += 1;
        }
        if (added) for (const k of Object.keys(labelCosts)) labelCosts[k].sort((a, b) => String(b.day).localeCompare(String(a.day)));
      }
    } catch { /* this computer's labels still count */ }
    // a label filed under a listing SKU (X230-128GB-GRAY-GLOBAL) counts for
    // its Linnworks SKU, so every listing's labels make one average per
    // marketplace (owner 2026-12-17: "If there are more than one channel Sku,
    // you should get the average of those shipping label prices")
    for (const k of Object.keys(labelCosts)) {
      const lw = String(chMap.get(k) || '').toUpperCase();
      if (!lw || lw === k) continue;
      labelCosts[lw] = [...(labelCosts[lw] || []), ...labelCosts[k]].sort((a, b) => String(b.day).localeCompare(String(a.day)));
      delete labelCosts[k];
    }
    return labelCosts;
  }
  async function buildPricingList(force) {
    const cfg = config.load();
    const prSet = prSettings(cfg);
    const st = pricing.settings(prSet);
    const ov = prOverrides();
    const client = new LinnworksClient(cfg.linnworks);
    const day = prDay(new Date());
    // Linnworks: inventory (with WFS from Walmart) and the eBay / Temu catalogs
    // each read ticks off on the page's loading line (owner picked C of
    // variants/pricing-loading.html)
    const prog = (step, state) => wmSend('pricing:progress', { step, state });
    prog('lw', 'on');
    const allChans = await client.getMappingChannels();
    const chans = allChans.filter(c => /ebay|temu/i.test(c.source));
    const invP = withWalmartWfs(cfg, client.listInventory());
    const catalogs = [];
    for (const kind of ['ebay', 'temu']) {
      prog(kind, 'on');
      for (const ch of chans.filter(c => (/ebay/i.test(c.source) ? 'ebay' : 'temu') === kind)) {
        const key = `${ch.id}|${ch.source}|${ch.subSource}`;
        const hit = mappingCache.get(key);
        let rows = !force && hit && Date.now() - hit.at < 10 * 60 * 1000 ? hit.items : null;
        if (!rows) { rows = await client.getChannelItems(ch.id, ch.source, ch.subSource); mappingCache.set(key, { at: Date.now(), items: rows }); }
        catalogs.push({ ch, kind, rows });
      }
      prog(kind, 'done');
    }
    // Walmart's own catalog in Linnworks: which Walmart listings each SKU has,
    // so one Pricing Insights left out still shows (owner 2026-12-14 on
    // X610-128GB-BLACK: "not listed" while Linnworks links 2 Walmart listings)
    const wmCat = [];
    for (const ch of allChans.filter(c => /walmart/i.test(c.source))) {
      const key = `${ch.id}|${ch.source}|${ch.subSource}`;
      const hit = mappingCache.get(key);
      let rows = !force && hit && Date.now() - hit.at < 10 * 60 * 1000 ? hit.items : null;
      if (!rows) { rows = await client.getChannelItems(ch.id, ch.source, ch.subSource).catch(() => []); mappingCache.set(key, { at: Date.now(), items: rows }); }
      wmCat.push(...rows);
    }
    const inventory = await invP;
    prog('lw', 'done');
    const byId = new Map(inventory.map(i => [String(i.stockItemId), i]));
    const bySku = new Map(inventory.map(i => [String(i.sku).toUpperCase(), i]));
    // Walmart: Pricing Insights + the repricer map, through the channel map
    prog('wm', 'on');
    const wm = wmKeys() ? await wmPricingRead() : { ok: false, error: 'Walmart is not connected (Settings › Shipping).' };
    prog('wm', 'done');
    const rep = (wmRepRead().items) || {};
    const chMap = recoveryChannelMap();
    const breaksFile = prBreaks();
    const wmIds = wmIdsKnown();
    syncCosts();
    const costs = db.costsAll();
    const sales = await prSales(false);
    const labelCosts = prLabelCosts(chMap);
    // cost history per SKU (every write rides costs-<STATION>.jsonl) and the
    // price changes sent from this tab, for the pop-ups' price and cost chart
    const histFrom = prSalesFrom();
    const costHist = {};
    for (const c of retsync.readAux('costs')) {
      const k = String(c.sku || '').toUpperCase(), at = Date.parse(c.updated_at || '') || 0;
      if (k && at) (costHist[k] = costHist[k] || []).push({ at, cost: Math.round((Number(c.cost) || 0) * 100) / 100 });
    }
    const costSteps = (k) => {
      const all = (costHist[k] || []).sort((a, b) => a.at - b.at);
      const steps = [];
      for (const c of all) if (!steps.length || steps[steps.length - 1].cost !== c.cost) steps.push(c);
      const before = steps.filter(c => c.at < histFrom).pop();
      return [...(before ? [{ at: histFrom, cost: before.cost, start: true }] : []), ...steps.filter(c => c.at >= histFrom)].slice(-12);
    };
    const priceLog = {};
    for (const e of prLogAll()) {
      const at = Date.parse(e.at || '') || 0;
      if (at < histFrom || e.dry || e.field === 'strategy') continue;
      const k = String(e.sku || '').toUpperCase();
      (priceLog[k] = priceLog[k] || []).push({ at, where: e.where, listing: e.listing || '', field: e.field || 'price', was: e.was, now: e.now });
    }
    const rows = new Map();
    const rowFor = (inv) => {
      const k = String(inv.sku).toUpperCase();
      let r = rows.get(k);
      if (r) return r;
      const lv = inv.levels || [];
      const wh = lv.filter(l => l.locationId === cfg.linnworks.locationId).reduce((a, l) => a + (Number(l.stockLevel) || 0), 0);
      const wfs = lv.filter(l => /wfs/i.test(l.locationName || '')).reduce((a, l) => a + (Number(l.stockLevel) || 0), 0);
      const c = costs[k];
      const sh = pricing.shipFor(k, { typed: ov.ship[k] ?? null, labels: labelCosts[k], st });
      // per marketplace (owner 2026-12-15, look A of
      // variants/pricing-ship-split): typed for that marketplace (key
      // SKU|WM, SKU|EBAY, SKU|TEMU) > typed for all (key SKU) > labels >
      // default; `est` is the estimate without anything typed, so the page
      // can lay a typed value on or take it off without a fresh read
      const shipBy = {};
      for (const [kind, ch] of [['wm', 'walmart'], ['ebay', 'ebay'], ['temu', 'temu']]) {
        const own = ov.ship[`${k}|${kind.toUpperCase()}`] ?? null;
        const x = pricing.shipFor(k, { typed: own ?? ov.ship[k] ?? null, labels: labelCosts[k], channel: ch, st });
        const e = pricing.shipFor(k, { typed: null, labels: labelCosts[k], channel: ch, st });
        shipBy[kind] = { ship: x.ship, src: x.src, n: x.n || 0, own: own != null, est: { ship: e.ship, src: e.src, n: e.n || 0, last: e.last || [] } };
      }
      r = {
        sku: inv.sku, stockItemId: inv.stockItemId, image: inv.image || '', retail: Number(inv.retailPrice) || 0, cost: c ? Number(c.cost) || 0 : null,
        // the lowest margin per marketplace typed for this item (owner
        // 2026-12-16: "on each pricing thing, I want to set profit margins so
        // that if anything is lower than that, it will alert me"), else
        // Pricing settings' Lowest margin; keys SKU|WM, SKU|EBAY, SKU|TEMU
        marginBy: { wm: ov.margin[`${k}|WM`] ?? null, ebay: ov.margin[`${k}|EBAY`] ?? null, temu: ov.margin[`${k}|TEMU`] ?? null },
        ship: sh.ship, shipSrc: sh.src, shipN: sh.n || 0, shipBy, wh, wfs, kind: pricing.kindOf(k),
        wmDefault: st[`wm${pricing.kindOf(k)[0].toUpperCase()}${pricing.kindOf(k).slice(1)}`],
        wm: [], ebay: null, temu: null, weeks: null, sold30: null,
      };
      rows.set(k, r);
      return r;
    };
    for (const it of (wm.ok ? wm.items : [])) {
      const lw = chMap.get(String(it.sku).toUpperCase());
      const inv = lw && bySku.get(String(lw).toUpperCase());
      // only channel SKUs mapped in Linnworks (owner 2026-12-15: "I only want
      // to see channels skus that are apped on innworks"); the Not linked
      // rows of v1.32.206 are gone
      if (!inv) continue;
      const r = rowFor(inv);
      const m = rep[String(it.sku).toUpperCase()] || {};
      const itemId = wmDigits(it.itemId) || wmIds[String(it.sku).toUpperCase()] || '';
      const b = pricing.breakFor(breaksFile.breaks, { sku: it.sku, lwSku: inv.sku, itemId }, day);
      r.wm.push({
        sku: it.sku, itemId, price: it.price, buyBox: it.bbPrice, winRate: it.winRate,
        strategy: it.strategy || m.strategy || '', min: it.min ?? m.min ?? null, max: it.max ?? m.max ?? null,
        promo: it.promo || '',
        typed: ov.wm[String(it.sku).toUpperCase()] ?? null,
        brk: b ? { rate: b.rate, cap: b.cap, end: b.end, regular: b.regular } : null,
      });
    }
    // a Walmart listing linked in Linnworks that Pricing Insights didn't
    // return: asked for by SKU, else shown with what the repricer map knows.
    // With Walmart not answering at all, every linked listing is shown that
    // way (no Buy Box), never "not listed" (owner 2026-12-16, a 520: "What is
    // going on")
    {
      const missing = pricing.wmMissing(wmCat, new Set((wm.ok ? wm.items : []).map(x => String(x.sku).toUpperCase())), byId);
      if (missing.size) {
        let got = [];
        if (wm.ok) { try { got = await wmClient().insightsBySku([...missing.values()].map(m => String(m.li.sku).trim()).slice(0, 500)); } catch { /* shown from the map below */ } }
        const byK = new Map(got.map(x => [String(x.sku).toUpperCase(), x]));
        // still left out (owner 2026-12-17, S26-256GB-BLACK-INT live at
        // $749.99 showed no price): the listing's own price from Walmart's
        // item, a handful at a time; the pop-up reads walmart.com for its Buy Box
        const own = {};
        if (wm.ok) {
          const left = [...missing.entries()].filter(([k, m]) => !byK.has(k) && !(m.li.price > 0)).slice(0, 40);
          for (const [k, m] of left) {
            const c = wmOwnPrice.get(k);
            if (c && Date.now() - c.at < 30 * 60000) { if (c.price > 0) own[k] = c.price; continue; }
            try { const st = await wmClient().itemStatus(String(m.li.sku).trim()); wmOwnPrice.set(k, { at: Date.now(), price: st.price }); if (st.price > 0) own[k] = st.price; } catch { /* stays empty */ }
          }
        }
        for (const [k, { li, inv }] of missing) {
          const it = byK.get(k);
          const r = rowFor(inv);
          const m = rep[k] || {};
          const itemId = wmDigits(it && it.itemId) || wmIds[k] || wmDigits(li.channelRefId) || '';
          const b = pricing.breakFor(breaksFile.breaks, { sku: li.sku, lwSku: inv.sku, itemId }, day);
          r.wm.push({
            sku: it ? it.sku : String(li.sku).trim(), itemId, price: it ? it.price : (li.price || own[k] || null), buyBox: it ? it.bbPrice : null, winRate: it ? it.winRate : null,
            strategy: (it && it.strategy) || m.strategy || '', min: (it && it.min) ?? m.min ?? null, max: (it && it.max) ?? m.max ?? null,
            typed: ov.wm[k] ?? null, noInsights: !it, promo: (it && it.promo) || '',
            brk: b ? { rate: b.rate, cap: b.cap, end: b.end, regular: b.regular } : null,
          });
        }
      }
    }
    for (const { ch, kind, rows: list } of catalogs) {
      for (const li of list) {
        if (!li.linked || !li.linkedItemId) continue;
        const inv = byId.get(String(li.linkedItemId));
        if (!inv) continue;
        const r = rowFor(inv);
        if (r[kind]) { r[kind].more = (r[kind].more || 0) + 1; continue; } // one listing per SKU shown; the rest counted
        const k = String(inv.sku).toUpperCase();
        r[kind] = { listingSku: li.sku, refId: li.channelRefId || '', price: li.price || null, qty: li.qty, source: ch.source, subSource: ch.subSource };
        if (kind === 'ebay') { r.ebay.fee = ov.ebayFee[k] ?? null; r.ebay.ad = ov.ebayAd[k] ?? null; }
        if (kind === 'temu') r.temu.fee = ov.temu[k] ?? null;
      }
    }
    // not listed on eBay or Temu: what was typed there still counts for the
    // pop-up's suggested price (owner 2026-12-16: "still allow me to play
    // around with the commissions and shipping price ... and the ads for ebay")
    for (const r of rows.values()) {
      const k = String(r.sku).toUpperCase();
      r.noList = {};
      if (!r.ebay) r.noList.ebay = { fee: ov.ebayFee[k] ?? null, ad: ov.ebayAd[k] ?? null };
      if (!r.temu) r.noList.temu = { fee: ov.temu[k] ?? null };
    }
    // eBay / Temu feeds rarely carry a price: take Linnworks' own channel
    // price for the item (exact source + subsource, else the source's
    // default row, else the item's retail price). Read one item at a time
    // in the background and kept in pricing-lwprices.json (6 hours).
    const lwp = prRead('pricing-lwprices.json', {});
    const need = [];
    for (const r of rows.values()) {
      for (const kind of ['ebay', 'temu']) {
        const li = r[kind];
        if (!li || li.price) continue;
        const c = lwp[r.stockItemId];
        if (!c || force || Date.now() - c.at > 6 * 3600000) need.push(r.stockItemId);
        if (!c) { li.priceSrc = 'wait'; continue; }
        const same = (a, b) => String(a || '').trim().toUpperCase() === String(b || '').trim().toUpperCase();
        const hit = c.prices.find(x => same(x.source, li.source) && same(x.subSource, li.subSource)) || c.prices.find(x => same(x.source, li.source) && !String(x.subSource || '').trim());
        li.price = hit && hit.price > 0 ? Math.round(hit.price * 100) / 100 : (r.retail || null);
        li.priceSrc = hit && hit.price > 0 ? 'channel' : r.retail ? 'retail' : '';
      }
    }
    if (need.length) prFillPrices(client, [...new Set(need)]);
    // Linnworks holds no price: the cell stays empty. The last sale no longer
    // stands in (owner 2026-12-15: "I don't want it autofilling based on the
    // last sold price")
    // the price just sent stands until the catalog scan catches up
    const sent = prRead('pricing-sent.json', {});
    let stockIn = {};
    try { stockIn = db.stockInLast(); } catch { /* the sales date alone */ }
    for (const r of rows.values()) {
      for (const kind of ['ebay', 'temu']) {
        const s = sent[`${String(r.sku).toUpperCase()}|${kind}`];
        if (!r[kind] || !s) continue;
        if (Date.now() - s.at > 3 * 86400000 || (r[kind].price && Math.abs(r[kind].price - s.price) < 0.005)) continue;
        r[kind].price = s.price; r[kind].pending = true;
      }
      r.costHist = costSteps(String(r.sku).toUpperCase());
      r.priceLog = (priceLog[String(r.sku).toUpperCase()] || []).sort((a, b) => a.at - b.at).slice(-12);
      r.histFrom = histFrom;
      const sl = sales && sales[String(r.sku).toUpperCase()];
      if (sales) {
        r.weeks = { wm: pricing.weekly(sl && sl.wm, Date.now()), ebay: pricing.weekly(sl && sl.ebay, Date.now()), temu: pricing.weekly(sl && sl.temu, Date.now()) };
        const mo = (ls) => pricing.monthly(ls, Date.now(), 4, histFrom);
        r.months = { all: mo([...(sl && sl.wm) || [], ...(sl && sl.ebay) || [], ...(sl && sl.temu) || [], ...(sl && sl.other) || []]), wm: mo(sl && sl.wm), ebay: mo(sl && sl.ebay), temu: mo(sl && sl.temu) };
        const cut = Date.now() - 30 * 86400000;
        const n30 = (ls) => (ls || []).filter(l => (Date.parse(l.processedOn) || 0) >= cut).reduce((a, l) => a + (Number(l.qty) || 0), 0);
        r.sold30 = { wm: n30(sl && sl.wm), ebay: n30(sl && sl.ebay), temu: n30(sl && sl.temu), all: n30(sl && sl.wm) + n30(sl && sl.ebay) + n30(sl && sl.temu) + n30(sl && sl.other) };
        // units sold per listing over 7 / 30 / 90 days (owner 2026-12-17: sales per
        // channel SKU in the pop-up); a Walmart line names its listing by its
        // ChannelSKU, a line without one is left out; eBay and Temu carry one
        // listing each, so their channel's lines are that listing's
        const nd = (ls, d) => { const c = Date.now() - d * 86400000; return (ls || []).filter(l => (Date.parse(l.processedOn) || 0) >= c).reduce((a, l) => a + (Number(l.qty) || 0), 0); };
        const n3 = (ls) => [nd(ls, 7), nd(ls, 30), nd(ls, 90)];
        const wmBy = {};
        for (const l of (sl && sl.wm) || []) { const c = String(l.channelSku || '').toUpperCase(); if (c) (wmBy[c] = wmBy[c] || []).push(l); }
        r.soldL = { wm: Object.fromEntries(Object.entries(wmBy).map(([c, ls]) => [c, n3(ls)])), ebay: n3(sl && sl.ebay), temu: n3(sl && sl.temu) };
        // the Sales sets in All ▾ (owner 2026-12-18: Fast movers, Slow movers,
        // Leftovers): units sold over the last 7 days on every channel and the
        // newest sale; none since histFrom leaves lastSale null
        const every = [...(sl && sl.wm) || [], ...(sl && sl.ebay) || [], ...(sl && sl.temu) || [], ...(sl && sl.other) || []];
        r.sold7 = nd(every, 7);
        r.sold90 = nd(every, 90);
        const last = every.reduce((a, l) => Math.max(a, Date.parse(l.processedOn) || 0), 0);
        r.lastSale = last ? new Date(last).toISOString() : null;
        r.lastIn = stockIn[String(r.sku).toUpperCase()] || null;
      }
    }
    const list = [...rows.values()].sort((a, b) => ((b.sold30 && b.sold30.all) || 0) - ((a.sold30 && a.sold30.all) || 0) || String(a.sku).localeCompare(String(b.sku)));
    // the repricer's strategies, for Add to strategy in the pop-up (owner 2026-12-16)
    const stratList = (wm.ok ? wm.strategies || [] : []).filter(x => x && x.name);
    // the id and the rule go along (owner 2026-12-26, "i want to be able to
    // delete strategies": without the id nothing could be deleted). others =
    // listings Walmart has on a strategy that no row here shows, being unlinked
    // in Linnworks: why Walmart's count is higher than the window's
    const inRows = new Set();
    for (const r of list) for (const l of r.wm) inRows.add(String(l.sku).toUpperCase());
    const onStrat = new Map(Object.entries(rep).map(([k, m]) => [k, (m && m.strategy) || '']));
    for (const it of (wm.ok ? wm.items : [])) if (it.strategy) onStrat.set(String(it.sku).toUpperCase(), it.strategy);
    const others = {};
    for (const [k, name] of onStrat) if (name && !inRows.has(k)) (others[name.toLowerCase()] = others[name.toLowerCase()] || []).push(k);
    const strategies = stratList.map(x => ({ id: x.id || '', keys: x.keys || '', name: x.name, count: x.count || 0, enabled: x.enabled !== false, type: x.type, unit: x.unit, value: x.value, losesOpts: x.losesOpts, others: (others[x.name.toLowerCase()] || []).sort() }));
    // every Walmart listing Linnworks holds, linked or not: what Commission
    // Breaks checks a file's SKUs against (prCbLinks); empty = not read
    prLast = { at: Date.now(), rows: new Map(list.map(r => [String(r.sku).toUpperCase(), r])), strategies, wmCat: new Set(wmCat.map(li => String((li && li.sku) || '').trim().toUpperCase()).filter(Boolean)) };
    return {
      ok: true, at: new Date().toISOString(), rows: list, strategies, settings: { ...st, storeName: prSet.storeName || WM_STORE_DEFAULT, marginRules: pricing.marginRules(prSet.marginRules) }, salesPending: !sales,
      walmart: { ok: !!wm.ok, error: wm.ok ? '' : wm.error, stale: !!wm.stale, staleWhy: wm.staleWhy || '', staleStatus: wm.staleStatus || 0, partial: !!wm.partial, filled: wm.filled || 0, filledAt: wm.filledAt || null, at: wm.at || '' },
      breaks: { count: breaksFile.breaks.length, file: breaksFile.file || '', at: breaksFile.at || '' },
      incentives: prIncSets(day),
    };
  }
  // the commission breaks as they stand now, for the rows already on the
  // page: no Linnworks or Walmart read (owner 2026-12-25: a break file just
  // renamed kept its old name in All ▾, "I make changes but then I don't see
  // them anywhere"; the page used to wait for the whole price read)
  ipcMain.handle('pricing:breaksNow', () => {
    const gate = profitGate();
    if (gate) return gate;
    const day = prDay(new Date());
    const bk = prBreaks();
    const brk = {};
    for (const r of prLast ? prLast.rows.values() : []) {
      for (const l of r.wm || []) {
        const b = pricing.breakFor(bk.breaks, { sku: l.sku, lwSku: r.sku, itemId: l.itemId || '' }, day);
        l.brk = b ? { rate: b.rate, cap: b.cap, end: b.end, regular: b.regular } : null;
        if (l.brk) brk[String(l.sku).toUpperCase()] = l.brk;
      }
    }
    return { ok: true, brk, incentives: prIncSets(day), breaks: { count: bk.breaks.length, file: bk.file || '', at: bk.at || '' } };
  });
  ipcMain.handle('pricing:list', async (_e, { force } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    try { return await buildPricingList(force); } catch (e) { return { ok: false, error: e.message }; }
  });
  // Check Buy Box (owner 2026-12-12): Pricing Insights again for every
  // Walmart listing, without Linnworks; the page lays the new Buy Box,
  // price and min / max over its rows. Send reads them from prLast, so
  // they go there too.
  // skus: only those Walmart listings (owner 2026-12-12: "a buy box check
  // for certain items, not everything"), asked 100 at a time by SKU
  ipcMain.handle('pricing:wmCheck', async (_e, { skus } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (!wmKeys()) return { ok: false, error: 'Walmart is not connected (Settings › Shipping).' };
    let wm;
    if (Array.isArray(skus) && skus.length) {
      try {
        const c = wmClient();
        const got = await c.insightsBySku([...new Set(skus.map(String))].slice(0, 2000));
        wm = { ok: true, items: got, at: new Date().toISOString(), partial: !!c.insightsPartial };
      } catch (e) {
        return { ok: false, error: e.message };
      }
    } else wm = await wmPricingRead();
    if (!wm.ok) return wm;
    const rep = (wmRepRead().items) || {};
    const items = wm.items.map(it => {
      const m = rep[String(it.sku).toUpperCase()] || {};
      return { sku: it.sku, price: it.price, buyBox: it.bbPrice, winRate: it.winRate, strategy: it.strategy || m.strategy || '', min: it.min ?? m.min ?? null, max: it.max ?? m.max ?? null, promo: it.promo || '' };
    });
    if (prLast) {
      const by = new Map(items.map(x => [String(x.sku).toUpperCase(), x]));
      for (const r of prLast.rows.values()) for (const l of r.wm) { const x = by.get(String(l.sku).toUpperCase()); if (x) Object.assign(l, x); }
    }
    return { ok: true, at: wm.at, stale: !!wm.stale, staleWhy: wm.staleWhy || '', partial: !!wm.partial, filled: wm.filled || 0, items };
  });
  // a commission, ad rate or shipping typed on a line (null clears it)
  // who else sells a Walmart listing (owner 2026-12-14: "use that same
  // function for Walmart to see what I am losing to. Maybe a small icon"):
  // the listing's walmart.com page read out of sight, the same read as the
  // old Walmart tab's product view (every seller's offer, the Compare all
  // sellers page when the product page names fewer). One listing, on a
  // click; never a bulk scan. Our offer is the one under our store name,
  // else the one at this listing's price.
  const WM_STORE_DEFAULT = 'HotDeals';
  // the same store under the name walmart.com shows in some places (owner 2026-12-15)
  const WM_STORE_ALIASES = ['HotDeals', 'Digital World Shop'];
  // A listing's walmart.com item number. Pricing Insights gives it for most
  // listings; for the rest (owner 2026-12-14: "Not reading some of these",
  // X230-128GB-GRAY-1) it is looked for, in this order: the commission-break
  // file (Walmart's own Item ID column), listings sent from the old Walmart
  // tab, Walmart's catalog, the Walmart listing Linnworks downloaded (its
  // channel reference is the item id), and last Walmart's search by the
  // listing's GTIN. An item number is digits only (a WPID has letters).
  // Kept in walmart-itemids.json; the catalog and Linnworks lists are read
  // again after an hour at most.
  const wmDigits = (v) => { const t = String(v == null ? '' : v).trim(); return /^\d{4,15}$/.test(t) ? t : ''; };
  async function wmItemIdFor(sku) {
    const k = String(sku || '').trim().toUpperCase();
    if (!k) return '';
    const file = 'walmart-itemids.json';
    // catAt, not at: v1.32.188-195 stamped `at` after reading a catalog
    // that carried no item numbers, which held the next read off an hour
    const load = () => { const c = prRead(file, {}); return { map: c.map || {}, catAt: c.catAt || 0, cat: c.cat || {}, lwAt: c.lwAt || 0, lw: c.lw || {} }; };
    let c = load();
    if (wmDigits(c.map[k])) return c.map[k];
    const keep = (id) => { const now = load(); now.map[k] = id; prWrite(file, now); return id; };
    const same = (v) => String(v || '').trim().toUpperCase() === k;
    // Walmart's Item report (its Item ID column), which the app already asks
    // for every 12 hours for the repricer map: every listing, ours by SKU
    const repIds = wmRepRead().itemIds || {};
    if (wmDigits(repIds[k])) return keep(wmDigits(repIds[k]));
    for (const b of prBreaks().breaks || []) if (same(b.sku) && wmDigits(b.itemId)) return keep(wmDigits(b.itemId));
    for (const f of wmReadFeeds()) for (const o of (f && f.offers) || []) if (same(o.sku) && wmDigits(o.itemId)) return keep(wmDigits(o.itemId));
    // Walmart's catalog: item id when it gives one, and the GTIN
    if (wmKeys() && Date.now() - c.catAt > 3600000) {
      const items = await wmClient().allItems().catch(() => []);
      if (items.length) {
        const cat = {};
        for (const it of items) if (it.sku) cat[String(it.sku).toUpperCase()] = { id: wmDigits(it.itemId), gtin: String(it.gtin || '') };
        c = load(); c.cat = cat; c.catAt = Date.now(); prWrite(file, c);
      }
    }
    const hit = c.cat[k] || {};
    if (hit.id) return keep(hit.id);
    // the Walmart listing Linnworks downloaded
    if (Date.now() - c.lwAt > 3600000) {
      try {
        const client = new LinnworksClient(config.load().linnworks);
        const lw = {};
        for (const ch of (await client.getMappingChannels()).filter(x => /walmart/i.test(x.source))) {
          const key = `${ch.id}|${ch.source}|${ch.subSource}`;
          const m = mappingCache.get(key);
          let items = m && Date.now() - m.at < 10 * 60 * 1000 ? m.items : null;
          if (!items) { items = await client.getChannelItems(ch.id, ch.source, ch.subSource); mappingCache.set(key, { at: Date.now(), items }); }
          for (const it of items) { const id = wmDigits(it.channelRefId); if (it.sku && id) lw[String(it.sku).toUpperCase()] = id; }
        }
        c = load(); c.lw = lw; c.lwAt = Date.now(); prWrite(file, c);
      } catch { /* Linnworks not reachable: the GTIN search below */ }
    }
    if (c.lw[k]) return keep(c.lw[k]);
    // Walmart's search by the listing's GTIN / UPC
    if (hit.gtin && wmKeys()) {
      const found = await wmClient().lookupUpc(hit.gtin).catch(() => null);
      if (found && wmDigits(found.itemId)) return keep(wmDigits(found.itemId));
    }
    return '';
  }
  // right-click a Walmart listing in a Pricing pop-up (owner 2026-12-15:
  // "open on walmart, open on Seller center"): its walmart.com page by item
  // number (looked up by SKU like the sellers read), or Seller Center's
  // catalog filtered to the SKU (the listing link template), in the browser
  ipcMain.handle('pricing:wmOpen', async (_e, { sku, itemId, where } = {}) => {
    const k = String(sku || '').trim();
    if (!k) return { ok: false, error: 'No SKU.' };
    let url = '';
    if (where === 'sc') {
      const tpl = String((config.load().listingUrlTemplates || {}).walmart || '').trim();
      if (!/^https:\/\//i.test(tpl)) return { ok: false, error: 'No Seller Center link set.' };
      url = tpl.replaceAll('{sku}', encodeURIComponent(k));
    } else {
      let id = wmDigits(itemId);
      if (!id) { try { id = await wmItemIdFor(k); } catch { id = ''; } }
      if (!id) return { ok: false, error: `No Walmart item number found for ${k}.` };
      url = `https://www.walmart.com/ip/${encodeURIComponent(id)}`;
    }
    shell.openExternal(url).catch(() => {});
    return { ok: true, url };
  });
  ipcMain.handle('pricing:sellers', async (_e, { sku, itemId } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const step = (s, n) => wmSend('pricing:sellersStep', { sku: String(sku || '').toUpperCase(), step: s, n });
      step('find');
      const id = wmDigits(itemId) || await wmItemIdFor(sku);
      if (!id) {
        // an Item report made before the app kept its Item ID column: ask
        // Walmart for a new one now (it takes 15-45 minutes)
        const st = wmRepRead();
        if (!st.itemIds && !st.requestId && wmKeys()) wmRepricerReport(true).catch(() => {});
        if (!st.itemIds || st.requestId) return { ok: false, error: "Walmart is making its item report, which has this listing's item number. Try again in about 30 minutes." };
        return { ok: false, error: "Walmart's item report doesn't list this SKU. Is the listing still on Walmart?" };
      }
      // read the way Walmart Listing Browser reads it (src/main/wmsellers.js)
      const r = await wmSellers.readSellers(id, wmSiteSession(), step);
      if (!r.ok) return r;
      step('done', r.offers.length);
      const low = (x) => String(x || '').trim().toLowerCase();
      const tot = (o) => o.price + (o.shipping || 0);
      const offers = r.offers.map(o => ({ seller: o.seller, price: o.price, ship: o.shipping ?? null, shipNote: o.shipNote || '', condition: o.condition || '', wfs: !!o.wfs }));
      // the Buy Box: the seller the page's buy box names, at its price if it has several offers
      const bbName = low(r.buyBoxSeller);
      const named = offers.filter(o => bbName && low(o.seller) === bbName);
      const bb = named.find(o => r.price && Math.abs(o.price - r.price) < 0.005) || named[0] || null;
      if (bb) bb.buyBox = true;
      // ours: the store names under Pricing settings (Walmart Listing
      // Browser's "my store" is HotDeals), several split by commas
      // Digital World Shop and HotDeals are the same store (owner 2026-12-15:
      // "digitalworldshop and hotdeals is the same"): walmart.com names it
      // one way in the buy box and the other in the sellers list, so both
      // always count as ours
      const stores = [...new Set([...String(prSettings(cfg).storeName || WM_STORE_DEFAULT).split(','), ...WM_STORE_ALIASES].map(low).filter(Boolean))];
      const flat = (x) => low(x).replace(/[^a-z0-9]/g, '');
      const storeKeys = new Set(stores.map(flat));
      for (const o of offers) o.you = storeKeys.has(flat(o.seller));
      // our one offer read twice under its two names: keep one line, the one
      // with more on it (WFS, shipping), named as the sellers list names it
      for (let i = 0; i < offers.length; i++) {
        const a = offers[i];
        if (!a || !a.you) continue;
        for (let j = i + 1; j < offers.length; j++) {
          const b = offers[j];
          if (!b || !b.you || Math.abs(a.price - b.price) >= 0.005) continue;
          const score = (o) => (o.wfs ? 2 : 0) + (o.ship != null || o.shipNote ? 1 : 0) + (o.condition ? 1 : 0);
          const keep = score(b) > score(a) ? b : a, drop = keep === a ? b : a;
          keep.buyBox = !!(keep.buyBox || drop.buyBox);
          keep.wfs = !!(keep.wfs || drop.wfs);
          if (keep.ship == null) keep.ship = drop.ship;
          if (!keep.shipNote) keep.shipNote = drop.shipNote;
          if (!keep.condition) keep.condition = drop.condition;
          offers[keep === a ? j : i] = null;
          if (keep === b) break;
        }
      }
      for (let i = offers.length - 1; i >= 0; i--) if (!offers[i]) offers.splice(i, 1);
      offers.sort((a, b) => tot(a) - tot(b) || (b.buyBox ? 1 : 0) - (a.buyBox ? 1 : 0));
      return { ok: true, itemId: id, sku, at: new Date().toISOString(), buyBoxSeller: r.buyBoxSeller, price: r.price, offers, why: r.why };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // the live walmart.com page of one listing, in a window of its own beside
  // the app (owner 2026-12-15 picked "Its own window" after the split pane
  // inside the pop-up kept looking cramped). Desktop walmart.com in the same
  // walmart.com session as the app's other views, so a "robot or human"
  // check passed once holds; one window, reused, where the owner last left it.
  let wmLiveWin = null;
  function wmLiveOpen(url, sku) {
    const title = `walmart.com · ${sku || ''}`.replace(/ · $/, '');
    if (wmLiveWin && !wmLiveWin.isDestroyed()) {
      wmLiveWin.webContents.loadURL(url).catch(() => {});
      wmLiveWin.setTitle(title);
      if (wmLiveWin.isMinimized()) wmLiveWin.restore();
      wmLiveWin.show(); wmLiveWin.focus();
      return;
    }
    wmSiteSession();
    const saved = prRead('walmart-live-window.json', null);
    const onScreen = (b) => b && screen.getAllDisplays().some(d => { const a = d.workArea; return b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y < a.y + a.height - 80 && b.y + b.height > a.y; });
    let bounds = onScreen(saved) ? saved : null;
    if (!bounds) {
      const a = screen.getDisplayMatching(win ? win.getBounds() : { x: 0, y: 0, width: 1, height: 1 }).workArea;
      const w = Math.min(1180, Math.round(a.width * 0.6)), h = Math.min(1000, a.height);
      bounds = { x: a.x + a.width - w, y: a.y, width: w, height: h };
    }
    wmLiveWin = new BrowserWindow({
      ...bounds, minWidth: 420, minHeight: 400, title, autoHideMenuBar: true, backgroundColor: '#ffffff', show: false,
      webPreferences: { partition: WM_SITE_PARTITION, contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
    });
    wmLiveWin.setMenuBarVisibility(false);
    const wc = wmLiveWin.webContents;
    wc.on('page-title-updated', (e) => e.preventDefault()); // keep "walmart.com · SKU"
    wc.on('will-navigate', (e, u) => {
      if (wmSiteOk(u)) return;
      e.preventDefault();
      if (/^https?:\/\//i.test(u)) shell.openExternal(u).catch(() => {});
    });
    wc.setWindowOpenHandler(({ url: u }) => {
      if (wmSiteOk(u)) wc.loadURL(u).catch(() => {});
      else if (/^https?:\/\//i.test(u)) shell.openExternal(u).catch(() => {});
      return { action: 'deny' };
    });
    wmLiveWin.once('ready-to-show', () => { if (wmLiveWin && !wmLiveWin.isDestroyed()) wmLiveWin.show(); });
    setTimeout(() => { if (wmLiveWin && !wmLiveWin.isDestroyed() && !wmLiveWin.isVisible()) wmLiveWin.show(); }, 1500);
    wmLiveWin.on('close', () => { try { if (!wmLiveWin.isMinimized() && !wmLiveWin.isFullScreen()) prWrite('walmart-live-window.json', wmLiveWin.getNormalBounds()); } catch { /* gone */ } });
    wmLiveWin.on('closed', () => { wmLiveWin = null; });
    if (win && !win.isDestroyed()) win.once('closed', () => { if (wmLiveWin && !wmLiveWin.isDestroyed()) wmLiveWin.close(); }); // goes with the app
    wc.loadURL(url).catch(() => {}); // a slow sub-resource is no failure
  }
  ipcMain.handle('pricing:live', async (_e, { sku, itemId } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const id = wmDigits(itemId) || await wmItemIdFor(sku);
      if (!id) return { ok: false, error: "No Walmart item number for this listing yet. Walmart's item report has it; try again in about 30 minutes." };
      const url = `${WM_SITE}/ip/${id}`;
      wmLiveOpen(url, sku);
      return { ok: true, itemId: id, url };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('pricing:override', (_e, { kind, key, value } = {}) => {
    if (!['wm', 'ebayFee', 'ebayAd', 'temu', 'ship', 'margin'].includes(kind) || !key) return { ok: false, error: 'Nothing to change.' };
    const o = prOverrides();
    const k = String(key).toUpperCase();
    const v = value === null || value === '' ? null : Number(value);
    if (v !== null && (!Number.isFinite(v) || v < 0 || (kind !== 'ship' && v > (kind === 'margin' ? 90 : 60)))) return { ok: false, error: kind === 'ship' ? 'Type a shipping cost of 0 or more.' : kind === 'margin' ? 'Type a margin from 0 to 90%.' : 'Type a percent from 0 to 60.' };
    const next = v === null ? null : Math.round(v * 100) / 100;
    const was = o[kind][k] ?? null;
    if (was === next) return { ok: true };
    // a Walmart listing's line names its Linnworks SKU in History. prLast.rows
    // is a Map: calling .find on it threw, so from v1.32.221 to v1.32.223 no
    // typed Walmart commission saved (no CB tag, Profit stayed at the default)
    const row = kind === 'wm' && prLast && prLast.rows ? [...prLast.rows.values()].find(r => (r.wm || []).some(l => String(l.sku).toUpperCase() === k)) : null;
    prsPut([{ t: 'ov', kind, key: k, value: next, was, ...(row ? { sku: row.sku } : {}) }]);
    return { ok: true };
  });
  // the cost is the shop's one cost per SKU (the Stock sheet's), shared
  ipcMain.handle('pricing:cost', (_e, { sku, cost } = {}) => {
    const v = Number(cost);
    if (!sku || !Number.isFinite(v) || v < 0) return { ok: false, error: 'Type a cost of 0 or more.' };
    const cfg = config.load();
    const c0 = db.costsAll()[String(sku).toUpperCase()];
    const from = c0 ? Math.round((Number(c0.cost) || 0) * 100) / 100 : 0;
    const n = Math.round(v * 100) / 100;
    costPut(String(sku), n, String(cfg.returnsReceivedBy || '').trim(), 'pricing');
    // a COST line in the SKU's stock history, like the Stock page's Cost
    // column and Recovery › Profit write (owner 2026-12-16: "like on the
    // stock tab, and i search the item, i can see it in the history")
    if (from !== n) {
      try {
        recordStockRows([{
          sku: String(sku), locationId: (cfg.linnworks && cfg.linnworks.locationId) || '', delta: 0, levelAfter: null,
          reason: 'cost', changeSource: 'Capture Station cost', ref: '', note: 'Pricing',
          computer: stockLogComputer(), by: '', data: { from, to: n },
        }]);
      } catch { /* the cost itself is saved; only the history line is missing */ }
    }
    return { ok: true };
  });
  ipcMain.handle('pricing:settings', (_e, values = {}) => {
    const cfg = config.load();
    const cur = prSettings(cfg);
    const next = { ...cur };
    if ('storeName' in values) next.storeName = String(values.storeName || '').trim().slice(0, 80);
    // ⋯ › Margins (owner 2026-12-17: "10% for ALL, 20% for ____"): one rule
    // per item set, a margin per marketplace, the lower rule wins
    if ('marginRules' in values) next.marginRules = pricing.marginRules(values.marginRules);
    for (const k of Object.keys(pricing.DEFAULTS)) {
      if (!(k in values)) continue;
      const v = Number(values[k]);
      if (Number.isFinite(v) && v >= 0) next[k] = Math.round(v * 100) / 100;
    }
    // one step per setting that changed, shared with every computer
    const eff = (o, k) => (k === 'storeName' ? String(o[k] || '') : (o[k] ?? pricing.settings(o)[k]));
    const steps = [];
    for (const k of ['storeName', ...Object.keys(pricing.DEFAULTS)]) if (String(eff(next, k)) !== String(eff(cur, k))) steps.push({ t: 'set', key: k, value: next[k], was: eff(cur, k) });
    const mr = (o) => pricing.marginRules(o.marginRules);
    if (JSON.stringify(mr(next)) !== JSON.stringify(mr(cur))) steps.push({ t: 'set', key: 'marginRules', value: mr(next), was: mr(cur) });
    prsPut(steps);
    config.save({ pricing: next });
    return { ok: true, settings: { ...pricing.settings(next), storeName: next.storeName || WM_STORE_DEFAULT, marginRules: mr(next) } };
  });
  // Walmart's commission-break status file (CSV or Excel), kept in the data
  // folder; each Walmart listing's commission follows it while it runs
  ipcMain.handle('pricing:importBreaks', async () => {
    const pick = await dialog.showOpenDialog(win, { title: 'Commission-break list', properties: ['openFile'], filters: [{ name: 'Excel or CSV', extensions: ['xlsx', 'csv'] }] });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    try {
      const sheets = require('./shipfile.js').fileSheets(pick.filePaths[0]);
      let best = null;
      for (const rows of sheets) { const r = pricing.parseBreaks(rows); if (!r.error && (!best || r.breaks.length > best.breaks.length)) best = r; }
      if (!best) return { ok: false, error: pricing.parseBreaks(sheets[0] || []).error };
      const fname = path.basename(pick.filePaths[0]);
      const rec = { breaks: best.breaks.map(b => ({ ...b, src: fname })), file: fname, at: new Date().toISOString() };
      prsPut([{ t: 'breaks', breaks: rec.breaks, file: rec.file, count: rec.breaks.length }]);
      const day = prDay(new Date());
      return { ok: true, count: rec.breaks.length, running: rec.breaks.filter(b => pricing.breakFor([b], b, day)).length, skipped: best.skipped, file: rec.file };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Pricing filters: saved SKU lists (owner 2026-12-12: "create filters …
  // an incentives list … that I need buy box information for"). Kept per
  // computer in pricing-lists.json; SKUs are Linnworks or Walmart SKUs.
  // Shared between computers since 2026-12-15 (prshare.js); every step is
  // in History.
  const prLists = () => ({ lists: prsState().lists });
  ipcMain.handle('pricing:lists', () => ({ ok: true, lists: prLists().lists }));
  ipcMain.handle('pricing:listSave', (_e, { id, name, skus, lockCb, file } = {}) => {
    const nm = String(name || '').trim().slice(0, 60);
    const list = [...new Set((skus || []).map(x => String(x || '').trim().toUpperCase()).filter(Boolean))];
    if (!nm) return { ok: false, error: 'Give the list a name.' };
    if (!list.length) return { ok: false, error: 'Add at least one SKU.' };
    const old = id && prLists().lists.find(l => l.id === id);
    if (id && !old) return { ok: false, error: 'That list was deleted on another computer.' };
    const nid = old ? old.id : `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    prsPut(prshare.listSteps(old, { id: nid, name: nm, skus: list, lockCb: !!lockCb, cb: {}, file: file ? String(file).slice(0, 120) : undefined }));
    return { ok: true, lists: prLists().lists, id: nid };
  });
  // a list with "Lock CB prices to this list" keeps its own commission per
  // Walmart listing (owner 2026-12-15: "in this view, when I change CBS its
  // only for this view"). Only the Pricing sums read it; Walmart has one
  // real max, and Send still moves that.
  ipcMain.handle('pricing:listCb', (_e, { id, key, value } = {}) => {
    const l = prLists().lists.find(x => x.id === id);
    if (!l || !l.lockCb) return { ok: false, error: 'That list does not keep its own CBs.' };
    const k = String(key || '').trim().toUpperCase();
    if (!k) return { ok: false, error: 'No listing.' };
    const n = Number(value);
    const next = value == null || value === '' ? null : Math.round(n * 100) / 100;
    if (next != null && (!Number.isFinite(n) || n < 0 || n > 50)) return { ok: false, error: 'Type a commission between 0 and 50%.' };
    const was = l.cb && k in l.cb ? l.cb[k] : null;
    if (was !== next) prsPut([{ t: 'lcb', id: l.id, key: k, value: next, was }]);
    return { ok: true, lists: prLists().lists };
  });
  ipcMain.handle('pricing:listDelete', (_e, { id } = {}) => {
    if (prLists().lists.some(l => l.id === id)) prsPut([{ t: 'ldel', id }]);
    return { ok: true, lists: prLists().lists };
  });
  // SKUs ticked off a list (owner: "removing something from a list")
  ipcMain.handle('pricing:listRemove', (_e, { id, skus } = {}) => {
    const l = prLists().lists.find(x => x.id === id);
    if (!l) return { ok: false, error: 'That list was deleted on another computer.' };
    const rm = new Set((skus || []).map(x => String(x || '').trim().toUpperCase()));
    const gone = l.skus.filter(x => rm.has(x));
    if (gone.length) prsPut([{ t: 'lrm', id: l.id, skus: gone }]);
    return { ok: true, lists: prLists().lists };
  });
  // named filters (were per computer in the page's localStorage)
  ipcMain.handle('pricing:filters', () => ({ ok: true, filters: prsState().filters }));
  ipcMain.handle('pricing:filtersPut', (_e, { filters } = {}) => {
    const clean = (Array.isArray(filters) ? filters : []).filter(f => f && f.id && String(f.name || '').trim()).map(f => ({ id: String(f.id), name: String(f.name).trim().slice(0, 60), rules: Array.isArray(f.rules) ? f.rules : [] }));
    prsPut(prshare.filterSteps(prsState().filters, clean));
    return { ok: true, filters: prsState().filters };
  });
  // View (rows, text, pictures, zoom), shared too (owner: "literally everything")
  const PR_VIEW_OK = { rows: ['compact', 'normal', 'roomy'], text: ['s', 'm', 'l'], pics: ['on', 'off'], nums: ['bold', 'plain'], days: ['7', '30', '90'] };
  // the pop-up's hidden columns, a comma list (owner 2026-12-17)
  const PR_COL_KEYS = ['price', 'bb', 'min', 'max', 'sug', 'ads', 'com', 'sold', 'pft'];
  ipcMain.handle('pricing:view', () => ({ ok: true, view: prsState().view }));
  ipcMain.handle('pricing:viewSet', (_e, { key, value } = {}) => {
    const ok = key === 'zoom' ? Number(value) >= 0.7 && Number(value) <= 1.5
      : key === 'hide' ? typeof value === 'string' && value.split(',').filter(Boolean).every(c => PR_COL_KEYS.includes(c))
      : (PR_VIEW_OK[key] || []).includes(value);
    if (!ok) return { ok: false, error: 'Not a view choice.' };
    const v = key === 'zoom' ? Math.round(Number(value) * 10) / 10 : value;
    const cur = prsState().view;
    if (cur[key] !== v) prsPut([{ t: 'view', key, value: v, was: cur[key] ?? null }]);
    return { ok: true, view: prsState().view };
  });
  // what the page had in localStorage before sharing (named filters, view)
  // joins once, as a seed
  ipcMain.handle('pricing:shareSeed', (_e, { filters, view } = {}) => {
    const done = prsSeeded();
    if (done.page) return { ok: true };
    const steps = [];
    const have = prsState().filters;
    for (const f of Array.isArray(filters) ? filters : []) if (f && f.id && f.name && !have.some(h => h.name === f.name && JSON.stringify(h.rules) === JSON.stringify(f.rules))) steps.push({ t: 'fput', id: String(f.id), name: String(f.name).slice(0, 60), rules: Array.isArray(f.rules) ? f.rules : [] });
    for (const [k, v] of Object.entries(view || {})) if (k === 'zoom' ? Number(v) >= 0.7 && Number(v) <= 1.5 : (PR_VIEW_OK[k] || []).includes(v)) steps.push({ t: 'view', key: k, value: k === 'zoom' ? Number(v) : v });
    for (const st of steps) prsPut([st], { seed: true, at: PRS_SEED_AT });
    prWrite('pricing-share-seeded.json', { ...prsSeeded(), page: true });
    return { ok: true, filters: prsState().filters, view: prsState().view };
  });
  // the page asks every half minute whether another computer changed
  // something; n counts every other computer's steps read so far
  ipcMain.handle('pricing:shareRev', () => {
    const me = prStation();
    let n = 0, ov = 0, heavy = 0;
    for (const e of prsAll()) {
      if (!e.station || e.station === me) continue;
      n++;
      if (e.t === 'ov') ov++;
      if (e.t === 'set' || e.t === 'breaks' || e.t === 'dput' || e.t === 'ddel') heavy++;
    }
    return { ok: true, n, ov, heavy };
  });
  // what another computer pushed to a marketplace since `since` (owner
  // 2026-12-17: "so the other computers that are also working on the pricing
  // page can see what I am pushing", a small notification bottom right)
  ipcMain.handle('pricing:pushes', (_e, since) => {
    const me = prStation();
    const t0 = Date.parse(since || '') || 0;
    const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
    const out = [];
    for (const e of prLogAll()) {
      const at = Date.parse(e.at || '') || 0;
      if (at <= t0 || e.dry || !e.station || e.station === me) continue;
      out.push({ at: e.at, station: e.station, by: e.by || '', where: e.where || '', field: e.field || 'price', sku: String(e.sku || '').toUpperCase(), listing: String(e.listing || '').toUpperCase(), strategy: e.strategy || '', was: e.field === 'strategy' || e.field === 'repricer' ? e.was || null : num(e.was), now: e.field === 'strategy' ? (e.now == null ? e.strategy || '' : e.now) : e.field === 'repricer' ? e.now || null : num(e.now) });
    }
    out.sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0));
    return { ok: true, me, entries: out.slice(-200) };
  });
  // Prepare listing (listhand.js): an item that isn't on eBay or Temu opens
  // in Claude, in the owner's listing folder. The folder is picked once per
  // computer and never read from here.
  const listingFolderPick = async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, { title: 'Your Claude listing folder', message: 'Choose your Claude listing folder', buttonLabel: 'Use this folder', properties: ['openDirectory'] });
    if (!canceled && filePaths[0]) config.save({ listingFolder: filePaths[0] });
    return canceled ? '' : filePaths[0] || '';
  };
  // Windows opens no link over 2,081 characters (Electron's openExternal): there
  // a longer message goes on the clipboard and the chat opens empty
  const listingOpen = async (folder, text) => {
    let url = listhand.link(folder, text);
    const paste = process.platform === 'win32' && url.length > 2000;
    if (paste) { lastClipboardText = text; clipboard.writeText(text); url = listhand.link(folder, ''); }
    try { await shell.openExternal(url); } catch { return { ok: false, error: 'The Claude app could not be opened on this computer.' }; }
    return { ok: true, paste };
  };
  ipcMain.handle('listing:folder', async () => { await listingFolderPick(); return { ok: true, folder: config.load().listingFolder || '' }; });
  ipcMain.handle('listing:prepare', async (_e, { sku, kind, price, prices } = {}) => {
    const gate = profitGate(); if (gate) return gate;
    if (kind !== 'wm' && !listhand.NAME[kind]) return { ok: false, error: 'Unknown marketplace.' };
    const row = prLast && prLast.rows.get(String(sku || '').trim().toUpperCase());
    if (!row) return { ok: false, error: 'Refresh Pricing, then try again.' };
    // Walmart: nothing to copy from, so only the SKU goes along
    if (kind === 'wm') {
      if (row.wm.length) return { ok: false, error: `${row.sku} is already on Walmart.` };
      const dir = config.load().listingFolder || await listingFolderPick();
      return dir ? listingOpen(dir, listhand.walmart({ sku: row.sku })) : { ok: false, canceled: true };
    }
    if (row[kind]) return { ok: false, error: `${row.sku} is already on ${listhand.NAME[kind]}.` };
    if (!listhand.condition(row.sku)) return { ok: false, error: 'Scrap is not listed.' };
    // the Walmart pages Claude picks its reference from, the plainest first
    const refs = [];
    for (const l of listhand.plainest(row.wm, row.sku).slice(0, 8)) {
      let id = wmDigits(l.itemId);
      if (!id) { try { id = await wmItemIdFor(l.sku); } catch { id = ''; } }
      if (id && !refs.some(x => x.itemId === id)) refs.push({ wmSku: l.sku, itemId: id });
    }
    const wm = refs[0];
    if (!wm && row.wm.length) return { ok: false, error: `No Walmart item number found for ${row.sku}.` };
    const folder = config.load().listingFolder || await listingFolderPick();
    if (!folder) return { ok: false, canceled: true };
    // the page works out each variant's suggested price; which ones there are is read here
    const others = listhand.variants(prLast.rows.values(), row.sku, kind).slice(0, 30).map((r) => {
      const ls = listhand.plainest(r.wm, r.sku), l = ls.find(x => wmDigits(x.itemId)) || ls[0];
      return { sku: r.sku, wmSku: l ? l.sku : '', itemId: l ? wmDigits(l.itemId) : '', price: Number((prices || {})[String(r.sku).toUpperCase()]) || 0 };
    });
    const text = listhand.message({ sku: row.sku, kind, ...wm, refs, price: Number(price) || 0, others });
    return listingOpen(folder, text);
  });
  listingboard.configure({ userData: app.getPath('userData') });
  listingdrafts.configure({ userData: app.getPath('userData') });
  const listingBoardFolder = () => String((config.load().returnsSync || {}).folder || '').trim();
  const listingStation = () => String((config.load().returnsSync || {}).station || '').trim() || 'THIS-PC';
  const grokCfg = (over) => {
    syncGrokBotDrive({ write: false });
    const saved = config.load().grokBot || {};
    return {
      webhookUrl: String((over && over.webhookUrl) || saved.webhookUrl || '').trim(),
      webhookKey: String((over && over.webhookKey) || saved.webhookKey || '').trim(),
    };
  };

  ipcMain.handle('listingBoard:get', () => {
    const gate = profitGate(); if (gate) return gate;
    syncGrokBotDrive({ write: false });
    return listingboard.read(listingBoardFolder());
  });
  ipcMain.handle('listingBoard:send', async (_e, { marketplace, skus } = {}) => {
    const gate = profitGate(); if (gate) return gate;
    const mk = marketplace === 'wm' ? 'walmart' : marketplace;
    if (!['walmart', 'ebay', 'temu'].includes(mk)) return { ok: false, error: 'Unknown marketplace.' };
    const rows = (skus || []).map((s) => ({
      sku: String((s && s.sku) || '').trim(),
      stock: Number(s && s.stock) || 0,
      cost: Number(s && s.cost) || 0,
    })).filter((s) => s.sku);
    if (!rows.length) return { ok: false, error: 'Pick at least one SKU.' };
    const cfg = grokCfg();
    const why = grokbot.missing(cfg);
    if (why) return { ok: false, error: why, needSettings: true };
    const jobId = require('node:crypto').randomUUID();
    const station = listingStation();
    const requestedAt = new Date().toISOString();
    const job = {
      jobId, marketplace: mk, title: listingboard.defaultTitle(mk, rows),
      status: 'working', step: 1, statusText: 'Sent to Grok Bot. Waiting for a draft.',
      skus: rows, station, requestedAt, updatedAt: requestedAt,
      messages: [{ id: `${jobId}-sent`, role: 'bot', text: 'Sent to Grok Bot. Waiting for a draft.', at: requestedAt }],
    };
    listingboard.upsert(listingBoardFolder(), job);
    const posted = await grokbot.post(cfg, grokbot.listBody({ jobId, marketplace: mk, station, skus: rows }));
    if (!posted.ok) {
      listingboard.addMessage(listingBoardFolder(), jobId, { role: 'bot', text: posted.error, at: new Date().toISOString() });
      listingboard.patch(listingBoardFolder(), jobId, { status: 'error', waiting: false, statusText: posted.error });
      return { ...posted, jobId, board: listingboard.read(listingBoardFolder()) };
    }
    return { ok: true, jobId, board: listingboard.read(listingBoardFolder()) };
  });
  ipcMain.handle('listingBoard:reply', async (_e, { jobId, action, message } = {}) => {
    const gate = profitGate(); if (gate) return gate;
    const id = String(jobId || '').trim();
    if (!id) return { ok: false, error: 'That listing job is missing.' };
    const cfg = grokCfg();
    const why = grokbot.missing(cfg);
    if (why) return { ok: false, error: why, needSettings: true };
    const act = action === 'approve' ? 'approve' : 'reply';
    const text = String(message || '').trim() || (act === 'approve' ? 'Approved' : '');
    if (act === 'reply' && !text) return { ok: false, error: 'Type a reply first.' };
    const station = listingStation();
    const at = new Date().toISOString();
    listingboard.addMessage(listingBoardFolder(), id, {
      id: `${id}-${at}`, role: 'user', text, at, station,
    });
    listingboard.patch(listingBoardFolder(), id, { waiting: true, statusText: 'Grok Bot is checking...' });
    const posted = await grokbot.post(cfg, grokbot.replyBody({ jobId: id, action: act, message: text, station }));
    if (!posted.ok) {
      listingboard.addMessage(listingBoardFolder(), id, { role: 'bot', text: posted.error, at: new Date().toISOString() });
      listingboard.patch(listingBoardFolder(), id, { status: 'error', waiting: false, statusText: posted.error });
      return { ...posted, board: listingboard.read(listingBoardFolder()) };
    }
    return { ok: true, board: listingboard.read(listingBoardFolder()) };
  });
  ipcMain.handle('listingBoard:openFile', async (_e, { jobId } = {}) => {
    const gate = profitGate(); if (gate) return gate;
    const job = listingboard.read(listingBoardFolder()).jobs.find((j) => j.jobId === String(jobId || '').trim());
    if (!job) return { ok: false, error: 'That listing job is gone.' };
    const hit = await listingdrafts.resolveLocal(listingBoardFolder(), job);
    if (!hit.ok) return hit;
    const err = await shell.openPath(hit.path);
    return err ? { ok: false, error: err } : { ok: true, path: hit.path };
  });
  ipcMain.handle('listingBoard:showFile', async (_e, { jobId } = {}) => {
    const gate = profitGate(); if (gate) return gate;
    const job = listingboard.read(listingBoardFolder()).jobs.find((j) => j.jobId === String(jobId || '').trim());
    if (!job) return { ok: false, error: 'That listing job is gone.' };
    const hit = await listingdrafts.resolveLocal(listingBoardFolder(), job);
    if (!hit.ok) return hit;
    shell.showItemInFolder(hit.path);
    return { ok: true, path: hit.path };
  });
  ipcMain.handle('grokBot:test', async (_e, over = {}) => {
    const cfg = grokCfg(over);
    const why = grokbot.missing(cfg);
    if (why) return { ok: false, error: why };
    const posted = await grokbot.post(cfg, grokbot.pingBody(listingStation()));
    const gb = config.load().grokBot || {};
    return { ...posted, station: listingStation(), synced: !!(gb.syncDrive && listingBoardFolder()) };
  });
  ipcMain.handle('grokBot:ready', () => {
    const cfg = grokCfg();
    return { ok: true, ready: !grokbot.missing(cfg) };
  });

  // ⋯ › Not listed yet: the picked items as one chat
  ipcMain.handle('listing:bulk', async (_e, { kind, items } = {}) => {
    const gate = profitGate(); if (gate) return gate;
    if (kind !== 'wm' && !listhand.NAME[kind]) return { ok: false, error: 'Unknown marketplace.' };
    const picked = [];
    for (const it of (items || []).slice(0, 40)) {
      const row = prLast && prLast.rows.get(String(it.sku || '').trim().toUpperCase());
      // gone from Pricing, listed since, or scrap
      // (Walmart takes scrap too, as Pre-Owned: Fair)
      if (!row || (kind === 'wm' ? row.wm.length : row[kind] || !listhand.condition(row.sku))) continue;
      picked.push({ row, price: Number(it.price) || 0 });
    }
    if (!picked.length) return { ok: false, error: 'Refresh Pricing, then try again.' };
    const folder = config.load().listingFolder || await listingFolderPick();
    if (!folder) return { ok: false, canceled: true };
    if (kind === 'wm') {
      const items = picked.map(({ row }) => ({ sku: row.sku }));
      const res = await listingOpen(folder, listhand.walmartBulk({ items }));
      return res.ok ? { ...res, sent: items.map(o => o.sku) } : res;
    }
    const out = [];
    for (const { row, price } of picked) {
      const ls = listhand.plainest(row.wm, row.sku), refs = [];
      for (const l of ls) { const id = wmDigits(l.itemId); if (id && !refs.some(x => x.itemId === id)) refs.push({ wmSku: l.sku, itemId: id }); }
      if (!refs.length && ls.length) { let id = ''; try { id = await wmItemIdFor(ls[0].sku); } catch { id = ''; } refs.push({ wmSku: ls[0].sku, itemId: id || '' }); }
      out.push({ sku: row.sku, ...refs[0], refs, price });
    }
    const res = await listingOpen(folder, listhand.bulk({ kind, items: out }));
    return res.ok ? { ...res, sent: out.map(o => o.sku) } : res;
  });
  ipcMain.handle('pricing:overrides', () => ({ ok: true, ov: prOverrides() }));
  // Load a list's SKUs from a spreadsheet. Walmart's commission-break status
  // file is read as-is (its Walmart SKU column, rows not rejected) and its
  // breaks join the break list too; any other sheet gives its SKU column, else
  // its first column.
  // A file dropped on the New list window comes with its path; else the
  // picker opens (only from its Choose file button, owner 2026-12-15).
  ipcMain.handle('pricing:listFile', async (_e, dropped) => {
    let file = '';
    if (typeof dropped === 'string' && dropped) {
      if (!/\.(xlsx|csv)$/i.test(dropped)) return { ok: false, error: 'Drop an Excel (.xlsx) or CSV file.' };
      if (!fs.existsSync(dropped)) return { ok: false, error: 'Could not find that file.' };
      file = dropped;
    } else {
      const pick = await dialog.showOpenDialog(win, { title: 'SKU list', properties: ['openFile'], filters: [{ name: 'Excel or CSV', extensions: ['xlsx', 'csv'] }] });
      if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
      file = pick.filePaths[0];
    }
    try {
      const name = path.basename(file).replace(/\.[^.]+$/, '');
      const sheets = require('./shipfile.js').fileSheets(file);
      let best = null;
      for (const rows of sheets) { const r = pricing.parseBreaks(rows); if (!r.error && (!best || r.breaks.length > best.breaks.length)) best = r; }
      if (best && best.breaks.length) {
        const skus = [...new Set(best.breaks.map(b => b.sku).filter(Boolean))];
        // shown in the list window and kept only on Save (pricing:breaksAdd)
        return { ok: true, name, file: path.basename(file), skus, isBreaks: true, breaks: best.breaks };
      }
      const rows = sheets.find(r => r && r.length) || [];
      const norm = (h) => String(h || '').toLowerCase().replace(/[^a-z]/g, '');
      let col = 0, start = 0;
      for (let i = 0; i < Math.min(10, rows.length); i++) {
        const h = (rows[i] || []).map(norm);
        const c = ['walmartsku', 'sku', 'sellersku', 'linnworkssku'].map(n => h.indexOf(n)).find(x => x >= 0);
        if (c != null) { col = c; start = i + 1; break; }
      }
      const skus = [...new Set(rows.slice(start).map(r => String((r || [])[col] ?? '').trim().toUpperCase()).filter(x => x && x.length <= 80))];
      if (!skus.length) return { ok: false, error: 'No SKUs found in that file.' };
      return { ok: true, name, file: path.basename(file), skus, isBreaks: false };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // the breaks a file in the list window carried, kept when the list is
  // saved: merged into the break list, the same listing + start replacing
  ipcMain.handle('pricing:breaksAdd', async (_e, { breaks, file, name: nm } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const add = (Array.isArray(breaks) ? breaks : []).filter(b => b && (b.sku || b.itemId) && Number.isFinite(Number(b.rate)));
    if (!add.length) return { ok: false, error: 'No commission breaks to add.' };
    const cur = prBreaks();
    // condition too: an item's new and open-box breaks share its Item ID
    // (read from the SKU where an older row holds none, as parseBreaks does)
    const key = (b) => `${String(b.sku || '').toUpperCase()}|${b.itemId || ''}|${b.cond || (b.sku ? pricing.wmCond('', b.sku) : '')}|${b.start || ''}`;
    const m = new Map((cur.breaks || []).map(b => [key(b), b.src ? b : { ...b, src: cur.file || 'Commission breaks' }]));
    const name = path.basename(String(file || 'list'));
    // each row keeps the file it came from (Commission Breaks lists the
    // files) and the name typed for it
    const label = String(nm || '').trim().slice(0, 80);
    for (const b of add) { const { nm: _n, ...rest } = b; m.set(key(b), { ...rest, src: name, ...(label ? { nm: label } : {}) }); }
    const merged = [...m.values()];
    prsPut([{ t: 'breaks', breaks: merged, file: [...new Set(merged.map(b => b.src))].join(' + '), count: merged.length }]);
    return { ok: true, count: add.length };
  });
  // ⋯ › Incentive + CB: the account managers' commission-break files. Walmart
  // deal files were imported here too until v1.32.255; the owner had them
  // taken out (2026-12-17: "importing the deal for promotion ... seems like
  // extra work ... The only thing worth importing is the account manager
  // approved commission break"): a listing on a promotion is locked in the
  // pop-up and its deal commission is typed by hand. Old 'dput' steps stay in
  // the shared file, unused.
  const prPickFile = async (dropped, title) => {
    if (typeof dropped === 'string' && dropped) {
      if (!/\.(xlsx|csv)$/i.test(dropped)) return { error: 'Drop an Excel (.xlsx) or CSV file.' };
      if (!fs.existsSync(dropped)) return { error: 'Could not find that file.' };
      return { file: dropped };
    }
    const pick = await dialog.showOpenDialog(win, { title, properties: ['openFile'], filters: [{ name: 'Excel or CSV', extensions: ['xlsx', 'csv'] }] });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    return { file: pick.filePaths[0] };
  };
  // the break file each row came from; rows from before v1.32.251 carry
  // none and sit under the file name the break list kept
  const prCbGroups = (bk) => {
    const g = new Map();
    for (const b of bk.breaks || []) {
      const src = b.src || bk.file || 'Commission breaks';
      if (!g.has(src)) g.set(src, []);
      g.get(src).push(b);
    }
    return g;
  };
  // the sets All ▾ offers under Commission breaks: one per break file
  // the Walmart listings the app knows ({ sku, lwSku, itemId }): the last
  // Pricing list's, then any other listing SKU with a known item number
  const prCbListings = () => {
    const out = [];
    const seen = new Set();
    for (const r of prLast ? prLast.rows.values() : []) {
      for (const l of r.wm || []) { out.push({ sku: l.sku, lwSku: r.sku, itemId: l.itemId || '' }); seen.add(String(l.sku).toUpperCase()); }
    }
    for (const [k, id] of Object.entries(wmIdsKnown())) if (!seen.has(k)) out.push({ sku: k, lwSku: '', itemId: id });
    return out;
  };
  // the listing SKUs one break reaches: its own SKU, else the listings on its
  // Item ID in its condition (pricing.breakHits)
  const prCbSkus = (b, all) => (b.sku ? [b.sku] : all.filter(l => l.itemId && pricing.breakHits(b, l)).map(l => String(l.sku).toUpperCase()));
  // which of a file's breaks reach a Linnworks SKU (pricing.breakLinks)
  const prCbLinks = (rows, all) => pricing.breakLinks(rows, rows.map(b => prCbSkus(b, all)), all, prLast && prLast.wmCat);
  // a break file's name: the one typed for it (owner 2026-12-18: "i want to
  // add a name for the entered file"), else the file name
  const prCbName = (src, rows) => (rows.find(b => b.nm) || {}).nm || src.replace(/\.(xlsx|csv)$/i, '');
  // the sets All ▾ offers under Commission Breaks: one per break file, its
  // listings by SKU (Item ID rows resolved with their condition)
  function prIncSets(day) {
    const bk = prBreaks();
    const all = prCbListings();
    const out = [];
    for (const [src, rows] of prCbGroups(bk)) {
      const run = rows.filter(b => pricing.breakFor([b], b, day));
      out.push({ key: `cb:${src}`, kind: 'cb', name: prCbName(src, rows), skus: [...new Set(rows.flatMap(b => prCbSkus(b, all)))], itemIds: [...new Set(rows.filter(b => !/^[19g]$/.test(String(b.cond || ''))).map(b => b.itemId).filter(Boolean))], running: run.length > 0 });
    }
    return out;
  }
  ipcMain.handle('pricing:incList', () => {
    const gate = profitGate();
    if (gate) return gate;
    const day = prDay(new Date());
    const bk = prBreaks();
    const all = prCbListings();
    const cbs = [...prCbGroups(bk)].map(([src, rows]) => {
      const ends = rows.map(b => b.end).filter(Boolean).sort();
      const links = prCbLinks(rows, all);
      return {
        src, name: prCbName(src, rows), count: rows.length,
        running: rows.filter(b => pricing.breakFor([b], b, day)).length, end: ends[ends.length - 1] || '',
        rows: rows.map((b, i) => ({ sku: b.sku, itemId: b.itemId, cond: b.cond || '', skus: prCbSkus(b, all), ...links[i], rate: b.rate, regular: b.regular, cap: b.cap, start: b.start, end: b.end, on: !!pricing.breakFor([b], b, day) })),
      };
    });
    return { ok: true, day, cbs };
  });
  // a commission-break file read for the Incentives window; Save goes through pricing:breaksAdd
  ipcMain.handle('pricing:cbFile', async (_e, dropped) => {
    const f = await prPickFile(dropped, 'Commission breaks');
    if (!f.file) return { ok: false, ...f };
    try {
      let best = null;
      for (const rows of require('./shipfile.js').fileSheets(f.file)) { const r = pricing.parseBreaks(rows); if (!r.error && (!best || r.breaks.length > best.breaks.length)) best = r; }
      if (!best || !best.breaks.length) return { ok: false, error: 'No commission breaks in that file. Use Walmart\'s status file, the template or your incentive price list.' };
      const all = prCbListings();
      return { ok: true, file: path.basename(f.file), breaks: best.breaks, skipped: best.skipped, skus: best.breaks.map(b => prCbSkus(b, all)), links: prCbLinks(best.breaks, all) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  /* ----- CB Creation (owner 2026-12-22: "just make a new tab ... a do it
     yourself CB creation"): one sheet of Walmart SKUs, item numbers filled in
     ("The account manager only looks at item ids"), shared like the rest of
     Pricing (cbput / cbdel in prshare.js); sums and the file in cbsheet.js */
  const cbsheet = require('./cbsheet.js');
  // every Walmart SKU we sell, to search: Walmart's own item list, else (no
  // keys, or Walmart not answering) the listings whose item number is known
  async function cbCatalog(force) {
    const known = wmIdsKnown();
    let own = null, error = '';
    try { own = await wmOwnListings(force); } catch (e) { error = e.message || 'Walmart did not answer.'; }
    const seen = new Set();
    const items = [];
    for (const it of (own && own.items) || []) {
      const k = String(it.sku).toUpperCase();
      if (seen.has(k) || (it.lifecycle && it.lifecycle !== 'ACTIVE')) continue;
      seen.add(k);
      items.push({ sku: it.sku, title: it.title || '', price: it.price || 0, itemId: wmDigits(it.itemId) || known[k] || '' });
    }
    if (!items.length) for (const l of prCbListings()) items.push({ sku: l.sku, title: '', price: 0, itemId: wmDigits(l.itemId) });
    return { items, error, own: !!(own && own.items) };
  }
  // the drafts (owner 2026-12-22: "allow for the section to create drafts");
  // with none, an empty first one that its first line really makes
  const cbDrafts = () => { const st = prsState(); return st.cb.length ? st.cb : [{ id: `d${st.cbGone + 1}`, name: 'Draft 1', rows: [] }]; };
  const cbRows = (d) => (cbDrafts().find(x => x.id === d) || { rows: [] }).rows;
  // shared: the drafts reach the shared folder, else they are on this computer only
  const cbOut = (more) => { const drafts = cbDrafts(), sh = retsync.status(); return { ok: true, drafts, shared: !!(sh.enabled && sh.folderOk && prsS.ensured), ...more }; };
  // a row saved without its item number gets the one the app holds
  const cbFill = (d, rows) => {
    const known = wmIdsKnown();
    const have = new Map(cbRows(d).map(r => [cbsheet.up(r.sku), r]));
    for (const it of wmOwn.items || []) { const id = wmDigits(it.itemId); if (id) known[String(it.sku).toUpperCase()] = id; }
    for (const r of rows) {
      const k = cbsheet.up(r.sku), was = have.get(k);
      if (was) r.sku = was.sku;
      if (r.itemId === '' && !(was && was.itemId)) delete r.itemId;
      if (!('itemId' in r) && !(was && was.itemId) && known[k]) r.itemId = known[k];
    }
    return rows;
  };
  const cbTry = (fn) => { const gate = profitGate(); return gate || fn(); };
  ipcMain.handle('cb:catalog', async (_e, { force } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    return { ok: true, ...(await cbCatalog(!!force)) };
  });
  ipcMain.handle('cb:list', () => cbTry(() => cbOut()));
  // what a line's Profit needs (owner 2026-12-22: "I want to see it at the
  // during incentive Cb and the during incentive price"): the Linnworks
  // SKU's cost, its Walmart shipping as Prices has it, and the break's rate
  ipcMain.handle('cb:money', (_e, { skus } = {}) => cbTry(() => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const st = pricing.settings(prSettings()), ov = prOverrides(), chMap = recoveryChannelMap();
    syncCosts();
    const costs = db.costsAll(), labels = prLabelCosts(chMap);
    const out = {};
    for (const s of (Array.isArray(skus) ? skus : []).slice(0, 5000)) {
      const k = cbsheet.up(s), lw = cbsheet.up(chMap.get(k) || k);
      const sh = pricing.shipFor(lw, { typed: ov.ship[`${lw}|WM`] ?? ov.ship[lw] ?? null, labels: labels[lw], channel: 'walmart', st });
      out[k] = { cost: costs[lw] ? Number(costs[lw].cost) || 0 : null, ship: sh.ship, rate: cbsheet.rate(s), lw };
    }
    return { ok: true, money: out };
  }));
  // one step on one draft; a draft deleted on another computer says so
  const cbOn = (d, step) => {
    if (!cbDrafts().some(x => x.id === d)) return { ok: false, error: 'That draft was deleted on another computer.', drafts: cbDrafts() };
    prsPut([{ ...step, d }]);
    return cbOut();
  };
  ipcMain.handle('cb:put', (_e, { d, rows } = {}) => cbTry(() => {
    const list = cbFill(d, (Array.isArray(rows) ? rows : []).slice(0, 5000).map(cbsheet.clean).filter(Boolean));
    return list.length ? cbOn(d, { t: 'cbput', rows: list }) : cbOut();
  }));
  ipcMain.handle('cb:del', (_e, { d, skus } = {}) => cbTry(() => (Array.isArray(skus) && skus.length ? cbOn(d, { t: 'cbdel', skus }) : cbOut())));
  // the lines dragged into another order (owner 2026-12-22: "allow us to drag
  // the rows around to organize it")
  ipcMain.handle('cb:sort', (_e, { d, skus } = {}) => cbTry(() => (Array.isArray(skus) && skus.length ? cbOn(d, { t: 'cbsort', skus: skus.map(cbsheet.up) }) : cbOut())));
  // a new draft, empty, a copy of another, or a deleted one's own lines (undo)
  ipcMain.handle('cb:new', (_e, { name, from, rows } = {}) => cbTry(() => {
    const now = cbDrafts();
    const steps = prsState().cb.length || rows ? [] : [{ t: 'cbnew', d: now[0].id, name: now[0].name, rows: [] }]; // the empty first one becomes real beside it
    const d = require('crypto').randomUUID();
    let n = now.length + 1;
    while (now.some(x => x.name === `Draft ${n}`)) n++;
    prsPut([...steps, { t: 'cbnew', d, name: String(name || '').trim().slice(0, 60) || `Draft ${n}`, rows: from ? cbRows(from) : (Array.isArray(rows) ? rows : []).slice(0, 5000).map(cbsheet.clean).filter(Boolean) }]);
    return cbOut({ id: d });
  }));
  ipcMain.handle('cb:name', (_e, { d, name } = {}) => cbTry(() => {
    const t = String(name || '').trim().slice(0, 60);
    if (!t) return cbOut();
    if (!prsState().cb.length) prsPut([{ t: 'cbnew', d, name: t, rows: [] }]);
    return cbOn(d, { t: 'cbname', name: t });
  }));
  ipcMain.handle('cb:gone', (_e, { d } = {}) => cbTry(() => cbOn(d, { t: 'cbgone' })));
  // the item number of one SKU nobody holds yet, looked for the way the
  // sellers read does (wmItemIdFor), and kept on its row
  ipcMain.handle('cb:findId', async (_e, { d, sku } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const id = await wmItemIdFor(sku).catch(() => '');
    const row = cbRows(d).find(r => cbsheet.up(r.sku) === cbsheet.up(sku));
    if (id && row && !row.itemId) prsPut([{ t: 'cbput', d, rows: [{ sku: row.sku, itemId: id }] }]);
    return cbOut({ itemId: id });
  });
  // the account managers' own file, the rows of one draft that are ready
  ipcMain.handle('cb:file', async (_e, { d } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const draft = cbDrafts().find(x => x.id === d);
    const rows = draft ? draft.rows : [];
    const n = rows.filter(cbsheet.ready).length;
    if (!n) return { ok: false, error: 'No line is ready yet. Each one needs an item ID, a Before and a During at least 4% lower.' };
    const pick = await dialog.showSaveDialog(win, { title: 'Commission breaks for the account manager', defaultPath: path.join(app.getPath('downloads'), `Commission Breaks ${draft.name.replace(/[\\/:*?"<>|]/g, '-')}.xlsx`), filters: [{ name: 'Excel', extensions: ['xlsx'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    try {
      fs.writeFileSync(pick.filePath, cbsheet.workbook(rows, pricing.settings(prSettings())));
      shell.showItemInFolder(pick.filePath);
      return { ok: true, file: pick.filePath, count: n, left: rows.length - n };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // the end date typed for one break file (owner 2026-12-18: "a place to
  // insert Commission Breaks only, with a end timer as well"): every break in
  // that file ends that day, then its listings go back to the normal
  // commission (breakFor). A blank date leaves them running until the file
  // is deleted.
  ipcMain.handle('pricing:cbEnd', (_e, { src, end } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const day = String(end || '');
    if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: 'Pick a date.' };
    const bk = prBreaks();
    if (!prCbGroups(bk).has(src)) return { ok: false, error: 'That file is gone.' };
    const all = (bk.breaks || []).map((b) => {
      const s0 = b.src || bk.file || 'Commission breaks';
      if (s0 !== src) return b.src ? b : { ...b, src: s0 };
      const { open, ...rest } = b;
      return { ...rest, src: s0, end: day, ...(day ? {} : { open: true }) };
    });
    prsPut([{ t: 'breaks', breaks: all, file: [...new Set(all.map(b => b.src))].join(' + '), count: all.length }]);
    return { ok: true };
  });
  // the name typed for one break file, kept on each of its rows (owner
  // 2026-12-18: "i want to add a name for the entered file"); blank goes
  // back to the file name
  ipcMain.handle('pricing:cbName', (_e, { src, name } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const label = String(name || '').trim().slice(0, 80);
    const bk = prBreaks();
    if (!prCbGroups(bk).has(src)) return { ok: false, error: 'That file is gone.' };
    const all = (bk.breaks || []).map((b) => {
      const s0 = b.src || bk.file || 'Commission breaks';
      if (s0 !== src) return b.src ? b : { ...b, src: s0 };
      const { nm, ...rest } = b;
      return { ...rest, src: s0, ...(label ? { nm: label } : {}) };
    });
    prsPut([{ t: 'breaks', breaks: all, file: [...new Set(all.map(b => b.src))].join(' + '), count: all.length }]);
    return { ok: true };
  });
  // takes one file's breaks out of the break list
  ipcMain.handle('pricing:cbDelete', (_e, { src } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const bk = prBreaks();
    const g = prCbGroups(bk);
    if (!g.has(src)) return { ok: false, error: 'That file is gone already.' };
    const keep = (bk.breaks || []).filter(b => (b.src || bk.file || 'Commission breaks') !== src).map(b => (b.src ? b : { ...b, src: bk.file || 'Commission breaks' }));
    const files = [...new Set(keep.map(b => b.src))];
    prsPut([{ t: 'breaks', breaks: keep, file: files.join(' + '), count: keep.length }]);
    return { ok: true };
  });
  // a blank commission-break template to fill in (owner 2026-12-16: "the AM
  // usually changes the format"); the list window reads it like Walmart's file
  ipcMain.handle('pricing:cbTemplate', async () => {
    const pick = await dialog.showSaveDialog(win, { title: 'Commission Breaks template', defaultPath: path.join(app.getPath('downloads'), 'Commission Breaks template.xlsx'), filters: [{ name: 'Excel', extensions: ['xlsx'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    try {
      const { buildWorkbook } = require('./xlsxwrite.js');
      // the account managers' own columns (owner 2026-12-18: "This is the real
      // template for the Commission Breaks"); ids and dates as text
      const kinds = ['text', 'text', 'text', 'text', 'text', 'dec', 'dec', 'money', 'text', 'text', 'dec', 'dec', 'money'];
      const widths = [12, 14, 14, 12, 14, 12, 16, 16, 20, 20, 14, 16, 14];
      fs.writeFileSync(pick.filePath, buildWorkbook({ sheetName: 'Commission Breaks', columns: pricing.CB_TEMPLATE.map((h, i) => ({ header: h, width: widths[i], kind: kinds[i] })), rows: [] }));
      shell.showItemInFolder(pick.filePath);
      return { ok: true, file: pick.filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // ⋯ › Export to Excel: the rows on screen, one line per Walmart listing
  // (src/main/pricingexport.js). A listing without an item number is looked
  // up the way a sellers read does, for 20 seconds at most; the rest stay blank.
  ipcMain.handle('pricing:export', async (_e, { name, items } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (!Array.isArray(items) || !items.length) return { ok: false, error: 'Nothing on screen to export.' };
    const day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    const file = `Pricing ${String(name || 'All').replace(/[\\/:*?"<>|]/g, '-')} ${day}.xlsx`;
    const pick = await dialog.showSaveDialog(win, { title: 'Export Pricing', defaultPath: path.join(app.getPath('downloads'), file), filters: [{ name: 'Excel', extensions: ['xlsx'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    try {
      const need = items.flatMap(r => r.wm || []).filter(l => l.sku && !l.itemId);
      let late = false, timer;
      const stop = new Promise((res) => { timer = setTimeout(() => { late = true; res(); }, 20000); });
      await Promise.race([stop, (async () => {
        for (const l of need) { if (late) return; const id = await wmItemIdFor(l.sku).catch(() => ''); if (!late) l.itemId = id; }
      })()]);
      clearTimeout(timer);
      const px = require('./pricingexport.js');
      fs.writeFileSync(pick.filePath, px.workbook(items));
      shell.showItemInFolder(pick.filePath);
      return { ok: true, file: pick.filePath, count: px.rows(items).length, noId: need.filter(l => !l.itemId).length };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Review → Send. walmart: [{ sku, min?, max? }] (listing SKU; a side not
  // sent keeps its current value); channels: [{ sku, kind: 'ebay'|'temu',
  // price }] (Linnworks SKU). Strategy and the Linnworks ids come from the
  // last list, not from the page. Max became editable 2026-12-12 (owner).
  ipcMain.handle('pricing:send', async (_e, { walmart = [], channels = [] } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!prLast) return { ok: false, error: 'Refresh the list first.' };
    const cfg = config.load();
    const by = String(cfg.returnsReceivedBy || '').trim();
    const out = { ok: true, walmart: null, channels: [], failed: [] };
    const logRows = [];
    const now = new Date().toISOString();
    const listing = new Map();
    for (const r of prLast.rows.values()) for (const l of r.wm) listing.set(String(l.sku).toUpperCase(), { r, l });
    // Walmart: one repricer feed for every min / max, and for every listing
    // put on a strategy (owner 2026-12-16: "assign a product inside of a
    // repricer strategy"); a price typed on a listing that is on none goes
    // straight to Walmart, unless a promotion runs on it
    const moves = [], prices = [];
    const known = new Map((prLast.strategies || []).map(x => [x.name.toLowerCase(), x.name]));
    for (const w of walmart) {
      const hit = listing.get(String(w.sku || '').toUpperCase());
      if (!hit) { out.failed.push({ sku: w.sku, error: 'Not in the list any more. Refresh.' }); continue; }
      const on = !!hit.l.strategy && hit.l.max > 0;
      if (w.price != null) {
        const price = Math.round(Number(w.price) * 100) / 100;
        if (on) { out.failed.push({ sku: w.sku, error: `On ${hit.l.strategy}: the repricer sets its price. Change the min or max instead.` }); continue; }
        if (!(price > 0)) { out.failed.push({ sku: w.sku, error: 'Type a price above 0.' }); continue; }
        prices.push({ sku: hit.l.sku, price, was: hit.l.price, lw: hit.r.sku, promo: hit.l.promo || '' });
        continue;
      }
      // the Repricers window: take a listing off its strategy (Walmart's
      // reserved "No Strategy" name), or move it from one strategy to another
      if (w.off) {
        if (!hit.l.strategy) { out.failed.push({ sku: w.sku, error: 'Not on a repricer strategy.' }); continue; }
        moves.push({ sku: hit.l.sku, strategy: '', off: true, was: hit.l.strategy, lw: hit.r.sku });
        continue;
      }
      let strategy = hit.l.strategy, add = false, from = '';
      if (on && w.strategy && String(w.strategy).toLowerCase() !== String(hit.l.strategy).toLowerCase()) {
        strategy = known.get(String(w.strategy).toLowerCase());
        if (!strategy) { out.failed.push({ sku: w.sku, error: `No strategy named ${w.strategy} on Walmart. Refresh.` }); continue; }
        add = true; from = hit.l.strategy;
      } else if (!on) {
        strategy = known.get(String(w.strategy || '').toLowerCase());
        if (!strategy) { out.failed.push({ sku: w.sku, error: w.strategy ? `No strategy named ${w.strategy} on Walmart. Refresh.` : 'Not on a repricer strategy.' }); continue; }
        if (w.min == null || w.max == null) { out.failed.push({ sku: w.sku, error: 'Give it a min and a max to go on the strategy.' }); continue; }
        add = true;
      }
      const hasMin = w.min != null, hasMax = w.max != null;
      const min = hasMin ? Math.round(Number(w.min) * 100) / 100 : hit.l.min;
      const max = hasMax ? Math.round(Number(w.max) * 100) / 100 : hit.l.max;
      if (!(min > 0) || !(max > 0) || min > max) { out.failed.push({ sku: w.sku, error: `The min must be above 0 and at most the max (${max}).` }); continue; }
      moves.push({ sku: hit.l.sku, strategy, min, max, was: add && !from ? null : hit.l.min, wasMax: add && !from ? null : hit.l.max, setMin: hasMin, setMax: hasMax, add, from, lw: hit.r.sku });
    }
    if (moves.length) {
      if (cfg.dryRun) {
        out.walmart = { feedId: 'dry-run', n: moves.length };
      } else {
        try {
          const feedId = await wmClient().repricerFeed(moves);
          wmRepApplyMoves(moves);
          out.walmart = { feedId, n: moves.length };
        } catch (e) {
          for (const m of moves) out.failed.push({ sku: m.sku, error: e.message });
          moves.length = 0;
        }
      }
      for (const m of moves) {
        const base = { at: now, by, where: 'walmart', sku: m.lw, listing: m.sku, strategy: m.strategy, feedId: out.walmart && out.walmart.feedId, dry: !!cfg.dryRun };
        if (m.off) {
          logRows.push({ ...base, strategy: m.was, field: 'strategy', was: m.was, now: '' });
          if (!cfg.dryRun) for (const r of prLast.rows.values()) for (const l of r.wm) if (l.sku === m.sku) Object.assign(l, { strategy: '', min: null, max: null });
          continue;
        }
        if (m.add) {
          logRows.push({ ...base, field: 'strategy', was: m.from || '', now: m.strategy });
          if (!cfg.dryRun) for (const r of prLast.rows.values()) for (const l of r.wm) if (l.sku === m.sku) Object.assign(l, { strategy: m.strategy, min: m.min, max: m.max });
        }
        if (m.setMin) logRows.push({ ...base, field: 'min', was: m.was, now: m.min });
        if (m.setMax) logRows.push({ ...base, field: 'max', was: m.wasMax, now: m.max });
      }
    }
    // Walmart prices off the repricer, one by one; a promotion running on
    // the listing stops it (Walmart keeps the promotional price until it ends)
    if (prices.length) {
      const c = wmClient();
      out.walmartPrices = [];
      for (const x of prices) {
        let promos = [];
        try { promos = await c.promotions(x.sku); } catch (e) { out.failed.push({ sku: x.sku, error: `Couldn't check its promotions: ${e.message}` }); continue; }
        prPromoCache.set(String(x.sku).toUpperCase(), { at: Date.now(), list: promos, status: x.promo });
        const run = promos.find(p => p.on);
        if (run || wmT.promoRunning(x.promo)) {
          out.failed.push({ sku: x.sku, error: run ? `On a Walmart promotion at $${run.price.toFixed(2)}${run.end ? ` to ${String(run.end).slice(0, 10)}` : ''}. Change it in Seller Center › Promotions.` : 'On a Walmart promotion. Change it in Seller Center › Promotions.' });
          continue;
        }
        if (!cfg.dryRun) {
          try { await c.setPrice(x.sku, x.price); } catch (e) { out.failed.push({ sku: x.sku, error: e.message }); continue; }
          for (const r of prLast.rows.values()) for (const l of r.wm) if (l.sku === x.sku) l.price = x.price;
        }
        out.walmartPrices.push(x.sku);
        logRows.push({ at: now, by, where: 'walmart', sku: x.lw, listing: x.sku, field: 'price', was: x.was, now: x.price, dry: !!cfg.dryRun });
      }
    }
    // eBay / Temu: the Linnworks channel price, one by one
    const client = new LinnworksClient(cfg.linnworks);
    const sent = prRead('pricing-sent.json', {});
    for (const c of channels) {
      const r = prLast.rows.get(String(c.sku || '').toUpperCase());
      const li = r && (c.kind === 'ebay' || c.kind === 'temu') ? r[c.kind] : null;
      const price = Math.round(Number(c.price) * 100) / 100;
      if (!li) { out.failed.push({ sku: c.sku, error: 'Not in the list any more. Refresh.' }); continue; }
      if (!(price > 0)) { out.failed.push({ sku: c.sku, error: 'Type a price above 0.' }); continue; }
      try {
        if (!cfg.dryRun) await client.setChannelPrice(r.stockItemId, li.source, li.subSource, price);
        if (!cfg.dryRun) sent[`${String(r.sku).toUpperCase()}|${c.kind}`] = { price, at: Date.now() };
        out.channels.push({ sku: r.sku, kind: c.kind, price });
        logRows.push({ at: now, by, where: c.kind, sku: r.sku, listing: li.listingSku, field: 'price', was: li.price, now: price, dry: !!cfg.dryRun });
      } catch (e) {
        out.failed.push({ sku: r.sku, kind: c.kind, error: e.message });
      }
    }
    prWrite('pricing-sent.json', sent);
    if (logRows.length) {
      const me = prStation();
      for (const e of logRows) e.station = me;
      prWrite('pricing-log.json', [...logRows.slice().reverse(), ...prRead('pricing-log.json', [])].slice(0, 1000));
      for (const e of logRows) if (!e.dry) retsync.appendAux('pricinglog', e);
    }
    out.dryRun = !!cfg.dryRun;
    return out;
  });
  // the Repricers window (owner 2026-12-16: "does the API allow me to create
  // repricers ... and be able to assign items"; "yes put it here", the ⋯ menu):
  // create, change, switch on / off and delete Walmart repricer strategies.
  // Respects Dry run; each change goes in the Pricing History
  const prRuleText = (s) => s ? `${s.type === 'Competitive Price' ? 'Lowest competitor' : 'Buy Box'} ${!(Number(s.value) > 0) ? 'match' : `−${s.unit === '%' ? `${Number(s.value)}%` : `$${Number(s.value).toFixed(2)}`}`}${s.enabled === false ? ' · off' : ''}` : '';
  const prStratLog = (rows, dry) => {
    const me = prStation();
    for (const e of rows) e.station = me;
    prWrite('pricing-log.json', [...rows.slice().reverse(), ...prRead('pricing-log.json', [])].slice(0, 1000));
    if (!dry) for (const e of rows) retsync.appendAux('pricinglog', e);
  };
  ipcMain.handle('pricing:strategySave', async (_e, s = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const name = String(s.name || '').trim();
    if (!name) return { ok: false, error: 'Give the repricer a name.' };
    const list = (prLast && prLast.strategies) || [];
    // a strategy Walmart's list sent with no id is known by its name: it can
    // only be changed in place once Walmart names its id (never made again)
    const old = s.id ? list.find(x => x.id === s.id) : (s.was ? list.find(x => x.name === s.was) : null);
    if (old && !old.id) return { ok: false, error: `Walmart's repricer list didn't include ${old.name}'s id, so it can't be changed from here yet. Change it in Seller Center › Repricer for now. (Walmart sent: ${old.keys || 'no fields'})` };
    // buildStrategy sends four Walmart options as off. One that is on (or that
    // Walmart didn't name) would be lost without a word, so it isn't saved
    // here until the owner decides (asked 2026-12-25)
    if (old && (!old.losesOpts || old.losesOpts.length)) return { ok: false, error: `${old.name} wasn't changed. Saving it from here could switch off Walmart options set on it in Seller Center. Change it in Seller Center › Repricer for now.` };
    if (list.some(x => x !== old && x.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: `There is already a repricer named ${name}.` };
    if (old && old.name !== name && list.length) {
      // listings name their strategy: a rename would leave them pointing at
      // a name Walmart no longer has
      let n = 0;
      for (const r of (prLast ? prLast.rows.values() : [])) for (const l of r.wm) if (l.strategy === old.name) n++;
      if (n) return { ok: false, error: `${n} listing${n === 1 ? ' is' : 's are'} on ${old.name}, which Walmart knows them by. Make a new repricer instead and move them.` };
    }
    const want = { id: s.id || '', name, type: s.type === 'Competitive Price' ? 'Competitive Price' : 'Buy Box Price', unit: s.unit === '%' ? '%' : '$', value: Math.max(0, Math.round((Number(s.value) || 0) * 100) / 100), enabled: s.enabled !== false };
    let saved = { ...want, count: old ? old.count : 0 };
    if (!cfg.dryRun) {
      try { saved = { ...saved, ...(await wmClient().saveStrategy(want)), count: old ? old.count : 0 }; } catch (e) { return { ok: false, error: e.message }; }
      if (!saved.id) saved.id = want.id;
      if (prLast) prLast.strategies = old ? list.map(x => (x === old ? saved : x)) : [...list, saved];
    }
    prStratLog([{ at: new Date().toISOString(), by: String(cfg.returnsReceivedBy || '').trim(), where: 'walmart', sku: name.toUpperCase(), listing: '', strategy: name, field: 'repricer', was: old ? prRuleText(old) : '', now: prRuleText(want), dry: !!cfg.dryRun }], cfg.dryRun);
    return { ok: true, strategy: saved, dryRun: !!cfg.dryRun };
  });
  ipcMain.handle('pricing:strategyDelete', async (_e, { id, name } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = (prLast && prLast.strategies) || [];
    // by its id, else its name; one without an id is never guessed at
    const old = id ? list.find(x => x.id === id) : list.find(x => x.name === name);
    if (!old) return { ok: false, error: 'That repricer is gone. Refresh.' };
    if (!old.id) return { ok: false, error: `Walmart's repricer list didn't include ${old.name}'s id, so it can't be deleted from here. Delete it in Seller Center › Repricer. (Walmart sent: ${old.keys || 'no fields'})` };
    if (!cfg.dryRun) {
      try { await wmClient().deleteStrategy(old.id); } catch (e) { return { ok: false, error: e.message }; }
      prLast.strategies = list.filter(x => x !== old);
      for (const r of prLast.rows.values()) for (const l of r.wm) if (l.strategy === old.name) Object.assign(l, { strategy: '', min: null, max: null });
    }
    prStratLog([{ at: new Date().toISOString(), by: String(cfg.returnsReceivedBy || '').trim(), where: 'walmart', sku: old.name.toUpperCase(), listing: '', strategy: old.name, field: 'repricer', was: prRuleText(old), now: '', dry: !!cfg.dryRun }], cfg.dryRun);
    return { ok: true, dryRun: !!cfg.dryRun };
  });
  // History: only what was changed on the Pricing tab (owner 2026-12-16:
  // "I just want it to be pricing, i dont need every single history for the
  // app on there"): prices sent, commissions / ads / shipping typed, and costs
  // typed in Pricing (src 'pricing'), from every computer, as numbers
  ipcMain.handle('pricing:log', () => {
    const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
    const prices = prLogAll().map(e => ({
      at: e.at, station: e.station || '', by: e.by || '', where: e.where || '', field: e.field || 'price', unit: '$',
      sku: String(e.sku || '').toUpperCase(), listing: String(e.listing || '').toUpperCase(), strategy: e.strategy || '', dry: !!e.dry,
      ...(e.field === 'strategy' ? { was: e.was || null, now: e.now == null ? e.strategy || '' : e.now } : e.field === 'repricer' ? { was: e.was || null, now: e.now || null } : { was: num(e.was), now: num(e.now) }),
    }));
    const steps = prshare.priceSteps(prsAll());
    const costs = [];
    try {
      const rows = retsync.enabled() ? retsync.readAux('costs') : [];
      rows.sort((a, b) => String(a.updated_at || '').localeCompare(String(b.updated_at || '')));
      const last = new Map();
      for (const r of rows) {
        const k = String(r.sku || '').toUpperCase();
        if (!k || !(Number(r.cost) >= 0)) continue;
        const was = last.get(k);
        last.set(k, Number(r.cost));
        if (was === Number(r.cost) || r.src !== 'pricing') continue;
        costs.push({ at: r.updated_at, field: 'cost', unit: '$', where: '', sku: k, listing: '', was: was == null ? null : was, now: Number(r.cost), station: r.station || '', by: r.by || '' });
      }
    } catch { /* folder away */ }
    const all = [...prices, ...steps, ...costs].sort((a, b) => (Date.parse(b.at || '') || 0) - (Date.parse(a.at || '') || 0));
    return { ok: true, entries: all.slice(0, 3000) };
  });
  // Walmart's own incentives the listings are in now (owner 2026-12-15 picked
  // B of the incentive tags: short WF / RRF tags after the SKU): a reduced
  // referral fee, enrolled, with its rate, price limit and end; a
  // Walmart-funded discount, opted in. Read after the table shows, kept 30 min.
  // Account-manager commission breaks are not in this answer (status file only).
  let prIncCache = null;
  // promotions on the Walmart listings off the repricer, asked for when a
  // pop-up opens (owner 2026-12-16: "If there are any promotions/deals, then
  // it will not allow me to change it ... it will show me"); one at a time,
  // each kept 30 minutes
  ipcMain.handle('pricing:promos', async (_e, { skus } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!wmKeys()) return { ok: true, map: {} };
    const map = {};
    let error = '';
    const c = wmClient();
    for (const sku of [...new Set((Array.isArray(skus) ? skus : []).map(String))].slice(0, 20)) {
      const k = sku.toUpperCase();
      const hit = prPromoCache.get(k);
      if (hit && Date.now() - hit.at < 30 * 60000) { map[k] = hit.list; continue; }
      try {
        const list = await c.promotions(sku);
        prPromoCache.set(k, { at: Date.now(), list });
        map[k] = list;
      } catch (e) { error = e.message; }
    }
    return { ok: true, map, error };
  });
  ipcMain.handle('pricing:incentives', async (_e, { fresh } = {}) => {
    const gate = profitGate();
    if (gate) return gate;
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!wmKeys()) return { ok: true, map: {} };
    if (!fresh && prIncCache && Date.now() - prIncCache.at < 30 * 60000) return { ok: true, map: prIncCache.map };
    try {
      const c = wmClient();
      const [rr, wf] = await Promise.all([c.incentives('REDUCED_REFERRAL', 'ENROLLED'), c.incentives('WALMART_FUNDED', 'ENROLLED')]);
      const map = {};
      const at = (sku) => (map[String(sku).toUpperCase()] = map[String(sku).toUpperCase()] || {});
      for (const i of rr) at(i.sku).rrf = { rate: i.reducedFee, base: i.baseFee, target: i.target, end: i.expires || '' };
      for (const i of wf) at(i.sku).wf = { end: i.expires || '' };
      prIncCache = { at: Date.now(), map };
      return { ok: true, map };
    } catch (e) {
      return { ok: false, error: e.message, map: (prIncCache && prIncCache.map) || {} };
    }
  });
  ipcMain.handle('walmart:saveStrategy', async (_e, s = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!String(s.name || '').trim()) return { ok: false, error: 'Give the strategy a name.' };
    try {
      return { ok: true, strategy: await wmClient().saveStrategy(s) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('walmart:deleteStrategy', async (_e, { id } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      await wmClient().deleteStrategy(id);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // one Save: strategy / min / max moves go up as one repricer feed, typed
  // prices (items on no strategy) one by one
  ipcMain.handle('walmart:pricingSave', async (_e, { repricer = [], prices = [] } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const c = wmClient();
    const out = { ok: true, feedId: '', priced: 0, failed: [] };
    try {
      if (repricer.length) {
        const bad = repricer.find(r => r.strategy && !(Number(r.min) > 0 && Number(r.max) >= Number(r.min)));
        if (bad) return { ok: false, error: `${bad.sku}: its min must be above 0 and its max at least the min.` };
        out.feedId = await c.repricerFeed(repricer);
        wmRepApplyMoves(repricer);
      }
    } catch (e) {
      return { ok: false, error: e.message };
    }
    for (const p of prices) {
      if (!(Number(p.price) > 0)) { out.failed.push(`${p.sku}: no price`); continue; }
      try { await c.setPrice(p.sku, p.price); out.priced++; } catch (e) { out.failed.push(`${p.sku}: ${e.message}`); }
    }
    return out;
  });

  /* ----- Incentives (owner 2026-10-23: like Seller Center's Incentives page) ----- */
  ipcMain.handle('walmart:incentives', async () => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const c = wmClient();
      const [rrReady, rrActive, wfIn, wfOut] = await Promise.all([
        c.incentives('REDUCED_REFERRAL', 'ELIGIBLE'), c.incentives('REDUCED_REFERRAL', 'ENROLLED'),
        c.incentives('WALMART_FUNDED', 'ENROLLED'), c.incentives('WALMART_FUNDED', 'ELIGIBLE'),
      ]);
      return { ok: true, rrReady, rrActive, wfIn, wfOut, wfAll: (config.load().walmartListing || {}).wfAll || null, at: new Date().toISOString() };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // the slow extras for the Incentives tables, asked after the table shows:
  // each SKU's own listed price (the price before a Walmart-funded discount,
  // which Walmart's incentives answer leaves out) and its last-90-day sales
  // from the Orders API (kept 3 hours: it pages through every order)
  let wmSalesCache = null;
  ipcMain.handle('walmart:incentiveExtras', async (_e, { fresh } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const c = wmClient();
    const out = { ok: true, prices: {}, sales: null, salesErr: '' };
    try {
      for (const it of await c.allItems()) if (it.price !== null) out.prices[it.sku.toUpperCase()] = it.price;
    } catch (e) { out.pricesErr = e.message; }
    try {
      if (fresh || !wmSalesCache || Date.now() - wmSalesCache.at > 3 * 3600 * 1000) wmSalesCache = { at: Date.now(), sales: await c.salesBySku(90) };
      out.sales = wmSalesCache.sales;
    } catch (e) { out.salesErr = e.message; }
    return out;
  });
  ipcMain.handle('walmart:incentiveEnroll', async (_e, { items = [], enroll } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!items.length) return { ok: false, error: 'Pick at least one item.' };
    try {
      return { ok: true, feedId: await wmClient().incentiveEnroll(items, !!enroll) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('walmart:wfOpt', async (_e, { skus = [], optIn } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!skus.length) return { ok: false, error: 'Pick at least one item.' };
    try {
      return { ok: true, feedId: await wmClient().walmartFundedOpt(skus, !!optIn) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Walmart has no call that reads this setting back, so the last one made
  // here is remembered (with when: Walmart locks it for 4 hours)
  ipcMain.handle('walmart:wfAll', async (_e, { on } = {}) => {
    if (config.load().captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const r = await wmClient().walmartFundedAll(!!on);
      const wfAll = { on: r.on, at: new Date().toISOString() };
      config.save({ walmartListing: { ...(config.load().walmartListing || {}), wfAll } });
      return { ok: true, ...r, wfAll };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  /* ---------- Overview tab: orders + money cards (approved design v2) ---------- */

  // Order series come straight from SQLite (cheap, always fresh); the three
  // money cards ride the velocity engine — 30 days of processed lines + one
  // inventory read — and cache for 10 minutes.
  const OVERVIEW_TTL_MS = 10 * 60 * 1000;
  let overviewCache = { at: 0, money: null, promise: null };
  // first computation walks 30 days of processed orders (minutes) — persist
  // it so a fresh boot answers instantly with the last run while a refresh
  // happens behind it, and warm it shortly after launch
  const overviewCachePath = () => path.join(app.getPath('userData'), 'overview-cache.json');
  try {
    const j = JSON.parse(fs.readFileSync(overviewCachePath(), 'utf8'));
    // v2: $ before sales tax — an older snapshot is dropped, not shown
    if (j && j.money && j.v === 2) overviewCache = { at: Number(j.at) || 0, money: j.money, promise: null };
  } catch { /* no saved overview yet */ }

  // what the money pass is doing right now, for the Overview's waiting
  // text (owner 2026-10-05: "I haven't even seen it work at all") — the
  // first pass on a station walks 30 days of processed orders and the page
  // used to sit on a blank "Crunching…" the whole time, with no sign of
  // life and no word when Linnworks said no
  let overviewProgress = { stage: '', detail: '', since: 0, frac: 0, inventoryCount: 0 };
  const OVERVIEW_RETRY_MS = 60 * 1000; // a failed pass waits this long before another try
  function refreshOverviewMoney(cfg) {
    if (overviewCache.promise) return overviewCache.promise;
    overviewProgress = { stage: 'sales', detail: '', since: Date.now(), frac: 0, inventoryCount: overviewProgress.inventoryCount || 0 };
    const t0 = Date.now();
    overviewCache.promise = computeOverviewMoney(cfg, (p) => { overviewProgress = { ...overviewProgress, ...p }; })
      .then(m => {
        overviewCache = { at: Date.now(), money: m, promise: null };
        try { fs.writeFileSync(overviewCachePath(), JSON.stringify({ at: overviewCache.at, money: m, v: 2 })); } catch { /* best effort */ }
        console.log(`[overview] money pass done in ${Math.round((Date.now() - t0) / 1000)}s`);
        // the months behind "Was selling" follow, one walk per missing month
        refreshOverviewMonths(cfg).catch(() => { /* next pass retries */ });
        return m;
      })
      .catch(e => {
        overviewCache.promise = null;
        overviewCache.failedAt = Date.now();
        overviewCache.error = e.message;
        console.log(`[overview] money pass failed after ${Math.round((Date.now() - t0) / 1000)}s: ${e.message}`);
        throw e;
      });
    return overviewCache.promise;
  }

  // "Was selling" (owner 2026-10-14: "used to sell minimum 10 units a
  // month, now out of stock"): units per SKU for each of the last six
  // COMPLETED months, read once from Linnworks' processed orders (a month
  // never changes once it is over) and kept on disk; the current month
  // comes from the money pass. Filled behind the money pass, one month per
  // Linnworks walk, so the Overview never waits on it.
  const OVERVIEW_MONTHS_BACK = 6;
  let overviewMonths = { months: {}, promise: null };
  const overviewMonthsPath = () => path.join(app.getPath('userData'), 'overview-months.json');
  try {
    const j = JSON.parse(fs.readFileSync(overviewMonthsPath(), 'utf8'));
    if (j && j.months && j.v === 1) overviewMonths = { months: j.months, promise: null };
  } catch { /* no months yet */ }
  const ymOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  // the last N completed months, oldest first
  function completedMonths(n = OVERVIEW_MONTHS_BACK) {
    const now = new Date(); const out = [];
    for (let i = n; i >= 1; i--) out.push(ymOf(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    return out;
  }
  function refreshOverviewMonths(cfg) {
    if (overviewMonths.promise) return overviewMonths.promise;
    const missing = completedMonths().filter((ym) => !overviewMonths.months[ym]);
    if (!missing.length) return Promise.resolve(overviewMonths.months);
    overviewMonths.promise = (async () => {
      const client = new LinnworksClient(cfg.linnworks);
      for (const ym of missing.slice().reverse()) { // newest first: the months that matter most land first
        const [y, m] = ym.split('-').map(Number);
        const from = new Date(y, m - 1, 1); const to = new Date(y, m, 1);
        const t0 = Date.now();
        const lines = await client.listProcessedLines(from.toISOString(), new Date(to.getTime() - 1).toISOString());
        const bySku = {}; const last = {};
        const credit = (sku, qty, processedOn) => {
          const k = String(sku || '').toUpperCase(); if (!k) return;
          bySku[k] = (bySku[k] || 0) + (qty || 0);
          const ts = Date.parse(processedOn) || 0; if (ts > (last[k] || 0)) last[k] = ts;
        };
        for (const l of lines) {
          credit(l.sku, l.qty, l.processedOn);
          for (const c of l.children || []) credit(c.sku, (l.qty || 1) * (c.qty || 1), l.processedOn); // a composite's sale is its children's too
        }
        overviewMonths.months[ym] = { bySku, last, at: Date.now() };
        // keep a year, drop the rest
        for (const k of Object.keys(overviewMonths.months)) if (k < ymOf(new Date(new Date().getFullYear(), new Date().getMonth() - 12, 1))) delete overviewMonths.months[k];
        try { fs.writeFileSync(overviewMonthsPath(), JSON.stringify({ months: overviewMonths.months, v: 1 })); } catch { /* best effort */ }
        console.log(`[overview] month ${ym}: ${lines.length} lines in ${Math.round((Date.now() - t0) / 1000)}s`);
      }
      overviewMonths.promise = null;
      return overviewMonths.months;
    })().catch((e) => { overviewMonths.promise = null; console.log(`[overview] months pass failed: ${e.message}`); throw e; });
    return overviewMonths.promise;
  }

  // Month/Year curves come from Linnworks' PROCESSED ORDERS, not the app's
  // own capture rows — captures only exist since the station went live, so
  // building history from them painted phantom zero-days (owner caught it
  // 2026-08-17). A year of headers, per-local-day counts, refreshed twice a
  // day, persisted so boots answer instantly.
  const OVERVIEW_HISTORY_TTL_MS = 12 * 3600 * 1000;
  const OVERVIEW_HISTORY_V = 8; // v2: bucketed by RECEIVED date · v3: + gross sales per day · v4: + per-channel split · v5: $ before sales tax · v6: + by the hour (h) · v7: cancelled ($0, not Temu) left out · v8: orders in another currency in dollars
  const ovChanOf = (src) => /walmart/i.test(src) ? 'walmart' : /ebay/i.test(src) ? 'ebay' : /temu/i.test(src) ? 'temu' : 'other';
  let overviewHistory = { at: 0, days: null, promise: null };
  const overviewHistoryPath = () => path.join(app.getPath('userData'), 'overview-history.json');
  try {
    const j = JSON.parse(fs.readFileSync(overviewHistoryPath(), 'utf8'));
    if (j && j.days && j.v === OVERVIEW_HISTORY_V) overviewHistory = { at: Number(j.at) || 0, days: j.days, promise: null };
  } catch { /* no saved history yet */ }

  // Orders in another currency, in dollars (owner 2026-12-21: Walmart's
  // Mexico orders arrive in pesos, and four of them put $26,179 on one hour
  // of Dec 20 where they were worth $1,301). A processed-order header has
  // the currency but no rate, so each such order's own Linnworks rate is
  // asked once and kept in overview-fx.json; see orderfx.js.
  const overviewFxPath = () => path.join(app.getPath('userData'), 'overview-fx.json');
  let overviewFx = null; // { orderId: how many of its currency make a dollar }
  async function ovHeadsUsd(client, heads) {
    if (!overviewFx) { try { overviewFx = JSON.parse(fs.readFileSync(overviewFxPath(), 'utf8')).rates || {}; } catch { overviewFx = {}; } }
    const before = Object.keys(overviewFx).length;
    const did = await orderfx.headsToUsd(heads, { known: overviewFx, fetchRates: (ids) => client.orderRates(ids), table: () => client.fxTable() });
    if (Object.keys(overviewFx).length !== before) { try { fs.writeFileSync(overviewFxPath(), JSON.stringify({ rates: overviewFx })); } catch { /* asked again next time */ } }
    if (did.unknown) console.log(`[overview] ${did.unknown} order(s) in another currency have no rate and are left out of the sales figures`);
    return did;
  }

  // "Orders on Aug 16" means orders that ARRIVED Aug 16 — bucketing by the
  // processed date piled whole shipping batches onto one day (owner caught a
  // phantom 44, 2026-08-17). Processed orders count by their received date;
  // the open book adds the arrived-but-unshipped remainder for recent days.
  function refreshOverviewHistory(cfg) {
    if (overviewHistory.promise) return overviewHistory.promise;
    overviewHistory.promise = (async () => {
      const client = new LinnworksClient(cfg.linnworks);
      const to = new Date();
      const from = new Date(to.getTime() - 366 * 86400000);
      const heads = await client.listProcessedHeaders(from.toISOString(), to.toISOString());
      await ovHeadsUsd(client, heads); // pesos and the like become dollars before anything is added up
      const days = {}; // ymd -> { n: orders received, s: sales $ before tax, c: { channel: { n, s } } }
      const bump = (ts, charge, src) => {
        if (Number.isNaN(ts)) return;
        const key = db.localDay(new Date(ts));
        const d = days[key] = days[key] || { n: 0, s: 0, c: {} };
        d.n += 1;
        d.s += Number(charge) || 0;
        const c = d.c[ovChanOf(src || '')] = d.c[ovChanOf(src || '')] || { n: 0, s: 0 };
        c.n += 1;
        c.s += Number(charge) || 0;
        // by the hour too, for the sales card's one-day chart (owner 2026-12-20: "why isn't this showing" on Yesterday)
        const hr = new Date(ts).getHours(), hh = d.h = d.h || {};
        const x = hh[hr] = hh[hr] || { n: 0, s: 0, c: {} };
        x.n += 1; x.s += Number(charge) || 0;
        const xc = x.c[ovChanOf(src || '')] = x.c[ovChanOf(src || '')] || { n: 0, s: 0 };
        xc.n += 1; xc.s += Number(charge) || 0;
      };
      // a processed order at $0 outside Temu is a cancelled one, not a sale (owner 2026-12-20)
      for (const h of heads) if (Number(h.netCharge) > 0 || ovChanOf(h.source || '') === 'temu') bump(Date.parse(h.receivedOn || h.processedOn), h.netCharge, h.source);
      try {
        for (const o of await getOpenOrdersCached(cfg)) bump(Date.parse(o.receivedDate), o.netUsd ?? o.netCharge, o.source);
      } catch { /* open book unavailable: processed-only still beats captures */ }
      overviewHistory = { at: Date.now(), days, promise: null };
      try { fs.writeFileSync(overviewHistoryPath(), JSON.stringify({ at: overviewHistory.at, days, v: OVERVIEW_HISTORY_V })); } catch { /* best effort */ }
      return days;
    })().catch(e => { overviewHistory.promise = null; throw e; });
    return overviewHistory.promise;
  }

  const OV_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function overviewSeriesFromHistory(days) {
    const at = (k) => days[k] || { n: 0, s: 0 };
    // Month = the CURRENT calendar month to date (owner call 2026-08-17:
    // "August 1 - August 17", not the trailing 30 days)
    const nowD = new Date();
    const monthDays = [];
    for (let d = 1; d <= nowD.getDate(); d++) {
      monthDays.push(`${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    const month = {
      vals: monthDays.map(d => at(d).n),
      sales: monthDays.map(d => Math.round(at(d).s)),
      tips: monthDays.map((d, i) => i === monthDays.length - 1 ? 'Today' : `${OV_MON[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8))}`),
    };
    const perMonth = {};
    for (const [d, v] of Object.entries(days)) {
      const m = d.slice(0, 7);
      const pm = perMonth[m] = perMonth[m] || { n: 0, s: 0 };
      pm.n += v.n;
      pm.s += v.s;
    }
    const months = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const year = {
      vals: months.map(m => (perMonth[m] || { n: 0 }).n),
      sales: months.map(m => Math.round((perMonth[m] || { s: 0 }).s)),
      tips: months.map(m => `${OV_MON[Number(m.slice(5)) - 1]} '${m.slice(2, 4)}`),
    };
    return { month, year };
  }

  // the totals card follows the range filter (owner mockup 2026-08-17):
  // Month/Year per-channel sums ride the same received-day history as the
  // curves, with today's slice swapped for the fresher live fetch
  function overviewRangeTotals(days, liveToday) {
    const today = db.localDay();
    const sum = (keys) => {
      const a = { total: 0, totalSales: 0, byChannel: {}, byChannelSales: {} };
      for (const k of keys) {
        if (liveToday && k === today) {
          a.total += liveToday.total;
          a.totalSales += liveToday.totalSales;
          for (const [c, n] of Object.entries(liveToday.byChannel || {})) a.byChannel[c] = (a.byChannel[c] || 0) + n;
          for (const [c, s] of Object.entries(liveToday.byChannelSales || {})) a.byChannelSales[c] = (a.byChannelSales[c] || 0) + s;
          continue;
        }
        const d = days[k];
        if (!d) continue;
        a.total += d.n;
        a.totalSales += d.s;
        for (const [c, v] of Object.entries(d.c || {})) {
          a.byChannel[c] = (a.byChannel[c] || 0) + v.n;
          a.byChannelSales[c] = (a.byChannelSales[c] || 0) + v.s;
        }
      }
      a.totalSales = Math.round(a.totalSales);
      for (const c of Object.keys(a.byChannelSales)) a.byChannelSales[c] = Math.round(a.byChannelSales[c]);
      return a;
    };
    // Month = current calendar month to date; the comparison is the SAME
    // day-span of the previous month (Aug 1-17 vs Jul 1-17), so the delta
    // is fair mid-month (owner call 2026-08-17)
    const now = new Date();
    const ymd = (y, mIdx, d) => `${y}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const mtd = [], priorMtd = [];
    for (let d = 1; d <= now.getDate(); d++) mtd.push(ymd(now.getFullYear(), now.getMonth(), d));
    const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const pmLast = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    for (let d = 1; d <= Math.min(now.getDate(), pmLast); d++) priorMtd.push(ymd(pm.getFullYear(), pm.getMonth(), d));
    // Year matches the chart's window: the last 12 calendar months
    const months = new Set();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const yearKeys = Object.keys(days).filter(k => months.has(k.slice(0, 7)));
    if (!yearKeys.includes(today)) yearKeys.push(today);
    const prior = sum(priorMtd);
    return {
      Month: { ...sum(mtd), prevTotal: prior.total, prevTotalSales: prior.totalSales },
      Year: sum(yearKeys),
    };
  }

  // live "today" on the received-order basis: processed-today headers (small
  // fetch) + the open book — feeds the Day curve and the orders-today card so
  // every range speaks the same language. 60s cache; SQLite captures stand in
  // when Linnworks is unreachable.
  let overviewTodayCache = { at: 0, data: null, promise: null };
  // processed orders never change, so their item lines are fetched once per
  // order and kept for the day (the Sold today grid re-reads every minute)
  let soldLines = { day: '', byOrder: new Map() };
  // one live fetch at a time: the page polls every few seconds while it
  // waits, and each poll used to start its own round of Linnworks calls
  function overviewLiveTodayShared(cfg) {
    if (overviewTodayCache.data && Date.now() - overviewTodayCache.at < 60 * 1000) return Promise.resolve(overviewTodayCache.data);
    if (overviewTodayCache.promise) return overviewTodayCache.promise;
    const p = overviewLiveToday(cfg).finally(() => { if (overviewTodayCache.promise === p) overviewTodayCache.promise = null; });
    overviewTodayCache.promise = p;
    return p;
  }
  async function overviewLiveToday(cfg) {
    if (overviewTodayCache.data && Date.now() - overviewTodayCache.at < 60 * 1000) return overviewTodayCache.data;
    const client = new LinnworksClient(cfg.linnworks);
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const today = db.localDay();
    const chan = (src) => /walmart/i.test(src) ? 'walmart' : /ebay/i.test(src) ? 'ebay' : /temu/i.test(src) ? 'temu' : 'other';
    const seen = new Set();
    const orders = [];
    const soldHeads = [];
    const heads = await client.listProcessedHeaders(dayStart.toISOString(), new Date().toISOString());
    await ovHeadsUsd(client, heads);
    for (const h of heads) {
      const ts = Date.parse(h.receivedOn || h.processedOn);
      if (Number.isNaN(ts) || db.localDay(new Date(ts)) !== today || seen.has(h.orderId)) continue;
      seen.add(h.orderId);
      if (!(Number(h.netCharge) > 0) && chan(h.source) !== 'temu') continue; // a cancelled order: not a sale
      orders.push({ ts, source: h.source, charge: h.netCharge, id: h.orderId });
      soldHeads.push(h);
    }
    // units sold today per SKU: open orders that arrived today plus the
    // arrived-and-already-processed ones (their lines fetched once, cached)
    const sold = new Map();
    // unmapped lines key by their channel SKU and carry the flag, so the
    // grid shows the listing with the capture page's warning triangle
    // instead of Linnworks' placeholder item number (owner 2026-09-25: "1")
    // units per hour for the sales card's Today chart (owner 2026-12-20)
    const unitsAt = [];
    const addSold = (sku, qty, source, unmapped, ts) => {
      if (ts) unitsAt.push({ ts, qty: Number(qty) || 0, c: chan(source) });
      const k = `${unmapped ? '!' : ''}${String(sku || '').toUpperCase()}`;
      if (k === '!' || !k) return;
      const r = sold.get(k) || { sku: String(sku), units: 0, channels: {}, unmapped: !!unmapped };
      r.units += qty;
      const c = chan(source);
      r.channels[c] = (r.channels[c] || 0) + qty;
      sold.set(k, r);
    };
    for (const o of await getOpenOrdersCached(cfg)) {
      const ts = Date.parse(o.receivedDate);
      if (Number.isNaN(ts) || db.localDay(new Date(ts)) !== today || seen.has(o.orderId)) continue;
      seen.add(o.orderId);
      // Temu's orders reach Linnworks with no total (owner 2026-12-20: Temu $0 beside 75 units): the lines' worth stands in
      // in dollars (netUsd): a Mexico order's own total is in pesos
      orders.push({ ts, source: o.source, charge: Number(o.netCharge) > 0 || chan(o.source) !== 'temu' ? (o.netUsd ?? o.netCharge) : (o.items || []).reduce((a, it) => a + (it.isService ? 0 : Number(it.lineTotal) || 0), 0) });
      for (const it of o.items || []) {
        if (it.isService) continue;
        const um = !it.stockItemId || it.stockItemId === ZERO_GUID;
        addSold(um ? (it.channelSku || it.title || it.sku) : (it.sku || it.channelSku), it.quantity, o.source, um, ts);
      }
    }
    if (soldLines.day !== today) soldLines = { day: today, byOrder: new Map() };
    const missing = soldHeads.filter(h => !soldLines.byOrder.has(h.orderId));
    if (missing.length) {
      const lines = await client.linesForOrders(missing);
      for (const h of missing) soldLines.byOrder.set(h.orderId, []);
      for (const l of lines) soldLines.byOrder.get(l.orderId)?.push(l);
    }
    // only Temu: a Walmart or eBay order at $0 is a cancelled one (owner 2026-12-20: two orders cancelled at 4:24 AM put $27k on Today)
    const zeroCharge = new Map(soldHeads.filter(h => !(Number(h.netCharge) > 0) && chan(h.source) === 'temu').map(h => [h.orderId, h]));
    for (const o of orders) if (!(Number(o.charge) > 0) && o.id && zeroCharge.has(o.id)) o.charge = (soldLines.byOrder.get(o.id) || []).reduce((a, l) => a + (Number(l.revenue) || 0), 0);
    for (const h of soldHeads) {
      const hts = Date.parse(h.receivedOn || h.processedOn);
      for (const l of soldLines.byOrder.get(h.orderId) || []) {
        addSold(l.unmapped ? (l.channelSku || l.title || l.sku) : (l.sku || l.channelSku), l.qty, l.source, l.unmapped, hts);
      }
    }
    const byChannel = {};
    const byChannelSales = {};
    let totalSales = 0;
    for (const o of orders) {
      const c = chan(o.source);
      byChannel[c] = (byChannel[c] || 0) + 1;
      byChannelSales[c] = (byChannelSales[c] || 0) + (Number(o.charge) || 0);
      totalSales += Number(o.charge) || 0;
    }
    // cumulative curve 8am -> now (earlier arrivals roll into the first point)
    const nowH = new Date().getHours();
    const endH = Math.max(9, Math.min(23, nowH));
    const vals = [];
    const sales = [];
    const tips = [];
    for (let h = 8; h <= endH; h++) {
      const upto = orders.filter(o => new Date(o.ts).getHours() <= h);
      vals.push(upto.length);
      sales.push(Math.round(upto.reduce((s, o) => s + o.charge, 0)));
      tips.push(h === nowH ? 'now' : h < 12 ? `${h} am` : h === 12 ? '12 pm' : `${h - 12} pm`);
    }
    const soldList = [...sold.values()].sort((a, b) => b.units - a.units || a.sku.localeCompare(b.sku));
    const unitsByChannel = {};
    for (const r of soldList) for (const [c, n] of Object.entries(r.channels)) unitsByChannel[c] = (unitsByChannel[c] || 0) + n;
    // the sales card's Today: each hour so far on its own (not cumulative)
    const hours = [];
    for (let h = 0; h <= nowH; h++) hours.push({ n: 0, s: 0, u: 0, c: {} });
    const hc = (h, c) => (hours[h].c[c] = hours[h].c[c] || { n: 0, s: 0, u: 0 });
    for (const o of orders) {
      const h = Math.min(nowH, new Date(o.ts).getHours()), c = chan(o.source), ch = Number(o.charge) || 0;
      hours[h].n += 1; hours[h].s += ch; hc(h, c).n += 1; hc(h, c).s += ch;
    }
    for (const u of unitsAt) { const h = Math.min(nowH, new Date(u.ts).getHours()); hours[h].u += u.qty; hc(h, u.c).u += u.qty; }
    const data = {
      hours,
      series: { vals, sales, tips },
      today: { total: orders.length, byChannel, totalSales: Math.round(totalSales), byChannelSales },
      sold: { rows: soldList, units: soldList.reduce((a, r) => a + r.units, 0), byChannel: unitsByChannel },
    };
    overviewTodayCache = { at: Date.now(), data, promise: null };
    return data;
  }

  async function computeOverviewMoney(cfg, onProgress) {
    const tell = (p) => { if (typeof onProgress === 'function') onProgress(p); };
    const client = new LinnworksClient(cfg.linnworks);
    const to = new Date();
    // 30 days of sales (owner 2026-09-23: "make the data pull from the last
    // 30 days") — pace, running low and the WFS channel SKUs all use it
    const WINDOW_DAYS = 30;
    const from = new Date(to.getTime() - WINDOW_DAYS * 86400000);
    tell({ stage: 'sales', detail: '' });
    const sales = await querySales(
      `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`,
      `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, '0')}-${String(to.getDate()).padStart(2, '0')}`,
      false,
      (p) => {
        if (p.stage === 'pages') tell({ stage: 'sales', detail: p.pages ? `page ${p.page} of ${p.pages}` : `page ${p.page}`, frac: p.pages ? Math.min(0.45, p.page / p.pages * 0.45) : 0.02 });
        else if (p.stage === 'orders') tell({ stage: 'sales', detail: `order ${Math.min(p.orders, p.done + 1).toLocaleString()} of ${p.orders.toLocaleString()}`, frac: 0.45 + (p.orders ? p.done / p.orders : 0) * 0.4 });
      }
    );
    if (!sales.ok) throw new Error(sales.error || 'sales unavailable');
    // What to buy reads two months (owner 2026-10-30, the buy-list PDF): the
    // best of the 14-, 30- and 60-day paces, so a SKU that sat out of stock
    // for weeks keeps its real pace. The sales cache already holds days
    // 1-30, so only days 31-60 are fetched; a failure here keeps the
    // Overview going on the 30 days alone.
    const from60 = new Date(to.getTime() - 60 * 86400000);
    tell({ stage: 'sales', detail: 'days 31–60', frac: 0.86 });
    const sales60 = await querySales(
      `${from60.getFullYear()}-${String(from60.getMonth() + 1).padStart(2, '0')}-${String(from60.getDate()).padStart(2, '0')}`,
      `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, '0')}-${String(to.getDate()).padStart(2, '0')}`,
      false
    ).catch(() => ({ ok: false }));
    const sold60 = {}; // SKU -> units over 60 days (composite sales credit their children too)
    for (const l of (sales60 && sales60.ok ? sales60.lines : sales.lines)) {
      const add = (sku, q) => { const k = String(sku || '').toUpperCase(); if (k) sold60[k] = (sold60[k] || 0) + (Number(q) || 0); };
      add(l.sku, l.qty);
      for (const c of l.children || []) add(c.sku, (l.qty || 1) * (c.qty || 1));
    }
    // per-SKU: 4-week qty, revenue, last sale, channels
    const stats = {};
    const label = (src) => /walmart/i.test(src) ? 'Walmart' : /ebay/i.test(src) ? 'eBay' : /temu/i.test(src) ? 'Temu' : src;
    tell({ stage: 'inventory', detail: '', frac: 0.88 });
    const items = await withWalmartWfs(cfg, client.listInventory());
    tell({ stage: 'pace', detail: `${items.length.toLocaleString()} SKUs`, frac: 0.96, inventoryCount: items.length });
    const homeLoc = cfg.linnworks.locationId;
    // the Walmart-fed WFS location: sales despatched from it are WFS sales
    let wfsLocId = '';
    for (const it of items) {
      const l = (it.levels || []).find(x => /wfs/i.test(x.locationName || ''));
      if (l) { wfsLocId = String(l.locationId || '').toLowerCase(); break; }
    }
    const nowTs = to.getTime();
    // the 30 local days of the window, oldest first, for the per-SKU
    // daily series behind the Overview's expandable rows (design 1a)
    const dayIdx = {};
    for (let i = 0; i < WINDOW_DAYS; i++) dayIdx[db.localDay(new Date(nowTs - (WINDOW_DAYS - 1 - i) * 86400000))] = i;
    const chanKey = (src) => /walmart/i.test(src) ? 'walmart' : /ebay/i.test(src) ? 'ebay' : /temu/i.test(src) ? 'temu' : 'other';
    // a composite line also credits each child item with the units its
    // sale took from the shelf (owner 2026-10-14): the tablet's pace counts
    // the case listing's sales, so Buy now orders tablets for both
    const childLines = [];
    for (const l of sales.lines) for (const c of l.children || []) childLines.push({ ...l, sku: c.sku, qty: (l.qty || 1) * (c.qty || 1), revenue: 0, channelSku: '', viaComposite: l.sku });
    for (const l of [...sales.lines, ...childLines]) {
      const k = String(l.sku).toUpperCase();
      if (!k) continue;
      const s = stats[k] = stats[k] || { qty: 0, revenue: 0, last: 0, channels: new Set(), recent: 0, prior: 0, d7: 0, wfsQty: 0, wfs7: 0, wfsCh: {}, series: new Array(WINDOW_DAYS).fill(0), split: { walmart: 0, ebay: 0, temu: 0, other: 0 } };
      s.qty += l.qty;
      s.revenue += l.revenue;
      const ts = Date.parse(l.processedOn) || 0;
      if (ts > s.last) s.last = ts;
      if (l.source) s.channels.add(label(l.source));
      const di = dayIdx[db.localDay(new Date(ts))];
      if (di !== undefined) s.series[di] += l.qty;
      s.split[chanKey(l.source || '')] += l.qty;
      // pace trend: last 14 days vs the rest of the window
      if (nowTs - ts <= 14 * 86400000) s.recent += l.qty; else s.prior += l.qty;
      if (nowTs - ts <= 7 * 86400000) s.d7 += l.qty; // What to buy's fire
      if (wfsLocId && String(l.locationId || '').toLowerCase() === wfsLocId) {
        s.wfsQty += l.qty;
        if (nowTs - ts <= 7 * 86400000) s.wfs7 += l.qty;
        // which Walmart listing sold it: one Linnworks item can sit behind
        // several WFS channel SKUs, and those are what gets sent (owner
        // 2026-09-23: "it is showing the Linnworks SKU to send")
        const ch = String(l.channelSku || '').trim();
        if (ch) s.wfsCh[ch] = (s.wfsCh[ch] || 0) + l.qty;
      }
    }
    const pads = {};
    for (const it of items) if (it.dsPad) pads[String(it.sku).toUpperCase()] = true;
    const composites = {};
    for (const it of items) if (it.isComposite) composites[String(it.sku).toUpperCase()] = true;
    const lead = Number((cfg.reorder || {}).leadTimeDays) || 7;
    const missed = [];
    const buy = [];
    const wfs = [];
    const now = Date.now();
    const fmtDay = (ts) => {
      const d = new Date(ts);
      return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getDate()}`;
    };
    for (const it of items) {
      const k = String(it.sku).toUpperCase();
      const s = stats[k];
      if (!s || s.qty < 2) continue; // no meaningful pace, no card
      const weekly = s.qty / WINDOW_DAYS * 7;
      const perDay = weekly / 7;
      const avgPrice = s.qty ? s.revenue / s.qty : 0;
      const home = (it.levels || []).find(l => l.locationId === homeLoc) || {};
      const avail = Math.max(0, Number(home.available) || 0);
      const wfsLvl = (it.levels || []).find(l => /wfs/i.test(l.locationName || ''));
      const wfsAvail = wfsLvl ? Math.max(0, Number(wfsLvl.stockLevel) || 0) : 0;
      const padded = !!pads[k];
      // Missed: was selling, now nothing anywhere we ship from, not padded
      if (!padded && avail <= 0 && wfsAvail <= 0 && weekly >= 1) {
        const daysOut = Math.max(1, Math.round((now - s.last) / 86400000));
        missed.push({
          sku: it.sku, since: fmtDay(s.last), weekly: Math.round(weekly),
          channels: [...s.channels].join(' + ') || '—',
          value: Math.round(weekly * avgPrice * Math.min(4, daysOut / 7)),
        });
        continue;
      }
      // Buy soon: real shelf stock that runs out inside the lead window
      if (!padded && avail > 0 && perDay > 0) {
        const daysLeft = Math.floor(avail / perDay);
        if (daysLeft <= lead) {
          buy.push({
            sku: it.sku, avail, daysLeft,
            order: Math.max(1, Math.ceil(perDay * lead * 1.5 - avail)),
          });
        }
      }
      // Send to WFS: fast sellers whose 4-week pace outruns what WFS holds
      if (weekly >= 8 && avail > 0) {
        const send = Math.max(0, Math.round(weekly * 4 - wfsAvail));
        if (send > 0) {
          wfs.push({
            sku: it.sku, weekly: Math.round(weekly),
            coverDays: Math.floor(avail / perDay), send,
          });
        }
      }
    }
    missed.sort((a, b) => b.value - a.value);
    buy.sort((a, b) => a.daysLeft - b.daysLeft);
    wfs.sort((a, b) => b.weekly - a.weekly);

    // 3-column Overview (owner 2026-09-22). Send-to-WFS candidates: SKUs
    // WFS actually sells, paced by WFS-despatched sales (the faster of the
    // 30- and 7-day rates, so a SKU that sat empty at WFS isn't undercounted).
    // Shipments in flight and ignores are local state, applied per request.
    const cover = Number((cfg.reorder || {}).coverDays) || 21;
    const wfsCand = [];
    const low = [];
    for (const it of items) {
      const k = String(it.sku).toUpperCase();
      const s = stats[k];
      if (!s) continue;
      const home = (it.levels || []).find(l => l.locationId === homeLoc) || {};
      const avail = Math.max(0, Number(home.available) || 0);
      const wfsLvl = wfsLocId ? (it.levels || []).find(l => String(l.locationId || '').toLowerCase() === wfsLocId) : null;
      const atWfs = wfsLvl ? Math.max(0, Number(wfsLvl.stockLevel) || 0) : 0;
      if (wfsLvl && s.wfsQty >= 2) {
        const perDay = Math.max(s.wfsQty / WINDOW_DAYS, s.wfs7 / 7);
        const chSkus = Object.entries(s.wfsCh)
          .map(([ch, q]) => ({ sku: ch, weekly: Math.round(q / WINDOW_DAYS * 7 * 10) / 10 }))
          .sort((a, b) => b.weekly - a.weekly);
        wfsCand.push({ sku: it.sku, chSkus, gtin: it.barcode || '', perDay: Math.round(perDay * 100) / 100, sold30: s.wfsQty, atWfs, avail });
      }
      // Running low: everything we hold (shelf + WFS) against all-channel
      // pace; flagged when it runs out inside the lead time. Order covers
      // lead + cover days, per the reorder settings, rounded up to 5.
      if (!pads[k] && s.qty >= 2) {
        const perDay = s.qty / WINDOW_DAYS;
        const onHand = avail + atWfs;
        const daysLeft = onHand / perDay;
        if (daysLeft <= lead) {
          low.push({
            sku: it.sku, avail, atWfs, perDay: Math.round(perDay * 100) / 100,
            sold30: s.qty, // units sold on every channel in the window
            daysLeft: Math.floor(daysLeft),
            outOn: fmtDay(nowTs + Math.floor(daysLeft) * 86400000),
            order: Math.max(5, Math.ceil((perDay * (lead + cover) - onHand) / 5) * 5),
            // daily rate, last 14 days vs the 16 before them
            faster: s.recent / 14 > (s.prior / (WINDOW_DAYS - 14)) * 1.2 && s.recent >= 3,
          });
        }
      }
    }
    low.sort((a, b) => a.daysLeft - b.daysLeft || b.perDay - a.perDay);
    // Overview design 1a (owner-approved 2026-10-08): one row per SKU that
    // sold in the window, with everything the status queue and its
    // expanded panel show; the grouping (out / low / fast / watch) happens
    // per request in overviewStockPlan so ignores apply without a recompute
    const stock = [];
    for (const it of items) {
      const k = String(it.sku).toUpperCase();
      const s = stats[k];
      if (!s || s.qty < 1) continue;
      const home = (it.levels || []).find(l => l.locationId === homeLoc) || {};
      const avail = Math.max(0, Number(home.available) || 0);
      const wfsLvl = wfsLocId ? (it.levels || []).find(l => String(l.locationId || '').toLowerCase() === wfsLocId) : null;
      const atWfs = wfsLvl ? Math.max(0, Number(wfsLvl.stockLevel) || 0) : 0;
      const perDay = s.qty / WINDOW_DAYS;
      const onHand = avail + atWfs;
      const daysLeft = perDay > 0 ? Math.floor(onHand / perDay) : 9999;
      stock.push({
        sku: it.sku, title: it.title || '', avail, atWfs, sold30: s.qty, composite: !!composites[k],
        perDay: Math.round(perDay * 100) / 100, recent: s.recent, prior: s.prior,
        daysLeft, outOn: fmtDay(nowTs + daysLeft * 86400000), last: s.last ? fmtDay(s.last) : '', lastTs: s.last,
        series: s.series, split: s.split, padded: !!pads[k],
        order: Math.max(5, Math.ceil(Math.max(0, perDay * (lead + cover) - onHand) / 5) * 5),
      });
    }
    // What to buy (buyplan.js): every SKU sold in the last 60 days, with its
    // 14/30/60-day units, what is free at the warehouse and WFS, and what is
    // due in on purchase orders
    const buyRows = [];
    for (const it of items) {
      const k = String(it.sku).toUpperCase();
      const s = stats[k];
      const d30 = s ? s.qty : 0;
      const d60 = Math.max(sold60[k] || 0, d30);
      if (!d60) continue;
      const home = (it.levels || []).find(l => l.locationId === homeLoc) || {};
      const wfsLvl = wfsLocId ? (it.levels || []).find(l => String(l.locationId || '').toLowerCase() === wfsLocId) : null;
      buyRows.push({
        sku: it.sku, title: it.title || '',
        avail: Math.max(0, Number(home.available) || 0),
        atWfs: wfsLvl ? Math.max(0, Number(wfsLvl.stockLevel) || 0) : 0,
        due: Math.max(0, Number(home.due) || 0),
        d7: s ? s.d7 : 0, d14: s ? s.recent : 0, d30, d60,
        padded: !!pads[k], composite: !!composites[k],
      });
    }
    // 25-row cap instead of the old 5-6 (owner 2026-08-25: "I would like to
    // see more products instead of a selection of like 4") — the drawers
    // scroll; the unit total counts EVERYTHING, listed or not
    return {
      missed: missed.slice(0, 25),
      missedTotal: missed.reduce((s, m) => s + m.value, 0),
      buy: buy.slice(0, 25),
      buyCount: buy.length,
      wfs: wfs.slice(0, 25),
      wfsUnits: wfs.reduce((s, w) => s + w.send, 0),
      leadDays: lead,
      v: 9, // v2: + wfsCand / low for the 3-column Overview · v3: every WFS channel SKU per item · v4: + 30-day WFS units · v5: + low.sold30 · v6: + wfsChBySku · v7: + stock rows (design 1a) · v8: + buyRows (60-day What to buy) · v9: + wfsSold (Send to WFS popup)
      stock,
      buyRows,
      wfsCand,
      // every item's WFS channel SKUs, best seller first - the WFS shipment
      // sheet fills its Channel SKU column from it (owner 2026-09-25)
      wfsChBySku: Object.fromEntries(Object.entries(stats)
        .filter(([, st]) => Object.keys(st.wfsCh).length)
        .map(([k, st]) => [k, Object.entries(st.wfsCh).sort((a, b) => b[1] - a[1]).map(([c]) => c)])),
      // units sold from WFS in the window, per item and per Walmart listing
      // (the Stock row's Send to WFS popup, owner 2026-11-07)
      wfsSold: Object.fromEntries(Object.entries(stats)
        .filter(([, st]) => st.wfsQty)
        .map(([k, st]) => [k, { q: st.wfsQty, ch: st.wfsCh }])),
      low: low.slice(0, 40),
      lowCount: low.length,
      coverDays: cover,
      // "Was selling" (owner 2026-10-14): every item's shelf + WFS level so a
      // SKU with no sale in 30 days still has a row, this month's units so
      // far, and each SKU's last sale in the window
      inv: items.filter((it) => !pads[String(it.sku).toUpperCase()] && !it.isComposite).map((it) => {
        const home = (it.levels || []).find(l => l.locationId === homeLoc) || {};
        const wfsLvl = wfsLocId ? (it.levels || []).find(l => String(l.locationId || '').toLowerCase() === wfsLocId) : null;
        return { sku: it.sku, title: it.title || '', avail: Math.max(0, Number(home.available) || 0), atWfs: wfsLvl ? Math.max(0, Number(wfsLvl.stockLevel) || 0) : 0 };
      }),
      monthNow: (() => { const m = {}; const ym = `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, '0')}`; for (const l of sales.lines) { const d = new Date(Date.parse(l.processedOn) || 0); if (`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` !== ym) continue; const k = String(l.sku).toUpperCase(); if (k) m[k] = (m[k] || 0) + (l.qty || 0); } return m; })(),
      lastSale: Object.fromEntries(Object.entries(stats).filter(([, st]) => st.last).map(([k, st]) => [k, st.last])),
    };
  }

  // shared by the in-app Overview tab AND the phone dashboard's /data endpoint.
  // Answers within seconds, always: the money pass never blocks a reply
  // (it runs behind the page and reports its stage), and today's live
  // numbers get a short budget before the SQLite captures stand in — the
  // page polls again right away while either is still on its way.
  const OVERVIEW_LIVE_BUDGET_MS = 8000;
  /* ---------- the Overview's sales card (v1.32.271; owner 2026-12-20 picked
     E2 of variants/overview-redesign-e2.html) ----------
     Revenue and orders per day come from the year of processed-order
     headers the Overview already keeps (overviewHistory: by the day the
     order came in, before sales tax, open orders included), today from the
     live read. Units come from the shared sales cache's item lines (120
     days) plus the open orders, so they reach back only as far as that
     cache does. Never starts a sales walk of its own. */
  const ovSlDay = (ms) => db.localDay(new Date(ms));
  function ovSlKeys(from, to) {
    const out = [];
    const d = new Date(`${from}T12:00:00`), end = new Date(`${to}T12:00:00`);
    for (; d <= end && out.length < 400; d.setDate(d.getDate() + 1)) out.push(db.localDay(d));
    return out;
  }
  const OV_SL_CHANS = ['walmart', 'ebay', 'temu', 'other'];
  // Temu's order lines reach Linnworks with no price at all (owner 2026-12-20:
  // Temu still $0 in v1.32.273): a Temu unit is valued at the Temu price
  // Linnworks holds for the item (its channel price rows, the Pricing tab's
  // pricing-lwprices.json), else the item's retail. An estimate, marked so.
  let ovTemuIds = { at: 0, map: new Map() };
  async function ovTemuPrices(cfg, skus) {
    const out = new Map();
    const want = [...new Set(skus.map(x => String(x).toUpperCase()).filter(Boolean))];
    if (!want.length) return out;
    const client = new LinnworksClient(cfg.linnworks);
    if (Date.now() - ovTemuIds.at > 6 * 3600000) ovTemuIds = { at: Date.now(), map: new Map() };
    const miss = want.filter(k => !ovTemuIds.map.has(k));
    for (let i = 0; i < miss.length; i += 200) {
      try {
        const got = await client.getStockItemIdsBySkus(miss.slice(i, i + 200));
        for (const k of miss.slice(i, i + 200)) ovTemuIds.map.set(k, got.get(k) || null);
      } catch { break; }
    }
    const lwp = prRead('pricing-lwprices.json', {});
    const need = [];
    for (const k of want) {
      const id = ovTemuIds.map.get(k);
      if (!id) continue;
      const c = lwp[id];
      if (!c || Date.now() - c.at > 24 * 3600000) need.push(id);
      if (!c) continue;
      const t = (c.prices || []).filter(x => /temu/i.test(x.source) && x.price > 0);
      const hit = t.find(x => !String(x.subSource || '').trim()) || t[0];
      if (hit) out.set(k, hit.price);
    }
    if (need.length) prFillPrices(client, need).catch(() => {}); // filled for the next read
    out.filling = need.length > 0;
    return out;
  }
  async function overviewSalesPayload(req) {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!cfg.linnworks || !cfg.linnworks.applicationId) return { ok: false, error: 'Linnworks is not connected on this station (Settings).' };
    const todayK = db.localDay();
    const re = /^\d{4}-\d{2}-\d{2}$/;
    let from = String((req && req.from) || ''), to = String((req && req.to) || '');
    if (!re.test(from) || !re.test(to)) return { ok: false, error: 'Pick a valid date range.' };
    if (from > to) [from, to] = [to, from];
    if (to > todayK) to = todayK;
    const wait = (ms) => new Promise(res => setTimeout(() => res(null), ms));
    // the history must hold yesterday whole: re-read it once a day has
    // passed since it was read (12 hours otherwise)
    const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
    let pending = false;
    if (!overviewHistory.days || overviewHistory.at < dayStart.getTime()) {
      const r = await Promise.race([refreshOverviewHistory(cfg).catch(() => null), wait(15000)]);
      if (!r && !overviewHistory.days) pending = true;
    }
    let live = null;
    try { live = await Promise.race([overviewLiveTodayShared(cfg), wait(10000)]); } catch { live = null; }
    const days = overviewHistory.days || {};
    // units by day and channel, top sellers by units, from the cache's lines
    salesCacheLoad();
    const unitsFromK = salesCache.at && salesCache.from ? ovSlDay(salesCache.from + 86400000) : '9999-99-99';
    const units = {}; // k -> { u, c: { chan: u } }
    const skuUnits = {}; // k -> { sku: u }
    const oneDay = from === to && from !== todayK;
    const hourU = []; // a single past day: units by hour, [h] -> { u, c }
    const lineRev = {}; // k -> { chan: $ } from the item lines, for orders whose total Linnworks left at 0
    const hourRev = []; // one past day: [h] -> { chan: $ }
    const temuZero = []; // [k, sku, qty, ts]: Temu lines Linnworks holds no price for
    const addR = (k, c, v, ts, sku, q) => {
      if (!(v > 0) && c === 'temu' && sku && q) temuZero.push([k, sku, q, ts]);
      if (!(v > 0)) return;
      const d = lineRev[k] = lineRev[k] || {}; d[c] = (d[c] || 0) + v;
      if (oneDay && k === from) { const hr = new Date(ts).getHours(); const x = hourRev[hr] = hourRev[hr] || {}; x[c] = (x[c] || 0) + v; }
    };
    const addU = (k, c, q, sku, unmapped, ts) => {
      if (oneDay && k === from) { const hr = new Date(ts).getHours(); const x = hourU[hr] = hourU[hr] || { u: 0, c: {} }; x.u += q; x.c[c] = (x.c[c] || 0) + q; }
      const d = units[k] = units[k] || { u: 0, c: {} };
      d.u += q; d.c[c] = (d.c[c] || 0) + q;
      if (sku && !unmapped) { const m = skuUnits[k] = skuUnits[k] || {}; const key = String(sku).toUpperCase(); m[key] = (m[key] || 0) + q; }
    };
    for (const l of salesCache.lines || []) {
      const ts = Date.parse(l.receivedOn || l.processedOn);
      if (Number.isNaN(ts)) continue;
      const k = ovSlDay(ts);
      if (k === todayK) continue; // today comes from the live read
      addU(k, ovChanOf(l.source || ''), Number(l.qty) || 0, l.sku, l.unmapped, ts);
      if (!l.unmapped) addR(k, ovChanOf(l.source || ''), Number(l.revenue) || 0, ts, l.sku, Number(l.qty) || 0);
      else addR(k, ovChanOf(l.source || ''), Number(l.revenue) || 0, ts);
    }
    try {
      for (const o of await getOpenOrdersCached(cfg)) {
        const ts = Date.parse(o.receivedDate);
        if (Number.isNaN(ts)) continue;
        const k = ovSlDay(ts);
        if (k === todayK) continue;
        for (const it of o.items || []) {
          if (it.isService) continue;
          const um = !it.stockItemId || it.stockItemId === ZERO_GUID;
          addU(k, ovChanOf(o.source || ''), Number(it.quantity) || 0, it.sku, um, ts);
          addR(k, ovChanOf(o.source || ''), Number(it.lineTotal) || 0, ts, um ? '' : it.sku, Number(it.quantity) || 0);
        }
      }
    } catch { /* the open book is optional: processed lines still count */ }
    if (live) {
      const u = units[todayK] = { u: 0, c: {} };
      for (const r of (live.sold && live.sold.rows) || []) {
        for (const [c, q] of Object.entries(r.channels || {})) { u.u += q; u.c[c] = (u.c[c] || 0) + q; }
        if (!r.unmapped) { const m = skuUnits[todayK] = skuUnits[todayK] || {}; const key = String(r.sku).toUpperCase(); m[key] = (m[key] || 0) + r.units; }
      }
    }
    const todayTemu = [];
    if (live) for (const r of (live.sold && live.sold.rows) || []) if (!r.unmapped && (r.channels || {}).temu) todayTemu.push([r.sku, r.channels.temu]);
    const temuEst = new Set(); // days whose Temu $ is an estimate
    try {
      const tp = await Promise.race([ovTemuPrices(cfg, [...temuZero.map(x => x[1]), ...todayTemu.map(x => x[0])]), wait(8000)]) || new Map();
      if (tp.filling) pending = true;
      for (const [k, sku, q, ts] of temuZero) {
        const p = tp.get(String(sku).toUpperCase());
        if (p) { addR(k, 'temu', p * q, ts); temuEst.add(k); }
      }
      for (const [sku, q] of todayTemu) {
        const p = tp.get(String(sku).toUpperCase());
        if (p) { const d = lineRev[todayK] = lineRev[todayK] || {}; d.temu = (d.temu || 0) + p * q; temuEst.add(todayK); }
      }
    } catch { /* Temu stays as Linnworks has it */ }
    const dayOf = (k) => {
      const out = { k, n: 0, s: 0, u: 0, c: {} };
      const src = k === todayK && live
        ? { n: live.today.total, s: live.today.totalSales, c: Object.fromEntries(OV_SL_CHANS.map(c => [c, { n: (live.today.byChannel || {})[c] || 0, s: (live.today.byChannelSales || {})[c] || 0 }])) }
        : days[k];
      if (src) {
        out.n = src.n || 0; out.s = Math.round((src.s || 0) * 100) / 100;
        for (const [c, v] of Object.entries(src.c || {})) if (v.n || v.s) out.c[c] = { n: v.n || 0, s: Math.round((v.s || 0) * 100) / 100, u: 0 };
      }
      // a marketplace whose order totals came in at $0 (Temu) takes its lines' worth
      for (const [c, v] of Object.entries(k === todayK ? ((lineRev[k] || {}).temu ? { temu: lineRev[k].temu } : {}) : lineRev[k] || {})) {
        const x = out.c[c] = out.c[c] || { n: 0, s: 0, u: 0 };
        if (c === 'temu' && x.s < v * 0.5) { out.s += v - x.s; x.s = Math.round(v * 100) / 100; }
      }
      out.s = Math.round(out.s * 100) / 100;
      if (temuEst.has(k) && out.c.temu) out.c.temu.est = true;
      const u = units[k];
      if (u) { out.u = u.u; for (const [c, q] of Object.entries(u.c)) (out.c[c] = out.c[c] || { n: 0, s: 0, u: 0 }).u = q; }
      return out;
    };
    const keys = ovSlKeys(from, to);
    const span = keys.length;
    const pFrom = new Date(`${from}T12:00:00`); pFrom.setDate(pFrom.getDate() - span);
    const pTo = new Date(`${from}T12:00:00`); pTo.setDate(pTo.getDate() - 1);
    const pKeys = ovSlKeys(db.localDay(pFrom), db.localDay(pTo));
    const histFromK = ovSlDay(Date.now() - 365 * 86400000);
    const top = {};
    for (const k of keys) for (const [sku, q] of Object.entries(skuUnits[k] || {})) top[sku] = (top[sku] || 0) + q;
    const topSku = Object.entries(top).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || null;
    const out = {
      ok: true, from, to, today: todayK, pending,
      days: keys.map(dayOf),
      prev: pKeys.map(dayOf),
      unitsOk: from >= unitsFromK,
      prevUnitsOk: pKeys[0] >= unitsFromK,
      prevOk: pKeys[0] >= histFromK,
      histFrom: histFromK,
      unitsFrom: salesCache.at ? unitsFromK : '',
      top: topSku ? { sku: topSku[0], units: topSku[1] } : null,
      at: Date.now(),
    };
    // Today: its hours, against yesterday's whole day
    if (from === to && from === todayK) out.hours = live && live.hours ? live.hours.map(h => ({ ...h, s: Math.round(h.s * 100) / 100 })) : [];
    // one past day: its 24 hours from the history's hours, units from the cache's lines
    else if (oneDay) {
      const hh = (days[from] && days[from].h) || null;
      if (!hh && days[from] && !(overviewHistory.at > Date.now() - 60000)) { pending = true; out.pending = true; refreshOverviewHistory(cfg).catch(() => {}); } // a history saved before it kept hours
      out.hours = hh ? Array.from({ length: 24 }, (_, h) => {
        const x = hh[h] || { n: 0, s: 0, c: {} }, u = hourU[h] || { u: 0, c: {} };
        const c = {};
        for (const [k, v] of Object.entries(x.c || {})) c[k] = { n: v.n || 0, s: Math.round((v.s || 0) * 100) / 100, u: 0 };
        for (const [k, q] of Object.entries(u.c)) (c[k] = c[k] || { n: 0, s: 0, u: 0 }).u = q;
        let tot = x.s || 0;
        if (out.days[0] && out.days[0].c) for (const [k, v] of Object.entries(hourRev[h] || {})) {
          const dayHdr = (days[from] && days[from].c && days[from].c[k] && days[from].c[k].s) || 0;
          if (k === 'temu' && dayHdr < ((lineRev[from] || {})[k] || 0) * 0.5) { const y = c[k] = c[k] || { n: 0, s: 0, u: 0 }; tot += v - y.s; y.s = Math.round(v * 100) / 100; }
        }
        return { n: x.n || 0, s: Math.round(tot * 100) / 100, u: u.u, c };
      }) : [];
    }
    return out;
  }

  async function overviewDataPayload() {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!cfg.linnworks || !cfg.linnworks.applicationId) return { ok: false, error: 'Linnworks is not connected on this station (Settings).' };
    // every range speaks the received-order language: Month/Year from the
    // processed-header history, Day + the today card from a small live fetch.
    // SQLite captures stand in wherever Linnworks is unreachable.
    const hist = overviewHistory.days ? overviewSeriesFromHistory(overviewHistory.days) : null;
    if (!overviewHistory.days || Date.now() - overviewHistory.at > OVERVIEW_HISTORY_TTL_MS) {
      refreshOverviewHistory(cfg).catch(() => { /* stale or SQLite view stands */ });
    }
    let live = null;
    let livePending = false;
    let liveError = '';
    const budget = new Promise(res => setTimeout(() => res(Symbol.for('ov-budget')), OVERVIEW_LIVE_BUDGET_MS));
    try {
      const r = await Promise.race([overviewLiveTodayShared(cfg), budget]);
      if (r === Symbol.for('ov-budget')) livePending = true; else live = r;
    } catch (e) { liveError = e.message || 'Linnworks unavailable'; /* captures fallback */ }
    const sqlToday = db.overviewToday();
    const yday = db.localDay(new Date(Date.now() - 86400000));
    const ydayRec = (overviewHistory.days && overviewHistory.days[yday]) || null;
    const ydayN = ydayRec ? ydayRec.n : sqlToday.yesterday;
    const orders = {
      today: live
        ? {
          total: live.today.total, byChannel: live.today.byChannel, yesterday: ydayN,
          totalSales: live.today.totalSales, byChannelSales: live.today.byChannelSales,
          yesterdaySales: ydayRec ? Math.round(ydayRec.s) : 0,
        }
        : sqlToday,
      ranges: overviewHistory.days
        ? overviewRangeTotals(overviewHistory.days, live ? live.today : null)
        : null,
      recent: db.overviewRecent(9),
      series: {
        Day: live ? live.series : db.overviewSeriesDay(),
        Month: hist ? hist.month : db.overviewSeriesMonth(),
        Year: hist ? hist.year : db.overviewSeriesYear(),
      },
      historyPending: !hist,
    };
    const sold = live ? live.sold : null;
    // v8 money still serves (no 30-day re-read on update); v9 adds wfsSold
    let money = overviewCache.money && overviewCache.money.v >= 8 ? overviewCache.money : null;
    const stale = !money || Date.now() - overviewCache.at > OVERVIEW_TTL_MS;
    if (stale && !overviewCache.promise && Date.now() - (overviewCache.failedAt || 0) > OVERVIEW_RETRY_MS) {
      // stale (or missing) money refreshes behind the page; a pass that just
      // failed waits a minute before it is tried again
      refreshOverviewMoney(cfg).catch(() => { /* reported through moneyError */ });
    }
    const moneyPending = !money && overviewCache.promise
      ? { stage: overviewProgress.stage, detail: overviewProgress.detail, since: overviewProgress.since, frac: overviewProgress.frac || 0, inventoryCount: overviewProgress.inventoryCount || 0 }
      : null;
    const moneyError = !money && !overviewCache.promise ? (overviewCache.error || 'Linnworks unavailable') : null;
    // a refresh that failed while an older money view stands: the page
    // keeps the figures and says so in a banner (design 1a error state)
    const failedAt = overviewCache.failedAt || 0;
    const staleError = money && overviewCache.error && failedAt > overviewCache.at
      ? { error: overviewCache.error, at: overviewCache.at, retryIn: Math.max(0, Math.ceil((OVERVIEW_RETRY_MS - (Date.now() - failedAt)) / 1000)) }
      : null;
    return {
      ok: true, orders, money, sold,
      livePending, liveError: live ? '' : liveError,
      moneyPending, moneyError, staleError,
      moneyRetryIn: moneyError ? Math.max(0, Math.ceil((OVERVIEW_RETRY_MS - (Date.now() - failedAt)) / 1000)) : 0,
      moneyAt: money ? overviewCache.at : 0,
      stockPlan: overviewStockPlan(cfg, money),
      wfsPlan: overviewWfsPlan(cfg, money), lowPlan: overviewLowPlan(cfg, money),
    };
  }

  // Design 1a (owner-approved 2026-10-08): the status queue. Every SKU that
  // sold in the window is cut into one of four groups — out & still
  // selling, running low, selling fast (and not low), watch — with the
  // Overview's LOW: ignores applied (an ignore lapses when the pace grows
  // half again). Rows carry the 30-day daily series and marketplace split
  // for the expanded panel.
  function overviewStockPlan(cfg, money) {
    const w = { ignoreDays: 7, ...(cfg.wfs || {}) };
    const lead = (money && money.leadDays) || Number((cfg.reorder || {}).leadTimeDays) || 7;
    const cover = (money && money.coverDays) || Number((cfg.reorder || {}).coverDays) || 21;
    const ignores = new Map(db.listWfsIgnores().filter(r => r.sku.startsWith('LOW:')).map(r => [r.sku.slice(4), r]));
    // SKUs that a saved condition mapping points at are condition SKUs too,
    // whatever they are named
    const mappedCond = new Set();
    try { for (const conds of Object.values(db.getConditionMap())) for (const t of Object.values(conds || {})) if (t) mappedCond.add(String(t).toUpperCase()); } catch { /* no map */ }
    const out = [];
    const low = [];
    const fast = [];
    const watch = [];
    const ignored = [];
    for (const r of (money && money.stock) || []) {
      // condition SKUs (OPEN-BOX-, USED-, SCRAP-, …) are resold returns:
      // nothing to reorder, so they never join the queue (owner 2026-10-08)
      if (db.conditionOfSku(r.sku) || mappedCond.has(String(r.sku).toUpperCase())) continue;
      // dropship-padded SKUs hold no shelf stock by design: nothing to
      // reorder, so they never show as out or on watch (owner 2026-10-08
      // asked what a "Watch · Out of stock" row meant — these were most of them)
      if (r.padded) continue;
      // a composite holds no stock of its own: its children carry its sales
      if (r.composite) continue;
      const pr = r.recent / 14;
      const pp = r.prior / 16;
      const isFast = r.recent >= 3 && (pp > 0 ? pr / pp >= 1.2 : true);
      const pct = pp > 0 ? Math.round((pr / pp - 1) * 100) : (r.recent >= 3 ? 100 : 0);
      const row = { ...r, pct, faster: isFast };
      const weekly = r.sold30 / 30 * 7;
      let kind = '';
      if (!r.padded && r.avail <= 0 && r.atWfs <= 0 && weekly >= 1) kind = 'out';
      else if (!r.padded && r.avail + r.atWfs > 0 && r.daysLeft <= lead) kind = 'low';
      else if (isFast) kind = 'fast';
      else if (r.daysLeft <= lead + cover) kind = 'watch';
      if (!kind) continue;
      row.kind = kind;
      const ig = ignores.get(String(r.sku).toUpperCase());
      if (ig && kind !== 'watch' && !(r.perDay > ig.pace * 1.5)) { ignored.push(row); continue; }
      ({ out, low, fast, watch })[kind].push(row);
    }
    // What to buy (owner 2026-10-30): the Black Friday buy-list PDF as the
    // tab - Buy now / Buy next / Then, ranked, a SKU leaving the list once
    // what is left and due in covers it (buyplan.js; settings under Stock)
    const buyPlan = buildBuyPlan((money && money.buyRows) || [], {
      leadDays: lead, coverDays: cover, reorder: cfg.reorder || {},
      isCondition: (sku) => !!db.conditionOfSku(sku) || mappedCond.has(String(sku).toUpperCase()),
    });
    out.sort((a, b) => (b.lastTs || 0) - (a.lastTs || 0));
    low.sort((a, b) => a.daysLeft - b.daysLeft || b.perDay - a.perDay);
    // selling fast: the fastest sellers first (owner 2026-10-08)
    fast.sort((a, b) => b.perDay - a.perDay || b.pct - a.pct);
    watch.sort((a, b) => a.daysLeft - b.daysLeft || b.perDay - a.perDay);
    // Was selling (owner 2026-10-14): every SKU whose best three of the last
    // six completed months average at least 5 units (the slider's floor; the
    // page filters higher), with its month-by-month units, its last sale
    // and what is on hand — the page decides between "out of stock" and
    // "not selling" and applies the slider
    const was = [];
    const wasMonths = completedMonths();
    const monthsHeld = wasMonths.filter((ym) => overviewMonths.months[ym]);
    const nowYm = ymOf(new Date());
    if (money && Array.isArray(money.inv) && monthsHeld.length) {
      const nowTs = Date.now();
      const fmtDay = (ts) => { const d = new Date(ts); return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getDate()}`; };
      const stockBySku = new Map(((money && money.stock) || []).map((r) => [String(r.sku).toUpperCase(), r]));
      for (const it of money.inv) {
        const k = String(it.sku).toUpperCase();
        if (db.conditionOfSku(it.sku) || mappedCond.has(k)) continue;
        const units = wasMonths.map((ym) => { const mo = overviewMonths.months[ym]; return mo ? (mo.bySku[k] || 0) : null; });
        const known = units.filter((u) => u !== null);
        if (!known.length) continue;
        const best = known.slice().sort((a, b) => b - a).slice(0, 3);
        const pace = Math.round(best.reduce((a, b) => a + b, 0) / best.length);
        if (pace < 5) continue;
        let lastTs = (money.lastSale || {})[k] || 0;
        for (const ym of wasMonths) { const mo = overviewMonths.months[ym]; if (mo && mo.last[k] > lastTs) lastTs = mo.last[k]; }
        const daysSince = lastTs ? Math.max(0, Math.floor((nowTs - lastTs) / 86400000)) : null;
        const onHand = Math.max(0, (it.avail || 0) + (it.atWfs || 0));
        const sr = stockBySku.get(k);
        // the months that carried the pace, as "Jun – Aug"
        const hi = units.map((u, i) => (u !== null && u >= pace * 0.6 ? i : -1)).filter((i) => i >= 0);
        const mon = (ym) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(ym.slice(5, 7)) - 1];
        const range = hi.length ? (hi[0] === hi[hi.length - 1] ? mon(wasMonths[hi[0]]) : `${mon(wasMonths[hi[0]])} – ${mon(wasMonths[hi[hi.length - 1]])}`) : '';
        was.push({
          sku: it.sku, title: it.title || '', avail: it.avail || 0, atWfs: it.atWfs || 0, onHand, pace, range,
          months: [...wasMonths, nowYm], units: [...units, (money.monthNow || {})[k] || 0],
          lastTs, last: lastTs ? fmtDay(lastTs) : '', daysSince, recent: sr ? sr.recent : 0, sold30: sr ? sr.sold30 : 0,
        });
      }
      was.sort((a, b) => b.pace - a.pace);
    }
    return {
      ready: !!(money && money.stock), rows: [...out, ...low, ...fast], watch, ignored, buyPlan,
      counts: { out: out.length, low: low.length, fast: fast.length + low.filter(r => r.faster).length, buy: buyPlan.skus },
      leadDays: lead, coverDays: cover, ignoreDays: w.ignoreDays, hotAt: 1,
      was, wasMonths: [...wasMonths, nowYm], wasReady: monthsHeld.length === wasMonths.length && !!(money && money.inv), wasHeld: monthsHeld.length, wasBusy: !!overviewMonths.promise,
    };
  }

  // Running low column: the money pass's list minus the SKUs ignored from
  // the Overview (owner design 2026-09-24, variants/low-row.html L1).
  // Ignores share the wfs_ignores table under a LOW: prefix; one lapses
  // early when the SKU's pace grows half again past the ignored pace.
  function overviewLowPlan(cfg, money) {
    const w = { ignoreDays: 7, ...(cfg.wfs || {}) };
    const ignores = new Map(db.listWfsIgnores().filter(r => r.sku.startsWith('LOW:')).map(r => [r.sku.slice(4), r]));
    const rows = [];
    const ignored = [];
    for (const r of (money && money.low) || []) {
      const ig = ignores.get(String(r.sku).toUpperCase());
      if (ig && !(r.perDay > ig.pace * 1.5)) ignored.push(r); else rows.push(r);
    }
    return { rows, ignored, ignoreDays: w.ignoreDays, more: Math.max(0, ((money && money.lowCount) || 0) - rows.length - ignored.length), ready: !!(money && money.low) };
  }

  // Send to WFS column: candidates from the money pass + local shipment log
  // and ignores. A shipment is Pending until marked received (no Walmart
  // connection yet to say so); pending units count as already at WFS for
  // 30 days so a SKU on its way is never suggested twice. Pending 14+ days
  // turns into "Check" (look in Seller Center).
  function overviewWfsPlan(cfg, money) {
    const w = { targetDays: 30, triggerDays: 14, ignoreDays: 7, ...(cfg.wfs || {}) };
    const now = Date.now();
    const shipments = db.listWfsShipments(100);
    const inFlight = {};
    const flight = [];
    for (const sh of shipments) {
      const age = (now - Date.parse(sh.created_at)) / 86400000;
      const units = sh.items.reduce((a, i) => a + i.qty, 0);
      let status;
      if (sh.received_at) {
        if ((now - Date.parse(sh.received_at)) / 86400000 > 3) continue; // received rows linger 3 days
        status = 'received';
      } else {
        if (age <= 30) for (const i of sh.items) inFlight[i.sku.toUpperCase()] = (inFlight[i.sku.toUpperCase()] || 0) + i.qty;
        if (age > 60) continue; // long-forgotten logs drop off the Overview
        status = age >= 14 ? 'check' : 'pending';
      }
      flight.push({ id: sh.id, createdAt: sh.created_at, note: sh.note, units, status, items: sh.items });
    }
    const ignores = new Map(db.listWfsIgnores().map(r => [r.sku, r]));
    const rows = [];
    const ignored = [];
    for (const c of (money && money.wfsCand) || []) {
      const k = c.sku.toUpperCase();
      const flightUnits = inFlight[k] || 0;
      const coverDays = (c.atWfs + flightUnits) / c.perDay;
      const send = Math.min(c.avail, Math.ceil(c.perDay * w.targetDays - c.atWfs - flightUnits));
      if (coverDays >= w.triggerDays || send < 1) continue;
      const row = { ...c, flightUnits, coverDays: Math.round(coverDays * 10) / 10, send };
      const ig = ignores.get(k);
      // an ignore lapses early when the pace grows half again past it
      if (ig && !(c.perDay > ig.pace * 1.5)) ignored.push(row); else rows.push(row);
    }
    rows.sort((a, b) => a.coverDays - b.coverDays);
    return { rows, ignored, flight, ...w, ready: !!(money && money.wfsCand) };
  }
  ipcMain.handle('overview:data', async () => {
    try { return await overviewDataPayload(); } catch (e) { return { ok: false, error: e.message || String(e) }; }
  });
  ipcMain.handle('overview:sales', async (_e, req) => {
    // its own tick (owner 2026-12-21): unticked, this computer is not handed the revenue
    const pg = config.load().pages || {};
    if (!pg.overview || !pg.overviewSales) return { ok: false, error: 'The sales card is off on this computer (Settings › General).' };
    try { return await overviewSalesPayload(req || {}); } catch (e) { return { ok: false, error: e.message || String(e) }; }
  });

  /* ---------- phone dashboard: the Overview served over LAN ---------- */
  // http://<lan-ip>:8484/?k=<token> — a phone-sized twin of the Overview tab
  // (src/renderer/mobile.html). The token gates every request so other
  // devices on the WiFi can't casually read sales numbers. With Tailscale on
  // the PC and the phone it works from anywhere while this machine is on.
  let phoneUrl = '';

  // the phone app's Orders tab: today's captured rows + the open book
  async function phoneOrdersPayload() {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    // sku -> image url from the (cached) inventory, so order rows show the
    // product picture (owner request 2026-08-17); best-effort only
    let imgBySku = {};
    try {
      const inv = await phoneStockPayload();
      if (inv.ok) for (const it of inv.items) if (it.img) imgBySku[String(it.sku).toUpperCase()] = it.img;
    } catch { /* rows still answer without pictures */ }
    const pic = (sku) => imgBySku[String(sku || '').toUpperCase()] || '';
    const today = db.todayRows().map(r => ({
      order: r.order_number, channel: String(r.channel || '').toLowerCase(),
      status: r.status, at: r.created_at, tracking: r.tracking || '', carrier: r.carrier || '',
      notes: r.notes || '', fail: r.fail_reason || '',
      items: (r.items || []).map(i => ({ sku: i.sku, qty: i.qty || 1, img: pic(i.sku) })),
    }));
    let open = [];
    try {
      open = (await getOpenOrdersCached(cfg)).map(o => ({
        order: o.reference || o.orderId, channel: ovChanOf(o.source || ''),
        at: o.receivedDate, charge: Number(o.netUsd ?? o.netCharge) || 0,
        items: (o.items || []).filter(l => !l.isService).map(l => ({ sku: l.sku || l.channelSku || '', qty: l.quantity || 1, img: pic(l.sku || l.channelSku) })),
      })).sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
    } catch { /* open book optional; today's rows still answer */ }
    return { ok: true, today, open };
  }

  // the phone app's Stock tab: one warehouse row per SKU, 60s cache so a
  // scrolling phone doesn't hammer Linnworks
  let phoneStockCache = { at: 0, items: null };
  async function phoneStockPayload(fresh) {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    if (!fresh && phoneStockCache.items && Date.now() - phoneStockCache.at < 60 * 1000) {
      return { ok: true, items: phoneStockCache.items };
    }
    const client = new LinnworksClient(cfg.linnworks);
    const items = await withWalmartWfs(cfg, client.listInventory());
    const homeId = cfg.linnworks.locationId;
    const out = items.map(it => {
      const home = (it.levels || []).find(l => l.locationId === homeId) || {};
      const wfsLvl = (it.levels || []).find(l => /wfs/i.test(l.locationName || ''));
      return {
        sku: it.sku, title: it.title || '',
        level: Number(home.stockLevel) || 0,
        inOrders: Number(home.inOrders) || 0,
        min: Number(home.minimumLevel) || 0,
        avail: Number(home.available) || 0,
        wfs: wfsLvl ? (Number(wfsLvl.stockLevel) || 0) : 0,
        ds: !!it.dsPad,
        pad: it.dsPad ? Math.max(0, Number(it.dsPad.value) || 0) : 0,
        img: it.image || '', // Linnworks CDN url; the phone loads it directly
      };
    }).sort((a, b) => b.level - a.level);
    phoneStockCache = { at: Date.now(), items: out };
    return { ok: true, items: out };
  }

  function phoneToken() {
    const p = path.join(app.getPath('userData'), 'phone-token.txt');
    try {
      const t = fs.readFileSync(p, 'utf8').trim();
      if (t) return t;
    } catch { /* first run */ }
    const t = require('crypto').randomBytes(12).toString('hex');
    try { fs.writeFileSync(p, t); } catch { /* best effort */ }
    return t;
  }
  // the REAL LAN address, not whatever adapter enumerates first — the owner's
  // NordVPN tunnel (10.5.0.2) beat the Fios ethernet (192.168.1.229) and the
  // QR pointed phones at an unreachable address (2026-08-17). VPN/virtual
  // adapters are skipped by name; 192.168.* wins, then other private ranges.
  function lanIPv4Candidates() {
    const ifs = require('os').networkInterfaces();
    const out = [];
    for (const [name, list] of Object.entries(ifs)) {
      if (/nord|vpn|tailscale|wsl|vethernet|virtual|hyper-v|docker|loopback|zerotier/i.test(name)) continue;
      for (const i of list || []) {
        if (i.family === 'IPv4' && !i.internal) out.push(i.address);
      }
    }
    const rank = (a) => a.startsWith('192.168.') ? 0 : /^172\.(1[6-9]|2\d|3[01])\./.test(a) ? 1 : a.startsWith('10.') ? 2 : 3;
    out.sort((a, b) => rank(a) - rank(b));
    return out.length ? out : ['127.0.0.1'];
  }
  function startPhoneServer() {
    if (config.load().captureOnly) return;
    const token = phoneToken();
    const tryListen = (port, left) => {
      const srv = require('http').createServer(async (req, res) => {
        const u = new URL(req.url, 'http://x');
        // the home-screen icon is token-exempt: iOS fetches apple-touch-icon
        // without query params, and an icon leaks nothing
        if (u.pathname === '/icon.png') {
          try {
            res.writeHead(200, { 'Content-Type': 'image/png' });
            res.end(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'phone-icon.png')));
          } catch { res.writeHead(404); res.end(); }
          return;
        }
        if (u.searchParams.get('k') !== token) { res.writeHead(403); res.end('Forbidden'); return; }
        const json = (payload) => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(payload));
        };
        if (u.pathname === '/data') {
          try { json(await overviewDataPayload()); } catch (e) { json({ ok: false, error: e.message }); }
          return;
        }
        if (u.pathname === '/orders') {
          try { json(await phoneOrdersPayload()); } catch (e) { json({ ok: false, error: e.message }); }
          return;
        }
        if (u.pathname === '/stock') {
          try { json(await phoneStockPayload(u.searchParams.get('fresh') === '1')); } catch (e) { json({ ok: false, error: e.message }); }
          return;
        }
        if ((u.pathname === '/stock/set' || u.pathname === '/pad/set') && req.method === 'POST') {
          let body = '';
          req.on('data', (c) => { body += c; if (body.length > 10000) req.destroy(); });
          req.on('end', async () => {
            let out;
            try {
              const j = JSON.parse(body || '{}');
              out = u.pathname === '/pad/set'
                ? await dropshipSetPad(j.sku, j.level)
                : await stockSetLevel(j.sku, j.level);
              phoneStockCache = { at: 0, items: null }; // the tab re-reads truth
            } catch (e) { out = { ok: false, error: e.message }; }
            json(out);
          });
          return;
        }
        try {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(path.join(__dirname, '..', 'renderer', 'mobile.html'), 'utf8'));
        } catch { res.writeHead(500); res.end('page missing'); }
      });
      srv.on('error', (e) => {
        if (e.code === 'EADDRINUSE' && left > 0) tryListen(port + 1, left - 1);
      });
      srv.listen(port, '0.0.0.0', () => { phonePortLive = port; phoneUrl = 'up'; });
    };
    tryListen(8484, 5);
  }
  let phonePortLive = 0;
  startPhoneServer();
  // Tailscale is the ANYWHERE address (owner signed both devices in
  // 2026-08-17): the CGNAT 100.64/10 range identifies its adapter — the same
  // range lanIPv4Candidates deliberately skips for the WiFi QR
  function tailscaleIPv4() {
    const ifs = require('os').networkInterfaces();
    for (const list of Object.values(ifs)) {
      for (const i of list || []) {
        if (i.family === 'IPv4' && !i.internal && /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(i.address)) return i.address;
      }
    }
    return '';
  }
  ipcMain.handle('overview:phone', async () => {
    if (!phoneUrl || !phonePortLive) return { ok: false, error: 'Phone dashboard not running.' };
    const token = phoneToken();
    const QR = require('qrcode');
    const opts = { margin: 1, width: 210, color: { dark: '#2f3437', light: '#ffffff' } };
    // addresses re-read on every open: WiFi/VPN state moves under the app
    const urls = lanIPv4Candidates().map(a => `http://${a}:${phonePortLive}/?k=${token}`);
    const qr = await QR.toDataURL(urls[0], opts);
    const tsIp = tailscaleIPv4();
    const tsUrl = tsIp ? `http://${tsIp}:${phonePortLive}/?k=${token}` : '';
    const tsQr = tsUrl ? await QR.toDataURL(tsUrl, opts) : '';
    return { ok: true, url: urls[0], alts: urls.slice(1), qr, tsUrl, tsQr };
  });

  // the one-time cost move runs a little after boot, from a Cost station
  setTimeout(() => {
    const cfg = config.load();
    if (!cfg.captureOnly && cfg.pages && cfg.pages.cost && cfg.linnworks && cfg.linnworks.applicationId) {
      moveCostsOffLinnworks(cfg).catch(e => console.log(`[cost] move off Linnworks failed, retries next boot: ${e.message}`));
    }
  }, 25000);

  // warm the money cards shortly after boot so the Overview never sits on
  // its spinner for the first open of the day
  setTimeout(() => {
    const cfg = config.load();
    if (!cfg.captureOnly && cfg.linnworks && cfg.linnworks.applicationId) {
      // the money pass first (the page's columns hang on it), the year of
      // headers after — both page the same Linnworks endpoint, and side by
      // side they rate-limited each other
      const money = (!overviewCache.money || Date.now() - overviewCache.at > OVERVIEW_TTL_MS)
        ? refreshOverviewMoney(cfg).catch(() => { /* next open retries */ })
        : Promise.resolve();
      money.then(() => {
        if (!overviewHistory.days || Date.now() - overviewHistory.at > OVERVIEW_HISTORY_TTL_MS) {
          refreshOverviewHistory(cfg).catch(() => { /* next open retries */ });
        }
      });
    }
  }, 15000);

  // Inline log editing: one UNIT of one return record. Record-level fields
  // (PO#, date, customer, tracking) apply to the whole record; SKU/condition
  // apply to the unit, splitting a qty>1 line when needed. Stock is
  // corrected only when the unit originally moved stock (targetSku set)
  // and its landing spot changes: -1 old target, +1 new target.
  // a return's stock legs, tolerant of renamed-away landings: a MINUS on a
  // SKU Linnworks no longer knows is skipped with a note — the owner renames
  // SKUs and old log lines keep the old string (hit live 2026-09-21:
  // "No item found for SKU A15-128GB-BLACK-US"). A failed PLUS still throws:
  // stock that should land somewhere must never silently vanish.
  async function applyReturnDeltas(client, cfg, deltas, source, meta) {
    const skipped = [];
    for (const d of deltas) {
      try {
        await client.changeStockLevels([d], cfg.linnworks.locationId, source, meta);
      } catch (e) {
        if (d.delta < 0 && /No item found for SKU/i.test(e.message || '')) {
          skipped.push(`${d.sku} no longer exists (renamed?) — nothing to remove there`);
          continue;
        }
        throw e;
      }
    }
    return skipped;
  }

  ipcMain.handle('returns:editUnit', async (_e, { id, itemIndex, po, day, customer, tracking, sku, condition, note, units, receivedBy, price, settle }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    // with the shared folder on, ids are "<station>:<localId>" — a return
    // owned by ANOTHER desktop edits through the folder, never this db
    const key = String(id);
    const remote = retsync.enabled() && key.includes(':') && retsync.ownerOf(key) !== retsync.stationName();
    const rec = remote ? retsync.getRec(key) : db.getReturn(Number(key.includes(':') ? key.split(':')[1] : key));
    if (!rec) return { ok: false, error: 'Return not found.' };
    const newPo = String(po || '').trim(); // may be empty: PO-less entries are legal
    const newDay = String(day || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDay)) return { ok: false, error: 'Date must look like 2026-08-05.' };
    const createdAt = `${newDay}T${String(rec.created_at).split('T')[1] || '12:00:00.000Z'}`;
    const items = rec.items.slice();
    const ii = Number(itemIndex);
    const newSku = String(sku || '').trim();
    const newCond = String(condition || '').trim() || 'new';
    const newNote = String(note || '').trim().slice(0, 300);
    const newQty = Math.max(1, parseInt(units, 10) || 1);
    // price / dispute settlement: undefined = caller predates the fields,
    // keep what the line has; anything else (including '') re-parses to $
    const money = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);
    const newPrice = price === undefined ? null : money(price);
    const newSettle = settle === undefined ? null : money(settle);
    let recordNote = rec.note;
    let stockNote = '';
    try {
      if (ii >= 0) {
        const it = items[ii];
        if (!it) return { ok: false, error: 'Return line not found.' };
        if (!newSku) return { ok: false, error: 'Pick the returned SKU.' };
        // Scrap keeps its serial (owner 2026-12-04): a line that becomes
        // Scrap needs one at the front of its note, and an edit may not
        // take it away. Scrap lines saved without one before that day stay
        // editable as they are — checked before any stock moves.
        if (newCond === 'scrap' && !scrapSerial(newNote) && (it.condition !== 'scrap' || scrapSerial(it.note))) {
          return { ok: false, error: `${SCRAP_SERIAL_MSG}.` };
        }
        const oldQty = Number(it.qty) || 1;
        const changed = newSku !== it.sku || newCond !== it.condition;
        let newTarget = it.targetSku || '';
        // resolve the landing on any change, AND on a line that never had
        // one (owner 2026-09-18: a log-only line took "Scrap" silently with
        // no scrap listing and no stock move — pick/create must gate grade
        // changes, and an old log-only line heals on its next edit)
        if (changed || !it.targetSku) {
          if (newCond === 'new') {
            // restocks only as a real listing; unknown SKUs log with no stock
            const skus = await getInventorySkus(cfg).catch(() => []);
            newTarget = skus.some(s => String(s).toUpperCase() === newSku.toUpperCase()) ? newSku : '';
          } else if (newCond === 'different') {
            // the line's "received" (what actually came back) decides:
            // a real listing restocks itself, anything else logs with no
            // stock (never an error). Editing the SKU cell edits the
            // ORDERED item; the received text rides along unchanged.
            const came = String(it.received || newSku);
            const skus = await getInventorySkus(cfg).catch(() => []);
            newTarget = skus.some(s => String(s).toUpperCase() === came.toUpperCase()) ? came : '';
          } else {
            const skus = await getInventorySkus(cfg).catch(() => []);
            newTarget = (db.resolveConditionTargets(newSku, skus) || {})[newCond] || '';
            if (!newTarget) {
              // an explicit grade/SKU change must land somewhere; an
              // unrelated edit (note, price) on a stuck line stays log-only
              if (changed) return { ok: false, error: `No ${newCond} listing mapped for ${newSku} — pick or create one first.` };
              newTarget = '';
            }
          }
        }
        // stock corrections: target moved (swap old qty out, new qty in),
        // target GONE (a Different return of unlisted junk: old stock out),
        // or quantity changed on the same target (delta the difference).
        // A line that never restocked (log-only) gains its landing now.
        const deltas = [];
        if (it.targetSku) {
          if (newTarget && newTarget !== it.targetSku) {
            deltas.push({ sku: it.targetSku, delta: -oldQty }, { sku: newTarget, delta: newQty });
            stockNote = `stock corrected: -${oldQty} ${it.targetSku}, +${newQty} ${newTarget}`;
          } else if (!newTarget && changed) {
            deltas.push({ sku: it.targetSku, delta: -oldQty });
            stockNote = `stock corrected: -${oldQty} ${it.targetSku} (nothing restocked)`;
          } else if (newQty !== oldQty) {
            deltas.push({ sku: it.targetSku, delta: newQty - oldQty });
            stockNote = `stock corrected: ${newQty > oldQty ? '+' : ''}${newQty - oldQty} ${it.targetSku}`;
          }
        } else if (newTarget) {
          deltas.push({ sku: newTarget, delta: newQty });
          stockNote = `+${newQty} ${newTarget} restocked`;
        }
        if (deltas.length) {
          const client = new LinnworksClient(cfg.linnworks);
          const skipped = await applyReturnDeltas(client, cfg, deltas, 'Capture Station return edit',
            { ref: newPo, by: String(receivedBy || rec.received_by || '').trim().slice(0, 60), note: `${it.condition} → ${newCond}${newSku !== it.sku ? ` · ${it.sku} → ${newSku}` : ''}${newQty !== oldQty ? ` · ${oldQty} → ${newQty} units` : ''}` });
          if (skipped.length) stockNote = `${stockNote}${stockNote ? ' · ' : ''}${skipped.join(' · ')}`;
        }
        items[ii] = {
          ...it, sku: newSku, condition: newCond, targetSku: newTarget, note: newNote, qty: newQty,
          ...(newPrice === null ? {} : { price: newPrice }),
          ...(newSettle === null ? {} : { settle: newSettle }),
        };
      } else {
        // PO-only pseudo row: record fields, plus an item line if a SKU was
        // typed. The unit never bumped stock at receive time (no product
        // was known), so writing one in restocks it now like a normal
        // receive (owner 2026-09-18: rows whose PO didn't match still
        // matter). No landing listing = log-only, never an error.
        recordNote = newNote;
        if (newSku && newCond === 'scrap' && !scrapSerial(newNote)) {
          return { ok: false, error: `${SCRAP_SERIAL_MSG}.` };
        }
        if (newSku) {
          const skus = await getInventorySkus(cfg).catch(() => []);
          const isReal = skus.some(s => String(s).toUpperCase() === newSku.toUpperCase());
          let target = '';
          if (newCond === 'new' || newCond === 'different') target = isReal ? newSku : '';
          else target = (db.resolveConditionTargets(newSku, skus) || {})[newCond] || '';
          if (target) {
            const client = new LinnworksClient(cfg.linnworks);
            await client.changeStockLevels([{ sku: target, delta: newQty }], cfg.linnworks.locationId, 'Capture Station return edit',
              { ref: newPo, by: String(receivedBy || rec.received_by || '').trim().slice(0, 60), note: `${newCond} line added${target !== newSku ? ` · ordered ${newSku}` : ''}` });
            stockNote = `+${newQty} ${target} restocked`;
          }
          items.push({ sku: newSku, condition: newCond, targetSku: target, qty: newQty, price: newPrice || 0, settle: newSettle || 0, note: '' });
        }
      }
      const fields = {
        orderNumber: newPo, createdAt,
        customer: String(customer || '').trim().slice(0, 120),
        tracking: String(tracking || '').trim().slice(0, 100),
        note: recordNote, items, unmatched: rec.unmatched,
        receivedBy: String(receivedBy || '').trim().slice(0, 60),
      };
      if (remote) {
        // the owner's desktop (and everyone else) picks this up on the
        // next folder tick — stock already moved above, Linnworks is global
        retsync.emitPutFor(key, {
          created_at: fields.createdAt, order_number: fields.orderNumber,
          source: rec.source || '', customer: fields.customer, note: fields.note,
          items, unmatched: !!rec.unmatched, tracking: fields.tracking, received_by: fields.receivedBy,
        });
      } else {
        const saved = db.saveReturn(rec.id, fields);
        writeReturnsCsv();
        retsync.emitRow(saved);
      }
      return { ok: true, stockNote };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('returns:deleteUnit', async (_e, { id, itemIndex, removeStock }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const key = String(id);
    const remote = retsync.enabled() && key.includes(':') && retsync.ownerOf(key) !== retsync.stationName();
    const rec = remote ? retsync.getRec(key) : db.getReturn(Number(key.includes(':') ? key.split(':')[1] : key));
    if (!rec) return { ok: false, error: 'Return not found.' };
    // one persistence seam for both worlds: my rows hit the db + csv and
    // snapshot to my file; another station's rows go through the folder only
    const persistDelete = () => {
      if (remote) { retsync.emitDel(key); return; }
      db.deleteReturn(rec.id);
      writeReturnsCsv();
      if (retsync.enabled()) retsync.emitDel(retsync.gidOf(rec.id));
    };
    const persistSave = (items) => {
      const fields = {
        orderNumber: rec.order_number, createdAt: rec.created_at,
        customer: rec.customer, tracking: rec.tracking,
        note: rec.note, items, unmatched: rec.unmatched,
        receivedBy: rec.received_by,
      };
      if (remote) {
        retsync.emitPutFor(key, {
          created_at: rec.created_at, order_number: rec.order_number, source: rec.source || '',
          customer: rec.customer, note: rec.note, items, unmatched: !!rec.unmatched,
          tracking: rec.tracking, received_by: rec.received_by,
        });
        return;
      }
      const saved = db.saveReturn(rec.id, fields);
      writeReturnsCsv();
      retsync.emitRow(saved);
    };
    const ii = Number(itemIndex);
    let stockNote = '';
    try {
      if (ii < 0 || rec.items.length === 0) {
        persistDelete(); // PO-only record: nothing ever moved stock
      } else {
        const it = rec.items[ii];
        if (!it) return { ok: false, error: 'Return line not found.' };
        const qty = Number(it.qty) || 1;
        if (removeStock && it.targetSku) {
          const client = new LinnworksClient(cfg.linnworks);
          const skipped = await applyReturnDeltas(client, cfg,
            [{ sku: it.targetSku, delta: -qty }], 'Capture Station return delete',
            { ref: rec.order_number, by: rec.received_by, note: `${it.condition} line removed` });
          stockNote = skipped.length ? skipped.join(' · ') : `stock corrected: -${qty} ${it.targetSku}`;
        }
        const items = rec.items.slice();
        items.splice(ii, 1); // the row IS the line now — remove it whole
        if (items.length === 0) persistDelete();
        else persistSave(items);
      }
      return { ok: true, stockNote };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Condition targets for one SKU (the unmatched-return path picks the SKU
  // first, so it needs the same engine the order lookup uses per item).
  ipcMain.handle('returns:targets', async (_e, { sku }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const base = String(sku || '').trim();
    if (!base) return { ok: false, error: 'Missing SKU.' };
    try {
      const skus = await getInventorySkus(cfg);
      return { ok: true, targets: db.resolveConditionTargets(base, skus), skus };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // All known mappings for the editor: auto-derived rows from the live
  // inventory's suffix listings, overlaid with the persisted manual picks.
  ipcMain.handle('returns:mappings', async () => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const skus = await getInventorySkus(cfg);
      const bySkuUpper = new Map(skus.map(s => [s.toUpperCase(), s]));
      const rows = new Map(); // baseSku -> { baseSku, conds: { cond: { sku, source } } }
      const ensure = (base) => {
        if (!rows.has(base)) rows.set(base, { baseSku: base, conds: {} });
        return rows.get(base);
      };
      for (const s of skus) {
        for (const [cond, suf] of Object.entries(db.CONDITION_SUFFIX)) {
          const t = bySkuUpper.get(`${s}${suf}`.toUpperCase());
          if (t) ensure(s).conds[cond] = { sku: t, source: 'auto' };
        }
      }
      for (const [base, conds] of Object.entries(db.getConditionMap())) {
        for (const [cond, target] of Object.entries(conds)) {
          ensure(base).conds[cond] = { sku: target, source: 'manual' };
        }
      }
      const mappings = [...rows.values()].sort((a, b) => a.baseSku.localeCompare(b.baseSku));
      return { ok: true, mappings, skus };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('returns:mapSet', async (_e, { baseSku, condition, targetSku }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const base = String(baseSku || '').trim();
    const cond = String(condition || '').trim();
    const target = String(targetSku || '').trim();
    if (!base || !target) return { ok: false, error: 'Missing SKU.' };
    if (!Object.hasOwn(db.CONDITION_SUFFIX, cond)) return { ok: false, error: 'Unknown condition.' };
    try {
      // normalize casing against live inventory when it resolves there
      const skus = await getInventorySkus(cfg);
      const match = skus.find(s => s.toUpperCase() === target.toUpperCase());
      db.saveConditionMapping(base, cond, match || target);
      return { ok: true, targetSku: match || target };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('returns:mapDelete', async (_e, { baseSku, condition }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const base = String(baseSku || '').trim();
    const cond = String(condition || '').trim();
    if (!base || !Object.hasOwn(db.CONDITION_SUFFIX, cond)) return { ok: false, error: 'Unknown mapping.' };
    try {
      db.deleteConditionMapping(base, cond);
      const skus = await getInventorySkus(cfg);
      // report what the mapping falls back to (auto suffix listing, if any)
      return { ok: true, fallback: db.resolveConditionTargets(base, skus)[cond] || '' };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // force = the page's Refresh button: bust the cache and re-page
  ipcMain.handle('sales:query', (_e, { from, to, force }) => querySales(from, to, !!force));
  // what the sales cache already holds for a window, however old, without
  // reading Linnworks: Stock history shows it at once while the full read
  // catches up (owner 2026-12-08: "it takes time to load")
  ipcMain.handle('sales:cached', (_e, { from, to } = {}) => {
    salesCacheLoad();
    const f = Date.parse(`${from}T00:00:00`), t = Date.parse(`${to}T23:59:59.999`);
    if (!salesCache.at || Number.isNaN(f) || Number.isNaN(t) || f < salesCache.from) return { ok: false };
    return { ok: true, lines: salesSlice(f, t), upTo: new Date(Math.min(t, salesCache.to)).toISOString() };
  });
  // one SKU's order lines from its own stock history in Linnworks: a page or
  // two per location instead of every order of the month, so a first open
  // after a restart shows the sales in seconds. The lines carry Linnworks'
  // order number but not the marketplace or its PO; the full read adds those.
  ipcMain.handle('sales:forItem', async (_e, { sku, stockItemId, locationIds, from } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const id = stockItemId || await client.findStockItemIdBySku(String(sku || ''));
      if (!id) return { ok: false, error: 'Not in Linnworks.' };
      const locs = (Array.isArray(locationIds) && locationIds.length ? locationIds : [cfg.linnworks.locationId]).filter(Boolean);
      const since = Date.parse(`${from}T00:00:00`);
      const lines = [];
      for (const locationId of locs) {
        for (let page = 1; page <= 10; page++) {
          const r = await client.call('Stock/GetItemChangesHistory', { stockItemId: id, locationId, entriesPerPage: 200, pageNumber: page });
          const rows = (r && r.Data) || [];
          let older = false;
          for (const x of rows) {
            const str = String(x.Date || '');
            const at = Date.parse(/Z$|[+-]\d\d:?\d\d$/.test(str) ? str : `${str}Z`);
            if (Number.isNaN(at) || at < since) { older = true; continue; }
            const m = /^Order (\d+)/.exec(String(x.Note || ''));
            const qty = -Number(x.ChangeQty);
            if (!m || !(qty > 0)) continue;
            lines.push({ orderNum: m[1], sku: String(sku || '').toUpperCase(), qty, processedOn: new Date(at).toISOString(), locationId });
          }
          if (rows.length < 200 || older) break;
        }
      }
      return { ok: true, lines };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // with the shared folder on, every desktop sees every station's WFS
  // shipments, each row wearing the station that logged it (owner
  // 2026-09-16: "see which user did what"); local SQLite stays this
  // station's own storage, other stations' shipments come from the fold
  ipcMain.handle('wfs:list', () => wfsShipmentsAll(200, 200));
  // id: this station's shipment id, or a shipment key "STATION:id" from
  // wfsShipmentsAll; the mark is kept locally when the shipment is ours and
  // sent to the shared folder so every desktop sees it
  ipcMain.handle('wfs:received', (_e, { id, received }) => {
    const k = wfsrecv.parseKey(id, retsync.stationName() || '');
    if (!Number.isFinite(k.id)) return { ok: false, error: 'Unknown shipment.' };
    const at = received !== false ? new Date().toISOString() : '';
    if (k.own) db.setWfsReceivedAt(k.id, at);
    else if (!retsync.enabled()) return { ok: false, error: 'Turn on Sync to mark another desktop\'s shipment.' };
    retsync.appendAux('wfsrecv', { key: k.key, receivedAt: at, ts: Date.now() });
    return { ok: true, receivedAt: at };
  });
  ipcMain.handle('overview:wfsIgnore', (_e, { sku, pace }) => {
    if (!sku) return { ok: false, error: 'Missing SKU.' };
    const w = { ignoreDays: 7, ...(config.load().wfs || {}) };
    db.setWfsIgnore(sku, w.ignoreDays, pace);
    return { ok: true };
  });
  ipcMain.handle('overview:wfsUnignore', (_e, payload) => {
    db.clearWfsIgnore(payload && payload.sku);
    return { ok: true };
  });
  ipcMain.handle('overview:lowIgnore', (_e, { sku, pace }) => {
    if (!sku) return { ok: false, error: 'Missing SKU.' };
    const w = { ignoreDays: 7, ...(config.load().wfs || {}) };
    db.setWfsIgnore(`LOW:${sku}`, w.ignoreDays, pace);
    return { ok: true };
  });
  ipcMain.handle('overview:lowUnignore', () => {
    db.clearIgnoresByPrefix('LOW:');
    return { ok: true };
  });
  ipcMain.handle('wfs:create', async (_e, payload) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const note = String((payload && payload.note) || '').slice(0, 500);
    const items = ((payload && payload.items) || [])
      .map(i => ({ sku: String(i.sku || '').trim(), channelSku: String(i.channelSku || '').trim().slice(0, 80), gtin: String(i.gtin || '').trim(), qty: Number(i.qty) }))
      .filter(i => i.sku && Number.isInteger(i.qty) && i.qty > 0);
    if (!items.length) return { ok: false, error: 'Add at least one line with a SKU and quantity.' };
    try {
      return { ok: true, id: await wfsLogShipment(cfg, note, items) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // correct a logged shipment: wrong quantity, wrong SKU, wrong note
  // (owner 2026-11-10). The warehouse moves by the DIFFERENCE per SKU —
  // the wholesale-invoice edit rule — so a correction never double-counts:
  // lowering a qty puts units back, a swapped SKU returns the old item's
  // units and takes the new item's. Works on API-logged (Send to WFS)
  // shipments too; it fixes the log and Linnworks only — nothing changes
  // on Walmart's side.
  ipcMain.handle('wfs:update', async (_e, payload) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const k = wfsrecv.parseKey(payload && payload.id, retsync.stationName() || '');
    if (!Number.isFinite(k.id)) return { ok: false, error: 'Unknown shipment.' };
    if (!k.own && !retsync.enabled()) return { ok: false, error: 'Turn on Sync to edit another desktop\'s shipment.' };
    const prev = wfsShipmentsAll().find(s => s.key === k.key);
    if (!prev) return { ok: false, error: 'That shipment is gone already.' };
    const note = String((payload && payload.note) || '').slice(0, 500);
    const items = ((payload && payload.items) || [])
      .map(i => ({ sku: String(i.sku || '').trim(), channelSku: String(i.channelSku || '').trim().slice(0, 80), gtin: String(i.gtin || '').trim(), qty: Number(i.qty) }))
      .filter(i => i.sku && Number.isInteger(i.qty) && i.qty > 0);
    if (!items.length) return { ok: false, error: 'Keep at least one line — or delete the shipment instead.' };
    // aggregate per SKU ignoring case, but send Linnworks the spelled form
    const spelled = new Map();
    const sum = (list) => {
      const m = new Map();
      for (const i of list || []) {
        const up = String(i.sku).toUpperCase();
        if (!spelled.has(up)) spelled.set(up, String(i.sku));
        m.set(up, (m.get(up) || 0) + (Number(i.qty) || 0));
      }
      return m;
    };
    const before = sum(prev.items);
    const after = sum(items);
    const deltas = [];
    for (const up of new Set([...before.keys(), ...after.keys()])) {
      const d = (after.get(up) || 0) - (before.get(up) || 0);
      if (d) deltas.push({ sku: spelled.get(up), delta: -d });
    }
    try {
      if (deltas.length) {
        const client = new LinnworksClient(cfg.linnworks);
        await client.changeStockLevels(deltas, cfg.linnworks.locationId, 'Capture Station WFS shipment edit',
          { note: String(note || prev.note || '').slice(0, 120) });
      }
      if (k.own) db.updateWfsShipment(k.id, { note, items });
      retsync.appendAux('wfsedit', { key: k.key, ts: Date.now(), note, items });
      writeWfsCsv();
      return { ok: true, adjusted: deltas.length };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // delete a logged shipment outright: every unit goes back on the
  // warehouse count. For an API shipment this only clears the log entry —
  // cancelling the inbound order itself happens in Send to WFS / Walmart.
  ipcMain.handle('wfs:delete', async (_e, payload) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const k = wfsrecv.parseKey(payload && payload.id, retsync.stationName() || '');
    if (!Number.isFinite(k.id)) return { ok: false, error: 'Unknown shipment.' };
    if (!k.own && !retsync.enabled()) return { ok: false, error: 'Turn on Sync to delete another desktop\'s shipment.' };
    const prev = wfsShipmentsAll().find(s => s.key === k.key);
    if (!prev) return { ok: false, error: 'That shipment is gone already.' };
    try {
      const back = (prev.items || [])
        .filter(i => Number(i.qty) > 0)
        .map(i => ({ sku: i.sku, delta: Number(i.qty) }));
      if (back.length) {
        const client = new LinnworksClient(cfg.linnworks);
        await client.changeStockLevels(back, cfg.linnworks.locationId, 'Capture Station WFS shipment deleted',
          { note: String(prev.note || '').slice(0, 120) });
      }
      if (k.own) db.deleteWfsShipment(k.id);
      retsync.appendAux('wfsedit', { key: k.key, ts: Date.now(), deleted: true });
      writeWfsCsv();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // units leaving for WFS: off the warehouse in Linnworks, into the local
  // shipment log and the shared folder (WFS Shipments and the Stock row's
  // Send to WFS both come through here)
  async function wfsLogShipment(cfg, note, items) {
    // stock leaves the physical warehouse; WFS FULFILLED is fed by the
    // Linnworks WFS connection itself, so only the primary is adjusted
    const client = new LinnworksClient(cfg.linnworks);
    await client.changeStockLevels(
      items.map(i => ({ sku: i.sku, delta: -i.qty })),
      cfg.linnworks.locationId,
      'Capture Station WFS shipment',
      { note: String(note || '').slice(0, 120) }
    );
    const id = db.createWfsShipment({ note, items });
    // the shared folder hears about it at once (append-only aux log)
    retsync.appendAux('wfs', { id, ts: new Date().toISOString(), note, items });
    writeWfsCsv();
    return id;
  }
  /* ---- Returns › Invoices (owner 2026-12-23): invoices.js; read only on
     Walmart and Linnworks, saved on this computer ---- */
  const ivOff = () => { const c = config.load(); return c.captureOnly || !(c.pages && c.pages.returns); };
  const ivStore = require('./invoices').create(app.getPath('userData'));
  const ivCall = (name, fn) => ipcMain.handle(name, async (_e, p) => {
    if (ivOff()) return { ok: false, error: 'Returns is off on this computer.' };
    try { return await fn(p || {}); } catch (e) { return { ok: false, error: e.message }; }
  });
  ivCall('invoices:list', () => {
    const d = ivStore.list();
    // before the first save, your details start from the Ship tab's ship-from
    const s = (config.load().ups || {}).shipFrom || {};
    const vendor = d.vendor || {
      vendorName: s.company || 'Digital World Shop', vendorAddress: [s.line1, s.line2].filter(Boolean).join(', '),
      vendorCity: [s.city, [s.state, s.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '), vendorPhone: s.phone || '', vendorEmail: s.email || '',
    };
    return { ok: true, ...d, vendor };
  });
  ivCall('invoices:fill', ({ po }) => {
    const cfg = config.load();
    const w = cfg.walmart || {};
    return require('./invoices').lookup(po, {
      walmart: w.clientId && w.clientSecret ? (ref) => new walmart.WalmartClient(w).rawOrder(ref) : null,
      linnworks: (ref) => new LinnworksClient(cfg.linnworks).findOrderForLabel(ref, [cfg.linnworks.locationId, (cfg.stockRouting || {}).fallbackLocationId]),
    });
  });
  ivCall('invoices:save', ({ invoice, setVendor }) => ({ ok: true, ...ivStore.save(invoice, setVendor) }));
  ivCall('invoices:delete', ({ id }) => ({ ok: true, ...ivStore.remove(id) }));
  // the saved invoice on paper: the system print dialog, or a PDF
  ivCall('invoices:paper', async ({ id, pdf }) => {
    const inv = ivStore.list().invoices.find(x => x.id === id);
    if (!inv) return { ok: false, error: 'Save the invoice first.' };
    let file = '';
    if (pdf) {
      const pick = await dialog.showSaveDialog(win, { title: 'Save as PDF', defaultPath: path.join(app.getPath('documents'), `${inv.number.replace(/[^\w.-]+/g, '_')}.pdf`), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
      if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
      file = pick.filePath;
    }
    const pw = new BrowserWindow({ show: false, width: 850, height: 1100, webPreferences: { sandbox: true, contextIsolation: true } });
    try {
      await loadPrintPage(pw, invoicePaper(inv));
      if (pdf) {
        fs.writeFileSync(file, await pw.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true }));
        shell.openPath(file);
        return { ok: true, path: file };
      }
      const printed = await new Promise((resolve, reject) => {
        pw.webContents.print({ silent: false, printBackground: true, pageSize: 'Letter' },
          (success, reason) => (success || /cancel/i.test(reason || '') ? resolve(success) : reject(new Error(reason || 'Print failed'))));
      });
      return { ok: true, printed };
    } finally {
      pw.destroy();
    }
  });
  /* ---- Ship › Manifest (owner 2026-12-23: the Package Manifest app):
     manifest.js, dropshiplabels.js, insurance.js. Read only on Linnworks and
     Walmart. ---- */
  const manifest = require('./manifest');
  const pmStore = manifest.create(app.getPath('userData'));
  const pmCall = (name, fn) => ipcMain.handle(name, async (_e, p) => {
    const c = config.load();
    if (c.captureOnly || !(c.pages && c.pages.ship)) return { ok: false, error: 'Ship is off on this computer.' };
    try { return await fn(p || {}); } catch (e) { return { ok: false, error: e.message }; }
  });
  const pmBusiness = () => {
    const c = config.load(), s = (c.ups || {}).shipFrom || {}, m = c.manifest || {};
    return { name: m.businessName || s.company || 'Digital World Shop', address: m.businessAddress || [s.line1, s.line2, s.city, [s.state, s.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ') };
  };
  // Walmart's own orders of the last days, for the tracking numbers of labels
  // bought on Seller Center. Kept ten minutes, in memory.
  let pmWm = { days: 0, at: 0, orders: [], read: null };
  function pmWalmart(days) {
    const w = config.load().walmart || {};
    if (!w.clientId || !w.clientSecret) return Promise.reject(new Error('The Walmart keys are not set (Settings › Shipping).'));
    if (pmWm.days >= days && Date.now() - pmWm.at < 600000) return Promise.resolve(pmWm.orders);
    if (pmWm.read && pmWm.reading >= days) return pmWm.read;
    pmWm.reading = days;
    const read = new walmart.WalmartClient(w).sellerOrdersSince(new Date(Date.now() - days * 86400000).toISOString())
      .then(orders => { pmWm = { days, at: Date.now(), orders, read: null }; return orders; })
      .finally(() => { if (pmWm.read === read) pmWm.read = null; });
    pmWm.read = read;
    return read;
  }
  // every tracking number the app knows, with its order. Built again after a
  // minute, not on every scan: it reads the other computers' files
  let pmIdx = { at: 0, map: null };
  function pmIndex(fresh) {
    if (fresh || !pmIdx.map || Date.now() - pmIdx.at > 60000) pmIdx = { at: Date.now(), map: pmIndexRead() };
    return pmIdx.map;
  }
  function pmIndexRead() {
    labelshare.refresh();
    const cfg = config.load();
    const day = db.localDay(new Date(Date.now() - 30 * 86400000));
    const home = cfg.linnworks.locationId, away = (cfg.stockRouting || {}).fallbackLocationId;
    const caps = [...db.rowsInDays(day, '9999-99-99'), ...foreignCaptures(day, '9999-99-99')].filter(r => r.tracking);
    const itemsOf = new Map(caps.filter(r => (r.items || []).length).map(r => [String(r.order_number), r]));
    const labels = [...db.shipLabelsForShare(day), ...labelshare.listFar(day)].filter(l => l.kind === 'ship' && l.tracking && !l.voided_at && !l.test);
    salesCacheLoad();
    const sales = new Map();
    for (const l of salesCache.lines) {
      if (!l.tracking || String(l.processedOn) < day) continue;
      const k = `${l.orderId}`;
      if (!sales.has(k)) sales.set(k, { tracking: l.tracking, order: l.reference, items: [], dropship: !!away && away !== home && l.locationId === away });
      sales.get(k).items.push({ sku: l.sku, qty: l.qty });
    }
    const wm = pmWm.orders.map(o => require('./wmmissed').readOrder(o)).flatMap(f => f.lines.filter(l => l.tracking).map(l => ({ tracking: l.tracking, order: f.po, sku: l.sku, qty: l.live })));
    const wmBy = new Map();
    for (const l of wm) { const e = wmBy.get(l.tracking) || { ...l, items: [] }; e.items.push({ sku: l.sku, qty: l.qty }); wmBy.set(l.tracking, e); }
    return manifest.index([
      ...labels.map(l => { const r = itemsOf.get(String(l.reference)) || {}; return { tracking: l.tracking, order: l.reference, items: r.items }; }),
      ...caps.map(r => ({ tracking: r.tracking, order: r.order_number, items: r.items, dropship: !!(orderMeta[String(r.order_number)] || {}).dropship })),
      ...sales.values(),
      ...wmBy.values(),
    ]);
  }
  function pmReturnsIndex() {
    return manifest.index(retsync.list().filter(r => r.tracking).map(r => ({ tracking: r.tracking, order: r.order_number, items: r.items })));
  }
  // each line with the SKU its tracking number belongs to, for the Description
  function pmState(list) {
    const idx = list === 'returns' ? pmReturnsIndex() : pmIndex();
    const rows = pmStore.rows(list).map(r => ({ ...r, sku: manifest.skuText((idx.get(r.t.toUpperCase()) || {}).items) }));
    return { ok: true, list, rows, scanned: pmStore.scanned(list), carrier: (config.load().manifest || {}).carrier === 'FedEx' ? 'FedEx' : 'UPS', business: pmBusiness() };
  }
  // the newest processed orders and Walmart's own, read behind the page
  pmCall('manifest:list', async ({ list, fresh }) => {
    if (fresh && list !== 'returns') {
      const day = db.localDay(new Date());
      await Promise.allSettled([querySales(day, day), pmWalmart(7)]);
      pmIndex(true);
    }
    return pmState(list);
  });
  pmCall('manifest:add', ({ list, values }) => { pmStore.add(list, [].concat(values || [])); return pmState(list); });
  pmCall('manifest:remove', ({ list, ids }) => { pmStore.remove(list, [].concat(ids || [])); return pmState(list); });
  pmCall('manifest:blank', ({ list }) => { pmStore.blank(list); return pmState(list); });
  pmCall('manifest:set', ({ list, id, t, note, on }) => { pmStore.set(list, id, { t, note, on }); return pmState(list); });
  pmCall('manifest:clear', ({ list }) => { pmStore.clear(list); return pmState(list); });
  pmCall('manifest:carrier', ({ list, carrier }) => { config.save({ manifest: { carrier: carrier === 'FedEx' ? 'FedEx' : 'UPS' } }); return pmState(list); });
  async function pmPrint(html) {
    const pw = new BrowserWindow({ show: false, width: 850, height: 1100, webPreferences: { sandbox: true, contextIsolation: true } });
    try {
      await loadPrintPage(pw, html);
      return await new Promise((resolve, reject) => {
        pw.webContents.print({ silent: false, printBackground: true, pageSize: 'Letter' },
          (success, reason) => (success || /cancel/i.test(reason || '') ? resolve(success) : reject(new Error(reason || 'Print failed'))));
      });
    } finally { pw.destroy(); }
  }
  // the email first, then the driver's sheet; an email that fails never holds
  // up the paper. Doubles stop both, whatever the page thought.
  pmCall('manifest:send', async ({ list, name, address, date, time, notes }) => {
    const { rows: all, carrier, business: b } = pmState(list);
    const rows = all.filter(r => r.t); // an added row left empty is no package
    if (!rows.length) return { ok: false, error: 'Scan at least one package first.' };
    if (manifest.duplicates(rows).length) return { ok: false, duplicates: true, error: 'Take out the duplicates first.' };
    const settings = config.load().manifest || {};
    const business = { name: name === undefined ? b.name : String(name), address: address === undefined ? b.address : String(address) };
    const now = manifest.today();
    const when = { date: date || now.date, time: time || now.time };
    let emailed = false;
    let error = manifest.emailMissing(settings);
    if (!error) {
      try { await manifest.send(settings, manifest.payload({ kind: list, rows, carrier, business, settings, ...when })); emailed = true; } catch (e) { error = `Not emailed: ${e.message}.`; }
    }
    if (list === 'returns') return emailed ? { ok: true, emailed, to: settings.toEmail } : { ok: false, error };
    let printed = false;
    try { printed = await pmPrint(manifest.manifestHtml({ carrier, business, rows, ...when, notes })); } catch (e) { return { ok: false, emailed, error: `${emailed ? 'Emailed, but not printed' : 'Not printed'}: ${e.message}${error ? ` ${error}` : ''}` }; }
    return { ok: true, emailed, printed, to: settings.toEmail, error };
  });
  pmCall('serials:print', async ({ title, headers, rows }) => {
    if (!Array.isArray(rows) || !rows.length) return { ok: false, error: 'Nothing scanned yet.' };
    if (manifest.duplicates(rows, (r) => r[0]).length) return { ok: false, error: 'Take out the duplicates first.' };
    return { ok: true, printed: await pmPrint(manifest.sheetHtml({ title: String(title || 'Scan'), headers: [].concat(headers || []), rows })) };
  });

  // Insurance: Seller Center's PO file in, InsureShield's SmartUpload file out
  pmCall('insurance:read', ({ name, data }) => ({ ok: true, file: String(name || ''), ...require('./insurance').read(require('./shipfile').xlsxSheets(Buffer.from(String(data || ''), 'base64'))) }));
  pmCall('insurance:file', async ({ shipments, service, from }) => {
    const list = [].concat(shipments || []);
    if (!list.length) return { ok: false, error: 'No shipment is over that amount.' };
    const pick = await dialog.showSaveDialog(win, { title: 'Save the SmartUpload file', defaultPath: path.join(app.getPath('downloads'), `SmartUpload_${db.localDay(new Date())}.xlsx`), filters: [{ name: 'Excel', extensions: ['xlsx'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(pick.filePath, require('./insurance').workbook(list, service, from || {}));
    shell.showItemInFolder(pick.filePath);
    return { ok: true, count: list.length };
  });

  // Dropship labels: the PDFs stay in memory until the list is cleared
  const dlFiles = new Map(); // id -> { bytes, sig }
  const dlPixels = (jpeg) => {
    const img = nativeImage.createFromBuffer(jpeg);
    if (img.isEmpty()) return null;
    const small = img.resize({ height: 600 });
    const s = small.getSize(1);
    return { data: small.toBitmap({ scaleFactor: 1 }), width: s.width, height: s.height };
  };
  pmCall('droplabels:add', async ({ files }) => {
    const out = { ok: true, items: [], doubles: [], bad: [] };
    for (const f of [].concat(files || [])) {
      const bytes = Buffer.from(String(f.data || ''), 'base64');
      const sig = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
      if ([...dlFiles.values()].some(x => x.sig === sig)) { out.doubles.push(f.name); continue; }
      try {
        const info = await require('./dropshiplabels').read(bytes, dlPixels);
        const id = require('node:crypto').randomUUID();
        dlFiles.set(id, { bytes, sig });
        out.items.push({ id, name: String(f.name || 'label.pdf'), ...info });
      } catch { out.bad.push(f.name); }
    }
    return out;
  });
  pmCall('droplabels:forget', ({ ids }) => { for (const id of ids || [...dlFiles.keys()]) dlFiles.delete(id); return { ok: true }; });
  // the order behind a label's last four digits; Walmart is asked when the
  // app's own records don't know it
  pmCall('droplabels:find', async ({ last4 }) => {
    let hit = manifest.byLast4(pmIndex(), last4);
    if (hit.count !== 1) { await pmWalmart(14).catch(() => {}); hit = manifest.byLast4(pmIndex(true), last4); }
    return { ok: true, ...hit };
  });
  pmCall('droplabels:combine', async ({ items, hide, stamp }) => {
    const list = [].concat(items || []).map(i => ({ bytes: (dlFiles.get(i.id) || {}).bytes, type: i.type, skus: (i.skus || []).map(s => ({ sku: String(s.sku || '').trim(), qty: Math.max(1, parseInt(s.qty, 10) || 1) })) }));
    if (!list.length) return { ok: false, error: 'Add a label first.' };
    if (list.some(i => !i.bytes)) return { ok: false, error: 'A label is no longer in memory. Clear the list and add them again.' };
    const { pdf, unmarked } = await require('./dropshiplabels').combine(list, { hide: !!hide, stamp: !!stamp });
    const pick = await dialog.showSaveDialog(win, { title: 'Save the labels', defaultPath: path.join(app.getPath('downloads'), `Dropship_Labels_${db.localDay(new Date())}.pdf`), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(pick.filePath, pdf);
    shell.showItemInFolder(pick.filePath);
    return { ok: true, count: list.length, unmarked: unmarked.map(n => n + 1) };
  });
  pmCall('droplabels:copy', ({ text, html }) => { clipboard.write({ text: String(text || ''), html: String(html || '') }); return { ok: true }; });

  /* ---- Customers (owner 2026-12-14) ---- */
  const cuOff = () => !cuOn(config.load());
  ipcMain.handle('customers:list', () => {
    if (cuOff()) return { ok: false, error: 'Customers is off on this computer.' };
    cuSeedSamples();
    syncCustomers();
    return { ok: true, customers: db.cuList(), bigOrderUnits: Number((config.load().customers || {}).bigOrderUnits) || 5 };
  });
  // look for large orders now (the page's first open, or its refresh)
  ipcMain.handle('customers:scan', async () => {
    if (cuOff()) return { ok: false, error: 'Customers is off on this computer.' };
    const res = await customersScanQueued();
    return { ...res, customers: db.cuList() };
  });
  ipcMain.handle('customers:save', (_e, rec) => {
    if (cuOff()) return { ok: false, error: 'Customers is off on this computer.' };
    const name = String((rec && rec.name) || '').trim();
    const company = String((rec && rec.company) || '').trim();
    if (!name && !company) return { ok: false, error: 'Give the customer a name or a company.' };
    const prev = rec && rec.gid ? db.cuGet(rec.gid) : null;
    const now = new Date().toISOString();
    const row = cuPut({
      ...(prev || { gid: db.wsGid(stockLogComputer()), created_at: now, orders: [], auto: 0, channel: '' }),
      name, company, email: rec.email, phone: rec.phone, address: rec.address, notes: rec.notes, tags: rec.tags,
      updated_at: now, deleted: 0,
    });
    return row ? { ok: true, customer: row } : { ok: false, error: 'Could not save the customer.' };
  });
  ipcMain.handle('customers:delete', (_e, { gid }) => {
    if (cuOff()) return { ok: false, error: 'Customers is off on this computer.' };
    const prev = db.cuGet(gid);
    if (!prev || prev.deleted) return { ok: false, error: 'That customer is gone already.' };
    cuPut({ ...prev, deleted: 1, updated_at: new Date().toISOString() });
    return { ok: true };
  });
  // every processed order Linnworks finds for this customer, any age: a
  // search by their email, else their name, keeping only the orders whose
  // buyer really is them (the search also matches other fields)
  ipcMain.handle('customers:history', async (_e, { gid }) => {
    const cfg = config.load();
    if (!cuOn(cfg)) return { ok: false, error: 'Customers is off on this computer.' };
    const c = db.cuGet(gid);
    if (!c || c.deleted) return { ok: false, error: 'That customer is gone.' };
    if (String(gid).startsWith('SAMPLE:')) return { ok: true, customer: c };
    const email = String(c.email || '').trim().toLowerCase();
    const name = String(c.name || '').trim().toLowerCase();
    const term = email || String(c.name || '').trim();
    if (!term) return { ok: true, customer: c };
    const run = salesWalk.then(async () => {
      const client = new LinnworksClient(cfg.linnworks);
      const ids = await client.searchProcessedIds(term, 200);
      const known = new Set((c.orders || []).map(o => o.orderId));
      const orders = await client.ordersWithBuyer(ids.filter(id => !known.has(id)));
      const mine = orders.filter(o => email ? String(o.buyer.email).trim().toLowerCase() === email : String(o.buyer.name).trim().toLowerCase() === name);
      if (!mine.length) return db.cuGet(gid);
      const cur = db.cuGet(gid);
      return cuPut({ ...cur, orders: [...mine.map(o => ({ orderId: o.orderId, reference: o.reference, source: o.source, day: o.day, lines: o.lines })), ...(cur.orders || [])], updated_at: new Date().toISOString() }) || db.cuGet(gid);
    });
    salesWalk = run.catch(() => {});
    try { return { ok: true, customer: await run }; } catch (e) { return { ok: false, error: e.message, customer: c }; }
  });

  /* ---- wholesale invoices: customers, invoices, serial numbers ---- */
  const wsStation = () => stockLogComputer();
  const wsOff = () => { const c = config.load(); return c.captureOnly || !(c.pages && c.pages.wholesale); };
  ipcMain.handle('wholesale:customers', () => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    syncWholesale();
    return { ok: true, customers: db.wsListCustomers() };
  });
  ipcMain.handle('wholesale:customerSave', (_e, rec) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const name = String((rec && rec.name) || '').trim();
    if (!name) return { ok: false, error: 'The customer needs a name.' };
    const gid = String((rec && rec.gid) || '').trim();
    const prev = gid ? db.wsGetCustomer(gid) : null;
    const row = wsPut('wholesale-customers', {
      gid: prev ? prev.gid : db.wsGid(wsStation()), name,
      contact: rec.contact, email: rec.email, phone: rec.phone, address: rec.address,
      created_at: prev ? prev.created_at : wsNow(), updated_at: wsNow(), deleted: 0,
    });
    return row ? { ok: true, customer: row } : { ok: false, error: 'Could not save the customer.' };
  });
  ipcMain.handle('wholesale:customerDelete', (_e, { gid }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const prev = db.wsGetCustomer(gid);
    if (!prev) return { ok: false, error: 'That customer is gone already.' };
    wsPut('wholesale-customers', { ...prev, deleted: 1, updated_at: wsNow() });
    return { ok: true };
  });
  ipcMain.handle('wholesale:list', () => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    syncWholesale();
    return { ok: true, invoices: db.wsListInvoices(1000), serialCounts: db.wsSerialCounts(), nextNumber: db.wsNextNumber(), station: wsStation() };
  });
  ipcMain.handle('wholesale:get', (_e, { gid }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    syncWholesale();
    const inv = db.wsGetInvoice(gid);
    return inv ? { ok: true, invoice: inv, serialCounts: db.wsSerialCounts(gid), customer: db.wsGetCustomer(inv.customer_gid) } : { ok: false, error: 'That invoice no longer exists.' };
  });
  // Save = the stock leaves the warehouse. A new invoice deducts every line;
  // an edit applies only the difference per SKU, so re-saving never
  // double-deducts. Price, shipping, note and even the customer may be
  // blank: this is inventory first (owner 2026-09-30).
  ipcMain.handle('wholesale:save', async (_e, rec) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const cfg = config.load();
    const lines = db.wsCleanLines(rec && rec.lines);
    if (!lines.length) return { ok: false, error: 'Add at least one line with a SKU and a quantity.' };
    const gid = String((rec && rec.gid) || '').trim();
    const prev = gid ? db.wsGetInvoice(gid) : null;
    if (prev && prev.voided_at) return { ok: false, error: 'This invoice was voided — start a new one.' };
    const number = String((rec && rec.number) || '').trim().slice(0, 40);
    const customerName = String((rec && rec.customerName) || '').trim().slice(0, 120);
    // per-SKU difference against what the previous save already took
    const before = new Map();
    for (const l of prev ? prev.lines : []) before.set(l.sku, (before.get(l.sku) || 0) + l.qty);
    const after = new Map();
    for (const l of lines) after.set(l.sku, (after.get(l.sku) || 0) + l.qty);
    const deltas = [];
    for (const sku of new Set([...before.keys(), ...after.keys()])) {
      const d = (after.get(sku) || 0) - (before.get(sku) || 0);
      if (d) deltas.push({ sku, delta: -d });
    }
    try {
      if (deltas.length) {
        const client = new LinnworksClient(cfg.linnworks);
        await client.changeStockLevels(deltas, cfg.linnworks.locationId, 'Capture Station wholesale invoice',
          { reason: 'wholesale', ref: number, note: customerName || 'wholesale', by: String((rec && rec.by) || '').slice(0, 12) });
      }
      const now = wsNow();
      const row = wsPut('wholesale-invoices', {
        gid: prev ? prev.gid : (gid || db.wsGid(wsStation())), number,
        created_at: prev ? prev.created_at : (rec && rec.date && !Number.isNaN(Date.parse(rec.date)) ? new Date(rec.date).toISOString() : now),
        customer_gid: String((rec && rec.customerGid) || '').slice(0, 80), customer_name: customerName, lines,
        note: rec.note, carrier: rec.carrier, tracking: rec.tracking, shipping: rec.shipping,
        station: prev ? prev.station : wsStation(), by: rec.by, voided_at: '', updated_at: now,
      });
      writeWholesaleCsv();
      return { ok: true, invoice: row ? db.wsGetInvoice(row.gid) : null };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Void = the undo: every unit goes back on the shelf, the invoice stays
  // as a struck-through record
  ipcMain.handle('wholesale:void', async (_e, { gid }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const cfg = config.load();
    const inv = db.wsGetInvoice(gid);
    if (!inv) return { ok: false, error: 'That invoice no longer exists.' };
    if (inv.voided_at) return { ok: true, invoice: inv };
    try {
      const back = new Map();
      for (const l of inv.lines) back.set(l.sku, (back.get(l.sku) || 0) + l.qty);
      const client = new LinnworksClient(cfg.linnworks);
      await client.changeStockLevels([...back].map(([sku, qty]) => ({ sku, delta: qty })), cfg.linnworks.locationId,
        'Capture Station wholesale void', { reason: 'wholesale-void', ref: inv.number, note: `${inv.customer_name || 'wholesale'} · voided` });
      wsPut('wholesale-invoices', { ...inv, voided_at: wsNow(), updated_at: wsNow() });
      writeWholesaleCsv();
      return { ok: true, invoice: db.wsGetInvoice(gid) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // serials: every scan is its own record, saved the moment it lands
  ipcMain.handle('wholesale:serials', (_e, { invoiceGid, sku }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    syncWholesale();
    return { ok: true, serials: db.wsListSerials(invoiceGid, sku) };
  });
  ipcMain.handle('wholesale:serialAdd', (_e, { invoiceGid, sku, serial }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const inv = String(invoiceGid || '').trim(), s = String(sku || '').trim().toUpperCase(), v = String(serial || '').trim();
    if (!inv || !s) return { ok: false, error: 'Pick a SKU first.' };
    if (!v) return { ok: false, error: 'Nothing scanned.' };
    const dup = db.wsListSerials(inv).find(x => x.serial.toUpperCase() === v.toUpperCase());
    if (dup) return { ok: false, duplicate: true, error: `${v} is already on this invoice (${dup.sku}).`, serials: db.wsListSerials(inv, s) };
    const now = wsNow();
    const row = wsPut('wholesale-serials', { gid: db.wsGid(wsStation()), invoice_gid: inv, sku: s, serial: v, created_at: now, updated_at: now, deleted: 0 });
    if (db.wsGetInvoice(inv)) writeWholesaleCsv();
    return row ? { ok: true, serial: row, serials: db.wsListSerials(inv, s) } : { ok: false, error: 'Could not save the serial.' };
  });
  ipcMain.handle('wholesale:serialDelete', (_e, { gid }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const prev = db.wsGetSerial(gid);
    if (!prev) return { ok: true };
    wsPut('wholesale-serials', { ...prev, deleted: 1, updated_at: wsNow() });
    if (db.wsGetInvoice(prev.invoice_gid)) writeWholesaleCsv();
    return { ok: true, serials: db.wsListSerials(prev.invoice_gid, prev.sku) };
  });
  // a cancelled new invoice takes its scanned-but-never-saved serials with it
  ipcMain.handle('wholesale:discardDraft', (_e, { invoiceGid }) => {
    if (wsOff()) return { ok: false };
    if (db.wsGetInvoice(invoiceGid)) return { ok: true, kept: true };
    for (const sn of db.wsListSerials(invoiceGid)) wsPut('wholesale-serials', { ...sn, deleted: 1, updated_at: wsNow() });
    return { ok: true };
  });
  ipcMain.handle('wholesale:serialsCsv', async (_e, { invoiceGid, sku }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const inv = db.wsGetInvoice(invoiceGid);
    const serials = db.wsListSerials(invoiceGid, sku || '');
    if (!serials.length) return { ok: false, error: 'No serial numbers to export yet.' };
    const name = `serials-${(inv && inv.number) || 'draft'}${sku ? `-${String(sku).toUpperCase()}` : ''}.csv`;
    const pick = await dialog.showSaveDialog(win, { title: 'Export serial numbers', defaultPath: path.join(app.getPath('documents'), name), filters: [{ name: 'CSV', extensions: ['csv'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    const lines = ['invoice,customer,sku,serial,logged_at'];
    for (const x of serials.slice().reverse()) lines.push([inv ? inv.number : '', inv ? inv.customer_name : '', x.sku, x.serial, x.created_at].map(csvEscape).join(','));
    try { fs.writeFileSync(pick.filePath, lines.join('\r\n'), 'utf8'); } catch (e) { return { ok: false, error: e.message }; }
    return { ok: true, path: pick.filePath, count: serials.length };
  });
  // Print / Save as PDF: render the paper off-screen, let the owner pick
  // where the PDF goes, then open it
  ipcMain.handle('wholesale:print', async (_e, { gid }) => {
    if (wsOff()) return { ok: false, error: 'Wholesale is off on this station.' };
    const inv = db.wsGetInvoice(gid);
    if (!inv) return { ok: false, error: 'Save the invoice first.' };
    const html = wholesaleInvoiceHtml(inv, db.wsListSerials(gid));
    const pick = await dialog.showSaveDialog(win, { title: 'Save invoice as PDF', defaultPath: path.join(app.getPath('documents'), `Invoice-${inv.number || inv.day}.pdf`), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    const pw = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
    try {
      await pw.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const pdf = await pw.webContents.printToPDF({ printBackground: true, pageSize: 'Letter', margins: { marginType: 'default' } });
      fs.writeFileSync(pick.filePath, pdf);
      shell.openPath(pick.filePath);
      return { ok: true, path: pick.filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    } finally {
      pw.destroy();
    }
  });
  /* ---- Ship tab (owner 2026-10-19): UPS labels from a PO# or a typed
     address, rated on BOTH companies' UPS accounts side by side; the PO#
     is always Ref 1, the declared value is the owner's call ---- */
  const shipOff = () => { const c = config.load(); return c.captureOnly || !(c.pages && c.pages.ship); };
  const upsReady = (a) => !!(a && a.clientId && a.clientSecret && a.accountNumber);
  const upsName = (a) => String(a.name || '').trim() || `UPS account ${String(a.id).toUpperCase()}`;
  const shipParty = (x) => {
    const out = {};
    for (const f of ['name', 'company', 'line1', 'line2', 'city', 'state', 'zip', 'phone', 'email']) out[f] = String((x && x[f]) || '').trim().slice(0, 120);
    return out;
  };
  const shipPkg = (p) => ({
    weight: Math.max(0, Number(p && p.weight) || 0),
    length: Math.max(0, Number(p && p.length) || 0),
    width: Math.max(0, Number(p && p.width) || 0),
    height: Math.max(0, Number(p && p.height) || 0),
  });
  // everything a rate or a label needs, checked up front so UPS errors are
  // only ever about UPS
  function shipInput(payload) {
    const cfg = config.load();
    const u = cfg.ups || {};
    const kind = payload && payload.kind === 'return' ? 'return' : 'ship';
    const other = shipParty(payload && payload.party);
    const pkg = shipPkg(payload && payload.pkg);
    const p0 = ups.addressProblem(u.shipFrom);
    if (p0) return { error: `Ship-from address: ${p0.toLowerCase()} (Settings › Shipping).` };
    if (kind === 'return') {
      const p1 = ups.addressProblem(u.returnTo);
      if (p1) return { error: `Return address: ${p1.toLowerCase()} (Settings › Shipping).` };
    }
    const p2 = ups.addressProblem(other);
    if (p2) return { error: `${kind === 'return' ? 'Their' : 'Ship-to'} address: ${p2.toLowerCase()}.` };
    if (!(pkg.weight > 0)) return { error: 'Enter the weight.' };
    if (pkg.weight > 150) return { error: 'UPS takes up to 150 lb per package.' };
    // a signature on delivery (owner 2026-11-24): the customer signs, so
    // never on a return label, which comes back to us
    const signature = kind === 'ship' && !!(payload && payload.signature);
    return { cfg, u, input: { kind, shipFrom: u.shipFrom, returnTo: u.returnTo, other, pkg, value: Math.max(0, Number(payload && payload.value) || 0), signature } };
  }

  ipcMain.handle('ship:info', () => {
    const u = config.load().ups || {};
    return {
      ok: true,
      test: !!u.test,
      printer: u.printer || '',
      boxes: u.boxes || [],
      shipFrom: u.shipFrom || {},
      returnTo: u.returnTo || {},
      shipFromProblem: ups.addressProblem(u.shipFrom),
      returnToProblem: ups.addressProblem(u.returnTo),
      accounts: (u.accounts || []).map(a => ({ id: a.id, name: upsName(a), ready: upsReady(a), tail: String(a.accountNumber || '').slice(-4).toUpperCase() })),
    };
  });

  // Box sizes saved from the form (owner 2026-11-24: "allow me to add custom
  // dimensions and save them"). They live with this computer's Shipping
  // settings; a name already on the list takes the new size.
  const BOX_MAX = 40;
  ipcMain.handle('ship:boxSave', (_e, { name, length, width, height } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const nm = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    const n = (v) => Math.round((Number(v) || 0) * 100) / 100;
    const box = { name: nm, length: n(length), width: n(width), height: n(height) };
    if (!nm) return { ok: false, error: 'Give the box a name.' };
    if (/^custom( size)?$/i.test(nm)) return { ok: false, error: 'Pick another name: "Custom size" is already the list\'s own.' };
    if (![box.length, box.width, box.height].every(v => v > 0 && v <= 108)) return { ok: false, error: 'Enter all three dimensions, up to 108 in each.' };
    const boxes = [...((config.load().ups || {}).boxes || [])];
    const at = boxes.findIndex(b => String(b.name).toLowerCase() === nm.toLowerCase());
    if (at < 0 && boxes.length >= BOX_MAX) return { ok: false, error: `The list holds ${BOX_MAX} boxes. Remove one first.` };
    if (at >= 0) boxes[at] = box; else boxes.push(box);
    config.save({ ups: { boxes } });
    return { ok: true, boxes, name: nm, replaced: at >= 0 };
  });
  ipcMain.handle('ship:boxDelete', (_e, { name } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const nm = String(name || '').trim().toLowerCase();
    const cur = (config.load().ups || {}).boxes || [];
    const boxes = cur.filter(b => String(b.name).toLowerCase() !== nm);
    if (boxes.length === cur.length) return { ok: false, error: 'That box is no longer on the list.' };
    config.save({ ups: { boxes } });
    return { ok: true, boxes };
  });

  ipcMain.handle('ship:lookup', async (_e, { ref } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const reference = String(ref || '').trim();
    if (!reference) return { ok: false, error: 'Enter a PO#.' };
    try {
      const cfg = config.load();
      const order = await new LinnworksClient(cfg.linnworks).findOrderForLabel(reference,
        [cfg.linnworks.locationId, (cfg.stockRouting || {}).fallbackLocationId]);
      if (!order) return { ok: false, notFound: true, error: `No Linnworks order found for ${reference}.` };
      const country = String(order.party.country || '').trim();
      if (country && !/^(us|usa|united states( of america)?)$/i.test(country)) {
        return { ok: false, error: `${reference} ships to ${country}; the Ship tab makes US labels only.` };
      }
      order.party.state = ups.stateCode(order.party.state);
      // a label this PO# already has, on any computer (owner 2026-11-14)
      labelshare.refresh(true);
      const have = labelshare.finder({ test: upsTestMode(cfg) })(order.reference || reference);
      return { ok: true, order, have };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('ship:rates', async (_e, payload) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const prep = shipInput(payload);
    if (prep.error) return { ok: false, error: prep.error };
    if (!(prep.u.accounts || []).some(upsReady)) return { ok: false, error: 'No UPS account is set up yet (Settings › Shipping).' };
    return { ok: true, test: !!prep.u.test, accounts: await upsRatesAll(prep) };
  });

  // every UPS account at once; one failing never hides the other's rates
  async function upsRatesAll(prep) {
    return Promise.all((prep.u.accounts || []).map(async (a) => {
      const head = { id: a.id, name: upsName(a), tail: String(a.accountNumber || '').slice(-4).toUpperCase() };
      if (!upsReady(a)) return { ...head, ok: false, notSet: true, error: 'Not set up — add it in Settings › Shipping.' };
      try {
        return { ...head, ok: true, rates: await new ups.UpsClient(a, { test: !!prep.u.test }).rates(prep.input) };
      } catch (e) {
        return { ...head, ok: false, error: e.message };
      }
    }));
  }

  // buy one UPS label and keep it (with its image) in ship_labels
  async function upsBuyLabel(prep, acct, { serviceCode, serviceName, reference, reference2, fromPo, source, price, rowId }) {
    const res = await new ups.UpsClient(acct, { test: !!prep.u.test }).ship({ ...prep.input, serviceCode, reference, reference2 });
    const { pkg } = prep.input;
    return db.shipLabelAdd({
      kind: prep.input.kind, reference, fromPo: !!fromPo, source,
      accountId: acct.id, accountName: upsName(acct), serviceCode,
      serviceName: ups.SERVICE_NAMES[serviceCode] || String(serviceName || `UPS service ${serviceCode}`),
      tracking: res.tracking, shipmentId: res.shipmentId, carrier: 'UPS', rowId,
      cost: res.charge ?? (Number.isFinite(Number(price)) ? Number(price) : null),
      value: prep.input.value, signature: prep.input.signature, weight: pkg.weight,
      dims: pkg.length && pkg.width && pkg.height ? `${pkg.length}x${pkg.width}x${pkg.height}` : '',
      partyName: prep.input.other.company || prep.input.other.name, party: prep.input.other,
      labelGif: res.labelGif, test: !!prep.u.test,
    });
  }

  ipcMain.handle('ship:create', async (_e, payload) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const prep = shipInput(payload);
    if (prep.error) return { ok: false, error: prep.error };
    const acct = (prep.u.accounts || []).find(a => a.id === (payload && payload.accountId));
    if (!upsReady(acct)) return { ok: false, error: 'That UPS account is not set up (Settings › Shipping).' };
    const serviceCode = String((payload && payload.serviceCode) || '').replace(/\D/g, '').slice(0, 3);
    if (!serviceCode) return { ok: false, error: 'Pick a rate first.' };
    const reference = String((payload && payload.reference) || '').trim().slice(0, 35);
    const reference2 = String((payload && payload.reference2) || '').trim().slice(0, 35);
    // a PO# that already has a live ship-to-customer label, here or on
    // another computer, is not labelled again without a deliberate "second
    // label" from the person buying (owner 2026-11-14). A reference typed by
    // hand only counts when it reads as an order number.
    if (prep.input.kind === 'ship' && reference && !(payload && payload.second === true) && ((payload && payload.fromPo) || matchOrder(reference))) {
      labelshare.refresh(true);
      const have = labelshare.finder({ test: !!prep.u.test })(reference);
      if (have.length) return { ok: false, duplicate: true, have, error: secondLabelError(have) };
    }
    try {
      const label = await upsBuyLabel(prep, acct, {
        serviceCode, serviceName: payload && payload.serviceName, reference, reference2,
        fromPo: payload && payload.fromPo, source: payload && payload.source, price: payload && payload.price,
      });
      if (payload && payload.saveAddress) { try { db.shipAddrSave(prep.input.other); } catch { /* the label matters more */ } }
      if (payload && payload.addressId) { try { db.shipAddrTouch(payload.addressId); } catch { /* best effort */ } }
      shareSoon();
      const { label_gif: gif, ...row } = label;
      return { ok: true, label: row, gif, size: ups.gifSize(gif) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('ship:list', (_e, { days } = {}) => {
    const n = Math.max(0, Math.min(3650, Number(days) || 0));
    const since = n ? db.localDay(new Date(Date.now() - n * 86400000)) : db.localDay();
    // every computer's labels (owner 2026-11-14): this station's own, then
    // what the others published to the shared folder, newest first
    labelshare.refresh(true); // opening or reloading the table reads the folder as it is now
    const me = retsync.stationName() || '';
    const labels = [...db.shipLabelList({ sinceDay: since }).map(l => ({ ...l, station: me })), ...labelshare.listFar(since)]
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return { ok: true, labels, shared: retsync.enabled(), station: me, dups: labelshare.duplicates({ test: upsTestMode() }) };
  });

  ipcMain.handle('ship:label', (_e, { id } = {}) => {
    const l = db.shipLabelGet(id);
    if (!l) return { ok: false, error: 'Label not found.' };
    const { label_gif: gif, ...row } = l;
    return { ok: true, label: row, gif, size: ups.gifSize(gif) };
  });

  // a 4x6 page holding the label upright: UPS's GIF lies on its side
  // (wider than tall), so it is turned a quarter clockwise to stand up
  // paper 'letter' / 'a4' (owner 2026-10-21): the label turned to lie wide
  // and enlarged to fill the TOP HALF of the sheet, the bottom half blank,
  // as UPS prints on plain paper. 'label' = the 4x6 label printer. Several
  // labels print one per page (Ship › Labels › Print selected)
  function shipLabelHtml(gifs, paper = 'label') {
    const sheet = paper === 'a4' ? { size: 'A4', w: 8.27, h: 11.69 } : paper === 'letter' ? { size: 'letter', w: 8.5, h: 11 } : null;
    const one = (gif) => {
      const info = ups.imageInfo(gif);
      const wide = info && info.width > info.height;
      const src = `data:image/${info && info.type === 'png' ? 'png' : 'gif'};base64,${gif}`;
      if (!sheet) {
        const img = wide
          ? 'position:absolute;top:0;left:0;height:4in;width:auto;transform-origin:top left;transform:translateX(4in) rotate(90deg)'
          : 'display:block;width:4in;height:auto';
        return `<div class="pg"><img style="${img}" src="${src}"></div>`;
      }
      const m = 0.25;
      const W = sheet.w - 2 * m;
      const H = sheet.h / 2 - m;
      const img = wide
        ? `position:absolute;top:0;left:0;width:${W}in;height:${H}in;object-fit:contain;object-position:left top`
        : `position:absolute;top:0;left:0;width:${H}in;height:${W}in;object-fit:contain;object-position:right top;transform-origin:top left;transform:translateY(${H}in) rotate(-90deg)`;
      return `<div class="pg"><div class="half" style="position:absolute;top:${m}in;left:${m}in;width:${W}in;height:${H}in;overflow:hidden"><img style="${img}" src="${src}"></div></div>`;
    };
    const page = sheet ? `@page{size:${sheet.size};margin:0}.pg{width:${sheet.w}in;height:${sheet.h}in}` : '@page{size:4in 6in;margin:0}.pg{width:4in;height:6in}';
    return `<!doctype html><html><head><meta charset="utf-8"><style>${page}html,body{margin:0;padding:0}`
      + `.pg{position:relative;overflow:hidden;break-after:page}.pg:last-child{break-after:auto}</style></head><body>`
      + [].concat(gifs).map(one).join('') + '</body></html>';
  }
  // a print page goes through a temp file: a data: URL stops at ~2 MB, a
  // dozen-plus labels in one Print selected job is past that
  async function loadPrintPage(pw, html) {
    const file = path.join(app.getPath('temp'), `dws-label-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.html`);
    fs.writeFileSync(file, html);
    try { await pw.loadFile(file); } finally { try { fs.unlinkSync(file); } catch { /* gone */ } }
  }
  const printPageSize = (paper) => (paper === 'letter' ? 'Letter' : paper === 'a4' ? 'A4' : { width: 101600, height: 152400 });
  const printPaper = (paper) => (paper === 'letter' || paper === 'a4' ? paper : 'label');
  // store: false keeps the label record untouched (the browser download is
  // read-only); a Walmart image still missing is then fetched but not kept
  async function shipLabelWindow(id, { store = true, paper = 'label' } = {}) {
    let l = db.shipLabelGet(id);
    if (!l) throw new Error('Label not found.');
    // a Walmart label whose image was not ready at purchase is fetched now
    if (!l.label_gif && l.account_id === 'wm') {
      const img = await new walmart.WalmartClient(config.load().walmart).downloadLabel(l.carrier, l.tracking);
      if (store) { db.shipLabelSetImage(l.id, img); l = db.shipLabelGet(id); } else l = { ...l, label_gif: img };
    }
    if (!l.label_gif) throw new Error('The carrier sent no image for this label.');
    const pw = new BrowserWindow({ show: false, width: 400, height: 600, webPreferences: { sandbox: true, contextIsolation: true } });
    await loadPrintPage(pw, shipLabelHtml(l.label_gif, paper));
    return { pw, label: l };
  }

  // Download PDF in the browser (owner 2026-10-20, for the assistant that
  // answers Walmart messages): an EXISTING label as a 4x6 PDF, by id,
  // tracking or PO#. Read-only: never buys, re-creates, voids or edits a
  // label; a voided label is not served.
  labelPdfFor = async ({ id, tracking, po } = {}) => {
    let l = null;
    if (id) l = db.shipLabelGet(Number(id));
    else if (tracking || po) l = db.shipLabelFind({ tracking, reference: po });
    else return { ok: false, status: 400, error: 'Say which label: id, tracking or po.' };
    if (!l) return { ok: false, status: 404, error: `No label found for ${id ? `#${id}` : tracking || po}.` };
    if (l.voided_at) return { ok: false, status: 410, error: `The label ${l.tracking} was voided.` };
    let pw = null;
    try {
      ({ pw } = await shipLabelWindow(l.id, { store: false }));
      const pdf = await pw.webContents.printToPDF({ printBackground: true, pageSize: { width: 4, height: 6 }, margins: { marginType: 'none' } });
      const ref = String(l.reference || l.tracking).replace(/[^\w.-]+/g, '_');
      return { ok: true, pdf, filename: `${l.kind === 'return' ? 'return' : 'label'}-${ref}.pdf` };
    } catch (e) {
      return { ok: false, status: 502, error: `The PDF could not be made: ${e.message}` };
    } finally {
      if (pw) pw.destroy();
    }
  };

  // printer / paper picked in the print popup (owner 2026-10-20: label
  // printer or plain paper, any printer); left out = Settings' printer, 4x6
  ipcMain.handle('ship:print', async (_e, { id, printer: pick, paper } = {}) => {
    let pw = null;
    try {
      const printer = pick !== undefined ? String(pick || '') : String((config.load().ups || {}).printer || '');
      ({ pw } = await shipLabelWindow(id, { paper: printPaper(paper) }));
      // a named printer prints straight away; otherwise the system print
      // dialog asks which printer
      const ok = await new Promise((resolve, reject) => {
        pw.webContents.print({
          silent: !!printer, deviceName: printer || undefined, printBackground: true,
          margins: { marginType: 'none' }, pageSize: printPageSize(printPaper(paper)),
        }, (success, reason) => (success || reason === 'cancelled' ? resolve(success) : reject(new Error(reason || 'Print failed'))));
      });
      return { ok: true, printed: ok };
    } catch (e) {
      return { ok: false, error: e.message };
    } finally {
      if (pw) pw.destroy();
    }
  });

  // Print selected (owner 2026-10-21): several labels from Ship › Labels in
  // one print job, one label per page; voided labels are skipped
  ipcMain.handle('ship:printMany', async (_e, { ids, printer: pick, paper } = {}) => {
    let pw = null;
    try {
      const printer = pick !== undefined ? String(pick || '') : String((config.load().ups || {}).printer || '');
      const gifs = [];
      let skipped = 0;
      for (const id of [...new Set((ids || []).map(Number))].slice(0, 200)) {
        let l = db.shipLabelGet(id);
        if (!l || l.voided_at) { skipped++; continue; }
        if (!l.label_gif && l.account_id === 'wm') {
          try { db.shipLabelSetImage(l.id, await new walmart.WalmartClient(config.load().walmart).downloadLabel(l.carrier, l.tracking)); l = db.shipLabelGet(id); } catch { /* counted below */ }
        }
        if (l.label_gif) gifs.push(l.label_gif); else skipped++;
      }
      if (!gifs.length) return { ok: false, error: 'None of those labels can be printed.' };
      pw = new BrowserWindow({ show: false, width: 400, height: 600, webPreferences: { sandbox: true, contextIsolation: true } });
      await loadPrintPage(pw, shipLabelHtml(gifs, printPaper(paper)));
      const ok = await new Promise((resolve, reject) => {
        pw.webContents.print({
          silent: !!printer, deviceName: printer || undefined, printBackground: true,
          margins: { marginType: 'none' }, pageSize: printPageSize(printPaper(paper)),
        }, (success, reason) => (success || reason === 'cancelled' ? resolve(success) : reject(new Error(reason || 'Print failed'))));
      });
      return { ok: true, printed: ok, count: gifs.length, skipped };
    } catch (e) {
      return { ok: false, error: e.message };
    } finally {
      if (pw) pw.destroy();
    }
  });

  ipcMain.handle('ship:pdf', async (_e, { id } = {}) => {
    let pw = null;
    try {
      const l = db.shipLabelGet(id);
      if (!l) return { ok: false, error: 'Label not found.' };
      const name = `UPS-${l.kind === 'return' ? 'return-' : ''}${(l.reference || l.tracking).replace(/[^\w.-]+/g, '_')}.pdf`;
      const pick = await dialog.showSaveDialog(win, { title: 'Save label as PDF', defaultPath: path.join(app.getPath('downloads'), name), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
      if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
      // always A4 (owner 2026-10-29): the label across the top half, the
      // bottom half blank, the same sheet as the print popup's A4
      ({ pw } = await shipLabelWindow(id, { paper: 'a4' }));
      const pdf = await pw.webContents.printToPDF({ printBackground: true, pageSize: printPageSize('a4'), margins: { marginType: 'none' } });
      fs.writeFileSync(pick.filePath, pdf);
      shell.showItemInFolder(pick.filePath);
      return { ok: true, path: pick.filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    } finally {
      if (pw) pw.destroy();
    }
  });

  ipcMain.handle('ship:void', async (_e, { id } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const l = db.shipLabelGet(id);
    if (!l) return { ok: false, error: 'Label not found.' };
    if (l.voided_at) return { ok: true, label: l };
    try {
      if (l.account_id === 'wm') {
        await new walmart.WalmartClient(config.load().walmart).discard(l.carrier, l.tracking);
      } else {
        const u = config.load().ups || {};
        const acct = (u.accounts || []).find(a => a.id === l.account_id);
        if (!upsReady(acct)) return { ok: false, error: `The ${l.account_name} account is no longer set up, so UPS can't be asked to void it.` };
        // a label bought on the test servers is voided there too
        await new ups.UpsClient(acct, { test: !!l.test }).void(l.shipment_id || l.tracking);
      }
      const { label_gif: _g, ...row } = db.shipLabelVoid(id);
      shareSoon();
      // the order it filled gets its tracking back off, unless already processed
      const orderRow = l.row_id ? db.getRow(l.row_id) : null;
      if (orderRow && orderRow.tracking === l.tracking && orderRow.status !== 'synced') {
        db.setTracking(orderRow.id, '', '');
        pushState();
      }
      return { ok: true, label: row };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  /* ---- Ship from the Orders line (owner 2026-10-20): one rate list mixing
     Ship with Walmart (Walmart orders) with both UPS accounts; the label's
     tracking lands on the row, Process stays a separate press ---- */
  const wmReady = () => { const w = config.load().walmart || {}; return !!(w.clientId && w.clientSecret); };
  const wmOrders = new Map(); // po -> Walmart order (lines + ship-to), per session

  async function wmOrder(po) {
    if (!wmOrders.has(po)) wmOrders.set(po, await new walmart.WalmartClient(config.load().walmart).order(po));
    return wmOrders.get(po);
  }
  // A Walmart order whose customer asked to cancel gets no label by habit
  // (owner 2026-12-21: three were shipped on Dec 11 and 16, Walmart cancelled
  // each within minutes and paid for none). Walmart is asked at that moment;
  // if it does not answer within 8 seconds the Orders list's own 15-minute
  // answer stands in, so a slow Walmart never holds a label up. Answers null
  // for no request, else { skus, seen, reason } and `cancelled` once Walmart
  // shows the whole order cancelled.
  async function wmCancelAsked(row) {
    if (!row || row.channel !== 'walmart' || !wmReady()) return null;
    const po = String(row.order_number || '').trim();
    const known = wmCancelReq[po] || null;
    const fromList = () => (known ? { skus: known.skus || [], seen: known.seen || '', reason: known.reason || '' } : null);
    try {
      const raw = await Promise.race([
        new walmart.WalmartClient(config.load().walmart).rawOrder(po),
        new Promise((_, no) => setTimeout(() => no(new Error('Walmart took too long')), 8000)),
      ]);
      const plan = walmart.cancelPlan(raw);
      if (plan.cancel.length) {
        const skus = plan.cancel.map(l => l.sku).filter(Boolean);
        // a request the 15-minute list has not caught yet: the Orders line gets its red tag now
        if (!known) { wmCancelReq[po] = { reason: '', skus, seen: new Date().toISOString() }; pushState(); }
        return { skus, seen: wmCancelReq[po].seen || '', reason: wmCancelReq[po].reason || '' };
      }
      if (plan.done.length && !plan.others.length) return { cancelled: true, skus: plan.done.map(l => l.sku).filter(Boolean), seen: '', reason: '' };
      return null;
    } catch { return fromList(); }
  }
  // what the buyer is told when the PO# already has a label
  function secondLabelError(have) {
    const l = have[0];
    const where = l.station ? `on ${l.station}` : (l.kind === 'tab' ? 'in the Ship tab' : 'on this computer');
    const what = l.kind === 'tracking' ? `already has tracking ${l.tracking}, added ${where}` : `already has a label, ${l.tracking}, made ${where}`;
    return `This order ${what}. Use that one, or confirm a second label.`;
  }

  function orderRowFor(rowId) {
    const row = db.getRow(Number(rowId));
    if (!row) return { error: 'That order is no longer on the list.' };
    if (row.tracking) return { error: 'This order already has tracking.' };
    if (row.status === 'synced') return { error: 'This order is already processed.' };
    return { row };
  }

  ipcMain.handle('orderShip:savePkg', (_e, { key, pkg } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const k = shipPkgKeyClean(key);
    const p = shipPkgClean(pkg);
    if (!k) return { ok: false, error: 'No items to save the package for.' };
    if (!p) return { ok: false, error: 'Enter the weight first.' };
    shipPkgLog(k, p);
    return { ok: true, key: k, saved: p };
  });

  ipcMain.handle('orderShip:prep', async (_e, { rowId } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const { row, error } = orderRowFor(rowId);
    if (error) return { ok: false, error };
    try {
      const cfg = config.load();
      // Linnworks for the order, Walmart for a cancel request, side by side
      const [order, cancelAsked] = await Promise.all([
        new LinnworksClient(cfg.linnworks).findOrderForLabel(row.order_number,
          [cfg.linnworks.locationId, (cfg.stockRouting || {}).fallbackLocationId]),
        wmCancelAsked(row),
      ]);
      if (!order) return { ok: false, error: `No Linnworks order found for ${row.order_number}.` };
      order.party.state = ups.stateCode(order.party.state);
      const key = shipPkgKey(order.items);
      const imgs = skuImageCache.map || {}; // only when already loaded: never hold the drawer up for it
      return {
        ok: true, po: row.order_number, channel: row.channel, party: order.party, value: order.total,
        items: order.items.map(it => ({ ...it, img: imgs[it.sku] || '' })),
        walmart: row.channel === 'walmart' && wmReady(),
        key, saved: key ? shipPkgState()[key] || null : null,
        orderedOn: order.orderedOn || '', deliverBy: order.deliverBy || '', shipBy: order.shipBy || '',
        // read from the shared folder now, not from the last pass
        have: haveView(labelsForRow(row, { fresh: true })),
        // the customer asked Walmart to cancel: the panel warns, Buy labels leaves it out
        cancelAsked,
      };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('orderShip:rates', async (_e, payload = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const { row, error } = orderRowFor(payload.rowId);
    if (error) return { ok: false, error };
    const prep = shipInput({ kind: 'ship', party: payload.party, pkg: payload.pkg, value: payload.value, signature: payload.signature });
    if (prep.error) return { ok: false, error: prep.error };
    const jobs = [upsRatesAll(prep)];
    const useWm = row.channel === 'walmart' && wmReady();
    let dates = null; // Walmart's own order dates, when it is a Walmart order
    if (useWm) {
      jobs.push((async () => {
        try {
          const order = await wmOrder(row.order_number);
          dates = { orderedOn: order.orderedOn || '', shipBy: order.shipBy || '', deliverBy: order.deliverBy || '' }; // what Walmart promised the buyer
          return { id: 'wm', name: 'Walmart', ok: true, rates: await new walmart.WalmartClient(config.load().walmart).estimates({ order, pkg: prep.input.pkg, shipFrom: prep.u.shipFrom }) };
        } catch (e) {
          return { id: 'wm', name: 'Walmart', ok: false, error: e.message };
        }
      })());
    }
    const [upsSources, wmSource] = await Promise.all(jobs);
    return { ok: true, test: !!prep.u.test, dates, sources: [...(wmSource ? [wmSource] : []), ...upsSources] };
  });

  ipcMain.handle('orderShip:create', async (_e, payload = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const { row, error } = orderRowFor(payload.rowId);
    if (error) return { ok: false, error };
    const prep = shipInput({ kind: 'ship', party: payload.party, pkg: payload.pkg, value: payload.value, signature: payload.signature });
    if (prep.error) return { ok: false, error: prep.error };
    // the order already has a label, here or on another computer: buying
    // another takes a deliberate "second label" (owner 2026-11-14)
    if (payload.second !== true) {
      const have = labelsForRow(row, { fresh: true });
      if (have.length) return { ok: false, duplicate: true, have: haveView(have), error: secondLabelError(have) };
    }
    // the customer asked Walmart to cancel: a label takes the Ship panel's
    // deliberate "anyway" (Buy labels never sends it), and an order Walmart
    // already shows cancelled gets none at all
    const cancelAsked = await wmCancelAsked(row);
    if (cancelAsked && cancelAsked.cancelled) return { ok: false, cancelAsked, error: 'Walmart shows this order as cancelled. No label was bought.' };
    if (cancelAsked && payload.cancelOk !== true) return { ok: false, cancelAsked, error: 'The customer asked Walmart to cancel this order. No label was bought.' };
    try {
      let label;
      let extras = null; // a Walmart label: what Walmart says it was bought with
      if (payload.via === 'wm') {
        if (row.channel !== 'walmart' || !wmReady()) return { ok: false, error: 'Walmart labels are for Walmart orders, with the Walmart keys set.' };
        const client = new walmart.WalmartClient(config.load().walmart);
        const order = await wmOrder(row.order_number);
        // Walmart's extras (owner 2026-11-24): a signature on delivery, and
        // protection above the $100 every label carries. Walmart sets the
        // covered amount itself; the typed declared value is for UPS accounts.
        const asked = { signature: prep.input.signature, protection: !!payload.protection };
        const bought = await client.createLabel({
          order, pkg: prep.input.pkg, shipFrom: prep.u.shipFrom, returnTo: prep.u.returnTo,
          carrierName: String(payload.carrier || ''), serviceType: String(payload.code || ''),
          signature: asked.signature, protection: asked.protection,
        });
        let image = '';
        try { image = await client.downloadLabel(bought.carrier || payload.carrier, bought.tracking); } catch { /* Reprint fetches it */ }
        const { pkg } = prep.input;
        // the label is bought either way, so an extra Walmart left off is
        // said plainly: its answer is the only proof the extra is on it
        const got = bought.addOns || {};
        extras = {
          signature: asked.signature ? { ok: !!got.signature, price: got.signature ? got.signature.price : null } : null,
          protection: asked.protection ? { ok: !!got.protection, price: got.protection ? got.protection.price : null, covers: got.protection ? got.protection.covers : 0 } : null,
        };
        const base = Number.isFinite(Number(payload.price)) ? Number(payload.price) : null;
        const extraCost = (got.signature ? got.signature.price : 0) + (got.protection ? got.protection.price : 0);
        label = db.shipLabelAdd({
          kind: 'ship', reference: row.order_number, fromPo: true, source: row.channel,
          accountId: 'wm', accountName: 'Walmart', serviceCode: String(payload.code || ''),
          serviceName: String(payload.name || bought.service || ''), tracking: bought.tracking, carrier: bought.carrier || String(payload.carrier || ''),
          cost: base === null ? null : Math.round((base + extraCost) * 100) / 100,
          value: got.protection ? got.protection.covers : 0, signature: !!got.signature, weight: pkg.weight,
          dims: pkg.length && pkg.width && pkg.height ? `${pkg.length}x${pkg.width}x${pkg.height}` : '',
          partyName: prep.input.other.company || prep.input.other.name, party: prep.input.other,
          labelGif: image, rowId: row.id,
        });
      } else {
        const acct = (prep.u.accounts || []).find(a => a.id === payload.via);
        if (!upsReady(acct)) return { ok: false, error: 'That UPS account is not set up (Settings › Shipping).' };
        const serviceCode = String(payload.code || '').replace(/\D/g, '').slice(0, 3);
        if (!serviceCode) return { ok: false, error: 'Pick a rate first.' };
        label = await upsBuyLabel(prep, acct, {
          serviceCode, serviceName: payload.name, reference: row.order_number, reference2: String(payload.reference2 || '').trim().slice(0, 35),
          fromPo: true, source: row.channel, price: payload.price, rowId: row.id,
        });
      }
      // the tracking lands on the order like a scan; Process stays the owner's press
      db.setTracking(row.id, label.tracking, classifyTracking(label.tracking) || label.carrier || '');
      if (currentRowId === row.id) currentRowId = null;
      pushState();
      const { label_gif: gif, ...rec } = label;
      return { ok: true, label: rec, gif, size: ups.imageInfo(gif), extras };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // Use the label already made for this PO# in the Ship tab (owner
  // 2026-11-12): nothing is bought; its tracking lands on the order like a
  // scan and the label becomes this line's (Reprint / Void on the line)
  ipcMain.handle('orderShip:useLabel', (_e, { rowId, labelId } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const { row, error } = orderRowFor(rowId);
    if (error) return { ok: false, error };
    const l = db.shipLabelGet(labelId);
    if (!l || l.voided_at) return { ok: false, error: 'That label is gone or was voided.' };
    if (l.kind !== 'ship' || !l.tracking) return { ok: false, error: 'That is not a ship-to-customer label.' };
    // a label bought for this very line (its tracking was taken off again) or
    // for a line that is gone can be taken; another live line's label cannot
    if (l.row_id && l.row_id !== row.id && db.getRow(l.row_id)) return { ok: false, error: 'That label already belongs to another order line.' };
    if (poKey(l.reference) !== poKey(row.order_number)) return { ok: false, error: 'That label was made for a different PO#.' };
    db.shipLabelSetRow(l.id, row.id);
    db.setTracking(row.id, l.tracking, classifyTracking(l.tracking) || l.carrier || '');
    if (currentRowId === row.id) currentRowId = null;
    pushState();
    return { ok: true, tracking: l.tracking, labelId: l.id };
  });

  // Use the label another computer made for this PO# (owner 2026-11-14):
  // nothing is bought; its tracking lands on the order like a scan. The
  // label itself stays with the computer that made it (Reprint / Void there).
  ipcMain.handle('orderShip:useShared', (_e, { rowId, station, tracking } = {}) => {
    if (shipOff()) return { ok: false, error: 'Ship is off on this station (Settings › General).' };
    const { row, error } = orderRowFor(rowId);
    if (error) return { ok: false, error };
    const t = String(tracking || '').trim().toUpperCase();
    const st = String(station || '').trim();
    const hit = st && t ? labelsForRow(row, { fresh: true }).find(h => h.station === st && String(h.tracking).trim().toUpperCase() === t) : null;
    if (!hit) return { ok: false, error: 'That label is no longer on the shared record: it was voided, or it is for another order.' };
    db.setTracking(row.id, hit.tracking, classifyTracking(hit.tracking) || hit.carrier || '');
    if (currentRowId === row.id) currentRowId = null;
    pushState();
    return { ok: true, tracking: hit.tracking, station: hit.station };
  });

  // Settings › General › Browser: the link (with its key), whether it runs,
  // a fresh key (old links stop working), and opening it in the default browser
  ipcMain.handle('web:info', () => {
    const cfg = config.load();
    return { ok: true, enabled: !!cfg.web.enabled, running: !!web.server, error: web.error, url: cfg.web.key ? webUrl(cfg) : '' };
  });
  ipcMain.handle('web:newKey', async (e) => {
    if (e && e.web) return { ok: false, error: 'Make a new link from the desktop app.' };
    config.save({ web: { key: webserve.newKey() } });
    if (config.load().web.enabled) await startWeb();
    return { ok: true, url: webUrl(config.load()) };
  });
  ipcMain.handle('web:open', async () => {
    if (!web.server) return { ok: false, error: web.error || 'Browser access is off.' };
    await shell.openExternal(webUrl(config.load()));
    return { ok: true };
  });

  // Settings › General › Office server (owner 2026-11-18): whether this
  // computer is the server, its address for the other computers, a dry-run
  // check of the shared folder, and bringing that folder in
  const serverCompare = () => {
    try { return { return: retsync.enabled() ? retsync.list().length : db.listReturns(100000).length }; } catch { return {}; }
  };
  const serverFolder = async (e) => {
    const set = String(((config.load().returnsSync || {}).folder) || '').trim();
    if (set && fs.existsSync(set)) return set;
    if (e && e.web) return '';
    const res = await dialog.showOpenDialog(win, { title: 'Choose the shared returns-sync folder', properties: ['openDirectory'] });
    return res.canceled || !res.filePaths[0] ? '' : res.filePaths[0];
  };
  // Settings › General › Shared server: this computer's sign-in to the
  // office server. The password goes straight to the server and is not kept.
  ipcMain.handle('link:status', async (_e, { refresh } = {}) => (refresh ? serverlink.refresh() : serverlink.status()));
  ipcMain.handle('link:signIn', (e, creds) => (e && e.web ? { ok: false, error: 'Sign this computer in from the desktop app.' } : serverlink.signIn(creds)));
  ipcMain.handle('link:signOut', (e) => (e && e.web ? { ok: false, error: 'Sign this computer out from the desktop app.' } : serverlink.signOut()));

  const serverInfo = () => { const c = config.load().server || {}; return officeserver.info(c.enabled, c.backupDir); };
  ipcMain.handle('server:info', () => serverInfo());
  // the second backup folder: a place outside this computer (a Drive
  // folder) that gets a copy of every daily backup
  ipcMain.handle('server:chooseBackup', async (e) => {
    if (e && e.web) return { ok: false, error: 'Choose the folder from the desktop app.' };
    const cur = String((config.load().server || {}).backupDir || '');
    const res = await dialog.showOpenDialog(win, { title: 'Choose a folder for the server\'s second backup', defaultPath: cur || undefined, properties: ['openDirectory', 'createDirectory'] });
    if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true };
    config.save({ server: { backupDir: res.filePaths[0] } });
    await startOfficeServer();
    return serverInfo();
  });
  ipcMain.handle('server:clearBackup', async () => {
    config.save({ server: { backupDir: '' } });
    await startOfficeServer();
    return serverInfo();
  });
  ipcMain.handle('server:backupNow', () => { const r = officeserver.backupNow(); return r.ok ? serverInfo() : r; });
  ipcMain.handle('server:logins', (e) => (e && e.web ? { ok: false, error: 'Passwords are reset from the desktop app on the server computer.', logins: [] } : officeserver.logins()));
  ipcMain.handle('server:resetPassword', (e, { id, password } = {}) => (e && e.web
    ? { ok: false, error: 'Passwords are reset from the desktop app on the server computer.' }
    : officeserver.resetPassword(id, password)));
  ipcMain.handle('server:check', async (e) => {
    const folder = await serverFolder(e);
    if (!folder) return { ok: false, error: 'No folder chosen.' };
    return officeserver.check(folder, serverCompare());
  });
  ipcMain.handle('server:import', async (e) => {
    const folder = await serverFolder(e);
    if (!folder) return { ok: false, error: 'No folder chosen.' };
    return officeserver.bringIn(folder, serverCompare());
  });
  ipcMain.handle('server:open', async () => {
    if (!officeserver.running()) return { ok: false, error: 'The server is off.' };
    await shell.openExternal(serverInfo().local);
    return { ok: true };
  });

  // HubX stock tab (owner 2026-12-12): read only. The whole active catalog
  // is read page by page (HubX rate-limits quick calls) and kept in
  // hubx-stock.json in the data folder; the tab filters it locally, so a
  // search never calls HubX. One read at a time; a read older than 30
  // minutes is redone when the tab opens.
  const hubxPath = () => path.join(app.getPath('userData'), 'hubx-stock.json');
  const HUBX_CACHE_V = 2; // 2: items carry every attribute and HubX's notes
  let hubxRead = null;
  const hubxOff = () => { const c = config.load(); return c.captureOnly || !(c.pages && c.pages.hubx); };
  const hubxLoad = () => { try { return JSON.parse(fs.readFileSync(hubxPath(), 'utf8')); } catch { return null; } };
  function hubxRefresh() {
    if (hubxRead) return hubxRead;
    hubxRead = (async () => {
      const cfg = config.load();
      const h = cfg.hubx || {};
      const client = new hubx.HubxClient({ clientId: h.clientId, clientSecret: h.clientSecret, live: !!h.live });
      const send = (p) => { try { if (win && !win.isDestroyed()) win.webContents.send('hubx:progress', p); } catch { /* cosmetic */ } };
      const raw = await client.allProducts((read, total) => send({ read, total }));
      const data = { v: HUBX_CACHE_V, readAt: new Date().toISOString(), live: !!h.live, items: raw.map(hubx.slim) };
      fs.writeFileSync(hubxPath(), JSON.stringify(data), 'utf8');
      return data;
    })().finally(() => { hubxRead = null; });
    return hubxRead;
  }
  ipcMain.handle('hubx:list', async (_e, { refresh } = {}) => {
    if (hubxOff()) return { ok: false, error: 'HubX is off on this computer (Settings › General › Pages on this station).' };
    const cached = hubxLoad();
    const live = !!(config.load().hubx || {}).live;
    const stale = !cached || cached.v !== HUBX_CACHE_V || cached.live !== live || Date.now() - Date.parse(cached.readAt) > 30 * 60 * 1000;
    if (refresh || stale) {
      try {
        return { ok: true, ...(await hubxRefresh()) };
      } catch (e) {
        if (cached && cached.live === live) return { ok: true, ...cached, error: e.message };
        return { ok: false, error: e.message };
      }
    }
    return { ok: true, ...cached };
  });
  ipcMain.handle('hubx:test', async (_e, creds = {}) => {
    try {
      const saved = config.load().hubx || {};
      const client = new hubx.HubxClient({
        clientId: String(creds.clientId || '').trim() || saved.clientId,
        clientSecret: String(creds.clientSecret || '').trim() || saved.clientSecret,
        live: creds.live !== undefined ? !!creds.live : !!saved.live,
      });
      const p = await client.page(1);
      return { ok: true, total: Number(p && p.pagination && p.pagination.totalCount) || 0 };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('walmart:test', async (_e, creds = {}) => {
    try {
      const saved = config.load().walmart || {};
      const client = new walmart.WalmartClient({
        clientId: String(creds.clientId || '').trim() || saved.clientId,
        clientSecret: String(creds.clientSecret || '').trim() || saved.clientSecret,
      });
      await client.token();
      // which carriers Walmart will sell labels for on this account
      let carriers = null;
      try { carriers = await client.carriers(); } catch { /* the keys work; the list is a bonus */ }
      return { ok: true, carriers };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('ship:addresses', () => ({ ok: true, addresses: db.shipAddrList() }));
  ipcMain.handle('ship:addressDelete', (_e, { id } = {}) => { db.shipAddrDelete(id); return { ok: true }; });

  // Settings' Test button: a token from UPS proves the client ID, secret
  // and account number belong together
  ipcMain.handle('ship:test', async (_e, { account, test } = {}) => {
    try {
      // a key left blank in Settings means the saved one
      const saved = ((config.load().ups || {}).accounts || []).find(x => x.id === (account && account.id)) || {};
      const pick = (f) => String((account && account[f]) || '').trim() || String(saved[f] || '');
      const a = { clientId: pick('clientId'), clientSecret: pick('clientSecret'), accountNumber: pick('accountNumber') };
      await new ups.UpsClient(a, { test: !!test }).token();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  ipcMain.handle('ship:printers', async () => {
    try {
      const list = await win.webContents.getPrintersAsync();
      return { ok: true, printers: list.map(p => ({ name: p.name, label: p.displayName || p.name })) };
    } catch (e) {
      return { ok: false, error: e.message, printers: [] };
    }
  });

  // Create a new inventory item, optionally with a starting level at the
  // primary location (via the existing UpdateStockLevelsBySKU delta path).
  ipcMain.handle('stock:createSku', async (_e, payload) => {
    invCacheClear();
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const sku = String((payload && payload.sku) || '').trim().toUpperCase();
    const title = String((payload && payload.title) || '').trim().slice(0, 300);
    const barcode = String((payload && payload.barcode) || '').trim().slice(0, 60);
    const retailPrice = Math.max(0, Math.round((Number(payload && payload.retailPrice) || 0) * 100) / 100);
    const purchasePrice = Math.max(0, Math.round((Number(payload && payload.purchasePrice) || 0) * 100) / 100);
    const qty = Number((payload && payload.qty) ?? 0);
    if (!sku) return { ok: false, error: 'SKU is required.' };
    if (!/^[A-Z0-9][A-Z0-9\-_./]*$/.test(sku)) return { ok: false, error: 'SKU can only use letters, numbers and - _ . /' };
    if (!title) return { ok: false, error: 'Title is required.' };
    if (!Number.isInteger(qty) || qty < 0) return { ok: false, error: 'Starting quantity must be a whole number of 0 or more.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      // second line of defense behind the dialog's live duplicate check
      const existing = await getInventorySkus(cfg);
      if (existing.some(s => String(s).toUpperCase() === sku)) {
        return { ok: false, error: `${sku} already exists in Linnworks.` };
      }
      // the cost stays in the software (owner 2026-10-07): Linnworks' own
      // purchase price is left at 0, the sheet's value lands in item_costs
      // with a COST line, from a Cost station
      const { stockItemId } = await client.createInventoryItem({ sku, title, barcode, retailPrice, purchasePrice: 0 });
      if (purchasePrice > 0 && cfg.pages && cfg.pages.cost) {
        costPut(sku, purchasePrice);
        recordStockRows([{
          sku, locationId: cfg.linnworks.locationId, delta: 0, levelAfter: null,
          reason: 'cost', changeSource: 'Capture Station cost', ref: '', note: 'new SKU',
          computer: stockLogComputer(), by: '', data: { from: 0, to: purchasePrice },
        }]);
      }
      if (qty > 0) {
        await client.changeStockLevels([{ sku, delta: qty }], cfg.linnworks.locationId, 'Capture Station new SKU', { note: 'listing created with opening stock' });
      }
      skuImageCache = { at: 0, map: null, skus: null, promise: null }; // inventory changed
      return { ok: true, sku, stockItemId };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Stock › Actions › Create SKUs (owner 2026-12-18): many bare Linnworks
  // items at once, typed or from a sheet. The same item as the New SKU sheet
  // (no opening stock: units go in through Bulk import), one after another,
  // each line answered on its own so one refusal never stops the rest.
  ipcMain.handle('stock:skusFile', async (_e, dropped) => {
    let file = '';
    if (typeof dropped === 'string' && dropped) {
      if (!/\.(xlsx|csv)$/i.test(dropped)) return { ok: false, error: 'Drop an Excel (.xlsx) or CSV file.' };
      if (!fs.existsSync(dropped)) return { ok: false, error: 'Could not find that file.' };
      file = dropped;
    } else {
      const pick = await dialog.showOpenDialog(win, { title: 'SKUs to create', properties: ['openFile'], filters: [{ name: 'Excel or CSV', extensions: ['xlsx', 'csv'] }] });
      if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
      file = pick.filePaths[0];
    }
    try {
      const sheets = require('./shipfile.js').fileSheets(file);
      let lines = [];
      for (const rows of sheets) { const l = require('./bulkskus.js').rowsFromSheet(rows); if (l.length > lines.length) lines = l; }
      if (!lines.length) return { ok: false, error: 'No SKUs found in that file. Put the SKU in column A (or under a "SKU" heading) and the title beside it.' };
      return { ok: true, file: path.basename(file), lines: lines.slice(0, 500) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // the Create SKUs window's "Download template" (owner 2026-12-18: "there is
  // no templete here to fill out"): the headings stock:skusFile reads
  ipcMain.handle('stock:skusTemplate', async () => {
    const pick = await dialog.showSaveDialog(win, { title: 'Create SKUs template', defaultPath: path.join(app.getPath('downloads'), 'Create SKUs template.xlsx'), filters: [{ name: 'Excel', extensions: ['xlsx'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    try {
      const { buildWorkbook } = require('./xlsxwrite.js');
      const columns = [
        { header: 'SKU', width: 30, kind: 'text' }, { header: 'Title', width: 50, kind: 'text' },
        { header: 'Barcode (optional)', width: 20, kind: 'text' }, { header: 'Retail (optional)', width: 17, kind: 'money' }, { header: 'Cost (optional)', width: 16, kind: 'money' },
        { header: 'Description (optional)', width: 60, kind: 'text' },
      ];
      fs.writeFileSync(pick.filePath, buildWorkbook({ sheetName: 'Create SKUs', columns, rows: [] }));
      shell.showItemInFolder(pick.filePath);
      return { ok: true, file: pick.filePath };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('stock:createSkus', async (_e, payload) => {
    invCacheClear();
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const { lineProblem, descText } = require('./bulkskus.js');
    const lines = (Array.isArray(payload && payload.lines) ? payload.lines : []).slice(0, 500).map(l => ({
      sku: String((l && l.sku) || '').trim().toUpperCase(),
      title: String((l && l.title) || '').trim().slice(0, 300),
      barcode: String((l && l.barcode) || '').trim().slice(0, 60),
      retail: Math.max(0, Math.round((Number(l && l.retail) || 0) * 100) / 100),
      cost: Math.max(0, Math.round((Number(l && l.cost) || 0) * 100) / 100),
      desc: descText(l && l.desc),
    }));
    if (!lines.length) return { ok: false, error: 'No SKUs to create.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const existing = new Set((await getInventorySkus(cfg)).map(s => String(s).toUpperCase()));
      const seen = new Set();
      const results = [];
      const costRows = [];
      for (const l of lines) {
        const why = lineProblem(l, existing, seen);
        seen.add(l.sku);
        if (why) { results.push({ sku: l.sku, ok: false, error: why }); continue; }
        if (cfg.dryRun) { results.push({ sku: l.sku, ok: true, dryRun: true }); continue; }
        try {
          const { stockItemId } = await client.createInventoryItem({ sku: l.sku, title: l.title, barcode: l.barcode, retailPrice: l.retail, purchasePrice: 0 });
          existing.add(l.sku);
          const done = { sku: l.sku, ok: true, stockItemId };
          results.push(done);
          // the SKU stands even where its description is refused; the line says so
          if (l.desc) await client.setDescription(stockItemId, l.desc, { fresh: true }).catch(e => { done.descError = e.message || 'Linnworks refused it.'; });
          if (l.cost > 0 && cfg.pages && cfg.pages.cost) {
            costPut(l.sku, l.cost);
            costRows.push({
              sku: l.sku, locationId: cfg.linnworks.locationId, delta: 0, levelAfter: null,
              reason: 'cost', changeSource: 'Capture Station cost', ref: '', note: 'new SKU (Create SKUs)',
              computer: stockLogComputer(), by: '', data: { from: 0, to: l.cost },
            });
          }
        } catch (e) {
          results.push({ sku: l.sku, ok: false, error: e.message });
        }
      }
      if (costRows.length) recordStockRows(costRows);
      if (results.some(r => r.ok && !r.dryRun)) skuImageCache = { at: 0, map: null, skus: null, promise: null };
      return { ok: true, dryRun: !!cfg.dryRun, results };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Condition SKUs holding returned stock with no marketplace listing linked
  // yet: the employee's "go create the listing" list. Candidates = condition
  // naming (prefix or suffix) or saved mapping targets, with stock on hand;
  // each gets one GetInventoryItemChannelSKUs call, cached 10 minutes.
  // Every in-stock SKU with NO channel listing linked (not just returns
  // condition SKUs). One GetInventoryItemChannelSKUs call per in-stock item,
  // so the result is cached for an hour; `channels` is the set of sources
  // seen across the whole inventory (what "missing on" means here).
  // ONE scan feeds both surfaces: the Unlisted view (no listing anywhere)
  // and the per-channel missing sets — built from the item-level LINK
  // RECORDS, the only truthful source (the channel scan feed's LinkedItemId
  // is empty even on linked rows, verified live 2026-08-08).
  let unlistedScanRunning = null; // in-flight scan: boot timer + Refresh never race
  async function runUnlistedScan(cfg) {
    if (unlistedCache.detail && Date.now() - unlistedCache.at < 60 * 60 * 1000) return unlistedCache;
    if (unlistedScanRunning) return unlistedScanRunning;
    unlistedScanRunning = runUnlistedScanBody(cfg).finally(() => { unlistedScanRunning = null; });
    return unlistedScanRunning;
  }
  runUnlistedScanShared = runUnlistedScan; // the channel-SKU export reads the same link records
  async function runUnlistedScanBody(cfg) {
    const client = new LinnworksClient(cfg.linnworks);
    const items = await client.listInventory();
    const ignore = new Set((cfg.unlistedIgnore || []).map(s => String(s).toUpperCase()));
    const inStock = items.filter(it => {
      if (!it.stockItemId) return false;
      if (ignore.has(String(it.sku).toUpperCase())) return false; // never-list SKUs
      const l = (it.levels || []).find(x => x.locationId === cfg.linnworks.locationId);
      return l && (Number(l.stockLevel) > 0 || Number(l.available) > 0);
    }).slice(0, 300);
    const universe = new Set();
    const detail = [];
    const sets = { walmart: [], ebay: [], temu: [] };
    const chskus = {}; // stockItemId -> channel SKU strings, for the stock search
    const chrecs = {}; // stockItemId -> [{sku,source,subSource,refId}] — the REAL
    // link records, so the channel map survives a catalog-scan flicker (2026-09-21)
    const label = (src) => /walmart/i.test(src) ? 'walmart' : /ebay/i.test(src) ? 'ebay' : /temu/i.test(src) ? 'temu' : '';
    for (const it of inStock) {
      try {
        const channels = await client.getChannelSkus(it.stockItemId);
        for (const c of channels) {
          if (c.sku) {
            const list = chskus[it.stockItemId] || (chskus[it.stockItemId] = []);
            const s = String(c.sku).toUpperCase();
            if (!list.includes(s)) list.push(s);
            if (c.source) {
              (chrecs[it.stockItemId] = chrecs[it.stockItemId] || []).push({
                sku: c.sku, source: c.source, subSource: c.subSource || '', refId: c.refId || '',
              });
            }
          }
          if (!c.source) continue;
          universe.add(String(c.source).toUpperCase());
          const l2 = label(c.source);
          if (l2 && !sets[l2].includes(it.stockItemId)) sets[l2].push(it.stockItemId);
        }
        if (channels.length) continue;
        const l = (it.levels || []).find(x => x.locationId === cfg.linnworks.locationId) || {};
        // (the per-SKU channel-price lookup left with the Value idle column,
        // owner 2026-09-12 — one fewer throttled API call per unlisted SKU)
        detail.push({
          sku: String(it.sku).toUpperCase(),
          title: it.title || '',
          image: it.image || '',
          stockItemId: it.stockItemId, // the add-image button needs it
          avail: Math.max(Number(l.available) || 0, Number(l.stockLevel) || 0),
        });
      } catch { /* one bad lookup never hides the rest */ }
    }
    detail.sort((a, b) => b.avail - a.avail || a.sku.localeCompare(b.sku));
    unlistedCache = { at: Date.now(), skus: detail.map(d => d.sku), detail, channels: [...universe].sort(), sets, chskus, chrecs, covered: inStock.map(i => i.stockItemId) };
    // the scan takes minutes: persist it so the NEXT boot shows cards at
    // once (stale-while-revalidate), and tell the renderer fresh data landed
    try { fs.writeFileSync(path.join(app.getPath('userData'), 'unlisted-cache.json'), JSON.stringify(unlistedCache)); } catch { /* best effort */ }
    if (win && !win.isDestroyed()) win.webContents.send('unlisted:refreshed');
    kickChannelMapRebuild(); // the channel map reads chrecs: fold the fresh records in
    return unlistedCache;
  }

  // Fast path: the full scan costs one throttled API call per in-stock SKU
  // (no truthful bulk endpoint exists), so it runs hourly at most. This
  // checks ONLY the items that scan never saw — the SKUs receiving/returns
  // just created — a handful of calls, seconds instead of minutes.
  async function runUnlistedDelta(cfg) {
    const stale = !unlistedCache.detail || Date.now() - unlistedCache.at > 60 * 60 * 1000;
    // pre-chrecs caches lack the per-channel link records: one full rescan fills them
    if (stale || !Array.isArray(unlistedCache.covered) || !unlistedCache.chrecs) return runUnlistedScan(cfg);
    if (unlistedScanRunning) return unlistedScanRunning; // a full scan is already underway
    const client = new LinnworksClient(cfg.linnworks);
    const items = await client.listInventory();
    const ignore = new Set((cfg.unlistedIgnore || []).map(s => String(s).toUpperCase()));
    const inStock = items.filter(it => {
      if (!it.stockItemId) return false;
      if (ignore.has(String(it.sku).toUpperCase())) return false;
      const l = (it.levels || []).find(x => x.locationId === cfg.linnworks.locationId);
      return l && (Number(l.stockLevel) > 0 || Number(l.available) > 0);
    }).slice(0, 300);
    const covered = new Set(unlistedCache.covered);
    const freshItems = inStock.filter(it => !covered.has(it.stockItemId));
    // rows whose stock is gone (sold / corrected away) leave the list too
    const stillStocked = new Set(inStock.map(i => String(i.sku).toUpperCase()));
    const kept = unlistedCache.detail.filter(d => stillStocked.has(d.sku));
    let changed = kept.length !== unlistedCache.detail.length;
    const label = (src) => /walmart/i.test(src) ? 'walmart' : /ebay/i.test(src) ? 'ebay' : /temu/i.test(src) ? 'temu' : '';
    for (const it of freshItems) {
      try {
        const channels = await client.getChannelSkus(it.stockItemId);
        covered.add(it.stockItemId);
        changed = true;
        for (const c of channels) {
          if (c.sku) {
            if (!unlistedCache.chskus) unlistedCache.chskus = {};
            const list = unlistedCache.chskus[it.stockItemId] || (unlistedCache.chskus[it.stockItemId] = []);
            const s = String(c.sku).toUpperCase();
            if (!list.includes(s)) list.push(s);
            if (c.source) {
              if (!unlistedCache.chrecs) unlistedCache.chrecs = {};
              const recs = unlistedCache.chrecs[it.stockItemId] || (unlistedCache.chrecs[it.stockItemId] = []);
              if (!recs.some(r => String(r.sku).toUpperCase() === s && r.source === c.source && (r.subSource || '') === (c.subSource || ''))) {
                recs.push({ sku: c.sku, source: c.source, subSource: c.subSource || '', refId: c.refId || '' });
              }
            }
          }
          if (!c.source) continue;
          const l2 = label(c.source);
          if (l2 && unlistedCache.sets && !unlistedCache.sets[l2].includes(it.stockItemId)) unlistedCache.sets[l2].push(it.stockItemId);
        }
        if (channels.length) continue;
        const l = (it.levels || []).find(x => x.locationId === cfg.linnworks.locationId) || {};
        kept.push({
          sku: String(it.sku).toUpperCase(),
          title: it.title || '',
          image: it.image || '',
          stockItemId: it.stockItemId,
          avail: Math.max(Number(l.available) || 0, Number(l.stockLevel) || 0),
        });
      } catch { /* one bad lookup never hides the rest */ }
    }
    if (changed) {
      kept.sort((a, b) => b.avail - a.avail || a.sku.localeCompare(b.sku));
      unlistedCache = { ...unlistedCache, skus: kept.map(d => d.sku), detail: kept, covered: [...covered] };
      try { fs.writeFileSync(path.join(app.getPath('userData'), 'unlisted-cache.json'), JSON.stringify(unlistedCache)); } catch { /* best effort */ }
      if (win && !win.isDestroyed()) win.webContents.send('unlisted:refreshed');
    }
    return unlistedCache;
  }

  function loadUnlistedDisk() {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'unlisted-cache.json'), 'utf8'));
      if (j && Array.isArray(j.detail)) unlistedCache = j;
    } catch { /* no saved scan yet */ }
  }

  // the channel-bypass maps ride every unlisted response so the renderer
  // can grey out "can't sell there" channels without an extra round trip
  const skipCfg = (cfg) => ({ chanSkips: cfg.channelSkips || {} });
  ipcMain.handle('stock:unlisted', async (_e, { force } = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      // cold boot: last session's scan answers INSTANTLY while a fresh scan
      // runs behind it ('unlisted:refreshed' swaps the cards when it lands)
      if (!unlistedCache.detail) loadUnlistedDisk();
      // Refresh must see SKUs created a minute ago. Young cache: only NEW
      // items can be missing, so the delta check answers in seconds — wait
      // for it and return an already-correct view. Stale cache: full rescan
      // in the background while the old view answers this call.
      if (force) {
        if (unlistedCache.detail && Date.now() - unlistedCache.at < 60 * 60 * 1000) {
          const c = await runUnlistedDelta(cfg);
          return { ok: true, skus: c.skus, detail: c.detail, channels: c.channels, ignored: cfg.unlistedIgnore || [], ...skipCfg(cfg) };
        }
        const prev = unlistedCache;
        unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
        const scan = runUnlistedScan(cfg);
        if (prev.detail) {
          scan.catch(() => { if (!unlistedCache.detail) unlistedCache = prev; });
          return { ok: true, skus: prev.skus, detail: prev.detail, channels: prev.channels, ignored: cfg.unlistedIgnore || [], ...skipCfg(cfg), stale: true };
        }
        const c = await scan;
        return { ok: true, skus: c.skus, detail: c.detail, channels: c.channels, ignored: cfg.unlistedIgnore || [], ...skipCfg(cfg) };
      }
      if (unlistedCache.detail) {
        const stale = Date.now() - unlistedCache.at > 60 * 60 * 1000;
        // a pre-chrecs cache (upgrade) rescans NOW, not in up to an hour:
        // the channel map has no link records until they exist
        if (stale || !unlistedCache.chrecs) runUnlistedScan(cfg).catch(() => { /* the cards keep the stale view */ });
        return { ok: true, skus: unlistedCache.skus, detail: unlistedCache.detail, channels: unlistedCache.channels, ignored: cfg.unlistedIgnore || [], ...skipCfg(cfg), stale };
      }
      const c = await runUnlistedScan(cfg);
      return { ok: true, skus: c.skus, detail: c.detail, channels: c.channels, ignored: cfg.unlistedIgnore || [], ...skipCfg(cfg) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // warm the listing scan shortly after boot so the cards never wait on a
  // page visit: SKUs created since the last scan get checked within seconds
  // (delta), and a stale cache triggers the full rescan behind the old view
  setTimeout(() => {
    const cfg = config.load();
    if (!cfg.captureOnly && cfg.linnworks && cfg.linnworks.applicationId) {
      loadUnlistedDisk();
      runUnlistedDelta(cfg).catch(() => { /* next visit retries */ });
    }
  }, 8000);

  // never-list toggle: claim bins and fakes leave the listings nag for good
  ipcMain.handle('stock:unlistedIgnore', (_e, { sku, remove }) => {
    const cfg = config.load();
    const key = String(sku || '').trim().toUpperCase();
    if (!key) return { ok: false, error: 'Missing SKU.' };
    const list = new Set((cfg.unlistedIgnore || []).map(s => String(s).toUpperCase()));
    if (remove) list.delete(key); else list.add(key);
    config.save({ unlistedIgnore: [...list].sort() });
    unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
    return { ok: true, ignored: [...list].sort() };
  });
  // channel bypass (owner 2026-09-12: "grey out channels they wouldn't be
  // able to sell to"): per-SKU one-offs and per-condition rules. Purely a
  // reporting filter — nothing is touched in Linnworks.
  ipcMain.handle('stock:channelSkip', (_e, { sku, channel, remove }) => {
    const key = String(sku || '').trim().toUpperCase();
    const ch = String(channel || '').trim().toLowerCase();
    if (!key || !ch) return { ok: false, error: 'Missing SKU or channel.' };
    const cfg = config.load();
    const map = { ...(cfg.channelSkips || {}) };
    const set = new Set(map[key] || []);
    if (remove) set.delete(ch); else set.add(ch);
    map[key] = [...set].sort();
    config.save({ channelSkips: map });
    return { ok: true, chanSkips: map };
  });
  // DropShip program + reorder points
  // shared by the desktop dropship view AND the phone stock editor
  async function dropshipSetPad(sku, qty) {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const key = String(sku || '').trim().toUpperCase();
    const n = Number(qty);
    if (!key) return { ok: false, error: 'Missing SKU.' };
    if (!Number.isInteger(n) || n < 0) return { ok: false, error: 'Pad must be a whole number of 0 or more.' };
    // Linnworks first (the program's source of truth), then the local mirror
    try {
      await new LinnworksClient(cfg.linnworks).setDropshipPad(key, n);
    } catch (e) {
      return { ok: false, error: e.message };
    }
    config.save({ dropshipPads: { ...(cfg.dropshipPads || {}), [key]: n } });
    runPadMaintenance().catch(() => { /* next pass retries */ });
    return { ok: true };
  }
  ipcMain.handle('dropship:setPad', (_e, { sku, qty }) => dropshipSetPad(sku, qty));
  ipcMain.handle('dropship:remove', async (_e, { sku }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const key = String(sku || '').trim().toUpperCase();
    const pads = { ...(cfg.dropshipPads || {}) };
    if (!(key in pads)) return { ok: false, error: 'Not in the program.' };
    const client = new LinnworksClient(cfg.linnworks);
    // zero the DropShip level first so nothing keeps selling from a pad
    try {
      await client.setDropshipPad(key, 0);
    } catch (e) {
      return { ok: false, error: e.message };
    }
    pads[key] = 0;
    config.save({ dropshipPads: pads });
    await runPadMaintenance().catch(() => { /* best effort */ });
    // now leave the program: the property goes, every machine follows
    try {
      await client.setDropshipPad(key, null);
    } catch { /* property lingers at pad 0 - removing again retries */ }
    delete pads[key];
    config.save({ dropshipPads: pads });
    return { ok: true };
  });
  ipcMain.handle('dropship:stats', () => computeReorderStats());
  ipcMain.handle('reorder:apply', async (_e, { entries }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = Array.isArray(entries) ? entries.slice(0, 500) : [];
    let applied = 0;
    const errors = [];
    try {
      const client = new LinnworksClient(cfg.linnworks);
      for (const e of list) {
        const min = Number(e.min);
        if (!e.stockItemId || !Number.isInteger(min) || min < 0) continue;
        try {
          await client.setStockMinimumLevel(e.stockItemId, cfg.linnworks.locationId, min);
          applied++;
        } catch (err) {
          errors.push(`${e.sku || e.stockItemId}: ${err.message}`);
        }
      }
      return { ok: true, applied, errors };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('stock:channelSkus', async (_e, { stockItemId }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      // WFS truth rides along so the popup can tell a deliberate sync-off
      // (WFS: Walmart holds the stock, Linnworks must not push) from a
      // seller-fulfilled listing that is silently not syncing
      const [channels, wfsItems] = await Promise.all([
        client.getChannelSkus(stockItemId),
        walmartWfsByItem(cfg).catch(() => null),
      ]);
      // best effort: stored channel prices ride along; a listing-specific
      // (Source+SubSource) row wins over the channel's default row
      let prices = [];
      try { prices = await client.getChannelPrices(stockItemId); } catch { /* dialog still works without prices */ }
      const norm = (s) => String(s || '').trim().toLowerCase();
      const wfsHere = wfsItems && wfsItems.get(String(stockItemId).toLowerCase());
      const wfsSkus = new Set(((wfsHere && wfsHere.listings) || []).map(l => String(l.sku).toUpperCase()));
      for (const c of channels) {
        const exact = prices.find(p => norm(p.source) === norm(c.source) && norm(p.subSource) === norm(c.subSource));
        const def = prices.find(p => norm(p.source) === norm(c.source) && !norm(p.subSource));
        const hit = exact || def;
        c.price = hit ? hit.price : null;
        c.priceKind = exact ? 'channel' : def ? 'default' : null;
        c.wfs = /walmart/i.test(c.source) && wfsSkus.has(String(c.sku).toUpperCase());
      }
      return { ok: true, channels };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Dead-row sweep for the channel-SKUs popup (owner 2026-09-16: a SKU
  // renamed on the channel leaves a stale link record behind). A record is
  // "gone" only when its SKU is absent from the channel's CURRENT scanned
  // catalog — the caller additionally restricts the sweep to sync-off rows,
  // because the scan feed lags and a listing created minutes ago would
  // otherwise vanish from the popup while very much alive.
  // Linnworks' catalog scans FLICKER: a snapshot can miss a listing that is
  // alive and Published (X13364GBSILVER-INTL vanished from one Walmart scan
  // and returned in the next, owner-chased 2026-09-21). One absent snapshot
  // is never proof — a row is "gone" only when TWO independent feed
  // downloads ≥15 minutes apart both lack it.
  const chGoneStrikes = new Map(); // 'chanKey|SKU' -> { firstAt, feedAt }
  ipcMain.handle('stock:channelSkusGone', async (_e, { records }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const list = Array.isArray(records) ? records.slice(0, 50) : [];
    if (!list.length) return { ok: true, gone: [] };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const channels = await client.getMappingChannels();
      const feeds = new Map(); // channel key -> { skus: Set|null, at }
      const gone = [];
      for (const r of list) {
        const ch = channels.find(c => c.source === r.source && c.subSource === r.subSource);
        if (!ch) continue; // channel unknown: cannot verify, keep the row
        const key = `${ch.id}|${ch.source}|${ch.subSource}`;
        if (!feeds.has(key)) {
          let skus = null;
          let at = 0;
          try {
            let hit = mappingCache.get(key);
            if (!hit || Date.now() - hit.at > 10 * 60 * 1000) {
              hit = { at: Date.now(), items: await client.getChannelItems(ch.id, ch.source, ch.subSource) };
              mappingCache.set(key, hit); // the mapping dialog reuses it
            }
            skus = new Set(hit.items.map(i => String(i.sku).toUpperCase()));
            at = hit.at;
          } catch { /* feed unreachable: keep every row of this channel */ }
          feeds.set(key, { skus, at });
        }
        const f = feeds.get(key);
        if (!f.skus || !f.skus.size) continue;
        const u = String(r.sku).toUpperCase();
        const gk = `${key}|${u}`;
        if (f.skus.has(u)) { chGoneStrikes.delete(gk); continue; } // it's back: clean slate
        const strike = chGoneStrikes.get(gk);
        if (!strike) { chGoneStrikes.set(gk, { firstAt: Date.now(), feedAt: f.at }); continue; }
        if (f.at === strike.feedAt || Date.now() - strike.firstAt < 15 * 60 * 1000) continue;
        gone.push({ sku: r.sku, source: r.source, subSource: r.subSource });
      }
      return { ok: true, gone };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // shared by the desktop grid AND the phone dashboard's stock editor.
  // prev = the level the caller was looking at, so the shared history can
  // record before → after (owner 2026-09-17: "everytime someone adds
  // stock, I want it in the history so I can see what people are doing")
  async function stockSetLevel(sku, level, prev) {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    const n = Number(level);
    if (!sku || !Number.isInteger(n) || n < 0) return { ok: false, error: 'Enter a whole number of 0 or more.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      // a composite holds no stock of its own (owner 2026-10-14): a count
      // typed on it would sit beside the children's and count twice
      const me = ((invCache.res && invCache.res.items) || []).find(it => String(it.sku).toUpperCase() === String(sku).toUpperCase());
      if (me && me.isComposite) return { ok: false, error: `${sku} is a composite: it draws from its parts. Adjust the parts instead.` };
      // the bulk history entry below is this change's one record in the
      // stock history too (skipLog keeps the Linnworks-side recorder quiet)
      const updated = await client.setStockLevel(String(sku), cfg.linnworks.locationId, n, { skipLog: true });
      // every hand edit joins the shared history the bulk imports use
      const before = Number.isFinite(Number(prev)) ? Number(prev) : null;
      if (before !== n) {
        bulkLogEntry({ mode: 'edit', file: '', rows: [{ sku: String(sku).toUpperCase(), before, qty: n, after: n }], skipped: [] });
      }
      // a hand-raised count on an unlisted SKU (found returns: OPEN-BOX /
      // USED / SCRAP) must reach the "needs listings" card at once, not
      // after the hour cache
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      // a corrected count can change routing decisions (e.g. "actually we DO
      // have some"): re-route and re-import right away instead of waiting
      // for the 5-minute passes
      (async () => {
        await runRouting();
        openOrdersCache = { at: 0, data: null, promise: null };
        await runOrderImport();
      })().catch(() => { /* the scheduled passes will catch up */ });
      return { ok: true, ...updated };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
  ipcMain.handle('stock:set', (_e, { sku, level, prev }) => stockSetLevel(sku, level, prev));
  // Stock history: one SKU's log (newest first), every SKU's log for a day
  // range (the History dialog's Stock tab) and today's per-SKU summary
  // every read merges the shared folder + bulk history first (insert-if-
  // absent, so a read can never double a row)
  ipcMain.handle('stock:history', (_e, { sku } = {}) => {
    try { syncStockLog(); return { ok: true, rows: db.annotateStockRows(db.stockHistory(String(sku || ''), 500)) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  // the Returns sheet's lines for one SKU since a moment, every computer's
  // (owner 2026-12-18: Stock history's return rate, returns over sales for
  // 30 days). A line counts under the SKU the customer ORDERED, whatever it
  // was graded: the stock_log return rows sit on the graded twin instead
  ipcMain.handle('stock:returns', (_e, { sku, since } = {}) => {
    try {
      const want = String(sku || '').trim().toUpperCase();
      const from = Date.parse(since) || 0;
      const rows = retsync.enabled() ? retsync.list() : db.listReturns(100000);
      const lines = [];
      for (const r of rows) {
        if ((Date.parse(r.created_at) || 0) < from) continue;
        for (const i of r.items || []) {
          if (String(i.sku || '').trim().toUpperCase() !== want) continue;
          lines.push({ created_at: r.created_at, source: r.source || '', condition: i.condition || '', qty: Number(i.qty) || 0 });
        }
      }
      return { ok: true, lines };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('stock:historyRange', (_e, { from, to } = {}) => {
    try { syncStockLog(); return { ok: true, rows: db.annotateStockRows(db.stockHistoryRange(from, to)) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  // Correct a history line (owner 2026-09-23): a plan says exactly what
  // Linnworks would get; apply re-plans against the live counts, sends only
  // that difference, and records the correction as a NEW line pointing at
  // the original — the original is never rewritten, so the shared folder
  // and the other desktops stay consistent.
  async function stockCorrectionPlan(cfg, { gid, del, qty, sku }) {
    syncStockLog();
    const original = db.stockLogGet(gid);
    if (!original) return { ok: false, error: 'That history line no longer exists.' };
    const client = new LinnworksClient(cfg.linnworks);
    const items = await client.listInventory();
    const levels = new Map();
    for (const it of items) {
      const l = (it.levels || []).find(x => x.locationId === cfg.linnworks.locationId);
      levels.set(String(it.sku).toUpperCase(), { level: l ? Number(l.stockLevel) || 0 : 0, sku: it.sku });
    }
    const plan = db.planStockCorrection({
      original, linkMap: db.stockLogLinkMap(), change: { del: !!del, qty, sku },
      levelOf: (k) => levels.has(String(k).toUpperCase()) ? levels.get(String(k).toUpperCase()).level : null,
      laterSet: (k, after) => db.stockLogLaterSet(k, after),
    });
    return { ...plan, original, client, levels };
  }
  ipcMain.handle('stock:historyPlan', async (_e, args = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    try {
      const p = await stockCorrectionPlan(cfg, args);
      if (!p.ok) return { ok: false, error: p.error };
      return { ok: true, text: p.text, notes: p.notes, recordOnly: p.recordOnly, applies: p.applies, eff: p.eff };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('stock:historyApply', async (_e, args = {}) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    try {
      const p = await stockCorrectionPlan(cfg, args);
      if (!p.ok) return { ok: false, error: p.error };
      const { original, client, levels, data } = p;
      const deltas = data.applied.map(a => ({ sku: (levels.get(a.sku) || {}).sku || a.sku, delta: a.delta }));
      if (deltas.length) {
        await client.changeStockLevels(deltas, cfg.linnworks.locationId,
          p.del ? 'Capture Station history delete' : 'Capture Station history edit', { skipLog: true });
      }
      const eff = p.eff;
      const dayOf = (d) => `${d.slice(5, 7)}/${d.slice(8, 10)}`;
      const note = p.del
        ? `deleted the entry from ${dayOf(original.day)}${p.notes.length ? ` · ${p.notes.join(' · ')}` : ''}`
        : (data.toSku !== data.fromSku
          ? `${data.fromSku} → ${data.toSku}${data.toQty !== data.fromQty ? ` · ${data.fromQty} → ${data.toQty}` : ''}`
          : `${data.fromQty} → ${data.toQty} units`) + ` · corrects the entry from ${dayOf(original.day)}${p.notes.length ? ` · ${p.notes.join(' · ')}` : ''}`;
      const netOnMain = data.applied.filter(a => a.sku === (data.toSku || eff.sku)).reduce((s, a) => s + a.delta, 0);
      const [row] = recordStockRows([{
        sku: data.toSku || eff.sku, locationId: cfg.linnworks.locationId,
        delta: p.del ? (data.applied.find(a => a.sku === eff.sku) || { delta: 0 }).delta : netOnMain,
        levelAfter: null,
        reason: p.del ? 'deleted' : (data.toSku && data.toSku !== data.fromSku ? 'edit-sku' : 'edit-qty'),
        changeSource: p.del ? 'Capture Station history delete' : 'Capture Station history edit',
        ref: original.ref || '', note, computer: stockLogComputer(), by: '',
        linkKind: p.del ? 'delete' : 'edit', linkGid: original.gid, data,
      }]);
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      (async () => {
        await runRouting();
        openOrdersCache = { at: 0, data: null, promise: null };
        await runOrderImport();
      })().catch(() => { /* the scheduled passes will catch up */ });
      return { ok: true, row, text: p.text, recordOnly: p.recordOnly };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('stock:historyToday', () => {
    try { syncStockLog(); return { ok: true, bySku: db.stockHistoryToday() }; } catch (e) { return { ok: false, error: e.message }; }
  });

  /* ---- bulk stock entry (owner 2026-09-17, reworked same day: "no excel
     import — I just want to write the SKU on the left column and the qty
     on the right"): typed SKU+Qty lines add to or replace the warehouse
     levels, with a history that rides the shared folder like WFS ---- */
  const bulkHistPath = () => path.join(app.getPath('userData'), 'stock-imports.json');
  const loadBulkHist = () => {
    try { const j = JSON.parse(fs.readFileSync(bulkHistPath(), 'utf8')); return Array.isArray(j) ? j : []; }
    catch { return []; }
  };
  // one entry = one stock movement (bulk import, hand edit, revert):
  // written locally AND appended to the shared folder with the station name
  function bulkLogEntry(partial) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ts: new Date().toISOString(),
      station: retsync.stationName() || 'this desktop',
      ...partial,
    };
    try { fs.writeFileSync(bulkHistPath(), JSON.stringify([entry, ...loadBulkHist()].slice(0, 200))); } catch { /* best effort */ }
    retsync.appendAux('stockimports', entry);
    // the same change reaches the stock history exactly once: the Linnworks
    // write above was told skipLog, this is the one recording (insert-if-
    // absent by bulk:<id>:<line>, so a later sync pass is a no-op)
    recordStockRows(db.stockRowsFromBulkEntry(entry), { share: false });
    return entry;
  }
  ipcMain.handle('stock:bulkApply', async (_e, { mode, rows, file, note }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const want = (Array.isArray(rows) ? rows : []).slice(0, 500)
      .map(r => ({ sku: String(r.sku || '').trim().toUpperCase(), qty: Number(r.qty) }))
      .filter(r => r.sku && Number.isInteger(r.qty) && r.qty >= 0);
    if (!want.length) return { ok: false, error: 'Nothing to import.' };
    if (mode !== 'add' && mode !== 'set') return { ok: false, error: 'Pick add or set.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      // fresh levels at apply time — the preview may be minutes old
      const items = await client.listInventory();
      const bySku = new Map(items.map(i => [String(i.sku).toUpperCase(), i]));
      const entryRows = [];
      const skipped = [];
      const deltas = [];
      for (const r of want) {
        const it = bySku.get(r.sku);
        if (!it) { skipped.push(r.sku); continue; }
        const lvl = (it.levels || []).find(l => l.locationId === cfg.linnworks.locationId);
        const before = lvl ? Number(lvl.stockLevel) || 0 : 0;
        const delta = mode === 'add' ? r.qty : r.qty - before;
        entryRows.push({ sku: r.sku, before, qty: r.qty, after: before + delta });
        if (delta !== 0) deltas.push({ sku: it.sku, delta });
      }
      if (!entryRows.length) return { ok: false, error: 'None of those SKUs exist in Linnworks.' };
      if (deltas.length) {
        await client.changeStockLevels(deltas, cfg.linnworks.locationId,
          mode === 'add' ? 'Capture Station bulk import (received)' : 'Capture Station bulk import (correction)', { skipLog: true });
      }
      const entry = bulkLogEntry({ mode, file: String(file || ''), note: String(note || '').trim().slice(0, 200), rows: entryRows, skipped });
      // same after-care as a single stock correction: fresh unlisted scan,
      // immediate re-route + re-import instead of waiting the 5-minute pass
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      (async () => {
        await runRouting();
        openOrdersCache = { at: 0, data: null, promise: null };
        await runOrderImport();
      })().catch(() => { /* the scheduled passes will catch up */ });
      return { ok: true, entry };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Reverse any history entry (owner 2026-09-17: "I can go in the history
  // and reverse any action"). It reverses the CHANGE, not the snapshot —
  // deltas, so sales and edits made since stay intact; a row whose change
  // would push below zero is clamped at zero and recorded as applied.
  ipcMain.handle('stock:bulkRevert', async (_e, { id }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const all = [...retsync.readAux('stockimports'), ...loadBulkHist()];
    const entry = all.find(e => e && e.id === id);
    if (!entry) return { ok: false, error: 'That history entry has not synced to this desktop yet.' };
    if (all.some(e => e && e.revertOf === id)) return { ok: false, error: 'Already reverted.' };
    // an entry whose units were partly moved to another SKU can't be
    // reverted wholesale — the moved units would be subtracted twice
    const undone = new Set(all.filter(e => e && e.revertOf).map(e => e.revertOf));
    if (all.some(e => e && e.mode === 'fix' && e.fixOf === id && !undone.has(e.id))) {
      return { ok: false, error: 'Units from this entry were moved to another SKU — revert those moves first.' };
    }
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const items = await client.listInventory();
      const bySku = new Map(items.map(i => [String(i.sku).toUpperCase(), i]));
      const rows = [];
      const deltas = [];
      for (const r of entry.rows || []) {
        if (r.before == null) continue; // an old edit with no recorded before: nothing to compute
        const it = bySku.get(String(r.sku).toUpperCase());
        if (!it) continue; // SKU deleted since
        const lvl = (it.levels || []).find(l => l.locationId === cfg.linnworks.locationId);
        const cur = lvl ? Number(lvl.stockLevel) || 0 : 0;
        const change = (Number(r.after) || 0) - (Number(r.before) || 0);
        if (!change) continue;
        const delta = Math.max(-cur, -change);
        if (!delta) continue;
        rows.push({ sku: String(r.sku).toUpperCase(), before: cur, qty: delta, after: cur + delta });
        deltas.push({ sku: it.sku, delta });
      }
      if (!deltas.length) return { ok: false, error: 'Nothing to reverse — the change was zero, already gone, or the SKUs no longer exist.' };
      await client.changeStockLevels(deltas, cfg.linnworks.locationId, 'Capture Station revert', { skipLog: true });
      const rec = bulkLogEntry({ mode: 'revert', revertOf: id, file: '', rows, skipped: [] });
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      (async () => {
        await runRouting();
        openOrdersCache = { at: 0, data: null, promise: null };
        await runOrderImport();
      })().catch(() => { /* the scheduled passes will catch up */ });
      return { ok: true, entry: rec };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Move units of one past history line onto the SKU they SHOULD have gone
  // to (owner 2026-09-17: an import went in as brand new when the units were
  // open box). Deducts from the wrongly credited SKU (clamped at zero, like
  // reverts), credits the right one, and logs the move as its own entry —
  // reversible like everything else.
  ipcMain.handle('stock:bulkFix', async (_e, { id, rowIdx, toSku, qty }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const all = [...retsync.readAux('stockimports'), ...loadBulkHist()];
    const entry = all.find(e => e && e.id === id);
    if (!entry) return { ok: false, error: 'That history entry has not synced to this desktop yet.' };
    if (all.some(e => e && e.revertOf === id)) return { ok: false, error: 'That entry was reverted — there is nothing left to move.' };
    const row = (entry.rows || [])[Number(rowIdx)];
    if (!row) return { ok: false, error: 'That line is missing from the entry.' };
    const change = (Number(row.after) || 0) - (Number(row.before) || 0);
    if (change <= 0) return { ok: false, error: 'Only lines that ADDED stock can be moved to another SKU.' };
    const undone = new Set(all.filter(e => e && e.revertOf).map(e => e.revertOf));
    const moved = all
      .filter(e => e && e.mode === 'fix' && e.fixOf === id && Number(e.fixRow) === Number(rowIdx) && !undone.has(e.id))
      .reduce((s, e) => s + (Number(e.fixQty) || 0), 0);
    const avail = change - moved;
    if (avail <= 0) return { ok: false, error: 'Those units were already moved.' };
    const m = Number(qty);
    if (!Number.isInteger(m) || m < 1 || m > avail) return { ok: false, error: `Units must be a whole number between 1 and ${avail}.` };
    const from = String(row.sku || '').toUpperCase();
    const to = String(toSku || '').trim().toUpperCase();
    if (!to) return { ok: false, error: 'Pick the SKU the units should have gone to.' };
    if (to === from) return { ok: false, error: 'That is the same SKU.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      const items = await client.listInventory();
      const bySku = new Map(items.map(i => [String(i.sku).toUpperCase(), i]));
      const toIt = bySku.get(to);
      if (!toIt) return { ok: false, error: `${to} does not exist in Linnworks.` };
      const levelOf = (it) => {
        const l = (it.levels || []).find(x => x.locationId === cfg.linnworks.locationId);
        return l ? Number(l.stockLevel) || 0 : 0;
      };
      const fromIt = bySku.get(from);
      const fromCur = fromIt ? levelOf(fromIt) : 0;
      const toCur = levelOf(toIt);
      const dFrom = fromIt ? Math.max(-fromCur, -m) : 0; // never below zero
      const deltas = [{ sku: toIt.sku, delta: m }];
      if (dFrom) deltas.push({ sku: fromIt.sku, delta: dFrom });
      await client.changeStockLevels(deltas, cfg.linnworks.locationId, 'Capture Station history correction (wrong SKU)', { skipLog: true });
      const rec = bulkLogEntry({
        mode: 'fix', fixOf: id, fixRow: Number(rowIdx), fixQty: m, file: '',
        rows: [
          { sku: from, before: fromIt ? fromCur : null, qty: dFrom, after: fromIt ? fromCur + dFrom : null },
          { sku: to, before: toCur, qty: m, after: toCur + m },
        ],
        skipped: [],
      });
      unlistedCache = { at: 0, skus: null, detail: null, channels: [] };
      (async () => {
        await runRouting();
        openOrdersCache = { at: 0, data: null, promise: null };
        await runOrderImport();
      })().catch(() => { /* the scheduled passes will catch up */ });
      return { ok: true, entry: rec };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  ipcMain.handle('stock:bulkHistory', () => {
    const seen = new Set();
    const all = [];
    for (const e of [...retsync.readAux('stockimports'), ...loadBulkHist()]) {
      if (!e || !e.id || seen.has(e.id)) continue;
      seen.add(e.id);
      all.push(e);
    }
    all.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
    return { ok: true, entries: all.slice(0, 100) };
  });
  // Minimum (reorder alert) level for one SKU at the primary warehouse.
  ipcMain.handle('stock:setMin', async (_e, { stockItemId, level }) => {
    invCacheClear();
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode: no Linnworks access.' };
    const n = Number(level);
    if (!stockItemId) return { ok: false, error: 'Missing stock item.' };
    if (!Number.isInteger(n) || n < 0) return { ok: false, error: 'Enter a whole number of 0 or more.' };
    try {
      const client = new LinnworksClient(cfg.linnworks);
      await client.setStockMinimumLevel(stockItemId, cfg.linnworks.locationId, n);
      return { ok: true, minimumLevel: n };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  // Cost column (owner 2026-10-05): editable only on stations with the Cost
  // tick; every change is a COST line in the SKU's stock history (delta 0 —
  // never a stock move — with from/to in data) that rides the shared folder
  // like every other line. The cost itself lives in the software (item_costs
  // + costs-<STATION>.jsonl), never in Linnworks (owner 2026-10-07).
  ipcMain.handle('stock:setCost', (_e, { sku, cost, from }) => {
    invCacheClear();
    const cfg = config.load();
    if (!(cfg.pages && cfg.pages.cost)) return { ok: false, error: 'Cost is off on this station (Settings › General).' };
    const n = Math.round((Number(cost) || 0) * 100) / 100;
    if (!sku) return { ok: false, error: 'Missing stock item.' };
    if (!Number.isFinite(n) || n < 0) return { ok: false, error: 'Enter a cost of 0 or more.' };
    try {
      costPut(sku, n);
      const prev = Math.round((Number(from) || 0) * 100) / 100;
      recordStockRows([{
        sku, locationId: (cfg.linnworks && cfg.linnworks.locationId) || '', delta: 0, levelAfter: null,
        reason: 'cost', changeSource: 'Capture Station cost', ref: '', note: '',
        computer: stockLogComputer(), by: '', data: { from: prev, to: n },
      }]);
      return { ok: true, cost: n };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });

  // One-time move OFF Linnworks (owner 2026-10-07: "remove it from there").
  // Every cost the app wrote to Linnworks left a COST line (from → to), so
  // per SKU: the latest `to` becomes the software's cost (if none is saved
  // yet) and Linnworks' purchase price goes back to the first line's `from`
  // — the value it held before the app touched it (0 for nearly all). Only
  // an item still showing the app's value is written, so a price someone
  // typed into Linnworks by hand since is left alone. Idempotent; runs
  // once per station with the Cost tick, retries next boot if it fails.
  const costMovePath = () => path.join(app.getPath('userData'), 'cost-move-done.json');
  async function moveCostsOffLinnworks(cfg) {
    if (fs.existsSync(costMovePath())) return;
    syncStockLog();
    syncCosts();
    const first = {}; // sku -> pre-app value
    const latest = {}; // sku -> { to, at, computer }
    for (const r of db.costLogRows()) {
      let d = {};
      try { d = JSON.parse(r.data || '{}'); } catch { /* unreadable line */ }
      const k = String(r.sku).toUpperCase();
      if (!(k in first)) first[k] = Math.round((Number(d.from) || 0) * 100) / 100;
      latest[k] = { to: Math.round((Number(d.to) || 0) * 100) / 100, at: r.created_at, computer: r.computer };
    }
    const skus = Object.keys(latest);
    if (!skus.length) { fs.writeFileSync(costMovePath(), JSON.stringify({ at: new Date().toISOString(), moved: 0 })); return; }
    // seed the software store from the history where nothing is saved yet
    for (const k of skus) {
      if (!db.costGet(k)) {
        const row = db.costUpsert({ sku: k, cost: latest[k].to, updated_at: latest[k].at, station: latest[k].computer || '' });
        if (row) retsync.appendAux('costs', row);
      }
    }
    const client = new LinnworksClient(cfg.linnworks);
    const items = await client.listInventory();
    let moved = 0;
    for (const it of items) {
      const k = String(it.sku || '').toUpperCase();
      if (!(k in latest) || !it.stockItemId) continue;
      const cur = Math.round((Number(it.purchasePrice) || 0) * 100) / 100;
      if (cur === first[k] || Math.abs(cur - latest[k].to) > 0.005) continue; // already back, or hand-edited since
      await client.setPurchasePrice(it.stockItemId, first[k]);
      moved++;
    }
    fs.writeFileSync(costMovePath(), JSON.stringify({ at: new Date().toISOString(), moved, skus: skus.length }));
    console.log(`[cost] moved ${moved} purchase price(s) off Linnworks; ${skus.length} SKU(s) carry a software cost`);
  }
  // Receiving is file + webhook only (no Linnworks), so it works in any mode;
  // the page itself is hidden unless pages.receiving is enabled.
  ipcMain.handle('receiving:finish', (_e, payload) => finishReceiving(payload));
  ipcMain.handle('receiving:list', () => listReceivingSessions());
  // shared returns folder picker (Settings → Returns sync). Saving the
  // config re-points the engine via the config:set hook above.
  // popover ✕: forget a stale/renamed desktop — deletes its file from the
  // shared folder; its returns leave every desktop until it syncs again
  ipcMain.handle('retsync:removeStation', (_e, { name }) => retsync.removeStation(name));

  ipcMain.handle('retsync:chooseFolder', async () => {
    const cur = (config.load().returnsSync || {}).folder || '';
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose the shared returns folder (Google Drive / OneDrive / network share)',
      defaultPath: cur || app.getPath('documents'),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (canceled || !filePaths[0]) return { ok: false, folder: cur };
    config.save({ returnsSync: { folder: filePaths[0] } });
    startRetSync();
    pushState();
    return { ok: true, folder: filePaths[0] };
  });
  ipcMain.handle('receiving:chooseFolder', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose receiving session folder',
      defaultPath: receivingFolder(),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (canceled || !filePaths[0]) return { ok: false, folder: receivingFolder() };
    config.save({ receiving: { folder: filePaths[0] } });
    pushState();
    return { ok: true, folder: filePaths[0] };
  });
  // embedded marketplace browser pane
  ipcMain.handle('browser:layout', (_e, b) => layoutPane(b || {}));
  // generic external open (default browser) — https only
  ipcMain.handle('app:openExternal', (_e, { url }) => {
    if (!/^https:\/\//i.test(String(url || ''))) return { ok: false, error: 'Only https links.' };
    shell.openExternal(String(url));
    return { ok: true };
  });
  ipcMain.handle('browser:open', (_e, { orderNumber, channel, url, kind }) => {
    const cfg = config.load();
    if (cfg.captureOnly) return { ok: false, error: 'Capture-only mode.' };
    let target = String(url || '');
    if (!target) {
      target = buildMarketUrl(cfg, channel, orderNumber, kind);
      if (!target) return { ok: false, error: 'No marketplace link set for this channel.' };
    }
    if (!/^https:\/\//i.test(target)) return { ok: false, error: 'Only https pages can load here.' };
    ensurePane().webContents.loadURL(target).catch(() => { /* nav errors show in-pane */ });
    return { ok: true };
  });
  // the pane header's globe: a native popup with the seller portals (native
  // so the marketplace page below can never draw over it); the current
  // site wears the checkmark
  // (the Returns tab's Returns log | Shelf dropdown is an in-app <dialog>
  // in the renderer now — owner 2026-09-12, "make it a dropdown"; the
  // marketplace pane yields to open dialogs so it can't draw over it)
  ipcMain.handle('browser:platformMenu', () => {
    if (!paneView || !win || win.isDestroyed()) return { ok: false };
    const HOMES = [
      { label: 'Walmart Seller Center', key: 'walmart', url: 'https://seller.walmart.com/orders/manage-orders' },
      { label: 'eBay Seller Hub', key: 'ebay', url: 'https://www.ebay.com/sh/ord' },
      { label: 'Temu Seller Central', key: 'temu', url: 'https://seller.temu.com/' },
    ];
    let host = '';
    try { host = new URL(paneView.webContents.getURL()).hostname.toLowerCase(); } catch { /* blank pane */ }
    Menu.buildFromTemplate(HOMES.map(h => ({
      label: h.label,
      type: 'checkbox',
      checked: host.includes(h.key),
      click: () => { ensurePane().webContents.loadURL(h.url).catch(() => { /* nav errors show in-pane */ }); },
    }))).popup({ window: win });
    return { ok: true };
  });
  ipcMain.handle('browser:nav', (_e, { action }) => {
    if (!paneView) return { ok: false };
    const wc = paneView.webContents;
    if (action === 'back' && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
    else if (action === 'forward' && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
    else if (action === 'reload') wc.reload();
    return { ok: true };
  });
  ipcMain.handle('browser:zoom', (_e, { dir }) => {
    if (!paneView) return { ok: false };
    return { ok: true, factor: paneSetZoom(dir) };
  });
  ipcMain.handle('browser:print', () => {
    if (paneView) paneView.webContents.print();
    return { ok: true };
  });
  ipcMain.handle('clipboard:copy', (_e, text) => {
    const value = String(text ?? '');
    clipboard.writeText(value);
    // Prime the watcher so copying from inside the app never re-ingests
    // (which would otherwise flash the duplicate banner at the packer).
    lastClipboardText = value;
    return { ok: true };
  });
}

/* ---------- browser access (owner 2026-10-20) ---------- */

const web = { server: null, error: '' };
let labelPdfFor = null; // set once the Ship handlers exist: ({ id | tracking | po }) => { ok, pdf, filename } | { ok: false, status, error }
const webUrl = (cfg) => `http://localhost:${cfg.web.port}/?k=${cfg.web.key}`;

// how the desktop window looks now (theme, menu), for a browser tab to open the same way
async function webLook() {
  if (!win || win.isDestroyed()) return {};
  const read = win.webContents.executeJavaScript(
    `Object.fromEntries(${JSON.stringify(webserve.LOOK_KEYS)}.map(k => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null))`).catch(() => ({}));
  return Promise.race([read, new Promise(r => setTimeout(() => r({}), 1500))]); // never hold the page up
}

async function startWeb() {
  await stopWeb();
  let cfg = config.load();
  if (!cfg.web || !cfg.web.enabled) { web.error = ''; return; }
  if (!cfg.web.key) cfg = config.save({ web: { key: webserve.newKey() } });
  const server = webserve.createServer({
    port: Number(cfg.web.port) || 47391,
    getKey: () => config.load().web.key,
    handlers: ipcHandlers,
    eventTarget: () => (win && !win.isDestroyed() ? win.webContents : null),
    version: app.getVersion(),
    getLook: webLook,
    labelPdf: (q) => (labelPdfFor ? labelPdfFor(q) : { ok: false, status: 503, error: 'The app is still starting.' }),
  });
  try {
    await server.listen();
    web.server = server;
    web.error = '';
  } catch (e) {
    web.error = e && e.code === 'EADDRINUSE' ? `Port ${cfg.web.port} is in use by another program.` : String((e && e.message) || e);
  }
}

async function stopWeb() {
  const s = web.server;
  web.server = null;
  if (s) await s.close();
}

// Office server: boot and every change of its setting. A server computer
// also opens DWS Stock when Windows starts, since the other computers
// depend on it being up.
async function startOfficeServer() {
  const cfg = config.load().server || {};
  await officeserver.configure({
    enabled: !!cfg.enabled, port: cfg.port, backupDir: cfg.backupDir, userData: app.getPath('userData'),
    folder: () => String(((config.load().returnsSync || {}).folder) || ''),
  });
  if (app.isPackaged && !IS_TEST_RUN) {
    try { app.setLoginItemSettings({ openAtLogin: !!cfg.enabled }); } catch { /* not supported here */ }
  }
}

/* ---------- window & menu ---------- */

// The colour a window shows before its page has drawn, matched to the theme
// this computer last used, so a dark screen never opens on a light flash.
// The page reports its theme as it applies it (theme.js -> 'ui:theme').
const WINDOW_BG = { light: '#f7f7f6', dark: '#181817' };
const uiThemePath = () => path.join(app.getPath('userData'), 'ui-theme.json');
let uiThemeLast = null;
function lastUiTheme() {
  if (uiThemeLast) return uiThemeLast;
  try { uiThemeLast = JSON.parse(fs.readFileSync(uiThemePath(), 'utf8')).theme === 'dark' ? 'dark' : 'light'; } catch { uiThemeLast = 'light'; }
  return uiThemeLast;
}
// the window's own frame follows the theme too (owner 2026-12-20: "make this
// container black as well"): Windows draws a dark title bar while the app's
// native theme is dark, and the File / Edit / View bar, which Windows never
// darkens, folds away in dark mode until Alt is pressed
// (System keeps 'system', so the page's own light / dark still follows the computer)
let uiThemeMode = null;
function uiFrameTheme(theme, mode) {
  try { nativeTheme.themeSource = mode === 'system' ? 'system' : theme; } catch { /* cosmetic */ }
  if (process.platform === 'darwin' || !win || win.isDestroyed()) return;
  try { win.setAutoHideMenuBar(theme === 'dark'); win.setMenuBarVisibility(theme !== 'dark'); } catch { /* cosmetic */ }
}
app.whenReady().then(() => {
  try { const j = JSON.parse(fs.readFileSync(uiThemePath(), 'utf8')); uiThemeMode = j.mode || null; nativeTheme.themeSource = j.mode === 'system' ? 'system' : lastUiTheme(); } catch { /* light, as before */ }
});
ipcMain.on('ui:theme', (e, t, m) => {
  const theme = t === 'dark' ? 'dark' : 'light';
  const mode = m === 'system' || m === 'dark' || m === 'light' ? m : theme;
  if (win && !win.isDestroyed()) { try { win.setBackgroundColor(WINDOW_BG[theme]); } catch { /* cosmetic */ } }
  if (win && !win.isDestroyed() && e.sender === win.webContents) uiFrameTheme(theme, mode);
  if (mode !== uiThemeMode) { uiThemeMode = mode; try { fs.writeFileSync(uiThemePath(), JSON.stringify({ theme, mode })); } catch { /* cosmetic */ } }
  if (theme === lastUiTheme()) return;
  uiThemeLast = theme;
  try { fs.writeFileSync(uiThemePath(), JSON.stringify({ theme, mode })); } catch { /* cosmetic */ }
});

// Start-up splash (owner 2026-12-02: "whenever I load the software, why does
// it have this black box? Can we replace it with an animation"). The main
// window used to be put on screen before anything was drawn: a small blank
// window, maximized at once, which sat there as a black-framed white box
// while the database and the shared folder loaded. Now a small logo window
// with an animation opens first (splash.html), the main window stays hidden
// until its first frame is drawn, and the two swap in revealWindow.
let splash = null;
function openSplash() {
  // the automated suites start exactly as before
  if (process.env.CAPTURE_E2E === '1' || process.env.CAPTURE_SMOKE === '1') return Promise.resolve();
  return new Promise((resolve) => {
    let going = false;
    const go = () => { if (!going) { going = true; resolve(); } };
    try {
      splash = new BrowserWindow({
        width: 300, height: 260, center: true, frame: false, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
        show: false, backgroundColor: WINDOW_BG[lastUiTheme()], title: 'DWS Stock',
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
      });
      splash.on('closed', () => { splash = null; });
      // a beat after it shows, so its first frame is on screen before start-up takes the main thread
      splash.once('ready-to-show', () => { if (splash && !splash.isDestroyed()) splash.show(); setTimeout(go, 120); });
      splash.loadFile(path.join(__dirname, '..', 'renderer', 'splash.html')).catch(go);
      setTimeout(go, 1500); // start-up never waits on the splash
    } catch { go(); }
  });
}
function closeSplash() {
  const s = splash;
  splash = null;
  if (s && !s.isDestroyed()) s.destroy();
}
// The main window comes on screen here, once: maximized in the same step when
// it was closed maximized, so it is never seen small first. The splash goes
// as it appears.
let winRevealed = false;
let winStartMaximized = false;
function revealWindow() {
  if (!winRevealed && win && !win.isDestroyed()) {
    winRevealed = true;
    if (winStartMaximized) win.maximize();
    win.show();
  }
  closeSplash();
}

/* ---------- New Window (owner 2026-12-12) ----------
   "I want to be able to right click and make a certain tab its own app ...
   just New Window", "I should be able to x it out". Right-click a page in
   the menu: that page opens in a window of its own, beside the main one.
   It is the same app page (index.html?solo=<tab>[:<screen>]), told the same
   live updates as the main window (the send hook in createWindow); it has the
   same menu (owner 2026-12-22), and its own X closes it. The docked marketplace panes stay in the
   main window (preload stubs their layout calls in a solo window). */
function openSoloWindow(solo, title) {
  if (!win || win.isDestroyed() || !/^tab[A-Za-z]+(:\d{1,2})?$/.test(String(solo || ''))) return { ok: false };
  const area = screen.getDisplayMatching(win.getBounds()).workArea;
  const half = Math.floor(area.width / 2);
  // the first one splits the screen with the main window; more step down from it
  if (!soloWins.size) {
    soloRestore = { bounds: win.getNormalBounds(), maximized: win.isMaximized() };
    if (win.isMaximized()) win.unmaximize();
    if (win.isFullScreen()) win.setFullScreen(false);
    win.setBounds({ x: area.x, y: area.y, width: half, height: area.height });
  }
  const step = (soloWins.size % 6) * 30;
  const w = new BrowserWindow({
    x: area.x + half + step, y: area.y + step,
    width: Math.max(430, area.width - half - step), height: Math.max(640, area.height - step),
    minWidth: 430, minHeight: 640,
    backgroundColor: WINDOW_BG[lastUiTheme()],
    title: `DWS Stock · ${String(title || '').slice(0, 40)}`,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });
  soloWins.add(w);
  w.on('closed', () => {
    soloWins.delete(w);
    // the last one closed: the main window goes back to how it was
    if (!soloWins.size && soloRestore && win && !win.isDestroyed()) {
      const r = soloRestore; soloRestore = null;
      try { win.setBounds(r.bounds); if (r.maximized) win.maximize(); } catch { /* the screen changed: leave it */ }
    }
  });
  w.webContents.on('context-menu', (_e, params) => {
    const items = [];
    if (params.isEditable) {
      items.push(
        { label: 'Cut', accelerator: 'CmdOrCtrl+X', enabled: params.editFlags.canCut, click: () => { w.webContents.cut(); lastClipboardText = params.selectionText; } },
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', enabled: params.editFlags.canCopy, click: () => { w.webContents.copy(); lastClipboardText = params.selectionText; } },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', enabled: params.editFlags.canPaste, click: () => w.webContents.paste() },
        { type: 'separator' },
        { label: 'Select all', accelerator: 'CmdOrCtrl+A', click: () => w.webContents.selectAll() },
      );
    } else if ((params.selectionText || '').trim()) {
      items.push({ label: 'Copy', accelerator: 'CmdOrCtrl+C', click: () => { w.webContents.copy(); lastClipboardText = params.selectionText; } });
    }
    if (items.length) Menu.buildFromTemplate(items).popup({ window: w });
  });
  w.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), { query: { solo: String(solo) } });
  return { ok: true };
}
ipcMain.handle('window:new', (_e, { solo, title } = {}) => openSoloWindow(solo, title));

function createWindow() {
  // the window reopens at the size it was closed at (owner request 2026-08-17);
  // position is left to the OS so a moved monitor never strands it off-screen
  const winStatePath = path.join(app.getPath('userData'), 'window-state.json');
  let winState = null;
  try { winState = JSON.parse(fs.readFileSync(winStatePath, 'utf8')); } catch { /* first run */ }
  win = new BrowserWindow({
    width: Math.max(430, Number(winState && winState.width) || 860),
    height: Math.max(640, Number(winState && winState.height) || 1000),
    minWidth: 430,
    minHeight: 640,
    show: false, // revealWindow puts it on screen once its first frame is drawn
    backgroundColor: WINDOW_BG[lastUiTheme()],
    autoHideMenuBar: lastUiTheme() === 'dark', // dark: File / Edit / View fold away until Alt
    title: 'DWS Stock',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  winRevealed = false;
  winStartMaximized = !!(winState && winState.maximized);
  win.once('ready-to-show', revealWindow);
  win.webContents.once('did-fail-load', revealWindow); // a page that cannot load still gets its window
  win.on('close', (e) => {
    // this computer is the server: closing the window would cut every other
    // computer off, so the window steps aside instead unless Quit was meant
    if (officeserver.running() && !quitting && !IS_TEST_RUN) {
      const pick = dialog.showMessageBoxSync(win, {
        type: 'question', buttons: ['Keep running', 'Quit DWS Stock'], defaultId: 0, cancelId: 0,
        message: 'This computer is the server',
        detail: 'Other computers share their work through DWS Stock on this computer. Keep it running and this window is only minimized. Quit, and sharing stops until DWS Stock is opened here again.',
      });
      if (pick === 0) { e.preventDefault(); win.minimize(); return; }
    }
    try {
      const b = win.getNormalBounds();
      fs.writeFileSync(winStatePath, JSON.stringify({ width: b.width, height: b.height, maximized: winRevealed ? win.isMaximized() : winStartMaximized }));
    } catch { /* best effort */ }
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  // everything this window is told, the browser tabs are told too
  const sendToWindow = win.webContents.send.bind(win.webContents);
  win.webContents.send = (channel, ...args) => {
    sendToWindow(channel, ...args);
    for (const w of soloWins) if (!w.isDestroyed()) w.webContents.send(channel, ...args);
    if (web.server) web.server.broadcast(channel, args[0]);
  };
  wirePaneResync(win);
  // right-click copy/paste menu, standard across the whole app; in-app copies
  // prime the clipboard watcher so they never re-ingest as order captures
  win.webContents.on('context-menu', (_e, params) => {
    const items = [];
    if (params.isEditable) {
      items.push(
        { label: 'Cut', accelerator: 'CmdOrCtrl+X', enabled: params.editFlags.canCut,
          click: () => { win.webContents.cut(); lastClipboardText = params.selectionText; } },
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', enabled: params.editFlags.canCopy,
          click: () => { win.webContents.copy(); lastClipboardText = params.selectionText; } },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', enabled: params.editFlags.canPaste,
          click: () => win.webContents.paste() },
        { type: 'separator' },
        { label: 'Select all', accelerator: 'CmdOrCtrl+A', click: () => win.webContents.selectAll() },
      );
    } else if ((params.selectionText || '').trim()) {
      items.push({ label: 'Copy', accelerator: 'CmdOrCtrl+C',
        click: () => { win.webContents.copy(); lastClipboardText = params.selectionText; } });
    }
    if (items.length) Menu.buildFromTemplate(items).popup({ window: win });
  });
  // find in page (owner 2026-10-12: "Ctrl+F / Command+F to search for items"):
  // Chromium's own find, so matches highlight natively on every page
  win.webContents.on('found-in-page', (_e, r) => {
    win.webContents.send('find:result', { matches: r.matches, active: r.activeMatchOrdinal, final: r.finalUpdate });
  });
  win.webContents.on('did-finish-load', () => {
    if (!pendingNotice) return;
    win.webContents.send('app:notice', { message: pendingNotice });
    pendingNotice = '';
  });
  if (IS_DEMO) require('./demo.js').seedDemo(win, db);
  // Focus can strand on the native marketplace view (it is a separate
  // surface): the window looks active but keystrokes go nowhere and inputs
  // "stick". Whenever the WINDOW gains focus, hand the keyboard to the app's
  // own web contents — unless the pane is attached and deliberately in use.
  win.on('focus', () => {
    if (!paneAttached) win.webContents.focus();
  });
  win.on('closed', () => { win = null; for (const w of soloWins) if (!w.isDestroyed()) w.destroy(); });
  if (process.env.CAPTURE_SMOKE === '1') {
    win.webContents.on('console-message', (_e, level, message) => {
      console.log(`[renderer:${level}] ${message}`);
    });
  }
}

function buildMenu() {
  const mac = process.platform === 'darwin';
  const template = [
    // macOS titles the FIRST menu with the app's name and expects the
    // standard app menu there; without it File got swallowed into it
    ...(mac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Export Today to CSV', accelerator: 'CmdOrCtrl+E', click: () => exportCsv() },
        {
          label: 'Export Channel SKUs',
          submenu: [
            { label: 'Walmart…', click: () => exportChannelSkus('walmart') },
            { label: 'eBay…', click: () => exportChannelSkus('ebay') },
            { label: 'Temu…', click: () => exportChannelSkus('temu') },
          ],
        },
        {
          label: 'Back Up Database Now',
          click: () => {
            try {
              const res = db.backup();
              db.open();
              dialog.showMessageBox(win, {
                message: res.healthy
                  ? `Backup saved:\n${res.dest}`
                  : `The database failed its health check (${res.detail}) — the last good backup was kept untouched.\nA copy of the damaged file was saved for recovery:\n${res.dest}`,
              });
            } catch (e) {
              dialog.showErrorBox('Backup failed', e.message);
            }
          },
        },
        { type: 'separator' },
        { label: 'Settings', accelerator: 'CmdOrCtrl+,', click: () => win && win.webContents.send('ui:open-settings') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    // Cmd+C/V/X/A/Z on macOS only work when the application menu carries
    // the edit roles — without an Edit menu copy/paste did nothing on Mac
    // (owner report 2026-09-12); Windows fires them natively either way
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        // Cmd+H is the system-wide Hide on macOS (the app menu owns it now)
        { label: 'History', accelerator: mac ? 'Cmd+Shift+H' : 'Ctrl+H', click: () => win && win.webContents.send('ui:open-history') },
        { label: 'Ignored Clipboard Log', click: () => win && win.webContents.send('ui:open-debug') },
        { type: 'separator' },
        // dev-only tools stay out of installed builds (warehouse machines)
        ...(app.isPackaged ? [] : [{ role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }]),
        // zoom goes through the renderer's own pipeline: the raw Electron
        // roles zoomed the page but never told browserLayout, so the native
        // marketplace pane kept its old bounds and overlapped the sheet
        // (owner 2026-09-17, "the split screen for the capture page is broken")
        { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', click: () => { if (wmSiteZoomHook && wmSiteZoomHook('reset')) return; if (win) win.webContents.send('ui:zoom', { dir: 'reset' }); } },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', click: () => { if (wmSiteZoomHook && wmSiteZoomHook('in')) return; if (win) win.webContents.send('ui:zoom', { dir: 'in' }); } },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => { if (wmSiteZoomHook && wmSiteZoomHook('out')) return; if (win) win.webContents.send('ui:zoom', { dir: 'out' }); } },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ---------- lifecycle ---------- */

// Startup integrity gate: if the live db fails its health check, offer the
// newest healthy backup instead of limping along corrupt. The damaged file
// is quarantined beside the db either way; declining keeps the status quo.
// Stock history recorder: the Linnworks client raises one event per level
// write (deltas or a hand-set count); this turns it into stock_log rows.
// The reason comes from the caller's meta when given, else from the
// changeSource string every call site already passes to Linnworks.
function stockLogReason(changeSource, meta) {
  if (meta && meta.reason) return meta.reason;
  const cs = String(changeSource || '').toLowerCase();
  if (cs.includes('dropship pad')) return 'dropship';
  if (cs.includes('substitution')) return 'substitution';
  if (cs.includes('wfs')) return 'wfs';
  if (cs.includes('wholesale void')) return 'wholesale-void';
  if (cs.includes('wholesale')) return 'wholesale';
  if (cs.includes('new sku')) return 'new-sku';
  if (cs.includes('return delete')) return 'return-delete';
  if (cs.includes('return edit')) return 'return-edit';
  if (cs.includes('return')) return 'return';
  if (cs.includes('stock page')) return 'set';
  if (cs.includes('bulk import (received)')) return 'bulk-add';
  if (cs.includes('bulk import')) return 'bulk-set';
  if (cs.includes('revert')) return 'revert';
  if (cs.includes('history correction')) return 'correction';
  if (cs.includes('history delete')) return 'deleted';
  if (cs.includes('history edit')) return 'edit-qty';
  return 'other';
}
let invCacheClearHook = null; // set by registerIpc: drops the Stock page's inventory copy
// one door for every stock_log write: local db (insert-if-absent by gid),
// then the shared folder so the other desktops pick the rows up
// a channel link made or removed (owner 2026-10-23: "see when I unmapped
// certain things in the history"): a MAPPED / UNMAPPED line on the
// Linnworks SKU, delta 0 (never a stock move), the listing in data
// `ahead`: linked before Linnworks had downloaded the listing. The Mappings
// window shows such a listing from this line until Linnworks' own list has
// it (mapahead.js), on every computer
function recordMappingRow(kind, { sku, channelSku, source, subSource, ahead }) {
  if (!sku) return;
  const cfg = config.load();
  try {
    recordStockRows([{
      sku, locationId: (cfg.linnworks && cfg.linnworks.locationId) || '', delta: 0, levelAfter: null,
      reason: kind, changeSource: 'Capture Station mapping', ref: '', note: '',
      computer: stockLogComputer(), by: '',
      data: { channelSku: String(channelSku || ''), source: String(source || ''), subSource: String(subSource || ''), ...(ahead ? { ahead: true } : {}) },
    }]);
  } catch { /* the link itself stands; the history line is best effort */ }
}
function recordStockRows(rows, { share = true } = {}) {
  if (typeof invCacheClearHook === 'function') invCacheClearHook(); // the Stock page's minute-old copy is stale now
  const inserted = db.logStockChanges(rows);
  if (share) for (const r of inserted) retsync.appendAux('stocklog', r);
  return inserted;
}
// the shared-folder station form (IMRAN-MACBOOK-PRO), whatever the setting's
// spelling - the raw "Imran MacBook Pro" split one computer into two names
// in the history's Everyone filter (owner 2026-09-24)
function stockLogComputer() {
  const cfg = config.load();
  const raw = retsync.stationName() || String((cfg.returnsSync || {}).station || '').trim() || os.hostname();
  return String(raw).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
}
function installStockLog() {
  setStockLogHook((ev) => {
    const meta = ev.meta || {};
    if (meta.skipLog) return; // the caller logs this change itself (bulk import, hand edits, reverts, fixes)
    const computer = stockLogComputer();
    const reason = stockLogReason(ev.changeSource, meta);
    recordStockRows(ev.entries.map(e => ({
      sku: e.sku, locationId: ev.locationId,
      delta: ev.kind === 'set' ? null : e.delta,
      levelAfter: e.after,
      reason, changeSource: ev.changeSource,
      ref: meta.ref || '', note: ev.kind === 'set' ? `set to ${e.set}${meta.note ? ` · ${meta.note}` : ''}` : (meta.note || ''),
      computer, by: meta.by || '',
    })));
  });
}
// Merge the two other places stock changes live into the log — safe to run
// any number of times, since every row's gid makes the insert a no-op the
// second time: (1) the bulk-import history (this desktop's file + every
// station's shared file), (2) the other desktops' shared stock_log files.
// Then seed this desktop's own shared file once, so its pre-sync rows
// reach the others.
let stockLogSyncBusy = false;
let stockLogSyncedOnce = false;
function syncStockLog() {
  if (stockLogSyncBusy) return { imported: 0 };
  stockLogSyncBusy = true;
  let imported = 0;
  try {
    // only what the other stations appended since the last pass is parsed
    // and inserted (the whole shared log used to be re-read and re-offered
    // to SQLite on every history open — seconds over a network folder,
    // owner 2026-10-08); the local bulk-history file is small
    const seen = new Set();
    const bulk = [];
    const localBulk = stockLogSyncedOnce ? [] : loadBulkHistFile();
    for (const e of [...retsync.readAuxNew('stockimports', auxState('stockimports')), ...localBulk]) {
      if (!e || !e.id || seen.has(e.id)) continue;
      seen.add(e.id);
      bulk.push(...db.stockRowsFromBulkEntry(e));
    }
    if (bulk.length) imported += recordStockRows(bulk, { share: false }).length;
    const remote = retsync.readAuxNew('stocklog', auxState('stocklog')).filter(r => r && r.gid && r.sku);
    if (remote.length) {
      imported += recordStockRows(remote, { share: false }).length;
      // rows an older version dated by when this computer first read them
      // take the time the folder holds; the first pass after a start reads
      // every file whole, so one start puts the whole log right
      try { db.stockLogFixTimes(remote); } catch { /* the next start tries again */ }
    }
    if (retsync.enabled()) {
      retsync.auxBackfill('stocklog', () => db.stockLogOwnRows([retsync.stationName(), os.hostname(), stockLogComputer()]));
    }
    stockLogSyncedOnce = true;
  } catch { /* the folder was unreachable: the local log stands alone until the next pass */ }
  stockLogSyncBusy = false;
  return { imported };
}

function loadBulkHistFile() {
  try { const j = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'stock-imports.json'), 'utf8')); return Array.isArray(j) ? j : []; }
  catch { return []; }
}

function checkDbHealth() {
  const health = db.quickCheck();
  if (health.ok) return;
  const dir = path.join(app.getPath('userData'), 'backups');
  let good = null;
  try {
    const candidates = fs.readdirSync(dir)
      .filter(f => /^capture-station-\d{4}-\d{2}-\d{2}\.db$/.test(f))
      .sort()
      .reverse();
    for (const f of candidates) {
      if (db.checkFile(path.join(dir, f)).ok) { good = path.join(dir, f); break; }
    }
  } catch { /* no backups folder yet */ }
  const detail = String(health.detail || '').slice(0, 300);
  const choice = dialog.showMessageBoxSync({
    type: 'warning',
    title: 'DWS Stock',
    message: 'The local database failed its health check.',
    detail: good
      ? `Problem found: ${detail}\n\nRestore the most recent healthy backup?\n${path.basename(good)}\n\nThe damaged file is kept next to the database either way.`
      : `Problem found: ${detail}\n\nNo healthy backup was found. The app will continue, but some pages may fail until the database is repaired.`,
    buttons: good ? ['Restore backup', 'Continue anyway'] : ['Continue anyway'],
    defaultId: 0,
    cancelId: good ? 1 : 0,
  });
  if (good && choice === 0) {
    try {
      db.restoreFrom(good);
    } catch (e) {
      dialog.showErrorBox('Restore failed',
        `${e.message}\n\nUsually this means another DWS Stock window is open and holding the database. Close every DWS Stock window, then reopen the app and try again. Nothing was changed.`);
    }
  }
}

app.whenReady().then(async () => {
  if (SECOND_INSTANCE) return; // exit(0) already fired; never open the db
  if (IS_TEST_RUN) {
    // isolated throwaway data dir for automated tests
    app.setPath('userData', path.join(app.getPath('temp'), `capture-station-e2e-${Date.now()}`));
    config.save({ csvFolder: path.join(app.getPath('userData'), 'csv') });
  }
  // the logo and its animation first: everything below can take a while
  await openSplash();
  config.save({}); // re-persist so plaintext credentials migrate to encrypted storage
  checkDbHealth(); // corrupt db -> offer the newest healthy backup BEFORE anything reads it
  db.open();
  installStockLog(); // every level write from here on lands in stock_log
  // one-time sweep: duplicate order rows minted while the db was damaged
  try {
    const dd = db.dedupeOrderRows();
    if (dd.removed || dd.conflicts) {
      pendingNotice = `Removed ${dd.removed} duplicate order row${dd.removed === 1 ? '' : 's'} left over from the database repair`
        + (dd.conflicts ? ` · ${dd.conflicts} kept for review (different tracking)` : '');
    }
  } catch { /* never block startup on housekeeping */ }
  writeDailyCsv();
  registerIpc();
  registerRecoveryIpc();
  buildMenu();
  createWindow();
  startWeb();
  // this computer's own server first, so signing in to "this computer" works at boot
  startOfficeServer().then(() => serverlink.start({
    config: { get: () => config.load().serverLink || {}, set: (patch) => { config.save({ serverLink: patch }); } },
    station: () => stockLogComputer(),
    changed: (st) => { if (win && !win.isDestroyed()) win.webContents.send('link:changed', st); },
  }));
  startRetSync();
  startRecovery();
  syncStockLog(); // fold the bulk-import history + the other desktops' rows into the log
  startClipboardWatcher();
  startStockRouter();
  startOrderImporter();
  startLowStockWatcher();
  startWmMissed();
  startClaims();
  // a page that never draws still gets its window (counted from here, once start-up has let go)
  setTimeout(revealWindow, 8000);

  if (process.env.CAPTURE_SMOKE === '1') {
    setTimeout(() => {
      console.log('SMOKE_OK');
      app.quit();
    }, 4000);
  }

  if (process.env.CAPTURE_E2E === '1') {
    // the suite gets a wrapped clipboard: every write is allowlisted for the
    // watcher, so the user's live copying during a run can't seed phantom rows
    const testClipboard = {
      writeText: (t) => { testClipboardAllow = String(t); clipboard.writeText(t); },
      // restoring the user's own clipboard must NOT count as test input —
      // their clipboard may hold a real PO# (it did, 2026-08-05)
      restoreText: (t) => { clipboard.writeText(t); },
      readText: () => clipboard.readText(),
    };
    require('./e2e-test')({ app, win, db, clipboard: testClipboard });
  }
});

/* ---------- Recovery: Walmart payment periods vs the Returns log ---------- */
// docs/recovery/SPEC.md. The engine lives in ./recovery; this is the Electron
// skin: dialogs, the archive folder under Documents, the shared folder, and
// the capture-only gate (the page never exists on a capture-only station).
// the original CSV of every period: in the shared folder (Google Drive /
// OneDrive) when sync is on, so every desktop and the owner's Drive have
// it (owner 2026-10-12: "the files I upload are being put in the google
// drive right?"); else under Documents on this computer
function recoveryArchiveDir() {
  const st = retsync.status();
  if (st.enabled && st.folderOk && st.folder) return path.join(st.folder, 'Walmart Reports');
  return path.join(app.getPath('documents'), 'Capture Station', 'Walmart Reports');
}
// every station's WFS shipments, newest first: this station's from SQLite,
// the others' from the shared folder (wfs:list shows the latest 200;
// Recovery's WFS Inventory reads them all to count what was sent)
function wfsShipmentsAll(ownLimit = 100000, limit = Infinity) {
  const st = retsync.stationName() || '';
  const mine = db.listWfsShipments(ownLimit).map(s => ({ ...s, key: `${st}:${s.id}`, station: st, mine: true }));
  if (!retsync.enabled()) return mine;
  retsync.auxBackfill('wfs', () => db.listWfsShipments(1000).slice().reverse()
    .map(s => ({ id: s.id, ts: s.created_at, note: s.note, items: s.items })));
  const foreign = retsync.readAux('wfs')
    .filter(e => e.station !== st)
    .map(e => ({ id: `${e.station}:${e.id}`, key: `${e.station}:${e.id}`, created_at: String(e.ts || ''), received_at: '', note: e.note || '', items: Array.isArray(e.items) ? e.items : [], station: e.station, mine: false }));
  // received marks ride the shared folder (wfsrecv): the newest mark on a
  // shipment wins on every desktop, and one on this station's own shipment
  // is written back to SQLite so the local record agrees
  wfsrecv.applyMarks(mine.concat(foreign), wfsrecv.latestMarks(retsync.readAux('wfsrecv')), (id, at) => db.setWfsReceivedAt(id, at));
  // corrections (wfsedit aux): the newest rewrite/delete on a key wins on
  // every desktop, and one on this station's own shipment lands in SQLite
  return wfsrecv.applyEdits(mine.concat(foreign), wfsrecv.latestMarks(retsync.readAux('wfsedit')),
    (id, edit) => edit ? db.updateWfsShipment(id, edit) : db.deleteWfsShipment(id))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, limit);
}
function startRecovery() {
  recovery.configure({
    wfsShipments: () => wfsShipmentsAll(),
    // Profit groups a SKU's conditions; a listing graded by hand on Returns counts
    conditionMap: () => db.getConditionMap(),
    retsync,
    listReturns: (n) => db.listReturns(n),
    config,
    archiveDir: recoveryArchiveDir, // a function: the folder follows the sync setting
    // every folder a statement may have been archived in, for periods
    // imported before the folder moved (owner 2026-10-12: a period with no
    // goods price although its file was uploaded)
    archiveDirs: () => {
      const st = retsync.status();
      return [path.join(app.getPath('documents'), 'Capture Station', 'Walmart Reports'), st.folder ? path.join(st.folder, 'Walmart Reports') : ''];
    },
    station: () => stockLogComputer(),
    stationAliases: () => [os.hostname()],
    by: () => '',
    // Profit: costs by inventory SKU, and the Walmart SKU -> inventory SKU
    // map (the channel map below)
    costs: () => { syncCosts(); return db.costsAll(); },
    channelMap: recoveryChannelMap,
  });
  // the dispute digest also goes out at launch (spec §9.1) — quietly, and
  // only where the page is on; the 20-hour dedupe keeps it from nagging
  setTimeout(() => {
    try {
      const cfg = config.load();
      if (!cfg.captureOnly && cfg.pages && cfg.pages.recovery && cfg.pages.returns) recovery.sendDigest().catch(() => {});
    } catch { /* best effort */ }
  }, 20000);
}
/* ---- the channel map: every marketplace listing's SKU (upper-cased) and the
   Linnworks SKU it is linked to (src/main/channelmap.js). Recovery's Profit
   screen and the Walmart tab's break-even find a listing's cost through it.
   Kept in channel-map.json, so it is there at the next start. Rebuilt after
   every link scan, shortly after a listing is linked or unlinked, and when a
   read finds it over an hour old. */
const channelMapPath = () => path.join(app.getPath('userData'), 'channel-map.json');
async function buildChannelMap() {
  const cfg = config.load();
  if (cfg.captureOnly || !cfg.linnworks.applicationId) return false;
  const client = new LinnworksClient(cfg.linnworks);
  const inventory = await client.listInventory();
  const catalogs = [];
  const seen = new Set(); // one catalog per marketplace: its first channel carries it
  for (const ch of await client.getMappingChannels()) {
    const src = String(ch.source).toUpperCase();
    if (seen.has(src)) continue;
    seen.add(src);
    const key = `${ch.id}|${ch.source}|${ch.subSource}`;
    const hit = mappingCache.get(key); // the cache the Mappings dialog fills
    let rows = hit && Date.now() - hit.at < 10 * 60 * 1000 ? hit.items : null;
    if (!rows) { rows = await client.getChannelItems(ch.id, ch.source, ch.subSource); mappingCache.set(key, { at: Date.now(), items: rows }); }
    catalogs.push({ source: ch.source, rows });
  }
  const map = channelmap.build(inventory, catalogs, (unlistedCache && unlistedCache.chrecs) || {});
  fs.writeFileSync(channelMapPath(), JSON.stringify({ at: new Date().toISOString(), map }));
  return true;
}
let channelMapBuilding = false;
let channelMapTimer = null;
let channelMapTried = 0;
function kickChannelMapRebuild(delayMs = 0) {
  clearTimeout(channelMapTimer);
  channelMapTimer = setTimeout(() => {
    if (channelMapBuilding) return;
    channelMapBuilding = true;
    channelMapTried = Date.now();
    buildChannelMap().catch(() => { /* the last map stands; the next kick tries again */ }).finally(() => { channelMapBuilding = false; });
  }, delayMs);
}
function recoveryChannelMap() {
  const { map, at } = channelmap.read(channelMapPath(), path.join(app.getPath('userData'), 'pricing-cache.json'));
  // over an hour old (or never built): this read stands, a fresh one is made behind it
  if (Date.now() - at > 60 * 60 * 1000 && Date.now() - channelMapTried > 5 * 60 * 1000) kickChannelMapRebuild();
  return map;
}
const recoveryGate = () => (config.load().captureOnly ? { ok: false, error: 'Capture-only mode.' } : null);
// Profit has its own tick (owner 2026-12-04): unticked, this computer is not
// handed the profit numbers, the statement or the workbook at all
const profitGate = () => {
  const cfg = config.load();
  return recoveryGate() || (cfg.pages && cfg.pages.profit === false ? { ok: false, error: 'Profit is off on this station (Settings › General).' } : null);
};
const recoveryTry = (fn) => { try { return fn(); } catch (e) { return { ok: false, error: e.message }; } };
const recoveryFile = (label) => String(label || '').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '_');
async function recoverySaveBuffer(title, defaultName, filters, buffer) {
  const { canceled, filePath } = await dialog.showSaveDialog(win, { title, defaultPath: path.join(app.getPath('documents'), defaultName), filters });
  if (canceled || !filePath) return { ok: false, canceled: true };
  try { fs.writeFileSync(filePath, buffer); return { ok: true, path: filePath }; } catch (e) { return { ok: false, error: e.message }; }
}
const XLSX_FILTER = [{ name: 'Excel workbook', extensions: ['xlsx'] }];
function registerRecoveryIpc() {
  ipcMain.handle('recovery:state', () => recoveryGate() || recoveryTry(() => recovery.state()));
  ipcMain.handle('recovery:run', (_e, { id } = {}) => recoveryGate() || recoveryTry(() => recovery.runDetail(id)));
  ipcMain.handle('recovery:summary', (_e, { scope, key } = {}) => recoveryGate() || recoveryTry(() => recovery.summary(scope, key)));
  // Browse…: pick the report; the text comes back so the renderer runs the
  // same import call a dropped file does
  ipcMain.handle('recovery:importPick', async () => {
    if (recoveryGate()) return recoveryGate();
    // several at once (owner 2026-10-12: "bulk add payment reports")
    const pick = await dialog.showOpenDialog(win, {
      title: 'Import Walmart payment-period reports',
      filters: [{ name: 'Reconciliation report', extensions: ['csv'] }],
      properties: ['openFile', 'multiSelections'],
    });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    try {
      const files = pick.filePaths.map((f) => ({ name: path.basename(f), text: fs.readFileSync(f, 'utf8') }));
      return { ok: true, name: files[0].name, text: files[0].text, files };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('recovery:import', async (_e, { name, text, force } = {}) => {
    if (recoveryGate()) return recoveryGate();
    const progress = (t) => { if (win && !win.isDestroyed()) win.webContents.send('recovery:progress', { text: t }); };
    try {
      return await recovery.importReport({ name, text, force: !!force }, progress);
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('recovery:removeRun', (_e, { id } = {}) => recoveryGate() || recoveryTry(() => recovery.removeRun(id)));
  // WFS Inventory: Walmart's Inventory Reconciliation report, per SKU
  ipcMain.handle('recovery:wfsPick', async () => {
    if (recoveryGate()) return recoveryGate();
    const pick = await dialog.showOpenDialog(win, {
      title: 'Import WFS Inventory Reconciliation reports',
      filters: [{ name: 'Inventory Reconciliation report', extensions: ['csv'] }],
      properties: ['openFile', 'multiSelections'],
    });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    try { return { ok: true, files: pick.filePaths.map((f) => ({ name: path.basename(f), text: fs.readFileSync(f, 'utf8') })) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('recovery:wfsImport', (_e, { name, text, force } = {}) => recoveryGate() || recoveryTry(() => recovery.importWfsReport({ name, text, force: !!force })));
  ipcMain.handle('recovery:wfsRemove', (_e, { id } = {}) => recoveryGate() || recoveryTry(() => recovery.removeWfsReport(id)));
  ipcMain.handle('recovery:wfsInventory', (_e, { id } = {}) => recoveryGate() || recoveryTry(() => recovery.wfsInventory(id)));
  // every station's WFS shipments with their received marks, for the
  // Not received list on WFS Inventory
  ipcMain.handle('recovery:wfsShipments', () => recoveryGate() || recoveryTry(() => ({ ok: true, shipments: wfsShipmentsAll() })));
  ipcMain.handle('recovery:mark', (_e, { po, action, payload } = {}) => recoveryGate() || recoveryTry(() => recovery.mark(po, action, payload || {})));
  ipcMain.handle('recovery:exportRun', async (_e, { id } = {}) => {
    if (recoveryGate()) return recoveryGate();
    const wb = recoveryTry(() => recovery.runWorkbook(id));
    if (!wb || wb.ok === false) return wb || { ok: false, error: 'Period not found.' };
    return recoverySaveBuffer('Save the period workbook', `Reconciliation_${recoveryFile(wb.label)}.xlsx`, XLSX_FILTER, wb.buffer);
  });
  ipcMain.handle('recovery:exportAudit', async () => {
    if (recoveryGate()) return recoveryGate();
    const buf = recoveryTry(() => recovery.auditWorkbook());
    if (!Buffer.isBuffer(buf)) return buf;
    return recoverySaveBuffer('Save the audit workbook', 'Returns_Not_Received_Audit.xlsx', XLSX_FILTER, buf);
  });
  ipcMain.handle('recovery:exportSummary', async (_e, { scope, key } = {}) => {
    if (recoveryGate()) return recoveryGate();
    const wb = recoveryTry(() => recovery.summaryWorkbook(scope, key));
    if (!wb || wb.ok === false) return wb;
    return recoverySaveBuffer('Save the refund summary', `Returns_Summary_${recoveryFile(wb.label)}.xlsx`, XLSX_FILTER, wb.buffer);
  });
  ipcMain.handle('recovery:exportCsv', async (_e, { pos, label } = {}) => {
    if (recoveryGate()) return recoveryGate();
    const csv = recoveryTry(() => recovery.viewCsv(pos || []));
    if (typeof csv !== 'string') return csv;
    return recoverySaveBuffer('Save this list', `Returns_Not_Received_${recoveryFile(label || 'list')}.csv`, [{ name: 'CSV', extensions: ['csv'] }], Buffer.from(csv, 'utf8'));
  });
  ipcMain.handle('recovery:profit', (_e, { scope, key } = {}) => profitGate() || recoveryTry(() => recovery.profit(scope, key)));
  ipcMain.handle('recovery:statement', (_e, { scope, key } = {}) => profitGate() || recoveryTry(() => recovery.statement(scope, key)));
  ipcMain.handle('recovery:statements', () => profitGate() || recoveryTry(() => recovery.statements()));
  ipcMain.handle('recovery:exportProfit', async (_e, { scope, key } = {}) => {
    if (profitGate()) return profitGate();
    const wb = recoveryTry(() => recovery.profitWorkbook(scope, key));
    if (!wb || wb.ok === false) return wb;
    return recoverySaveBuffer('Save the profit workbook', `Profit_${recoveryFile(wb.label)}.xlsx`, XLSX_FILTER, wb.buffer);
  });
  ipcMain.handle('recovery:digestSend', async () => {
    if (recoveryGate()) return recoveryGate();
    try { return { ok: true, ...(await recovery.sendDigest({ force: true })) }; } catch (e) { return { ok: false, error: e.message }; }
  });
  // "Email me this list": the mailto opens here — app:openExternal only
  // takes https links, and this one is built from our own rows
  ipcMain.handle('recovery:mailto', () => {
    if (recoveryGate()) return recoveryGate();
    const m = recoveryTry(() => recovery.mailto());
    if (m && m.ok) shell.openExternal(m.mailto);
    return m;
  });
  // Returns page (owner 2026-10-12: "an option next to Users to download all
  // the returns"): the whole log as one Excel sheet, one line per item. Not
  // Recovery-gated — the log exists on every station.
  // the Buy now list as a workbook: the purchase list to send off
  // What to buy as Excel: the tab's three tables in one sheet, ranked
  ipcMain.handle('overview:exportBuy', async (_e, { rows, title } = {}) => {
    try {
      const { buildWorkbookSheets } = require('./xlsxwrite');
      const buf = buildWorkbookSheets([{ name: 'What to buy', columns: [
        { header: '#', width: 5, kind: 'int' }, { header: 'Section', width: 10, kind: 'text' },
        { header: 'SKU', width: 30, kind: 'text' }, { header: 'Product', width: 40, kind: 'text' }, { header: 'Dropship', width: 9, kind: 'text' },
        { header: 'Sold / week', width: 11, kind: 'text' }, { header: 'Left', width: 8, kind: 'int' }, { header: 'Due in', width: 8, kind: 'int' },
        { header: 'Buy', width: 8, kind: 'int' },
      ], rows: (rows || []).map((r) => [Number(r.rank) || 0, r.section || '', r.sku, r.title || '', r.dropship ? 'Yes' : '', String(Number(r.week) || 0), Number(r.left) || 0, Number(r.due) || 0, Number(r.buy) || 0]) }]);
      const stamp = new Date().toISOString().slice(0, 10);
      return await recoverySaveBuffer(title || 'What to buy', `What_to_buy_${stamp}.xlsx`, XLSX_FILTER, buf);
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('overview:exportWas', async (_e, { rows, min, mode, months } = {}) => {
    try {
      const { buildWorkbookSheets } = require('./xlsxwrite');
      const ms = Array.isArray(months) ? months : [];
      const buf = buildWorkbookSheets([{ name: 'Was selling', columns: [
        { header: 'SKU', width: 30, kind: 'text' }, { header: 'Product', width: 44, kind: 'text' }, { header: 'Units a month (best 3 of 6)', width: 14, kind: 'int' },
        { header: 'Last sale', width: 12, kind: 'text' }, { header: 'Days since', width: 10, kind: 'int' }, { header: 'On hand', width: 9, kind: 'int' }, { header: 'At WFS', width: 8, kind: 'int' },
        ...ms.map((ym) => ({ header: ym, width: 9, kind: 'int' })),
      ], rows: (rows || []).map((r) => [r.sku, r.title || '', Number(r.pace) || 0, r.last || '', Number(r.daysSince) || 0, Number(r.avail) || 0, Number(r.atWfs) || 0, ...ms.map((_, i) => Number((r.units || [])[i]) || 0)]) }]);
      const stamp = new Date().toISOString().slice(0, 10);
      return await recoverySaveBuffer(`Was selling — at least ${min || ''} a month, now ${mode === 'idle' ? 'not selling' : 'out of stock'}`, `Was_selling_${stamp}.xlsx`, XLSX_FILTER, buf);
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('returns:export', async () => {
    try {
      const rows = retsync.enabled() ? retsync.list() : db.listReturns(1e9);
      const day = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? String(iso || '').slice(0, 10) : `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`; };
      const label = (c) => ({ new: 'New', open: 'Open box', used: 'Used', scrap: 'Scrap', damaged: 'Damaged' })[String(c || '').toLowerCase()] || String(c || '');
      const lines = [];
      for (const r of rows.slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))) {
        const items = Array.isArray(r.items) && r.items.length ? r.items : [{}];
        for (const it of items) {
          lines.push([day(r.created_at), r.order_number || '', r.customer || '', r.tracking || '', it.sku || '', label(it.condition), it.targetSku || '',
            Number(it.qty) || (it.sku ? 1 : 0), it.price === '' || it.price == null ? '' : Number(String(it.price).replace(/[$,\s]/g, '')) || 0,
            r.received_by || '', r.station || '', r.source || '', [r.note, it.note].filter(Boolean).join(' · '), r.unmatched ? 'yes' : '']);
        }
      }
      const { buildWorkbookSheets } = require('./xlsxwrite');
      const buf = buildWorkbookSheets([{ name: 'Returns log', columns: [
        { header: 'Date received', width: 13, kind: 'text' }, { header: 'PO #', width: 20, kind: 'text' }, { header: 'Customer', width: 24, kind: 'text' },
        { header: 'Tracking #', width: 22, kind: 'text' }, { header: 'Returned SKU', width: 26, kind: 'text' }, { header: 'Condition', width: 11, kind: 'text' },
        { header: 'Logged as', width: 30, kind: 'text' }, { header: 'Units', width: 7, kind: 'int' }, { header: 'Price', width: 10, kind: 'money' },
        { header: 'Received by', width: 12, kind: 'text' }, { header: 'Station', width: 18, kind: 'text' }, { header: 'Source', width: 10, kind: 'text' },
        { header: 'Note', width: 36, kind: 'text' }, { header: 'Unmatched', width: 10, kind: 'text' },
      ], rows: lines }]);
      const stamp = new Date().toISOString().slice(0, 10);
      return await recoverySaveBuffer('Download the returns log', `Returns_log_${stamp}.xlsx`, XLSX_FILTER, buf);
    } catch (e) { return { ok: false, error: e.message }; }
  });
  // findNext is Electron's "begin a new session" flag: true for a new text,
  // false to step through the matches of the current one
  ipcMain.handle('recovery:markMany', (_e, { list, action, payload } = {}) => recoveryGate() || recoveryTry(() => recovery.markMany(list, action, payload || {})));
  // a cost typed on the Profit table (owner 2026-10-12: listings whose
  // Linnworks mapping was removed when they shut down still need a cost).
  // It is saved under the SKU shown — a Walmart listing or a Linnworks SKU —
  // in the same cost store the Stock page's Cost column writes, and rides
  // the shared folder like any other cost; same station gate as that column.
  ipcMain.handle('recovery:expenseAdd', (_e, rec = {}) => recoveryGate() || recoveryTry(() => recovery.addExpense(rec || {})));
  ipcMain.handle('recovery:expenseRemove', (_e, { id } = {}) => recoveryGate() || recoveryTry(() => recovery.removeExpense(id)));
  // A cost already set can be changed the same way (owner 2026-12-12: "I am
  // able to insert a cost, but not change it"). Profit reads a listing's own
  // cost before its Linnworks SKU's, so changing a Linnworks SKU's cost also
  // moves any listing under it that carries a cost of its own; otherwise the
  // old figure would keep winning.
  ipcMain.handle('recovery:setCost', (_e, { sku, cost, listings } = {}) => {
    if (recoveryGate()) return recoveryGate();
    const cfg = config.load();
    if (!(cfg.pages && cfg.pages.cost)) return { ok: false, error: 'Cost is off on this station (Settings › General).' };
    const k = String(sku || '').trim();
    const n = Math.round((Number(cost) || 0) * 100) / 100;
    if (!k) return { ok: false, error: 'Missing SKU.' };
    if (!Number.isFinite(n) || n < 0) return { ok: false, error: 'Enter a cost of 0 or more.' };
    try {
      const have = db.costsAll();
      const was = (s) => { const c = have[String(s).toUpperCase()]; return c ? Math.round((Number(c.cost) || 0) * 100) / 100 : 0; };
      // a COST line in the SKU's history, like the Stock page's Cost column
      // writes (owner 2026-12-12: "the change will also reflect on the SKUs
      // history right?")
      const logged = [];
      const put = (s) => { const from = was(s); costPut(s, n); if (from !== n) logged.push({ sku: s, from }); };
      put(k);
      const also = [];
      for (const l of Array.isArray(listings) ? listings : []) {
        const lk = String(l || '').trim();
        if (!lk || lk.toUpperCase() === k.toUpperCase()) continue;
        const c = have[lk.toUpperCase()];
        if (c && Number(c.cost) > 0 && Number(c.cost) !== n) { put(lk); also.push(lk); }
      }
      if (logged.length) {
        recordStockRows(logged.map((x) => ({
          sku: x.sku, locationId: (cfg.linnworks && cfg.linnworks.locationId) || '', delta: 0, levelAfter: null,
          reason: 'cost', changeSource: 'Capture Station cost', ref: '', note: 'Recovery › Profit',
          computer: stockLogComputer(), by: '', data: { from: x.from, to: n },
        })));
      }
      return { ok: true, cost: n, also };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('recovery:markFile', (_e, { text } = {}) => recoveryGate() || recoveryTry(() => recovery.markFile(text)));
  ipcMain.handle('recovery:syncStatus', () => recoveryGate() || recoveryTry(() => recovery.syncStatus()));
  ipcMain.handle('recovery:resync', () => recoveryGate() || recoveryTry(() => recovery.resync()));
  ipcMain.handle('recovery:markPick', async () => {
    if (recoveryGate()) return recoveryGate();
    const pick = await dialog.showOpenDialog(win, { title: 'A file of PO numbers that came back before the Returns log', filters: [{ name: 'CSV or text', extensions: ['csv', 'txt'] }], properties: ['openFile'] });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    try { return { ok: true, name: path.basename(pick.filePaths[0]), text: fs.readFileSync(pick.filePaths[0], 'utf8') }; } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('find:start', (_e, { text, forward, fresh }) => {
    if (!win || !String(text || '')) return { ok: false };
    win.webContents.findInPage(String(text), { forward: forward !== false, findNext: !!fresh, matchCase: false });
    return { ok: true };
  });
  ipcMain.handle('find:stop', () => { if (win) win.webContents.stopFindInPage('clearSelection'); return { ok: true }; });
  ipcMain.handle('recovery:openArchive', async () => {
    if (recoveryGate()) return recoveryGate();
    try { fs.mkdirSync(recoveryArchiveDir(), { recursive: true }); await shell.openPath(recoveryArchiveDir()); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; }
  });
}

app.on('window-all-closed', () => app.quit());
// Quit from the menu, an update installing, the system shutting down: the
// server window's "keep running?" question is only for the X button
let quitting = false;
app.on('before-quit', () => { quitting = true; });

app.on('will-quit', () => {
  if (clipboardTimer) clearInterval(clipboardTimer);
  // marketplace logins: force the cookie store to disk before exit
  if (paneView) session.fromPartition(PANE_PARTITION).cookies.flushStore().catch(() => { /* best effort */ });
  try { db.backup(); } catch { /* best effort on exit */ }
  serverlink.stop();
  officeserver.stop();
});
