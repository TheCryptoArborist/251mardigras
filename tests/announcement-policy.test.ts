import assert from "node:assert/strict";
import { test } from "node:test";
import { homepageAnnouncementMode, isAnnouncementActive, HOMEPAGE_FULL_SIZE_MS } from "../src/lib/announcement-policy";
import { MLK_CONSTRUCTION } from "../src/lib/mlk-construction-notice";

const window = { startsAt: "2026-12-21T12:00:00-06:00", endsAt: "2026-12-30T12:00:00-06:00" };
const start = Date.parse(window.startsAt);
const end = Date.parse(window.endsAt);
test("full size is capped at precisely 48 hours and defaults to compact", () => {
  assert.equal(homepageAnnouncementMode(window, start - 1), "hidden");
  assert.equal(homepageAnnouncementMode(window, start), "full");
  assert.equal(homepageAnnouncementMode(window, start + HOMEPAGE_FULL_SIZE_MS - 1), "full");
  assert.equal(homepageAnnouncementMode(window, start + HOMEPAGE_FULL_SIZE_MS), "compact");
  assert.equal(homepageAnnouncementMode(window, end), "hidden");
  assert.equal(homepageAnnouncementMode(window, NaN), "hidden");
});
test("earlier configurable cutoffs and hide-after-full are respected", () => {
  assert.equal(homepageAnnouncementMode({ ...window, fullSizeUntil: new Date(start + 1).toISOString() }, start + 1), "compact");
  assert.equal(homepageAnnouncementMode({ ...window, afterFullSize: "hidden" }, start + HOMEPAGE_FULL_SIZE_MS), "hidden");
  assert.equal(homepageAnnouncementMode({ ...window, endsAt: new Date(start + 1).toISOString() }, start + 1), "hidden");
  assert.equal(homepageAnnouncementMode({ ...window, fullSizeUntil: window.endsAt }, start + HOMEPAGE_FULL_SIZE_MS), "compact");
});
test("MLK is never on the homepage, but remains relevant through Mardi Gras Day", () => {
  assert.equal(homepageAnnouncementMode(MLK_CONSTRUCTION, start), "hidden");
  assert.equal(isAnnouncementActive(MLK_CONSTRUCTION, Date.parse("2027-02-09T23:59:59-06:00")), true);
  assert.equal(isAnnouncementActive(MLK_CONSTRUCTION, Date.parse(MLK_CONSTRUCTION.endsAt)), false);
});
