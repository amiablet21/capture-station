'use strict';
// Ship › Dropship labels (owner 2026-12-23, from the Package Manifest app):
// the label PDFs of orders the supplier ships become one PDF to send them.
// The SKU Walmart prints on the label is blacked out, and the SKU typed in
// the list is printed under it.

const { PDFDocument, PDFName, StandardFonts, rgb } = require('pdf-lib');

// Where the SKU sits, in points from the top, measured on real labels by
// Package Manifest. A page of any other size is left as it is, rather than
// marked in the wrong place.
const UPS_SKU = { x0: 0, x1: 306, top: 459, bottom: 471 };     // "Reference No.1: SKU#…"
const FEDEX_SKU = { x0: 142, x1: 305, top: 112, bottom: 132 }; // "SKU#…", top right
const isPortrait = (w, h) => w < h && h > 750 && h < 820;
const isUpsCom = (w, h) => w > h && w > 750 && w < 820 && h > 580 && h < 640; // printed from UPS.com: sideways, no SKU on it

// the label picture on a portrait page, or null
function labelJpeg(doc) {
  const res = doc.getPage(0).node.Resources();
  const x = res && res.get(PDFName.of('XObject')) && doc.context.lookup(res.get(PDFName.of('XObject')));
  if (!x || !x.entries) return null;
  for (const [, ref] of x.entries()) {
    const v = doc.context.lookup(ref);
    if (v && v.dict && v.contents && String(v.dict.get(PDFName.of('Subtype'))) === '/Image' && String(v.dict.get(PDFName.of('Filter'))).includes('DCTDecode')) return Buffer.from(v.contents);
  }
  return null;
}
// UPS labels carry thick solid black bars, FedEx ones only thin rules.
// px: { data (4 bytes a pixel), width, height }, about 600 lines tall
function carrierOfPixels({ data, width, height }) {
  let run = 0;
  for (let y = 0; y < height; y++) {
    let dark = 0;
    for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; if ((data[i] + data[i + 1] + data[i + 2]) / 3 < 100) dark++; }
    run = dark / width > 0.85 ? run + 1 : 0;
    if (run >= 4) return 'ups';
  }
  return 'fedex';
}

// 'ups' | 'fedex' | 'upscom' and the page count. pixels(jpeg) decodes a picture.
async function read(bytes, pixels) {
  const doc = await PDFDocument.load(bytes);
  const { width, height } = doc.getPage(0).getSize();
  let type = width > height ? 'upscom' : 'ups';
  if (isPortrait(width, height)) {
    try { const jpeg = labelJpeg(doc); const px = jpeg && pixels(jpeg); if (px && px.width) type = carrierOfPixels(px); } catch { /* the Type box can be changed by hand */ }
  }
  return { pages: doc.getPageCount(), type };
}

// items: [{ bytes, type, skus: [{ sku, qty }] }] -> { pdf, unmarked }.
// unmarked: positions of labels whose page size is not one of ours, so
// nothing was blacked out on them
async function combine(items, { hide, stamp }) {
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.HelveticaBold);
  const black = rgb(0, 0, 0);
  const unmarked = [];
  for (const [n, it] of items.entries()) {
    const src = await PDFDocument.load(it.bytes);
    for (const p of await out.copyPages(src, src.getPageIndices())) {
      const { width, height } = p.getSize();
      const portrait = isPortrait(width, height) && it.type !== 'upscom';
      if (hide && portrait) {
        const b = it.type === 'fedex' ? FEDEX_SKU : UPS_SKU;
        p.drawRectangle({ x: b.x0, y: height - b.bottom, width: b.x1 - b.x0, height: b.bottom - b.top, color: black });
      } else if (hide && !isUpsCom(width, height) && !unmarked.includes(n)) unmarked.push(n);
      const lines = stamp ? it.skus.filter(s => s.sku).map(s => `${s.sku}  -  ${s.qty} ${s.qty === 1 ? 'unit' : 'units'}`) : [];
      if (lines.length && portrait) {
        p.node.delete(PDFName.of('Annots')); // the SKU note Seller Center leaves at the bottom
        lines.forEach((t, i) => p.drawText(t, { x: 27, y: height - 605 - i * 22, size: 16, font, color: black }));
      } else if (lines.length && isUpsCom(width, height)) lines.forEach((t, i) => p.drawText(t, { x: 40, y: height - 345 - i * 22, size: 16, font, color: black }));
      out.addPage(p);
    }
  }
  return { pdf: Buffer.from(await out.save()), unmarked };
}

module.exports = { read, combine, carrierOfPixels };
