import { createParadeShareEvent } from "./countdown-share";

type Parade = Parameters<typeof createParadeShareEvent>[0];
type Day = { date: string; label: string; specialLabel?: string; parades: Parade[] };
type Listing = {
  id: string; slug: string; title: string; status: string; ballVisibility?: string;
  eventStatus?: string; startDateTime: string; endDateTime: string;
  cityStateZip: string; venueName: string; locationLabel?: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
});

export function mobileDateKey(date: Date): string | null {
  if (!Number.isFinite(date.getTime())) return null;
  const parts = dateFormatter.formatToParts(date);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}

export function selectParadeDay(days: Day[], now = new Date()) {
  const today = mobileDateKey(now);
  if (!today) return null;

  for (const day of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    if (day.date < today || !day.parades.length) continue;
    const lineup = day.parades.map((parade) => createParadeShareEvent(parade, day))
      .sort((a, b) => (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity));
    const todayLineup = day.date === today;
    return {
      day, todayLineup, lineup,
      featured: lineup.find((parade) => (parade.startsAt ?? Infinity) >= now.getTime()) ?? lineup[0]
    };
  }
  return null;
}

function publicDowntownListing(event: Listing) {
  return event.status === "approved" && !event.ballVisibility &&
    event.eventStatus !== "cancelled" && event.eventStatus !== "postponed" &&
    (/\bMobile,\s*AL\s+36602\b/i.test(event.cityStateZip) ||
      /\bdowntown Mobile\b/i.test([event.locationLabel, event.venueName].join(" ")) ||
      /^(?:Arthur R\. Outlaw )?Mobile Convention Center$/i.test(event.venueName.trim()));
}

export function getDowntownDiscoveries<T extends Listing>(
  events: T[], options: { date?: string; excludeParade?: { id: string; name: string }; now?: Date } = {}
): T[] {
  const { date, excludeParade, now = new Date() } = options;
  return events.filter((event) => {
    if (!publicDowntownListing(event)) return false;
    if (excludeParade && (event.id === excludeParade.id || event.slug === excludeParade.id ||
      event.title.trim().toLowerCase() === excludeParade.name.trim().toLowerCase())) return false;
    const start = new Date(event.startDateTime);
    if (!Number.isFinite(start.getTime())) return false;
    return date ? mobileDateKey(start) === date : new Date(event.endDateTime).getTime() >= now.getTime();
  }).sort((a, b) => Date.parse(a.startDateTime) - Date.parse(b.startDateTime));
}

export function paradeRoutePdf(route = "") {
  const match = /^Route ([A-I])$/i.exec(route);
  return match ? `/api/route-maps/${match[1].toLowerCase()}` : null;
}
