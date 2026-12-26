'use strict';
// Automated end-to-end test, run with CAPTURE_E2E=1 against a throwaway userData dir.
// Flow under test: copy PO# -> scan tracking -> row complete (serial tracking retired).

const { distributeSerials } = require('./sync');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failures = 0;

function check(name, cond, extra) {
  if (cond) {
    console.log(`PASS ${name}`);
  } else {
    failures++;
    console.log(`FAIL ${name}${extra ? ` :: ${JSON.stringify(extra)}` : ''}`);
  }
}

module.exports = async function run({ app, win, db, clipboard }) {
  const savedClipboard = clipboard.readText();
  try {
    await sleep(1500); // let renderer boot and clipboard watcher prime

    const exec = (js) => win.webContents.executeJavaScript(js, true);

    // 0. renderer script actually executed (CSP not blocking it)
    const rendererAlive = await exec('typeof window.focusScan');
    check('renderer.js executed', rendererAlive === 'function', rendererAlive);

    // 1. Walmart order via clipboard
    clipboard.writeText('119121297240391');
    await sleep(900);
    let row = db.findByOrderNumber('119121297240391');
    check('clipboard ingests walmart order', !!row && row.channel === 'walmart', row);

    let state = await exec('api.getState()');
    check('current row opened, expecting tracking', state.currentRowId === row.id && state.expecting === 'tracking', state);

    // 2. Garbage clipboard text is ignored
    clipboard.writeText('john.customer@example.com');
    await sleep(700);
    state = await exec('api.getState()');
    check('email ignored by watcher', state.rows.length === 1, state.rows.length);

    // 3. Junk scan warns instead of saving garbage
    let res = await exec(`api.submitScan('x', false)`);
    check('junk scan needs confirm', res.ok === false && res.needsConfirm === true, res);

    // 4. Tracking scan (UPS) completes and closes the order
    res = await exec(`api.submitScan('1ZF98W401234567890', false)`);
    check('UPS tracking accepted', res.ok === true && res.kind === 'tracking' && res.carrier === 'UPS', res);
    row = db.getRow(row.id);
    check('row captured after tracking', row.status === 'captured', row.status);
    state = await exec('api.getState()');
    check('row auto-closed after tracking', state.currentRowId === null, state.currentRowId);

    // 5. Scan with no open order is rejected
    res = await exec(`api.submitScan('1ZF98W401234567891', false)`);
    check('scan without open order rejected', res.ok === false && !!res.error, res);

    // 6. Undo clears tracking and reopens the order
    res = await exec('api.undo()');
    row = db.getRow(row.id);
    state = await exec('api.getState()');
    check('undo cleared tracking and reopened', res.ok === true && row.tracking === '' && state.currentRowId === row.id, { tracking: row.tracking, current: state.currentRowId });

    // 7. Re-scan tracking
    await exec(`api.submitScan('1ZF98W401234567890', false)`);
    row = db.getRow(row.id);
    check('re-scan restored tracking', row.tracking === '1ZF98W401234567890' && row.status === 'captured', row);

    // 8. eBay and Temu orders via clipboard
    clipboard.writeText('02-12345-67890');
    await sleep(900);
    const ebayRow = db.findByOrderNumber('02-12345-67890');
    check('ebay order ingested', !!ebayRow && ebayRow.channel === 'ebay', ebayRow);

    clipboard.writeText('PO-211-1234567890123');
    await sleep(900);
    const temuRow = db.findByOrderNumber('PO-211-1234567890123');
    check('temu order ingested', !!temuRow && temuRow.channel === 'temu', temuRow);

    // 9. Duplicate order rejected
    clipboard.writeText('119121297240391');
    await sleep(900);
    state = await exec('api.getState()');
    const walmartRows = state.rows.filter(r => r.order_number === '119121297240391');
    check('duplicate order not re-added', walmartRows.length === 1, state.rows.length);

    // clipboard checks are done: restore the operator's clipboard right away so
    // a concurrently running production instance stops seeing test order numbers.
    // restoreText bypasses the watcher: the operator's clipboard may hold a
    // real PO#, which must not become a phantom row in THIS suite's queue
    try { (clipboard.restoreText || clipboard.writeText)(savedClipboard); } catch { /* best effort */ }

    // 10. Edit adds tracking and notes, requeues row
    await exec(`api.updateRow(${ebayRow.id}, { tracking: '9234567890123456789012', notes: 'IMEI 355123450987654, resold unit' })`);
    const edited = db.getRow(ebayRow.id);
    check('edit saves tracking + notes', edited.tracking === '9234567890123456789012' && edited.notes.includes('355123450987654') && edited.status === 'captured', edited);

    // 11. Delete row
    await exec(`api.deleteRow(${temuRow.id})`);
    check('delete row works', db.getRow(temuRow.id) === null, null);

    // 12. distributeSerials pure logic (dormant sync path)
    const d1 = distributeSerials([{ rowId: 'A', quantity: 2 }], ['s1', 's2']);
    check('serials qty2 single line', d1.assignments.length === 1 && d1.assignments[0].serials.length === 2, d1);
    const d2 = distributeSerials([{ rowId: 'A', quantity: 1 }, { rowId: 'B', quantity: 2 }], ['s1', 's2', 's3']);
    check('serials split across lines by qty', d2.assignments.length === 2 && d2.assignments[1].serials.join(',') === 's2,s3', d2);

    // 13. rowsToSync picks captured rows
    const toSync = db.rowsToSync();
    check('rowsToSync returns captured rows', toSync.length === 2, toSync.map(r => [r.order_number, r.status]));

    // 14. capture-only mode: sync refused, daily CSV mirror written with notes
    state = await exec('api.getState()');
    check('capture-only is default', state.captureOnly === true, state.captureOnly);
    res = await exec('api.runSync()');
    check('sync refused in capture-only mode', !!(res && res.error && /capture-only/i.test(res.error)), res);
    const fs = require('node:fs');
    check('daily CSV exists', state.csv && !state.csv.error && fs.existsSync(state.csv.path), state.csv);
    const csvText = fs.readFileSync(state.csv.path, 'utf8');
    check('CSV has notes column + data',
      csvText.split('\r\n')[0].includes('notes')
        && csvText.includes('119121297240391')
        && csvText.includes('1ZF98W401234567890')
        && csvText.includes('resold unit'),
      csvText.split('\r\n')[0]);

    // 15. per-install page flags: defaults (capture always on)
    state = await exec('api.getState()');
    check('pages default: stock+history on, returns off',
      !!state.pages && state.pages.stock === true && state.pages.history === true && state.pages.returns === false,
      state.pages);
    check('pages default: Overview is off unless ticked', state.pages.overview === false && await exec(`$('tabOverview').hidden`), state.pages);
    {
      const shut = await exec(`api.overviewSales('2026-12-01', '2026-12-02')`);
      const cardOff = await exec(`$('ovSales').hidden && !$('setPageOvSales').checked`);
      await exec(`api.setConfig({ captureOnly: false, pages: { overview: true, overviewSales: true } }).then(() => refresh())`);
      const on = await exec(`({ tab: !$('tabOverview').hidden, card: !$('ovSales').hidden })`);
      await exec(`api.setConfig({ pages: { overviewSales: false } }).then(() => refresh())`);
      const off = await exec(`({ tab: !$('tabOverview').hidden, card: !$('ovSales').hidden })`);
      await exec(`api.setConfig({ captureOnly: true, pages: { overview: false } }).then(() => refresh())`);
      check('Overview sales card: off by default and refused, its own tick shows and hides only the card',
        state.pages.overviewSales === false && shut && shut.ok === false && cardOff && on.tab && on.card && off.tab && !off.card, { shut, cardOff, on, off });
    }
    {
      const { overviewOffOnce } = require('./config')._test;
      const old = overviewOffOnce({ pages: { overview: true, stock: true, returns: true } });
      check('Overview comes unticked once on a computer that had it, other pages kept',
        old.pages.overview === false && old.pages.stock && old.pages.returns && old.overviewOffDone, old);
      old.pages.overview = true; // ticked again in Settings
      check('Overview ticked again after that stays ticked', overviewOffOnce(old).pages.overview === true, old);
      const { customersOffOnce } = require('./config')._test;
      const cu = customersOffOnce({ pages: { customers: true, stock: true, returns: true } });
      check('Customers comes unticked once on a computer that had it, other pages kept',
        cu.pages.customers === false && cu.pages.stock && cu.pages.returns && cu.customersOffDone, cu);
      cu.pages.customers = true; // ticked again in Settings
      check('Customers ticked again after that stays ticked', customersOffOnce(cu).pages.customers === true, cu);
    }

    // 16. receiving worksheet entry row: commit lines, merge repeats, empty qty = 1.
    // Inventory lookup is idle here, so free-text SKUs are accepted as typed.
    await exec(`$('recvSku').value = 'E2E-SKU-1'; $('recvQty').value = '3'; recvCommitEntry();`);
    await exec(`$('recvSku').value = 'E2E-SKU-1'; $('recvQty').value = '2'; recvCommitEntry();`);
    await exec(`$('recvSku').value = 'E2E-SKU-2'; $('recvQty').value = ''; recvCommitEntry();`);
    let formLines = await exec('JSON.parse(JSON.stringify(recvLines))');
    check('worksheet entry adds, merges repeats, defaults qty to 1',
      formLines.length === 2 && formLines[0].sku === 'E2E-SKU-1' && formLines[0].qty === 5 && formLines[1].qty === 1,
      formLines);
    const entryNum = await exec(`$('recvEntryNum').textContent`);
    check('entry row renumbers after commits', entryNum === '3', entryNum);
    await exec('recvSeed([])'); // clear the session for the next checks

    // 17. receiving session file via the IPC surface with a temp folder.
    // File + webhook only, no Linnworks, so it works offline and in capture-only.
    const os = require('node:os');
    const path = require('node:path');
    const recvDir = path.join(app.getPath('userData'), 'receiving-e2e');
    await exec(`api.setConfig(${JSON.stringify({ receiving: { folder: recvDir } })})`);
    const recvSession = [
      { sku: 'S25-128GB-NAVY', title: 'Galaxy S25 128GB Navy', qty: 3 },
      { sku: 'MYSTERY-SKU', title: '', qty: 1 },
    ];
    const recvMeta = { reference: 'PO-VENDOR-0731', trackingNumber: '1ZF98W401234567890', notes: 'left at dock, box dented' };
    res = await exec(`api.receivingFinish(${JSON.stringify(recvSession)}, ${JSON.stringify(recvMeta)})`);
    check('receiving:finish writes session', res && res.ok === true && res.lines === 2 && !!res.path, res);
    check('webhook skipped when URL empty', res && res.webhook === null, res && res.webhook);
    const sessionFiles = fs.readdirSync(recvDir).filter(f => /^receiving-session-.+\.json$/.test(f));
    check('one session file in temp folder', sessionFiles.length === 1, sessionFiles);
    const session = JSON.parse(fs.readFileSync(path.join(recvDir, sessionFiles[0]), 'utf8'));
    check('session content correct',
      session.status === 'pending' && session.station === os.hostname()
        && Array.isArray(session.lines) && session.lines.length === 2
        && session.lines[0].sku === 'S25-128GB-NAVY' && session.lines[0].qty === 3
        && session.lines[1].qty === 1
        && typeof session.id === 'string' && session.id.startsWith('rcv-')
        && !Number.isNaN(Date.parse(session.finishedAt)),
      session);
    check('session carries reference/tracking/notes',
      session.reference === recvMeta.reference
        && session.trackingNumber === recvMeta.trackingNumber
        && session.notes === recvMeta.notes,
      { reference: session.reference, trackingNumber: session.trackingNumber, notes: session.notes });
    res = await exec(`api.receivingFinish(${JSON.stringify([{ sku: 'X', title: '', qty: 1 }])})`);
    check('meta fields default to empty strings', res && res.ok === true, res);
    const bare = JSON.parse(fs.readFileSync(path.join(recvDir,
      fs.readdirSync(recvDir).filter(f => /^receiving-session-.+\.json$/.test(f)).sort().pop()), 'utf8'));
    check('bare session has empty reference/tracking/notes',
      bare.reference === '' && bare.trackingNumber === '' && bare.notes === '',
      { reference: bare.reference, trackingNumber: bare.trackingNumber, notes: bare.notes });

    // 18. empty session rejected
    res = await exec('api.receivingFinish([])');
    check('empty receiving session rejected', res && res.ok === false && !!res.error, res);

    // 19. past receipts list returns the sessions just written, newest first,
    // and tolerates malformed files in the shared folder
    res = await exec('api.receivingList()');
    const listed = res && res.sessions && res.sessions.find(s => s.id === session.id);
    check('receiving:list returns the session with its meta',
      res && res.ok === true && Array.isArray(res.sessions) && res.sessions.length === 2
        && !!listed && listed.status === 'pending' && listed.lines.length === 2
        && listed.reference === recvMeta.reference && listed.trackingNumber === recvMeta.trackingNumber
        && listed.notes === recvMeta.notes && listed.webhook === null,
      res && res.sessions);
    check('receiving:list sorts newest first',
      res && res.sessions.length === 2
        && String(res.sessions[0].finishedAt) >= String(res.sessions[1].finishedAt),
      res && res.sessions.map(s => s.finishedAt));
    fs.writeFileSync(path.join(recvDir, 'receiving-session-broken.json'), '{ not json', 'utf8');
    res = await exec('api.receivingList()');
    check('receiving:list skips malformed files', res && res.sessions.length === 2, res && res.sessions.length);

    // 20. capture-only still refuses Linnworks handlers (stock:get pattern)
    res = await exec('api.getStock()');
    check('stock refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.getStockOpenOrders('S25-128GB-NAVY')`);
    check('stock:openOrders refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);

    // 21. stock condition views: config defaults + pure filter logic
    res = await exec('api.getConfig()');
    check('stockViews default: Open Box + Used + Scrap',
      Array.isArray(res.stockViews) && res.stockViews.length === 3
        && res.stockViews.map(v => v.label).join(',') === 'Open Box,Used,Scrap'
        && res.stockViews.every(v => v.tint),
      res.stockViews);
    const obPat = JSON.stringify('OPEN[\\s-]?BOX');
    const svm = await exec(`[
      stockViewMatch({ sku: 'S25-128GB-NAVY-OPENBOX', title: '' }, ${obPat}),
      stockViewMatch({ sku: 'A16-64GB', title: 'Galaxy A16 (Open Box)' }, ${obPat}),
      stockViewMatch({ sku: 'X1', title: 'Open-Box unit' }, ${obPat}),
      stockViewMatch({ sku: 'S25-128GB-NAVY', title: 'Galaxy S25 128GB Navy' }, ${obPat}),
      stockViewMatch({ sku: 'S25', title: 'anything' }, '((broken regex'),
    ]`);
    check('Open Box view matches OPENBOX / OPEN BOX / OPEN-BOX only',
      svm[0] === true && svm[1] === true && svm[2] === true && svm[3] === false,
      svm);
    check('invalid view regex filters nothing', svm[4] === true, svm[4]);
    const usedPat = JSON.stringify('(^|[^A-Za-z])USED($|[^A-Za-z])');
    const svu = await exec(`[
      stockViewMatch({ sku: 'S25-128GB-NAVY-USED', title: '' }, ${usedPat}),
      stockViewMatch({ sku: 'X1', title: 'Galaxy S25 (Used)' }, ${usedPat}),
      stockViewMatch({ sku: 'S25-UNUSED', title: '' }, ${usedPat}),
      stockViewMatch({ sku: 'X2', title: 'Unused sealed unit' }, ${usedPat}),
    ]`);
    check('Used view matches -USED but never UNUSED',
      svu[0] === true && svu[1] === true && svu[2] === false && svu[3] === false,
      svu);

    // 22. product image handlers: capture-only refusal + cancel safe when idle
    res = await exec(`api.addStockImageUrl('S25-128GB-NAVY', 'sid', 'https://example.com/x.jpg')`);
    check('stock:addImageUrl refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec('api.cancelStockImage()');
    check('stock:cancelImage safe with nothing in flight', res && res.ok === true, res);

    // 23. condition-mapping engine: manual overrides beat auto, delete falls back
    const inv = ['S25-128GB-NAVY', 'S25-128GB-NAVY-OPENBOX', 'S25-128GB-NAVY-SCRAP'];
    let targets = db.resolveConditionTargets('S25-128GB-NAVY', inv);
    check('auto-derivation from suffix listings',
      targets.new === 'S25-128GB-NAVY' && targets.openbox === 'S25-128GB-NAVY-OPENBOX'
        && targets.scrap === 'S25-128GB-NAVY-SCRAP' && targets.used === '',
      targets);
    db.saveConditionMapping('S25-128GB-NAVY', 'openbox', 'ALT-OPENBOX-BIN');
    targets = db.resolveConditionTargets('S25-128GB-NAVY', [...inv, 'ALT-OPENBOX-BIN']);
    check('manual mapping beats auto-derivation', targets.openbox === 'ALT-OPENBOX-BIN', targets);
    // a saved mapping whose target is no longer in the inventory is dead
    // (owner-hit 2026-09-21: trusting it failed every stock move), so the
    // name-derived listing takes over; with no inventory list at hand
    // (lookup offline) the saved mapping stands
    targets = db.resolveConditionTargets('S25-128GB-NAVY', inv);
    check('a manual mapping to a SKU that left the inventory falls back to auto-derivation',
      targets.openbox === 'S25-128GB-NAVY-OPENBOX', targets);
    targets = db.resolveConditionTargets('S25-128GB-NAVY', []);
    check('with no inventory list the manual mapping stands', targets.openbox === 'ALT-OPENBOX-BIN', targets);
    db.deleteConditionMapping('S25-128GB-NAVY', 'openbox');
    targets = db.resolveConditionTargets('S25-128GB-NAVY', inv);
    check('deleting a manual pick falls back to auto', targets.openbox === 'S25-128GB-NAVY-OPENBOX', targets);
    // a base that IS a condition listing (2026-09-09): its own condition
    // lands on itself, other grades derive from the CORE sku — never
    // OPEN-BOX-OPEN-BOX-…
    const invOb = ['OPEN-BOX-X133-64GB-GRAY', 'X133-64GB-GRAY', 'USED-X133-64GB-GRAY'];
    targets = db.resolveConditionTargets('OPEN-BOX-X133-64GB-GRAY', invOb);
    check('a condition SKU maps its own grade to itself, others from the core',
      targets.openbox === 'OPEN-BOX-X133-64GB-GRAY' && targets.used === 'USED-X133-64GB-GRAY'
        && targets.scrap === '',
      targets);
    targets = db.resolveConditionTargets('S25-128GB-NAVY-USED', ['S25-128GB-NAVY-USED', 'S25-128GB-NAVY-OPENBOX']);
    check('suffix-named condition SKUs resolve the same way',
      targets.used === 'S25-128GB-NAVY-USED' && targets.openbox === 'S25-128GB-NAVY-OPENBOX',
      targets);

    // 24. NO-POPUP receiving (owner 2026-09-10): the PO cell looks the
    // order up INLINE; a failed lookup keeps the row for hand entry —
    // no dialog opens at any point
    await exec(`loadRetPast()`);
    await sleep(250);
    await exec(`$('wsPo').value = 'WMR-REMOVAL-7788';
      $('wsPo').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0;`);
    await sleep(400); // lookup refuses offline -> unmatched hand-entry state
    const rvBits = await exec(`[
      !!document.querySelector('#retRecvDialog[open]'),
      $('wsPo').value,
      ws.unmatched,
      ws.looked,
    ]`);
    check('PO Enter looks up inline; failed lookup keeps the row, NO popup',
      rvBits[0] === false && rvBits[1] === 'WMR-REMOVAL-7788'
        && rvBits[2] === true && rvBits[3] === 'WMR-REMOVAL-7788',
      rvBits);
    // 24b. the row's condition pill and ⚠: a mapped grade wears its pill
    // quietly, an unmapped one grows the ⚠ whose anchored popover offers
    // Create (affix-aware) and a manual pick
    const prevLookup = await exec(`(() => {
      const prev = recvLookup;
      recvItems = [{ sku: 'S25-128GB-NAVY', title: 'Galaxy S25', barcode: '' }];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map();
      recvLookup = 'ready';
      return prev;
    })()`);
    await exec(`$('ws_sku').value = 'S25-128GB-NAVY';
      ws.targets = { new: 'S25-128GB-NAVY', openbox: 'S25-128GB-NAVY-OPENBOX', used: '', scrap: '' };
      ws.condition = 'openbox'; wsRenderCond(); 0;`);
    let tgt = await exec(`[
      !!document.querySelector('#wsWarn'),
      (document.querySelector('#wsCond') || {}).textContent || '',
    ]`);
    check('a mapped grade shows its pill in the row, no ⚠',
      tgt[0] === false && /Open box/.test(tgt[1]), tgt);
    await exec(`ws.condition = 'used'; wsRenderCond(); 0;`);
    tgt = await exec(`[!!document.querySelector('#wsWarn'), $('wsFix').hidden]`);
    check('an unmapped grade grows the ⚠ in the row (popover closed)',
      tgt[0] === true && tgt[1] === true, tgt);
    await exec(`document.querySelector('#wsWarn').click(); 0;`);
    await sleep(150);
    tgt = await exec(`[
      $('wsFix').hidden,
      $('wsFixMsg').textContent,
      $('wsFixCreate').hidden,
      $('wsFixCreate').textContent,
      !!document.querySelector('.ws-pick-combo .combo-list'),
    ]`);
    check('the ⚠ popover asks to create the missing listing, with a manual pick',
      tgt[0] === false && /no used listing for S25-128GB-NAVY/i.test(tgt[1]) && tgt[2] === false
        && /USED-S25-128GB-NAVY/.test(tgt[3]) && tgt[4] === true,
      tgt);
    // 24b-bis. Create opens the full New SKU sheet prefilled; closing it
    // without creating changes nothing
    await exec(`$('wsFixCreate').click(); 0;`);
    await sleep(250);
    const mk = await exec(`[
      !!document.querySelector('#skuDialog[open]'),
      $('skuSku').value,
      $('skuTitle').value,
    ]`);
    check('Create opens the New SKU sheet prefilled from the base item',
      mk[0] === true && mk[1] === 'USED-S25-128GB-NAVY' && /Galaxy S25 - Used/.test(mk[2]), mk);
    await exec(`$('skuDialog').close()`);
    // saving is refused while the grade has no landing listing
    await exec(`window.__rvOrigB = rvCreate; window.__rvGotB = 'untouched';
      rvCreate = async (p) => { window.__rvGotB = p; return { ok: true, id: 1 }; };
      wsSave(); 0;`);
    await sleep(400);
    const blocked = await exec(`window.__rvGotB === 'untouched'`);
    check('save refused while the missing listing is unpicked — nothing written',
      blocked === true, blocked);
    await exec(`rvCreate = window.__rvOrigB; wsReset();
      recvItems = null; recvBySku = null; recvByBarcode = null; recvLookup = ${JSON.stringify(prevLookup)}; 0;`);
    db.createReturn({
      orderNumber: 'WMR-REMOVAL-7788', source: '', customer: 'Walmart removals', note: '', unmatched: true,
      tracking: '1ZRETURN000111', receivedBy: 'IM',
      items: [{ sku: 'S25-128GB-NAVY', condition: 'openbox', targetSku: 'S25-128GB-NAVY-OPENBOX', qty: 2, price: 189.99, note: 'box dented' }],
    });
    res = await exec('api.returnsList()');
    check('returns:list carries the worksheet fields',
      Array.isArray(res) && res.length === 1 && res[0].unmatched === true
        && res[0].tracking === '1ZRETURN000111' && res[0].received_by === 'IM'
        && res[0].items[0].price === 189.99 && res[0].items[0].note === 'box dented',
      res);
    await exec('loadRetPast()');
    await sleep(250);
    // history = the RETURNS-2 sheet (12-column header: #, PO #, Customer
    // Name, Tracking #, Date Received, Returned SKU, Condition, Units,
    // Price, Received By, Notes + actions; the Dispute Settlement column
    // is gone), one row per ITEM LINE (the qty-2 return = 1 row, Units
    // column carries the 2), condition dot, edit/delete per row, and the
    // excel-style entry row pinned on top
    const ledgerBits = await exec(`[
      !!document.querySelector('#retPastBox table.ret-log-table'),
      document.querySelectorAll('#retPastBox thead th').length,
      document.querySelectorAll('#retPastBox tbody tr.ret-past-tr').length,
      !!document.querySelector('#retPastBox .ret-cond-ro .ret-dd-dot.is-openbox'),
      document.querySelectorAll('#retPastBox tr.ret-past-tr td[data-edit]').length,
      document.querySelectorAll('#retPastBox .ret-log-del-btn').length,
      document.querySelectorAll('#retPastBox tr.ret-past-tr input, #retPastBox tr.ret-past-tr select').length,
      (document.querySelector('#retPastBox .ret-cell-units') || {}).textContent || '',
      (document.querySelector('#retPastBox .ret-cell-price') || {}).textContent || '',
    ]`);
    check('history renders the RETURNS-2 sheet, one row per line',
      ledgerBits[0] === true && ledgerBits[1] === 12
        && ledgerBits[2] === 1 && ledgerBits[3] === true && ledgerBits[7] === '2'
        && ledgerBits[8] === '189.99',
      ledgerBits);
    // every column between the row number and the actions: 10 cells
    check('every column is in-place editable, delete stays, no idle inputs',
      ledgerBits[4] === 10 && ledgerBits[5] === 1 && ledgerBits[6] === 0, ledgerBits);
    // 24c-bis. the entry row: a singleton that SURVIVES a re-render, with
    // an input in every typed column (owner 2026-09-09, "type in any
    // column"): PO, customer, tracking, date, SKU, units, price, received
    // by, notes. Condition is picked from its pills, not typed.
    const entryBits = await exec(`[
      !!document.querySelector('#retPastBox tr.ws-row'),
      !!document.querySelector('#retPastBox tr.ws-row #wsPo'),
      (function () { const a = document.querySelector('#wsPo'); a.value = 'KEEP-ME'; renderRetLog(); return document.querySelector('#wsPo').value; })(),
      document.querySelectorAll('#retPastBox tr.ws-row .ws-in').length,
      $('ws_date').value,
    ]`);
    check('entry row: PO cell present, survives re-render, 9 typable columns, date prefills today',
      entryBits[0] === true && entryBits[1] === true && entryBits[2] === 'KEEP-ME'
        && entryBits[3] === 9 && /^\d{2}\/\d{2}\/\d{4}$/.test(entryBits[4]),
      entryBits);
    await exec(`$('wsPo').value = ''; 0;`);
    // 24c-ter. NO-POPUP receiving (owner 2026-09-10): Enter in the row
    // saves in place — no dialog opens at any point
    await exec(`
      window.__rvOrig2 = rvCreate;
      window.__rvGot2 = null;
      rvCreate = async (p) => { window.__rvGot2 = p; return { ok: true, id: 998 }; };
      recvItems = [{ sku: 'S25-128GB-NAVY', title: 'Navy', barcode: '' }];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map();
      recvLookup = 'ready';
      $('ws_cust').value = 'Walk-in Willie';
      $('ws_sku').value = 's25-128gb-navy';
      $('ws_units').value = '2';
      $('ws_date').value = '08/15/2026'; // a typed (backdated) Date Received
      $('ws_note').value = 'no label on the box';
      $('ws_cust').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      0;`);
    let inlineGot = null;
    for (let w = 0; w < 40; w++) {
      await sleep(150);
      inlineGot = await exec(`window.__rvGot2`);
      if (inlineGot) break;
    }
    const inlineBits = await exec(`[
      !!document.querySelector('#retRecvDialog[open]'),
      $('ws_cust').value + $('ws_sku').value + $('ws_note').value + $('wsPo').value,
    ]`);
    check('Enter receives in place: PO-less unmatched entry, row cleared, NO popup',
      inlineGot && inlineGot.orderNumber === '' && inlineGot.unmatched === true
        && inlineGot.customer === 'Walk-in Willie'
        && inlineGot.receivedDay === '2026-08-15'
        && inlineGot.items.length === 1 && inlineGot.items[0].sku === 'S25-128GB-NAVY'
        && inlineGot.items[0].qty === 2 && inlineGot.items[0].condition === 'new'
        && inlineGot.items[0].targetSku === 'S25-128GB-NAVY'
        && inlineGot.items[0].note === 'no label on the box'
        && inlineBits[0] === false && inlineBits[1] === '',
      { inlineGot, inlineBits });
    // PO# + Enter looks the order up INLINE: blanks fill in the row itself
    await exec(`
      window.__rvGot2 = null;
      window.__wlOrig = wsLookupApi;
      wsLookupApi = async () => ({ ok: true, order: {
        orderId: 'oid-77', source: 'WALMART', reference: '119888000000001',
        customer: 'Cara Cross', tracking: 'TRK-9', items: [
          { sku: 'S25-128GB-NAVY', channelSku: 'WM-NAVY', title: '', quantity: 1, price: 149.99,
            targets: { openbox: '', used: '', scrap: '' } },
        ] } });
      $('ws_cust').value = 'WRONG NAME'; // the lookup OVERWRITES typed cells
      $('wsPo').value = '119888000000001';
      $('wsPo').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      0;`);
    await sleep(400);
    const looked = await exec(`[
      $('ws_cust').value, $('ws_trk').value, $('ws_sku').value,
      $('ws_price').value,
      !!document.querySelector('#retRecvDialog[open]'),
    ]`);
    check('PO Enter loads the order OVER the row — customer, tracking, SKU, price',
      looked[0] === 'Cara Cross' && looked[1] === 'TRK-9' && looked[2] === 'S25-128GB-NAVY'
        && looked[3] === '149.99' && looked[4] === false,
      looked);
    // the second Enter saves the matched receive
    await exec(`$('wsPo').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0;`);
    for (let w = 0; w < 40; w++) {
      await sleep(150);
      inlineGot = await exec(`window.__rvGot2`);
      if (inlineGot) break;
    }
    check('the second Enter saves the matched receive with the orderId',
      inlineGot && inlineGot.orderId === 'oid-77' && inlineGot.unmatched === false
        && inlineGot.items[0].price === 149.99 && !('settle' in inlineGot.items[0]),
      inlineGot);
    // 24c-unsaved (owner 2026-10-22, returns "disappearing"): a looked-up
    // draft that a new PO replaces, or that Esc clears, is KEPT on the
    // unsaved card instead of vanishing; Put back restores it to save
    await exec(`localStorage.removeItem('retUnsaved'); wsReset();
      $('wsPo').value = '119888000000001';
      $('wsPo').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0;`);
    await sleep(300);
    await exec(`$('wsPo').value = 'PO-NEXT-2';
      $('wsPo').dispatchEvent(new Event('input', { bubbles: true }));
      $('wsPo').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0;`);
    await sleep(300);
    let uns = await exec(`[JSON.parse(localStorage.getItem('retUnsaved') || '[]'), $('retUnsaved').hidden]`);
    check('a new PO over a loaded, unsaved return keeps that return on the unsaved card',
      uns[0].length === 1 && uns[0][0].v.po === '119888000000001' && uns[0][0].v.sku === 'S25-128GB-NAVY'
        && uns[0][0].orderId === 'oid-77' && /replaced by PO PO-NEXT-2/.test(uns[0][0].why) && uns[1] === false,
      uns);
    await exec(`$('ws_sku').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); 0;`);
    uns = await exec(`[JSON.parse(localStorage.getItem('retUnsaved') || '[]'), $('wsPo').value + $('ws_sku').value,
      document.querySelectorAll('#retUnsaved .ret-uns-row').length]`);
    check('Esc clears the row but keeps the draft (same PO + SKU listed once)',
      uns[0].length === 1 && /Esc/.test(uns[0][0].why) && uns[1] === '' && uns[2] === 1, uns);
    await exec(`window.__rvGot2 = null; document.querySelector('#retUnsaved [data-unsput="0"]').click(); 0;`);
    uns = await exec(`[$('wsPo').value, $('ws_sku').value, ws.orderId, JSON.parse(localStorage.getItem('retUnsaved') || '[]').length]`);
    check('Put back restores the draft, loaded order included, and leaves the card',
      uns[0] === '119888000000001' && uns[1] === 'S25-128GB-NAVY' && uns[2] === 'oid-77' && uns[3] === 0, uns);
    await exec(`$('ws_sku').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0;`);
    for (let w = 0; w < 20 && !(inlineGot = await exec(`window.__rvGot2`)); w++) await sleep(150);
    check('a put-back draft saves with its order', inlineGot && inlineGot.orderId === 'oid-77'
      && inlineGot.orderNumber === '119888000000001', inlineGot);
    // a scan typed while the save runs survives the save's row clear
    await exec(`window.__rvKeep = rvCreate; window.__rvGot2 = null;
      rvCreate = async (p) => { window.__rvGot2 = p; await new Promise(r => { window.__rvDone = r; }); return { ok: true, id: 997 }; };
      wsReset(); $('wsPo').value = 'PO-A'; ws.looked = 'PO-A'; $('ws_sku').value = 'S25-128GB-NAVY';
      $('ws_sku').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0;`);
    await sleep(100);
    await exec(`$('wsPo').value = 'PO-B'; $('wsPo').dispatchEvent(new Event('input', { bubbles: true })); window.__rvDone(); 0;`);
    await sleep(300);
    uns = await exec(`[window.__rvGot2 && window.__rvGot2.orderNumber, $('wsPo').value, $('ws_sku').value,
      JSON.parse(localStorage.getItem('retUnsaved') || '[]').length]`);
    check('a PO typed during a save is kept; the saved cells clear; nothing lands on the card',
      uns[0] === 'PO-A' && uns[1] === 'PO-B' && uns[2] === '' && uns[3] === 0, uns);
    await exec(`rvCreate = window.__rvKeep; wsReset(); localStorage.removeItem('retUnsaved'); renderRetUnsaved(); 0;`);
    // the condition pill opens its 4-pill menu right in the row
    await exec(`$('ws_sku').value = 'S25-128GB-NAVY'; wsRenderCond(); document.querySelector('#wsCond').click(); 0;`);
    await sleep(150);
    const wsMenu = await exec(`[
      document.querySelectorAll('.ws-emenu .ret-emi').length,
      !!document.querySelector('#retRecvDialog[open]'),
    ]`);
    check('the row condition pill opens the 5-pill menu (Different return included), still no popup',
      wsMenu[0] === 5 && wsMenu[1] === false, wsMenu);
    // 24c-quater. Different return (owner 2026-09-10): the ORDERED SKU
    // stays in the cell and a "→ what came back" line grows under it —
    // junk text saves log-only, a real listing restocks itself
    await exec(`
      window.__rvGot2 = null;
      recvItems = [{ sku: 'S25-128GB-NAVY', title: 'Navy', barcode: '' }];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map();
      recvLookup = 'ready';
      $('wsPo').value = 'PO-DIFF-1'; ws.looked = 'PO-DIFF-1';
      ws.condition = 'different';
      $('ws_sku').value = 'S25-128GB-NAVY';
      wsRenderCond();
      $('ws_recv').value = 'GARBAGE';
      wsRenderCond();
      0;`);
    const dWarn = await exec(`[
      !!document.querySelector('#ws_recv'),
      $('ws_sku').value,
      !!document.querySelector('#wsWarn'),
    ]`);
    check('different return: the → line appears, ordered SKU untouched, junk grows the ⚠',
      dWarn[0] === true && dWarn[1] === 'S25-128GB-NAVY' && dWarn[2] === true, dWarn);
    await exec(`wsSave(); 0;`);
    for (let w = 0; w < 40; w++) {
      await sleep(150);
      inlineGot = await exec(`window.__rvGot2`);
      if (inlineGot) break;
    }
    check('junk on the → line saves log-only: ordered SKU kept, received recorded, no stock',
      inlineGot && inlineGot.items[0].condition === 'different'
        && inlineGot.items[0].sku === 'S25-128GB-NAVY'
        && inlineGot.items[0].received === 'GARBAGE'
        && inlineGot.items[0].targetSku === '',
      inlineGot);
    await exec(`
      window.__rvGot2 = null;
      $('wsPo').value = 'PO-DIFF-2'; ws.looked = 'PO-DIFF-2';
      ws.condition = 'different';
      $('ws_sku').value = 'S26-ULTRA';
      wsRenderCond();
      $('ws_recv').value = 'S25-128GB-NAVY';
      wsRenderCond(); wsSave(); 0;`);
    for (let w = 0; w < 40; w++) {
      await sleep(150);
      inlineGot = await exec(`window.__rvGot2`);
      if (inlineGot) break;
    }
    check('a REAL listing on the → line restocks that listing',
      inlineGot && inlineGot.items[0].condition === 'different'
        && inlineGot.items[0].sku === 'S26-ULTRA'
        && inlineGot.items[0].received === 'S25-128GB-NAVY'
        && inlineGot.items[0].targetSku === 'S25-128GB-NAVY',
      inlineGot);
    // 24c-scrap. Scrap needs the unit's serial number in Notes (owner
    // 2026-12-04): the Notes cell becomes the "Serial #" box, a save with
    // no serial in front is refused, and with one it goes through
    await exec(`
      window.__rvGot2 = null;
      recvItems = [{ sku: 'S25-128GB-NAVY', title: 'Navy', barcode: '' }, { sku: 'SCRAP-S25-128GB-NAVY', title: 'Navy scrap', barcode: '' }];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      wsReset();
      $('wsPo').value = 'PO-SCRAP-1'; ws.looked = 'PO-SCRAP-1';
      $('ws_sku').value = 'S25-128GB-NAVY';
      ws.targets = { scrap: 'SCRAP-S25-128GB-NAVY' };
      0;`);
    let snBits = await exec(`[$('wsNoteCell').className, getComputedStyle(document.querySelector('#wsNoteCell .ws-sn-tag')).display]`);
    check('a New return keeps the plain Notes cell (no Serial # tag)',
      !/is-sn/.test(snBits[0]) && snBits[1] === 'none', snBits);
    await exec(`ws.condition = 'scrap'; wsRenderCond(); wsSave(); 0;`);
    await sleep(300);
    snBits = await exec(`[window.__rvGot2, $('wsNoteCell').className, $('ws_note').placeholder, $('wsNoteCell').colSpan,
      getComputedStyle(document.querySelector('#wsNoteCell .ws-sn-tag')).display,
      [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ')]`);
    check('Scrap with no serial in Notes is not saved: the Serial # box shows, red, and a toast says why',
      snBits[0] === null && /is-sn/.test(snBits[1]) && /is-bad/.test(snBits[1]) && /serial/i.test(snBits[2])
        && snBits[3] === 2 && snBits[4] !== 'none' && /Scrap needs a serial number in Notes/.test(snBits[5]),
      snBits);
    await exec(`$('ws_note').value = 'locked'; $('ws_note').dispatchEvent(new Event('input', { bubbles: true })); 0;`);
    snBits = await exec(`[$('wsNoteCell').className]`);
    await exec(`wsSave(); 0;`);
    await sleep(300);
    snBits.push(await exec(`window.__rvGot2`), await exec(`[...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ')`));
    check('"locked" is not a serial: typing lifts the red, the save is still refused',
      /is-need/.test(snBits[0]) && !/is-bad/.test(snBits[0]) && snBits[1] === null && /does not look like a serial/.test(snBits[2]),
      snBits);
    await exec(`$('ws_note').value = 'R58N30ABCDE account locked'; $('ws_note').dispatchEvent(new Event('input', { bubbles: true })); 0;`);
    snBits = await exec(`[$('wsNoteCell').className]`);
    await exec(`wsSave(); 0;`);
    inlineGot = null;
    for (let w = 0; w < 40 && !(inlineGot = await exec(`window.__rvGot2`)); w++) await sleep(150);
    await sleep(200);
    snBits.push(await exec(`[$('wsNoteCell').className, $('wsNoteCell').colSpan, $('ws_note').placeholder]`));
    check('a serial at the front of Notes turns the box green and the Scrap line saves with it',
      /is-ok/.test(snBits[0]) && inlineGot && inlineGot.items[0].condition === 'scrap'
        && inlineGot.items[0].targetSku === 'SCRAP-S25-128GB-NAVY'
        && inlineGot.items[0].note === 'R58N30ABCDE account locked'
        && !/is-sn/.test(snBits[1][0]) && snBits[1][1] === 1 && snBits[1][2] === '',
      { snBits, inlineGot });
    // the log leads a Scrap note with the serial as an "SN" chip; other
    // conditions and older Scrap notes with no serial render as before
    const snChip = await exec(`[
      retNoteHtml('R58N30ABCDE account locked', 'walmart', 'scrap'),
      retNoteHtml('IMEI: 352099001761481', 'walmart', 'scrap'),
      retNoteHtml('bricked', 'walmart', 'scrap'),
      retNoteHtml('R58N30ABCDE account locked', 'walmart', 'new'),
    ]`);
    check('log: a Scrap note shows its serial as the SN chip; no serial or not Scrap, no chip',
      /class="ret-note-sn mono" data-sn="R58N30ABCDE"/.test(snChip[0]) && /<\/span>account locked$/.test(snChip[0])
        && /data-sn="352099001761481"/.test(snChip[1]) && snChip[2] === 'bricked'
        && snChip[3] === 'R58N30ABCDE account locked',
      snChip);
    // the page and the main process must agree on what counts as a serial
    {
      const { scrapSerial } = require('./scrapserial');
      const samples = ['', 'locked', 'password locked', 'R58N30ABCDE', 'R58N30ABCDE account locked',
        '352099001761481 has a password', 'SN: R58N30ABCDE', 'S/N R58N30ABCDE, cracked', 'Serial # R58N30ABCDE',
        'IMEI2: 352099001761481 dead', 'case: 12345', 'R58N30ABCDE case: 12345', '1234567', 'ABCDEFGH',
        'bricked 352099001761481', 'SN12345678'];
      const mine = samples.map(x => scrapSerial(x));
      const theirs = await exec(`${JSON.stringify(samples)}.map(x => retScrapSerial(x))`);
      check('serial check: the Returns page and the main process agree on every sample',
        JSON.stringify(mine) === JSON.stringify(theirs) && mine[0] === null && mine[1] === null && mine[2] === null
          && mine[3].serial === 'R58N30ABCDE' && mine[4].rest === 'account locked' && mine[6].serial === 'R58N30ABCDE'
          && mine[9].serial === '352099001761481' && mine[10] === null && mine[12] === null && mine[13] === null
          && mine[14] === null && mine[15].serial === 'SN12345678',
        { mine, theirs });
    }
    // Pricing: the page and src/main/pricing.js must agree on profit and floor
    {
      const P = require('./pricing.js');
      const st = P.settings({});
      const cases = [[749, 6, 0, 9.5, 612], [729, 2, 0, 9.5, 612], [759, 13, 3, 9.5, 612], [189, 4, 0, 8.5, 141]];
      const mine = cases.map(([p, c, a, s, k]) => [P.profit(p, { commission: c, ad: a, ship: s, cost: k }), P.floor({ commission: c, ad: a, ship: s, cost: k, minMargin: 0 })]);
      const theirs = await exec(`${JSON.stringify(cases)}.map(([p, c, a, s, k]) => [prProfit({ cost: k, ship: s }, p, c, a), prFloor({ cost: k, ship: s }, c, a)])`);
      const brk = P.parseBreaks([['Status', 'Item ID', 'Walmart SKU', 'Incentive Start Date', 'Incentive End Date', 'Incentive Commission Rate', 'Price During Incentive'],
        ['Approved', '123', 'X230-256GB-GRAY-W1', '11/05/2026', '12/31/2026', '2%', '769']]).breaks;
      const at = (price) => P.wmCommission({ listing: { sku: 'X230-256GB-GRAY-W1', lwSku: 'X230-256GB-GRAY' }, price, typed: null, breaks: brk, st, day: '2026-12-11' });
      check('pricing: the page and the main process agree on profit and floor',
        JSON.stringify(mine) === JSON.stringify(theirs) && mine[2][0] === 16.06, { mine, theirs });
      check('pricing: a commission break holds at or under its cap, the default above it; typed wins',
        at(749).pct === 2 && at(749).src === 'break' && at(790).pct === st.wmTablet && !!at(790).missed
          && P.wmCommission({ listing: { sku: 'A' }, price: 10, typed: 5, breaks: brk, st }).pct === 5,
        { a: at(749), b: at(790) });
      // the app's own template of v1.32.236-262 still reads
      const tpl = P.parseBreaks([['Walmart SKU', 'Commission break %', 'Normal commission %', 'Before price', 'Break price', 'Starts', 'Ends'], ['E2E-T1', '4%', '8', '219.99', '199.99', '', ''], ['E2E-T2', '2', '6', '', '', '2026-01-01', '2026-02-01']]).breaks;
      const wmUndated = P.parseBreaks([['Status', 'Walmart SKU', 'Regular Commission Rate', 'Incentive Start Date', 'Incentive End Date', 'Incentive Commission Rate'],
        ['Approved and Active', 'E2E-U1', '8', '', '', '4'], ['Ended', 'E2E-U2', '8', '', '', '4']]).breaks;
      check('pricing: the commission-break template reads like Walmart\'s file; undated rows run when active (or in the template), a past one does not',
        tpl.length === 2 && tpl[0].rate === 4 && tpl[0].regular === 8 && tpl[0].cap === 199.99 && tpl[0].before === 219.99 && !!P.breakFor(tpl, { sku: 'E2E-T1' }, '2026-12-16') && !P.breakFor(tpl, { sku: 'E2E-T2' }, '2026-12-16')
          && !!P.breakFor(wmUndated, { sku: 'E2E-U1' }, '2026-12-16') && !P.breakFor(wmUndated, { sku: 'E2E-U2' }, '2026-12-16'), { tpl, wmUndated });
      // the template is the account managers' own file (owner 2026-12-18:
      // "This is the real template for the Commission Breaks"): rows by Item
      // ID and condition, no SKU; a break reaches the listing on that Item ID
      // in that condition only (an item's new and open-box offers share it)
      const wmf = P.parseBreaks([P.CB_TEMPLATE,
        ['US', '19199350892', '19199350892', '1', '10001467995', '8', '', '949.00', '2026-11-05 00:00:00', '2026-12-05 23:59:59', '4', '', '899.99'],
        ['US', '19199350892', '19199350892', '9', '10001467995', '8', '', '900.00', '2026-11-05 00:00:00', '2026-12-05 23:59:59', '2', '', '850.00']]).breaks;
      const hit = (sku, lw, d) => P.breakFor(wmf, { sku, lwSku: lw, itemId: '19199350892' }, d || '2026-11-20');
      check('pricing: Walmart\'s commission-break file is the template; a row reaches the listing on its Item ID in its condition (1 new, 9 open box)',
        P.CB_TEMPLATE.length === 13 && P.CB_TEMPLATE[2] === 'Item ID' && P.CB_TEMPLATE[12] === 'Price During Incentive'
          && wmf.length === 2 && wmf[0].itemId === '19199350892' && wmf[0].cond === '1' && wmf[0].rate === 4 && wmf[0].regular === 8 && wmf[0].cap === 899.99 && wmf[0].before === 949 && wmf[0].start === '2026-11-05' && wmf[0].end === '2026-12-05'
          && hit('X230-256GB-GRAY-W1', 'X230-256GB-GRAY').rate === 4 && hit('OPEN-BOX-X230-256GB-GRAY-W1', 'OPEN-BOX-X230-256GB-GRAY').rate === 2
          && !hit('USED-X230-256GB-GRAY-W1', 'USED-X230-256GB-GRAY') && !hit('X230-256GB-GRAY-W1', 'X230-256GB-GRAY', '2026-12-06')
          && !P.breakFor(wmf, { sku: 'X230-256GB-GRAY-W1', lwSku: 'X230-256GB-GRAY', itemId: '555' }, '2026-11-20'), { wmf });
      // Walmart Listing Browser's price list (owner 2026-12-22): no dates, no
      // condition; the open-box SKU shares the new one's Item ID
      const inc = P.parseBreaks([['SKU', 'Item ID', 'Before Price', 'During Incentive', '$ Change', '% Change', 'Regular Commission', 'During Incentive Commission', 'Cost', 'Shipping', 'Profit'],
        ['SM-X133-64GB-GREY', '17977102065', '140.99', '134.99', '-6', '-4.3', '6', '2', '0', '0', '132.29'],
        ['OPEN-BOX-X133-64GB-GRAY', '17977102065', '0', '124.99', '124.99', '0', '6', '2', '0', '0', '122.49']]).breaks || [];
      const incAt = (sku) => P.breakFor(inc, { sku, itemId: '17977102065' }, '2026-12-22');
      check('pricing: the incentive price list imports as commission breaks; new and open box on one Item ID keep their own price',
        inc.length === 2 && inc[0].rate === 2 && inc[0].regular === 6 && inc[0].cap === 134.99 && inc[0].before === 140.99 && inc[0].open === true && inc[1].before === undefined
          && incAt('SM-X133-64GB-GREY').cap === 134.99 && incAt('OPEN-BOX-X133-64GB-GRAY').cap === 124.99 && incAt('OPEN-BOX-OTHER').cap === 124.99 && !incAt('USED-X133-64GB-GRAY'), { inc });
      // CB Creation (owner 2026-12-22): the drafts, the suggested Before and
      // the account managers' file
      const C = require('./cbsheet.js');
      const sg = [139.99, 419.99, 134.99, 1020, 95.9].map(C.suggest);
      const sgPage = await exec('[139.99, 419.99, 134.99, 1020, 95.9].map(cbSuggest)');
      check('cb creation: the page and the main process suggest the same Before, the smallest .99 that is at least 4.1% over', JSON.stringify(sg) === JSON.stringify(sgPage) && sg[0] === 145.99 && sg[1] === 437.99
        && [139.99, 419.99, 134.99, 1020, 95.9].every((d, i) => C.change(sg[i], d) >= 4.1 && C.change(sg[i] - 1, d) < 4.1), { sg, sgPage });
      const kinds = { 'A9+ 64GB with Case': 'tablet', 'S9+ FE BLACK 128GB': 'tablet', 'Active5 Pro 5G-INTL': 'tablet', 'SM-X133-64GB-GREY': 'tablet', 'OPEN-BOX-X230-128GB-GRAY': 'tablet', 'A15-128GB-BLACK': 'phone', 'S24FE128GBBLK': 'phone', 'S25+ 256GB': 'phone', 'S26-256GB-BLACK': 'phone', 'HKOS9BLKAM-1': 'other' };
      check('pricing: tablets, phones and the rest are told apart by SKU, and each gets its break commission', Object.entries(kinds).every(([s, k]) => P.kindOf(s) === k && C.rate(s) === (k === 'tablet' ? 2 : 4)), Object.keys(kinds).map(s => [s, P.kindOf(s), C.rate(s)]));
      const cbf = path.join(require('os').tmpdir(), `cb-${process.pid}.xlsx`);
      const cbRowsIn = [{ sku: 'X133-64GB-SILVER-1', itemId: '21107613528', before: 145.99, during: 139.99 }, { sku: 'OPEN-BOX-S26-256GB-BLACK', itemId: '20387563004', before: 731.99, during: 699.99 },
        { sku: 'X133-LOW', itemId: '555555', before: 141, during: 139.99 }, { sku: 'X133-NOID', itemId: '', before: 145.99, during: 139.99 }];
      fs.writeFileSync(cbf, C.workbook(cbRowsIn, st));
      const cbBack = P.parseBreaks(require('./shipfile.js').fileSheets(cbf)[0]).breaks || [];
      fs.rmSync(cbf, { force: true });
      check('cb creation: the file holds only ready lines, by Item ID, with condition and both commissions', cbBack.length === 2
        && cbBack[0].itemId === '21107613528' && cbBack[0].cond === '1' && cbBack[0].regular === 6 && cbBack[0].rate === 2 && cbBack[0].before === 145.99 && cbBack[0].cap === 139.99
        && cbBack[1].itemId === '20387563004' && cbBack[1].cond === '9' && cbBack[1].regular === 8 && cbBack[1].rate === 4, cbBack);
      const cutIn = [C.clean({ sku: 'X133-64GB-SILVER-1', cut: '3%' }), C.clean({ sku: 'X133-64GB-SILVER-1', cut: 2 }), C.clean({ sku: 'X133-64GB-SILVER-1', cut: '' }), C.clean({ sku: 'X133-64GB-SILVER-1', cut: 0 })].map(r => r.cut);
      check('cb creation: a commission typed for one line goes in the file; the usual one or an empty box is not kept', JSON.stringify(cutIn) === '[3,null,null,0]'
        && C.fileRows([{ ...cbRowsIn[0], cut: 3 }, { ...cbRowsIn[1], cut: 0 }, cbRowsIn[0]], st).map(r => r[10]).join() === '3,0,2', cutIn);
      // deal files are no longer imported (owner 2026-12-17: "The only thing
      // worth importing is the account manager approved commission break"):
      // a listing's leftover deal never changes its commission
      const pageDeal = await exec(`[prWmPct({ wmDefault: 6 }, { sku: 'E2E', deal: { fee: 1 }, brk: { rate: 2, cap: 900 } }, 749), prWmPct({ wmDefault: 6 }, { sku: 'E2E', typed: 4, deal: { fee: 1 } }, 749)]`);
      check('pricing: no deal import; the break and a typed commission stand, an old deal fee is ignored',
        !P.parseDeals && !P.dealFor && JSON.stringify(pageDeal) === '[2,4]', pageDeal);
      const lab = [...Array(12)].map((_, i) => ({ cost: i < 7 ? 10 : 50, channel: 'walmart', day: '2026-12-1' + (i % 10) })).concat([{ cost: 7, channel: 'ebay' }]);
      check('pricing: shipping is the average of the last 7 labels on that channel, else the default',
        P.shipFor('X230-256GB-GRAY', { labels: lab, channel: 'walmart', st }).ship === 10 && P.shipFor('X230-256GB-GRAY', { labels: lab, channel: 'walmart', st }).last.length === 7 && P.shipFor('X230-256GB-GRAY', { labels: lab, channel: 'ebay', st }).ship === 7
          && P.shipFor('X230-256GB-GRAY', { labels: lab, channel: 'temu', st }).ship === st.shipTablet && P.shipFor('A16-128GB-BLACK', { typed: 4, labels: lab, st }).ship === 4);
      const inv610 = { stockItemId: 's610', sku: 'X610-128GB-BLACK' };
      const miss = P.wmMissing([{ sku: 'S9+ FE BLACK 128GB', linked: true, linkedItemId: 's610' }, { sku: 'X610-128GB-BLACK-INTL-VER ', linked: true, linkedItemId: 's610' },
        { sku: 'X230-256GB-GRAY-W1', linked: true, linkedItemId: 's230' }, { sku: 'UNLINKED-1', linked: false }], new Set(['X230-256GB-GRAY-W1']), new Map([['s610', inv610], ['s230', { stockItemId: 's230' }]]));
      check('pricing: Walmart listings Linnworks links but Pricing Insights left out are found by SKU',
        miss.size === 2 && miss.has('S9+ FE BLACK 128GB') && miss.get('X610-128GB-BLACK-INTL-VER').inv === inv610, [...miss.keys()]);
      const ls = P.lastSold([{ processedOn: '2026-12-01T10:00:00Z', qty: 1, revenue: 250 }, { processedOn: '2026-12-10T10:00:00Z', qty: 2, revenue: 519.98 }, { processedOn: '2026-12-12T10:00:00Z', qty: 1, revenue: 0 }]);
      check('pricing: an eBay / Temu listing with no Linnworks price takes its last paid sale',
        ls && ls.price === 259.99 && ls.on === '2026-12-10T10:00:00Z' && P.lastSold([]) === null, ls);
    }
    await exec(`
      const m = document.querySelector('.ws-emenu'); if (m) m.remove();
      wsReset();
      rvCreate = window.__rvOrig2; wsLookupApi = window.__wlOrig;
      recvItems = null; recvBySku = null; recvByBarcode = null; recvLookup = null;
      0;`);
    // (returns:create's relaxed PO rule can't be hit here — the e2e
    // profile runs capture-only, which gates the handler before it)
    // 24c. Receive commits price + dispute settlement through the
    // returns:create engine and CLOSES the popup — no async errors
    await exec(`
      window.__err = ''; window.addEventListener('error', (e) => { window.__err += String(e.error && e.error.stack || e.message) + ' | '; });
      window.addEventListener('unhandledrejection', (e) => { window.__err += 'REJ:' + String(e.reason && e.reason.stack || e.reason) + ' | '; });
      window.__rvOrig = rvCreate;
      window.__rvGot = null;
      rvCreate = async (p) => { window.__rvGot = p; return { ok: true, id: 999 }; };
      retOpenRecv();
      rv.unmatched = false; rv.orderId = 'oid-9'; rv.source = 'WALMART';
      $('rvPo').value = '119999000000001'; rvLastLookup = '119999000000001';
      rv.items = [{ sku: 'S25-128GB-NAVY', title: '', price: 1, quantity: 1, targets: null }];
      rv.received = [false];
      rvLoadItemAt(0);
      $('rvPrice').value = '150'; $('rvBy').value = 'IM';
      $('rvSave').click(); 0;`);
    // commit -> close is async: poll instead of a fixed sleep (flaked at
    // fixed sleeps under load, 2026-08-14)
    for (let w = 0; w < 40; w++) {
      await sleep(200);
      if (await exec(`!document.querySelector('#retRecvDialog[open]')`)) break;
    }
    const rvGot = await exec(`window.__rvGot`);
    check('Receive commits the price through returns:create',
      rvGot && rvGot.orderNumber === '119999000000001' && rvGot.items.length === 1
        && rvGot.items[0].price === 150
        && rvGot.items[0].targetSku === 'S25-128GB-NAVY',
      rvGot);
    const rvClosed = await exec(`[!document.querySelector('#retRecvDialog[open]'), String(window.__err || '')]`);
    check('Receive closes the popup after the commit, no async errors',
      rvClosed[0] === true && rvClosed[1] === '', rvClosed);
    await exec(`rvCreate = window.__rvOrig; if (document.querySelector('#retRecvDialog[open]')) $('retRecvDialog').close(); 0;`);
    // 24e. in-place editing (owner 2026-09-07, the pencil popup retired):
    // clicking a cell swaps in an editor prefilled with the cell's value,
    // Escape cancels it back to display
    await exec(`document.querySelector('#retPastBox tr.ret-past-tr td[data-edit="units"]').click()`);
    await sleep(150);
    let inline = await exec(`[
      !!document.querySelector('#retPastBox td[data-edit="units"] .ret-ein'),
      (document.querySelector('#retPastBox td[data-edit="units"] .ret-ein') || {}).value || '',
    ]`);
    check('clicking a log cell opens the in-place editor prefilled',
      inline[0] === true && inline[1] === '2', inline);
    await exec(`document.querySelector('#retPastBox td[data-edit="units"] .ret-ein')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(150);
    inline = await exec(`[
      !!document.querySelector('#retPastBox .ret-ein'),
      (document.querySelector('#retPastBox .ret-cell-units') || {}).textContent || '',
    ]`);
    check('Escape cancels the editor back to the display value',
      inline[0] === false && inline[1] === '2', inline);
    // Enter saves through the SAME qty-aware corrections engine the popup
    // used — the payload carries the whole row with the edit swapped in
    await exec(`
      window.__reOrig = retEditApi;
      window.__reGot = null;
      retEditApi = async (p) => { window.__reGot = p; return { ok: true, stockNote: '' }; };
      document.querySelector('#retPastBox tr.ret-past-tr td[data-edit="units"]').click(); 0;`);
    await sleep(150);
    await exec(`(() => {
      const ein = document.querySelector('#retPastBox td[data-edit="units"] .ret-ein');
      ein.value = '3';
      ein.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    })()`);
    await sleep(250);
    const reGot = await exec(`window.__reGot`);
    check('an inline edit saves the full row through returns:editUnit',
      reGot && reGot.po === 'WMR-REMOVAL-7788' && reGot.units === '3'
        && reGot.sku === 'S25-128GB-NAVY' && reGot.condition === 'openbox'
        && reGot.price === 189.99 && reGot.receivedBy === 'IM',
      reGot);
    await exec(`retEditApi = window.__reOrig; 0;`);
    // the condition cell edits through a compact 5-pill menu that floats
    // over the table (owner-picked pop-over, 2026-09-21), so it hangs off
    // the body, not the cell
    await exec(`loadRetPast()`);
    await sleep(250);
    await exec(`document.querySelector('#retPastBox tr.ret-past-tr td[data-edit="condition"]').click()`);
    await sleep(150);
    const condMenu = await exec(`[
      document.querySelectorAll('body > .ret-emenu-pop .ret-emi').length,
      (document.querySelector('body > .ret-emenu-pop .ret-emi.is-sel') || { dataset: {} }).dataset.cond || '',
      document.querySelectorAll('#retPastBox .ret-emenu').length,
    ]`);
    check('the condition cell edits through the 5-pill menu, current one marked',
      condMenu[0] === 5 && condMenu[1] === 'openbox' && condMenu[2] === 0, condMenu);
    await exec(`document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))`);
    await sleep(150);
    // 24e-scrap. turning a logged line Scrap asks for its serial first and
    // saves the condition and the serial-led note together (owner 2026-12-04)
    await exec(`
      window.__reOrig = retEditApi;
      window.__reGot = null;
      retEditApi = async (p) => { window.__reGot = p; return { ok: true, stockNote: '' }; };
      window.__snEntry = retLogAll.find(x => x.ii >= 0 && x.i.sku && x.i.condition !== 'scrap');
      window.__snOldNote = String(window.__snEntry.i.note || '').trim();
      retSaveCond(window.__snEntry, 'scrap'); 0;`);
    await sleep(200);
    let snAsk = await exec(`[!!document.querySelector('.ret-snbox'), window.__reGot,
      (function () { const i = document.querySelector('.ret-snbox .ret-snin'); if (!i) return ''; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return document.querySelector('.ret-snbox') ? document.querySelector('.ret-snbox').className : 'gone'; })(),
      window.__reGot]`);
    check('a logged line turned Scrap asks for the serial; Enter with none stays open, red, nothing saved',
      snAsk[0] === true && snAsk[1] === null && /is-bad/.test(snAsk[2]) && snAsk[3] === null, snAsk);
    await exec(`(() => {
      const i = document.querySelector('.ret-snbox .ret-snin');
      i.value = '352099001761481';
      i.dispatchEvent(new Event('input', { bubbles: true }));
      i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    })()`);
    await sleep(250);
    snAsk = await exec(`[window.__reGot, !!document.querySelector('.ret-snbox'), window.__snOldNote]`);
    check('the serial + Enter saves Scrap with the serial in front of the old note',
      snAsk[0] && snAsk[0].condition === 'scrap' && snAsk[1] === false
        && snAsk[0].note === ['352099001761481', snAsk[2]].filter(Boolean).join(' '),
      snAsk);
    // a Scrap line keeps its serial: a note edit that drops it is refused,
    // while an older Scrap line that never had one still edits freely
    await exec(`
      window.__reGot = null;
      window.__snSaved = (async () => {
        const base = { r: window.__snEntry.r, ii: window.__snEntry.ii };
        await retSaveEdit({ ...base, i: { ...window.__snEntry.i, condition: 'scrap', note: 'R58N30ABCDE locked' } }, 'note', 'locked');
        const refused = window.__reGot;
        await retSaveEdit({ ...base, i: { ...window.__snEntry.i, condition: 'scrap', note: 'bricked' } }, 'note', 'bricked, parts only');
        return [refused, window.__reGot && window.__reGot.note];
      })(); 0;`);
    await sleep(300);
    const snKeep = await exec(`window.__snSaved`);
    check('a Scrap note cannot lose its serial; an older Scrap line with none still edits',
      snKeep[0] === null && snKeep[1] === 'bricked, parts only', snKeep);
    await exec(`retEditApi = window.__reOrig; 0;`);
    // the Receive popup (Recovery opens it) holds Scrap to the same rule
    await exec(`
      window.__rvOrig3 = rvCreate;
      window.__rvGot3 = null;
      rvCreate = async (p) => { window.__rvGot3 = p; return { ok: true, id: 996 }; };
      retOpenRecv();
      rv.sku = 'S25-128GB-NAVY'; $('rvSku').value = 'S25-128GB-NAVY';
      rv.targets = { scrap: 'SCRAP-S25-128GB-NAVY' };
      document.querySelector('#rvPills [data-cond="scrap"]').click();
      $('rvSave').click(); 0;`);
    await sleep(250);
    let snPop = await exec(`[window.__rvGot3, $('rvNote').className, !!document.querySelector('#retRecvDialog[open]')]`);
    check('popup: Scrap with no serial in Notes is refused and the Notes box is marked',
      snPop[0] === null && /is-bad/.test(snPop[1]) && snPop[2] === true, snPop);
    await exec(`$('rvNote').value = 'R58N30ABCDE'; $('rvNote').dispatchEvent(new Event('input', { bubbles: true })); $('rvSave').click(); 0;`);
    for (let w = 0; w < 20 && !(await exec(`window.__rvGot3`)); w++) await sleep(150);
    snPop = await exec(`window.__rvGot3`);
    check('popup: with the serial in Notes the Scrap line saves',
      snPop && snPop.items[0].condition === 'scrap' && snPop.items[0].note === 'R58N30ABCDE'
        && snPop.items[0].targetSku === 'SCRAP-S25-128GB-NAVY',
      snPop);
    await exec(`rvCreate = window.__rvOrig3; if (document.querySelector('#retRecvDialog[open]')) $('retRecvDialog').close(); 0;`);
    await sleep(100);
    // 24f. a condition with no listing opens the create-or-pick dialog —
    // and the suggested name strips the affix the SKU already carries
    await exec(`
      recvItems = [{ sku: 'OPEN-BOX-X1', title: 'X1 open box', barcode: '' }];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map();
      recvLookup = 'ready';
      openRetCondFix({ i: { sku: 'OPEN-BOX-X1', condition: 'new' }, r: {}, ii: 0 }, 'used'); 0;`);
    await sleep(150);
    const condFix = await exec(`[
      !!document.querySelector('#retCondDialog[open]'),
      $('retCondCreate').hidden,
      $('retCondCreate').textContent,
      !!document.querySelector('.retcond-combo .combo-list'),
    ]`);
    check('missing-listing dialog: affix-stripped footer create, pick search',
      condFix[0] === true
        && condFix[1] === false && /Create USED-X1$/.test((condFix[2] || '').trim())
        && condFix[3] === true,
      condFix);
    await exec(`$('retCondDialog').close(); recvItems = null; recvBySku = null; recvByBarcode = null; recvLookup = null; 0;`);

    // 24g. returns-history import: units count from the ROWS (owner
    // 2026-09-09: an order of 12 with 12 rows is 12 units, never 144)
    {
      const ri = require('./returns-import');
      const rows = [
        ['PO #', 'Customer Name', 'Tracking #', 'Date Received', 'Returned SKU', 'Price', 'Received By', 'Dispute Settlement Amount'],
        ['119000000000001', 'Ann A', '5.28846386026E11', '', 'SM-X133-64GB-GREY', '$127.49', '', 'case open'],
        ['119000000000001', 'Ann A', '', '', 'SM-X133-64GB-GREY', '127.49', '', ''],
        ['119000000000002', 'Bob B', '532312595932.0', '', 'TABA9+64GB', '183.99', '', '45.50'],
        ['', 'Cara C', '', '', 'X1', '10', '', ''],
      ];
      const recs = ri.parseReturnsRows(rows);
      check('import parse: unit rows read, refs normalized, comments become notes',
        recs.length === 4 && recs[0].tracking === '528846386026' && recs[2].tracking === '532312595932'
          && recs[0].note === 'case open' && recs[0].settle === 0 && recs[2].settle === 45.5
          && recs[0].price === 127.49, recs);
      const ents = ri.collapseReturns(recs);
      const a = ents.find(e => e.po === '119000000000001');
      check('import collapse: duplicate PO+SKU rows become one entry with units',
        ents.length === 3 && a && a.units === 2 && a.tracking === '528846386026'
          && a.note === 'case open' && ents.find(e => !e.po).customer === 'Cara C', ents);
    }
    // the Import button is retired (owner 2026-09-14) — the parse/collapse
    // engine above keeps its checks; the dialog has no UI entry point now
    check('Import button retired from the returns bar',
      (await exec(`!$('retImportBtn')`)) === true);

    // 24h. the missing-listings slider: one gap at a time, affix-stripped
    // create suggestions, Skip advances, the tally closes it out
    await exec(`
      window.__fixOrig = retFixGapsApi;
      recvItems = [{ sku: 'BASE-Y7', title: 'Y7 base', barcode: '' }];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map();
      recvLookup = 'ready';
      retFixGapsApi = async () => ({ ok: true, relinked: 0, gaps: [
        { sku: 'OPEN-BOX-BASE-X9', condition: 'openbox', units: 2, entries: 2, customer: 'Ann A' },
        { sku: 'BASE-Y7', condition: 'used', units: 1, entries: 1, customer: 'Bob B' },
      ] });
      retFixOpenIfNeeded(); 0;`);
    await sleep(300);
    const fix1 = await exec(`[
      !!document.querySelector('#retFixDialog[open]'),
      $('retFixN').textContent,
      $('retFixSku').textContent,
      $('retFixCreate').textContent.trim(),
      $('retFixCtx').textContent,
    ]`);
    check('slider opens on gap 1 with an affix-stripped create suggestion',
      fix1[0] === true && fix1[1] === '1 / 2' && fix1[2] === 'OPEN-BOX-BASE-X9'
        && /Create OPEN-BOX-BASE-X9$/.test(fix1[3]) && /2 units/.test(fix1[4]), fix1);
    await exec(`$('retFixSkip').click(); 0;`);
    await sleep(150);
    const fix2 = await exec(`[$('retFixN').textContent, $('retFixSku').textContent, $('retFixCreate').textContent.trim()]`);
    check('Skip advances to gap 2 (USED- prefix suggestion)',
      fix2[0] === '2 / 2' && fix2[1] === 'BASE-Y7' && /Create USED-BASE-Y7$/.test(fix2[2]), fix2);
    await exec(`$('retFixSkip').click(); 0;`);
    await sleep(150);
    const fixDone = await exec(`[
      $('retFixDone').hidden,
      $('retFixDoneH').textContent,
      $('retFixTally').textContent,
      $('retFixClose').hidden,
    ]`);
    check('all handled: the tally view with Done',
      fixDone[0] === false && fixDone[1] === 'All 2 handled'
        && /2 skipped/.test(fixDone[2]) && fixDone[3] === false, fixDone);
    await exec(`$('retFixClose').click();
      retFixGapsApi = window.__fixOrig;
      recvItems = null; recvBySku = null; recvByBarcode = null; recvLookup = null; 0;`);
    const fixClosed = await exec(`[!document.querySelector('#retFixDialog[open]')]`);
    check('Done closes the slider', fixClosed[0] === true, fixClosed);

    // 24d. disputes card: a "case:" note makes a pending dispute; resolved
    // notes leave the card
    db.createReturn({
      orderNumber: 'WMR-DISPUTE-1', source: '', customer: '', note: '', unmatched: true,
      tracking: '', receivedBy: 'IM',
      items: [{ sku: 'S25-128GB-NAVY', condition: 'new', targetSku: 'S25-128GB-NAVY', qty: 1, price: 100, note: 'fake item — case: 88421' }],
    });
    db.createReturn({
      orderNumber: 'WMR-DISPUTE-2', source: '', customer: '', note: '', unmatched: true,
      tracking: '', receivedBy: 'IM',
      items: [{ sku: 'S25-128GB-NAVY', condition: 'new', targetSku: 'S25-128GB-NAVY', qty: 1, price: 100, note: 'case: 999 — resolved' }],
    });
    await exec('loadRetPast()');
    await sleep(250);
    // V1: the card waits behind the bar chip — hidden until the chip is
    // clicked, but its rows render regardless (the resolve button works)
    const disp = await exec(`[
      $('retDisputes').hidden,
      (document.querySelector('#retChips [data-chip="disp"]') || {}).textContent || '',
      document.querySelectorAll('#retDisputes .ret-todo-row').length,
      ($('retDisputes').textContent || '').includes('88421'),
      ($('retDisputes').textContent || '').includes('999'),
      !!document.querySelector('#retDisputes [data-dispdone]'),
    ]`);
    check('disputes wait behind the bar chip, open cases only, with resolve',
      disp[0] === true && /1 dispute open/.test(disp[1]) && disp[2] === 1
        && disp[3] === true && disp[4] === false && disp[5] === true,
      disp);
    await exec(`document.querySelector('#retChips [data-chip="disp"]').click()`);
    const dispOpen = await exec(`!$('retDisputes').hidden`);
    check('the dispute chip expands the card', dispOpen === true, dispOpen);
    await exec(`document.querySelector('#retChips [data-chip="disp"]').click(); 0;`);

    // 25. new returns handlers refuse in capture-only mode
    res = await exec(`api.returnsTargets('S25-128GB-NAVY')`);
    check('returns:targets refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec('api.returnsMappings()');
    check('returns:mappings refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.returnsMapSet('A', 'openbox', 'B')`);
    check('returns:mapSet refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.returnsMapDelete('A', 'openbox')`);
    check('returns:mapDelete refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);

    // 26. marketplace browser pane: refusals + safe no-ops in capture-only
    res = await exec(`api.browserOpen('119121297240391', 'walmart')`);
    check('browser:open refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.browserLayout({ visible: true, x: 0, y: 0, width: 300, height: 300 })`);
    check('browser:layout stays hidden in capture-only mode', res && res.ok === true && res.visible === false, res);
    res = await exec(`api.browserNav('back')`);
    check('browser:nav safe with no pane', res && res.ok === false, res);

    // 27. New SKU: capture-only refusal + offline dialog validation
    res = await exec(`api.createSku({ sku: 'TEST-1', title: 'Test', qty: 0 })`);
    check('stock:createSku refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.createSkus([{ sku: 'TEST-1', title: 'Test' }])`);
    check('stock:createSkus refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    const bsk = await exec(`(() => { bskuOpen(); bskuFill([{ sku: 'NEW-ONE', title: 'New one' }, { sku: 'BAD SKU', title: 'x' }, { sku: 'NEW-ONE', title: 'again' }, { sku: 'NO-TITLE' }]);
      const st = [...document.querySelectorAll('#bskuRows .bsku-st')].map(e => e.textContent);
      const titled = document.querySelectorAll('#bskuRows [data-bk="title"]')[3].value;
      const btn = $('bskuCreate').textContent; $('bskuDialog').close(); return { st, titled, btn }; })()`);
    check('Create SKUs: lines checked live, a missing title filled from the SKU',
      bsk && bsk.st[0] === 'Ready' && /Letters/.test(bsk.st[1]) && /Twice/.test(bsk.st[2]) && bsk.st[3] === 'Ready' && /No Title/i.test(bsk.titled) && bsk.btn === 'Create 2 SKUs', bsk);
    {
      const bs = require('./bulkskus.js');
      const tpl = bs.rowsFromSheet([['SKU', 'Title', 'Barcode (optional)', 'Retail (optional)', 'Cost (optional)', 'Description (optional)'], ['a-1', 'One', '', '', 5, 'Gray.\r\nWith charger.'], ['A-2', 'Two', '', '', '', '']]);
      const old = bs.rowsFromSheet([['SKU', 'Description'], ['A-3', 'Its name']]);
      check('Create SKUs: a sheet\'s Description is read beside its Title; with no Title column it is still the title',
        tpl[0].sku === 'A-1' && tpl[0].title === 'One' && tpl[0].cost === 5 && tpl[0].desc === 'Gray.\nWith charger.' && tpl[1].desc === '' && !bs.lineProblem(tpl[1])
          && old[0].title === 'Its name' && old[0].desc === '' && /2,000/.test(bs.lineProblem({ ...tpl[0], desc: 'x'.repeat(2001) })), { tpl, old });
      const cells = await exec(`bskuCells('A-1\\tOne 8.0" tab\\t\\t\\t\\t"Gray.\\nSays ""new""."\\r\\nA-2\\tTwo\\r\\n')`);
      check('Create SKUs: pasted cells keep a description\'s line break in its own line',
        cells.length === 2 && cells[0].length === 6 && cells[0][1] === 'One 8.0" tab' && cells[0][5] === 'Gray.\nSays "new".' && cells[1].join() === 'A-2,Two', cells);
    }
    const invList = JSON.stringify([{ sku: 'S25-128GB-NAVY' }]);
    const v = await exec(`[
      validateNewSku({ sku: '', title: 'T', qty: 0 }, ${invList}),
      validateNewSku({ sku: 'A-1', title: '', qty: 0 }, ${invList}),
      validateNewSku({ sku: 'bad sku!', title: 'T', qty: 0 }, ${invList}),
      validateNewSku({ sku: 's25-128gb-navy', title: 'T', qty: 0 }, ${invList}),
      validateNewSku({ sku: 'A-1', title: 'T', qty: -2 }, ${invList}),
      validateNewSku({ sku: 'A-1', title: 'T', qty: 3 }, ${invList}),
      validateNewSku({ sku: 'a-1', title: 'T', qty: '' }, ${invList}),
    ]`);
    check('new-SKU validation: required fields, charset, case-blind dupes, qty',
      /required/i.test(v[0]) && /required/i.test(v[1]) && /letters/i.test(v[2])
        && /already exists/i.test(v[3]) && /whole number/i.test(v[4])
        && v[5] === '' && v[6] === '',
      v);

    // 28. ship-by due logic (pure, pinned clock) + cutoff formatting
    const dueChecks = await exec(`(() => {
      const now = new Date('2026-08-01T14:00:00');
      return [
        dueInfo('2026-07-30T00:00:00', '16:00', now),
        dueInfo('2026-08-01T20:00:00', '16:00', now),
        dueInfo('2026-08-01T20:00:00', '16:00', new Date('2026-08-01T15:10:00')),
        dueInfo('2026-08-05T00:00:00', '16:00', now),
        dueInfo('', '16:00', now),
        dueInfo('1899-12-30T00:00:00', '16:00', now),
        fmtCutoff('16:00'),
        fmtCutoff('9:30'),
      ];
    })()`);
    check('due chips: overdue / amber / red near cutoff / future+unset clean',
      dueChecks[0] && dueChecks[0].label === 'Overdue' && dueChecks[0].overdue === true
        && dueChecks[1] && dueChecks[1].label === 'Due today' && dueChecks[1].urgent === false
        && dueChecks[2] && dueChecks[2].urgent === true
        && dueChecks[3] === null && dueChecks[4] === null && dueChecks[5] === null,
      dueChecks);
    check('cutoff formats as a 12h clock', dueChecks[6] === '4:00 PM' && dueChecks[7] === '9:30 AM',
      [dueChecks[6], dueChecks[7]]);

    // 29. seeded queue: chips + filter + header show; ordering stays pure
    // newest-first (due urgency never re-sorts the rows)
    await exec(`
      state.orderMeta['02-12345-67890'] = { source: 'EBAY', despatchBy: '2020-01-02T00:00:00',
        items: [{ sku: 'S25-128GB-NAVY', qty: 2, title: 'Galaxy S25', img: '' }] };
      state.shipCutoff = '16:00';
      render();
    `);
    const queueBits = await exec(`[
      !!document.querySelector('#rowsBody .due-chip'),
      !!document.querySelector('#rowsBody .qty-chip'),
      !document.querySelector('#channelChips .chip-due'), // filter chip removed 2026-08-06
      document.querySelector('#rowsBody tr td.cell-order .order-num').dataset.po,
      $('dueHeader').hidden,
      document.querySelector('#rowsBody tr:first-child td.cell-gutter').textContent,
      document.querySelector('#rowsBody tr:last-child td.cell-gutter').textContent,
    ]`);
    // the ebay row is both the newest capture AND the overdue one, so the top
    // slot proves newest-first (the due seed must not have re-sorted anything)
    check('queue shows due + qty chips (no Due-today filter), newest on top',
      queueBits[0] === true && queueBits[1] === true && queueBits[2] === true
        && queueBits[3] === '02-12345-67890' && queueBits[4] === true, // the "due by" headline left with the Orders restyle (2026-10-14)
      queueBits);
    check('gutter numbers follow display order: top = count, bottom = 1',
      queueBits[5] === '2' && queueBits[6] === '1',
      [queueBits[5], queueBits[6]]);

    // 30. browser pane loading screen: show -> fail -> retry-clear (DOM side)
    await exec(`bShowLoading('Opening order 119121415476080'); $('bLoadDomain').textContent = 'seller.walmart.com';`);
    let lp = await exec(`[!$('bLoadPanel').hidden, $('bLoadLabel').textContent, bLoad.active, !$('bLoadSpin').hidden]`);
    check('loading panel shows with PO label + spinner',
      lp[0] === true && /119121415476080/.test(lp[1]) && lp[2] === true && lp[3] === true, lp);
    await exec(`bShowLoadError('ERR_NAME_NOT_RESOLVED')`);
    lp = await exec(`[!$('bLoadErr').hidden, bLoad.failed, $('bLoadSpin').hidden]`);
    check('failed load swaps to the red retry state', lp[0] === true && lp[1] === true && lp[2] === true, lp);
    await exec('bHideLoading()');
    lp = await exec(`[$('bLoadPanel').hidden, bLoad.active, bLoad.failed]`);
    check('loading panel clears fully', lp[0] === true && lp[1] === false && lp[2] === false, lp);

    // 31. per-order location move: refusal + both affordances render
    res = await exec(`api.moveOrder('119121297240391', 'primary', false)`);
    check('orders:move refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    await exec(`
      state.captureOnly = false;
      state.locations = { primaryName: 'Digital World Shop', fallbackName: 'DropShip', fallbackSet: true };
      state.orderMeta['119121297240391'] = { source: 'WALMART', dropship: true, despatchBy: '', items: [] };
      render();
    `);
    // location-move UI is PARKED: the DS chip renders as a passive badge and
    // no move affordances exist (the IPC surface stays, dormant). The
    // substitution swap on the item line is LIVE again in sync mode.
    const moveBits = await exec(`[
      !!document.querySelector('#rowsBody .badge-dropship'),
      !!document.querySelector('#rowsBody .badge-dropship[data-act]'),
      !!document.querySelector('#rowsBody [data-act="movedropship"]'),
      !!document.querySelector('#rowsBody .item-sub-btn[data-act="substitute"]'),
    ]`);
    check('DS chip is a passive badge and move actions are parked',
      moveBits[0] === true && moveBits[1] === false && moveBits[2] === false,
      moveBits);
    check('substitution swap button renders on the item line in sync mode',
      moveBits[3] === true, moveBits);
    // restore capture-only + drop only the DS seeding (the due/qty seeding
    // from check 29 stays visible for the screenshot pass)
    await exec(`state.captureOnly = true; delete state.orderMeta['119121297240391']; render();`);

    // 31b. SPLIT orders (2026-08-07): one marketplace order split across
    // locations by Linnworks' fulfillment network = one row per part, meta
    // keyed ref#lwOrderId, part badges, and the dedupe sweep spares them
    const sp1 = db.createRow({ channel: 'walmart', orderNumber: '119121888000111', origin: 'linnworks', lwOrderId: 'LW-A' });
    const sp2 = db.createRow({ channel: 'walmart', orderNumber: '119121888000111', origin: 'linnworks', lwOrderId: 'LW-B' });
    check('split parts store their Linnworks order ids',
      sp1.lw_order_id === 'LW-A' && sp2.lw_order_id === 'LW-B'
        && !!db.findByOrderAndPart('119121888000111', 'LW-B'), [sp1.lw_order_id, sp2.lw_order_id]);
    const dd2 = db.dedupeOrderRows();
    check('dedupe sweep never eats split parts',
      !!db.findByOrderAndPart('119121888000111', 'LW-A') && !!db.findByOrderAndPart('119121888000111', 'LW-B'),
      dd2);
    await exec(`
      state.rows.unshift(
        { id: 99101, order_number: '119121888000111', lw_order_id: 'LW-A', channel: 'walmart', status: 'pending', created_at: new Date().toISOString(), serials: [], items: [], tracking: '', notes: '' },
        { id: 99102, order_number: '119121888000111', lw_order_id: 'LW-B', channel: 'walmart', status: 'pending', created_at: new Date().toISOString(), serials: [], items: [], tracking: '', notes: '' });
      state.orderMeta['119121888000111#LW-A'] = { source: 'WALMART', despatchBy: '', split: { part: 1, of: 2 }, items: [{ sku: 'S25-128GB-NAVY', qty: 1, title: '', img: '' }] };
      state.orderMeta['119121888000111#LW-B'] = { source: 'WALMART', despatchBy: '', dropship: true, split: { part: 2, of: 2 }, items: [{ sku: 'X400-64GB-BLACK', qty: 1, title: '', img: '' }] };
      render();
    `);
    const splitBits = await exec(`[
      document.querySelectorAll('#rowsBody .badge-split').length,
      [...document.querySelectorAll('#rowsBody .badge-split')].map(b => b.textContent).join(','),
      [...document.querySelectorAll('#rowsBody tr')].filter(tr => tr.textContent.includes('119121888000111')).length,
      [...document.querySelectorAll('#rowsBody tr')].some(tr => tr.textContent.includes('S25-128GB-NAVY') && tr.textContent.includes('119121888000111')),
      [...document.querySelectorAll('#rowsBody tr')].some(tr => tr.textContent.includes('X400-64GB-BLACK') && tr.textContent.includes('119121888000111')),
    ]`);
    check('split parts render as separate rows with part badges + own items',
      splitBits[0] === 2 && /1\/2/.test(splitBits[1]) && /2\/2/.test(splitBits[1])
        && splitBits[2] === 2 && splitBits[3] === true && splitBits[4] === true,
      splitBits);
    db.deleteRow(sp1.id);
    db.deleteRow(sp2.id);
    await exec(`
      state.rows = state.rows.filter(r => r.order_number !== '119121888000111');
      delete state.orderMeta['119121888000111#LW-A'];
      delete state.orderMeta['119121888000111#LW-B'];
      render();
    `);

    // 32. "shipped different item" substitution: refusal + intent + pill + CSV + clear
    res = await exec(`api.substituteRow(${ebayRow.id}, 'X230-128GB-GRAY', 1, '', false)`);
    check('rows:substitute refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    const noteText = await exec(`subDefaultNote('S25-128GB-NAVY', 'X230-128GB-GRAY')`);
    check('substitution auto-note format', noteText === 'ordered S25-128GB-NAVY, shipped X230-128GB-GRAY', noteText);
    db.setSubstitution(ebayRow.id, 'X230-128GB-GRAY', 2, noteText);
    const subRow = db.getRow(ebayRow.id);
    check('substitution intent saved on the row',
      subRow.sub_sku === 'X230-128GB-GRAY' && subRow.sub_qty === 2 && /shipped X230/.test(subRow.sub_note), subRow);
    await exec(`api.updateRow(${ebayRow.id}, {})`); // pushState -> fresh state + CSV
    await sleep(200);
    const pillBits = await exec(`[
      !!document.querySelector('#rowsBody .sub-pill'),
      (document.querySelector('#rowsBody .sub-pill') || {}).textContent || '',
      !!document.querySelector('#rowsBody button.sub-pill[data-act="substitute"]'),
    ]`);
    check('row shows the SUB pill with SKU and qty',
      pillBits[0] === true && /SUB → X230-128GB-GRAY ×2/.test(pillBits[1]), pillBits);
    check('SUB pill is clickable (opens the substitution dialog)',
      pillBits[2] === true, pillBits);
    state = await exec('api.getState()');
    const csvSub = fs.readFileSync(state.csv.path, 'utf8');
    check('CSV notes column carries the internal SUB marker',
      csvSub.includes('SUB:') && csvSub.includes('shipped X230-128GB-GRAY'), csvSub.split('\r\n')[0]);
    db.setSubstitution(ebayRow.id, '', 0, '');
    await exec(`api.updateRow(${ebayRow.id}, {})`);
    await sleep(200);
    const cleared = await exec(`!!document.querySelector('#rowsBody .sub-pill')`);
    check('clearing the substitution removes the pill', cleared === false, cleared);
    // pending-substitution claims: the app-side "reservation" for substitutes.
    // Counts other unprocessed rows' sub intents per SKU, case-blind, and
    // never counts the row being edited itself.
    const claims = await exec(`(() => {
      const saved = state.rows;
      state.rows = [
        { id: 1, status: 'pending', sub_sku: 'X236-128GB-BLACK', sub_qty: 2 },
        { id: 2, status: 'pending', sub_sku: 'x236-128gb-black', sub_qty: 1 },
        { id: 3, status: 'failed', sub_sku: '' },
      ];
      const n = [
        subPendingClaims('X236-128GB-BLACK', 99), // both rows count
        subPendingClaims('x236-128gb-BLACK', 1),  // own row (qty 2) excluded
        subPendingClaims('X999-NOPE', 99),        // unclaimed SKU
        subPendingClaims('', 99),                 // blank never matches blanks
      ];
      state.rows = saved;
      return n;
    })()`);
    check('pending substitution claims counted per SKU, own row excluded',
      claims[0] === 3 && claims[1] === 1 && claims[2] === 0 && claims[3] === 0, claims);

    // 33. WFS stock view: the chip appears when a WFS location exists in the
    // inventory data, shows only SKUs Walmart holds, and is read-only. The
    // New SKU / Receiving / WFS Shipments buttons are temporarily hidden.
    const wfsView = await exec(`(() => {
      const lvl = (loc, name, n, o) => ({ locationId: loc, locationName: name, stockLevel: n, inOrders: o, due: 0, minimumLevel: 0, available: n - o });
      stockSeed({ ok: true, locationId: 'L1', locationName: 'Digital World Shop', items: [
        { stockItemId: '1', sku: 'S25-128GB-NAVY', title: 'navy', barcode: '', category: '', image: '', levels: [lvl('L1', 'Digital World Shop', 4, 1), lvl('LW', 'WFS FULFILLED', 9, 0)] },
        { stockItemId: '2', sku: 'A16-64GB-BLK', title: 'black', barcode: '', category: '', image: '', levels: [lvl('L1', 'Digital World Shop', 2, 0)] },
      ] });
      renderStockChips();
      const chip = document.querySelector('#stockChips [data-view="wfs"]');
      if (chip) chip.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const wfsCell = document.querySelector('#stockList .stock-num-ro');
      const homeBtn = document.querySelector('#stockList .stock-num-btn');
      const head = document.querySelector('#stockList thead');
      const out = {
        chip: !!chip,
        rows: document.querySelectorAll('#stockList tbody tr').length,
        wfsCount: wfsCell ? wfsCell.textContent.trim() : '',
        homeCount: homeBtn ? homeBtn.textContent.trim() : '',
        homeEditable: !!(homeBtn && homeBtn.dataset.sku === 'S25-128GB-NAVY'),
        headers: head ? head.textContent : '',
        summary: $('stockSummary').textContent,
        hiddenBtns: [$('newSkuBtn').hidden, $('recvBtn').hidden],
        actionsBtn: !$('stockActionsBtn').hidden,
        wfsInActions: (() => { const b = document.querySelector('#stockActionsDlg .tab-menu-item[data-act="wfs"]'); return !!b && !b.hidden && /WFS Shipments/.test(b.textContent); })(),
      };
      stockWfsActive = false; stockCache = null; renderStockChips();
      return out;
    })()`);
    check('WFS view: Walmart-held SKUs only, WFS count read-only, warehouse count editable',
      wfsView.chip === true && wfsView.rows === 1
      && wfsView.wfsCount === '9' && wfsView.homeCount === '4' && wfsView.homeEditable === true
      && /At WFS/.test(wfsView.headers) && /At warehouse/.test(wfsView.headers)
      && /WFS FULFILLED/.test(wfsView.summary), wfsView);
    // WFS Shipments came back 2026-09-09 (owner asked for exactly what it
    // does) and moved into the Actions menu 2026-09-30; New SKU and
    // Receiving stay tucked away
    check('stock toolbar: New SKU / Receiving hidden, WFS Shipments in the Actions menu',
      wfsView.hiddenBtns[0] === true && wfsView.hiddenBtns[1] === true
        && wfsView.actionsBtn === true && wfsView.wfsInActions === true, wfsView);

    // 34. stock minimums: pure crossing engine, capture-only refusal, Low view
    const lows = db.lowStockCrossings([
      { sku: 'A', title: 'a', available: 1, min: 3 },  // below, new -> alerts
      { sku: 'B', title: 'b', available: 5, min: 3 },  // healthy
      { sku: 'C', title: 'c', available: 0, min: 2 },  // below, already latched
      { sku: 'D', title: 'd', available: 0, min: 0 },  // no minimum set: never alerts
    ], { C: true, E: true }); // E recovered since the last pass
    check('lowStockCrossings: one alert per crossing, latch holds, recovery re-arms',
      lows.crossed.length === 1 && lows.crossed[0].sku === 'A'
        && lows.below.A === true && lows.below.C === true
        && lows.below.B === undefined && lows.below.E === undefined,
      lows);
    res = await exec(`api.setStockMin('sid-1', 5)`);
    check('stock:setMin refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    const lowView = await exec(`(() => {
      const lvl = (n, o, m) => [{ locationId: 'L1', locationName: 'Digital World Shop', stockLevel: n, inOrders: o, due: 0, minimumLevel: m, available: n - o }];
      stockSeed({ ok: true, locationId: 'L1', locationName: 'Digital World Shop', items: [
        { stockItemId: '1', sku: 'S25-128GB-NAVY', title: 'navy', barcode: '', category: '', image: '', levels: lvl(2, 1, 5) },
        { stockItemId: '2', sku: 'A16-64GB-BLK', title: 'black', barcode: '', category: '', image: '', levels: lvl(9, 0, 2) },
      ] });
      renderStockChips();
      renderStock();
      const out = {
        // the Low stock CHIP was removed (owner request 2026-08-06) and the
        // Min column left the grid (owner 2026-10-10: "unnecessary"); the
        // red Available tint stays, still driven by each SKU's minimum
        chipGone: !document.querySelector('#stockChips [data-view="low"]'),
        lowRed: !!document.querySelector('#stockList .stock-avail.is-low'),
        minBtn: !!document.querySelector('#stockList .stock-min-btn'),
      };
      stockCache = null; renderStockChips();
      return out;
    })()`);
    check('low stock: chip and Min column removed, red Available tint stays',
      lowView.chipGone === true && lowView.lowRed === true && lowView.minBtn === false,
      lowView);

    // 35. day-over-day sales deltas (the Sales tab itself was removed; its
    // backend stays and feeds the Stock page badges)
    const deltas = await exec(`[
      salesDeltaText(11, 10), salesDeltaText(9, 10), salesDeltaText(5, 5),
      salesDeltaText(3, 0), salesDeltaText(0, 4), salesDeltaText(0, 0),
    ]`);
    check('salesDeltaText: +10% / -10% / flat / new / -100% / nothing',
      deltas[0].text === '+10%' && deltas[0].cls === 'is-pos'
        && deltas[1].text === '-10%' && deltas[1].cls === 'is-neg'
        && deltas[2].text === '0%' && deltas[2].cls === 'is-flat'
        && deltas[3].text === 'new' && deltas[3].cls === 'is-pos'
        && deltas[4].text === '-100%' && deltas[4].cls === 'is-neg'
        && deltas[5] === null,
      deltas);
    res = await exec(`api.salesQuery('2026-08-01', '2026-08-03')`);
    check('sales:query refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);

    // 35b. stock history (owner 2026-09-23): every level write the app makes
    // lands in stock_log with who / which computer; the grid's tray clock
    // and count tooltip read today's summary
    db.logStockChanges([
      { sku: 'sh-test-sku', locationId: 'loc-1', delta: 2, levelAfter: 5, reason: 'return', changeSource: 'Capture Station return', ref: 'PO-77', note: 'new', computer: 'Front desk', by: 'RS' },
      { sku: 'SH-TEST-SKU', locationId: 'loc-1', delta: null, levelAfter: 4, reason: 'set', changeSource: 'Capture Station stock page', note: 'set to 4', computer: 'Office' },
    ]);
    const shRows = db.stockHistory('sh-test-sku');
    check('stock_log: two rows for the SKU, newest first, SKU upper-cased, delta null on a hand-set count',
      shRows.length === 2 && shRows[0].sku === 'SH-TEST-SKU' && shRows[0].reason === 'set' && shRows[0].delta === null
        && shRows[0].level_after === 4 && shRows[1].delta === 2 && shRows[1].ref === 'PO-77' && shRows[1].computer === 'Front desk' && shRows[1].by === 'RS',
      shRows);
    const shToday = db.stockHistoryToday();
    check('stock_log today summary: count 2, last = the hand-set row',
      shToday['SH-TEST-SKU'] && shToday['SH-TEST-SKU'].count === 2 && shToday['SH-TEST-SKU'].lastReason === 'set' && shToday['SH-TEST-SKU'].lastComputer === 'Office',
      shToday['SH-TEST-SKU']);
    // channel links made / removed land as MAPPED / UNMAPPED lines (owner 2026-10-23);
    // dated a month back so the History dialog's last-7-days check never sees them
    db.logStockChanges([
      { sku: 'sh-map-sku', createdAt: new Date(Date.now() - 30 * 86400000).toISOString(), delta: 0, reason: 'mapped', changeSource: 'Capture Station mapping', computer: 'Office', data: { channelSku: 'WM-TABA9-64', source: 'WALMART', subSource: 'Walmart US' } },
      { sku: 'sh-map-sku', createdAt: new Date(Date.now() - 29 * 86400000).toISOString(), delta: 0, reason: 'unmapped', changeSource: 'Capture Station mapping', computer: 'Office', data: { channelSku: 'OLD-EBAY-1', source: 'EBAY', subSource: 'EBAY0' } },
    ]);
    res = await exec(`api.stockHistory('sh-map-sku').then(r => r.rows.map(e => shRowHtml(e, false, false)).join('|'))`);
    check('stock history: MAPPED / UNMAPPED lines name the listing and the channel, no stock move',
      /MAPPED/.test(res) && /linked to<\/span> <span class="mono">WM-TABA9-64<\/span>/.test(res) && /on Walmart \(Walmart US\)/.test(res)
        && /UNMAPPED/.test(res) && /no longer linked to<\/span> <span class="mono">OLD-EBAY-1<\/span>/.test(res) && /on eBay/.test(res) && !/sh-edit-btn/.test(res), res);
    // a Walmart order the app added because Linnworks missed it: the line is
    // dated the moment it was added, and a tag says when the customer ordered
    // (owner 2026-12-07). Times sit at midday UTC so the day is the same in
    // any US time zone.
    res = await exec(`(() => {
      const ev = (source, receivedOn, processedOn, ref) => shSaleEvent({ orderId: 'o-' + ref, sku: 'S26-FE-256GB-PURPLE', qty: 1, source, reference: ref, receivedOn, processedOn });
      const line = (...a) => shRowHtml(ev(...a), false, false);
      const rows = [
        ev('WALMART', '2026-12-07T15:40:00Z', '2026-12-07T15:52:00Z', '129134135404596'),
        ev('WALMART MISSED', '2026-12-04T19:45:00Z', '2026-12-06T13:35:00Z', '129133926289418'),
        ev('WALMART MISSED', '2026-11-30T14:09:00Z', '2026-12-06T13:18:00Z', '129133581911965'),
        ev('WALMART MISSED', '2026-11-10T15:25:00Z', '2026-12-06T13:06:00Z', '129131522884779'),
        ev('WALMART', '2026-12-05T15:00:00Z', '2026-12-05T17:21:00Z', '129134031339885'),
      ];
      shDlg.sku = 'S26-FE-256GB-PURPLE'; shDlg.rows = rows; shDlg.pcs.clear(); shDlg.acts.clear(); shDlg.salesPending = false;
      $('stockHistSku').textContent = shDlg.sku;
      $('stockHistDialog').showModal();
      renderStockHistory();
      const tags = [...document.querySelectorAll('#stockHistBody .sh-mark.is-ord')];
      const cs = tags[0] ? getComputedStyle(tags[0]) : null;
      return {
        missed: line('WALMART MISSED', '2026-11-10T15:25:00Z', '2026-12-06T13:06:00Z', '129131522884779'),
        walmart: line('WALMART', '2026-12-05T15:00:00Z', '2026-12-05T17:21:00Z', '129134031339885'),
        noDate: line('WALMART MISSED', '', '2026-12-06T13:06:00Z', '129131522884779'),
        otherYear: line('WALMART MISSED', '2026-12-30T15:00:00Z', '2027-01-02T15:00:00Z', '129139999999999'),
        allSkus: shRowHtml(ev('WALMART MISSED', '2026-11-10T15:25:00Z', '2026-12-06T13:06:00Z', '129131522884779'), true, false),
        tags: tags.map(t => t.textContent),
        order: [...document.querySelectorAll('#stockHistBody .sh-line .sh-when')].map(w => w.textContent.trim().slice(0, 10)),
        filled: !!cs && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== getComputedStyle(tags[0].closest('.sh-line')).backgroundColor,
        fits: tags.every(t => { const box = t.closest('.sh-text'); return box.scrollWidth <= box.clientWidth; }),
        jumps: tags.some(t => t.tagName === 'BUTTON' || t.classList.contains('sh-goto')),
      };
    })()`);
    if (process.env.CAPTURE_E2E_SHOT) {
      await sleep(400); // the popup fades in
      fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-sh-ordered.png'), (await win.webContents.capturePage()).toPNG());
    }
    await exec(`$('stockHistDialog').close()`);
    check('stock history: a WALMART-MISSED line carries an "ordered" tag after the order number, with both dates on hover',
      /\(Order#: 129131522884779\)<\/span> <span class="sh-mark is-ord" title="Ordered on Walmart 11\/10\/2026 \d\d:\d\d\. Linnworks never imported it, so DWS Stock added it on 12\/06\/2026 \d\d:\d\d\.">ordered Nov 10<\/span>/.test(res.missed)
        && /WALMART-MISSED/.test(res.missed), res.missed);
    check('stock history: that line keeps the day it was added in the date column, so the list still runs newest first',
      /<span class="sh-when mono">12\/06\/2026 /.test(res.missed)
        && JSON.stringify(res.order) === JSON.stringify(['12/07/2026', '12/06/2026', '12/06/2026', '12/06/2026', '12/05/2026']), { missed: res.missed, order: res.order });
    check('stock history: in the popup the three missed lines show their tags, filled, fully visible, and not clickable',
      JSON.stringify(res.tags) === JSON.stringify(['ordered Dec 4', 'ordered Nov 30', 'ordered Nov 10']) && res.filled && res.fits && !res.jumps,
      { tags: res.tags, filled: res.filled, fits: res.fits, jumps: res.jumps });
    check('stock history: no "ordered" tag on an ordinary Walmart sale, or on a missed line Linnworks holds no order date for',
      !/is-ord/.test(res.walmart) && !/is-ord/.test(res.noDate) && /Order#: 129134031339885/.test(res.walmart), { walmart: res.walmart, noDate: res.noDate });
    check('stock history: an order from another year than the day it was added spells the year out; the every-SKU list shows the tag too',
      />ordered Dec 30, 2026<\/span>/.test(res.otherYear) && />ordered Nov 10<\/span>/.test(res.allSkus) && /S26-FE-256GB-PURPLE/.test(res.allSkus), { otherYear: res.otherYear, allSkus: res.allSkus });
    res = await exec(`api.stockHistory('sh-test-sku')`);
    check('stock:history IPC returns the rows', res && res.ok === true && res.rows.length === 2 && res.rows[0].sku === 'SH-TEST-SKU', res);
    res = await exec(`api.stockHistoryToday()`);
    check('stock:historyToday IPC returns the per-SKU summary', res && res.ok === true && res.bySku['SH-TEST-SKU'].count === 2, res);
    res = await exec(`[stockHistTip(null), stockHistTip({ count: 2, lastAt: new Date().toISOString(), lastDelta: null, lastAfter: 4, lastReason: 'set', lastComputer: 'Office', lastBy: '' }), stockHistTip({ count: 1, lastAt: new Date().toISOString(), lastDelta: 2, lastReason: 'return', lastComputer: 'Front desk', lastBy: 'RS' }, true)]`);
    check('stockHistTip: quiet day / hand-set today / count tooltip keeps its click hint',
      /nothing moved today/.test(res[0]) && /2 changes today · last = 4 at \d\d:\d\d · set · Office/.test(res[1])
        && /1 change today · last \+2 at \d\d:\d\d · returned · Front desk \(RS\)\nClick to correct the count/.test(res[2]),
      res);
    await exec(`openStockHistory('sh-test-sku')`);
    await new Promise(r => setTimeout(r, 300));
    res = await exec(`({ open: $('stockHistDialog').open, sku: $('stockHistSku').textContent, items: document.querySelectorAll('#stockHistBody .sh-line').length,
      acts: [...document.querySelectorAll('#stockHistBody .sh-act')].map(e => e.textContent), who: [...document.querySelectorAll('#stockHistBody .sh-pc')].map(e => e.textContent.trim()),
      text: [...document.querySelectorAll('#stockHistBody .sh-text')].map(e => e.textContent.replace(/\\s+/g, ' ').trim()),
      pcs: [...document.querySelectorAll('#shPcMenu input')].map(i => i.value) })`);
    check('stock history dialog: opens on the SKU, one pill row per change (SET / RETURNED), the computer on the right, computers in the filter',
      res && res.open === true && res.sku === 'sh-test-sku' && res.items === 2
        && res.acts[0] === 'SET' && res.acts[1] === 'RETURNED'
        && /^to 4/.test(res.text[0]) && /^2 units \(PO#: PO-77\)/.test(res.text[1])
        // one name per computer, in the station form (owner 2026-09-24:
        // "why is there 2 imran macbook pro"): "Front desk" reads FRONT-DESK
        && res.who[0] === 'OFFICE' && res.who[1] === 'FRONT-DESK RS'
        && res.pcs.join(',') === 'OFFICE,FRONT-DESK',
      res);
    // only the list scrolls: the filters and the four numbers stay where they are
    res = await exec(`(() => { const d = $('stockHistDialog'), l = d.querySelector('.sh-list'), top = (q) => Math.round(d.querySelector(q).getBoundingClientRect().top);
      const before = [top('.sh-filters'), top('.sh-strip')]; l.scrollTop = 99999; d.querySelector('.dlg-body').scrollTop = 99999;
      return { before, after: [top('.sh-filters'), top('.sh-strip')], body: d.querySelector('.dlg-body').scrollTop, list: getComputedStyle(l).overflowY, bodyFlow: getComputedStyle(d.querySelector('.dlg-body')).overflowY }; })()`);
    check('stock history dialog: the filters and the four numbers stay put, only the list scrolls',
      res && res.before.join() === res.after.join() && res.body === 0 && res.list === 'auto' && res.bodyFlow === 'hidden', res);
    // the action filter: tick RETURNED, only that row stays
    res = await exec(`(() => { shDlg.acts.add('returned'); renderStockHistory(); return [...document.querySelectorAll('#stockHistBody .sh-act')].map(e => e.textContent); })()`);
    check('stock history dialog: action filter narrows to RETURNED', res && res.length === 1 && res[0] === 'RETURNED', res);
    // the search box: order / PO number, computer, date; Esc empties it before it closes
    res = await exec(`(() => { shDlg.acts.clear(); const q = $('stockHistQ'), rows = () => [...document.querySelectorAll('#stockHistBody .sh-act')].map(e => e.textContent).join();
      const type = (v) => { q.value = v; q.dispatchEvent(new Event('input')); return rows(); };
      const out = { po: type('po-77'), pc: type('office'), two: type('returned front'), none: type('zzz'), empty: document.querySelector('#stockHistBody .sh-empty').textContent };
      const ev = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true }); q.dispatchEvent(ev);
      return { ...out, esc: ev.defaultPrevented, after: rows(), val: q.value }; })()`);
    check('stock history dialog: the search finds a PO number, a computer and two words together, and Esc empties it',
      res && res.po === 'RETURNED' && res.pc === 'SET' && res.two === 'RETURNED' && res.none === '' && /zzz/.test(res.empty) && res.esc && res.after === 'SET,RETURNED' && res.val === '', res);
    await exec(`$('stockHistDialog').close()`);
    // the History dialog IS the stock history now: every SKU, the same pill rows, filters + range
    await exec(`openHistory()`);
    await new Promise(r => setTimeout(r, 300));
    res = await exec(`({ open: $('historyDialog').open, stockShown: !$('historyStockView').hidden, capHidden: !document.getElementById('historyCapView'),
      rows: document.querySelectorAll('#hsList .sh-line').length, skus: [...document.querySelectorAll('#hsList .sh-sku')].map(e => e.textContent),
      range: $('hsRangeDd').querySelector('.sh-dd-label').textContent })`);
    check('History dialog: opens straight on the stock history, every SKU with the SKU on the row, last 7 days by default, no captures tab',
      res && res.open === true && res.stockShown === true && res.capHidden === true && res.rows === 2 && res.skus[0] === 'SH-TEST-SKU' && res.range === 'Last 7 days', res);
    res = await exec(`(() => { const d = $('historyDialog'), b = d.querySelector('.dlg-body'); const t = Math.round(d.querySelector('.sh-filters').getBoundingClientRect().top); b.scrollTop = 99999; $('hsList').scrollTop = 99999;
      return { same: Math.round(d.querySelector('.sh-filters').getBoundingClientRect().top) === t, body: b.scrollTop, bodyFlow: getComputedStyle(b).overflowY, list: getComputedStyle($('hsList')).overflowY }; })()`);
    check('every-SKU stock history: the search box and filters stay put, only the list scrolls', res && res.same && res.body === 0 && res.bodyFlow === 'hidden' && res.list === 'auto', res);
    res = await exec(`(() => { $('hsSearch').value = 'PO-77'; hs.text = 'PO-77'; renderHistoryStock(); return document.querySelectorAll('#hsList .sh-line').length; })()`);
    check('History dialog: Stock tab search narrows by PO#', res === 1, res);
    await exec(`$('historyDialog').close()`);
    // Capture page History mode: processed orders in the capture table
    const histRowId = db.createRow({ channel: 'walmart', orderNumber: 'HIST-ORDER-1', origin: '' }).id;
    db.setTracking(histRowId, '1Z999HIST', 'UPS');
    db.setRowItems(histRowId, [{ sku: 'SH-TEST-SKU', qty: 2 }]);
    db.markSynced(histRowId);
    await exec(`showPage('capture'); setCapHist(true)`);
    await new Promise(r => setTimeout(r, 400));
    res = await exec(`({ on: capHist.on, lit: $('capHistBtn').classList.contains('is-on'), range: !$('capHistRange').hidden, importHidden: $('shipImportBtn').hidden,
      dayHeads: document.querySelectorAll('#rowsBody tr.cap-day').length, rows: [...document.querySelectorAll('#rowsBody tr.is-hist')].map(tr => tr.querySelector('.order-num').textContent),
      gutter: document.querySelector('#rowsBody tr.is-hist .cell-gutter').className, items: document.querySelector('#rowsBody tr.is-hist .items-stack').textContent.trim(),
      trk: document.querySelector('#rowsBody tr.is-hist .cell-tracking').textContent.trim(), sub: !!document.querySelector('#rowsBody tr.is-hist .cap-sub'), gutTip: document.querySelector('#rowsBody tr.is-hist .cell-gutter').title, poCell: document.querySelector('#rowsBody tr.is-hist .cell-order .order-num').textContent.trim() })`);
    // History rows look like the live list (owner 2026-12-09): one list with no day breaks, no line under the order number; the processed word rides on the gutter's tooltip
    check('Capture history mode: the table shows processed orders in one list (no day breaks) with a green gutter, items and tracking, the processed time on the gutter tooltip; the band swaps to the range and the History icon lights up',
      res && res.on === true && res.lit === true && res.range === true && res.importHidden === true
        && res.dayHeads === 0 && res.sub === false && res.rows.includes('HIST-ORDER-1') && /st-synced/.test(res.gutter)
        && /SH-TEST-SKU×2/.test(res.items) && res.trk === 'UPS 1Z999HIST' && /^Processed \d\d:\d\d/.test(res.gutTip) && res.poCell === 'HIST-ORDER-1',
      res);
    // the date range menu at the window's right edge, Custom open (owner 2026-12-22: "this is broken")
    res = await exec(`(() => { const box = $('capHistRange'), menu = $('capHistRangeMenu'), was = capHist.range.kind; box.querySelector('.sh-dd-btn').click(); menu.querySelector('[data-range="custom"]').click();
      const m = menu.getBoundingClientRect(), s = menu.querySelector('.sh-custom-show').getBoundingClientRect(); const out = { left: m.left, right: m.right, bottom: m.bottom, show: s.right, w: innerWidth, h: innerHeight };
      shDdCloseAll(); capHist.range.kind = was; menu.querySelector('.sh-custom').hidden = was !== 'custom'; menu.querySelectorAll('[data-range]').forEach(x => x.classList.toggle('sel', x.dataset.range === was)); return out; })()`);
    check('Capture history mode: the date range menu stays inside the window with From, To and Show', res && res.left >= 0 && res.right <= res.w && res.bottom <= res.h && res.show > 0 && res.show <= res.right, res);
    // where the parcel is: a bar and a word under the tracking number (tracking:update from src/main/tracking.js)
    res = await exec(`(() => { const fire = (window.__apiHandlers || {})['tracking:update']; Object.assign(trk.map, { '1Z999HIST': { carrier: 'ups', stage: 2, kind: 'go', eta: '' } }); renderCapHist();
      const tr = [...document.querySelectorAll('#rowsBody tr.is-hist')].find(t => t.textContent.includes('HIST-ORDER-1')); const a = { word: (tr.querySelector('.trk-word') || {}).textContent || '', filled: tr.querySelectorAll('.trk-bar s.f').length };
      Object.assign(trk.map, { '1Z999HIST': { carrier: 'ups', stage: 4, kind: 'done', deliveredAt: '2026-01-05 14:14' } }); renderCapHist();
      const tr2 = [...document.querySelectorAll('#rowsBody tr.is-hist')].find(t => t.textContent.includes('HIST-ORDER-1'));
      const b = { word: (tr2.querySelector('.trk-word') || {}).textContent || '', filled: tr2.querySelectorAll('.trk-bar s.f').length, done: !!tr2.querySelector('.trk-word.k-done') };
      delete trk.map['1Z999HIST']; renderCapHist(); return { a, b }; })()`);
    check('Capture history mode: a parcel on its way shows three of five steps and "On the way"; a delivered one fills the bar green with "Delivered"',
      res && res.a.word === 'On the way' && res.a.filled === 3 && /Delivered/.test(res.b.word) && res.b.filled === 5 && res.b.done === true, res);
    // the note on a history row is still editable, through the same dialog, onto the same row
    res = await exec(`(() => { const tr = [...document.querySelectorAll('#rowsBody tr.is-hist')].find(t => t.textContent.includes('HIST-ORDER-1')); const b = tr.querySelector('[data-act="note"]'); if (!b) return { btn: false }; b.click(); return { btn: true, open: $('notesDialog').open, title: $('notesTitle').textContent }; })()`);
    check('Capture history mode: the note control renders and opens the notes dialog for that order', res && res.btn === true && res.open === true && /HIST-ORDER-1/.test(res.title), res);
    await exec(`$('notesText').value = 'left at side door'; $('notesForm').requestSubmit();`);
    await new Promise(r => setTimeout(r, 500));
    res = await exec(`(() => { const tr = [...document.querySelectorAll('#rowsBody tr.is-hist')].find(t => t.textContent.includes('HIST-ORDER-1')); return { saved: (tr.querySelector('.cap-note') || {}).textContent || '', tip: tr.querySelector('.cell-gutter').title }; })()`);
    check('Capture history mode: the saved note shows on the history row as a chip and the processed time is untouched', res && res.saved === 'left at side door' && /^Processed \d\d:\d\d/.test(res.tip) && db.getRow(histRowId).notes === 'left at side door', res);
    res = await exec(`(() => { $('capHistBtn').click(); return { on: capHist.on, lit: $('capHistBtn').classList.contains('is-on'), importShown: !$('shipImportBtn').hidden, hist: document.querySelectorAll('#rowsBody tr.is-hist').length }; })()`);
    check('Capture history mode: clicking the History icon again restores the live list', res && res.on === false && res.lit === false && res.importShown === true && res.hist === 0, res);
    db.deleteRow(histRowId);
    // 35c. one history, no doubles (owner 2026-09-23: "I don't want any data
    // errors"): every log row has a unique gid and inserts are insert-if-
    // absent, so the same change can never land twice
    const shBefore = db.stockHistory('sh-test-sku').length;
    const ins1 = db.logStockChanges([{ gid: 'e2e:fixed-1', sku: 'sh-test-sku', delta: 1, levelAfter: 6, reason: 'return', computer: 'Office' }]);
    const ins2 = db.logStockChanges([{ gid: 'e2e:fixed-1', sku: 'sh-test-sku', delta: 1, levelAfter: 6, reason: 'return', computer: 'Office' }]);
    check('stock_log: the same gid inserted twice lands once', ins1.length === 1 && ins2.length === 0 && db.stockHistory('sh-test-sku').length === shBefore + 1, { ins1, ins2 });
    check('stock_log: rows logged without a gid got one (unique, non-empty)',
      db.stockHistory('sh-test-sku').every(r => r.gid && r.gid.length > 8) && new Set(db.stockHistory('sh-test-sku').map(r => r.gid)).size === db.stockHistory('sh-test-sku').length,
      db.stockHistory('sh-test-sku').map(r => r.gid));
    // a row read from another station's file carries created_at (the shape
    // the folder holds): it keeps that time, and a row an older version
    // dated by its import takes the folder's time back (owner 2026-12-03: a
    // newly set-up computer listed October's WFS shipment under today)
    const shRemote = { gid: 'e2e:remote-1', created_at: '2026-10-28T21:45:00.000Z', day: '2026-10-28', sku: 'SH-TIME-E2E', delta: -208, level_after: 666, reason: 'wfs', computer: 'STOCK-ROOM', station: 'STOCK-ROOM' };
    db.logStockChanges([shRemote]);
    db.logStockChanges([{ ...shRemote, gid: 'e2e:remote-2', created_at: undefined }]); // as v1.32.152 stored it: dated now
    const shStale = db.stockLogGet('e2e:remote-2').created_at;
    const shMoved = db.stockLogFixTimes([shRemote, { ...shRemote, gid: 'e2e:remote-2' }]);
    check('stock_log: a shared-folder row keeps the time in its file, and one dated by its import is put back',
      db.stockLogGet('e2e:remote-1').created_at === shRemote.created_at && shStale !== shRemote.created_at && shMoved === 1
        && db.stockLogGet('e2e:remote-2').created_at === shRemote.created_at && db.stockLogGet('e2e:remote-2').day === db.stockLogGet('e2e:remote-1').day
        && db.stockLogFixTimes([shRemote]) === 0,
      { shStale, shMoved });
    db.open().prepare(`DELETE FROM stock_log WHERE gid IN ('e2e:remote-1', 'e2e:remote-2')`).run();
    // the bulk-import history folds in as SET / ADDED / REMOVED rows, idempotently
    const bulkEntry = { id: 'bulk-e2e-1', ts: '2026-09-22T18:32:03.000Z', station: 'IMRAN-MACBOOK-PRO', mode: 'edit', note: '', rows: [{ sku: 'OPEN-BOX-E2E-BLACK', before: 22, qty: 19, after: 19 }] };
    const bulkAdd = { id: 'bulk-e2e-2', ts: '2026-09-22T19:00:00.000Z', station: 'IMRAN-MACBOOK-PRO', mode: 'add', note: 'Tuesday shipment', rows: [{ sku: 'X610-E2E-BLACK', before: 42, qty: 3, after: 45 }, { sku: 'X611-E2E-BLACK', before: 0, qty: 2, after: 2 }] };
    const bulkRevert = { id: 'bulk-e2e-3', ts: '2026-09-22T19:30:00.000Z', station: 'IMRAN-MACBOOK-PRO', mode: 'revert', revertOf: 'bulk-e2e-2', rows: [{ sku: 'X610-E2E-BLACK', before: 45, qty: -3, after: 42 }] };
    const conv = [bulkEntry, bulkAdd, bulkRevert].flatMap(db.stockRowsFromBulkEntry);
    check('bulk history → stock rows: edit = SET to 19 (was 22), add = +3 / +2 received, revert = −3; gids bulk:<id>:<line>',
      conv.length === 4 && conv[0].gid === 'bulk:bulk-e2e-1:0' && conv[0].delta === null && conv[0].levelAfter === 19 && conv[0].reason === 'set' && conv[0].note === 'was 22'
        && conv[1].delta === 3 && conv[1].reason === 'bulk-add' && conv[1].note === 'Tuesday shipment' && conv[2].gid === 'bulk:bulk-e2e-2:1' && conv[2].delta === 2
        && conv[3].delta === -3 && conv[3].reason === 'revert' && conv.every(r => r.computer === 'IMRAN-MACBOOK-PRO'),
      conv);
    const bulkIns1 = db.logStockChanges(conv), bulkIns2 = db.logStockChanges(conv);
    check('bulk history import is idempotent: 4 rows the first time, 0 the second, dated by the entry timestamp',
      bulkIns1.length === 4 && bulkIns2.length === 0 && db.stockHistory('X610-E2E-BLACK').length === 2 && db.stockHistory('OPEN-BOX-E2E-BLACK')[0].day === '2026-09-22',
      { bulkIns1: bulkIns1.length, bulkIns2: bulkIns2.length });
    // the rows read back through the dialog as the pill words the owner asked for
    await exec(`openStockHistory('X610-E2E-BLACK')`);
    await new Promise(r => setTimeout(r, 300));
    res = await exec(`[...document.querySelectorAll('#stockHistBody .sh-act')].map(e => e.textContent).join(',') + '|' + [...document.querySelectorAll('#stockHistBody .sh-pc')].map(e => e.textContent.trim()).join(',')`);
    check('bulk-derived rows render as REMOVED (revert) then ADDED, by IMRAN-MACBOOK-PRO', res === 'REMOVED,ADDED|IMRAN-MACBOOK-PRO,IMRAN-MACBOOK-PRO', res);
    await exec(`$('stockHistDialog').close()`);
    // 35d2. the old Pricing tab (removed 2026-12-07) stays gone; the new one
    // (owner 2026-12-11, mockup B) takes the Walmart tab's place
    res = await exec(`({ old: ['prListHistDlg', 'priceHistDialog', 'setPageWalmart', 'prBody'].filter(id => document.getElementById(id)),
      api: ['pricingList', 'pricingSend', 'pricingLog', 'pricingOverride', 'pricingSettings', 'pricingImportBreaks', 'pricingCost'].filter(k => typeof api[k] !== 'function'),
      page: !!document.getElementById('pricingPage'), walmartHidden: $('tabWalmart').hidden,
      tabs: [...document.querySelectorAll('#pageTabs > .tab')].filter(t => !t.hidden).map(t => t.textContent.replace('▾', '').trim()) })`);
    check('pricing tab: the new Pricing tab replaces Walmart; the old tab\'s pieces stay gone',
      res && res.old.length === 0 && res.api.length === 0 && res.page && res.walmartHidden === true && res.tabs.includes('Pricing') && !res.tabs.includes('Walmart'), res);
    res = await exec(`api.getConfig().then(c => Object.keys(c.pages || {}))`);
    check('pricing tab removed: a fresh config has no Pricing page flag', Array.isArray(res) && !res.includes('pricing') && res.includes('stock'), res);
    // shared price history (owner 2026-12-15: "which computer"): every row
    // carries the computer that sent it, newest first, a row the folder also
    // holds is listed once
    {
      const lf = path.join(app.getPath('userData'), 'pricing-log.json');
      const had = fs.existsSync(lf) ? fs.readFileSync(lf, 'utf8') : null;
      const a = { at: '2026-12-15T21:12:00.000Z', by: 'IMRAN', where: 'walmart', sku: 'E2E-LOG', listing: 'E2E-LOG-W', field: 'min', was: 10, now: 9 };
      const b = { at: '2026-12-15T21:40:00.000Z', by: '', where: 'ebay', sku: 'E2E-LOG', listing: 'E2E-LOG', field: 'price', was: 12, now: 11, dry: true };
      fs.writeFileSync(lf, JSON.stringify([b, a, { ...a }]));
      res = await exec(`api.pricingLog().then(r => r.entries.filter(e => e.sku === 'E2E-LOG').map(e => [e.where, e.station || '']))`);
      check('pricing history: each change names its computer, newest first, and the same change is listed once',
        Array.isArray(res) && res.length === 2 && res[0][0] === 'ebay' && res[1][0] === 'walmart' && res.every(x => x[1]), res);
      res = await exec(`(async () => { $('prHistDays').value = 'all'; await prLoadLog(); return [...document.querySelectorAll('.pr-hlog thead th')].map(t => t.textContent).join(',') + '|' + ($('prLogRows').textContent.includes('E2E-LOG-W')); })()`);
      check('pricing history: one table, Time to By, the listing under the SKU (owner 2026-12-16, look C)', typeof res === 'string' && res.startsWith('Time,Marketplace,SKU,Change,Was,Now,,By|') && res.endsWith('|true'), res);
      if (had == null) fs.rmSync(lf, { force: true }); else fs.writeFileSync(lf, had);
    }
    // Pricing shared between computers (owner 2026-12-15: "make sure
    // literally everything is sycned with other computers", "no logical
    // gaps"): steps from two computers fold into one state
    {
      const ps = require('./prshare.js');
      const ev = [
        { u: '1', at: '2026-12-15T10:00:00Z', station: 'A', t: 'lnew', id: 'l1', name: 'Incentive', skus: ['X1', 'X2', 'X3'] },
        { u: '2', at: '2026-12-15T10:05:00Z', station: 'B', t: 'lrm', id: 'l1', skus: ['X2'] },
        { u: '3', at: '2026-12-15T10:05:01Z', station: 'A', t: 'ladd', id: 'l1', skus: ['X4'] },
        { u: '4', at: '2026-12-15T10:06:00Z', station: 'B', t: 'lname', id: 'l1', name: 'December Incentive', was: 'Incentive' },
        { u: '5', at: '1970-01-01T00:00:00Z', station: 'B', t: 'ov', kind: 'wm', key: 'x1-w', value: 6, seed: true },
        { u: '6', at: '2026-12-15T10:07:00Z', station: 'A', t: 'ov', kind: 'wm', key: 'X1-W', value: 2, was: 6 },
        { u: '7', at: '2026-12-15T09:00:00Z', station: 'B', t: 'lnew', id: 'l2', name: 'Old', skus: ['Y'], seed: true },
        { u: '8', at: '2026-12-15T10:08:00Z', station: 'A', t: 'ldel', id: 'l2' },
        { u: '9', at: '2026-12-15T11:00:00Z', station: 'B', t: 'lnew', id: 'l2', name: 'Old', skus: ['Y'], seed: true },
      ];
      const f = ps.fold([...ev].reverse().concat(ev[0]));
      check('pricing share: two computers\' steps on one list both land, in time order, the newest name wins',
        f.lists.length === 1 && f.lists[0].name === 'December Incentive' && f.lists[0].skus.join(',') === 'X1,X3,X4', f.lists);
      check('pricing share: a typed commission beats a seed; a deleted list never comes back from a seed', f.ov.wm['X1-W'] === 2 && !f.lists.some(l => l.id === 'l2'), f);
      const h = ps.history(ev);
      check('pricing share: History has every step but the seeds, newest first, under the name the list had',
        h.length === 6 && h[0].label === 'List' && h[0].now === 'deleted' && h.some(x => x.sku === 'X2' && x.now === 'removed' && x.name === 'Incentive') && h.some(x => x.was === 'Incentive' && x.now === 'December Incentive') && !h.some(x => x.station === 'B' && x.kind === 'commission'), h);
      // CB Creation on two computers (owner 2026-12-22: "i want all computers to be synced ... all the drafts and changes")
      const cbEv = [['A', { t: 'cbnew', d: 'q', name: 'January', rows: [] }], ['A', { t: 'cbput', d: 'q', rows: [{ sku: 'X133-1', during: 139.99 }] }], ['B', { t: 'cbput', d: 'q', rows: [{ sku: 'x133-1', before: 145.99 }] }],
        ['A', { t: 'cbput', d: 'q', rows: [{ sku: 'X133-1', itemId: '555555' }] }], ['A', { t: 'cbput', d: 'q', rows: [{ sku: 'X133-1', cut: 3 }] }], ['B', { t: 'cbput', d: 'q', rows: [{ sku: 'X133-1', during: 134.99, before: null }] }],
        ['B', { t: 'cbput', d: 'q', rows: [{ sku: 'X133-1', before: 140.99 }] }], ['A', { t: 'cbput', d: 'q', rows: [...Array(20)].map((_, i) => ({ sku: `S26-${i}` })) }], ['A', { t: 'cbsort', d: 'q', skus: ['S26-1'] }],
        ['B', { t: 'cbname', d: 'q', name: 'January tablets' }], ['A', { t: 'cbdel', d: 'q', skus: ['S26-3', 'NOT-THERE'] }]].map(([station, x], i) => ({ u: `cb${i}`, at: new Date(Date.UTC(2026, 11, 22, 18, 0, i)).toISOString(), station, ...x }));
      const cbTwo = ps.fold(cbEv).cb[0], cbMirror = ps.fold([...cbEv].reverse()).cb[0];
      check('cb creation: what two computers type on one draft ends up the same on both', cbTwo.name === 'January tablets' && cbTwo.rows.length === 20 && JSON.stringify(cbTwo) === JSON.stringify(cbMirror)
        && JSON.stringify(cbTwo.rows.find(r => r.sku.toUpperCase() === 'X133-1')) === JSON.stringify({ itemId: '555555', before: 140.99, during: 134.99, sku: 'X133-1', cut: 3 }), cbTwo);
      const cbH = ps.priceSteps([...cbEv, { u: 'cbz', at: '2026-12-22T19:00:00.000Z', station: 'B', t: 'cbgone', d: 'q' }, { u: 'cbzz', at: '2026-12-22T19:00:01.000Z', station: 'A', t: 'cbput', d: 'q', rows: [{ sku: 'LATE' }] }]).reverse().map(e => [e.station, e.field, e.sku || e.listing, e.was, e.now, e.note].join('|'));
      check('pricing history: every CB draft change, by computer; not a new order, an item ID filled in or a Before cleared for a new During (owner 2026-12-22)', JSON.stringify(cbH) === JSON.stringify([
        'A|cbDraft|||January|made', 'A|cbAdd|X133-1|||January', 'B|cbBefore|X133-1||145.99|January', 'A|cbCut|X133-1|2|3|January', 'B|cbDuring|X133-1|139.99|134.99|January', 'B|cbBefore|X133-1|145.99|140.99|January',
        'A|cbAdd|20 SKUs|||January', 'B|cbDraft||January|January tablets|renamed', 'A|cbDel|S26-3|||January tablets', 'B|cbDraft||January tablets||deleted']), cbH);
      // shipping per marketplace (owner 2026-12-15): key SKU|EBAY, its own History line
      const hs = ps.history([{ u: 's1', at: '2026-12-15T12:00:00Z', station: 'A', t: 'ov', kind: 'ship', key: 'x230-256gb-gray|ebay', value: 14.5, was: null }]);
      const fs = ps.fold([{ u: 's1', at: '2026-12-15T12:00:00Z', station: 'A', t: 'ov', kind: 'ship', key: 'x230-256gb-gray|ebay', value: 14.5 }]);
      check('pricing share: shipping typed for one marketplace is kept under SKU|EBAY and History names the marketplace',
        fs.ov.ship['X230-256GB-GRAY|EBAY'] === 14.5 && hs.length === 1 && hs[0].name === 'eBay' && hs[0].sku === 'X230-256GB-GRAY' && hs[0].now === '$14.50', { fs: fs.ov.ship, hs });
      res = await exec(`(() => {
        const est = (ship, src) => ({ ship, src, n: 3, est: { ship, src, n: 3 } });
        const r = { sku: 'E2E-SHIP', ship: 9, shipBy: { wm: est(9, 'labels'), ebay: est(12, 'labels'), temu: est(11, 'default') } };
        prShipApply(r, { 'E2E-SHIP|EBAY': 14.5 });
        const one = [r.shipBy.wm.ship, r.shipBy.ebay.ship, r.shipBy.ebay.own, r.shipBy.temu.ship].join(',');
        prShipApply(r, { 'E2E-SHIP': 10, 'E2E-SHIP|EBAY': 14.5 });
        const all = [r.shipBy.wm.ship, r.shipBy.ebay.ship, r.shipBy.temu.ship, r.shipBy.temu.src].join(',');
        prShipApply(r, {});
        const none = [r.shipBy.wm.ship, r.shipBy.ebay.ship, r.shipBy.ebay.src, r.shipBy.temu.ship].join(',');
        return { one, all, none };
      })()`);
      check('pricing: shipping per marketplace: its own typed value > the one for all > the estimate, and clearing brings the estimate back',
        res && res.one === '9,14.5,true,11' && res.all === '10,14.5,10,typed' && res.none === '9,12,labels,11', res);
      res = await exec(`(() => {
        const r = { sku: 'E2E-SUG', cost: 100, ship: 10, kind: 'phone', wmDefault: 8, shipBy: {}, ebay: { sku: 'E2E-SUG-E', price: 0 }, temu: null,
          wm: [{ sku: 'E2E-SUG-W', price: 200, buyBox: 200, typed: null, brk: null }] };
        return { listed: prSugFor(r, 'ebay'), unlisted: prSugFor(r, 'temu'), asked: prSugFor(r, 'temu', true), box: prChNoBox(r, 'temu').includes('Not listed') };
      })()`);
      check('pricing: an item listed on eBay gets the price that makes Walmart\'s average Profit, rounded up to .99; one not listed (Temu) gets one only when asked (the pop-up\'s Not listed line)',
        res && res.listed > 100 && res.unlisted == null && res.asked > 100 && res.box && /\.99$/.test(res.listed.toFixed(2)) && /\.99$/.test(res.asked.toFixed(2)), res);
      res = await exec(`(() => {
        const r = { sku: 'E2E-COND', wm: [{ sku: 'E2E-COND-W' }] };
        pr.pop = { sku: 'E2E-COND' };
        pr.sell['E2E-COND-W'] = { res: { at: new Date().toISOString(), offers: [
          { seller: 'Other OB', price: 689, ship: 0, condition: 'Open Box', buyBox: true },
          { seller: 'Other New', price: 735, ship: 0, condition: 'New' },
          { seller: 'HotDeals', price: 749, ship: 0, condition: '', you: true }] } };
        const html = prSellDrop({ sku: 'E2E-COND-W' });
        pr.sell['E2E-COND-W'].res.offers[0].condition = 'New';
        const same = prSellDrop({ sku: 'E2E-COND-W' });
        delete pr.sell['E2E-COND-W']; pr.pop = null;
        return { lowest: html.includes('Lowest New'), over: html.includes('+$14.00 over the lowest New'), note: html.includes('The Buy Box is an Open Box offer'),
          plain: !same.includes('Lowest New') && same.includes('over the Buy Box'), ob: prSellCond('OPEN-BOX-X230', 'OB-X230').g, used: prCondGroup('Restored: Good'), nw: prCondGroup('') };
      })()`);
      check('pricing sellers: an open box Buy Box marks the cheapest offer in our own condition (Lowest New) and measures ours against it; a same-condition Buy Box is left as it was',
        res && res.lowest && res.over && res.note && res.plain && res.ob === 'open' && res.used === 'used' && res.nw === 'new', res);
      res = await exec(`(async () => {
        const a = await api.pricingListSave({ name: 'E2E share', skus: ['E2E-A', 'E2E-B', 'E2E-C'], lockCb: true });
        const b = await api.pricingListSave({ id: a.id, name: 'E2E share 2', skus: ['E2E-A', 'E2E-B', 'E2E-C'], lockCb: true });
        const c = await api.pricingListRemove(a.id, ['E2E-B']);
        const l = c.lists.find(x => x.id === a.id);
        await api.pricingViewSet('rows', 'roomy');
        const v = await api.pricingView();
        const log = await api.pricingLog();
        const mine = log.entries.filter(e => e.name || e.label || !e.field);
        await api.pricingListDelete(a.id);
        return { name: l && l.name, skus: l && l.skus.join(','), lock: l && l.lockCb, view: v.view.rows, other: mine.length };
      })()`);
      check('pricing share: a list made, renamed and a SKU ticked off keeps its lock; History lists only Pricing changes, no list or view steps (owner 2026-12-16)',
        res && res.name === 'E2E share 2' && res.skus === 'E2E-A,E2E-C' && res.lock === true && res.view === 'roomy' && res.other === 0, res);
    }
    // the channel map (src/main/channelmap.js): what Recovery's Profit and the
    // Walmart tab's break-even use to find the Linnworks SKU behind a listing.
    // It used to be read out of the Pricing page's snapshot.
    {
      const channelmap = require('./channelmap');
      const inv = [{ stockItemId: 'a', sku: 'X210-64GB-GRAY' }, { stockItemId: 'b', sku: 'OPEN-BOX-X210-64GB-GRAY' }, { stockItemId: 'c', sku: 'S26-256GB-BLUE' }];
      const cats = [
        { source: 'EBAY', rows: [{ sku: 'x210gray', linked: true, linkedItemId: 'b' }, { sku: 'EB-ONLY', linked: true, linkedItemId: 'c' }, { sku: 'EB-LOOSE', linked: false, linkedItemId: '' }] },
        { source: 'WALMART', rows: [{ sku: 'X210GRAY', linked: true, linkedItemId: 'a' }, { sku: 'WM-GONE', linked: true, linkedItemId: 'zzz' }] },
      ];
      const recs = { c: [{ sku: 'wm-flicker', source: 'WALMART' }, { sku: 'x210gray', source: 'EBAY' }], zzz: [{ sku: 'WM-ORPHAN', source: 'WALMART' }] };
      const m = channelmap.build(inv, cats, recs);
      check('channel map: a linked listing maps to its Linnworks SKU, an unlinked one and one whose item is gone are left out',
        m['EB-ONLY'] === 'S26-256GB-BLUE' && !('EB-LOOSE' in m) && !('WM-GONE' in m) && !('WM-ORPHAN' in m), m);
      check('channel map: the same listing SKU on two marketplaces follows the Walmart link', m.X210GRAY === 'X210-64GB-GRAY', m);
      check('channel map: a link record fills in a listing the catalog scan missed', m['WM-FLICKER'] === 'S26-256GB-BLUE' && Object.keys(m).length === 3, m);
      const dir = fs.mkdtempSync(path.join(app.getPath('temp'), 'chmap-'));
      const file = path.join(dir, 'channel-map.json');
      const oldFile = path.join(dir, 'pricing-cache.json');
      const none = channelmap.read(file, oldFile);
      fs.writeFileSync(oldFile, JSON.stringify({ products: [{ sku: 'X210-64GB-GRAY', channels: { WALMART: [{ csku: 'x210gray' }], EBAY: [{ csku: 'EB-1' }] } }] }));
      const fromOld = channelmap.read(file, oldFile);
      fs.writeFileSync(file, JSON.stringify({ at: '2026-12-07T12:00:00.000Z', map: m }));
      const fromNew = channelmap.read(file, oldFile);
      check('channel map: read back as a lookup; before the first build the old Pricing snapshot stands in, and nothing at all reads as empty',
        none.map.size === 0 && none.at === 0
          && fromOld.at === 0 && fromOld.map.get('X210GRAY') === 'X210-64GB-GRAY' && fromOld.map.get('EB-1') === 'X210-64GB-GRAY'
          && fromNew.at === Date.parse('2026-12-07T12:00:00.000Z') && fromNew.map.size === 3 && fromNew.map.get('WM-FLICKER') === 'S26-256GB-BLUE' && !fromNew.map.has('EB-1'),
        { none: none.map.size, old: [...fromOld.map], fresh: [...fromNew.map], at: fromNew.at });
      fs.rmSync(dir, { recursive: true, force: true });
    }

    // 35e. the customer card on a PO (owner 2026-09-24): an "i" after the PO#
    // opens (on click, never hover) the buyer, ship-to and phone with copy buttons
    const custRowId = db.createRow({ channel: 'walmart', orderNumber: 'CUST-ORDER-1', origin: '' }).id;
    await exec(`(async () => { showPage('capture'); setCapHist(false); state = await api.getState(); state.orderMeta['CUST-ORDER-1'] = { source: 'WALMART', despatchBy: '', items: [{ sku: 'X133-64GB-GRAY', qty: 1 }],
      customer: { name: 'Maria Delgado', company: '', address: ['2841 Palmetto Ave, Apt 4B', 'Hialeah, FL 33012', 'United States'], phone: '(305) 555-0142' } }; render(); })()`);
    // showPage re-renders the list a moment later (a timer, then a frame), and a
    // re-render closes an open card: let it land before the card is opened
    await new Promise(r => setTimeout(r, 400));
    res = await exec(`(() => { const tr = [...document.querySelectorAll('#rowsBody tr')].find(t => t.textContent.includes('CUST-ORDER-1')); const b = tr && tr.querySelector('button.cust-info'); if (!b) return { btn: false };
      const before = !!document.querySelector('.cust-card'); b.click();
      const card = document.querySelector('.cust-card'); return { btn: true, before, open: !!card, isOpen: b.classList.contains('is-open'),
        labels: [...card.querySelectorAll('.cust-l')].map(e => e.textContent), name: card.querySelector('.cust-v').textContent,
        copies: [...card.querySelectorAll('.cust-copy')].map(e => e.dataset.copy), foot: card.querySelector('.cust-foot').textContent }; })()`);
    check('customer card: the "i" renders when the order carries a buyer, opens on click with name / ship-to / phone and a copy value each',
      res && res.btn === true && res.before === false && res.open === true && res.isOpen === true
        && res.labels.join(',') === 'Customer,Ship to,Phone' && res.name === 'Maria Delgado'
        && res.copies[0] === 'Maria Delgado' && res.copies[1] === '2841 Palmetto Ave, Apt 4B\nHialeah, FL 33012\nUnited States' && res.copies[2] === '(305) 555-0142'
        && /Walmart · captured/.test(res.foot),
      res);
    res = await exec(`(() => { const b = document.querySelector('#rowsBody button.cust-info.is-open'); if (!b) return null; b.click(); const closed = !document.querySelector('.cust-card'); b.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return { closed, escClosed: !document.querySelector('.cust-card') }; })()`);
    check('customer card: a second click closes it, and so does Escape', res && res.closed === true && res.escClosed === true, res);
    res = await exec(`(() => { delete state.orderMeta['CUST-ORDER-1']; render(); const tr2 = [...document.querySelectorAll('#rowsBody tr')].find(t => t.textContent.includes('CUST-ORDER-1')); return !!tr2 && !tr2.querySelector('button.cust-info'); })()`);
    check('customer card: no "i" when the order has no buyer on record', res === true, res);
    db.deleteRow(custRowId);

    // the bulk popup no longer carries its own history (it all lives in the Stock tab)
    res = await exec(`({ hist: !!document.getElementById('bulkHist'), rev: !!document.getElementById('bulkRevDialog') })`);
    check('bulk popup: its history list and revert dialog are gone', res && res.hist === false && res.rev === false, res);

    // 35d. corrections (owner 2026-09-23): edit / delete a history line
    // through a NEW linked line, never by rewriting the old one
    const lm = () => db.stockLogLinkMap();
    const lvl = (m) => (k) => (k in m ? m[k] : null);
    const noLater = () => null;
    db.logStockChanges([{ gid: 'e2e:orig-add', sku: 'S26-256GB-VIOLET', delta: 16, levelAfter: 16, reason: 'bulk-add', computer: 'Stock room', createdAt: '2026-09-21T21:30:00.000Z' }]);
    const origAdd = db.stockLogGet('e2e:orig-add');
    let plan = db.planStockCorrection({ original: origAdd, linkMap: lm(), change: { qty: 15, sku: 'S26-256GB-VIOLET' }, levelOf: lvl({ 'S26-256GB-VIOLET': 16 }), laterSet: noLater });
    check('planner: 16 → 15 on the same SKU applies −1', plan.ok && plan.applies.length === 1 && plan.applies[0].applied === -1 && plan.data.toQty === 15 && /−1 on S26-256GB-VIOLET \(16 → 15\)/.test(plan.text), plan);
    plan = db.planStockCorrection({ original: origAdd, linkMap: lm(), change: { qty: 16, sku: 'S26-256GB-BLUE' }, levelOf: lvl({ 'S26-256GB-VIOLET': 16, 'S26-256GB-BLUE': 3 }), laterSet: noLater });
    check('planner: a SKU change moves the units: −16 off the old listing, +16 onto the new', plan.ok && plan.applies.length === 2 && plan.applies[0].applied === -16 && plan.applies[1].sku === 'S26-256GB-BLUE' && plan.applies[1].applied === 16, plan);
    plan = db.planStockCorrection({ original: origAdd, linkMap: lm(), change: { qty: 16, sku: 'NOT-A-LISTING' }, levelOf: lvl({ 'S26-256GB-VIOLET': 16 }), laterSet: noLater });
    check('planner: a SKU that is not in Linnworks is refused', plan.ok === false && /not in Linnworks/.test(plan.error), plan);
    plan = db.planStockCorrection({ original: origAdd, linkMap: lm(), change: { del: true }, levelOf: lvl({ 'S26-256GB-VIOLET': 2 }), laterSet: noLater });
    check('planner: deleting a +16 line with only 2 on hand removes 2 and says so (floor at zero)', plan.ok && plan.applies[0].delta === -16 && plan.applies[0].applied === -2 && /removed 2 of 16, only 2 on hand/.test(plan.notes.join(' ')), plan);
    plan = db.planStockCorrection({ original: origAdd, linkMap: lm(), change: { del: true }, levelOf: lvl({ 'S26-256GB-VIOLET': 20 }), laterSet: () => ({ day: '2026-09-22' }) });
    check('planner rule 1: a later hand-set count makes the delete record-only', plan.ok && plan.recordOnly === true && plan.applies[0].applied === 0 && plan.applies[0].skipped === 'later-set' && /set by hand on 09\/22, record only/.test(plan.notes[0]), plan);
    db.logStockChanges([{ gid: 'e2e:orig-ret', sku: 'S26-256GB-VIOLET', delta: 1, levelAfter: 17, reason: 'return', computer: 'Front desk', ref: 'PO-1' }]);
    plan = db.planStockCorrection({ original: db.stockLogGet('e2e:orig-ret'), linkMap: lm(), change: { del: true }, levelOf: lvl({}), laterSet: noLater });
    check('planner: a return line points to Returns instead', plan.ok === false && /corrected in Returns/.test(plan.error), plan);
    // record the 16 → 15 correction the way stock:historyApply does, then the line's effective state + marks follow the link
    db.logStockChanges([{ gid: 'e2e:fix-1', sku: 'S26-256GB-VIOLET', delta: -1, reason: 'edit-qty', computer: 'Office', note: '16 → 15 units · corrects the entry from 09/21', linkKind: 'edit', linkGid: 'e2e:orig-add', data: { kind: 'edit', fromSku: 'S26-256GB-VIOLET', fromQty: 16, toSku: 'S26-256GB-VIOLET', toQty: 15, applied: [{ sku: 'S26-256GB-VIOLET', delta: -1 }] } }]);
    let eff = db.stockLogEffective(db.stockLogGet('e2e:orig-add'), lm());
    check('effective state after a correction: 15 units, corrected, not deleted', eff.qty === 15 && eff.corrected === true && eff.deleted === false, eff);
    plan = db.planStockCorrection({ original: db.stockLogGet('e2e:orig-add'), linkMap: lm(), change: { del: true }, levelOf: lvl({ 'S26-256GB-VIOLET': 40 }), laterSet: noLater });
    check('planner: deleting a corrected line takes out its corrected quantity (15, not 16)', plan.ok && plan.applies[0].applied === -15, plan);
    plan = db.planStockCorrection({ original: db.stockLogGet('e2e:fix-1'), linkMap: lm(), change: { qty: 3 }, levelOf: lvl({}), laterSet: noLater });
    check('planner: a correction line cannot be edited, only deleted', plan.ok === false && /can be deleted/.test(plan.error), plan);
    plan = db.planStockCorrection({ original: db.stockLogGet('e2e:fix-1'), linkMap: lm(), change: { del: true }, levelOf: lvl({ 'S26-256GB-VIOLET': 40 }), laterSet: noLater });
    check('planner: deleting the correction reverses exactly what it applied (+1)', plan.ok && plan.applies.length === 1 && plan.applies[0].applied === 1, plan);
    db.logStockChanges([{ gid: 'e2e:del-fix-1', sku: 'S26-256GB-VIOLET', delta: 1, reason: 'deleted', computer: 'Office', note: 'deleted the entry from 09/23', linkKind: 'delete', linkGid: 'e2e:fix-1', data: { kind: 'delete', applied: [{ sku: 'S26-256GB-VIOLET', delta: 1 }] } }]);
    eff = db.stockLogEffective(db.stockLogGet('e2e:orig-add'), lm());
    check('deleting the correction restores the original: 16 units, no longer corrected', eff.qty === 16 && eff.corrected === false, eff);
    const ann = db.annotateStockRows(db.stockHistory('S26-256GB-VIOLET'));
    const annOrig = ann.find(r => r.gid === 'e2e:orig-add'), annFix = ann.find(r => r.gid === 'e2e:fix-1');
    check('annotated rows: the original has no live marks left, the undone correction carries its own deleted mark and points at the original',
      annOrig && annOrig.marks.length === 0 && annFix && annFix.marks.length === 1 && annFix.marks[0].kind === 'delete' && annFix.target && annFix.target.gid === 'e2e:orig-add' && annFix.eff.deleted === true, { annOrig: annOrig && annOrig.marks, annFix: annFix && { marks: annFix.marks, target: annFix.target } });
    // a fresh delete on the original, for the on-screen marks
    db.logStockChanges([{ gid: 'e2e:del-orig', sku: 'S26-256GB-VIOLET', delta: -16, reason: 'deleted', computer: 'Office', note: 'deleted the entry from 09/21', linkKind: 'delete', linkGid: 'e2e:orig-add', data: { kind: 'delete', fromSku: 'S26-256GB-VIOLET', fromQty: 16, applied: [{ sku: 'S26-256GB-VIOLET', delta: -16 }] } }]);
    await exec(`openStockHistory('S26-256GB-VIOLET')`);
    await new Promise(r => setTimeout(r, 300));
    res = await exec(`(() => { const L = [...document.querySelectorAll('#stockHistBody .sh-line')]; const g = (gid) => L.find(l => l.dataset.gid === gid); return {
      acts: L.map(l => l.querySelector('.sh-act').textContent),
      origDeleted: g('e2e:orig-add').classList.contains('is-deleted'), origMark: g('e2e:orig-add').querySelector('.sh-mark') ? g('e2e:orig-add').querySelector('.sh-mark').textContent : '',
      origTools: !!g('e2e:orig-add').querySelector('.sh-edit-btn'), delBack: (g('e2e:del-orig').querySelector('.sh-goto') || {}).textContent || '',
      retTools: (g('e2e:orig-ret').querySelector('.sh-tools') || {}).textContent || '', fixUndone: g('e2e:fix-1').classList.contains('is-deleted') }; })()`);
    check('stock history rows: DELETED pill, the original struck through with a clickable "deleted" mark and no tools, the DELETED line pointing back, the return line pointing to Returns',
      res && res.acts.includes('DELETED') && res.origDeleted === true && res.origMark === 'deleted' && res.origTools === false
        && /deleted the entry from 9\/21 by STOCK-ROOM/.test(res.delBack) && /edit in Returns/.test(res.retTools) && res.fixUndone === true,
      res);
    // the jump: clicking the DELETED line's pointer flashes the original
    res = await exec(`(() => { document.querySelector('#stockHistBody .sh-line[data-gid="e2e:del-orig"] .sh-goto').click(); return document.querySelector('#stockHistBody .sh-line[data-gid="e2e:orig-add"]').classList.contains('is-flash'); })()`);
    check('stock history rows: the pointer jumps to and flashes the original line', res === true, res);
    // the editor opens in place on an editable line and asks the planner (refused in capture-only, shown inline, never thrown)
    db.logStockChanges([{ gid: 'e2e:orig-add-2', sku: 'S26-256GB-VIOLET', delta: 5, levelAfter: 5, reason: 'bulk-add', computer: 'Stock room' }]);
    await exec(`openStockHistory('S26-256GB-VIOLET')`);
    await new Promise(r => setTimeout(r, 300));
    res = await exec(`(() => { document.querySelector('#stockHistBody .sh-line[data-gid="e2e:orig-add-2"] .sh-edit-btn').click(); const l = document.querySelector('#stockHistBody .sh-line[data-gid="e2e:orig-add-2"]'); return { editing: l.classList.contains('sh-editing'), qty: l.querySelector('.sh-edit-qty').value, sku: l.querySelector('.sh-edit-sku').value, save: l.querySelector('.sh-edit-save').disabled }; })()`);
    await new Promise(r => setTimeout(r, 300));
    res.preview = await exec(`document.querySelector('#stockHistBody .sh-line[data-gid="e2e:orig-add-2"] .sh-edit-preview').textContent`);
    check('stock history editor: opens in place with the line\'s qty and SKU, Save disabled until the plan answers, capture-only refusal shown inline',
      res && res.editing === true && res.qty === '5' && res.sku === 'S26-256GB-VIOLET' && res.save === true && /Capture-only/.test(res.preview), res);
    await exec(`$('stockHistDialog').close()`);
    await exec(`$('historyDialog').close()`);

    // 36. returns resize: whole-width grip + per-column grips on the log
    // (the worksheet left with design C, 2026-08-07 — the log is the sheet)
    const retGrips = await exec(`[
      !!$('retGrip'),
      document.querySelectorAll('#retPastBox thead .col-grip').length,
    ]`);
    // one grip per column between the row number and the actions: 10
    check('returns log: shared width grip + column grips',
      retGrips[0] === true && retGrips[1] === 10, retGrips);

    // 37. shipped-orders file import: header detection ignores the "Update
    // Tracking Number" column, per-PO dedupe, bulk fill + conflict report
    const shipfile = require('./shipfile.js');
    const shipCsv = require('path').join(app.getPath('userData'), 'ship-test.csv');
    fs.writeFileSync(shipCsv, [
      'PO#,Order#,Status,Carrier,Tracking Number,Update Tracking Number',
      '119990000000001,2001,Shipped,UPS,1Z0000000000000001,',
      '119990000000001,2001,Shipped,UPS,1Z0000000000000001,',
      '119990000000002,2002,Shipped,FedEx,881122334455,',
      '119990000000003,2003,Shipped,UPS,1Z0000000000000003,',
      '119990000000009,2009,Shipped,UPS,1Z0000000000000009,',
    ].join('\n'));
    const shipRecs = shipfile.extractShipped(shipCsv);
    check('shipped file parses with the right tracking column',
      shipRecs.length === 5 && shipRecs[0].tracking === '1Z0000000000000001' && shipRecs[0].carrier === 'UPS',
      shipRecs.slice(0, 2));
    const s1 = db.createRow({ channel: 'walmart', orderNumber: '119990000000001', origin: 'linnworks' });
    const s2 = db.createRow({ channel: 'walmart', orderNumber: '119990000000002', origin: 'linnworks' });
    const s3 = db.createRow({ channel: 'walmart', orderNumber: '119990000000003', origin: 'linnworks' });
    db.setTracking(s3.id, 'DIFFERENT-TRACKING', 'USPS');
    const shipSum = shipfile.applyShipped(db, shipRecs);
    check('shipped import fills empty rows, spares filled ones, reports the rest',
      shipSum.filled === 2
        && db.getRow(s1.id).tracking === '1Z0000000000000001'
        && db.getRow(s2.id).tracking === '881122334455'
        && db.getRow(s2.id).carrier === 'FedEx'
        && db.getRow(s3.id).tracking === 'DIFFERENT-TRACKING'
        && shipSum.conflicts.length === 1
        && shipSum.notInQueue.length === 1 && shipSum.notInQueue[0] === '119990000000009',
      shipSum);
    db.deleteRow(s1.id);
    db.deleteRow(s2.id);
    db.deleteRow(s3.id);

    // 37b. Walmart orders Linnworks never imported (owner 2026-12-05): a label
    // bought on Seller Center ships the order before Linnworks takes it in,
    // and the stock never comes off. wmmissed.js adds those orders and
    // processes them. Walmart and Linnworks are both faked: a list of Walmart
    // orders, and a small Linnworks with open orders, processed orders,
    // listing links and stock levels.
    {
      const wmmissed = require('./wmmissed');
      const NOW = Date.UTC(2026, 11, 5, 18, 0, 0);
      const H = 3600000;
      const SINCE = NOW - 12 * H;
      const ZERO = '00000000-0000-0000-0000-000000000000';
      const SID = '11111111-1111-4111-8111-111111111111';
      const SID2 = '22222222-2222-4222-8222-222222222222';
      const SID3 = '33333333-3333-4333-8333-333333333333';
      const SID4 = '44444444-4444-4444-8444-444444444444';
      const SID5 = '55555555-5555-4555-8555-555555555555';
      const wmOrder = (po, o = {}) => {
        const qty = o.qty || 1;
        return {
          purchaseOrderId: po, customerOrderId: `C${po}`, orderDate: o.placed, customerEmailId: 'buyer@relay.example',
          shipNode: { id: '10001467995' },
          shippingInfo: { phone: '5550100', methodCode: 'Value', estimatedShipDate: o.placed + 24 * H,
            postalAddress: { name: 'Test Buyer', address1: '1 Main St', city: 'Chicago', state: 'IL', postalCode: '60601', country: 'USA' } },
          orderLines: { orderLine: [{
            lineNumber: '1', item: { sku: o.sku || 'X230-128GB-GRAY-GLOBAL', productName: 'Tablet' }, orderLineQuantity: { amount: String(qty) },
            charges: { charge: [{ chargeType: 'PRODUCT', chargeAmount: { amount: 199.99 * qty }, tax: o.tax ? { taxAmount: { amount: o.tax } } : null }] },
            orderLineStatuses: { orderLineStatus: [{ status: o.status || 'Shipped', statusQuantity: { amount: String(qty) },
              trackingInfo: o.ship ? { shipDateTime: o.ship, carrierName: { carrier: 'UPS' }, trackingNumber: `1Z271G87${po.slice(-10)}` } : undefined }] },
          }] },
        };
      };
      const mkWm = (orders) => ({
        asked: 0,
        async sellerOrdersSince() { this.asked++; return orders; },
        async rawOrder(po) { const o = orders.find(x => x.purchaseOrderId === po); if (!o) throw new Error(`Walmart has no order ${po}.`); return o; },
      });
      const mkLw = () => {
        const L = {
          created: [], deleted: [], cancelled: [], moved: [], tracking: [], notes: [], searches: [], adjust: [], noTakeBack: false,
          open: new Map(), done: new Map(), doneRaw: new Map(),
          levels: { [SID]: 5, [SID2]: 0, [SID3]: 0, [SID4]: 4, [SID5]: 9 },
          links: { 'X230-128GB-GRAY-GLOBAL': { sid: SID, sku: 'X230-128GB-GRAY' }, 'S26-FE-256GB-PISTACHIO-WM': { sid: SID2, sku: 'S26-FE-256GB-PISTACHIO' },
            // a bundle: the listing links to a parent with no stock of its own, made of a tablet and a case
            'X210-CASE-BUNDLE-WM': { sid: SID3, sku: 'X210-64GB-GRAY-CASE', parts: [{ sid: SID4, sku: 'X210-64GB-GRAY' }, { sid: SID5, sku: 'CASE-X210' }] } },
          searchOk: true, bulkOk: true, processState: 'PROCESSED', noDelete: false, onCreate: null, next: 122600,
          has(po) { L.done.set(po, { orderId: `done-${po}`, numOrderId: 1, source: 'WALMART', refs: [po, `C${po}`] }); },
          async getLocations() { return [{ id: 'LOC-W', name: 'Digital World Shop' }, { id: 'LOC-D', name: 'DropShip' }]; },
          async listOpenOrders(fc) { return [...L.open.values()].filter(o => o.raw.FulfilmentLocationId === fc).map(o => ({ orderId: o.orderId, numOrderId: o.numOrderId, reference: o.reference, source: o.source })); },
          async openOrdersByReference(ref, fc) { return [...L.open.values()].filter(o => o.raw.FulfilmentLocationId === fc && o.reference === ref).map(o => ({ orderId: o.orderId, numOrderId: o.numOrderId, source: o.source })); },
          async searchProcessedRefs(term) { L.searches.push(term); return L.searchOk ? [...L.done.values()].filter(r => r.refs.includes(term)) : []; },
          async processedRefsSince() { const s = new Set(); if (L.bulkOk) for (const r of L.done.values()) for (const k of r.refs) s.add(k); return s; },
          async getMappingChannels() { return [{ id: 2, source: 'EBAY', subSource: 'EBAY0' }, { id: 1, source: 'WALMART', subSource: '10001467995' }]; },
          async createOrders(orders, locationName) {
            const order = orders[0];
            const n = ++L.next;
            const id = `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
            const raw = {
              OrderId: id, NumOrderId: n, Processed: false, FulfilmentLocationId: L.landAt || 'LOC-W',
              GeneralInfo: { ReferenceNum: order.ReferenceNumber, ExternalReferenceNum: order.ExternalReference, Source: order.Source, IsParked: false }, ShippingInfo: {},
              Items: order.OrderItems.map(it => { const k = L.links[it.ChannelSKU]; return { ItemNumber: it.ItemNumber, ChannelSKU: it.ChannelSKU, SKU: k ? k.sku : it.ChannelSKU, StockItemId: k ? k.sid : ZERO, IsUnlinked: !k, Quantity: it.Qty, IsService: false,
                CompositeSubItems: ((k && k.parts) || []).map(c => ({ SKU: c.sku, StockItemId: c.sid, Quantity: it.Qty, IsService: false })) }; }),
            };
            L.created.push({ order, locationName, id });
            L.open.set(id, { orderId: id, numOrderId: n, reference: order.ReferenceNumber, source: order.Source, raw });
            if (L.onCreate) L.onCreate(raw);
            return [id];
          },
          async getOrderRaw(id) { return (L.open.get(id) || {}).raw || L.doneRaw.get(id) || null; },
          async deleteOrder(id) { if (L.noDelete) throw new Error('no permission'); L.deleted.push(id); L.open.delete(id); },
          async cancelOrder(id) { L.cancelled.push(id); L.open.delete(id); return 'Order cancelled'; },
          async moveOrdersToLocation(ids, loc) { for (const id of ids) { L.moved.push({ id, loc }); L.open.get(id).raw.FulfilmentLocationId = loc; } },
          async getLevelAt(sid) { return L.levels[sid] || 0; },
          sidOf(sku) { for (const k of Object.values(L.links)) { if (k.sku === sku) return k.sid; for (const c of k.parts || []) if (c.sku === sku) return c.sid; } return ''; },
          async changeStockLevels(entries, loc, source, meta) {
            for (const e of entries) {
              if (e.delta < 0 && L.noTakeBack) throw new Error('Linnworks is busy');
              const sid = L.sidOf(e.sku);
              if (!sid) throw new Error(`no stock item ${e.sku}`);
              L.levels[sid] = (L.levels[sid] || 0) + e.delta;
              L.adjust.push({ sku: e.sku, delta: e.delta, loc, source, ref: (meta || {}).ref || '' });
            }
          },
          async setTracking(id, info, trk, svc) { L.tracking.push({ id, trk, svc }); },
          async addOrderNote(id, note) { L.notes.push({ id, note }); },
          async unparkOrders() {},
          async processOrder(num, loc) {
            if (L.processState !== 'PROCESSED') return { processedState: L.processState, message: 'Order is locked' };
            const o = [...L.open.values()].find(x => String(x.numOrderId) === String(num) && x.raw.FulfilmentLocationId === loc);
            if (!o) return { processedState: 'NOT_FOUND', message: '' };
            for (const it of o.raw.Items) for (const p of (it.CompositeSubItems.length ? it.CompositeSubItems : [it])) L.levels[p.StockItemId] = (L.levels[p.StockItemId] || 0) - p.Quantity;
            o.raw.Processed = true;
            L.open.delete(o.orderId);
            L.doneRaw.set(o.orderId, o.raw);
            L.done.set(o.reference, { orderId: o.orderId, numOrderId: o.numOrderId, source: o.source, refs: [o.reference, o.raw.GeneralInfo.ExternalReferenceNum] });
            return { processedState: 'PROCESSED', message: '' };
          },
        };
        return L;
      };
      let clock = NOW;
      const pub = [];
      const pass = (wm, lw, store, cfg) => wmmissed.run({
        wm, lw, store, now: () => clock, sleep: async () => {}, publish: (r) => pub.push(r),
        cfg: { locationId: 'LOC-W', locationName: 'Digital World Shop', since: new Date(SINCE).toISOString(), dryRun: false, carrierServices: { ups: { id: 'SVC-UPS', name: 'UPS GROUND' } }, ...(cfg || {}) },
      });

      // reading a Walmart order
      const two = wmOrder('129130000000100', { placed: NOW - 5 * H, ship: NOW - 4 * H });
      two.orderLines.orderLine.push({ lineNumber: '2', item: { sku: 'CASE-1' }, orderLineQuantity: { amount: '1' }, orderLineStatuses: { orderLineStatus: [{ status: 'Cancelled', statusQuantity: { amount: '1' } }] } });
      const rd = wmmissed.readOrder(two);
      check('missed walmart orders: an order is read without its cancelled line, with the label time, carrier and tracking',
        rd.po === '129130000000100' && rd.co === 'C129130000000100' && rd.lines.length === 1 && rd.units === 1 && rd.shippedAll && rd.shipAt === NOW - 4 * H
          && rd.carrier === 'UPS' && rd.tracking === '1Z271G870000000100' && wmmissed.isDue(rd, NOW), rd);
      const part = wmOrder('129130000000101', { placed: NOW - 5 * H, ship: NOW - 4 * H });
      part.orderLines.orderLine.push({ lineNumber: '2', item: { sku: 'CASE-1' }, orderLineQuantity: { amount: '1' }, orderLineStatuses: { orderLineStatus: [{ status: 'Acknowledged', statusQuantity: { amount: '1' } }] } });
      check('missed walmart orders: part shipped, not shipped, or shipped under an hour ago is not due',
        !wmmissed.isDue(wmmissed.readOrder(part), NOW)
          && !wmmissed.isDue(wmmissed.readOrder(wmOrder('129130000000102', { placed: NOW - 5 * H, status: 'Acknowledged' })), NOW)
          && !wmmissed.isDue(wmmissed.readOrder(wmOrder('129130000000103', { placed: NOW - 2 * H, ship: NOW - 0.5 * H })), NOW));

      // one pass: only the order Linnworks holds nowhere is added
      wmmissed.reset();
      const orders = [
        wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }),               // in Linnworks, processed
        wmOrder('129130000000002', { placed: NOW - 3 * H, ship: NOW - 2.5 * H, tax: 16.5 }),   // missed
        wmOrder('129130000000003', { placed: NOW - 1 * H, ship: NOW - 0.3 * H }),              // shipped too recently
        wmOrder('129130000000004', { placed: NOW - 4 * H, ship: NOW - 2 * H }),                // open in Linnworks
        wmOrder('129130000000005', { placed: SINCE - 2 * H, ship: SINCE - 1 * H }),            // from before it was switched on
        wmOrder('129130000000006', { placed: NOW - 4 * H, status: 'Cancelled' }),              // cancelled
        wmOrder('129130000000007', { placed: NOW - 4 * H, status: 'Acknowledged' }),           // not shipped yet
      ];
      let wm = mkWm(orders);
      let lw = mkLw();
      lw.has('129130000000001');
      lw.open.set('open-4', { orderId: 'open-4', numOrderId: 9, reference: '129130000000004', source: 'WALMART', raw: { FulfilmentLocationId: 'LOC-D' } });
      let store = wmmissed.memoryStore();
      let r1 = await pass(wm, lw, store);
      const made = lw.created[0] || { order: { OrderItems: [{}], DeliveryAddress: {} } };
      check('missed walmart orders: of seven Walmart orders, only the one that shipped over an hour ago and is nowhere in Linnworks is added',
        r1.ok && lw.created.length === 1 && made.order.ReferenceNumber === '129130000000002' && r1.added.length === 1 && r1.attention.length === 0, { r1, created: lw.created.map(c => c.order.ReferenceNumber) });
      check('missed walmart orders: it goes in as WALMART MISSED on the Walmart listing links, at the warehouse, with the PO#, the customer order number, the price before tax and the ship-to',
        made.order.Source === 'WALMART MISSED' && made.order.MappingSource === 'WALMART' && made.order.SubSource === '10001467995' && made.locationName === 'Digital World Shop'
          && made.order.SecondaryReferenceNumber === '129130000000002' && made.order.ExternalReference === 'C129130000000002'
          && made.order.OrderItems.length === 1 && made.order.OrderItems[0].ChannelSKU === 'X230-128GB-GRAY-GLOBAL' && made.order.OrderItems[0].Qty === 1
          && made.order.OrderItems[0].PricePerUnit === 199.99 && Math.abs(made.order.OrderItems[0].TaxRate - 8.2504) < 0.001 && made.order.OrderItems[0].TaxCostInclusive === false
          && made.order.DeliveryAddress.PostCode === '60601' && made.order.DeliveryAddress.Country === 'United States'
          && made.order.ReceivedDate === new Date(NOW - 3 * H).toISOString(), made.order);
      const rec = store.get('129130000000002') || {};
      check('missed walmart orders: the order is processed with its tracking and the UPS shipping method, the stock comes off (5 to 4), and nothing is left open',
        lw.done.has('129130000000002') && lw.open.size === 1 && lw.levels[SID] === 4
          && lw.tracking.length === 1 && lw.tracking[0].trk === '1Z271G870000000002' && lw.tracking[0].svc === 'SVC-UPS'
          && lw.notes.length === 1 && /label was bought on Walmart before Linnworks imported the order \(1Z271G870000000002\)/.test(lw.notes[0].note)
          && lw.deleted.length === 0 && lw.cancelled.length === 0, { open: [...lw.open.keys()], levels: lw.levels, tracking: lw.tracking, notes: lw.notes });
      check('missed walmart orders: the record names the stock SKU, the level before and after and the Linnworks order, and holds nothing about the customer',
        rec.state === 'added' && rec.lwOrder === 122601 && rec.mins === 30 && rec.lines.length === 1 && rec.lines[0].stock === 'X230-128GB-GRAY' && rec.lines[0].sku === 'X230-128GB-GRAY-GLOBAL'
          && rec.lines[0].qty === 1 && rec.lines[0].before === 5 && rec.lines[0].after === 4 && pub.length === 1 && pub[0].po === '129130000000002'
          && !/Test Buyer|Main St|60601|5550100|relay\.example/.test(JSON.stringify(rec)), rec);
      // the next pass, and one after the too-recent order has aged, add nothing twice
      const r2 = await pass(wm, lw, store);
      check('missed walmart orders: the next pass adds nothing again', r2.ok && lw.created.length === 1 && r2.added.length === 0 && lw.levels[SID] === 4, r2);
      clock = NOW + 1 * H;
      const r3 = await pass(wm, lw, store);
      check('missed walmart orders: an order that was too fresh is added once its hour is up, and only that one',
        r3.ok && r3.added.length === 1 && lw.created.length === 2 && lw.created[1].order.ReferenceNumber === '129130000000003' && lw.levels[SID] === 3, r3);
      clock = NOW;

      // a listing with no stock item behind it, and a SKU Linnworks shows at none
      wmmissed.reset();
      wm = mkWm([
        wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }),
        wmOrder('129130000000008', { placed: NOW - 3 * H, ship: NOW - 2 * H, sku: 'NOT-LINKED-1' }),
        wmOrder('129130000000009', { placed: NOW - 3 * H, ship: NOW - 2 * H, sku: 'S26-FE-256GB-PISTACHIO-WM' }),
      ]);
      lw = mkLw();
      lw.has('129130000000001');
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      const un = store.get('129130000000008') || {};
      const zero = store.get('129130000000009') || { lines: [{}] };
      check('missed walmart orders: an order whose listing is not linked is taken out of Linnworks again and waits for a person, with what to do in plain words',
        r1.ok && r1.attention.length === 1 && un.state === 'attention' && wmmissed.needsLook(un) && /NOT-LINKED-1 is not linked to a SKU in Linnworks\.$/.test(un.reason)
          && /Stock › Actions › Mappings\. Then press Try again\.$/.test(un.todo) && lw.created.length === 2 && lw.deleted.length === 1 && lw.open.size === 0, { r1, un });
      // Linnworks shows none and one shipped: the order still goes on record.
      // The unit Linnworks never counted is put in and the order takes it
      // straight out, so the count stays at zero and never goes below.
      check('missed walmart orders: a SKU Linnworks shows at none: the order is added all the same and the count stays at zero, never below',
        r1.added.length === 1 && zero.state === 'added' && lw.done.has('129130000000009') && lw.levels[SID2] === 0
          && zero.lines[0].stock === 'S26-FE-256GB-PISTACHIO' && zero.lines[0].before === 0 && zero.lines[0].after === 0 && zero.lines[0].short === 1
          && lw.adjust.length === 1 && lw.adjust[0].sku === 'S26-FE-256GB-PISTACHIO' && lw.adjust[0].delta === 1 && lw.adjust[0].loc === 'LOC-W'
          && /^WALMART MISSED PO 129130000000009: shipped but not in the count$/.test(lw.adjust[0].source) && lw.adjust[0].ref === '129130000000009', { zero, adjust: lw.adjust });
      clock = NOW + 2 * H;
      const r2b = await pass(wm, lw, store);
      check('missed walmart orders: the one that waits for a person is not tried again on its own', r2b.ok && lw.created.length === 2 && r2b.attention.length === 0 && r2b.added.length === 0, r2b);
      // the listing gets its link (to a SKU with 3 in stock): Try again adds it
      lw.links['NOT-LINKED-1'] = { sid: SID, sku: 'X230-128GB-GRAY' };
      lw.levels[SID] = 3;
      const asked = store.retry('129130000000008');
      const r3b = await pass(wm, lw, store);
      check('missed walmart orders: after the listing is linked, Try again adds the order (3 to 2)',
        asked && r3b.added.length === 1 && r3b.added[0].po === '129130000000008' && lw.levels[SID] === 2 && store.get('129130000000008').state === 'added' && lw.adjust.length === 1, r3b);
      clock = NOW;

      // Linnworks holds fewer than left, or is already below zero
      wmmissed.reset();
      wm = mkWm([
        wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }),
        wmOrder('129130000000020', { placed: NOW - 4 * H, ship: NOW - 2 * H, qty: 2 }),
        wmOrder('129130000000021', { placed: NOW - 3 * H, ship: NOW - 2 * H, sku: 'S26-FE-256GB-PISTACHIO-WM' }),
      ]);
      lw = mkLw();
      lw.has('129130000000001');
      lw.levels[SID] = 1;
      lw.levels[SID2] = -2;
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      const few = store.get('129130000000020') || { lines: [{}] };
      const neg = store.get('129130000000021') || { lines: [{}] };
      check('missed walmart orders: Linnworks holds 1 and 2 shipped: the 1 it had comes off and the count ends at zero',
        r1.added.length === 2 && few.state === 'added' && few.lines[0].before === 1 && few.lines[0].after === 0 && few.lines[0].short === 1 && lw.levels[SID] === 0, few);
      check('missed walmart orders: a count already below zero is left exactly where it was',
        neg.state === 'added' && neg.lines[0].before === -2 && neg.lines[0].after === -2 && neg.lines[0].short === 1 && lw.levels[SID2] === -2 && lw.open.size === 0, neg);

      // units were put in, then Linnworks would not process the order: they come out again before the order goes
      wmmissed.reset();
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000022', { placed: NOW - 3 * H, ship: NOW - 2 * H, sku: 'S26-FE-256GB-PISTACHIO-WM' })]);
      lw = mkLw();
      lw.has('129130000000001');
      lw.processState = 'LOCKED';
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      check('missed walmart orders: when the order cannot be processed, the unit that was put in comes out again and the order is removed (count back at 0)',
        r1.attention.length === 1 && !wmmissed.needsLook(r1.attention[0]) && lw.levels[SID2] === 0 && lw.open.size === 0 && lw.deleted.length === 1
          && lw.adjust.map(a => a.delta).join(',') === '1,-1' && /not added, count put back$/.test(lw.adjust[1].source), { r1, adjust: lw.adjust });
      // the same, but the unit cannot be taken back out: the order stays open
      // (so nothing can sell) and the next pass finishes that same order
      wmmissed.reset();
      lw = mkLw();
      lw.has('129130000000001');
      lw.processState = 'LOCKED';
      lw.noTakeBack = true;
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      const stuck = store.get('129130000000022') || {};
      const heldOpen = lw.open.size === 1 && lw.levels[SID2] === 1 && lw.deleted.length === 0 && /Open order \d+ is still in Linnworks\.$/.test(stuck.reason);
      lw.processState = 'PROCESSED';
      lw.noTakeBack = false;
      clock = NOW + 0.75 * H;
      const fin = await pass(wm, lw, store);
      check('missed walmart orders: if the unit cannot be taken back out, the order stays open and the next pass finishes that same order (no second copy, count at 0)',
        heldOpen && fin.added.length === 1 && lw.created.length === 1 && lw.open.size === 0 && lw.levels[SID2] === 0 && store.get('129130000000022').state === 'added', { stuck, fin, levels: lw.levels[SID2] });
      clock = NOW;

      // Skip: a person says to leave an order out. It stops waiting, nothing is written, and Try again brings it back.
      wmmissed.reset();
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000023', { placed: NOW - 3 * H, ship: NOW - 2 * H, sku: 'NOT-LINKED-1' })]);
      lw = mkLw();
      lw.has('129130000000001');
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      const skippedRec = store.skip('129130000000023');
      const afterSkip = await pass(wm, lw, store);
      const listed = wmmissed.list(store, [], 'PACK');
      check('missed walmart orders: a skipped order stops waiting for anyone and is not tried again; Try again brings it back',
        skippedRec && skippedRec.state === 'skipped' && !wmmissed.needsLook(skippedRec) && wmmissed.settled(skippedRec, clock) && afterSkip.ok && lw.created.length === 1
          && listed.length === 1 && listed[0].look === false && store.skip('129130000000023') === null
          && store.retry('129130000000023') === true && store.get('129130000000023').state === 'attention', { skippedRec, afterSkip, listed });
      // the order turns up in Linnworks by another way (added by hand): it stops waiting on its own
      r1 = await pass(wm, lw, store);
      const waits = wmmissed.needsLook(store.get('129130000000023'));
      lw.has('129130000000023');
      pub.length = 0;
      const seenNow = await pass(wm, lw, store);
      check('missed walmart orders: an order that waited for a person and has since turned up in Linnworks stops waiting on its own',
        waits && seenNow.ok && store.get('129130000000023').state === 'found' && !wmmissed.needsLook(store.get('129130000000023')) && lw.created.length === 2
          && pub.some(r => r.po === '129130000000023' && r.state === 'found'), { rec: store.get('129130000000023'), seenNow });

      // Linnworks will not process it: the order comes out again, and a later pass tries once more
      wmmissed.reset();
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000010', { placed: NOW - 3 * H, ship: NOW - 2 * H })]);
      lw = mkLw();
      lw.has('129130000000001');
      lw.processState = 'LOCKED';
      lw.noDelete = true; // no delete permission: it is cancelled instead
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      const lk = store.get('129130000000010') || {};
      check('missed walmart orders: when Linnworks will not process the order it is never left open (cancelled where it cannot be deleted)',
        r1.attention.length === 1 && lk.state === 'attention' && lk.tries === 1 && /would not process it: Order is locked/.test(lk.reason)
          && lw.open.size === 0 && lw.cancelled.length === 1 && lw.levels[SID] === 5, { r1, lk });
      const soon = await pass(wm, lw, store);
      lw.processState = 'PROCESSED';
      clock = NOW + 0.75 * H;
      const later = await pass(wm, lw, store);
      check('missed walmart orders: a failed order waits half an hour, then goes through on the next pass',
        soon.added.length === 0 && soon.attention.length === 0 && lw.created.length === 2 && later.added.length === 1 && lw.levels[SID] === 4 && store.get('129130000000010').state === 'added' && lw.open.size === 0, { soon, later });
      clock = NOW;

      // a Linnworks search that answers nothing must not add every order again
      wmmissed.reset();
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000011', { placed: NOW - 3 * H, ship: NOW - 2 * H })]);
      lw = mkLw();
      lw.has('129130000000001');
      lw.has('129130000000011'); // Linnworks has both
      lw.bulkOk = false;
      lw.searchOk = false;
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      check('missed walmart orders: when Linnworks finds nothing at all, nothing is added and the pass says why',
        !r1.ok && /nothing was added/.test(r1.error) && lw.created.length === 0, r1);
      lw.bulkOk = true; // the pages answer, the single search still does not
      wmmissed.reset();
      const wm2 = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000012', { placed: NOW - 3 * H, ship: NOW - 2 * H })]);
      r1 = await pass(wm2, lw, store);
      check('missed walmart orders: an order is only added after a search for an order Linnworks holds has found it',
        !r1.ok && /did not find an order it holds/.test(r1.error) && lw.created.length === 0 && lw.searches.includes('129130000000001'), r1);
      lw.searchOk = true;
      r1 = await pass(wm2, lw, store);
      check('missed walmart orders: once the search answers again, the missed order is added', r1.ok && r1.added.length === 1 && lw.created.length === 1, r1);

      // far more missing than usual is not a missed label
      wmmissed.reset();
      const many = [wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H })];
      for (let i = 0; i < 12; i++) many.push(wmOrder(`1291300000002${String(i).padStart(2, '0')}`, { placed: NOW - 4 * H, ship: NOW - 2 * H }));
      lw = mkLw();
      lw.has('129130000000001');
      r1 = await pass(mkWm(many), lw, wmmissed.memoryStore());
      check('missed walmart orders: twelve of thirteen orders missing is not normal, so none is added',
        !r1.ok && /far more than usual/.test(r1.error) && lw.created.length === 0, r1);

      // dry run: it says what it would add, once, and writes nothing
      wmmissed.reset();
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000013', { placed: NOW - 3 * H, ship: NOW - 2 * H })]);
      lw = mkLw();
      lw.has('129130000000001');
      store = wmmissed.memoryStore();
      const d1 = await pass(wm, lw, store, { dryRun: true });
      const d2 = await pass(wm, lw, store, { dryRun: true });
      check('missed walmart orders: in a dry run nothing is written and the order is named once',
        d1.ok && d1.dry.length === 1 && d1.dry[0].po === '129130000000013' && d2.dry.length === 0 && lw.created.length === 0 && store.all().length === 0, { d1, d2 });

      // an order of ours a broken pass left open is finished, not added a second time
      wmmissed.reset();
      lw = mkLw();
      lw.has('129130000000001');
      await lw.createOrders([wmmissed.buildOrder(wmOrder('129130000000014', { placed: NOW - 3 * H, ship: NOW - 2 * H }), wmmissed.readOrder(wmOrder('129130000000014', { placed: NOW - 3 * H, ship: NOW - 2 * H })), '10001467995')], 'Digital World Shop');
      lw.open.values().next().value.raw.FulfilmentLocationId = 'LOC-D'; // and a Linnworks rule moved it to DropShip
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000014', { placed: NOW - 3 * H, ship: NOW - 2 * H })]);
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      check('missed walmart orders: an order it left open earlier is moved back to the warehouse and processed, without a second copy',
        r1.added.length === 1 && lw.created.length === 1 && lw.moved.length === 1 && lw.moved[0].loc === 'LOC-W' && lw.open.size === 0 && lw.levels[SID] === 4, r1);

      // the same left-open order in a dry run: named, not finished
      wmmissed.reset();
      lw = mkLw();
      lw.has('129130000000001');
      await lw.createOrders([wmmissed.buildOrder(wmOrder('129130000000014', { placed: NOW - 3 * H, ship: NOW - 2 * H }), wmmissed.readOrder(wmOrder('129130000000014', { placed: NOW - 3 * H, ship: NOW - 2 * H })), '10001467995')], 'Digital World Shop');
      r1 = await pass(wm, lw, wmmissed.memoryStore(), { dryRun: true });
      check('missed walmart orders: a dry run does not finish an order left open either',
        r1.ok && r1.dry.length === 1 && r1.added.length === 0 && lw.open.size === 1 && lw.levels[SID] === 5 && lw.tracking.length === 0 && lw.moved.length === 0, r1);

      // a bundle listing: the parts are what leaves the shelf, and what is checked against zero
      wmmissed.reset();
      lw = mkLw();
      lw.has('129130000000001');
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000016', { placed: NOW - 3 * H, ship: NOW - 2 * H, sku: 'X210-CASE-BUNDLE-WM' })]);
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      const bun = store.get('129130000000016') || { lines: [] };
      check('missed walmart orders: a bundle is added on its parts (tablet 4 to 3, case 9 to 8), not held back because the bundle itself shows none',
        r1.added.length === 1 && bun.state === 'added' && bun.lines.length === 2 && bun.lines[0].stock === 'X210-64GB-GRAY' && bun.lines[0].before === 4 && bun.lines[0].after === 3
          && bun.lines[1].stock === 'CASE-X210' && bun.lines[1].before === 9 && bun.lines[1].after === 8 && lw.levels[SID3] === 0, { r1, bun });

      // Linnworks imported the order after all, at the very moment ours went in: ours goes
      wmmissed.reset();
      lw = mkLw();
      lw.has('129130000000001');
      lw.onCreate = (raw) => { lw.open.set('own-15', { orderId: 'own-15', numOrderId: 5, reference: raw.GeneralInfo.ReferenceNum, source: 'WALMART', raw: { FulfilmentLocationId: 'LOC-W' } }); };
      wm = mkWm([wmOrder('129130000000001', { placed: NOW - 6 * H, ship: NOW - 3 * H }), wmOrder('129130000000015', { placed: NOW - 3 * H, ship: NOW - 2 * H })]);
      store = wmmissed.memoryStore();
      r1 = await pass(wm, lw, store);
      check('missed walmart orders: when Linnworks holds the order after all, the copy is removed and Linnworks\' own order is left alone',
        r1.ok && r1.added.length === 0 && r1.attention.length === 0 && lw.deleted.length === 1 && lw.open.size === 1 && lw.open.has('own-15') && lw.levels[SID] === 5 && store.all().length === 0, r1);

      // the list: this computer's records and the other stations', newest first
      const lst = wmmissed.list(
        { all: () => [{ po: 'A', state: 'added', at: '2026-12-05T10:00:00Z' }] },
        [{ op: 'put', station: 'OFFICE', ts: 1, row: { po: 'B', state: 'attention', at: '2026-12-05T09:00:00Z' } }, { op: 'put', station: 'OFFICE', ts: 2, row: { po: 'B', state: 'added', at: '2026-12-05T11:00:00Z' } },
          { op: 'put', station: 'PACK', ts: 3, row: { po: 'A', state: 'attention', at: '2026-12-05T12:00:00Z' } }],
        'PACK');
      check('missed walmart orders: the list joins this computer\'s records with the newest line each other station wrote',
        lst.length === 2 && lst[0].po === 'B' && lst[0].state === 'added' && lst[0].station === 'OFFICE' && lst[1].po === 'A' && lst[1].state === 'added' && lst[1].mine === true, lst);
      wmmissed.reset();

      // in the app: the tick stamps when it was switched on, the Orders header
      // gets its button with a count of what needs a look, and the list opens
      const wasCfg = await exec('api.getConfig()');
      check('missed walmart orders: off until ticked', !(wasCfg.wmMissed && wasCfg.wmMissed.enabled) && (await exec(`(refresh(), $('wmMissedBtn').hidden)`)) === true, wasCfg.wmMissed);
      const t0 = Date.now();
      const onCfg = await exec(`api.setConfig({ captureOnly: false, wmMissed: { enabled: true, since: '2000-01-01T00:00:00.000Z' } })`);
      const sinceAt = Date.parse(onCfg.wmMissed.since);
      check('missed walmart orders: ticking it stamps the moment (never a time the window sends)',
        onCfg.wmMissed.enabled === true && sinceAt >= t0 - 1000 && sinceAt <= Date.now() + 1000, onCfg.wmMissed);
      const again = await exec(`api.setConfig({ wmMissed: { enabled: true } })`);
      check('missed walmart orders: saving Settings again keeps that moment', again.wmMissed.since === onCfg.wmMissed.since, again.wmMissed);
      const appStore = wmmissed.fileStore(require('path').join(app.getPath('userData'), 'wm-missed.json'));
      appStore.put({ po: '129139990000001', state: 'added', at: new Date(Date.now() - 600000).toISOString(), placed: new Date(Date.now() - 3 * H).toISOString(), shipped: new Date(Date.now() - 2.5 * H).toISOString(), mins: 30,
        lines: [{ sku: 'X230-128GB-GRAY-GLOBAL', stock: 'X230-128GB-GRAY', qty: 1, before: 265, after: 264 }], tracking: '1Z271G870306316015', carrier: 'UPS', lwOrder: 122585, reason: '', tries: 1 });
      appStore.put({ po: '129139990000002', state: 'attention', at: new Date(Date.now() - 300000).toISOString(), placed: new Date(Date.now() - 4 * H).toISOString(), shipped: new Date(Date.now() - 3.4 * H).toISOString(), mins: 36,
        lines: [{ sku: 'T290-32GB-GRAY-WM2', stock: '', qty: 1, before: null, after: null }], tracking: '', carrier: 'UPS', lwOrder: 0, tries: 3,
        reason: 'The Walmart listing T290-32GB-GRAY-WM2 is not linked to a SKU in Linnworks.', todo: 'Link it under Stock › Actions › Mappings. Then press Try again.' });
      // Linnworks showed none and one shipped: added, and the count stayed at zero
      appStore.put({ po: '129139990000003', state: 'added', at: new Date(Date.now() - 900000).toISOString(), placed: new Date(Date.now() - 5 * H).toISOString(), shipped: new Date(Date.now() - 4.5 * H).toISOString(), mins: 30,
        lines: [{ sku: 'S26-FE-256GB-PISTACHIO-WM', stock: 'S26-FE-256GB-PISTACHIO', qty: 1, before: 0, after: 0, short: 1 }], tracking: '1Z271G870306316016', carrier: 'UPS', lwOrder: 122586, reason: '', tries: 1 });
      // a failed try that is repeated on its own is nobody's job yet
      appStore.put({ po: '129139990000004', state: 'attention', at: new Date(Date.now() - 120000).toISOString(), placed: new Date(Date.now() - 3 * H).toISOString(), shipped: new Date(Date.now() - 2 * H).toISOString(), mins: 60,
        lines: [{ sku: 'X236-128GB-GRAY-WM', stock: 'X236-128GB-GRAY', qty: 1, before: 52, after: null }], tracking: '', carrier: 'UPS', lwOrder: 0, tries: 1, reason: 'Linnworks would not process it: Order is locked', todo: '' });
      const stt = await exec('api.wmMissedState()');
      check('missed walmart orders: the list is served with why the check is not running here (no Walmart keys in the test), and says which order waits for a person',
        stt.enabled === true && stt.records.length === 4 && stt.records.filter(r => r.look).map(r => r.po).join() === '129139990000002'
          && /Walmart keys are not set/.test(stt.off) && stt.everyMin === 15 && stt.waitMin === 60, { off: stt.off, n: stt.records.length });
      await exec(`showPage('capture')`);
      await exec('refresh()');
      const btnUi = await exec(`({ hidden: $('wmMissedBtn').hidden, count: $('wmMissedCount').hidden ? '' : $('wmMissedCount').textContent })`);
      check('missed walmart orders: the Orders header shows the button with the one order that waits for a person (not the one still tried on its own)', btnUi.hidden === false && btnUi.count === '1', btnUi);
      await exec(`$('wmMissedBtn').click()`);
      await sleep(300);
      // the list is written for the packing bench (owner 2026-12-06: "too
      // complicated for my employee"): one card per order that needs a look,
      // with what went wrong, what to do, Skip and Try again; everything the
      // check handled on its own is folded under one line
      const dlgRead = `({ open: $('wmMissedDialog').open, status: $('wmmStatus').textContent, head: (document.querySelector('#wmmList .wmm-h') || {}).textContent || '', ok: (document.querySelector('#wmmList .wmm-ok') || {}).textContent || '',
        cards: [...document.querySelectorAll('#wmmList .wmm-card')].map(el => ({ what: el.querySelector('.wmm-what').textContent, why: el.querySelector('.wmm-why').textContent, todo: (el.querySelector('.wmm-do') || {}).textContent || '',
          po: el.querySelector('.wmm-po').textContent, retry: !!el.querySelector('.wmm-retry'), skip: !!el.querySelector('.wmm-skip') })),
        more: (() => { const m = document.querySelector('#wmmList .wmm-more'); return m ? { open: m.open, title: m.querySelector('summary').textContent.replace(/\\s+/g, ' ').trim() } : null; })(),
        rows: [...document.querySelectorAll('#wmmList .wmm-row')].map(el => ({ what: el.querySelector('.wmm-what').textContent, state: el.querySelector('.wmm-state').textContent, added: el.classList.contains('is-added'), sub: el.querySelector('.wmm-sub').textContent.replace(/\\s+/g, ' ').trim() })),
        run: $('wmmRun').hidden })`;
      const dlgUi = await exec(dlgRead);
      check('missed walmart orders: the list opens on the one order that needs a look: what it is, what went wrong, what to do, Skip and Try again',
        dlgUi.open && /^Needs a look\s*1$/.test(dlgUi.head.trim()) && dlgUi.cards.length === 1 && dlgUi.cards[0].what === 'T290-32GB-GRAY-WM2 × 1'
          && /is not linked to a SKU in Linnworks\.$/.test(dlgUi.cards[0].why) && /^Link it under Stock › Actions › Mappings\. Then press Try again\.$/.test(dlgUi.cards[0].todo)
          && dlgUi.cards[0].po === 'PO 129139990000002' && dlgUi.cards[0].retry && dlgUi.cards[0].skip
          && /Not running: The Walmart keys are not set/.test(dlgUi.status) && dlgUi.run === true, dlgUi);
      check('missed walmart orders: everything else is folded under "No action needed": added with the stock before and after, a count that stayed at zero, and a try that repeats on its own',
        dlgUi.more && dlgUi.more.open === false && dlgUi.more.title === 'No action needed 3' && dlgUi.rows.length === 3
          && dlgUi.rows[0].what === 'X236-128GB-GRAY × 1' && dlgUi.rows[0].state === 'Trying again on its own' && !dlgUi.rows[0].added && /Order is locked/.test(dlgUi.rows[0].sub)
          && dlgUi.rows[1].what === 'X230-128GB-GRAY × 1' && dlgUi.rows[1].state === 'Added · stock 265 → 264' && dlgUi.rows[1].added && /PO 129139990000001 · ordered .* · label made .*\(30 min later\) · added .* · Linnworks order 122585$/.test(dlgUi.rows[1].sub)
          && dlgUi.rows[2].what === 'S26-FE-256GB-PISTACHIO × 1' && dlgUi.rows[2].state === 'Added · stock stays 0' && /Linnworks had 0 of S26-FE-256GB-PISTACHIO and 1 shipped/.test(dlgUi.rows[2].sub), dlgUi);
      if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wm-missed.png'), (await win.webContents.capturePage()).toPNG());
      // Skip: the order stops waiting, the count on the button goes, and the list says nothing needs a look
      await exec(`document.querySelector('#wmmList .wmm-skip').click()`);
      await sleep(500);
      const skipUi = await exec(dlgRead);
      const skipBtn = await exec(`({ count: $('wmMissedCount').hidden ? '' : $('wmMissedCount').textContent })`);
      const skipRec = appStore.get('129139990000002') || {};
      check('missed walmart orders: Skip leaves the order out: nothing needs a look, the count on the button goes, and the order sits with the rest as Skipped with its own Try again',
        skipRec.state === 'skipped' && skipUi.cards.length === 0 && skipUi.ok === 'Nothing needs a look.' && skipBtn.count === '' && skipUi.rows.length === 4
          && skipUi.rows.some(r => r.what === 'T290-32GB-GRAY-WM2 × 1' && r.state === 'Skipped' && /Not added to Linnworks, no stock taken off\./.test(r.sub))
          && (await exec(`!!document.querySelector('#wmmList .wmm-row .wmm-retry')`)) === true, { skipRec, skipUi, skipBtn });
      if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wm-missed-clear.png'), (await win.webContents.capturePage()).toPNG());
      const ran = await exec('api.wmMissedRun()');
      check('missed walmart orders: Check now refuses where the check cannot run', ran.ok === false && ran.off === true && /Walmart keys/.test(ran.error), ran);
      await exec(`$('wmmClose').click()`);
      for (const po of ['129139990000001', '129139990000002', '129139990000003', '129139990000004']) appStore.drop(po);
      const offCfg = await exec(`api.setConfig(${JSON.stringify({ captureOnly: !!wasCfg.captureOnly, wmMissed: { enabled: false } })})`);
      await exec('api.wmMissedState()'); // re-reads the (now empty) list
      await exec('refresh()');
      check('missed walmart orders: unticked and with nothing caught, the button is gone',
        offCfg.wmMissed.enabled === false && (await exec(`$('wmMissedBtn').hidden`)) === true && !(await exec(`$('wmMissedDialog').open`)));
    }

    // 38. channel mapping: capture-only refusals + seeded dialog + link flow
    res = await exec(`api.mappingChannels()`);
    check('mapping:channels refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.mappingItems(1, 'WALMART', 'SUB')`);
    check('mapping:items refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.mappingLink('A', 'WALMART', 'SUB', 'B')`);
    check('mapping:link refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.mappingLinkOrders(['A'])`);
    check('mapping:linkOrders refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.mappingUnlink('rid')`);
    check('mapping:unlink refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.unparkOrder('119990000000001')`);
    check('orders:unpark refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.stockSetTitle('sid-1', 'A title')`);
    check('stock:setTitle refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    for (const call of [`api.stockDescription('sid-1')`, `api.stockSetDescription('sid-1', 'x')`]) {
      res = await exec(call);
      check(`${call} refused in capture-only mode`, res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    }
    for (const [label, call] of [['wmsite:go', `api.wmsiteGo('galaxy tab a9')`], ['walmart:siteSearch', `api.walmartSiteSearch('galaxy tab a9', 1)`], ['walmart:mine', 'api.walmartMine()'], ['walmart:itemDetails', `api.walmartItemDetails('1735902284')`],
      ['walmart:mapState', `api.walmartMapState(['X'])`], ['walmart:pricing', 'api.walmartPricing()'],
      ['walmart:pricingSave', `api.walmartPricingSave([{ sku: 'X', strategy: 'S', min: 1, max: 2 }], [])`],
      ['walmart:saveStrategy', `api.walmartSaveStrategy({ name: 'S' })`], ['walmart:incentives', 'api.walmartIncentives()'], ['walmart:incentiveExtras', 'api.walmartIncentiveExtras()'], ['walmart:productView', `api.walmartProductView('1735902284')`],
      ['walmart:incentiveEnroll', `api.walmartIncentiveEnroll([{ sku: 'X' }], true)`], ['walmart:wfOpt', `api.walmartWfOpt(['X'], false)`],
      ['walmart:wfAll', 'api.walmartWfAll(false)']]) {
      res = await exec(call);
      check(`${label} refused in capture-only mode`, res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    }
    res = await exec(`api.walmartSubmit([{ sku: 'X', upc: '887276790801', price: 1, qty: 1, shipLb: 1 }])`);
    check('walmart:submit refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    {
      // List on Walmart: the API client's pure builders + parsers
      const w = require('./walmart.js');
      const feed = w.buildMatchFeed([{ sku: 'X110-64GB-GRAY', upc: '887276790801', price: 116.989, shipLb: 1.2 }]);
      const it0 = feed.MPItem[0].Item;
      check('walmart feed: 4.2 match header, GTIN-14 offer, New, rounded price',
        feed.MPItemFeedHeader.version === '4.2' && feed.MPItemFeedHeader.sellingChannel === 'mpsetupbymatch'
          && !('businessUnit' in feed.MPItemFeedHeader) && it0.productIdentifiers.productIdType === 'GTIN'
          && it0.productIdentifiers.productId === '00887276790801' && it0.price === 116.99
          && it0.ShippingWeight === 1.2 && it0.condition === 'New' && it0.sku === 'X110-64GB-GRAY', feed);
      const po = w.buildMatchFeed([{ sku: 'USED-X', upc: '887276790801', price: 89, shipLb: 1, condition: 'Pre-Owned: Good', mainImageUrl: 'https://img/x.jpg' },
        { sku: 'NEW-X', upc: '887276790801', price: 99, shipLb: 1, condition: 'New', mainImageUrl: 'https://img/x.jpg' }]).MPItem;
      check('walmart feed: a Pre-Owned offer carries its condition and photo, New carries no photo',
        po[0].Item.condition === 'Pre-Owned: Good' && po[0].Item.mainImageUrl === 'https://img/x.jpg'
          && po[1].Item.condition === 'New' && !('mainImageUrl' in po[1].Item)
          && w.MATCH_CONDITIONS.includes('Pre-Owned: Fair') && !w.MATCH_CONDITIONS.includes('Open Box'), po);
      check('walmart ids: 12 -> upc, 13 -> ean, 14 -> gtin, 11 widened, junk refused',
        w.idParam('887276790801').param === 'upc' && w.idParam('8806094912345').param === 'ean'
          && w.idParam('00887276790801').param === 'gtin' && w.idParam('87276790801').value === '087276790801'
          && w.idParam('123') === null && w.toGtin14('12') === '', null);
      const ns = w.normalizeSearch({ items: [{ itemId: 5, title: 'T', brand: 'B', price: { amount: '9.68', currency: 'USD' }, images: [{ url: 'https://i/x.jpg' }], customerRating: '4.7', properties: { numReviews: '198' } }, { itemId: '6', title: 'U' }] });
      check('walmart search: string price, rating and review count read, missing ones are 0, page URL, {} is no match',
        ns.length === 2 && ns[0].price === 9.68 && ns[1].price === 0 && ns[0].url === 'https://www.walmart.com/ip/5'
          && ns[0].rating === 4.7 && ns[0].reviews === 198 && ns[1].rating === 0 && ns[1].reviews === 0
          && ns[0].image === 'https://i/x.jpg' && w.normalizeSearch({}).length === 0, ns);
      const st = w.parseFeedStatus({ feedStatus: 'PROCESSED', itemsReceived: 2, itemsSucceeded: 1, itemsFailed: 1,
        itemDetails: { itemIngestionStatus: [
          { sku: 'A', ingestionStatus: 'SUCCESS', wpid: 'W1', ingestionErrors: null },
          { sku: 'B', ingestionStatus: 'DATA_ERROR', wpid: null, ingestionErrors: { ingestionError: [{ type: 'DATA_ERROR', code: 'E1', field: 'price', description: 'too low' }] } },
        ] } });
      check('walmart feed status: per-SKU state, readable errors, settled states',
        st.status === 'PROCESSED' && st.items.A.status === 'SUCCESS' && st.items.B.errors[0] === 'price: too low'
          && st.counts.failed === 1 && w.isFinal('DATA_ERROR') && w.isFinal('SUCCESS') && !w.isFinal('INPROGRESS'), st);
      check('walmart errors: JSON error lists read as one line',
        w.errorText({ errors: { error: [{ code: 'X', description: 'Bad SKU' }] } }, 400) === 'Bad SKU', null);
      // Walmart tab (owner 2026-10-23): pricing, repricer, incentives, the product page
      const ins = w.parseInsight({ sku: 'A', itemName: 'Tab', currentPrice: 124.99, buyBoxBasePrice: 119, buyBoxWinRate: '12.5', repricerStrategyName: 'Beat by $1', repricerMinPrice: 120, repricerMaxPrice: 150, competitorPrice: null });
      check('walmart pricing insights: price, Buy Box, win rate (a percentage string), strategy, min / max',
        ins.price === 124.99 && ins.bbPrice === 119 && ins.winRate === 12.5 && ins.strategy === 'Beat by $1' && ins.min === 120 && ins.max === 150
          && ins.competitor === null && w.parseInsight({ sku: 'B', buyBoxWinRate: null }).winRate === null && w.parseInsight({}) === null, ins);
      check('walmart pricing insights: the item number is digits only (a WPID is not one)',
        w.parseInsight({ sku: 'A', itemId: '17977102065' }).itemId === '17977102065' && w.parseInsight({ sku: 'A', wpid: '5AB3XZ1QWEH9' }).itemId === ''
          && w.parseInsight({ sku: 'A', wpid: '712535618' }).itemId === '712535618', null);
      const stp = w.parseStrategy({ repricerStrategy: 'Open box 2%', strategyCollectionId: 'c1', enabled: true, assignedCount: 10, strategies: [{ strategyType: 'Buy Box Price', adjustmentType: 'PERCENTAGE', adjustmentValue: 2 }] });
      const stb = w.buildStrategy({ name: 'Beat by $1', type: 'Buy Box Price', unit: '$', value: 1 });
      check('walmart repricer strategy: read (name, id, count, % rule) and built (UNIT adjustment, flags off)',
        stp.id === 'c1' && stp.name === 'Open box 2%' && stp.count === 10 && stp.unit === '%' && stp.value === 2
          && stb.repricerStrategy === 'Beat by $1' && stb.strategies[0].strategyType === 'Buy Box Price' && stb.strategies[0].adjustmentType === 'UNIT'
          && stb.strategies[0].adjustmentValue === 1 && stb.enableRepricerForPromotion === false, { stp, stb });
      const rf = w.buildRepricerFeed([{ sku: 'A', strategy: 'Beat by $1', min: 99.999, max: 150 }, { sku: 'B', strategy: '' }]);
      check('walmart repricer feed: items by strategy NAME with min / max; no strategy = the reserved take-out name',
        rf.ItemFeedHeader.sellingChannel === 'repricerstrategy' && rf.Item[0].Strategy.repricerStrategy === 'Beat by $1'
          && rf.Item[0].Strategy.minimumSellerAllowedPrice === 100 && rf.Item[0].Strategy.maximumSellerAllowedPrice === 150
          && rf.Item[1].Strategy.repricerStrategy === w.NO_STRATEGY && !('minimumSellerAllowedPrice' in rf.Item[1].Strategy), rf);
      const inc = w.parseIncentive({ skuId: 'S1', itemId: 649861121, productName: 'P', currentPrice: 20.5, targetPrice: 20, baseReferralFee: 8, reducedReferralFee: 7, incentiveType: 'REDUCED_REFERRAL', incentiveStatus: 'NEW', inventoryCount: '200', expirationDate: '1660805999000', incentiveId: 'i1', productUrl: 'https://www.walmart.com/ip/649861121' });
      const offers = w.parseOffers([
        JSON.stringify({ '@type': 'Product', offers: { price: 119, seller: { name: 'Walmart.com' } } }),
        JSON.stringify({ props: { pageProps: { initialData: { data: { product: { usItemId: '1735902284', priceInfo: { currentPrice: { price: 119 } }, sellerDisplayName: 'Walmart.com', conditionV2: { name: 'New' }, shippingOption: { shipPrice: { price: 0 } }, deliveryDate: 'Tue, Oct 28',
          allOffers: [{ sellerDisplayName: 'Gadget Outlet', priceInfo: { currentPrice: { priceString: '$89.00' } }, conditionV2: { name: 'Pre-Owned: Good' }, shippingOption: { shipPrice: { price: 5.99 } } }] },
          similarItems: [{ usItemId: '9999999999', priceInfo: { currentPrice: { price: 12.99 } }, sellerName: 'CaseCo' }] } } } } }),
      ], '1735902284');
      check('walmart product view: every seller offer read by shape, ld+json copy folded in, other items skipped',
        offers.length === 2 && offers[0].seller === 'Walmart.com' && offers[0].condition === 'New' && offers[0].ship === 0 && offers[0].arrives === 'Tue, Oct 28'
          && offers[1].price === 89 && offers[1].condition === 'Pre-Owned: Good' && offers[1].ship === 5.99, offers);
      const soonMs = Date.now() + 3 * 86400000;
      const vpage = JSON.stringify({ product: { usItemId: '20944924919', priceInfo: { currentPrice: { price: 209.99 } }, sellerDisplayName: 'HotDeals', conditionV2: { code: 1 }, deliveryDate: '+058781-05-04T01:35:57.000-04:00',
        variantCriteria: [{ name: 'Color', variantList: [{ name: 'Gray', id: 'c-gray', products: ['20944924919', '20944924920'] }, { name: 'Silver', id: 'c-silver', products: ['30000000001'] }] }, { name: 'Capacity', variantList: [{ name: '64 GB', id: 'k-64', products: ['20944924919', '30000000001'] }, { name: '128 GB', id: 'k-128', products: ['20944924920'] }] }],
        variantsMap: { 20944924919: { usItemId: '20944924919', variants: ['c-gray', 'k-64'], priceInfo: { currentPrice: { price: 209.99 } }, availabilityStatus: 'IN_STOCK' }, 20944924920: { usItemId: '20944924920', variants: ['c-gray', 'k-128'], priceInfo: { currentPrice: { price: 259 } }, deliveryDate: String(soonMs) }, 30000000001: { variants: ['c-silver', 'k-64'], availabilityStatus: 'OUT_OF_STOCK' } } },
        other: { sellerName: 'Other', priceInfo: { currentPrice: { price: 215 } }, deliveryDate: String(soonMs) } });
      const vo = w.parseOffers([vpage], '20944924919');
      const vv = w.parseVariants([vpage], '20944924919');
      check('walmart product view: condition code 1 reads New, a junk arrival date is dropped, a real one reads as a day, other versions listed with price and stock',
        vo[0].condition === 'New' && vo[0].arrives === '' && /^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}$/.test(vo[1].arrives)
          && vv.length === 3 && vv[0].current && vv[0].labels.join('/') === 'Gray/64 GB' && vv[1].price === 259 && vv[2].itemId === '30000000001' && vv[2].inStock === false, { vo, vv });
      const rep = w.parseRepricerReport(require('./shipfile.js').parseCsv('\uFEFFSKU,Product Name,Repricer Strategy,Minimum Seller Allowed Price,Maximum Seller Allowed Price,Repricer Status\nX230-A,"Tab, gray",IMRAN BUY BOX,199.00,289.00,Active\nX230-B,Tab,,,,\n'.replace(/^\uFEFF/, '')));
      const repIds = {};
      w.parseRepricerReport(require('./shipfile.js').parseCsv('SKU,Item ID,Repricer Strategy,Item Page URL\nX230-A,17977102065,IMRAN BUY BOX,\nX230-B,,,https://www.walmart.com/ip/Tab-Gray/712535618\nX230-C,5AB3XZ1QWEH9,,\n'), repIds);
      check('walmart item report: every SKU’s item number, from Item ID or the item page link (the sellers list needs it)',
        repIds['X230-A'] === '17977102065' && repIds['X230-B'] === '712535618' && !('X230-C' in repIds), repIds);
      const vs = w.parseVariantSet([vpage], '20944924919');
      check('walmart pricing: the Item report gives each SKU its strategy and min / max; versions come back as Walmart\'s axes',
        JSON.stringify(rep) === JSON.stringify({ 'X230-A': { strategy: 'IMRAN BUY BOX', min: 199, max: 289, status: 'Active' } })
          && vs.axes.map(a => `${a.name}:${a.values.join('/')}`).join(' ') === 'Color:Gray/Silver Capacity:64 GB/128 GB' && vs.list[2].dims.join('/') === 'Silver/64 GB', { rep, vs });
      const sales = w.addOrderSales({}, [
        { orderLines: { orderLine: [
          { item: { sku: 'x230-a' }, orderLineQuantity: { amount: '1' }, charges: { charge: [{ chargeType: 'PRODUCT', chargeAmount: { amount: 224.8 } }, { chargeType: 'SHIPPING', chargeAmount: { amount: 5 } }] }, orderLineStatuses: { orderLineStatus: [{ status: 'Shipped' }] } },
          { item: { sku: 'X230-A' }, orderLineQuantity: { amount: '1' }, charges: { charge: [{ chargeType: 'PRODUCT', chargeAmount: { amount: 259 } }] }, orderLineStatuses: { orderLineStatus: [{ status: 'Cancelled' }] } },
        ] } },
        { orderLines: { orderLine: { item: { sku: 'X230-A' }, orderLineQuantity: { amount: '2' }, charges: { charge: { chargeType: 'PRODUCT', chargeAmount: { amount: 449.6 } } } } } },
      ]);
      check('walmart incentives: 90-day sales add PRODUCT charges per SKU, skip cancelled lines and shipping',
        JSON.stringify(sales) === JSON.stringify({ 'X230-A': { gmv: 674.4, units: 3 } }), sales);
      const L = (sku, st, itc, why) => ({ item: { sku }, intentToCancel: itc, orderLineStatuses: { orderLineStatus: [{ status: st, cancellationReason: why || null }] } });
      const cxl = w.cancelRequestsOf([
        { purchaseOrderId: '1001', orderLines: { orderLine: [L('X135-A', 'Acknowledged', 'TRUE', 'CUSTOMER_REQUESTED_SELLER_TO_CANCEL'), L('X135-B', 'Acknowledged', null)] } },
        { purchaseOrderId: '1002', orderLines: { orderLine: [L('X135-A', 'Cancelled', 'TRUE')] } },
        { purchaseOrderId: '1003', orderLines: { orderLine: L('X135-C', 'Created', 'FALSE') } },
      ]);
      check('walmart cancel requests: a line marked intentToCancel tags its PO; cancelled lines and FALSE are left out',
        JSON.stringify(cxl) === JSON.stringify({ 1001: { reason: 'customer requested seller to cancel', skus: ['X135-A'] } }), cxl);
      const Lq = (n, sku, st, itc, qty) => ({ lineNumber: String(n), item: { sku }, intentToCancel: itc, orderLineQuantity: { amount: String(qty || 1) }, orderLineStatuses: { orderLineStatus: [{ status: st }] } });
      const planAll = w.cancelPlan({ order: { purchaseOrderId: '2001', orderLines: { orderLine: [Lq(1, 'X230-A', 'Acknowledged', 'TRUE', 2)] } } });
      const planPart = w.cancelPlan({ purchaseOrderId: '2002', orderLines: { orderLine: [Lq(1, 'X230-A', 'Acknowledged', 'TRUE'), Lq(2, 'CASE-1', 'Acknowledged', null), Lq(3, 'X135-B', 'Shipped', 'TRUE'), Lq(4, 'X135-C', 'Cancelled', 'TRUE')] } });
      const cbody = w.buildCancelRequest(planAll.cancel, 'CUSTOMER_REQUESTED_SELLER_TO_CANCEL');
      const cl = cbody.orderCancellation.orderLines.orderLine[0];
      check('walmart cancel button: only asked-for open lines are cancelled, the rest still ships, shipped lines are never touched; the request carries line, reason and quantity',
        planAll.po === '2001' && planAll.cancel.length === 1 && !planAll.others.length
          && planPart.cancel.map(l => l.lineNumber).join() === '1' && planPart.others.map(l => l.sku).join() === 'CASE-1' && planPart.done.map(l => l.lineNumber).join() === '4'
          && cl.lineNumber === '1' && cl.orderLineStatuses.orderLineStatus[0].status === 'Cancelled'
          && cl.orderLineStatuses.orderLineStatus[0].cancellationReason === 'CUSTOMER_REQUESTED_SELLER_TO_CANCEL'
          && cl.orderLineStatuses.orderLineStatus[0].statusQuantity.amount === '2' && cl.orderLineStatuses.orderLineStatus[0].statusQuantity.unitOfMeasurement === 'EA',
        { planAll, planPart, cbody });
      const sent = [];
      const fakeWm = new w.WalmartClient({ clientId: 'x', clientSecret: 'y' });
      fakeWm.call = async (method, path, body) => { sent.push({ method, path, body }); return { order: { purchaseOrderId: '2001', orderLines: { orderLine: [Lq(1, 'X230-A', 'Cancelled', 'TRUE', 2)] } } }; };
      const cancelAns = w.cancelPlan(await fakeWm.cancelLines('2001', planAll.cancel));
      let emptyRefused = false;
      try { await fakeWm.cancelLines('2001', []); } catch { emptyRefused = true; }
      check('walmart cancel button: one POST to /v3/orders/<PO>/cancel, the answer reads back as cancelled, an empty list is refused before Walmart is asked',
        sent.length === 1 && sent[0].method === 'POST' && sent[0].path === '/v3/orders/2001/cancel'
          && sent[0].body.orderCancellation.orderLines.orderLine.length === 1 && cancelAns.done.map(l => l.lineNumber).join() === '1' && emptyRefused,
        { sent, cancelAns, emptyRefused });
      const ef = w.buildIncentiveFeed([{ sku: 'S1', incentiveId: 'i1' }], true);
      const wf = w.buildWalmartFundedFeed(['S1'], false);
      check('walmart incentives: skuId read, epoch-ms dates as days, enroll Y with the incentive id, Walmart-funded Opt-out',
        inc.sku === 'S1' && inc.itemId === '649861121' && inc.target === 20 && inc.reducedFee === 7 && inc.stock === 200 && /^2022-08-1[78]$/.test(inc.expires)
          && ef.ProgramActionFeedHeader.feedType === 'INCENTIVE_ENROLLMENT' && ef.ProgramAction[0].Programs.IncentivesEnrollment.referralFeeIncentiveEnrollment === 'Y'
          && ef.ProgramAction[0].Programs.IncentivesEnrollment.incentiveId === 'i1'
          && wf.ProgramAction[0].Programs.WalmartFundedIncentivesEnrollment.walmartFundedIncentivesEnrollment === 'Opt-out', { inc, ef, wf });
      const pg = w.parseProductPage({ json: ['{"@type":"Product","brand":{"@type":"Brand","name":"SAMSUNG"},"aggregateRating":{"ratingValue":"4.6","reviewCount":"2341"}}', '{"product":{"currentPrice":{"price":119,"priceString":"$119.00"},"sellerDisplayName":"Walmart.com","additionalOfferCount":13}}'], body: 'More seller options (13)', title: 'Galaxy Tab A9', image: 'https://i5.walmartimages.com/x.jpg' });
      check('walmart product page: sellers, Buy Box holder, price, rating, brand; nothing found = unknown, not 0',
        pg.sellers === 14 && pg.buyBoxSeller === 'Walmart.com' && pg.price === 119 && pg.rating === 4.6 && pg.reviews === 2341 && pg.brand === 'SAMSUNG'
          && w.parseProductPage({}).sellers === null && w.parseProductPage({}).rating === null, pg);
      const is = w.parseItemStatus({ ItemResponse: [{ sku: 'A', publishedStatus: 'UNPUBLISHED', lifecycleStatus: 'ACTIVE', unpublishedReasons: { reason: ['No price was found for this listing.'] } }], totalItems: 1 });
      check('walmart item status: published / unpublished with Walmart\'s reasons',
        is.published === 'UNPUBLISHED' && is.reasons[0] === 'No price was found for this listing.' && w.parseItemStatus({ publishedStatus: 'PUBLISHED' }).published === 'PUBLISHED', is);
      check('walmart errors: the repricer\'s errorMessage reads as the error', w.errorText({ status: 'BAD_REQUEST', errorMessage: 'Error(s) : Strategy name is duplicate' }, 400) === 'Error(s) : Strategy name is duplicate', null);
    }

    const prevLookup2 = await exec('recvLookup');
    await exec(`
      chmap.local = true;
      chmap.channels = [{ id: 1, source: 'WALMART', subSource: 'SUB' }];
      chmap.chan = chmap.channels[0];
      chmap.items = [
        { sku: 'TWIN-A', title: 'Twin A', wfs: false, linked: true, linkedItemId: 's1', rowId: 'r1', qty: 2 },
        { sku: 'TWIN-B', title: 'Twin B', wfs: false, linked: false, linkedItemId: '', rowId: '', qty: 3 },
      ];
      recvItems = [
        { sku: 'LW-1', title: 'Item one', stockItemId: 's1' },
        { sku: 'LW-2', title: 'Item two', stockItemId: 's2' },
      ];
      recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
      recvByBarcode = new Map();
      recvLookup = 'ready';
      chmapOpen();
    `);
    await sleep(200);
    const cm = await exec(`[
      !!document.querySelector('#chmapDialog[open]'),
      document.querySelectorAll('#chmapWmBody tr').length,
      !!document.querySelector('#chmapWmBody .chmap-lk'),
      !!document.querySelector('#chmapWmBody .chmap-unlink'),
      [...document.querySelectorAll('#chmapLwBody .chmap-link')].every(b => b.disabled),
      $('chmapChanLbl').textContent,
      (document.querySelectorAll('#chmapWmBody tr')[0].cells[1].textContent || '').trim(),
    ]`);
    check('mapping dialog renders both sheets from seeded state',
      cm[0] === true && cm[1] === 2 && cm[2] === true && cm[3] === true
        && cm[4] === true && cm[5] === 'Walmart' && cm[6] === 'LW-1',
      cm);
    await exec(`document.querySelectorAll('#chmapWmBody tr')[1].cells[0].click()`);
    const en = await exec(`[...document.querySelectorAll('#chmapLwBody .chmap-link')].some(b => !b.disabled)`);
    check('selecting a listing enables the Link buttons', en === true, en);
    await exec(`document.querySelectorAll('#chmapLwBody .chmap-link')[1].click()`);
    await sleep(120);
    const cmLinked = await exec(`[chmap.items[1].linked, chmap.items[1].linkedSkuOverride]`);
    check('Link maps the listing to the chosen SKU', cmLinked[0] === true && cmLinked[1] === 'LW-2', cmLinked);
    await exec(`$('chmapWmQ').value = 'twin-a'; renderChmap()`);
    const cmFilt = await exec(`document.querySelectorAll('#chmapWmBody tr').length`);
    check('left search filters the catalog locally', cmFilt === 1, cmFilt);
    // a never-linked listing has no quantity on the channel: With qty hides
    // it, and the empty sheet says so instead of "no listing matches"
    // (owner 2026-12-03: a live Walmart SKU that the search could not find)
    await exec(`chmap.items.push({ sku: 'DEAD-1', title: 'New listing', wfs: false, linked: false, linkedItemId: '', rowId: '', qty: 0 }); chmap.hasQty = true; $('chmapWmQ').value = 'dead-1'; renderChmap()`);
    const cmHid = await exec(`[document.querySelector('#chmapWmBody .chmap-none').textContent, $('chmapRefresh').hidden]`);
    await exec(`chmap.hasQty = false; renderChmap()`);
    const cmShown = await exec(`document.querySelectorAll('#chmapWmBody tr[data-wm]').length`);
    check('a search hit hidden by With qty is named, and shows once With qty is off (no Refresh on the demo seed)',
      cmHid[0] === '1 Walmart listing matches with no quantity listed — turn off With qty to see it.' && cmHid[1] === true && cmShown === 1, { cmHid, cmShown });
    await exec(`chmap.hasQty = true`);
    // A listing Linnworks has not downloaded yet (owner 2026-12-15: a new
    // eBay or Walmart listing did not show after Refresh). A SKU no listing
    // carries links as typed; a row read from the marketplace itself shows
    // though it has no quantity here.
    await exec(`$('chmapWmQ').value = 'Brand-New 1'; renderChmap()`);
    const tyBtn = await exec(`(document.querySelector('#chmapWmBody .chmap-typed') || {}).textContent || ''`);
    await exec(`document.querySelector('#chmapWmBody .chmap-typed').click()`);
    await sleep(80);
    const tyRow = await exec(`[chmap.items[0].sku, chmap.items[0].temp, chmap.sel, document.querySelectorAll('#chmapWmBody tr[data-wm]').length,
      (document.querySelector('#chmapWmBody .chmap-new') || {}).textContent, [...document.querySelectorAll('#chmapLwBody .chmap-link')].some(b => !b.disabled),
      !!document.querySelector('#chmapWmBody .chmap-typed')]`);
    check('mapping: a SKU no listing carries is offered as "Link … now" and becomes a selected row of its own',
      tyBtn === 'Link “Brand-New 1” now' && tyRow[0] === 'Brand-New 1' && tyRow[1] === true && tyRow[2] === 'Brand-New 1' && tyRow[3] === 1
        && tyRow[4] === 'typed' && tyRow[5] === true && tyRow[6] === false, { tyBtn, tyRow });
    await exec(`document.querySelectorAll('#chmapLwBody .chmap-link')[0].click()`);
    await sleep(120);
    const tyLinked = await exec(`[chmap.items[0].linked, chmap.items[0].linkedSkuOverride, !!chmap.items[0].temp,
      (document.querySelector('#chmapWmBody .chmap-new') || {}).textContent, !!document.querySelector('#chmapWmBody .chmap-unlink')]`);
    check('mapping: the typed listing links to the chosen SKU, is tagged new and can be unlinked',
      tyLinked[0] === true && tyLinked[1] === 'LW-1' && tyLinked[2] === false && tyLinked[3] === 'new' && tyLinked[4] === true, tyLinked);
    await exec(`chmap.items[0].late = true; renderChmap()`);
    const tyLate = await exec(`(document.querySelector('#chmapWmBody .chmap-late') || {}).textContent || ''`);
    await exec(`document.querySelector('#chmapWmBody .chmap-unlink').click()`);
    await sleep(80);
    const tyGone = await exec(`chmap.items.some(w => w.sku === 'Brand-New 1')`);
    check('mapping: a typed link Linnworks never found says "check SKU", and unlinking it takes its row away', tyLate === 'check SKU' && tyGone === false, { tyLate, tyGone });
    await exec(`chmap.items.unshift({ sku: 'WM-AHEAD', title: 'Just listed', wfs: false, qty: 0, linked: false, linkedItemId: '', rowId: '', ahead: 'own' });
      chmap.own = true; chmap.hasQty = true; $('chmapWmQ').value = ''; renderChmap()`);
    const ow = await exec(`[document.querySelectorAll('#chmapWmBody tr[data-wm]')[0].cells[0].textContent.replace(/\\s+/g, ' ').trim(),
      [...document.querySelectorAll('#chmapWmBody tr[data-wm]')].some(tr => tr.dataset.wm === 'DEAD-1')]`);
    await exec(`$('chmapWmQ').value = 'nothing-like-it'; renderChmap()`);
    const owNone = await exec(`[document.querySelector('#chmapWmBody .chmap-none').textContent, !!document.querySelector('#chmapWmBody .chmap-typed')]`);
    check('mapping: a listing read from the marketplace itself shows with With qty on, tagged new; with that list read, no SKU is typed in',
      ow[0] === 'WM-AHEAD new' && ow[1] === false && owNone[0] === "No Walmart listing matches. Walmart's own list was checked too." && owNone[1] === false, { ow, owNone });
    // Bulk linking (owner 2026-12-22): ticked listings show the Linnworks SKU
    // they are named after, one Link sends them, the rest wait for a pick
    await exec(`$('chmapWmQ').value = ''; $('chmapLwQ').value = ''; chmap.own = false; chmap.sel = null; chmap.ticks.clear(); chmap.done.clear();
      recvItems = [{ sku: 'B-512GB-BLACK', title: '', stockItemId: 'b1' }, { sku: 'B-512GB-BLUE', title: '', stockItemId: 'b2' }, { sku: 'OPEN-BOX-B-512GB-BLUE', title: '', stockItemId: 'b3' },
        { sku: 'TWO-IN', title: '', stockItemId: 'b4' }, { sku: 'TWOIN', title: '', stockItemId: 'b5' }];
      chmap.items = ['B-512GB-BLACK-INT', 'B-512GB-BLACK-US', 'B-512GB-BLUE-GLOBAL-1', 'B-512GB-BLUE-CASE', 'ODD-NAME'].map(sku => ({ sku, title: '', wfs: false, qty: 1, linked: false, linkedItemId: '', rowId: '' }));
      renderChmap()`);
    const bkMatch = await exec(`['b 512gb black', 'B-512GB-BLACK-US', 'B-512GB-BLUE-GLOBAL-1', 'OPEN-BOX-B-512GB-BLUE-US', 'B-512GB-BLUE-CASE', 'B-512GB-BLUE-OPEN-BOX', 'TWO-IN-US', 'US'].map(x => (chmapMatch(x) || {}).sku || '')`);
    check('mapping: a listing matches the SKU it is named after, market tag and copy number aside; a case, a grade or a name that fits two gets none',
      bkMatch.join() === 'B-512GB-BLACK,B-512GB-BLACK,B-512GB-BLUE,OPEN-BOX-B-512GB-BLUE,,,,', bkMatch);
    await exec(`$('chmapAll').click()`);
    const bkT = await exec(`[$('chmapBulk').hidden, $('chmapBulkTxt').textContent, $('chmapBulkGo').textContent, [...document.querySelectorAll('#chmapWmBody tr')].map(tr => tr.cells[1].textContent.trim()).join('|')]`);
    check('mapping: ticking all fills in the matching SKUs and says how many match',
      bkT[0] === false && bkT[1] === '5 ticked · 3 matched by name' && bkT[2] === 'Link 3' && bkT[3] === '→ B-512GB-BLACK|→ B-512GB-BLACK|→ B-512GB-BLUE|no match|no match', bkT);
    await exec(`$('chmapBulkGo').click()`);
    await sleep(150);
    const bkL = await exec(`[chmap.items.map(w => w.linked ? w.linkedSkuOverride + '/' + w.linkedItemId : '-').join('|'), [...chmap.ticks].join(), chmap.run, chmap.jobs.size]`);
    check('mapping: Link sends the matched ones and leaves the others ticked',
      bkL[0] === 'B-512GB-BLACK/b1|B-512GB-BLACK/b1|B-512GB-BLUE/b2|-|-' && bkL[1] === 'B-512GB-BLUE-CASE,ODD-NAME' && bkL[2] === null && bkL[3] === 0, bkL);
    await exec(`document.querySelectorAll('#chmapLwBody .chmap-link')[1].click()`);
    await sleep(120);
    const bkR = await exec(`[chmap.items[3].linkedSkuOverride, chmap.items[4].linkedSkuOverride, chmap.ticks.size, $('chmapBulk').hidden]`);
    check('mapping: Link on the right takes every ticked listing to that one SKU', bkR[0] === 'B-512GB-BLUE' && bkR[1] === 'B-512GB-BLUE' && bkR[2] === 0 && bkR[3] === true, bkR);
    await exec(`chmap.items.forEach(w => { w.linked = false; w.linkedItemId = ''; w.linkedSkuOverride = ''; }); chmap.done.clear(); renderChmap(); $('chmapAll').click();
      document.querySelectorAll('#chmapLwBody .chmap-link')[1].click()`);
    await sleep(80);
    const bkS = await exec(`[chmap.items.some(w => w.linked), document.querySelectorAll('#chmapLwBody .chmap-link')[1].textContent.trim()]`);
    check('mapping: ticked listings named after other SKUs ask once more before they all go to one', bkS[0] === false && bkS[1] === 'Sure?', bkS);
    await exec(`$('chmapBulkClear').click()`);
    // Linnworks' lagging list does not undo a link made a moment ago
    await exec(`chmap.done.set(chmapKey(chmap.chan, 'B-512GB-BLACK-US'), { target: 'B-512GB-BLACK', id: 'b1', rowId: '', at: Date.now() });
      chmapTake({ items: chmap.items.map(w => ({ ...w })) }); renderChmap()`);
    const bkD = await exec(`chmap.items.filter(w => w.linked).map(w => w.sku + '>' + w.linkedSkuOverride).join()`);
    check('mapping: a list read before Linnworks caught up keeps the link just made', bkD === 'B-512GB-BLACK-US>B-512GB-BLACK', bkD);
    await exec(`$('chmapWmQ').value = ''; $('chmapDialog').close();
      chmap.done.clear(); chmap.ticks.clear(); chmap.local = false; chmap.items = []; chmap.channels = []; chmap.chan = null; chmap.sel = null; chmap.own = false;
      recvItems = null; recvBySku = null; recvByBarcode = null; recvLookup = ${JSON.stringify(prevLookup2)};`);

    // screenshot of the live window for visual review
    if (process.env.CAPTURE_E2E_SHOT) {
      await sleep(400);
      let img = await win.webContents.capturePage();
      fs.writeFileSync(process.env.CAPTURE_E2E_SHOT, img.toPNG());
      console.log(`SHOT ${process.env.CAPTURE_E2E_SHOT}`);
      await exec(`api.setConfig(${JSON.stringify({ captureOnly: false, pages: { returns: true } })})`);
      await sleep(400); // let state:changed land so the pane becomes allowed
      // per-order location move: DS chip + row swap action
      await exec(`
        state.locations = { primaryName: 'Digital World Shop', fallbackName: 'DropShip', fallbackSet: true };
        state.orderMeta['119121297240391'] = { source: 'WALMART', dropship: true, despatchBy: '', items: [{ sku: 'S25-128GB-NAVY', qty: 1, title: '', img: '' }] };
        state.orderMeta['02-12345-67890'] = { source: 'EBAY', despatchBy: '', items: [{ sku: 'A16-64GB-BLK', qty: 2, title: '', img: '' }] };
        render();
        const tr = document.querySelector('#rowsBody tr:last-child');
        if (tr) tr.querySelector('.row-actions').style.opacity = '1';
      `);
      await sleep(250);
      img = await win.webContents.capturePage();
      const moveShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-move.png');
      fs.writeFileSync(moveShot, img.toPNG());
      console.log(`SHOT ${moveShot}`);
      // substitution: pill on the row + the dialog prefilled
      db.setSubstitution(ebayRow.id, 'X230-128GB-GRAY', 2, 'ordered A16-64GB-BLK, shipped X230-128GB-GRAY');
      await exec(`api.updateRow(${ebayRow.id}, {})`);
      await sleep(250);
      await exec(`
        recvItems = recvItems || [];
        openSubDialog(state.rows.find(r => r.id === ${ebayRow.id}));
      `);
      await sleep(250);
      img = await win.webContents.capturePage();
      const subShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-substitute.png');
      fs.writeFileSync(subShot, img.toPNG());
      console.log(`SHOT ${subShot}`);
      await exec(`$('subDialog').close()`);
      db.setSubstitution(ebayRow.id, '', 0, '');
      await exec(`api.updateRow(${ebayRow.id}, {})`);
      // marketplace browser pane docked beside the capture sheet
      await exec(`bPane.visible = true; applyBrowserPane();`);
      await sleep(200); // let the rAF layout pass run
      const align = await exec(`[
        Math.round($('findBar').getBoundingClientRect().left),
        Math.round($('rowsMain').getBoundingClientRect().left),
        Math.round($('findBar').getBoundingClientRect().width),
        Math.round($('rowsMain').getBoundingClientRect().width),
      ]`);
      check('find bar aligns with the sheet column while the pane is open',
        Math.abs(align[0] - align[1]) <= 1 && Math.abs(align[2] - align[3]) <= 1, align);
      // the loading panel, exactly as a PO#-click shows it
      await exec(`bShowLoading('Opening order 119121415476080'); $('bLoadDomain').textContent = 'seller.walmart.com';`);
      await sleep(250);
      img = await win.webContents.capturePage();
      const loadShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-browser-loadingpane.png');
      fs.writeFileSync(loadShot, img.toPNG());
      console.log(`SHOT ${loadShot}`);
      await exec('bHideLoading()');
      await exec(`api.browserOpenUrl('https://example.com')`);
      await sleep(3000); // page load
      img = await win.capturePage(); // window layout (native view compositing may be blank here)
      const paneShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-browser.png');
      fs.writeFileSync(paneShot, img.toPNG());
      console.log(`SHOT ${paneShot}`);
      try {
        // the pane's own contents, as proof the page really loaded in it
        const kid = win.contentView.children.find(v => v.webContents);
        if (kid) {
          const pimg = await kid.webContents.capturePage();
          const pageShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-browser-page.png');
          fs.writeFileSync(pageShot, pimg.toPNG());
          console.log(`SHOT ${pageShot}`);
        }
      } catch { /* capture is best effort */ }
      await exec(`bPane.visible = false; applyBrowserPane();`);
      await sleep(200);
      // the receiving worksheet with lines, tracking, note + an expanded past day
      await exec(`$('recvDialog').showModal(); enterReceiving();`);
      await sleep(500); // let the past-receipts list load
      await exec(`recvSeed(${JSON.stringify([
        { sku: 'S25-128GB-NAVY', title: 'Samsung Galaxy S25 128GB Navy', qty: 12 },
        { sku: 'S25-256GB-ICYBLUE', title: 'Samsung Galaxy S25 256GB Icy Blue', qty: 6 },
        { sku: 'A16-64GB-BLK-OPENBOX', title: 'Samsung Galaxy A16 64GB Black (open box)', qty: 3 },
        { sku: 'SKU-TYPO-99', title: '', qty: 1, known: false },
      ])})`);
      await exec(`
        $('recvRef').value = 'PO-VENDOR-0731';
        $('recvTracking').value = '1ZF98W401234567890';
        $('recvTracking').dispatchEvent(new Event('input'));
        $('recvNotes').value = 'Left at dock door 2 - one box dented, contents fine.';
      `);
      await exec(`{ const d = document.querySelector('.recv-day-row'); if (d) d.click(); }`);
      await sleep(400);
      img = await win.webContents.capturePage();
      const recvShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-receiving.png');
      fs.writeFileSync(recvShot, img.toPNG());
      console.log(`SHOT ${recvShot}`);
      await exec(`$('recvDialog').close()`);
      // third shot: the open-orders-per-SKU dialog, seeded with demo rows
      await exec(`ioRender('S25-128GB-NAVY', ${JSON.stringify([
        { source: 'WALMART', reference: '119121297240391', channelSku: 'WM-S25-NVY-128', quantity: 1, date: '2026-07-31T14:12:00Z' },
        { source: 'EBAY', reference: '02-13457-88190', channelSku: 'EB-S25NAVY', quantity: 2, date: '2026-07-31T11:03:00Z' },
        { source: 'TEMU', reference: 'PO-211-19077242886152', channelSku: '', quantity: 1, date: '2026-07-30T22:41:00Z' },
        { source: 'WALMART', reference: '119121299660484', channelSku: '', quantity: 2, date: '2026-07-30T15:20:00Z', via: 'S25-NAVY-2PACK' },
        { source: 'DIRECT', reference: 'DW-10422', channelSku: 'S25-128GB-NAVY', quantity: 3, date: '2026-07-30T09:15:00Z' },
      ])}); $('ioDialog').showModal();`);
      await sleep(400);
      img = await win.webContents.capturePage();
      const ioShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-open-orders.png');
      fs.writeFileSync(ioShot, img.toPNG());
      console.log(`SHOT ${ioShot}`);
      await exec(`$('ioDialog').close()`);
      // fourth shot: the Stock page with condition chips, Open Box view active
      await exec(`showPage('stock')`);
      await sleep(500); // loadStock fails fast without creds; chips load from config
      const lvl = (n, o, m = 0) => [{ locationId: 'L1', stockLevel: n, inOrders: o, due: 0, minimumLevel: m, available: n - o }];
      await exec(`stockSeed(${JSON.stringify({
        ok: true, locationId: 'L1', locationName: 'Warehouse',
        items: [
          { stockItemId: '1', sku: 'S25-128GB-NAVY', title: 'Samsung Galaxy S25 128GB Navy', barcode: '', category: '', image: '', levels: lvl(42, 3, 10) },
          { stockItemId: '2', sku: 'S25-128GB-NAVY-OPENBOX', title: 'Samsung Galaxy S25 128GB Navy (Open Box)', barcode: '', category: '', image: '', levels: lvl(5, 1) },
          { stockItemId: '3', sku: 'A16-64GB-BLK-OPENBOX', title: 'Samsung Galaxy A16 64GB Black (Open Box)', barcode: '', category: '', image: '', levels: lvl(3, 0) },
          { stockItemId: '4', sku: 'IP15-128GB-BLUE', title: 'iPhone 15 128GB Blue', barcode: '', category: '', image: '', levels: lvl(2, 1, 5) },
        ],
      })})`);
      // day-over-day deltas beside the SKUs + the all-inventory view so the
      // low-stock row (IP15, red Available) and the Low chip both show
      await exec(`stockDeltas = ${JSON.stringify({
        'S25-128GB-NAVY': { today: 11, yesterday: 10 },
        'S25-128GB-NAVY-OPENBOX': { today: 1, yesterday: 0 },
        'IP15-128GB-BLUE': { today: 2, yesterday: 4 },
      })};`);
      await exec(`stockActiveView = null; renderStockChips(); renderStock();`);
      await sleep(300);
      img = await win.webContents.capturePage();
      const stockShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-stock.png');
      fs.writeFileSync(stockShot, img.toPNG());
      console.log(`SHOT ${stockShot}`);
      // product image dialog: idle (no image yet) and loading states
      await exec(`openImgDialog('S25-128GB-NAVY', 'sid-1', '')`);
      await sleep(300);
      img = await win.webContents.capturePage();
      const imgIdleShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-image-idle.png');
      fs.writeFileSync(imgIdleShot, img.toPNG());
      console.log(`SHOT ${imgIdleShot}`);
      await exec(`imgStageLoading('Downloading image…', 'walmartimages.com');
        imgProgressUpdate({ phase: 'downloading', source: 'walmartimages.com', received: 421888, total: 678912 });`);
      await sleep(300);
      img = await win.webContents.capturePage();
      const imgLoadShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-image-loading.png');
      fs.writeFileSync(imgLoadShot, img.toPNG());
      console.log(`SHOT ${imgLoadShot}`);
      await exec(`imgState = 'idle'; $('imgDialog').close();`);
      // New SKU dialog, prefilled the way the returns mapping flow opens it
      await exec(`openNewSkuDialog({ sku: 's25-128gb-navy-openbox', title: 'Samsung Galaxy S25 128GB Navy (Open Box)', retailPrice: 449.99 })`);
      await exec(`$('skuQty').value = '2'; $('skuPurchase').value = '310';`);
      await sleep(300);
      img = await win.webContents.capturePage();
      const skuShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-new-sku.png');
      fs.writeFileSync(skuShot, img.toPNG());
      console.log(`SHOT ${skuShot}`);
      await exec(`$('skuDialog').close()`);
      // returns worksheet: matched rows (one per unit) + an unmatched row + history
      // (shot at a desktop-ish width: the sheet fills the page, no inner scroll)
      win.setContentSize(1360, 1000);
      db.saveConditionMapping('S25-128GB-NAVY', 'openbox', 'S25-128GB-NAVY-OPENBOX');
      await exec(`showPage('returns')`);
      await sleep(300);
      await exec(`
        recvItems = ${JSON.stringify([
          { sku: 'S25-128GB-NAVY', title: 'Samsung Galaxy S25 128GB Navy', barcode: '' },
          { sku: 'S25-128GB-NAVY-OPENBOX', title: 'Samsung Galaxy S25 128GB Navy (Open Box)', barcode: '' },
          { sku: 'A16-64GB-BLK', title: 'Samsung Galaxy A16 64GB Black', barcode: '' },
          { sku: 'A16-64GB-BLK-USED', title: 'Samsung Galaxy A16 64GB Black (Used)', barcode: '' },
        ])};
        recvBySku = new Map(recvItems.map(i => [i.sku.toLowerCase(), i]));
        recvByBarcode = new Map();
        recvLookup = 'ready';
      `);
      const s25Targets = { new: 'S25-128GB-NAVY', openbox: 'S25-128GB-NAVY-OPENBOX', used: '', scrap: '' };
      // the receive popup mid-flow: matched order, condition auto-matched
      await exec(`retReceivedBy = 'IM'; loadRetPast()`);
      await sleep(300);
      await exec(`retOpenRecv();
        rv.unmatched = false; rv.orderId = 'oid-1'; rv.source = 'WALMART';
        $('rvPo').value = '119121310078834'; rvLastLookup = '119121310078834';
        $('rvCust').value = 'J. Alvarez';
        $('rvTrk').value = '1ZF98W401234567890';
        rv.items = [
          { sku: 'S25-128GB-NAVY', title: 'Samsung Galaxy S25 128GB Navy', price: 529.99, quantity: 2, targets: ${JSON.stringify(s25Targets)} },
          { sku: 'A16-64GB-BLK', title: 'Samsung Galaxy A16 64GB Black', price: 139.99, quantity: 1, targets: null },
        ];
        rv.received = [false, false];
        rvLoadItemAt(0);
        rv.condition = 'openbox';
        $('rvBy').value = 'IM'; $('rvNote').value = 'box opened once, resealed';
        rvRenderCond();`);
      await sleep(400);
      img = await win.webContents.capturePage();
      const retShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-returns-popup.png');
      fs.writeFileSync(retShot, img.toPNG());
      console.log(`SHOT ${retShot}`);
      // the unmapped state: Used has no listing -> pick box + create button
      await exec(`document.querySelector('#rvPills .rv-pill[data-cond="used"]').click()`);
      await sleep(250);
      img = await win.webContents.capturePage();
      const retFixShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-returns-popup-fix.png');
      fs.writeFileSync(retFixShot, img.toPNG());
      console.log(`SHOT ${retFixShot}`);
      await exec(`$('retRecvDialog').close()`);
      // condition-mapping editor, seeded with mixed auto/manual rows
      await exec(`$('mapDialog').showModal(); $('mapSearch').value = ''; mapRows = ${JSON.stringify([
        { baseSku: 'A16-64GB-BLK', conds: { used: { sku: 'A16-64GB-BLK-USED', source: 'manual' } } },
        { baseSku: 'S25-128GB-NAVY', conds: { openbox: { sku: 'S25-128GB-NAVY-OPENBOX', source: 'auto' }, used: { sku: 'S25-128GB-NAVY-USED', source: 'auto' }, scrap: { sku: 'SCRAP-PARTS-BIN', source: 'manual' } } },
        { baseSku: 'S25-256GB-ICYBLUE', conds: { openbox: { sku: 'S25-256GB-ICYBLUE-OPENBOX', source: 'auto' } } },
      ])}; renderMapList();`);
      await sleep(300);
      img = await win.webContents.capturePage();
      const mapShot = process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-mappings.png');
      fs.writeFileSync(mapShot, img.toPNG());
      console.log(`SHOT ${mapShot}`);
      await exec(`$('mapDialog').close()`);
      win.setContentSize(860, 1000);
    }

    // 42. claim photos: LAN upload server — 5-day shelf, token gate, magic
    // bytes, PO-continuing file numbering, one subfolder per PO# / typed name
    {
      const claims = require('./claims.js');
      const cpath = require('path');
      const cdir = cpath.join(app.getPath('userData'), 'claim-photos-test');
      fs.mkdirSync(cdir, { recursive: true });
      const oldFile = cpath.join(cdir, 'OLDPO_0101-0900_1.jpg');
      fs.writeFileSync(oldFile, Buffer.alloc(16, 0xff));
      const oldSec = (Date.now() - 6 * 86400000) / 1000;
      fs.utimesSync(oldFile, oldSec, oldSec);
      // a recent loose file from before the per-folder layout moves into its PO# folder
      const looseFile = cpath.join(cdir, '119990000000077_1101-0900_1.jpg');
      fs.writeFileSync(looseFile, Buffer.alloc(16, 0xff));
      const looseSec = (Date.now() - 2 * 86400000) / 1000; // inside the shelf, not today
      fs.utimesSync(looseFile, looseSec, looseSec);
      const uploads = [];
      const crun = await claims.start({
        dir: cdir, port: 0,
        listToday: () => [{ po: '119990000000042', sku: 'TEST-SKU', tm: '9:00a' }],
        onUpload: (u) => uploads.push(u),
      });
      check('claims: 5-day cleanup removed the old file (and its emptied folder)',
        !fs.existsSync(oldFile) && crun.removed === 1 && !fs.existsSync(cpath.join(cdir, 'OLDPO')), crun.removed);
      check('claims: loose files from before the folder layout move into their PO# folder',
        fs.existsSync(cpath.join(cdir, '119990000000077', '119990000000077_1101-0900_1.jpg'))
          && !fs.existsSync(cpath.join(cdir, '119990000000077_1101-0900_1.jpg')), crun.migrated);
      const cbase = `http://127.0.0.1:${crun.port}`;
      // a real-enough JPEG (magic bytes + padding past the sniff window)
      const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 0)]);
      let cres = await fetch(`${cbase}/photo?t=WRONGTOKEN&po=X`, { method: 'POST', body: jpeg });
      check('claims: bad token rejected', cres.status === 403, cres.status);
      cres = await fetch(`${cbase}/up?t=WRONGTOKEN`);
      check('claims: bad token gets the expired page', cres.status === 403 && /expired/i.test(await cres.text()), cres.status);
      cres = await fetch(`${cbase}/photo?t=${crun.token}&po=119990000000042`, { method: 'POST', body: Buffer.from('this is not an image, whatever the phone claims') });
      check('claims: non-image rejected by magic bytes', cres.status === 415, cres.status);
      const up1 = await (await fetch(`${cbase}/photo?t=${crun.token}&po=119990000000042`, { method: 'POST', body: jpeg })).json();
      const up2 = await (await fetch(`${cbase}/photo?t=${crun.token}&po=119990000000042`, { method: 'POST', body: jpeg })).json();
      check('claims: files named PO_MMDD-HHMM_n, numbering continues',
        up1.ok && up2.ok
          && /^119990000000042_\d{4}-\d{4}_1\.jpg$/.test(up1.name)
          && /^119990000000042_\d{4}-\d{4}_2\.jpg$/.test(up2.name)
          && up2.folder === '119990000000042'
          && fs.existsSync(cpath.join(cdir, '119990000000042', up2.name)),
        { up1, up2 });
      check('claims: upload events carried the running day count',
        uploads.length === 2 && uploads[1].todayCount === 2, uploads);
      // a REAL (decodable) JPEG is re-encoded to PNG on arrival (Walmart
      // wants case images as PNGs); the fake-JPEG uploads above cannot
      // decode, so they keep .jpg — which doubles as the fallback-path check
      const realJpeg = Buffer.from('/9j/4AAQSkZJRgABAQEAAAAAAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');
      const up3 = await (await fetch(`${cbase}/photo?t=${crun.token}&po=119990000000042`, { method: 'POST', body: realJpeg })).json();
      check('claims: real photos re-encode to PNG',
        up3.ok && /_3\.png$/.test(up3.name) && fs.existsSync(cpath.join(cdir, '119990000000042', up3.name)), up3);
      // Walmart caps a case's images at 25 MB combined: a PO whose folder
      // already fills the budget refuses the next photo with a clear error
      const fullPo = '119990000000099';
      const claimsBudget = require('./claims.js')._test.CASE_BUDGET;
      fs.mkdirSync(cpath.join(cdir, fullPo), { recursive: true });
      fs.writeFileSync(cpath.join(cdir, fullPo, `${fullPo}_0101-0900_1.png`), Buffer.alloc(claimsBudget));
      const upFull = await fetch(`${cbase}/photo?t=${crun.token}&po=${fullPo}`, { method: 'POST', body: realJpeg });
      const upFullBody = await upFull.json();
      check('claims: Walmart 25 MB combined case budget refuses the overflow photo',
        upFull.status === 413 && /25 MB/.test(upFullBody.error || ''), { status: upFull.status, upFullBody });
      fs.unlinkSync(cpath.join(cdir, fullPo, `${fullPo}_0101-0900_1.png`));
      // anything typed instead of a PO#: its own folder, spaces kept, path
      // characters made safe, and no 25 MB case cap (not a Walmart PO#)
      const named = 'Damaged pallet 11/12';
      const upN = await (await fetch(`${cbase}/photo?t=${crun.token}&po=${encodeURIComponent(named)}`, { method: 'POST', body: jpeg })).json();
      check('claims: a typed name (not a PO#) gets its own folder',
        upN.ok && upN.folder === 'Damaged pallet 11 12'
          && /^Damaged pallet 11 12_\d{4}-\d{4}_1\.jpg$/.test(upN.name)
          && fs.existsSync(cpath.join(cdir, 'Damaged pallet 11 12', upN.name)), upN);
      fs.writeFileSync(cpath.join(cdir, 'Damaged pallet 11 12', 'Damaged pallet 11 12_0101-0900_9.png'), Buffer.alloc(claimsBudget));
      const upN2 = await (await fetch(`${cbase}/photo?t=${crun.token}&po=${encodeURIComponent(named)}`, { method: 'POST', body: jpeg })).json();
      check('claims: named folders are not held to the 25 MB case cap', upN2.ok && /_10\.jpg$/.test(upN2.name), upN2);
      fs.unlinkSync(cpath.join(cdir, 'Damaged pallet 11 12', 'Damaged pallet 11 12_0101-0900_9.png'));
      const upBad = await fetch(`${cbase}/photo?t=${crun.token}&po=${encodeURIComponent('../..')}`, { method: 'POST', body: jpeg });
      check('claims: a name with nothing usable is refused', upBad.status === 400, upBad.status);
      const sf = require('./claims.js')._test.sanitizeFolder;
      check('claims: folder names cannot leave the claims folder',
        sf('../../Windows/x') === 'Windows x' && sf('..\\evil') === 'evil' && sf('con') === '_con' && sf('con.box') === '_con.box' && sf('  Box 3.  ') === 'Box 3',
        [sf('../../Windows/x'), sf('..\\evil'), sf('con'), sf('con.box'), sf('  Box 3.  ')]);
      // Windows/Mac folders ignore case: "damaged pallet 11 12" is the same
      // folder, so numbering must carry on, not restart and overwrite _1
      const upCase = await (await fetch(`${cbase}/photo?t=${crun.token}&po=${encodeURIComponent('damaged pallet 11 12')}`, { method: 'POST', body: jpeg })).json();
      check('claims: a name differing only in case reuses the folder and its count',
        upCase.ok && upCase.folder === 'Damaged pallet 11 12' && /^Damaged pallet 11 12_\d{4}-\d{4}_11\.jpg$/.test(upCase.name)
          && fs.existsSync(cpath.join(cdir, 'Damaged pallet 11 12', upCase.name)), upCase);
      const cpage = await (await fetch(`${cbase}/up?t=${crun.token}`)).text();
      check('claims: phone page lists today\'s returns as tap chips',
        cpage.includes('Upload Photos') && cpage.includes('119990000000042') && cpage.includes('TEST-SKU'), cpage.length);
      check('claims: phone page offers typing any folder name',
        cpage.includes('or type a PO# or folder name'), cpage.length);
      await crun.close();
    }

    // 44. claim photos: EXIF orientation parser
    {
      // EXIF orientation parser: a handcrafted JPEG APP1 with Orientation=6
      const exif = Buffer.concat([
        Buffer.from([0xFF, 0xD8, 0xFF, 0xE1, 0x00, 0x20]),
        Buffer.from('Exif\0\0', 'ascii'),
        Buffer.from('II', 'ascii'), Buffer.from([0x2A, 0x00, 0x08, 0x00, 0x00, 0x00]),
        Buffer.from([0x01, 0x00]),                                  // 1 IFD entry
        Buffer.from([0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00]), // tag 0x0112 = 6
        Buffer.from([0x00, 0x00, 0x00, 0x00]),
      ]);
      const claimsT = require('./claims.js')._test;
      check('claims: EXIF orientation tag parsed (sideways phone photos)',
        claimsT.jpegOrientation(exif) === 6 && claimsT.jpegOrientation(Buffer.from([0xFF, 0xD8, 0xFF, 0xDB, 0x00, 0x04, 0, 0])) === 1,
        claimsT.jpegOrientation(exif));
    }

    // 40. Recovery (2026-10-11): the §11 fixture through parse -> reconcile ->
    // classify -> store -> tracker on a throwaway db (src/main/recovery/selftest.js),
    // then the Electron skin: capture-only refuses, the tab is opt-in and off
    await require('./recovery/selftest')(check);
    res = await exec('api.recoveryState()');
    check('recovery:state refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    res = await exec(`api.recoveryImport('x.csv', 'a,b', false)`);
    check('recovery:import refused in capture-only mode', res && res.ok === false && /capture-only/i.test(res.error || ''), res);
    const rcUi = await exec(`[$('tabRecovery').hidden, !!$('recoveryPage'), $('recoveryPage').hidden, typeof enterRecovery, !!$('setPageRecovery'), !!$('setRcEmail'), !!$('setRcWebhook')]`);
    check('recovery: tab hidden until ticked, page section present, settings fields present',
      rcUi[0] === true && rcUi[1] === true && rcUi[2] === true && rcUi[3] === 'function' && rcUi[4] && rcUi[5] && rcUi[6], rcUi);
    const rcCfg = await exec('api.getConfig()');
    check('recovery: config defaults — page off, email and webhook empty',
      rcCfg && rcCfg.pages && rcCfg.pages.recovery === false && rcCfg.recovery && rcCfg.recovery.email === '' && rcCfg.recovery.webhookUrl === '', rcCfg && rcCfg.recovery);
    check('recovery: PO# menu — Walmart transaction link template carries {po}',
      rcCfg && rcCfg.txnUrlTemplates && /^https:\/\/seller\.walmart\.com\/.*\{po\}/.test(rcCfg.txnUrlTemplates.walmart), rcCfg && rcCfg.txnUrlTemplates);
    const rcTables = db.open().prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'wm_%' ORDER BY name").all().map(r => r.name);
    check('recovery: schema tables created', JSON.stringify(rcTables) === JSON.stringify(['wm_expenses', 'wm_items', 'wm_ledger', 'wm_lines', 'wm_marks', 'wm_orders', 'wm_payouts', 'wm_refunds', 'wm_runs', 'wm_tombstones', 'wm_wfs_reports', 'wm_wfs_rows']), rcTables);
    // Profit in Recovery has its own tick (owner 2026-12-04): on unless
    // unticked; unticked, the sub-tab goes, a station sitting on Profit is
    // moved off it, and the main process refuses the numbers
    {
      check('recovery profit: on by default, the Settings tick is there',
        rcCfg && rcCfg.pages && rcCfg.pages.profit === true && await exec(`!!$('setPageProfit')`), rcCfg && rcCfg.pages);
      await exec(`api.setConfig(${JSON.stringify({ captureOnly: false, pages: { returns: true, recovery: true, profit: false } })}).then(() => refresh())`);
      const off = await exec(`(async () => {
        rc.sub = 'profit'; rc.profit = { ok: true }; render();
        const [p, st, sts, x, state0] = await Promise.all([api.recoveryProfit('all', null), api.recoveryStatement('all', null), api.recoveryStatements(), api.recoveryExportProfit('all', null), api.recoveryState()]);
        return { tab: $('tabRecovery').hidden, sub: $('rcSubProfit').hidden, screen: $('rcProfit').hidden, at: rc.sub, kept: rc.profit, errs: [p, st, sts, x].map(r => (r && r.ok === false && r.error) || ''), stateErr: (state0 && state0.error) || '' };
      })()`);
      check('recovery profit: unticked — sub-tab hidden, moved off the Profit screen, numbers dropped',
        off.tab === false && off.sub === true && off.screen === true && off.at === 'import' && off.kept === null, off);
      // (recovery:state itself answers "database is not open" here: the selftest above ran on its own throwaway db)
      check('recovery profit: unticked — profit, statement and workbook refused, the rest of Recovery is not',
        off.errs.every(e => /Profit is off/.test(e)) && !/Profit is off/.test(off.stateErr), off);
      await exec(`api.setConfig({ pages: { profit: true } }).then(() => refresh())`);
      const on = await exec(`api.recoveryProfit('all', null).then(p => ({ sub: $('rcSubProfit').hidden, err: (p && p.error) || '' }))`);
      check('recovery profit: ticked again — sub-tab back, the numbers are served', on.sub === false && !/Profit is off/.test(on.err), on);
      await exec(`api.setConfig(${JSON.stringify({ captureOnly: !!rcCfg.captureOnly, pages: { returns: !!rcCfg.pages.returns, recovery: !!rcCfg.pages.recovery, profit: true } })}).then(() => refresh())`);
    }
    // Ship tab (owner 2026-10-19): UPS labels against a fake UPS — both
    // accounts rated side by side, a return label bought, listed, voided
    {
      const http = require('node:http');
      const upsMod = require('./ups');
      const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.from([0x78, 0x05, 0x20, 0x03]), Buffer.alloc(20)]).toString('base64');
      const upsSeen = [];
      const fake = http.createServer((req, res) => {
        let body = '';
        req.on('data', c => { body += c; });
        req.on('end', () => {
          upsSeen.push({ url: req.url, method: req.method, body, version: req.headers.wm_global_version || '' });
          res.setHeader('Content-Type', 'application/json');
          if (req.url === '/security/v1/oauth/token') {
            const id = Buffer.from(String(req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString();
            return res.end(JSON.stringify({ access_token: `TOK-${id.split(':')[0]}`, expires_in: '3600' }));
          }
          const b = String(req.headers.authorization || '').endsWith('-B'); // the second account
          if (req.url.startsWith('/api/rating/')) {
            return res.end(JSON.stringify({ RateResponse: { RatedShipment: [
              { Service: { Code: '03' }, TotalCharges: { MonetaryValue: '15.00' }, NegotiatedRateCharges: { TotalCharge: { MonetaryValue: b ? '9.10' : '10.40' } } },
              { Service: { Code: '02' }, TotalCharges: { MonetaryValue: b ? '24.00' : '23.50' } },
              // UPS can answer a service twice (a dearer Saturday-delivery Ground)
              { Service: { Code: '03' }, TotalCharges: { MonetaryValue: '19.00' }, NegotiatedRateCharges: { TotalCharge: { MonetaryValue: b ? '13.10' : '14.40' } } },
            ] } }));
          }
          if (req.url.endsWith('/ship')) {
            // the bulk-label checks: one order UPS refuses, and a tracking number of its own per label
            if (fake.bulk && fake.bulk.fail && body.includes(fake.bulk.fail)) {
              res.statusCode = 400;
              return res.end(JSON.stringify({ response: { errors: [{ code: '120202', message: 'Missing or invalid ship to address line 1' }] } }));
            }
            const trk = fake.bulk ? `1ZBULK${String(++fake.bulk.n).padStart(12, '0')}` : '1ZE2E0000000000001';
            return res.end(JSON.stringify({ ShipmentResponse: { ShipmentResults: {
              ShipmentIdentificationNumber: trk,
              NegotiatedRateCharges: { TotalCharge: { MonetaryValue: '9.10' } },
              PackageResults: [{ TrackingNumber: trk, ShippingLabel: { GraphicImage: gif } }],
            } } }));
          }
          if (req.url.includes('/void/cancel/')) return res.end(JSON.stringify({ VoidShipmentResponse: { SummaryResult: { Status: { Code: '1' } } } }));
          // the fake Walmart (Ship with Walmart) on the same server
          if (req.url === '/v3/token') return res.end(JSON.stringify({ access_token: 'WMTOK', expires_in: 900 }));
          if (req.url.startsWith('/v3/orders/')) {
            // a PO named in fake.cxl is one whose customer asked to cancel
            // ('asked') or that Walmart already cancelled ('cancelled')
            const cx = (fake.cxl || {})[decodeURIComponent(req.url.slice('/v3/orders/'.length).split(/[/?]/)[0])] || '';
            const line = { lineNumber: '1', item: { sku: 'WM-X133', productName: 'Galaxy' }, orderLineQuantity: { amount: '1' } };
            if (cx) Object.assign(line, { intentToCancel: 'TRUE', orderLineStatuses: { orderLineStatus: [{ status: cx === 'cancelled' ? 'Cancelled' : 'Acknowledged' }] } });
            return res.end(JSON.stringify({ order: { purchaseOrderId: '108829451230774',
              orderDate: new Date(2026, 9, 20, 9).getTime(), shippingInfo: { estimatedDeliveryDate: new Date(2026, 9, 22, 14).getTime(), estimatedShipDate: new Date(2026, 9, 20, 18).getTime(), postalAddress: { name: 'Maria Delgado', address1: '4120 W Belmont Ave', city: 'Chicago', state: 'IL', postalCode: '60641' } },
              orderLines: { orderLine: [line] } } }));
          }
          if (req.url === '/v3/shipping/labels/shipping-estimates') return res.end(JSON.stringify({ data: { estimates: [
            { name: 'USPS_GROUND_ADVANTAGE', displayName: 'USPS Ground Advantage', carrierName: 'USPS', estimatedRate: { amount: 5.5 } },
            // the add-ons as Walmart answers them: a signature price on most
            // services, none on a few, and a protection quote only sometimes
            { name: 'UPS_GROUND', displayName: 'UPS Ground', carrierName: 'UPS', estimatedRate: { amount: 8.4 }, deliveryDate: '2026-10-23T23:59:00Z', addOns: [{ name: 'SIGNATURE', charge: { amount: 5.9, currency: 'USD' }, isApplicable: false }] },
            { name: 'FEDEX_2_DAY', displayName: 'FedEx 2Day', carrierName: 'FedEx', estimatedRate: { amount: 11.8 },
              addOns: [{ name: 'SIGNATURE', charge: { amount: 4.94, currency: 'USD' } }, { name: 'INSURANCE', charge: { amount: 2.9, currency: 'USD' }, declaredValue: { amount: 189.99, currency: 'USD' } }] },
            { name: 'UPS_NEXT_DAY_AIR_EARLY', displayName: 'UPS Next Day Air Early', carrierName: 'UPS', estimatedRate: { amount: 56.04 }, addOns: [] } ] } }));
          if (req.url === '/v3/shipping/labels' && req.method === 'POST') {
            // the label answers with the add-ons it was really bought with;
            // this Walmart leaves the protection off a UPS Ground label
            const asked = JSON.parse(body || '{}');
            const addOns = [];
            if ((asked.addOns || []).includes('SIGNATURE')) addOns.push({ name: 'SIGNATURE', charge: { amount: asked.carrierName === 'FedEx' ? 4.94 : 5.9, currency: 'USD' }, status: 'Active' });
            if ((asked.addOns || []).includes('INSURANCE') && asked.carrierServiceType !== 'UPS_GROUND') addOns.push({ name: 'INSURANCE', charge: { amount: 2.9, currency: 'USD' }, declaredValue: { amount: 189.99, currency: 'USD' }, status: 'Active' });
            return res.end(JSON.stringify({ data: { trackingNo: fake.bulk ? `1Z9WMBULK${String(++fake.bulk.n).padStart(9, '0')}` : '1Z9WM0000000000077', carrierName: asked.carrierName || 'UPS', carrierServiceType: 'UPS Ground', ...(addOns.length ? { addOns } : {}) } }));
          }
          if (req.url === '/v3/shipping/labels/carriers') return res.end(JSON.stringify([{ carrierId: '1000', shortName: 'FedEx', carrierName: 'FedEx' }, { carrierId: '1001', shortName: 'USPS', carrierName: 'USPS' }]));
          if (req.url.startsWith('/v3/shipping/labels/carriers/')) {
            if (req.method === 'DELETE') return res.end(JSON.stringify({ data: 'true' }));
            res.setHeader('Content-Type', 'image/png');
            return res.end(Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 4, 176, 0, 0, 7, 8]), Buffer.alloc(200)]));
          }
          // Send to WFS (owner 2026-11-07): WFS stock, shipping plans and
          // their items, the listing, create inbound, the convert feed
          if (req.url.startsWith('/v3/fulfillment/inventory')) {
            // WX-DIRECT is only found when asked for by SKU
            if (req.url.includes('sku=WX-DIRECT')) return res.end(JSON.stringify({ payload: { inventory: [{ sku: 'WX-DIRECT', shipNodes: [{ onHandQty: 7, availToSellQty: 7 }] }] } }));
            return res.end(JSON.stringify({ payload: { inventory: [{ sku: 'WX-WFS', shipNodes: [{ onHandQty: 12, availToSellQty: 12 }] }] } }));
          }
          if (req.url.startsWith('/v3/fulfillment/inbound-shipments?')) return res.end(JSON.stringify({ headers: { totalCount: 1 }, payload: [
            { inboundOrderId: 'HOT-9', shipmentId: '4400001WFB', shipToAddress: { fcName: 'LAX2', city: 'Perris', stateCode: 'CA' }, status: 'CLOSED', createdDate: '2026-10-03T10:00:00Z', shipmentUnits: 25, receivedUnits: 24, carrierName: 'FedEx' },
            { inboundOrderId: 'HOT-8', shipmentId: '4400000WFB', shipToAddress: { fcName: 'PHL5', city: 'Bethlehem', stateCode: 'PA' }, status: 'CLOSED', createdDate: '2026-09-20T10:00:00Z', shipmentUnits: 10, receivedUnits: 10, carrierName: 'UPS' } ] }));
          if (req.url.startsWith('/v3/fulfillment/inbound-shipment-items?')) {
            const sid = new URL(req.url, 'http://x').searchParams.get('shipmentId');
            return res.end(JSON.stringify({ payload: sid === '4400001WFB' ? [{ shipmentId: sid, sku: 'WX-WFS', itemQty: 25, receivedQty: 24 }] : [{ shipmentId: sid, sku: 'WX-OLD', itemQty: 10, receivedQty: 10 }] }));
          }
          if (req.url === '/v3/fulfillment/inbound-shipments' && req.method === 'POST') return res.end(JSON.stringify({ status: 'OK', payload: [
            { shipmentId: '4400777WFB', shipToAddress: { fcName: 'LAX2', addressLine1: '2500 Fleet Way', city: 'Perris', stateCode: 'CA', postalCode: '92571' }, shipmentItems: [{ vendorSku: 'WX-WFS', itemQty: 30 }], expectedDeliveryDate: '2026-11-20T00:00:00.000Z' }] }));
          // Send to WFS: the preview of both routes, and Walmart's preferred carrier
          if (req.url === '/v3/fulfillment/inbound-preview' && req.method === 'POST') return res.end(JSON.stringify({ status: 'OK', payload: [{ inboundOrderId: 'x', previews: [
            { previewType: 'inbound', preview: [{ shipToAddress: { fcName: 'LAX2T', city: 'Chino', stateCode: 'CA' }, totalNetTransferCharge: 7.5, currencyUnit: 'USD', shipmentItems: [{ vendorSku: 'wxconv', itemQty: 30, netTransferCharge: 7.5 }] }] },
            { previewType: 'selfMirroring', preview: [{ shipToAddress: { fcName: 'PHL5s', city: 'Greencastle', stateCode: 'PA' }, shipmentItems: [{ vendorSku: 'wxconv', itemQty: 20 }] }, { shipToAddress: { fcName: 'IND3', city: 'Mccordsville', stateCode: 'IN' }, shipmentItems: [{ vendorSku: 'wxconv', itemQty: 10 }] }] }] }] }));
          if (req.url === '/v3/fulfillment/inbound-shipments-quote' && req.method === 'POST') return res.end(JSON.stringify({ status: 'OK', payload: { shipmentId: '4400777WFB',
            rateQuotes: [{ quoteId: 'Q-777', carrier: { carrierId: 'FEDEX', carrierName: 'FedEx' }, currency: 'USD', netCharge: 31.84, totalCharge: 44.1, estimatedDeliveryDateTime: '2026-11-13T00:00:00Z' }], netCharge: 31.84, eligibleForITS: true } }));
          if (req.url === '/v3/fulfillment/inbound-shipments-booking' && req.method === 'POST') return res.end(JSON.stringify({ status: 'OK' }));
          if (req.url === '/v3/fulfillment/shipment-tracking' && req.method === 'POST') return res.end(JSON.stringify({ status: 'OK' }));
          if (req.url.startsWith('/v3/fulfillment/inbound-shipments-booking?') && req.method === 'DELETE') return res.end(JSON.stringify({ status: 'OK' }));
          if (req.url === '/v3/fulfillment/generate-label' && req.method === 'POST') return res.end(JSON.stringify({ status: 'OK' }));
          if (req.url.startsWith('/v3/fulfillment/download-label?')) {
            // still drawing the first time, the PDF the next
            fake.labelAsks = (fake.labelAsks || 0) + 1;
            if (fake.labelAsks === 1) { res.statusCode = 202; return res.end(''); }
            res.setHeader('content-type', 'application/pdf');
            return res.end(Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(200, 32)]));
          }
          if (req.url.startsWith('/v3/fulfillment/inbound-shipments-bol?')) { res.setHeader('content-type', 'application/pdf'); return res.end(Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(200, 32)])); }
          if (req.url.startsWith('/v3/items/WX-') || req.url.startsWith('/v3/items/wx')) return res.end(JSON.stringify({ ItemResponse: [{ sku: decodeURIComponent(req.url.split('/')[3]), productName: 'Galaxy Tab Test 64GB', brand: 'SAMSUNG', gtin: '00195949183522', price: { amount: 129 }, productType: 'Tablet Computers', condition: 'New' }] }));
          if (req.url === '/v3/feeds?feedType=OMNI_WFS' && req.method === 'POST') return res.end(JSON.stringify({ feedId: 'FEEDWFS1' }));
          if (req.url.startsWith('/v3/feeds/FEEDWFS1')) return res.end(JSON.stringify({ feedStatus: 'PROCESSED', itemsReceived: 1, itemsSucceeded: 1, itemDetails: { itemIngestionStatus: [{ sku: 'wxconv', ingestionStatus: 'SUCCESS' }] } }));
          res.statusCode = 404; res.end('{}');
        });
      });
      await new Promise(r => fake.listen(0, '127.0.0.1', r));
      upsMod.UpsClient.testHost = `http://127.0.0.1:${fake.address().port}`;
      try {
        check('ship: tab hidden until ticked', await exec(`document.getElementById('tabShip').hidden`) === true);
        const addr = (company, line2) => ({ company, name: 'Shipping', phone: '201-555-0100', line1: '100 Commerce Dr', line2, city: 'Fairfield', state: 'NJ', zip: '07004' });
        await exec(`api.setConfig(${JSON.stringify({
          captureOnly: false,
          pages: { ship: true },
          ups: {
            accounts: [
              { id: 'a', name: 'Digital World Shop', accountNumber: 'aaa111', clientId: 'ID-A', clientSecret: 'S-A' },
              { id: 'b', name: 'Company Two', accountNumber: 'bbb222', clientId: 'ID-B', clientSecret: 'S-B' },
            ],
            shipFrom: addr('Digital World Shop', ''),
            returnTo: addr('DWS Returns', 'Dock 2'),
          },
        })}).then(() => refresh())`);
        await sleep(300);
        check('ship: tab shows once ticked', await exec(`document.getElementById('tabShip').hidden`) === false);
        const info = await exec('api.shipInfo()');
        check('ship: both accounts ready, addresses complete',
          info.ok && info.accounts.length === 2 && info.accounts.every(a => a.ready) && !info.shipFromProblem && !info.returnToProblem, info);
        // saved keys never come back to the window, and a save without them keeps them
        let pub = await exec('api.getConfig()');
        check('keys: config read carries no UPS keys, only saved flags',
          pub.ups.accounts.every(a => a.clientId === '' && a.clientSecret === '' && a.hasClientId && a.hasClientSecret), pub.ups.accounts);
        await exec(`api.setConfig({ ups: { accounts: [{ id: 'a', name: 'Digital World Shop', accountNumber: 'aaa111', clientId: '', clientSecret: '' }, { id: 'b', name: 'Company Two', accountNumber: 'bbb222' }] }, linnworks: { applicationSecret: 'LW-SECRET', token: 'LW-TOKEN' } })`);
        const kept = (await exec('api.shipInfo()')).accounts.every(a => a.ready);
        const back = await exec(`api.setConfig({ linnworks: { applicationSecret: '', token: '' } })`);
        pub = await exec('api.getConfig()');
        check('keys: a save without keys keeps them; Linnworks keys stay hidden too',
          kept && pub.linnworks.applicationSecret === '' && pub.linnworks.token === '' && pub.linnworks.hasApplicationSecret && pub.linnworks.hasToken
            && back.linnworks.token === '' && !JSON.stringify(pub).includes('LW-SECRET') && !JSON.stringify(pub).includes('S-A'), pub.linnworks);
        const shown = await exec(`(async () => { await openSettings(); const r = { inputHidden: $('setUpsSecret0').hidden, saved: !$('setUpsSecret0').nextElementSibling.hidden && /Saved/.test($('setUpsSecret0').nextElementSibling.textContent), value: $('setUpsSecret0').value, lw: $('setToken').hidden }; $('settingsDialog').close(); return r; })()`);
        check('keys: Settings shows "Saved" instead of the key', shown.inputHidden && shown.saved && shown.value === '' && shown.lw, shown);
        const cust = { name: 'Maria Delgado', line1: '4120 W Belmont Ave', line2: 'Apt 2', city: 'Chicago', state: 'IL', zip: '60641' };
        let r = await exec(`api.shipRates(${JSON.stringify({ kind: 'ship', party: { ...cust, zip: '606' }, pkg: { weight: 1 } })})`);
        check('ship: a bad ZIP is caught before UPS is asked', !r.ok && /zip/i.test(r.error), r);
        r = await exec(`api.shipRates(${JSON.stringify({ kind: 'ship', party: cust, pkg: { weight: 0 } })})`);
        check('ship: no weight, no rates', !r.ok && /weight/i.test(r.error), r);
        r = await exec(`api.shipRates(${JSON.stringify({ kind: 'return', party: cust, pkg: { weight: 1.1, length: 8, width: 6, height: 4 }, value: 189.99 })})`);
        const ra = r.ok && r.accounts.find(a => a.id === 'a');
        const rb = r.ok && r.accounts.find(a => a.id === 'b');
        check('ship: both accounts rated side by side (negotiated price wins)',
          ra && rb && ra.ok && rb.ok && ra.rates[0].price === 10.4 && rb.rates[0].price === 9.1 && rb.rates[0].code === '03', r);
        check('ship: a service UPS answers twice shows once, at its standard price',
          ra && rb && ra.rates.filter(x => x.code === '03').length === 1 && rb.rates.filter(x => x.code === '03').length === 1 && ra.rates.length === 2, ra && ra.rates);
        const rateBody = JSON.parse(upsSeen.filter(x => x.url.startsWith('/api/rating/')).pop().body).RateRequest.Shipment;
        check('ship: a return is rated from the customer to our return address',
          rateBody.ShipFrom.Name === 'Maria Delgado' && rateBody.ShipTo.Name === 'DWS Returns', rateBody.ShipTo);
        const made = await exec(`api.shipCreate(${JSON.stringify({
          accountId: 'b', serviceCode: '03', kind: 'return', party: cust, pkg: { weight: 1.1 }, value: 189.99,
          reference: '108829451230774', fromPo: true, source: 'WALMART', description: 'Return X133-128GB-GRAY',
        })})`);
        check('ship: return label bought on the second account',
          made.ok && made.label.tracking === '1ZE2E0000000000001' && made.label.kind === 'return' && made.label.account_name === 'Company Two'
            && made.label.cost === 9.1 && made.gif === gif && made.size && made.size.width === 1400, made.ok ? made.label : made);
        const shipBody = JSON.parse(upsSeen.filter(x => x.url.endsWith('/ship')).pop().body).ShipmentRequest.Shipment;
        check('ship: the PO# is Ref 1, PRL return service, value declared, no product on the label',
          shipBody.Package[0].ReferenceNumber[0].Value === '108829451230774' && shipBody.ReturnService.Code === '9'
            && shipBody.Package[0].Description === 'Merchandise return' && shipBody.Description === 'Merchandise return'
            && !JSON.stringify(shipBody).includes('X133')
            && shipBody.Package[0].PackageServiceOptions.DeclaredValue.MonetaryValue === '189.99' && shipBody.Shipper.ShipperNumber === 'BBB222', shipBody);
        const typed = await exec(`api.shipCreate(${JSON.stringify({
          accountId: 'a', serviceCode: '02', kind: 'ship', party: { ...cust, company: 'TechHub' }, pkg: { weight: 6 }, value: 0,
          reference: 'INV-2304', reference2: 'RMA-77', fromPo: false, saveAddress: true,
        })})`);
        const typedBody = JSON.parse(upsSeen.filter(x => x.url.endsWith('/ship')).pop().body).ShipmentRequest.Shipment;
        const mk = await exec(`(async () => {
          $('spMkt').value = 'eBay'; $('spMkt').dispatchEvent(new Event('change'));
          const out = { picked: sp.mkt, dot: $('spMktDot').className };
          sp.log = [{ id: 9001, created_at: new Date().toISOString(), kind: 'ship', reference: 'X-1', from_po: 1, source: 'TEMU', service_name: 'UPS Ground', account_name: 'A', tracking: '1ZX', value: 0, cost: 1 }];
          spRenderLog(); out.tag = (document.querySelector('#spLogBody tr[data-id="9001"] .sp-mk') || {}).textContent || '';
          spSetMkt(''); await spLoadLog();
          return out; })()`);
        check('ship: the Marketplace dropdown picks Walmart / eBay / Temu, and the list tags each label', mk.picked === 'eBay' && /is-ebay/.test(mk.dot) && mk.tag === 'Temu', mk);
        check('ship: an optional Reference #2 prints under Ref 1', JSON.stringify(typedBody.Package[0].ReferenceNumber) === JSON.stringify([{ Value: 'INV-2304' }, { Value: 'RMA-77' }]), typedBody.Package[0].ReferenceNumber);
        check('ship: label with no PO# saves the address', typed.ok && typed.label.from_po === 0
          && (await exec('api.shipAddresses()')).addresses.some(x => x.company === 'TechHub'), typed);
        let list = await exec('api.shipList(0)');
        check('ship: today\'s list carries both labels, newest first, no images',
          list.ok && list.labels.length === 2 && list.labels[0].reference === 'INV-2304' && !('label_gif' in list.labels[0]), list.labels && list.labels.length);
        const v = await exec(`api.shipVoid(${made.label.id})`);
        list = await exec('api.shipList(0)');
        check('ship: void reaches UPS and marks the label',
          v.ok && upsSeen.some(x => x.method === 'DELETE' && x.url.endsWith('/1ZE2E0000000000001'))
            && list.labels.find(l => l.id === made.label.id).voided_at, v);
        await exec(`showPage('ship')`);
        await sleep(600);
        check('ship: page opens with the labels list',
          await exec(`!document.getElementById('shipPage').hidden && document.querySelectorAll('#spLogBody tr').length === 2`), null);
        const disk = JSON.parse(fs.readFileSync(require('node:path').join(app.getPath('userData'), 'config.json'), 'utf8'));
        check('ship: UPS secrets never sit in config.json in plain text (when the OS can encrypt)',
          !disk.upsEnc || disk.ups.accounts.every(a => !a.clientSecret && !a.clientId), disk.ups && disk.ups.accounts);

        // Ship from the Orders line (owner 2026-10-20): Walmart + both UPS
        // accounts in one list; the label's tracking lands on the row
        const wmMod = require('./walmart');
        wmMod.WalmartClient.testHost = upsMod.UpsClient.testHost;
        const lwMod = require('./linnworks');
        const realFind = lwMod.LinnworksClient.prototype.findOrderForLabel;
        lwMod.LinnworksClient.prototype.findOrderForLabel = async (ref) => ({ reference: ref, source: 'WALMART', status: 'open', total: 189.99,
          items: [{ sku: 'X133-128GB-GRAY', quantity: 1 }], party: { ...cust, phone: '', email: '', country: 'United States' } });
        try {
          await exec(`api.setConfig({ walmart: { clientId: 'WCID', clientSecret: 'WSEC' } })`);
          const wt = await exec(`api.walmartTest({})`);
          check('walmart: Test logs in and lists the carriers Walmart sells labels for', wt.ok && Array.isArray(wt.carriers) && wt.carriers.join(',') === 'FedEx,USPS', wt);
          const wRow = db.createRow({ channel: 'walmart', orderNumber: '108829451230774', origin: '' });
          const eRow = db.createRow({ channel: 'ebay', orderNumber: '21-13542-88761', origin: '' });
          let r = await exec(`api.orderShipPrep(${wRow.id})`);
          check('order ship: a Walmart line preps with the Linnworks address and Walmart on', r.ok && r.walmart === true && r.party.city === 'Chicago' && r.value === 189.99, r);
          const pkg = { weight: 1.1, length: 8, width: 6, height: 4 };
          r = await exec(`api.orderShipRates(${JSON.stringify({ rowId: wRow.id, party: cust, pkg, value: 189.99 })})`);
          const wm = r.ok && r.sources.find(x => x.id === 'wm');
          check('order ship: one list from Walmart and both UPS accounts, USPS never offered',
            r.ok && r.sources.map(x => x.id).join(',') === 'wm,a,b' && wm.ok && wm.rates.map(x => x.code).join(',') === 'UPS_GROUND,FEDEX_2_DAY,UPS_NEXT_DAY_AIR_EARLY', r);
          r = await exec(`api.orderShipCreate(${JSON.stringify({ rowId: wRow.id, via: 'wm', code: 'UPS_GROUND', name: 'UPS Ground', carrier: 'UPS', price: 8.4, party: cust, pkg, value: 189.99 })})`);
          let rowNow = db.getRow(wRow.id);
          check('order ship: a Walmart label fills the row\'s tracking, image kept, not processed',
            r.ok && rowNow.tracking === '1Z9WM0000000000077' && rowNow.carrier === 'UPS' && rowNow.status !== 'synced' && r.size && r.size.type === 'png' && r.label.account_name === 'Walmart', { r: r.ok ? r.label : r, rowNow });
          const wmLabel = r.label;
          r = await exec(`api.orderShipRates(${JSON.stringify({ rowId: eRow.id, party: cust, pkg, value: 129 })})`);
          check('order ship: an eBay line shows only the UPS accounts', r.ok && r.sources.map(x => x.id).join(',') === 'a,b', r);
          r = await exec(`api.orderShipCreate(${JSON.stringify({ rowId: eRow.id, via: 'b', code: '03', name: 'UPS Ground', price: 9.1, party: cust, pkg, value: 129 })})`);
          rowNow = db.getRow(eRow.id);
          check('order ship: a UPS label on the eBay line, the PO# as Ref 1',
            r.ok && rowNow.tracking === '1ZE2E0000000000001' && r.label.reference === '21-13542-88761' && r.label.row_id === eRow.id, r.ok ? r.label : r);
          r = await exec(`api.orderShipCreate(${JSON.stringify({ rowId: eRow.id, via: 'b', code: '03', party: cust, pkg })})`);
          check('order ship: a line with tracking can\'t buy a second label', !r.ok && /already has tracking/.test(r.error), r);
          r = await exec(`api.shipVoid(${wmLabel.id})`);
          check('order ship: voiding the Walmart label takes the tracking back off the row',
            r.ok && upsSeen.some(x => x.method === 'DELETE' && x.url.includes('/v3/shipping/labels/carriers/UPS/trackings/1Z9WM0000000000077')) && db.getRow(wRow.id).tracking === '', r);
          // Signature and Walmart protection (owner 2026-11-24)
          {
            const lastBody = (test) => { const hit = [...upsSeen].reverse().find(test); return hit ? JSON.parse(hit.body || '{}') : null; };
            const first = upsSeen.find(x => x.url.startsWith('/api/rating/'));
            check('extras: without a tick UPS is asked for no signature', first && !/DeliveryConfirmation/.test(first.body), first && first.body.slice(0, 200));
            r = await exec(`api.orderShipRates(${JSON.stringify({ rowId: wRow.id, party: cust, pkg, value: 189.99, signature: true })})`);
            const wm2 = r.ok && r.sources.find(x => x.id === 'wm');
            const by = (code) => (wm2 && wm2.rates.find(x => x.code === code)) || {};
            const est = lastBody(x => x.url === '/v3/shipping/labels/shipping-estimates');
            check('extras: Walmart is asked for add-on prices and each service answers with its own',
              est && est.addOns === true && by('UPS_GROUND').signature === 5.9 && by('UPS_GROUND').protection === null && by('UPS_GROUND').price === 8.4
                && by('FEDEX_2_DAY').signature === 4.94 && by('FEDEX_2_DAY').protection.price === 2.9 && by('FEDEX_2_DAY').protection.covers === 189.99
                && by('UPS_NEXT_DAY_AIR_EARLY').signature === null, { est: est && est.addOns, rates: wm2 && wm2.rates });
            const upsRate = lastBody(x => x.url.startsWith('/api/rating/'));
            const opts = upsRate && upsRate.RateRequest.Shipment.Package[0].PackageServiceOptions;
            check('extras: a ticked signature goes to UPS on the rate, beside the declared value',
              opts && opts.DeliveryConfirmation && opts.DeliveryConfirmation.DCISType === '2' && opts.DeclaredValue.MonetaryValue === '189.99', opts);
            const shipReq = (kind) => upsMod.buildShipRequest({ account: { accountNumber: 'A1B2C3' }, kind, shipFrom: cust, returnTo: cust, other: cust, pkg, value: 0, signature: true, serviceCode: '03', reference: 'X' })
              .ShipmentRequest.Shipment.Package[0].PackageServiceOptions;
            check('extras: a UPS label carries the signature, a return label never does',
              shipReq('ship') && shipReq('ship').DeliveryConfirmation.DCISType === '2' && !shipReq('return'), { ship: shipReq('ship'), ret: shipReq('return') });
            // FedEx through Walmart, both extras: Walmart's answer prices them
            r = await exec(`api.orderShipCreate(${JSON.stringify({ rowId: wRow.id, via: 'wm', code: 'FEDEX_2_DAY', name: 'FedEx 2Day', carrier: 'FedEx', price: 11.8, party: cust, pkg, value: 0, signature: true, protection: true })})`);
            const lab = lastBody(x => x.url === '/v3/shipping/labels' && x.method === 'POST');
            check('extras: a Walmart label is bought with the ticked add-ons, and its cost and cover come from Walmart\'s answer',
              r.ok && lab && lab.addOns.join(',') === 'SIGNATURE,INSURANCE' && r.label.cost === 19.64 && r.label.value === 189.99 && r.label.signature === 1
                && r.extras.signature.ok && r.extras.signature.price === 4.94 && r.extras.protection.ok && r.extras.protection.covers === 189.99, { lab: lab && lab.addOns, r: r.ok ? { ...r.label, extras: r.extras } : r });
            if (r.ok) await exec(`api.shipVoid(${r.label.id})`);
            // UPS Ground through Walmart: this Walmart leaves the protection off
            r = await exec(`api.orderShipCreate(${JSON.stringify({ rowId: wRow.id, via: 'wm', code: 'UPS_GROUND', name: 'UPS Ground', carrier: 'UPS', price: 8.4, party: cust, pkg, value: 0, protection: true })})`);
            const lab2 = lastBody(x => x.url === '/v3/shipping/labels' && x.method === 'POST');
            check('extras: protection Walmart did not add is reported, never assumed',
              r.ok && lab2.addOns.join(',') === 'INSURANCE' && r.extras.protection.ok === false && r.extras.signature === null && r.label.value === 0 && r.label.cost === 8.4 && r.label.signature === 0, r.ok ? { ...r.label, extras: r.extras } : r);
            if (r.ok) await exec(`api.shipVoid(${r.label.id})`);
            check('extras: both test labels voided, the line is free again', db.getRow(wRow.id).tracking === '', db.getRow(wRow.id));
            const list = await exec('api.shipList(0)');
            check('extras: the labels list carries the signature flag', list.ok && list.labels.some(l => l.signature === 1) && list.labels.some(l => l.signature === 0), list.ok ? list.labels.map(l => l.signature) : list);
          }
          await exec(`(async () => { showPage('capture'); setCapHist(false); state = await api.getState(); render(); })()`);
          await sleep(500);
          const ui = await exec(`(async () => {
            const tr = document.querySelector('#rowsBody tr[data-id="${wRow.id}"]'); const b = tr && tr.querySelector('.os-btn');
            if (!b) return { btn: false };
            b.click(); await new Promise(r => setTimeout(r, 900));
            const d = document.getElementById('osDrawer');
            const out = { btn: true, open: d.classList.contains('is-open'), marked: !!document.querySelector('#rowsBody tr.os-open[data-id="${wRow.id}"]'),
              ref: $('osdRef').textContent === '108829451230774', cust: /Chicago/.test($('osAddr').textContent), items: /X133-128GB-GRAY/.test($('osdItems').textContent) && /×1/.test($('osdItems').textContent),
              saveBtn: !!$('osPkSave') && $('osPkSave').disabled, noValue: $('osVal').value === '', ref2: $('osRef2').value,
              ref2Many: osRef2Default([{ sku: 'X133-128GB-GRAY', qty: 2 }, { sku: 'OPEN-BOX-S25-ULTRA-512GB-BLACK', qty: 1 }]),
              ref2Two: osRef2Default([{ sku: 'X133-64GB', qty: 1 }, { sku: 'X135-64GB', qty: 2 }]) };
            render(); out.survives = d.classList.contains('is-open') && !!document.querySelector('#rowsBody tr.os-open');
            const wt = $('osWt'); wt.value = '1.3'; wt.dispatchEvent(new Event('input'));
            out.saveOn = !!$('osPkSave') && !$('osPkSave').disabled && /Save for this item/.test($('osPkSave').textContent);
            $('osPkSave').click(); await new Promise(r => setTimeout(r, 300));
            out.savedTag = /Saved for this item/.test($('osPkTag').textContent);
            await new Promise(r => setTimeout(r, 2500)); // the rates for the new weight
            const picked = document.querySelector('#osRates .sp-rate.is-on');
            out.deliver = $('osdDates').textContent;
            out.late = [...document.querySelectorAll('#osRates .sp-rate.is-late')].map(x => x.dataset.k);
            out.pickedLate = !!(picked && picked.classList.contains('is-late'));
            out.starOnPicked = !!(picked && picked.querySelector('.sp-star'));
            wt.focus();
            wt.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            out.escClosed = !d.classList.contains('is-open') && os === null && !document.querySelector('#rowsBody tr.os-open');
            if (!out.escClosed) osClose();
            await new Promise(r => setTimeout(r, 400));
            document.querySelector('#rowsBody tr[data-id="${wRow.id}"] .os-btn').click(); await new Promise(r => setTimeout(r, 900));
            out.refilled = $('osWt').value === '1.3' && /Saved for this item/.test($('osPkTag').textContent);
            // the extras: off on every open, protection offered on a Walmart order
            await new Promise(r => setTimeout(r, 2500)); // the saved package rates on its own
            const row = (k) => { const el = document.querySelector('#osRates .sp-rate[data-k="' + k + '"]'); return el ? { cls: el.className, eta: el.querySelector('.eta').textContent, pr: el.querySelector('.pr').textContent } : null; };
            out.x = { startOff: !$('osSig').checked && !$('osProt').checked, protShown: !$('osProtWrap').hidden, plain: row('wm:UPS_GROUND') };
            $('osSig').click(); await new Promise(r => setTimeout(r, 2500));
            out.x.sig = { ground: row('wm:UPS_GROUND'), early: row('wm:UPS_NEXT_DAY_AIR_EARLY'), ups: row('b:03'), order: [...document.querySelectorAll('#osRates .sp-rate')].map(e => e.dataset.k) };
            document.querySelector('#osRates .sp-rate[data-k="wm:UPS_NEXT_DAY_AIR_EARLY"]').click();
            out.x.offPick = os.pick;
            $('osProt').click(); await new Promise(r => setTimeout(r, 200));
            out.x.prot = { ground: row('wm:UPS_GROUND'), fedex: row('wm:FEDEX_2_DAY'), ups: row('b:03') };
            document.querySelector('#osRates .sp-rate[data-k="wm:UPS_GROUND"]').click();
            out.x.sumGround = $('osdSum').textContent;
            document.querySelector('#osRates .sp-rate[data-k="wm:FEDEX_2_DAY"]').click();
            out.x.sum = $('osdSum').textContent;
            osShowExtras({ signature: 0 }, { signature: { ok: true, price: 4.94 }, protection: { ok: false, price: null, covers: 0 } });
            out.x.popup = $('osLabelExtras').textContent; out.x.popupBad = !!$('osLabelExtras').querySelector('.bad');
            osShowExtras({ signature: 0 }, null); out.x.popupNone = $('osLabelExtras').hidden;
            // the size is one list; its last line adds a new size
            const pickNew = () => { $('osBox').value = 'new'; $('osBox').dispatchEvent(new Event('change')); };
            const type = (l, w, h) => { for (const [id, v] of [['osDl', l], ['osDw', w], ['osDh', h]]) { $(id).value = v; $(id).dispatchEvent(new Event('input')); } };
            const dimsNow = () => [$('osDl').value, $('osDw').value, $('osDh').value].join('x');
            const sizeNow = () => $('osBox').selectedOptions[0].textContent;
            out.bx = { opts: [...$('osBox').options].map(o => o.textContent), start: sizeNow(), formHidden: $('osNewSize').hidden, rm: !$('osBoxRm').hidden, dims0: dimsNow() };
            pickNew();
            out.bx.open = !$('osNewSize').hidden && document.activeElement === $('osDl') && dimsNow() === 'xx' && $('osBoxRm').hidden;
            type('7', '4', '2'); out.bx.staysNew = $('osBox').value === 'new';
            $('osBoxName').value = 'S25 box'; $('osBoxAdd').click(); await new Promise(r => setTimeout(r, 500));
            out.bx.added = sizeNow(); out.bx.closed = $('osNewSize').hidden; out.bx.dims = dimsNow(); out.bx.shipTab = [...$('spBox').options].map(o => o.textContent);
            // Cancel puts the size back; a size added without a name is listed by its measurements
            pickNew(); type('9', '5', '3'); $('osBoxCancel').click();
            out.bx.cancel = sizeNow() + ' ' + dimsNow() + ' ' + $('osNewSize').hidden;
            pickNew(); type('9', '5', ''); $('osBoxAdd').click(); await new Promise(r => setTimeout(r, 300));
            out.bx.needsAll = !$('osNewSize').hidden && document.activeElement === $('osDh');
            type('9', '5', '3'); $('osBoxAdd').click(); await new Promise(r => setTimeout(r, 500));
            out.bx.unnamed = sizeNow();
            // Esc lets go of a size being added and leaves the drawer open
            pickNew(); $('osDl').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            out.bx.esc = $('osNewSize').hidden && !!os && sizeNow();
            osClose(); return out; })()`);
          // the Orders list already has the items (a Walmart order): the drawer
          // fills Reference #2 from them and keeps it (it used to empty it)
          ui.ref2Listed = await exec(`(async () => {
            state.orderMeta['${wRow.order_number}'] = { source: 'WALMART', despatchBy: '', items: [{ sku: 'X210-64GB-GRAY', qty: 2, title: '', img: '' }] };
            render();
            const b = document.querySelector('#rowsBody tr[data-id="${wRow.id}"] .os-btn');
            if (!b) return 'no button';
            b.click(); await new Promise(r => setTimeout(r, 900));
            const v = $('osRef2').value;
            osClose(); delete state.orderMeta['${wRow.order_number}']; render();
            return v; })()`);
          check('order ship: Ship opens the drawer with the customer, the item and Ref 1, and it survives a re-render',
            ui.btn && ui.open && ui.marked && ui.ref && ui.cust && ui.items && ui.saveBtn && ui.survives, ui);
          check('order ship: no declared value unless typed', ui.noValue === true, ui);
          check('order ship: Reference #2 starts as each SKU and its units, in 35 characters, naming how many more do not fit',
            ui.ref2 === 'X133-128GB-GRAY - 1 UNIT' && ui.ref2Two === 'X133-64GB-1 UNIT, X135-64GB-2 UNITS'
              && ui.ref2Many === 'X133-128GB-GRAY-2 UNITS +1 MORE' && ui.ref2Many.length <= 35, ui);
          check('order ship: Reference #2 stays filled on an order the Orders list already has items for', ui.ref2Listed === 'X210-64GB-GRAY - 2 UNITS', ui.ref2Listed);
          check('order ship: a package saved for the item fills in next time', ui.saveOn && ui.savedTag && ui.refilled, ui);
          check('order ship: Esc cancels the open drawer', ui.escClosed === true, ui);
          const x = ui.x || {};
          check('extras: both tick boxes start off, and Walmart protection is offered on a Walmart order',
            x.startOff && x.protShown && x.plain && x.plain.pr === '$8.40' && !/Signature/.test(x.plain.eta), x);
          check('extras: Signature adds Walmart\'s price to each service, a UPS account prices it in, and a service without it cannot be picked',
            x.sig && x.sig.ground.pr === '$14.30' && /Signature \$5\.90/.test(x.sig.ground.eta) && /is-off/.test(x.sig.early.cls) && /No signature on this service/.test(x.sig.early.eta)
              && /Signature included/.test(x.sig.ups.eta) && x.sig.order[x.sig.order.length - 1] === 'wm:UPS_NEXT_DAY_AIR_EARLY' && x.offPick !== 'wm:UPS_NEXT_DAY_AIR_EARLY', x.sig);
          check('extras: Walmart protection shows its quote where Walmart gives one; with no quote the row stays clean and the summary says "+ protection"',
            x.prot && /Protection \$2\.90, covers \$189\.99/.test(x.prot.fedex.eta) && x.prot.fedex.pr === '$19.64' && !/Protection/.test(x.prot.ground.eta) && x.prot.ground.pr === '$14.30'
              && /\$14\.30 \+ protection/.test(x.sumGround) && !/Protection/.test(x.prot.ups.eta) && /\$19\.64$/.test(x.sum), { prot: x.prot, sum: x.sum, sumGround: x.sumGround });
          const bx = ui.bx || {};
          check('boxes: the size is one list ending in Add a new size, which opens three empty boxes and a name; the new size is picked and the Ship tab lists it',
            bx.opts && bx.opts.join('|') === 'Phone box · 8 × 6 × 4|Tablet box · 13 × 10 × 4|2-phone box · 10 × 8 × 5|＋ Add a new size…' && bx.start === 'Phone box · 8 × 6 × 4' && bx.formHidden && bx.rm && bx.dims0 === '8x6x4'
              && bx.open && bx.staysNew && bx.added === 'S25 box · 7 × 4 × 2' && bx.closed && bx.dims === '7x4x2' && bx.shipTab.includes('S25 box · 7 × 4 × 2') && bx.shipTab[bx.shipTab.length - 1] === 'Custom size', bx);
          check('boxes: Cancel and Esc put the size back, a size needs all three dimensions, and one added without a name is listed by its measurements',
            bx.cancel === 'S25 box · 7 × 4 × 2 7x4x2 true' && bx.needsAll && bx.unnamed === '9 × 5 × 3' && bx.esc === '9 × 5 × 3', bx);
          {
            const info = await exec('api.shipInfo()');
            const again = await exec(`api.shipBoxSave({ name: 's25 BOX', length: 7.5, width: 4, height: 2 })`);
            const bad = await exec(`Promise.all([api.shipBoxSave({ name: 'No size', length: 0, width: 4, height: 2 }), api.shipBoxSave({ name: '  ', length: 7, width: 4, height: 2 }), api.shipBoxSave({ name: 'Custom size', length: 7, width: 4, height: 2 })])`);
            const gone = await exec(`(async () => { const r = await api.shipBoxDelete('S25 BOX'); const r2 = await api.shipBoxDelete('9 × 5 × 3'); if (r2.ok) boxListsUpdate(r2.boxes, {}); localStorage.setItem('spBox', '0'); return [r, await api.shipBoxDelete('S25 box'), [...$('spBox').options].map(o => o.textContent), r2]; })()`);
            check('boxes: an added size is kept in Settings, the same name takes a new size, a nameless or sizeless box is refused, and Remove takes it off both lists',
              info.boxes.length === 5 && info.boxes[3].name === 'S25 box' && info.boxes[3].length === 7 && info.boxes[4].name === '9 × 5 × 3' && again.ok && again.replaced && again.boxes.length === 5 && again.boxes[3].length === 7.5
                && bad.every(b => !b.ok) && gone[0].ok && gone[3].ok && gone[3].boxes.length === 3 && !gone[1].ok && !gone[2].some(t => /S25|9 × 5/.test(t)), { info: info.boxes, again, bad, gone });
          }
          check('extras: the label popup says what the label carries, in red when Walmart left one off',
            /Signature required · \$4\.94/.test(x.popup) && /did not add the protection/.test(x.popup) && x.popupBad && x.popupNone === true, x);
          check('order ship: the Order box shows Walmart\'s ordered / ship-by / deliver-by dates, flags late rates and picks the cheapest on time',
            /Deliver by10\/22\/2026/.test(ui.deliver) && /Ordered10\/20\/2026/.test(ui.deliver) && ui.late.includes('wm:UPS_GROUND') && !ui.pickedLate && ui.starOnPicked, ui);
          const lr = await exec(`(async () => {
            state = await api.getState(); render();
            const tr = document.querySelector('#rowsBody tr[data-id="${eRow.id}"]');
            const rp = tr && tr.querySelector('[data-act="lreprint"]'), vd = tr && tr.querySelector('[data-act="lvoid"]');
            const out = { reprint: !!rp, void: !!vd, otherRow: !!document.querySelector('#rowsBody tr[data-id="${wRow.id}"] [data-act="lreprint"]') };
            if (!rp) return out;
            rp.click(); await new Promise(r => setTimeout(r, 600));
            const dlg = $('osLabelDlg');
            out.open = dlg.open; out.title = $('osLabelTitle').textContent;
            out.one = $('osLabelPrev').hidden && $('osLabelNext').hidden && $('osLabelPos').hidden && $('osLabelPrint').textContent === 'Print' && !dlg.classList.contains('is-many');
            out.fmts = [...$('osPrintFmt').querySelectorAll('[data-fmt]')].map(b => b.textContent);
            $('osPrintFmt').querySelector('[data-fmt="letter"]').click();
            out.letterOn = $('osPrintFmt').querySelector('[data-fmt="letter"]').classList.contains('is-on') && localStorage.getItem('osPrintFmt') === 'letter'
              && $('osSheet').classList.contains('is-letter');
            $('osPrintFmt').querySelector('[data-fmt="a4"]').click();
            out.a4On = $('osSheet').classList.contains('is-a4') && localStorage.getItem('osPrintFmt') === 'a4';
            out.printerSel = !!$('osPrinter');
            dlg.close();
            $('osPrintFmt').querySelector('[data-fmt="label"]').click();
            return out; })()`);
          check('order ship: a line with a label made here offers Reprint and Void; Reprint opens the popup with label printer or paper',
            lr.reprint && lr.void && !lr.otherRow && lr.open && lr.title === 'Reprint label' && lr.fmts.join('|') === 'Label 4×6|Letter|A4' && lr.letterOn && lr.a4On && lr.printerSel && lr.one, lr);
          const many = await exec(`(async () => {
            sp.logDays = 30; await spLoadLog();
            const boxes = [...document.querySelectorAll('#spLogBody [data-sel]')].slice(0, 2);
            boxes.forEach(b => { b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); });
            const out = { n: boxes.length, btn: !$('spPrintSel').hidden && $('spPrintSel').textContent === 'Print selected · 2' };
            $('spPrintSel').click(); await new Promise(r => setTimeout(r, 600));
            out.open = $('osLabelDlg').open; out.title = $('osLabelTitle').textContent; out.ids = $('osLabelDlg').dataset.ids.split(',').length;
            // the labels can be turned through; one not seen yet is read when it is turned to
            out.p1 = { pos: $('osLabelPos').textContent, trk: $('osLabelTrk').textContent, prev: $('osLabelPrev').disabled, next: $('osLabelNext').disabled };
            $('osLabelNext').click(); await new Promise(r => setTimeout(r, 400));
            out.p2 = { pos: $('osLabelPos').textContent, trk: $('osLabelTrk').textContent, prev: $('osLabelPrev').disabled, next: $('osLabelNext').disabled };
            out.pbtn = $('osLabelPrint').textContent;
            $('osLabelDlg').close();
            out.none = await api.shipPrintMany([987654], {});
            return out; })()`);
          check('ship: tick labels in the list and Print selected prints them together (unknown labels refused)',
            many.n === 2 && many.btn && many.open && many.title === 'Print 2 labels' && many.ids === 2 && many.none.ok === false, many);
          // (the stand-in carrier gives every label here the same tracking, so the reference tells them apart)
          check('ship: the print popup turns through the selected labels with its arrows, each with its own reference and tracking',
            /^1 of 2 · \S/.test(many.p1.pos) && many.p1.prev && !many.p1.next && /^2 of 2 · \S/.test(many.p2.pos) && !many.p2.prev && many.p2.next
            && !!many.p1.trk && !!many.p2.trk && many.p1.pos.split(' · ')[1] !== many.p2.pos.split(' · ')[1] && many.pbtn === 'Print all 2', many);
          r = await exec(`api.orderShipPrep(${wRow.id})`);
          check('order ship: the saved package is keyed by the item', r.ok && r.key === 'X133-128GB-GRAY' && r.saved && r.saved.weight === 1.3, r);

          // A label already made for the PO# in the Ship tab (owner
          // 2026-11-12): the Orders line offers its tracking, the drawer asks
          // before a second label is bought, Use buys nothing
          {
            const tPo = '21-99001-55501';
            const tRow = db.createRow({ channel: 'ebay', orderNumber: tPo, origin: '' });
            const oRow = db.createRow({ channel: 'ebay', orderNumber: '21-99001-55502', origin: '' });
            let st = await exec('api.getState()');
            check('tab label: nothing offered while the Ship tab has no label for the PO#', st.tabLabels && !st.tabLabels[tRow.id], st.tabLabels);
            const tRet = await exec(`api.shipCreate(${JSON.stringify({ accountId: 'b', serviceCode: '03', kind: 'return', party: cust, pkg: { weight: 1.1 }, value: 0, reference: tPo, fromPo: true, source: 'EBAY' })})`);
            st = await exec('api.getState()');
            check('tab label: a return label for the PO# is never offered', tRet.ok && !st.tabLabels[tRow.id], st.tabLabels);
            const tMade = await exec(`api.shipCreate(${JSON.stringify({ accountId: 'b', serviceCode: '03', serviceName: 'UPS Ground', kind: 'ship', party: cust, pkg: { weight: 1.1, length: 9, width: 6, height: 3 }, value: 0, reference: tPo, fromPo: true, source: 'EBAY', price: 9.1 })})`);
            st = await exec('api.getState()');
            const off = st.tabLabels[tRow.id];
            check('tab label: a ship-to-customer label made in the Ship tab is offered to the line with its PO#',
              tMade.ok && off && off.id === tMade.label.id && off.tracking === tMade.label.tracking && off.account === 'Company Two' && !st.tabLabels[oRow.id], { off, made: tMade.ok ? tMade.label : tMade });
            r = await exec(`api.orderShipUseLabel(${tRow.id}, ${tRet.label.id})`);
            check('tab label: a return label cannot be put on an order', !r.ok && /ship-to-customer/.test(r.error), r);
            r = await exec(`api.orderShipUseLabel(${oRow.id}, ${tMade.label.id})`);
            check('tab label: a label for another PO# is refused', !r.ok && /different PO#/.test(r.error) && db.getRow(oRow.id).tracking === '', r);
            await exec(`(async () => { showPage('capture'); setCapHist(false); state = await api.getState(); render(); })()`);
            await sleep(400);
            const tUi = await exec(`(async () => {
              const tr = document.querySelector('#rowsBody tr[data-id="${tRow.id}"]');
              const chip = tr && tr.querySelector('.os-made');
              const out = { chip: !!chip, chipText: chip ? chip.textContent : '', otherChip: !!document.querySelector('#rowsBody tr[data-id="${oRow.id}"] .os-made'), shipBtn: !!(tr && tr.querySelector('.os-btn')) };
              tr.querySelector('.os-btn').click(); await new Promise(r => setTimeout(r, 900));
              out.notice = !$('osHave').hidden && /already made a label/.test($('osHave').textContent) && $('osHave').textContent.includes(${JSON.stringify('1ZE2E0000000000001')});
              out.buy = $('osCreate').textContent; out.buyStepsBack = $('osCreate').classList.contains('btn-secondary') && !$('osCreate').classList.contains('btn-primary');
              osClose();
              document.querySelector('#rowsBody tr[data-id="${oRow.id}"] .os-btn').click(); await new Promise(r => setTimeout(r, 900));
              out.plain = $('osHave').hidden && $('osHaveOr').hidden && $('osCreate').textContent === 'Create label' && $('osCreate').classList.contains('btn-primary');
              osClose();
              return out; })()`);
            check('tab label: the Orders line shows the chip with Use, only on the line whose PO# has the label',
              tUi.chip && /Label made in Ship tab/.test(tUi.chipText) && /Use/.test(tUi.chipText) && tUi.shipBtn && !tUi.otherChip, tUi);
            check('tab label: the Ship drawer asks first, and buying becomes "Create a second label"',
              tUi.notice && tUi.buy === 'Create a second label' && tUi.buyStepsBack && tUi.plain, tUi);
            const bought = upsSeen.filter(x => x.url.endsWith('/ship')).length;
            await exec(`document.querySelector('#rowsBody tr[data-id="${tRow.id}"] .os-made button').click()`);
            await sleep(600);
            st = await exec('api.getState()');
            const tNow = db.getRow(tRow.id);
            check('tab label: Use puts the tracking on the order, buys nothing, and the label becomes the line\'s',
              tNow.tracking === tMade.label.tracking && tNow.status !== 'synced' && upsSeen.filter(x => x.url.endsWith('/ship')).length === bought
                && db.shipLabelGet(tMade.label.id).row_id === tRow.id && !st.tabLabels[tRow.id] && st.rowLabels[tRow.id] && st.rowLabels[tRow.id].id === tMade.label.id,
              { tNow, tabLabels: st.tabLabels, rowLabel: st.rowLabels[tRow.id] });
            r = await exec(`api.orderShipUseLabel(${tRow.id}, ${tMade.label.id})`);
            check('tab label: a line that has tracking cannot take a label again', !r.ok && /already has tracking/.test(r.error), r);
            r = await exec(`api.shipVoid(${tMade.label.id})`);
            check('tab label: voiding the used label takes the tracking back off the order', r.ok && db.getRow(tRow.id).tracking === '', r);
            await exec(`api.shipVoid(${tRet.label.id})`);
            db.deleteRow(tRow.id); db.deleteRow(oRow.id);
          }

          // The shared label record (owner 2026-11-14): a label or tracking
          // another computer has for the PO# shows on the Orders line, both
          // buy paths refuse a second label without a deliberate yes, Use
          // buys nothing, and this computer's labels reach the shared folder
          {
            const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dws-share-'));
            await exec(`api.setConfig({ returnsSync: { folder: ${JSON.stringify(dir)}, station: 'E2E-HERE' } })`);
            await sleep(400);
            const sPo = 'PO-211-90000000000000001';
            const cPo = 'PO-211-90000000000000002';
            const sRow = db.createRow({ channel: 'temu', orderNumber: sPo, origin: '' });
            const cRow = db.createRow({ channel: 'temu', orderNumber: cPo, origin: '' });
            const qRow = db.createRow({ channel: 'temu', orderNumber: 'PO-211-90000000000000003', origin: '' });
            // what another computer's app writes for a label it made
            const farLabel = (station, id, over = {}) => fs.appendFileSync(path.join(dir, `shiplabels-${station}.jsonl`), JSON.stringify({
              op: 'put', id, ts: Date.now(), row: {
                created_at: new Date().toISOString(), day: db.localDay(), kind: 'ship', reference: sPo, from_po: 1, source: 'TEMU',
                account_id: 'a', account_name: 'Digital World Shop', service_code: '03', service_name: 'UPS Ground', tracking: '1ZFAR0000000000017',
                carrier: 'UPS', cost: 9.5, value: 0, weight: 1.2, dims: '9x6x3', party_name: 'Maria Delgado', test: 0, voided_at: '', row_id: 0, part: '', ...over,
              },
            }) + '\n');
            const shipCount = () => upsSeen.filter(x => x.url.endsWith('/ship')).length;
            const buyRow = (rowId, more = {}) => exec(`api.orderShipCreate(${JSON.stringify({ rowId, via: 'b', code: '03', name: 'UPS Ground', price: 9.1, party: cust, pkg: { weight: 1.1 }, value: 0, ...more })})`);
            const buyTab = (more = {}) => exec(`api.shipCreate(${JSON.stringify({ accountId: 'b', serviceCode: '03', serviceName: 'UPS Ground', kind: 'ship', party: cust, pkg: { weight: 1.1 }, value: 0, reference: sPo, fromPo: true, source: 'TEMU', price: 9.1, ...more })})`);

            let list = await exec('api.shipList(0)');
            let st = await exec('api.getState()');
            check('shared labels: nothing is offered before another computer has a label', list.shared === true && list.station === 'E2E-HERE' && !st.tabLabels[sRow.id], { shared: list.shared, tab: st.tabLabels });

            farLabel('OFFICE-PC', 7);
            list = await exec('api.shipList(0)'); // loading the table reads the folder now
            st = await exec('api.getState()');
            const off = st.tabLabels[sRow.id];
            check('shared labels: a label another computer made is offered to the line with its PO#, and only that line',
              off && off.station === 'OFFICE-PC' && off.kind === 'label' && off.tracking === '1ZFAR0000000000017' && !st.tabLabels[cRow.id] && !st.tabLabels[qRow.id], st.tabLabels);
            const farRow = list.labels.find(l => l.remote);
            check('shared labels: the Labels table lists it with its computer, marked as made elsewhere',
              farRow && farRow.station === 'OFFICE-PC' && farRow.id === 'OFFICE-PC:7' && farRow.tracking === '1ZFAR0000000000017' && list.labels.filter(l => !l.remote).every(l => l.station === 'E2E-HERE'), farRow);

            let before = shipCount();
            r = await buyRow(sRow.id);
            check('shared labels: the Orders line refuses a second label without a deliberate yes, and buys nothing',
              !r.ok && r.duplicate === true && r.have && r.have.station === 'OFFICE-PC' && /OFFICE-PC/.test(r.error) && shipCount() === before && db.getRow(sRow.id).tracking === '', r);
            r = await buyTab();
            check('shared labels: the Ship tab refuses a second label for the PO# the same way',
              !r.ok && r.duplicate === true && Array.isArray(r.have) && r.have[0].station === 'OFFICE-PC' && shipCount() === before, r);
            r = await buyTab({ kind: 'return' });
            check('shared labels: a return label for the PO# is never held back', r.ok && r.label.kind === 'return', r);
            if (r.ok) await exec(`api.shipVoid(${r.label.id})`);

            await exec(`(async () => { showPage('capture'); setCapHist(false); state = await api.getState(); render(); })()`);
            await sleep(400);
            before = shipCount();
            const sUi = await exec(`(async () => {
              const tr = document.querySelector('#rowsBody tr[data-id="${sRow.id}"]');
              const chip = tr && tr.querySelector('.os-made');
              const out = { chipText: chip ? chip.textContent : '', far: !!(chip && chip.classList.contains('is-far')), plainRow: !document.querySelector('#rowsBody tr[data-id="${qRow.id}"] .os-made') };
              tr.querySelector('.os-btn').click(); await new Promise(r => setTimeout(r, 900));
              out.notice = !$('osHave').hidden && /made on OFFICE-PC/.test($('osHave').textContent) && $('osHave').textContent.includes('1ZFAR0000000000017');
              out.noReprint = !$('osHavePrint') && /Reprint it on OFFICE-PC/.test($('osHave').textContent);
              out.buy = $('osCreate').textContent;
              // rates are not needed to prove the confirm: ask the way the button does
              const asked = osConfirmSecond(os.have, os.po);
              await new Promise(r => setTimeout(r, 200));
              out.dlg = $('rcConfirmDlg').open; out.dlgTitle = $('rcConfirmTitle').textContent; out.dlgBody = $('rcConfirmBody').textContent; out.dlgOk = $('rcConfirmOk').textContent;
              $('rcConfirmCancel').click();
              out.answer = await asked;
              osClose();
              return out; })()`);
            check('shared labels: the Orders line says which computer made the label, with Use',
              /OFFICE-PC label/.test(sUi.chipText) && /Use/.test(sUi.chipText) && sUi.far && sUi.plainRow, sUi);
            check('shared labels: the Ship drawer names the computer, sends Reprint there, and buying becomes "Create a second label"',
              sUi.notice && sUi.noReprint && sUi.buy === 'Create a second label', sUi);
            check('shared labels: a second label asks first, naming the label and the computer; Cancel buys nothing',
              sUi.dlg && sUi.dlgTitle === 'Create a second label?' && /made on OFFICE-PC/.test(sUi.dlgBody) && sUi.dlgBody.includes('1ZFAR0000000000017') && sUi.dlgBody.includes(sPo)
                && sUi.dlgOk === 'Create a second label' && sUi.answer === false && shipCount() === before, sUi);

            await exec(`document.querySelector('#rowsBody tr[data-id="${sRow.id}"] .os-made button').click()`);
            await sleep(600);
            st = await exec('api.getState()');
            check('shared labels: Use puts the other computer\'s tracking on the order and buys nothing',
              db.getRow(sRow.id).tracking === '1ZFAR0000000000017' && db.getRow(sRow.id).carrier === 'UPS' && db.getRow(sRow.id).status !== 'synced' && shipCount() === before && !st.tabLabels[sRow.id],
              { row: db.getRow(sRow.id), tab: st.tabLabels });

            // tracking another computer typed onto the same order counts too
            fs.appendFileSync(path.join(dir, 'captures-OFFICE-PC.jsonl'), JSON.stringify({
              op: 'put', id: 31, ts: Date.now(), row: { order_number: cPo, lw_order_id: '', channel: 'temu', items: [], tracking: '1ZFARCAP0000000029', carrier: 'UPS', notes: '', status: 'captured', created_at: new Date().toISOString(), synced_at: '', day: db.localDay() },
            }) + '\n');
            await exec('api.shipList(0)');
            st = await exec('api.getState()');
            const cOff = st.tabLabels[cRow.id];
            check('shared labels: tracking another computer put on the order is offered as well',
              cOff && cOff.station === 'OFFICE-PC' && cOff.kind === 'tracking' && cOff.tracking === '1ZFARCAP0000000029', st.tabLabels);
            r = await exec(`api.orderShipUseShared(${cRow.id}, 'OFFICE-PC', '1ZNOTTHERE000000001')`);
            check('shared labels: tracking that is not on the shared record for the PO# is refused', !r.ok && db.getRow(cRow.id).tracking === '', r);
            r = await exec(`api.orderShipUseShared(${qRow.id}, 'OFFICE-PC', '1ZFARCAP0000000029')`);
            check('shared labels: another order cannot take it', !r.ok && db.getRow(qRow.id).tracking === '', r);

            // a second live label for the same PO#, from a third computer: a duplicate
            db.setTracking(sRow.id, '', '');
            farLabel('STOCK-PC', 3, { tracking: '1ZFAR0000000000025', account_id: 'b', account_name: 'Company Two' });
            list = await exec('api.shipList(30)');
            check('shared labels: a PO# with two live labels is counted as a duplicate, across computers', list.dups && list.dups[sPo] === 2 && Object.keys(list.dups).length === 1, list.dups);
            const lUi = await exec(`(async () => {
              showPage('ship'); await new Promise(r => setTimeout(r, 500));
              sp.logDays = 30; sp.logKind = ''; await spLoadLog();
              const far = [...document.querySelectorAll('#spLogBody tr.is-far')];
              const mine = [...document.querySelectorAll('#spLogBody tr:not(.is-far)')];
              const out = { pcTh: !$('spLogPcTh').hidden, far: far.length, farPc: far.map(t => t.querySelector('td.pc').textContent).sort().join('|'),
                farNoActs: far.every(t => !t.querySelector('[data-sel]') && !t.querySelector('[data-act]') && /on (OFFICE|STOCK)-PC/.test(t.lastElementChild.title)),
                tableW: Math.round(document.querySelector('.sp-table').getBoundingClientRect().width), cardW: document.querySelector('.sp-table').parentElement.clientWidth, winW: innerWidth,
                minePc: mine.length > 0 && mine.every(t => t.querySelector('td.pc').textContent === 'E2E-HERE') && mine.some(t => t.querySelector('[data-act="print"]')),
                badges: [...document.querySelectorAll('#spLogBody .sp-dup')].map(b => b.textContent).join('|'),
                sum: $('spLogSum').textContent };
              const chip = $('spLogKind').querySelector('[data-k="dup"]');
              out.chip = !chip.hidden && chip.textContent;
              chip.click(); await new Promise(r => setTimeout(r, 300));
              out.dupRows = [...document.querySelectorAll('#spLogBody tr')].map(t => t.querySelector('td.pc').textContent).join('|');
              $('spLogKind').querySelector('[data-k=""]').click();
              // the same rows as they were drawn before the Computer column existed
              const keep = { shared: sp.shared, dups: sp.dups };
              sp.shared = false; sp.dups = {}; spRenderLog();
              out.plainW = Math.round(document.querySelector('.sp-table').getBoundingClientRect().width);
              sp.shared = keep.shared; sp.dups = keep.dups; spRenderLog();
              return out; })()`);
            check('shared labels: the Labels table has a Computer column; another computer\'s label has no Reprint, Void or tick box',
              lUi.pcTh && lUi.far === 2 && lUi.farPc === 'OFFICE-PC|STOCK-PC' && lUi.farNoActs && lUi.minePc && /every computer/.test(lUi.sum), lUi);
            check('shared labels: the Computer column and the badges do not make the table wider than it was', lUi.tableW <= Math.max(lUi.cardW, lUi.plainW) + 1, { tableW: lUi.tableW, cardW: lUi.cardW, plainW: lUi.plainW, winW: lUi.winW });
            check('shared labels: both labels of the PO# wear "2 labels", and Duplicates shows just them',
              lUi.badges === '2 labels|2 labels' && lUi.chip === 'Duplicates · 1' && lUi.dupRows.split('|').sort().join('|') === 'OFFICE-PC|STOCK-PC', lUi);

            // the Ship tab's own notice
            const hUi = await exec(`(async () => {
              spReset();
              $('spPo').value = ${JSON.stringify(sPo)}; sp.poKey = ${JSON.stringify(sPo)};
              sp.order = { source: 'TEMU', total: 99, status: 'open', items: [{ sku: 'X133-128GB-GRAY', quantity: 1 }], party: ${JSON.stringify(cust)} };
              sp.party = { ...sp.order.party };
              const res = await api.shipList(30);
              sp.have = { ref: ${JSON.stringify(sPo)}, list: [
                { station: 'OFFICE-PC', kind: 'label', id: 7, tracking: '1ZFAR0000000000017', service: 'UPS Ground', account: 'Digital World Shop', cost: 9.5, at: new Date().toISOString() },
                { station: 'STOCK-PC', kind: 'label', id: 3, tracking: '1ZFAR0000000000025', service: 'UPS Ground', account: 'Company Two', cost: 9.5, at: new Date().toISOString() }] };
              spRenderAll();
              const out = { shown: !$('spHave').hidden, text: $('spHave').textContent };
              sp.kind = 'return'; spRenderAll();
              out.returnHidden = $('spHave').hidden;
              sp.kind = 'ship'; sp.order.status = 'processed'; sp.order.tracking = '1ZLW00000000000001'; sp.order.processedOn = '2026-11-13'; sp.have = null; spRenderAll();
              out.lw = !$('spHave').hidden && $('spHave').textContent;
              spReset();
              out.cleared = $('spHave').hidden;
              return out; })()`);
            check('shared labels: the Ship tab lists every label the PO# has, by computer; a return label shows no notice',
              hUi.shown && /already has 2 labels/.test(hUi.text) && /OFFICE-PC/.test(hUi.text) && /STOCK-PC/.test(hUi.text) && hUi.text.includes('1ZFAR0000000000025') && hUi.returnHidden && hUi.cleared, hUi);
            check('shared labels: an order Linnworks already processed is flagged before a label is made',
              /already shows this order as shipped/.test(hUi.lw || '') && /1ZLW00000000000001/.test(hUi.lw || ''), hUi);

            // voided on the computer that made it: it stops counting everywhere
            await sleep(5);
            farLabel('OFFICE-PC', 7, { voided_at: new Date().toISOString() });
            farLabel('STOCK-PC', 3, { voided_at: new Date().toISOString() });
            list = await exec('api.shipList(30)');
            st = await exec('api.getState()');
            check('shared labels: a label voided on its own computer stops counting', !st.tabLabels[sRow.id] && !list.dups[sPo] && list.labels.filter(l => l.remote && l.voided_at).length === 2, { tab: st.tabLabels, dups: list.dups });
            r = await exec(`api.orderShipUseShared(${sRow.id}, 'OFFICE-PC', '1ZFAR0000000000017')`);
            check('shared labels: a voided label cannot be put on an order', !r.ok && db.getRow(sRow.id).tracking === '', r);

            // this computer's own labels and tracking reach the folder
            before = shipCount();
            r = await buyRow(sRow.id);
            const mineFile = path.join(dir, 'shiplabels-E2E-HERE.jsonl');
            const readMine = () => { try { return fs.readFileSync(mineFile, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { return []; } };
            await sleep(3800);
            let pubd = readMine().filter(e => e.row && e.row.reference === sPo && e.row.kind === 'ship');
            const capd = (() => { try { return fs.readFileSync(path.join(dir, 'captures-E2E-HERE.jsonl'), 'utf8'); } catch { return ''; } })();
            check('shared labels: with nothing live for the PO# the line buys as usual, and the label is published within seconds, without its image',
              r.ok && shipCount() === before + 1 && pubd.length === 1 && pubd[0].op === 'put' && pubd[0].id === r.label.id && pubd[0].row.tracking === r.label.tracking
                && pubd[0].row.row_id === sRow.id && pubd[0].row.voided_at === '' && pubd[0].row.label_gif === undefined && !JSON.stringify(pubd[0]).includes('R0lGOD'),
              { ok: r.ok, pubd });
            check('shared labels: the tracking on the order is published with the captures at the same time', r.ok && capd.includes(r.label.tracking), capd.slice(-300));
            // the label made here now holds back a second one made in the Ship tab
            const again = await buyTab();
            check('shared labels: a label made on this computer for an order line holds back a Ship-tab label for the same PO#',
              !again.ok && again.duplicate === true && again.have[0].station === '' && again.have[0].tracking === r.label.tracking && shipCount() === before + 1, again);
            const forced = await buyTab({ second: true });
            check('shared labels: a deliberate second label goes through', forced.ok && shipCount() === before + 2, forced);
            list = await exec('api.shipList(30)');
            check('shared labels: two labels made here for one PO# count as a duplicate too', list.dups[sPo] === 2, list.dups);
            if (forced.ok) await exec(`api.shipVoid(${forced.label.id})`);
            if (r.ok) await exec(`api.shipVoid(${r.label.id})`);
            await sleep(3800);
            pubd = readMine().filter(e => e.row && e.row.reference === sPo && e.row.kind === 'ship');
            const lastOf = (id) => pubd.filter(e => e.id === id).pop();
            check('shared labels: voiding a label here publishes the void, so it stops counting on the other computers',
              r.ok && lastOf(r.label.id) && !!lastOf(r.label.id).row.voided_at && forced.ok && !!lastOf(forced.label.id).row.voided_at && db.getRow(sRow.id).tracking === '', pubd.slice(-3));

            // sync off again: only this computer's labels, no Computer column
            await exec(`api.setConfig({ returnsSync: { folder: '', station: '' } })`);
            await sleep(300);
            list = await exec('api.shipList(30)');
            st = await exec('api.getState()');
            check('shared labels: with the shared folder off the table is this computer\'s own again',
              list.shared === false && list.labels.every(l => !l.remote) && !st.tabLabels[cRow.id], { shared: list.shared, far: list.labels.filter(l => l.remote).length });
            db.deleteRow(sRow.id); db.deleteRow(cRow.id); db.deleteRow(qRow.id);
            try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* temp */ }
          }

          // Ship tab: a created label finishes the form (owner 2026-11-12)
          {
            const fin = await exec(`(async () => {
              showPage('ship'); await new Promise(r => setTimeout(r, 500));
              spReset();
              $('spPo').value = '108829451230774'; $('spWt').value = '1.1'; $('spVal').value = '189.99'; $('spRef2').value = 'OLD-REF2';
              sp.poKey = '108829451230774'; sp.order = { source: 'WALMART', total: 189.99, items: [{ sku: 'X133-128GB-GRAY', quantity: 1 }], party: ${JSON.stringify(cust)} };
              sp.party = { ...sp.order.party };
              sp.done = { label: { id: 1, tracking: '1ZE2E0000000000001', reference: '108829451230774', kind: 'ship' }, gif: '', size: null };
              spRenderAll();
              const secs = [...document.querySelectorAll('#spForm > .sp-sec')];
              const out = { bar: !$('spDoneBar').hidden && /Label created for/.test($('spDoneBar').textContent) && $('spDoneBar').textContent.includes('108829451230774'),
                newBtn: !!$('spBarNew'), locked: $('spForm').classList.contains('is-done') && secs.length > 0 && secs.every(x => x.inert), noOldBtn: !$('spAgain'), print: !!$('spDonePrint') };
              // Keep these details: the form unlocks exactly as it stands
              $('spBarKeep').click();
              out.kept = !sp.done && $('spDoneBar').hidden && !secs.some(x => x.inert) && $('spWt').value === '1.1' && $('spRef2').value === 'OLD-REF2' && $('spPo').value === '108829451230774';
              // finished again, then the first key typed starts a clean label
              sp.done = { label: { id: 1, tracking: '1ZE2E0000000000001', reference: '108829451230774', kind: 'ship' }, gif: '', size: null };
              spRenderAll(); document.activeElement && document.activeElement.blur();
              document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
              out.spaceIgnored = !!sp.done;
              document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
              out.typed = !sp.done && $('spDoneBar').hidden && !$('spForm').classList.contains('is-done') && document.activeElement === $('spPo')
                && $('spPo').value === '' && $('spWt').value === '' && $('spVal').value === '' && $('spRef2').value === '' && !sp.order;
              // and the button does the same
              sp.done = { label: { id: 1, tracking: '1ZE2E0000000000001', reference: '', kind: 'ship' }, gif: '', size: null };
              $('spWt').value = '2.2'; spRenderAll();
              $('spBarNew').click();
              out.button = !sp.done && $('spWt').value === '' && $('spDoneBar').hidden;
              return out; })()`);
            check('ship: a created label finishes the form (bar with New label, old details locked, New label only on the bar)',
              fin.bar && fin.newBtn && fin.locked && fin.noOldBtn && fin.print, fin);
            check('ship: Keep these details unlocks the form as it stands', fin.kept, fin);
            check('ship: New label, or the first key typed, starts a clean label (weight, value, references cleared; Space left alone)',
              fin.spaceIgnored && fin.typed && fin.button, fin);
          }

          // Stock opens highest stock first, every visit (owner 2026-11-12)
          {
            const lv = (n) => [{ locationId: 'L1', stockLevel: n, inOrders: 0, due: 0, minimumLevel: 0, available: n }];
            const seed = { ok: true, locationId: 'L1', locationName: 'Warehouse', items: [
              { stockItemId: 's1', sku: 'A15-64GB-BLK', title: 'A', barcode: '', category: '', image: '', levels: lv(12) },
              { stockItemId: 's2', sku: 'X230-128GB-GRAY', title: 'B', barcode: '', category: '', image: '', levels: lv(754) },
              { stockItemId: 's3', sku: 'X133-64GB-GRAY', title: 'C', barcode: '', category: '', image: '', levels: lv(852) },
              { stockItemId: 's4', sku: 'OPEN-BOX-X133-64GB-GRAY', title: 'D', barcode: '', category: '', image: '', levels: lv(900) },
            ] };
            const so = await exec(`(async () => {
              const order = () => [...document.querySelectorAll('#stockList tbody tr .cell-level .stock-num-btn')].map(b => b.dataset.sku).join(',');
              const out = { fresh: JSON.stringify(stockSortDefault()) };
              showPage('capture'); showPage('stock'); await new Promise(r => setTimeout(r, 400));
              stockUnlistedActive = false; stockDsActive = false; stockWfsActive = false; stockLowActive = false; stockActiveView = null; $('stockSearch').value = '';
              stockSeed(${JSON.stringify(seed)});
              out.opens = order(); out.sort = JSON.stringify(stockSort);
              out.arrow = /In stock ▾/.test(document.querySelector('#stockList th[data-sort="stockLevel"]').textContent);
              // a header click sorts for a look, and the next visit opens highest-first again
              stockSort = { key: 'sku', dir: 1 }; renderStock(); out.bySku = order();
              showPage('capture'); showPage('stock'); await new Promise(r => setTimeout(r, 400));
              stockSeed(${JSON.stringify(seed)});
              out.again = order(); out.sortAgain = JSON.stringify(stockSort);
              showPage('capture');
              return out; })()`);
            const want = 'X133-64GB-GRAY,X230-128GB-GRAY,A15-64GB-BLK,OPEN-BOX-X133-64GB-GRAY';
            check('stock: the tab opens highest stock first (New stays above Open Box), with the In stock arrow',
              so.fresh === '{"key":"stockLevel","dir":-1}' && so.opens === want && so.sort === so.fresh && so.arrow, so);
            check('stock: a header sort lasts the visit only; the next visit opens highest stock first again',
              so.bySku === 'A15-64GB-BLK,X133-64GB-GRAY,X230-128GB-GRAY,OPEN-BOX-X133-64GB-GRAY' && so.again === want && so.sortAgain === so.fresh, so);
          }
          // the search, the view and the scroll survive a trip to another page
          // (owner 2026-12-12: "whenever I paste a SKU in the stock tab and
          // then i switch, it always resets it"); a click-through still sets its own
          {
            const items = [];
            for (let i = 0; i < 120; i++) items.push({ stockItemId: 'k' + i, sku: 'X135-' + (100 + i) + 'GB-GRAY', title: 'T', barcode: '', category: '', image: '',
              levels: [{ locationId: 'L1', stockLevel: 500 - i, inOrders: 0, due: 0, minimumLevel: 0, available: 500 - i }] });
            const seed = { ok: true, locationId: 'L1', locationName: 'Warehouse', items };
            const kp = await exec(`(async () => {
              const wait = (ms) => new Promise(r => setTimeout(r, ms));
              const out = {};
              showPage('stock'); await wait(400);
              stockUnlistedActive = false; stockDsActive = false; stockWfsActive = false; stockLowActive = false; stockActiveView = null;
              stockSeed(${JSON.stringify(seed)});
              const box = $('stockSearch');
              box.value = 'X135'; box.dispatchEvent(new Event('input'));
              $('stockList').scrollTop = 900; out.before = $('stockList').scrollTop;
              showPage('capture'); await wait(300); showPage('stock'); await wait(500);
              stockSeed(${JSON.stringify(seed)});
              out.search = box.value; out.clearShown = !$('stockSearchClear').hidden; out.after = $('stockList').scrollTop;
              ovOpenStock('X135-105GB-GRAY'); await wait(500);
              out.click = box.value; out.clickTop = $('stockList').scrollTop;
              box.value = ''; box.dispatchEvent(new Event('input'));
              showPage('capture');
              return out; })()`);
            const fe = await exec(`(() => {
              const keep = { d: pr.data, q: pr.q, r: pr.rules, c: pr.chip };
              try {
                pr.rules = []; pr.chip = 'all';
                pr.data = { ...(keep.d || {}), rows: ['S26-FE-128GB-BLACK', 'S25-GRAY', 'X135-64GB-GRAY'].map(sku => ({ sku, wm: [], ebay: null, temu: null })) };
                const find = (q) => { pr.q = q; return prShown().map(r => r.sku).join(); };
                return ['s26 fe', 's26-fe', 's26fe', 'S26FE128', 'fe s26', '5g', 'x135 gray', ''].map(find).concat([skuMatch('S26-FE-128GB', 's26fe'), skuMatch('S26-FE-128GB', 's26-128'), skuMatch('S25-GRAY', '5g')].join());
              } finally { pr.data = keep.d; pr.q = keep.q; pr.rules = keep.r; pr.chip = keep.c; }
            })()`);
            const S26 = 'S26-FE-128GB-BLACK';
            check('search: a SKU is found with spaces, dashes or nothing between its parts',
              fe.slice(0, 5).every(x => x === S26) && fe[5] === '' && fe[6] === 'X135-64GB-GRAY' && fe[7].split(',').length === 3 && fe[8] === 'true,true,false', fe);
            check('stock: the search box keeps a pasted SKU when you switch pages and come back', kp.search === 'X135' && kp.clearShown, kp);
            check('stock: the sheet comes back scrolled where it was left', kp.before > 0 && Math.abs(kp.after - kp.before) < 2, kp);
            check('stock: a click-through from another page still sets its own search, from the top', kp.click === 'X135-105GB-GRAY' && kp.clickTop === 0, kp);
          }
          if (process.env.CAPTURE_E2E_SHOT) {
            win.setSize(1360, 900);
            await exec(`(async () => { const b = document.querySelector('#rowsBody tr[data-id="${wRow.id}"] .os-btn'); b.click(); await new Promise(r => setTimeout(r, 700));
              const w = document.getElementById('osWt'); w.value = '1.1'; w.dispatchEvent(new Event('input')); })()`);
            await sleep(2200);
            fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-order-ship.png'), (await win.webContents.capturePage()).toPNG());
            await exec(`document.getElementById('osCreate').click()`);
            await sleep(1800);
            fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-order-ship-label.png'), (await win.webContents.capturePage()).toPNG());
            await exec(`document.getElementById('osLabelDlg').close()`);
            await sleep(400);
            fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-order-ship-done.png'), (await win.webContents.capturePage()).toPNG());
          }
          // Buy many labels at once (owner 2026-12-07): tick orders, one
          // button, one pop-up where Box, Service and Add-ons are a dropdown
          // on every line. Bought from the fake carriers only.
          {
            const prevFind = lwMod.LinnworksClient.prototype.findOrderForLabel;
            lwMod.LinnworksClient.prototype.findOrderForLabel = async (ref) => ({ reference: ref, source: 'WALMART', status: 'open', total: 189.99,
              items: /^NB-/.test(ref) ? [{ sku: 'BULKNEW-64GB-BLK', quantity: 2 }] : [{ sku: 'X133-128GB-GRAY', quantity: 1 }],
              party: { ...cust, phone: '', email: '', country: 'United States' } });
            fake.bulk = { n: 0, fail: '' };
            const [w0, h0] = win.getContentSize();
            const shot = async (name) => {
              if (!process.env.CAPTURE_E2E_SHOT) return;
              await sleep(450);
              fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, `-bulk-${name}.png`), (await win.webContents.capturePage()).toPNG());
            };
            try {
              win.setContentSize(1360, 900);
              await exec(`api.orderShipSavePkg('X133-128GB-GRAY', ${JSON.stringify({ box: 'custom', weight: 1.1, length: 8, width: 6, height: 4 })})`);
              const mk = (channel, orderNumber) => db.createRow({ channel, orderNumber, origin: '' });
              const b1 = mk('walmart', '208829451230001');
              const b2 = mk('walmart', '208829451230002');
              const b3 = mk('ebay', '31-13542-00003');
              const n1 = mk('ebay', 'NB-31-00004');
              const n2 = mk('ebay', 'NB-31-00005');
              const ids = [b1, b2, b3, n1, n2].map(r => r.id);
              await exec(`(async () => { if ($('osLabelDlg').open) $('osLabelDlg').close(); if (os) osClose(); showPage('capture'); channelFilter = 'all'; await refresh(); })()`);
              await sleep(300);
              const ck = `((id) => document.querySelector('#rowsBody tr[data-id="' + id + '"] [data-bl-tick]'))`;
              const ln = `((id) => bl.lines.find(L => L.rowId === id))`;
              const cell = (id, k) => `document.querySelector('#blBody tr[data-row="${id}"] [data-bl="${k}"]')`;
              // every line read and rated, nothing on its way
              const settle = async () => { for (let i = 0; i < 100; i++) { if (await exec(`!!bl && !bl.buying && !bl.lines.some(blBusy)`)) return true; await sleep(150); } return false; };
              let t = await exec(`(() => { const ck = ${ck};
                const tracked = state.rows.filter(r => r.tracking);
                const out = { col: $('rowsTable').classList.contains('has-tick'), mine: ${JSON.stringify(ids)}.every(id => !!ck(id)), tracked: tracked.length, trackedTick: tracked.some(r => !!ck(r.id)), bar: $('blBar').hidden };
                // no column of squares: the number is the tick box, and until one is ticked the list shows numbers
                const cellOf = (id) => document.querySelector('#rowsBody tr[data-id="' + id + '"] td.cell-gutter');
                out.nums = !document.querySelector('#rowsTable .cell-tick, #rowsTable .th-tick') && !$('rowsTable').classList.contains('is-picking')
                  && ${JSON.stringify(ids)}.every(id => cellOf(id).classList.contains('can-tick') && /^\\d+$/.test(cellOf(id).querySelector('.gn').textContent) && ck(id).closest('td') === cellOf(id) && getComputedStyle(ck(id)).opacity === '0')
                  && tracked.every(r => !cellOf(r.id).classList.contains('can-tick')) && $('rowsTable').querySelector('th.th-gutter .gn').textContent === '#';
                // the # ticks every order at any time, and a second press unticks them
                const th = $('rowsTable').querySelector('th.th-gutter');
                th.click(); out.headAll = th.classList.contains('can-tick') && blShown.length > 0 && blSel().size === blShown.length && $('rowsTable').classList.contains('is-picking');
                th.click(); out.headOff = blSel().size === 0 && !$('rowsTable').classList.contains('is-picking');
                // a line the supplier ships, and one a label was already made for
                state.orderMeta['31-13542-00003'] = { source: 'EBAY', dropship: true, despatchBy: '', items: [] };
                state.tabLabels = { ...(state.tabLabels || {}), [${n1.id}]: { id: 1, tracking: '1ZHAVE000000000001', service: 'UPS Ground', account: 'Company Two', cost: 9.1, at: new Date().toISOString(), weight: 1.1, dims: '', station: '', kind: 'tab', processed: false, more: 0 } };
                render();
                out.ds = !!ck(${b3.id}); out.have = !!ck(${n1.id});
                delete state.orderMeta['31-13542-00003']; delete state.tabLabels[${n1.id}];
                render();
                out.back = !!ck(${b3.id}) && !!ck(${n1.id});
                return out; })()`);
              check('bulk labels: the number of every order that still needs a label is its tick box, with no column of squares; the # ticks them all and unticks them; not on one with tracking, one the supplier ships, or one that already has a label',
                t.col && t.mine && t.tracked > 0 && !t.trackedTick && t.bar && !t.ds && !t.have && t.back && t.nums && t.headAll && t.headOff, t);
              t = await exec(`(async () => { const ck = ${ck}; const out = {};
                ck(${b1.id}).closest('td').click(); // a press on the number itself
                out.one = { bar: !$('blBar').hidden, count: $('blBarCount').textContent, buy: $('blBarBuy').textContent, tint: ck(${b1.id}).closest('tr').classList.contains('is-ticked'), some: $('blAll').indeterminate };
                // the pressed number is a ticked square, and every other number that can be ticked is an empty square
                out.sq = { picking: $('rowsTable').classList.contains('is-picking'), on: ck(${b1.id}).checked, others: ${JSON.stringify(ids)}.filter(id => id !== ${b1.id}).every(id => !ck(id).checked) };
                await new Promise(r => setTimeout(r, 400));
                out.sq.shown = ${JSON.stringify(ids)}.every(id => getComputedStyle(ck(id)).opacity === '1' && getComputedStyle(ck(id).closest('td').querySelector('.gn')).opacity === '0');
                // one short fade and nothing else: no wave down the list, no pop (owner: "too animated, make it simpler")
                out.sq.plain = ${JSON.stringify(ids)}.every(id => { const c = getComputedStyle(ck(id)); return c.transform === 'none' && c.animationName === 'none' && c.transitionDelay === '0s' && c.transitionProperty === 'opacity'; });
                // the last tick taken off: back to numbers
                ck(${b1.id}).closest('td').click();
                out.sq.back = blSel().size === 0 && !$('rowsTable').classList.contains('is-picking') && $('blBar').hidden;
                ck(${b1.id}).click();
                $('blAll').click();
                out.all = { n: blSel().size, shown: blShown.length, checked: $('blAll').checked, count: $('blBarCount').textContent };
                $('blBarClear').click();
                out.clear = { n: blSel().size, bar: $('blBar').hidden, nums: !$('rowsTable').classList.contains('is-picking') };
                // Shift: the run between two ticks
                ck(${b1.id}).click();
                ck(${n2.id}).dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
                out.run = [...blSel()].sort((a, b) => a - b);
                return out; })()`);
              check('bulk labels: pressing a number turns it into a ticked square and the other numbers into squares; taking the last tick off turns them back',
                t.sq.picking && t.sq.on && t.sq.others && t.sq.shown && t.sq.plain && t.sq.back, t.sq);
              check('bulk labels: a tick shows the bar with the count; the # in the heading ticks every one, Clear unticks and brings the numbers back, Shift ticks a run',
                t.one.bar && t.one.count === '1 order ticked' && t.one.buy === 'Buy 1 label' && t.one.tint && t.one.some
                && t.all.n === t.all.shown && t.all.n >= 5 && t.all.checked && t.all.count === `${t.all.n} orders ticked` && t.clear.n === 0 && t.clear.bar && t.clear.nums
                && JSON.stringify(t.run) === JSON.stringify(ids), t);
              await shot('ticked');

              await exec(`$('blBarBuy').click()`);
              const settled = await settle();
              await shot('popup');
              t = await exec(`(() => { const L = ${ln}; const view = (id) => { const l = L(id); const s = blPicked(l); return { st: l.st, pick: l.pick, total: s ? s.total : null }; };
                return { open: $('blDialog').open, title: $('blTitle').textContent, rows: document.querySelectorAll('#blBody tr').length,
                  b1: view(${b1.id}), b2: view(${b2.id}), b3: view(${b3.id}), n1: view(${n1.id}), n2: view(${n2.id}),
                  need: ${cell(n1.id, 'box')}.textContent.trim(), tot: $('blTot').textContent, note: $('blNote').textContent, buy: $('blBuy').textContent, buyOff: $('blBuy').disabled,
                  usps: bl.lines.some(l => blRates(l).some(r => /usps/i.test(r.name + ' ' + r.code + ' ' + (r.carrier || '')))) }; })()`);
              // a Walmart order: UPS Ground is cheaper on Walmart ($8.40) and on both UPS accounts,
              // but all of those land after the deliver-by date, so FedEx 2Day is the pick
              check('bulk labels: the pop-up lists every ticked order, each on the cheapest service that is not late, and USPS is never offered',
                settled && t.open && t.title === 'Buy 5 labels' && t.rows === 5 && t.b1.st === 'ready' && t.b1.pick === 'wm:FEDEX_2_DAY' && t.b1.total === 11.8
                && t.b2.pick === 'wm:FEDEX_2_DAY' && t.b3.st === 'ready' && t.b3.pick === 'b:03' && t.b3.total === 9.1 && !t.usps, t);
              check('bulk labels: an item with no saved package waits for a box; the total and the button count only the lines that are ready',
                t.n1.st === 'needbox' && t.n2.st === 'needbox' && t.need === 'Pick a box' && t.tot === '3 labels$32.70' && /^2 not ready/.test(t.note) && t.buy === 'Buy 3 labels' && !t.buyOff, t);

              // Set all, in the Service and Add-ons headings
              t = await exec(`(() => { const out = {}; const head = (k) => document.querySelector('#blDialog thead [data-bl="' + k + '"]'); const m = $('blMenu');
                head('allsvc').click();
                out.items = [...m.querySelectorAll('[data-bl-all]')].map(b => b.dataset.blAll);
                m.querySelector('[data-bl-all="a"]').click();
                out.a = bl.lines.map(l => l.pick); out.shut = m.hidden;
                head('allsvc').click(); m.querySelector('[data-bl-all="wm"]').click();
                out.wm = bl.lines.map(l => l.pick);
                head('allsvc').click(); m.querySelector('[data-bl-all="best"]').click();
                out.best = bl.lines.map(l => l.pick);
                return out; })()`);
              check('bulk labels: Set all moves every line to one account\'s cheapest on-time service; a line with no rate there keeps its pick; Best pick puts them back',
                t.items.join() === 'best,a,b,wm' && t.shut && t.a.join() === ',,a:03,a:03,a:03' && t.wm.join() === ',,a:03,wm:FEDEX_2_DAY,wm:FEDEX_2_DAY' && t.best.join() === ',,b:03,wm:FEDEX_2_DAY,wm:FEDEX_2_DAY', t);
              let c0 = upsSeen.length;
              await exec(`(() => { document.querySelector('#blDialog thead [data-bl="alladd"]').click(); $('blMenu').querySelector('[data-bl-alladd="sig"]').click(); })()`);
              await settle();
              let asks = upsSeen.slice(c0).filter(x => x.url.startsWith('/api/rating/'));
              t = await exec(`(() => { const m = $('blMenu'); const out = { sig: bl.lines.map(l => l.sig), tick: m.querySelector('[data-bl-alladd="sig"]').checked, cells: ${JSON.stringify([b1.id, b2.id, b3.id])}.map(id => document.querySelector('#blBody tr[data-row="' + id + '"] [data-bl="add"]').textContent.trim()) };
                m.querySelector('[data-bl-alladd="sig"]').click();
                return out; })()`);
              await settle();
              const sigOff = await exec(`bl.lines.map(l => l.sig)`);
              check('bulk labels: Set all on Add-ons puts the signature on every line and asks UPS again, since UPS prices it into the rate; unticking takes it off',
                t.sig.every(Boolean) && t.tick && t.cells.every(c => c === 'Signature') && asks.length === 6 && asks.every(x => /DeliveryConfirmation/.test(x.body)) && sigOff.every(v => v === false), { t, asks: asks.length, sigOff });

              // one line's Service: every rate from every account
              if (process.env.CAPTURE_E2E_SHOT) {
                await exec(`(() => { document.querySelector('#blDialog .bl-h').click(); ${cell(b1.id, 'svc')}.click(); })()`);
                await shot('service');
                await exec(`(() => { document.querySelector('#blDialog .bl-h').click(); document.querySelector('#blDialog thead [data-bl="allsvc"]').click(); })()`);
                await shot('setall');
              }
              t = await exec(`(() => { const out = {}; const m = $('blMenu');
                document.querySelector('#blDialog .bl-h').click(); // a click elsewhere closes the open menu
                out.shut = m.hidden;
                ${cell(b1.id, 'svc')}.click();
                out.open = !m.hidden && m.classList.contains('is-svc') && ${cell(b1.id, 'svc')}.classList.contains('is-open');
                out.head = m.querySelector('.bl-m-h').textContent.replace(/\\s+/g, ' ').trim();
                out.groups = [...m.querySelectorAll('.bl-m-g')].map(g => g.textContent);
                out.rows = [...m.querySelectorAll('.bl-so')].map(r => ({ k: r.dataset.blRate, late: r.classList.contains('is-late'), on: r.classList.contains('is-on'), best: !!r.querySelector('.bl-best'), p: r.querySelector('.p').textContent }));
                out.chips = [...m.querySelectorAll('[data-bl-via]')].map(b => b.textContent);
                const r = m.getBoundingClientRect(); out.inWin = r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && r.width > 300 && r.height > 100;
                // Esc closes the menu first, not the pop-up
                const esc1 = new Event('cancel', { cancelable: true }); $('blDialog').dispatchEvent(esc1);
                out.esc = esc1.defaultPrevented && m.hidden && $('blDialog').open;
                // and so does the Esc key itself, however many dropdowns were closed with it before
                out.escKey = [1, 2, 3, 4].every(() => { ${cell(b1.id, 'svc')}.click(); const k = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); document.dispatchEvent(k); return k.defaultPrevented && m.hidden && $('blDialog').open; });
                ${cell(b1.id, 'svc')}.click();
                m.querySelector('[data-bl-via="b"]').click();
                out.onlyB = [...m.querySelectorAll('.bl-so')].map(r => r.dataset.blRate).join();
                m.querySelector('[data-bl-rate="b:03"]').click();
                out.closed = m.hidden; out.lateCell = document.querySelector('#blBody tr[data-row="${b1.id}"] .bl-arr').classList.contains('is-late');
                out.pick = ${ln}(${b1.id}).pick; out.cellText = ${cell(b1.id, 'svc')}.textContent.replace(/\\s+/g, ' ').trim();
                out.cost = document.querySelector('#blBody tr[data-row="${b1.id}"] td.num').textContent; out.tot = $('blTot').textContent; out.b2 = ${ln}(${b2.id}).pick;
                return out; })()`);
              check('bulk labels: a line\'s Service opens every rate from every account, on time above late, the best pick marked, and stays inside the window',
                t.shut && t.open && /^Deliver by /.test(t.head) && t.groups.join('|') === 'Arrives on time|Arrives late' && t.rows.length === 7
                && t.rows.filter(r => r.late).map(r => r.k).join() === 'wm:UPS_GROUND,b:03,a:03,a:02,b:02' && t.rows[2].p === '$8.40'
                && t.rows.find(r => r.best).k === 'wm:FEDEX_2_DAY' && t.rows.find(r => r.on).k === 'wm:FEDEX_2_DAY' && t.chips.join('|') === 'All|Walmart|Digital World Shop|Company Two' && t.inWin && t.esc && t.escKey, t);
              check('bulk labels: picking another service changes that line only, a late one included; its cost and the total follow',
                t.onlyB === 'b:03,b:02' && t.closed && t.pick === 'b:03' && /^UPS Ground ?Company Two$/i.test(t.cellText) && t.lateCell
                && t.cost === '$9.10' && t.tot === '3 labels$30.00' && t.b2 === 'wm:FEDEX_2_DAY', t);

              // one line's Add-ons
              c0 = upsSeen.length;
              await exec(`(() => { ${cell(b2.id, 'add')}.click(); $('blMenu').querySelector('[data-bl-add="sig"]').click(); })()`);
              await settle();
              asks = upsSeen.slice(c0).filter(x => x.url.startsWith('/api/rating/'));
              t = await exec(`(() => { const l = ${ln}(${b2.id}); const m = $('blMenu');
                const out = { sig: l.sig, pick: l.pick, total: blPicked(l).total, menu: !m.hidden && m.classList.contains('is-add'), tick: m.querySelector('[data-bl-add="sig"]').checked,
                  cellText: ${cell(b2.id, 'add')}.textContent.trim(), others: bl.lines.some(x => x !== l && x.sig) };
                m.querySelector('[data-bl-add="prot"]').click();
                out.prot = l.prot; out.total2 = blPicked(l).total; out.cellText2 = ${cell(b2.id, 'add')}.title; out.tot = $('blTot').textContent;
                return out; })()`);
              await shot('addons');
              Object.assign(t, await exec(`(() => { const out = {}; const m = $('blMenu');
                // an eBay order has no Walmart protection to tick
                ${cell(b3.id, 'add')}.click();
                out.ebayProt = m.querySelector('[data-bl-add="prot"]').disabled;
                document.querySelector('#blDialog .bl-h').click();
                return out; })()`));
              check('bulk labels: a line\'s Add-ons add the signature and Walmart\'s protection to that line alone, at Walmart\'s prices; an eBay line has no protection to tick',
                t.sig && t.pick === 'wm:FEDEX_2_DAY' && t.total === 16.74 && t.menu && t.tick && t.cellText === 'Signature' && !t.others && asks.length === 2 && asks.every(x => /DeliveryConfirmation/.test(x.body))
                && t.prot && t.total2 === 19.64 && t.cellText2 === 'Signature, Protection' && t.tot === '3 labels$37.84' && t.ebayProt, { t, asks: asks.length });

              // Box: a new size from the dropdown, then the weight; the other line with the same item follows
              t = await exec(`(async () => { const out = {}; const m = $('blMenu');
                ${cell(n1.id, 'box')}.click();
                out.open = !m.hidden && m.classList.contains('is-box');
                m.querySelector('[data-bl-box="new"]').click();
                const set = (k, v) => { const i = m.querySelector('[data-bl-in="' + k + '"]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
                set('bn', 'Bulk test box'); set('bl', '9'); set('bw', '6'); set('bh', '3');
                m.querySelector('[data-bl-newbox="add"]').click();
                await new Promise(r => setTimeout(r, 500));
                out.added = shipBoxes().some(b => b.name === 'Bulk test box');
                out.st = ${ln}(${n1.id}).st; out.menu = !m.hidden; out.form = !!m.querySelector('.bl-m-new');
                out.txt = ${cell(n1.id, 'box')}.textContent.trim();
                return out; })()`);
              await shot('box');
              c0 = upsSeen.length;
              await exec(`(() => { const i = $('blMenu').querySelector('[data-bl-in="wt"]'); i.value = '2.5'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
              await sleep(900);
              await settle();
              asks = upsSeen.slice(c0).filter(x => x.url.startsWith('/api/rating/'));
              const t2 = await exec(`(() => { const a = ${ln}(${n1.id}); const b = ${ln}(${n2.id});
                document.querySelector('#blDialog .bl-h').click();
                return { a: { st: a.st, pick: a.pick, pkg: a.pkg }, b: { st: b.st, pick: b.pick, pkg: b.pkg }, txt: ${cell(n2.id, 'box')}.textContent.trim(), item: document.querySelector('#blBody tr[data-row="${n2.id}"] .bl-item').textContent.trim(),
                  title: $('blTitle').textContent, tot: $('blTot').textContent, note: $('blNote').textContent, buy: $('blBuy').textContent }; })()`);
              const wantPkg = JSON.stringify({ box: 'Bulk test box', weight: 2.5, length: 9, width: 6, height: 3 });
              // Save in the Box menu keeps the package for the item now (owner 2026-12-07: "save dimensions
              // for certain products"), through the Ship panel's own save. Every SKU shows whole, none cut off.
              const t3 = await exec(`(async () => { const out = {}; const m = $('blMenu');
                ${cell(n1.id, 'box')}.click();
                const b = m.querySelector('[data-bl-savepkg]');
                out.btn = !!b && !b.disabled && b.textContent.trim();
                b.click();
                await new Promise(r => setTimeout(r, 400));
                out.twin = !!${ln}(${n2.id}).saved && JSON.stringify(${ln}(${n2.id}).saved) === JSON.stringify(${ln}(${n1.id}).pkg);
                out.said = ((m.querySelector('.bl-m-saved') || {}).textContent || '').trim();
                const back = await api.orderShipPrep(${n2.id});
                out.saved = back.ok ? back.key + ' ' + JSON.stringify(back.saved) : back.error;
                out.clip = [...document.querySelectorAll('#blBody .bl-sku')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent);
                out.cell = [...document.querySelectorAll('#blBody td.bl-item')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length;
                document.querySelector('#blDialog .bl-h').click();
                return out; })()`);
              check('bulk labels: Save in the Box menu keeps the box, size and weight for the item at once, for every line with it; no SKU is cut off',
                t3.btn === 'Save for BULKNEW-64GB-BLK×2' && t3.saved === 'BULKNEW-64GB-BLK×2 ' + wantPkg && t3.twin && /^✓ Saved for BULKNEW-64GB-BLK×2/.test(t3.said)
                && !t3.clip.length && t3.cell === 0, t3);
              check('bulk labels: Box adds a new size from the dropdown; the line waits for its weight',
                t.open && t.added && t.st === 'needbox' && t.menu && !t.form && t.txt === 'Add the weight', t);
              check('bulk labels: with the weight typed the line is rated, and the other line with the same item takes the same package',
                t2.a.st === 'ready' && t2.b.st === 'ready' && JSON.stringify(t2.a.pkg) === wantPkg && JSON.stringify(t2.b.pkg) === wantPkg && t2.a.pick === 'b:03' && t2.b.pick === 'b:03'
                && t2.txt === 'Bulk test box2.5 lb' && t2.item === 'BULKNEW-64GB-BLK×2' && asks.length === 4 && asks.every(x => /"Weight":"2\.5"/.test(x.body))
                && t2.tot === '5 labels$56.04' && t2.note === '' && t2.buy === 'Buy 5 labels', { t2, asks: asks.map(x => x.body.slice(0, 400)) });

              // the window as it opens, 860 wide: the pop-up still fits, the item under its PO#
              win.setContentSize(860, 900);
              await sleep(350);
              const narrow = await exec(`(() => { const sc = $('blScroll'); const d = $('blDialog').getBoundingClientRect();
                return { fits: sc.scrollWidth <= sc.clientWidth + 1, inWin: d.left >= 0 && d.right <= innerWidth, itemCol: getComputedStyle(document.querySelector('#blBody td.bl-item')).display,
                  under: getComputedStyle(document.querySelector('#blBody .bl-po-item')).display, cost: (() => { const r = document.querySelector('#blBody tr[data-row="${b1.id}"] td.num').getBoundingClientRect(); return r.right <= innerWidth && r.width > 40; })() }; })()`);
              await shot('narrow');
              win.setContentSize(1360, 900);
              await sleep(350);
              check('bulk labels: in the window as it first opens (860 wide) the pop-up fits without scrolling sideways, with the item under its PO#',
                narrow.fits && narrow.inWin && narrow.itemCol === 'none' && narrow.under === 'block' && narrow.cost, narrow);

              // leave one out, put it back
              t = await exec(`(() => { const out = {};
                ${cell(b3.id, 'out')}.click();
                out.out = { title: $('blTitle').textContent, buy: $('blBuy').textContent, tot: $('blTot').textContent, row: document.querySelector('#blBody tr[data-row="${b3.id}"]').classList.contains('is-out') };
                ${cell(b3.id, 'out')}.click();
                out.back = { title: $('blTitle').textContent, buy: $('blBuy').textContent };
                return out; })()`);
              check('bulk labels: ✕ leaves an order out of the purchase, Put back returns it',
                t.out.title === 'Buy 4 labels' && t.out.buy === 'Buy 4 labels' && t.out.tot === '4 labels$46.94' && t.out.row && t.back.title === 'Buy 5 labels' && t.back.buy === 'Buy 5 labels', t);

              // buy: one after another; the order UPS refuses says why and the rest still go
              fake.bulk.fail = 'NB-31-00005';
              c0 = upsSeen.length;
              await exec(`$('blBuy').click()`);
              const locked = await exec(`({ buying: bl.buying, cancel: $('blCancel').disabled, dd: [...document.querySelectorAll('#blBody .bl-dd')].length, esc: (() => { const e = new Event('cancel', { cancelable: true }); $('blDialog').dispatchEvent(e); return e.defaultPrevented; })() })`);
              for (let i = 0; i < 100 && !(await exec(`!!bl && bl.done`)); i++) await sleep(150);
              const buys = upsSeen.slice(c0).filter(x => (x.url.endsWith('/ship') || x.url === '/v3/shipping/labels') && x.method === 'POST');
              const wmBuy = JSON.parse((buys.find(x => x.url === '/v3/shipping/labels') || { body: '{}' }).body);
              const upsBuy = buys.filter(x => x.url.endsWith('/ship')).map(x => JSON.parse(x.body).ShipmentRequest.Shipment.Package[0].ReferenceNumber.map(r => r.Value));
              const rowsNow = [b1, b2, b3, n1, n2].map(r => db.getRow(r.id));
              t = await exec(`(() => ({ open: $('blDialog').open, done: bl.done, title: $('blTitle').textContent, sub: $('blSub').textContent, note: $('blNote').textContent, tot: $('blTot').textContent,
                buyHidden: $('blBuy').hidden, print: $('blPrint').hidden ? '' : $('blPrint').textContent, cancel: $('blCancel').textContent,
                fail: document.querySelector('#blBody tr[data-row="${n2.id}"] .bl-bad').textContent.trim(), okRows: document.querySelectorAll('#blBody tr.is-bought').length,
                trk: document.querySelector('#blBody tr[data-row="${b2.id}"] .bl-ok').textContent.trim(), ticked: blSel().size, bar: $('blBar').hidden,
                boxes: ${JSON.stringify([b1.id, n1.id])}.map(id => !!document.querySelector('#rowsBody tr[data-id="' + id + '"] [data-bl-tick]')), printOpen: $('osLabelDlg').open }))()`);
              await shot('bought');
              check('bulk labels: while it buys, the pop-up cannot be changed or closed',
                locked.buying && locked.cancel && locked.dd === 0 && locked.esc, locked);
              check('bulk labels: labels are bought one after another in list order; the order UPS refuses says why, and the others still get theirs',
                buys.map(x => x.url.replace(/^.*\//, '')).join() === 'ship,ship,ship,labels,ship' && upsBuy[0][0] === 'NB-31-00005' && upsBuy[1].join('|') === 'NB-31-00004|BULKNEW-64GB-BLK - 2 UNITS'
                && upsBuy[2].join('|') === '31-13542-00003|X133-128GB-GRAY - 1 UNIT' && upsBuy[3][0] === '208829451230001'
                && t.open && t.done && t.title === '4 labels bought' && /^1 could not be bought/.test(t.sub) && t.note === '1 failed' && /Missing or invalid ship to address line 1/.test(t.fail) && t.okRows === 4
                && !t.printOpen && t.buyHidden && t.print === 'Print 4 labels' && t.cancel === 'Close', { t, buys: buys.map(x => x.url), upsBuy });
              check('bulk labels: the line set to Walmart FedEx 2Day with a signature and protection is bought exactly so, and the total is what was really paid',
                wmBuy.carrierName === 'FedEx' && wmBuy.carrierServiceType === 'FEDEX_2_DAY' && (wmBuy.addOns || []).join() === 'SIGNATURE,INSURANCE' && /^✓ 1Z9WMBULK/.test(t.trk) && t.tot === '4 labels$46.94', { wmBuy, trk: t.trk, tot: t.tot });
              check('bulk labels: every bought label\'s tracking is on its order, not processed; the refused order has none and stays ticked',
                rowsNow.slice(0, 4).every(r => /^1Z(BULK|9WMBULK)/.test(r.tracking) && r.status !== 'synced') && new Set(rowsNow.slice(0, 4).map(r => r.tracking)).size === 4 && rowsNow[4].tracking === ''
                && t.ticked === 1 && !t.bar && t.boxes.join() === 'false,false', { rows: rowsNow.map(r => [r.order_number, r.tracking, r.status]), ticked: t.ticked, boxes: t.boxes });
              // Try again on the failed line, then print all of them in one job
              fake.bulk.fail = '';
              await exec(`${cell(n2.id, 'rebuy')}.click()`);
              for (let i = 0; i < 60 && !(await exec(`!!bl && !bl.buying && bl.lines.every(l => l.buy && l.buy.st === 'ok')`)); i++) await sleep(150);
              t = await exec(`(async () => { const out = { title: $('blTitle').textContent, print: $('blPrint').textContent, note: $('blNote').textContent };
                $('blPrint').click();
                out.dlg = $('osLabelDlg').open; out.ptitle = $('osLabelTitle').textContent; out.ids = ($('osLabelDlg').dataset.ids || '').split(',').filter(Boolean).length;
                // every label can be looked at: the arrows beside it and the Left / Right keys
                const at = () => ({ pos: $('osLabelPos').textContent, trk: $('osLabelTrk').textContent, prev: $('osLabelPrev').disabled, next: $('osLabelNext').disabled, img: !!$('osLabelImg').querySelector('img') });
                const key = (k) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }); document.dispatchEvent(e); return e.defaultPrevented; };
                out.shown = !$('osLabelPrev').hidden && !$('osLabelNext').hidden && !$('osLabelPos').hidden && $('osLabelDlg').classList.contains('is-many'); out.btn = $('osLabelPrint').textContent;
                out.p = [at()];
                $('osLabelNext').click(); out.p.push(at());
                out.keys = [key('ArrowRight'), key('ArrowRight'), key('ArrowRight')].every(Boolean); out.p.push(at());
                key('ArrowRight'); out.p.push(at()); // already on the last: it stays
                key('ArrowLeft'); out.p.push(at());
                $('osLabelPrev').click(); out.p.push(at());
                // in the printer list the arrow keys are the list's own
                $('osPrinter').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })); out.p.push(at());
                $('osLabelDlg').close(); $('blCancel').click();
                await new Promise(r => setTimeout(r, 200));
                out.closed = !$('blDialog').open && bl === null && $('blBar').hidden;
                return out; })()`);
              check('bulk labels: Try again buys the refused order; Print sends every label in one job',
                db.getRow(n2.id).tracking.startsWith('1ZBULK') && t.title === '5 labels bought' && t.print === 'Print 5 labels' && t.note === '' && t.dlg && t.ptitle === 'Print 5 labels' && t.ids === 5 && t.btn === 'Print all 5' && t.closed, t);
              check('bulk labels: the print pop-up turns through all the labels with its arrows and the Left and Right keys, each with its own order and tracking',
                t.shown && t.keys && t.p.map(x => x.pos.split(' · ')[0]).join('|') === '1 of 5|2 of 5|5 of 5|5 of 5|4 of 5|3 of 5|3 of 5'
                && t.p[0].prev && !t.p[0].next && !t.p[1].prev && t.p[2].next && !t.p[2].prev && new Set(t.p.map(x => x.trk)).size === 5 && t.p.every(x => x.trk && / · \S+/.test(x.pos))
                && new Set(t.p.map(x => x.pos.split(' · ')[1])).size === 5, t);
              const n3 = mk('ebay', 'NB-31-00006');
              const remembered = await exec(`api.orderShipPrep(${n3.id})`);
              check('bulk labels: the package picked in the pop-up is remembered for that item once its label is bought',
                remembered.ok && remembered.key === 'BULKNEW-64GB-BLK×2' && JSON.stringify(remembered.saved) === wantPkg, remembered.ok ? { key: remembered.key, saved: remembered.saved } : remembered);

              // all bought with nothing to read: straight to the print pop-up. An order
              // whose label turned up meanwhile is left out and never bought again.
              const c1 = mk('ebay', '31-13542-00011');
              const c2 = mk('ebay', '31-13542-00012');
              const c3 = mk('ebay', '31-13542-00013');
              const made = await exec(`api.shipCreate(${JSON.stringify({ accountId: 'b', serviceCode: '03', serviceName: 'UPS Ground', kind: 'ship', party: cust, pkg: { weight: 1.1, length: 9, width: 6, height: 3 }, value: 0, reference: '31-13542-00013', fromPo: true, source: 'EBAY', price: 9.1 })})`);
              await exec(`refresh()`);
              await sleep(300);
              c0 = upsSeen.length;
              t = await exec(`(async () => { const ck = ${ck}; const out = { c3box: !!ck(${c3.id}), n3box: !!ck(${n3.id}) };
                ck(${c1.id}).click(); ck(${c2.id}).click();
                blSel().add(${c3.id}); blShown.push(${c3.id}); // as if its label was made after the list was drawn
                await blOpen();
                return out; })()`);
              await settle();
              const before = await exec(`({ title: $('blTitle').textContent, buy: $('blBuy').textContent, st: bl.lines.map(l => l.st).join(), have: document.querySelector('#blBody tr[data-row="${c3.id}"]').textContent.replace(/\\s+/g, ' ') })`);
              await exec(`$('blBuy').click()`);
              for (let i = 0; i < 60 && !(await exec(`bl === null && $('osLabelDlg').open`)); i++) await sleep(150);
              const after = await exec(`(async () => { const out = { bulk: $('blDialog').open, print: $('osLabelDlg').open, ptitle: $('osLabelTitle').textContent, ids: ($('osLabelDlg').dataset.ids || '').split(',').filter(Boolean).length };
                $('osLabelDlg').close(); await new Promise(r => setTimeout(r, 150)); return out; })()`);
              const lateBuys = upsSeen.slice(c0).filter(x => x.url.endsWith('/ship')).map(x => JSON.parse(x.body).ShipmentRequest.Shipment.Package[0].ReferenceNumber[0].Value);
              check('bulk labels: an order that already has a label has no tick box, and one whose label turns up meanwhile is left out and never bought again',
                made.ok && !t.c3box && t.n3box && before.title === 'Buy 2 labels' && before.buy === 'Buy 2 labels' && before.st.split(',').filter(s => s === 'have').length === 1 && /Already has a label/.test(before.have)
                && lateBuys.join() === '31-13542-00012,31-13542-00011' && db.getRow(c3.id).tracking === '', { t, before, lateBuys });
              check('bulk labels: when every label is bought the pop-up closes and the print pop-up opens for all of them',
                !after.bulk && after.print && after.ptitle === 'Print 2 labels' && after.ids === 2 && db.getRow(c1.id).tracking.startsWith('1ZBULK') && db.getRow(c2.id).tracking.startsWith('1ZBULK'), after);

              // No label for an order the customer asked Walmart to cancel
              // (owner 2026-12-21). x1's request is known before anything is
              // ticked; x2's arrives after it was ticked; x3 has none.
              const x1 = mk('walmart', '208829451239001');
              const x2 = mk('walmart', '208829451239002');
              const x3 = mk('walmart', '208829451239003');
              fake.cxl = { '208829451239001': 'asked' };
              // asking Walmart about x1 once puts its request on the Orders list at once
              const prepped = await exec(`(async () => { const r = await api.orderShipPrep(${x1.id}); await refresh(); return r; })()`);
              await sleep(200);
              const xl = await exec(`(() => { const ck = ${ck}; const g = (id) => document.querySelector('#rowsBody tr[data-id="' + id + '"] td.cell-gutter');
                return { x1box: !!ck(${x1.id}), x1can: g(${x1.id}).classList.contains('can-tick'), x1tip: g(${x1.id}).title, x1tag: !!document.querySelector('#rowsBody tr[data-id="${x1.id}"] .cxl-pill'), x2box: !!ck(${x2.id}), x3box: !!ck(${x3.id}) }; })()`);
              check('cancel request: an order the customer asked to cancel keeps its number, with no tick box, and says why; the others still tick',
                !xl.x1box && !xl.x1can && /asked to cancel/.test(xl.x1tip) && xl.x1tag && xl.x2box && xl.x3box, xl);
              // its Ship panel leads with the red notice, and Create label steps back to "anyway"
              await exec(`osToggle(state.rows.find(r => r.id === ${x1.id}))`);
              for (let i = 0; i < 60 && !(await exec(`!!os && !os.loading && !$('osCreate').disabled`)); i++) await sleep(150);
              await shot('cxl-panel');
              const xs = await exec(`({ shown: !$('osCxl').hidden, or: !$('osCxlOr').hidden, text: $('osCxl').textContent.replace(/\\s+/g, ' ').trim(), go: !!$('osCxlGo'),
                btn: $('osCreate').textContent, grey: $('osCreate').classList.contains('btn-secondary') && !$('osCreate').classList.contains('btn-primary'), off: $('osCreate').disabled })`);
              await exec(`osClose()`);
              await sleep(250);
              check('cancel request: the Ship panel leads with a red notice and a Cancel on Walmart button, and Create label becomes a grey Create label anyway',
                xs.shown && xs.or && /customer asked Walmart to cancel this order/.test(xs.text) && xs.go && xs.btn === 'Create label anyway' && xs.grey && !xs.off, xs);
              // x2's request lands after it was ticked: the pop-up asks Walmart as it opens
              fake.cxl['208829451239002'] = 'asked';
              c0 = upsSeen.length;
              await exec(`(async () => { const ck = ${ck}; ck(${x2.id}).click(); ck(${x3.id}).click(); })()`);
              await shot('cxl-list');
              await exec(`blOpen()`);
              await settle();
              await shot('cxl-popup');
              const xp = await exec(`({ title: $('blTitle').textContent, buy: $('blBuy').textContent, note: $('blNote').textContent, st: bl.lines.map(l => l.st).join(),
                line: document.querySelector('#blBody tr[data-row="${x2.id}"]').textContent.replace(/\\s+/g, ' '), cls: document.querySelector('#blBody tr[data-row="${x2.id}"]').className,
                x: !!document.querySelector('#blBody tr[data-row="${x2.id}"] [data-bl="out"]'), tag: !!document.querySelector('#rowsBody tr[data-id="${x2.id}"] .cxl-pill') })`);
              await exec(`$('blBuy').click()`);
              for (let i = 0; i < 60 && !(await exec(`bl === null && $('osLabelDlg').open`)); i++) await sleep(150);
              await exec(`(async () => { if ($('osLabelDlg').open) $('osLabelDlg').close(); await new Promise(r => setTimeout(r, 150)); })()`);
              // a Walmart order's cheapest label can be Walmart's own: count both ways of buying
              const xBuys = upsSeen.slice(c0).filter(x => x.method === 'POST' && (x.url.endsWith('/ship') || x.url === '/v3/shipping/labels')).length;
              check('cancel request: one that arrives after the order was ticked is left out of the pop-up, cannot be put back, and only the other label is bought',
                xp.title === 'Buy 1 label' && xp.buy === 'Buy 1 label' && /1 left out: the customer asked to cancel/.test(xp.note) && xp.st.split(',').filter(v => v === 'cxl').length === 1
                && /Customer wants to cancel/.test(xp.line) && /Left out/.test(xp.line) && /is-cxl/.test(xp.cls) && !xp.x && xp.tag
                && xBuys === 1 && db.getRow(x2.id).tracking === '' && /^1Z(9WM)?BULK/.test(db.getRow(x3.id).tracking), { xp, xBuys, x3: db.getRow(x3.id).tracking });
              // the label-buying step itself refuses, whoever asks; the Ship panel's deliberate "anyway" is the one way through
              const pk = { weight: 1.1, length: 8, width: 6, height: 4 };
              const ask = (row, extra) => exec(`api.orderShipCreate(${JSON.stringify({ rowId: row.id, via: 'b', code: '03', name: 'UPS Ground', price: 9.1, party: cust, pkg: pk, value: 0, ...extra })})`);
              const no = await ask(x1, {});
              const noTrk = db.getRow(x1.id).tracking;
              fake.cxl['208829451239004'] = 'cancelled';
              const x4 = mk('walmart', '208829451239004');
              const gone = await ask(x4, { cancelOk: true });
              const yes = await ask(x1, { cancelOk: true });
              check('cancel request: buying is refused without the deliberate yes, always refused once Walmart shows the order cancelled, and goes through with the yes',
                !no.ok && !!no.cancelAsked && /asked Walmart to cancel/.test(no.error) && noTrk === ''
                && !gone.ok && gone.cancelAsked && gone.cancelAsked.cancelled === true && /cancelled/.test(gone.error) && db.getRow(x4.id).tracking === ''
                && prepped.ok && prepped.cancelAsked && prepped.cancelAsked.skus.join() === 'WM-X133' && !prepped.cancelAsked.cancelled
                && yes.ok && db.getRow(x1.id).tracking.startsWith('1ZBULK'), { no, gone, prep: prepped.cancelAsked, yes: yes.ok });
            } finally {
              lwMod.LinnworksClient.prototype.findOrderForLabel = prevFind;
              fake.bulk = null;
              fake.cxl = null;
              await exec(`(async () => { for (const id of ['osLabelDlg', 'blDialog']) if ($(id).open) $(id).close(); await api.shipBoxDelete('Bulk test box'); })()`).catch(() => {});
              win.setContentSize(w0, h0);
              await sleep(200);
            }
          }
          // Send to WFS from a Stock row (owner 2026-11-07): the popup reads
          // the item's Walmart listings and shipments, converts a listing
          // through the OMNI_WFS feed and creates the inbound shipment
          {
            const wmP = wmMod.WalmartClient.prototype;
            const keep = { gcs: lwMod.LinnworksClient.prototype.getChannelSkus, gmc: lwMod.LinnworksClient.prototype.getMappingChannels, gci: lwMod.LinnworksClient.prototype.getChannelItems, csl: lwMod.LinnworksClient.prototype.changeStockLevels };
            const moved = [];
            lwMod.LinnworksClient.prototype.getChannelSkus = async (id) => (id === 'wx-2'
              ? [{ sku: 'WX-OLD', source: 'WALMART', subSource: 'Walmart US' }, { sku: 'WX-DIRECT', source: 'WALMART', subSource: 'Walmart US' }]
              : [{ sku: 'WX-WFS', source: 'WALMART', subSource: 'Walmart US' }, { sku: 'wxconv', source: 'WALMART', subSource: 'Walmart US' }, { sku: 'WX-EBAY', source: 'EBAY', subSource: 'eBay' }]);
            lwMod.LinnworksClient.prototype.getMappingChannels = async () => [{ id: 'cw', source: 'WALMART', subSource: 'Walmart US' }];
            lwMod.LinnworksClient.prototype.getChannelItems = async () => [{ sku: 'WX-WFS', linkedItemId: 'wx-1' }, { sku: 'wxconv', linkedItemId: 'wx-1' }];
            lwMod.LinnworksClient.prototype.changeStockLevels = async (entries) => { moved.push(...entries); return entries; };
            try {
              const built = wmMod.buildInboundOrder({ orderId: 'DWS-1', returnTo: { line1: '1 Main St', city: 'Edison', state: 'nj', zip: '08817' }, arriveBy: '2026-11-18',
                lines: [{ sku: 'WX-WFS', gtin: '195949183522', desc: 'Tab', qty: 60, perBox: 10 }] });
              check('wfs send: the inbound order carries GTIN-14, boxes and units per box, the arrival as a date-time',
                built.orderItems[0].productId === '00195949183522' && built.orderItems[0].vendorPackQty === 6 && built.orderItems[0].innerPackQty === 10
                && built.orderItems[0].expectedDeliveryDate === '2026-11-18T00:00:00.000Z' && built.returnAddress.stateCode === 'NJ', built);
              check('wfs send: units that don\'t fill whole boxes are refused before Walmart sees them',
                /whole boxes/.test(wmMod.inboundProblems({ returnTo: { line1: 'a', city: 'b', state: 'NJ', zip: '1' }, arriveBy: '2026-11-18', lines: [{ sku: 'X', gtin: '195949183522', qty: 65, perBox: 10 }] }).join(' ')));
              const feed = wmMod.buildConvertFeed({ sku: 'wxconv', gtin: '195949183522', price: 129, productName: 'Tab', brand: 'SAMSUNG', imageUrl: 'https://x/y.jpg', condition: 'New', productType: 'Tablet Computers',
                length: 10.6, width: 7, height: 1.9, weight: 1.3, origin: 'VN - Viet Nam', battery: 'lithium-ion', wh: 19, batteryGrams: 70, cells: 1, batteryModel: 'EB-1', sdsUrl: 'https://x/sds.pdf' });
              const o = feed.SupplierItem[0].Orderable;
              check('wfs convert: OMNI_WFS 5.0 header, the product type block, lithium-ion with its SDS and battery details',
                feed.SupplierItemFeedHeader.version === wmMod.OMNI_WFS_VERSION && feed.SupplierItemFeedHeader.businessUnit === 'WALMART_US'
                && feed.SupplierItem[0].Visible['Tablet Computers'].brand === 'SAMSUNG' && o.batteryTechnologyType === 'Lithium Ion' && o.hasBatteries === 'Yes'
                && o.safetyDataSheet[0] === 'https://x/sds.pdf' && o.lithiumIonBatteries.batteryWattHour === 19 && feed.SupplierItem[0].TradeItem.each.eachDepth === 10.6, feed);

              await exec(`api.setConfig({ ups: { shipFrom: { name: 'DWS', company: 'DWS', phone: '7325550100', line1: '1 Main St', city: 'Edison', state: 'NJ', zip: '08817' } } })`);
              const info = await exec(`api.wfsxInfo('WX-TAB', 'wx-1')`);
              const lWfs = info.ok && info.listings.find(l => l.sku === 'WX-WFS');
              const lConv = info.ok && info.listings.find(l => l.sku === 'wxconv');
              check('wfs popup: only the Walmart listings, the one in Walmart\'s WFS stock marked on WFS with its count',
                info.ok && info.listings.length === 2 && lWfs && lWfs.onWfs && lWfs.atWfs === 12 && lConv && !lConv.onWfs, info);
              let info2 = info;
              for (let i = 0; i < 10 && info2.ok && info2.unknown; i++) { await sleep(400); info2 = await exec(`api.wfsxInfo('WX-TAB', 'wx-1')`); }
              check('wfs popup: the item\'s shipments are the ones that carried its listings',
                info2.ok && info2.shipments.length === 1 && info2.shipments[0].id === '4400001WFB' && info2.shipments[0].lines[0].received === 24, info2);
              // owner 2026-11-07: a WFS listing missing from the WFS stock list
              // read "Not on WFS" - one sent to WFS before, or found when
              // Walmart is asked about its SKU, is on WFS
              const info3 = await exec(`api.wfsxInfo('WX-OLDTAB', 'wx-2')`);
              const lOld = info3.ok && info3.listings.find(l => l.sku === 'WX-OLD');
              const lDirect = info3.ok && info3.listings.find(l => l.sku === 'WX-DIRECT');
              check('wfs popup: a listing sent to WFS before, or found by asking Walmart for its SKU, reads On WFS',
                lOld && lOld.onWfs && lDirect && lDirect.onWfs && lDirect.atWfs === 7, info3);

              // the popup itself, opened from the row's spark
              await exec(`(() => {
                const lvl = (loc, name, n) => ({ locationId: loc, locationName: name, stockLevel: n, inOrders: 0, due: 0, minimumLevel: 0, available: n });
                showPage('stock');
                stockSeed({ ok: true, locationId: 'L1', locationName: 'Digital World Shop', items: [
                  { stockItemId: 'wx-1', sku: 'WX-TAB', title: 'Galaxy Tab Test 64GB', barcode: '195949183522', category: '', image: '', levels: [lvl('L1', 'Digital World Shop', 300), lvl('LW', 'WFS FULFILLED', 12)] },
                ] });
                renderStock();
              })()`);
              await sleep(300);
              const opened = await exec(`(() => { const b = document.querySelector('button.stock-wfs-btn[data-wfssku="WX-TAB"]'); if (!b) return 'no spark'; b.click(); return 'ok'; })()`);
              await sleep(1500);
              const pop = await exec(`(() => ({ open: document.getElementById('wfsxDialog').open,
                cards: [...document.querySelectorAll('#wfsxRight .wfsx-opt')].map(b => b.dataset.wxpick),
                strip: [...document.querySelectorAll('#wfsxLeft .wfsx-cell b')].map(b => b.textContent),
                rows: document.querySelectorAll('#wfsxLeft .wfsx-row').length }))()`);
              check('wfs popup: the spark opens it with the stock strip, the shipments and the Walmart listings to pick',
                opened === 'ok' && pop.open && pop.cards.join(',') === 'WX-WFS,wxconv' && pop.strip[0] === '300' && pop.strip[2] === '12' && pop.rows === 1, { opened, pop });
              // a long history shows the 5 newest, the rest behind a link
              const cut = await exec(`(() => { const keep = WX.info.shipments; WX.info.shipments = Array.from({ length: 8 }, (_, i) => ({ ...keep[0], id: 'S' + i })); wxRender();
                const n1 = document.querySelectorAll('#wfsxLeft .wfsx-row').length; const b = document.querySelector('#wfsxLeft .wfsx-morebtn'); const t = b ? b.textContent : '';
                if (b) b.click(); const n2 = document.querySelectorAll('#wfsxLeft .wfsx-row').length;
                WX.info.shipments = keep; WX.allShips = false; wxRender(); return [n1, t, n2]; })()`);
              check('wfs popup: previous shipments stop at the 5 newest, Show all opens the rest', cut[0] === 5 && cut[1] === 'Show all 8 shipments' && cut[2] === 8, cut);
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-pick.png'), (await win.webContents.capturePage()).toPNG());
              // pick the listing that isn't on WFS: the warning and Convert
              await exec(`document.querySelector('#wfsxRight [data-wxpick="wxconv"]').click()`);
              await sleep(200);
              const warn = await exec(`({ warn: !!document.querySelector('#wfsxRight .wfsx-warn'), btn: (document.querySelector('#wfsxRight [data-wx="convert"]') || {}).textContent })`);
              check('wfs popup: a listing not on WFS warns and offers Convert to WFS', warn.warn && warn.btn === 'Convert to WFS', warn);
              await exec(`document.querySelector('#wfsxRight [data-wx="convert"]').click()`);
              await sleep(900);
              const form = await exec(`(() => ({ name: (document.querySelector('[data-wxf="productName"]') || {}).value, brand: (document.querySelector('[data-wxf="brand"]') || {}).value, type: (document.querySelector('[data-wxf="productType"]') || {}).value }))()`);
              check('wfs convert: the form starts from the listing as Walmart has it', form.name === 'Galaxy Tab Test 64GB' && form.brand === 'SAMSUNG' && form.type === 'Tablet Computers', form);
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-convert.png'), (await win.webContents.capturePage()).toPNG());
              await exec(`(() => { const set = (k, v) => { const el = document.querySelector('[data-wxf="' + k + '"]'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
                set('length', '10.6'); set('width', '7'); set('height', '1.9'); set('weight', '1.3'); set('wh', '19'); set('batteryGrams', '70'); set('cells', '1'); set('batteryModel', 'EB-BX216ABY'); set('sdsUrl', 'https://example.com/sds.pdf');
                set('imageUrl', 'https://example.com/a.jpg'); })()`);
              const seenBefore = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="sendConvert"]').click()`);
              await sleep(4500);
              const sentFeed = upsSeen.slice(seenBefore).find(x => x.url === '/v3/feeds?feedType=OMNI_WFS');
              const convState = await exec(`({ step: WX && WX.step, conv: WX && WX.conv && WX.conv.status, cont: !!document.querySelector('#wfsxRight [data-wx="toShip"]') })`);
              let sentBody = null; try { sentBody = JSON.parse(sentFeed.body); } catch { /* checked below */ }
              check('wfs convert: Send to Walmart posts the OMNI_WFS feed and the approval leads on to the shipment',
                !!sentBody && sentBody.SupplierItem[0].Orderable.sku === 'wxconv' && sentBody.SupplierItem[0].Orderable.lithiumIonBatteries.ionBatteryModel === 'EB-BX216ABY'
                && convState.conv === 'APPROVED' && convState.cont, { convState, sentBody });
              // the shipment: 30 units in boxes of 10, confirmed, created at Walmart
              await exec(`document.querySelector('#wfsxRight [data-wx="toShip"]').click()`);
              await sleep(200);
              await exec(`(() => { const u = document.querySelector('[data-wxunits]'); u.value = '30'; u.dispatchEvent(new Event('input', { bubbles: true })); u.dispatchEvent(new Event('change', { bubbles: true })); })()`);
              await sleep(150);
              // Packing wants the box size and weight before Distribution
              await exec(`document.querySelector('#wfsxRight [data-wx="toDist"]').click()`);
              await sleep(100);
              const packMsg = await exec(`({ step: WX.step, msg: (document.querySelector('#wfsxRight .wfsx-msg') || {}).textContent || '' })`);
              await exec(`(() => { const set = (k, v) => { const i = document.querySelector('#wfsxRight [data-wxbox="' + k + '"]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
                set('l', '17'); set('w', '22'); set('h', '13'); set('lb', '24.5'); document.querySelector('#wfsxRight [data-wxprep="LABEL"]').click(); })()`);
              await sleep(100);
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-pack.png'), (await win.webContents.capturePage()).toPNG());
              await exec(`document.querySelector('#wfsxRight [data-wx="toDist"]').click()`);
              await sleep(100);
              await exec(`document.querySelector('#wfsxRight [data-wxits="1"]').click()`);
              await sleep(100);
              for (let i = 0; i < 20 && await exec(`!!(WX.preview && WX.preview.loading)`); i++) await sleep(150);
              const dist = await exec(`({ step: WX.step, its: WX.its, on: (document.querySelector('#wfsxRight .wfsx-dopt.is-on b') || {}).textContent || '',
                text: document.querySelector('#wfsxRight .wfsx-dgrid').textContent.replace(/\\s+/g, ' ') })`);
              check('wfs packing: Continue holds until the box size and weight are in, then Distribution offers ITS',
                packMsg.step === 'pack' && /box size/i.test(packMsg.msg) && dist.step === 'dist' && dist.its === true && /Inventory Transfer/.test(dist.on), { packMsg, dist });
              check('wfs distribution: Walmart\'s preview shows the ITS price and where self-distribution would send it',
                /\$7\.50/.test(dist.text) && /\$0\.25\/unit/.test(dist.text) && /PHL5s, IND3/.test(dist.text) && /Shipments\s*2/.test(dist.text), dist.text);
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-dist.png'), (await win.webContents.capturePage()).toPNG());
              await exec(`document.querySelector('#wfsxRight [data-wx="create"]').click()`);
              await sleep(150);
              const asks = await exec(`({ confirm: !!document.querySelector('#wfsxRight .wfsx-confirm'), btn: document.querySelector('#wfsxRight [data-wx="create"]').textContent })`);
              check('wfs send: Create shipment asks once more before anything goes to Walmart', asks.confirm && asks.btn === 'Yes, create it', asks);
              const before = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="create"]').click()`);
              await sleep(1800);
              const posted = upsSeen.slice(before).find(x => x.url === '/v3/fulfillment/inbound-shipments' && x.method === 'POST');
              let order = null; try { order = JSON.parse(posted.body); } catch { /* checked below */ }
              const done = await exec(`({ step: WX && WX.step, ids: [...document.querySelectorAll('#wfsxRight .wfsx-sch b')].map(b => b.textContent) })`);
              check('wfs send: the inbound order goes to Walmart for the picked listing, the shipment Walmart made is shown',
                !!order && order.orderItems[0].sku === 'wxconv' && order.orderItems[0].itemQty === 30 && order.orderItems[0].vendorPackQty === 3
                && order.orderItems[0].productId === '00195949183522' && /^\d{5}/.test(order.returnAddress.postalCode) && done.step === 'carrier' && done.ids.join(',') === '4400777WFB', { order, done });
              const sum = order && order.shippingSummary && order.shippingSummary.boxes[0];
              check('wfs send: ITS, the item prep and the boxes (sides longest first) go with the order',
                !!sum && order.inboundServices.inventoryTransferService === 'Y' && order.orderItems[0].addOnServices[0].serviceType === 'LABEL'
                && sum.noOfBoxes === 3 && sum.weight === 24.5 && sum.longestSide === 22 && sum.medianSide === 17 && sum.shortestSide === 13 && sum.items[0].unitsPerBox === 10, order);
              check('wfs send: the units come off the warehouse in Linnworks under the item\'s own SKU',
                moved.some(m => m.sku === 'WX-TAB' && m.delta === -30), moved);
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-done.png'), (await win.webContents.capturePage()).toPNG());
              if (process.env.CAPTURE_E2E_SHOT) {
                await exec(`document.querySelector('#wfsxRight [data-wxmode="LTL"]').click()`);
                await sleep(150);
                fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-ltl.png'), (await win.webContents.capturePage()).toPNG());
                await exec(`document.querySelector('#wfsxRight [data-wxmode="PARCEL"]').click()`);
                await sleep(100);
              }
              // Shipping: a small parcel quote for the boxes from Packing, then Review and book
              const q0 = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="getQuote"]').click()`);
              for (let i = 0; i < 20 && await exec(`WX.step !== 'review'`); i++) await sleep(150);
              const qPost = upsSeen.slice(q0).find(x => x.url === '/v3/fulfillment/inbound-shipments-quote');
              let qBody = null; try { qBody = JSON.parse(qPost.body); } catch { /* checked below */ }
              const rv = await exec(`({ step: WX.step, price: (document.querySelector('#wfsxRight .wfsx-qh b') || {}).textContent, carrier: (document.querySelector('#wfsxRight .wfsx-qh span') || {}).textContent })`);
              const pk = qBody && qBody.payload.units[0].unitDetails.shipmentPackages;
              check('wfs shipping: a small parcel quote sends one package per box with the packed size and weight, and Review shows Walmart\'s price',
                !!pk && qBody.payload.quoteType === 'Parcel' && qPost.version === '3.1' && pk.length === 3 && pk[2].packageSequenceNumber === 3 && pk[0].weight === 24.5 && pk[0].length === 17
                && qBody.payload.units[0].destination.postalCode === '92571' && rv.step === 'review' && rv.price === '$31.84' && /FedEx/.test(rv.carrier), { qBody, rv });
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-review.png'), (await win.webContents.capturePage()).toPNG());
              const b0 = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="book"]').click()`);
              await sleep(100);
              const bookAsk = await exec(`({ confirm: (document.querySelector('#wfsxRight .wfsx-confirm') || {}).textContent || '', sent: 0 })`);
              const early = upsSeen.slice(b0).some(x => x.url === '/v3/fulfillment/inbound-shipments-booking');
              await exec(`document.querySelector('#wfsxRight [data-wx="book"]').click()`);
              for (let i = 0; i < 20 && await exec(`!(WX.ship['4400777WFB'] && WX.ship['4400777WFB'].booked)`); i++) await sleep(150);
              const bPost = upsSeen.slice(b0).find(x => x.url === '/v3/fulfillment/inbound-shipments-booking');
              let bBody = null; try { bBody = JSON.parse(bPost.body); } catch { /* checked below */ }
              const booked = await exec(`({ ok: (document.querySelector('#wfsxRight .wfsx-ok b') || {}).textContent || '', labels: !!document.querySelector('#wfsxRight [data-wx="carrierLabels"]') })`);
              check('wfs review: Accept asks once with the price, then books the quote it showed',
                !early && /\$31\.84/.test(bookAsk.confirm) && !!bBody && bBody.payload.bookingDetails.quoteId === 'Q-777' && bBody.payload.bookingDetails.quoteType === 'Parcel'
                && bBody.payload.bookingDetails.unitDetails[0].noOfSingleSkuBoxes === 3 && /Booked with FedEx/.test(booked.ok) && booked.labels, { bookAsk, bBody, booked });
              if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-wfsx-booked.png'), (await win.webContents.capturePage()).toPNG());
              // the carrier labels: asked for, then fetched once Walmart has drawn them
              const l0 = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="carrierLabels"]').click()`);
              for (let i = 0; i < 40 && await exec(`WX.busy`); i++) await sleep(250);
              const lab = upsSeen.slice(l0);
              const labDone = await exec(`({ busy: WX.busy, msg: WX.msg })`);
              check('wfs labels: Carrier labels asks Walmart to draw them, then waits through "still drawing" for the PDF',
                !labDone.busy && !labDone.msg && lab.some(x => x.url === '/v3/fulfillment/generate-label' && JSON.parse(x.body).payload.labelType === 'Carrier')
                && lab.filter(x => x.url.startsWith('/v3/fulfillment/download-label?shipmentId=4400777WFB&labelType=Carrier&labelSize=X4_6')).length === 2, lab.map(x => x.url));
              // Walmart split it in two: Next shipment moves on to the one not booked
              await exec(`(() => { WX.result.shipments.push({ id: '4400778WFB', shipTo: 'PHL5s · Greencastle, PA', address: '', to: { name: 'PHL5s', line1: '1 Antrim Way', city: 'Greencastle', state: 'PA', zip: '17225' }, eta: '2026-11-20', items: [{ sku: 'wxconv', qty: 10 }] }); wxRender(); })()`);
              const nextBtn = await exec(`!!document.querySelector('#wfsxRight [data-wx="nextShipment"]')`);
              await exec(`document.querySelector('#wfsxRight [data-wx="nextShipment"]').click()`);
              await sleep(100);
              const tab2 = await exec(`({ tab: WX.tab, step: WX.step, tabs: [...document.querySelectorAll('#wfsxRight .wfsx-tabs button')].map(b => b.textContent.trim()), id: (document.querySelector('#wfsxRight .wfsx-sch b') || {}).textContent })`);
              check('wfs shipments: with two shipments, Next shipment opens the one still to book, tabs mark the booked one',
                nextBtn && tab2.tab === 1 && tab2.step === 'carrier' && tab2.id === '4400778WFB' && tab2.tabs.join('|') === 'Shipment 1 ✓|Shipment 2', tab2);
              // your own carrier: the tracking numbers go to Walmart
              await exec(`document.querySelector('#wfsxRight [data-wxmode="OWN"]').click()`);
              await sleep(100);
              await exec(`(() => { const t = document.querySelector('#wfsxRight [data-wxsf="tracking"]'); t.value = '1Z999AA10123456784\\n1Z999AA10123456785'; t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
              const t0 = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="saveTracking"]').click()`);
              for (let i = 0; i < 20 && await exec(`!(WX.ship['4400778WFB'] && WX.ship['4400778WFB'].booked)`); i++) await sleep(150);
              const tPost = upsSeen.slice(t0).find(x => x.url === '/v3/fulfillment/shipment-tracking');
              let tBody = null; try { tBody = JSON.parse(tPost.body); } catch { /* checked below */ }
              const allDone = await exec(`!!document.querySelector('#wfsxRight [data-wx="close"].btn-primary')`);
              check('wfs own carrier: the tracking numbers go on the shipment at Walmart, and with both shipments done the popup offers Done',
                !!tBody && tBody.shipmentId === '4400778WFB' && tBody.carrierName === 'UPS' && tBody.trackingInfo.join(',') === '1Z999AA10123456784,1Z999AA10123456785' && allDone, { tBody, allDone });
              // back on the booked one: Cancel booking asks once, then undoes it at Walmart
              await exec(`document.querySelector('#wfsxRight [data-wxtab="0"]').click()`);
              await sleep(100);
              await exec(`(() => { WX.step = 'review'; wxRender(); })()`);
              const c0 = upsSeen.length;
              await exec(`document.querySelector('#wfsxRight [data-wx="cancelBooking"]').click()`);
              await sleep(100);
              const cEarly = upsSeen.slice(c0).some(x => x.method === 'DELETE');
              await exec(`document.querySelector('#wfsxRight [data-wx="cancelBooking"]').click()`);
              for (let i = 0; i < 20 && await exec(`!!(WX.ship['4400777WFB'] && WX.ship['4400777WFB'].booked)`); i++) await sleep(150);
              const del = upsSeen.slice(c0).find(x => x.method === 'DELETE');
              const afterCancel = await exec(`({ step: WX.step, quote: !!document.querySelector('#wfsxRight [data-wx="getQuote"]') })`);
              check('wfs cancel booking: asks once, then cancels the booking at Walmart and goes back to Shipping',
                !cEarly && !!del && del.url === '/v3/fulfillment/inbound-shipments-booking?shipmentId=4400777WFB&mode=Parcel' && del.version === '3.1'
                && afterCancel.step === 'carrier' && afterCancel.quote, { del, afterCancel });
              // LTL: pallets, pickup day and contact in the quote; the booking carries them back
              const lq0 = upsSeen.length;
              const ltl = await exec(`api.wfsxQuote({ shipmentId: '4400778WFB', mode: 'LTL', to: { name: 'PHL5s', line1: '1 Antrim Way', city: 'Greencastle', state: 'PA', zip: '17225' },
                boxes: [{ n: 12, l: 22, w: 17, h: 13, lb: 44 }], pallets: 1, stackable: false, pl: 48, pw: 40, ph: 50, plb: 570, value: 4200, ready: '2026-11-12',
                contact: { name: 'Imran Test', phone: '(973) 555-0100', email: 'ops@example.com' } })`);
              const ltlBook = await exec(`api.wfsxBook({ shipmentId: '4400778WFB' })`);
              const lqBody = JSON.parse((upsSeen.slice(lq0).find(x => x.url === '/v3/fulfillment/inbound-shipments-quote') || { body: 'null' }).body);
              const lbBody = JSON.parse((upsSeen.slice(lq0).find(x => x.url === '/v3/fulfillment/inbound-shipments-booking' && x.method === 'POST') || { body: 'null' }).body);
              const lu = lqBody && lqBody.payload.units[0];
              const bd = lbBody && lbBody.payload.bookingDetails;
              check('wfs LTL: the quote carries the pallet, the warehouse and the pickup window; the booking carries the contact and the pickup day',
                ltl.ok && ltlBook.ok && lqBody.payload.quoteType === 'LTL' && lu.unitDetails.totalPalletCount === 1 && lu.unitDetails.noOfSingleSkuBoxes === 12
                && lu.unitDetails.shipmentPackages[0].isStackable === false && lu.unitDetails.shipmentPackages[0].weight === 570 && lu.unitDetails.declaredValue === 4200
                && lu.destination.postalCode === '17225' && /^2026-11-1[12]T/.test(lqBody.payload.pickUpFromDate)
                && bd.quoteType === 'LTL' && bd.quoteId === 'Q-777' && bd.pickupDetails.pickupDateInfo[0].pickupDate === '2026-11-12'
                && bd.shipperInfo.contactInfo.primaryContactPhoneNumber === '9735550100' && bd.shipperInfo.firstName === 'Imran' && bd.locations.destination.postalCode === '17225',
                { lqBody, lbBody, ltl, ltlBook });
              const bad = await exec(`api.wfsxQuote({ shipmentId: '4400778WFB', mode: 'LTL', to: { line1: '1 Antrim Way', zip: '17225' }, boxes: [{ n: 12, l: 22, w: 17, h: 13, lb: 44 }], pallets: 1, ph: 50, plb: 570, ready: '2026-11-12', contact: { name: 'X' } })`);
              check('wfs LTL: a quote without the pickup contact\'s phone and email is stopped before Walmart sees it', !bad.ok && /contact/i.test(bad.error), bad);
              await exec(`document.getElementById('wfsxDialog').close()`);
            } finally {
              Object.assign(lwMod.LinnworksClient.prototype, { getChannelSkus: keep.gcs, getMappingChannels: keep.gmc, getChannelItems: keep.gci, changeStockLevels: keep.csl });
              void wmP;
            }
          }
        } finally {
          lwMod.LinnworksClient.prototype.findOrderForLabel = realFind;
          wmMod.WalmartClient.testHost = '';
        }
      } finally {
        upsMod.UpsClient.testHost = '';
        fake.close();
      }
    }

    // Settings in groups (owner 2026-10-20, variants/settings-organized.html); Grok Bot added with Listings
    {
      const res = await exec(`(async () => {
        await openSettings('general');
        const shown = () => [...document.querySelectorAll('#setPane .set-sec')].filter(x => !x.hidden).map(x => x.dataset.p);
        const out = { groups: [...document.querySelectorAll('#setNav [data-p]')].map(b => b.textContent.trim()), first: shown(), upsHidden: !$('setUpsName0').offsetParent };
        document.querySelector('#setNav [data-p="shipping"]').click();
        out.after = shown(); out.on = document.querySelector('#setNav .is-on').dataset.p; out.upsShown = !!$('setUpsName0').offsetParent;
        $('settingsDialog').close();
        await openSettings();
        out.reopened = shown();
        $('settingsDialog').close();
        return out;
      })()`);
      check('settings: groups in a sidebar, one on screen, the pick stays for the session',
        res && res.groups.join() === 'General,Linnworks,Shipping,Stock,Returns,Grok Bot,Advanced' && res.first.join() === 'general' && res.upsHidden
        && res.after.join() === 'shipping' && res.on === 'shipping' && res.upsShown && res.reopened.join() === 'shipping', res);
    }

    // Deleting an order line cancels the order in Linnworks too, after a
    // warning that names it (owner 2026-12-01). Linnworks is faked at the
    // client: a small order book that findOpenOrder reads and cancelOrder
    // empties, so every path runs without a real order.
    {
      const lwMod = require('./linnworks');
      const P = lwMod.LinnworksClient.prototype;
      const keep = { find: P.findOpenOrder, cancel: P.cancelOrder, locs: P.getLocations, list: P.listOpenOrders, inv: P.listInventory };
      const was = await exec('api.getConfig()');
      const book = new Map(); // order id -> { reference, locationId, items }
      const cancels = [];
      let cancelMode = 'ok'; // 'ok' | 'locked' (Linnworks refuses) | 'ignored' (answers, cancels nothing)
      const shape = (id, o) => ({ orderId: id, numOrderId: 100000 + cancels.length, reference: o.reference, source: 'TEMU', items: o.items, shippingInfo: {} });
      P.getLocations = async () => [{ id: 'LOC-W', name: 'Digital World Shop' }, { id: 'LOC-D', name: 'DropShip' }, { id: 'LOC-F', name: 'WFS FULFILLED' }];
      P.findOpenOrder = async (reference, fc, wantId) => {
        // like the real one: the wanted part if it is there, else the first hit, which may be only a near match
        const hits = [...book.entries()].filter(([, o]) => o.locationId === fc && String(o.reference).startsWith(String(reference)));
        const hit = (wantId && hits.find(([id]) => id === wantId)) || hits[0];
        return hit ? shape(hit[0], hit[1]) : null;
      };
      P.cancelOrder = async (orderId, fc, note) => {
        cancels.push({ orderId, fc, note });
        if (cancelMode === 'locked') throw new Error('Order is locked');
        if (cancelMode === 'ok') book.delete(orderId);
        return 'Order cancelled';
      };
      const line = (sku, quantity) => [{ rowId: 'r', stockItemId: 's', sku, title: sku, quantity, isService: false, unlinked: false }];
      // origin '': the importer's sweep of untouched imported lines leaves these alone
      const mk = (orderNumber, lwOrderId) => db.createRow({ channel: 'temu', orderNumber, origin: '', lwOrderId });
      // the importer may run while Linnworks is faked: every imported line the
      // suite still holds stays "open", so its sweep removes none of them
      const held = db.untouchedImportedRows().map((x, i) => ({ orderId: x.lw_order_id || `HELD-${i}`, numOrderId: 0, reference: x.order_number, source: x.channel, items: [] }));
      let stale = [];
      P.listOpenOrders = async (fc) => (fc === 'LOC-W' ? [...held, ...stale] : []);
      P.listInventory = async () => [];
      try {
        await exec(`showPage('capture')`);
        await exec(`api.setConfig(${JSON.stringify({ captureOnly: false, dryRun: false, linnworks: { applicationId: 'APP-E2E', locationId: 'LOC-W', locationName: 'Digital World Shop' } })}).then(() => refresh())`);

        // the warning names the open order; Keep order changes nothing
        const a = mk('PO-211-9000000000001', 'OID-1');
        book.set('OID-1', { reference: 'PO-211-9000000000001', locationId: 'LOC-W', items: line('X135-64GB-GRAY', 2) });
        let chk = await exec(`api.deleteRowCheck(${a.id})`);
        check('row delete: the check finds the line\'s open Linnworks order, its items and where it sits',
          chk.ok && chk.mode === 'cancel' && chk.order.orderId === 'OID-1' && chk.order.locationId === 'LOC-W' && chk.order.locationName === 'Digital World Shop'
            && JSON.stringify(chk.order.items) === JSON.stringify([{ sku: 'X135-64GB-GRAY', qty: 2 }]), chk);
        await exec('refresh()');
        const uiJs = `({ open: $('rowDelDialog').open, title: $('rdelTitle').textContent, facts: $('rdelFacts').textContent.replace(/\\s+/g, ' ').trim(),
          go: $('rdelGo').textContent, goOff: $('rdelGo').disabled, keep: $('rdelKeep').textContent, focus: document.activeElement && document.activeElement.id, toast: $('toast').hidden ? '' : $('toast').textContent })`;
        const ui = () => exec(uiJs);
        // read in the same breath as the click: the check has not answered yet
        const first = await exec(`document.querySelector('#rowsBody tr[data-id="${a.id}"] [data-act="del"]').click(); ${uiJs}`);
        check('row delete: the trash opens the warning at once, still checking, with nothing to press but Keep',
          first.open && /Checking Linnworks/.test(first.facts) && first.goOff && first.focus === 'rdelKeep', first);
        await sleep(400);
        let d = await ui();
        check('row delete: the warning is the question with the PO# in it and one line (cancelled in Linnworks too, can\'t be undone), and Keep holds the focus',
          d.open && d.title === 'Cancel order PO-211-9000000000001?' && d.facts === "Cancels it in Linnworks too. Can't be undone."
            && d.go === 'Cancel order' && !d.goOff && d.keep === 'Keep' && d.focus === 'rdelKeep', d);
        if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-row-delete.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`$('rdelKeep').click()`);
        check('row delete: Keep closes the warning and touches nothing', !(await ui()).open && !!db.getRow(a.id) && cancels.length === 0 && book.has('OID-1'), cancels);

        // confirming cancels that order, reads it back, then drops the line
        await exec(`document.querySelector('#rowsBody tr[data-id="${a.id}"] [data-act="del"]').click()`);
        await sleep(400);
        await exec(`$('rdelGo').click()`);
        await sleep(500);
        d = await ui();
        check('row delete: confirming cancels that order at its location, labelled as from DWS Stock, and the line goes',
          cancels.length === 1 && cancels[0].orderId === 'OID-1' && cancels[0].fc === 'LOC-W' && /^Cancelled from DWS Stock/.test(cancels[0].note)
            && db.getRow(a.id) === null && !d.open && /PO-211-9000000000001 cancelled in Linnworks and deleted/.test(d.toast), { cancels, d });

        // an order list fetched before the cancel must not bring the line back
        stale = [
          { orderId: 'OID-1', numOrderId: 1, reference: 'PO-211-9000000000001', source: 'TEMU', items: [] },
          { orderId: 'OID-NEW', numOrderId: 2, reference: 'PO-211-9000000000002', source: 'TEMU', items: [] },
        ];
        await exec('api.refreshOrders()');
        const fresh = db.findByOrderNumber('PO-211-9000000000002');
        check('row delete: a stale order list still carrying the cancelled order does not put its line back (other orders still import)',
          !!fresh && db.findByOrderNumber('PO-211-9000000000001') === null, { fresh: !!fresh });
        // an order the missed-Walmart-orders check is adding has shipped already:
        // open for a few seconds, it must never become a line to pack
        stale = [
          { orderId: 'OID-MISSED', numOrderId: 3, reference: '129139990000077', source: 'WALMART MISSED', items: [] },
          { orderId: 'OID-NEW3', numOrderId: 4, reference: 'PO-211-9000000000003', source: 'TEMU', items: [] },
        ];
        await exec('api.refreshOrders()');
        const fresh3 = db.findByOrderNumber('PO-211-9000000000003');
        check('missed walmart orders: an order being added by the check never becomes a line to pack (other orders still import)',
          !!fresh3 && db.findByOrderNumber('129139990000077') === null, { fresh3: !!fresh3 });
        if (fresh3) db.deleteRow(fresh3.id);
        stale = [];
        if (fresh) db.deleteRow(fresh.id);

        // Linnworks refuses, or answers without cancelling: the line stays
        const b = mk('PO-211-9000000000003', 'OID-3');
        book.set('OID-3', { reference: 'PO-211-9000000000003', locationId: 'LOC-W', items: line('X230-256GB-GRAY', 1) });
        cancelMode = 'locked';
        let r = await exec(`api.deleteRow(${b.id}, { cancelOrderId: 'OID-3', locationId: 'LOC-W' })`);
        check('row delete: when Linnworks refuses the cancel the line is kept and the reason is shown', !r.ok && /Order is locked/.test(r.error) && !!db.getRow(b.id), r);
        cancelMode = 'ignored';
        r = await exec(`api.deleteRow(${b.id}, { cancelOrderId: 'OID-3', locationId: 'LOC-W' })`);
        check('row delete: an order Linnworks still lists as open after the cancel keeps its line', !r.ok && /still lists the order as open/.test(r.error) && !!db.getRow(b.id), r);
        cancelMode = 'ok';

        // the order moved since the warning: nothing is cancelled, and the next check finds it again
        book.get('OID-3').locationId = 'LOC-D';
        const before = cancels.length;
        r = await exec(`api.deleteRow(${b.id}, { cancelOrderId: 'OID-3', locationId: 'LOC-W' })`);
        chk = await exec(`api.deleteRowCheck(${b.id})`);
        check('row delete: an order that moved since the warning is not cancelled blind; the next check finds it where it is now',
          !r.ok && /changed in Linnworks/.test(r.error) && cancels.length === before && !!db.getRow(b.id) && chk.mode === 'cancel' && chk.order.locationId === 'LOC-D' && chk.order.locationName === 'DropShip', { r, chk });

        // dry run writes nothing to Linnworks, even if asked to
        await exec(`api.setConfig({ dryRun: true })`);
        chk = await exec(`api.deleteRowCheck(${b.id})`);
        r = await exec(`api.deleteRow(${b.id}, { cancelOrderId: 'OID-3', locationId: 'LOC-D' })`);
        check('row delete: with Dry run on only the line would go, and a cancel is refused', chk.mode === 'line' && chk.why === 'dryRun' && !r.ok && cancels.length === before && !!db.getRow(b.id), { chk, r });
        await exec(`api.setConfig({ dryRun: false })`);

        // not open in Linnworks: only the line goes, and nothing is cancelled
        const c = mk('PO-211-9000000000004', 'OID-4');
        chk = await exec(`api.deleteRowCheck(${c.id})`);
        await exec('refresh()');
        await exec(`document.querySelector('#rowsBody tr[data-id="${c.id}"] [data-act="del"]').click()`);
        await sleep(400);
        d = await ui();
        check('row delete: an order Linnworks no longer lists gets the plain warning, and only its line goes',
          chk.mode === 'line' && chk.why === 'notOpen' && d.title === 'Delete line PO-211-9000000000004?'
            && d.facts === 'It is no longer open in Linnworks, so only this line is removed.' && d.go === 'Delete line' && d.keep === 'Keep', { chk, d });
        await exec(`$('rdelGo').click()`);
        await sleep(300);
        check('row delete: deleting that line cancels nothing', db.getRow(c.id) === null && cancels.length === before && !(await ui()).open, cancels);

        // a near match on the PO# is not this order
        const n = mk('PO-211-900000000000', '');
        book.set('OID-NEAR', { reference: 'PO-211-9000000000005', locationId: 'LOC-W', items: line('X135-64GB-GRAY', 1) });
        chk = await exec(`api.deleteRowCheck(${n.id})`);
        check('row delete: an open order whose PO# only starts the same is never offered for cancelling', chk.mode === 'line' && chk.why === 'notOpen', chk);
        book.delete('OID-NEAR');
        db.deleteRow(n.id);

        // split orders: a line never cancels its sibling's part
        const s1 = mk('PO-211-9000000000006', 'P-1');
        const s2 = mk('PO-211-9000000000006', 'P-2');
        book.set('P-2', { reference: 'PO-211-9000000000006', locationId: 'LOC-D', items: line('X135-64GB-GRAY', 1) });
        const c1 = await exec(`api.deleteRowCheck(${s1.id})`);
        const c2 = await exec(`api.deleteRowCheck(${s2.id})`);
        check('row delete: a split order\'s line whose own part is gone does not offer the other line\'s part',
          c1.mode === 'line' && c1.why === 'notOpen' && c2.mode === 'cancel' && c2.order.orderId === 'P-2', { c1, c2 });
        db.deleteRow(s1.id); db.deleteRow(s2.id); book.delete('P-2');

        // an order at WFS FULFILLED is Walmart's to ship and cancel: never offered
        const w = mk('PO-211-9000000000008', '');
        book.set('OID-W', { reference: 'PO-211-9000000000008', locationId: 'LOC-F', items: line('X135-64GB-GRAY', 1) });
        chk = await exec(`api.deleteRowCheck(${w.id})`);
        check('row delete: an order at a location the order list leaves out (WFS FULFILLED) is not offered for cancelling',
          chk.mode === 'line' && chk.why === 'excluded' && chk.locationName === 'WFS FULFILLED', chk);
        db.deleteRow(w.id); book.delete('OID-W');

        // the order's id changed in Linnworks (no other line owns the new one): still found
        const o = mk('PO-211-9000000000007', 'OLD-ID');
        book.set('NEW-ID', { reference: 'PO-211-9000000000007', locationId: 'LOC-W', items: line('X135-64GB-GRAY', 1) });
        chk = await exec(`api.deleteRowCheck(${o.id})`);
        check('row delete: the one open order under the PO# is found even when the line holds an old order id', chk.mode === 'cancel' && chk.order.orderId === 'NEW-ID', chk);
        db.deleteRow(o.id); db.deleteRow(b.id); book.clear();
      } finally {
        Object.assign(P, { findOpenOrder: keep.find, cancelOrder: keep.cancel, getLocations: keep.locs, listOpenOrders: keep.list, listInventory: keep.inv });
        await exec(`api.setConfig(${JSON.stringify({ captureOnly: !!was.captureOnly, dryRun: !!was.dryRun, linnworks: { applicationId: was.linnworks.applicationId || '', locationId: was.linnworks.locationId || '', locationName: was.linnworks.locationName || '' } })}).then(() => refresh())`);
      }
    }

    // Browser access (owner 2026-10-20): the whole app at localhost, locked to
    // this computer, a private key and the page's own origin
    {
      const http = require('node:http');
      const { BrowserWindow } = require('electron');
      const req = (opts, body) => new Promise((resolve) => {
        const r = http.request({ host: '127.0.0.1', port: 47391, method: 'GET', ...opts }, (res) => {
          let data = ''; res.on('data', c => { data += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
        });
        r.on('error', (e) => resolve({ status: 0, headers: {}, body: '', error: e.code }));
        if (body) r.write(body);
        r.end();
      });
      await exec(`api.setConfig({ web: { enabled: true } })`);
      await sleep(500);
      const info = await exec('api.webInfo()');
      const key = (String(info.url).match(/\?k=([0-9a-f]+)/) || [])[1] || '';
      check('web: switched on, serving a link with a long private key', info.running && key.length === 48 && /^http:\/\/localhost:47391\/\?k=/.test(info.url), info);
      const host = { Host: 'localhost:47391' };
      let r = await req({ path: '/', headers: host });
      check('web: no key, no app', r.status === 401 && !r.body.includes('renderer.js'), r.status);
      r = await req({ path: '/?k=nope', headers: host });
      check('web: a wrong key is refused', r.status === 401, r.status);
      r = await req({ path: `/?k=${key}`, headers: host });
      const cookie = String((r.headers['set-cookie'] || [])[0] || '').split(';')[0];
      check('web: the right key becomes a strict, script-proof cookie and a clean address',
        r.status === 302 && r.headers.location === '/' && /HttpOnly/.test(r.headers['set-cookie']) && /SameSite=Strict/.test(r.headers['set-cookie']), r.headers);
      r = await req({ path: '/', headers: { ...host, Cookie: cookie } });
      check('web: with the cookie, the app itself (bridge included)', r.status === 200 && r.body.includes('/web-bridge.js') && r.headers['x-frame-options'] === 'DENY', r.status);
      r = await req({ path: '/', headers: { Host: 'evil.example:47391', Cookie: cookie } });
      check('web: a page posing under another host name is refused (DNS rebinding)', r.status === 403, r.status);
      const call = (ch, origin, body = '[]') => req({ method: 'POST', path: `/ipc/${ch}`, headers: { ...host, Cookie: cookie, 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) } }, body);
      r = await call('web:info', 'https://evil.example');
      check('web: actions from another site are refused', r.status === 403, r.status);
      r = await call('web:info', 'http://localhost:47391');
      check('web: actions from the page itself run the app\'s own handlers', r.status === 200 && JSON.parse(r.body).value.running === true, r.body);
      r = await call('web:newKey', 'http://localhost:47391');
      check('web: a new link can only be made on the desktop', JSON.parse(r.body).value.ok === false, r.body);
      r = await req({ path: '/..%2fmain%2fmain.js', headers: { ...host, Cookie: cookie } });
      check('web: nothing outside the app\'s pages is served', r.status === 404, r.status);

      // Download PDF (owner 2026-10-20): an existing label, read-only, behind the key
      const PNG1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const sample = db.shipLabelAdd({ kind: 'return', reference: 'SAMPLE-PO-1001', fromPo: true, accountId: 'a', accountName: 'Sample UPS',
        serviceCode: '03', serviceName: 'UPS Ground', tracking: '1ZSAMPLE0000000001', cost: 9.1, value: 50, weight: 1, labelGif: PNG1 });
      const voidedSample = db.shipLabelAdd({ kind: 'ship', reference: 'SAMPLE-PO-1002', fromPo: true, accountId: 'a', accountName: 'Sample UPS',
        serviceCode: '03', serviceName: 'UPS Ground', tracking: '1ZSAMPLE0000000002', cost: 9.1, labelGif: PNG1 });
      db.shipLabelVoid(voidedSample.id);
      const before = JSON.stringify(db.shipLabelGet(sample.id));
      const labelCount = db.shipLabelList({ limit: 5000 }).length;
      const pdfOk = (x, name) => x.status === 200 && x.headers['content-type'] === 'application/pdf'
        && x.headers['content-disposition'] === `attachment; filename="${name}"` && String(x.body).startsWith('%PDF');
      r = await req({ path: `/labels/${sample.id}/pdf`, headers: { ...host, Cookie: cookie } });
      check('web: Download PDF serves the existing label as an attachment named return-<PO>.pdf', pdfOk(r, 'return-SAMPLE-PO-1001.pdf'), { status: r.status, headers: r.headers });
      r = await req({ path: '/labels/pdf?tracking=1zsample0000000001', headers: { ...host, Cookie: cookie } });
      const byTracking = pdfOk(r, 'return-SAMPLE-PO-1001.pdf');
      r = await req({ path: '/labels/pdf?po=SAMPLE-PO-1001', headers: { ...host, Cookie: cookie } });
      check('web: the same PDF by tracking number or by PO#', byTracking && pdfOk(r, 'return-SAMPLE-PO-1001.pdf'), r.status);
      r = await req({ path: `/labels/${sample.id}/pdf`, headers: host });
      check('web: Download PDF needs the key like everything else', r.status === 401 && !String(r.body).startsWith('%PDF'), r.status);
      r = await req({ path: '/labels/pdf?tracking=1ZNOTHERE000000000', headers: { ...host, Cookie: cookie } });
      const missing = r.status === 404 && /No label found/.test(JSON.parse(r.body).error);
      r = await req({ path: '/labels/pdf?tracking=1ZSAMPLE0000000002', headers: { ...host, Cookie: cookie } });
      const voidedByTracking = r.status === 404;
      r = await req({ path: `/labels/${voidedSample.id}/pdf`, headers: { ...host, Cookie: cookie } });
      check('web: a missing or voided label answers with a clear error, no file', missing && voidedByTracking && r.status === 410 && /voided/.test(JSON.parse(r.body).error), r.body);
      r = await req({ method: 'POST', path: `/labels/${sample.id}/pdf`, headers: { ...host, Cookie: cookie, Origin: 'http://localhost:47391' } });
      check('web: Download PDF is read-only: no POST, and the label and the label count are unchanged',
        r.status === 405 && JSON.stringify(db.shipLabelGet(sample.id)) === before && db.shipLabelList({ limit: 5000 }).length === labelCount, r.status);
      // a real browser page: the whole app renders and follows live updates
      const bw = new BrowserWindow({ show: false, width: 1300, height: 900, webPreferences: { contextIsolation: true, sandbox: true } });
      const webLog = [];
      bw.webContents.on('console-message', (...a) => webLog.push(a.map(x => (x && x.message) || x).join(' ').slice(0, 300)));
      try {
        await bw.loadURL(info.url);
        await sleep(2500);
        const page = await bw.webContents.executeJavaScript(`(async () => {
          window.__got = 0; api.on('state:changed', () => { window.__got++; });
          const st = await api.getState();
          return { web: !!window.__DWS_WEB__, rows: st.rows.length, tabs: !!document.getElementById('tabShip'), url: location.href, rendered: (showPage('capture'), render(), document.querySelectorAll('#rowsBody tr').length), dockHidden: getComputedStyle(document.getElementById('bDock')).display === 'none' };
        })()`, true);
        await exec(`api.setConfig({})`); // any change pushes state to every window
        await sleep(800);
        const got = await bw.webContents.executeJavaScript('window.__got', true);
        check('web: the app runs in a browser page, key gone from the address, live updates arrive',
          page.web && page.rows > 0 && page.tabs && page.rendered === page.rows && page.dockHidden && page.url === 'http://localhost:47391/' && got > 0, { ...page, got, webLog: webLog.filter(l => !/Content Security Policy/.test(l)).slice(0, 8) });
        // opened with Overview ticked, the other tabs still show (owner 2026-12-22),
        // and the page takes the desktop's look unless it was changed here
        const look0 = await exec(`(() => { const v = [localStorage.getItem('uiMenu'), localStorage.getItem('uiTheme')]; localStorage.setItem('uiMenu', 'left'); localStorage.setItem('uiTheme', 'dark'); return v; })()`);
        const pages0 = JSON.stringify((await exec('api.getState()')).pages || {});
        await exec(`api.setConfig({ pages: { overview: true, stock: true } })`);
        const reopen = async () => { await bw.loadURL('http://localhost:47391/'); await sleep(1500); };
        await reopen();
        const ov = await bw.webContents.executeJavaScript(`({ page: activePage, tabs: !document.getElementById('pageTabs').hidden && !document.getElementById('tabStock').hidden,
          side: [...document.querySelectorAll('#snGroups .sn-grp')].filter(b => b.offsetParent).length, menu: document.documentElement.dataset.menu, theme: document.documentElement.dataset.theme })`, true);
        check('web: opened on Overview, every other tab still shows', ov.page === 'overview' && ov.tabs && ov.side > 2, ov);
        check('web: opens with the desktop window\'s menu and theme', ov.menu === 'left' && ov.theme === 'dark', ov);
        await bw.webContents.executeJavaScript(`window.uiTheme.set('light')`, true);
        await reopen();
        const own = await bw.webContents.executeJavaScript('document.documentElement.dataset.theme', true);
        check('web: a theme picked in the browser stays its own', own === 'light', own);
        await exec(`(() => { const v = ${JSON.stringify(look0)}; ['uiMenu', 'uiTheme'].forEach((k, i) => (v[i] === null ? localStorage.removeItem(k) : localStorage.setItem(k, v[i]))); })()`);
        await bw.webContents.executeJavaScript(`['uiMenu', 'uiTheme', 'desk:uiMenu', 'desk:uiTheme'].forEach(k => localStorage.removeItem(k))`, true);
        await exec(`api.setConfig({ pages: ${pages0} })`);
        // the Labels list's Download PDF link: a real browser download
        const dlDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'dws-dl-'));
        const downloaded = new Promise((resolve) => {
          bw.webContents.session.once('will-download', (_ev, item) => {
            const to = path.join(dlDir, item.getFilename());
            item.setSavePath(to);
            item.once('done', (_e2, st) => resolve({ state: st, name: item.getFilename(), to }));
          });
          setTimeout(() => resolve({ state: 'timeout' }), 8000);
        });
        const link = await bw.webContents.executeJavaScript(`(async () => {
          sp.logDays = 30; await spLoadLog();
          const a = document.querySelector('#spLogBody tr[data-id="${sample.id}"] [data-testid="label-download-pdf"]');
          const v = document.querySelector('#spLogBody tr[data-id="${voidedSample.id}"] [data-testid="label-download-pdf"]');
          const text = a ? a.textContent : '';
          if (a) a.click();
          return { link: !!a, text, href: a ? a.getAttribute('href') : '', po: a ? a.dataset.po : '', voidedLink: !!v,
            keeps: !!document.querySelector('#spLogBody tr[data-id="${sample.id}"] [data-act="pdf"]') && !!document.querySelector('#spLogBody tr[data-id="${sample.id}"] [data-act="print"]') };
        })()`, true);
        const dl = await downloaded;
        const file = dl.to && fs.existsSync(dl.to) ? fs.readFileSync(dl.to) : Buffer.alloc(0);
        check('web: Download PDF in Ship › Labels downloads return-<PO>.pdf; Reprint and PDF stay; none on a voided label',
          link.link && link.text === 'Download PDF' && link.href === `/labels/${sample.id}/pdf` && link.po === 'SAMPLE-PO-1001' && link.keeps && !link.voidedLink
          && dl.state === 'completed' && dl.name === 'return-SAMPLE-PO-1001.pdf' && file.subarray(0, 4).toString() === '%PDF', { link, dl: { state: dl.state, name: dl.name }, size: file.length });
        const desk = await exec(`(async () => { sp.logDays = 30; await spLoadLog(); return !!document.querySelector('#spLogBody [data-testid="label-download-pdf"]'); })()`);
        check('web: the desktop window keeps its own PDF button, no browser link', desk === false, desk);
      } finally {
        bw.destroy();
      }
      await exec(`api.setConfig({ web: { enabled: false } })`);
      await sleep(400);
      r = await req({ path: '/', headers: host });
      check('web: switched off, nothing is listening', r.status === 0, r);
    }

    // Office server (owner 2026-11-18): off by default; ticking it runs the
    // shared database inside this app; a check of a folder changes nothing;
    // bringing the folder in fills the server, and only once
    {
      const officeserver = require('./officeserver');
      const { makeDemoFolder } = require('../../server/demo-folder');
      const port = 18790 + Math.floor(Math.random() * 500);
      const get = async (p) => {
        try { const r = await fetch(`http://127.0.0.1:${port}${p}`); return { status: r.status, text: await r.text() }; }
        catch (e) { return { status: 0, text: String(e.message) }; }
      };
      let v = await exec('api.serverInfo()');
      check('server: off by default, nothing running', !!v && v.ok && !v.enabled && !v.running, v);
      check('server: Settings carries the Office server controls',
        await exec(`!!document.getElementById('setSrvOn') && !!document.getElementById('setSrvCheck') && document.getElementById('setSrvRow').hidden`));
      await exec(`api.setConfig(${JSON.stringify({ server: { enabled: true, port } })})`);
      await sleep(600);
      v = await exec('api.serverInfo()');
      check('server: ticked, it runs and names an address for the other computers',
        v.running && !v.error && v.addresses.length > 0 && v.addresses[0].endsWith(`:${port}`), v);
      const page = await get('/');
      const state = await get('/api/state');
      check('server: its page and its sign-in answer on that port',
        page.status === 200 && page.text.includes('DWS Server') && state.status === 200 && JSON.parse(state.text).needsSetup === true, { page: page.status, state });
      const demo = makeDemoFolder(path.join(app.getPath('temp'), `dws-e2e-folder-${Date.now()}`));
      const before = fs.readdirSync(demo).length;
      const chk = officeserver.check(demo, { return: 14 });
      v = await exec('api.serverInfo()');
      check('server: Check reads a folder and changes nothing',
        chk.ok && /Returns\s+14/.test(chk.text) && chk.text.includes('Nothing was changed') && v.records === 0 && fs.readdirSync(demo).length === before, { chk, records: v.records });
      check('server: the short summary says what was read, that returns match, and flags only what needs a look',
        chk.summary.lines.length === 3 && /^Read \d+ files/.test(chk.summary.lines[0]) && /^64 records: Returns 14 · Stock 19 · Orders 26 · Recovery 5$/.test(chk.summary.lines[1])
          && chk.summary.lines[2] === 'Returns match DWS Stock on this computer (14).' && chk.summary.issues.length === 1 && /line still being written/.test(chk.summary.issues[0])
          && officeserver.check(demo, { return: 9 }).summary.issues.some(t => /Returns differ: 14 here, 9 in DWS Stock/.test(t))
          && /Left over from a removed feature/.test(chk.text), chk.summary);
      const inn = officeserver.bringIn(demo, {});
      v = await exec('api.serverInfo()');
      const again = officeserver.bringIn(demo, {});
      const after = await exec('api.serverInfo()');
      check('server: Bring it in fills the server; a second time adds nothing',
        inn.ok && v.records === 64 && again.ok && after.records === v.records, { inn, records: v.records, after: after.records });
      // the automatic top-up from the Drive folder runs with the server
      // (its rules are checked in server/test-server.js); one look now
      // must leave a time or say plainly why it could not look
      const looked = await officeserver.topUpNow();
      check('server: while it runs it keeps itself up to date from the Drive folder',
        !!after.topUp && after.topUp.on === true && !!looked && (!!looked.lastCheck || /Drive folder/.test(looked.error)), { topUp: after.topUp, looked });
      // a second backup folder, and a password reset from the server computer
      const bdir = path.join(app.getPath('temp'), `dws-e2e-backup-${Date.now()}`);
      await exec(`api.setConfig(${JSON.stringify({ server: { backupDir: bdir } })})`);
      await sleep(600);
      const bk = await exec('api.serverBackupNow()');
      const copies = fs.existsSync(bdir) ? fs.readdirSync(bdir) : [];
      check('server: Back up now puts a second copy in the chosen folder',
        bk.ok && bk.running && !!bk.lastBackup && bk.backupDir === bdir && copies.length === 1 && /^dws-server-.*\.sqlite$/.test(copies[0]) && bk.records === after.records, { bk, copies });
      const post = async (p, body) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.status; };
      await post('/api/setup', { username: 'owner', name: 'Owner', password: 'first-pass-123' });
      const who = await exec('api.serverLogins()');
      const short = await exec(`api.serverResetPassword(${who.logins[0].id}, 'short')`);
      const reset = await exec(`api.serverResetPassword(${who.logins[0].id}, 'second-pass-456')`);
      check('server: a forgotten password is reset from Settings; the old one stops working',
        who.ok && who.logins.length === 1 && !short.ok && reset.ok && reset.username === 'owner'
          && (await post('/api/login', { username: 'owner', password: 'first-pass-123' })) === 401
          && (await post('/api/login', { username: 'owner', password: 'second-pass-456' })) === 200, { who, short, reset });
      fs.rmSync(bdir, { recursive: true, force: true });

      // Shared server: this computer signs in to the server with a person's
      // own login; the token stays out of the window and out of config.json
      let lk = await exec('api.linkStatus(true)');
      check('link: not signed in to a server by default', lk.ok && !lk.signedIn && !lk.online && !lk.url, lk);
      const bad = await exec(`api.linkSignIn(${JSON.stringify({ url: `127.0.0.1:${port}`, username: 'owner', password: 'not-the-password' })})`);
      check('link: a wrong password is refused with the server\'s own words', !bad.ok && /Wrong username or password/.test(bad.error), bad);
      lk = await exec(`api.linkSignIn(${JSON.stringify({ url: `127.0.0.1:${port}/`, username: 'Owner', password: 'second-pass-456' })})`);
      check('link: the address and a login sign this computer in, with its role',
        lk.ok && lk.signedIn && lk.online && lk.url === `http://127.0.0.1:${port}` && lk.username === 'owner' && lk.role === 'Owner' && lk.perms.includes('returns'), lk);
      const seen = await exec('api.getConfig()');
      const onDisk = fs.readFileSync(path.join(app.getPath('userData'), 'config.json'), 'utf8');
      const tok = require('./config').load().serverLink.token;
      // encrypted at rest wherever the OS offers a key (Windows DPAPI, the
      // Mac keychain), like the Linnworks keys; a bare test box has none
      const canEncrypt = require('electron').safeStorage.isEncryptionAvailable();
      check('link: the sign-in token is kept, never shown to the window, and encrypted on disk where the OS can',
        tok.length === 64 && seen.serverLink.token === '' && seen.serverLink.url === lk.url && (canEncrypt ? !onDisk.includes(tok) && onDisk.includes('serverLinkEnc') : true),
        { shown: seen.serverLink, len: tok.length, canEncrypt });
      await exec(`api.setConfig({ serverLink: { url: 'http://evil.example', token: 'x' } })`);
      check('link: a settings save cannot change where this computer signs in', require('./config').load().serverLink.url === lk.url && require('./config').load().serverLink.token === tok);
      const sessionsBefore = (await exec('api.serverLogins()')).logins.length;
      await exec(`api.serverResetPassword(${who.logins[0].id}, 'third-pass-789')`);
      lk = await exec('api.linkStatus(true)');
      check('link: a password reset on the server signs this computer out and says so', !lk.signedIn && !lk.online && /signed out by the server/.test(lk.error) && sessionsBefore === 1, lk);
      lk = await exec(`api.linkSignIn(${JSON.stringify({ url: `127.0.0.1:${port}`, username: 'owner', password: 'third-pass-789' })})`);
      const out = await exec('api.linkSignOut()');
      check('link: Sign out forgets the token and keeps the address for next time', lk.ok && out.ok && !out.signedIn && out.url === lk.url && require('./config').load().serverLink.token === '', out);
      lk = await exec(`api.linkSignIn(${JSON.stringify({ url: `127.0.0.1:${port}`, username: 'owner', password: 'third-pass-789' })})`);
      await exec(`api.setConfig({ server: { enabled: false } })`);
      await sleep(500);
      lk = await exec('api.linkStatus(true)');
      check('link: with the server off, the computer stays signed in and says there is no answer', lk.signedIn && !lk.online && /No answer from/.test(lk.error), lk);
      await exec('api.linkSignOut()');
      await exec(`api.setConfig({ server: { enabled: true } })`);
      await sleep(600);
      await exec(`api.setConfig({ server: { enabled: false } })`);
      await sleep(500);
      v = await exec('api.serverInfo()');
      const gone = await get('/api/state');
      check('server: unticked, it stops and the port closes', !v.running && gone.status === 0, { v, gone });
      fs.rmSync(demo, { recursive: true, force: true });
    }

    // returns.csv carries every return (it stopped at the newest 1000,
    // so the oldest fell off once a station passed 1000 — owner 2026-10-22).
    // Last in the suite: the extra returns would skew the log checks above.
    {
      const tag = `CSV-OLDEST-${Date.now()}`;
      db.createReturn({ orderNumber: tag, source: '', customer: '', note: '', unmatched: true, tracking: '', receivedBy: '',
        items: [{ sku: 'CSV-TEST', condition: 'new', targetSku: '', qty: 1, price: 0, note: '' }] });
      for (let n = 0; n < 1000; n++) {
        db.createReturn({ orderNumber: `CSV-FILL-${n}`, source: '', customer: '', note: '', unmatched: true, tracking: '', receivedBy: '',
          items: [{ sku: 'CSV-TEST', condition: 'new', targetSku: '', qty: 1, price: 0, note: '' }] });
      }
      const wasCaptureOnly = (await exec('api.getConfig()')).captureOnly;
      await exec(`api.setConfig({ captureOnly: false })`); // returns:create refuses capture-only
      const made = await exec(`api.returnsCreate({ orderNumber: 'CSV-NEWEST', unmatched: true, items: [] })`);
      // Scrap needs a serial at the front of its note in the main process
      // too (owner 2026-12-04) — whatever the page let through. targetSku
      // is empty, so no stock is touched either way.
      const before = db.listReturns(1e9).length;
      const scrapLine = (note) => `api.returnsCreate({ orderNumber: 'SCRAP-SN-TEST', unmatched: true,
        items: [{ sku: 'CSV-TEST', condition: 'scrap', targetSku: '', qty: 1, note: ${JSON.stringify(note)} }] })`;
      const noSn = await exec(scrapLine('locked'));
      const refusedCount = db.listReturns(1e9).length;
      const withSn = await exec(scrapLine('R58N30ABCDE locked'));
      check('returns:create refuses a Scrap line with no serial in its note and saves one that has it',
        noSn && noSn.ok === false && /serial number/i.test(noSn.error) && refusedCount === before
          && withSn && withSn.ok === true && db.listReturns(1e9).length === before + 1,
        { noSn, withSn, before, refusedCount });
      const snRow = db.getReturn(withSn.id);
      const editArgs = (cond, note) => `api.returnsEditUnit(${JSON.stringify({
        id: withSn.id, itemIndex: 0, po: 'SCRAP-SN-TEST', day: String(snRow.created_at).slice(0, 10),
        customer: '', tracking: '', sku: 'CSV-TEST', condition: cond, note, units: '1', receivedBy: '' })})`;
      const lostSn = await exec(editArgs('scrap', 'locked'));
      check('returns:editUnit will not let a Scrap line lose its serial',
        lostSn && lostSn.ok === false && /serial number/i.test(lostSn.error)
          && db.getReturn(withSn.id).items[0].note === 'R58N30ABCDE locked',
        lostSn);
      await exec(`api.setConfig(${JSON.stringify({ captureOnly: !!wasCaptureOnly })})`);
      const folder = (await exec('api.getConfig()')).csvFolder || path.join(app.getPath('documents'), 'Capture Station');
      const csv = fs.readFileSync(path.join(folder, 'returns.csv'), 'utf8');
      check('returns.csv keeps every return past 1000 — the oldest and the newest are both in it',
        made && made.ok && csv.includes(tag) && csv.includes('CSV-NEWEST') && csv.split('\r\n').length - 1 >= db.listReturns(1e9).length,
        { made, hasOldest: csv.includes(tag), lines: csv.split('\r\n').length - 1, returns: db.listReturns(1e9).length });
    }

    // New Window (owner 2026-12-12): right-click a page in the menu, it opens
    // in a window of its own on that page, with the menu (owner 2026-12-22), and
    // gets live updates
    {
      const { BrowserWindow } = require('electron');
      const before = new Set(BrowserWindow.getAllWindows().map(w => w.id));
      const opened = await exec(`api.windowNew('tabStock', 'Stock')`);
      let solo = null;
      for (let i = 0; i < 40 && !solo; i++) { await sleep(150); solo = BrowserWindow.getAllWindows().find(w => !before.has(w.id) && w !== win); }
      let page = null, title = '', menuShown = null, moved = false, heard = false;
      if (solo) {
        for (let i = 0; i < 40; i++) {
          await sleep(250);
          try { page = await solo.webContents.executeJavaScript('typeof activePage === "string" ? activePage : null', true); } catch { page = null; }
          if (page === 'stock') break;
        }
        title = solo.getTitle();
        menuShown = await solo.webContents.executeJavaScript('getComputedStyle(document.getElementById("pageTabs")).display !== "none" || getComputedStyle(document.getElementById("sideNav")).display !== "none"', true);
        moved = await solo.webContents.executeJavaScript('$("tabCapture").click(); new Promise(r => setTimeout(() => r(activePage === "capture" && /Orders/.test(document.title)), 400))', true);
        await solo.webContents.executeJavaScript('window.__heard = false; api.on("export:progress", () => { window.__heard = true; })', true);
        win.webContents.send('export:progress', { stage: 'e2e' });
        await sleep(300);
        heard = await solo.webContents.executeJavaScript('window.__heard', true);
      }
      check('New Window opens the page in a window of its own, with the menu working in it, and hears live updates',
        opened && opened.ok && !!solo && page === 'stock' && /Stock/.test(title) && menuShown === true && moved === true && heard === true,
        { opened, solo: !!solo, page, title, menuShown, moved, heard });
      if (solo && !solo.isDestroyed()) solo.close();
      await sleep(300);
      check('closing the New Window leaves the main window open', !!win && !win.isDestroyed() && !(solo && !solo.isDestroyed()));
    }

    // Customers (owner 2026-12-14): newest-wins records, samples, save, delete
    {
      const a = db.cuUpsert({ gid: 'E2E:cu1', name: 'Test Buyer', email: 'tb@example.com', tags: ['Wholesaler', 'wholesaler', ''], orders: [{ orderId: 'o1', day: '2026-12-01', lines: [{ sku: 'X1', qty: 6, price: 10 }] }, { orderId: 'o1' }], created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z' });
      const old = db.cuUpsert({ gid: 'E2E:cu1', name: 'Older', updated_at: '2026-11-01T00:00:00Z' });
      const got = db.cuGet('E2E:cu1');
      check('a customer keeps one copy of each tag and order, and an older snapshot never rolls it back',
        !!a && a.tags.length === 1 && a.orders.length === 1 && old === null && got.name === 'Test Buyer', { a, old, got });
      // off unless ticked (owner 2026-12-22): hidden and refused, then its tick brings it
      const cuWas = structuredClone(require('./config').load());
      await exec(`api.setConfig({ captureOnly: false, pages: { stock: true } }).then(() => refresh())`);
      const cuShut = await exec(`api.customersList().then(r => ({ ok: r.ok, hidden: $('tabCustomers').hidden }))`);
      await exec(`api.setConfig({ pages: { customers: true } }).then(() => refresh())`);
      const cuShown = await exec(`!$('tabCustomers').hidden`);
      check('Customers: off by default and refused, its tick shows the page',
        cuWas.pages.customers === false && cuShut.ok === false && cuShut.hidden && cuShown, { was: cuWas.pages.customers, cuShut, cuShown });
      const list = await exec('api.customersList()');
      if (list && list.ok) {
        check('the Customers page lists the sample customers', list.customers.some(c => c.gid === 'SAMPLE:1') && list.customers.some(c => c.gid === 'E2E:cu1'), list.customers.map(c => c.gid));
        const saved = await exec('api.customersSave({ company: "E2E Wireless", name: "Pat", email: "pat@example.com", tags: ["Wholesaler"] })');
        check('a new customer saves with its tags', saved && saved.ok && saved.customer.company === 'E2E Wireless' && saved.customer.tags[0] === 'Wholesaler', saved);
        const del = saved && saved.ok ? await exec(`api.customersDelete(${JSON.stringify(saved.customer.gid)})`) : null;
        const after = await exec('api.customersList()');
        check('a deleted customer leaves the list', del && del.ok && !after.customers.some(c => c.company === 'E2E Wireless'), { del });
        const noName = await exec('api.customersSave({ email: "x@example.com" })');
        check('a customer needs a name or a company', noName && noName.ok === false, noName);
      } else {
        check('the Customers page answers once ticked', false, list);
      }
      await exec(`api.setConfig(${JSON.stringify({ captureOnly: cuWas.captureOnly, pages: cuWas.pages })}).then(() => refresh())`);
    }

    // Ship › Manifest (owner 2026-12-23, his own app's structure 2026-12-24):
    // Manifest, Returns, Dropship, Insurance and the serial scan sheet.
    // The webhook is a local server; Walmart is faked at the client.
    {
      const manifest = require('./manifest');
      const insurance = require('./insurance');
      const droplabels = require('./dropshiplabels');
      const { WalmartClient } = require('./walmart');
      const { PDFDocument } = require('pdf-lib');
      const dlg = require('electron').dialog;
      const { nativeImage } = require('electron');
      const pmPath = require('node:path');
      const wmLine = (n, sku, price, tracking, at, qty = 1, status = 'Shipped') => ({
        lineNumber: String(n), item: { sku, productName: sku }, orderLineQuantity: { amount: String(qty) }, charges: { charge: [{ chargeType: 'PRODUCT', chargeAmount: { currency: 'USD', amount: price } }] },
        orderLineStatuses: { orderLineStatus: [{ status, statusQuantity: { amount: String(qty) }, trackingInfo: tracking ? { shipDateTime: at, trackingNumber: tracking, carrierName: { carrier: 'UPS' } } : null }] },
      });
      const wmOrder = (po, lines, name = 'Jordan Example') => ({ purchaseOrderId: po, customerOrderId: `2${po}`, orderDate: Date.now() - 86400000, orderLines: { orderLine: lines }, shippingInfo: { postalAddress: { name, address1: '1 Test Road', city: 'Dallas', state: 'TX', postalCode: '07501', country: 'USA' } } });
      const now = Date.now();
      const wmOrders = [
        wmOrder('300000000000001', [wmLine(1, 'S26-512GB-BLACK', 400, '1ZE2E00000000A4471', now), wmLine(2, 'S25-256GB-NAVY', 300, '1ZE2E00000000A4471', now)]),
        wmOrder('300000000000003', [wmLine(1, 'X230-128GB-GRAY', 199, '1ZE2E00000000C7712', now)]),
        wmOrder('300000000000005', [wmLine(1, 'X230-128GB-GRAY', 199, '1ZE2E00000000E7712', now)]),
      ];

      check('Manifest: a FedEx barcode becomes its 12-digit number, a UPS one stays', manifest.normalize('1027123456789012345678553924213303') === "553924213303" && manifest.normalize('9612345678901234567890') === '345678901234567890'.slice(-12) && manifest.normalize(' 1Z59E67A0311410027 ') === '1Z59E67A0311410027');
      const poHead = ['PO#', 'Order#', 'Status', 'Tracking Number', 'Carrier', 'Ship By', 'Customer Name', 'Ship to Address 1', 'City', 'State', 'Zip', 'Ship to Country', 'Qty', 'Item Cost'];
      const poLine = (po, status, t, qty, cost) => [po, `2${po}`, status, t, 'UPS', '2026-12-23', 'Jordan Example', '1 Test Road', 'Dallas', 'TX', '07501', 'USA', qty, cost];
      const poRows = [poLine('P1', 'Shipped', '1ZE2EBOX1', '1', '400.10'), poLine('P1', 'Shipped', '1ZE2EBOX1', '1', '300.10'), poLine('P2', 'Shipped', '1ZE2EBOX2', '2', '600'), poLine('P3', 'Shipped', '1ZE2EBOX3', '1', '199'), poLine('P4', 'Cancelled', '1ZE2EBOX4', '1', '900'), poLine('P5', 'Acknowledged', '', '1', '900')];
      const poFile = require('./xlsxwrite').buildWorkbook({ sheetName: 'PO', columns: poHead.map(h => ({ header: h, width: 15, kind: 'text' })), rows: poRows });
      const po = insurance.read(require('./shipfile').xlsxSheets(poFile));
      check('Insurance: a box is one shipment, its lines and units add up, cancelled and unshipped lines are out',
        po.lines === 6 && po.canceled === 1 && po.unshipped === 1 && po.hasQty && JSON.stringify(po.shipments.map(s => [s.t, s.lines, s.units, s.value])) === '[["1ZE2EBOX1",2,2,700.2],["1ZE2EBOX2",1,2,1200],["1ZE2EBOX3",1,1,199]]', po);
      const fr = insurance.fileRow(po.shipments[0], 'AIR', { address: '9 Dock St', city: 'Fairfield', state: 'NJ', zip: '07004', country: 'USA' });
      check('Insurance: the file row follows SmartUpload\'s headers, ZIPs keep their zero', fr.length === insurance.HEADERS.length && fr[2] === '12/23/2026' && fr[3] === 'AIR' && fr[4] === 700.2 && fr[9] === '07501' && fr[14] === '07004' && fr[16] === 'P1', fr);

      const pmWas = structuredClone(require('./config').load());
      const pmReal = [WalmartClient.prototype.sellerOrdersSince, dlg.showSaveDialog];
      WalmartClient.prototype.sellerOrdersSince = async () => wmOrders;
      const hooks = [];
      let hookStatus = 200;
      const server = require('node:http').createServer((q, r) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { hooks.push({ token: q.headers['x-manifest-token'], body: JSON.parse(b) }); r.statusCode = hookStatus; r.end('Accepted'); }); });
      await new Promise(r => server.listen(0, '127.0.0.1', r));
      // the webhook must be https: the send itself is redirected to the local one
      const realFetch = globalThis.fetch;
      globalThis.fetch = (u, o) => realFetch(String(u).startsWith('https://hook.e2e.test/') ? `http://127.0.0.1:${server.address().port}/` : u, o);
      const prints = [];
      const onWc = (_e, wc) => { wc.print = (o, cb) => { wc.executeJavaScript('document.body.innerText').then(t => { prints.push(t); cb(true, ''); }); }; };
      app.on('web-contents-created', onWc);
      const pmFile = pmPath.join(app.getPath('userData'), 'manifest.json');
      const outDir = require('node:fs').mkdtempSync(pmPath.join(require('node:os').tmpdir(), 'pm-e2e-'));
      const fsx = require('node:fs');
      dlg.showSaveDialog = async (_w, o) => ({ canceled: false, filePath: pmPath.join(outDir, pmPath.basename(o.defaultPath)) });
      const scan = async (id, v) => { await exec(`(() => { const i = $('${id}'); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); })()`); await sleep(250); };
      try {
        await exec(`api.setConfig({ captureOnly: false, pages: { returns: true, ship: true, stock: true }, walmart: { clientId: 'e2e', clientSecret: 'e2e' }, ups: { shipFrom: { company: 'E2E Shop', line1: '9 Dock St', city: 'Fairfield', state: 'NJ', zip: '07004' } }, manifest: { webhookUrl: '', token: '', toEmail: '', ccEmails: '', businessName: '', businessAddress: '' } }).then(() => refresh())`);
              await exec(`localStorage.removeItem('insurance'); showPage('manifest')`);
        await sleep(1200);
        const first = await exec(`({ title: $('mfTitle').textContent, name: $('mfName').value, menu: [...document.querySelectorAll('.sn-it')].filter(x => x.classList.contains('is-on')).map(x => x.textContent), width: $('mfMain').offsetWidth, focus: document.activeElement.id })`);
        check('Manifest: opens on the scan box, in a narrow column', first.title === 'UPS Pickup Manifest' && first.name === 'E2E Shop' && first.menu.includes('Manifest') && first.width <= 860 && first.focus === 'mfScan-pickup', first);
        await scan('mfScan-pickup', '1ze2e00000000f1111');
        await scan('mfScan-pickup', '1ZE2E00000000C7712');
        await scan('mfScan-pickup', '1ZE2E00000000C7712');
        const two = await exec(`({ n: mf.pickup.rows.length, desc: document.querySelectorAll('#mfRows-pickup [data-f="note"]')[1].value, dup: document.querySelectorAll('#mfRows-pickup tr.is-dup').length, box: $('mfScan-pickup').value, focus: document.activeElement.id, count: $('mfCount-pickup').textContent, btn: $('mfSend-pickup').textContent })`);
        check('Manifest: a scan is a line with its SKU, a double is marked and holds the button', two.n === 3 && two.desc === 'X230-128GB-GRAY' && two.dup === 2 && two.box === '' && two.focus === 'mfScan-pickup' && two.count === '3 scanned' && two.btn === 'Clear duplicates to print', two);
        await exec(`(() => { const e = document.querySelector('#mfRows-pickup [data-f="note"]'); e.value = 'Two phones'; e.dispatchEvent(new Event('change', { bubbles: true })); document.querySelectorAll('#mfRows-pickup [data-f="on"]')[1].click(); $('mfAdd-pickup').click(); })()`);
        await sleep(400);
        const edited = await exec(`({ rows: mf.pickup.rows.map(r => [r.t, r.note, r.on]), total: $('mfTotal-pickup').textContent })`);
        check('Manifest: the description and the tick can be changed, an added row is no package yet', edited.rows.length === 4 && edited.rows[0][1] === 'Two phones' && edited.rows[1][2] === false && edited.rows[3][0] === '' && edited.total === 'Total: 3 packages', edited);
        const forced = await exec(`api.manifestSend('pickup', {})`);
        await exec(`$('mfSend-pickup').click()`); await sleep(200);
        const pop = await exec(`({ open: $('pmDupDlg').open, off: $('pmDupGo').disabled, focus: document.activeElement.id })`);
        check('Manifest: a double stops the print and the email, and a scanner\'s Enter presses nothing', forced.duplicates === true && pop.open && pop.off && pop.focus === 'pmDupDlg' && !hooks.length && !prints.length, { forced, pop });
        await exec(`$('pmDupAll').click()`); await sleep(300);
        await exec(`$('mfNotes').value = 'One box is wet'; $('mfName').value = 'Typed Shop'; $('mfName').dispatchEvent(new Event('input')); $('pmDupGo').click()`); await sleep(1200);
        const noMail = await exec(`({ n: mf.pickup.rows.length, toast: $('toast').textContent })`);
        check('Manifest: with no webhook it prints and says it was not emailed', noMail.n === 3 && prints.length === 1 && /webhook is not set/.test(noMail.toast) && /Total: 2 packages/.test(prints[0]) && /Typed Shop/.test(prints[0]) && /Two phones/.test(prints[0]) && /One box is wet/.test(prints[0]), { noMail, prints });
        check('Manifest: the printed sheet has the driver\'s sign lines', ['Driver Name (Print)', 'Driver Employee / Badge ID', 'Driver Signature', 'Received By (Staff)', 'Copy 1: Shipper'].every(x => String(prints[0]).toUpperCase().includes(x.toUpperCase())), prints[0]);
        await exec(`$('mfGear').click()`); await sleep(400);
        await exec(`(() => { $('mfsHook').value = 'https://hook.e2e.test/x'; $('mfsToken').value = 'e2e-secret'; $('mfsTo').value = 'a@example.com'; $('mfsCc').querySelector('input').value = 'b@example.com'; $('mfsMore').click(); $('mfsCc').querySelectorAll('input')[1].value = 'c@example.com'; $('mfSetForm').requestSubmit(); })()`);
        await sleep(500);
        // saved once more with the secrets left alone: they stay
        await exec(`$('mfGear').click()`); await sleep(400);
        await exec(`$('mfSetForm').requestSubmit()`); await sleep(400);
        const pub = await exec('api.getConfig()');
        const disk = fsx.readFileSync(pmPath.join(app.getPath('userData'), 'config.json'), 'utf8');
        check('Manifest: the gear saves the emails, and the webhook and its password never reach the page', pub.manifest.ccEmails === 'b@example.com, c@example.com' && pub.manifest.hasWebhookUrl && pub.manifest.hasToken && !JSON.stringify(pub).includes('e2e-secret') && (!require('electron').safeStorage.isEncryptionAvailable() || !disk.includes('e2e-secret')), pub.manifest);
        await exec(`mfSend('pickup')`);
        const h = hooks[0] || { body: {} };
        check('Manifest: the email is Package Manifest\'s own message', hooks.length === 1 && h.token === 'e2e-secret' && h.body.app_token === 'e2e-secret' && h.body.doc_type === 'manifest' && h.body.carrier === 'UPS' && h.body.to_email === 'a@example.com' && h.body.cc_emails.length === 2 && h.body.total_packages === 2 && h.body.tracking_numbers[1].tracking === '1ZE2E00000000C7712' && /<th>Time Scanned<\/th>/.test(h.body.tracking_table_html) && prints.length === 2, h.body);
        hookStatus = 500;
        const failed = await exec(`api.manifestSend('pickup', {})`);
        hookStatus = 200;
        check('Manifest: an email that fails still prints and says so', failed.ok && !failed.emailed && /answered 500/.test(failed.error) && prints.length === 3, failed);
        await exec(`window.confirm = () => true; $('mfClear-pickup').click()`); await sleep(300);
        const cleared = await exec(`({ n: mf.pickup.rows.length, notes: $('mfNotes').value, typed: Object.keys(mf.typed).length })`);
        check('Manifest: Clear All empties the list and the notes', !cleared.n && !cleared.notes && !cleared.typed && fsx.existsSync(pmFile), cleared);

        await exec(`document.querySelector('#mfTabs [data-t="returns"]').click()`); await sleep(300);
        await scan('mfScan-returns', '1ZE2ERETURN0000001');
        await exec(`mfSend('returns')`);
        const rh = (hooks[hooks.length - 1] || { body: {} }).body;
        const rs = await exec(`({ shown: $('mfScan-returns').offsetParent !== null, other: $('mfScan-pickup').offsetParent, btn: $('mfSend-returns').textContent })`);
        check('Manifest › Returns: the list is emailed as a return and nothing prints', rh.doc_type === 'return' && rh.tracking_numbers[0].time_received && prints.length === 3 && rs.shown && !rs.other && rs.btn === 'Email Returns', { rh, rs });

        await exec(`document.querySelector('#mfTabs [data-t="insurance"]').click()`); await sleep(300);
        await exec(`(() => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob('${Buffer.from(poFile).toString('base64')}'), c => c.charCodeAt(0))], 'PO_Data.xlsx')); $('insPo').files = d.files; $('insPo').dispatchEvent(new Event('change')); })()`);
        await sleep(600);
        const il = await exec(`({ info: $('insInfo').textContent, pass: $('insPass').textContent, rows: $('insRows').children.length, btn: $('insFile').textContent, from: insFrom() })`);
        check('Insurance: the PO file fills the preview, only shipments over $500, ship-from from Settings', /PO_Data\.xlsx: 6 line items, 3 insurable/.test(il.info) && /1 line with no tracking number yet and 1 canceled line/.test(il.info) && il.pass === '2 of 3 shipments over $500' && il.rows === 2 && /\(2 shipments\)/.test(il.btn) && il.from.address === '9 Dock St' && il.from.zip === '07004', il);
        await exec(`$('insFile').click()`); await sleep(500);
        const xf = fsx.readdirSync(outDir).find(f => /^SmartUpload_.*\.xlsx$/.test(f));
        const xr = xf ? require('./shipfile').xlsxSheets(fsx.readFileSync(pmPath.join(outDir, xf)))[0] : [];
        check('Insurance: the InsureShield file is saved', xr.length === 3 && xr[0].join() === insurance.HEADERS.join() && xr[1][0] === '1ZE2EBOX1', xr);

        // two made-up labels: a UPS one with its thick black bar, a FedEx one without
        const label = async (bar) => {
          const w = 400, ht = 600, px = Buffer.alloc(w * ht * 4, 255);
          if (bar) px.fill(0, w * 4 * 200, w * 4 * 220);
          const jpg = nativeImage.createFromBitmap(px, { width: w, height: ht }).toJPEG(90);
          const d = await PDFDocument.create(); const p = d.addPage([612, 792]);
          p.drawImage(await d.embedJpg(jpg), { x: 0, y: 392, width: 267, height: 400 });
          return Buffer.from(await d.save()).toString('base64');
        };
        const [ups, fedex] = [await label(true), await label(false)];
        await exec(`document.querySelector('#mfTabs [data-t="dropship"]').click()`); await sleep(300);
        await exec(`(async () => { const f = (n, b) => new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], n); await dlAddFiles([f('a.pdf', '${ups}'), f('b.pdf', '${fedex}'), f('a-again.pdf', '${ups}'), f('bad.pdf', '${Buffer.from('nope').toString('base64')}')]); })()`);
        const da = await exec(`({ items: dl.items.map(i => [i.name, i.type]), toast: $('toast').textContent })`);
        check('Dropship labels: UPS and FedEx are told apart, a double and a broken file are left out', JSON.stringify(da.items) === '[["a.pdf","ups"],["b.pdf","fedex"]]' && /a-again\.pdf/.test(da.toast) && /bad\.pdf/.test(da.toast), da);
        const typeIn = (i, f, v) => exec(`(() => { const e = document.querySelector('#dlRows tr[data-i="${i}"] [data-f="${f}"]'); e.focus(); e.value = '${v}'; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
        await typeIn(0, 'last4', '4471'); await sleep(500);
        await typeIn(1, 'last4', '7712'); await sleep(700);
        const df = await exec(`({ a: dl.items[0].skus, b: dl.items[1].skus, hint: dl.items[1].hint, foot: $('dlTotals').textContent })`);
        check('Dropship labels: the last 4 fill every SKU of the order, and two orders with the same 4 fill nothing', df.a.map(s => s.sku).join() === 'S26-512GB-BLACK,S25-256GB-NAVY' && df.b[0].sku === '' && /2 orders end in 7712/.test(df.hint) && /Totals to invoice \(2 SKUs\)/.test(df.foot), df);
        await typeIn(1, 'sku', 'S26-512GB-BLCK');
        check('Dropship labels: a SKU one letter off is asked about', /did you mean S26-512GB-BL\w+\?/.test(await exec(`$('dlTypos').textContent`)));
        await exec(`$('dlCombine').click()`); await sleep(900);
        const pf = fsx.readdirSync(outDir).find(f => /^Dropship_Labels_.*\.pdf$/.test(f));
        const made = pf && await PDFDocument.load(fsx.readFileSync(pmPath.join(outDir, pf)));
        check('Dropship labels: one PDF with every label', made && made.getPageCount() === 2, { pf, dir: fsx.readdirSync(outDir) });
        const odd = await PDFDocument.create(); odd.addPage([288, 432]);
        const oddOut = await droplabels.combine([{ bytes: Buffer.from(await odd.save()), type: 'ups', skus: [] }], { hide: true, stamp: true });
        check('Dropship labels: a page size it doesn\'t know is said to be not blacked out', oddOut.unmarked.length === 1);
        await exec(`dl.items = []; api.dropLabelsForget(); dlDraw()`);

        await exec(`ss.rows = []; ss.cols = ['Serial Number']; mf.tab = 'pickup'; mfShow(); $('mfSerialOpen').click()`); await sleep(300);
        await scan('ssScan', 'R52X1'); await scan('ssScan', 'R52X1'); await scan('ssScan', 'R52X2');
        await exec(`$('ssPrint').click()`); await sleep(200);
        const sd = await exec(`$('pmDupDlg').open`);
        await exec(`$('pmDupAll').click()`); await sleep(100); await exec(`$('pmDupGo').click()`); await sleep(900);
        check('Serial scan: a double holds the print back, then it prints', sd && prints.length === 4 && /Total: 2/.test(prints[3]) && /R52X2/.test(prints[3]), { sd, p: prints[3] });
        if (process.env.PM_SHOTS) await require(process.env.PM_SHOTS)({ exec, sleep, win });
        await exec(`ss.rows = []; ssSave(); $('ssClose').click()`);
      } finally {
        [WalmartClient.prototype.sellerOrdersSince, dlg.showSaveDialog] = pmReal;
        globalThis.fetch = realFetch;
        app.removeListener('web-contents-created', onWc);
        server.close();
        fsx.rmSync(outDir, { recursive: true, force: true });
        await exec(`showPage('capture')`);
        await exec(`api.setConfig(${JSON.stringify({ captureOnly: pmWas.captureOnly, pages: pmWas.pages, walmart: { clientId: '', clientSecret: '' }, ups: { shipFrom: pmWas.ups.shipFrom } })}).then(() => refresh())`);
      }
    }

    // Returns › Invoices (owner 2026-12-23): a PO# fills the invoice from
    // Walmart, else Linnworks; typed on in place; kept on this computer.
    // Walmart and Linnworks are faked at the clients.
    {
      const invoices = require('./invoices');
      const { WalmartClient } = require('./walmart');
      const { LinnworksClient } = require('./linnworks');
      const line = (n, sku, price, cur = 'USD', status = 'Delivered') => ({
        lineNumber: String(n), item: { sku, productName: `Tablet ${sku}`, condition: 'New' }, orderLineQuantity: { amount: '1' },
        charges: { charge: [{ chargeType: 'PRODUCT', chargeAmount: { currency: cur, amount: price }, tax: { taxAmount: { currency: cur, amount: 9 } } }, { chargeType: 'SHIPPING', chargeAmount: { currency: cur, amount: 5 } }] },
        orderLineStatuses: { orderLineStatus: [{ status, statusQuantity: { amount: '1' }, trackingInfo: { trackingNumber: '1ZW1234X5678901234', carrierName: { carrier: 'UPS' } } }] },
      });
      const wmOrder = (lines) => ({
        purchaseOrderId: '100000000000001', customerOrderId: '200000000000002', orderDate: new Date(2026, 11, 16, 12).getTime(), orderLines: { orderLine: lines },
        shippingInfo: { postalAddress: { name: 'Jordan Example', address1: '742 Sample Avenue', address2: 'Apt 2', city: 'Springfield', state: 'IL', postalCode: '62704' } },
      });
      const lwOrder = {
        reference: '02-10000-10001', external: '', currency: 'USD', orderedOn: '2026-12-15', tracking: '9400100000000000000001',
        party: { name: 'Riley Sample', line1: '1 Test Road', line2: '', city: 'Dallas', state: 'TX', zip: '75001' }, items: [{ sku: 'X135-64GB-GRAY', title: 'Tablet', quantity: 2, lineTotal: 200 }],
      };
      const gone = Object.assign(new Error('no such order'), { status: 404 });
      const w = invoices.fromWalmart(wmOrder([line(1, 'A', 120.96), line(2, 'A', 120.96), line(3, 'B', 50), line(4, 'C', 70, 'USD', 'Cancelled')]));
      check('Invoices: a Walmart order fills the sale price before tax and shipping, same items as one line, cancelled ones out',
        w.items.length === 2 && w.items[0].qty === 2 && w.items[0].price === 120.96 && w.items[1].price === 50 && w.date === '12/16/2026'
          && w.city === 'Springfield, IL 62704' && w.address === '742 Sample Avenue, Apt 2' && w.tracking === 'UPS 1ZW1234X5678901234' && w.order === '200000000000002', w);
      const mx = invoices.fromWalmart(wmOrder([line(1, 'A', 7975.49, 'MXN')]));
      check('Invoices: pesos are never read as dollars', mx.currency === 'MXN' && mx.items[0].price === 0, mx);
      const lw = await invoices.lookup('02-10000-10001', { walmart: async () => { throw new Error('not asked'); }, linnworks: async () => lwOrder });
      check('Invoices: an eBay order fills from Linnworks', lw.ok && lw.invoice.from === 'Linnworks' && lw.invoice.items[0].price === 100 && lw.invoice.date === '12/15/2026', lw);
      const other = await invoices.lookup('100000000000009', { walmart: async () => { throw gone; }, linnworks: async () => lwOrder });
      const down = await invoices.lookup('100000000000009', { walmart: async () => { throw new Error('timeout'); }, linnworks: async () => null });
      check('Invoices: another order\'s customer never fills in, and "not found" is only said when both answered',
        other.ok === false && other.notFound === true && down.ok === false && down.down === true && !down.notFound, { other, down });

      const was = structuredClone(require('./config').load());
      const real = [WalmartClient.prototype.rawOrder, LinnworksClient.prototype.findOrderForLabel];
      WalmartClient.prototype.rawOrder = async (po) => { if (po !== '100000000000001') throw gone; return wmOrder([line(1, 'A', 120.96)]); };
      LinnworksClient.prototype.findOrderForLabel = async () => null;
      try {
        await exec(`api.setConfig({ captureOnly: false, pages: { returns: true }, walmart: { clientId: 'e2e', clientSecret: 'e2e' } }).then(() => refresh())`);
        await exec(`showPage('invoices')`);
        await sleep(700);
        const fill = async (po) => { await exec(`$('ivPo').value = '${po}'; ivFill()`); };
        await fill('100000000000009');
        const none = await exec(`({ po: iv.cur.po, note: $('ivNote').textContent, customer: iv.cur.customer })`);
        check('Invoices: a PO# nobody has leaves a blank invoice with the PO# on it', none.po === '100000000000009' && /No order found/.test(none.note) && !none.customer, none);
        await fill('100000000000001');
        // typed on the paper: the price, then the name, which is on it twice
        const typed = await exec(`(() => {
          const put = (sel, v) => { const el = $('ivSheet').querySelector(sel); el.focus(); el.textContent = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.blur(); };
          put('[data-ivf="price"]', '1,200.5'); put('[data-ivf="customer"]', 'Jordan <b>E</b>');
          return { total: $('ivSheet').querySelector('[data-ivsum]').textContent, names: [...$('ivSheet').querySelectorAll('[data-ivf="customer"]')].map(e => e.textContent), price: iv.cur.items[0].price };
        })()`);
        check('Invoices: what is typed on the paper changes the total and both names', typed.total === '$1,200.50' && typed.price === 1200.5 && typed.names.every(n => n === 'Jordan <b>E</b>'), typed);
        await sleep(400);
        const saved = await exec(`({ n: iv.list.length, dirty: iv.dirty, note: $('ivNote').textContent, no: iv.cur.number })`);
        const store = invoices.create(app.getPath('userData'));
        check('Invoices: what is typed saves by itself on this computer', saved.n === 1 && !saved.dirty && store.list().invoices[0].customer === 'Jordan <b>E</b>', saved);
        await exec(`$('ivCredit').click()`);
        await sleep(300);
        const cm = await exec(`({ type: iv.cur.type, no: iv.cur.number, rel: iv.cur.related, total: invoiceSheet.total(iv.cur) })`);
        check('Invoices: Credit memo starts from the invoice', cm.type === 'credit' && cm.no === saved.no.replace('INV', 'CM') && cm.rel === saved.no && cm.total === 1200.5, cm);
        await fill('100000000000001');
        const again = await exec(`({ no: iv.cur.number, n: iv.list.length })`);
        check('Invoices: a PO# with an invoice opens that one', again.no === saved.no && again.n === 2, { again, saved });
        const paper = require('../renderer/invoicesheet').html(store.list().invoices.find(x => x.type === 'invoice'), false);
        check('Invoices: the printed paper is plain and escaped', !/contenteditable|<button|<b>E/.test(paper) && paper.includes('Jordan &lt;b&gt;E'), paper.slice(0, 300));
      } finally {
        [WalmartClient.prototype.rawOrder, LinnworksClient.prototype.findOrderForLabel] = real;
        await exec(`iv.dirty = false; showPage('capture')`);
        await exec(`api.setConfig(${JSON.stringify({ captureOnly: was.captureOnly, pages: was.pages, walmart: { clientId: '', clientSecret: '' } })}).then(() => refresh())`);
      }
    }

    // Mappings: a listing Linnworks has not downloaded yet (owner 2026-12-15).
    // Walmart's own item list is read beside Linnworks'; a link made ahead
    // is kept in the stock history and read back from it. Linnworks and
    // Walmart are faked at the clients.
    {
      const mapahead = require('./mapahead');
      const wmMod = require('./walmart');
      const lwMod = require('./linnworks');
      {
        const c = new wmMod.WalmartClient({ clientId: 'x', clientSecret: 'y' });
        const pages = [
          { ItemResponse: [{ sku: 'A' }, { sku: 'B' }], nextCursor: 'same' },
          { ItemResponse: [{ sku: 'C', lifecycleStatus: 'ARCHIVED' }], nextCursor: 'same' },
          { ItemResponse: [{ sku: 'D', lifecycleStatus: 'ACTIVE', publishedStatus: 'PUBLISHED', itemId: 123 }], nextCursor: 'same' },
          { ItemResponse: [], nextCursor: 'same' },
        ];
        let n = 0;
        c.call = async () => pages[n++] || { ItemResponse: [] };
        const all = await c.allItems();
        const loop = [{ ItemResponse: [{ sku: 'A' }], nextCursor: 'k' }, { ItemResponse: [{ sku: 'A' }], nextCursor: 'k' }, { ItemResponse: [{ sku: 'Z' }] }];
        let m = 0;
        c.call = async () => loop[m++];
        const once = await c.allItems();
        check('walmart item list: every page is read though Walmart repeats one cursor, and a page with nothing new ends it',
          all.map(x => x.sku).join() === 'A,B,C,D' && n === 4 && all[2].lifecycle === 'ARCHIVED' && all[3].lifecycle === 'ACTIVE' && all[3].itemId === '123'
            && once.length === 1 && m === 2, { all, n, once, m });
      }
      {
        const now = Date.parse('2026-12-15T12:00:00Z');
        const ago = (d) => new Date(now - d * 86400000).toISOString();
        const line = (sku, at, reason, channelSku, extra) => ({ sku, created_at: at, reason, data: JSON.stringify({ channelSku, source: 'EBAY', subSource: 'S1', ...(extra || {}) }) });
        const links = mapahead.logLinks([
          line('LW-1', ago(3), 'mapped', 'E-LATE', { ahead: true }),
          line('LW-2', ago(20), 'mapped', 'E-OLD', { ahead: true }),
          line('LW-3', ago(2), 'mapped', 'E-UNDONE', { ahead: true }), line('LW-3', ago(1), 'unmapped', 'E-UNDONE'),
          line('LW-4', ago(1), 'mapped', 'E-NORMAL'),
          line('LW-5', ago(0.5), 'mapped', 'e-fresh', { ahead: true }),
          line('LW-6', ago(1), 'mapped', 'E-HAVE', { ahead: true }),
          { sku: 'LW-7', created_at: ago(1), reason: 'mapped', data: JSON.stringify({ channelSku: 'W-OTHER', source: 'WALMART', subSource: 'W1', ahead: true }) },
        ], 'EBAY', 'S1');
        const rows = mapahead.rows({ feed: [{ sku: 'e-have' }], own: null, links, chrecs: {}, source: 'EBAY', subSource: 'S1', now });
        const own = mapahead.rows({
          feed: [{ sku: 'W-IN' }], links: new Map(), chrecs: { 'sid-9': [{ sku: 'w-scan', source: 'WALMART', subSource: 'W1' }] }, source: 'WALMART', subSource: 'W1', now,
          own: [{ sku: 'w-in', lifecycle: 'ACTIVE' }, { sku: 'W-NEW', title: 'T', lifecycle: 'ACTIVE', itemId: '5', price: 9 }, { sku: 'W-SCAN', lifecycle: 'ACTIVE' }, { sku: 'W-RET', lifecycle: 'RETIRED' }],
        });
        check('mapping ahead: typed links show until Linnworks has the SKU (late after two days, dropped after fourteen); an undone or ordinary link never does',
          rows.map(r => r.sku).sort().join() === 'E-LATE,e-fresh' && rows.find(r => r.sku === 'E-LATE').late === true && rows.find(r => r.sku === 'E-LATE').linkedSkuOverride === 'LW-1'
            && rows.find(r => r.sku === 'e-fresh').late === false && rows.every(r => r.ahead === 'typed' && r.linked), rows);
        check('mapping ahead: an active marketplace listing Linnworks lacks is a row (the unlinked first), a retired one is not, and the link scan\'s records name its item',
          own.map(r => r.sku).join() === 'W-NEW,W-SCAN' && own[0].linked === false && own[0].channelRefId === '5' && own[0].ahead === 'own'
            && own[1].linked === true && own[1].linkedItemId === 'sid-9', own);
      }
      {
        // the Edit item pop-up's description: one extended property of its own,
        // made, changed and taken off, and no other call or property touched
        const c = new lwMod.LinnworksClient({});
        const calls = [];
        let props = [{ pkRowId: 'pad', ProperyName: 'DropshipPad', PropertyValue: '7' }];
        c.call = async (name, body) => {
          if (/GetInventoryItemExtendedProperties/.test(name)) return props.map(p => ({ ...p }));
          calls.push(name);
          if (/Create/.test(name)) props.push(...body.inventoryItemExtendedProperties);
          if (/Update/.test(name)) props = props.map(p => body.inventoryItemExtendedProperties.find(n => n.pkRowId === p.pkRowId) || p);
          if (/Delete/.test(name)) props = props.filter(p => !body.inventoryItemExtendedPropertyIds.includes(p.pkRowId));
          return null;
        };
        const freshCalls = [];
        const f = new lwMod.LinnworksClient({});
        f.call = async (name, body) => { freshCalls.push([name, body]); return null; };
        await f.setDescription('sid-new', 'Hi', { fresh: true });
        check('item description: on a SKU made a moment ago it is one call, nothing read',
          freshCalls.length === 1 && freshCalls[0][0] === 'Inventory/CreateInventoryItemExtendedProperties' && freshCalls[0][1].inventoryItemExtendedProperties[0].fkStockItemId === 'sid-new'
            && freshCalls[0][1].inventoryItemExtendedProperties[0].PropertyValue === 'Hi', freshCalls);
        const none = await c.getDescription('sid-1');
        const made = await c.setDescription('sid-1', 'Gray, Wi-Fi only.\nWith charger.');
        const same = await c.setDescription('sid-1', 'Gray, Wi-Fi only.\nWith charger.');
        const upd = await c.setDescription('sid-1', 'LTE');
        const off = await c.setDescription('sid-1', '');
        const again = await c.setDescription('sid-1', '');
        check('item description: made, changed and taken off as its own property, nothing sent when nothing changed, the dropship pad left alone',
          none === '' && made === 'Gray, Wi-Fi only.\nWith charger.' && same === made && upd === 'LTE' && off === '' && again === ''
            && calls.join() === ['Create', 'Update', 'Delete'].map(k => `Inventory/${k}InventoryItemExtendedProperties`).join()
            && props.length === 1 && props[0].pkRowId === 'pad' && props[0].PropertyValue === '7', { calls, props });
      }
      {
        // the price Linnworks sends on to eBay and Temu: an existing row is
        // updated in place, a first price is a new row with its own id
        const c = new lwMod.LinnworksClient({});
        const calls = [];
        let rows = [{ pkRowId: 'row-1', Source: 'EBAY', SubSource: 'store', Price: 100, StockItemId: 'sid-1' }];
        c.call = async (name, body) => { calls.push({ name, body }); return /GetInventoryItemPrices/.test(name) ? rows : null; };
        const upd = await c.setChannelPrice('sid-1', 'ebay', 'STORE', 140.08);
        rows = [{ pkRowId: 'row-w', Source: 'WALMART', SubSource: 'W1', Price: 90, StockItemId: 'sid-1' }];
        const made = await c.setChannelPrice('sid-1', 'TEMU US', 'Digital World Shop', 128.87);
        const u = calls[1] || {}, m = calls[3] || {};
        const row = ((m.body || {}).inventoryItemPrices || [])[0] || {};
        check('channel price: a price Linnworks already holds is updated, a first price is created under its own row id',
          upd.updated === true && upd.was === 100 && u.name === 'Inventory/UpdateInventoryItemPrices' && u.body.inventoryItemPrices[0].pkRowId === 'row-1' && u.body.inventoryItemPrices[0].Price === 140.08
            && made.created === true && m.name === 'Inventory/CreateInventoryItemPrices' && /^[0-9a-f-]{36}$/.test(row.pkRowId) && !/^[0-]+$/.test(row.pkRowId)
            && row.StockItemId === 'sid-1' && row.Source === 'TEMU US' && row.SubSource === 'Digital World Shop' && row.Price === 128.87, { calls });
      }
      {
        // Orders in another currency count in dollars (owner 2026-12-21:
        // Walmart's Mexico orders arrive in pesos and four of them put
        // $26,179 on one hour of the sales card)
        const fx = require('./orderfx');
        const heads = [
          { orderId: 'u1', currency: 'USD', netCharge: 199.99, totalCharge: 214.5 },
          { orderId: 'm1', currency: 'MXN', netCharge: 7975.49, totalCharge: 7975.49 },
          { orderId: 'm2', currency: 'MXN', netCharge: 3409.5, totalCharge: 3409.5 },
          { orderId: 'm3', currency: 'MXN', netCharge: 2000, totalCharge: 2000 },
          { orderId: 'z1', currency: 'ZZZ', netCharge: 5000, totalCharge: 5000 },
          { orderId: 'b1', currency: '', netCharge: 10, totalCharge: 10 },
        ];
        const known = { m2: 18.6098 };
        const asked = [];
        const did = await fx.headsToUsd(heads, { known, fetchRates: async (ids) => { asked.push(...ids); return new Map([['m1', 18.564]]); }, table: async () => ({ MXN: 20 }) });
        const again = await fx.headsToUsd(heads, { known, fetchRates: async () => { throw new Error('not asked twice'); }, table: {} });
        const by = Object.fromEntries(heads.map(h => [h.orderId, h.netCharge]));
        check('order money: a Mexico order counts at its own Linnworks rate, else the rate table\'s, an unknown currency counts as nothing, and dollars are untouched',
          by.u1 === 199.99 && by.b1 === 10 && by.m1 === 429.62 && by.m2 === 183.21 && by.m3 === 100 && by.z1 === 0
            && did.converted === 3 && did.unknown === 1 && asked.sort().join() === 'm1,m3,z1' && known.m1 === 18.564 && again.converted === 0
            && fx.rateOf({ Currency: 'USD', ConversionRate: 1 }) === 1 && fx.rateOf({ Currency: 'MXN' }) === 0 && fx.toUsd(50, 0) === null, { by, did, asked, again });
        // the Linnworks reads themselves
        const c = new lwMod.LinnworksClient({});
        const mx = { Subtotal: 6819, Tax: 0, TotalCharge: 6819, Currency: 'MXN', ConversionRate: 18.6098 };
        const us = { Subtotal: 100, Tax: 8, TotalCharge: 108, Currency: 'USD', ConversionRate: 1 };
        const open = [
          { OrderId: 'o-mx', NumOrderId: 1, GeneralInfo: { ReferenceNum: 'PO-MX', Source: 'WALMART', ReceivedDate: '2026-12-20T09:06:00Z' }, TotalsInfo: mx, Items: [{ SKU: 'X135-64GB-GRAY', Quantity: 2, PricePerUnit: 3409.5, CostIncTax: 6819 }] },
          { OrderId: 'o-us', NumOrderId: 2, GeneralInfo: { ReferenceNum: 'PO-US', Source: 'WALMART', ReceivedDate: '2026-12-20T15:00:00Z' }, TotalsInfo: us, Items: [] },
          { OrderId: 'o-tab', NumOrderId: 3, GeneralInfo: { ReferenceNum: 'PO-TAB', Source: 'WALMART', ReceivedDate: '2026-12-20T15:00:00Z' }, TotalsInfo: { TotalCharge: 400, Tax: 0, Currency: 'MXN' }, Items: [] },
        ];
        lwMod.LinnworksClient.fx = null;
        c.call = async (name, body) => {
          if (/GetOpenOrders/.test(name)) return { Data: body.pageNumber === 1 ? open : [] };
          if (/GetCurrencyConversionRates/.test(name)) return [{ Currency: 'MXN', ConversionRate: 20 }, { Currency: 'USD', ConversionRate: 1 }];
          if (/SearchProcessedOrders/.test(name)) return { ProcessedOrders: { TotalPages: 1, Data: [{ pkOrderID: 'p-mx', dReceivedDate: '2026-12-01T03:49:29Z', dProcessedOn: '2026-12-01T21:38:01Z', Source: 'WALMART', fTotalCharge: 2711.61, fTax: 0, cCurrency: 'MXN' }] } };
          if (/GetOrdersById/.test(name)) return [{ OrderId: 'p-mx', TotalsInfo: { Currency: 'MXN', ConversionRate: 19.6918 }, GeneralInfo: { Source: 'WALMART' }, Items: [{ SKU: 'X133-64GB-GRAY', Quantity: 1, Cost: 2711.61, CostIncTax: 2711.61 }] }];
          return null;
        };
        const oo = await c.listOpenOrders('loc');
        const ph = await c.listProcessedHeaders('2026-12-01T00:00:00Z', '2026-12-02T00:00:00Z');
        const rates = await c.orderRates(['p-mx']);
        const ln = await c.linesForOrders([{ orderId: 'p-mx', source: 'WALMART' }]);
        lwMod.LinnworksClient.fx = null;
        const g = (id) => oo.find(o => o.orderId === id) || {};
        check('order money: an open Mexico order keeps its peso total for the Orders list and carries its dollar worth beside it; processed headers name their currency and sold lines are in dollars',
          g('o-mx').netCharge === 6819 && g('o-mx').currency === 'MXN' && g('o-mx').netUsd === 366.42 && g('o-us').netCharge === 100 && g('o-us').netUsd === 100
            && g('o-tab').netUsd === 20 && ph.length === 1 && ph[0].currency === 'MXN' && ph[0].netCharge === 2711.61 && rates.get('p-mx') === 19.6918
            && ln.length === 1 && ln[0].revenue === 137.7, { open: oo.map(o => [o.orderId, o.netCharge, o.currency, o.netUsd]), ph, rate: rates.get('p-mx'), line: ln[0] && ln[0].revenue });
      }
      const LP = lwMod.LinnworksClient.prototype;
      const WP = wmMod.WalmartClient.prototype;
      const keep = { gci: LP.getChannelItems, ids: LP.getStockItemIdsBySkus, gcs: LP.getChannelSkus, find: LP.findStockItemIdBySku, link: LP.linkChannelSku, unlink: LP.unlinkChannelSku, locs: LP.getLocations, open: LP.listOpenOrders, all: WP.allItems };
      const was = await exec('api.getConfig()');
      const inv = { 'LW-TAB': 'sid-tab', 'WM-EXACT': 'sid-exact', 'LW-PHONE': 'sid-phone' };
      const records = new Map([['sid-exact', [{ sku: 'WM-EXACT', source: 'WALMART', subSource: 'WSUB', rowId: 'row-exact', refId: '' }]]]);
      let ebayFeed = [{ sku: 'EB-OLD', title: 'Old eBay', qty: 2, linked: false, linkedItemId: '', rowId: '', channelRefId: '9' }];
      let wmFail = false;
      let wmReads = 0;
      let linkLands = true;
      LP.getChannelItems = async (id, source) => (/walmart/i.test(source)
        ? [{ sku: 'WM-OLD', title: 'Old', qty: 4, linked: true, linkedItemId: 'sid-tab', rowId: 'row-old', channelRefId: '1' }]
        : ebayFeed.map(x => ({ ...x })));
      LP.getStockItemIdsBySkus = async (skus) => new Map(skus.map(x => String(x).toUpperCase()).filter(x => inv[x]).map(x => [x, inv[x]]));
      LP.getChannelSkus = async (id) => (records.get(id) || []).map(r => ({ ...r }));
      LP.findStockItemIdBySku = async (sku) => inv[String(sku).toUpperCase()] || null;
      LP.linkChannelSku = async (channelSku, source, subSource, stockItemId) => {
        if (!linkLands) return;
        const l = records.get(stockItemId) || [];
        l.push({ sku: channelSku, source, subSource, rowId: `row-${stockItemId}-${l.length + 1}`, refId: '' });
        records.set(stockItemId, l);
      };
      LP.unlinkChannelSku = async (rowId) => { for (const [id, l] of records) records.set(id, l.filter(r => r.rowId !== rowId)); };
      LP.getLocations = async () => [];
      LP.listOpenOrders = async () => [];
      WP.allItems = async () => {
        wmReads += 1;
        if (wmFail) throw new Error('Walmart is down');
        return [
          { sku: 'WM-OLD', title: 'Old', lifecycle: 'ACTIVE', published: 'PUBLISHED', itemId: '1', price: 10 },
          { sku: 'WM-NEW', title: 'Brand new tablet', lifecycle: 'ACTIVE', published: 'PUBLISHED', itemId: '777', price: 99 },
          { sku: 'WM-EXACT', title: 'Named like its item', lifecycle: 'ACTIVE', published: 'PUBLISHED', itemId: '778', price: 50 },
          { sku: 'WM-GONE', title: 'Archived', lifecycle: 'ARCHIVED', published: 'UNPUBLISHED', itemId: '5', price: 5 },
        ];
      };
      try {
        await exec(`api.setConfig(${JSON.stringify({ captureOnly: false, linnworks: { applicationId: 'APP-E2E', locationId: 'LOC-W', locationName: 'Digital World Shop' }, walmart: { clientId: 'WCID', clientSecret: 'WSEC' } })})`);
        const r1 = await exec(`api.mappingItems(1, 'WALMART', 'WSUB', true)`);
        const s1 = r1.ok ? r1.items.map(i => `${i.sku}:${i.ahead || ''}:${i.linked ? 'L' : 'U'}`).join() : '';
        const ex = r1.ok && r1.items.find(i => i.sku === 'WM-EXACT');
        check('mapping: Walmart\'s own list is read beside Linnworks\'; a listing Linnworks lacks leads the list, an archived one is left out',
          r1.ok && r1.own === true && r1.ahead === 2 && s1 === 'WM-NEW:own:U,WM-EXACT:own:L,WM-OLD::L' && r1.items[0].channelRefId === '777' && wmReads === 1, { s1, r1 });
        check('mapping: a listing ahead that is named like a Linnworks SKU reads its link from that item\'s own records', ex && ex.linked && ex.linkedItemId === 'sid-exact' && ex.rowId === 'row-exact', ex);
        const l1 = await exec(`api.mappingLink('WM-NEW', 'WALMART', 'WSUB', 'LW-TAB', '777', true)`);
        const hist = db.mappingLogRows('2000-01-01T00:00:00Z').filter(x => /WM-NEW/.test(x.data)).pop();
        check('mapping: a listing ahead of Linnworks links, its record id comes back, and the history line says it was linked ahead',
          l1.ok && l1.stockItemId === 'sid-tab' && l1.rowId === 'row-sid-tab-1' && (records.get('sid-tab') || []).length === 1
            && hist && hist.reason === 'mapped' && hist.sku === 'LW-TAB' && JSON.parse(hist.data).ahead === true, { l1, hist });
        const r2 = await exec(`api.mappingItems(1, 'WALMART', 'WSUB', false)`);
        const n2 = r2.ok && r2.items.find(i => i.sku === 'WM-NEW');
        check('mapping: the linked listing reads linked to its SKU on the next load, with Walmart\'s list kept for ten minutes',
          n2 && n2.linked === true && n2.linkedSkuOverride === 'LW-TAB' && n2.ahead === 'own' && wmReads === 1 && r2.items[r2.items.length - 1].sku === 'WM-OLD', { n2, wmReads });
        // the target's id handed over: no search by SKU, no read of the open orders inside the link
        let finds = 0; let reads = 0;
        const f0 = LP.findStockItemIdBySku; const o0 = LP.listOpenOrders;
        LP.findStockItemIdBySku = async (x) => { finds += 1; return f0(x); };
        LP.listOpenOrders = async () => { reads += 1; return []; };
        const quick = await exec(`api.mappingLink('WM-OLD', 'WALMART', 'WSUB', 'LW-PHONE', '', false, 'sid-phone')`);
        const quickReads = reads;
        const oc = await exec(`api.mappingLinkOrders(['WM-OLD'])`);
        check('mapping: a link with the item id in hand does no SKU search and no order read; the orders are checked by their own call',
          quick.ok && quick.stockItemId === 'sid-phone' && finds === 0 && quickReads === 0 && oc.ok && oc.orders.count === 0 && reads > 0, { quick, finds, quickReads, oc, reads });
        records.delete('sid-phone');
        LP.findStockItemIdBySku = f0; LP.listOpenOrders = o0;
        const again = await exec(`api.mappingLink('WM-NEW', 'WALMART', 'WSUB', 'LW-TAB', '777', true)`);
        const lines = db.mappingLogRows('2000-01-01T00:00:00Z').filter(x => /WM-NEW/.test(x.data)).length;
        check('mapping: linking it again makes no second record and no second history line', again.ok && again.alreadyLinked === true && (records.get('sid-tab') || []).length === 1 && lines === 1, { again, lines });
        const u1 = await exec(`api.mappingUnlink('', { sku: 'LW-TAB', channelSku: 'WM-NEW', source: 'WALMART', subSource: 'WSUB' })`);
        const r3 = await exec(`api.mappingItems(1, 'WALMART', 'WSUB', false)`);
        const n3 = r3.ok && r3.items.find(i => i.sku === 'WM-NEW');
        check('mapping: Unlink finds the record by the listing\'s SKU when the row holds no id, and the listing reads not linked again',
          u1.ok && (records.get('sid-tab') || []).length === 0 && n3 && n3.linked === false && r3.items[0].sku === 'WM-NEW', { u1, n3 });
        wmFail = true;
        const r4 = await exec(`api.mappingItems(1, 'WALMART', 'WSUB', true)`);
        check('mapping: with Walmart not answering the list is Linnworks\' alone, and says so', r4.ok && r4.own === false && r4.ownErr === 'Walmart is down' && r4.items.length === 1 && r4.items[0].sku === 'WM-OLD', r4);
        wmFail = false;

        // eBay: nothing reads the marketplace, so the SKU is typed
        const e1 = await exec(`api.mappingLink('EB-Typed 1', 'EBAY', 'ESUB', 'LW-PHONE', '', true)`);
        const r5 = await exec(`api.mappingItems(2, 'EBAY', 'ESUB', true)`);
        check('mapping: an eBay SKU typed ahead of Linnworks links and leads the eBay list until Linnworks has it',
          e1.ok && e1.rowId === 'row-sid-phone-1' && r5.ok && r5.own === false && r5.items.length === 2 && r5.items[0].sku === 'EB-Typed 1' && r5.items[0].ahead === 'typed'
            && r5.items[0].linked === true && r5.items[0].linkedSkuOverride === 'LW-PHONE' && r5.items[0].late === false && r5.items[1].sku === 'EB-OLD', { e1, r5 });
        linkLands = false;
        const e2 = await exec(`api.mappingLink('EB-NOPE', 'EBAY', 'ESUB', 'LW-PHONE', '', true)`);
        linkLands = true;
        const nope = db.mappingLogRows('2000-01-01T00:00:00Z').filter(x => /EB-NOPE/.test(x.data)).length;
        check('mapping: a link ahead that Linnworks did not keep is refused, with no history line', e2.ok === false && /did not keep the link/.test(e2.error || '') && nope === 0, { e2, nope });
        ebayFeed = ebayFeed.concat([{ sku: 'EB-TYPED 1', title: 'Now downloaded', qty: 1, linked: true, linkedItemId: 'sid-phone', rowId: 'row-sid-phone-1', channelRefId: '10' }]);
        const r6 = await exec(`api.mappingItems(2, 'EBAY', 'ESUB', true)`);
        check('mapping: once Linnworks has downloaded the listing its own row takes over', r6.ok && r6.ahead === 0 && r6.items.length === 2 && r6.items.every(i => !i.ahead), r6);

        // Repricers: a strategy keeps its Walmart id through the Pricing read, so
        // the right one is deleted (owner 2026-12-26: "i want to be able to
        // delete strategies"); saving one with options on is refused, not sent
        {
          const kc = WP.call, km = LP.getMappingChannels, ki = LP.listInventory;
          const calls = [];
          const strat = (id, name, on, n) => ({ repricerStrategy: name, strategyCollectionId: id, enabled: true, assignedCount: n, enableRepricerForPromotion: on, restoreSellerPriceWithoutTarget: false, enableBuyboxMeetExternal: false, compareWith3pOfferOnly: false, strategies: [{ strategyType: 'Competitive Price', adjustmentType: 'UNIT', adjustmentValue: 0.01 }] });
          LP.getMappingChannels = async () => [];
          LP.listInventory = async () => [];
          WP.call = async (m, u, b) => {
            calls.push([m, u]);
            if (u === '/v3/repricer/strategies') return { strategyCollections: [strat('id-1', 'RP ONE', true, 2), strat('id-2', 'RP TWO', false, 0)] };
            if (/getPricingInsights/.test(u)) return b && b.pageNumber ? {} : { data: { pricingInsightsResponseList: [{ sku: 'RP-UNLINKED', currentPrice: 10, repricerStrategyName: 'RP ONE' }] } };
            return {};
          };
          try {
            await exec('api.setConfig({ dryRun: false })');
            const pl = await exec('api.pricingList(true)');
            const one = (pl.strategies || []).find(x => x.name === 'RP ONE') || {};
            const sv = await exec(`api.pricingStrategySave({ id: 'id-1', name: 'RP ONE', type: 'Buy Box Price', unit: '$', value: 0, enabled: false })`);
            const sv2 = await exec(`api.pricingStrategySave({ id: 'id-2', name: 'RP TWO', type: 'Buy Box Price', unit: '$', value: 0, enabled: false })`);
            const no = await exec(`api.pricingStrategyDelete({ id: '', name: 'NOT THERE' })`);
            const del = await exec(`api.pricingStrategyDelete({ id: 'id-2', name: 'RP TWO' })`);
            const wrote = calls.filter(c => /\/repricer\/strategy(\/|$)/.test(c[1])).map(c => c.join(' ')).join('|');
            check('pricing repricers: a strategy comes with its id, rule and unlinked listings; Delete reaches Walmart for that one only; one whose options would be lost is not saved',
              one.id === 'id-1' && one.type === 'Competitive Price' && one.value === 0.01 && (one.others || []).join() === 'RP-UNLINKED'
                && sv.ok === false && /wasn't changed/.test(sv.error) && sv2.ok === true && no.ok === false && del.ok === true
                && wrote === 'PUT /v3/repricer/strategy/id-2|DELETE /v3/repricer/strategy/id-2', { err: pl.error, one, sv, sv2, no, del, wrote });
          } finally {
            WP.call = kc; LP.getMappingChannels = km; LP.listInventory = ki;
            await exec(`api.setConfig(${JSON.stringify({ dryRun: was.dryRun })})`);
          }
        }
        ebayFeed = ebayFeed.slice(0, 1);
        const u2 = await exec(`api.mappingUnlink('', { sku: 'LW-PHONE', channelSku: 'EB-Typed 1', source: 'EBAY', subSource: 'ESUB' })`);
        const r7 = await exec(`api.mappingItems(2, 'EBAY', 'ESUB', true)`);
        check('mapping: a typed link unlinked leaves the list', u2.ok && (records.get('sid-phone') || []).length === 0 && r7.ok && r7.items.length === 1 && r7.items[0].sku === 'EB-OLD', { u2, r7 });
      } finally {
        Object.assign(LP, { getChannelItems: keep.gci, getStockItemIdsBySkus: keep.ids, getChannelSkus: keep.gcs, findStockItemIdBySku: keep.find, linkChannelSku: keep.link, unlinkChannelSku: keep.unlink, getLocations: keep.locs, listOpenOrders: keep.open });
        WP.allItems = keep.all;
        await exec(`api.setConfig(${JSON.stringify({ captureOnly: !!was.captureOnly, linnworks: { applicationId: was.linnworks.applicationId || '', locationId: was.linnworks.locationId || '', locationName: was.linnworks.locationName || '' } })})`);
      }
    }

    // Pricing: a Walmart listing off the repricer (owner 2026-12-16): Add to
    // strategy fills min / max and sends with the strategy; Our price is typed
    // in place, and locked while a promotion runs
    {
      const W = require('./walmart.js');
      const now = Date.parse('2026-12-16T12:00:00Z');
      const pp = W.parsePromos({ sku: 'X', promotions: [
        { pricing: [{ currentPriceType: 'REDUCED', currentPrice: { currency: 'USD', amount: 109.99 }, comparisonPrice: { amount: 129.99 }, effectiveDate: '2026-12-01T00:00:00Z', expirationDate: '2026-12-31T23:59:00Z' }] },
        { pricing: [{ currentPriceType: 'CLEARANCE', currentPrice: { amount: 99 }, effectiveDate: '2026-11-01T00:00:00Z', expirationDate: '2026-11-30T00:00:00Z' }] },
        { promotionPrice: 95, promotionPriceStartDateTime: '2027-01-05T00:00:00Z', promotionPriceEndDateTime: '2027-01-10T00:00:00Z', promotionType: 'REDUCED' },
      ] }, now);
      check('walmart promos: a running and a coming promotion are read, an ended one left out',
        pp.length === 2 && pp[0].on && pp[0].price === 109.99 && pp[0].was === 129.99 && !pp[1].on && pp[1].price === 95, pp);
      check('walmart promos: promoStatus counts only when it names a promotion',
        W.promoRunning('ACTIVE') && W.promoRunning('Reduced price') && !W.promoRunning(null) && !W.promoRunning('NONE') && !W.promoRunning('Not eligible'), null);
      check('walmart promos: Pricing Insights keeps promoStatus', W.parseInsight({ sku: 'A', promoStatus: 'ACTIVE' }).promo === 'ACTIVE', null);

      const res = await exec(`(async () => {
        const keepData = pr.data, keepEd = pr.edits, keepPromo = pr.promo, keepSend = api.pricingSend, keepPromos = api.pricingPromos;
        window.__prKeep = { keepData, keepEd, keepPromo, keepSend, keepPromos };
        try {
          pr.edits = { wm: {}, wmx: {}, ch: {}, wms: {}, wmp: {}, wmo: {} };
          // api is frozen: the promotions read is laid in as prPromoLoad would
          pr.promo = { 'SAMT290': [{ price: 109.99, was: 129.99, type: 'REDUCED', start: '2026-12-01', end: '2026-12-31', on: true }] };
          pr.data = { rows: [{ sku: 'T290-32GB-GRAY', image: '', cost: 68, ship: 11, shipBy: { wm: { ship: 11, src: 'typed', n: 0 } }, wh: 1776, wfs: 0, kind: 'tablet', wmDefault: 6,
            wm: [
              { sku: 'T290-32GB-BLACK', price: 119.99, buyBox: 119.99, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' },
              { sku: 'SAMT290', price: 129.99, buyBox: 109.99, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' },
              { sku: 'T290-32GB-BLACK-1', price: 118, buyBox: 118, strategy: 'IMRAN BUY BOX 2', min: 110, max: 125, typed: null, brk: null, promo: '' },
            ], ebay: null, temu: null }],
            settings: { wmTablet: 6, wmPhone: 8, minMargin: 5, temu: 0 }, strategies: [{ name: 'IMRAN BUY BOX 2', count: 131, enabled: true }, { name: 'IMRAN BUY BOX', count: 12, enabled: true }] };
          prOpen('T290-32GB-GRAY', 'all');
          await new Promise(r => setTimeout(r, 300));
          const dlg = document.getElementById('prPopDlg');
          const out = { addBtns: dlg.querySelectorAll('[data-prstradd]').length, priceIn: !!dlg.querySelector('[data-prwprice="T290-32GB-BLACK"]'),
            locked: !!dlg.querySelector('.pr-wlock') && !dlg.querySelector('[data-prwprice="SAMT290"]'), promoTag: (dlg.querySelector('.pr-itag.is-promo') || {}).textContent || '',
            onStratPriceIn: !!dlg.querySelector('[data-prwprice="T290-32GB-BLACK-1"]'),
            promoLockedStrat: !dlg.querySelector('[data-prstradd="SAMT290"]') && /Promotion/.test(dlg.textContent) && !/Promotion[^<]*Dec 31/.test(dlg.innerHTML.replace(/title="[^"]*"/g, '')) };
          // the promotion ends: the listing can go on a strategy again (owner 2026-12-17)
          pr.promo = {}; prPopRender();
          await new Promise(r => setTimeout(r, 100));
          out.addAfter = dlg.querySelectorAll('[data-prstradd]').length;
          dlg.querySelector('[data-prstradd="SAMT290"]').click();
          await new Promise(r => setTimeout(r, 100));
          out.menu = [...dlg.querySelectorAll('[data-prstrpick]')].map(b => b.dataset.name);
          window.__prShot1 = true;
          return out;
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      check('pricing pop-up: off the repricer, Add to strategy and a typed price; a promotion locks the price and the strategy and shows its tag, both back once it ends',
        res && res.addBtns === 1 && res.priceIn && res.locked && res.promoLockedStrat && res.addAfter === 2 && /Promotion/.test(res.promoTag) && !res.onStratPriceIn && res.menu && res.menu.join('|') === 'IMRAN BUY BOX 2|IMRAN BUY BOX', res);
      if (process.env.CAPTURE_E2E_SHOT) require('node:fs').writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-strmenu.png'), (await win.webContents.capturePage()).toPNG());
      const res2 = await exec(`(async () => {
        try {
          const dlg = document.getElementById('prPopDlg');
          dlg.querySelector('[data-prstrpick="SAMT290"][data-name="IMRAN BUY BOX 2"]').click();
          const inp = dlg.querySelector('[data-prwprice="T290-32GB-BLACK"]');
          inp.value = '117.99'; inp.dispatchEvent(new Event('change', { bubbles: true }));
          await new Promise(r => setTimeout(r, 150));
          const out = { wms: { ...pr.edits.wms }, wm: { ...pr.edits.wm }, wmx: { ...pr.edits.wmx }, wmp: { ...pr.edits.wmp }, n: prNEdits(),
            tag: !!document.querySelector('#prPopDlg .pr-itag.is-newst'), minIn: !!document.querySelector('#prPopDlg [data-prmin="SAMT290"]') };
          return out;
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      check('pricing pop-up: picking a strategy fills min (margin floor, at most the price) and max (the price now); a typed price is a change',
        res2 && res2.wms.SAMT290 === 'IMRAN BUY BOX 2' && res2.wmx.SAMT290 === 129.99 && res2.wm.SAMT290 > 0 && res2.wm.SAMT290 <= 129.99 && res2.wmp['T290-32GB-BLACK'] === 117.99 && res2.n === 2 && res2.tag && res2.minIn, res2);
      if (process.env.CAPTURE_E2E_SHOT) require('node:fs').writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-stradded.png'), (await win.webContents.capturePage()).toPNG());
      // the Item box's Margin pop-over opens in place and is scrolled into
      // view, never cut off at the pop-up's foot (owner 2026-12-17)
      const resM = await exec(`(async () => {
        try {
          const dlg = document.getElementById('prPopDlg');
          dlg.querySelector('[data-pritempop="margin"]').click();
          await new Promise(r => setTimeout(r, 700));
          const op = dlg.querySelector('.pr-lpop');
          if (!op) return { err: 'no pop-over' };
          const a = op.getBoundingClientRect(), d = dlg.getBoundingClientRect();
          let clip = d; for (let el = op.parentElement; el && el !== dlg.parentElement; el = el.parentElement) { const cs = getComputedStyle(el); if (/(auto|scroll|hidden)/.test(cs.overflowY)) { const b = el.getBoundingClientRect(); clip = { top: Math.max(clip.top, b.top), bottom: Math.min(clip.bottom, b.bottom) }; } }
          const pos = getComputedStyle(op).position, inView = a.top >= clip.top - 1 && a.bottom <= clip.bottom + 1;
          // Same for all right after typing, before the box is saved
          const inp = dlg.querySelector('input[data-prov="margin"][data-prkey="T290-32GB-GRAY|WM"]');
          inp.focus(); inp.value = '12';
          const same = dlg.querySelector('[data-prmgsame]');
          const pd = new PointerEvent('pointerdown', { bubbles: true, cancelable: true });
          same.dispatchEvent(pd);
          same.click();
          await new Promise(r => setTimeout(r, 600));
          const r = prRow('T290-32GB-GRAY');
          return { pos, inView, kept: pd.defaultPrevented, mb: r && r.marginBy };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      check('pricing pop-up: the Margin pop-over opens in place and in view; Same for all takes the number just typed', resM && resM.pos === 'static' && resM.inView && resM.kept && resM.mb && resM.mb.wm === 12 && resM.mb.ebay === 12 && resM.mb.temu === 12, resM);
      if (process.env.CAPTURE_E2E_SHOT) require('node:fs').writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-marginpop.png'), (await win.webContents.capturePage()).toPNG());
      await exec(`(() => { pr.itemPop = null; prPopRender(); })()`);
      const res3 = await exec(`(async () => {
        try {
          prReview();
          const rows = document.getElementById('prReviewRows').textContent;
          const sent = prSendPayload();
          // Review's boxes and ✕ (owner 2026-12-22): a typed number is what
          // goes, a min over the max holds Send, a removed line does not go
          const D = document.getElementById('prReviewDlg'), sendB = document.getElementById('prReviewSend');
          const type = (sel, v) => { const el = D.querySelector(sel); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
          const rv = { lines: D.querySelectorAll('[data-prrvx]').length, btn: sendB.textContent };
          type('input[data-f="wmp"]', '116.5');
          rv.price = pr.edits.wmp['T290-32GB-BLACK'];
          type('input[data-f="wm"]', '500');
          rv.held = sendB.disabled && pr.edits.wm.SAMT290 < 130 && !!D.querySelector('.is-bad');
          type('input[data-f="wm"]', '100');
          rv.min = pr.edits.wm.SAMT290; rv.free = !sendB.disabled;
          [...D.querySelectorAll('tr')].find(x => /SAMT290/.test(x.textContent)).querySelector('[data-prrvx]').click();
          rv.after = prSendPayload().walmart; rv.btn2 = sendB.textContent;
          D.querySelector('[data-prrvx]').click();
          rv.none = sendB.disabled && prNEdits() === 0;
          document.getElementById('prReviewDlg').close();
          prPopClose();
          const k = window.__prKeep;
          pr.data = k.keepData; pr.edits = k.keepEd; pr.promo = k.keepPromo;
          return { rows, sent, rv };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      const rv = (res3 && res3.rv) || {};
      check('pricing review: numbers can be typed, a min over the max holds Send, a removed line is not sent', rv.lines === 2 && rv.btn === 'Send 2' && rv.price === 116.5 && rv.held && rv.min === 100 && rv.free && rv.after && rv.after.length === 1 && rv.after[0].price === 116.5 && rv.btn2 === 'Send 1' && rv.none, res3);
      const sw = (res3 && res3.sent && res3.sent.walmart) || [];
      const add = sw.find(w => w.sku === 'SAMT290'), typed = sw.find(w => w.sku === 'T290-32GB-BLACK');
      check('pricing send: the add goes with its strategy, min and max, the typed price alone',
        res3 && /Add to IMRAN BUY BOX 2/.test(res3.rows) && /no strategy/.test(res3.rows) && add && add.strategy === 'IMRAN BUY BOX 2' && add.min > 0 && add.max === 129.99
          && typed && typed.price === 117.99 && typed.min === undefined, res3);
      // ⋯ › Repricers (owner 2026-12-16): take a listing off, add one by
      // pasting its SKU; both wait for Review → Send as one repricer feed
      const res4 = await exec(`(async () => {
        try {
          const keep = { d: pr.data, e: pr.edits };
          pr.edits = { wm: {}, wmx: {}, ch: {}, wms: {}, wmp: {}, wmo: {} };
          pr.data = { rows: [{ sku: 'T290-32GB-GRAY', cost: 80, qty: 3, wfs: 0, kind: 'tablet', marginBy: {}, shipBy: {}, wm: [
              { sku: 'SAMT290', price: 129.99, buyBox: 109.99, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' },
              { sku: 'T290-32GB-BLACK-1', price: 118, buyBox: 118, strategy: 'IMRAN BUY BOX 2', min: 110, max: 125, typed: null, brk: null, promo: '' },
            ], ebay: null, temu: null }],
            settings: { wmTablet: 6, wmPhone: 8, minMargin: 5, temu: 0 }, strategies: [{ id: 'a1', name: 'IMRAN BUY BOX 2', count: 131, enabled: true, type: 'Buy Box Price', unit: '$', value: 0.01 }, { id: 'a2', name: 'IMRAN BUY BOX', count: 12, enabled: true, type: 'Buy Box Price', unit: '$', value: 0 }] };
          const menu = !!document.querySelector('#prMoreMenu #prRepBtn');
          prRepOpen();
          const D = document.getElementById('prRepDlg');
          const left = [...D.querySelectorAll('[data-rppick]')].map(tr => tr.dataset.rppick).join('|');
          D.querySelector('[data-rprm="T290-32GB-BLACK-1"]').click();
          D.querySelector('[data-rpadd]').click();
          const ta = D.querySelector('[data-rpaddtxt]');
          ta.value = 'samt290\\nNOPE-1'; ta.dispatchEvent(new Event('input', { bubbles: true }));
          await new Promise(r => setTimeout(r, 450));
          const miss = /NOPE-1/.test(D.textContent);
          D.querySelector('[data-rpaddyes]').click();
          const q = D.querySelector('[data-rpq]'), count = () => D.querySelectorAll('[data-rpitems] tbody tr').length;
          q.focus(); q.value = 't290 32gb black'; q.dispatchEvent(new Event('input', { bubbles: true }));
          const found = [count(), D.querySelector('[data-rpnote]').textContent, document.activeElement === q].join();
          q.value = 'zzz'; q.dispatchEvent(new Event('input', { bubbles: true }));
          const none = /matches/.test(D.querySelector('[data-rpitems]').textContent);
          q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true }));
          D.querySelector('[data-rpdel="a2"]').click();
          const ask = document.getElementById('wlCfTitle').textContent, safe = document.activeElement.id;
          document.getElementById('wlCfNo').click();
          await new Promise(r => setTimeout(r, 50));
          const find = { found, none, ask, safe, kept: D.querySelectorAll('[data-rppick]').length };
          const sent = prSendPayload(prRepScope());
          const rows = D.querySelectorAll('.pr-rt:not(.is-list) tbody tr:not(.pr-rmore)').length;
          D.close();
          pr.data = keep.d; pr.edits = keep.e;
          return { menu, left, miss, sent, rows, find };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      const rw = (res4 && res4.sent && res4.sent.walmart) || [];
      const off = rw.find(w => w.sku === 'T290-32GB-BLACK-1'), on = rw.find(w => w.sku === 'SAMT290');
      // Prepare listing (owner 2026-12-22): only hands the item to Claude
      {
        const LH = require('./listhand.js');
        const text = LH.message({ sku: 'OPEN-BOX-A B', kind: 'ebay', wmSku: 'A&B', itemId: '21107613528', price: 145.5 });
        const vr = (sku, ebay = null) => ({ sku, ebay, wm: [{ sku }] });
        const vs = LH.variants([vr('S26-256GB-BLACK'), vr('S26-512GB-WHITE'), vr('S26-256GB-BLUE', { price: 1 }), vr('S26-PLUS-256GB-BLACK'), vr('OPEN-BOX-S26-256GB-WHITE'), vr('S26-256GB-BLACK-CASE')], 'S26-256GB-BLACK', 'ebay').map(r => r.sku).join();
        const vt = LH.message({ sku: 'S26-256GB-BLACK', kind: 'ebay', wmSku: 'x', itemId: '1', price: 1, others: [{ sku: 'S26-512GB-WHITE', wmSku: 'W', itemId: '555', price: 800 }] });
        check('prepare listing: names the other storages and colors not listed there, never another model, grade or case',
          vs === 'S26-512GB-WHITE' && /- S26-512GB-WHITE: https:\/\/www\.walmart\.com\/ip\/555, suggested eBay price \$800\.00/.test(vt) && /DWS Stock shows none/.test(text), { vs, vt });
        const pl = LH.plainest([{ sku: 'X133-64GB-GRAY-CASE' }, { sku: 'X133-64GB-GRAY-1' }, { sku: 'X133-64GB-GRAY' }], 'X133-64GB-GRAY').map(l => l.sku).join();
        const rf = [{ wmSku: 'A', itemId: '11' }, { wmSku: 'A-CASE', itemId: '22' }];
        const two = LH.message({ sku: 'A', kind: 'ebay', ...rf[0], refs: rf, price: 1 }), twoB = LH.bulk({ kind: 'temu', items: [{ sku: 'A', ...rf[0], refs: rf, price: 1 }] });
        const long = LH.bulk({ kind: 'ebay', items: Array.from({ length: 40 }, (_, i) => { const r = [1, 2, 3, 4].map(n => ({ wmSku: `OPEN-BOX-LONG-MODEL-${i}-256GB-GRAPHITE-GLOBAL-${n}`, itemId: `2110761352${n}` })); return { sku: `OPEN-BOX-LONG-MODEL-${i}-256GB-GRAPHITE`, ...r[0], refs: r, price: 1765.99 }; }) });
        check('prepare listing: several Walmart listings go along, the plainest first, and Claude picks the most vanilla',
          pl === 'X133-64GB-GRAY,X133-64GB-GRAY-1,X133-64GB-GRAY-CASE' && /Pick the most vanilla one/.test(two) && /ip\/11 .*\n- .*ip\/22 /.test(two) && !/vanilla/.test(text)
          && /ip\/11 \(Walmart SKU A\) or .*ip\/22 \(Walmart SKU A-CASE\)/.test(twoB) && /pick the most vanilla one/.test(twoB) && long.length < 14000, { pl, two, twoB, long: long.length });
        const u = new URL(LH.link('/Users/x/Marketplace Listings', text));
        const ui = await exec(`(async () => {
          try {
            const r = { sku: 'LHE2E', wm: [{ sku: 'LHE2E', price: 200 }] };
            return { btn: /data-prkind="temu".*Prepare listing/.test(prPrepBtn(r, 'temu', 199.99)), scrap: prPrepBtn({ ...r, sku: 'SCRAP-A' }, 'ebay', 1), noWm: prPrepBtn({ sku: 'A', wm: [] }, 'ebay'), res: await api.listingPrepare('LHE2E', 'ebay', 199.99) };
          } catch (e) { return { err: String(e && e.stack || e) }; }
        })()`);
        check('prepare listing: a Claude chat in the listing folder with the item typed in, which waits for a yes',
          u.protocol === 'claude:' && u.searchParams.get('folder') === '/Users/x/Marketplace Listings' && u.searchParams.get('q') === text
          && /ip\/21107613528 \(Walmart SKU A&B, item ID 21107613528\)/.test(text) && /suggested eBay price by DWS Stock: \$145\.50/.test(text) && /QTY 0/.test(text) && /HTML description/.test(text) && /Open box/.test(text) && /Before submitting, ask for admin approval/.test(text) && /do not submit until I approve/.test(text)
          && /follow the Temu MD file/.test(LH.message({ sku: 'A', kind: 'temu', itemId: '1', price: 9 })) && !/HTML/.test(LH.message({ sku: 'A', kind: 'temu', itemId: '1', price: 9 }))
          && ui && ui.btn && ui.scrap === '' && /data-prkind="ebay"/.test(ui.noWm) && ui.res.ok === false, { text, ui });
      }
      // Walmart from the SKU alone, and Temu by its spreadsheet (owner 2026-12-22)
      {
        const LH = require('./listhand.js');
        const w = LH.walmart({ sku: 'X230-128GB-GRAY' }), conds = ['OPEN-BOX-A', 'USED-A', 'SCRAP-A'].map(sku => /\((.*)\)/.exec(LH.walmart({ sku }).split('\n\n')[1])[1]).join();
        const te = LH.message({ sku: 'A', kind: 'temu', itemId: '1', price: 9 }), tb = LH.bulk({ kind: 'temu', items: [{ sku: 'A', itemId: '1', price: 9 }] });
        const wu = await exec(`(async () => {
          try {
            const r = { sku: 'LHWM-1', wh: 3, wfs: 0, cost: 100, wm: [], ebay: { price: 150, listingSku: 'LHWM-1' }, temu: null, noList: {} };
            const all = prAllPop(r);
            return { btn: (all.match(/data-prkind="wm"/g) || []).length, only: /data-prkind="temu"/.test(all) && !/data-prkind="ebay"/.test(all), scrap: /data-prkind="wm"/.test(prPrepBtn({ sku: 'SCRAP-A', wm: [] }, 'wm')), has: prPrepBtn({ sku: 'A', wm: [{ sku: 'A' }] }, 'wm'), res: await api.listingPrepare('LHWM-1', 'wm', 0, {}) };
          } catch (e) { return { err: String(e && e.stack || e) }; }
        })()`);
        check('prepare listing: an item not on Walmart sends its SKU, the barcode on the box before one is bought',
          /SKU: X230-128GB-GRAY \(New\)/.test(w) && /section 2A/.test(w) && /GLOBAL or USA/.test(w) && !/GLOBAL or USA/.test(LH.walmart({ sku: 'X230-128GB-GRAY-GLOBAL' })) && /barcode on the box first/.test(w) && /do not submit until I approve/.test(w)
          && conds === 'Open Box,Pre-Owned: Like New,Pre-Owned: Fair' && wu && wu.btn === 1 && wu.only && wu.scrap && wu.has === '' && wu.res.ok === false, { w, conds, wu });
        const an = LH.message({ sku: 'IPAD-A16-128GB-BLUE', kind: 'ebay', others: [{ sku: 'IPAD-A16-256GB-BLUE', wmSku: '', itemId: '', price: 0 }] }), ab = LH.bulk({ kind: 'temu', items: [{ sku: 'IPAD-A16-128GB-BLUE', refs: [], price: 0 }] });
        check('prepare listing: an item not on Walmart goes to eBay and Temu by section 2A of the owner\'s files',
          /no Walmart listing for this item\. Follow section 2A of the eBay MD file/.test(an) && /Amazon price as a guide/.test(an) && /- IPAD-A16-256GB-BLUE: no Walmart listing\n/.test(an) && /no Walmart listing, ask me for the price/.test(ab) && /section 2A of the Temu MD file/.test(ab) && ![an, ab].some(t => /undefined|walmart\.com|suggested/.test(t)), { an, ab });
        check('prepare listing: Temu goes by its upload spreadsheet, never uploaded before a yes',
          [te, tb].every(t => /Use the Temu upload spreadsheet/.test(t) && /do not upload until I approve/.test(t) && !/my browser/.test(t)), { te, tb });
      }
      // ⋯ › Not listed yet (owner 2026-12-22): tick several, one chat
      {
        const LH = require('./listhand.js');
        const it = (sku, itemId, price) => ({ sku, wmSku: `${sku}-W`, itemId, price });
        const t = LH.bulk({ kind: 'ebay', items: [it('S26-256GB-BLACK', '111', 765.99), it('OPEN-BOX-S26-256GB-BLACK', '444', 600), it('S26-512GB-WHITE', '222', 869.99), it('DJ-MINI-4', '', 0)] });
        const full = LH.bulk({ kind: 'ebay', items: Array.from({ length: 40 }, (_, i) => it(`OPEN-BOX-LONG-MODEL-${i}-256GB-GRAPHITE`, '21107613528', 1765.99)) });
        check('not listed yet: one message, a model\'s variants as one listing, each approved before submitting',
          /1\. One listing with these variants:\n   - S26-256GB-BLACK \(New\).*ip\/111 .*\$765\.99\n   - S26-512GB-WHITE \(New\)[^\n]*\n2\. OPEN-BOX-S26-256GB-BLACK \(Open box\)[^\n]*\n3\. DJ-MINI-4 \(New\): Walmart SKU DJ-MINI-4-W, look up its page, ask me for the price/.test(t)
          && /QTY 0/.test(t) && /HTML description/.test(t) && /Before submitting each one, ask for admin approval/.test(t) && !/HTML/.test(LH.bulk({ kind: 'temu', items: [it('A', '1', 1)] })) && full.length < 14000, { t, full: full.length });
        const wb = LH.walmartBulk({ items: [{ sku: 'X230-128GB-GRAY' }, { sku: 'SCRAP-X230-128GB-GRAY-GLOBAL' }] });
        check('not listed yet: Walmart goes by the SKUs alone, each approved before submitting',
          /1\. X230-128GB-GRAY \(New\)\n2\. SCRAP-X230-128GB-GRAY-GLOBAL \(Pre-Owned: Fair\)/.test(wb) && /section 2A/.test(wb) && /barcode on the box first/.test(wb) && /do not submit until I approve/.test(wb) && /GLOBAL or USA spec/.test(wb), wb);
        const nu = await exec(`(async () => {
          const keep = { d: pr.data, w: pr.whatIf };
          const wait = (ms) => new Promise(r => setTimeout(r, ms));
          try {
            const r = (sku, wh, x = {}) => ({ sku, wh, wfs: 0, cost: 100, wm: [{ sku, itemId: '1', price: 200 }], ebay: null, temu: null, ...x });
            pr.whatIf = {};
            pr.data = { ...(keep.d || {}), rows: [r('NLT-256GB-BLACK', 4), r('NLT-512GB-WHITE', 6), r('OPEN-BOX-NLT-256GB-BLACK', 9), r('NLT-1TB-GRAY', 1, { ebay: { price: 1 } }), r('SCRAP-NLT-256GB-BLACK', 1), r('NLX', 50), r('NLNOWM', 5, { wm: [] })] };
            document.getElementById('prNlBtn').click();
            await wait(250);
            const skus = () => [...document.querySelectorAll('#lsRows [data-lssku]')].map(x => x.dataset.lssku).join();
            const o = { page: activePage, tab: ls.tab, segs: [...document.querySelectorAll('#lsMk [data-lskind]')].map(b => b.getAttribute('aria-label').replace(',', '').replace(' not listed', '')).join(), list: skus(), off: document.getElementById('lsFoot').hidden && document.getElementById('lsSend').disabled, grp: document.querySelector('#lsRows .ls-g').textContent };
            { const f = () => document.querySelector('[data-lsfold="NLT, New"]'); if (f().classList.contains('is-shut')) f().click();
              o.list = skus(); f().click(); o.shut = skus();
              const x = (el) => Math.round(el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).paddingRight) - parseFloat(getComputedStyle(el).borderRightWidth)), ends = (row) => [...row.children].slice(2).map(x).join();
              o.closed = [...f().children].slice(1).map(t => t.textContent).join('|'); o.lined = ends(f()) === ends(document.querySelector('.ls-table thead tr')) && ends(f()) === ends(document.querySelector('#lsRows [data-lssku]'));
              o.sugAll = f().lastElementChild.textContent; f().click(); }
            document.querySelector('#lsRows [data-lsgrp="0"]').click();
            o.picked = [...ls.pick.ebay].join(); o.send = document.getElementById('lsSend').textContent;
            document.querySelector('[data-lskind="temu"]').click(); o.temu = skus(); o.temuPick = ls.pick.temu.size;
            o.sug = [...document.querySelectorAll('[data-lssku="NLT-1TB-GRAY"] .ls-sug')].map(c => c.textContent === prMoney(prSugFor(pr.data.rows[3], 'temu', true))).join();
            document.querySelector('[data-lskind="wm"]').click(); { const w = (q) => Math.round(document.querySelector(q).getBoundingClientRect().right); o.wmFull = w('#lsRows .ls-g > td:nth-child(4)') === w('.ls-table'); } o.wm = skus(); o.sugWm = getComputedStyle(document.querySelector('#lsRows .ls-sug')).display;
            o.wmRes = await api.listingBulk('wm', [{ sku: 'NLNOWM' }]);
            o.res = await api.listingBulk('ebay', [{ sku: 'NLX', price: 1 }]);
            o.need = (await api.listingBoardSend('ebay', [{ sku: 'NLX', stock: 50, cost: 100 }]));
            return o;
          } catch (e) { return { err: String(e && e.stack || e) }; }
          finally { pr.data = keep.d; pr.whatIf = keep.w; ls.pick.ebay.clear(); ls.pick.temu.clear(); ls.pick.wm.clear(); showPage('pricing'); }
        })()`);
        check('listings: Not listed yet opens the Listings page, only what misses there, send stays off until a SKU is ticked',
          nu && nu.page === 'listings' && nu.tab === 'none' && nu.segs === 'Walmart 1,eBay 5,Temu 6' && nu.list === 'NLT-512GB-WHITE,NLT-256GB-BLACK,NLX,OPEN-BOX-NLT-256GB-BLACK,NLNOWM' && nu.off && nu.grp === 'NLT2 SKUs10$100.00' + nu.sugAll && nu.closed === 'NLT2 SKUs|10|$100.00|' + nu.sugAll && nu.lined && nu.shut === 'NLX,OPEN-BOX-NLT-256GB-BLACK,NLNOWM' && nu.sug === 'true' && nu.sugWm === 'none' && nu.wmFull
          && nu.picked === 'NLT-512GB-WHITE,NLT-256GB-BLACK' && nu.send === 'Send 2 to Grok Bot' && nu.temu.includes('NLT-1TB-GRAY') && nu.temuPick === 0 && nu.wm === 'NLNOWM' && nu.wmRes.ok === false && nu.res.ok === false && nu.need && nu.need.needSettings, nu);
      }
      // Pricing › Listings: send SKUs to Grok Bot and answer a job that needs a yes
      {
        const http = require('node:http');
        const hits = [];
        const hook = http.createServer((q, r) => {
          let b = '';
          q.on('data', (d) => { b += d; });
          q.on('end', () => {
            hits.push({ auth: q.headers.authorization, body: JSON.parse(b || '{}') });
            r.statusCode = 200; r.end('ok');
          });
        });
        await new Promise((ok) => hook.listen(0, '127.0.0.1', ok));
        const port = hook.address().port;
        const saved = await exec('api.getConfig()');
        await exec(`api.setConfig({ grokBot: { webhookUrl: 'http://127.0.0.1:${port}/hook', webhookKey: 'e2e-key' } })`);
        const ping = await exec(`api.grokBotTest({})`);
        const sent = await exec(`api.listingBoardSend('ebay', [{ sku: 'X135-128GB-GRAY', stock: 338, cost: 162 }])`);
        const jobId = sent && sent.jobId;
        const board = require('./listingboard');
        const { app } = require('electron');
        board.configure({ userData: app.getPath('userData') });
        if (jobId) board.patch('', jobId, { status: 'needs_review', step: 2, title: 'eBay X135 128GB (New)', question: '1 SKU drafted. Open questions: Keep it at qty 0? Ready to upload?', statusText: 'Ready to upload?', skus: [{ sku: 'X135-128GB-GRAY', stock: 338, cost: 162, suggestedPrice: 220 }] });
        const ui = await exec(`(async () => {
          const wait = (ms) => new Promise(r => setTimeout(r, ms));
          showPage('listings');
          await wait(300);
          ls.tab = 'queue';
          await lsBoard();
          lsRender();
          const id = '${jobId || ''}', keep = pr.data;
          const $c = (q = '') => document.querySelector('[data-lsjob="' + id + '"]' + (q ? ' ' + q : ''));
          const txt = (q) => ($c(q) || {}).textContent;
          const o = { n: ls.active };
          try {
            pr.data = { ...(keep || {}), settings: { ...((keep || {}).settings || {}), ebay: 13, ebayAd: 3, minMargin: 10 }, rows: [{ sku: 'X135-128GB-GRAY', wh: 338, cost: 162, wm: [], ebay: null, temu: null, ship: 11, noList: { ebay: {} } }] };
            ls.html = ''; lsQueueRender();
            o.tag = txt('.ls-tag'); o.bar = $c().querySelectorAll('.ls-bar .is-on').length; o.say = txt('.ls-say'); o.qs = [...$c().querySelectorAll('.ls-qn p')].map(x => x.textContent).join('|');
            o.price = $c('[data-lsprice]').value; o.pft = txt('[data-lspft]'); o.floor = txt('.ls-floor');
            $c('[data-lsuse]').click(); o.used = $c('[data-lsprice]').value + ' ' + txt('[data-lspft]') + ' ' + !$c('[data-lsuse]');
            const inp = $c('[data-lsprice]'); inp.value = '239.99'; inp.dispatchEvent(new Event('input', { bubbles: true }));
            $c('[data-lsans="0"][data-lsopt="No"]').click(); o.pressed = [...$c().querySelectorAll('[aria-pressed="true"]')].map(x => x.textContent).join();
            { const i = $c('[data-lsreply]'); i.value = 'half typ'; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); await lsBoard(); ls.html = ''; lsQueueRender(); const j = $c('[data-lsreply]'); o.kept = j.value === 'half typ' && document.activeElement === j && $c('[data-lsprice]').value === '239.99'; }
            $c('[data-lstog]').click(); o.shut = !$c('.ls-body') && $c('[data-lstog]').getAttribute('aria-expanded') === 'false' && JSON.parse(localStorage.getItem('lsOpen'))[id] === 0;
            $c('[data-lstog]').click(); o.back = !!$c('.ls-body') && $c('[data-lsreply]').value === 'half typ';
            $c('[data-lsapprove]').click();
            o.live = txt('.ls-tag') + ' ' + !!$c('.ls-av.is-live') + ' ' + !!$c('.ls-dots') + ' ' + !!$c('.ls-bar .is-live');
            await wait(600);
            const after = ls.jobs.find(j => j.jobId === id) || {};
            o.user = (after.messages || []).filter(m => m.role === 'user').map(m => m.text).join('|');
            o.wait = after.waiting && txt('.ls-tag') === 'Working' && !$c('[data-lsapprove]') && /Checking your answer/.test(txt('.ls-doing'));
            const old = (after.messages || []).map(m => m.text.slice(0, 12)).join('|'); o.once = old;
          } finally { pr.data = keep; }
          return o;
        })()`);
        const reply = hits.find((h) => h.body && h.body.type === 'reply');
        check('listings: a queue card shows Grok Bot\'s price with its profit, its questions apart with buttons, folds by its header, and animates once answered (owner 2026-12-25)',
          ui && ui.tag === 'Needs your answer' && ui.bar === 2 && ui.say === '1 SKU drafted. Ready to upload?' && ui.qs === 'Keep it at qty 0?'
          && ui.price === '220.00' && /^\$11\.80\|5\.4%$/.test(ui.pft || '') && ui.floor === '10% at $233.79' && ui.used === '233.79 $23.38|10% true' && ui.pressed === 'No' && ui.kept && ui.shut && ui.back
          && ui.live === 'Working true true true' && ui.wait, ui);
        {
          // the same words with and without the file, in both copies of the board; an old question never after its answer
          const one = { jobId: 'm', marketplace: 'ebay', status: 'needs_review', updatedAt: '2026-12-24T23:34:41.610Z', question: 'Titles leave out \\"Global\\". Approve?', messages: [{ id: 'a', role: 'bot', text: 'Titles leave out "Global". Approve?', at: '2026-12-24T23:34:41.610Z', fileName: 'x.csv' }] };
          const two = board.mergeJobs([[board.cleanJob(one)], [board.cleanJob(board.cleanJob(one))]])[0].messages;
          const done = board.cleanJob({ ...one, status: 'done', question: 'Old question?', messages: [{ id: 'u', role: 'user', text: 'Approved', at: '2026-12-24T23:30:00Z' }] }).messages;
          check('listings: a message shows once, with its file, and an answered question does not come back', two.length === 1 && two[0].fileName === 'x.csv' && done.length === 1, { two, done });
        }
        const listed = hits.find((h) => h.body && h.body.type === 'list_request');
        check('listings: Grok Bot gets the ping, the list request and Approve, with the key only in the header',
          ping && ping.ok && sent && sent.ok && listed && listed.auth === 'Bearer e2e-key' && listed.body.marketplace === 'ebay' && listed.body.skus[0].sku === 'X135-128GB-GRAY'
          && ui && ui.n >= 1 && reply && reply.body.action === 'approve' && reply.body.message === 'Approved.\nKeep it at qty 0? No.\nUse these prices: X135-128GB-GRAY $239.99.\nhalf typ' && ui.user === reply.body.message && reply.auth === 'Bearer e2e-key'
          && saved && saved.grokBot && saved.grokBot.webhookKey === '' && saved.grokBot.hasWebhookKey === false, { ping, sent, listed, reply, ui, saved: saved && saved.grokBot });
        if (process.env.CAPTURE_E2E_SHOT) {
          await exec(`(async () => {
            const wait = (ms) => new Promise(r => setTimeout(r, ms));
            const r = (sku, wh, cost, x = {}) => ({ sku, wh, wfs: 0, cost, wm: [{ sku, itemId: '1', price: 200 }], ebay: null, temu: null, ...x });
            pr.data = { rows: [
              r('X210-128GB-GRAY-CASE', 594, 180), r('X210-64GB-GRAY-CASE-USBC', 50, 170),
              r('X135-128GB-GRAY', 338, 162), r('X135-128GB-SILVER', 79, 165),
              r('X230-256GB-GRAY-GLOBAL-CASE-USBC', 100, 250), r('X230-128GB-GRAY-GLOBAL-CASE-USBC-EARPLUGS', 80, 185), r('X230-128GB-SILVER-GLOBAL-CASE-USBC', 0, 190),
              r('S26-FE-128GB-NAVY', 46, 412, { temu: { price: 1 } }), r('S26-FE-256GB-GRAPHITE', 31, 468, { temu: { price: 1 } }), r('S26-FE-128GB-BLUE', 22, 412), r('OPEN-BOX-X133-128GB-GRAY', 7, 121), r('R640-WHITE', 64, 138, { ebay: { price: 1 } }),
            ] };
            ls.kind = 'ebay'; ls.tab = 'none'; ls.q = ''; ls.pick.ebay = new Set(['X210-128GB-GRAY-CASE', 'X210-64GB-GRAY-CASE-USBC']);
            if (window.uiMenu) uiMenu.set('left'); showPage('listings'); await wait(300); ls.jobs = [{ jobId: 'j0', marketplace: 'ebay', status: 'working', skus: [{ sku: 'X135-128GB-SILVER' }] }]; lsRender();
          })()`);
          await sleep(400);
          fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-listings-none.png'), (await win.webContents.capturePage()).toPNG());
          await exec(`(async () => { ls.tab = 'queue'; await lsBoard(); const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
            pr.data = { ...pr.data, settings: { ...(pr.data.settings || {}), ebay: 13, ebayAd: 3, temu: 8, minMargin: 10 }, rows: pr.data.rows.map(r => ({ ship: 11, ...r })) };
            const k = (sku, stock, cost, suggestedPrice) => ({ sku, stock, cost, suggestedPrice }), msg = (id, role, m, text, x = {}) => ({ id, role, text, at: ago(m), ...x });
            ls.open = {}; ls.jobs = [
            { jobId: 'j1', marketplace: 'ebay', title: 'eBay X230-256GB-GRAY-GLOBAL-CASE-USBC + 2', status: 'needs_review', step: 4, draftFile: { name: 'eBay-Upload-X230.csv' }, skus: [k('X230-256GB-GRAY-GLOBAL-CASE-USBC', 98, 248, 351.99), k('X230-128GB-SILVER-GLOBAL-CASE-USBC', 0, 205, 292.99), k('X230-128GB-GRAY-GLOBAL-CASE-USBC-EARPLUGS', 75, 172, 269.99)], updatedAt: ago(48),
              messages: [msg('j1-sent', 'bot', 60, 'Sent to Grok Bot. Waiting for a draft.'), msg('b1', 'bot', 55, 'Received the request for 3 X230 bundles, checking the rules and the margin floor.'), msg('b2', 'bot', 48, '3 SKUs drafted as 2 eBay listings (draft only, nothing submitted). Listing A, one listing with both colors: X230-256GB-GRAY-GLOBAL-CASE-USBC $351.99 qty 98 (10.4% margin; the Walmart price is under 10%, so raised), X230-128GB-SILVER-GLOBAL-CASE-USBC $292.99 qty 0 (10.3%). Listing B, separate because it adds earbuds: X230-128GB-GRAY-GLOBAL-CASE-USBC-EARPLUGS $269.99 qty 75 (16.2%). Open questions: X230-128GB-SILVER-GLOBAL-CASE-USBC has stock 0, keep it at qty 0? OK to split the earbuds bundle into its own listing? Photos are missing because the Walmart gallery could not be loaded. Approve these prices?')] },
            { jobId: 'j2', marketplace: 'ebay', title: 'eBay X135-128GB-GRAY', status: 'needs_review', step: 4, skus: [k('X135-128GB-GRAY', 338, 175, 236.99)], messages: [msg('c1', 'bot', 120, 'X135-128GB-SILVER is not on eBay either, so both colors could share one listing. Keep qty at 0 for now?')], updatedAt: ago(120) },
            { jobId: 'j3', marketplace: 'temu', title: 'Temu S26-FE-128GB-BLUE', status: 'working', step: 2, statusText: 'Checking the 10% margin', skus: [k('S26-FE-128GB-BLUE', 22, 412)], messages: [msg('j3-sent', 'bot', 2, 'Sent to Grok Bot. Waiting for a draft.')], updatedAt: ago(1) },
            { jobId: 'j4', marketplace: 'ebay', title: 'eBay X210-128GB-GRAY-CASE', status: 'done', step: 6, statusText: 'CSV ready to upload', draftFile: { name: 'eBay-Upload-X210.csv' }, skus: [k('X210-128GB-GRAY-CASE', 594, 180, 258.99)], messages: [msg('d1', 'bot', 70, 'The eBay file is ready at **$258.99**. Nothing is submitted.')], updatedAt: ago(70) },
            { jobId: 'j5', marketplace: 'walmart', title: 'Walmart R640-WHITE', status: 'in_review', step: 5, statusText: 'Uploaded; Walmart processing', skus: [k('R640-WHITE', 64, 138)], messages: [], updatedAt: ago(960) },
          ]; ls.active = 3; ls.html = ''; lsRender(); document.querySelectorAll('.toast').forEach(t => t.remove()); })()`);
          await sleep(500);
          fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-listings-queue.png'), (await win.webContents.capturePage()).toPNG());
          await exec(`(async () => { await openSettings('grokbot'); })()`);
          await sleep(300);
          fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-listings-settings.png'), (await win.webContents.capturePage()).toPNG());
          await exec(`(async () => { $('settingsDialog').close(); document.documentElement.dataset.theme = 'dark'; ls.tab = 'none'; lsRender(); })()`);
          await sleep(300);
          fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-listings-none-dark.png'), (await win.webContents.capturePage()).toPNG());
          await exec(`(async () => { ls.tab = 'queue'; lsRender(); })()`);
          await sleep(250);
          fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-listings-queue-dark.png'), (await win.webContents.capturePage()).toPNG());
          await exec(`(async () => { document.documentElement.dataset.theme = 'light'; showPage('pricing'); })()`);
        } else {
          await exec(`showPage('pricing')`);
        }
        hook.close();
      }
      // Drive sync of the Grok Bot webhook, and opening a draft from returns-sync
      {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dws-gbsync-'));
        const sync = require('./grokbotsync');
        const board = require('./listingboard');
        const drafts = require('./listingdrafts');
        const { app } = require('electron');
        const sh = require('electron').shell;
        board.configure({ userData: app.getPath('userData') });
        drafts.configure({ userData: app.getPath('userData') });
        await exec(`api.setConfig({ returnsSync: { folder: ${JSON.stringify(dir)}, station: 'E2E-HERE' }, grokBot: { webhookUrl: 'http://127.0.0.1:9/hook', webhookKey: 'drive-secret', syncDrive: true } })`);
        const raw = fs.existsSync(path.join(dir, 'grok-bot-config.json')) ? fs.readFileSync(path.join(dir, 'grok-bot-config.json'), 'utf8') : '';
        const pulled = sync.read(dir);
        const note = await exec(`(async () => { await openSettings('grokbot'); const on = document.getElementById('setGbNote').textContent; const extra = !document.getElementById('setGbSyncNote').hidden; $('settingsDialog').close(); return { on, extra, sync: document.getElementById('setGbSync').checked }; })()`);
        const jobId = 'draft-job-1';
        const draftDir = path.join(dir, 'listing-drafts', jobId);
        fs.mkdirSync(draftDir, { recursive: true });
        fs.writeFileSync(path.join(draftDir, 'eBay-Upload.csv'), 'sku\\nX135\\n');
        board.upsert(dir, { jobId, marketplace: 'ebay', title: 'eBay X135', status: 'needs_review', draftFile: { name: 'eBay-Upload.csv', relativePath: `listing-drafts/${jobId}/eBay-Upload.csv` }, updatedAt: new Date().toISOString() });
        const wasOpen = sh.openPath;
        let opened = '';
        sh.openPath = async (p) => { opened = p; return ''; };
        const openRes = await exec(`api.listingBoardOpenFile(${JSON.stringify(jobId)})`);
        sh.openPath = wasOpen;
        const cached = openRes && openRes.path && fs.existsSync(openRes.path);
        check('listings: Drive sync writes an encrypted Grok Bot copy, other stations can read it, and Open file caches the draft',
          raw && !raw.includes('drive-secret') && pulled && pulled.webhookKey === 'drive-secret' && note && /returns-sync/.test(note.on) && !/stay on this computer/.test(note.on) && note.extra
          && openRes && openRes.ok && cached && opened === openRes.path, { raw: raw.slice(0, 80), pulled: pulled && { url: pulled.webhookUrl, key: pulled.webhookKey ? 'set' : '' }, note, openRes, opened, cached });
        await exec(`api.setConfig({ returnsSync: { folder: '', station: '' }, grokBot: { syncDrive: false } })`);
      }
      // ⋯ › Export to Excel (owner 2026-12-22): one line per Walmart listing,
      // only what is on screen, "Not listed" apart from a listing with no price
      {
        const { dialog: dlg, shell: sh } = require('electron');
        const was = [dlg.showSaveDialog, sh.showItemInFolder];
        const xf = path.join(require('os').tmpdir(), `prexp-${process.pid}.xlsx`);
        let offered = '';
        dlg.showSaveDialog = async (_w, o) => { offered = path.basename(o.defaultPath); return { canceled: false, filePath: xf }; };
        sh.showItemInFolder = () => {};
        const px = await exec(`(async () => {
          const keep = { d: pr.data, q: pr.q, r: pr.rules, c: pr.chip, e: pr.edits };
          try {
            const l = (sku, itemId, price) => ({ sku, itemId, price, buyBox: 0 });
            pr.rules = []; pr.chip = 'all'; pr.q = 'pxe2e';
            pr.data = { ...(keep.d || {}), rows: [
              { sku: 'PXE2E-A', wh: 12, wfs: 4, cost: 136, wm: [l('PXE2E-A-US', '21107613528', 166.48), l('PXE2E-A-1', '20387563004', 170)], ebay: null, temu: { price: null, priceSrc: '' } },
              { sku: 'PXE2E-B', cost: null, wm: [], ebay: { price: 145 }, temu: { price: null, priceSrc: 'wait' } },
              { sku: 'OTHER', cost: 1, wm: [l('OTHER', '1111111', 2)], ebay: null, temu: null }] };
            const btn = document.querySelector('#prMoreMenu #prExpBtn');
            const items = prExportItems();
            return { btn: !!btn, n: items.length, res: await api.pricingExport(prSetName(), items) };
          } catch (e) { return { err: String(e && e.stack || e) }; }
          finally { pr.data = keep.d; pr.q = keep.q; pr.rules = keep.r; pr.chip = keep.c; pr.edits = keep.e; }
        })()`);
        [dlg.showSaveDialog, sh.showItemInFolder] = was;
        const back = fs.existsSync(xf) ? require('./shipfile.js').fileSheets(xf)[0] : null;
        fs.rmSync(xf, { force: true });
        const got = JSON.stringify(back && (back.rows || back));
        check('pricing export: one line per Walmart listing on screen with its item ID and stock; Not listed, no price and still loading are told apart',
          px && px.btn && px.n === 2 && px.res && px.res.ok && px.res.count === 3 && px.res.noId === 0 && /^Pricing All \d{4}-\d\d-\d\d\.xlsx$/.test(offered)
          && got.includes('"PXE2E-A","PXE2E-A-US","21107613528","12","4","136","166.48","Not listed","","Listed, no price"')
          && got.includes('"PXE2E-A-1","20387563004"') && /"PXE2E-B","","","0","0","","","Listed","145","Listed"/.test(got) && !got.includes('OTHER'), { px, offered, got });
      }
      check('pricing repricers: the window lists the strategies; × takes a listing off, a pasted SKU goes on with a min and max',
        res4 && res4.menu && res4.left === 'a1|a2' && res4.miss && res4.rows === 2 && off && off.off === true && on && on.strategy === 'IMRAN BUY BOX 2' && on.min > 0 && on.max === 129.99, res4);
      check('pricing repricers: the search finds a SKU without its dashes and keeps the cursor; the trash asks first, with Cancel in focus',
        res4 && res4.find && res4.find.found === '1,1 found,true' && res4.find.none && res4.find.ask === 'Delete IMRAN BUY BOX?' && res4.find.safe === 'wlCfNo' && res4.find.kept === 2, res4 && res4.find);
      // ⋯ › Incentive + CB takes only commission-break files (owner
      // 2026-12-17); a Walmart listing on a promotion has its price, min, max
      // and strategy locked until the promotion ends, its commission still typeable
      const res5 = await exec(`(async () => {
        try {
          const keep = { d: pr.data, e: pr.edits, r: pr.rules, iv: pr.iv, promo: pr.promo, pop: pr.pop };
          pr.edits = { wm: {}, wmx: {}, ch: {}, wms: {}, wmp: {}, wmo: {} };
          pr.data = { rows: [
              { sku: 'E2E-PROMO', cost: 200, qty: 3, wfs: 0, kind: 'phone', wmDefault: 8, marginBy: {}, shipBy: {}, wm: [
                { sku: 'E2E-PROMO-W1', itemId: '901', price: 335.99, buyBox: 335.99, strategy: 'IMRAN BUY BOX 2', min: 320, max: 399, typed: null, brk: null, promo: '' },
                { sku: 'E2E-PROMO-W2', itemId: '902', price: 349.99, buyBox: 340, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' }], ebay: null, temu: null }],
            settings: { wmTablet: 6, wmPhone: 8, minMargin: 5, temu: 0 }, strategies: [{ id: 's1', name: 'IMRAN BUY BOX 2', enabled: true, type: 'Buy Box Price', unit: '$', value: 0.01, count: 1 }],
            incentives: [] };
          const menu = !!document.querySelector('#prMoreMenu #prIncBtn') && document.querySelector('#prIncBtn').textContent.trim() === 'Commission Breaks';
          await prIvOpen();
          const D = document.getElementById('prIncDlg');
          const addBtns = [...D.querySelectorAll('[data-ivnew]')].map(b => b.dataset.ivnew).join('|');
          const noDeals = !/Deal|Incentive/.test(D.textContent) && D.querySelector('.pr-rhd h3').textContent === 'Commission Breaks';
          D.querySelector('[data-ivnew]').click();
          const newCb = /New Commission Breaks/.test(D.textContent) && !!D.querySelector('[data-ivdrop]');
          D.close();
          const r0 = pr.data.rows[0];
          pr.promo = {};
          const before = prWmLines(r0);
          pr.promo = { 'E2E-PROMO-W1': [{ on: true, price: 335.99, was: 359.99, end: '2026-12-31' }], 'E2E-PROMO-W2': [{ on: true, price: 349.99, end: '2026-12-31' }] };
          const during = prWmLines(r0);
          prStratAssign(r0, r0.wm[1], 'IMRAN BUY BOX 2');
          const assigned = 'E2E-PROMO-W2' in pr.edits.wms;
          const fx = prFixes(r0, ['wm']).filter(f => f.set);
          pr.promo = {};
          const after = prWmLines(r0);
          pr.data = keep.d; pr.edits = keep.e; pr.rules = keep.r; pr.iv = keep.iv; pr.promo = keep.promo;
          return { menu, addBtns, noDeals, newCb,
            before: /data-prmin="E2E-PROMO-W1"/.test(before) && /data-prstradd="E2E-PROMO-W2"/.test(before),
            during: !/data-prmin=/.test(during) && !/data-prmax=/.test(during) && !/data-prstradd=/.test(during) && !/data-prwprice=/.test(during) && (during.match(/pr-wlock/g) || []).length >= 4 && !/Dec 31/.test(during.replace(/title="[^"]*"/g, '')) && /Promotion/.test(during) && /data-prov="wm"/.test(during),
            assigned, fixes: fx.length,
            after: /data-prmin="E2E-PROMO-W1"/.test(after) && /data-prstradd="E2E-PROMO-W2"/.test(after) };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      check('pricing incentives: ⋯ › Commission Breaks adds only commission-break files; a promotion locks price, min, max and strategy (commission stays), unlocked once it ends',
        res5 && res5.menu && res5.addBtns === 'cb' && res5.noDeals && res5.newCb && res5.before && res5.during && res5.assigned === false && res5.fixes === 0 && res5.after, res5);
      // a break file's end date is typed once for the whole file, with the
      // days left beside it (owner 2026-12-18: "a place to insert Commission
      // Breaks only, with a end timer as well"); past it the breaks stop
      const resCb = await exec(`(async () => {
        const keep = { d: pr.data, iv: pr.iv, pl: window.prLoad };
        try {
          window.prLoad = async () => {};
          if (!pr.data) pr.data = { rows: [], settings: {}, incentives: [] };
          const add = await api.pricingBreaksAdd([{ sku: 'E2E-CB-1', itemId: '', rate: 4, regular: 8, cap: 300, start: '2026-12-01', end: '2026-12-31' }, { sku: 'E2E-CB-2', itemId: '', rate: 2, regular: 6, cap: null, start: '', end: '', open: true }], 'E2E breaks.xlsx');
          await prIvOpen('cb:E2E breaks.xlsx');
          const D = $('prIncDlg');
          const inp = () => D.querySelector('input.pr-cbend[data-ivend]');
          const was = inp() && inp().value;
          const set = async (v) => { const i = inp(); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 500)); return (await api.pricingIncList()).cbs.find(x => x.src === 'E2E breaks.xlsx'); };
          const c1 = await set('2099-01-15');
          const t1 = D.textContent;
          const day = (await api.pricingIncList()).day;
          const c2 = await set('2026-01-01');
          const t2 = D.querySelector('tr[data-ivpick="cb:E2E breaks.xlsx"]').textContent;
          D.close();
          const del = await api.pricingCbDelete('E2E breaks.xlsx');
          return { add: add && add.ok, was, e1: c1.rows.map(x => x.end).join('|'), run1: c1.running, left1: t1.includes(prCbLeft('2099-01-15', day)) && /days left/.test(prCbLeft('2099-01-15', day)),
            e2: c2.rows.map(x => x.end).join('|'), run2: c2.running, ended: /Ended/.test(t2), del: del && del.ok };
        } catch (e) { return { err: String(e && e.stack || e) }; }
        finally { window.prLoad = keep.pl; pr.data = keep.d; pr.iv = keep.iv; }
      })()`);
      check('pricing commission breaks: an end date typed for the file goes on every break, with the days left; past it the breaks stop',
        resCb && resCb.add && resCb.was === '2026-12-31' && resCb.e1 === '2099-01-15|2099-01-15' && resCb.run1 === 2 && resCb.left1
          && resCb.e2 === '2026-01-01|2026-01-01' && resCb.run2 === 0 && resCb.ended && resCb.del, resCb);
      // owner 2026-12-25: a break file just renamed kept its old name in All ▾
      const resNow = await exec(`(async () => {
        const keep = { d: pr.data, iv: pr.iv, once: window.prLoadOnce, at: pr.loadedAt };
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        try {
          let reads = [], go = null;
          // the page's bridge can't be stubbed, so the read itself is
          window.prLoadOnce = async (force) => { reads.push(!!force); pr.loading = true; await new Promise((r) => { go = r; }); pr.loading = false; pr.loadedAt = Date.now() + reads.length; };
          showPage('pricing'); await wait(50);
          while (pr.loading) { if (go) go(); await wait(20); }
          pr.data = { rows: [], settings: {}, strategies: [], incentives: [], walmart: { ok: true } };
          reads = []; go = null;
          await api.pricingBreaksAdd([{ sku: 'E2E-NOW-1', itemId: '', rate: 4, regular: 8, cap: 300, start: '', end: '2099-12-31' }], 'E2E now.xlsx');
          await prIvOpen('cb:E2E now.xlsx');
          const i = $('prIncDlg').querySelector('input[data-ivname]');
          i.value = 'E2E December'; i.dispatchEvent(new Event('change', { bubbles: true }));
          await wait(500);
          const named = $('prChips').textContent.includes('E2E December'), readsForName = reads.length;
          $('prIncDlg').close();
          // look E (owner 2026-12-25): the blue Check Buy Box is gone, Refresh's menu holds both
          const rb = $('prRefBtn'), menu = $('prRefMenu');
          rb.click();
          const btn = menu.querySelector('[data-prrefresh]'), bbItem = menu.querySelector('[data-prbbchk]');
          const seen = !menu.hidden && btn.getClientRects().length > 0 && bbItem.getClientRects().length > 0 && !document.querySelector('#pricingPage .pr-bbbtn');
          btn.click();
          const shut = menu.hidden;
          for (let k = 0; k < 100 && !reads.length; k++) await wait(50);
          const busy = rb.disabled && rb.classList.contains('is-busy');
          prLoad(false); // a change saved while it reads
          go(); await wait(200);
          const twice = reads.join('|');
          go(); await wait(300);
          prTabShow('history'); rb.click();
          const histBb = bbItem.hidden && !menu.querySelector('[data-prrefresh]').hidden;
          prMenusClose(); prTabShow('prices');
          const done = !rb.disabled && !pr.loading && $('prBbAt').textContent.startsWith('Refreshed ');
          const still = $('prChips').textContent.includes('E2E December');
          return { named, readsForName, seen, shut, histBb, busy, twice, done, still, all: document.querySelectorAll('[data-prrefresh]').length };
        } catch (e) { return { err: String(e && e.stack || e) }; }
        finally { await api.pricingCbDelete('E2E now.xlsx'); window.prLoadOnce = keep.once; pr.data = keep.d; pr.iv = keep.iv; pr.loadedAt = keep.at; $('prBbAt').textContent = ''; }
      })()`);
      check('pricing refresh: a renamed break file shows in All at once with no price read; Refresh reads again, and a change saved during a read is read after it',
        resNow && resNow.named && resNow.readsForName === 0 && resNow.seen && resNow.shut && resNow.histBb && resNow.busy && resNow.twice === 'true|false' && resNow.done && resNow.still && resNow.all === 3, resNow);
      // Walmart's request limit: an alert at the bottom once per read, no banner (owner 2026-12-26)
      const resLimit = await exec(`(async () => {
        const keep = { d: pr.data, key: pr.limitKey };
        const o = {}, el = $('toast'), base = { ok: true, error: '', staleStatus: 0, partial: false, filled: 0, filledAt: null };
        let wm;
        const read = async (force) => { el.hidden = true; pr.data = { settings: {}, strategies: [], incentives: [], breaks: {}, ...(keep.d || {}), rows: [], walmart: wm }; prRender(); prWmLimit(wm, force); return el.hidden ? '' : el.textContent; };
        try {
          wm = { ...base, stale: true, staleWhy: 'limit', at: '2026-12-26T04:40:00Z' };
          o.first = await read(false); o.banner = !$('prNote').hidden; o.grey = $('prBbAt').textContent;
          o.again = await read(false); o.asked = await read(true);
          wm = { ...base, at: '2026-12-26T05:00:00Z' };
          o.fine = await read(false); o.greyGone = $('prBbAt').textContent;
          wm = { ...base, partial: true, filled: 3, filledAt: '2026-12-26T04:40:00Z', at: '2026-12-26T05:10:00Z' };
          o.part = await read(false); o.partBanner = !$('prNote').hidden;
          wm = { ...base, stale: true, staleWhy: 'down', staleStatus: 520, at: '2026-12-26T04:40:00Z' };
          o.down = await read(false); o.downBanner = !$('prNote').hidden;
          return o;
        } catch (e) { return { err: String(e && e.stack || e) }; }
        finally { pr.data = keep.d; pr.limitKey = keep.key; $('prBbAt').textContent = ''; el.hidden = true; prRender(); }
      })()`);
      check("pricing: Walmart's request limit is an alert at the bottom, once per read, with no banner; Walmart being down keeps its note",
        resLimit && /limit was reached\. Showing its numbers from 11:40 PM/.test(resLimit.first) && !resLimit.banner && resLimit.grey === 'Walmart numbers from 11:40 PM' && resLimit.again === '' && !!resLimit.asked
          && resLimit.fine === '' && resLimit.greyGone === '' && /part-way\. 3 listings show numbers from 11:40 PM/.test(resLimit.part) && !resLimit.partBanner && resLimit.down === '' && resLimit.downBanner, resLimit);
      // CB Creation's drafts and its sheet, driven like a person would
      const cbLive = await exec(`(async () => {
        const o = {}, wait = (ms) => new Promise(r => setTimeout(r, ms));
        o.menu = SN_GROUPS.find(g => g.tab === 'tabPricing').subs.map(s => s.label).join();
        o.start = (await api.cbList()).drafts;
        const d1 = o.start[0].id;
        await api.cbPut(d1, [{ sku: 'E2E-CB-1', itemId: '1234567890', during: '139.99' }, { sku: 'E2E-CB-2', itemId: '1234567891' }, { sku: 'E2E-CB-3', itemId: '1234567892' }]);
        await api.cbPut(d1, [{ sku: 'e2e-cb-1', before: 145.99 }]);
        await api.cbSort(d1, ['E2E-CB-3', 'E2E-CB-1', 'E2E-CB-2']);
        const cp = await api.cbNew('E2E copy', d1);
        await api.cbDel(cp.id, ['E2E-CB-2']);
        await api.cbName(d1, 'E2E January');
        o.drafts = (await api.cbList()).drafts.map(d => d.name + ':' + d.rows.map(r => r.sku.slice(-1) + (r.before || '') + '/' + (r.during || '')).join(' '));
        const was = activePage;
        await api.pricingCost('E2E-CB-2', 300);
        showPage('cb'); await wait(500);
        cbPick(d1); await wait(200);
        const row = () => document.querySelector('#cbBody tr[data-cbk="E2E-CB-2"]');
        const el = row().querySelector('[data-cbf="during"]');
        el.focus(); el.value = '419.99'; el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        o.ghost = row().querySelector('[data-cbf="before"]').placeholder;
        row().querySelector('[data-cbuse]').click(); await wait(200);
        o.row = row().innerText.replace(/\\s+/g, ' ').trim() + '|' + row().querySelector('[data-cbf="before"]').value;
        o.money = (await api.cbMoney(['E2E-CB-2', 'E2E-CB-1', 'X133-64GB-GRAY-E2E', 'S26-256GB-BLACK-E2E'])).money;
        const m = o.money['E2E-CB-2'];
        o.profit = [row().querySelector('.cbs-pf').innerText.split(' | ')[0], prMoney(419.99 - 419.99 * m.rate / 100 - 300 - m.ship)];
        o.noCost = document.querySelector('#cbBody tr[data-cbk="E2E-CB-1"] .cbs-pf').innerText;
        // right-click the SKU: its cost and commission, Profit following; Esc keeps nothing, Enter saves
        const pf = () => row().querySelector('.cbs-pf').innerText.split(' | ')[0];
        const ed = async (cost, cut, key) => {
          row().querySelector('.cbs-sku b').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); o.edDbl = !$('cbEd').hidden;
          row().querySelector('.cbs-sku b').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
          o.edMark = $('cbEdCost').selectionStart + ',' + $('cbEdCost').selectionEnd + ',' + $('cbEdCost').value.length + ',' + (document.activeElement === $('cbEdCost'));
          const was = [$('cbEd').hidden, $('cbEdCost').value, $('cbEdCut').value].join('|');
          $('cbEdCost').value = cost; $('cbEdCut').value = cut;
          $('cbEdCut').dispatchEvent(new Event('input', { bubbles: true }));
          const live = pf();
          $('cbEdCut').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); await wait(400);
          return [was, live, pf(), $('cbEd').hidden].join(' ; ');
        };
        const sum = (c, p) => prMoney(prR2(419.99 - 419.99 * p / 100 - c - m.ship));
        const saved = async () => { const r = (await api.cbList()).drafts.find(d => d.id === d1).rows.find(x => x.sku === 'E2E-CB-2'); return (r.cut ?? 'usual') + '/' + (await api.cbMoney(['E2E-CB-2'])).money['E2E-CB-2'].cost; };
        o.ed = [await ed('310', '3', 'Escape'), await saved(), await ed('310', '3', 'Enter'), await saved(), await ed('310.00', '', 'Enter'), await saved()];
        o.edWant = ['false|300.00|4 ; ' + sum(310, 3) + ' ; ' + sum(300, 4) + ' ; true', 'usual/300', 'false|300.00|4 ; ' + sum(310, 3) + ' ; ' + sum(310, 3) + ' ; true', '3/310', 'false|310.00|3 ; ' + sum(310, 4) + ' ; ' + sum(310, 4) + ' ; true', 'usual/310'];
        o.save = $('cbSave').textContent;
        o.saved = document.querySelector('#cbFoot .cbs-ok').textContent;
        cb.shared = true; cbFootRender(); o.saved += '|' + document.querySelector('#cbFoot .cbs-ok').textContent;
        // the remove cross sits beside the drag dots
        await api.cbPut(d1, [{ sku: 'E2E-CB-X' }]); cbTake(await api.cbList());
        document.querySelector('#cbBody tr[data-cbk="E2E-CB-X"] .cbs-n [data-cbdel]').click(); await wait(200);
        o.gone = !cbRow('E2E-CB-X') && !!cbRow('E2E-CB-1') && document.querySelectorAll('.cbs-t th').length === 6;
        // find shows this list's matching lines; + Add SKUs is its own box
        {
          const see = () => [...document.querySelectorAll('#cbBody tr[data-cbk]')].filter(t => t.offsetParent).map(t => t.dataset.cbk.slice(-1)).join('');
          const type = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', { bubbles: true })); };
          const keep = cb.cat; cb.cat = [{ sku: 'E2E-CB-1', itemId: '1', title: '', price: 0 }, { sku: 'E2E-CB-8', itemId: '88888', title: 'Blue tablet', price: 5 }, { sku: 'E2E-CB-6', itemId: '66666', title: '', price: 5 }, { sku: 'E2E-CB-7', itemId: '77777', title: '', price: 5 }];
          type('cbFind', 'cb-2'); const one = see() + '|' + $('cbFoot').textContent.slice(0, 11);
          type('cbFind', '1234567892'); const byId = see();
          type('cbFind', 'cb-8'); const none = see() + '|' + document.querySelector('#cbBody .cbs-none').textContent;
          document.querySelector('[data-cbaddit]').click();
          o.plus = document.querySelectorAll('#cbDrop .cbs-mk:not(.is-in)').length + ',' + document.querySelectorAll('#cbDrop .is-in').length;
          type('cbQ', 'e2e-cb-2'); type('cbQ', 'e2e-cb-1'); o.tick = $('cbDrop').textContent + '|' + document.querySelectorAll('#cbDrop .cbs-mk.is-in svg').length; type('cbQ', 'cb-8');
          const add = [$('cbAdd').hidden, $('cbQ').value, $('cbDrop').querySelectorAll('[data-cbhit]').length].join();
          $('cbDrop').querySelector('[data-cbhit]').click(); await wait(300);
          // several in one go: the search stays open, a second click takes one off again, Done goes to the first new line
          {
            const hit = (s) => [...$('cbDrop').querySelectorAll('[data-cbhit]')].find(b => b.textContent.startsWith(s));
            const on = async () => (await api.cbList()).drafts.find(d => d.id === d1).rows.map(r => r.sku.slice(-1)).filter(x => '678'.includes(x)).join('');
            const foot = () => ($('cbAddFt').hidden ? '' : $('cbAddN').textContent);
            type('cbQ', 'e2e-cb');
            hit('E2E-CB-6').click(); hit('E2E-CB-7').click(); await wait(300);
            o.many = [$('cbAdd').hidden, $('cbQ').value, foot(), document.querySelectorAll('#cbDrop .is-new').length, await on()];
            hit('E2E-CB-7').click(); await wait(300);
            o.many.push(foot(), await on());
            $('cbQ').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
            while (cb.hits[cb.at].it.sku !== 'E2E-CB-7') $('cbQ').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
            $('cbQ').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await wait(300);
            o.many.push(foot(), await on());
            $('cbAddDone').click(); await wait(50);
            o.many.push($('cbAdd').hidden, document.activeElement.closest('tr').dataset.cbk.slice(-1) + document.activeElement.dataset.cbf);
            await api.cbDel(d1, ['E2E-CB-6', 'E2E-CB-7']); cbTake(await api.cbList());
          }
          o.find = [one, byId, none, add, see().includes('8') + '|' + $('cbFind').value + '|' + $('cbAdd').hidden, (await api.cbList()).drafts.find(d => d.id === d1).rows.find(r => r.sku === 'E2E-CB-8').itemId];
          await api.cbDel(d1, ['E2E-CB-8']); cbTake(await api.cbList()); cb.cat = keep; cb.titles = null;
        }
        // an update from the main process leaves this page open (owner 2026-12-23: it kept going to Orders)
        render(); await wait(200); o.stays = activePage + '|' + $('cbPage').hidden;
        // Ctrl+Z / Cmd+Z goes back through what was done here, Shift with it forward again
        {
          cb.undo = []; cb.redo = [];
          const key = async (o) => {
            const e = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true, ...o });
            (document.activeElement || document.body).dispatchEvent(e);
            for (let i = 0; i < 40 && cb.stepping; i++) await wait(25);
            await wait(60);
            return e.defaultPrevented;
          };
          const at = async () => {
            const d = (await api.cbList()).drafts.find(x => x.id === d1), m = (await api.cbMoney(['E2E-CB-2'])).money['E2E-CB-2'];
            return d.rows.map(r => r.sku.slice(-1) + (r.before || '') + '/' + (r.during || '') + (r.cut == null ? '' : '@' + r.cut)).join(' ') + ' $' + m.cost;
          };
          const tr = (k) => document.querySelector('#cbBody tr[data-cbk="' + k + '"]');
          const seen = [await at()];
          const did = async (f) => { await f(); await wait(300); seen.push(await at()); };
          await did(() => tr('E2E-CB-1').querySelector('[data-cbdel]').click());
          await did(() => { const el = tr('E2E-CB-2').querySelector('[data-cbf="during"]'); el.focus(); el.value = '400'; el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
          await did(() => { cbDrag = { tr: tr('E2E-CB-2'), on: true, to: 0, t: 0, y: 0 }; cbDragEnd(true); });
          await did(() => ed('305', '3', 'Enter'));
          await did(() => cbPut([{ sku: 'E2E-CB-6' }, { sku: 'E2E-CB-7', during: 50 }]));
          const steps = seen.length - 1, back = [], fwd = [];
          document.activeElement.blur();
          for (let i = 0; i < steps; i++) { await key(); back.push(await at()); }
          const left0 = cb.undo.length;
          for (let i = 0; i < steps; i++) { await key({ shiftKey: true, key: 'Z' }); fwd.push(await at()); }
          o.undo = { steps: new Set(seen).size, back: JSON.stringify(back) === JSON.stringify(seen.slice(0, -1).reverse()), fwd: JSON.stringify(fwd) === JSON.stringify(seen.slice(1)), left0, seen, gotBack: back, gotFwd: fwd };
          for (let i = 0; i < steps; i++) await key({ ctrlKey: false, metaKey: true });
          o.undo.again = await at() === seen[0];
          // a price another computer has changed since stays; a cell being typed in keeps its own undo
          await cbPut([{ sku: 'E2E-CB-2', during: 400, before: null }]);
          await api.cbPut(d1, [{ sku: 'E2E-CB-2', during: 410, before: 430 }]); cbTake(await api.cbList());
          await key(); o.undo.theirs = cbRow('E2E-CB-2').during + '|' + $('toast').textContent;
          const el = tr('E2E-CB-2').querySelector('[data-cbf="during"]'); el.focus(); el.value = '41';
          o.undo.typing = await key(); el.value = el.defaultValue; el.blur();
          await api.cbPut(d1, [{ sku: 'E2E-CB-2', during: 419.99, before: 437.99 }]); cbTake(await api.cbList());
          // in + Add SKUs it takes the last one off again; a deleted draft comes back with its lines
          const cat = cb.cat;
          cbAddOpen('e2e'); cb.cat = [{ sku: 'E2E-CB-8', itemId: '88888', title: '', price: 5 }]; cbDrop();
          $('cbDrop').querySelector('[data-cbhit]').click(); await wait(300);
          const has = !!cbRow('E2E-CB-8'); await key();
          o.undo.pick = [has, !!cbRow('E2E-CB-8'), $('cbAdd').hidden, document.querySelectorAll('#cbDrop .is-new').length].join();
          cbAddClose(); cb.cat = cat;
          const gone = await api.cbNew('E2E gone', ''); await api.cbPut(gone.id, [{ sku: 'E2E-CB-5', during: 20 }]); cbTake(await api.cbList());
          cbMenu(gone.id); $('cbMenu').querySelector('[data-cbm="gone"]').click(); $('cbMenu').querySelector('[data-cbm="gone"]').click(); await wait(300);
          const left = cb.drafts.some(d => d.name === 'E2E gone'); await key();
          const d5 = cb.drafts.find(d => d.name === 'E2E gone');
          o.undo.draft = [left, d5 && cb.d === d5.id, d5 && d5.rows.map(r => r.sku + r.during).join()].join();
          await key({ key: 'y' }); o.undo.draft += ',' + cb.drafts.some(d => d.name === 'E2E gone');
          cbPick(d1); cb.undo = []; cb.redo = [];
        }
        // the Walmart page's own zoom, from the foot
        {
          const live = cb.live, open = cb.open;
          await api.wmsiteGo('1234567891', true); cb.live = '1234567891'; cb.open = true; cbFootRender();
          const tap = async (d) => { document.querySelector('#cbFoot [data-cbzoom=' + d + ']').click(); await wait(250); return document.querySelector('#cbFoot [data-cbzoom="reset"]').textContent; };
          o.zoom = [await tap('reset'), await tap('in'), await tap('in'), await tap('out'), await tap('reset'), await tap('out'), await tap('reset')].join();
          cb.open = false; cbFootRender(); o.zoom += '|' + document.querySelectorAll('#cbFoot [data-cbzoom]').length;
          // it leaves on the click itself for a pop-up or another page, and is back right after
          {
            const r = cbRow(cb.sel) || cb.rows[0], id = r.itemId, sel = cb.sel;
            cb.sel = cbKey(r.sku); r.itemId = '1234567891'; cb.open = true; cbLiveRender(); await wait(120);
            const seen = [cbShown], dlg = document.createElement('dialog');
            document.body.append(dlg);
            dlg.showModal(); seen.push(cbShown); dlg.close(); await wait(120); seen.push(cbShown); dlg.remove();
            showPage('stock'); seen.push(cbShown); showPage('cb'); await wait(300);
            // coming back reads the list again, so the line is a new one without the made-up item ID
            const r2 = cbRow(cb.sel); r2.itemId = '1234567891'; cb.live = '1234567891'; cbLiveRender(); await wait(120); seen.push(cbShown);
            cb.sel = sel; r.itemId = r2.itemId = id; cbLiveRender(); await wait(60);
            o.leaves = seen.join() + '|' + cbShown;
          }
          cb.open = open; cb.live = live; cbLiveRender();
        }
        // the divider and hidden columns, kept on this computer
        {
          const w = () => Math.round($('cbLive').getBoundingClientRect().width), g = $('cbGrip'), at = (t, x) => g.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, pointerId: 1, clientX: x }));
          const cap = g.setPointerCapture; g.setPointerCapture = () => {};
          cbColToggle('pf'); cbColToggle('pc'); // room to drag in the test's small window
          const w0 = w();
          at('pointerdown', 500); at('pointermove', 5000); at('pointerup', 5000);
          const small = [w(), localStorage.getItem('cbLiveW')].join();
          at('pointerdown', 500); at('pointermove', 460); at('pointerup', 460);
          const wider = w();
          g.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
          g.setPointerCapture = cap;
          const back = w() === w0 && localStorage.getItem('cbLiveW') === null;
          cbColToggle('pf'); cbColToggle('pc');
          document.querySelector('[data-cbcols]').click();
          document.querySelector('[data-cbcol="before"]').click(); document.querySelector('[data-cbcol="itemId"]').click();
          const shown = [...row().cells].map(c => (c.offsetParent ? 1 : 0)).join(''), kept = localStorage.getItem('cbCols');
          const ids = row().querySelector('.cbs-id').offsetParent === null, foot = document.querySelector('[data-cbcols]').textContent;
          document.querySelector('[data-cbcol="before"]').click(); document.querySelector('[data-cbcol="itemId"]').click(); document.body.click();
          o.view = { small, wider, back, shown, kept, ids, foot, all: [...row().cells].every(c => c.offsetParent), shut: $('cbCols').hidden };
        }
        o.tabs = [...document.querySelectorAll('.cbs-tab')].map(t => t.textContent).join();
        await api.cbGone(cp.id); await api.cbGone(d1);
        $('prHistDays').value = 'today'; $('prHistQ').value = 'E2E-CB-2'; await prLoadLog();
        o.hist = [...document.querySelectorAll('#prLogRows tr')].map(t => [...t.cells].slice(2, 7).map(c => c.innerText || c.textContent).join('~')).filter(t => /CB (Before|During|commission)/.test(t));
        $('prHistQ').value = ''; prLogRender();
        { showPage('pricing'); const keep = pr.data; pr.data = keep || { rows: [], incentives: [] }; await prIvOpen(); document.querySelector('#prIncDlg [data-ivcreate]').click(); await wait(100); o.link = activePage + '|' + $('prIncDlg').open; pr.data = keep; }
        o.dead = (await api.cbPut(d1, [{ sku: 'E2E-CB-9' }])).ok;
        o.end = (await api.cbList()).drafts.map(d => d.rows.length);
        showPage(was); await wait(200);
        o.hidden = $('cbPage').hidden;
        return o; })()`);
      check('cb creation: drafts are made, copied, renamed, sorted and deleted; During suggests a Before', cbLive && cbLive.menu === 'Prices,CB Creation,Listings,History'
        && JSON.stringify(cbLive.drafts) === JSON.stringify(['E2E January:3/ 1145.99/139.99 2/', 'E2E copy:3/ 1145.99/139.99']) && cbLive.ghost === '437.99' && /−4\.1%/.test(cbLive.row) && cbLive.row.endsWith('|437.99')
        && cbLive.link === 'cb|false' && cbLive.save === 'Download 2' && cbLive.saved === 'Saved on this computer only|Saved' && cbLive.tabs.startsWith('E2E January') && cbLive.dead === false && JSON.stringify(cbLive.end) === '[0]' && cbLive.hidden === true, cbLive);
      check('cb creation: Profit is the During price less the break\'s commission (tablets 2%, phones 4%), cost and shipping', cbLive && cbLive.profit[0] === cbLive.profit[1] && cbLive.noCost === 'no cost'
        && cbLive.money['E2E-CB-2'].cost === 300 && cbLive.money['E2E-CB-2'].ship > 0 && cbLive.money['X133-64GB-GRAY-E2E'].rate === 2 && cbLive.money['S26-256GB-BLACK-E2E'].rate === 4, cbLive);
      check('cb creation: the divider makes the Walmart page wider or narrower and a double click puts it back; columns hide and come back (owner 2026-12-22)', cbLive && cbLive.view && cbLive.view.small === '260,260' && cbLive.view.wider === 300 && cbLive.view.back
        && cbLive.view.shown === '110111' && cbLive.view.kept === '["before","itemId"]' && cbLive.view.ids && cbLive.view.foot === 'Columns · 2 hidden' && cbLive.view.all && cbLive.view.shut && cbLive.gone, cbLive && cbLive.view);
      check('cb creation: − and + in the foot zoom the Walmart page, a click on the % puts it back, gone while the listing is hidden (owner 2026-12-22)', cbLive && cbLive.zoom === '100%,110%,120%,110%,100%,90%,100%|0', cbLive && cbLive.zoom);
      check('cb creation: the Walmart page leaves at once for a pop-up or another page and comes back after (owner 2026-12-24)', cbLive && cbLive.leaves === 'true,false,true,false,true|false', cbLive && cbLive.leaves);
      check('cb creation: Add SKUs marks a SKU on the list with a tick and one it can add with a plus (owner 2026-12-22)', cbLive && cbLive.plus === '1,0' && /\|1$/.test(cbLive.tick) && !/Added/.test(cbLive.tick), cbLive && [cbLive.plus, cbLive.tick]);
      check('cb creation: Add SKUs stays open to add several, a second click takes one off, Done goes to the first new line (owner 2026-12-23)', cbLive && JSON.stringify(cbLive.many) === JSON.stringify([false, 'e2e-cb', '3 added', 3, '867', '2 added', '86', '3 added', '867', true, '8during']), cbLive && cbLive.many);
      check('cb creation: a background update never leaves it for Orders (owner 2026-12-23)', cbLive && cbLive.stays === 'cb|false', cbLive && cbLive.stays);
      check('cb creation: Ctrl+Z / Cmd+Z goes back through removed, edited, dragged, cost and added lines, Shift forward again (owner 2026-12-23)', cbLive && cbLive.undo && cbLive.undo.steps === 6 && cbLive.undo.back && cbLive.undo.fwd && cbLive.undo.again && cbLive.undo.left0 === 0, cbLive && cbLive.undo);
      check('cb creation: undo leaves what another computer changed and a cell being typed in, works in Add SKUs, and brings a deleted draft back', cbLive && cbLive.undo && cbLive.undo.theirs === '410|That was changed since, so it stays.' && cbLive.undo.typing === false && cbLive.undo.pick === 'true,false,false,0' && cbLive.undo.draft === 'false,true,E2E-CB-520,false', cbLive && cbLive.undo);
      check('cb creation: find narrows this list by SKU or item ID and offers to add what is not in it; adding has its own search (owner 2026-12-22)', cbLive && JSON.stringify(cbLive.find) === JSON.stringify(['2|1 of 3 SKUs', '3', '|“cb-8” is not in this list. Add it', 'false,cb-8,1', 'true||true', '88888']), cbLive && cbLive.find);
      check('cb creation: right-click a SKU changes its cost (Prices\' own) and its commission (this line only); Esc changes nothing', cbLive && JSON.stringify(cbLive.ed) === JSON.stringify(cbLive.edWant), cbLive);
      check('cb creation: a double click opens nothing, and the cost opens with the cursor at its end and nothing marked (owner 2026-12-23)', cbLive && cbLive.edDbl === false && cbLive.edMark === '6,6,6,true', cbLive && [cbLive.edDbl, cbLive.edMark]);
      check('pricing history: CB Creation\'s prices and commission show in the table', cbLive && ['E2E-CB-2~CB During · E2E January~~$419.99~', 'E2E-CB-2~CB Before · E2E January~~$437.99~', 'E2E-CB-2~CB commission · E2E January~4%~3%~▼ 1 pts'].every(x => cbLive.hist.includes(x)), cbLive && cbLive.hist);
      // the same through the shared folder: this computer's steps go in its own
      // file there, another computer's file is read back into the draft
      {
        const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dws-cb-'));
        await exec(`api.setConfig({ returnsSync: { folder: ${JSON.stringify(dir)}, station: 'E2E-HERE' } })`);
        await sleep(400);
        const id = await exec(`(async () => { const d = await api.cbNew('E2E shared', ''); await api.cbPut(d.id, [{ sku: 'E2E-CB-7', during: 139.99 }]); await api.pricingCost('E2E-CB-7', 90); await api.pricingCost('E2E-CB-7', 95); return d.id; })()`);
        const mine = fs.readFileSync(path.join(dir, 'prshare-E2E-HERE.jsonl'), 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)).filter(e => e.d === id).map(e => e.t);
        fs.appendFileSync(path.join(dir, 'prshare-E2E-THERE.jsonl'), JSON.stringify({ u: 'e2e-there', at: new Date(Date.now() + 1000).toISOString(), station: 'E2E-THERE', by: '', t: 'cbput', d: id, rows: [{ sku: 'E2E-CB-7', before: 145.99, cut: 3 }] }) + '\n');
        // the file there but not readable (Google Drive stopped): nothing is written in twice
        const RS = require('./retsync.js'), rf = fs.readFileSync, mineF = path.join(dir, 'prshare-E2E-HERE.jsonl');
        const okOwn = (RS.readOwnAux('prshare') || []).length;
        fs.readFileSync = (p, ...a) => { if (p === mineF) throw new Error('offline'); return rf(p, ...a); };
        const offOwn = RS.readOwnAux('prshare');
        fs.readFileSync = rf;
        const ownOk = okOwn > 1 && offOwn === null && JSON.stringify(RS.readOwnAux('e2e-none')) === '[]' && new Set(rf(mineF, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x).u)).size === okOwn;
        const seen = await exec(`(async () => { const r = (await api.cbList()).drafts.find(d => d.id === ${JSON.stringify(id)}).rows[0]; const log = (await api.pricingLog()).entries.filter(e => (e.sku || e.listing) === 'E2E-CB-7'); return { shared: (await api.cbList()).shared, row: [r.before, r.during, r.cut].join(), log: log.map(e => [e.station, e.field, e.was, e.now].join('|')).sort() }; })()`);
        await exec(`api.cbGone(${JSON.stringify(id)}).then(() => api.setConfig({ returnsSync: { folder: '', station: '' } }))`);
        await sleep(300);
        check('cb creation: a draft goes to the shared folder, another computer\'s changes come back into it, and History names each computer', mine.join() === 'cbnew,cbput' && seen.shared === true && ownOk && seen.row === '145.99,139.99,3'
          && ['E2E-HERE|cbAdd||', 'E2E-HERE|cost|90|95', 'E2E-THERE|cbBefore||145.99', 'E2E-THERE|cbCut|4|3'].every(x => seen.log.includes(x)), { mine, seen });
      }
      // Walmart's own file names Item IDs only: the window shows our SKU for
      // each, found by Item ID and condition, and a name typed for the file
      // (owner 2026-12-18: "i want to add a name for the entered file")
      const idsF = require('node:path').join(app.getPath('userData'), 'walmart-itemids.json');
      const idsKeep = fs.existsSync(idsF) ? fs.readFileSync(idsF, 'utf8') : null;
      { let c = {}; try { c = JSON.parse(idsKeep || '{}'); } catch { c = {}; } c.map = { ...(c.map || {}), 'E2E-CBW-1': '777001', 'OPEN-BOX-E2E-CBW-1': '777001' }; fs.writeFileSync(idsF, JSON.stringify(c)); }
      const resCbN = await exec(`(async () => {
        const keep = { d: pr.data, iv: pr.iv, pl: window.prLoad };
        try {
          window.prLoad = async () => {};
          if (!pr.data) pr.data = { rows: [], settings: {}, incentives: [] };
          const add = await api.pricingBreaksAdd([{ sku: '', itemId: '777001', cond: '1', rate: 4, regular: 8, cap: 500, start: '2026-12-01', end: '2099-01-01' }, { sku: '', itemId: '777001', cond: '9', rate: 2, regular: 8, cap: 450, start: '2026-12-01', end: '2099-01-01' }], 'E2E Walmart CB.csv', 'E2E phones');
          await prIvOpen('cb:E2E Walmart CB.csv');
          const D = $('prIncDlg');
          const list = D.querySelector('tr[data-ivpick="cb:E2E Walmart CB.csv"] .pr-rnm').textContent;
          const nm = D.querySelector('input.pr-cbname[data-ivname]');
          const nm0 = nm && nm.value;
          const items = [...D.querySelectorAll('.pr-rbox:last-child .pr-rt tbody tr td:first-child')].map(td => td.textContent);
          nm.value = 'December phones'; nm.dispatchEvent(new Event('change', { bubbles: true }));
          await new Promise(r => setTimeout(r, 500));
          const L = await api.pricingIncList();
          const c = L.cbs.find(x => x.src === 'E2E Walmart CB.csv');
          const title = D.querySelector('.pr-rbox:last-child .pr-rbh').textContent;
          D.close();
          const del = await api.pricingCbDelete('E2E Walmart CB.csv');
          return { add: add && add.ok, count: add && add.count, list, nm0, items, name: c && c.name, title, del: del && del.ok };
        } catch (e) { return { err: String(e && e.stack || e) }; }
        finally { window.prLoad = keep.pl; pr.data = keep.d; pr.iv = keep.iv; }
      })()`);
      if (idsKeep == null) fs.rmSync(idsF, { force: true }); else fs.writeFileSync(idsF, idsKeep);
      check('pricing commission breaks: Item ID rows show our SKU by condition (new / open box); a name typed for the file replaces the file name',
        resCbN && resCbN.add && resCbN.count === 2 && resCbN.list === 'E2E phones' && resCbN.nm0 === 'E2E phones'
          && resCbN.items.length === 2 && /^E2E-CBW-1777001 · New$/.test(resCbN.items[0]) && /^OPEN-BOX-E2E-CBW-1777001 · Open box$/.test(resCbN.items[1])
          && resCbN.name === 'December phones' && /December phones/.test(resCbN.title) && resCbN.del, resCbN);
      // every break accounted for (owner 2026-12-25: "there might be some
      // unmapped or unrecgonized"): linked, on Walmart but not linked, unknown
      {
        const P = require('./pricing.js');
        const rows = [{ sku: 'L-US' }, { sku: 'L-INT' }, { sku: 'loose-us' }, { sku: 'TYPO' }, { sku: '', itemId: '9' }];
        const sk = [['L-US'], ['L-INT'], ['loose-us'], ['TYPO'], []];
        const ls = [{ sku: 'l-us', lwSku: 'L' }, { sku: 'L-INT', lwSku: 'L' }];
        const got = P.breakLinks(rows, sk, ls, new Set(['L-US', 'L-INT', 'LOOSE-US'])).map(x => x.link + ':' + x.lw).join();
        const unread = P.breakLinks(rows, sk, ls, new Set()).map(x => x.link).join('');
        const ui = await exec(`(async () => {
          const keep = { d: pr.data, iv: pr.iv };
          try {
            pr.data = { rows: [], settings: {}, incentives: [{ key: 'cb:E2E', name: 'E2E', skus: ['L-US'], itemIds: [] }] };
            const row = (sku, link, lw) => ({ sku, itemId: '1', cond: '1', skus: [sku], link, lw, rate: 4, regular: 8, on: true });
            const rows = [row('L-US', 'ok', 'L'), row('L-INT', 'ok', 'L'), row('LOOSE-US', 'no', ''), row('TYPO', 'none', '')];
            const D = $('prIncDlg');
            const read = () => ({ sum: D.querySelector('[data-ivlink]').textContent, first: [...D.querySelectorAll('.pr-rbox:last-child tbody tr td:first-child')].map(t => t.textContent.replace(/New$/, '')).join('|') });
            pr.iv = { sel: 'cb:E2E', data: { day: '2026-12-25', cbs: [{ src: 'E2E', name: 'E2E', count: 4, running: 4, end: '', rows }] }, d: null, err: '' };
            prIvRender(); const saved = read();
            pr.iv.sel = 'new-cb'; pr.iv.d = { file: 'E2E', name: '', end: '', breaks: rows.map(({ link, lw, skus, ...b }) => b), skus: rows.map(x => x.skus), links: rows.map(x => ({ link: x.link, lw: x.lw })) };
            prIvRender(); const fresh = read();
            const t = prFxTest('inc:cb:E2E');
            return { saved, fresh, set: [t({ sku: 'L', wm: [{ sku: 'l-us' }] }), t({ sku: 'L-US', wm: [] })].join() };
          } catch (e) { return { err: String(e && e.stack || e) }; }
          finally { pr.data = keep.d; pr.iv = keep.iv; }
        })()`);
        const sum = '2 linked to 1 SKU1 not linked, 1 not found', first = 'LOOSE-USNot linked|TYPONo listing found|L-US|L-INT';
        check('pricing commission breaks: a listing not linked to Linnworks, or not found, is counted and listed first, on import and after',
          got === 'ok:L,ok:L,no:,none:,none:' && unread === '' && ui && ui.saved && [ui.saved, ui.fresh].every(x => x.sum === sum && x.first === first) && ui.set === 'true,false', { got, unread, ui });
      }
      // the Sales sets in All ▾ (owner 2026-12-18): Fast movers (5+ sold in 7
      // days), Slow movers (in stock, no sale in 7+ days), Leftovers (1-2 left,
      // no sale in 30 days); units only, exact days, an Issue that opens the
      // four checks, its fix only filling the edit in
      const resSl = await exec(`(async () => {
        const keep = { d: pr.data, e: pr.edits, r: pr.rules, pl: window.prLoad, chip: pr.chip };
        window.__slKeep = keep;
        try {
          window.prLoad = async () => {};
          const ago = (d) => new Date(Date.now() - d * 86400000 - 3600000).toISOString();
          const base = { cost: 150, ship: 8, shipBy: {}, marginBy: {}, kind: 'phone', wmDefault: 8, noList: { ebay: {}, temu: {} }, histFrom: Date.now() - 115 * 86400000, months: null };
          const w = (sku, o) => ({ sku, price: 219.99, buyBox: 219.99, strategy: 'IMRAN BUY BOX 2', min: 180, max: 260, typed: null, brk: null, promo: '', ...o });
          pr.edits = { wm: {}, wmx: {}, ch: {}, wms: {}, wmp: {}, wmo: {} };
          pr.data = { rows: [
            { ...base, sku: 'E2E-FAST', wh: 6, wfs: 0, sold7: 9, sold30: { all: 30 }, sold90: 90, lastSale: ago(0), wm: [w('E2E-FAST-W')], ebay: { listingSku: 'E2E-FAST', price: 229.99, qty: 6, fee: null, ad: null }, temu: { listingSku: 'E2E-FAST', price: 225, qty: 6, fee: null } },
            { ...base, sku: 'E2E-SLOW', wh: 11, wfs: 3, sold7: 0, sold30: { all: 0 }, lastSale: ago(63), wm: [w('E2E-SLOW-W', { price: 229.99, buyBox: 204.99, min: 214.99 })], ebay: { listingSku: 'E2E-SLOW', price: 239.99, qty: 11, fee: null, ad: null }, temu: { listingSku: 'E2E-SLOW', price: 235, qty: 11, fee: null } },
            { ...base, sku: 'E2E-LEFT', wh: 2, wfs: 0, sold7: 0, sold30: { all: 0 }, lastSale: null, wm: [w('E2E-LEFT-W')], ebay: null, temu: null },
            { ...base, sku: 'E2E-NEW', wh: 4, wfs: 0, sold7: 1, sold30: { all: 2 }, lastSale: ago(2), wm: [w('E2E-NEW-W')], ebay: null, temu: null },
            { ...base, sku: 'E2E-OUT', wh: 0, wfs: 0, sold7: 1, sold30: { all: 6 }, lastSale: ago(4), wm: [w('E2E-OUT-W')], ebay: null, temu: null },
            { ...base, sku: 'E2E-JUSTIN', wh: 20, wfs: 0, sold7: 0, sold30: { all: 0 }, lastSale: null, lastIn: ago(3), wm: [w('E2E-JUSTIN-W')], ebay: null, temu: null },
          ], settings: { wmTablet: 6, wmPhone: 8, minMargin: 5, temu: 0 }, strategies: [], incentives: [] };
          showPage('pricing');
          pr.chip = 'all'; pr.setOpen = true; prRender();
          const menu = [...document.querySelectorAll('#prSetMenu [data-prset^="sales:"]')].map(b => b.dataset.prset + ':' + b.querySelector('small').textContent + ':' + (b.querySelector('.pr-minfo') || {}).title).join('|');
          const dots = document.querySelectorAll('#prSetMenu .pr-sdot.is-fast, #prSetMenu .pr-sdot.is-slow, #prSetMenu .pr-sdot.is-left, #prSetMenu .pr-sdot.is-out').length;
          const ids = () => [...document.querySelectorAll('#prRows .pr-skubtn')].map(b => b.textContent).join('|');
          const head = () => [...document.querySelectorAll('#prSecPrices thead th')].map(t => t.textContent).join('|');
          prSetChoose('sales:fast'); const fast = ids(), fastHead = head(), fastRow = document.querySelector('#prRows tr').textContent;
          const keepDays = prViewGet().days;
          const soldAt = (d) => { document.querySelector('[data-prsdays="' + d + '"]').click(); return document.querySelectorAll('#prRows tr td')[3].textContent.trim(); };
          const sw = soldAt('7') + '|' + soldAt('90');
          prViewSet('days', keepDays);
          prSetChoose('sales:left'); const left = ids(), leftHead = head();
          prSetChoose('sales:slow'); const slow = ids(), slowHead = head();
          const slowRow = document.querySelector('#prRows tr').textContent;
          const iss = document.querySelector('[data-prck="E2E-SLOW"]');
          iss.click();
          const pop = $('prCkPop'), ckTxt = pop.hidden ? '' : pop.textContent;
          await new Promise(r => setTimeout(r, 1200));
          prCkRender();
          return { sw, dots, menu, fast, fastHead, fastRow, left, leftHead, slow, slowHead, slowRow, issue: iss.textContent, ckTxt, rows: [...pop.querySelectorAll('.pr-ckr')].map(x => x.className + ':' + x.querySelector('.pr-ckl').textContent).join('|') };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-slow-movers.png'), (await win.webContents.capturePage()).toPNG());
      const resSl2 = await exec(`(async () => {
        try {
          const go = document.querySelector('#prCkPop [data-prckfx]');
          const btn = go && go.textContent;
          if (go) go.click();
          const set = pr.edits.wm['E2E-SLOW-W'];
          const closed = $('prCkPop').hidden;
          prOpen('E2E-SLOW', 'all');
          await new Promise(r => setTimeout(r, 400));
          const D = $('prPopDlg');
          const tag = (D.querySelector('.pr-nstag') || {}).textContent || '';
          const fix = [...D.querySelectorAll('.pr-lfix .pr-lft')].map(x => x.textContent).join('|');
          return { btn, set, closed, tag, fix };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      if (process.env.CAPTURE_E2E_SHOT) fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-slow-popup.png'), (await win.webContents.capturePage()).toPNG());
      if (process.env.CAPTURE_E2E_SHOT) {
        await exec(`(async () => { try { prPopClose(); } catch {} await new Promise(r => setTimeout(r, 500)); prSetChoose('sales:fast'); await new Promise(r => setTimeout(r, 900)); return 1; })()`);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-fast-movers.png'), (await win.webContents.capturePage()).toPNG());
      }
      await exec(`(() => { try { prPopClose(); } catch {} const k = window.__slKeep || {}; pr.data = k.d || null; pr.rules = k.r || []; pr.edits = k.e || { wm: {}, wmx: {}, ch: {}, wms: {}, wmp: {}, wmo: {} }; pr.chip = k.chip || 'all'; if (k.pl) window.prLoad = k.pl; pr.ck = null; prCkRender(); return 1; })()`);
      check('pricing sales sets: Fast / Slow movers / Leftovers in All ▾ with their rule behind an ⓘ; their own columns; Slow sorted longest unsold first; Issue opens the four checks and its fix fills the min',
        resSl && !resSl.err && resSl.dots === 4 && resSl.menu === 'sales:fast:1:5+ sold in the last 7 days|sales:slow:3:Under 5 sold in the last 7 days|sales:left:1:1–2 units left, no sale in 30 days|sales:out:1:Nothing on hand, under 5 sold in the last 7 days'
          && resSl.fast === 'E2E-FAST' && /On hand\|Sold 7D30D90D\|Stock lasts/.test(resSl.fastHead) && resSl.sw === '9|90' && /Running low/.test(resSl.fastRow)
          && resSl.left === 'E2E-LEFT' && /Left\|Sold 7D30D90D\|No sale for\|Issue/.test(resSl.leftHead)
          && resSl.slow === 'E2E-SLOW|E2E-JUSTIN|E2E-NEW' && /On hand\|Sold 7D30D90D\|No sale for\|Issue/.test(resSl.slowHead) && !/\$|Cost/.test(resSl.slowHead)
          && resSl.issue === 'Min over Buy Box' && /Why it's stuck/.test(resSl.ckTxt) && /11 \+ 3 WFS/.test(resSl.ckTxt)
          && resSl.rows === 'pr-ckr:Listed|pr-ckr:Stock|pr-ckr is-bad:Price|pr-ckr:Demand'
          && resSl2 && resSl2.btn === 'Set min $204.99' && resSl2.set === 204.99 && resSl2.closed && /No sale for 63 days/.test(resSl2.tag) && !/Losing on price/.test(resSl2.fix), { resSl, resSl2 });
      {
        const t0 = new Date(Date.now() - 5 * 86400000).toISOString(), t1 = new Date(Date.now() - 2 * 86400000).toISOString();
        db.logStockChanges([{ gid: 'e2e:in-1', sku: 'E2E-IN-SKU', createdAt: t0, delta: 20, levelAfter: 20, reason: 'bulk-add', computer: 'E2E', note: '' },
          { gid: 'e2e:in-2', sku: 'E2E-IN-SKU', createdAt: t1, delta: 1, levelAfter: 21, reason: 'return', computer: 'E2E', note: '' }]);
        const li = db.stockInLast()['E2E-IN-SKU'];
        check('pricing sales sets: stock in counts (a return does not) for Slow movers\' no-sale clock', li && Math.abs(Date.parse(li) - Date.parse(t0)) < 1000, li);
      }
      // Profit is at our own price, losing too (owner 2026-12-17: "You should do
      // it based on our price"); a Buy Box under the margin is a To fix line;
      // eBay / Temu Suggested never goes under their margin, even when Walmart
      // loses money (owner: "this doesnt make sense")
      const resP = await exec(`(() => {
        const keep = pr.data;
        try {
          pr.data = { rows: [], settings: { wmTablet: 6, wmPhone: 8, minMargin: 5, temu: 0 }, strategies: [] };
          const mk = (price) => ({ sku: 'PIXEL-E2E', cost: 735, ship: 8.5, shipBy: {}, marginBy: {}, wh: 20, wfs: 0, kind: 'phone', wmDefault: 8, noList: { ebay: {}, temu: {} },
            wm: [{ sku: 'PIXEL-E2E-W', price, buyBox: 799.99, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' }], ebay: null, temu: null });
          const r = mk(949.99), r2 = mk(760);
          pr.data.rows = [r];
          const i = prWmInfo(prOn(r, 'wm'), r.wm[0]);
          const fx = prFixes(r, ['wm']).map(f => f.text + ' | ' + f.note);
          const mg = (row, kind) => { const sg = prSugFor(row, kind, true); const ro = prOn({ ...row, [kind]: {} }, kind); const pf = prProfit(ro, sg, kind === 'ebay' ? prEbFee(ro) : prTmFee(ro), kind === 'ebay' ? prEbAd(ro) : 0); return { sg, m: pf / sg }; };
          return { at: i.at, p: i.p, fx, e1: mg(r, 'ebay'), e2: mg(r2, 'ebay'), t2: mg(r2, 'temu'), w2: prWmInfo(prOn(r2, 'wm'), r2.wm[0]).p };
        } catch (e) { return { err: String(e && e.stack || e) }; } finally { pr.data = keep; }
      })()`);
      check('pricing: Walmart Profit at our price while losing; Buy Box under the margin is a To fix line; Suggested keeps the margin when Walmart loses money',
        resP && resP.at === 949.99 && Math.abs(resP.p - 130.49) < 0.02 && resP.fx.some(t => /^Buy Box under 5% margin \| Matching the Buy Box makes -0\.9% at \$799\.99/.test(t))
          && resP.w2 < 0 && resP.e2.m >= 0.0499 && resP.t2.m >= 0.0499 && /\.99$/.test(String(resP.e2.sg)) && resP.e1.sg > resP.e2.sg, resP);
      // the first read shows the four sources in a small card, no GIFs
      // (owner 2026-12-17: "NO MORE GIFS, give me something more
      // professional"; he picked A, Steps, on 2026-12-18): each waits, reads
      // with a spinner, then a tick, a count in the head and a line under it
      const ld0 = await exec(`(() => { window.__ldKeep = $('prRows').innerHTML; prLoadShow(); return { steps: [...document.querySelectorAll('#prLoad .pr-lstep')].map(e => e.dataset.prstep + ':' + e.className.replace('pr-lstep ', '')), video: document.querySelectorAll('#prLoad video').length, shown: !$('prLoad').hidden, table: getComputedStyle(document.querySelector('#prSecPrices .pr-grid')).display }; })()`);
      win.webContents.send('pricing:progress', { step: 'lw', state: 'done' });
      win.webContents.send('pricing:progress', { step: 'wm', state: 'on' });
      await sleep(150);
      const ld1 = await exec(`(() => { const q = (k) => document.querySelector('#prLoad [data-prstep="' + k + '"]'); const o = { cnt: document.querySelector('#prLoad .pr-lcnt').textContent, msg: document.querySelector('#prLoad .pr-lmsg').textContent, lw: q('lw').className + '|' + q('lw').textContent + '|' + !!q('lw').querySelector('.pr-lok'), wm: q('wm').className + '|' + q('wm').textContent + '|' + !!q('wm').querySelector('.pr-lspin'), eb: q('ebay').className }; prLoadHide(); $('prRows').innerHTML = window.__ldKeep; return { ...o, hidden: $('prLoad').hidden, empty: $('prLoad').innerHTML === '', table: getComputedStyle(document.querySelector('#prSecPrices .pr-grid')).display }; })()`);
      check('pricing loading: a card with Linnworks, eBay, Temu, Walmart (waiting, spinner, tick), a count and what is read, no GIFs; gone when the read ends',
        ld0 && ld0.steps.join() === 'lw:is-wait,ebay:is-wait,temu:is-wait,wm:is-wait' && ld0.video === 0 && ld0.shown && ld0.table === 'none'
          && ld1 && ld1.cnt === '1 / 4' && /Walmart prices and Buy Box/.test(ld1.msg) && ld1.lw === 'pr-lstep is-done|LinnworksDone|true'
          && ld1.wm === 'pr-lstep is-on|WalmartReading…|true' && ld1.eb === 'pr-lstep is-wait' && ld1.hidden && ld1.empty && ld1.table !== 'none', { ld0, ld1 });
      // ⋯ › Margins (owner 2026-12-17): All items 10%, Open box 20%, typed
      // SKUs 30% on Walmart only; the lower rule wins, a blank falls through,
      // a margin typed on the item wins over every rule
      const res6 = await exec(`(async () => {
        try {
          const keep = { d: pr.data, mg: pr.mg };
          const row = (sku, mb) => ({ sku, cost: 50, qty: 1, wfs: 0, kind: 'phone', wmDefault: 8, marginBy: mb || {}, shipBy: {}, wm: [], ebay: null, temu: null });
          pr.data = { rows: [row('S24-128GB-BLACK'), row('OPEN-BOX-S24-128GB-BLACK'), row('OPEN-BOX-A15-64GB-BLUE'), row('USED-S23-64GB-GRAY', { wm: 7 })],
            settings: { minMargin: 5, marginRules: [] }, strategies: [] };
          const menu = !!document.querySelector('#prMoreMenu #prMgBtn');
          prMgOpen();
          const D = document.getElementById('prMgDlg');
          const first = D.querySelector('[data-mgv="0"][data-mgm="wm"]').value;
          const set = (sel, v, ev) => { const el = D.querySelector(sel); el.value = v; el.dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
          for (const m of ['wm', 'ebay', 'temu']) set('[data-mgv="0"][data-mgm="' + m + '"]', '10');
          D.querySelector('[data-mgadd]').click();
          set('[data-mgk="1"]', 'open', 'change');
          for (const m of ['wm', 'ebay', 'temu']) set('[data-mgv="1"][data-mgm="' + m + '"]', '20');
          D.querySelector('[data-mgadd]').click();
          set('[data-mgk="2"]', 'skus', 'change');
          set('[data-mgq="2"]', 'a15-64');
          const res = [...D.querySelectorAll('[data-mgres="2"] [data-mgpick]')].map(b => b.dataset.sku);
          D.querySelector('[data-mgres="2"] [data-mgpick]').click();
          set('[data-mgv="2"][data-mgm="wm"]', '30');
          const n2 = D.querySelector('[data-mgn="2"]').textContent;
          const foot = D.querySelector('#prMgN').textContent;
          D.querySelector('[data-mgsave]').click();
          await new Promise(r => setTimeout(r, 400));
          const R = pr.data.rows;
          const got = R.map(r => [prMm(r, 'wm'), prMm(r, 'ebay')].join('/')).join(' ');
          const saved = (pr.data.settings.marginRules || []).map(x => x.k).join('|');
          const back = await api.pricingSettings({ marginRules: [] });
          pr.data = keep.d; pr.mg = keep.mg;
          return { menu, first, res, n2, foot, got, saved, open: D.open, cleared: back && back.ok && back.settings.marginRules.length === 0 };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      check('pricing margins: rules by set and typed SKUs, the lower rule wins, a blank falls through, a typed margin wins; saved and shared as a setting',
        res6 && res6.menu && res6.first === '5' && JSON.stringify(res6.res) === '["OPEN-BOX-A15-64GB-BLUE"]' && res6.n2 === '1' && /4 items/.test(res6.foot) && res6.got === '10/10 20/20 30/20 7/10'
          && res6.saved === 'all|open|skus' && res6.open === false && res6.cleared, res6);
      // To fix keeps a losing listing whose Buy Box is under the margin
      // (owner 2026-12-17: the line went away at a 10% Walmart margin)
      const res8 = await exec(`(() => {
        try {
          const keep = pr.data;
          const r = { sku: 'S25-ULTRA-512GB-BLACK', cost: 780, ship: 8.5, shipBy: { wm: { ship: 8.5, src: 'typed', n: 0 } }, marginBy: { wm: 10 }, wh: 13, wfs: 0, kind: 'phone', wmDefault: 8,
            wm: [{ sku: 'S25-ULTRA-512GB-BLACK-3-INT', price: 875, buyBox: 859, strategy: 'IMRAN BUY BOX 2', min: 875, max: 939.97, typed: null, brk: null, promo: '' }], ebay: null, temu: null };
          pr.data = { rows: [r], settings: { minMargin: 5, wmPhone: 8 }, strategies: [] };
          const at10 = prFixes(r, ['wm']).map(f => f.text + '|' + (f.btn || ''));
          r.marginBy = { wm: 0 };
          const at0 = prFixes(r, ['wm']).map(f => f.text + '|' + (f.btn || ''));
          pr.data = keep;
          return { at10, at0 };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      check('pricing to fix: a Buy Box under the margin stays a line (no min under the margin offered); with no margin it is Loses on price',
        res8 && res8.at10 && res8.at10.length === 1 && /under 10% margin\|/.test(res8.at10[0]) && !/Set min to \$859/.test(res8.at10[0])
          && res8.at0.length === 1 && res8.at0[0] === 'Loses on price|Set min to $859.00', res8);
      // another computer's push: a small card bottom right; its SKU opens
      // the item's pop-up in Pricing (owner 2026-12-17)
      const res7 = await exec(`(async () => {
        try {
          window.__pushKeep = { d: pr.data };
          const row = (sku) => ({ sku, image: '', cost: 500, ship: 11, shipBy: {}, marginBy: {}, wh: 3, wfs: 0, kind: 'tablet', wmDefault: 6, wm: [{ sku: sku + '-W1', price: 599.99, buyBox: 599.99, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' }], ebay: null, temu: null });
          pr.data = { rows: [row('X230-128GB-BLACK'), row('X230-256GB-GRAY')], settings: { minMargin: 5, wmTablet: 6 }, strategies: [] };
          const at = new Date().toISOString();
          prPushShow([{ at, station: 'MACBOOK', by: 'Imran', where: 'walmart', field: 'price', sku: 'X230-128GB-BLACK', listing: 'X230-128GB-BLACK-W1', now: 599.99 },
            { at, station: 'MACBOOK', by: 'Imran', where: 'walmart', field: 'price', sku: 'X230-256GB-GRAY', listing: 'X230-256GB-GRAY-W1', now: 649 }]);
          const card = document.querySelector('#prPushBox .pr-push');
          const text = card ? card.textContent.replace(/\\s+/g, ' ').trim() : '';
          const n = document.querySelectorAll('#prPushBox .pr-push').length;
          return { text, n };
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      if (process.env.CAPTURE_E2E_SHOT) {
        await exec(`(() => { const at = new Date(Date.now() + 60000).toISOString(); prPushShow([{ at, station: 'OFFICE-PC', by: 'Omer', where: 'ebay', field: 'price', sku: 'S25-ULTRA-512GB-BLACK', now: 899.99 }]); prPushShow([{ at, station: 'OFFICE-PC', by: 'Omer', where: 'temu', field: 'price', sku: 'X135-64GB-GRAY', now: 104.5 }]); document.querySelectorAll('#prPushBox .pr-push').forEach(c => c.classList.add('e2e-extra')); document.querySelector('#prPushBox .pr-push').classList.remove('e2e-extra'); })()`);
        await sleep(4000);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-push.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`document.querySelectorAll('#prPushBox .e2e-extra').forEach(c => c.remove())`);
      }
      const res7b = await exec(`(async () => {
        try {
          document.querySelector('#prPushBox [data-prpushsku]').click();
          await new Promise(r => setTimeout(r, 400));
          const dlg = document.getElementById('prPopDlg');
          const out = { open: dlg.open, sku: pr.pop && pr.pop.sku, left: document.querySelectorAll('#prPushBox .pr-push:not(.is-out)').length };
          prPopClose(); await new Promise(r => setTimeout(r, 300));
          document.querySelectorAll('#prPushBox .pr-push').forEach(c => c.remove());
          pr.data = window.__pushKeep.d;
          return out;
        } catch (e) { return { err: String(e && e.stack || e) }; }
      })()`);
      if (process.env.CAPTURE_E2E_SHOT) {
        await exec(`(async () => {
          window.__npKeep = pr.data;
          const r = { sku: 'X133-64GB-SILVER', image: '', cost: 95, ship: 9, shipBy: {}, marginBy: {}, wh: 12, wfs: 4, kind: 'tablet', wmDefault: 6,
            wm: [{ sku: 'X133-64GB-SILVER-1', price: 149.99, buyBox: 149.99, strategy: '', min: null, max: null, typed: null, brk: null, promo: '' },
              { sku: 'X13364GBSILVER-INTL', price: 139, buyBox: 139, strategy: 'IMRAN BUY BOX 2', min: 129, max: 159, typed: null, brk: null, promo: '' }],
            ebay: { sku: 'X133-64GB-SILVER', listingSku: 'X133-64GB-SILVER', price: 0 }, temu: { sku: 'X133-64GB-SILVER', listingSku: 'X133-64GB-SILVER', price: 0 },
            soldL: { wm: { 'X133-64GB-SILVER-1': [2, 5, 13], 'X13364GBSILVER-INTL': [4, 14, 37] }, ebay: [1, 7, 19], temu: [0, 3, 8] } };
          pr.data = { rows: [r], settings: { minMargin: 5, wmTablet: 6, ebay: 13, ebayAd: 3, temu: 0 }, strategies: [{ name: 'IMRAN BUY BOX 2', enabled: true, count: 40 }] };
          prOpen('X133-64GB-SILVER', 'all');
        })()`);
        await sleep(800);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-noprice.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { const i = document.querySelector('#prPopDlg .pr-pfv.is-empty input'); if (i) i.focus(); })()`); await sleep(200);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-noprice-focus.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { pr.colsOpen = true; prPopRender(); })()`); await sleep(300);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-cols.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { pr.colsOpen = false; prViewSet('hide', 'min,max,ads'); prViewSet('days', '7'); prPopRender(); })()`); await sleep(300);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-cols-hidden.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { prViewSet('hide', ''); prViewSet('days', '30'); })()`);
        await exec(`(() => { window.__promoKeep = pr.promo; pr.promo = { 'X133-64GB-SILVER-1': [{ on: true, price: 149.99, was: 169.99, end: '2026-12-31' }], 'X13364GBSILVER-INTL': [{ on: true, price: 139, was: 159.99, end: '2026-12-31' }] }; prPopRender(); })()`); await sleep(300);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-promo-lock.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { pr.promo = window.__promoKeep; })()`);
        await exec(`(async () => { prPopClose(); await new Promise(r => setTimeout(r, 300)); pr.data = window.__npKeep; })()`);
        await exec(`(() => { window.__ldShot = $('prRows').innerHTML; prLoadShow(); })()`);
        win.webContents.send('pricing:progress', { step: 'lw', state: 'on' }); win.webContents.send('pricing:progress', { step: 'ebay', state: 'done' }); win.webContents.send('pricing:progress', { step: 'temu', state: 'done' }); win.webContents.send('pricing:progress', { step: 'lw', state: 'done' }); win.webContents.send('pricing:progress', { step: 'wm', state: 'on' });
        await sleep(900);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-loading.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { prLoadHide(); $('prRows').innerHTML = window.__ldShot; })()`);
        // ⋯ › Commission Breaks with a file picked: Walmart's own layout (Item
        // IDs, no SKUs), its name, end date and days left
        const idsS = require('node:path').join(app.getPath('userData'), 'walmart-itemids.json');
        const idsSKeep = fs.existsSync(idsS) ? fs.readFileSync(idsS, 'utf8') : null;
        { let c = {}; try { c = JSON.parse(idsSKeep || '{}'); } catch { c = {}; } c.map = { ...(c.map || {}), 'X230-128GB-GRAY-1': '19199350892', 'OPEN-BOX-X230-128GB-GRAY-1': '19199350892', 'X135-64GB-GRAY-1': '19213265509', 'S26-256GB-BLACK-INT': '19707508982' }; fs.writeFileSync(idsS, JSON.stringify(c)); }
        await exec(`(async () => { window.__cbPl = window.prLoad; window.prLoad = async () => {}; window.__cbD = pr.data; if (!pr.data) pr.data = { rows: [], settings: {}, incentives: [] }; await api.pricingBreaksAdd([{ sku: '', itemId: '19199350892', cond: '1', rate: 2, regular: 6, cap: 129, before: 139, start: '2026-12-01', end: '2026-12-31' }, { sku: '', itemId: '19199350892', cond: '9', rate: 2, regular: 6, cap: 115, start: '2026-12-01', end: '2026-12-31' }, { sku: '', itemId: '19213265509', cond: '1', rate: 4, regular: 8, cap: 89, start: '2026-12-01', end: '2026-12-31' }, { sku: '', itemId: '19707508982', cond: '1', rate: 4, regular: 8, cap: 749, start: '2026-12-01', end: '2026-12-31' }, { sku: '', itemId: '20387563004', cond: '1', rate: 4, regular: 8, cap: 1020, start: '2026-12-01', end: '2026-12-31' }], 'CB Submission December Phones - Item Partner Level Comm Break.csv', 'December phones'); await prIvOpen('cb:CB Submission December Phones - Item Partner Level Comm Break.csv'); })()`); await sleep(500);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-pr-cb-end.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(async () => { $('prIncDlg').close(); await api.pricingCbDelete('CB Submission December Phones - Item Partner Level Comm Break.csv'); window.prLoad = window.__cbPl; pr.data = window.__cbD; })()`);
        if (idsSKeep == null) fs.rmSync(idsS, { force: true }); else fs.writeFileSync(idsS, idsSKeep);
      }
      check('pricing pushes: another computer\'s send is one card bottom right ("MACBOOK pushed $599.99 for X230-128GB-BLACK on Walmart and 1 more"); its SKU opens the item',
        res7 && res7.n === 1 && /^MACBOOK pushed \$599\.99 for X230-128GB-BLACK on Walmart and 1 more/.test(res7.text) && res7b && res7b.open && res7b.sku === 'X230-128GB-BLACK' && res7b.left === 0, { res7, res7b });
      if (process.env.CAPTURE_E2E_SHOT) {
        await exec(`(() => {
          window.__mgKeep = { d: pr.data };
          const row = (sku) => ({ sku, cost: 50, qty: 1, wfs: 0, kind: 'phone', wmDefault: 8, marginBy: {}, shipBy: {}, wm: [], ebay: null, temu: null });
          const skus = ['S24-128GB-BLACK', 'S24-256GB-GRAY', 'OPEN-BOX-S24-128GB-BLACK', 'OPEN-BOX-X400-128GB-BLACK', 'USED-S23-64GB-GRAY', 'X400-128GB-BLACK', 'X400-512GB-BLACK', 'A15-64GB-BLUE'];
          pr.data = { rows: skus.map(row), settings: { minMargin: 5, marginRules: [
            { k: 'all', wm: 10, ebay: 10, temu: 10 }, { k: 'open', wm: 20, ebay: 20, temu: 20 }, { k: 'used', wm: 25, ebay: 25, temu: null },
            { k: 'pfx:X400', wm: 15, ebay: 15, temu: 15 }, { k: 'skus', skus: ['A15-64GB-BLUE', 'S24-256GB-GRAY'], wm: 30, ebay: null, temu: null }] }, strategies: [] };
          prMgOpen();
        })()`);
        await sleep(500);
        fs.writeFileSync(process.env.CAPTURE_E2E_SHOT.replace(/\.png$/i, '-margins.png'), (await win.webContents.capturePage()).toPNG());
        await exec(`(() => { document.getElementById('prMgDlg').close(); pr.data = window.__mgKeep.d; })()`);
      }
    }

    console.log(failures === 0 ? 'E2E_ALL_PASS' : `E2E_FAILURES ${failures}`);
  } catch (e) {
    console.log(`E2E_CRASH ${e.stack}`);
    failures++;
  } finally {
    try { (clipboard.restoreText || clipboard.writeText)(savedClipboard); } catch { /* best effort */ }
    app.exit(failures === 0 ? 0 : 1);
  }
};
