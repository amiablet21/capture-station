# Capture Station / DWS Stock

Electron app for Digital World Shop's packing stations: captures orders and tracking, pushes them to Linnworks, and gives the warehouse a live stock view. The owner works through Claude Code on this repo for Linnworks jobs as well as app changes. This file holds the rules for both.

## Linnworks from a session

`npm run lw -- <command>` runs `tools/linnworks/lw.js`. It reuses the app's own client (`src/main/linnworks.js`). Run it with no command for the full usage.

| Command | What it does |
|---|---|
| `stock SKU...` | Levels per location. `X135*` matches a prefix. |
| `history SKU --since 2026-10-20` | Stock changes on one SKU. Orders are hidden unless `--all`. |
| `changes --since 2026-10-20` | Every manual change of 5+ units on every SKU. This is the duplicate check. |
| `receive SKU=QTY... --by NAME` | Books a delivery in. It previews first and writes only with `--yes`. |
| `price SKU --days 30` | Average selling price by channel and by week. |
| `buylist --pace 10 --min-week 5` | Ranked buy list for a sales peak (Black Friday by default). |

Credentials come only from the environment: `LINNWORKS_APP_ID`, `LINNWORKS_APP_SECRET` and `LINNWORKS_TOKEN` (and `LINNWORKS_LOCATION`, default "Digital World Shop"). Never write them to a file, a commit or a message.

## Rules for changing stock

Writes reach Walmart, eBay and Temu listings within minutes, so:

1. **Check before adding.** Run `receive` without `--yes` first, with `--since` set to the day the goods arrived. It shows every add on those SKUs since then, flags the same or a similar quantity (within 20%), notices reversals, and looks for a similar add under any other SKU. Show the user the preview.
2. **Ask before every write.** Writes include stock changes, new SKUs and reversals. List exactly what will change (SKU, +qty, the level before and after) and wait for a clear yes. A yes for one delivery does not cover the next.
3. **Never re-add a flagged line on your own.** "ALREADY ADDED" or "CHECK" means ask the user. Someone may have counted the shelf instead, for example a stock page "set to 73" covering a pallet of 90. Use `--force` only after the user rules it out.
4. **Label every change** with `--by` (who it is for, e.g. `--by "IMRAN PERSONAL"`) and `--note` (e.g. `"pallet received Wed Oct 21"`). The label becomes the change source in Linnworks.
5. **New SKUs** (`--create`) must be named exactly as the marketplace listing will be, or Linnworks will not link them. Ask for the name when in doubt.
6. **Read back** the level after a write and report it.

## Stock history in the app

DWS Stock's history panel does not read Linnworks. It reads `stocklog-<STATION>.jsonl` files in the shared Google Drive folder **returns-sync** (`G:\My Drive\returns-sync` on the PCs). A change made from this tool shows there only once its rows are in that folder. A row is dated by the `created_at` in its file, whichever computer reads it and whenever (`logStockChanges` and `stockLogFixTimes` in `src/main/db.js`):

- **On a PC synced to the Drive folder:** pass `--stocklog "G:\My Drive\returns-sync\stocklog-<NAME>.jsonl"` to append directly.
- **In a cloud session:** `receive` writes `stocklog-<NAME>.jsonl` locally (git-ignored). Upload its lines to that folder through the Google Drive connector. Append to an existing file rather than replacing it.

Other files there: `wmmissed-<STATION>.jsonl` (Walmart orders the app added to Linnworks because Linnworks never imported them), `stockimports-<STATION>.jsonl` (the app's bulk-import history, the receiving record), `shiplabels-<STATION>.jsonl` (every label a station made, without the image; the duplicate-label check on every computer reads them, `src/main/labelshare.js`), `captures-`, `returns-`, `presence-` and more. Each station only appends to its own files, and every station reads all of them. `chansales-`, `pricechanges-` and `pricegroups-` files are left over from the Pricing tab, removed in v1.32.157: nothing writes or reads them now.

## How the business reads the numbers

- **Times:** say them in **US Eastern** (America/New_York). Linnworks stores UTC; the tool converts.
- **Locations:** **Digital World Shop** is the real warehouse stock. **WFS FULFILLED** is units at Walmart's warehouse; they only sell on Walmart, and the Walmart sync rewrites them every 15 minutes, so ignore WFS in duplicate checks. When a SKU is linked to several Walmart listings, Linnworks' WFS count flips between them (X230-256GB-GRAY: 21, 0, 21...). The app and `lw` read WFS counts from Walmart's own fulfillment inventory instead, summed over every linked listing (`src/main/wfscount.js`; `lw` needs `WALMART_CLIENT_ID` and `WALMART_CLIENT_SECRET`). **DropShip** holds dropship pad quantities, not real units. **Default** is empty.
- **"On hand"** means Digital World Shop available plus WFS.
- **SKUs:** `MODEL-STORAGE-COLOR` (e.g. `X135-64GB-GRAY`). `OPEN-BOX-`, `USED-` and `SCRAP-` prefixes are graded stock. "Brand new" means none of those. Stock is often moved from a new SKU to its `OPEN-BOX-` twin (a +N and a −N at the same moment); that is not a delivery.
- **Sales:** prices are ex-tax and before marketplace fees and shipping. Some Temu lines arrive at $0 and are left out of averages. A processed order with the source **WALMART MISSED** is a Walmart sale the app added because Linnworks never imported it (see "The app"); count it as Walmart. Its processed date is the day it was added, not the day it shipped. Its received date is the day the customer ordered on Walmart; Stock history lists the line on the day it was added and shows the order day as an "ordered Nov 10" tag (`shOrderedTag` in `src/renderer/renderer.js`).
- **Buy lists:** the Overview's What to buy tab (`src/main/buyplan.js`) and `npm run lw -- buylist` use the same rules; change both together. Pace is the best of the 14, 30 and 60-day averages. The peak multiplier (10× for Black Friday unless told otherwise) applies from the Friday before Thanksgiving week through Cyber Monday. The owner has set aside A15, T220 and Silver Shadow SKUs; pass `--exclude 'SILVER-?SHADOW|^A15-|T220'` unless told otherwise.

## The app

- `src/main`: Electron main process (Linnworks client, SQLite db, shared-folder sync in `retsync.js`).
- The trash on an order line cancels that order in Linnworks before the line goes (`rows:deleteCheck` and `rows:delete` in `src/main/main.js`). The warning names the order first, and only that order is cancelled. It never cancels on the marketplace.
- **Walmart orders Linnworks missed** (`src/main/wmmissed.js`, run by `runWmMissed` in `src/main/main.js`). A label bought on Seller Center ships an order before Linnworks imports it, and Linnworks then never takes the stock off. On the one computer where Settings › Linnworks › Sync › Add Walmart orders Linnworks missed is ticked (`wmMissed.enabled`, off by default; `wmMissed.since` is stamped when it is ticked and orders placed before it are left alone), the app reads Walmart's orders every 15 minutes and adds any that shipped over an hour ago and are nowhere in Linnworks: `Orders/CreateOrders` with source `WALMART MISSED` and mapping source `WALMART`, then tracking, a note and Process. It never adds without a positive proof that the Linnworks search works, never leaves an order it created open, never takes a count below zero, and respects Dry run. Where Linnworks holds fewer units than shipped, it puts the difference in first (`changeStockLevels`, source `WALMART MISSED PO …`) and the order takes it out again, so the order is on record and the count ends at zero; if the order then fails, those units come out before the order is removed. An order waits for a person only when it is out of tries (`needsLook`: an unlinked listing, no US ship-to, or three failed tries); the list shows those as cards with `reason`, `todo`, Try again and Skip, and folds the rest under "No action needed" (`wmMissedLoad` in `src/renderer/renderer.js`). The Orders list skips open orders with that source (`runOrderImport`). Records are in `wm-missed.json` in the data folder and `wmmissed-<STATION>.jsonl` in returns-sync; they hold no customer details. Turning it on is the owner's call: it writes stock.
- **The channel map** (`src/main/channelmap.js`; built by `buildChannelMap` in `src/main/main.js` and kept in `channel-map.json` in the data folder) holds every marketplace listing's SKU and the Linnworks SKU it is linked to. Recovery's Profit and the break-even under Walmart › Pricing find a listing's cost through it (`recoveryChannelMap`). It is rebuilt after every link scan, shortly after a link or unlink under Stock › Actions › Mappings, and when a read finds it over an hour old. There is no Pricing tab any more (removed in v1.32.157, with price changes from the app, the price history and the variation groups); Pricing inside the Walmart tab is a different screen and stays.
- A **Scrap** return needs the unit's serial number (or IMEI) at the front of its note: the Returns sheet's entry row, the Receive popup and a log line turned Scrap all ask for it, and the main process refuses one without it (`retScrapSerial` in `src/renderer/renderer.js`, `src/main/scrapserial.js`; change both together). Scrap lines saved without one before 2026-12-04 are left as they are. The log shows the serial as an SN chip.
- `src/renderer`: the UI. Light / Dark / System is picked per computer under Settings › General › Appearance (`theme.js`, kept in localStorage). Colours in `styles.css` go through tokens, never a bare hex, except white text on a coloured fill; `theme.css` gives each one-off shade its light and dark value, so a new colour needs a line in both blocks. The phone page (`mobile.html`) has no dark mode.
- Recovery's Profit screen has its own tick, Settings › General › Pages on this station › Profit in Recovery (`pages.profit`, on unless unticked, per computer). Unticked, the sub-tab is hidden (`rcProfitGate` in `renderer.js`) and the main process refuses the profit figures, the statement and the workbook (`profitGate` in `src/main/main.js`). A new channel that returns profit numbers needs that gate too.
- Start-up: a small logo window with an animation (`src/renderer/splash.html`, opened by `openSplash` in `src/main/main.js`) shows while the database and the shared folder load. The main window stays hidden until its first frame is drawn, then `revealWindow` swaps the two. A window's blank background follows the theme this computer last used (`ui-theme.json` in the data folder).
- `server`: DWS Server, one shared database on an office computer with a login per person and a history of every change (`server/README.md`). It runs inside DWS Stock on the computer where Settings › General › Office server is ticked (`src/main/officeserver.js`). Each desktop signs in to it under Settings › General › Shared server (`src/main/serverlink.js`), but no page reads or writes through it yet; they still share through the Drive folder. While it runs, the server tops itself up from that folder every two minutes, read-only (`keepCurrent` in `server/import-folder.js`). A payment period's statement is worked out by `src/main/recovery/statement.js` for both the Recovery page and the server; change it in that one place. `npm run server:test` runs its checks.
- Releases build from `.github/workflows`, and the README's highlights list each release.
