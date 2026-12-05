RC BRICK SHOP Order Picker & Packer v0.9.9

WHAT'S NEW — v0.9.9
- Shared RC universal offline SVG icons. Compact ZIP/CSV import, pick/pack and icon filters, numeric progress, bin and quantity indicators, collapsible session details and help.
- Picking cards still toggle picked/unpicked. Green checkmarks identify picked rows; empty circles identify pending rows. Vertical marketplace labels and order-bin letters remain unchanged.
- Landscape tablet layout keeps the control panel visible at typical viewport sizes; the checklist scrolls independently. Very large batches or open help may require internal sidebar scrolling. Phone portrait retains normal vertical scrolling.
- Tracking/order confirmation, combined-shipment warnings and reset confirmation retained.
- Service worker cache version updated; only older Order Picker caches are cleared.
- Import, quantity, sorting, package grouping and storage keys are unchanged.
- Local acceptance: original November 30 mixed ZIP produced identical 91 rows, 33 packing groups and four lettered orders. Isolated Chromium UI tested at 1133 x 744, 393 x 852 and 430 x 932; storage mocked, actual iOS Safari/PWA and photo retrieval not verified.

PREVIOUS BEHAVIOR (v0.9.8)
- Compact tablet sidebar keeps session controls in view on typical landscape iPad Mini screens; very large order batches scroll inside the badge area, and extremely short viewports retain a scroll fallback.
- Completion notifications are horizontally centered over the picking workspace on tablet/desktop, near the bottom, and READY text has extra room on phones.
- PICK mode tracks all lettered orders across the entire batch. Gray = not started, orange = in progress, green = all lots picked and ready to bag.
- An eight-second notification appears when the last lot is picked. Undo, reset, and re-import update the tracker; completion is not packing. The tracker is in the sidebar on wide screens and sticky above the picking list on narrow screens. No sound is enabled.
- Supports BrickLink ordercsv.csv (order header followed by item rows), alongside eBay and Brick Owl in a single ZIP.
- Brick Owl orders receive A, B, ... in oldest-first order using Iso Order Time (equal timestamps: order ID). BrickLink continues the same sequence after all Brick Owl orders, oldest Order Date first (US M/D/YYYY; ties: order sequence in report). Letters reset for a new batch; eBay does not receive letters. Z is followed by AA, AB, etc.
- BrickLink marketplace tags are tan/caramel; the same orange order-letter badges are used for both marketplaces in PICK and PACK.
- BrickLink My Remarks is the inventory bin, Qty is the physical quantity, and Inv ID is the lot identifier. BrickLink packages use the order number for confirmation and never merge with another marketplace or another BrickLink order.
- BrickLink totals are validated against Total Lots and Total Items; missing bins, invalid dates, duplicate order headers, malformed quantities, and mismatched totals stop import.
- BrickLink part images use the exported item number and a recognized color name, when available. Unrecognized colors/types fall back to no image.
- Existing eBay tracking consolidation and Brick Owl order grouping are preserved.

SUPPORTED IMPORTS
- A ZIP with eBay Paid & Shipped CSV, brickowl_orders.csv and brickowl_orderitems.csv, and ordercsv.csv. Any supported subset is allowed, provided Brick Owl reports are paired. Nested folders and macOS metadata are ignored; duplicate or unknown CSV reports are rejected.
- A standalone eBay or BrickLink CSV.
- All processing and progress storage remain local; JSZip 3.10.1 is bundled.

INSTALL / UPDATE
1. Back up the current hosted Order Picker folder and finish any active picking batch before switching reports.
2. Replace ALL files in the same hosted folder. Keep the existing hosting URL.
3. Refresh or reopen the installed app so its service worker can update.
4. Upload the same daily ZIP for the entire session. Progress is keyed to the uploaded file name and size, as in v0.9.5.

Use the current compatible RC BRICK SHOP Management BL/BO Label Creator for matching letter assignments. Verify the same daily report is used in both tools.
