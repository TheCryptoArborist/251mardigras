import { homepageAnnouncementMode } from "./announcement-policy";

// A temporary, organizer-confirmed notice. Keep the event URL permanent.
export const BOWL_CANCELLATION = {
  slug: "greers-markets-mardi-gras-parade-2026",
  path: "/events/greers-markets-mardi-gras-parade-2026",
  startsAt: "2026-12-21T13:10:00-06:00",
  endsAt: "2026-12-23T13:10:00-06:00",
  afterFullSize: "hidden",
  eventTitle: "Greer’s Market Mardi Gras Parade",
  headline: "68 Ventures Bowl Parade Canceled",
  description: "The 68 Ventures Bowl has canceled the Greer’s Market Mardi Gras Parade in downtown Mobile, Alabama, originally scheduled for Tuesday, December 22, 2026 at 6:30 PM CT, due to forecasted inclement weather.",
  seoTitle: "68 Ventures Bowl Parade Canceled — Greer’s Market Mardi Gras Parade",
  seoDescription: "The 68 Ventures Bowl canceled the Greer’s Market Mardi Gras Parade in Mobile, Alabama, scheduled for December 22, 2026, due to forecasted inclement weather.",
  logoPath: "/images/announcements/68-ventures-bowl-logo.png"
} as const;

export function isBowlCancellationNoticeActive(now: number) {
  return homepageAnnouncementMode(BOWL_CANCELLATION, now) === "full";
}
