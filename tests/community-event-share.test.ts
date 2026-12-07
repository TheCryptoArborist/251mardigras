import assert from "node:assert/strict";
import test from "node:test";
import {
  getApprovedCommunityEvents,
  type CommunityEvent
} from "../src/lib/community-events";
import {
  formatCommunityEventDate,
  fullEventLocation
} from "../src/lib/community-event-format";
import {
  buildCommunityEventCaption,
  buildCommunityEventCanonicalUrl,
  buildCommunityEventCardUrl,
  buildCommunityEventShareUrl,
  EVENT_CARD_SIZES,
  EVENT_PLATFORM_PRESETS,
  formatCommunityEventShareDate,
  getCommunityEventCardFilename,
  getCommunityEventCardVersion,
  getCommunityEventShareTitle,
  getCommunityEventStatusLabel,
  getDefaultCommunityEventCardStyle,
  type CardFormat,
  type SharePlatform
} from "../src/lib/community-event-share";

const events = getApprovedCommunityEvents();
const platforms = ["facebook", "instagram", "x", "tiktok", "youtube", "other"] as const satisfies readonly SharePlatform[];
const formats = ["feed", "story", "preview", "square"] as const satisfies readonly CardFormat[];
const accountMentions: Partial<Record<SharePlatform, string>> = {
  instagram: "@mardi_gras_mobile_alabama",
  tiktok: "@mobilemardigras",
  youtube: "@MobileMardiGras"
};

function eventById(id: string) {
  const event = events.find((item) => item.id === id);
  assert.ok(event, `Missing published fixture ${id}`);
  return event;
}

function captionWeight(caption: string) {
  let weight = 0;
  const text = caption.replace(/https?:\/\/\S+/gu, () => {
    weight += 23;
    return "";
  });
  // Published names use ordinary punctuation and single-code-point emoji.
  // Count X's documented Unicode ranges, rather than JavaScript code units.
  for (const character of text.normalize("NFC")) {
    const point = character.codePointAt(0)!;
    const weighsOne = point <= 0x10ff
      || (point >= 0x2000 && point <= 0x200d)
      || (point >= 0x2010 && point <= 0x201f)
      || (point >= 0x2032 && point <= 0x2037);
    weight += weighsOne ? 1 : 2;
  }
  return weight;
}

test("shared event dates retain Central summer and winter times and overnight start dates", () => {
  const cases = [
    ["nocte-revelers-disco-bingo-2026", "Sat, Aug 22, 2026 • 5:30 PM–8:00 PM CT"],
    ["crawl-o-ween-2026", "Sat, Oct 24, 2026 • 12:00 PM–6:00 PM CT"],
    ["mobile-mystics-mardi-gras-ball-2027", "Sat, Jan 30, 2027 • 6:00 PM–12:00 AM CT"],
    ["a-night-of-royalty-2027", "Sat, Feb 6, 2027 • 7:00 PM–12:00 AM CT"]
  ];
  for (const [id, expected] of cases) {
    const event = eventById(id);
    assert.equal(formatCommunityEventDate(event), expected, id);
    assert.equal(formatCommunityEventShareDate(event), expected, id);
  }
});

test("published custom date labels and location overrides survive in shared details", () => {
  for (const event of events.filter((item) => item.dateLabel)) {
    assert.equal(formatCommunityEventShareDate(event), event.dateLabel, event.id);
    for (const platform of platforms) {
      const caption = buildCommunityEventCaption(event, platform, Date.parse(event.startDateTime) - 1);
      assert.ok(caption.includes(event.dateLabel!), `${event.id}: ${platform}`);
    }
  }
  const event = {
    ...eventById("crawl-o-ween-2026"),
    locationLabel: "Meet at the host’s designated downtown check-in"
  };
  assert.equal(fullEventLocation(event), event.locationLabel);
  assert.ok(buildCommunityEventCaption(event, "facebook").includes(event.locationLabel));
  assert.equal(fullEventLocation({ ...event, locationLabel: undefined, venueName: "Community Hall", venueAddress: "12 Main Street", cityStateZip: "Mobile, AL 36602" }), "Community Hall, 12 Main Street, Mobile, AL 36602");
  assert.equal(fullEventLocation({ ...event, locationLabel: undefined, venueName: "Online", venueAddress: "", cityStateZip: "" }), "Online");
});

test("share links use the public slug and platform attribution while card links retain the event ID", () => {
  const event = {
    ...eventById("crawl-o-ween-2026"),
    id: "internal-event-id",
    slug: "public-event-slug"
  };
  for (const source of [...platforms, "share"] as const) {
    const url = new URL(buildCommunityEventShareUrl(event, source));
    assert.equal(url.origin, "https://mg251.xyz");
    assert.equal(url.pathname, "/events/public-event-slug");
    assert.equal(url.searchParams.get("utm_source"), source);
    assert.equal(url.searchParams.get("utm_medium"), "social");
    assert.equal(url.searchParams.get("utm_campaign"), "community_event_share");
    assert.equal(url.searchParams.has("at"), false);
  }
  assert.equal(new URL(buildCommunityEventShareUrl(event)).searchParams.get("utm_source"), "share");
  for (const format of formats) {
    const url = new URL(buildCommunityEventCardUrl(event, format), "https://mg251.xyz");
    assert.equal(url.pathname, "/api/events/internal-event-id/share-card");
    assert.equal(url.searchParams.get("format"), format);
    assert.ok(url.searchParams.get("v"), "A cache version must distinguish card revisions");
    assert.equal(url.searchParams.has("download"), false);
    const download = new URL(buildCommunityEventCardUrl(event, format, true), url.origin);
    assert.equal(download.pathname, url.pathname);
    assert.equal(download.searchParams.get("format"), format);
    assert.equal(download.searchParams.get("download"), "1");
  }
  const encoded = new URL(buildCommunityEventShareUrl({ slug: "event/name?source=other#fragment" }));
  assert.equal(decodeURIComponent(encoded.pathname.slice("/events/".length)), "event/name?source=other#fragment");
  assert.equal(encoded.searchParams.has("source"), false);
  assert.equal(encoded.hash, "");
});

test("every published event keeps its title, host, and date in platform-appropriate captions", () => {
  assert.ok(events.length > 0);
  for (const event of events) {
    for (const now of [Date.parse(event.startDateTime) - 1, Date.parse(event.endDateTime) + 1]) {
      for (const platform of platforms) {
        const context = `${event.id}: ${platform} at ${now}`;
        const caption = buildCommunityEventCaption(event, platform, now);
        const mention = accountMentions[platform];
        assert.ok(caption.includes(event.title), context);
        assert.ok(caption.includes(`Hosted by ${event.organization}`), context);
        assert.ok(caption.includes(formatCommunityEventShareDate(event)), context);
        assert.deepEqual(caption.match(/@[A-Za-z0-9_]+/gu) ?? [], mention ? [mention] : [], context);
        assert.doesNotMatch(caption, /\blink(?:s)?[\s-]+in[\s-]+(?:(?:my|our|the|your)[\s-]+)?bio\b/i, context);
        assert.doesNotMatch(caption, /first downtown parade|Conde Cavaliers|scheduled start reached/i, context);
        const urls = caption.match(/https?:\/\/\S+/gu) ?? [];
        if (mention) {
          assert.deepEqual(urls, [], context);
          assert.doesNotMatch(caption, /[?&]at=|utm_/i, context);
          assert.match(caption, /\bMG251\.xyz\b/, context);
        } else {
          assert.deepEqual(urls, [buildCommunityEventShareUrl(event, platform)], context);
        }
      }
    }
  }
});

test("an overnight event stays active after its start and Central midnight until its end", () => {
  const event = { ...eventById("a-night-of-royalty-2027"), endDateTime: "2027-02-07T02:00:00-06:00" };
  const start = Date.parse("2027-02-07T01:00:00Z");
  const afterCentralMidnight = Date.parse("2027-02-07T07:00:00Z");
  const end = Date.parse("2027-02-07T08:00:00Z");
  assert.equal(Date.parse(event.startDateTime), start);
  assert.equal(Date.parse(event.endDateTime), end);
  for (const platform of platforms) {
    for (const now of [start - 1, start, afterCentralMidnight, end]) {
      assert.doesNotMatch(buildCommunityEventCaption(event, platform, now), /this event has ended|past community event/i, `${platform} at ${now}`);
    }
    const caption = buildCommunityEventCaption(event, platform, end + 1);
    assert.match(caption, platform === "x" ? /past community event/i : /this event has ended/i, platform);
    assert.doesNotMatch(caption, /save this event|who’s planning to go|who’s going with you|make plans with your/i, platform);
    assert.ok(caption.includes(event.organization), platform);
    assert.ok(caption.includes("7:00 PM–2:00 AM CT"), platform);
  }
});

test("a missing or remote flyer never changes the selected event's card endpoint or caption details", () => {
  // This published event now has artwork. Deliberately remove both fields to
  // exercise a missing-artwork record without depending on editorial changes.
  const noFlyer = { ...eventById("a-night-of-royalty-2027"), flyerUrl: undefined, eventArtworkUrl: undefined };
  assert.equal(noFlyer.flyerUrl, undefined);
  const event = eventById("crawl-o-ween-2026");
  const original = new URL(buildCommunityEventCardUrl(event, "feed"), "https://mg251.xyz");
  for (const flyerUrl of [event.flyerUrl, undefined, "https://www.jotform.com/uploads/unavailable-flyer.jpg"]) {
    const variant = { ...event, flyerUrl };
    const card = new URL(buildCommunityEventCardUrl(variant, "feed"), original.origin);
    assert.equal(card.pathname, original.pathname);
    assert.equal(card.searchParams.get("format"), "feed");
    if (flyerUrl === event.flyerUrl) assert.equal(card.searchParams.get("v"), original.searchParams.get("v"));
    else assert.notEqual(card.searchParams.get("v"), original.searchParams.get("v"));
    assert.equal(buildCommunityEventCanonicalUrl(variant), buildCommunityEventCanonicalUrl(event));
    assert.equal(buildCommunityEventCaption(variant, "instagram", 0), buildCommunityEventCaption(event, "instagram", 0));
  }
  assert.match(buildCommunityEventCardUrl(noFlyer, "square"), /^\/api\/events\/a-night-of-royalty-2027\/share-card\?/);
  for (const platform of platforms) {
    const caption = buildCommunityEventCaption(noFlyer, platform, Date.parse(noFlyer.startDateTime) - 1);
    assert.ok(caption.includes("Le Mardi Gras of Royalty — Deaf Society"), platform);
    assert.doesNotMatch(caption, /\bflyer\b/i, platform);
  }
});

test("cards default to available event artwork and preserve an explicit Classic selection", () => {
  const event = eventById("mobile-mystics-mardi-gras-ball-2027");
  assert.ok(event.flyerUrl && event.eventArtworkUrl, "The fixture contains both a full flyer and separate event artwork");
  assert.equal(getDefaultCommunityEventCardStyle(event), "flyer");
  assert.equal(getDefaultCommunityEventCardStyle({ flyerUrl: "/images/event-flyers/flyer.png" }), "flyer");
  assert.equal(getDefaultCommunityEventCardStyle({ eventArtworkUrl: "/images/event-logos/art.png" }), "flyer");
  assert.equal(getDefaultCommunityEventCardStyle({}), "classic");
  const noArtwork = { ...event, flyerUrl: undefined, eventArtworkUrl: undefined };
  for (const format of formats) {
    const automatic = new URL(buildCommunityEventCardUrl(event, format), "https://mg251.xyz");
    const classic = new URL(buildCommunityEventCardUrl(event, format, false, "classic"), automatic.origin);
    const download = new URL(buildCommunityEventCardUrl(event, format, true, "classic"), automatic.origin);
    assert.equal(automatic.searchParams.get("style"), "flyer");
    assert.equal(classic.searchParams.get("style"), "classic");
    assert.equal(download.searchParams.get("style"), "classic");
    assert.equal(download.searchParams.get("download"), "1");
    assert.equal(classic.pathname, automatic.pathname);
    assert.equal(new URL(buildCommunityEventCardUrl(noArtwork, format), automatic.origin).searchParams.get("style"), "classic");
    assert.notEqual(getCommunityEventCardFilename(event, format, "classic"), getCommunityEventCardFilename(event, format, "flyer"));
  }
});

test("every sharing platform offers all four export formats with its recommended format first", () => {
  assert.deepEqual(EVENT_CARD_SIZES, {
    feed: { width: 1080, height: 1350 },
    story: { width: 1080, height: 1920 },
    preview: { width: 1200, height: 630 },
    square: { width: 1080, height: 1080 }
  });
  for (const platform of platforms) {
    const preset = EVENT_PLATFORM_PRESETS[platform];
    assert.equal(preset.formats[0], preset.defaultFormat, platform);
    assert.deepEqual([...preset.formats].sort(), [...formats].sort(), platform);
  }
});

test("canonical event destinations are clean, encoded, and independent of sharing attribution", () => {
  const event = { slug: "event/name?source=other#fragment" };
  const canonical = new URL(buildCommunityEventCanonicalUrl(event));
  assert.equal(canonical.origin, "https://mg251.xyz");
  assert.equal(decodeURIComponent(canonical.pathname.slice("/events/".length)), event.slug);
  assert.equal(canonical.search, "");
  assert.equal(canonical.hash, "");
  for (const source of [...platforms, "share"] as const) {
    const shared = new URL(buildCommunityEventShareUrl(event, source));
    shared.search = "";
    assert.equal(shared.toString(), canonical.toString(), source);
  }
});

test("changed public card details receive a new content version without changing the event destination", () => {
  const event = eventById("mobile-mystics-mardi-gras-ball-2027");
  const now = Date.parse("2026-12-07T18:00:00Z");
  const version = getCommunityEventCardVersion(event, now);
  const destination = buildCommunityEventCanonicalUrl(event);
  const changes: Partial<CommunityEvent>[] = [
    { title: "Updated ball name" },
    { organization: "Updated host" },
    { eventType: "Fundraiser" },
    { startDateTime: "2027-01-30T19:00:00-06:00" },
    { endDateTime: "2027-01-31T02:00:00-06:00" },
    { dateLabel: "Doors open at 7 PM Central" },
    { venueName: "Updated venue" },
    { venueAddress: "123 Updated Street" },
    { cityStateZip: "Daphne, AL 36526" },
    { locationLabel: "Meet at the north entrance" },
    { cost: "$150 per couple" },
    { audience: "All ages" },
    { flyerUrl: "/images/event-flyers/revised-flyer.png" },
    { eventArtworkUrl: "/images/event-logos/revised-art.png" },
    { organizationLogoUrl: "/images/event-logos/revised-logo.png" },
    { flyerDimensions: { width: 1080, height: 1350 } },
    { eventStatus: "cancelled" },
    { endTimeUnconfirmed: true }
  ];
  assert.equal(getCommunityEventCardVersion({ ...event }, now + 60_000), version);
  for (const change of changes) {
    const changed = { ...event, ...change };
    const context = Object.keys(change).join(", ");
    assert.notEqual(getCommunityEventCardVersion(changed, now), version, context);
    assert.equal(buildCommunityEventCanonicalUrl(changed), destination, context);
  }
  // Chicago is still December 7 at 05:59:59 UTC; midnight changes the relative label.
  assert.equal(getCommunityEventCardVersion(event, Date.parse("2026-12-08T05:59:59Z")), version);
  assert.notEqual(getCommunityEventCardVersion(event, Date.parse("2026-12-08T06:00:00Z")), version);
  const sameDayEnd = { ...event, endDateTime: "2027-01-30T23:00:00-06:00" };
  const ending = Date.parse(sameDayEnd.endDateTime);
  assert.notEqual(getCommunityEventCardVersion(sameDayEnd, ending), getCommunityEventCardVersion(sameDayEnd, ending + 1), "The image URL changes when Today becomes Event ended within the same calendar day");
});

test("organizer-confirmed status takes priority over ordinary date labels", () => {
  const event = eventById("a-night-of-royalty-2027");
  const during = Date.parse(event.startDateTime) + 60_000;
  const after = Date.parse(event.endDateTime) + 1;
  for (const now of [during, after]) {
    assert.equal(getCommunityEventStatusLabel({ ...event, eventStatus: "cancelled" }, now), "Canceled");
    assert.equal(getCommunityEventStatusLabel({ ...event, eventStatus: "postponed" }, now), "Postponed");
  }
  assert.equal(getCommunityEventStatusLabel({ ...event, eventStatus: "sold-out" }, during), "Sold out");
  assert.equal(getCommunityEventStatusLabel({ ...event, eventStatus: "sold-out" }, after), "Event ended");
  assert.equal(getCommunityEventStatusLabel({ ...event, eventStatus: "scheduled" }, during), "Today");
  assert.equal(getCommunityEventStatusLabel({ ...event, startDateTime: "not a date" }, during), null);
});

test("confirmed canceled, postponed, and sold-out captions inform visitors without inviting attendance or ticket purchases", () => {
  const base = eventById("mobile-mystics-mardi-gras-ball-2027");
  const statuses = [
    ["cancelled", /\bCanceled\b/],
    ["postponed", /\bPostponed\b/],
    ["sold-out", /\bSold out\b/]
  ] as const;
  for (const [eventStatus, notice] of statuses) {
    const event = { ...base, eventStatus };
    for (const now of [Date.parse(event.startDateTime) - 1, Date.parse(event.startDateTime) + 1]) {
      for (const platform of platforms) {
        const context = `${eventStatus}: ${platform} at ${now}`;
        const caption = buildCommunityEventCaption(event, platform, now);
        assert.match(caption, notice, context);
        assert.ok(caption.includes(event.title), context);
        assert.ok(caption.includes(formatCommunityEventShareDate(event)), context);
        assert.doesNotMatch(caption, /make plans|who[’']s (?:going|planning to go)|who you[’']re bringing|save this event|for our Mardi Gras plans|(?:buy|purchase|get|book|reserve) (?:your )?tickets|book now/i, context);
        assert.equal(caption.includes(event.ticketUrl!), false, context);
        if (platform === "x") assert.ok(captionWeight(caption) <= 280, context);
      }
    }
  }
});

test("Today and Tomorrow follow Chicago calendar dates across UTC midnight and both DST changes", () => {
  const base = eventById("crawl-o-ween-2026");
  const cases = [
    {
      startDateTime: "2027-01-09T20:30:00-06:00", endDateTime: "2027-01-09T23:00:00-06:00",
      now: "2027-01-10T01:00:00Z", label: "Today"
    },
    {
      startDateTime: "2027-01-11T19:00:00-06:00", endDateTime: "2027-01-11T22:00:00-06:00",
      now: "2027-01-11T04:00:00Z", label: "Tomorrow"
    },
    {
      startDateTime: "2026-03-08T23:00:00-05:00", endDateTime: "2026-03-08T23:59:00-05:00",
      now: "2026-03-07T00:30:00-06:00", label: "Tomorrow"
    },
    {
      startDateTime: "2026-11-01T23:30:00-06:00", endDateTime: "2026-11-01T23:59:00-06:00",
      now: "2026-10-31T00:30:00-05:00", label: "Tomorrow"
    }
  ];
  for (const { startDateTime, endDateTime, now, label } of cases) {
    assert.equal(getCommunityEventStatusLabel({ ...base, startDateTime, endDateTime }, Date.parse(now)), label, now);
  }
});

test("weekend labels favor Today or Tomorrow and do not include the following weekend", () => {
  const base = eventById("crawl-o-ween-2026");
  const cases = [
    ["2027-01-08", "2027-01-04", "This weekend"],
    ["2027-01-08", "2027-01-07", "Tomorrow"],
    ["2027-01-09", "2027-01-08", "Tomorrow"],
    ["2027-01-10", "2027-01-08", "This weekend"],
    ["2027-01-10", "2027-01-09", "Tomorrow"],
    ["2027-01-10", "2027-01-10", "Today"],
    ["2027-01-11", "2027-01-04", null],
    ["2027-01-15", "2027-01-10", null]
  ] as const;
  for (const [eventDay, currentDay, expected] of cases) {
    const event = { ...base, startDateTime: `${eventDay}T18:00:00-06:00`, endDateTime: `${eventDay}T22:00:00-06:00` };
    assert.equal(getCommunityEventStatusLabel(event, Date.parse(`${currentDay}T12:00:00-06:00`)), expected, `${currentDay} → ${eventDay}`);
  }
});

test("overnight cards stay current through the end instant and then become past-event cards", () => {
  const event = { ...eventById("a-night-of-royalty-2027"), endDateTime: "2027-02-07T02:00:00-06:00" };
  const end = Date.parse(event.endDateTime);
  assert.equal(getCommunityEventStatusLabel(event, Date.parse("2027-02-07T07:00:00Z")), "Today");
  assert.equal(getCommunityEventStatusLabel(event, end), "Today");
  assert.equal(getCommunityEventStatusLabel(event, end + 1), "Event ended");
});

test("X captions fit the weighted 280-character limit for all published events before and after ending", () => {
  for (const event of events) {
    for (const now of [Date.parse(event.startDateTime) - 1, Date.parse(event.endDateTime) + 1]) {
      const caption = buildCommunityEventCaption(event, "x", now);
      const weight = captionWeight(caption);
      assert.ok(weight <= 280, `${event.id}: ${weight} weighted characters`);
      assert.deepEqual(caption.match(/https?:\/\/\S+/gu), [buildCommunityEventShareUrl(event, "x")]);
    }
  }
});

test("X shortens a reasonably long event without exceeding its weighted limit or losing the date and host", () => {
  const event: CommunityEvent = {
    ...eventById("mobile-mystics-mardi-gras-ball-2027"),
    title: "Mobile Mardi Gras Community Celebration 🎭 and Annual Charitable Fundraising Gala for Local Families",
    organization: "The Greater Mobile Association of Mystic Societies and Community Charitable Organizations",
    venueName: "Mobile Convention Center Grand Ballroom and Waterfront Terrace"
  };
  for (const now of [Date.parse(event.startDateTime) - 1, Date.parse(event.endDateTime) + 1]) {
    const caption = buildCommunityEventCaption(event, "x", now);
    const weight = captionWeight(caption);
    assert.ok(weight <= 280, `${weight} weighted characters: ${caption}`);
    assert.match(caption, /Mobile Mardi Gras Community Celebration/);
    assert.match(caption, /Hosted by The Greater Mobile/);
    assert.ok(caption.includes(formatCommunityEventShareDate(event)));
    assert.deepEqual(caption.match(/https?:\/\/\S+/gu), [buildCommunityEventShareUrl(event, "x")]);
    assert.equal(caption.isWellFormed(), true);
  }
});

test("download filenames retain event identity and format while excluding unsafe path/header characters", () => {
  const event = eventById("mobile-mystics-mardi-gras-ball-2027");
  for (const format of formats) {
    const filename = getCommunityEventCardFilename(event, format);
    assert.equal(filename, `mg251-${event.slug}-${format}.png`);
    assert.notEqual(filename, getCommunityEventCardFilename(eventById("crawl-o-ween-2026"), format));
  }
  for (const slug of ["../../event/name?x=1#fragment", "event\r\nContent-Disposition: attachment;filename=other", "Royalty’s 🎭 Celebration", "community-event-".repeat(30)]) {
    const filename = getCommunityEventCardFilename({ slug }, "story");
    assert.match(filename, /^mg251-[A-Za-z0-9-]+-story\.png$/);
    assert.ok(filename.length <= 120, filename);
  }
  assert.equal(getCommunityEventCardFilename({ slug: "" }, "preview"), "mg251-community-event-preview.png");
  assert.equal(getCommunityEventShareTitle(event), `${event.title} | MG251`);
});
