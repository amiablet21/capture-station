'use strict';
/* Pricing shared between computers (owner 2026-12-15: "I want this pricing
   to be connected across computers ... any changes I make (like removing
   something from a list or changing a name ANYTHING should reflect in the
   hisotry", "make sure literally everything is sycned with other
   computers", "make sure there is no logical gaps").

   Every change is one event. A computer keeps its own events in
   pricing-share.jsonl in its data folder and appends them to
   prshare-<STATION>.jsonl in returns-sync; every computer folds its own
   journal and every station's file, oldest first, into one state. Events
   are small steps (add these SKUs, rename, set one commission), not whole
   copies, so two computers editing one list at once both land. The same
   events are the History: one line per step, seeds left out.

   Event: { u (unique), at (ISO), station, by, t, ...fields }
     t 'lnew'   id, name, skus, lockCb, cb, file?      a list made (or seeded)
       'lname'  id, name, was
       'ladd'   id, skus                                SKUs added
       'lrm'    id, skus                                SKUs taken out
       'llock'  id, on
       'lcb'    id, key, value, was                     a list's own commission
       'ldel'   id
       'fput'   id, name, rules, was?                   a named filter made or changed
       'fdel'   id
       'ov'     kind, key, value, was                   typed commission / ads / shipping
       'set'    key, value, was                         Pricing settings
       'breaks' breaks, file, count                     the commission-break file
       'view'   key, value, was                         rows / text / pictures / zoom
       'dput'   id, name, end, file, rows, count        a Walmart deal (Incentives) made or
                                                        changed; without rows it keeps its own
       'ddel'   id                                      a deal deleted
                (dput / ddel: written until v1.32.255, when deal files were
                taken out at the owner's ask; old ones are still folded and
                listed, and nothing reads state.deals now)
       CB Creation's drafts; d is the draft's id
       'cbnew'  d, name, rows                           a draft made (rows: a copy of another)
       'cbname' d, name     'cbgone' d                  renamed; deleted
       'cbput'  d, rows [{ sku, itemId?, before?, during?, cut? }]  lines added or changed (only the
                                                        fields given; null clears a price)
       'cbdel'  d, skus     'cbsort' d, skus            lines taken off; the lines' new order
     seed: true  marks what a computer had before sharing began: it joins
     the state at its own (old) time and never shows in History. */

const OV_KINDS = ['wm', 'ebayFee', 'ebayAd', 'temu', 'ship', 'margin'];
const up = (s) => String(s == null ? '' : s).trim().toUpperCase();
const ms = (e) => Date.parse(e && e.at || '') || 0;

function order(events) {
  const seen = new Set();
  const out = [];
  for (const e of events || []) {
    if (!e || !e.t) continue;
    const k = e.u || `${e.at}|${e.station}|${e.t}|${e.id || e.key || ''}|${JSON.stringify(e.value ?? e.skus ?? e.name ?? '')}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out.sort((a, b) => (ms(a) - ms(b)) || String(a.u || '').localeCompare(String(b.u || '')));
}

function fold(events) {
  const lists = new Map();
  const filters = new Map();
  const ov = {}; for (const k of OV_KINDS) ov[k] = {};
  const settings = {};
  const view = {};
  let breaks = null;
  const deals = new Map();
  // CB Creation: draft id -> { id, name, rows (in the order the lines were added) }
  const cbs = new Map();
  const cbGone = new Set();
  const cbDraft = (id) => {
    if (!id || cbGone.has(id)) return null; // a line typed on a draft someone deleted doesn't bring it back
    if (!cbs.has(id)) cbs.set(id, { id, name: 'Draft 1', rows: new Map() }); // the first draft is made by its first line
    return cbs.get(id);
  };
  const cbPut = (rows, list) => {
    for (const r of Array.isArray(list) ? list : []) {
      const k = up(r && r.sku);
      if (k) rows.set(k, { itemId: '', before: null, during: null, ...(rows.get(k) || {}), ...r });
    }
  };
  const gone = { lists: new Set(), filters: new Set() };
  for (const e of order(events)) {
    switch (e.t) {
      case 'lnew': {
        if (!e.id) break;
        // a seed never brings back a list someone deleted
        if (e.seed && gone.lists.has(e.id)) break;
        const old = lists.get(e.id);
        if (e.seed && old) break; // the list is already shared; its own steps hold
        gone.lists.delete(e.id);
        lists.set(e.id, { id: e.id, name: String(e.name || '').slice(0, 60), skus: [...new Set((e.skus || []).map(up).filter(Boolean))], lockCb: !!e.lockCb, cb: { ...(e.cb || {}) }, at: e.at, by: e.by || '', station: e.station || '' });
        break;
      }
      case 'lname': { const l = lists.get(e.id); if (l && e.name) { l.name = String(e.name).slice(0, 60); l.at = e.at; } break; }
      case 'ladd': { const l = lists.get(e.id); if (l) { const s = new Set(l.skus); for (const x of e.skus || []) if (up(x)) s.add(up(x)); l.skus = [...s]; l.at = e.at; } break; }
      case 'lrm': { const l = lists.get(e.id); if (l) { const rm = new Set((e.skus || []).map(up)); l.skus = l.skus.filter(x => !rm.has(x)); l.at = e.at; } break; }
      case 'llock': { const l = lists.get(e.id); if (l) { l.lockCb = !!e.on; l.at = e.at; } break; }
      case 'lcb': { const l = lists.get(e.id); if (l) { const k = up(e.key); if (e.value == null) delete l.cb[k]; else l.cb[k] = Number(e.value); l.at = e.at; } break; }
      case 'ldel': lists.delete(e.id); gone.lists.add(e.id); break;
      case 'fput': {
        if (!e.id || (e.seed && (gone.filters.has(e.id) || filters.has(e.id)))) break;
        gone.filters.delete(e.id);
        filters.set(e.id, { id: e.id, name: String(e.name || '').slice(0, 60), rules: Array.isArray(e.rules) ? e.rules : [] });
        break;
      }
      case 'fdel': filters.delete(e.id); gone.filters.add(e.id); break;
      case 'ov': {
        if (!OV_KINDS.includes(e.kind) || !up(e.key)) break;
        const k = up(e.key);
        if (e.seed && k in ov[e.kind]) break;
        if (e.value == null) delete ov[e.kind][k]; else ov[e.kind][k] = Number(e.value);
        break;
      }
      case 'set': {
        if (!e.key) break;
        if (e.seed && e.key in settings) break;
        if (e.value == null) delete settings[e.key]; else settings[e.key] = e.value;
        break;
      }
      case 'breaks': breaks = { breaks: Array.isArray(e.breaks) ? e.breaks : [], file: e.file || '', at: e.at }; break;
      case 'view': if (e.key && !(e.seed && e.key in view)) view[e.key] = e.value; break;
      case 'dput': {
        if (!e.id) break;
        const old = deals.get(e.id) || {};
        const rows = Array.isArray(e.rows) ? e.rows : (old.rows || []);
        deals.set(e.id, { id: e.id, name: String(e.name || old.name || 'Deal').slice(0, 60), end: e.end !== undefined ? (e.end || '') : (old.end || ''), file: e.file || old.file || '', rows, at: e.at, by: e.by || old.by || '', station: e.station || old.station || '' });
        break;
      }
      case 'ddel': deals.delete(e.id); break;
      case 'cbnew': { const d = cbDraft(e.d); if (d) { d.name = String(e.name || 'Draft').slice(0, 60); cbPut(d.rows, e.rows); } break; }
      case 'cbname': { const d = cbs.get(e.d); if (d && e.name) d.name = String(e.name).slice(0, 60); break; }
      case 'cbgone': cbs.delete(e.d); cbGone.add(e.d); break;
      case 'cbput': { const d = cbDraft(e.d); if (d) cbPut(d.rows, e.rows); break; }
      case 'cbdel': { const d = cbs.get(e.d); if (d) for (const x of e.skus || []) d.rows.delete(up(x)); break; }
      case 'cbsort': {
        // the order someone dragged the lines into; a line they had not seen yet stays at the end
        const d = cbs.get(e.d);
        if (!d) break;
        const old = d.rows;
        d.rows = new Map();
        for (const x of e.skus || []) if (old.has(up(x))) d.rows.set(up(x), old.get(up(x)));
        for (const [k, v] of old) if (!d.rows.has(k)) d.rows.set(k, v);
        break;
      }
      default: break;
    }
  }
  return {
    lists: [...lists.values()],
    filters: [...filters.values()],
    ov, settings, view, breaks,
    deals: [...deals.values()],
    cb: [...cbs.values()].map(d => ({ ...d, rows: [...d.rows.values()] })), cbGone: cbGone.size,
  };
}

// History lines, newest first. A list's name is the one it had then.
const SHIP_MK = { WM: 'Walmart', EBAY: 'eBay', TEMU: 'Temu' };
const OV_LABEL = { wm: 'Commission', ebayFee: 'eBay commission', ebayAd: 'eBay ads', temu: 'Temu commission', ship: 'Shipping', margin: 'Margin' };
const SET_LABEL = {
  wmPhone: 'Walmart commission, phones', wmTablet: 'Walmart commission, tablets', wmOther: 'Walmart commission, everything else',
  ebay: 'eBay commission', ebayAd: 'eBay ads', temu: 'Temu commission',
  shipPhone: 'Shipping, phones', shipTablet: 'Shipping, tablets', shipOther: 'Shipping, everything else',
  minMargin: 'Lowest margin', storeName: 'Walmart store name', marginRules: 'Margins',
};
const VIEW_LABEL = { rows: 'Rows', text: 'Text', pics: 'Pictures', nums: 'Numbers', zoom: 'Zoom' };
const VIEW_VAL = { compact: 'Compact', normal: 'Normal', roomy: 'Roomy', s: 'Small', m: 'Normal', l: 'Large', on: 'Show', off: 'Hide', bold: 'Bold', plain: 'Regular' };
const MANY = 12; // more SKUs than this in one step make one line

function history(events) {
  const names = new Map();
  const out = [];
  const money = (k, v) => (v == null || v === '' ? '' : k === 'ship' ? `$${Number(v).toFixed(2)}` : `${Number(v)}%`);
  const viewVal = (k, v) => (v == null ? '' : k === 'zoom' ? `${Math.round(Number(v) * 100)}%` : VIEW_VAL[v] || String(v));
  const setVal = (k, v) => (v == null || v === '' ? '' : Array.isArray(v) ? `${v.length} rule${v.length === 1 ? '' : 's'}` : k === 'storeName' ? String(v) : /^ship/.test(k) ? `$${Number(v).toFixed(2)}` : `${Number(v)}%`);
  for (const e of order(events)) {
    const base = { at: e.at, station: e.station || '', by: e.by || '' };
    const lname = names.get(e.id) || e.name || '';
    if (e.t === 'lnew') names.set(e.id, e.name || '');
    if (e.t === 'lname') names.set(e.id, e.name || '');
    if (e.t === 'fput') names.set(e.id, e.name || '');
    if (e.seed) continue;
    const L = (x) => out.push({ ...base, kind: 'lists', label: 'List', name: lname, ...x });
    switch (e.t) {
      case 'lnew': L({ name: e.name || '', sku: `${(e.skus || []).length} SKUs`, now: e.file ? `made from ${e.file}` : 'made' }); break;
      case 'lname': L({ name: e.name || '', was: e.was || '', now: e.name || '' }); break;
      case 'ladd': case 'lrm': {
        const xs = (e.skus || []).map(up).filter(Boolean);
        const word = e.t === 'ladd' ? 'added' : 'removed';
        if (xs.length > MANY) L({ sku: `${xs.length} SKUs`, now: word });
        else for (const s of xs) L({ sku: s, was: e.t === 'ladd' ? '' : 'in list', now: word });
        break;
      }
      case 'llock': L({ was: e.on ? 'Lock CB off' : 'Lock CB on', now: e.on ? 'Lock CB on' : 'Lock CB off' }); break;
      case 'lcb': out.push({ ...base, kind: 'commission', label: 'Commission', name: lname, listing: up(e.key), was: money('wm', e.was), now: e.value == null ? 'cleared' : money('wm', e.value) }); break;
      case 'ldel': L({ now: 'deleted' }); break;
      case 'fput': out.push({ ...base, kind: 'lists', label: 'Filter', name: e.name || '', was: e.was || '', now: e.was ? e.name || '' : e.changed ? 'rules changed' : 'made' }); break;
      case 'fdel': out.push({ ...base, kind: 'lists', label: 'Filter', name: lname, now: 'deleted' }); break;
      case 'ov': {
        const wmLine = e.kind === 'wm';
        // shipping for one marketplace: key SKU|EBAY
        const [sk, mk] = String(e.key || '').split('|');
        const ch = (e.kind === 'ship' || e.kind === 'margin') && mk ? SHIP_MK[up(mk)] || up(mk) : '';
        out.push({ ...base, kind: e.kind === 'ship' || e.kind === 'margin' ? 'settings' : 'commission', label: OV_LABEL[e.kind] || e.kind, ...(ch ? { name: ch } : {}), sku: wmLine ? (e.sku || '') : up(ch ? sk : e.key), listing: wmLine ? up(e.key) : '', was: money(e.kind, e.was), now: e.value == null ? 'cleared' : money(e.kind, e.value) });
        break;
      }
      case 'set': out.push({ ...base, kind: 'settings', label: 'Settings', name: SET_LABEL[e.key] || e.key, was: setVal(e.key, e.was), now: setVal(e.key, e.value) || 'cleared' }); break;
      case 'breaks': out.push({ ...base, kind: 'settings', label: 'Commission breaks', now: `${e.count ?? (e.breaks || []).length} breaks${e.file ? ` from ${e.file}` : ''}` }); break;
      case 'dput': out.push({ ...base, kind: 'settings', label: 'Deal', name: e.name || '', now: Array.isArray(e.rows) ? `${e.rows.length} items${e.file ? ` from ${e.file}` : ''}${e.end ? `, ends ${e.end}` : ''}` : `ends ${e.end || 'not set'}` }); break;
      case 'ddel': out.push({ ...base, kind: 'settings', label: 'Deal', name: e.name || '', now: 'deleted' }); break;
      case 'view': out.push({ ...base, kind: 'settings', label: 'View', name: VIEW_LABEL[e.key] || e.key, was: viewVal(e.key, e.was), now: viewVal(e.key, e.value) }); break;
      default: break;
    }
  }
  return out.reverse();
}

// Pricing history (owner 2026-12-16: "I just want it to be pricing"): only
// the commissions, eBay ads and shipping typed on the Pricing tab and a
// list's locked CBs, as numbers; lists, filters, settings and view are left out.
// CB Creation's drafts are in it too (owner 2026-12-22: "It can be reflected
// in the pricing history the same as everythuing"): cbSteps
const OV_FIELD = { wm: 'commission', ebayFee: 'commission', ebayAd: 'ads', temu: 'commission', ship: 'shipping', margin: 'margin' };
const OV_WHERE = { wm: 'walmart', ebayFee: 'ebay', ebayAd: 'ebay', temu: 'temu' };
const MK_WHERE = { WM: 'walmart', EBAY: 'ebay', TEMU: 'temu' };
// one CB Creation step as History lines. drafts: id -> { name, rows }, kept as
// the steps go by, for the draft's name and what a value was. Left out: a new
// order of the lines, an item ID filled in where there was none, and a Before
// cleared only because During was typed (the next Before shows what it was).
function cbSteps(drafts, gone, e) {
  if (!e.d || gone.has(e.d)) return [];
  let d = drafts.get(e.d);
  const line = (field, x) => ({ field, unit: 'text', where: 'walmart', sku: '', listing: '', was: null, now: '', note: d ? d.name : '', ...x });
  // more SKUs than MANY in one step (an import) are one line; find is what the SKU search reads
  const lines = (field, list) => (list.length > MANY ? [line(field, { sku: `${list.length} SKUs`, find: list.map(x => x.listing).join(' ') })] : list.map(x => line(field, x)));
  if (e.t === 'cbname') {
    if (!d || !e.name || e.name === d.name) return [];
    const was = d.name;
    d.name = String(e.name).slice(0, 60);
    return [line('cbDraft', { was, now: d.name, note: 'renamed' })];
  }
  if (e.t === 'cbgone') {
    gone.add(e.d); drafts.delete(e.d);
    return d ? [line('cbDraft', { was: d.name, note: 'deleted' })] : [];
  }
  if (e.t === 'cbdel') {
    const out = (d ? e.skus || [] : []).map(up).filter(k => d.rows.delete(k));
    return lines('cbDel', out.map(k => ({ listing: k })));
  }
  if (e.t !== 'cbnew' && e.t !== 'cbput') return [];
  if (!d) { d = { name: 'Draft 1', rows: new Map() }; drafts.set(e.d, d); }
  const rows = (Array.isArray(e.rows) ? e.rows : []).filter(r => up(r && r.sku));
  if (e.t === 'cbnew') {
    d.name = String(e.name || 'Draft').slice(0, 60);
    for (const r of rows) d.rows.set(up(r.sku), { ...r });
    return [line('cbDraft', { sku: rows.length ? `${rows.length} SKU${rows.length === 1 ? '' : 's'}` : '', now: d.name, note: 'made', find: rows.map(r => up(r.sku)).join(' ') })];
  }
  const got = { cbAdd: [], cbBefore: [], cbDuring: [], cbCut: [], cbItem: [] };
  const val = (v) => (v == null || v === '' ? null : v);
  for (const r of rows) {
    const k = up(r.sku), o = d.rows.get(k);
    if (!o) { d.rows.set(k, { ...r }); got.cbAdd.push({ listing: k }); continue; }
    const usual = require('./cbsheet.js').rate(k);
    const moved = 'during' in r && val(r.during) !== val(o.during);
    if (moved) got.cbDuring.push({ listing: k, unit: '$', was: val(o.during), now: val(r.during) });
    if ('before' in r) {
      if (moved && val(r.before) == null) { if (val(o.before) != null) o.had = o.before; } else {
        const was = val(o.before) ?? val(o.had);
        if (val(r.before) !== was) got.cbBefore.push({ listing: k, unit: '$', was, now: val(r.before) });
        delete o.had;
      }
    }
    if ('cut' in r && (r.cut ?? usual) !== (o.cut ?? usual)) got.cbCut.push({ listing: k, unit: '%', was: o.cut ?? usual, now: r.cut ?? usual });
    if ('itemId' in r && val(o.itemId) && val(r.itemId) !== val(o.itemId)) got.cbItem.push({ listing: k, was: o.itemId, now: val(r.itemId) });
    Object.assign(o, r);
  }
  return Object.entries(got).flatMap(([f, list]) => lines(f, list));
}
function priceSteps(events) {
  const names = new Map();
  const drafts = new Map(), gone = new Set();
  const out = [];
  const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  for (const e of order(events)) {
    if (e.t === 'lnew' || e.t === 'lname') names.set(e.id, e.name || '');
    if (e.seed) continue;
    const base = { at: e.at, station: e.station || '', by: e.by || '' };
    if (e.t === 'ov' && OV_FIELD[e.kind]) {
      const [sk, mk] = String(e.key || '').split('|');
      const ship = e.kind === 'ship', byMk = ship || e.kind === 'margin';
      out.push({ ...base, field: OV_FIELD[e.kind], unit: ship ? '$' : '%', where: byMk ? MK_WHERE[up(mk)] || '' : OV_WHERE[e.kind],
        sku: e.kind === 'wm' ? up(e.sku) : up(byMk ? sk : e.key), listing: e.kind === 'wm' ? up(e.key) : '', was: num(e.was), now: num(e.value) });
    } else if (e.t === 'lcb') {
      out.push({ ...base, field: 'commission', unit: '%', where: 'walmart', sku: '', listing: up(e.key), note: `locked to ${names.get(e.id) || 'a list'}`, was: num(e.was), now: num(e.value) });
    } else if (String(e.t).startsWith('cb')) for (const x of cbSteps(drafts, gone, e)) out.push({ ...base, ...x });
  }
  return out.reverse();
}

// a list saved from the list window, as steps against the list as it stands
function listSteps(old, next) {
  if (!old) return [{ t: 'lnew', id: next.id, name: next.name, skus: next.skus, lockCb: !!next.lockCb, cb: next.cb || {}, file: next.file || undefined }];
  const steps = [];
  if (next.name !== old.name) steps.push({ t: 'lname', id: old.id, name: next.name, was: old.name });
  const had = new Set(old.skus), has = new Set(next.skus);
  const add = next.skus.filter(x => !had.has(x)), rm = old.skus.filter(x => !has.has(x));
  if (add.length) steps.push({ t: 'ladd', id: old.id, skus: add });
  if (rm.length) steps.push({ t: 'lrm', id: old.id, skus: rm });
  if (!!next.lockCb !== !!old.lockCb) steps.push({ t: 'llock', id: old.id, on: !!next.lockCb });
  return steps;
}

// named filters saved from the page, as steps against the shared ones
function filterSteps(oldList, nextList) {
  const old = new Map((oldList || []).map(f => [f.id, f]));
  const steps = [];
  for (const f of nextList || []) {
    if (!f || !f.id) continue;
    const o = old.get(f.id);
    if (!o) steps.push({ t: 'fput', id: f.id, name: f.name, rules: f.rules });
    else if (o.name !== f.name || JSON.stringify(o.rules) !== JSON.stringify(f.rules)) steps.push({ t: 'fput', id: f.id, name: f.name, rules: f.rules, ...(o.name !== f.name ? { was: o.name } : { changed: true }) });
    old.delete(f.id);
  }
  for (const id of old.keys()) steps.push({ t: 'fdel', id });
  return steps;
}

module.exports = { fold, history, priceSteps, order, listSteps, filterSteps, OV_KINDS };
