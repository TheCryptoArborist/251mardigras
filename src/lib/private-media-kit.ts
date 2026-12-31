import { createHash, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

export const requiredFields = {
  reviewDate: 40,
  seasonLabel: 60,
  seasonPeriod: 90,
  seasonFacebookViews: 20,
  seasonFacebookViewers: 20,
  seasonFacebookInteractions: 20,
  seasonFacebookVisits: 20,
  seasonYouTubeViews: 20,
  seasonYouTubeImpressions: 20,
  seasonYouTubeWatchHours: 20,
  seasonYouTubeNetSubscribers: 20,
  seasonInstagramViews: 20,
  seasonInstagramReach: 20,
  seasonInstagramInteractions: 20,
  seasonInstagramVisits: 20,
  annualPeriod: 90,
  annualFacebookViews: 20,
  annualFacebookViewers: 20,
  annualFacebookInteractions: 20,
  priorFacebookViews: 20,
  priorFacebookInteractions: 20,
  annualFacebookNetFollows: 20,
  annualFacebookStartingFollowers: 20,
  annualFacebookEndFollowers: 20,
  annualInstagramViews: 20,
  priorInstagramViews: 20,
  annualInstagramInteractions: 20,
  annualYouTubeViews: 20,
  priorYouTubeViews: 20,
  annualYouTubeNetSubscribers: 20,
  annualYouTubeEnd: 40,
  facebookFollowers: 20,
  youtubeSubscribers: 20,
  instagramFollowers: 20,
  demographicsDate: 40,
  mobileShare: 20,
  tenCityShare: 20,
  unitedStatesShare: 20
} as const;

export type Snapshot = {
  schemaVersion: 1;
  updatedAt: string;
  fields: Record<keyof typeof requiredFields, string>;
  current?: { period: string; views: number; interactions: number; platformScope: string };
};

const numericField = /Views$|Viewers$|Interactions$|Visits$|Impressions$|WatchHours$|Subscribers$|Reach$|Follows$|Followers$|Share$/;
const plainNumber = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;
const safeText = /^[\p{L}\p{N}\s,.·–—:%+()/-]+$/u;

export function validSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<Snapshot>;
  if (s.schemaVersion !== 1 || typeof s.updatedAt !== "string" || !Number.isFinite(Date.parse(s.updatedAt)) || !s.fields || typeof s.fields !== "object") return false;
  for (const [key, max] of Object.entries(requiredFields)) {
    const val = (s.fields as Record<string, unknown>)[key];
    if (typeof val !== "string" || val.length === 0 || val.length > max) return false;
    if (numericField.test(key)) {
      if (!plainNumber.test(val) || !Number.isFinite(Number(val)) || Number(val) > 1e12 || (key.endsWith("Share") && Number(val) > 100)) return false;
    } else if (!safeText.test(val)) return false;
  }
  if (s.current !== undefined) {
    const c = s.current;
    if (!c || typeof c.period !== "string" || c.period.length > 90 || !safeText.test(c.period) || typeof c.platformScope !== "string" || c.platformScope.length > 90 || !safeText.test(c.platformScope) || !Number.isSafeInteger(c.views) || c.views < 0 || !Number.isSafeInteger(c.interactions) || c.interactions < 0) return false;
  }
  return true;
}

export function keyMatches(candidate: string, configured: string | undefined): boolean {
  if (!configured || configured.length < 32 || candidate.length > 256) return false;
  return timingSafeEqual(createHash("sha256").update(candidate).digest(), createHash("sha256").update(configured).digest());
}

function store() {
  // No preview may overwrite production. Distinct stores are selected by Netlify context.
  const context = process.env.CONTEXT || "development";
  const name = context === "production" ? "mg251-partner-media-prod" : "mg251-partner-media-preview";
  return getStore({ name, consistency: "strong" });
}

export async function getSnapshot(): Promise<Snapshot | null> {
  try {
    const latest = await store().get("verified-snapshot-v1", { type: "json" });
    if (validSnapshot(latest)) return latest;
  } catch {
    // The independently configured initial snapshot remains private and available.
  }
  try {
    const seed = JSON.parse(process.env.MG251_MEDIA_KIT_INITIAL_JSON || "null");
    return validSnapshot(seed) ? seed : null;
  } catch { return null; }
}

export async function putSnapshot(snapshot: Snapshot) {
  if (!validSnapshot(snapshot)) throw new Error("Invalid media-kit snapshot");
  await store().setJSON("verified-snapshot-v1", snapshot);
}

export function secureHeaders() {
  return {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "private, no-store, max-age=0",
    "Netlify-CDN-Cache-Control": "no-store",
    "CDN-Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  };
}
