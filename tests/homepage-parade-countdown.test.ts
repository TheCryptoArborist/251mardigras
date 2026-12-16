import assert from "node:assert/strict";
import test from "node:test";
import schedule from "../data/parade-schedule-2027.json";
import { buildCountdownCardUrl, buildCountdownShareUrl, createCountdownSnapshot } from "../src/lib/countdown-share";
import { createHomepageParadeEvents, getHomepageTodayParades, NEXT_MARDI_GRAS_DAY, selectHomepageCountdown } from "../src/lib/homepage-parade-countdown";

const events = createHomepageParadeEvents(schedule.days);
const starts = [...new Set(events.flatMap((event) => event.startsAt === null ? [] : [event.startsAt]))].sort((a, b) => a - b);

function nextAt(instant: number) {
  const state = selectHomepageCountdown(events, instant);
  assert.equal(state.kind, "parades");
  return state;
}

test("preseason counts down to Conde Cavaliers and switches precisely at its scheduled Central start", () => {
  const first = Date.parse("2027-01-22T18:30:00-06:00");
  assert.equal(nextAt(first - 1000).events[0].paradeId, "conde-cavaliers-2027");
  assert.equal(nextAt(first - 1000).remaining.seconds, 1);
  const next = nextAt(first);
  assert.equal(next.events[0].paradeId, "bayport-parading-society-2027");
  assert.equal(next.remaining.totalMilliseconds, Date.parse("2027-01-23T14:00:00-06:00") - first);
});

test("every published start is the upcoming countdown until precisely that instant; ties share one timer", () => {
  assert.equal(events.length, schedule.days.flatMap((day) => day.parades).length);
  for (const [index, start] of starts.entries()) {
    const before = nextAt(start - 1);
    assert.deepEqual(before.events.map((event) => event.paradeId), events.filter((event) => event.startsAt === start).map((event) => event.paradeId));
    assert.equal(before.remaining.totalMilliseconds, 1);
    if (index < starts.length - 1) {
      const after = nextAt(start);
      assert.equal(after.events[0].startsAt, starts[index + 1]);
      assert.ok(after.remaining.totalMilliseconds > 0);
    }
  }
  const tie = nextAt(Date.parse("2027-01-30T18:29:00-06:00"));
  assert.deepEqual(tie.events.map((event) => event.paradeId), ["maids-of-mirth-2027", "order-of-butterfly-maidens-2027"]);
  assert.deepEqual(tie.events.map((event) => event.route), ["Route G", "Route A"]);
});

test("cards and URLs identify each next parade, including both parades with simultaneous starts", () => {
  for (const start of starts) {
    for (const event of nextAt(start - 60000).events) {
      const snapshot = createCountdownSnapshot(start - 60000, event);
      const share = new URL(buildCountdownShareUrl(snapshot, "facebook"));
      const card = new URL(buildCountdownCardUrl(snapshot, "preview"), "https://mg251.xyz");
      assert.equal(share.pathname, `/schedule/${event.paradeId}`);
      assert.equal(card.searchParams.get("parade"), event.paradeId);
      assert.equal(snapshot.totalMilliseconds, 60000);
    }
  }
});

test("the last scheduled start rolls into the known 2028 Mardi Gras date, not an unannounced 2028 parade", () => {
  const final = Date.parse("2027-02-09T18:00:00-06:00");
  assert.equal(starts.at(-1), final);
  assert.equal(nextAt(final - 1).events[0].name, "Order of Myths");
  const state = selectHomepageCountdown(events, final);
  assert.equal(state.kind, "next-mardi-gras");
  assert.equal(NEXT_MARDI_GRAS_DAY.startsAt, Date.parse("2028-02-29T06:00:00Z"));
  assert.equal(state.remaining.totalMilliseconds, NEXT_MARDI_GRAS_DAY.startsAt - final);
  assert.equal(selectHomepageCountdown(events, NEXT_MARDI_GRAS_DAY.startsAt).kind, "schedule-pending");
  assert.equal(selectHomepageCountdown([], final).kind, "schedule-pending");
});

test("unknown times are not fabricated and today's lineup stays available after the day's final start", () => {
  const fixture = createHomepageParadeEvents([{ date: "2027-02-10", parades: [{ id: "future-tbd", name: "Future parade", time: "TBA", route: "Route A" }] }]);
  const final = starts.at(-1)!;
  assert.equal(selectHomepageCountdown([...events, ...fixture], final).kind, "awaiting-time");
  const after = Date.parse("2027-01-23T23:59:59-06:00");
  assert.equal(getHomepageTodayParades(events, after).length, 4);
  assert.equal(getHomepageTodayParades(events, after + 1000).length, 0);
  assert.equal(nextAt(after).events[0].name, "Order of Polka Dots");
});
