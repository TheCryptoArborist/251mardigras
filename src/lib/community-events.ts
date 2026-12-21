import communityEventsJson from "../../data/community-events.json";
import { absoluteUrl } from "@/lib/seo";
import { formatCommunityEventDate, fullEventLocation } from "@/lib/community-event-format";

export { formatCommunityEventDate, fullEventLocation } from "@/lib/community-event-format";

export type CommunityEventStatus = "pending" | "approved" | "rejected" | "needs_info" | "archived";

export type CommunityEvent = {
  id: string;
  slug: string;
  status: CommunityEventStatus;
  /** Organizer-confirmed event state, separate from publication approval. */
  eventStatus?: "scheduled" | "cancelled" | "postponed" | "sold-out";
  title: string;
  organization: string;
  eventType: string;
  ballVisibility?: "schedule-only" | "date-only";
  carnivalSeason?: number;
  startDateTime: string;
  endDateTime: string;
  venueName: string;
  venueAddress: string;
  cityStateZip: string;
  description: string;
  dateLabel?: string;
  locationLabel?: string;
  mapUrl?: string;
  ticketUrl?: string;
  ticketLabel?: string;
  cost?: string;
  audience?: string;
  publicContact?: string;
  accessibilityNotes?: string;
  parkingNotes?: string;
  flyerUrl?: string;
  /** Organizer-provided event-specific artwork, distinct from a general society logo or full flyer. */
  eventArtworkUrl?: string;
  /** Use a date-only ending for visibility when the organizer has not specified an end time. */
  endTimeUnconfirmed?: boolean;
  flyerDimensions?: { width: number; height: number };
  organizationLogoUrl?: string;
};

export const COMMUNITY_EVENT_SUBMISSION_FORM_URL = "https://www.jotform.com/form/262217749749067";
export const COMMUNITY_EVENTS_CALENDAR_TITLE = "Community Mardi Gras Events";

const communityEvents: CommunityEvent[] = (communityEventsJson as CommunityEvent[]).map((event) => ({
  ...event,
  cost: event.cost?.trim().toLowerCase() === "paid" ? "Contact organizer for pricing" : event.cost
}));

export function getApprovedCommunityEvents() {
  return communityEvents
    .filter((event) => event.status === "approved" && !event.ballVisibility)
    .sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
}

export function getApprovedBalls(season: number) {
  return communityEvents
    .filter((event) => event.status === "approved" && event.eventType === "Ball" &&
      (event.carnivalSeason ?? Number(event.startDateTime.slice(0, 4))) === season)
    .sort((a, b) => a.startDateTime.slice(0, 10).localeCompare(b.startDateTime.slice(0, 10)) ||
      new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
}

export function getUpcomingCommunityEvents(now = new Date()) {
  return getApprovedCommunityEvents().filter((event) => !hasCommunityEventEnded(event, now));
}

export function hasCommunityEventEnded(event: CommunityEvent, now = new Date()) {
  return new Date(event.endDateTime).getTime() < now.getTime();
}

export function communityEventSummary(event: CommunityEvent) {
  const venue = event.locationLabel ?? event.venueName;
  const summary = `${event.title}. ${formatCommunityEventDate(event)}${venue ? ` at ${venue}` : ""}. Hosted by ${event.organization}.`;
  if (summary.length <= 160) return summary;

  const clipped = summary.slice(0, 157);
  const boundary = clipped.lastIndexOf(" ");
  return `${clipped.slice(0, boundary > 0 ? boundary : clipped.length).replace(/[.,;:–—-]+$/, "")}…`;
}

export function getCommunityEventBySlug(slug: string) {
  return getApprovedCommunityEvents().find((event) => event.slug === slug || event.id === slug) ?? null;
}

export function getCommunityEventById(eventId: string) {
  return getApprovedCommunityEvents().find((event) => event.id === eventId || event.slug === eventId) ?? null;
}

export function buildGoogleCalendarUrl(event: CommunityEvent) {
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", event.title);
  url.searchParams.set("dates", `${formatGoogleDate(event.startDateTime)}/${formatGoogleDate(event.endTimeUnconfirmed ? event.startDateTime : event.endDateTime)}`);
  url.searchParams.set("details", buildCalendarDescription(event));
  url.searchParams.set("location", fullEventLocation(event));

  return url.toString();
}

export function buildCommunityEventIcs(event: CommunityEvent) {
  const now = formatIcsDate(new Date().toISOString());
  const uid = `${event.id}@mg251.xyz`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mardi Gras Mobile AL//Community Mardi Gras Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${formatIcsDate(event.startDateTime)}`,
    event.endTimeUnconfirmed ? null : `DTEND:${formatIcsDate(event.endDateTime)}`,
    event.eventStatus === "cancelled" ? "STATUS:CANCELLED" : null,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(buildCalendarDescription(event))}`,
    `LOCATION:${escapeIcsText(fullEventLocation(event))}`,
    event.ticketUrl ? `URL:${event.ticketUrl}` : event.mapUrl ? `URL:${event.mapUrl}` : event.flyerUrl ? `URL:${absoluteUrl(event.flyerUrl)}` : null,
    "END:VEVENT",
    "END:VCALENDAR"
  ]
    .filter(Boolean)
    .join("\r\n");
}

export function buildCommunityCalendarIcs(events = getApprovedCommunityEvents()) {
  const now = formatIcsDate(new Date().toISOString());
  const eventBlocks = events.map((event) =>
    [
      "BEGIN:VEVENT",
      `UID:${event.id}@mg251.xyz`,
      `DTSTAMP:${now}`,
      `DTSTART:${formatIcsDate(event.startDateTime)}`,
      event.endTimeUnconfirmed ? null : `DTEND:${formatIcsDate(event.endDateTime)}`,
      event.eventStatus === "cancelled" ? "STATUS:CANCELLED" : null,
      `SUMMARY:${escapeIcsText(event.title)}`,
      `DESCRIPTION:${escapeIcsText(buildCalendarDescription(event))}`,
      `LOCATION:${escapeIcsText(fullEventLocation(event))}`,
      event.ticketUrl ? `URL:${event.ticketUrl}` : event.mapUrl ? `URL:${event.mapUrl}` : event.flyerUrl ? `URL:${absoluteUrl(event.flyerUrl)}` : null,
      "END:VEVENT"
    ]
      .filter(Boolean)
      .join("\r\n")
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mardi Gras Mobile AL//Community Mardi Gras Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${COMMUNITY_EVENTS_CALENDAR_TITLE}`,
    ...eventBlocks,
    "END:VCALENDAR"
  ].join("\r\n");
}

function buildCalendarDescription(event: CommunityEvent) {
  return [
    event.description,
    event.endTimeUnconfirmed ? "Organizer has not published an event end time." : null,
    event.cost ? `Cost: ${event.cost}` : null,
    event.audience ? `Audience: ${event.audience}` : null,
    event.publicContact ? `Public contact: ${event.publicContact}` : null,
    event.ticketUrl ? `${event.ticketLabel ?? "Event / RSVP link"}: ${event.ticketUrl}` : null,
    event.mapUrl ? `Map / directions: ${event.mapUrl}` : null,
    event.flyerUrl ? `Event flyer: ${absoluteUrl(event.flyerUrl)}` : null,
    "Verify event details with the host organization before attending. This is a community-submitted Mardi Gras-related event, not the official parade schedule."
  ]
    .filter(Boolean)
    .join("\n\n");
}

function formatGoogleDate(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function formatIcsDate(value: string) {
  return formatGoogleDate(value);
}

function escapeIcsText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}
