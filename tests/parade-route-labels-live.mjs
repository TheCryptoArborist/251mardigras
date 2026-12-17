import assert from "node:assert/strict";
import { test } from "node:test";
import citySchedule from "../data/parade-schedule-2027.json" with { type: "json" };
import regionalParades from "../data/regional-parades-2027.json" with { type: "json" };

const base = process.env.MG251_BASE_URL ?? "https://mg251.xyz";
const cityParades = citySchedule.days.flatMap((day) => day.parades);

async function loadSchedule(path) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.doesNotMatch(html, /Route exception listed by official schedule/);
  return new Map([...html.matchAll(/<article\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)].map((match) => [match[1], match[2]]));
}

function readField(card, attribute) {
  const match = card.match(new RegExp(`<p\\b[^>]*\\b${attribute}(?:=""|="true")?(?=\\s|>)[^>]*>([\\s\\S]*?)<\\/p>`));
  return match?.[1].replace(/<!--[^]*?-->/g, "").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&");
}

test("default schedule lists every city parade's assigned route with genuine notices only", async () => {
  const cards = await loadSchedule("/schedule");
  for (const parade of cityParades) {
    const card = cards.get(parade.id);
    assert.ok(card, parade.name);
    assert.equal(readField(card, "data-parade-route"), parade.route, parade.name);
    const expectedNote = parade.routeNote && parade.routeNote.trim() !== parade.route.trim() ? parade.routeNote : undefined;
    assert.equal(readField(card, "data-parade-route-note"), expectedNote, parade.name);
  }
  for (const parade of regionalParades) assert.ok(!cards.has(parade.id), parade.name);
});

test("regional selection preserves published route and time status text", async () => {
  const cards = await loadSchedule("/schedule?locations=all");
  for (const parade of regionalParades) {
    const card = cards.get(parade.id);
    assert.ok(card, parade.name);
    const route = parade.route || "Route TBA";
    const status = parade.status;
    const expected = (status.route === "tba" ? `Route TBA${route !== "Route TBA" ? ` · ${route}` : ""}` : route)
      + (status.route === "partial" ? " · Full route pending" : "")
      + (status.time === "conflicting_listings" ? " · Start time not confirmed" : "")
      + (status.time === "combined_listing" ? " · Shared procession listing" : "");
    assert.equal(readField(card, "data-parade-route"), expected, parade.name);
  }
});
