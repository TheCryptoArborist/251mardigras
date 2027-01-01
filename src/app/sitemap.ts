import type { MetadataRoute } from "next";
import paradeSchedule2027 from "../../data/parade-schedule-2027.json";
import type { ParadeSchedule } from "@/components/ScheduleRouteViewer";
import { getApprovedCommunityEvents } from "@/lib/community-events";
import { absoluteUrl } from "@/lib/seo";
import { guidePaths } from "@/lib/visitor-guides";
import { MLK_CONSTRUCTION } from "@/lib/mlk-construction-notice";
import { BOWL_CANCELLATION } from "@/lib/homepage-cancellation-notice";
import { ARCADE_GAMES } from "@/lib/arcade";
import { FANTASY_ISLAND_COUNTDOWN } from "@/lib/countdown-share";
import { ETRUSCANS_2028_PATH } from "@/lib/etruscans-2028";

import { MOBILE_MYSTICS_BALL_COUNTDOWN } from "@/lib/mobile-mystics";

const paradeSchedule = paradeSchedule2027 as ParadeSchedule;

const staticRoutes: MetadataRoute.Sitemap = [
  ...guidePaths.map(path => ({ url: absoluteUrl(path), changeFrequency: "weekly" as const, priority: 0.85 })),
  { url: absoluteUrl("/news"), changeFrequency: "daily", priority: 0.9 },
  { url: absoluteUrl("/balls"), changeFrequency: "daily", priority: 0.85 },
  { url: absoluteUrl("/kingcakeoff"), changeFrequency: "weekly", priority: 0.8 },
  { url: absoluteUrl("/faq"), changeFrequency: "weekly", priority: 0.9 },
  { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
  { url: absoluteUrl("/countdown"), changeFrequency: "daily", priority: 0.85 },
  { url: absoluteUrl("/links"), changeFrequency: "daily", priority: 0.95 },
  { url: absoluteUrl("/links/support"), changeFrequency: "weekly", priority: 0.82 },
  { url: absoluteUrl("/links/history-culture"), changeFrequency: "weekly", priority: 0.8 },
  { url: absoluteUrl("/links/social-channels"), changeFrequency: "weekly", priority: 0.82 },
  { url: absoluteUrl("/watch"), changeFrequency: "daily", priority: 0.95 },
  { url: absoluteUrl("/replays"), changeFrequency: "weekly", priority: 0.9 },
  { url: absoluteUrl("/events"), changeFrequency: "daily", priority: 0.9 },
  { url: absoluteUrl("/play"), changeFrequency: "weekly", priority: 0.8 },
  { url: absoluteUrl("/submit-event"), changeFrequency: "monthly", priority: 0.75 },
  { url: absoluteUrl("/food-drink"), changeFrequency: "weekly", priority: 0.85 },
  { url: absoluteUrl(MLK_CONSTRUCTION.path), lastModified: new Date(MLK_CONSTRUCTION.startsAt), changeFrequency: "monthly", priority: 0.7 },
  { url: absoluteUrl("/parking-access"), changeFrequency: "weekly", priority: 0.85 },
  { url: absoluteUrl("/weather"), changeFrequency: "daily", priority: 0.8 },
  { url: absoluteUrl("/mardi-gras-gear"), changeFrequency: "weekly", priority: 0.75 },
  { url: absoluteUrl("/mardi-gras-gear/lemon-ts"), changeFrequency: "weekly", priority: 0.7 },
  { url: absoluteUrl("/mardi-gras-gear/pops-midtown"), changeFrequency: "weekly", priority: 0.7 },
  { url: absoluteUrl("/mardi-gras-gear/meyers-den"), changeFrequency: "weekly", priority: 0.7 },
  { url: absoluteUrl("/history"), changeFrequency: "monthly", priority: 0.8 },
  { url: absoluteUrl("/mystic-societies/etruscans"), changeFrequency: "monthly", priority: 0.72 },
  { url: absoluteUrl(FANTASY_ISLAND_COUNTDOWN.path), changeFrequency: "weekly", priority: 0.72 },
  { url: absoluteUrl(MOBILE_MYSTICS_BALL_COUNTDOWN.path), changeFrequency: "weekly", priority: 0.72 },
  { url: absoluteUrl(ETRUSCANS_2028_PATH), changeFrequency: "weekly", priority: 0.72 },
  { url: absoluteUrl("/schedule"), changeFrequency: "weekly", priority: 0.8 }
];

export default function sitemap(): MetadataRoute.Sitemap {
  const eventRoutes = getApprovedCommunityEvents().map((event) => ({
    url: absoluteUrl(`/events/${event.slug}`),
    ...(event.slug === BOWL_CANCELLATION.slug ? { lastModified: new Date(BOWL_CANCELLATION.startsAt) } : {}),
    changeFrequency: "weekly" as const,
    priority: 0.72
  }));
  const paradeRoutes = paradeSchedule.days.flatMap((day) => day.parades.map((parade) => ({
    url: absoluteUrl(`/schedule/${parade.id}`),
    changeFrequency: "weekly" as const,
    priority: 0.7
  })));

  const arcadeRoutes = ARCADE_GAMES.map((game) => ({ url: absoluteUrl(`/play/${game.slug}`), changeFrequency: "monthly" as const, priority: 0.65 }));
  return [...staticRoutes, ...arcadeRoutes, ...eventRoutes, ...paradeRoutes];
}
