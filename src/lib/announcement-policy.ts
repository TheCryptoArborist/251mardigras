// All homepage announcements must use this policy. The 48-hour limit is a hard cap.
export const HOMEPAGE_FULL_SIZE_MS = 48 * 60 * 60 * 1000;

export type AnnouncementWindow = {
  startsAt: string;
  endsAt: string;
  homepage?: boolean;
  fullSizeUntil?: string;
  afterFullSize?: "compact" | "hidden";
};

export function isAnnouncementActive(notice: AnnouncementWindow, now: number): boolean {
  return Number.isFinite(now) && now >= Date.parse(notice.startsAt) && now < Date.parse(notice.endsAt);
}

export function homepageAnnouncementMode(notice: AnnouncementWindow, now: number): "full" | "compact" | "hidden" {
  if (notice.homepage === false || !isAnnouncementActive(notice, now)) return "hidden";
  const start = Date.parse(notice.startsAt);
  const configured = notice.fullSizeUntil ? Date.parse(notice.fullSizeUntil) : Infinity;
  const fullEnd = Math.min(start + HOMEPAGE_FULL_SIZE_MS, Date.parse(notice.endsAt), configured);
  return now < fullEnd ? "full" : notice.afterFullSize ?? "compact";
}
