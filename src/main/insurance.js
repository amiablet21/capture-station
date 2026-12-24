'use strict';
// Ship › Insurance (owner 2026-12-23, from the Package Manifest app): the
// Walmart packages worth more than a set amount, as the file InsureShield's
// SmartUpload takes. Package Manifest made it from a PO file downloaded from
// Seller Center; here Walmart's own orders are read, so nothing is uploaded.
// Customers' names and addresses are kept in memory only.

const { readOrder } = require('./wmmissed');
const { buildWorkbook } = require('./xlsxwrite');

const text = (v) => String(v == null ? '' : v).trim();
const cents = (v) => Math.round(v * 100) / 100;
const usDate = (ms) => { const d = new Date(ms); return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`; };

// One insured shipment per tracking number: two products in one box are one
// loss, so their lines add up. Sale price, before tax and shipping. Cancelled
// and unshipped lines carry no tracking number and drop out by themselves.
function shipments(orders, from, to) {
  const by = new Map();
  for (const o of orders) {
    const f = readOrder(o);
    const a = (o.shippingInfo && o.shippingInfo.postalAddress) || {};
    for (const l of f.lines) {
      if (!l.tracking || l.shipAt < from || l.shipAt >= to) continue;
      const k = l.tracking.toUpperCase();
      const s = by.get(k) || {
        tracking: l.tracking, carrier: l.carrier, shipAt: l.shipAt, value: 0, items: [], pos: new Set(), orders: new Set(),
        name: text(a.name), line1: text(a.address1), city: text(a.city), state: text(a.state), zip: text(a.postalCode), country: text(a.country) || 'USA',
      };
      s.value = cents(s.value + (l.price * l.live) / l.qty);
      const same = s.items.find(i => i.sku === l.sku);
      if (same) same.qty += l.live; else s.items.push({ sku: l.sku, qty: l.live });
      if (f.po) s.pos.add(f.po);
      if (f.co) s.orders.add(f.co);
      by.set(k, s);
    }
  }
  return [...by.values()].sort((a, b) => b.value - a.value);
}

// SmartUpload's own headers, in its order
const HEADERS = ['TRACKINGNUMBER', 'TRANSPORTATIONCARRIER', 'SHIPDATE', 'SERVICELEVEL', 'INSUREDVALUE', 'CONSIGNEE', 'SHIPTOADDRESSLINE1', 'SHIPTOCITY', 'SHIPTOSTATE', 'SHIPTOZIP', 'SHIPTOCOUNTRY',
  'SHIPFROMADDRESSLINE1', 'SHIPFROMCITY', 'SHIPFROMSTATE', 'SHIPFROMZIP', 'SHIPFROMCOUNTRY', 'REF1', 'REF2'];

function fileRow(s, from) {
  return [s.tracking, s.carrier, usDate(s.shipAt), 'SMP', s.value, s.name, s.line1, s.city, s.state, s.zip, s.country,
    [from.line1, from.line2].map(text).filter(Boolean).join(', '), text(from.city), text(from.state), text(from.zip), 'USA', [...s.pos].join(' / '), [...s.orders].join(' / ')];
}
const workbook = (list, from) => buildWorkbook({ sheetName: 'Sheet1', columns: HEADERS.map(h => ({ header: h, width: 20, kind: h === 'INSUREDVALUE' ? 'dec' : 'text' })), rows: list.map(s => fileRow(s, from)) });

module.exports = { shipments, fileRow, workbook, HEADERS };
