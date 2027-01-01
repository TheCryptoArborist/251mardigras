// Run against a production build with node tests/mobile-answers.mjs http://127.0.0.1:3217
import assert from "node:assert/strict";
import { load } from "cheerio";
import schedule from "../data/parade-schedule-2027.json" with { type: "json" };

const base = process.argv[2] || "http://127.0.0.1:3217";
async function get(path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(25000) });
  assert.equal(response.status, 200, path);
  return response.text();
}
async function page(path) {
  const $ = load(await get(path));
  assert.equal(new URL($('link[rel="canonical"]').attr("href")).href, "https://mg251.xyz" + path);
  assert.doesNotMatch($('meta[name="robots"]').attr("content") || "", /noindex/);
  assert.equal($("h1").length, 1, path);
  const schema = $('script[type="application/ld+json"]').toArray().flatMap(el => JSON.parse($(el).html()));
  return { $, schema };
}
const home = await page("/");
assert.ok(home.$('a[href="/faq"]').length);
assert.ok(home.$("main").text().includes(schedule.mardiGrasDay));
const { $, schema } = await page("/faq");
const questions = schema.find(s => s["@type"] === "FAQPage").mainEntity;
assert.equal(questions.length, 8);
for (const q of questions) {
  const section = $(new URL(q.url).hash);
  assert.equal(section.find("h2").text(), q.name);
  assert.equal(section.find("p").text(), q.acceptedAnswer.text);
}
assert.match(await get("/sitemap.xml"), /https:\/\/mg251\.xyz\/faq</);
const calendar = await page("/schedule");
let count = 0;
for (const day of schedule.days) {
  for (const p of day.parades) {
    const path = "/schedule/" + p.id;
    assert.ok(calendar.$('a[href="' + path + '"]').length, path);
    if (day.specialLabel) assert.ok($('a[href="' + path + '"]').length, path);
    if (process.argv.includes("--sample") && count > 0) continue;
    const detail = await page(path);
    const event = detail.schema.find(s => s["@type"] === "Event");
    assert.equal(event.name, p.name);
    assert.ok(detail.$("h1").text().includes(p.name));
    assert.ok(detail.$("main").text().includes(day.label + ", " + schedule.season + " at " + p.time + " Central on " + p.route), path);
    assert.doesNotMatch(detail.$('meta[name="description"]').attr("content"), /CT Central/);
    count++;
  }
}
console.log("Verified homepage, FAQ, sitemap, schedule and", count, "parade details.");
