'use strict';
// Prepare listing (owner 2026-12-22: "claude in a seperate project will get
// all the desctiions itself"): DWS Stock only hands the item over. It opens a
// new Claude Code chat in the owner's listing folder with the item typed in;
// the owner sends it there, and Claude works from that folder's own
// instructions. Nothing is read, written or listed from here.
const NAME = { ebay: 'eBay', temu: 'Temu' };

function condition(sku) {
  const s = String(sku || '').trim().toUpperCase();
  if (s.startsWith('SCRAP-')) return ''; // never listed
  return s.startsWith('OPEN-BOX-') ? 'Open box' : s.startsWith('USED-') ? 'Used' : 'New';
}

// The owner's own words to that chat (2026-12-22: "this is usallly what i tell
// the chat in the marektplace listings chat"), the item filled in, plus the
// SKU and the approval line ("before submitting, ask it for admin approval (me)").
// Quantity is 0 at the owner's ask, never the warehouse count.
function message({ sku, kind, wmSku, itemId, price }) {
  const at = NAME[kind];
  return [
    `I want to make a listing on ${at}:`,
    `SKU: ${sku} (${condition(sku)})`,
    `Use this Walmart listing for reference when creating the listing: https://www.walmart.com/ip/${itemId} (Walmart SKU ${wmSku}, item ID ${itemId})`,
    ...(kind === 'ebay' ? ['Please use the HTML description on file when making the description.'] : []),
    `Please fill in all the correct descriptions and follow the ${at} MD file for directions.`,
    price > 0 ? `Use this suggested ${at} price by DWS Stock: $${Number(price).toFixed(2)}` : 'Ask me for the price.',
    'Make the QTY 0 for now.',
    'Use my browser. Before submitting, ask for admin approval (me): show me the title, price, quantity, photos and description, and do not submit until I approve.',
  ].join('\n\n');
}

// the Claude desktop app's own link: a new Code chat in that folder, the
// message typed but not sent (support.claude.com, "Open Claude Desktop with a link")
const link = (folder, text) => `claude://code/new?q=${encodeURIComponent(text)}&folder=${encodeURIComponent(folder)}`;

module.exports = { NAME, condition, message, link };
