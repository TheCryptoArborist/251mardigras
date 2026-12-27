import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const origin = process.env.MG251_TEST_ORIGIN ?? "http://127.0.0.1:3271";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(origin).hostname));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const capture = process.env.MG251_CAPTURE_DIR;
if (capture) await mkdir(capture, {recursive:true});

try {
  for (const width of [390, 1440, 320, 768, 1280]) {
    const page = await browser.newPage({viewport: { width, height: 930 }});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/api/visitor-count", r => r.fulfill({json:{ok:false}}));
    // Exercise the direct links even when a visitor blocks the Meta frame.
    await page.context().route(/^https:\/\//, r => r.abort());
    await page.goto(origin, {waitUntil:"networkidle"});
    const check = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url()+" overflows at "+width);
    await check();
    const fb = page.getByRole("link",{name:"Read the latest on Facebook"});
    const frame = page.locator('iframe[title*="Facebook"]');
    assert.equal(await frame.count(),0);
    const log = async (locator, expected) => {
      const hit = page.waitForResponse(r => r.url().endsWith("/api/social-clicks") && r.request().postData() === expected, {timeout:5500});
      await locator.click();
      assert.equal((await hit).status(),204);
    };
    await log(page.getByRole("button",{name:"View Facebook timeline here"}),"home/news-feature/Timeline");
    await frame.waitFor();
    assert.equal(new URL(await frame.getAttribute("src")).searchParams.get("href"),await fb.getAttribute("href"));
    await check();
    await page.getByRole("button",{name:"Hide Facebook timeline"}).click();
    const header = page.locator("header").first();
    if(width<1280) {
      await header.locator("summary").first().click();
      assert.ok(await header.getByText("Mardi Gras News",{exact:true}).isVisible());
      await header.locator("summary").first().click();
    }
    await log(header.getByRole("link",{name:"News",exact:true}),"home/header/News");
    await page.waitForURL(origin+"/news");
    await frame.waitFor();
    await check();
    assert.equal(await fb.getAttribute("href"),"https://www.facebook.com/mardigrasmobileal/");
    assert.equal(await page.locator("[data-social-section=channels] a").count(),5);
    await log(fb,"news/news-feature/Facebook");
    await log(page.getByRole("link",{name:/Follow on Instagram/}),"news/channels/Instagram");
    if(capture && [390,1440].includes(width)) {
      await page.screenshot({path:capture+"/fallback-"+width+".png",fullPage:true});
    }
    if(width===390 || width===1440) {
      for (const [path, text, key] of [["/schedule","last-minute parade updates","schedule"],["/mystic-societies/etruscans","society stories","society"]]) {
        await page.goto(origin+path,{waitUntil:"networkidle"});
        await check();
        await log(page.getByRole("link",{name:new RegExp(text)}),key+"/content/Facebook");
      }
    }
    assert.deepEqual(errors,[]);
    console.log(width,"passed");
    await page.context().close();
  }
} finally {
  await browser.close();
}
