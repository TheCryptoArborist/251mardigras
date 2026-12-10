import assert from "node:assert/strict";
import test from "node:test";
import {
  COUNTDOWN_CARD_SIZES,
  COUNTDOWN_SHARE_PLATFORMS,
  ETRUSCANS_BALL_COUNTDOWN,
  FANTASY_ISLAND_COUNTDOWN,
  buildCountdownCaption,
  buildCountdownCardUrl,
  buildCountdownShareUrl,
  createCountdownSnapshot,
  getCountdownCardFilename,
  getCountdownShareTitle,
  getSocietyCountdown,
  type CardFormat
} from "../src/lib/countdown-share";

const at = Date.parse("2026-12-10T02:00:00Z");
const ball = FANTASY_ISLAND_COUNTDOWN;
const themed = createCountdownSnapshot(at, ball.event);
const classic = createCountdownSnapshot(at, ETRUSCANS_BALL_COUNTDOWN.event);

test("the themed page and classic profile share the same scheduled ball time", () => {
  assert.equal(ball.event.startsAt, classic.event.startsAt);
  assert.equal(ball.event.startsAt, Date.parse(ball.targetDateTime));
  assert.equal(themed.days, 31);
  assert.equal(createCountdownSnapshot(ball.event.startsAt, ball.event).expired, true);
  assert.equal(getSocietyCountdown("etruscans", "fantasy-island"), ball);
  assert.equal(getSocietyCountdown("etruscans"), ETRUSCANS_BALL_COUNTDOWN);
  assert.equal(getSocietyCountdown("unknown", "fantasy-island"), undefined);
  assert.equal(getSocietyCountdown("etruscans", "unknown"), undefined);
});

test("Fantasy Island social, native and SMS links open the focused live countdown", () => {
  for (const source of [...COUNTDOWN_SHARE_PLATFORMS, "share", "sms"] as const) {
    const url = new URL(buildCountdownShareUrl(themed, source));
    assert.equal(url.pathname, ball.path);
    assert.equal(url.searchParams.get("at"), String(themed.at));
    assert.equal(url.searchParams.get("utm_source"), source);
  }
  assert.equal(new URL(buildCountdownShareUrl(classic)).pathname, ETRUSCANS_BALL_COUNTDOWN.path);
  assert.match(getCountdownShareTitle(themed), /Fantasy Island.*76th Etruscans/);
});

test("every share-card format identifies the event theme without changing the classic card", () => {
  for (const format of Object.keys(COUNTDOWN_CARD_SIZES) as CardFormat[]) {
    const themedCard = new URL(buildCountdownCardUrl(themed, format, true), "https://mg251.xyz");
    assert.equal(themedCard.searchParams.get("society"), "etruscans");
    assert.equal(themedCard.searchParams.get("theme"), "fantasy-island");
    assert.equal(themedCard.searchParams.get("format"), format);
    assert.equal(themedCard.searchParams.get("v"), "7");
    assert.equal(themedCard.searchParams.get("download"), "1");
    assert.match(getCountdownCardFilename(themed, format), /^mg251-etruscans-fantasy-island-/);
    const classicCard = new URL(buildCountdownCardUrl(classic, format), "https://mg251.xyz");
    assert.equal(classicCard.searchParams.has("theme"), false);
    assert.equal(classicCard.searchParams.get("v"), "6");
    assert.doesNotMatch(getCountdownCardFilename(classic, format), /fantasy-island/);
  }
});

test("themed captions include Fantasy Island and keep the established link behavior", () => {
  for (const platform of COUNTDOWN_SHARE_PLATFORMS) {
    const caption = buildCountdownCaption(themed, platform);
    assert.match(caption, /Fantasy Island/);
    assert.match(caption, /76th Etruscans Mystic Society Ball/);
    assert.match(caption, /8:00 PM CT/);
    assert.match(caption, /Countdown as of/);
    if (platform === "facebook" || platform === "x" || platform === "other") {
      assert.ok(caption.includes(buildCountdownShareUrl(themed, platform)));
    } else {
      assert.doesNotMatch(caption, /https?:\/\//);
    }
  }
});
