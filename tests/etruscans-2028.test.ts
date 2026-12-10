import assert from "node:assert/strict";
import test from "node:test";
import { COUNTDOWN_CARD_SIZES, ETRUSCANS_2028_COUNTDOWNS, ETRUSCANS_BALL_COUNTDOWN, FANTASY_ISLAND_COUNTDOWN, buildCountdownCaption, buildCountdownCardUrl, buildCountdownShareUrl, createCountdownSnapshot, getCountdownCardFilename, getSocietyCountdown, getTimeRemaining, type CardFormat } from "../src/lib/countdown-share";
import { ETRUSCANS_2028_MILESTONES, ETRUSCANS_2028_PATH, formatEtruscansMilestone } from "../src/lib/etruscans-2028";

const [reveal, ball] = ETRUSCANS_2028_MILESTONES;

test("the new countdown is separate from the 2027 society and Fantasy Island pages", () => {
  assert.ok(ETRUSCANS_2028_PATH.startsWith(ETRUSCANS_BALL_COUNTDOWN.path + "/"));
  assert.notEqual(ETRUSCANS_2028_PATH, FANTASY_ISLAND_COUNTDOWN.path);
  assert.equal(ETRUSCANS_BALL_COUNTDOWN.targetDateTime, "2027-01-09T20:00:00-06:00");
});

test("both upcoming milestones use the right Central Time offsets", () => {
  assert.equal(new Date(reveal.dateTime).toISOString(), "2027-04-09T00:00:00.000Z");
  assert.equal(new Date(ball.dateTime).toISOString(), "2028-01-30T02:00:00.000Z");
  assert.deepEqual(formatEtruscansMilestone(reveal.dateTime), {
    dateLabel: "Thursday, April 8, 2027",
    timeLabel: "7:00 PM CT"
  });
  assert.deepEqual(formatEtruscansMilestone(ball.dateTime), {
    dateLabel: "Saturday, January 29, 2028",
    timeLabel: "8:00 PM CT"
  });
});

test("timers count in four units and the theme reveal expires independently of the ball timer", () => {
  const revealsAt = Date.parse(reveal.dateTime);
  const ballStartsAt = Date.parse(ball.dateTime);
  const totalMilliseconds = ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
  assert.deepEqual(getTimeRemaining(revealsAt - totalMilliseconds, revealsAt), {
    totalMilliseconds,
    days: 2,
    hours: 3,
    minutes: 4,
    seconds: 5
  });
  assert.equal(getTimeRemaining(revealsAt + 1000, revealsAt).totalMilliseconds, 0);
  assert.ok(getTimeRemaining(revealsAt + 1000, ballStartsAt).days > 200);
  assert.equal(getTimeRemaining(ballStartsAt, ballStartsAt).totalMilliseconds, 0);
});


test("the theme reveal comes first and each milestone has a separate crest-only card", () => {
  assert.deepEqual(ETRUSCANS_2028_COUNTDOWNS.map(({ id }) => id), ["theme-reveal", "ball"]);
  const at = Date.parse("2026-12-10T04:12:00Z");
  for (const countdown of ETRUSCANS_2028_COUNTDOWNS) {
    const { id, event } = countdown;
    const snapshot = createCountdownSnapshot(at, event);
    assert.equal(getSocietyCountdown("etruscans", null, id), countdown);
    assert.equal(countdown.logoPath, ETRUSCANS_BALL_COUNTDOWN.logoPath);
    assert.equal("artwork" in countdown, false);
    for (const source of ["facebook", "x", "share", "sms"] as const) {
      const url = new URL(buildCountdownShareUrl(snapshot, source));
      assert.equal(url.pathname, ETRUSCANS_2028_PATH);
      assert.equal(url.searchParams.get("milestone"), id);
      assert.equal(url.searchParams.get("at"), String(snapshot.at));
      assert.equal(url.searchParams.get("utm_source"), source);
    }
    for (const format of Object.keys(COUNTDOWN_CARD_SIZES) as CardFormat[]) {
      const card = new URL(buildCountdownCardUrl(snapshot, format, true), "https://mg251.xyz");
      assert.equal(card.searchParams.get("society"), "etruscans");
      assert.equal(card.searchParams.get("milestone"), id);
      assert.equal(card.searchParams.get("format"), format);
      assert.equal(card.searchParams.has("theme"), false);
      assert.match(getCountdownCardFilename(snapshot, format), new RegExp(`^mg251-etruscans-2028-${id}-`));
    }
    assert.ok(buildCountdownCaption(snapshot, "facebook").includes(event.name));
    assert.ok(buildCountdownCaption(snapshot, "facebook").includes(event.timeLabel));
    assert.doesNotMatch(buildCountdownCaption(snapshot, "facebook"), /Fantasy Island/);
  }
  assert.equal(getSocietyCountdown("etruscans", null, "other"), undefined);
  assert.equal(getSocietyCountdown("etruscans", "fantasy-island", "ball"), undefined);
  assert.equal(getSocietyCountdown("etruscans", "fantasy-island"), FANTASY_ISLAND_COUNTDOWN);
});
