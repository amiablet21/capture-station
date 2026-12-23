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

// the item without its storage and color: the same grade, model and case
// (S26-PLUS is another model than S26); '' where the name has no storage
function family(sku) {
  const m = /^((?:OPEN-BOX-|USED-|SCRAP-)?.+?)-\d+(?:GB|TB)(?:-|$)(.*)$/.exec(String(sku || '').trim().toUpperCase());
  return m ? `${m[1]}${/(^|-)CASE(-|$)/.test(m[2]) ? '|CASE' : ''}` : '';
}
// its other storages and colors that aren't on that marketplace either (owner
// 2026-12-22: "see if there are any other variants that can be found that has
// also not yet been listed"); rows = Pricing's rows
function variants(rows, sku, kind) {
  const f = family(sku), me = String(sku).trim().toUpperCase();
  if (!f) return [];
  return [...rows].filter(r => !r[kind] && String(r.sku).toUpperCase() !== me && family(r.sku) === f);
}

// An item's Walmart listings, the most vanilla first (owner 2026-12-22:
// "sometimes I have more than one listing, ask it to pick the most vanilla
// listing"): nothing in the name the item's own SKU lacks, then the shortest.
// Claude makes the pick; this only orders them.
function plainest(wm, sku) {
  const own = String(sku || '').toUpperCase();
  const extra = (s) => (String(s).toUpperCase().match(/CASE|BUNDLE|KIT|COMBO|WITH|COVER|ADAPTER|CHARGER|EARBUD|BUDS|KEYBOARD|PEN/g) || []).filter(w => !own.includes(w)).length;
  return [...(wm || [])].sort((a, b) => extra(a.sku) - extra(b.sku) || String(a.sku).length - String(b.sku).length);
}
const page = (o) => (o.itemId ? `https://www.walmart.com/ip/${o.itemId}` : `Walmart SKU ${o.wmSku}, look up its page`);
// what an item's line says about its Walmart page, if it has one
const where = (o) => (o.itemId ? `https://www.walmart.com/ip/${o.itemId}` : o.wmSku ? `Walmart SKU ${o.wmSku}` : 'no Walmart listing');
const VANILLA = 'the plain item with nothing bundled that the SKU does not name';

// How each marketplace's chat ends: eBay in the browser, Temu by its upload
// spreadsheet (owner 2026-12-22: "these are all good"). Nothing goes up without
// the owner's approval.
const SHOW = 'show me the title, price, quantity, photos and description';
const ending = (kind) => (kind === 'temu'
  ? `Use the Temu upload spreadsheet. Before uploading, ask for admin approval (me): ${SHOW}, and do not upload until I approve.`
  : `Use my browser. Before submitting, ask for admin approval (me): ${SHOW}, and do not submit until I approve.`);
const endingAll = (kind) => (kind === 'temu'
  ? `Use the Temu upload spreadsheet, with all of these in one file. Before uploading, ask for admin approval (me): ${SHOW} of each one, and do not upload until I approve.`
  : `Use my browser. Before submitting each one, ask for admin approval (me): ${SHOW}, and do not submit until I approve. Then go on to the next one.`);

// The owner's own words to that chat (2026-12-22: "this is usallly what i tell
// the chat in the marektplace listings chat"), the item filled in, plus the
// SKU and the approval line ("before submitting, ask it for admin approval (me)").
// Quantity is 0 at the owner's ask, never the warehouse count.
function message({ sku, kind, wmSku, itemId, price, refs = [], others = [] }) {
  const at = NAME[kind];
  // not on Walmart (owner 2026-12-22: "So it doesnt only rely on Walmart";
  // Apple may not be allowed there): his files' section 2A finds the product
  const none = !itemId && !refs.length;
  const other = others.map(o => `- ${o.sku}: ${where(o)}${o.price > 0 ? `, suggested ${at} price $${Number(o.price).toFixed(2)}` : ''}`);
  return [
    `I want to make a listing on ${at}:`,
    `SKU: ${sku} (${condition(sku)})`,
    none ? `There is no Walmart listing for this item. Follow section 2A of the ${at} MD file to find the product, and tell me which source you used.` : refs.length > 1
      ? `I have more than one Walmart listing for this item. Pick the most vanilla one (${VANILLA}), use it for reference when creating the listing, and tell me which one you picked:\n${refs.map(o => `- ${page(o)}${o.itemId ? ` (Walmart SKU ${o.wmSku}, item ID ${o.itemId})` : ''}`).join('\n')}`
      : `Use this Walmart listing for reference when creating the listing: https://www.walmart.com/ip/${itemId} (Walmart SKU ${wmSku}, item ID ${itemId})`,
    ...(kind === 'ebay' ? ['Please use the HTML description on file when making the description.'] : []),
    `Please fill in all the correct descriptions and follow the ${at} MD file for directions.`,
    price > 0 ? `Use this suggested ${at} price by DWS Stock: $${Number(price).toFixed(2)}` : none ? 'Ask me for the price, with the Amazon price as a guide.' : 'Ask me for the price.',
    'Make the QTY 0 for now.',
    `Before making the listing, see if there are any other variants (storage or color) that are also not listed on ${at} yet. Only the same model and the same condition (${condition(sku)}). ${other.length ? `DWS Stock shows these:\n${other.join('\n')}\n` : 'DWS Stock shows none. '}Check the ${none ? 'product' : 'Walmart'} page for more, then tell me what you found and ask me which ones to include.`,
    ending(kind),
  ].join('\n\n');
}

// An item with no Walmart listing: there is no page to copy from, so Claude
// finds the product from the SKU (section 2A of the owner's Walmart file) and
// prices it by section 7. Used goes up as Like New and scrap as Fair, on the
// new item's page (owner 2026-12-22). A barcode is asked for before one is
// bought ("i have one I will tell you (if the box itself already has it)").
function walmartCondition(sku) {
  const s = String(sku || '').trim().toUpperCase();
  return s.startsWith('OPEN-BOX-') ? 'Open Box' : s.startsWith('USED-') ? 'Pre-Owned: Like New' : s.startsWith('SCRAP-') ? 'Pre-Owned: Fair' : 'New';
}
const namesSpec = (sku) => /-(GLOBAL|INT|US|USA)(-|$)/i.test(sku);
function walmart({ sku }) {
  const spec = namesSpec(sku);
  return [
    'I want to make a listing on Walmart:',
    `SKU: ${sku} (${walmartCondition(sku)})`,
    'There is no reference listing. Follow section 2A of the Walmart MD file to find the product, and section 7 for the price and the 10% margin check.',
    spec ? 'Ask me for the quantity if you need it.' : 'Ask me if it is GLOBAL or USA spec, and the quantity if you need it.',
    "If the item is not on Walmart yet, ask me for the barcode on the box first. If I don't have one, tell me the cost of a GS1 barcode and wait for my yes before buying it.",
    'Use my browser if the item is already on Walmart, or the spreadsheet if it is not. Before submitting, ask for admin approval (me), and do not submit until I approve.',
  ].join('\n\n');
}

// the same for several SKUs (owner 2026-12-22 on Not listed yet: "Where is walmart")
function walmartBulk({ items }) {
  return [
    'I want to make these listings on Walmart, one at a time:',
    items.map((o, i) => `${i + 1}. ${o.sku} (${walmartCondition(o.sku)})`).join('\n'),
    'There are no reference listings. For each one, follow section 2A of the Walmart MD file to find the product, and section 7 for the price and the 10% margin check.',
    `${items.every(o => namesSpec(o.sku)) ? 'Ask me' : 'Ask me which ones are GLOBAL or USA spec where the SKU does not say, and'} for the quantities if you need them.${items.length > 1 ? ' Ask for all of them at once.' : ''}`,
    "If an item is not on Walmart yet, ask me for the barcode on the box first. If I don't have one, tell me the cost of a GS1 barcode and wait for my yes before buying it.",
    'Use my browser for items already on Walmart, or the spreadsheet for the ones that are not. Before submitting each one, ask for admin approval (me), and do not submit until I approve. Then go on to the next one.',
  ].join('\n\n');
}

// Several items in one chat (⋯ › Not listed yet; owner 2026-12-22: "bulk select
// items that need to be listed for either ebay or temu"): the same words as
// message, picked variants of one model kept together as one listing
// Each item brings up to `most` of its Walmart listings, fewer where the whole
// message would pass Claude's 14,000 characters
function bulk({ kind, items }, most = 4) {
  const at = NAME[kind];
  const refs = (o) => (o.refs || []).slice(0, most);
  const many = items.some(o => refs(o).length > 1);
  const one = (o) => `${o.sku} (${condition(o.sku)}): ${refs(o).length > 1 ? refs(o).map(x => `${page(x)}${x.itemId ? ` (Walmart SKU ${x.wmSku})` : ''}`).join(' or ') : o.itemId ? `https://www.walmart.com/ip/${o.itemId} (Walmart SKU ${o.wmSku}, item ID ${o.itemId})` : o.wmSku ? `Walmart SKU ${o.wmSku}, look up its page` : 'no Walmart listing'}, ${o.price > 0 ? `suggested price $${Number(o.price).toFixed(2)}` : 'ask me for the price'}`;
  const groups = new Map();
  for (const o of items) { const k = family(o.sku) || o.sku; groups.set(k, [...(groups.get(k) || []), o]); }
  const lines = [...groups.values()].map((g, i) => (g.length > 1 ? `${i + 1}. One listing with these variants:\n${g.map(o => `   - ${one(o)}`).join('\n')}` : `${i + 1}. ${one(g[0])}`));
  const text = [
    `I want to make these listings on ${at}${kind === 'temu' ? '' : ', one at a time'}:`,
    lines.join('\n'),
    ...(items.some(o => o.itemId || o.wmSku) ? ['Use each Walmart listing for reference when creating the listing.'] : []),
    ...(items.some(o => !o.itemId && !o.wmSku) ? [`Where there is no Walmart listing, follow section 2A of the ${at} MD file to find the product, and tell me which source you used.`] : []),
    ...(many ? [`Where an item has more than one Walmart listing, pick the most vanilla one (${VANILLA}) and tell me which one you picked.`] : []),
    ...(kind === 'ebay' ? ['Please use the HTML description on file when making the description.'] : []),
    `Please fill in all the correct descriptions and follow the ${at} MD file for directions.`,
    ...(items.some(o => o.price > 0) ? [`The prices are the suggested ${at} prices by DWS Stock.`] : []),
    'Make the QTY 0 for now.',
    `Before making each listing, see if there are any other variants (storage or color) that are also not listed on ${at} yet. Only the same model and the same condition. Tell me what you found and ask me which ones to include.`,
    endingAll(kind),
  ].join('\n\n');
  return text.length > 13500 && most > 1 ? bulk({ kind, items }, most - 1) : text;
}

// the Claude desktop app's own link: a new Code chat in that folder, the
// message typed but not sent (support.claude.com, "Open Claude Desktop with a link")
const link = (folder, text) => `claude://code/new?${text ? `q=${encodeURIComponent(text)}&` : ''}folder=${encodeURIComponent(folder)}`;

module.exports = { NAME, condition, family, variants, plainest, message, walmart, walmartBulk, bulk, link };
