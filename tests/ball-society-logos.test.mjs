import assert from "node:assert/strict";
import { test } from "node:test";
import events from "../data/community-events.json" with { type: "json" };
import societies from "../src/data/ball-societies.json" with { type: "json" };
import catalog from "../data/society-logo-catalog.json" with { type: "json" };
import { getBallDirectoryLogo, getBallSocietyLogo, getPublishedBallLogo, getParadeSocietyLogo } from "../src/lib/parade-society-logos.ts";

const balls = events.filter((event) => event.status === "approved" && event.eventType === "Ball" &&
  (event.carnivalSeason ?? Number(event.startDateTime.slice(0, 4))) === 2027);
const mobileMystics = balls.find((ball) => ball.organization === "Mobile Mystics");
test("permanent society crest and annual artwork remain separate", () => {
  const logo = getPublishedBallLogo(mobileMystics);
  assert.equal(logo.src, "/images/profile-studio/societies/mobile-mystics.webp");
  assert.notEqual(logo.src, mobileMystics.eventArtworkUrl);
  assert.notEqual(logo.src, mobileMystics.flyerUrl);
  assert.equal(getPublishedBallLogo({ ...mobileMystics, organizationLogoUrl: mobileMystics.eventArtworkUrl }).src, logo.src);
  assert.equal(getPublishedBallLogo({ organization: "Unmatched society", organizationLogoUrl: "/ball-art.jpg", eventArtworkUrl: "/ball-art.jpg" }), undefined);
  assert.equal(getPublishedBallLogo({ organization: "Unmatched society", organizationLogoUrl: "/flyer.jpg", flyerUrl: "/flyer.jpg" }), undefined);
});

test("uses supplied organization logos and respects date-only restrictions", () => {
  const supplied = "/images/event-logos/organizer-supplied.png";
  assert.equal(getPublishedBallLogo({ organization: "Order of Venus", organizationLogoUrl: supplied }).src, supplied);
  assert.equal(getPublishedBallLogo({ organization: "Order of Venus", organizationLogoUrl: supplied, ballVisibility: "date-only" }), undefined);
  assert.equal(getPublishedBallLogo({ organization: "Order of Venus", ballVisibility: "schedule-only" }).name, "Order of Venus");
  assert.equal(getPublishedBallLogo({ organization: "Order of Myths" }), undefined);
  assert.equal(getPublishedBallLogo({ organization: "MLK Business & Civic" }), undefined);
});

test("directory aliases resolve from the catalog and confirmed marks are reusable", () => {
  assert.equal(getBallDirectoryLogo("Order of Misfits/Monde Ball").name, "Order of Misfits");
  assert.equal(getBallDirectoryLogo("MAMGA Grand Marshal’s Ball").name, "MAMGA");
  assert.equal(getBallDirectoryLogo("Krewe de Secondline/Port City Secondliners").name, "Krewe de Secondline");
  assert.equal(getBallDirectoryLogo("Etruscans").name, "Etruscans");
  assert.equal(getBallDirectoryLogo("Carnival Royales").name, "Carnival Royales");
  for (const name of ["Krewe of Phoenix", "Krewe of Serendipity", "Los Toros Bravos"]) {
    assert.equal(getBallDirectoryLogo(name).name, name);
    assert.equal(getBallSocietyLogo(name).name, name);
    assert.equal(getParadeSocietyLogo({ id: "test", name }).name, name);
    assert.match(getBallSocietyLogo(name).src, /^\/images\/profile-studio\/societies\//);
    assert.equal(catalog.entries.find((entry) => entry.name === name).reviewStatus, "verified-organization-website");
  }
  assert.equal(getBallDirectoryLogo("Dauphin Island People’s Parade"), undefined);
  assert.equal(getBallDirectoryLogo("Northside Merchants Association"), undefined);
  assert.equal(getBallDirectoryLogo("Mystics of Pleasure Alumni"), undefined);
});

test("coverage comes from actual current ball listings and society roster", () => {
  const publishedWithLogo = balls.filter((ball) => getPublishedBallLogo(ball));
  const directoryWithLogo = societies.filter((name) => getBallDirectoryLogo(name));
  for (const name of directoryWithLogo) {
    const logo = getBallDirectoryLogo(name);
    assert.ok(catalog.entries.some((entry) => entry.localAssetPath === logo.src));
  }
  assert.ok(publishedWithLogo.length >= 8);
  assert.ok(directoryWithLogo.length >= 47);
  console.log(`Published balls: ${publishedWithLogo.length}/${balls.length}; society roster: ${directoryWithLogo.length}/${societies.length}`);
  console.log("Published balls without a logo: " + balls.filter((ball) => !getPublishedBallLogo(ball)).map((ball) => ball.organization).join("; "));
});


test("newly verified society profile emblems are separate from annual artwork", () => {
  for (const [name, slug] of [
    ["Order of Pan", "order-of-pan"],
    ["The Athenian Civic & Social Club, Inc.", "athenian-civic-social-club"],
    ["Queens with Dreams", "queens-with-dreams"],
  ]) {
    const ball = balls.find((event) => event.organization === name);
    const path = `/images/profile-studio/societies/${slug}.webp`;
    assert.equal(getPublishedBallLogo(ball).src, path);
    assert.equal(getBallDirectoryLogo(name).src, path);
    assert.ok(societies.includes(name));
    assert.notEqual(path, ball.eventArtworkUrl);
    assert.notEqual(path, ball.flyerUrl);
    assert.equal(catalog.entries.find((entry) => entry.id === "society:" + slug).reviewStatus, "verified-organization-profile");
  }
  assert.equal(getPublishedBallLogo(balls.find((ball) => ball.organization === "Le Mardi Gras of Royalty — Deaf Society")), undefined);
});
