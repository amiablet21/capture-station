'use strict';
/* global api */

if (!window.api) {
  // Browser preview without Electron: static demo data, all actions inert.
  const now = Date.now();
  const at = (minAgo) => new Date(now - minAgo * 60000).toISOString();
  const demo = {
    rows: [
      { id: 4, created_at: at(2), channel: 'ebay', order_number: '02-13457-88190', tracking: '', carrier: '', serials: [], notes: '', status: 'pending', fail_reason: '', synced_at: '' },
      { id: 3, created_at: at(9), channel: 'temu', order_number: 'PO-211-19077242886152', tracking: '', carrier: '', serials: [], notes: 'customer wants blue case', status: 'pending', fail_reason: '', synced_at: '' },
      { id: 2, created_at: at(21), channel: 'walmart', order_number: '119121297240391', tracking: '9234890188836109551834', carrier: 'USPS', serials: [], notes: '', status: 'captured', fail_reason: '', synced_at: '' },
      { id: 1, created_at: at(34), channel: 'walmart', order_number: '119121297218456', tracking: '1Z59E67A031142877', carrier: 'UPS', serials: [], notes: 'IMEI 351007743310296', status: 'captured', fail_reason: '', synced_at: '' },
    ],
    currentRowId: 4,
    todayCount: 4,
    expecting: 'tracking',
    canUndo: true,
    lastSync: { at: at(5), synced: 12, failed: 1, total: 13, dryRun: true, error: null },
    dryRun: true,
    syncRunning: false,
    captureOnly: true,
    pages: { stock: true, history: true, receiving: false },
    csv: { path: 'C:\\Users\\packer\\Documents\\Capture Station\\capture-2026-07-30.csv', at: at(0), error: null },
    orderMeta: {},
    shipCutoff: '16:00',
    orderUrlTemplates: {},
  };
  window.api = {
    getState: async () => demo,
    submitScan: async () => ({ ok: false, error: 'Preview mode, scanning is inert.' }),
    nextOrder: async () => ({ ok: true }),
    addOrderAnyway: async () => ({ ok: true }),
    openOrderPage: async () => ({ ok: false }),
    browserLayout: async () => ({ ok: true, visible: false }),
    wmsiteLayout: async () => ({ ok: true, visible: false }),
    browserOpen: async () => ({ ok: false, error: 'Preview mode' }),
    browserOpenUrl: async () => ({ ok: false, error: 'Preview mode' }),
    browserNav: async () => ({ ok: false }),
    browserPrint: async () => ({ ok: true }),
    refreshOrders: async () => ({ ok: true }),
    moveOrder: async () => ({ ok: false, error: 'Preview mode' }),
    substituteRow: async () => ({ ok: false, error: 'Preview mode' }),
    clearFailedRows: async () => ({ ok: false }),
    returnsEditUnit: async () => ({ ok: false, error: 'Preview mode' }),
    returnsDeleteUnit: async () => ({ ok: false, error: 'Preview mode' }),
    stockUnlisted: async () => ({ ok: false, error: 'Preview mode' }),
    channelSkip: async () => ({ ok: false, error: 'Preview mode' }),
    shelfGet: async () => ({ ok: false, error: 'Preview mode' }),
    dropshipSetPad: async () => ({ ok: false, error: 'Preview mode' }),
    dropshipRemove: async () => ({ ok: false, error: 'Preview mode' }),
    dropshipStats: async () => ({ ok: false, error: 'Preview mode' }),
    reorderApply: async () => ({ ok: false, error: 'Preview mode' }),
    reopenRow: async () => ({ ok: true }),
    undo: async () => ({ ok: true, message: 'Preview mode' }),
    updateRow: async () => ({ ok: true }),
    deleteRowCheck: async () => ({ ok: true, mode: 'line', why: 'captureOnly' }),
    deleteRow: async () => ({ ok: true }),
    runSync: async () => ({}),
    getConfig: async () => ({ linnworks: { applicationId: '', applicationSecret: '', token: '', locationId: '', locationName: '' }, dryRun: true, stockRouting: { enabled: false, fallbackLocationId: '', fallbackLocationName: '' }, settingsPinHash: '', pages: { stock: true, history: true, receiving: false, wholesale: false, cost: false }, receiving: { folder: '', webhookUrl: '' }, stockViews: [{ label: 'Open Box', pattern: 'OPEN[\\s-]?BOX', tint: 'blue' }, { label: 'Used', pattern: '(^|[^A-Za-z])USED($|[^A-Za-z])', tint: 'yellow' }, { label: 'Scrap', pattern: '(^|[^A-Za-z])SCRAP($|[^A-Za-z])', tint: 'red' }], orderPatterns: [], trackingPatterns: [], serialPatterns: [] }),
    setConfig: async () => ({}),
    exportCsv: async () => ({ ok: false }),
    exportChannelSkus: async () => ({ ok: false, error: 'Preview mode' }),
    exportLinnworksSkus: async () => ({ ok: false, error: 'Preview mode' }),
    exportSalesStock: async () => ({ ok: false, error: 'Preview mode' }),
    updateDownload: async () => ({ ok: false, error: 'Preview mode' }),
    openCsvFolder: async () => ({ ok: true }),
    chooseCsvFolder: async () => ({ ok: false, folder: '' }),
    testLinnworks: async () => ({ ok: false, error: 'Preview mode' }),
    getDebugLog: async () => [],
    getHistory: async () => demo.rows,
    getStock: async () => ({ ok: false, error: 'Preview mode' }),
    getStockOpenOrders: async () => ({ ok: false, error: 'Preview mode' }),
    setStockLevel: async () => ({ ok: false, error: 'Preview mode' }),
    setStockMin: async () => ({ ok: false, error: 'Preview mode' }),
    salesQuery: async () => ({ ok: false, error: 'Preview mode' }),
    salesCached: async () => ({ ok: false }),
    salesForItem: async () => ({ ok: false, error: 'Preview mode' }),
    stockHistory: async () => ({ ok: false, error: 'Preview mode' }),
    stockHistoryToday: async () => ({ ok: false, error: 'Preview mode' }),
    stockHistoryRange: async () => ({ ok: false, error: 'Preview mode' }),
    stockHistoryPlan: async () => ({ ok: false, error: 'Preview mode' }),
    stockHistoryApply: async () => ({ ok: false, error: 'Preview mode' }),
    getHistoryRange: async () => [],
    getChannelSkus: async () => ({ ok: false, error: 'Preview mode' }),
    createSku: async () => ({ ok: false, error: 'Preview mode' }),
    addStockImage: async () => ({ ok: false, error: 'Preview mode' }),
    addStockImageUrl: async () => ({ ok: false, error: 'Preview mode' }),
    cancelStockImage: async () => ({ ok: true }),
    saveStockImage: async () => ({ ok: false, error: 'Preview mode' }),
    returnsLookup: async () => ({ ok: false, error: 'Preview mode' }),
    returnsCreate: async () => ({ ok: false, error: 'Preview mode' }),
    returnsList: async () => [],
    returnsTargets: async () => ({ ok: false, error: 'Preview mode' }),
    returnsMappings: async () => ({ ok: false, error: 'Preview mode' }),
    returnsMapSet: async () => ({ ok: false, error: 'Preview mode' }),
    returnsMapDelete: async () => ({ ok: false, error: 'Preview mode' }),
    wfsList: async () => [],
    wfsCreate: async () => ({ ok: false, error: 'Preview mode' }),
    wfsReceived: async () => ({ ok: false, error: 'Preview mode' }),
    wfsUpdate: async () => ({ ok: false, error: 'Preview mode' }),
    wfsDelete: async () => ({ ok: false, error: 'Preview mode' }),
    wfsIgnore: async () => ({ ok: false, error: 'Preview mode' }),
    wfsUnignore: async () => ({ ok: false, error: 'Preview mode' }),
    setStockCost: async () => ({ ok: false, error: 'Preview mode' }),
    wholesaleCustomers: async () => ({ ok: true, customers: [] }),
    wholesaleCustomerSave: async (rec) => ({ ok: true, customer: { gid: `PREVIEW:${Math.random()}`, name: rec.name, contact: rec.contact || '', email: rec.email || '', phone: rec.phone || '', address: rec.address || '' } }),
    wholesaleCustomerDelete: async () => ({ ok: true }),
    wholesaleList: async () => ({ ok: true, invoices: [], serialCounts: {}, nextNumber: '1001', station: 'PREVIEW' }),
    wholesaleGet: async () => ({ ok: false, error: 'Preview mode' }),
    wholesaleSave: async () => ({ ok: false, error: 'Preview mode' }),
    wholesaleVoid: async () => ({ ok: false, error: 'Preview mode' }),
    wholesaleSerials: async () => ({ ok: true, serials: [] }),
    wholesaleSerialAdd: async () => ({ ok: false, error: 'Preview mode' }),
    wholesaleSerialDelete: async () => ({ ok: true, serials: [] }),
    wholesaleSerialsCsv: async () => ({ ok: false, error: 'Preview mode' }),
    wholesaleDiscardDraft: async () => ({ ok: true }),
    wholesalePrint: async () => ({ ok: false, error: 'Preview mode' }),
    shipInfo: async () => ({ ok: true, test: true, printer: '', boxes: [{ name: 'Phone box', length: 8, width: 6, height: 4 }], shipFrom: {}, returnTo: {}, shipFromProblem: 'Name is missing', returnToProblem: 'Name is missing', accounts: [] }),
    shipBoxSave: async () => ({ ok: false, error: 'Preview mode' }),
    shipBoxDelete: async () => ({ ok: false, error: 'Preview mode' }),
    shipLookup: async () => ({ ok: false, error: 'Preview mode' }),
    shipRates: async () => ({ ok: false, error: 'Preview mode' }),
    shipCreate: async () => ({ ok: false, error: 'Preview mode' }),
    shipList: async () => ({ ok: true, labels: [] }),
    shipLabel: async () => ({ ok: false, error: 'Preview mode' }),
    shipPrint: async () => ({ ok: false, error: 'Preview mode' }),
    shipPrintMany: async () => ({ ok: false, error: 'Preview mode' }),
    shipPdf: async () => ({ ok: false, error: 'Preview mode' }),
    shipVoid: async () => ({ ok: false, error: 'Preview mode' }),
    shipAddresses: async () => ({ ok: true, addresses: [] }),
    shipAddressDelete: async () => ({ ok: true }),
    shipTest: async () => ({ ok: false, error: 'Preview mode' }),
    shipPrinters: async () => ({ ok: true, printers: [] }),
    walmartTest: async () => ({ ok: false, error: 'Preview mode' }),
    webInfo: async () => ({ ok: true, enabled: false, running: false, error: '', url: '' }),
    webNewKey: async () => ({ ok: false, error: 'Preview mode' }),
    webOpen: async () => ({ ok: false, error: 'Preview mode' }),
    serverInfo: async () => ({ ok: true, enabled: false, running: false, error: '', port: 8790, local: '', addresses: [], records: 0, logins: 0, lastBackup: '' }),
    serverCheck: async () => ({ ok: false, error: 'Preview mode' }),
    serverImport: async () => ({ ok: false, error: 'Preview mode' }),
    serverOpen: async () => ({ ok: false, error: 'Preview mode' }),
    linkStatus: async () => ({ ok: true, url: '', username: '', signedIn: false, online: false, error: '', name: '', role: '', perms: [] }),
    linkSignIn: async () => ({ ok: false, error: 'Preview mode' }),
    linkSignOut: async () => ({ ok: false, error: 'Preview mode' }),
    serverChooseBackup: async () => ({ ok: false, error: 'Preview mode' }),
    serverClearBackup: async () => ({ ok: false, error: 'Preview mode' }),
    serverBackupNow: async () => ({ ok: false, error: 'Preview mode' }),
    serverLogins: async () => ({ ok: true, logins: [] }),
    serverResetPassword: async () => ({ ok: false, error: 'Preview mode' }),
    orderShipPrep: async () => ({ ok: false, error: 'Preview mode' }),
    orderShipSavePkg: async () => ({ ok: false, error: 'Preview mode' }),
    orderShipRates: async () => ({ ok: false, error: 'Preview mode' }),
    orderShipCreate: async () => ({ ok: false, error: 'Preview mode' }),
    orderShipUseLabel: async () => ({ ok: false, error: 'Preview mode' }),
    orderShipUseShared: async () => ({ ok: false, error: 'Preview mode' }),
    lowIgnore: async () => ({ ok: false, error: 'Preview mode' }),
    lowUnignore: async () => ({ ok: false, error: 'Preview mode' }),
    overviewData: async () => ({ ok: false, error: 'Preview mode' }),
    receivingFinish: async () => ({ ok: false, error: 'Preview mode' }),
    receivingList: async () => ({ ok: true, folder: '', sessions: [] }),
    chooseReceivingFolder: async () => ({ ok: false, folder: '' }),
    returnsSyncChooseFolder: async () => ({ ok: false, folder: '' }),
    copyText: async () => ({ ok: true }),
    on: (ch, fn) => { const h = (window.__apiHandlers = window.__apiHandlers || {}); (h[ch] = h[ch] || []).push(fn); }, // preview: handlers kept so a test can fire events
  };
}

let state = null;
let updCurrent = ''; // this station's version (footer chip, update panel)
let updVersion = ''; // newest version on record ('' = none newer)
let updWanted = false; // Update now was clicked: restart as soon as the build is on disk
let updAuto = false; // in-place path (downloads itself) vs installer download
let updPct = -1; // last download percentage seen
let updDownloading = false; // a download is running (started by Update now)
let updChecking = false;
let updWhy = ''; // why the installer route is standing in (Mac), shown in the menu
let updateReadyVersion = ''; // version downloaded and waiting for a restart
let channelFilter = 'all'; // marketplace chip on the capture list
let orderSort = 'new'; // capture list Order # header: 'new' | 'old' first
let trackSort = 'none'; // Tracking header: 'none' | 'untracked' | 'tracked'
let pendingConfirm = null; // { value, reason, duplicate }
let editingRowId = null;
let toastTimer = null;
const knownRowIds = new Set();
let firstRender = true;

const $ = (id) => document.getElementById(id);
// tracking is scanned/typed straight into the active row's inline input
function activeScanInput() {
  return document.getElementById('rowScanInput');
}

/* ---------- helpers ---------- */

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// separator-blind search: "s24 fe" finds S24-FE-128GB-… (owner 2026-09-16,
// "search without needing to add the dash") — the query splits on spaces
// and dashes and every piece must appear somewhere in the target, so dashed
// queries keep working exactly as before
function skuMatch(hay, q) {
  if (!q) return true;
  const h = String(hay || '').toLowerCase();
  return String(q).toLowerCase().split(/[\s-]+/).every(t => !t || h.includes(t));
}

function shorten(s, n = 12) {
  s = String(s ?? '');
  return s.length > n ? s.slice(0, n) + '…' : s;
}

function fmtTime(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function channelLabel(c) {
  return { walmart: 'Walmart', ebay: 'eBay', temu: 'Temu' }[c] || c;
}

// No channel badge on order rows: the PO# format already tells the channel
// apart (owner request 2026-08-05). Filter chips keep the channel names.

function toast(msg, ms = 2200) {
  const el = $('toast');
  // the browser pane is a native layer that covers everything, toasts
  // included: center the toast over the sheet side instead, never under it
  const dock = $('bDock');
  el.style.left = dock && !dock.hidden
    ? `${dock.offsetWidth + (window.innerWidth - dock.offsetWidth) / 2}px`
    : '';
  el.textContent = msg;
  el.hidden = false;
  el.classList.remove('is-out');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('is-out');
    toastTimer = setTimeout(() => { el.hidden = true; el.classList.remove('is-out'); }, 200);
  }, ms);
}

// Phosphor bold icons (MIT), 256 viewBox
const ICONS = {
  camera: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208,56H180.28L166.65,35.56A8,8,0,0,0,160,32H96a8,8,0,0,0-6.65,3.56L75.71,56H48A24,24,0,0,0,24,80V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V80A24,24,0,0,0,208,56Zm8,136a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8H80a8,8,0,0,0,6.66-3.56L100.28,48h55.43l13.63,20.44A8,8,0,0,0,176,72h32a8,8,0,0,1,8,8ZM128,88a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,88Zm0,72a28,28,0,1,1,28-28A28,28,0,0,1,128,160Z"/></svg>',
  barcode: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232,52V92a12,12,0,0,1-24,0V64H180a12,12,0,0,1,0-24h40A12,12,0,0,1,232,52ZM76,192H48V164a12,12,0,0,0-24,0v40a12,12,0,0,0,12,12H76a12,12,0,0,0,0-24Zm144-40a12,12,0,0,0-12,12v28H180a12,12,0,0,0,0,24h40a12,12,0,0,0,12-12V164A12,12,0,0,0,220,152ZM36,104A12,12,0,0,0,48,92V64H76a12,12,0,0,0,0-24H36A12,12,0,0,0,24,52V92A12,12,0,0,0,36,104ZM88,80A12,12,0,0,0,76,92v72a12,12,0,0,0,24,0V92A12,12,0,0,0,88,80Zm92,84V92a12,12,0,0,0-24,0v72a12,12,0,0,0,24,0ZM128,80a12,12,0,0,0-12,12v72a12,12,0,0,0,24,0V92A12,12,0,0,0,128,80Z"/></svg>',
  pencil: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M230.14,70.54,185.46,25.85a20,20,0,0,0-28.29,0L33.86,149.17A19.85,19.85,0,0,0,28,163.31V208a20,20,0,0,0,20,20H92.69a19.86,19.86,0,0,0,14.14-5.86L230.14,98.82a20,20,0,0,0,0-28.28ZM91,204H52V165l84-84,39,39ZM192,103,153,64l18.34-18.34,39,39Z"/></svg>',
  trash: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,48H180V36A28,28,0,0,0,152,8H104A28,28,0,0,0,76,36V48H40a12,12,0,0,0,0,24h4V208a20,20,0,0,0,20,20H192a20,20,0,0,0,20-20V72h4a12,12,0,0,0,0-24ZM100,36a4,4,0,0,1,4-4h48a4,4,0,0,1,4,4V48H100Zm88,168H68V72H188ZM116,104v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm48,0v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Z"/></svg>',
  swap: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M217,163.51a12,12,0,0,1,0,17l-32,32a12,12,0,0,1-17-17L179.51,184H48a12,12,0,0,1,0-24H179.51L168,148.49a12,12,0,0,1,17-17ZM71,124.49a12,12,0,0,0,17-17L76.49,96H208a12,12,0,0,0,0-24H76.49L88,60.49a12,12,0,1,0-17-17l-32,32a12,12,0,0,0,0,17Z"/></svg>',
  box: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z"/></svg>',
  arrowOut: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M228,104a12,12,0,0,1-24,0V69l-59.51,59.52a12,12,0,0,1-17-17L187,52H152a12,12,0,0,1,0-24h64a12,12,0,0,1,12,12Zm-44,24a12,12,0,0,0-12,12v64H52V84h64a12,12,0,0,0,0-24H48A20,20,0,0,0,28,80V208a20,20,0,0,0,20,20H176a20,20,0,0,0,20-20V140A12,12,0,0,0,184,128Z"/></svg>',
  chartBar: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M228,200h-4V40a12,12,0,0,0-12-12H160a12,12,0,0,0-12,12V76H100A12,12,0,0,0,88,88v36H48a12,12,0,0,0-12,12v64H28a12,12,0,0,0,0,24H228a12,12,0,0,0,0-24ZM172,52h28V200H172ZM112,100h36V200H112ZM60,148H88v52H60Z"/></svg>',
  // Walmart's spark (Send to WFS in a Stock row's tray, owner 2026-11-07)
  spark: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.2 9.4 L10.35 3.3 A1.65 1.65 0 0 1 13.65 3.3 L12.8 9.4 A0.8 0.8 0 0 1 11.2 9.4 Z"/><path transform="rotate(60 12 12)" d="M11.2 9.4 L10.35 3.3 A1.65 1.65 0 0 1 13.65 3.3 L12.8 9.4 A0.8 0.8 0 0 1 11.2 9.4 Z"/><path transform="rotate(120 12 12)" d="M11.2 9.4 L10.35 3.3 A1.65 1.65 0 0 1 13.65 3.3 L12.8 9.4 A0.8 0.8 0 0 1 11.2 9.4 Z"/><path transform="rotate(180 12 12)" d="M11.2 9.4 L10.35 3.3 A1.65 1.65 0 0 1 13.65 3.3 L12.8 9.4 A0.8 0.8 0 0 1 11.2 9.4 Z"/><path transform="rotate(240 12 12)" d="M11.2 9.4 L10.35 3.3 A1.65 1.65 0 0 1 13.65 3.3 L12.8 9.4 A0.8 0.8 0 0 1 11.2 9.4 Z"/><path transform="rotate(300 12 12)" d="M11.2 9.4 L10.35 3.3 A1.65 1.65 0 0 1 13.65 3.3 L12.8 9.4 A0.8 0.8 0 0 1 11.2 9.4 Z"/></svg>',
  checkSmall: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/></svg>',
  histThin: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 7v5l3 2"/></svg>',
  clock: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M136,80v43.47l36.12,21.67a12,12,0,0,1-12.24,20.64l-42-25.2A12,12,0,0,1,112,130V80a12,12,0,0,1,24,0Zm-8-52A100,100,0,0,0,43.4,74.3l-.08-.07L28,58.31V40a12,12,0,0,0-24,0V88a12,12,0,0,0,12,12H64a12,12,0,0,0,0-24H41.83L60.24,56.2A76,76,0,1,1,52,128a12,12,0,0,0-24,0A100,100,0,1,0,128,28Z"/></svg>',
  monitor: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208,36H48A28,28,0,0,0,20,64V168a28,28,0,0,0,28,28h68v20H88a12,12,0,0,0,0,24h80a12,12,0,0,0,0-24H140V196h68a28,28,0,0,0,28-28V64A28,28,0,0,0,208,36Zm4,132a4,4,0,0,1-4,4H48a4,4,0,0,1-4-4V64a4,4,0,0,1,4-4H208a4,4,0,0,1,4,4Z"/></svg>',
  copy: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,28H88A12,12,0,0,0,76,40V76H40A12,12,0,0,0,28,88V216a12,12,0,0,0,12,12H168a12,12,0,0,0,12-12V180h36a12,12,0,0,0,12-12V40A12,12,0,0,0,216,28ZM156,204H52V100H156Zm48-48H180V88a12,12,0,0,0-12-12H100V52H204Z"/></svg>',
};

/* ---------- rendering ---------- */

function statusTitle(row) {
  const map = {
    pending: 'Waiting for scans',
    captured: 'Ready',
    synced: 'Synced to Linnworks',
    failed: row.fail_reason || 'Failed',
  };
  return map[row.status] || row.status;
}

function trackingCell(row) {
  if (!row.tracking) {
    if (state && row.id === state.currentRowId) {
      return '<input id="rowScanInput" class="row-scan-input mono" type="text" placeholder="Scan tracking…" autocomplete="off" spellcheck="false" />'
        + '<button class="tracking-cancel" data-act="cancelwait" title="Stop waiting for this order\'s tracking (Esc)">✕</button>';
    }
    const ship = osCanShip(row) ? `<button class="os-btn${os && os.rowId === row.id ? ' is-on' : ''}" data-act="ship" title="Make the label here">${os && os.rowId === row.id ? 'Close' : 'Ship'}</button>` : '';
    // a live label already made for this PO# — in the Ship tab, or on
    // another computer (owner 2026-11-14): offer its tracking in place of
    // buying a second one (owner 2026-11-12)
    const have = ship ? osTabLabel(row) : null;
    if (have) {
      // one flex row exactly as wide as the cell: the column's width is
      // fixed and clips, so the chip's text shortens rather than the whole
      // chip dropping out of sight
      return `<span class="os-made-row">${ship}<span class="os-made${have.station ? ' is-far' : ''}" title="${esc(osHaveLine(have))}"><span class="t">${esc(osHaveChip(have))}</span>`
        + `<button type="button" data-act="uselabel" data-label="${esc(String(have.id))}" data-station="${esc(have.station || '')}" data-trk="${esc(have.tracking)}" title="Put ${esc(have.tracking)} on this order. Nothing is bought.">Use</button></span></span>`;
    }
    return ship + '<button class="tracking-add" data-act="open" title="Click, then scan or copy this order\'s tracking">+ Add tracking</button>';
  }
  const label = row.carrier ? `${esc(row.carrier)} ${esc(row.tracking)}` : esc(row.tracking);
  // a label made here for this line: Reprint, and Void until it is processed
  const made = state && state.rowLabels && state.rowLabels[row.id];
  const acts = made && made.tracking === row.tracking
    ? `<span class="tracking-acts"><button class="sp-link" data-act="lreprint" data-label="${made.id}" type="button">Reprint</button>${row.status === 'synced' ? '' : `<button class="sp-link v" data-act="lvoid" data-label="${made.id}" type="button">Void</button>`}</span>`
    : '';
  return `<span class="copyable" data-copy="${esc(row.tracking)}" title="Click to copy ${esc(row.tracking)}">${label}</span>${acts}`;
}

function notesCell(row) {
  if (!row.notes) return '<button class="note-add" data-act="note" title="Add a note (serial number, condition, anything)">+ Note</button>';
  return `<button class="note-text note-btn" data-act="note" title="${esc(row.notes)}&#10;Click to edit">${esc(row.notes)}</button>`;
}

/* ---------- ship-by / due chips ---------- */

function parseCutoffMin(cutoff) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(cutoff || '').trim());
  if (!m) return 16 * 60; // fall back to the 16:00 default
  return Math.min(23, Number(m[1])) * 60 + Math.min(59, Number(m[2]));
}

// '16:00' -> '4:00 PM' for the header line
function fmtCutoff(cutoff) {
  const min = parseCutoffMin(cutoff);
  const h = Math.floor(min / 60);
  const mm = String(min % 60).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}

// Pure so the e2e can pin `now`: null = no chip (no date / future date),
// otherwise { overdue, urgent, label }. urgent = within an hour of the
// cutoff or past it - the chip turns red before the carrier leaves.
function dueInfo(despatchBy, cutoff, now = new Date()) {
  if (!despatchBy) return null;
  const d = new Date(despatchBy);
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2010) return null; // epoch placeholder = unset
  const key = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const dayKey = key(d);
  const nowKey = key(now);
  if (dayKey < nowKey) return { overdue: true, urgent: true, label: 'Overdue' };
  if (dayKey > nowKey) return null; // future days stay clean
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return { overdue: false, urgent: nowMin >= parseCutoffMin(cutoff) - 60, label: 'Due today' };
}

// Focus rescue for text inputs: with the native marketplace pane around,
// the OS-level keyboard can strand on it — the window looks active, a click
// lands on an input, but keystrokes vanish. Any pointerdown on an editable
// field pulls the keyboard back to the app first; the click then focuses
// the field normally.
document.addEventListener('pointerdown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
    api.appFocus();
  }
}, true);

// meta lookup: split parts key as "ref#lwOrderId", whole orders as the ref
function metaFor(row) {
  const m = (state && state.orderMeta) || {};
  return (row.lw_order_id && m[`${row.order_number}#${row.lw_order_id}`]) || m[row.order_number];
}

function rowDue(row) {
  const meta = metaFor(row);
  return meta ? dueInfo(meta.despatchBy, state.shipCutoff) : null;
}

function render() {
  // the footer's version chip: "v1.31.8" — pressing it checks for updates
  // (owner 2026-10-09: "a button that says the recent update instead")
  if (state && state.version && updCurrent !== state.version) { updCurrent = state.version; updChip(); }
  if (!state) return;

  // per-install page flags (capture is always on); capture-only wins over all
  const pages = state.pages || { stock: true, history: true, returns: false };
  // Overview has its OWN flag (owner 2026-08-25: employees must not see the
  // money dashboard) — it still needs stock access to have data to show.
  // Recovery rides the Returns flag too (it reads the Returns log) and is opt-in
  const pageEnabled = { overview: !!pages.stock && pages.overview !== false, capture: true, stock: !!pages.stock, shelf: !!pages.stock, returns: !!pages.returns, recovery: !!pages.returns && !!pages.recovery, ship: !!pages.ship, walmart: !!pages.stock && pages.walmart !== false };
  if (activePage !== 'capture' && (state.captureOnly || !pageEnabled[activePage])) {
    showPage('capture'); // showPage re-renders
    return;
  }
  // the app opens on Overview (owner request 2026-08-17) wherever it exists
  if (!bootPageDone) {
    bootPageDone = true;
    if (!state.captureOnly && pageEnabled.overview && activePage === 'capture') {
      showPage('overview');
      return;
    }
  }
  wmMissedButton();
  $('tabOverview').hidden = !pages.stock || pages.overview === false;
  $('tabStock').hidden = !pages.stock;
  $('tabReturns').hidden = !pages.returns;
  $('tabRecovery').hidden = !pages.returns || !pages.recovery; // opt-in (owner 2026-10-11), needs Returns
  rcProfitGate(); // Recovery's Profit screen has its own tick (owner 2026-12-04)
  $('tabShip').hidden = !pages.ship; // UPS labels, per-station opt-in (owner 2026-10-19)
  // List on Walmart: its own tick, on by default wherever Stock is (it reads the Linnworks inventory)
  $('tabWalmart').hidden = !pages.stock || pages.walmart === false;
  $('pageTabs').hidden = state.captureOnly || !(pages.stock || pages.returns || pages.ship);
  $('historyBtn').hidden = !pages.history;
  $('stockActWholesale').hidden = !(pages.stock && pages.wholesale); // Actions menu item, per-station opt-in (owner 2026-09-30)

  $('orderCount').textContent = state.todayCount ?? state.rows.length;
  const openToday = (state.todayCount || 0) - (state.todayProcessed || 0);
  $('dayCountBox').title = `${state.todayProcessed || 0} processed · ${openToday} still open`;
  // capture stat, not a stock stat — but keep its SPACE so the header never
  // changes height/width when switching pages
  $('dayCountBox').classList.toggle('invisible', activePage !== 'capture');
  $('nextOrderBtn').disabled = !state.currentRowId;
  $('undoBtn').disabled = !state.canUndo;
  $('undoFooterBtn').hidden = state.captureOnly || activePage !== 'capture';
  $('undoFooterBtn').disabled = !state.canUndo;
  updateScanPanel();
  $('dryRunChip').hidden = !state.dryRun;

  // expected-input line
  const current = state.rows.find(r => r.id === state.currentRowId);
  const expectEl = $('expectLine');
  if (!current || state.expecting !== 'tracking') {
    expectEl.innerHTML = state.captureOnly
      ? 'Copy an order number, then scan its label'
      : 'Click a PO# below, then scan or copy its tracking';
  } else {
    expectEl.innerHTML = `Waiting for: <strong>TRACKING</strong> &middot; <span class="mono">${esc(shorten(current.order_number, 18))}</span> ${esc(channelLabel(current.channel))}`;
  }

  // footer: capture-only shows the CSV mirror, otherwise the sync controls
  const syncEl = $('syncStatus');
  $('syncBtn').hidden = state.captureOnly;
  // off-page: invisible but still occupying space, so the footer never jumps
  $('syncBtn').classList.toggle('invisible', activePage !== 'capture');
  $('openCsvBtn').hidden = !state.captureOnly;
  if (activePage !== 'capture') $('dryRunChip').hidden = true;
  if (state.captureOnly) {
    $('dryRunChip').hidden = true;
    if (state.csv && state.csv.error) {
      syncEl.textContent = state.csv.error;
      syncEl.classList.add('is-fail');
    } else if (state.csv) {
      const name = state.csv.path.split(/[\\/]/).pop();
      syncEl.textContent = `Saving to ${name}`;
      syncEl.classList.remove('is-fail');
    } else {
      syncEl.textContent = '';
    }
  } else if (state.syncRunning) {
    syncEl.textContent = 'Syncing…';
    syncEl.classList.remove('is-fail');
  } else if (state.lastSync) {
    const t = fmtTime(state.lastSync.at);
    if (state.lastSync.error) {
      syncEl.textContent = `Last sync ${t}: ${state.lastSync.error}`;
      syncEl.classList.add('is-fail');
    } else {
      const dry = state.lastSync.dryRun ? ' (dry run)' : '';
      syncEl.textContent = `Last sync ${t}: ${state.lastSync.synced} synced, ${state.lastSync.failed} failed${dry}`;
      syncEl.classList.toggle('is-fail', state.lastSync.failed > 0);
    }
  } else {
    syncEl.textContent = 'Never synced';
    syncEl.classList.remove('is-fail');
  }
  $('syncBtn').disabled = !!state.syncRunning;

  // the marketplace chips live in capHead, which only a page switch used to
  // show: a station without Overview opened on Orders with no filters at all
  $('capHead').hidden = activePage !== 'capture';
  // History draws its own rows and chips. It must branch off BEFORE the live
  // chips below, which reset any chip today's queue doesn't carry to All, so
  // History's chips did nothing (owner 2026-10-29: "the filters are stuck")
  if (capHist.on && activePage === 'capture') { blRowsDrawn(null); renderCapHist(); return; }

  // rows table, optionally narrowed by the Ctrl+F finder. Gutter numbers are
  // assigned AFTER sorting/filtering, by display position: top row carries
  // the highest number, bottom row is 1, always contiguous.
  const total = state.rows.length;
  let visible = state.rows.map((row) => ({ row }));

  // the queue keeps pure capture order (newest first) — due-date urgency
  // shows through the chips, the Due-today filter and the header counter,
  // never by re-sorting the rows
  const dueRank = ({ row }) => {
    const due = rowDue(row);
    return due ? (due.overdue ? 0 : 1) : 2;
  };
  const dueRows = visible.filter(v => dueRank(v) < 2);

  // header: how many must go out before today's carrier cutoff
  const dueOpen = dueRows.filter(({ row }) => row.status !== 'synced').length;
  $('dueHeader').hidden = true; // the headline left at the owner's request (2026-10-14); the row chips carry it
  $('dueHeader').textContent = '';
  $('capBandTitle').textContent = 'Captured today';
  $('capBandCount').textContent = String(state.todayCount ?? state.rows.length);

  // marketplace filter chips, shown once there is more than one channel
  // (the "Due today" chip left at the owner's request 2026-08-06 — the
  // header count and per-row due chips still carry the urgency)
  const channels = [...new Set(state.rows.map(r => r.channel))];
  const chipBar = $('channelChips');
  if (activePage === 'capture' && state.rows.length && channels.length > 1) {
    if (channelFilter !== 'all' && !channels.includes(channelFilter)) channelFilter = 'all';
    const counts = {};
    for (const r of state.rows) counts[r.channel] = (counts[r.channel] || 0) + 1;
    chipBar.hidden = false;
    chipBar.innerHTML = [
      `<button type="button" class="chip-filter ${channelFilter === 'all' ? 'is-on' : ''}" data-ch="all">All <span class="rc-tab-count">${state.rows.length}</span></button>`,
      ...channels.map(c =>
        `<button type="button" class="chip-filter ${channelFilter === c ? 'is-on' : ''}" data-ch="${esc(c)}">${esc(channelLabel(c))} <span class="rc-tab-count">${counts[c]}</span></button>`),
    ].join('');
  } else {
    chipBar.hidden = true;
    channelFilter = 'all';
  }
  // one-click cleanup for rows whose orders already left Linnworks' open book
  const failedGone = state.rows.filter(r =>
    r.status === 'failed' && String(r.fail_reason || '').startsWith('Not found in open orders')).length;
  $('clearFailedBtn').hidden = activePage !== 'capture' || failedGone === 0;
  $('clearFailedBtn').dataset.n = String(failedGone); // applyPageChrome reads it on a tab switch
  // the card head shows in History (the range) or when there is something to clear; otherwise the table starts the card
  $('findBar').hidden = activePage !== 'capture' || (!capHist.on && failedGone === 0);
  if (failedGone) $('clearFailedBtn').textContent = `Clear failed · ${failedGone}`;
  if (channelFilter !== 'all') visible = visible.filter(({ row }) => row.channel === channelFilter);

  // the search lives in the page head now (2026-10-14); the card head below
  // it shows only in History (the range) or when there are failed rows to clear
  if (findQuery) {
    const q = findQuery.toLowerCase();
    const itemMatch = (row) => {
      const m = metaFor(row);
      return !!(m && m.items && m.items.some(i =>
        (i.sku || '').toLowerCase().includes(q)
        || (i.channelSku || '').toLowerCase().includes(q)
        || (i.title || '').toLowerCase().includes(q)));
    };
    visible = visible.filter(({ row }) =>
      row.order_number.toLowerCase().includes(q)
      || (row.tracking || '').toLowerCase().includes(q)
      || (row.notes || '').toLowerCase().includes(q)
      || itemMatch(row));
    $('findCount').textContent = visible.length === 0 ? 'no matches' : `${visible.length} of ${total}`;
  } else {
    $('findCount').textContent = '';
  }
  // header sorts: Order # flips age, Tracking groups by has/hasn't (stable,
  // so the age order holds inside each group)
  if (orderSort === 'old') visible = visible.slice().reverse();
  if (trackSort !== 'none') {
    const has = ({ row }) => (String(row.tracking || '').trim() ? 1 : 0);
    visible = visible.slice().sort((a, b) =>
      trackSort === 'tracked' ? has(b) - has(a) : has(a) - has(b));
  }
  const empty = visible.length === 0;
  $('rowsTable').hidden = empty;
  $('rowsEmpty').hidden = !empty || !!findQuery; // finder shows "no matches" itself
  $('rowsEmpty').querySelector('.rows-empty-title').textContent = 'No captures yet today';
  $('rowsEmpty').querySelector('.rows-empty-hint').textContent = 'Highlight the order number on the marketplace page and press Ctrl+C. It appears here automatically.';
  // a half-typed scan must survive re-renders (state pushes rebuild the tbody)
  const prevInp = activeScanInput();
  const prevScan = prevInp ? { value: prevInp.value, focused: document.activeElement === prevInp } : null;
  // renumber by final display order: whatever sits on top gets the biggest
  // number (newest-first aesthetic), regardless of due sorting or filters
  visible = visible.map((v, i) => ({ ...v, num: visible.length - i }));
  closeCustCard(); // the tbody is rebuilt: a card would point at a dead button
  $('rowsBody').innerHTML = visible.map(({ row, num }) => {
    const meta = metaFor(row);
    const hasLink = !!((state.orderUrlTemplates || {})[row.channel] || '').trim();
    const allItems = (meta && meta.items) || [];
    // items stack vertically, one per line; beyond four, "+N more" carries
    // the full list on hover so big orders never silently truncate
    const metaItems = allItems.slice(0, 4);
    const moreItems = allItems.slice(4);
    const moreHtml = moreItems.length
      ? `<span class="item-more" data-tip="${esc(moreItems.map(i => `${i.sku || i.channelSku || i.title || '?'} ×${i.qty}`).join(', '))}">+${moreItems.length} more</span>`
      : '';
    // "shipped a different item" swap rides on EACH item line: the clicked
    // line's SKU travels as sub_for, so the process-time stock correction
    // reverses only that line on multi-line orders
    const canSub = !state.captureOnly && row.status !== 'synced';
    const lineSub = (i) => canSub
      ? `<button class="btn-icon item-sub-btn" data-act="substitute" data-subfor="${esc(i.sku || i.channelSku || '')}"
           title="Shipped a different item instead of ${esc(i.sku || i.channelSku || 'this line')} — pick the substitute">${ICONS.swap}</button>`
      : '';
    const itemsHtml = metaItems.map(i => {
      const linked = !i.unmapped && i.sku;
      const label = linked ? i.sku : (i.channelSku || i.title || 'unknown item');
      // multi-unit lines wear a loud chip: a missed second unit = a refund
      const qty = i.qty > 1 ? `<span class="qty-chip" title="${i.qty} units of this item on the order">×${i.qty}</span>` : '';
      const thumb = i.img ? `<img class="item-thumb" src="${esc(i.img)}" loading="lazy" alt="" />` : '';
      // the "i" tells the channel SKU and what the line sold for (owner
      // 2026-09-24: "include the price it sold for")
      // same click-to-open card as the PO#'s "i", with copy buttons for the
      // channel SKU and the sold price (owner 2026-10-01)
      const ch = i.channelSku && i.channelSku !== label ? i.channelSku : '';
      const info = ch || i.lineTotal > 0
        ? `<button type="button" class="item-info line-info" data-ch="${esc(ch)}" data-total="${i.lineTotal > 0 ? i.lineTotal : ''}" data-qty="${i.qty || 1}" data-cur="${esc(i.currency || 'USD')}" data-sku="${esc(label)}" title="Channel SKU and sold price — click to open">i</button>` : '';
      return linked
        ? `<span class="item-entry">${thumb}${esc(label)}${qty}${info}${lineSub(i)}</span>`
        : `<span class="item-entry item-unmapped" data-tip="Not mapped in Linnworks - stock will NOT deduct when processed">${thumb}⚠ ${esc(label)}${qty}${info}${lineSub(i)}</span>`;
    }).join('') + moreHtml;
    // no live order metadata (processed / left the open book): fall back to
    // the item snapshot taken while the order was open
    const snapHtml = !allItems.length && Array.isArray(row.items) && row.items.length
      ? row.items.map(s => `<span class="item-entry item-snap" title="From the order as captured">${esc(s.sku)}${s.qty > 1 ? `<span class="qty-chip">×${s.qty}</span>` : ''}</span>`).join('')
      : '';
    const itemsCellHtml = itemsHtml || snapHtml;
    return `
    <tr class="${row.id === state.currentRowId ? 'is-current' : ''} ${!firstRender && !knownRowIds.has(row.id) ? 'is-new' : ''}${blIsTicked(row) ? ' is-ticked' : ''}" data-id="${row.id}">
      <td class="cell-gutter st-${esc(row.status)}${blCanTick(row) ? ' can-tick' : ''}" title="${esc(statusTitle(row))} · ${fmtTime(row.created_at)}${blCanTick(row) ? ' · Click the number to tick this order and buy its label together with others' : ''}">${blNumCell(row, num)}</td>
      <td class="cell-order" title="Captured ${fmtTime(row.created_at)} · ${esc(channelLabel(row.channel))}">
        ${meta && meta.dropship ? '<span class="badge badge-dropship" title="Routed to the dropship location - the supplier ships this">DS</span>' : ''}
        ${meta && meta.parked ? `<button class="badge badge-parked badge-parked-btn" data-unpark="${esc(row.order_number)}" title="Parked or locked in Linnworks — the stock router cannot move it. Click to unpark.">PARKED ✕</button>` : ''}
        ${meta && meta.split ? `<span class="badge badge-split" title="Linnworks split this order across locations — this row is part ${meta.split.part} of ${meta.split.of} and ships separately (its own tracking, its own process)">${meta.split.part}/${meta.split.of}</span>` : ''}
        ${(() => { const due = rowDue(row); return due ? `<span class="due-chip ${due.urgent ? 'is-red' : 'is-amber'}" title="Despatch by ${esc(String((meta || {}).despatchBy).slice(0, 10))} · cutoff ${esc(fmtCutoff(state.shipCutoff))}">${due.label}</span>` : ''; })()}
        <span class="order-num ${hasLink ? 'order-link' : 'copyable" data-copy="' + esc(row.order_number)}" data-po="${esc(row.order_number)}" data-ch="${esc(row.channel)}" title="${hasLink ? 'Click: open on marketplace and select · Right-click: copy' : 'Click to copy'}">${esc(row.order_number)}</span>${
        meta && meta.customer ? `<button type="button" class="item-info cust-info" data-act="customer" title="Customer and ship-to address — click to open">i</button>` : ''}${
        row.status === 'failed' && row.fail_reason ? `<span class="fail-note" title="${esc(row.fail_reason)}">${esc(row.fail_reason)}</span>` : ''}${row.notes ? ` <button type="button" class="cap-note" data-act="note" title="${esc(row.notes)}&#10;Click to edit">${esc(row.notes)}</button>` : ''}${row.sub_sku
        ? ` <button type="button" class="sub-pill" data-act="substitute" title="${esc(row.sub_note || `Shipped ${row.sub_sku} instead of ${row.sub_for || 'the listed item'}`)}&#10;Click to edit or remove">SUB ${row.sub_for ? `${esc(row.sub_for)} ` : ''}→ ${esc(row.sub_sku)}${row.sub_qty > 1 ? ` ×${row.sub_qty}` : ''}</button>` : ''}</td>
      <td class="cell-items"><div class="items-stack">${itemsCellHtml}</div></td>
      <td class="cell-tracking">${trackingCell(row)}</td>
      <td class="cell-actions">
        <span class="row-actions">
          ${row.id !== state.currentRowId && !row.tracking ? `<button class="btn-icon" data-act="open" title="Scan tracking">${ICONS.barcode}</button>` : ''}
          <button class="btn-icon" data-act="edit" title="Edit / add notes">${ICONS.pencil}</button>
          <button class="btn-icon is-danger" data-act="del" title="Delete">${ICONS.trash}</button>
        </span>
      </td>
    </tr>`;
  }).join('');
  knownRowIds.clear();
  state.rows.forEach(r => knownRowIds.add(r.id));
  firstRender = false;
  osReattach(); // the open Ship panel survives the rebuild, inputs and all
  blRowsDrawn(visible.map(v => v.row)); // tick boxes for buying many labels at once
  const inp = activeScanInput();
  if (inp && prevScan) {
    inp.value = prevScan.value;
    if (prevScan.focused) inp.focus();
  } else if (inp && !anyDialogOpen() && activePage === 'capture') {
    inp.focus(); // a row just became active: ready for the scanner immediately
  }
}

async function refresh() {
  state = await api.getState();
  render();
  if (bReady) applyBrowserPane();
}

/* ---------- scan flow ---------- */

// Sync mode: the top panel exists only to carry warnings, so it stays
// collapsed until one appears. Capture-only keeps the full guidance panel.
function updateScanPanel() {
  const captureOnly = !!(state && state.captureOnly);
  const warnOpen = !$('warnBanner').hidden;
  $('expectLine').hidden = !captureOnly;
  $('scanActions').hidden = !captureOnly;
  $('scanPanel').hidden = activePage !== 'capture' || (!captureOnly && !warnOpen);
}

function showWarn({ reason, danger, confirmable = true }) {
  const b = $('warnBanner');
  $('warnText').textContent = reason;
  $('warnAccept').hidden = !confirmable;
  b.classList.toggle('is-danger', !!danger);
  b.hidden = false;
  updateScanPanel();
}

function clearWarn() {
  $('warnBanner').hidden = true;
  pendingConfirm = null;
  updateScanPanel();
}

async function submitScan(value, force) {
  const res = await api.submitScan(value, force);
  if (res.ok) {
    clearWarn();
    state = await api.getState();
    render();
    return;
  }
  if (res.needsConfirm) {
    pendingConfirm = { value: res.value };
    showWarn({ reason: res.reason, danger: !!res.duplicate });
    return;
  }
  showWarn({ reason: res.error || 'Scan rejected.', danger: !!res.clipped, confirmable: false });
}

// header sort toggles (owner request 2026-08-07): Order # flips the age
// order; Tracking cycles missing-first -> added-first -> off
function syncSortHeads() {
  $('thOrder').textContent = orderSort === 'old' ? 'Order # · oldest first' : 'Order #';
  $('thTracking').textContent = trackSort === 'none' ? 'Tracking'
    : trackSort === 'untracked' ? 'Tracking · missing first' : 'Tracking · added first';
}
$('thOrder').addEventListener('click', () => {
  orderSort = orderSort === 'new' ? 'old' : 'new';
  syncSortHeads();
  render();
});
$('thTracking').addEventListener('click', () => {
  trackSort = trackSort === 'none' ? 'untracked' : trackSort === 'untracked' ? 'tracked' : 'none';
  syncSortHeads();
  render();
});

$('rowsBody').addEventListener('keydown', (e) => {
  const inp = e.target.closest('.row-scan-input');
  if (!inp) return;
  if (e.key === 'Escape') { e.preventDefault(); $('nextOrderBtn').click(); return; }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const value = inp.value.trim();
  inp.value = '';
  if (!value) return;
  clearWarn();
  submitScan(value, false);
});

$('warnAccept').addEventListener('click', async () => {
  if (!pendingConfirm) return clearWarn();
  const pc = pendingConfirm;
  clearWarn();
  if (pc.kind === 'order') {
    await api.addOrderAnyway(pc.channel, pc.value);
    await refresh();
  } else {
    submitScan(pc.value, true);
  }
  focusScan();
});

$('warnDiscard').addEventListener('click', () => { clearWarn(); focusScan(); });

$('nextOrderBtn').addEventListener('click', async () => {
  clearWarn();
  await api.nextOrder();
  await refresh();
  focusScan();
});

$('undoFooterBtn').addEventListener('click', () => $('undoBtn').click());

$('undoBtn').addEventListener('click', async () => {
  const res = await api.undo();
  if (res.ok && res.message) toast(res.message);
  await refresh();
  focusScan();
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && (e.key === 'u' || e.key === 'U')) {
    e.preventDefault();
    $('undoBtn').click();
  }
  if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F') && activePage === 'capture') {
    e.preventDefault();
    openFind();
  }
});

/* ---------- Capture history mode (owner 2026-09-23) ----------
   the History icon flips the capture table to every processed order, in
   the same columns, grouped by day, newest first; the band keeps its
   search + channel chips and swaps its icons for a date range; the lit
   History icon toggles back to the live list */

const capHist = { on: false, rows: [], busy: false, seq: 0, range: { kind: '7', from: '', to: '' } };

async function loadCapHist() {
  const seq = ++capHist.seq;
  capHist.busy = true;
  render();
  const { from, to } = shRangeDays(capHist.range);
  const rows = await api.getHistoryRange(from, to).catch(() => []);
  if (seq !== capHist.seq) return;
  capHist.rows = Array.isArray(rows) ? rows : [];
  capHist.busy = false;
  render();
}

function setCapHist(on) {
  capHist.on = on;
  $('capHistBtn').classList.toggle('is-on', on);
  $('capHistRange').hidden = !on;
  $('shipImportBtn').hidden = on;
  $('ordersRefreshBtn').hidden = on;
  channelFilter = 'all';
  if (on) loadCapHist(); else render();
  if (!on) focusScan();
}

// processed rows in the capture table's row shape: green gutter, PO with
// its processed time, the item snapshot, tracking, notes — no actions
// where each parcel is (owner 2026-12-09, approved look 2 of
// variants/orders-history-tracking.html): a small bar and a word under the
// tracking number. Answers come from tracking:get / tracking:update
// (src/main/tracking.js); UPS only for now.
const trk = { map: {}, asked: new Map(), timer: 0 };
function trkDay(d) {
  if (!d) return '';
  const day = String(d).slice(0, 10);
  const today = salesDayKey(new Date().toISOString());
  if (day === today) return 'today';
  const tmr = salesDayKey(new Date(Date.now() + 86400000).toISOString());
  if (day === tmr) return 'tomorrow';
  const [y, m, dd] = day.split('-').map(Number);
  const dt = new Date(y, m - 1, dd);
  return Math.abs(dt - Date.now()) > 6 * 86400000 ? retDateUS(day) : dt.toLocaleDateString('en-US', { weekday: 'short' });
}
function trkLineHtml(tracking) {
  const c = trk.map[String(tracking || '').trim().toUpperCase()];
  if (!c || c.unsupported || c.error || !c.kind) {
    if (c && c.notFound) return `<div class="trk-line"><span class="trk-word k-label">Not scanned yet</span></div>`;
    return '';
  }
  const f = Math.min(5, (Number(c.stage) || 0) + 1);
  const bar = `<span class="trk-bar k-${esc(c.kind)}">${[0, 1, 2, 3, 4].map(i => `<s${i < f ? ' class="f"' : ''}></s>`).join('')}</span>`;
  const eta = trkDay(c.eta);
  const word = c.kind === 'done' ? `<span class="trk-tick">✓</span>Delivered ${esc(trkDay(c.deliveredAt))}`
    : c.kind === 'bad' ? esc(c.problem || 'Problem')
    : c.kind === 'late' ? `Late${eta ? ` · now ${esc(eta)}` : ''}`
    : c.stage === 3 ? 'Out for delivery'
    : c.stage === 0 ? 'Label made'
    : `${c.stage === 1 ? 'Picked up' : 'On the way'}${eta ? ` · ${esc(eta)}` : ''}`;
  const tip = [c.statusText, c.where, c.checkedAt ? `checked ${new Date(c.checkedAt).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ''].filter(Boolean).join(' · ');
  return `<div class="trk-line" title="${esc(tip)}">${bar}<span class="trk-word k-${esc(c.kind)}">${word}</span></div>`;
}
// ask once per render for the rows on screen; the main process queues the rest
function trkAsk(rows) {
  const list = [];
  for (const r of rows) {
    const t = String(r.tracking || '').trim().toUpperCase();
    // asked again after two hours, so the main process can refresh it
    if (!t || Date.now() - (trk.asked.get(t) || 0) < 2 * 3600 * 1000) continue;
    trk.asked.set(t, Date.now());
    list.push({ tracking: t, carrier: r.carrier || '' });
  }
  if (!list.length || !api.trackingGet) return;
  api.trackingGet(list).then(got => {
    if (got && Object.keys(got).length) { Object.assign(trk.map, got); trkRedraw(); }
  }).catch(() => { /* the line just stays off */ });
}
function trkRedraw() {
  clearTimeout(trk.timer);
  trk.timer = setTimeout(() => { if (capHist.on && activePage === 'capture') renderCapHist(); }, 300);
}
api.on('tracking:update', (u) => { Object.assign(trk.map, u || {}); trkRedraw(); });

// a History row looks like a row of the live list (owner 2026-12-09: "the
// same as the regular order page, nothing new"): one line, the gutter colour
// for processed or not, the note as a chip, the delivery line under tracking
function capHistRowHtml(row, num) {
  const items = (Array.isArray(row.items) ? row.items : []).slice(0, 4);
  const more = (Array.isArray(row.items) ? row.items : []).slice(4);
  const img = (sku) => {
    const it = stockCache && (stockCache.items || []).find(i => String(i.sku).toUpperCase() === String(sku).toUpperCase());
    return it && it.image ? `<img class="item-thumb" src="${esc(it.image)}" loading="lazy" alt="" />` : '';
  };
  const itemsHtml = items.map(i => `<span class="item-entry">${img(i.sku)}${esc(i.sku)}${i.qty > 1 ? `<span class="qty-chip" title="${i.qty} units of this item on the order">×${i.qty}</span>` : ''}</span>`).join('')
    + (more.length ? `<span class="item-more" data-tip="${esc(more.map(i => `${i.sku} ×${i.qty}`).join(', '))}">+${more.length} more</span>` : '');
  const when = row.synced_at ? fmtTime(row.synced_at) : '';
  const done = row.status === 'synced' || row.status === 'lw-processed';
  const st = done ? 'st-synced' : row.status === 'failed' ? 'st-failed' : row.status === 'open' ? 'st-pending' : 'st-captured';
  // what the old line under the order number said now rides on the gutter's tooltip
  const stWord = row.status === 'synced' ? `Processed ${when}`
    : row.status === 'lw-processed' ? `Processed in Linnworks ${when}`
    : row.status === 'open' ? 'Open · not captured'
    : row.status === 'failed' ? `Not processed · failed${row.fail_reason ? ` (${row.fail_reason})` : ''}`
    : 'Captured · not processed';
  const day = row.created_at ? retDateUS(salesDayKey(row.created_at)) : '';
  const gutTip = `${stWord} · ${channelLabel(row.channel)} · captured ${day} ${fmtTime(row.created_at)}${row.station ? ` on ${row.station}` : ''}`;
  const sub = row.sub_sku ? ` <span class="sub-pill" title="${esc(row.sub_note || `Shipped ${row.sub_sku} instead of ${row.sub_for || 'the listed item'}`)}">SUB ${row.sub_for ? `${esc(row.sub_for)} ` : ''}→ ${esc(row.sub_sku)}${row.sub_qty > 1 ? ` ×${row.sub_qty}` : ''}</span>` : '';
  const note = row.notes ? ` <button type="button" class="cap-note" data-act="note" title="${esc(row.notes)}&#10;Click to edit">${esc(row.notes)}</button>` : '';
  const trkHtml = row.tracking
    ? `<div class="trk-two"><span class="copyable" data-copy="${esc(row.tracking)}" title="Click to copy ${esc(row.tracking)}">${row.carrier ? `${esc(row.carrier)} ` : ''}${esc(row.tracking)}</span>${trkLineHtml(row.tracking)}</div>`
    : '';
  return `<tr data-id="${row.id}" class="is-hist${done ? '' : ' is-unproc'}">
      <td class="cell-gutter ${st}" title="${esc(gutTip)}"><span class="gn">${num}</span></td>
      <td class="cell-order" title="${esc(gutTip)}"><span class="order-num copyable" data-copy="${esc(row.order_number)}" title="Click to copy">${esc(row.order_number)}</span>${sub}${note}</td>
      <td class="cell-items"><div class="items-stack">${itemsHtml}</div></td>
      <td class="cell-tracking">${trkHtml}</td>
      <td class="cell-actions">${row.remote ? '' : `<span class="row-actions"><button class="btn-icon" data-act="note" title="${row.notes ? 'Edit the note' : 'Add a note'}">${ICONS.pencil}</button></span>`}</td>
    </tr>`;
}

function renderCapHist() {
  const all = capHist.rows;
  const channels = [...new Set(all.map(r => r.channel))];
  const chipBar = $('channelChips');
  if (all.length && channels.length > 1) {
    if (channelFilter !== 'all' && !channels.includes(channelFilter)) channelFilter = 'all';
    const counts = {};
    for (const r of all) counts[r.channel] = (counts[r.channel] || 0) + 1;
    chipBar.hidden = false;
    chipBar.innerHTML = [
      `<button type="button" class="chip-filter ${channelFilter === 'all' ? 'is-on' : ''}" data-ch="all">All <span class="rc-tab-count">${all.length}</span></button>`,
      ...channels.map(c => `<button type="button" class="chip-filter ${channelFilter === c ? 'is-on' : ''}" data-ch="${esc(c)}">${esc(channelLabel(c))} <span class="rc-tab-count">${counts[c]}</span></button>`),
    ].join('');
  } else {
    chipBar.hidden = true;
    channelFilter = 'all';
  }
  $('clearFailedBtn').hidden = true;
  $('findBar').hidden = false;
  $('capBandTitle').textContent = 'History';
  $('capBandCount').textContent = String(all.length);
  let rows = channelFilter === 'all' ? all : all.filter(r => r.channel === channelFilter);
  if (findQuery) {
    const q = findQuery.toLowerCase();
    rows = rows.filter(r => r.order_number.toLowerCase().includes(q)
      || (r.tracking || '').toLowerCase().includes(q)
      || (r.notes || '').toLowerCase().includes(q)
      || (Array.isArray(r.items) && r.items.some(i => String(i.sku || '').toLowerCase().includes(q))));
    $('findCount').textContent = rows.length === 0 ? 'no matches' : `${rows.length} of ${all.length}`;
  } else {
    $('findCount').textContent = '';
  }
  if (orderSort === 'old') rows = rows.slice().reverse();
  const empty = rows.length === 0;
  $('rowsTable').hidden = empty;
  $('rowsEmpty').hidden = !empty;
  $('rowsEmpty').querySelector('.rows-empty-title').textContent = capHist.busy ? 'Loading…' : (findQuery ? 'No matches' : 'No orders in this period');
  $('rowsEmpty').querySelector('.rows-empty-hint').textContent = capHist.busy ? '' : 'Pick a wider date range above, or press Back to today.';
  // one list for the whole range, no day breaks (owner 2026-12-09: "if we
  // say last 7 days, you don't have the break it down in terms of the day")
  let out = '', n = rows.length;
  for (const r of rows) out += capHistRowHtml(r, n--);
  $('rowsBody').innerHTML = out;
  trkAsk(rows);
}

$('capHistBtn').addEventListener('click', () => setCapHist(!capHist.on));
shRangeWire('capHistRange', capHist.range, loadCapHist);

/* ---------- Ctrl+F row finder ---------- */

let findQuery = '';

function openFind() {
  $('findInput').focus();
  $('findInput').select();
}

function closeFind() {
  findQuery = '';
  $('findInput').value = '';
  $('findClose').hidden = true;
  render();
  focusScan();
}

$('findInput').addEventListener('input', () => {
  findQuery = $('findInput').value.trim();
  $('findClose').hidden = !$('findInput').value;
  render();
});

$('findInput').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
});

$('findClose').addEventListener('click', closeFind);

// busy states are CLASSES, never textContent — these buttons are icons now,
// and a textContent swap would wipe the SVG and leave a word behind
// (owner 2026-09-16: "don't have the text. The refresh can spin around tho")
$('ordersRefreshBtn').addEventListener('click', async () => {
  const btn = $('ordersRefreshBtn');
  btn.disabled = true;
  btn.classList.add('is-spinning');
  await api.refreshOrders();
  await refresh();
  btn.disabled = false;
  btn.classList.remove('is-spinning');
  toast('Orders refreshed from Linnworks');
});

// Walmart shipped-orders upload: tracking fills onto matching rows in bulk
$('shipImportBtn').addEventListener('click', async () => {
  const btn = $('shipImportBtn');
  btn.disabled = true;
  btn.classList.add('is-busy');
  const res = await api.shipImport().catch(e => ({ ok: false, error: e.message }));
  btn.disabled = false;
  btn.classList.remove('is-busy');
  if (!res || res.canceled) return;
  if (!res.ok) { toast(res.error || 'Could not read that file.'); return; }
  await refresh();
  const bits = [`Tracking filled on ${res.filled} row${res.filled === 1 ? '' : 's'}`];
  if (res.already) bits.push(`${res.already} already had it`);
  if (res.notInQueue.length) bits.push(`${res.notInQueue.length} PO#${res.notInQueue.length === 1 ? '' : 's'} not in the queue`);
  if (res.conflicts.length) bits.push(`${res.conflicts.length} conflict${res.conflicts.length === 1 ? '' : 's'}`);
  toast(bits.join(' · '), 9000);
  // conflicts deserve more than a toast: the details land in the day note
  if (res.conflicts.length) {
    console.warn('shipped-file conflicts:', res.conflicts);
    alertDialog('Tracking conflicts', res.conflicts.join('\n'));
  }
});

/* ---------- Walmart orders Linnworks missed (owner 2026-12-05) ---------- */

// A label bought on Seller Center can ship an order before Linnworks imports
// it. The main process finds those orders, adds them to Linnworks and takes
// the stock off (src/main/wmmissed.js); this is the list of what it did.
function wmMissedButton() {
  const m = (state && state.wmMissed) || {};
  const btn = $('wmMissedBtn');
  btn.hidden = !!(state && state.captureOnly) || !(m.on || m.count > 0);
  const n = Number(m.attention) || 0;
  $('wmMissedCount').hidden = !n;
  $('wmMissedCount').textContent = n ? String(n) : '';
}

const wmmWhen = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};

// The list is written for the person at the packing bench: what needs a
// look comes first, as a card with what went wrong, what to do and the
// buttons; everything the check handled on its own folds away under one
// line, each order a row that opens for its details (owner 2026-12-06:
// "too complicated for my employee").
const wmmWhat = (r) => (r.lines || []).map(l => `${esc(l.stock || l.sku)} × ${Number(l.qty) || 1}`).join(', ');

// a card: an order that waits for a person
function wmmCard(r, st) {
  const here = !!r.mine;
  const todo = r.todo || (here ? 'Press Try again. If it still fails, tell your manager.' : '');
  const acts = here
    ? `<span class="wmm-acts">
        <button class="btn btn-ghost wmm-skip" type="button" data-po="${esc(r.po)}" title="Stop trying. The order stays out of Linnworks and no stock is taken off.">Skip</button>
        <button class="btn btn-primary wmm-retry" type="button" data-po="${esc(r.po)}">Try again</button></span>`
    : `<span class="wmm-acts wmm-where">${r.station && r.station !== st.station ? `Fixed on ${esc(r.station)}` : ''}</span>`;
  return `<div class="wmm-item wmm-card" title="${esc(wmmDetail(r, st))}">
    <div class="wmm-what">${wmmWhat(r)}</div>
    <div class="wmm-why">${esc(r.reason || 'It could not be added.')}</div>
    ${todo ? `<div class="wmm-do">${esc(todo)}</div>` : ''}
    <div class="wmm-foot"><span class="mono wmm-po">PO ${esc(r.po)}</span>${acts}</div>
  </div>`;
}

// the small print of one order: its PO#, when it was ordered and labelled, and where it went
function wmmDetail(r, st) {
  const where = r.station && r.station !== st.station ? ` on ${r.station}` : '';
  return [
    `PO ${r.po}`,
    r.placed ? `ordered ${wmmWhen(r.placed)}` : '',
    r.shipped ? `label made ${wmmWhen(r.shipped)}${Number.isFinite(r.mins) ? ` (${r.mins} min later)` : ''}` : '',
    r.state === 'added' ? `added ${wmmWhen(r.at)}${where}` : '',
    r.state === 'added' && r.lwOrder ? `Linnworks order ${r.lwOrder}` : '',
  ].filter(Boolean).join(' · ');
}

// a row: an order nobody has to do anything about
function wmmRow(r, st) {
  const lines = r.lines || [];
  let cls = '';
  let stateText = '';
  let more = '';
  if (r.state === 'added') {
    cls = 'is-added';
    const lv = lines.filter(l => l.before != null && l.after != null).map(l => (l.before === l.after ? `stays ${l.after}` : `${l.before} → ${l.after}`)).join(', ');
    stateText = `Added${lv ? ` · stock ${lv}` : ''}`;
    // Linnworks held fewer than left: the order is on record, the count could not come down by all of it
    more = lines.filter(l => l.short > 0).map(l => `Linnworks had ${l.before} of ${l.stock || l.sku} and ${l.qty} shipped, so its count may be off. Worth a count of the shelf.`).join(' ');
  } else if (r.state === 'skipped') {
    stateText = 'Skipped';
    more = `Not added to Linnworks, no stock taken off.${r.reason ? ` ${r.reason}` : ''}`;
  } else if (r.state === 'found') {
    stateText = 'Already in Linnworks';
  } else {
    stateText = 'Trying again on its own';
    more = r.reason || '';
  }
  const again = r.state === 'skipped' && r.mine ? ` <button class="btn btn-ghost wmm-retry" type="button" data-po="${esc(r.po)}">Try again</button>` : '';
  return `<details class="wmm-item wmm-row ${cls}">
    <summary><span class="wmm-what">${wmmWhat(r)}</span><span class="wmm-state">${esc(stateText)}</span><span class="wmm-when">${esc(wmmWhen(r.at))}</span></summary>
    <div class="wmm-sub">${more ? `<div class="wmm-more-why">${esc(more)}${again}</div>` : ''}${esc(wmmDetail(r, st))}</div>
  </details>`;
}

async function wmMissedLoad() {
  const st = await api.wmMissedState().catch(() => null);
  if (!st) { $('wmmStatus').textContent = 'The list could not be read.'; return; }
  const bits = [];
  if (st.off) bits.push(st.enabled ? `Not running: ${st.off}` : 'This computer does not run the check (Settings › Linnworks › Sync). This is the list from the one that does.');
  else {
    bits.push(`On. Checks every ${st.everyMin} minutes.`);
    if (st.dryRun) bits.push('Dry run is on, so nothing is added.');
    if (st.last) bits.push(st.last.ok ? `Last check ${wmmWhen(st.last.at)}.${st.last.waiting ? ` ${st.last.waiting} more on the next check.` : ''}` : `Last check ${wmmWhen(st.last.at)} stopped: ${st.last.error}`);
  }
  $('wmmStatus').textContent = bits.join(' ');
  $('wmmStatus').classList.toggle('is-fail', !!(st.last && !st.last.ok && !st.off));
  $('wmmRun').hidden = !!st.off;
  const rows = (st.records || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const look = rows.filter(r => r.look);
  const rest = rows.filter(r => !r.look);
  // the folded list keeps how the person left it while the dialog stays open
  const was = document.querySelector('#wmmList .wmm-more');
  const open = was ? was.open : !look.length;
  $('wmmList').innerHTML = !rows.length ? '<div class="wmm-empty">Nothing caught yet.</div>' : `
    ${look.length ? `<h3 class="dlg-section wmm-h">Needs a look <span class="wmm-n">${look.length}</span></h3>${look.map(r => wmmCard(r, st)).join('')}`
    : '<div class="wmm-ok">Nothing needs a look.</div>'}
    ${rest.length ? `<details class="wmm-more"${open ? ' open' : ''}>
      <summary>No action needed <span class="wmm-n">${rest.length}</span></summary>
      ${rest.map(r => wmmRow(r, st)).join('')}
    </details>` : ''}`;
}

async function openWmMissed() {
  $('wmmStatus').textContent = '';
  $('wmmList').innerHTML = '';
  if (!$('wmMissedDialog').open) $('wmMissedDialog').showModal();
  await wmMissedLoad();
}

$('wmMissedBtn').addEventListener('click', openWmMissed);
$('setWmMissedList').addEventListener('click', openWmMissed);
$('wmmClose').addEventListener('click', () => $('wmMissedDialog').close());
$('wmmRun').addEventListener('click', async () => {
  const btn = $('wmmRun');
  btn.disabled = true;
  btn.textContent = 'Checking…';
  const res = await api.wmMissedRun().catch(e => ({ ok: false, error: e.message }));
  btn.disabled = false;
  btn.textContent = 'Check now';
  if (res && res.busy) toast('A check is already running.');
  await wmMissedLoad();
  await refresh();
});
$('wmmList').addEventListener('click', async (e) => {
  const btn = e.target.closest('.wmm-retry, .wmm-skip');
  if (!btn) return;
  e.preventDefault(); // a button inside a row must not fold the row
  const skip = btn.classList.contains('wmm-skip');
  btn.disabled = true;
  if (!skip) btn.textContent = 'Trying…';
  const res = await (skip ? api.wmMissedSkip(btn.dataset.po) : api.wmMissedRetry(btn.dataset.po)).catch(err => ({ ok: false, error: err.message }));
  if (res && !res.ok && res.error) toast(res.error, 6000);
  await wmMissedLoad();
  await refresh();
});

api.on('wmmissed:done', (res) => {
  const n = (list) => `${list.length} Walmart order${list.length === 1 ? '' : 's'}`;
  const parts = [];
  if (res.added && res.added.length) parts.push(`${n(res.added)} Linnworks missed ${res.added.length === 1 ? 'was' : 'were'} added and the stock taken off`);
  if (res.dry && res.dry.length) parts.push(`Dry run: ${n(res.dry)} would be added to Linnworks`);
  // only what waits for a person is announced; a failed try that is repeated on its own is not
  const look = (res.attention || []).filter(a => a.look);
  if (look.length) parts.push(`${n(look)} could not be added and ${look.length === 1 ? 'needs' : 'need'} a look`);
  if (!res.ok && res.error) parts.push(`Missed Walmart orders check stopped: ${res.error}`);
  if (!parts.length && res.manual) parts.push('No Walmart orders are missing from Linnworks');
  if (parts.length) toast(parts.join(' · '), 9000);
  if ($('wmMissedDialog').open) wmMissedLoad();
});

// tiny reusable message dialog (native alert() blocks the renderer loop)
function alertDialog(title, body) {
  let dlg = $('appAlertDialog');
  if (!dlg) {
    document.body.insertAdjacentHTML('beforeend', `
      <dialog id="appAlertDialog" class="dlg"><div class="dlg-body">
        <h2 class="dlg-title" id="appAlertTitle"></h2>
        <pre class="dlg-note dlg-pre" id="appAlertBody"></pre>
        <div class="dlg-actions"><button id="appAlertClose" class="btn btn-primary">OK</button></div>
      </div></dialog>`);
    dlg = $('appAlertDialog');
    $('appAlertClose').addEventListener('click', () => dlg.close());
  }
  $('appAlertTitle').textContent = title;
  $('appAlertBody').textContent = body;
  dlg.showModal();
}

/* ---------- rows list actions ---------- */

// Per-order location move: warn-not-block when the warehouse shows no stock
// (the owner may have restocked seconds ago), then move and refresh the queue.
async function doOrderMove(orderNumber, target) {
  let res = await api.moveOrder(orderNumber, target, false);
  if (res.needsConfirm && res.warn) {
    if (!confirm(res.warn)) return;
    res = await api.moveOrder(orderNumber, target, true);
  }
  if (!res.ok) {
    toast(res.error || 'Move failed.');
    return;
  }
  toast(`Moved ${orderNumber} to ${res.toName}`);
  await refresh(); // the DS chip / row action flips with the fresh meta
}

async function copyFromApp(text) {
  await api.copyText(text);
  toast(`Copied ${text}`);
}

$('channelChips').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip-filter');
  if (!chip) return;
  channelFilter = chip.dataset.ch;
  render();
  focusScan();
});

$('clearFailedBtn').addEventListener('click', async () => {
  if (!confirm('Remove all rows whose orders already left Linnworks\' open orders?\nTheir capture history stays in the daily CSVs.')) { focusScan(); return; }
  const res = await api.clearFailedRows();
  if (res.ok) toast(`Removed ${res.removed} row${res.removed === 1 ? '' : 's'}`);
  await refresh();
  focusScan();
});

/* ---------- the customer card on a PO (owner 2026-09-24) ----------
   click the "i" after the PO#: a card with the buyer's name, ship-to and
   phone, each with a copy button. Click the "i" again, click away, or
   press Esc to close. Click, not hover, so it never opens by accident. */

let custCard = null; // { el, btn }

function closeCustCard() {
  if (!custCard) return;
  custCard.el.remove();
  custCard.btn.classList.remove('is-open');
  custCard = null;
}

function openCustCard(btn, row, meta) {
  const c = meta.customer;
  const rows = [];
  if (c.name) rows.push(['Customer', esc(c.name), c.name]);
  if (c.company) rows.push(['Company', esc(c.company), c.company]);
  if (c.address && c.address.length) rows.push(['Ship to', c.address.map(esc).join('<br>'), c.address.join('\n')]);
  if (c.phone) rows.push(['Phone', `<span class="mono">${esc(c.phone)}</span>`, c.phone]);
  openInfoCard(btn, rows, `${esc(channelLabel(row.channel))} · captured ${fmtTime(row.created_at)}`);
}
// the item line's "i": channel SKU and what it sold for, each copyable
function openLineCard(btn, row) {
  const d = btn.dataset;
  const cur = d.cur && d.cur !== 'USD' ? `${d.cur} ` : '$';
  const fmt = (v) => `${cur}${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const raw = (v) => Number(v).toFixed(2);
  const rows = [];
  if (d.ch) rows.push(['Channel SKU', `<span class="mono">${esc(d.ch)}</span>`, d.ch]);
  const total = Number(d.total) || 0, qty = Number(d.qty) || 1;
  if (total > 0) {
    if (qty > 1) {
      rows.push(['Sold for', `<span class="mono">${fmt(total / qty)}</span> each`, raw(total / qty)]);
      rows.push(['Line total', `<span class="mono">${fmt(total)}</span> <span class="sh-dim">· ${qty} units</span>`, raw(total)]);
    } else rows.push(['Sold for', `<span class="mono">${fmt(total)}</span>`, raw(total)]);
  }
  openInfoCard(btn, rows, `${esc(d.sku)}${row ? ` · ${esc(channelLabel(row.channel))}` : ''}`);
}
// rows: [label, html, rawToCopy]; click the same "i" again, click away or
// Esc closes; the card flips above the button when the window is short
function openInfoCard(btn, rows, foot) {
  if (custCard && custCard.btn === btn) { closeCustCard(); return; }
  closeCustCard();
  const el = document.createElement('div');
  el.className = 'cust-card';
  el.innerHTML = rows.map(([l, html, raw]) => `<div class="cust-row"><span class="cust-l">${l}</span><span class="cust-v">${html}</span><button type="button" class="btn-icon cust-copy" data-copy="${esc(raw)}" title="Copy the ${l.toLowerCase()}">${ICONS.copy}</button></div>`).join('')
    + (foot ? `<div class="cust-foot">${foot}</div>` : '');
  document.body.appendChild(el);
  const r = btn.getBoundingClientRect();
  const w = el.offsetWidth, h = el.offsetHeight;
  let left = r.left, top = r.bottom + 6;
  if (left + w > window.innerWidth - 12) left = Math.max(12, window.innerWidth - 12 - w);
  if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - 6 - h);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  btn.classList.add('is-open');
  custCard = { el, btn };
}

document.addEventListener('mousedown', (e) => {
  if (!custCard) return;
  if (e.target.closest('.cust-card') || e.target === custCard.btn) return;
  closeCustCard();
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && custCard) closeCustCard(); }, true);
document.addEventListener('click', (e) => {
  const cp = e.target.closest('.cust-card .cust-copy');
  if (cp) copyFromApp(cp.dataset.copy);
});

$('rowsBody').addEventListener('click', async (e) => {
  const lineBtn = e.target.closest('button.line-info');
  if (lineBtn) {
    const tr = lineBtn.closest('tr');
    openLineCard(lineBtn, state.rows.find(r => String(r.id) === tr.dataset.id));
    return;
  }
  const custBtn = e.target.closest('button.cust-info');
  if (custBtn) {
    const tr = custBtn.closest('tr');
    const row = state.rows.find(r => String(r.id) === tr.dataset.id);
    const meta = row && metaFor(row);
    if (row && meta && meta.customer) openCustCard(custBtn, row, meta);
    return;
  }
  // PARKED chip: one click clears the parked tag + lock in Linnworks
  const unpark = e.target.closest('[data-unpark]');
  if (unpark) {
    unpark.disabled = true;
    const res = await api.unparkOrder(unpark.dataset.unpark).catch(err => ({ ok: false, error: err.message }));
    if (!res || !res.ok) {
      unpark.disabled = false;
      toast((res && res.error) || 'Could not unpark.');
      return;
    }
    toast(`${unpark.dataset.unpark} unparked — the stock router can move it again`);
    return; // pushState re-renders the list without the chip
  }
  // PO# with a marketplace link: select the row (so the tracking you copy
  // next lands here) and open the order page in the browser
  const link = e.target.closest('.order-link');
  if (link) {
    const tr = link.closest('tr');
    const row = state.rows.find(r => r.id === Number(tr.dataset.id));
    if (row && !row.tracking && row.id !== state.currentRowId) {
      await api.reopenRow(row.id);
      await refresh();
    }
    // the order opens in the SYSTEM browser (owner 2026-09-18: "I want to
    // open the browser, not the side browser... like the default" — this
    // reverses the 2026-09-16 pane routing); the pane keeps its own
    // navigation and stays as whatever it was showing
    api.openOrderPage(link.dataset.po, link.dataset.ch);
    return;
  }
  const btn = e.target.closest('[data-act]');
  const copyEl = e.target.closest('[data-copy]');
  if (!btn && copyEl) { copyFromApp(copyEl.dataset.copy); return; }
  if (!btn) return;
  const card = e.target.closest('tr');
  const id = Number(card.dataset.id);
  // history view (owner 2026-09-24): its rows are processed orders, not in
  // state.rows — the note is the one thing still editable there
  if (capHist.on && card.classList.contains('is-hist')) {
    const hrow = capHist.rows.find(r => r.id === id);
    // another computer's row is read-only here (its own desktop owns it)
    if (hrow && !hrow.remote && btn.dataset.act === 'note') openNotes(hrow);
    return;
  }
  const row = state.rows.find(r => r.id === id);
  if (!row) return;

  if (btn.dataset.act === 'ship') { osToggle(row); return; }
  if (btn.dataset.act === 'uselabel') {
    // a label made here is taken over by its id; another computer's by its tracking
    osUseLabel(row.id, btn.dataset.station ? { station: btn.dataset.station, tracking: btn.dataset.trk } : Number(btn.dataset.label));
    return;
  }
  if (btn.dataset.act === 'lreprint') { spOpenPrint(Number(btn.dataset.label)); return; }
  if (btn.dataset.act === 'lvoid') { spVoidFromRow(Number(btn.dataset.label), row); return; }
  if (btn.dataset.act === 'substitute') {
    // an item-line button names the line it replaces; the SUB pill edits the
    // existing substitution and keeps its stored line
    openSubDialog(row, btn.dataset.subfor || row.sub_for || '');
    return;
  }
  // Location-move actions stay PARKED (owner is rethinking the workflow);
  // the backend IPC (order:move) stays dormant so re-enabling is just
  // restoring these branches + buttons.
  if (btn.dataset.act === 'moveback' || btn.dataset.act === 'movedropship') {
    return;
  }
  if (btn.dataset.act === 'open') {
    await api.reopenRow(id);
    await refresh();
    focusScan();
  } else if (btn.dataset.act === 'cancelwait') {
    await api.nextOrder();
    await refresh();
    focusScan();
  } else if (btn.dataset.act === 'edit') {
    openEdit(row);
  } else if (btn.dataset.act === 'note') {
    openNotes(row);
  } else if (btn.dataset.act === 'del') {
    openRowDelete(row);
  }
});

/* ---------- delete an order line: it cancels the order in Linnworks too
   (owner 2026-12-01: "make the delete button cancel it on linnworks too.
   Before deleting, give a warning as well") ---------- */

let rdelCtx = null; // { id, orderNumber, order } — order: the open Linnworks order the warning named

// why only the line goes: one plain sentence each
const RDEL_LINE_ONLY = {
  notOpen: 'It is no longer open in Linnworks, so only this line is removed.',
  captureOnly: 'Only this line is removed. This computer is capture-only.',
  notConnected: 'Only this line is removed. Linnworks is not set up on this computer.',
  dryRun: 'Only this line is removed, because Dry run is on. It comes back if the order is still open in Linnworks.',
  processed: 'Only this line is removed. The order is already processed.',
  excluded: 'Only this line is removed. The order sits at a location the app leaves alone.',
  parts: 'Only this line is removed. This PO# has several open parts in Linnworks, so cancel the right one there.',
  unreachable: 'Linnworks could not be checked, so only this line is removed. It comes back if the order is still open.',
};

// The popup is the question with the PO# in it, one small line and two
// buttons (owner 2026-12-01: "make this simpler looking please", then picked
// B of variants/order-delete.html).
async function openRowDelete(row) {
  rdelCtx = { id: row.id, orderNumber: row.order_number, order: null };
  const ask = (verb) => { $('rdelTitle').innerHTML = `${verb} <span class="mono">${esc(row.order_number)}</span>?`; };
  ask('Delete order');
  $('rdelFacts').innerHTML = '<p class="dlg-note">Checking Linnworks…</p>';
  $('rdelKeep').textContent = 'Keep';
  $('rdelKeep').disabled = false;
  $('rdelGo').textContent = 'Delete';
  $('rdelGo').disabled = true;
  $('rowDelDialog').showModal();
  const res = await api.deleteRowCheck(row.id).catch(e => ({ ok: false, error: e.message }));
  if (!rdelCtx || rdelCtx.id !== row.id) return; // closed, or another line's dialog by now
  if (!res || !res.ok) {
    $('rdelFacts').innerHTML = `<p class="dlg-note is-fail">${esc((res && res.error) || 'Could not check this line.')}</p>`;
    $('rdelKeep').textContent = 'Close';
    return;
  }
  // only when it applies: a live label made here (deleting does not void
  // it), or tracking from anywhere (the order may have shipped)
  const made = state && state.rowLabels && state.rowLabels[row.id];
  const trk = row.tracking ? `${row.carrier ? `${row.carrier} ` : ''}${row.tracking}` : '';
  const extra = made && made.tracking === row.tracking
    ? `<p class="dlg-note is-fail">A label was made for it (${esc(trk)}). Void the label first.</p>`
    : trk ? `<p class="dlg-note">It has tracking ${esc(trk)}. Check it has not shipped.</p>` : '';
  if (res.mode === 'cancel' && res.order) {
    const o = res.order;
    rdelCtx.order = o;
    ask('Cancel order');
    $('rdelFacts').innerHTML = `<p class="dlg-note">Cancels it in Linnworks too. Can't be undone.${o.split ? ` Only part ${o.split.part} of ${o.split.of}.` : ''}</p>${extra}`;
    $('rdelGo').textContent = 'Cancel order';
  } else {
    let msg = RDEL_LINE_ONLY[res.why] || RDEL_LINE_ONLY.captureOnly;
    if (res.why === 'excluded' && res.locationName) msg = `Only this line is removed. The order sits at ${res.locationName}, which the app leaves alone.`;
    ask('Delete line');
    $('rdelFacts').innerHTML = `<p class="dlg-note"${res.why === 'unreachable' && res.error ? ` title="${esc(res.error)}"` : ''}>${esc(msg)}</p>${extra}`;
    $('rdelGo').textContent = 'Delete line';
  }
  $('rdelGo').disabled = false;
}

$('rdelKeep').addEventListener('click', () => $('rowDelDialog').close());
$('rowDelDialog').addEventListener('close', () => { rdelCtx = null; focusScan(); });
$('rdelGo').addEventListener('click', async () => {
  if (!rdelCtx) return;
  const ctx = rdelCtx;
  $('rdelGo').disabled = true;
  $('rdelKeep').disabled = true;
  $('rdelGo').textContent = ctx.order ? 'Cancelling…' : 'Deleting…';
  const res = await api.deleteRow(ctx.id, ctx.order ? { cancelOrderId: ctx.order.orderId, locationId: ctx.order.locationId } : undefined)
    .catch(e => ({ ok: false, error: e.message }));
  if (rdelCtx !== ctx) return; // the dialog was closed while Linnworks answered
  $('rdelKeep').disabled = false;
  if (!res || !res.ok) {
    // nothing was deleted: say why, and leave only the way out. Delete again re-checks.
    $('rdelFacts').innerHTML = `<p class="dlg-note is-fail">${esc((res && res.error) || 'Could not delete this line.')}</p>`;
    $('rdelGo').textContent = ctx.order ? 'Cancel order' : 'Delete line';
    $('rdelKeep').textContent = 'Close';
    await refresh();
    return;
  }
  $('rowDelDialog').close();
  toast(res.cancelled ? `Order ${ctx.orderNumber} cancelled in Linnworks and deleted` : `Order ${ctx.orderNumber} deleted`, res.cancelled ? 4000 : 2200);
  await refresh();
  if (capHist.on) loadCapHist();
  focusScan();
});

// right-click a linked PO# to copy it (left-click opens the marketplace)
$('rowsBody').addEventListener('contextmenu', (e) => {
  const link = e.target.closest('.order-link');
  if (!link) return;
  e.preventDefault();
  copyFromApp(link.dataset.po);
});

/* ---------- edit dialog ---------- */

function openEdit(row) {
  editingRowId = row.id;
  $('editOrder').value = row.order_number;
  $('editChannel').value = row.channel;
  $('editTracking').value = row.tracking;
  $('editNotes').value = row.notes || '';
  $('editDialog').showModal();
}

$('editForm').addEventListener('submit', async (e) => {
  if (e.submitter && e.submitter.value === 'cancel') { editingRowId = null; return; }
  await api.updateRow(editingRowId, {
    order_number: $('editOrder').value.trim(),
    channel: $('editChannel').value,
    tracking: $('editTracking').value.trim(),
    notes: $('editNotes').value.trim(),
  });
  editingRowId = null;
  await refresh();
});

$('editDialog').addEventListener('close', () => focusScan());

/* ---------- notes dialog ---------- */

let notesRowId = null;

function openNotes(row) {
  notesRowId = row.id;
  $('notesTitle').textContent = `Note for ${row.order_number}`;
  $('notesText').value = row.notes || '';
  $('notesDialog').showModal();
  $('notesText').focus();
}

$('notesForm').addEventListener('submit', async (e) => {
  if (e.submitter && e.submitter.value === 'cancel') { notesRowId = null; return; }
  await api.updateRow(notesRowId, { notes: $('notesText').value.trim() });
  notesRowId = null;
  await refresh();
  if (capHist.on) loadCapHist();
});

$('notesDialog').addEventListener('close', () => focusScan());

/* ---------- settings dialog ---------- */

function patternsToText(list, key) {
  return (list || []).map(p => `${p[key]} = ${p.pattern}`).join('\n');
}

function textToPatterns(text, key) {
  return text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const i = l.indexOf('=');
    if (i < 1) return null;
    return { [key]: l.slice(0, i).trim(), pattern: l.slice(i + 1).trim() };
  }).filter(Boolean);
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

let settingsUnlocked = false; // stays unlocked for the rest of the session
let pinExpected = '';
let pinNext = null; // what the PIN unlocks (settings by default)

function openPinPrompt() {
  $('pinInput').value = '';
  $('pinError').hidden = true;
  $('pinDialog').showModal();
  $('pinInput').focus();
}

// owner-only actions (never-list ✕, …) hide behind the Settings PIN when
// one is set; the unlock lasts the session, same as Settings
async function requireOwner(fn) {
  const cfg = await api.getConfig();
  if (cfg.settingsPinHash && !settingsUnlocked) {
    pinExpected = cfg.settingsPinHash;
    pinNext = fn;
    openPinPrompt();
    return;
  }
  fn();
}

$('pinForm').addEventListener('submit', async (e) => {
  if (e.submitter && e.submitter.value === 'cancel') return;
  e.preventDefault();
  const hash = await sha256Hex($('pinInput').value.trim());
  if (hash !== pinExpected) {
    $('pinError').hidden = false;
    $('pinInput').value = '';
    $('pinInput').focus();
    return;
  }
  settingsUnlocked = true;
  $('pinDialog').close();
  const next = pinNext || openSettings;
  pinNext = null;
  next();
});

$('pinDialog').addEventListener('close', () => focusScan());

// a saved key shows "Saved ✓ · Replace" in place of its field and never
// comes back to the screen (owner 2026-10-20); Replace opens an empty
// field, and a field left empty keeps the saved key
function setSecretField(id, saved) {
  const inp = $(id);
  let tag = inp.nextElementSibling;
  if (!tag || !tag.classList.contains('secret-saved')) {
    tag = document.createElement('span');
    tag.className = 'secret-saved';
    tag.innerHTML = 'Saved ✓ · <button type="button" class="sp-link">Replace</button>';
    inp.after(tag);
    tag.querySelector('button').addEventListener('click', () => { tag.hidden = true; inp.hidden = false; inp.focus(); });
  }
  inp.value = '';
  inp.hidden = !!saved;
  tag.hidden = !saved;
}

// one group on screen at a time; the last one picked stays for the session
const SET_GROUPS = ['general', 'linnworks', 'shipping', 'stock', 'returns', 'advanced'];
let setGroup = 'general';
function showSetGroup(g) {
  setGroup = SET_GROUPS.includes(g) ? g : 'general';
  for (const sec of document.querySelectorAll('#setPane .set-sec')) sec.hidden = sec.dataset.p !== setGroup;
  for (const b of document.querySelectorAll('#setNav [data-p]')) b.classList.toggle('is-on', b.dataset.p === setGroup);
  $('setPane').scrollTop = 0;
}
$('setNav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]');
  if (b) showSetGroup(b.dataset.p);
});

async function openSettings(group) {
  if (typeof group === 'string' && SET_GROUPS.includes(group)) setGroup = group; // survives the PIN prompt
  const cfg = await api.getConfig();
  if (cfg.settingsPinHash && !settingsUnlocked) {
    pinExpected = cfg.settingsPinHash;
    openPinPrompt();
    return;
  }
  syncThemePick();
  $('setCaptureOnly').checked = !!cfg.captureOnly;
  $('setCsvFolder').textContent = cfg.csvFolder || 'Documents\\Capture Station';
  const pg = cfg.pages || {};
  $('setPageOverview').checked = pg.overview !== false;
  $('setPageStock').checked = pg.stock !== false;
  $('setPageHistory').checked = pg.history !== false;
  $('setPageReturns').checked = !!pg.returns;
  $('setPageRecovery').checked = !!pg.recovery; // opt-in: default off, needs Returns
  $('setPageProfit').checked = pg.profit !== false; // Recovery's Profit screen: on unless unticked (owner 2026-12-04)
  $('setPageWholesale').checked = !!pg.wholesale; // opt-in: default off
  $('setPageCost').checked = !!pg.cost; // opt-in: default off (owner 2026-10-05)
  $('setPageShip').checked = !!pg.ship; // opt-in: default off (owner 2026-10-19)
  $('setPageWalmart').checked = pg.walmart !== false; // List on Walmart: on unless unticked
  fillUpsSettings(cfg.ups || {});
  const rcv = cfg.receiving || {};
  $('setRecvFolder').textContent = rcv.folder || 'Documents\\Capture Station\\receiving';
  const rsy = cfg.returnsSync || {};
  $('setRetSyncFolder').textContent = rsy.folder || 'off — returns stay on this desktop';
  $('setRetSyncStation').value = rsy.station || '';
  $('setRecvWebhook').value = rcv.webhookUrl || '';
  $('setLowWebhook').value = (cfg.lowStock || {}).webhookUrl || '';
  const rcv2 = cfg.recovery || {};
  $('setRcEmail').value = rcv2.email || '';
  $('setRcWebhook').value = rcv2.webhookUrl || '';
  $('setRcTxnUrl').value = (cfg.txnUrlTemplates || {}).walmart || '';
  $('setRcArchive').textContent = (cfg.returnsSync || {}).folder ? `${cfg.returnsSync.folder}\\Walmart Reports` : 'Documents\\Capture Station\\Walmart Reports';
  $('setAppId').value = cfg.linnworks.applicationId;
  fillWebSettings();
  fillLinkSettings();
  fillServerSettings();
  setSecretField('setWmId', (cfg.walmart || {}).hasClientId);
  setSecretField('setWmSecret', (cfg.walmart || {}).hasClientSecret);
  $('setWmRes').textContent = ''; $('setWmRes').className = 'test-result';
  setSecretField('setAppSecret', cfg.linnworks.hasApplicationSecret);
  setSecretField('setToken', cfg.linnworks.hasToken);
  const sel = $('setLocation');
  sel.innerHTML = cfg.linnworks.locationId
    ? `<option value="${esc(cfg.linnworks.locationId)}">${esc(cfg.linnworks.locationName || cfg.linnworks.locationId)}</option>`
    : '<option value="">Not selected, test connection first</option>';
  $('setDryRun').checked = !!cfg.dryRun;
  $('setShipCutoff').value = cfg.shipCutoff || '16:00';
  const rc = cfg.reorder || {};
  $('setReorderSuggest').checked = rc.suggest !== false;
  $('setReorderAuto').checked = !!rc.auto;
  $('setLeadDays').value = String(rc.leadTimeDays || 7);
  $('setCoverDays').value = String(rc.coverDays || 21);
  // What to buy (defaults as src/main/buyplan.js)
  $('setBuyMinWeek').value = String(rc.buyMinWeek ?? 5);
  $('setPeakName').value = rc.peakName || 'Black Friday';
  $('setPeakStart').value = rc.peakStart || '11-20';
  $('setPeakEnd').value = rc.peakEnd || '11-30';
  $('setPeakMult').value = String(rc.peakMultiplier ?? 10);
  $('setBuyExclude').value = rc.buyExclude ?? 'SILVER-?SHADOW|^A15-|T220';
  $('setWmMissed').checked = !!(cfg.wmMissed && cfg.wmMissed.enabled);
  const sr = cfg.stockRouting || {};
  $('setRouting').checked = !!sr.enabled;
  const fsel = $('setFallbackLoc');
  fsel.innerHTML = sr.fallbackLocationId
    ? `<option value="${esc(sr.fallbackLocationId)}">${esc(sr.fallbackLocationName || sr.fallbackLocationId)}</option>`
    : '<option value="">Not selected, test connection first</option>';
  renderCarrierServices(cfg, null);
  $('setOrderPatterns').value = patternsToText(cfg.orderPatterns, 'channel');
  $('setTrackingPatterns').value = patternsToText(cfg.trackingPatterns, 'carrier');
  $('setPin').value = '';
  $('setPinClear').checked = false;
  $('testConnResult').textContent = '';
  $('testConnResult').className = 'test-result';
  showSetGroup(setGroup);
  $('settingsDialog').showModal();
  if (document.activeElement && document.activeElement.closest('#setNav')) document.activeElement.blur(); // no ring on a fresh open
  rcRenderSyncPanel().catch(() => {}); // the Recovery files in the shared folder, under the folder settings
}

$('settingsBtn').addEventListener('click', openSettings);

// one shipping-method dropdown per tracking carrier. services = the list from
// Test connection; null = not loaded yet, so show just the saved choice.
function renderCarrierServices(cfg, services) {
  const box = $('setCarrierServices');
  const saved = cfg.carrierServices || {};
  const carriers = [...new Set((cfg.trackingPatterns || []).map(p => p.carrier).filter(Boolean))];
  box.innerHTML = carriers.map(c => {
    const cur = saved[c] || {};
    const opts = services
      ? services.map(p => `<option value="${esc(p.id)}" data-name="${esc(p.name)}"${p.id === cur.id ? ' selected' : ''}>${esc(p.name)}${p.vendor ? ` (${esc(p.vendor)})` : ''}</option>`).join('')
      : (cur.id ? `<option value="${esc(cur.id)}" data-name="${esc(cur.name || '')}" selected>${esc(cur.name || cur.id)}</option>` : '');
    return `<div class="settings-row">
      <span class="field-label carrier-svc-label">${esc(c)}</span>
      <select class="input input-inline" data-carrier="${esc(c)}">
        <option value="">Keep the order's method</option>${opts}
      </select>
    </div>`;
  }).join('');
}

function carrierServicesPatch() {
  const out = {};
  for (const sel of $('setCarrierServices').querySelectorAll('select[data-carrier]')) {
    const opt = sel.selectedOptions[0];
    out[sel.dataset.carrier] = sel.value
      ? { id: sel.value, name: (opt && opt.dataset.name) || '' }
      : { id: '', name: '' };
  }
  return out;
}

$('testConnBtn').addEventListener('click', async () => {
  const out = $('testConnResult');
  out.className = 'test-result';
  out.textContent = 'Connecting…';
  const res = await api.testLinnworks({
    applicationId: $('setAppId').value.trim(),
    applicationSecret: $('setAppSecret').value.trim(),
    token: $('setToken').value.trim(),
  });
  if (!res.ok) {
    out.textContent = res.error;
    out.classList.add('is-fail');
    return;
  }
  out.textContent = `Connected: ${res.server.replace('https://', '')}`;
  out.classList.add('is-ok');
  for (const id of ['setLocation', 'setFallbackLoc']) {
    const sel = $(id);
    const prev = sel.value;
    sel.innerHTML = res.locations.map(l =>
      `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('');
    if (res.locations.some(l => l.id === prev)) sel.value = prev;
  }
  if (res.postalServices && res.postalServices.length) {
    // keep unsaved picks made before this click
    const cfg = await api.getConfig();
    renderCarrierServices({ ...cfg, carrierServices: { ...(cfg.carrierServices || {}), ...carrierServicesPatch() } }, res.postalServices);
  }
});

$('chooseCsvBtn').addEventListener('click', async () => {
  const res = await api.chooseCsvFolder();
  if (res.folder) $('setCsvFolder').textContent = res.folder;
});

// Recovery: the archived Walmart reports live under Documents (spec §3.4)
$('openRcArchiveBtn').addEventListener('click', async () => {
  const r = await api.recoveryOpenArchive().catch(e => ({ ok: false, error: e.message }));
  if (r && !r.ok) toast(r.error || 'Could not open the folder.', 4000);
});
$('chooseRecvBtn').addEventListener('click', async () => {
  const res = await api.chooseReceivingFolder();
  if (res.folder) $('setRecvFolder').textContent = res.folder;
});

$('chooseRetSyncBtn').addEventListener('click', async () => {
  // the station name must exist BEFORE the folder starts syncing — it names
  // this desktop's file. Save it from the field on the way in.
  const st = $('setRetSyncStation').value.trim().toUpperCase();
  if (!st) { toast('Give this station a name first — it labels every return it logs.'); $('setRetSyncStation').focus(); return; }
  await api.setConfig({ returnsSync: { station: st } });
  const res = await api.returnsSyncChooseFolder();
  if (res.folder) $('setRetSyncFolder').textContent = res.folder;
  if (res.ok) { retSyncToasted = false; loadRetPast(); }
});

$('clearRetSyncBtn').addEventListener('click', async () => {
  await api.setConfig({ returnsSync: { folder: '' } });
  $('setRetSyncFolder').textContent = 'off — returns stay on this desktop';
  retSyncInfo = null;
  renderRetSyncLine();
  loadRetPast();
});

$('settingsSave').addEventListener('click', async () => {
  const sel = $('setLocation');
  const pinVal = $('setPin').value.trim();
  const pinPatch = $('setPinClear').checked
    ? { settingsPinHash: '' }
    : (pinVal ? { settingsPinHash: await sha256Hex(pinVal) } : {});
  await api.setConfig({
    ...pinPatch,
    captureOnly: $('setCaptureOnly').checked,
    pages: {
      overview: $('setPageOverview').checked,
      stock: $('setPageStock').checked,
      history: $('setPageHistory').checked,
      returns: $('setPageReturns').checked,
      recovery: $('setPageRecovery').checked,
      profit: $('setPageProfit').checked,
      wholesale: $('setPageWholesale').checked,
      cost: $('setPageCost').checked,
      ship: $('setPageShip').checked,
      walmart: $('setPageWalmart').checked,
    },
    ups: readUpsSettings(),
    walmart: { clientId: $('setWmId').value.trim(), clientSecret: $('setWmSecret').value.trim() },
    web: { enabled: $('setWebOn').checked },
    server: { enabled: $('setSrvOn').checked },
    receiving: { webhookUrl: $('setRecvWebhook').value.trim() },
    returnsSync: { station: $('setRetSyncStation').value.trim().toUpperCase() },
    lowStock: { webhookUrl: $('setLowWebhook').value.trim() },
    txnUrlTemplates: { walmart: $('setRcTxnUrl').value.trim() },
    recovery: {
      email: $('setRcEmail').value.trim(), webhookUrl: $('setRcWebhook').value.trim(),
    },
    linnworks: {
      applicationId: $('setAppId').value.trim(),
      applicationSecret: $('setAppSecret').value.trim(),
      token: $('setToken').value.trim(),
      locationId: sel.value,
      locationName: sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '',
    },
    dryRun: $('setDryRun').checked,
    wmMissed: { enabled: $('setWmMissed').checked },
    carrierServices: carrierServicesPatch(),
    shipCutoff: /^\d{1,2}:\d{2}$/.test($('setShipCutoff').value.trim()) ? $('setShipCutoff').value.trim() : '16:00',
    stockRouting: {
      enabled: $('setRouting').checked,
      fallbackLocationId: $('setFallbackLoc').value,
      fallbackLocationName: $('setFallbackLoc').selectedOptions[0] ? $('setFallbackLoc').selectedOptions[0].textContent : '',
    },
    reorder: {
      suggest: $('setReorderSuggest').checked,
      auto: $('setReorderAuto').checked,
      leadTimeDays: Math.max(1, parseInt($('setLeadDays').value, 10) || 7),
      coverDays: Math.max(1, parseInt($('setCoverDays').value, 10) || 21),
      buyMinWeek: Math.max(0, Number($('setBuyMinWeek').value) || 0),
      peakName: $('setPeakName').value.trim() || 'Black Friday',
      peakStart: /^\d{2}-\d{2}$/.test($('setPeakStart').value.trim()) ? $('setPeakStart').value.trim() : '11-20',
      peakEnd: /^\d{2}-\d{2}$/.test($('setPeakEnd').value.trim()) ? $('setPeakEnd').value.trim() : '11-30',
      peakMultiplier: Math.max(1, Number($('setPeakMult').value) || 10),
      buyExclude: $('setBuyExclude').value.trim(),
    },
    orderPatterns: textToPatterns($('setOrderPatterns').value, 'channel'),
    trackingPatterns: textToPatterns($('setTrackingPatterns').value, 'carrier'),
  });
  $('settingsDialog').close();
  await refresh();
  if (activePage === 'ship') enterShip();
  toast('Settings saved');
});

$('settingsCancel').addEventListener('click', () => $('settingsDialog').close());
$('settingsDialog').addEventListener('close', () => focusScan());

/* ---------- sync ---------- */

$('syncBtn').addEventListener('click', async () => {
  $('syncBtn').disabled = true;
  $('syncStatus').textContent = 'Syncing…';
  await api.runSync(); // results arrive via sync:done event
});

$('openCsvBtn').addEventListener('click', async () => {
  await api.openCsvFolder();
  focusScan();
});

function showSyncResults(summary) {
  const title = summary.error
    ? `Sync failed: ${summary.error}`
    : `${summary.dryRun ? 'Dry run: ' : ''}${summary.synced} processed, ${summary.failed} failed of ${summary.total}`;
  $('syncDialogTitle').textContent = title;
  const list = $('syncDialogList');
  // failures first - they are what needs reading; clean rows are a glance
  const details = (summary.details || []).slice().sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? 1 : -1));
  list.innerHTML = details.length === 0
    ? '<p class="dlg-note">Nothing to send. Rows are sent to Linnworks once they have a tracking number.</p>'
    : details.map(d => {
      const msg = d.message || '';
      const dropship = d.ok && /dropship/i.test(msg);
      const parked = d.ok && /parked/i.test(msg);
      // processed rows speak through chips; only failures and dry runs need prose
      const extra = (!d.ok || summary.dryRun) ? `<span class="sync-item-msg">${esc(msg)}</span>` : '';
      return `
      <div class="sync-item ${d.ok ? '' : 'is-fail'}">
        <span class="mono">${esc(d.orderNumber)}</span>
        <span class="history-status ${d.ok ? 'st-synced' : 'st-failed'}">${d.ok ? 'Processed' : 'Failed'}</span>
        ${dropship ? '<span class="history-status st-captured">Dropship</span>' : ''}
        ${parked ? '<span class="history-status st-pending">Was parked</span>' : ''}
        ${extra}
      </div>`;
    }).join('');
  $('syncDialog').showModal();
}

$('syncDialogClose').addEventListener('click', () => $('syncDialog').close());
$('syncDialog').addEventListener('close', () => focusScan());

/* ---------- page tabs: Capture / Stock ---------- */

let activePage = 'capture';
let bootPageDone = false; // first state render hops to Overview once

/* ----- page fade on switch (the gliding pill was removed at owner request) ----- */
const PAGE_SECTIONS = { overview: 'overviewPage', capture: 'rowsRow', stock: 'stockPage', returns: 'returnsPage', recovery: 'recoveryPage', ship: 'shipPage', walmart: 'walmartPage' };
let showPageSettle = 0; // rapid tab flights only do heavy work where they land
function pageFadeIn(page) {
  const el = $(PAGE_SECTIONS[page] || 'rowsRow');
  if (!el) return;
  el.classList.remove('page-fadein');
  void el.offsetWidth; // restart the animation
  el.classList.add('page-fadein');
}

// everything in the chrome that depends on the active page, flipped on the
// click itself with what was last rendered (owner 2026-10-09: "the buttons
// like Process are delayed" — they used to wait for the 120ms settle and a
// full table render). The settle render then refreshes the counts in place.
function applyPageChrome() {
  if (!state) return;
  const cap = activePage === 'capture';
  $('dayCountBox').classList.toggle('invisible', !cap);
  $('undoFooterBtn').hidden = state.captureOnly || !cap;
  $('syncBtn').classList.toggle('invisible', !cap);
  $('dryRunChip').hidden = !cap || !state.dryRun;
  $('dueHeader').hidden = true;
  $('capHead').hidden = !cap;
  $('channelChips').hidden = !cap || !$('channelChips').innerHTML;
  $('clearFailedBtn').hidden = !cap || !(Number($('clearFailedBtn').dataset.n) > 0);
  $('findBar').hidden = !cap || (!capHist.on && !(Number($('clearFailedBtn').dataset.n) > 0));
  updateScanPanel();
}

function showPage(page) {
  if (page !== 'capture' && typeof os !== 'undefined' && os && !os.creating) osClose(); // the Ship drawer belongs to Orders
  const switching = activePage !== page;
  activePage = page;
  if (page !== 'capture') $('findBar').hidden = true;
  applyPageChrome();
  $('overviewPage').hidden = page !== 'overview';
  $('rowsRow').hidden = page !== 'capture';
  $('stockPage').hidden = page !== 'stock';
  $('shelfPage').hidden = page !== 'shelf';
  $('returnsPage').hidden = page !== 'returns';
  $('recoveryPage').hidden = page !== 'recovery';
  $('shipPage').hidden = page !== 'ship';
  $('walmartPage').hidden = page !== 'walmart';
  wlSiteSync(); // walmart.com is a native view: it leaves with the page
  $('tabOverview').classList.toggle('is-active', page === 'overview');
  $('tabCapture').classList.toggle('is-active', page === 'capture');
  $('tabStock').classList.toggle('is-active', page === 'stock');
  $('tabReturns').classList.toggle('is-active', page === 'returns' || page === 'shelf');
  $('tabRecovery').classList.toggle('is-active', page === 'recovery');
  $('tabShip').classList.toggle('is-active', page === 'ship');
  $('tabWalmart').classList.toggle('is-active', page === 'walmart');
  // the VISUAL switch is instant (pill, fade, hidden flags); each page's
  // heavy entry work — table renders, data refreshes — waits until the user
  // SETTLES here for a beat, so flying across tabs never stacks re-renders
  // (owner hit the lag rapid-clicking, 2026-08-14)
  clearTimeout(showPageSettle);
  // the settle waits for the beat AND for one painted frame, so the chrome
  // flipped above is on screen before the heavy entry work blocks the thread
  showPageSettle = setTimeout(() => requestAnimationFrame(() => setTimeout(() => {
    if (activePage !== page) return; // flew past this tab
    if (page === 'overview') {
      enterOverview();
    } else if (page === 'stock') {
      // a click-through (Overview SKU, Returns reminder) names the SKU to
      // land on; it goes into the search box BEFORE the grid draws
      const pre = stockPendingSearch;
      stockPendingSearch = '';
      $('stockSearch').value = pre;
      $('stockSearchClear').hidden = !pre;
      // every entry to the tab starts in the opening order: highest stock
      // first (owner 2026-11-12: "on startup, I always want stock to
      // initially be highest stock to lowest"; this replaces the natural
      // SKU order of 2026-11-10 as the opening order). A header click
      // still sorts for a look; it just never outlives the visit. The All
      // view keeps New above Open Box / Used / Scrap whatever is sorted.
      if (switching) stockSort = stockSortDefault();
      loadStockViews();
      loadStock().then(() => {
        // the load takes a beat: never yank focus from a field the user has
        // meanwhile started typing in (a pad edit fed the search bar once)
        const ae = document.activeElement;
        if (activePage === 'stock' && (!ae || ae === document.body)) $('stockSearch').focus();
      });
    } else if (page === 'shelf') {
      enterShelf();
    } else if (page === 'ship') {
      enterShip();
    } else if (page === 'walmart') {
      wlEnter();
    } else if (page === 'returns') {
      applySheetWidth($('retMain'), 'retSheetWidth');
      enterReturns();
    } else if (page === 'recovery') {
      enterRecovery();
    } else {
      focusScan();
    }
    // the capture list re-renders on arrival (counts, due chips); the other
    // pages only need the chrome, which is already in place
    if (state) { if (page === 'capture') render(); else applyPageChrome(); }
  }, 0)), switching ? 120 : 0);
  if (bReady) applyBrowserPane(); // the pane only exists on the Capture page
  if (switching) pageFadeIn(page);
}

$('tabCapture').addEventListener('click', () => showPage('capture'));
$('tabStock').addEventListener('click', () => showPage('stock'));
// the Recovery tab asks for the Settings PIN once per session (owner
// 2026-10-20: one PIN for both, kept only in this computer's settings);
// unlocking either one unlocks the other
$('tabRecovery').addEventListener('click', async () => {
  if (settingsUnlocked) { showPage('recovery'); return; }
  const cfg = await api.getConfig();
  if (!cfg.settingsPinHash) { showPage('recovery'); return; }
  $('rcCodeInput').value = '';
  $('rcCodeError').hidden = true;
  $('rcCodeDlg').showModal();
  $('rcCodeInput').focus();
});
$('rcCodeCancel').addEventListener('click', () => $('rcCodeDlg').close());
$('rcCodeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const cfg = await api.getConfig();
  const hash = await sha256Hex($('rcCodeInput').value.trim());
  if (hash !== (cfg.settingsPinHash || '')) {
    $('rcCodeError').hidden = false;
    $('rcCodeInput').value = '';
    $('rcCodeInput').focus();
    return;
  }
  settingsUnlocked = true;
  $('rcCodeDlg').close();
  showPage('recovery');
});
$('tabShip').addEventListener('click', () => showPage('ship'));
$('tabWalmart').addEventListener('click', () => showPage('walmart'));
// Returns is a dropdown (Returns log | Shelf): first click lands on the log
// as always; the caret — or a click while already on either page — opens the
// in-app menu (a <dialog>, so the native marketplace pane yields while it is
// open exactly like every other dialog — replaced the native popup, owner
// 2026-09-12 "make it a dropdown")
$('tabReturns').addEventListener('click', (e) => {
  const wantMenu = e.target.closest('.tab-caret') || activePage === 'returns' || activePage === 'shelf';
  if (!wantMenu) { showPage('returns'); return; }
  const dlg = $('returnsMenuDlg');
  const shelfOn = !!(state && state.pages && state.pages.stock);
  for (const b of dlg.querySelectorAll('.tab-menu-item')) {
    b.hidden = b.dataset.page === 'shelf' && !shelfOn;
    b.classList.toggle('is-current', activePage === b.dataset.page);
  }
  dlg.showModal();
  // anchor under the tab, clamped so a narrow window never clips the menu
  const r = $('tabReturns').getBoundingClientRect();
  dlg.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - dlg.offsetWidth - 8)))}px`;
  dlg.style.top = `${Math.round(r.bottom + 4)}px`;
});
// a click on an item picks it; a click on the backdrop (the dialog itself)
// dismisses; Esc closes natively
$('returnsMenuDlg').addEventListener('click', (e) => {
  const item = e.target.closest('.tab-menu-item');
  $('returnsMenuDlg').close();
  if (item) showPage(item.dataset.page);
});

/* ---------- page scale: the Overview grows with the window ---------- */
// Owner 2026-10-12: the Overview read "super condensed" on a 2000px
// monitor, and the size should follow the screen rather than be fixed. One
// number, --page-scale, zooms the page as a whole: 1 at 1280px and below
// (laptops keep the design's exact measurements), 1.18 at most. (Recovery
// used it too for a day; it now sits 1:1 like Capture, owner's call.)
// (owner 2026-10-12, second pass: 1.35 on the wide monitor was "very
// large" — the curve now tops out at the 1.18 first approved, reached
// around 2150px, and grows more slowly before it)
function pageScale() {
  // owner 2026-10-28: "apply the same scale from Recovery for the rest" —
  // every page sits 1:1 now; the var stays so nothing downstream breaks
  return 1;
}
function applyPageScale() {
  document.documentElement.style.setProperty('--page-scale', pageScale().toFixed(3));
}
applyPageScale();
let pageScaleTimer = 0;
window.addEventListener('resize', () => { clearTimeout(pageScaleTimer); pageScaleTimer = setTimeout(applyPageScale, 80); });

/* ---------- Recovery: Walmart payment periods vs the Returns log ---------- */
// docs/recovery/SPEC.md §13 — two screens in one page. Reconcile: drop a
// Seller Center → Payments report, the three buckets of the period and a
// tabbed table. Not received: where the refund money went, the Today card,
// and the tracker with its status sentences and row actions. Every status
// is derived in the main process on each load; this side only draws.
const rc = {
  data: null, run: null, runId: null, sub: 'import', bucket: 'notReceived', tab: 'todo', type: '', q: '', listSort: null, reconcileSort: null, pickFor: 'profit',
  scope: 'cycle', month: '', summary: null, busy: false, menuPo: null, pendingImport: null, seq: 0, awaitRecv: false,
  profit: null, profitScope: 'cycle', profitMonth: '', profitTab: 'sku', profitGroup: 'lw', profitQ: '', profitSort: null, profitOpen: new Set(), profitOpenAll: new Set(), statements: null, stOpen: new Set(), rcFilters: {}, rcSortable: [], filterCol: '', filterDraft: {}, filterQ: '',
  year: '', profitYear: '',
  wfsId: null, wfs: null, wfsSort: null, wfsTab: 'sku', wfsShip: null,
  profitStack: (() => { try { return localStorage.getItem('rcProfitStack') === '1'; } catch { return false; } })(),
};
// the key a scope reads: the selected period, the chosen month or year
function rcScopeKey(scope, which) {
  if (scope === 'cycle') return rc.runId;
  if (scope === 'month') {
    const months = (rc.data && rc.data.months) || [];
    const cur = which === 'profit' ? rc.profitMonth : rc.month;
    const k = months.includes(cur) ? cur : (months[0] || '');
    if (which === 'profit') rc.profitMonth = k; else rc.month = k;
    return k;
  }
  if (scope === 'year') {
    const years = (rc.data && rc.data.years) || [];
    const cur = which === 'profit' ? rc.profitYear : rc.year;
    const k = years.includes(cur) ? cur : (years[0] || '');
    if (which === 'profit') rc.profitYear = k; else rc.year = k;
    return k;
  }
  return null;
}
// the picker under the switch: periods, months or years for the scope;
// idle (invisible, same height) for all time
const RC_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function rcFillPick(sel, scope, key) {
  let opts = [];
  if (scope === 'cycle') opts = ((rc.data && rc.data.runs) || []).map(r => [r.id, rcPeriodName(r.label)]);
  else if (scope === 'month') opts = ((rc.data && rc.data.months) || []).map(k => [k, `${RC_MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`]);
  else if (scope === 'year') opts = ((rc.data && rc.data.years) || []).map(y => [y, y]);
  sel.classList.toggle('is-idle', scope === 'all' || !opts.length);
  sel.innerHTML = opts.map(([v, label]) => `<option value="${esc(v)}" ${v === key ? 'selected' : ''}>${esc(label)}</option>`).join('');
}
const RC_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const rcMoney = (n) => '$' + Math.abs(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rcPlural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
// a period label for the screen: an en dash between the dates
const rcPeriodName = (label) => String(label || '').replace(' - ', ' – ');
// Profit tables sort on a header click (owner 2026-10-12: "click the column
// headers to filter by most to least"): numbers start biggest first, text
// A→Z; a second click flips; rows with no value sit last either way
function rcSortRows(rows, sort, defaultKey) {
  const key = (sort && sort.key) || defaultKey;
  const dir = sort ? sort.dir : -1;
  const val = (r) => r[key];
  const isText = rows.some(r => typeof val(r) === 'string');
  return rows.slice().sort((a, b) => {
    const x = val(a), y = val(b);
    const xn = x === null || x === undefined || x === '', yn = y === null || y === undefined || y === '';
    if (xn && yn) return 0; if (xn) return 1; if (yn) return -1;
    const c = isText ? String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }) : Number(x) - Number(y);
    return dir * c;
  });
}
const RC_FUNNEL = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>';
const rcSortTh = (sort, key, label, right, text, first, filter) => {
  const on = sort && sort.key === key;
  const arrow = on ? (sort.dir < 0 ? ' ▾' : ' ▴') : '';
  const fOn = filter && rc.rcFilters && rc.rcFilters[key] && rc.rcFilters[key].size || (filter && key === 'reasonText' && rc.rcFilters && rc.rcFilters.by && rc.rcFilters.by.size);
  const funnel = filter ? `<button type="button" class="rc-fl-btn ${fOn ? 'is-on' : ''}" data-rcfilter="${key}" title="Filter ${label.toLowerCase()}" aria-label="Filter ${label.toLowerCase()}">${RC_FUNNEL}</button>` : '';
  return `<th class="rc-th-sort ${right ? 'is-right' : ''} ${on ? 'is-on' : ''} ${filter ? 'rc-th-fl' : ''} ${fOn ? 'is-filtered' : ''}" data-rcsort="${key}" data-rctext="${text ? '1' : ''}" data-rcfirst="${first || ''}" title="Sort by ${label.toLowerCase()}">${label}${arrow}${funnel}</th>`;
};
// "Mon D" from an ISO stamp or a report MM/DD/YYYY date
function rcMonDay(v) {
  if (!v) return '';
  const s = String(v);
  let d = null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) d = new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  else { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) d = new Date(Number(m[3]), Number(m[1]) - 1, Number(m[2])); }
  return d && !isNaN(d.getTime()) ? `${RC_MON[d.getMonth()]} ${d.getDate()}` : '';
}
// "today at 8:40 AM" / "yesterday at 8:40 AM" / "Oct 3 at 8:40 AM"
function rcWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const day = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const yday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const when = day(d) === day(now) ? 'today' : day(d) === day(yday) ? 'yesterday' : `${RC_MON[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== now.getFullYear() ? `, ${d.getFullYear()}` : ''}`;
  return `${when} at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}
// the Item cell: the Walmart channel SKU as the line that reads, the
// product name under it (owner 2026-10-12)
const rcSkuCell = (sku, item, extra = '') => sku
  ? `<div class="rc-sku">${esc(sku)}</div><div class="rc-item-sub">${esc(item || '')}${extra}</div>`
  : `<div>${esc(item || '')}${extra}</div>`;
// the same on one line for the spreadsheet grids
const rcSkuLine = (sku, item) => sku
  ? `<span class="rc-sku">${esc(sku)}</span><span class="rc-sku-name">${esc(item || '')}</span>`
  : `<span>${esc(item || '')}</span>`;
const rcSentence = (t, strong) => t ? `<span class="rc-dot ${esc('is-' + (t.tone || 'grey'))}"></span><span class="rc-lead ${strong ? esc('is-' + t.tone) : ''}">${esc(t.lead)}</span>${t.clause ? `<span class="rc-clause"> — ${esc(t.clause)}</span>` : ''}` : '';
// the lead takes the tone colour only where the row shouts: red, the amber
// unpaid-cycles issue, a green approval (the design's calm rows stay plain)
const rcStrong = (t) => t && (t.tone === 'red' || (t.tone === 'amber' && /^Unpaid/.test(t.lead)) || (t.tone === 'green' && /^Approved/.test(t.lead)));

async function enterRecovery() { await rcLoad(); }

async function rcLoad() {
  const seq = ++rc.seq;
  const res = await api.recoveryState().catch(e => ({ ok: false, error: e.message }));
  if (seq !== rc.seq || activePage !== 'recovery') return;
  if (!res || !res.ok) { toast((res && res.error) || 'Could not load the Recovery page.', 5000); return; }
  rc.data = res;
  const runs = res.runs || [];
  if (!runs.some(r => r.id === rc.runId)) rc.runId = runs.length ? runs[0].id : null;
  rc.run = null;
  if (rc.runId) {
    const d = await api.recoveryRun(rc.runId).catch(() => null);
    if (seq !== rc.seq) return;
    rc.run = d && d.ok ? d.run : null;
  }
  if (rc.sub === 'profit') await rcLoadProfit(seq);
  if (rc.sub === 'wfs') await rcLoadWfs(seq);
  if (seq !== rc.seq) return;
  rcRender();
}

// Profit has its own tick under Settings › General (owner 2026-12-04: "a tick
// in the settings where I can turn off profit within the recovery tab").
// Unticked, the Profit screen leaves Recovery on this computer and its
// numbers leave the page with it; the main process refuses them too.
const rcProfitOn = () => !state || !state.pages || state.pages.profit !== false;
function rcProfitGate() {
  const on = rcProfitOn();
  $('rcSubProfit').hidden = !on;
  if (on) return;
  rc.profit = null; rc.statements = null;
  for (const id of ['rcProfitStrip', 'rcProfitTabs', 'rcProfitTable', 'rcStatement', 'rcProfitFoot']) $(id).innerHTML = '';
  if (rc.sub === 'profit') { rc.sub = 'import'; rcShowSub(); rcRender(); }
}

async function rcLoadProfit(seq = rc.seq) {
  if (!rc.data || !rcProfitOn()) return;
  const key = rcScopeKey(rc.profitScope, 'profit');
  if (rc.profitScope !== 'all' && !key) { rc.profit = null; return; }
  const p = await api.recoveryProfit(rc.profitScope, key).catch(() => null);
  if (seq !== rc.seq) return;
  rc.profit = p && p.ok ? p : null;
  const st = await api.recoveryStatements().catch(() => null);
  if (seq !== rc.seq) return;
  rc.statements = st && st.ok ? st.statements : null;
}
// the Expenses tab: the owner's own costs in this scope, newest first
function rcRenderExpenses() {
  const on = rc.profitTab === 'expenses';
  if (!on) return;
  const p = rc.profit; const list = (p && p.expenses && p.expenses.list) || [];
  const head = '<th class="rc-g">#</th><th>Date</th><th>Category</th><th>Note</th><th>SKU</th><th class="is-right">Amount</th><th>Entered by</th><th></th>';
  const body = list.length ? list.map((e, i) => `<tr>
      <td class="rc-g">${i + 1}</td>
      <td class="rc-mono rc-nowrap">${esc(rcMonDay(e.date))}${e.dateTo ? ` – ${esc(rcMonDay(e.dateTo))}` : ''}, ${esc(String(e.dateTo || e.date).slice(0, 4))}</td>
      <td>${esc(e.category)}</td>
      <td class="rc-muted">${esc(e.note || '')}</td>
      <td class="rc-mono">${esc(e.sku || '')}</td>
      <td class="is-right rc-mono rc-nowrap" title="${e.full != null && e.full !== e.amount ? `${rcMoney(e.full)} over ${e.days} days · ${e.daysIn} of them in this scope` : ''}">${rcMoney(e.amount)}${e.full != null && e.full !== e.amount ? ` <span class="rc-muted">of ${rcMoney(e.full)}</span>` : ''}</td>
      <td class="rc-muted">${esc([e.station, e.by].filter(Boolean).join(' · '))}</td>
      <td class="rc-actions rc-nowrap"><button type="button" class="rc-link" data-rcexpedit="${esc(e.id)}">Edit</button> <span class="rc-faint">·</span> <button type="button" class="rc-link" data-rcexpdel="${esc(e.id)}">Remove</button></td>
    </tr>`).join('') : '<tr class="rc-empty-row"><td colspan="8">No expenses in this scope. Add outside shipping labels, packaging, supplies and the like; they come off profit in the period they fall in.</td></tr>';
  rcKeepScroll($('rcProfitTable'), () => { $('rcProfitTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`; });
}
// the statement view: Walmart's sections, lines and totals, in Walmart's order
// the Statement tab: every imported statement as a row, newest first; click
// one and it drops down to Walmart's sections (owner 2026-10-13: "click on
// a statement and just have a dropdown with all the information")
function rcRenderStatement() {
  const box = $('rcStatement');
  const on = rc.profitTab === 'statement';
  box.hidden = !on; $('rcProfitTable').hidden = on;
  $('rcProfitTable').classList.toggle('is-expenses', rc.profitTab === 'expenses');
  if (!on) return;
  const list = (rc.statements || []).filter(st => st.hasLines);
  box.classList.toggle('has-list', list.length > 0);
  if (!list.length) { box.innerHTML = '<div class="rc-st-note">No statements yet — import a payment report on the Import screen. Periods imported before v1.32.33 fill in from their archived file; if one stays empty, import that period\'s file again.</div>'; return; }
  const money = (v) => `${v < 0 ? '−' : ''}${rcMoney(v)}`;
  const cell = (v) => v == null ? '<td class="is-right rc-mono rc-muted">—</td>' : `<td class="is-right rc-mono ${v < 0 ? 'is-neg' : ''}">${money(v)}</td>`;
  const section = (s) => `<section class="rc-st-sec">
    <h3 class="rc-st-h">${esc(s.name)}</h3>
    ${s.lines.map(l => `<div class="rc-st-row"><span class="rc-st-l">${esc(l.label)}${l.count > 1 ? ` <span class="rc-muted rc-small">· ${l.count} lines</span>` : ''}</span><span class="rc-st-v rc-mono ${l.amount < 0 ? 'is-neg' : ''}">${money(l.amount)}</span></div>`
      + (l.by || []).map(b => `<div class="rc-st-row rc-st-by ${/Customer Care/.test(b.label) ? 'is-care' : ''}"><span class="rc-st-l">${esc(b.label)} <span class="rc-muted rc-small">· ${b.count}</span></span><span class="rc-st-v rc-mono">${money(b.amount)}</span></div>`).join('')).join('')}
    <div class="rc-st-row is-total"><span class="rc-st-l">Total</span><span class="rc-st-v rc-mono ${s.total < 0 ? 'is-neg' : ''}">${money(s.total)}</span></div>
  </section>`;
  const paidSec = (st) => st.paid.length ? `<section class="rc-st-sec">
    <h3 class="rc-st-h">Paid to you</h3>
    ${st.paid.map(p => `<div class="rc-st-row"><span class="rc-st-l">${esc(p.date ? rcMonDay(p.date) + (String(p.date).slice(0, 4) ? `, ${String(p.date).slice(0, 4)}` : '') : 'Transfer')}</span><span class="rc-st-v rc-mono">${money(p.amount)}</span></div>`).join('')}
    <div class="rc-st-row is-total"><span class="rc-st-l">Total</span><span class="rc-st-v rc-mono">${money(st.paidTotal)}</span></div>
  </section>` : '';
  const sec = (st, name) => { const x = st.sections.find(z => z.name === name); return x ? x.total : null; };
  const rows = list.map((st, i) => {
    const open = rc.stOpen.has(st.id);
    const row = `<tr class="rc-st-tr ${open ? 'is-open' : ''}" data-rcst="${esc(st.id)}">
      <td class="rc-g rc-muted rc-mono">${i + 1}</td>
      <td><button type="button" class="rc-caret-btn ${open ? 'is-open' : ''}" aria-label="${open ? 'Close' : 'Open'} this statement"><span class="rc-caret"></span></button><span class="rc-st-name">${esc(rcPeriodName(st.label))}</span></td>
      ${cell(sec(st, 'Sales'))}${cell(sec(st, 'Refunds'))}${cell(sec(st, 'Fees'))}${cell(sec(st, 'Adjustments'))}${cell(st.activity)}${cell(st.payable)}${cell(st.paidTotal || null)}
    </tr>`;
    const detail = open ? `<tr class="rc-st-detail"><td class="rc-g"></td><td colspan="8"><div class="rc-st-grid">${st.sections.map(section).join('')}${paidSec(st)}</div></td></tr>` : '';
    return row + detail;
  }).join('');
  box.innerHTML = `<table class="rc-table rc-table-st"><thead><tr>
    <th class="rc-g">#</th><th>Statement</th><th class="is-right">Sales</th><th class="is-right">Refunds</th><th class="is-right">Fees</th><th class="is-right">Adjustments</th><th class="is-right">Activity</th><th class="is-right">Total payable</th><th class="is-right">Paid to you</th>
  </tr></thead><tbody>${rows}</tbody></table>`;
}
$('rcStatement').addEventListener('click', (e) => {
  const tr = e.target.closest('[data-rcst]');
  if (!tr || e.target.closest('a, button:not(.rc-caret-btn)')) return;
  const id = tr.dataset.rcst;
  if (rc.stOpen.has(id)) rc.stOpen.delete(id); else rc.stOpen.add(id);
  rcRenderStatement();
});

async function rcLoadSummary(seq = rc.seq) {
  if (!rc.data) return;
  const key = rcScopeKey(rc.scope, 'money');
  if (rc.scope !== 'all' && !key) { rc.summary = null; return; }
  const s = await api.recoverySummary(rc.scope, key).catch(() => null);
  if (seq !== rc.seq) return;
  rc.summary = s && s.ok ? s : null;
}

function rcRender() {
  if (!rc.data) return;
  const need = rc.data.today ? rc.data.today.needsAction : 0;
  $('rcNeedCount').textContent = String(need);
  $('rcNeedCount').hidden = !need;
  rcShowSub();
  $('rcExportBtn').hidden = rc.sub !== 'notreceived';
  rcRenderImport();
  rcRenderReconcile();
  rcRenderProfit();
  rcRenderWfs();
}

/* ----- Profit ----- */
const rcPct = (m) => (m == null ? '—' : `${m.toFixed(1)}%`);
// the scope control (owner 2026-10-12: "make the drop down better and in
// tune with the design"): one pill like the page tabs; the active segment
// names the chosen period / month / year and opens the picker
const RC_SCOPES = [['cycle', 'Period'], ['month', 'Month'], ['year', 'Year'], ['all', 'All time']];
function rcScopeOptions(scope) {
  if (scope === 'cycle') return ((rc.data && rc.data.runs) || []).map(r => [r.id, rcPeriodName(r.label)]);
  if (scope === 'month') return ((rc.data && rc.data.months) || []).map(k => [k, `${RC_MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`]);
  if (scope === 'year') return ((rc.data && rc.data.years) || []).map(y => [String(y), String(y)]);
  return [];
}
// the scope control never changes width (owner 2026-10-13: "this keeps
// shifting"): the segments keep their short names and the period, month or
// year in play sits in its own pill to the LEFT, where growing or shrinking
// moves nothing else
function rcRenderScopeSeg(el, scope, key) {
  const opts = rcScopeOptions(scope);
  const cur = opts.find(o => String(o[0]) === String(key));
  const more = opts.length > 1;
  const when = scope === 'all' ? 'Every period imported' : cur ? cur[1] : opts.length ? opts[0][1] : 'Nothing imported yet';
  el.innerHTML = `<button type="button" class="rc-when" data-rcwhen${more ? '' : ' disabled'} title="${more ? 'Pick another' : ''}">${esc(when)}${more ? '<span class="rc-seg-caret"></span>' : ''}</button>`
    + `<div class="rc-seg">${RC_SCOPES.map(([k, label]) => `<button type="button" data-rcscope="${k}" class="${k === scope ? 'is-on' : ''}">${esc(label)}</button>`).join('')}</div>`;
}
function rcProfitLines(g) {
  const lines = g.lines || [];
  const all = rc.profitOpenAll.has(g.sku);
  const refunds = lines.filter(l => l.refundUnits > 0);
  const sales = lines.filter(l => !(l.refundUnits > 0));
  const shown = all ? lines : [...refunds, ...sales.slice(0, 5)];
  const hidden = lines.length - shown.length;
  const row = (l) => `<tr class="rc-subrow">
      <td class="rc-g"></td>
      <td><button type="button" class="rc-po rc-po-btn rc-po-sm" data-rcpolink="${esc(l.po)}" title="Open this PO on Walmart">${esc(l.po)}</button><span class="rc-sub-date">${esc(rcMonDay(l.date))}</span></td>
      <td class="is-right rc-mono">${l.saleUnits || '—'}</td>
      <td class="is-right rc-mono">${l.refundUnits || '—'}</td>
      <td class="is-right rc-mono${l.notCounted ? ' rc-out' : ''}" colspan="3" title="${l.notCounted ? 'Walmart took this back, but it is left out of profit: the sale was before your first statement and the unit is back or pending' : ''}">${(l.net < 0 ? '−' : '') + rcMoney(l.net)}</td>
      <td colspan="3" title="${esc(l.situation)}"><span class="rc-dot is-${esc(l.tone || 'grey')}"></span>${esc(l.situation)}</td>
    </tr>`;
  return `<tr class="rc-subhead"><td class="rc-g"></td><td>PO #</td><td class="is-right">Units</td><td class="is-right">Refunded</td><td class="is-right" colspan="3">Walmart paid</td><td colspan="3">Situation</td></tr>`
    + shown.map(row).join('')
    + (hidden > 0 ? `<tr class="rc-subfoot"><td class="rc-g"></td><td colspan="9">… ${rcPlural(hidden, 'more order')} sold and kept · <button type="button" class="rc-link" data-rcshowall="${esc(g.sku)}">show all ${lines.length}</button></td></tr>` : '');
}
function rcRenderProfit() {
  if (rc.sub !== 'profit') return;
  const p = rc.profit;
  rcRenderScopeSeg($('rcProfitScope'), rc.profitScope, rcScopeKey(rc.profitScope, 'profit'));
  $('rcProfitStrip').hidden = !p;
  if (!p) {
    $('rcProfitStrip').innerHTML = '';
    $('rcProfitTabs').innerHTML = '';
    $('rcProfitTable').innerHTML = '';
    $('rcProfitFoot').textContent = 'Import a payment period on the Import screen to see its orders.';
    return;
  }
  const signed = (v) => (v < 0 ? '−' : '') + rcMoney(v);
  // against the period before this one (by period start), when one exists
  let delta = '';
  if (rc.profitScope === 'cycle') {
    const runs = rc.data.runs || []; const i = runs.findIndex(r => r.id === rc.runId);
    const prevRun = i >= 0 ? runs[i + 1] : null;
    const prev = prevRun ? (p.periods || []).find(x => x.id === prevRun.id) : null;
    if (prev && prev.hasOrders) { const d = (p.netProfit ?? p.profit) - prev.profit; delta = ` · ${d >= 0 ? '▲' : '▼'} ${rcMoney(d)} vs last period`; }
  }
  const cell = (label, v, sub, cls = '', tip = '') => `<div class="rc-cell ${cls}"${tip ? ` title="${esc(tip)}"` : ''}><div class="rc-label">${label}</div><div class="rc-cell-n">${v}</div><div class="rc-cell-sub">${esc(sub)}</div></div>`;
  const priced = p.gross > 0;
  const partly = priced && p.priced && p.priced.unpriced > 0;
  const costSub = [p.lostUnits ? `${p.lostUnits} lost ${p.lostUnits === 1 ? 'unit' : 'units'} costed` : '', p.atRisk && p.atRisk.units ? `${p.atRisk.units} pending, not costed` : '', p.recovered > 0 ? `${rcMoney(p.recovered)} paid back by insurance or a carrier` : ''].filter(Boolean).join(' · ') || `${p.unitsBack} back in stock · cost recovered`;
  $('rcProfitStrip').innerHTML = [
    cell('Goods sold', priced ? rcMoney(p.gross) : '—', priced
      ? (partly ? `avg ${rcMoney(p.avgPrice || 0)} · ${p.priced.orders} of ${p.priced.orders + p.priced.unpriced} orders priced — re-import the rest` : `${rcPlural(p.unitsSold, 'unit')} · avg ${rcMoney(p.avgPrice || 0)}`)
      : `${rcPlural(p.unitsSold, 'unit')} · no goods price in this import — import this one period's file again on the Import screen`),
    // the tie-out detail (refunds of pre-tracking sales left out, statement
    // lines on no order kept aside — audit guide §2) lives on hover; the
    // cell itself stays one line (owner 2026-10-14: "seems unnecessary")
    cell('Walmart paid', signed(p.payout), p.commissionPct != null ? `after ${rcPct(p.commissionPct)} commission, refunds and fees` : 'net of commission, refunds and fees', '',
      [p.heldOut && p.heldOut.amount > 0 ? `${rcMoney(p.heldOut.amount)} refunded on ${rcPlural(p.heldOut.orders, 'sale')} before your first statement is left out of profit while the units are back or pending` : '',
        p.other ? `${p.other < 0 ? '−' : ''}${rcMoney(p.other)} of statement lines on no order (storage, ads, adjustments) is kept aside` : ''].filter(Boolean).join('\n')),
    cell('Cost of goods', rcMoney(p.cogs), costSub),
    cell('At risk', rcMoney(p.atRisk ? p.atRisk.amount : 0), p.atRisk && p.atRisk.units ? `${rcPlural(p.atRisk.units, 'unit')} pending return · costed if the window closes` : 'no return pending'),
    cell('Expenses', rcMoney(p.expenses ? p.expenses.total : 0), p.expenses && p.expenses.count ? `${rcPlural(p.expenses.count, 'entry', 'entries')} · ${p.expenses.byCategory.slice(0, 2).map(c => `${c.category.toLowerCase()} ${rcMoney(c.amount)}`).join(' · ')}` : 'none in this scope · add on the Expenses tab'),
    cell('Profit', signed(p.netProfit ?? p.profit), `${p.margin != null ? rcPct(p.margin) + ' margin after expenses' : 'no costed order yet'}${delta}`, 'is-hi' + ((p.netProfit ?? p.profit) < 0 ? ' is-red' : '')),
    cell('No cost set', String(p.missing.skus), p.missing.skus ? `${p.missing.skus === 1 ? 'listing' : 'listings'} · ${rcMoney(p.missing.payout)} paid, left out of profit` : 'every listing is costed'),
  ].join('');

  rcRenderStatement();
  rcRenderExpenses();
  $('rcProfitSearchWrap').hidden = rc.profitTab === 'statement' || rc.profitTab === 'expenses';
  $('rcExpAddBtn').hidden = rc.profitTab !== 'expenses';
  $('rcProfitTabs').innerHTML = [['sku', 'By SKU', (p.groups || []).length], ['period', 'By period', p.periods.length], ['statement', 'Statement', (rc.statements || []).filter(st => st.hasLines).length], ['expenses', 'Expenses', p.expenses ? p.expenses.count : 0]].map(([k, label, n]) =>
    `<button type="button" class="rc-tab ${rc.profitTab === k ? 'is-active' : ''}" data-rcptab="${k}">${label} <span class="rc-tab-count">${n}</span></button>`).join('');
  $('rcProfitSearchWrap').hidden = rc.profitTab !== 'sku';
  $('rcProfitStackBtn').hidden = rc.profitTab !== 'sku';
  $('rcProfitStackBtn').classList.toggle('is-on', rc.profitStack);
  $('rcProfitStackBtn').setAttribute('aria-pressed', rc.profitStack ? 'true' : 'false');
  $('rcProfitTable').classList.toggle('is-periods', rc.profitTab === 'period');
  const money = (v, known = true) => (known ? `${v < 0 ? '−' : ''}${rcMoney(v)}` : '<span class="rc-nocost">no cost set</span>');
  if (rc.profitTab === 'sku') {
    const q = rc.profitQ.toLowerCase();
    const s = rc.profitSort;
    // always grouped by Linnworks SKU (owner 2026-10-14: "I want to have
    // only linnworks setting"); the Walmart listings sit under each group
    const byLw = true;
    // the search reads the Linnworks SKU, the product name, and every
    // Walmart (channel) SKU under the group
    const hit = (g) => !q || String(g.sku).toLowerCase().includes(q) || String(g.item).toLowerCase().includes(q);
    const groupHit = (x) => hit(x) || (x.listings || []).some(hit);
    const shown = (p.groups || []).filter(groupHit);
    let rows;
    if (rc.profitStack) {
      // Sort by SKU (owner 2026-10-16: "the condition is already in the
      // name… stacked in order", then "a button for sort by SKU"): every row
      // is its own; the SKUs go A→Z by their base name and each one's
      // conditions follow it, New, Open Box, Used, Scrap
      const famOf = new Map();
      (p.families || []).forEach((f) => (f.members || [f]).forEach((m, mi) => famOf.set(m.sku, { base: String(f.sku), mi })));
      const fam = (x) => famOf.get(x.sku) || { base: String(x.sku), mi: 0 };
      rows = shown.slice().sort((a, b) => fam(a).base.localeCompare(fam(b).base, undefined, { numeric: true, sensitivity: 'base' }) || fam(a).mi - fam(b).mi);
    } else rows = rcSortRows(shown, s, 'payout');
    const head = '<th class="rc-g">#</th>' + rcSortTh(s, 'sku', byLw ? 'Linnworks SKU' : 'SKU', false, true) + rcSortTh(s, 'unitsSold', 'Sold', true) + rcSortTh(s, 'unitsRefunded', 'Refunded', true)
      + rcSortTh(s, 'avgPrice', 'Avg price', true) + rcSortTh(s, 'commissionPct', 'Commission', true)
      + rcSortTh(s, 'payout', 'Walmart paid', true) + rcSortTh(s, 'unitCost', 'Unit cost', true) + rcSortTh(s, 'profit', 'Profit', true) + rcSortTh(s, 'margin', 'Margin', true);
    // "no cost set" is a button: type the cost right here (owner 2026-10-12)
    const costCell = (g) => g.costKnown ? rcMoney(g.unitCost) : `<button type="button" class="rc-nocost rc-cost-set" data-rccost="${esc(g.sku)}" title="Click to set this SKU's cost">no cost set</button>`;
    // a listing the channel map does not know, marked like Capture's ⚠
    // a drawn triangle, not the ⚠ glyph, so it sits dead centre in the circle (owner 2026-10-13)
    const warn = '<span class="rc-warn" title="Not linked to a Linnworks SKU. Link it under Stock › Actions › Mappings"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4Z"/><path d="M12 9.5v4.5"/><path d="M12 17.2h.01"/></svg></span>';
    const cells = (g) => `
      <td class="is-right">${g.unitsSold}</td>
      <td class="is-right rc-nowrap">${g.unitsRefunded}${g.unitsBack ? ` <span class="rc-muted">· ${g.unitsBack} back</span>` : ''}</td>
      <td class="is-right">${g.avgPrice == null ? '<span class="rc-faint">—</span>' : rcMoney(g.avgPrice)}</td>
      <td class="is-right">${g.commissionPct == null ? '<span class="rc-faint">—</span>' : rcPct(g.commissionPct)}</td>
      <td class="is-right" title="${g.heldOut > 0 ? `Leaves out ${rcMoney(g.heldOut)} refunded on sales before your first statement (units back or pending); Walmart's own figure is ${g.statementPayout < 0 ? '−' : ''}${rcMoney(g.statementPayout)}` : ''}">${money(g.payout)}${g.heldOut > 0 ? '<span class="rc-muted">*</span>' : ''}</td>
      <td class="is-right">${costCell(g)}</td>
      <td class="is-right ${g.costKnown && g.profit < 0 ? 'rc-neg' : ''}">${g.costKnown ? money(g.profit) : '<span class="rc-faint">—</span>'}</td>
      <td class="is-right rc-margin ${g.costKnown && g.margin != null ? (g.margin < 10 ? 'is-lo' : g.margin < 15 ? 'is-mid' : 'is-hi') : ''}" title="${g.costKnown && g.margin != null ? (g.margin < 10 ? 'Under 10% margin' : g.margin < 15 ? '10 to 15% margin' : '15% margin or better') : ''}">${g.costKnown && g.margin != null ? rcPct(g.margin) : '<span class="rc-faint">—</span>'}</td>`;
    const caret = (key, label) => `<button type="button" class="rc-caret-btn ${rc.profitOpen.has(key) ? 'is-open' : ''}" data-rctoggle="${esc(key)}" aria-label="${label}"><span class="rc-caret"></span></button>`;
    // a Walmart listing row: its own caret opens its POs
    const listing = (g, i, nested) => `<tr class="${nested ? 'rc-listing' : ''} ${rc.profitOpen.has(g.sku) ? 'is-open' : ''}">
      <td class="rc-g">${nested ? '' : i + 1}</td>
      <td class="rc-item" title="${esc(g.item || '')}">${caret(g.sku, "Show this SKU's POs")}<span class="rc-sku">${esc(g.sku)}</span>${!nested && !g.inv ? warn : ''}</td>${cells(g)}
    </tr>${rc.profitOpen.has(g.sku) ? rcProfitLines(g) : ''}`;
    const group = (x, i) => {
      const key = 'g:' + x.sku; const open = rc.profitOpen.has(key);
      // one listing needs no words; more get a small count pill (owner 2026-10-13: "compress it")
      const note = x.mapped ? (x.listings.length > 1 ? `<span class="rc-group-n" title="${x.listings.length} Walmart listings under this SKU">${x.listings.length}</span>` : '') : warn;
      return `<tr class="rc-group ${open ? 'is-open' : ''}">
      <td class="rc-g">${i + 1}</td>
      <td class="rc-item" title="${esc(x.item || '')}">${caret(key, 'Show its Walmart listings')}<span class="rc-sku">${esc(x.sku)}</span>${note}</td>${cells(x)}
    </tr>${open ? x.listings.filter(g => !q || hit(g) || hit(x)).map(g => listing(g, 0, true)).join('') : ''}`;
    };
    const body = rows.length ? rows.map((g, i) => (byLw ? group(g, i) : listing(g, i, false))).join('') : `<tr class="rc-empty-row"><td colspan="10">${q ? 'Nothing matches.' : 'No orders in this scope.'}</td></tr>`;
    rcKeepScroll($('rcProfitTable'), () => { $('rcProfitTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`; });
  } else if (rc.profitTab === 'period') {
    const s = rc.profitSort;
    const head = '<th class="rc-g">#</th>' + rcSortTh(s, 'label', 'Period', false, true) + rcSortTh(s, 'orders', 'Orders', true) + rcSortTh(s, 'units', 'Units', true)
      + rcSortTh(s, 'payout', 'Walmart paid', true) + rcSortTh(s, 'cogs', 'Cost of goods', true) + rcSortTh(s, 'profit', 'Profit', true) + rcSortTh(s, 'margin', 'Margin', true);
    const periods = s ? rcSortRows(p.periods, s, 'label') : p.periods;
    const body = periods.length ? periods.map((x, i) => `<tr>
      <td class="rc-g">${i + 1}</td>
      <td><div>${esc(rcPeriodName(x.label))}</div>${x.hasOrders ? [x.missingCount ? `${rcPlural(x.missingCount, 'order')} with no cost set` : '', x.priced === false ? 'no goods price in this import — import this one period\'s file again' : ''].filter(Boolean).map(t => `<div class="rc-item-sub">${t}</div>`).join('') : '<div class="rc-item-sub">no sales data in this import — import this one period\'s file again</div>'}</td>
      <td class="is-right">${x.orders}</td><td class="is-right">${x.units}</td>
      <td class="is-right">${money(x.payout)}</td><td class="is-right">${money(x.cogs)}</td>
      <td class="is-right ${x.profit < 0 ? 'rc-neg' : ''}">${money(x.profit)}</td><td class="is-right">${rcPct(x.margin)}</td>
    </tr>`).join('') : '<tr class="rc-empty-row"><td colspan="8">No periods imported yet.</td></tr>';
    rcKeepScroll($('rcProfitTable'), () => { $('rcProfitTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`; });
  }
  const foot = [];
  if (p.missing.orders) foot.push(`${rcPlural(p.missing.skus, 'listing')} ${p.missing.skus === 1 ? 'has' : 'have'} no cost yet (${rcPlural(p.missing.orders, 'order')}, ${rcMoney(p.missing.payout)} paid): click "no cost set" to type it, or set it in the Stock page's Cost column. ⚠ marks a listing that is not linked to a Linnworks SKU (Stock › Actions › Mappings).`);
  if (p.missingRuns && p.missingRuns.length) foot.push(`${rcPlural(p.missingRuns.length, 'period')} imported before Profit existed and ${p.missingRuns.length === 1 ? 'its' : 'their'} report file is not on this computer — re-import to include ${p.missingRuns.length === 1 ? 'its' : 'their'} sales: ${p.missingRuns.map(rcPeriodName).join(', ')}.`);
  if (!foot.length) foot.push('Every order in this scope has a cost. Costs live in the Stock page\'s Cost column.');
  $('rcProfitFoot').textContent = foot.join(' ');
}

/* ----- Reconcile ----- */
/* ----- Import: the periods' home ----- */
// the shared-folder readout on Import: every station's files for periods,
// marks and expenses with their line counts, what this desktop holds, and
// a button that reads every file from the top again
async function rcRenderSyncPanel() {
  const box = $('rcSyncPanel');
  const st = await api.recoverySyncStatus().catch(() => null);
  if (!st || !st.ok || !st.enabled) { box.hidden = true; return; }
  box.hidden = false;
  if (!st.enabled) { box.innerHTML = '<div class="rc-sync-h">Shared folder</div><div class="rc-sync-line rc-muted">Sync is off on this computer, so marks and periods made elsewhere do not reach it. Turn it on in Settings → Sync with the same folder as the other desktops.</div>'; return; }
  const when = (ms) => { if (!ms) return ''; const d = new Date(ms); return `${rcMonDay(d.toISOString())} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`; };
  const row = (label, list, unit) => `<div class="rc-sync-grp"><span class="rc-sync-k">${label}</span>${list.length ? list.map(f => `<span class="rc-sync-f ${f.own ? 'is-own' : ''} ${f.readable ? '' : 'is-bad'}" title="${esc(f.file)}">${esc(f.station)}${f.own ? ' (this computer)' : ''} · <b>${f.lines}</b> ${unit}${f.readable ? '' : ' · could not be read'}${f.mtime ? ` · ${esc(when(f.mtime))}` : ''}</span>`).join('') : '<span class="rc-muted">no files yet</span>'}</div>`;
  box.innerHTML = `<div class="rc-sync-h">Shared folder <span class="rc-muted rc-small">${esc(st.folder || '')}${st.folderOk ? '' : ' · not reachable right now'}</span><button type="button" class="rc-link" id="rcResyncBtn">Re-read every file</button></div>
    ${row('Periods', st.files.wmruns, 'events')}${row('Marks', st.files.wmmarks, 'lines')}${row('Expenses', st.files.wmexpenses, 'lines')}
    <div class="rc-sync-line rc-muted">This computer holds ${rcPlural(st.local.runs, 'period')}, ${rcPlural(st.local.marks, 'mark')} (${st.local.ownMarks} made here) and ${rcPlural(st.local.expenses, 'expense')}. A station's marks file should hold at least as many lines as the marks it made; if another desktop's file is missing or short, open Recovery on that desktop once so it rebuilds its file.</div>`;
  const btn = $('rcResyncBtn');
  if (btn) btn.onclick = async () => { btn.disabled = true; btn.textContent = 'Reading…'; await api.recoveryResync().catch(() => null); if (rc.data) await rcLoad(); await rcRenderSyncPanel(); toast('Shared folder read again'); };
}
function rcRenderImport() {
  const runs = rc.data.runs || [];
  $('rcPeriodCount').textContent = runs.length ? String(runs.length) : '';
  $('rcDropTitle').textContent = runs.length ? 'Drop the next period\'s CSV here — or several at once' : 'Drop a payment period CSV here — or several at once';
  $('rcImportHint').textContent = rc.data.logRows
    ? `Seller Center → Payments → the period's reconciliation report (CSV) · checked against ${Number(rc.data.logRows).toLocaleString()} returns in the log`
    : 'Log returns first — the Returns log is what each refund is checked against';
  const head = '<th class="rc-g">#</th><th>Period</th><th>Imported</th><th class="is-right">Refunds</th><th class="is-right">Received</th><th class="is-right">Not received</th><th class="is-right">WFS waiting</th><th class="is-right">Open today</th><th></th>';
  const body = runs.length ? runs.map((r, i) => {
    const c = r.counts || {};
    const b = (k) => (c[k] || { count: 0, total: 0 });
    const who = [r.station, r.by].filter(Boolean).join(' · ');
    return `<tr>
      <td class="rc-g">${i + 1}</td>
      <td><button type="button" class="rc-period-link" data-rcrun="${esc(r.id)}" title="Reconcile this period">${esc(rcPeriodName(r.label))}</button></td>
      <td class="rc-muted" title="${esc(who)}"><div>${esc(rcWhen(r.ranAt))}</div>${who ? `<div class="rc-item-sub">${esc(who)}</div>` : ''}</td>
      <td class="is-right rc-mono">${r.totalRefunds}</td>
      <td class="is-right rc-mono">${b('received').count} <span class="rc-muted">· ${rcMoney(b('received').total)}</span></td>
      <td class="is-right rc-mono">${b('notReceived').count} <span class="rc-muted">· ${rcMoney(b('notReceived').total)}</span></td>
      <td class="is-right rc-mono">${b('wfsWaiting').count} <span class="rc-muted">· ${rcMoney(b('wfsWaiting').total)}</span></td>
      <td class="is-right rc-mono ${r.open ? 'rc-neg' : 'rc-faint'}">${r.open || 'clear'}</td>
      <td class="rc-period-actions"><button type="button" class="rc-link is-danger" data-rcremove="${esc(r.id)}">Remove</button></td>
    </tr>`;
  }).join('') : '<tr class="rc-empty-row"><td colspan="9">No period imported yet.</td></tr>';
  $('rcPeriodsTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`;
}

/* ----- WFS Inventory (owner 2026-10-15): the barebones table ----- */
// Walmart's Inventory Reconciliation report, one row per SKU (fulfillment
// centers added together), beside the units the WFS Shipments log sent in
// the report's days. Only the columns the file has are shown.
const RC_WFS_GROUPS = [
  { cls: 'rc-b-start', label: 'Start', cols: [['start', 'On hand', '@start']] },
  { cls: 'rc-b-in', label: 'Sent in', cols: [['shipped', 'Shipped', ''], ['recv', 'Received', '']] },
  { cls: 'rc-b-sold', label: 'Sales', cols: [['sold', 'Sold', ''], ['cret', 'Customer returns', '']] },
  { cls: 'rc-b-mid', label: 'In between', cols: [['lost', 'Lost', '', 'out'], ['found', 'Found', '', 'in'], ['dmg', 'Damaged', '', 'out'], ['removed', 'Removed', '', 'out'], ['rts', 'Returned to you', ''], ['moved', 'Moved', ''], ['other', 'Other', '']] },
  { cls: 'rc-b-end', label: 'Left', cols: [['end', 'At WFS', '@end']] },
];
// the reports newest first; the one in play stays picked across loads
function rcWfsPickId() {
  const reps = (rc.data && rc.data.wfsReports) || [];
  if (!reps.some(r => r.id === rc.wfsId)) rc.wfsId = reps.length ? reps[0].id : null;
  return rc.wfsId;
}
async function rcLoadWfs(seq = rc.seq) {
  const sh = await api.recoveryWfsShipments().catch(e => ({ ok: false, error: e.message }));
  if (seq !== rc.seq) return;
  rc.wfsShip = sh && sh.ok ? sh.shipments || [] : [];
  const id = rcWfsPickId();
  if (!id) { rc.wfs = null; return; }
  const res = await api.recoveryWfsInventory(id).catch(e => ({ ok: false, error: e.message }));
  if (seq !== rc.seq) return;
  rc.wfs = res && res.ok ? res : null;
  if (res && !res.ok) toast(res.error || 'Could not load that WFS report.', 4000);
}
const rcWfsNum = (n) => (Number(n) || 0).toLocaleString('en-US');
// shipments logged to WFS: not received yet (oldest first) or received
const RC_WFS_AMBER = 20; const RC_WFS_RED = 30; // days since the shipment was logged
const rcWfsDays = (iso) => {
  const t = new Date(iso); if (isNaN(t.getTime())) return null;
  const a = new Date(t.getFullYear(), t.getMonth(), t.getDate()); const n = new Date();
  return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - a) / 86400000);
};
const rcWfsPendingList = () => (rc.wfsShip || []).filter(s => !s.received_at).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const rcWfsReceivedList = () => (rc.wfsShip || []).filter(s => s.received_at).sort((a, b) => String(b.received_at).localeCompare(String(a.received_at))).slice(0, 200);
function rcRenderWfsTabs() {
  const pend = rcWfsPendingList();
  const late = pend.filter(s => (rcWfsDays(s.created_at) || 0) >= RC_WFS_AMBER).length;
  const tabs = [['sku', 'Units by SKU', ''], ['pending', 'Not received', pend.length ? `<span class="rc-tab-count ${late ? 'is-red' : ''}" title="${late} at ${RC_WFS_AMBER}+ days">${pend.length}</span>` : ''], ['received', 'Received', '']];
  $('rcWfsTabs').innerHTML = tabs.map(([k, label, n]) => `<button type="button" class="rc-tab ${rc.wfsTab === k ? 'is-active' : ''}" data-rcwfstab="${k}">${label}${n ? ` ${n}` : ''}</button>`).join('');
}
function rcWfsItemsCell(items) {
  return (items || []).map(i => `<div class="rc-wfs-line"><span class="rc-sku">${esc(i.channelSku || i.sku || '')}</span><span class="rc-wfs-qty">×${Number(i.qty) || 0}</span></div>`).join('');
}
function rcRenderWfsShipments() {
  const pending = rc.wfsTab === 'pending';
  const list = pending ? rcWfsPendingList() : rcWfsReceivedList();
  const units = (s) => (s.items || []).reduce((a, i) => a + (Number(i.qty) || 0), 0);
  const head = pending
    ? '<th class="rc-g">#</th><th>Shipped</th><th class="is-right">Days</th><th>Items</th><th class="is-right">Units</th><th>Note</th><th>Logged on</th><th></th>'
    : '<th class="rc-g">#</th><th>Shipped</th><th>Received</th><th class="is-right">Days</th><th>Items</th><th class="is-right">Units</th><th>Note</th><th>Logged on</th><th></th>';
  const body = list.length ? list.map((s, i) => {
    const days = pending ? rcWfsDays(s.created_at) : rcWfsDays(s.created_at) - rcWfsDays(s.received_at);
    const tone = pending && days >= RC_WFS_RED ? 'is-30' : pending && days >= RC_WFS_AMBER ? 'is-20' : '';
    const tip = pending ? `${days} days since this shipment was logged` : `Received ${days} days after it was logged`;
    return `<tr data-rcwfsrow="${esc(s.key)}">
      <td class="rc-g">${i + 1}</td>
      <td class="rc-wfs-date">${esc(rcMonDay(s.created_at))}<span class="rc-muted"> ${esc(new Date(s.created_at).getFullYear() !== new Date().getFullYear() ? String(new Date(s.created_at).getFullYear()) : '')}</span></td>
      ${pending ? '' : `<td class="rc-wfs-date">${esc(rcMonDay(s.received_at))}</td>`}
      <td class="rc-wfs-age ${tone}" title="${esc(tip)}">${days == null ? '—' : days}</td>
      <td class="rc-wfs-items">${rcWfsItemsCell(s.items)}</td>
      <td class="rc-wfs-units">${units(s)}</td>
      <td class="rc-wfs-note" title="${esc(s.note || '')}">${esc(s.note || '')}</td>
      <td class="rc-wfs-st">${esc(s.station || '')}</td>
      <td class="rc-wfs-act">${pending
    ? `<button type="button" class="rc-btn rc-btn-outline rc-btn-navy rc-btn-row" data-rcwfsrecv="${esc(s.key)}">Mark received</button>`
    : `<button type="button" class="rc-link" data-rcwfsunrecv="${esc(s.key)}" title="Put it back on Not received">Undo</button>`}</td>
    </tr>`;
  }).join('') : `<tr class="rc-empty-row"><td colspan="9">${pending ? 'Every logged shipment is marked received.' : 'No shipment is marked received yet.'}</td></tr>`;
  $('rcWfsTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`;
  $('rcWfsFoot').innerHTML = '';
  $('rcWfsFoot').hidden = true;
}
function rcRenderWfs() {
  if (rc.sub !== 'wfs' || !rc.data) return;
  rcRenderWfsTabs();
  const reps = rc.data.wfsReports || [];
  const onSku = rc.wfsTab === 'sku';
  $('rcWfsTable').classList.toggle('rc-table-wfsship', !onSku);
  $('rcWfsH').textContent = onSku ? 'WFS units by SKU' : rc.wfsTab === 'pending' ? 'Shipments to WFS not received' : 'Shipments to WFS received';
  $('rcWfsDrop').hidden = !onSku || reps.length > 0;
  if (!onSku) $('rcWfsProgress').hidden = true;
  $('rcWfsTools').hidden = !onSku || !reps.length;
  if (!onSku) { rcRenderWfsShipments(); return; }
  const cur = reps.find(r => r.id === rc.wfsId);
  $('rcWfsWhenLabel').textContent = cur ? rcPeriodName(cur.label) : '';
  const d = rc.wfs;
  if (!reps.length || !d) {
    $('rcWfsTable').innerHTML = `<tbody><tr class="rc-empty-row"><td>${reps.length ? 'Loading…' : 'No WFS report imported yet.'}</td></tr></tbody>`;
    $('rcWfsFoot').innerHTML = '';
    $('rcWfsFoot').hidden = true;
    return;
  }
  const rep = d.report;
  const has = (k) => (k === 'shipped' ? d.dated : rep.fields.includes(k));
  const at = (iso) => (iso ? rcMonDay(iso) : '');
  const groups = RC_WFS_GROUPS.map(g => ({ ...g, cols: g.cols.filter(c => has(c[0])) })).filter(g => g.cols.length);
  const cols = groups.flatMap(g => g.cols.map((c, i) => ({ key: c[0], head: c[1], src: c[2] === '@start' ? at(rep.start) : c[2] === '@end' ? at(rep.end) : c[2], tone: c[3] || '', cls: g.cls, edge: i === 0 })));
  const flat = d.rows.map(r => ({ ...r, ...r.q, shipped: r.shipped, sku: r.sku || '' }));
  const rows = rc.wfsSort ? rcSortRows(flat, rc.wfsSort, 'sku') : flat;
  const short = (r) => d.dated && r.inReport && has('recv') && r.shipped > 0 && r.shipped !== (Number(r.recv) || 0);
  const cell = (c, r) => {
    if (c.key !== 'shipped' && r && !r.inReport) return `<td class="${c.cls}${c.edge ? ' rc-wfs-edge' : ''} rc-wfs-zero">–</td>`;
    const n = r ? Number(r[c.key]) || 0 : Number(d.totals[c.key]) || 0;
    const cls = [c.cls, c.edge ? 'rc-wfs-edge' : '', c.key === 'end' ? 'rc-wfs-end' : '',
      n === 0 && c.key !== 'end' ? 'rc-wfs-zero' : c.tone === 'out' ? 'rc-wfs-out' : c.tone === 'in' ? 'rc-wfs-in' : '',
      r && c.key === 'recv' && short(r) ? 'rc-wfs-short' : ''].filter(Boolean).join(' ');
    const tip = r && c.key === 'recv' && short(r) ? ` title="Shipped ${r.shipped} in these days, Walmart received ${rcWfsNum(r.recv)}"` : '';
    return `<td class="${cls}"${tip}>${n === 0 && c.key !== 'end' ? '–' : rcWfsNum(n)}</td>`;
  };
  const sortTh = (c) => {
    const on = rc.wfsSort && rc.wfsSort.key === c.key;
    const arrow = on ? (rc.wfsSort.dir < 0 ? ' ▾' : ' ▴') : '';
    return `<th class="is-right rc-th-sort ${on ? 'is-on' : ''} ${c.cls}${c.edge ? ' rc-wfs-edge' : ''}" data-rcwfssort="${c.key}" title="Sort by ${esc(c.head.toLowerCase())}">${esc(c.head)}${arrow}${c.src ? `<span class="rc-wfs-src">${esc(c.src)}</span>` : ''}</th>`;
  };
  const skuOn = rc.wfsSort && rc.wfsSort.key === 'sku';
  const head = `<thead>
    <tr class="rc-wfs-grp"><th class="rc-g"></th><th></th>${groups.map(g => `<th colspan="${g.cols.length}" class="${g.cls} rc-wfs-edge">${esc(g.label)}${g.hint ? `<span class="rc-wfs-hint">${esc(g.hint)}</span>` : ''}</th>`).join('')}</tr>
    <tr class="rc-wfs-col"><th class="rc-g">#</th><th class="rc-th-sort ${skuOn ? 'is-on' : ''}" data-rcwfssort="sku" title="Sort by SKU">Item${skuOn ? (rc.wfsSort.dir < 0 ? ' ▾' : ' ▴') : ''}</th>${cols.map(sortTh).join('')}</tr>
  </thead>`;
  const body = rows.length ? rows.map((r, i) => {
    const sub = !r.inReport ? 'not in Walmart\'s report' : `${r.name || ''}${r.fcs && r.fcs.length > 1 ? ` · ${r.fcs.length} FCs` : ''}`;
    return `<tr data-rcwfsrow="${esc(r.key)}"><td class="rc-g">${i + 1}</td><td class="rc-wfs-item">${rcSkuCell(r.sku || r.gtin, sub)}</td>${cols.map(c => cell(c, r)).join('')}</tr>`;
  }).join('') : `<tr class="rc-empty-row"><td colspan="${cols.length + 2}">The report has no items.</td></tr>`;
  const foot = `<tfoot><tr><td class="rc-g"></td><td class="rc-wfs-item">Total · ${rcPlural(d.rows.length, 'SKU')}</td>${cols.map(c => cell(c, null)).join('')}</tr></tfoot>`;
  $('rcWfsTable').innerHTML = head + `<tbody>${body}</tbody>` + foot;
  const notes = [];
  if (d.dated && has('recv') && d.rows.some(short)) notes.push('<span class="rc-wfs-key"><i></i>Received differs from shipped</span>');
  if (!d.dated) notes.push('<span>This report has no dates, so Shipped is not counted.</span>');
  if (rep.unknown && rep.unknown.length) notes.push(`<span>Columns in the file not shown: ${esc(rep.unknown.join(', '))}</span>`);
  $('rcWfsFoot').hidden = !notes.length;
  $('rcWfsFoot').innerHTML = notes.join('');
}
function rcWfsProgress(text, state) {
  const el = $('rcWfsProgress');
  el.textContent = text || '';
  el.hidden = !text;
  el.className = `rc-progress${state ? ` is-${state}` : ''}`;
}
// a dropped CSV that is the inventory report and not a payment period
function rcLooksWfs(text) {
  const first = String(text || '').replace(/^﻿/, '').split(/\r?\n/, 1)[0].toLowerCase().replace(/[^a-z0-9,]/g, '');
  if (/transactiontype/.test(first)) return false;
  return /(starting|beginning|ending)(quantity|qty)/.test(first) || (/lost/.test(first) && /found/.test(first) && /received/.test(first));
}
// one file or several: each in turn; a report for days already imported
// asks once before it is replaced
async function rcWfsImportFiles(files) {
  const list = (files || []).filter(f => f && f.name);
  if (!list.length) return;
  const done = []; const failed = []; const again = [];
  let lastId = null; let unknown = [];
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (!/\.csv$/i.test(f.name)) { failed.push(`${f.name}: not a CSV`); continue; }
    rcWfsProgress(list.length > 1 ? `Importing ${i + 1} of ${list.length} — ${f.name}…` : `Reading ${f.name}…`);
    const res = await api.recoveryWfsImport(f.name, f.text, false).catch(e => ({ ok: false, error: e.message }));
    if (res && res.ok) { done.push(rcPeriodName(res.label)); lastId = res.id; unknown = unknown.concat(res.unknown || []); }
    else if (res && res.alreadyImported) again.push({ ...f, label: res.label });
    else failed.push(`${f.name}: ${(res && res.error) || 'did not import'}`);
  }
  if (again.length) {
    const ok = await rcConfirm({ title: `Replace ${rcPlural(again.length, 'WFS report')} already imported?`, body: `${again.map(a => rcPeriodName(a.label)).join(', ')}. Each is swapped for the file you picked.`, ok: 'Replace', danger: false });
    for (const f of ok ? again : []) {
      const res = await api.recoveryWfsImport(f.name, f.text, true).catch(e => ({ ok: false, error: e.message }));
      if (res && res.ok) { done.push(rcPeriodName(res.label)); lastId = res.id; unknown = unknown.concat(res.unknown || []); }
      else failed.push(`${f.name}: ${(res && res.error) || 'did not import'}`);
    }
  }
  const parts = [];
  if (done.length) parts.push(`${rcPlural(done.length, 'WFS report')} imported (${done.join(', ')})`);
  if (failed.length) parts.push(failed.join('; '));
  if (unknown.length) parts.push(`columns not shown: ${[...new Set(unknown)].join(', ')}`);
  rcWfsProgress(parts.join(' · ') || 'Nothing imported.', failed.length && !done.length ? 'fail' : 'done');
  if (lastId) { rc.wfsId = lastId; rc.wfs = null; rc.sub = 'wfs'; rc.wfsTab = 'sku'; }
  await rcLoad();
}
async function rcWfsReadFiles(files) {
  const out = [];
  for (const f of files) { try { out.push({ name: f.name, text: await f.text() }); } catch (e) { out.push({ name: f.name, text: '', readError: e.message }); } }
  return out;
}

/* ----- Reconcile: the countdown cell (owner 2026-10-12, "design A") -----
   Days left in the window as a plain number; the cell shades like Excel
   conditional formatting: white at 30+, paler to darker yellow under 30,
   red at 0 and below (the number goes negative once the window has passed). */
function rcDaysLeft(it) {
  // the engine stops counting once a case is open or the PO is marked lost;
  // the timer still runs from the refund date so every row has a number
  let d = it.daysLeft;
  if (d == null && it.daysOld != null) d = it.isWfs ? (it.daysOld < 90 ? 90 - it.daysOld : 135 - it.daysOld) : 45 - it.daysOld;
  return d == null || !Number.isFinite(Number(d)) ? null : Number(d);
}
// the Walmart paid tab: what Walmart paid on the PO and when, and the gap
// that is still lost (a UPS claim or a case can still chase it)
function rcPaidCells(it) {
  const paid = Number(it.settlementSeen) || 0; const gap = Number(it.lostAmount) || 0;
  const when = it.settlementDate ? ` <span class="rc-muted">· ${esc(rcMonDay(it.settlementDate))}</span>` : '';
  const kind = it.settlementKind ? ` <span class="rc-muted">· ${esc(it.settlementKind)}</span>` : '';
  return `<td class="rc-mono is-right rc-paid-cell" title="${esc(it.status === 'reimbursed_pending' ? 'Marked as pending reimbursement' : `Walmart paid ${rcMoney(paid)} on this PO`)}">${it.status === 'reimbursed_pending' ? '<span class="rc-muted">pending</span>' : rcMoney(paid)}${when}${kind}</td>
    <td class="rc-mono is-right ${gap > 0 ? 'rc-neg' : 'rc-muted'}">${gap > 0 ? rcMoney(gap) : '—'}</td>`;
}
function rcDaysCell(it) {
  const n = rcDaysLeft(it);
  if (n == null) return '<td class="rc-mono is-right rc-days rc-muted" title="No refund date to count from">—</td>';
  const tier = n <= 0 ? 'is-t0' : n <= 7 ? 'is-t1' : n <= 14 ? 'is-t2' : n <= 29 ? 'is-t3' : '';
  const win = it.wfsWaiting ? 'Walmart pays back by day 90' : it.isWfs ? 'WFS: file within 135 days of the refund' : 'Seller: dispute within 45 days of the refund';
  const tip = n > 0 ? `${n} days left · ${win}` : n === 0 ? `Last day · ${win}` : `Window passed ${-n} days ago · ${win}`;
  return `<td class="rc-mono is-right rc-days ${tier}" title="${esc(tip)}">${n}</td>`;
}

// highlighted rows, per computer (localStorage): the POs being worked on
const rcHl = new Set((() => { try { return JSON.parse(localStorage.getItem('rcHighlight') || '[]'); } catch { return []; } })());
function rcHlClear(pos) {
  let changed = false;
  for (const po of pos || []) if (rcHl.delete(po)) changed = true;
  if (changed) { try { localStorage.setItem('rcHighlight', JSON.stringify([...rcHl])); } catch { /* private mode */ } }
}
// a click anywhere off the rows (owner 2026-10-14: "if I click off
// somewhere else, it stops highlighting") clears every highlight; a click
// inside a row, a menu or a dialog leaves them
function rcHlClearAll() {
  if (!rcHl.size) return;
  rcHl.clear();
  try { localStorage.setItem('rcHighlight', '[]'); } catch { /* private mode */ }
  for (const tr of document.querySelectorAll('#rcBucketTable tr.is-hl')) tr.classList.remove('is-hl');
}
document.addEventListener('click', (e) => {
  if (activePage !== 'recovery' || !rcHl.size) return;
  if (!(e.target instanceof Element)) return;
  if (e.target.closest('tr[data-rcrow], dialog, .rc-menu, .tab-menu, button, a, input, select, textarea, label')) return;
  rcHlClearAll();
});
function rcHlToggle(po) {
  if (!po) return;
  if (rcHl.has(po)) rcHl.delete(po); else rcHl.add(po);
  try { localStorage.setItem('rcHighlight', JSON.stringify([...rcHl])); } catch { /* private mode */ }
  for (const tr of $('rcBucketTable').querySelectorAll(`tr[data-rcrow="${CSS.escape(po)}"]`)) tr.classList.toggle('is-hl', rcHl.has(po));
}
// who issued the refund, one word after the reason (owner 2026-10-13, design
// A): the customer in grey, the seller in navy, Customer Care in amber
function rcIssuerWord(it) {
  const d = String(it.refundedBy || '').trim().toLowerCase();
  if (!d) return '';
  const [word, cls] = /customer care/.test(d) ? ['Customer Care', 'is-care'] : /seller/.test(d) ? ['Seller', 'is-seller'] : /return refund|customer/.test(d) ? ['Customer', 'is-customer'] : [String(it.refundedBy).trim(), 'is-customer'];
  return ` <span class="rc-by ${cls}">· ${esc(word)}</span>`;
}
const RC_FLAG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3h1.5v18H5zM7.5 4h10.2l-2.6 4 2.6 4H7.5z"/></svg>';
function rcDaysSince(iso) {
  if (!iso) return null;
  const t = Date.parse(iso); if (!Number.isFinite(t)) return null;
  const a = new Date(t); const b = new Date();
  const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((day(b) - day(a)) / 86400000));
}
// the case card under the flag (owner 2026-10-13: "when you click on the
// flag, will it tell you the case"): when, by which station, the ID, and
// the ways out — open it on Walmart, change the ID, close the case
function rcOpenCasePop(po, anchor) {
  const it = rcItem(po); if (!it || !it.caseOpened) return;
  const d = rcDaysSince(it.caseOpenedAt);
  const age = d == null ? '' : d === 0 ? 'opened today' : `${d} ${d === 1 ? 'day' : 'days'} ago`;
  const who = it.station ? ` · from ${esc(it.station)}` : '';
  const dlg = $('rcCasePop');
  rc.casePo = po;
  dlg.innerHTML = `<div class="rc-cp-h"><span class="rc-cp-flag">${RC_FLAG}</span>Case on PO <span class="rc-mono">${esc(po)}</span></div>
    <div class="rc-cp-line">Opened <b>${esc(rcMonDay(it.caseOpenedAt) || '—')}</b>${age ? ` · ${age}` : ''}${who}</div>
    <div class="rc-cp-line">Case ID: ${it.caseId ? `<span class="rc-mono rc-cp-id">${esc(it.caseId)}</span> <button type="button" class="rc-link" data-rccp="copy">copy</button>` : '<span class="rc-muted">none yet</span> <button type="button" class="rc-link" data-rccp="caseId">add it</button>'}</div>
    ${it.sku ? `<div class="rc-cp-line rc-muted">${esc(it.sku)}${it.amount ? ` · ${rcMoney(it.amount)} refunded` : ''}${it.lostAmount ? ` · ${rcMoney(it.lostAmount)} still lost` : ''}</div>` : ''}
    <div class="tab-menu-sep"></div>
    ${it.caseId ? '<button class="tab-menu-item" data-rccp="open">Open the case on Walmart</button>' : ''}
    <button class="tab-menu-item" data-rccp="caseId">${it.caseId ? 'Change the case ID' : 'Add the case ID'}</button>
    <button class="tab-menu-item" data-rccp="undoCase">Case closed · take the flag off</button>`;
  dlg.showModal();
  const r = anchor.getBoundingClientRect();
  rcAnchor(dlg, r);
  dlg.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - dlg.offsetWidth - 8)))}px`; // hangs from the flag's left edge
}
$('rcCasePop').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-rccp]');
  if (!b) { if (e.target === e.currentTarget) $('rcCasePop').close(); return; }
  const act = b.dataset.rccp; const po = rc.casePo; const it = rcItem(po);
  $('rcCasePop').close();
  if (!it) return;
  if (act === 'copy') { try { await navigator.clipboard.writeText(it.caseId || ''); toast('Case ID copied'); } catch { toast('Could not copy.'); } return; }
  if (act === 'open') { const r = await api.openOrderPage(it.caseId, 'walmart', 'case').catch(() => null); if (!r || !r.ok) toast((r && r.error) || 'Could not open the case.', 4000); return; }
  if (act === 'undoCase') { await rcMark(po, 'undoCase', {}); return; }
  rcDoAction(po, act);
});

/* ----- Reconcile column filters (owner 2026-10-13: "a clickable filter for
   each column"): a funnel in every header opens a tick-list of that column's
   values with counts; the picks stack across columns, show as chips under
   the tabs, and clear when the tab changes ----- */
const RC_FILTER_LABELS = { po: 'PO #', type: 'Type', sku: 'Item', units: 'Units', refundTs: 'Refunded', amount: 'Net refund', left: 'Days left', paid: 'Walmart paid', gap: 'Still lost', reasonText: 'Reason', by: 'Issued by', markText: 'Mark' };
const RC_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const rcMoneyBand = (v) => { const n = Number(v) || 0; return n < 100 ? ['a', 'Under $100'] : n < 250 ? ['b', '$100 – $250'] : n < 500 ? ['c', '$250 – $500'] : n < 1000 ? ['d', '$500 – $1,000'] : ['e', 'Over $1,000']; };
const rcIssuerKey = (it) => { const d = String(it.refundedBy || '').toLowerCase(); return !d ? ['', '—'] : /customer care/.test(d) ? ['care', 'Customer Care'] : /seller/.test(d) ? ['seller', 'Seller'] : ['customer', 'Customer']; };
// each column's filter value for a row: [key, label]
function rcFilterValue(col, r) {
  switch (col) {
    case 'po': return [r.po, r.po];
    case 'type': return [r.type || '', r.type || '—'];
    case 'sku': return [r.sku || r.item || '', r.sku || r.item || '—'];
    case 'units': return [String(r.units), String(r.units)];
    case 'refundTs': { if (r.refundTs == null) return ['', '—']; const d = new Date(r.refundTs); return [`${d.getFullYear()}-${d.getMonth()}`, `${RC_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`]; }
    case 'amount': return rcMoneyBand(r.amount);
    case 'paid': return r.paid > 0 ? rcMoneyBand(r.paid) : ['0', 'Pending'];
    case 'gap': return r.gap > 0 ? rcMoneyBand(r.gap) : ['0', 'Nothing lost'];
    case 'left': { const n = r.left; return n == null ? ['', '—'] : n <= 0 ? ['0', 'Window passed'] : n <= 7 ? ['1', 'This week (1–7)'] : n <= 14 ? ['2', '8–14 days'] : n <= 29 ? ['3', '15–29 days'] : ['4', '30 days or more']; }
    case 'reasonText': { const t = String(r.reasonText || '').toLowerCase(); return [t, t ? t.replace(/^./, c => c.toUpperCase()) : '—']; }
    case 'by': return rcIssuerKey(r);
    case 'markText': return [r.markText, r.markText];
    default: return ['', ''];
  }
}
const rcFilterCols = (list) => Object.keys(rc.rcFilters || {}).filter(c => rc.rcFilters[c] && rc.rcFilters[c].size);
function rcApplyFilters(list, except) {
  const cols = rcFilterCols().filter(c => c !== except);
  if (!cols.length) return list;
  return list.filter(r => cols.every(c => rc.rcFilters[c].has(rcFilterValue(c, r)[0])));
}
const rcFilterOrder = (col) => col === 'left' || col === 'amount' || col === 'paid' || col === 'gap' || col === 'units' ? ((a, b) => (col === 'units' ? Number(a.key) - Number(b.key) : String(a.key).localeCompare(String(b.key)))) : col === 'refundTs' ? ((a, b) => b.ts - a.ts) : ((a, b) => b.n - a.n || a.label.localeCompare(b.label));
// the values of one column over the rows the OTHER filters leave, with counts
function rcFilterOptions(col) {
  const m = new Map();
  for (const r of rcApplyFilters(rc.rcSortable || [], col)) {
    const [k, label] = rcFilterValue(col, r);
    const g = m.get(k) || { key: k, label, n: 0, ts: col === 'refundTs' ? (r.refundTs || 0) : 0 };
    g.n++; m.set(k, g);
  }
  return [...m.values()].sort(rcFilterOrder(col));
}
function rcOpenFilter(col, anchor) {
  rc.filterCol = col;
  rc.filterDraft = { [col]: new Set(rc.rcFilters[col] || []) };
  if (col === 'reasonText') rc.filterDraft.by = new Set(rc.rcFilters.by || []);
  rc.filterQ = '';
  const dlg = $('rcFilterDlg');
  rcPaintFilter();
  dlg.showModal();
  const r = anchor.getBoundingClientRect();
  rcAnchor(dlg, r);
  dlg.querySelector('input[type="search"]')?.focus();
}
function rcPaintFilter() {
  const dlg = $('rcFilterDlg'); const col = rc.filterCol;
  const q = rc.filterQ.toLowerCase();
  const section = (c, title) => {
    const opts = rcFilterOptions(c).filter(o => !q || o.label.toLowerCase().includes(q));
    const sel = rc.filterDraft[c];
    return `<div class="rc-fl-h">${title}</div>` + (opts.length ? opts.map(o => `<label class="rc-fl-opt ${sel.has(o.key) ? 'is-on' : ''}"><input type="checkbox" data-rcflcol="${c}" data-rcflkey="${esc(o.key)}" ${sel.has(o.key) ? 'checked' : ''}> <span class="rc-fl-lab">${esc(o.label)}</span><span class="rc-fl-n">${o.n}</span></label>`).join('') : '<div class="rc-fl-none">Nothing matches</div>');
  };
  const many = rcFilterOptions(col).length > 8 || col === 'po' || col === 'sku';
  dlg.innerHTML = `${many ? `<input type="search" class="rc-fl-search" placeholder="Search…" value="${esc(rc.filterQ)}" aria-label="Search values">` : ''}
    <div class="rc-fl-list">${section(col, RC_FILTER_LABELS[col] || col)}${col === 'reasonText' ? `<div class="rc-fl-sep"></div>${section('by', 'Issued by')}` : ''}</div>
    <div class="rc-fl-foot"><button type="button" class="rc-link" data-rcflact="clear">Clear</button><button type="button" class="rc-fl-ok" data-rcflact="done">Done</button></div>`;
}
$('rcFilterDlg').addEventListener('input', (e) => {
  if (e.target.matches('.rc-fl-search')) { rc.filterQ = e.target.value; const at = e.target.selectionStart; rcPaintFilter(); const i = $('rcFilterDlg').querySelector('.rc-fl-search'); if (i) { i.focus(); try { i.setSelectionRange(at, at); } catch { /* fine */ } } }
});
$('rcFilterDlg').addEventListener('change', (e) => {
  const cb = e.target.closest('[data-rcflcol]');
  if (!cb) return;
  const set = rc.filterDraft[cb.dataset.rcflcol];
  if (cb.checked) set.add(cb.dataset.rcflkey); else set.delete(cb.dataset.rcflkey);
  cb.closest('.rc-fl-opt').classList.toggle('is-on', cb.checked);
});
$('rcFilterDlg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rcflact]');
  if (!b) { if (e.target === e.currentTarget) $('rcFilterDlg').close(); return; }
  if (b.dataset.rcflact === 'clear') { for (const c of Object.keys(rc.filterDraft)) rc.filterDraft[c] = new Set(); }
  for (const c of Object.keys(rc.filterDraft)) { if (rc.filterDraft[c].size) rc.rcFilters[c] = rc.filterDraft[c]; else delete rc.rcFilters[c]; }
  $('rcFilterDlg').close();
  rcRenderReconcile();
});
function rcRenderFilterBar(shown, total) {
  const bar = $('rcFilterBar');
  const cols = rcFilterCols();
  bar.hidden = !cols.length;
  if (!cols.length) { bar.innerHTML = ''; return; }
  const chips = cols.map(c => { const keys = [...rc.rcFilters[c]]; const labels = keys.map(k => { const o = rcFilterOptions(c).find(x => x.key === k); return o ? o.label : k; }); const text = labels.length > 2 ? `${labels.slice(0, 2).join(', ')} +${labels.length - 2}` : labels.join(', '); return `<span class="rc-fl-chip">${esc(RC_FILTER_LABELS[c] || c)}: ${esc(text)}<button type="button" data-rcflx="${c}" aria-label="Remove this filter">×</button></span>`; }).join('');
  bar.innerHTML = `<span class="rc-fl-bar-l">Filtered</span>${chips}<button type="button" class="rc-link" data-rcflx="*">Clear all</button><span class="rc-fl-bar-n">${shown} of ${total} rows</span>`;
}
$('rcFilterBar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rcflx]');
  if (!b) return;
  if (b.dataset.rcflx === '*') rc.rcFilters = {}; else { delete rc.rcFilters[b.dataset.rcflx]; if (b.dataset.rcflx === 'reasonText') delete rc.rcFilters.by; }
  rcRenderReconcile();
});

/* ----- Reconcile: one period's result ----- */
function rcRenderReconcile() {
  const items = rc.data.items || [];
  // not back yet, nothing settled, nothing parked
  const open = items.filter(it => it.status === 'outstanding' && !it.adjustment);
  const pending = open.filter(it => it.wfsWaiting);              // WFS inside its 90 days
  const notReceived = open.filter(it => !it.wfsWaiting);          // seller, and WFS past day 90
  // the two marks (owner 2026-10-12): received before the Returns log, never shipped
  // …and Loss (owner 2026-10-13: "perhaps in the marked column"): the cost is charged on Profit
  const marked = items.filter(it => (it.status === 'received' && it.receivedManual) || it.status === 'never_shipped' || it.status === 'loss');
  // Walmart paid something on the PO — a claim, a dispute, a reversal — in
  // full or in part (owner 2026-10-13: a lost-in-transit PO with a partial
  // payout was nowhere on Reconcile; the gap can still go to UPS or a case)
  const paid = items.filter(it => it.status === 'reimbursed' || it.status === 'reimbursed_pending');
  if (!['notReceived', 'wfsPending', 'marked', 'paid'].includes(rc.bucket) || (rc.bucket === 'marked' && !marked.length) || (rc.bucket === 'paid' && !paid.length)) rc.bucket = 'notReceived';
  const tabs = [['notReceived', 'Not received', notReceived.length], ['wfsPending', 'WFS pending', pending.length], ...(paid.length ? [['paid', 'Walmart paid', paid.length]] : []), ...(marked.length ? [['marked', 'Marked', marked.length]] : [])];
  $('rcBucketTabs').innerHTML = tabs.map(([k, label, n]) =>
    `<button type="button" class="rc-tab ${rc.bucket === k ? 'is-active' : ''}" data-rcbucket="${k}">${label} <span class="rc-tab-count ${rc.bucket === k && k === 'notReceived' && n ? 'is-red' : ''}">${n}</span></button>`).join('');
  const isMarked = rc.bucket === 'marked';
  const isPaid = rc.bucket === 'paid';
  // every header sorts (owner 2026-10-12: "clickable column headers, not
  // buttons"); untouched, the open tabs run soonest-to-file first and the
  // Marked tab newest refund first
  const so = rc.reconcileSort || (isMarked ? { key: 'refundTs', dir: -1 } : isPaid ? { key: 'gap', dir: -1 } : { key: 'left', dir: 1 });
  const sortable = (isMarked ? marked : isPaid ? paid : (rc.bucket === 'wfsPending' ? pending : notReceived)).map(it => ({ ...it,
    left: rcDaysLeft(it), units: Number(it.qty) || 1, amount: Number(it.amount) || 0,
    refundTs: Number.isFinite(Date.parse(it.refundDate)) ? Date.parse(it.refundDate) : null,
    paid: Number(it.settlementSeen) || 0, gap: Number(it.lostAmount) || 0,
    reasonText: String(it.reason || ''), markText: it.status === 'never_shipped' ? 'Never shipped' : it.status === 'loss' ? 'Loss' : 'Received' }));
  rc.rcSortable = sortable;
  const rows = rcSortRows(rcApplyFilters(sortable), so, 'left');
  rcRenderFilterBar(rows.length, sortable.length);
  const fTh = (key, label, right, text, first) => rcSortTh(so, key, label, right, text, first, true);
  const head = '<th class="rc-g">#</th>' + fTh('po', 'PO #', false, true) + fTh('type', 'Type', false, true) + fTh('sku', 'Item', false, true)
    + fTh('units', 'Units', true, false, 1) + fTh('refundTs', 'Refunded', false) + fTh('amount', 'Net refund', true)
    + (isMarked ? '' : isPaid ? fTh('paid', 'Walmart paid', true) + fTh('gap', 'Still lost', true) : fTh('left', 'Days left', true, false, 1))
    // Marked shows the reason too (owner 2026-11-12: "just like Not received")
    + fTh('reasonText', 'Reason', false, true) + (isMarked ? fTh('markText', 'Mark', false, true) : '') + '<th></th>';
  const markCell = (it) => {
    const never = it.status === 'never_shipped'; const loss = it.status === 'loss';
    const paidBack = loss && (Number(it.settlementSeen) || 0) > 0 ? `Walmart paid ${rcMoney(it.settlementSeen)} · ${rcMoney(it.lostAmount || 0)} lost` : '';
    const who = [it.station, it.receivedOn ? `came back ${rcMonDay(it.receivedOn)}` : '', rcMonDay(loss ? it.writtenOffAt : never ? it.neverShippedAt : it.receivedManualAt), paidBack, loss ? 'cost charged on Profit' : ''].filter(Boolean).join(' · ');
    const label = loss ? 'Loss' : never ? 'Never shipped' : 'Received';
    return { html: `<span class="rc-mark-chip ${loss ? 'is-loss' : never ? 'is-never' : 'is-recv'}">${label}</span> <span class="rc-muted rc-small">${esc(who)}</span>`, title: [label, who].filter(Boolean).join(' · ') };
  };
  // an open case (owner 2026-10-13, design B): a navy bar on the row's edge,
  // a flag by the PO that opens the case card, the case's age after the reason
  const caseAge = (it) => { const d = rcDaysSince(it.caseOpenedAt); return d == null ? '' : d === 0 ? 'today' : `${d}d`; };
  const flag = (it) => it.caseOpened ? `<button type="button" class="rc-flag" data-rccase="${esc(it.po)}" title="${esc(`Case opened ${rcMonDay(it.caseOpenedAt)}${it.caseId ? ` · #${it.caseId}` : ''} · click for the case`)}" aria-label="Case details">${RC_FLAG}</button>` : '';
  const caseSub = (it) => it.caseOpened ? ` <span class="rc-case-sub">· case ${caseAge(it)}</span>` : '';
  const body = rows.length ? rows.map((it, i) => `<tr data-rcrow="${esc(it.po)}" class="${rcHl.has(it.po) ? 'is-hl' : ''} ${it.caseOpened ? 'is-case' : ''}">
      <td class="rc-g">${i + 1}</td>
      <td><button type="button" class="rc-po rc-po-btn" data-rcpolink="${esc(it.po)}" title="Open this PO on Walmart">${esc(it.po)}</button>${flag(it)}</td>
      <td class="rc-type ${it.type === 'WFS' ? 'is-wfs' : ''}">${esc(it.type)}</td>
      <td title="${esc(it.item || '')}">${rcSkuLine(it.sku, it.item)}</td>
      <td class="rc-mono is-right">${Number(it.qty) || 1}</td>
      <td><span class="rc-mono">${esc(rcMonDay(it.refundDate))}</span>${it.daysOld != null ? ` <span class="rc-muted">· ${it.daysOld} days ago</span>` : ''}</td>
      <td class="rc-mono is-right">${rcMoney(it.amount)}</td>
      ${isMarked ? '' : isPaid ? rcPaidCells(it) : rcDaysCell(it)}
      <td class="rc-muted" title="${esc([String(it.reason || ''), it.refundedBy ? `refunded by: ${it.refundedBy}` : ''].filter(Boolean).join(' · '))}">${esc(String(it.reason || '').toLowerCase().replace(/^./, ch => ch.toUpperCase())) + rcIssuerWord(it) + caseSub(it)}</td>
      ${isMarked ? (m => `<td title="${esc(m.title)}">${m.html}</td>`)(markCell(it)) : ''}
      <td class="rc-actions"><button type="button" class="rc-more" data-rcmenu="${esc(it.po)}" aria-label="More" title="More">⋯</button></td>
    </tr>`).join('') : `<tr class="rc-empty-row"><td colspan="11">${items.length ? (rc.bucket === 'wfsPending' ? 'No WFS refund is inside its 90-day window.' : 'Everything has come back.') : 'Nothing imported yet — import a payment period on the Import screen.'}</td></tr>`;
  $('rcBucketTable').classList.toggle('is-marked', isMarked);
  $('rcBucketTable').classList.toggle('is-paid', isPaid);
  rcKeepScroll($('rcBucketTable'), () => { $('rcBucketTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`; });
}
function rcRenderBucket() { rcRenderReconcile(); }

// a proportional bar: each segment's flex is its dollars (CSSOM, not an
// inline attribute, so the CSP is happy); nothing at all draws an empty track
function rcBar(el, segs) {
  const live = segs.filter(([, v]) => Number(v) > 0);
  el.innerHTML = live.map(([tone]) => `<div class="rc-seg ${tone}"></div>`).join('');
  [...el.children].forEach((d, i) => { d.style.flex = String(Math.round(live[i][1] * 100) / 100); });
}

/* ----- Not received: the money bar, the Today card, the list ----- */
function rcRenderSummary() {
  const s = rc.summary;
  rcRenderScopeSeg($('rcScope'), rc.scope, rcScopeKey(rc.scope, 'money'));
  const strip = $('rcMoneyStrip');
  if (!s) {
    strip.innerHTML = `<div class="rc-cell"><div class="rc-label">Refunded</div><div class="rc-cell-n">$0.00</div><div class="rc-cell-sub">${rc.scope === 'cycle' ? 'no period imported' : 'nothing in this scope'}</div></div>`;
    return;
  }
  const t = rc.data.today || { toFile: { count: 0 }, waiting: { count: 0 }, cases: { count: 0 } };
  const scopeLabel = rc.scope === 'cycle' ? rcPeriodName(s.label).replace(/, \d{4}$/, '') : s.label;
  const cell = (label, v, sub, cls = '', extra = '') => `<div class="rc-cell ${cls}"><div class="rc-label">${label}</div><div class="rc-cell-n">${v}</div><div class="rc-cell-sub">${esc(sub)}</div>${extra}</div>`;
  strip.innerHTML = [
    cell('Refunded', rcMoney(s.returns), `${rcPlural(s.returnsCount || 0, 'refund')} · ${scopeLabel}`, '', '<div class="rc-bar" id="rcMoneyBar"></div>'),
    cell('Came back', rcMoney(s.received), 'back in the Returns log', 'is-navy'),
    cell('Walmart paid back', rcMoney(s.reimbursed), s.disputeWins ? `${rcPlural(s.disputeWinsCount || 0, 'dispute win')} · ${rcMoney(s.disputeWins)}` : 'payouts and dispute wins'),
    cell('Waiting on WFS', rcMoney(s.pendingWfs), 'Walmart pays back by day 90', 'is-amber'),
    cell('Being chased', rcMoney(s.pendingSeller), `today: ${rcPlural(t.cases.count, 'open case')} · ${t.toFile.count} to file now`),
    cell('Lost', rcMoney(s.loss), s.loss > 0 ? 'write-offs and partial payouts' : 'nothing lost', 'is-lost'),
  ].join('');
  const segs = [['is-navy', s.received], ['is-blue', s.reimbursed], ['is-amber', s.pendingWfs], ['is-pale', s.pendingSeller], ['is-red', s.loss]];
  if (s.adjustments) segs.push(['is-grey', s.adjustments]);
  rcBar($('rcMoneyBar'), segs);
}

// the chips of the Walmart app: All is the un-actioned to-do, WFS and
// Seller narrow it, then the states. Loss lists every item carrying lost
// dollars (write-offs, partial gaps, lost-after-delivery), so the money
// story's "lost" figure can be seen row by row (owner 2026-10-12).
const RC_TABS = [['todo', 'All'], ['wfs', 'WFS'], ['seller', 'Seller'], ['cases', 'Open cases'], ['adjustments', 'Partial adjustments'], ['lost', 'Loss'], ['reimbursed', 'Reimbursed']];
function rcInTab(it, tab) {
  if (tab === 'todo') return it.tab === 'todo';
  if (tab === 'wfs') return it.tab === 'todo' && it.type === 'WFS';
  if (tab === 'seller') return it.tab === 'todo' && it.type !== 'WFS';
  if (tab === 'lost') return it.tab === 'lost' || (it.lostAmount || 0) > 0;
  return it.tab === tab;
}
function rcMatches(it) {
  // a search looks across every chip (owner 2026-10-12: a PO typed under
  // Seller came back "Nothing matches" because it sat under Reimbursed)
  if (!rc.q) return rcInTab(it, rc.tab);
  const q = rc.q.toLowerCase();
  return [it.po, it.sku, it.item, it.caseId, it.note].some(v => String(v || '').toLowerCase().includes(q));
}
function rcRenderList() {
  const items = rc.data.items || [];
  $('rcListTabs').innerHTML = RC_TABS.map(([k, label]) => {
    const n = items.filter(it => rcInTab(it, k)).length;
    return `<button type="button" class="rc-chip ${rc.tab === k ? 'is-on' : ''}" data-rctab="${k}">${label}<span class="rc-chip-n">(${n})</span></button>`;
  }).join('');
  // sort keys per column (owner 2026-10-12: "pressing PO# in Loss, greatest
  // to least"); the engine's order stands until a header is clicked
  const so = rc.listSort;
  const keyed = items.filter(rcMatches).map(it => ({ ...it,
    _date: it.daysOld == null ? null : -it.daysOld, _paid: it.settlementSeen, _lost: it.lostAmount || null,
    _action: it.short ? it.short.action : '', _deadline: it.short ? it.short.deadlineAt : null, _reason: it.reason || '' }));
  const rows = so ? rcSortRows(keyed, so, 'po') : keyed;
  const head = '<th class="rc-g">#</th>' + rcSortTh(so, 'po', 'PO #', false, true) + rcSortTh(so, 'type', 'Type', false, true) + rcSortTh(so, 'sku', 'SKU', false, true)
    + rcSortTh(so, '_reason', 'Reason', false, true) + rcSortTh(so, '_date', 'Refunded', false) + rcSortTh(so, 'amount', 'Amount', true)
    + rcSortTh(so, '_paid', 'Paid back', true) + rcSortTh(so, '_lost', 'Lost', true) + rcSortTh(so, '_action', 'Action', false, true) + rcSortTh(so, '_deadline', 'Deadline', true, true) + '<th></th>';
  let body;
  if (rows.length) {
    body = rows.map((it, i) => {
      const sh = it.short || { action: it.status, tone: 'grey', deadlineText: '—', tooltip: '' };
      const paid = it.settlementSeen != null ? `<span class="rc-paid">${rcMoney(it.settlementSeen)}</span>` : '<span class="rc-faint">—</span>';
      const lost = it.lostAmount ? `<span class="rc-neg rc-lead">${rcMoney(it.lostAmount)}</span>` : '<span class="rc-faint">—</span>';
      const note = it.note ? `<button type="button" class="rc-note-btn" title="${esc(it.note)}" data-rcact="note" data-rcpo="${esc(it.po)}">Note</button>` : '';
      const prim = rcPrimary(it);
      const caseTip = it.caseOpened ? (it.caseId ? `case ${it.caseId}` : 'case open · no case ID') : '';
      const reason = String(it.reason || '').toLowerCase().replace(/^./, ch => ch.toUpperCase());
      const strong = sh.tone === 'red' || (sh.tone === 'amber' && /^Unpaid/.test(sh.action)) || (sh.tone === 'green' && /^Approved/.test(sh.action));
      const dueNow = sh.deadlineText === 'now' || (sh.tone === 'red' && sh.deadlineAt);
      return `<tr data-rcpo="${esc(it.po)}">
        <td class="rc-g">${i + 1}</td>
        <td><button type="button" class="rc-po rc-po-btn" data-rcpolink="${esc(it.po)}" title="Open this PO on Walmart${caseTip ? ' · ' + esc(caseTip) : ''}">${esc(it.po)}</button></td>
        <td class="rc-type ${it.type === 'WFS' ? 'is-wfs' : ''}">${esc(it.type)}</td>
        <td title="${esc(it.item || '')}">${it.sku ? `<span class="rc-sku">${esc(it.sku)}</span>` : `<span class="rc-muted">${esc(it.item || '')}</span>`}${note}</td>
        <td class="rc-muted" title="${esc(it.refundedBy ? `Refunded by: ${it.refundedBy}` : '')}">${esc(reason)}</td>
        <td><span class="rc-mono">${esc(rcMonDay(it.refundDate))}</span>${it.daysOld != null ? ` <span class="rc-muted">· ${it.daysOld}d</span>` : ''}</td>
        <td class="rc-mono is-right">${rcMoney(it.amount)}</td>
        <td class="is-right rc-mono">${paid}</td>
        <td class="is-right rc-mono">${lost}</td>
        <td title="${esc([sh.tooltip, caseTip].filter(Boolean).join(' · '))}"><span class="rc-dot is-${esc(sh.tone)}"></span><span class="rc-lead ${strong ? 'is-' + esc(sh.tone) : ''}">${esc(sh.action)}</span></td>
        <td class="is-right rc-mono ${dueNow ? 'rc-neg' : 'rc-muted'}">${esc(sh.deadlineText)}</td>
        <td class="rc-actions">${prim ? `<button type="button" class="rc-btn ${prim.filled ? 'rc-btn-primary rc-btn-row' : 'rc-btn-outline rc-btn-navy'}" data-rcact="${prim.act}" data-rcpo="${esc(it.po)}">${prim.label}</button>` : ''}<button type="button" class="rc-more" data-rcmenu="${esc(it.po)}" aria-label="More actions" title="More actions">⋯</button></td>
      </tr>`;
    }).join('');
  } else {
    const waiting = rc.data.today ? rc.data.today.waiting.count : 0;
    let msg;
    if (rc.q) msg = 'Nothing matches.';
    else if (rc.tab === 'todo' || rc.tab === 'wfs' || rc.tab === 'seller') msg = waiting ? `Nothing to file — ${rcPlural(waiting, 'return')} ${waiting === 1 ? 'is' : 'are'} waiting on Walmart.` : (items.length ? 'Nothing to file.' : 'Nothing not-received yet — import a payment period on the Import screen and any returns that did not arrive will show up here.');
    else msg = { cases: 'No open cases.', adjustments: 'No partial adjustments.', reimbursed: 'Walmart has not paid anything back yet.', lost: 'Nothing lost: no write-offs, no partial reimbursements, no lost-after-delivery refunds outstanding.' }[rc.tab];
    body = `<tr class="rc-empty-row"><td colspan="12">${esc(msg)}</td></tr>`;
  }
  rcKeepScroll($('rcListTable'), () => { $('rcListTable').innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`; });
}
// re-rendering a table must not throw the page back to the top (owner
// 2026-10-12): remember the scrolling ancestor's position and put it back
function rcKeepScroll(el, fn) {
  let sc = el.parentElement;
  while (sc && sc !== document.body) { const o = getComputedStyle(sc).overflowY; if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight) break; sc = sc.parentElement; }
  const top = sc ? sc.scrollTop : (window.scrollY || 0);
  fn();
  if (sc) sc.scrollTop = top; else window.scrollTo(0, top);
}

// the one contextual button (§6.6): filled only when the row needs action now
function rcPrimary(it) {
  if (it.status !== 'outstanding' || it.adjustment) return null;
  if (it.caseOpened) return it.caseApproved ? null : { label: 'Mark approved', act: 'approve', filled: false };
  if (it.wfsWaiting) return null;
  return { label: 'Open case', act: 'case', filled: !!it.needsAction };
}
// the overflow menu per state (§6.6)
function rcMenuItems(it) {
  const note = { label: it.note ? 'Edit note' : 'Add note', act: 'note' };
  const received = { label: 'Mark received', act: 'received' };
  const loss = { label: 'Write off as a loss', act: 'writeOff' };
  const remove = { label: 'Remove from the list', act: 'remove', danger: true };
  let items;
  if (it.status === 'loss') items = [{ label: 'Un-mark loss', act: 'undoWriteOff' }, note];
  else if (it.status === 'reimbursed_pending') items = [{ label: 'Undo pending reimbursement', act: 'undoPending' }, note];
  else if (it.status === 'reimbursed') items = [received, loss, note];
  else if (it.adjustment) items = [{ label: 'Undo adjustment', act: 'undoAdjustment' }, received, loss, note];
  else if (it.caseOpened) items = [
    it.caseApproved ? { label: 'Undo approval', act: 'unapprove' } : { label: 'Mark approved', act: 'approve' },
    { label: 'Edit case ID', act: 'caseId' }, { label: 'Undo case', act: 'undoCase' }, { label: 'Pending reimbursement', act: 'pending' }, received, loss, note,
  ];
  else items = [{ label: 'Open case', act: 'case' }, received, loss, { label: 'Mark adjustment', act: 'adjustment' }, { label: 'Pending reimbursement', act: 'pending' }, note];
  return [...items, remove];
}

/* ----- actions ----- */
const rcItem = (po) => ((rc.data && rc.data.items) || []).find(i => i.po === po);
// undo on Reconcile (owner 2026-10-15: "I can't do command or ctrl z"): every
// mark first snapshots the PO's marks; Cmd/Ctrl+Z puts the last one back,
// Cmd/Ctrl+Shift+Z redoes it. The snapshot is restored as a mark of its own,
// so it reaches every desktop like any other.
const RC_MARK_KEYS = ['caseOpened', 'caseOpenedAt', 'caseId', 'caseApproved', 'caseApprovedAt', 'adjustment', 'adjustmentAt', 'reimbursePending', 'reimbursePendingAt', 'writtenOff', 'writtenOffAt', 'note', 'noteAt', 'receivedManual', 'receivedManualAt', 'receivedOn', 'neverShipped', 'neverShippedAt', 'paidOut', 'paidOutBy', 'paidOutAt', 'paidOutOn'];
rc.undoStack = []; rc.redoStack = [];
function rcSnapshot(po) {
  const it = rcItem(po) || {};
  const m = {}; for (const k of RC_MARK_KEYS) if (k in it) m[k] = it[k];
  return m;
}
function rcUndoPush(po) {
  if (!po) return;
  rc.undoStack.push({ po, marks: rcSnapshot(po) });
  if (rc.undoStack.length > 50) rc.undoStack.shift();
  rc.redoStack = [];
}
async function rcUndoRedo(redo) {
  const from = redo ? rc.redoStack : rc.undoStack; const to = redo ? rc.undoStack : rc.redoStack;
  const e = from.pop();
  if (!e) { toast(redo ? 'Nothing to redo' : 'Nothing to undo'); return; }
  to.push({ po: e.po, marks: rcSnapshot(e.po) });
  const res = await api.recoveryMark(e.po, 'restore', { marks: e.marks }).catch(err => ({ ok: false, error: err.message }));
  if (!res || !res.ok) { toast((res && res.error) || 'Could not undo that.', 4000); return; }
  rc.profit = null;
  await rcLoad();
  toast(`${redo ? 'Redone' : 'Undone'} · PO ${e.po}`);
}
document.addEventListener('keydown', (e) => {
  if (activePage !== 'recovery' || !(e.metaKey || e.ctrlKey) || e.altKey) return;
  const k = String(e.key || '').toLowerCase();
  const redo = (k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey);
  if (!(k === 'z' || k === 'y')) return;
  const t = e.target;
  if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || t.closest('dialog[open]'))) return;
  e.preventDefault();
  rcUndoRedo(redo);
});
async function rcMark(po, action, payload) {
  if (action !== 'restore') rcUndoPush(po);
  const res = await api.recoveryMark(po, action, payload).catch(e => ({ ok: false, error: e.message }));
  if (!res || !res.ok) { toast((res && res.error) || 'Could not save that.', 4000); return false; }
  if (!/^undo|^caseId$|^note$/.test(action)) rcHlClear([po]); // the work on it is done: the highlight comes off
  rc.profit = null;
  await rcLoad();
  return true;
}
function rcConfirm({ title, body, ok, danger = true }) {
  return new Promise((resolve) => {
    const dlg = $('rcConfirmDlg');
    $('rcConfirmTitle').textContent = title;
    $('rcConfirmBody').textContent = body;
    $('rcConfirmOk').textContent = ok || 'Confirm';
    $('rcConfirmOk').className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    const done = (v) => { dlg.removeEventListener('close', onClose); resolve(v); };
    const onClose = () => done(dlg.returnValue === 'ok');
    dlg.addEventListener('close', onClose);
    $('rcConfirmOk').onclick = () => dlg.close('ok');
    $('rcConfirmCancel').onclick = () => dlg.close('');
    dlg.returnValue = '';
    dlg.showModal();
  });
}
async function rcDoAction(po, act) {
  const it = rcItem(po);
  if (!it) return;
  if (act === 'case' || act === 'caseId') {
    const dlg = $('rcCaseDlg');
    $('rcCaseTitle').textContent = act === 'case' ? 'Open a case' : 'Case ID';
    $('rcCasePo').textContent = `PO ${po} · ${it.item || ''}`;
    $('rcCaseId').value = it.caseId || '';
    $('rcCaseOk').textContent = act === 'case' ? 'Open case' : 'Save';
    dlg.dataset.act = act;
    dlg.dataset.po = po;
    dlg.returnValue = '';
    dlg.showModal();
    $('rcCaseId').focus();
    return;
  }
  if (act === 'paidOut') {
    const dlg = $('rcPayDlg');
    $('rcPayPo').textContent = `PO ${po} · ${it.item || ''} · refund ${rcMoney(it.amount)}`;
    $('rcPayAmt').value = it.paidOut > 0 ? String(it.paidOut) : '';
    $('rcPayBy').value = it.paidOutBy || (it.caseOpened ? 'Walmart' : 'Shipping protection');
    const today = new Date(); $('rcPayOn').value = it.paidOutOn || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    dlg.dataset.po = po; dlg.dataset.amount = String(it.amount || 0);
    rcPayGapPaint();
    dlg.returnValue = '';
    dlg.showModal();
    $('rcPayAmt').focus();
    return;
  }
  if (act === 'note') {
    const dlg = $('rcNoteDlg');
    $('rcNotePo').textContent = `PO ${po} · ${it.item || ''}`;
    $('rcNoteText').value = it.note || '';
    dlg.dataset.po = po;
    dlg.returnValue = '';
    dlg.showModal();
    $('rcNoteText').focus();
    return;
  }
  if (act === 'received') {
    // the normal receive popup, prefilled: a return is logged properly and
    // stock moves; the PO lookup fills the rest (owner decision, spec §12.2)
    rc.awaitRecv = true;
    retOpenRecv(po, { sku: it.sku || '', note: it.item || '' });
    return;
  }
  if (act === 'writeOff') {
    if (!(await rcConfirm({ title: 'Mark as a loss', body: `PO ${po} — ${it.item || ''} · ${rcMoney(it.amount)}. The unit's cost is charged on the Profit page, the row moves to Marked, and nothing is chased. Undo from the Marked tab.`, ok: 'Mark loss' }))) return;
    await rcMark(po, 'writeOff');
    return;
  }
  if (act === 'remove') {
    if (!(await rcConfirm({ title: 'Remove from the list', body: `Drop PO ${po} from the tracker on every desktop? Re-importing its period brings it back.`, ok: 'Remove' }))) return;
    await rcMark(po, 'remove');
    return;
  }
  await rcMark(po, act);
}

/* ----- import ----- */
function rcProgress(text, state) {
  const el = $('rcProgress');
  el.textContent = text || '';
  el.hidden = !text;
  el.className = `rc-progress${state ? ` is-${state}` : ''}`;
}
// a stuck busy flag used to swallow every later drop in silence (owner
// 2026-10-14: "I dropped it but nothing happened"): the flag now carries a
// timestamp, says so when it blocks, and lets go after two minutes
function rcBusyNow() {
  if (!rc.busy) return false;
  if (Date.now() - (rc.busyAt || 0) > 120000) { rc.busy = false; $('rcDrop').classList.remove('is-busy'); return false; }
  rcProgress('Still working on the last import — try again in a moment.', 'fail');
  return true;
}
async function rcImport(name, text, force) {
  if (rcBusyNow()) return;
  rc.busy = true; rc.busyAt = Date.now();
  $('rcDrop').classList.add('is-busy');
  rcProgress(`Reading ${name}…`);
  let res;
  try { res = await api.recoveryImport(name, text, force).catch(e => ({ ok: false, error: e.message })); }
  finally { rc.busy = false; $('rcDrop').classList.remove('is-busy'); }
  if (!res) { rcProgress('The import did not finish.', 'fail'); return; }
  if (res.noRefunds) { rcProgress(`This report has no refunds (${res.format} format) — nothing was imported.`, 'fail'); return; }
  if (res.alreadyImported) {
    rcProgress('');
    rc.pendingImport = { name, text };
    $('rcDupBody').textContent = res.sameFile
      ? `This exact file was already imported as "${rcPeriodName(res.label)}" (${rcWhen(res.ranAt)}). Re-import and replace it?`
      : `A report for ${rcPeriodName(res.label)} was already imported (${rcWhen(res.ranAt)}). Re-import and replace it?`;
    $('rcDupDlg').showModal();
    return;
  }
  if (!res.ok) { rcProgress(res.error || 'Could not import that report.', 'fail'); return; }
  rc.runId = res.id;
  rc.sub = 'import';
  rc.bucket = 'notReceived';
  rcProgress(`Done — ${rcPeriodName(res.label)} is in the list below and selected on Reconcile. Its not-received returns are on Reconcile.${res.orders && res.priced === false && rcProfitOn() ? ' This file carries no goods price, so Profit shows its payout and cost but no avg price for it.' : ''}`, 'done');
  await rcLoad();
}
async function rcImportFile(file) {
  if (!file) return;
  if (!/\.csv$/i.test(file.name)) { rcProgress('That is not a CSV. Drop the reconciliation report from Seller Center → Payments.', 'fail'); return; }
  let text = '';
  try { text = await file.text(); } catch (e) { rcProgress(`Could not read the file: ${e.message}`, 'fail'); return; }
  await rcImport(file.name, text, false);
}
// several reports at once (owner 2026-10-12: "bulk add payment reports"):
// one after another, oldest period first so the tracker builds up in order;
// a period already in the list is skipped (re-import one by one to replace)
async function rcImportMany(files) {
  const list = (files || []).filter(f => f && /\.csv$/i.test(f.name));
  if (!list.length) { rcProgress('Drop the reconciliation reports (CSV) from Seller Center → Payments.', 'fail'); return; }
  if (list.length === 1) { await rcImport(list[0].name, await list[0].text(), false); return; }
  if (rcBusyNow()) return;
  const items = [];
  for (const f of list) { try { items.push({ name: f.name, text: await f.text() }); } catch { items.push({ name: f.name, text: '' }); } }
  await rcImportBatch(items);
}
async function rcImportBatch(items) {
  try { await rcImportBatchInner(items); } finally { rc.busy = false; $('rcDrop').classList.remove('is-busy'); }
}
async function rcImportBatchInner(items) {
  rc.busy = true; rc.busyAt = Date.now();
  $('rcDrop').classList.add('is-busy');
  const done = []; const skipped = []; const failed = [];
  // sort by the period start inside the file name when there is one, else as given
  const stamp = (n) => { const m = String(n).match(/(\d{2})(\d{2})(\d{4})/); return m ? `${m[3]}${m[1]}${m[2]}` : ''; };
  items.sort((a, b) => stamp(a.name).localeCompare(stamp(b.name)));
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    rcProgress(`Importing ${i + 1} of ${items.length} — ${it.name}…`);
    const res = await api.recoveryImport(it.name, it.text, false).catch(e => ({ ok: false, error: e.message }));
    if (res && res.ok) done.push(rcPeriodName(res.label));
    else if (res && res.alreadyImported) { skipped.push(rcPeriodName(res.label)); it._skipped = true; }
    else failed.push(`${it.name}: ${res && res.noRefunds ? 'no refunds in it' : (res && res.error) || 'did not import'}`);
  }
  // periods already in the list: ask once for the whole batch, then replace
  // them in place (owner 2026-10-13: a re-import of every period at once)
  const again = items.filter((it, i) => items[i]._skipped);
  if (again.length) {
    rc.busy = false; $('rcDrop').classList.remove('is-busy');
    const ok = await rcConfirm({ title: `Replace ${rcPlural(again.length, 'period')} already in the list?`, body: `${skipped.join(', ')}. Each period is swapped for the file you dropped; marks, cases and expenses on its POs stay.`, ok: 'Replace', danger: false });
    if (ok) {
      rc.busy = true; rc.busyAt = Date.now(); $('rcDrop').classList.add('is-busy');
      for (let i = 0; i < again.length; i++) {
        const it = again[i];
        rcProgress(`Replacing ${i + 1} of ${again.length} — ${it.name}…`);
        const res = await api.recoveryImport(it.name, it.text, true).catch(e => ({ ok: false, error: e.message }));
        if (res && res.ok) { done.push(rcPeriodName(res.label)); const k = skipped.indexOf(rcPeriodName(res.label)); if (k >= 0) skipped.splice(k, 1); }
        else failed.push(`${it.name}: ${(res && res.error) || 'did not import'}`);
      }
    }
  }
  rc.busy = false;
  $('rcDrop').classList.remove('is-busy');
  const parts = [];
  if (done.length) parts.push(`${rcPlural(done.length, 'period')} imported (${done.join(', ')})`);
  if (skipped.length) parts.push(`${skipped.length} already in the list, left as is (${skipped.join(', ')})`);
  if (failed.length) parts.push(`${failed.length} failed — ${failed.join('; ')}`);
  rcProgress(parts.join(' · ') || 'Nothing imported.', failed.length && !done.length ? 'fail' : 'done');
  rc.sub = 'import';
  await rcLoad();
}
async function rcBrowse() {
  const pick = await api.recoveryImportPick().catch(e => ({ ok: false, error: e.message }));
  if (!pick || pick.canceled) return;
  if (!pick.ok) { rcProgress(pick.error || 'Could not open that file.', 'fail'); return; }
  if (pick.files && pick.files.length > 1) { if (!rcBusyNow()) await rcImportBatch(pick.files); return; }
  await rcImport(pick.name, pick.text, false);
}

// Place a menu under (or above) an anchor rect. The menu is zoomed by
// --page-scale like the page, so its own px are window px / scale: sizes
// are multiplied back and the final position divided before it is set.
function rcAnchor(dlg, r) {
  const z = 1; // the Recovery menus are no longer zoomed (1:1 like Capture)
  const w = dlg.offsetWidth * z;
  const h = dlg.offsetHeight * z;
  const left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8));
  const below = r.bottom + 4 + h <= window.innerHeight - 8;
  const top = below ? r.bottom + 4 : Math.max(8, r.top - 4 - h);
  dlg.style.left = `${Math.round(left / z)}px`;
  dlg.style.top = `${Math.round(top / z)}px`;
}

/* ----- wiring ----- */
// a sub-tab switches the moment it is clicked — underline and screen —
// and fills in once its data arrives (before, a click while the page was
// still loading, or after a failed load, did nothing at all)
function rcShowSub() {
  for (const b of document.querySelectorAll('.rc-subtab')) b.classList.toggle('is-active', b.dataset.rcsub === rc.sub);
  $('rcImport').hidden = rc.sub !== 'import';
  $('rcReconcile').hidden = rc.sub !== 'reconcile';
  $('rcProfit').hidden = rc.sub !== 'profit';
  $('rcWfs').hidden = rc.sub !== 'wfs';
}
for (const b of document.querySelectorAll('[data-rcsub]')) {
  b.addEventListener('click', async () => {
    if (rc.sub === b.dataset.rcsub) return;
    if (b.dataset.rcsub === 'profit' && !rcProfitOn()) return;
    rc.sub = b.dataset.rcsub;
    rcShowSub();
    if (!rc.data) { await rcLoad(); return; }
    const seq = rc.seq;
    if (rc.sub === 'profit' && !rc.profit) await rcLoadProfit(seq);
    if (rc.sub === 'wfs' && !rc.wfs) await rcLoadWfs(seq);
    if (seq !== rc.seq) return;
    rcRender();
  });
}
$('rcProfitScope').addEventListener('click', async (e) => {
  const w = e.target.closest('[data-rcwhen]');
  if (w) { rcOpenPick('profit', rc.profitScope, w); return; }
  const b = e.target.closest('[data-rcscope]');
  if (!b) return;
  const scope = b.dataset.rcscope;
  if (scope !== rc.profitScope) { rc.profitScope = scope; await rcLoadProfit(); rcRenderProfit(); return; }
  rcOpenPick('profit', scope, $('rcProfitScope').querySelector('[data-rcwhen]') || b);
});
// the picker under a scope pill's active segment: periods, months or years
function rcOpenPick(which, scope, anchor) {
  const opts = rcScopeOptions(scope);
  if (opts.length < 2) return;
  const key = String(rcScopeKey(scope, which));
  rc.pickFor = which;
  const dlg = $('rcPickDlg');
  dlg.innerHTML = opts.map(([v, label]) => `<button class="tab-menu-item ${String(v) === key ? 'is-current' : ''}" data-rcpick="${esc(v)}">${esc(label)}</button>`).join('');
  dlg.showModal();
  rcAnchor(dlg, anchor.getBoundingClientRect());
}
$('rcPickDlg').addEventListener('click', async (e) => {
  const item = e.target.closest('[data-rcpick]');
  $('rcPickDlg').close();
  if (!item) return;
  const v = item.dataset.rcpick;
  const scope = rc.pickFor === 'money' ? rc.scope : rc.profitScope;
  if (scope === 'cycle') { rc.runId = v; rc.profit = null; await rcLoad(); return; }
  if (rc.pickFor === 'money') {
    if (scope === 'month') rc.month = v; else if (scope === 'year') rc.year = v;
    await rcLoadSummary(); rcRenderSummary(); return;
  }
  if (scope === 'month') rc.profitMonth = v; else if (scope === 'year') rc.profitYear = v;
  await rcLoadProfit();
  rcRenderProfit();
});
$('rcProfitTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-rcptab]'); if (b) { rc.profitTab = b.dataset.rcptab; rc.profitSort = null; rcRenderProfit(); } });
// type a cost into a "no cost set" cell: Enter saves, Escape or blur cancels
function rcBeginCostEdit(btn) {
  const sku = btn.dataset.rccost;
  const input = document.createElement('input');
  input.type = 'number'; input.min = '0'; input.step = '0.01'; input.placeholder = '0.00';
  input.className = 'input stock-edit stock-cost-edit rc-cost-edit';
  let done = false;
  const restore = () => { if (input.parentNode) input.replaceWith(btn); };
  const commit = async () => {
    if (done) return; done = true;
    const val = input.value.trim();
    if (val === '') { restore(); return; }
    const n = Math.round((Number(val) || 0) * 100) / 100;
    input.disabled = true;
    const res = await api.recoverySetCost(sku, n).catch(err => ({ ok: false, error: err.message }));
    if (!res || !res.ok) { toast((res && res.error) || 'Could not save the cost.', 4000); restore(); return; }
    toast(`${sku} cost set to ${rcMoney(n)}`);
    await rcLoadProfit(); rcRenderProfit();
  };
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); done = true; restore(); }
  });
  input.addEventListener('blur', () => { if (!done) { done = true; restore(); } });
  btn.replaceWith(input);
  input.focus();
}
$('rcProfitTable').addEventListener('click', (e) => {
  const costBtn = e.target.closest('[data-rccost]');
  if (costBtn) { rcBeginCostEdit(costBtn); return; }
  const tog = e.target.closest('[data-rctoggle]');
  if (tog) { const k = tog.dataset.rctoggle; if (rc.profitOpen.has(k)) { rc.profitOpen.delete(k); rc.profitOpenAll.delete(k); } else rc.profitOpen.add(k); rcRenderProfit(); return; }
  const more = e.target.closest('[data-rcshowall]');
  if (more) { rc.profitOpenAll.add(more.dataset.rcshowall); rcRenderProfit(); return; }
  const link = e.target.closest('[data-rcpolink]');
  if (link) { rcPoMenu(link); return; }
  const th = e.target.closest('[data-rcsort]');
  if (!th) return;
  const key = th.dataset.rcsort;
  const first = th.dataset.rctext ? 1 : -1; // text A→Z first, numbers biggest first
  // a column sort takes over from Sort by SKU
  if (rc.profitTab === 'sku' && rc.profitStack) { rc.profitStack = false; try { localStorage.setItem('rcProfitStack', '0'); } catch { /* private mode */ } }
  rc.profitSort = rc.profitSort && rc.profitSort.key === key ? { key, dir: -rc.profitSort.dir } : { key, dir: first };
  rcRenderProfit();
});
$('rcProfitSearch').addEventListener('input', () => { rc.profitQ = $('rcProfitSearch').value.trim(); rcRenderProfit(); });
// Sort by SKU on/off, remembered on this computer; a column header click turns it off
$('rcProfitStackBtn').addEventListener('click', () => {
  rc.profitStack = !rc.profitStack;
  if (rc.profitStack) rc.profitSort = null;
  try { localStorage.setItem('rcProfitStack', rc.profitStack ? '1' : '0'); } catch { /* private mode */ }
  rcRenderProfit();
});
// the eye (owner 2026-10-13): blur every number on Profit for a screen
// share or a visitor; the toggle is remembered per computer
const rcBlurKey = 'rcProfitBlur';
function rcApplyBlur() {
  let on = false; try { on = localStorage.getItem(rcBlurKey) === '1'; } catch { /* private mode */ }
  $('recoveryPage').classList.toggle('is-blur', on);
  $('rcBlurBtn').classList.toggle('is-on', on);
  $('rcBlurBtn').title = on ? 'Show the dashboard numbers' : 'Hide the dashboard numbers';
}
$('rcBlurBtn').addEventListener('click', () => {
  let on = false; try { on = localStorage.getItem(rcBlurKey) === '1'; localStorage.setItem(rcBlurKey, on ? '0' : '1'); } catch { /* private mode */ }
  rcApplyBlur();
});
rcApplyBlur();
// add / edit / remove an expense (owner 2026-10-13; edit and a date range 2026-10-14)
function rcOpenExpense(e) {
  const dlg = $('rcExpDlg');
  const today = new Date(); const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  rc.expEditId = e ? e.id : '';
  $('rcExpTitle').textContent = e ? 'Edit expense' : 'Add an expense';
  $('rcExpOk').textContent = e ? 'Save' : 'Add expense';
  $('rcExpDate').value = e ? e.date : iso; $('rcExpDateTo').value = e ? (e.dateTo || '') : '';
  $('rcExpAmount').value = e ? String(e.full != null ? e.full : e.amount) : ''; $('rcExpNote').value = e ? (e.note || '') : ''; $('rcExpSku').value = e ? (e.sku || '') : '';
  const cats = (rc.profit && rc.profit.expenses && rc.profit.expenses.categories) || ['Shipping labels', 'Packaging', 'Supplies', 'Software', 'Advertising', 'Other'];
  $('rcExpCat').innerHTML = cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  if (e && e.category) $('rcExpCat').value = e.category;
  dlg.returnValue = '';
  dlg.showModal();
  setTimeout(() => $('rcExpAmount').focus(), 0);
}
$('rcExpAddBtn').addEventListener('click', () => rcOpenExpense(null));
$('rcExpCancel').addEventListener('click', () => $('rcExpDlg').close(''));
$('rcExpDlg').querySelector('form').addEventListener('submit', (e) => {
  if (!(Number($('rcExpAmount').value) > 0)) { e.preventDefault(); toast('Enter an amount above 0.'); return; }
  if ($('rcExpDateTo').value && $('rcExpDateTo').value < $('rcExpDate').value) { e.preventDefault(); toast('The end date is before the start date.'); return; }
  $('rcExpDlg').returnValue = 'ok';
});
$('rcExpDlg').addEventListener('close', async () => {
  if ($('rcExpDlg').returnValue !== 'ok') return;
  const r = await api.recoveryExpenseAdd({ id: rc.expEditId || '', date: $('rcExpDate').value, dateTo: $('rcExpDateTo').value, amount: Number($('rcExpAmount').value), category: $('rcExpCat').value, note: $('rcExpNote').value, sku: $('rcExpSku').value }).catch(err => ({ ok: false, error: err.message }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not save the expense.', 4000); return; }
  toast(rc.expEditId ? 'Expense saved' : 'Expense added'); rc.expEditId = '';
  await rcLoadProfit(); rcRenderProfit();
});
$('rcProfitTable').addEventListener('click', async (e) => {
  const ed = e.target.closest('[data-rcexpedit]');
  if (ed) { const x = ((rc.profit && rc.profit.expenses && rc.profit.expenses.list) || []).find(y => y.id === ed.dataset.rcexpedit); if (x) rcOpenExpense(x); return; }
  const del = e.target.closest('[data-rcexpdel]');
  if (!del) return;
  if (!(await rcConfirm({ title: 'Remove this expense', body: 'It comes off every desktop. You can add it again.', ok: 'Remove' }))) return;
  const r = await api.recoveryExpenseRemove(del.dataset.rcexpdel).catch(err => ({ ok: false, error: err.message }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not remove it.', 4000); return; }
  await rcLoadProfit(); rcRenderProfit();
});
$('rcProfitExcelBtn').addEventListener('click', async () => {
  if (!rc.profit) { toast('Nothing to export yet.'); return; }
  const r = await api.recoveryExportProfit(rc.profitScope, rc.profitScope === 'cycle' ? rc.runId : rc.profitScope === 'month' ? rc.profitMonth : null).catch(err => ({ ok: false, error: err.message }));
  if (r && r.ok) toast('Workbook saved'); else if (r && !r.canceled) toast(r.error || 'Could not save the workbook.', 4000);
});
$('rcBrowseBtn').addEventListener('click', rcBrowse);
// the drop target (the whole page accepts the file; the box shows the state)
for (const ev of ['dragenter', 'dragover']) {
  $('recoveryPage').addEventListener(ev, (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); $(rc.sub !== 'wfs' ? 'rcDrop' : $('rcWfsDrop').hidden ? 'rcWfsCard' : 'rcWfsDrop').classList.add('is-over'); } });
}
$('recoveryPage').addEventListener('dragleave', (e) => { if (!$('recoveryPage').contains(e.relatedTarget)) { for (const id of ['rcDrop', 'rcWfsDrop', 'rcWfsCard']) $(id).classList.remove('is-over'); } });
// a file dropped anywhere else must not open in the window (it used to
// look like nothing happened, or worse, the CSV replaced the page)
window.addEventListener('dragover', (e) => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
window.addEventListener('drop', (e) => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files') && !e.defaultPrevented) e.preventDefault(); });
$('recoveryPage').addEventListener('drop', (e) => {
  e.preventDefault();
  for (const id of ['rcDrop', 'rcWfsDrop', 'rcWfsCard']) $(id).classList.remove('is-over');
  const files = e.dataTransfer && e.dataTransfer.files ? [...e.dataTransfer.files] : [];
  const file = files[0];
  if (!file) { rcProgress('Nothing readable was dropped — drop the CSV file itself, not a link to it.', 'fail'); return; }
  if (e.target.closest && e.target.closest('#rcMarkDrop')) { rcMarkFile(file.name, null, file); return; }
  rcRouteDrop(files, !!(e.target.closest && (e.target.closest('#rcWfsDrop') || e.target.closest('#rcWfs'))));
});
// the WFS inventory report goes to WFS Inventory: dropped on its box or its
// screen, or recognised by its columns wherever it lands
async function rcRouteDrop(files, toWfs) {
  const read = await rcWfsReadFiles(files);
  const wfs = read.filter(f => toWfs || rcLooksWfs(f.text));
  const periods = files.filter(f => !wfs.some(w => w.name === f.name));
  if (wfs.length) await rcWfsImportFiles(wfs);
  if (!periods.length) return;
  rc.sub = 'import'; rcRender();
  if (periods.length > 1) rcImportMany(periods); else rcImportFile(periods[0]);
}
async function rcWfsBrowse() {
  const pick = await api.recoveryWfsPick().catch(err => ({ ok: false, error: err.message }));
  if (!pick || pick.canceled) return;
  if (!pick.ok) { rcWfsProgress(pick.error || 'Could not open that file.', 'fail'); return; }
  await rcWfsImportFiles(pick.files || []);
}
$('rcWfsBrowseBtn').addEventListener('click', rcWfsBrowse);
$('rcWfsImportBtn').addEventListener('click', rcWfsBrowse);
$('rcWfsWhen').addEventListener('click', () => {
  const reps = (rc.data && rc.data.wfsReports) || [];
  const dlg = $('rcWfsMenu');
  dlg.innerHTML = reps.map(r => `<button class="tab-menu-item ${r.id === rc.wfsId ? 'is-current' : ''}" data-rcwfspick="${esc(r.id)}">${esc(rcPeriodName(r.label))}</button>`).join('')
    + '<div class="tab-menu-sep"></div><button class="tab-menu-item" data-rcwfsact="import">Import report…</button><button class="tab-menu-item rc-menu-danger" data-rcwfsact="remove">Remove this report</button>';
  dlg.showModal();
  rcAnchor(dlg, $('rcWfsWhen').getBoundingClientRect());
});
$('rcWfsMenu').addEventListener('click', async (e) => {
  const dlg = $('rcWfsMenu');
  const pick = e.target.closest('[data-rcwfspick]');
  const act = e.target.closest('[data-rcwfsact]');
  if (!pick && !act && e.target === dlg) { dlg.close(); return; }
  if (!pick && !act) return;
  dlg.close();
  if (pick) { if (pick.dataset.rcwfspick !== rc.wfsId) { rc.wfsId = pick.dataset.rcwfspick; rc.wfs = null; await rcLoadWfs(); rcRenderWfs(); } return; }
  if (act.dataset.rcwfsact === 'import') { await rcWfsBrowse(); return; }
  const meta = ((rc.data && rc.data.wfsReports) || []).find(r => r.id === rc.wfsId);
  if (!meta) return;
  if (!(await rcConfirm({ title: 'Remove WFS report', body: `Delete the WFS inventory report for ${rcPeriodName(meta.label)}? Your WFS Shipments log is not touched.`, ok: 'Delete' }))) return;
  const r = await api.recoveryWfsRemove(meta.id).catch(err => ({ ok: false, error: err.message }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not remove that report.', 4000); return; }
  rc.wfsId = null; rc.wfs = null;
  rcWfsProgress('');
  await rcLoad();
});
// the three tabs over the WFS table (their listener and the received mark
// went missing in v1.32.82, leaving the tabs and Mark received dead)
$('rcWfsTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rcwfstab]');
  if (!b || b.dataset.rcwfstab === rc.wfsTab) return;
  rc.wfsTab = b.dataset.rcwfstab;
  rcRenderWfs();
});
async function rcWfsSetReceived(key, received) {
  const r = await api.wfsReceived(key, received).catch(err => ({ ok: false, error: err.message }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not save that.', 4000); return; }
  const s = (rc.wfsShip || []).find(x => x.key === key);
  if (s) s.received_at = r.receivedAt || '';
  rcRenderWfs();
  toast(received ? 'Marked received' : 'Back on Not received');
}
$('rcWfsTable').addEventListener('click', async (e) => {
  const rv = e.target.closest('[data-rcwfsrecv]');
  if (rv) { await rcWfsSetReceived(rv.dataset.rcwfsrecv, true); return; }
  const un = e.target.closest('[data-rcwfsunrecv]');
  if (un) { await rcWfsSetReceived(un.dataset.rcwfsunrecv, false); return; }
  const th = e.target.closest('[data-rcwfssort]');
  if (th) {
    const key = th.dataset.rcwfssort;
    const cur = rc.wfsSort;
    rc.wfsSort = cur && cur.key === key ? { key, dir: -cur.dir } : { key, dir: key === 'sku' ? 1 : -1 };
    rcRenderWfs();
    return;
  }
  const tr = e.target.closest('tbody tr[data-rcwfsrow]');
  if (tr) tr.classList.toggle('is-hl');
});
// a file of POs that came back before the Returns log (owner 2026-10-12)
function rcMarkProgress(text, cls) { const el = $('rcMarkProgress'); el.textContent = text || ''; el.hidden = !text; el.className = `rc-progress ${cls ? 'is-' + cls : ''}`; }
async function rcMarkFile(name, text, file) {
  if (file) {
    if (!/\.(csv|txt)$/i.test(file.name)) { rcMarkProgress('Drop a CSV or text file of PO numbers.', 'fail'); return; }
    try { text = await file.text(); } catch (err) { rcMarkProgress(`Could not read the file: ${err.message}`, 'fail'); return; }
  }
  const r = await api.recoveryMarkFile(text).catch(err => ({ ok: false, error: err.message }));
  if (!r || !r.ok) { rcMarkProgress((r && r.error) || 'Could not read that file.', 'fail'); return; }
  if (!r.found) { rcMarkProgress('No PO numbers found in that file.', 'fail'); return; }
  const parts = [`${rcPlural(r.found, 'PO')} in the file`, `${r.matched.length} on the Not received list`];
  if (r.already) parts.push(`${r.already} already received`);
  if (r.unmatched.length) parts.push(`${r.unmatched.length} not tracked (ignored)`);
  if (!r.matched.length) { rcMarkProgress(parts.join(' · ') + ' — nothing to mark.', 'fail'); return; }
  const ok = await rcConfirm({ title: 'Mark received before the log', body: `${parts.join(' · ')}. They are marked in Recovery only; the Returns sheet is not touched.`, ok: `Mark ${r.matched.length} received`, danger: false });
  if (!ok) { rcMarkProgress(''); return; }
  const m = await api.recoveryMarkMany(r.matched, 'receivedManual', {}).catch(err => ({ ok: false, error: err.message }));
  if (m && m.ok) rcHlClear((r.matched || []).map(x => x.po));
  if (!m || !m.ok) { rcMarkProgress((m && m.error) || 'Could not mark those.', 'fail'); return; }
  rcMarkProgress(`Done — ${rcPlural(m.count, 'PO')} marked received before the log${r.unmatched.length ? ` · not tracked: ${r.unmatched.slice(0, 8).join(', ')}${r.unmatched.length > 8 ? '…' : ''}` : ''}.`, 'done');
  await rcLoad();
}
$('rcMarkBrowseBtn').addEventListener('click', async () => {
  const pick = await api.recoveryMarkPick().catch(err => ({ ok: false, error: err.message }));
  if (!pick || pick.canceled) return;
  if (!pick.ok) { rcMarkProgress(pick.error || 'Could not open that file.', 'fail'); return; }
  await rcMarkFile(pick.name, pick.text, null);
});
api.on('recovery:progress', ({ text }) => { if (rc.busy) rcProgress(text); });
$('rcDupSkip').addEventListener('click', () => { $('rcDupDlg').close(); rc.pendingImport = null; rcProgress('Skipped — the imported period stands.', ''); });
$('rcDupReimport').addEventListener('click', async () => {
  $('rcDupDlg').close();
  const p = rc.pendingImport;
  rc.pendingImport = null;
  if (p) await rcImport(p.name, p.text, true);
});
async function rcRemovePeriod(id) {
  const meta = (rc.data.runs || []).find(r => r.id === id);
  if (!meta) return;
  if (!(await rcConfirm({ title: 'Remove period', body: `Delete the "${rcPeriodName(meta.label)}" run? Its not-received data is removed too.`, ok: 'Delete' }))) return;
  const r = await api.recoveryRemoveRun(id).catch(e => ({ ok: false, error: e.message }));
  if (!r || !r.ok) { toast((r && r.error) || 'Could not remove that period.', 4000); return; }
  if (rc.runId === id) rc.runId = null;
  rc.profit = null;
  rcProgress('');
  await rcLoad();
}
async function rcExcelPeriod(id) {
  const r = await api.recoveryExportRun(id).catch(err => ({ ok: false, error: err.message }));
  if (r && r.ok) toast('Workbook saved'); else if (r && !r.canceled) toast(r.error || 'Could not save the workbook.', 4000);
}
$('rcPeriodsTable').addEventListener('click', async (e) => {
  const open = e.target.closest('[data-rcrun]');
  if (open) { rc.runId = open.dataset.rcrun; rc.sub = 'reconcile'; rc.bucket = 'notReceived'; rc.profit = null; await rcLoad(); return; }
  const xl = e.target.closest('[data-rcexcel]');
  if (xl) { await rcExcelPeriod(xl.dataset.rcexcel); return; }
  const rm = e.target.closest('[data-rcremove]');
  if (rm) await rcRemovePeriod(rm.dataset.rcremove);
});
$('rcBucketTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rcbucket]');
  if (b) { rc.bucket = b.dataset.rcbucket; rc.reconcileSort = null; rc.rcFilters = {}; rcRenderBucket(); }
});
// row actions: the primary button, the case-id line and the note chip act
// directly; "⋯" opens the per-state menu anchored under the button
// a PO# opens a two-way menu: the order on Seller Center or its payments
// transactions (owner 2026-10-12); both go through the marketplace-link
// templates in config, so a copied address can replace either
function rcPoMenu(btn) {
  rc.linkPo = btn.dataset.rcpolink;
  const dlg = $('rcPoDlg');
  dlg.showModal();
  rcAnchor(dlg, btn.getBoundingClientRect());
}
$('rcPoDlg').addEventListener('click', async (e) => {
  const item = e.target.closest('[data-rcgo]');
  $('rcPoDlg').close();
  if (!item || !rc.linkPo) return;
  if (item.dataset.rcgo === 'copy') { try { await navigator.clipboard.writeText(rc.linkPo); toast('PO # copied'); } catch { toast('Could not copy.'); } return; }
  const kind = { order: 'order', return: 'return', txn: 'txn' }[item.dataset.rcgo] || 'order';
  const r = await api.openOrderPage(rc.linkPo, 'walmart', kind).catch(() => null);
  if (!r || !r.ok) toast((r && r.error) || 'Could not open the page.', 4000);
});
$('rcBucketTable').addEventListener('click', (e) => {
  const link = e.target.closest('[data-rcpolink]');
  if (link) { rcPoMenu(link); return; }
  const fl = e.target.closest('[data-rccase]');
  if (fl) { rcOpenCasePop(fl.dataset.rccase, fl); return; }
  const fb = e.target.closest('[data-rcfilter]');
  if (fb) { rcOpenFilter(fb.dataset.rcfilter, fb); return; }
  const th = e.target.closest('[data-rcsort]');
  if (th) {
    const key = th.dataset.rcsort;
    const first = th.dataset.rcfirst ? Number(th.dataset.rcfirst) : (th.dataset.rctext ? 1 : -1);
    const cur = rc.reconcileSort || (rc.bucket === 'marked' ? { key: 'refundTs', dir: -1 } : { key: 'left', dir: 1 });
    rc.reconcileSort = cur.key === key ? { key, dir: -cur.dir } : { key, dir: first };
    rcRenderReconcile(); return;
  }
  // a click on the row itself (not a button, link or input) highlights it,
  // so the one being worked on stays marked across tab switches and the
  // Walmart tabs in the browser (owner 2026-10-13); kept per computer
  const cell = e.target.closest('td');
  if (cell && !e.target.closest('button, a, input') && cell.closest('tr[data-rcrow]')) { rcHlToggle(cell.closest('tr[data-rcrow]').dataset.rcrow); return; }
  const more = e.target.closest('[data-rcmenu]');
  if (!more) return;
  const it = rcItem(more.dataset.rcmenu);
  if (!it) return;
  rc.menuPo = it.po;
  const marked = (it.status === 'received' && it.receivedManual) || it.status === 'never_shipped' || it.status === 'loss';
  const items = marked
    ? [[it.status === 'never_shipped' ? 'undoNeverShipped' : it.status === 'loss' ? 'undoWriteOff' : 'undoReceivedManual', 'Undo this mark']]
    // Received (today) is a mark only: it never logs a return or moves a
    // Linnworks quantity (owner 2026-10-13: "do not add the actual qty");
    // Loss charges the unit's cost on Profit (owner 2026-10-13)
    : [['receivedToday', 'Received'], ['neverShipped', 'Never shipped'], ['writeOff', 'Loss']]; // owner 2026-10-13: one Received
  // the case mark (owner 2026-10-13, design B): opened asks for an optional
  // ID; once set the menu offers the ID and the close
  const caseItems = marked ? [] : [...(it.caseOpened ? [['caseId', it.caseId ? 'Case ID…' : 'Add the case ID…'], ['undoCase', 'Case closed']] : [['case', 'Case opened…']]),
    // a payout typed by hand (owner 2026-10-14): case approved, or the insurance / carrier paid
    ...(it.paidOut > 0 ? [['paidOut', 'Change the payout…'], ['undoPaidOut', 'Undo the payout']] : [['paidOut', 'Paid out…']])];
  const dlg = $('rcMenuDlg');
  dlg.innerHTML = items.map(([act, label]) => `<button class="tab-menu-item" data-rcact="${act}">${esc(label)}</button>`).join('')
    + (caseItems.length ? '<div class="tab-menu-sep"></div>' + caseItems.map(([act, label]) => `<button class="tab-menu-item" data-rcact="${act}">${esc(label)}</button>`).join('') : '')
    + '<div class="tab-menu-sep"></div>' // highlight is a click on the row, not a menu item (owner 2026-10-13: "unnecessary")
    + [['go:order', 'Order page'], ['go:return', 'Return page'], ['go:txn', 'Transaction page'], ['go:copy', 'Copy PO #']].map(([act, label]) => `<button class="tab-menu-item" data-rcact="${act}">${label}</button>`).join('');
  dlg.showModal();
  rcAnchor(dlg, more.getBoundingClientRect());
});
$('rcMenuDlg').addEventListener('click', async (e) => {
  const item = e.target.closest('[data-rcact]');
  $('rcMenuDlg').close();
  if (!item || !rc.menuPo) return;
  const act = item.dataset.rcact;
  if (act.startsWith('go:')) {
    const kind = act.slice(3);
    if (kind === 'copy') { try { await navigator.clipboard.writeText(rc.menuPo); toast('PO # copied'); } catch { toast('Could not copy.'); } return; }
    const r = await api.openOrderPage(rc.menuPo, 'walmart', kind).catch(() => null);
    if (!r || !r.ok) toast((r && r.error) || 'Could not open the page.', 4000);
    return;
  }
  if (['receivedToday', 'receivedManual', 'neverShipped', 'undoReceivedManual', 'undoNeverShipped', 'undoCase', 'undoWriteOff', 'undoPaidOut'].includes(act)) {
    const today = new Date(); const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    rcUndoPush(rc.menuPo);
    const r = await api.recoveryMark(rc.menuPo, act === 'receivedToday' ? 'receivedManual' : act, act === 'receivedToday' ? { on: iso } : {}).catch(err => ({ ok: false, error: err.message }));
    if (!r || !r.ok) { toast((r && r.error) || 'Could not mark that.', 4000); return; }
    if (!act.startsWith('undo')) rcHlClear([rc.menuPo]);
    await rcLoad();
    return;
  }
  rcDoAction(rc.menuPo, act);
});
$('rcCaseCancel').addEventListener('click', () => $('rcCaseDlg').close(''));
$('rcCaseDlg').addEventListener('close', async () => {
  const dlg = $('rcCaseDlg');
  if (dlg.returnValue !== 'ok') return;
  const po = dlg.dataset.po;
  const caseId = $('rcCaseId').value.trim();
  await rcMark(po, dlg.dataset.act === 'case' ? 'case' : 'caseId', { caseId });
});
$('rcCaseDlg').querySelector('form').addEventListener('submit', () => { $('rcCaseDlg').returnValue = 'ok'; });
// the payout dialog: the gap line follows the amount as it is typed
function rcPayGapPaint() {
  const dlg = $('rcPayDlg'); const refund = Number(dlg.dataset.amount) || 0; const paid = Number($('rcPayAmt').value) || 0;
  const by = $('rcPayBy').value; const gap = Math.round((refund - paid) * 100) / 100;
  $('rcPayGap').textContent = paid > 0 ? (gap > 0.009 ? `Refund ${rcMoney(refund)} · paid ${rcMoney(paid)} · ${rcMoney(gap)} still lost` : `Refund ${rcMoney(refund)} · paid ${rcMoney(paid)} · nothing lost`) : `Refund ${rcMoney(refund)}`;
  $('rcPayNote').textContent = /walmart/i.test(by) ? 'A Walmart payout reaches Profit through the next statement, so it is not added twice; the row moves to Walmart paid now.' : `Money from ${by} is outside Walmart's statements, so it is added to Profit on this PO.`;
}
$('rcPayAmt').addEventListener('input', rcPayGapPaint);
$('rcPayBy').addEventListener('change', rcPayGapPaint);
$('rcPayCancel').addEventListener('click', () => $('rcPayDlg').close(''));
$('rcPayDlg').querySelector('form').addEventListener('submit', () => { $('rcPayDlg').returnValue = 'ok'; });
$('rcPayDlg').addEventListener('close', async () => {
  const dlg = $('rcPayDlg');
  if (dlg.returnValue !== 'ok') return;
  await rcMark(dlg.dataset.po, 'paidOut', { amount: Number($('rcPayAmt').value) || 0, by: $('rcPayBy').value, on: $('rcPayOn').value });
});
$('rcNoteCancel').addEventListener('click', () => $('rcNoteDlg').close(''));
$('rcNoteDlg').querySelector('form').addEventListener('submit', () => { $('rcNoteDlg').returnValue = 'ok'; });
$('rcNoteDlg').addEventListener('close', async () => {
  const dlg = $('rcNoteDlg');
  if (dlg.returnValue !== 'ok') return;
  await rcMark(dlg.dataset.po, 'note', { note: $('rcNoteText').value });
});
// Export menu (Not received): the view as CSV, the scope's workbook, the
// audit workbook, the mailto list and the make.com digest
$('rcExportBtn').addEventListener('click', () => {
  const dlg = $('rcExportDlg');
  dlg.showModal();
  rcAnchor(dlg, $('rcExportBtn').getBoundingClientRect());
});
$('rcExportDlg').addEventListener('click', async (e) => {
  const item = e.target.closest('[data-rcexp]');
  $('rcExportDlg').close();
  if (!item || !rc.data) return;
  const kind = item.dataset.rcexp;
  let r = null;
  if (kind === 'csv') {
    const rows = (rc.data.items || []).filter(rcMatches);
    if (!rows.length) { toast('Nothing in this view to export.'); return; }
    const label = RC_TABS.find(t => t[0] === rc.tab)[1];
    r = await api.recoveryExportCsv(rows.map(i => i.po), label).catch(err => ({ ok: false, error: err.message }));
  } else if (kind === 'summary') {
    if (!rc.summary) { toast('No scope to export yet.'); return; }
    r = await api.recoveryExportSummary(rc.scope, rc.scope === 'cycle' ? rc.runId : rc.scope === 'month' ? rc.month : null).catch(err => ({ ok: false, error: err.message }));
  } else if (kind === 'audit') {
    r = await api.recoveryExportAudit().catch(err => ({ ok: false, error: err.message }));
  } else if (kind === 'mail') {
    r = await api.recoveryMailto().catch(err => ({ ok: false, error: err.message }));
    if (r && r.ok) { toast(`Opening an email with ${rcPlural(r.count, 'item')}`); return; }
  } else if (kind === 'digest') {
    r = await api.recoveryDigestSend().catch(err => ({ ok: false, error: err.message }));
    if (r && r.ok) {
      if (r.sent) toast(`Digest sent — ${rcPlural(r.count, 'case')} to open`);
      else toast({ no_url: 'Set the make.com webhook URL in Settings → Recovery first.', nothing_to_send: 'Nothing to send — no case is due.', already_sent: 'That same digest already went out today.' }[r.reason] || `Not sent (${r.reason}).`, 4000);
      return;
    }
  }
  if (r && r.ok) toast('Saved'); else if (r && !r.canceled) toast(r.error || 'Could not export.', 4000);
});

/* ---------- Shelf: the returns sell-through radar ---------- */
// One row per condition SKU (returns only — the owner cut All stock/New
// 2026-09-12 along with the trend, sell-thru and money tiles), sorted
// stalest-first; Idle is the single tinted column. Sold / Avg sold at /
// Rate follow the Sold-in period picker, sold-out returns stay visible.
let shData = null;
let shView = ''; // '' = every condition | openbox | used | scrap | soldout
let shRange = 30; // the Sold-in period, days
let shSort = { key: 'idle', dir: -1 }; // idle | sold | avg | rate; -1 = biggest first
let shBusy = false;
const SH_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SH_GROUPS = [
  ['openbox', 'Open Box', (r) => r.cond === 'openbox'],
  ['used', 'Used', (r) => r.cond === 'used'],
  ['scrap', 'Scrap', (r) => r.cond === 'scrap'],
  ['soldout', 'Sold out', (r) => !r.units],
];
const SH_RANGES = [['This week', 7], ['30 days', 30], ['60 days', 60], ['90 days', 90]];

function enterShelf() {
  if (shData) renderShelf(); // stale numbers instantly, fresh ones follow
  loadShelf(false);
}

async function loadShelf(force) {
  if (shBusy) return;
  shBusy = true;
  $('shRefresh').disabled = true;
  if (!shData) { $('shEmpty').hidden = false; $('shEmpty').textContent = 'Crunching 90 days of sales…'; }
  const res = await api.shelfGet(force).catch(e => ({ ok: false, error: e.message }));
  shBusy = false;
  $('shRefresh').disabled = false;
  if (!res || !res.ok) {
    if (!shData) $('shEmpty').textContent = (res && res.error) || 'Could not load the shelf.';
    else toast((res && res.error) || 'Shelf refresh failed');
    return;
  }
  shData = res;
  if (activePage === 'shelf') renderShelf();
}

// r.sales is [[ts, qty, revenue], …] newest first, the full 90-day window
const shLastTs = (r) => (r.sales && r.sales.length ? r.sales[0][0] : 0);
const shIdleDays = (r) => {
  const t = shLastTs(r) || r.arrivedTs || 0;
  return t ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : Infinity;
};
const shDay = (ts) => {
  const d = new Date(ts);
  const yr = d.getFullYear() !== new Date().getFullYear() ? ` '${String(d.getFullYear()).slice(2)}` : '';
  return `${SH_MONTHS[d.getMonth()]} ${d.getDate()}${yr}`;
};

// aggregates inside the Sold-in period (newest-first lets the loop stop early)
function shStats(r) {
  const cut = Date.now() - shRange * 86400000;
  let sold = 0;
  let revenue = 0;
  for (const [ts, qty, rev] of r.sales || []) {
    if (ts < cut) break;
    sold += qty;
    revenue += rev;
  }
  const last = r.sales && r.sales[0];
  return {
    sold,
    revenue,
    avg: sold ? revenue / sold : 0,
    rate: sold / (shRange / 7),
    lastPrice: last ? (last[1] ? Math.round((last[2] / last[1]) * 100) / 100 : last[2]) : 0,
  };
}

// one tile: how many returns sold in the period and the weekly pace
// (the sales-$ / avg-price / dead-stock tiles were cut, owner 2026-09-12)
function renderShTiles(rows, fn) {
  let sold = 0;
  for (const r of rows.filter(fn)) sold += shStats(r).sold;
  const label = (SH_RANGES.find(x => x[1] === shRange) || SH_RANGES[1])[0].toLowerCase();
  $('shTiles').innerHTML = `
    <div class="sh-tile"><div class="sh-tile-l">Sold · ${label}</div><div class="sh-tile-b mono">${sold}</div><div class="sh-tile-f">${(sold / (shRange / 7)).toFixed(1)} per week</div></div>`;
}

function renderShelf() {
  if (!shData) return;
  const rows = shData.rows;
  // chips toggle: the active one clicks off back to every condition
  $('shChips').innerHTML = '<div class="stock-tray">' + SH_GROUPS.map(([key, label, fn]) =>
    `<button class="view-chip ${shView === key ? 'is-active' : ''}" data-shview="${key}">${label} · ${rows.filter(fn).length}</button>`).join('') + '</div>';
  $('shRangeChips').innerHTML = '<div class="stock-tray">' + SH_RANGES.map(([label, d]) =>
    `<button class="view-chip ${shRange === d ? 'is-active' : ''}" data-shrange="${d}">${label}</button>`).join('') + '</div>';
  const group = SH_GROUPS.find(g => g[0] === shView);
  const fn = group ? group[2] : () => true;
  renderShTiles(rows, fn);
  const q = $('shSearch').value.trim().toUpperCase();
  const stats = new Map();
  for (const r of rows) stats.set(r, shStats(r));
  const keyOf = {
    idle: (r) => shIdleDays(r),
    sold: (r) => stats.get(r).sold,
    avg: (r) => stats.get(r).avg,
    rate: (r) => stats.get(r).rate,
  }[shSort.key] || shIdleDays;
  const list = rows.filter(fn)
    .filter(r => !q || String(r.sku).toUpperCase().includes(q) || String(r.title).toUpperCase().includes(q))
    .sort((a, b) => (keyOf(b) - keyOf(a)) * -shSort.dir || String(a.sku).localeCompare(String(b.sku)));
  $('shTable').hidden = !list.length;
  $('shEmpty').hidden = !!list.length;
  if (!list.length) $('shEmpty').textContent = 'Nothing on the shelf matches.';
  const arr = (k) => shSort.key === k ? (shSort.dir < 0 ? ' ▼' : ' ▲') : '';
  $('shTable').innerHTML = `<tr><th class="gut">#</th><th>SKU</th><th class="r">Units</th><th class="r">Current price</th>`
    + `<th class="r sh-sort" data-shsort="sold" title="Units sold inside the period — click to sort">Sold${arr('sold')}</th>`
    + `<th class="r sh-sort" data-shsort="avg" title="Average realized price inside the period — click to sort">Avg sold at${arr('avg')}</th>`
    + `<th class="r sh-sort" data-shsort="rate" title="Units per week inside the period — click to sort">Rate${arr('rate')}</th>`
    + `<th class="r sh-sort" data-shsort="idle" title="Days since the last sale (or since arrival) — click to sort">Idle${arr('idle')}</th>`
    + `<th>Last sold</th></tr>`
    + list.map((r, i) => {
      const st = stats.get(r);
      const soldOut = !r.units;
      const idle = shIdleDays(r);
      const idleTxt = idle === Infinity ? `>${shData.windowDays}d` : `${idle}d`;
      const idleCls = idle === Infinity || idle >= 30 ? 'sh-bad' : idle >= 14 ? 'sh-warn' : '';
      const lastTs = shLastTs(r);
      // a sale OLDER than the current stock's arrival is history, not traction
      const ghost = lastTs && r.arrivedTs && lastTs < r.arrivedTs;
      return `<tr><td class="gut">${i + 1}</td>`
        + `<td class="mono" title="${esc(r.title)}">${esc(r.sku)}${soldOut ? ' <span class="sh-out">Sold out</span>' : ''}</td>`
        + `<td class="r mono">${r.units}</td>`
        + `<td class="r mono">${r.price ? `$${Number(r.price).toFixed(2)}` : '—'}</td>`
        + `<td class="r mono">${st.sold || '<span class="sh-dim">0</span>'}</td>`
        + `<td class="r mono">${st.sold ? `$${st.avg.toFixed(2)}` : '<span class="sh-dim">—</span>'}</td>`
        + `<td class="r mono">${st.sold ? `${st.rate.toFixed(1)}<span class="sh-dim">/wk</span>` : '<span class="sh-dim">—</span>'}</td>`
        + (soldOut ? '<td class="r mono sh-good" title="Sold through — nothing left to move">✓</td>' : `<td class="r mono ${idleCls}">${idleTxt}</td>`)
        + `<td class="mono ${lastTs ? 'sh-dim' : 'sh-never'}"${ghost ? ' title="Sold before the current stock arrived"' : ''}>`
        + (lastTs ? `${shDay(lastTs)} · $${Number(st.lastPrice).toFixed(2)}${ghost ? ' *' : ''}`
          : (r.arrivedTs ? `never · listed ${shDay(r.arrivedTs)}` : 'never')) + '</td></tr>';
    }).join('');
  const units = list.reduce((s, r) => s + r.units, 0);
  const value = list.reduce((s, r) => s + r.units * (r.price || 0), 0);
  const soldHere = list.reduce((s, r) => s + stats.get(r).sold, 0);
  $('shSum').textContent = `${list.length} SKU${list.length === 1 ? '' : 's'} · ${units.toLocaleString()} unit${units === 1 ? '' : 's'} · $${Math.round(value).toLocaleString()} at current prices · ${soldHere} sold in the last ${shRange} days`;
}

$('shChips').addEventListener('click', (e) => {
  const c = e.target.closest('[data-shview]');
  if (!c) return;
  shView = shView === c.dataset.shview ? '' : c.dataset.shview; // toggle off = all
  renderShelf();
});
$('shRangeChips').addEventListener('click', (e) => {
  const c = e.target.closest('[data-shrange]');
  if (!c) return;
  shRange = Number(c.dataset.shrange);
  renderShelf();
});
$('shTable').addEventListener('click', (e) => {
  const th = e.target.closest('th.sh-sort');
  if (!th) return;
  const k = th.dataset.shsort;
  if (shSort.key === k) shSort.dir = -shSort.dir;
  else shSort = { key: k, dir: -1 };
  renderShelf();
});
$('shSearch').addEventListener('input', renderShelf);
$('shRefresh').addEventListener('click', () => loadShelf(true));
$('stockShelfLink').addEventListener('click', () => { shView = ''; showPage('shelf'); });

// receiving lives on the Stock page now, as a dialog
/* ---------- "shipped different item" substitution dialog ---------- */

let subRowId = null;
let subNoteDirty = false; // stop regenerating once the user edits the note
let subForSku = ''; // the listed line being replaced ('' = whole order, legacy)

// the auto note the pill/CSV carry: pure, e2e-testable
function subDefaultNote(listedSku, shippedSku) {
  return `ordered ${listedSku || 'listed item'}, shipped ${shippedSku}`;
}

function subListedSku(row) {
  const meta = state ? metaFor(row) : null;
  const first = meta && meta.items && meta.items[0];
  return first ? (first.sku || first.channelSku || '') : '';
}

function openSubDialog(row, forSku) {
  subRowId = row.id;
  subNoteDirty = !!row.sub_note;
  const meta = metaFor(row);
  const items = (meta && meta.items) || [];
  // which listed line is being replaced: the clicked line, the stored one,
  // or (single-line orders) the only line there is
  subForSku = String(forSku || row.sub_for || subListedSku(row) || '').trim();
  const forLine = items.find(i => (i.sku || i.channelSku) === subForSku) || items[0];
  $('subOrderLine').textContent = `${row.order_number} · replacing: ${subForSku || 'listed item'}${items.length > 1 ? ` (1 of ${items.length} lines)` : ''}`;
  $('subSku').value = row.sub_sku || '';
  $('subQty').value = String(row.sub_qty || (forLine && forLine.qty) || 1);
  $('subNote').value = row.sub_note || '';
  $('subClear').hidden = !row.sub_sku;
  $('subResult').hidden = true;
  ensureInventory();
  $('subDialog').showModal();
  $('subSku').focus();
}

function subFeedback(msg) {
  const el = $('subResult');
  el.textContent = msg;
  el.hidden = !msg;
  el.className = 'dlg-note test-result is-fail';
}

function subRegenNote() {
  if (subNoteDirty || subRowId == null) return;
  const row = (state.rows || []).find(r => r.id === subRowId);
  const shipped = $('subSku').value.trim();
  $('subNote').value = shipped ? subDefaultNote(subForSku || subListedSku(row || {}), shipped) : '';
}

makeCombo($('subSku'), $('subComboList'), (item) => {
  $('subSku').value = item.sku;
  subRegenNote();
  $('subQty').focus();
  $('subQty').select();
}, { claims: (sku) => subPendingClaims(sku, subRowId) });
$('subSku').addEventListener('input', subRegenNote);
$('subNote').addEventListener('input', () => { subNoteDirty = true; });

$('subSave').addEventListener('click', async () => {
  const btn = $('subSave');
  if (btn.disabled) return;
  const sku = $('subSku').value.trim();
  const qty = Number($('subQty').value);
  if (!sku) { subFeedback('Pick the SKU that actually shipped.'); return; }
  if (recvLookup === 'ready' && !recvLookupExact(sku)) { subFeedback(`Unknown SKU: ${sku}. Pick one from the inventory.`); return; }
  if (!Number.isInteger(qty) || qty < 1) { subFeedback('Quantity must be a whole number of 1 or more.'); return; }
  // the app is the reservation system for substitutes: real stock that other
  // pending substitutions already claim cannot be promised twice (typed-in
  // SKUs would otherwise sneak past the greyed-out picker option)
  const invItem = recvLookup === 'ready' ? recvLookupExact(sku) : null;
  if (invItem) {
    const availHere = invAvailAtPrimary(invItem);
    const claimed = subPendingClaims(sku, subRowId);
    if (availHere !== null && availHere > 0 && claimed + qty > availHere) {
      subFeedback(`${claimed} of ${availHere} available ${invItem.sku} already promised to another order — only ${Math.max(0, availHere - claimed)} left to substitute.`);
      return;
    }
  }
  // a rejected IPC (or one returning nothing) used to kill this handler
  // mid-flight: the dialog just sat there with no message. Never again.
  btn.disabled = true;
  btn.textContent = 'Saving…';
  try {
    const res = await api.substituteRow(subRowId, invItem ? invItem.sku : sku, qty, $('subNote').value.trim(), false, subForSku);
    if (!res || !res.ok) { subFeedback((res && res.error) || 'Could not save the substitution.'); return; }
    $('subDialog').close();
    const movedMsg = res.moved === 'primary'
      ? ' — order moved back to the warehouse'
      : res.moved === 'fallback' ? ' — order routed to dropship (substitute not in stock)' : '';
    const saved = res.row || {};
    toast(`Substitution saved: ${saved.sub_sku || sku} ×${saved.sub_qty || qty}${movedMsg}`);
    await refresh();
  } catch (e) {
    subFeedback(`Could not save: ${e.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
});

$('subClear').addEventListener('click', async () => {
  const res = await api.substituteRow(subRowId, '', 0, '', true).catch(e => ({ ok: false, error: e.message }));
  if (!res || !res.ok) { subFeedback((res && res.error) || 'Could not remove the substitution.'); return; }
  $('subDialog').close();
  const clearedMsg = res.moved === 'primary'
    ? ' — order moved back to the warehouse'
    : res.moved === 'fallback' ? ' — order routed to dropship (listed item not in stock)' : '';
  toast(`Substitution removed${clearedMsg}`);
  await refresh();
});

$('subCancel').addEventListener('click', () => $('subDialog').close());
$('subDialog').addEventListener('close', () => { subRowId = null; focusScan(); });

/* ---------- New SKU dialog ---------- */

let skuDialogCb = null; // onCreated(sku) - the returns mapping flows use this

// Pure and offline-testable: everything the dialog can catch before Linnworks.
function validateNewSku(f, items) {
  const sku = String(f.sku || '').trim().toUpperCase();
  if (!sku) return 'SKU is required.';
  if (!/^[A-Z0-9][A-Z0-9\-_./]*$/.test(sku)) return 'SKU can only use letters, numbers and - _ . /';
  if (!String(f.title || '').trim()) return 'Title is required.';
  const qty = f.qty === '' || f.qty == null ? 0 : Number(f.qty);
  if (!Number.isInteger(qty) || qty < 0) return 'Starting quantity must be a whole number of 0 or more.';
  if ((items || []).some(i => String(i.sku || '').toUpperCase() === sku)) return `${sku} already exists in the inventory.`;
  return '';
}

function skuFeedback(msg, ok = true) {
  const el = $('skuResult');
  el.textContent = msg;
  el.hidden = !msg;
  el.className = `dlg-note test-result${msg ? (ok ? ' is-ok' : ' is-fail') : ''}`;
}

function skuBusy(busy) {
  for (const id of ['skuSku', 'skuTitle', 'skuBarcode', 'skuQty', 'skuRetail', 'skuPurchase', 'skuCancel']) {
    $(id).disabled = busy;
  }
  $('skuCreate').disabled = busy;
  $('skuCreate').textContent = busy ? 'Creating…' : 'Create SKU';
}

function openNewSkuDialog(prefill = {}, onCreated = null) {
  skuDialogCb = onCreated;
  $('skuSku').value = String(prefill.sku || '').toUpperCase();
  $('skuTitle').value = prefill.title || '';
  $('skuBarcode').value = '';
  $('skuQty').value = '0';
  $('skuRetail').value = prefill.retailPrice ? String(prefill.retailPrice) : '';
  $('skuPurchase').value = '';
  $('skuLoc').textContent = (stockCache && stockCache.locationName) || 'the warehouse';
  ensureInventory(); // duplicate check wants the live list
  skuFeedback('');
  skuBusy(false);
  $('skuDialog').showModal();
  $('skuSku').focus();
}

// Tab out of the SKU field auto-fills an empty title: the BASE item's title
// plus the condition, or a humanized SKU when the base is unknown
function skuTitleSuggestion(sku) {
  const s = String(sku || '').trim().toUpperCase();
  if (!s) return '';
  const m = s.match(/^(OPEN-BOX|USED|SCRAP)-(.+)$/);
  const suffix = m ? ({ 'OPEN-BOX': ' - Open Box', USED: ' - Used', SCRAP: ' - For Parts' })[m[1]] : '';
  const base = m ? m[2] : s;
  const known = recvBySku && recvBySku.get(base.toLowerCase());
  if (known && known.title) return `${known.title}${suffix}`;
  const human = base.split('-').filter(Boolean)
    .map(p => (/\d/.test(p) ? p : p[0] + p.slice(1).toLowerCase())).join(' ');
  return `${human}${suffix}`;
}
$('skuSku').addEventListener('blur', () => {
  if (!$('skuTitle').value.trim() && $('skuSku').value.trim()) {
    $('skuTitle').value = skuTitleSuggestion($('skuSku').value);
  }
});

// SKUs live uppercase in Linnworks: normalize as the user types
$('skuSku').addEventListener('input', () => {
  const el = $('skuSku');
  const pos = el.selectionStart;
  el.value = el.value.toUpperCase();
  el.setSelectionRange(pos, pos);
});

$('skuCreate').addEventListener('click', async () => {
  const fields = {
    sku: $('skuSku').value.trim().toUpperCase(),
    title: $('skuTitle').value.trim(),
    barcode: $('skuBarcode').value.trim(),
    retailPrice: Number($('skuRetail').value) || 0,
    purchasePrice: Number($('skuPurchase').value) || 0,
    qty: $('skuQty').value.trim() === '' ? 0 : Number($('skuQty').value),
  };
  const err = validateNewSku(fields, recvItems || (stockCache && stockCache.items) || []);
  if (err) { skuFeedback(err, false); return; }
  skuBusy(true);
  const res = await api.createSku(fields);
  skuBusy(false);
  if (!res.ok) { skuFeedback(res.error || 'Could not create the SKU.', false); return; }
  toast(`Created ${res.sku}`);
  // the shared inventory caches see the new item straight away
  const item = {
    sku: res.sku, title: fields.title, barcode: fields.barcode,
    stockItemId: res.stockItemId, retailPrice: fields.retailPrice,
    purchasePrice: 0, cost: fields.purchasePrice, image: '', category: '', levels: [],
  };
  if (recvItems) {
    recvItems.push(item);
    if (recvBySku) recvBySku.set(res.sku.toLowerCase(), item);
    if (recvByBarcode && fields.barcode) recvByBarcode.set(fields.barcode.toLowerCase(), item);
  }
  const cb = skuDialogCb; // grab before close() clears it
  skuDialogCb = null;
  $('skuDialog').close();
  if (activePage === 'stock') loadStock(); // fresh grid shows the new item
  if (cb) cb(res.sku);
});

$('skuCancel').addEventListener('click', () => $('skuDialog').close());
$('skuDialog').addEventListener('close', () => { skuDialogCb = null; focusScan(); });
$('newSkuBtn').addEventListener('click', () => openNewSkuDialog());

$('recvBtn').addEventListener('click', () => {
  $('recvDialog').showModal();
  enterReceiving();
});
$('recvClose').addEventListener('click', () => $('recvDialog').close());

/* ---------- embedded marketplace browser pane ---------- */

// The pane is a native WebContentsView the main process docks over #bView's
// rectangle. The renderer reserves the space, reports the bounds, and hides
// the pane while any dialog is open (a native view draws above the DOM).
let bPane = { visible: false, width: 480 };
let bReady = false; // config loaded

async function initBrowserPane() {
  const cfg = await api.getConfig();
  const bp = cfg.browserPane || {};
  bPane.width = Math.max(280, Number(bp.width) || 480);
  bPane.visible = !!bp.visible;
  bReady = true;
  applyBrowserPane();
}

function browserAllowed() {
  return !!state && !state.captureOnly; // sync-mode Capture tool
}

function applyBrowserPane() {
  // one native pane, three homes: the dock element relocates between the
  // Capture list, the Returns sheets and the Overview (owner 2026-10-28:
  // Sent to WFS links open inside the app) depending on the active page
  // Orders no longer hosts it (owner 2026-12-09: "we don't need the split
  // screen order thing anymore because we are using the API"); its globe
  // button is gone too. Returns and Overview keep the pane.
  const onPage = activePage === 'returns' || activePage === 'overview';
  const show = bReady && browserAllowed() && bPane.visible && onPage;
  // Returns and Overview dock the pane at PAGE level so it spans the full
  // window height; Capture keeps it inside the list row.
  const host = activePage === 'returns' ? $('returnsPage') : activePage === 'overview' ? $('overviewPage') : $('rowsRow');
  const dock = $('bDock');
  const divider = $('bDivider');
  if (host && dock.parentElement !== host) {
    host.insertBefore(divider, host.firstChild);
    host.insertBefore(dock, divider);
  }
  dock.hidden = !show;
  divider.hidden = !show;
  $('rowsRow').classList.toggle('has-browser', show && activePage === 'capture');
  $('returnsPage').classList.toggle('has-browser', show && activePage === 'returns');
  $('overviewPage').classList.toggle('has-browser', show && activePage === 'overview');
  // compact columns while the sheets share the window with the pane
  document.body.classList.toggle('ret-compact', show && activePage === 'returns');
  // a visible pane with NOTHING loaded (a restart restored it open) used to
  // attach the native view blank — the black rectangle at boot (owner
  // 2026-10-28). Load the Walmart home behind the loading screen instead;
  // while bLoad is active the native view stays detached, so the quiet
  // ring shows in its place until the page has painted.
  if (show && !bLoad.active && $('bDomain').textContent === '—') {
    bShowLoading(`Opening ${channelLabel('walmart')}`);
    api.browserOpenUrl(MARKET_HOME.walmart).then(res => { if (!res.ok) { bHideLoading(); if (res.error) toast(res.error); } });
  }
  if (show) {
    // display-clamp only (the saved width survives): a pane remembered from a
    // wide window must never crush the sheet — the band needs room for its
    // buttons (the vanished Refresh, 2026-08-21) and the list for its columns
    dock.style.width = `${Math.min(bPane.width, Math.max(320, window.innerWidth - 560))}px`;
    // (a negative-margin lift to the search bar was tried 2026-08-13 and
    // reverted same day: the native view overlapped the tab bar when the
    // toolbar wrapped — the pane stays below the toolbar)
    if (activePage === 'capture') { $('capMain').style.width = ''; $('rowsMain').style.width = ''; } // the sheet takes whatever remains
    else $('retMain').style.width = '';
    dock.style.marginTop = '';
  } else {
    dock.style.marginTop = '';
    // widths are a share of the row (v1.20.43), so re-applying after the
    // pane closes always fits — the old pixel clamp is gone.
    // capture's saved width belongs to capMain (band + sheet as ONE column
    // since 2026-08-17); pinning the inner rowsMain froze the grip drag —
    // the outer shell moved, the table did not (owner report 2026-08-25)
    // the Orders list is always full width (owner 2026-10-14: the drag bar "is useless"); an old saved width is dropped
    localStorage.removeItem('captureSheetWidth'); $('capMain').style.width = '';
    $('rowsMain').style.width = ''; // clear the stale inner pin once
    applySheetWidth($('retMain'), 'retSheetWidth');
    if (bLoad.active) bHideLoading(); // collapsing mid-load resets the panel
  }
  if (activePage === 'returns') renderRetLog(); // colspan follows the column count
  syncBrowserBounds();
}

/* ---------- whole-app zoom: Ctrl+scroll, persisted ---------- */
// (the marketplace pane keeps its own separate Ctrl+wheel zoom — this one
// scales the app's UI; the pane bounds re-sync because browserLayout scales
// by the live zoom factor in preload)
// Settings › General › Appearance: Light / Dark / System. Per computer, and
// it applies on the click, without Save (theme.js keeps and applies it)
function syncThemePick() {
  const cur = window.uiTheme ? window.uiTheme.get() : 'light';
  for (const b of $('setTheme').querySelectorAll('button')) {
    const on = b.dataset.v === cur;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  }
}
$('setTheme').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-v]');
  if (!b || !window.uiTheme) return;
  window.uiTheme.set(b.dataset.v);
  syncThemePick();
});

let uiZoomToast = 0;
function uiApplyZoom(z) {
  const applied = api.uiZoom(z);
  try { localStorage.setItem('uiZoom', String(applied)); } catch { /* best effort */ }
  if (bReady) syncBrowserBounds();
  clearTimeout(uiZoomToast);
  uiZoomToast = setTimeout(() => toast(`${Math.round(applied * 100)}%`, 900), 60);
}
window.addEventListener('wheel', (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  const curZ = api.uiZoomGet();
  uiApplyZoom(curZ + (e.deltaY < 0 ? 0.1 : -0.1));
}, { passive: false });
// Ctrl+0 snaps back to 100%
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === '0') { e.preventDefault(); uiApplyZoom(1); }
});
// the app menu's zoom items (Cmd/Ctrl +, −, 0) land here so the native
// pane's bounds re-sync — the raw Electron menu roles skipped that and the
// marketplace pane overlapped the sheet after a menu zoom (owner 2026-09-17)
api.on('ui:zoom', (d) => {
  const dir = (d && d.dir) || 'reset';
  uiApplyZoom(dir === 'reset' ? 1 : api.uiZoomGet() + (dir === 'in' ? 0.1 : -0.1));
});
try {
  const savedZ = Number(localStorage.getItem('uiZoom'));
  if (savedZ && Math.abs(savedZ - 1) > 0.01) api.uiZoom(savedZ);
} catch { /* default zoom */ }

// coalesce bounds updates (resize, divider drag, dialogs) into one per frame
let bSyncQueued = false;

function syncBrowserBounds() {
  if (bSyncQueued) return;
  bSyncQueued = true;
  requestAnimationFrame(() => {
    bSyncQueued = false;
    alignCaptureToolbar(); // the find bar tracks the sheet column's edges
    // the native view yields to dialogs, the DOM loading panel, AND divider
    // drags - while it is frontmost it swallows mousemove, killing the drag.
    // EXCEPTION: the receive popup docked beside the pane — the owner wants
    // the marketplace visible while receiving (2026-08-08)
    const blockingDialog = [...document.querySelectorAll('dialog[open]')]
      .some(d => !(d.id === 'retRecvDialog' && d.classList.contains('beside-pane')));
    if ($('bDock').hidden || blockingDialog || bLoad.active || bDrag) {
      api.browserLayout({ visible: false });
      return;
    }
    const r = $('bView').getBoundingClientRect();
    // the native view can never reach past its dock or onto the sheet,
    // whatever the measurement says (owner 2026-10-08: the pane "keeps
    // breaking" — parked over the capture list's first columns). The dock
    // clips its DOM children; the native view gets the same clip here, and
    // the sheet column's left edge is a hard stop.
    const d = $('bDock').getBoundingClientRect();
    const sheet = activePage === 'returns' ? $('retMain') : $('capMain');
    const sheetLeft = sheet && !sheet.hidden ? sheet.getBoundingClientRect().left : Infinity;
    const right = Math.min(r.right, d.right, sheetLeft - 2, window.innerWidth);
    const bottom = Math.min(r.bottom, d.bottom, window.innerHeight);
    const x = Math.max(0, r.left);
    const y = Math.max(0, r.top);
    const width = Math.max(0, right - x);
    const height = Math.max(0, bottom - y);
    if (width < 40 || height < 40) { api.browserLayout({ visible: false }); return; }
    api.browserLayout({ visible: true, x, y, width, height });
  });
}
// the main process asks for a re-measure after a window resize, maximize
// or zoom change it saw first — the observers usually beat it, this is
// the backstop
api.on('browser:resync', () => { if (!$('bDock').hidden) syncBrowserBounds(); });

// dialogs float above the DOM but under a native view: hide the pane while
// any <dialog> is open, restore it on close
const _showModal = HTMLDialogElement.prototype.showModal;
HTMLDialogElement.prototype.showModal = function (...args) {
  const out = _showModal.apply(this, args);
  syncBrowserBounds();
  wlSiteSync();
  return out;
};
// capture-phase so it covers every dialog, including ones created later
// ('close' does not bubble; a startup querySelectorAll missed new dialogs)
document.addEventListener('close', (e) => {
  if (e.target instanceof HTMLDialogElement) { syncBrowserBounds(); wlSiteSync(); }
}, true);

new ResizeObserver(() => syncBrowserBounds()).observe($('bView'));
// belt and braces: anything that reflows the layout without tripping the
// observers (the menu zoom roles did, 2026-09-17) self-heals within a
// second — the native pane can never stay parked over the sheet
setInterval(() => { if (!$('bDock').hidden) syncBrowserBounds(); }, 1000);
window.addEventListener('resize', () => {
  // shrinking the window re-clamps the pane so the sheet side never vanishes
  if (!$('bDock').hidden) applyBrowserPane();
  else syncBrowserBounds();
});


$('bCollapse').addEventListener('click', () => {
  bPane.visible = false;
  api.setConfig({ browserPane: { visible: false } });
  applyBrowserPane();
});

// divider drag, persisted to config like the sheet widths
let bDrag = null;

$('bDivider').addEventListener('mousedown', (e) => {
  e.preventDefault();
  bDrag = { startX: e.clientX, startW: $('bDock').offsetWidth };
  $('bDivider').classList.add('is-active');
  syncBrowserBounds(); // hide the native view for the duration of the drag
});

window.addEventListener('mousemove', (e) => {
  if (!bDrag) return;
  const max = Math.max(320, window.innerWidth - 560); // the sheet keeps real room (was 380 — too little for the band's buttons)
  bPane.width = Math.min(max, Math.max(280, bDrag.startW + (e.clientX - bDrag.startX)));
  $('bDock').style.width = `${bPane.width}px`;
  syncBrowserBounds();
});

window.addEventListener('mouseup', () => {
  if (!bDrag) return;
  bDrag = null;
  $('bDivider').classList.remove('is-active');
  api.setConfig({ browserPane: { width: bPane.width } });
  syncBrowserBounds(); // the native view returns at the new width
});

// double-click the divider: back to the default split, like the sheet grips
$('bDivider').addEventListener('dblclick', () => {
  bPane.width = 480;
  api.setConfig({ browserPane: { width: 480 } });
  applyBrowserPane();
});

// manual navs get the generic loading treatment
const bManualNav = (action) => {
  bShowLoading('Loading…');
  api.browserNav(action);
};
$('bBack').addEventListener('click', () => bManualNav('back'));
$('bFwd').addEventListener('click', () => bManualNav('forward'));
$('bReload').addEventListener('click', () => bManualNav('reload'));
$('bPrint').addEventListener('click', () => api.browserPrint());

// pane zoom: buttons here, Ctrl+wheel in main; the % chip resets to 100
$('bZoomIn').addEventListener('click', () => api.browserZoom('in'));
$('bZoomOut').addEventListener('click', () => api.browserZoom('out'));
$('bZoomPct').addEventListener('click', () => api.browserZoom('reset'));

api.on('browser:zoom', ({ factor }) => {
  const pct = Math.round((Number(factor) || 1) * 100);
  $('bZoomPct').textContent = `${pct}%`;
  $('bZoomPct').hidden = pct === 100; // chip only shows when zoomed
});

api.on('browser:state', (s) => {
  $('bDomain').textContent = s.domain || '—'; // domain only, never the raw URL
  $('bDomain').classList.toggle('is-loading', !!s.loading);
  $('bBack').disabled = !s.canGoBack;
  $('bFwd').disabled = !s.canGoForward;
  if (bLoad.active && !bLoad.failed && s.domain) $('bLoadDomain').textContent = s.domain;
});

// one-click marketplace homes: the pane's persistent session means the
// saved seller logins are already active
const MARKET_HOME = {
  walmart: 'https://seller.walmart.com/orders/manage-orders',
  ebay: 'https://www.ebay.com/sh/ord',
  temu: 'https://seller.temu.com/',
};

// the globe opens a NATIVE menu (chips replaced at the owner's request,
// 2026-08-07) — native because the marketplace page draws above the DOM
// and would cover an HTML dropdown
$('bGlobe').addEventListener('click', () => api.browserPlatformMenu());

/* pane loading screen: while a page loads, the native view hides and this
   DOM panel fills the reserved space (canvas bg, accent spinner, no URLs) */

const bLoad = { active: false, failed: false, timer: null };

function bShowLoading(label) {
  bLoad.active = true;
  bLoad.failed = false;
  clearTimeout(bLoad.timer);
  // guard: a page that never fires loadend must not leave the pane stuck
  bLoad.timer = setTimeout(() => { if (bLoad.active && !bLoad.failed) bHideLoading(); }, 20000);
  $('bLoadLabel').textContent = label;
  $('bLoadLabel').hidden = false;
  $('bLoadSpin').hidden = false;
  const dom = $('bDomain').textContent;
  $('bLoadDomain').textContent = dom === '—' ? '' : dom;
  $('bLoadErr').hidden = true;
  $('bLoadPanel').hidden = false;
  syncBrowserBounds();
}

function bHideLoading() {
  clearTimeout(bLoad.timer);
  bLoad.active = false;
  bLoad.failed = false;
  $('bLoadPanel').hidden = true;
  syncBrowserBounds();
}

function bShowLoadError(message) {
  if (!bLoad.active) return;
  bLoad.failed = true;
  clearTimeout(bLoad.timer);
  $('bLoadSpin').hidden = true;
  $('bLoadLabel').hidden = true;
  $('bLoadErrText').textContent = message || 'The page failed to load.';
  $('bLoadErr').hidden = false;
  syncBrowserBounds(); // the view stays hidden behind the error panel
}

api.on('browser:loadstart', ({ domain }) => {
  if ($('bDock').hidden) return;
  if (!bLoad.active) bShowLoading('Loading…'); // page-initiated / manual navs
  if (!bLoad.failed && domain) $('bLoadDomain').textContent = domain;
});

api.on('browser:loadend', () => {
  if (bLoad.active && !bLoad.failed) bHideLoading();
});

api.on('browser:loadfail', ({ desc, domain }) => {
  if ($('bDock').hidden) return;
  if (!bLoad.active) bShowLoading('Loading…');
  if (domain) $('bLoadDomain').textContent = domain;
  bShowLoadError(desc ? `Could not load the page (${desc}).` : 'Could not load the page.');
});

$('bLoadRetry').addEventListener('click', () => {
  bShowLoading('Loading…');
  api.browserNav('reload');
});

api.on('browser:download', ({ file, state: dlState }) => {
  toast(dlState === 'completed' ? `Downloaded ${file}` : `Download ${dlState}: ${file}`, 3500);
});

/* ---------- stock page ---------- */

let stockCache = null;
let stockPendingSearch = ''; // SKU to prefill when the Stock page opens next

/* condition view chips: config-driven filters over SKU/title (AND with search) */

let stockViews = null; // loaded once from config.stockViews
// built-in "New" view: brand-new sealed stock has NO condition marker in the
// SKU/title, so it filters as "matches none of the configured views"
const STOCK_VIEW_NEW = { label: 'New', plain: true, tint: 'green' };
let stockActiveView = null; // null = All
let stockWfsActive = false; // WFS view: read-only levels at the Walmart-managed location
let stockLowActive = false; // Low stock view: Available below the minimum level
let stockDsActive = false; // DropShip program view: pads + velocity + BUY signals
let stockUnlistedActive = false; // in-stock SKUs no marketplace can sell
let chLinked = null; // { walmart: Set(stockItemId), ebay: Set, temu: Set } | null
let chSkuMap = null; // { stockItemId: [channel SKUs] } — the search box matches these too
let chLinkedLoading = false;

async function loadChLinked() {
  if (chLinkedLoading || chLinked || (state && state.captureOnly)) return;
  chLinkedLoading = true;
  try {
    const res = await api.mappingLinkedSets();
    if (res.ok) {
      chLinked = {};
      for (const [k, ids] of Object.entries(res.sets || {})) chLinked[k] = new Set(ids);
      chSkuMap = {};
      for (const [id, list] of Object.entries(res.chskus || {})) chSkuMap[id] = list.map(s => String(s));
      if (activePage === 'stock' && stockCache) { renderStockChips(); renderStock(); }
    }
  } finally {
    chLinkedLoading = false;
  }
}

// (the "MISSING LISTINGS  Walmart 2 · …" subline and its per-channel gap
// filter were removed at the owner's request 2026-09-12 — the Unlisted
// view with its per-row channel chips is the one listings nag now)
let dsPads = null; // { SKU: padQty } from config
let reorderStats = null; // per-SKU velocity / suggestions from dropship:stats
let reorderMeta = { leadTimeDays: 7, coverDays: 21 };
let reorderLoading = false;

async function loadReorderStats() {
  if (reorderLoading) return;
  reorderLoading = true;
  try {
    const cfg = await api.getConfig();
    dsPads = cfg.dropshipPads || {};
    const res = await api.dropshipStats();
    if (res.ok) {
      reorderStats = res.stats;
      reorderMeta = { leadTimeDays: res.leadTimeDays, coverDays: res.coverDays, suggest: (cfg.reorder || {}).suggest !== false };
    }
    if (activePage === 'stock' && stockCache) { renderStockChips(); renderStock(); }
  } finally {
    reorderLoading = false;
  }
}

// suggestion worth showing: exists, mature, and meaningfully different from
// the current Min. Dropship SKUs with zero owned stock suggest nothing —
// the DS BUY signal owns them, the low-stock alarm must stay silent.
function minSuggestionFor(it, l) {
  if (!reorderStats || !dsPads || reorderMeta.suggest === false) return null;
  const s = reorderStats[String(it.sku).toUpperCase()];
  if (!s || s.tooNew || s.suggestMin === null) return null;
  const pad = Number(dsPads[String(it.sku).toUpperCase()]) || 0;
  if (pad > 0 && (Number(l.stockLevel) || 0) === 0) return null;
  const cur = Number(l.minimumLevel) || 0;
  const diff = Math.abs(s.suggestMin - cur);
  if (diff < 2) return null;
  if (cur > 0 && diff / cur <= 0.2) return null;
  return s.suggestMin;
}

// Available < Min (and a minimum is actually set) at the primary warehouse
function stockIsLow(it) {
  if (!stockCache) return false;
  const l = (it.levels || []).find(x => x.locationId === stockCache.locationId);
  return !!(l && l.minimumLevel > 0 && l.available < l.minimumLevel);
}

function stockLowCount() {
  if (!stockCache) return 0;
  return (stockCache.items || []).filter(stockIsLow).length;
}

// The WFS FULFILLED location, discovered from the loaded inventory's level
// rows by name (no hardcoded GUID - survives a re-created location).
function stockWfsLocation() {
  if (!stockCache) return null;
  for (const it of stockCache.items || []) {
    for (const l of it.levels || []) {
      if (/wfs/i.test(l.locationName || '')) return { id: l.locationId, name: l.locationName };
    }
  }
  return null;
}

function stockViewMatch(it, pattern) {
  try {
    const re = new RegExp(pattern, 'i');
    return re.test(it.sku || '') || re.test(it.title || '');
  } catch {
    return true; // invalid user regex: filter nothing rather than everything
  }
}

async function loadStockViews() {
  if (stockViews === null) {
    const cfg = await api.getConfig();
    stockViews = (Array.isArray(cfg.stockViews) ? cfg.stockViews : [])
      .filter(v => v && v.label && v.pattern);
  }
  renderStockChips();
}

function renderStockChips() {
  const box = $('stockChips');
  const views = stockViews || [];
  const wfsLoc = stockWfsLocation();
  const lowCount = stockLowCount();
  box.hidden = views.length === 0 && !wfsLoc && !lowCount && !stockLowActive
    && (!state || state.captureOnly); // sync mode always shows the DropShip chip
  // the view chips share one main-menu style tray; Unlisted sits outside it
  // as the amber alert pill (it flags work, it isn't a view you live in)
  // NB: NOT "stock-tray" — that class is the per-row hover action tray and
  // ships visibility:hidden (the collision blanked this whole toolbar once)
  // Unlisted on: the condition chips slice the gap list, so each carries
  // its own gap count and the tray highlights the active slice
  let unlCnt = null;
  if (stockUnlistedActive) {
    const live = unlMissingRows().filter(d => d.missing.some(ch => !chanSkipKind(d.sku, ch)));
    const inView = (v) => live.filter(d => !v ? true : (v.plain
      ? !views.some(x => stockViewMatch(d, x.pattern))
      : stockViewMatch(d, v.pattern))).length;
    unlCnt = { all: inView(null), new: inView(STOCK_VIEW_NEW), views: views.map(v => inView(v)) };
  }
  // counts live in the tooltips, not the labels: inline counts widened the
  // tray whenever Unlisted toggled and shifted the whole band (owner
  // 2026-09-15, "it keeps adjusting the container") — the summary line
  // under the band still counts the active slice out loud
  box.innerHTML = '<div class="chip-tray">' + [
    `<button class="view-chip ${(stockUnlistedActive ? !stockActiveView : !(stockActiveView || stockWfsActive || stockLowActive || stockDsActive)) ? 'is-active' : ''}" data-view=""${unlCnt ? ` title="Every SKU missing a listing, any condition — ${unlCnt.all}"` : ''}>All</button>`,
    ...(views.length ? [
      `<button class="view-chip ${stockActiveView === STOCK_VIEW_NEW ? 'is-active' : ''} tint-green" data-view="new" title="${unlCnt ? `Only brand-new SKUs missing a listing — ${unlCnt.new}` : 'Show only brand-new items — SKUs without a condition marker'}">New</button>`,
    ] : []),
    ...views.map((v, i) =>
      `<button class="view-chip ${stockActiveView === v ? 'is-active' : ''}${v.tint ? ` tint-${esc(v.tint)}` : ''}" data-view="${i}" title="${unlCnt ? `Only ${esc(v.label)} SKUs missing a listing — ${unlCnt.views[i]}` : `Show only ${esc(v.label)} items`}">${esc(v.label)}</button>`),
    // (the Low stock chip was removed at the owner's request 2026-08-06 —
    // the low-stock ALERTS and red Available tints stay)
    ...(wfsLoc
      ? [`<button class="view-chip ${stockWfsActive ? 'is-active' : ''}" data-view="wfs" title="Stock at ${esc(wfsLoc.name)} — Walmart-managed, read-only (fed by Walmart's own connection)">WFS</button>`]
      : []),
    ...(!state || state.captureOnly ? [] : [
      `<button class="view-chip ${stockDsActive ? 'is-active' : ''}" data-view="ds" title="The dropship program: pads, sales pace, and BUY signals">DropShip${dsPads && Object.keys(dsPads).length ? ` · ${Object.keys(dsPads).length}` : ''}</button>`,
    ]),
  ].join('') + '</div>'
    // only exists while there is something to fix — in-stock SKUs no
    // marketplace can currently sell
    + ((unlistedDetail || chLinked) && unlActiveDetail().length
      ? `<button class="view-chip chip-unlisted ${stockUnlistedActive ? 'is-active' : ''}" data-view="unl" title="In-stock SKUs missing a marketplace listing on at least one channel — New included">Unlisted · ${unlActiveDetail().length}</button>`
      : '');
  // the Shelf pointer only appears with a condition view on — selling
  // history lives there, not as extra columns here (owner 2026-08-25)
  $('stockShelfLink').hidden = !(stockActiveView && stockActiveView !== STOCK_VIEW_NEW && !stockUnlistedActive);
}

$('stockChips').addEventListener('click', (e) => {
  const chip = e.target.closest('.view-chip');
  if (!chip) return;
  const wasUnlisted = stockUnlistedActive;
  stockDsActive = false;
  stockUnlistedActive = false;
  if (chip.dataset.view === 'unl') {
    // the pill toggles: on = the gap list, off = back to the plain All view
    // (the condition chips no longer leave Unlisted, so the pill is the exit)
    stockUnlistedActive = !wasUnlisted;
    stockWfsActive = false;
    stockLowActive = false;
    stockActiveView = null;
  } else if (chip.dataset.view === 'wfs') {
    stockWfsActive = true;
    stockLowActive = false;
    stockActiveView = null;
    // sorted column may not exist in this view - fall back to units
    if (!['sku', 'stockLevel', 'home'].includes(stockSort.key)) stockSort = { key: 'stockLevel', dir: -1 };
  } else if (chip.dataset.view === 'low') {
    stockLowActive = true;
    stockWfsActive = false;
    stockActiveView = null;
    if (stockSort.key === 'home') stockSort = stockSortDefault();
  } else if (chip.dataset.view === 'ds') {
    stockDsActive = true;
    stockWfsActive = false;
    stockLowActive = false;
    stockActiveView = null;
    if (!reorderStats) loadReorderStats();
  } else {
    stockWfsActive = false;
    stockLowActive = false;
    // with Unlisted on, the condition chips SLICE the unlisted list instead
    // of leaving it — press the amber pill off to get the plain views back
    // (owner 2026-09-15, from the approved unlisted-cond-filter mockup)
    stockUnlistedActive = wasUnlisted;
    stockActiveView = chip.dataset.view === 'new' ? STOCK_VIEW_NEW
      : chip.dataset.view === '' ? null : (stockViews || [])[Number(chip.dataset.view)] || null;
    if (stockSort.key === 'home') stockSort = stockSortDefault();
  }
  renderStockChips();
  renderStock();
  $('stockList').scrollTop = 0; // a deliberate view change starts at the top
});

// remove a SKU from the dropship program: right-click its row in the view
$('stockList').addEventListener('contextmenu', (e) => {
  const row = e.target.closest('tr[data-dsrow]');
  if (!row) return;
  e.preventDefault();
  removeDsSku(row.dataset.dsrow);
});

$('minApplyAll').addEventListener('click', async () => {
  const btn = $('minApplyAll');
  let pending = [];
  try { pending = JSON.parse(btn.dataset.pending || '[]'); } catch { /* nothing queued */ }
  if (!pending.length) return;
  if (!confirm(`Write ${pending.length} suggested minimum${pending.length === 1 ? '' : 's'} to Linnworks?\nEach one becomes that SKU's low-stock alert threshold.`)) return;
  btn.disabled = true;
  btn.textContent = 'Applying…';
  const res = await api.reorderApply(pending);
  btn.disabled = false;
  if (!res.ok) { toast(res.error || 'Apply failed'); renderStock(); return; }
  toast(`Minimums applied to ${res.applied} SKU${res.applied === 1 ? '' : 's'}${res.errors.length ? ` — ${res.errors.length} failed` : ''}`);
  loadStock(); // fresh levels reflect the new Mins everywhere
});

api.on('reorder:applied', ({ summary }) => toast(summary, 7000));
api.on('app:notice', ({ message }) => toast(message, 7000));

// condition SKUs that just inherited the New listing's photo (background
// pass in main after each stock load): patch the cached items so the grid
// fills in the thumbnails without another refresh
api.on('stock:imgInherited', (d) => {
  const pairs = (d && d.pairs) || [];
  if (!stockCache || !pairs.length) return;
  const byUpper = new Map(pairs.map(p => [String(p.sku).toUpperCase(), p.image]));
  let touched = false;
  for (const it of stockCache.items || []) {
    const img = byUpper.get(String(it.sku).toUpperCase());
    if (img && !it.image) { it.image = img; touched = true; }
  }
  if (touched && activePage === 'stock') renderStock();
});

// e2e/screenshot helper: seed the stock sheet without Linnworks
function stockSeed(data) {
  stockCache = data;
  renderStock();
}

/* natural SKU order (owner pick 2026-11-10, Option B of the stock-grouped
   sketches): model → storage as a NUMBER → color, so 512GB follows 256GB
   (alphabetical put 1TB first) and each family reads as one block. SKUs
   without a storage token (accessories…) sort by plain name within their
   model. In the All view a condition rank stacks the blocks New → Open
   Box → Used → Scrap, never mixed, whatever column is sorted. */
function skuCondRank(sku) {
  const s = String(sku || '').toUpperCase();
  return s.startsWith('OPEN-BOX-') ? 1 : s.startsWith('USED-') ? 2 : s.startsWith('SCRAP-') ? 3 : 0;
}
const skuNaturalCache = new Map(); // parsed keys, keyed by upper-cased SKU
function skuNaturalKey(sku) {
  const s = String(sku || '').toUpperCase();
  let k = skuNaturalCache.get(s);
  if (k) return k;
  const toks = s.replace(/^(OPEN-BOX|USED|SCRAP)-/, '').split('-');
  const si = toks.findIndex(t => /^\d+(?:GB|TB)$/.test(t));
  k = {
    model: si < 0 ? toks.join('-') : toks.slice(0, si).join('-'),
    storage: si < 0 ? 0 : parseInt(toks[si], 10) * (toks[si].endsWith('TB') ? 1024 : 1),
    rest: si < 0 ? '' : toks.slice(si + 1).join('-'),
  };
  skuNaturalCache.set(s, k);
  return k;
}
function skuNaturalCmp(a, b) {
  const ka = skuNaturalKey(a);
  const kb = skuNaturalKey(b);
  return ka.model.localeCompare(kb.model, undefined, { numeric: true })
    || (ka.storage - kb.storage)
    || ka.rest.localeCompare(kb.rest, undefined, { numeric: true })
    || String(a).localeCompare(String(b));
}

// column sort: key + direction, toggled by clicking headers
const STOCK_COLS = {
  sku: { label: 'SKU', get: r => r.sku, text: true },
  // the item's cost (Linnworks purchase price) — only on stations with the
  // Cost tick (owner 2026-10-05); sits right after the SKU
  cost: { label: 'Cost', get: r => Number(r.cost) || 0 },
  stockLevel: { label: 'In stock', get: r => r.l.stockLevel },
  inOrders: { label: 'In orders', get: r => r.l.inOrders },
  minimumLevel: { label: 'Min', get: r => r.l.minimumLevel },
  available: { label: 'Available', get: r => r.l.available },
  // WFS view only: your own warehouse count beside Walmart's
  home: { label: 'At warehouse', get: r => (r.home ? r.home.stockLevel : 0) },
};
// the opening order: In stock, highest first (owner 2026-11-12; natural SKU
// order from 2026-11-10 is one click away on the SKU header)
const stockSortDefault = () => ({ key: 'stockLevel', dir: -1 });
let stockSort = stockSortDefault();

// user-adjusted column widths, persisted across sessions
let stockColWidths = {};
try { stockColWidths = JSON.parse(localStorage.getItem('stockColWidths') || '{}'); } catch { /* fresh start */ }

// user-arranged column ORDER for the main sheet, persisted (owner request
// 2026-08-12: drag a header to move the column)
// Min left the grid 2026-10-10 (owner: "unnecessary"); minimums still drive
// the Low chip and the Below-minimum tint, and old saved orders drop the key
const STOCK_COL_DEFAULT = ['sku', 'cost', 'stockLevel', 'inOrders', 'available'];
const costOn = () => !!(state && state.pages && state.pages.cost);
const fmtCost = (v) => Number(v) > 0 ? `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';
let stockColOrder = STOCK_COL_DEFAULT.slice();
try {
  const saved = JSON.parse(localStorage.getItem('stockColOrder') || 'null');
  // tolerate old saves when columns are added/removed later
  if (Array.isArray(saved)) {
    stockColOrder = saved.filter(k => STOCK_COL_DEFAULT.includes(k));
    for (const k of STOCK_COL_DEFAULT) if (!stockColOrder.includes(k)) stockColOrder.push(k);
  }
} catch { /* fresh start */ }

// while the search box has text, columns hold the width they had when
// typing began — auto table layout re-measured every keystroke and the
// whole sheet shifted under the cursor (owner 2026-09-14)
let stockFreezeWidths = null;

function stockTh(key, extraClass = '', labelOverride = '') {
  const col = STOCK_COLS[key];
  const arrow = stockSort.key === key ? (stockSort.dir < 0 ? ' ▾' : ' ▴') : '';
  return `<th class="sortable ${extraClass}" draggable="true" data-sort="${key}" title="Click to sort · drag edge to resize · drag the header to move the column">${labelOverride || col.label}${arrow}<span class="col-grip" data-grip="${key}"></span></th>`;
}

// widths the sheet settled on THIS session, per column: the first render
// (the All view — every condition SKU included, so the widest content)
// pins the columns the user never dragged, and chip flips / searches /
// lazy badge loads stop re-deciding them. A fresh Linnworks load or a
// grip double-click re-measures.
let stockColAuto = {};

// THE root cause of every "columns reset / go wide / all equal" report:
// the page's CSP (style-src 'self') SILENTLY DROPS style="" attributes
// that arrive via innerHTML, so widths stockTh used to inline — dragged,
// frozen, or pinned — never applied on a re-render; under the is-frozen
// fixed table layout that left NO widths at all and the browser split
// the columns equally (owner 2026-09-16, "suddenly goes wide and makes
// the length of the columns all different"). Setting th.style from JS is
// the one styling path the CSP allows, so every width lands here, after
// every header rebuild.
function applyStockColWidths() {
  const ths = [...document.querySelectorAll('#stockList th[data-sort]')];
  ths.forEach(th => {
    const key = th.dataset.sort;
    const w = stockColAuto[key] || stockColWidths[key] || (stockFreezeWidths && stockFreezeWidths[key]);
    th.style.width = w ? `${w}px` : '';
    th.style.minWidth = w ? `${w}px` : '';
    th.style.maxWidth = w ? `${w}px` : '';
  });
  // first render after a load (or a column reset): freeze the geometry the
  // sheet ACTUALLY got. Auto layout stretches columns past their pins to
  // fill the window, and the is-frozen fixed layout scales pins its own
  // way — pinning the MEASURED widths is what makes browsing, searching
  // and chip-flipping agree pixel for pixel.
  if (ths.length && ths.some(th => !stockColAuto[th.dataset.sort])) {
    ths.forEach(th => { stockColAuto[th.dataset.sort] = th.offsetWidth; });
  }
}

let stockLoading = false; // a reload in flight: lazy badge loads wait for it

async function loadStock(opts = {}) {
  // a grid from an earlier visit draws at once and the fresh levels replace
  // it when Linnworks answers (owner 2026-10-08: the click from the
  // Overview "always lags"); only the first open shows the spinner
  const warm = !!(stockCache && stockCache.items && !opts.fresh);
  stockLoading = true;
  if (warm) {
    renderStockChips();
    renderStock();
  } else {
    $('stockList').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
    $('stockSummary').textContent = '';
  }
  loadStockDeltas(); // day-over-day sales deltas fill in lazily, never blocking
  loadStockHistToday(); // stock-history dots on the tray clocks, same lazy pattern
  loadReorderStats(); // pads + velocity + Min suggestions, same lazy pattern
  loadUnlisted(); // "not listed" markers on condition SKUs holding returns
  loadChLinked(); // per-channel link sets for the "No eBay/Walmart" chips
  const res = await api.getStock({ fresh: !!opts.fresh });
  stockLoading = false;
  if (!res.ok) {
    if (warm) { toast(res.error || 'Could not refresh stock — showing the last grid.', 4000); return; }
    $('stockList').innerHTML = `<p class="dlg-note">${esc(res.error || 'Could not load stock.')}</p>`;
    return;
  }
  stockCache = res;
  // the column pins survive a reload (owner 2026-09-23: "it keeps shifting
  // whenever I go in and out of the tab") — every tab entry reloads the
  // grid, and re-measuring each time froze whatever badges had happened to
  // arrive by then. Pins now last the session; a grip double-click or a
  // new column re-measures.
  renderStockChips(); // the WFS + Low stock chips appear once data allows
  renderStock();
}

/* day-over-day sales delta beside each SKU: units sold today vs yesterday,
   from the Sales tab's processed-orders cache (a 2-day query is a subrange
   of any loaded Sales period, so it is usually served from memory) */

let stockDeltas = null; // { sku: { today, yesterday } } | null = not loaded

// local yyyy-mm-dd of a processed-order timestamp
function salesDayKey(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// pure, e2e-testable: what the tiny delta renders as. null = render nothing.
function salesDeltaText(today, yesterday) {
  const t = Number(today) || 0;
  const y = Number(yesterday) || 0;
  if (!t && !y) return null;
  if (!y) return { text: 'new', cls: 'is-pos' }; // sold today, none yesterday
  const pct = Math.round(((t - y) / y) * 100);
  if (pct === 0) return { text: '0%', cls: 'is-flat' };
  return { text: `${pct > 0 ? '+' : ''}${pct}%`, cls: pct > 0 ? 'is-pos' : 'is-neg' };
}

let stockDeltasBusy = false;

async function loadStockDeltas() {
  if (stockDeltasBusy) return;
  stockDeltasBusy = true;
  try {
    const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = day(new Date());
    const yesterday = day(new Date(Date.now() - 86400000));
    const res = await api.salesQuery(yesterday, today);
    if (!res.ok) return; // capture-only / offline: the grid simply shows no deltas
    const map = {};
    for (const l of res.lines || []) {
      const d = salesDayKey(l.processedOn);
      if (d !== today && d !== yesterday) continue;
      const m = map[l.sku] || (map[l.sku] = { today: 0, yesterday: 0 });
      m[d === today ? 'today' : 'yesterday'] += Number(l.qty) || 0;
    }
    stockDeltas = map;
    if (activePage === 'stock' && stockCache && !stockLoading) renderStock(); // fill in lazily
  } finally {
    stockDeltasBusy = false;
  }
}

function renderStock() {
  wxLoadConversions(); // the rows' Converting tags (throttled, re-renders once)
  if (!stockCache) return;
  // an inline pad/stock edit is open and focused: redrawing the table now
  // would destroy it mid-type (the lazy delta/reorder/unlisted loaders all
  // land here) — the edit's own commit re-renders when it finishes
  const ae = document.activeElement;
  if (ae && ae.classList && ae.classList.contains('stock-edit')) return;
  // background refreshes (deltas, reorder stats, unlisted markers, link
  // sets) redraw this table: the sheet must stay where the user scrolled
  // it, not snap back to the top on every arrival
  const keepScroll = $('stockList').scrollTop;
  if (stockDsActive) { renderDropshipView(); $('stockList').scrollTop = keepScroll; return; }
  if (stockUnlistedActive) { renderUnlistedView(); $('stockList').scrollTop = keepScroll; return; }
  const q = $('stockSearch').value.trim().toLowerCase();
  // the search also answers to a marketplace's OWN SKU (owner request
  // 2026-09-16): the linked channel SKU strings ride the hourly unlisted
  // scan, so a link made minutes ago may need a Refresh to become findable
  const chSkuHit = (it) => {
    if (!q || !chSkuMap || !it.stockItemId) return '';
    return (chSkuMap[it.stockItemId] || []).find(s => skuMatch(s, q)) || '';
  };
  // WFS view reads the Walmart-managed location; everything else reads the
  // primary warehouse. WFS numbers are Walmart's own (read-only here).
  const wfsLoc = stockWfsActive ? stockWfsLocation() : null;
  const locId = wfsLoc ? wfsLoc.id : stockCache.locationId;
  const EMPTY_LVL = { stockLevel: 0, inOrders: 0, due: 0, minimumLevel: 0, available: 0 };
  const rows = stockCache.items
    .map(it => ({
      ...it,
      l: it.levels.find(x => x.locationId === locId) || EMPTY_LVL,
      // WFS view shows your own warehouse count alongside Walmart's
      home: wfsLoc ? (it.levels.find(x => x.locationId === stockCache.locationId) || EMPTY_LVL) : null,
    }))
    .filter(it => !wfsLoc || it.l.stockLevel || it.l.available)
    .filter(it => !stockLowActive || stockIsLow(it))
    .filter(it => !stockActiveView || (stockActiveView.plain
      ? !(stockViews || []).some(v => stockViewMatch(it, v.pattern))
      : stockViewMatch(it, stockActiveView.pattern)))
    .filter(it => !q
      || skuMatch(it.sku, q)
      || skuMatch(it.title, q)
      || skuMatch(it.barcode, q)
      || skuMatch(it.category, q)
      || !!chSkuHit(it))
    .sort((a, b) => {
      // the All view never mixes conditions (owner 2026-11-10): New stacks
      // above Open Box, then Used, then Scrap, whatever column is sorted —
      // a condition chip or the WFS view shows one slice, so no rank there
      if (!stockActiveView && !wfsLoc) {
        const cr = skuCondRank(a.sku) - skuCondRank(b.sku);
        if (cr) return cr;
      }
      const col = STOCK_COLS[stockSort.key] || STOCK_COLS.stockLevel;
      const av = col.get(a);
      const bv = col.get(b);
      const cmp = stockSort.key === 'sku' ? skuNaturalCmp(av, bv)
        : col.text ? String(av).localeCompare(String(bv)) : (av - bv);
      return (cmp * stockSort.dir) || skuNaturalCmp(a.sku, b.sku);
    });
  const tip = document.querySelector('#stockHint .stock-tip');
  if (tip) tip.hidden = !!wfsLoc; // the WFS column is Walmart's, not correctable
  const units = rows.reduce((s, r) => s + r.l.stockLevel, 0);
  $('stockSummary').textContent = wfsLoc
    ? `${rows.length} SKUs · ${units.toLocaleString()} units at ${wfsLoc.name} — Walmart's counts; the warehouse column is yours`
    : stockLowActive
        ? `${rows.length} SKU${rows.length === 1 ? '' : 's'} below minimum · ${units.toLocaleString()} units left`
        : `${rows.length} SKUs · ${units.toLocaleString()} units${stockActiveView ? ` · ${stockActiveView.label} view` : ''}`;
  const imgCell = (r) => `<td class="cell-img"><button class="img-btn" data-imgsku="${esc(r.sku)}" data-sid="${esc(r.stockItemId || '')}" title="${r.image ? 'Click to add another image' : 'Click to add an image'}">${r.image ? `<img class="stock-img" src="${esc(r.image)}" loading="lazy" alt="" />` : '<span class="stock-img stock-img-none">+</span>'}</button></td>`;
  // tiny day-over-day sales delta beside the SKU, filled in once the sales
  // cache answers; nothing renders when there were no sales either day
  const deltaHtml = (r) => {
    const d = stockDeltas && stockDeltas[r.sku];
    const dt = d ? salesDeltaText(d.today, d.yesterday) : null;
    return dt
      ? `<span class="stock-delta mono ${dt.cls}" title="sold ${d.today} today vs ${d.yesterday} yesterday">${dt.text}</span>`
      : '';
  };
  // chart button: 30-day sales dialog; days-of-cover uses the warehouse
  // available (in WFS view r.home is the warehouse, elsewhere r.l is)
  // "+ DS" enrolls a SKU into the dropship program (pad 10) right from here
  const dsAdd = (r) => (state && !state.captureOnly && dsPads && !(String(r.sku).toUpperCase() in dsPads))
    ? `<button class="stock-ds-add" data-dssku="${esc(r.sku)}" title="Add to the dropship program: keeps 10 at DropShip so the listing stays live with zero warehouse stock">+ DS</button>`
    : '';
  // design B (owner pick 2026-08-08): actions live in a floating tray that
  // appears on row hover — chart, "DS" enrollment, delete — one click each
  const trayHtml = (r) => {
    const ds = (state && !state.captureOnly && dsPads && !(String(r.sku).toUpperCase() in dsPads))
      ? `<button class="stock-ds-add tray-ds" data-dssku="${esc(r.sku)}" title="Add to the dropship program: keeps 10 at DropShip so the listing stays live with zero warehouse stock">DS</button>`
      : '';
    const ren = (state && !state.captureOnly && r.stockItemId)
      ? `<button class="btn-icon stock-ren-btn" data-rensku="${esc(r.sku)}" data-rensid="${esc(r.stockItemId)}" title="Rename this SKU in Linnworks">${ICONS.pencil}</button>`
      : '';
    const del = (state && !state.captureOnly && r.stockItemId)
      ? `<button class="btn-icon is-danger stock-del-btn" data-delsku="${esc(r.sku)}" data-delsid="${esc(r.stockItemId)}" title="Delete this SKU from Linnworks…">${ICONS.trash}</button>`
      : '';
    // stock history (owner 2026-09-23): the clock opens this SKU's log; a
    // dot on it means the SKU moved today
    const today = stockHistToday && stockHistToday[String(r.sku).toUpperCase()];
    const hist = `<button class="btn-icon stock-hist-btn ${today ? 'has-today' : ''}" data-histsku="${esc(r.sku)}" title="${esc(stockHistTip(today))}">${ICONS.histThin}</button>`;
    // Send to WFS (owner 2026-11-07): the item's WFS shipments and the send
    const wfsx = (state && !state.captureOnly && r.stockItemId)
      ? `<button class="btn-icon stock-wfs-btn" data-wfssku="${esc(r.sku)}" data-wfssid="${esc(r.stockItemId)}" title="WFS: shipments and send">${ICONS.spark}</button>`
      : '';
    return `<span class="stock-tray">
      <button class="btn-icon stock-sales-btn" data-salesku="${esc(r.sku)}" data-avail="${r.home ? r.home.stockLevel : r.l.available}" title="Sales history">${ICONS.chartBar}</button>
      ${hist}${wfsx}${ds}${ren}${del}</span>`;
  };
  // when the search matched a linked channel SKU and not the row's own
  // fields, the matching channel SKU shows beside the row so the hit
  // doesn't look like a mistake
  const chHitHtml = (r) => {
    if (!q || skuMatch(r.sku, q) || skuMatch(r.title, q)) return '';
    const hit = chSkuHit(r);
    return hit ? `<span class="stock-chhit" title="Matched this linked channel SKU">${esc(hit)}</span>` : '';
  };
  const skuCell = (r) => `<td class="mono"><span class="sku-link" data-chsku="${esc(r.sku)}" data-chsid="${esc(r.stockItemId || '')}" title="${esc(r.title)}&#10;Click to see linked channel SKUs">${esc(r.sku)}</span>${chHitHtml(r)}${unlistedSkus && unlistedSkus.has(String(r.sku).toUpperCase()) ? '<span class="badge-unlisted" title="Holds returned stock but no marketplace listing is linked — create the Walmart/eBay listing with EXACTLY this SKU and Linnworks links it automatically">not listed</span>' : ''}${r.isComposite ? '<span class="badge-unlisted badge-composite" title="A composite: it draws from its parts in Linnworks, so it holds no stock of its own — the count shown is what the parts can cover">composite</span>' : ''}${deltaHtml(r)}${wxRowTag(r.sku)}${trayHtml(r)}</td>`;
  // WFS view: two columns that answer "do I need to send more?" - Walmart's
  // count (theirs, read-only) beside the warehouse count (yours, editable)
  // dead-end searches offer the missing SKU as a one-click create; inside a
  // condition view the suggestion wears that view's prefix (owner 2026-08-13:
  // typing S25-128GB-BLUE in Open Box should offer OPEN-BOX-S25-128GB-BLUE)
  const condPrefix = stockActiveView ? ({ 'open box': 'OPEN-BOX-', used: 'USED-', scrap: 'SCRAP-' })[String(stockActiveView.label).toLowerCase()] : '';
  const qUp = q.toUpperCase();
  const suggested = condPrefix && !qUp.startsWith(condPrefix) ? condPrefix + qUp : qUp;
  // every search ends in an add-new option, hits or not (owner 2026-09-14:
  // finding OPEN-BOX-S24 must not hide the way to create the plain S24)
  const addNewFoot = q && rows.length > 0 && !state.captureOnly
    ? `<p class="dlg-note stock-addnew"><button class="ebay-addbtn" data-quickadd="${esc(suggested)}">+ Add new listing — create ${esc(suggested)} in Linnworks</button></p>`
    : '';
  $('stockList').innerHTML = rows.length === 0
    ? `<p class="dlg-note">No SKUs match.${q && !state.captureOnly ? ` <button class="ebay-addbtn eb-ml8" data-quickadd="${esc(suggested)}">Create ${esc(suggested)} in Linnworks</button>` : ''}</p>`
    : wfsLoc
      ? `<table class="stock-table${stockFreezeWidths ? ' is-frozen' : ''}">
        <thead><tr>
          <th class="th-gutter">#</th>
          <th class="th-img"></th>
          ${stockTh('sku')}
          ${stockTh('stockLevel', 'num th-level', 'At WFS')}
          ${stockTh('home', 'num')}
        </tr></thead>
        <tbody>${rows.map((r, idx) => `
          <tr>
            <td class="cell-gutter">${idx + 1}</td>
            ${imgCell(r)}
            ${skuCell(r)}
            <td class="num cell-level"><span class="stock-num-ro" title="Walmart-managed count — corrections happen on Walmart's side">${r.l.stockLevel}</span></td>
            <td class="num ${r.home.stockLevel <= 0 ? 'stock-home-zero' : ''}"><button class="stock-num-btn" data-sku="${esc(r.sku)}" title="Your warehouse count — click to correct">${r.home.stockLevel}</button></td>
          </tr>`).join('')}</tbody>
      </table>${addNewFoot}`
      : (() => {
        // the data columns render in the USER'S order (drag a header to move)
        const TH_EXTRA = { sku: '', cost: 'num th-cost', stockLevel: 'num th-level', inOrders: 'num', minimumLevel: 'num', available: 'num' };
        const visibleCols = stockColOrder.filter(k => k !== 'cost' || costOn());
        const cellFor = (key, r) => {
          switch (key) {
            case 'sku': return skuCell(r);
            case 'cost': return `<td class="num cell-cost"><button class="stock-num-btn stock-cost-btn${Number(r.cost) > 0 ? '' : ' is-none'}" data-costsid="${esc(r.stockItemId || '')}" data-costsku="${esc(r.sku)}" data-cost="${Number(r.cost) || 0}" title="Cost — click to edit">${fmtCost(r.cost)}</button></td>`;
            case 'stockLevel': return r.isComposite
              ? `<td class="num cell-level"><span class="stock-num-ro" title="A composite's count is what its parts can cover — adjust the parts, not this row">${r.l.available}</span></td>`
              : `<td class="num cell-level"><button class="stock-num-btn" data-sku="${esc(r.sku)}" title="${esc(stockHistTip(stockHistToday && stockHistToday[String(r.sku).toUpperCase()], true))}">${r.l.stockLevel}</button></td>`;
            case 'inOrders': return `<td class="num"><button class="stock-num-btn stock-io-btn" data-iosku="${esc(r.sku)}" title="Click to see the open orders for ${esc(r.sku)}">${r.l.inOrders}</button></td>`;
            case 'minimumLevel': return `<td class="num cell-min"><button class="stock-num-btn stock-min-btn" data-minsid="${esc(r.stockItemId || '')}" data-minsku="${esc(r.sku)}" title="Minimum level — click to edit">${r.l.minimumLevel}</button>${(() => {
              const sug = minSuggestionFor(r, r.l);
              // the suggestion IS the button: dashed = proposal, click = apply
              return sug === null ? '' : `<button class="min-apply mono" title="Suggested reorder point: ${((reorderStats[String(r.sku).toUpperCase()] || {}).perDay || 0)}/day × ${reorderMeta.leadTimeDays}d lead × 1.5 — click to set Min to ${sug}" data-applysid="${esc(r.stockItemId || '')}" data-applysku="${esc(r.sku)}" data-applymin="${sug}">→ ${sug}</button>`;
            })()}</td>`;
            case 'available': return `<td class="num stock-avail ${stockIsLow(r) ? 'is-low' : ''}" ${stockIsLow(r) ? `title="Below the minimum of ${r.l.minimumLevel}"` : ''}>${r.l.available}</td>`;
            default: return '<td></td>';
          }
        };
        return `<table class="stock-table${stockFreezeWidths ? ' is-frozen' : ''}">
        <thead><tr>
          <th class="th-gutter">#</th>
          <th class="th-img"></th>
          ${visibleCols.map(k => stockTh(k, TH_EXTRA[k])).join('')}
        </tr></thead>
        <tbody>${rows.map((r, idx) => `
          <tr class="${r.l.available <= 0 ? 'is-out' : ''}">
            <td class="cell-gutter">${idx + 1}</td>
            ${imgCell(r)}
            ${visibleCols.map(k => cellFor(k, r)).join('')}
          </tr>`).join('')}</tbody>
      </table>${addNewFoot}`;
      })();
  applyStockColWidths();
  // one-click bulk apply for every differing suggested minimum
  const applyAll = $('minApplyAll');
  if (applyAll) {
    const pending = wfsLoc || !reorderStats ? [] : (stockCache.items || []).map(it => {
      const l = (it.levels || []).find(x => x.locationId === stockCache.locationId);
      if (!l || !it.stockItemId) return null;
      const sug = minSuggestionFor(it, l);
      return sug === null ? null : { stockItemId: it.stockItemId, sku: it.sku, min: sug };
    }).filter(Boolean);
    applyAll.hidden = pending.length === 0;
    if (pending.length) {
      applyAll.textContent = `Apply suggested minimums · ${pending.length}`;
      applyAll.dataset.pending = JSON.stringify(pending);
    }
  }
  $('stockList').scrollTop = keepScroll;
}

/* ---------- Unlisted view (in-stock SKUs missing a channel listing) ---------- */

// does this row's SKU/title sit in the active condition view? (New = plain:
// matches none of the configured condition patterns)
function stockCondOk(d) {
  if (!stockActiveView) return true;
  return stockActiveView.plain
    ? !(stockViews || []).some(v => stockViewMatch(d, v.pattern))
    : stockViewMatch(d, stockActiveView.pattern);
}

// CHANNELS column filter (owner 2026-09-17: "a small filter on the column
// … multi select"): the ticked channels keep only rows MISSING on every
// one of them. Persisted per desktop; the funnel glows while active.
let unlChanSel = [];
try { unlChanSel = JSON.parse(localStorage.getItem('unlChanSel') || '[]'); } catch { unlChanSel = []; }
const unlChanSelOk = (d) => unlChanSel.every(ch => d.missing.includes(ch));

function unlChanPopupToggle(anchor) {
  const old = document.querySelector('.unl-fpop');
  if (old) { old.remove(); return; }
  const pop = document.createElement('div');
  pop.className = 'unl-fpop';
  pop.innerHTML = '<h5>Show SKUs missing on</h5>'
    + unlChanKeys().map(ch => `
      <label class="unl-fchk"><input type="checkbox" data-fch="${ch}" ${unlChanSel.includes(ch) ? 'checked' : ''} /> ${channelLabel(ch)}</label>`).join('')
    + '<button type="button" class="unl-fclear">Clear filter</button>';
  const r = anchor.getBoundingClientRect();
  pop.style.left = `${Math.round(Math.max(8, Math.min(r.left - 10, window.innerWidth - 190)))}px`;
  pop.style.top = `${Math.round(r.bottom + 6)}px`;
  document.body.appendChild(pop);
  const away = (e) => {
    if (e.target.closest('.unl-fpop') || e.target.closest('#unlChanFilterBtn')) return;
    document.removeEventListener('mousedown', away, true);
    pop.remove();
  };
  document.addEventListener('mousedown', away, true);
  const save = () => {
    try { localStorage.setItem('unlChanSel', JSON.stringify(unlChanSel)); } catch { /* best effort */ }
    renderStock(); // rebuilds the sheet (and the funnel's active state)
  };
  pop.addEventListener('change', (e) => {
    const c = e.target.closest('[data-fch]');
    if (!c) return;
    unlChanSel = c.checked ? [...new Set([...unlChanSel, c.dataset.fch])] : unlChanSel.filter(x => x !== c.dataset.fch);
    save();
  });
  pop.addEventListener('click', (e) => {
    if (!e.target.closest('.unl-fclear')) return;
    unlChanSel = [];
    for (const c of pop.querySelectorAll('[data-fch]')) c.checked = false;
    save();
  });
}

$('stockList').addEventListener('click', (e) => {
  const f = e.target.closest('#unlChanFilterBtn');
  if (f) unlChanPopupToggle(f);
});

function renderUnlistedView() {
  const aa = $('minApplyAll');
  if (aa) aa.hidden = true;
  const q = $('stockSearch').value.trim().toLowerCase();
  const matches = unlMissingRows().filter(stockCondOk).filter(unlChanSelOk).filter(d => !q
    || d.sku.toLowerCase().includes(q)
    || (d.title || '').toLowerCase().includes(q));
  // rows whose every missing channel is bypassed step aside (restorable
  // below); most gaps first, then most units — or most units first when the
  // Avail header is toggled (owner 2026-09-14: "filter by most units")
  const rows = matches.filter(d => d.missing.some(ch => !chanSkipKind(d.sku, ch)))
    .sort(unlSortUnits
      ? (a, b) => b.avail - a.avail || b.missing.length - a.missing.length || a.sku.localeCompare(b.sku)
      : (a, b) => b.missing.length - a.missing.length || b.avail - a.avail || a.sku.localeCompare(b.sku));
  const parked = matches.filter(d => d.missing.every(ch => chanSkipKind(d.sku, ch)));
  $('stockSummary').textContent =
    `${rows.length} ${stockActiveView ? `${stockActiveView.label} ` : ''}SKU${rows.length === 1 ? '' : 's'} in stock missing a listing ${unlChanSel.length ? `on ${unlChanSel.map(channelLabel).join(' + ')}` : 'somewhere'}`;
  // per-row chips, EVERY channel: filled ✓ = already listed there (owner
  // 2026-09-14: show it, don't remove it), gold ✗ = missing (click: "I
  // can't sell it there"), greyed — = bypassed (click restores)
  const chnChips = (d) => unlChanKeys().map(ch => {
    const name = channelLabel(ch);
    if (!d.missing.includes(ch)) return `<span class="unl-chn is-listed" title="Already listed on ${name} — click the SKU to see the linked channel listings">${name} ✓</span>`;
    const kind = chanSkipKind(d.sku, ch);
    if (kind === 'sku') return `<button class="unl-chn is-skip" data-skipsku="${esc(d.sku)}" data-skipch="${ch}" data-skiprm="1" title="Skipped for this SKU — click to expect a ${name} listing again">${name} —</button>`;
    return `<button class="unl-chn" data-skipsku="${esc(d.sku)}" data-skipch="${ch}" title="No ${name} listing linked — click if you can't sell this SKU on ${name}, and it stops counting as missing there">${name} ✗</button>`;
  }).join('');
  // skipped and never-listed SKUs stay VISIBLE as dimmed rows at the bottom
  // (owner 2026-09-14: "I want to see the ones I removed and the ones I
  // skipped, so I don't forget") — never-list rows borrow their details
  // from the stock sheet when the SKU still exists there
  const ignoredRows = unlistedIgnored
    .filter(s => !q || String(s).toLowerCase().includes(q))
    .map(s => {
      const it = ((stockCache && stockCache.items) || []).find(i => String(i.sku).toUpperCase() === String(s).toUpperCase());
      const l = it && (it.levels || []).find(x => x.locationId === stockCache.locationId);
      return { sku: s, title: it ? it.title || '' : '', image: it ? it.image || '' : '', stockItemId: it ? it.stockItemId : '', avail: l ? Math.max(Number(l.stockLevel) || 0, Number(l.available) || 0) : null };
    })
    .filter(stockCondOk); // the dim rows follow the active slice too
  const rowHtml = (d, idx, mode) => `
        <tr${mode ? ` class="unl-dim is-${mode}"` : ''}>
          <td class="cell-gutter">${mode ? '·' : idx}</td>
          <td class="cell-img"><button class="img-btn" data-imgsku="${esc(d.sku)}" data-sid="${esc(d.stockItemId || '')}" title="${d.image ? 'Click to add another image' : 'Click to add an image'}">${d.image ? `<img class="stock-img" src="${esc(d.image)}" loading="lazy" alt="" />` : '<span class="stock-img stock-img-none">+</span>'}</button></td>
          <td class="mono"><span class="sku-link" data-chsku="${esc(d.sku)}" data-chsid="${esc(d.stockItemId || '')}" title="${esc(d.title)}&#10;Click to see linked channel SKUs">${esc(d.sku)}</span></td>
          <td class="num">${d.avail == null ? '—' : d.avail}</td>
          <td>${mode === 'ignored'
    ? `<span class="unl-dim-note">never listed</span>`
    : chnChips(d)}</td>
          <td class="cell-actions">${mode === 'ignored'
    ? `<button class="ret-todo-copy" data-unign="${esc(d.sku)}" title="Start asking for listings for ${esc(d.sku)} again">↩ restore</button>`
    : `<button class="ret-todo-copy" data-copy="${esc(d.sku)}" title="Copy the exact SKU — create the listing with this string and Linnworks links it automatically">copy</button>
            <button class="ret-todo-ign" data-ign="${esc(d.sku)}" title="Never list this SKU (claim bins, fakes) — moves it to the never-listed rows below">✕</button>`}</td>
        </tr>`;
  const dimCount = parked.length + ignoredRows.length;
  $('stockList').innerHTML = (rows.length === 0 && dimCount === 0)
    ? `<p class="dlg-note">Nothing here — every in-stock ${stockActiveView ? `${esc(stockActiveView.label)} ` : ''}SKU is listed on every channel it's expected on. 🎉</p>`
    : `${rows.length === 0 ? '<p class="dlg-note">Nothing expected is missing — the rows below are skipped or removed.</p>' : ''}<table class="stock-table unl-table">
      <thead><tr>
        <th class="th-gutter">#</th>
        <th class="th-img"></th>
        <th>SKU</th>
        <th class="num th-level unl-sort-th" data-unlsort title="${unlSortUnits ? 'Sorting by most units — click to sort by most gaps' : 'Click to sort by most units'}">Avail${unlSortUnits ? ' ↓' : ''}</th>
        <th class="th-chn">Channels
          <button type="button" id="unlChanFilterBtn" class="unl-funnel ${unlChanSel.length ? 'is-active' : ''}"
            title="${unlChanSel.length ? `Filtering: missing on ${esc(unlChanSel.map(channelLabel).join(' + '))} — click to change` : 'Filter by channel'}"><svg viewBox="0 0 24 24"><path d="M3 5h18l-7 8v5l-4 2v-7L3 5z"/></svg></button>
        </th>
        <th class="th-actions"></th>
      </tr></thead>
      <tbody>${rows.map((d, idx) => rowHtml(d, idx + 1, '')).join('')}</tbody>
      ${dimCount ? `<tbody class="unl-dim-body">
        <tr class="unl-sec-tr"><td colspan="6" class="unl-sec">Skipped or removed · ${dimCount} — kept here so nothing is forgotten</td></tr>
        ${parked.map(d => rowHtml(d, 0, 'parked')).join('')}
        ${ignoredRows.map(d => rowHtml(d, 0, 'ignored')).join('')}
      </tbody>` : ''}
    </table>
    <p class="dlg-note">Create the listing on the marketplace using <b>exactly</b> the SKU string — Linnworks links it automatically and the row leaves this view within the hour (or on restart). Greyed — chips restore with a click; never-listed rows come back with ↩.</p>`;
  // wear the main sheet's SKU width so the chip flip never shifts the
  // columns (owner 2026-09-21, "the formatting changes"); gutter/img/level
  // widths already match via CSS. th.style is the CSP-safe styling path.
  const skuW = stockColAuto.sku || stockColWidths.sku || 0;
  const skuTh = $('stockList').querySelector('.unl-table th:nth-child(3)');
  if (skuTh && skuW) {
    skuTh.style.width = `${skuW}px`;
    skuTh.style.minWidth = `${skuW}px`;
    skuTh.style.maxWidth = `${skuW}px`;
  }
}


/* ---------- DropShip program view (pads · pace · BUY signals) ---------- */

function renderDropshipView() {
  const aa = $('minApplyAll');
  if (aa) aa.hidden = true; // suggestions belong to the warehouse view
  const q = $('stockSearch').value.trim().toLowerCase();
  const pads = dsPads || {};
  const skus = Object.keys(pads).sort((a, b) => {
    const sa = (reorderStats || {})[a] || {};
    const sb = (reorderStats || {})[b] || {};
    return (sb.ds30 || 0) - (sa.ds30 || 0) || a.localeCompare(b);
  }).filter(sku => !q || sku.toLowerCase().includes(q));
  $('stockSummary').textContent = `${Object.keys(pads).length} SKU${Object.keys(pads).length === 1 ? '' : 's'} in the dropship program — pad, sales pace, and when to buy instead`;
  if (!Object.keys(pads).length) {
    $('stockList').innerHTML = '<p class="dlg-note">Nothing enrolled yet. Hover a SKU in the stock list and click “+ DS” to add it to the dropship program.</p>';
    return;
  }
  if (!reorderStats) {
    $('stockList').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
    return;
  }
  const rowsHtml = skus.map((sku, idx) => {
    const it = (stockCache.items || []).find(i => String(i.sku).toUpperCase() === sku) || { sku, levels: [] };
    const l = (it.levels || []).find(x => x.locationId === stockCache.locationId) || { available: 0 };
    const s = reorderStats[sku] || { perDay: 0, trend: 'flat', ds1: 0, ds7: 0, ds30: 0, ds90: 0, buyQty: 0 };
    const pad = Number(pads[sku]) || 0;
    const buyNet = Math.max(0, (s.buyQty || 0) - Math.max(0, Number(l.available) || 0));
    const hot = s.ds7 >= 25;
    const warm = !hot && s.ds7 >= 10;
    const trendArrow = s.trend === 'up' ? '<span class="ds-up">▲</span>' : s.trend === 'down' ? '<span class="ds-dim">▼</span>' : '<span class="ds-dim">→</span>';
    const action = pad === 0
      ? `<span class="ds-pill is-off" title="Pad is 0: nothing offered at DropShip — listing dark until the supplier restocks. Click the pad to set it back.">PAD 0</span>`
      : (hot || warm) && buyNet > 0
        ? `<span class="ds-pill ${hot ? 'is-hot' : 'is-warm'}" title="${s.ds30} units dropshipped in 30 days. ${buyNet} ≈ ${s.perDay}/day × (${reorderMeta.coverDays}d cover + ${reorderMeta.leadTimeDays}d lead) − on hand — covers ${reorderMeta.coverDays} days at this rate.">BUY ${buyNet}</span>`
        : '<span class="ds-dim">—</span>';
    return `
      <tr class="${hot && pad > 0 ? 'ds-hot' : warm && pad > 0 ? 'ds-warm' : ''}" data-dsrow="${esc(sku)}" title="Right-click to remove from the program">
        <td class="cell-gutter">${idx + 1}</td>
        <td class="cell-img"><button class="img-btn" data-imgsku="${esc(it.sku)}" data-sid="${esc(it.stockItemId || '')}" title="${it.image ? 'Click to add another image' : 'Click to add an image'}">${it.image ? `<img class="stock-img" src="${esc(it.image)}" loading="lazy" alt="" />` : '<span class="stock-img stock-img-none">+</span>'}</button></td>
        <td class="mono"><span title="${esc(it.title || '')}">${esc(it.sku)}</span></td>
        <td class="num mono ${Number(l.available) > 0 ? '' : 'ds-dim'}" title="Digital World Shop: ${Number(l.stockLevel) || 0} in stock · ${Number(l.inOrders) || 0} in orders · ${Number(l.available) || 0} available">${Number(l.available) || 0}</td>
        <td class="num"><button class="stock-num-btn ds-pad-btn ${pad === 0 ? 'ds-pad-zero' : ''}" data-padsku="${esc(sku)}" title="Units the app keeps at DropShip — click to change; 0 = listing dark">${pad}</button></td>
        <td class="num mono" title="${s.ds1} today · ${s.ds7} in 7d · ${s.ds30} in 30d · ${s.ds90} in 90d dropshipped">${(s.perDay || 0).toFixed(1)}/day ${trendArrow}</td>
        <td class="num mono">${s.ds30 || 0}</td>
        <td>${action}</td>
        <td class="cell-actions"><button class="btn-icon is-danger ds-remove-btn" title="Remove ${esc(sku)} from the dropship program">${ICONS.trash}</button></td>
      </tr>`;
  }).join('');
  $('stockList').innerHTML = `
    <table class="stock-table ds-table">
      <thead><tr>
        <th class="th-gutter">#</th>
        <th class="th-img"></th>
        <th>SKU</th>
        <th class="num" title="Available at Digital World Shop right now">Warehouse</th>
        <th class="num">Pad</th>
        <th class="num">Per day</th>
        <th class="num">Past month</th>
        <th>Action</th>
        <th class="th-dsact"></th>
      </tr></thead>
      <tbody>${rowsHtml || '<tr><td colspan="9" class="ret-log-none">No enrolled SKU matches.</td></tr>'}</tbody>
    </table>`;
}

// shared by the row's trash button and right-click
function removeDsSku(sku) {
  if (!confirm(`Remove ${sku} from the dropship program?\nIts DropShip level is zeroed first — the listing goes dark unless the warehouse has stock.`)) return;
  (async () => {
    const res = await api.dropshipRemove(sku);
    if (!res.ok) { toast(res.error || 'Could not remove.'); return; }
    delete dsPads[sku];
    renderStockChips();
    renderStock();
    toast(`${sku} removed from the dropship program`);
  })();
}

// pad edit: same inline number pattern as stock counts
function beginPadEdit(btn) {
  const sku = btn.dataset.padsku;
  const current = btn.textContent.trim();
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.value = current;
  input.className = 'input stock-edit';
  let done = false;
  const restore = () => { if (input.parentNode) input.replaceWith(btn); };
  const commit = async () => {
    if (done) return;
    done = true;
    const val = input.value.trim();
    if (val === '' || Number(val) === Number(current)) { restore(); return; }
    input.disabled = true;
    const res = await api.dropshipSetPad(sku, Number(val));
    if (!res.ok) { toast(res.error || 'Pad update failed'); restore(); return; }
    dsPads[sku] = Number(val);
    renderStock();
    toast(Number(val) === 0
      ? `${sku}: pad 0 — DropShip zeroed, listing goes dark`
      : `${sku}: pad set to ${val}`);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commit();
    else if (e.key === 'Escape') { done = true; restore(); }
  });
  input.addEventListener('blur', () => commit());
  btn.replaceWith(input);
  input.focus();
  input.select();
}

// Inline edit of the In stock number: click -> type -> Enter saves to Linnworks.
/* ---------- global undo: Ctrl/Cmd+Z reverses the last reversible action
   (owner 2026-09-16, "for anything — like changing the stock qty").
   Routing: text fields keep the browser's native text undo; the capture
   page routes to its undo engine; everywhere else pops this stack.
   Deleting a SKU stays OUT — it is not reversible, which is why delete
   has its checkbox. */
const undoStack = []; // { label, run: async () => {} }, newest last
let undoBusy = false;

function pushUndo(label, run) {
  undoStack.push({ label, run });
  if (undoStack.length > 30) undoStack.shift(); // a session's worth, not a database
}

window.addEventListener('keydown', async (e) => {
  if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return; // native text undo wins
  if (anyDialogOpen()) return;
  e.preventDefault();
  if (activePage === 'capture') {
    if ($('undoBtn').disabled) toast('Nothing to undo');
    else $('undoBtn').click();
    return;
  }
  if (undoBusy) return;
  const u = undoStack.pop();
  if (!u) { toast('Nothing to undo'); return; }
  undoBusy = true;
  try {
    await u.run();
    toast(`Undid: ${u.label}`);
  } catch (err) {
    toast(`Undo failed: ${err.message}`, 7000);
  } finally {
    undoBusy = false;
  }
});

// shared by the stock-count edit and its undo: write the level, fold the
// answer into the cache, repaint
async function applyStockLevel(sku, value) {
  // the cache's current level rides along so the shared history records
  // before → after for every hand edit (owner 2026-09-17: "everytime
  // someone adds stock, I want it in the history")
  let prev;
  const item0 = stockCache && stockCache.items.find(i => i.sku === sku);
  const l0 = item0 && (item0.levels || []).find(x => x.locationId === stockCache.locationId);
  if (l0) prev = Number(l0.stockLevel) || 0;
  const res = await api.setStockLevel(sku, value, prev);
  if (!res.ok) throw new Error(res.error || 'Stock update failed');
  const item = stockCache && stockCache.items.find(i => i.sku === sku);
  if (item) {
    let l = item.levels.find(x => x.locationId === stockCache.locationId);
    if (!l) { l = { locationId: stockCache.locationId }; item.levels.push(l); }
    l.stockLevel = res.stockLevel;
    l.inOrders = res.inOrders;
    l.available = res.available;
  }
  renderStock();
  return res;
}

function beginStockEdit(btn) {
  const sku = btn.dataset.sku;
  const current = btn.textContent.trim();
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.value = current;
  input.className = 'input stock-edit';
  let done = false;
  const restore = () => { if (input.parentNode) input.replaceWith(btn); };
  const commit = async () => {
    if (done) return;
    done = true;
    const val = input.value.trim();
    if (val === '' || Number(val) === Number(current)) { restore(); return; }
    input.disabled = true;
    let res;
    try {
      res = await applyStockLevel(sku, Number(val));
    } catch (err) {
      toast(err.message);
      restore();
      return;
    }
    const prev = Number(current);
    pushUndo(`${sku} count back to ${prev}`, () => applyStockLevel(sku, prev));
    toast(`${sku}: stock set to ${res.stockLevel} — Ctrl+Z undoes`);
    // found returns raised by hand (OPEN-BOX/USED/SCRAP): re-scan so the
    // returns page's "needs listings" card hears about it right away
    loadUnlisted(true);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { done = true; restore(); }
  });
  input.addEventListener('blur', commit);
  btn.replaceWith(input);
  input.focus();
  input.select();
}

// Inline edit of the Min number: same interaction as the stock-level edit,
// writing through Stock/UpdateStockMinimumLevel.
// Cost edit in place, the Min column's twin: type, Enter saves, Esc
// cancels. The old number lives in the history, not the cell.
function beginStockCostEdit(btn) {
  const sku = btn.dataset.costsku;
  const sid = btn.dataset.costsid;
  const current = Number(btn.dataset.cost) || 0;
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '0.01';
  input.value = current > 0 ? current.toFixed(2) : '';
  input.placeholder = '0.00';
  input.className = 'input stock-edit stock-cost-edit';
  let done = false;
  const restore = () => { if (input.parentNode) input.replaceWith(btn); };
  const apply = (item, v) => { if (item) item.cost = v; };
  const commit = async () => {
    if (done) return;
    done = true;
    const val = input.value.trim();
    const n = Math.round((Number(val) || 0) * 100) / 100;
    if (val === '' && current === 0) { restore(); return; }
    if (n === current) { restore(); return; }
    input.disabled = true;
    const res = await api.setStockCost(sid, sku, n, current);
    if (!res.ok) { toast(res.error || 'Cost update failed'); restore(); return; }
    apply(stockCache && stockCache.items.find(i => i.sku === sku), res.cost);
    // the cell updates in place: clicking straight into the next cost
    // (owner's flow, 2026-10-07) opens that edit before this save lands,
    // and renderStock() steps aside while an edit is open — so this row
    // used to sit on its greyed input and look unsaved
    btn.textContent = fmtCost(res.cost);
    btn.dataset.cost = String(res.cost || 0);
    btn.classList.toggle('is-none', !(Number(res.cost) > 0));
    restore();
    renderStock();
    toast(`${sku} cost ${fmtCost(current)} → ${fmtCost(res.cost)}`);
    pushUndo(`${sku} cost back to ${fmtCost(current)}`, async () => {
      const r = await api.setStockCost(sid, sku, current, res.cost);
      if (!r.ok) throw new Error(r.error || 'Cost update failed');
      apply(stockCache && stockCache.items.find(i => i.sku === sku), r.cost);
      renderStock();
    });
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { done = true; restore(); }
  });
  input.addEventListener('blur', commit);
  btn.replaceWith(input);
  input.focus();
  input.select();
}

function beginStockMinEdit(btn) {
  const sku = btn.dataset.minsku;
  const sid = btn.dataset.minsid;
  const current = btn.textContent.trim();
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '0';
  input.step = '1';
  input.value = current;
  input.className = 'input stock-edit';
  let done = false;
  const restore = () => { if (input.parentNode) input.replaceWith(btn); };
  const commit = async () => {
    if (done) return;
    done = true;
    const val = input.value.trim();
    if (val === '' || Number(val) === Number(current)) { restore(); return; }
    input.disabled = true;
    const res = await api.setStockMin(sid, Number(val));
    if (!res.ok) {
      toast(res.error || 'Minimum update failed');
      restore();
      return;
    }
    const item = stockCache && stockCache.items.find(i => i.sku === sku);
    if (item) {
      let l = item.levels.find(x => x.locationId === stockCache.locationId);
      if (!l) { l = { locationId: stockCache.locationId }; item.levels.push(l); }
      l.minimumLevel = res.minimumLevel;
    }
    renderStockChips(); // the Low stock count follows the new minimum
    renderStock();
    const prevMin = Number(current) || 0;
    pushUndo(`${sku} minimum back to ${prevMin}`, async () => {
      const r = await api.setStockMin(sid, prevMin);
      if (!r.ok) throw new Error(r.error || 'Minimum update failed');
      const it2 = stockCache && stockCache.items.find(i => i.sku === sku);
      if (it2) {
        const l2 = it2.levels.find(x => x.locationId === stockCache.locationId);
        if (l2) l2.minimumLevel = r.minimumLevel;
      }
      renderStockChips();
      renderStock();
    });
    toast(`${sku}: minimum set to ${res.minimumLevel}`);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { done = true; restore(); }
  });
  input.addEventListener('blur', commit);
  btn.replaceWith(input);
  input.focus();
  input.select();
}

$('stockRefresh').addEventListener('click', () => {
  chLinked = null; // Refresh re-derives the missing-listings sets too
  loadStock({ fresh: true }); // past the one-minute inventory copy
  loadUnlisted(true); // fresh scan: SKUs created a minute ago must appear
});
// Every MAPPED listing on one channel as a CSV — inventory SKU, channel
// SKU, title, condition, listed qty, price, WFS flag (owner 2026-09-30).
// Every condition is in the file whatever chip is active (owner 2026-11-02:
// "include all the conditions, not just the new"); the Condition column
// carries each row's slice.
async function stockExportChannel(channel) {
  const btn = $('stockActionsBtn');
  const cond = '';
  const label = channelLabel(channel);
  btn.disabled = true;
  btn.textContent = 'Exporting…';
  try {
    const res = await api.exportChannelSkus(channel, cond);
    if (res.ok) toast(`${res.count} ${cond ? cond + ' ' : ''}${label} channel SKUs saved to ${res.path.split(/[\\/]/).pop()}`, 4000);
    else if (!res.canceled) toast(res.error || 'Export failed.', 4000);
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Actions <span class="tab-caret">▾</span>';
  }
}
// every Linnworks SKU with its channel mappings (owner 2026-10-09); the
// button carries the progress while the link records are read
async function stockExportLinnworks() {
  const btn = $('stockActionsBtn');
  btn.disabled = true;
  btn.textContent = 'Exporting…';
  try {
    const res = await api.exportLinnworksSkus();
    if (res.ok) toast(`${res.skus.toLocaleString()} SKUs · ${res.mappings.toLocaleString()} mappings saved to ${res.path.split(/[\\/]/).pop()}`, 5000);
    else if (!res.canceled) toast(res.error || 'Export failed.', 4000);
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Actions <span class="tab-caret">▾</span>';
  }
}
// every SKU with its last 30 days of sales, to buy from (owner 2026-10-19)
async function stockExportSales() {
  const btn = $('stockActionsBtn');
  btn.disabled = true;
  btn.textContent = 'Exporting…';
  try {
    const res = await api.exportSalesStock();
    if (res.ok) toast(`${res.skus.toLocaleString()} SKUs · ${res.toBuy.toLocaleString()} out or to order now · saved to ${res.path.split(/[\\/]/).pop()}`, 5000);
    else if (!res.canceled) toast(res.error || 'Export failed.', 4000);
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Actions <span class="tab-caret">▾</span>';
  }
}
api.on('export:progress', (p) => {
  const btn = $('stockActionsBtn');
  if (!btn.disabled || !p) return;
  btn.textContent = p.stage === 'sales' ? `Reading sales${p.detail ? ' · ' + p.detail : ''}…`
    : p.stage === 'inventory' ? 'Reading inventory…'
    : p.stage === 'feed' ? `Reading ${p.detail || 'channel'}…`
      : p.stage === 'links' ? 'Reading link records…'
        : p.stage === 'items' ? `Reading links ${p.done + 1} of ${p.total}…`
          : p.stage === 'write' ? 'Writing the file…' : 'Exporting…';
});
// Actions dropdown (owner pick 2026-09-30, option A): Mappings, WFS
// Shipments, Bulk import and the channel-SKU exports behind one button, so
// the band never wraps again. Same in-app <dialog> menu as the Returns tab,
// anchored under the button and clamped inside the window.
$('stockActionsBtn').addEventListener('click', () => {
  const dlg = $('stockActionsDlg');
  dlg.showModal();
  const r = $('stockActionsBtn').getBoundingClientRect();
  const left = Math.max(8, Math.min(r.right - dlg.offsetWidth, window.innerWidth - dlg.offsetWidth - 8));
  dlg.style.left = `${Math.round(left)}px`;
  dlg.style.top = `${Math.round(r.bottom + 4)}px`;
});
$('stockActionsDlg').addEventListener('click', (e) => {
  const item = e.target.closest('.tab-menu-item');
  $('stockActionsDlg').close();
  if (!item) return; // backdrop click: dismiss
  const act = item.dataset.act || '';
  if (act === 'mappings') chmapOpen();
  else if (act === 'wfs') openWfs();
  else if (act === 'wholesale') openWsList();
  else if (act === 'bulk') bulkOpen();
  else if (act === 'export:linnworks') stockExportLinnworks();
  else if (act === 'export:sales') stockExportSales();
  else if (act.startsWith('export:')) stockExportChannel(act.slice(7));
});
$('stockSearch').addEventListener('input', () => {
  $('stockSearchClear').hidden = !$('stockSearch').value;
  if (!$('stockSearch').value) {
    stockFreezeWidths = null; // box emptied: columns breathe again
  } else if (!stockFreezeWidths) {
    // first keystroke: capture the columns as they stand
    stockFreezeWidths = {};
    for (const th of document.querySelectorAll('#stockList th[data-sort]')) {
      stockFreezeWidths[th.dataset.sort] = th.offsetWidth;
    }
  }
  renderStock();
  $('stockList').scrollTop = 0; // a fresh filter reads from the top
});
// the same ✕ the capture find bar has: clears and refilters in place
$('stockSearchClear').addEventListener('click', () => {
  $('stockSearch').value = '';
  $('stockSearchClear').hidden = true;
  renderStock();
  $('stockSearch').focus();
});
// whole-sheet widths are saved as a SHARE of the surrounding row, not pixels
// (v1.20.43): a pixel width dragged on one monitor pinned the sheet wrong on
// every other screen — a share sizes itself to whatever computer the app is
// on, so the grip only ever needs adjusting once. Legacy pixel values (> 1)
// convert in place on first read.
function sheetFrac(el, key) {
  const raw = Number(localStorage.getItem(key)) || 0;
  if (!raw) return 0;
  if (raw <= 1) return raw;
  const room = el.parentElement ? el.parentElement.clientWidth : 0;
  if (!room) return 0; // page not laid out yet — fill for now, convert next read
  const frac = Math.min(1, raw / room);
  localStorage.setItem(key, String(frac));
  return frac;
}

function applySheetWidth(el, key) {
  const frac = sheetFrac(el, key);
  el.style.width = frac ? `${(frac * 100).toFixed(2)}%` : '';
}

function saveSheetFrac(el, key, w) {
  const room = el.parentElement ? el.parentElement.clientWidth : 0;
  if (!room) { localStorage.setItem(key, String(w)); return; } // px, converts on next read
  const frac = Math.min(1, w / room);
  // dragged all the way to the edge = "just fill" — drop the override so
  // the sheet rides the window from now on. The magnetic zone is the last
  // 8px only (it was 2% of the window — ~30px on a laptop — which swallowed
  // every small narrowing and sprang the sheet back: owner 2026-09-15,
  // "it keeps clicking into place")
  if (w >= room - 22) {
    localStorage.removeItem(key);
    el.style.width = '';
    return;
  }
  localStorage.setItem(key, String(frac));
  el.style.width = `${(frac * 100).toFixed(2)}%`; // % from here on: tracks window resizes
}

// the stock sheet's width grip retired (owner 2026-09-15, "remove this
// sliding bar"): the sheet always fills the window now. Any width a past
// drag stored is cleared so old installs snap back to full too.
localStorage.removeItem('stockSheetWidth');

// column resize: drag a header's right edge; double-click the edge to reset
let gripDrag = null;
let suppressSortUntil = 0;

$('stockList').addEventListener('mousedown', (e) => {
  const grip = e.target.closest('.col-grip');
  if (!grip) return;
  e.preventDefault();
  const th = grip.closest('th');
  gripDrag = { key: grip.dataset.grip, startX: e.clientX, startW: th.offsetWidth, th, w: 0, storeName: 'stock' };
});

window.addEventListener('mousemove', (e) => {
  if (!gripDrag) return;
  if (!e.buttons) { commitGripDrag(); return; } // the mouseup landed outside the window: save, don't wander
  const w = Math.max(50, gripDrag.startW + (e.clientX - gripDrag.startX));
  gripDrag.w = w;
  gripDrag.th.style.width = `${w}px`;
  gripDrag.th.style.minWidth = `${w}px`;
  gripDrag.th.style.maxWidth = `${w}px`;
});

function commitGripDrag() {
  if (!gripDrag) return;
  if (gripDrag.w) {
    if (gripDrag.storeName === 'capture') {
      captureColWidths[gripDrag.key] = gripDrag.w;
      localStorage.setItem('captureColWidths', JSON.stringify(captureColWidths));
    } else if (gripDrag.storeName === 'ret') {
      retColWidths[gripDrag.key] = gripDrag.w;
      localStorage.setItem('retColWidths', JSON.stringify(retColWidths));
      applyRetColsAll(); // the other returns sheet mirrors the same column
    } else {
      stockColWidths[gripDrag.key] = gripDrag.w;
      stockColAuto[gripDrag.key] = gripDrag.w; // the session pin follows the drag
      localStorage.setItem('stockColWidths', JSON.stringify(stockColWidths));
    }
    suppressSortUntil = Date.now() + 250;
  }
  gripDrag = null;
}

window.addEventListener('mouseup', commitGripDrag);

/* ---------- capture table column resizing ---------- */

let captureColWidths = {};
try { captureColWidths = JSON.parse(localStorage.getItem('captureColWidths') || '{}'); } catch { /* fresh start */ }

function applyCaptureWidth(th, key) {
  const w = captureColWidths[key];
  th.style.width = w ? `${w}px` : '';
  th.style.minWidth = w ? `${w}px` : '';
  th.style.maxWidth = w ? `${w}px` : '';
}

function initCaptureCols() {
  const keys = { 1: 'order', 2: 'items', 3: 'tracking', 4: 'notes' };
  $('rowsTable').querySelectorAll('thead th').forEach((th, i) => {
    const key = keys[i];
    if (!key) return;
    th.insertAdjacentHTML('beforeend', `<span class="col-grip" data-grip="${key}"></span>`);
    applyCaptureWidth(th, key);
  });
}
initCaptureCols();

// whole-list resize: drag the handle on the right edge (mirrors the Stock sheet)
// the search/chips toolbar tracks the sheet's width so they stay aligned
function alignCaptureToolbar() {
  // the find bar is docked INSIDE the sheet column (owner 2026-08-17) and
  // stretches with it natively — the old code pinned it to a PIXEL width
  // here, and nothing re-measured after a sheet-grip drag, so the band
  // stuck out past the sheet's edge (owner 2026-09-16, "the dragger is
  // broken"). Clearing the stale inline sizes is all that's left to do.
  $('findBar').style.width = '';
  $('findBar').style.marginLeft = '';
  $('findBar').style.marginRight = '';
}

let rowsDrag = null;
{
  localStorage.removeItem('captureSheetWidth'); $('capMain').style.width = '';
  requestAnimationFrame(alignCaptureToolbar);
}

window.addEventListener('resize', () => requestAnimationFrame(alignCaptureToolbar));

$('rowsGrip').addEventListener('mousedown', (e) => {
  e.preventDefault();
  rowsDrag = { startX: e.clientX, startW: $('capMain').offsetWidth, w: 0 };
  $('rowsGrip').classList.add('is-active');
});

window.addEventListener('mousemove', (e) => {
  if (!rowsDrag) return;
  const w = Math.max(560, rowsDrag.startW + (e.clientX - rowsDrag.startX));
  rowsDrag.w = w;
  $('capMain').style.width = `${w}px`; // band + sheet resize as one
});

window.addEventListener('mouseup', () => {
  if (!rowsDrag) return;
  if (rowsDrag.w) saveSheetFrac($('capMain'), 'captureSheetWidth', rowsDrag.w);
  rowsDrag = null;
  $('rowsGrip').classList.remove('is-active');
});

$('rowsGrip').addEventListener('dblclick', () => {
  localStorage.removeItem('captureSheetWidth');
  $('capMain').style.width = '';
});

$('rowsTable').addEventListener('mousedown', (e) => {
  const grip = e.target.closest('.col-grip');
  if (!grip) return;
  e.preventDefault();
  const th = grip.closest('th');
  gripDrag = { key: grip.dataset.grip, startX: e.clientX, startW: th.offsetWidth, th, w: 0, storeName: 'capture' };
});

$('rowsTable').addEventListener('dblclick', (e) => {
  const grip = e.target.closest('.col-grip');
  if (!grip) return;
  delete captureColWidths[grip.dataset.grip];
  localStorage.setItem('captureColWidths', JSON.stringify(captureColWidths));
  applyCaptureWidth(grip.closest('th'), grip.dataset.grip);
});

$('stockList').addEventListener('dblclick', (e) => {
  const grip = e.target.closest('.col-grip');
  if (!grip) return;
  delete stockColWidths[grip.dataset.grip];
  delete stockColAuto[grip.dataset.grip]; // truly re-measure, not re-pin
  localStorage.setItem('stockColWidths', JSON.stringify(stockColWidths));
  suppressSortUntil = Date.now() + 250;
  renderStock();
});

$('stockList').addEventListener('click', async (e) => {
  const cp = e.target.closest('[data-copy]');
  if (cp) { copyFromApp(cp.dataset.copy); return; }
  const us = e.target.closest('th[data-unlsort]');
  if (us) {
    unlSortUnits = !unlSortUnits;
    localStorage.setItem('unlSortUnits', unlSortUnits ? '1' : '0');
    renderStock();
    return;
  }
  const skip = e.target.closest('[data-skipsku]');
  if (skip) {
    requireOwner(async () => {
      const res = await api.channelSkip(skip.dataset.skipsku, skip.dataset.skipch, !!skip.dataset.skiprm);
      if (!res.ok) { toast(res.error || 'Could not update.'); return; }
      chanSkips = res.chanSkips || {};
      toast(skip.dataset.skiprm
        ? `${skip.dataset.skipsku} counts as missing on ${channelLabel(skip.dataset.skipch)} again`
        : `${skip.dataset.skipsku} skipped on ${channelLabel(skip.dataset.skipch)}`);
      renderStockChips(); renderStock();
    });
    return;
  }
  const unskip = e.target.closest('[data-unskip]');
  if (unskip) {
    requireOwner(async () => {
      const sku = unskip.dataset.unskip;
      // clear every per-SKU skip; rule skips stay (change those in the rules)
      for (const ch of (chanSkips[String(sku).toUpperCase()] || [])) {
        const res = await api.channelSkip(sku, ch, true);
        if (res.ok) chanSkips = res.chanSkips || {};
      }
      toast(`${sku} back on the listings list`);
      renderStockChips(); renderStock();
    });
    return;
  }
  const ign = e.target.closest('[data-ign]');
  const unign = e.target.closest('[data-unign]');
  if (ign || unign) {
    const sku = (ign || unign).dataset.ign || (unign && unign.dataset.unign);
    requireOwner(async () => {
      const res = await api.unlistedIgnore(sku, !!unign);
      if (!res.ok) { toast(res.error || 'Could not update.'); return; }
      toast(unign ? `${sku} back on the listings list` : `${sku} will never ask for listings again`);
      unlistedSkus = null;
      unlistedDetail = null;
      await loadUnlisted();
      if (stockUnlistedActive) renderStock();
    });
    return;
  }
  const del = e.target.closest('.stock-del-btn');
  if (del) { openStockDelete(del.dataset.delsku, del.dataset.delsid); return; }
  const th = e.target.closest('th[data-sort]');
  if (th) {
    if (e.target.closest('.col-grip') || Date.now() < suppressSortUntil) return;
    const key = th.dataset.sort;
    if (stockSort.key === key) {
      stockSort.dir *= -1;
    } else {
      stockSort = { key, dir: STOCK_COLS[key].text ? 1 : -1 }; // text A→Z, numbers high→low
    }
    renderStock();
    return;
  }
  const renBtn = e.target.closest('button.stock-ren-btn');
  if (renBtn) { openRenameDialog(renBtn.dataset.rensku, renBtn.dataset.rensid); return; }
  const quickAdd = e.target.closest('[data-quickadd]');
  if (quickAdd) {
    // fresh SKU straight from the dead-end search, grid refreshes on create
    openNewSkuDialog({ sku: quickAdd.dataset.quickadd }, () => loadStock());
    return;
  }
  const salesBtn = e.target.closest('button.stock-sales-btn');
  if (salesBtn) { openSalesDialog(salesBtn.dataset.salesku, Number(salesBtn.dataset.avail) || 0); return; }
  const histBtn = e.target.closest('button.stock-hist-btn');
  if (histBtn) { openStockHistory(histBtn.dataset.histsku); return; }
  const wfsxBtn = e.target.closest('button.stock-wfs-btn');
  if (wfsxBtn) { openWfsx(wfsxBtn.dataset.wfssku, wfsxBtn.dataset.wfssid, wfsxBtn); return; }
  const wfsxTag = e.target.closest('[data-wfsxtag]');
  if (wfsxTag) {
    const row = wfsxTag.closest('td');
    const b = row && row.querySelector('button.stock-wfs-btn');
    if (b) openWfsx(b.dataset.wfssku, b.dataset.wfssid, b);
    return;
  }
  const padBtn = e.target.closest('button.ds-pad-btn');
  if (padBtn) { beginPadEdit(padBtn); return; }
  const dsRemove = e.target.closest('button.ds-remove-btn');
  if (dsRemove) {
    const row = dsRemove.closest('tr[data-dsrow]');
    if (row) removeDsSku(row.dataset.dsrow);
    return;
  }
  const dsAddBtn = e.target.closest('button.stock-ds-add');
  if (dsAddBtn) {
    (async () => {
      const sku = dsAddBtn.dataset.dssku;
      const res = await api.dropshipSetPad(sku, 10);
      if (!res.ok) { toast(res.error || 'Could not enroll.'); return; }
      dsPads[String(sku).toUpperCase()] = 10;
      renderStockChips();
      renderStock();
      toast(`${sku} added to the dropship program — pad 10 at DropShip`);
    })();
    return;
  }
  const minApply = e.target.closest('button.min-apply');
  if (minApply) {
    (async () => {
      const res = await api.reorderApply([{ stockItemId: minApply.dataset.applysid, sku: minApply.dataset.applysku, min: Number(minApply.dataset.applymin) }]);
      if (!res.ok || !res.applied) { toast((res.errors && res.errors[0]) || res.error || 'Could not apply.'); return; }
      const item = stockCache && stockCache.items.find(i => i.sku === minApply.dataset.applysku);
      const l = item && (item.levels || []).find(x => x.locationId === stockCache.locationId);
      if (l) l.minimumLevel = Number(minApply.dataset.applymin);
      renderStock();
      toast(`${minApply.dataset.applysku}: Min set to ${minApply.dataset.applymin}`);
    })();
    return;
  }
  const ioBtn = e.target.closest('button.stock-io-btn');
  if (ioBtn) { openOpenOrders(ioBtn.dataset.iosku); return; }
  const costBtn = e.target.closest('button.stock-cost-btn');
  if (costBtn) { beginStockCostEdit(costBtn); return; }
  const minBtn = e.target.closest('button.stock-min-btn');
  if (minBtn) { beginStockMinEdit(minBtn); return; }
  const skuLink = e.target.closest('.sku-link');
  if (skuLink) {
    if (!skuLink.dataset.chsid) { toast(`${skuLink.dataset.chsku} isn't in the loaded stock sheet — refresh Stock first.`); return; }
    openChannelSkus(skuLink.dataset.chsku, skuLink.dataset.chsid);
    return;
  }
  const numBtn = e.target.closest('button.stock-num-btn');
  if (numBtn) { beginStockEdit(numBtn); return; }
  const imgBtn = e.target.closest('button.img-btn');
  if (imgBtn) {
    const item = stockCache && stockCache.items.find(i => i.sku === imgBtn.dataset.imgsku);
    openImgDialog(imgBtn.dataset.imgsku, imgBtn.dataset.sid, item ? item.image : '');
    return;
  }
  const copyEl = e.target.closest('[data-copy]');
  if (copyEl) copyFromApp(copyEl.dataset.copy);
});

/* ---------- open orders per SKU (Stock page drill-down) ---------- */

const IO_CHANNELS = new Set(['walmart', 'ebay', 'temu']);

function ioChannelCell(source) {
  const s = String(source || '').trim();
  const key = s.toLowerCase();
  if (IO_CHANNELS.has(key)) return `<span class="badge badge-${key}">${esc(channelLabel(key))}</span>`;
  return s ? esc(s) : '<span class="cell-missing">—</span>';
}

function ioDate(iso) {
  if (!iso) return '—';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  return `${String(iso).slice(0, 10)} ${fmtTime(iso)}`;
}

// Renders the dialog body; also called directly by the e2e screenshot seed.
// Orders sitting away from the primary warehouse (e.g. routed to DropShip)
// get a muted location pill so the count's spread is visible at a glance.
function ioRender(sku, orders, primaryLocationId) {
  $('ioTitle').textContent = `Open orders — ${sku}`;
  if (!orders.length) {
    $('ioBody').innerHTML = `
      <div class="io-empty">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z"/></svg>
        <div class="rows-empty-title">No open orders</div>
        <div class="rows-empty-hint">No open order currently contains ${esc(sku)}. Orders show up here as soon as Linnworks downloads them.</div>
      </div>`;
    return;
  }
  const units = orders.reduce((a, o) => a + (o.quantity || 0), 0);
  $('ioBody').innerHTML = `
    <p class="dlg-note">${orders.length} order line${orders.length === 1 ? '' : 's'} · ${units} unit${units === 1 ? '' : 's'} reserved</p>
    <div class="io-sheet">
      <table class="rows-table">
        <thead><tr>
          <th class="th-gutter">#</th>
          <th>Channel</th>
          <th>Order #</th>
          <th>Channel SKU</th>
          <th class="th-num">Qty</th>
          <th>Date</th>
        </tr></thead>
        <tbody>${orders.map((o, idx) => `
          <tr>
            <td class="cell-gutter">${idx + 1}</td>
            <td>${ioChannelCell(o.source)}${o.locationName && primaryLocationId && o.locationId !== primaryLocationId
              ? `<span class="io-loc" title="Order is at ${esc(o.locationName)}, not the primary warehouse">${esc(o.locationName)}</span>` : ''}</td>
            <td class="mono">${o.reference
              ? `<span class="copyable" data-copy="${esc(o.reference)}" title="Click to copy ${esc(o.reference)}">${esc(o.reference)}</span>`
              : '<span class="cell-missing">—</span>'}</td>
            <td class="mono">${o.channelSku
              ? `<span class="copyable" data-copy="${esc(o.channelSku)}" title="Click to copy ${esc(o.channelSku)}">${esc(o.channelSku)}</span>`
              : '<span class="cell-missing">—</span>'}${o.via
              ? `<span class="io-via" title="This SKU is inside the bundle ${esc(o.via)} on this order">via ${esc(o.via)}</span>` : ''}</td>
            <td class="num-cell">${o.quantity > 1 ? `<span class="qty-chip" title="${o.quantity} units on this order">×${o.quantity}</span>` : (o.quantity || 0)}</td>
            <td class="mono io-date">${esc(ioDate(o.date))}</td>
          </tr>`).join('')}</tbody>
      </table>
    </div>`;
}

async function openOpenOrders(sku) {
  $('ioTitle').textContent = `Open orders — ${sku}`;
  $('ioBody').innerHTML = '<div class="stock-loading io-loading"><span class="spinner" aria-label="Loading"></span></div>';
  $('ioDialog').showModal();
  const res = await api.getStockOpenOrders(sku);
  if (!$('ioDialog').open) return; // closed while the fetch was running
  if (!res.ok) {
    $('ioBody').innerHTML = `<p class="dlg-note test-result is-fail">${esc(res.error || 'Could not load open orders.')}</p>`;
    return;
  }
  ioRender(sku, res.orders || [], res.primaryLocationId || '');
}

$('ioBody').addEventListener('click', (e) => {
  const copyEl = e.target.closest('[data-copy]');
  if (copyEl) copyFromApp(copyEl.dataset.copy);
});

$('ioClose').addEventListener('click', () => $('ioDialog').close());
$('ioDialog').addEventListener('close', () => focusScan());

/* ---------- Returns page: log + receive popup (design C, 2026-08-07) ---------- */

const RET_CONDS = [
  { key: 'new', label: 'New' },
  { key: 'openbox', label: 'Open box' },
  { key: 'used', label: 'Used' },
  { key: 'scrap', label: 'Scrap' },
  // the customer sent back something else entirely (owner 2026-09-10):
  // the SKU cell holds what ACTUALLY came back — an existing listing
  // (stock moves onto it), a brand-new item, or plain text (log-only)
  { key: 'different', label: 'Different return' },
];
const RET_PREFIX = { openbox: 'OPEN-BOX-', used: 'USED-', scrap: 'SCRAP-' };

// A Scrap return must carry the unit's serial number at the start of its
// note (owner 2026-12-04: "when you filter to scrap, it will require you to
// put a serial number in the notes"). { serial, rest } when the note starts
// with a serial or IMEI — 8+ letters and digits in one piece, at least one a
// digit, with "SN:" / "S/N" / "Serial #" / "IMEI:" allowed in front — or
// null ("locked" is not a serial). The main process refuses the same notes
// (src/main/scrapserial.js) — change both together.
const RET_SN_LABEL_RE = /^(?:s\/?n|serial(?:\s*(?:number|no\.?|#))?|imei\d?)(?:\s*[:#.]+\s*|\s+)/i;
function retScrapSerial(note) {
  const body = String(note || '').trim().replace(RET_SN_LABEL_RE, '');
  const first = body.split(/[\s,;|]+/)[0] || '';
  if (!/^[A-Za-z0-9-]{8,}$/.test(first) || !/\d/.test(first)) return null;
  return { serial: first, rest: body.slice(first.length).replace(/^[\s,;|—·:-]+/, '') };
}
// what to tell the receiver about a Scrap note with no serial in front
function retScrapSerialMsg(note) {
  return String(note || '').trim()
    ? 'That does not look like a serial number — put the serial first in Notes'
    : 'Scrap needs a serial number in Notes — scan it or type it';
}

let retReceivedBy = ''; // last-used initials, config-backed default

function enterReturns() {
  loadRetPast();
  loadUnlisted(); // "not listed" markers on condition targets
  ensureInventory(); // the entry row's and popup's SKU combos need it
  api.getConfig().then(cfg => {
    if (!retReceivedBy && cfg.returnsReceivedBy) retReceivedBy = cfg.returnsReceivedBy;
    // the date cell follows today only while the receiver hasn't typed one
    if (retEntryTr && wsDateAuto) wsDateFill();
    // PO-format channel guessing for the log's open buttons
    retPoPatterns = (cfg.orderPatterns || []).map(p => {
      try { return { ch: p.channel, re: new RegExp(p.pattern) }; } catch { return null; }
    }).filter(Boolean);
    if (retLogAll) renderRetLog(); // buttons on rows rendered before the patterns arrived
  });
}

function retCondLabel(key) {
  const c = RET_CONDS.find(x => x.key === key);
  return c ? c.label : key;
}

// "2026-09-05…" -> "09/05/2026" (owner's sheet format, 2026-09-05)
function retDateUS(iso) {
  const p = String(iso || '').slice(0, 10).split('-');
  return p.length === 3 ? `${p[1]}/${p[2]}/${p[0]}` : '';
}

// "$1,234.50" / "1234.5" / "" -> a non-negative amount (0 = none)
function retMoney(v) {
  return Math.max(0, Number(String(v || '').replace(/[$,\s]/g, '')) || 0);
}

// the sku minus any condition affix it already carries — suggested names
// must never stack (OPEN-BOX-OPEN-BOX-…, owner 2026-09-09)
function retCondCore(sku) {
  const up = String(sku || '').toUpperCase();
  for (const pre of Object.values(RET_PREFIX)) {
    if (up.startsWith(pre) && up.length > pre.length) return up.slice(pre.length);
  }
  for (const suf of ['-OPENBOX', '-USED', '-SCRAP']) {
    if (up.endsWith(suf) && up.length > suf.length) return up.slice(0, up.length - suf.length);
  }
  return up;
}

// the name a missing condition SKU would be created under
function retSuggestCondSku(sku, cond) {
  return `${RET_PREFIX[cond] || ''}${retCondCore(sku)}`.toUpperCase();
}

/* ---------- Receive/Edit-return popup (design-A sheet) ---------- */
// Back to popup receiving (owner 2026-09-05, "make it a popup instead of
// on the line" — the in-sheet entry crowded the row): typing a PO# in the
// log's first cell opens THIS popup prefilled; the pencil on a log row
// opens the same popup in edit mode.

let rv = null; // open popup state; null = closed
let rvCreate = (payload) => api.returnsCreate(payload); // seam: e2e stubs the commit

function rvBlank() {
  return {
    orderId: null, source: '', unmatched: true,
    sku: '', title: '', price: 0, targets: null, condition: 'new',
    pick: '', items: [], received: [], itemIdx: -1, busy: false,
  };
}

function rvFeedback(msg, ok = false) {
  const el = $('rvFeedback');
  el.textContent = msg;
  el.hidden = !msg;
  el.className = `dlg-note test-result${msg ? (ok ? ' is-ok' : ' is-fail') : ''}`;
}

// receive mode, opened from the sheet's entry row (or its + gutter):
// whatever was typed there rides along; a PO still runs the lookup, and
// the order only fills the fields the receiver left blank
function retOpenRecv(po = '', seed = null) {
  rv = rvBlank();
  rvLastLookup = '';
  for (const id of ['rvPo', 'rvCust', 'rvTrk', 'rvSku', 'rvNote', 'rvPick', 'rvPrice']) $(id).value = '';
  $('rvQty').value = '1';
  $('rvBy').value = retReceivedBy;
  $('rvThumb').hidden = true;
  rvFeedback('');
  const s = seed || {};
  if (s.cust) $('rvCust').value = s.cust;
  if (s.trk) $('rvTrk').value = s.trk;
  if (s.sku) { $('rvSku').value = s.sku.toUpperCase(); rv.sku = s.sku.toUpperCase(); }
  if (s.units) $('rvQty').value = s.units;
  if (s.price) $('rvPrice').value = s.price;
  if (s.by) $('rvBy').value = s.by;
  if (s.note) $('rvNote').value = s.note;
  rvRenderCond();
  rvRenderOrder();
  rvThumbUpdate();
  ensureInventory();
  rvBesidePane();
  $('retRecvDialog').showModal();
  $('rvPo').value = String(po || '').trim();
  if ($('rvPo').value) {
    rvLastLookup = $('rvPo').value;
    rvLookup();
  } else if ($('rvSku').value) {
    $('rvSave').focus(); // everything typed already — Enter receives it
  } else if ($('rvCust').value || $('rvTrk').value || $('rvNote').value) {
    $('rvSku').focus(); // details came along; the SKU is the likely next key
  } else {
    $('rvPo').focus();
  }
}

// with the marketplace pane open (and room for both), the popup docks to
// the right so the pane STAYS VISIBLE while receiving
function rvBesidePane() {
  const paneOpen = !$('bDock').hidden;
  const room = window.innerWidth - (paneOpen ? $('bDock').offsetWidth : 0);
  $('retRecvDialog').classList.toggle('beside-pane', paneOpen && room >= 560);
}

function rvThumbUpdate() {
  const src = rv.sku ? invImg(rv.sku) : '';
  $('rvThumb').hidden = !src;
  if (src) $('rvThumb').src = src;
}

// Enter on the PO# (or a prefill from the sheet cell): processed-order
// lookup fills the popup; a multi-item order queues its remaining lines
async function rvLookup() {
  const po = $('rvPo').value.trim();
  if (!po || !rv || rv.busy) return;
  rv.busy = true;
  rvFeedback('Looking the order up…', true);
  const res = await api.returnsLookup(po);
  rv.busy = false;
  if (!res.ok) {
    rvFeedback(`${res.error || 'Not found.'} — enter the details by hand.`);
    rv.unmatched = true;
    rv.orderId = null;
    rv.source = '';
    $('rvCust').focus();
    return;
  }
  rvFeedback('');
  const o = res.order;
  rv.unmatched = false;
  rv.orderId = o.orderId;
  rv.source = o.source;
  $('rvPo').value = o.reference || po;
  // hand-typed details (seeded from the sheet's entry row) outrank the
  // order's — the lookup only fills what the receiver left blank
  if (!$('rvCust').value.trim()) $('rvCust').value = o.customer || '';
  if (!$('rvTrk').value.trim()) $('rvTrk').value = o.tracking || '';
  rv.items = o.items || [];
  rv.received = rv.items.map(() => false);
  const typedSku = $('rvSku').value.trim().toUpperCase();
  const typedAt = typedSku ? rv.items.findIndex(it => String(it.sku || '').toUpperCase() === typedSku) : -1;
  if (typedAt >= 0) rvLoadItemAt(typedAt);
  else if (typedSku) { /* keep the hand-typed line as-is */ }
  else if (rv.items.length) rvLoadItemAt(0);
  else rvLoadItem(null);
  rvRenderOrder();
  $('rvSku').focus();
}

// the Ordered row: every line the order contained, as clickable chips —
// the receiver picks what ACTUALLY came back; ✓ = already received.
// Nothing forces receiving every line, and Units can be fewer than ordered.
function rvRenderOrder() {
  const row = $('rvOrderRow');
  if (!rv || rv.unmatched || !rv.items.length) { row.hidden = true; return; }
  row.hidden = false;
  $('rvOrder').innerHTML = rv.items.map((it, i) => `
    <button type="button" class="rv-item ${i === rv.itemIdx ? 'on' : ''} ${rv.received[i] ? 'done' : ''}" data-i="${i}"
      title="${rv.received[i] ? 'Already received — click to receive more of it' : 'Click to receive this line'}">
      <span class="mono">${esc(it.sku)}</span> ×${it.quantity || 1}${rv.received[i] ? ' ✓' : ''}
    </button>`).join('');
}

$('rvOrder').addEventListener('click', (e) => {
  const b = e.target.closest('.rv-item');
  if (!b || !rv) return;
  rvLoadItemAt(Number(b.dataset.i));
  $('rvQty').focus();
});

function rvLoadItemAt(i) {
  rv.itemIdx = i;
  rvLoadItem(rv.items[i] || null);
}

function rvLoadItem(it) {
  if (it) {
    rv.sku = it.sku;
    rv.title = it.title || '';
    rv.price = it.price || 0;
    rv.targets = it.targets || null;
    $('rvSku').value = it.sku;
    $('rvQty').value = String(it.quantity || 1);
    $('rvPrice').value = Number(it.price) ? Number(it.price).toFixed(2) : '';
  } else {
    rv.itemIdx = -1;
    rv.sku = ''; rv.title = ''; rv.price = 0; rv.targets = null;
    $('rvSku').value = '';
    $('rvQty').value = '1';
    $('rvPrice').value = '';
  }
  rv.condition = 'new';
  rv.pick = '';
  $('rvPick').value = '';
  rvThumbUpdate();
  rvRenderCond();
  rvRenderOrder();
}

// pills + the live "stock lands on …" line. A missing target shows a
// small ⚠ RIGHT NEXT TO the pills (owner 2026-09-07) — pressing it opens
// the "no SKU for this yet — create it?" popover with Create + a manual
// pick, instead of the old always-visible fix row.
function rvRenderCond() {
  if (!rv) return;
  const t = $('rvTarget');
  const known = rv.sku ? (rv.condition === 'new' ? rv.sku : ((rv.targets || {})[rv.condition] || '')) : '';
  const resolved = known || rv.pick;
  const missing = !!rv.sku && !resolved;
  $('rvPills').innerHTML = RET_CONDS.map(c => `
    <button type="button" class="rv-pill is-${c.key} ${rv.condition === c.key ? 'on' : ''}" data-cond="${c.key}"
      role="radio" aria-checked="${rv.condition === c.key}">
      <span class="ret-dd-dot is-${c.key}"></span>${c.label}</button>`).join('')
    + (missing ? `<button type="button" id="rvWarnBtn" class="rv-warn" aria-label="No ${esc(retCondLabel(rv.condition).toLowerCase())} SKU yet"
        title="No ${esc(retCondLabel(rv.condition).toLowerCase())} SKU for ${esc(rv.sku)} yet — click to create it">⚠</button>` : '');
  rvFixClose(); // any re-render invalidates an open popover
  rvRenderNote();
  if (!rv.sku) { t.textContent = ''; t.className = 'rv-target'; return; }
  if (resolved) {
    t.className = 'rv-target';
    t.innerHTML = `stock lands on <span class="mono">${esc(resolved)}</span>${known ? '' : ' <span class="rv-onetime">(picked for this return)</span>'}${retUnlistedMark(resolved)}`;
    return;
  }
  t.textContent = '';
  t.className = 'rv-target';
}

// Scrap asks for the serial in the popup's Notes box too (the same rule as
// the sheet's entry row): amber until a serial is in front, then green
function rvRenderNote() {
  const n = $('rvNote');
  if (!n.dataset.ph) n.dataset.ph = n.getAttribute('placeholder') || '';
  const on = !!rv && rv.condition === 'scrap';
  const ok = on && !!retScrapSerial(n.value);
  n.placeholder = on ? 'Serial number first — scan it or type it…' : n.dataset.ph;
  n.classList.toggle('is-sn', on && !ok);
  n.classList.toggle('is-ok', ok);
  if (!on || ok) n.classList.remove('is-bad');
}
$('rvNote').addEventListener('input', () => { $('rvNote').classList.remove('is-bad'); rvRenderNote(); });

// the ⚠ popover: message + Create + a manual pick, anchored to the button
function rvFixOpen() {
  const warn = $('rvWarnBtn');
  if (!warn || !rv || !rv.sku) return;
  const fix = $('rvFix');
  $('rvFixMsg').innerHTML = `There’s no <b>${esc(retCondLabel(rv.condition).toLowerCase())}</b> SKU for <span class="mono">${esc(rv.sku)}</span> yet — create it?`;
  const suggested = retSuggestCondSku(rv.sku, rv.condition);
  const btn = $('rvCreate');
  const canCreate = RET_PREFIX[rv.condition] && recvLookup === 'ready' && !recvLookupExact(suggested);
  btn.hidden = !canCreate;
  btn.disabled = false;
  btn.innerHTML = `Create <span class="mono">${esc(suggested)}</span>`;
  btn.dataset.sku = suggested;
  btn.title = 'Opens the New SKU sheet prefilled with this name and the base item’s title and price — adjust anything, hit Create, and this return routes into it.';
  $('rvPick').value = '';
  // the popup sheet clips absolute children: anchor to the viewport
  const r = warn.getBoundingClientRect();
  fix.style.left = `${Math.max(8, Math.min(r.left - 40, window.innerWidth - 348))}px`;
  fix.style.top = `${r.bottom + 6}px`;
  fix.hidden = false;
}

function rvFixClose() {
  $('rvFix').hidden = true;
}

$('rvPills').addEventListener('click', (e) => {
  if (e.target.closest('#rvWarnBtn')) {
    if ($('rvFix').hidden) rvFixOpen(); else rvFixClose();
    return;
  }
  const p = e.target.closest('.rv-pill');
  if (!p || !rv) return;
  rv.condition = p.dataset.cond;
  rv.pick = '';
  $('rvPick').value = '';
  rvRenderCond();
});

// clicking anywhere off the popover closes it
document.addEventListener('mousedown', (e) => {
  if (!$('rvFix').hidden && !e.target.closest('#rvFix') && !e.target.closest('#rvWarnBtn')) rvFixClose();
});

// "Make the condition SKU then and there" (owner 2026-09-05): the Create
// button opens the full New SKU sheet prefilled with the suggested
// prefix-name, title and the base item's price — everything editable —
// and on Create the fresh SKU is mapped to the condition and this return
// routes straight into it. Shared by the entry row and the edit popup.
function openCondSkuCreate(baseSku, cond, suggested, onMapped) {
  const parent = recvLookupExact(baseSku);
  openNewSkuDialog({
    sku: suggested,
    title: skuTitleSuggestion(suggested),
    retailPrice: Number(parent && parent.retailPrice) || 0,
  }, async (newSku) => {
    const map = await api.returnsMapSet(baseSku, cond, newSku);
    const target = (map.ok && map.targetSku) || newSku;
    toast(`${baseSku} ${cond} → ${target}`);
    onMapped(target);
  });
}

$('rvCreate').addEventListener('click', () => {
  if (!rv || !rv.sku) return;
  const baseSku = rv.sku;
  const cond = rv.condition;
  openCondSkuCreate(baseSku, cond, $('rvCreate').dataset.sku, (target) => {
    // the popup may have moved on (or closed) while the sheet was open
    if (!rv || rv.sku !== baseSku || rv.condition !== cond) return;
    rv.targets = { ...(rv.targets || {}), [cond]: target };
    rvRenderCond();
  });
});

$('rvPo').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  rvLookup();
});

// clicking off the PO# looks the order up by itself — no Enter needed
// (owner request 2026-08-11); one attempt per typed value
let rvLastLookup = '';
$('rvPo').addEventListener('blur', () => {
  const po = $('rvPo').value.trim();
  if (!rv || rv.busy || !po || po === rvLastLookup || !rv.unmatched) return;
  rvLastLookup = po;
  rvLookup();
});

// editing the PO after a match voids the match — a stale orderId must never
// ride along with a hand-changed number
$('rvPo').addEventListener('input', () => {
  if (!rv) return;
  rv.orderId = null;
  rv.source = '';
  rv.unmatched = true;
  rv.items = [];
  rv.received = [];
  rv.itemIdx = -1;
  rvRenderOrder();
});

$('rvSku').addEventListener('input', () => {
  if (!rv) return;
  rv.sku = $('rvSku').value.trim().toUpperCase();
  rv.targets = null; // typed text is not a picked item; targets re-resolve on pick
  rv.pick = '';
  $('rvPick').value = '';
  // a hand-typed SKU is no longer "that order line": receiving it must not
  // tick an ordered chip, and the ordered-qty hint no longer applies
  rv.itemIdx = -1;
  rvRenderOrder();
  rvThumbUpdate();
  rvRenderCond();
});

async function rvCommit() {
  if (!rv || rv.busy) return false;
  const po = $('rvPo').value.trim();
  const sku = $('rvSku').value.trim().toUpperCase();
  // no PO required (owner 2026-09-09): a return can be logged from any
  // detail — but an entry with nothing identifying it is a misclick
  if (!po && !sku && !$('rvCust').value.trim() && !$('rvTrk').value.trim() && !$('rvNote').value.trim()) {
    rvFeedback('Nothing to log — enter a PO#, SKU, customer, tracking # or note.');
    $('rvPo').focus();
    return false;
  }
  let target = '';
  let qty = 1;
  if (sku) {
    const known = rv.condition === 'new' ? sku : ((rv.targets || {})[rv.condition] || '');
    target = known || String(rv.pick || '').trim();
    if (!target) {
      rvFeedback(`No ${retCondLabel(rv.condition).toLowerCase()} listing for ${sku} — pick or create it first.`);
      return false;
    }
    if (recvLookup === 'ready' && !recvLookupExact(target)) {
      rvFeedback(`Unknown SKU: ${target}. Pick one from the inventory.`);
      return false;
    }
    qty = Number($('rvQty').value);
    if (!Number.isInteger(qty) || qty < 1) { rvFeedback('Units must be a whole number of 1 or more.'); return false; }
    // Scrap saves only with the unit's serial at the front of Notes
    if (rv.condition === 'scrap' && !retScrapSerial($('rvNote').value)) {
      rvFeedback(`${retScrapSerialMsg($('rvNote').value)}.`);
      $('rvNote').classList.add('is-bad');
      $('rvNote').focus();
      return false;
    }
  }
  const by = $('rvBy').value.trim();
  if (by) retReceivedBy = by;
  rv.busy = true;
  $('rvSave').disabled = true;
  rvFeedback('Receiving…', true);
  const res = await rvCreate({
    orderId: rv.orderId || undefined,
    orderNumber: po,
    source: rv.source,
    customer: $('rvCust').value.trim(),
    tracking: $('rvTrk').value.trim(),
    receivedBy: by,
    unmatched: !!rv.unmatched,
    note: sku ? '' : $('rvNote').value.trim(),
    items: sku ? [{
      sku, condition: rv.condition, targetSku: target, qty,
      price: retMoney($('rvPrice').value) || rv.price,
      note: $('rvNote').value.trim(),
    }] : [],
  }).catch(e => ({ ok: false, error: e.message }));
  rv.busy = false;
  $('rvSave').disabled = false;
  if (!res || !res.ok) { rvFeedback((res && res.error) || 'Could not receive.'); return false; }
  rvFeedback('');
  toast(sku ? `Received ${qty} × ${target}` : `Logged return ${po}`);
  loadRetPast();
  if (activePage === 'recovery') rcLoad(); // the PO leaves the not-received list
  return true;
}

// Receive commits the line. With other order lines still unreceived the
// popup STAYS OPEN on the next one; otherwise it closes.
$('rvSave').addEventListener('click', async () => {
  if (!(await rvCommit())) return;
  if (rv.itemIdx >= 0) rv.received[rv.itemIdx] = true;
  const next = rv.items.findIndex((_, i) => !rv.received[i]);
  if (next < 0) { $('retRecvDialog').close(); return; }
  $('rvNote').value = '';
  rvLoadItemAt(next); // refills price from the next line
  $('rvQty').focus();
});

$('rvCancel').addEventListener('click', () => $('retRecvDialog').close());
// the dialog's close event fires on a QUEUED task: when the popup is closed
// and reopened back-to-back (the e2e suite does; a fast hand could too), the
// stale event lands AFTER the reopen — nulling rv then wiped the fresh state
// and made rvCommit bail through its silent !rv guard (the [false,"",""]
// flake, 6 occurrences). Only wipe when the dialog is really closed.
$('retRecvDialog').addEventListener('close', () => { if (!$('retRecvDialog').open) rv = null; });

// live inventory suggestions in the popup's two SKU fields
makeCombo($('rvSku'), document.querySelector('.rv-combo .combo-list'), async (item) => {
  if (!rv) return;
  rv.sku = item.sku;
  rv.pick = '';
  $('rvPick').value = '';
  $('rvSku').value = item.sku;
  rvThumbUpdate();
  const tr = await api.returnsTargets(item.sku);
  if (tr.ok && rv) rv.targets = tr.targets;
  rvRenderCond();
});
makeCombo($('rvPick'), document.querySelector('.rv-pick-combo .combo-list'), (item) => {
  if (!rv) return;
  rv.pick = item.sku;
  $('rvPick').value = item.sku;
  rvRenderCond();
});

/* ---------- in-sheet receiving, NO POPUP (owner 2026-09-10) ---------- */
// The whole receive happens in the sheet's first row: type the PO# and
// Enter — the matched order fills the blank cells IN PLACE; the condition
// is a pill in the row (click for the 4-pill menu, ⚠ beside it when the
// graded listing is missing → an anchored popover creates or picks one);
// Enter again (or the + gutter) saves the return and clears the row.
// Esc clears a half-typed row. The <tr> is a singleton moved (not
// rebuilt) across renders so half-typed values survive every refresh.

let retEntryTr = null;
let wsEls = null; // { po, cust, trk, date, sku, units, price, by, note }
let ws = null;    // inline receive state (mirrors the old popup's rv)
let wsLookupApi = (po) => api.returnsLookup(po); // seam: e2e stubs the lookup

const WS_FIELDS = [
  ['po', 'Type PO# + Enter…', 'mono', 'PO number'],
  ['cust', '', '', 'Customer name'],
  ['trk', '', 'mono', 'Tracking number'],
  ['date', '', 'mono ws-date', 'Date received'],
  ['sku', '', 'mono', 'Returned SKU'],
  ['units', '', 'mono ws-num', 'Units'],
  ['price', '', 'mono ws-num', 'Price'],
  ['by', '', '', 'Received by'],
  ['note', '', '', 'Notes'],
];

// the date cell prefills with today but takes typing like every other
// cell (owner 2026-09-10); auto-updates across midnight only while unedited
let wsDateAuto = true;
function wsDateFill() {
  wsEls.date.value = retDateUS(new Date().toISOString());
  wsDateAuto = true;
}

function wsBlank() {
  return { orderId: null, source: '', unmatched: true, items: [], targets: null, condition: 'new', pick: '', busy: false, looked: '' };
}

/* ---- unsaved drafts (owner 2026-10-22: returns typed in the returns room
   were "not being recorded / disappearing"; every saved one was in the
   shared folder, so the losses were drafts that never saved). A looked-up
   order sits in the row until a second Enter; Esc, a new PO over it, a
   save that wiped what was typed meanwhile, or closing the app threw it
   away without a word. Each of those now lands here, kept on this
   station, until it is put back and saved or discarded. ---- */
const WS_UNSAVED_KEY = 'retUnsaved';
let wsPrev = null; // the loaded draft a newly typed PO is replacing

function wsUnsavedList() {
  try { return JSON.parse(localStorage.getItem(WS_UNSAVED_KEY) || '[]') || []; } catch { return []; }
}
function wsUnsavedStore(list) {
  try { localStorage.setItem(WS_UNSAVED_KEY, JSON.stringify(list.slice(0, 100))); } catch { /* storage full: the card shows what it can */ }
  renderRetUnsaved();
}

// the row as typed + the loaded order behind it
function wsSnapshot() {
  const v = {};
  for (const [key] of WS_FIELDS) v[key] = wsEls[key].value.trim();
  return {
    v, recv: wsRecvVal(), condition: ws.condition, pick: ws.pick, targets: ws.targets,
    orderId: ws.orderId, source: ws.source, unmatched: ws.unmatched, items: ws.items, looked: ws.looked,
  };
}

// a stray PO keystroke is not a return; a SKU, a loaded order or a PO
// that was Entered (looked up) is
function wsWorthKeeping(s) {
  return !!(s && (s.v.sku || s.recv || s.orderId || s.looked));
}

function wsKeepUnsaved(s, why) {
  if (!wsWorthKeeping(s)) return;
  const sku = (s.v.sku || s.recv).toUpperCase();
  const list = wsUnsavedList().filter(d => !(d.v.po === s.v.po && (d.v.sku || d.recv || '').toUpperCase() === sku));
  list.unshift({ ...s, at: new Date().toISOString(), why });
  wsUnsavedStore(list);
}

// Esc: the row clears as before, the draft is kept
function wsDiscard() {
  if (wsPrev) wsKeepUnsaved(wsPrev, 'replaced by a new PO, then cleared');
  wsPrev = null;
  wsKeepUnsaved(wsSnapshot(), 'cleared with Esc before saving');
  wsReset();
}

// a new PO is being looked up or saved: the draft it typed over is kept
// unless it was the same PO all along
function wsSettlePrev() {
  if (!wsPrev) return;
  if (wsPrev.v.po !== wsEls.po.value.trim()) {
    wsKeepUnsaved(wsPrev, `replaced by PO ${wsEls.po.value.trim() || '(blank)'} before saving`);
  }
  wsPrev = null;
}

function renderRetUnsaved() {
  const box = $('retUnsaved');
  if (!box) return;
  const list = wsUnsavedList();
  box.hidden = !list.length;
  if (!list.length) { box.innerHTML = ''; return; }
  box.innerHTML = `
    <div class="ret-uns-head">
      <span class="ret-uns-title">⚠ ${list.length} return${list.length === 1 ? ' was' : 's were'} NOT saved</span>
      <span class="ret-uns-sub">Put one back in the entry row and press Enter to save it, or discard it.</span>
      <button type="button" class="ret-uns-btn ret-uns-x" data-unsall="1">Discard all</button>
    </div>
    ${list.map((d, n) => `
      <div class="ret-uns-row">
        <span class="mono ret-uns-when">${esc(retDateUS(d.at))} ${esc(new Date(d.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</span>
        <span class="mono">${esc(d.v.po || '(no PO)')}</span>
        <span class="mono ret-uns-sku">${esc(d.v.sku || d.recv || '(no SKU)')}</span>
        <span class="ret-uns-cond">${esc(retCondLabel(d.condition))}${d.v.units && d.v.units !== '1' ? ` ×${esc(d.v.units)}` : ''}</span>
        <span class="ret-uns-why">${esc(d.why)}</span>
        <button type="button" class="ret-uns-btn" data-unsput="${n}">Put back</button>
        <button type="button" class="ret-uns-btn ret-uns-x" data-unsdel="${n}">Discard</button>
      </div>`).join('')}`;
}

$('retUnsaved').addEventListener('click', (e) => {
  const all = e.target.closest('[data-unsall]');
  if (all) {
    if (confirm('Discard every unsaved return in this list? They were never saved, so they will be gone.')) wsUnsavedStore([]);
    return;
  }
  const del = e.target.closest('[data-unsdel]');
  if (del) {
    const list = wsUnsavedList();
    list.splice(Number(del.dataset.unsdel), 1);
    wsUnsavedStore(list);
    return;
  }
  const put = e.target.closest('[data-unsput]');
  if (!put || !wsEls) return;
  if (ws.busy || wsWorthKeeping(wsSnapshot())) { toast('Save or clear (Esc) the entry row first.'); return; }
  const list = wsUnsavedList();
  const d = list.splice(Number(put.dataset.unsput), 1)[0];
  if (!d) return;
  wsReset();
  for (const [key] of WS_FIELDS) if (d.v[key] != null && (key !== 'date' || d.v.date)) wsEls[key].value = d.v[key];
  wsDateAuto = false;
  Object.assign(ws, {
    condition: d.condition || 'new', pick: d.pick || '', targets: d.targets || null,
    orderId: d.orderId || null, source: d.source || '', unmatched: d.unmatched !== false,
    items: d.items || [], looked: d.looked || '',
  });
  wsRenderCond();
  const r = wsRecvEl();
  if (r && d.recv) r.value = d.recv;
  wsSetPhase(ws.orderId ? 'ready' : 'idle');
  wsUnsavedStore(list);
  wsEls.sku.focus();
  toast('Back in the entry row — press Enter to save it.', 3000);
});

// closing or restarting the app (Update now included) keeps the draft too
window.addEventListener('beforeunload', () => {
  if (!wsEls) return;
  if (wsPrev) wsKeepUnsaved(wsPrev, 'replaced by a new PO, then the app closed');
  wsKeepUnsaved(wsSnapshot(), ws.busy
    ? 'the app closed mid-save — check the log before saving it again'
    : 'the app closed before it was saved');
});

// Different return keeps the ORDERED SKU in the cell and grows a second
// "→ what came back" line under it (owner 2026-09-10: same look as the
// log's arrow line) — this manages that extra input's life cycle
function wsRecvEl() { return retEntryTr ? retEntryTr.querySelector('#ws_recv') : null; }
function wsRecvVal() { const r = wsRecvEl(); return r ? r.value.trim() : ''; }

function wsSyncRecv() {
  let r = wsRecvEl();
  if (ws.condition !== 'different') { if (r) r.remove(); return; }
  if (r) return;
  wsEls.sku.insertAdjacentHTML('afterend', `<input id="ws_recv" class="ws-in mono ws-recv" type="text"
    placeholder="→ what came back…" autocomplete="off" spellcheck="false" aria-label="What actually came back" />`);
  r = wsRecvEl();
  r.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); wsDiscard(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    wsSave();
  });
  r.addEventListener('input', () => wsRenderCond());
}

function wsInput(key) {
  const [, ph, cls, label] = WS_FIELDS.find(f => f[0] === key);
  // #wsPo keeps its historic id (tests and muscle memory point at it)
  return `<input id="${key === 'po' ? 'wsPo' : `ws_${key}`}" class="ws-in ${cls}" type="text" placeholder="${ph}"
    autocomplete="off" spellcheck="false" aria-label="${label}" />`;
}

function retEntryRow() {
  if (retEntryTr) return retEntryTr;
  ws = wsBlank();
  const tr = document.createElement('tr');
  tr.className = 'ws-row';
  tr.innerHTML = `
    <td class="cell-gutter ws-gutter" id="wsPlus" title="Save this return" role="button">+</td>
    <td class="ws-cell">${wsInput('po')}</td>
    <td class="ws-cell">${wsInput('cust')}</td>
    <td class="ws-cell">${wsInput('trk')}</td>
    <td class="ws-cell">${wsInput('date')}</td>
    <td class="ws-cell">${wsInput('sku')}<div class="combo-list ws-skulist" hidden></div></td>
    <td class="ws-cell ws-cond-cell" id="wsCondCell"></td>
    <td class="ws-cell">${wsInput('units')}</td>
    <td class="ws-cell">${wsInput('price')}</td>
    <td class="ws-cell">${wsInput('by')}</td>
    <td class="ws-cell ws-note-cell" id="wsNoteCell"><span class="ws-sn-tag" aria-hidden="true">${ICONS.barcode}Serial #</span>${wsInput('note')}</td>
    <td class="cell-actions"></td>`;
  retEntryTr = tr;
  wsEls = { condCell: tr.querySelector('#wsCondCell'), noteCell: tr.querySelector('#wsNoteCell') };
  for (const [key] of WS_FIELDS) wsEls[key] = tr.querySelector(key === 'po' ? '#wsPo' : `#ws_${key}`);
  wsDateFill();
  wsEls.date.addEventListener('input', () => { wsDateAuto = false; });
  wsRenderCond();
  // the SKU dropdown's own keys win while it shows options: Enter picks,
  // Esc closes the list — neither saves nor clears the row
  const skuList = tr.querySelector('.ws-skulist');
  const skuListLive = () => !skuList.hidden && !!skuList.querySelector('.combo-opt');
  for (const [key] of WS_FIELDS) {
    wsEls[key].addEventListener('keydown', (e) => {
      if (key === 'sku' && skuListLive() && (e.key === 'Enter' || e.key === 'Escape')) return;
      if (e.key === 'Escape') { e.preventDefault(); wsDiscard(); return; }
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const po = wsEls.po.value.trim();
      // the PO cell's first Enter looks the order up; everything after saves
      if (key === 'po' && po && ws.looked !== po) wsLookup(po);
      else wsSave();
    });
  }
  // suggestions while typing a SKU, like every other picker in the app
  // (owner 2026-09-18: "why am I not seeing suggestions?") — SKU only,
  // no title line; picking resolves the condition targets and moves on
  makeCombo(wsEls.sku, skuList, (item) => {
    wsEls.sku.value = item.sku;
    ws.targets = null;
    ws.pick = '';
    ws.itemIdx = -1;
    wsResolveTargets();
    wsEls.units.focus();
    wsEls.units.select();
  }, { noTitle: true });
  // editing the PO after a match voids the match (a stale orderId must
  // never ride along); a re-typed SKU is no longer "that order line"
  wsEls.po.addEventListener('input', () => {
    // typing over a LOADED order: hold on to that draft until the new PO
    // is Entered (wsSettlePrev), the row is Esc'd or the app closes. A
    // failed lookup overwrote nothing, so retyping its PO is a correction.
    if (!wsPrev && !ws.busy && ws.orderId) {
      wsPrev = wsSnapshot();
      wsPrev.v.po = ws.looked;
    }
    ws.orderId = null; ws.source = ''; ws.unmatched = true;
    ws.items = []; ws.looked = '';
    wsSetPhase('idle'); // the edited PO is a new draft, not the loaded order
  });
  wsEls.sku.addEventListener('input', () => {
    ws.targets = null; ws.pick = '';
    wsRenderCond();
  });
  wsEls.sku.addEventListener('change', () => wsResolveTargets());
  // typing in Notes clears a refused save's red and turns the box green
  // once a serial is in front
  wsEls.note.addEventListener('input', () => { ws.snBad = false; wsRenderNote(); });
  tr.addEventListener('click', (e) => {
    if (e.target.closest('#wsCond')) { wsCondMenu(); return; }
    if (e.target.closest('#wsWarn')) { wsFixOpen(); return; }
    if (e.target.closest('#wsPlus')) wsSave();
  });
  return tr;
}

// the condition cell: the pill (click = 4-pill menu) and the ⚠ that shows
// when the graded listing is missing
function wsRenderCond() {
  if (!wsEls) return;
  wsSyncRecv();
  const sku = wsEls.sku.value.trim();
  const recv = wsRecvVal();
  const c = ws.condition;
  const resolved = c === 'new' ? sku : (((ws.targets || {})[c]) || ws.pick);
  // Different return: the ⚠ means "the → line isn't a listing" (saving is
  // still allowed — it logs with no stock move); other grades block on it
  const missing = c === 'different'
    ? (!!recv && recvLookup === 'ready' && !recvLookupExact(recv))
    : (!!sku && c !== 'new' && !resolved);
  const warnTitle = c === 'different'
    ? `${recv} isn't an inventory listing — it saves as log-only; click to create it or pick what came back`
    : `No ${retCondLabel(c).toLowerCase()} listing for ${sku} yet — click to create or pick one`;
  const html = `
    <button id="wsCond" type="button" class="ret-cond-ro is-${esc(c)}" title="Condition it came back in — click to change">
      <span class="ret-dd-dot is-${esc(c)}"></span>${esc(retCondLabel(c))}</button>
    ${missing ? `<button id="wsWarn" type="button" class="rv-warn" title="${esc(warnTitle)}">⚠</button>` : ''}`;
  // rebuilt only when it changes: a hand-typed SKU re-resolves as the cell
  // loses focus, and swapping the pill under the mouse ate the first click
  if (wsEls.condHtml !== html) { wsEls.condCell.innerHTML = html; wsEls.condHtml = html; }
  wsRenderNote();
}

// Scrap turns the Notes cell into the "Serial #" box (approved mockup
// variants/ret-scrap-serial.html, owner 2026-12-04): amber while it waits
// for the serial, green once one is in front, red after a save was refused.
// Every other condition keeps the plain Notes cell.
function wsRenderNote() {
  if (!wsEls || !wsEls.noteCell) return;
  const on = ws.condition === 'scrap';
  const ok = on && !!retScrapSerial(wsEls.note.value);
  if (!on) ws.snBad = false;
  const bad = on && !ok && !!ws.snBad;
  const cl = wsEls.noteCell.classList;
  cl.toggle('is-sn', on);
  cl.toggle('is-ok', ok);
  cl.toggle('is-bad', bad);
  cl.toggle('is-need', on && !ok && !bad);
  // the entry row has no actions of its own: the box takes that cell's room
  // too, or the tag leaves a narrow Notes column no space for the serial
  const act = wsEls.noteCell.nextElementSibling;
  wsEls.noteCell.colSpan = on ? 2 : 1;
  if (act) act.hidden = on;
  wsEls.note.placeholder = on ? 'Scan or type the serial…' : '';
  wsEls.note.setAttribute('aria-label', on ? 'Notes — the serial number first' : 'Notes');
  wsEls.note.setAttribute('aria-invalid', bad ? 'true' : 'false');
  wsEls.noteCell.title = on ? 'Scrap needs the serial number (or IMEI) first — anything after it is the note' : '';
}

// non-new grades need a landing listing: resolve quietly whenever the SKU
// or condition settles, so the ⚠ only shows for real gaps
async function wsResolveTargets() {
  const sku = wsEls.sku.value.trim().toUpperCase();
  if (!sku || ws.condition === 'new' || ws.condition === 'different' || (ws.targets || {})[ws.condition]) { wsRenderCond(); return; }
  const tr = await api.returnsTargets(sku).catch(() => null);
  if (tr && tr.ok) ws.targets = { ...(tr.targets || {}), ...(ws.targets || {}) };
  wsRenderCond();
}

function wsCondMenu() {
  const old = document.querySelector('.ws-emenu');
  if (old) { old.remove(); return; }
  const anchor = wsEls.condCell.querySelector('#wsCond');
  const menu = document.createElement('div');
  menu.className = 'ws-emenu ret-emenu';
  menu.innerHTML = RET_CONDS.map(c => `
    <button type="button" class="ret-emi ${ws.condition === c.key ? 'is-sel' : ''}" data-cond="${c.key}">
      <span class="ret-dd-dot is-${c.key}"></span>${c.label}</button>`).join('');
  const r = anchor.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 150))}px`;
  menu.style.top = `${r.bottom + 4}px`;
  document.body.appendChild(menu);
  const away = (e) => {
    if (e.target.closest('.ws-emenu')) return;
    document.removeEventListener('mousedown', away, true);
    menu.remove();
  };
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cond]');
    if (!b) return;
    document.removeEventListener('mousedown', away, true);
    menu.remove();
    ws.condition = b.dataset.cond;
    ws.snBad = false;
    wsRenderCond();
    wsResolveTargets();
    if (ws.condition === 'different') {
      // the ordered SKU stays put; typing goes into the new → line
      const r = wsRecvEl();
      if (r) r.focus();
    } else if (ws.condition === 'scrap' && wsEls.sku.value.trim() && !retScrapSerial(wsEls.note.value)) {
      // the next scan is the serial: it lands in the box that asks for it
      wsEls.note.focus();
    }
  });
  setTimeout(() => document.addEventListener('mousedown', away, true), 0);
}

// ⚠ popover (anchored, not a dialog): create the suggested listing or
// pick an existing one — same engine as everywhere else
function wsFixOpen() {
  const warn = wsEls.condCell.querySelector('#wsWarn');
  const diff = ws.condition === 'different';
  const sku = diff ? wsRecvVal().toUpperCase() : wsEls.sku.value.trim().toUpperCase();
  if (!warn || !sku) return;
  const fix = $('wsFix');
  if (!fix.hidden) { wsFixClose(); return; }
  $('wsFixMsg').innerHTML = diff
    ? `<span class="mono">${esc(sku)}</span> isn’t an inventory listing — it saves as a log-only line. Create it, or pick what actually came back:`
    : `There’s no <b>${esc(retCondLabel(ws.condition).toLowerCase())}</b> listing for <span class="mono">${esc(sku)}</span> yet — create it?`;
  const suggested = diff ? sku : retSuggestCondSku(sku, ws.condition);
  const btn = $('wsFixCreate');
  const canCreate = (diff || RET_PREFIX[ws.condition]) && !(recvLookup === 'ready' && recvLookupExact(suggested));
  btn.hidden = !canCreate;
  btn.innerHTML = `Create <span class="mono">${esc(suggested)}</span>`;
  btn.dataset.sku = suggested;
  $('wsFixPick').value = '';
  ensureInventory();
  const r = warn.getBoundingClientRect();
  fix.style.left = `${Math.max(8, Math.min(r.left - 40, window.innerWidth - 348))}px`;
  fix.style.top = `${r.bottom + 6}px`;
  fix.hidden = false;
}

function wsFixClose() { $('wsFix').hidden = true; }

document.addEventListener('mousedown', (e) => {
  if ($('wsFix').hidden) return;
  if (e.target.closest('#wsFix') || e.target.closest('#wsWarn')) return;
  wsFixClose();
}, true);

$('wsFixCreate').addEventListener('click', () => {
  const sku = wsEls.sku.value.trim().toUpperCase();
  const cond = ws.condition;
  wsFixClose();
  if (cond === 'different') {
    // a brand-new item IS what came back: create it, it fills the → line
    openNewSkuDialog({ sku: $('wsFixCreate').dataset.sku, title: skuTitleSuggestion($('wsFixCreate').dataset.sku) }, (newSku) => {
      const r = wsRecvEl();
      if (r) r.value = newSku;
      toast(`${newSku} created`);
      wsRenderCond();
    });
    return;
  }
  openCondSkuCreate(sku, cond, $('wsFixCreate').dataset.sku, (target) => {
    ws.targets = { ...(ws.targets || {}), [cond]: target };
    wsRenderCond();
  });
});

makeCombo($('wsFixPick'), document.querySelector('#wsFix .combo-list'), async (item) => {
  const sku = wsEls.sku.value.trim().toUpperCase();
  const cond = ws.condition;
  if (cond === 'different') {
    // picking IS the answer: that listing fills the → line
    const r = wsRecvEl();
    if (r) r.value = item.sku;
    wsFixClose();
    wsRenderCond();
    return;
  }
  const map = await api.returnsMapSet(sku, cond, item.sku);
  if (!map.ok) { toast(map.error || 'Could not save the mapping.'); return; }
  toast(`${sku} ${cond} → ${map.targetSku}`);
  ws.targets = { ...(ws.targets || {}), [cond]: map.targetSku };
  wsFixClose();
  wsRenderCond();
});

// the entry row's phase, worn where the eye already is (approved demo
// pending-entry.html, owner 2026-09-14): while the lookup runs the +
// becomes a loading circle (just the circle — no gray wash); a loaded,
// not-yet-saved row tints green and the gutter turns into a Save button
function wsSetPhase(p) {
  if (!retEntryTr) return;
  retEntryTr.classList.toggle('is-ready', p === 'ready');
  const plus = retEntryTr.querySelector('#wsPlus');
  if (!plus) return;
  if (p === 'pending') {
    plus.innerHTML = '<span class="ws-spin" aria-label="Looking the order up"></span>';
    plus.title = 'Looking the order up…';
  } else if (p === 'ready') {
    // "Save", not ✓ (owner 2026-10-22): a ✓ read as already saved, and
    // loaded returns were left unsaved in the room
    plus.textContent = 'Save';
    plus.title = 'Order loaded, NOT saved yet — Enter (or click here) saves this return';
  } else {
    plus.textContent = '+';
    plus.title = 'Save this return';
  }
}

// PO# + Enter: the matched order LOADS OVER the row (owner 2026-09-10,
// "as soon as you enter a PO# it will load and overwrite everything") —
// the sheet types like Excel, the lookup stamps the order's truth on it
async function wsLookup(po) {
  if (ws.busy) return;
  wsSettlePrev();
  ws.busy = true;
  wsSetPhase('pending');
  const res = await wsLookupApi(po).catch(e => ({ ok: false, error: e.message }));
  ws.busy = false;
  ws.looked = po;
  if (!res || !res.ok) {
    wsSetPhase('idle');
    ws.unmatched = true; ws.orderId = null; ws.source = '';
    toast(`${(res && res.error) || 'Not found.'} — enter the details by hand.`);
    wsEls.cust.focus();
    return;
  }
  wsSetPhase('ready');
  const o = res.order;
  ws.unmatched = false;
  ws.orderId = o.orderId;
  ws.source = o.source;
  wsEls.po.value = o.reference || po;
  ws.looked = wsEls.po.value.trim();
  wsEls.cust.value = o.customer || '';
  wsEls.trk.value = o.tracking || '';
  ws.items = o.items || [];
  const typed = wsEls.sku.value.trim().toUpperCase();
  let line = typed
    ? ws.items.find(it => String(it.sku || '').toUpperCase() === typed
      || String(it.channelSku || '').toUpperCase() === typed) || null
    : null;
  const distinct = [...new Set(ws.items.map(it => String(it.sku || '').toUpperCase()))];
  if (!line && !typed && distinct.length === 1) line = ws.items[0];
  if (line) wsUseLine(line);
  else if (!typed && ws.items.length > 1) wsLineMenu(); // which line came back?
  wsEls.sku.focus();
}

function wsUseLine(line) {
  wsEls.sku.value = line.sku || '';
  ws.targets = line.targets || null;
  ws.pick = '';
  wsEls.units.value = String(line.quantity || 1);
  wsEls.price.value = Number(line.price) ? Number(line.price).toFixed(2) : '';
  wsRenderCond();
}

// a multi-line order: an anchored menu under the SKU cell picks the line
function wsLineMenu() {
  const old = document.querySelector('.ws-emenu');
  if (old) old.remove();
  const menu = document.createElement('div');
  menu.className = 'ws-emenu ret-emenu';
  const seen = new Set();
  menu.innerHTML = ws.items.filter(it => {
    const k = String(it.sku || '').toUpperCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).map((it, i) => `
    <button type="button" class="ret-emi" data-line="${ws.items.indexOf(it)}">
      <span class="mono">${esc(it.sku)}</span>&nbsp;×${it.quantity || 1}</button>`).join('');
  const r = wsEls.sku.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 260))}px`;
  menu.style.top = `${r.bottom + 4}px`;
  document.body.appendChild(menu);
  const away = (e) => {
    if (e.target.closest('.ws-emenu')) return;
    document.removeEventListener('mousedown', away, true);
    menu.remove();
  };
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-line]');
    if (!b) return;
    document.removeEventListener('mousedown', away, true);
    menu.remove();
    wsUseLine(ws.items[Number(b.dataset.line)]);
  });
  setTimeout(() => document.addEventListener('mousedown', away, true), 0);
}

function wsReset() {
  for (const [key] of WS_FIELDS) wsEls[key].value = '';
  wsDateFill();
  ws = wsBlank();
  wsSetPhase('idle');
  wsFixClose();
  const menu = document.querySelector('.ws-emenu');
  if (menu) menu.remove();
  wsRenderCond();
}

// Enter (or +) saves the row straight through returns:create — the same
// engine the popup used, popup not included
async function wsSave() {
  if (!ws || ws.busy) return;
  const v = {};
  const sent = {}; // raw cells, to tell later typing from this entry
  for (const [key] of WS_FIELDS) { sent[key] = wsEls[key].value; v[key] = sent[key].trim(); }
  const sku = v.sku.toUpperCase();
  if (!v.po && !sku && !v.cust && !v.trk && !v.note) return; // a blank row is a stray Enter
  wsSettlePrev();
  // the order behind THIS row, taken now: a PO typed while the save runs
  // clears ws and must not leak into (or out of) this entry
  const order = { orderId: ws.orderId, source: ws.source, unmatched: ws.unmatched };
  let receivedDay = '';
  if (v.date) {
    const m = v.date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) { toast('Date must look like 09/10/2026.'); wsEls.date.focus(); return; }
    receivedDay = `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  }
  let target = '';
  let qty = 1;
  let received = '';
  if (sku || (ws.condition === 'different' && wsRecvVal())) {
    if (ws.condition === 'different') {
      // the → line holds what ACTUALLY came back: a real listing restocks
      // itself, plain text (e.g. GARBAGE) logs with no stock move
      received = wsRecvVal().toUpperCase();
      if (!received) {
        const r = wsRecvEl();
        if (r) r.focus();
        toast('Type what actually came back on the → line under the SKU.');
        return;
      }
      target = recvLookup === 'ready' && recvLookupExact(received) ? received : '';
    } else {
      target = ws.condition === 'new' ? sku : (((ws.targets || {})[ws.condition]) || String(ws.pick || '').trim());
      if (!target) {
        // one quiet resolve attempt before complaining (hand-typed SKUs);
        // busy, so a second Enter meanwhile can't save the entry twice
        ws.busy = true;
        const tr = await api.returnsTargets(sku).catch(() => null);
        ws.busy = false;
        if (tr && tr.ok) {
          ws.targets = { ...(tr.targets || {}), ...(ws.targets || {}) };
          target = (ws.targets[ws.condition]) || '';
        }
      }
      if (!target) {
        wsRenderCond();
        toast(`No ${retCondLabel(ws.condition).toLowerCase()} listing for ${sku} — press the ⚠ to create or pick one.`);
        return;
      }
      if (recvLookup === 'ready' && !recvLookupExact(target)) {
        toast(`Unknown SKU: ${target}. Pick one from the inventory.`);
        return;
      }
    }
    qty = v.units ? Number(v.units) : 1;
    if (!Number.isInteger(qty) || qty < 1) { toast('Units must be a whole number of 1 or more.'); return; }
  }
  // Scrap saves only with the unit's serial at the front of Notes
  if (ws.condition === 'scrap' && !retScrapSerial(v.note)) {
    ws.snBad = true;
    wsRenderNote();
    toast(retScrapSerialMsg(v.note), 4000);
    wsEls.note.focus();
    wsEls.note.select();
    return;
  }
  const by = v.by || retReceivedBy;
  if (by) retReceivedBy = by;
  ws.busy = true;
  const res = await rvCreate({
    orderId: order.orderId || undefined,
    orderNumber: v.po,
    source: order.source,
    customer: v.cust,
    tracking: v.trk,
    receivedBy: by,
    receivedDay, // the typed Date Received cell (empty = today)
    unmatched: !!order.unmatched,
    note: (sku || received) ? '' : v.note,
    items: (sku || received) ? [{
      // no ordered SKU on record: what came back IS the line
      sku: sku || received,
      received: sku ? received : '',
      condition: ws.condition, targetSku: target, qty,
      price: retMoney(v.price),
      note: v.note,
    }] : [],
  }).catch(e => ({ ok: false, error: e.message }));
  ws.busy = false;
  if (!res || !res.ok) { toast((res && res.error) || 'Could not save the return.'); return; }
  toast((sku || received) ? `Received ${sku || received} ×${qty}` : `Logged ${v.po}`, 2500);
  // the next return may already be going in (a scan lands while the save
  // runs): clear only the cells still holding what was just saved
  const typed = {};
  for (const [key] of WS_FIELDS) if (wsEls[key].value !== sent[key]) typed[key] = wsEls[key].value;
  wsPrev = null;
  wsReset();
  for (const key of Object.keys(typed)) wsEls[key].value = typed[key];
  if (typed.date != null) wsDateAuto = false;
  // a put-back draft that just saved leaves the unsaved card
  const savedSku = (sku || received).toUpperCase();
  const left = wsUnsavedList().filter(d => !(d.v.po === v.po && (d.v.sku || d.recv || '').toUpperCase() === savedSku));
  if (left.length !== wsUnsavedList().length) wsUnsavedStore(left);
  loadRetPast();
  if (!Object.keys(typed).length) wsEls.po.focus();
}


// marketplace link for a returns row: the order's Source ("WALMART", "EBAY"…)
// maps onto the same per-channel URL templates the Capture page's PO# links
// use; no template (or an unmatched return) = no button
function retChannel(source) {
  const key = String(source || '').trim().toLowerCase();
  const s = state || {};
  const hasLink = ((s.returnUrlTemplates || {})[key] || '').trim()
    || ((s.orderUrlTemplates || {})[key] || '').trim();
  return hasLink ? key : '';
}

// an unmatched row has no source, but the PO's FORMAT usually gives the
// marketplace away (owner 2026-09-18: "always have a link to the PO#") —
// the same Settings patterns that classify scanned order numbers decide
let retPoPatterns = null; // [{ch, re}] compiled once per returns visit
function retPoGuess(po) {
  for (const p of retPoPatterns || []) {
    if (p.re.test(po)) return retChannel(p.ch);
  }
  return '';
}

function retPoOpenBtn(po, source) {
  const ch = po ? (retChannel(source) || retPoGuess(String(po).trim())) : '';
  if (!ch) return '';
  return `<button class="btn-icon ret-po-open" data-po="${esc(po)}" data-ch="${ch}"
    title="Open the ${esc(channelLabel(ch))} return for ${esc(po)}">${ICONS.arrowOut}</button>`;
}


// pane open -> the RETURN loads beside the sheets; collapsed -> external.
// kind 'return' picks the marketplace's returns page (Walmart's returns
// search, eBay's return details), falling back to the order page.
function retOpenPo(po, ch) {
  if (!$('bDock').hidden) {
    bShowLoading(`Opening return ${po}`);
    api.browserOpen(po, ch, 'return').then(opened => {
      if (!opened.ok) {
        bHideLoading();
        if (opened.error) toast(opened.error);
      }
    });
  } else {
    api.openOrderPage(po, ch, 'return');
  }
}




// Returns log: one flat stack, every unit a row, newest first — log style
// (condition as a pastel badge, horizontal dividers only). Search filters
// the whole history live.
let retLogAll = null; // [{ r: record, i: item line, ii: item index (-1 = PO-only) }] per unit

// condition SKUs holding returned stock with NO marketplace listing linked
// yet — surfaced as "not listed" markers so the employee knows what to make
let unlistedSkus = null; // Set of UPPERCASE SKUs | null = not loaded
let unlistedDetail = null; // [{sku,title,image,avail}] most units first
let unlistedChannels = []; // sources seen across the inventory ("missing on")
let unlistedIgnored = []; // never-list SKUs (claim bins, fakes)
let unlistedLoading = false;
// channel bypass ("I can't sell this there" — owner 2026-09-12): click a
// channel chip on an Unlisted row to grey it out; the SKU stops counting
// as missing there (per-SKU only — the owner passed on condition rules)
let chanSkips = {}; // { 'SKU': ['walmart', …] }
// Avail header toggle: most units first instead of most gaps first
let unlSortUnits = localStorage.getItem('unlSortUnits') === '1';

// is this channel bypassed for this SKU? ('' = expected, 'sku' = skipped)
function chanSkipKind(sku, ch) {
  return (chanSkips[String(sku).toUpperCase()] || []).includes(ch) ? 'sku' : '';
}
// the channels the Unlisted view judges against, normalized to the three
// marketplace keys (raw sources arrive as 'EBAY', 'TEMU US', 'WALMART'…)
function unlChanKeys() {
  const keys = [];
  for (const c of unlistedChannels) {
    const k = /walmart/i.test(c) ? 'walmart' : /ebay/i.test(c) ? 'ebay' : /temu/i.test(c) ? 'temu' : '';
    if (k && !keys.includes(k)) keys.push(k);
  }
  return keys.length ? keys.sort() : ['ebay', 'temu', 'walmart'];
}
// Every in-stock SKU missing a listing on AT LEAST ONE channel — New
// included (owner 2026-09-14: "it should show every listing, new or open
// box or used"). Computed from the loaded stock sheet + the truthful link
// sets, zero extra API calls; each row carries its own missing-channel
// list so partially-listed items show only the gaps. Until the link sets
// land, the zero-listing scan stands in (those rows miss everywhere).
function unlMissingRows() {
  const chans = unlChanKeys();
  if (stockCache && chLinked && chans.some(ch => chLinked[ch])) {
    const ignored = new Set(unlistedIgnored.map(s => String(s).toUpperCase()));
    const out = [];
    for (const it of stockCache.items) {
      if (!it.stockItemId || ignored.has(String(it.sku).toUpperCase())) continue;
      const l = it.levels.find(x => x.locationId === stockCache.locationId);
      const avail = l ? Math.max(Number(l.stockLevel) || 0, Number(l.available) || 0) : 0;
      if (avail <= 0) continue;
      const missing = chans.filter(ch => chLinked[ch] && !chLinked[ch].has(it.stockItemId));
      if (!missing.length) continue;
      out.push({ sku: it.sku, title: it.title || '', image: it.image || '', stockItemId: it.stockItemId, avail, missing });
    }
    return out;
  }
  return (unlistedDetail || []).map(d => ({ ...d, missing: chans.slice() }));
}

// rows still worth nagging about: at least one missing channel not bypassed
function unlActiveDetail() {
  return unlMissingRows().filter(r => r.missing.some(ch => !chanSkipKind(r.sku, ch)));
}

// a background rescan finished in main: swap the fresh sets in wherever shown
api.on('unlisted:refreshed', () => {
  unlistedSkus = null;
  chLinked = null;
  loadUnlisted();
  loadChLinked();
});

async function loadUnlisted(force) {
  if (unlistedLoading || (state && state.captureOnly)) return;
  unlistedLoading = true;
  try {
    const res = await api.stockUnlisted(!!force);
    if (res.ok) {
      unlistedSkus = new Set(res.skus || []);
      unlistedDetail = res.detail || [];
      unlistedChannels = res.channels || [];
      unlistedIgnored = res.ignored || [];
      chanSkips = res.chanSkips || {};
      if (activePage === 'returns') { renderRetLog(); renderRetTodo(); }
      if (activePage === 'stock' && stockCache) { renderStockChips(); renderStock(); }
    }
  } finally {
    unlistedLoading = false;
  }
}

/* ---------- Channel mapping (in-app Linnworks mapping screen) ---------- */
// Approved design: variants/channel-mapping-ours.html variation 1 — two
// excel-style sheets, select a listing on the left, Link on the right.
// The catalog comes from ChannelMapping/GetChannelItems (cached in main);
// filtering is local and instant.

const chmap = {
  channels: [], chan: null, items: [], sel: null,
  onlyUn: false, busy: '', fresh: '', local: false, // local = demo seed
  hasQty: true, // hide unlinked listings with 0 qty (dead listings) by default
  at: 0, // when Linnworks gave this list (ms)
  reloading: false, // a quiet reload is running: the sheet stays up
};

function chmapChanLabel(c) {
  const s = String((c && c.source) || '').toLowerCase();
  if (s.includes('walmart')) return 'Walmart';
  if (s.includes('ebay')) return 'eBay';
  if (s.includes('temu')) return 'Temu';
  return (c && c.source) || '—';
}

async function chmapOpen() {
  $('chmapDialog').showModal();
  ensureInventory(); // the right sheet is the inventory cache
  if (chmap.local) { renderChmap(); return; }
  if (!chmap.channels.length) {
    chmap.busy = 'Loading channels…';
    renderChmap();
    const res = await api.mappingChannels();
    if (!res.ok) {
      chmap.busy = '';
      renderChmap();
      toast(res.error || 'Could not load the channel list.');
      return;
    }
    chmap.channels = res.channels;
    chmap.chan = chmap.channels.find(c => /walmart/i.test(c.source)) || chmap.channels[0] || null;
  }
  if (chmap.chan && !chmap.items.length) await chmapLoadItems();
  else { renderChmap(); chmapRefresh(false); } // the list on screen, then a newer one if there is one
}

// 15:19 today, 12/02 21:40 for an older day
function chmapWhen(ms) {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, '0');
  const hm = `${two(d.getHours())}:${two(d.getMinutes())}`;
  return d.toDateString() === new Date().toDateString() ? hm : `${two(d.getMonth() + 1)}/${two(d.getDate())} ${hm}`;
}

// Reload the listings with the sheet left up. Opening the dialog asks again
// (main answers from its 10-minute copy, or reads Linnworks when that copy
// is older), and the Refresh button always reads Linnworks. Until now the
// list was read once and kept until the app closed, so a listing Linnworks
// picked up overnight never showed (owner 2026-12-03: a Walmart SKU live
// for days, "No Walmart listing matches").
async function chmapRefresh(force) {
  if (chmap.local || !chmap.chan || chmap.busy || chmap.reloading) return;
  const chan = chmap.chan;
  const label = chmapChanLabel(chan);
  chmap.reloading = true;
  renderChmap();
  const res = await api.mappingItems(chan.id, chan.source, chan.subSource, !!force).catch(e => ({ ok: false, error: e.message }));
  chmap.reloading = false;
  // the channel was switched meanwhile: that load owns the sheet now
  if (chmap.chan !== chan) { renderChmap(); return; }
  if (!res.ok) {
    renderChmap();
    if (force) toast(res.error || 'Could not reload the listings.');
    return;
  }
  const at = Number(res.at) || Date.now();
  if (at > chmap.at) { // never swap in an older list than the one on screen
    const had = new Set(chmap.items.map(w => String(w.sku).toUpperCase()));
    const added = (res.items || []).filter(w => !had.has(String(w.sku).toUpperCase())).length;
    chmap.items = res.items || [];
    chmap.at = at;
    if (chmap.sel && !chmap.items.some(w => w.sku === chmap.sel)) chmap.sel = null;
    if (force) toast(`${chmap.items.length} ${label} listings reloaded · ${added ? `${added} new` : 'nothing new'}`, 4000);
    else if (added) toast(`${added} new ${label} listing${added === 1 ? '' : 's'} since this list was loaded`, 5000);
  } else if (force) {
    toast(`${chmap.items.length} ${label} listings · nothing new`, 4000);
  }
  renderChmap();
}

async function chmapLoadItems(force) {
  if (!chmap.chan) return;
  chmap.busy = `Loading the ${chmapChanLabel(chmap.chan)} catalog…`;
  chmap.sel = null;
  renderChmap();
  const res = await api.mappingItems(chmap.chan.id, chmap.chan.source, chmap.chan.subSource, !!force);
  chmap.busy = '';
  if (!res.ok) {
    chmap.items = [];
    renderChmap();
    toast(res.error || 'Could not load the listings.');
    return;
  }
  chmap.items = res.items;
  chmap.at = Number(res.at) || Date.now();
  renderChmap();
}

function renderChmap() {
  if (!$('chmapDialog').open) return;
  $('chmapChanLbl').textContent = chmapChanLabel(chmap.chan);
  $('chmapSub').textContent = chmap.chan ? chmap.chan.subSource : '';
  $('chmapWmQ').placeholder = `Search ${chmapChanLabel(chmap.chan)} SKU or title…`;
  $('chmapOnlyUn').classList.toggle('on', chmap.onlyUn);
  $('chmapChanMenu').innerHTML = chmap.channels.map(c => `
    <button type="button" data-chid="${c.id}" class="${chmap.chan && c.id === chmap.chan.id ? 'on' : ''}">${esc(chmapChanLabel(c))}</button>`).join('');

  // linked GUID -> Linnworks SKU string, via the inventory cache
  const byId = new Map();
  if (recvItems) for (const it of recvItems) { if (it.stockItemId) byId.set(it.stockItemId, it.sku); }

  $('chmapHasQty').classList.toggle('on', chmap.hasQty);
  const q1 = $('chmapWmQ').value.trim().toLowerCase();
  let hiddenByQty = 0; // search hits that With qty is hiding
  const rows = chmap.items.filter(w => {
    if (chmap.onlyUn && w.linked) return false;
    // dead listings (0 qty on the channel) hide from the unlinked worklist;
    // linked rows stay visible either way
    const dead = chmap.hasQty && !w.linked && !(w.qty > 0);
    if (!q1) return !dead;
    const linkedSku = w.linkedSkuOverride || byId.get(w.linkedItemId) || '';
    const hit = skuMatch(w.sku, q1) || skuMatch(w.title, q1) || skuMatch(linkedSku, q1);
    if (hit && dead) hiddenByQty += 1;
    return hit && !dead;
  });
  const unlinked = chmap.items.filter(w => !w.linked).length;
  $('chmapWmCount').textContent = chmap.busy ? '' : `${unlinked} unlinked / ${chmap.items.length}`;
  // the head says how old the list is, beside the button that reloads it
  $('chmapAsOf').textContent = chmap.local || chmap.busy ? '' : chmap.reloading ? 'updating…' : chmap.at ? `as of ${chmapWhen(chmap.at)}` : '';
  const rf = $('chmapRefresh');
  rf.hidden = chmap.local;
  rf.disabled = !chmap.chan || !!chmap.busy || chmap.reloading;
  rf.classList.toggle('is-spinning', chmap.reloading);
  rf.title = `Reload the ${chmapChanLabel(chmap.chan)} listings from Linnworks${chmap.at ? ` · this list is from ${chmapWhen(chmap.at)}` : ''}`;
  $('chmapWmBody').innerHTML = chmap.busy
    ? `<tr><td colspan="3" class="chmap-none">${esc(chmap.busy)}</td></tr>`
    : rows.slice(0, 400).map(w => {
      const linkedSku = w.linkedSkuOverride || byId.get(w.linkedItemId) || (w.linked ? '(linked)' : '');
      return `
      <tr class="${chmap.sel === w.sku ? 'sel' : ''}" data-wm="${esc(w.sku)}">
        <td class="mono" title="${esc(w.title)}${w.wfs ? ' · Walmart-fulfilled (WFS) listing' : ''} · listed qty ${w.qty || 0}"><span class="chmap-copy" data-copy="${esc(w.sku)}" title="Click to copy ${esc(w.sku)}">${esc(w.sku)}</span>${w.qty > 0 ? ` <span class="chmap-qty">×${w.qty}</span>` : ''}</td>
        <td>${w.linked
          ? `<span class="mono chmap-grn${linkedSku && linkedSku !== '(linked)' ? ' chmap-copy' : ''}"${linkedSku && linkedSku !== '(linked)' ? ` data-copy="${esc(linkedSku)}" title="Click to copy ${esc(linkedSku)}"` : ''}>${esc(linkedSku)}</span>`
          : '<span class="chmap-lk">not linked</span>'}</td>
        <td class="chmap-act">${w.linked && w.rowId ? '<button class="pillbtn chmap-unlink" type="button">Unlink</button>' : ''}</td>
      </tr>`;
    }).join('')
      // a listing that was never linked has no quantity on the channel, so
      // With qty hides the very one being searched for: say so
      || `<tr><td colspan="3" class="chmap-none">${hiddenByQty
        ? `${hiddenByQty} ${esc(chmapChanLabel(chmap.chan))} listing${hiddenByQty === 1 ? ' matches' : 's match'} with no quantity listed — turn off <b>With qty</b> to see ${hiddenByQty === 1 ? 'it' : 'them'}.`
        : `No ${esc(chmapChanLabel(chmap.chan))} listing matches.`}</td></tr>`;

  const q2 = $('chmapLwQ').value.trim().toLowerCase();
  let inv = recvItems ? recvItems.filter(l => !q2
    || skuMatch(l.sku, q2)
    || skuMatch(l.title, q2)) : [];
  if (chmap.fresh) {
    const i = inv.findIndex(l => l.sku === chmap.fresh);
    if (i > 0) inv.unshift(inv.splice(i, 1)[0]);
  }
  $('chmapLwBody').innerHTML = recvLookup !== 'ready'
    ? '<tr><td colspan="2" class="chmap-none">Loading the inventory…</td></tr>'
    : inv.slice(0, 250).map(l => `
      <tr data-lw="${esc(l.sku)}" class="${l.sku === chmap.fresh ? 'chmap-fresh' : ''}">
        <td class="chmap-act2"><button class="pillbtn chmap-link" type="button" ${chmap.sel ? '' : 'disabled'}
          title="${chmap.sel ? `Link ${esc(chmap.sel)} → ${esc(l.sku)}` : 'Select a listing on the left first'}"><svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M137.54,186.36a8,8,0,0,1,0,11.31l-9.94,10A56,56,0,0,1,48,128.05l24-24a56,56,0,0,1,76.81-2.28,8,8,0,1,1-10.64,11.95A40,40,0,0,0,83.35,115.4l-24,24a40,40,0,0,0,56.57,56.56l9.94-9.94A8,8,0,0,1,137.54,186.36Zm70.08-138a56.08,56.08,0,0,0-79.22,0l-9.94,9.95a8,8,0,0,0,11.32,11.31l9.94-9.94a40,40,0,0,1,56.57,56.56l-24,24a40,40,0,0,1-54.85,1.6A8,8,0,1,0,106.8,153.8a56,56,0,0,0,76.81-2.26l24-24A56.08,56.08,0,0,0,207.62,48.38Z"/></svg>Link</button></td>
        <td class="mono" title="${esc(l.title || '')}"><span class="chmap-copy" data-copy="${esc(l.sku)}" title="Click to copy ${esc(l.sku)}">${esc(l.sku)}</span>${l.sku === chmap.fresh ? ' <span class="chmap-new">new</span>' : ''}</td>
      </tr>`).join('')
      || `<tr><td colspan="2" class="chmap-none">Nothing matches — press <b>+ New SKU</b> to create it.</td></tr>`;
}

// (Mappings opens from the Stock page's Actions menu — see stockActionsDlg)
$('chmapClose').addEventListener('click', () => $('chmapDialog').close());
$('chmapOnlyUn').addEventListener('click', () => { chmap.onlyUn = !chmap.onlyUn; renderChmap(); });
$('chmapHasQty').addEventListener('click', () => { chmap.hasQty = !chmap.hasQty; renderChmap(); });
$('chmapRefresh').addEventListener('click', () => chmapRefresh(true));

// links confirmed against Inventory's records (ahead of the channel scan)
// stream in and flip their rows to linked on the spot
api.on('mapping:overlay', (d) => {
  if (chmap.local || !chmap.chan || chmap.chan.id !== d.channelId) return;
  const it = chmap.items.find(w => w.sku === d.sku);
  if (it && !it.linked) {
    it.linked = true;
    it.linkedItemId = d.stockItemId;
    renderChmap();
  }
});
$('chmapWmQ').addEventListener('input', () => renderChmap());
$('chmapLwQ').addEventListener('input', () => renderChmap());

$('chmapChanBtn').addEventListener('click', () => {
  $('chmapChanMenu').hidden = !$('chmapChanMenu').hidden;
});
$('chmapChanMenu').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-chid]');
  if (!b) return;
  $('chmapChanMenu').hidden = true;
  const next = chmap.channels.find(c => c.id === Number(b.dataset.chid));
  if (!next || (chmap.chan && next.id === chmap.chan.id)) return;
  chmap.chan = next;
  chmap.items = [];
  if (!chmap.local) await chmapLoadItems();
  else renderChmap();
});
document.addEventListener('mousedown', (e) => {
  if (!$('chmapChanMenu').hidden && !e.target.closest('.chanwrap')) $('chmapChanMenu').hidden = true;
});

$('chmapWmBody').addEventListener('click', async (e) => {
  // clicking a SKU string copies it (owner 2026-09-16); the row still
  // selects/deselects underneath, so linking flows exactly as before
  const cp = e.target.closest('.chmap-copy');
  if (cp) copyFromApp(cp.dataset.copy);
  const tr = e.target.closest('tr[data-wm]');
  if (!tr) return;
  const item = chmap.items.find(x => x.sku === tr.dataset.wm);
  if (!item) return;
  if (e.target.closest('.chmap-unlink')) {
    if (chmap.local) {
      item.linked = false; item.linkedItemId = ''; item.linkedSkuOverride = '';
      toast(`${item.sku} unlinked`);
      renderChmap();
      return;
    }
    // which Linnworks SKU it was linked to, for the stock history's UNMAPPED line
    const invSku = item.linkedSkuOverride || ((recvItems || []).find(it => it.stockItemId && it.stockItemId === item.linkedItemId) || {}).sku || '';
    const res = await api.mappingUnlink(item.rowId, { sku: invSku, channelSku: item.sku, source: chmap.chan.source, subSource: chmap.chan.subSource });
    if (!res.ok) { toast(res.error || 'Could not unlink.'); return; }
    // mirror of the link path — but the item may hold ANOTHER link on the
    // same channel (a WFS listing, a second SKU), so the chip only flips to
    // unlisted when the remaining link records say the channel is really
    // empty (owner 2026-09-17: unlinking one of two Walmart SKUs wrongly
    // reverted the Walmart chip)
    if (item.linkedItemId && chLinked) {
      const label = chmapChanLabel(chmap.chan).toLowerCase();
      const id = item.linkedItemId;
      api.getChannelSkus(id).then((r) => {
        const still = !!(r && r.ok && (r.channels || []).some((c) => {
          const src = String(c.source || '');
          const l = /walmart/i.test(src) ? 'walmart' : /ebay/i.test(src) ? 'ebay' : /temu/i.test(src) ? 'temu' : '';
          return l === label;
        }));
        if (still || !chLinked || !chLinked[label]) return;
        chLinked[label].delete(id);
        renderStockChips();
        if (activePage === 'stock' && stockCache && !stockLoading) renderStock();
      }).catch(() => { /* chip stays; the next full scan settles it */ });
    }
    item.linked = false;
    item.linkedItemId = '';
    item.linkedSkuOverride = '';
    item.rowId = '';
    toast(`${item.sku} unlinked`);
    renderChmap();
    loadUnlisted();
    return;
  }
  chmap.sel = chmap.sel === item.sku ? null : item.sku;
  renderChmap();
});

$('chmapLwBody').addEventListener('click', async (e) => {
  const cp = e.target.closest('.chmap-copy');
  if (cp) { copyFromApp(cp.dataset.copy); return; } // the Link pill keeps its own click
  const btn = e.target.closest('.chmap-link');
  if (!btn || btn.disabled || !chmap.sel) return;
  const target = e.target.closest('tr[data-lw]').dataset.lw;
  const item = chmap.items.find(x => x.sku === chmap.sel);
  if (!item) return;
  let linkedStockId = '';
  let lastMapOrders = null;
  if (!chmap.local) {
    btn.disabled = true;
    const res = await api.mappingLink(item.sku, chmap.chan.source, chmap.chan.subSource, target, item.channelRefId || '');
    if (!res.ok) { btn.disabled = false; toast(res.error || 'Could not link.'); return; }
    linkedStockId = res.stockItemId || '';
    lastMapOrders = res.orders || null;
  }
  item.linked = true;
  item.linkedSkuOverride = target;
  chmap.sel = null;
  // the retro-link check ran in main: say what actually happened to open
  // orders already carrying this channel SKU instead of guessing
  const ord = chmap.local ? null : lastMapOrders;
  if (!ord || ord.count === 0) {
    toast(`${item.sku} → ${target} linked`);
  } else if (ord.pending === 0) {
    toast(`${item.sku} → ${target} linked — ${ord.count} open order${ord.count === 1 ? '' : 's'} picked up the link, stock deducts when they ship`, 6000);
  } else {
    toast(`${item.sku} → ${target} linked — ${ord.pending} open order${ord.pending === 1 ? '' : 's'} did NOT pick up the link. If they ship that way, deduct ${ord.units} unit${ord.units === 1 ? '' : 's'} by hand.`, 9000);
  }
  renderChmap();
  if (!chmap.local) {
    // the missing-listings sets learn about the link IMMEDIATELY — the scan
    // feed they are built from lags by a full channel scan
    if (linkedStockId && chLinked) {
      const label = chmapChanLabel(chmap.chan).toLowerCase();
      if (chLinked[label]) chLinked[label].add(linkedStockId);
      renderStockChips();
      if (activePage === 'stock' && stockCache && !stockLoading) renderStock();
    }
    chmapLoadItems(true); // silent re-pull picks up the new rowId for Unlink
    loadUnlisted();
  }
});

// + New SKU: minimal popup (SKU + title only, owner request 2026-08-07)
$('chmapNewSku').addEventListener('click', () => {
  $('chmapNfSku').value = $('chmapLwQ').value.trim().toUpperCase();
  $('chmapNfTitle').value = '';
  $('chmapNfNote').hidden = true;
  $('chmapNewDialog').showModal();
  $('chmapNfSku').focus();
});
$('chmapNfCancel').addEventListener('click', () => $('chmapNewDialog').close());
$('chmapNfGo').addEventListener('click', async () => {
  const sku = $('chmapNfSku').value.trim().toUpperCase();
  const title = $('chmapNfTitle').value.trim();
  const bad = validateNewSku({ sku, title, qty: 0 }, recvItems || []);
  const note = $('chmapNfNote');
  if (bad) { note.textContent = bad; note.hidden = false; note.className = 'dlg-note test-result is-fail'; return; }
  const btn = $('chmapNfGo');
  btn.disabled = true;
  btn.textContent = 'Creating…';
  const res = chmap.local
    ? { ok: true, sku, stockItemId: `demo-${sku}` }
    : await api.createSku({ sku, title, qty: 0 });
  btn.disabled = false;
  btn.textContent = 'Create';
  if (!res.ok) { note.textContent = res.error || 'Could not create the SKU.'; note.hidden = false; note.className = 'dlg-note test-result is-fail'; return; }
  if (recvItems) {
    const it = { sku: res.sku || sku, title, stockItemId: res.stockItemId, levels: [], retailPrice: 0 };
    recvItems.unshift(it);
    if (recvBySku) recvBySku.set((res.sku || sku).toLowerCase(), it);
  }
  chmap.fresh = res.sku || sku;
  $('chmapNewDialog').close();
  toast(`${chmap.fresh} created in Linnworks — press Link to attach it`);
  renderChmap();
});

// jump from a to-do row straight to the Stock page's Unlisted view,
// filtered to that SKU (the Reminder banner left at the owner's request
// 2026-08-07 — the to-do card is the one surface on Returns)
function showUnlistedFor(sku) {
  stockUnlistedActive = true;
  stockWfsActive = false;
  stockLowActive = false;
  stockDsActive = false;
  stockActiveView = null;
  stockPendingSearch = sku || ''; // survives the page's settle-enter
  $('stockSearch').value = sku || '';
  $('stockSearchClear').hidden = !sku;
  showPage('stock');
  renderStockChips();
  renderStock();
}

// the to-do card: every created-but-unlisted condition SKU with how many
// units sit unsellable — copy grabs the exact string for Seller Center
// V1 (variants/returns-sheet-v2.html): the two cards wait behind chips on
// the log bar so the sheet starts at the top of the page; a chip click
// expands its card. Counts always render into the chips, the card bodies
// render regardless (the disputes resolve button must stay clickable for
// automation), only visibility is gated.
let retCardOpen = {
  todo: localStorage.getItem('retCardTodo') === '1',
  disp: localStorage.getItem('retCardDisp') === '1',
};
let retTodoCount = 0;
let retDispCount = 0;

function renderRetChips() {
  const box = $('retChips');
  if (!box) return;
  // the "⚠ N need listings" chip left this bar (owner 2026-09-17: "it gets
  // too crowded") — the Stock tab's Unlisted view is the one listings nag
  box.innerHTML = [
    retDispCount ? `<button type="button" class="ret-chip is-disp ${retCardOpen.disp ? 'is-on' : ''}" data-chip="disp"
      title="${retCardOpen.disp ? 'Hide' : 'Show'} the open disputes">${retDispCount} dispute${retDispCount === 1 ? '' : 's'} open</button>` : '',
  ].join('');
}

$('retChips').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-chip]');
  if (!chip) return;
  const k = chip.dataset.chip;
  retCardOpen[k] = !retCardOpen[k];
  localStorage.setItem(k === 'todo' ? 'retCardTodo' : 'retCardDisp', retCardOpen[k] ? '1' : '0');
  if (k === 'todo') renderRetTodo(); else renderRetDisputes();
  renderRetChips();
});

function renderRetTodo() {
  // the chip and its card left the Returns page (owner 2026-09-17: "it gets
  // too crowded") — the Stock tab's Unlisted view carries the listings nag;
  // callers stay wired so re-enabling is a matter of restoring this body
  const box = $('retTodo');
  if (box) box.hidden = true;
  retTodoCount = 0;
}

$('retTodo').addEventListener('click', async (e) => {
  if (e.target.closest('h4')) {
    localStorage.setItem('retTodoCol', $('retTodo').classList.contains('is-collapsed') ? '0' : '1');
    renderRetTodo();
    return;
  }
  const c = e.target.closest('[data-copy]');
  if (c) { copyFromApp(c.dataset.copy); return; }
  const ign = e.target.closest('[data-ign]');
  if (ign) {
    requireOwner(async () => {
      const res = await api.unlistedIgnore(ign.dataset.ign, false);
      if (!res.ok) { toast(res.error || 'Could not ignore.'); return; }
      toast(`${ign.dataset.ign} will never ask for listings again`);
      unlistedSkus = null;
      unlistedDetail = null;
      loadUnlisted();
    });
    return;
  }
});

// the log wears the SAME sheet as the worksheet (same columns, same
// gridlines, same order) — flat and searchable; the pencil opens the
// receive popup in edit mode (popup editing at the owner's request
// 2026-08-07, replacing the earlier inline row)
// "1,099.00" — right-aligned money without the $ (the column header says it)
function retMoneyText(v) {
  return Number(v) ? Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
}

// a "case: 12345" note renders as a small blue chip + the rest of the text.
// The chip is a button: click opens the marketplace's case screen directly
// (owner 2026-09-15, from the Walmart disputes URL), right-click copies.
// A Scrap line's serial (the front of its note) leads as a small "SN" chip,
// so the search box finds the unit by serial; right-click copies it.
function retNoteHtml(note, source, cond) {
  const sn = cond === 'scrap' ? retScrapSerial(note) : null;
  if (sn) {
    return `<span class="ret-note-sn mono" data-sn="${esc(sn.serial)}" title="Serial number ${esc(sn.serial)} · right-click to copy"><i>SN</i>${esc(sn.serial)}</span>${retNoteHtml(sn.rest, source)}`;
  }
  const m = String(note || '').match(DISPUTE_RE);
  if (!m) return esc(note || '');
  const rest = String(note).replace(m[0], '').replace(/^[\s—·,:-]+|[\s—·,:-]+$/g, '');
  const ch = String(source || '').toLowerCase();
  return `<button type="button" class="ret-note-case mono ret-case-open" data-caseno="${esc(m[1])}" data-ch="${esc(ch)}"
    title="Open case ${esc(m[1])} on ${esc(channelLabel(ch))} · right-click to copy the number">case ${esc(m[1])}</button>${esc(rest)}`;
}

// open the marketplace's dispute case screen; a channel with no case URL
// template (or a failed open) falls back to copying the number
function retOpenCase(caseNo, ch) {
  const after = (res) => {
    if (res && res.ok) return;
    copyFromApp(caseNo);
    toast(`No case page set for ${channelLabel(ch)} — case ${caseNo} copied instead`, 4000);
  };
  if (!$('bDock').hidden) {
    bShowLoading(`Opening case ${caseNo}`);
    api.browserOpen(caseNo, ch, 'case').then((res) => {
      if (!res.ok) bHideLoading();
      after(res);
    });
  } else {
    api.openOrderPage(caseNo, ch, 'case').then(after);
  }
}

// every column edits IN PLACE (owner 2026-09-07, retiring the edit popup):
// data-edit names the field a click turns into an editor
function retLogRowHtml(r, i, ii, un, num) {
  const day = String(r.created_at).slice(0, 10);
  const note = i.note || r.note || '';
  return `
    <tr class="ret-past-tr${retFreshGids.has(String(r.id)) ? ' is-fresh' : ''}" data-rid="${r.id}" data-ii="${ii}" data-un="${un}">
      <td class="cell-gutter ${r.unmatched ? 'st-failed' : 'st-captured'}" title="${r.unmatched ? 'Not matched to a Linnworks order' : 'Matched processed order'}">${num}</td>
      <td class="mono ret-cell-po ret-ecell" data-edit="po" title="${esc(r.order_number)}${r.unmatched ? ' — not matched to a Linnworks order' : ''}">${r.order_number ? esc(r.order_number) : '<span class="cell-missing">—</span>'}${retPoOpenBtn(r.order_number, r.source)}</td>
      <td class="ret-cell-cust ret-ecell" data-edit="customer" title="${esc(r.customer || '')}">${r.customer ? esc(r.customer) : '<span class="cell-missing">—</span>'}</td>
      <td class="mono ret-cell-trk ret-ecell" data-edit="tracking" title="${esc(r.tracking || '')}">${r.tracking ? esc(shorten(r.tracking, 16)) : '<span class="cell-missing">—</span>'}</td>
      <td class="mono ret-cell-date ret-ecell" data-edit="day" title="Received ${esc(day)} ${fmtTime(r.created_at)}${r.received_by ? ` by ${esc(r.received_by)}` : ''}">${retDateUS(day)}</td>
      <td class="ret-cell-sku ret-ecell" data-edit="sku">${i.sku ? `<span class="mono">${esc(i.sku)}</span>` : '<span class="cell-missing">—</span>'}
        ${i.condition === 'different' && (i.received || i.targetSku)
    ? `<div class="ret-cell-target" title="${i.targetSku ? `What came back — stock landed on ${esc(i.targetSku)}` : 'What came back — not a listing, no stock moved'}">→ ${esc(i.received || i.targetSku)}${i.targetSku ? retUnlistedMark(i.targetSku) : ''}</div>`
    : (i.targetSku && i.targetSku !== i.sku ? `<div class="ret-cell-target" title="Stock landed on ${esc(i.targetSku)}">→ ${esc(i.targetSku)}${retUnlistedMark(i.targetSku)}</div>` : (i.sku && i.targetSku === i.sku ? retUnlistedMark(i.sku) : ''))}
      </td>
      <td class="ret-cell-cond ret-ecell" data-edit="condition">${i.sku ? `<span class="ret-cond-ro is-${esc(i.condition)}"><span class="ret-dd-dot is-${esc(i.condition)}"></span>${esc(retCondLabel(i.condition))}</span>` : '<span class="cell-missing">—</span>'}
      </td>
      <td class="ret-cell-units mono ret-ecell" data-edit="units">${Number(i.qty) || 1}</td>
      <td class="ret-cell-price mono ret-ecell" data-edit="price">${Number(i.price) ? retMoneyText(i.price) : '<span class="cell-missing">—</span>'}</td>
      <td class="ret-cell-by ret-ro-by ret-ecell" data-edit="receivedBy" title="Received by">${esc(r.received_by || '')}${
        r._st ? (r._actor && r._actor !== r._st
          ? `<span class="ret-by-sub is-edit" title="Last edited at ${esc(r._actor)}">✎ ${esc(r._actor)}</span>`
          : `<span class="ret-by-sub" title="Graded at ${esc(r._st)}">${esc(retSyncInfo && r._st === retSyncInfo.station ? 'this station' : r._st)}</span>`) : ''}</td>
      <td class="ret-cell-note ret-ro-note ret-ecell" data-edit="note" title="${esc(note)}">${retNoteHtml(note, r.source, i.condition)}</td>
      <td class="cell-actions"><span class="ret-log-act">
        <button class="btn-icon ret-log-cam" data-campo="${esc(r.order_number || '')}" title="${r.order_number ? 'Upload photos for this PO — they go in a folder named by the PO#' : 'Upload photos — type any folder name on the phone'}">${ICONS.camera}</button>
        <button class="btn-icon is-danger ret-log-del-btn" title="Delete this return">${ICONS.trash}</button>
      </span></td>
    </tr>`;
}

// amber marker on condition targets that hold returned stock but have no
// marketplace listing linked yet — the employee's "create the listing" cue
function retUnlistedMark(sku) {
  return unlistedSkus && unlistedSkus.has(String(sku || '').toUpperCase())
    ? '<span class="badge-unlisted" title="No marketplace listing is linked to this SKU yet — create the Walmart/eBay listing with EXACTLY this SKU and Linnworks links it automatically">not listed</span>'
    : '';
}

function renderRetLog() {
  if (!retLogAll) return;
  retMarkEditing(null); // a re-render closes any editor — the chip lifts
  const box = $('retPastBox');
  const q = $('retLogSearch').value.trim().toLowerCase();
  // the model (the Linnworks title behind the SKU, e.g. "Galaxy Tab A9")
  // and the condition in both spellings join the haystack (owner
  // 2026-10-08: "search by condition as well as phone model")
  const titleOf = (sku) => { const it = sku && recvBySku ? recvBySku.get(String(sku).toLowerCase()) : null; return it ? it.title : ''; };
  const rows = !q ? retLogAll : retLogAll.filter(({ r, i }) =>
    [r.order_number, r.customer, r.tracking, r.source, r.received_by, r.note,
     i.sku, i.targetSku, i.note, retCondLabel(i.condition), i.condition, titleOf(i.sku), titleOf(i.targetSku)]
      .some(v => String(v || '').toLowerCase().includes(q)));
  $('retLogCount').textContent = retLogAll.length
    ? ` — ${rows.length}${q ? ` of ${retLogAll.length}` : ''} entr${rows.length === 1 ? 'y' : 'ies'}`
    : '';
  // numbered pages once the log outgrows one comfortable screen (owner
  // request 2026-08-13); search always spans the WHOLE log, then pages
  const RET_PAGE = 50;
  const pages = Math.max(1, Math.ceil(rows.length / RET_PAGE));
  if (retLogPage >= pages) retLogPage = pages - 1;
  const pageRows = rows.slice(retLogPage * RET_PAGE, (retLogPage + 1) * RET_PAGE);
  const compact = document.body.classList.contains('ret-compact');
  const noneMsg = retLogAll.length
    ? `Nothing matches “${esc(q)}”.`
    : 'No returns yet — type a PO# in the entry row above to receive the first one.';
  // the entry row survives the innerHTML swap: remember where focus was,
  // rebuild the sheet, move the SAME <tr> back in, put focus back
  const af = document.activeElement;
  const wsFocus = retEntryTr && retEntryTr.contains(af) ? af : null;
  let wsSel = null;
  try { if (wsFocus && wsFocus.selectionStart != null) wsSel = [wsFocus.selectionStart, wsFocus.selectionEnd]; } catch { /* number inputs refuse */ }
  box.innerHTML = `
    <div class="ret-sheet-scroll">
    <table class="recv-sheet-table ret-sheet ret-log-table">
      <thead>
        <tr>
          <th class="th-gutter">#</th>
          <th class="th-po">PO #</th>
          <th class="th-cust">Customer Name</th>
          <th class="th-trk">Tracking #</th>
          <th class="th-date">Date Received</th>
          <th class="th-rsku">Returned SKU</th>
          <th class="th-cond">Condition</th>
          <th class="th-units">Units</th>
          <th class="th-price">Price</th>
          <th class="th-by">Received By</th>
          <th class="th-note">Notes</th>
          <th class="th-actions"></th>
        </tr>
      </thead>
      <tbody class="ret-entry-body"></tbody>
      <tbody>${pageRows.map(({ r, i, ii, un }, idx) => retLogRowHtml(r, i, ii, un, retLogPage * RET_PAGE + idx + 1)).join('')
        || `<tr><td colspan="${compact ? 6 : 12}" class="ret-log-none">${noneMsg}</td></tr>`}</tbody>
    </table>
    </div>
    ${pages > 1 ? `<div class="ret-pager">
      <button class="ret-page-btn ret-page-arrow" data-retpage="${retLogPage - 1}" ${retLogPage === 0 ? 'disabled' : ''} title="Previous page" aria-label="Previous page">‹</button>
      <span class="ret-pager-meta">${retLogPage * RET_PAGE + 1}–${Math.min(rows.length, (retLogPage + 1) * RET_PAGE)} of ${rows.length}</span>
      <button class="ret-page-btn ret-page-arrow" data-retpage="${retLogPage + 1}" ${retLogPage >= pages - 1 ? 'disabled' : ''} title="Next page" aria-label="Next page">›</button></div>` : ''}`;
  box.querySelector('.ret-entry-body').appendChild(retEntryRow());
  retPaintPresence(); // chips survive the rebuild
  if (wsFocus) {
    wsFocus.focus();
    if (wsSel) { try { wsFocus.setSelectionRange(wsSel[0], wsSel[1]); } catch { /* number inputs refuse */ } }
  }
  applyRetCols(box.querySelector('table.ret-log-table')); // widths follow the worksheet
}

/* ---------- pending disputes (note protocol: "case: 12345") ---------- */
// Any return whose note carries a case number is an OPEN dispute; it leaves
// the card when the note also says resolved / closed / won / lost.

// STRICT protocol (owner, 2026-08-11): the note must literally say
// "Case: <number>" — colon required, anything else is just a note
const DISPUTE_RE = /(?:^|\W)case:\s*([A-Za-z0-9-]{3,})/i;
const DISPUTE_DONE_RE = /resolved|closed|won|lost/i;

function renderRetDisputes() {
  const box = $('retDisputes');
  if (!box || !retLogAll) return;
  const open = retLogAll.filter(({ r, i }) => {
    const note = String((i && i.note) || r.note || '');
    return DISPUTE_RE.test(note) && !DISPUTE_DONE_RE.test(note);
  });
  retDispCount = open.length;
  renderRetChips();
  if (!open.length) { box.hidden = true; return; }
  box.hidden = !retCardOpen.disp;
  const days = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
  // same default rule as the listings card: >4 disputes starts collapsed
  const stored = localStorage.getItem('retDispCol');
  const col = stored === null ? open.length > 4 : stored === '1';
  box.classList.toggle('is-collapsed', col);
  box.innerHTML = `
    <h4 class="ret-card-h" title="Click to ${col ? 'expand' : 'collapse'}"><span class="ret-chev">${col ? '▸' : '▾'}</span>${open.length} pending dispute${open.length === 1 ? '' : 's'} to check</h4>
    ${open.map(({ r, i, ii }) => {
      const note = String((i && i.note) || r.note || '');
      const caseNo = (note.match(DISPUTE_RE) || [])[1] || '';
      const age = days(r.created_at);
      return `<div class="ret-todo-row">
        <span class="mono">${esc(r.order_number)}</span>${retPoOpenBtn(r.order_number, r.source)}
        <span class="mono ret-disp-sku">${esc((i && i.sku) || '')}</span>
        <button class="ret-todo-copy ret-case-open" data-caseno="${esc(caseNo)}" data-ch="${esc(String(r.source || '').toLowerCase())}"
          title="Open case ${esc(caseNo)} on ${esc(channelLabel(String(r.source || '').toLowerCase()))} · right-click to copy the number">case ${esc(caseNo)}</button>
        <span class="ret-todo-units ${age >= 7 ? 'ret-disp-old' : ''}">${age === 0 ? 'today' : `${age} day${age === 1 ? '' : 's'} open`}</span>
        ${ii >= 0 ? `<button class="ret-disp-done" data-dispdone="${r.id}|${ii}" title="Mark resolved — appends “resolved” to the note so it leaves this card (the log keeps everything)">✓ resolved</button>` : ''}
      </div>`;
    }).join('')}
    <div class="ret-todo-note">A return joins this card when its note contains <span class="mono">case: 12345</span>. Mark it ✓ when the marketplace closes the dispute.</div>`;
}

$('retDisputes').addEventListener('click', async (e) => {
  if (e.target.closest('h4')) {
    localStorage.setItem('retDispCol', $('retDisputes').classList.contains('is-collapsed') ? '0' : '1');
    renderRetDisputes();
    return;
  }
  const cs = e.target.closest('.ret-case-open');
  if (cs) { retOpenCase(cs.dataset.caseno, cs.dataset.ch); return; }
  const c = e.target.closest('[data-copy]');
  if (c) { copyFromApp(c.dataset.copy); return; }
  const open = e.target.closest('.ret-po-open');
  if (open) { retOpenPo(open.dataset.po, open.dataset.ch); return; }
  const done = e.target.closest('[data-dispdone]');
  if (!done) return;
  const cut = done.dataset.dispdone.lastIndexOf('|');
  const rid = done.dataset.dispdone.slice(0, cut);
  const ii = Number(done.dataset.dispdone.slice(cut + 1));
  const entry = (retLogAll || []).find(x => String(x.r.id) === rid && x.ii === ii);
  if (!entry) return;
  const { r, i } = entry;
  const res = await api.returnsEditUnit({
    id: r.id, itemIndex: ii,
    po: r.order_number, day: String(r.created_at).slice(0, 10),
    customer: r.customer || '', tracking: r.tracking || '',
    sku: i.sku || '', condition: i.condition || 'new',
    note: `${i.note || ''} — resolved`.trim(),
    units: String(Number(i.qty) || 1), receivedBy: r.received_by || '',
  }).catch(err => ({ ok: false, error: err.message }));
  if (!res || !res.ok) { toast((res && res.error) || 'Could not mark resolved.'); return; }
  toast(`Dispute on ${r.order_number} marked resolved`);
  loadRetPast();
});

// right-click a case chip (log note or disputes card) = copy the number
for (const host of ['retPastBox', 'retDisputes']) {
  $(host).addEventListener('contextmenu', (e) => {
    const sn = e.target.closest('.ret-note-sn');
    if (sn) { e.preventDefault(); copyFromApp(sn.dataset.sn); return; }
    const cs = e.target.closest('.ret-case-open');
    if (!cs) return;
    e.preventDefault();
    copyFromApp(cs.dataset.caseno);
  });
}

/* shared returns folder (Google Drive / OneDrive / network share): every
   desktop pointed at the same folder shows ONE returns log. The sheet keeps
   its columns — sync shows as the station chips in the log bar, a station
   subline under Received By, and a green wash on rows arriving from other
   desktops (design signed off from the mockup, owner 2026-09-14). */
let retSyncInfo = null;   // { enabled, station, stations, folderOk, missed }
let retSyncToasted = false;
const retFreshGids = new Set(); // rows to wash on the next render

/* ---------- live presence (LAN): avatars, row chips, busy guard ----------
   Built to the owner-approved preview variants/ret-presence.html
   (2026-09-22). All styling lands via CSSOM — the CSP strips inline
   style attributes. */
let retPresence = { station: '', online: [], editing: {} };
let retEditingGid = null; // the row THIS station currently has open
let retBusyBypass = null; // gid allowed through the warning ("Edit anyway")
const RET_USER_COLORS = ['#047857', '#1F6C9F', '#7C3AED', '#9F2F2D', '#956400'];
function retUserColor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return RET_USER_COLORS[h % RET_USER_COLORS.length];
}
const retUserInitials = (name) => String(name).replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';

api.on('presence:update', (snap) => {
  retPresence = snap && snap.online ? snap : { station: '', online: [], editing: {} };
  retPaintPresence();
});

function retMarkEditing(gid) {
  const g = gid ? String(gid) : null;
  if (retEditingGid === g) return;
  if (retEditingGid) api.presenceEditing(retEditingGid, false).catch(() => { /* beat catches up */ });
  retEditingGid = g;
  if (g) api.presenceEditing(g, true).catch(() => { /* beat catches up */ });
}

// paints WITHOUT re-rendering: chips land on the existing DOM. The bar's
// own Users pill already shows who's around — no second avatar cluster
// (owner 2026-09-22: "the right side is not necessary")
function retPaintPresence() {
  for (const el of document.querySelectorAll('.ret-user-chip')) el.remove();
  for (const tr of document.querySelectorAll('#retPastBox tr.ret-busy')) {
    tr.classList.remove('ret-busy');
    tr.style.removeProperty('--busy-color');
  }
  for (const [gid, who] of Object.entries(retPresence.editing || {})) {
    const tr = document.querySelector(`#retPastBox tr[data-rid="${CSS.escape(gid)}"]`);
    if (!tr) continue;
    tr.classList.add('ret-busy');
    tr.style.setProperty('--busy-color', retUserColor(who));
    const po = tr.querySelector('.ret-cell-po');
    if (po) {
      const chip = document.createElement('span');
      chip.className = 'ret-user-chip';
      chip.textContent = `${retUserInitials(who)} editing`;
      chip.title = `${who} has this return open`;
      chip.style.background = retUserColor(who);
      po.appendChild(chip);
    }
  }
}

// opening a row someone else has open: the one-line popup first
function retBusyGuard(entry, field) {
  const gid = String(entry.r.id);
  const who = (retPresence.editing || {})[gid];
  if (!who || retBusyBypass === gid) return false;
  $('retBusyTitle').textContent = `${who} is editing this return`;
  const dlg = $('retBusyDialog');
  $('retBusyEdit').onclick = () => {
    dlg.close();
    retBusyBypass = gid;
    setTimeout(() => { if (retBusyBypass === gid) retBusyBypass = null; }, 30 * 1000);
    const tr = document.querySelector(`#retPastBox tr[data-rid="${CSS.escape(gid)}"][data-ii="${entry.ii}"]`);
    const cell = tr && tr.querySelector(`[data-edit="${field}"]`);
    if (cell) retBeginEdit(cell, entry, field);
  };
  $('retBusyView').onclick = () => dlg.close();
  dlg.showModal();
  return true;
}

/* option A from variants/returns-stations.html (owner pick 2026-09-15):
   one people pill — stacked initials + "N desktops" + connection dot —
   with a click-open popover naming every desktop and when it was last
   active. The name row of chips it replaces got long fast. */
const RET_ST_IDLE_MS = 24 * 3600e3; // no file write in a day = gray avatar

function retStInitials(name) {
  const parts = String(name || '').split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!parts.length) return '?';
  return ((parts[0][0] || '') + (parts[1] ? parts[1][0] : (parts[0][1] || ''))).toUpperCase();
}

// mtime of a station's file, spoken like a person would
function retStAgo(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 172800) return 'yesterday';
  return `${Math.round(s / 86400)}d ago`;
}

// every desktop wears its own color, identical on every machine: the name
// hashes to a palette slot (.ret-av.c0…c4 in styles.css). This desktop
// stays the solid emerald; a quiet-for-a-day desktop just dims.
function retStColor(name) {
  let h = 0;
  for (const ch of String(name)) h = ((h * 31) + ch.charCodeAt(0)) >>> 0;
  return `c${h % 5}`;
}

function retAvClass(st) {
  if (st.name === retSyncInfo.station) return 'is-you';
  return retStColor(st.name) + (Date.now() - (st.lastTs || 0) > RET_ST_IDLE_MS ? ' is-idle' : '');
}

function renderRetSyncLine() {
  const el = $('retSyncLine');
  if (!el) return;
  if (!retSyncInfo || !retSyncInfo.enabled) { el.hidden = true; retSyncPopClose(); return; }
  el.hidden = false;
  const sts = retSyncInfo.stations || [];
  el.innerHTML = `<button id="retSyncPill" type="button" class="ret-sync-pill" title="${retSyncInfo.folderOk
    ? 'Shared returns folder connected — click for the desktops'
    : 'Shared returns folder unreachable — check the path in Settings'}">
    <span class="ret-avstack">${sts.slice(0, 4).map(st => `<span class="ret-av ${retAvClass(st)}">${esc(retStInitials(st.name))}</span>`).join('')}</span>
    <b>Users</b>
    <span class="ret-sync-dot${retSyncInfo.folderOk ? '' : ' is-bad'}"></span></button>`;
  retSyncPopRefresh(); // an open popover follows fresh data
}

let retSyncPop = null;

function retSyncPopClose() {
  if (retSyncPop) { retSyncPop.remove(); retSyncPop = null; }
}

// quiet rows (owner 2026-09-15): a green dot marks the live desktop instead
// of an "active now" label, and every other desktop can be removed with the
// ✕ that shows on hover — first click arms it, the second deletes that
// station's file from the shared folder (its returns come back if that
// computer ever syncs again under the same name)
function retSyncPopHtml() {
  // this desktop speaks only through its solid emerald avatar — no YOU tag,
  // no dot (owner 2026-09-15: the highlight already says it)
  const rows = (retSyncInfo.stations || []).map(st => {
    const you = st.name === retSyncInfo.station;
    return `<div class="ret-pop-row"${you ? ' title="This desktop"' : ''}>
      <span class="ret-av ${retAvClass(st)}">${esc(retStInitials(st.name))}</span>
      <span class="ret-pop-name"><b>${esc(st.name)}</b></span>
      ${you ? '' : `
        <span class="ret-pop-when">${retStAgo(st.lastTs) || '—'}</span>
        <button type="button" class="ret-pop-x" data-strm="${esc(st.name)}"
          title="Remove ${esc(st.name)} from the shared log — its returns leave every desktop, and come back if that computer syncs again">✕</button>`}
    </div>`;
  }).join('');
  const foot = retSyncInfo.folderOk
    ? '<div class="ret-pop-foot"><span class="ret-sync-dot"></span>Shared folder connected</div>'
    : '<div class="ret-pop-foot is-bad"><span class="ret-sync-dot is-bad"></span>Shared folder unreachable — check the path in Settings</div>';
  return rows + foot;
}

function retSyncPopRefresh() {
  if (!retSyncPop) return;
  if (!retSyncInfo || !retSyncInfo.enabled) { retSyncPopClose(); return; }
  retSyncPop.innerHTML = retSyncPopHtml();
}

$('retSyncLine').addEventListener('click', (e) => {
  if (!e.target.closest('#retSyncPill')) return;
  if (retSyncPop) { retSyncPopClose(); return; }
  const pill = $('retSyncPill');
  retSyncPop = document.createElement('div');
  retSyncPop.className = 'ret-sync-pop';
  retSyncPop.innerHTML = retSyncPopHtml();
  // ✕ = two-step: first click arms ("remove?"), the second deletes the
  // station's file from the shared folder and the log refreshes
  retSyncPop.addEventListener('click', async (ev) => {
    const x = ev.target.closest('.ret-pop-x');
    if (!x) return;
    if (!x.classList.contains('is-armed')) {
      x.classList.add('is-armed');
      x.textContent = 'remove?';
      return;
    }
    const name = x.dataset.strm;
    const res = await api.returnsSyncRemoveStation(name).catch(err => ({ ok: false, error: err.message }));
    if (!res || !res.ok) { toast((res && res.error) || `Could not remove ${name}.`); return; }
    toast(`${name} removed from the shared log`);
    loadRetPast(); // fresh fold: the chip, the popover and the sheet all follow
  });
  document.body.appendChild(retSyncPop);
  const r = pill.getBoundingClientRect();
  const w = retSyncPop.offsetWidth || 300; // right-aligned to the pill, kept on screen
  retSyncPop.style.left = `${Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8))}px`;
  retSyncPop.style.top = `${r.bottom + 8}px`;
  const away = (ev) => {
    if (ev.target.closest('.ret-sync-pop') || ev.target.closest('#retSyncPill')) return;
    document.removeEventListener('mousedown', away, true);
    retSyncPopClose();
  };
  setTimeout(() => document.addEventListener('mousedown', away, true), 0);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') retSyncPopClose();
});

// a peer's file synced in: refresh, wash the moved rows, say who did what
api.on('returns:syncChanged', (d) => {
  const changes = (d && d.changes) || [];
  if (!changes.length) return;
  for (const c of changes) retFreshGids.add(String(c.gid));
  if (activePage === 'recovery') { rcLoad(); return; } // a return logged elsewhere may clear a PO
  if (activePage !== 'returns') return; // the next page open reloads anyway
  loadRetPast();
  const news = changes.filter(c => c.op === 'put' && c.kind === 'new').length;
  const edits = changes.length - news;
  const who = [...new Set(changes.map(c => c.actor))].join(', ');
  toast(`${who}: ${[news ? `${news} new return${news === 1 ? '' : 's'}` : '', edits ? `${edits} change${edits === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')}`, 3500);
});

async function loadRetPast() {
  // shared-folder sync on: { rows, sync }; off: the legacy bare array
  const res = await api.returnsList();
  const returns = Array.isArray(res) ? res : (res && res.rows) || [];
  retSyncInfo = Array.isArray(res) ? null : (res && res.sync) || null;
  renderRetSyncLine();
  if (retSyncInfo && retSyncInfo.missed > 0 && !retSyncToasted) {
    retSyncToasted = true;
    toast(`Caught up from the shared folder — ${retSyncInfo.missed} change${retSyncInfo.missed === 1 ? '' : 's'} from other stations while this one was closed`, 5000);
  }
  retLogAll = [];
  for (const r of returns) {
    // a PO-only return has no item lines but still shows as one row (ii -1)
    if (!r.items.length) {
      retLogAll.push({ r, i: { sku: '', condition: '', targetSku: '', qty: 1, note: '' }, ii: -1, un: 0 });
      continue;
    }
    // one row per ITEM LINE — the Units column carries the quantity,
    // mirroring the worksheet exactly
    r.items.forEach((i, ii) => retLogAll.push({ r, i, ii, un: 0 }));
  }
  renderRetLog();
  renderRetDisputes();
  renderRetUnsaved();
  retFreshGids.clear(); // washed once; later re-renders stay calm
}

let retLogPage = 0;
$('retLogSearch').addEventListener('input', () => { retLogPage = 0; renderRetLog(); });
$('retPastBox').addEventListener('click', (e) => {
  const pg = e.target.closest('[data-retpage]');
  if (pg) { if (pg.disabled) return; retLogPage = Number(pg.dataset.retpage); renderRetLog(); }
});

let retDelCtx = null; // { rid, ii, target } — pending delete confirmation

$('retPastBox').addEventListener('click', (e) => {
  const open = e.target.closest('.ret-po-open');
  if (open) { retOpenPo(open.dataset.po, open.dataset.ch); return; }
  const cs = e.target.closest('.ret-case-open');
  if (cs) { retOpenCase(cs.dataset.caseno, cs.dataset.ch); return; }
  const cam = e.target.closest('.ret-log-cam');
  if (cam) { openClaimsPop(cam.dataset.campo); return; }
  const tr = e.target.closest('tr[data-rid]');
  if (!tr) return;
  if (e.target.closest('.ret-log-del-btn')) {
    const entry = (retLogAll || []).find(x => String(x.r.id) === tr.dataset.rid && x.ii === Number(tr.dataset.ii));
    if (!entry) return;
    const qty = Number(entry.i.qty) || 1;
    retDelCtx = { rid: entry.r.id, ii: entry.ii, target: entry.i.targetSku || '' };
    $('retDelLine').textContent = [entry.r.order_number, entry.i.sku, entry.i.sku ? retCondLabel(entry.i.condition) : '', qty > 1 ? `×${qty}` : '']
      .filter(Boolean).join(' · ');
    $('retDelStockWrap').hidden = !retDelCtx.target;
    $('retDelStock').checked = !!retDelCtx.target;
    $('retDelTarget').textContent = retDelCtx.target ? `−${qty} ${retDelCtx.target}` : '';
    $('retDelDialog').showModal();
    return;
  }
  // click a cell -> edit it in place (owner 2026-09-07, the popup pencil
  // retired: "each column would be editable")
  const td = e.target.closest('td[data-edit]');
  if (td && !e.target.closest('button') && !td.querySelector('.ret-ein, .ret-emenu')) {
    const entry = (retLogAll || []).find(x => String(x.r.id) === tr.dataset.rid && x.ii === Number(tr.dataset.ii));
    if (entry) retBeginEdit(td, entry);
  }
});

/* ---------- in-place log editing ---------- */
// One editor at a time. Enter/blur saves through the SAME qty-aware
// corrections engine the popup used (returns:editUnit re-resolves the
// condition target and fixes stock); Esc cancels. The row re-renders from
// the server's truth after every save.

let retEditApi = (p) => api.returnsEditUnit(p); // seam: e2e stubs the save

// the full field set editUnit wants, taken from the row, with the edited
// value swapped in by the caller
function retEditPayload({ r, i, ii }) {
  return {
    id: r.id, itemIndex: ii,
    po: r.order_number || '', day: String(r.created_at).slice(0, 10),
    customer: r.customer || '', tracking: r.tracking || '',
    sku: i.sku || '', condition: i.condition || 'new',
    note: ii >= 0 ? (i.note || '') : (r.note || ''),
    units: String(Number(i.qty) || 1), receivedBy: r.received_by || '',
    price: Number(i.price) || 0, settle: Number(i.settle) || 0,
  };
}

// `more` rides extra fields along with the edited one (a row turned Scrap
// saves its condition and its serial-led note in one go)
async function retSaveEdit(entry, field, value, more) {
  const payload = retEditPayload(entry);
  if (more) Object.assign(payload, more);
  if (field === 'day') {
    // the cell shows MM/DD/YYYY; editUnit wants YYYY-MM-DD
    const m = String(value).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) { toast('Date must look like 09/05/2026.'); renderRetLog(); return; }
    payload.day = `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  } else if (field === 'price') {
    payload[field] = retMoney(value);
  } else if (field === 'units') {
    payload.units = String(value).trim();
  } else if (field === 'sku') {
    payload.sku = String(value).trim().toUpperCase();
  } else {
    payload[field] = String(value).trim();
  }
  // Scrap keeps its serial: a line that becomes Scrap needs one, and a note
  // edit may not take it away. Older Scrap lines saved without one (before
  // 2026-12-04) stay editable as they are.
  if (payload.condition === 'scrap' && !retScrapSerial(payload.note)
    && (entry.i.condition !== 'scrap' || retScrapSerial(entry.i.note))) {
    toast(retScrapSerialMsg(payload.note), 4000);
    renderRetLog();
    return;
  }
  const res = await retEditApi(payload).catch(e => ({ ok: false, error: e.message }));
  if (!res || !res.ok) {
    toast((res && res.error) || 'Could not save.');
    renderRetLog(); // the cell falls back to what the log really holds
    return;
  }
  toast(res.stockNote ? `Saved — ${res.stockNote}` : 'Saved', 2500);
  loadRetPast();
}

// the current cell text an editor starts from
function retEditValue({ r, i, ii }, field) {
  switch (field) {
    case 'po': return r.order_number || '';
    case 'customer': return r.customer || '';
    case 'tracking': return r.tracking || '';
    case 'day': return retDateUS(r.created_at);
    case 'sku': return i.sku || '';
    case 'units': return String(Number(i.qty) || 1);
    case 'price': return Number(i.price) ? Number(i.price).toFixed(2) : '';
    case 'receivedBy': return r.received_by || '';
    case 'note': return ii >= 0 ? (i.note || '') : (r.note || '');
    default: return '';
  }
}

function retBeginEdit(td, entry, field = td.dataset.edit) {
  if (retBusyGuard(entry, field)) return; // someone else is in this row
  // only one editor open: any other cell mid-edit falls back to display
  const other = $('retPastBox').querySelector('.ret-ein, .ret-emenu');
  if (other) renderRetLog();
  for (const stray of document.querySelectorAll('.ret-notebox, .ret-emenu-pop')) stray.remove();
  retMarkEditing(entry.r.id); // the chip on every other desktop
  if (field === 'condition') { retBeginCondEdit(td, entry); return; }
  if (field === 'note') { retBeginNoteEdit(td, entry); return; }
  const startVal = retEditValue(entry, field);
  const mono = ['po', 'tracking', 'day', 'sku', 'units', 'price', 'receivedBy'].includes(field);
  const isSku = field === 'sku';
  td.innerHTML = `<input class="ret-ein${mono ? ' mono' : ''}" type="text" autocomplete="off" spellcheck="false" />${isSku ? '<div class="combo-list" hidden></div>' : ''}`;
  const input = td.querySelector('input');
  input.value = startVal;
  input.focus();
  input.select();
  let done = false;
  const finish = (save) => {
    if (done) return;
    done = true;
    const val = input.value;
    if (save && val.trim() !== startVal.trim()) retSaveEdit(entry, field, val);
    else renderRetLog();
  };
  // the SKU cell queries the inventory like every other picker — a PO
  // that arrived without its product still gets a searched, real SKU
  // (owner 2026-09-18). The combo's Enter picks; the fallback below
  // saves typed text when the lookup has nothing (offline, new SKU).
  if (isSku) {
    ensureInventory();
    // SKU only, no title line in the list (owner 2026-09-18) — titles
    // still match while typing, they just don't render
    makeCombo(input, td.querySelector('.combo-list'), (item) => { input.value = item.sku; finish(true); }, { noTitle: true });
  }
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finish(true); }
    if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => { if (isSku) setTimeout(() => finish(true), 150); else finish(true); });
}

// the note edits in a floating box over the cell — the column is too
// narrow to read what you type (owner 2026-09-18). Enter saves,
// Shift+Enter makes a new line, Esc cancels.
function retBeginNoteEdit(td, entry) {
  const startVal = retEditValue(entry, 'note');
  const r = td.getBoundingClientRect();
  td.innerHTML = '<input class="ret-ein" type="text" hidden />'; // keeps the cell's edit ring on
  const box = document.createElement('div');
  box.className = 'ret-notebox';
  box.innerHTML = '<textarea class="ret-notein" rows="3" spellcheck="false"></textarea><div class="ret-notehint">Enter saves · Esc cancels</div>';
  document.body.appendChild(box);
  const w = Math.max(340, Math.min(r.width + 60, 480));
  box.style.width = `${w}px`;
  box.style.left = `${Math.max(8, Math.min(r.left - 6, window.innerWidth - w - 8))}px`;
  box.style.top = `${Math.max(8, Math.min(r.top - 8, window.innerHeight - 132))}px`;
  const input = box.querySelector('textarea');
  input.value = startVal;
  input.focus();
  input.select();
  let done = false;
  const finish = (save) => {
    if (done) return;
    done = true;
    box.remove();
    const val = input.value;
    if (save && val.trim() !== startVal.trim()) retSaveEdit(entry, 'note', val);
    else renderRetLog();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); finish(true); }
    if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => finish(true));
}

// the condition cell edits through a small menu of the four pills
function retBeginCondEdit(td, entry) {
  if (!entry.i.sku) return; // a PO-only row has no line to grade
  // the menu FLOATS over the table (owner-picked pop-over, 2026-09-21) —
  // packed into the cell it stretched the whole row open
  const r = td.getBoundingClientRect();
  const menu = document.createElement('div');
  menu.className = 'ret-emenu ret-emenu-pop';
  menu.innerHTML = RET_CONDS.map(c => `
    <button type="button" class="ret-emi ${entry.i.condition === c.key ? 'is-sel' : ''}" data-cond="${c.key}">
      <span class="ret-dd-dot is-${c.key}"></span>${c.label}</button>`).join('');
  document.body.appendChild(menu);
  const place = () => {
    const rr = td.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(rr.left - 4, window.innerWidth - menu.offsetWidth - 8))}px`;
    const below = rr.bottom + 4;
    menu.style.top = `${below + menu.offsetHeight + 8 > window.innerHeight ? Math.max(8, rr.top - menu.offsetHeight - 4) : below}px`;
  };
  place();
  td.classList.add('is-econd'); // the cell keeps its edit ring while the menu floats
  // the menu follows its cell while anything scrolls (same drift the SKU
  // combo had, owner 2026-09-21)
  const follow = () => { if (document.contains(td)) place(); else cleanup(); };
  window.addEventListener('scroll', follow, true);
  window.addEventListener('resize', follow);
  const cleanup = () => {
    menu.remove();
    td.classList.remove('is-econd');
    document.removeEventListener('mousedown', away, true);
    window.removeEventListener('scroll', follow, true);
    window.removeEventListener('resize', follow);
  };
  const away = (e) => {
    if (e.target.closest('.ret-emenu-pop')) return;
    cleanup();
    renderRetLog();
  };
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cond]');
    if (!b) return;
    cleanup();
    if (b.dataset.cond === entry.i.condition) { renderRetLog(); return; }
    retCondEdit(entry, b.dataset.cond);
  });
  setTimeout(() => document.addEventListener('mousedown', away, true), 0);
}

// a graded condition first checks a landing exists; a missing one opens
// the create-or-pick dialog instead of bouncing off the server error
// (owner 2026-09-09: "if there isn't one, allow me to create it on this page")
async function retCondEdit(entry, cond) {
  if (cond === 'new') { retSaveEdit(entry, 'condition', cond); return; }
  // Different return: the server decides log-only vs restock from whether
  // the SKU is a real listing — no mapping to check here
  if (cond === 'different') { retSaveEdit(entry, 'condition', cond); return; }
  const tr = await api.returnsTargets(entry.i.sku).catch(() => null);
  // lookup unavailable: let the save try anyway, the server re-resolves
  if (!tr || !tr.ok) { retSaveCond(entry, cond); return; }
  if ((tr.targets || {})[cond]) { retSaveCond(entry, cond); return; }
  renderRetLog(); // the cell falls back to display while the dialog takes over
  openRetCondFix(entry, cond);
}

// the graded save itself. A line turning Scrap with no serial at the front
// of its note asks for one first (owner 2026-12-04) and saves both together.
function retSaveCond(entry, cond) {
  if (cond === 'scrap' && !retScrapSerial(entry.i.note)) { retAskSerial(entry); return; }
  retSaveEdit(entry, 'condition', cond);
}

// "Serial #" box floating over the row's Notes cell: scan or type, Enter
// saves the row as Scrap with the serial in front of whatever the note
// already said; Esc (or clicking away) leaves the row as it was.
function retAskSerial(entry) {
  for (const stray of document.querySelectorAll('.ret-notebox, .ret-emenu-pop')) stray.remove();
  renderRetLog();
  const tr = [...$('retPastBox').querySelectorAll('tr[data-rid]')]
    .find(x => x.dataset.rid === String(entry.r.id) && Number(x.dataset.ii) === entry.ii);
  const td = tr && tr.querySelector('td[data-edit="note"]');
  const r = td ? td.getBoundingClientRect() : { left: window.innerWidth / 2 - 180, top: window.innerHeight / 3, width: 300 };
  if (td) td.classList.add('is-econd'); // the cell wears the edit ring meanwhile
  retMarkEditing(entry.r.id);
  const box = document.createElement('div');
  box.className = 'ret-notebox ret-snbox';
  box.innerHTML = `
    <div class="ret-snbox-head">Scrap needs the serial number</div>
    <label class="ret-snbox-line"><span class="ws-sn-tag">${ICONS.barcode}Serial #</span><input class="ret-snin mono" type="text" autocomplete="off" spellcheck="false" placeholder="Scan or type the serial…" aria-label="Serial number" /></label>
    <div class="ret-notehint">Enter saves as Scrap · Esc cancels</div>`;
  document.body.appendChild(box);
  const w = Math.max(340, Math.min(r.width + 60, 480));
  box.style.width = `${w}px`;
  box.style.left = `${Math.max(8, Math.min(r.left - 6, window.innerWidth - w - 8))}px`;
  box.style.top = `${Math.max(8, Math.min(r.top - 8, window.innerHeight - 132))}px`;
  const input = box.querySelector('input');
  const hint = box.querySelector('.ret-notehint');
  input.focus();
  let done = false;
  const finish = (save) => {
    if (done) return;
    if (save) {
      const typed = input.value.trim();
      const note = [typed, String(entry.i.note || '').trim()].filter(Boolean).join(' ');
      if (!retScrapSerial(note)) {
        box.classList.add('is-bad');
        hint.textContent = typed ? 'That does not look like a serial number' : 'Scan or type the serial first';
        input.focus();
        input.select();
        return;
      }
      done = true;
      box.remove();
      retSaveEdit(entry, 'condition', 'scrap', { note });
      return;
    }
    done = true;
    box.remove();
    renderRetLog();
  };
  input.addEventListener('input', () => {
    box.classList.remove('is-bad');
    box.classList.toggle('is-ok', !!retScrapSerial(input.value));
    hint.textContent = 'Enter saves as Scrap · Esc cancels';
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finish(true); }
    if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => finish(false));
}

/* ---------- "no listing for this condition" dialog (log edits) ---------- */
let retCondCtx = null; // { entry, cond } while the dialog is open

function openRetCondFix(entry, cond) {
  retCondCtx = { entry, cond };
  const suggested = retSuggestCondSku(entry.i.sku, cond);
  const btn = $('retCondCreate');
  const canCreate = !!RET_PREFIX[cond] && !(recvLookup === 'ready' && recvLookupExact(suggested));
  btn.hidden = !canCreate;
  btn.innerHTML = `＋ Create <span class="mono">${esc(suggested)}</span>`;
  btn.dataset.sku = suggested;
  $('retCondPick').value = '';
  ensureInventory(); // the pick combo searches the live list
  $('retCondDialog').showModal();
}

$('retCondCreate').addEventListener('click', () => {
  if (!retCondCtx) return;
  const { entry, cond } = retCondCtx;
  $('retCondDialog').close();
  // the New SKU sheet opens prefilled; creating maps the condition and
  // the pending edit saves itself on top
  openCondSkuCreate(entry.i.sku, cond, $('retCondCreate').dataset.sku, () => {
    retSaveCond(entry, cond);
  });
});

makeCombo($('retCondPick'), document.querySelector('.retcond-combo .combo-list'), async (item) => {
  if (!retCondCtx) return;
  const { entry, cond } = retCondCtx;
  $('retCondDialog').close();
  const map = await api.returnsMapSet(entry.i.sku, cond, item.sku);
  if (!map.ok) { toast(map.error || 'Could not save the mapping.'); return; }
  toast(`${entry.i.sku} ${cond} → ${map.targetSku}`);
  retSaveCond(entry, cond);
});

$('retCondCancel').addEventListener('click', () => $('retCondDialog').close());
$('retCondDialog').addEventListener('close', () => { retCondCtx = null; });

$('retDelCancel').addEventListener('click', () => $('retDelDialog').close());
$('retDelConfirm').addEventListener('click', async () => {
  if (!retDelCtx) return;
  const res = await api.returnsDeleteUnit({
    id: retDelCtx.rid, itemIndex: retDelCtx.ii,
    removeStock: !!retDelCtx.target && $('retDelStock').checked,
  });
  $('retDelDialog').close();
  if (!res.ok) { toast(res.error || 'Could not delete.'); return; }
  toast(res.stockNote ? `Return deleted — ${res.stockNote}` : 'Return deleted');
  retDelCtx = null;
  loadRetPast();
});

/* ---------- condition-mapping editor ---------- */

let mapRows = null; // [{ baseSku, conds: { openbox|used|scrap: { sku, source } } }]
const MAP_CONDS = [['openbox', 'Open box'], ['used', 'Used'], ['scrap', 'Scrap']];

async function openMappings() {
  $('mapSearch').value = '';
  $('mapCount').textContent = '';
  $('mapList').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
  $('mapDialog').showModal();
  ensureInventory(); // the cell editors need the picker data
  const res = await api.returnsMappings();
  if (!$('mapDialog').open) return;
  if (!res.ok) {
    $('mapList').innerHTML = `<p class="dlg-note test-result is-fail">${esc(res.error || 'Could not load mappings.')}</p>`;
    return;
  }
  mapRows = res.mappings || [];
  renderMapList();
}

function mapCellHtml(row, cond) {
  const c = row.conds[cond];
  if (!c) {
    return `<button class="map-set" data-base="${esc(row.baseSku)}" data-cond="${cond}"
      title="Pick the ${cond} listing for ${esc(row.baseSku)}">set…</button>`;
  }
  return `
    <button class="map-val" data-base="${esc(row.baseSku)}" data-cond="${cond}" title="Click to change">
      <span class="mono">${esc(c.sku)}</span><span class="map-tag is-${c.source}">${c.source}</span>
    </button>
    ${c.source === 'manual' ? `<button class="map-del btn-icon is-danger" data-base="${esc(row.baseSku)}" data-cond="${cond}"
      title="Remove the manual pick (falls back to auto)">✕</button>` : ''}`;
}

function renderMapList() {
  if (!mapRows) return;
  const q = $('mapSearch').value.trim().toLowerCase();
  const rows = mapRows.filter(r => !q
    || r.baseSku.toLowerCase().includes(q)
    || Object.values(r.conds).some(c => c && c.sku.toLowerCase().includes(q)));
  const shown = rows.slice(0, 200);
  $('mapCount').textContent = `${rows.length} SKU${rows.length === 1 ? '' : 's'} mapped${rows.length > shown.length ? ` · showing ${shown.length}` : ''}`;
  $('mapList').innerHTML = rows.length === 0
    ? `<p class="dlg-note">${q ? 'No mapping matches that filter.' : 'No mappings yet. They appear here from the -OPENBOX / -USED / -SCRAP listing names, or the first time a return needs a pick.'}</p>`
    : `<table class="map-table">
        <thead><tr>
          <th class="th-gutter">#</th>
          <th>Sold SKU</th>
          ${MAP_CONDS.map(([, label]) => `<th>${label}</th>`).join('')}
        </tr></thead>
        <tbody>${shown.map((r, idx) => `
          <tr>
            <td class="cell-gutter">${idx + 1}</td>
            <td class="mono map-base" title="${esc(r.baseSku)}">${esc(r.baseSku)}</td>
            ${MAP_CONDS.map(([cond]) => `<td class="map-cell" data-cellbase="${esc(r.baseSku)}" data-cellcond="${cond}">${mapCellHtml(r, cond)}</td>`).join('')}
          </tr>`).join('')}</tbody>
      </table>`;
}

// click a cell -> inline combobox editor; pick persists a manual override.
// Mappings only ever point at EXISTING inventory SKUs.
function beginMapEdit(td, base, cond) {
  td.innerHTML = `
    <div class="combo map-combo">
      <input class="input mono map-edit-input" type="text" placeholder="SKU, title or barcode…"
             autocomplete="off" spellcheck="false" />
      <div class="combo-list map-edit-list" hidden></div>
    </div>`;
  const input = td.querySelector('.map-edit-input');
  const list = td.querySelector('.map-edit-list');
  let done = false;
  const saveMapping = async (targetSku) => {
    const res = await api.returnsMapSet(base, cond, targetSku);
    if (!res.ok) {
      toast(res.error || 'Could not save the mapping.');
      renderMapList();
      return;
    }
    const row = mapRows.find(r => r.baseSku === base) || (mapRows.push({ baseSku: base, conds: {} }), mapRows[mapRows.length - 1]);
    row.conds[cond] = { sku: res.targetSku, source: 'manual' };
    renderMapList();
    toast(`${base} ${cond} → ${res.targetSku}`);
  };
  makeCombo(input, list, (item) => {
    if (done) return;
    done = true;
    saveMapping(item.sku);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { done = true; renderMapList(); }
  });
  input.addEventListener('blur', () => setTimeout(() => { if (!done) { done = true; renderMapList(); } }, 200));
  input.focus();
}

$('mapList').addEventListener('click', async (e) => {
  const del = e.target.closest('.map-del');
  if (del) {
    const res = await api.returnsMapDelete(del.dataset.base, del.dataset.cond);
    if (!res.ok) { toast(res.error || 'Could not remove the mapping.'); return; }
    const row = mapRows.find(r => r.baseSku === del.dataset.base);
    if (row) {
      if (res.fallback) row.conds[del.dataset.cond] = { sku: res.fallback, source: 'auto' };
      else delete row.conds[del.dataset.cond];
      if (!Object.keys(row.conds).length) mapRows = mapRows.filter(r => r !== row);
    }
    renderMapList();
    toast(res.fallback ? `Back to auto: ${res.fallback}` : 'Manual pick removed');
    return;
  }
  const cellBtn = e.target.closest('.map-val, .map-set');
  if (cellBtn) {
    const td = cellBtn.closest('td.map-cell');
    if (td) beginMapEdit(td, cellBtn.dataset.base, cellBtn.dataset.cond);
  }
});

$('mapSearch').addEventListener('input', renderMapList);
$('mapClose').addEventListener('click', () => $('mapDialog').close());
$('mapDialog').addEventListener('close', () => focusScan());
// (the toolbar Mappings button is gone — mapping edits live in the
// condition dropdown, per SKU; openMappings stays for potential reuse)

/* ---------- Returns sheets resize (mirrors the Stock page grips) ---------- */

// whole-page width: ONE handle drives the worksheet AND the past-returns
// sheet (they share #retMain), persisted like the Stock sheet's width
let retSheetDrag = null;

$('retGrip').addEventListener('mousedown', (e) => {
  e.preventDefault();
  retSheetDrag = { startX: e.clientX, startW: $('retMain').offsetWidth, w: 0 };
  $('retGrip').classList.add('is-active');
});

window.addEventListener('mousemove', (e) => {
  if (!retSheetDrag) return;
  // the sheet is centered, so its right edge moves half as fast as its width:
  // double the mouse delta to keep the grip under the cursor
  const w = Math.max(560, retSheetDrag.startW + 2 * (e.clientX - retSheetDrag.startX));
  retSheetDrag.w = w;
  $('retMain').style.width = `${w}px`;
});

window.addEventListener('mouseup', () => {
  if (!retSheetDrag) return;
  if (retSheetDrag.w) saveSheetFrac($('retMain'), 'retSheetWidth', retSheetDrag.w);
  retSheetDrag = null;
  $('retGrip').classList.remove('is-active');
});

$('retGrip').addEventListener('dblclick', () => {
  localStorage.removeItem('retSheetWidth');
  $('retMain').style.width = '';
});

// per-column grips, shared by BOTH returns sheets: one stored width per
// column key keeps the worksheet and the past sheet pixel-identical
let retColWidths = {};
try { retColWidths = JSON.parse(localStorage.getItem('retColWidths') || '{}'); } catch { /* fresh start */ }

const RET_COL_KEYS = { 1: 'po', 2: 'cust', 3: 'trk', 4: 'date', 5: 'rsku', 6: 'cond', 7: 'units', 8: 'price', 9: 'by', 10: 'note' };

function applyRetCols(table) {
  if (!table) return;
  const ths = [...table.querySelectorAll('thead th')];
  const put = () => ths.forEach((th, i) => {
    const key = RET_COL_KEYS[i];
    if (!key) return;
    if (!th.querySelector('.col-grip')) {
      th.insertAdjacentHTML('beforeend', `<span class="col-grip" data-grip="${key}"></span>`);
      th.title = 'Drag the edge to resize · double-click the edge to reset';
    }
    const w = retColWidths[key];
    th.style.width = w ? `${w}px` : '';
    th.style.minWidth = w ? `${w}px` : '';
    th.style.maxWidth = w ? `${w}px` : '';
  });
  put();
  // the Notes column keeps its room (owner 2026-10-15: "why don't I see it"):
  // the other columns, dragged wide and remembered, had squeezed it to
  // nothing. Give the widest remembered columns back until Notes has 140px;
  // if that is still not enough, forget the remembered widths altogether.
  const noteTh = ths[10];
  if (noteTh && noteTh.offsetWidth < 140 && Object.keys(retColWidths).length) {
    let left = 140 - noteTh.offsetWidth;
    const keys = Object.keys(retColWidths).filter((k) => k !== 'note' && retColWidths[k] > 110).sort((a, b) => retColWidths[b] - retColWidths[a]);
    for (const k of keys) { if (left <= 0) break; const give = Math.min(left, retColWidths[k] - 110); retColWidths[k] -= give; left -= give; }
    if (left > 0) retColWidths = {};
    localStorage.setItem('retColWidths', JSON.stringify(retColWidths));
    put();
  }
}

function applyRetColsAll() {
  // one sheet left (the log) — widths land on it after every render
  applyRetCols($('retPastBox').querySelector('table.ret-log-table'));
}

$('returnsPage').addEventListener('mousedown', (e) => {
  const grip = e.target.closest('.col-grip');
  if (!grip) return;
  e.preventDefault();
  const th = grip.closest('th');
  gripDrag = { key: grip.dataset.grip, startX: e.clientX, startW: th.offsetWidth, th, w: 0, storeName: 'ret' };
});

$('returnsPage').addEventListener('dblclick', (e) => {
  const grip = e.target.closest('.col-grip');
  if (!grip) return;
  delete retColWidths[grip.dataset.grip];
  localStorage.setItem('retColWidths', JSON.stringify(retColWidths));
  applyRetColsAll();
});

/* ---------- 30-day sales per stock item (Stock page chart dialog) ---------- */

// fixed channel order, entity-locked colors (validated for CVD safety);
// unknown sources fold into Other, never a new hue
const SALES_CHANNELS = [
  { key: 'walmart', label: 'Walmart', color: '#4A90D9' },
  { key: 'ebay', label: 'eBay', color: '#059669' },
  { key: 'temu', label: 'Temu', color: '#D97706' },
  { key: 'other', label: 'Other', color: '#8A8782' },
];

const SALES_RANGES = [7, 14, 30, 60, 90];

/* ---------- stock history (owner 2026-09-23) ----------
   every level change the app made, per SKU: the tray clock opens the log,
   today's summary feeds the dot on the clock and the count's tooltip. The
   same one-line row (action pill · what · when · who) draws the per-SKU
   dialog and the History dialog's Stock tab; sales come from Linnworks'
   processed orders and join the list as SOLD rows. */

let stockHistToday = null; // { SKU: { count, lastAt, lastDelta, lastReason, lastComputer, lastBy } } | null
let stockHistTodayBusy = false;

const ICON_CART = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M230.14,58.87A8,8,0,0,0,224,56H62.68L56.6,22.57A8,8,0,0,0,48.73,16H24a8,8,0,0,0,0,16h18L67.56,172.29a24,24,0,0,0,5.33,11.27,28,28,0,1,0,44.4,8.44h45.42A27.75,27.75,0,0,0,160,204a28,28,0,1,0,28-28H91.17a8,8,0,0,1-7.87-6.57L80.13,152h116a24,24,0,0,0,23.61-19.71l12.16-66.86A8,8,0,0,0,230.14,58.87ZM104,204a12,12,0,1,1-12-12A12,12,0,0,1,104,204Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,200,204Zm4.07-74.57A8,8,0,0,1,196.2,136H77.22L65.59,72H214.41Z"/></svg>';

// what happened, as one word: the pill's text and color
const SH_ACT = {
  sold: { word: 'SOLD', cls: 'act-sold' },
  returned: { word: 'RETURNED', cls: 'act-returned' },
  added: { word: 'ADDED', cls: 'act-added' },
  removed: { word: 'REMOVED', cls: 'act-removed' },
  shipped: { word: 'SHIPPED', cls: 'act-shipped' },
  wholesale: { word: 'WHOLESALE', cls: 'act-wholesale' },
  cost: { word: 'COST', cls: 'act-cost' },
  set: { word: 'SET', cls: 'act-set' },
  edited: { word: 'EDITED', cls: 'act-edited' },
  deleted: { word: 'DELETED', cls: 'act-deleted' },
  mapped: { word: 'MAPPED', cls: 'act-mapped' },
  unmapped: { word: 'UNMAPPED', cls: 'act-unmapped' },
};
const SH_ACT_ORDER = ['sold', 'returned', 'added', 'removed', 'shipped', 'wholesale', 'cost', 'set', 'edited', 'deleted', 'mapped', 'unmapped'];
function shActionOf(e) {
  switch (e.reason) {
    case 'sale': return 'sold';
    case 'return': return 'returned';
    case 'return-edit': case 'return-delete': case 'correction': case 'edit-qty': case 'edit-sku': return 'edited';
    case 'deleted': return 'deleted';
    case 'set': case 'bulk-set': return 'set';
    // a dropship pad move is the app holding the DropShip level at the pad,
    // not stock leaving (owner 2026-09-24: pad 10 -> 0 read "SHIPPED 10 x")
    case 'dropship': return 'set';
    case 'wfs': case 'substitution': return 'shipped';
    case 'wholesale': case 'wholesale-void': return 'wholesale';
    case 'cost': return 'cost';
    case 'mapped': return 'mapped';
    case 'unmapped': return 'unmapped';
    default: return (e.delta === null || e.delta === undefined || e.delta >= 0) ? 'added' : 'removed';
  }
}
const SH_MARKET = { walmart: 'WALMART', ebay: 'EBAY', temu: 'TEMU', amazon: 'AMAZON' };
function shWordCase(k) { return SH_ACT[k].word[0] + SH_ACT[k].word.slice(1).toLowerCase(); }

// a Linnworks processed line as a stock-history event (SOLD)
function shSaleEvent(l) {
  const src = String(l.source || '').trim();
  const day = salesDayKey(l.processedOn);
  // a Walmart order the app added because Linnworks never imported it is
  // dated the moment it was added, which can be weeks after the sale: the
  // line also carries when the customer ordered (Linnworks' received date,
  // which the app sets to Walmart's order date)
  const orderedAt = /^walmart[ -]missed$/i.test(src) && !Number.isNaN(Date.parse(l.receivedOn)) ? l.receivedOn : '';
  return {
    id: `sale:${l.orderId}:${l.sku}`, created_at: l.processedOn, day, sku: String(l.sku || '').toUpperCase(),
    delta: -(Number(l.qty) || 1), level_after: null, reason: 'sale', ref: l.reference || '', note: '',
    computer: src, by: '', market: SH_MARKET[src.toLowerCase()] || src.toUpperCase(), orderedAt,
  };
}

// "ordered Nov 10" on a WALMART-MISSED line (owner 2026-12-07: "show the
// original order date"). The date column stays the moment the stock came
// off, so the list still runs in order; hovering the tag gives both times.
function shOrderedTag(e) {
  const d = new Date(e.orderedAt || NaN);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear() === new Date(e.created_at).getFullYear() ? '' : `, ${d.getFullYear()}`;
  const tip = `Ordered on Walmart ${retDateUS(salesDayKey(e.orderedAt))} ${fmtTime(e.orderedAt)}. Linnworks never imported it, so DWS Stock added it on ${retDateUS(e.day)} ${fmtTime(e.created_at)}.`;
  return ` <span class="sh-mark is-ord" title="${esc(tip)}">ordered ${SH_MONTHS[d.getMonth()]} ${d.getDate()}${year}</span>`;
}

// the "what" of a row: count × SKU, the arrow when a return landed on a
// graded listing, the PO / order in grey
const SH_LINK_REASONS = new Set(['edit-qty', 'edit-sku', 'deleted']);
const SH_EDITABLE = new Set(['bulk-add', 'bulk-set', 'set', 'new-sku', 'revert', 'correction', 'other', 'dropship', 'substitution']);
function shDayShort(d) { return d ? `${+String(d).slice(5, 7)}/${+String(d).slice(8, 10)}` : ''; }


// one name per computer: the stock history holds the same machine as typed
// ("Imran MacBook Pro") and as its shared-folder station ("IMRAN-MACBOOK-PRO");
// both fold to the station form so the Everyone filter lists it once
// (owner 2026-09-24: "why is there 2 imran macbook pro")
function shPcKey(name) {
  return String(name || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
}
// sales fold too, so a Linnworks source spelled like a station ("Stock Room")
// can't sit next to it as a second entry
const shPcOf = (e) => shPcKey(e.reason === 'sale' ? e.market : e.computer);

function shWhat(e, withSku) {
  const n = Math.abs(Number(e.delta) || 0);
  const skuEl0 = (v) => withSku
    ? `<span class="mono sh-sku" data-sku="${esc(v)}" title="Click to see only ${esc(v)}">${esc(v)}</span>`
    : `<span class="mono">${esc(v)}</span>`;
  if (SH_LINK_REASONS.has(e.reason) || e.link_gid) {
    // a correction: what it changed, then the pointer back to the line it corrects
    const d = e.dataObj || {};
    const back = e.target
      ? `<button type="button" class="sh-goto" data-goto="${esc(e.target.gid)}" title="Jump to that line">↳ ${e.reason === 'deleted' ? 'deleted' : 'corrects'} the entry from ${shDayShort(e.target.day)}${e.target.computer ? ` by ${esc(shPcKey(e.target.computer))}` : ''}</button>`
      : '';
    const extra = /·\s*(.+?: (?:removed|count was).*)$/.exec(e.note || '');
    const tail = extra ? ` <span class="sh-dim">(${esc(extra[1])})</span>` : '';
    if (e.reason === 'deleted') return `${d.fromQty ?? n} × ${skuEl0(d.fromSku || e.sku)}${tail} ${back}`;
    if (d.toSku && d.fromSku && d.toSku !== d.fromSku) return `${d.toQty ?? n} × ${skuEl0(d.fromSku)} <span class="sh-arrow">→</span> ${skuEl0(d.toSku)}${tail} ${back}`;
    return `${skuEl0(d.toSku || e.sku)} <span class="sh-dim">${d.fromQty} → ${d.toQty} units</span>${tail} ${back}`;
  }
  const skuEl = (v) => withSku
    ? `<span class="mono sh-sku" data-sku="${esc(v)}" title="Click to see only ${esc(v)}">${esc(v)}</span>`
    : `<span class="mono">${esc(v)}</span>`;
  const isSale = e.reason === 'sale';
  const refLabel = isSale ? 'Order#' : (e.reason === 'wfs' || e.reason === 'dropship') ? 'Ref' : 'PO#';
  const ref = e.ref ? ` <span class="sh-dim">(${refLabel}: ${esc(e.ref)})</span>` : '';
  const ordered = /ordered (\S+)/.exec(e.note || '');
  const units = withSku ? `${n} × ` : `${n} unit${n === 1 ? '' : 's'} `;
  if (e.delta === null || e.delta === undefined) {
    const setTo = /set to (\d+)/.exec(e.note || '');
    return `${withSku ? `${skuEl(e.sku)} ` : ''}to <b>${e.level_after ?? (setTo ? setTo[1] : '?')}</b>${e.note && !setTo ? ` <span class="sh-dim">· ${esc(e.note)}</span>` : ''}`;
  }
  if (e.reason === 'cost') {
    // a cost change: from → to, the unit cost in dollars
    const d = e.dataObj || {};
    return `${withSku ? `${skuEl(e.sku)} ` : ''}<span class="sh-dim">${Number(d.from) > 0 ? fmtCost(d.from) : 'no cost'}</span> <span class="sh-arrow">→</span> <b>${fmtCost(d.to)}</b>${e.note ? ` <span class="sh-dim">· ${esc(e.note)}</span>` : ''}`;
  }
  if (e.reason === 'mapped' || e.reason === 'unmapped') {
    // a channel link made / removed: which listing, on which channel
    const d = e.dataObj || {};
    const chan = /walmart/i.test(d.source) ? 'Walmart' : /ebay/i.test(d.source) ? 'eBay' : /temu/i.test(d.source) ? 'Temu' : (d.source || 'a channel');
    return `${withSku ? `${skuEl(e.sku)} ` : ''}<span class="sh-dim">${e.reason === 'mapped' ? 'linked to' : 'no longer linked to'}</span> <span class="mono">${esc(d.channelSku || '?')}</span> <span class="sh-dim">on ${esc(chan)}${d.subSource && d.subSource !== d.source ? ` (${esc(d.subSource)})` : ''}</span>`;
  }
  if (e.reason === 'wholesale' || e.reason === 'wholesale-void') {
    // an invoice line: "10 units (Bright Tech · #2041)", a void reads +N
    const who = [e.note, e.ref ? `#${e.ref}` : ''].filter(Boolean).join(' · ');
    return `${e.delta > 0 ? '+' : ''}${withSku ? `${e.delta > 0 ? n : n} × ${skuEl(e.sku)}` : `${n} unit${n === 1 ? '' : 's'}`}${who ? ` <span class="sh-dim">(${esc(who)})</span>` : ''}`;
  }
  if (e.reason === 'dropship') {
    // the pad engine's level move at the DropShip location: from → to
    const d = Number(e.delta) || 0;
    const to = e.level_after;
    const move = to === null || to === undefined
      ? `<b>${d > 0 ? '+' : '−'}${Math.abs(d)}</b>`
      : `${to - d} → <b>${to}</b>`;
    return `${withSku ? `${skuEl(e.sku)} ` : ''}<span class="sh-dim">dropship pad</span> ${move}${ref}${shMarks(e)}`;
  }
  if (e.reason === 'return' && ordered && ordered[1].toUpperCase() !== e.sku) {
    return withSku
      ? `${units}${skuEl(ordered[1])} <span class="sh-arrow">→</span> ${skuEl(e.sku)}${ref}`
      : `${units}<span class="sh-arrow">→</span> ${skuEl(e.sku)}${ref}`;
  }
  const tail = e.reason === 'wfs' ? ' <span class="sh-dim">to WFS</span>'
    : e.reason === 'dropship' ? ' <span class="sh-dim">dropship pad</span>'
    : e.reason === 'substitution' ? ' <span class="sh-dim">substitution</span>'
    : (e.reason === 'return-edit' || e.reason === 'return-delete') ? ` <span class="sh-dim">${e.delta > 0 ? 'restocked' : 'taken back'}</span>`
    : e.reason === 'revert' ? ' <span class="sh-dim">reverted</span>'
    : e.reason === 'correction' ? ' <span class="sh-dim">corrected</span>'
    : e.reason === 'bulk-add' ? ' <span class="sh-dim">received</span>'
    : e.reason === 'new-sku' ? ' <span class="sh-dim">new listing</span>'
    : '';
  return `${units}${withSku ? skuEl(e.sku) : ''}${tail}${ref}${shOrderedTag(e)}${shMarks(e)}`;
}

// "corrected → 15 ×" / "deleted" on a line that has corrections; each mark
// jumps to the correction line
function shMarks(e) {
  if (!e.marks || !e.marks.length) return '';
  return e.marks.map(m => m.kind === 'delete'
    ? ` <button type="button" class="sh-mark is-rev sh-goto" data-goto="${esc(m.gid)}" title="Deleted on ${shDayShort(m.day)} by ${esc(String(m.computer || '').toUpperCase())} — click to see">deleted</button>`
    : ` <button type="button" class="sh-mark is-fix sh-goto" data-goto="${esc(m.gid)}" title="Corrected on ${shDayShort(m.day)} by ${esc(String(m.computer || '').toUpperCase())} — click to see">corrected → ${e.eff ? `${e.eff.qty} ×${e.eff.sku !== e.sku ? ` ${esc(e.eff.sku)}` : ''}` : ''}</button>`).join('');
}

function shRowHtml(e, withSku, clickable) {
  const act = shActionOf(e), A = SH_ACT[act];
  const isSale = e.reason === 'sale';
  const who = isSale ? (shPcKey(e.market) || 'SALE') : (shPcKey(e.computer) || '—');
  const title = [e.note && !/ordered /.test(e.note) ? e.note : '', e.change_source || ''].filter(Boolean).join(' · ');
  const isLink = SH_LINK_REASONS.has(e.reason) || !!e.link_gid;
  const deleted = e.eff && e.eff.deleted;
  const canFix = !isSale && !deleted && (SH_EDITABLE.has(e.reason) || isLink);
  const where = e.reason === 'return' || e.reason === 'return-edit' || e.reason === 'return-delete' ? 'Returns' : e.reason === 'wfs' ? 'WFS Shipments' : e.reason === 'wholesale' || e.reason === 'wholesale-void' ? 'Wholesale' : e.reason === 'cost' ? 'the Cost column' : '';
  const tools = canFix
    ? `<span class="sh-tools">${isLink ? '' : `<button type="button" class="btn-icon sh-edit-btn" title="Edit this line — change the quantity or the SKU">${ICONS.pencil}</button>`}<button type="button" class="btn-icon is-danger sh-del-btn" title="${isLink ? 'Delete this correction — undoes it' : 'Delete this line — takes its stock back out'}">${ICONS.trash}</button></span>`
    : where ? `<span class="sh-tools is-link" title="This line is corrected in ${where}">edit in ${where}</span>` : '';
  return `<div class="history-item sh-line ${isLink ? 'is-linked' : ''} ${deleted ? 'is-deleted' : ''}" data-gid="${esc(e.gid || '')}" title="${esc(title)}">
    <button type="button" class="sh-act ${A.cls} ${clickable ? '' : 'is-static'}" data-act="${act}" title="${clickable ? `Show only ${A.word.toLowerCase()}` : A.word}">${A.word}</button>
    <span class="sh-text">${shWhat(e, withSku)}</span>${tools}
    <span class="sh-when mono">${retDateUS(e.day)} <span class="sh-dim">${fmtTime(e.created_at)}</span></span>
    <span class="sh-pc ${isSale ? 'is-ext' : ''}" title="${esc(isSale ? `Sold on ${who}` : `Computer: ${e.computer || 'unknown'}${e.by ? ` · by ${e.by}` : ''}`)}">${isSale ? ICON_CART : ICONS.monitor}${esc(who)}${e.by ? ` <span class="sh-ini">${esc(e.by)}</span>` : ''}</span>
  </div>`;
}

/* --- correcting a line in place (owner 2026-09-23) --- */

let shEditSeq = 0;
function shSkuDatalist() {
  const dl = $('shSkuList');
  if (!dl || dl.childElementCount || !stockCache) return;
  dl.innerHTML = (stockCache.items || []).slice(0, 4000).map(i => `<option value="${esc(i.sku)}"></option>`).join('');
}

// turns a row into the editor (del = the delete confirm); `reload` redraws
// the list once a correction landed
function shOpenEditor(line, e, del, reload) {
  const seq = ++shEditSeq;
  shSkuDatalist();
  const eff = e.eff || { sku: e.sku, qty: Math.abs(Number(e.delta) || 0), isSet: e.delta === null };
  const isLink = SH_LINK_REASONS.has(e.reason) || !!e.link_gid;
  line.classList.add('sh-editing');
  line.innerHTML = `
    <span class="sh-act ${SH_ACT[shActionOf(e)].cls} is-static">${SH_ACT[shActionOf(e)].word}</span>
    <span class="sh-text sh-edit-form">
      ${del
        ? `<span class="sh-edit-q">${isLink ? 'Delete this correction and undo it?' : `Delete ${eff.isSet ? 'this count' : `${eff.qty} × ${esc(eff.sku)}`}?`}</span>`
        : `<label>Qty <input class="input mono sh-edit-qty" type="number" min="0" step="1" value="${eff.qty}"></label>
           ${eff.isSet ? `<span class="mono">${esc(eff.sku)}</span>` : `<label>× SKU <input class="input mono sh-edit-sku" type="text" value="${esc(eff.sku)}" list="shSkuList" autocomplete="off" spellcheck="false"></label>`}`}
      <span class="sh-edit-preview">Checking…</span>
      <button type="button" class="btn ${del ? 'btn-danger' : 'btn-primary'} sh-edit-save" disabled>${del ? 'Delete' : 'Save correction'}</button>
      <button type="button" class="btn btn-ghost sh-edit-cancel">Cancel</button>
    </span>`;
  const qty = line.querySelector('.sh-edit-qty'), skuIn = line.querySelector('.sh-edit-sku');
  const prev = line.querySelector('.sh-edit-preview'), save = line.querySelector('.sh-edit-save');
  const args = () => ({ gid: e.gid, del, qty: qty ? Number(qty.value) : undefined, sku: skuIn ? skuIn.value.trim().toUpperCase() : undefined });
  let timer = null;
  const plan = async () => {
    save.disabled = true;
    prev.textContent = 'Checking…';
    const res = await api.stockHistoryPlan(args()).catch(err => ({ ok: false, error: err.message }));
    if (seq !== shEditSeq) return;
    if (!res.ok) { prev.textContent = res.error || 'Cannot do that.'; prev.classList.add('is-err'); return; }
    prev.classList.remove('is-err');
    prev.innerHTML = `Linnworks will get <b>${esc(res.text)}</b>${res.notes && res.notes.length ? ` <span class="sh-dim">· ${esc(res.notes.join(' · '))}</span>` : ''}`;
    save.disabled = false;
  };
  const replan = () => { clearTimeout(timer); timer = setTimeout(plan, 350); };
  if (qty) qty.addEventListener('input', replan);
  if (skuIn) skuIn.addEventListener('input', replan);
  line.querySelector('.sh-edit-cancel').addEventListener('click', () => { shEditSeq++; reload(); });
  save.addEventListener('click', async () => {
    save.disabled = true;
    const res = await api.stockHistoryApply(args()).catch(err => ({ ok: false, error: err.message }));
    if (!res.ok) { prev.textContent = res.error || 'Could not save.'; prev.classList.add('is-err'); save.disabled = false; return; }
    toast(del ? `Deleted — ${res.text}` : `Corrected — ${res.text}`);
    stockHistToday = null;
    loadStockHistToday();
    if (activePage === 'stock') loadStock();
    reload();
  });
  const first = qty || save;
  if (first) first.focus();
  plan();
}

// clicks shared by the per-SKU dialog and the History dialog's Stock tab:
// pills filter, marks and pointers jump, the tools open the editor
function shBindTools(box, rowsOf, reload, onAct, onSku) {
  box.addEventListener('click', (ev) => {
    const goto = ev.target.closest('.sh-goto');
    if (goto) {
      const t = box.querySelector(`.sh-line[data-gid="${CSS.escape(goto.dataset.goto)}"]`);
      if (t) { t.scrollIntoView({ block: 'center' }); t.classList.remove('is-flash'); void t.offsetWidth; t.classList.add('is-flash'); }
      else toast('That line is outside the current filters or date range.');
      return;
    }
    const tool = ev.target.closest('.sh-edit-btn, .sh-del-btn');
    if (tool) {
      const line = tool.closest('.sh-line');
      const e = rowsOf().find(r => r.gid === line.dataset.gid);
      if (e) shOpenEditor(line, e, tool.classList.contains('sh-del-btn'), reload);
      return;
    }
    if (ev.target.closest('.sh-editing')) return; // the editor's own controls
    const act = ev.target.closest('.sh-act');
    if (act && !act.classList.contains('is-static')) { onAct(act.dataset.act); return; }
    const sku = ev.target.closest('.sh-sku');
    if (sku && onSku) onSku(sku.dataset.sku);
  });
}

// the tray clock's / count's title: last change today, or a plain label
function stockHistTip(today, forCount) {
  const base = forCount ? 'Click to correct the count' : 'Stock history';
  if (!today) return forCount ? base : `${base} — nothing moved today`;
  const d = today.lastDelta === null || today.lastDelta === undefined ? `= ${today.lastAfter}` : `${today.lastDelta > 0 ? '+' : ''}${today.lastDelta}`;
  const who = `${today.lastComputer || '?'}${today.lastBy ? ` (${today.lastBy})` : ''}`;
  const line = `${today.count} change${today.count === 1 ? '' : 's'} today · last ${d} at ${fmtTime(today.lastAt)} · ${SH_ACT[shActionOf({ reason: today.lastReason, delta: today.lastDelta })].word.toLowerCase()} · ${who}`;
  return forCount ? `${line}\n${base}` : `${base} · ${line}`;
}

async function loadStockHistToday() {
  if (stockHistTodayBusy) return;
  stockHistTodayBusy = true;
  try {
    const res = await api.stockHistoryToday();
    if (!res || !res.ok) return;
    stockHistToday = res.bySku || {};
    if (activePage === 'stock' && stockCache && !stockLoading) renderStock();
  } finally {
    stockHistTodayBusy = false;
  }
}

/* --- multi-select dropdowns (computers, actions) and the date range --- */

function shDdSync(boxId, set, empty, label) {
  const box = $(boxId);
  const btn = box.querySelector('.sh-dd-btn');
  const lab = btn.querySelector('.sh-dd-label');
  box.querySelectorAll('input[type=checkbox]').forEach(i => { i.checked = set.has(i.value); });
  const names = [...set].map(label);
  lab.textContent = !set.size ? empty : set.size <= 2 ? names.join(', ') : `${set.size} picked`;
  btn.classList.toggle('has-sel', set.size > 0);
}

function shDdCloseAll() {
  document.querySelectorAll('.sh-dd-menu').forEach(m => { m.hidden = true; });
  document.querySelectorAll('.sh-dd-btn').forEach(b => b.setAttribute('aria-expanded', 'false'));
}

// wire one dropdown: the button toggles, ticks land in `set`, then onChange
function shDdWire(boxId, set, onChange) {
  const box = $(boxId);
  const btn = box.querySelector('.sh-dd-btn');
  const menu = box.querySelector('.sh-dd-menu');
  btn.addEventListener('click', () => {
    const open = menu.hidden;
    shDdCloseAll();
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      // fixed-position: sit under the button, clamped inside the window
      const r = btn.getBoundingClientRect();
      menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)))}px`;
      menu.style.top = `${Math.round(r.bottom + 6)}px`;
      const over = r.bottom + 6 + menu.offsetHeight - window.innerHeight + 8;
      if (over > 0) menu.style.maxHeight = `${menu.offsetHeight - over}px`; else menu.style.maxHeight = '';
      menu.style.overflowY = over > 0 ? 'auto' : '';
    }
  });
  menu.addEventListener('change', (ev) => {
    const i = ev.target;
    if (i.type !== 'checkbox') return;
    if (i.checked) set.add(i.value); else set.delete(i.value);
    onChange();
  });
}
document.addEventListener('mousedown', (ev) => { if (!ev.target.closest('.sh-dd')) shDdCloseAll(); }, true);

function shMenuFill(menuId, values, opts = {}) {
  $(menuId).innerHTML = values.map(v => {
    const label = opts.label ? opts.label(v) : v;
    const dot = opts.dot ? `<span class="sh-act-dot ${opts.dot(v)}"></span>` : '';
    return `<label class="ret-dd-mi"><input type="checkbox" value="${esc(v)}"> ${dot}${esc(label)}${opts.count ? `<span class="ret-dd-tgt">${opts.count(v)}</span>` : ''}</label>`;
  }).join('');
}

// date range dropdown: presets + a custom from/to. state = { kind, from, to }
function shRangeDays(range) {
  const day = (d) => salesDayKey(d.toISOString());
  const today = new Date();
  if (range.kind === 'custom' && range.from && range.to) return { from: range.from, to: range.to };
  if (range.kind === 'all') return { from: '2000-01-01', to: day(today) };
  if (range.kind === 'month') return { from: `${day(today).slice(0, 7)}-01`, to: day(today) };
  const n = Number(range.kind) || 7;
  return { from: day(new Date(Date.now() - (n - 1) * 86400000)), to: day(today) };
}
function shRangeLabel(range) {
  const us = (d) => { const p = String(d).split('-'); return `${+p[1]}/${+p[2]}`; };
  if (range.kind === 'custom' && range.from && range.to) return `${us(range.from)} – ${us(range.to)}/${range.to.slice(0, 4)}`;
  return { 7: 'Last 7 days', 30: 'Last 30 days', month: 'This month', all: 'All time' }[range.kind] || 'Last 7 days';
}
function shRangeWire(boxId, range, onChange) {
  const box = $(boxId);
  const btn = box.querySelector('.sh-dd-btn');
  const menu = box.querySelector('.sh-dd-menu');
  const custom = menu.querySelector('.sh-custom');
  const lab = btn.querySelector('.sh-dd-label');
  const sync = () => {
    lab.textContent = shRangeLabel(range);
    menu.querySelectorAll('[data-range]').forEach(x => x.classList.toggle('sel', x.dataset.range === range.kind));
    custom.hidden = range.kind !== 'custom';
  };
  btn.addEventListener('click', () => {
    const open = menu.hidden;
    shDdCloseAll();
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      const d = shRangeDays(range);
      menu.querySelector('.sh-from').value = range.from || d.from;
      menu.querySelector('.sh-to').value = range.to || d.to;
    }
  });
  menu.addEventListener('click', (ev) => {
    const mi = ev.target.closest('[data-range]');
    if (mi) {
      range.kind = mi.dataset.range;
      if (range.kind !== 'custom') { sync(); menu.hidden = true; onChange(); return; }
      sync();
      return;
    }
    if (ev.target.closest('.sh-custom-show')) {
      const f = menu.querySelector('.sh-from').value, t = menu.querySelector('.sh-to').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !/^\d{4}-\d{2}-\d{2}$/.test(t) || f > t) { toast('Pick a from date on or before the to date.'); return; }
      range.from = f; range.to = t; range.kind = 'custom';
      sync(); menu.hidden = true; onChange();
    }
  });
  sync();
}

// SOLD rows: Linnworks processed lines for a day range (served from the
// sales cache when it can be). A failed read comes back as an error with no
// rows, so the dialog can say so instead of showing a SKU that never sold
// (owner 2026-12-08: "Why don't I see sales?")
async function shSalesEvents(from, to, sku) {
  const res = await api.salesQuery(from, to).catch(err => ({ ok: false, error: err && err.message }));
  if (!res || !res.ok) return { events: [], error: (res && res.error) || 'Linnworks did not answer' };
  const want = sku ? String(sku).toUpperCase() : null;
  try {
    return {
      events: (res.lines || [])
        .filter(l => l.sku && (!want || String(l.sku).toUpperCase() === want))
        .map(shSaleEvent).filter(e => e.day >= from && e.day <= to),
      error: '',
    };
  } catch (err) {
    return { events: [], error: err.message };
  }
}

// the sales to show before the full read lands: the cache's copy of the
// window when it holds it (with marketplace and PO), else the SKU's order
// lines from its Linnworks stock history (order number only). null = none.
async function shQuickSales(from, to, sku) {
  const want = String(sku).toUpperCase();
  const cached = await api.salesCached(from, to).catch(() => null);
  if (cached && cached.ok) {
    try {
      return (cached.lines || []).filter(l => l.sku && String(l.sku).toUpperCase() === want)
        .map(shSaleEvent).filter(e => e.day >= from && e.day <= to);
    } catch { /* fall through to the item's own history */ }
  }
  const item = stockCache && (stockCache.items || []).find(i => String(i.sku).toUpperCase() === want);
  const locationIds = item ? (item.levels || []).map(l => l.locationId).filter(Boolean) : [];
  const res = await api.salesForItem({ sku: want, stockItemId: item ? item.stockItemId : '', locationIds, from }).catch(() => null);
  if (!res || !res.ok) return null;
  return (res.lines || []).map(l => ({
    id: `sale:#${l.orderNum}:${l.locationId}`, created_at: l.processedOn, day: salesDayKey(l.processedOn), sku: want,
    delta: -l.qty, level_after: null, reason: 'sale', ref: `Linnworks ${l.orderNum}`, note: '', computer: '', by: '', market: '', orderedAt: '',
  })).filter(e => e.day >= from && e.day <= to);
}

// how far the 30-day walk has got: "order 1,200 of 6,000", "page 3 of 12"
function shSalesProgressText(p) {
  if (!p) return '';
  if (p.stage === 'orders' && p.orders) return `order ${Math.min(p.orders, p.done + 1).toLocaleString()} of ${p.orders.toLocaleString()}`;
  if (p.stage === 'pages') return p.pages ? `page ${p.page} of ${p.pages}` : `page ${p.page}`;
  return '';
}
api.on('sales:progress', (p) => {
  if (!shDlg.salesPending) return;
  shDlg.salesProgress = shSalesProgressText(p);
  const el = $('stockHistSub');
  if (el && $('stockHistDialog').open) el.textContent = shSubText();
});
const shNewestFirst = (a, b) => String(b.created_at).localeCompare(String(a.created_at));

/* --- one SKU: the tray clock's dialog --- */

const shDlg = { sku: '', seq: 0, rows: [], pcs: new Set(), acts: new Set() };

async function openStockHistory(sku) {
  const seq = ++shDlg.seq;
  // clear the filter sets IN PLACE: shDdWire bound the dropdowns to these
  // exact Set objects at load, so replacing them left every tick landing in
  // a Set nobody read and the re-render unchecked it at once (owner 2026-09-30)
  shDlg.sku = sku; shDlg.rows = []; shDlg.pcs.clear(); shDlg.acts.clear();
  $('stockHistSku').textContent = sku;
  $('stockHistSub').textContent = '';
  $('stockHistBody').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
  shMenuFill('shPcMenu', []);
  shMenuFill('shActMenu', SH_ACT_ORDER, { label: shWordCase, dot: k => SH_ACT[k].cls });
  shDdSync('shPcDd', shDlg.pcs, 'Everyone', v => v);
  shDdSync('shActDd', shDlg.acts, 'All actions', shWordCase);
  $('stockHistDialog').showModal();
  const from = salesDayKey(new Date(Date.now() - 29 * 86400000).toISOString());
  const to = salesDayKey(new Date().toISOString());
  // the logged changes come from SQLite in a blink; the SOLD lines need 30
  // days of processed orders from Linnworks, which can take a while on a
  // cold cache — so the dialog shows the log at once and the sales join
  // when they arrive (owner 2026-10-08: "why does it take so long")
  const salesP = shSalesEvents(from, to, sku);
  // two quick sources show sales while that read runs (owner 2026-12-08:
  // "it works now but it takes time to load"): what the sales cache already
  // holds, kept between starts, and else this one SKU's own stock history
  // in Linnworks, a page or two instead of every order of the month
  const quickP = shQuickSales(from, to, sku);
  const res = await api.stockHistory(sku);
  if (shDlg.seq !== seq || !$('stockHistDialog').open) return;
  if (!res.ok) {
    $('stockHistBody').innerHTML = `<p class="dlg-note">${esc(res.error || 'Could not load the history.')}</p>`;
    return;
  }
  const logged = (res.rows || []).filter(r => costOn() || r.reason !== 'cost');
  const show = (sales) => {
    shDlg.rows = [...logged, ...sales].sort(shNewestFirst);
    shMenuFill('shPcMenu', [...new Set(shDlg.rows.map(e => shPcOf(e)).filter(Boolean))]);
    renderStockHistory();
  };
  shDlg.salesPending = true;
  shDlg.salesProgress = '';
  shDlg.salesError = '';
  show([]);
  let full = false;
  quickP.then((quick) => {
    if (full || !quick || shDlg.seq !== seq || !$('stockHistDialog').open) return;
    show(quick);
  });
  const sales = await salesP;
  full = true;
  if (shDlg.seq !== seq || !$('stockHistDialog').open) return;
  shDlg.salesPending = false;
  shDlg.salesError = sales.error;
  show(sales.events);
}

// the dialog's grey line: what DWS Stock logged, what sold, and where the
// sales read is (reading with its progress, or why it failed)
function shSubText() {
  const rows = shDlg.rows;
  const logged = rows.filter(r => r.reason !== 'sale');
  const sold = rows.length - logged.length;
  return (logged.length
    ? `${logged.length} change${logged.length === 1 ? '' : 's'} logged by DWS Stock${sold ? ` · ${sold} sold in the last 30 days` : ''}`
    : `Nothing logged yet — history starts with the first change made through DWS Stock.${sold ? ` ${sold} sold in the last 30 days.` : ''}`)
    + (shDlg.salesPending ? ` · reading 30 days of sales${shDlg.salesProgress ? ` (${shDlg.salesProgress})` : ''}…` : '')
    + (!shDlg.salesPending && shDlg.salesError ? ` · couldn't read sales from Linnworks: ${shDlg.salesError}` : '')
    + (!shDlg.salesPending && !shDlg.salesError && !sold ? ' · no sales in the last 30 days' : '');
}

function renderStockHistory() {
  const { sku, rows } = shDlg;
  const item = stockCache && (stockCache.items || []).find(i => String(i.sku).toUpperCase() === String(sku).toUpperCase());
  const lvl = item && (item.levels || []).find(l => l.locationId === stockCache.locationId);
  const weekAgo = Date.now() - 7 * 86400000;
  let inWeek = 0, outWeek = 0;
  for (const r of rows) {
    if (new Date(r.created_at).getTime() < weekAgo || r.delta === null || r.delta === undefined) continue;
    if (r.delta > 0) inWeek += r.delta; else outWeek += -r.delta;
  }
  const last = rows.find(r => r.reason !== 'sale');
  $('stockHistSub').textContent = shSubText();
  const strip = `<div class="sales-strip sh-strip">
      <div class="sales-stat"><div class="l">In stock</div><div class="v">${lvl ? lvl.stockLevel : '—'}</div><div class="s">${lvl ? `${lvl.available} available · ${lvl.inOrders} in orders` : 'not in the loaded grid'}</div></div>
      ${costOn() ? (() => {
        const lastCost = rows.find(r => r.reason === 'cost');
        const from = lastCost && lastCost.dataObj ? Number(lastCost.dataObj.from) : null;
        return `<div class="sales-stat"><div class="l">Cost now</div><div class="v is-cost">${fmtCost(item ? item.cost : 0)}</div><div class="s">${lastCost ? `was ${from > 0 ? fmtCost(from) : 'no cost'} · ${retDateUS(lastCost.day)}` : 'no changes logged'}</div></div>`;
      })() : `<div class="sales-stat"><div class="l">In · 7 days</div><div class="v${inWeek ? ' is-pos' : ''}">${inWeek ? `+${inWeek}` : '0'}</div><div class="s">units added</div></div>`}
      <div class="sales-stat"><div class="l">Out · 7 days</div><div class="v${outWeek ? ' is-neg' : ''}">${outWeek ? `−${outWeek}` : '0'}</div><div class="s">units removed</div></div>
      <div class="sales-stat"><div class="l">Last touched</div><div class="v is-name" title="${last ? esc(String(last.computer || '').toUpperCase() + (last.by ? ` · ${last.by}` : '')) : ''}">${last ? esc(String(last.computer || '—').toUpperCase()) + (last.by ? ` · ${esc(last.by)}` : '') : '—'}</div><div class="s">${last ? `${retDateUS(last.day)} ${fmtTime(last.created_at)}` : ''}</div></div>
    </div>`;
  const shown = rows.filter(e => (!shDlg.pcs.size || shDlg.pcs.has(shPcOf(e)))
    && (!shDlg.acts.size || shDlg.acts.has(shActionOf(e))));
  shDdSync('shPcDd', shDlg.pcs, 'Everyone', v => v);
  shDdSync('shActDd', shDlg.acts, 'All actions', shWordCase);
  // the empty states take the list's slot at the same height, so the
  // dialog never shrinks under an open filter menu
  const list = shown.length
    ? `<div class="history-list sh-list"><div class="history-day">${shown.map(e => shRowHtml(e, false, true)).join('')}</div></div>`
    : `<div class="sh-list sh-empty">${rows.length ? 'No changes match those filters.' : 'Nothing logged for this SKU yet.'}</div>`;
  $('stockHistBody').innerHTML = strip + list;
}

shDdWire('shPcDd', shDlg.pcs, renderStockHistory);
shDdWire('shActDd', shDlg.acts, renderStockHistory);
$('stockHistClose').addEventListener('click', () => $('stockHistDialog').close());
shBindTools($('stockHistBody'), () => shDlg.rows, () => openStockHistory(shDlg.sku), (a) => {
  if (shDlg.acts.has(a)) shDlg.acts.delete(a); else { shDlg.acts.clear(); shDlg.acts.add(a); }
  renderStockHistory();
});

/* --- every SKU: the History dialog's Stock tab --- */

const hs = { seq: 0, rows: [], pcs: new Set(), acts: new Set(), text: '', range: { kind: '7', from: '', to: '' }, loaded: false };

async function loadHistoryStock() {
  const seq = ++hs.seq;
  $('hsList').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
  const { from, to } = shRangeDays(hs.range);
  // same shape as the one-SKU dialog: the log shows at once, sales join later
  const salesP = shSalesEvents(from, to);
  const res = await api.stockHistoryRange(from, to);
  if (hs.seq !== seq) return;
  if (!res.ok) { $('hsList').innerHTML = `<p class="dlg-note">${esc(res.error || 'Could not load the history.')}</p>`; return; }
  const logged = (res.rows || []).filter(r => costOn() || r.reason !== 'cost');
  const show = (sales) => {
    hs.rows = [...logged, ...sales].sort(shNewestFirst);
    hs.loaded = true;
    const pcs = [...new Set(hs.rows.map(e => shPcOf(e)).filter(Boolean))];
    shMenuFill('hsPcMenu', pcs, { count: v => hs.rows.filter(e => (shPcOf(e)) === v).length });
    shMenuFill('hsActMenu', SH_ACT_ORDER, { label: shWordCase, dot: k => SH_ACT[k].cls, count: k => hs.rows.filter(e => shActionOf(e) === k).length });
    renderHistoryStock();
  };
  show([]);
  const sales = await salesP;
  if (hs.seq !== seq) return;
  if (sales.error) toast(`Couldn't read sales from Linnworks: ${sales.error}`);
  show(sales.events);
}

function renderHistoryStock() {
  const q = hs.text.toUpperCase();
  const shown = hs.rows.filter(e => (!hs.pcs.size || hs.pcs.has(shPcOf(e)))
    && (!hs.acts.size || hs.acts.has(shActionOf(e)))
    && (!q || `${e.sku} ${e.ref || ''} ${e.note || ''}`.toUpperCase().includes(q)));
  shDdSync('hsPcDd', hs.pcs, 'Everyone', v => v);
  shDdSync('hsActDd', hs.acts, 'All actions', shWordCase);
  $('hsList').innerHTML = shown.length
    ? `<div class="history-day">${shown.map(e => shRowHtml(e, true, true)).join('')}</div>`
    : `<p class="dlg-note">${hs.rows.length ? 'No stock changes match.' : 'No stock changes in this period. Logging started the day this version was installed.'}</p>`;
}

shDdWire('hsPcDd', hs.pcs, renderHistoryStock);
shDdWire('hsActDd', hs.acts, renderHistoryStock);
shRangeWire('hsRangeDd', hs.range, loadHistoryStock);
$('hsSearch').addEventListener('input', () => { hs.text = $('hsSearch').value.trim(); renderHistoryStock(); });
shBindTools($('hsList'), () => hs.rows, loadHistoryStock, (a) => {
  if (hs.acts.has(a)) hs.acts.delete(a); else { hs.acts.clear(); hs.acts.add(a); }
  renderHistoryStock();
}, (sku) => { $('hsSearch').value = sku; hs.text = sku; renderHistoryStock(); });


let salesDlg = null; // { sku, avail, range, seq, days, channels, on, table }

async function openSalesDialog(sku, avail) {
  salesDlg = { sku, avail, range: 30, seq: 0, days: null, channels: [], on: {}, table: false };
  $('salesSku').textContent = sku;
  $('salesDialog').showModal();
  loadSalesRange();
}

async function loadSalesRange() {
  const { sku, range } = salesDlg;
  const seq = ++salesDlg.seq; // a range/SKU switched mid-flight discards this load
  $('salesSub').textContent = '';
  $('salesBody').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
  const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const res = await api.salesQuery(day(new Date(Date.now() - (range - 1) * 86400000)), day(new Date()));
  if (!salesDlg || salesDlg.seq !== seq || !$('salesDialog').open) return;
  if (!res.ok) {
    $('salesBody').innerHTML = `<p class="dlg-note">${esc(res.error || 'Could not load sales.')}</p>`;
    return;
  }
  // one bucket per local day, oldest → newest, zero-filled
  const days = [];
  const byKey = new Map();
  for (let i = range - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const bucket = {
      key: day(d),
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      walmart: 0, ebay: 0, temu: 0, other: 0,
    };
    days.push(bucket);
    byKey.set(bucket.key, bucket);
  }
  for (const l of res.lines || []) {
    if (l.sku !== sku) continue;
    const bucket = byKey.get(salesDayKey(l.processedOn));
    if (!bucket) continue;
    const ch = String(l.source || '').trim().toLowerCase();
    bucket[bucket[ch] !== undefined ? ch : 'other'] += Number(l.qty) || 0;
  }
  const channels = SALES_CHANNELS.filter(c => days.some(d => d[c.key] > 0));
  $('salesSub').textContent =
    `Linnworks processed orders · ${days[0].label} – ${days[days.length - 1].label}`;
  salesDlg.days = days;
  salesDlg.channels = channels;
  salesDlg.on = Object.fromEntries(channels.map(c => [c.key, true]));
  renderSalesDialog();
}

function salesTotals() {
  const { days, channels, on } = salesDlg;
  const dayTotal = (d) => channels.reduce((x, c) => x + (on[c.key] ? d[c.key] : 0), 0);
  const total = days.reduce((a, d) => a + dayTotal(d), 0);
  const last7 = days.slice(-7).reduce((a, d) => a + dayTotal(d), 0);
  return { dayTotal, total, avgRange: total / days.length, avg7: last7 / Math.min(7, days.length) };
}

function renderSalesDialog() {
  const { days, channels, on, avail, table, range } = salesDlg;
  const { dayTotal, total, avgRange, avg7 } = salesTotals();
  const rate = avg7 || avgRange;
  const max = Math.max(1, ...days.map(dayTotal));
  const step = max <= 6 ? 2 : max <= 12 ? 4 : Math.ceil(max / 4 / 5) * 5;
  const labelEvery = Math.max(1, Math.ceil(days.length / 7));
  // the CSP (style-src 'self') strips inline style attributes from innerHTML,
  // so geometry and channel colors travel as data-* and land via the CSSOM
  let grid = '';
  for (let v = step; v <= max; v += step) {
    grid += `<div class="sales-gridline" data-b="${(v / max) * 100}"><span>${v}</span></div>`;
  }
  const cols = days.map((d, i) => {
    const segs = channels.filter(c => on[c.key] && d[c.key] > 0);
    const topKey = segs.length ? segs[segs.length - 1].key : '';
    return `<div class="sales-col" data-i="${i}">` + segs.map(c =>
      `<div class="sales-seg ${c.key === topKey ? 'is-top' : ''}" data-h="${(d[c.key] / max) * 100}" data-gap="${segs.length > 1 ? 2 : 0}" data-c="${c.color}"></div>`).join('')
      + '</div>';
  }).join('');
  const xaxis = days.map((d, i) => `<span class="sales-xt">${i % labelEvery === 0 || i === days.length - 1 ? esc(d.label) : ''}</span>`).join('');
  const legend = channels.length ? channels.map(c =>
    `<span class="sales-lg ${on[c.key] ? '' : 'is-off'}" data-ch="${c.key}"><span class="sales-sw" data-c="${c.color}"></span>${c.label}</span>`).join('') : '';
  const ranges = SALES_RANGES.map(r =>
    `<button class="sales-range ${r === range ? 'is-active' : ''}" data-range="${r}">${r}d</button>`).join('');
  const tableHtml = `
    <div class="sales-tbl">
      <table>
        <thead><tr><th>Date</th>${channels.map(c => `<th class="num">${c.label}</th>`).join('')}<th class="num">Total</th></tr></thead>
        <tbody>${days.slice().reverse().map(d =>
          `<tr><td>${esc(d.label)}</td>${channels.map(c => `<td class="num mono">${d[c.key]}</td>`).join('')}<td class="num mono"><strong>${channels.reduce((x, c) => x + d[c.key], 0)}</strong></td></tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  $('salesBody').innerHTML = `
    ${channels.length === 0 ? `<p class="dlg-note">No sales for this SKU in the last ${range} days.</p>` : `
    <div class="sales-strip">
      <div class="sales-stat"><div class="v mono">${total}</div><div class="l">Units sold</div><div class="s">last ${range} days</div></div>
      <div class="sales-stat"><div class="v mono">${avgRange.toFixed(1)}</div><div class="l">Per day</div><div class="s">${range}-day average</div></div>
      <div class="sales-stat"><div class="v mono">${avg7.toFixed(1)}</div><div class="l">Per day</div><div class="s">last 7 days</div></div>
      <div class="sales-stat"><div class="v mono">${rate > 0 ? Math.round(avail / rate) : '—'}</div><div class="l">Days of cover</div><div class="s">${avail} available now</div></div>
    </div>`}
    <div class="sales-bar">
      <div class="sales-legend">${legend}</div>
      <div class="sales-ranges">${ranges}</div>
      ${channels.length ? `<button class="sales-tgl" id="salesTgl">${table ? 'Chart' : 'Table'}</button>` : ''}
    </div>
    ${channels.length === 0 ? '' : table ? tableHtml : `
    <div class="sales-plotwrap" id="salesPlotWrap">
      <div class="sales-plot ${days.length > 45 ? 'is-dense' : ''}" id="salesPlot">${grid}${cols}</div>
      <div class="sales-xaxis">${xaxis}</div>
      <div class="sales-tip" id="salesTip"></div>
    </div>`}`;
  applySalesStyles($('salesBody'));
}

// CSP-safe styling: inline style attributes are stripped by style-src 'self',
// CSSOM assignments are not
function applySalesStyles(root) {
  root.querySelectorAll('[data-b]').forEach(el => { el.style.bottom = `${el.dataset.b}%`; });
  root.querySelectorAll('[data-h]').forEach(el => { el.style.height = `calc(${el.dataset.h}% - ${el.dataset.gap || 0}px)`; });
  root.querySelectorAll('[data-c]').forEach(el => { el.style.background = el.dataset.c; });
}

$('salesBody').addEventListener('click', (e) => {
  if (!salesDlg) return;
  const rangeBtn = e.target.closest('.sales-range');
  if (rangeBtn) {
    const r = Number(rangeBtn.dataset.range);
    if (r && r !== salesDlg.range) { salesDlg.range = r; loadSalesRange(); }
    return;
  }
  const lg = e.target.closest('.sales-lg');
  if (lg) {
    const k = lg.dataset.ch;
    // never blank the whole chart: the last visible channel stays on
    if (salesDlg.on[k] && Object.values(salesDlg.on).filter(Boolean).length === 1) return;
    salesDlg.on[k] = !salesDlg.on[k];
    renderSalesDialog();
    return;
  }
  if (e.target.closest('#salesTgl')) {
    salesDlg.table = !salesDlg.table;
    renderSalesDialog();
  }
});

$('salesBody').addEventListener('mousemove', (e) => {
  if (!salesDlg || salesDlg.table) return;
  const tip = $('salesTip');
  if (!tip) return;
  const col = e.target.closest('.sales-col');
  if (!col) { tip.style.display = 'none'; return; }
  const d = salesDlg.days[Number(col.dataset.i)];
  const rows = salesDlg.channels.filter(c => salesDlg.on[c.key]).map(c =>
    `<div class="tr"><span class="sales-sw" data-c="${c.color}"></span>${c.label}<span class="n mono">${d[c.key]}</span></div>`).join('');
  const total = salesDlg.channels.reduce((x, c) => x + (salesDlg.on[c.key] ? d[c.key] : 0), 0);
  tip.innerHTML = `<b>${esc(d.label)}</b>${rows}<div class="tot">Total<span class="n mono">${total}</span></div>`;
  applySalesStyles(tip);
  tip.style.display = 'block';
  const wrap = $('salesPlotWrap').getBoundingClientRect();
  const cr = col.getBoundingClientRect();
  let x = cr.left - wrap.left + cr.width + 8;
  if (x + 150 > wrap.width) x = cr.left - wrap.left - 150;
  tip.style.left = `${x}px`;
  tip.style.top = '14px';
});

$('salesClose').addEventListener('click', () => $('salesDialog').close());

/* ---------- delete a Linnworks SKU (irreversible, consent-gated) ---------- */

let sdelCtx = null; // { sku, sid }

async function openStockDelete(sku, sid) {
  sdelCtx = { sku, sid };
  $('sdelSku').textContent = sku;
  $('sdelAck').checked = false;
  $('sdelGo').disabled = true;
  $('sdelGo').textContent = 'Delete SKU';
  // one fact only (owner 2026-09-16, "just show if there are connected
  // channel SKUs"): the live channel links, each named, or the all-clear
  $('sdelFacts').innerHTML = 'Checking connected channel SKUs…';
  $('stockDelDialog').showModal();
  const res = await api.getChannelSkus(sid);
  if (!sdelCtx || sdelCtx.sid !== sid) return; // dialog moved on
  const list = res.ok ? res.channels : null;
  $('sdelFacts').innerHTML = !list
    ? '<div class="sdel-links">Could not check connected channel SKUs.</div>'
    : list.length === 0
      ? '<div class="sdel-links is-clear">No channel SKUs connected.</div>'
      : `<div class="sdel-links is-warn">
          <div class="sdel-links-h">${list.length} connected channel SKU${list.length === 1 ? '' : 's'}</div>
          <div class="sdel-links-sub">The listing${list.length === 1 ? '' : 's'} will keep selling without stock sync.</div>
          ${list.map(c => `<div class="sdel-link-row"><span class="mono">${esc(c.sku || '')}</span><span class="sdel-link-ch">${esc(channelLabel((c.source || '').toLowerCase()) || c.source || '')}</span></div>`).join('')}
        </div>`;
}

$('sdelAck').addEventListener('change', () => { $('sdelGo').disabled = !$('sdelAck').checked; });
$('sdelCancel').addEventListener('click', () => $('stockDelDialog').close());
$('stockDelDialog').addEventListener('close', () => { sdelCtx = null; });
$('sdelGo').addEventListener('click', async () => {
  if (!sdelCtx || !$('sdelAck').checked) return;
  const { sku, sid } = sdelCtx;
  $('sdelGo').disabled = true;
  $('sdelGo').textContent = 'Deleting…';
  const res = await api.stockDeleteSku(sid, sku).catch(e => ({ ok: false, error: e.message }));
  if (!res || !res.ok) {
    $('sdelGo').textContent = 'Delete SKU';
    $('sdelGo').disabled = false;
    toast((res && res.error) || 'Could not delete the SKU.');
    return;
  }
  $('stockDelDialog').close();
  // every local cache forgets it immediately
  if (recvItems) {
    const i = recvItems.findIndex(x => x.stockItemId === sid);
    if (i >= 0) recvItems.splice(i, 1);
    if (recvBySku) recvBySku.delete(String(sku).toLowerCase());
  }
  if (dsPads) delete dsPads[String(sku).toUpperCase()];
  toast(`${sku} deleted from Linnworks`);
  loadStock();
});

/* ---------- linked channel SKUs per stock item ---------- */

let chsSweep = 0; // invalidates a stale background sweep after a re-open

// the count line beside the title: "3 listings"
function chsSummary() {
  const n = document.querySelectorAll('#chsList .chs-row').length;
  $('chsSum').textContent = n ? `${n} listing${n === 1 ? '' : 's'}` : '';
}

async function openChannelSkus(sku, stockItemId) {
  // design B (owner 2026-10-30): one table - marketplace, channel SKU,
  // price, the quantity the listing is told. No stock-sync column — but a
  // sync-off pill on NON-WFS rows only (owner 2026-11-25: a seller-fulfilled
  // listing silently not syncing hid behind a bare 0). On a WFS listing
  // "off" is correct and would only read as a false warning, so WFS rows
  // stay clean.
  $('chsTitle').innerHTML = `Channel SKUs <span class="mono chs-tsku">${esc(sku)}</span>`;
  $('chsSum').textContent = '';
  $('chsList').innerHTML = '<div class="stock-loading"><span class="spinner" aria-label="Loading"></span></div>';
  $('chsDialog').showModal();
  const res = await api.getChannelSkus(stockItemId);
  if (!res.ok) {
    $('chsList').innerHTML = `<p class="dlg-note">${esc(res.error || 'Could not load channel SKUs.')}</p>`;
    return;
  }
  const chName = (src) => { const k = String(src || '').toLowerCase(); return channelLabel(k.startsWith('temu') ? 'temu' : k); };
  $('chsList').innerHTML = res.channels.length === 0
    ? '<p class="dlg-note">Nothing links here yet - no channel SKU is mapped to this item.</p>'
    : `<table class="chs-table">
      <thead><tr><th>Marketplace</th><th>Channel SKU</th><th class="r">Price</th><th class="r">Listed</th></tr></thead>
      <tbody>${res.channels.map(c => `
        <tr class="chs-row" data-sku="${esc(c.sku)}" data-src="${esc(c.source)}" data-sub="${esc(c.subSource)}">
          <td class="chs-ch" title="${esc(c.subSource)}">${esc(chName(c.source))}</td>
          <td><button class="mono chs-sku chs-sku-link" data-lsku="${esc(c.sku)}" data-lch="${esc((c.source || '').toLowerCase())}"
            data-lref="${esc(c.refId || '')}"
            title="Open this listing on ${esc(chName(c.source))} (right-click: copy the SKU)">${esc(c.sku)}</button></td>
          <td class="r mono">${c.price != null
            ? `<span title="${c.priceKind === 'default' ? 'Channel default price stored in Linnworks (no listing-specific price)' : 'Listing price stored in Linnworks'}">$${Number(c.price).toFixed(2)}${c.priceKind === 'default' ? '<span class="chs-price-def">def</span>' : ''}</span>`
            : '<span class="chs-none" title="No price stored in Linnworks for this listing">—</span>'}</td>
          <td class="r mono">${c.ignoreSync && !c.wfs
            ? '<span class="chs-syncoff" title="Linnworks is not pushing stock to this listing — Ignore Sync is ticked on its Channel Mapping row">sync off</span>'
            : ''}${c.listedQuantity != null ? esc(String(c.listedQuantity)) : '<span class="chs-none">—</span>'}</td>
        </tr>`).join('')}</tbody></table>`;
  chsSummary();
  // A SKU renamed or ended ON the channel leaves its old link record behind
  // in Linnworks (owner 2026-09-16). Sweep sync-off rows against the
  // channel's current catalog in the background and drop the ones that are
  // truly gone. Only sync-off rows: the catalog scan lags, and a listing
  // created minutes ago must not blink out of the popup.
  const staleCandidates = res.channels
    .filter(c => c.ignoreSync && c.sku)
    .map(c => ({ sku: c.sku, source: c.source, subSource: c.subSource }));
  if (!staleCandidates.length) return;
  const my = ++chsSweep;
  api.channelSkusGone(staleCandidates).then((v) => {
    if (my !== chsSweep || !v || !v.ok || !v.gone || !v.gone.length) return;
    for (const g of v.gone) {
      for (const row of document.querySelectorAll('#chsList .chs-row')) {
        if (row.dataset.sku === g.sku && row.dataset.src === g.source && row.dataset.sub === g.subSource) row.remove();
      }
    }
    chsSummary();
    if (!document.querySelector('#chsList .chs-row')) {
      $('chsList').innerHTML = '<p class="dlg-note">Nothing links here yet - no channel SKU is mapped to this item.</p>';
    }
  }).catch(() => { /* the sweep is a cleanup, never an error */ });
}

// click a channel SKU -> that listing opens on its marketplace (pane if
// open, external browser otherwise); no template = copy the SKU instead
$('chsList').addEventListener('click', async (e) => {
  const b = e.target.closest('.chs-sku-link');
  if (!b) return;
  const external = $('bDock').hidden;
  const res = await api.listingOpen(b.dataset.lsku, b.dataset.lch, external, b.dataset.lref);
  if (!res.ok) {
    copyFromApp(b.dataset.lsku);
    toast(`${res.error || 'No listing link for this channel.'} SKU copied instead.`);
    return;
  }
  if (!res.external) {
    $('chsDialog').close(); // the pane is behind the dialog — reveal it
    bShowLoading(`Opening ${b.dataset.lsku}`);
  }
});
$('chsList').addEventListener('contextmenu', (e) => {
  const b = e.target.closest('.chs-sku-link');
  if (!b) return;
  e.preventDefault();
  copyFromApp(b.dataset.lsku);
  toast(`${b.dataset.lsku} copied`);
});

$('chsClose').addEventListener('click', () => $('chsDialog').close());

/* ---------- bulk stock update (owner 2026-09-17, reworked same day:
   "no excel import — I just want to write the SKU on the left column and
   on the right side the qty") ---------- */
// A typed two-column grid: SKU left, qty right, a fresh empty line appears
// as you go. Add mode piles received units on top; Set mode replaces the
// count. Every apply writes a history entry that syncs through the shared
// folder with the station name.

// segmented toggle (owner picked version 1): the pill switch + a hint that
// says what the quantities will mean
let bulkModeVal = 'add';
const bulkMode = () => bulkModeVal;
const BULK_HINTS = {
  add: 'received units — each qty goes on top of the current count',
  set: 'a correction or recount — each qty becomes the new count',
};
function bulkSetMode(m) {
  bulkModeVal = m === 'set' ? 'set' : 'add';
  document.querySelectorAll('#bulkSeg .view-chip').forEach(b => b.classList.toggle('is-active', b.dataset.bm === bulkModeVal));
  $('bulkModeHint').textContent = BULK_HINTS[bulkModeVal];
  bulkRefresh();
}
$('bulkSeg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-bm]');
  if (b) bulkSetMode(b.dataset.bm);
});

// the stock sheet answers "Now" live while typing; unknown SKUs go amber
function bulkStockOf(sku) {
  if (!stockCache || !sku) return null;
  const it = (stockCache.items || []).find(i => String(i.sku).toUpperCase() === sku);
  if (!it) return null;
  const l = (it.levels || []).find(x => x.locationId === stockCache.locationId);
  return { level: l ? Number(l.stockLevel) || 0 : 0 };
}

function bulkAddRow(sku, qty) {
  const row = document.createElement('div');
  row.className = 'bulk-g-row';
  row.innerHTML = `
    <span class="bulk-g-skuwrap">
      <input class="input mono bulk-g-sku" data-bf="sku" placeholder="SKU" autocomplete="off" spellcheck="false" />
      <div class="combo-list" hidden></div>
    </span>
    <input class="input mono bulk-g-qty" data-bf="qty" placeholder="0" autocomplete="off" inputmode="numeric" />
    <span class="bulk-g-now mono">—</span>
    <span class="bulk-g-after mono">—</span>
    <button type="button" class="bulk-g-x" title="Remove this line" tabindex="-1">✕</button>`;
  const skuIn = row.querySelector('[data-bf="sku"]');
  const qtyIn = row.querySelector('[data-bf="qty"]');
  skuIn.value = sku || '';
  qtyIn.value = qty || '';
  // the same SKU/title/barcode picker the returns sheets use (owner
  // 2026-09-17: "why does it not prefill or show me options")
  makeCombo(skuIn, row.querySelector('.combo-list'), (item) => {
    skuIn.value = item.sku;
    bulkRefresh();
    qtyIn.focus();
    qtyIn.select();
  }, {
    // dead-end search → the New SKU popup, prefilled; on create the row
    // fills and the fresh item flows into the grid's Now column
    addNew: (text) => openNewSkuDialog({ sku: text }, () => {
      skuIn.value = text;
      loadStock().then(() => bulkRefresh()).catch(() => bulkRefresh());
      qtyIn.focus();
    }),
  });
  $('bulkGridRows').appendChild(row);
  bulkRowCalc(row);
  return row;
}

function bulkRowCalc(row) {
  const skuIn = row.querySelector('[data-bf="sku"]');
  const sku = skuIn.value.trim().toUpperCase();
  const qs = row.querySelector('[data-bf="qty"]').value.trim();
  const qty = /^\d+$/.test(qs) ? Number(qs) : NaN;
  const hit = bulkStockOf(sku);
  skuIn.classList.toggle('bulk-g-bad', !!sku && !!stockCache && !hit);
  row.querySelector('.bulk-g-now').textContent = hit ? hit.level : '—';
  const afterEl = row.querySelector('.bulk-g-after');
  if (hit && Number.isInteger(qty)) {
    const after = bulkMode() === 'add' ? hit.level + qty : qty;
    afterEl.innerHTML = `<b>${after}</b>`;
    afterEl.classList.toggle('bulk-up', after > hit.level);
    afterEl.classList.toggle('bulk-down', after < hit.level);
  } else {
    afterEl.textContent = '—';
    afterEl.classList.remove('bulk-up', 'bulk-down');
  }
}

function bulkValidRows() {
  const out = [];
  for (const row of document.querySelectorAll('#bulkGridRows .bulk-g-row')) {
    const sku = row.querySelector('[data-bf="sku"]').value.trim().toUpperCase();
    const qs = row.querySelector('[data-bf="qty"]').value.trim();
    if (!sku || !/^\d+$/.test(qs)) continue;
    if (stockCache && !bulkStockOf(sku)) continue; // amber rows never apply
    out.push({ sku, qty: Number(qs) });
  }
  return out;
}

function bulkRefresh() {
  for (const row of document.querySelectorAll('#bulkGridRows .bulk-g-row')) bulkRowCalc(row);
  const rows = $('bulkGridRows');
  const last = rows.lastElementChild;
  if (!last || last.querySelector('[data-bf="sku"]').value.trim() || last.querySelector('[data-bf="qty"]').value.trim()) bulkAddRow();
  $('bulkApply').disabled = !bulkValidRows().length;
}

// opened from the Stock page's Actions menu (see stockActionsDlg)
function bulkOpen() {
  ensureInventory(); // the SKU picker's lookup data
  $('bulkGridRows').innerHTML = '';
  $('bulkNote').value = '';
  bulkAddRow();
  bulkSetMode('add'); // every open starts on the safe mode
  $('bulkApply').disabled = true;
  $('bulkDialog').showModal();
  const first = document.querySelector('#bulkGridRows [data-bf="sku"]');
  if (first) first.focus();
  if (!stockCache) loadStock().then(() => bulkRefresh()).catch(() => { /* Now column stays — */ });
}
$('bulkCancel').addEventListener('click', () => $('bulkDialog').close());

$('bulkGridRows').addEventListener('input', () => bulkRefresh());
$('bulkGridRows').addEventListener('click', (e) => {
  const x = e.target.closest('.bulk-g-x');
  if (!x) return;
  x.closest('.bulk-g-row').remove();
  bulkRefresh();
});
// pasting two spreadsheet columns still fills the grid, one row per line
$('bulkGridRows').addEventListener('paste', (e) => {
  const text = e.clipboardData ? e.clipboardData.getData('text') : '';
  if (!text || (!text.includes('\n') && !text.includes('\t'))) return; // plain text pastes normally
  e.preventDefault();
  const startRow = e.target.closest('.bulk-g-row');
  if (startRow && !startRow.querySelector('[data-bf="sku"]').value.trim()) startRow.remove();
  for (const ln of text.split(/\r?\n/)) {
    const parts = ln.split(/[\t,]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length) bulkAddRow(String(parts[0]).toUpperCase(), parts[1] || '');
  }
  bulkRefresh();
});

$('bulkApply').addEventListener('click', async () => {
  const rows = bulkValidRows();
  if (!rows.length) return;
  const mode = bulkMode();
  $('bulkApply').disabled = true;
  $('bulkApply').textContent = 'Importing…';
  const res = await api.stockBulkApply({ mode, rows, file: '', note: $('bulkNote').value.trim() });
  $('bulkApply').textContent = 'Import';
  if (!res.ok) { toast(res.error || 'Import failed.'); $('bulkApply').disabled = false; return; }
  // one Ctrl+Z takes the WHOLE update back — through the same revert the
  // history buttons use, so the undo shows up in the history too
  pushUndo(`bulk import of ${res.entry.rows.length} SKU${res.entry.rows.length === 1 ? '' : 's'}`, async () => {
    const r = await api.stockBulkRevert(res.entry.id);
    if (!r.ok) throw new Error(r.error || 'Revert failed');
    loadStock();
  });
  toast(`${res.entry.rows.length} SKU${res.entry.rows.length === 1 ? '' : 's'} ${mode === 'add' ? 'added to stock' : 'set to the typed counts'} · Ctrl+Z reverses the whole import`, 7000);
  $('bulkGridRows').innerHTML = '';
  bulkAddRow();
  $('bulkNote').value = '';
  loadStock();
});

// (the popup's own history list left 2026-09-23: every import, edit,
// revert and fix now shows in the History dialog's Stock tab, where a line
// can be edited or deleted in place)

/* in-app updater: a new release lights the footer button; one click
   downloads the right installer and opens it (owner 2026-09-18) */
// the footer's update button has two lives: on Windows the new build
// downloads itself and the button reads "Restart to update"; on the Mac
// (unsigned build) it downloads the DMG and opens it, as before
// updates, design C (owner pick 2026-10-09): the footer's version chip is
// the only entry point. A dot before the version says the state (grey:
// idle · navy halo: downloading, percentage after · solid navy: a newer
// build is on disk, "ready"). Pressing the chip opens a short menu above
// it: the two versions, Update now / Restart now, Close. Nothing opens on
// its own; downloads run quietly and the chip's text follows.
const updEsc = (v) => esc(v || 'latest');
// the chip: version + state class
function updChip() {
  const b = $('updateCheckBtn');
  b.classList.remove('is-new', 'is-dl', 'is-ready');
  if (updateReadyVersion) { b.innerHTML = `<span class="upd-v">v${updEsc(updateReadyVersion)}</span><span>ready</span>`; b.classList.add('is-ready'); b.title = 'The new version is downloaded. Press to restart into it.'; }
  else if (updVersion && updDownloading) { b.innerHTML = `<span class="upd-v">v${updEsc(updVersion)}</span><span class="upd-pct">${Math.max(0, updPct)}%</span>`; b.classList.add('is-dl'); b.title = 'The new version is downloading.'; }
  else if (updVersion) { b.innerHTML = `<span class="upd-v">v${updEsc(updVersion)}</span><span>available</span>`; b.classList.add('is-new'); b.title = 'A new version is out. Press to update.'; }
  else { b.innerHTML = `<span class="upd-v">v${updEsc(updCurrent)}</span>`; b.title = 'This version. Press to check for a newer one (the app also checks on its own every 30 minutes)'; }
}
// the menu: rows + optional action + Close, anchored above the chip
function updMenu(rows, action) {
  const c = $('updCard');
  const r = $('updateCheckBtn').getBoundingClientRect();
  c.style.right = `${Math.max(14, Math.round(window.innerWidth - r.right))}px`;
  c.innerHTML = `${rows.join('')}<div class="upd-sep"></div>${action ? `<button class="upd-it is-act" id="updGo">${action}</button>` : ''}<button class="upd-it is-close" id="updClose">Close</button>`;
  c.hidden = false;
  const bar = c.querySelector('.upd-bar i');
  if (bar) bar.style.width = `${Math.max(0, updPct)}%`;
}
const updRow = (k, v, cls) => `<div class="upd-it"><span class="k">${k}</span><span class="v${cls ? ` ${cls}` : ''}">${v}</span></div>`;
function updClose() { $('updCard').hidden = true; }
// the menu for whatever state the station is in right now
function updShowState() {
  const you = updRow('You have', `v${updEsc(updCurrent)}`);
  if (updChecking) { updMenu([updRow('Checking for updates', '…')], ''); return; }
  if (updateReadyVersion) { updMenu([you, updRow('Downloaded', `v${updEsc(updateReadyVersion)}`, 'is-new')], 'Restart now'); return; }
  if (updVersion && updDownloading) { updMenu([`<div class="upd-it"><span class="k">Downloading v${updEsc(updVersion)}</span><span class="upd-bar"><i></i></span></div>`, updRow(updWanted ? 'Restarts on its own when done' : 'Downloading', `${Math.max(0, updPct)}%`)], ''); return; }
  if (updVersion) { updMenu([you, updRow('Available', `v${updEsc(updVersion)}`, 'is-new'), ...(updWhy ? [`<div class="upd-it"><span class="k">Installer this time: ${esc(updWhy)}.</span></div>`] : [])], 'Update now'); return; }
  updMenu([you, updRow('Up to date', '✓', 'is-faint')], '');
}
async function updRestart() {
  updMenu([updRow(`Restarting into v${updEsc(updateReadyVersion)}`, '…')], '');
  const res = await api.updateInstall();
  if (!res || !res.ok) {
    updWanted = false;
    updMenu([updRow(`Could not install v${updEsc(updateReadyVersion)}`, ''), `<div class="upd-it"><span class="k">${esc((res && res.error) || 'unknown error')}</span></div>`], 'Try again');
  }
}
api.on('update:available', (d) => {
  updVersion = (d && d.version) || 'latest';
  if (d && d.current) updCurrent = d.current;
  updAuto = !!(d && d.auto);
  updWhy = updAuto ? '' : String((d && d.why) || '');
  updChip();
  if (!$('updCard').hidden) updShowState();
});
api.on('update:progress', (d) => {
  if (updateReadyVersion) return;
  updDownloading = true;
  updPct = Math.max(0, Math.min(100, Number(d && d.percent) || 0));
  updChip();
  if (!$('updCard').hidden) {
    const bar = $('updCard').querySelector('.upd-bar i');
    if (bar) { bar.style.width = `${updPct}%`; const pv = $('updCard').querySelectorAll('.upd-it .v'); if (pv.length) pv[pv.length - 1].textContent = `${updPct}%`; }
    else if (updWanted) updShowState();
  }
});
api.on('update:downloaded', (d) => {
  updateReadyVersion = (d && d.version) || updVersion || 'latest';
  updVersion = updateReadyVersion;
  updDownloading = false;
  updChip();
  if (updWanted) { updRestart(); return; } // Update now was clicked: straight into the restart
  if (!$('updCard').hidden) updShowState();
});
$('updCard').addEventListener('click', async (e) => {
  if (e.target.closest('#updClose')) { updClose(); return; }
  const g = e.target.closest('#updGo');
  if (!g || g.disabled) return;
  updWanted = true;
  if (updateReadyVersion) { updRestart(); return; }
  if (updAuto) {
    // in-place route: start the download now (nothing downloads on its own —
    // owner 2026-10-09); the bar fills in from update:progress
    if (!updDownloading) {
      updDownloading = true;
      updPct = 0;
      updChip();
      updShowState();
      const r = await api.updateDownload();
      if (!r || !r.ok) {
        updDownloading = false;
        updWanted = false;
        updChip();
        updMenu([updRow(`Could not download v${updEsc(updVersion)}`, ''), `<div class="upd-it"><span class="k">${esc((r && r.error) || 'unknown error')}</span></div>`], 'Try again');
      } else if (r.ready) {
        updateReadyVersion = r.version || updVersion;
        updDownloading = false;
        updChip();
        updRestart();
      }
      return;
    }
    updShowState();
    return;
  }
  // installer path (no in-place route on this station): download it and open it
  updMenu([updRow(`Downloading v${updEsc(updVersion)}`, '…')], '');
  const res = await api.updateInstall();
  if (!res || !res.ok) {
    updWanted = false;
    updMenu([updRow(`Could not download v${updEsc(updVersion)}`, ''), `<div class="upd-it"><span class="k">${esc((res && res.error) || 'unknown error')}</span></div>`], 'Try again');
    return;
  }
  if (res.restart) { updMenu([updRow(`Restarting into v${updEsc(res.version || updVersion)}`, '…')], ''); return; }
  updMenu([`<div class="upd-it"><span class="k">Installer opened — run it through and the app comes back on v${updEsc(updVersion)}.</span></div>`], '');
});
// click anywhere else closes the menu
document.addEventListener('mousedown', (e) => {
  if ($('updCard').hidden) return;
  if (e.target.closest('#updCard, #updateCheckBtn')) return;
  updClose();
});
// the chip: a second press closes the menu; idle presses ask GitHub right now
$('updateCheckBtn').addEventListener('click', async () => {
  if (!$('updCard').hidden) { updClose(); return; }
  if (updVersion || updateReadyVersion) { updShowState(); return; }
  updChecking = true;
  updShowState();
  const res = await (api.updateCheck ? api.updateCheck() : Promise.resolve({ ok: false, error: 'Preview mode' })).catch(err => ({ ok: false, error: err.message }));
  updChecking = false;
  if ($('updCard').hidden) return; // closed while checking
  if (!res || !res.ok) { updMenu([`<div class="upd-it"><span class="k">${esc((res && res.error) || 'Could not check for updates.')}</span></div>`], ''); return; }
  if (res.current) updCurrent = res.current;
  if (res.update) {
    updVersion = res.latest;
    updAuto = !!res.auto;
    updWhy = updAuto ? '' : String(res.why || '');
    if (res.downloading) updDownloading = true;
    if (res.ready) updateReadyVersion = res.latest;
    updChip();
    updShowState();
  } else if (res.building) {
    updMenu([updRow('You have', `v${updEsc(res.current)}`), updRow('Available', `v${updEsc(res.latest)}`, 'is-new'), `<div class="upd-it"><span class="k">Still building its installer — try again in a few minutes.</span></div>`], '');
  } else {
    updChip();
    updMenu([updRow('You have', `v${updEsc(res.current)}`), updRow('Up to date', '✓', 'is-faint')], '');
  }
});

/* ---------- product image dialog (idle / loading / success / error) ---------- */

let imgTarget = null; // { sku, sid, url (grid image), title, preview (fresh data URL) }
let imgState = 'idle'; // idle | loading | success | error
let imgLastTry = null; // { kind: 'url'|'file', url? } - what Retry re-runs

function fmtBytes(bytes) {
  if (!bytes) return '';
  const kb = bytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
}

// idle/loading swap the whole control row state in one place;
// the stage doubles as the file entry point, disabled while in flight
function imgControls(enabled) {
  $('imgUrl').disabled = !enabled;
  $('imgUrlAdd').disabled = !enabled;
  $('imgUrlAdd').textContent = enabled ? 'Add' : 'Adding…';
  $('imgDownload').disabled = !enabled;
  $('imgClose').textContent = enabled ? 'Close' : 'Cancel';
  $('imgStage').classList.toggle('is-clickable', enabled);
  $('imgStage').title = enabled ? 'Click to upload an image' : '';
}

function imgHint(msg, fail = false) {
  const el = $('imgFootHint');
  el.textContent = msg;
  el.style.color = fail ? 'var(--neg-text)' : '';
}

function imgStageIdle() {
  imgState = 'idle';
  imgControls(true);
  imgHint('The image saves to this SKU as soon as it is added.');
  const src = (imgTarget && (imgTarget.preview || imgTarget.url)) || '';
  $('imgStage').innerHTML = src
    ? `<img class="img-stage-img" src="${esc(src)}" alt="" />`
    : `<div class="img-empty">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M216,36H40A20,20,0,0,0,20,56V200a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A20,20,0,0,0,216,36Zm-4,24V158.75l-26.07-26.06a20,20,0,0,0-28.28,0L139.31,151,97.66,109.34a20.05,20.05,0,0,0-28.32,0L44,134.69V60ZM44,168.63l39.51-39.52L166.75,212H44Zm168,43.24-55.72-55.73L171.63,140,212,180.36v31.51ZM148,84a16,16,0,1,1,16,16A16,16,0,0,1,148,84Z"/></svg>
        <div>Click to upload, or drag an image here</div>
      </div>`;
}

// The raw URL never shows while in flight: the input is cleared and disabled,
// the stage line carries the source DOMAIN only (plus size when known).
function imgStageLoading(label, source) {
  imgState = 'loading';
  imgControls(false);
  imgHint('The image saves to this SKU when the download finishes.');
  $('imgUrl').value = '';
  $('imgStage').innerHTML = `
    <div class="img-shimmer"></div>
    <div class="img-load">
      <div class="img-spinner"></div>
      <b>${esc(label)}</b>
      <div class="img-bar is-indet"><i></i></div>
      <span class="img-src">${esc(source || '')}</span>
    </div>`;
}

function imgProgressUpdate(p) {
  if (imgState !== 'loading') return;
  const stage = $('imgStage');
  const label = stage.querySelector('.img-load b');
  const bar = stage.querySelector('.img-bar');
  const src = stage.querySelector('.img-src');
  if (label) label.textContent = p.phase === 'uploading' ? 'Saving to Linnworks…' : 'Downloading image…';
  if (bar) {
    if (p.total > 0) {
      bar.classList.remove('is-indet');
      bar.querySelector('i').style.width = `${Math.min(100, Math.round((p.received / p.total) * 100))}%`;
    } else {
      bar.classList.add('is-indet');
    }
  }
  if (src) src.textContent = [p.source, fmtBytes(p.received)].filter(Boolean).join(' · ');
}

function imgStageError(message) {
  imgState = 'error';
  imgControls(true);
  imgHint('The image saves to this SKU as soon as it is added.');
  if (imgLastTry && imgLastTry.kind === 'url') $('imgUrl').value = imgLastTry.url; // URL row re-enabled
  $('imgStage').innerHTML = `
    <div class="img-err">
      <b>${esc(message)}</b>
      <button id="imgRetry" class="btn btn-secondary">Retry</button>
    </div>`;
}

function imgStageSuccess(previewUrl) {
  imgState = 'success';
  imgControls(true);
  imgHint('The image saves to this SKU as soon as it is added.');
  $('imgUrl').value = '';
  $('imgClose').textContent = 'Done'; // press Done, the new image is there
  if (previewUrl) imgTarget.preview = previewUrl;
  const src = imgTarget.preview || imgTarget.url || '';
  $('imgStage').innerHTML = `
    ${src ? `<img class="img-stage-img" src="${esc(src)}" alt="" />` : ''}
    <span class="img-ok">Image added to ${esc(imgTarget.sku)}</span>`;
}

// the grid shows the NEW image immediately from the local copy — no full
// stock reload (that spinner was the "waiting" the owner flagged)
function imgPatchGrid(dataUrl) {
  if (!dataUrl) { loadStock(); return; }
  const sku = imgTarget.sku;
  if (stockCache) {
    const it = stockCache.items.find(i => i.sku === sku);
    if (it) it.image = dataUrl;
  }
  if (recvBySku) {
    const it2 = recvBySku.get(String(sku).toLowerCase());
    if (it2) it2.image = dataUrl;
  }
  if (unlistedDetail) {
    const u = unlistedDetail.find(x => x.sku === String(sku).toUpperCase());
    if (u) u.image = dataUrl;
  }
  if (activePage === 'stock' && stockCache && !stockLoading) renderStock();
}

function openImgDialog(sku, sid, url) {
  const item = stockCache && stockCache.items.find(i => i.sku === sku);
  imgTarget = { sku, sid, url: url || '', title: item ? item.title : '', preview: '' };
  imgLastTry = null;
  $('imgSub').textContent = imgTarget.title ? `${sku} · ${imgTarget.title}` : sku;
  $('imgDownload').hidden = !url;
  $('imgUrl').value = '';
  imgStageIdle();
  $('imgDialog').showModal();
}

async function imgRunUrl(url) {
  imgLastTry = { kind: 'url', url };
  let domain = '';
  try { domain = new URL(url).hostname.replace(/^www\./, ''); } catch { /* main validates too */ }
  imgStageLoading('Downloading image…', domain);
  const res = await api.addStockImageUrl(imgTarget.sku, imgTarget.sid, url);
  if (!$('imgDialog').open || imgState !== 'loading') return;
  if (res.canceled) { imgStageIdle(); $('imgUrl').value = url; return; }
  if (!res.ok) { imgStageError(res.error || 'Could not add the image.'); return; }
  imgStageSuccess(res.dataUrl || '');
  toast(`Image added to ${imgTarget.sku}`);
  imgPatchGrid(res.dataUrl || '');
}

// shared completion for the file/drop paths
function imgFinishFile(res) {
  if (!$('imgDialog').open || imgState !== 'loading') return;
  if (res.canceled) { imgStageIdle(); return; }
  if (!res.ok) { imgStageError(res.error || 'Upload failed.'); return; }
  imgStageSuccess(res.dataUrl || '');
  toast(`Image added to ${imgTarget.sku}`);
  imgPatchGrid(res.dataUrl || '');
}

async function imgRunFile() {
  imgLastTry = { kind: 'file' };
  imgStageLoading('Adding image…', '');
  imgFinishFile(await api.addStockImage(imgTarget.sku, imgTarget.sid));
}

async function imgRunDrop(filePath) {
  imgLastTry = { kind: 'drop', path: filePath };
  imgStageLoading('Adding image…', filePath.split(/[\\/]/).pop());
  imgFinishFile(await api.addStockImageFile(imgTarget.sku, imgTarget.sid, filePath));
}

api.on('image:progress', imgProgressUpdate);

$('imgUrlAdd').addEventListener('click', () => {
  if (!imgTarget) return;
  const url = $('imgUrl').value.trim();
  if (!/^https?:\/\//i.test(url)) {
    imgHint('Paste a full image URL starting with http(s)://', true);
    $('imgUrl').focus();
    return;
  }
  imgRunUrl(url);
});

$('imgUrl').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); $('imgUrlAdd').click(); }
});

// the stage is the file entry point: click to pick (Retry keeps priority),
// or drop an image file straight onto it. Both disabled while in flight.
$('imgStage').addEventListener('click', (e) => {
  if (imgState === 'loading' || !imgTarget) return;
  if (e.target.closest('#imgRetry') && imgLastTry) {
    if (imgLastTry.kind === 'url') imgRunUrl(imgLastTry.url);
    else if (imgLastTry.kind === 'drop') imgRunDrop(imgLastTry.path);
    else imgRunFile();
    return;
  }
  imgRunFile();
});

$('imgStage').addEventListener('dragover', (e) => {
  if (imgState === 'loading') return;
  e.preventDefault();
  $('imgStage').classList.add('is-drag');
});

$('imgStage').addEventListener('dragleave', () => $('imgStage').classList.remove('is-drag'));

$('imgStage').addEventListener('drop', (e) => {
  e.preventDefault();
  $('imgStage').classList.remove('is-drag');
  if (imgState === 'loading' || !imgTarget) return;
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  let filePath = '';
  try { filePath = api.getDroppedFilePath(file) || ''; } catch { /* not a real file */ }
  if (!filePath) { imgHint('Drag an image file from your computer (browser images: use the URL box).', true); return; }
  imgRunDrop(filePath);
});

$('imgDownload').addEventListener('click', async () => {
  if (!imgTarget || !imgTarget.url) return;
  const res = await api.saveStockImage(imgTarget.sku, imgTarget.url);
  if (res.canceled) return;
  if (!res.ok) { imgHint(res.error || 'Download failed.', true); return; }
  toast(`Saved ${res.path.split(/[\\/]/).pop()}`);
});

$('imgClose').addEventListener('click', () => {
  if (imgState === 'loading') { api.cancelStockImage(); return; } // Cancel aborts, stays open
  $('imgDialog').close();
});

// Esc / programmatic close while a download runs still aborts it
$('imgDialog').addEventListener('close', () => {
  if (imgState === 'loading') api.cancelStockImage();
  focusScan();
});

/* ---------- WFS shipments ---------- */

function wfsLineHtml() {
  return `
    <div class="wfs-line">
      <div class="wfs-combo">
        <input type="text" class="input mono wfs-sku" placeholder="Type a SKU…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-label="SKU" />
        <div class="combo-list" hidden></div>
      </div>
      <input type="text" class="input mono wfs-ch" placeholder="—" autocomplete="off" spellcheck="false" aria-label="Channel SKU" title="The Walmart channel SKU this goes under — filled from what the item sold as at WFS" />
      <input type="text" class="input mono wfs-gtin" autocomplete="off" spellcheck="false" />
      <input type="number" class="input mono wfs-qty" min="1" step="1" />
      <button class="wfs-remove" title="Remove line" type="button">✕</button>
    </div>`;
}

// case-insensitive inventory lookup: the shared combo list first, the stock
// sheet's cache as backstop (same items, whichever loaded first)
function wfsFindSku(q) {
  const k = String(q || '').trim().toLowerCase();
  if (!k) return null;
  if (recvBySku && recvBySku.has(k)) return recvBySku.get(k);
  return stockCache ? stockCache.items.find(i => i.sku.toLowerCase() === k) || null : null;
}

// the WFS channel SKUs each item sold under (last 30 days, best seller
// first), from the Overview's sales pass - the sheet's Channel SKU column
// fills from it (owner 2026-09-25: "include the channel SKU, that is important")
let wfsChMap = null;
function wfsChLoad() {
  if (ovData && ovData.money && ovData.money.wfsChBySku) { wfsChMap = ovData.money.wfsChBySku; return; }
  if (wfsChMap || state.captureOnly || !api.overviewData) return;
  api.overviewData().then(d => {
    if (d && d.money && d.money.wfsChBySku) { wfsChMap = d.money.wfsChBySku; wfsChFillAll(); }
  }).catch(() => { /* typed by hand then */ });
}
function wfsChFor(sku) {
  const list = wfsChMap && wfsChMap[String(sku || '').trim().toUpperCase()];
  return Array.isArray(list) ? list : [];
}
// fill an empty Channel SKU cell from the item's top WFS channel SKU; the
// others ride the tooltip
function wfsChFill(line) {
  const ch = line.querySelector('.wfs-ch');
  const list = wfsChFor(line.querySelector('.wfs-sku').value);
  // an auto-filled value follows the SKU as it changes; a typed one stays
  if (!ch.value.trim() || ch.dataset.auto) {
    ch.value = list[0] || '';
    if (list.length) ch.dataset.auto = '1'; else delete ch.dataset.auto;
  }
  ch.title = list.length > 1 ? `Sold at WFS as: ${list.join(', ')}` : 'The Walmart channel SKU this goes under';
}
function wfsChFillAll() {
  for (const line of $('wfsLines').querySelectorAll('.wfs-line')) if (line.querySelector('.wfs-sku').value.trim()) wfsChFill(line);
}

function wfsAddLine() {
  $('wfsLines').insertAdjacentHTML('beforeend', wfsLineHtml());
  // each line gets the app's searchable combobox (SKU / title / barcode,
  // same as the receiving worksheet) — the bare <datalist> matched SKU text
  // only and wore the OS's own styling (owner 2026-09-12, "not good")
  const line = $('wfsLines').lastElementChild;
  const input = line.querySelector('.wfs-sku');
  makeCombo(input, line.querySelector('.combo-list'), (item) => {
    input.value = item.sku;
    const gtin = line.querySelector('.wfs-gtin');
    if (!gtin.value.trim()) gtin.value = item.barcode || '';
    wfsChFill(line);
    wfsGrow();
    wfsTotals();
    line.querySelector('.wfs-qty').focus();
  });
}

// a fresh entry row appears only when the LAST row holds a real SKU (picked
// or typed in full) — growing whenever every row had any text duplicated
// the row at the first letter typed (owner report 2026-09-12)
function wfsGrow() {
  const last = $('wfsLines').lastElementChild;
  if (last && wfsFindSku(last.querySelector('.wfs-sku').value)) wfsAddLine();
}

// the footer total says exactly what Save will deduct, live
function wfsTotals() {
  const lines = [...$('wfsLines').querySelectorAll('.wfs-line')].map(l => ({
    sku: l.querySelector('.wfs-sku').value.trim(),
    qty: Number(l.querySelector('.wfs-qty').value) || 0,
  })).filter(l => l.sku);
  const units = lines.reduce((a, l) => a + Math.max(0, l.qty), 0);
  $('wfsTot').innerHTML = lines.length
    ? `<b>${lines.length}</b> SKU${lines.length === 1 ? '' : 's'} · <b>${units}</b> unit${units === 1 ? '' : 's'} leave the warehouse`
    : 'Nothing to send yet — type a SKU above';
}

// prefill (from the Overview's Send button): { lines: [{sku, gtin, qty}], from }
let wfsFromOverview = false;
async function openWfs(prefill) {
  // SKU suggestions ride the shared inventory list (combo shows "Loading…"
  // until it lands); GTIN autofill comes from the same items
  ensureInventory();
  wfsChLoad();
  wfsFromOverview = !!(prefill && prefill.lines);
  $('wfsFromOv').hidden = !wfsFromOverview;
  $('wfsFromOv').textContent = wfsFromOverview ? prefill.from || '' : '';
  $('wfsLines').innerHTML = '';
  for (const l of wfsFromOverview ? prefill.lines : []) {
    wfsAddLine();
    const row = $('wfsLines').lastElementChild;
    row.querySelector('.wfs-sku').value = l.sku;
    row.querySelector('.wfs-ch').value = l.channelSku || '';
    row.querySelector('.wfs-gtin').value = l.gtin || '';
    row.querySelector('.wfs-qty').value = l.qty;
  }
  wfsAddLine();
  $('wfsNote').value = wfsFromOverview ? prefill.note || '' : '';
  $('wfsResult').textContent = '';
  $('wfsResult').className = 'dlg-note test-result wfs-result';
  wfsTotals();
  await renderWfsPast();
  $('wfsDialog').showModal();
  // a pre-filled send is ready to save; focusing its SKU would pop the combo
  const first = wfsFromOverview ? $('wfsSave') : $('wfsLines').querySelector('input');
  if (first) first.focus();
}

// Pending until marked received on the Overview; 14+ days pending = Check
function wfsStatusBadge(s) {
  if (s.received_at) return '<span class="badge wfs-badge status-synced">Received</span>';
  const age = (Date.now() - Date.parse(s.created_at)) / 86400000;
  return age >= 14
    ? '<span class="badge wfs-badge badge-parked">Check</span>'
    : '<span class="badge wfs-badge status-pending">Pending</span>';
}

// a past shipment opens into an inline correction form (owner 2026-11-10:
// "we accidently put the wrong SKU") — qty, SKU and note are editable, and
// saving moves the warehouse by the per-SKU difference. The main-process
// side works for any station's shipment (sync carries the fix); API-logged
// Send to WFS shipments edit the log and Linnworks only, never Walmart.
let wfsEditKey = null; // the shipment key open for editing | null
let wfsPastByKey = new Map();

function wfsEditCard(s) {
  const lines = (s.items.length ? s.items : [{ sku: '', channelSku: '', gtin: '', qty: '' }]).map(i => `
    <div class="wfs-ecard-line" data-ch="${esc(i.channelSku || '')}" data-gtin="${esc(i.gtin || '')}" data-sku0="${esc(i.sku || '')}">
      <input class="wfs-ecard-sku mono" value="${esc(i.sku)}" placeholder="SKU" spellcheck="false" />
      <input class="wfs-ecard-qty mono" type="number" min="1" step="1" value="${esc(i.qty)}" />
      <button type="button" class="wfs-ecard-x" title="Remove this line — its units go back on the warehouse when you save">✕</button>
    </div>`).join('');
  return `
      <div class="wfs-card is-editing" data-wfskey="${esc(s.key || s.id)}">
        <div class="wfs-card-h">
          <b>${retDateUS(s.created_at.slice(0, 10))}</b>
          <span class="wfs-card-u">editing</span>
        </div>
        ${lines}
        <button type="button" class="wfs-ecard-add">+ Add line</button>
        <input class="wfs-ecard-note" value="${esc(s.note || '')}" placeholder="Note" />
        <div class="wfs-ecard-btns">
          <button type="button" class="btn btn-primary wfs-ecard-save">Save fix</button>
          <button type="button" class="wfs-ecard-cancel">Cancel</button>
          <button type="button" class="wfs-ecard-del" title="Delete the shipment — every unit goes back on the warehouse count">Delete</button>
        </div>
        <div class="dlg-note wfs-ecard-err" hidden></div>
      </div>`;
}

/* the Past Shipments column is organized, not one endless list (owner pick
   2026-11-10, BOTH options from variants/wfs-past-organized.html):
   - By date: one band per month with its totals; the newest month starts
     open and older months folded, so the history is a few bands. A filter
     match opens every month that holds one.
   - By SKU: the log rolled up to one row per SKU — total units, shipment
     count, last date — and a row opens into its shipment history.
   The filter looks at SKUs, channel SKUs, the note and the station. */
let wfsPastView = 'date'; // 'date' | 'sku', remembered across sessions
try { if (localStorage.getItem('wfsPastView') === 'sku') wfsPastView = 'sku'; } catch { /* fresh start */ }
let wfsPastQ = '';
const wfsMoOpen = new Set(); // month keys open BY HAND; presence = open
let wfsMoTouched = false;    // until a band is clicked, only the newest month is open
let wfsMoKeys = [];          // month keys of the last render, newest first
const wfsSkuOpen = new Set(); // upper-cased SKUs whose history is open

function wfsCardMatch(s, q) {
  if (!q) return true;
  return [s.note, s.station, ...(s.items || []).flatMap(i => [i.sku, i.channelSku])]
    .some(v => v && String(v).toLowerCase().includes(q));
}
const wfsMoKey = (iso) => String(iso || '').slice(0, 7); // YYYY-MM
function wfsMoLabel(key) {
  const d = new Date(`${key}-01T12:00:00`);
  return Number.isNaN(d.getTime()) ? key : d.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

function wfsDateCard(s) {
  if (String(s.key || s.id) === wfsEditKey) return wfsEditCard(s);
  const canFix = state && !state.captureOnly;
  return `
      <div class="wfs-card" data-wfskey="${esc(s.key || s.id)}" title="Saved ${esc(s.created_at.slice(0, 10))} ${fmtTime(s.created_at)}">
        <div class="wfs-card-h">
          <b>${retDateUS(s.created_at.slice(0, 10))}</b>
          <span class="wfs-card-u">${s.items.reduce((a, i) => a + i.qty, 0)} units</span>
          ${canFix ? `<button type="button" class="btn-icon wfs-card-edit" title="Fix this shipment — change a SKU, a quantity or the note; the warehouse count moves by the difference">${ICONS.pencil}</button>` : ''}
        </div>
        <div class="wfs-card-tags">
          ${s.station ? `<span class="wfs-card-st${s.mine ? ' is-me' : ''}" title="${s.mine ? 'Logged on this desktop' : `Logged on ${esc(s.station)}`}">${esc(s.station)}</span>` : ''}
          ${s.mine === false ? '' : wfsStatusBadge(s)}
          ${s.edited ? '<span class="wfs-card-st" title="This shipment was corrected after it was logged">corrected</span>' : ''}
        </div>
        ${s.note ? `<div class="wfs-card-note" title="${esc(s.note)}">${esc(s.note)}</div>` : ''}
        ${s.items.map(i => `
          <div class="wfs-card-item">
            <span class="wfs-card-skus"><span class="mono" title="${esc(i.gtin || '')}">${esc(i.sku)}</span>${i.channelSku && i.channelSku.toUpperCase() !== String(i.sku).toUpperCase() ? `<span class="mono wfs-card-ch" title="Walmart channel SKU">${esc(i.channelSku)}</span>` : ''}</span>
            <span class="n">×${i.qty}</span>
          </div>`).join('')}
      </div>`;
}

// one row per SKU: how much went to WFS, in how many shipments, when last
function wfsSkuRollup(rows) {
  const agg = new Map();
  for (const s of rows) {
    for (const i of s.items || []) {
      const up = String(i.sku || '').toUpperCase();
      if (!up) continue;
      let a = agg.get(up);
      if (!a) agg.set(up, a = { sku: i.sku, units: 0, count: 0, lastAt: '', lines: [] });
      a.units += Number(i.qty) || 0;
      a.count += 1;
      if (String(s.created_at) > a.lastAt) a.lastAt = String(s.created_at);
      a.lines.push({ at: String(s.created_at), station: s.station || '', qty: Number(i.qty) || 0 });
    }
  }
  return [...agg.values()]
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt))
    .map(a => {
      const up = String(a.sku).toUpperCase();
      const open = wfsSkuOpen.has(up);
      return `
    <div class="wfs-skurow ${open ? 'is-open' : ''}" data-rollup="${esc(up)}" title="Click for this SKU's shipments">
      <div class="wfs-skurow-h"><span class="mono">${esc(a.sku)}</span><span class="wfs-skurow-tot mono">${a.units.toLocaleString()} units</span></div>
      <div class="wfs-skurow-s">${a.count} shipment${a.count === 1 ? '' : 's'} · last ${retDateUS(a.lastAt.slice(0, 10))}</div>
      ${open ? `<div class="wfs-skurow-hist">${a.lines.map(l => `
        <div class="wfs-hist-line"><span class="mono wfs-hist-d">${retDateUS(l.at.slice(0, 10))}</span><span class="wfs-hist-st">${esc(l.station)}</span><span class="mono wfs-hist-n">×${l.qty}</span></div>`).join('')}</div>` : ''}
    </div>`;
    }).join('');
}

async function renderWfsPast() {
  const shipments = await api.wfsList();
  wfsPastByKey = new Map(shipments.map(s => [String(s.key || s.id), s]));
  $('wfsPastCtl').hidden = shipments.length === 0;
  $('wfsViewDate').classList.toggle('is-on', wfsPastView === 'date');
  $('wfsViewSku').classList.toggle('is-on', wfsPastView === 'sku');
  if (shipments.length === 0) { $('wfsPast').innerHTML = '<p class="dlg-note">No shipments logged yet.</p>'; return; }
  const q = wfsPastQ.trim().toLowerCase();
  const rows = shipments.filter(s => wfsCardMatch(s, q));
  if (!rows.length) { $('wfsPast').innerHTML = `<p class="dlg-note">No shipment matches “${esc(wfsPastQ.trim())}”.</p>`; return; }
  if (wfsPastView === 'sku') { $('wfsPast').innerHTML = wfsSkuRollup(rows); return; }
  const months = new Map(); // YYYY-MM -> its shipments, order preserved (newest first)
  for (const s of rows) {
    const k = wfsMoKey(s.created_at);
    if (!months.has(k)) months.set(k, []);
    months.get(k).push(s);
  }
  wfsMoKeys = [...months.keys()];
  $('wfsPast').innerHTML = wfsMoKeys.map((k, idx) => {
    const group = months.get(k);
    const units = group.reduce((a, s) => a + s.items.reduce((x, i) => x + (Number(i.qty) || 0), 0), 0);
    const open = !!q // a filter opens every month it matched
      || (wfsMoTouched ? wfsMoOpen.has(k) : idx === 0)
      || group.some(s => String(s.key || s.id) === wfsEditKey); // never fold an open edit away
    return `
      <div class="wfs-mo ${open ? '' : 'is-closed'}" data-mo="${esc(k)}" title="${open ? 'Fold' : 'Open'} ${esc(wfsMoLabel(k))}">
        <span class="wfs-mo-chev">▾</span><b>${esc(wfsMoLabel(k))}</b>
        <span class="wfs-mo-tot mono">${group.length} shipment${group.length === 1 ? '' : 's'} · ${units.toLocaleString()} units</span>
      </div>
      ${open ? group.map(wfsDateCard).join('') : ''}`;
  }).join('');
}

$('wfsViewDate').addEventListener('click', () => {
  wfsPastView = 'date';
  try { localStorage.setItem('wfsPastView', 'date'); } catch { /* per-view nicety only */ }
  renderWfsPast();
});
$('wfsViewSku').addEventListener('click', () => {
  wfsPastView = 'sku';
  try { localStorage.setItem('wfsPastView', 'sku'); } catch { /* per-view nicety only */ }
  renderWfsPast();
});
$('wfsPastQ').addEventListener('input', () => { wfsPastQ = $('wfsPastQ').value; renderWfsPast(); });

// one delegated handler drives the month bands, the SKU rollups and the
// correction forms inside the panel
$('wfsPast').addEventListener('click', async (e) => {
  const mo = e.target.closest('.wfs-mo');
  if (mo) {
    const k = mo.dataset.mo;
    if (!wfsMoTouched) {
      // the first hand toggle takes over from "newest month open": seed the
      // set with the month that was open by default, so it stays as seen —
      // clicking that open newest month instead folds it (set stays empty)
      wfsMoTouched = true;
      if (wfsMoKeys[0] && wfsMoKeys[0] !== k) { wfsMoOpen.add(wfsMoKeys[0]); wfsMoOpen.add(k); }
    } else if (wfsMoOpen.has(k)) wfsMoOpen.delete(k);
    else wfsMoOpen.add(k);
    renderWfsPast();
    return;
  }
  const roll = e.target.closest('.wfs-skurow');
  if (roll) {
    const up = roll.dataset.rollup;
    if (wfsSkuOpen.has(up)) wfsSkuOpen.delete(up); else wfsSkuOpen.add(up);
    renderWfsPast();
    return;
  }
  const card = e.target.closest('.wfs-card');
  if (!card) return;
  const key = card.dataset.wfskey;
  if (e.target.closest('.wfs-card-edit')) {
    wfsEditKey = key;
    renderWfsPast();
    return;
  }
  if (e.target.closest('.wfs-ecard-cancel')) {
    wfsEditKey = null;
    renderWfsPast();
    return;
  }
  if (e.target.closest('.wfs-ecard-add')) {
    const add = card.querySelector('.wfs-ecard-add');
    add.insertAdjacentHTML('beforebegin', `
    <div class="wfs-ecard-line" data-ch="" data-gtin="" data-sku0="">
      <input class="wfs-ecard-sku mono" value="" placeholder="SKU" spellcheck="false" />
      <input class="wfs-ecard-qty mono" type="number" min="1" step="1" value="" />
      <button type="button" class="wfs-ecard-x" title="Remove this line — its units go back on the warehouse when you save">✕</button>
    </div>`);
    card.querySelector('.wfs-ecard-line:last-of-type input').focus();
    return;
  }
  if (e.target.closest('.wfs-ecard-x')) {
    const row = e.target.closest('.wfs-ecard-line');
    if (card.querySelectorAll('.wfs-ecard-line').length > 1) row.remove();
    else { row.querySelector('.wfs-ecard-sku').value = ''; row.querySelector('.wfs-ecard-qty').value = ''; }
    return;
  }
  const err = card.querySelector('.wfs-ecard-err');
  const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } };
  if (e.target.closest('.wfs-ecard-del')) {
    const prev = wfsPastByKey.get(key);
    const units = prev ? prev.items.reduce((a, i) => a + (Number(i.qty) || 0), 0) : 0;
    if (!confirm(`Delete this shipment?\n${units} unit${units === 1 ? '' : 's'} go back on the warehouse count in Linnworks.${prev && /^Walmart /.test(prev.note || '') ? '\n\nThis only clears the log — the Walmart inbound order itself is cancelled from Send to WFS.' : ''}`)) return;
    const btn = card.querySelector('.wfs-ecard-del');
    btn.disabled = true;
    const res = await api.wfsDelete(key);
    btn.disabled = false;
    if (!res.ok) { fail(res.error || 'Could not delete.'); return; }
    wfsEditKey = null;
    toast(`Shipment deleted — ${units} unit${units === 1 ? '' : 's'} back on the warehouse`);
    await renderWfsPast();
    loadStock();
    return;
  }
  if (e.target.closest('.wfs-ecard-save')) {
    const items = [...card.querySelectorAll('.wfs-ecard-line')].map(l => {
      const sku = l.querySelector('.wfs-ecard-sku').value.trim();
      const same = sku.toUpperCase() === String(l.dataset.sku0 || '').toUpperCase();
      return {
        sku,
        qty: Number(l.querySelector('.wfs-ecard-qty').value),
        // the channel SKU and GTIN belong to the ORIGINAL item: a corrected
        // SKU drops them rather than carry the wrong listing's identifiers
        channelSku: same ? (l.dataset.ch || '') : '',
        gtin: same ? (l.dataset.gtin || '') : '',
      };
    }).filter(i => i.sku || i.qty);
    if (!items.length) { fail('Keep at least one line — or use Delete.'); return; }
    if (items.some(i => !i.sku || !Number.isInteger(i.qty) || i.qty <= 0)) { fail('Every line needs a SKU and a whole-number quantity.'); return; }
    // canonicalize casing so a hand-typed fix hits the real item (same
    // guard as the send form: only when an inventory cache has loaded)
    if (stockCache || recvBySku) {
      for (const i of items) {
        const known = wfsFindSku(i.sku);
        if (known) i.sku = known.sku;
        else { fail(`Unknown SKU: ${i.sku}`); return; }
      }
    }
    const btn = card.querySelector('.wfs-ecard-save');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    const res = await api.wfsUpdate(key, card.querySelector('.wfs-ecard-note').value.trim(), items);
    btn.disabled = false;
    btn.textContent = 'Save fix';
    if (!res.ok) { fail(res.error || 'Could not save.'); return; }
    wfsEditKey = null;
    toast(res.adjusted ? 'Fixed — the warehouse moved by the difference' : 'Fixed — no stock change needed');
    await renderWfsPast();
    loadStock();
  }
});

// (WFS Shipments opens from the Stock page's Actions menu — see stockActionsDlg)
$('wfsAddLine').addEventListener('click', () => { wfsAddLine(); $('wfsLines').lastElementChild.querySelector('input').focus(); });
$('wfsClose').addEventListener('click', () => $('wfsDialog').close());

/* ---------- Send to WFS from a Stock row (owner 2026-11-07) ----------
   The Walmart spark in a row's hover tray opens one wide popup (approved
   mock-up variants/wfs-send-from-stock.html). Left: the item's stock
   (Warehouse › Inbound › At WFS, then its WFS sales) and its previous WFS
   shipments, read from Walmart. Right: Send to WFS — which Walmart listing
   (always asked, even with one), convert it when it isn't on WFS, then the
   shipment, created at Walmart after a confirm; the units come off the
   warehouse the way WFS Shipments always did. */
// var, not let: renderStock (earlier in the file) may run before this line
var WX = null; // eslint-disable-line no-var
var wxConvs = null; // eslint-disable-line no-var -- { at, list }: open conversions, for the rows' tags
const wxMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const wxDay = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${wxMonths[Number(m[2]) - 1]} ${Number(m[3])}` : ''; };
const wxYmd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const wxAgo = (ts) => { const d = Math.floor((Date.now() - ts) / 86400000); return d < 1 ? 'today' : d === 1 ? '1 day' : `${d} days`; };
const wxItem = (sku) => (stockCache && stockCache.items.find(i => i.sku === sku)) || null;
function wxLevels(it) {
  const wfs = stockWfsLocation();
  const home = it && stockCache ? it.levels.find(l => l.locationId === stockCache.locationId) : null;
  const at = it && wfs ? it.levels.find(l => l.locationId === wfs.id) : null;
  return { home: home ? Number(home.stockLevel) || 0 : 0, wfs: at ? Number(at.stockLevel) || 0 : 0 };
}
const wxListing = () => (WX && WX.info && WX.info.listings.find(l => l.sku === WX.pick)) || null;
const wxInbound = () => (WX && WX.info ? WX.info.shipments : [])
  .filter(s => !/closed|cancel/i.test(s.status))
  .reduce((a, s) => a + s.lines.reduce((b, l) => b + Math.max(0, (Number(l.expected) || 0) - (Number(l.received) || 0)), 0), 0);
// four weeks at the listing's WFS pace, less what's there and on the way,
// in whole boxes, never more than the shelf holds
function wxSuggest() {
  const l = wxListing();
  const per = Math.max(1, WX.perBox);
  const home = wxLevels(wxItem(WX.sku)).home;
  let n = per;
  if (l && l.sold30 > 0) n = Math.ceil(Math.max(per, l.sold30 / 30 * 28 - l.atWfs - wxInbound()) / per) * per;
  return Math.max(per, Math.min(n, Math.floor(home / per) * per || per));
}

async function wxLoadConversions(force) {
  if (!wxConvs) wxConvs = { at: 0, list: [] };
  if (!force && Date.now() - wxConvs.at < 5 * 60000) return;
  wxConvs.at = Date.now();
  try {
    const r = await api.wfsxConversions();
    if (r && r.ok) {
      wxConvs.list = r.list || [];
      if (activePage === 'stock' && stockCache && !stockLoading) renderStock();
    }
  } catch { /* the tags are a nicety */ }
}
// a row's tag: a conversion still waiting on Walmart, or one it refused
function wxRowTag(sku) {
  const c = wxConvs && wxConvs.list.find(x => String(x.sku).toUpperCase() === String(sku).toUpperCase());
  if (!c) return '';
  return c.status === 'REJECTED'
    ? `<span class="wfsx-rowtag is-bad" data-wfsxtag="${esc(sku)}" title="${esc((c.errors || []).join(' · ') || 'Walmart refused the conversion')}">WFS refused</span>`
    : `<span class="wfsx-rowtag" data-wfsxtag="${esc(sku)}" title="${esc(c.channelSku)}: waiting on Walmart since ${new Date(c.at).toLocaleDateString()}">Converting · ${esc(wxAgo(c.at))}</span>`;
}

async function openWfsx(sku, sid, anchor) {
  const it = wxItem(sku);
  WX = { sku, sid, anchor, title: it ? it.title || '' : '', image: it ? it.image || '' : '', barcode: it ? it.barcode || '' : '',
    info: null, err: '', pick: '', step: 'pick', perBox: 10, units: 0, arrive: wxYmd(new Date(Date.now() + 10 * 86400000)),
    prep: '', box: { l: '', w: '', h: '', lb: '' }, its: false, packSaved: false,
    busy: false, confirm: false, result: null, facts: null, form: null, conv: null, polls: 0, msg: '' };
  wxRender();
  const dlg = $('wfsxDialog');
  if (!dlg.open) dlg.showModal();
  wxPlace();
  await wxLoadInfo();
}
async function wxLoadInfo(again) {
  const me = WX;
  if (!me) return;
  let res;
  try { res = await api.wfsxInfo(me.sku, me.sid); } catch (e) { res = { ok: false, error: e.message }; }
  if (WX !== me) return;
  if (!res || !res.ok) { me.err = (res && res.error) || 'Could not read this item.'; wxRender(); return; }
  me.info = res;
  if (!again) {
    const firstWfs = res.listings.find(l => l.onWfs) || res.listings[0];
    me.pick = firstWfs ? firstWfs.sku : '';
    // the last shipment of this model: its boxes, prep and ITS choice
    const pk = res.pack;
    if (pk) {
      if (Number(pk.perBox) > 0) me.perBox = Number(pk.perBox);
      me.box = { l: pk.l ?? '', w: pk.w ?? '', h: pk.h ?? '', lb: pk.lb ?? '' };
      me.prep = pk.prep || '';
      me.packSaved = [pk.l, pk.w, pk.h, pk.lb].every(v => Number(v) > 0);
    }
    me.its = !!res.its;
    me.units = wxSuggest();
  }
  wxRender();
  wxPlace();
  // older shipments' listings are read in the background: look again
  if (res.unknown && (me.polls = (me.polls || 0) + 1) <= 4) setTimeout(() => { if (WX === me) wxLoadInfo(true); }, 7000);
}
function wxPlace() {
  const dlg = $('wfsxDialog');
  if (!dlg.open || !WX) return;
  const w = Math.min(960, window.innerWidth - 16);
  dlg.style.width = `${w}px`;
  const a = WX.anchor && WX.anchor.isConnected ? WX.anchor.getBoundingClientRect() : null;
  const left = a ? Math.max(8, Math.min(a.left + a.width / 2 + 34 - w, window.innerWidth - w - 8)) : Math.max(8, (window.innerWidth - w) / 2);
  const h = dlg.offsetHeight;
  let top = a ? a.bottom + 10 : 60;
  if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - h - 8);
  dlg.style.left = `${Math.round(left)}px`;
  dlg.style.top = `${Math.round(top)}px`;
  // the caret points at the spark when the popup hangs right under it
  const caret = a && top === a.bottom + 10 ? Math.round(a.left + a.width / 2 - left - 6) : -100;
  dlg.style.setProperty('--wx-caret', `${caret}px`);
}

/* the left side: the item, what's in stock, previous shipments */
function wxChip(s) {
  const exp = s.lines.reduce((a, l) => a + (Number(l.expected) || 0), 0);
  const got = s.lines.reduce((a, l) => a + (Number(l.received) || 0), 0);
  if (/cancel/i.test(s.status)) return '<span class="wfsx-chip is-grey">Cancelled</span>';
  if (/closed/i.test(s.status)) return exp > got ? `<span class="wfsx-chip is-red">${exp - got} short</span>` : '<span class="wfsx-chip is-ok">Received</span>';
  return `<span class="wfsx-chip is-wait">${esc(s.status || 'Open')}${s.eta && !/receiv/i.test(s.status) ? ` · ${esc(wxDay(s.eta))}` : ''}</span>`;
}
function wxLeft() {
  const it = wxItem(WX.sku);
  const lv = wxLevels(it);
  const info = WX.info;
  const sold = info && info.sold != null ? info.sold : null;
  const multi = info && new Set(info.shipments.flatMap(s => s.lines.map(l => l.sku.toUpperCase()))).size > 1;
  let list;
  if (!info) list = WX.err ? '' : '<div class="wfsx-wait"><span class="spinner" aria-label="Loading"></span></div>';
  else {
    const convs = info.listings.filter(l => l.conversion).map(l => `
      <button class="wfsx-conv${l.conversion.status === 'REJECTED' ? ' is-bad' : ''}" data-wxconv="${esc(l.sku)}">
        <span class="wfsx-dot"></span><span>${l.conversion.status === 'REJECTED' ? 'WFS refused' : 'Converting'} <span class="mono">${esc(l.sku)}</span></span>
        <span class="wfsx-chip ${l.conversion.status === 'REJECTED' ? 'is-red' : 'is-warn'}">${l.conversion.status === 'REJECTED' ? 'See why' : esc(wxAgo(l.conversion.at))}</span><span class="wfsx-chev">›</span></button>`).join('');
    const sent = info.shipments.reduce((a, s) => a + s.lines.reduce((b, l) => b + (Number(l.expected) || 0), 0), 0);
    const got = info.shipments.reduce((a, s) => a + s.lines.reduce((b, l) => b + (Number(l.received) || 0), 0), 0);
    // the 5 newest, the rest behind a link (owner 2026-11-07: "it is a lot,
    // make a cut off")
    const shown = WX.allShips ? info.shipments : info.shipments.slice(0, 5);
    const more = info.shipments.length - shown.length;
    list = `${convs}${info.shipments.length ? `
      <div class="wfsx-lh"><span>Shipment</span><span>Received</span><span>Status</span></div>
      ${shown.map(s => {
        const exp = s.lines.reduce((a, l) => a + (Number(l.expected) || 0), 0);
        const rec = s.lines.reduce((a, l) => a + (Number(l.received) || 0), 0);
        const open = !/closed|cancel/i.test(s.status);
        return `<div class="wfsx-row" title="${esc(`${s.id}${s.shipTo ? ` · ${s.shipTo}` : ''}`)}">
          <div><div class="wfsx-rd">${esc(wxDay(s.created) || '—')}${s.carrier ? `<span>${esc(s.carrier)}</span>` : ''}</div>
            <div class="wfsx-rc">${multi ? esc(s.lines.map(l => l.sku).join(', ')) : esc(s.shipTo || s.id)}</div></div>
          <div class="wfsx-rn">${open && !rec ? '—' : rec}<em> / ${exp}</em></div>${wxChip(s)}</div>`;
      }).join('')}
      ${more > 0 ? `<button class="wfsx-morebtn" data-wx="allShips">Show all ${info.shipments.length} shipments</button>`
        : WX.allShips && info.shipments.length > 5 ? '<button class="wfsx-morebtn" data-wx="allShips">Show fewer</button>' : ''}
      <div class="wfsx-lf">${info.shipments.length} shipment${info.shipments.length === 1 ? '' : 's'} · ${sent} sent · ${got} received${!multi && info.shipments[0] ? ` · into <span class="mono">${esc(info.shipments[0].lines[0].sku)}</span>` : ''}</div>`
      : `<div class="wfsx-empty">${info.listings.length ? 'No WFS shipments for this item yet.' : 'No Walmart listing is linked to this item.'}</div>`}
      ${info.unknown ? `<p class="wfsx-note">Reading ${info.unknown} older shipment${info.unknown === 1 ? '' : 's'} from Walmart…</p>` : ''}
      ${info.plansError ? `<p class="wfsx-note">Walmart's shipments: ${esc(info.plansError)}</p>` : ''}`;
  }
  return `<div class="wfsx-head">
      <div class="wfsx-img">${WX.image ? `<img src="${esc(WX.image)}" alt="" />` : ''}</div>
      <div class="wfsx-id"><div class="wfsx-sku mono">${esc(WX.sku)}</div><div class="wfsx-title">${esc(WX.title)}</div></div>
    </div>
    <div class="wfsx-strip">
      <div class="wfsx-cell"><span>Warehouse</span><b>${lv.home.toLocaleString()}</b></div><i class="wfsx-ar">›</i>
      <div class="wfsx-cell is-in"><span>Inbound</span><b>${info ? wxInbound() : '—'}</b></div><i class="wfsx-ar">›</i>
      <div class="wfsx-cell"><span>At WFS</span><b>${lv.wfs.toLocaleString()}</b></div>
      <div class="wfsx-cell is-sold"${sold == null ? ' title="Fills in once the Overview has read the last 30 days of sales"' : ''}><span>Sold at WFS</span><b>${sold == null ? '—' : sold}</b><small>${sold == null ? '30 days' : `30 days · ${(sold / 30).toFixed(1)}/day`}</small></div>
    </div>
    <div class="wfsx-lt"><b>Previous shipments</b></div>
    <div class="wfsx-list">${list}</div>`;
}

/* the right side: Send to WFS */
// Seller Center's shipping plan, step for step (owner 2026-11-07: "I want
// the same exact thing from Walmart on here"): Items, Packing,
// Distribution, Shipping, Review. Convert shows while the picked listing
// isn't on WFS, and stays in the bar once this popup converted it.
function wxStepList() {
  const l = wxListing();
  const conv = (l && !l.onWfs && !WX.result) || WX.converted;
  return [['pick', 'Listing'], ...(conv ? [['convert', 'Convert']] : []), ['pack', 'Packing'], ['dist', 'Distribution'], ['carrier', 'Shipping'], ['review', 'Review']];
}
function wxSteps(name) {
  const steps = wxStepList();
  const i = Math.max(0, steps.findIndex(s => s[0] === (name === 'pending' ? 'convert' : name)));
  return `<div class="wfsx-prog n${steps.length}">${steps.map((_, k) => `<i class="${k <= i ? 'is-on' : ''}"></i>`).join('')}</div>
    <div class="wfsx-progl n${steps.length}">${steps.map(([, t], k) => k === i ? `<b>${t}</b>` : `<span>${t}</span>`).join('')}</div>`;
}
function wxRight() {
  const head = `<div class="wfsx-rh">${ICONS.spark}<span>Send to WFS</span><button class="dlg-x" data-wx="close" title="Close" aria-label="Close">✕</button></div>`;
  if (WX.err) return `${head}<div class="wfsx-body"><p class="wfsx-msg is-bad">${esc(WX.err)}</p></div>`;
  if (!WX.info) return `${head}<div class="wfsx-body"><div class="wfsx-wait"><span class="spinner" aria-label="Loading"></span></div></div>`;
  if (!WX.info.listings.length) return `${head}<div class="wfsx-body"><p class="wfsx-msg">Link a Walmart listing to this item first (Stock › Actions › Mappings), then it can go to WFS.</p></div>`;
  return head + ({ pick: wxPick, convert: wxConvert, pending: wxPending, pack: wxPack, dist: wxDist, carrier: wxCarrier, review: wxReview })[WX.step]();
}
function wxCardMeta(l) {
  if (l.onWfs) return `<b>${l.atWfs}</b> at WFS${l.sold30 != null ? ` · <b>${l.sold30}</b> sold in 30 days` : ''}`;
  return `Shipped by you${l.sold30 ? ` · <b>${l.sold30}</b> sold at WFS` : ''}`;
}
function wxPick() {
  const ls = WX.info.listings;
  const l = wxListing();
  const alt = ls.find(x => x.onWfs && x.sku !== WX.pick);
  const status = (x) => x.conversion
    ? `<span class="wfsx-st is-warn">${x.conversion.status === 'REJECTED' ? 'Refused' : `Converting · ${esc(wxAgo(x.conversion.at))}`}</span>`
    : x.onWfs ? '<span class="wfsx-st is-ok">On WFS</span>' : '<span class="wfsx-st is-warn">Not on WFS</span>';
  let action;
  if (l && l.conversion) action = '<button class="btn btn-primary" data-wx="status">See status</button>';
  else if (l && !l.onWfs) action = '<button class="btn btn-primary" data-wx="convert">Convert to WFS</button>';
  else action = '<button class="btn btn-primary" data-wx="next">Continue</button>';
  return `${wxSteps('pick')}<div class="wfsx-body">
    <div class="wfsx-q"><b>${ls.length === 1 ? 'Walmart listing' : 'Which Walmart listing?'}</b><span>${ls.length} linked in Linnworks</span></div>
    ${ls.map(x => `<button class="wfsx-opt${x.sku === WX.pick ? ' is-on' : ''}" data-wxpick="${esc(x.sku)}">
        <span class="wfsx-ck">${ICONS.checkSmall}</span>
        <span class="wfsx-om"><span class="wfsx-os mono">${esc(x.sku)}</span><span class="wfsx-meta">${wxCardMeta(x)}</span></span>${status(x)}
      </button>${x.sku === WX.pick && !x.onWfs && !x.conversion ? `<div class="wfsx-warn">Walmart won't take stock for this listing until it's converted to WFS.${alt ? ` <button class="wfsx-link" data-wxpick="${esc(alt.sku)}">Use ${esc(alt.sku)} instead</button>` : ''}</div>` : ''}`).join('')}
    ${ls.length === 1 ? '<p class="wfsx-hint">The only Walmart listing linked to this item. Check it\'s the right one.</p>' : ''}
  </div>
  <div class="wfsx-foot"><button class="btn btn-ghost" data-wx="close">Cancel</button><span class="wfsx-grow"></span>${action}</div>`;
}

function wxField(label, inner) { return `<label class="wfsx-f"><span class="wfsx-fl">${label}</span><span class="wfsx-fv">${inner}</span></label>`; }
function wxConvert() {
  const f = WX.form;
  if (!f) return `${wxSteps(WX.step)}<div class="wfsx-body"><div class="wfsx-wait"><span class="spinner" aria-label="Loading"></span></div></div>`;
  const opts = (list, cur) => list.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const num = (k, unit, w) => `<span class="wfsx-ig"><input class="mono wfsx-n${w ? ` ${w}` : ''}" data-wxf="${k}" value="${esc(f[k] == null ? '' : f[k])}" inputmode="decimal" />${unit ? `<span>${unit}</span>` : ''}</span>`;
  const text = (k, ph) => `<input class="wfsx-in" data-wxf="${k}" value="${esc(f[k] || '')}" placeholder="${esc(ph || '')}" />`;
  const li = f.battery === 'lithium-ion';
  const c = WX.conv;
  const track = c ? `<div class="wfsx-track">
      <span class="wfsx-tk is-done"><i>${ICONS.checkSmall}</i>Sent</span><span class="wfsx-tl is-done"></span>
      <span class="wfsx-tk ${c.status === 'APPROVED' ? 'is-done' : c.status === 'REJECTED' ? 'is-bad' : 'is-now'}"><i>${c.status === 'APPROVED' ? ICONS.checkSmall : ''}</i>${c.status === 'REJECTED' ? 'Refused' : 'Walmart reviewing'}</span><span class="wfsx-tl${c.status === 'APPROVED' ? ' is-done' : ''}"></span>
      <span class="wfsx-tk${c.status === 'APPROVED' ? ' is-done' : ''}"><i>${c.status === 'APPROVED' ? ICONS.checkSmall : ''}</i>Approved</span></div>
    ${c.status === 'REJECTED' ? `<p class="wfsx-msg is-bad">${esc((c.errors || []).join(' · ') || 'Walmart refused it.')}</p>` : ''}
    ${c.status === 'APPROVED' ? '<label class="wfsx-todo"><input type="checkbox" /><span><b>Then in Linnworks:</b> tick Ignore on this listing\'s link, so Linnworks stops overwriting its WFS count.</span></label>' : ''}
    ${c.status !== 'APPROVED' && c.status !== 'REJECTED' && WX.polls > 12 ? '<p class="wfsx-hint">Walmart is still reviewing. You can close this; the app keeps checking and the row shows a Converting tag.</p>' : ''}` : '';
  const sent = c && c.status !== 'REJECTED';
  return `${wxSteps(WX.step)}<div class="wfsx-body">
    <div class="wfsx-ct">Convert <span class="mono">${esc(WX.pick)}</span> to WFS${f.prefilled ? '<span class="wfsx-tag">Pre-filled</span>' : ''}</div>
    <fieldset class="wfsx-fs"${sent ? ' disabled' : ''}>
      ${wxField('Size, boxed', `<span class="wfsx-ig">${['length', 'width', 'height'].map((k, i) => `${i ? '<span class="wfsx-x">×</span>' : ''}<input class="mono wfsx-n" data-wxf="${k}" value="${esc(f[k] == null ? '' : f[k])}" inputmode="decimal" />`).join('')}<span>in</span></span>`)}
      ${wxField('Weight', num('weight', 'lb'))}
      ${wxField('Battery', `<span class="wfsx-seg"><button type="button" class="${li ? '' : 'is-on'}" data-wxbat="none">None</button><button type="button" class="${li ? 'is-on' : ''}" data-wxbat="lithium-ion">Lithium-ion, in device</button></span>`)}
      ${li ? `${wxField('Battery', `${num('wh', 'Wh', 'w4')}${num('batteryGrams', 'g', 'w4')}${num('cells', 'cells', 'w3')}`)}
        ${wxField('Battery model', text('batteryModel', 'e.g. EB-BX216ABY'))}
        ${wxField('Safety data sheet', text('sdsUrl', 'https://… (SDS or battery spec PDF)'))}` : ''}
      ${wxField('Made in', `<select class="wfsx-in" data-wxf="origin">${opts(WX.facts.origins, f.origin)}</select>`)}
      <details class="wfsx-more"${f.needMore ? ' open' : ''}><summary>Listing details from Walmart</summary>
        ${wxField('Product type', `<select class="wfsx-in" data-wxf="productType">${opts(WX.facts.productTypes.includes(f.productType) ? WX.facts.productTypes : [f.productType, ...WX.facts.productTypes].filter(Boolean), f.productType)}</select>`)}
        ${wxField('Condition', `<select class="wfsx-in" data-wxf="condition">${opts(WX.facts.conditions, f.condition)}</select>`)}
        ${wxField('Product name', text('productName'))}
        ${wxField('Brand', text('brand'))}
        ${wxField('Main image link', text('imageUrl', 'https://…'))}
        ${wxField('Price', num('price', '$', 'w5'))}
        ${wxField('UPC / GTIN', text('gtin'))}
      </details>
    </fieldset>
    ${track}
    ${WX.msg ? `<p class="wfsx-msg is-bad">${esc(WX.msg)}</p>` : ''}
  </div>
  <div class="wfsx-foot"><button class="btn btn-ghost" data-wx="back">Back</button><span class="wfsx-grow"></span>
    ${c && c.status === 'APPROVED' ? '<button class="btn btn-primary" data-wx="toShip">Continue</button>'
      : c && c.status === 'REJECTED' ? '<button class="btn btn-primary" data-wx="fix">Fix and resend</button>'
      : `<button class="btn btn-primary" data-wx="sendConvert"${WX.busy || sent ? ' disabled' : ''}>${sent ? 'Waiting for Walmart…' : WX.busy ? 'Sending…' : 'Send to Walmart'}</button>`}</div>`;
}
function wxPending() {
  const l = wxListing();
  const c = l && l.conversion;
  if (!c) { WX.step = 'pick'; return wxPick(); }
  const alt = WX.info.listings.find(x => x.onWfs && x.sku !== WX.pick);
  const bad = c.status === 'REJECTED';
  return `${wxSteps(WX.step)}<div class="wfsx-body">
    <div class="wfsx-ph"><span>${bad ? 'Walmart refused' : 'Converting'} <span class="mono">${esc(l.sku)}</span></span><span class="wfsx-chip ${bad ? 'is-red' : 'is-warn'}" title="Sent ${esc(new Date(c.at).toLocaleString())}">${esc(wxAgo(c.at))}</span></div>
    <div class="wfsx-track">
      <span class="wfsx-tk is-done"><i>${ICONS.checkSmall}</i>Sent</span><span class="wfsx-tl is-done"></span>
      <span class="wfsx-tk ${bad ? 'is-bad' : 'is-now'}"><i></i>${bad ? 'Refused' : 'Reviewing'}</span><span class="wfsx-tl"></span>
      <span class="wfsx-tk"><i></i>Approved</span></div>
    ${bad ? `<p class="wfsx-msg is-bad">${esc((c.errors || []).join(' · ') || 'Walmart refused it.')}</p>` : ''}
    <p class="wfsx-hint">${c.checkedAt ? `Checked ${esc(new Date(c.checkedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}` : 'Not checked yet'}${WX.msg ? ` · ${esc(WX.msg)}` : ''}</p>
  </div>
  <div class="wfsx-foot"><button class="btn btn-ghost" data-wx="back">Back</button><span class="wfsx-grow"></span>
    ${alt ? `<button class="btn btn-ghost" data-wxpick="${esc(alt.sku)}" data-wxgo="ship">Use WFS listing</button>` : ''}
    ${bad ? '<button class="btn btn-primary" data-wx="convert">Fix and resend</button>' : `<button class="btn btn-primary" data-wx="checkNow"${WX.busy ? ' disabled' : ''}>Check now</button>`}</div>`;
}
const WX_PREP = [['', 'None'], ['LABEL', 'Label'], ['BAG', 'Bag'], ['TAPE', 'Tape'], ['WRAP', 'Wrap']];
const wxBoxes = () => (WX.perBox > 0 ? WX.units / WX.perBox : 0);
const wxBoxText = () => {
  const b = WX.box;
  return [b.l, b.w, b.h].every(v => Number(v) > 0) ? `${b.l}×${b.w}×${b.h} in` : '';
};
// what Packing still needs before Distribution
function wxPackProblems() {
  const p = [];
  const n = wxBoxes();
  if (!(WX.units > 0)) p.push('Enter the units to send.');
  else if (!Number.isInteger(n)) p.push(`${WX.units} units don't fill whole boxes of ${WX.perBox}. Use ${Math.floor(WX.units / WX.perBox) * WX.perBox || WX.perBox} or ${Math.ceil(WX.units / WX.perBox) * WX.perBox}.`);
  if (!['l', 'w', 'h'].every(k => Number(WX.box[k]) > 0)) p.push('Enter the box size.');
  if (!(Number(WX.box.lb) > 0)) p.push('Enter what one packed box weighs.');
  else if (Number(WX.box.lb) > 150) p.push('A box can weigh 150 lb at most.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(WX.arrive)) p.push('Pick the day it should arrive at Walmart.');
  return p;
}
// Packing: what goes in, how it's prepped and boxed, and when it lands
function wxPack() {
  const l = wxListing();
  const home = wxLevels(wxItem(WX.sku)).home;
  const boxes = wxBoxes();
  const atW = l ? l.atWfs : 0;
  const dim = (k) => `<input class="mono wfsx-n" data-wxbox="${k}" value="${esc(WX.box[k] ?? '')}" inputmode="decimal" />`;
  return `${wxSteps('pack')}<div class="wfsx-body">
    <div class="wfsx-form">
      <div class="wfsx-fr"><span>Listing</span><span class="wfsx-fvr"><span class="wfsx-st is-ok"></span><span class="mono wfsx-pk">${esc(WX.pick)}</span><button class="wfsx-link" data-wx="back">Change</button></span></div>
      <div class="wfsx-fr"><span>Units</span><span class="wfsx-step"><button type="button" data-wxstep="-1">−</button><input class="mono" data-wxunits value="${WX.units}" inputmode="numeric" /><button type="button" data-wxstep="1">+</button></span></div>
      <div class="wfsx-fr"><span>Item prep</span><span class="wfsx-seg">${WX_PREP.map(([v, t]) => `<button type="button" class="${WX.prep === v ? 'is-on' : ''}" data-wxprep="${v}">${t}</button>`).join('')}</span></div>
      <div class="wfsx-fr"><span>Units per box</span><input class="mono wfsx-sm" data-wxper value="${WX.perBox}" inputmode="numeric" /></div>
      <div class="wfsx-fr"><span>Box size</span><span class="wfsx-ig">${dim('l')}<span class="wfsx-x">×</span>${dim('w')}<span class="wfsx-x">×</span>${dim('h')}<span>in</span></span></div>
      <div class="wfsx-fr"><span>Weight per box</span><span class="wfsx-ig"><input class="mono wfsx-n" data-wxbox="lb" value="${esc(WX.box.lb ?? '')}" inputmode="decimal" /><span>lb</span></span></div>
      <div class="wfsx-fr"><span>Boxes</span><b class="mono${Number.isInteger(boxes) ? '' : ' is-bad'}">${Number.isInteger(boxes) ? boxes : 'not whole'}</b></div>
      <div class="wfsx-fr"><span>Arrive at Walmart by</span><input type="date" class="wfsx-date" data-wxarrive value="${esc(WX.arrive)}" /></div>
    </div>
    <p class="wfsx-hint">${l && l.sold30 > 0 ? 'Started at four weeks of its WFS sales, in whole boxes.' : 'No WFS sales to go by yet.'}${WX.packSaved ? ' Box size and weight are from the last shipment of this model.' : ''}${WX.prep ? ' Walmart charges for item prep.' : ''}</p>
    <div class="wfsx-after"><div class="wfsx-ah">After this shipment</div>
      <div class="wfsx-ar2"><span>Warehouse</span><span class="mono">${home.toLocaleString()}<em>→</em><b>${(home - WX.units).toLocaleString()}</b></span></div>
      <div class="wfsx-ar2"><span>This listing at WFS<small>once received</small></span><span class="mono">${atW}<em>→</em><b>${atW + WX.units}</b></span></div>
    </div>
    ${WX.msg ? `<p class="wfsx-msg is-bad">${esc(WX.msg)}</p>` : ''}
  </div>
  <div class="wfsx-foot"><button class="btn btn-ghost" data-wx="back">Back</button><span class="wfsx-grow"></span>
    <button class="btn btn-primary" data-wx="toDist">Continue</button></div>`;
}
// the order as it stands -> Walmart's preview of both routes (asked again
// only when the packing changed)
function wxOrderPayload() {
  return { sku: WX.sku, channelSku: WX.pick, gtin: WX.barcode, desc: WX.title, qty: WX.units, perBox: WX.perBox, arriveBy: WX.arrive,
    its: WX.its, prep: WX.prep, box: { l: Number(WX.box.l), w: Number(WX.box.w), h: Number(WX.box.h), lb: Number(WX.box.lb) } };
}
async function wxLoadPreview() {
  const me = WX;
  const body = wxOrderPayload();
  const key = JSON.stringify({ ...body, its: 0 });
  if (me.preview && me.previewKey === key && !me.preview.error) return;
  me.previewKey = key;
  me.preview = { loading: true };
  let r;
  try { r = await api.wfsxPreview(body); } catch (e) { r = { ok: false, error: e.message }; }
  if (WX !== me || me.previewKey !== key) return;
  me.preview = r && r.ok ? { its: r.its, self: r.self || [] } : { error: (r && r.error) || 'Walmart did not answer.' };
  if (me.step === 'dist') wxRender();
}
// Distribution: Walmart's two choices, then the shipment is made
function wxDist() {
  const n = wxBoxes();
  const opt = (its, title, lines, tag) => `<button class="wfsx-dopt${WX.its === its ? ' is-on' : ''}" data-wxits="${its ? 1 : 0}">
      <span class="wfsx-ck">${ICONS.checkSmall}</span>
      <span class="wfsx-dm"><b>${title}${tag ? `<span class="wfsx-tag">${tag}</span>` : ''}</b>
        <span class="wfsx-dpic${its ? ' is-its' : ''}" aria-hidden="true">${its ? '<i class="is-you"></i><em></em><i class="is-hub"></i><em class="is-fan"></em><i class="is-fc"></i><i class="is-fc"></i><i class="is-fc"></i>' : '<i class="is-you"></i><em class="is-fan"></em><i class="is-fc"></i><i class="is-fc"></i><i class="is-fc"></i>'}</span>
        ${lines.map(([k, v]) => `<span class="wfsx-dl"><span>${k}</span><span>${v}</span></span>`).join('')}</span></button>`;
  // Walmart's own estimate of both (Fetch Inbound Preview), as Seller
  // Center shows it: how many shipments and where, and the ITS price
  const pv = WX.preview || { loading: true };
  const wait = '<span class="wfsx-dots">…</span>';
  const self = pv.self || [];
  const its = pv.its;
  const fee = its && its.fee != null ? `<b class="mono">${wxMoney(its.fee)}</b>${WX.units > 0 ? `<small>${wxMoney(its.fee / WX.units)}/unit</small>` : ''}` : (pv.loading ? wait : 'per unit');
  const fcs = self.map(x => String(x.to).split(' · ')[0]).filter(Boolean);
  return `${wxSteps('dist')}<div class="wfsx-body">
    <div class="wfsx-q"><b>How should Walmart spread it?</b>${pv.loading ? '<span>Asking Walmart…</span>' : pv.error ? '' : '<span>Walmart’s estimate</span>'}</div>
    <div class="wfsx-dgrid">
      ${opt(false, 'Distribute it yourself', [
        ['Shipments', pv.loading ? wait : self.length ? `${self.length}` : 'one or more'],
        ['Warehouses', pv.loading ? wait : fcs.length ? `<span class="mono" title="${esc(self.map(x => `${x.to}: ${x.units}`).join('\n'))}">${esc(fcs.join(', '))}</span>` : 'Walmart picks'],
        ['Delivery', 'standard 2-day'], ['Fee', 'none']])}
      ${opt(true, 'Inventory Transfer Service', [
        ['Shipments', '1'],
        ['Warehouses', its && its.to ? `up to 10 <small title="${esc(its.to)}">via ${esc(String(its.to).split(' · ')[0])}</small>` : 'up to 10'],
        ['Delivery', 'better next-day'], ['Fee', fee]], 'ITS')}
    </div>
    <p class="wfsx-hint">${pv.error ? `Walmart's estimate: ${esc(pv.error)}` : WX.its ? 'One shipment to Walmart’s transfer station; Walmart moves the units on to its warehouses. The final fee is set when the shipment is created.' : self.length > 1 ? `Walmart splits it into ${self.length} shipments, each with its own boxes and labels.` : 'Walmart may split the order into a shipment per warehouse; each gets its own boxes and labels.'}</p>
    <div class="wfsx-sum">
      <div><span>Units</span><b class="mono">${WX.units}</b></div>
      <div><span>Boxes</span><b class="mono">${Number.isInteger(n) ? n : '—'}</b><small>of ${WX.perBox}</small></div>
      <div><span>Each box</span><b class="mono">${esc(wxBoxText().replace(/ in$/, ''))}</b><small>in · ${esc(String(WX.box.lb))} lb</small></div>
      <div><span>Arrives by</span><b>${esc(wxDay(WX.arrive) || WX.arrive)}</b></div>
    </div>
    ${WX.confirm ? `<p class="wfsx-confirm">This creates the shipment at Walmart${WX.its ? ' with Inventory Transfer Service' : ''} and takes <b>${WX.units}</b> units off the warehouse in Linnworks.</p>` : ''}
    ${WX.msg ? `<p class="wfsx-msg is-bad">${esc(WX.msg)}</p>` : ''}
  </div>
  <div class="wfsx-foot"><button class="btn btn-ghost" data-wx="toPack">Back</button><span class="wfsx-grow"></span>
    <button class="btn btn-primary" data-wx="create"${WX.busy ? ' disabled' : ''}>${WX.busy ? 'Creating at Walmart…' : WX.confirm ? 'Yes, create it' : 'Create shipment'}</button></div>`;
}
/* Shipping and Review: the shipments Walmart made, each booked with
   Walmart's preferred carrier (small parcel, LTL, FTL) or sent with your
   own, the way Seller Center's Shipping, Contact and Review steps go */
const WX_MODES = [
  ['PARCEL', 'Small parcel', 'Up to 150 lb a box'],
  ['LTL', 'LTL', 'Pallets, up to 22,000 lb'],
  ['FTL', 'FTL', 'Full truck, up to 45,000 lb'],
  ['OWN', 'Your own carrier', 'Add the tracking'],
];
const wxShipment = () => (WX.result ? WX.result.shipments[WX.tab] || WX.result.shipments[0] : null);
const wxUnitsOf = (s) => s.items.reduce((a, i) => a + i.qty, 0);
const wxAllBooked = () => WX.result.shipments.every(x => WX.ship && WX.ship[x.id] && WX.ship[x.id].booked);
// the shipment's own state: { mode, boxes: [{ n, l, w, h, lb }], pallets,
// ready, contact, quote, booked, carrier, tracking }
function wxCarrierState(s) {
  WX.ship = WX.ship || {};
  if (!WX.ship[s.id]) {
    const n = Math.max(1, Math.round(wxUnitsOf(s) / WX.perBox));
    const c = (WX.result && WX.result.contact) || {};
    WX.ship[s.id] = {
      mode: 'PARCEL', boxes: [{ n, l: WX.box.l, w: WX.box.w, h: WX.box.h, lb: WX.box.lb }],
      pallets: 1, stackable: true, ready: wxYmd(new Date(Date.now() + 86400000)),
      pl: 48, pw: 40, ph: '', plb: Math.round(n * (Number(WX.box.lb) || 0) + 40) || '', value: '',
      contact: { name: c.name || '', phone: c.phone || '', email: c.email || '' },
      quote: null, booked: null, carrier: 'UPS', tracking: '',
    };
  }
  return WX.ship[s.id];
}
const wxMoney = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : `$${Number(n).toFixed(2)}`);
function wxShipHead(s) {
  const r = WX.result;
  const tabs = r.shipments.length > 1 ? `<div class="wfsx-tabs">${r.shipments.map((x, i) => `<button class="${i === WX.tab ? 'is-on' : ''}" data-wxtab="${i}">Shipment ${i + 1}${WX.ship && WX.ship[x.id] && WX.ship[x.id].booked ? ' ✓' : ''}</button>`).join('')}</div>` : '';
  const boxes = Math.max(1, Math.round(wxUnitsOf(s) / WX.perBox));
  return `${tabs}<div class="wfsx-sc">
      <div class="wfsx-sch"><span>Shipment <b class="mono">${esc(s.id)}</b></span>
        <button class="wfsx-link" data-wxlabels="${esc(s.id)}" data-wxboxes="${boxes}">Case receiving labels</button></div>
      <div class="wfsx-scg">
        <div><span>Ship from</span><b>${esc(r.from || '')}</b></div>
        <div><span>Ship to</span><b>${esc(s.shipTo || '—')}</b><small>${esc(s.address || '')}</small></div>
        <div><span>Units</span><b class="mono">${wxUnitsOf(s)}</b><small>${boxes} box${boxes === 1 ? '' : 'es'}${s.eta ? ` · by ${esc(wxDay(s.eta))}` : ''}</small></div>
      </div></div>`;
}
function wxCarrierFoot(st) {
  if (st.booked) return wxAllBooked() ? '<button class="btn btn-primary" data-wx="close">Done</button>' : '<button class="btn btn-primary" data-wx="nextShipment">Next shipment</button>';
  if (st.mode === 'OWN') return `<button class="btn btn-primary" data-wx="saveTracking"${WX.busy ? ' disabled' : ''}>${WX.busy ? 'Sending…' : 'Send tracking'}</button>`;
  const mode = WX_MODES.find(m => m[0] === st.mode);
  return `<button class="btn btn-primary" data-wx="getQuote"${WX.busy ? ' disabled' : ''}>${WX.busy ? 'Asking Walmart…' : `Get ${esc(mode[1])} quote`}</button>`;
}
function wxCarrier() {
  const s = wxShipment();
  const st = wxCarrierState(s);
  const r = WX.result;
  const pallet = st.mode === 'LTL' || st.mode === 'FTL';
  const inp = (k, v, w) => `<input class="mono wfsx-n${w ? ` ${w}` : ''}" data-wxsf="${k}" value="${esc(v ?? '')}" inputmode="decimal" />`;
  let detail;
  if (st.mode === 'OWN') {
    detail = `<div class="wfsx-form">
      <div class="wfsx-fr"><span>Carrier</span><select class="wfsx-in wfsx-sel" data-wxsf="carrier">${['UPS', 'FedEx', 'USPS', 'DHL', 'Other'].map(c => `<option${c === st.carrier ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="wfsx-fr is-top"><span>Tracking numbers<small>one per box</small></span><textarea class="wfsx-in mono wfsx-ta" data-wxsf="tracking" rows="3" placeholder="1Z…">${esc(st.tracking)}</textarea></div>
    </div>`;
  } else {
    detail = `<div class="wfsx-bt">
      <div class="wfsx-bth"><span>Cases</span><span>Length</span><span>Width</span><span>Height</span><span>Weight</span></div>
      ${st.boxes.map((b, i) => `<div class="wfsx-btr">${inp(`n.${i}`, b.n, 'w3')}<span class="wfsx-ig">${inp(`l.${i}`, b.l, 'w3')}<span>in</span></span><span class="wfsx-ig">${inp(`w.${i}`, b.w, 'w3')}<span>in</span></span><span class="wfsx-ig">${inp(`h.${i}`, b.h, 'w3')}<span>in</span></span><span class="wfsx-ig">${inp(`lb.${i}`, b.lb, 'w3')}<span>lb</span></span></div>`).join('')}
    </div>
    ${pallet ? `<div class="wfsx-form wfsx-mt">
      <div class="wfsx-fr"><span>Pallets</span><span class="wfsx-fvr"><input class="mono wfsx-sm" data-wxsf="pallets" value="${esc(st.pallets)}" inputmode="numeric" />
        <span class="wfsx-seg"><button type="button" class="${st.stackable ? 'is-on' : ''}" data-wxstack="1">Stackable</button><button type="button" class="${st.stackable ? '' : 'is-on'}" data-wxstack="0">Not</button></span></span></div>
      <div class="wfsx-fr"><span>Each pallet</span><span class="wfsx-ig">${inp('pl', st.pl, 'w3')}<span class="wfsx-x">×</span>${inp('pw', st.pw, 'w3')}<span class="wfsx-x">×</span>${inp('ph', st.ph, 'w3')}<span>in</span></span></div>
      <div class="wfsx-fr"><span>Pallet weight<small>boxes and pallet</small></span><span class="wfsx-ig">${inp('plb', st.plb, 'w4')}<span>lb</span></span></div>
      <div class="wfsx-fr"><span>Value of the goods<small>for the carrier's cover</small></span><span class="wfsx-ig"><span class="wfsx-pre">$</span>${inp('value', st.value, 'w5')}</span></div>
      <div class="wfsx-fr"><span>Ready for pickup</span><input type="date" class="wfsx-date" data-wxsf="ready" value="${esc(st.ready)}" /></div>
      <div class="wfsx-fr"><span>Contact</span><span class="wfsx-fvr"><input class="wfsx-in wfsx-c1" data-wxsf="contact.name" value="${esc(st.contact.name)}" placeholder="Name" /><input class="wfsx-in mono wfsx-c2" data-wxsf="contact.phone" value="${esc(st.contact.phone)}" placeholder="Phone" /></span></div>
      <div class="wfsx-fr"><span>Contact email</span><input class="wfsx-in wfsx-c3" data-wxsf="contact.email" value="${esc(st.contact.email)}" placeholder="name@…" /></div>
    </div>` : ''}`;
  }
  const bookedText = st.mode === 'OWN' ? 'Tracking sent to Walmart.' : `Booked with ${esc(st.booked && st.booked.carrier ? st.booked.carrier : 'Walmart’s carrier')}.`;
  return `${wxSteps('carrier')}<div class="wfsx-body">
    <div class="wfsx-ok is-slim">${ICONS.checkSmall}<div><b>Created at Walmart</b><span class="mono">${esc(r.orderId)}${r.its ? ' · ITS' : ''}</span></div></div>
    ${wxShipHead(s)}
    <div class="wfsx-q wfsx-mt"><b>Shipping</b><span>Walmart’s preferred carrier, or your own</span></div>
    <div class="wfsx-modes">${WX_MODES.map(([k, t, d]) => `<button class="wfsx-mode${st.mode === k ? ' is-on' : ''}" data-wxmode="${k}"${st.booked ? ' disabled' : ''}><b>${t}</b><span>${d}</span></button>`).join('')}</div>
    ${st.booked ? `<p class="wfsx-msg">${bookedText}</p>` : detail}
    ${r.warn ? `<p class="wfsx-msg is-bad">${esc(r.warn)}</p>` : ''}
    ${WX.msg ? `<p class="wfsx-msg${WX.msgOk ? '' : ' is-bad'}">${esc(WX.msg)}</p>` : ''}
  </div>
  <div class="wfsx-foot"><button class="btn btn-ghost" data-wx="cancelOrder"${WX.busy || st.booked ? ' disabled' : ''}>${WX.confirm ? 'Yes, cancel the order' : 'Cancel order'}</button><span class="wfsx-grow"></span>
    ${wxCarrierFoot(st)}</div>`;
}
// Review: the quote, then book it (Walmart bills the charge to the seller)
function wxReview() {
  const s = wxShipment();
  const st = wxCarrierState(s);
  const q = st.quote || {};
  const mode = WX_MODES.find(m => m[0] === st.mode);
  const cases = st.boxes.reduce((a, b) => a + (Number(b.n) || 0), 0);
  const lbs = st.boxes.reduce((a, b) => a + (Number(b.n) || 0) * (Number(b.lb) || 0), 0);
  const pallet = st.mode === 'LTL' || st.mode === 'FTL';
  return `${wxSteps('review')}<div class="wfsx-body">
    ${wxShipHead(s)}
    <div class="wfsx-quote">
      <div class="wfsx-qh"><span>${esc(q.carrier || 'Walmart preferred carrier')}<small>${esc(mode[1])}</small></span><b class="mono">${wxMoney(q.total)}</b></div>
      <div class="wfsx-ql"><span>Cases</span><span class="mono">${cases} · ${Math.round(lbs * 10) / 10} lb</span></div>
      ${pallet ? `<div class="wfsx-ql"><span>Pallets</span><span class="mono">${esc(st.pallets)}</span></div><div class="wfsx-ql"><span>Pickup</span><span>${esc(wxDay(st.ready))}${st.contact.name ? ` · ${esc(st.contact.name)}` : ''}</span></div>` : ''}
      ${q.eta ? `<div class="wfsx-ql"><span>Delivers about</span><span>${esc(wxDay(q.eta))}</span></div>` : ''}
      ${q.expires ? `<div class="wfsx-ql"><span>Quote good until</span><span>${esc(wxDay(q.expires))}</span></div>` : ''}
    </div>
    ${st.booked ? `<div class="wfsx-ok wfsx-mt">${ICONS.checkSmall}<div><b>Booked${st.booked.carrier ? ` with ${esc(st.booked.carrier)}` : ''}</b><span>${pallet ? 'Print the bill of lading for the driver; every box keeps its receiving label.' : 'Print the carrier labels and put one on each box, next to its receiving label.'} Walmart lets you cancel within ${pallet ? 'an hour' : '24 hours'}.</span></div></div>`
      : WX.confirm ? `<p class="wfsx-confirm">Book it? Walmart bills <b>${wxMoney(q.total)}</b> to your seller account.</p>` : ''}
    ${WX.msg ? `<p class="wfsx-msg${WX.msgOk ? '' : ' is-bad'}">${esc(WX.msg)}</p>` : ''}
  </div>
  <div class="wfsx-foot">${st.booked ? `<button class="btn btn-ghost" data-wx="cancelBooking"${WX.busy ? ' disabled' : ''}>${WX.confirm ? 'Yes, cancel the booking' : 'Cancel booking'}</button>
      <button class="btn btn-ghost" data-wx="carrierLabels"${WX.busy ? ' disabled' : ''}>${pallet ? 'Bill of lading' : 'Carrier labels'}</button>` : '<button class="btn btn-ghost" data-wx="toCarrier">Back</button>'}<span class="wfsx-grow"></span>
    ${st.booked ? (wxAllBooked() ? '<button class="btn btn-primary" data-wx="close">Done</button>' : '<button class="btn btn-primary" data-wx="nextShipment">Next shipment</button>')
      : `<button class="btn btn-primary" data-wx="book"${WX.busy ? ' disabled' : ''}>${WX.busy ? 'Booking…' : WX.confirm ? `Yes, book for ${wxMoney(q.total)}` : 'Accept and book'}</button>`}</div>`;
}
// the shipment's form -> what main sends to Walmart for a quote
function wxQuotePayload(s, st) {
  return {
    shipmentId: s.id, mode: st.mode, to: s.to || null,
    boxes: st.boxes.map(b => ({ n: Number(b.n), l: Number(b.l), w: Number(b.w), h: Number(b.h), lb: Number(b.lb) })),
    pallets: Number(st.pallets) || 1, stackable: st.stackable, pl: Number(st.pl), pw: Number(st.pw), ph: Number(st.ph), plb: Number(st.plb),
    value: Number(st.value) || 0, ready: st.ready, contact: st.contact,
  };
}

function wxRender() {
  if (!WX) return;
  $('wfsxLeft').innerHTML = wxLeft();
  $('wfsxRight').innerHTML = wxRight();
  wxPlace(); // a taller step (the convert form) re-fits the window
}
async function wxStartConvert() {
  WX.step = 'convert';
  WX.msg = '';
  WX.conv = null;
  wxRender();
  const l = wxListing();
  let res;
  try { res = await api.wfsxFacts(WX.pick, WX.sku); } catch (e) { res = { ok: false, error: e.message }; }
  if (!WX || WX.step !== 'convert') return;
  if (!res || !res.ok) { WX.msg = (res && res.error) || 'Could not read the listing.'; WX.facts = { origins: [], productTypes: [], conditions: [] }; }
  else WX.facts = res;
  const f = (res && res.facts) || {};
  const p = (res && res.prefs) || {};
  WX.form = {
    itemSku: WX.sku, channelSku: l ? l.sku : WX.pick,
    productType: f.productType || p.productType || 'Tablet Computers',
    condition: (WX.facts.conditions || []).includes(f.condition) ? f.condition : (p.condition || 'New'),
    productName: f.productName || WX.title, brand: f.brand || p.brand || '', imageUrl: f.imageUrl || (/^https?:/i.test(WX.image) ? WX.image : ''),
    price: f.price != null ? f.price : '', gtin: f.gtin || WX.barcode,
    length: p.length ?? '', width: p.width ?? '', height: p.height ?? '', weight: p.weight ?? '',
    origin: p.origin || 'CN - China', battery: p.battery || 'lithium-ion',
    wh: p.wh ?? '', batteryGrams: p.batteryGrams ?? '', cells: p.cells ?? 1, batteryModel: p.batteryModel || '', sdsUrl: p.sdsUrl || '',
    prefilled: !!(res && res.prefs),
  };
  WX.form.needMore = !WX.form.brand || !WX.form.imageUrl || !WX.form.productName || WX.form.price === '';
  wxRender();
}
async function wxPollConvert() {
  const me = WX;
  if (!me || !me.conv || me.conv.status === 'APPROVED' || me.conv.status === 'REJECTED') return;
  let r;
  try { r = await api.wfsxConvertCheck(me.conv.feedId); } catch { r = null; }
  if (WX !== me || !me.conv) return;
  if (r && r.ok) me.conv = { ...me.conv, status: r.status, errors: r.errors };
  me.polls += 1;
  if (me.conv.status === 'APPROVED') {
    const l = wxListing();
    if (l) { l.onWfs = true; l.conversion = null; }
    me.converted = true;
    wxLoadConversions(true);
  }
  wxRender();
  // Walmart often answers at once: ask every 5 s for a minute, then leave
  // it to the 15-minute check in the background
  if (me.conv.status !== 'APPROVED' && me.conv.status !== 'REJECTED' && me.polls <= 12) setTimeout(wxPollConvert, 5000);
  else if (me.conv.status === 'REVIEWING' || me.conv.status === 'SENT') wxLoadConversions(true);
}

$('wfsxDialog').addEventListener('click', async (e) => {
  if (!WX) return;
  if (e.target === $('wfsxDialog')) { $('wfsxDialog').close(); return; } // the backdrop
  const pick = e.target.closest('[data-wxpick]');
  if (pick) {
    WX.pick = pick.dataset.wxpick;
    WX.msg = '';
    WX.confirm = false;
    if (pick.dataset.wxgo === 'ship') { WX.units = wxSuggest(); WX.step = 'pack'; } else WX.step = 'pick';
    wxRender();
    return;
  }
  const bat = e.target.closest('[data-wxbat]');
  if (bat && WX.form) { WX.form.battery = bat.dataset.wxbat; wxRender(); return; }
  const tab = e.target.closest('[data-wxtab]');
  if (tab) { WX.tab = Number(tab.dataset.wxtab) || 0; WX.step = 'carrier'; WX.msg = ''; WX.confirm = false; wxRender(); return; }
  const mode = e.target.closest('[data-wxmode]');
  if (mode && WX.result) { const st = wxCarrierState(wxShipment()); st.mode = mode.dataset.wxmode; st.quote = null; WX.msg = ''; wxRender(); return; }
  const stack = e.target.closest('[data-wxstack]');
  if (stack && WX.result) { const st = wxCarrierState(wxShipment()); st.stackable = stack.dataset.wxstack === '1'; st.quote = null; wxRender(); return; }
  const prep = e.target.closest('[data-wxprep]');
  if (prep) { WX.prep = prep.dataset.wxprep; wxRender(); return; }
  const its = e.target.closest('[data-wxits]');
  if (its) { WX.its = its.dataset.wxits === '1'; WX.confirm = false; wxRender(); return; }
  const stepBtn = e.target.closest('[data-wxstep]');
  if (stepBtn) { WX.units = Math.max(WX.perBox, WX.units + Number(stepBtn.dataset.wxstep) * WX.perBox); WX.confirm = false; wxRender(); return; }
  const conv = e.target.closest('[data-wxconv]');
  if (conv) { WX.pick = conv.dataset.wxconv; WX.step = 'pending'; WX.msg = ''; wxRender(); return; }
  const lab = e.target.closest('[data-wxlabels]');
  if (lab) {
    lab.disabled = true;
    const r = await api.wfsxLabels(lab.dataset.wxlabels, Number(lab.dataset.wxboxes) || 1).catch(err => ({ ok: false, error: err.message }));
    lab.disabled = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not send the labels.'; wxRender(); }
    return;
  }
  const btn = e.target.closest('[data-wx]');
  if (!btn) return;
  const act = btn.dataset.wx;
  if (act === 'close') { $('wfsxDialog').close(); return; }
  if (act === 'allShips') { WX.allShips = !WX.allShips; wxRender(); return; }
  if (act === 'next') { WX.units = wxSuggest(); WX.step = 'pack'; WX.confirm = false; WX.msg = ''; wxRender(); return; }
  if (act === 'toDist') {
    const p = wxPackProblems();
    WX.msg = p.join(' ');
    if (!p.length) { WX.step = 'dist'; WX.confirm = false; wxLoadPreview(); }
    wxRender();
    return;
  }
  if (act === 'toPack') { WX.step = 'pack'; WX.confirm = false; WX.msg = ''; wxRender(); return; }
  if (act === 'convert') { await wxStartConvert(); return; }
  if (act === 'fix') { WX.conv = null; WX.msg = ''; wxRender(); return; } // edit the form again, then resend
  if (act === 'status') { WX.step = 'pending'; wxRender(); return; }
  if (act === 'toShip') { WX.units = wxSuggest(); WX.step = 'pack'; WX.confirm = false; wxRender(); return; }
  if (act === 'back') {
    WX.msg = '';
    WX.confirm = false;
    WX.step = 'pick';
    WX.converted = false;
    wxRender();
    return;
  }
  if (act === 'checkNow') {
    const l = wxListing();
    if (!l || !l.conversion) return;
    WX.busy = true; wxRender();
    const r = await api.wfsxConvertCheck(l.conversion.feedId).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    if (r.ok) {
      l.conversion = { ...l.conversion, status: r.status, errors: r.errors, checkedAt: r.checkedAt };
      if (r.status === 'APPROVED') { l.onWfs = true; l.conversion = null; WX.step = 'pick'; }
      WX.msg = r.status === 'APPROVED' ? '' : r.status === 'REJECTED' ? '' : 'still reviewing';
      wxLoadConversions(true);
    } else WX.msg = r.error || 'Walmart did not answer.';
    wxRender();
    return;
  }
  if (act === 'sendConvert') {
    WX.busy = true; WX.msg = ''; wxRender();
    const r = await api.wfsxConvert(WX.form).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not take it.'; wxRender(); return; }
    WX.conv = { feedId: r.feedId, status: r.status, errors: [] };
    WX.polls = 0;
    wxRender();
    if (r.status === 'APPROVED') { const l = wxListing(); if (l) { l.onWfs = true; l.conversion = null; } WX.converted = true; wxRender(); }
    else setTimeout(wxPollConvert, 3000);
    return;
  }
  if (act === 'create') {
    if (!WX.confirm) { WX.confirm = true; WX.msg = ''; wxRender(); return; }
    WX.busy = true; WX.msg = ''; wxRender();
    const r = await api.wfsxCreate(wxOrderPayload())
      .catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    WX.confirm = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not create it.'; wxRender(); return; }
    WX.result = r;
    WX.tab = 0;
    WX.ship = {};
    WX.step = 'carrier';
    wxRender();
    loadStock(); // the warehouse count moved
    setTimeout(() => { if (WX && WX.result) wxLoadInfo(true); }, 4000);
    return;
  }
  if (act === 'toCarrier') { WX.step = 'carrier'; WX.msg = ''; WX.confirm = false; wxRender(); return; }
  if (act === 'nextShipment') {
    const i = WX.result.shipments.findIndex(x => !(WX.ship[x.id] && WX.ship[x.id].booked));
    WX.tab = Math.max(0, i); WX.step = 'carrier'; WX.msg = ''; WX.confirm = false; wxRender();
    return;
  }
  if (act === 'getQuote') {
    const s = wxShipment();
    const st = wxCarrierState(s);
    WX.busy = true; WX.msg = ''; WX.msgOk = false; wxRender();
    const r = await api.wfsxQuote(wxQuotePayload(s, st)).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart gave no quote.'; wxRender(); return; }
    st.quote = r.quote;
    WX.step = 'review';
    WX.confirm = false;
    wxRender();
    return;
  }
  if (act === 'book') {
    if (!WX.confirm) { WX.confirm = true; WX.msg = ''; wxRender(); return; }
    const s = wxShipment();
    const st = wxCarrierState(s);
    WX.busy = true; WX.msg = ''; wxRender();
    const r = await api.wfsxBook({ shipmentId: s.id }).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    WX.confirm = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not book it.'; wxRender(); return; }
    st.booked = { carrier: r.carrier || (st.quote && st.quote.carrier) || '', at: Date.now() };
    wxRender();
    return;
  }
  if (act === 'carrierLabels') {
    const s = wxShipment();
    WX.busy = true; WX.msg = ''; wxRender();
    const r = await api.wfsxCarrierLabels(s.id, wxCarrierState(s).mode).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    if (!r.ok) WX.msg = r.error || 'Walmart did not send the carrier labels.';
    wxRender();
    return;
  }
  if (act === 'cancelBooking') {
    if (!WX.confirm) { WX.confirm = true; wxRender(); return; }
    const s = wxShipment();
    const st = wxCarrierState(s);
    WX.busy = true; WX.msg = ''; wxRender();
    const r = await api.wfsxCancelBooking(s.id, st.mode).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    WX.confirm = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not cancel the booking.'; wxRender(); return; }
    st.booked = null;
    st.quote = null;
    WX.step = 'carrier';
    WX.msg = 'Booking cancelled. Pick another way to ship it.';
    WX.msgOk = true;
    wxRender();
    return;
  }
  if (act === 'saveTracking') {
    const s = wxShipment();
    const st = wxCarrierState(s);
    const numbers = String(st.tracking || '').split(/[\s,]+/).map(x => x.trim()).filter(Boolean);
    if (!numbers.length) { WX.msg = 'Enter the tracking numbers.'; wxRender(); return; }
    WX.busy = true; WX.msg = ''; wxRender();
    const r = await api.wfsxTracking({ shipmentId: s.id, carrier: st.carrier, numbers }).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not take the tracking.'; wxRender(); return; }
    st.booked = { carrier: st.carrier, at: Date.now() };
    wxRender();
    return;
  }
  if (act === 'cancelOrder') {
    if (!WX.confirm) { WX.confirm = true; wxRender(); return; }
    WX.busy = true; wxRender();
    const r = await api.wfsxCancel(WX.result.orderId, WX.sku, WX.units).catch(err => ({ ok: false, error: err.message }));
    WX.busy = false;
    WX.confirm = false;
    if (!r.ok) { WX.msg = r.error || 'Walmart did not cancel it.'; wxRender(); return; }
    toast('Cancelled at Walmart; the units are back on the warehouse.');
    $('wfsxDialog').close();
    loadStock();
    return;
  }
});
$('wfsxDialog').addEventListener('input', (e) => {
  if (!WX) return;
  const t = e.target;
  if (t.dataset.wxf && WX.form) { WX.form[t.dataset.wxf] = t.value; return; }
  if ('wxunits' in t.dataset) { WX.units = Math.max(0, Math.floor(Number(t.value) || 0)); WX.confirm = false; return; }
  if ('wxper' in t.dataset) { WX.perBox = Math.max(1, Math.floor(Number(t.value) || 1)); WX.confirm = false; return; }
  if ('wxarrive' in t.dataset) { WX.arrive = t.value; }
  if (t.dataset.wxbox) { WX.box[t.dataset.wxbox] = t.value.trim(); WX.packSaved = false; }
  if (t.dataset.wxsf && WX.result) {
    const st = wxCarrierState(wxShipment());
    const [k, i] = t.dataset.wxsf.split('.');
    if (k === 'contact') st.contact[i] = t.value;
    else if (i != null && st.boxes[Number(i)]) st.boxes[Number(i)][k] = t.value.trim();
    else st[k] = t.value;
    st.quote = null;
  }
});
// numbers re-render when a field is left (boxes and the after-box follow)
$('wfsxDialog').addEventListener('change', (e) => {
  if (!WX || e.target.dataset.wxf) return;
  if ('wxunits' in e.target.dataset || 'wxper' in e.target.dataset) wxRender();
});
$('wfsxDialog').addEventListener('close', () => { WX = null; });
window.addEventListener('resize', () => wxPlace());

/* ---------- Wholesale invoices (owner 2026-09-30) ---------- */
// Design: variants/wholesale-qb-simple.html. The list opens first; an
// invoice is customer + number + date, lines (SKU, description, qty, rate,
// amount, serial numbers, ✕), note, ship via, totals and the amber box
// saying what leaves the shelf. Only SKU and qty are required. Saving
// deducts Digital World Shop like a WFS shipment; every record rides the
// shared log folder so both desktops see one list.

const WS_SN_ICON = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M32 56v40a8 8 0 0 0 16 0V64h32a8 8 0 0 0 0-16H40a8 8 0 0 0-8 8Zm184-8h-40a8 8 0 0 0 0 16h32v32a8 8 0 0 0 16 0V56a8 8 0 0 0-8-8ZM80 200H48v-32a8 8 0 0 0-16 0v40a8 8 0 0 0 8 8h40a8 8 0 0 0 0-16Zm136-40a8 8 0 0 0-8 8v32h-32a8 8 0 0 0 0 16h40a8 8 0 0 0 8-8v-40a8 8 0 0 0-8-8ZM80 88v80a8 8 0 0 0 16 0V88a8 8 0 0 0-16 0Zm32 0v80a8 8 0 0 0 16 0V88a8 8 0 0 0-16 0Zm32 0v80a8 8 0 0 0 16 0V88a8 8 0 0 0-16 0Zm32 0v80a8 8 0 0 0 16 0V88a8 8 0 0 0-16 0Z"/></svg>';
let wsCustomers = [];
let wsInvoices = [];
let wsSerialCounts = {};
let wsNextNumber = '';
let wsStationName = '';
let wsListQuery = '';
let wsInv = null;   // the open invoice: { gid, prev: saved record | null }
let wsCust = null;  // the picked customer record | null
let wsCustEditing = null; // customer being edited in the inline card | null

const wsMoney = (n) => `$${(Number(n) || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const wsNum = (n) => (Number(n) || 0).toLocaleString('en-US');
const wsLocalDay = (iso) => { const d = iso ? new Date(iso) : new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function wsInvUnits(inv) { return inv.lines.reduce((a, l) => a + l.qty, 0); }
function wsInvTotal(inv) {
  const priced = inv.lines.some(l => l.rate !== null) || inv.shipping > 0;
  return priced ? inv.lines.reduce((a, l) => a + (l.rate === null ? 0 : l.rate * l.qty), 0) + (inv.shipping || 0) : null;
}

/* ---- the list ---- */
async function openWsList() {
  ensureInventory();
  const res = await api.wholesaleList();
  if (!res.ok) { toast(res.error || 'Could not load wholesale invoices'); return; }
  wsInvoices = res.invoices || [];
  wsSerialCounts = res.serialCounts || {};
  wsNextNumber = res.nextNumber || '';
  wsStationName = res.station || '';
  $('wsListSearch').value = wsListQuery;
  renderWsList();
  if (!$('wsListDialog').open) {
    $('wsListDialog').showModal();
    // the search takes focus when there is something to search; otherwise
    // nothing does (showModal would ring the ✕, the only control left)
    if (wsInvoices.length) $('wsListSearch').focus(); else if (document.activeElement) document.activeElement.blur();
  }
}
function renderWsList() {
  const q = wsListQuery.trim().toLowerCase();
  const rows = wsInvoices.filter(inv => !q || [inv.number, inv.customer_name, ...inv.lines.map(l => l.sku)].join(' ').toLowerCase().includes(q));
  $('wsListSearch').closest('.ws-list-search').hidden = !wsInvoices.length; // nothing to search yet
  $('wsNewBtn').hidden = !wsInvoices.length; // the empty state carries its own New invoice
  if (!rows.length) {
    $('wsListBody').innerHTML = wsInvoices.length
      ? `<div class="ws-empty is-search"><div class="ws-empty-h">No invoice matches “${esc(q)}”</div><div class="ws-empty-s">Search looks at the customer, the invoice number and every SKU on it.</div></div>`
      : `<div class="ws-empty">
          <svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M72 104a8 8 0 0 1 8-8h96a8 8 0 0 1 0 16H80a8 8 0 0 1-8-8Zm8 40h96a8 8 0 0 0 0-16H80a8 8 0 0 0 0 16Zm144-96v168a8 8 0 0 1-11.58 7.15L192 212.94l-20.42 10.21a8 8 0 0 1-7.16 0L144 212.94l-20.42 10.21a8 8 0 0 1-7.16 0L96 212.94l-20.42 10.21a8 8 0 0 1-7.16 0L48 212.94l-20.42 10.21A8 8 0 0 1 16 216V48a16 16 0 0 1 16-16h192a16 16 0 0 1 16 16Zm-16 0H32v155.06l12.42-6.21a8 8 0 0 1 7.16 0L72 207.06l20.42-10.21a8 8 0 0 1 7.16 0L120 207.06l20.42-10.21a8 8 0 0 1 7.16 0L168 207.06l20.42-10.21a8 8 0 0 1 7.16 0L208 203.06Z"/></svg>
          <div class="ws-empty-h">No wholesale invoices yet</div>
          <div class="ws-empty-s">An invoice is a customer, the SKUs they took and how many. Saving it takes those units off Digital World Shop and logs them under each SKU's history. Price and shipping are optional.</div>
          <button type="button" class="btn btn-primary" id="wsEmptyNew">＋ New invoice</button>
        </div>`;
    const b = $('wsEmptyNew');
    if (b) b.addEventListener('click', () => openWsInvoice(''));
    return;
  }
  $('wsListBody').innerHTML = `<table class="ws-lt">
    <colgroup><col style="width:116px"><col style="width:72px"><col style="width:210px"><col><col style="width:60px"><col style="width:100px"><col style="width:196px"></colgroup>
    <thead><tr><th>Date</th><th>No.</th><th>Customer</th><th>Items</th><th class="r">Units</th><th class="r">Total</th><th class="r">Action</th></tr></thead>
    <tbody>${rows.map(inv => {
      const tot = wsInvTotal(inv);
      const items = inv.lines.length ? `<span class="mono">${esc(inv.lines[0].sku)}</span> ×${inv.lines[0].qty}${inv.lines.length > 1 ? ` · +${inv.lines.length - 1} more` : ''}` : '';
      const foreign = inv.station && wsStationName && inv.station !== wsStationName;
      return `<tr class="${inv.voided_at ? 'is-void' : ''}" data-gid="${esc(inv.gid)}">
        <td>${retDateUS(inv.day)}</td>
        <td class="ws-no">${inv.number ? esc(inv.number) : '—'}</td>
        <td class="ws-c" title="${esc(inv.customer_name || '')}${foreign ? ` · logged on ${esc(inv.station)}` : ''}">${esc(inv.customer_name || 'no customer')}${inv.voided_at ? '<span class="ws-tag">voided · put back</span>' : ''}${foreign ? `<span class="ws-st">${esc(inv.station)}</span>` : ''}</td>
        <td class="ws-it">${items}</td>
        <td class="r mono">${wsInvUnits(inv)}</td>
        <td class="r ws-amt">${tot === null ? '<span class="sh-dim">—</span>' : wsMoney(tot)}</td>
        <td class="ws-act"><button type="button" data-act="open">${inv.voided_at ? 'View' : 'Edit'}</button><button type="button" data-act="print">Print</button>${inv.voided_at ? '' : '<button type="button" class="is-danger" data-act="void">Void</button>'}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
}
$('wsListSearch').addEventListener('input', () => { wsListQuery = $('wsListSearch').value; renderWsList(); });
$('wsListClose').addEventListener('click', () => $('wsListDialog').close());
$('wsNewBtn').addEventListener('click', () => openWsInvoice(''));
$('wsListBody').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-act]');
  const tr = e.target.closest('tr[data-gid]');
  if (!tr) return;
  const gid = tr.dataset.gid;
  const act = btn ? btn.dataset.act : 'open';
  if (act === 'open') { openWsInvoice(gid); return; }
  if (act === 'print') {
    const r = await api.wholesalePrint(gid);
    if (r.ok) toast(`Saved ${r.path}`); else if (!r.canceled) toast(r.error || 'Could not print');
    return;
  }
  if (act === 'void') {
    const inv = wsInvoices.find(i => i.gid === gid);
    if (!inv || !window.confirm(`Void invoice ${inv.number || ''} for ${inv.customer_name || 'no customer'}?\n${wsInvUnits(inv)} units go back on the shelf. The invoice stays as a record.`)) return;
    btn.disabled = true;
    const r = await api.wholesaleVoid(gid);
    if (!r.ok) { btn.disabled = false; toast(r.error || 'Could not void'); return; }
    toast(`Invoice ${inv.number || ''} voided · ${wsInvUnits(inv)} units back in stock`);
    await openWsList();
    if (stockCache) loadStock();
  }
});
// (Wholesale invoices opens from the Stock page's Actions menu — see stockActionsDlg)

/* ---- customers: combo, inline card, saved with the invoice ---- */
async function wsLoadCustomers() {
  const res = await api.wholesaleCustomers();
  wsCustomers = res.ok ? res.customers : [];
}
function wsCustMatches(q) {
  const k = q.trim().toLowerCase();
  const list = !k ? wsCustomers : wsCustomers.filter(c => [c.name, c.contact, c.email, c.address].join(' ').toLowerCase().includes(k));
  return list.slice(0, 8);
}
let wsCustMatchesNow = [];
let wsCustHl = -1;
function wsCustRender() {
  const input = $('wsCustInput'), list = $('wsCustList');
  const q = input.value.trim();
  wsCustMatchesNow = wsCustMatches(q);
  const exact = wsCustomers.find(c => c.name.toLowerCase() === q.toLowerCase());
  const addNew = q && !exact ? `<button type="button" class="combo-opt combo-addnew" data-i="-1"><span class="mono">+ New customer “${esc(q)}”</span></button>` : '';
  const hl = wsCustHl >= 0 ? wsCustHl : (wsCustMatchesNow.length ? 0 : -1);
  const opts = wsCustMatchesNow.map((c, i) => `<button type="button" class="combo-opt ${i === hl ? 'is-hl' : ''}" data-i="${i}"><b>${esc(c.name)}</b><small>${esc([c.contact, c.address, c.email].filter(Boolean).join(' · ') || 'no details yet')}</small></button>`).join('');
  if (!addNew && !opts) { list.hidden = true; return; }
  // a typed name with no saved match: Enter means "new customer"
  list.innerHTML = (hl === -1 && addNew ? addNew.replace('combo-opt combo-addnew', 'combo-opt combo-addnew is-hl') : addNew) + opts;
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
}
function wsCustClose() { $('wsCustList').hidden = true; $('wsCustInput').setAttribute('aria-expanded', 'false'); wsCustHl = -1; }
function wsCustPick(c) {
  wsCust = c;
  $('wsCustInput').value = c.name;
  wsCustClose();
  wsCustShow();
}
function wsCustShow() {
  const who = $('wsCustWho');
  if (!wsCust) { who.hidden = true; who.innerHTML = ''; return; }
  const bits = [wsCust.contact, wsCust.address, wsCust.email ? `<span class="mono">${esc(wsCust.email)}</span>` : '', wsCust.phone ? `<span class="mono">${esc(wsCust.phone)}</span>` : ''].filter(Boolean);
  who.innerHTML = `${bits.length ? bits.map(b => b.startsWith('<span') ? b : esc(b)).join(' · ') : '<span class="sh-dim">no details yet</span>'}<button type="button" id="wsCustEdit">edit</button>`;
  who.hidden = false;
  $('wsCustEdit').addEventListener('click', () => wsCustCardOpen(wsCust));
}
function wsCustCardOpen(c) {
  wsCustEditing = c || null;
  $('wsCustNewLbl').textContent = c ? `Edit ${c.name}` : `New customer — ${$('wsCustInput').value.trim()}`;
  $('wsCContact').value = c ? c.contact || '' : '';
  $('wsCPhone').value = c ? c.phone || '' : '';
  $('wsCEmail').value = c ? c.email || '' : '';
  $('wsCAddress').value = c ? c.address || '' : '';
  $('wsCustNew').hidden = false;
  $('wsCContact').focus();
}
function wsCustCardClose() { $('wsCustNew').hidden = true; wsCustEditing = null; }
async function wsCustCardSave() {
  const name = $('wsCustInput').value.trim();
  if (!name) { $('wsCustInput').focus(); return; }
  const r = await api.wholesaleCustomerSave({ gid: wsCustEditing ? wsCustEditing.gid : '', name, contact: $('wsCContact').value.trim(), phone: $('wsCPhone').value.trim(), email: $('wsCEmail').value.trim(), address: $('wsCAddress').value.trim() });
  if (!r.ok) { toast(r.error || 'Could not save the customer'); return; }
  await wsLoadCustomers();
  wsCustCardClose();
  wsCustPick(r.customer);
  toast(`${r.customer.name} saved`);
}
$('wsCustInput').addEventListener('input', () => {
  // typing past a picked name un-picks it; the exact name re-picks
  const v = $('wsCustInput').value.trim();
  wsCust = wsCustomers.find(c => c.name.toLowerCase() === v.toLowerCase()) || null;
  wsCustShow();
  wsCustHl = -1; // render picks the first match
  wsCustRender();
});
$('wsCustInput').addEventListener('focus', () => { wsCustRender(); });
$('wsCustInput').addEventListener('blur', () => setTimeout(wsCustClose, 150));
$('wsCustInput').addEventListener('keydown', (e) => {
  const list = $('wsCustList');
  const opts = [...list.querySelectorAll('.combo-opt')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (list.hidden) { wsCustRender(); return; }
    if (!opts.length) return;
    const cur = opts.findIndex(o => o.classList.contains('is-hl'));
    const next = (cur + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, i) => o.classList.toggle('is-hl', i === next));
    wsCustHl = Number(opts[next].dataset.i);
    return;
  }
  if (e.key === 'Escape') { wsCustClose(); return; }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const hl = opts.find(o => o.classList.contains('is-hl')) || opts[0];
  if (!list.hidden && hl) { wsCustChoose(hl); return; }
  if (wsCust) { wsCustClose(); $('wsNumber').focus(); }
});
function wsCustChoose(opt) {
  const i = Number(opt.dataset.i);
  if (i < 0) { wsCust = null; wsCustClose(); wsCustShow(); wsCustCardOpen(null); return; }
  if (wsCustMatchesNow[i]) wsCustPick(wsCustMatchesNow[i]);
}
$('wsCustList').addEventListener('mousedown', (e) => {
  const opt = e.target.closest('.combo-opt');
  if (!opt) return;
  e.preventDefault();
  wsCustChoose(opt);
});
$('wsCustNewCancel').addEventListener('click', wsCustCardClose);
$('wsCustNewSave').addEventListener('click', wsCustCardSave);
for (const id of ['wsCContact', 'wsCPhone', 'wsCEmail', 'wsCAddress']) {
  $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); wsCustCardSave(); } });
}

/* ---- the invoice ---- */
async function openWsInvoice(gid) {
  ensureInventory();
  await wsLoadCustomers();
  let inv = null;
  wsCust = null;
  if (gid) {
    const r = await api.wholesaleGet(gid);
    if (!r.ok) { toast(r.error || 'Could not open the invoice'); return; }
    inv = r.invoice;
    Object.assign(wsSerialCounts, r.serialCounts || {});
    wsCust = r.customer || null;
  }
  wsInv = { gid: inv ? inv.gid : `${wsStationName || 'LOCAL'}:${crypto.randomUUID()}`, prev: inv };
  const ro = !!(inv && inv.voided_at);
  $('wsTitleNo').textContent = [inv && inv.number ? `#${inv.number}` : '', ro ? 'voided' : ''].filter(Boolean).join(' · ');
  $('wsNumber').value = inv ? inv.number : wsNextNumber;
  $('wsDate').value = wsLocalDay(inv ? inv.created_at : '');
  $('wsCustInput').value = inv ? inv.customer_name : '';
  wsCustCardClose();
  wsCustShow();
  $('wsLines').innerHTML = '';
  for (const l of inv ? inv.lines : []) wsAddLine(l);
  if (!ro) wsAddLine();
  $('wsNote').value = inv ? inv.note : '';
  $('wsCarrier').value = inv ? inv.carrier : '';
  if ($('wsCarrier').value !== (inv ? inv.carrier : '')) $('wsCarrier').value = inv && inv.carrier ? 'Other' : '';
  $('wsTracking').value = inv ? inv.tracking : '';
  $('wsShipping').value = inv && inv.shipping ? inv.shipping.toFixed(2) : '';
  $('wsResult').textContent = '';
  $('wsResult').className = 'dlg-note test-result ws-result';
  for (const el of $('wsDialog').querySelectorAll('input, textarea, select, .ws-x, #wsAddLine, #wsScanBtn')) el.disabled = ro;
  $('wsDate').disabled = ro || !!inv; // the date is when the stock left; it stays
  $('wsSave').hidden = ro;
  $('wsCancel').textContent = ro ? 'Close' : 'Cancel';
  wsRecalc();
  $('wsDialog').showModal();
  if (!ro) (inv ? $('wsLines').querySelector('.ws-line:last-child .ws-sku') : $('wsCustInput')).focus();
}

function wsLineHtml() {
  return `<tr class="ws-line">
    <td><div class="ws-combo"><input type="text" class="wsi-cell ws-sku mono" placeholder="SKU" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-label="SKU" /><div class="combo-list" hidden></div></div></td>
    <td><input type="text" class="wsi-cell ws-title" maxlength="300" autocomplete="off" aria-label="Description" /></td>
    <td><input type="number" class="wsi-cell ws-qty mono r" min="1" step="1" placeholder="1" aria-label="Qty" /></td>
    <td><input type="text" class="wsi-cell ws-rate mono r" inputmode="decimal" maxlength="12" aria-label="Rate" /></td>
    <td class="r ws-amt is-empty">—</td>
    <td class="r"><button type="button" class="ws-sn" title="Serial numbers">${WS_SN_ICON}<span class="n"></span></button></td>
    <td class="r"><button type="button" class="ws-x" title="Remove line">✕</button></td>
  </tr>`;
}
function wsAddLine(l) {
  $('wsLines').insertAdjacentHTML('beforeend', wsLineHtml());
  const row = $('wsLines').lastElementChild;
  const sku = row.querySelector('.ws-sku'), title = row.querySelector('.ws-title'), qty = row.querySelector('.ws-qty'), rate = row.querySelector('.ws-rate');
  if (l) { sku.value = l.sku; title.value = l.title || ''; qty.value = l.qty; rate.value = l.rate === null || l.rate === undefined ? '' : Number(l.rate).toFixed(2); }
  makeCombo(sku, row.querySelector('.combo-list'), (item) => {
    sku.value = item.sku;
    if (!title.value.trim()) title.value = item.title || '';
    if (!qty.value) qty.value = 1;
    wsRecalc();
    wsGrow();
    qty.focus(); qty.select();
  });
  sku.addEventListener('change', () => {
    // a typed-in-full SKU fills the title too
    const it = wfsFindSku(sku.value);
    if (it && !title.value.trim()) title.value = it.title || '';
    wsRecalc();
    wsGrow();
  });
  sku.addEventListener('input', wsRecalc);
  qty.addEventListener('input', wsRecalc);
  rate.addEventListener('input', wsRecalc);
  qty.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); rate.focus(); rate.select(); } });
  rate.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    wsGrow();
    const next = row.nextElementSibling;
    if (next) next.querySelector('.ws-sku').focus();
  });
  rate.addEventListener('blur', () => { const n = Number(rate.value); if (rate.value.trim() && Number.isFinite(n)) rate.value = n.toFixed(2); wsRecalc(); });
  row.querySelector('.ws-x').addEventListener('click', () => {
    row.remove();
    if (!$('wsLines').children.length) wsAddLine();
    wsRecalc();
  });
  row.querySelector('.ws-sn').addEventListener('click', () => openWsSerials(row));
  return row;
}
function wsGrow() {
  const last = $('wsLines').lastElementChild;
  if (last && last.querySelector('.ws-sku').value.trim()) wsAddLine();
}
function wsLinesData() {
  return [...$('wsLines').querySelectorAll('.ws-line')].map(r => ({
    sku: r.querySelector('.ws-sku').value.trim().toUpperCase(),
    title: r.querySelector('.ws-title').value.trim(),
    qty: Math.round(Number(r.querySelector('.ws-qty').value) || 0) || (r.querySelector('.ws-sku').value.trim() ? 1 : 0),
    rate: r.querySelector('.ws-rate').value.trim() === '' || !Number.isFinite(Number(r.querySelector('.ws-rate').value)) ? null : Math.round(Number(r.querySelector('.ws-rate').value) * 100) / 100,
  })).filter(l => l.sku && l.qty > 0);
}
// the shelf count at the primary location, from the loaded inventory
function wsLevelOf(sku) {
  const it = wfsFindSku(sku);
  if (!it || !Array.isArray(it.levels)) return null;
  const lid = (state && state.locations && state.locations.primaryId) || recvLocationId;
  const lv = it.levels.find(l => l.locationId === lid) || it.levels[0];
  return lv ? Number(lv.stockLevel) || 0 : null;
}
function wsRecalc() {
  let units = 0, goods = 0;
  for (const r of $('wsLines').querySelectorAll('.ws-line')) {
    const sku = r.querySelector('.ws-sku').value.trim().toUpperCase();
    const q = Math.round(Number(r.querySelector('.ws-qty').value) || 0) || (sku ? 1 : 0);
    const rateRaw = r.querySelector('.ws-rate').value.trim();
    const rate = rateRaw === '' || !Number.isFinite(Number(rateRaw)) ? null : Number(rateRaw);
    const amt = r.querySelector('.ws-amt');
    if (sku && rate !== null) { amt.textContent = wsMoney(rate * q).slice(1); amt.classList.remove('is-empty'); goods += rate * q; }
    else { amt.textContent = '—'; amt.classList.add('is-empty'); }
    if (sku) units += q;
    // the serial icon: green with a count once any are logged, amber while short
    const btn = r.querySelector('.ws-sn');
    const n = wsInv ? (wsSerialCounts[`${wsInv.gid}|${sku}`] || 0) : 0;
    btn.querySelector('.n').textContent = n ? String(n) : '';
    btn.classList.toggle('has', n > 0 && n >= q);
    btn.classList.toggle('short', n > 0 && n < q);
    btn.title = sku ? `Serial numbers · ${n} of ${q}` : 'Serial numbers — pick a SKU first';
  }
  const ship = Number($('wsShipping').value) || 0;
  $('wsUnits').textContent = wsNum(units);
  $('wsGoods').textContent = wsMoney(goods);
  $('wsTotal').textContent = wsMoney(goods + ship);
  // what leaves the shelf: per SKU, the change against what a previous save already took
  const prevBy = new Map();
  for (const l of wsInv && wsInv.prev ? wsInv.prev.lines : []) prevBy.set(l.sku, (prevBy.get(l.sku) || 0) + l.qty);
  const by = new Map();
  for (const l of wsLinesData()) by.set(l.sku, (by.get(l.sku) || 0) + l.qty);
  const rows = [];
  let out = 0;
  for (const [sku, q] of by) {
    const d = q - (prevBy.get(sku) || 0);
    if (!d) continue;
    out += d;
    const now = wsLevelOf(sku);
    rows.push(`<div class="ws-lv"><span>${esc(sku)}</span><span class="n">${d > 0 ? '−' : '+'}${Math.abs(d)}</span><span class="d">${now === null ? '' : `${wsNum(now)} → ${wsNum(now - d)}`}</span></div>`);
  }
  for (const [sku, q] of prevBy) if (!by.has(sku)) { out -= q; const now = wsLevelOf(sku); rows.push(`<div class="ws-lv"><span>${esc(sku)}</span><span class="n">+${q}</span><span class="d">${now === null ? '' : `${wsNum(now)} → ${wsNum(now + q)}`}</span></div>`); }
  $('wsLeaving').innerHTML = rows.length
    ? `<div class="ws-lv-h">${wsInv && wsInv.prev ? 'Change on save' : 'Leaving Digital World Shop on save'} · <b>${out > 0 ? `${out} units` : `${-out} back`}</b></div>${rows.join('')}`
    : '';
}
$('wsShipping').addEventListener('input', wsRecalc);
$('wsShipping').addEventListener('blur', () => { const n = Number($('wsShipping').value); $('wsShipping').value = $('wsShipping').value.trim() && Number.isFinite(n) && n > 0 ? n.toFixed(2) : ''; wsRecalc(); });
$('wsAddLine').addEventListener('click', () => { const last = $('wsLines').lastElementChild; if (!last || last.querySelector('.ws-sku').value.trim()) wsAddLine(); $('wsLines').lastElementChild.querySelector('.ws-sku').focus(); });
$('wsScanBtn').addEventListener('click', () => { wsGrow(); $('wsLines').lastElementChild.querySelector('.ws-sku').focus(); });

// wsiSave, not wsSave: the returns worksheet owns wsSave(), and this
// second declaration replaced it for the whole script — Enter and the +
// gutter on a return ran the invoice save instead (owner 2026-10-08:
// "when he enters the PO# it doesn't query the order")
async function wsiSave({ thenPrint = false } = {}) {
  if (!wsInv) return;
  const res = $('wsResult');
  const lines = wsLinesData();
  if (!lines.length) { res.textContent = 'Add at least one line with a SKU and a quantity.'; res.classList.add('is-err'); return; }
  const unknown = recvLookup === 'ready' ? lines.filter(l => !wfsFindSku(l.sku)).map(l => l.sku) : [];
  if (unknown.length && !window.confirm(`${unknown.join(', ')} ${unknown.length === 1 ? 'is' : 'are'} not in Linnworks — save anyway? The deduction will fail for unknown SKUs.`)) return;
  // a typed customer that was never picked is saved on the spot, so the
  // name is there next time
  let custName = $('wsCustInput').value.trim();
  if (!wsCust && custName) {
    const r = await api.wholesaleCustomerSave({ name: custName });
    if (r.ok) { wsCust = r.customer; wsCustomers.push(r.customer); }
  }
  if (wsCust) custName = wsCust.name;
  $('wsSave').disabled = true; $('wsPrint').disabled = true;
  res.textContent = 'Saving…'; res.classList.remove('is-err');
  const out = await api.wholesaleSave({
    gid: wsInv.gid, number: $('wsNumber').value.trim(), date: $('wsDate').value ? `${$('wsDate').value}T12:00:00` : '',
    customerGid: wsCust ? wsCust.gid : '', customerName: custName, lines,
    note: $('wsNote').value.trim(), carrier: $('wsCarrier').value, tracking: $('wsTracking').value.trim(), shipping: Number($('wsShipping').value) || 0,
  });
  $('wsSave').disabled = false; $('wsPrint').disabled = false;
  if (!out.ok) { res.textContent = out.error || 'Could not save.'; res.classList.add('is-err'); return; }
  const units = lines.reduce((a, l) => a + l.qty, 0);
  const wasNew = !wsInv.prev;
  wsInv.prev = out.invoice;
  res.textContent = '';
  toast(wasNew ? `Invoice ${out.invoice.number || ''} saved · ${units} units off the shelf` : `Invoice ${out.invoice.number || ''} updated`);
  $('wsDialog').close();
  if ($('wsListDialog').open) openWsList(); else { wsNextNumber = ''; }
  if (stockCache) loadStock(); // the grid's counts moved
  if (thenPrint) {
    const r = await api.wholesalePrint(out.invoice.gid);
    if (r.ok) toast(`Saved ${r.path}`); else if (!r.canceled) toast(r.error || 'Could not print');
  }
}
$('wsSave').addEventListener('click', () => wsiSave());
$('wsPrint').addEventListener('click', async () => {
  if (wsInv && wsInv.prev && wsInv.prev.voided_at) { const r = await api.wholesalePrint(wsInv.gid); if (r.ok) toast(`Saved ${r.path}`); return; }
  wsiSave({ thenPrint: true });
});
async function wsCancel() {
  if (wsInv && !wsInv.prev) await api.wholesaleDiscardDraft(wsInv.gid); // scanned serials on a never-saved invoice go with it
  $('wsDialog').close();
}
$('wsCancel').addEventListener('click', wsCancel);
$('wsClose').addEventListener('click', wsCancel);
$('wsDialog').addEventListener('cancel', (e) => { e.preventDefault(); wsCancel(); });

/* ---- serial numbers: every scan saved the moment Enter lands ---- */
let wsSn = null; // { row, sku, qty }
let wsSnList = [];
async function openWsSerials(row) {
  const sku = row.querySelector('.ws-sku').value.trim().toUpperCase();
  if (!sku) { toast('Pick a SKU on this line first'); row.querySelector('.ws-sku').focus(); return; }
  const qty = Math.round(Number(row.querySelector('.ws-qty').value) || 0) || 1;
  wsSn = { row, sku, qty, dupSerial: '' };
  $('wsSnSku').textContent = sku;
  $('wsSnInput').value = '';
  $('wsSnHint').textContent = 'scan or type · Enter saves';
  $('wsSnHint').classList.remove('is-dup');
  const r = await api.wholesaleSerials(wsInv.gid, sku);
  wsSnList = r.ok ? r.serials : [];
  renderWsSerials();
  $('wsSnDialog').showModal();
  $('wsSnInput').focus();
}
function renderWsSerials(flash) {
  const inv = wsInv && wsInv.prev;
  $('wsSnSub').innerHTML = `<b>${wsSnList.length} of ${wsSn.qty}</b> logged${inv && inv.number ? ` · invoice #${esc(inv.number)}` : ''}${$('wsCustInput').value.trim() ? ` · ${esc($('wsCustInput').value.trim())}` : ''}`;
  const total = wsSnList.length;
  $('wsSnList').innerHTML = wsSnList.map((x, i) => `<div class="ws-sn-row ${flash && flash.gid === x.gid ? (flash.dup ? 'is-dup' : 'is-new') : ''}" data-gid="${esc(x.gid)}">
      <span class="i">${total - i}</span><span class="v">${esc(x.serial)}</span>
      <span class="t">${flash && flash.gid === x.gid ? (flash.dup ? 'duplicate — not added' : 'saved just now') : fmtTime(x.created_at)}</span>
      <button type="button" class="ws-x" title="Remove this serial">✕</button>
    </div>`).join('');
  $('wsSnFoot').textContent = total ? `${total} saved · saves as you go, close whenever` : 'saves as you go — close whenever';
  $('wsSnExport').disabled = !total;
}
$('wsSnInput').addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter' || !wsSn) return;
  e.preventDefault();
  const v = $('wsSnInput').value.trim();
  if (!v) return;
  const r = await api.wholesaleSerialAdd(wsInv.gid, wsSn.sku, v);
  if (!r.ok) {
    if (r.duplicate) {
      wsSnList = r.serials || wsSnList;
      const dup = wsSnList.find(x => x.serial.toUpperCase() === v.toUpperCase());
      $('wsSnHint').textContent = dup ? `already on line ${wsSnList.length - wsSnList.indexOf(dup)}` : r.error;
      $('wsSnHint').classList.add('is-dup');
      renderWsSerials(dup ? { gid: dup.gid, dup: true } : null);
    } else toast(r.error || 'Could not save the serial');
    $('wsSnInput').select();
    return;
  }
  wsSnList = r.serials;
  $('wsSnHint').textContent = 'scan or type · Enter saves';
  $('wsSnHint').classList.remove('is-dup');
  renderWsSerials({ gid: r.serial.gid });
  $('wsSnInput').value = '';
  wsSerialCounts[`${wsInv.gid}|${wsSn.sku}`] = wsSnList.length;
  wsRecalc();
});
$('wsSnList').addEventListener('click', async (e) => {
  const x = e.target.closest('.ws-x');
  const rowEl = e.target.closest('.ws-sn-row');
  if (!x || !rowEl) return;
  const r = await api.wholesaleSerialDelete(rowEl.dataset.gid);
  if (!r.ok) { toast(r.error || 'Could not remove'); return; }
  wsSnList = r.serials || wsSnList.filter(s => s.gid !== rowEl.dataset.gid);
  renderWsSerials();
  wsSerialCounts[`${wsInv.gid}|${wsSn.sku}`] = wsSnList.length;
  wsRecalc();
  $('wsSnInput').focus();
});
$('wsSnExport').addEventListener('click', async () => {
  const r = await api.wholesaleSerialsCsv(wsInv.gid, wsSn.sku);
  if (r.ok) toast(`${r.count} serial${r.count === 1 ? '' : 's'} → ${r.path}`); else if (!r.canceled) toast(r.error || 'Could not export');
});
function wsSnClose() { $('wsSnDialog').close(); wsRecalc(); }
$('wsSnDone').addEventListener('click', wsSnClose);
$('wsSnClose').addEventListener('click', wsSnClose);
$('wsSnDialog').addEventListener('cancel', (e) => { e.preventDefault(); wsSnClose(); });

$('wfsLines').addEventListener('click', (e) => {
  const rm = e.target.closest('.wfs-remove');
  if (!rm) return;
  rm.closest('.wfs-line').remove();
  if (!$('wfsLines').querySelector('.wfs-line')) wfsAddLine(); // the sheet always has an entry row
  wfsTotals();
});

// typing a full known SKU (without picking from the list) still pre-fills
// the GTIN and grows the sheet, exactly like a pick
$('wfsLines').addEventListener('input', (e) => {
  if (e.target.closest('.wfs-ch')) delete e.target.dataset.auto; // typed by hand: keep it
  const skuInput = e.target.closest('.wfs-sku');
  if (skuInput) {
    wfsChFill(skuInput.closest('.wfs-line'));
    const item = wfsFindSku(skuInput.value);
    if (item) {
      const gtin = skuInput.closest('.wfs-line').querySelector('.wfs-gtin');
      if (!gtin.value.trim()) gtin.value = item.barcode || '';
      wfsGrow();
    }
  }
  wfsTotals();
});

$('wfsSave').addEventListener('click', async () => {
  const out = $('wfsResult');
  out.className = 'dlg-note test-result wfs-result';
  const items = [...$('wfsLines').querySelectorAll('.wfs-line')].map(line => ({
    sku: line.querySelector('.wfs-sku').value.trim(),
    channelSku: line.querySelector('.wfs-ch').value.trim(),
    gtin: line.querySelector('.wfs-gtin').value.trim(),
    qty: Number(line.querySelector('.wfs-qty').value),
  })).filter(i => i.sku || i.gtin || i.qty);
  if (!items.length || items.some(i => !i.sku || !Number.isInteger(i.qty) || i.qty <= 0)) {
    out.textContent = 'Every line needs a SKU and a whole-number quantity.';
    out.classList.add('is-fail');
    return;
  }
  if (stockCache || recvBySku) {
    // canonicalize casing so a hand-typed sku deducts the real item
    const unknown = [];
    for (const i of items) {
      const known = wfsFindSku(i.sku);
      if (known) i.sku = known.sku;
      else unknown.push(i);
    }
    if (unknown.length) {
      out.textContent = `Unknown SKU: ${unknown.map(u => u.sku).join(', ')}`;
      out.classList.add('is-fail');
      return;
    }
  }
  $('wfsSave').disabled = true;
  out.textContent = 'Saving…';
  const res = await api.wfsCreate($('wfsNote').value.trim(), items);
  $('wfsSave').disabled = false;
  if (!res.ok) {
    out.textContent = res.error || 'Failed.';
    out.classList.add('is-fail');
    return;
  }
  out.textContent = 'Saved — stock deducted.';
  out.classList.add('is-ok');
  $('wfsLines').innerHTML = '';
  wfsAddLine();
  wfsTotals();
  $('wfsNote').value = '';
  if (wfsFromOverview) {
    // back to the Overview, where the shipment now shows as Pending
    wfsFromOverview = false;
    $('wfsDialog').close();
    showPage('overview');
    return;
  }
  await renderWfsPast();
  loadStock(); // show the reduced warehouse counts
});

/* ---------- receiving page ---------- */

let recvLines = []; // { sku, title, qty, known }
let recvItems = null; // full inventory list for the combobox
let recvLocationId = ''; // primary location id, for unit counts on the to-do card
let recvBySku = null; // lowercased SKU -> inventory item
let recvByBarcode = null; // lowercased barcode -> inventory item
let recvLookup = 'idle'; // idle | loading | ready | unavailable
let recvPending = null; // { sku, qty } unknown SKU awaiting Add anyway / Discard
let recvPast = []; // past sessions from receiving:list
const recvOpenDays = new Set(); // expanded day groups in Past receipts
let recvTrackingRes = null; // compiled tracking patterns for the loose hint

// SKU lookup reuses the same Linnworks inventory fetch as the Stock page.
async function enterReceiving() {
  $('recvDate').textContent = `${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · auto`;
  renderRecv();
  loadRecvPast();
  $('recvSku').focus();
  if (recvTrackingRes === null) {
    // loose, non-blocking hint on the inbound tracking field
    const cfg = await api.getConfig();
    recvTrackingRes = [];
    for (const p of cfg.trackingPatterns || []) {
      try { recvTrackingRes.push({ carrier: p.carrier, re: new RegExp(p.pattern, 'i') }); } catch { /* bad user regex */ }
    }
  }
  if (recvLookup !== 'ready') {
    recvNote('Loading Linnworks SKUs…');
    const ok = await ensureInventory();
    recvNote(ok ? '' : `SKU lookup unavailable: ${invError}`, ok);
  }
}

// One shared inventory load for every SKU picker (receiving worksheet,
// unmatched-return path, mapping editor). Retries after a failure.
let invLoadPromise = null;
let invError = '';

function ensureInventory() {
  if (recvLookup === 'ready') return Promise.resolve(true);
  if (invLoadPromise) return invLoadPromise;
  recvLookup = 'loading';
  invLoadPromise = (async () => {
    const res = await api.getStock();
    if (res.ok) {
      recvItems = res.items;
      recvLocationId = res.locationId || '';
      recvBySku = new Map(res.items.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map(res.items.filter(i => i.barcode).map(i => [i.barcode.toLowerCase(), i]));
      recvLookup = 'ready';
      invError = '';
      // sheets rendered before the inventory arrived now get their images
      // and the to-do card gets its unit counts
      if (activePage === 'returns') { renderRetLog(); renderRetTodo(); }
      return true;
    }
    recvLookup = 'unavailable';
    invError = res.error || 'could not load inventory';
    invLoadPromise = null; // a later open retries
    return false;
  })();
  return invLoadPromise;
}

// Reusable searchable-SKU combobox (same look/behavior as the receiving
// worksheet's): filters the shared inventory by SKU, title or barcode.
// The worksheet's own instance stays as-is; new pickers attach this.
// Live warehouse availability for one inventory item (null = unknown).
function invAvailAtPrimary(it) {
  const lid = state && state.locations && state.locations.primaryId;
  if (!lid || !Array.isArray(it.levels)) return null;
  const lv = it.levels.find(l => l.locationId === lid);
  return lv ? (lv.available || 0) : 0;
}

// Units of a SKU already promised as the substitute on OTHER unprocessed
// rows. Linnworks cannot reserve a SKU that is not on an order line, so the
// app is the reservation system for pending substitutes.
function subPendingClaims(sku, excludeRowId) {
  const k = String(sku || '').trim().toLowerCase();
  if (!k) return 0;
  let n = 0;
  for (const r of (state && state.rows) || []) {
    if (r.id === excludeRowId || r.status === 'synced') continue;
    if ((r.sub_sku || '').toLowerCase() === k) n += r.sub_qty || 1;
  }
  return n;
}

function makeCombo(input, listEl, onPick, opts) {
  let matches = [];
  let hl = -1;
  const close = () => { listEl.hidden = true; matches = []; hl = -1; };
  const claimsOf = (it) => (opts && opts.claims ? opts.claims(it.sku) : 0);
  // blocked = real stock exists but every unit is already promised to another
  // pending substitution. Genuine zero stock stays pickable (the order simply
  // stays at dropship and the supplier ships the substitute).
  const blockedOf = (it) => {
    const a = invAvailAtPrimary(it);
    return a !== null && a > 0 && claimsOf(it) >= a;
  };
  // combos inside the returns sheets anchor to the viewport: the sheet's
  // scroll container clips absolute children, and toggling its overflow
  // while a list is open made the whole page shift (owner report 2026-08-06)
  const positionList = () => {
    // sheet containers clip absolute dropdowns (overflow:hidden): the
    // returns log, the receive popup's sheet AND the WFS shipment sheet
    // anchor to the viewport
    if (!input.closest('.ret-sheet-scroll') && !input.closest('.rv-sheet') && !input.closest('.wfs-sheet') && !input.closest('.bulk-grid') && !input.closest('.bulk-h-fixwrap') && !input.closest('.ws-lines')) return;
    const r = input.getBoundingClientRect();
    listEl.classList.add('is-fixed');
    listEl.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - 368))}px`;
    listEl.style.minWidth = `${Math.max(260, Math.round(r.width))}px`;
    const below = r.bottom + 4;
    listEl.style.top = `${below + 260 > window.innerHeight ? Math.max(8, r.top - 264) : below}px`;
  };
  // fixed-position lists FOLLOW their input while anything scrolls — the
  // position was computed once at open, so the list stayed put while the
  // row moved (owner 2026-09-21, "I have to scroll down for the bar to
  // match"). Self-cleans once the input leaves the page.
  const follow = () => {
    if (!document.contains(input)) {
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
      return;
    }
    if (!listEl.hidden) positionList();
  };
  window.addEventListener('scroll', follow, true);
  window.addEventListener('resize', follow);
  const render = () => {
    if (recvLookup === 'loading') {
      listEl.innerHTML = '<div class="combo-note">Loading Linnworks SKUs…</div>';
    } else if (!matches.length) {
      // a dead-end search can end in "create it" (owner 2026-09-17) —
      // only where the caller opted in via opts.addNew
      const q = input.value.trim().toUpperCase();
      listEl.innerHTML = `<div class="combo-note">${recvLookup === 'ready' ? 'No SKU or title matches.' : 'SKU list unavailable - type the full SKU.'}</div>`
        + (opts && opts.addNew && q && recvLookup === 'ready'
          ? `<button class="combo-opt combo-addnew"><span class="mono">+ Create ${esc(q)}</span><span class="combo-opt-title">new SKU in Linnworks</span></button>`
          : '');
    } else {
      listEl.innerHTML = matches.map((it, i) => {
        const a = invAvailAtPrimary(it);
        const claimed = claimsOf(it);
        const blocked = blockedOf(it);
        const availTxt = a === null ? '' : `${a} avail${claimed ? ` · ${claimed} promised` : ''}`;
        return `
        <button class="combo-opt ${i === hl ? 'is-hl' : ''} ${blocked ? 'is-blocked' : ''}" data-i="${i}"
                title="${blocked ? 'Every unit is already promised as a substitute on another order — process that one first' : `${esc(it.sku)} — ${esc(it.title)}`}">
          <span class="mono">${esc(it.sku)}</span>
          ${opts && opts.noTitle ? '' : `<span class="combo-opt-title">${esc(it.title || '')}</span>`}
          ${availTxt ? `<span class="combo-avail ${a > 0 && !blocked ? '' : 'is-zero'}">${availTxt}</span>` : ''}
        </button>`;
      }).join('');
    }
    listEl.hidden = false;
    positionList();
    const hlEl = listEl.querySelector('.combo-opt.is-hl');
    if (hlEl) hlEl.scrollIntoView({ block: 'nearest' });
  };
  const open = () => {
    matches = comboFilter(input.value);
    hl = matches.length ? 0 : -1;
    render();
  };
  input.addEventListener('input', open);
  input.addEventListener('focus', () => { if (input.value.trim()) open(); });
  input.addEventListener('blur', () => setTimeout(close, 150));
  input.addEventListener('keydown', (e) => {
    const isOpen = !listEl.hidden;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) { open(); return; }
      if (!matches.length) return;
      hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
      render();
      return;
    }
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const exact = recvLookupExact(input.value.trim());
    if (exact && !blockedOf(exact)) { close(); onPick(exact); return; }
    if (exact) return; // blocked: leave the list open, the tooltip says why
    // grab the match BEFORE close() — close() empties the matches array,
    // so reading it afterwards handed onPick undefined (Enter on a
    // highlighted, non-exact hit crashed every combo)
    if (isOpen && hl >= 0 && matches[hl] && !blockedOf(matches[hl])) { const it = matches[hl]; close(); onPick(it); }
  });
  listEl.addEventListener('mousedown', (e) => {
    const opt = e.target.closest('.combo-opt');
    if (!opt) return;
    e.preventDefault();
    if (opt.classList.contains('combo-addnew')) {
      const q = input.value.trim().toUpperCase();
      close();
      if (opts && opts.addNew && q) opts.addNew(q);
      return;
    }
    const item = matches[Number(opt.dataset.i)];
    if (item && blockedOf(item)) return; // unclickable by design
    close();
    if (item) onPick(item);
  });
  return { close };
}

function recvNote(msg, ok = true) {
  const el = $('recvNote');
  el.textContent = msg;
  el.className = `test-result${msg ? (ok ? ' is-ok' : ' is-fail') : ''}`;
}

function clearRecvWarn() {
  $('recvWarn').hidden = true;
  recvPending = null;
}

function recvLookupExact(value) {
  const key = value.toLowerCase();
  return (recvBySku && recvBySku.get(key)) || (recvByBarcode && recvByBarcode.get(key)) || null;
}

// product image for a SKU from the shared inventory cache ('' = unknown)
function invImg(sku) {
  const it = recvBySku && recvBySku.get(String(sku || '').toLowerCase());
  return it && it.image ? it.image : '';
}

function recvAdd(sku, title, known, qty = 1) {
  const existing = recvLines.find(l => l.sku.toLowerCase() === sku.toLowerCase());
  if (existing) {
    existing.qty += qty;
    if (!existing.title && title) existing.title = title;
  } else {
    recvLines.push({ sku, title: title || '', qty, known: known !== false });
  }
  renderRecv();
}

// live entry row: clear inputs and start the next line
function recvResetEntry() {
  $('recvSku').value = '';
  $('recvQty').value = '';
  closeCombo();
  recvUpdateEntryTitle();
  $('recvSku').focus();
}

// title cell autofills as soon as the typed SKU/barcode resolves
function recvUpdateEntryTitle() {
  const el = $('recvEntryTitle');
  const raw = $('recvSku').value.trim();
  const item = raw ? recvLookupExact(raw) : null;
  if (item) {
    el.textContent = item.title || '—';
    el.classList.add('is-filled');
  } else {
    el.textContent = raw && recvLookup === 'ready' ? 'no exact SKU match yet…' : 'type a SKU, the title autofills…';
    el.classList.remove('is-filled');
  }
}

// Enter in the qty cell commits the line and starts a new entry row.
function recvCommitEntry() {
  clearRecvWarn();
  const raw = $('recvSku').value.trim();
  if (!raw) { $('recvSku').focus(); return; }
  const qtyRaw = $('recvQty').value.trim();
  const qty = qtyRaw === '' ? 1 : Number(qtyRaw); // empty qty = 1, like the placeholder says
  if (!Number.isInteger(qty) || qty < 1) {
    recvNote('Quantity must be a whole number of 1 or more.', false);
    $('recvQty').focus();
    return;
  }
  recvNote('');
  const item = recvLookupExact(raw);
  if (item) {
    recvAdd(item.sku, item.title, true, qty);
    recvResetEntry();
    return;
  }
  if (recvLookup !== 'ready') {
    recvAdd(raw, '', true, qty); // no inventory to check against: accept as typed
    recvResetEntry();
    return;
  }
  recvPending = { sku: raw, qty };
  $('recvWarnText').textContent = `UNKNOWN SKU: ${raw} is not in Linnworks inventory. Not added - check the label, or Add anyway.`;
  $('recvWarn').hidden = false;
}

/* searchable SKU combobox: type to filter the loaded inventory */

let comboMatches = [];
let comboHl = -1;

function comboFilter(q) {
  if (!recvItems) return [];
  q = q.trim().toLowerCase();
  if (!q) return recvItems.slice(0, 50);
  // ranked, closest first (owner 2026-09-21: typing the exact SKU listed it
  // LAST): exact SKU > SKU prefix > SKU contains > separator-blind SKU
  // ("x133 64gb gray" finds SM-X133-64GB-GRAY, owner 2026-09-17) > title/
  // barcode. Shorter SKUs win ties so the plain SKU beats its -CASE cousin.
  const scored = [];
  for (const it of recvItems) {
    const sku = it.sku.toLowerCase();
    let rank;
    if (sku === q) rank = 0;
    else if (sku.startsWith(q)) rank = 1;
    else if (sku.includes(q)) rank = 2;
    else if (skuMatch(it.sku, q)) rank = 3;
    else if ((it.title || '').toLowerCase().includes(q)
      || (it.barcode || '').toLowerCase().includes(q)
      || skuMatch(it.title || '', q)) rank = 4;
    else continue;
    scored.push({ it, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || a.it.sku.length - b.it.sku.length || a.it.sku.localeCompare(b.it.sku));
  return scored.slice(0, 50).map(s => s.it);
}

function openCombo() {
  comboMatches = comboFilter($('recvSku').value);
  comboHl = comboMatches.length ? 0 : -1;
  renderCombo();
}

function closeCombo() {
  $('recvComboList').hidden = true;
  $('recvSku').setAttribute('aria-expanded', 'false');
  comboMatches = [];
  comboHl = -1;
}

function renderCombo() {
  const list = $('recvComboList');
  if (recvLookup === 'loading') {
    list.innerHTML = '<div class="combo-note">Loading Linnworks SKUs…</div>';
  } else if (!comboMatches.length) {
    list.innerHTML = `<div class="combo-note">${recvLookup === 'ready' ? 'No SKU or title matches.' : 'SKU list unavailable - type the full SKU.'}</div>`;
  } else {
    list.innerHTML = comboMatches.map((it, i) => `
      <button class="combo-opt ${i === comboHl ? 'is-hl' : ''}" data-i="${i}" title="${esc(it.sku)} — ${esc(it.title)}">
        <span class="mono">${esc(it.sku)}</span>
        <span class="combo-opt-title">${esc(it.title || '')}</span>
      </button>`).join('');
  }
  list.hidden = false;
  $('recvSku').setAttribute('aria-expanded', 'true');
  const hl = list.querySelector('.combo-opt.is-hl');
  if (hl) hl.scrollIntoView({ block: 'nearest' });
}

function comboPick(item) {
  $('recvSku').value = item.sku;
  closeCombo();
  recvUpdateEntryTitle();
  $('recvQty').focus();
  $('recvQty').select();
}

$('recvSku').addEventListener('input', () => { openCombo(); recvUpdateEntryTitle(); });
$('recvSku').addEventListener('focus', () => { if ($('recvSku').value.trim()) openCombo(); });
$('recvSku').addEventListener('blur', () => setTimeout(closeCombo, 150));

$('recvSku').addEventListener('keydown', (e) => {
  const open = !$('recvComboList').hidden;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!open) { openCombo(); return; }
    if (!comboMatches.length) return;
    comboHl = (comboHl + (e.key === 'ArrowDown' ? 1 : -1) + comboMatches.length) % comboMatches.length;
    renderCombo();
    return;
  }
  if (e.key === 'Escape') { closeCombo(); return; }
  if (e.key === 'Tab' && !e.shiftKey) {
    // Tab moves to the qty cell; a highlighted suggestion is picked on the way
    if (open && comboHl >= 0 && comboMatches[comboHl] && !recvLookupExact($('recvSku').value.trim())) {
      e.preventDefault();
      comboPick(comboMatches[comboHl]);
      return;
    }
    closeCombo();
    return;
  }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const raw = $('recvSku').value.trim();
  if (!raw) return;
  // Enter moves to the qty cell (picking the highlighted suggestion if the
  // typed text is not already an exact SKU/barcode); Enter in qty commits.
  if (!recvLookupExact(raw) && open && comboHl >= 0 && comboMatches[comboHl] && recvLookup === 'ready') {
    comboPick(comboMatches[comboHl]);
    return;
  }
  closeCombo();
  recvUpdateEntryTitle();
  $('recvQty').focus();
  $('recvQty').select();
});

// mousedown (not click) so the option wins over the input's blur handler
$('recvComboList').addEventListener('mousedown', (e) => {
  const opt = e.target.closest('.combo-opt');
  if (!opt) return;
  e.preventDefault();
  comboPick(comboMatches[Number(opt.dataset.i)]);
});

$('recvQty').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  recvCommitEntry();
});

// loose validation hint on the inbound tracking number; never blocks
$('recvTracking').addEventListener('input', () => {
  const v = $('recvTracking').value.trim();
  const hint = $('recvTrackingHint');
  if (!v) { hint.textContent = ''; hint.classList.remove('is-ok'); return; }
  const m = (recvTrackingRes || []).find(p => p.re.test(v));
  hint.textContent = m ? `${m.carrier} format` : 'unrecognized format — saved as typed';
  hint.classList.toggle('is-ok', !!m);
});

function renderRecv() {
  const units = recvLines.reduce((s, l) => s + l.qty, 0);
  $('recvFinish').disabled = recvLines.length === 0;
  $('recvSummary').innerHTML =
    `${recvLines.length} SKU${recvLines.length === 1 ? '' : 's'} · <strong>${units}</strong> unit${units === 1 ? '' : 's'}`;
  $('recvEntryNum').textContent = recvLines.length + 1; // the live entry row is always next
  $('recvBody').innerHTML = recvLines.map((l, idx) => `
    <tr data-idx="${idx}">
      <td class="cell-gutter ${l.known === false ? 'st-failed' : 'st-captured'}" title="${l.known === false ? 'Not in Linnworks inventory' : 'Matched in Linnworks'}">${idx + 1}</td>
      <td class="mono cell-recv-sku">${invImg(l.sku) ? `<img class="sku-thumb" src="${esc(invImg(l.sku))}" loading="lazy" alt="" />` : ''}${esc(l.sku)}${l.known === false ? '<span class="unknown-note">not in Linnworks</span>' : ''}</td>
      <td class="cell-recv-title" title="${esc(l.title)}">${l.title ? esc(l.title) : '<span class="cell-missing">—</span>'}</td>
      <td class="num cell-level"><button class="stock-num-btn recv-qty-btn" data-idx="${idx}" title="Click to edit the quantity">${l.qty}</button></td>
      <td class="cell-actions">
        <span class="row-actions">
          <button class="btn-icon is-danger" data-act="del" data-idx="${idx}" title="Remove line">${ICONS.trash}</button>
        </span>
      </td>
    </tr>`).join('');
}

// inline qty edit, same interaction as the Stock page's level edit
function beginRecvQtyEdit(btn) {
  const idx = Number(btn.dataset.idx);
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '1';
  input.step = '1';
  input.value = recvLines[idx].qty;
  input.className = 'input stock-edit recv-qty-btn';
  let done = false;
  const commit = () => {
    if (done) return;
    done = true;
    const v = Number(input.value);
    if (Number.isInteger(v) && v > 0 && recvLines[idx]) recvLines[idx].qty = v;
    renderRecv();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { done = true; renderRecv(); }
  });
  input.addEventListener('blur', commit);
  btn.replaceWith(input);
  input.focus();
  input.select();
}

$('recvWarnAccept').addEventListener('click', () => {
  if (recvPending) recvAdd(recvPending.sku, '', false, recvPending.qty);
  clearRecvWarn();
  recvResetEntry();
});

$('recvWarnDiscard').addEventListener('click', () => { clearRecvWarn(); recvResetEntry(); });

$('recvBody').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act="del"]');
  if (btn) {
    recvLines.splice(Number(btn.dataset.idx), 1);
    renderRecv();
    return;
  }
  const qtyBtn = e.target.closest('button.recv-qty-btn');
  if (qtyBtn) beginRecvQtyEdit(qtyBtn);
});

$('recvFinish').addEventListener('click', async () => {
  if (!recvLines.length) return;
  clearRecvWarn();
  $('recvFinish').disabled = true;
  recvNote('Saving receipt…');
  const meta = {
    reference: $('recvRef').value.trim(),
    trackingNumber: $('recvTracking').value.trim(),
    notes: $('recvNotes').value.trim(),
  };
  const res = await api.receivingFinish(recvLines.map(({ sku, title, qty }) => ({ sku, title, qty })), meta);
  if (!res.ok) {
    recvNote(res.error || 'Could not save the receipt.', false);
    $('recvFinish').disabled = false;
    return;
  }
  const units = recvLines.reduce((s, l) => s + l.qty, 0);
  recvLines = [];
  $('recvRef').value = '';
  $('recvTracking').value = '';
  $('recvTrackingHint').textContent = '';
  $('recvTrackingHint').classList.remove('is-ok');
  $('recvNotes').value = '';
  renderRecv();
  toast(`Receipt saved: ${res.lines} SKU${res.lines === 1 ? '' : 's'}, ${units} unit${units === 1 ? '' : 's'}`);
  if (!res.webhook) recvNote(`Saved to ${res.path.split(/[\\/]/).pop()}`);
  else if (res.webhook.ok) recvNote('Saved and sent to Make.com');
  else recvNote(`Saved, but the webhook failed: ${res.webhook.error}`, false);
  loadRecvPast(); // the finished receipt appears in Past receipts
  $('recvSku').focus();
});

/* past receipts: read-only history of finished sessions */

const CARET_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z"/></svg>';

async function loadRecvPast() {
  const res = await api.receivingList();
  recvPast = (res && res.sessions) || [];
  renderRecvPast();
}

function recvSessStatus(s) {
  if (s.webhook) {
    return s.webhook.ok
      ? { cls: 'st-synced', label: 'Sent to Make.com', title: '' }
      : { cls: 'st-failed', label: 'Webhook failed', title: s.webhook.error || '' };
  }
  return { cls: 'st-pending', label: 'Saved', title: 'Session file saved; no webhook configured' };
}

function recvSessUnits(s) {
  return s.lines.reduce((a, l) => a + l.qty, 0);
}

function recvDayLabel(key) {
  const d = new Date(`${key}T12:00:00`);
  return Number.isNaN(d.getTime()) ? key : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// one receipt as a mono ledger card: head line + stamp, meta, ruled lines,
// units total, notes footer ("Design B")
function recvReceiptCardHtml(s) {
  const st = recvSessStatus(s);
  const stamp = st.cls === 'st-failed'
    ? { txt: 'WEBHOOK FAILED', cls: 'is-fail' }
    : { txt: 'RECEIVED', cls: '' };
  const head = [s.finishedAt ? fmtTime(s.finishedAt) : '—', s.station || ''].filter(Boolean).join(' · ');
  const meta = [
    s.reference ? `ref ${s.reference}` : '',
    s.trackingNumber ? `trk ${s.trackingNumber}` : '',
  ].filter(Boolean).join(' · ');
  return `
  <div class="recv-card" title="${esc(st.title)}">
    <div class="recv-card-head">
      <span>${esc(head)}</span>
      <span class="recv-stamp ${stamp.cls}">${stamp.txt}</span>
    </div>
    ${meta ? `<div class="recv-card-meta">${esc(meta)}</div>` : ''}
    <div class="recv-card-lines">
      ${s.lines.map(l => `
      <div class="recv-card-line">
        <span class="recv-card-sku" title="${esc(l.title || l.sku)}">${esc(l.sku)}</span>
        <span class="recv-card-qty">×&nbsp;&nbsp;${l.qty}</span>
      </div>`).join('')}
      <div class="recv-card-total">
        <span>${s.lines.length} line${s.lines.length === 1 ? '' : 's'}</span>
        <span>${recvSessUnits(s)} unit${recvSessUnits(s) === 1 ? '' : 's'}</span>
      </div>
    </div>
    ${s.notes ? `<div class="recv-card-note">${esc(s.notes)}</div>` : ''}
  </div>`;
}

function renderRecvPast() {
  const box = $('recvPastBox');
  if (!recvPast.length) {
    box.innerHTML = `
      <div class="recv-past-empty">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M136,80v43.47l36.12,21.67a12,12,0,0,1-12.24,20.58l-42-25.2A12,12,0,0,1,112,130.29V80a12,12,0,0,1,24,0Zm-8-52A100.2,100.2,0,0,0,57.91,57.06L48,66.75V56a12,12,0,0,0-24,0V96a12,12,0,0,0,12,12H76a12,12,0,0,0,0-24H65.16l9.53-9.31A76,76,0,1,1,52,128a12,12,0,0,0-24,0A100,100,0,1,0,128,28Z"/></svg>
        No receipts yet. Finished receipts are saved here for review.
      </div>`;
    return;
  }
  // group by LOCAL day (slicing the ISO string would use UTC and file
  // late-evening receipts under the next day)
  const days = new Map();
  for (const s of recvPast) {
    const d = new Date(s.finishedAt);
    const key = Number.isNaN(d.getTime())
      ? 'unknown'
      : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(s);
  }
  box.innerHTML = [...days.entries()].map(([day, list]) => {
    const open = recvOpenDays.has(day);
    const units = list.reduce((a, s) => a + recvSessUnits(s), 0);
    // aggregated per-SKU preview across the day's receipts
    const totals = new Map();
    for (const s of list) for (const l of s.lines) totals.set(l.sku, (totals.get(l.sku) || 0) + l.qty);
    const parts = [...totals.entries()].slice(0, 3).map(([sku, q]) => `${sku} ×${q}`);
    const preview = parts.join(', ') + (totals.size > 3 ? ' …' : '');
    return `
    <div class="recv-day-row ${open ? 'is-open' : ''}" data-day="${esc(day)}" title="Click to ${open ? 'collapse' : 'expand'} this day">
      <span class="recv-caret">${CARET_ICON}</span>
      <span class="recv-day-label">${esc(recvDayLabel(day))} · ${list.length} receipt${list.length === 1 ? '' : 's'}</span>
      <span class="recv-day-preview" title="${esc(preview)}">${esc(preview)}</span>
      <span class="recv-day-units">${units} units</span>
    </div>
    ${open ? `<div class="recv-cards">${list.map(recvReceiptCardHtml).join('')}</div>` : ''}`;
  }).join('');
}

$('recvPastBox').addEventListener('click', (e) => {
  const day = e.target.closest('.recv-day-row');
  if (day) {
    const key = day.dataset.day;
    if (recvOpenDays.has(key)) recvOpenDays.delete(key);
    else recvOpenDays.add(key);
    renderRecvPast();
  }
});

// seed helper for automated screenshots and tests (used by the e2e suite)
function recvSeed(lines) {
  recvLines = lines.map(l => ({ ...l }));
  recvNote('');
  clearRecvWarn();
  renderRecv();
}

/* ---------- history dialog: the stock history ---------- */

async function openHistory() {
  hs.loaded = false; // re-read on every open (changes since)
  $('historyDialog').classList.add('is-stock');
  $('historyDialog').showModal();
  loadHistoryStock();
}

$('historyBtn').addEventListener('click', () => openHistory());
$('historyClose').addEventListener('click', () => $('historyDialog').close());
$('historyDialog').addEventListener('close', () => focusScan());

/* ---------- debug dialog ---------- */

async function openDebug() {
  const log = await api.getDebugLog();
  $('debugList').innerHTML = log.length === 0
    ? '<p class="dlg-note">Nothing ignored yet.</p>'
    : log.map(x => `
      <div class="debug-item">
        <span class="debug-time">${fmtTime(x.at)}</span>
        <span class="mono">${esc(x.text)}</span>
      </div>`).join('');
  $('debugDialog').showModal();
}

$('debugClose').addEventListener('click', () => $('debugDialog').close());
$('debugDialog').addEventListener('close', () => focusScan());

/* ---------- focus guard ---------- */

// ANY open dialog counts — a hardcoded id list silently missed dialogs
// added later (the receive popup sat UNDER the marketplace pane, 2026-08-07)
function anyDialogOpen() {
  return !!document.querySelector('dialog[open]');
}

function focusScan() {
  if (anyDialogOpen() || activePage !== 'capture') return;
  const inp = activeScanInput();
  if (inp && document.activeElement !== inp) inp.focus();
}

window.addEventListener('click', (e) => {
  if (anyDialogOpen() || activePage !== 'capture') return;
  const tag = e.target.tagName;
  if (['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'A', 'LABEL', 'OPTION'].includes(tag)) return;
  focusScan();
});

// keep the active row's inline input ready for the barcode scanner
setInterval(() => {
  if (!anyDialogOpen() && activePage === 'capture' && document.hasFocus()) {
    const inp = activeScanInput();
    const a = document.activeElement;
    if (inp && a !== inp
      && (!a || (a.tagName !== 'INPUT' && a.tagName !== 'TEXTAREA' && a.tagName !== 'SELECT' && a.tagName !== 'BUTTON'))) {
      inp.focus();
    }
  }
}, 1500);

window.addEventListener('focus', focusScan);

/* ---------- floating tooltip for [data-tip] ---------- */

const floatTip = document.createElement('div');
floatTip.className = 'float-tip';
floatTip.hidden = true;
document.body.appendChild(floatTip);

document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('[data-tip]');
  if (!t) { floatTip.hidden = true; return; }
  floatTip.textContent = t.dataset.tip;
  floatTip.hidden = false;
  const r = t.getBoundingClientRect();
  const half = floatTip.offsetWidth / 2;
  const x = Math.max(half + 8, Math.min(r.left + r.width / 2, window.innerWidth - half - 8));
  floatTip.style.left = `${x}px`;
  floatTip.style.top = `${r.bottom + 6}px`;
});

document.addEventListener('mouseleave', () => { floatTip.hidden = true; });

/* ---------- main-process events ---------- */

api.on('state:changed', (s) => { state = s; render(); if (bReady) applyBrowserPane(); });

api.on('order:detected', ({ row }) => {
  clearWarn();
  toast(`New order: ${row.order_number} (${channelLabel(row.channel)})`);
});

api.on('tracking:detected', ({ row, carrier }) => {
  clearWarn();
  toast(`Tracking added: ${carrier} ${shorten(row.tracking, 20)} → ${row.order_number}`);
});

api.on('tracking:clipped', ({ message }) => {
  pendingConfirm = null;
  showWarn({ reason: message, danger: true, confirmable: false });
});

api.on('order:similar', ({ channel, orderNumber, similar }) => {
  pendingConfirm = { kind: 'order', channel, value: orderNumber };
  showWarn({
    reason: `POSSIBLE COPY MISTAKE: ${orderNumber} looks like a piece of ${similar.order_number} (captured ${fmtTime(similar.created_at)}). Not added. If it really is a different order, Save anyway.`,
    danger: true,
  });
  const card = document.querySelector(`tr[data-id="${similar.id}"]`);
  if (card) card.scrollIntoView({ block: 'center' });
});

api.on('order:duplicate', ({ orderNumber, existing }) => {
  // duplicate order has no save-anyway; use "Scan more" on the existing row instead
  pendingConfirm = null;
  showWarn({
    reason: `DUPLICATE ORDER: ${orderNumber} was already captured at ${fmtTime(existing.created_at)} (${existing.status}). Not added.`,
    danger: true,
    confirmable: false,
  });
  const card = document.querySelector(`tr[data-id="${existing.id}"]`);
  if (card) card.scrollIntoView({ block: 'center' });
});

api.on('sync:progress', (p) => {
  $('syncStatus').textContent = `Syncing ${p.current}/${p.total}: ${p.message}`;
});

api.on('sync:done', (summary) => {
  showSyncResults(summary);
  refresh();
});

api.on('orders:imported', ({ added, removed }) => {
  const parts = [];
  if (added) parts.push(`${added} new order${added === 1 ? '' : 's'} from Linnworks`);
  if (removed) parts.push(`${removed} no longer open (removed)`);
  if (parts.length) toast(parts.join(' · '), 3500);
});

api.on('routing:done', (res) => {
  const parts = [];
  if (res.movedOut) parts.push(`${res.movedOut} order${res.movedOut === 1 ? '' : 's'} → dropship (no stock)`);
  if (res.movedBack) parts.push(`${res.movedBack} back (restocked)`);
  // refusals were previously swallowed: a locked/parked order silently
  // stayed put every pass — say so, it needs a human in Linnworks
  if (res.errors && res.errors.length) parts.push(`${res.errors.length} refused (locked or parked in Linnworks)`);
  if (parts.length) toast(`Stock routing: ${parts.join(', ')}`, 5000);
});

api.on('ui:open-settings', openSettings);
api.on('ui:open-debug', openDebug);
api.on('ui:open-history', openHistory);

/* ---------- boot ---------- */

refresh().then(() => focusScan());
initBrowserPane();

/* ---------- Upload Photos (claim photos) ---------- */
// Opened from the 📷 on a returns-log row: QR popover locked to that PO#, or
// open (type any folder name on the phone) when the row has no PO#. Photos
// land in Documents\Capture Station\claim photos\<PO# or name> (5-day shelf).
// (The generic corner button was retired 2026-08-12 — redundant per owner.)

async function openClaimsPop(po) {
  const pop = $('claimsPop');
  const res = await api.claimsInfo(po || '').catch((err) => ({ ok: false, error: err.message }));
  if (!res || !res.ok) {
    $('claimsErr').textContent = (res && res.error) || 'Could not reach the upload server.';
    $('claimsErr').hidden = false;
    $('claimsQr').removeAttribute('src');
  } else {
    $('claimsErr').hidden = true;
    $('claimsQr').src = res.qr;
  }
  $('claimsSub').innerHTML = po ? `📁 <span class="mono">${esc(po)}</span>` : 'Type a PO# or any folder name on the phone';
  pop.hidden = false;
}

$('claimsFolder').addEventListener('click', () => api.claimsOpenFolder());
$('claimsClose').addEventListener('click', () => { $('claimsPop').hidden = true; });

// click-away closes the popover
document.addEventListener('click', (e) => {
  if ($('claimsPop').hidden) return;
  if (e.target.closest('#claimsPop') || e.target.closest('.ret-log-cam')) return;
  $('claimsPop').hidden = true;
});

api.on('claims:uploaded', ({ po, name, todayCount }) => {
  toast(`Photo saved in ${po}: ${name}`, 3000);
});

/* ---------- stock columns: drag a header to rearrange ---------- */
// HTML5 drag on the th; the resize grip keeps its own mousedown (dragging
// from the grip is suppressed so resizing never turns into a move)
let stockDragKey = null;
$("stockList").addEventListener("dragstart", (e) => {
  const th = e.target.closest("th.sortable");
  // dragstart targets the draggable TH even when the pointer sits on the
  // grip, so asking the event where the drag began never detected a resize:
  // mid-resize the native drag took over, ate the mouseup that saves the
  // width, and could reorder columns by accident. The grip's mousedown sets
  // gripDrag before any dragstart can fire — that is the real signal.
  if (gripDrag || !th || !stockColOrder.includes(th.dataset.sort)) { e.preventDefault(); return; }
  stockDragKey = th.dataset.sort;
  e.dataTransfer.effectAllowed = "move";
  try { e.dataTransfer.setData("text/plain", stockDragKey); } catch { /* some drivers need it */ }
});
$("stockList").addEventListener("dragover", (e) => {
  const th = e.target.closest("th.sortable");
  if (!th || !stockDragKey || !stockColOrder.includes(th.dataset.sort)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  document.querySelectorAll(".stock-table th.col-drop").forEach(x => x.classList.remove("col-drop"));
  if (th.dataset.sort !== stockDragKey) th.classList.add("col-drop");
});
$("stockList").addEventListener("dragleave", (e) => {
  const th = e.target.closest("th.sortable");
  if (th) th.classList.remove("col-drop");
});
$("stockList").addEventListener("drop", (e) => {
  const th = e.target.closest("th.sortable");
  if (!th || !stockDragKey) return;
  e.preventDefault();
  const to = th.dataset.sort;
  if (stockColOrder.includes(to) && to !== stockDragKey) {
    const arr = stockColOrder.filter(k => k !== stockDragKey);
    arr.splice(arr.indexOf(to) + (arr.indexOf(to) < stockColOrder.indexOf(stockDragKey) ? 0 : 1), 0, stockDragKey);
    stockColOrder = arr;
    localStorage.setItem("stockColOrder", JSON.stringify(stockColOrder));
    renderStock();
  }
  stockDragKey = null;
});
$("stockList").addEventListener("dragend", () => {
  stockDragKey = null;
  document.querySelectorAll(".stock-table th.col-drop").forEach(x => x.classList.remove("col-drop"));
});

/* ---------- edit a Linnworks item: SKU and title (stock hover tray pencil) ---------- */
// The title sits beside the SKU (owner 2026-10-22: "change the title for
// it, not just the SKU"); Save writes only what changed.
let rnCtx = null;
function rnItemOf(stockItemId, sku) {
  const all = [...((stockCache && stockCache.items) || []), ...(recvItems || [])];
  return all.find(i => stockItemId && i.stockItemId === stockItemId)
    || all.find(i => String(i.sku).toUpperCase() === String(sku).toUpperCase()) || null;
}
function openRenameDialog(sku, stockItemId) {
  const it = rnItemOf(stockItemId, sku);
  rnCtx = { sku, stockItemId, title: (it && it.title) || '' };
  $("rnOld").textContent = sku;
  $("rnNew").value = sku;
  $("rnTitle").value = rnCtx.title;
  $("rnErr").hidden = true;
  $("renameDialog").showModal();
  $("rnNew").focus();
  $("rnNew").select();
}
$("rnCancel").addEventListener("click", () => $("renameDialog").close());
// delete lives here too (owner 2026-09-16) — it hands off to the existing
// guarded delete dialog, which live-checks linked listings and warns
$("rnDelete").addEventListener("click", () => {
  if (!rnCtx) return;
  const { sku, stockItemId } = rnCtx;
  $("renameDialog").close();
  openStockDelete(sku, stockItemId);
});
$("rnNew").addEventListener("input", () => { $("rnNew").value = $("rnNew").value.toUpperCase(); });
for (const id of ["rnNew", "rnTitle"]) {
  $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("rnSave").click(); } });
}
// local caches follow a title change at once; the grid reloads after
function rnSetLocalTitle(stockItemId, title) {
  for (const it of [...((stockCache && stockCache.items) || []), ...(recvItems || [])]) {
    if (it.stockItemId === stockItemId) it.title = title;
  }
}
$("rnSave").addEventListener("click", async () => {
  if (!rnCtx) return;
  const ctx = rnCtx;
  const next = $("rnNew").value.trim().toUpperCase();
  const title = $("rnTitle").value.replace(/\s+/g, " ").trim();
  const skuChanged = next !== String(ctx.sku).toUpperCase();
  const titleChanged = title !== ctx.title;
  if (!skuChanged && !titleChanged) { $("renameDialog").close(); return; }
  const fail = (msg) => { $("rnErr").textContent = msg; $("rnErr").hidden = false; };
  $("rnSave").disabled = true;
  let newSku = ctx.sku;
  if (skuChanged) {
    const res = await api.stockRenameSku(ctx.stockItemId, ctx.sku, next).catch(err => ({ ok: false, error: err.message }));
    if (!res || !res.ok) { $("rnSave").disabled = false; fail((res && res.error) || "Rename failed."); return; }
    newSku = res.sku;
    // local caches follow immediately; the grid reloads for everything else
    if (stockCache) {
      const it = stockCache.items.find(i => i.sku === ctx.sku);
      if (it) it.sku = newSku;
    }
    if (recvBySku && recvBySku.has(ctx.sku.toLowerCase())) {
      const it = recvBySku.get(ctx.sku.toLowerCase());
      recvBySku.delete(ctx.sku.toLowerCase());
      it.sku = newSku;
      recvBySku.set(newSku.toLowerCase(), it);
    }
    const oldSku = ctx.sku;
    const sid = ctx.stockItemId;
    pushUndo(`rename ${newSku} back to ${oldSku}`, async () => {
      const r = await api.stockRenameSku(sid, newSku, oldSku);
      if (!r || !r.ok) throw new Error((r && r.error) || 'Rename back failed');
      loadStock();
    });
  }
  if (titleChanged) {
    const res = await api.stockSetTitle(ctx.stockItemId, title).catch(err => ({ ok: false, error: err.message }));
    if (!res || !res.ok) {
      $("rnSave").disabled = false;
      // a rename that already went through stays; the dialog now edits the new SKU
      if (skuChanged) { rnCtx = { ...ctx, sku: newSku }; $("rnOld").textContent = newSku; }
      fail(`${skuChanged ? `Renamed to ${newSku}, but the title` : "The title"} did not save: ${(res && res.error) || "Linnworks refused it."}`);
      loadStock();
      return;
    }
    rnSetLocalTitle(ctx.stockItemId, res.title);
    const oldTitle = ctx.title;
    const sid = ctx.stockItemId;
    pushUndo(`put the old title back on ${newSku}`, async () => {
      const r = await api.stockSetTitle(sid, oldTitle);
      if (!r || !r.ok) throw new Error((r && r.error) || 'Title change back failed');
      rnSetLocalTitle(sid, oldTitle);
      loadStock();
    });
  }
  $("rnSave").disabled = false;
  $("renameDialog").close();
  toast(skuChanged && titleChanged ? `${ctx.sku} renamed to ${newSku} and its title saved`
    : skuChanged ? `${ctx.sku} renamed to ${newSku} — links and history followed`
    : `Title saved for ${newSku}`);
  rnCtx = null;
  loadStock();
});

/* ---------- returns-history import (owner 2026-09-09) ---------- */
// pick the sheet -> parse preview -> Linnworks lookups (progress bar) ->
// one Import press writes the entries. Seams so e2e can stub the ipc.
let retImp = null; // { entries, stats } while the dialog is open
let retImpPick = () => api.returnsImportPick();
let retImpResolve = (entries) => api.returnsImportResolve(entries);
let retImpCommit = (entries) => api.returnsImportCommit(entries);

function retImpStatHtml(parse, resolve) {
  const li = (txt) => `<div class="retimp-line">${txt}</div>`;
  let h = li(`<b>${parse.rows}</b> rows → <b>${parse.entries}</b> entries · <b>${parse.units}</b> units`);
  if (parse.skippedDup) h += li(`${parse.skippedDup} already in the log — skipped`);
  if (parse.noPo) h += li(`${parse.noPo} without a PO# — imported as unmatched`);
  if (resolve) {
    h += li(`<b>${resolve.found}</b> of ${resolve.orders} orders matched in Linnworks`);
    if (resolve.trackingFilled) h += li(`tracking filled from the order on <b>${resolve.trackingFilled}</b>`);
    h += li(`SKUs: <b>${resolve.skuFromOrder}</b> from the order · <b>${resolve.skuKnown}</b> already Linnworks names`
      + (resolve.skuUnknown ? ` · <b>${resolve.skuUnknown}</b> unknown (imported as written, flagged)` : ''));
  }
  return h;
}

// the Import button is retired (owner 2026-09-14, history already in) —
// the whole flow stays wired so it can come back with one button
const retImportBtn = $('retImportBtn');
if (retImportBtn) retImportBtn.addEventListener('click', async () => {
  const picked = await retImpPick().catch(e => ({ ok: false, error: e.message }));
  if (!picked || picked.canceled) return;
  if (!picked.ok) { toast(picked.error || 'Could not read that file.'); return; }
  retImp = { entries: picked.entries, parse: picked.stats, resolve: null };
  $('retImpStats').innerHTML = retImpStatHtml(picked.stats, null);
  $('retImpNote').textContent = 'Everything imports as Open box, dated today, no stock changes.';
  $('retImpGo').disabled = true;
  const bar = $('retImpBar');
  bar.hidden = false;
  bar.querySelector('.retimp-fill').style.width = '0%';
  bar.querySelector('.retimp-bar-txt').textContent = 'Looking the orders up in Linnworks…';
  $('retImpDialog').showModal();
  const res = await retImpResolve(picked.entries).catch(e => ({ ok: false, error: e.message }));
  if (!retImp) return; // dialog was cancelled mid-lookup
  bar.hidden = true;
  if (!res || !res.ok) {
    // no Linnworks: the sheet's own data still imports, just unenriched
    $('retImpNote').textContent = `${res && res.error ? res.error + ' — ' : ''}orders not looked up; the sheet imports as-is.`;
  } else {
    retImp.entries = res.entries;
    retImp.resolve = res.stats;
    $('retImpStats').innerHTML = retImpStatHtml(retImp.parse, res.stats);
  }
  $('retImpGo').disabled = !retImp.entries.length;
});

api.on('returns:importProgress', ({ done, total }) => {
  const bar = $('retImpBar');
  if (bar.hidden || !total) return;
  bar.querySelector('.retimp-fill').style.width = `${Math.round((done / total) * 100)}%`;
  bar.querySelector('.retimp-bar-txt').textContent = `Looking the orders up in Linnworks… ${done} / ${total}`;
});

$('retImpGo').addEventListener('click', async () => {
  if (!retImp || !retImp.entries.length) return;
  $('retImpGo').disabled = true;
  $('retImpGo').textContent = 'Importing…';
  const res = await retImpCommit(retImp.entries).catch(e => ({ ok: false, error: e.message }));
  $('retImpGo').textContent = 'Import';
  if (!res || !res.ok) {
    $('retImpGo').disabled = false;
    toast((res && res.error) || 'Import failed.');
    return;
  }
  $('retImpDialog').close();
  toast(`Imported ${res.made} entries (${res.units} units)`, 4000);
  loadRetPast();
  loadUnlisted(true);
  retFixOpenIfNeeded(); // walk the condition SKUs with no listing yet
});

$('retImpCancel').addEventListener('click', () => $('retImpDialog').close());
$('retImpDialog').addEventListener('close', () => { retImp = null; });

/* ---------- missing-listings slider (owner 2026-09-09) ---------- */
// After an import, log units graded openbox/used/scrap may have no
// listing to land on. One popup walks them a SKU at a time: Create the
// suggested listing, pick an existing one, or Skip — ‹ › to move around.
// Each fix relinks every log entry of that SKU through returns:listingGaps.
let retFix = null; // { gaps, idx, tally } while the slider runs
let retFixPending = null; // gap parked while the New SKU sheet is open
let retFixGapsApi = () => api.returnsListingGaps(); // seam: e2e stubs it

async function retFixOpenIfNeeded() {
  const res = await retFixGapsApi().catch(() => null);
  if (!res || !res.ok) return;
  if (res.relinked) loadRetPast(); // mappings caught up with old entries
  if (!res.gaps.length) return;
  retFix = { gaps: res.gaps, idx: 0, tally: { created: 0, picked: 0, skipped: 0 } };
  ensureInventory(); // the pick combo and create suggestions want it
  retFixShow();
}

const retFixCur = () => (retFix ? retFix.gaps[retFix.idx] : null);
const retFixLeft = () => (retFix ? retFix.gaps.filter(g => !g.state) : []);

function retFixShow() {
  if (!retFix) return;
  const total = retFix.gaps.length;
  const handled = total - retFixLeft().length;
  const done = !retFixLeft().length;
  $('retFixBody').hidden = done;
  $('retFixDone').hidden = !done;
  $('retFixCreate').hidden = done;
  $('retFixSkip').hidden = done;
  $('retFixClose').hidden = !done;
  $('retFixPrev').disabled = done;
  $('retFixNext').disabled = done;
  $('retFixFill').style.width = `${Math.round((handled / total) * 100)}%`;
  $('retFixIcon').textContent = done ? '✓' : '!';
  $('retFixIcon').classList.toggle('is-done', done);
  if (done) {
    const t = retFix.tally;
    $('retFixN').textContent = `${total} / ${total}`;
    $('retFixDoneH').textContent = `All ${total} handled`;
    $('retFixTally').innerHTML = [
      t.created ? `<span class="retfix-chip is-created">${t.created} created</span>` : '',
      t.picked ? `<span class="retfix-chip is-picked">${t.picked} picked</span>` : '',
      t.skipped ? `<span class="retfix-chip is-skipped">${t.skipped} skipped</span>` : '',
    ].join('');
  } else {
    const g = retFixCur();
    $('retFixN').textContent = `${retFix.idx + 1} / ${total}`;
    $('retFixSku').textContent = g.sku;
    $('retFixCond').innerHTML = `<span class="ret-cond-ro is-${esc(g.condition)}"><span class="ret-dd-dot is-${esc(g.condition)}"></span>${esc(retCondLabel(g.condition))}</span>`;
    $('retFixCtx').textContent = [`${g.units} unit${g.units === 1 ? '' : 's'}`,
      g.entries > 1 ? `${g.entries} entries` : '', g.customer].filter(Boolean).join(' · ');
    const suggested = retSuggestCondSku(g.sku, g.condition);
    const canCreate = !!RET_PREFIX[g.condition] && !(recvLookup === 'ready' && recvLookupExact(suggested));
    $('retFixCreate').hidden = !canCreate;
    $('retFixCreate').innerHTML = `＋ Create <span class="mono">${esc(suggested)}</span>`;
    $('retFixCreate').dataset.sku = suggested;
    $('retFixPick').value = '';
  }
  if (!$('retFixDialog').open) $('retFixDialog').showModal();
}

// move to the nearest unhandled gap, searching forward (dir 1) or back
function retFixStep(dir) {
  if (!retFix) return;
  const n = retFix.gaps.length;
  for (let k = 1; k <= n; k++) {
    const i = (retFix.idx + dir * k + n * k) % n;
    if (!retFix.gaps[i].state) { retFix.idx = i; break; }
  }
  retFixShow();
}

function retFixSettle(state) {
  const g = retFixCur();
  if (!g || g.state) return;
  g.state = state;
  retFix.tally[state === 'created' ? 'created' : state === 'picked' ? 'picked' : 'skipped']++;
  retFixStep(1);
}

$('retFixPrev').addEventListener('click', () => retFixStep(-1));
$('retFixNext').addEventListener('click', () => retFixStep(1));
$('retFixSkip').addEventListener('click', () => retFixSettle('skipped'));

$('retFixCreate').addEventListener('click', () => {
  const g = retFixCur();
  if (!g) return;
  retFixPending = g;
  $('retFixDialog').close(); // the New SKU sheet takes the stage
  openCondSkuCreate(g.sku, g.condition, $('retFixCreate').dataset.sku, async () => {
    retFixPending = null;
    if (!retFix) return;
    await retFixGapsApi().catch(() => {}); // relink this SKU's log entries
    loadRetPast();
    retFixSettle('created');
  });
});

// the New SKU sheet closed without creating: bring the slider back where
// it was (the created path clears retFixPending before this timer looks)
$('skuDialog').addEventListener('close', () => {
  if (!retFix || !retFixPending) return;
  setTimeout(() => {
    if (retFix && retFixPending) { retFixPending = null; retFixShow(); }
  }, 250);
});

makeCombo($('retFixPick'), document.querySelector('.retfix-combo .combo-list'), async (item) => {
  const g = retFixCur();
  if (!g) return;
  const map = await api.returnsMapSet(g.sku, g.condition, item.sku);
  if (!map.ok) { toast(map.error || 'Could not save the mapping.'); return; }
  toast(`${g.sku} ${g.condition} → ${map.targetSku}`);
  await retFixGapsApi().catch(() => {}); // relink this SKU's log entries
  loadRetPast();
  retFixSettle('picked');
});

$('retFixClose').addEventListener('click', () => $('retFixDialog').close());
$('retFixDialog').addEventListener('close', () => {
  // parked for the New SKU sheet = still running, everything else ends it
  if (!retFixPending) retFix = null;
});

/* ---------- page refresh button (Returns), mirroring Stock ---------- */
$('retExportBtn').addEventListener('click', async () => {
  const r = await api.returnsExport().catch(e => ({ ok: false, error: e.message }));
  if (r && r.ok) toast('Returns log saved.');
  else if (r && !r.canceled) toast((r && r.error) || 'Could not save the returns log.', 4000);
});
$("retRefreshBtn").addEventListener("click", () => {
  loadRetPast();
  loadUnlisted(true); // fresh scan: cards update the moment it lands
  toast("Refreshing the log and listing scan…", 2000);
});

/* ==================== Walmart tab (owner 2026-10-22 / 23) ====================
   Approved clickable mockup: variants/walmart-tab-clickable.html.
   List: the search bar opens walmart.com itself in a native view over
   #wlSite; every product there carries a "List this" button. The picked
   item's own page is read once for its UPC (proven through the API), its
   sellers, Buy Box holder and rating. The owner types ANY SKU for the
   listing — nothing is read from or written to Linnworks while listing
   (owner 2026-10-23); picked items wait in a batch until Send.
   Uploads: one row per listing sent from here with Walmart's status, and
   Map to Linnworks once Linnworks has downloaded the live listing.
   Pricing: repricer strategies as cards (items, how many losing the Buy
   Box), the selected group's items losing first with why and a fix, min /
   max / strategy edits sent in one Save; a break-even warning from the
   item's cost. Incentives: Seller Center's Incentives page — reduced
   referral fees (Ready to enroll / Active) and Walmart-funded discounts. */

// var, not let: showPage() asks wlSiteSync() before this line has run
var wl = null;

const WL_CONDS = ['New', 'Pre-Owned: Like New', 'Pre-Owned: Good', 'Pre-Owned: Fair', 'Remanufactured', 'New with defects'];
const wlMoney = (v) => (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? `$${Number(v).toFixed(2)}` : '—');
const wlN = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const wlSpin = '<span class="wl-spin"></span>';
const wlAgo = (iso) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};
const wlDay = (ymd) => {
  if (!ymd) return '—';
  const d = new Date(`${ymd}T12:00:00`);
  return Number.isNaN(d.getTime()) ? ymd : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// the batch (picked, not sent) survives a restart on this desktop
function wlLoadBatch() {
  try { const b = JSON.parse(localStorage.getItem('wlBatch') || '[]'); return Array.isArray(b) ? b : []; } catch { return []; }
}
function wlSaveBatch() {
  try { localStorage.setItem('wlBatch', JSON.stringify(wl.batch)); } catch { /* this session only */ }
}

function wlBlank() {
  return {
    tab: 'list', conn: { configured: false },
    site: { opened: false, loading: false, canGoBack: false, canGoForward: false, page: '' },
    // results drawn by the app (default) or walmart.com itself ('page')
    mode: 'lite', lite: null, mine: {}, mineAt: 0,
    pick: null, det: null, detBusy: false, form: null, batch: wlLoadBatch(),
    feeds: null, feedsError: '', maps: {}, mapBusy: false, mapErr: '', upFilter: 'all', upNew: false,
    pr: null, prBusy: false, prErr: '', prSel: 'all', prShow: 'losing', prPicked: new Set(),
    inc: null, incBusy: false, incErr: '', incProg: 'rr', incView: { rr: 'ready', wf: 'in' }, incPicked: new Set(), incSent: new Set(),
  };
}

async function wlEnter() {
  if (!wl) wl = wlBlank();
  wl.conn = (await api.walmartStatus().catch(() => null)) || { configured: false };
  $('wlAcct').innerHTML = wl.conn.configured
    ? '<span class="wl-dot"></span>Walmart API'
    : '<span class="wl-dot is-off"></span>Walmart API not connected';
  wlShowTab(wl.tab);
}

function wlShowTab(tab) {
  wl.tab = tab;
  for (const b of document.querySelectorAll('#walmartPage [data-wltab]')) b.classList.toggle('is-on', b.dataset.wltab === tab);
  const ok = wl.conn.configured;
  $('wlNoKeys').hidden = ok;
  $('wlSecList').hidden = !ok || tab !== 'list';
  $('wlSecUploads').hidden = !ok || tab !== 'uploads';
  $('wlSecPricing').hidden = !ok || tab !== 'pricing';
  $('wlSecIncent').hidden = !ok || tab !== 'incentives';
  if (tab === 'uploads') { wl.upNew = false; }
  $('wlUpDot').hidden = !wl.upNew;
  if (ok) {
    if (tab === 'list') wlRenderList();
    else if (tab === 'uploads') wlLoadFeeds();
    else if (tab === 'pricing') { if (!wl.pr || Date.now() - wl.pr.loadedAt > 15 * 60000) wlLoadPricing(); else wlRenderPricing(); }
    else if (tab === 'incentives') { if (!wl.inc) wlLoadInc(); else wlRenderInc(); }
  }
  wlSiteSync();
}

/* ----- walmart.com in the List tab (a native view: hidden under dialogs) ----- */

var wlSiteShown = false; // var: wlSiteSync() can run before this line (showPage at startup)
var wlSiteQueued = false;
var wlSiteLast = '';
function wlSiteSync() {
  if (wlSiteQueued) return;
  wlSiteQueued = true;
  requestAnimationFrame(() => {
    wlSiteQueued = false;
    const on = activePage === 'walmart' && wl && wl.tab === 'list' && wl.conn.configured && wl.mode === 'page' && wl.site.opened
      && !document.querySelector('dialog[open]');
    const r = on ? $('wlSite').getBoundingClientRect() : null;
    if (!on || r.width < 40 || r.height < 40) {
      if (wlSiteShown) { api.wmsiteLayout({ visible: false }); wlSiteShown = false; wlSiteLast = ''; }
      return;
    }
    const box = { visible: true, x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(r.width, window.innerWidth - r.left), height: Math.min(r.height, window.innerHeight - r.top) };
    const key = JSON.stringify(box) + (api.uiZoomGet ? api.uiZoomGet() : 1); // the app zoom scales it too
    if (wlSiteShown && key === wlSiteLast) return; // unchanged: no round trip
    wlSiteLast = key;
    api.wmsiteLayout(box);
    wlSiteShown = true;
  });
}
new ResizeObserver(() => wlSiteSync()).observe($('wlSite'));
window.addEventListener('resize', () => wlSiteSync());
setInterval(() => { if (wlSiteShown) wlSiteSync(); }, 1000);

function wlRenderSiteBar() {
  const s = wl.site;
  const page = wl.mode === 'page';
  for (const id of ['wlBack', 'wlFwd', 'wlReload']) $(id).hidden = !page;
  $('wlToLite').hidden = !page;
  $('wlBack').disabled = !s.canGoBack;
  $('wlFwd').disabled = !s.canGoForward;
  $('wlPage').innerHTML = page ? (s.loading ? `${wlSpin}Loading…` : esc(s.page || '')) : '';
  $('wlSiteNote').hidden = !page;
  $('wlSiteNote').innerHTML = `${wlSpin}Opening walmart.com…`;
  $('wlRes').hidden = page;
}

/* the results, drawn by the app (owner 2026-10-23: "strip down the look") */
async function wlLiteSearch(query, page) {
  wl.mode = 'lite';
  wl.pv = null;
  wl.lite = { q: query, page: page || 1, busy: true, items: (wl.lite && wl.lite.q === query) ? wl.lite.items : [], total: 0, maxPage: 0, err: '', blocked: false };
  wlRenderSiteBar();
  wlRenderLite();
  wlSiteSync();
  const L = wl.lite;
  const res = await api.walmartSiteSearch(query, L.page).catch(err => ({ ok: false, error: err.message }));
  if (!wl || wl.lite !== L || (res && res.superseded)) return;
  L.busy = false;
  if (!res || !res.ok) { L.err = (res && res.error) || 'Walmart search failed.'; L.blocked = !!(res && res.blocked); L.items = []; }
  else { L.items = res.items; L.total = res.total; L.maxPage = res.maxPage; }
  wlRenderLite();
  $('wlRes').scrollTop = 0;
}

async function wlLoadMine(force) {
  if (!force && wl.mineAt && Date.now() - wl.mineAt < 10 * 60000) return;
  wl.mineAt = Date.now();
  const res = await api.walmartMine().catch(() => null);
  if (!wl || !res || !res.ok) return;
  wl.mine = res.mine || {};
  if (wl.tab === 'list') { wlRenderLite(); wlRenderOffer(); }
}

// a photo walmart.com won't serve: no broken-image box
$('wlRes').addEventListener('error', (e) => { if (e.target && e.target.tagName === 'IMG') e.target.hidden = true; }, true);

// a clicked result, plain: photo, Buy Box, every seller (owner 2026-10-23,
// variants/walmart-product-view.html). Back returns to the same scroll spot
async function wlOpenProduct(it) {
  wl.pv = { it, busy: true, data: null, err: '', blocked: false, scroll: $('wlRes').scrollTop };
  wlRenderLite();
  $('wlRes').scrollTop = 0;
  const P = wl.pv;
  const mine = (wl.mine[it.itemId] || []).map(m => m.price).filter(Boolean);
  const res = await api.walmartProductView(it.itemId, mine).catch(err => ({ ok: false, error: err.message }));
  if (!wl || wl.pv !== P) return;
  P.busy = false;
  if (!res || !res.ok) { P.err = (res && res.error) || 'walmart.com did not answer.'; P.blocked = !!(res && res.blocked); }
  else P.data = res;
  wlRenderLite();
}

function wlRenderPv() {
  const P = wl.pv;
  const it = P.it;
  const d = P.data || {};
  const title = it.title || d.title || it.base || '';
  const image = /^https:\/\//.test(d.image || '') ? d.image : it.image;
  const price = d.price || it.price;
  const rating = d.rating ?? it.rating;
  const reviews = d.reviews ?? it.reviews;
  const holder = d.buyBoxSeller || it.seller;
  const mine = wl.mine[it.itemId] || null;
  const sub = [rating !== null && rating !== undefined ? `<span class="wl-stars"><i class="w${Math.round((Number(rating) / 5) * 50) * 2}"></i></span>${Number(rating).toFixed(1)}${reviews !== null && reviews !== undefined ? ` · ${wlN(reviews, 'review')}` : ''}` : '',
    d.brand ? esc(d.brand) : '', `Item ${esc(it.itemId)}`, `<a href="#" class="wl-link" data-wlopen="${esc(it.itemId)}">walmart.com ↗</a>`].filter(Boolean).join('<span class="wl-pv-dot"></span>');
  // the other versions the way Walmart lays them out: one row per choice
  // (Capacity, Color...); each value goes to the version with the other
  // choices kept, else the nearest one that has it
  const V = d.variants && d.variants.axes ? d.variants : { axes: [], list: [] };
  const cur = V.list.find(v => v.current);
  let vars = '';
  if (V.list.length > 1 && cur) {
    vars = `<div class="wl-pv-vars">${V.axes.map((ax, ai) => {
      const chips = ax.values.map(val => {
        const same = (v) => v.dims[ai] === val;
        const exact = V.list.find(v => same(v) && v.dims.every((x, j) => j === ai || x === cur.dims[j]));
        const near = exact || V.list.filter(same).sort((a, b) => b.inStock - a.inStock || b.dims.filter((x, j) => x === cur.dims[j]).length - a.dims.filter((x, j) => x === cur.dims[j]).length)[0];
        if (!near) return '';
        const on = cur.dims[ai] === val;
        const out = !near.inStock;
        return `<button type="button" class="wl-pv-var ${on ? 'is-on' : ''} ${out ? 'is-out' : ''} ${exact ? '' : 'is-far'}" data-wlpvvar="${esc(near.itemId)}" ${on ? 'disabled' : ''}>
          <span>${esc(val)}</span>${exact && exact.price ? `<b>${wlMoney(exact.price)}</b>` : out ? '<b>Out of stock</b>' : ''}${wl.mine[near.itemId] && exact ? '<i>✓ Listed</i>' : ''}</button>`;
      }).join('');
      return `<div class="wl-pv-axis"><div class="wl-pv-vh">${esc(ax.name)}: <b>${esc(cur.dims[ai] || '')}</b></div><div class="wl-pv-vlist">${chips}</div></div>`;
    }).join('')}</div>`;
  }
  let sellers;
  if (P.busy) sellers = `<div class="wl-pv-wait">${wlSpin}Reading sellers from walmart.com…</div>`;
  else if (P.err) sellers = `<div class="wl-pv-wait">${P.blocked ? '<b>walmart.com asked to check this computer is not a robot.</b> ' : `${esc(P.err)} `}<a href="#" class="wl-link" data-wlopen="${esc(it.itemId)}">Show on walmart.com ↗</a></div>`;
  else if (!d.offers.length) sellers = `<div class="wl-pv-wait">Walmart's page didn't list the sellers. <a href="#" class="wl-link" data-wlopen="${esc(it.itemId)}">Show on walmart.com ↗</a></div>`;
  else {
    const low = Math.min(...d.offers.map(o => o.price));
    sellers = `<div class="wl-pv-sh"><b>${wlN(d.sellers || d.offers.length, 'seller')}</b><span>${d.sellers > d.offers.length ? `showing ${d.offers.length} · ` : ''}from ${wlMoney(low)}</span></div>${d.offers.map(o => {
      const tags = `${o.buyBox ? '<span class="wl-pv-pill is-bb">Buy Box</span>' : ''}${o.atMyPrice ? '<span class="wl-pv-pill is-you">Your price</span>' : ''}${o.condition && !/^new$/i.test(o.condition) ? `<span class="wl-pv-pill is-used">${esc(o.condition)}</span>` : ''}`;
      const meta = [/^new$/i.test(o.condition) ? 'New' : '', o.ship === 0 ? 'Free shipping' : o.ship ? `+${wlMoney(o.ship)} shipping` : '', o.arrives ? `arrives ${esc(o.arrives)}` : ''].filter(Boolean).join(' · ');
      return `<div class="wl-pv-row ${o.atMyPrice ? 'is-you' : ''}"><div><div class="wl-pv-who">${esc(o.seller)}${tags}</div>${meta ? `<div class="wl-pv-meta">${meta}</div>` : ''}</div>
        <div class="wl-pv-p">${wlMoney(o.price)}</div></div>`;
    }).join('')}`;
  }
  return `<div class="wl-pv"><button type="button" class="wl-pv-back" data-wlpvback>← Back to results</button>
    <div class="wl-pv-hero"><div class="wl-pv-ph">${/^https:\/\//.test(image || '') ? `<img src="${esc(image)}" alt="" />` : ''}</div>
      <div><h3 class="wl-pv-t">${esc(title)}</h3><div class="wl-pv-sub">${sub}</div>
        ${price ? `<div class="wl-pv-price"><b>${wlMoney(price)}</b>${holder ? `<span>Buy Box · ${esc(holder)}</span>` : ''}</div>` : ''}
        ${mine ? `<div class="wl-pv-mine">✓ You list this: ${mine.slice(0, 3).map(m => {
          const over = m.price && price && m.price > price ? Math.round((m.price - price) * 100) / 100 : 0;
          return `${esc(m.sku)}${m.price ? ` · ${wlMoney(m.price)}` : ''}${over ? ` <span class="wl-lose">(${wlMoney(over)} over the Buy Box)</span>` : ''}`;
        }).join(', ')}</div>` : ''}
        <button type="button" class="wl-pv-go" data-wllist="${esc(it.itemId)}">${mine ? '+ List another' : '+ List this'}</button></div></div>
    ${vars}<div class="wl-pv-sellers">${sellers}</div></div>`;
}

function wlRenderLite() {
  const L = wl.lite;
  const box = $('wlRes');
  if (L && wl.pv) { box.innerHTML = wlRenderPv(); return; }
  if (!L) {
    box.innerHTML = '<div class="wl-empty"><b>Search Walmart above.</b> The results show here; hover a product and press <b>+ List this</b>. Products you already sell are marked <b>Listed by you</b>. Pasting an item number or a walmart.com link picks that product straight away.</div>';
    return;
  }
  if (L.busy && !L.items.length) { box.innerHTML = `<div class="wl-empty">${wlSpin}Searching walmart.com…</div>`; return; }
  if (L.err) {
    box.innerHTML = `<div class="wl-empty ${L.blocked ? '' : 'wl-err'}">${L.blocked ? '<b>walmart.com asked to check this computer is not a robot.</b> Open the page, pass the check there, then search again.' : esc(L.err)}
      <div class="wl-foot-btns"><button type="button" class="btn btn-secondary" data-wltopage>Show on walmart.com</button></div></div>`;
    return;
  }
  if (!L.items.length) { box.innerHTML = `<div class="wl-empty">Nothing on walmart.com matched “${esc(L.q)}”. Try fewer words, like the model and storage.</div>`; return; }
  const pickId = wl.pick && wl.pick.itemId;
  box.innerHTML = `<div class="wl-lr-head"><b>${L.total > L.items.length ? `${L.total.toLocaleString()} results` : wlN(L.items.length, 'result')}</b><span>from walmart.com, same order${L.page > 1 ? ` · page ${L.page}` : ''}</span>${L.busy ? `<span>${wlSpin}</span>` : ''}
      <a href="#" class="wl-link wl-lr-open" data-wltopage>Show on walmart.com ↗</a></div>
    <div class="wl-lr-grid">${L.items.map(it => {
      const mine = wl.mine[it.itemId] || null;
      const stars = it.rating !== null && it.rating !== undefined ? `<span class="wl-stars"><i class="w${Math.round((Number(it.rating) / 5) * 50) * 2}"></i></span> ${Number(it.rating).toFixed(1)}${it.reviews !== null && it.reviews !== undefined ? ` (${Number(it.reviews).toLocaleString()})` : ''}` : '';
      return `<div class="wl-lc ${mine ? 'is-mine' : ''} ${pickId === it.itemId ? 'is-on' : ''}">
        <div class="wl-lc-ph">${/^https:\/\//.test(it.image) ? `<img src="${esc(it.image)}" alt="" loading="lazy" />` : ''}</div>
        ${it.sponsored ? '<span class="wl-lc-tag">Sponsored</span>' : ''}
        ${mine ? `<div class="wl-lc-mine">✓ Listed by you${mine.length > 1 ? ` · ${mine.length} listings` : ''}${mine.slice(0, 3).map(m => `<span>${esc(m.sku)}${m.price ? ` · ${wlMoney(m.price)}` : ''}</span>`).join('')}</div>` : ''}
        <button type="button" class="wl-lc-go ${mine ? 'is-ghost' : ''}" data-wllist="${esc(it.itemId)}">${mine ? '+ List another' : '+ List this'}</button>
        <div class="wl-lc-p">${it.price ? wlMoney(it.price) : ''}</div>
        <div class="wl-lc-t" title="${esc(it.title)}">${esc(it.title)}</div>
        <div class="wl-lc-r">${stars}</div>
        ${it.seller ? `<div class="wl-lc-s">Sold by ${esc(it.seller)}</div>` : ''}
      </div>`;
    }).join('')}</div>
    <div class="wl-lr-pager">${L.page > 1 ? '<button type="button" class="btn btn-ghost" data-wlpg="-1">‹ Previous</button>' : ''}<span class="wl-muted">Page ${L.page}${L.maxPage ? ` of ${L.maxPage}` : ''}</span>${!L.maxPage || L.page < L.maxPage ? '<button type="button" class="btn btn-ghost" data-wlpg="1">Next ›</button>' : ''}</div>`;
}

$('wlSearch').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('wlQ').value.trim();
  if (!text) { $('wlQ').focus(); return; }
  // an item number or a walmart.com product link: pick it straight away
  const id = (/^\d{6,}$/.test(text) ? text : (/walmart\.com\/ip\/(?:[^/?#]+\/)?(\d{5,})/i.exec(text) || [])[1]) || '';
  if (id) { wlPickItem({ itemId: id }); return; }
  wlLiteSearch(text, 1);
});
api.on('wmsite:state', (st) => {
  if (!wl || !st) return;
  Object.assign(wl.site, st);
  if (activePage === 'walmart' && wl.tab === 'list') wlRenderSiteBar();
});
api.on('wmsite:pick', (p) => { if (wl && p && p.itemId) wlPickItem(p); });

/* ----- the picked item + the listing form ----- */

function wlFormFor(p, from) {
  const o = from || {};
  return {
    sku: o.sku || '', cond: o.condition || 'New', photo: o.mainImageUrl || '',
    upc: o.upc || '', upcState: o.upc ? 'ok' : 'none', upcInfo: '',
    price: o.price ? Number(o.price).toFixed(2) : p.price ? Number(p.price).toFixed(2) : '',
    qty: o.qty !== undefined ? String(o.qty) : '', shipLb: String(o.shipLb || wl.conn.shipWeightLb || 1),
  };
}

async function wlPickItem(p, from) {
  if (wl.tab !== 'list') wlShowTab('list');
  wl.pick = { itemId: String(p.itemId), title: p.title || '', price: Number(p.price) || 0, image: p.image || '' };
  wl.form = wlFormFor(wl.pick, from);
  wl.det = null;
  wl.detBusy = true;
  wlRenderOffer();
  if (wl.mode === 'lite') wlRenderLite();
  const pick = wl.pick;
  const res = await api.walmartItemDetails(pick.itemId).catch(err => ({ ok: false, error: err.message }));
  if (!wl || wl.pick !== pick) return;
  wl.detBusy = false;
  wl.det = res || { ok: false, error: 'Could not read the item.' };
  if (res && res.ok) {
    if (!pick.title) pick.title = res.title || '';
    if (!pick.image) pick.image = res.image || '';
    if (!pick.price && res.price) pick.price = res.price;
    if (!wl.form.price && res.price) wl.form.price = Number(res.price).toFixed(2);
    if (res.upc && wl.form.upcState !== 'ok') { wl.form.upc = res.upc; wl.form.upcState = 'ok'; }
    else if (!res.upc && wl.form.upcState !== 'ok') { wl.form.upcState = 'none'; wl.form.upcInfo = res.upcNote || ''; }
  }
  wlRenderOffer();
}

function wlStarsHtml(rating, reviews) {
  if (rating === null || rating === undefined) return '—';
  const fill = Math.round((Number(rating) / 5) * 50) * 2;
  return `<span class="wl-stars"><i class="w${fill}"></i></span> ${Number(rating).toFixed(1)}${reviews !== null && reviews !== undefined ? ` <small>(${Number(reviews).toLocaleString()})</small>` : ''}`;
}

function wlUpcMsg(f) {
  switch (f.upcState) {
    case 'ok': return '<span class="wl-upc-st is-ok">✓ Walmart confirms this UPC is the item you picked</span>';
    case 'checking': return `<span class="wl-upc-st">${wlSpin}Checking on Walmart…</span>`;
    case 'unchecked': return '<span class="wl-upc-st">Press Check to confirm it is this item.</span>';
    case 'other': return `<span class="wl-upc-st is-bad">✗ This UPC is a different Walmart item${f.upcInfo ? `: “${esc(f.upcInfo)}”` : ''}. Check the barcode.</span>`;
    case 'missing': return '<span class="wl-upc-st is-bad">✗ Walmart has no item with this UPC.</span>';
    case 'error': return `<span class="wl-upc-st is-bad">✗ ${esc(f.upcInfo || 'Could not check.')}</span>`;
    default: return wl.detBusy ? `<span class="wl-upc-st">${wlSpin}Reading the UPC off the item's Walmart page…</span>`
      : `<span class="wl-upc-st is-warn">${esc(f.upcInfo || 'Walmart needs the UPC to list. Type the one from the box and press Check.')}</span>`;
  }
}

function wlRenderOffer() {
  const p = wl.pick;
  if (!p) {
    $('wlOffer').innerHTML = '<div class="wl-empty"><b>Pick a product to list.</b> Hover it in the results and press <b>+ List this</b>. You choose the SKU, condition, price and quantity here.</div>';
    return;
  }
  const d = wl.det && wl.det.ok ? wl.det : null;
  const f = wl.form;
  const about = wl.detBusy ? `<div class="wl-about-busy">${wlSpin}Reading the item's Walmart page…</div>`
    : wl.det && !wl.det.ok ? `<div class="wl-about-busy wl-err-t">${esc(wl.det.error || 'Could not read the item.')}</div>`
    : `<dl class="wl-about">
        <div><dt>Sellers</dt><dd>${d && d.sellers ? d.sellers : '—'}</dd></div>
        <div><dt>Buy Box</dt><dd>${d && d.price ? wlMoney(d.price) : '—'}${d && d.buyBoxSeller ? ` · ${esc(d.buyBoxSeller)}` : ''}</dd></div>
        <div><dt>Rating</dt><dd>${d ? wlStarsHtml(d.rating, d.reviews) : '—'}</dd></div>
        <div><dt>Brand</dt><dd>${d && d.brand ? esc(d.brand) : '—'}</dd></div>
      </dl>`;
  const walmartPrice = (d && d.price) || p.price;
  const priceHint = walmartPrice && Number(f.price) > 0
    ? (Number(f.price) <= walmartPrice ? `At or under Walmart's ${wlMoney(walmartPrice)}.` : `${wlMoney(Number(f.price) - walmartPrice)} over Walmart's ${wlMoney(walmartPrice)}.`)
    : walmartPrice ? `Walmart shows ${wlMoney(walmartPrice)}.` : '';
  $('wlOffer').innerHTML = `
    <div class="wl-oh">${p.image ? `<img class="wl-thumb" src="${esc(p.image)}" alt="" />` : '<span class="wl-thumb wl-thumb-none"></span>'}
      <div class="wl-oh-t"><b>${esc(p.title || `Walmart item ${p.itemId}`)}</b>
        <span>item <span class="mono">${esc(p.itemId)}</span> · <a href="#" class="wl-link" data-wlopen="${esc(p.itemId)}">Open its page</a></span></div>
      <button type="button" class="wl-ri-x wl-unpick" data-wlunpick title="Put this item back" aria-label="Put this item back">✕</button></div>
    ${about}
    ${(wl.mine[p.itemId] || []).length ? `<div class="wl-mine-note">✓ You already list this: ${wl.mine[p.itemId].map(m => `<span class="mono">${esc(m.sku)}</span>${m.price ? ` · ${wlMoney(m.price)}` : ''}`).join(', ')}. A new listing needs a different SKU (e.g. another condition).</div>` : ''}
    <div class="wl-f"><label for="wlFSku">SKU for this listing</label>
      <input id="wlFSku" class="wl-in mono" value="${esc(f.sku)}" placeholder="Any SKU, e.g. S25-128GB-NAVY" autocomplete="off" spellcheck="false" />
      <div class="wl-hint">Any SKU you like. You map it to Linnworks from Uploads once it is live.</div></div>
    <div class="wl-f"><label for="wlFCond">Condition</label>
      <select id="wlFCond" class="input">${WL_CONDS.map(c => `<option ${c === f.cond ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    ${f.cond !== 'New' ? `<div class="wl-f"><label for="wlFPhoto">Photo of the item (link)</label>
      <input id="wlFPhoto" class="wl-in" value="${esc(f.photo)}" placeholder="https://…" autocomplete="off" spellcheck="false" />
      <div class="wl-hint">Walmart requires a photo of the actual unit on ${esc(f.cond)} listings.</div></div>` : ''}
    <div class="wl-f"><label for="wlFUpc">UPC</label>
      <div class="wl-upc-row"><input id="wlFUpc" class="wl-in mono" inputmode="numeric" value="${esc(f.upc)}" placeholder="Read from Walmart, or type it" autocomplete="off" />
        <button type="button" class="btn btn-secondary" data-wlupccheck>Check</button></div>
      <div class="wl-hint" id="wlUpcMsg">${wlUpcMsg(f)}</div></div>
    <div class="wl-f2">
      <div class="wl-f"><label for="wlFPrice">Price ($)</label><input id="wlFPrice" class="wl-in mono" inputmode="decimal" value="${esc(f.price)}" placeholder="0.00" />
        <div class="wl-hint" id="wlPriceHint">${priceHint}</div></div>
      <div class="wl-f"><label for="wlFQty">Quantity</label><input id="wlFQty" class="wl-in mono" inputmode="numeric" value="${esc(f.qty)}" placeholder="0" /></div>
      <div class="wl-f"><label for="wlFShip">Ship weight (lb)</label><input id="wlFShip" class="wl-in mono" inputmode="decimal" value="${esc(f.shipLb)}" /></div>
    </div>
    <button type="button" class="btn btn-primary wl-addbtn" data-wladd>Add to batch</button>`;
}

function wlFormProblem() {
  const f = wl.form;
  const sku = f.sku.trim();
  if (!sku) return 'Type a SKU for the listing.';
  if (sku.length > 50) return 'A Walmart SKU is at most 50 characters.';
  if (wl.batch.some(b => b.sku.toUpperCase() === sku.toUpperCase())) return `${sku} is already in the batch.`;
  if (!WL_CONDS.includes(f.cond)) return 'Choose the condition.';
  if (f.cond !== 'New' && !/^https:\/\//i.test(f.photo.trim())) return `${f.cond} listings need a photo link (https://…).`;
  if (f.upcState !== 'ok') return 'The UPC must be confirmed as this item: press Check.';
  if (!(Number(f.price) > 0)) return 'Enter your price.';
  if (!/^\d+$/.test(f.qty.trim())) return 'Quantity must be a whole number.';
  if (!(Number(f.shipLb) > 0)) return 'Enter a shipping weight in lb.';
  return '';
}

// a SKU already sent from here (and not turned down) warns once
function wlSentBefore(sku) {
  const want = sku.toUpperCase();
  for (const f of wl.feeds || []) {
    for (const o of f.offers) {
      if (o.sku.toUpperCase() !== want) continue;
      const s = String(((f.items || {})[o.sku] || {}).status || '').toUpperCase();
      if (!/ERROR/.test(s)) return f;
    }
  }
  return null;
}

function wlRenderTray() {
  const b = wl.batch;
  $('wlTray').hidden = !b.length;
  if (!b.length) return;
  $('wlTray').innerHTML = `<b>${wlN(b.length, 'listing')} ready</b>
    <div class="wl-tray-list">${b.map((x, i) => `<span class="wl-tray-chip" title="${esc(x.title)}"><span class="mono">${esc(x.sku)}</span> · ${wlMoney(x.price)} · ${esc(x.qty)}<button type="button" data-wlbatchrm="${i}" aria-label="Take ${esc(x.sku)} out of the batch">✕</button></span>`).join('')}</div>
    <button type="button" class="btn btn-primary" data-wlsend>Send ${b.length} to Walmart</button>`;
}

function wlRenderList() {
  wlRenderSiteBar();
  wlRenderLite();
  wlLoadMine();
  wlRenderOffer();
  wlRenderTray();
  if (!wl.feeds) api.walmartFeeds().then(r => { if (wl && r && r.ok && !wl.feeds) wl.feeds = r.feeds; }).catch(() => {});
}

async function wlCheckUpc() {
  const f = wl.form;
  const upc = f.upc.replace(/\D/g, '');
  if (!/^\d{8,14}$/.test(upc)) { f.upcState = 'error'; f.upcInfo = 'A UPC is 12 digits (8–14 for other barcodes).'; $('wlUpcMsg').innerHTML = wlUpcMsg(f); return; }
  f.upc = upc;
  f.upcState = 'checking';
  $('wlUpcMsg').innerHTML = wlUpcMsg(f);
  const pick = wl.pick;
  const res = await api.walmartUpc(upc).catch(err => ({ ok: false, error: err.message }));
  if (!wl || wl.pick !== pick || wl.form !== f || f.upc !== upc) return;
  if (!res || !res.ok) { f.upcState = 'error'; f.upcInfo = (res && res.error) || 'Lookup failed.'; }
  else if (!res.item) f.upcState = 'missing';
  else if (String(res.item.itemId) === pick.itemId) f.upcState = 'ok';
  else { f.upcState = 'other'; f.upcInfo = res.item.title || ''; }
  if ($('wlUpcMsg')) $('wlUpcMsg').innerHTML = wlUpcMsg(f);
}

$('wlOffer').addEventListener('input', (e) => {
  if (!wl || !wl.form) return;
  const f = wl.form;
  const id = e.target.id;
  if (id === 'wlFSku') f.sku = e.target.value;
  else if (id === 'wlFPhoto') f.photo = e.target.value;
  else if (id === 'wlFQty') f.qty = e.target.value;
  else if (id === 'wlFShip') f.shipLb = e.target.value;
  else if (id === 'wlFPrice') {
    f.price = e.target.value.replace(/^\$/, '');
    const wp = (wl.det && wl.det.ok && wl.det.price) || wl.pick.price;
    $('wlPriceHint').textContent = wp && Number(f.price) > 0
      ? (Number(f.price) <= wp ? `At or under Walmart's ${wlMoney(wp)}.` : `${wlMoney(Number(f.price) - wp)} over Walmart's ${wlMoney(wp)}.`) : '';
  } else if (id === 'wlFUpc') {
    f.upc = e.target.value.replace(/\D/g, '');
    f.upcState = f.upc ? 'unchecked' : 'none';
    f.upcInfo = '';
    $('wlUpcMsg').innerHTML = wlUpcMsg(f);
  }
});
$('wlOffer').addEventListener('change', (e) => {
  if (wl && wl.form && e.target.id === 'wlFCond') { wl.form.cond = e.target.value; wlRenderOffer(); }
});
// a USB scanner types the UPC then Enter: check it straight away
$('wlOffer').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'wlFUpc') { e.preventDefault(); wlCheckUpc(); }
});

function wlConfirmAsk(title, text, lines, yes) {
  return new Promise((resolve) => {
    const dlg = $('wlConfirm');
    $('wlCfTitle').textContent = title;
    $('wlCfText').textContent = text;
    $('wlCfList').innerHTML = lines.join('');
    $('wlCfYes').textContent = yes;
    const done = (v) => { dlg.close(); $('wlCfYes').onclick = null; $('wlCfNo').onclick = null; resolve(v); };
    $('wlCfYes').onclick = () => done(true);
    $('wlCfNo').onclick = () => done(false);
    dlg.onclose = () => { $('wlCfYes').onclick = null; resolve(false); };
    dlg.showModal();
    $('wlCfYes').focus();
  });
}

async function wlSendBatch() {
  const b = wl.batch.slice();
  const ok = await wlConfirmAsk(`Send ${wlN(b.length, 'listing')} to Walmart?`,
    'Each goes up under the SKU you typed. Walmart usually takes a few minutes to put them live; Uploads shows how each one does.',
    b.map(x => `<li><span><span class="mono">${esc(x.sku)}</span> · ${esc(x.condition)}</span><span class="mono">${wlMoney(x.price)} · qty ${esc(x.qty)}</span></li>`), 'Send');
  if (!ok) return;
  requireOwner(async () => {
    const res = await api.walmartSubmit(b).catch(err => ({ ok: false, error: err.message }));
    if (!wl) return;
    if (!res || !res.ok) { toast((res && res.error) || 'Walmart did not take the upload.', 7000); return; }
    wl.batch = wl.batch.filter(x => !b.includes(x));
    wlSaveBatch();
    wl.feeds = [res.feed, ...(wl.feeds || []).filter(f => f.feedId !== res.feed.feedId)];
    toast(`Sent ${wlN(b.length, 'listing')} to Walmart.`);
    wl.mineAt = 0;
    wlShowTab('uploads');
  });
}

/* ----- Uploads: one row per listing ----- */

function wlListingState(f, o) {
  const st = (f.items || {})[o.sku] || {};
  const s = String(st.status || '').toUpperCase();
  const live = (f.live || {})[o.sku] || {};
  if (/ERROR/.test(s)) return { k: 'bad', label: 'Turned down', why: (st.errors || []).join(' · ') || 'Walmart gave no reason.' };
  if (f.status === 'ERROR' && s !== 'SUCCESS') return { k: 'bad', label: 'Turned down', why: f.error || 'Walmart refused the upload.' };
  if (s !== 'SUCCESS') return { k: 'wait', label: 'Processing', why: 'usually minutes' };
  if (live.published === 'PUBLISHED') return { k: 'live', label: 'Live', why: '' };
  if (live.published === 'UNPUBLISHED' || live.published === 'SYSTEM_PROBLEM') {
    return { k: 'unpub', label: 'Unpublished', why: (live.reasons || []).join(' · ') || 'Walmart gave no reason.' };
  }
  return { k: 'accepted', label: 'Accepted · going live', why: '' };
}
const wlMapOf = (f, o) => ((f.mapped || {})[o.sku] ? { state: 'mapped', to: f.mapped[o.sku] } : wl.maps[o.sku] || null);

function wlListings() {
  const rows = [];
  for (const f of wl.feeds || []) for (const o of f.offers) rows.push({ f, o, st: wlListingState(f, o) });
  return rows;
}

async function wlLoadFeeds(force) {
  wlRenderUploads();
  const res = await api.walmartFeeds().catch(err => ({ ok: false, error: err.message }));
  if (!wl) return;
  wl.feeds = res && res.ok ? res.feeds : [];
  wl.feedsError = res && !res.ok ? (res.error || 'Could not read the uploads.') : '';
  wlRenderUploads();
  // open uploads (or accepted listings not live yet) under a week old: re-check now
  const recent = wl.feeds.filter(f => Date.now() - new Date(f.at).getTime() < 7 * 86400000);
  for (const f of recent.slice(0, 8)) {
    const open = f.offers.some(o => ['wait', 'accepted'].includes(wlListingState(f, o).k));
    if (!open && !force) continue;
    const r = await api.walmartFeedCheck(f.feedId).catch(() => null);
    if (!wl || !r || !r.ok) continue;
    wl.feeds = wl.feeds.map(x => (x.feedId === r.feed.feedId ? r.feed : x));
    if (wl.tab === 'uploads') wlRenderUploads();
  }
  wlLoadMaps(force);
}

// which accepted listings Linnworks has downloaded yet / linked
async function wlLoadMaps(force) {
  const skus = wlListings().filter(r => ['live', 'accepted', 'unpub'].includes(r.st.k) && !(r.f.mapped || {})[r.o.sku]).map(r => r.o.sku);
  if (!skus.length) return;
  wl.mapBusy = true;
  wl.mapErr = '';
  if (wl.tab === 'uploads') wlRenderUploads();
  const res = await api.walmartMapState(skus, force).catch(err => ({ ok: false, error: err.message }));
  if (!wl) return;
  wl.mapBusy = false;
  if (res && res.ok) wl.maps = { ...wl.maps, ...res.states };
  else wl.mapErr = (res && res.error) || 'Could not read Linnworks.';
  if (wl.tab === 'uploads') wlRenderUploads();
}

function wlRenderUploads() {
  const all = wl.feeds ? wlListings() : [];
  const needs = (r) => ['live', 'accepted', 'unpub'].includes(r.st.k) && !['mapped', 'linked'].includes((wlMapOf(r.f, r.o) || {}).state);
  const prob = (r) => r.st.k === 'bad' || r.st.k === 'unpub';
  const fl = wl.upFilter;
  $('wlUpBar').innerHTML = `<button type="button" class="chip-filter ${fl === 'all' ? 'is-active' : ''}" data-wlupf="all">All <b>${all.length}</b></button>
    <button type="button" class="chip-filter ${fl === 'map' ? 'is-active' : ''}" data-wlupf="map">Needs mapping <b>${all.filter(needs).length}</b></button>
    <button type="button" class="chip-filter ${fl === 'prob' ? 'is-active' : ''}" data-wlupf="prob">Problems <b>${all.filter(prob).length}</b></button>
    <span class="wl-grow"></span>${wl.mapErr ? `<span class="wl-muted">Linnworks: ${esc(wl.mapErr)}</span>` : ''}
    <button type="button" class="btn btn-ghost" data-wluprefresh>Refresh</button>`;
  if (wl.feeds === null) { $('wlUpBody').innerHTML = `<div class="wl-empty">${wlSpin}Loading…</div>`; return; }
  if (wl.feedsError) { $('wlUpBody').innerHTML = `<div class="wl-empty wl-err">${esc(wl.feedsError)}</div>`; return; }
  const rows = all.filter(r => fl === 'all' || (fl === 'map' ? needs(r) : prob(r)));
  if (!rows.length) {
    $('wlUpBody').innerHTML = `<div class="wl-empty">${all.length ? 'Nothing here.' : 'Nothing sent yet. Pick products on the List tab and send them.'}</div>`;
    return;
  }
  $('wlUpBody').innerHTML = `<table class="wl-tbl wl-tbl-list"><thead><tr><th>Listing</th><th>Sent</th><th>On Walmart</th><th>Linnworks</th></tr></thead><tbody>${rows.map(({ f, o, st }) => {
    const pill = st.k === 'live' ? 'p-ok' : st.k === 'bad' || st.k === 'unpub' ? 'p-no' : 'p-wait';
    const wm = `<span class="wl-pill ${pill}">${st.k === 'wait' ? wlSpin : ''}${esc(st.label)}</span>${st.why ? `<div class="d ${pill === 'p-no' ? 'wl-err' : ''}">${esc(st.why)}</div>` : ''}
      ${st.k === 'bad' ? `<div class="d"><button type="button" class="btn btn-ghost" data-wlresend="${esc(f.feedId)}|${esc(o.sku)}">Fix &amp; resend</button></div>` : ''}`;
    const m = wlMapOf(f, o);
    const lw = !['live', 'accepted', 'unpub'].includes(st.k) ? '<span class="wl-muted">—</span>'
      : m && m.state === 'mapped' ? `<span class="wl-mapped">✓ ${esc(m.to)}</span>`
      : m && m.state === 'linked' ? '<span class="wl-mapped">✓ Linked in Linnworks</span>'
      : m && m.state === 'ready' ? `<button type="button" class="btn btn-primary" data-wlmap="${esc(f.feedId)}|${esc(o.sku)}">Map to Linnworks</button>`
      : m && m.state === 'waiting' ? '<span class="wl-pill p-wait">Waiting for Linnworks</span><div class="d">It downloads new listings every few hours (Download Listings in Linnworks does it now).</div>'
      : wl.mapBusy ? `<span class="wl-muted">${wlSpin}Checking Linnworks…</span>` : '<span class="wl-muted">—</span>';
    return `<tr><td><span class="mono wl-strong">${esc(o.sku)}</span><div class="d">${esc(o.title || '')}</div>
        <div class="d">item <a href="#" class="wl-link" data-wlopen="${esc(o.itemId)}">${esc(o.itemId)}</a> · ${esc(o.condition)} · ${wlMoney(o.price)} · qty ${esc(o.qty)}</div></td>
      <td class="wl-nowrap">${new Date(f.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
      <td>${wm}</td><td>${lw}</td></tr>`;
  }).join('')}</tbody></table>`;
}

// a finished background check: refresh the row in place
api.on('walmart:feed', (feed) => {
  if (!wl || !feed) return;
  if (wl.feeds) wl.feeds = wl.feeds.map(f => (f.feedId === feed.feedId ? feed : f));
  if (activePage === 'walmart' && wl.tab === 'uploads') wlRenderUploads();
  else { wl.upNew = true; $('wlUpDot').hidden = false; }
});

/* ----- Map to Linnworks (the same link call as Channel mapping) ----- */

let wlMapFor = null; // { feed, offer, map, pick }
function wlTitleWords(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1); }

function wlOpenMap(feedId, sku) {
  const f = (wl.feeds || []).find(x => x.feedId === feedId);
  const o = f && f.offers.find(x => x.sku === sku);
  const m = o && wl.maps[sku];
  if (!o || !m || m.state !== 'ready') return;
  wlMapFor = { f, o, m, pick: '' };
  $('wlMapTitle').textContent = `Map ${sku} to Linnworks`;
  $('wlMapQ').value = '';
  $('wlMapErr').hidden = true;
  $('wlMapYes').disabled = true;
  ensureInventory();
  wlRenderMapSugg();
  $('wlMapDialog').showModal();
  $('wlMapQ').focus();
}

// the Linnworks items whose titles share the most words with the listing
function wlRenderMapSugg() {
  if (!wlMapFor) return;
  const words = wlTitleWords(wlMapFor.o.title);
  const list = (recvItems || []).map(it => [it, wlTitleWords(`${it.title} ${it.sku.replace(/-/g, ' ')}`).filter(w => words.includes(w)).length])
    .filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
  $('wlMapSugg').innerHTML = !recvItems ? `<span class="wl-muted">${wlSpin}Loading your Linnworks items…</span>`
    : list.length ? `<span class="wl-muted">Best matches for this listing</span>${list.map(it => `<button type="button" class="wl-map-opt ${wlMapFor.pick === it.sku ? 'is-on' : ''}" data-wlmapsku="${esc(it.sku)}"><span><span class="mono">${esc(it.sku)}</span><small>${esc(it.title || '')}</small></span><small>${invAvailAtPrimary(it) ?? 0} in stock</small></button>`).join('')}`
    : '<span class="wl-muted">No close match: search above.</span>';
}
makeCombo($('wlMapQ'), $('wlMapList'), (inv) => {
  if (!wlMapFor) return;
  wlMapFor.pick = inv.sku;
  $('wlMapQ').value = inv.sku;
  $('wlMapYes').disabled = false;
  wlRenderMapSugg();
});
$('wlMapQ').addEventListener('focus', () => ensureInventory());
$('wlMapSugg').addEventListener('click', (e) => {
  const b = e.target.closest('[data-wlmapsku]');
  if (!b || !wlMapFor) return;
  wlMapFor.pick = b.dataset.wlmapsku;
  $('wlMapQ').value = wlMapFor.pick;
  $('wlMapYes').disabled = false;
  wlRenderMapSugg();
});
$('wlMapNo').addEventListener('click', () => $('wlMapDialog').close());
$('wlMapDialog').addEventListener('close', () => { wlMapFor = null; });
$('wlMapYes').addEventListener('click', async () => {
  const mf = wlMapFor;
  if (!mf || !mf.pick) return;
  $('wlMapYes').disabled = true;
  const res = await api.mappingLink(mf.o.sku, mf.m.source, mf.m.subSource, mf.pick, mf.m.refId || mf.o.itemId).catch(err => ({ ok: false, error: err.message }));
  if (wlMapFor !== mf) return;
  if (!res || !res.ok) {
    $('wlMapErr').textContent = (res && res.error) || 'Linnworks did not take the link.';
    $('wlMapErr').hidden = false;
    $('wlMapYes').disabled = false;
    return;
  }
  await api.walmartNoteMapped(mf.o.sku, mf.pick).catch(() => {});
  mf.f.mapped = { ...(mf.f.mapped || {}), [mf.o.sku]: mf.pick };
  $('wlMapDialog').close();
  toast(`${mf.o.sku} mapped to ${mf.pick}. Linnworks syncs its stock from now on.`);
  wlRenderUploads();
});

/* ----- Pricing: repricer strategies + items losing the Buy Box ----- */

const wlPrLosing = (it) => (it.winRate !== null ? it.winRate < 50 : !!(it.bbPrice && it.price && it.price > it.bbPrice + 0.004));
const wlPrStrat = (name) => (wl.pr.strategies || []).find(s => s.name === name) || null;
const wlPrChanged = (it) => it.strat !== it.stratOrig || it.min !== it.minOrig || it.max !== it.maxOrig || it.priceNew !== it.price;
const wlBreakEven = (it) => (it.cost ? Math.ceil(it.cost / (1 - (wl.pr.feePct || 8) / 100) * 100) / 100 : null);

function wlPrTarget(it) {
  const s = wlPrStrat(it.strat);
  if (!s) return null;
  const base = s.type === 'Competitive Price' ? it.competitor : it.bbPrice;
  if (!base) return null;
  const t = s.unit === '%' ? base * (1 - s.value / 100) : base - s.value;
  return Math.round(t * 100) / 100;
}

function wlRuleText(s) {
  const what = s.type === 'Competitive Price' ? 'the lowest competitor price' : 'the Buy Box';
  return !s.value ? `Same price as ${what}` : `${s.unit === '%' ? `${s.value}%` : wlMoney(s.value)} under ${what}`;
}

async function wlLoadPricing() {
  wl.prBusy = true;
  wl.prErr = '';
  wlRenderPricing();
  const res = await api.walmartPricing().catch(err => ({ ok: false, error: err.message }));
  if (!wl) return;
  wl.prBusy = false;
  if (!res || !res.ok) { wl.prErr = (res && res.error) || 'Could not read pricing from Walmart.'; wlRenderPricing(); return; }
  wl.pr = {
    at: res.at, loadedAt: Date.now(), feePct: res.feePct, strategies: res.strategies, source: res.source || 'insights', stale: !!res.stale, staleWhy: res.staleWhy || '', partial: !!res.partial,
    items: res.items.map(it => ({ ...it, strat: it.strategy || '', stratOrig: it.strategy || '', minOrig: it.min, maxOrig: it.max, priceNew: it.price })),
  };
  wl.prPicked = new Set();
  wlPrApplyMap(res.repricer);
  if (wl.prSel !== 'all' && wl.prSel !== '' && !wlPrStrat(wl.prSel)) wl.prSel = 'all';
  wlRenderPricing();
}

// which strategy each item is on, from Walmart's Item report (Pricing
// Insights leaves it out): fills items that came without one; min / max
// too when those came empty
function wlPrApplyMap(rep) {
  const P = wl.pr;
  if (!P) return;
  P.repricer = rep || null;
  if (!rep || !rep.items) return;
  const names = new Map(P.strategies.map(x => [x.name.toLowerCase(), x.name]));
  let n = 0;
  for (const it of P.items) {
    const m = rep.items[it.sku.toUpperCase()];
    if (!m || it.stratOrig || wlPrChanged(it)) continue;
    const name = names.get(String(m.strategy).toLowerCase());
    if (!name) continue;
    it.strat = it.stratOrig = name;
    if (it.min === null && m.min !== null) it.min = it.minOrig = m.min;
    if (it.max === null && m.max !== null) it.max = it.maxOrig = m.max;
    n++;
  }
  if (n) { P.fromReport = rep.at; P.stratKnown = undefined; }
}
api.on('walmart:repricer', (rep) => {
  if (!wl || !wl.pr) return;
  wlPrApplyMap(rep);
  if (activePage === 'walmart' && wl.tab === 'pricing') wlRenderPricing();
});

function wlPrDiag(it) {
  if (!wlPrLosing(it)) return { k: it.winRate === null && !it.bbPrice ? 'nodata' : 'win' };
  if (!it.strat) return { k: wl.prStratKnown === false ? 'unknown' : 'none' };
  const t = wlPrTarget(it);
  if (t !== null && it.min !== null && it.min > t) return { k: 'min', t };
  if (wlPrChanged(it)) return { k: 'pending', t };
  return { k: 'other', t };
}

function wlPrWhyHtml(it, i) {
  const d = wlPrDiag(it);
  const be = wlBreakEven(it);
  if (d.k === 'win') return `<span class="wl-win">Winning${it.winRate !== null ? ` · ${Math.round(it.winRate)}%` : ''}</span>`;
  if (d.k === 'nodata') return '<span class="wl-muted">No Buy Box data from Walmart</span>';
  if (d.k === 'unknown') return '<div class="wl-why">Losing the Buy Box. Walmart didn\'t say which strategy this item is on, so check its min in Seller Center.</div>';
  if (d.k === 'none') {
    const first = wl.pr.strategies[0];
    return `<div class="wl-why">No repricer, so the price stays at <b>${wlMoney(it.priceNew)}</b>.</div>${first ? `<button type="button" class="btn btn-secondary wl-fix" data-wlpradd="${i}">Add to ${esc(first.name)}</button>` : ''}`;
  }
  if (d.k === 'min') {
    const to = Math.floor(d.t * 100 + 1e-6) / 100;
    const under = be !== null && to < be;
    return `<div class="wl-why">Your min <b>${wlMoney(it.min)}</b> stops it reaching <b>${wlMoney(d.t)}</b>.</div>
      ${under ? `<div class="wl-loss">⚠ ${wlMoney(to)} is below break-even ${wlMoney(be)} (cost ${wlMoney(it.cost)} + ${wl.pr.feePct}% fee)</div>` : ''}
      <button type="button" class="btn ${under ? 'btn-ghost wl-fix-warn' : 'btn-secondary'} wl-fix" data-wlprmin="${i}">${under ? 'Lower anyway' : 'Lower min'} to ${wlMoney(to)}</button>`;
  }
  if (d.k === 'pending') return `<div class="wl-why">Saved changes let the repricer reach ${d.t !== null ? `<b>${wlMoney(d.t)}</b>` : 'the Buy Box'}.</div>`;
  return `<div class="wl-why">Your price is at or under the Buy Box. Walmart picked another seller, usually for faster delivery or more stock.${it.repricerStatus ? ` Repricer: ${esc(it.repricerStatus.toLowerCase())}.` : ''}</div>`;
}

function wlRenderPricing() {
  const body = $('wlPrBody');
  if (!wl.pr) {
    body.innerHTML = wl.prBusy ? `<div class="wl-empty">${wlSpin}Reading prices, Buy Box and repricer from Walmart…</div>`
      : `<div class="wl-empty wl-err">${esc(wl.prErr || 'No pricing yet.')}</div><div class="wl-foot-btns"><button type="button" class="btn btn-secondary" data-wlprrefresh>Try again</button></div>`;
    $('wlPrSave').hidden = true;
    return;
  }
  const P = wl.pr;
  const all = P.items;
  const losing = all.filter(wlPrLosing);
  // catalog-only data (Walmart sent no repricer details): each strategy's
  // count is Walmart's own, and which item is in which is unknown
  const known = P.source !== 'catalog';
  if (!known) wl.prShow = 'all'; // no Buy Box data: "losing" can't be told
  // Buy Box sent but not which strategy each item is on (owner 2026-10-23:
  // all 467 read as "No strategy", IMRAN BUY BOX as 0 against 131 in Seller
  // Center): no per-item split, Walmart's own counts on the strategies
  if (P.stratKnown === undefined) P.stratKnown = known && (all.some(it => it.stratOrig) || !P.strategies.some(s => s.count > 0));
  const stratKnown = P.stratKnown;
  wl.prStratKnown = stratKnown;
  if (!stratKnown && wl.prSel === '') wl.prSel = 'all';
  const groups = [['all', 'All items', all], ...P.strategies.map(s => [s.name, s.name, all.filter(it => it.strat === s.name), s.count]), ...(stratKnown ? [['', 'No strategy', all.filter(it => !it.strat)]] : [])];
  const cards = groups.map(([key, name, list, count]) => `<button type="button" class="wl-rpcard ${wl.prSel === key ? 'is-on' : ''}" data-wlprsel="${esc(key)}">
      <span class="n" title="${esc(name)}">${esc(name)}</span><span class="c">${stratKnown || key === 'all' ? `${wlN(list.length, 'item')} · <b>${known ? `${list.filter(wlPrLosing).length} losing` : 'Buy Box unknown'}</b>` : `${wlN(count || 0, 'item')} on Walmart`}</span></button>`).join('')
    + '<button type="button" class="wl-rpcard is-add" data-wlstnew>+ New strategy</button>';
  const inSel = wl.prSel === 'all' ? all : all.filter(it => it.strat === wl.prSel);
  const st = wlPrStrat(wl.prSel);
  const head = st ? `<h3>${esc(st.name)}</h3><span>${wlRuleText(st)}, within each item's min – max${st.enabled ? '' : ' · paused'}</span><button type="button" class="wl-link wl-linkbtn" data-wlstedit="${esc(st.name)}">Edit rule</button>`
    : `<h3>${wl.prSel === '' ? 'No strategy' : 'All items'}</h3><span>${wl.prSel === '' ? 'Prices stay where you set them' : 'Every Walmart listing'}</span>`;
  const rows = inSel.filter(it => wl.prShow === 'all' || wlPrLosing(it)).sort((a, b) => wlPrLosing(b) - wlPrLosing(a));
  const nPick = [...wl.prPicked].filter(i => inSel.includes(all[i])).length;
  const stratOpts = (cur) => `${P.strategies.map(s => `<option value="${esc(s.name)}" ${s.name === cur ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}<option value="" ${!cur ? 'selected' : ''}>No strategy</option>`;
  const rep = P.repricer || {};
  const when = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const note = known ? (stratKnown ? '' : `<div class="wl-note">${rep.pendingSince
      ? `Walmart's price data doesn't say which strategy each item is on, so the app asked Walmart for its item report, which does (asked at ${when(rep.pendingSince)}). Walmart takes 15–45 minutes to make it; this page fills in by itself when it arrives. Until then each strategy shows Walmart's own count.`
      : rep.error ? `${esc(rep.error)} Each strategy shows Walmart's own count until then.`
      : "Walmart's price data doesn't say which strategy each item is on. Each strategy shows Walmart's own count."}</div>`) : `<div class="wl-note">Walmart's Pricing Insights sent back no Buy Box or repricer details for your items, so this shows your catalog prices only. Each strategy's item count is Walmart's own. You can still edit strategy rules. Press Refresh to ask again.</div>`;
  const limit = P.stale ? `<div class="wl-note">${esc(P.staleWhy)} Showing what Walmart sent ${wlAgo(P.at)}.</div>`
    : P.partial ? `<div class="wl-note">Walmart's limit on requests was reached part-way, so only ${wlN(all.length, 'item')} came back. Press Refresh in a minute for the rest.</div>` : '';
  body.innerHTML = `${limit}${note}<div class="wl-rpsum">${known ? `<b>${losing.length}</b><span class="of">of ${wlN(all.length, 'item')} losing the Buy Box</span>` : `<span class="of">${wlN(all.length, 'item')} on Walmart</span>`}
      <span class="wl-muted">Walmart data from ${wlAgo(P.at)}${P.fromReport ? ` · strategies from Walmart's item report, ${wlAgo(P.fromReport)}` : ''}</span>
      <label class="wl-muted wl-fee" title="Break-even = your cost + this Walmart referral fee">Fee for break-even <input id="wlFeePct" class="wl-in" inputmode="decimal" value="${esc(P.feePct)}">%</label>
      <button type="button" class="btn btn-ghost" data-wlprrefresh ${wl.prBusy ? 'disabled' : ''}>${wl.prBusy ? `${wlSpin}Refreshing…` : 'Refresh'}</button></div>
    <div class="wl-rpcards">${cards}</div>
    <div class="wl-rphead">${head}</div>
    <div class="wl-bar"><button type="button" class="chip-filter ${wl.prShow === 'losing' ? 'is-active' : ''}" data-wlprshow="losing">Losing <b>${inSel.filter(wlPrLosing).length}</b></button>
      <button type="button" class="chip-filter ${wl.prShow === 'all' ? 'is-active' : ''}" data-wlprshow="all">All <b>${inSel.length}</b></button><span class="wl-grow"></span>
      ${nPick ? `<label class="wl-muted">Move ${nPick} to <select id="wlPrMove" class="input"><option value="__">Pick a strategy…</option>${stratOpts('__none__')}</select></label>` : ''}</div>
    ${rows.length ? `<table class="wl-tbl wl-tbl-pr"><thead><tr><th class="wl-ck"></th><th>Item</th><th class="num">Price</th><th>Buy Box</th><th>Min – max</th><th>Strategy</th><th>Why</th></tr></thead><tbody>${rows.map(it => {
      const i = all.indexOf(it);
      const be = wlBreakEven(it);
      const mm = known && it.strat
        ? `<input class="wl-in wl-mm ${it.min !== it.minOrig ? 'is-chg' : ''} ${be !== null && it.min !== null && it.min < be ? 'is-below' : ''}" data-wlprmn="${i}" inputmode="decimal" value="${it.min !== null ? it.min.toFixed(2) : ''}" title="${be !== null ? `Break-even ${wlMoney(be)}` : 'No cost on file: add one on the Stock page to see break-even'}" aria-label="Min for ${esc(it.sku)}"> – <input class="wl-in wl-mm ${it.max !== it.maxOrig ? 'is-chg' : ''}" data-wlprmx="${i}" inputmode="decimal" value="${it.max !== null ? it.max.toFixed(2) : ''}" aria-label="Max for ${esc(it.sku)}">`
        : '<span class="wl-muted">—</span>';
      return `<tr class="${wl.prPicked.has(i) ? 'is-sel' : ''}"><td class="wl-ck"><input type="checkbox" data-wlprpick="${i}" ${wl.prPicked.has(i) ? 'checked' : ''} aria-label="Select ${esc(it.sku)}"></td>
        <td><span class="mono wl-strong">${esc(it.sku)}</span><div class="d">${esc(it.title)}</div></td>
        <td class="num">${it.strat || !stratKnown ? wlMoney(it.price) : `<input class="wl-in wl-pin ${it.priceNew !== it.price ? 'is-chg' : ''}" data-wlprp="${i}" inputmode="decimal" value="${it.priceNew !== null ? it.priceNew.toFixed(2) : ''}" aria-label="Price for ${esc(it.sku)}">`}</td>
        <td>${it.bbPrice !== null ? `<span class="${wlPrLosing(it) ? 'wl-lose' : 'wl-win'}">${wlMoney(it.bbPrice)}</span>` : '—'}${it.winRate !== null ? `<div class="d">you win ${Math.round(it.winRate)}%</div>` : ''}</td>
        <td class="wl-nowrap">${mm}</td>
        <td>${stratKnown || it.strat !== it.stratOrig ? `<select class="input wl-stsel ${it.strat !== it.stratOrig ? 'is-chg' : ''}" data-wlprst="${i}" aria-label="Strategy for ${esc(it.sku)}">${stratOpts(it.strat)}</select>` : '<span class="wl-muted">not sent by Walmart</span>'}</td>
        <td>${wlPrWhyHtml(it, i)}</td></tr>`;
    }).join('')}</tbody></table>`
    : `<div class="wl-empty"><b>${!stratKnown && st ? "Walmart didn't say which items use this strategy." : wl.prShow === 'losing' ? 'Nothing losing here.' : 'No items here.'}</b>${stratKnown && wl.prShow === 'losing' ? ' Every item in this group has the Buy Box.' : ''}</div>`}`;
  const ch = all.filter(wlPrChanged).length;
  $('wlPrSave').hidden = !ch;
  $('wlPrSave').innerHTML = `<span>${wlN(ch, 'item')} changed</span><span class="wl-grow"></span><button type="button" class="btn btn-ghost" data-wlprundo>Undo</button><button type="button" class="btn btn-primary" data-wlprsave>Save to Walmart</button>`;
}

// moving into a strategy needs a min and max: break-even (or 90% of the
// price) up to 120% of the price, both editable before Save
function wlPrAssign(it, name) {
  it.strat = name;
  if (!name) return;
  const be = wlBreakEven(it);
  const p = it.priceNew || it.price || it.bbPrice || 0;
  if (it.min === null) it.min = be !== null ? be : Math.round(p * 0.9 * 100) / 100;
  if (it.max === null || it.max < it.min) it.max = Math.max(it.min, Math.round(p * 1.2 * 100) / 100);
}

async function wlPrSave() {
  const ch = wl.pr.items.filter(wlPrChanged);
  const repricer = ch.filter(it => it.strat !== it.stratOrig || it.min !== it.minOrig || it.max !== it.maxOrig)
    .map(it => ({ sku: it.sku, strategy: it.strat, min: it.min, max: it.max }));
  const prices = ch.filter(it => !it.strat && it.priceNew !== it.price).map(it => ({ sku: it.sku, price: it.priceNew }));
  const bad = repricer.find(r => r.strategy && !(r.min > 0 && r.max >= r.min));
  if (bad) { toast(`${bad.sku}: its min must be above 0 and its max at least the min.`); return; }
  requireOwner(async () => {
    const res = await api.walmartPricingSave(repricer, prices).catch(err => ({ ok: false, error: err.message }));
    if (!wl || !wl.pr) return;
    if (!res || !res.ok) { toast((res && res.error) || 'Walmart did not take the changes.', 7000); return; }
    for (const it of ch) {
      if (prices.some(p => p.sku === it.sku) && res.failed.some(f => f.startsWith(`${it.sku}:`))) continue;
      it.stratOrig = it.strat; it.minOrig = it.min; it.maxOrig = it.max; it.price = it.priceNew;
    }
    wlRenderPricing();
    toast(res.failed.length ? `Sent, but ${res.failed.length} price${res.failed.length === 1 ? '' : 's'} failed: ${res.failed.join('; ')}`
      : `Sent to Walmart${repricer.length ? '. The repricer applies it within minutes; Refresh shows the result' : ''}.`, res.failed.length ? 9000 : 5000);
  });
}

/* strategy editor */
let wlStEdit = null; // the strategy being edited, or {} for a new one
function wlOpenStrat(name) {
  const s = name ? wlPrStrat(name) : null;
  wlStEdit = s || {};
  $('wlStTitle').textContent = s ? 'Edit strategy' : 'New strategy';
  $('wlStName').value = s ? s.name : '';
  $('wlStType').value = s ? s.type : 'Buy Box Price';
  $('wlStVal').value = s ? String(s.value) : '1';
  $('wlStUnit').value = s ? s.unit : '$';
  $('wlStErr').hidden = true;
  $('wlStDel').hidden = !s;
  $('wlStratDialog').showModal();
  $('wlStName').focus();
}
$('wlStNo').addEventListener('click', () => $('wlStratDialog').close());
$('wlStYes').addEventListener('click', async () => {
  const old = wlStEdit;
  const s = { id: old.id || '', name: $('wlStName').value.trim(), type: $('wlStType').value, unit: $('wlStUnit').value, value: Number($('wlStVal').value) || 0, enabled: old.enabled !== false };
  if (!s.name) { $('wlStName').focus(); return; }
  $('wlStYes').disabled = true;
  const res = await api.walmartSaveStrategy(s).catch(err => ({ ok: false, error: err.message }));
  $('wlStYes').disabled = false;
  if (!res || !res.ok) { $('wlStErr').textContent = (res && res.error) || 'Walmart did not take the strategy.'; $('wlStErr').hidden = false; return; }
  const saved = { ...s, ...res.strategy, count: old.count || 0 };
  const P = wl.pr;
  if (old.name) {
    P.strategies = P.strategies.map(x => (x === old ? saved : x));
    // items name their strategy: a rename follows them
    for (const it of P.items) { if (it.strat === old.name) it.strat = saved.name; if (it.stratOrig === old.name) it.stratOrig = saved.name; }
    if (wl.prSel === old.name) wl.prSel = saved.name;
  } else {
    P.strategies = [...P.strategies, saved];
    wl.prSel = saved.name;
  }
  $('wlStratDialog').close();
  toast(old.name ? `${saved.name} saved.` : `${saved.name} created. Move items into it from the table.`);
  wlRenderPricing();
});
$('wlStDel').addEventListener('click', async () => {
  const s = wlStEdit;
  if (!s || !s.id) return;
  const n = wl.prStratKnown === false ? s.count : wl.pr.items.filter(it => it.stratOrig === s.name).length;
  $('wlStratDialog').close();
  const ok = await wlConfirmAsk(`Delete ${s.name}?`, n ? `${wlN(n, 'item')} use it. Walmart takes them off the repricer, so their prices stay where they are.` : 'No items use it.', [], 'Delete');
  if (!ok) return;
  const res = await api.walmartDeleteStrategy(s.id).catch(err => ({ ok: false, error: err.message }));
  if (!res || !res.ok) { toast((res && res.error) || 'Walmart did not delete it.'); return; }
  wl.pr.strategies = wl.pr.strategies.filter(x => x !== s);
  for (const it of wl.pr.items) { if (it.strat === s.name) it.strat = ''; if (it.stratOrig === s.name) it.stratOrig = ''; }
  if (wl.prSel === s.name) wl.prSel = 'all';
  toast(`${s.name} deleted.`);
  wlRenderPricing();
});

$('wlSecPricing').addEventListener('input', (e) => {
  const t = e.target;
  const key = t.dataset.wlprmn !== undefined ? 'min' : t.dataset.wlprmx !== undefined ? 'max' : t.dataset.wlprp !== undefined ? 'priceNew' : '';
  if (!key || !wl.pr) return;
  const it = wl.pr.items[Number(t.dataset.wlprmn ?? t.dataset.wlprmx ?? t.dataset.wlprp)];
  const v = Number(t.value);
  if (!(v > 0)) return;
  it[key] = Math.round(v * 100) / 100;
  const orig = key === 'priceNew' ? it.price : it[`${key}Orig`];
  t.classList.toggle('is-chg', it[key] !== orig);
  const ch = wl.pr.items.filter(wlPrChanged).length;
  $('wlPrSave').hidden = !ch;
  if (ch) $('wlPrSave').querySelector('span').textContent = `${wlN(ch, 'item')} changed`;
});
$('wlSecPricing').addEventListener('change', (e) => {
  const t = e.target;
  if (!wl.pr) return;
  if (t.id === 'wlFeePct') {
    const v = Number(t.value);
    if (!(v >= 0 && v < 50)) { t.value = wl.pr.feePct; return; }
    wl.pr.feePct = v;
    api.getConfig().then(cfg => api.setConfig({ walmartListing: { ...(cfg.walmartListing || {}), feePct: v } })).catch(() => {});
    wlRenderPricing();
    return;
  }
  if (t.dataset.wlprst !== undefined) { wlPrAssign(wl.pr.items[Number(t.dataset.wlprst)], t.value); wlRenderPricing(); return; }
  if (t.id === 'wlPrMove' && t.value !== '__') {
    const to = t.value;
    const n = wl.prPicked.size;
    for (const i of wl.prPicked) wlPrAssign(wl.pr.items[i], to);
    wl.prPicked = new Set();
    toast(`${wlN(n, 'item')} moved. Save to send it to Walmart.`);
    wlRenderPricing();
    return;
  }
  if (t.dataset.wlprmn !== undefined || t.dataset.wlprmx !== undefined || t.dataset.wlprp !== undefined) wlRenderPricing();
});

/* ----- Incentives (Seller Center's Incentives page) ----- */

async function wlLoadInc(fresh) {
  wl.incBusy = true;
  wl.incErr = '';
  wlRenderInc();
  const res = await api.walmartIncentives().catch(err => ({ ok: false, error: err.message }));
  if (!wl) return;
  wl.incBusy = false;
  if (!res || !res.ok) wl.incErr = (res && res.error) || 'Could not read incentives from Walmart.';
  else { wl.inc = res; wl.incPicked = new Set(); wl.incSent = new Set(); }
  wlRenderInc();
  // listed prices + 90-day sales come after: the sales page through every order
  if (!res || !res.ok) return;
  wl.incX = { busy: true };
  const x = await api.walmartIncentiveExtras(!!fresh).catch(err => ({ ok: false, error: err.message }));
  if (!wl) return;
  wl.incX = x && x.ok ? x : { prices: null, sales: null, salesErr: (x && x.error) || 'Walmart did not answer.' };
  if (activePage === 'walmart' && wl.tab === 'incentives') wlRenderInc();
}

// the price before a discount: the SKU's own listed price (undefined while
// loading, null when Walmart's catalog doesn't have it)
function wlIncBefore(r) {
  const X = wl.incX;
  if (!X || X.busy) return undefined;
  const v = X.prices ? X.prices[r.sku.toUpperCase()] : null;
  return v === undefined ? null : v;
}
function wlIncSalesCell(r) {
  const X = wl.incX;
  if (!X || X.busy) return `<td class="num wl-muted">${wlSpin}</td>`;
  if (!X.sales) return `<td class="num wl-muted" title="${esc(X.salesErr || '')}">—</td>`;
  const s = X.sales[r.sku.toUpperCase()];
  return s && s.gmv > 0 ? `<td class="num"><b>${wlMoney(s.gmv)}</b><div class="d">${wlN(s.units, 'unit')}</div></td>` : '<td class="num wl-muted">No sales</td>';
}

// fees arrive as plain numbers: a percentage unless it can't be one
const wlFee = (v) => (v === null ? '—' : v > 30 ? wlMoney(v) : `${v}%`);
const wlSoon = (ymd) => !!ymd && (new Date(`${ymd}T23:59:59`).getTime() - Date.now()) < 3 * 86400000;

function wlIncRows() {
  const I = wl.inc;
  if (!I) return [];
  return wl.incProg === 'rr' ? (wl.incView.rr === 'ready' ? I.rrReady : I.rrActive) : (wl.incView.wf === 'in' ? I.wfIn : I.wfOut);
}

function wlRenderInc() {
  $('wlIncProg').innerHTML = `<button type="button" class="${wl.incProg === 'rr' ? 'is-on' : ''}" data-wlincprog="rr">Reduced referral fees</button>
    <button type="button" class="${wl.incProg === 'wf' ? 'is-on' : ''}" data-wlincprog="wf">Walmart-funded</button>`;
  if (!wl.inc) {
    $('wlIncBar').innerHTML = '';
    $('wlIncBody').innerHTML = wl.incBusy ? `<div class="wl-empty">${wlSpin}Reading incentives from Walmart…</div>`
      : `<div class="wl-empty wl-err">${esc(wl.incErr || 'No incentives yet.')}</div><div class="wl-foot-btns"><button type="button" class="btn btn-secondary" data-wlincrefresh>Try again</button></div>`;
    return;
  }
  const I = wl.inc;
  const rows = wlIncRows();
  const picked = rows.filter(r => wl.incPicked.has(r.sku) && !wl.incSent.has(r.sku));
  const chip = (view, label, n) => `<button type="button" class="chip-filter ${wl.incView[wl.incProg] === view ? 'is-active' : ''}" data-wlincview="${view}">${label} <b>${n}</b></button>`;
  let action;
  if (wl.incProg === 'rr') action = wl.incView.rr === 'ready' ? 'Enroll' : 'Unenroll';
  else action = wl.incView.wf === 'in' ? 'Opt out' : 'Opt back in';
  const wfAll = I.wfAll;
  $('wlIncBar').innerHTML = (wl.incProg === 'rr' ? chip('ready', 'Ready to enroll', I.rrReady.length) + chip('active', 'Active', I.rrActive.length)
    : chip('in', 'Enrolled', I.wfIn.length) + chip('out', 'Opted out', I.wfOut.length))
    + '<span class="wl-grow"></span>'
    + (wl.incProg === 'wf' ? `<span class="wl-muted">${wfAll ? `All items: ${wfAll.on ? 'on' : 'off'} since ${new Date(wfAll.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'All items:'}</span>
      <button type="button" class="btn btn-ghost" data-wlwfall="${wfAll && !wfAll.on ? 'on' : 'off'}">${wfAll && !wfAll.on ? 'Turn on for all items' : 'Turn off for all items'}</button>` : '')
    + `<button type="button" class="btn btn-ghost" data-wlincrefresh>Refresh</button>
      <button type="button" class="btn btn-primary" data-wlincbulk ${picked.length ? '' : 'disabled'}>${action} ${picked.length ? `${picked.length} selected` : 'selected'}</button>`;
  if (!rows.length) {
    const empty = wl.incProg === 'rr' ? (wl.incView.rr === 'ready' ? 'Walmart has no reduced-fee offers for your items right now.' : 'Items you enroll show up here.')
      : (wl.incView.wf === 'in' ? 'No items are getting a Walmart-funded discount.' : 'No items are opted out.');
    $('wlIncBody').innerHTML = `<div class="wl-empty">${empty}</div>`;
    return;
  }
  const allOn = rows.every(r => wl.incPicked.has(r.sku) || wl.incSent.has(r.sku));
  const item = (r) => `<div class="wl-incitem">${r.image ? `<img class="wl-thumb" src="${esc(r.image)}" alt="" loading="lazy" />` : '<span class="wl-thumb wl-thumb-none"></span>'}
    <div><b>${esc(r.title || r.sku)}</b><div class="d"><span class="mono">${esc(r.sku)}</span> · ${r.url ? `<a href="#" class="wl-link" data-wlopen="${esc(r.itemId)}">${esc(r.itemId)}</a>` : esc(r.itemId)}</div></div></div>`;
  const btn = (r) => wl.incSent.has(r.sku) ? '<span class="wl-pill p-wait">Sent · applies within 4 hours</span>'
    : `<button type="button" class="btn ${action === 'Enroll' || action === 'Opt back in' ? 'btn-secondary' : 'btn-ghost'}" data-wlincone="${esc(r.sku)}">${action}</button>`;
  const head = `<th class="wl-ck"><input type="checkbox" data-wlincall ${allOn ? 'checked' : ''} aria-label="Select all"></th><th>Item</th>`;
  const ck = (r) => `<td class="wl-ck"><input type="checkbox" data-wlincpick="${esc(r.sku)}" ${wl.incPicked.has(r.sku) ? 'checked' : ''} ${wl.incSent.has(r.sku) ? 'disabled' : ''} aria-label="Select ${esc(r.sku)}"></td>`;
  $('wlIncBody').innerHTML = wl.incProg === 'rr'
    ? `<table class="wl-tbl"><thead><tr>${head}<th class="num">Price</th><th class="num">Referral fee</th><th class="num" title="Item sales from your Walmart orders">Last 90 days sales</th><th class="num">Inventory</th><th>Expires</th><th></th></tr></thead><tbody>${rows.map(r => `<tr class="${wl.incPicked.has(r.sku) ? 'is-sel' : ''}">${ck(r)}<td>${item(r)}</td>
        <td class="num">${r.target !== null && r.price !== null && r.target < r.price && wl.incView.rr === 'ready' ? `<s class="wl-was">${wlMoney(r.price)}</s> <b>${wlMoney(r.target)}</b>` : `<b>${wlMoney(r.price)}</b>`}</td>
        <td class="num"><s class="wl-was">${wlFee(r.baseFee)}</s> <b class="wl-win">${wlFee(r.reducedFee)}</b></td>
        ${wlIncSalesCell(r)}<td class="num">${r.stock ?? '—'}</td><td class="${wlSoon(r.expires) ? 'wl-lose' : ''}">${wlDay(r.expires)}</td><td class="num">${btn(r)}</td></tr>`).join('')}</tbody></table>`
    : `<table class="wl-tbl"><thead><tr>${head}<th class="num" title="Your own listed price">Price before</th><th class="num" title="What shoppers pay with Walmart's discount">Price after</th><th class="num" title="Item sales from your Walmart orders">Last 90 days sales</th><th class="num">Inventory</th><th></th></tr></thead><tbody>${rows.map(r => {
        const before = wlIncBefore(r);
        const off = before && r.price !== null && before > r.price ? Math.round((before - r.price) * 100) / 100 : 0;
        return `<tr class="${wl.incPicked.has(r.sku) ? 'is-sel' : ''}">${ck(r)}<td>${item(r)}</td>
        <td class="num">${before === undefined ? `<span class="wl-muted">${wlSpin}</span>` : before === null ? '<span class="wl-muted">—</span>' : wlMoney(before)}</td>
        <td class="num"><b>${wlMoney(r.price)}</b>${off ? `<div class="d wl-win">${wlMoney(off)} off</div>` : ''}${r.ship ? `<div class="d">+ ${wlMoney(r.ship)} shipping</div>` : ''}</td>
        ${wlIncSalesCell(r)}<td class="num">${r.stock ?? '—'}</td><td class="num">${btn(r)}</td></tr>`;
      }).join('')}</tbody></table>`;
}

async function wlIncAct(skus) {
  const rows = wlIncRows().filter(r => skus.includes(r.sku) && !wl.incSent.has(r.sku));
  if (!rows.length) return;
  const n = wlN(rows.length, 'item');
  let title, text, yes, lines, run;
  if (wl.incProg === 'rr' && wl.incView.rr === 'ready') {
    title = `Enroll ${n}?`;
    text = 'Walmart sets each item to its target price. The lower fee applies while the price stays at or below it; after the offer ends the price does not go back on its own.';
    yes = 'Enroll';
    lines = rows.map(r => `<li><span class="mono">${esc(r.sku)}</span><span>${r.target !== null && r.price !== null && r.target < r.price ? `${wlMoney(r.price)} → <b>${wlMoney(r.target)}</b>` : wlMoney(r.price)} · fee ${wlFee(r.baseFee)} → ${wlFee(r.reducedFee)}</span></li>`);
    run = () => api.walmartIncentiveEnroll(rows.map(r => ({ sku: r.sku, incentiveId: r.incentiveId })), true);
  } else if (wl.incProg === 'rr') {
    title = `Unenroll ${n}?`; text = 'The standard referral fee applies again. Prices stay where they are.'; yes = 'Unenroll';
    lines = rows.map(r => `<li><span class="mono">${esc(r.sku)}</span><span>fee ${wlFee(r.reducedFee)} → ${wlFee(r.baseFee)}</span></li>`);
    run = () => api.walmartIncentiveEnroll(rows.map(r => ({ sku: r.sku, incentiveId: r.incentiveId })), false);
  } else if (wl.incView.wf === 'in') {
    title = `Opt out ${n}?`; text = 'Shoppers stop getting the Walmart-paid discount on these items.'; yes = 'Opt out';
    lines = rows.map(r => `<li><span class="mono">${esc(r.sku)}</span><span>${wlMoney(r.price)}</span></li>`);
    run = () => api.walmartWfOpt(rows.map(r => r.sku), false);
  } else {
    title = `Opt ${n} back in?`; text = 'Walmart pays the discount; your payout does not change.'; yes = 'Opt back in';
    lines = rows.map(r => `<li><span class="mono">${esc(r.sku)}</span><span>${wlMoney(r.price)}</span></li>`);
    run = () => api.walmartWfOpt(rows.map(r => r.sku), true);
  }
  if (!(await wlConfirmAsk(title, text, lines, yes))) return;
  requireOwner(async () => {
    const res = await run().catch(err => ({ ok: false, error: err.message }));
    if (!wl) return;
    if (!res || !res.ok) { toast((res && res.error) || 'Walmart did not take it.', 7000); return; }
    for (const r of rows) { wl.incSent.add(r.sku); wl.incPicked.delete(r.sku); }
    toast(`Sent to Walmart. It applies within 4 hours; Refresh shows it then.`, 6000);
    wlRenderInc();
  });
}

/* ----- one click handler for the whole tab ----- */

$('walmartPage').addEventListener('click', async (e) => {
  if (!wl) return;
  const t = e.target;
  const hit = (sel) => t.closest(sel);
  let el;
  if ((el = hit('[data-wltab]'))) { wlShowTab(el.dataset.wltab); return; }
  if (hit('[data-wlsettings]')) { openSettings(); return; }
  if ((el = hit('[data-wlnav]'))) { api.wmsiteNav(el.dataset.wlnav); return; }
  if ((el = hit('[data-wllist]'))) {
    const it = ((wl.lite && wl.lite.items) || []).find(x => x.itemId === el.dataset.wllist);
    if (it) wlPickItem({ itemId: it.itemId, title: it.title, price: it.price, image: it.image });
    wlRenderLite();
    return;
  }
  if ((el = hit('[data-wlpvvar]')) && wl.pv && wl.pv.data) {
    const v = ((wl.pv.data.variants && wl.pv.data.variants.list) || []).find(x => x.itemId === el.dataset.wlpvvar);
    const base = wl.pv.data.title || wl.pv.it.title || '';
    if (v) { const back = wl.pv.scroll; wlOpenProduct({ itemId: v.itemId, title: '', price: v.price || 0, image: '', rating: null, reviews: null, seller: '', base }); wl.pv.scroll = back; }
    return;
  }
  if (hit('[data-wlpvback]')) { const y = wl.pv ? wl.pv.scroll : 0; wl.pv = null; wlRenderLite(); $('wlRes').scrollTop = y; return; }
  if ((el = hit('#wlRes .wl-lc')) && !wl.pv) {
    const i = [...$('wlRes').querySelectorAll('.wl-lc')].indexOf(el);
    const it = wl.lite && wl.lite.items[i];
    if (it) wlOpenProduct(it);
    return;
  }
  if ((el = hit('[data-wlpg]'))) { if (wl.lite) wlLiteSearch(wl.lite.q, Math.max(1, wl.lite.page + Number(el.dataset.wlpg))); return; }
  if (hit('[data-wltopage]')) {
    e.preventDefault();
    const r = await api.wmsiteGo((wl.lite && wl.lite.q) || $('wlQ').value.trim() || 'walmart').catch(() => null);
    if (r && r.ok) { wl.mode = 'page'; wl.site.opened = true; wlRenderSiteBar(); wlSiteSync(); }
    return;
  }
  if (hit('[data-wltolite]')) { wl.mode = 'lite'; wlRenderSiteBar(); wlRenderLite(); wlSiteSync(); return; }
  if ((el = hit('[data-wlopen]'))) {
    e.preventDefault();
    const r = await api.wmsiteGo(el.dataset.wlopen).catch(() => null);
    if (r && r.ok) { wl.mode = 'page'; wl.site.opened = true; wlShowTab('list'); }
    return;
  }
  // List
  if (hit('[data-wlunpick]')) { wl.pick = null; wl.form = null; wl.det = null; wlRenderOffer(); return; }
  if (hit('[data-wlupccheck]')) { wlCheckUpc(); return; }
  if (hit('[data-wladd]')) {
    const bad = wlFormProblem();
    if (bad) { toast(bad); return; }
    const f = wl.form;
    const p = wl.pick;
    const before = wlSentBefore(f.sku.trim());
    if (before) toast(`${f.sku.trim()} was already sent to Walmart on ${new Date(before.at).toLocaleDateString()}: check Uploads before sending it again.`, 7000);
    wl.batch.push({
      sku: f.sku.trim(), itemId: p.itemId, title: p.title, image: p.image, upc: f.upc,
      price: Math.round(Number(f.price) * 100) / 100, qty: Number(f.qty), shipLb: Number(f.shipLb),
      condition: f.cond, mainImageUrl: f.cond === 'New' ? '' : f.photo.trim(),
    });
    wlSaveBatch();
    if (!before) toast(`${f.sku.trim()} added to the batch.`);
    wl.pick = null; wl.form = null; wl.det = null;
    wlRenderOffer();
    wlRenderTray();
    return;
  }
  if ((el = hit('[data-wlbatchrm]'))) { wl.batch.splice(Number(el.dataset.wlbatchrm), 1); wlSaveBatch(); wlRenderTray(); return; }
  if (hit('[data-wlsend]')) { if (wl.batch.length) wlSendBatch(); return; }
  // Uploads
  if ((el = hit('[data-wlupf]'))) { wl.upFilter = el.dataset.wlupf; wlRenderUploads(); return; }
  if (hit('[data-wluprefresh]')) { wlLoadFeeds(true); return; }
  if ((el = hit('[data-wlmap]'))) { const [fid, sku] = el.dataset.wlmap.split('|'); wlOpenMap(fid, sku); return; }
  if ((el = hit('[data-wlresend]'))) {
    const [fid, sku] = el.dataset.wlresend.split('|');
    const f = (wl.feeds || []).find(x => x.feedId === fid);
    const o = f && f.offers.find(x => x.sku === sku);
    if (!o) return;
    toast('Fix what Walmart turned down, then add it to the batch again.', 6000);
    wlPickItem({ itemId: o.itemId, title: o.title, price: o.price, image: o.image }, o);
    return;
  }
  // Pricing
  if ((el = hit('[data-wlprsel]'))) { wl.prSel = el.dataset.wlprsel; wl.prShow = 'losing'; wl.prPicked = new Set(); wlRenderPricing(); return; }
  if ((el = hit('[data-wlprshow]'))) { wl.prShow = el.dataset.wlprshow; wlRenderPricing(); return; }
  if (hit('[data-wlprrefresh]')) { wlLoadPricing(); return; }
  if ((el = hit('[data-wlprpick]'))) { const i = Number(el.dataset.wlprpick); if (wl.prPicked.has(i)) wl.prPicked.delete(i); else wl.prPicked.add(i); wlRenderPricing(); return; }
  if ((el = hit('[data-wlprmin]'))) { const it = wl.pr.items[Number(el.dataset.wlprmin)]; it.min = Math.floor(wlPrTarget(it) * 100 + 1e-6) / 100; wlRenderPricing(); return; }
  if ((el = hit('[data-wlpradd]'))) { wlPrAssign(wl.pr.items[Number(el.dataset.wlpradd)], wl.pr.strategies[0].name); wlRenderPricing(); return; }
  if (hit('[data-wlprundo]')) { for (const it of wl.pr.items) { it.strat = it.stratOrig; it.min = it.minOrig; it.max = it.maxOrig; it.priceNew = it.price; } wlRenderPricing(); return; }
  if (hit('[data-wlprsave]')) { wlPrSave(); return; }
  if (hit('[data-wlstnew]')) { wlOpenStrat(null); return; }
  if ((el = hit('[data-wlstedit]'))) { wlOpenStrat(el.dataset.wlstedit); return; }
  // Incentives
  if ((el = hit('[data-wlincprog]'))) { wl.incProg = el.dataset.wlincprog; wl.incPicked = new Set(); wlRenderInc(); return; }
  if ((el = hit('[data-wlincview]'))) { wl.incView[wl.incProg] = el.dataset.wlincview; wl.incPicked = new Set(); wlRenderInc(); return; }
  if (hit('[data-wlincrefresh]')) { wlLoadInc(true); return; }
  if ((el = hit('[data-wlincpick]'))) { const s = el.dataset.wlincpick; if (wl.incPicked.has(s)) wl.incPicked.delete(s); else wl.incPicked.add(s); wlRenderInc(); return; }
  if (hit('[data-wlincall]')) {
    const rows = wlIncRows().filter(r => !wl.incSent.has(r.sku));
    const on = !rows.every(r => wl.incPicked.has(r.sku));
    wl.incPicked = new Set(on ? rows.map(r => r.sku) : []);
    wlRenderInc();
    return;
  }
  if ((el = hit('[data-wlincone]'))) { wlIncAct([el.dataset.wlincone]); return; }
  if (hit('[data-wlincbulk]')) { wlIncAct([...wl.incPicked]); return; }
  if ((el = hit('[data-wlwfall]'))) {
    const on = el.dataset.wlwfall === 'on';
    const ok = await wlConfirmAsk(on ? 'Turn Walmart-funded discounts on for all items?' : 'Turn Walmart-funded discounts off for all items?',
      `${on ? 'Walmart may add a discount it pays for to any eligible item.' : 'No item gets a Walmart-paid discount, including ones getting it now.'} Walmart locks this setting for 4 hours after a change.`, [], on ? 'Turn on' : 'Turn off');
    if (!ok) return;
    requireOwner(async () => {
      const res = await api.walmartWfAll(on).catch(err => ({ ok: false, error: err.message }));
      if (!wl || !wl.inc) return;
      if (!res || !res.ok) { toast((res && res.error) || 'Walmart did not take it.', 7000); return; }
      wl.inc.wfAll = res.wfAll;
      toast(`Walmart-funded discounts turned ${res.on ? 'on' : 'off'} for all items. Locked for 4 hours.`, 6000);
      wlRenderInc();
    });
  }
});


/* ==================== Overview tab ==================== */
// Three columns (owner 2026-09-22; approved design variants/overview-3col.html,
// C1, with Sold moved to the left): Sold today (every SKU and its units,
// Excel-style), Send to WFS (with Send | Ignore per SKU and the shipments on
// their way), Running low (with an order quantity from the sales pace).

/* ==================== Overview: the status queue (design 1a, owner-approved 2026-10-08) ====================
   Three big counts (out / running low / selling fast) and ONE urgency-ordered
   list; a row expands into a 30-day sales chart, week/month totals and the
   marketplace split. Send to WFS is gone. Sold today stays as the right card.
   Handoff: design_handoff_overview_1a/README.md (Claude Design). */
let ovData = null;
let ovUpdatedAt = null; // when the numbers last came back
let ovFetching = false;
let ovError = ''; // the last fetch's failure, shown in the header
let ovQuickTimer = null;
let ovOpenSku = null; // the one expanded row
let ovShowWatch = false;
let ovFilter = 'buy'; // the Overview opens on What to buy (owner 2026-10-30) · all | buy | out | low | fast | was (owner 2026-10-13: the Buy now cut; 2026-10-14: Was selling)
// Was selling (owner 2026-10-14): the slider's monthly minimum and the
// "and now" choice, kept per computer
let ovWasMin = (() => { try { const v = Number(localStorage.getItem('ovWasMin')); return v >= 5 ? v : 10; } catch { return 10; } })();
let ovWasMode = (() => { try { return localStorage.getItem('ovWasMode') === 'idle' ? 'idle' : 'out'; } catch { return 'out'; } })();
const ovWasRows = (p) => ((p && p.was) || []).filter(r => r.pace >= ovWasMin && (ovWasMode === 'idle' ? (r.daysSince == null || r.daysSince >= 14) : r.onHand <= 0));
const OV_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ovMonName = (ym) => OV_MON[Number(String(ym).slice(5, 7)) - 1] || '';
function ovWasRowHtml(r) {
  const u = r.units || []; const max = Math.max(...u.map(x => Number(x) || 0), 1);
  const bars = `<span class="ovq-ws">${u.map((v, i) => `<i class="${i === u.length - 1 ? 'is-now' : ''}" title="${esc(ovMonName((r.months || [])[i]))}: ${ovN(Number(v) || 0)}"><b class="h${Math.max(1, Math.round((Number(v) || 0) / max * 9))}"></b></i>`).join('')}</span>`;
  const lab = r.months && r.months.length ? `${ovMonName(r.months[0])} → ${ovMonName(r.months[r.months.length - 1])}` : '';
  const since = r.onHand <= 0 ? (r.last ? `out since ${esc(r.last)}` : 'out of stock') : (r.last ? `last sale ${esc(r.last)}` : 'no sale on record');
  const days = r.daysSince != null ? ` · ${r.daysSince} day${r.daysSince === 1 ? '' : 's'}` : '';
  return `<div class="ovq-item"><div class="ovq-row is-was">
    <div><span class="ovq-badge was">Was selling</span></div>
    <div class="ovq-who"><div class="ovq-skuline"><span class="ovq-sku mono" data-ovsku="${esc(r.sku)}" title="Open in Stock">${esc(r.sku)}</span></div><div class="ovq-title">${esc(r.title || '')}</div></div>
    <div class="ovq-l1">Used to sell <b>${ovN(r.pace)}</b> a month<div class="ovq-why">${r.range ? esc(r.range) + ' · ' : ''}${since}${days}${r.onHand > 0 ? ` · ${ovN(r.onHand)} on hand` : ''}</div></div>
    <div class="ovq-wspark">${bars}<span class="ovq-wspark-l">${esc(lab)}</span></div>
    <span class="ovq-chev-blank"></span>
  </div></div>`;
}
function ovWasBarHtml(p) {
  const note = p && p.wasReady ? '' : p && p.wasHeld ? ` <span class="rc-muted">· ${p.wasHeld} of 6 months read so far${p.wasBusy ? ', reading the rest' : ''}</span>` : ' <span class="rc-muted">· reading six months of sales from Linnworks, back in a few minutes</span>';
  return `<div class="ovq-wbar"><span class="ovq-wbar-t">Used to sell at least</span><input type="number" class="ovq-wval mono" id="ovWasVal" min="1" max="5000" step="1" value="${ovWasMin}" aria-label="Units a month"><span class="ovq-wbar-t">units a month</span>
    <span class="ovq-wslider"><input type="range" id="ovWasRange" min="5" max="200" step="5" value="${ovWasMin}" aria-label="Units a month"><span class="ovq-wticks"><span>5</span><span>50</span><span>100</span><span>200</span></span></span>
    <span class="ovq-wbar-t">and now</span><span class="ovq-wseg"><button type="button" class="${ovWasMode === 'out' ? 'is-on' : ''}" data-ovwasmode="out">out of stock</button><button type="button" class="${ovWasMode === 'idle' ? 'is-on' : ''}" data-ovwasmode="idle">not selling</button></span>${note}</div>`;
}
function ovWasRepaint() {
  const p = ovPlan(); const rows = ovWasRows(p);
  const box = $('ovWasRows'); if (box) box.innerHTML = rows.length ? rows.map(ovWasRowHtml).join('') : `<div class="ovq-note">${p && p.wasReady ? `Nothing used to sell ${ovN(ovWasMin)} a month and is ${ovWasMode === 'idle' ? 'not selling now' : 'out of stock now'}.` : 'The six months of sales are still being read.'}</div>`;
  const v = $('ovWasVal'); if (v && document.activeElement !== v) v.value = String(ovWasMin);
  const rr = $('ovWasRange'); if (rr && document.activeElement !== rr) rr.value = String(Math.min(200, Math.max(5, ovWasMin)));
  const chip = document.querySelector('[data-ovfilter="was"] b'); if (chip) chip.textContent = String(rows.length);
  const r = $('ovWasRange'); if (r) r.style.setProperty('--pct', `${Math.round((ovWasMin - 5) / 195 * 100)}%`);
  const n = $('ovWasN'); if (n) n.textContent = rows.length ? `${rows.length} SKU${rows.length === 1 ? '' : 's'}` : '';
}
let ovTick = null; // 1s ticker for the elapsed time while the first pass runs
const ovSeries = {}; // sku -> { s, max } for the chart hover

const OV_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const OV_WDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const OV_MK = [['walmart', 'Walmart'], ['ebay', 'eBay'], ['temu', 'Temu']];
const ovTime = (d) => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const ovDayAgo = (n) => { const d = new Date(Date.now() - n * 86400000); return `${OV_MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; };
const ovN = (n) => Number(n || 0).toLocaleString();

function enterOverview() {
  const d = new Date();
  $('ovDate').textContent = `${OV_WDAYS[d.getDay()]}, ${OV_MONTHS[d.getMonth()]} ${d.getDate()}`;
  ovApplyTab();
  ovRenderAll();
  ovFetch();
  // warm the Sent to WFS tab (and its count) from the 10-minute cache
  ovWfsFetch();
}

// the main process answers within seconds (the 30-day sales walk runs behind
// the page and reports its stage), but a reply that never comes must not pin
// the page on "Loading…" forever: 30s, then the header says so and the next
// poll tries again
async function ovFetch() {
  if (ovFetching) return;
  ovFetching = true;
  try {
    let r;
    try {
      r = await Promise.race([
        api.overviewData(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('The Overview did not answer in 30 seconds.')), 30000)),
      ]);
    } catch (e) { r = { ok: false, error: (e && e.message) || 'Could not load the Overview.' }; }
    if (r && r.ok) {
      ovData = r;
      ovError = '';
      ovUpdatedAt = new Date();
    } else {
      ovError = (r && r.error) || 'Could not load the Overview.';
    }
    if (activePage === 'overview') ovRenderAll();
  } finally {
    ovFetching = false;
  }
  // still crunching (or the fetch failed before any data): poll again soon
  // so the page fills the moment the pass finishes
  clearTimeout(ovQuickTimer);
  const waiting = ovError ? !ovData : !!(ovData && (ovData.moneyPending || ovData.livePending));
  if (waiting && activePage === 'overview') ovQuickTimer = setTimeout(ovFetch, ovError ? 10000 : 4000);
}

// refresh every minute on the page, and right after a capture lands
setInterval(() => { if (activePage === 'overview') ovFetch(); }, 60000);
api.on('order:detected', () => { if (activePage === 'overview') setTimeout(ovFetch, 800); });
api.on('orders:imported', () => { if (activePage === 'overview') ovFetch(); });

const ovPlan = () => (ovData && ovData.stockPlan) || null;
const ovReady = () => { const p = ovPlan(); return !!(p && p.ready); };
const ovLoading = () => !!(ovData && !ovReady() && ovData.moneyPending);
const ovClear = () => { const p = ovPlan(); return !!(p && p.ready && !p.counts.out && !p.counts.low); };
// "Linnworks refused the request (rate limit)" — the reason in two words
function ovReason(err) {
  const e = String(err || '');
  if (/429|rate limit|too many/i.test(e)) return 'rate limit';
  if (/401|403|auth|credential|token/i.test(e)) return 'bad credentials';
  if (/timeout|timed out|ETIMEDOUT|ECONN|network|fetch failed|did not answer/i.test(e)) return 'no connection';
  return e.length > 48 ? `${e.slice(0, 46)}…` : e || 'error';
}

function ovRenderAll() {
  // header note
  const upd = $('ovUpdated');
  upd.classList.toggle('is-err', !!ovError && !ovData);
  upd.title = ovError || '';
  upd.textContent = ovError && !ovData ? `Could not load: ${ovError}`
    : ovLoading() ? `Started ${ovTime(ovData.moneyPending.since || Date.now())}`
      : ovData && ovData.staleError ? `Updated ${ovTime(ovData.staleError.at)}`
        : ovUpdatedAt ? `Updated ${ovTime(ovUpdatedAt)}` : '';
  // banner: a refresh that failed while older figures stand
  const banner = $('ovBanner');
  const se = ovData && ovData.staleError;
  if (se) {
    banner.textContent = `Linnworks refused the request (${ovReason(se.error)}). Showing figures from ${ovTime(se.at)} — retrying in ${se.retryIn}s, or press Refresh.`;
    banner.hidden = false;
  } else if (ovError && ovData) {
    banner.textContent = `The last refresh failed (${ovReason(ovError)}). Showing figures from ${ovTime(ovUpdatedAt || Date.now())} — the next try is in a minute, or press Refresh.`;
    banner.hidden = false;
  } else banner.hidden = true;
  ovRenderTop();
  ovRenderList();
  ovRenderSold();
  ovRenderTabs();
  ovTicker();
}

function ovElapsed(since) {
  const secs = since ? Math.max(0, Math.round((Date.now() - since) / 1000)) : 0;
  return secs >= 60 ? `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s elapsed` : `${secs}s elapsed`;
}
// the elapsed time and the bar move every second while the first pass runs
function ovTicker() {
  clearInterval(ovTick);
  ovTick = null;
  if (!ovLoading() || activePage !== 'overview') return;
  ovTick = setInterval(() => {
    if (!ovLoading() || activePage !== 'overview') { clearInterval(ovTick); ovTick = null; return; }
    const el = $('ovTop').querySelector('.ovq-elapsed');
    if (el) el.textContent = ovElapsed(ovData.moneyPending.since);
  }, 1000);
}

function ovRenderTop() {
  const box = $('ovTop');
  const p = ovPlan();
  if (!ovData) {
    box.innerHTML = `<div class="ovq-load"><div class="ovq-load-h"><span class="t">${ovError ? esc(ovError) : 'Loading…'}</span></div></div>`;
    return;
  }
  if (ovLoading()) {
    const mp = ovData.moneyPending;
    // the trailing dots animate from the stylesheet (.ovq-load-h .t::after)
    const head = { sales: 'Reading 30 days of sales', inventory: 'Reading the inventory', pace: 'Working out what’s out, low and selling fast' }[mp.stage] || 'Getting stock levels ready';
    box.innerHTML = `<div class="ovq-load">
      <div class="ovq-load-h"><span class="t">${head}</span><span class="d mono">${esc(mp.detail || '')}</span></div>
      <div class="ovq-load-bar"><div class="ovq-track"><div class="ovq-fill"></div></div><span class="ovq-elapsed mono">${ovElapsed(mp.since)}</span></div>
    </div>`;
    box.querySelector('.ovq-fill').style.width = `${Math.round(Math.max(0.02, Math.min(1, mp.frac || 0)) * 100)}%`;
    return;
  }
  if (!p || !p.ready) {
    const err = ovData.moneyError || 'Stock levels are not ready yet.';
    box.innerHTML = `<div class="ovq-banner is-inline">Linnworks refused the request (${esc(ovReason(err))}).${ovData.moneyRetryIn ? ` Retrying in ${ovData.moneyRetryIn}s, or press Refresh.` : ' Press Refresh to try again.'}</div>`;
    return;
  }
  if (ovClear()) {
    box.innerHTML = `<div class="ovq-clear">
      <div class="ovq-clear-ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <div><div class="ovq-clear-h">Nothing out, nothing running low</div>
      <div class="ovq-clear-s">Every SKU has more than ${p.leadDays} days on the shelf — longer than a new order takes to land.</div></div>
    </div>`;
    return;
  }
  const c = p.counts;
  box.innerHTML = `<div class="ovq-counts">
    <div><span class="n mono r">${c.out}</span><span class="l">out of stock</span></div>
    <div><span class="n mono a">${c.low}</span><span class="l">running low</span></div>
    <div><span class="n mono b">${c.fast}</span><span class="l">selling fast</span></div>
    <div><span class="n mono g">${c.buy || 0}</span><span class="l">to buy now</span></div>
  </div>`;
}

const OV_CHEV = '<svg class="ovq-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const OV_FLAME = '<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.2 1-3.8 2.3-5 .2 1.6 1 2.7 2.2 3.2C11 8.5 11.3 5 12 2z"/></svg>';
const OV_CHECK = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function ovPhrase(r) {
  if (r.kind === 'out') return r.last ? `Out since ${esc(r.last)}` : 'Out of stock';
  if (r.kind === 'fast') return `Up ${r.pct}%`;
  // a watch row at zero sold too slowly for the Out group (under one a week)
  if (r.avail + r.atWfs <= 0) return `Out of stock · slow seller, ${r.sold30} sold in 30 days`;
  return `${r.daysLeft} day${r.daysLeft === 1 ? '' : 's'} left`;
}

function ovRowHtml(r, open, hotAt) {
  const badge = { out: 'Out', low: 'Low', fast: 'Fast', watch: 'Watch', stock: 'Stock' }[r.kind] || 'Stock';
  const hot = r.perDay > hotAt ? `<span class="ovq-hot" title="Hot — sells more than ${hotAt} a day">${OV_FLAME}Hot</span>` : '';
  return `<div class="ovq-item">
    <div class="ovq-row${open ? ' is-open' : ''}" data-ovtoggle="${esc(r.sku)}">
      <div><span class="ovq-badge ${r.kind}">${badge}</span></div>
      <div class="ovq-who"><div class="ovq-skuline"><span class="ovq-sku mono" data-ovsku="${esc(r.sku)}" title="Open in Stock">${esc(r.sku)}</span>${hot}</div><div class="ovq-title">${esc(r.title || '')}</div></div>
      <div class="ovq-l1">${ovPhrase(r)}</div>
      ${OV_CHEV}
    </div>
    ${open ? ovPanelHtml(r) : ''}
  </div>`;
}

function ovPanelHtml(r) {
  const s = Array.isArray(r.series) && r.series.length === 30 ? r.series.map(v => Number(v) || 0) : new Array(30).fill(0);
  const max = Math.max(...s, 1);
  const y = (v) => (116 - v / max * 104).toFixed(1);
  const pts = s.map((v, i) => `${(i / 29 * 600).toFixed(1)},${y(v)}`).join(' ');
  const pd = r.sold30 / 30;
  const pr = r.recent / 14;
  const pp = r.prior / 16;
  const pct = r.pct;
  ovSeries[r.sku] = { s, max };
  const paceCls = pct >= 20 ? 'b' : pct <= -20 ? 'r' : '';
  const split = r.split || {};
  const tot = OV_MK.reduce((a, [k]) => a + (Number(split[k]) || 0), 0);
  const mk = OV_MK.map(([k, name]) => {
    const n = Number(split[k]) || 0;
    return `<span class="ovq-mk-it${n ? '' : ' is-zero'}"><i class="cn-${k}"></i>${name}<b class="mono">${ovN(n)}</b><small class="mono">${tot ? Math.round(n / tot * 100) : 0}%</small></span>`;
  }).join('');
  return `<div class="ovq-panel"><div class="ovq-panel-clip"><div class="ovq-panel-in">
    <div class="ovq-chartwrap">
      <div class="ovq-legend"><span class="lbl">Units sold per day · last 30 days</span><span class="key"><i class="avg"></i>30-day average</span><span class="key"><i class="band"></i>Last 14 days</span></div>
      <div class="ovq-chart" data-ovchart="${esc(r.sku)}">
        <svg viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true">
          <rect class="band" x="310" y="0" width="290" height="120"/>
          <line class="avg" x1="0" x2="600" y1="${y(pd)}" y2="${y(pd)}" vector-effect="non-scaling-stroke"/>
          <g class="ovq-draw"><polygon class="area" points="0,120 ${pts} 600,120"/><polyline class="line" points="${pts}" vector-effect="non-scaling-stroke"/></g>
        </svg>
        <span class="ovq-ymax mono">${max}/day</span>
        <div class="ovq-guide" hidden></div><div class="ovq-dot" hidden></div>
        <div class="ovq-tip" hidden><span class="d"></span><span class="v mono"></span></div>
        <div class="ovq-hit"></div>
      </div>
      <div class="ovq-xlabels mono"><span>${ovDayAgo(29)}</span><span>${ovDayAgo(14)}</span><span>Today</span></div>
    </div>
    <div class="ovq-figs">
      <div><div class="k">Per day</div><div class="v mono big">${pd.toFixed(1)}</div><div class="s">30-day avg</div></div>
      <div><div class="k">This week</div><div class="v mono big">${ovN(s.slice(-7).reduce((a, b) => a + b, 0))}</div><div class="s">last 7 days</div></div>
      <div><div class="k">This month</div><div class="v mono">${ovN(r.sold30)}</div><div class="s">last 30 days</div></div>
      <div><div class="k">Pace</div><div class="v mono ${paceCls}">${pct > 0 ? '+' : ''}${pct}%</div><div class="s mono">${pr.toFixed(1)} vs ${pp.toFixed(1)}</div></div>
    </div>
    <div class="ovq-mk"><span class="lbl">By marketplace · 30 days</span>${mk}${r.kind !== 'watch' ? `<button class="ovq-dismiss" data-ovignore="${esc(r.sku)}" data-pace="${Number(r.perDay) || 0}" title="Take this SKU off the list for ${(ovPlan() && ovPlan().ignoreDays) || 7} days — it comes back sooner if it starts selling half again as fast">Dismiss for ${(ovPlan() && ovPlan().ignoreDays) || 7} days</button>` : ''}</div>
  </div></div></div>`;
}

// What to buy (owner 2026-10-30, approved mock-up variants/ov-buylist.html):
// the Black Friday buy-list PDF as the tab - Buy now / Buy next / Then,
// # SKU Sold/week Left Buy, a total under each table. No header and rows
// don't open: a SKU drops off the list once it is stocked enough.
let ovBuySlow = false;
function ovBuyTable(rows, total) {
  const body = rows.map(r => `<tr><td class="rank mono">${r.rank || ''}</td><td class="l sku mono"><span data-ovsku="${esc(r.sku)}" title="Open in Stock">${esc(r.sku)}</span>${r.dropship ? '<span class="ovb-ds">Dropship</span>' : ''}</td><td class="mono">${r.week}</td><td class="mono${r.left <= 0 ? ' is-zero' : ''}" title="${r.due ? `${ovN(r.due)} more due in on purchase orders` : ''}">${ovN(r.left)}</td><td class="buy mono">${ovN(r.buy)}</td></tr>`).join('');
  const foot = total ? `<tfoot><tr><td></td><td class="l">Total</td><td></td><td></td><td class="buy mono">${ovN(rows.reduce((t, r) => t + r.buy, 0))}</td></tr></tfoot>` : '';
  return `<table class="ovb-table"><colgroup><col class="c-rank"><col><col class="c-num"><col class="c-num"><col class="c-buy"></colgroup>
    <thead><tr><th>#</th><th class="l">SKU</th><th>Sold / week</th><th>Left</th><th>Buy</th></tr></thead><tbody>${body}</tbody>${foot}</table>`;
}
function ovBuyHtml(p) {
  const bp = p.buyPlan || { sections: [], slow: [], skus: 0, units: 0, settings: {} };
  const st = bp.settings || {};
  const tables = bp.skus
    ? bp.sections.map(sec => `<div class="ovb-sec ovb-${sec.key}"><h2>${esc(sec.title)}</h2><p class="why">${esc(sec.why)}</p>${sec.rows.length ? ovBuyTable(sec.rows, true) : '<p class="why">Nothing in this group.</p>'}</div>`).join('')
    : `<div class="ovq-note">Nothing to buy: every SKU selling ${st.minWeek}+ a week has enough left and due in${st.peakOn ? ` to get through ${esc(st.peakName)} week` : ` for ${st.targetDays} days`}.</div>`;
  const slow = ovBuySlow && bp.slow.length ? `<div class="ovb-sec ovb-slow"><h2>Slow sellers</h2><p class="why">Out of stock, selling under ${st.minWeek} a week</p>${ovBuyTable(bp.slow, true)}</div>` : '';
  const foot = `<div class="ovq-foot">
    ${bp.skus ? '<button class="ovq-link" data-ovbuyxlsx>Download this list as Excel</button>' : ''}
    ${bp.slow.length ? `<button class="ovq-link" data-ovbuyslow>${ovBuySlow ? 'Hide slow sellers' : `Slow sellers (under ${st.minWeek} a week) →`}</button>` : ''}
    <span class="ovb-tot">All ${ovN(bp.skus)} SKUs: <b class="mono">${ovN(bp.units)}</b> units</span>
  </div>`;
  const buyRule = st.peakOn
    ? `enough to sell at the normal pace ${st.normalDays ? `until ${esc(st.peakStartLabel)}` : 'now'}, then ${st.peakMultiplier}× that pace through ${esc(st.peakEndLabel)} (${esc(st.peakName)} week)`
    : `enough for ${st.targetDays} days at today's pace`;
  const how = `<p class="ovb-how">Sold / week: the best of the last 14, 30 and 60 days' averages. Left: the warehouse + WFS (dropship pad not counted). Buy: ${buyRule}, less what's left and due in on purchase orders, rounded up to 5. A SKU leaves this list as soon as it's stocked enough. Only brand-new SKUs selling ${st.minWeek}+ a week${st.exclude ? `, leaving out ${esc(st.exclude)}` : ''} (Settings › Stock).</p>`;
  return `<div class="ovb">${tables}${slow}</div>${foot}${how}`;
}

function ovRenderList() {
  const box = $('ovList');
  const p = ovPlan();
  const lead = (p && p.leadDays) || 7;
  const cover = (p && p.coverDays) || 21;
  const buyMode = ovFilter === 'buy';
  const wasMode = ovFilter === 'was';
  // one label whatever the chip, so the chips never shift (owner 2026-10-13)
  const label = ovLoading() ? 'Getting stock levels ready' : buyMode ? 'What to buy' : ovClear() && !wasMode ? 'Selling fast — no action needed yet' : 'Needs attention';
  const nBuy = p && p.counts ? p.counts.buy || 0 : 0;
  const nWas = ovWasRows(p).length;
  // Buy now left the chips for its own menu tab (owner 2026-10-27)
  const chips = p && p.ready && !buyMode ? `<div class="ovq-filter">${[['all', 'All'], ['out', 'Out'], ['low', 'Low'], ['fast', 'Fast'], ['was', 'Was selling']].map(([k, t]) =>
    `<button type="button" class="ovq-fchip${ovFilter === k ? ' is-on' : ''}" data-ovfilter="${k}">${t}${k === 'was' ? `<b>${nWas}</b>` : ''}</button>`).join('')}</div>` : '';
  const sub = buyMode ? 'last 60 days of sales' : wasMode ? 'best 3 of the last 6 months, averaged' : `Lead time ${lead} days · target ${lead + cover} days on hand`;
  const head = `<div class="ovq-card-h"><span class="lbl">${label}</span>${chips}<span class="sub">${sub}</span></div>`;
  if (!ovData) { box.innerHTML = `${head}<div class="ovq-note">${ovError ? esc(ovError) : 'Loading…'}</div>`; return; }
  if (ovLoading()) {
    const mp = ovData.moneyPending;
    const stageIx = { sales: 0, inventory: 1, pace: 2 }[mp.stage] ?? 0;
    const steps = [
      ['Sales history, last 30 days', stageIx === 0 ? mp.detail : ''],
      ['Live inventory read', stageIx > 1 && mp.inventoryCount ? `${ovN(mp.inventoryCount)} SKUs` : stageIx === 1 ? mp.detail : ''],
      ['Work out what’s out, low and selling fast', ''],
    ];
    box.innerHTML = `${head}<div class="ovq-steps">
      ${steps.map(([t, d], i) => {
        const st = i < stageIx ? 'done' : i === stageIx ? 'cur' : 'todo';
        const ico = st === 'done' ? `<span class="ovq-step-ico done">${OV_CHECK}</span>` : st === 'cur' ? '<span class="ovq-step-ico cur"><i></i></span>' : '<span class="ovq-step-ico todo"></span>';
        return `<div class="ovq-step ${st}">${ico}<span class="t">${t}</span>${d ? `<span class="d mono">${esc(d)}</span>` : ''}</div>`;
      }).join('')}
      <div class="ovq-step-note">This long read only happens the first time a station opens the Overview. After that, stock levels refresh every 10 minutes in the background. Today’s sales are already in.</div>
    </div>`;
    return;
  }
  if (!p || !p.ready) {
    box.innerHTML = `${head}<div class="ovq-note">Stock levels will show here once Linnworks answers.</div>`;
    return;
  }
  if (buyMode) { box.innerHTML = ovBuyHtml(p); return; }
  const watch = p.watch || [];
  if (wasMode) {
    const rows = ovWasRows(p);
    box.innerHTML = `${head}${ovWasBarHtml(p)}<div id="ovWasRows">${rows.length ? rows.map(ovWasRowHtml).join('') : `<div class="ovq-note">${p.wasReady ? `Nothing used to sell ${ovN(ovWasMin)} a month and is ${ovWasMode === 'idle' ? 'not selling now' : 'out of stock now'}.` : 'The six months of sales are still being read.'}</div>`}</div>
      <div class="ovq-foot"><button class="ovq-link" data-ovwasxlsx>Download this list as Excel</button><span class="ovq-ign"><span id="ovWasN">${rows.length ? `${rows.length} SKU${rows.length === 1 ? '' : 's'}` : ''}</span><span class="dot">·</span>pace = best 3 of the last 6 months ÷ 3 · out of stock = none at the warehouse or WFS · not selling = no sale in 14 days</span></div>`;
    const rg = $('ovWasRange'); if (rg) rg.style.setProperty('--pct', `${Math.round((ovWasMin - 5) / 195 * 100)}%`);
    return;
  }
  // the watch list expands as more of the SAME rows (owner 2026-10-08:
  // "the same as above but expanded"), not a compact grid
  const rows = ovFilter === 'all' ? [...(ovClear() ? p.rows.filter(r => r.kind === 'fast') : p.rows), ...(ovShowWatch ? watch : [])]
      : p.rows.filter(r => r.kind === ovFilter);
  if (ovOpenSku && !rows.some(r => r.sku === ovOpenSku)) ovOpenSku = null;
  const empty = ovFilter !== 'all' ? 'Nothing in this group.' : ovClear() ? 'Nothing is selling faster than usual either.' : 'Nothing needs attention.';
  const list = rows.length
    ? rows.map(r => ovRowHtml(r, r.sku === ovOpenSku, p.hotAt || 1)).join('')
    : `<div class="ovq-note">${empty}</div>`;
  const watchHtml = '';
  const ign = p.ignored || [];
  const foot = `<div class="ovq-foot">
    ${watch.length && ovFilter === 'all' ? `<button class="ovq-link" data-ovwatch>${ovShowWatch ? `Hide the ${watch.length} under ${lead + cover} days of cover` : `${watch.length} more under ${lead + cover} days of cover →`}</button>` : '<span></span>'}
    ${ign.length ? `<span class="ovq-ign">${ign.length} ignored for ${p.ignoreDays} days<span class="dot">·</span><button class="ovq-link" data-ovundo>Undo</button></span>` : ''}
  </div>`;
  box.innerHTML = `${head}${list}${watchHtml}${foot}`;
}

function ovRenderSold() {
  const box = $('ovSold');
  const sold = ovData && ovData.sold;
  const today = ovData && ovData.orders && ovData.orders.today;
  const head = '<div class="ovq-sold-top"><div class="lbl">Sold today</div>';
  if (!sold) {
    const msg = !ovData ? (ovError ? esc(ovError) : 'Loading today…')
      : ovData.livePending ? 'Reading today’s orders…'
        : `Could not reach Linnworks for today’s orders.${ovData.liveError ? ` ${esc(ovData.liveError)}` : ''}`;
    box.innerHTML = `${head}<div class="ovq-note is-tight">${msg}</div></div>`;
    return;
  }
  const byCh = sold.byChannel || {};
  const chTotal = OV_MK.reduce((a, [k]) => a + (byCh[k] || 0), 0);
  const yday = today && Number.isFinite(Number(today.yesterday)) ? today.total - Number(today.yesterday) : null;
  const chip = yday === null ? '' : `<span class="ovq-chip ${yday < 0 ? 'dn' : ''}"><span class="mono">${yday > 0 ? '+' : yday < 0 ? '−' : ''}${Math.abs(yday)}</span> vs yesterday</span>`;
  const rows = sold.rows.map((r, i) => `<div class="ovq-sold-row"><span class="i">${i + 1}</span>${r.unmapped
    ? `<span class="item-unmapped" title="${esc(r.sku)} — not mapped in Linnworks, so stock did NOT deduct">⚠ ${esc(r.sku)}</span>`
    : `<span data-ovsku="${esc(r.sku)}" title="Open in Stock">${esc(r.sku)}</span>`}<span class="u">${r.units}</span></div>`).join('');
  box.innerHTML = `${head}
      <div class="ovq-sold-n"><span class="mono">${ovN(sold.units)}</span><span>units</span></div>
      <div class="ovq-sold-m">${today ? `<span><span class="mono">${today.total}</span> order${today.total === 1 ? '' : 's'} · ` : '<span>'}<span class="mono">${sold.rows.length}</span> SKU${sold.rows.length === 1 ? '' : 's'}</span>${chip}</div>
      <div class="ovq-share">${OV_MK.map(([k]) => `<i class="cn-${k}" data-w="${chTotal ? (byCh[k] || 0) / chTotal * 100 : 0}"></i>`).join('')}</div>
      <div class="ovq-legend-mk">${OV_MK.map(([k, n]) => `<span><i class="cn-${k}"></i>${n} <b class="mono">${ovN(byCh[k] || 0)}</b></span>`).join('')}</div>
    </div>
    <div class="ovq-sold-h"><span>#</span><span>SKU</span><span class="u">Units</span></div>
    <div class="ovq-sold-rows">${rows || '<div class="ovq-note is-tight">Nothing sold yet today.</div>'}</div>
    <div class="ovq-sold-tot"><span></span><span>Total</span><span class="u mono">${ovN(sold.units)}</span></div>`;
  // bar widths go through the CSSOM: the CSP blocks inline style attributes
  box.querySelectorAll('.ovq-share i').forEach(i => { i.style.width = `${i.dataset.w}%`; });
}

// SKU click-through: Stock page filtered to that SKU (search prefilled after
// the page's settle-enter clears it)
function ovOpenStock(sku, lowView) {
  stockUnlistedActive = false;
  stockWfsActive = false;
  stockLowActive = !!lowView;
  stockDsActive = false;
  stockActiveView = null;
  stockPendingSearch = sku || ''; // lands in the search box before the grid draws
  showPage('stock');
}

// chart hover: the overlay snaps to the nearest of the 30 days; guide, dot
// and tooltip are positioned through the CSSOM (no inline style attributes)
$('ovList').addEventListener('mousemove', (e) => {
  const hit = e.target.closest('.ovq-hit');
  if (!hit) return;
  const chart = hit.closest('.ovq-chart');
  const rec = ovSeries[chart.dataset.ovchart];
  if (!rec) return;
  const b = hit.getBoundingClientRect();
  const i = Math.max(0, Math.min(29, Math.round((e.clientX - b.left) / b.width * 29)));
  const v = rec.s[i];
  const x = `${(i / 29 * 100).toFixed(2)}%`;
  const guide = chart.querySelector('.ovq-guide');
  const dot = chart.querySelector('.ovq-dot');
  const tip = chart.querySelector('.ovq-tip');
  guide.style.left = x; guide.hidden = false;
  dot.style.left = x; dot.style.top = `${((116 - v / rec.max * 104) * 140 / 120).toFixed(1)}px`; dot.hidden = false;
  const d = new Date(Date.now() - (29 - i) * 86400000);
  tip.querySelector('.d').textContent = i === 29 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  tip.querySelector('.v').textContent = `${v} unit${v === 1 ? '' : 's'}`;
  tip.style.left = x;
  tip.classList.toggle('at-left', i < 4);
  tip.classList.toggle('at-right', i > 25);
  tip.hidden = false;
});
$('ovList').addEventListener('mouseout', (e) => {
  const hit = e.target.closest('.ovq-hit');
  if (!hit || hit.contains(e.relatedTarget)) return;
  const chart = hit.closest('.ovq-chart');
  for (const c of ['.ovq-guide', '.ovq-dot', '.ovq-tip']) chart.querySelector(c).hidden = true;
});

$('ovList').addEventListener('input', (e) => {
  if (e.target.id !== 'ovWasRange' && e.target.id !== 'ovWasVal') return;
  // the slider for exploring, the box for an exact number (owner 2026-10-14)
  const n = Number(e.target.value);
  if (e.target.id === 'ovWasVal' && !(n >= 1)) return;
  ovWasMin = e.target.id === 'ovWasVal' ? Math.round(n) : Math.max(5, n || 5);
  try { localStorage.setItem('ovWasMin', String(ovWasMin)); } catch { /* fine */ }
  ovWasRepaint();
});
for (const id of ['ovList', 'ovSold']) {
  $(id).addEventListener('click', async (e) => {
    const sku = e.target.closest('[data-ovsku]');
    if (sku) { e.stopPropagation(); if (sku.dataset.ovsku) ovOpenStock(sku.dataset.ovsku); return; }
    if (e.target.closest('[data-ovwatch]')) { ovShowWatch = !ovShowWatch; ovRenderList(); return; }
    const chip = e.target.closest('[data-ovfilter]');
    if (chip) { ovFilter = chip.dataset.ovfilter; ovOpenSku = null; ovRenderList(); return; }
    const wm = e.target.closest('[data-ovwasmode]');
    if (wm) { ovWasMode = wm.dataset.ovwasmode === 'idle' ? 'idle' : 'out'; try { localStorage.setItem('ovWasMode', ovWasMode); } catch { /* fine */ } for (const b of document.querySelectorAll('[data-ovwasmode]')) b.classList.toggle('is-on', b.dataset.ovwasmode === ovWasMode); ovWasRepaint(); return; }
    if (e.target.closest('[data-ovwasxlsx]')) {
      const p = ovPlan(); const rows = ovWasRows(p);
      const r = await api.overviewExportWas(rows.map(x => ({ sku: x.sku, title: x.title, pace: x.pace, last: x.last, daysSince: x.daysSince, avail: x.avail, atWfs: x.atWfs, units: x.units })), ovWasMin, ovWasMode, (p && p.wasMonths) || []).catch(err => ({ ok: false, error: err.message }));
      if (r && r.ok) toast('List saved'); else if (r && !r.canceled) toast(r.error || 'Could not save the list.', 4000);
      return;
    }
    if (e.target.closest('[data-ovbuyslow]')) { ovBuySlow = !ovBuySlow; ovRenderList(); return; }
    if (e.target.closest('[data-ovbuyxlsx]')) {
      const p = ovPlan(); const bp = (p && p.buyPlan) || { sections: [], settings: {} };
      const rows = bp.sections.flatMap(sec => sec.rows.map(x => ({ rank: x.rank, section: sec.title, sku: x.sku, title: x.title, dropship: x.dropship, week: x.week, left: x.left, due: x.due, buy: x.buy })));
      const st = bp.settings || {};
      const r = await api.overviewExportBuy(rows, st.peakOn ? `What to buy — ${st.peakName} ${st.peakStartLabel} – ${st.peakEndLabel} at ${st.peakMultiplier}×` : `What to buy — ${st.targetDays} days of cover`).catch(err => ({ ok: false, error: err.message }));
      if (r && r.ok) toast('Buy list saved'); else if (r && !r.canceled) toast(r.error || 'Could not save the list.', 4000);
      return;
    }
    if (e.target.closest('[data-ovundo]')) { await api.lowUnignore(); await ovFetch(); return; }
    // dismiss (owner 2026-10-10: "where can we see a dismiss button") — the
    // ignore feature the design-1a rebuild kept in code; the footer's Undo
    // brings every dismissed SKU back
    const dis = e.target.closest('[data-ovignore]');
    if (dis) {
      e.stopPropagation();
      const r = await api.lowIgnore(dis.dataset.ovignore, Number(dis.dataset.pace) || 0);
      if (!r || !r.ok) { toast((r && r.error) || 'Could not dismiss.'); return; }
      ovOpenSku = null;
      toast(`${dis.dataset.ovignore} dismissed · Undo at the bottom of the list`, 4000);
      await ovFetch();
      return;
    }
    if (e.target.closest('.ovq-hit')) return; // the chart overlay is not a toggle
    const row = e.target.closest('[data-ovtoggle]');
    if (row) {
      ovOpenSku = ovOpenSku === row.dataset.ovtoggle ? null : row.dataset.ovtoggle;
      ovRenderList();
    }
  });
}

$('tabOverview').addEventListener('click', () => showPage('overview'));
/* ----- the Overview menu (owner 2026-10-27): Needs attention, Sent to
   WFS, What to buy and Sold today as Recovery-style sub-tabs, one screen
   at a time. Sent to WFS draws Seller Center's Shipping Plans page from
   the WFS API, each shipment with the channel SKUs that were sent. ----- */
let ovTab = 'buy'; // What to buy | Sent to WFS (Needs attention left the menu 2026-10-30)
let ovWfs = { plans: null, at: 0, error: '', needsKeys: false, fetching: false };
let ovWfsQ = '', ovWfsStatus = '', ovWfsQT = null, ovWfsShown = 25;
let ovWfsPlanOpen = null; // plan id whose in-app detail is open
const ovWfsItemReq = new Set(); // shipment ids with an item read in flight

function ovApplyTab() {
  document.querySelectorAll('.ov-menuhead [data-ovtab]').forEach(b => b.classList.toggle('is-active', b.dataset.ovtab === ovTab));
  $('ovTop').hidden = ovTab !== 'attn';
  $('ovList').hidden = ovTab !== 'attn' && ovTab !== 'buy';
  $('ovSold').hidden = ovTab !== 'sold';
  $('ovWfs').hidden = ovTab !== 'wfs';
  $('ovBody').classList.toggle('is-sold', ovTab === 'sold');
}
document.querySelector('.ov-menuhead .rc-subtabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ovtab]');
  if (!b || b.dataset.ovtab === ovTab) return;
  ovTab = b.dataset.ovtab;
  if (ovTab === 'buy') ovFilter = 'buy';
  else if (ovFilter === 'buy') ovFilter = 'all';
  ovOpenSku = null;
  ovApplyTab();
  ovRenderList();
  if (ovTab === 'wfs') { ovRenderWfs(); ovWfsFetch(); }
});

function ovRenderTabs() {
  const p = ovPlan();
  const set = (id, n) => { const el = $(id); if (!el) return; el.hidden = !n; el.textContent = String(n || 0); };
  set('ovNBuy', p && p.counts ? p.counts.buy || 0 : 0);
  // the badge counts plans still moving, not the whole history
  set('ovNWfs', ovWfs.plans ? ovWfs.plans.filter(p => p.shipments.some(s => ['transit', 'receiving'].includes(ovWfsStatusCls(s.status)))).length : 0);
}

async function ovWfsFetch(force) {
  if (ovWfs.fetching || !api.wfsPlans) return;
  ovWfs.fetching = true;
  try {
    const r = await api.wfsPlans({ force: !!force });
    if (r && r.ok) ovWfs = { ...ovWfs, plans: r.plans || [], at: r.at || Date.now(), error: r.error || '', needsKeys: false };
    else ovWfs = { ...ovWfs, needsKeys: !!(r && r.needsKeys), error: (r && !r.needsKeys && r.error) || '' };
  } catch (e) { ovWfs = { ...ovWfs, error: (e && e.message) || 'Could not read the shipments.' }; }
  ovWfs.fetching = false;
  if (activePage === 'overview' && ovTab === 'wfs') ovRenderWfs();
  ovRenderTabs();
}

// "2026-10-29" the way Seller Center prints it: "Oct 29, 2026"
function ovWfsDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return iso || '';
  return `${OV_MONTHS[Number(m[2]) - 1].slice(0, 3)} ${Number(m[3])}, ${m[1]}`;
}

// a Walmart status like "Receiving in progress" into the chip's color family
function ovWfsStatusCls(status) {
  const s = String(status || '').toLowerCase();
  if (/closed|delivered/.test(s)) return 'closed';
  if (/receiv/.test(s)) return 'receiving';
  if (/transit|shipped|awaiting|pending|label/.test(s)) return 'transit';
  return 'other';
}

function ovRenderWfs() {
  const box = $('ovWfs');
  if (ovWfs.needsKeys) {
    box.innerHTML = '<div class="sp-note">Sent to WFS reads Walmart’s Fulfillment API with the same key pair as the Walmart tab, and no key is set yet. Add the Client ID and secret, and make sure the key has the Fulfillment permission in Seller Center → API Key Management.</div>';
    return;
  }
  if (!ovWfs.plans) {
    box.innerHTML = `<div class="sp-note">${ovWfs.error ? esc(ovWfs.error) : 'Reading the shipping plans from Walmart…'}</div>`;
    return;
  }
  // View plan opens IN the app (owner 2026-10-28, mock wfs-plan-detail.html)
  if (ovWfsPlanOpen) {
    const open = ovWfs.plans.find(x => x.plan === ovWfsPlanOpen);
    if (open) { ovRenderWfsPlan(box, open); return; }
    ovWfsPlanOpen = null; // the plan left the read — back to the list
  }
  const q = ovWfsQ.trim().toLowerCase();
  const plans = ovWfs.plans.filter(p => {
    if (ovWfsStatus && !p.shipments.some(s => ovWfsStatusCls(s.status) === ovWfsStatus)) return false;
    if (!q) return true;
    return [p.plan, ...p.shipments.flatMap(s => [s.id, ...(s.items || []).map(i => i.sku)])].join(' ').toLowerCase().includes(q);
  });
  // "on the way" counts only shipments still moving, not the closed history
  const moving = (s) => ['transit', 'receiving'].includes(ovWfsStatusCls(s.status));
  const units = ovWfs.plans.reduce((a, p) => a + p.shipments.reduce((x, s) => x + (moving(s) ? Math.max(0, (s.unitsExpected || 0) - (s.unitsReceived || 0)) : 0), 0), 0);
  const openN = ovWfs.plans.filter(p => p.shipments.some(moving)).length;
  const bar = `<div class="sp-bar">
    <input class="sp-search" id="wfsSearch" placeholder="Search by shipment ID or SKU" value="${esc(ovWfsQ)}" />
    <select class="sp-sel" id="wfsStatusSel">
      <option value="">All statuses</option>
      <option value="transit"${ovWfsStatus === 'transit' ? ' selected' : ''}>On the way</option>
      <option value="receiving"${ovWfsStatus === 'receiving' ? ' selected' : ''}>Receiving</option>
      <option value="closed"${ovWfsStatus === 'closed' ? ' selected' : ''}>Closed</option>
    </select>
    <span class="sp-sub">${openN} open · ${ovWfs.plans.length} all time · ${units.toLocaleString()} units on the way${ovWfs.at ? ` · read ${ovTime(ovWfs.at)}` : ''}${ovWfs.error ? ' · the last refresh failed; press Refresh' : ''}</span>
  </div>`;
  const cards = plans.slice(0, ovWfsShown).map(p => {
    const first = p.shipments[0] || {};
    const pending = p.shipments.filter(s => !Array.isArray(s.items));
    const items = p.shipments.flatMap(s => s.items || []);
    const itemRows = pending.length
      ? `<div class="sp-it"><span class="ds"><button type="button" class="ovq-link" data-wfsload="${esc(pending.map(s => s.id).filter(Boolean).join(','))}">Show the SKUs on this shipment</button></span></div>`
      : items.length
        ? items.map(it => `<div class="sp-it"><span class="ch">${esc(it.sku)}</span><span class="ds">${esc(it.desc || '')}</span><span class="u mono">${(it.expected || 0).toLocaleString()}</span><span class="u mono">${it.received ? it.received.toLocaleString() : '—'}</span></div>`).join('')
        : '<div class="sp-it"><span class="ds">Walmart did not name the items on this shipment.</span></div>';
    return `<div class="sp-plan">
    <div class="sp-head"><span class="pid">Plan ID: <span class="mono">${esc(p.plan)}</span></span>
      <button type="button" class="sp-view" data-wfsview="${esc(p.plan)}">View plan</button>
      <span class="sp-status ${ovWfsStatusCls(first.status)}">${esc(first.status || '—')}</span></div>
    ${p.created ? `<div class="sp-meta"><span>Created: ${esc(ovWfsDay(p.created))}</span></div>` : ''}
    <table class="sp-t"><thead><tr>
      <th>Shipment ID</th><th>Ship to</th><th>Carrier</th><th>Estimated delivery</th><th class="rr">Shipped units</th><th class="rr">Received units</th><th>Status</th><th></th>
    </tr></thead><tbody>
    ${p.shipments.map(s => `<tr>
      <td class="mono">${esc(s.id || '—')}</td><td>${esc(s.shipTo || '—')}</td><td>${esc(s.carrier || '—')}</td><td>${s.eta ? esc(ovWfsDay(s.eta)) : '—'}</td>
      <td class="rr mono">${(s.unitsExpected || 0).toLocaleString()}</td><td class="rr mono">${(s.unitsReceived || 0).toLocaleString()}</td>
      <td><span class="sp-chip ${ovWfsStatusCls(s.status)}">${esc(s.status || '—')}</span></td>
      <td class="rr">${s.tracking ? `<button type="button" class="sp-track" data-wfstrack="${esc(s.tracking)}" data-carrier="${esc(s.carrier || '')}">Track</button>` : ''}</td>
    </tr>`).join('')}
    </tbody></table>
    <div class="sp-items">
      <div class="sp-it h"><span>Channel SKU</span><span>Item</span><span class="u">Units sent</span><span class="u">Received</span></div>
      ${itemRows}
    </div>
  </div>`;
  }).join('');
  const more = plans.length > ovWfsShown
    ? `<div class="sp-more"><button type="button" class="ovq-link" data-wfsmore>Show ${Math.min(25, plans.length - ovWfsShown)} older plans · ${plans.length - ovWfsShown} more</button></div>` : '';
  box.innerHTML = bar + (cards ? cards + more : `<div class="sp-note">${ovWfs.plans.length ? 'Nothing matches the search.' : 'No shipping plans yet. Plans created in Seller Center show here within 10 minutes.'}</div>`);
  const se = box.querySelector('#wfsSearch');
  se.addEventListener('input', () => {
    ovWfsQ = se.value;
    ovWfsShown = 25;
    clearTimeout(ovWfsQT);
    ovWfsQT = setTimeout(() => {
      const at = se.selectionStart;
      ovRenderWfs();
      const n = $('ovWfs').querySelector('#wfsSearch');
      if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch { /* fine */ } }
    }, 250);
  });
  box.querySelector('#wfsStatusSel').addEventListener('change', (e) => { ovWfsStatus = e.target.value; ovWfsShown = 25; ovRenderWfs(); });
  const moreBtn = box.querySelector('[data-wfsmore]');
  if (moreBtn) moreBtn.addEventListener('click', () => { ovWfsShown += 25; ovRenderWfs(); });
  // SKUs for older shipments load when asked (the newest 15 arrive eagerly)
  box.querySelectorAll('[data-wfsload]').forEach(b => b.addEventListener('click', async () => {
    b.disabled = true;
    b.textContent = 'Reading the SKUs…';
    const ids = b.dataset.wfsload.split(',').filter(Boolean);
    const results = await Promise.all(ids.map(id => api.wfsItems(id).catch(() => null)));
    let failed = false;
    for (const r of results) {
      if (!r || !r.ok) { failed = true; continue; }
      for (const p of ovWfs.plans || []) {
        const s = p.shipments.find(x => x.id === r.shipmentId);
        if (s) s.items = r.items;
      }
    }
    if (failed) toast('Walmart did not answer for some shipments — try again.');
    ovRenderWfs();
  }));
  box.querySelectorAll('[data-wfsview]').forEach(b => b.addEventListener('click', () => {
    ovWfsPlanOpen = b.dataset.wfsview;
    ovRenderWfs();
  }));
  box.querySelectorAll('[data-wfstrack]').forEach(b => b.addEventListener('click', () => ovWfsTrackOpen(b)));
}

// the carrier's tracking page, in the marketplace pane
function ovWfsTrackOpen(b) {
  const t = b.dataset.wfstrack;
  const c = String(b.dataset.carrier || '').toLowerCase();
  const url = /fedex|fdeg/.test(c) ? `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(t)}`
    : /ups/.test(c) ? `https://www.ups.com/track?tracknum=${encodeURIComponent(t)}`
      : /usps/.test(c) ? `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(t)}`
        : `https://www.google.com/search?q=${encodeURIComponent(`${b.dataset.carrier || ''} tracking ${t}`)}`;
  ovWfsOpen(url, `Tracking ${t}`);
}

// one plan, opened in place of the list (approved mock 2026-10-28: one
// quiet card — header, a single line of facts, the SKU table; no timeline)
function ovRenderWfsPlan(box, p) {
  // the SKUs for every shipment on an opened plan read themselves
  for (const s of p.shipments) {
    if (!s.id || Array.isArray(s.items) || ovWfsItemReq.has(s.id)) continue;
    ovWfsItemReq.add(s.id);
    api.wfsItems(s.id).then((r) => {
      ovWfsItemReq.delete(s.id);
      if (r && r.ok) {
        for (const pl of ovWfs.plans || []) {
          const sh = pl.shipments.find(x => x.id === r.shipmentId);
          if (sh) sh.items = r.items;
        }
      }
      if (activePage === 'overview' && ovTab === 'wfs' && ovWfsPlanOpen === p.plan) ovRenderWfs();
    }).catch(() => ovWfsItemReq.delete(s.id));
  }
  const many = p.shipments.length > 1;
  const first = p.shipments[0] || {};
  const facts = (s) => [
    p.created ? `Created ${ovWfsDay(p.created)}` : '',
    [esc(s.carrier || ''), s.tracking ? `<span class="mono">${esc(s.tracking)}</span>` : ''].filter(Boolean).join(' '),
    s.eta ? `${ovWfsStatusCls(s.status) === 'closed' ? 'delivered' : 'arrives'} ${ovWfsDay(s.eta)}` : '',
    esc(s.shipTo || ''),
  ].filter(Boolean).join(' · ');
  const itemsHtml = (s) => `
    <div class="pd-it h"><span>Channel SKU</span><span>Item</span><span class="u">Sent</span><span class="u">Received</span></div>
    ${Array.isArray(s.items)
    ? (s.items.length
      ? s.items.map(it => `<div class="pd-it"><span class="ch">${esc(it.sku)}</span><span class="ds">${esc(it.desc || '')}</span><span class="u mono">${(it.expected || 0).toLocaleString()}</span><span class="u mono">${it.received ? it.received.toLocaleString() : '—'}</span></div>`).join('')
      : '<div class="pd-it"><span class="ds">Walmart did not name the items on this shipment.</span></div>')
    : '<div class="pd-it"><span class="ds">Reading the SKUs…</span></div>'}`;
  box.innerHTML = `
    <div class="pd-crumb"><button type="button" class="pd-back" data-wfsback>← All plans</button><span class="sep">/</span><span class="here mono">${esc(p.plan)}</span></div>
    <div class="sp-plan pd-plan">
      <div class="sp-head"><span class="pid">Plan <span class="mono">${esc(p.plan)}</span></span>
        <span class="sp-status is-snug ${ovWfsStatusCls(first.status)}">${esc(first.status || '—')}</span>
        ${!many && first.tracking ? `<button type="button" class="sp-track pd-track" data-wfstrack="${esc(first.tracking)}" data-carrier="${esc(first.carrier || '')}">Track</button>` : ''}
      </div>
      ${p.shipments.map(s => many
    ? `<div class="pd-ship"><span class="mono sid">${esc(s.id)}</span><span class="pd-meta is-inline">${facts(s)}</span>${s.tracking ? `<button type="button" class="sp-track sm" data-wfstrack="${esc(s.tracking)}" data-carrier="${esc(s.carrier || '')}">Track</button>` : ''}</div>${itemsHtml(s)}`
    : `<div class="pd-meta">${facts(s)}</div>${itemsHtml(s)}`).join('')}
    </div>`;
  box.querySelector('[data-wfsback]').addEventListener('click', () => { ovWfsPlanOpen = null; ovRenderWfs(); });
  box.querySelectorAll('[data-wfstrack]').forEach(b => b.addEventListener('click', () => ovWfsTrackOpen(b)));
}

// WFS links stay inside the app (owner 2026-10-28): the marketplace pane
// docks on the Overview like it does on Returns; external browser only in
// capture-only mode, where the pane is not allowed
function ovWfsOpen(url, label) {
  if (!browserAllowed()) { api.openExternalUrl(url); return; }
  bPane.visible = true;
  api.setConfig({ browserPane: { visible: true } });
  applyBrowserPane();
  bShowLoading(label);
  api.browserOpenUrl(url).then(res => {
    if (!res.ok) {
      bHideLoading();
      api.openExternalUrl(url); // the pane refused (e.g. hidden path) — outside it goes
    }
  });
}

$('ovRefreshBtn').addEventListener('click', async () => {
  const b = $('ovRefreshBtn');
  if (b.classList.contains('is-spinning')) return;
  b.classList.add('is-spinning');
  const started = Date.now();
  await (ovTab === 'wfs' ? ovWfsFetch(true) : ovFetch());
  setTimeout(() => b.classList.remove('is-spinning'), Math.max(0, 700 - (Date.now() - started)));
});
// (the Phone button left the Overview 2026-09-25; the phone dashboard itself still runs)
// phone dashboard QR (restored 2026-10-08, then hidden 2026-10-09: "remove
// the phone features or hide it for now" — the button carries `hidden` in
// index.html; drop that attribute to bring it back). Tailscale-only by owner call (2026-08-17): the
// anywhere address; the WiFi address stands in only if Tailscale is signed out
$('ovPhoneBtn').addEventListener('click', async () => {
  const r = await (api.overviewPhone ? api.overviewPhone() : Promise.resolve(null)).catch(() => null);
  if (!r || !r.ok) { toast((r && r.error) || 'Phone dashboard unavailable'); return; }
  $('phoneQr').src = r.tsQr || r.qr;
  $('phoneUrl').textContent = r.tsUrl || r.url;
  $('phoneQrLbl').textContent = r.tsQr ? 'Anywhere · Tailscale' : 'Shop WiFi only (Tailscale is signed out on this computer)';
  $('phoneDialog').showModal();
});
$('phoneClose').addEventListener('click', () => $('phoneDialog').close());

// the Overview's page-width grip left (owner 2026-10-08: "unnecessary");
// a width saved by an earlier drag is forgotten so the page sits at its
// designed 1160px
try { localStorage.removeItem('overviewPageWidth'); } catch { /* best effort */ }

/* ----- find on this page: Ctrl+F / Command+F (owner 2026-10-12) ----- */
const pageFindBar = $('pageFindBar');
let pageFindLast = '';
function pageFindOpen() {
  pageFindBar.hidden = false;
  const inp = $('pageFindInput');
  // after the page's own key handlers, which may refocus the scan field
  setTimeout(() => { inp.focus(); inp.select(); }, 0);
  if (inp.value.trim()) pageFindRun(false);
}
function pageFindClose() {
  pageFindBar.hidden = true;
  pageFindLast = '';
  pageFindHits = []; pageFindIx = -1;
  $('pageFindCount').textContent = '';
  pageFindPaint();
}
// Find runs in the page itself with the CSS Custom Highlight API (Chromium's
// own find-in-page also matched the text typed in this bar and kept
// grabbing the selection, so a letter at a time would not type — owner
// 2026-10-13). Text nodes of the visible page are scanned, the bar and
// hidden parts skipped; matches are painted through ::highlight, nothing
// in the DOM changes and the input keeps its focus.
let pageFindHits = []; let pageFindIx = -1;
function pageFindCollect(text) {
  const q = text.toLowerCase(); const hits = [];
  const skip = (el) => !el || el === pageFindBar || el.closest('#pageFindBar, script, style, [hidden], dialog:not([open])');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const el = n.parentElement;
      if (skip(el) || !n.nodeValue || !n.nodeValue.toLowerCase().includes(q)) return NodeFilter.FILTER_REJECT;
      // off-screen pages are display:none: no boxes
      return el.getClientRects().length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const v = n.nodeValue.toLowerCase(); let at = v.indexOf(q);
    while (at >= 0) { const r = document.createRange(); r.setStart(n, at); r.setEnd(n, at + q.length); hits.push(r); at = v.indexOf(q, at + q.length); }
  }
  return hits;
}
function pageFindPaint() {
  if (!('highlights' in CSS)) return;
  CSS.highlights.set('pagefind', new Highlight(...pageFindHits));
  CSS.highlights.set('pagefind-active', new Highlight(...(pageFindIx >= 0 && pageFindHits[pageFindIx] ? [pageFindHits[pageFindIx]] : [])));
}
// a new text starts a search; the same text again steps to the next match
function pageFindRun(step, forward = true) {
  const text = $('pageFindInput').value;
  if (!text.trim()) { $('pageFindCount').textContent = ''; $('pageFindCount').classList.remove('is-none'); pageFindLast = ''; pageFindHits = []; pageFindIx = -1; pageFindPaint(); return; }
  const fresh = !(step && text === pageFindLast);
  pageFindLast = text;
  if (fresh) { pageFindHits = pageFindCollect(text); pageFindIx = pageFindHits.length ? 0 : -1; }
  else if (pageFindHits.length) pageFindIx = (pageFindIx + (forward ? 1 : -1) + pageFindHits.length) % pageFindHits.length;
  pageFindPaint();
  const n = pageFindHits.length;
  $('pageFindCount').textContent = n ? `${pageFindIx + 1} of ${n}` : 'no matches';
  $('pageFindCount').classList.toggle('is-none', !n);
  const r = pageFindHits[pageFindIx];
  if (r) { const el = r.startContainer.parentElement; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'nearest' }); }
}
$('pageFindInput').addEventListener('input', () => pageFindRun(false));
$('pageFindInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); pageFindRun(true, !e.shiftKey); }
  else if (e.key === 'Escape') { e.preventDefault(); pageFindClose(); }
});
$('pageFindNext').addEventListener('click', () => pageFindRun(true, true));
$('pageFindPrev').addEventListener('click', () => pageFindRun(true, false));
$('pageFindClose').addEventListener('click', pageFindClose);
document.addEventListener('keydown', (e) => {
  if (activePage === 'capture') return; // Capture has its own order search on this key
  if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key).toLowerCase() === 'f') { e.preventDefault(); e.stopPropagation(); pageFindOpen(); }
}, true);
/* ---------- Ship page: UPS labels (owner 2026-10-19, design variants/ups-labels.html) ----------
   Paste a PO# (the Linnworks order fills the customer and the value) or
   type an address; Ship or Return (a return swaps the addresses and goes to
   our return address); both companies' UPS accounts are rated side by side
   and the cheapest is picked; the PO# is always Ref 1. */

var spSel = new Set(); // Ship › Labels: the labels ticked for Print selected
const sp = {
  info: null, // ship:info — accounts, our two addresses, boxes, test mode
  src: 'po', // 'po' | 'man'
  kind: 'ship', // 'ship' | 'return'
  poKey: '', // the PO# the current order was looked up with
  order: null, // Linnworks order for poKey
  lookupMsg: '', // "Looking up…" / not found / error under the PO# box
  lookupSeq: 0,
  party: null, // the other side of the label: customer or typed address
  addressId: null, // address-book entry the typed address came from
  rates: null, // ship:rates result
  ratesErr: '',
  ratesLoading: false,
  ratesSeq: 0,
  ratesTimer: 0,
  pick: '', // 'accountId:serviceCode'
  creating: false,
  createErr: '',
  done: null, // { label, gif, size } once a label is bought
  have: null, // { ref, list }: labels the PO# in Reference #1 already has, on any computer
  book: [],
  log: [],
  logKind: '',
  logDays: 0,
  freshId: 0,
  shared: false, // the sync folder is on: the Labels table lists every computer
  dups: {}, // PO# -> live labels, for PO#s with more than one
};

// the cheapest rate wears a gold star (owner pick B, 2026-10-20)
const SP_STAR = '<svg class="sp-star" viewBox="0 0 256 256" fill="currentColor" aria-label="Cheapest"><title>Cheapest</title><path d="M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z"/></svg>';
const spMoney = (n) => (Number.isFinite(Number(n)) && n !== null ? `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—');

function spDayLabel(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// "Name / Company / 12 Street, Apt 3 / City, ST 12345" in any line layout
function spParseAddress(txt) {
  const lines = String(txt || '').split(/\n|;/).map(s => s.trim()).filter(Boolean);
  const out = { name: '', company: '', line1: '', line2: '', city: '', state: '', zip: '', phone: '' };
  const ph = lines.findIndex(l => /^\+?[\d\s().-]{10,}$/.test(l));
  if (ph >= 0) out.phone = lines.splice(ph, 1)[0];
  const csz = lines.findIndex(l => /,?\s*[A-Za-z]{2}\s+\d{5}(-\d{4})?$/.test(l));
  if (csz < 0) return out;
  const m = lines[csz].match(/^(.*?),?\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  out.city = m[1].replace(/,$/, ''); out.state = m[2].toUpperCase(); out.zip = m[3];
  const before = lines.slice(0, csz).filter(l => !/^(united states|usa|us)$/i.test(l));
  const st = before.findIndex(l => /^\d/.test(l));
  if (st >= 0) {
    out.line1 = before[st]; out.line2 = before[st + 1] || '';
    out.name = st > 0 ? before[0] : ''; out.company = st > 1 ? before[1] : '';
  } else { out.name = before[0] || ''; out.line1 = before[1] || ''; }
  return out;
}

// the same checks the main process makes, so the page can say what is
// missing before asking UPS anything
function spAddrProblem(a) {
  if (!a) return 'No address';
  if (!String(a.name || '').trim() && !String(a.company || '').trim()) return 'Name is missing';
  if (!String(a.line1 || '').trim()) return 'Street is missing';
  if (!String(a.city || '').trim()) return 'City is missing';
  if (!/^[A-Za-z]{2}$/.test(String(a.state || '').trim())) return 'State should be two letters';
  if (!/^\d{5}(-?\d{4})?$/.test(String(a.zip || '').trim())) return 'ZIP should be 5 digits';
  return '';
}

const SP_MAN = { name: 'spMName', company: 'spMCo', line1: 'spML1', line2: 'spML2', city: 'spMCity', state: 'spMSt', zip: 'spMZip', phone: 'spMPh', email: 'spMEm' };
function spManualParty() {
  const a = {};
  for (const [f, id] of Object.entries(SP_MAN)) a[f] = $(id).value.trim();
  a.state = a.state.toUpperCase();
  return a;
}
function spFillManual(a, addressId = null) {
  for (const [f, id] of Object.entries(SP_MAN)) $(id).value = (a && a[f]) || '';
  sp.addressId = addressId;
  spManualChanged();
}

function spRefText() {
  return sp.src === 'po' ? (sp.order ? sp.poKey : '') : $('spRefIn').value.trim();
}

function spPkg() {
  return {
    weight: parseFloat($('spWt').value) || 0,
    length: parseFloat($('spDl').value) || 0,
    width: parseFloat($('spDw').value) || 0,
    height: parseFloat($('spDh').value) || 0,
  };
}

async function enterShip() {
  const info = await api.shipInfo();
  sp.info = info && info.ok ? info : null;
  spRenderBanner();
  spFillBoxes();
  spRenderAll();
  spLoadBook();
  spLoadLog();
  if (!sp.done) (sp.src === 'po' ? $('spPo') : $('spMName')).focus();
}

function spRenderBanner() {
  const el = $('spBanner');
  const i = sp.info;
  const msgs = [];
  if (i && !i.accounts.some(a => a.ready)) msgs.push('No UPS account is set up yet');
  if (i && i.shipFromProblem) msgs.push('the ship-from address is incomplete');
  if (i && i.returnToProblem) msgs.push('the return address is incomplete');
  if (i && i.test) msgs.unshift('Test mode: labels come from UPS\'s test servers and are not valid for shipping');
  el.hidden = !msgs.length;
  el.innerHTML = msgs.length ? `${esc(msgs.join(' · '))} — <a id="spOpenSettings">open Settings</a>` : '';
  const a = $('spOpenSettings');
  if (a) a.onclick = () => openSettings('shipping');
}

/* Box sizes saved from the form (owner 2026-11-24: "allow me to add custom
   dimensions and save them"). Beside the dimensions: a typed size offers
   "Save as a box" and asks only for a name; a saved box offers Remove. The
   Ship tab and the Orders drawer share one list (this computer's Shipping
   settings), so a box saved in one shows in the other. */
const shipBoxes = () => (sp.info && sp.info.boxes) || [];
const boxNameOf = (selId) => { const v = $(selId).value; const b = v === '' || v === 'custom' ? null : shipBoxes()[Number(v)]; return b ? b.name : ''; };
// rebuild one Box list around a box's name ('' = Custom size); the typed
// dimensions are left alone
// a box in a list: its name and its size, or the size alone when it was
// saved without a name
const boxSize = (b) => `${b.length} × ${b.width} × ${b.height}`;
const boxLabel = (b) => (b.name === boxSize(b) ? b.name : `${b.name} · ${boxSize(b)}`);
function boxListFill(selId, name) {
  const sel = $(selId);
  if (!sel) return;
  sel.innerHTML = shipBoxes().map((b, i) => `<option value="${i}">${esc(boxLabel(b))}</option>`).join('') + '<option value="custom">Custom size</option>';
  const i = shipBoxes().findIndex(b => b.name === name);
  sel.value = i >= 0 ? String(i) : 'custom';
}
// both lists follow a change to the saved boxes, each keeping its own pick
function boxListsUpdate(boxes, picks) {
  const keep = { osBox: boxNameOf('osBox'), spBox: boxNameOf('spBox'), ...picks };
  if (sp.info) sp.info.boxes = boxes;
  boxListFill('spBox', keep.spBox);
  spBoxTool.render();
  osBoxFill(keep.osBox || 'custom');
}
function boxTool({ host, sel, dims, changed }) {
  let naming = false;
  let busy = false;
  const size = () => dims.map(id => Math.round((parseFloat($(id).value) || 0) * 100) / 100);
  function render() {
    const el = $(host);
    const name = boxNameOf(sel);
    const [l, w, h] = size();
    if (name) { naming = false; el.innerHTML = '<button type="button" class="sp-link rm" data-box="rm">Remove box</button>'; return; }
    if (!(l > 0 && w > 0 && h > 0)) { naming = false; el.innerHTML = ''; return; }
    if (!naming) { el.innerHTML = '<button type="button" class="sp-link" data-box="name">Save as a box</button>'; return; }
    if (el.querySelector('input')) return; // mid-typing: the name stays
    el.innerHTML = '<input class="input" data-box="in" maxlength="30" placeholder="Box name" autocomplete="off" /><button type="button" class="btn btn-primary" data-box="save">Save</button><button type="button" class="sp-link" data-box="cancel">Cancel</button>';
    el.querySelector('input').focus();
  }
  async function save() {
    const inp = $(host).querySelector('input');
    const name = inp ? inp.value.trim() : '';
    if (busy) return;
    if (!name) { if (inp) inp.focus(); return; }
    const [length, width, height] = size();
    busy = true;
    const res = await api.shipBoxSave({ name, length, width, height }).catch(e => ({ ok: false, error: e.message }));
    busy = false;
    if (!res || !res.ok) { toast((res && res.error) || 'Could not save the box.', 4000); return; }
    naming = false;
    $(host).innerHTML = '';
    boxListsUpdate(res.boxes, { [sel]: res.name });
    changed();
    toast(res.replaced ? `${res.name} now measures ${length} × ${width} × ${height}` : `${res.name} saved to the Box list`, 3000);
  }
  async function remove() {
    const name = boxNameOf(sel);
    if (!name || busy) return;
    const yes = await rcConfirm({ title: 'Remove this box?', body: `${name} leaves the Box list on this computer. The size stays typed in, and packages already saved for items keep theirs.`, ok: 'Remove' });
    if (!yes) return;
    busy = true;
    const res = await api.shipBoxDelete(name).catch(e => ({ ok: false, error: e.message }));
    busy = false;
    if (!res || !res.ok) { toast((res && res.error) || 'Could not remove the box.', 4000); return; }
    boxListsUpdate(res.boxes, { [sel]: '' });
    changed();
  }
  $(host).addEventListener('click', (e) => {
    const b = e.target.closest('[data-box]');
    if (!b) return;
    const act = b.dataset.box;
    if (act === 'name') { naming = true; render(); }
    else if (act === 'cancel') { naming = false; $(host).innerHTML = ''; render(); }
    else if (act === 'save') save();
    else if (act === 'rm') remove();
  });
  $(host).addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-box="in"]')) { e.preventDefault(); save(); } });
  return { render };
}
const spBoxTool = boxTool({ host: 'spBoxTool', sel: 'spBox', dims: ['spDl', 'spDw', 'spDh'], changed: () => { try { localStorage.setItem('spBox', $('spBox').value); } catch { /* best effort */ } } });
function spFillBoxes() {
  const sel = $('spBox');
  const boxes = (sp.info && sp.info.boxes) || [];
  const prev = sel.value;
  sel.innerHTML = boxes.map((b, i) => `<option value="${i}">${esc(boxLabel(b))}</option>`).join('')
    + '<option value="custom">Custom size</option>';
  let want = prev;
  if (!want) { try { want = localStorage.getItem('spBox') || ''; } catch { /* default */ } }
  sel.value = [...sel.options].some(o => o.value === want) ? want : (boxes.length ? '0' : 'custom');
  spApplyBox(false);
}

function spApplyBox(remember = true) {
  const v = $('spBox').value;
  const b = ((sp.info && sp.info.boxes) || [])[Number(v)];
  if (b) { $('spDl').value = b.length; $('spDw').value = b.width; $('spDh').value = b.height; }
  if (remember) { try { localStorage.setItem('spBox', v); } catch { /* best effort */ } }
  spBoxTool.render();
}

function spRenderAll() {
  spRenderSource();
  spRenderOrder();
  spRenderHave();
  spRenderAddrs();
  spRenderRates();
}

/* The PO# already has a label (owner 2026-11-14: twelve orders went out
   twice because nothing said so). The list covers every computer: labels
   made here, labels the others published to the shared folder, tracking
   another computer put on the order, and an order Linnworks already shows
   as shipped. Only for a ship-to-customer label; a return label is always a
   second label. */
function spHaveList() {
  if (sp.kind !== 'ship') return [];
  const ref = spRefText();
  const list = sp.have && ref && sp.have.ref === ref ? sp.have.list.slice() : [];
  const o = sp.order;
  if (sp.src === 'po' && o && o.status === 'processed') list.push({ station: '', kind: 'linnworks', tracking: o.tracking || '', at: o.processedOn || '' });
  return list;
}
function spHaveRow(l) {
  if (l.kind === 'linnworks') {
    return `<div class="r"><span class="w">Linnworks</span><span>already processed${l.at ? ` on ${esc(spDayLabel(l.at))}` : ''}</span>${l.tracking ? `<span class="mono">${esc(l.tracking)}</span>` : ''}</div>`;
  }
  const p = osHaveParts(l);
  const where = l.station || (l.kind === 'tab' ? 'Ship tab, this computer' : 'This computer');
  return `<div class="r"><span class="w">${esc(where)}</span><span class="mono">${esc(l.tracking)}</span>`
    + `${l.kind === 'tracking' ? '<span>tracking on the order</span>' : (p.svc ? `<span>${esc(p.svc)}</span>` : '')}${p.when ? `<span>${esc(p.when)}</span>` : ''}${p.cost ? `<span>${esc(p.cost)}</span>` : ''}</div>`;
}
function spRenderHave() {
  const el = $('spHave');
  const list = sp.done ? [] : spHaveList();
  el.hidden = !list.length;
  if (!list.length) { el.innerHTML = ''; return; }
  const labels = list.filter(l => l.kind !== 'linnworks');
  const head = labels.length
    ? `This PO# already has ${labels.length === 1 ? (labels[0].kind === 'tracking' ? 'tracking' : 'a label') : `${labels.length} labels`}.`
    : 'Linnworks already shows this order as shipped.';
  el.innerHTML = `<div class="sp-have-ic">${OS_BOX}</div><div class="sp-have-t"><b>${esc(head)}</b>`
    + '<span class="q">Another label means a second package can go to the same buyer.</span>'
    + `<div class="l">${list.map(spHaveRow).join('')}</div></div>`;
}
// buying anyway takes a deliberate yes
function spConfirmSecond(list) {
  const l = list.find(x => x.kind !== 'linnworks');
  if (l) return osConfirmSecond(l, spRefText());
  return rcConfirm({
    title: 'Create a second label?',
    body: `${spRefText()} is already processed in Linnworks${list[0].tracking ? ` with tracking ${list[0].tracking}` : ''}. A second label means a second package can go to the same buyer.`,
    ok: 'Create a second label',
  });
}

function spRenderSource() {
  const po = sp.src === 'po';
  $('spSrcPo').classList.toggle('is-on', po);
  $('spSrcMan').classList.toggle('is-on', !po);
  $('spPoPane').hidden = !po;
  $('spManPane').hidden = po;
  $('spRefLock').hidden = !po;
  $('spRefIn').hidden = po;
  $('spRefHint').hidden = po;
  $('spValHint').textContent = 'Optional — leave blank for no declared value';
  $('spKindShipT').textContent = po ? 'Ship to customer' : 'Ship out';
  $('spKindShip').classList.toggle('is-on', sp.kind === 'ship');
  $('spKindRet').classList.toggle('is-on', sp.kind === 'return');
  $('spRefLock').innerHTML = sp.order
    ? `${esc(sp.poKey)}<small>always the PO#</small>`
    : '<span class="sp-dim">— fills from the PO#</span><small>always the PO#</small>';
}

function spRenderOrder() {
  const el = $('spOrder');
  if (sp.lookupMsg) {
    const miss = !/^Looking/.test(sp.lookupMsg);
    el.innerHTML = `<div class="sp-order ${miss ? 'is-miss' : 'is-wait'}">${esc(sp.lookupMsg)}${miss ? ' <button class="sp-link" id="spToManual" type="button">Type the address instead</button>' : ''}</div>`;
    const b = $('spToManual');
    if (b) b.onclick = () => { spSetSrc('man'); };
    return;
  }
  const o = sp.order;
  if (!o) { el.innerHTML = ''; return; }
  const mk = String(o.source || '').toLowerCase();
  const items = o.items || [];
  const first = items[0];
  el.innerHTML = `<div class="sp-order"><span class="sp-mk ${esc(mk)}">${esc(o.source || 'Order')}</span>`
    + (first ? `<span class="sku">${esc(first.sku)}</span><span class="sp-dim">× ${first.quantity}</span>` : '')
    + (items.length > 1 ? `<span class="sp-dim">+${items.length - 1} more</span>` : '')
    + `<span class="sp-dim">· ${esc(o.party.name || o.party.company)}${o.status === 'processed' ? ' · shipped' : ''}</span>`
    + `<span class="tot">${spMoney(o.total)}</span></div>`;
}

function spAddrCard(el, a, lab, tag, link, problem) {
  if (!a) {
    el.className = 'sp-addr is-empty';
    el.textContent = sp.src === 'po' ? 'The customer fills in from the PO#' : 'Fills in as you type the address';
    return;
  }
  el.className = `sp-addr${problem ? ' is-bad' : ''}`;
  // the company leads, the person under it — the way UPS prints it
  const lines = [a.company && a.name ? a.name : '', [a.line1, a.line2].filter(Boolean).join(', '),
    [a.city, [a.state, a.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')].filter(Boolean);
  el.innerHTML = `<div class="lab">${esc(lab)} ${tag}</div><div class="nm">${esc(a.company || a.name || '—')}</div>`
    + `<div class="ln">${lines.map(esc).join('<br>')}</div>`
    + (problem ? `<div class="warn">${esc(problem)}</div>` : '')
    + (link ? `<button class="sp-link" type="button" data-act="${link.act}">${esc(link.text)}</button>` : '');
  const b = el.querySelector('[data-act]');
  if (b) b.onclick = () => (b.dataset.act === 'settings' ? openSettings('shipping') : spEditCustomer());
}

function spRenderAddrs() {
  const i = sp.info || {};
  const ship = sp.kind === 'ship';
  const us = ship ? i.shipFrom : i.returnTo;
  const usProblem = ship ? i.shipFromProblem : i.returnToProblem;
  const usTag = `<span class="sp-tag us">${ship ? 'Ship-from' : 'Our return address'}</span>`;
  const usCard = [us && (us.name || us.company || us.line1) ? us : { name: 'Not set yet' }, usTag, { act: 'settings', text: ship ? 'Change in Settings' : 'Set in Settings' }, usProblem];
  const p = sp.party;
  const otherTag = sp.src === 'po' ? '<span class="sp-tag cust">Customer</span>' : '<span class="sp-tag typed">Typed in</span>';
  const otherProblem = p ? spAddrProblem(p) : '';
  const otherCard = [p, otherTag, sp.src === 'po' && p ? { act: 'edit', text: 'Edit for this label' } : null, otherProblem];
  const [from, to] = ship ? [usCard, otherCard] : [otherCard, usCard];
  spAddrCard($('spFrom'), from[0], 'From', from[1], from[2], from[3]);
  spAddrCard($('spTo'), to[0], 'To', to[1], to[2], to[3]);
  $('spAddrHint').textContent = ship ? '' : 'Swapped for a return';
}

// a PO# address that needs a fix: carry it into the typed form, keeping
// the PO# as the reference
function spEditCustomer() {
  const keep = { order: sp.order, poKey: sp.poKey };
  spSetSrc('man');
  spFillManual(sp.party);
  $('spRefIn').value = keep.poKey;
}

function spSetSrc(src) {
  if (sp.src === src) return;
  sp.src = src;
  sp.done = null;
  sp.pick = '';
  if (src === 'po') {
    sp.party = sp.order ? { ...sp.order.party } : null;
  } else {
    sp.party = null;
    $('spVal').value = '';
    spManualChanged();
  }
  spRenderAll();
  spScheduleRates(0);
  (src === 'po' ? $('spPo') : $('spMName')).focus();
}

function spSetKind(kind) {
  if (sp.kind === kind) return;
  sp.kind = kind;
  sp.done = null;
  $('spSigWrap').hidden = kind === 'return';
  spRenderSource();
  spRenderAddrs();
  spScheduleRates(0);
}

function spManualChanged() {
  if (sp.src !== 'man') return;
  const a = spManualParty();
  sp.party = Object.values(a).some(Boolean) ? a : null;
  if (sp.done) sp.done = null;
  spRenderAddrs();
  spScheduleRates();
}

async function spLookup() {
  const ref = $('spPo').value.trim();
  if (!ref || (ref === sp.poKey && sp.order)) return;
  const seq = ++sp.lookupSeq;
  sp.poKey = ref;
  sp.order = null;
  sp.party = null;
  sp.done = null;
  sp.pick = '';
  sp.rates = null;
  sp.lookupMsg = `Looking up ${ref} in Linnworks…`;
  spRenderAll();
  const res = await api.shipLookup(ref);
  if (seq !== sp.lookupSeq) return; // a newer PO# was entered meanwhile
  if (!res.ok) {
    sp.lookupMsg = res.error || 'Lookup failed.';
    spRenderAll();
    return;
  }
  sp.lookupMsg = '';
  sp.order = res.order;
  sp.have = { ref, list: res.have || [] };
  spSetMkt(spMktOf(res.order.source)); // the order's own marketplace, changeable
  sp.party = { ...res.order.party };
  spRenderAll();
  spScheduleRates(0);
  $('spWt').focus();
  $('spWt').select();
}

// a signature on delivery (owner 2026-11-24): the customer signs, so a
// return label, which comes back to us, never carries one
const spSig = () => sp.kind !== 'return' && $('spSig').checked;

function spScheduleRates(delay = 500) {
  clearTimeout(sp.ratesTimer);
  sp.ratesTimer = setTimeout(spFetchRates, delay);
}

// what is still missing before rates can be asked for, '' = ready
function spRatesBlocker() {
  if (!sp.party) return sp.src === 'po' ? 'Paste a PO# to see UPS rates from both accounts side by side.' : 'Fill in name, street, city, state and ZIP to see UPS rates.';
  const p = spAddrProblem(sp.party);
  if (p) return `${sp.kind === 'return' ? 'Their' : 'Ship-to'} address: ${p.toLowerCase()}.`;
  if (!(spPkg().weight > 0)) return 'Enter the weight to see rates.';
  return '';
}

async function spFetchRates() {
  if (sp.done) return;
  const block = spRatesBlocker();
  const seq = ++sp.ratesSeq;
  if (block) {
    sp.rates = null; sp.ratesErr = ''; sp.ratesLoading = false;
    spRenderRates();
    return;
  }
  sp.ratesLoading = true;
  sp.ratesErr = '';
  spRenderRates();
  const res = await api.shipRates({ kind: sp.kind, party: sp.party, pkg: spPkg(), value: parseFloat($('spVal').value) || 0, signature: spSig() });
  if (seq !== sp.ratesSeq) return; // something changed while UPS answered
  sp.ratesLoading = false;
  if (!res.ok) {
    sp.rates = null;
    sp.ratesErr = res.error || 'Rates failed.';
  } else {
    sp.rates = res;
    const all = res.accounts.flatMap(a => (a.ok ? a.rates.map(r => ({ ...r, acct: a })) : []));
    if (!all.some(r => `${r.acct.id}:${r.code}` === sp.pick)) {
      const cheapest = all.reduce((m, r) => (!m || r.price < m.price ? r : m), null);
      sp.pick = cheapest ? `${cheapest.acct.id}:${cheapest.code}` : '';
    }
  }
  spRenderRates();
}

function spSelectedRate() {
  if (!sp.rates || !sp.pick) return null;
  const [id, code] = sp.pick.split(':');
  const a = sp.rates.accounts.find(x => x.id === id);
  const r = a && a.ok ? a.rates.find(x => x.code === code) : null;
  return r ? { ...r, acct: a } : null;
}

// After a label is created the form is FINISHED (owner 2026-11-12: "the
// contents of the previous label are still there"): a bar across its top
// says so with a clear New label button, and the old details sit dimmed and
// locked, so the next label is never typed over the last one's weight,
// value and references. "Keep these details" unlocks them as they are, for
// a second box or a return label on the same order.
function spRenderDoneBar() {
  const bar = $('spDoneBar');
  const on = !!sp.done;
  $('spForm').classList.toggle('is-done', on);
  $('spForm').querySelectorAll(':scope > .sp-sec').forEach(sec => { sec.inert = on; });
  bar.hidden = !on;
  if (!on) { bar.innerHTML = ''; return; }
  const l = sp.done.label || {};
  const what = l.kind === 'return' ? 'Return label created' : 'Label created';
  bar.innerHTML = `<span class="ok">✓</span>
    <div class="t"><b>${what}${l.reference ? ` for <span class="mono">${esc(l.reference)}</span>` : ''}</b>
      <span>This label is finished. Press New label, or ${sp.src === 'po' ? 'scan the next PO#' : 'start typing the next address'} and it starts fresh on its own. <button class="sp-link" id="spBarKeep" type="button">Keep these details</button></span></div>
    <button class="btn btn-primary" id="spBarNew" type="button">＋ New label</button>`;
  $('spBarNew').onclick = spReset;
  $('spBarKeep').onclick = spKeepDetails;
}
// another label with the same details (a second box, or the return label
// for the order just shipped): the form unlocks as it stands and re-rates
function spKeepDetails() {
  sp.done = null; sp.pick = ''; sp.createErr = '';
  spRenderAll();
  spScheduleRates(0);
  $('spWt').focus(); $('spWt').select();
}
// with a finished label showing, the next scan or the first key typed starts
// a clean label: the form resets, the PO# (or name) box takes the focus and
// the key lands in it. Space and Enter are left to the focused button.
document.addEventListener('keydown', (e) => {
  if (!sp.done || activePage !== 'ship' || e.defaultPrevented || e.altKey) return;
  if (document.querySelector('dialog[open]') || (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) return;
  const paste = (e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'v';
  if (!paste && (e.ctrlKey || e.metaKey || e.key.length !== 1 || e.key === ' ')) return;
  spReset();
}, true);

function spRenderRates() {
  const el = $('spRates');
  spRenderDoneBar();
  if (sp.done) { spRenderDone(); return; }
  const head = (right = '') => `<div class="sp-sec"><div class="sp-h">Rates ${sp.info && sp.info.test ? '<span class="sp-test">Test mode</span>' : ''}<span class="sp-h-r">${right}</span></div></div>`;
  if (sp.ratesLoading) {
    el.innerHTML = `${head()}<div class="sp-rates-empty">Getting rates from both UPS accounts…<div class="sp-loadbar"><i></i></div></div>`;
    return;
  }
  const block = spRatesBlocker();
  if (block || sp.ratesErr) {
    el.innerHTML = `${head()}<div class="sp-rates-empty${sp.ratesErr ? ' is-err' : ''}">${esc(sp.ratesErr || block)}</div>`;
    return;
  }
  if (!sp.rates) { el.innerHTML = `${head()}<div class="sp-rates-empty">…</div>`; return; }
  const all = sp.rates.accounts.flatMap(a => (a.ok ? a.rates : []));
  const cheapest = all.length ? Math.min(...all.map(r => r.price)) : null;
  // the same service on the other account, for the "$x less" note
  const bySvc = {};
  for (const a of sp.rates.accounts) if (a.ok) for (const r of a.rates) (bySvc[r.code] ||= []).push(r.price);
  let html = head(`${sp.kind === 'return' ? 'return label' : 'from our warehouse'} · <button class="sp-link" id="spRefresh" type="button">refresh</button>`);
  for (const a of sp.rates.accounts) {
    html += `<div class="sp-acct"><div class="sp-acct-h"><span class="co">${esc(a.name)}</span>${a.tail ? `<span class="no">••• ${esc(a.tail)}</span>` : ''}</div>`;
    if (!a.ok) {
      html += `<div class="sp-acct-err${a.notSet ? ' is-off' : ''}">${esc(a.error)}</div></div>`;
      continue;
    }
    if (!a.rates.length) html += '<div class="sp-acct-err is-off">No services offered for this shipment.</div>';
    for (const r of a.rates) {
      const key = `${a.id}:${r.code}`;
      const others = (bySvc[r.code] || []).filter(p => p !== r.price);
      const save = others.length ? Math.max(...others) - r.price : 0;
      const eta = r.arrival ? `Arrives ${spDayLabel(r.arrival)}` : r.days ? `${r.days} business day${r.days === 1 ? '' : 's'}` : '';
      html += `<div class="sp-rate${sp.pick === key ? ' is-on' : ''}" data-k="${esc(key)}"><span class="rd"></span><div>`
        + `<div class="sv">${r.price === cheapest ? SP_STAR : ''}${esc(r.name)}</div>`
        + `<div class="eta">${esc(eta)}${save > 0.004 ? ` · <span class="sp-save-amt">${spMoney(save)} less than the other account</span>` : ''}</div>`
        + `</div><span class="pr">${spMoney(r.price)}</span></div>`;
    }
    html += '</div>';
  }
  const sel = spSelectedRate();
  let autoPrint = false;
  try { autoPrint = localStorage.getItem('spAutoPrint') === '1'; } catch { /* default off */ }
  html += `<div class="sp-buy">
    <button class="btn ${spHaveList().length ? 'btn-secondary' : 'btn-primary'}" id="spCreate" type="button" ${sel && !sp.creating ? '' : 'disabled'}>${sp.creating ? 'Creating label…' : `${spHaveList().length ? 'Create a second label' : 'Create label'}${sel ? ` · ${spMoney(sel.price)}` : ''}`}</button>
    <label class="check sp-autoprint"><input id="spAutoPrint" type="checkbox" ${autoPrint ? 'checked' : ''} /> Print as soon as it's created</label>
    ${sp.createErr ? `<div class="err">${esc(sp.createErr)}</div>` : ''}</div>`;
  el.innerHTML = html;
  el.querySelectorAll('.sp-rate').forEach(r => { r.onclick = () => { sp.pick = r.dataset.k; spRenderRates(); }; });
  $('spRefresh').onclick = () => spFetchRates();
  $('spAutoPrint').onchange = (e) => { try { localStorage.setItem('spAutoPrint', e.target.checked ? '1' : '0'); } catch { /* best effort */ } };
  if (sel) $('spCreate').onclick = () => spCreate(sel);
}

async function spCreate(sel) {
  if (sp.creating) return;
  // the PO# already has a label: a second one takes a deliberate yes
  const have = spHaveList();
  const ref = spRefText();
  if (have.length) {
    const yes = await spConfirmSecond(have);
    if (!yes || sp.creating || sp.done || spRefText() !== ref) return;
  }
  sp.creating = true;
  sp.createErr = '';
  spRenderRates();
  const res = await api.shipCreate({
    accountId: sel.acct.id, serviceCode: sel.code, serviceName: sel.name, price: sel.price,
    kind: sp.kind, party: sp.party, pkg: spPkg(), value: parseFloat($('spVal').value) || 0, signature: spSig(),
    reference: ref, reference2: $('spRef2').value.trim(), fromPo: sp.src === 'po' && !!sp.order, source: sp.mkt || '',
    saveAddress: sp.src === 'man' && $('spMSave').checked, addressId: sp.src === 'man' ? sp.addressId : null,
    second: have.length > 0,
  });
  sp.creating = false;
  if (!res.ok) {
    sp.createErr = res.error || 'UPS did not create the label.';
    // a label for this PO# turned up since the lookup (or the reference was
    // typed by hand): nothing was bought, the notice shows what it has
    if (res.duplicate && res.have) { sp.have = { ref, list: res.have }; spRenderHave(); }
    spRenderRates();
    return;
  }
  sp.done = res;
  sp.freshId = res.label.id;
  spRenderHave();
  spRenderRates();
  spLoadLog();
  if (sp.src === 'man' && $('spMSave').checked) spLoadBook();
  let autoPrint = false;
  try { autoPrint = localStorage.getItem('spAutoPrint') === '1'; } catch { /* default off */ }
  if (autoPrint) spPrint(res.label.id);
}

function spRenderDone() {
  const { label: l, gif, size } = sp.done;
  const wide = size && size.width > size.height;
  $('spRates').innerHTML = `<div class="sp-done">
    <div class="sp-done-h"><span class="ok">✓</span><b>Label created</b>${l.test ? ' <span class="sp-test">Test</span>' : ''}${l.signature ? '<span class="sp-sigtag">Signature</span>' : ''}<span class="trk">${esc(l.tracking)}</span></div>
    <div class="sp-label">${gif ? `<img class="${wide ? 'is-wide' : 'is-tall'}" src="data:image/gif;base64,${gif}" alt="UPS label" />` : '<div class="none">UPS sent no label image. The shipment exists; void it from the list below if it is not needed.</div>'}</div>
    <div class="sp-done-acts">
      <button class="btn btn-primary" id="spDonePrint" type="button">Print</button>
      <button class="btn btn-ghost" id="spDonePdf" type="button">Save PDF</button>
      <button class="btn btn-ghost" id="spDoneCopy" type="button">Copy tracking</button>
    </div>
  </div>`;
  $('spDonePrint').onclick = () => spOpenPrint(l.id);
  $('spDonePdf').onclick = () => spPdf(l.id);
  $('spDoneCopy').onclick = async () => { await api.copyText(l.tracking); toast('Tracking copied'); };
}

async function spPrint(id, opts) {
  const res = await api.shipPrint(id, opts);
  if (!res.ok) toast(`Print failed: ${res.error}`, 4000);
  else if (res.printed) toast('Sent to the printer');
}

// Download PDF (owner 2026-10-20): only in the browser copy of the app, a
// real browser download of the label already bought, served by the app at
// /labels/<id>/pdf. The desktop keeps its PDF button (a save dialog).
function spDownloadLink(l) {
  if (!window.__DWS_WEB__) return '';
  const ref = String(l.reference || l.tracking).replace(/[^\w.-]+/g, '_');
  const name = `${l.kind === 'return' ? 'return' : 'label'}-${ref}.pdf`;
  return `<a class="sp-link" data-act="download" data-testid="label-download-pdf" data-po="${esc(l.reference || '')}" data-tracking="${esc(l.tracking)}"`
    + ` href="/labels/${Number(l.id)}/pdf" download="${esc(name)}">Download PDF</a>`;
}
async function spDownload(a) {
  if (a.dataset.busy) return;
  a.dataset.busy = '1';
  const label = a.textContent;
  a.textContent = 'Downloading…';
  try {
    const res = await fetch(a.getAttribute('href'), { credentials: 'same-origin' });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || `The app answered ${res.status}`);
    }
    const blob = await res.blob();
    const m = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '');
    const url = URL.createObjectURL(blob);
    const dl = document.createElement('a');
    dl.href = url; dl.download = (m && m[1]) || a.getAttribute('download') || 'label.pdf';
    document.body.appendChild(dl); dl.click(); dl.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    toast(`Download failed: ${e.message}`, 6000);
  } finally {
    a.textContent = label;
    delete a.dataset.busy;
  }
}

async function spPdf(id) {
  const res = await api.shipPdf(id);
  if (res.ok) toast('Label saved as PDF');
  else if (!res.canceled) toast(`PDF failed: ${res.error}`, 4000);
}

function spReset() {
  sp.done = null; sp.order = null; sp.poKey = ''; sp.party = null; sp.addressId = null;
  sp.rates = null; sp.ratesErr = ''; sp.pick = ''; sp.createErr = ''; sp.lookupMsg = '';
  $('spPo').value = ''; $('spVal').value = ''; $('spWt').value = ''; $('spRefIn').value = ''; $('spRef2').value = ''; $('spPaste').value = '';
  spSetMkt('');
  $('spMSave').checked = false;
  $('spSig').checked = false;
  for (const id of Object.values(SP_MAN)) $(id).value = '';
  spApplyBox(false);
  spRenderAll();
  (sp.src === 'po' ? $('spPo') : $('spMName')).focus();
}

/* address book */
async function spLoadBook() {
  const res = await api.shipAddresses();
  sp.book = (res && res.addresses) || [];
  spRenderBook();
}

function spRenderBook() {
  const el = $('spBook');
  if (!sp.book.length) { el.innerHTML = '<span class="sp-dim">— tick "Save to the address book" on a label to add one</span>'; return; }
  el.innerHTML = sp.book.slice(0, 8).map(a => `<span class="sp-chip" data-id="${a.id}" title="${esc([a.name, a.line1, `${a.city}, ${a.state} ${a.zip}`].filter(Boolean).join(' · '))}">${esc(a.company || a.name)}<button class="x" type="button" title="Remove from the address book">×</button></span>`).join('');
  el.querySelectorAll('.sp-chip').forEach(c => {
    c.onclick = (e) => {
      const id = Number(c.dataset.id);
      if (e.target.closest('.x')) {
        api.shipAddressDelete(id).then(spLoadBook);
        return;
      }
      spFillManual(sp.book.find(a => a.id === id), id);
    };
  });
}

/* labels list */
async function spLoadLog() {
  const res = await api.shipList(sp.logDays);
  sp.log = (res && res.labels) || [];
  sp.shared = !!(res && res.shared);
  sp.dups = (res && res.dups) || {};
  spRenderLog();
}

// the marketplace a label is for (owner 2026-10-21): optional, Walmart /
// eBay / Temu from a dropdown; a PO# lookup picks the order's own
function spMktOf(src) {
  const s = String(src || '').toLowerCase();
  return s.includes('walmart') ? 'Walmart' : s.includes('ebay') ? 'eBay' : s.includes('temu') ? 'Temu' : '';
}
function spSetMkt(m) {
  sp.mkt = ['Walmart', 'eBay', 'Temu'].includes(m) ? m : '';
  $('spMkt').value = sp.mkt;
  $('spMktDot').className = `sp-mkt-dot${sp.mkt ? ` is-${sp.mkt.toLowerCase()}` : ''}`;
}
$('spMkt').addEventListener('change', () => spSetMkt($('spMkt').value));

// how many live labels a row's PO# has, when it has more than one
function spDupCount(l) {
  if (l.kind !== 'ship' || l.voided_at || !l.reference) return 0;
  return sp.dups[String(l.reference).trim().toUpperCase()] || 0;
}
function spRenderLog() {
  const dupOnly = sp.logKind === 'dup';
  const rows = sp.log.filter(l => (dupOnly ? spDupCount(l) > 0 : !sp.logKind || l.kind === sp.logKind));
  if (dupOnly) rows.sort((a, b) => String(a.reference).localeCompare(String(b.reference)) || String(a.created_at).localeCompare(String(b.created_at)));
  const live = rows.filter(l => !l.voided_at);
  const spend = live.reduce((t, l) => t + (Number(l.cost) || 0), 0);
  const range = { 0: 'today', 7: 'last 7 days', 30: 'last 30 days' }[sp.logDays] || '';
  $('spLogSum').textContent = `${range} · ${live.length} label${live.length === 1 ? '' : 's'} · ${spMoney(spend)}${sp.shared ? ' · every computer' : ''}`;
  $('spLogEmpty').hidden = rows.length > 0;
  $('spLogEmpty').textContent = dupOnly ? `No PO# has more than one live label in the ${range === 'today' ? 'last 30 days' : range}.` : `No labels ${range === 'today' ? 'yet today' : `in the ${range}`}.`;
  // the Computer column and the Duplicates chip only mean something with the shared folder on, or a duplicate made here
  const nDup = Object.keys(sp.dups).length;
  $('spLogPcTh').hidden = !sp.shared;
  $('spLogPcTh').closest('table').classList.toggle('is-shared', sp.shared); // one more column: tighter cells
  const dupBtn = $('spLogKind').querySelector('[data-k="dup"]');
  dupBtn.hidden = !nDup && !dupOnly;
  dupBtn.textContent = nDup ? `Duplicates · ${nDup}` : 'Duplicates';
  $('spLogBody').innerHTML = rows.map(l => {
    const t = new Date(l.created_at);
    const when = sp.logDays ? `${t.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${fmtTime(l.created_at)}` : fmtTime(l.created_at);
    const mk = spMktOf(l.source);
    const nDupRow = spDupCount(l);
    const ref = (l.reference ? `${esc(l.reference)}${l.from_po ? '' : '<small>· no PO#</small>'}` : `${esc(l.party_name)}<small>· no ref</small>`)
      + (mk ? `<span class="sp-mk">${mk}</span>` : '')
      + (nDupRow ? `<span class="sp-dup" title="This PO# has ${nDupRow} live labels across every computer and both accounts">${nDupRow} labels</span>` : '');
    // a label made on another computer is reprinted and voided there
    const far = !!l.remote;
    const pc = sp.shared ? `<td class="pc${far ? '' : ' is-me'}">${esc(l.station || '')}</td>` : '';
    const kind = l.voided_at ? '<span class="sp-k void">Voided</span>' : `<span class="sp-k ${l.kind}">${l.kind === 'return' ? 'Return' : 'Ship'}</span>`;
    return `<tr class="${l.voided_at ? 'is-void' : ''}${l.id === sp.freshId ? ' is-fresh' : ''}${far ? ' is-far' : ''}${nDupRow ? ' is-dup' : ''}" data-id="${esc(String(l.id))}">`
      + `<td class="sel">${l.voided_at || far ? '' : `<input type="checkbox" data-sel="${l.id}" ${spSel.has(l.id) ? 'checked' : ''} />`}</td>`
      + `<td class="m">${esc(when)}</td><td class="m">${ref}</td><td>${kind}${l.test ? ' <span class="sp-test">Test</span>' : ''}</td>`
      + `<td>${esc(l.service_name)}${l.signature ? '<span class="sp-sigtag" title="Bought with a signature on delivery">Signature</span>' : ''}</td><td>${esc(l.account_name)}</td>${pc}<td class="m">${esc(l.tracking)}</td>`
      + `<td class="num">${l.value ? spMoney(l.value) : '—'}</td><td class="num">${spMoney(l.cost)}</td>`
      + `<td${far ? ` title="Reprint or void this label on ${esc(l.station)}, the computer that made it"` : ''}><div class="sp-acts">${l.voided_at || far ? '' : `<button class="sp-link" data-act="print" type="button">Reprint</button><button class="sp-link" data-act="pdf" type="button">PDF</button>${spDownloadLink(l)}<button class="sp-link v" data-act="void" type="button">Void</button>`}</div></td></tr>`;
  }).join('');
  sp.freshId = 0;
  spSelSync();
}

// Print selected (owner 2026-10-21): buy labels, then tick them here and
// print them all in one go
function spSelSync() {
  const live = new Set(sp.log.filter(l => !l.voided_at).map(l => l.id));
  for (const id of [...spSel]) if (!live.has(id)) spSel.delete(id);
  const boxes = [...document.querySelectorAll('#spLogBody [data-sel]')];
  $('spLogAll').checked = boxes.length > 0 && boxes.every(b => b.checked);
  $('spLogAll').indeterminate = !$('spLogAll').checked && boxes.some(b => b.checked);
  $('spPrintSel').hidden = spSel.size === 0;
  $('spPrintSel').textContent = `Print selected · ${spSel.size}`;
}
$('spLogBody').addEventListener('change', (e) => {
  const b = e.target.closest('[data-sel]');
  if (!b) return;
  if (b.checked) spSel.add(Number(b.dataset.sel)); else spSel.delete(Number(b.dataset.sel));
  spSelSync();
});
$('spLogAll').addEventListener('change', () => {
  const on = $('spLogAll').checked;
  document.querySelectorAll('#spLogBody [data-sel]').forEach(b => { b.checked = on; if (on) spSel.add(Number(b.dataset.sel)); else spSel.delete(Number(b.dataset.sel)); });
  spSelSync();
});
$('spPrintSel').addEventListener('click', async () => {
  // newest last, so the pile comes out in the order the labels were bought
  const ids = sp.log.filter(l => spSel.has(l.id)).map(l => l.id).reverse();
  if (!ids.length) return;
  const res = await api.shipLabel(ids[0]);
  if (!res || !res.ok) { toast(`Print failed: ${(res && res.error) || 'label not found'}`, 4000); return; }
  if (!sp.info) { const info = await api.shipInfo(); sp.info = info && info.ok ? info : null; }
  osShowLabel(res, { reprint: true, ids });
});

$('spLogBody').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const id = Number(b.closest('tr').dataset.id);
  if (b.dataset.act === 'download') { e.preventDefault(); spDownload(b); return; }
  if (b.dataset.act === 'print') spOpenPrint(id);
  else if (b.dataset.act === 'pdf') spPdf(id);
  else if (b.dataset.act === 'void') {
    const l = sp.log.find(x => x.id === id);
    if (!l || !confirm(`Void the UPS label ${l.tracking}${l.reference ? ` (${l.reference})` : ''}?\nUPS credits an unused label back to the ${l.account_name} account.`)) return;
    b.disabled = true;
    const res = await api.shipVoid(id);
    if (!res.ok) { b.disabled = false; toast(`Void failed: ${res.error}`, 5000); return; }
    toast('Label voided');
    spLoadLog();
  }
});

$('spLogKind').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  sp.logKind = b.dataset.k;
  $('spLogKind').querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b));
  // two labels for one PO# are rarely made the same day: Duplicates looks
  // back over the 30 days the check itself covers
  if (sp.logKind === 'dup' && sp.logDays !== 30) { sp.logDays = 30; $('spLogRange').value = '30'; spLoadLog(); return; }
  spRenderLog();
});
$('spLogRange').addEventListener('change', () => { sp.logDays = Number($('spLogRange').value) || 0; spLoadLog(); });

$('spSrcPo').addEventListener('click', () => spSetSrc('po'));
$('spSrcMan').addEventListener('click', () => spSetSrc('man'));
$('spKindShip').addEventListener('click', () => spSetKind('ship'));
$('spKindRet').addEventListener('click', () => spSetKind('return'));
$('spPo').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); spLookup(); } });
// a scanner or a paste brings the whole PO# at once — look it up right away
$('spPo').addEventListener('paste', () => setTimeout(spLookup, 0));
$('spPo').addEventListener('input', () => {
  if (!$('spPo').value.trim() && (sp.order || sp.lookupMsg)) spReset();
});
for (const id of Object.values(SP_MAN)) {
  $(id).addEventListener('input', () => { sp.addressId = null; spManualChanged(); });
}
$('spPasteBtn').addEventListener('click', () => {
  $('spPaste').hidden = !$('spPaste').hidden;
  if (!$('spPaste').hidden) $('spPaste').focus();
});
$('spPaste').addEventListener('input', () => {
  const a = spParseAddress($('spPaste').value);
  if (!a.zip) return;
  spFillManual(a);
  $('spPaste').value = '';
  $('spPaste').hidden = true;
});
$('spBox').addEventListener('change', () => { spApplyBox(); spScheduleRates(); });
for (const id of ['spWt', 'spDl', 'spDw', 'spDh']) {
  $(id).addEventListener('input', () => { if ($(id) !== $('spWt')) { $('spBox').value = 'custom'; spBoxTool.render(); } spScheduleRates(700); });
}
// the declared value changes the price (UPS charges for coverage over $100)
$('spVal').addEventListener('input', () => spScheduleRates(700));
$('spSig').addEventListener('change', () => spScheduleRates(0));

/* Settings › UPS labels */
function fillUpsSettings(u) {
  (u.accounts || []).slice(0, 2).forEach((a, i) => {
    $(`setUpsName${i}`).value = a.name || '';
    $(`setUpsAcct${i}`).value = a.accountNumber || '';
    setSecretField(`setUpsId${i}`, a.hasClientId);
    setSecretField(`setUpsSecret${i}`, a.hasClientSecret);
    $(`setUpsRes${i}`).textContent = '';
    $(`setUpsRes${i}`).className = 'test-result';
  });
  for (const box of document.querySelectorAll('.ups-addr')) {
    const a = u[box.dataset.addr] || {};
    box.querySelectorAll('[data-f]').forEach(inp => { inp.value = a[inp.dataset.f] || ''; });
  }
  $('setUpsTest').checked = !!u.test;
  const sel = $('setUpsPrinter');
  sel.innerHTML = `<option value="">Ask every time</option>${u.printer ? `<option value="${esc(u.printer)}">${esc(u.printer)}</option>` : ''}`;
  sel.value = u.printer || '';
  api.shipPrinters().then(res => {
    const names = ((res && res.printers) || []);
    sel.innerHTML = '<option value="">Ask every time</option>' + names.map(p => `<option value="${esc(p.name)}">${esc(p.label)}</option>`).join('')
      + (u.printer && !names.some(p => p.name === u.printer) ? `<option value="${esc(u.printer)}">${esc(u.printer)} (not found)</option>` : '');
    sel.value = u.printer || '';
  });
}

function readUpsAccount(i) {
  return {
    id: i === 0 ? 'a' : 'b',
    name: $(`setUpsName${i}`).value.trim(),
    accountNumber: $(`setUpsAcct${i}`).value.trim().toUpperCase(),
    clientId: $(`setUpsId${i}`).value.trim(),
    clientSecret: $(`setUpsSecret${i}`).value.trim(),
  };
}

function readUpsSettings() {
  const out = { accounts: [readUpsAccount(0), readUpsAccount(1)], test: $('setUpsTest').checked, printer: $('setUpsPrinter').value };
  for (const box of document.querySelectorAll('.ups-addr')) {
    const a = {};
    box.querySelectorAll('[data-f]').forEach(inp => { a[inp.dataset.f] = inp.value.trim(); });
    a.state = String(a.state || '').toUpperCase();
    out[box.dataset.addr] = a;
  }
  return out;
}

document.querySelectorAll('.ups-test').forEach(b => b.addEventListener('click', async () => {
  const i = Number(b.dataset.i);
  const out = $(`setUpsRes${i}`);
  out.className = 'test-result';
  out.textContent = 'Connecting…';
  const res = await api.shipTest(readUpsAccount(i), $('setUpsTest').checked);
  out.textContent = res.ok ? 'Connected' : res.error;
  out.classList.add(res.ok ? 'is-ok' : 'is-fail');
}));

/* Settings › Browser (owner 2026-10-20): the private link to this app in a browser */
async function fillWebSettings() {
  const w = await api.webInfo();
  $('setWebOn').checked = !!w.enabled;
  $('setWebRow').hidden = !w.enabled || !w.url;
  $('setWebUrl').textContent = w.url ? w.url.replace(/\?k=.*/, '?k=••••••') : '';
  $('setWebUrl').dataset.url = w.url || '';
  $('setWebNote').textContent = w.error || (w.enabled ? 'Keep the link private: it opens everything this app can do.' : '');
  $('setWebNote').classList.toggle('is-fail', !!w.error);
  $('setWebNew').hidden = !!window.__DWS_WEB__;
}
$('setWebCopy').addEventListener('click', async () => { await api.copyText($('setWebUrl').dataset.url); toast('Link copied'); });
$('setWebOpen').addEventListener('click', async () => { const r = await api.webOpen(); if (!r.ok) toast(r.error, 4000); });
$('setWebNew').addEventListener('click', async () => {
  if (!confirm('Make a new link? The old one stops working, including in any open browser tab.')) return;
  const r = await api.webNewKey();
  if (!r.ok) { toast(r.error, 4000); return; }
  fillWebSettings();
  toast('New link made');
});

/* Settings › Shared server (owner 2026-11-18: "how can I set up the other
   computers?"): this computer's sign-in to the office server. The address
   and a person's own login, typed once; the password is not kept. Pages
   still share through the Drive folder until each one is connected. */
function drawLink(v) {
  const inn = !!v.signedIn;
  $('setLinkIn').hidden = !inn;
  $('setLinkForm').hidden = inn;
  if (inn) $('setLinkWho').textContent = `${v.name || v.username}${v.role ? ` · ${v.role}` : ''} · ${v.url.replace(/^https?:\/\//, '')}`;
  else if (v.url && !$('setLinkUrl').value) { $('setLinkUrl').value = v.url.replace(/^https?:\/\//, ''); $('setLinkUser').value = v.username || ''; }
  $('setLinkNote').textContent = v.error ? v.error
    : inn ? (v.online ? 'Connected. Pages still share through the Drive folder until each one is switched to the server.' : 'Signed in. Checking the server…')
    : 'Type the address shown on the server computer (Settings › General › Office server) and your own login.';
  $('setLinkNote').classList.toggle('is-fail', !!v.error);
}
async function fillLinkSettings() {
  drawLink(await api.linkStatus(true));
  const s = await api.serverInfo();
  $('setLinkHere').hidden = !s.running;
  $('setLinkHere').dataset.url = s.running ? s.local : '';
}
if (api.on) api.on('link:changed', (v) => { if ($('settingsDialog').open) drawLink(v); });
$('setLinkHere').addEventListener('click', () => { $('setLinkUrl').value = $('setLinkHere').dataset.url.replace(/^https?:\/\//, ''); $('setLinkUser').focus(); });
async function linkSignIn() {
  const b = $('setLinkGo');
  b.disabled = true; b.textContent = 'Signing in…';
  const r = await api.linkSignIn({ url: $('setLinkUrl').value, username: $('setLinkUser').value, password: $('setLinkPass').value }).catch(err => ({ ok: false, error: err.message }));
  b.disabled = false; b.textContent = 'Sign in';
  if (r.ok) { $('setLinkPass').value = ''; drawLink(r); return; }
  $('setLinkNote').textContent = r.error;
  $('setLinkNote').classList.add('is-fail');
}
$('setLinkGo').addEventListener('click', linkSignIn);
$('setLinkPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); linkSignIn(); } });
$('setLinkOut').addEventListener('click', async () => { drawLink(await api.linkSignOut()); });
$('setLinkTest').addEventListener('click', async () => {
  const v = await api.linkStatus(true);
  drawLink(v);
  toast(v.online ? 'Connected to the server' : (v.error || 'No answer from the server'), v.online ? 2500 : 5000);
});

/* Settings › Office server (owner 2026-11-18): one computer holds the shared
   database. The tick takes effect on Save; Check reads the shared folder
   and changes nothing; Bring it in copies the folder's records into the
   server (the folder is only read). */
// the server keeping itself current from the Drive folder, in a sentence
function serverTopUpNote(t) {
  if (!t) return '';
  if (t.error) return ` ${t.error}`;
  const at = (v) => new Date(v).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  if (!t.lastCheck) return ' It keeps itself up to date from your Drive folder; the first look is in a moment.';
  return ` It keeps itself up to date from your Drive folder: last looked ${at(t.lastCheck)}${t.lastChange ? `, last brought something in ${at(t.lastChange)}` : ''}.`;
}
async function fillServerSettings() {
  const v = await api.serverInfo();
  $('setSrvOn').checked = !!v.enabled;
  $('setSrvRow').hidden = !v.running;
  const addr = (v.addresses || [])[0] || '';
  $('setSrvUrl').textContent = addr;
  $('setSrvUrl').dataset.url = addr;
  $('setSrvUrl').title = (v.addresses || []).join('   ');
  $('setSrvImport').hidden = !v.running;
  $('setSrvNote').textContent = v.error ? v.error
    : v.running ? `Running. ${v.records.toLocaleString()} records, ${v.logins} login${v.logins === 1 ? '' : 's'}. Other computers in the office use the address below. Keep DWS Stock open on this computer.${serverTopUpNote(v.topUp)}`
    : v.enabled ? 'Starting…'
    : 'Tick this on one always-on computer in the office, then Save. The other computers keep working as they do now.';
  $('setSrvNote').classList.toggle('is-fail', !!v.error);
  // backup and passwords only mean something while the server runs here
  $('setSrvMore').hidden = !v.running;
  if (!v.running) return;
  $('setSrvBackupDir').textContent = v.backupDir || 'This computer only';
  $('setSrvBackupClear').hidden = !v.backupDir;
  const when = v.lastBackup ? new Date(v.lastBackup).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  $('setSrvBackupNote').textContent = v.backupError ? `The last backup had a problem: ${v.backupError.replace(/^\S+ /, '')}`
    : `A full copy is made once a day and the newest 14 are kept. ${when ? `Last one: ${when}.` : 'None has run yet.'} ${v.backupDir
      ? 'A second copy goes to the folder above.' : 'Choose a folder Google Drive syncs to keep a second copy outside this computer. Use one only you can open: the copy holds everything.'}`;
  $('setSrvBackupNote').classList.toggle('is-fail', !!v.backupError);
  const l = await api.serverLogins();
  const sel = $('setSrvResetUser');
  const keep = sel.value;
  sel.replaceChildren(...(l.logins || []).map(u => { const o = document.createElement('option'); o.value = u.id; o.textContent = `${u.username} · ${u.role}`; return o; }));
  if (keep) sel.value = keep;
  const none = !(l.logins || []).length;
  for (const id of ['setSrvResetUser', 'setSrvResetPass', 'setSrvResetBtn']) $(id).disabled = none;
  if (none) $('setSrvResetNote').textContent = 'No logins yet. Press Open and create the owner login first.';
  else if (!$('setSrvResetNote').dataset.said) $('setSrvResetNote').textContent = 'For a forgotten password. It only works here, on the server computer, and signs that login out everywhere.';
}
$('setSrvBackupChoose').addEventListener('click', async () => { const r = await api.serverChooseBackup(); if (r.ok) fillServerSettings(); else if (!r.canceled) toast(r.error, 4000); });
$('setSrvBackupClear').addEventListener('click', async () => { await api.serverClearBackup(); fillServerSettings(); });
$('setSrvBackupNow').addEventListener('click', async () => {
  const b = $('setSrvBackupNow');
  b.disabled = true;
  const r = await api.serverBackupNow().catch(err => ({ ok: false, error: err.message }));
  b.disabled = false;
  toast(r.ok ? 'Backup made' : r.error, r.ok ? 2500 : 5000);
  fillServerSettings();
});
$('setSrvResetBtn').addEventListener('click', async () => {
  const note = $('setSrvResetNote');
  const r = await api.serverResetPassword($('setSrvResetUser').value, $('setSrvResetPass').value);
  note.dataset.said = '1';
  note.textContent = r.ok ? `Password set for ${r.username}. They sign in with the new one.` : r.error;
  note.classList.toggle('is-fail', !r.ok);
  if (r.ok) $('setSrvResetPass').value = '';
});
$('setSrvCopy').addEventListener('click', async () => { await api.copyText($('setSrvUrl').dataset.url); toast('Address copied'); });
$('setSrvOpen').addEventListener('click', async () => { const r = await api.serverOpen(); if (!r.ok) toast(r.error, 4000); });
// a few plain lines first; the full list by kind waits behind Show details
function showServerDetails(open) {
  $('setSrvReport').hidden = !open;
  $('setSrvDetails').textContent = open ? 'Hide details' : 'Show details';
  $('setSrvDetails').setAttribute('aria-expanded', open ? 'true' : 'false');
}
$('setSrvDetails').addEventListener('click', () => showServerDetails($('setSrvReport').hidden));
async function serverFolderJob(btn, busyText, run) {
  const sum = $('setSrvSummary');
  const para = (text, bad) => { const p = document.createElement('p'); p.textContent = text; if (bad) p.className = 'is-fail'; return p; };
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = busyText;
  sum.hidden = false; sum.replaceChildren(para('Reading the folder…'));
  $('setSrvDetailsRow').hidden = true; showServerDetails(false);
  const r = await run().catch(err => ({ ok: false, error: err.message }));
  btn.disabled = false; btn.textContent = label;
  if (!r.ok) { sum.replaceChildren(para(r.error, true)); return; }
  sum.replaceChildren(...r.summary.lines.map(t => para(t)), ...r.summary.issues.map(t => para(t, true)));
  $('setSrvReport').textContent = r.text;
  $('setSrvDetailsRow').hidden = false;
  fillServerSettings();
}
$('setSrvCheck').addEventListener('click', () => serverFolderJob($('setSrvCheck'), 'Checking…', () => api.serverCheck()));
$('setSrvImport').addEventListener('click', () => {
  if (!confirm('Bring the shared folder\'s records into the server? The folder itself is only read, and pressing this again later only adds what is new.')) return;
  serverFolderJob($('setSrvImport'), 'Bringing it in…', () => api.serverImport());
});

$('setWmTest').addEventListener('click', async () => {
  const out = $('setWmRes');
  out.className = 'test-result';
  out.textContent = 'Connecting…';
  const res = await api.walmartTest({ clientId: $('setWmId').value.trim(), clientSecret: $('setWmSecret').value.trim() });
  out.textContent = !res.ok ? res.error
    : res.carriers && res.carriers.length ? `Connected · Carriers: ${res.carriers.join(', ')}` : 'Connected';
  out.classList.add(res.ok ? 'is-ok' : 'is-fail');
});

$('setUpsSame').addEventListener('click', () => {
  const from = document.querySelector('.ups-addr[data-addr="shipFrom"]');
  const to = document.querySelector('.ups-addr[data-addr="returnTo"]');
  from.querySelectorAll('[data-f]').forEach(inp => { to.querySelector(`[data-f="${inp.dataset.f}"]`).value = inp.value; });
});


/* ---------- Ship from the Orders line (owner 2026-10-20, design variants/orders-ship.html) ----------
   A panel under the row: the order's ship-to, box, weight, value and PO#,
   then one rate list — Ship with Walmart (Walmart orders) and both UPS
   accounts — filtered by chips, cheapest starred and picked. Create label
   puts the tracking on the row (Process stays a separate press) and opens
   a print popup. */

// var, not let: the row renderer reads these, and may run before this part
// of the file has
var os = null; // { rowId, po, channel, party, value, walmart, rates, loading, err, via, pick, creating, seq, timer }

function osCanShip(row) {
  return !!(state && !state.captureOnly && state.pages && state.pages.ship && !row.tracking && row.status !== 'synced');
}

/* A label already made for this PO# in the Ship tab (owner 2026-11-12:
   "you made a shipping label for this in the ship tab already, do you mean
   to use this?"). The Orders line says so with a one-press Use, and the Ship
   drawer asks before a second label is bought. Use buys nothing: the
   label's tracking lands on the line and the label becomes the line's. */
var OS_BOX = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z"/></svg>';
function osTabLabel(row) {
  return (state && state.tabLabels && state.tabLabels[row.id]) || null;
}
// "UPS Ground · DWS account", "Today 10:42 AM", "1.1 lb · 9x6x3", "$9.12"
function osHaveParts(l) {
  const d = l.at ? new Date(l.at) : null;
  const ok = d && !Number.isNaN(d.getTime());
  const today = ok && d.toDateString() === new Date().toDateString();
  const when = ok ? `${today ? 'Today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${fmtTime(l.at)}` : '';
  const pkg = [Number(l.weight) > 0 ? `${Number(l.weight)} lb` : '', l.dims ? String(l.dims).replace(/x/gi, ' × ') : ''].filter(Boolean).join(' · ');
  return {
    svc: [l.service, l.account ? `${l.account} account` : ''].filter(Boolean).join(' · '),
    when, pkg, cost: l.cost == null ? '' : spMoney(l.cost),
  };
}
// where the label the order already has came from (owner 2026-11-14: a
// label made on another computer counts the same as one made here)
function osHaveChip(l) {
  // the computer's name leads: the Tracking column is a fixed width and trims
  // the end of the chip, and the name is the part that must survive
  if (l.station) return l.kind === 'tracking' ? `${l.station} tracking` : `${l.station} label`;
  return l.kind === 'tab' ? 'Label made in Ship tab' : 'Label made on this computer';
}
function osHaveWhere(l) {
  if (l.station) return l.kind === 'tracking' ? `Tracking added on ${l.station}` : `Made on ${l.station}`;
  return l.kind === 'tab' ? 'Made in the Ship tab' : 'Made on this computer';
}
function osHaveLine(l) {
  const p = osHaveParts(l);
  return [`${osHaveWhere(l)}: ${l.tracking}`, p.svc, p.when, p.pkg, p.cost, l.more ? `+${l.more} more` : ''].filter(Boolean).join(' · ');
}
// the notice's headline and the one-line question under it
function osHaveSay(l) {
  if (l.station && l.kind === 'tracking') {
    return { b: `${l.station} already put tracking on this order.`, q: l.processed ? 'It was processed there. Use it so the order does not ship twice.' : 'Use it so the order does not ship twice.' };
  }
  if (l.station) return { b: `This order already has a label, made on ${l.station}.`, q: 'Use it so the order does not ship twice.' };
  if (l.kind === 'tab') return { b: 'You already made a label for this order in the Ship tab.', q: 'Do you mean to use it?' };
  return { b: 'This order already has a label, made on this computer.', q: 'Do you mean to use it?' };
}
// buying anyway takes a deliberate yes, naming the label the order has
function osConfirmSecond(l, po) {
  const p = osHaveParts(l);
  const made = l.station ? `made on ${l.station}` : (l.kind === 'tab' ? 'made in the Ship tab' : 'made on this computer');
  const what = l.kind === 'tracking' ? `tracking ${l.tracking}, added on ${l.station}` : `a label, ${l.tracking}, ${made}`;
  return rcConfirm({
    title: 'Create a second label?',
    body: `${po ? `${po} ` : 'This order '}already has ${what}${p.when ? ` (${p.when})` : ''}. A second label means a second package can go to the same buyer.`,
    ok: 'Create a second label',
  });
}
// the drawer's notice; hidden when this line has no Ship-tab label
function osRenderHave() {
  const el = $('osHave');
  const l = os && os.have;
  el.hidden = !l;
  $('osHaveOr').hidden = !l;
  if (!l) { el.innerHTML = ''; return; }
  const p = osHaveParts(l);
  const say = osHaveSay(l);
  // a label made on another computer is reprinted (and voided) there
  el.innerHTML = `<div class="os-have-ic">${OS_BOX}</div>
    <div class="os-have-t"><b>${esc(say.b)}</b><span class="q">${esc(say.q)}</span>
      <div class="d">${[p.svc ? `<span>${esc(p.svc)}</span>` : '', `<span class="mono">${esc(l.tracking)}</span>`, p.when ? `<span>${esc(p.when)}</span>` : '', p.pkg ? `<span>${esc(p.pkg)}</span>` : '', p.cost ? `<span>${esc(p.cost)}</span>` : '', l.more ? `<span>+${l.more} more for this PO#</span>` : ''].join('')}</div></div>
    <div class="os-have-a"><button class="btn btn-primary" id="osHaveUse" type="button" ${os.using ? 'disabled' : ''}>${os.using ? 'Adding…' : (l.kind === 'tracking' ? 'Use this tracking' : 'Use this label')}</button>
      ${l.station ? `<span class="os-have-far">Reprint it on ${esc(l.station)}</span>` : '<button class="sp-link" id="osHavePrint" type="button">Reprint it</button>'}</div>`;
  $('osHaveUse').onclick = () => osUseLabel(os.rowId, l.station ? { station: l.station, tracking: l.tracking } : l.id);
  if ($('osHavePrint')) $('osHavePrint').onclick = () => spOpenPrint(l.id);
}
// have: the id of a label made on this computer, or { station, tracking }
// for one another computer made
async function osUseLabel(rowId, have) {
  if (os && os.rowId === rowId) { if (os.using || os.creating) return; os.using = true; osRenderHave(); }
  const far = have && typeof have === 'object';
  const res = await (far ? api.orderShipUseShared(rowId, have.station, have.tracking) : api.orderShipUseLabel(rowId, have)).catch(e => ({ ok: false, error: e.message }));
  if (os && os.rowId === rowId) os.using = false;
  if (!res || !res.ok) {
    toast((res && res.error) || 'Could not use that label.', 5000);
    if (os && os.rowId === rowId) osRenderHave();
    return;
  }
  // the state push that carries the tracking usually closed the drawer already
  if (os && os.rowId === rowId) osClose();
  toast(far ? `Tracking ${res.tracking} added from ${res.station}. Nothing was bought.` : `Tracking added from the Ship-tab label ${res.tracking}`, 4000);
}

async function osToggle(row) {
  if (os && os.rowId === row.id) { osClose(); return; }
  os = { rowId: row.id, po: row.order_number, channel: row.channel, loading: true, rates: null, err: '', via: '', pick: '', seq: 0, key: '', saved: null, have: osTabLabel(row), using: false };
  // the box presets come from Settings › Shipping
  if (!sp.info) { const info = await api.shipInfo(); sp.info = info && info.ok ? info : null; }
  if (!os || os.rowId !== row.id) return;
  osFillDrawer(row);
  osOpenDrawer();
  render();
  osPrep();
}

function osOpenDrawer() {
  const d = $('osDrawer');
  clearTimeout(osDrawerTimer);
  d.classList.remove('is-closing');
  $('osScrim').hidden = false;
  d.setAttribute('aria-hidden', 'false');
  void d.offsetWidth; // start the slide from off-screen
  d.classList.add('is-open');
}
var osDrawerTimer = null;
function osHideDrawer() {
  const d = $('osDrawer');
  if (!d.classList.contains('is-open')) return;
  $('osScrim').hidden = true;
  d.setAttribute('aria-hidden', 'true');
  d.classList.add('is-closing'); // stays visible while it slides out
  d.classList.remove('is-open');
  clearTimeout(osDrawerTimer);
  osDrawerTimer = setTimeout(() => d.classList.remove('is-closing'), 280);
}

function osClose() {
  os = null;
  osHideDrawer();
  if (state) render();
}

// Esc cancels the open drawer (owner 2026-10-20). On window, so it runs
// before the row's own Esc (next order); an open customer card or dialog
// takes Esc first, and a label being bought is never abandoned.
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !os || os.creating || custCard || document.querySelector('dialog[open]')) return;
  e.preventDefault();
  e.stopPropagation();
  // a size being added is let go first; the drawer stays
  if (os.boxAdd) { osBoxAddCancel(); $('osBox').focus(); return; }
  osClose();
  focusScan();
}, true);

// after a re-render: mark the line, and let the drawer go when the line has
// its tracking now (or is gone)
function osReattach() {
  if (!os) return;
  const tr = document.querySelector(`#rowsBody tr[data-id="${os.rowId}"]`);
  const row = state && state.rows.find(r => r.id === os.rowId);
  if (!row || row.tracking) { if (!os.creating) { os = null; osHideDrawer(); } return; }
  if (tr) tr.classList.add('os-open');
  // the Ship-tab label was voided (or one was just made) while the drawer is open
  const have = osTabLabel(row);
  if ((have && have.id) !== (os.have && os.have.id)) { os.have = have; osRenderHave(); osRenderRates(); }
}

// the drawer's fixed parts, filled from what the Orders list already knows;
// the Linnworks lookup (osPrep) then fills the address and the saved package
function osFillDrawer(row) {
  const meta = metaFor(row) || {};
  $('osdCh').textContent = channelLabel(row.channel);
  $('osdCh').className = `osd-mk is-${String(row.channel || '').toLowerCase()}`;
  $('osdPo').textContent = row.order_number;
  $('osdRef').textContent = row.order_number;
  const due = rowDue(row);
  $('osdDue').hidden = !due;
  if (due) { $('osdDue').textContent = due.label; $('osdDue').classList.toggle('is-over', !!due.overdue); }
  $('osdAgo').textContent = row.created_at ? `Captured ${fmtTime(row.created_at)}` : '';
  const dsp = meta.despatchBy ? new Date(meta.despatchBy) : null;
  if (dsp && !Number.isNaN(dsp.getTime()) && dsp.getFullYear() > 2010) os.shipBy = `${dsp.getFullYear()}-${String(dsp.getMonth() + 1).padStart(2, '0')}-${String(dsp.getDate()).padStart(2, '0')}`;
  osShowDeliver();
  osRenderCustomer(meta.customer ? { name: meta.customer.name, company: meta.customer.company, lines: meta.customer.address || [], phone: meta.customer.phone } : null);
  // emptied before the items fill it: emptied after, it wiped the SKU line
  // on every order the Orders list already had items for
  $('osRef2').value = '';
  os.ref2Auto = '';
  osRenderItems((meta.items || []).map(i => ({ sku: i.sku || i.channelSku || '', title: i.title || '', qty: i.qty || 1, total: Number(i.lineTotal) || 0, img: i.img || '' })));
  // starts on the size used last, else the first on the list
  let lastBox = '';
  try { lastBox = localStorage.getItem('spBox') || ''; } catch { /* default */ }
  const first = shipBoxes()[Number(lastBox)] && lastBox !== 'custom' ? shipBoxes()[Number(lastBox)] : shipBoxes()[0];
  for (const id of ['osDl', 'osDw', 'osDh']) $(id).value = '';
  os.boxAdd = null;
  osBoxFill(first ? first.name : 'custom');
  osApplyBox();
  $('osWt').value = '';
  $('osVal').value = '';
  // the extras start off on every order: nothing is bought by habit
  $('osSig').checked = false;
  $('osProt').checked = false;
  $('osProtWrap').hidden = true;
  $('osPkTag').innerHTML = '';
  $('osdSum').innerHTML = '';
  osRenderHave();
  osRenderRates();
}

function osRenderCustomer(c) {
  if (!c || !(c.name || (c.lines || []).length)) { $('osAddr').innerHTML = '<span class="osd-dim">Loading…</span>'; return; }
  const ini = String(c.name || c.company || '?').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const copy = (v) => `<button type="button" class="btn-icon" data-copy="${esc(v)}" title="Copy">${ICONS.copy}</button>`;
  const lines = (c.lines || []).filter(Boolean);
  $('osAddr').innerHTML = `<div class="osd-who"><div class="osd-av">${esc(ini)}</div><div><b>${esc(c.name || c.company)}</b>${c.name && c.company ? `<span>${esc(c.company)}</span>` : ''}</div></div>`
    + (lines.length ? `<div class="osd-ln">${OSD_PIN}<div class="v">${lines.map(esc).join('<br>')}</div>${copy(lines.join('\n'))}</div>` : '')
    + (c.phone ? `<div class="osd-ln">${OSD_PHONE}<div class="v mono">${esc(c.phone)}</div>${copy(c.phone)}</div>` : '');
}

// Reference #2 starts as each SKU and its units, e.g. "X230-128GB-GRAY - 1 UNIT"
// (owner 2026-12-10; first 2026-10-22), so the printed label tells the
// packer what goes in the box; typing over it wins. UPS prints one line of
// 35 characters, so several SKUs are written tighter ("SKU-1 UNIT, SKU-2
// UNITS"), and a list that still does not fit names the SKUs that fit and
// says how many more there are (plain ASCII: no ellipsis on a carrier label).
function osRef2Default(items) {
  const per = new Map();
  for (const it of items) {
    const sku = String(it.sku || '').trim();
    if (sku) per.set(sku, (per.get(sku) || 0) + (Number(it.qty) || 1));
  }
  if (!per.size) return '';
  const units = (n) => `${n} UNIT${n === 1 ? '' : 'S'}`;
  const all = [...per];
  const wide = all.map(([sku, n]) => `${sku} - ${units(n)}`).join(', ');
  if (wide.length <= 35) return wide;
  const tight = all.map(([sku, n]) => `${sku}-${units(n)}`);
  if (tight.join(', ').length <= 35) return tight.join(', ');
  for (let k = tight.length - 1; k >= 1; k--) {
    const line = `${tight.slice(0, k).join(', ')} +${tight.length - k} MORE`;
    if (line.length <= 35) return line;
  }
  const tail = tight.length > 1 ? ` +${tight.length - 1} MORE` : '';
  return tight[0].slice(0, 35 - tail.length).trim() + tail;
}

function osRenderItems(items) {
  const n = items.reduce((a, it) => a + (Number(it.qty) || 1), 0);
  const ref2 = $('osRef2');
  if (os && (!ref2.value.trim() || ref2.value === os.ref2Auto)) { os.ref2Auto = osRef2Default(items); ref2.value = os.ref2Auto; }
  $('osdItemsT').textContent = items.length > 1 || n > 1 ? `Items · ${n}` : 'Item';
  $('osdItems').innerHTML = items.length ? items.map(it => `<div class="osd-it">
      <div class="osd-ph">${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" />` : ICONS.box}</div>
      <div style="min-width:0"><div class="osd-it-t">${esc(it.title || it.sku)}</div>${it.title && it.sku ? `<div class="osd-it-s">${esc(it.sku)}</div>` : ''}</div>
      <div class="osd-it-r"><div class="q">×${Number(it.qty) || 1}</div>${it.total > 0 ? `<div class="p">${spMoney(it.total)}</div>` : ''}</div>
    </div>`).join('') : '<span class="osd-dim">Loading…</span>';
}

const OSD_CAL = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z"/></svg>';
const OSD_TRUCK = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M255.42,117l-14-35A15.93,15.93,0,0,0,226.58,72H192V64a8,8,0,0,0-8-8H32A16,16,0,0,0,16,72V184a16,16,0,0,0,16,16H49a32,32,0,0,0,62,0h50a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V120A7.94,7.94,0,0,0,255.42,117ZM192,88h34.58l9.6,24H192ZM32,72H176v64H32ZM80,208a16,16,0,1,1,16-16A16,16,0,0,1,80,208Zm81-24H111a32,32,0,0,0-62,0H32V152H176v12.31A32.11,32.11,0,0,0,161,184Zm31,24a16,16,0,1,1,16-16A16,16,0,0,1,192,208Zm48-24H223a32.06,32.06,0,0,0-31-24V128h48Z"/></svg>';
const OSD_PIN = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M128,64a40,40,0,1,0,40,40A40,40,0,0,0,128,64Zm0,64a24,24,0,1,1,24-24A24,24,0,0,1,128,128Zm0-112a88.1,88.1,0,0,0-88,88c0,31.4,14.51,64.68,42,96.25a254.19,254.19,0,0,0,41.45,38.3,8,8,0,0,0,9.18,0A254.19,254.19,0,0,0,174,200.25c27.45-31.57,42-64.85,42-96.25A88.1,88.1,0,0,0,128,16Zm0,206c-16.53-13-72-60.75-72-118a72,72,0,0,1,144,0C200,161.23,144.53,209,128,222Z"/></svg>';
const OSD_PHONE = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M222.37,158.46l-47.11-21.11-.13-.06a16,16,0,0,0-15.17,1.4,8.12,8.12,0,0,0-.75.56L134.87,160c-15.42-7.49-31.34-23.29-38.83-38.51l20.78-24.71c.2-.25.39-.5.57-.77a16,16,0,0,0,1.32-15.06l0-.12L97.54,33.64a16,16,0,0,0-16.62-9.52A56.26,56.26,0,0,0,32,80c0,79.4,64.6,144,144,144a56.26,56.26,0,0,0,55.88-48.92A16,16,0,0,0,222.37,158.46ZM176,208A128.14,128.14,0,0,1,48,80,40.2,40.2,0,0,1,82.87,40a.61.61,0,0,0,0,.12l21,47L83.2,111.86a6.13,6.13,0,0,0-.57.77,16,16,0,0,0-1,15.7c9.06,18.53,27.73,37.06,46.46,46.11a16,16,0,0,0,15.75-1.14,8.44,8.44,0,0,0,.74-.56L168.89,152l47,21.05h0s.08,0,.11,0A40.21,40.21,0,0,1,176,208Z"/></svg>';

// Order box (owner 2026-10-20): ordered, ship-by and deliver-by dates, as
// the marketplace shows them; the deliver-by date also decides Late rates
function osShowDeliver() {
  const el = $('osdDates');
  const day = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : '—');
  el.innerHTML = os ? [['Ordered', os.orderedOn, OSD_CAL], ['Ship by', os.shipBy, ICONS.box], ['Deliver by', os.deliverBy, OSD_TRUCK, true]]
    .map(([l, v, ic, key]) => `<div class="osd-date${key && v ? ' is-key' : ''}${v ? '' : ' is-none'}">${ic}<span>${l}</span><b>${esc(day(v))}</b></div>`).join('') : '';
}

/* The size list (owner 2026-11-24: "instead of making it like 3 dimensions,
   can you make it a drop down with the ability to add a new dimension").
   One list: every saved size, then "Add a new size". The three dimension
   boxes stay the package's size underneath, but only show while a size is
   being added. A size that is on screen without being on the list (a package
   saved for an item before, or a box just removed) shows as its own line. */
const osDims = () => ['osDl', 'osDw', 'osDh'].map(id => Math.round((parseFloat($(id).value) || 0) * 100) / 100);
// pick: a saved box's name, 'custom' (the size on screen) or 'new' (adding)
function osBoxFill(pick) {
  const sel = $('osBox');
  const d = osDims();
  const i = shipBoxes().findIndex(b => b.name === pick);
  const opts = shipBoxes().map((b, n) => `<option value="${n}">${esc(boxLabel(b))}</option>`);
  if (i < 0 && pick !== 'new') opts.push(`<option value="custom">${d.every(v => v > 0) ? d.join(' × ') : 'No size'}</option>`);
  opts.push('<option value="new">＋ Add a new size…</option>');
  sel.innerHTML = opts.join('');
  sel.value = i >= 0 ? String(i) : pick === 'new' ? 'new' : 'custom';
  $('osBoxRm').hidden = i < 0;
  $('osNewSize').hidden = pick !== 'new';
  if (os && pick !== 'new') os.boxPick = i >= 0 ? pick : 'custom'; // where Cancel goes back to
}
function osApplyBox() {
  const b = shipBoxes()[Number($('osBox').value)];
  if (b) { $('osDl').value = b.length; $('osDw').value = b.width; $('osDh').value = b.height; }
}
// "Add a new size" picked: the three boxes open empty, and what was there
// is kept for Cancel
function osBoxAddOpen(from) {
  if (!os) return;
  os.boxAdd = { pick: from, dims: ['osDl', 'osDw', 'osDh'].map(id => $(id).value) };
  for (const id of ['osDl', 'osDw', 'osDh']) $(id).value = '';
  $('osBoxName').value = '';
  osBoxFill('new');
  $('osDl').focus();
}
function osBoxAddCancel() {
  if (!os || !os.boxAdd) return;
  const was = os.boxAdd;
  os.boxAdd = null;
  ['osDl', 'osDw', 'osDh'].forEach((id, n) => { $(id).value = was.dims[n]; });
  osBoxFill(was.pick);
  osPkgTag(); osSchedule();
}
async function osBoxAdd() {
  if (!os || !os.boxAdd || os.boxAdd.busy) return;
  const [length, width, height] = osDims();
  const bad = ['osDl', 'osDw', 'osDh'].find((id, n) => !([length, width, height][n] > 0));
  if (bad) { $(bad).focus(); return; }
  const rowId = os.rowId;
  os.boxAdd.busy = true;
  const res = await api.shipBoxSave({ name: $('osBoxName').value.trim() || `${length} × ${width} × ${height}`, length, width, height }).catch(e => ({ ok: false, error: e.message }));
  if (!os || os.rowId !== rowId) return;
  if (os.boxAdd) os.boxAdd.busy = false;
  if (!res || !res.ok) { toast((res && res.error) || 'Could not add the size.', 4000); return; }
  os.boxAdd = null;
  boxListsUpdate(res.boxes, { osBox: res.name });
  try { localStorage.setItem('spBox', $('osBox').value); } catch { /* best effort */ }
  osPkgTag(); osSchedule();
}
async function osBoxRemove() {
  const b = shipBoxes()[Number($('osBox').value)];
  if (!os || !b) return;
  const yes = await rcConfirm({ title: 'Remove this size?', body: `${boxLabel(b)} leaves the list on this computer. This order keeps the size, and packages already saved for items keep theirs.`, ok: 'Remove' });
  if (!yes || !os) return;
  const res = await api.shipBoxDelete(b.name).catch(e => ({ ok: false, error: e.message }));
  if (!res || !res.ok) { toast((res && res.error) || 'Could not remove the size.', 4000); return; }
  boxListsUpdate(res.boxes, { osBox: 'custom' });
  if (os) osPkgTag();
}

// the package as it stands, in the shape it is saved in
function osPkgNow() {
  const v = (id) => Math.round((parseFloat($(id).value) || 0) * 100) / 100;
  const sel = $('osBox');
  const b = ((sp.info && sp.info.boxes) || [])[Number(sel.value)];
  return { box: sel.value === 'custom' || !b ? 'custom' : b.name, weight: v('osWt'), length: v('osDl'), width: v('osDw'), height: v('osDh') };
}
function osFillPkg(p) {
  $('osWt').value = p.weight || '';
  $('osDl').value = p.length || ''; $('osDw').value = p.width || ''; $('osDh').value = p.height || '';
  if (os) os.boxAdd = null;
  // a saved package whose box is no longer on the list keeps its own size
  osBoxFill(shipBoxes().some(b => b.name === p.box) ? p.box : 'custom');
}
// Package header: "✓ Saved" when it matches what was saved for these items,
// otherwise a Save button (owner 2026-10-20: dimensions saved per item)
function osPkgTag() {
  if (!os || !os.key) { $('osPkTag').innerHTML = ''; return; }
  const now = osPkgNow();
  const many = os.key.includes(' + ') || os.key.includes('×');
  const what = many ? 'these items' : 'this item';
  const same = os.saved && ['box', 'weight', 'length', 'width', 'height'].every(k => String(now[k]) === String(os.saved[k]));
  $('osPkTag').innerHTML = same
    ? `<span class="osd-ok">✓ Saved for ${what}</span>`
    : `<button type="button" class="osd-save" id="osPkSave" ${now.weight > 0 ? '' : 'disabled'}>${os.saved ? 'Update saved' : `Save for ${what}`}</button>`;
}

async function osPrep() {
  const rowId = os.rowId;
  const res = await api.orderShipPrep(rowId);
  if (!os || os.rowId !== rowId) return;
  if (!res.ok) { os.loading = false; os.err = res.error; osRenderRates(); $('osAddr').innerHTML = `<span class="os-err">${esc(res.error)}</span>`; return; }
  Object.assign(os, { party: res.party, value: res.value, walmart: res.walmart, key: res.key || '', saved: res.saved || null,
    orderedOn: res.orderedOn || '', deliverBy: res.deliverBy || '', shipBy: res.shipBy || os.shipBy || '' });
  // the shared folder as it is right now: a label another computer made a
  // moment ago shows before anything is bought
  if (res.have !== undefined) { os.have = res.have || null; osRenderHave(); }
  $('osProtWrap').hidden = !os.walmart;
  osShowDeliver();
  const p = res.party;
  osRenderCustomer({ name: p.name, company: p.company, lines: [[p.line1, p.line2].filter(Boolean).join(', '), `${p.city}, ${p.state} ${p.zip}`], phone: p.phone });
  // the Orders list had no items for this line (a typed-in order): Linnworks' list
  if (!$('osdItems').querySelector('.osd-it') && (res.items || []).length) {
    osRenderItems(res.items.map(it => ({ sku: it.sku, title: it.title, qty: it.quantity || 1, total: Number(it.lineTotal) || 0, img: it.img || '' })));
  }
  // declared value stays empty unless typed (owner 2026-10-21): nothing is
  // declared, the carrier's standard $100 cover applies
  if (os.saved && !$('osWt').value.trim()) osFillPkg(os.saved); // saved for these items: ready to rate
  osPkgTag();
  if (!(parseFloat($('osWt').value) > 0)) $('osWt').focus();
  os.loading = false;
  if (parseFloat($('osWt').value) > 0) osFetch(); else osRenderRates();
}

function osSchedule(delay = 400) {
  if (!os) return;
  clearTimeout(os.timer);
  os.timer = setTimeout(osFetch, delay);
}

function osPkg() {
  const p = osPkgNow();
  return { weight: p.weight, length: p.length, width: p.width, height: p.height };
}

async function osFetch() {
  if (!os || !os.party) return;
  const pkg = osPkg();
  if (!(pkg.weight > 0)) { os.rates = null; os.loading = false; os.err = ''; osRenderRates(); return; }
  const seq = ++os.seq;
  os.loading = true; os.err = '';
  osRenderRates();
  const signature = $('osSig').checked;
  const res = await api.orderShipRates({ rowId: os.rowId, party: os.party, pkg, value: parseFloat($('osVal').value) || 0, signature });
  if (!os || seq !== os.seq) return;
  os.loading = false;
  os.ratesSig = signature; // what the UPS prices on screen were asked with
  if (!res.ok) { os.rates = null; os.err = res.error; } else { os.rates = res.sources; if (res.dates) { for (const k of ['orderedOn', 'shipBy', 'deliverBy']) if (res.dates[k]) os[k] = res.dates[k]; osShowDeliver(); } }
  os.pick = '';
  osRenderRates();
}

// a rate that gives only "N business days": the day it lands if it ships
// today, weekends skipped (enough to tell late from on time)
function osDaysOut(n) {
  const d = new Date();
  for (let left = Number(n) || 0; left > 0;) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) left--; }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// The ticked extras on one rate (owner 2026-11-24): what it costs with them,
// what to say under it, and whether it can carry them at all. A UPS account
// prices the signature into its rate; Walmart lists it beside the rate, per
// service, and sets the protection's price itself. When it quotes none the
// rows stay as they are (owner 2026-11-24: no extra line on every row) and
// the summary beside Create label says "+ protection" for the picked rate.
function osExtras(r) {
  const sig = $('osSig').checked;
  const prot = $('osProt').checked && !$('osProtWrap').hidden;
  let total = r.price;
  const notes = [];
  let off = '';
  let unpriced = false; // protection asked for, and Walmart gave no price to add
  if (r.via === 'wm') {
    if (sig) {
      if (r.signature === null || r.signature === undefined) off = 'No signature on this service';
      else { total += r.signature; notes.push(`Signature ${spMoney(r.signature)}`); }
    }
    if (prot) {
      if (r.protection) { total += r.protection.price; notes.push(`Protection ${spMoney(r.protection.price)}${r.protection.covers ? `, covers ${spMoney(r.protection.covers)}` : ''}`); }
      else unpriced = true;
    }
  } else if (sig && os.ratesSig) notes.push('Signature included');
  return { total: Math.round(total * 100) / 100, notes, off, unpriced };
}

// every rate from every source, tagged with where it comes from, cheapest
// first by what it costs with the ticked extras; a rate that cannot carry
// them sinks to the end
function osAllRates() {
  const out = [];
  for (const s of os.rates || []) if (s.ok) for (const r of s.rates) {
    const row = { ...r, arrival: r.arrival || (r.days ? osDaysOut(r.days) : ''), via: s.id, viaName: s.name, key: `${s.id}:${r.code}` };
    out.push({ ...row, ...osExtras(row) });
  }
  return out.sort((a, b) => (a.off ? 1 : 0) - (b.off ? 1 : 0) || a.total - b.total);
}

function osRenderRates() {
  if (!os) return;
  const box = $('osRates');
  const chips = $('osChips');
  const srcs = (os.rates || []).length ? os.rates : [];
  chips.innerHTML = srcs.length > 1 ? [['', 'All'], ...srcs.map(s => [s.id, s.name])]
    .map(([k, t]) => `<button type="button" data-via="${esc(k)}" class="${os.via === k ? 'is-on' : ''}">${esc(t)}</button>`).join('') : '';
  const btn = $('osCreate');
  // with a Ship-tab label waiting above, buying here is a second label: say
  // so, and step the button back so it is not pressed by habit
  const buyText = os.have ? 'Create a second label' : 'Create label';
  btn.classList.toggle('btn-primary', !os.have);
  btn.classList.toggle('btn-secondary', !!os.have);
  const errEl = $('osErr');
  const fails = srcs.filter(s => !s.ok && !s.notSet).map(s => `${s.name}: ${s.error}`);
  errEl.textContent = os.err || fails.join(' · ');
  if (os.loading) {
    box.innerHTML = '<div class="os-empty">Getting rates…<div class="sp-loadbar"><i></i></div></div>';
    btn.disabled = true; btn.textContent = buyText; $('osdSum').innerHTML = '';
    return;
  }
  if (!os.party || !(osPkg().weight > 0) || !os.rates) {
    box.innerHTML = `<div class="os-empty">${os.party ? 'Enter the weight' : ''}</div>`;
    btn.disabled = true; btn.textContent = buyText; $('osdSum').innerHTML = '';
    return;
  }
  const list = osAllRates().filter(r => !os.via || r.via === os.via);
  // a rate arriving after the promised delivery date is late; the star and
  // the first pick go to the cheapest one that makes it
  const late = (r) => !!(os.deliverBy && r.arrival && r.arrival > os.deliverBy);
  const can = list.filter(r => !r.off);
  const best = can.find(r => !late(r)) || can[0];
  if (!os.pick || !can.some(r => r.key === os.pick)) os.pick = best ? best.key : '';
  const day = (iso) => (iso ? spDayLabel(iso) : '');
  const under = (r) => [esc(day(r.arrival) || (r.days ? `${r.days} business day${r.days === 1 ? '' : 's'}` : '')), ...(r.off ? [`<span class="x">${esc(r.off)}</span>`] : r.notes.map(n => `<span class="x">${esc(n)}</span>`))].filter(Boolean).join(' · ');
  box.innerHTML = list.length ? list.map(r => `<div class="sp-rate${r.key === os.pick ? ' is-on' : ''}${late(r) ? ' is-late' : ''}${r.off ? ' is-off' : ''}" data-k="${esc(r.key)}"><span class="rd"></span>
      <div><div class="sv">${r === best ? SP_STAR : ''}${esc(r.name)}<span class="os-via os-via-${esc(r.via)}">${esc(r.viaName)}</span></div><div class="eta">${under(r)}</div></div>
      <span class="pr">${spMoney(r.total)}</span></div>`).join('')
    : '<div class="os-empty">No rates</div>';
  const sel = can.find(r => r.key === os.pick);
  btn.disabled = !sel || os.creating;
  btn.textContent = os.creating ? 'Creating label…' : buyText;
  $('osdSum').innerHTML = sel ? `<b>${esc(sel.name)}</b> · ${esc(sel.viaName)}<span class="mono">${spMoney(sel.total)}${sel.unpriced ? ' + protection' : ''}</span>` : '';
}

async function osCreate() {
  if (!os || os.creating) return;
  const sel = osAllRates().find(r => r.key === os.pick);
  if (!sel || sel.off) return;
  const rowId = os.rowId;
  // read before anything is awaited: the label is bought with what the
  // person saw ticked, and price is the rate alone (Walmart's extras are
  // added from its own answer)
  const signature = $('osSig').checked;
  const protection = sel.via === 'wm' && $('osProt').checked && !$('osProtWrap').hidden;
  // the order already has a label: a second one takes a deliberate yes
  const second = !!os.have;
  if (second) {
    const yes = await osConfirmSecond(os.have, os.po);
    if (!yes || !os || os.rowId !== rowId || os.creating) return;
  }
  os.creating = true; os.err = '';
  osRenderRates();
  const res = await api.orderShipCreate({
    rowId, via: sel.via, code: sel.code, name: sel.name, carrier: sel.carrier || '', price: sel.price,
    party: os.party, pkg: osPkg(), value: parseFloat($('osVal').value) || 0, reference2: $('osRef2').value.trim(), second,
    signature, protection,
  });
  const mine = os && os.rowId === rowId;
  if (!res.ok) {
    if (mine) {
      os.creating = false; os.err = res.error;
      // a label for this PO# turned up while the drawer was open: nothing was
      // bought, the notice appears and the button becomes "second label"
      if (res.duplicate && res.have) { os.have = res.have; osRenderHave(); }
      osRenderRates();
    }
    return;
  }
  // the state push that carries the new tracking may already have closed
  // the panel; the popup shows either way
  if (mine) osClose();
  osShowLabel(res);
}

$('osBox').addEventListener('change', () => {
  if (!os) return;
  const v = $('osBox').value;
  if (v === 'new') { osBoxAddOpen(os.boxPick || 'custom'); return; }
  os.boxAdd = null;
  osApplyBox();
  osBoxFill(v === 'custom' ? 'custom' : boxNameOf('osBox'));
  if (v !== 'custom') { try { localStorage.setItem('spBox', v); } catch { /* best effort */ } }
  osPkgTag(); osSchedule();
});
$('osBoxAdd').addEventListener('click', osBoxAdd);
$('osBoxCancel').addEventListener('click', osBoxAddCancel);
$('osBoxRm').addEventListener('click', osBoxRemove);
$('osNewSize').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); osBoxAdd(); } });
for (const id of ['osWt', 'osVal', 'osDl', 'osDw', 'osDh']) {
  $(id).addEventListener('input', () => {
    // typed outside the add form (nothing on screen does that today): the
    // list follows the size
    if (['osDl', 'osDw', 'osDh'].includes(id) && !os.boxAdd) osBoxFill('custom');
    osPkgTag(); osSchedule(700);
  });
}
// a signature changes what UPS charges, so the rates are asked for again;
// Walmart's protection is priced on its own rows and needs no new rates
$('osSig').addEventListener('change', () => { if (os) { clearTimeout(os.timer); osFetch(); } });
$('osProt').addEventListener('change', () => { if (os) osRenderRates(); });
$('osChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-via]');
  if (!b || !os) return;
  os.via = b.dataset.via; os.pick = '';
  osRenderRates();
});
$('osRates').addEventListener('click', (e) => {
  const r = e.target.closest('[data-k]');
  if (!r || !os || r.classList.contains('is-off')) return;
  os.pick = r.dataset.k;
  osRenderRates();
});
$('osPkTag').addEventListener('click', async (e) => {
  if (!e.target.closest('#osPkSave') || !os || !os.key) return;
  const key = os.key;
  const res = await api.orderShipSavePkg(key, osPkgNow());
  if (!res.ok) { toast(res.error, 4000); return; }
  if (os && os.key === key) { os.saved = res.saved; osPkgTag(); }
});
$('osAddr').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  await api.copyText(b.dataset.copy);
  toast('Copied');
});
$('osdCopy').innerHTML = ICONS.copy;
$('osdCopy').addEventListener('click', async () => { await api.copyText($('osdPo').textContent); toast('Copied'); });
$('osdClose').addEventListener('click', () => { if (os && !os.creating) { osClose(); focusScan(); } });
$('osScrim').addEventListener('click', () => { if (os && !os.creating) { osClose(); focusScan(); } });
$('osCreate').addEventListener('click', osCreate);

// Under the popup's title: the paid extras this label carries (owner
// 2026-11-24). A Walmart label is bought before its extras are known, so one
// Walmart left off is said in red, with what the label has instead.
function osShowExtras(l, extras) {
  const el = $('osLabelExtras');
  const lines = [];
  const x = extras || {};
  if (x.signature) {
    lines.push(x.signature.ok ? `<span class="ok">✓ Signature required${x.signature.price !== null ? ` · ${spMoney(x.signature.price)}` : ''}</span>`
      : '<span class="bad">Walmart did not add the signature. This label needs no signature.</span>');
  } else if (l && l.signature) lines.push('<span class="ok">✓ Signature required</span>');
  if (x.protection) {
    lines.push(x.protection.ok ? `<span class="ok">✓ Walmart protection${x.protection.covers ? ` · covers ${spMoney(x.protection.covers)}` : ''}${x.protection.price !== null ? ` · ${spMoney(x.protection.price)}` : ''}</span>`
      : '<span class="bad">Walmart did not add the protection. This label has the standard $100 cover.</span>');
  }
  el.hidden = !lines.length;
  el.innerHTML = lines.join('');
}

// the print popup: the label, Print ready under Enter
// One label drawn in the print popup: its picture, its tracking, its extras
function osLabelDraw(res) {
  const { label: l, gif, size } = res;
  const wide = size && size.width > size.height;
  const type = size && size.type === 'png' ? 'png' : 'gif';
  $('osLabelImg').innerHTML = gif ? `<img class="${wide ? 'is-wide' : 'is-tall'}" src="data:image/${type};base64,${gif}" alt="Label" />` : '<div class="none">The label image is on its way — Print fetches it.</div>';
  $('osLabelTrk').textContent = l.tracking;
  osShowExtras(l, res.extras);
}
/* Several labels in the print popup (owner 2026-12-07: "show us all the
   labels < > like this using the keys"). One shows at a time; the arrow each
   side of it and the Left and Right keys go through them, and the line under
   it says which one of how many and whose it is. Print still sends them all.
   A label not seen yet is read by its id (ship:label) the first time it is
   turned to; the ones just bought are already here. */
var osPage = null; // { ids, at, got: Map(id -> { label, gif, size, extras }) }
async function osPageShow(i) {
  const p = osPage;
  if (!p) return;
  p.at = Math.max(0, Math.min(p.ids.length - 1, i));
  const id = p.ids[p.at];
  $('osLabelPrev').disabled = p.at === 0;
  $('osLabelNext').disabled = p.at === p.ids.length - 1;
  const pos = (res) => { $('osLabelPos').innerHTML = `<b>${p.at + 1} of ${p.ids.length}</b>${res && res.label.reference ? ` · <span class="mono">${esc(res.label.reference)}</span>` : ''}`; };
  let res = p.got.get(id);
  pos(res);
  if (res) { osLabelDraw(res); return; }
  $('osLabelImg').innerHTML = '<div class="none">Getting this label…</div>';
  $('osLabelTrk').textContent = '';
  osShowExtras(null, null);
  res = await api.shipLabel(id).catch(() => null);
  if (osPage !== p) return;
  if (res && res.ok) p.got.set(id, res);
  if (p.ids[p.at] !== id) return; // turned on to another one meanwhile
  if (res && res.ok) { pos(res); osLabelDraw(res); } else $('osLabelImg').innerHTML = '<div class="none">This label could not be shown here.</div>';
}
function osShowLabel(res, { reprint = false, ids = null, all = null } = {}) {
  const many = !!(ids && ids.length > 1);
  $('osLabelDlg').dataset.ids = many ? ids.join(',') : '';
  $('osLabelDlg').classList.toggle('is-many', many);
  $('osLabelTitle').textContent = many ? `Print ${ids.length} labels` : reprint ? 'Reprint label' : 'Label created';
  $('osLabelOk').hidden = reprint;
  osPrintSetup();
  $('osLabelPrev').hidden = $('osLabelNext').hidden = $('osLabelPos').hidden = !many;
  $('osLabelPrint').textContent = many ? `Print all ${ids.length}` : 'Print';
  osPage = null;
  if (many) {
    osPage = { ids: ids.map(Number), at: 0, got: new Map() };
    for (const r of [res, ...(all || [])]) if (r && r.label) osPage.got.set(Number(r.label.id), r);
    osPageShow(0);
  } else osLabelDraw(res);
  $('osLabelDlg').dataset.id = res.label.id;
  $('osLabelDlg').showModal();
  $('osLabelPrint').focus();
}
$('osLabelPrev').addEventListener('click', () => { if (osPage) osPageShow(osPage.at - 1); });
$('osLabelNext').addEventListener('click', () => { if (osPage) osPageShow(osPage.at + 1); });
// an arrow never takes the keyboard from Print: it would go dead once the
// arrow greys out at the first or last label
for (const id of ['osLabelPrev', 'osLabelNext']) $(id).addEventListener('mousedown', (e) => e.preventDefault());
document.addEventListener('keydown', (e) => {
  if (!osPage || !$('osLabelDlg').open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target && e.target.closest && e.target.closest('select, input, textarea')) return; // the printer list takes its own arrows
  e.preventDefault();
  osPageShow(osPage.at + (e.key === 'ArrowRight' ? 1 : -1));
});
$('osLabelDlg').addEventListener('close', () => { osPage = null; });
// the print popup's choice (owner 2026-10-20): the label printer at 4x6 or
// plain paper, and which printer; each format remembers its own printer
var osPrinters = null;
const osPrintGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const osPrintSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* best effort */ } };
const OS_FMTS = ['label', 'letter', 'a4'];
function osPrintFill() {
  const fmt = $('osPrintFmt').dataset.fmt || 'label';
  $('osPrintFmt').querySelectorAll('[data-fmt]').forEach(b => b.classList.toggle('is-on', b.dataset.fmt === fmt));
  $('osSheet').className = `osp-sheet${fmt === 'label' ? '' : ` is-${fmt}`}`;
  const def = fmt === 'label' ? ((sp.info && sp.info.printer) || '') : '';
  const want = osPrintGet(`osPrinter-${fmt}`, def);
  const names = osPrinters || [];
  const sel = $('osPrinter');
  sel.innerHTML = '<option value="">Choose in the print window</option>' + names.map(p => `<option value="${esc(p.name)}">${esc(p.label)}</option>`).join('')
    + (want && !names.some(p => p.name === want) ? `<option value="${esc(want)}">${esc(want)}</option>` : '');
  sel.value = want;
}
function osPrintSetup() {
  const f = osPrintGet('osPrintFmt', 'label');
  $('osPrintFmt').dataset.fmt = OS_FMTS.includes(f) ? f : 'label';
  osPrintFill();
  if (!osPrinters) api.shipPrinters().then(r => { osPrinters = (r && r.printers) || []; osPrintFill(); }).catch(() => {});
}
$('osPrintFmt').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fmt]');
  if (!b) return;
  $('osPrintFmt').dataset.fmt = b.dataset.fmt;
  osPrintSet('osPrintFmt', b.dataset.fmt);
  osPrintFill();
});
$('osPrinter').addEventListener('change', () => osPrintSet(`osPrinter-${$('osPrintFmt').dataset.fmt || 'label'}`, $('osPrinter').value));
// Reprint (Ship › Labels and the Orders line): the same popup, same choices
async function spOpenPrint(id) {
  const res = await api.shipLabel(id);
  if (!res || !res.ok) { toast(`Reprint failed: ${(res && res.error) || 'label not found'}`, 4000); return; }
  if (!sp.info) { const info = await api.shipInfo(); sp.info = info && info.ok ? info : null; }
  osShowLabel(res, { reprint: true });
}
// Void from the Orders line: the label goes back to UPS (or Walmart) and the
// line gets its tracking back off
async function spVoidFromRow(id, row) {
  if (!confirm(`Void the label ${row.tracking} for ${row.order_number}?\nThe carrier credits an unused label back.`)) return;
  const res = await api.shipVoid(id);
  if (!res || !res.ok) { toast(`Void failed: ${(res && res.error) || 'unknown error'}`, 5000); return; }
  toast('Label voided');
}
$('osLabelPrint').addEventListener('click', async () => {
  const id = Number($('osLabelDlg').dataset.id);
  const paper = OS_FMTS.includes($('osPrintFmt').dataset.fmt) ? $('osPrintFmt').dataset.fmt : 'label';
  const printer = $('osPrinter').value;
  const many = ($('osLabelDlg').dataset.ids || '').split(',').filter(Boolean).map(Number);
  $('osLabelDlg').close();
  if (many.length > 1) {
    const r = await api.shipPrintMany(many, { paper, printer });
    if (!r.ok) toast(`Print failed: ${r.error}`, 5000);
    else if (r.printed) {
      toast(`Sent ${r.count} label${r.count === 1 ? '' : 's'} to the printer${r.skipped ? ` · ${r.skipped} skipped` : ''}`);
      spSel.clear(); spSelSync(); document.querySelectorAll('#spLogBody [data-sel]').forEach(b => { b.checked = false; });
    }
    return;
  }
  await spPrint(id, { paper, printer });
});
$('osLabelClose').addEventListener('click', () => $('osLabelDlg').close());

/* ---------- Buy many labels at once (owner 2026-12-07: "a bulk purchasing
   option", "buy many labels at once"; picked version A of
   variants/orders-bulk-labels.html, then "you would click onto the column
   service like each line, and there would be a dropdown of options").
   Tick orders, press Buy N labels, look the pop-up over, buy. Every label
   goes through the same three calls as the Ship panel on one line
   (orderShip:prep, :rates, :create), one order after another, so that
   panel's rules hold here too: no USPS, a late service is not picked while
   one arrives on time, the tracking lands on the line and Process stays a
   separate press. An order that already has a label is never bought again
   from here: that takes the line's own Ship and its "second label" yes. */
var bl = null; // the pop-up: { lines, menu, buying, done, todo }
var blTicked = null; // ids of the ticked Orders lines
var blShown = []; // the lines that can be ticked, as drawn, top to bottom
var blLastTick = 0; // where a Shift-click's run starts
var BL_CARET = '<svg class="cv" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function blSel() { return blTicked || (blTicked = new Set()); }
// this station makes labels, and the list is today's (History's are processed)
function blOn() { return !!(state && !state.captureOnly && state.pages && state.pages.ship && !capHist.on); }
// A line that can be ticked: the Ship button's own rule, less the lines the
// supplier ships and the ones a label was already made for (those say Use)
function blCanTick(row) {
  if (!blOn() || !osCanShip(row) || osTabLabel(row)) return false;
  const meta = metaFor(row);
  return !(meta && meta.dropship);
}
function blIsTicked(row) { return blSel().has(row.id) && blCanTick(row); }
// The row number is the tick box (owner 2026-12-07: "I don't like the
// squares ... click on the number. Once you click on the number, it will turn
// into a clicked square, which then turns all the other numbers in a square").
// Both are in the cell; the list shows the number until an order is ticked.
function blNumCell(row, num) {
  return `<span class="gn">${num}</span>${blCanTick(row)
    ? `<input type="checkbox" class="bl-ck" data-bl-tick tabindex="-1"${blSel().has(row.id) ? ' checked' : ''} aria-label="Tick ${esc(row.order_number)}">`
    : ''}`;
}
// after every redraw of the list (null = History, where nothing is ticked):
// a tick stays only on a line that is on screen and still needs a label, so
// what is ticked is always what is seen
function blRowsDrawn(rows) {
  const on = blOn() && !!rows;
  $('rowsTable').classList.toggle('has-tick', on);
  blShown = on ? rows.filter(blCanTick).map(r => r.id) : [];
  const sel = blSel();
  for (const id of [...sel]) if (!blShown.includes(id)) sel.delete(id);
  blBarSync();
}
function blBarSync() {
  const n = blSel().size;
  const all = $('blAll');
  all.checked = n > 0 && n === blShown.length;
  all.indeterminate = n > 0 && n < blShown.length;
  all.disabled = !blShown.length;
  // one order ticked: every number that can be ticked shows as a square
  $('rowsTable').classList.toggle('is-picking', n > 0);
  // the corner ticks them all at any time, not only once one order is ticked
  // (owner 2026-12-07: "I can't click on the top left corner to select all")
  const corner = $('rowsTable').querySelector('th.th-gutter');
  corner.classList.toggle('can-tick', blShown.length > 0);
  corner.title = !blShown.length ? '' : all.checked ? 'Untick every order' : 'Tick every order that still needs a label';
  $('blBar').hidden = !n || activePage !== 'capture';
  $('blBarCount').textContent = `${n} order${n === 1 ? '' : 's'} ticked`;
  $('blBarBuy').textContent = `Buy ${n} label${n === 1 ? '' : 's'}`;
}
$('rowsBody').addEventListener('click', (e) => {
  const cell = e.target.closest('td.cell-gutter.can-tick');
  if (!cell) return;
  const tr = cell.closest('tr');
  const ck = cell.querySelector('[data-bl-tick]');
  const id = Number(tr.dataset.id);
  const sel = blSel();
  const on = !sel.has(id);
  // Shift: every line between the last tick and this one follows it
  const a = blShown.indexOf(blLastTick);
  const b = blShown.indexOf(id);
  const run = e.shiftKey && a >= 0 && b >= 0 ? blShown.slice(Math.min(a, b), Math.max(a, b) + 1) : [id];
  for (const x of run) { if (on) sel.add(x); else sel.delete(x); }
  blLastTick = id;
  if (run.length > 1) render();
  else {
    ck.checked = on;
    tr.classList.toggle('is-ticked', on);
    blBarSync(); // the first tick, or the last one taken off: the numbers and the squares change places
  }
  focusScan(); // the tick does not keep the keyboard from the scanner
});
// the # in the heading is the box that ticks them all
$('rowsTable').querySelector('th.th-gutter').addEventListener('click', () => {
  const sel = blSel();
  if (!blShown.length) return;
  const on = sel.size < blShown.length;
  sel.clear();
  if (on) for (const id of blShown) sel.add(id);
  render();
});
$('blBarClear').addEventListener('click', () => { blSel().clear(); render(); });
$('blBarBuy').addEventListener('click', () => blOpen());

/* ---- the pop-up: one line per ticked order ---- */
function blLineNew(row) {
  const meta = metaFor(row);
  return {
    rowId: row.id, po: row.order_number, channel: row.channel,
    st: 'loading', // loading | needbox | rating | ready | error | have
    err: '', have: null, out: false, buy: null,
    items: ((meta && meta.items) || []).map(i => ({ sku: i.sku || i.channelSku || i.title || '', qty: i.qty || 1 })),
    party: null, walmart: false, key: '', saved: null, deliverBy: '',
    pkg: null, value: 0, sig: false, prot: false,
    sources: null, ratesSig: false, pick: '', pin: '', pinVia: '', seq: 0, timer: 0,
  };
}
// three at a time: each one asks Linnworks, then every account for its rates
async function blEach(lines, fn) {
  const mine = bl;
  const q = lines.slice();
  const run = async () => { for (let L = q.shift(); L && bl === mine; L = q.shift()) await fn(L); };
  await Promise.all([run(), run(), run()]);
}
async function blOpen() {
  if (bl) return;
  if (os && os.creating) { toast('A label is being made on a line. Try again in a moment.', 3500); return; }
  const rows = blShown.filter(id => blSel().has(id)).map(id => state.rows.find(r => r.id === id)).filter(Boolean);
  if (!rows.length) return;
  if (os) osClose();
  const mine = bl = { lines: rows.map(blLineNew), menu: null, buying: false, done: false, todo: 0 };
  $('blDialog').showModal();
  blRender();
  $('blDialog').focus(); // no button under Enter: a scan that lands here presses nothing
  // the box presets come from Settings › Shipping
  if (!sp.info) { const info = await api.shipInfo().catch(() => null); sp.info = info && info.ok ? info : null; }
  if (bl !== mine) return;
  await blEach(mine.lines, blPrep);
}
async function blPrep(L) {
  const mine = bl;
  L.st = 'loading'; L.err = '';
  blRender();
  const res = await api.orderShipPrep(L.rowId).catch(e => ({ ok: false, error: e.message }));
  if (bl !== mine) return;
  if (!res || !res.ok) { L.st = 'error'; L.err = (res && res.error) || 'Could not read this order.'; blRender(); return; }
  if ((res.items || []).length) L.items = res.items.map(it => ({ sku: it.sku || '', qty: it.quantity || 1 }));
  Object.assign(L, { party: res.party, walmart: !!res.walmart, key: res.key || '', saved: res.saved || null, deliverBy: res.deliverBy || '' });
  // a label for this PO# turned up since the list was drawn: nothing is bought for it here
  if (res.have) { L.st = 'have'; L.have = res.have; blRender(); return; }
  if (!L.pkg) {
    // saved for these items; failing that, what another line with the same items was just given
    const twin = L.key ? mine.lines.find(o => o !== L && o.key === L.key && o.pkg && o.pkg.weight > 0) : null;
    L.pkg = L.saved ? { ...L.saved } : twin ? { ...twin.pkg } : null;
  }
  if (L.pkg && L.pkg.weight > 0) await blRate(L);
  else { L.st = 'needbox'; blRender(); }
}
async function blRate(L) {
  const mine = bl;
  const seq = ++L.seq;
  clearTimeout(L.timer);
  L.st = 'rating'; L.err = '';
  blRender();
  const { weight, length, width, height } = L.pkg;
  const signature = L.sig;
  const res = await api.orderShipRates({ rowId: L.rowId, party: L.party, pkg: { weight, length, width, height }, value: L.value, signature }).catch(e => ({ ok: false, error: e.message }));
  if (bl !== mine || seq !== L.seq) return;
  if (!res || !res.ok) { L.sources = null; L.pick = ''; L.st = 'error'; L.err = (res && res.error) || 'Could not get the rates.'; blRender(); return; }
  L.sources = res.sources;
  L.ratesSig = signature; // what the UPS prices were asked with
  if (res.dates && res.dates.deliverBy) L.deliverBy = res.dates.deliverBy;
  blRepick(L);
  if (L.pick) L.st = 'ready';
  else {
    const fails = (L.sources || []).filter(s => !s.ok && !s.notSet).map(s => `${s.name}: ${s.error}`);
    L.st = 'error'; L.err = fails.join(' · ') || (L.sig ? 'No service here takes a signature.' : 'No rates for this package.');
  }
  blRender();
}

// One line's extras on one rate, by the Ship panel's rule (osExtras): a UPS
// account prices the signature into its rate, Walmart lists it beside the
// rate per service and prices the protection itself
function blExtras(L, r) {
  let total = r.price;
  const notes = [];
  let off = '';
  let unpriced = false; // protection asked for, and Walmart gave no price to add
  if (r.via === 'wm') {
    if (L.sig) {
      if (r.signature === null || r.signature === undefined) off = 'No signature on this service';
      else { total += r.signature; notes.push(`Signature ${spMoney(r.signature)}`); }
    }
    if (L.prot && L.walmart) {
      if (r.protection) { total += r.protection.price; notes.push(`Protection ${spMoney(r.protection.price)}${r.protection.covers ? `, covers ${spMoney(r.protection.covers)}` : ''}`); }
      else unpriced = true;
    }
  } else if (L.sig && L.ratesSig) notes.push('Signature included');
  return { total: Math.round(total * 100) / 100, notes, off, unpriced };
}
// every rate from every account, cheapest first with the line's extras; one
// that cannot carry them sinks to the end
function blRates(L) {
  const out = [];
  for (const s of L.sources || []) if (s.ok) for (const r of s.rates) {
    const row = { ...r, arrival: r.arrival || (r.days ? osDaysOut(r.days) : ''), via: s.id, viaName: s.name, key: `${s.id}:${r.code}` };
    out.push({ ...row, ...blExtras(L, row) });
  }
  return out.sort((a, b) => (a.off ? 1 : 0) - (b.off ? 1 : 0) || a.total - b.total);
}
function blLate(L, r) { return !!(L.deliverBy && r.arrival && r.arrival > L.deliverBy); }
// the cheapest that arrives on time; when none does, the cheapest
function blBestOf(L, list) {
  const can = list.filter(r => !r.off);
  return can.find(r => !blLate(L, r)) || can[0] || null;
}
// what the line is set to: the service picked by hand while it can still be
// bought, else the best on the account "Set all" named, else the best of all
function blRepick(L) {
  const list = blRates(L);
  const byHand = L.pin ? list.find(r => r.key === L.pin && !r.off) : null;
  const onAcct = L.pinVia ? blBestOf(L, list.filter(r => r.via === L.pinVia)) : null;
  const r = byHand || onAcct || blBestOf(L, list);
  L.pick = r ? r.key : '';
}
function blPicked(L) { return L.pick ? blRates(L).find(r => r.key === L.pick) || null : null; }
function blReady(L) { return !L.out && !L.buy && L.st === 'ready' && !!blPicked(L); }
function blBusy(L) { return !L.out && (L.st === 'loading' || L.st === 'rating'); }
function blSameSize(a, b) { return !!a && !!b && ['length', 'width', 'height'].every(k => Number(a[k]) === Number(b[k])); }
function blSamePkg(a, b) { return !!a && !!b && ['box', 'weight', 'length', 'width', 'height'].every(k => String(a[k]) === String(b[k])); }
function blCost(L) {
  // a bought label: what it really cost, Walmart's extras included
  const paid = L.buy && L.buy.st === 'ok' ? L.buy.res.label.cost : null;
  if (paid !== null && paid !== undefined && Number.isFinite(Number(paid))) return Number(paid);
  const sel = blPicked(L);
  return sel ? sel.total : 0;
}
// The box or the weight changed on a line. Lines with the same items share
// the package until one of them is set differently by hand.
function blSetPkg(L, pkg, delay = 0) {
  const prev = L.pkg;
  const twins = L.key ? bl.lines.filter(o => o !== L && o.key === L.key && !o.out && !o.buy && o.party && o.st !== 'have' && o.st !== 'loading'
    && (!o.pkg || !(o.pkg.weight > 0) || blSamePkg(o.pkg, prev))) : [];
  for (const o of [L, ...twins]) {
    o.pkg = { ...pkg };
    clearTimeout(o.timer);
    o.seq++; // rates on their way were asked for the old package
    if (!(pkg.weight > 0)) { o.st = 'needbox'; o.sources = null; o.pick = ''; continue; }
    o.st = 'rating';
    o.timer = setTimeout(() => { if (bl && bl.lines.includes(o)) blRate(o); }, delay);
  }
  blRender();
}

function blBoxText(L) {
  const p = L.pkg;
  if (!p) return 'Pick a box';
  if (!(p.weight > 0)) return 'Add the weight';
  const dims = p.length && p.width && p.height ? `${p.length} × ${p.width} × ${p.height}` : '';
  const name = shipBoxes().some(b => b.name === p.box) ? p.box : dims || 'No size';
  return `<span class="bn">${esc(name)}</span><span class="bw">${p.weight} lb</span>`;
}
// the Add-ons button says what the picked label will really carry
function blAddList(L, sel) {
  const out = [];
  if (L.sig) out.push('Signature');
  if (L.prot && L.walmart && sel && sel.via === 'wm') out.push('Protection');
  if (L.value > 0 && sel && sel.via !== 'wm') out.push(`Value ${spMoney(L.value).replace(/\.00$/, '')}`);
  return out;
}
function blSvcHtml(sel) { return `<b>${esc(sel.name)}</b><span class="os-via os-via-${esc(sel.via)}">${esc(sel.viaName)}</span>`; }
function blLineHtml(L) {
  const lock = bl.buying || bl.done;
  const sel = blPicked(L);
  // every SKU in full, one under the other (owner 2026-12-07: "I can't see the SKUS")
  const item = L.items.length
    ? L.items.map(it => `<div class="bl-sku"><span class="mono">${esc(it.sku)}</span>${it.qty > 1 ? `<span class="qty-chip">×${it.qty}</span>` : ''}</div>`).join('')
    : '<span class="bl-dim">—</span>';
  // a narrow window has no Item column: the item sits under the PO#
  const head = `<td><span class="bl-mk bl-mk-${esc(L.channel)}">${esc(channelLabel(L.channel))}</span><span class="mono bl-po">${esc(L.po)}</span><div class="bl-po-item">${item}</div></td>`
    + `<td class="bl-item" title="${esc(L.items.map(i => `${i.sku} ×${i.qty}`).join(', '))}">${item}</td>`;
  const x = lock || L.out || L.st === 'have' ? '' : '<button type="button" class="bl-x" data-bl="out" title="Leave this order out" aria-label="Leave this order out">✕</button>';
  const tr = (cls, cells) => `<tr data-row="${L.rowId}" class="${cls}">${head}${cells}<td class="bl-xc">${x}</td></tr>`;
  const wide = (n, cls, html) => `<td colspan="${n}" class="bl-wide ${cls}">${html}</td>`;
  const open = (k) => (bl.menu && bl.menu.rowId === L.rowId && bl.menu.kind === k ? ' is-open' : '');
  const dd = (k, inner, cls = '', tip = '') => `<button type="button" class="bl-dd${cls}${open(k)}" data-bl="${k}"${tip ? ` title="${esc(tip)}"` : ''}${lock ? ' disabled' : ''}><span class="t">${inner}</span>${BL_CARET}</button>`;
  if (L.buy) {
    const b = L.buy;
    const what = `<td class="bl-plain">${blBoxText(L)}</td><td class="bl-plain">${sel ? blSvcHtml(sel) : ''}</td>`;
    if (b.st === 'ok') {
      return tr('is-bought', `${what}${wide(2, '', `<span class="bl-ok">✓ <span class="mono">${esc(b.res.label.tracking)}</span></span>${b.warn.map(w => `<div class="bl-bad">${esc(w)}</div>`).join('')}`)}<td class="num">${spMoney(blCost(L))}</td>`);
    }
    if (b.st === 'fail') return tr('is-err', `${what}${wide(3, 'bl-bad', `${esc(b.error)}${bl.buying ? '' : ' <button type="button" class="sp-link" data-bl="rebuy">Try again</button>'}`)}`);
    return tr(b.st === 'buying' ? 'is-now' : '', `${what}${wide(2, 'bl-dim', b.st === 'buying' ? 'Buying…<div class="sp-loadbar"><i></i></div>' : 'Waiting')}<td class="num">${sel ? spMoney(sel.total) : ''}</td>`);
  }
  if (L.out) return tr('is-out', wide(5, '', `Left out. No label is bought for it.${lock ? '' : ' <button type="button" class="sp-link" data-bl="out">Put back</button>'}`));
  if (L.st === 'have') return tr('is-out', wide(5, '', `Already has a label${L.have && L.have.tracking ? ` (<span class="mono">${esc(L.have.tracking)}</span>)` : ''}. Left out: use that one from the line.`));
  if (L.st === 'loading') return tr('', wide(5, 'bl-dim', 'Reading the order…'));
  const box = `<td>${dd('box', blBoxText(L), L.pkg && L.pkg.weight > 0 ? '' : ' is-need')}</td>`;
  if (L.st === 'error') return tr('is-err', `${L.party && !lock ? box : '<td></td>'}${wide(4, 'bl-bad', `${esc(L.err)}${lock ? '' : ' <button type="button" class="sp-link" data-bl="retry">Try again</button>'}`)}`);
  if (L.st === 'needbox') return tr('', `${box}${wide(4, 'bl-dim', 'Pick a box and enter the weight to see the rates')}`);
  if (!sel) return tr('', `${box}${wide(4, 'bl-dim', 'Getting rates…')}`);
  const late = blLate(L, sel);
  const arr = sel.arrival ? spDayLabel(sel.arrival) : sel.days ? `${sel.days} business day${sel.days === 1 ? '' : 's'}` : '—';
  const add = blAddList(L, sel);
  return tr(L.st === 'rating' ? 'is-busy' : '', `${box}<td>${dd('svc', blSvcHtml(sel))}</td>`
    + `<td>${dd('add', add.length ? add.map(a => `<span class="ao">${esc(a)}</span>`).join('') : 'None', add.length ? '' : ' is-none', add.join(', ') || 'No add-ons')}</td>`
    + `<td class="bl-arr${late ? ' is-late' : ''}"${late ? ` title="After the deliver-by date, ${esc(spDayLabel(L.deliverBy))}"` : ''}>${esc(arr)}${late ? '<div class="bl-late">late</div>' : ''}</td>`
    + `<td class="num">${spMoney(sel.total)}${sel.unpriced ? '<div class="bl-sm bl-dim">+ protection</div>' : ''}</td>`);
}
function blRender() {
  if (!bl) return;
  const n = (k, w = 'label') => `${k} ${w}${k === 1 ? '' : 's'}`;
  const ready = bl.lines.filter(blReady);
  const busy = bl.lines.filter(blBusy).length;
  const bought = bl.lines.filter(L => L.buy && L.buy.st === 'ok');
  const failed = bl.lines.filter(L => L.buy && L.buy.st === 'fail');
  const want = bl.lines.filter(L => !L.out && L.st !== 'have');
  const sum = (list) => spMoney(list.reduce((a, L) => a + blCost(L), 0));
  $('blTitle').textContent = bl.done ? `${n(bought.length)} bought` : `Buy ${n(want.length)}`;
  $('blSub').textContent = bl.done
    ? (failed.length ? `${failed.length} could not be bought. ${failed.length === 1 ? 'Its line says' : 'Their lines say'} why.` : 'The tracking is on every line.')
    : bl.buying ? 'Buying one at a time. Keep this window open.'
      : 'The cheapest service that arrives on time is already picked on each line.';
  $('blBody').innerHTML = bl.lines.map(blLineHtml).join('');
  if (bl.buying || bl.done) {
    $('blTot').innerHTML = bl.done ? `${n(bought.length)}<b>${sum(bought)}</b>` : `${bought.length} of ${bl.todo} bought<b>${sum(bought)}</b>`;
    $('blNote').textContent = failed.length ? `${failed.length} failed` : '';
  } else {
    const left = want.length - ready.length;
    $('blTot').innerHTML = `${n(ready.length)}<b>${sum(ready)}</b>`;
    $('blNote').textContent = busy ? `Getting rates… ${busy} to go` : left ? `${left} not ready, so ${left === 1 ? 'it is' : 'they are'} not bought` : '';
  }
  $('blNote').classList.toggle('is-bad', failed.length > 0);
  const buy = $('blBuy');
  buy.hidden = bl.done;
  buy.disabled = bl.buying || busy > 0 || !ready.length;
  buy.textContent = bl.buying ? 'Buying…' : `Buy ${n(ready.length)}`;
  $('blPrint').hidden = !bl.done || !bought.length;
  $('blPrint').textContent = `Print ${n(bought.length)}`;
  $('blCancel').textContent = bl.done ? 'Close' : 'Cancel';
  $('blCancel').disabled = bl.buying;
  for (const b of $('blDialog').querySelectorAll('thead [data-bl]')) {
    b.disabled = bl.buying || bl.done;
    b.classList.toggle('is-open', !!bl.menu && !bl.menu.rowId && bl.menu.kind === b.dataset.bl);
  }
  blMenuDraw(true);
}

/* ---- the dropdowns: one floating menu, anchored under the pressed button.
   It is a child of the dialog and not of the scrolling list, so a menu on
   the last line is never cut off. ---- */
function blMenuBox(L) {
  const m = bl.menu;
  const p = L.pkg;
  const boxes = shipBoxes();
  const cur = p ? boxes.findIndex(b => b.name === p.box) : -1;
  const k = (on) => `<span class="k">${on ? '✓' : ''}</span>`;
  const rows = boxes.map((b, i) => `<button type="button" class="bl-mi${i === cur ? ' is-on' : ''}" data-bl-box="${i}">${k(i === cur)}<b>${esc(b.name)}</b>${b.name === boxSize(b) ? '' : `<span class="d">${esc(boxSize(b))}</span>`}</button>`);
  if (p && cur < 0 && p.length && p.width && p.height) rows.push(`<div class="bl-mi is-on">${k(true)}<b>${p.length} × ${p.width} × ${p.height}</b><span class="d">${L.saved && blSameSize(L.saved, p) ? 'saved for this item' : 'this item\'s own size'}</span></div>`);
  const add = m.adding
    ? `<div class="bl-m-new"><input class="input" data-bl-in="bn" placeholder="Name for the list, e.g. Phone box" maxlength="30" value="${esc(m.bn || '')}">
        <div class="bl-m-dims"><input class="input mono" data-bl-in="bl" inputmode="decimal" placeholder="L" value="${esc(m.bl || '')}"><i>×</i><input class="input mono" data-bl-in="bw" inputmode="decimal" placeholder="W" value="${esc(m.bw || '')}"><i>×</i><input class="input mono" data-bl-in="bh" inputmode="decimal" placeholder="H" value="${esc(m.bh || '')}"><span>in</span></div>
        <div class="bl-m-acts"><button type="button" class="btn btn-primary" data-bl-newbox="add" title="Adds it to the box list for every order">Add to list</button>${L.key ? '<button type="button" class="btn btn-secondary" data-bl-newbox="own" title="Not added to the box list: only this item ships in it">This item only</button>' : ''}<button type="button" class="btn btn-ghost" data-bl-newbox="cancel">Cancel</button></div>
        <div class="bl-m-err">${esc(m.err || '')}</div></div>`
    : '<button type="button" class="bl-mi is-new" data-bl-box="new"><span class="k">+</span>New size</button>';
  return `<div class="bl-m-list">${rows.join('')}${add}</div>
    <label class="bl-m-row">Weight<i class="bl-sp"></i><input class="input mono" data-bl-in="wt" inputmode="decimal" placeholder="0.0" value="${p && p.weight > 0 ? p.weight : ''}"><span>lb</span></label>
    <div class="bl-m-savebox">${blSaveHtml(L)}</div>`;
}
function blSaveHtml(L) {
  const m = bl.menu;
  const p = L.pkg;
  const what = !L.key ? '' : L.key.length > 40 ? 'these items' : L.key;
  // Save: the box, its size and the weight are kept for this item now, and
  // every order of it starts with them (owner 2026-12-07: "I also want to be
  // able to save dimensions for certain products")
  const saved = !!(L.saved && p && blSamePkg(L.saved, p));
  const save = !what ? ''
    : saved ? `<div class="bl-m-saved">✓ Saved for <span class="mono">${esc(what)}</span>. Every order of it starts with this box and weight.</div>`
      : `<div class="bl-m-save"><button type="button" class="btn btn-secondary" data-bl-savepkg${p && p.weight > 0 ? '' : ' disabled'}>Save for <span class="mono">${esc(what)}</span></button>
        <div class="bl-m-note">${p && p.weight > 0 ? 'Every order of it then starts with this box, size and weight. A label bought from here saves it too.' : 'Enter the weight to save the box for this item.'}</div>${m.saveErr ? `<div class="bl-m-err">${esc(m.saveErr)}</div>` : ''}</div>`;
  return save;
}
function blMenuSvc(L) {
  const m = bl.menu;
  const all = blRates(L);
  const srcs = (L.sources || []).filter(s => s.ok);
  const chips = srcs.length > 1 ? [['', 'All'], ...srcs.map(s => [s.id, s.name])]
    .map(([k, t]) => `<button type="button" class="${(m.via || '') === k ? 'is-on' : ''}" data-bl-via="${esc(k)}">${esc(t)}</button>`).join('') : '';
  const list = all.filter(r => !m.via || r.via === m.via);
  const best = blBestOf(L, list);
  const when = (r) => (r.arrival ? spDayLabel(r.arrival) : r.days ? `${r.days} business day${r.days === 1 ? '' : 's'}` : '');
  const row = (r) => `<button type="button" class="bl-so${r.key === L.pick ? ' is-on' : ''}${blLate(L, r) ? ' is-late' : ''}${r.off ? ' is-off' : ''}" data-bl-rate="${esc(r.key)}"${r.off ? ' disabled' : ''}>
      <span class="rd"></span><span class="n"><b>${esc(r.name)}</b>${r === best ? '<span class="bl-best">Best pick</span>' : ''}${r.off || r.notes.length ? `<small>${esc(r.off || r.notes.join(' · '))}</small>` : ''}</span>
      <span class="a"><span class="os-via os-via-${esc(r.via)}">${esc(r.viaName)}</span></span><span class="w">${esc(when(r))}</span><span class="p">${spMoney(r.total)}</span></button>`;
  const onTime = list.filter(r => !blLate(L, r));
  const late = list.filter(r => blLate(L, r));
  const body = !list.length ? '<div class="bl-m-empty">No rates on this account</div>'
    : !L.deliverBy ? list.map(row).join('')
      : `${onTime.length ? `<div class="bl-m-g is-ok">Arrives on time</div>${onTime.map(row).join('')}` : ''}${late.length ? `<div class="bl-m-g is-bad">Arrives late</div>${late.map(row).join('')}` : ''}`;
  const fails = (L.sources || []).filter(s => !s.ok && !s.notSet).map(s => `${s.name}: ${s.error}`);
  return `<div class="bl-m-h"><span>${L.deliverBy ? `Deliver by <b>${esc(spDayLabel(L.deliverBy))}</b>` : 'No delivery date on this order'}</span><span class="bl-sp"></span><span class="bl-chips">${chips}</span></div>
    <div class="bl-m-rates">${body}</div>${fails.length ? `<div class="bl-m-err">${esc(fails.join(' · '))}</div>` : ''}`;
}
function blMenuAdd(L) {
  const sel = blPicked(L);
  const wm = !!(sel && sel.via === 'wm');
  const sigNote = !sel ? '' : !wm ? 'priced into the UPS rate' : sel.signature === null || sel.signature === undefined ? 'not on this service' : `+${spMoney(sel.signature)}`;
  const protNote = !L.walmart ? 'Walmart orders only' : !wm ? 'only on a Walmart label'
    : sel.protection ? `+${spMoney(sel.protection.price)}${sel.protection.covers ? `, covers ${spMoney(sel.protection.covers)}` : ''}` : 'Walmart sets the price';
  return `<label class="bl-mi"><input type="checkbox" class="bl-ck" data-bl-add="sig"${L.sig ? ' checked' : ''}>Signature required<span class="d">${esc(sigNote)}</span></label>
    <label class="bl-mi${L.walmart ? '' : ' is-off'}"><input type="checkbox" class="bl-ck" data-bl-add="prot"${L.prot && L.walmart ? ' checked' : ''}${L.walmart ? '' : ' disabled'}>Walmart protection<span class="d">${esc(protNote)}</span></label>
    <label class="bl-m-row">Declared value<i class="bl-sp"></i><span>$</span><input class="input mono" data-bl-in="val" inputmode="decimal" placeholder="0.00" value="${L.value > 0 ? L.value : ''}"></label>
    <div class="bl-m-note">Declared value is for a label on a UPS account. Left empty, the carrier's standard $100 cover applies.</div>`;
}
function blMenuAllSvc() {
  const seen = new Map();
  for (const L of bl.lines) for (const s of L.sources || []) if (s.ok && !seen.has(s.id)) seen.set(s.id, s.name);
  return `<div class="bl-m-t">Use on every line</div>
    <button type="button" class="bl-mi" data-bl-all="best"><b>Best pick</b><span class="d">cheapest that arrives on time</span></button>
    ${[...seen].map(([id, name]) => `<button type="button" class="bl-mi" data-bl-all="${esc(id)}"><span class="os-via os-via-${esc(id)}">${esc(name)}</span><span class="d">its cheapest on time</span></button>`).join('')}
    <div class="bl-m-note">A line with no rate on that account keeps its pick.</div>`;
}
function blLive() { return bl.lines.filter(L => !L.out && !L.buy && L.st !== 'have'); }
function blMenuAllAdd() {
  const live = blLive();
  const wm = live.filter(L => L.walmart);
  const every = (list, k) => list.length > 0 && list.every(L => L[k]);
  return `<div class="bl-m-t">Use on every line</div>
    <label class="bl-mi"><input type="checkbox" class="bl-ck" data-bl-alladd="sig"${every(live, 'sig') ? ' checked' : ''}>Signature required</label>
    <label class="bl-mi${wm.length ? '' : ' is-off'}"><input type="checkbox" class="bl-ck" data-bl-alladd="prot"${every(wm, 'prot') ? ' checked' : ''}${wm.length ? '' : ' disabled'}>Walmart protection<span class="d">on Walmart labels</span></label>`;
}
function blMenuLine() { return bl && bl.menu && bl.menu.rowId ? bl.lines.find(L => L.rowId === bl.menu.rowId) || null : null; }
// keepTyping: the redraw came from somewhere else (rates landed); a menu
// someone is typing in is left as it is
function blMenuDraw(keepTyping = false) {
  const el = $('blMenu');
  const m = bl && bl.menu;
  const L = blMenuLine();
  const gone = !m || bl.buying || bl.done || (m.rowId && (!L || L.out || L.buy || L.st === 'have' || L.st === 'loading' || (m.kind !== 'box' && !blPicked(L))));
  if (gone) {
    if (bl && bl.menu) { bl.menu = null; for (const b of $('blDialog').querySelectorAll('.is-open')) b.classList.remove('is-open'); }
    el.hidden = true; el.innerHTML = ''; el.dataset.at = '';
    return;
  }
  const at = `${m.kind}:${m.rowId}`;
  const typing = el.dataset.at === at && el.contains(document.activeElement) && document.activeElement.matches('input:not([type="checkbox"])');
  if (!(keepTyping && typing)) {
    el.className = `bl-menu is-${m.kind}`;
    el.innerHTML = m.kind === 'box' ? blMenuBox(L) : m.kind === 'svc' ? blMenuSvc(L) : m.kind === 'add' ? blMenuAdd(L) : m.kind === 'allsvc' ? blMenuAllSvc() : blMenuAllAdd();
  }
  el.dataset.at = at;
  el.hidden = false;
  blMenuPlace();
}
function blMenuPlace() {
  const el = $('blMenu');
  const m = bl && bl.menu;
  if (!m || el.hidden) return;
  const dlg = $('blDialog');
  const anchor = m.rowId ? dlg.querySelector(`tr[data-row="${m.rowId}"] [data-bl="${m.kind}"]`) : dlg.querySelector(`thead [data-bl="${m.kind}"]`);
  const view = $('blScroll').getBoundingClientRect();
  const a = anchor ? anchor.getBoundingClientRect() : null;
  // the button left the list's window (scrolled away): the menu goes with it
  if (!a || (m.rowId && (a.bottom < view.top || a.top > view.bottom))) { bl.menu = null; if (anchor) anchor.classList.remove('is-open'); el.hidden = true; el.dataset.at = ''; return; }
  const d = dlg.getBoundingClientRect();
  el.style.maxHeight = '';
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const below = window.innerHeight - a.bottom - 12;
  const above = a.top - 12;
  const up = h > below && above > below;
  const room = Math.max(140, up ? above : below);
  el.style.maxHeight = `${room}px`;
  const right = m.kind === 'add' || m.kind === 'alladd';
  const left = Math.max(8, Math.min(right ? a.right - w : a.left, window.innerWidth - w - 8));
  el.style.left = `${Math.round(left - d.left)}px`;
  el.style.top = `${Math.round((up ? a.top - Math.min(h, room) - 4 : a.bottom + 4) - d.top)}px`;
}
function blMenuOpen(kind, rowId) {
  if (!bl || bl.buying || bl.done) return;
  const same = bl.menu && bl.menu.kind === kind && bl.menu.rowId === rowId;
  bl.menu = same ? null : { kind, rowId, via: '', adding: false };
  blRender();
}
function blMenuShut() { if (bl && bl.menu) { bl.menu = null; blRender(); } }

async function blBoxAdd(own = false) {
  const m = bl && bl.menu;
  const L = blMenuLine();
  if (!m || !L || m.busy) return;
  const num = (v) => Math.round((parseFloat(v) || 0) * 100) / 100;
  const [length, width, height] = [num(m.bl), num(m.bw), num(m.bh)];
  const fail = (msg) => { m.err = msg; m.busy = false; if (bl && bl.menu === m) blMenuDraw(); };
  if (!(length > 0 && width > 0 && height > 0)) { fail('Enter all three sizes.'); return; }
  if (own) {
    // a size for this item alone: not in the box list; Save keeps it for the item
    Object.assign(m, { adding: false, err: '', bn: '', bl: '', bw: '', bh: '' });
    blSetPkg(L, { box: 'custom', weight: (L.pkg && L.pkg.weight) || 0, length, width, height });
    if (bl && bl.menu === m) { blMenuDraw(); const f = $('blMenu').querySelector('[data-bl-in="wt"]'); if (f && !(L.pkg.weight > 0)) f.focus(); }
    return;
  }
  m.busy = true;
  const res = await api.shipBoxSave({ name: String(m.bn || '').trim() || `${length} × ${width} × ${height}`, length, width, height }).catch(e => ({ ok: false, error: e.message }));
  if (!bl || bl.menu !== m) return;
  if (!res || !res.ok) { fail((res && res.error) || 'Could not add the size.'); return; }
  boxListsUpdate(res.boxes); // the Ship tab's and the Ship panel's lists follow
  Object.assign(m, { adding: false, busy: false, err: '', bn: '', bl: '', bw: '', bh: '' });
  blSetPkg(L, { box: res.name, weight: (L.pkg && L.pkg.weight) || 0, length, width, height });
  // the form goes; with no weight yet, the weight is the next thing to type
  if (bl && bl.menu === m) { blMenuDraw(); const f = $('blMenu').querySelector('[data-bl-in="wt"]'); if (f && !(L.pkg.weight > 0)) f.focus(); }
}
// Save in the Box menu: the Ship panel's own Save (orderShip:savePkg), so the
// Ship panel, this pop-up and every desktop read the same saved package
async function blPkgSave(L) {
  const m = bl && bl.menu;
  if (!m || m.saving || !L.key || !L.pkg || !(L.pkg.weight > 0)) return;
  m.saving = true; m.saveErr = '';
  const key = L.key;
  const res = await api.orderShipSavePkg(key, { ...L.pkg }).catch(e => ({ ok: false, error: e.message }));
  m.saving = false;
  if (!bl) return;
  if (!res || !res.ok) { m.saveErr = (res && res.error) || 'Could not save it.'; if (bl.menu === m) blMenuDraw(); return; }
  for (const o of bl.lines) if (o.key === key) o.saved = { ...res.saved };
  blRender();
}
function blMenuClick(e) {
  const m = bl.menu;
  const L = blMenuLine();
  if (!m) return;
  const t = e.target;
  const all = t.closest('[data-bl-all]');
  if (all) {
    // Set all on the Service column: every line takes its best pick again,
    // or its best on one account
    const via = all.dataset.blAll === 'best' ? '' : all.dataset.blAll;
    for (const o of blLive()) {
      // no rate on that account for this line: it keeps its pick
      if (via && o.sources && !blBestOf(o, blRates(o).filter(r => r.via === via))) continue;
      o.pin = ''; o.pinVia = via;
      if (o.sources) blRepick(o);
    }
    blMenuShut();
    return;
  }
  if (!L) return;
  const box = t.closest('[data-bl-box]');
  if (box) {
    if (box.dataset.blBox === 'new') { m.adding = true; m.err = ''; blMenuDraw(); const f = $('blMenu').querySelector('[data-bl-in="bl"]'); if (f) f.focus(); return; }
    const b = shipBoxes()[Number(box.dataset.blBox)];
    if (!b) return;
    m.adding = false;
    blSetPkg(L, { box: b.name, weight: (L.pkg && L.pkg.weight) || 0, length: b.length, width: b.width, height: b.height });
    // a box with no weight yet: the weight is the next thing to type
    if (!(L.pkg.weight > 0)) { blMenuDraw(); const f = $('blMenu').querySelector('[data-bl-in="wt"]'); if (f) f.focus(); } else blMenuShut();
    return;
  }
  const nb = t.closest('[data-bl-newbox]');
  if (nb) {
    if (nb.dataset.blNewbox === 'add') blBoxAdd();
    else if (nb.dataset.blNewbox === 'own') blBoxAdd(true);
    else { m.adding = false; m.err = ''; blMenuDraw(); }
    return;
  }
  if (t.closest('[data-bl-savepkg]')) { blPkgSave(L); return; }
  const via = t.closest('[data-bl-via]');
  if (via) { m.via = via.dataset.blVia; blMenuDraw(); return; }
  const rate = t.closest('[data-bl-rate]');
  if (rate && !rate.disabled) {
    L.pin = rate.dataset.blRate; L.pinVia = '';
    blRepick(L);
    blMenuShut();
  }
}
$('blDialog').addEventListener('click', (e) => {
  if (!bl) return;
  if ($('blMenu').contains(e.target)) { blMenuClick(e); return; }
  const b = e.target.closest('[data-bl]');
  if (!b) { blMenuShut(); return; }
  const k = b.dataset.bl;
  if (k === 'allsvc' || k === 'alladd') { blMenuOpen(k, 0); return; }
  const tr = b.closest('tr[data-row]');
  const L = tr ? bl.lines.find(x => x.rowId === Number(tr.dataset.row)) : null;
  if (!L) return;
  if (k === 'box' || k === 'svc' || k === 'add') { blMenuOpen(k, L.rowId); return; }
  if (bl.buying) return;
  if (k === 'out' && !bl.done) { L.out = !L.out; bl.menu = null; blRender(); return; }
  if (k === 'retry' && !bl.done) { bl.menu = null; if (L.party && L.pkg && L.pkg.weight > 0) blRate(L); else blPrep(L); return; }
  if (k === 'rebuy') blRebuy(L);
});
$('blMenu').addEventListener('change', (e) => {
  if (!bl || !bl.menu) return;
  const t = e.target;
  const rated = (o) => !!(o.party && o.pkg && o.pkg.weight > 0);
  if (t.dataset.blAdd) {
    const L = blMenuLine();
    if (!L) return;
    // a signature changes what UPS charges, so the rates are asked for
    // again; Walmart prices its protection on its own rows
    if (t.dataset.blAdd === 'sig') { L.sig = t.checked; if (rated(L)) blRate(L); else blRender(); }
    else { L.prot = t.checked; blRepick(L); blRender(); }
    return;
  }
  if (t.dataset.blAlladd === 'sig') {
    const changed = blLive().filter(o => o.sig !== t.checked);
    for (const o of changed) o.sig = t.checked;
    blRender();
    blEach(changed.filter(rated), blRate);
  } else if (t.dataset.blAlladd === 'prot') {
    for (const o of blLive()) if (o.walmart) { o.prot = t.checked; if (o.sources) blRepick(o); }
    blRender();
  }
});
$('blMenu').addEventListener('input', (e) => {
  const m = bl && bl.menu;
  const k = e.target.dataset.blIn;
  if (!m || !k) return;
  if (['bn', 'bl', 'bw', 'bh'].includes(k)) { m[k] = e.target.value; return; }
  const L = blMenuLine();
  if (!L) return;
  const v = Math.round((parseFloat(e.target.value) || 0) * 100) / 100;
  if (k === 'wt') {
    blSetPkg(L, { ...(L.pkg || { box: 'custom', length: 0, width: 0, height: 0 }), weight: v > 0 ? v : 0 }, 700);
    // the menu is not redrawn under the typing: its Save follows the weight
    const box = $('blMenu').querySelector('.bl-m-savebox');
    if (box && bl.menu) box.innerHTML = blSaveHtml(L);
  }
  if (k === 'val') {
    L.value = v > 0 ? v : 0;
    clearTimeout(L.timer);
    if (L.party && L.pkg && L.pkg.weight > 0) { L.seq++; L.st = 'rating'; L.timer = setTimeout(() => { if (bl && bl.lines.includes(L)) blRate(L); }, 700); }
    blRender();
  }
});
$('blMenu').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.dataset.blIn || !bl || !bl.menu) return;
  e.preventDefault();
  if (['bn', 'bl', 'bw', 'bh'].includes(e.target.dataset.blIn)) { blBoxAdd(); return; }
  // Enter in Weight or Declared value: asked for now, and the menu closes
  const L = blMenuLine();
  if (L && L.st === 'rating') { clearTimeout(L.timer); blRate(L); }
  e.target.blur();
  blMenuShut();
});
$('blScroll').addEventListener('scroll', () => { if (bl && bl.menu) { blMenuPlace(); } });
window.addEventListener('resize', () => { if (bl && bl.menu) blMenuPlace(); });

/* ---- buying: one label after another, each through the Ship panel's own
   call; a line that fails says why and the rest still go ---- */
async function blBuyOne(L) {
  const sel = blPicked(L);
  if (!sel || sel.off) { L.buy = { st: 'fail', error: 'No service is picked.' }; return; }
  L.buy = { st: 'buying' };
  blRender();
  const { weight, length, width, height } = L.pkg;
  // second is never sent: an order that already has a label is refused here
  const res = await api.orderShipCreate({
    rowId: L.rowId, via: sel.via, code: sel.code, name: sel.name, carrier: sel.carrier || '', price: sel.price,
    party: L.party, pkg: { weight, length, width, height }, value: L.value, reference2: osRef2Default(L.items),
    signature: L.sig, protection: sel.via === 'wm' && L.prot && L.walmart,
  }).catch(e => ({ ok: false, error: e.message }));
  if (!res || !res.ok) { L.buy = { st: 'fail', error: (res && res.error) || 'The label could not be bought.' }; return; }
  // a Walmart label is bought before its extras are known: one it left off is said
  const x = res.extras || {};
  const warn = [];
  if (x.signature && !x.signature.ok) warn.push('Walmart did not add the signature. This label needs no signature.');
  if (x.protection && !x.protection.ok) warn.push('Walmart did not add the protection. This label has the standard $100 cover.');
  L.buy = { st: 'ok', res, warn };
  // the package is remembered for these items, as the Ship panel's Save does
  if (L.key && !blSamePkg(L.pkg, L.saved)) {
    const key = L.key;
    const pkg = { ...L.pkg };
    if (bl) for (const o of bl.lines) if (o.key === key) o.saved = pkg;
    api.orderShipSavePkg(key, pkg).catch(() => {});
  }
}
function blPrintAll(lines) {
  const ok = (Array.isArray(lines) ? lines : bl ? bl.lines : []).filter(L => L.buy && L.buy.st === 'ok');
  if (!ok.length) return;
  const ids = ok.map(L => L.buy.res.label.id);
  // several: they can be looked through one by one, and all of them print in one job
  osShowLabel(ok[0].buy.res, { ids, all: ok.map(L => L.buy.res) });
}
async function blBuy() {
  if (!bl || bl.buying || bl.done) return;
  const todo = bl.lines.filter(blReady);
  if (!todo.length || bl.lines.some(blBusy)) return;
  const mine = bl;
  bl.menu = null;
  bl.buying = true;
  bl.todo = todo.length;
  for (const L of todo) L.buy = { st: 'wait' };
  blRender();
  for (const L of todo) {
    if (bl !== mine) return; // the pop-up is gone: nothing more is bought
    await blBuyOne(L);
    if (bl === mine) blRender();
  }
  if (bl !== mine) return;
  bl.buying = false;
  bl.done = true;
  blRender();
  // all bought and nothing to read: straight to the print pop-up
  const clean = !bl.lines.some(L => L.buy && (L.buy.st === 'fail' || (L.buy.st === 'ok' && L.buy.warn.length)));
  if (clean) { $('blDialog').close(); blPrintAll(mine.lines); } else $('blPrint').focus();
}
// a line that failed, tried once more with the same choices
async function blRebuy(L) {
  if (!bl || bl.buying || !(L.buy && L.buy.st === 'fail')) return;
  const mine = bl;
  bl.buying = true;
  await blBuyOne(L);
  if (bl !== mine) return;
  bl.buying = false;
  blRender();
}
$('blBuy').addEventListener('click', blBuy);
$('blPrint').addEventListener('click', () => blPrintAll());
$('blCancel').addEventListener('click', () => { if (bl && !bl.buying) $('blDialog').close(); });
// Esc closes an open dropdown first, and never the pop-up while it is buying.
// It is taken on the key press: Chromium lets a page hold a dialog open
// against Esc only a couple of times in a row, so by the third dropdown the
// dialog's own cancel (below, kept for anything else that asks to close) let
// the whole pop-up go. On the document, since a redraw leaves no button focused.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !bl || !$('blDialog').open) return;
  if (bl.menu) { e.preventDefault(); blMenuShut(); } else if (bl.buying) e.preventDefault();
}, true);
$('blDialog').addEventListener('cancel', (e) => {
  if (!bl) return;
  if (bl.menu) { e.preventDefault(); blMenuShut(); } else if (bl.buying) e.preventDefault();
});
$('blDialog').addEventListener('close', () => {
  // labels are being bought: the pop-up comes straight back, so what was
  // bought and what failed is still on screen at the end
  if (bl && bl.buying) { $('blDialog').showModal(); return; }
  if (bl) for (const L of bl.lines) clearTimeout(L.timer);
  bl = null;
  $('blMenu').hidden = true;
  $('blBody').innerHTML = '';
  focusScan();
});
