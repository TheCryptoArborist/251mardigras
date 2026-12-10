import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import {
  buildCountdownCaption,
  buildCountdownCardUrl,
  buildCountdownShareUrl,
  createCountdownSnapshot,
  getSocietyCountdown
} from "../src/lib/countdown-share";
import { MOBILE_MYSTICS_BALL_COUNTDOWN as ball } from "../src/lib/mobile-mystics";

test("Mobile Mystics countdown targets the 7 PM Central callouts, not the 6 PM doors", () => {
  assert.equal(new Date(ball.event.startsAt).toISOString(), "2027-01-31T01:00:00.000Z");
  const doors = createCountdownSnapshot(Date.parse("2027-01-30T18:00:00-06:00"), ball.event);
  assert.deepEqual([doors.days, doors.hours, doors.minutes, doors.seconds, doors.expired], [0, 1, 0, 0, false]);
  assert.equal(createCountdownSnapshot(ball.event.startsAt - 1000, ball.event).seconds, 1);
  assert.equal(createCountdownSnapshot(ball.event.startsAt, ball.event).expired, true);
});

test("Mobile Mystics countdown shares use their own path, cards, and captions", () => {
  const snapshot = createCountdownSnapshot(Date.parse("2026-12-10T12:00:00-06:00"), ball.event);
  assert.equal(getSocietyCountdown("mobile-mystics"), ball);
  assert.equal(getSocietyCountdown("mobile-mystics", "fantasy-island"), undefined);
  assert.equal(getSocietyCountdown("mobile-mystics", null, "ball"), undefined);
  for (const platform of ["facebook", "x", "sms", "share"] as const) {
    const share = new URL(buildCountdownShareUrl(snapshot, platform));
    assert.equal(share.pathname, ball.path);
    assert.equal(share.searchParams.get("at"), String(snapshot.at));
  }
  const card = new URL(buildCountdownCardUrl(snapshot, "preview"), "https://mg251.xyz");
  assert.equal(card.searchParams.get("society"), "mobile-mystics");
  assert.match(buildCountdownCaption(snapshot, "instagram"), /Find Mobile Mystics on MG251\.xyz/);
  assert.doesNotMatch(buildCountdownCaption(snapshot, "facebook"), /Etruscans/);
});

test("the countdown artwork preserves the full flyer at its original aspect ratio", async () => {
  const { width, height, format } = await sharp(readFileSync(`public${ball.artwork}`)).metadata();
  assert.deepEqual({ width, height }, ball.artworkSize);
  assert.equal(format, "webp");
});
