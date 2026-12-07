import type { CommunityEvent } from "@/lib/community-events";
import { formatCommunityEventDate, fullEventLocation } from "@/lib/community-event-format";
import {
  COUNTDOWN_CARD_SIZES,
  COUNTDOWN_PLATFORM_PRESETS,
  COUNTDOWN_SHARE_PLATFORMS,
  type CardFormat,
  type SharePlatform
} from "@/lib/countdown-share";

export const EVENT_CARD_SIZES = COUNTDOWN_CARD_SIZES;
// Keep each platform's recommended size while allowing any image format.
export const EVENT_PLATFORM_PRESETS = Object.fromEntries(
  Object.entries(COUNTDOWN_PLATFORM_PRESETS).map(([platform, preset]) => [platform, {
    ...preset,
    formats: [preset.defaultFormat, ...(["feed", "square", "story", "preview"] as CardFormat[]).filter((format) => format !== preset.defaultFormat)]
  }])
) as typeof COUNTDOWN_PLATFORM_PRESETS;
export const EVENT_SHARE_PLATFORMS = COUNTDOWN_SHARE_PLATFORMS;
export { formatCommunityEventDate as formatCommunityEventShareDate };
export type { CardFormat, SharePlatform };
export type EventCardStyle = "flyer" | "classic";

export function getDefaultCommunityEventCardStyle(event: Pick<CommunityEvent, "flyerUrl" | "eventArtworkUrl">): EventCardStyle {
  return event.flyerUrl || event.eventArtworkUrl ? "flyer" : "classic";
}

export function buildCommunityEventCanonicalUrl(event: Pick<CommunityEvent, "slug">) {
  return new URL(`/events/${encodeURIComponent(event.slug)}`, "https://mg251.xyz").toString();
}

function centralDateKey(time: number) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(time);
}

/** Relative labels are a snapshot; every card also retains its absolute date. */
export function getCommunityEventStatusLabel(event: Pick<CommunityEvent, "startDateTime" | "endDateTime" | "eventStatus" | "endTimeUnconfirmed" | "ballVisibility">, now = Date.now()): string | null {
  if (event.eventStatus === "cancelled") return "Canceled";
  if (event.eventStatus === "postponed") return "Postponed";
  const start = Date.parse(event.startDateTime);
  const end = Date.parse(event.endDateTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(now)) return null;
  if (end < now) return "Event ended";
  if (event.eventStatus === "sold-out") return "Sold out";
  const today = centralDateKey(now);
  const eventDay = centralDateKey(start);
  if (eventDay === today || (start <= now && end >= now)) return "Today";
  // Compare calendar dates, not elapsed 24-hour periods, across DST changes.
  const todayUtc = Date.parse(`${today}T12:00:00Z`);
  const eventUtc = Date.parse(`${eventDay}T12:00:00Z`);
  const daysAway = Math.round((eventUtc - todayUtc) / 86_400_000);
  if (daysAway === 1) return "Tomorrow";
  const weekday = new Date(todayUtc).getUTCDay();
  const daysToFriday = (5 - weekday + 7) % 7;
  const weekendStart = weekday === 0 || weekday === 6 ? 0 : daysToFriday;
  const weekendEnd = weekday === 0 ? 0 : weekday === 6 ? 1 : daysToFriday + 2;
  if (daysAway >= weekendStart && daysAway <= weekendEnd) return "This weekend";
  return null;
}

/** Public content fingerprint, not a security hash. Changed details get a fresh image URL. */
export function getCommunityEventCardVersion(event: Pick<CommunityEvent, "id"> & Partial<CommunityEvent>, now = Date.now()) {
  const currentStatus = event.startDateTime && event.endDateTime
    ? getCommunityEventStatusLabel({ ...event, startDateTime: event.startDateTime, endDateTime: event.endDateTime }, now) : null;
  const fields = [event.id, event.slug, event.title, event.organization, event.eventType,
    event.startDateTime, event.endDateTime, event.dateLabel, event.locationLabel,
    event.venueName, event.venueAddress, event.cityStateZip, event.cost, event.audience,
    event.flyerUrl, event.eventArtworkUrl, event.organizationLogoUrl, event.flyerDimensions,
    event.eventStatus, event.endTimeUnconfirmed, currentStatus];
  const input = JSON.stringify(fields);
  let hash = 2166136261;
  for (let index = 0; index < input.length; index++) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
  return `2-${(hash >>> 0).toString(36)}-${centralDateKey(now)}`;
}

export function buildCommunityEventShareUrl(event: Pick<CommunityEvent, "slug">, source: SharePlatform | "share" = "share") {
  const url = new URL(buildCommunityEventCanonicalUrl(event));
  url.searchParams.set("utm_source", source);
  url.searchParams.set("utm_medium", "social");
  url.searchParams.set("utm_campaign", "community_event_share");
  return url.toString();
}

export function buildCommunityEventCardUrl(event: Pick<CommunityEvent, "id"> & Partial<CommunityEvent>, format: CardFormat, download = false, style: EventCardStyle = getDefaultCommunityEventCardStyle(event)) {
  const params = new URLSearchParams({ format, style, v: getCommunityEventCardVersion(event) });
  if (download) params.set("download", "1");
  return `/api/events/${encodeURIComponent(event.id)}/share-card?${params}`;
}

export function getCommunityEventCardFilename(event: Pick<CommunityEvent, "slug">, format: CardFormat, style?: EventCardStyle) {
  const slug = event.slug.replace(/[^a-z0-9-]/gi, "-").slice(0, 100) || "community-event";
  return `mg251-${slug}${style ? `-${style}` : ""}-${format}.png`;
}

export function getCommunityEventShareTitle(event: Pick<CommunityEvent, "title">) {
  return `${event.title} | MG251`;
}

export function buildCommunityEventCaption(event: CommunityEvent, platform: SharePlatform, now = Date.now()) {
  const ended = Date.parse(event.endDateTime) < now;
  const confirmedNotice = event.eventStatus === "cancelled" ? "Canceled. Check with the organizer for updates."
    : event.eventStatus === "postponed" ? "Postponed. Check with the organizer for a new date."
      : event.eventStatus === "sold-out" && !ended ? "Sold out. Check with the organizer for any availability updates." : null;
  const date = formatCommunityEventDate(event);
  const location = fullEventLocation(event);
  const url = buildCommunityEventShareUrl(event, platform);
  const detailsLabel = event.flyerUrl ? "details and flyer" : event.eventArtworkUrl ? "details and artwork" : "event details";

  if (platform === "x") return buildXCaption(event, date, url, ended, confirmedNotice ? getCommunityEventStatusLabel(event, now) : null);

  const details = [
    `🎭 ${event.title}`,
    `Hosted by ${event.organization}`,
    confirmedNotice ?? (ended ? "This event has ended. Details are saved for reference." : null),
    `📅 ${date}`,
    location ? `📍 ${location}` : null,
    event.cost ? `🎟️ ${event.cost}` : null,
    event.audience ? event.audience : null
  ].filter(Boolean).join("\n");

  const invitations: Record<Exclude<SharePlatform, "x">, string> = {
    facebook: ended
      ? "Find this event’s saved details and more community events on MG251:"
      : `Make plans with your Mardi Gras crew—share this event and tag who you’re bringing! Find the ${detailsLabel} on MG251:`,
    instagram: `${ended ? "Find more community events" : "Save this event and send it to your Mardi Gras crew"}!\n\nFollow @mardi_gras_mobile_alabama for Mobile Mardi Gras updates. Find event details at MG251.xyz.`,
    tiktok: `${ended ? "Explore more Mobile Mardi Gras events" : "Who’s going with you? Share this with your Mardi Gras crew"}!\n\nFollow @mobilemardigras for local clips and updates. Event details at MG251.xyz.`,
    youtube: `${ended ? "Explore more events on the MG251 community calendar." : "Who’s planning to go? Tell us in the comments!"}\n\nSubscribe to @MobileMardiGras for Mardi Gras videos and live coverage. Find event details at MG251.xyz.`,
    other: ended ? "Saved event details and the community calendar:" : `Here’s an event for our Mardi Gras plans. Find the ${detailsLabel}:`
  };
  const link = EVENT_PLATFORM_PRESETS[platform].includeLinkInCaption ? `\n${url}` : "";
  const tags = platform === "instagram" || platform === "tiktok" ? "\n\n#MobileMardiGras #MobileAlabama #MG251" : "";
  const invitation = confirmedNotice ? "Find the event listing and organizer information on MG251.xyz." : invitations[platform];
  return `${details}\n\n${invitation}${link}${tags}`;
}

function conservativeTextWeight(value: string) {
  // Counting each non-ASCII code point twice also leaves room for Unicode
  // punctuation and emoji without undercounting X's weighted text limit.
  return Array.from(value).reduce((weight, character) => weight + (character.codePointAt(0)! <= 0x7f ? 1 : 2), 0);
}

function shorten(value: string, limit: number) {
  if (conservativeTextWeight(value) <= limit) return value;
  let shortened = "";
  let weight = 0;
  for (const character of value) {
    const nextWeight = conservativeTextWeight(character);
    if (weight + nextWeight > limit - 2) break;
    shortened += character;
    weight += nextWeight;
  }
  return `${shortened.trimEnd()}…`;
}

function buildXCaption(event: CommunityEvent, date: string, url: string, ended: boolean, notice: string | null = null) {
  const status = notice ? `${notice}\n` : ended ? "Past community event\n" : "";
  const venue = event.locationLabel || event.venueName;
  let title = event.title;
  let organization = event.organization;
  let dateLine = date;
  let venueLine = venue ? `\n📍 ${venue}` : "";
  const body = () => `${status}${title}\nHosted by ${organization}\n${dateLine}${venueLine}`;
  // Reserve 23 for the shared URL, two newlines, and six for #MG251.
  const bodyLimit = 248;
  const excess = () => conservativeTextWeight(body()) - bodyLimit;
  if (excess() > 0) venueLine = "";
  if (excess() > 0) organization = shorten(organization, Math.max(24, conservativeTextWeight(organization) - excess()));
  if (excess() > 0) title = shorten(title, Math.max(32, conservativeTextWeight(title) - excess()));
  if (excess() > 0) dateLine = shorten(dateLine, Math.max(24, conservativeTextWeight(dateLine) - excess()));
  return `${body()}\n${url}\n#MG251`;
}
