'use strict';
// HubX (wholesale supplier) stock, read only (owner 2026-12-12: "for hubx
// inventory, I just want to see the stock, that is all", plus the search
// bar). HubX's Customer API: client credentials -> a JWT from the auth
// server, then GET /api/Products page by page (100 a page). Nothing here
// places, changes or cancels an order.
// Docs: hubxteam.atlassian.net/wiki/spaces/HDP. The sandbox hosts stand in
// for the live ones until HubX turns live access on (Settings › HubX › Live).
// HubX answers 429 after ~60 quick calls, so pages are read one at a time
// with a short pause, and a 429 waits and tries the same page again.

const HOSTS = {
  live: { api: 'https://customer.hubx.com', auth: 'https://authserver.hubx.com' },
  sandbox: { api: 'https://hubx-customerapi-staging.azurewebsites.net', auth: 'https://hubx-authenticationapi-dev.azurewebsites.net' },
};

const PAGE_SIZE = 100;
const PAUSE_MS = 400;
const MAX_429 = 8;

class HubxError extends Error {}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

class HubxClient {
  constructor({ clientId, clientSecret, live } = {}) {
    if (!clientId || !clientSecret) throw new HubxError('Add the HubX client ID and secret under Settings › HubX.');
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.hosts = live ? HOSTS.live : HOSTS.sandbox;
    this._token = null;
    this._exp = 0;
  }

  async token() {
    if (this._token && Date.now() < this._exp) return this._token;
    const res = await fetch(`${this.hosts.auth}/connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'client_credentials', client_id: this.clientId, client_secret: this.clientSecret }),
      signal: AbortSignal.timeout(30000),
    });
    let body = null;
    try { body = await res.json(); } catch { /* not JSON */ }
    if (!res.ok || !body || !body.access_token) {
      const why = body && (body.error_description || body.error);
      throw new HubxError(why ? `HubX refused the sign-in: ${why}` : `HubX sign-in answered ${res.status}`);
    }
    this._token = body.access_token;
    // a minute's margin; HubX tokens last a day
    this._exp = Date.now() + Math.max(60, (Number(body.expires_in) || 3600) - 60) * 1000;
    return this._token;
  }

  async page(n) {
    for (let tries = 0; ; tries++) {
      const t = await this.token();
      const url = `${this.hosts.api}/api/Products?PageNumber=${n}&PageSize=${PAGE_SIZE}&OnlyActive=true`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
      if (res.status === 429 && tries < MAX_429) {
        const ra = Number(res.headers.get('retry-after'));
        await sleep((ra > 0 ? ra : 10) * 1000);
        continue;
      }
      if (res.status === 401 && tries === 0) { this._token = null; continue; }
      if (!res.ok) throw new HubxError(`HubX answered ${res.status} on page ${n}`);
      return res.json();
    }
  }

  // every active item, one page after another; onProgress(read, total)
  async allProducts(onProgress) {
    const first = await this.page(1);
    const pag = (first && first.pagination) || {};
    const pages = Math.max(1, Number(pag.totalPages) || 1);
    const out = [...((first && first.products) || [])];
    if (onProgress) onProgress(out.length, Number(pag.totalCount) || out.length);
    for (let n = 2; n <= pages; n++) {
      await sleep(PAUSE_MS);
      const p = await this.page(n);
      out.push(...((p && p.products) || []));
      if (onProgress) onProgress(out.length, Number(pag.totalCount) || out.length);
    }
    return out;
  }
}

// one HubX product as the tab shows it
// the attributes the row itself shows; every other one HubX sends goes in `attrs`
const SHOWN = new Set(['Condition', 'Packaging', 'Warranty', 'Price Drop', 'Just Launched', "Today's Deals"]);
const txt = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

function slim(p) {
  const attr = {};
  for (const a of (p && p.attributes) || []) if (a && a.name) attr[a.name] = a.value || '';
  return {
    id: String(p.id || ''),
    maker: String(p.manufacturer || ''),
    desc: String(p.description || '').replace(/\s+/g, ' ').trim(),
    mpn: String(p.mpn || ''),
    part: String(p.partNumber || ''),
    cond: attr.Condition || '',
    pack: attr.Packaging || '',
    warranty: attr.Warranty || '',
    price: Number(p.unitPrice) || 0,
    qty: Number(p.availability) || 0,
    moq: Number(p.moq) || 0,
    mxq: Number(p.mxq) || 0,
    // price breaks by quantity, cheapest last
    tiers: ((p && p.prices) || []).map(t => ({ from: Number(t.fromQty) || 0, price: Number(t.unitPrice) || 0 })).filter(t => t.from > 0 && t.price > 0).sort((x, y) => x.from - y.from),
    // HubX's own flags on an item, shown as tags
    tags: ['Price Drop', 'Just Launched', "Today's Deals"].filter(n => /^yes$/i.test(attr[n] || '')),
    from: String(p.exw || ''),
    lead: Number(p.leadTimeDays) || 0,
    active: p.isActive !== false,
    // everything else HubX lists on the item (owner: "I would like to see more
    // information regarding the product"), shown when a row is opened
    attrs: ((p && p.attributes) || []).filter(a => a && txt(a.name) && !SHOWN.has(a.name) && (txt(a.value) || txt(a.comment)))
      .map(a => ({ name: txt(a.name), value: txt(a.value), note: txt(a.comment) })),
    notes: ((p && p.comments) || []).filter(c => c && txt(c.comment)).map(c => ({ caption: txt(c.caption), text: txt(c.comment) })),
  };
}

module.exports = { HubxClient, HubxError, slim, HOSTS };
