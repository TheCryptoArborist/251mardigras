import assert from "node:assert/strict";
import test from "node:test";
import { ETRUSCANS_BALL_COUNTDOWN, FANTASY_ISLAND_COUNTDOWN, getTimeRemaining } from "../src/lib/countdown-share";
import { ETRUSCANS_2028_MILESTONES, ETRUSCANS_2028_PATH, formatEtruscansMilestone } from "../src/lib/etruscans-2028";

const [ball, reveal] = ETRUSCANS_2028_MILESTONES;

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
