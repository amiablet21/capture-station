'use strict';
// A Scrap return must carry the unit's serial number at the start of its
// note (owner 2026-12-04: "when you filter to scrap, it will require you to
// put a serial number in the notes"). Pure, no Electron. The Returns page
// has the same check as retScrapSerial in src/renderer/renderer.js — change
// both together; the e2e suite compares them on the same samples.

// "SN: …", "S/N …", "Serial # …", "IMEI: …" in front of the serial is fine
const LABEL_RE = /^(?:s\/?n|serial(?:\s*(?:number|no\.?|#))?|imei\d?)(?:\s*[:#.]+\s*|\s+)/i;

// { serial, rest } when the note starts with a serial number or IMEI — 8 or
// more letters and digits in one piece, at least one of them a digit — or
// null. "locked", "password locked" and "broken screen" are not serials.
function scrapSerial(note) {
  const body = String(note || '').trim().replace(LABEL_RE, '');
  const first = body.split(/[\s,;|]+/)[0] || '';
  if (!/^[A-Za-z0-9-]{8,}$/.test(first) || !/\d/.test(first)) return null;
  return { serial: first, rest: body.slice(first.length).replace(/^[\s,;|—·:-]+/, '') };
}

const SCRAP_SERIAL_MSG = 'Scrap needs a serial number in Notes — scan it or type it';

module.exports = { scrapSerial, SCRAP_SERIAL_MSG };
