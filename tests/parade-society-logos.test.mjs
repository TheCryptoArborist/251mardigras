import assert from "node:assert/strict";
import { test } from "node:test";
import catalog from "../data/society-logo-catalog.json" with { type: "json" };
import citySchedule from "../data/parade-schedule-2027.json" with { type: "json" };
import regionalParades from "../data/regional-parades-2027.json" with { type: "json" };
import { getParadeSocietyLogo, getParadeSocietyLogoMap } from "../src/lib/parade-society-logos.ts";

const cityParades = citySchedule.days.flatMap((day) => day.parades);
const allParades = [...cityParades, ...regionalParades];
const fixture = { days: [{ parades: allParades }] };
const allLogos = getParadeSocietyLogoMap(fixture);
const find = (name) => allParades.find((parade) => parade.name === name);
const logo = (name) => getParadeSocietyLogo(find(name));

test("matches city and regional parade organizations to catalog assets", () => {
  assert.equal(logo("Mobile Mystics").name, "Mobile Mystics");
  assert.equal(logo("Conde Cavaliers").name, "Conde Cavaliers");
  assert.equal(logo("Neptune’s Daughters").name, "Neptune’s Daughters");
  assert.equal(logo("Krewe de la Dauphine").name, "Krewe de la Dauphine");
  assert.equal(logo("Knights of Cote d’Azur").name, "Knights of Cote d’Azur");
  assert.equal(logo("Apollo’s Mystic Ladies").name, "Apollo’s Mystic Ladies");
  assert.equal(getParadeSocietyLogo({ id: "test", name: "Neptune's Daughters" }).src, logo("Neptune’s Daughters").src);
  for (const [id, emblem] of Object.entries(allLogos)) {
    assert.ok(allParades.some((parade) => parade.id === id));
    assert.ok(catalog.entries.some((entry) => entry.localAssetPath === emblem.src && entry.name === emblem.name));
    assert.match(emblem.src, /^\/images\/profile-studio\/societies\/[^/]+\.webp$/);
  }
});

test("explicit listing aliases use the correct organization or procession emblem", () => {
  assert.equal(logo("Pharaohs’ Mystic Society").name, "Pharaohs");
  assert.equal(logo("Monday Mystics").name, "MLK Monday Mystics");
  assert.equal(logo("King Elexis I").name, "MAMGA");
  assert.equal(logo("MAMGA Mammoth").src, logo("King Elexis I").src);
  for (const name of ["Floral Parade", "King Felix III & Floral Parade", "King Felix III Parade"]) {
    assert.equal(logo(name).name, "Mobile Carnival Association");
    assert.notEqual(logo(name).src, logo("King Elexis I").src);
  }
  assert.equal(logo("Krewe of Serendipity").name, "Krewe of Serendipity");
  assert.equal(logo("Joe Cain Marchers").name, "Joe Cain Procession");
  assert.equal(logo("Mystics of Pleasure with The Marshals").name, "Mystics of Pleasure");
});

test("does not confuse unrelated societies, generic events, photos or uncertain emblems", () => {
  for (const name of [
    "Order of Myths", "Northside Merchants", "Dauphin Island People’s Parade", "Joe Cain Society",
    "MLK Business & Civic Organization Parade",
    "Senior Bowl Mardi Gras Player Parade", "Foley Parade",
  ]) {
    assert.equal(logo(name), undefined, name);
  }
  assert.equal(getParadeSocietyLogo({ id: "test", name: "Mobile Mystics Alumni" }), undefined);
  assert.equal(getParadeSocietyLogo({ id: "test", name: "MLK Business & Civic" }), undefined);
  assert.equal(getParadeSocietyLogo({ id: "test", name: "Northside Merchants Association" }), undefined);
});

test("logo resolution does not alter parade data or share schedule", () => {
  const before = JSON.stringify(fixture);
  const city = getParadeSocietyLogoMap(citySchedule);
  assert.equal(JSON.stringify(fixture), before);
  assert.equal(city[find("Mobile Mystics").id].src, allLogos[find("Mobile Mystics").id].src);
  const cityCount = cityParades.filter((parade) => Boolean(allLogos[parade.id])).length;
  const regionalCount = regionalParades.filter((parade) => Boolean(allLogos[parade.id])).length;
  assert.ok(cityCount > 30);
  assert.ok(regionalCount > 10);
  console.log(`City: ${cityCount}/${cityParades.length}; regional: ${regionalCount}/${regionalParades.length}; total: ${Object.keys(allLogos).length}/${allParades.length}`);
  console.log("Unmatched: " + allParades.filter((parade) => !allLogos[parade.id]).map((parade) => parade.name).join("; "));
});
