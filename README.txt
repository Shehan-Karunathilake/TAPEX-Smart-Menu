TAPEX SMART MENU PRO — Abey's Beach Restaurant photo upgrade

1. Extract this ZIP. Copy restaurant-hero.css, restaurant-hero.js and assets/ into your existing TAPEX-Smart-Menu project root. Merge folders; do not replace existing unrelated assets.
2. In index.html, add after reviews.css:
   <link rel="stylesheet" href="restaurant-hero.css">
3. At the bottom of index.html, add immediately after reviews.js:
   <script src="restaurant-hero.js"></script>
4. Save, restart Live Server if necessary, and hard refresh (Ctrl+Shift+R). Test at 100% zoom and phone widths. The existing reviews.js, script.js, admin files and database are unchanged.
5. Four photos rotate every six seconds, with a separate pause/play button. Language and engagement controls are moved into the header. The existing engagement links remain hidden when their database values are blank. The Google review carousel stays below the header.
6. Food photos are supplied for manual upload via Admin Dashboard only after confirming the corresponding dishes and permission to publish. Original files are preserved; watermarks are not removed. The rice dish cannot be identified precisely from the picture alone. No photo with prominent guests is included. Confirm publication rights for all photos.
7. reference/menu-price-check.txt is an unverified checklist, NOT a final menu. Confirm against the owner's current full menu before changing live prices. No database data has been changed.

Test notes: JavaScript syntax checked with Node. Not run against your actual project or Supabase. Images supplied are small originals, so large desktop crops may look soft. Static photo paths are used for this restaurant; future admin-editable gallery storage is a separate feature.
