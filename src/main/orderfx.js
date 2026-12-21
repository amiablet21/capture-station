'use strict';
// Order money in dollars. Walmart sells WFS stock to customers in Mexico and
// reports those orders in pesos; Linnworks stores the peso amount, marks the
// currency and keeps its own rate for that order (TotalsInfo.ConversionRate:
// how many of that currency make a dollar). The Overview's sales card added
// the peso number as dollars (owner 2026-12-21: four Mexico orders put
// $26,179 on one hour of Dec 20; they were worth $1,301).

const isUsd = (c) => { const s = String(c || '').trim().toUpperCase(); return !s || s === 'USD'; };

// how many of the order's currency make a dollar: 1 for dollars, Linnworks'
// rate for that order otherwise, 0 when it gave none
function rateOf(totals) {
  const t = totals || {};
  if (isUsd(t.Currency ?? t.currency)) return 1;
  const r = Number(t.ConversionRate ?? t.conversionRate);
  return r > 0 ? r : 0;
}

// an amount in dollars; null when the rate is unknown, so no caller counts
// another currency's number as dollars
function toUsd(amount, rate) {
  const a = Number(amount) || 0;
  const r = Number(rate);
  if (r === 1) return Math.round(a * 100) / 100;
  if (!(r > 0)) return null;
  return Math.round((a / r) * 100) / 100;
}

// Processed-order headers carry the currency but no rate. Each header not in
// dollars takes its order's own rate (asked once through fetchRates and kept
// in `known`), else the rate table's, else it counts as nothing rather than
// as a wrong number. Changes the headers in place; answers what it did.
async function headsToUsd(heads, { known = {}, fetchRates, table } = {}) {
  const foreign = (heads || []).filter(h => h && !h.usd && !isUsd(h.currency));
  if (!foreign.length) return { converted: 0, unknown: 0, asked: 0 };
  const need = [...new Set(foreign.map(h => h.orderId).filter(id => id && !(Number(known[id]) > 0)))];
  if (need.length && typeof fetchRates === 'function') {
    try {
      const got = await fetchRates(need);
      for (const [id, r] of got instanceof Map ? got : Object.entries(got || {})) if (Number(r) > 0 && Number(r) !== 1) known[id] = Number(r);
    } catch { /* the table stands in */ }
  }
  let tab = null;
  let unknown = 0;
  for (const h of foreign) {
    let r = Number(known[h.orderId]);
    if (!(r > 0)) {
      if (tab === null) { try { tab = (typeof table === 'function' ? await table() : table) || {}; } catch { tab = {}; } }
      r = Number(tab[String(h.currency).trim().toUpperCase()]);
    }
    const net = toUsd(h.netCharge, r);
    const total = toUsd(h.totalCharge, r);
    if (net === null) unknown++;
    h.netCharge = net === null ? 0 : net;
    h.totalCharge = total === null ? 0 : total;
    h.fx = r > 0 ? r : 0;
    h.usd = true;
  }
  return { converted: foreign.length - unknown, unknown, asked: need.length };
}

module.exports = { isUsd, rateOf, toUsd, headsToUsd };
