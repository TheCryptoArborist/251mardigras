import assert from "node:assert/strict";
import test from "node:test";
import schedule from "../data/parade-schedule-2027.json";
import { getApprovedCommunityEvents } from "../src/lib/community-events";
import { getDowntownDiscoveries, mobileDateKey, paradeRoutePdf, selectParadeDay } from "../src/lib/parade-day-discovery";

test("preseason points to the first City schedule date and its specific route", () => {
  const selected = selectParadeDay(schedule.days, new Date("2026-12-13T15:00:00Z"))!;
  assert.equal(selected.todayLineup, false);
  assert.equal(selected.featured.paradeId, "conde-cavaliers-2027");
  assert.equal(paradeRoutePdf(selected.featured.route), "/api/route-maps/a");
  assert.equal(paradeRoutePdf("Shortened Route A"), null);
});

test("parade-day view uses Mobile time and retains today's lineup after starts pass", () => {
  const sameDay = selectParadeDay(schedule.days, new Date("2027-01-23T23:30:00-06:00"))!;
  assert.equal(sameDay.todayLineup, true);
  assert.equal(sameDay.day.date, "2027-01-23");
  assert.equal(sameDay.lineup.length, 4);
  assert.equal(mobileDateKey(new Date("2027-01-24T05:30:00Z")), "2027-01-23");
  assert.equal(selectParadeDay(schedule.days, new Date("2027-03-01T18:00:00Z")), null);
});

test("downtown same-day list excludes the current special parade and retains business and community activity", () => {
  const events = getApprovedCommunityEvents();
  const selected = getDowntownDiscoveries(events, { date: "2027-01-29", excludeParade: { id: "sample", name: "Senior Bowl Mardi Gras Player Parade" } });
  assert.ok(selected.some((event) => event.slug === "senior-bowl-friday-night-street-party-2027" || event.title.includes("The Revivalists")));
  assert.ok(!selected.some((event) => event.title === "Senior Bowl Mardi Gras Player Parade"));
  assert.ok(!getDowntownDiscoveries(events, { date: "2027-01-23" }).some((event) => event.title === "Purple Reign"));
});

test("unapproved, cancelled, postponed, private, or expired events cannot fill homepage slots", () => {
  const event = getApprovedCommunityEvents().find((entry) => entry.title.includes("Greer’s Markets"))!;
  const testEvents = [
    event,
    { ...event, id: "test-pending", status: "pending" },
    { ...event, id: "test-cancelled", eventStatus: "cancelled" },
    { ...event, id: "test-postponed", eventStatus: "postponed" },
    { ...event, id: "test-restricted", ballVisibility: "date-only" },
    { ...event, id: "test-expired", endDateTime: "2026-12-01T00:00:00Z" }
  ];
  assert.deepEqual(getDowntownDiscoveries(testEvents, { now: new Date("2026-12-13T00:00:00Z") }).map((x) => x.id), [event.id]);
});
