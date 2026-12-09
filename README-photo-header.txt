TAPEX — Abey's Beach Restaurant, photo header upgrade

1. Back up your current restaurant-hero.js and restaurant-hero.css.
2. Extract this ZIP into the project root (same folder as index.html).
3. Replace ONLY restaurant-hero.js and restaurant-hero.css. Merge the assets folder; do not delete existing assets.
4. Keep index.html, style.css, script.js (Step 08.9 or compatible), reviews.js, reviews.css and admin files unchanged.
5. Keep the existing restaurant-hero.css link and restaurant-hero.js script at the end of index.html.
6. Open the site using Live Server, hard refresh and reset zoom to 100%.
7. Test previous/next, pause/play, language changes, mobile width, and an optional cover set from the admin dashboard.

The new header shows branding and a photo panel side-by-side on desktop, stacked on mobile. Every photo keeps its aspect ratio and is shown in full (navy margins are intentional). Photos advance every six seconds, and the next image is prefetched after the current photo is displayed. A valid uploaded admin cover is still first, if present. No database change is required.

All 14 user-supplied photos are included at 800px width, WebP, with non-generative Lanczos resizing and light sharpening. Original detail is limited by 400px-wide sources. No new faces, food or scenery are generated. Obtain permission to publish photos with identifiable guests, and remove any unapproved photo name from originalPhotos in restaurant-hero.js before public deployment.

Verification: Node JavaScript syntax check and asset/path validation passed. Browser navigation was blocked in the test environment, so real browser behavior and live integration remain to be checked on your own Live Server.
