'use strict';
// Where each shipped parcel is (owner 2026-12-09: Orders › History shows
// "how each of these orders are being delivered", approved mockup
// variants/orders-history-tracking.html, look 2: a small bar and a word under
// the tracking number). UPS numbers are read from UPS's Track API with the
// first UPS account set up under Settings › Shipping (always the live host:
// tracking is read-only and UPS's test host knows no real parcels). FedEx and
// USPS have no connection yet, so their lines show the number alone.
//
// Answers come from a cache kept in the data folder (tracking-status.json).
// A parcel is asked again only when its answer is over two hours old, never
// once delivered, and not after 30 days. One request at a time, so a long
// range cannot hit UPS's rate limit; each answer goes to the window as it
// lands.

const fs = require('node:fs');

const STALE_MS = 2 * 3600 * 1000;
const GIVE_UP_MS = 30 * 86400 * 1000;
const GAP_MS = 250;

// UPS numbers start 1Z; everything else is left to the row's own carrier word
function carrierOf(tracking, carrier) {
  const t = String(tracking || '').trim().toUpperCase();
  if (/^1Z[0-9A-Z]{16}$/.test(t)) return 'ups';
  const c = String(carrier || '').toLowerCase();
  if (/ups/.test(c)) return 'ups';
  if (/fedex|fed ex/.test(c)) return 'fedex';
  if (/usps|postal/.test(c)) return 'usps';
  return '';
}

const ymd = (s) => {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(s || ''));
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
};
const hms = (s) => {
  const m = /^(\d{2})(\d{2})/.exec(String(s || '').padStart(6, '0'));
  return m ? `${m[1]}:${m[2]}` : '';
};

// UPS's answer -> { stage 0..4, kind, text, eta, deliveredAt, where }
// stage: 0 label made, 1 picked up, 2 on the way, 3 out for delivery, 4 delivered
// kind: label | go | late | bad | done
function parseUps(body) {
  const sh = body && body.trackResponse && Array.isArray(body.trackResponse.shipment) ? body.trackResponse.shipment[0] : null;
  if (sh && Array.isArray(sh.warnings) && sh.warnings.length && !(sh.package && sh.package.length)) {
    return { notFound: true, text: String(sh.warnings[0].message || 'UPS has no record of this number yet') };
  }
  const pkg = sh && Array.isArray(sh.package) ? sh.package[0] : null;
  if (!pkg) return { notFound: true, text: 'UPS has no record of this number yet' };
  const acts = Array.isArray(pkg.activity) ? pkg.activity : [];
  const cur = pkg.currentStatus || (acts[0] && acts[0].status) || {};
  const type = String(cur.type || '').toUpperCase();
  const desc = String(cur.description || cur.simplifiedTextDescription || '').trim();
  const dates = Array.isArray(pkg.deliveryDate) ? pkg.deliveryDate : [];
  const dateOf = (t) => ymd((dates.find(d => d.type === t) || {}).date);
  const del = dateOf('DEL');
  const resched = dateOf('RDD');
  const sched = dateOf('SDD');
  const a0 = acts[0] || {};
  const addr = (a0.location && a0.location.address) || {};
  const city = String(addr.city || '').toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase());
  const where = [city, String(addr.stateProvince || '').toUpperCase()].filter(Boolean).join(', ');
  // scans that are more than the label being made
  const moved = acts.filter(a => String((a.status || {}).type || '').toUpperCase() !== 'M').length;
  const out = { where, eta: resched || sched, statusText: desc };
  if (type === 'D' || del) {
    const t = pkg.deliveryTime && pkg.deliveryTime.type === 'DEL' ? hms(pkg.deliveryTime.endTime) : '';
    return { ...out, stage: 4, kind: 'done', deliveredAt: `${del || ymd(a0.date)}${t ? ` ${t}` : ''}`, eta: '' };
  }
  const stage = /out for delivery/i.test(desc) ? 3 : type === 'M' || moved === 0 ? 0 : moved === 1 || type === 'P' ? 1 : 2;
  if (type === 'X' || type === 'RS' || /return(ed|ing) to (the )?sender|returned to shipper/i.test(desc)) {
    return { ...out, stage: Math.max(stage, 1), kind: 'bad', problem: String(cur.simplifiedTextDescription || desc || 'Problem') };
  }
  if (resched && sched && resched > sched) return { ...out, stage, kind: 'late' };
  return { ...out, stage, kind: stage === 0 ? 'label' : 'go' };
}

class Tracker {
  // upsClient(): a UpsClient for the first account set up, or null
  // send(updates): hands answers to the window
  constructor({ file, upsClient, send, now = () => Date.now() }) {
    this.file = file;
    this.upsClient = upsClient;
    this.send = send;
    this.now = now;
    this.cache = {};
    this.queue = [];
    this.queued = new Set();
    this.running = false;
    try { this.cache = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { this.cache = {}; }
  }

  save() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      try { fs.writeFileSync(this.file, JSON.stringify(this.cache)); } catch { /* the next answer saves again */ }
    }, 1000);
  }

  // list: [{ tracking, carrier }] -> { [tracking]: answer } from the cache;
  // the ones due another look are queued behind it
  get(list) {
    const out = {};
    const now = this.now();
    for (const it of Array.isArray(list) ? list : []) {
      const t = String((it && it.tracking) || '').trim().toUpperCase();
      if (!t) continue;
      const carrier = carrierOf(t, it.carrier);
      let c = this.cache[t];
      if (!c) c = this.cache[t] = { carrier, firstSeen: now };
      if (c.checkedAt || c.unsupported) out[t] = c;
      if (carrier !== 'ups') { if (!c.unsupported) { c.unsupported = true; out[t] = c; } continue; }
      if (c.kind === 'done') continue;
      if (now - (c.firstSeen || now) > GIVE_UP_MS && c.checkedAt) continue;
      if (c.checkedAt && now - c.checkedAt < STALE_MS) continue;
      if (!this.queued.has(t)) { this.queued.add(t); this.queue.push(t); }
    }
    this.run();
    return out;
  }

  async run() {
    if (this.running) return;
    this.running = true;
    try {
      while (this.queue.length) {
        const client = this.upsClient();
        if (!client) { this.queue = []; this.queued.clear(); break; }
        // newest asked first: the rows on screen were asked for last
        const t = this.queue.pop();
        this.queued.delete(t);
        const c = this.cache[t] || (this.cache[t] = { carrier: 'ups', firstSeen: this.now() });
        try {
          const body = await client.call('GET', `/track/v1/details/${encodeURIComponent(t)}?locale=en_US&returnSignature=false&returnMilestones=false&returnPOD=false`);
          const p = parseUps(body);
          for (const k of ['stage', 'kind', 'eta', 'deliveredAt', 'where', 'problem', 'statusText', 'notFound', 'text', 'error']) delete c[k];
          Object.assign(c, p, { checkedAt: this.now() });
        } catch (e) {
          // "no record yet" comes back as an error from UPS too
          const msg = String((e && e.message) || e);
          if (/not found|no (tracking )?information|invalid inquiry|151018|151044/i.test(msg)) {
            for (const k of ['stage', 'kind', 'error']) delete c[k];
            Object.assign(c, { notFound: true, text: 'UPS has no record of this number yet', checkedAt: this.now() });
          } else {
            c.error = msg;
            c.checkedAt = this.now();
          }
        }
        this.save();
        this.send({ [t]: c });
        await new Promise(r => setTimeout(r, GAP_MS));
      }
    } finally {
      this.running = false;
    }
  }
}

module.exports = { Tracker, parseUps, carrierOf, STALE_MS };
