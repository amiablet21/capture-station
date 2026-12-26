# DWS Stock

Windows Electron app for a packing station (formerly Capture Station), built for reselling on Walmart, eBay and Temu with labels bought on the marketplace sites. Captures order number + tracking (clipboard or USB scanner), pushes completed captures to Linnworks (set tracking, attach notes, process/despatch), and gives the warehouse a live stock view. SQLite storage, daily CSV mirrors, fully silent; all feedback is visual.

## v1.32.335 highlights

- **Pricing › Listings › Queue is redesigned** (owner: "this is so ugly ... I like the way it stacks tho"; he picked look 4, Cleaner chat). Each job is one full-width card with Grok Bot's words short, its **prices in a table** with stock, cost and profit, and its **questions on their own lines** with Yes and No. A price can be typed over; one under the lowest margin shows the price that reaches it, with **Use**.
- **Each card folds** by its header. Cards that need an answer or are being worked on start open; what you fold or open stays that way on that computer.
- **A progress bar at the top of each card**, six steps, and **animations while Grok Bot is working**. With no word for 45 minutes the card says "No word yet" and stops moving.
- **Approve sends your answers and any price you changed.** If Grok Bot can't be reached nothing changes and what you typed stays.
- **Fixed:** Grok Bot's suggested prices were dropped, a message with a file showed twice, and an answered question could come back.
- **Not listed is one card per model**, folded by its header like the Queue (owner 2026-12-26 picked look 2 of five, "this is good, but just fix the column alignment"). A closed card shows its total stock and its cost and price range, right under the same column names as the SKUs inside. It shows the **Suggested price**, and has no title and no Already on column.

Tried: in the app's checks, with a stand-in webhook and a copy of the real queue file. Not yet tried: with the real Grok Bot.

## v1.32.334 highlights

- **Pricing › Repricers is bigger and tidier.** It fills most of the window, and the busiest repricer comes first, so far more listings show at once. Taking a listing off or typing a min no longer jumps the list back to the top.
- **Search inside a repricer**, by SKU with or without dashes, plus All / Losing / Winning.
- **Delete works, with a trash button on every strategy.** The app was dropping each strategy's Walmart id when it read the prices, so Delete could never reach Walmart. The list also showed every rule as "Buy Box match"; it now shows the real one.
- **The two counts are explained.** Walmart also counts listings that aren't linked in Linnworks. They are listed, in grey, under the rest.
- A repricer already on Walmart is still not changed from here when saving it could switch off its Seller Center options; the window now says so.

Tried: in the app's checks. Not yet tried: deleting on live Walmart, and whether Walmart allows it for its own three (Default) strategies.

## v1.32.333 highlights

- **Walmart's request limit is an alert at the bottom** (owner 2026-12-26: "I would rather have it be like an alert like how when a new order drops"). The yellow bar over Pricing is gone for it: the same dark pop-up as a new order says it for 7 seconds, once per read, with the time of the numbers shown. The grey words beside the search keep that time. When Walmart's servers are down, the yellow bar still shows.

Tried: in the app's checks, with stand-in Walmart answers. Not yet tried: a real request limit from Walmart.

## v1.32.330 highlights

- **Commission Breaks shows any break that isn't linked.** Several Walmart listings can share one Linnworks SKU, so a file of 225 breaks shows fewer rows in Pricing. The window now says how many breaks are linked and to how many SKUs. A listing with no Linnworks SKU is tagged Not linked, one the app can't find is tagged No listing found, and both come first in the list, when you add a file and after.

## v1.32.329 highlights

- **Pricing has a Refresh button** on Prices, History, CB Creation and Listings (owner 2026-12-25: "For the pricing tab as a whole, i need like a refresh button, because I make changes but then I don't seem them anywhere"). It was hidden in Prices' ⋯ menu. **Refresh everything** shows what is saved in the app at once, then reads Linnworks, eBay, Temu and Walmart again. Prices typed and not sent stay.
- **The big blue Check Buy Box button is gone** (owner: "its so large and for what"). On Prices, Refresh opens a small menu: Refresh everything, or **Check Buy Box only** (Walmart, only the items shown). He picked look E of the mock-ups.
- **Commission Breaks show at once.** A file added, renamed, given an end date or deleted changes All ▾ and the commissions right away. It used to wait for a full price read, and was skipped when one was already running.

Tried: in the app's checks. Not yet tried: with the live marketplaces.

## v1.32.327 highlights

- **Pricing › Listings is compact**, matching Prices and CB Creation. **Not listed** groups SKUs by model and condition, with a tick on the group; the group header has no SKU-count pill.
- **Queue** is a chat with Grok Bot: its messages on the left, yours on the right. Reply or Approve still asks for a yes. **Open file** copies the draft from the returns-sync folder and opens it.
- **Settings › Grok Bot** can sync the webhook URL and key to other stations through the private returns-sync Drive folder. They stay out of the app's code.

Tried: the Listings page, a stand-in webhook, and a throwaway returns-sync folder in the app's checks. Not yet tried: the real Grok Bot webhook, or a second station picking the Drive copy up.

## v1.32.326 highlights

- **The Mac build defaults to an Intel runner** (`macos-15-intel`) so a stuck Apple Silicon queue does not cancel the universal DMG. The DMG still runs on Intel and Apple Silicon.

Tried: the workflow file. Not yet tried: a tagged Mac release on that runner.

## v1.32.325 highlights

- **Pricing › Listings** sits under CB Creation. **Not listed** shows SKUs missing on Walmart, eBay or Temu; tick them and **Send to Grok Bot**. **Queue** reads `listing-board.json` in the shared returns-sync folder and shows each job, with Approve or a reply when Grok Bot needs a yes.
- **Settings › Grok Bot** holds the webhook URL and key on this computer only. Test connection sends a ping. Nothing is listed until Grok Bot asks and you approve.

Tried: the Listings page and a stand-in webhook in the app's checks. Not yet tried: the real Grok Bot webhook.

## v1.32.324 highlights

- **Create SKUs takes descriptions** (owner 2026-12-24: "for the bulk create SKUS, I dont' see see the description otion, make sure it is also in the template as well"): an optional **Description** column at the end of the lines, and a **Description (optional)** column at the end of the template. It opens to a few lines while you type in it, and it is read from a file and from pasted cells, line breaks included. It is kept in the same place as the one in Edit item. If Linnworks refuses a description, its SKU is still made and the line says so.

Tried: the window with Linnworks faked, the template filled in and read back, a CSV, and the app's checks. Not yet tried: real SKUs in Linnworks.

## v1.32.323 highlights

- **CB Creation's Walmart page leaves at once** when Settings or any other pop-up opens, or another page is picked (owner 2026-12-24: "when I open settings or switch tabs its there momentairily"). A pop-up only had it put away by a check that runs every half second, so it sat over the pop-up until then. It also comes back right away once the pop-up closes.

Tried: in the app's checks. Not yet tried: on a Mac.

## v1.32.322 highlights

- **The Unlisted button is gone from Stock** (owner 2026-12-24: "can we remove this for now. Its not useful ... Because pricing tab already shows whats missing"). Items marked never list, or skipped for a marketplace, keep their marks in case it comes back. The small "not listed" tag on a SKU that is listed nowhere stays.

Tried: the Stock page with items missing listings. Not yet tried: on a station.

## v1.32.321 highlights

- **Ship › Manifest is Package Manifest's own page** (owner 2026-12-24: "i want the manifest to look like the original in terms of its structure"): one page with the tabs Manifest, Returns, Dropship and Insurance, Serial Number Scan at the foot and the settings behind the gear, in a narrow column. It replaces v1.32.319's separate pages under Ship and Returns; the lists on a computer carry over.
- **Manifest**: business name, address, date and time at the top, the scan box, a table to type in (number, description, scanned, delete), Notes, Clear All and Print Manifest. The description fills in with the SKU when the app knows the tracking number. The printed sheet keeps the driver's sign lines.
- **Insurance** takes the PO file from Seller Center again, with the amount, the service level, the ship-from address and a preview.
- **The gear** holds the business name and address, who gets the emails, and the webhook's address and password; Settings › Shipping no longer does. What was saved there carries over.
- Gone: the Not scanned list, and Return scan under Returns.

Tried: every tab in the app's checks, with made-up orders, labels and PO file and a stand-in webhook. Not yet tried: the real webhook, a real printer or scanner, real label PDFs, a real PO file, and an upload to InsureShield.

## v1.32.320 highlights

- The Overview sales chart is drawn at its real width, so on a wide window its dates and amounts are no longer stretched sideways; resizing the window redraws it.

## v1.32.319 highlights

- **The Package Manifest app is inside DWS Stock** (owner 2026-12-23: "I want to add another software within here ... with the same design"), under Ship and Returns.
- **Ship › Pickup manifest**: scan the packages UPS or FedEx picks up. SKU, order and marketplace fill in by themselves from the labels and orders the app knows. Print and email prints the driver's sheet and sends the list. **Not scanned** lists today's labels whose package was not scanned. A number scanned twice is red, and nothing prints or sends until it is taken out.
- **Returns › Return scan**: the returns list, emailed the same way.
- **Ship › Dropship labels**: drop the supplier label PDFs in, type the last 4 of the tracking number and the SKU fills in. The SKU on the label is blacked out and printed under it, all labels go into one PDF, and Copy list for email has the lines and the totals to invoice.
- **Ship › Insurance**: Walmart packages over an amount ($500 unless changed), read from Walmart itself with no file to upload, saved as InsureShield's own file.
- **Ship › Serial scan**: a scan sheet with columns of your own, printed or saved as CSV.
- **Settings › Shipping › Manifest emails** holds the Make.com webhook's address and password (encrypted on that computer) and who gets the email. Until it is filled in, the manifest prints and says it was not emailed.
- Left out: the UPS Batch tab and the Label Printer button.

Tried: every page in the app's checks, with made-up orders and labels and a stand-in webhook. Not yet tried: the real webhook, a real printer or scanner, real UPS, FedEx and UPS.com label PDFs, and an upload to InsureShield.

## v1.32.318 highlights

- **CB Creation no longer jumps to Orders** (owner 2026-12-23: "it randomyl directs me to the order page"). Every background update (a new order, a sync) checks that the open page is one this computer shows, and CB Creation was missing from that list, so each update sent it to Orders.
- **Undo in CB Creation** (owner 2026-12-23: "allow me to do Cntrl Z or command z to back track"): Ctrl+Z on Windows and ⌘Z on a Mac go back one change at a time: SKUs added, taken off, pasted or imported, prices, item IDs, cost and commission, dragged lines, a renamed or a deleted draft. A line that comes back is in its old place with its prices. Shift with it (or Ctrl+Y) goes forward again. A small note says what changed.
- It goes back through what was done on this computer since the app was opened. A price changed on another computer since is left alone, and a cell you are still typing in takes back its own typing first. Undone changes show in Pricing's History like any other change.

Tried: those changes undone and redone in the app's checks. Not yet tried: on a station or a Mac.

## v1.32.317 highlights

- **Right-click a SKU in CB Creation** to change its Cost and Commission (owner 2026-12-23: "can we right click on it instead of double clicking"). A double click no longer opens it.
- The box opens with the cursor at the end of the cost instead of marking it blue, and the box you are in has a thin grey line instead of the dark blue one (owner: "i dont like how it highlights the cost").

Tried: the app's checks, and the box clicked through in the page. Not yet tried: on a station.

## v1.32.315 highlights

- The back arrow in the Overview's Custom date picker works again (owner 2026-12-23: "back button doesnt work"). The first month lay over it and took the click.

Tried: clicking back and forward through the months in the app's page, wide and narrow.

## v1.32.314 highlights

- The PO# box on Invoices says just "PO#" (owner 2026-12-23, on ", then Enter": "Not useful").

Tried: the page in the app.

## v1.32.313 highlights

- **Search a SKU without its dashes** (owner 2026-12-23: "Dont make it nceccessary to put the - when searching a SKu up"): "s26 fe", "s26-fe" and "s26fe" all find S26-FE. It works in Pricing and its windows, Stock and its views, the phone page, Orders, History, Returns, Recovery, Shelf, Stock history, WFS shipments, wholesale invoices and CB Creation.

Tried: the app's checks, with sample SKUs. Not yet tried: on a station.

## v1.32.312 highlights

- **A description on a SKU, if you want one** (owner 2026-12-23: "yes but add it as optional"): the pencil on a Stock row opens Edit item, which has a **Description (optional)** box under Title. Left empty, nothing changes. It is kept in Linnworks on the item, under Extended Properties as "Description", so every computer shows the same text. It does not go to Walmart, eBay or Temu, and saving it sends nothing about stock, prices or links. Undo puts the old text back.

Tried: the pop-up clicked through with Linnworks faked (typing, clearing, a failed save, a slow read), and the app's checks. Not yet tried: a real save in Linnworks.

## v1.32.311 highlights

- **Invoices saves by itself, with one button** (owner 2026-12-23, on Credit memo, Print, PDF and Save in a row: "im pretty sure this can be optimized"): every change is saved a moment after you stop typing, so there is no Save button. The bar has **Print**, and the arrow beside it holds **Save as PDF** and **Make credit memo**. If an invoice can't be saved, for example because its number is already used, it says so and asks before you leave it.

Tried: made-up orders in the app, and the app's checks. Not yet tried: a real order, or a real printer.

## v1.32.310 highlights

- The sales card's chart is scaled to the period's own line, with round steps (3k, 7.5k, 15k…) and a little room above it, and is shorter (150px, was 190px). The dashed line of the days before is cut at the top where it runs higher (owner 2026-12-22: last month's $195k peak left this month's line flat: "make the scale of this better and little smaller").

Tried: the preview with a high dashed line. Not yet tried: on a station.

## v1.32.309 highlights

- **Invoices, under Returns** (owner 2026-12-23: "it will allow me to autofill the invoice information based on the PO#"): type a PO# and press Enter, and the invoice fills in from Walmart, or from Linnworks for eBay, Temu and anything Walmart doesn't have. There is no form: click anything on the invoice to change it. **Credit memo** starts one from the invoice on screen, **Print** and **PDF** save it first, and your company details stay for the next one. Only the sale price is filled in, never tax or shipping. Invoices are kept on the computer that made them.
- A PO# that isn't found goes on a blank invoice to type in. If Walmart or Linnworks doesn't answer, the page says so instead.

Tried: made-up Walmart and Linnworks orders, saving, a credit memo, a PDF, light and dark, and the app's checks. Not yet tried: a real order, or a real printer.

## v1.32.308 highlights

- **Room for the search bar on Returns** (owner 2026-12-23: "for this tab specifically there is no space for the the search bar"): the search box, Users and the two buttons above the Returns log are now as tall as Pricing's, the search is wider, and the row has the same space above it and below it. In a narrow window the search gives way and the title stays on one line.

Tried: the page in light and dark, wide and narrow, with sample data. Not yet tried: on a station.

## v1.32.306 highlights

- **Add several SKUs in one go in CB Creation** (owner 2026-12-23: "allow me to add more than one at a time"): + Add SKUs stays open after each pick, on the same search and at the same place in the list. A SKU you just added gets a solid green tick, and a click on that tick takes it off again. The foot counts what you added; **Done** (or Esc) closes it and goes to the first new line's During. On the keyboard, Enter adds the marked SKU and moves to the next.

Tried: the search in light and dark with sample SKUs, and the app's checks. Not yet tried: on a station.

## v1.32.304 highlights

- **Walmart in Not listed yet** (owner 2026-12-22: "Where is walmart"): the window now has Walmart beside eBay and Temu, with the items in Pricing that aren't on Walmart. Tick up to 40 and they go to Claude in one chat. There is no price to type: Claude sets it by the rule in the Walmart file, and submits nothing until you approve.

Tried: the message with sample items, and the app's checks. Not yet tried: a real listing.

## v1.32.303 highlights

- **Prepare listing no longer needs a Walmart listing** (owner 2026-12-22: "So it doesnt only rely on Walmart"): an item that isn't on Walmart now has the button for eBay and Temu too, and is in Not listed yet. Claude finds the product by section 2A of the eBay or Temu file and asks you for the price, with Amazon's as a guide. An item with no cost gets the button as well.

Tried: the messages with sample items, and the app's checks. Not yet tried: a real listing.

## v1.32.302 highlights

- **Prepare listing on Walmart** (owner 2026-12-22: "these are all good", "push please"): click the SKU of an item that is on eBay or Temu but not on Walmart, and its pop-up has a Walmart box with Prepare listing. It opens Claude in the listing folder with the SKU and its condition. Claude finds the product, checks the price and the 10% margin, asks for the barcode on the box before one is bought, and submits nothing until you approve.
- **Temu goes by the upload spreadsheet**: Prepare listing and Not listed yet now tell Claude to fill in Temu's spreadsheet, and to upload nothing until you approve.

Tried: the messages with sample items, and the app's checks. Not yet tried: a real listing.

## v1.32.301 highlights

- **The most vanilla Walmart listing as the reference** (owner 2026-12-22: "sometimes I have more than one listing, ask it to pick the most vanilla listing"): where an item has several Walmart listings, Prepare listing and Not listed yet send all their links, the plainest first, and ask Claude to use the plain one with nothing extra bundled and say which it picked. A very long list sends fewer links per item, so it still fits in one chat.

Tried: the messages with sample items, and the app's checks. Not yet tried: a real listing.

## v1.32.300 highlights

- **The browser copy shows every tab again** (owner 2026-12-22: "when ever overview is chekced, it doesnt show the other tabs"): with Overview ticked, the app in a browser (Settings › General › Browser) opened on Overview with no other tabs. They now show.
- **It looks like the desktop app** (owner: "it is outdated"): the browser opens with the same menu (left or top, folded or not) and theme as the desktop window on that computer. A menu or theme changed in the browser itself stays as picked there.
- **An open tab updates itself**: after the app updates, a tab left open loads the new version on its own, once no pop-up is open, nothing is being typed and no Pricing change is waiting. A tab opened before this version needs one refresh first.

Tried: the browser copy in Chromium with Overview on and off and both menus, an open tab across a version change, and the app's checks. Not yet tried: on a station.

## v1.32.299 highlights

- **Not listed yet** (owner 2026-12-22: "bulk select items that need to be listed for either ebay or temu"): a new window in Pricing's ⋯ menu. Pick eBay or Temu to see the items on Walmart that aren't there, with the warehouse count and the suggested price, which can be changed. Storages and colors of one model and condition sit together and tick together. **Send to Claude** opens one chat in the listing folder with the whole list, up to 40 items.
- Claude makes them one at a time with quantity 0 and asks the owner's approval before submitting each one.
- On Windows a long message is copied for pasting, because Windows can't open a link that long. Prepare listing does the same.

Tried: the window and the message with sample items, and the app's checks. Not yet tried: opening the Claude app from a station, or a real listing.

## v1.32.298 highlights

- **Prepare listing in Pricing** (owner 2026-12-22: "the software automated so it will send the claude code project any listings that need to be created"): an item that isn't on eBay or Temu has a **Prepare listing** button in its pop-up. It opens the Claude app in the owner's listing folder with the owner's usual message typed in: the SKU, the Walmart listing to copy from, the suggested price, and quantity 0. Claude makes the listing there, from that folder's own instructions (owner: "claude in a seperate project will get all the desctiions itself").
- **Other variants too** (owner: "see if there are any other variants that can be found that has also not yet been listed"): the message names the item's other storages and colors that aren't on that marketplace, each with its Walmart page and suggested price, and Claude asks which ones to include.
- **Nothing is listed without a yes** (owner: "i don't want anything listed without my say so"): the message waits to be sent, and it tells Claude to ask the owner's approval before submitting.
- The listing folder is picked once on each computer, and can be changed under Settings › Linnworks.

Tried: the button and the message, and the app's checks. Not yet tried: opening the Claude app from a station, or a real listing.

## v1.32.296 highlights

- **Stock count in Pricing's Excel export** (owner 2026-12-22: "mention in the excel sheet the stock count"): two columns after Item ID, Warehouse and WFS, the same numbers as the item's pop-up. They are the item's count, so an item with several Walmart listings shows it on each of its lines.

Tried: the export with sample items, and the app's checks. Not yet tried: on a station with live listings.

## v1.32.294 highlights

- **Export to Excel in Pricing** (owner 2026-12-22: "export this view so I can determine which items I have not yet listed on ebay and on temu"): Pricing's ⋯ menu saves what is on screen, so a search, Winning / Losing or a set under All ▾ narrows the file too. One line per Walmart listing with its Walmart SKU, item ID, cost and price. eBay and Temu each say Listed, "Listed, no price" or, in red, Not listed; filter that column for what is missing. An item ID the app doesn't hold is looked up first; one it can't find stays blank.

Tried: the export with sample items, and the app's checks. Not yet tried: on a station with live listings.

## v1.32.293 highlights

- **The date range menu is no longer cut off** (owner 2026-12-22: "this is broken"): Last 7 days in Orders › History opened past the window's right edge, hiding half of From and To and the Show button. It now stays inside the window, and scrolls where the window is too short for it. The same menu in the History window got the same fix.

Tried: both menus with Custom open in wide, narrow and short windows, light and dark, and the app's checks. Not yet tried: on a station.

## v1.32.292 highlights

- **A New Window keeps the menu** (owner 2026-12-22: "it should not remove the left hand side bar, like the menu should still be there to access"): right-click a page › New Window opens with the same menu as the main window, on the left or along the top, folded to icons or not. Every page opens from it, the window's title follows the page, and right-click › New Window works from there too.

Tried: a New Window in the app with the menu folded, wide and along the top, going between pages, opening another window from it and opening Settings, and the app's checks. Not yet tried: on a station.

## v1.32.291 highlights

- **Search in Stock history** (owner 2026-12-22: "Can we make a search bar here?"): a search box at the right of Everyone and All actions, in the history that opens on one SKU. It finds an order or PO number, a computer or marketplace, initials, a date (12/18) or a note; two words narrow it to lines with both, and it works together with the two filters. The ✕ or Esc empties it. The four numbers above the list stay for the whole SKU. Sales there still go back 30 days, so an older order is not found.

Tried: the app's checks, and the box with sample sales. Not yet tried: on a station with live sales.

## v1.32.290 highlights

- **Review shows everything you are about to push** (owner 2026-12-22: "a pop up of everything I am pushing and the changes"): one line per change with its marketplace, SKU, what changes, the number now, the new number and how much it moves. An item's lines sit together.
- **Change or remove a line right there** (owner: "remove some of the options or change the numbers"): the new number is a box, and the ✕ drops that change. A min over the max turns red and holds Send until it is fixed. The same pop-up opens from an item's Push changes and from Repricers.
- **One count everywhere**: a listing going on a repricer counts as one change (it was two on the button and one in the pop-up), and Push changes now also shows for a listing that only moves or comes off a repricer.

Tried: the pop-up in light and dark with sample changes on Walmart, eBay and Temu, and the app's checks. Not yet tried: a live send from a station.

## v1.32.289 highlights

- **Zoom the Walmart page in CB Creation** (owner 2026-12-22: "i cant zoom in on the walmart page itself here"): **−** and **+** at the foot of the sheet, beside Hide listing, make only the Walmart page smaller or bigger, 10% a step; a click on the % goes back to 100%. The computer remembers it. Two fingers on a trackpad zoom in on the page too, as in Chrome. ⌘ / Ctrl with + and − still work after a click on the page.
- **+ Add SKUs shows symbols** (owner: "Instead of added can we put like a symbol or something"): a green tick for a SKU already on the list, a plus for one it can add, and the price now shows on both.

Tried: the zoom and the pinch on a page inside the app, both symbols in light and dark, and the app's checks. Not yet tried: on a station with the live Walmart page.

## v1.32.288 highlights

- **Finding and adding are apart in CB Creation** (owner 2026-12-22: "this search is being confused with finding the product instead of adding"): the search box is Find in this list and shows only the matching lines; **+ Add SKUs** beside it searches your Walmart items to add.
- **CB Creation says it is saved** (owner 2026-12-22: "there isn't a save draft button anywhere"): every change already saved by itself; "✓ Saved" now shows beside the SKU count, "Saved on this computer only" where the shared folder is off or can't be reached, and "Not saved" if a change failed.
- **A divider to resize the Walmart page** in CB Creation (owner: "a slider to expand the walmart page on the right"): drag it left or right, double-click it for the usual width.
- **Columns** at the foot of the sheet hides Item ID, Before, During, % Change or Profit (owner: "I would like to be able to hide columns as well"); a missing item ID still shows. Both are kept per computer, and the downloaded file always has every column.
- **The ✕ that removes a line** moved to the left, beside the drag dots (owner: "the placement of where the X button is is weird"); the empty column after Profit is gone.
- **Pricing's shared file no longer fills with copies** while Google Drive isn't running: a file that can't be read was taken for an empty one, so every start wrote this computer's whole history in again (the owner's Mac, Dec 20 to 22: 1,325 lines for 193 changes). The copies changed nothing on screen.

Tried: the app's checks, and the page at laptop size with a picture in place of walmart.com. Not yet tried: on a station with the live Walmart page.

## v1.32.287 highlights

- **Tablets named without TAB are tablets** (owner 2026-12-22: "Do you know which ones are tablets and whcih ones arent?"): A9+, S9+ FE and Active5 SKUs take the tablet commission (6%, 2% on a break) and shipping, in Prices and CB Creation. They counted as phones or as neither. In CB Creation a SKU that is neither (HKOS9BLKAM) goes to 4%, as in the owner's list.
- **Double-click a SKU in CB Creation** to change its Cost and Commission (owner 2026-12-22: "double clikc on the SKU and change the cost and commission", then "make the pop up simpler"). The line's Profit follows as you type; Enter or a click elsewhere saves, Esc doesn't. The cost is the one in Prices, so it changes there too. The commission is that line's in that draft only and goes in the downloaded file; empty puts the usual one back. Import keeps a file's own incentive commission.
- **CB drafts show in Pricing's History** (owner: "It can be reflected in the pricing history the same as everythuing"), from every computer: a SKU added or removed, Before, During, commission and item ID changes, and a draft made, renamed or deleted. More than 12 SKUs at once are one line, still found by a SKU search. Dragging lines into another order is not listed. The drafts were already shared between computers; an open sheet now also picks up another computer's costs, once a minute.

Tried: all 225 SKUs of the owner's list of Dec 22 against its own commissions, the pop-up in the app, two computers on one draft through a shared folder, and the app's checks. Not yet tried: on a station.

## v1.32.286 highlights

- **CB Creation's Import and Download** moved to the page's top right (owner 2026-12-22: "I don't like how these buttons are here", "I was thinking top right"): one bar with the search runs over the sheet and the Walmart page.
- **The Walmart page has no bar of its own** (owner: "remove this"): Hide listing / Show listing sits under the sheet, and clicking the picked SKU again goes back to its listing.
- **Profit** (owner: "I want to see it at the during incentive Cb and the during incentive price"): each line shows what is left at its During price after the break's commission (phones 4%, tablets 2%), the SKU's cost and its Walmart shipping, the same cost and shipping as Prices. Hover for the sum. It is not in the downloaded file.
- **CB Creation left the ⋯ menu** (owner: "I dont want commision breaks and CB Creation to be in the same action menu"): Commission Breaks has a **Create CB list** button beside + Add that opens it.

Tried: the screen in a browser, with the Walmart page open and hidden, and the app's checks. Not yet tried: on a station.

## v1.32.285 highlights

- **Every page fills the window** (owner 2026-12-22: "i hate these gaps ... I dont like how small it makes the container, can we fix this for all pages"): with the left menu or in a New Window, the space around every page is 10px on every side. It was up to 36px above and 24px at the sides. Overview, Recovery and Ship also lose their width limit, so on a wide screen they use the whole window. The top-tabs layout is unchanged.

Tried: every page measured and looked at with the left menu on and sample data, at laptop and wide-screen size, and the app's checks. Not yet tried: on a station.

## v1.32.284 highlights

- **Customers is off unless ticked** (owner 2026-12-22: "for the customer tab, can you make it also automatically unticked"): this update unticks it once on every computer. Tick it again under Settings › General › Pages on this station › Customers and it stays. Saved customers are kept. While it is off on a computer, that computer doesn't add large-order buyers; ticking it again picks them up from the last 120 days of sales.

Tried: the app's checks. Not yet tried: the update on a station that had it ticked.

## v1.32.282 highlights

- **CB Creation** (Pricing › CB Creation, above History; owner 2026-12-22: "a do it yourself CB creation ... it will look like a google sheet basically"): a sheet of Walmart SKUs with SKU, Before, During and % Change. Search your Walmart items by SKU, item ID or name, type a SKU, paste rows, or import your price list. The item ID fills in by itself ("The account manager only looks at item ids"). Typing During suggests the Before that makes the cut at least 4%; Enter takes it. Click a SKU to see its Walmart page on the right. Drag a row by its number to move it.
- **Drafts** are tabs along the bottom, like a Google sheet's: +, rename, duplicate, delete. They save as you type and show on every computer. Download makes the account manager's file for the open draft; its start and end dates are left blank.
- **Commission Breaks reads your incentive price list** (owner 2026-12-22: "for the commission break list, some times it look like this"): the Walmart Listing Browser export with SKU, Item ID, Before Price, During Incentive, Regular Commission and During Incentive Commission imports with + Add, beside Walmart's own file and the template. During Incentive is the break price. The list has no dates, so its breaks run until you type an Ends date or delete the file.
- **New and open box keep their own break** where they share an Item ID: a row naming the listing's own SKU wins over one that only shares its Item ID, and a list with no condition column reads it from the SKU.

Tried: the owner's file of Dec 22 (225 rows read, each SKU on its own row) and the app's checks. Not yet tried: saving that file on a station, CB Creation's search and item IDs against the live Walmart account, and its live walmart.com page.

## v1.32.281 highlights

- **Map listings in bulk** (Stock › Actions › Mappings; owner: "I want to be able to map in bulk"): tick listings, or tick them all from the column's head. Each ticked listing shows the Linnworks SKU it is named after (S26-PLUS-512GB-BLACK-INT and -US both show S26-PLUS-512GB-BLACK), and one **Link** sends every matched one. Listings with no match stay ticked: Link beside a SKU on the right sends all of those to that SKU. Nothing is linked before Link is pressed.
- **No more wait after a link** (owner: "everytime I map there is a delay"): links go out behind the window, which stays usable. The full re-read of the catalog after each link is gone, and the check of open orders runs once, after the last link.

Tried: the app's checks, with a stand-in for Linnworks. Not yet tried: a bulk link on the live Linnworks account.

## v1.32.280 highlights

- Picking one marketplace on the sales card now shows a **× Show all** button beside By marketplace to see every marketplace again (owner 2026-12-21: "allow me to deselect"); clicking the picked one again still works too.
- The sales card's date picker no longer underlines today (owner 2026-12-21: "remove this highlight for todays day").

Tried: the app's checks. Not yet tried: nothing else changes.

## v1.32.279 highlights

- **The sales card counts Mexico orders in dollars** (owner: "use linnworks API to determine if this is correct", on a Dec 20 card reading $71,479 with $26,514 in one hour): Walmart sells some WFS stock to customers in Mexico and reports those orders in pesos. Linnworks stores the peso amount with its currency and its own rate for the order; the card added the number as dollars, about 19 times too much. Dec 20 was really about $46,300. Every such order, processed or open, now counts at Linnworks' own rate for that order (its rate table where an order has none; an order with no rate at all is left out). The Orders list still shows such an order in its own currency.
- **Sold lines are in dollars too**, for lines read from now on. Lines already in the sales cache keep their peso prices until they age out.

## v1.32.278 highlights

- **The Overview's sales card has its own tick**, Settings › General › Pages on this station › Sales card, right under Overview once that is ticked, off by default on every computer (owner: "make this part unticked by default as well"). Unticked, the Overview shows only the buy list and the computer isn't given the card's revenue figures.

## v1.32.277 highlights

- **Overview is off by default** (owner: "unticked on all computers"). This update unticks it once on every computer, and the app then opens on Orders. To have it on a computer, tick Settings › General › Pages on this station › Overview; it stays on from then.

## v1.32.276 highlights

- **No label for an order the customer asked to cancel** (owner: "during the bulk label purchasing pop up, does it also indicate when there is a requested cancellation", then "This looks good tbh" on the mock-up, `variants/labels-cancel-request.html`): three Walmart orders were shipped on Dec 11 and 16 after the customer had asked to cancel; Walmart cancelled each within minutes and paid for none. Now the Orders number of such an order is not a tick box, Buy labels asks Walmart as it opens and leaves the order out ("Left out. No label is bought for it.", it cannot be put back), and the Ship panel leads with a red notice and a Cancel on Walmart button, with Create label stepped back to a grey **Create label anyway** that asks once more.
- **An order Walmart already shows cancelled gets no label at all**, from the pop-up or the Ship panel.
- **A new cancel request shows sooner**: when the pop-up or the Ship panel finds one the 15-minute check has not caught yet, the red tag appears in the Orders list at once. If Walmart takes over 8 seconds to answer, the 15-minute list stands in, so labels are never held up.

## v1.32.275 highlights

- Cancelled orders no longer count on the Overview's sales card. A cancelled Walmart or eBay order sits in Linnworks as a processed order at $0, and since v1.32.273 the card valued such orders at their items' prices: two orders cancelled at 4:24 AM put about $27k on Today. Only Temu (whose orders really do come in without prices) is valued from its items now, and a $0 Walmart or eBay order is left out of revenue, orders and the chart. The year of orders is read again once to drop the cancelled ones.

- The sales card's Custom date picker has an animation (the owner picked look 1, Glide): it drops in and out softly, picked days fade in, and the months slide sideways as you step through them.
- In dark mode the window's title bar on Windows is dark too, and the File / Edit / View bar folds away (press Alt to show it); Windows never draws that bar dark. System follows the computer as before.

Tried: the app's checks and the picker in preview. Not yet tried: a station with real cancelled orders, and the dark title bar on Windows.

## v1.32.274 highlights

- Temu on the Overview's sales card no longer reads $0. Temu's orders reach Linnworks with no prices on the order or its lines, so each Temu unit is valued at the Temu price Linnworks holds for that item (the same price the Pricing tab shows) and marked **est.** beside Temu. A first read fetches those prices in the background; the card fills them in a few seconds later.

Tried: the app's checks. Not yet tried: real Temu orders.

## v1.32.273 highlights

- Overview: the change under the sales card's total is back, and it now names the dates it compares with ("▲ 15% vs Oct 22 – Nov 20", "vs yesterday") instead of "the 1 days before".
- Picking a single day under Custom (Yesterday, or one day on the calendar) charts that day hour by hour, like Today, instead of "Pick two days or more".
- Temu's revenue on the sales card comes from its items' prices: Linnworks keeps Temu orders with a $0 total, so Temu read $0 beside its units.
- The What to buy tab is gone from the Overview's header and the left menu: Overview is that screen. Sent to WFS stays; clicking Overview goes back.

Tried: the app's checks (all pass) and the card in preview with sample figures. Not yet tried: real Temu orders and a station's first start (it re-reads a year of order headers once, to keep their hours).

## v1.32.272 highlights

- The Captured today count is gone from the top bar and from under the logo in the left menu. The Orders list's own Captured today heading now starts again at 0 at midnight; a station left open overnight kept the evening's count.
- Overview › What to buy no longer has the long explanation under the buy list, and the sales card has more room between the total, the marketplaces and the chart, with no "vs the days before" line under the total. Picking dates in the Custom pop-up no longer redraws the whole card on every click.

## v1.32.271 highlights

- Overview › What to buy has a sales card above the buy list: revenue for the range with the change on the period before, a bar splitting it by Walmart, eBay and Temu, and a chart of each day with last period dashed behind it. Hover a day for its total, marketplaces, units and orders. **Today** charts the hours so far against yesterday; **Custom** opens a calendar with shortcuts (Last 30 days to start, Last month, Black Friday week, This year…). Revenue / Units switches what is drawn, and clicking a marketplace shows only it. Units sold, Orders, Avg price and Top seller run along the foot. Revenue is before sales tax by the day the order came in, Walmart missed orders count as Walmart, and units reach back as far as the sales the app has read (about 120 days).
- The buy list's Download Excel is now a round download icon; hover it for its name.

## v1.32.270 highlights

- Temu listing links (Stock › Channel SKUs, Pricing's right-click Open on Temu) open the real product page instead of "This item is sold out". Linnworks keeps Temu's SKU ID, not the product's Goods ID, so the app learns Goods IDs from Temu's own export: **Stock › Actions › Import Temu products**, then pick the file from Seller Center › Manage products › Export. Every computer gets them. A listing not in the file opens Temu Seller Center and copies its SKU ID instead.

## v1.32.269 highlights

- Left menu (Settings › General › Appearance › Menu on the left side): a button beside the DWS Stock logo folds the menu to a thin strip of page icons, and pressing it again opens it. Hovering an icon shows the page's name, and Orders keeps its open-orders count on its icon. Each computer remembers whether it's folded.

## v1.32.268 highlights

- Stock › Actions › Mappings: a SKU typed with Link “SKU” now and not linked yet has a **Remove** button, so one typed by mistake can be taken off the list. Nothing is sent to Linnworks.
- Stock › Channel SKUs pop-up: each listing has an **Unlink** button (press twice) that removes its mapping in Linnworks, the same as Unlink under Mappings.

## v1.32.267 highlights

- Pricing: the Send changes pop-up's note is one short sentence.

## v1.32.266 highlights

- Orders: the item line's "i" card (Sold for, Line total) and the Ship panel show what the line sold for **before sales tax**, the same figure as the sales reports.

## v1.32.265 highlights

- Pricing › ⋯ › Commission Breaks: a **Search SKU** box beside Items filters the file's breaks by listing SKU or Item ID as you type.

## v1.32.264 highlights

- Pricing › History and the push cards name the computer only (IMRAN-MACBOOK-PRO), never the Returns sheet's Received by name.
- Pricing pop-up: the marketplace boxes fit the pop-up without sliding; Profit keeps room for its margin, and hiding columns makes the boxes narrower. Only a very narrow window still slides.
- Pricing › ⋯ › Commission Breaks: the grey "from your account managers" line under each file name is gone.
- Pricing › All ▾ › Sales: Fast movers, Slow movers, Leftovers and Out of stock show stock only. The Walmart, eBay and Temu columns are gone there; click a SKU for the marketplaces.
- Pricing › All ▾ › Sales now splits every item into exactly one set, so Fast movers + Slow movers + Leftovers + the new **Out of stock** add up to All items. Leftovers no longer also count as Slow movers, and new stock is a Slow mover with its clock starting at the day it came in.
- Pricing pop-up: opening a Winning / Losing card no longer stretches the pop-up; the card floats over it.
- Pricing › Slow movers and Leftovers have the **Sold** column too, with its 7D / 30D / 90D switch, so an item that still sells a little shows how many.

## v1.32.263 highlights

- Pricing ⋯ › **Commission Breaks** reads the account managers' own file as it comes (Item ID, Item Condition Code, Regular and Incentive Commission Rate, start and end dates, Price During Incentive), and **Template** now downloads those same columns.
- A break with an Item ID but no SKU now reaches our listing: it is matched by Item ID and condition (1 = new, 9 = open box), so an item's new and open-box listings each get their own break. Until now a break only applied when its row named the SKU. The window shows our SKU for each row, with the Item ID and condition under it.
- Each file can be given a **Name** (filled in from the file name, changeable any time). The name shows in the window and in All ▾.
- The end date still fills in from the file's Incentive End Date and can be changed.

## v1.32.262 highlights

- Pricing pop-up: when the window is narrow, the Walmart, eBay and Temu boxes slide sideways together (a scrollbar under them) instead of cutting off Profit.
- Pricing › Slow movers / Leftovers: **No sale for** now counts from the later of the last sale and the last time stock came in or a listing was linked, so newly listed or delivered stock isn't flagged ("stock in Dec 15").
- Pricing › Slow movers now takes everything in stock that sold under 5 in the last 7 days (it was no sale at all), so nothing falls between Fast and Slow; stock in or linked this week is left out. Fast movers has one **Sold** column with a 7D / 30D / 90D switch in its head.
- All ▾ › Sales has its coloured dots back (green Fast movers, amber Slow movers, grey Leftovers), and the Sales tables give Walmart more room.

## v1.32.261 highlights

- Pricing: **All ▾** has a **Sales** section with three sets, each with an ⓘ for its rule. **Fast movers** are items with 5+ sold in the last 7 days, shown with On hand, Sold 7 / 30 days and how long the stock lasts ("Running low" under 2 weeks). **Slow movers** are items in stock with no sale in 7+ days. **Leftovers** have 1–2 units left and no sale in 30 days. Those two show On hand, **No sale for** (a bar, the exact days and the last sale's date), longest first, and an **Issue** tag.
- Clicking an Issue opens **Why it's stuck**, four short checks: Listed, Stock, Price, Demand. A failing one is red with its fix (e.g. Set min $204.99), which waits for Review → Send. Opening a slow item from its SKU shows "No sale for N days" in the head and the issue in To fix.

## v1.32.260 highlights

- Pricing pop-up: every **Profit** now shows its margin beside it, like "$29.38 | 14.7%" (Profit over the price it is worked at). Type a new price, min, commission or shipping and both update together. Walmart, eBay and Temu alike, with the Not listed what-if price too.

## v1.32.259 highlights

- Stock history: **Return rate · 30 days** takes the place of Out · 7 days. It is the units logged on the Returns sheet (every computer) for this SKU as ordered, whatever they were graded, over the units sold in the same 30 days, with "9 returned of 240 sold" under it. Hovering the box shows Sold, Returned and Rate per marketplace and how the returns were graded (Open box, Used, Scrap).

## v1.32.258 highlights

- Stock › Actions › Create SKUs: a **Download template** button saves an Excel file with the SKU, Title, Barcode, Retail and Cost headings to fill in and bring back with Choose file (or drop it on the window).

## v1.32.257 highlights

- Pricing: the first load shows a small card listing Linnworks, eBay, Temu and Walmart. Each waits greyed out, shows a small spinner while it is read, then a green tick, with a count ("3 / 4") in the card's head and one line under it saying what is being read ("Reading Walmart prices and Buy Box…"). The GIFs are gone, and so are their files.
- Pricing ⋯ menu: **Incentive + CB** is now **Commission Breaks** (menu, window and All ▾). Each break file has an **Ends** date you can type, with the days left beside it ("13 days left", then "Ended"); the date goes on every break in the file, and after it the listings go back to the normal commission. A new file's end date is filled in from the file and can be changed before Save.

## v1.32.256 highlights

- Stock › Actions › **Create SKUs**: make many new Linnworks SKUs at once. Type them line by line, paste columns straight from a spreadsheet (SKU, Title, Barcode, Retail, Cost), or pick or drop an Excel / CSV file. Each line is checked as you go (format, title, already in Linnworks, twice in the list) and a missing title is filled from the SKU. Create asks once more, then each line shows Created or why not. No stock is added: units still go in through Bulk import. Respects Dry run.

## v1.32.255 highlights

- Pricing pop-up: eBay and Temu **Suggested** prices round up to the next .99 ($281.45 becomes $281.99), never below the price that makes Walmart's average Profit, and never below the one that keeps that marketplace's margin (a Walmart loss no longer makes eBay and Temu suggest a loss).
- Pricing: Walmart **Profit** is at our own price, losing or winning (it was at the Buy Box while losing). A Buy Box under the margin shows in To fix as "Buy Box under 5% margin", with what matching it would make.
- Pricing: a Walmart listing on a **promotion** has its price, Min, Max and Add to strategy locked (grey, with a lock) until the promotion ends; its Commission can still be typed. Its Promotion tag shows on repricer listings too.
- Pricing ⋯ › **Incentive + CB** takes only the account managers' commission-break files: Walmart deal files are no longer imported, and a deal's commission is typed by hand.
- Pricing: shipping's average now counts labels bought on every computer (matched to their sale by tracking number, else PO#), and labels filed under a listing SKU count for its Linnworks SKU, so all of an item's Walmart listings make one average.
- Pricing: the table shows a **Promo** tag on an item with a Walmart promotion, and the pop-up checks every listing for one, not only those off the repricer.
- Pricing pop-up: Suggested + Use no longer run into the next column; Sold sits narrower.

## v1.32.254 highlights

- Pricing pop-up: a **Sold** column shows the units each listing sold (Walmart counted per listing SKU), with a **7D / 30D / 90D** switch in the pop-up's head.
- Pricing pop-up: **Columns ▾** in the head hides or shows Our price, Buy Box, Min, Max, Suggested, Ads, Commission, Sold and Profit, the same on every computer.
- Pricing pop-up: **+ Add to strategy** on a listing with no repricer sits centred across Min and Max as a soft pill.
- Pricing: All ▾ / Winning / Losing no longer replay the rows' fade-in; it plays only when you come to the page.
- Pricing: while the newest sales are read, the table keeps the sales it already has; "Reading sales…" shows only on the first read.
- Pricing: a Walmart listing that Walmart's pricing data leaves out now takes its own price from Walmart's item record, and its pop-up reads walmart.com for the Buy Box (S26-256GB-BLACK-INT showed nothing while Spice Mobile held it at $705).
- Pricing pop-up: an empty eBay / Temu price box shows "$ 0.00" beside the cursor when clicked, instead of a lone $ across the box.
- Repricers: strategies are told apart by name when Walmart's list sends no id, so each switch turns its own strategy on or off; where Walmart gives no id, saving says so instead of doing nothing.

## v1.32.253 highlights

- Pricing: when another computer pushes a price or repricer change, a small card shows bottom right: who, which computer, the price, the SKU (click it to open the item) and the marketplace's logo, with a fill that runs for 10 seconds before it closes.
- Pricing pop-up: an eBay or Temu listing with no price shows a quiet "No price" box instead of an empty $ box. The To fix line about a low margin now stays until the margin is met.
- Pricing ⋯ menu: **Incentives** is now called **Incentive + CB**, in the menu, its window and the All ▾ drop-down. Nothing else changed.
- Pricing ⋯ › **Margins** (new): set margins in bulk. One line per rule: For All items, New, Open box, Used, Scrap, an Incentive + CB file or deal, one of your lists or named filters, "SKU starts with…" or "Pick SKUs…" (search the Linnworks SKUs and add them; a pasted list adds them all), with a margin for Walmart, eBay and Temu. The lower rule wins; a blank box leaves that marketplace to the rules above; a margin typed in an item's pop-up still wins over every rule. Items added later follow the rules on their own, and the rules are shared with every computer. Small margin and the pop-up's Margin use them.
- Pricing pop-up: the Item box's Shipping and Margin boxes open in place and scroll into view instead of being cut off at the bottom, and **Same for all** now takes the number you just typed (it used to miss the click).
- Pricing settings: Lowest margin is now a Margins… button, and the commission-break import is gone from Settings (it lives in ⋯ › Incentive + CB).

## v1.32.252 highlights

- Pricing pop-up: where an item isn't listed on eBay or Temu yet, the **Suggested** price is now a box you can type in. Type the price you plan to list at and Profit works it out at once with the commission and eBay ads beside it. It's a what-if only: nothing is sent to eBay or Temu and nothing goes to Review. Clear the box to go back to the suggested price. It stays grey while it holds the suggestion.
- Note: in a pop-up where all three Profits match (e.g. −$7.51), that's by design: the Suggested eBay and Temu prices are the prices that make Walmart's Profit. Typing a price now shows that price's own Profit.

## v1.32.251 highlights

- **Pricing › ⋯ › Incentives** (owner 2026-12-17, project files `repricer/incentives/`): one window for every Walmart incentive. On the left, **Commission breaks** (one line per file from your account managers) and **Deals**, each with its item count, Running or Ended, and the end date. On the right, the one you picked. **+ Add ▾** (look A of `repricer/incentives-add/`) offers Commission breaks or a Deal; drop the file or press Choose file.
- **Deals**: drop the deal's Seller Center › Deals › **Download items** file, give it a name and an end date, and Save. Only Approved lines count (matched by SKU, else Item ID). While the deal runs, a line **with** a Promo Referral Fee uses that fee in place of its commission break, including above the break price; a line **without** one keeps its break, else the normal commission (owner: "if its approved but with no FE, the regular CB approved list CB will be applied"). A typed commission still wins. The table shows each line's deal price, was price and the commission it uses (deal / CB / normal). After the end date the deal stays, marked Ended, and its lines go back to the break or the normal commission. Deals apply in every view and are shared with every computer.
- Each commission-break file and deal is a view in **All ▾**, under **Incentives** above your lists (right-click one to open it in Incentives). A Walmart cell in the table with a listing in a deal shows a **Deal** tag; the listing's drop-down shows the deal on one line ("$335.99 · December Event · 2% fee · Ends Dec 31") and its CB line says "deal fee used".
- Commission-break rows now remember the file they came from, so Incentives lists each file and can delete one file's breaks. Breaks imported before this show under the file name the app kept.
- Fix: two shared Pricing steps saved in the same millisecond (a list made, then renamed at once) could fold in the wrong order and lose the rename. Each step on a computer is now at least a millisecond after the one before.
- Tried: e2e suite with two new checks (the deal fee over the break, the no-fee line keeping it, Item ID matching, the end date, the shared steps) and the window clicked through with a saved deal. Not yet tried: Imran's own deal file inside the real app (read the same file here: 99 approved, 44 with a fee).

## v1.32.250 highlights

- Pricing table: the red dot beside a price under your margin is gone (owner: "it weird to look at"). The pop-up still shows that Profit in red and the fix in To fix.
- Pricing: **Winning** and **Losing** at the top each drop down to **All** or **Small margin**, the items with a Walmart listing whose Profit is under your margin (this replaces the dot).
- Pricing pop-up: right-clicking a listing's SKU now offers **Copy SKU** first, then Open on Walmart / eBay / Temu (the menu had taken the place of the usual Copy).

## v1.32.249 highlights

- **Cancel a Walmart order from the red tag** (owner: "i want to be able to cancel this walmart order"). The red **Customer wants to cancel** tag on an Orders line is now a button. It opens the same pop-up as the trash: "Cancel order <PO>? Cancels it on Walmart, then in Linnworks." On Cancel order the app cancels the lines the customer asked about on Walmart (reason: customer requested), reads the order back, and only once Walmart shows them cancelled does it cancel the order in Linnworks and remove the line. If Walmart refuses, for example because the order shipped, nothing is changed anywhere. If Linnworks then fails, the pop-up says it is cancelled on Walmart and the trash finishes the Linnworks side. Where other lines of the order still ship, only Walmart is cancelled and you are told to take that item off the order in Linnworks. Dry run skips Walmart. Each cancel is logged in `wmcancel-<STATION>.jsonl` in returns-sync. This is the flow of `variants/orders-cancel-button.html`.
- Tried: e2e suite with two new checks (which lines are cancelled, and the request sent to Walmart), and the pop-up clicked through in the preview with Walmart and Linnworks faked. Not yet tried: a live cancel on Walmart (this session can't reach Walmart).

## v1.32.248 highlights

- **Repricers** in Pricing's ⋯ menu: your Walmart repricer strategies on the left (items, how many are losing, on / off), the picked one on the right. Make a new repricer, change its rule (Buy Box or Lowest competitor; below by $ or %, or match), switch it on or off, or delete it. Each rule change asks first and goes straight to Walmart; Dry run stops it.
- Its listings show with their min, max and Buy Box. × takes a listing off the repricer (its price stays where it is), **+ Add items** puts listings on from pasted SKUs, a saved list or what the table shows (min = the price that keeps your margin, max = the price now; a listing on another repricer moves with its own min and max). These wait for Review → Send and go to Walmart as one repricer feed.
- Pricing's History lists repricers made, changed and deleted, and listings moved or taken off.

## v1.32.247 highlights

- Pricing pop-up: thin lines divide the columns of the Walmart, eBay and Temu tables, and the column names sit on a grey band.
- **Margin per item**: the pop-up's Item box has a **Margin** for Walmart, eBay and Temu (blank = Pricing settings' Lowest margin, 5%). A Profit under it turns red, shows in To fix with the price that keeps it, and puts a small red dot on the item's price in the table. Margins are shared between computers and listed in Pricing's History.
- Pricing pop-up: **Shipping** and **Margin** are one line each showing the range; a click opens a small pop-over with a box per marketplace and Same for all.
- Pricing pop-up: **To fix** puts each SKU on its own line with a short reason; the details show when you hover the ⓘ.
- Pricing pop-up: the **Item** and **To fix** boxes fold up to their title with a smooth slide; with both folded they become a slim strip on the left and the marketplaces fill the pop-up.
- Pricing › ⋯ › View › **Numbers**: Bold or Regular prices in the table.
- A cost typed on the Pricing tab now adds a COST line to the SKU's Stock history, like the Stock page's Cost column.
- Pricing pop-up: right-click an eBay or Temu listing's SKU for **Open on eBay** / **Open on Temu** (its public page, by the item number Linnworks holds), and **Open on Seller Hub** for eBay, like Walmart's.

## v1.32.246 highlights

- Pricing pop-up: a Walmart listing's drop-down (Winning / Losing) and the shipping clock's last-orders list float over the pop-up instead of being cut off at its edge, and open upward when the window has no room below.
- Pricing pop-up: **Push N changes** moved from the header to the pop-up's bottom right, kept in view while the pop-up scrolls.

## v1.32.245 highlights

- **Buy Box for your own condition**: Walmart has one Buy Box per item page, so a cheaper open box offer can take it from new ones, and Pricing Insights can't tell them apart. The sellers box (the people icon on a Walmart listing) now reads each offer's condition: when the Buy Box is held by another condition, the cheapest offer in your listing's condition is tagged **Lowest New** (or Open Box / Pre-Owned), your line says how far over it you are, and one line under the list says so ("The Buy Box is an Open Box offer. Lowest New: $735.00"). Your listing's condition comes from its SKU (OPEN-BOX-, USED-, SCRAP-).
- **Commission breaks: a template and a clear import**: All ▾ › New list now shows a commission-break file's breaks as a table (Walmart SKU, Condition, 8% → 4%, Break price, Ends) with the counts in the file card, and keeps them only when you press **Save list and breaks** (before, they were saved the moment the file was picked). Because the account manager changes the file's layout, the drop zone links **the template** (Walmart SKU, Commission break %, Normal commission %, Before price, Break price, Starts, Ends; the before price shows struck through beside the break price) and the import reads it like Walmart's own file. Rows with no dates now count as running when Walmart marks them Approved and Active, or in the template (8 S26 Ultra listings in the November file were left out before). A max above the break price is still flagged in the pop-up's To fix box.

## v1.32.243 highlights

- **What the promotion is**: in the Pricing pop-up, a Walmart listing's drop-down now shows its promotion's price, the price before it and when it ends (for example "$199.99 was $219.99 · Ends Dec 31"). It reads Walmart's promotions for the listings Pricing Insights marks as on a promotion, repricer or not.

## v1.32.242 highlights

- **One GIF out of the Pricing loading ring** (owner: "remove this gif"): the cigar-in-a-field clip is gone; the other five still play in turn.

## v1.32.241 highlights

- **A sixth GIF in the Pricing loading ring** (owner: "add this as well"): it plays after the other five, cut straight to the next, cropped square around the face.

## v1.32.240 highlights

- **A fourth and fifth GIF in the Pricing loading ring** (owner: "put this as well", "this as well"): they play after the other three, each cut straight to the next; the fourth twice in a row since it is short, the fifth cropped square around the face.

## v1.32.239 highlights

- **A third GIF in the Pricing loading ring** (owner: "Put this in the pricing loading"): it plays after the other two, each cut straight to the next. It is short, so it plays twice in a row.

## v1.32.238 highlights

- **Promotion tag back in the Pricing pop-up**: a Walmart listing off the repricer that's on a Walmart promotion shows its Promotion tag beside the Winning / Losing chip again (v1.32.235 had moved it into the drop-down only). Its price stays locked while the promotion runs.

## v1.32.237 highlights

- **Pricing history is only Pricing now** (owner: "it looks bad and simple. I just want it to be pricing, i dont need every single history for the app on there"). It lists the prices you sent (Walmart min, max, price and strategy; eBay and Temu), and the commissions, eBay ads, shipping and costs typed on the Pricing tab, from every computer. List, filter, settings and view changes (zoom, rows, text size) are gone, and so are costs typed elsewhere in the app. It is one table, look C of `variants/pricing-history` without the totals: time, marketplace logo, SKU with the listing under it, what changed, was (struck through), now, a red or green pill with the difference, and who on which computer. Chips filter Walmart, eBay or Temu; a days filter (Today, Yesterday, Last 7, 30 or 90 days, All time) replaces day rows; and there is a SKU search.
- **No green box round a field you type in** in the Pricing pop-ups (owner: "I dont like this box highlight, remove it"): the line under it is enough.
- Costs typed in Pricing before v1.32.237 carry no mark, so they don't show in History.
- Tried: the page in a browser preview, light and dark, with example rows. Not yet tried: the real app with real history.

## v1.32.236 highlights

- **Shipping from the last 7 orders** in the Pricing pop-up: each marketplace's shipping fills in by itself with the average label cost of the item's last 7 orders there (was 10), unless a cost is typed. A small clock beside the box lists those 7 orders and their average, and offers Use average when a typed cost is holding. Items with no labels on a marketplace show no clock.

## v1.32.235 highlights

- **Tidier Walmart listings in the Pricing pop-up** (owner's pick A2 of `variants/pricing-listing-tags`): the row of tags under each Walmart listing (Losing on price, CB, the strategy name, incentives) is now one Winning or Losing chip. Click it for a short table: Buy Box (price, then our store by name, or the holder and how far over it we are), CB, Strategy and Incentive as Yes or No with the detail beside it, and when the Buy Box was last checked.
- **Push changes from the pop-up**: an item with changes typed shows Push N changes in its pop-up's head. It opens the usual Review with that item's changes only, and Send sends just those.

## v1.32.233 highlights

- **Pricing when Walmart is down** (owner, seeing "Walmart answered 520" and every Walmart cell "not listed": "What is going on"): a 520 is Walmart's own servers failing. Pricing now keeps the last good Walmart read when Walmart errors (any 5xx or no answer, not only its request limit), and says so in plain words with the time of that read. With no earlier read, every Walmart listing linked in Linnworks still shows, at its Linnworks price, without a Buy Box, instead of "not listed".

## v1.32.232 highlights

- **Open orders count in the side menu**: with the menu on the left side, Orders › Open orders shows how many orders are open, in the same small pill as Recovery's counts. It updates with the list and hides when nothing is open.

## v1.32.231 highlights

- **Pricing loading ring fixed** (owner's screenshot: the logos piled up in the middle of a large GIF): the ring's size and the logos' places were set inline, which the page's security policy drops. They are in the stylesheet now, so the GIF sits small inside the four arcs with a logo on each.

## v1.32.230 highlights

- **Walmart cancel requests show in Orders** (owner: "does linnworks show which items customers want to cancel"; it doesn't, for any channel). Every 15 minutes, and when you press Refresh, the app reads Walmart's unshipped orders. Where a customer has asked to cancel, the line gets a red **Customer wants to cancel** tag after its order number. Hover the tag for the reason and the time it was first seen. The tag goes away once Walmart cancels the order or it ships. Nothing is cancelled from the app: cancel it on Seller Center. The owner picked look A of `variants/orders-cancel-flag.html`, without the line over the list.
- eBay comes next, once there is an eBay sign-in. Temu needs Temu's partner API approval first.
- Tried: e2e suite with one new check. Not yet tried: a live cancel request (this session can't reach Walmart).

## v1.32.229 highlights

- **A new Pricing loading screen** (owner: "use this gif while the prices are loading", then "make the image smaller and put it in a circle", picked P of `variants/pricing-loading-2.html`): while the tab first reads, your GIFs play one after another in a small circle (a straight cut, no carousel), inside a ring of four arcs. Each arc fills as Linnworks, eBay, Temu and Walmart are read and turns green when done, with that source's logo on the ring. Under it, "Connecting to Walmart" with a light shine. Works in dark mode too.

## v1.32.228 highlights

- **Pricing pop-up in Walmart Listing Browser's boxes** (owner: "take inspiration from my walmart listing browser repo for these boxes. I like the way they are shaped", picked look B of `variants/pricing-lb-boxes`, "push as is"): two columns. On the left, an **Item** box (Cost, Shipping for Walmart, eBay and Temu each typed in place with Same for all, Warehouse and WFS) and a **To fix** box, open, each fix with its button. On the right, Walmart, eBay and Temu stacked, each a box with a grey title band (logo, "3 listings · 1 losing") and its column names once, the price columns lined up across all three. A Walmart listing shows its SKU and sellers icon, then a line of tags: Winning / Losing, CB, incentives and its strategy; a losing Buy Box is red; Profit is one green number (margin on hover). Values sit on a line that turns blue while typing. Below 1100px wide it is one column. Nothing sent or worked out changes.

## v1.32.226 highlights

- **Shipping per marketplace** (owner: "i want to make a drop down for price to adjust it for each marketplace", picked look A of `variants/pricing-ship-split`): the pop-up's Item box shows the shipping range (e.g. $9.80 – 12.40 ▾). Its drop-down has one box each for Walmart, eBay and Temu, and Same for all. A value typed for one marketplace beats the one for all, which beats the label average and the default. Shared between computers and listed in History under the marketplace's name.
- **No shipping in the eBay and Temu headers** (owner: "you can remove it from here as well").
- **Pricing at half-screen width** (owner: "split screen this ... perhaps scrollable so its not all scrunched up together", then "A,B is good"): on a narrow window the table fits (B: no "1 listing ›" text, shorter search; the SKU and the Walmart cell still open the pop-ups), and narrower still it scrolls sideways with the picture and SKU pinned (A). Full width is unchanged. A container query on the page, so it follows the page's width with or without the left menu.
- **Pop-up: what to list at on eBay and Temu** (owner: "I just want to be able to see the suggested price, not our price", "I want it to look greyed out because we cannot use it just yet"): where an item isn't listed on eBay or Temu, the pop-up shows that marketplace with "Not listed" and only the Suggested price, in grey, (Walmart's average Profit at that marketplace's default commission, ads and shipping). Its commission, eBay ads and shipping can still be typed, and the suggested price follows. Nothing there can be sent.
- **Lists: SKUs with spaces stay whole** (owner: "what am I looking at here? The ones not mapped"): a list's SKUs were split on spaces, so a Walmart SKU like "A9+ 64GB WITH CASE" became four. Now only new lines, commas, semicolons and tabs part them. A list saved before keeps the pieces until its file is loaded again. **Not mapped in Linnworks** shows the whole list, sorted, in columns ("I want to see the whole lsit", "i want it more organized").

## v1.32.225 highlights

- **Walmart listings off the repricer** (owner: "i want to be able to assign a product inside of a repricer strategy", "I want to be able to change the Walmart price when there is no repricer strategy"): in the Pricing pop-up, a Walmart listing on no strategy shows **+ Add to strategy ▾** in Min / Max, a menu of the repricer's strategies. Picking one fills Min (the lowest price that keeps your margin) and Max (the price now), both editable, and the listing goes on the strategy with them in the same repricer feed at Review → Send. Its Our price can be typed in place and goes straight to Walmart. A Walmart promotion on the listing (Walmart's promo prices, or Pricing Insights' promo status) shows as a **Promotion · $x to date** tag and locks the price; Send checks again and refuses it. History lists both kinds of change. Dry run respected.

## v1.32.223 highlights

- **A first eBay or Temu price reaches Linnworks** (owner: "getting this error, what does it mean"): Send failed with a 404 the first time a SKU got an eBay or Temu price, because the app called a Linnworks address that does not exist (`Inventory/AddInventoryItemPrices`). A new price row now goes to `Inventory/CreateInventoryItemPrices` under its own row id. Changing a price Linnworks already holds was not affected. Linnworks passes a price on only while **Price change** is ticked on that channel in Linnworks (Settings › Channel Integration); it is on for eBay and Temu and off for Walmart since 2026-12-15.

## v1.32.222 highlights

- **Pricing shows only channel SKUs mapped in Linnworks** (owner: "why is the pricing showing every single Walmart SKU from my channel SKU? I don't want that", "I only want to see channels skus that are apped on innworks"): a Walmart listing that isn't linked to a Linnworks SKU no longer gets its own row tagged Not linked (added in v1.32.206).
- **New list names the SKUs that aren't mapped** (owner: "when i am making my own view and i paste some channel SKUS from an approved incentive list, just tell me which ones arent mapped"): under the pasted SKUs or the file, "Not mapped in Linnworks (N)" lists them, with Copy.

## v1.32.221 highlights

- **Pricing › View** (owner: "its so cramped, put settings to change how it look and the spacing ... how many shows in the defualt view (like before it was 13 or 14). Make it customaizable"): the ⋯ menu has View: rows Compact (~25 on a laptop screen), Normal (~18, the new default) or Roomy (~14, like before), text Small / Normal / Large, pictures Show / Hide. The − and + zoom stay.
- **Pricing is the same on every computer** (owner: "I want this pricing to be connected across computers", "make sure literally everything is sycned with other computers"): saved lists (and their locked CBs), named filters, typed commissions, eBay ads, Temu commission, typed shipping, the commission-break file, Pricing settings and the View now go through the shared Drive folder like costs and price changes already did. Every change is a small step (add these SKUs, take these off, rename), so two computers editing one list at once both land. What each computer had before joins once, without beating anything changed since; a list two computers both had with the same SKUs shows once. Another computer's change shows within half a minute while Pricing is open.
- **History has every change** (owner: "any changes I make (like removing something from a list or changing a name ANYTHING should reflect in the hisotry"): price changes, list steps (made, renamed, SKUs added or removed, Lock CB, deleted), filters, commissions, costs, settings, the break file and the View, from every computer, with All / Prices / Lists / Commission / Costs / Settings tabs.

## v1.32.220 highlights

- **eBay logo shows in Channel SKUs** (owner: "why am i not seeing the ebay logo"): every eBay logo shared one colour-gradient name, and the browser used the copy inside the hidden Pricing page, which draws nothing. Each logo now has its own.

## v1.32.219 highlights

- **CB on every commission typed under normal** (owner: "anytime i reduce the cb from its original, its in an incentive that we neogitat with the acountm manager"): a Walmart listing with its commission typed below the normal rate shows CB even when it is on no repricer strategy and has no max.

## v1.32.218 highlights

- **Our offer shows once in the sellers list** (owner: "digitalworldshop and hotdeals is the same", "its reading the page wrong"): walmart.com names our store Digital World Shop in one place and HotDeals in another, so the list showed us twice. Both names now always count as ours (on top of Pricing settings' store name), and our offer read under both names at the same price is one line, tagged You, keeping its WFS and shipping.
- **Settings › Pages note cut down** (owner: "TLDR PLS for the customers"): one line on what each page needs, then "Track customers who order [5]+ units".

## v1.32.217 highlights

- **No bottom bar with the menu on the left** (owner: "I don't think we need this bottom part anymore, we can make a history button on the corner side (only for this left hand side view). And the sync stuff can also be on the left side"): with Settings › Appearance › Menu on the left side, the last-sync line and a History button sit at the foot of the side menu, above the version and Settings, and the bottom bar is gone from every page except Orders, where it keeps Process and Undo. The top menu is unchanged. The foot is one short line ("Synced 5:13 PM", the full line on hover) with History and Settings as small icons, then the version (owner: the first try "seems super crowded").
- **Pricing pop-up price boxes are a plain line** (owner on the boxed focus ring: "why can it just be a line that higlights when I hover my mouse over it"): Min, Max, Commission, Our price, Cost and Shipping show no box; a faint line on hover, a blue line while typing.
- **To fix slides open and shut** (owner: "Can you add an animation here"), its arrow turning with it.
- **Channel SKUs shows the marketplace logos** (owner picked A of project files `mappings-logos/`: "I want to make these mapping have the actuall walmart logo, ebay logo, temu logo"): the Walmart spark and blue name, the eBay colour wordmark and the Temu icon, as in the Pricing table, grouped Walmart, eBay, Temu ("no ebays or temus in between").
- **Pricing table fits 25+ rows** (owner: "i want to see at least 25 in one view without a scroll ... inside the tab i can zoom in or out"): compact 24px rows, smaller pictures; a plain − and + on the top bar (owner: "just make a + or -"; 70% to 150%, kept per computer), or Ctrl / ⌘ with the mouse wheel over the table.
- **No bright blue in dark mode** (owner: "These blue accents are weird in the dark"): in dark, Pricing's prices and typed numbers are plain text and the "N listings" links grey (`--pr-ink`, `--pr-link`); light mode keeps its navy.
- **Pricing pop-up header is just Check Buy Box** (owner: "I just want the check buy box thing, not everything else"): the listings / losing / Profit range line under the SKU is gone.
- The Pricing foot's hint ("Type a price in eBay or Temu…") is gone (owner: "remove this text its dumb").
## v1.32.216 highlights

- **"Link “SKU” now" in Mappings is plain underlined words** (owner: "Can you make this more subtle i dont want this blue highlight just make it underlined", then "A is good"): the same grey as "Not in this list yet?", underlined, darker when pointed at. The blue pill is gone, in both places the link shows.
- Tried: a preview sheet of three looks taken from the real window, light and dark; e2e suite. Not yet tried: on the owner's screen.

## v1.32.214 highlights

- **No stock, said plainly** (owner: "if some items have no stock, just say it. include it"): a Pricing row with nothing in our warehouse or at WFS shows a grey **No stock** in its Walmart cell in place of Winning or "1 losing", and it no longer counts under Winning or Losing (a listing with nothing to sell loses the Buy Box anyway).
- **Price History shared by every computer, with a Computer column** (owner: "does adjusting the min and max show in the price history ... And who changed it (which comptuer)"): every Walmart min / max and eBay / Temu price sent from Pricing is written to `pricinglog-<STATION>.jsonl` in the shared folder, and History (⋯ › History) lists every computer's changes, newest first, with the computer that sent it. Changes sent before this release join from each computer the first time it opens Pricing. Dry-run rows stay on the computer that made them. Changes made in Seller Center or by Walmart's repricer itself are still not in it.

## v1.32.213 highlights

- **Right-click a Walmart listing's SKU in a Pricing pop-up** (owner: "I want an option to right click this, open on walmart, open on Seller center"): **Open on Walmart** opens its walmart.com page in the browser (item number found by SKU the same way as the sellers read), **Open on Seller Center** opens Seller Center's catalog filtered to that SKU.

## v1.32.212 highlights

- **The Pricing table in the pop-up's look** (owner picked `variants/pricing-grid-table`: "i like how this looks, merge it"): the Walmart, eBay and Temu logos head their columns, a line between every column, plain rows, bold prices without dotted lines, Cost on the right. Each marketplace stays one cell ("you can keep everything in the same cell").
- **The pop-up as one table** (owner picked `variants/pricing-popup-table`: "this is fine as well, merge it"): wider (up to 1400px); Walmart, eBay and Temu are bands of one frame with the same columns and a line between each; eBay and Temu read Our price, Suggested (grey price and a **Use** link), Ads, Commission, Profit; CB sits at the left of Commission; the Item box is one slim strip.
- **Clearer incentive tags** (owner: "For Walmart funded incentives, we need to make it better or clearer"): **Walmart funded · to Dec 31** instead of WF, **Fee 4% under $739** instead of RRF.
- **Sellers box** under a Walmart line is its own box with column names (Seller, Price, Shipping, read time), a little off centre, pointing at the icon that opened it (owner: "it can be in the middle and more organized", "slightly wider, not exactly centered").

## v1.32.211 highlights

- **A saved list can lock its own CB prices** (owner: "in this view, when I change CBS its only for this view"). Tick **Lock CB prices to this list** in the New list window; while that list is shown, a commission you type in a pop-up stays in that list only (a lock on its CB tag, "CBs locked to …" above the table). Walmart still has one real max per listing.
- **Big Profit figures no longer run over the commission's % sign** (owner: "Is there a glitch here"): the Profit column in the pop-ups is wider (160px), so $1,054.10 and its pill fit.
- **Walmart incentive tags on Walmart lines** (owner asked "does the Walmart API allow me to see if something is funded with an incentive", picked B): **WF** after the SKU when the listing is opted into a Walmart-funded discount, **RRF** when it is enrolled in a reduced referral fee; hover shows the rate, normal rate, price limit and end date. Read from Walmart's incentives API after the table shows, kept 30 minutes. Account-manager commission breaks are not in that API and still come from the imported status file. The tags don't change the commission used for Profit.
- **Your own Walmart price on every listing line** (owner: "I dont know what our current price is"): an "Our price" column before Buy Box in the Walmart box (owner: "its not really clear what price means"); the pop-up is a little wider (1020px) to fit it.
- **No more "type a cost" on a listing with no Buy Box** (owner: "Why would it say to type cost its dumb"): with no Buy Box, Profit is worked out at your own price; "no cost" shows only when the cost is really missing.
- **Cost in the Pricing table is flat** (owner: "I dont like this container, i want it to be flat"): no box on hover or while typing, just a thin underline (blue while typing).
- **No "avg Profit" in the Walmart box of a Pricing pop-up** (owner: "Remove this thing i dont really need it"). eBay and Temu's Suggested price still makes Walmart's average Profit.
## v1.32.210 highlights

- **A new Walmart listing shows in Mappings right away** (owner: "I create a new listing, press refresh on the mapping, and I don't see it. Is there no way to do it faster? I want the same thing with Walmart"). Stock › Actions › Mappings now reads Walmart's own item list beside Linnworks'. A listing Walmart has and Linnworks has not downloaded yet leads the list with a green **new** tag and links like any other row. Linnworks still downloads listings on its own schedule (hours); its API has no call that asks for a download now.
- **A new eBay or Temu listing links by typing its SKU.** Nothing in the app can read eBay itself, so type the listing's SKU in the Mappings search. Where no listing carries it, **Link “SKU” now** makes it a row; press Link beside its Linnworks SKU. It stays on the list tagged **new** until Linnworks has downloaded the listing, and turns to **check SKU** when Linnworks still has no such listing after two days (a typing mistake).
- **What an early link does:** orders for that listing use it from that minute. Linnworks sends the listing stock counts only once it has downloaded it, as before.
- **Fixed: the app read 400 of Walmart's items, not all of them** (1,040 on the owner's account). Walmart repeats one page cursor and the read stopped at the repeat. The item-number lookup behind Pricing's sellers box and the Incentives prices read this list.
- Tried: e2e suite (685 checks); Walmart's and Linnworks' real lists, read only (599 active listings in both, none waiting); preview screenshots light and dark. Not yet tried: a real link made before Linnworks' download, which writes to Linnworks and waits for the owner's go.

## v1.32.208 highlights

- **New list no longer opens your files by itself** (owner: "I dont like how when I press new, it just opens up my downloads. Don't do that. I would rather press a button"): All ▾ › **New list…** opens the list window only. Paste SKUs, or press **Load from a spreadsheet** to pick a file. The new list still becomes the shown set when saved.
- **A cleaner New list window** (owner: "the pop up to make it look more professional", picked B of `variants/pricing-newlist.html`): a box to drop an Excel or CSV file on, with a **Choose file** button, or **Paste SKUs instead**. A picked file shows as one line with its name and how many SKUs were found in Pricing, and **Change** picks another. Changing a saved list opens on its SKUs.
- **Take items off a saved list from the table** (owner: "when I press the image it turns into a checkable box that I can press to remove certain items from custom lists. Do not allow this for All view or default New, Used, Open Box views"): with a saved list picked in All ▾, the picture turns into a tick box on hover; once one is ticked every row shows its box, and the bottom bar offers **Remove N from <list>** or Cancel (Esc).
- **No walmart.com spark on Walmart lines** (owner: "remove this, it seems unnecessary"): each line is SKU, status, Buy Box with its sellers icon, Min, Max, Commission and Profit. The sellers icon still shows who sells it on walmart.com.
- **Cost in the Pricing table reads as plain text** (owner: "Whats with the dots"): no dotted underline and no cut-off "…" (the column is wider). A faint box shows on hover and a ring while you type; "no cost" is in red.
- **Several "Sellers on walmart.com" boxes can be open at once** (owner: "allow me to open more than one please"): pressing the people icon on another Walmart listing opens its sellers too, and the first stays open. Press an icon again to close just that one. The reads run one after the other.
- **The Pricing drop-downs open with a short animation** (owner: "Add like an animation when you click on the dropdown, make it look nicer"): All ▾ and the ⋯ menu drop in and fade, their lines follow one after another, and the ▾ turns over. Softer corners. Off where the computer asks for less motion.

## v1.32.207 highlights

- **Clicking into Cost or Shipping in a Pricing pop-up looks clean** (owner: "It looks so ugly when I click in on it"): no green frame or heavy underline, just a thin rounded ring, like the listing lines' boxes. Light and dark.
- **The live walmart.com page opens as the desktop site** (owner: "the phone/mobile version keeps making me do robot or human, i think desktop would be better"), with more room: the listings take up to 900px and the page gets the rest.
- **Walmart lines say "Winning"** in a green pill where "Losing on price" sits, in place of the green dot, and a losing line has no red edge (owner: "i would rather see winning and remove the red highlight").
- **No more "last sold" price** on eBay and Temu (owner: "I don't want it autofilling based on the last sold price"): a listing Linnworks holds no price for stays empty.
- **Cost is typed right in the Pricing table** (owner: "allow me to change the cost on the pricing column"): click it, type, Enter. It saves for every computer, like the pop-up's Cost (not Linnworks). A row with no cost shows "no cost" with a red underline.
- **A saved list shows its items in the list's own order** (owner: "I want it to be organized in that specific view").
- Tried: preview screenshots light and dark at 1220 and 1920 wide, the list order. Not yet tried: walmart.com in the pane, on the owner's screen.

## v1.32.206 highlights

- **Walmart listings not linked to a Linnworks SKU now show in Pricing** (owner picked "Show them as rows, tagged Not linked" after his December Incentive list matched 176 of 241 SKUs). Each gets its own row with a yellow **Not linked** tag: price, Buy Box, min, max and commission as usual, no cost or stock (the pop-up's Item box says to link it under Stock › Actions › Mappings). A saved list now finds them too.
- Tried: preview screenshots of an unlinked row and its pop-up; e2e suite. Not yet tried: on the owner's real Walmart data.

## v1.32.205 highlights

- **Fix: the Walmart spark in a Pricing pop-up no longer closes the app** (owner: "when I press the walmart logo for the channel sku, why does it shut down the program"). The phone view was switched on before the walmart.com pane had ever loaded a page, and Electron crashes on that. The phone view now waits until the page is in.
- Tried: the crash reproduced in a bare Electron app (setting the phone view on a view with no page = SIGSEGV), and the fixed order (load, then phone view, attached or not) runs clean. Not yet tried: on the owner's computer against walmart.com.

## v1.32.204 highlights

- **The Pricing top on one line** (owner on the old top: "so crowded"; look 1 of `variants/pricing-topbar/`).
  - **All ▾ is a drop-down of item sets**: All items, New, Open box, Used, Scrap (owner: "include used, open box, scrap"), then your imported lists (e.g. Incentive) and named filters, then **New list…** and **Custom filter…** (the Includes / Does not include rules). Picking a set narrows the rows, and Winning and Losing count only that set (owner: "The winning and losing will also reflect"). Check Buy Box checks only what is shown, as before.
  - The **Filter** button and its suggestion chips are gone (owner: "remove this").
  - **Refresh, History and Settings** sit in one ⋯ menu (owner: "these can all be like one button or dropdown"). History opens the price log with a "‹ Prices" link back.
  - Right-click a list or a named filter in the drop-down to change or delete it.
- Tried: preview screenshots light and dark, picking a list, the ⋯ menu, History and back, Custom filter. Not yet tried: on the owner's screen.

## v1.32.203 highlights

- **The Pricing pop-up, stacked and actionable** (owner: "Make something organized and something actionable", "I need to be able to see all the marketplace prices stacked, that way it's easier to change price"; look P of `variants/pricing-popup-actions/`).
  - **To fix** at the top, always folded to one line ("always have this compressed"): a Walmart listing losing on price (Set min to the Buy Box), a max above the approved commission-break price from the imported break file (Set max to it), eBay or Temu Profit under the lowest margin (Set price). Each button, and Do all, only fills the box in; Review → Send still sends.
  - **Item box**: Cost, Shipping and Stock in a small box with an "Item" title band (owner picked box model 2).
  - **One box per marketplace** with its logo: Walmart's spark, eBay's own wordmark, Temu's app icon.
  - **Lines**: a green dot for Winning, a red edge on a losing line, **CB** beside a commission on a break (a commission typed under the normal rate with a max set is a break, the max its approved price), "!" beside a max over the approved break price, Profit amber under the lowest margin. The commission's way back to the default shows on hover.
  - **eBay and Temu "Suggested"**: the price that makes Walmart's average Profit (owner: "Walmart is the pricing I use to follow for eBay and Temu"), shown beside the price; a click fills it in. The Walmart band shows that average.
  - **Live walmart.com page** on the right: the spark beside a Walmart listing opens its walmart.com page in a pane beside the pop-up, always as a phone shows it (owner: "it should always be on the phone view"). It is the app's own walmart.com view (walmart.com refuses iframes), with back, forward, reload and open in your browser.
  - The charts are left out for now (owner: "remove this container for now"); the pop-up may scroll ("Its okay if its scrollable").
- Also in this version: the pop-ups' Geist type, mono SKUs, upper-case grey column names and pill tags (owner: "The excel design does not look similar to the software").
- Tried: preview screenshots light and dark, the fixes and Suggested chips filling the boxes. Not yet tried: the live walmart.com pane in the real app (this cloud can't reach walmart.com), on the owner's screen.

## v1.32.202 highlights

- **Pricing finds every Walmart listing Linnworks links** (owner on X610-128GB-BLACK: "Something is wrong here"; it read "not listed" on Walmart while Linnworks links 2 Walmart listings, S9+ FE BLACK 128GB and X610-128GB-BLACK-INTL-VER). The tab now also reads Linnworks' Walmart catalog. A linked listing that Walmart's Pricing Insights left out is asked for by its SKU, and if Walmart still has nothing it shows with the repricer's min and max and "No Buy Box".
- **eBay and Temu show the last sale when Linnworks has no price** (same SKU: "no price" on both). The last paid sale on that marketplace stands in, in grey italics, with "last sold Dec 10" under it in the pop-up. Typing a price still sends it as before.
- Mockups only: terminal looks for the pop-up in `variants/pricing-popup-terminal/` (T1-T3 own colours, S1-S2 in the app's colours), waiting on the owner's pick.
- Tried: e2e suite with two new checks. Not yet tried: a live read on the owner's data (this session can't reach Linnworks or Walmart).

## v1.32.201 highlights

- **Today's jobs is gone again** (owner: "remove the todays job thing its stupid for now"). The Overview opens on What to buy as it did before v1.32.199. Ticks already saved in `jobs-<STATION>.jsonl` in returns-sync are left alone, and nothing reads them now. The mock-up stays in `src/renderer/variants/staff-jobs.html`.
- Tried: e2e suite. Not yet tried: on a PC.

## v1.32.200 highlights

- **The sellers box says where the read is** (owner on "Reading walmart.com…": "I dont like how this reads"; he picked C of `variants/pricing-sellers-loading.html`). While it reads, the box shows one line that moves on with the real read: Finding the item on Walmart, Opening the Walmart page, Reading the Buy Box, Opening Compare all sellers, Checking Walmart's all-sellers page (only when needed), Reading N sellers. A thin bar under it fills as it goes. `wmsellers.readSellers` reports each step and `pricing:sellersStep` carries it to the page.
- **The pop-ups get room back** (owner on v1.32.197: "This is way too small", "like no space at all"). Rows, boxes and type are larger again (row padding, 14px SKUs and inputs, 17px title), while 4 Walmart listings + eBay + Temu + the charts still fit a 1280×820 window (714px).
- **The Pricing pop-ups look like Excel** (owner: "I don't like the design at all", "make it look like excel", then "much better tbh"; X of `variants/pricing-popup-revamp/`). Same layout and fields. Every value sits in its own cell with thin grid lines, each marketplace has a grey header row, numbers are right-aligned, and the cell being typed in gets a green frame. The sellers drop-down opens as a small sheet under its row, the Buy Box seller shaded green and ours blue. Works in light and dark.
- **The pop-up's header is one slim line** (owner: "i dont like how large the header is"). SKU, "Every marketplace · Check Buy Box", then Cost, Shipping and Stock with their names beside the values, a small picture and the ×. It went from about 100px to about 52px tall.
- **The Pricing page's top is two short lines** (owner: "I hate how the top part takes up so much space", "It so large"). All / Winning / Losing and the filter chips share one line. The yellow "Reading 12 weeks of sales" banner is now a small "Reading sales…" with a spinner at the end of that line. Walmart warnings still show as a note, now slimmer.
- Tried: e2e suite, preview screenshots, a preview run with the steps played in (the slim header and the Excel look are CSS only, checked in preview, light and dark). Not yet tried: a live read on walmart.com.

## v1.32.199 highlights

- **Today's jobs, the day's work for staff in one place** (owner: "I am trying to organize day to day jobs that I can give to an employee", "is there a way we can put these thing in like an overview thing? That way everything is presented to him?"; he picked A of `src/renderer/variants/staff-jobs.html`). The Overview now opens on a Today's jobs screen with one line per job, its count, a tick box and an Open button that unfolds the job's list right there:
  - **Scan returns** (daily): every return scanned today on any computer, with who scanned it.
  - **Win back the Buy Box** (daily): every Walmart listing that is losing, with our price, the Buy Box and the lowest price that still keeps the margin set under Pricing settings. "Can match" lines can be lowered. "Ask Imran" lines would go under the margin. Click one for its Pricing pop-up.
  - **Check slow stock** (Mondays): SKUs with 10 or more on hand (warehouse plus WFS) and over 12 weeks of stock at the last 30 days' pace.
  - **List missing items** (Mondays): SKUs in the warehouse that are missing on Walmart, eBay or Temu.
  A tick says who did it and when ("Done by RETURNS-ROOM-PC, 11:20 AM"). Every computer sees it through the returns-sync folder (`jobs-<STATION>.jsonl`). Daily jobs start fresh each day. A Mondays job stays open until someone ticks it that week. The menu shows how many jobs are left. Buy Box, slow stock and missing listings use the Pricing tab's own read, so they need Pricing switched on for that computer.
- Tried: e2e suite, and the screen in the page preview with sample data. Not yet tried: on live data on a PC.

## v1.32.197 highlights

- **Pricing pop-ups fit on one screen, no scrolling** (owner: "Can we reduce the scale of the pop up it is so large", "I dont want to have to scroll"). Cost, shipping and stock moved into the pop-up's header. Each marketplace's name now sits in its column-name row instead of a band of its own. Each listing is one line: the Winning / Losing tag sits beside the SKU, the profit % beside the profit, and the eBay / Temu listing number beside the SKU. The commission's reset or break note sits beside the box. The charts are shorter, and the Done bar is gone (× and Esc close it). A product with 4 Walmart listings, eBay, Temu and the charts went from 1005px tall to about 600px. It only scrolls while a sellers list is open.
- **The sellers list finds every listing's item number** (owner on v1.32.196: "Still giving me errors", "No Walmart item number for this listing yet" on X230-128GB-GRAY-GLOBAL). Walmart's Pricing Insights doesn't carry it. The app now keeps it from Walmart's own Item report (its Item ID column, else the item page link), the report it already asks for every 12 hours for the repricer map. A map made before this is asked for again shortly after start, and Walmart takes 15 to 45 minutes to make it. Until it arrives, the sellers list says so instead of "No Walmart item number". The catalog fallback no longer waits on an hour stamped by older versions.
- **Filters offer every condition** (owner: "Why is the filter only with open box and new? add the rest of the conditions"). A rule can now pick New, Open box, Used or Scrap (by the SKU's OPEN-BOX- / USED- / SCRAP- prefix), or On a commission break. The one-click chips under the tabs stay Open box, New and On a commission break.
- **Filtering no longer replays the rows' animation** (owner: "whenever I press filter it reloads the page. I only want it to reload with the animation if i switch tabs"). The rows fade in when you come to Pricing and when you switch All / Winning / Losing. A filter, a search or a typed price redraws them in place.
- Tried: e2e suite, preview screenshots in light and dark at 1280×820. Not yet tried: on his Mac, or a live Item report.

## v1.32.196 highlights

- **Customers page** (owner: "a CRM with some customers and what they have purchased with us before"). A new page in the menu, laid out like an inbox (owner picked O1 of `variants/crm-beta.html`): customers down the left, newest order first, each with its channel and a tag; click one for their email, phone and address at the top, a pencil to edit and "+ Tag", then their orders (date, item, quantity, price and how many are in stock now) and notes. **+ New** makes a customer by hand, with tags such as Wholesaler. **Large orders make a customer by themselves** (owner: "whenever it sees a large order, it will automatically make a new customer"): any order of 5 or more units (Settings › General › Pages) adds its buyer with the name, email, phone and address Linnworks holds, tagged Large order, with a dot in the list for two weeks. Three sample customers come with it. Customers are shared between the computers through the returns-sync folder. Tick: Settings › General › Pages › Customers.
- Tried: e2e suite (customers saved, tags kept, newer copy wins, delete). Not yet tried: on live Linnworks data (whether Linnworks' order search finds a customer's past orders by email or name).

## v1.32.195 highlights

- **Sellers for every Walmart listing, even without an item number from Pricing Insights** (owner: "Not reading some of these"; X230-128GB-GRAY-1 said "No Walmart item number for this listing yet"). Walmart's API reads prices by SKU, but the sellers list is read from the walmart.com page, whose address is the item number. When Pricing Insights doesn't give one, the app now looks it up from the SKU: the commission-break file's Item ID, listings sent from the old Walmart tab, Walmart's item list, the Walmart listing Linnworks downloaded, and last Walmart's search by the listing's barcode. A WPID (letters and digits) is no longer taken for an item number.
- Tried: e2e suite. Not yet tried: on live Walmart and Linnworks data (the cloud session can't reach walmart.com).

## v1.32.194 highlights

- **Who sells a Walmart listing, read the way Walmart Listing Browser reads it** (owner: "when checking the buy box, I want you to carefully read the Walmart Lisitng Brwoser repo"; v1.32.188's card showed only the Buy Box seller). The people icon now loads the listing in a window that is never shown but draws itself (so walmart.com renders its sellers link), opens Compare all sellers and reads every seller with price, shipping, condition and WFS, and reads Walmart's all-sellers page when the panel can't be read or the listing claims one seller. The page scripts are that app's own (`src/main/wmsellers.js`). The Buy Box is the seller the page's buy box names. You is your store name, now under Pricing settings (HotDeals unless changed; several names split by commas), no longer a price match.
- **Smaller pricing pop-ups** (owner: "the scale of the pop up is way to large"): narrower, with smaller type, tighter boxes and shorter charts.
- Tried: in the preview. Not yet tried: reading walmart.com (this cloud session can't reach it), on a Windows PC.

## v1.32.193 highlights

- **Loading animation on the Pricing tab** (owner: "can we add a loading animation to make it cool"; he picked B of `src/renderer/variants/pricing-loading.html`). While the tab reads for the first time, Linnworks, eBay, Temu and Walmart sit in a row under the column names; each circle spins while the app reads that one and turns into a green tick when it's done, with a line under them saying what is being read. When all four are in, the rows fade in. The ticks follow the real reads (`pricing:progress` from `buildPricingList`), not a timer.
- Tried: in the page preview with the four reads faked. Not yet tried: on real Linnworks and Walmart data.

## v1.32.192 highlights

- **WFS units by SKU in four plain columns** (owner: "It has to be as simple as reconcile tab. Shipped - Sold - Returned - Other (meaning lost, cases to open up)"). Recovery › WFS › Units by SKU now shows only **Shipped** (what Walmart took in: units you sent plus customer returns, as Walmart's Received counts both), **Sold** (less any the carrier brought back undelivered), **Returned** (sent back to you at your request) and **Other** (lost, damaged or thrown away, less any found; red when it is a case to open, grey and negative when Walmart found more than it lost). Hover a number for its parts. SKUs with nothing in any column are left out.
- **All reports** is the default: every imported WFS report added up, oldest first (the owner said "Sure" to this; a single report covers only its own days). One that overlaps another is left out and named under the table, and so are days no report covers. Pick one report from the same menu as before.
- **Channel SKUs instead of GTINs** (owner: "I dont want to see the GTINS, can we put the channel SKU instead"). The reader now takes Walmart's "Vendor (Seller) SKU", "Undelivered" and September's "Fulfillment Center ID, State" columns, which it used to drop (so September's warehouses ran together). Reports imported before this are read again from their saved copy in Walmart Reports when it is the same file, so nothing needs re-importing.
- Tried: the owner's Sep, Oct and Nov 1–10 reports (3 reports, Sep 1 – Nov 10: 4,012 shipped, 2,784 sold, 149 returned; 5 SKUs with units to open a case on), Recovery's checks and the app's full self-test. Not yet tried: in the app on a PC.

## v1.32.191 highlights

- **Full SKUs in Recovery › Reconcile on a smaller screen** (owner, on a MacBook: "I can't see the SKUS, is there a sliding bar for smaller screens"). The other columns have set widths, so on a laptop the Item column was squeezed down to "S2…". Item now always keeps room for a full SKU, and when the window is too narrow the table slides sideways inside its box (two-finger swipe on a trackpad, Shift + wheel on a mouse) instead. Tried: the Walmart paid table at a MacBook's width in the preview. Not yet tried: on the MacBook.

## v1.32.190 highlights

- **The pricing pop-ups open and close smoothly** (owner: "I want to make the pop up smoother when clicking on the listing for each marketplace"; picked A of `variants/pricing-popup-motion.html`: "A is good"). A pop-up fades in and lifts a few pixels in a fifth of a second, and fades out when closed (×, Done, Escape or a click outside). While sales are still loading, the two chart boxes show a soft grey placeholder instead of "Reading sales…", and the charts fade in once when they arrive, so the pop-up no longer jumps. Computers set to reduce motion get no animation.
- Tried: in the preview. Not yet tried: on a Windows PC.

## v1.32.188 highlights

- **See who you are losing to on Walmart** (owner: "I want to be able to use that same function for Walmart to see what I am losing to. Maybe a small icon"). A small people icon sits beside each Walmart listing's Buy Box in the pricing pop-ups. Click it and a card opens under the listing with every seller walmart.com shows, cheapest first: the Buy Box holder, you, how far over the Buy Box you are, and each seller's shipping. The page is read out of sight, one listing at a time and only on a click, the same read as the old Walmart tab's product view; the card shows when it was read ("Just put the read at time, the rest doesn't matter"). An answer under ten minutes old is shown again without a new read. You are the seller named Digital World Shop, else the offer at your listing's price.
- **The pricing pop-ups in boxes** (owner, from Walmart Listing Browser's side panel: "I like the way the boxed structure looks"; picked K1 of `variants/pricing-boxed.html` with eBay and Temu stacked, and D1 of `variants/pricing-boxed-sellers.html` without its "Losing by" line). An Item box (cost, shipping, stock), then Walmart, eBay and Temu each in its own box with a grey title band, then the two charts as boxes. The eBay and Temu pop-ups (from the grid's eBay and Temu cells) are boxed the same way: Item, then that marketplace, then the charts.
- **Suggested filters you can remove** (owner: "I want to have the option remove some of these, in addition, I want their to be suggestions on the basic filters (open box, new, etc)"). Beside Filters and your named filters, Open box, New and On a commission break sit as dashed one-click suggestions with their counts; click one to filter by it, click again or its × to turn it off. The × on a suggestion that is off removes it (Filters › Show the removed suggestions again brings them back), and the × on a named filter deletes it. Kept per computer.
- Tried: in the preview with sample listings and a sample sellers answer, light and dark. Not yet tried: reading walmart.com from the Pricing tab on the real account.

## v1.32.187 highlights

- **Filters on the Pricing tab, as rules you can name** (owner: "filtering for open box, maybe we have an incetnives list … that I need buy box information for"; then picked B of `variants/pricing-filter-logic.html`: "Includes / Do not include", "I can name the filter as well"). A Filters button opens a pop-up of rules, each Includes or Does not include plus Open box, New, On a commission break or one of your lists; every rule must hold. Give it a name and it stays as a chip beside the button (right-click to change or delete it). + New list takes a name and SKUs (Linnworks or Walmart, pasted one per line) or Load from a spreadsheet, which reads Walmart's commission-break status file as it is (its Walmart SKUs, rejected rows left out) and adds its breaks to the break list too. Check Buy Box then checks only what the filter leaves. Lists and named filters are kept on each computer.
- **Stock in the pricing pop-ups** (owner: "I can also see the stock and what we have"): beside Cost and Shipping, what is in the warehouse plus the units at Walmart's warehouse (WFS).
- **Month by month in the pricing pop-ups** (owner, on the weekly sales line: "it seems unncessary tbh, maybe if we include month of month sales and the price changes", "price and cost changes, you can see the costs from the software"; picked G2 of `variants/pricing-graph-looks.html`). Two small charts replace the line. Left: units sold in each of the last four months, with the change on the month before (this month against the month before by the same day). Right: the average price we sold at each month, our cost as a dashed line from the software's own cost history, and a circle for every cost change and every price change sent from the Pricing tab; hover a circle for what moved. Moves Walmart's repricer makes on its own are not in it.
- Tried: in the preview with sample listings. Not yet tried: on the real account.

## v1.32.186 highlights

- **Fast sellers on What to buy carry our own Hot tag instead of the 🔥 emoji** (owner: "for windows the picture for the flame is ugly, can you make your own"; picked D of `variants/flame-icon.html`): a small drawn flame and "Hot" in a soft orange tag, the same shape as the Dropship tag, so it looks the same on Windows and Mac and in dark mode. Tried: the What to buy table in light and dark. Not yet tried: on a Windows PC.

## v1.32.185 highlights

- **A new start-up animation** (owner: "I want to change the animation of the software at loadup"; picked A, "A is good"): a thin navy outline draws the logo's tile, the tile fills, the letters come up and the orange dot lands once. Then a hairline under DWS Stock fills slowly in place of the sliding bar. It follows Light and Dark like before.
- Tried: filmed the real start-up page in light and dark, frame by frame. Not yet tried: the installed app on a Windows PC.

## v1.32.184 highlights

- **Long Recovery tabs no longer lag** (owner: "The computer gets very laggy with all the refunds, is there a way we can reduce the lag?", then "same with all there resolved"): a Reconcile tab with more than 200 rows (All refunds had 2,064, Resolved 1,039) now draws only the rows on screen and a few dozen either side, adding the next ones as you scroll. The look, the row numbers, the scrollbar, sorting, filters and search are unchanged. On a slowed-down test copy with 2,064 rows, opening All refunds went from about 5 s to 0.4 s, a refresh from 6 s to 0.1 s, and scrolling stopped stuttering. Reconcile is also no longer redrawn behind the other Recovery screens, and a burst of files from other computers reloads Recovery once instead of once per file.

## v1.32.183 highlights

- **All refunds now holds every refund of a period** (owner: "So there are 164 refund, am I looking at this correctly?" when All refunds showed 98): the refunds that were already back in the Returns log when the period was imported never joined the tracker, so they were missing. They now show as Came back, and a period's All refunds count matches its Refunds number on Import.

## v1.32.182 highlights

- **The update line in the left menu no longer disappears while up to date** (owner: "What hapened to the update button"): it shows this computer's version in grey with a refresh mark, and pressing it checks for a newer one, as the footer chip did. When a new version is out it turns navy, "Update to vX", as before.

## v1.32.181 highlights

- **Reconcile has an All refunds tab** (owner: "have a new tab next to marked call All Refunds"), after Resolved: every refund once, the ones that came back through the Returns log included, with a Status column (Not received, WFS pending, Walmart paid, Came back, Received, Never shipped, Loss) that filters like the other columns. Click a period's name on Import first and it shows where that whole period's refunds went.
- **Marked is now called Resolved** (owner: "ok call it resolved") and is back to only the refunds closed out by hand (Received, Never shipped, Loss); the returns that came back through the log moved to All refunds.

## v1.32.180 highlights

- **The update button sits at the foot of the left menu, above Settings** (owner, with a screenshot and an arrow: "Can we make the update button by putting it here please"). It moves there while Settings › General › Appearance › Menu on the left side is ticked, as a menu line like Settings (owner picked look A of three): an up arrow and "Update to vX" in navy, "Updating · 42%" while it downloads, "Restart to vX" once it is ready, and nothing while up to date. Its menu opens above it; with the top menu it stays in the footer beside History.
- **The Recovery search box moves to the right end of Reconcile's tab row** (owner, pointing at it on a screenshot: "put the search bar here no?"), as just a line underneath ("i dont like the bubble look"); the header spot looked odd with the left menu.
- **Marked shows every refund that was dealt with** (owner: "Why can't you make everything in the marked tab"): returns that came back through the Returns log are listed there too, as Came back, beside Received, Never shipped and Loss. **Clicking a period's name on Import** now shows only that period's refunds on every Reconcile tab, with a "Period:" chip; Open today still shows only the ones still open.
- **Reconcile's Not received and WFS pending tabs no longer jump** when you switch between them (owner: "Everytime I click between these 2 it always shifts a lot"): the columns keep fixed widths and the tab names keep their width when picked. The same goes for Profit's By SKU / By period / Statement / Expenses tabs and WFS Inventory's tabs, and Recovery keeps room for its scrollbar so a short list and a long one sit in the same place.

## v1.32.179 highlights

- **Recovery › Import: click a period's Open today count to see only those** (owner: "I just want it to filter which ones are still open"). Reconcile opens with that period's refunds still open, across Not received and WFS pending, and a "Still open: <period>" chip in the filter bar. Its × or Clear all shows every period again.
- **Recovery has a search box** in its header, beside the screen names (owner: "is it possible to have a search bar in the recovery tab"; look A of four). Typing on Import goes to Reconcile. It finds a PO, SKU, item, reason or case ID across every tab, and the tab counts show where the hits are. Esc clears it. It works on top of the Still open filter.

## v1.32.178 highlights

- **Recovery marks reach every computer in full** (owner: "why is it that on my home computer, these are not updated?"): a desktop that first read another computer's marks on an older version kept them without the fields that version did not know, such as "received", and never took them again because the time on them was the same. The home PC showed 627 marks made on the MacBook on Oct 12 as not received. A mark with the same time is now taken again when it says more, so the next start reads them in right.
- **Settings › Returns says when sync is off** instead of hiding the shared-folder panel.

## v1.32.177 highlights

- **Walmart pop-up names each listing by its whole SKU** (owner, on a listing that read just "1"): the box used to cut the item's SKU off the front of the listing SKU.
- **A loss reads −$0.89**, not $-0.89, everywhere on the Pricing tab.
- **Check Buy Box for some items only** (owner: "I want to have a buy box check for certain items, not everything"): search, or pick Winning or Losing, and the button reads "Check N shown" and asks Walmart for just those listings. Each Walmart pop-up has its own Check Buy Box link.
- **Walmart's request limit** (owner's screenshot: "Walmart stopped part-way"): the read now waits for Walmart's refill, up to a minute, twice, before it gives up, and the listings it still missed show the last full read instead of going blank. The note says how many.
- **eBay and Temu cells say "loading" or "no price"** instead of "$ —": loading while the price is read from Linnworks, no price when Linnworks has none for that listing.
- **Walmart pop-up as one line per listing** (owner picked T3 of `variants/pricing-wm-split2.html`, "but I want the buy box to be a column itself"): column names once (Listing, Buy Box, Min, Max, Commission, Profit), each listing one line with the repricer on the left and commission and profit shaded on the right; cost and shipping sit in the top bar.
- **Click a SKU for every marketplace at once** (owner: "when I press on the SKU itself, I can see all the prices across all the marketplaces"): one pop-up with cost and shipping at the top, the Walmart listings (Buy Box, min, max), eBay (price, ads) and Temu (base price), each with its commission and profit in the same columns, and the sales of all three.
- **Filters on the Pricing tab** (owner: "filtering for open box, maybe we have an incetnives list … that I need buy box information for"): a row of chips under All / Winning / Losing: Open box, New, On a commission break, then your own lists. + New list takes a name and SKUs (Linnworks or Walmart, pasted one per line) or Load from a spreadsheet, which reads Walmart's commission-break status file as it is (its Walmart SKUs, rejected rows left out) and adds its breaks to the break list too. Right-click a list to change or delete it. Picked filters stack, and Check Buy Box then checks only what they leave. Lists are kept on each computer.
- **Left menu: the page's name opens and closes its list too** while you are on that page (owner: "when I click on the header, I also want it collpase"), not just the arrow.
- **Pop-ups in the look you picked** (owner: "I like how this looks", "Can we make this look better?"): the Walmart and every-marketplace pop-ups use the app's own font throughout, plain-case column names and thin lines between listings instead of boxes; in the every-marketplace pop-up each marketplace's name sits in its own column-name row.
- Tried: the pop-up in the preview with sample listings. Not yet tried: on the real account.

## v1.32.176 highlights

- **HubX tab: HubX's stock and a search bar** (owner: "for hubx inventory, I just want to see the stock, that is all", "and the search bar"). One read-only list of everything HubX has in stock: item and MPN, condition, packaging and warranty, units, price, and where it ships from with the lead time. Most units first. The search matches every word anywhere in the name, MPN, part number or maker, and answers as you type. Refresh reads HubX again; otherwise a read is kept for 30 minutes. Nothing is ordered from HubX.
- **Interactive** (owner: "make it more interactive maybe? Make it look cooler"). Click Item, Units or Price to sort (again to flip). Click a row to open everything HubX lists on the item (owner: "I would like to see more information regarding the product"): the price breaks (with what you save at the top break) and a Copy MPN button, then a plain spec sheet of maker, MPN, HubX part and item number, condition, box, warranty, ships from, lead time, min and max order, units, every other attribute HubX sends on that item, and HubX's notes on it. The read keeps all of those now, so the first read after this update starts afresh. The search lights up the words it matched. Units are just the number (a bar beside them was tried and removed: owner "the units can just be as it is"), a price with breaks shows "from $x" under it, and HubX's own Price Drop / Just Launched flags show beside the name. While the tab is open it reads HubX again every 30 minutes; a bar along the top of the card and a spinning refresh icon show a read in progress.
- **Plainer look** (owner: "i dont like the bold characters", "Make the refersh button jsut the icon"). No bold numbers or capitals: title, Sandbox, search, count, read time and a round refresh icon sit on one line; column names are plain words; condition is a small coloured dot and the words; flags are soft tags.
- **Turning it on:** tick HubX under Settings › General › Pages on this station, and put the HubX client ID and secret under Settings › HubX (encrypted like the other keys). Leave Live unticked until HubX turns on live access; until then the tab reads their sandbox and says Sandbox.
- **Tried, and not yet tried.** The tab and search were checked in a browser copy of the app with real items from HubX's sandbox; the sign-in and paging were tried against the sandbox from a browser; the app's own checks pass. Not yet tried: the tab reading HubX inside the app on a Windows PC.

## v1.32.175 highlights

- **The Pricing tab has its own tick, on by default** (owner: "Yeah just make it pricing i don't get it"). Settings › General › Pages on this station says **Pricing** where it said Walmart, and it is ticked unless someone unticks it, so the tab shows after the update without touching Settings. It still needs Stock and Profit in Recovery.
- **Pricing reads like a spreadsheet** (owner: "Can we make it look like an excel sheet where everything is kind of divded evenly"). One line per SKU, ruled cells and even columns: the columns picture, SKU, Cost, Walmart, eBay, Temu (owner: "Remove the ship column as well"; shipping stays in the pop-ups). Walmart reads the average of its listing prices, just for view (owner: "I dont like this from, remove it" then "give the average of both prices"), the Winning / N losing tag and "2 listings ›" on one line; eBay and Temu show the price to type into and "1 listing ›". Profit stays in the pop-ups.
- **Product pictures** (owner: "Where are the product images?"): each SKU's Linnworks picture leads its line and heads its pop-ups.
- **eBay and Temu prices show** (they were blank): the eBay and Temu feeds carry no price, so the tab reads each item's Linnworks channel price (that channel's row, else its default row, else the retail price) in the background, a few a second, and keeps them six hours. The grid fills in as they arrive.
- **eBay and Temu pop-up: price minus costs = profit** (owner picked look C of `variants/pricing-popup-looks.html`, "but the price number is so huge"): Price is the first line of the list, in the right-hand column above the amounts it loses (owner: "why don't you put the price here"), then Commission, Ads (eBay), Shipping (with where it comes from) and Cost, each with the dollars it takes off, down to Profit and its margin.
- **Tidier top** (owner picked look A of `variants/pricing-header-looks.html`): one line with the search, a blue Check Buy Box with the Walmart spark, and small refresh and settings icons; the filters sit under it as underlined tabs, with the last check time on the right.
- **Prices look clickable** (owner picked look 3 of `variants/pricing-cell-looks.html`): every price you can click is blue with a dotted line under it, like a link; Walmart's cell ends in "N listings ›".
- **Check Buy Box** (owner: "a button where it will check the buy box of all the items to see if we are losing or not"): a button at the top of Pricing, beside Settings, reads Walmart's Pricing Insights again for every listing, without touching Linnworks, lays the new Buy Box, price and min / max over the rows, says "Checked 7:02 PM · 12 losing" and turns on the Losing filter. The filters are just All, Winning and Losing (owner: "just make 3 filters"). Walmart's API gives the Buy Box price, not who holds it.
- **Walmart pop-up redone** (owner picked look P of `variants/pricing-wm-calm.html`, "Still looks super crowded" before it): Cost and Shipping once at the top, then a slim box per listing with its status, Buy Box and profit on one line and Min, Max and Commission underneath, then the weekly sales line. "Match Buy Box" is a plain link under Min (owner didn't like the blue button). Win rate, Our price, On hand, Sold 30 days and Lowest price are gone from it.
- **Walmart max is editable** (owner picked "Unlock max, warn over the cap"): max goes out with Review in the same repricer feed as min, and turns amber with "over the $x break cap" when it goes above a running commission break's price cap, because Walmart drops the lower commission above it. History shows Walmart min and Walmart max lines.
- **Floor column gone** from the Walmart pop-up (owner: "i dont need that remove it pls"); a Buy Box under your minimum margin now reads "Losing, under your margin".
- **Weekly sales as a line** (owner picked A of `variants/pricing-chart-looks.html`): 12 weeks as a smooth shaded line in every Pricing pop-up, the best week and this week labelled, the last 4 weeks marked off.
- **Shipping per channel from the last 10 orders** (owner: "based on the last 10 orders for a channel SKU, to put the average shipping price there? If the item has not been sold at all, just put the defualt shipping price"). Each pop-up's Shipping is the average label cost of that SKU's last 10 orders on that marketplace, else the default; a note beside it says which. A typed shipping still wins.
- **Tried, and not yet tried.** The app's checks pass, and the grid was clicked through in a browser copy of the app with sample numbers. Not yet tried: on a station with real Linnworks prices.
## v1.32.174 highlights

- **Overview › What to buy, neater** (owner picked B of five mockups: "B looks good, make the download as excel a button"). Buy now, Buy next, Then and Slow sellers are tabs above one list, each with its SKU count; the list shows the group's total under it. The red header bar and the bold numbers are gone.
- **Download Excel** is a button beside the tabs. It saves the whole buy list, as before.
- **Slow sellers** is its own tab: SKUs that are out of stock but sell under 5 a week (Settings › Stock), kept off the main lists. Hover it for that line.
- **🔥 on SKUs selling quickly** (owner: "based on how many we have and how many sold within a week"): the last 7 days sold at least 5, and at least as many as are left, so what's left would go within a week. Hover the fire for the two numbers.
- **Tried, and not yet tried.** The tabs, the button and the Slow sellers tab and the fire were tried in a browser copy of the app with sample data. Not yet tried: the real app with a real buy list.

## v1.32.173 highlights

- **Stock keeps your place** (owner: "whenever I paste a SKU in the stock tab and then i switch, it always resets it and it doesnt save where I left off"). Go to another page and back, and the Stock search box still holds what you typed or pasted, the chip you had on (Low stock, WFS, a saved view) is still on, and the sheet is scrolled where you left it. A click from another page (an Overview SKU, a Returns reminder) still opens Stock on that SKU, from the top.
- The sort still goes back to highest stock first on each visit, as asked on 2026-11-12.
- **Tried, and not yet tried.** Typing a search, scrolling, switching to Orders and back, and an Overview click-through were tried in the app's own check run (three new checks; all 651 checks pass). Not yet tried: the real app with live Linnworks stock.

## v1.32.169 highlights

- **Change a cost on Recovery › Profit** (owner: "I am able to insert a cost, but not change it"). A Unit cost already set is now a button like "no cost set": click it, the cost is in the box ready to type over, Enter saves, Escape leaves it. The profit and margin work out again at once.
- Changing a Linnworks SKU's cost also moves the cost of any Walmart listing under it that had a cost of its own, since Profit reads a listing's own cost first and the old figure would otherwise stay.
- A cost set or changed on Profit now leaves a COST line in the SKU's Stock history (from → to), as the Stock page's Cost column does.
- **Tried, and not yet tried.** Clicking a set cost, the box starting at that cost, and the save carrying the listings were tried in a browser copy of the app. Not yet tried: the real app with real Profit data.

## v1.32.168 highlights

- **You open and close the left menu's lists yourself** (owner: "is it possible to not make it collapsible?", "I want to be able to expand each tab on the left side but I dont want it to autocollapse all the time"). Each page with screens has an arrow: press it to show or hide that page's screens. Going to another page no longer folds the one you left, and going to a page opens its list. Each computer remembers which lists are open.
- **New Window** (owner: "I want to be able to right click and make a certain tab its own app", "just New Window", "I should be able to x it out"). Right-click a page or a screen in the menu, on the left or on top, and pick New Window. It opens in a window of its own on the right half of the screen, and the main window moves to the left half; a second one steps down from the first. The new window shows only that page, with no menu, keeps up with the main window as things change, and closes with its own X; when the last one closes, the main window goes back to its old size. Recovery still asks for its PIN there. The marketplace panes beside Orders and Returns stay in the main window.
- **Tried, and not yet tried.** The end-to-end suite passes (649 checks, 2 new: a New Window opens on its page with no menu and hears live updates, and closing it leaves the main window). The right-click menu and a New Window page were checked in a browser copy of the app. Not yet tried: on a Windows PC, or with two monitors.

## v1.32.167 highlights

- **Pricing replaces the Walmart tab** (owner: "Ok lets push as is", from mockup B of `variants/pricing-tab-options.html`). One row per Linnworks SKU with cost, shipping, and the Walmart, eBay and Temu price beside each other. Chips pick out Losing Walmart Buy Box, eBay or Temu below Walmart, and No cost.
- **Walmart opens in a pop-up** (redone in v1.32.175): a slim line with Cost and Shipping (both editable), On hand, Sold 30 days and Lowest price, then one row per listing with status, Buy Box, win rate, our price, commission (typed, else the commission break while it runs and the price is under its cap, else the default), min, max and profit at the Buy Box. "Min → $x" moves the min to the Buy Box price on the strategy the listing is already on.
- **eBay and Temu open in a stacked pop-up**: price, commission, shipping and cost, the profit, and 12 weeks of sales as bars.
- **Nothing goes out without Review.** Review lists every change; Send puts the Walmart mins in one repricer feed and the eBay / Temu prices through Linnworks (`Inventory/UpdateInventoryItemPrices`). Dry run sends nothing. History lists every change sent.
- **Settings** in the tab: Walmart commission for phones / tablets / other, the commission-break list (Walmart's status file), eBay commission and ads, Temu, default shipping, and the lowest margin for the floor. Shipping per SKU is the median label cost over 60 days when a SKU has 3 or more labels.
- The tab follows the Profit tick (Settings › General › Pages on this station), like Recovery's Profit.
- **Tried, and not yet tried.** The tab and its pop-ups were clicked through in a browser copy of the app with sample numbers; the app's own checks pass. Not yet tried: real Walmart, eBay and Temu data, and a real send.

## v1.32.166 highlights

- **Room above the pages with the left menu** (owner: "I feel like there is not breathing room at the top", "for all the tabs", "recovery tab is fine"). Ship, Stock, Walmart, Returns and Shelf no longer start against the top edge of the window; their first line now sits at the same height as Recovery's heading. Orders, Overview and Recovery already had that room and are unchanged. With the menu on top nothing changes.
- **Tried, and not yet tried.** Every page was checked in a browser copy of the app, light and dark. Not yet tried: on a Windows PC.

## v1.32.165 highlights

- **Stock is one line in the left menu** (owner: "I dont want this, these are unncessary"). Stock levels, Mappings, WFS Shipments, Bulk import and Export no longer list under it; they stay under Actions on the Stock page, as before.
- **The left menu moves smoothly** (owner: "I dont like how when you press in between tabs, it jumps too much"). A page's screens slide open and the last page's slide shut, the arrow turns, and the highlight fades across, each in about a fifth of a second.
- **Tried, and not yet tried.** The left menu was clicked through in a browser copy of the app. Not yet tried: on a Windows PC.

## v1.32.164 highlights

- **The menu can sit on the left** (owner: "I like how C looks, but I want to make this as an option, like a box tick"). Settings › General › Appearance has **Menu on the left side**. Ticked, the tabs leave the top and run down the left, each page with its screens under it (Orders: Open orders, History; Stock: Stock levels, Mappings, WFS Shipments, Bulk import, Export; Returns: Returns log, Shelf; Recovery: Import, Reconcile, WFS Inventory, Profit; Overview and Walmart likewise). Only the open page unfolds. The page's own row of sub-tabs goes, since the menu has them, and "captured today" and Settings move into the menu. Like Light / Dark, it applies on the tick, without Save, and each computer keeps its own choice. Unticked (the default), nothing changes.
- **Same doors as before.** A screen in the menu presses the page's own tab or sub-tab, so the Recovery PIN, the Profit tick and every page's loading work as they do from the top.
- **Tried, and not yet tried.** Every page and screen was clicked through from the left menu in a browser copy of the app, in light and dark. Not yet tried: the menu on a Windows PC, with the Returns marketplace pane beside it.

## v1.32.163 highlights

- **Reference #2 fills in on every order again** (owner: "I want reference 2 to always autofill to the SKU - (units sold)"). On an order the Orders list already had items for, a Walmart order among them, the drawer filled Reference #2 and then emptied it, so it read "Optional". It now stays filled.
- **The SKU line reads the way the packer says it:** `X230-128GB-GRAY - 1 UNIT` (`- 2 UNITS` for more), each SKU with its own count. Several SKUs are written tighter on the one line, `X133-64GB-1 UNIT, X135-64GB-2 UNITS`. A UPS label prints one Reference #2 line of 35 characters (Reference #1 is the order number), so a list that still does not fit names the SKUs that fit and how many more there are: `X230-128GB-GRAY-1 UNIT +1 MORE`. Typing over it still wins. Labels bought through Walmart do not carry Reference #2: the app's Walmart label request has no reference field.
- **Tried, and not yet tried.** The end-to-end suite passes (642 checks, 1 new, 3 changed). The new check opens the drawer on a Walmart order whose items the Orders list already has, and Reference #2 stays filled. Not yet tried: a real label printed with the new wording.

## v1.32.162 highlights

- **History shows where each parcel is** (owner: "rework how the history page looks, where you can track how each of these orders are being delivered"). Under each tracking number there is now a small five-step bar and a word: Label made, Picked up · Fri, On the way · Sat, Out for delivery, Late · now Fri, the carrier's problem (such as an address problem), or ✓ Delivered Tue. Hover over it for UPS's own words, the last scan's town and when it was checked. Only UPS for now: UPS numbers are read from UPS's Track API with the first UPS account under Settings › Shipping. FedEx and USPS lines show the number alone until those carriers are connected.
- **Checked without slowing anything.** Answers are kept in `tracking-status.json` in the data folder. A parcel is checked again only after two hours, never once delivered, and not after 30 days, one at a time, and each answer appears as it lands.
- **History looks like the regular Orders list** (owner: "I want it to look the same as the regular order page, nothing new"). One line per order, no line under the order number (processed or not, the marketplace and the capture time are on the coloured number's tooltip), a note shows as the same chip, and the pencil edits it. No more day breaks (owner: "if we say last 7 days, you don't have the break it down in terms of the day").
- **The globe is gone from Orders** (owner: "we don't need the split screen order thing anymore because we are using the API"). The marketplace browser no longer opens beside the Orders list. Returns and Overview keep theirs.
- **Tried, and not yet tried.** The end-to-end suite (639 checks, 1 new, 3 changed) passes apart from three Recovery undo checks, which fail or pass on the same unchanged Recovery code from one run to the next (they pass on their own now). History was checked in a browser copy with every delivery state. Not yet tried: real UPS answers, since this session has no UPS keys. If UPS says the app is not allowed to track, add the **Tracking** product to the UPS developer app (developer.ups.com, My Apps) for that account.

## v1.32.161 highlights

- **Stock history shows sales again** (owner: "Is there a glitch? Why don't I see sales?"). The Overview, Stock history and the exports each read 30 days of orders from Linnworks on their own. Opened together, they read side by side, ran into Linnworks' limit on how fast it answers, and Stock history sat on "reading 30 days of sales…" for minutes. Now there is one read at a time: a window that is already read answers at once, and any other waits for the read in progress and then uses what it got.
- **One SKU's sales show in seconds** (owner: "it works now but it takes time to load"). Stock history no longer waits for the 30-day read. It shows at once what the app already read (with the marketplace and PO), and when it has nothing yet, it reads that one SKU's own stock history in Linnworks, a page or two, and lists its orders by Linnworks number. When the full read lands, those lines get their marketplace and PO.
- **The read is kept between starts.** The orders read are saved in `sales-cache.json` in the data folder, so after a restart only the days since the app last ran are read, not 30 days of orders.
- **The dialog says how far it is** ("reading 30 days of sales (order 1,200 of 6,000)…"), says so plainly when Linnworks can't be read ("couldn't read sales from Linnworks: …") instead of showing nothing, and says "no sales in the last 30 days" when that is the answer.
- **No more "−0".** Out · 7 days (and In · 7 days) show a plain 0 when nothing moved.
- **Tried, and not yet tried.** The end-to-end suite (640 checks) passes, and the dialog was checked in a browser copy with a slow read, a finished read, a failed read, a read from the saved copy and a read of one SKU's history. Not yet tried: real reads from Linnworks on a PC, since this session has no Linnworks sign-in; one SKU's order lines are matched by their "Order 12345" note in Linnworks' stock history, as `npm run lw -- history` does.

## v1.32.160 highlights

- **Every SKU shows in full in the Buy labels pop-up** (owner: "I can't see the SKUS"). The Item column is wider, a long SKU goes onto a second line instead of being cut off, and an order with several items lists each one under the other. A long PO# (Temu's) is shown whole as well.
- **Save a box size for a product** (owner: "I also want to be able to save dimensions for certain products as well"). The Box dropdown on a line has **Save for** the SKU under the weight: the box, its size and the weight are kept for that item at once, and every order of it starts with them, in the pop-up and in the Ship panel, on every computer. New size now offers **Add to list** (a size for every order, as before) or **This item only** (not added to the box list). A bought label still saves its package as before.
- **The # at the top left of the Orders list ticks every order** that still needs a label (owner: "I can't click on the top left corner to select all"). It works at any time, not only once one order is ticked; the pointer over it shows the square, and a second press unticks them all.
- **Tried, and not yet tried.** The end-to-end suite (640 checks, 1 new and 1 changed) and the server checks (28) pass, and the pop-up was clicked through in a browser copy of the list. Not yet tried: the pop-up on a Windows PC.

## v1.32.159 highlights

- **No column of tick boxes on the Orders list** (owner: "I don't like the squares, remove this. Instead of that click on the number"). The list looks as it did before labels could be bought together: a number on every line.
- **An order's number is its tick box.** Press the number of an order that still needs a label and it turns into a ticked square. The other numbers that can be ticked turn into empty squares at the same moment, so more orders can be ticked. The pointer over a number shows the square it will become. The change is one short fade and nothing more (owner: "too animated, make it simpler").
- **The # in the heading ticks them all**, once one order is ticked. Before that it does nothing.
- **Back to numbers** when the last tick is taken off, with Clear, or once the labels are bought.
- **Unchanged:** which orders can be ticked (not one with tracking, a processed one, one the supplier ships, or one that already has a label; those keep their number), Shift for a run, the bar with Buy N labels, and the pop-up.
- **Tried, and not yet tried.** The end-to-end suite (639 checks, 1 new and 2 rewritten for this) and the server checks (28) pass, and the change was clicked through with a real pointer in a browser copy of the list. Not yet tried: the list on a Windows PC.

## v1.32.158 highlights

- **Buy many labels at once** (owner: "I want to make a bulk purchasing option"). On a computer where Ship is on, every order on the Orders list that still needs a label has a tick box. Tick the ones to ship (the box in the header ticks them all, Shift ticks a run) and a bar appears at the bottom with one button, **Buy N labels**.
- **One pop-up to look over.** It lists the ticked orders, one line each, with the service already picked: the cheapest that arrives by the order's deliver-by date, or the cheapest of all when none does. The footer shows how many labels and what they cost together. Nothing is bought until **Buy N labels** is pressed there.
- **Box, Service and Add-ons are a dropdown on every line** (owner: "you would click onto the column service like each line, and there would be a dropdown of options"). Box lists the saved sizes and takes a new size and the weight. Service lists every rate from Walmart and each UPS account, the ones that arrive on time above the ones that arrive late, with a filter per account. Add-ons holds the signature, Walmart's protection and the declared value. **Set all** in the Service and Add-ons headings puts one account, or the signature, on every line; a line with no rate on that account keeps its pick.
- **An item with no saved package asks once.** Its line says "Pick a box". Lines with the same item take the same box and weight, and the package is remembered for the item once its label is bought.
- **Labels are bought one after another, by the rules of Ship on one line.** USPS is never offered, the tracking lands on each order, and Process stays a separate press. A label that fails says why on its line, with Try again, and the others still go through. While it buys, the pop-up cannot be changed or closed.
- **Never a second label from here.** An order that already has a label, made on this computer or another, has no tick box. One whose label turns up while the pop-up is open is left out. A second label still takes that line's own Ship button and its confirmation.
- **All the labels print in one job.** When every label is bought the pop-up closes and the print pop-up opens for all of them.
- **The print pop-up shows every label, one at a time** (owner: "show us all the labels < > like this using the keys"). An arrow sits each side of the label, and the Left and Right keys do the same. Under the label it says which one it is and whose ("2 of 5" and the PO#), with that label's tracking and add-ons above. The button reads Print all 5 and still sends them all in one job. The same holds for Print selected under Ship › Labels, where a label is read the first time it is turned to. One label alone looks as it did.
- **No tick box on:** an order with tracking, a processed order, an order the supplier ships (DS), and the History view. A tick stays only on a line that is on screen, so what is ticked is always what is seen.
- **In the window as it first opens (860 wide)** the pop-up drops the Item column and shows the item under its PO#.
- **Esc closes the open dropdown, never the whole pop-up with it.** Found while trying the pop-up by hand in a browser: the third dropdown closed with Esc took the pop-up, and every choice made in it, along. Esc is now taken on the key press. With no dropdown open, Esc closes the pop-up as before, except while labels are being bought.
- **Tried, and not yet tried.** The end-to-end suite (638 checks, 23 of them new) and the server checks (28) pass. The new checks drive the real pop-up in the app against stand-in carriers: ticking, the first pick (a Walmart order whose cheaper services arrive late goes to the cheapest one that is on time), every dropdown, Set all, a new box size shared by two lines with the same item, a purchase where UPS refuses one order and the others still go, Try again, five labels sent to print as one job, an order that already has a label, and the 860-wide window. Not yet tried: a real purchase (no label was bought from Walmart or UPS in building this), the pop-up on a Windows PC, and several labels on the real label printer in one job.

## v1.32.157 highlights

- **The Pricing tab is gone** (owner: "I dont want to have it in there anymore"). The tab, its page, the two price-history popups and its tick under Settings › General › Pages on this station are removed, with everything that only existed for it: the per-channel price grid, changing eBay and Temu prices from the app, the price-change history and Revert, the variation groups, and the per-listing sales tally kept as orders came in. The app no longer writes a channel price to Linnworks from anywhere.
- **Pricing inside the Walmart tab stays.** Repricer strategies and the items losing the Buy Box are a different screen and are untouched.
- **Recovery's Profit still finds the Linnworks SKU behind a Walmart listing.** That lookup was read out of the table the Pricing page saved. It now has a small file of its own (`channel-map.json`, `src/main/channelmap.js`), built from the same Linnworks links: after every link scan, shortly after a listing is linked or unlinked under Stock › Actions › Mappings, and when it is over an hour old. Until its first build on a computer, the last table the Pricing page saved stands in, so no listing loses its cost on update day. The ⚠ on an unlinked listing now points to Stock › Actions › Mappings. The break-even under Walmart › Pricing uses the same lookup.
- **Two rules changed in that lookup.** A listing SKU that exists on two marketplaces and is linked to different items now follows its Walmart link; before, whichever product was read last won. And a SKU that had been grouped under a product on the Pricing page was missing from the lookup; it is in it now.
- **The office server drops its Pricing section** (Sales, Price changes, Price groups) and the Pricing permission on logins. Records of those kinds already in a server's database stay in the file and are no longer shown. A login that carried the permission still opens and saves.
- **Nothing is deleted from the Drive folder or from any computer.** `chansales-`, `pricechanges-` and `pricegroups-` files stay in returns-sync and are no longer written or read; the server's Check lists them as left over from a removed feature. A station's saved Pricing tick is ignored.
- **Stock history says when a missed Walmart order was really placed** (owner: "show the original order date"). A sale the app added because Linnworks never imported it is listed on the day it was added, which can be weeks after the customer ordered. Its line now carries a blue tag after the order number, "ordered Nov 10"; hovering the tag gives both dates and times. The date column and the order of the list are unchanged. The date is the order's received date in Linnworks, which the app sets to Walmart's order date, so the orders added on Dec 6 show it too. Other sales look as before. The tag is in the one-SKU popup and in History › Stock.
- **Also removed:** the Pricing page's 12 design mockups in `src/renderer/variants`, and the Pricing tab from the tab bars drawn in the other mockups.
- **Tried, and not yet tried.** On the live Linnworks account the new lookup came out the same as the old one: 421 listings, no differences. The end-to-end suite (615 checks) and the server checks (28) pass. For the "ordered" tag, the app's own sales read was run against the live account: all 109 lines added on Dec 6 come back with their Walmart order date (19 ordered in October, 60 in November, 30 in December). Not yet tried: the update on a Windows PC that had the Pricing tab ticked, and the tag on a PC against live Linnworks (it was drawn in the test window from the same data).

## v1.32.156 highlights

- **Walmart orders Linnworks missed are added on their own** (owner: "Is there a work around so we don't have any gaps in orders not being in linnworks and inventory being wrong"). A label bought on Walmart Seller Center marks the order shipped on Walmart at once. Linnworks takes a Walmart order in 30 to 45 minutes after it was placed, and an order that is already shipped by then is never imported: no order in Linnworks, no stock taken off, and Walmart keeps selling a unit that has left the building. Between Oct 21 and Dec 4 that was 207 of 4,545 shipped orders, 204 of them labelled within 45 minutes of the order. Now one computer checks Walmart every 15 minutes. An order that shipped more than an hour ago and is nowhere in Linnworks is added there, given its tracking number and processed, so the stock comes off. Nobody has to change where they buy labels.
- **Switch it on at one computer only**: Settings › Linnworks › Sync › **Add Walmart orders Linnworks missed**. Pick a computer that stays on, with the Walmart keys set (Settings › Shipping). It is off until ticked. It covers orders placed from the moment it is ticked; anything older is left alone, so the orders missed before this release are a separate list for the owner to approve.
- **A list written for the packing bench** (owner: "This is too complicated for my employee"). The Orders header gets a button where the check is on or has caught something, on every computer that shares the Drive folder. A red count on it is the orders that wait for a person. The list opens on those only: one card each, with the SKU, what went wrong, what to do in one sentence, and two buttons, **Try again** and **Skip** (leave the order out; nothing is written). When there are none it reads "Nothing needs a look." Everything the check handled on its own is folded under **No action needed**: one line per order with the stock before and after, and a click on a line shows its PO#, when it was ordered and labelled, and the Linnworks order number.
- **A SKU Linnworks shows at none no longer stops an order.** That was the most common reason an order needed a person (18 of the 226 units missed since Oct 21). Linnworks showing 0 while a unit shipped means the count was already short, and a shelf count typed in afterwards followed by "Try again" would have taken the unit off twice. Now the order is added all the same: the units Linnworks never counted are put in and the order takes them straight out, so the sale is on record and the count ends at zero, never below (a count already below zero is left where it was). The open order holds those units for the seconds in between, so nothing more can sell. Linnworks' stock history and the app's show the pair, labelled with the PO#. The line in the list reads "Added · stock stays 0" and says the shelf is worth a count.
- **It does not guess.** An order is added only when the open orders at every location and the processed-order search (by PO# and by customer order number) both hold nothing, and a search for an order Linnworks does hold has just found it. A listing with no stock item behind it, or an order with no US ship-to, puts the order under **Needs a look**. A try that failed for a passing reason is repeated on its own after half an hour, up to three times, and only then asks for a person. An order that waited for a person and has since turned up in Linnworks (added there by hand) stops waiting on its own. An order it adds is never left open: anything short of processed takes it out again, and units it put into the count come out first. If far more orders than usual look missing, it stops and says so. With Dry run on, it only lists what it would add.
- **In Linnworks these orders read "WALMART MISSED".** Linnworks keeps the name WALMART for its own connection and refuses it from anyone else. The added orders use the Walmart listing links, count as Walmart sales everywhere in the app, and carry the PO# so returns find them. Their processed date is when they were added, usually an hour or so after the label. Nothing is sent to Walmart.
- **An order being added never shows up as a line to pack.** It is open in Linnworks for a few seconds, and the Orders list leaves it out.
- **Tried, and not yet tried.** The same code that runs in the app added 109 real orders on Dec 6: the orders missed since Oct 21 that the owner approved (122 units on 37 SKUs). Every one was processed with its tracking, each level came down by exactly the units shipped and read back the same afterwards, none was left open and none is in Linnworks twice. Orders with sales tax went in with the tax to the cent (the first one read back $37.79984 for $37.80, so the tax rate is no longer rounded), and bundle listings took the unit off the tablet's own SKU, as on a normal sale. The end-to-end suite has 41 checks for this against a made-up Walmart and a made-up Linnworks. Not yet tried on the real thing: the 15-minute check running inside the app on Windows, an order with two lines, and an order for a SKU Linnworks shows at none. Leave Dry run on for the first day if you want to see what it would add before it adds anything, and look at the list after the first real one.

## v1.32.155 highlights

- **Scrap needs the unit's serial number in Notes** (owner: "when you filter to scrap, it will require you to put a serial number in the notes"). On the Returns sheet, picking Scrap turns the Notes cell into a **Serial #** box. Enter does not save the return until a serial is in it: the box turns red and the message reads "Scrap needs a serial number in Notes — scan it or type it". New, Open box, Used and Different return keep the plain Notes cell.
- **What counts as a serial.** The first thing in Notes: 8 or more letters and numbers in one piece, at least one of them a number. A serial or an IMEI passes; "locked" does not. "SN:", "S/N", "Serial #" or "IMEI:" in front is fine. Anything typed after it is the note, for example `R58N30ABCDE account locked`. A line of 2 or more units still asks for one serial only.
- **The log shows the serial as an SN chip** in front of the note, and the search box finds the return by it. Right-click the chip to copy the serial.
- **Changing an older row to Scrap asks for the serial first** and saves the two together; Esc leaves the row as it was. Once a Scrap row has a serial, editing its note cannot take the serial away.
- **The Receive popup on Recovery follows the same rule.**
- **Scrap returns already in the log are untouched.** Those saved without a serial stay as they are and still edit freely. Nothing is flagged.
- **The condition pill takes the first click after a hand-typed SKU.** It needed two.
- **Light and dark** both, through the theme colours.
- **Not yet tried on Windows.** It ran in the app on a Linux test machine: 13 new checks in the end-to-end suite pass, and the screens were looked at in light and dark. A computer still on an older version does not ask, so update every computer that receives returns.

## v1.32.154 highlights

- **Profit can be turned off inside Recovery** (owner: "a tick in the settings where I can turn off profit within the recovery tab"). Settings › General › Pages on this station has a new tick, **Profit in Recovery**. It stays on until someone unticks it, so nothing changes on a computer nobody touches. Unticked, the Profit screen is gone from Recovery on that computer, with everything on it: the totals, By SKU, By period, Statement and Expenses. Import, Reconcile and WFS Inventory stay. Like the other page ticks, it is set per computer.
- **A computer with the tick off is not handed the numbers.** The profit figures, the statement and the Excel workbook are refused there, not just drawn out of sight. Nothing is deleted: tick it again and Profit is back with everything in it.
- **It is a tick, not a lock.** Anyone who can open Settings on that computer can tick it again, and the Settings PIN is the same PIN that opens Recovery.
- **Tried in the app** on a throwaway profile with a made-up payment period: Profit showing, the tick in Settings, unticked and saved while sitting on Profit (the screen closed and Recovery went to Import), then ticked again (Profit back with its numbers). Not tried on the office computers or against the real periods.

## v1.32.153 highlights

- **Stock history keeps the real date of a change made on another computer** (owner, of a newly set-up computer: "the history does not look correct... we did not ship anything to WFS today"). A change made on another computer was dated by the moment this computer first read it from the shared folder, not by when it happened. A computer set up that day read the whole history at once, so October's 208 units to WFS on X210-128GB-GRAY showed as shipped today, and **Out · 7 days**, **Last touched** and the Stock grid's changed-today dots followed. Now a row keeps the time written by the computer that made the change.
- **Dates already stored wrong put themselves right** on the first start after the update, from the shared folder. Every computer has some: one that is open all day was off by minutes or hours, a new one by weeks. Nothing needs doing.
- **No stock moved.** Only the dates in each computer's own copy of the history were wrong. Linnworks and the shared folder were right all along, and the repair writes to neither.
- **History reads in the order things happened**, not the order a computer read them in. On a computer set up later those differ, and two corrections to one line could have applied the wrong way round.
- **Channel mapping reloads its list, and has a Refresh button** (owner, of a Walmart listing live for days: "Linnworks is not picking up on it"). Linnworks had the listing. The screen was showing the list it read the first time it was opened, and kept it until the app was closed. Now opening the screen looks for a newer list while the old one stays up, and says how many listings are new. **Refresh** in the head reads Linnworks on the spot, and "as of 15:19" beside it says how old the list is.
- **A search that With qty is hiding says so.** A listing that was never linked has no quantity on the channel, and With qty is on at every start, so the one being searched for was hidden behind "No Walmart listing matches". The sheet now reads "1 Walmart listing matches with no quantity listed — turn off With qty to see it."
- **Stock history has a tighter look** (owner, picking from four pictures: "I like this"). Rows are shorter and striped, the action is a square tag, and the four numbers sit on a slimmer strip, so 17 lines fit on screen where 12 did. What is shown and how it works are unchanged. The every-SKU Stock history uses the same rows, and its search box and filters take the same squarer shape. A correction line now has a thin bar on its left, since the stripes took the shading it used to wear.
- **The top of Stock history stays put while the list scrolls** (owner, of the filters and the four numbers: "This should be sticky, even when scrolling"). In the one-SKU popup it already did. In the every-SKU history a short window let the whole sheet slide a little under the search box; now only the list moves there too.
- **Not yet tried in the app.** The history check ran outside it, on a copy of the shared folder's six stock history files (1,290 rows): stored the old way, every row was dated today, and one sync on this version put all 1,290 back. The mapping screen ran in a browser against a made-up list, not against Linnworks. Watch two things on the first start: on the new computer X210-128GB-GRAY should list the 208 to WFS under 10/28/2026, and Channel mapping should show "as of" a time and reload on **Refresh**. The new look ran the same way: the real popup in a browser, in dark and light, with made-up rows.

## v1.32.152 highlights

- **A start-up animation in place of the black box** (owner: "whenever I load the software, why does it have this black box? Can we replace it with an animation instead"). The black box was never a screen of its own. The window was put up before anything was drawn, small and blank, then maximized at once, and it sat there while the database and the shared folder loaded. Now a small window opens first with the DWS logo and a sliding line, and the main window appears only once it is drawn.
- **It follows Light / Dark.** The start-up window draws in the theme that computer uses, and the main window's blank background matches it, so a dark screen does not open on a light flash.
- **The logo stays still** (owner: "Don't make the orange dot pulse like that, unnecessary"). Only the line moves.
- **Recovery: an old "Lost" total now subtracts what Walmart already paid** (owner: "Loss means I lost the full value, but they paid me $100"). On a $905.76 refund with $100.00 paid, that total reads $805.76 lost and $100.00 paid back, the same as the row on Reconcile. No screen shows this total today, so nothing on Reconcile or Profit changes.
- **Not yet tried on Windows.** The checks ran on a Linux test machine: a normal start, a slow start, and a dark, maximized start. Watch the first launch on a PC: the logo window should show, then the app, with no black box. Try it on one computer before updating the rest.

## v1.32.151 highlights

- **The delete button on an order line cancels the order in Linnworks too** (owner: "make the delete button cancel it on linnworks too. Before deleting, give a warning as well"). Until now the trash icon only removed the line on that computer, and the importer put it back within five minutes while Linnworks still held the order as open. Now the order is cancelled in Linnworks first, and the line goes once Linnworks no longer lists it. The other computers drop their line for it at their next order refresh (within five minutes), unless someone there already put tracking or a note on it.
- **A warning comes first**, kept to the question with the PO# in it, one small line and two buttons (owner, of the first version: "make this simpler looking please", then picked B of `src/renderer/variants/order-delete.html`). The trash opens *Cancel order PO-…?*, and the line under it says the order is cancelled in Linnworks too and can't be undone. **Keep** holds the focus, so Enter cancels nothing. A line with a live label also says to void the label first.
- **It does not cancel on Walmart, eBay or Temu, and it does not refund the customer.** Cancel there as before. Linnworks is told to cancel with no refund amount.
- **When there is nothing to cancel, the warning says so** and only the line goes: the order is no longer open in Linnworks, it sits at WFS FULFILLED (Walmart ships and cancels those itself), Linnworks could not be reached, Dry run is on, or the computer is capture-only.
- **If Linnworks refuses** (a locked order, for one) or still lists the order afterwards, the line stays and the popup says why. A split order's line cancels only its own part.
- **Not yet tried on a real order.** The checks ran against a stand-in for Linnworks. Watch the first real one: after *Cancel order*, the order should be gone from Linnworks' Open Orders.

## v1.32.150 highlights

- **Dark mode** (owner: "a dark mode for the software, just like how Claude has a light and system mode... a switch in the settings"). Settings › General › **Appearance** has **Light / Dark / System**. It applies on the click, with no Save, and each computer keeps its own choice. System follows the computer's own light or dark setting. Every station stays on Light until someone picks otherwise.
- **Checked in dark so far:** Overview, Orders, Stock, Walmart, Returns and Settings, on demo data. Pricing, Recovery, Ship, Wholesale, Cost and History use the same colour rules but have not been looked at yet, so a badge or highlight there may need a touch-up. The phone page has no dark mode, and the docked Walmart/eBay browser keeps those sites' own colours.
- **For later changes:** colours in `styles.css` go through tokens, and `theme.css` gives each shade its light and dark value. Light mode's colours are unchanged.

## v1.32.149 highlights

- **The Channel SKUs popup says when a listing isn't syncing** (owner: X135-64GB-GRAY-LTE on Walmart showed Listed 0 while the live listing held 100 — Linnworks had Ignore Sync ticked on that mapping and had never pushed to it once). The Listed column now carries an amber **sync off** pill on a row whose mapping has Ignore Sync ticked, so a bare 0 can't hide it again.
- **WFS listings never wear the pill.** On them "off" is correct — Walmart holds the stock — and the sign-off that dropped the sync column (design B, 2026-10-30) did so because it only read as a false warning there. The popup tells the two apart by Walmart's own fulfillment inventory, from the same cached read the stock counts use (`src/main/wfscount.js`).

## v1.32.148 highlights

- **Signature required, on any label** (owner: "how does declared value and signature work?"). The Ship drawer on an order and the Ship tab each have a **Signature required** tick box. It starts off on every order. On our own UPS accounts the signature goes to UPS with the rate request, so the price in the list already includes it and the row says *Signature included*. On a Walmart rate the row adds Walmart's own price for that service (*Signature $5.90*) and the price beside it is the total. A service Walmart sells no signature on (UPS Next Day Air Early) dims, says so, and cannot be picked while the box is ticked. A return label never carries one.
- **Walmart protection, up to $500** (Walmart orders only, beside the signature box). Every Ship with Walmart label is covered to $100; this buys Walmart's cover above that. Walmart sets the covered amount itself from the order, to a maximum of $500, so an $800 phone is covered to $500. The **Declared value** box is unchanged and still applies to our UPS accounts only, where any amount can be declared.
- **Walmart does not send the protection's price with its rates today**, although Seller Center shows it ($7.25 on a $799 order). Until it does, the Walmart rows stay as they are and the summary beside **Create label** reads *$14.30 + protection* for the rate picked: the protection is bought, and its charge shows in the popup afterwards. When Walmart does quote it, the row shows the price and the covered amount and adds it in.
- **The label popup says what the label carries**: *✓ Signature required · $5.90*, *✓ Walmart protection · covers $500.00 · $7.25*, taken from Walmart's answer to the purchase. If Walmart leaves an extra off, the popup says so in red and names what the label has instead; the label itself is still bought. The label's cost in the Labels list includes the extras Walmart charged, its Value column shows the covered amount, and a label bought with a signature wears a **Signature** tag there, on every computer.
- **The Ship drawer's Package box is one thing per row** (owner: "we need to organize how this looks", then picked layout B of `src/renderer/variants/ship-package.html`): Box size, Weight, Reference #1, Reference #2, Declared value, Extras, names down the left.
- **The size is one list, and a new size is added from it** (owner: "instead of making it like 3 dimensions, can you make it a drop down with the ability to add a new dimension"). **Box size** lists every saved size; its last line, **＋ Add a new size…**, opens three dimension boxes and a name. **Add** saves it to the list on that computer and picks it; a size added without a name is listed by its measurements (*9 × 5 × 3*). Cancel or Esc puts the old size back. **Remove** beside the list takes the picked size off, after asking. The list holds 40, and adding under a name already on it gives that box the new size.
- **The Ship tab shares the same list.** It still shows the three dimensions, with **Save as a box** beside a typed size and **Remove box** beside a saved one.
- **Not yet tried on a real label.** The Walmart side was checked against live rate quotes on real orders, but no label was bought. Look at the popup on the first Walmart label with protection ticked, and make the first signature label on a UPS account in Test mode (Settings › Shipping).

## v1.32.147 highlights

- **A payment period opens into its statement on the office server** (owner: "I want my boss to have access to the payments as well"). Recovery › Payment reports on the server page now shows *Payable* and *Paid to bank* for every period in the list, and a click opens the period: payable, each transfer to the bank by day, then Sales, Refunds (with who issued them), Fees and Adjustments with their totals. The figures come from the same code as DWS Stock's Recovery page (`src/main/recovery/statement.js`), so the two cannot disagree. The owner's own expenses are not taken off; they stay in the Expenses list. Periods already on the server get their totals on the first start, without being brought in again.
- **A login for looking at payments:** *View only* with **Recovery** ticked sees the Recovery tab and nothing in the other sections changes for it. Logins without it still cannot open a statement.
- **The server keeps itself up to date from the Drive folder.** While the office server runs, every two minutes it looks at the shared folder's files and reads only the kinds that changed, so a payment period imported on the work PC, a return, a label or a sale shows on the server a few minutes later without anyone pressing *Bring it in*. It only reads the folder. A record changed on the server itself is never overwritten. Settings › General › Office server says when it last looked and when it last brought something in. *Check my Drive folder* and *Bring it in* still work as before.
- Money on the server page reads with thousands separators ($34,011.04).

## v1.32.146 highlights

- **Each computer signs in to the office server** (owner: "how can I set up the other computers?"). Settings › General › **Shared server** takes the address shown on the server computer (`OFFICE-PC:8790`) and a person's own username and password, then shows who is signed in, their role, and whether the server answers. *Test* checks it on the spot; *Sign out* forgets the sign-in and keeps the address. On the server computer itself, *This computer* fills the address in.
- **The password is typed once and not kept.** The server hands back a sign-in token, stored encrypted on that computer like the Linnworks keys and never shown to the window. Switching a login off or resetting its password on the server signs that computer out, and Settings says so.
- **Nothing else changes yet.** Signed in or not, every page still shares through the Drive folder. This is the connection the pages will use, one page at a time, starting with Returns; for now it is the way to check that every computer in the office can reach the server.
- **The server's page looks like DWS Stock** (owner: "It doesnt look like the native software"). Same warm canvas, navy accent, Geist and Geist Mono, and the spreadsheet sheets with the # gutter, gridlines and mono cells; dates read MM/DD/YYYY with the time. Light only, like the app, whatever the browser's theme. The frame is the page's own (owner: "I like this structure"): the name on the left and the person on the right of one strip, the sections as a row of underlined tabs beneath. A section's lists sit in the app's switcher beside its name, and Add and Search share that row.
- **Check my Drive folder and Bring it in answer in four plain lines** (owner: "is there a way to simplify this"): how many files were read, the records by section, whether the returns match DWS Stock on this computer, and "Everything was read", or in red only the things that need a look. The full list by kind is behind *Show details*. The leftover file from the removed rooms feature is no longer listed as something missing.
- The server's second backup folder now keeps the newest 14 copies, like the folder on the computer (it kept every day's copy).

## v1.32.145 highlights

- **The server keeps a second backup outside its computer** (owner: "I want all of these"). Settings › General › Office server › **Server backup** › *Choose folder* names a second place for the server's daily copy, such as a folder Google Drive syncs, so one copy leaves the building. *Back up now* makes a copy on the spot, and the line under it says when the last one ran or what went wrong. Pick a folder only the owner can open: the copy holds every record and login.
- **A forgotten server password can be reset** from Settings › General › Office server › **Reset a server password**: pick the login, type a new password, *Set password*. It works only in DWS Stock on the server computer itself, never from a browser, signs that login out everywhere, and is written to the History. An owner can still set anyone else's password on the server page's Logins tab.
- Fixed: an empty list on the server's page showed the word "null" under it.

## v1.32.144 highlights

- **One computer in the office can be the server** (owner: "a local server on a separate computer in the office ... they all basically have their own logins", built into DWS Stock). Settings › General › **Office server** › *This computer is the server* runs one shared database inside DWS Stock on that computer: a login for each person with a role (Owner, Returns room, Stock room, View only), every record in five sections (Returns, Stock, Orders, Pricing, Recovery), and a history of every change with who made it and on which computer. It is off by default, and no computer uses it yet: every desktop still shares through the Drive folder exactly as before. Connecting the pages to it comes next, starting with Returns.
- **Check my Drive folder** reads the shared returns-sync folder and changes nothing. It reports what the folder holds by the app's own rules (newest change per record, a sale logged on several computers counted once, deletes kept), names any file it has no table for, and puts the count of returns beside what this computer shows today.
- **Bring it in** copies the folder's records into the server. The folder is only read, and pressing it again adds only what is new.
- **The server's own page.** With the server on, Settings shows the address for the other computers (`http://<this computer>:8790`). Opened in any browser on the office network it lists every section with search, one record's own history, and logins and backups for the owner; on a phone the rows become cards. Returns can be added and edited there, and a save made from an out-of-date copy is stopped and shown the other person's change instead of overwriting it.
- **A server computer stays up.** It opens DWS Stock when Windows starts, and closing the window asks first: *Keep running* only minimizes it. A full copy of the database is written once a day (the newest 14 are kept).
- Not covered yet: the server answers on the office network only (plain HTTP, never forward a router port to it), and wholesale records, the returns spreadsheet and the saved Walmart report files are not in it.

## v1.32.143 highlights

- **Every computer now knows about every label** (owner: twelve Temu orders went out twice because an order labelled on one computer still looked unshipped on the next). Each computer writes the labels it makes to the shared sync folder (`shiplabels-<COMPUTER>.jsonl`, records only, no label images) and reads the others', together with the tracking the other computers already publish with their captures. Needs Sync on (Settings › Sync) on every computer that makes labels; labels reach the others within seconds plus however long the cloud drive takes.
- **An order that already has a label says so, on any computer.** A line waiting for tracking shows a chip naming where the label is: **STOCK-ROOM label**, **IMRAN-WORK-PC tracking** (tracking typed onto the order there), or **Label made in Ship tab** as before. **Use** puts that tracking on the order and buys nothing, so the stock room can take a label made elsewhere and Process as usual.
- **A second label takes a deliberate yes.** The Ship button on an order and the Ship tab both check the shared record at the moment of buying. If the PO# already has a live ship-to-customer label or tracking, nothing is bought: the notice shows the computer, tracking, service, time and cost, the button reads **Create a second label**, and pressing it asks once more, naming the label the order already has. Return labels are never held back, a split order's parts each keep their own label, and a voided label stops counting everywhere.
- **The Ship tab warns before the label is made.** A PO# lookup lists every label the PO# already has, by computer, and flags an order Linnworks already shows as processed.
- **Labels table: every computer, and Duplicates.** With Sync on, the table lists all computers' labels with a **Computer** column; another computer's label is reprinted and voided on the computer that made it. A PO# with more than one live label wears a red **2 labels** badge, and the **Duplicates** chip filters the last 30 days down to those PO#s, across every computer and both UPS accounts.
- Not covered: labels made outside DWS Stock (ups.com), and two people labelling the same order in the same few seconds, before the drive has carried the first label across.

## v1.32.141 highlights

- **Stock opens highest stock first** (owner: "on startup, I always want stock to initially be highest stock to lowest"). The Stock tab starts sorted by In stock, largest count at the top, at launch and on every entry to the tab. This replaces natural SKU order (v1.32.135–137) as the opening order; that order is still one click away on the SKU header. A header click still sorts for the visit only, and the All view still keeps New above Open Box, Used and Scrap whatever is sorted.

## v1.32.140 highlights

- **Orders knows when the Ship tab already made the label** (owner: "you made a shipping label for this in the ship tab already, do you mean to use this?"). An order waiting for tracking whose PO# is Reference #1 on a live ship-to-customer label from the Ship tab shows **Label made in Ship tab · Use** in its Tracking cell: one press puts that tracking on the order and buys nothing. Pressing Ship anyway opens the drawer with the question at the top (service, account, tracking, time, package, cost; **Use this label** or **Reprint it**), and the buy button reads **Create a second label**. A used label becomes the line's own (Reprint / Void on the line; Void takes the tracking back off). Return labels, voided labels and labels for another PO# are never offered. Labels live on the computer that made them, so only this station's Ship-tab labels are seen.
- **A created label finishes the Ship form** (owner: "the contents of the previous label are still there"). A bar across the form says the label is created, with a clear **＋ New label** button; the old PO#, address, weight and references sit dimmed and locked under it. Scanning the next PO# (or typing the first key) starts a clean label by itself: weight, declared value and references no longer carry over. **Keep these details** unlocks the form as it stands, for a second box or the return label on the same order.

## v1.32.139 highlights

- **Marked shows the reason** (owner: "just like Not received"): Recovery › Reconcile › Marked gains the Reason column (the return reason and who issued the refund) before Mark, with the same sort and filter as on Not received. Mark keeps its chip and date; the rest of its detail shows on hover. Which rows are Marked, their order and the counts are unchanged.

## v1.32.138 highlights

- **Upload Photos takes any folder name, not only a PO#** (owner: "doesn't strictly have to be PO#, I can write anything"). On the phone, "or type a PO# or folder name…" accepts anything (spaces and words included), and every send lands in its own folder under `claim photos`: a tapped or typed PO# makes a folder named by the PO#, anything else makes a folder with that name. Files inside keep the `Name_MMDD-HHMM_n.png` naming, and a name that differs only in case reuses the existing folder. Walmart's 25 MB per-case cap still applies to PO# folders (all digits); named folders are not capped. Returns-log rows without a PO# now have the 📷 too (it opens the phone unlocked, to type a name). Loose photos from before move into their PO#'s folder on first start, and the 5-day shelf now also removes empty folders.

## v1.32.137 highlights

- **Stock opens organized every time** (owner: "still not organized"): entering the Stock tab always starts in natural SKU order. Clicking In stock still ranks by count for a look, but the order no longer sticks to the next visit.

## v1.32.136 highlights

- **Past WFS shipments can be fixed in place** (owner: "we accidently put the wrong SKU"): a pencil on each card opens its SKU, quantity and note for editing — or deletes the shipment. The warehouse moves by the per-SKU difference, so a correction never double-counts; fixes sync to both desktops and corrected cards say so. Works on API-logged Send to WFS shipments too (the log and Linnworks only, never Walmart's side).
- **The Past Shipments panel is organized** (owner pick: both sketches): By date folds the log into month bands with totals, newest open; By SKU rolls it up to one row per SKU with units, shipment count, last date and its history. A filter above both searches SKU, channel SKU, note and station.

## v1.32.135 highlights

- **The stock sheet reads in natural order** (owner pick: Option B of the stock-grouped sketches): model, then storage as a number, then color — families read as blocks and 512GB follows 256GB, not after 1TB. In the All view conditions never mix: New stacks above Open Box, then Used, then Scrap, whatever column is sorted.

## v1.32.134 highlights

- **Send to WFS goes through Walmart's whole shipping plan** (owner: "I want the same exact thing from Walmart on here"): Listing, Packing, Distribution, Shipping and Review, as in Seller Center.
- **Packing:** units, item prep (Label, Bag, Tape, Wrap), units per box, box size and weight per box. The boxes are remembered for each model and go to Walmart with the order.
- **Distribution:** "Distribute it yourself" or "Inventory Transfer Service", with Walmart's own estimate before anything is made: where self-distribution would send the units, and the ITS price per unit. The last choice is remembered.
- **Shipping:** the shipment Walmart made (ship from, ship to, units, case receiving labels), then Walmart's preferred carrier for a small parcel (one line per box), LTL or FTL (pallets, size, weight, stackable, value, pickup day and contact), or your own carrier's tracking numbers. Two or more shipments get a tab each and a Next shipment button.
- **Review:** Walmart's quote with the carrier and price. Accept and book asks once more with the price (Walmart bills the seller account), then prints the carrier labels or the bill of lading. Cancel booking works inside Walmart's window (24 hours for a parcel, 1 hour for pallets).

## v1.32.133 highlights

- **Send to WFS: listings already on WFS read On WFS** (owner: SM-X133-64GB-GREY, 429 sold at WFS, showed "Not on WFS" and offered Convert). A listing now counts as on WFS when it is in Walmart's WFS stock, has sold from WFS in the last 30 days, or was in any WFS shipment; failing all three, the app asks Walmart about that one SKU before offering to convert it.
- **Previous shipments stop at the 5 newest** (owner: "it is a lot, make a cut off"). **Show all N shipments** under them opens the rest, **Show fewer** closes them; the totals line still counts every shipment.

## v1.32.132 highlights

- **Send to WFS from the Stock page** (owner 2026-11-07; mock-up `variants/wfs-send-from-stock.html`). Every row's hover tray has Walmart's yellow spark. It opens one wide popup under the row:
  - **Left:** the item, its stock as one strip (Warehouse › Inbound › At WFS, then units sold from WFS in 30 days) and its **previous WFS shipments**, read from Walmart: date, carrier, received / sent and status (in transit, receiving, received, N short). Older shipments' listings are read in the background the first time and kept.
  - **Right, Send to WFS:** "Which Walmart listing?" lists every Walmart listing linked to the item in Linnworks (asked even when there is one), each marked **On WFS** (it is in Walmart's WFS stock) or **Not on WFS**, with its WFS count and sales.
  - **Convert to WFS** (a listing not on WFS): size, weight, battery and country of origin, plus the listing details Walmart needs (product type, condition, name, brand, image, price, UPC), pre-filled from the listing as Walmart has it and from the last conversion of the same model. It goes to Walmart as an OMNI_WFS feed (spec 5.0.20260829); a lithium-ion battery also needs its watt-hours, weight, cell count, model and a link to its safety data sheet. The popup checks every 5 seconds for a minute (Walmart often approves at once), then the app checks every 15 minutes; a row with a conversion still waiting shows a **Converting · N days** tag, and one Walmart refused shows **WFS refused** with its reason.
  - **The shipment:** units (in whole boxes), units per box, the date it should arrive, and what the warehouse and the listing's WFS count will be after. **Create shipment** asks once more, then creates the inbound order at Walmart (Create Inbound Shipment) and takes the units off the warehouse in Linnworks, logged like WFS Shipments. Walmart's answer shows each shipment it made with its warehouse, a **Box labels** button (Walmart's 4x6 receiving labels, one per box) and **Cancel this order** (cancels it at Walmart and puts the units back). The carrier is still booked in Seller Center › Shipping plans.
  - The return address on the order is the Ship tab's Return-to address, or its Ship-from (Settings › Shipping). Needs the Walmart API keys.

## v1.32.131 highlights

- **WFS counts come straight from Walmart** (owner 2026-11-05). When a SKU is linked to several Walmart listings, Linnworks' WFS count flipped between them every 15 minutes (X230-256GB-GRAY showed 21, then 0, then 21), so the WFS tab and What to buy disagreed depending on when they loaded. The app now reads Walmart's own WFS stock and adds up every listing linked to the SKU (X610-128GB-BLACK: 97 + 97 = 194). The WFS tab, What to buy, the phone stock view and the sales export all use it. SKUs with no linked WFS listing, stations without Walmart keys, and any failed Walmart read keep Linnworks' number.

## v1.32.129 highlights

- **Channel SKUs popup redesigned** (owner pick B, without icons or the account line). Click a SKU on the Stock page and its linked listings show as a table: Marketplace · Channel SKU · Price · Listed (the quantity Linnworks tells that listing), with the count of listings beside the title. The old "sync off" tag is gone: on a WFS listing sync is meant to be off, so it only read as a false warning. Clicking a channel SKU still opens the listing, right-click still copies it, and dead sync-off links still drop out in the background.

## v1.32.127 highlights

- **The Overview opens on What to buy** (owner request). The menu is now What to buy, then Sent to WFS. Needs attention left the menu, and with it the big out-of-stock / running-low / selling-fast counts row; its code stays dormant, like Sold today, in case it comes back.

## v1.32.126 highlights

- **What to buy, laid out like the Black Friday buy list** (Overview › What to buy; owner-approved mock-up `variants/ov-buylist.html`). Three ranked tables: **Buy now** (out of stock, or out within 2 weeks), **Buy next** (runs out before the sales peak starts) and **Then** (has stock, but not enough for the peak), each with # · SKU · Sold / week · Left · Buy and a total, the grand total in the footer. Sold / week is the best of the last 14, 30 and 60 days' averages (the Overview now also reads days 31–60 of sales, so a SKU that sat out of stock keeps its real pace). Buy covers the normal pace until the peak and the peak multiplier through it, less what is left (warehouse + WFS) and due in on purchase orders, rounded up to 5. No header and rows don't open: a SKU drops off the list once it is stocked enough. Brand-new SKUs only, dropship SKUs included and tagged, slower sellers behind a "Slow sellers" link. Settings › Stock: the weekly minimum (5), the peak's name, dates and multiplier (Black Friday, 11-20 to 11-30, 10×) and SKUs to leave out (A15, T220, Silver Shadow). After the peak the list falls back to the reorder target (lead + cover days). Download as Excel gives the same ranked list.

## v1.32.125 highlights

- **Shipping method by carrier** (Settings › Shipping, sync mode). Process now sets a Linnworks shipping method on the order along with the tracking number, picked per carrier (UPS / USPS / FedEx, as detected from the label). Linnworks tells Walmart and Temu the carrier from the shipping method, and Process used to keep the marketplace's own default method. So labels bought outside the marketplace (your own UPS account, or made elsewhere for Temu) were processed in Linnworks but rejected by the marketplace, and never showed as shipped there. Click Test connection to load your Linnworks shipping methods. Each one must be mapped to its carrier in Linnworks' channel shipping mapping. A carrier left on "Keep the order's method" works as before. Dry run shows which method each order would get.
- **Marketplace filters on Orders** (owner: "I can't see any filter"): on a station without the Overview page the app opened on Orders with the chip bar (and the History button) hidden until another tab was clicked. It shows from the start now.
- **History's marketplace chips work** (owner: "the filters are stuck"): picking Walmart / eBay / Temu in History snapped back to All whenever today's list didn't have that marketplace. Each chip now filters History by itself.
- **PDF saves as A4**: Ship › Labels › PDF always makes an A4 sheet, the label across the top half and the bottom half blank (as the print popup's A4). The browser's Download PDF stays 4x6.

## v1.32.117 highlights

- **Walmart strategies are ready before Pricing opens** (owner: "is there no better way of doing this?"). The app asks Walmart for its item report in the background, 30 seconds after start and then whenever the last one is 12 hours old (checked hourly), so the 15–45 minute wait happens while the app is open anyway, not while you look at Pricing. Until a new one arrives the last report is used.
- Strategy, min and max changes saved from Pricing are kept straight away, so they hold until the next report instead of snapping back to the old one.
- A report request that keeps failing for 3 hours is dropped and asked for again, instead of retrying forever behind the "asked at" note.

## v1.32.116 highlights

- **Walmart Pricing splits items by strategy** (owner: IMRAN BUY BOX showed 144 on Walmart but no items under it). Walmart's Pricing Insights doesn't say which strategy each item is on, so when it comes without one the app asks for Walmart's Item report, which does (Repricer Strategy, min / max allowed price, repricer status). Walmart takes 15–45 minutes to make it; the app checks every 4 minutes, then puts each item under its strategy with its min / max by itself, and keeps the result for 12 hours (`walmart-repricer-map.json`). The note on the page says when it was asked.
- The page past the last one is no longer requested, so a false "limit reached part-way" no longer shows.
- Walmart product view: versions laid out as Walmart does, one row per choice ("Capacity: 256GB", "Color: Navy").

## v1.32.115 highlights

- **Walmart product view: other versions and cleaner details** (owner: "why can't I see the other variants?", "the arrival time looks weird").
  - The product's other versions (colour, storage...) show as chips with their price, stock and "✓ Listed"; clicking one opens that version.
  - The big price is the Buy Box offer's own price (a page figure like $229.99 was shown beside a $209.99 Buy Box offer).
  - Walmart's bare condition code 1 reads "New" (it showed as a "1" tag); other bare codes are left out.
  - Arrival dates read "Tue, Oct 28" and only when they're real and within two months (a garbled timestamp was shown as-is).
  - The Compare all sellers page is read unless the product page says there's one seller, so more sellers show.
  - A walmart.com link on the view; the page's JSON is kept in `walmart-product-last.json` for diagnosis.

## v1.32.114 highlights

- **Walmart's request limit no longer blanks Pricing** (owner: "You have exceeded your API calls threshold"). Pricing reads every item page by page, so a large catalog plus a few Refreshes ran past Walmart's per-API limit. Every Walmart call now waits for the next refill when it's under 20 seconds away (twice at most), otherwise says when to try again. Pricing keeps the pages already read when the limit hits part-way, and when Walmart refuses outright it shows the last full answer with its age instead of an error. Opening the Pricing tab again within 15 minutes no longer asks Walmart again.

## v1.32.113 highlights

- **Click a Walmart result to see it** (owner: "press into each individual listing ... see the prices and the other sellers, but stripped down"). Walmart → List: clicking a result (anywhere but **+ List this**) opens a plain view: photo, the Buy Box price and who holds it, "You list this" with how far over the Buy Box you are, and every seller with condition, shipping and arrival, read from the product page or its Compare all sellers page out of sight. Sellers at your exact price are tagged **Your price**. **← Back to results** returns to the same spot.
- **No more "Gray" tiles in results.** A product's colour options were being read as separate results; they're skipped now.
- **Pricing doesn't fake a strategy split.** When Walmart sends each item's Buy Box but not which strategy it's on, strategies show Walmart's own item count, the false "No strategy" group is gone and a note says why. The strategy is also looked for under more field names, and Walmart's raw strategies answer is saved to `walmart-insights-last.json` for diagnosis.
- **Incentives: price before / after and 90-day sales** (owner: "I want the price before and price during, include the GMV"). Walmart-funded shows your listed price, Walmart's discounted price with the amount off, and **Last 90 days sales** added up from your Walmart orders (seller- and WFS-fulfilled, cancelled lines left out; may differ slightly from Seller Center's GMV). Reduced referral fees gets the sales column too.

## v1.32.112 highlights

- **Mapping in the stock history** (owner: "I want to be able to see when I unmapped certain things in the history"). Linking a marketplace listing to a Linnworks SKU (Stock → Channel mapping, or Map to Linnworks on the Walmart tab's Uploads) adds a blue **MAPPED** line to that SKU's stock history; unlinking one adds a purple **UNMAPPED** line. Each names the listing's SKU and its channel ("linked to WM-TABA9-64 on Walmart (Walmart US)"), with the computer and time like every other line, and moves no stock. Both have their own filter pill. Links made or removed in Linnworks itself aren't seen by the app, so only the ones made here are recorded.

## v1.32.111 highlights

- **Walmart → List draws the results itself** (owner: "strip down the look to not slow down the software, essentially just getting the information"; mockup `variants/walmart-lite-results.html`). A search runs walmart.com's own search page out of sight (one hidden window, no images) and only the results come back: item number, title, price, photo, rating and reviews, seller, sponsored, in walmart.com's order, read from the page's data block (product cards as the fallback). The tab draws them as a light grid with paging; hover a product for **+ List this**. Nothing of Walmart's runs on screen, so it doesn't lag and Walmart's redesigns don't break the layout. **Show on walmart.com** still opens the real page (and is where a robot check is passed); **Back to results** returns. A pasted item number or product link picks that item straight away.
- **Listed by you** (mockup `variants/walmart-listed-badges.html`): products you already sell carry a green badge with your SKU(s) and price, from the listings Linnworks has downloaded (their Walmart item number) plus everything sent from the tab; hovering one offers **+ List another**, and the offer panel says so too.
- **On walmart.com itself:** the + List this buttons now also appear on sponsored products (they link through a tracking address) and come back when Walmart redraws a card; Cmd/Ctrl + / − / 0 and Cmd/Ctrl + wheel zoom the page (remembered); the page scan only looks at new products, in idle time; a product already on screen is read from the view instead of a second load; hidden reads skip images.
- **Pricing showed 0 items** on the first live run: Walmart sent the strategies but no Pricing Insights rows. The rows are now looked for anywhere in the answer, then asked SKU by SKU from the catalog (Get all items); failing both, the catalog's prices show with each strategy's item count as Walmart reports it and a note. The raw first answer is kept in `walmart-insights-last.json` (user data folder) for diagnosis.

## v1.32.110 highlights

The Walmart tab is rebuilt from the approved clickable mockup (`variants/walmart-tab-clickable.html`) into four tabs: **List · Uploads · Pricing · Incentives**.

- **List: search shows walmart.com itself.** The search bar opens Walmart's own search page inside the tab (or a product, from a pasted item number or walmart.com link). Scroll it like a browser; every product carries a **+ List this** button (a product page has one big button). Picking an item reads its page once: the UPC (proven through Walmart's API, so only a UPC that leads back to that item number is used), how many sellers, who has the Buy Box at what price, the rating and the brand. Type **any SKU** for the listing; nothing is read from or written to Linnworks while listing. Condition, photo (non-New), price, quantity and ship weight, then **Add to batch**; the batch (kept across restarts) goes up with **Send** as one Walmart upload. Walmart's page runs on its own session, never the Seller Center pane's; only walmart.com opens in it.
- **Uploads: one row per listing.** Walmart's status (Processing, Accepted, Live, Turned down or Unpublished with Walmart's reasons; **Fix & resend** puts a turned-down one back in the List tab) and a Linnworks column: *Waiting for Linnworks* until Linnworks has downloaded the live listing, then **Map to Linnworks** (best-matching Linnworks items by title, or search any) with the same link call as Channel mapping. Filters: All, Needs mapping, Problems. The 15-minute check now also reads whether each accepted listing went live.
- **Pricing: repricer strategies and the items losing the Buy Box.** "23 of 146 items losing the Buy Box" up top; a card per strategy with its items and how many are losing, plus No strategy and **+ New strategy**. Picking one lists its items, losing first, with the Buy Box price and your win rate, editable min / max, a strategy picker and **why it's losing**: your min stops the repricer reaching the Buy Box (**Lower min** to the exact price), no repricer (**Add to** a strategy), or the price is already lowest and Walmart picked another seller. A **break-even warning** (cost from the Stock page's Cost column, by the Walmart SKU or the Linnworks SKU it maps to, plus Walmart's fee, editable beside the data age, default 8%) turns the fix into "Lower anyway" and reddens a min below it. Edit / create / delete strategy rules, move several items at once, and **Save to Walmart** sends strategy / min / max changes as one repricer upload and typed prices (items on no strategy) one by one. Data comes from Walmart's Pricing Insights (instant); "losing" = winning the Buy Box under 50% of the time.
- **Incentives: Seller Center's Incentives page.** Reduced referral fees (**Ready to enroll** / **Active**: price → target price, fee before → after, inventory, expiry in red when under 3 days; Enroll / Unenroll one or many, each with a confirm) and Walmart-funded discounts (Enrolled / Opted out: Opt out / Opt back in, and the all-items switch, which Walmart locks for 4 hours). Walmart applies enrollments within 4 hours.

## v1.32.109 highlights

- **`returns.csv` keeps every return.** The CSV mirror beside the daily capture files held only the newest 1000 returns, so a busy station's oldest ones quietly fell off it (the returns room logs about 30 a day). It now carries the whole log. The Stock page's "last arrived" date reads every return too, not the newest 1000. The shared `returns-log.csv` in the sync folder always had everything.

## v1.32.108 highlights

- **Returns can no longer vanish from the entry row.** Every return the returns room saved was in the shared folder and in `returns-log.csv`; the missing ones never saved at all. Scanning a PO only *loads* the order and the return saves on the next Enter; the loaded row's gutter now reads **Save** instead of a ✓, which looked like it was already saved. Pressing Esc, scanning the next PO over a loaded row, or closing / updating the app used to throw that draft away without a word. Now each one lands on a red **"N returns were NOT saved"** card above the log, with when it happened and why. **Put back** returns it to the entry row (order included) for an Enter to save; **Discard** drops it. A scan typed while a save is still running is also kept now instead of being wiped when the save finishes, and a quick double Enter can no longer save one return twice.

## v1.32.107 highlights

- **Reference #2 fills itself on the order line's Ship drawer** (owner: "so when my employee prints it, it will be easier"): it starts as the order's SKU and how many units sold, e.g. `X133-128GB-GRAY | 1 unit sold` (`| 3 units sold` for more; since v1.32.163 `X133-128GB-GRAY - 1 UNIT`). Several SKUs are listed comma-separated; UPS prints 35 characters, so a long list is cut and the count is always kept. Typing over it wins, and the field stays editable.

## v1.32.106 highlights

- **Get from Walmart** beside the UPC box on the Walmart tab (owner: "I already have the item ID, can it not find it itself?"). Walmart's catalog search never returns a UPC, so for the picked item the app asks Walmart's Get an item call by item number first (it answers for items Walmart counts as yours), then reads the UPC off the item's walmart.com page in a hidden window. Every candidate is looked up through the API and only a UPC that leads back to that exact item number is filled in, so a misread can never list the wrong product. If walmart.com shows its robot check, the message says to copy the UPC from View on Walmart → Specifications. Typing the item number into the UPC box now says so instead of "Walmart has no item with this UPC".

## v1.32.105 highlights

- **Rating and reviews on Walmart search results** (owner pick B, `variants/walmart-ratings.html`): under each result's title, five stars filled to the average, the number and the review count ("★★★★½ 4.6 · 2,341 reviews"); 1–9 reviews get a "few reviews" tag, none reads "No reviews yet". Walmart's search already returns both, so no extra calls.

## v1.32.104 highlights

- **Walmart has its own tick** under Settings › General › Pages on this station (it was riding the Stock tick, so it could not be found or switched off). It starts ticked wherever Stock is on; untick it to hide the Walmart tab on that station.

## v1.32.103 highlights

- **List on Walmart has its own Walmart tab** (owner: not tied to Stock → Unlisted). Add the SKUs you want with the box at the top (SKU, title or barcode, from the Linnworks inventory); the Unlisted view is back to how it was. **Nothing is searched for you**: the search box starts empty with the SKU's name only as a suggestion (click to fill in), Walmart is asked only when you press Search, and a UPC is checked only when you press Check or scan it. Remove a SKU with its ✕, or Clear list. **List | Uploads** switches to past uploads, each with per-SKU results.
- **Pre-Owned conditions** (the account is Pre-Owned approved): every SKU can be listed, its condition picked from the Walmart list (New, Pre-Owned: Like New / Good / Fair, Remanufactured, New with defects). Open Box defaults to Like New and Used to Good; Scrap has no default, since every Pre-Owned grade is a working unit. Pre-Owned offers carry the item photo Walmart requires (the Linnworks image, editable). v1.32.102 wrongly held these back as "needs Pre-Owned approval".
- **Edit item** (the Stock tray pencil, was Rename SKU): change the SKU, the Linnworks title, or both; each change can be undone with Ctrl+Z.

## v1.32.102 highlights

- **The Listings tab is gone** (owner: never used). The eBay lister, the Temu lister, their phone photo page, photo editor, gear dialogs and the Listings tick in Settings are removed, with the code behind them (Seller Hub CSV and Temu workbook builders, Linnworks eBay configurator publishing). Old lister settings left in a station's config are ignored; a `Documents\Capture Station\listing photos` folder is no longer used and can be deleted.
- **List on Walmart** (Stock → Unlisted, owner-approved mockup `variants/walmart-api-lister.html`), on the same Walmart API keys as Ship with Walmart (Settings › Shipping). Rows missing on Walmart get a tick box and show the name the app will search Walmart for. Tick them and press **List on Walmart**:
  1. **Find on Walmart**, one SKU at a time: Walmart's catalog searched by name (the Linnworks title, else the SKU; edit and search again, remembered per SKU), the best picks each with **View on Walmart ↗**, chips for what agrees with the SKU (model, storage, colour) and what doesn't, the closest pre-selected. Then the offer: condition (New only; Open Box / Used / Refurbished need Walmart's Pre-Owned approval), price, starting stock, shipping weight.
  2. **UPC.** Walmart's search gives out no UPCs, yet an offer must carry one: it comes from the Linnworks barcode (looked up automatically) or one scan of the box, and is checked on Walmart to prove it is the picked item. A proven UPC is saved to the Linnworks barcode.
  3. **Review**, then one upload sends every offer (offer-only setup on Walmart's existing item, under the Linnworks SKU, so Linnworks links the listing and keeps price and stock).
  4. **Send & track**: per SKU accepted / processing / not accepted with Walmart's reason and a resend. Open uploads are checked every 15 minutes, accepted SKUs get their starting stock once, and a message says when an upload finishes. Sent SKUs show "Sent to Walmart" on the Unlisted view. Past uploads: Stock → Actions → **Walmart uploads**.

## v1.32.101 highlights

- **One row per UPS service.** UPS sometimes sends a service twice (e.g. Ground plus a dearer Saturday-delivery Ground). Both rows used to get picked together. Each service now shows once, at the standard price that is actually bought, and the "less than the other account" amounts are right again.
- The Ship tab's declared-value hint reads "Optional".

## v1.32.100 highlights

- **Reference #2.** An optional second reference on UPS labels, on the Ship tab and in the Ship drawer. It prints under Ref 1. Walmart labels carry no references.
- **Marketplace on a label.** The Ship tab has a **Marketplace** dropdown (None · Walmart · eBay · Temu) with a coloured dot. A PO# lookup picks the order's own marketplace. Ship › Labels shows it as a small tag beside the reference. Labels made from an order line already know theirs.

## v1.32.99 highlights

- **Paper labels fill the top half of the sheet.** On **Letter** or **A4**, the label lies wide and enlarged across the top half of the page, with the bottom half blank, as UPS prints on plain paper. The popup preview shows it the same way. **Label 4×6** is unchanged.
- **Print selected handles any number of labels.** A big batch no longer fails to load before printing.

## v1.32.98 highlights

- **Print on A4.** The print popup offers **Label 4×6 · Letter · A4**. On paper the 4×6 label prints at true size, half an inch in from the top-left, and the preview now shows the sheet as it will print.
- **Print several labels at once.** In Ship › Labels, tick the labels (or tick all) and press **Print selected**. They print in one job, one label per page, in the order they were bought. Voided labels are skipped.

## v1.32.97 highlights

- **No declared value unless you type one.** The Ship drawer and the Ship tab no longer fill in the order total. Empty means nothing is declared, so the carrier's standard cover applies. Type an amount to declare more.
- **Walmart Test lists your carriers.** Settings › Shipping › Walmart › **Test** now shows which carriers Walmart sells labels for on your account, e.g. "Connected · Carriers: FedEx, USPS". Walmart's API offers FedEx and USPS today. If UPS appears there, its rates show in the drawer automatically.

## v1.32.96 highlights

- **Reprint and Void on the order line.** When a line's tracking came from a label made in the app, **Reprint** and **Void** sit beside the tracking number. Void appears until the order is processed, and takes the tracking back off the line.
- **Print on a label printer or paper.** After **Create label**, and on every **Reprint**, choose **Label printer · 4×6** or **Paper · 8.5×11** (the 4×6 label at true size on a letter page), and which printer. Each format remembers its own printer. The Ship tab's Print and Reprint use the same popup.

## v1.32.95 highlights

- **Download PDF in the browser.** In the browser copy of the app (Settings › General › Browser), every label in Ship › Labels has a **Download PDF** link. It is a normal browser download of the label already bought, named `return-<PO>.pdf` (or `label-<PO>.pdf`). It never buys, re-creates, voids or changes a label. The same file is also at `http://localhost:47391/labels/pdf?tracking=<tracking>` or `?po=<PO#>`, behind the same private key as the rest of the app. A missing or voided label shows an error instead of a file. The desktop's PDF and Reprint buttons are unchanged.
- **Ship drawer:** a late rate shows its delivery date in red. Nothing else changes, and it isn't greyed out.

## v1.32.94 highlights

- **Order dates in the Ship drawer.** Under the customer, an **Order** box shows **Ordered**, **Ship by** and **Deliver by**, with Deliver by highlighted. Walmart orders use Walmart's own dates; other marketplaces use Linnworks'.
- **Late rates flagged.** A rate that arrives after the Deliver by date is greyed out and tagged **Late**. The star and the first pick go to the cheapest rate that arrives in time.
- Every item shows its quantity as a small tag, **×1** included.

## v1.32.93 highlights

- **Ship opens a drawer.** **Ship** on an order line slides a drawer in from the right, over the list. It shows the customer (name, company, ship-to, phone, each copyable), every item with its photo, SKU, quantity and price, the package, and one rate list from Walmart and both UPS accounts. The cheapest rate is starred and picked. **Create label** works as before. Esc, ✕ or a click on the list closes the drawer. Sliding is its only motion.
- **Package sizes saved per item.** **Save for this item** keeps the box, weight and size. Next time that item ships, they fill in and the rates come straight up. An order with several items saves for that exact mix. Change a number and **Update saved** appears. Saved sizes reach every desktop through the shared folder.
- **Settings in six groups.** A sidebar with General, Linnworks, Shipping, Stock, Returns and Advanced, one group on screen at a time, with shorter wording. Nothing was removed.

## v1.32.92 highlights

- **The app in a browser.** Settings › Browser › **Open the app in a browser on this computer**. You get a private link (`http://localhost:47391/?k=…`) with **Copy link** and **Open**. It opens the whole app in Chrome or Edge: every tab, Recovery, Settings, live updates. It runs while the desktop app is open, and only this computer can reach it.
- The link's key becomes a browser cookie, and the address bar drops it. Other websites can't load the app, embed it or send it actions. **New link** (desktop only) makes the old link stop working.
- Desktop-only in the browser: the docked marketplace pane, and dropping files from disk.

## v1.32.91 highlights

- **Ship from the Orders line.** Every order without tracking has a **Ship** button. It opens a panel under the line with the order's ship-to, box, weight, declared value and the PO# as Reference #1, and one rate list: **Ship with Walmart** (Walmart orders, once the Walmart keys are in Settings) beside both UPS accounts. Chips filter **All · Walmart · each UPS account**; the list holds one height, so switching never moves anything. The cheapest wears a star and is picked. **Create label** puts the tracking on the line and opens a print popup; **Process** stays your press. Voiding the label (Ship tab › Labels) takes the tracking back off a line not yet processed.
- **Walmart keys** in Settings › Walmart (Seller Center › API Key Management), hidden once saved, with a Test button. The ship-from address takes an optional email.
- USPS, UPS Ground Saver (SurePost) and FedEx Ground Economy are never offered, from Walmart or UPS. No product name is sent to Walmart either.

- **Recovery opens with the Settings PIN.** No separate code; entering the PIN once unlocks Settings and Recovery for the session. With no PIN set, Recovery opens directly.
- **Saved keys stay hidden.** In Settings a saved key shows **Saved ✓ · Replace**, never the key itself (UPS Client IDs and secrets, the Linnworks secret and token). The keys no longer reach the window at all: a field left empty keeps the saved key, and Test uses it.
- Ship tab: the summary above **Create label** is gone; the cheapest rate wears a gold star.
- Orders: the search box sits right beside the icons; its match count ("3 of 71") shows inside the box. After a label: **Print** · **New label** over **Save PDF** · **Copy tracking**, all one size. Label PDFs save to Downloads.

## v1.32.90 highlights

- Ship tab: the Type buttons read plainly (**Ship to customer** / **Return to us**), with no arrows and no note beside them.
- The arrow between the address cards always points from From (left) to To (right). On a return it used to turn around and point back at the sender.

## v1.32.89 highlights

- **No product on UPS labels.** The label's description is always generic: "Merchandise", or "Merchandise return" on return labels (UPS requires a description on returns and prints it as DESC). No product name, model or SKU ever reaches UPS.
- The Ship tab's second button reads just **No PO#**.

## v1.32.88 highlights

- **New Ship tab: UPS labels on either company's account** (design `variants/ups-labels.html`). Tick **Ship (UPS labels)** under Settings › Pages, then fill in Settings › UPS labels (see *UPS setup* below).
  - **From a PO#:** paste or scan it and the Linnworks order fills in the customer's name and address and the order value (open or already-shipped orders alike).
  - **No PO#:** switch to **No PO#** for wholesale buyers, repair shops and one-offs. There's an address book (tick "Save to the address book" on a label to add one) and a "Paste a whole address" box that splits a pasted block into the fields.
  - **Ship or Return:** a return swaps the addresses and goes to the return address set in Settings, on a UPS Print Return Label (RS).
  - **Both accounts priced side by side:** every UPS service for the package, from both companies' accounts at their own negotiated prices, with arrival dates. The cheapest is marked and picked, and each rate says how much less it is than the same service on the other account.
  - **Reference and value:** the PO# is always Reference #1 on the label (free text when there's no PO#). The declared value starts at the order total (before tax) and can be changed or left blank.
  - **Box presets** (phone 8×6×4, tablet 13×10×4, 2-phone 10×8×5, or custom) and the weight in pounds.
  - **The label:** shown upright as a 4×6 preview with Print, Save PDF and Copy tracking, plus an optional "Print as soon as it's created". Pick the label printer in Settings to skip the print dialog.
  - **Labels list:** today's labels (or the last 7 / 30 days) with reference, Ship/Return, service, account, tracking, value and cost; Reprint, PDF and Void (UPS credits a voided unused label).
  - **Test mode** in Settings uses UPS's test servers: sample labels, nothing charged.


- **Export SKUs + 30-day sales** (Stock → Actions): every Linnworks SKU with its last 30 days of sales, built for deciding what to buy (and to hand to Claude for a ranked buy list). An Excel workbook with three sheets: **SKUs** (one row per item, worst first: status (Out of stock, Order now, Order soon, On order, Covered, Not selling, Dropship, Not linked), available, in orders, at WFS, on hand, due in, min, units sold over 30 / 14 / 7 days, per day, trend, days left, out-by date, suggested order (lead + cover days of pace, less on hand and due in, rounded up to 5), cost / order cost / margin on a Cost station, average price, revenue, units per channel, units sold from WFS, last sold), **Daily** (units per local day for each SKU that sold) and **About** (the window, the reorder settings and how each figure is worked out). CSV saves the sheets as three files. The sales come from the same cache as the Overview, so a station that has already loaded it exports quickly.

## v1.32.86 highlights

- **Export SKUs + 30-day sales** (Stock → Actions): every Linnworks SKU with its last 30 days of sales, built for deciding what to buy (and to hand to Claude for a ranked buy list). An Excel workbook with three sheets: **SKUs** (one row per item, worst first: status (Out of stock, Order now, Order soon, On order, Covered, Not selling, Dropship, Not linked), available, in orders, at WFS, on hand, due in, min, units sold over 30 / 14 / 7 days, per day, trend, days left, out-by date, suggested order (lead + cover days of pace, less on hand and due in, rounded up to 5), cost / order cost / margin on a Cost station, average price, revenue, units per channel, units sold from WFS, last sold), **Daily** (units per local day for each SKU that sold) and **About** (the window, the reorder settings and how each figure is worked out). CSV saves the sheets as three files. The sales come from the same cache as the Overview, so a station that has already loaded it exports quickly.

## v1.32.85 highlights

- **Sort by SKU on Profit → By SKU** (owner: "a button for sort by SKU, and then they all kind of organize based on that"). Off, the table sorts like any other (Walmart paid first, or the column you clicked) and each row stands where its numbers put it. On (navy), the rows go A→Z by SKU and each SKU's conditions sit right under it in order: X133-64GB-GRAY, OPEN-BOX-X133-64GB-GRAY, USED-X133-64GB-GRAY, SCRAP-X133-64GB-GRAY. Clicking a column header turns it off; the choice is remembered on each computer.
- **Sort by SKU is a small icon** (owner: "make the button more subtle"), the same size as the download icon beside the search, with a soft navy tint while it is on; hover names it.

## v1.32.84 highlights

- **Profit keeps a SKU's conditions stacked, each its own row** (owner: "the condition is already in the name… stacked in order"). The family row and the condition tags from v1.32.83 are gone: X133-64GB-GRAY, OPEN-BOX-X133-64GB-GRAY, USED-X133-64GB-GRAY and SCRAP-X133-64GB-GRAY are ordinary rows with their own numbers, always listed together in that order. A column sort places the group where its first row lands; the rest follow it. Conditions are still recognised by name and by the condition mappings saved on Returns.

## v1.32.83 highlights

- **Profit groups a SKU's conditions on its own** (owner: "it should automatically group"). On Profit → By SKU, X133-64GB-GRAY, OPEN-BOX-X133-64GB-GRAY and USED-X133-64GB-GRAY are one row under the base SKU, its conditions named beside it; open it for a row per condition (New, Open Box, Used, Scrap, each tagged), and each of those still opens to its Walmart listings and POs. The family row adds its conditions up: sold, refunded, Walmart paid and profit summed, avg price and commission weighted by units, margin from the totals. Unit cost is the shared cost, or the average per unit sold (~$) when the conditions cost differently; hover shows each condition's cost. A condition with no cost leaves the family's profit blank until it has one. Conditions come from the SKU's name (OPEN-BOX- / USED- / SCRAP- in front or -OPENBOX / -USED / -SCRAP at the end) and from the condition mappings saved on Returns, so a listing graded by hand joins its family too. A SKU with only one condition stays a plain row.

## v1.32.82 highlights

- **WFS Inventory, tidied** (owner: "not necessary … make the dropdown and import, remove nicer"). The explainer line under the title, the footnotes and the small captions under the column headers are gone (the Sep 1 / Sep 30 dates stay; a footnote appears only for a Received that differs from Shipped, a report with no dates or columns the app does not recognise). The report picker is now a date pill like Profit's: it opens a menu of the imported reports with **Import report…** and **Remove this report** under a line, and a small upload icon beside it imports directly.

## v1.32.81 highlights

- **A quieter import on WFS Inventory** (owner: "make the import option more subtle"). Once a report is in, the drop box gives way to a small **Import report…** button beside the report picker and Remove; a file dragged anywhere on the screen still imports, and the table card outlines while it is over it. The drop box shows only while no report has been imported.

## v1.32.80 highlights

- **The WFS inventory report is imported on WFS Inventory, not on Import** (owner: "so as to not cause any confusion"). The drop box for the Inventory Reconciliation CSV sits above the units table, Browse… picks one or several, and the report picker has a Remove beside it. Import is back to payment periods and the mark-received file only; a WFS report dropped there by mistake is still recognised by its columns and opens on WFS Inventory.

## v1.32.79 highlights

- **WFS shipments not received** (owner: "the 20-30 day not received shipment list"). WFS Inventory now has three tabs: Units by SKU, **Not received** and **Received**. Not received lists every shipment in the WFS Shipments log, from every desktop, that is not marked received, oldest first: the day it was logged, Days since (amber from 20, red from 30), its SKUs and units, the note and the desktop that logged it. **Mark received** once Seller Center shows WFS received it; Received lists those with how many days WFS took, and Undo puts one back. The tab count turns red when any shipment is 20+ days. Received marks now reach every desktop through the shared folder (`wfsrecv`), so a shipment logged on one computer can be marked on another; the WFS Shipments dialog's Pending / Check / Received badge follows the same mark.

## v1.32.78 highlights

- **WFS Inventory, a new Recovery screen** (owner: "barebones … what we shipped, what sold, anything in between"). Import Walmart's Inventory Reconciliation report (Seller Center → WFS → Reports, one month or a date range) from the new box on Import; it opens on WFS Inventory as one table, a row per SKU with the fulfillment centers added together. Columns sit under Start (on hand), Sent in (Shipped from your WFS Shipments log in the report's days, Received by WFS), Sales (Sold, Customer returns), In between (Lost, Found, Damaged, Removed, Returned to you, Moved between FCs) and Left (At WFS). Only the columns the file has are shown, as Walmart wrote them; nothing is worked out on top. A Received that differs from Shipped is shaded amber, a shipped SKU missing from the report keeps a row of its own, headers sort, a click highlights a row. Walmart publishes no column list for this file, so columns are matched by name; any it does not recognise are listed under the table and on import. Reports sync to every desktop through the shared folder and the original CSV is kept beside the payment periods.

## v1.32.77 highlights

- **The charge reads first on a refunded line.** "Walmart Shipping Label Service Charge · Refunded in a later period · …", and when a PO carries more than one fee they are joined with +, as in "WFS Return Processing Fee + WFS Returned Item Removal Fee". Refunds of sales before the first statement show their fees too. A kept sale keeps its fee after the words as before.

## v1.32.76 highlights

- **The Returns log's Notes column keeps its room.** Column widths dragged on the other columns are remembered per computer, and on one desktop they had squeezed Notes to nothing. The app now takes width back from the widest remembered columns until Notes has 140px, and forgets the remembered widths if that is still not enough.

## v1.32.75 highlights

- **Cmd+Z / Ctrl+Z on Reconcile.** Every mark (Received, Never shipped, Loss, a case, a payout, a note, Remove) first remembers the PO's marks; Cmd+Z puts the last one back, Cmd+Shift+Z or Ctrl+Y redoes it. The restore is a mark of its own, so it reaches every desktop like any other.
- **The history clock is the thin-line version (icon 1) on the Orders page and the Stock rows only.** The price-history eye on Pricing, the footer History button and the receipts panel are back as they were.

## v1.32.74 highlights

- **The Profit strip stays one row.** Its numbers and words scale with the window, so a seven-figure Goods sold fits its cell on a narrower screen instead of running into the next one.

## v1.32.72 highlights

- **A click off the rows clears the yellow highlight on Reconcile.** Click a row to highlight it as before; click anywhere else on the page and every highlight comes off. Clicks inside a row, a menu or a dialog leave it.

## v1.32.71 highlights

- **The drag bar beside the Orders list is gone.** The list is always full width; a width saved earlier is dropped.

## v1.32.70 highlights

- **Orders head, version C.** The channels are a segment pill beside the title (like Period / Month / Year on Profit), the search and the icon cluster sit on the same line, and there is no rule under the title.
- **One history icon everywhere.** The clock from the Orders head is now also the price-history control on Pricing (the eye is gone), the footer History button carries it, and the receipts panel uses the same glyph. Stock rows already used it.

## v1.32.69 highlights

- **The Orders head is one line.** Title, channel tabs, search and the icon cluster sit on the rule, the active tab's underline sits on that rule, and the table starts the card. The card head appears only in History (for the date range) or when there are failed rows to clear.
- **No sub-line under the order number.** The "Walmart · captured 15:00 · + Note" line left; a note still shows as a small chip when an order has one, and the pencil on hover adds or edits it.

## v1.32.68 highlights

- **Capture is now Orders, in the Recovery style** (owner picked design B). A head with the channels as sub-tabs (All, Walmart, eBay, Temu with their counts) and the icon cluster, then one card: "Captured today" and the search on its head, the table under it. Each order carries its channel and capture time on a sub-line; the Notes column is gone (the note rides that sub-line, "+ Note" appears on hover), and so is the "due by 5:00 PM" headline. History rows keep their processed time and station on the same sub-line.

## v1.32.67 highlights

- **An expense can run from one day to another.** Give it a To date (a month of software, a week of labels) and each period, month or year takes its share by days; the row shows the share and the full amount on hover.
- **Expenses can be edited.** Edit on the Expenses tab opens the same dialog with the entry filled in; Save changes it in place on every desktop.
- **The Walmart paid cell is one line again.** The tie-out detail (pre-tracking refunds left out, statement lines on no order kept aside) moved to the cell's hover.

## v1.32.66 highlights

- **No margin without a sale.** A SKU that sold nothing in the scope (only a label credit, or only a refund of an older sale) shows a dash for margin instead of 100%.

## v1.32.65 highlights

- **A SKU's margin is on the counted money.** A pre-tracking refund left out of profit is now left out of the SKU row's Walmart paid too, so profit and margin read off the same number (a row read 106.9% because profit added the refunds back while Walmart paid still subtracted them). The row carries a small asterisk and the hover gives Walmart's own figure.
- **A refund left out of profit is struck through.** On a PO line whose sale was before your first statement and whose unit is back or pending, the Walmart paid amount shows in grey with a line through it, and the hover says why. The figure is still Walmart's own.

## v1.32.64 highlights

- **The unmapped-listing triangle sits on the centre of the SKU text** instead of hanging below it on the By SKU rows.

## v1.32.63 highlights

- **By SKU is grouped by Linnworks SKU only.** The Linnworks / Walmart switch is gone; the Walmart listings sit under each group as before. The search reads the Linnworks SKU, the product name and every Walmart (channel) SKU.
- **An audit guide for the Profit page.** docs/recovery/PROFIT-LOGIC.md spells out every rule in plain words and three checks to run against Walmart's own numbers. The Walmart paid cell now also shows the statement lines on no order (storage, ads, adjustments) kept aside, so Walmart paid ties back to the statement's Activity.

## v1.32.62 highlights

- **A refund of a sale made before your first statement no longer drags profit down while the unit is back.** Its sale income was never counted, so the whole refund used to land on profit even with the unit back on the shelf. It is now left out of profit while the return is back in stock, pending or never shipped, and counted only once it is lost. The line says "not counted against profit" or "counted against profit", the Walmart paid cell says how much was left out, and Walmart paid itself still matches the statement to the cent.
- **A "Lost in transit" or "Lost after delivery" refund waits out its window like any other return before its cost is charged.** Reconcile still chases it from day one; only the costing waits (seller-fulfilled 45 days, WFS 135 days).

## v1.32.61 highlights

- **A renamed statement gets Walmart's own period name.** The downloaded report carries the period on its summary rows — one per week paid and one for the whole statement — plus the odd adjustment row with a window of its own; the app now takes the widest of them, so SEPT_5_-_19.csv imports as "Sep 5 – Sep 19, 2026" exactly as Walmart names it, and lands on the period already in the list. Checked against the owner's three September files: three periods, no twins, 2546 orders priced, Goods sold above Walmart paid.

## v1.32.60 highlights

- **A renamed statement replaces its period instead of doubling it** (owner dropped SEPT_5_-_19.csv and got "Sep 3 – Oct 2" and "Aug 26 – Sep 18" beside the periods they should have replaced). Walmart's downloaded file carries the period on its weekly summary rows only, so a file without Walmart's own name is now named from the span of all those rows; and a file whose weeks overlap a period already imported (60% or more of the shorter span) is that period — it asks to replace, keeps the known label, and every stray twin covering those weeks goes with it.
- **The drop zone never goes quiet** (owner: "I dropped it but nothing happened"). A stuck busy flag used to swallow later drops in silence; it now says so, lets go after two minutes, and a file dropped anywhere else on the window is caught rather than opened in it.

## v1.32.59 highlights

- **Composites work** (owner: the case listing X210-64GB-GRAY-CASE-USBC draws from X210-64GB-GRAY). The Stock page lists a composite parent again — it had vanished the moment the item became a composite — with a navy "composite" tag and a read-only count that is what its parts can cover; a count typed on it is refused ("adjust the parts instead"). A composite's sale credits its parts: the tablet's pace on Overview counts the case listing's sales, so Buy now orders tablets for both and never the composite. Was selling and the six-month store count the parts the same way.
- The Shared folder readout moved off the Import screen into Settings → Shared folder (owner: "I would prefer that we didn't have it there").
- The listing count on a Profit SKU row is a faint "×2" on the baseline, not a pill (owner: "more subtle", "not centered").

## v1.32.58 highlights

- A mark takes the yellow highlight off its row (owner: "in the marked section, it randomly highlights some rows" — a row highlighted while being worked on kept its yellow after Received, Never shipped, Loss or Paid out moved it to Marked). Undo, a case ID or a note leave the highlight alone.

## v1.32.57 highlights

- **Paid out, by hand** (owner: "Case approved, and then I write the amount I was paid out by my insurance shield or by Walmart, and if less money was paid out, there is some minor loss"). The ⋯ menu on Reconcile gains "Paid out…": the amount, who paid (Walmart, Shipping protection, UPS, FedEx, USPS, Other) and the day. The row moves to Walmart paid with that payout and "Still lost" shows the gap — refund minus what was paid — so a short payout reads as the small loss it is. A payout from Walmart is a placeholder until the next statement carries the real line, which then takes over, so nothing is counted twice; money from insurance or a carrier is outside Walmart's statements, so it is added to Profit on that PO ("Shipping protection paid $150.00" on the PO line, and under Cost of goods on the strip). An open case is marked approved by it. Change or undo from the same menu; it syncs like every other mark.

## v1.32.56 highlights

- **Was selling, on Overview** (owner: "used to sell minimum 10 units a month, now out of stock … I want like a slider"). A sixth chip beside Buy now. A slider sets the monthly minimum (5 to 200) and a switch picks "out of stock" (nothing at the warehouse or WFS) or "not selling" (no sale in 14 days). Each row says "Used to sell 412 a month · Jun – Aug · out since Sep 28 · 16 days" with a seven-month bar chart, the current month in red. Monthly pace is the best 3 of the last 6 completed months averaged, so one good month does not qualify a SKU and one bad month does not disqualify it. Those six months are read from Linnworks once, behind the Overview's normal pass, one month per walk, and kept on disk; until all six are in, the bar says how many have been read. The slider and the switch are remembered per computer; Download this list as Excel writes the rows with a column per month.

## v1.32.55 highlights

- **A Shared folder readout on Import** (owner, on a new computer: "why did it not save my previous Mark received from a file?"). Under the drop zones the app lists what the shared folder holds for Recovery — each station's periods, marks and expenses files with their line counts and last write, this computer's own in navy, an unreadable file in red — and what this desktop holds (periods, marks and how many were made here). "Re-read every file" forgets how far each file was read and takes every file from the top. With sync off it says so and points at Settings → Sync.

## v1.32.54 highlights

- The Import list's rows carry only Remove (owner: "the Reconcile and Excel things are not necessary"). Clicking the period's name still opens it on Reconcile.
- **A batch re-import replaces** (owner dropped all seven files and got "9 already in the list, left as is"). When files in a batch belong to periods already imported, the app asks once — "Replace 7 periods already in the list?" — and on Replace swaps each one in place, marks kept. Files that are not payment reports (an inventory reconciliation, say) are reported as failed and ignored.

## v1.32.53 highlights

- Profit's Linnworks SKU rows drop the "1 Walmart listing" words (owner: "compress it"); a SKU with several listings shows a small count pill instead, and the SKU cell never wraps.

## v1.32.52 highlights

- The Days left, Units, Net refund and Still lost headers are wider so the filter funnel no longer sits on the words (owner: "the filter is kind of glitching right here").

## v1.32.51 highlights

- **Column filters on Reconcile** (owner: "a clickable filter for each column"). Every header carries a small funnel — faint until hovered, navy when that column is filtered. Click it for a tick-list of the column's values with counts (a search box on long lists): PO #, Type, Item, Units, Refunded by month, Net refund / Walmart paid / Still lost by dollar band, Days left by window (passed, this week, 8–14, 15–29, 30+), Reason with an Issued by section, Mark. Picks stack across columns; a bar under the tabs shows each one as a chip with an ×, Clear all and "N of M rows". Switching tabs clears them. Clicking the header text still sorts.

## v1.32.50 highlights

- **Loss is a mark** (owner: "I need a loss section … perhaps in the marked column"). The ⋯ menu on Reconcile offers Loss beside Received and Never shipped; after a confirm the row moves to the Marked tab with a red Loss chip, the date, what Walmart already paid on it, and "cost charged on Profit". Undo from the same menu. On the Profit page the unit's cost stays charged on the row that sold it ("Refunded · Marked as loss · Oct 13 · cost charged"), it counts in "lost units costed" under Cost of goods, and the refund already sits in Walmart paid. A loss with a partial payout only counts the gap as lost.

## v1.32.49 highlights

- **Who issued the refund** (owner: "does it say who issued the refund?", design A). Reconcile's Reason cell ends with one word from the statement's own description: Customer in grey, Seller in navy, Customer Care in amber; hover for Walmart's wording. On the Statement tab the Refunds line splits by issuer — Customer returns, Seller issued, Walmart Customer Care issued — with counts and dollars; new-format imports keep the description from now on.
- The Profit page's unmapped-listing triangle stands alone; the "not in the Pricing map" words are gone (owner: "unnecessary"). Hover the triangle for the note.

## v1.32.48 highlights

- **Case flag on Reconcile** (owner: "if I open up a case, I want to be able to mark them so I can come back to it", design B). The ⋯ menu's "Case opened…" takes an optional Walmart case ID and marks the row: a navy bar on its edge, a flag beside the PO, "· case 14d" after the reason. Click the flag for the case card: when it was opened and from which station, the ID with copy, the refund and what is still lost, and the ways out — open the case on Walmart, change the ID, close the case. The mark syncs to every desktop like Received and Never shipped; the yellow click-highlight stays per computer.

## v1.32.47 highlights

- The PO# menu's Transaction page opens Seller Center's PO search (`payments/transactions?searchType=poNo&searchValue=…`) instead of the free-text search box (owner: "make the transaction searches like this"). Saved settings still on the old link move over on their own; Settings → Recovery can still change it.

## v1.32.46 highlights

- The ⋯ menu on Reconcile no longer carries Highlight row / Remove highlight (owner: "unnecessary"); a click on the row still toggles the highlight.

## v1.32.45 highlights

- **The Statement tab lists every statement** (owner: "click on a statement and just have a dropdown with all the information"). One row per imported period, newest first, with Sales, Refunds, Fees, Adjustments, Activity, Total payable and Paid to you across; click a row and it drops down to Walmart's sections, one to one. The scope pill does not apply to this tab.
- The Refunded column on By SKU keeps "232 · 83 back" on one line (owner: "it looks weird and compressed").
- Hover a PO line's situation on the Profit page and the full sentence shows (owner: "I want to hover my mouse over and read, this is too long").
- The "re-import" notes say which one period's file to bring in again; it is never everything.

## v1.32.44 highlights

- **Nothing on the screen shifts any more** (owner: "this keeps shifting", "it keeps expanding", "just make it set"). The Profit scope control is now a date pill of a set width on the left ("Sep 13 – Sep 27, 2026 ▾", "October 2026 ▾") beside a segmented Period / Month / Year / All time switch whose names never change. The Cmd+F find box is a set 440px however much you type and whatever the count says.
- **The Overview filters are a segmented control** like the page tabs (owner: "the filters look ugly"): one soft track, a white pill on the one you are on, the Buy now count in quiet grey. A clash with the "vs yesterday" chip in the Sold today card had been painting them green.
- The warning triangle on an unmapped Profit row is drawn, not typed, so it sits dead centre in its circle.

## v1.32.43 highlights

- **Marks and expenses reach every desktop even when the first write missed** (owner: a file of marks did not show up on the other computers). A station's own marks file in the shared folder is rebuilt whenever it holds fewer lines than the marks the station has — an append that failed while the folder was unreachable, or marks made before sync was on — so the other desktops pick them up on their next refresh. Same for expenses. Nothing needs re-uploading.

## v1.32.42 highlights

- **Fee wording on every PO line** (owner: "include if this is a shipping label charge"). A PO that sold or refunded and also carries a fee line now says so at the end of its situation, in Walmart's words: "… · Walmart Shipping Label Service Charge", "… · Walmart Return Shipping Charge". Periods imported before the wording existed fill in from their archived file.

## v1.32.41 highlights

- The eye now sits beside the scope pill and blurs the dashboard strip only (owner: "just the top part, not everything below"); the tables, statement and PO drop-downs stay readable.

## v1.32.40 highlights

- **Expenses on Profit** (owner: "outside shipping labels, packing stuff"). An Expenses tab lists your own costs with date, category, note, optional SKU and who entered it; **+ Add expense** opens a small form. Expenses come off profit in the period they fall in: a new Expenses cell on the strip, Profit now reads after expenses, the Statement tab gains a "Your expenses" section, and the workbook an Expenses sheet. Entries sync through the shared folder like marks; Remove takes one off every desktop.
- **Margin shading on the SKU table** (owner's ask): under 10% red, 10 to 15% yellow, 15% or better green, on the Linnworks group, its listings and the flat view alike; the column still sorts.
- **The eye** (owner's ask): a button beside the scope pill blurs the dashboard strip's numbers (just the top part, the tables stay readable) for a screen share or a visitor. Press it again to show them. Remembered per computer.

## v1.32.39 highlights

- **Statement tab on Profit** (owner: "a 1 to 1 of what I see on Walmart"). The payment statement laid out as Walmart's Payments page lays it out: Sales and Refunds by line (product price, net tax collected, other taxes, net commission, net tax withheld, Walmart funded savings), Fees and Adjustments by Walmart's own description (shipping label service charge, return shipping charge, dispute settlement, shipping protection claim…), Paid to you by day, each with its total, plus the period's total payable. This period reads the statement 1:1; Month, Year and All time add statements up. Periods imported before this version fill in from their archived file, or on re-import.

## v1.32.38 highlights

- **Highlight a row on Reconcile** (owner: "see which one I am working on" while switching to the Walmart tabs). Click anywhere on a row to turn it yellow; click again to clear. The ⋯ menu has Highlight row / Remove highlight too. Highlights stay through tab switches, sorting and restarts, per computer.

## v1.32.37 highlights

- **Walmart paid tab on Reconcile** (owner: a lost-in-transit PO with a partial payout was nowhere on Reconcile). Every PO Walmart paid something on — a shipping protection claim, a dispute, a reversal — in full or in part, with what was paid and when, the payout's kind, and a **Still lost** column for the gap. Sorted by the gap, largest first, so the ones worth a UPS claim or a case sit at the top. The ⋯ menu works there as on the other tabs.

## v1.32.36 highlights

- The ⋯ menu on Reconcile offers **Received** and **Never shipped** only; "Received before the log" is gone from the menu (owner: unnecessary with Received). Earlier marks keep working and read "Received" on the Marked tab. The file import on the Import screen still takes a list of PO numbers with an optional date.

## v1.32.35 highlights

- **Buy now by units, across every SKU** (owner: "we should buy if we have less than 30–50 units left"). The cut now scans every selling SKU, not just the attention queue: under the unit floor OR under the target days on hand, at the set pace or better. Settings › Reorder gains "Buy now when under (units)", 50 by default, and "selling at least (a day)", 1 by default. The BUY quantity brings the SKU to the larger of the floor and the target's worth of sales, less what is on hand. A SKU with no other flag shows a green Stock badge.
- The Needs attention header keeps one label whatever chip is on, so the chips no longer shift when clicked.

## v1.32.34 highlights

- **A return goes home to the period that sold the unit** (owner: "margin should be based on products sold and their COGS, not the returns"). A refund usually posts in a later statement than its sale; it now counts in the sale's period, and the two halves merge into one line per PO. A unit sold, refunded and back on the shelf reads $0 in the period it sold; a kept unit reads its real margin; a unit never back is costed where it sold. The later period no longer shows a loss for phones sold earlier. All time is unchanged. A refund whose sale predates the first imported statement stays where it posted and says so.
- **Buy now on the Overview** (owner's pick). Chips in the Needs attention header: All, Buy now, Out, Low, Fast. Buy now lists every SKU selling at least one a day with under the target days on hand, out-of-stock sellers included, soonest-out first, each with a BUY quantity: sales per day × target days − on hand at the warehouse and WFS. Red when inside the lead time, yellow otherwise. The count row gains "to buy now" and the footer downloads the list as Excel.

## v1.32.33 highlights

- **Find on page (Ctrl+F / Cmd+F) types properly again** (owner: "I can't type one letter at a time"). Chromium's own find also matched the text in the find box and kept taking the selection. Find now runs in the page itself: matches are painted with the browser's highlight API, pale for every match and amber for the current one, the box keeps its focus, and the bar's own text is never a match.

## v1.32.32 highlights

- **Received, from the ⋯ menu on Reconcile** (owner's ask). Marks the PO received today. It is a mark only: nothing is written to the Returns log and no Linnworks quantity moves. Profit treats it as back in stock. The Marked tab shows "Received · came back <date>" and can undo it. Received before the log and Never shipped stay as they were.
- **The statement's own wording on fee lines.** A PO row that is only a fee or a reversal reads with Walmart's words, such as "Walmart Return Shipping Charge" or "Customer Return Reversal", instead of a generic adjustment. Takes effect when a period is re-imported.

## v1.32.31 highlights

- **A $0 cost no longer reads as 100% margin.** A cleared cost ($0.00) counts as no cost set, so the listing shows "no cost set" and stays out of profit until a real cost is typed.
- **Clearer PO lines.** A refund row whose sale was in another period no longer says "not costed yet" or "cost charged" — those words belong to the row that sold the unit. A PO row that is only a Walmart adjustment (no units sold or refunded, a label charge or fee) reads "Walmart adjustment on this PO" instead of "Sold, kept".

## v1.32.30 highlights

- **A return of an earlier period's sale now recovers its cost** (owner: "why is my margin so low" on August). A PO's sale and its refund usually land in different payment periods, so the app held them as two rows and judged each on its own: the sale row never saw the refund, so a unit that came back, or was still pending, kept its full cost charged forever, while the refund row carried the payout hit with no relief. The standing is now judged on the whole PO across every period. The relief (back in stock, pending, never shipped) lands on the row that sold the unit, in that period, and the refund row keeps its payout hit in its own period. Each PO's line says "refund in another period" or "sold in another period" when that is the case.

## v1.32.29 highlights

- **Re-importing a period kept losing its archived file.** Replacing a period wrote the new file first and then, cleaning up the old run, deleted the period's archive — the file it had just written. The old run is now replaced before the file is archived, so the archive stays and the goods-price backfill has something to read.
- A period whose stored orders carry no goods price at all (zero on every order, not only missing) is backfilled from its archive like a pre-v1.32.13 period, and the import message says when a file itself carries no goods price.

## v1.32.28 highlights

- **Bulk import of payment reports** (owner's ask). Drop several statement CSVs on the Import screen at once, or pick several in the Browse dialog. They import one after another, oldest period first, with a running "Importing 2 of 7" line and a summary at the end. A period already in the list is skipped in a batch; drop it alone to be asked about replacing it.
- The new statement layout's goods price is read from its own column or the first price-like column on a SALE row, so a period in that layout is less likely to read "no goods price".

## v1.32.27 highlights

- **Type a cost on the Profit table** (owner: listings whose Linnworks mapping was removed when they shut down still need a cost). Click "no cost set" in the Unit cost column, type the cost, press Enter. It is saved under that SKU in the same cost store the Stock page's Cost column uses, syncs through the shared folder, and Profit recalculates at once. Same station gate as the Cost column (Settings › Pages › Cost).
- **⚠ on unmapped listings.** A Walmart listing the Pricing page does not map to a Linnworks SKU carries a yellow ⚠ beside its SKU, in both the grouped and the flat view, like Capture's unmapped-condition mark.

## v1.32.26 highlights

- **Profit grouped by Linnworks SKU** (owner: "organize it by Linnworks channel SKU"). The By SKU table now lists Linnworks SKUs from the Pricing page's channel map, with the totals of every Walmart listing under them. Open a group for its listings, open a listing for its POs. A listing the map does not know stays on its own row marked "not in the Pricing map". A pill in the tab row switches to the flat Walmart SKU view. The workbook's By SKU sheet gains a Linnworks SKU column.
- **Profit and margin count costed orders only** (owner: "why are my margins so high"). Payout from a listing with no cost set used to land in Profit as if it were pure margin ($170,664 of it in one period). It is now left out and reported in the No cost set cell; the margin is profit over the payout of costed orders. The By period tab and workbook follow the same rule.

## v1.32.25 highlights

- **Goods price found in every archive folder.** A period imported before sync moved the archive folder (or on a computer whose Documents folder holds the file) showed "price not in this period yet" because the backfill looked in one folder only. It now checks the current folder, the Documents folder and the shared folder, and looks again on every refresh, so turning sync on or copying a statement in fills the price without a restart. A period still without a file says so on the strip and the By period tab: re-import it on the Import screen.

## v1.32.24 highlights

- **Pending returns are not costed yet** (owner: "if a return is pending, why would you deduct from the profit just yet?"). A refunded unit inside its window (45 days seller, Walmart's 90 days or the 135-day filing window for WFS, a case open, or parked) keeps its cost out of Cost of goods and shows in a new **At risk** cell instead. It is costed the day the window closes with no case, when it is marked lost or written off, or when Walmart pays instead. Back in stock and Never shipped work as before. Each PO's line in the SKU drop-down says which it is.
- **Goods sold, avg price and commission count priced orders only.** Periods imported before the price columns existed, with no archive on hand, used to drag goods sold down while their payout counted in full (September read Walmart paid $903k against $545k goods sold). The strip now says "N of M orders priced, re-import the rest" and the By period tab marks those periods.
- The two Profit charts are gone (owner: "not even necessary").

## v1.32.23 highlights

- **Units sorts least to greatest** on the first click (owner's ask); a second click flips it. Money and Days left keep their own first directions.

## v1.32.22 highlights

- **Every Reconcile header sorts** (owner: "clickable column headers, not buttons"). Click PO #, Type, Item, Units, Refunded, Net refund, Days left or Reason to sort; click again to flip. Untouched, Not received and WFS pending run soonest-to-file first, so the red and amber rows sit at the top; the Marked tab runs newest refund first. Switching tabs resets the sort.

## v1.32.21 highlights

- **Days left on Reconcile** (owner: "timers for each of the not received"). A column after Net refund counts the days left in each PO's window: 45 days from the refund for seller returns, 135 for WFS, 90 for WFS pending. The cell shades like Excel conditional formatting: white with 30 or more days, paler to darker yellow under 30, red at 0, and the number keeps counting into the negatives once the window has passed. Hover the cell for which window it is.
- The checkbox column and its selection bar are gone from Reconcile (owner: the file import does the bulk work). The ⋯ on a row still offers **Received before the log** and **Never shipped**, and the Import screen still takes a file of PO numbers.

## v1.32.20 highlights

- **Two marks on Reconcile** (owner: returns that came back before the software existed, and refunds on orders that never shipped). The ⋯ on a row offers **Received before the log** and **Never shipped**; a checkbox column with a selection bar marks many at once (shift-click for a range, the header box for the whole tab). A **Marked** tab shows every marked PO with which station set it and when, and undoes it. Received before the log takes the PO off Not received and recovers its cost in Profit, like a logged return would; Never shipped takes it off and charges no cost, since nothing left the warehouse. The Returns sheet is never touched. Marks live in the app's database and the shared folder's mark log, and show in the audit workbook.
- **Mark received from a file** on the Import screen: drop a CSV or text file of PO numbers (any header; an optional date column); it says how many are on the list before it marks them.

## v1.32.19 highlights

- Reconcile gains a **Units** column per PO (owner: "include the units for each of the PO#s"): the refunded units on that order, from the report's own quantity.

## v1.32.18 highlights

- **Reconcile, barebones** (owner: "I quite literally just want to see the item we have not yet received back… then I will tell you what more to add"). Recovery is Import · Reconcile · Profit. Reconcile is two tabs and seven columns: **Not received** — every return not back yet, seller and WFS past its 90 days — and **WFS pending** — every WFS refund still inside its 90 days. PO # · Type · Item · Refunded · Net refund · Reason. No period row, no strip, no chips, no actions; a PO # still opens the Walmart menu. The Not received screen, its strip and its filters are gone (the engine behind them stays, for when they come back).

## v1.32.17 highlights

- **Search looks across every chip** on Not received (owner: a PO typed under Seller came back "Nothing matches" because that PO sat under Reimbursed). Type a PO, SKU or case ID and the row shows whichever chip it lives under; its Action column says what state it is in.

## v1.32.16 highlights

- **A SKU on Profit opens its POs** (owner: "a dropdown where I can see all the relevant PO#s for each item"). The caret on a By SKU row drops a list of that SKU's orders: PO (click it for the Walmart menu), date, units, refunded, Walmart paid, and a situation — Sold, kept · Refunded, back in stock, cost recovered · Refunded, Open case now · Refunded, Partial payout… Refunds come first; long lists show five sales and a "show all".
- A closed dispute window reads **Closed · 7 days** (owner's wording) instead of the sentence.

## v1.32.15 highlights

- **Not received in the Profit language** (owner: "make this page also look better"). The scope pill with Download Excel beside it, a strip of where the refund money went (refunded, came back, Walmart paid back, waiting on WFS, being chased, lost in red), then one grid: PO # · Type · SKU · Reason · Refunded · Amount · Paid back · Lost · Action · Deadline. The status sentence is now an action of a word or two ("Open case", "File with WFS", "Wait", "Partial payout", "Write off?") and a deadline date; the long form lives on hover. The fold and the Today card are gone; their numbers sit in the strip.
- **Click a column header to sort** (owner: "pressing PO# in Loss, greatest to least"): PO # on the Loss chip sorts by the lost dollars biggest first; Amount, Paid back and Lost by their dollars; Refunded by date; Deadline soonest first; a second click flips.
- **Who issued the refund** is read from the statement's Transaction Description (Return Refund, Seller Initiated Returns, Walmart Customer Care Refund) and shows on hover over the Reason cell; older periods fill in from their archived CSV.
- **Return page** joins Order page and Transaction page on a PO # click, using the Seller Center returns search the Returns page already opens.
- **Find on this page** with Ctrl+F (Command+F on Mac): a small bar top right, matches highlighted by Chromium itself, a count, Enter / Shift+Enter to step, Esc to close. Works on every page.
- **Changing a chip or sorting no longer scrolls the page back to the top.**
- The Recovery searches wear the Stock page's pill with the magnifier; Profit's Excel export is a tray icon beside it; the sales chart reads in percentages, not cents.

## v1.32.14 highlights

- **Profit as a dashboard** (owner: "make it better with graphs", Design 3 of three). A strip of five totals (goods sold, Walmart paid, cost of goods, profit with its change against the last period, listings with no cost), then two charts: **where the sales money went** (cost of goods, refunds and fees, commission, profit, each as a share of goods sold) and **profit by SKU** (the top earners in navy, the losers in red; a bar click finds the SKU in the table). The scope control is one pill like the page tabs: its active segment names the period, month or year and opens the picker (owner: "make the drop down better and in tune with the design"). The header's Download Excel is gone; an Excel button sits with the table.
- **Price and commission fill in by themselves** for periods imported before v1.32.13 (owner: "why is the avg commission and avg price not showing"). Opening Profit re-reads each such period's archived CSV from the shared folder or this computer and stores the goods price and commission; no re-import needed. A period whose archive is nowhere keeps "—".
- **A report whose SKU column has another name** ("Partner Item ID", "SKU", "Item ID") is read all the same, so its orders no longer pile up under "(no SKU)".
- The Imported periods list keeps its gutter narrow and each count with its dollars on one line (owner: "this looks weird").

## v1.32.13 highlights

- **Profit shows the price and Walmart's cut** (owner: "can you not see from the file what the commission rate is?"). Two new columns on By SKU, Avg price and Commission, come straight from the report's Product Price and Commission on Product lines, so a SKU reads price → commission → Walmart paid → cost → profit; the legend adds the commission total and its % of goods sold. Periods imported before this show "—" until re-imported. The old report layout carries both; the new layout carries the price only.
- **Click a Profit column header to sort** (owner: "filter by most to least"): numbers start biggest first, text A→Z, a second click flips, rows with no value sit last. Both the By SKU and By period tables.
- **Download the whole Returns log** from a tray icon next to Refresh on the Returns page: one Excel sheet, one line per returned item, every station's entries when sync is on.
- **Not received no longer folds** (owner: "I don't want it to collapse"): Monthly summary and Returns Not Received are plain titles, always open.

## v1.32.12 highlights

- **Reconcile as a sheet** (owner: "super scrunched … make the whole thing excel-y like the Capture sheet", Design A of three). One toolbar row holds the period picker with Download Excel and Remove period; the import note is gone. Under it a five-cell strip spreads the period across the full width: refunded total with its bar, received, not received, WFS waiting, and a Today cell with how many need action, how many are still open and how many resolved since. Every Recovery table is now a grid: a numbered gutter, cell borders both ways, one line per row on Reconcile (PO # · Type · Item · Refunded · Net refund · Reason · What to do).
- **A PO # opens on Walmart** (owner: "order page or transaction page"). Clicking a PO on Reconcile or Not received shows Order page · Transaction page · Copy PO #. The order page uses the Seller Center link the Capture sheet already uses; the transaction page is a new Payments link with {po} in it, editable under Settings → Recovery if Seller Center's address differs.

## v1.32.11 highlights

- **Import is its own Recovery screen** (owner: "an import tab that does not mix with the reconcile tab"). Import holds the drop target and every imported period in one list, newest first: imported when and by which station, refunds, received / not received / WFS waiting with their dollars, how many are still open today, and Reconcile · Excel · Remove. The header's Import button is gone. Reconcile reads one period, picked from a dropdown, and says how many of its not-received are still open today against how many resolved since.

## v1.32.10 highlights

- **Recovery at the Capture sheet's density** (owner: "it looks like it was zoomed in 110–120%"). No zoom was left; the design's own air was the difference. Cells sit at 7px padding on 34px rows, headers at 10.5px, the big numbers at 26px, headlines and the period name at 22px, section titles at 14px, chips and controls a size smaller, and the gaps between sections halved.

## v1.32.9 highlights

- **Not received in the Walmart app's structure** (owner: "that is what I used before and it worked well"): a collapsible **Monthly summary** with Report · Month · Year · All time, the period picker and Download Excel in its header, and a collapsible **Returns Not Received** with the search in its header, a row of count chips (All · WFS · Seller · Open cases · Partial adjustments · Loss · Reimbursed) and the old columns (PO # · Type · Product · Refunded · Amount · Walmart paid · Status).
- **The loss is visible.** The Loss chip lists every item carrying lost dollars, not only write-offs: a partial reimbursement shows "Paid back $100.00 of $153.59 — $53.59 lost" and its lost figure under the PO; a lost-after-delivery refund still outstanding counts too. The chip's rows add up to the money story's "lost".
- **Payout matching tightened** after a real report: "Refund for unused label" credits and label-charge reversals no longer count as Walmart paying a return back (a Dispute Settlement, a Shipping Protection claim payout or a lost-item reimbursement does). Profit's "other Walmart lines" no longer include the transfers to the bank.

## v1.32.8 highlights

- **Steadier scope filters on Recovery.** This period · Month · Year · All time stay put on the label row, and a picker on its own row under them (which period, month or year) is always there, so the headline, bar and legend never jump when the scope changes; the legend keeps a fixed three-column grid. Year is new. Picking a period here also selects it on Reconcile and Profit.

## v1.32.7 highlights

- **Profit, a third Recovery screen.** What Walmart paid for the orders in a period, a month or all time (each order's payout net of Walmart's fees, with its refund taken off) against the cost of the units sold, from the Stock page's Cost column; a refunded unit that came back to the warehouse recovers its cost. A headline profit with margin, a cost-vs-profit bar, orders / units / back-in-stock, a By SKU table (sold, refunded, paid, unit cost, profit, margin; listings without a cost are flagged, not guessed) and a By period table; Download Excel writes the three as sheets. The Walmart SKU reaches the inventory cost directly or through the Pricing page's channel mappings. Each import now keeps its per-order sales; periods imported before this read them back from their archived CSV when it is on this computer, else they ask to be re-imported.
- The Recovery sheet stops at 1440px and centers (it spanned the whole window in v1.32.6).

## v1.32.6 highlights

- **Recovery sits at 1:1 like Capture.** No scaling: the design's 13px type as drawn, and the sheet spans the window with Capture's 24px margins instead of a centered column. The extra width goes to the tables (set column proportions, the SKU column up to 520px so names wrap less) and the money story; the right-hand cards keep a sensible width. The Overview keeps its window scale.

## v1.32.5 highlights

- **Recovery asks for an access code.** Clicking the tab asks for a code once per app session. (Since v1.32.91 that code is the Settings PIN.)
- **Imported reports land in the shared folder.** With the shared folder on, each period's original CSV is kept in a Walmart Reports folder inside it, so it reaches Drive and every desktop; with sync off it stays under Documents on this computer. Settings shows which.

## v1.32.4 highlights

- **Recovery rows lead with the channel SKU.** Both tables show the Walmart SKU (Partner Item Id) in mono as the row's line, with the product name under it in grey; search matches the SKU too.
- The window scale tops out at the 18% first approved (reached around 2150px) and grows more slowly before it; a very wide monitor no longer pushes Overview and Recovery to 35%.

## v1.32.3 highlights

- Recovery → Not received: the top section splits 3:2 so the refund-money story (headline, bar, legend) has the room its content needs and the Today card no longer carries empty space; the legend cells are wider with more air between them. They stack under 960px.

## v1.32.2 highlights

- **Overview and Recovery follow the window.** Both pages scale as one piece with the window width instead of a fixed size: the design's exact measurements at 1280px and below, about 20% larger on a 2000px monitor, 35% at most on very wide screens. Resizing the window re-fits them. The Recovery menus and dialogs ride the same scale.

## v1.32.1 highlights

- The Recovery page reads larger (owner 2026-10-12: "everything just seems super condensed" on a wide window). The whole ledger is scaled up 18% as one piece, so every measurement keeps its ratio to the design, and it may use 1280px of width before centering.

## v1.32.0 highlights

- **Recovery page.** Drop a Walmart payment-period report (the reconciliation CSV from Seller Center → Payments) and every refunded order is checked against the Returns log; the ones that never came back are listed with their dispute window so they can be chased, and Walmart's payouts show up against them as later periods are imported. Two screens: **Reconcile** (the period's received / not received / WFS waiting with a tabbed table, earlier periods, Download Excel, Remove period) and **Not received** (where the refund money went for this period / a month / all time, the Today card, the tracker with Open case · Mark approved · adjustment · pending reimbursement · write off · note · Mark received, which opens the normal receive popup prefilled). Opt-in in Settings → Pages (needs Returns); never on a capture-only station. Imports and markers ride the shared folder (`wmruns-` / `wmmarks-<STATION>.jsonl`) so every desktop sees the same periods and decisions. Settings → Recovery holds the alert email, the make.com digest webhook and the folder where each period's original CSV is kept. Spec, design and the source it was ported from: `docs/recovery/`.

## v1.31.23 highlights

- Dismiss is a red-outlined button (owner pick C), and the expanded row's bottom spacing is tighter.

## v1.31.22 highlights

- **Dismiss on the Overview.** Open a row and "Dismiss for 7 days" sits at the right of the marketplace line. The SKU leaves the list for a week (sooner if it starts selling half again as fast), and the "N ignored · Undo" footer brings every dismissed SKU back. Watch rows have no dismiss.

## v1.31.21 highlights

- **The Tracking column holds its width.** Opening the scan box on a row no longer widens the column: header and cells share one fixed width and the box fits inside it. Long tracking numbers trim with an ellipsis rather than pushing the Notes column.

## v1.31.20 highlights

- Top-left is the icon alone, no name (owner call).

## v1.31.19 highlights

- The app icon sits top-left with the name beside it (owner request).

## v1.31.18 highlights

- The Min column is gone from the Stock grid (owner: unnecessary). Minimums still drive the Low chip and the below-minimum tint on Available.

## v1.31.17 highlights

- **Updates download only when you press Update now.** The app still checks on its own and the chip turns navy with "v1.31.17 available", but nothing downloads until Update now in the chip's menu. Then the percentage fills in and the app restarts itself once the build is on disk. Windows and Mac alike.

## v1.31.16 highlights

- **Export Linnworks SKUs** (Stock → Actions): every inventory item with its channel mappings. An Excel workbook with two sheets: **SKUs** (one row per item: SKU, title, barcode, category, in stock, in orders, available, min, cost on a Cost station, then the mapped Walmart / eBay / Temu SKUs — several on one channel joined with " | " — and a Mappings count) and **Mappings** (one row per link: inventory SKU, channel, account, channel SKU, channel title, listed qty, price, WFS, listing ID). CSV saves the two sheets as two files. Items the unlisted scan skipped (zero stock) get their link records read one by one, with progress on the Actions button, so out-of-stock SKUs carry their mappings too.

## v1.31.15 highlights

- Overview row panel: the figures read Per day, This week, This month, Pace (owner order).

## v1.31.14 highlights

- The Cost column on the Stock page looks like every other column: no tinted cells, no amber header. Its fixed width stays, so opening a cost still never shifts the table.

## v1.31.13 highlights

- **Smaller update menu** (owner pick, size 1): 230px wide with 12px rows; up to date reads "You have v1.31.13 · Up to date ✓".
- **Mac in-place download retries and explains itself.** A dropped download is retried three times before the installer route stands in, and when the installer route is used the update menu says why ("the in-place download failed N min ago (reason); it is tried again 20 min after that"). An update log is kept in the temp folder for diagnosis.

## v1.31.12 highlights

- **Tab switches feel instant.** Process, the day count, Undo, the marketplace chips, the search band and the due header now flip on the click itself when you move between Overview and Capture. They used to wait for the 120ms settle timer plus a full re-render of the capture list (150ms with 30 rows, closer to half a second with 300). The heavy render now also waits for one painted frame, and the other pages skip the capture re-render altogether.

## v1.31.11 highlights

- **Update chip, design C (owner pick).** The footer's version chip carries a small dot that says the state: grey while idle, a navy halo while a new build downloads (with the percentage after the version), solid navy once it is on disk ("v1.31.12 ready"). Pressing the chip opens a short menu above it: the version you have, the one available or downloaded, Update now / Restart now, Close. Nothing opens on its own.

## v1.31.10 highlights

- The version chip in the footer is a plain square-cornered button like History beside it. The secondary button hover tint is navy now too (it was the last green left).

## v1.31.9 highlights

- **Version chip.** The footer's "Check for updates" is now a chip that reads the version you are on (`v1.31.9`); press it to check. The panel above it has a fixed width and no entrance animation, so it opens in the same spot every time (it used to slide sideways on each press).

## v1.31.8 highlights

- **Navy accent.** The app's green accent is now the icon's navy: buttons, links, hover highlights, focus rings, the row markers, the DS chip, the SKU underline, menu highlights and the loading bar. Semantic greens stay green (synced, done, "new" condition, positive deltas), as do the marketplace colours.

## v1.31.7 highlights

- The phone button on the Overview is hidden for now (owner call). The phone page itself is untouched and can come back by un-hiding the button.

## v1.31.6 highlights

- **Updates live in the footer button only.** Nothing pops up on its own any more. Click the bottom-right button and a small panel opens above it: "You're up to date (v1.31.6)", or "Version X is available (you have Y)" with Update now, which shows the download percentage and restarts the app once the build is on disk. Downloads still run quietly in the background and the button text follows ("Downloading 42%", "Restart to update vX").

## v1.31.5 highlights

- **Phone button is back.** The Overview header has the phone button again (it went missing in the v1.30.0 redesign): it shows the Tailscale QR code and link for the phone dashboard.

## v1.31.4 highlights

- **Phone dashboard on the new Overview.** The phone's Overview now matches the desktop: the three counts, the Needs attention queue (tap a row for 30-day units, per day, pace, days left or suggested order, marketplace split, and a jump to that SKU in Stock), the watch-list toggle, and Sold today with the share bar and the top SKUs. The Missed / Buy soon / To WFS tiles are gone. The sales card, chart and latest orders moved below under a Sales heading. While the desktop is still reading sales, the phone asks again every few seconds instead of once a minute. The home-screen name is DWS Stock.

## v1.31.3 highlights

- **Sold today header stays put.** The units total, orders and SKU counts, the marketplace share bar and the column labels are pinned; only the SKU rows scroll, with the Total row fixed under them.

## v1.31.2 highlights

- New icon: the lowercase "dws." wordmark on a navy gradient tile (owner's final pick).

## v1.31.1 highlights

- **Updates happen in the app on the Mac too.** The Mac build is unsigned, so the standard updater refused it; the app now downloads the DMG itself, and "Restart to update" swaps the app bundle in Applications and relaunches, clearing quarantine on the way. The first move onto this version still goes through the DMG (the older app does not know the new route); every version after it arrives in place, on both platforms.
- **Update card.** A new release shows "Version X is available (you have Y)" with Update now and Close. Update now shows the download percentage and the app restarts itself the moment the build is on disk. Close keeps the footer button as the quiet way back in.

## v1.31.0 highlights

- **The app is now DWS Stock**, with a new icon. Window title, installer name (`DWS-Stock-Setup-1.31.0.exe`, `DWS-Stock-1.31.0.dmg`), Start menu / Applications entry, phone dashboard and in-app wording all follow. Installing over Capture Station replaces it (same app identity), and the first launch carries the station's database, settings and caches across to the new data folder, so nothing is set up again. The stock-log reason strings Linnworks shows ("Capture Station return" and friends) are unchanged on purpose: every station's history matching keys on them.

## v1.30.11 highlights

- **Overview fits the window.** The header and the three counts stay put, and the Needs-attention and Sold-today cards take the rest of the height and scroll inside themselves, with their headers and the total row pinned. Nothing runs under the footer any more, on a short laptop screen or a tall monitor.

## v1.30.10 highlights

- In-place updater: a failed attempt (manifest missing, dropped connection) now falls back to the installer download for 20 minutes and then tries the in-place path again, instead of staying on installers until the app is restarted.

## v1.30.9 highlights

- **Returns worksheet works again.** Since the wholesale invoices arrived (v1.29.1) the invoice sheet's save function carried the same name as the returns worksheet's, and the later one replaced it for the whole app: Enter or the + gutter on a return ran the invoice save, so the return never saved. Renamed; the returns sheet looks the PO up and saves as before.
- **Overview Watch rows.** Dropship-padded SKUs (no shelf stock by design) no longer appear anywhere on the Overview, and a Watch row at zero now says "Out of stock · slow seller, N sold in 30 days" so it is clear why it is not in the red group.

## v1.30.8 highlights

- Release fix: the Mac build job swept the Windows updater manifest (`latest.yml`) off the v1.30.6 and v1.30.7 releases after the Windows job had uploaded it. The Mac job now keeps it. This is the first release the in-place updater can actually read, so install it by hand once; the next one arrives in place.

## v1.30.7 highlights

- The Overview's green page-width drag bar is gone; the page sits at its designed width.

## v1.30.6 highlights

- **Updates install themselves on Windows.** When a new release is out, the app downloads it in the background and the footer button turns into "Restart to update vX". One click closes the app and brings it back on the new version, about twenty seconds, no installer to click through. The Check for updates button and the half-hour check both feed it. The Mac build is unsigned, so the Mac keeps downloading the DMG and opening it.
- Releases now carry `latest.yml`, the manifest the in-app updater reads, and the Windows installer is named without spaces (`Capture-Station-Setup-1.30.6.exe`). The first move onto this version is a normal install; every version after it arrives in place.

## v1.30.5 highlights

- **The marketplace pane can no longer spill over the capture list.** The native browser view is now clipped to its own dock and stopped at the sheet's left edge no matter what the layout measures, the main process clamps it to the window as well, and a window resize, maximize or zoom change asks the page to re-measure right away.

## v1.30.4 highlights

- **The Stock page lands at once.** Clicking a SKU on the Overview (or a reminder on Returns) puts the SKU in the search box and draws the grid from the last visit immediately; Linnworks' fresh levels replace it a moment later. Only the first open of a session shows the spinner, and a failed refresh keeps the last grid with a note instead of a blank page.
- The app keeps the inventory for one minute between Stock page visits, so bouncing between tabs no longer re-walks Linnworks every time. Any stock move, Min, cost, rename, delete or new SKU made through the app drops that copy on the spot, and the Refresh button always goes to Linnworks.

## v1.30.3 highlights

- **Check for updates button** in the footer, next to the sync line. It asks GitHub right then and says what it found: you are current, an update is ready (the green Update button lights up and installs it), or the release exists but its installer is still building. Carried over from a parallel branch that never reached main.
- The automatic check runs every 30 minutes instead of every 4 hours (plus once, 20 seconds after launch).

## v1.30.2 highlights

- **The Overview's first-open loading state moves.** A sheen sweeps the progress bar, the headline's dots cycle, and the current checklist step's ring breathes while the 30-day sales pass runs. All of it switches off under the system's reduced-motion setting.

## v1.30.1 highlights

- **Overview watch list is more of the same rows.** The footer link now reveals the SKUs under 28 days of cover as ordinary rows (grey "Watch" badge, SKU and name, "11 days left", expandable chart) under the Needs attention rows, instead of a compact three-column grid.
- **Selling fast is ordered by pace.** The fastest sellers (most units a day) come first; the "Up N%" phrase stays.
- **Condition SKUs stay off the Overview.** Open box, used and scrap listings (prefix or suffix naming, or any SKU a saved condition mapping points at) are resold returns, so they never appear in the queue or the watch list.

## v1.30.0 highlights

- **New Overview: the status queue** (design 1a from Claude Design, owner-approved 2026-10-08; handoff notes in `docs/design-handoffs/overview-1a-status-queue.md`). Three big counts — out of stock, running low, selling fast — and one urgency-ordered list under "Needs attention": every SKU that is out and still selling (most recent sale first), then every SKU that runs out inside the lead time, then everything selling 20%+ faster than two weeks ago. A row shows a badge, the SKU with a "Hot" tag past 1 a day, the item's name, and one phrase ("Out since Oct 5", "3 days left", "Up 42%"). Click a row to open its 30-day sales chart with the 30-day average and the last 14 days shaded, this week / this month / per day / pace, and the split by marketplace; hover the chart for any day's units. A footer link reveals the rest under 28 days of cover. Sold today stays on the right. Send to WFS is gone from the Overview.
- The page has an all-clear state ("Nothing out, nothing running low"), a first-open loading state with a progress bar and a three-step checklist, and an error banner that keeps the last good figures and says when it retries.
- The Overview's LOW ignores still apply (an "N ignored · Undo" footer shows when any are active); rows carry no Order or Ignore buttons by the owner's request.

## v1.29.14 highlights

- **Returns log pager is two arrows** (‹ 1–50 of 204 ›) instead of a row of numbered buttons.
- **Returns search finds the model and the condition.** The search box also matches the Linnworks title behind each SKU ("Tab A9", "Galaxy A15") and the condition in either spelling ("open box" or "openbox"), on top of PO, SKU, customer, tracking, received-by and notes.
- Overview mockups for the stock board that replaces Send to WFS (`variants/ov-stock-watch.html`, `ov-stock-3ways.html`, `ov-stock-simple.html`), awaiting the owner's pick.

## v1.29.13 highlights

- **Stock history opens at once.** The dialog (and the all-SKU History) used to wait for 30 days of processed orders from Linnworks before showing anything. Now the logged changes appear immediately from the local log, with "reading 30 days of sales…" in the sub-line until the SOLD lines join.
- **The sales cache stays warm.** Past its 10-minute age the cache is no longer thrown away; only the last day is re-read for orders processed since, so a history open after a quiet spell takes seconds, not minutes. The Overview's sales pass benefits the same way.
- **The shared log is read incrementally.** Each open only parses what other stations appended since the last pass, instead of re-reading every station's whole stock-log file over the network and re-offering every line to the database.

## v1.29.12 highlights

- **Cost lives in the software only.** Costs are no longer written to Linnworks' purchase price. Each SKU's cost is kept in the app (one row per SKU, newest write wins) and shared through the log folder as `costs-STATION.jsonl`, so every computer with the shared folder sees the same cost. The COST history lines are unchanged.
- **Moving off Linnworks.** The first time a Cost station starts on this version it reads every COST line, keeps the latest value as the software's cost, and puts each item's Linnworks purchase price back to what it was before the app first touched it (0 for nearly all). An item whose Linnworks price was changed by hand since is left alone. Runs once, retries next start if Linnworks is unreachable.
- The New SKU sheet's cost field saves to the software too; Linnworks gets a purchase price of 0. The channel-SKU export's Cost column reads the software's cost.

## v1.29.11 highlights

- **Returns log entry row lines up again.** The wholesale invoice sheet (v1.29.1) reused two style names the returns entry row already owned, so that row turned into a flex strip of tiny boxes under the wrong headers. The invoice sheet's styles are renamed; the entry row sits under its columns as before.

## v1.29.10 highlights

- **Cost edits stay put.** The cost button and the box it turns into are the same size and the column is fixed, so clicking a cost no longer shifts the sheet.
- **Click off to save a cost.** Type the number and click anywhere (or Tab, or straight into the next row's cost); the cell updates in place as each save lands. Enter still works. Escape cancels.
- Costs are the item's purchase price in Linnworks, so every station sees the same number the next time it opens the Stock page; the COST history line rides the shared log folder like every other stock change. Nothing goes through Google Drive.

## v1.29.9 highlights

- **The Overview works again.** The dial-rows design (v1.29.x) dropped a one-line definition from the Send to WFS panel, so the page threw the moment the sales pass finished and every station sat on "Crunching WFS sales…" forever. Restored.
- **The Overview answers in seconds, always.** The 30-day sales pass no longer holds the reply; it runs behind the page and the two money columns show what it is doing (which page of orders, how long so far) with the page filling in by itself when it finishes. Today's numbers get an 8-second budget before the station's own captures stand in. When Linnworks refuses (rate limit, bad credentials) the columns and the header say so instead of waiting silently, and the pass is retried a minute later or on Refresh.
- Linnworks rate limits (429) no longer kill a long walk: the client waits out the window and continues, a few times. At boot the year-of-history pass now waits for the money pass instead of racing it on the same endpoint.

## v1.29.8 highlights

- **Cost column** on the Stock page (Settings › Pages on this station › Cost, off by default): the item's Linnworks purchase price right after the SKU, click to edit in place like Min. Every change is a COST line in the SKU's Stock history (before → after, computer, time) that rides the shared folder, and Cost joins the history's action filter; a "Cost now" tile shows the current cost and what it was. Unticked stations see no column, no tile and no COST lines. The channel-SKU export gains a Cost column when run from a ticked station.
- **Wholesale invoices** (Stock page › Actions › Wholesale invoices…, per-station opt-in under Settings › Pages on this station, off by default). The list opens first; New invoice is a QuickBooks-shaped sheet: customer (saved as you go, picked from a dropdown next time), invoice number and date, lines of SKU / description / qty / rate / amount, note, ship via, totals. Only SKU and qty are required; rate and shipping can stay blank. Saving deducts the units from the primary location (same path as WFS shipments) and every line lands in the SKU's Stock history as a WHOLESALE entry; Void puts the units back and keeps the invoice as a struck-through record. Each line has a serial-numbers popup: scan or type, Enter saves that serial at once, ✕ removes one, duplicates are flagged, Export CSV. Print saves the invoice as a PDF. Customers, invoices and serials ride the shared log folder (`wholesale-customers-STATION.jsonl`, `wholesale-invoices-…`, `wholesale-serials-…`, newest snapshot wins) so every desktop sees one list; `wholesale-orders.csv` mirrors the lines beside the daily CSVs.
- Folds in the parallel branches of the same week: the Stock band's Actions menu (Mappings, WFS Shipments, Bulk import, channel-SKU CSV exports), the Overview dial rows for Send to WFS and Running low, sold prices without sales tax, and the eBay lister CSV eBay accepts.

## v1.3.0 highlights

- **Capture is a work queue**: Linnworks open orders auto-drop as pending rows (every 5 min; WFS location excluded); untouched rows auto-remove when an order leaves open orders (cancellations). Marketplace filter chips, persistent search (PO#/SKU/channel SKU/title/tracking/notes), stacked item lines with thumbnails, ⚠ unmapped-listing flags, channel-SKU info dots, DS badges on dropship-routed rows.
- **Click a PO#** to select the row and open the order on its marketplace (per-channel URL templates); tracking is scanned/typed into the row's inline box (global scan box and clipboard auto-capture removed in sync mode; capture-only stations unchanged).
- **Returns page**: look up the processed order, grade each unit New/Open box/Used/Scrap, and stock auto-redirects to the mapped condition listing (suffix auto-derive + remembered one-time picks). Returns ledger + `returns.csv`, note on the original order.
- **Receiving moved into the Stock page** (dialog beside WFS Shipments). Since v1.28.25 the Stock band's Bulk import, Mappings, WFS Shipments and channel-SKU exports sit behind one **Actions ▾** menu. Stock SKUs click through to their linked channel SKUs.
- Resizable everything: sheet-width handles and per-column grips on Capture and Stock, all persisted.

## v1.1.0 highlights

- **Process button**: manual push to Linnworks; parked orders are auto-unparked (tag 7 cleared) and stamped "was parked"; dropship orders process at the fallback location.
- **Stock routing**: every 5 min, open orders the warehouse can't cover move to the DropShip location; they move back when stock is replenished (see `src/main/router.js`).
- **Stock page**: live inventory grid (sortable, resizable, filterable), inline stock-level corrections, per-SKU image management (file / URL / download), and a WFS shipment log that deducts shipped units from the warehouse (`wfs-shipments.csv`). Condition view chips (All / Open Box, config-driven via `stockViews`, combine with the search box) filter the grid, and clicking a SKU's "In orders" count opens the actual open orders containing it (channel, order #, channel SKU, qty, date; one-minute cached fetch).
- **Copy-mistake guards**: exact-length order patterns, fragment detection for order and tracking numbers, clipboard tracking capture, click-to-copy without duplicate banners.
- **History**: processed orders only, with a parked-only filter.
- **Hardening**: Linnworks credentials encrypted at rest (DPAPI via safeStorage), optional Settings PIN, dev menu items stripped from packaged builds.
- **Per-install pages**: Settings > "Pages on this station" toggles the Stock tab, History button and the Receiving tab per machine (Capture is always on; capture-only mode overrides everything and shows Capture alone).
- **Receiving page** (off by default): a PO worksheet. Header bar with optional Reference and inbound Tracking number (loosely validated against the tracking patterns, never blocking) plus the automatic date; a spreadsheet whose last row is always the live entry row — type a SKU (suggestions filter the live Linnworks inventory by SKU/title/barcode, title autofills), Tab/Enter to the qty cell, Enter commits the line and starts the next. Unknown SKUs warn with an Add-anyway option; repeat SKUs merge; committed lines stay editable/deletable. A shipment-level Notes box sits under the sheet. "Finish receipt" writes `receiving-session-<timestamp>.json` (`{ id, station, finishedAt, reference, trackingNumber, notes, lines, status }`) to a configurable folder (default `Documents\Capture Station\receiving`) and POSTs the same JSON to an optional Make.com webhook (Settings > Receiving); the webhook outcome is stamped back into the file. **Past receipts** below are grouped by day — expand a day to its receipts, and a receipt to its lines with reference/tracking/notes.

## Modes

**Capture-only (default).** For the packing-station PC: no Linnworks access at all. The Sync button is hidden, auto-sync is disabled, and every capture is mirrored live into a daily CSV at `Documents\Capture Station\capture-YYYY-MM-DD.csv` (folder changeable in Settings). The packer sees the day's rows in the app and can open the CSV any time via "Open CSV folder". If the CSV is open and locked in Excel, the app says so in the footer and retries on the next change; the SQLite database always has the full data.

**Sync mode.** Untick "Capture only" in Settings to bring back the Sync to Linnworks button, dry-run mode and scheduled auto-sync. Intended for the owner's own use, not the packing station.

## Daily flow

1. Highlight the order/PO number on the marketplace page and press Ctrl+C. The app recognizes the format (Walmart 13-15 digits, eBay `NN-NNNNN-NNNNN`, Temu `PO-…`), opens a numbered row, and shows a toast. Anything else on the clipboard is ignored.
2. Zap the shipping label's tracking barcode. The app validates it (UPS `1Z…`, USPS, FedEx), fills the row, and the order is complete.
3. Copy the next order number. Repeat.

Duplicate order numbers get a loud red banner and are not re-added. Scans that don't look like tracking ask before saving. "Undo last" reverts the last capture (undoing a tracking scan reopens that order). Hover a row for Edit / Delete; the Edit dialog has a free-text **Notes** field for anything extra (serial numbers, condition, etc.) which also lands in the CSV's notes column.

The list is a spreadsheet: numbered row gutter (tinted by status: green = complete, gray = waiting for tracking, red = failed sync), then Order # / Tracking / Notes columns with gridlines.

## Running

```
npm install
npm start
```

Build the installer (`dist/DWS-Stock-Setup-x.y.z.exe`):

```
npm run dist
```

Storage: SQLite (Electron's built-in `node:sqlite`) in the userData folder (`%APPDATA%/capture-station`). The DB is backed up automatically to `userData/backups` on every app close (14 kept). `File > Export Today to CSV` exports a copy anywhere.

**Channel SKU export.** Stock page > **Actions ▾** > Export Walmart / eBay / Temu SKUs (or `File > Export Channel SKUs`) saves the marketplace listings that are mapped to a Linnworks item to an Excel workbook (styled header, sized columns, frozen header row, filters; pick CSV in the save dialog for a plain file): inventory SKU, channel SKU, title, condition (New / Open Box / Used / Scrap, classified by the same `stockViews` patterns as the Stock chips), listed qty, price, WFS flag, source/sub-source. With a condition chip active on the Stock page the Actions-menu exports cover only that slice (file name carries the condition). Unmapped listings are left out. Sync mode only.

## Linnworks setup (sync mode only)

1. Create an API application at the Linnworks developer portal, install it, and get: Application ID, Application Secret, Install Token. Docs: https://apidocs.linnworks.net/docs/generating-an-api-key
2. The token needs order permissions including `GlobalPermissions.OrderBook.DespatchConsoleNode` (for processing orders).
3. In the app: Settings > untick Capture only > enter the three values > Test connection > pick the stock location > Save.
4. **Dry run is ON by default.** Dry-run syncs look up each order (read-only) and log what would happen without writing anything. Turn it off only after a first live test on one order passes.

Sync per row: find open order by channel reference number (`Orders/GetOpenOrders`) -> set tracking (`Orders/SetOrderShippingInfo`, preserves weights; the postal service becomes the one Settings maps to the tracking's carrier, else the existing one is kept) -> process (`Orders/ProcessOrderByOrderOrReferenceId` with `ScansPerformed: true`). Calls are throttled under the 150/min API limit. Failed rows (e.g. order not yet in Linnworks) retry automatically on the next sync. (Serial attachment via `CreateSerialisedValuesForOrderItems` remains in the codebase but is unused since serial tracking was retired.)

## UPS setup (Ship tab)

1. For each company, sign in at developer.ups.com with that company's UPS login, create an app, and add the **Authorization (OAuth)**, **Rating** and **Shipping** products to it, linked to that company's UPS account number.
2. In the app: Settings › Pages › tick **Ship (UPS labels)**. Under **UPS labels**, give each account a name (what the Ship tab shows), its 6-character UPS account number, and the app's Client ID and Client Secret, then press **Test** on each. A "Connected" means UPS accepted the three together.
3. Fill in the **Ship-from** address (the warehouse; it is also the shipper on every label) and the **Return address** (where return labels send the parcel; "same as ship-from" copies it). Pick the **Label printer** to print without the dialog.
4. Try a few labels with **Test mode** on (UPS's test servers: sample labels, no charge), then untick it.

Client IDs and secrets are encrypted at rest with the Windows user's key, like the Linnworks credentials. Rates use `rating/v2409/Shoptimeintransit` with negotiated rates; labels use `shipments/v2409/ship` (GIF, Reference #1 at package level, ReturnService 9 for returns); Void uses `shipments/v2409/void/cancel`. Labels are kept on this station (the `ship_labels` table, image included) for reprinting.

## Configurable patterns (Settings)

- Order numbers: `walmart = ^\d{15}$` (exactly 15 so clipped copies are rejected), `ebay = ^\d{2}-\d{5}-\d{5}$`, `temu = ^PO-\d{3}-\d{5,}$`
- Tracking: UPS `^1Z…`, USPS `^9[2345]\d{20,24}$`, FedEx digit formats

Verify the eBay and Temu formats against real orders before relying on them; edit in Settings if they differ.

## Tests

```
$env:CAPTURE_E2E="1"; .\node_modules\electron\dist\electron.exe .
```

Runs an automated end-to-end suite (clipboard ingest, scan validation, duplicates, undo, notes editing, CSV mirror) against a throwaway data directory and exits non-zero on failure. Set `CAPTURE_E2E_SHOT=<path.png>` to also save a window screenshot.
