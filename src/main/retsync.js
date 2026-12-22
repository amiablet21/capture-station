'use strict';
// Shared returns across desktops through a file-synced folder (Google
// Drive / OneDrive / a network share — the app only ever sees a local
// folder). Owner design 2026-09-14, built from the approved mockup.
//
// The contract that makes a consumer sync service safe to build on:
//   - every station appends full-record SNAPSHOTS of its changes to its
//     OWN file, returns-<STATION>.jsonl (one JSON event per line, op
//     'put' or 'del'). No two stations ever write the same file, so the
//     sync service can never produce a conflicted copy — the worst case
//     is a change arriving late.
//   - the shared log is the FOLD of every file: newest event per return
//     wins. A return's identity is "<ownerStation>:<localDbId>".
//   - the local SQLite stays each station's own storage. Remote edits to
//     THIS station's returns are applied back into it (the CSV mirror and
//     the sync-off fallback stay truthful); other stations' returns stay
//     virtual, straight out of the fold.
const fs = require('node:fs');
const path = require('node:path');

let db = null;
let userDataDir = '';
let onChange = null; // ({ changes }) => void — renderer refresh + toast
let folder = '';
let station = '';
let watcher = null;
let debounce = null;
let watchRetry = null; // re-attach timer after the watcher dies
let lastFoldSig = null; // Map gid -> "ts|actor|op" for change detection
let lastSeenTs = 0;     // newest foreign event already shown to the user

const enabled = () => !!(folder && station);
const stationName = () => station;
const fileFor = (st) => path.join(folder, `returns-${st}.jsonl`);
const gidOf = (localId) => `${station}:${localId}`;
const ownerOf = (gid) => String(gid).split(':')[0];
const saneStation = (s) => String(s || '').trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);

function statePath() { return path.join(userDataDir, 'retsync-state.json'); }
function pendingPath() { return path.join(userDataDir, 'retsync-pending.jsonl'); }
function loadState() {
  try { lastSeenTs = Number(JSON.parse(fs.readFileSync(statePath(), 'utf8')).lastSeenTs) || 0; }
  catch { lastSeenTs = 0; }
}
function saveState() {
  try { fs.writeFileSync(statePath(), JSON.stringify({ lastSeenTs })); } catch { /* best effort */ }
}

// db row -> the snapshot a 'put' event carries (db column names travel
// verbatim so folding back into row shape is a spread)
function snapOf(row) {
  return {
    created_at: row.created_at,
    order_number: row.order_number,
    source: row.source || '',
    customer: row.customer || '',
    note: row.note || '',
    items: row.items || [],
    unmatched: !!row.unmatched,
    tracking: row.tracking || '',
    received_by: row.received_by || '',
  };
}

// An append that cannot reach the shared folder (cloud drive not running,
// network share down — exactly how the stock room lost a day of returns,
// owner 2026-10-30) waits in userData and lands on the next pass instead
// of being dropped. The local db stayed right all along; this keeps the
// shared log right too.
function queuePending(ev) {
  try { fs.appendFileSync(pendingPath(), JSON.stringify(ev) + '\n', 'utf8'); }
  catch { /* both disks failing: nothing left to try */ }
}

function flushPending() {
  if (!enabled()) return;
  let text = '';
  try { text = fs.readFileSync(pendingPath(), 'utf8'); } catch { return; } // none waiting
  try {
    if (text.trim()) {
      fs.mkdirSync(folder, { recursive: true });
      fs.appendFileSync(fileFor(station), text.endsWith('\n') ? text : text + '\n', 'utf8');
      scheduleMirror();
    }
    fs.rmSync(pendingPath(), { force: true });
  } catch { /* folder still unreachable: next pass retries */ }
}

function appendEvent(ev) {
  if (!enabled()) return;
  flushPending(); // older stranded events go first
  try {
    fs.mkdirSync(folder, { recursive: true });
    fs.appendFileSync(fileFor(station), JSON.stringify(ev) + '\n', 'utf8');
    scheduleMirror();
  } catch (e) {
    console.error('[retsync] write failed, queued for retry:', e.message);
    queuePending(ev);
  }
}

// a local create/edit: snapshot the row as it now stands
function emitRow(row, ts) {
  if (!enabled() || !row) return;
  appendEvent({ v: 1, op: 'put', gid: gidOf(row.id), ts: ts || Date.now(), actor: station, rec: snapOf(row) });
}
// an edit/delete of ANOTHER station's return: same events, their gid
function emitPutFor(gid, snap) {
  if (!enabled()) return;
  appendEvent({ v: 1, op: 'put', gid, ts: Date.now(), actor: station, rec: snap });
}
function emitDel(gid) {
  if (!enabled()) return;
  appendEvent({ v: 1, op: 'del', gid, ts: Date.now(), actor: station });
}

// first enable: the whole local history joins the folder so every other
// desktop sees this station's past, not just what happens from now on
function backfill() {
  if (!enabled()) return;
  try {
    if (fs.existsSync(fileFor(station))) return;
    const rows = db.listReturns(100000);
    const lines = rows.reverse().map(r => JSON.stringify({
      v: 1, op: 'put', gid: gidOf(r.id), ts: Date.parse(r.created_at) || Date.now(), actor: station, rec: snapOf(r),
    }));
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(fileFor(station), lines.length ? lines.join('\n') + '\n' : '', 'utf8');
  } catch (e) {
    console.error('[retsync] backfill failed:', e.message);
  }
}

// Self-healing (the cure the aux logs got on 2026-10-13, now for the
// returns log itself): any local return with no event at all in this
// station's own file is re-emitted with its original timestamp. Appends
// lost while the folder was offline reach the other desktops on the next
// pass instead of never — and a station whose file sat empty (the stock
// room, 2026-10-30) rebuilds it from its own SQLite without anyone
// touching files by hand.
let lastEnsure = 0;
function ensureOwnReturns() {
  if (!enabled()) return;
  try { if (!fs.existsSync(folder)) return; } catch { return; } // offline: don't dump history into the queue
  const seen = new Set();
  const collect = (fp) => {
    let text = '';
    try { text = fs.readFileSync(fp, 'utf8'); } catch { return; }
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      try { const ev = JSON.parse(line); if (ev && ev.gid) seen.add(ev.gid); } catch { /* torn line */ }
    }
  };
  collect(fileFor(station));
  collect(pendingPath()); // queued events count — no double emit
  for (const r of db.listReturns(100000)) {
    const gid = gidOf(r.id);
    if (seen.has(gid)) continue;
    appendEvent({ v: 1, op: 'put', gid, ts: Date.parse(r.created_at) || Date.now(), actor: station, rec: snapOf(r) });
  }
}

// read every station file; newest event per gid wins (actor name breaks
// exact-timestamp ties so every station folds to the same answer)
function fold() {
  const winners = new Map(); // gid -> event
  if (!enabled()) return winners;
  let names = [];
  try { names = fs.readdirSync(folder).filter(n => /^returns-.+\.jsonl$/i.test(n)); } catch { return winners; }
  for (const name of names) {
    let text = '';
    try { text = fs.readFileSync(path.join(folder, name), 'utf8'); } catch { continue; }
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      let ev = null;
      try { ev = JSON.parse(line); } catch { continue; } // half-synced tail line: next pass gets it
      if (!ev || !ev.gid || !ev.ts || (ev.op !== 'put' && ev.op !== 'del')) continue;
      const cur = winners.get(ev.gid);
      if (!cur || ev.ts > cur.ts || (ev.ts === cur.ts && String(ev.actor) > String(cur.actor))) winners.set(ev.gid, ev);
    }
  }
  return winners;
}

// remote edits/deletes of THIS station's rows land back in SQLite, so the
// local db (and the returns.csv it mirrors) always matches the fold
function applyToDb(winners, writeCsv) {
  let touched = false;
  for (const [gid, ev] of winners) {
    if (ownerOf(gid) !== station || ev.actor === station) continue;
    const localId = Number(String(gid).slice(station.length + 1));
    if (!Number.isInteger(localId)) continue;
    const row = db.getReturn(localId);
    if (ev.op === 'del') {
      if (row) { db.deleteReturn(localId); touched = true; }
      continue;
    }
    if (!row) continue; // deleted locally after their stale edit: fold view still shows the winner
    const s = ev.rec || {};
    const same = JSON.stringify(snapOf(row)) === JSON.stringify(snapOf({ ...s, id: localId, items: s.items || [] }));
    if (same) continue;
    db.saveReturn(localId, {
      orderNumber: s.order_number || '', createdAt: s.created_at || row.created_at,
      customer: s.customer || '', tracking: s.tracking || '',
      note: s.note || '', items: s.items || [], unmatched: !!s.unmatched,
      receivedBy: s.received_by || '',
    });
    touched = true;
  }
  if (touched && writeCsv) writeCsv();
}

// the merged log, in db.listReturns row shape plus sync metadata
function list() {
  const winners = fold();
  const rows = [];
  for (const [gid, ev] of winners) {
    if (ev.op !== 'put') continue;
    const s = ev.rec || {};
    rows.push({
      id: gid, gid,
      created_at: s.created_at || new Date(ev.ts).toISOString(),
      order_number: s.order_number || '', source: s.source || '',
      customer: s.customer || '', note: s.note || '',
      items: Array.isArray(s.items) ? s.items : [],
      unmatched: !!s.unmatched, tracking: s.tracking || '', received_by: s.received_by || '',
      _st: ownerOf(gid), _actor: ev.actor || ownerOf(gid), _ts: ev.ts,
    });
  }
  // db rows the fold has not caught up with yet (a write that raced the
  // read) still show — own data never blinks out of the log
  const seen = new Set(rows.map(r => r.gid));
  for (const r of db.listReturns(100000)) {
    const gid = gidOf(r.id);
    if (seen.has(gid)) continue;
    rows.push({ ...r, id: gid, gid, _st: station, _actor: station, _ts: Date.parse(r.created_at) || 0 });
  }
  rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || String(b.gid).localeCompare(String(a.gid)));
  return rows;
}

function getRec(gid) {
  const ev = fold().get(gid);
  if (!ev || ev.op !== 'put') return null;
  const s = ev.rec || {};
  return {
    id: gid, gid, created_at: s.created_at || new Date(ev.ts).toISOString(),
    order_number: s.order_number || '', source: s.source || '', customer: s.customer || '',
    note: s.note || '', items: Array.isArray(s.items) ? s.items : [],
    unmatched: !!s.unmatched, tracking: s.tracking || '', received_by: s.received_by || '',
  };
}

function status() {
  if (!enabled()) return { enabled: false };
  const stations = [];
  try {
    for (const name of fs.readdirSync(folder)) {
      const m = name.match(/^returns-(.+)\.jsonl$/i);
      if (!m) continue;
      let ts = 0;
      try { ts = fs.statSync(path.join(folder, name)).mtimeMs; } catch { /* listed is enough */ }
      stations.push({ name: m[1], lastTs: ts });
    }
  } catch { return { enabled: true, station, folder, folderOk: false, stations: [] }; }
  stations.sort((a, b) => (b.name === station) - (a.name === station) || b.lastTs - a.lastTs);
  return { enabled: true, station, folder, folderOk: true, stations };
}

// how many foreign changes landed since this station last looked — the
// "caught up while you were away" banner on the Returns page
function missedCount(winners) {
  let n = 0;
  let newest = lastSeenTs;
  for (const ev of winners.values()) {
    if (ev.actor !== station && ev.ts > lastSeenTs) n++;
    if (ev.ts > newest) newest = ev.ts;
  }
  return { missed: n, newest };
}
function markSeen(ts) {
  if (ts > lastSeenTs) { lastSeenTs = ts; saveState(); }
}

const foldSig = (winners) => {
  const sig = new Map();
  for (const [gid, ev] of winners) sig.set(gid, `${ev.ts}|${ev.actor}|${ev.op}`);
  return sig;
};

// the folder changed on disk (a peer's file synced in): re-fold, apply to
// the db, and tell the renderer exactly which returns moved
function rescan(writeCsv) {
  if (!enabled()) return;
  try { if (!fs.existsSync(folder)) return; } catch { return; } // drive offline: keep the last good view
  flushPending();
  if (Date.now() - lastEnsure > 5 * 60 * 1000) { lastEnsure = Date.now(); ensureOwnReturns(); }
  const winners = fold();
  applyToDb(winners, writeCsv);
  const changes = [];
  if (lastFoldSig) {
    for (const [gid, ev] of winners) {
      if (ev.actor === station) continue;
      const prev = lastFoldSig.get(gid);
      const now = `${ev.ts}|${ev.actor}|${ev.op}`;
      if (prev === now) continue;
      changes.push({ gid, op: ev.op, actor: ev.actor, kind: prev ? 'edit' : 'new' });
    }
  }
  lastFoldSig = foldSig(winners);
  const { newest } = missedCount(winners);
  markSeen(newest);
  writeMirror(winners);
  if (changes.length && onChange) onChange({ changes });
}

// The spreadsheet MIRROR (owner 2026-09-14: "can the drive just be like a
// spreadsheet?"): one merged returns-log.csv beside the sync files — the
// whole company log, every station, double-clickable in Drive / Excel /
// Google Sheets. Strictly derived and never read back: an edit made in
// the spreadsheet is overwritten on the next change; real edits go
// through the app, where stock moves and validation live.
const csvEsc = (v) => {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
let mirrorTimer = null;

function writeMirror(winners) {
  if (!enabled()) return;
  try {
    const lines = ['date,station,order_number,source,customer,tracking,sku,condition,target_sku,qty,price,received_by,last_edit_station,note,unmatched'];
    const puts = [...winners.entries()].filter(([, ev]) => ev.op === 'put');
    puts.sort((a, b) => String(a[1].rec?.created_at || '').localeCompare(String(b[1].rec?.created_at || '')));
    for (const [gid, ev] of puts) {
      const s = ev.rec || {};
      const its = (Array.isArray(s.items) && s.items.length) ? s.items : [{ sku: '', condition: '', targetSku: '', qty: '', price: null, note: '' }];
      for (const it of its) {
        lines.push([
          s.created_at || '', ownerOf(gid), s.order_number || '', s.source || '', s.customer || '', s.tracking || '',
          it.sku || '', it.condition || '', it.targetSku || '', it.qty ?? '',
          it.price != null ? it.price : '', s.received_by || '',
          ev.actor !== ownerOf(gid) ? ev.actor : '',
          it.note || s.note || '', s.unmatched ? 'yes' : '',
        ].map(csvEsc).join(','));
      }
    }
    const text = lines.join('\r\n');
    const fp = path.join(folder, 'returns-log.csv');
    // skip the write when nothing changed — every station regenerates this
    // file, and identical rewrites would only feed the sync service churn
    try { if (fs.readFileSync(fp, 'utf8') === text) return; } catch { /* first write */ }
    fs.writeFileSync(fp, text, 'utf8');
  } catch { /* the mirror is a convenience — the jsonl files are the truth */ }
}

// emits + folder ticks both land here; the debounce batches a burst of
// changes into one spreadsheet write
function scheduleMirror() {
  if (!enabled()) return;
  clearTimeout(mirrorTimer);
  mirrorTimer = setTimeout(() => writeMirror(fold()), 2000);
}

function stopWatch() {
  if (watcher) { try { watcher.close(); } catch { /* already gone */ } watcher = null; }
  clearTimeout(debounce);
  clearTimeout(mirrorTimer);
  clearTimeout(watchRetry);
}

function startWatch(writeCsv) {
  stopWatch();
  if (!enabled()) return;
  try {
    watcher = fs.watch(folder, { persistent: false }, () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => rescan(writeCsv), 1500);
    });
    // Windows kills a running watch with UNKNOWN when the sync folder
    // blips (cloud-drive rehydration, network drop) — unhandled, that
    // crashed the whole main process (owner's dialog 2026-09-21). Fold
    // the tent, wait, watch again; the rescan covers whatever we missed.
    watcher.on('error', (e) => {
      console.error('[retsync] watch error:', e.message);
      stopWatch();
      watchRetry = setTimeout(() => { startWatch(writeCsv); rescan(writeCsv); }, 30 * 1000);
    });
  } catch (e) {
    // the folder may simply not be mounted yet (Google Drive / OneDrive not
    // running): keep knocking every 30s — the moment it appears, the rescan
    // pulls what the peers wrote and flushes what this station queued
    console.error('[retsync] watch failed:', e.message);
    watchRetry = setTimeout(() => { startWatch(writeCsv); rescan(writeCsv); }, 30 * 1000);
  }
}

// boot + every settings change: (re)point at the folder, seed history,
// fold once for the catch-up count, then watch
function configure({ sync, database, userData, changed, writeCsv }) {
  db = database;
  userDataDir = userData;
  onChange = changed;
  stopWatch();
  folder = String((sync && sync.folder) || '').trim();
  station = saneStation((sync && sync.station) || '');
  if (!enabled()) { lastFoldSig = null; return { enabled: false, missed: 0 }; }
  loadState();
  let folderUp = false;
  try { folderUp = fs.existsSync(folder); } catch { folderUp = false; }
  if (!folderUp) {
    // booted before the cloud drive mounted: watch-retry below keeps
    // knocking; a null sig means the first real rescan rebuilds quietly
    // instead of toasting all of history as new
    lastFoldSig = null;
    startWatch(writeCsv);
    return { enabled: true, missed: 0 };
  }
  backfill();
  flushPending();
  lastEnsure = Date.now();
  ensureOwnReturns();
  const winners = fold();
  applyToDb(winners, writeCsv);
  lastFoldSig = foldSig(winners);
  const { missed, newest } = missedCount(winners);
  markSeen(newest);
  writeMirror(winners);
  startWatch(writeCsv);
  return { enabled: true, missed };
}

// Remove a station from the shared folder (owner 2026-09-15: stale or
// renamed desktops linger as chips forever). Deleting returns-<NAME>.jsonl
// drops that station's returns from every desktop's merged log — but its
// own local SQLite is untouched, so if that computer ever opens the app
// against this folder again under the same name, backfill() rebuilds the
// file and its history rejoins.
function removeStation(name) {
  const st = saneStation(name);
  if (!enabled()) return { ok: false, error: 'Shared returns sync is off.' };
  if (!st) return { ok: false, error: 'No station name given.' };
  if (st === station) return { ok: false, error: 'This is this desktop — turn sync off in Settings instead.' };
  try {
    fs.rmSync(fileFor(st), { force: true });
    lastFoldSig = null; // the next rescan/list refolds from scratch
    writeMirror(fold()); // the spreadsheet mirror follows immediately
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/* ---------- aux logs: other record types ride the same folder ---------- */
// WFS shipments (and whatever comes next) share the returns sync's contract:
// each station appends ONLY to its own <prefix>-<STATION>.jsonl, so the
// consumer sync service can never conflict; readers fold every station's
// file. Append-only records need no put/del machinery — a line IS the event.

function appendAux(prefix, event) {
  if (!enabled()) return false;
  try {
    fs.appendFileSync(path.join(folder, `${prefix}-${station}.jsonl`), JSON.stringify(event) + '\n');
    return true;
  } catch { return false; }
}

// one-time seed: history logged before sync was on joins the shared folder
// `events` may be a function: the rows are only gathered when the file is
// actually missing (a full-table read on every history open was most of
// the dialog's wait, owner 2026-10-08)
function auxBackfill(prefix, events) {
  if (!enabled()) return;
  const f = path.join(folder, `${prefix}-${station}.jsonl`);
  try {
    if (fs.existsSync(f)) return;
    const rows = typeof events === 'function' ? events() : events;
    if (!rows || !rows.length) return;
    fs.writeFileSync(f, rows.map(e => JSON.stringify(e)).join('\n') + '\n');
  } catch { /* best effort — the next open retries */ }
}

// Self-healing seed: a station's own aux file is rebuilt from its own rows
// whenever it holds fewer lines than the rows it should carry — an append
// that failed while the folder was unreachable, or marks made before sync
// was on, reach the other desktops on the next pass (owner 2026-10-13: a
// file of 600 marks did not show up on the other computers)
function auxEnsure(prefix, events) {
  if (!enabled()) return false;
  const f = path.join(folder, `${prefix}-${station}.jsonl`);
  try {
    const rows = typeof events === 'function' ? events() : events;
    if (!rows || !rows.length) return false;
    let lines = 0;
    try { const t = fs.readFileSync(f, 'utf8'); lines = t.split('\n').filter((l) => l.trim()).length; } catch { lines = 0; }
    if (lines >= rows.length) return false;
    fs.writeFileSync(f, rows.map(e => JSON.stringify(e)).join('\n') + '\n');
    return true;
  } catch { return false; }
}

// whether this station's own file for a prefix is in the folder (a publisher
// that keeps a "what I already wrote" list starts over when it is not)
function auxExists(prefix) {
  if (!enabled()) return false;
  try { return fs.existsSync(path.join(folder, `${prefix}-${station}.jsonl`)); } catch { return false; }
}

// Incremental read of the append-only aux files: `state` remembers how far
// each file was read, so a pass only parses what other stations appended
// since. A file that shrank (recreated) is read from the top again.
function readAuxNew(prefix, state) {
  if (!enabled()) return [];
  const out = [];
  state.files = state.files || {};
  try {
    for (const f of fs.readdirSync(folder)) {
      const m = f.match(new RegExp(`^${prefix}-([A-Z0-9-]+)\\.jsonl$`));
      if (!m) continue;
      const full = path.join(folder, f);
      let size = 0;
      try { size = fs.statSync(full).size; } catch { continue; }
      let from = state.files[f] || 0;
      if (size < from) from = 0;
      if (size === from) continue;
      let text = '';
      const fd = fs.openSync(full, 'r');
      try {
        const buf = Buffer.alloc(size - from);
        fs.readSync(fd, buf, 0, buf.length, from);
        text = buf.toString('utf8');
      } finally { fs.closeSync(fd); }
      // a line still being written lands next pass: only whole lines count
      const cut = text.lastIndexOf('\n');
      if (cut < 0) continue;
      for (const ln of text.slice(0, cut).split('\n')) {
        if (!ln.trim()) continue;
        try { out.push({ ...JSON.parse(ln), station: m[1] }); } catch { /* torn line */ }
      }
      state.files[f] = from + Buffer.byteLength(text.slice(0, cut + 1), 'utf8');
    }
  } catch { /* folder unreachable: the local view stands alone */ }
  return out;
}

// the aux files of a prefix in the shared folder, one per station, with
// their line counts (owner 2026-10-14: "why did it not save my marks" —
// the Import screen shows what each desktop has written)
function auxFiles(prefix) {
  if (!enabled()) return [];
  const out = [];
  try {
    for (const f of fs.readdirSync(folder)) {
      const m = f.match(new RegExp(`^${prefix}-([A-Z0-9-]+)\\.jsonl$`));
      if (!m) continue;
      const full = path.join(folder, f);
      let lines = 0; let bytes = 0; let mtime = 0; let readable = true;
      try { const st = fs.statSync(full); bytes = st.size; mtime = st.mtimeMs; } catch { readable = false; }
      try { lines = fs.readFileSync(full, 'utf8').split('\n').filter((l) => l.trim()).length; } catch { readable = false; }
      out.push({ file: f, station: m[1], own: m[1] === station, lines, bytes, mtime, readable });
    }
  } catch { /* folder unreachable */ }
  return out.sort((a, b) => (b.own - a.own) || b.mtime - a.mtime);
}

function readAux(prefix) {
  if (!enabled()) return [];
  const out = [];
  try {
    for (const f of fs.readdirSync(folder)) {
      const m = f.match(new RegExp(`^${prefix}-([A-Z0-9-]+)\\.jsonl$`));
      if (!m) continue;
      for (const ln of fs.readFileSync(path.join(folder, f), 'utf8').split('\n')) {
        if (!ln.trim()) continue;
        try { out.push({ ...JSON.parse(ln), station: m[1] }); } catch { /* torn line mid-sync */ }
      }
    }
  } catch { /* folder unreachable: the local view stands alone */ }
  return out;
}

// this computer's own file of a prefix: [] when it has none yet, null when it
// is there but can't be read (a cloud file while Google Drive isn't running)
function readOwnAux(prefix) {
  if (!enabled()) return null;
  const fp = path.join(folder, `${prefix}-${station}.jsonl`);
  try {
    if (!fs.readdirSync(folder).includes(path.basename(fp))) return [];
    return fs.readFileSync(fp, 'utf8').split('\n').filter(ln => ln.trim()).map((ln) => { try { return JSON.parse(ln); } catch { return {}; } });
  } catch { return null; }
}

module.exports = { readOwnAux, configure, enabled, stationName, gidOf, ownerOf, emitRow, emitPutFor, emitDel, list, getRec, status, rescan, removeStation, appendAux, auxBackfill, auxEnsure, auxExists, readAux, readAuxNew, auxFiles };
