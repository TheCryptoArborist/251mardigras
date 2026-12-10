import assert from "node:assert/strict";
import test from "node:test";
import {
  COUNTDOWN_CARD_SIZES,
  COUNTDOWN_PLATFORM_PRESETS,
  ETRUSCANS_BALL_COUNTDOWN,
  buildCountdownCaption,
  buildCountdownCardUrl,
  buildCountdownShareUrl,
  createCountdownSnapshot,
  getCountdownCardFilename,
  getSocietyCountdown,
  parseCountdownSnapshot,
  type CardFormat,
  type SharePlatform
} from "../src/lib/countdown-share";

const { event, path } = ETRUSCANS_BALL_COUNTDOWN;
const now = Date.parse("2026-12-10T02:00:00Z");
const snapshot = createCountdownSnapshot(now, event);

test("Etruscans countdown shares use the society's ball time, profile and captured instant", () => {
  assert.equal(event.startsAt, Date.parse("2027-01-10T02:00:00Z"));
  assert.equal(snapshot.days, 31);
  const url = new URL(buildCountdownShareUrl(snapshot, "facebook"));
  assert.equal(url.pathname, path);
  assert.equal(url.origin, "https://mg251.xyz");
  assert.equal(url.searchParams.get("utm_campaign"), "society_countdown");
  assert.deepEqual(parseCountdownSnapshot(url.searchParams.get("at")!, now, event), snapshot);
  assert.equal(getSocietyCountdown("etruscans"), ETRUSCANS_BALL_COUNTDOWN);
  for (const id of ["", "__proto__", "constructor", "../etruscans", "unknown"]) assert.equal(getSocietyCountdown(id), undefined);
});

test("all card formats preserve the society and snapshot in image URLs and filenames", () => {
  for (const format of Object.keys(COUNTDOWN_CARD_SIZES) as CardFormat[]) {
    const url = new URL(buildCountdownCardUrl(snapshot, format, true), "https://mg251.xyz");
    assert.equal(url.pathname, "/api/countdown-card");
    assert.equal(url.searchParams.get("format"), format);
    assert.equal(url.searchParams.get("at"), String(snapshot.at));
    assert.equal(url.searchParams.get("society"), "etruscans");
    assert.equal(url.searchParams.has("parade"), false);
    assert.equal(url.searchParams.get("download"), "1");
    assert.match(getCountdownCardFilename(snapshot, format), /^mg251-etruscans-31d-0h-0m-.+\.png$/);
  }
});

test("society captions name the ball and never imply parade coverage", () => {
  for (const platform of Object.keys(COUNTDOWN_PLATFORM_PRESETS) as SharePlatform[]) {
    for (const state of [snapshot, createCountdownSnapshot(event.startsAt, event)]) {
      const caption = buildCountdownCaption(state, platform);
      assert.match(caption, /76th Etruscans Mystic Society Ball/);
      assert.match(caption, /Jan(?:uary|\.)? 9, 2027 • 8:00 PM CT/);
      assert.ok(caption.includes(state.dateLabel));
      assert.equal(caption.includes("until"), !state.expired);
      assert.doesNotMatch(caption, /parade|youtube|live coverage/i);
      if (COUNTDOWN_PLATFORM_PRESETS[platform].includeLinkInCaption) {
        assert.ok(caption.includes(buildCountdownShareUrl(state, platform)));
      } else {
        assert.doesNotMatch(caption, /https?:/);
      }
    }
  }
});
