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

Other files there: `wmmissed-<STATION>.jsonl` (Walmart orders the app added to Linnworks because Linnworks never imported them), `stockimports-<STATION>.jsonl` (the app's bulk-import history, the receiving record), `shiplabels-<STATION>.jsonl` (every label a station made, without the image; the duplicate-label check on every computer reads them, `src/main/labelshare.js`), `captures-`, `returns-`, `presence-` and more. Each station only appends to its own files, and every station reads all of them. `chansales-`, `pricechanges-` and `pricegroups-` files are left over (the Pricing tab's own history is `pricinglog-`) from the first Pricing tab, removed in v1.32.157: nothing writes or reads them now.

## How the business reads the numbers

- **Times:** say them in **US Eastern** (America/New_York). Linnworks stores UTC; the tool converts.
- **Locations:** **Digital World Shop** is the real warehouse stock. **WFS FULFILLED** is units at Walmart's warehouse; they only sell on Walmart, and the Walmart sync rewrites them every 15 minutes, so ignore WFS in duplicate checks. When a SKU is linked to several Walmart listings, Linnworks' WFS count flips between them (X230-256GB-GRAY: 21, 0, 21...). The app and `lw` read WFS counts from Walmart's own fulfillment inventory instead, summed over every linked listing (`src/main/wfscount.js`; `lw` needs `WALMART_CLIENT_ID` and `WALMART_CLIENT_SECRET`). **DropShip** holds dropship pad quantities, not real units. **Default** is empty.
- **"On hand"** means Digital World Shop available plus WFS.
- **SKUs:** `MODEL-STORAGE-COLOR` (e.g. `X135-64GB-GRAY`). `OPEN-BOX-`, `USED-` and `SCRAP-` prefixes are graded stock. "Brand new" means none of those. Stock is often moved from a new SKU to its `OPEN-BOX-` twin (a +N and a −N at the same moment); that is not a delivery.
- **Sales:** prices are ex-tax and before marketplace fees and shipping. Some Temu lines arrive at $0 and are left out of averages. A processed order with the source **WALMART MISSED** is a Walmart sale the app added because Linnworks never imported it (see "The app"); count it as Walmart. Its processed date is the day it was added, not the day it shipped. Its received date is the day the customer ordered on Walmart; Stock history lists the line on the day it was added and shows the order day as an "ordered Nov 10" tag (`shOrderedTag` in `src/renderer/renderer.js`). Walmart also sells WFS stock to customers in Mexico: those orders reach Linnworks in **pesos** (currency MXN, at the WFS FULFILLED location, with the order's own rate in `TotalsInfo.ConversionRate`, about 19 to the dollar), so 7,975.49 on one is about $429. Anything that adds order money up must turn it into dollars first (`src/main/orderfx.js`).

## The app

- `src/main`: Electron main process (Linnworks client, SQLite db, shared-folder sync in `retsync.js`).
- Releases build from `.github/workflows`, and the README's highlights list each release.

What each part of the app does, and what the owner decided about it, is in `docs/app/`. **Before changing an area, read its file. Add new notes there, not here**, so this file stays short.

| File | Covers |
|---|---|
| `docs/app/overview.md` | Overview page, sales card, buy lists |
| `docs/app/orders.md` | Orders, labels, cancels, missed Walmart orders |
| `docs/app/mappings.md` | Mappings, channel SKUs, Create SKUs |
| `docs/app/pricing.md` | Prices, repricers, margins, commission breaks, CB Creation, promotions |
| `docs/app/returns-and-history.md` | Returns sheet, Stock history |
| `docs/app/recovery.md` | WFS, Reconcile, Profit |
| `docs/app/ui-shell.md` | Look, menus, windows, start-up |
| `docs/app/other-pages.md` | HubX, Customers, DWS Server |

## Before you start a change

- Fetch `main` and look at open branches and pull requests for the same feature. Other sessions work on this repo at the same time, and the same feature has been built twice.
- Say in one line which screen, which columns and which direction (left/right, sideways/stacked) you understood. If the owner sent a sketch or screenshot of the target, match it.
- "Cleaner" means the same layout, tidied. It does not mean a redesign.

## Testing

The full check is about 760 checks in about 2 minutes:

```
CAPTURE_E2E=1 xvfb-run -a node_modules/electron/dist/electron --no-sandbox . --user-data-dir=$(mktemp -d)
```

- While working, check only what you changed. Run the full check **once, at the end**. If it fails, fix it and run it again. Don't rerun a pass.
- `main` was green on 2026-12-22, so don't run the full check on unmodified `main` first. Do that only if a failure looks unrelated to your change.
- Wording, colour or spacing only: take a screenshot of that screen and look at it.
- Stock, price, listing or order writes, database changes, and bugs that come and go: check as much as you need to.
- New or rearranged screens (not wording, colour or spacing): one fresh subagent compares a screenshot of the real app with the request and the owner's picture. Fix what it finds, two rounds at most.
- Finish with a screenshot, what you checked, and anything you could not check.
