RC BRICK SHOP Order Picker & Packer v0.9.18

WHAT'S NEW — v0.9.18
- Pick still includes every imported lot. Pack BrickLink and Brick Owl orders during picking. Without eBay orders, the completed pick list stays available and Pack stays disabled.
- Pack shows only eBay packages. Existing eBay tracking groups and order-number fallback are preserved. Confirming a package advances to the next unconfirmed shipment, wrapping around skipped ones.
- A large green check appears once every eBay package is confirmed. Back to packages opens the most recently confirmed package without undoing it. Use the arrows to review, Undo packed to correct, or Done to return to the check.
- Saved picking and eBay packing progress use the same report keys. No marketplace updates are sent.

WHAT'S NEW — v0.9.17
- Brick Owl vertical marketplace text uses slightly smaller type, reduced tracking and more clearance in Pick and Pack.
- Short-landscape Brick Owl rows reserve enough space for the order letter and marketplace label. eBay and BrickLink markers, safe-area spacing, operational JavaScript and saved progress are unchanged.
- Device verification pending. Refresh or reopen the same installed app to receive the new cache.

WHAT'S NEW — v0.9.16
- iPhone portrait uses a more compact control header with the progress count, bar and percentage on one line. Session details and Reset remain directly accessible with 44px touch targets.
- Order completion stays visible below the Pick heading: the package icon, horizontally scrollable order letters and ready count share one strip. Removed overlapping tracker divider borders.
- Top clearance, landscape, tablet, picking and packing behavior and saved progress are unchanged. Actual iOS rendering still requires device verification.

WHAT'S NEW — v0.9.15
- iPhone landscape picking and packing rows use content-driven heights; vertical marketplace markers no longer contribute to intrinsic row sizing. Cards remain compact and long titles can wrap.
- Session details and Reset share a compact row when collapsed; expanded details and Help remain accessible by scrolling the sidebar. No settings dialog.
- Approved portrait layout and iPad landscape styles unchanged. All operational JavaScript and progress storage unchanged. iOS verification remains required.

WHAT'S NEW — v0.9.14
- Phone portrait uses a fixed, safe-area-aware workspace with a compact control panel and independent checklist scrolling. The order tracker is no longer sticky over scrolling content.
- Phone layouts use the dynamic viewport directly instead of capping it to measured visualViewport height. The bottom uses the larger of 14px and the hardware safe area; portrait top has a minimum 64px clearance.
- Removed the settings dialog. Session details, Reset and Help remain in the control panel; short screens can scroll that panel independently.
- Picking, packing, import, order quantities and saved progress keys are unchanged. iOS appearance remains subject to device verification.

WHAT'S NEW — v0.9.13
- Retains approved Standard top clearance (34 CSS px; 28 in short landscape), plus device safe-area inset.
- Bottom, left and right use a matching 14 CSS px margin inside mobile device safe areas. No added bottom glass clearance.
- Removes the clearance selector and ignores old clearance preferences. Session settings, version display, and short-landscape Reset/Help access remain.
- Order logic and progress storage unchanged. Cache version updated.

WHAT'S NEW — v0.9.11
- Additional 16px top / 18px bottom mobile clearance, plus device safe-area insets; horizontal padding also adds to safe-area insets. No global scaling or OS setting changes required.
- Dedicated compact landscape layout for viewports at least 600px wide and below 530px tall. Both panes scroll independently, main controls appear before session stats, and order/packing confirmations remain available.
- Phone portrait uses a protected scrollport with the sticky order tracker. iPad landscape retains separate checklist scrolling. Enlarged image controls and completion notices respect the frame.
- Import, quantities, packing, storage keys and marketplace identity logic unchanged. Only the tracker placement media query changed in picker.js. Actual iOS Liquid Glass overlay behavior requires on-device verification.
- Cache version updated. Deploy to the same URL, then refresh/reopen.

PREVIOUS BEHAVIOR — v0.9.10
- PICK mode BrickLink marker: smaller type, tighter letter spacing and additional end padding. Order letter, marketplace name and color retained. PACK mode and picking logic unchanged.
- Cache version updated; existing progress storage keys unchanged.

PREVIOUS BEHAVIOR — v0.9.9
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

LOCAL VALIDATION — v0.9.11
Isolated Chromium, mocked localStorage, network blocked, simulated nonzero device safe-area insets. Compared same November 30 ZIP to v0.9.10: 91 picking rows, 33 packing groups, 4 lettered orders, identical records. Passed import, pick/undo, filters, completion notices, progress restoration, packing/undo, reset, and layout tests at 1133x744, 393x852, 430x932, 932x430, 852x393 and 667x375. Portrait/landscape rotation preserved picking progress and relocated the tracker. Actual iOS Safari/PWA and Liquid Glass rendering are pending.

V0.9.12 UPDATE
- Stronger extra clearance above/below the app (34/42 CSS px on touch devices, 28/36 in short landscape), added to OS safe areas. Settings offers Standard, Extra (+12 px per vertical edge), Maximum (+24). Stored separately from order progress.
- Short landscape keeps import, mode, filters, progress and order letters visible; session details, reset and help move into settings. Very short available viewports retain a sidebar scroll fallback.
- Uses the measured visual viewport height at normal zoom in addition to dynamic viewport units; text autosizing stabilized. Pinch zoom remains enabled.
- Actual iOS glass appearance must be verified on device. No changes to order parsing, quantities, grouping, or saved order keys.

LOCAL VALIDATION v0.9.12
Isolated Chromium with simulated safe area insets, mocked storage and blocked external requests: 6 viewport sizes (1133x744, 393x852, 430x932, 932x430, 852x393, 667x375), 91 rows and 33 packing groups and 4 lettered orders unchanged; picking, undo, filtering, completion, packing, reset, re-import, rotation, settings access and all clearance options tested. Standard clearance sidebar fits in tested short landscape sizes; larger clearance can require internal scrolling on short screens. Real iOS rendering and service-worker upgrade still need device testing.

LOCAL VALIDATION v0.9.13
Isolated Chromium, six viewport sizes with simulated safe-area insets and old Maximum clearance preference seeded: fixed approved top margin and equal 14px bottom/right margin inside safe areas verified. 91 picking rows, 33 packing groups, four lettered orders identical to v0.9.12. Import, pick/undo, filters, completion, progress restoration, pack/undo, reset, rotation, settings access and marketplace label clearance passed. No live iOS rendering or service-worker deployment test performed.
