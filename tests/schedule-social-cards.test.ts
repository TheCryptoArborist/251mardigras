import assert from "node:assert/strict";
import { test } from "node:test";
import { getLocationSchedule, ALL_PARADE_LOCATIONS, filterScheduleByRoute } from "../src/lib/regional-parade-schedule";
import { paginateScheduleCards, zipScheduleCards } from "../src/lib/schedule-social-cards";
import { scheduleShareSelection } from "../src/lib/schedule-share";

for (const [name, schedule] of [
  ["city", getLocationSchedule(["mobile"])],
  ["regional", getLocationSchedule(ALL_PARADE_LOCATIONS)],
  ["route A", filterScheduleByRoute(getLocationSchedule(["mobile"]), "Route A")],
] as const) {
  for (const [scope, today] of [["full", "2027-02-08"], ["upcoming", "2027-02-08"]] as const) {
    test(`${name} ${scope}: preserves every selected parade, order, and date`, () => {
      const selection = scheduleShareSelection(schedule, today, scope);
      const pages = paginateScheduleCards(selection.days);
      assert.ok(pages.length);
      const actual = pages.flatMap((page) => page.days.flatMap((day) => day.parades.map(({ id }) => [day.date, id])));
      const expected = selection.days.flatMap((day) => day.parades.map(({ id }) => [day.date, id]));
      assert.deepEqual(actual, expected);
      assert.ok(actual.some(([, id]) => id === "comic-cowboys-2027"));
      assert.equal(new Set(pages.flatMap((page) => page.days.map((day) => day.date))).size, pages.flatMap((page) => page.days).length);
      for (const page of pages) assert.ok(page.days.reduce((h, day) => h + 52 + Math.ceil(day.parades.length / 2) * 88, 0) <= 886);
    });
  }
}
test("oversized future date continues without losing entries; empty selection produces no cards", () => {
  const day = getLocationSchedule(["mobile"]).days[0];
  const parades = Array.from({ length: 41 }, (_, index) => ({ ...day.parades[0], id: String(index) }));
  const pages = paginateScheduleCards([{ ...day, parades }]);
  assert.deepEqual(pages.flatMap((page) => page.days.flatMap((d) => d.parades)), parades);
  assert.equal(pages[0].days[0].continued, false);
  assert.equal(pages[1].days[0].continued, true);
  assert.deepEqual(paginateScheduleCards([]), []);
});
test("ZIP includes independent files and valid directory records", async () => {
  const files = [new File(["one"], "card-01.png"), new File(["two"], "card-02.png")];
  const zip = await zipScheduleCards(files);
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(bytes.length - 12, true), 2);
  const centralOffset = view.getUint32(bytes.length - 6, true);
  assert.equal(view.getUint32(centralOffset, true), 0x02014b50);
  assert.equal(zip.type, "application/zip");
});

test("regional parades include the corrected Saraland start and both pet parades", () => {
  const days = getLocationSchedule(ALL_PARADE_LOCATIONS).days;
  for (const [date, name, time] of [
    ["2027-02-06", "Krewe of Sparta", "12:00 PM"],
    ["2027-01-30", "Mystic Mutts of Revelry", "3:00 PM"],
    ["2027-02-08", "MoonPies on Main Kid and Pet Parade", "4:00 PM"],
    ["2027-02-08", "MoonPies on Main Float Parade", "6:00 PM"],
  ]) {
    const matches = days.find(day => day.date === date)?.parades.filter(p => p.name === name);
    assert.deepEqual(matches?.map(p => p.time), [time]);
  }
});
