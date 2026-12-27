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
    { name: "Windows", device: devices["Desktop Edge"], native: "file", clipboard: true, help: /Download the image to save/ },
    { name: "iPhone", device: devices["iPhone 13"], native: "file", clipboard: true, help: /To save to Photos/ },
    { name: "Android", device: devices["Pixel 7"], native: "link", clipboard: false, help: /press and hold it to save it/ },
    { name: "Desktop without Web Share", device: devices["Desktop Chrome"], native: false, clipboard: false, help: /Download the image to save/ },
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
    const trigger = page.getByRole("button", { name: "Share this schedule", exact: true });
    const dialog = page.getByRole("dialog", { name: "Share this schedule" });
    // Initial HTML can arrive before Next has hydrated the button.
    await trigger.click();
    if (!(await dialog.isVisible())) {
      await page.waitForLoadState("networkidle");
      await trigger.click();
    }
    await dialog.waitFor();
    await dialog.getByRole("link", { name: "Download image" }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.shares), [], "opening MG251 menu must not call device sharing");
    assert(await dialog.getByText(profile.help).isVisible());
    assert(await dialog.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
    }));
    assert(await dialog.getByRole("heading").evaluate((el) => el === document.activeElement));
    const initialShare = await dialog.evaluate((el) => {
      const bounds = el.getBoundingClientRect();
      return ["Copy link", "Download image"].every((label) => {
        const node = [...el.querySelectorAll("a,button")].find((n) => n.textContent.trim() === label);
        return node && node.getBoundingClientRect().bottom <= bounds.bottom;
      });
    });
    assert(initialShare, "the primary share actions are visible immediately");
    await dialog.getByText("More sharing options", { exact: true }).click();
    const title = "2027 City of Mobile Mardi Gras Parade Schedule";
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
      const downloadLink = dialog.getByRole("link", { name: "Download image" });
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
  await seasonPage.getByRole("button", { name: "Share this schedule", exact: true }).click();
  const scope = seasonPage.getByLabel("Image dates");
  const download = seasonPage.getByRole("link", { name: "Download image", exact: true });
  assert.equal(await scope.inputValue(), "upcoming");
  await download.waitFor();
  assert.match(await download.getAttribute("download"), /Remaining-Parades-2027-01-28/);
  const getCanvasText = () => seasonPage.evaluate(() => window.shareCanvasText.join("\n"));
  assert.match(await getCanvasText(), /City of Mobile Mardi Gras Parades/);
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

  const region = await browser.newContext({ ...devices["iPhone 13"], acceptDownloads: true });
  await region.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text) => { window.filteredScheduleLink = text; } } });
    window.shareCanvasText = [];
    const original = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      window.shareCanvasText.push(text);
      return original.call(this, text, ...args);
    };
  });
  const regionalPage = await region.newPage();
  await regionalPage.clock.setFixedTime(new Date("2027-01-06T18:00:00Z"));
  const listings = regionalPage.locator("#quick-parade-schedule article");
  await regionalPage.goto(`${origin}/schedule`, { waitUntil: "networkidle" });
  assert.equal(await listings.count(), 46);
  assert.match(await regionalPage.getByTestId("parade-location-summary").textContent(), /City of Mobile · 46 parades/);
  const chooseLocation = (name) => regionalPage.getByRole("button", { name, exact: true });
  assert.equal(await chooseLocation("City of Mobile").getAttribute("aria-pressed"), "true");
  assert.equal(await chooseLocation("Dauphin Island").getAttribute("aria-pressed"), "false");
  await Promise.all([regionalPage.waitForURL(/locations=orange-beach/), chooseLocation("Orange Beach").click()]);
  await regionalPage.getByTestId("parade-location-summary").getByText("Orange Beach", { exact: true }).waitFor();
  assert.equal(await listings.count(), 4);
  const officialMap = "https://www.orangebeachal.gov/ImageRepository/Document?documentId=6357";
  for (const parade of ["Mystics of Pleasure with The Marshals", "Orange Beach Mardi Gras Parade"]) {
    const map = listings.getByRole("link", { name: `Official route map for ${parade}`, exact: true });
    assert.equal(await map.getAttribute("href"), officialMap);
  }
  assert.equal(await listings.getByRole("link", { name: /Official route map/ }).count(), 2);
  await regionalPage.getByRole("button", { name: "Share this schedule", exact: true }).click();
  await regionalPage.getByRole("link", { name: "Download image", exact: true }).waitFor();
  assert(await regionalPage.evaluate(() => window.shareCanvasText.includes("Orange Beach Mardi Gras Parades")));
  await regionalPage.getByRole("button", { name: "Close schedule sharing" }).click();
  await Promise.all([regionalPage.waitForURL(/\/schedule$/), chooseLocation("City only").click()]);
  await regionalPage.getByTestId("parade-location-summary").getByText("City of Mobile", { exact: true }).waitFor();
  await Promise.all([regionalPage.waitForURL(/locations=dauphin-island$/), chooseLocation("Dauphin Island").click()]);
  await regionalPage.getByTestId("parade-location-summary").getByText("Dauphin Island", { exact: true }).waitFor();
  assert.equal(await listings.count(), 4);
  await Promise.all([regionalPage.waitForURL(/locations=dauphin-island,saraland$/), chooseLocation("Saraland").click()]);
  await regionalPage.getByTestId("parade-location-summary").getByText("Dauphin Island · Saraland", { exact: true }).waitFor();
  await listings.first().waitFor();
  assert.equal(await listings.count(), 5);
  assert.equal(await listings.getByText("Conde Cavaliers").count(), 0);
  assert.equal(await listings.getByText("Krewe of Sparta").count(), 1);
  assert.equal(await listings.getByRole("link", { name: /Official route map/ }).count(), 0);
  await regionalPage.getByRole("button", { name: "Share this schedule", exact: true }).click();
  const regionalDialog = regionalPage.getByRole("dialog", { name: "Share this schedule" });
  const downloadRegional = regionalDialog.getByRole("link", { name: "Download image", exact: true });
  await downloadRegional.waitFor();
  await regionalDialog.getByRole("button", { name: "Copy link" }).click();
  await regionalDialog.getByText("Schedule link copied.").waitFor();
  const copiedLink = await regionalPage.evaluate(() => window.filteredScheduleLink);
  assert.equal(copiedLink, `${canonical}?locations=dauphin-island,saraland`);
  const reopened = await region.newPage();
  await reopened.goto(copiedLink.replace("https://mg251.xyz", origin), { waitUntil: "domcontentloaded" });
  assert.equal(await reopened.locator("#quick-parade-schedule article").count(), 5);
  assert.match(await reopened.getByTestId("parade-location-summary").textContent(), /Dauphin Island · Saraland · 5 parades/);
  await reopened.close();
  const lines = await regionalPage.evaluate(() => window.shareCanvasText);
  assert(lines.includes("Mobile Area Mardi Gras Parades"));
  assert(lines.some((line) => line.includes("1:00 PM") && line.includes("Dauphin Island")));
  assert(lines.some((line) => line.includes("12:00 PM") && line.includes("Saraland")));
  assert(!lines.some((line) => line.includes("Conde Cavaliers")));
  const pngDownload = regionalPage.waitForEvent("download");
  await downloadRegional.click();
  assert.match((await pngDownload).suggestedFilename(), /Regional-Parade-Schedule-two-columns\.png$/);
  const overview = regionalDialog.getByRole("link", { name: "Download overview card" });
  assert.equal(await overview.getAttribute("href"), "/schedule/opengraph-image?locations=dauphin-island,saraland");
  const overviewDownload = regionalPage.waitForEvent("download");
  await overview.click();
  const overviewBytes = await readFile(await (await overviewDownload).path());
  assert.equal(overviewBytes.toString("hex", 0, 8), "89504e470d0a1a0a");
  assert.equal(overviewBytes.readUInt32BE(16), 1200);
  await regionalDialog.getByRole("button", { name: "Close schedule sharing" }).click();
  await chooseLocation("Select all").click();
  await regionalPage.getByTestId("parade-location-summary").getByText("16 locations", { exact: true }).waitFor();
  assert.equal(await listings.count(), 78);
  assert.equal(await listings.getByText("Listing sources", { exact: true }).count(), 0);
  assert(await listings.getByText("Route TBA", { exact: true }).count() > 0);
  assert.equal(await listings.getByText("Conde Cavaliers").count(), 1);
  assert.equal(await listings.getByText("Time TBA", { exact: true }).count(), 3);
  assert.equal(await listings.getByText("Mystic Krewe of Salty Paws Pet Parade", { exact: true }).count(), 1);
  await regionalPage.getByRole("button", { name: "Share this schedule", exact: true }).click();
  await regionalDialog.getByRole("link", { name: "Download image", exact: true }).waitFor();
  await regionalPage.evaluate(() => { window.shareCanvasText = []; });
  await regionalDialog.getByLabel("Image layout").selectOption("single-column");
  await regionalDialog.getByRole("link", { name: "Download image", exact: true }).and(regionalDialog.locator('[download$="single-column.png"]')).waitFor();
  const allLines = await regionalPage.evaluate(() => window.shareCanvasText);
  for (const name of ["Conde Cavaliers", "Krewe of Sparta", "Gulf Shores Mardi Gras Parade", "The Shadow Barons"]) {
    assert(allLines.includes(name), `all-locations image missing ${name}`);
  }
  await regionalDialog.getByRole("button", { name: "Close schedule sharing" }).click();
  await Promise.all([regionalPage.waitForURL(/\/schedule$/), chooseLocation("City only").click()]);
  await regionalPage.getByTestId("parade-location-summary").getByText("City of Mobile", { exact: true }).waitFor();

  const firstListing = listings.first();
  assert((await firstListing.boundingBox()).y < 700, "first city listing should be close to one phone screen");
  const jump = regionalPage.getByRole("combobox", { name: "Jump to date" });
  await jump.selectOption("2027-02-08");
  assert(await regionalPage.locator('[id="2027-02-08-heading"]').evaluate((h) => document.activeElement === h));
  await regionalPage.getByRole("button", { name: "Back to top", exact: true }).click();
  const headerVisible = await regionalPage.evaluate(() => {
    const header = document.querySelector("h1");
    return window.scrollY === 0 && document.querySelector("main").scrollTop === 0 &&
      header.getBoundingClientRect().top >= 0 && header === document.activeElement;
  });
  assert(headerVisible, "back to top must reveal the complete schedule header, not just reset the outer scroll offset");
  const allButtons = regionalPage.getByRole("button", { name: "Show all 16 locations", exact: true });
  await allButtons.click();
  const locationGroup = regionalPage.getByRole("group", { name: "Filter by location" });
  assert.equal(await locationGroup.getByRole("button").count(), 16);
  assert(await locationGroup.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).flexWrap === "wrap"));
  await regionalPage.getByRole("button", { name: "Show fewer location buttons", exact: true }).click();
  await jump.selectOption("2027-01-22");
  assert(await regionalPage.locator('[id="2027-01-22-heading"]').evaluate((h) => document.activeElement === h));
  const routeButton = firstListing.getByRole("button", { name: /Route map for.*Route A/ });
  // Calendar and route controls are still present on City listings.
  await routeButton.click();
  const mapDialog = regionalPage.getByRole("dialog", { name: "Route A", exact: true });
  await mapDialog.waitFor();
  assert.equal(await mapDialog.getByRole("link", { name: "Open PDF" }).getAttribute("href"), "/api/route-maps/a");
  await regionalPage.keyboard.press("Escape");
  await mapDialog.waitFor({ state: "hidden" });
  assert(await routeButton.evaluate((el) => el === document.activeElement));

  await Promise.all([
    regionalPage.waitForURL(/route=Route%20B/),
    regionalPage.getByRole("combobox", { name: "Filter by route" }).selectOption("Route B"),
  ]);
  await regionalPage.getByTestId("parade-location-summary").getByText("City of Mobile · Route B", { exact: true }).waitFor();
  assert.equal(await listings.count(), 1);
  assert.match(await listings.textContent(), /MAMGA Mammoth/);
  await regionalPage.evaluate(() => { window.shareCanvasText = []; });
  await regionalPage.getByRole("button", { name: "Share this schedule", exact: true }).click();
  await regionalDialog.getByRole("link", { name: "Download image", exact: true }).waitFor();
  const routeLines = await regionalPage.evaluate(() => window.shareCanvasText);
  assert(routeLines.includes("MAMGA Mammoth"));
  assert(routeLines.includes("City of Mobile Mardi Gras Parades · Route B"));
  assert(!routeLines.includes("Conde Cavaliers"), "the exported PNG must honor the route filter");
  await regionalPage.evaluate(() => { window.shareCanvasText = []; });
  const customTitle = regionalDialog.getByRole("textbox", { name: /Custom image title/ });
  await customTitle.fill("Our Mardi Gras Weekend");
  const customPreview = regionalDialog.getByRole("img", { name: /^Our Mardi Gras Weekend image preview/ });
  await customPreview.waitFor();
  assert.equal(
    await customPreview.getAttribute("src"),
    await regionalDialog.getByRole("link", { name: "Download image", exact: true }).getAttribute("href"),
  );
  const customLines = await regionalPage.evaluate(() => window.shareCanvasText);
  assert(customLines.includes("Our Mardi Gras Weekend"));
  assert(customLines.includes("MAMGA Mammoth") && !customLines.includes("Conde Cavaliers"));
  await regionalDialog.getByRole("button", { name: "Copy link" }).click();
  await regionalDialog.getByText("Schedule link copied.").waitFor();
  const routeLink = await regionalPage.evaluate(() => window.filteredScheduleLink);
  assert.equal(routeLink, `${canonical}?route=Route%20B`);
  await customTitle.fill("");
  await regionalDialog.getByRole("img", { name: /^City of Mobile Mardi Gras Parades · Route B image preview/ }).waitFor();
  const newTab = await region.newPage();
  await newTab.goto(routeLink.replace("https://mg251.xyz", origin), { waitUntil: "domcontentloaded" });
  assert.equal(await newTab.locator("#quick-parade-schedule article").count(), 1);
  assert.equal(await newTab.getByRole("combobox", { name: "Filter by route" }).inputValue(), "Route B");
  await newTab.close();
  await region.close();
  console.log("PASS: location picker, all 16 locations, matching shared link, regional PNG and overview download");
  const routeCrawl = await fetch(`${origin}/schedule?route=Route%20B`, { headers: { "User-Agent": "facebookexternalhit/1.1" } });
  assert(routeCrawl.ok);
  const routeMeta = await routeCrawl.text();
  assert(routeMeta.includes('og:image:alt" content="City of Mobile Mardi Gras Parades · Route B"'));
  assert(routeMeta.includes("opengraph-image?v=2&amp;route=Route%20B"));

  const crawledSelection = await fetch(`${origin}/schedule?locations=saraland,dauphin-island`, { headers: { "User-Agent": "facebookexternalhit/1.1" } });
  assert(crawledSelection.ok);
  const selectionHtml = await crawledSelection.text();
  assert.match(selectionHtml, /property="og:url" content="https:\/\/mg251\.xyz\/schedule\?locations=dauphin-island,saraland"/);
  assert.match(selectionHtml, /property="og:image" content="https:\/\/mg251\.xyz\/schedule\/opengraph-image\?v=2(?:&amp;|&)locations=dauphin-island,saraland"/);

  // Social crawlers must receive the artwork metadata in server-rendered HTML.
  const response = await fetch(`${origin}/schedule`, { headers: { "User-Agent": "facebookexternalhit/1.1" } });
  assert(response.ok);
  const html = await response.text();
  assert.match(html, /property="og:url" content="https:\/\/mg251\.xyz\/schedule"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  const [imageTag, shareImage] = html.match(/property="og:image" content="([^"]+)"/) ?? [];
  assert(imageTag, "missing og:image");
  const asset = new URL(shareImage.replaceAll("&amp;", "&"));
  assert.match(html, /property="og:image:alt" content="City of Mobile Mardi Gras Parades"/);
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
