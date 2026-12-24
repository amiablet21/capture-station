'use strict';
// Ship › Manifest, its Manifest and Returns tabs (owner 2026-12-23): the
// Package Manifest app inside DWS Stock, laid out as the original (owner
// 2026-12-24: "i want the manifest to look like the original in terms of its
// structure"). Tracking numbers are scanned into a list, checked for doubles,
// printed for the driver to sign and emailed through the owner's Make.com
// webhook. The webhook's address and password live in Settings, never in this
// code: the repository is public. The lists stay on this computer
// (manifest.json in the data folder).

const fs = require('node:fs');
const path = require('node:path');

const LISTS = ['pickup', 'returns'];

const text = (v, n = 200) => String(v == null ? '' : v).trim().slice(0, n);
const key = (v) => text(v).toUpperCase();
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// A FedEx label's barcode is a long number ending in the 12-digit tracking
// number: 34 digits, or a Ground "96…" one of another length.
function normalize(raw) {
  const v = text(raw);
  return /^\d+$/.test(v) && (v.length === 34 || (v.startsWith('96') && v.length > 15)) ? v.slice(-12) : v;
}

// values on more than one line, with each copy's line number
function duplicates(rows, value = (r) => r.t) {
  const by = new Map();
  rows.forEach((r, i) => {
    const k = key(value(r));
    if (!k) return;
    if (!by.has(k)) by.set(k, { value: text(value(r)), rows: [] });
    by.get(k).rows.push({ ...r, line: i + 1 });
  });
  return [...by.values()].filter(g => g.rows.length > 1);
}

/* ---------- which order a tracking number belongs to ---------- */

// Every place a tracking number is known from, laid over each other: the
// first source that knows a field wins. Each source row is
// { tracking, order, items: [{ sku, qty }], dropship }.
function index(rows) {
  const by = new Map();
  for (const r of rows) {
    const k = key(r.tracking);
    if (!k) continue;
    const e = by.get(k) || { tracking: text(r.tracking), order: '', items: [], dropship: false };
    e.order = e.order || text(r.order);
    if (!e.items.length) e.items = (r.items || []).filter(i => i && i.sku).map(i => ({ sku: text(i.sku), qty: Number(i.qty) || 1 }));
    e.dropship = e.dropship || !!r.dropship;
    by.set(k, e);
  }
  return by;
}

const skuText = (items) => (items || []).map(i => (i.qty > 1 ? `${i.sku} × ${i.qty}` : i.sku)).join(' + ');

// the one order whose tracking number ends in these digits; two orders is no
// answer, and says so
function byLast4(idx, last4) {
  const end = key(last4);
  if (end.length < 4) return { count: 0 };
  const hits = [...idx.entries()].filter(([k, e]) => k.endsWith(end) && e.items.length);
  const orders = new Set(hits.map(([, e]) => e.order || e.tracking));
  // of several, the ones the supplier ships are the likely ones here
  const ds = hits.filter(([, e]) => e.dropship);
  const pick = orders.size === 1 ? hits[0] : new Set(ds.map(([, e]) => e.order)).size === 1 ? ds[0] : null;
  return pick ? { count: 1, items: pick[1].items, order: pick[1].order } : { count: orders.size };
}

/* ---------- the lists ---------- */

function create(dir) {
  const file = path.join(dir, 'manifest.json');
  let data = null;
  const load = () => {
    if (data) return data;
    data = { lists: { pickup: [], returns: [] }, scanned: { pickup: 0, returns: 0 }, next: 1 };
    // a file that can't be read is an error, never an empty list to save over
    if (fs.existsSync(file)) {
      let d;
      try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { data = null; throw new Error(`manifest.json can't be read: ${e.message}`); }
      for (const l of LISTS) {
        if (Array.isArray(d.lists && d.lists[l])) data.lists[l] = d.lists[l];
        data.scanned[l] = d.scanned ? Number(d.scanned[l]) || 0 : data.lists[l].length;
      }
      data.next = Number(d.next) || 1;
    }
    return data;
  };
  const save = () => {
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(data));
    fs.renameSync(`${file}.tmp`, file);
  };
  const listOf = (l) => { if (!LISTS.includes(l)) throw new Error('No such list.'); return load().lists[l]; };
  return {
    file,
    // a line kept from v1.32.319 has no tick of its own: it was scanned
    rows: (l) => listOf(l).map(r => ({ ...r, on: r.on !== false })),
    scanned: (l) => { listOf(l); return data.scanned[l]; }, // since the list was last cleared
    add(l, values) {
      const rows = listOf(l);
      const at = new Date().toISOString();
      const added = values.map(normalize).filter(Boolean).slice(0, 5000).map(t => ({ id: data.next++, t, at, note: '', on: true }));
      rows.push(...added);
      data.scanned[l] += added.length;
      save();
      return added.length;
    },
    // + Add Row: an empty line to type in, not scanned
    blank(l) { listOf(l).push({ id: data.next++, t: '', at: '', note: '', on: false }); save(); },
    set(l, id, { t, note, on }) {
      const r = listOf(l).find(x => x.id === id);
      if (!r) return;
      if (t !== undefined) r.t = text(t);
      if (note !== undefined) r.note = text(note);
      if (on !== undefined) r.on = !!on;
      save();
    },
    remove(l, ids) { data.lists[l] = listOf(l).filter(r => !ids.includes(r.id)); save(); },
    clear(l) { listOf(l); data.lists[l] = []; data.scanned[l] = 0; save(); },
  };
}

/* ---------- the email ---------- */

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const clock = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
const emails = (s) => String(s || '').split(/[\s,;]+/).filter(Boolean);
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

// what Make.com gets: Package Manifest 1.3.7's own message, field for field,
// so the scenario behind the webhook needs no change
function payload({ kind, rows, carrier: who, business, settings, date, time }) {
  const ret = kind === 'returns';
  const body = rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.t)}</td><td>${esc(clock(r.at)) || '—'}</td></tr>`).join('');
  return {
    app_token: settings.token || '',
    doc_type: ret ? 'return' : 'manifest',
    date,
    time,
    carrier: who,
    business_name: business.name,
    to_email: text(settings.toEmail),
    cc_emails: emails(settings.ccEmails),
    total_packages: rows.length,
    tracking_numbers: rows.map(r => ({ tracking: r.t, [ret ? 'time_received' : 'time_scanned']: clock(r.at) })),
    tracking_table_html: `<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-family:Arial;font-size:13px;"><thead><tr style="background:#f0f0f0;"><th>#</th><th>Tracking Number</th><th>${ret ? 'Time Received' : 'Time Scanned'}</th></tr></thead><tbody>${body}</tbody></table>`,
  };
}

// '' = ready to send, else what is missing
function emailMissing(s) {
  if (!text(s && s.webhookUrl, 500)) return 'The email webhook is not set (the gear on the Manifest page).';
  if (!/^https:\/\//i.test(text(s.webhookUrl, 500))) return 'The email webhook must start with https:// (the gear on the Manifest page).';
  if (!isEmail(text(s.toEmail))) return 'No email address to send to (the gear on the Manifest page).';
  const bad = emails(s.ccEmails).find(e => !isEmail(e));
  return bad ? `The CC address ${bad} is not an email address (the gear on the Manifest page).` : '';
}

async function send(settings, body) {
  let res;
  try {
    res = await fetch(text(settings.webhookUrl, 500), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(settings.token ? { 'X-Manifest-Token': settings.token } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch (e) {
    throw new Error(e.name === 'TimeoutError' ? 'the webhook did not answer' : 'the webhook could not be reached');
  }
  if (!res.ok) throw new Error(`the webhook answered ${res.status}`);
}

/* ---------- on paper ---------- */

const page = (title, margin, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
* { margin: 0; padding: 0; box-sizing: border-box; } body { font: 9pt Arial, Helvetica, sans-serif; color: #000; background: #fff; }
@page { size: letter portrait; margin: ${margin}; } table { width: 100%; border-collapse: collapse; } tr { break-inside: avoid; }
.g th { border: 1px solid #888; background: #ddd; padding: 3px 7px; font-size: 7.5pt; text-align: left; } .g td { border: 1px solid #bbb; padding: 2px 7px; font-size: 8.5pt; } .g tr:nth-child(even) td { background: #f7f7f7; }
.g .n { width: 32px; text-align: center; color: #555; } .m { font-family: monospace; } .t { border-top: 1px solid #aaa; padding-top: 3px; margin: 5px 0 7px; font-size: 8pt; font-weight: bold; }
.l { font-size: 7pt; text-transform: uppercase; color: #444; margin-bottom: 2px; } .r { border-bottom: 1px solid #000; height: 24px; } .s { break-inside: avoid; } .s td { width: 50%; padding: 0 16px 8px 0; }
</style></head><body>${body}</body></html>`;

// the driver's sheet, as Package Manifest prints it. Notes typed on the page
// print in place of the two empty lines.
function manifestHtml({ carrier: who, business, rows, date, time, notes }) {
  const c = esc(who);
  const head = [['Business Name', `<b>${esc(business.name)}</b>`, 28], ['Business Address', esc(business.address), 42], ['Date', esc(date), 15], ['Time', esc(time), 15]];
  const line = (l) => `<td><div class="l">${l}</div><div class="r"></div></td>`;
  return page(`${who} Pickup Manifest`, '0.45in 0.5in', `
<div style="border-bottom:2px solid #000;padding-bottom:5px;margin-bottom:6px"><div style="text-align:center;font-size:14pt;font-weight:bold;margin-bottom:4px">${c} Pickup Manifest</div>
<table style="font-size:8.5pt"><tr>${head.map(h => `<td style="width:${h[2]}%;padding-right:10px;vertical-align:top"><div class="l">${h[0]}</div>${h[1]}</td>`).join('')}</tr></table></div>
<table class="g"><thead><tr><th class="n">#</th><th>Tracking Number</th><th>Description</th><th style="width:55px;text-align:center">Scanned</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="n">${i + 1}</td><td class="m">${esc(r.t)}</td><td>${esc(r.note || r.sku)}</td><td style="text-align:center">${r.on ? '&#9745;' : '&#9744;'}</td></tr>`).join('')}</tbody></table>
<div class="t">Total: ${rows.length} package${rows.length === 1 ? '' : 's'}</div>
<div class="s" style="border-top:1px solid #000;padding-top:5px"><p style="font-size:7.5pt;font-style:italic;margin-bottom:6px">By signing below, the ${c} driver confirms that all packages listed above were physically collected and scanned at time of pickup.</p>
<table><tr>${line('Driver Name (Print)')}${line('Driver Employee / Badge ID')}</tr><tr>${line('Driver Signature')}${line('Received By (Staff)')}</tr></table>
<div class="l" style="border-top:1px solid #999;padding-top:4px"><b>Notes / Discrepancies</b></div>${text(notes) ? `<div style="font-size:8.5pt;white-space:pre-wrap;margin-bottom:6px">${esc(text(notes, 4000))}</div>` : '<div class="r" style="border-color:#aaa"></div><div class="r" style="border-color:#aaa;margin-bottom:6px"></div>'}
<div style="border-top:1px solid #000;padding-top:3px;font-size:7.5pt;color:#444">Copy 1: Shipper — Copy 2: Driver</div></div>`);
}

// a serial scan: the title, the columns and the lines, nothing else
function sheetHtml({ title, headers, rows }) {
  return page(title, '0.5in', `<div style="font-size:13pt;font-weight:bold;margin-bottom:6px">${esc(title)}</div>
<table class="g"><thead><tr><th class="n">#</th>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><td class="n">${i + 1}</td>${headers.map((_, c) => `<td class="m" style="font-size:9.5pt">${esc(r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table>
<div class="t">Total: ${rows.length}</div>`);
}

module.exports = { create, normalize, duplicates, index, skuText, byLast4, today: (now = new Date()) => ({ date: ymd(now), time: hm(now) }), payload, emailMissing, send, manifestHtml, sheetHtml };
