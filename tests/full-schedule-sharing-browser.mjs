import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium, devices } from "playwright";

// Run against a Next.js server or deployment. The OS share sheet is stubbed;
// no posts, messages or emails are sent.
const origin = process.env.MG251_TEST_ORIGIN ?? "http://localhost:3000";
const canonical = "https://mg251.xyz/schedule";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});

try {
  const profiles = [
    { name: "Windows", device: devices["Desktop Edge"], native: "file", clipboard: true, help: /Download the PNG to save/ },
    { name: "iPhone", device: devices["iPhone 13"], native: "file", clipboard: true, help: /To save to Photos/ },
    { name: "Android", device: devices["Pixel 7"], native: "link", clipboard: false, help: /press and hold it to save it/ },
    { name: "Desktop without Web Share", device: devices["Desktop Chrome"], native: false, clipboard: false, help: /Download the PNG to save/ },
  ];
  for (const profile of profiles) {
    const { defaultBrowserType, ...device } = profile.device;
    const context = await browser.newContext({ ...device, acceptDownloads: true });
    await context.addInitScript(({ native, clipboard }) => {
      window.shares = [];
      window.copied = [];
      Object.defineProperties(navigator, {
        share: { value: native ? async ({ files, url }) => {
          if (window.cancelShare) throw new DOMException("Canceled", "AbortError");
          window.shares.push({ url, files: files?.map(({ name, type, size }) => ({ name, type, size })) });
        } : undefined },
        canShare: { value: ({ files }) => !files || native === "file" },
        clipboard: { value: { writeText: async (value) => {
          if (!clipboard) throw new DOMException("Denied", "NotAllowedError");
          window.copied.push(value);
        } } },
      });
    }, profile);

    const page = await context.newPage();
    await page.clock.setFixedTime(new Date("2027-01-21T18:00:00Z"));
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${origin}/schedule`, { waitUntil: "domcontentloaded" });
    const trigger = page.getByRole("button", { name: "Share full schedule", exact: true });
    const dialog = page.getByRole("dialog", { name: "Share full schedule" });
    // Initial HTML can arrive before Next has hydrated the button.
    await trigger.click();
    if (!(await dialog.isVisible())) {
      await page.waitForLoadState("networkidle");
      await trigger.click();
    }
    await dialog.waitFor();
    await dialog.getByRole("link", { name: "Download PNG" }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.shares), [], "opening MG251 menu must not call device sharing");
    assert(await dialog.getByText(profile.help).isVisible());
    assert(await dialog.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
    }));
    assert(await dialog.getByRole("heading").evaluate((el) => el === document.activeElement));
    const title = "2027 Mobile Mardi Gras Parade Schedule";
    for (const [name, host, params] of [
      ["Facebook", "www.facebook.com", { u: canonical }],
      ["X", "twitter.com", { text: title, url: canonical }],
      ["WhatsApp", "wa.me", { text: `${title}\n${canonical}` }],
      ["Telegram", "t.me", { text: title, url: canonical }],
    ]) {
      const destination = new URL(await dialog.getByRole("link", { name, exact: true }).getAttribute("href"));
      assert.equal(destination.host, host);
      for (const [param, value] of Object.entries(params)) assert.equal(destination.searchParams.get(param), value);
    }
    const email = await dialog.getByRole("link", { name: "Email", exact: true }).getAttribute("href");
    assert.equal(decodeURIComponent(email), `mailto:?subject=${title}&body=${title}\n${canonical}`);

    await dialog.getByRole("button", { name: "Copy link" }).click();
    if (profile.clipboard) {
      await dialog.getByText("Schedule link copied.").waitFor();
      assert.deepEqual(await page.evaluate(() => window.copied), [canonical]);
    } else {
      assert.equal(await dialog.getByRole("textbox", { name: "Schedule link to copy" }).inputValue(), canonical);
    }
    await dialog.getByRole("button", { name: "Messenger" }).click();
    assert.equal(await dialog.getByRole("link", { name: "Open Messenger" }).getAttribute("href"), "https://www.facebook.com/messages/");
    await dialog.getByRole("button", { name: "Instagram" }).click();
    assert(await dialog.getByRole("link", { name: /for Instagram/ }).isVisible());

    const layout = dialog.getByLabel("Image layout");
    const heights = [];
    for (const choice of ["two-columns", "single-column"]) {
      await layout.selectOption(choice);
      const downloadLink = dialog.getByRole("link", { name: "Download PNG" });
      await downloadLink.waitFor();
      assert.match(await dialog.getByRole("link", { name: "Open image", exact: true }).getAttribute("href"), /^blob:/);
      const pending = page.waitForEvent("download");
      await downloadLink.click();
      const download = await pending;
      assert.equal(download.suggestedFilename(), `MG251-2027-Parade-Schedule-${choice}.png`);
      const png = await readFile(await download.path());
      assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
      heights.push(png.readUInt32BE(20));
    }
    assert(heights[1] > heights[0], "single column should be taller");
    const deviceShare = dialog.getByRole("button", { name: /More options|with device/ });
    if (profile.native) {
      await deviceShare.click();
      const [share] = await page.evaluate(() => window.shares);
      if (profile.native === "file") {
        assert.equal(share.files[0].name, "MG251-2027-Parade-Schedule-single-column.png");
        assert.equal(share.files[0].type, "image/png");
        assert(share.files[0].size > 1000);
      } else {
        assert.deepEqual(share, { url: canonical, files: undefined });
      }
      await page.evaluate(() => { window.cancelShare = true; });
      await deviceShare.click();
      assert(!(await dialog.getByText("Device sharing couldn’t open.", { exact: false }).isVisible()));
    } else {
      assert.equal(await deviceShare.count(), 0);
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert(await trigger.evaluate((el) => el === document.activeElement));
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS: ${profile.name} schedule sharing`);
  }

  const seasonPage = await browser.newPage();
  await seasonPage.addInitScript(() => {
    window.shareCanvasText = [];
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.shareCanvasText.push(text);
      return original.call(this, text, ...args);
    };
  });
  // 11:59 p.m. on January 28 in Mobile, even though UTC is January 29.
  await seasonPage.clock.setFixedTime(new Date("2027-01-29T05:59:00Z"));
  await seasonPage.goto(`${origin}/schedule`, { waitUntil: "networkidle" });
  await seasonPage.getByRole("button", { name: "Share full schedule", exact: true }).click();
  const scope = seasonPage.getByLabel("Parades to include");
  const download = seasonPage.getByRole("link", { name: "Download PNG", exact: true });
  assert.equal(await scope.inputValue(), "upcoming");
  await download.waitFor();
  assert.match(await download.getAttribute("download"), /Remaining-Parades-2027-01-28/);
  const getCanvasText = () => seasonPage.evaluate(() => window.shareCanvasText.join("\n"));
  assert.match(await getCanvasText(), /January 28/);
  assert.doesNotMatch(await getCanvasText(), /January 22|January 23/);

  await seasonPage.evaluate(() => { window.shareCanvasText = []; });
  await seasonPage.clock.setFixedTime(new Date("2027-01-29T06:00:00Z"));
  await seasonPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await download.and(seasonPage.locator('a[download*="Remaining-Parades-2027-01-29"]')).waitFor();
  assert.match(await getCanvasText(), /Remaining parades.*January 29.*February 9/);
  assert.doesNotMatch(await getCanvasText(), /January 22|January 23|January 28/);

  await seasonPage.evaluate(() => { window.shareCanvasText = []; });
  await scope.selectOption("full");
  await download.and(seasonPage.locator('a[download*="Parade-Schedule-two-columns"]')).waitFor();
  assert.match(await getCanvasText(), /January 22/);
  await scope.selectOption("upcoming");
  await download.and(seasonPage.locator('a[download*="Remaining-Parades-2027-01-29"]')).waitFor();

  await seasonPage.clock.setFixedTime(new Date("2027-02-10T05:59:00Z"));
  await seasonPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await download.and(seasonPage.locator('a[download*="Remaining-Parades-2027-02-09"]')).waitFor();
  await seasonPage.clock.setFixedTime(new Date("2027-02-10T06:00:00Z"));
  await seasonPage.evaluate(() => window.dispatchEvent(new Event("focus")));
  await seasonPage.getByText(/Parade season has ended/).waitFor();
  assert.equal(await scope.inputValue(), "full");
  await download.and(seasonPage.locator('a[download*="Parade-Schedule-two-columns"]')).waitFor();
  await seasonPage.close();
  console.log("PASS: Mobile midnight rollover, remaining parade dates, full-season choice and season-end fallback");

  // Social crawlers must receive the artwork metadata in server-rendered HTML.
  const response = await fetch(`${origin}/schedule`, { headers: { "User-Agent": "facebookexternalhit/1.1" } });
  assert(response.ok);
  const html = await response.text();
  assert.match(html, /property="og:url" content="https:\/\/mg251\.xyz\/schedule"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  const [imageTag, shareImage] = html.match(/property="og:image" content="([^"]+)"/) ?? [];
  assert(imageTag, "missing og:image");
  const asset = new URL(shareImage.replaceAll("&amp;", "&"));
  assert.equal(asset.origin, new URL(canonical).origin);
  const card = await fetch(new URL(asset.pathname + asset.search, origin));
  assert(card.ok);
  assert.match(card.headers.get("content-type") ?? "", /^image\/png/);
  const png = Buffer.from(await card.arrayBuffer());
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  console.log("PASS: canonical crawler-readable branded link preview");
} finally {
  await browser.close();
}
