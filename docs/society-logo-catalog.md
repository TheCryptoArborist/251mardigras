# MG251 society logo catalog

The reusable backend asset index is `data/society-logo-catalog.json`. It is a source-data file, not a new public page or API. The existing image files remain in `public/images/profile-studio/societies/` so the profile studio and all current URLs keep working.

## Inventory

- 58 entries from Mobile Mask's Mobile and Baldwin County parading groups directory, checked December 16, 2026.
- All 58 have an existing local image file from the November 11, 2026 profile-studio import (US local November 10).
- One additional, previously supplied Etruscans emblem is indexed separately.
- Three externally verified society emblems (Dec. 16, 2026) are indexed separately: Order of Pan, The Athenian Civic & Social Club, Inc., and Queens with Dreams. Public society profile artwork was corroborated against event materials or the official Linktree; downloaded source SHA-256, URLs, local image dimensions, and Git blob SHA are recorded. Le Mardi Gras of Royalty remains without an independently verified permanent emblem; the existing annual ball flyer is not a substitute. Direct permission status is not independently recorded.
- Four existing ball-calendar/directory images are now indexed separately: Carnival Royales (previously published organization crest), Krewe of Phoenix, Krewe of Serendipity, and Los Toros Bravos. All four public MG251 asset files were visually reviewed and matched against their Git blob SHA. Krewe of Phoenix, Krewe of Serendipity and Los Toros Bravos have since been confirmed against their official organization websites (Dec. 16, 2026); the higher-resolution Phoenix and Serendipity marks and the complete Los Toros Bravos emblem now resolve through the central catalog for all relevant listings. Previous directory paths remain intact. They are not part of the 58-image Mobile Mask audit.
- One verified association emblem: Mobile Carnival Association, from the official website header; the official event page confirms the Floral and King Felix III parades are MCA events. It is explicitly mapped to those three parade schedule listings, not to MAMGA. The catalog now indexes 67 images. The MLK Business & Civic/Krewe of the Avenue directory artwork remains pending because it is generic mask artwork rather than a demonstrably permanent organization emblem.
- The directory does not include every active society, particularly non-parading societies. The ball society roster is maintained separately.

Each entry has a stable ID, display name, local file path, local Git blob SHA, source page and image URL (where available), source-reported dimensions, and a review/permission status. The December 16, 2026 content audit downloaded all 58 current directory images, verified every deployed MG251 file against its repository Git blob SHA, and compared the designs through normalized RGB differences, perceptual hashes, and side-by-side visual inspection. All 58 matched; no image replacement was necessary. Two larger originals were served as 1536px responsive variants. Source hashes and the matching local file hashes are recorded per entry.

## Using the catalog

Look up the society by stable `id` (e.g. `society:mobile-mystics`). For future event or share-card work, select its `localAssetPath` only after checking the asset's identity and appropriate public-use permission. Do not replace an explicitly supplied organization logo or an organizer-approved event image. The source inventory includes group, association, procession and place images; not all are official society marks. The Dauphin Island People's Parade reference is place branding, not a verified society crest. Northside Merchants Association and Order of Myths use photographs in the source directory; those references are flagged for replacement with official organization emblems when obtained. The MAMGA asset is intentionally labeled MAMGA, with Elexis I Motorcade recorded as its directory name.

A `public-source-candidate` status means the reference was found in a public directory, not that the society approved republication. Record direct society confirmation and permission as they become available.

## Updating

Review the publicly linked organization directory, compare source images with existing local assets, record any new/replaced source references and dates, and preserve the best society-supplied artwork. Never use annual ball or parade theme art as the permanent society mark. Preserve existing image paths for backward compatibility. Do not overwrite files automatically from third-party sources or crawl restricted directory listings. If one of the linked assets is unavailable, retain the last known local file and record the limitation.

The City and regional parade schedules, published ball calendar, ball detail pages, and society-submission directory resolve eligible emblems through `src/lib/parade-society-logos.ts`. Published ball organization logos that are distinct from event artwork/flyers take precedence over the catalog fallback. Date-only ball listings keep their original limited presentation; schedule-only listings retain their existing publication restrictions. The annual ball artwork remains separate. No new runtime dependencies are required.
