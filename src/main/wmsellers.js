// Who sells a Walmart listing, read from walmart.com the way Walmart Listing
// Browser (amiablet21/walmart-listing-browser, main.js) does it: the
// listing loads in a window that is never shown but renders offscreen (a
// plain hidden window counts as a hidden page, so Walmart never draws its
// lazy sellers link), the "Compare all sellers" panel is opened and read
// (each seller's price, shipping, condition and WFS), and Walmart's
// all-sellers page (/product/<id>/sellers) is read when the panel can't be,
// or when the listing claims a single seller. The page scripts below are
// copied from that app as they are; keep them in step with it.
// Owner 2026-12-14: "when checking the buy box, I want you to carefully read
// the Walmart Lisitng Brwoser repo".
'use strict';
const { BrowserWindow } = require('electron');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// plain Chrome, the real platform and Chromium version (walmart.com's robot
// check fires on an Electron token or a mismatched user agent)
const CHROME_UA = (() => {
  const chromeVer = `${(process.versions.chrome || '130').split('.')[0]}.0.0.0`;
  const platform = process.platform === 'darwin' ? 'Macintosh; Intel Mac OS X 10_15_7'
    : process.platform === 'win32' ? 'Windows NT 10.0; Win64; x64' : 'X11; Linux x86_64';
  return `Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36`;
})();

const PRICE_SCRIPT = `(() => {
  const num = (s) => { const m = String(s ?? "").replace(/,/g, "").match(/\\d+(?:\\.\\d{1,2})?/); return m ? Number(m[0]) : null; };
  const ok = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;
  try {
    for (const el of document.querySelectorAll('script[type="application/ld+json"]')) {
      const j = JSON.parse(el.textContent); const arr = Array.isArray(j) ? j : [j];
      for (const o of arr) {
        if (!o || !/product/i.test(String(o["@type"]))) continue;
        const offs = Array.isArray(o.offers) ? o.offers : o.offers ? [o.offers] : [];
        for (const of_ of offs) { const p = num(of_?.price ?? of_?.lowPrice); if (ok(p)) return { price: p, was: null, src: "ld" }; }
      }
    }
  } catch {}
  try {
    const nd = JSON.parse(document.getElementById("__NEXT_DATA__")?.textContent || "null");
    const pi = nd?.props?.pageProps?.initialData?.data?.product?.priceInfo;
    const p = pi?.currentPrice?.price, w = pi?.wasPrice?.price ?? pi?.listPrice?.price;
    if (ok(p)) return { price: p, was: ok(w) ? w : null, src: "next" };
  } catch {}
  const el = document.querySelector('[itemprop="price"]') || document.querySelector('[data-testid="price-wrap"] [itemprop="price"]') || document.querySelector('span[data-seo-id="hero-price"]');
  const p = num(el?.getAttribute?.("content") || el?.textContent);
  if (ok(p)) { const w = num(document.querySelector('[data-testid="price-wrap"] .strike, [data-seo-id="strike-through-price"]')?.textContent); return { price: p, was: ok(w) ? w : null, src: "dom" }; }
  return null;
})()`;
// Who holds the buy box and how many other sellers there are. Best effort:
// the Next.js payload first, then the page text ("Sold and shipped by X",
// "Compare all N sellers" / "More seller options (N)").
const SELLERS_SCRIPT = `(() => {
  const out = { seller: null, others: null, oos: null, colSeller: null, ndSeller: null, colPrice: null };
  const soldRe = /Sold (?:and shipped |& shipped )?by\\s+([^\\n|]{2,60}?)(?:\\s*\\||\\n|$)/i;
  // What the customer sees comes first: the listing's right-hand column (price,
  // Add to cart, "Sold and shipped by"), found by walking up from the button
  // to the widest ancestor that is still one column wide. Walmart's data
  // payload can name a different seller than the page ends up showing, and the
  // page's text has "Sold by" lines outside the buy box too.
  try {
    const vw = window.innerWidth, band = Math.max(640, vw * 0.36);
    const vis = (e) => !!e && e.getClientRects().length > 0;
    const anchors = [
      document.querySelector('[data-testid="add-to-cart-section"]'),
      [...document.querySelectorAll("button")].find((b) => vis(b) && /^add to cart$/i.test((b.textContent || "").trim()) && b.getBoundingClientRect().left > vw * 0.4),
      document.querySelector('[itemprop="price"]'),
    ].filter(vis);
    let col = null;
    for (const a of anchors) {
      for (let e = a; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const w = e.getBoundingClientRect().width;
        if (w > band) break;
        if (w >= 260) col = e;
      }
      if (col) break;
    }
    if (col) {
      const t = col.innerText || "";
      const m = soldRe.exec(t); if (m) out.colSeller = m[1].trim();
      const pm = /\\$\\s?(\\d[\\d,]*\\.\\d{2})/.exec(t); if (pm) out.colPrice = Number(pm[1].replace(/,/g, ""));
    }
  } catch {}
  try {
    const nd = JSON.parse(document.getElementById("__NEXT_DATA__")?.textContent || "null");
    const pr = nd?.props?.pageProps?.initialData?.data?.product;
    if (pr?.sellerName) out.ndSeller = String(pr.sellerName).trim();
    if (pr?.availabilityStatus) out.oos = !/^IN_STOCK$/i.test(String(pr.availabilityStatus));
    if (Number.isInteger(pr?.additionalOfferCount)) out.others = pr.additionalOfferCount;
  } catch {}
  out.seller = out.colSeller || out.ndSeller;
  try {
    const text = document.body?.innerText || "";
    if (!out.seller) { const m = soldRe.exec(text); if (m) out.seller = m[1].trim(); }
    if (out.others == null) {
      const m = /Compare all (\\d+) sellers/i.exec(text) || /More seller options \\((\\d+)\\)/i.exec(text) || /(\\d+) more sellers?/i.exec(text);
      if (m) out.others = Math.max(0, Number(m[1]) - (/Compare all/i.test(m[0]) ? 1 : 0));
    }
  } catch {}
  return out;
})()`;
// The other sellers' names and prices. Walmart's data payload sometimes has
// them; otherwise open the "Compare all sellers" panel once and read it. On
// Walmart's all-sellers page (/product/<id>/sellers) the whole page is the
// list, so it is read as is.
// Returns { list: [{ seller, price }], why } — `why` says what stopped the
// read when the list is empty (no sellers link on the page, the link leads to
// another page, the panel never opened, or its text had no price/seller pairs)
// so the caller can try the all-sellers page and the Market tab can say why.
const OFFERS_SCRIPT = `(async () => {
  const num = (s) => { const m = String(s ?? "").replace(/,/g, "").match(/\\d+(?:\\.\\d{1,2})?/); return m ? Number(m[0]) : null; };
  const ok = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;
  const found = [];
  // one entry per seller and price (a read that knows the shipping wins), cheapest total first
  const dedupe = (arr) => { const by = new Map(); for (const o of arr) { const k = o.seller.toLowerCase() + "|" + o.price; const p = by.get(k); if (!p) by.set(k, { ...o }); else { if (o.wfs) p.wfs = true; if (!p.condition && o.condition) p.condition = o.condition; if (p.shipping == null && o.shipping != null) p.shipping = o.shipping; if (!p.shipNote && o.shipNote) p.shipNote = o.shipNote; } } return [...by.values()].sort((a, b) => (a.price + (a.shipping || 0)) - (b.price + (b.shipping || 0))).slice(0, 40); };
  // shipping cost inside one offer of Walmart's data payload (0 = free, null = not stated)
  const shipOf = (e) => { let hit = null; const look = (o, d) => { if (hit != null || !o || typeof o !== "object" || d > 3) return; for (const k in o) { const v = o[k]; if (/^(ship(ping)?(Price|Cost|Charge|Fee)|deliveryPrice)$/i.test(k)) { const n = v && typeof v === "object" ? num(v.price ?? v.amount ?? v.priceString) : num(v); if (n != null) { hit = n; return; } } else if (/^(freeShipping|isFreeShipping)$/i.test(k) && v === true) { hit = 0; return; } else if (v && typeof v === "object" && !Array.isArray(v)) look(v, d + 1); } }; look(e, 0); return hit; };
  try {
    const nd = JSON.parse(document.getElementById("__NEXT_DATA__")?.textContent || "null");
    const seen = new Set();
    const nameOf = (e) => (e && typeof e === "object" && !Array.isArray(e)
      ? e.sellerName || e.sellerDisplayName || e.sellerInfo?.sellerDisplayName || e.sellerInfo?.sellerName || e.seller?.displayName || e.seller?.name || null : null);
    const priceOf = (e) => num(e.priceInfo?.currentPrice?.price ?? e.currentPrice?.price ?? e.offerPrice?.price ?? e.price?.price
      ?? (typeof e.price === "object" ? null : e.price) ?? e.priceInfo?.currentPrice?.priceString);
    const walk = (o, d) => {
      if (!o || typeof o !== "object" || d > 14 || seen.has(o)) return; seen.add(o);
      if (Array.isArray(o)) {
        // an offers list: two or more entries that each name a seller
        // …of this one item: a list whose entries are different products (the
        // "similar items" row on an out-of-stock listing, each naming its seller) is not one
        const product = (e) => e.usItemId ?? e.itemId ?? e.productId ?? e.canonicalUrl ?? e.name ?? e.productName ?? null;
        const products = new Set(o.map(product).filter((x) => x != null).map(String));
        if (o.length > 1 && o.every(nameOf) && products.size <= 1) {
          for (const e of o) { const n = nameOf(e), p = priceOf(e); if (n && ok(p)) found.push({ seller: String(n).trim(), price: p, shipping: shipOf(e), shipNote: null }); }
        }
        for (const e of o) walk(e, d + 1); return;
      }
      for (const k in o) walk(o[k], d + 1);
    };
    walk(nd, 0);
  } catch {}
  // (a buy box check always opens the panel: it is what gets screenshotted, and
  // its cards state the shipping)
  if (found.length > 1 && !window.__wlbForcePanel) return { list: dedupe(found), why: null };
  // Pair each "Sold by …" line with the nearest price line before it (or,
  // failing that, just after it) — the panel's cards put the price first but
  // the order has changed before.
  // the seller's name can sit on the same line or, as its own link, the next
  const sellerRe = /^(?:Sold (?:and|&) shipped by|Sold by|Seller:?)\\s*(.*?)(?:\\s*\\|.*)?$/i;
  const priceRe = /^(?:current price\\s*)?(?:Now\\s*)?\\$\\s?(\\d[\\d,]*(?:\\.\\d{2})?)(?:\\s*(?:each|\\/ea))?$/i;
  // Shipping, from the lines of one seller's card: "Free shipping, arrives…",
  // "+$5.99 shipping", "Shipping: $5.99". Not stated → null, with the delivery
  // line kept as a note.
  const freeShipRe = /free\\s+(?:[\\w-]+\\s+){0,3}(?:shipping|delivery)/i;
  const paidShipRe = /\\+?\\s*\\$\\s?(\\d[\\d,]*(?:\\.\\d{2})?)\\s*(?:for\\s+)?(?:shipping|delivery)/i;
  const paidShipRe2 = /(?:shipping|delivery)(?:\\s+fee)?[:\\s]+\\+?\\s*\\$\\s?(\\d[\\d,]*(?:\\.\\d{2})?)/i;
  const shipIn = (ls) => {
    let note = null;
    for (const l of ls) {
      if (l.length > 140) continue;
      if (freeShipRe.test(l)) return { shipping: 0, shipNote: l.slice(0, 90) };
      const m = paidShipRe.exec(l) || paidShipRe2.exec(l);
      if (m) return { shipping: num(m[1]), shipNote: l.slice(0, 90) };
      if (!note && /shipping|delivery|arrives|pickup/i.test(l)) note = l.slice(0, 90);
    }
    return { shipping: null, shipNote: note };
  };
  const parse = (text) => {
    const lines = text.split(/\\n+/).map((l) => l.trim()).filter(Boolean);
    const sellerAt = lines.map((l) => sellerRe.test(l));
    const out = [];
    lines.forEach((l, i) => {
      const m = sellerRe.exec(l); if (!m) return;
      const nextLine = !m[1].trim();
      const seller = (nextLine ? lines[i + 1] || "" : m[1]).replace(/\\s*\\(.*$/, "").trim();
      if (seller.length < 2 || seller.length > 60 || priceRe.test(seller) || sellerRe.test(seller)) return;
      const after = nextLine ? i + 2 : i + 1;
      let price = null, at = -1;
      for (let j = i - 1; j >= Math.max(0, i - 14) && price == null; j--) { const pm = priceRe.exec(lines[j]); if (pm) { price = num(pm[1]); at = j; } }
      for (let j = after; j <= Math.min(lines.length - 1, after + 5) && price == null; j++) { const pm = priceRe.exec(lines[j]); if (pm) { price = num(pm[1]); at = j; } }
      if (!ok(price)) return;
      // this seller's card: from its price line to just before the next card
      const from = Math.min(at, i);
      let to = Math.min(lines.length - 1, Math.max(at, i) + 12);
      for (let j = Math.max(at, i) + 1; j <= to; j++) { if (sellerAt[j] || (at < i && priceRe.test(lines[j]))) { to = j - 1; break; } }
      // "Fulfilled by Walmart" on the card: the offer ships from Walmart's warehouse (WFS)
      const card = lines.slice(from, to + 1);
      const cm = card.map((x) => /^((?:Restored|Pre-?Owned|Used|Refurbished)(?::\\s*[A-Za-z][A-Za-z ]{1,24}?)?|Open Box)(?:\\s+More details)?$/i.exec(x)).find(Boolean);
      out.push({ seller, price, ...shipIn(card), wfs: card.some((x) => /fulfilled by walmart/i.test(x)), ...(cm ? { condition: cm[1].trim() } : {}) });
    });
    return out;
  };
  // The sellers panel: the visible dialog (or side panel) whose text names
  // sellers. A page can hold other dialogs (menus, location pickers), so the
  // first one in the page is not necessarily it. The one found is marked
  // (data-wlb-panel) so the screenshot step captures the same element.
  const panelRoot = () => {
    const all = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], [data-testid*="seller" i][class*="panel" i], [data-testid*="allSellers" i], aside[class*="seller" i]')];
    // of the candidates, the one naming the most sellers (a candidate can be one seller's card)
    const soldRe = /Sold (?:and|&) shipped by|Sold by/gi;
    const count = (el) => ((el.innerText || "").match(soldRe) || []).length;
    let hit = null, most = 0;
    for (const el of all) { if (!el.getClientRects().length) continue; const n = count(el); if (n > most) { most = n; hit = el; } }
    // Not marked up as a dialog? Then find it by its title ("More seller
    // options") and walk up to the tall, narrow box that holds the sellers.
    if (!hit) {
      const vw = window.innerWidth, vh = window.innerHeight;
      const title = [...document.querySelectorAll('h1, h2, h3, h4, [role="heading"], span, div, p')].find((e) => e.getClientRects().length && e.children.length === 0
        && /^(More seller options|Compare all sellers|All sellers|Seller options|More conditions from other sellers|More conditions)$/i.test((e.textContent || "").trim()) && !e.closest("a, button"));
      for (let e = title; e && e !== document.body; e = e.parentElement) {
        const r = e.getBoundingClientRect();
        if (r.width > vw * 0.6) break;
        if (r.height >= vh * 0.5 && /Sold (?:and|&) shipped by|Sold by/i.test(e.innerText || "")) { hit = e; break; }
      }
    }
    // A match that is one seller's card, or the list without its title: climb to
    // the box that holds every seller, for as long as it is still a side panel's width.
    if (hit && hit.getBoundingClientRect().width <= window.innerWidth * 0.6) {
      for (let p = hit.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        if (p.getBoundingClientRect().width > window.innerWidth * 0.6) break;
        if (count(p) >= count(hit)) hit = p;
      }
    }
    document.querySelectorAll("[data-wlb-panel]").forEach((e) => { if (e !== hit) e.removeAttribute("data-wlb-panel"); });
    if (hit) hit.setAttribute("data-wlb-panel", "1");
    return hit;
  };
  const panelText = () => { const r = panelRoot(); return r ? (r.innerText || "") : ""; };
  let why = null, panelOpen = false;
  if (/Robot or human/i.test(document.title)) return { list: [], why: "robot" };
  if (/^\\/product\\/\\d+\\/sellers/.test(location.pathname) || /[?&]sellers=true/.test(location.search)) {
    // this address can show the listing with the sellers panel open over it:
    // read the panel then (the page behind it has "Sold by" lines of its own)
    // (the panel fills in after the page: give it a few seconds to appear and settle)
    let text = "", last = null;
    for (let i = 0; i < 7; i++) {
      text = panelText();
      if (text && text === last) break;
      last = text;
      await new Promise((r) => setTimeout(r, 500));
    }
    if (text || !window.__wlbClickLink) {
      const list = dedupe(parse(text || document.body?.innerText || ""));
      return { list, why: list.length ? null : "no-match", panel: !!(text && window.__wlbKeepOpen) };
    }
  }
  try {
    // a panel already open (a retry) is read as is
    let text = panelText();
    if (!text) {
      // the link's text can carry a "from $X" line too, so allow some length
      const links = () => [...document.querySelectorAll('button, a, [role="button"]')].filter((b) => (b.textContent || "").trim().length < 120);
      const sellersBtn = () => links().find((b) => /Compare all (?:\\d+ )?sellers|More seller options|(?:See|View) all sellers|All sellers|\\d+ (?:more|other) sellers?|\\d+ sellers/i.test((b.textContent || "").trim()));
      // "More conditions from other sellers": the same item sold open box or restored
      const condBtn = () => links().find((b) => /More conditions/i.test((b.textContent || "").trim()));
      const settle = async () => { let t = "", last = ""; for (let i = 0; i < 14; i++) { await new Promise((r) => setTimeout(r, 500)); t = panelText(); if (t && t === last) break; last = t; } return t; };
      // When the listing has both links, the conditions panel is read first and
      // closed; the sellers panel is read after it and stays open for the picture.
      if (window.__wlbForcePanel && condBtn() && sellersBtn()) {
        try {
          const cb = condBtn();
          const href = cb.tagName === "A" ? cb.getAttribute("href") || "" : "";
          if (!href || href.startsWith("#") || window.__wlbClickLink) {
            cb.click();
            const ct = await settle();
            for (const o of parse(ct)) found.push({ ...o, condition: o.condition || "Other condition" });
            try { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); } catch {}
            try { (panelRoot()?.querySelector('button[aria-label*="Close" i]') || document.querySelector('[role="dialog"] button[aria-label*="Close" i]'))?.click(); } catch {}
            for (let i = 0; i < 8 && panelText(); i++) await new Promise((r) => setTimeout(r, 250));
          }
        } catch (e) { /* the sellers panel is still read */ }
      }
      const findBtn = () => sellersBtn() || condBtn();
      let btn = findBtn();
      // Walmart renders the sellers module lazily, once it scrolls into view:
      // walk down the page until the link shows up (hidden worker only — the
      // caller sets __wlbDeep there; the visible pane must never jump)
      if (!btn && window.__wlbDeep) {
        for (let y = 0; !btn && y < Math.min(document.documentElement.scrollHeight, 30000); y += 700) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 180));
          btn = findBtn();
        }
        for (let i = 0; !btn && i < 6; i++) { await new Promise((r) => setTimeout(r, 500)); btn = findBtn(); }
        if (btn) btn.scrollIntoView({ block: "center" }); else window.scrollTo(0, 0);
      }
      if (!btn) return found.length > 1 ? { list: dedupe(found), why: null } : { list: [], why: "no-link" };
      // a real link would navigate away mid-read: let the caller load that page
      const href = btn.tagName === "A" ? btn.getAttribute("href") || "" : "";
      if (href && !href.startsWith("#") && !/^javascript:/i.test(href) && !window.__wlbClickLink) return { list: [], why: "link-page" };
      btn.click();
      // the panel fills in from a separate request: wait until its text has
      // settled, up to ~7 s
      let last = "";
      for (let i = 0; i < 14; i++) {
        await new Promise((r) => setTimeout(r, 500));
        text = panelText();
        if (text && text === last) break;
        last = text;
      }
      if (!text) { why = "no-panel"; text = document.body?.innerText || ""; }
    }
    for (const o of parse(text)) found.push(o);
    // a buy box check leaves the panel open for its screenshot (closeSellersPanel shuts it)
    if (window.__wlbKeepOpen && panelText()) panelOpen = true;
    else {
      try { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); } catch {}
      const close = document.querySelector('[role="dialog"] button[aria-label*="Close" i], [role="dialog"] button[aria-label*="close" i]');
      try { close?.click(); } catch {}
    }
  } catch (e) { why = why || "error"; }
  const list = dedupe(found);
  if (!list.length && !why) why = "no-match";
  return { list, why: list.length ? null : why, panel: panelOpen };
})()`;
const STOCK_SCRIPT = `(() => {
  const out = { oos: null, robot: /Robot or human/i.test(document.title), notFound: false };
  try {
    const nd = JSON.parse(document.getElementById("__NEXT_DATA__")?.textContent || "null");
    const st = nd?.props?.pageProps?.initialData?.data?.product?.availabilityStatus;
    if (st) out.oos = !/^IN_STOCK$/i.test(String(st));
  } catch {}
  const text = (document.body?.innerText || "").slice(0, 8000);
  if (out.oos == null && /\\bout of stock\\b|currently unavailable/i.test(text)) out.oos = true;
  if (/this page could not be found|page not found|we couldn.t find this page/i.test(text)) out.notFound = true;
  return out;
})()`;

const customerUrl = (itemId) => `https://www.walmart.com/ip/${encodeURIComponent(itemId)}`;
const sellersUrl = (itemId) => `https://www.walmart.com/product/${encodeURIComponent(itemId)}/sellers`;

function loadAndWait(w, url) {
  return new Promise((resolve) => {
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(t); w.webContents.removeListener('did-finish-load', fin); w.webContents.removeListener('did-fail-load', fin); resolve(); };
    const t = setTimeout(fin, 20000);
    w.webContents.once('did-finish-load', fin);
    w.webContents.once('did-fail-load', fin);
    w.webContents.loadURL(url).catch(() => fin());
  });
}
const run = (w, js) => w.webContents.executeJavaScript(js, true).catch(() => null);
// OFFERS_SCRIPT with its switches: deep = scroll the page for a lazily drawn
// sellers link; check = always open the panel (it states each seller's
// shipping); click = a sellers link that is a real link is clicked too
async function readOffers(w, deep, check, click) {
  const flags = `window.__wlbDeep = ${deep ? 'true' : 'false'}; window.__wlbForcePanel = window.__wlbKeepOpen = ${check ? 'true' : 'false'}; window.__wlbClickLink = ${click ? 'true' : 'false'};\n`;
  const r = await run(w, flags + OFFERS_SCRIPT);
  if (Array.isArray(r)) return { list: r, why: null };
  return { list: Array.isArray(r && r.list) ? r.list : [], why: (r && r.why) || (r ? null : 'error') };
}
async function readSellersPage(w, itemId) {
  await loadAndWait(w, sellersUrl(itemId));
  let r = { list: [], why: 'sellers-page' };
  for (let i = 0; i < 6; i++) { // offers can render after the load event
    const got = await readOffers(w, true, true, false);
    if (got.list.length) { r = got; break; }
    if (got.why === 'robot') { r = got; break; }
    await wait(1000);
  }
  return r;
}

let busy = Promise.resolve();
// one read at a time, in a fresh window each time (closed after). step(name)
// is told where the read is, for the sellers box's moving line (owner
// 2026-12-14 picked C of variants/pricing-sellers-loading.html)
function readSellers(itemId, ses, step = () => {}) {
  step('wait');
  const job = busy.then(() => readNow(String(itemId), ses, step));
  busy = job.catch(() => {});
  return job;
}
async function readNow(itemId, ses, step = () => {}) {
  const w = new BrowserWindow({ show: false, width: 1024, height: 768, webPreferences: { session: ses, offscreen: true, backgroundThrottling: false, contextIsolation: true, sandbox: true } });
  try {
    w.webContents.setFrameRate(10);
    w.webContents.setUserAgent(CHROME_UA);
    step('page');
    await loadAndWait(w, customerUrl(itemId));
    step('price');
    // the price first (walmart.com fills the page in late), ≤ ~20 s
    let price = null, stock = null;
    for (let i = 0; i < 40; i++) {
      price = await run(w, PRICE_SCRIPT);
      if (price && price.price) break;
      if (i >= 10 && i % 5 === 0) {
        stock = await run(w, STOCK_SCRIPT);
        if (stock && (stock.robot || stock.notFound || stock.oos)) break;
      }
      await wait(500);
    }
    if (stock && stock.robot) return { ok: false, robot: true, error: 'walmart.com asked to check this computer is not a robot. Open walmart.com in a browser on this computer, then try again.' };
    if (stock && stock.notFound) return { ok: false, error: 'walmart.com has no page for this item.' };
    // who the buy box column names, once the page has settled
    await wait(1200);
    const s = (await run(w, SELLERS_SCRIPT)) || {};
    let bbPrice = price && price.price ? price.price : null;
    if (s.colSeller && s.ndSeller && s.colSeller.toLowerCase() !== s.ndSeller.toLowerCase() && s.colPrice > 0) bbPrice = s.colPrice;
    // every seller: the panel (opened, read with shipping), once more after a
    // pause, then Walmart's all-sellers page; a listing claiming one seller is
    // checked on that page too
    const deep = s.others !== 0;
    step('panel');
    let r = await readOffers(w, deep, true, false);
    if (!r.list.length && r.why !== 'no-link' && r.why !== 'link-page' && r.why !== 'robot') { await wait(2500); r = await readOffers(w, deep, true, false); }
    if (r.why === 'robot') return { ok: false, robot: true, error: 'walmart.com asked to check this computer is not a robot. Open walmart.com in a browser on this computer, then try again.' };
    if (r.list.length <= 1) {
      step('all');
      const page = await readSellersPage(w, itemId);
      if (page.list.length > r.list.length) r = page;
    }
    if (!bbPrice && !r.list.length) return { ok: false, error: 'walmart.com did not answer. Try again.' };
    return { ok: true, itemId, price: bbPrice, buyBoxSeller: s.seller || '', others: s.others ?? null, oos: s.oos ?? (stock && stock.oos) ?? null, offers: r.list, why: r.list.length ? null : r.why };
  } finally {
    if (!w.isDestroyed()) w.destroy();
  }
}

module.exports = { readSellers };
