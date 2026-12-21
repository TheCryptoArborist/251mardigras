import assert from "node:assert/strict";
import { test } from "node:test";
import { BOWL_CANCELLATION, isBowlCancellationNoticeActive } from "../src/lib/homepage-cancellation-notice";

test("the homepage cancellation notice has a fixed 48-hour lifetime", () => {
  const starts = Date.parse(BOWL_CANCELLATION.startsAt);
  const ends = Date.parse(BOWL_CANCELLATION.endsAt);
  assert.equal(ends - starts, 48 * 60 * 60 * 1000);
  assert.equal(isBowlCancellationNoticeActive(starts - 1), false);
  assert.equal(isBowlCancellationNoticeActive(starts), true);
  assert.equal(isBowlCancellationNoticeActive(ends - 1), true);
  assert.equal(isBowlCancellationNoticeActive(ends), false);
  assert.equal(isBowlCancellationNoticeActive(ends + 1), false);
  assert.equal(isBowlCancellationNoticeActive(NaN), false);
});
