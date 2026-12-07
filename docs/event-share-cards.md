# Event share cards

The Share button on public community-event pages creates a PNG from the current approved event record. It does not publish a social post.

## Designs and artwork

- Flyer is selected automatically when `flyerUrl` or `eventArtworkUrl` exists. A complete flyer takes priority over event artwork. Original proportions, colors, and all image content are retained.
- Classic uses the event's organization logo or an exact match in the existing society logo catalog. The MG251 tree logo is the final fallback.
- A missing or unsupported image produces a complete fallback card. The share dialog explains the fallback.
- Square (1080 × 1080), portrait (1080 × 1350), Story (1080 × 1920), and link-preview (1200 × 630) sizes are available on each platform tab.
- Added framing is purple and gold. Original organizer artwork is not recolored.

## Details and destinations

Cards include the published title, host, date/time, venue, concise pricing when available, and a QR code for the canonical event page. Long or uncertain pricing directs visitors to the listing rather than extracting an incomplete price.

Today, Tomorrow, This weekend, and Event ended use America/Chicago. The absolute published date remains visible. Downloaded cards are snapshots; regenerate an image to update its relative badge.

An optional `eventStatus` on the approved record supports `scheduled`, `cancelled`, `postponed`, and `sold-out`. Set these only from organizer-confirmed information. This is separate from the moderation `status`. The existing append-only publisher remains unchanged; status corrections follow the existing source-review workflow.

Copied links retain existing platform analytics parameters. QR codes use the same event destination without those parameters. Facebook/X link previews use the event's default design. To post the selected Classic PNG, save or share the image itself.

## Updates and rendering

`/api/events/[eventId]/share-card` accepts `format`, `style`, `download`, and `v`. It only resolves approved public records; image sources cannot be selected by arbitrary request parameters. Schedule-only ball records remain excluded.

The image URL includes a content fingerprint, Central calendar date, and rendered status, so event corrections and time-sensitive changes receive a fresh preview URL. Browser/CDN responses cache briefly; third-party social apps may retain their own cached previews.

Local image paths are restricted to the approved artwork directories, and remote images to the existing Jotform upload hosts with matching-path redirects. Byte/pixel limits and decoding checks apply before rendering. PNG, JPEG, WebP, and trusted local SVG are supported. Next's output tracing includes the local assets needed by the deployed renderer.

## Verification

Run the sharing regression checks with:

```sh
node --import tsx --test tests/community-event-share.test.ts tests/countdown-share.test.ts tests/parade-share.test.ts
npm run build
```

When changing layout or artwork loading, render a tall flyer, wide flyer, square flyer, WebP flyer, SVG/WebP society logo, and missing-art fallback. Check exported dimensions, complete artwork, long event details, and decode the added QR from the exported PNG. Check the dialog's style/format changes, download, copy actions, keyboard dismissal, and focus restoration in a hosted preview.
