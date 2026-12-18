'use strict';
// SQLite storage via Electron's built-in node:sqlite (synchronous, like better-sqlite3).
const { app } = require('electron');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { CONDITION_SUFFIX, CONDITION_PREFIX, conditionOfSku } = require('./skucond');

let db = null;

function dbPath() {
  return path.join(app.getPath('userData'), 'capture-station.db');
}

function localDay(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function open() {
  if (db) return db;
  fs.mkdirSync(path.dirname(dbPath()), { recursive: true });
  db = new DatabaseSync(dbPath());
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS rows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      day TEXT NOT NULL,
      channel TEXT NOT NULL,
      order_number TEXT NOT NULL,
      tracking TEXT NOT NULL DEFAULT '',
      carrier TEXT NOT NULL DEFAULT '',
      serials TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'pending',
      fail_reason TEXT NOT NULL DEFAULT '',
      synced_at TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_rows_order ON rows(order_number);
    CREATE INDEX IF NOT EXISTS idx_rows_day ON rows(day);
    CREATE INDEX IF NOT EXISTS idx_rows_status ON rows(status);
    CREATE TABLE IF NOT EXISTS serials (
      serial TEXT NOT NULL,
      row_id INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS wfs_shipments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      order_number TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT '',
      customer TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS condition_map (
      base_sku TEXT NOT NULL,
      condition TEXT NOT NULL,
      target_sku TEXT NOT NULL,
      PRIMARY KEY (base_sku, condition)
    );
    CREATE INDEX IF NOT EXISTS idx_serials_serial ON serials(serial);
    CREATE INDEX IF NOT EXISTS idx_serials_row ON serials(row_id);
    CREATE TABLE IF NOT EXISTS stock_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      day TEXT NOT NULL,
      sku TEXT NOT NULL,
      location_id TEXT NOT NULL DEFAULT '',
      delta INTEGER,
      level_after INTEGER,
      reason TEXT NOT NULL DEFAULT '',
      change_source TEXT NOT NULL DEFAULT '',
      ref TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      computer TEXT NOT NULL DEFAULT '',
      by TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_stock_log_sku ON stock_log(sku, id);
    CREATE INDEX IF NOT EXISTS idx_stock_log_day ON stock_log(day);
  `);
  // migration: free-text notes per row (serial tracking retired 2026-07-30)
  const cols = db.prepare(`SELECT name FROM pragma_table_info('rows')`).all().map(c => c.name);
  if (!cols.includes('notes')) {
    db.exec(`ALTER TABLE rows ADD COLUMN notes TEXT NOT NULL DEFAULT ''`);
  }
  // migration: where the row came from ('' = captured by hand,
  // 'linnworks' = auto-imported from open orders)
  if (!cols.includes('origin')) {
    db.exec(`ALTER TABLE rows ADD COLUMN origin TEXT NOT NULL DEFAULT ''`);
  }
  // migration: "shipped different item" substitution intent (internal only)
  if (!cols.includes('sub_sku')) {
    db.exec(`ALTER TABLE rows ADD COLUMN sub_sku TEXT NOT NULL DEFAULT ''`);
    db.exec(`ALTER TABLE rows ADD COLUMN sub_qty INTEGER NOT NULL DEFAULT 0`);
    db.exec(`ALTER TABLE rows ADD COLUMN sub_note TEXT NOT NULL DEFAULT ''`);
  }
  // migration: returns not matched to a Linnworks order (arrival-driven log)
  const retCols = db.prepare(`SELECT name FROM pragma_table_info('returns')`).all().map(c => c.name);
  if (!retCols.includes('unmatched')) {
    db.exec(`ALTER TABLE returns ADD COLUMN unmatched INTEGER NOT NULL DEFAULT 0`);
  }
  // migration: returns worksheet columns (outbound tracking, receiver initials)
  if (!retCols.includes('tracking')) {
    db.exec(`ALTER TABLE returns ADD COLUMN tracking TEXT NOT NULL DEFAULT ''`);
  }
  if (!retCols.includes('received_by')) {
    db.exec(`ALTER TABLE returns ADD COLUMN received_by TEXT NOT NULL DEFAULT ''`);
  }
  // migration: which listed line a substitution replaces ('' = the whole
  // order, the pre-multi-line behavior kept for old rows)
  if (!cols.includes('sub_for')) {
    db.exec(`ALTER TABLE rows ADD COLUMN sub_for TEXT NOT NULL DEFAULT ''`);
  }
  // migration: item snapshot [{sku, qty}] taken while the order was open,
  // so completed rows keep showing what was in them after the live order
  // metadata disappears from the open-order book
  if (!cols.includes('items')) {
    db.exec(`ALTER TABLE rows ADD COLUMN items TEXT NOT NULL DEFAULT '[]'`);
  }
  // migration: Linnworks order id, so SPLIT orders (the fulfillment network
  // splits one marketplace order across locations, 2026-08-07) get one row
  // per part — same order_number, different lw_order_id
  if (!cols.includes('lw_order_id')) {
    db.exec(`ALTER TABLE rows ADD COLUMN lw_order_id TEXT NOT NULL DEFAULT ''`);
  }
  // migration (2026-09-23): every stock_log row carries a unique gid so
  // merges from the shared folder and the bulk-import history are
  // insert-if-absent — the same change can never land twice
  const slCols = db.prepare(`SELECT name FROM pragma_table_info('stock_log')`).all().map(c => c.name);
  if (!slCols.includes('gid')) {
    db.exec(`ALTER TABLE stock_log ADD COLUMN gid TEXT NOT NULL DEFAULT ''`);
    const host = String(os.hostname() || 'local').toUpperCase();
    db.exec(`UPDATE stock_log SET gid = 'legacy:' || '${host.replace(/'/g, '')}' || ':' || id WHERE gid = ''`);
  }
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_stock_log_gid ON stock_log(gid)`);
  // migration (2026-09-23): corrections. A line is never rewritten — an edit
  // or a delete is a NEW line that points at the original (link_kind +
  // link_gid) and carries what it changed / applied as JSON (data).
  const slCols2 = db.prepare(`SELECT name FROM pragma_table_info('stock_log')`).all().map(c => c.name);
  if (!slCols2.includes('link_kind')) {
    db.exec(`ALTER TABLE stock_log ADD COLUMN link_kind TEXT NOT NULL DEFAULT ''`);
    db.exec(`ALTER TABLE stock_log ADD COLUMN link_gid TEXT NOT NULL DEFAULT ''`);
    db.exec(`ALTER TABLE stock_log ADD COLUMN data TEXT NOT NULL DEFAULT ''`);
  }
  db.exec(`CREATE INDEX IF NOT EXISTS idx_stock_log_link ON stock_log(link_gid)`);
  // migration: WFS shipments carry a received date (Overview marks them
  // received by hand until a Walmart connection can say so itself)
  const wfsCols = db.prepare(`SELECT name FROM pragma_table_info('wfs_shipments')`).all().map(c => c.name);
  if (!wfsCols.includes('received_at')) {
    db.exec(`ALTER TABLE wfs_shipments ADD COLUMN received_at TEXT NOT NULL DEFAULT ''`);
  }
  // Overview "Ignore" on a Send-to-WFS suggestion: hidden until `until`,
  // or sooner if the SKU's WFS pace outgrows the pace it was ignored at
  // Wholesale (owner 2026-09-30): customers, invoices and per-line serial
  // numbers. Every record carries a gid "<STATION>:<uuid>" and an
  // updated_at so the shared folder can fold every station's snapshots
  // with newest-wins; deletes are tombstones (deleted = 1 / voided_at) so
  // they travel the same way. Lines ride the invoice as JSON.
  db.exec(`
    CREATE TABLE IF NOT EXISTS wholesale_customers (
      gid TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS wholesale_invoices (
      gid TEXT PRIMARY KEY,
      number TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      day TEXT NOT NULL,
      customer_gid TEXT NOT NULL DEFAULT '',
      customer_name TEXT NOT NULL DEFAULT '',
      lines TEXT NOT NULL DEFAULT '[]',
      note TEXT NOT NULL DEFAULT '',
      carrier TEXT NOT NULL DEFAULT '',
      tracking TEXT NOT NULL DEFAULT '',
      shipping REAL NOT NULL DEFAULT 0,
      station TEXT NOT NULL DEFAULT '',
      by TEXT NOT NULL DEFAULT '',
      voided_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_ws_inv_day ON wholesale_invoices(day);
    CREATE TABLE IF NOT EXISTS wholesale_serials (
      gid TEXT PRIMARY KEY,
      invoice_gid TEXT NOT NULL,
      sku TEXT NOT NULL,
      serial TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_ws_ser_inv ON wholesale_serials(invoice_gid, sku);
    -- Customers (owner 2026-12-14): people and companies we sell to, made by
    -- hand or by the large-order rule, with their tags, notes and the orders
    -- found for them. Same gid / updated_at / tombstone contract as wholesale,
    -- shared as customers-<STATION>.jsonl snapshots. orders rides as JSON.
    CREATE TABLE IF NOT EXISTS customers (
      gid TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      channel TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      orders TEXT NOT NULL DEFAULT '[]',
      auto INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS item_costs (
      sku TEXT PRIMARY KEY,
      cost REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      station TEXT NOT NULL DEFAULT '',
      by TEXT NOT NULL DEFAULT ''
    );
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS wfs_ignores (
      sku TEXT PRIMARY KEY,
      until TEXT NOT NULL,
      pace REAL NOT NULL DEFAULT 0
    );
  `);
  // Recovery (2026-10-11): imported Walmart payment periods, their refunds /
  // payouts / ledger, the not-received tracker and its manual markers —
  // wm_runs, wm_refunds, wm_payouts, wm_ledger, wm_items, wm_marks,
  // wm_tombstones (docs/recovery/SPEC.md §10.1)
  require('./recovery/store').ensureSchema(db);
  // Ship tab (owner 2026-10-19): every UPS label bought here, with its GIF
  // so it can be reprinted, and the address book for labels with no PO#
  db.exec(`
    CREATE TABLE IF NOT EXISTS ship_labels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      day TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'ship',
      reference TEXT NOT NULL DEFAULT '',
      from_po INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT '',
      account_id TEXT NOT NULL DEFAULT '',
      account_name TEXT NOT NULL DEFAULT '',
      service_code TEXT NOT NULL DEFAULT '',
      service_name TEXT NOT NULL DEFAULT '',
      tracking TEXT NOT NULL DEFAULT '',
      shipment_id TEXT NOT NULL DEFAULT '',
      cost REAL,
      value REAL NOT NULL DEFAULT 0,
      weight REAL NOT NULL DEFAULT 0,
      dims TEXT NOT NULL DEFAULT '',
      party_name TEXT NOT NULL DEFAULT '',
      party TEXT NOT NULL DEFAULT '{}',
      label_gif TEXT NOT NULL DEFAULT '',
      test INTEGER NOT NULL DEFAULT 0,
      voided_at TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_ship_labels_day ON ship_labels(day);
    CREATE TABLE IF NOT EXISTS ship_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      line1 TEXT NOT NULL DEFAULT '',
      line2 TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      zip TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      used_at TEXT NOT NULL
    );
  `);
  // labels made from an Orders line (owner 2026-10-20) remember the row
  // they filled and the carrier (Walmart voids by carrier + tracking)
  const shipCols = db.prepare('PRAGMA table_info(ship_labels)').all().map(c => c.name);
  if (!shipCols.includes('carrier')) db.exec(`ALTER TABLE ship_labels ADD COLUMN carrier TEXT NOT NULL DEFAULT ''`);
  if (!shipCols.includes('row_id')) db.exec(`ALTER TABLE ship_labels ADD COLUMN row_id INTEGER NOT NULL DEFAULT 0`);
  // bought with a signature on delivery (owner 2026-11-24)
  if (!shipCols.includes('signature')) db.exec(`ALTER TABLE ship_labels ADD COLUMN signature INTEGER NOT NULL DEFAULT 0`);
  return db;
}

function parseRow(r) {
  if (!r) return null;
  let items = [];
  try { items = JSON.parse(r.items || '[]'); } catch { /* pre-migration row */ }
  return { ...r, serials: JSON.parse(r.serials), items };
}

// One-time repair for the 2026-08-04 corruption: while the rows table's
// B-tree was damaged ("rowid out of order"), the importer's duplicate check
// could not see existing rows and created second copies of open orders.
// Keeps the richest copy of each order number and drops the redundant ones —
// but never a copy carrying tracking the kept row lacks (that would be a real
// conflict, so both stay and get reported).
function dedupeOrderRows() {
  const d = open();
  const groups = d.prepare('SELECT order_number FROM rows GROUP BY order_number HAVING COUNT(*) > 1').all();
  let removed = 0;
  let conflicts = 0;
  const score = (r) => (r.tracking ? 8 : 0) + (r.status === 'synced' ? 4 : 0) + (r.notes ? 2 : 0);
  for (const g of groups) {
    const rows = d.prepare('SELECT * FROM rows WHERE order_number = ? ORDER BY id').all(g.order_number);
    const keep = rows.slice().sort((a, b) => score(b) - score(a) || b.id - a.id)[0];
    for (const r of rows) {
      if (r.id === keep.id) continue;
      // SPLIT parts legitimately share an order number: different Linnworks
      // order ids are different orders, never duplicates
      if (r.lw_order_id && keep.lw_order_id && r.lw_order_id !== keep.lw_order_id) continue;
      if (r.tracking && r.tracking !== keep.tracking) { conflicts++; continue; }
      d.prepare('DELETE FROM rows WHERE id = ?').run(r.id);
      removed++;
    }
  }
  return { removed, conflicts };
}

/* ---------- Overview tab: order aggregates (captured rows = orders) ---------- */

// today's orders per channel + yesterday's total (the delta headline)
function overviewToday() {
  const today = localDay();
  const yday = localDay(new Date(Date.now() - 86400000));
  const by = open().prepare(
    'SELECT channel, COUNT(*) AS n FROM rows WHERE day = ? GROUP BY channel'
  ).all(today);
  const yesterday = open().prepare('SELECT COUNT(*) AS n FROM rows WHERE day = ?').get(yday);
  const byChannel = {};
  let total = 0;
  for (const r of by) { byChannel[String(r.channel).toLowerCase()] = Number(r.n); total += Number(r.n); }
  return { total, byChannel, yesterday: Number((yesterday && yesterday.n) || 0) };
}

// Day: cumulative orders today per hour (8am -> now)
function overviewSeriesDay() {
  const today = localDay();
  const rows = open().prepare('SELECT created_at FROM rows WHERE day = ?').all(today);
  const nowH = new Date().getHours();
  const endH = Math.max(9, Math.min(23, nowH)); // at least one step past 8am
  const perHour = {};
  for (const r of rows) {
    const h = new Date(r.created_at).getHours();
    perHour[h] = (perHour[h] || 0) + 1;
  }
  const vals = [];
  const tips = [];
  let run = 0;
  for (let h = 0; h <= endH; h++) {
    run += perHour[h] || 0;
    if (h < 8) continue; // pre-8am orders roll into the first point
    vals.push(run);
    tips.push(h === nowH ? 'now' : h < 12 ? `${h} am` : h === 12 ? '12 pm' : `${h - 12} pm`);
  }
  return { vals, tips };
}

// Month: orders per local day, last 30 days (oldest first)
function overviewSeriesMonth() {
  const days = [];
  for (let i = 29; i >= 0; i--) days.push(localDay(new Date(Date.now() - i * 86400000)));
  const got = new Map(open().prepare(
    `SELECT day, COUNT(*) AS n FROM rows WHERE day >= ? GROUP BY day`
  ).all(days[0]).map(r => [r.day, Number(r.n)]));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    vals: days.map(d => got.get(d) || 0),
    tips: days.map((d, i) => i === 29 ? 'Today' : `${MON[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8))}`),
  };
}

// Year: orders per month, last 12 (oldest first)
function overviewSeriesYear() {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const months = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const got = new Map(open().prepare(
    `SELECT substr(day, 1, 7) AS m, COUNT(*) AS n FROM rows WHERE day >= ? GROUP BY m`
  ).all(months[0] + '-01').map(r => [r.m, Number(r.n)]));
  return {
    vals: months.map(m => got.get(m) || 0),
    tips: months.map(m => `${MON[Number(m.slice(5)) - 1]} '${m.slice(2, 4)}`),
  };
}

// one-click cleanup of rows whose orders left Linnworks' open book: only
// the specific retriable failure is touched, other failures stay visible
function clearFailedNotFound() {
  const res = open().prepare(
    "DELETE FROM rows WHERE status = 'failed' AND fail_reason LIKE 'Not found in open orders%'"
  ).run();
  return Number(res.changes) || 0;
}

// snapshot of the order's item lines, kept forever on the row
function setRowItems(id, items) {
  const clean = (Array.isArray(items) ? items : [])
    .map(i => ({ sku: String(i.sku || '').slice(0, 120), qty: Number(i.qty) || 1 }))
    .filter(i => i.sku);
  open().prepare('UPDATE rows SET items = ? WHERE id = ?').run(JSON.stringify(clean), id);
}

function createRow({ channel, orderNumber, origin, lwOrderId }) {
  const now = new Date();
  const res = open().prepare(
    'INSERT INTO rows (created_at, day, channel, order_number, origin, lw_order_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(now.toISOString(), localDay(now), channel, orderNumber, origin || '', lwOrderId || '');
  return getRow(Number(res.lastInsertRowid));
}

// every row for a PO#, oldest first (split parts share an order number)
function rowsByOrderNumber(orderNumber) {
  return open().prepare('SELECT * FROM rows WHERE order_number = ? ORDER BY id')
    .all(orderNumber).map(parseRow);
}

// split-order support: one row per Linnworks order PART
function findByOrderAndPart(orderNumber, lwOrderId) {
  return parseRow(open().prepare(
    'SELECT * FROM rows WHERE order_number = ? AND lw_order_id = ? ORDER BY id DESC'
  ).get(orderNumber, String(lwOrderId || '')));
}

function setRowPart(id, lwOrderId) {
  open().prepare('UPDATE rows SET lw_order_id = ? WHERE id = ?').run(String(lwOrderId || ''), id);
  return getRow(id);
}

// Auto-imported rows the user never touched: safe to remove when their order
// leaves Linnworks' open orders (cancelled, or processed elsewhere).
function untouchedImportedRows() {
  return open().prepare(
    "SELECT * FROM rows WHERE origin = 'linnworks' AND status = 'pending' AND tracking = '' AND notes = ''"
  ).all().map(parseRow);
}

function getRow(id) {
  return parseRow(open().prepare('SELECT * FROM rows WHERE id = ?').get(id));
}

// the Overview card's live feed: the latest captures, newest first
function overviewRecent(limit) {
  return open().prepare('SELECT id, created_at, channel, order_number, items FROM rows ORDER BY id DESC LIMIT ?')
    .all(limit || 8).map(r => {
      let items = [];
      try { items = JSON.parse(r.items || '[]'); } catch { /* pre-migration row */ }
      return {
        id: r.id,
        at: r.created_at,
        channel: String(r.channel || '').toLowerCase(),
        order: r.order_number,
        sku: items.length ? String(items[0].sku || '') : '',
        more: Math.max(0, items.length - 1),
      };
    });
}

function todayRows() {
  return open().prepare('SELECT * FROM rows WHERE day = ? ORDER BY id DESC')
    .all(localDay()).map(parseRow);
}

// Work queue for sync mode: everything not yet pushed to Linnworks, any day,
// so unprocessed captures from yesterday stay visible until they are dealt with.
function activeRows() {
  return open().prepare("SELECT * FROM rows WHERE status != 'synced' ORDER BY id DESC")
    .all().map(parseRow);
}

// History shows completed work only: orders actually processed to Linnworks.
// Unprocessed captures live in the active list until they are dealt with.
function historyRows(limit = 1000) {
  return open().prepare("SELECT * FROM rows WHERE status = 'synced' ORDER BY id DESC LIMIT ?")
    .all(limit).map(parseRow);
}

// processed orders captured between two local days (inclusive), newest
// first — the Capture page's History view
function historyRowsRange(from, to, limit = 3000) {
  return open().prepare("SELECT * FROM rows WHERE status = 'synced' AND day >= ? AND day <= ? ORDER BY id DESC LIMIT ?")
    .all(String(from || '0000-00-00'), String(to || '9999-99-99'), limit).map(parseRow);
}

// every row captured in a day window, any status - the shared capture log
// publishes from it and the history view reads it (owner 2026-09-25)
function rowsInDays(from, to, limit = 5000) {
  return open().prepare('SELECT * FROM rows WHERE day >= ? AND day <= ? ORDER BY id DESC LIMIT ?')
    .all(String(from || '0000-00-00'), String(to || '9999-99-99'), limit).map(parseRow);
}

function findByOrderNumber(orderNumber) {
  return parseRow(open().prepare('SELECT * FROM rows WHERE order_number = ? ORDER BY id DESC').get(orderNumber));
}

// Copy-mistake guard: a capture whose number is a fragment of an existing one
// (or vice versa) is almost certainly a clipped/overshot Ctrl+C, not a new order.
// Real marketplace numbers are equal length and never contain each other.
function findSimilarOrder(orderNumber) {
  const s = String(orderNumber);
  if (s.length < 10) return null;
  return parseRow(open().prepare(
    `SELECT * FROM rows
     WHERE order_number != ? AND length(order_number) >= 10
       AND (instr(order_number, ?) > 0 OR instr(?, order_number) > 0)
     ORDER BY id DESC`
  ).get(s, s, s));
}

// Recompute pending/captured after any data change; never demote synced/failed here.
// A row is complete once it has tracking (serial tracking retired).
function refreshStatus(id) {
  const row = getRow(id);
  if (!row) return null;
  if (row.status === 'pending' || row.status === 'captured') {
    const status = row.tracking ? 'captured' : 'pending';
    if (status !== row.status) {
      open().prepare('UPDATE rows SET status = ? WHERE id = ?').run(status, id);
    }
  }
  return getRow(id);
}

function setTracking(id, tracking, carrier) {
  open().prepare('UPDATE rows SET tracking = ?, carrier = ? WHERE id = ?').run(tracking, carrier || '', id);
  return refreshStatus(id);
}

function updateRow(id, fields) {
  const row = getRow(id);
  if (!row) return null;
  const d = open();
  const orderNumber = fields.order_number ?? row.order_number;
  const channel = fields.channel ?? row.channel;
  const tracking = fields.tracking ?? row.tracking;
  const carrier = fields.carrier ?? row.carrier;
  const notes = fields.notes ?? row.notes ?? '';
  d.prepare('UPDATE rows SET order_number = ?, channel = ?, tracking = ?, carrier = ?, notes = ? WHERE id = ?')
    .run(orderNumber, channel, tracking, carrier, notes, id);
  // Re-queue for sync only when a sync-relevant field changed. A notes-only edit
  // keeps the current status: a synced order is no longer open in Linnworks, so
  // re-sending it could only fail.
  const material = orderNumber !== row.order_number || channel !== row.channel
    || tracking !== row.tracking || carrier !== row.carrier;
  if (material) {
    const status = tracking ? 'captured' : 'pending';
    d.prepare("UPDATE rows SET status = ?, fail_reason = '' WHERE id = ?").run(status, id);
  }
  return getRow(id);
}

function deleteRow(id) {
  const d = open();
  d.prepare('DELETE FROM serials WHERE row_id = ?').run(id);
  d.prepare('DELETE FROM rows WHERE id = ?').run(id);
}

// Substitution intent: what actually shipped instead of the listed item.
// Stored on the row, applied to stock at process time; internal only
// (visible in Notes/CSV/history, never sent to Linnworks as an order note).
function setSubstitution(id, sku, qty, note, subFor) {
  open().prepare('UPDATE rows SET sub_sku = ?, sub_qty = ?, sub_note = ?, sub_for = ? WHERE id = ?')
    .run(sku || '', Number(qty) || 0, note || '', subFor || '', id);
  return getRow(id);
}

function markSynced(id) {
  open().prepare("UPDATE rows SET status = 'synced', fail_reason = '', synced_at = ? WHERE id = ?")
    .run(new Date().toISOString(), id);
}

function markFailed(id, reason) {
  open().prepare("UPDATE rows SET status = 'failed', fail_reason = ? WHERE id = ?")
    .run(String(reason).slice(0, 500), id);
}

// Rows eligible for sync: complete captures plus prior failures (auto-retry).
function rowsToSync() {
  return open().prepare("SELECT * FROM rows WHERE status IN ('captured','failed') ORDER BY id ASC")
    .all().map(parseRow);
}

// Internal log of inventory shipped from the warehouse to Walmart WFS.
// items: [{ sku, gtin, qty }]
function createWfsShipment({ note, items }) {
  const res = open().prepare('INSERT INTO wfs_shipments (created_at, note, items) VALUES (?, ?, ?)')
    .run(new Date().toISOString(), note || '', JSON.stringify(items || []));
  return Number(res.lastInsertRowid);
}

function listWfsShipments(limit = 200) {
  return open().prepare('SELECT * FROM wfs_shipments ORDER BY id DESC LIMIT ?').all(limit)
    .map(s => ({ ...s, items: JSON.parse(s.items) }));
}

function markWfsReceived(id, received) {
  open().prepare('UPDATE wfs_shipments SET received_at = ? WHERE id = ?')
    .run(received ? new Date().toISOString() : '', id);
}
// the received stamp as given (a mark synced from another desktop keeps its time)
function setWfsReceivedAt(id, iso) {
  open().prepare('UPDATE wfs_shipments SET received_at = ? WHERE id = ?').run(String(iso || ''), Number(id));
}

// a correction rewrites the note and items in place; the Linnworks stock
// difference is the caller's job. created_at and received_at stay.
function updateWfsShipment(id, { note, items }) {
  open().prepare('UPDATE wfs_shipments SET note = ?, items = ? WHERE id = ?')
    .run(String(note || ''), JSON.stringify(items || []), Number(id));
}

function deleteWfsShipment(id) {
  open().prepare('DELETE FROM wfs_shipments WHERE id = ?').run(Number(id));
}

function setWfsIgnore(sku, days, pace) {
  const until = new Date(Date.now() + days * 86400000).toISOString();
  open().prepare('INSERT INTO wfs_ignores (sku, until, pace) VALUES (?, ?, ?) ON CONFLICT(sku) DO UPDATE SET until = excluded.until, pace = excluded.pace')
    .run(String(sku).toUpperCase(), until, Number(pace) || 0);
}

// sku omitted = restore every ignored suggestion
function clearWfsIgnore(sku) {
  if (sku) open().prepare('DELETE FROM wfs_ignores WHERE sku = ?').run(String(sku).toUpperCase());
  else open().prepare("DELETE FROM wfs_ignores WHERE sku NOT LIKE 'LOW:%'").run(); // Running low ignores stay
}

// Running low ignores live in the same table under a LOW: prefix
function clearIgnoresByPrefix(prefix) {
  open().prepare('DELETE FROM wfs_ignores WHERE sku LIKE ?').run(`${String(prefix).toUpperCase()}%`);
}

function listWfsIgnores() {
  const now = new Date().toISOString();
  open().prepare('DELETE FROM wfs_ignores WHERE until <= ?').run(now);
  return open().prepare('SELECT * FROM wfs_ignores').all();
}

// Graded customer returns. items: [{ sku, condition, targetSku, qty, price, note }]
// unmatched = physically arrived without a Linnworks order behind it
// (pre-Linnworks sale, WFS removal shipment, missing PO#).
function createReturn({ orderNumber, source, customer, note, items, unmatched, tracking, receivedBy, createdAt }) {
  const res = open().prepare(
    'INSERT INTO returns (created_at, order_number, source, customer, note, items, unmatched, tracking, received_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(createdAt || new Date().toISOString(), orderNumber, source || '', customer || '', note || '', JSON.stringify(items || []), unmatched ? 1 : 0, tracking || '', receivedBy || '');
  return Number(res.lastInsertRowid);
}

function listReturns(limit = 200) {
  return open().prepare('SELECT * FROM returns ORDER BY id DESC LIMIT ?').all(limit)
    .map(r => ({ ...r, items: JSON.parse(r.items), unmatched: !!r.unmatched }));
}

function getReturn(id) {
  const r = open().prepare('SELECT * FROM returns WHERE id = ?').get(id);
  return r ? { ...r, items: JSON.parse(r.items), unmatched: !!r.unmatched } : null;
}

// full-record update used by the log's inline edit; created_at accepts a
// replacement ISO string so the received DATE is editable while the time
// part of the original stamp is preserved by the caller
function saveReturn(id, { orderNumber, createdAt, customer, tracking, note, items, unmatched, receivedBy }) {
  open().prepare(
    'UPDATE returns SET order_number = ?, created_at = ?, customer = ?, tracking = ?, note = ?, items = ?, unmatched = ?, received_by = ? WHERE id = ?'
  ).run(orderNumber, createdAt, customer || '', tracking || '', note || '', JSON.stringify(items || []), unmatched ? 1 : 0, receivedBy || '', id);
  return getReturn(id);
}

function deleteReturn(id) {
  open().prepare('DELETE FROM returns WHERE id = ?').run(id);
}

// Remembered condition -> listing mappings (one-time picks in the Returns UI,
// or edits made in the Mappings dialog).
function getConditionMap() {
  const out = {};
  for (const row of open().prepare('SELECT * FROM condition_map').all()) {
    (out[row.base_sku] = out[row.base_sku] || {})[row.condition] = row.target_sku;
  }
  return out;
}

function saveConditionMapping(baseSku, condition, targetSku) {
  open().prepare(
    'INSERT INTO condition_map (base_sku, condition, target_sku) VALUES (?, ?, ?) ' +
    'ON CONFLICT(base_sku, condition) DO UPDATE SET target_sku = excluded.target_sku'
  ).run(baseSku, condition, targetSku);
}

// Removing a manual pick falls back to auto-derivation everywhere.
function deleteConditionMapping(baseSku, condition) {
  open().prepare('DELETE FROM condition_map WHERE base_sku = ? AND condition = ?').run(baseSku, condition);
}

// The single condition-mapping engine: manual picks (condition_map) beat
// auto-derivation from the -OPENBOX / -USED / -SCRAP listing convention
// (the naming rule itself lives in skucond.js, shared with Recovery).
// Pure given an inventory SKU list, so it is testable offline.
function resolveConditionTargets(baseSku, inventorySkus) {
  const bySkuUpper = new Map((inventorySkus || []).map(s => [String(s).toUpperCase(), s]));
  const saved = getConditionMap()[baseSku] || {};
  // a base that IS already a condition listing: its own condition lands
  // back on itself, and the other grades derive from the CORE sku —
  // deriving OPEN-BOX-OPEN-BOX-X133… made no sense (owner 2026-09-09,
  // an open-box listing's return graded open box refused to save)
  const own = conditionOfSku(baseSku);
  const core = own ? own.core : baseSku;
  const savedCore = own ? (getConditionMap()[core] || {}) : {};
  // a saved mapping whose target left the inventory (renamed / deleted) is
  // DEAD — trusting it 400s every stock move (owner-hit 2026-09-21). When
  // the inventory list is at hand, a dead mapping falls through to the
  // name-derived listings; with no list (lookup offline) it stands as-is.
  const alive = (t) => t && (!bySkuUpper.size || bySkuUpper.has(String(t).toUpperCase())) ? t : '';
  const targets = { new: baseSku };
  for (const cond of Object.keys(CONDITION_SUFFIX)) {
    targets[cond] = alive(saved[cond])
      || (own && cond === own.cond ? baseSku : '')
      || alive(savedCore[cond])
      || bySkuUpper.get(`${CONDITION_PREFIX[cond]}${core}`.toUpperCase())
      || bySkuUpper.get(`${core}${CONDITION_SUFFIX[cond]}`.toUpperCase())
      || '';
  }
  return targets;
}

// Low-stock alerting: which SKUs CROSSED below their minimum since the last
// check. Pure, so it is testable offline: items = [{ sku, title, available,
// min }], prevBelow = { sku: true } (the persisted latch). A SKU alerts once
// per crossing; recovering to >= min drops it from `below`, re-arming it.
// min <= 0 means "no minimum set" and never alerts.
/* ---------- stock history ---------- */
// One row per SKU per level write the app made (owner 2026-09-23: "whenever
// someone changes stock, receives a return… I can see what happened, and
// which computer did it"). Logging starts the day this ships; earlier moves
// live only in Linnworks' own audit.
// null / '' / non-numbers stay null (Number(null) is 0, which once turned a
// hand-set count into a "+0" line)
function intOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}
// Inserts one row per change. Every row carries a unique gid; a row whose
// gid already exists is skipped (never doubled). Returns the rows actually
// inserted, in the exact shape the shared-folder file carries.
function logStockChanges(rows) {
  const d = open();
  const ins = d.prepare(`INSERT OR IGNORE INTO stock_log (gid, created_at, day, sku, location_id, delta, level_after, reason, change_source, ref, note, computer, by, link_kind, link_gid, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const inserted = [];
  for (const r of rows) {
    if (!r || !r.sku) continue;
    // callers in this app pass createdAt; a row read back from the shared
    // folder carries created_at (the shape this function returns)
    const stamp = r.createdAt || r.created_at;
    const at = stamp && !Number.isNaN(Date.parse(stamp)) ? new Date(stamp) : new Date();
    const row = {
      gid: String(r.gid || '').trim() || `${String(os.hostname() || 'local').toUpperCase()}:${crypto.randomUUID()}`,
      created_at: at.toISOString(), day: localDay(at), sku: String(r.sku).toUpperCase(),
      location_id: String(r.locationId || r.location_id || ''),
      delta: intOrNull(r.delta), // null = a hand-set count, not a move
      level_after: intOrNull(r.levelAfter ?? r.level_after),
      reason: String(r.reason || ''), change_source: String(r.changeSource || r.change_source || '').slice(0, 120),
      ref: String(r.ref || '').slice(0, 80), note: String(r.note || '').slice(0, 300),
      computer: String(r.computer || '').slice(0, 80), by: String(r.by || '').slice(0, 60),
      link_kind: String(r.link_kind || r.linkKind || ''), link_gid: String(r.link_gid || r.linkGid || ''),
      data: typeof r.data === 'string' ? r.data : (r.data ? JSON.stringify(r.data) : ''),
    };
    const res = ins.run(row.gid, row.created_at, row.day, row.sku, row.location_id, row.delta, row.level_after,
      row.reason, row.change_source, row.ref, row.note, row.computer, row.by, row.link_kind, row.link_gid, row.data);
    if (res.changes > 0) inserted.push(row);
  }
  return inserted;
}

// The shared folder holds when a change happened: the station that made it
// wrote its own clock there. Through v1.32.152 the insert above only looked
// for createdAt, so a row read from another station's file was dated by the
// moment THIS computer first read it — a newly set-up computer showed the
// whole history as "today" (owner 2026-12-03: 208 units to WFS from October
// listed under the day the computer was installed). Rows already stored
// that way take the file's time and day. Returns how many moved.
function stockLogFixTimes(rows) {
  const d = open();
  const get = d.prepare('SELECT created_at FROM stock_log WHERE gid = ?');
  const moves = [];
  for (const r of rows || []) {
    const gid = String((r && r.gid) || '').trim();
    const stamp = r && (r.created_at || r.createdAt);
    if (!gid || !stamp || Number.isNaN(Date.parse(stamp))) continue;
    const at = new Date(stamp);
    const have = get.get(gid);
    if (have && have.created_at !== at.toISOString()) moves.push([at.toISOString(), localDay(at), gid]);
  }
  if (!moves.length) return 0;
  const upd = d.prepare('UPDATE stock_log SET created_at = ?, day = ? WHERE gid = ?');
  d.exec('BEGIN');
  try {
    for (const m of moves) upd.run(...m);
    d.exec('COMMIT');
  } catch (e) {
    try { d.exec('ROLLBACK'); } catch { /* nothing was open */ }
    throw e;
  }
  return moves.length;
}

// The bulk-import dialog's history entries (add / set / edit / revert /
// fix), as stock_log rows. Pure: the gid is bulk:<entry id>:<line>, so
// importing the same entry twice, on any computer, yields one row.
function stockRowsFromBulkEntry(e) {
  if (!e || !e.id || !Array.isArray(e.rows)) return [];
  const out = [];
  e.rows.forEach((r, i) => {
    if (!r || !r.sku) return;
    const before = r.before == null ? null : Number(r.before);
    const after = r.after == null ? null : Number(r.after);
    const base = { gid: `bulk:${e.id}:${i}`, createdAt: e.ts, sku: r.sku, computer: e.station || '', note: String(e.note || '') };
    if (e.mode === 'add') {
      const qty = Number(r.qty) || (after !== null && before !== null ? after - before : 0);
      out.push({ ...base, delta: qty, levelAfter: after, reason: 'bulk-add', changeSource: 'Capture Station bulk import (received)' });
    } else if (e.mode === 'set' || e.mode === 'edit') {
      if (after === null) return;
      out.push({ ...base, delta: null, levelAfter: after, reason: e.mode === 'edit' ? 'set' : 'bulk-set',
        changeSource: e.mode === 'edit' ? 'Capture Station stock page' : 'Capture Station bulk import (correction)',
        note: [before === null ? '' : `was ${before}`, base.note].filter(Boolean).join(' · ') });
    } else if (e.mode === 'revert' || e.mode === 'fix') {
      const delta = Number(r.qty);
      if (!Number.isFinite(delta) || delta === 0) return;
      out.push({ ...base, delta, levelAfter: after, reason: e.mode === 'revert' ? 'revert' : 'correction',
        changeSource: e.mode === 'revert' ? 'Capture Station revert' : 'Capture Station history correction (wrong SKU)',
        note: e.mode === 'fix' ? 'moved to the right SKU' : 'reverted an earlier change' });
    }
  });
  return out;
}

// rows already in the local log that this computer made (for seeding its
// shared-folder file); bulk-derived rows stay out — every computer derives
// those itself from the bulk history that already syncs
// names compare in the station form, so rows written before the computer
// name was normalized ("Imran MacBook Pro") still count as this computer's
const pcKey = (s) => String(s || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
function stockLogOwnRows(computers) {
  const names = new Set((computers || []).map(pcKey).filter(Boolean));
  return open().prepare(`SELECT * FROM stock_log WHERE gid NOT LIKE 'bulk:%' ORDER BY id ASC`).all()
    .filter(r => names.has(pcKey(r.computer)));
}

function stockHistory(sku, limit = 500) {
  // by the change's own time: a computer set up later stores the rows in
  // the order it read the files, so the row id is not the order of events
  return open().prepare(`SELECT * FROM stock_log WHERE sku = ? ORDER BY created_at DESC, id DESC LIMIT ?`)
    .all(String(sku || '').toUpperCase(), limit);
}

/* ---------- corrections: edit / delete a history line ---------- */

function stockLogGet(gid) {
  return open().prepare(`SELECT * FROM stock_log WHERE gid = ?`).get(String(gid || '')) || null;
}

// every correction line, keyed by the line it points at (children) — the
// whole set is small, and it is what turns "corrected" / "deleted" marks on
function stockLogLinkMap() {
  const map = new Map();
  for (const r of open().prepare(`SELECT * FROM stock_log WHERE link_gid != '' ORDER BY created_at ASC, id ASC`).all()) {
    if (!map.has(r.link_gid)) map.set(r.link_gid, []);
    map.get(r.link_gid).push(r);
  }
  return map;
}

function parseData(r) { try { return r && r.data ? JSON.parse(r.data) : {}; } catch { return {}; } }

// The line as it stands after its corrections: sku / qty (units, or the
// count for a hand-set line) / deleted. A correction that was itself
// deleted no longer counts.
function stockLogEffective(original, linkMap) {
  const isSet = original.delta === null || original.delta === undefined;
  const eff = { sku: original.sku, qty: isSet ? Number(original.level_after) : Math.abs(Number(original.delta) || 0), sign: isSet ? 0 : (Number(original.delta) >= 0 ? 1 : -1), isSet, deleted: false, corrected: false };
  for (const l of (linkMap.get(original.gid) || [])) {
    if ((linkMap.get(l.gid) || []).some(x => x.link_kind === 'delete')) continue; // that correction was undone
    if (l.link_kind === 'delete') { eff.deleted = true; continue; }
    if (l.link_kind === 'edit') {
      const d = parseData(l);
      if (d.toSku) eff.sku = String(d.toSku).toUpperCase();
      if (Number.isFinite(Number(d.toQty))) eff.qty = Number(d.toQty);
      eff.corrected = true;
    }
  }
  return eff;
}

// rows for the renderer: each original carries its live marks, each
// correction carries a pointer back to what it changed
function annotateStockRows(rows) {
  const linkMap = stockLogLinkMap();
  const byGid = new Map();
  const need = new Set(rows.filter(r => r.link_gid).map(r => r.link_gid));
  for (const g of need) if (!byGid.has(g)) byGid.set(g, stockLogGet(g));
  return rows.map(r => {
    const eff = stockLogEffective(r, linkMap);
    const out = { ...r, dataObj: parseData(r), eff };
    if (r.link_gid) {
      const t = byGid.get(r.link_gid);
      out.target = t ? { gid: t.gid, day: t.day, computer: t.computer, sku: t.sku, reason: t.reason } : null;
    }
    const kids = (linkMap.get(r.gid) || []).filter(l => !(linkMap.get(l.gid) || []).some(x => x.link_kind === 'delete'));
    out.marks = kids.map(l => ({ gid: l.gid, kind: l.link_kind, day: l.day, computer: l.computer, created_at: l.created_at }));
    return out;
  });
}

// rule 1 (owner 2026-09-23): a hand-set count after the line makes the
// count authoritative — a later correction of that line fixes the record
// only, never the stock
function stockLogLaterSet(sku, afterIso) {
  const linkMap = stockLogLinkMap();
  const rows = open().prepare(`SELECT * FROM stock_log WHERE sku = ? AND delta IS NULL AND link_kind = '' AND created_at > ? ORDER BY created_at ASC, id ASC`)
    .all(String(sku || '').toUpperCase(), String(afterIso || ''));
  return rows.find(r => !stockLogEffective(r, linkMap).deleted) || null;
}

// lines the app made that a person may correct here; returns / shipments /
// sales are corrected where they live
const STOCK_LOG_EDITABLE = new Set(['bulk-add', 'bulk-set', 'set', 'new-sku', 'revert', 'correction', 'other', 'dropship', 'substitution']);
const STOCK_LOG_LINK_REASONS = new Set(['edit-qty', 'edit-sku', 'deleted']);

// Pure: what a correction would do. original = the line, linkMap = every
// correction line, change = { del: true } | { qty, sku }, levelOf(sku) =
// the live count or null, laterSet(sku, afterIso) = the hand-set line that
// makes the count authoritative, or null. Never touches anything.
function planStockCorrection({ original, linkMap, change, levelOf, laterSet }) {
  if (!original) return { ok: false, error: 'That history line no longer exists.' };
  const isLink = STOCK_LOG_LINK_REASONS.has(original.reason) || !!original.link_gid;
  if (!isLink && !STOCK_LOG_EDITABLE.has(original.reason)) {
    const where = original.reason === 'return' || original.reason === 'return-edit' || original.reason === 'return-delete' ? 'Returns'
      : original.reason === 'wfs' ? 'WFS Shipments' : original.reason === 'wholesale' || original.reason === 'wholesale-void' ? 'Wholesale' : original.reason === 'cost' ? 'the Stock page (Cost column)' : original.reason === 'sale' ? 'the marketplace' : 'Linnworks';
    return { ok: false, error: `This line is corrected in ${where}, not here.` };
  }
  const eff = stockLogEffective(original, linkMap);
  if (eff.deleted) return { ok: false, error: 'This line was already deleted.' };
  const del = !!(change && change.del);
  const want = [];
  const data = { kind: del ? 'delete' : 'edit', fromSku: eff.sku, fromQty: eff.qty };
  if (isLink) {
    // a correction line: only deletable, and deleting it reverses exactly what it applied
    if (!del) return { ok: false, error: 'A correction can be deleted, which undoes it — not edited.' };
    for (const a of (parseData(original).applied || [])) want.push({ sku: String(a.sku).toUpperCase(), delta: -(Number(a.delta) || 0) });
  } else if (eff.isSet) {
    // a hand-set count: qty = the count. Deleting needs the count it replaced.
    if (del) {
      const was = /was (\d+)/.exec(original.note || '');
      if (!was) return { ok: false, error: 'This count has no record of what it replaced — set the count by hand instead.' };
      want.push({ sku: eff.sku, delta: Number(was[1]) - eff.qty });
    } else {
      const newQty = Number(change.qty);
      if (!Number.isInteger(newQty) || newQty < 0) return { ok: false, error: 'Enter a whole number of 0 or more.' };
      if (change.sku && String(change.sku).toUpperCase() !== eff.sku) return { ok: false, error: 'A hand-set count keeps its SKU — delete it and set the other SKU instead.' };
      if (newQty === eff.qty) return { ok: false, error: 'No change.' };
      data.toSku = eff.sku; data.toQty = newQty;
      want.push({ sku: eff.sku, delta: newQty - eff.qty });
    }
  } else {
    const D = eff.sign * eff.qty;
    if (del) {
      want.push({ sku: eff.sku, delta: -D });
    } else {
      const newQty = Number(change.qty);
      const newSku = String(change.sku || eff.sku).trim().toUpperCase();
      if (!Number.isInteger(newQty) || newQty < 0) return { ok: false, error: 'Enter a whole number of 0 or more.' };
      if (!newSku) return { ok: false, error: 'Pick a SKU.' };
      if (levelOf(newSku) === null && newSku !== eff.sku) return { ok: false, error: `${newSku} is not in Linnworks — pick a listing that exists.` };
      if (newQty === eff.qty && newSku === eff.sku) return { ok: false, error: 'No change.' };
      data.toSku = newSku; data.toQty = newQty;
      if (newSku === eff.sku) want.push({ sku: eff.sku, delta: eff.sign * (newQty - eff.qty) });
      else { want.push({ sku: eff.sku, delta: -D }); want.push({ sku: newSku, delta: eff.sign * newQty }); }
    }
  }
  // rule 1, then the floor at zero — per SKU
  const applies = [];
  const notes = [];
  for (const w of want) {
    if (!w.delta) continue;
    const later = laterSet(w.sku, original.created_at);
    if (later) {
      applies.push({ sku: w.sku, delta: w.delta, applied: 0, skipped: 'later-set', laterDay: later.day });
      notes.push(`${w.sku}: count was set by hand on ${later.day.slice(5, 7)}/${later.day.slice(8, 10)}, record only`);
      continue;
    }
    const level = levelOf(w.sku);
    let applied = w.delta;
    if (w.delta < 0 && level !== null && level + w.delta < 0) {
      applied = -Math.max(0, level);
      notes.push(`${w.sku}: removed ${Math.abs(applied)} of ${Math.abs(w.delta)}, only ${Math.max(0, level)} on hand`);
    }
    applies.push({ sku: w.sku, delta: w.delta, applied, level });
  }
  data.applied = applies.filter(a => a.applied).map(a => ({ sku: a.sku, delta: a.applied }));
  const recordOnly = applies.length > 0 && applies.every(a => !a.applied);
  const text = applies.length === 0 ? 'No stock change'
    : applies.map(a => a.applied
      ? `${a.applied > 0 ? '+' : '−'}${Math.abs(a.applied)} on ${a.sku}${a.level !== null && a.level !== undefined ? ` (${a.level} → ${a.level + a.applied})` : ''}`
      : `${a.sku}: record only`).join(' · ');
  return { ok: true, del, eff, data, applies, recordOnly, notes, text };
}

// every SKU's changes between two local days (inclusive), newest first —
// the History dialog's Stock tab
function stockHistoryRange(from, to, limit = 3000) {
  return open().prepare(`SELECT * FROM stock_log WHERE day >= ? AND day <= ? ORDER BY created_at DESC, id DESC LIMIT ?`)
    .all(String(from || '0000-00-00'), String(to || '9999-99-99'), limit);
}

// today's activity per SKU, for the grid's tray dot and count tooltip:
// { SKU: { count, lastAt, lastDelta, lastReason, lastComputer, lastBy } }
function stockHistoryToday(day = localDay()) {
  const rows = open().prepare(`SELECT sku, created_at, delta, level_after, reason, computer, by FROM stock_log WHERE day = ? ORDER BY created_at ASC, id ASC`).all(day);
  const out = {};
  for (const r of rows) {
    const m = out[r.sku] || (out[r.sku] = { count: 0 });
    m.count += 1;
    m.lastAt = r.created_at; m.lastDelta = r.delta; m.lastAfter = r.level_after;
    m.lastReason = r.reason; m.lastComputer = r.computer; m.lastBy = r.by;
  }
  return out;
}

function lowStockCrossings(items, prevBelow) {
  const below = {};
  const crossed = [];
  for (const it of items || []) {
    const min = Number(it.min) || 0;
    if (min <= 0) continue;
    if ((Number(it.available) || 0) >= min) continue;
    below[it.sku] = true;
    if (!prevBelow || !prevBelow[it.sku]) crossed.push(it);
  }
  return { below, crossed };
}

function close() {
  if (db) { try { db.close(); } catch { /* already closed */ } db = null; }
}

// Health check of the LIVE db. quick_check's first row is 'ok' or the first
// problem found; a throw (file unreadable) also counts as unhealthy.
/* ---------- wholesale: customers, invoices, serial numbers ---------- */

// gid for a record born on this station
function wsGid(station) {
  return `${String(station || os.hostname() || 'LOCAL').toUpperCase()}:${crypto.randomUUID()}`;
}
const wsStr = (v, n) => String(v ?? '').trim().slice(0, n);
const wsIso = (v) => (v && !Number.isNaN(Date.parse(v))) ? new Date(v).toISOString() : new Date().toISOString();

// newest-wins upsert: a snapshot older than what we hold is ignored, so a
// late-arriving shared-folder line can never roll a record back
function wsNewer(d, table, gid, updatedAt) {
  const cur = d.prepare(`SELECT updated_at FROM ${table} WHERE gid = ?`).get(gid);
  return !cur || String(cur.updated_at) < String(updatedAt);
}

function wsUpsertCustomer(rec) {
  const d = open();
  const gid = wsStr(rec.gid, 80);
  if (!gid) return null;
  const row = {
    gid, name: wsStr(rec.name, 120), contact: wsStr(rec.contact, 120), email: wsStr(rec.email, 160),
    phone: wsStr(rec.phone, 60), address: wsStr(rec.address, 400),
    created_at: wsIso(rec.created_at), updated_at: wsIso(rec.updated_at), deleted: rec.deleted ? 1 : 0,
  };
  if (!wsNewer(d, 'wholesale_customers', gid, row.updated_at)) return null;
  d.prepare(`INSERT INTO wholesale_customers (gid, name, contact, email, phone, address, created_at, updated_at, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(gid) DO UPDATE SET name = excluded.name, contact = excluded.contact, email = excluded.email, phone = excluded.phone,
      address = excluded.address, updated_at = excluded.updated_at, deleted = excluded.deleted`)
    .run(row.gid, row.name, row.contact, row.email, row.phone, row.address, row.created_at, row.updated_at, row.deleted);
  return row;
}
function wsListCustomers({ all = false } = {}) {
  return open().prepare(`SELECT * FROM wholesale_customers ${all ? '' : 'WHERE deleted = 0'} ORDER BY name COLLATE NOCASE ASC`).all();
}
function wsGetCustomer(gid) {
  return open().prepare('SELECT * FROM wholesale_customers WHERE gid = ?').get(String(gid || '')) || null;
}

/* ---------- customers (owner 2026-12-14) ---------- */

// orders: [{ orderId, reference, source, day, lines: [{ sku, qty, price }] }]
function cuCleanOrders(orders) {
  const out = [];
  const seen = new Set();
  for (const o of Array.isArray(orders) ? orders : []) {
    const id = wsStr(o && (o.orderId || o.reference), 80);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      orderId: id, reference: wsStr(o.reference, 80), source: wsStr(o.source, 40), day: wsStr(o.day, 10),
      lines: (Array.isArray(o.lines) ? o.lines : []).slice(0, 200).map(l => ({
        sku: wsStr(l && l.sku, 80), qty: Math.max(0, Math.round(Number(l && l.qty) || 0)),
        price: Math.round((Number(l && l.price) || 0) * 100) / 100,
      })).filter(l => l.sku),
    });
  }
  return out.sort((a, b) => String(b.day).localeCompare(String(a.day))).slice(0, 500);
}
function cuTags(tags) {
  const out = [];
  for (const t of Array.isArray(tags) ? tags : []) {
    const v = wsStr(t, 40);
    if (v && !out.some(x => x.toLowerCase() === v.toLowerCase())) out.push(v);
  }
  return out.slice(0, 20);
}
function cuRow(r) {
  if (!r) return null;
  let tags = [], orders = [];
  try { tags = JSON.parse(r.tags || '[]'); } catch { /* bad row: no tags */ }
  try { orders = JSON.parse(r.orders || '[]'); } catch { /* bad row: no orders */ }
  return { ...r, tags, orders };
}
function cuUpsert(rec) {
  const d = open();
  const gid = wsStr(rec.gid, 120);
  if (!gid) return null;
  const row = {
    gid, name: wsStr(rec.name, 120), company: wsStr(rec.company, 120), email: wsStr(rec.email, 160),
    phone: wsStr(rec.phone, 60), address: wsStr(rec.address, 400), channel: wsStr(rec.channel, 40),
    tags: JSON.stringify(cuTags(rec.tags)), notes: wsStr(rec.notes, 2000), orders: JSON.stringify(cuCleanOrders(rec.orders)),
    auto: rec.auto ? 1 : 0, created_at: wsIso(rec.created_at), updated_at: wsIso(rec.updated_at), deleted: rec.deleted ? 1 : 0,
  };
  if (!wsNewer(d, 'customers', gid, row.updated_at)) return null;
  d.prepare(`INSERT INTO customers (gid, name, company, email, phone, address, channel, tags, notes, orders, auto, created_at, updated_at, deleted)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(gid) DO UPDATE SET name = excluded.name, company = excluded.company, email = excluded.email, phone = excluded.phone,
      address = excluded.address, channel = excluded.channel, tags = excluded.tags, notes = excluded.notes, orders = excluded.orders,
      auto = excluded.auto, updated_at = excluded.updated_at, deleted = excluded.deleted`)
    .run(row.gid, row.name, row.company, row.email, row.phone, row.address, row.channel, row.tags, row.notes, row.orders, row.auto, row.created_at, row.updated_at, row.deleted);
  return cuRow(row);
}
function cuList() {
  return open().prepare('SELECT * FROM customers WHERE deleted = 0 ORDER BY updated_at DESC').all().map(cuRow);
}
function cuGet(gid) {
  return cuRow(open().prepare('SELECT * FROM customers WHERE gid = ?').get(String(gid || '')));
}

// lines: [{ sku, title, qty, rate }] — rate null/'' = no price given
function wsCleanLines(lines) {
  return (Array.isArray(lines) ? lines : []).map(l => {
    const rate = l && l.rate !== null && l.rate !== undefined && String(l.rate).trim() !== '' ? Math.round(Number(l.rate) * 100) / 100 : null;
    return { sku: wsStr(l && l.sku, 80).toUpperCase(), title: wsStr(l && l.title, 300), qty: Math.round(Number(l && l.qty) || 0), rate: Number.isFinite(rate) ? rate : null };
  }).filter(l => l.sku && l.qty > 0);
}
function wsUpsertInvoice(rec) {
  const d = open();
  const gid = wsStr(rec.gid, 80);
  if (!gid) return null;
  const created = wsIso(rec.created_at);
  const row = {
    gid, number: wsStr(rec.number, 40), created_at: created, day: rec.day && /^\d{4}-\d{2}-\d{2}$/.test(rec.day) ? rec.day : localDay(new Date(created)),
    customer_gid: wsStr(rec.customer_gid, 80), customer_name: wsStr(rec.customer_name, 120),
    lines: JSON.stringify(wsCleanLines(typeof rec.lines === 'string' ? JSON.parse(rec.lines || '[]') : rec.lines)),
    note: wsStr(rec.note, 500), carrier: wsStr(rec.carrier, 40), tracking: wsStr(rec.tracking, 80),
    shipping: Math.max(0, Math.round((Number(rec.shipping) || 0) * 100) / 100),
    station: wsStr(rec.station, 40), by: wsStr(rec.by, 60), voided_at: rec.voided_at ? wsIso(rec.voided_at) : '',
    updated_at: wsIso(rec.updated_at),
  };
  if (!wsNewer(d, 'wholesale_invoices', gid, row.updated_at)) return null;
  d.prepare(`INSERT INTO wholesale_invoices (gid, number, created_at, day, customer_gid, customer_name, lines, note, carrier, tracking, shipping, station, by, voided_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(gid) DO UPDATE SET number = excluded.number, customer_gid = excluded.customer_gid, customer_name = excluded.customer_name,
      lines = excluded.lines, note = excluded.note, carrier = excluded.carrier, tracking = excluded.tracking, shipping = excluded.shipping,
      by = excluded.by, voided_at = excluded.voided_at, updated_at = excluded.updated_at`)
    .run(row.gid, row.number, row.created_at, row.day, row.customer_gid, row.customer_name, row.lines, row.note, row.carrier, row.tracking,
      row.shipping, row.station, row.by, row.voided_at, row.updated_at);
  return row;
}
const wsInvOut = (r) => r ? { ...r, lines: JSON.parse(r.lines || '[]') } : null;
function wsListInvoices(limit = 500) {
  return open().prepare('SELECT * FROM wholesale_invoices ORDER BY created_at DESC LIMIT ?').all(limit).map(wsInvOut);
}
function wsGetInvoice(gid) {
  return wsInvOut(open().prepare('SELECT * FROM wholesale_invoices WHERE gid = ?').get(String(gid || '')));
}
// the next invoice number to suggest: one past the highest numeric one
function wsNextNumber() {
  let max = 1000;
  for (const r of open().prepare('SELECT number FROM wholesale_invoices').all()) {
    const n = Number(String(r.number || '').replace(/\D/g, ''));
    if (Number.isFinite(n) && n > max) max = n;
  }
  return String(max + 1);
}

function wsUpsertSerial(rec) {
  const d = open();
  const gid = wsStr(rec.gid, 80);
  if (!gid) return null;
  const row = {
    gid, invoice_gid: wsStr(rec.invoice_gid, 80), sku: wsStr(rec.sku, 80).toUpperCase(), serial: wsStr(rec.serial, 120),
    created_at: wsIso(rec.created_at), updated_at: wsIso(rec.updated_at), deleted: rec.deleted ? 1 : 0,
  };
  if (!row.invoice_gid || !row.sku || !row.serial) return null;
  if (!wsNewer(d, 'wholesale_serials', gid, row.updated_at)) return null;
  d.prepare(`INSERT INTO wholesale_serials (gid, invoice_gid, sku, serial, created_at, updated_at, deleted) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(gid) DO UPDATE SET serial = excluded.serial, updated_at = excluded.updated_at, deleted = excluded.deleted`)
    .run(row.gid, row.invoice_gid, row.sku, row.serial, row.created_at, row.updated_at, row.deleted);
  return row;
}
function wsListSerials(invoiceGid, sku) {
  const d = open();
  return sku
    ? d.prepare('SELECT * FROM wholesale_serials WHERE invoice_gid = ? AND sku = ? AND deleted = 0 ORDER BY created_at DESC').all(String(invoiceGid || ''), String(sku).toUpperCase())
    : d.prepare('SELECT * FROM wholesale_serials WHERE invoice_gid = ? AND deleted = 0 ORDER BY created_at DESC').all(String(invoiceGid || ''));
}
function wsGetSerial(gid) {
  return open().prepare('SELECT * FROM wholesale_serials WHERE gid = ?').get(String(gid || '')) || null;
}
// { "INVGID|SKU": count } for the list and the line icons
function wsSerialCounts(invoiceGid) {
  const out = {};
  const rows = invoiceGid
    ? open().prepare('SELECT invoice_gid, sku, COUNT(*) AS n FROM wholesale_serials WHERE deleted = 0 AND invoice_gid = ? GROUP BY invoice_gid, sku').all(String(invoiceGid))
    : open().prepare('SELECT invoice_gid, sku, COUNT(*) AS n FROM wholesale_serials WHERE deleted = 0 GROUP BY invoice_gid, sku').all();
  for (const r of rows) out[`${r.invoice_gid}|${r.sku}`] = r.n;
  return out;
}
// every record this station authored, newest snapshot each — the one-time
// seed of its shared-folder file
/* ---------- item costs: the software's own cost per SKU ---------- */
// Owner 2026-10-07: "I don't want my cost on Linnworks, remove it from
// there and put it in the software only." One row per SKU, newest write
// wins; every station's writes ride the shared folder as costs-<STATION>.jsonl
// and merge here, so the whole shop sees one cost per SKU.
function costUpsert(rec) {
  const d = open();
  const sku = String(rec && rec.sku || '').trim().toUpperCase();
  if (!sku) return null;
  const row = {
    sku, cost: Math.max(0, Math.round((Number(rec.cost) || 0) * 100) / 100),
    updated_at: wsIso(rec.updated_at), station: wsStr(rec.station, 60), by: wsStr(rec.by, 80),
  };
  const cur = d.prepare('SELECT updated_at FROM item_costs WHERE sku = ?').get(sku);
  if (cur && String(cur.updated_at) >= row.updated_at) return null;
  d.prepare(`INSERT INTO item_costs (sku, cost, updated_at, station, by) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(sku) DO UPDATE SET cost = excluded.cost, updated_at = excluded.updated_at, station = excluded.station, by = excluded.by`)
    .run(row.sku, row.cost, row.updated_at, row.station, row.by);
  return row;
}
// Pricing tab shipping estimate: label costs per SKU since a day, from
// labels taken by an order line that holds one SKU (a label for two items
// says nothing about one)
// every SKU's shipping labels, newest first: [{ cost, channel }] (single-SKU
// orders only, so the cost belongs to that SKU) — the Pricing tab averages
// the last 10 per channel
function labelCostsBySku(sinceDay) {
  const out = {};
  const rows = open().prepare(`SELECT l.cost AS cost, l.day AS day, r.items AS items, r.channel AS channel FROM ship_labels l JOIN rows r ON r.id = l.row_id
    WHERE l.row_id > 0 AND l.cost > 0 AND l.voided_at = '' AND l.test = 0 AND l.kind = 'ship' AND l.day >= ? ORDER BY l.created_at DESC`).all(String(sinceDay || ''));
  for (const x of rows) {
    let items = [];
    try { items = JSON.parse(x.items || '[]'); } catch { /* bad row */ }
    const skus = [...new Set(items.map(i => String(i && i.sku || '').toUpperCase()).filter(Boolean))];
    if (skus.length !== 1) continue;
    (out[skus[0]] = out[skus[0]] || []).push({ cost: Number(x.cost), channel: String(x.channel || '').toLowerCase(), day: String(x.day || '') });
  }
  return out;
}
function costsAll() {
  const out = {};
  for (const r of open().prepare('SELECT * FROM item_costs').all()) out[r.sku] = r;
  return out;
}
function costGet(sku) {
  return open().prepare('SELECT * FROM item_costs WHERE sku = ?').get(String(sku || '').toUpperCase()) || null;
}
function costOwnRows(stations) {
  const set = new Set((stations || []).filter(Boolean).map(s => String(s).toUpperCase()));
  return open().prepare('SELECT * FROM item_costs').all().filter(r => set.has(String(r.station).toUpperCase()));
}
// every COST history line, oldest first — the one-time move off Linnworks
// reads the pre-app value (first line's from) and the latest value per SKU
function costLogRows() {
  return open().prepare(`SELECT * FROM stock_log WHERE reason = 'cost' ORDER BY created_at ASC, id ASC`).all();
}
// every MAPPED / UNMAPPED history line since a moment, oldest first, from
// every station: the Mappings window reads them to know a link made before
// Linnworks downloaded the listing (src/main/mapahead.js)
function mappingLogRows(sinceIso) {
  return open().prepare(`SELECT sku, created_at, reason, data FROM stock_log WHERE reason IN ('mapped', 'unmapped') AND created_at >= ? ORDER BY created_at ASC, id ASC`)
    .all(String(sinceIso || ''));
}

// the newest moment each SKU's stock came in or a listing was linked, from
// every station's history: Pricing's Slow movers count "no sale for" from the
// later of this and the last sale (owner 2026-12-18: "I literally just
// recently listed the pixels"); returns and fixes to old lines don't count
function stockInLast() {
  const rows = open().prepare(`SELECT UPPER(sku) AS k, MAX(created_at) AS at FROM stock_log
    WHERE (delta > 0 AND reason NOT IN ('return', 'return-edit', 'return-delete', 'cost', 'sale', 'edit-qty', 'deleted', 'wholesale-void')) OR reason = 'mapped'
    GROUP BY UPPER(sku)`).all();
  const out = {};
  for (const r of rows) if (r.at) out[r.k] = r.at;
  return out;
}

function wsOwnRows(table, stations) {
  const set = new Set((stations || []).filter(Boolean).map(s => String(s).toUpperCase()));
  return open().prepare(`SELECT * FROM ${table}`).all().filter(r => set.has(String(r.gid).split(':')[0].toUpperCase()));
}

function quickCheck() {
  try {
    const r = open().prepare('PRAGMA quick_check').get();
    const v = r ? String(Object.values(r)[0]) : 'no result';
    return { ok: v === 'ok', detail: v };
  } catch (e) {
    return { ok: false, detail: e.message };
  }
}

// Same check against an arbitrary file (used to pick a healthy backup),
// read-only so it never creates -wal/-shm next to the backups.
function checkFile(file) {
  try {
    const d = new DatabaseSync(file, { readOnly: true });
    const r = d.prepare('PRAGMA quick_check').get();
    d.close();
    const v = r ? String(Object.values(r)[0]) : 'no result';
    return { ok: v === 'ok', detail: v };
  } catch (e) {
    return { ok: false, detail: e.message };
  }
}

// Replace the live db with a (healthy) backup. The damaged file is kept
// beside it, and stale WAL/SHM side files are removed so the old state
// cannot bleed back in on the next open.
function restoreFrom(file) {
  close();
  const p = dbPath();
  // side files FIRST: if another process still holds them this throws while
  // the live db is untouched — a half-done restore must never strand it
  for (const ext of ['-wal', '-shm']) fs.rmSync(p + ext, { force: true });
  try { fs.renameSync(p, `${p}.corrupt-${Date.now()}`); } catch { /* nothing to quarantine */ }
  fs.copyFileSync(file, p);
  open();
}

function backup() {
  // never overwrite a good backup with a bad database: check health first,
  // and fold the WAL in so the copy is one self-contained file
  const health = quickCheck();
  try { open().exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* copy still works */ }
  close();
  const dir = path.join(app.getPath('userData'), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, `capture-station-${localDay()}.db`);
  if (!health.ok) {
    // keep the evidence under a name the restore scan and rotation ignore
    const quarantine = path.join(dir, `capture-station-${localDay()}-corrupt-${Date.now()}.bad`);
    fs.copyFileSync(dbPath(), quarantine);
    return { dest: quarantine, healthy: false, detail: health.detail };
  }
  fs.copyFileSync(dbPath(), dest);
  // keep the newest 14 backups
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.db')).sort();
  for (const f of files.slice(0, Math.max(0, files.length - 14))) {
    fs.rmSync(path.join(dir, f), { force: true });
  }
  return { dest, healthy: true, detail: 'ok' };
}

/* ---------- Ship tab: UPS labels + address book ---------- */

const SHIP_ADDR_FIELDS = ['name', 'company', 'line1', 'line2', 'city', 'state', 'zip', 'phone', 'email'];
const shipStr = (v, n) => String(v ?? '').trim().slice(0, n);

function shipLabelAdd(rec) {
  const now = new Date();
  const r = open().prepare(`INSERT INTO ship_labels (created_at, day, kind, reference, from_po, source, account_id, account_name,
      service_code, service_name, tracking, shipment_id, cost, value, weight, dims, party_name, party, label_gif, test, carrier, row_id, signature)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    now.toISOString(), localDay(now), rec.kind === 'return' ? 'return' : 'ship', shipStr(rec.reference, 60), rec.fromPo ? 1 : 0,
    shipStr(rec.source, 40), shipStr(rec.accountId, 8), shipStr(rec.accountName, 60), shipStr(rec.serviceCode, 4),
    shipStr(rec.serviceName, 60), shipStr(rec.tracking, 40), shipStr(rec.shipmentId, 40),
    Number.isFinite(rec.cost) ? rec.cost : null, Math.max(0, Number(rec.value) || 0), Math.max(0, Number(rec.weight) || 0),
    shipStr(rec.dims, 40), shipStr(rec.partyName, 120), JSON.stringify(rec.party || {}), String(rec.labelGif || ''), rec.test ? 1 : 0,
    shipStr(rec.carrier, 20), Number(rec.rowId) || 0, rec.signature ? 1 : 0);
  return shipLabelGet(Number(r.lastInsertRowid));
}
// the list never carries the label images (tens of KB each)
const SHIP_LIST_COLS = 'id, created_at, day, kind, reference, from_po, source, account_id, account_name, service_code, service_name, tracking, shipment_id, cost, value, weight, dims, party_name, test, voided_at, carrier, row_id, signature';
function shipLabelList({ sinceDay = '', limit = 300 } = {}) {
  return open().prepare(`SELECT ${SHIP_LIST_COLS} FROM ship_labels WHERE day >= ? ORDER BY id DESC LIMIT ?`).all(String(sinceDay || ''), limit);
}
function shipLabelGet(id) {
  const r = open().prepare('SELECT * FROM ship_labels WHERE id = ?').get(Number(id));
  if (!r) return null;
  let party = {};
  try { party = JSON.parse(r.party || '{}'); } catch { /* keep {} */ }
  return { ...r, party };
}
// read-only: the newest live (not voided) label for a tracking number or a
// reference (PO#), for the browser's Download PDF
function shipLabelFind({ tracking = '', reference = '' } = {}) {
  const t = String(tracking || '').trim().toUpperCase();
  const r = String(reference || '').trim();
  if (!t && !r) return null;
  const row = t
    ? open().prepare(`SELECT id FROM ship_labels WHERE UPPER(tracking) = ? AND (voided_at IS NULL OR voided_at = '') ORDER BY id DESC LIMIT 1`).get(t)
    : open().prepare(`SELECT id FROM ship_labels WHERE reference = ? AND (voided_at IS NULL OR voided_at = '') ORDER BY id DESC LIMIT 1`).get(r);
  return row ? shipLabelGet(row.id) : null;
}
// read-only: live labels made from an Orders line in the last 30 days
function shipLabelsForRows() {
  const since = localDay(new Date(Date.now() - 30 * 86400000));
  return open().prepare(`SELECT id, row_id, tracking FROM ship_labels WHERE row_id > 0 AND (voided_at IS NULL OR voided_at = '') AND day >= ? ORDER BY id`).all(since);
}
// read-only: live ship-to-customer labels made in the Ship tab (no Orders
// line behind them) in the last 30 days, newest first. The Orders page
// offers one to the order whose PO# it carries as Reference #1, so the
// same order is not labelled twice (owner 2026-11-12).
function shipLabelsMadeInTab({ test = false } = {}) {
  const since = localDay(new Date(Date.now() - 30 * 86400000));
  return open().prepare(`SELECT id, created_at, reference, account_name, service_name, tracking, cost, weight, dims, carrier
    FROM ship_labels WHERE kind = 'ship' AND row_id = 0 AND reference <> '' AND tracking <> '' AND test = ?
      AND (voided_at IS NULL OR voided_at = '') AND day >= ? ORDER BY id DESC`).all(test ? 1 : 0, since);
}
// read-only: every live ship-to-customer label made on this computer in the
// last 30 days, newest first, whichever screen made it (row_id 0 = the Ship
// tab). The duplicate check reads these: a PO# with a live label is not
// labelled again without a deliberate override (owner 2026-11-14).
function shipLabelsLive({ test = false } = {}) {
  const since = localDay(new Date(Date.now() - 30 * 86400000));
  return open().prepare(`SELECT id, created_at, reference, row_id, account_name, service_name, tracking, cost, weight, dims, carrier
    FROM ship_labels WHERE kind = 'ship' AND reference <> '' AND tracking <> '' AND test = ?
      AND (voided_at IS NULL OR voided_at = '') AND day >= ? ORDER BY id DESC`).all(test ? 1 : 0, since);
}
// read-only: this computer's labels since a day, without their images, each
// with the Linnworks part id of the order line it was bought for ('' = Ship
// tab, or an unsplit order). This is what the shared label record publishes.
function shipLabelsForShare(sinceDay) {
  return open().prepare(`SELECT ${SHIP_LIST_COLS.split(', ').map(c => `l.${c}`).join(', ')}, COALESCE(r.lw_order_id, '') AS part
    FROM ship_labels l LEFT JOIN rows r ON r.id = l.row_id WHERE l.day >= ? ORDER BY l.id`).all(String(sinceDay || ''));
}
// a Ship-tab label taken by an Orders line: from here on it is that line's
// label (Reprint / Void on the line, Void takes the tracking back off)
function shipLabelSetRow(id, rowId) {
  open().prepare('UPDATE ship_labels SET row_id = ? WHERE id = ?').run(Number(rowId) || 0, Number(id));
  return shipLabelGet(id);
}
// a Walmart label's image can arrive after the purchase
function shipLabelSetImage(id, b64) {
  open().prepare('UPDATE ship_labels SET label_gif = ? WHERE id = ?').run(String(b64 || ''), Number(id));
}
function shipLabelVoid(id) {
  open().prepare('UPDATE ship_labels SET voided_at = ? WHERE id = ?').run(new Date().toISOString(), Number(id));
  return shipLabelGet(id);
}

function shipAddrList() {
  return open().prepare('SELECT * FROM ship_addresses ORDER BY used_at DESC LIMIT 200').all();
}
// one entry per name + street + ZIP: saving the same place again refreshes
// it (and bumps it to the front) instead of stacking copies
function shipAddrSave(a) {
  const d = open();
  const rec = {};
  for (const f of SHIP_ADDR_FIELDS) rec[f] = shipStr(a && a[f], f === 'email' ? 160 : 120);
  rec.state = rec.state.toUpperCase();
  if (!(rec.name || rec.company) || !rec.line1 || !rec.zip) return null;
  const now = new Date().toISOString();
  const hit = d.prepare(`SELECT id FROM ship_addresses WHERE lower(name) = lower(?) AND lower(company) = lower(?)
    AND lower(line1) = lower(?) AND zip = ?`).get(rec.name, rec.company, rec.line1, rec.zip);
  if (hit) {
    d.prepare(`UPDATE ship_addresses SET line2 = ?, city = ?, state = ?, phone = ?, email = ?, used_at = ? WHERE id = ?`)
      .run(rec.line2, rec.city, rec.state, rec.phone, rec.email, now, hit.id);
    return hit.id;
  }
  const r = d.prepare(`INSERT INTO ship_addresses (${SHIP_ADDR_FIELDS.join(', ')}, created_at, used_at) VALUES (${SHIP_ADDR_FIELDS.map(() => '?').join(', ')}, ?, ?)`)
    .run(...SHIP_ADDR_FIELDS.map(f => rec[f]), now, now);
  return Number(r.lastInsertRowid);
}
function shipAddrTouch(id) {
  open().prepare('UPDATE ship_addresses SET used_at = ? WHERE id = ?').run(new Date().toISOString(), Number(id));
}
function shipAddrDelete(id) {
  open().prepare('DELETE FROM ship_addresses WHERE id = ?').run(Number(id));
}

module.exports = {
  open, close, backup, dbPath, localDay, quickCheck, checkFile, restoreFrom,
  createRow, getRow, todayRows, activeRows, historyRows, findByOrderNumber, findSimilarOrder,
  setTracking, updateRow, deleteRow, markSynced, markFailed, setSubstitution, setRowItems, clearFailedNotFound, dedupeOrderRows, findByOrderAndPart, setRowPart, rowsByOrderNumber,
  rowsToSync, createWfsShipment, listWfsShipments, markWfsReceived, setWfsReceivedAt, updateWfsShipment, deleteWfsShipment, setWfsIgnore, clearWfsIgnore, clearIgnoresByPrefix, listWfsIgnores, untouchedImportedRows,
  createReturn, listReturns, getReturn, saveReturn, deleteReturn, getConditionMap, saveConditionMapping,
  deleteConditionMapping, resolveConditionTargets, conditionOfSku, CONDITION_SUFFIX,
  lowStockCrossings, logStockChanges, stockHistory, stockHistoryToday, stockHistoryRange, historyRowsRange, rowsInDays, stockRowsFromBulkEntry, stockLogOwnRows, stockLogFixTimes,
  stockLogGet, stockLogLinkMap, stockLogEffective, annotateStockRows, stockLogLaterSet, planStockCorrection, STOCK_LOG_EDITABLE,
  overviewToday, overviewSeriesDay, overviewSeriesMonth, overviewSeriesYear, overviewRecent,
  cuUpsert, cuList, cuGet, cuCleanOrders,
  wsGid, wsUpsertCustomer, wsListCustomers, wsGetCustomer, wsUpsertInvoice, wsListInvoices, wsGetInvoice, wsNextNumber, wsCleanLines,
  wsUpsertSerial, wsListSerials, wsGetSerial, wsSerialCounts, wsOwnRows,
  costUpsert, costsAll, costGet, labelCostsBySku, costOwnRows, costLogRows, mappingLogRows, stockInLast,
  shipLabelAdd, shipLabelList, shipLabelGet, shipLabelFind, shipLabelsForRows, shipLabelsMadeInTab, shipLabelsLive, shipLabelsForShare, shipLabelSetRow, shipLabelVoid, shipLabelSetImage, shipAddrList, shipAddrSave, shipAddrTouch, shipAddrDelete,
};
