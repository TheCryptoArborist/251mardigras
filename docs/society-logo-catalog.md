# MG251 society logo catalog

The reusable backend asset index is `data/society-logo-catalog.json`. It is a source-data file, not a new public page or API. The existing image files remain in `public/images/profile-studio/societies/` so the profile studio and all current URLs keep working.

## Inventory

- 58 entries from Mobile Mask's Mobile and Baldwin County parading groups directory, checked December 16, 2026.
- All 58 have an existing local image file from the November 11, 2026 profile-studio import (US local November 10).
- One additional, previously supplied Etruscans emblem is indexed separately.
- The directory does not include every active society, particularly non-parading societies. The ball society roster is maintained separately.

Each entry has a stable ID, display name, local file path, local Git blob SHA, source page and image URL (where available), source-reported dimensions, and a review/permission status. The December 16, 2026 content audit downloaded all 58 current directory images, verified every deployed MG251 file against its repository Git blob SHA, and compared the designs through normalized RGB differences, perceptual hashes, and side-by-side visual inspection. All 58 matched; no image replacement was necessary. Two larger originals were served as 1536px responsive variants. Source hashes and the matching local file hashes are recorded per entry.

## Using the catalog

Look up the society by stable `id` (e.g. `society:mobile-mystics`). For future event or share-card work, select its `localAssetPath` only after checking the asset's identity and appropriate public-use permission. Do not replace an explicitly supplied organization logo or an organizer-approved event image. The source inventory includes group, association, procession and place images; not all are official society marks. The Dauphin Island People's Parade reference is place branding, not a verified society crest. Northside Merchants Association and Order of Myths use photographs in the source directory; those references are flagged for replacement with official organization emblems when obtained. The MAMGA asset is intentionally labeled MAMGA, with Elexis I Motorcade recorded as its directory name.

A `public-source-candidate` status means the reference was found in a public directory, not that the society approved republication. Record direct society confirmation and permission as they become available.

## Updating

Review the publicly linked organization directory, compare source images with existing local assets, record any new/replaced source references and dates, and preserve the best society-supplied artwork. Never use annual ball or parade theme art as the permanent society mark. Preserve existing image paths for backward compatibility. Do not overwrite files automatically from third-party sources or crawl restricted directory listings. If one of the linked assets is unavailable, retain the last known local file and record the limitation.

The current catalog introduces no new public-facing content or runtime dependencies.
