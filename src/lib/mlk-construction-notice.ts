import type { AnnouncementWindow } from "./announcement-policy";

export const MLK_CONSTRUCTION = {
  startsAt: "2026-12-21T00:00:00-06:00",
  // Remove visitor-facing advisory after Mardi Gras Day; the article remains available.
  endsAt: "2027-02-10T00:00:00-06:00",
  homepage: false,
  path: "/parking-access/mlk-construction",
  headline: "MLK Avenue construction: Mardi Gras access",
  summary: "City plans to pause construction for February 8–9 parades on Routes D and B. No route or time changes announced."
} as const satisfies AnnouncementWindow & { path: string; headline: string; summary: string };
