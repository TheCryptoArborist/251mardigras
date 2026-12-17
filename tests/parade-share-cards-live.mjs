import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.env.MG251_BASE_URL ?? "https://mg251.xyz";
const sizes = { preview: [1200, 630], feed: [1080, 1350], square: [1080, 1080], story: [1080, 1920] };
const at = 1797465600; // Fixed snapshot before the 2027 parade season.
const logoPath = "/images/profile-studio/societies/mobile-mystics.webp";

async function checkCard(parade, format, emblem, download = false) {
  const url = new URL("/api/countdown-card", base);
  url.search = new URLSearchParams({ parade, format, at: String(at), v: "8", ...(download ? { download: "1" } : {}) });
  const response = await fetch(url);
  assert.equal(response.status, 200, `${parade} ${format}`);
  assert.match(response.headers.get("content-type"), /^image\/png/);
  assert.equal(response.headers.get("X-Countdown-Parade-Id"), parade);
  assert.equal(response.headers.get("X-Countdown-Parade-Logo"), emblem);
  assert.equal(response.headers.get("X-Countdown-Snapshot-At"), String(at));
  if (download) assert.match(response.headers.get("content-disposition"), new RegExp(`attachment; filename="mg251-${parade}-`));
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], sizes[format]);
}

test("individual parade share cards resolve their verified logo in all four formats", async () => {
  for (const format of Object.keys(sizes)) await checkCard("mobile-mystics-2027", format, logoPath, format === "feed");
});

test("association alias and missing-logo fallback render correctly", async () => {
  await checkCard("king-felix-iii-lundi-gras-2027", "preview", "/images/profile-studio/societies/mobile-carnival-association.webp");
  for (const format of Object.keys(sizes)) await checkCard("order-of-myths-2027", format, "none");
});

test("social link preview uses the updated landscape image with the same event and freeze time", async () => {
  const url = new URL("/schedule/mobile-mystics-2027", base);
  url.searchParams.set("at", String(at));
  const response = await fetch(url, { headers: { "User-Agent": "facebookexternalhit/1.1" } });
  assert.equal(response.status, 200);
  const html = await response.text();
  const tag = html.match(/<meta property="og:image" content="([^"]+)"/);
  assert.ok(tag, "Missing og:image");
  const image = new URL(tag[1].replace(/&amp;/g, "&"));
  assert.equal(image.pathname, "/api/countdown-card");
  assert.equal(image.searchParams.get("parade"), "mobile-mystics-2027");
  assert.equal(image.searchParams.get("format"), "preview");
  assert.equal(image.searchParams.get("at"), String(at));
  assert.equal(image.searchParams.get("v"), "8");
});
