# News and social clicks

The News link opens /news. The home page requests the Facebook Page Plugin only after someone chooses to view it. The News page loads it as it approaches the viewport. The direct Facebook link remains usable independently. The frame is hosted by Facebook and may be blocked by browser settings. Changing FACEBOOK_PAGE in src/lib/social-links.ts updates the timeline and direct links together.

## Counting

The client sends a best-effort POST to /api/social-clicks. It sends one allowlisted key per activation and never waits for a response before following a link. The handler stores daily totals in the site's private Netlify Blobs store named mg251-social-clicks. Each key is a Central calendar date in YYYY-MM-DD format. Download the day's JSON object in the site's Blobs viewer to see totals. An example entry is `"schedule/content/Facebook": 18`, meaning 18 Facebook link activations in schedule content that day.

The parts are source page category, placement, and destination. Sum Facebook across all rows to count Facebook link clicks. News counts internal navigation. Timeline counts opening the home page timeline. Neither of those measures an outbound click. The app stores no visitor IDs, raw paths, query strings, addresses or individual click histories. In-frame actions, follows and post views are outside this counter. Disabled JavaScript, blockers, concurrent write failures, automated clicks or repeat clicks can affect totals.

On production GET returns 404. Test counts are in memory only when developing or when the local process runs with MG251_LOCAL_PREVIEW=1. Do not set that flag on Netlify.

## Local review

Run npm ci and npm run build. Set MG251_LOCAL_PREVIEW=1 for the local server process and run `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3271`. Set CHROMIUM_PATH to a local Chrome executable if Playwright does not have Chromium installed. Run `node tests/news-browser.mjs` to test the local site at five viewport widths. The automated test deliberately blocks third-party frames and verifies the direct path to the Page.
