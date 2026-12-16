import assert from "node:assert/strict";
import { chromium, devices } from "playwright";

// Run against a local Next.js server: MG251_TEST_ORIGIN=http://localhost:3000
// This test simulates dated clocks without sending social posts or incrementing
// the visitor counter. Shared card requests are checked by event ID.
const origin = process.env.MG251_TEST_ORIGIN ?? "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const phone = { ...devices["iPhone 13"] };
  delete phone.defaultBrowserType;
  const context = await browser.newContext(phone);
  const page = await context.newPage();
  await page.route("**/api/visitor-count", (route) => route.fulfill({ json: { ok: false, total: null } }));
  await page.route("**/api/countdown-card?*", (route) => {
    const url = new URL(route.request().url());
    // A future simulated browser clock differs from the server clock. Stub
    // the image request here; pure tests check trusted snapshot resolution.
    return route.fulfill({ status: 200, contentType: "image/png", headers: {
      "X-Countdown-Snapshot-At": url.searchParams.get("at"),
      "X-Countdown-Parade-Id": url.searchParams.get("parade")
    }, body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2sAAAAASUVORK5CYII=", "base64") });
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date("2027-01-22T18:29:59-06:00"));
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  const panel = page.locator("#mardi-gras-countdown");
  await panel.getByRole("link", { name: "Conde Cavaliers", exact: true }).waitFor();
  await panel.getByRole("timer", { name: "0 days, 0 hours, 0 minutes, 1 seconds remaining" }).waitFor();
  for (const width of [320, 390, 430, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth + 1), `countdown overflow at ${width}px`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `page overflow at ${width}px`);
    assert(await panel.getByRole("timer").evaluate((el) => {
      const units = [...el.children].map((child) => child.getBoundingClientRect());
      return units.length === 4 && units.every((unit) => unit.top === units[0].top && unit.width > 0);
    }), `timer units wrap at ${width}px`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await panel.evaluate((el) => el.getBoundingClientRect().top < document.querySelector('[aria-label="Start planning"]').getBoundingClientRect().top), "countdown above start-planning actions");

  // The clock advances on the same open page and selects the next parade.
  await page.clock.setFixedTime(new Date("2027-01-22T18:30:00-06:00"));
  await panel.getByRole("link", { name: "Bayport Parading Society", exact: true }).waitFor();
  assert(!(await panel.getByRole("link", { name: "Conde Cavaliers", exact: true }).isVisible()));
  const request = page.waitForRequest((req) => req.url().includes("/api/countdown-card?") && new URL(req.url()).searchParams.get("parade") === "bayport-parading-society-2027");
  await panel.getByRole("button", { name: "Share Bayport Parading Society countdown" }).click();
  await request;
  const dialog = page.getByRole("dialog", { name: "Share this parade" });
  await dialog.waitFor();
  assert.match(await dialog.getByRole("textbox", { name: "Facebook post" }).inputValue(), /Bayport Parading Society/);
  await dialog.getByRole("button", { name: "Close parade sharing" }).click();

  await page.clock.setFixedTime(new Date("2027-01-30T18:29:59-06:00"));
  await panel.getByRole("link", { name: "Maids of Mirth", exact: true }).waitFor();
  assert(await panel.getByRole("link", { name: "Order of Butterfly Maidens", exact: true }).isVisible());
  assert.equal(await panel.getByRole("button", { name: /Share .* countdown/ }).count(), 2);
  assert(await panel.getByRole("link", { name: "Route maps", exact: true }).isVisible());
  await page.clock.setFixedTime(new Date("2027-01-30T18:30:00-06:00"));
  await panel.getByRole("link", { name: "Krewe of Marry Mates", exact: true }).waitFor();

  await page.clock.setFixedTime(new Date("2027-02-09T17:59:59-06:00"));
  await panel.getByRole("link", { name: "Order of Myths", exact: true }).waitFor();
  await page.clock.setFixedTime(new Date("2027-02-09T18:00:00-06:00"));
  await panel.getByRole("heading", { name: "Mardi Gras Day 2028" }).waitFor();
  assert(await panel.getByText("Tuesday, February 29, 2028").isVisible());
  assert(await panel.getByRole("link", { name: /Today's full parade lineup/ }).isVisible());
  assert.deepEqual(errors, []);
  console.log("PASS: responsive countdown, no-refresh rollover, share target, simultaneous starts, and 2028 fallback.");
  await context.close();
} finally {
  await browser.close();
}
