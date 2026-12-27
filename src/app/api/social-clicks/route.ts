import { getStore } from "@netlify/blobs";
import { centralDay, clickKey } from "@/lib/social-clicks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Totals = Record<string, number>;
// Local review must never write to the live site's analytics store.
const local = process.env.NODE_ENV === "development" || process.env.MG251_LOCAL_PREVIEW === "1";
const previewCounts = new Map<string, Totals>();

async function increment(day: string, key: string) {
  if (local) {
    const totals = previewCounts.get(day) ?? {};
    totals[key] = (totals[key] ?? 0) + 1;
    previewCounts.set(day, totals);
    return true;
  }
  const store = getStore({ name: "mg251-social-clicks", consistency: "strong" });
  // Concurrent visitors can click at the same time. Retry conflicting writes.
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await store.getWithMetadata(day, { type: "json" });
    const totals: Totals = existing?.data ?? {};
    totals[key] = (totals[key] ?? 0) + 1;
    const result = await store.setJSON(day, totals, existing?.etag ? { onlyIfMatch: existing.etag } : { onlyIfNew: true });
    if (result.modified) return true;
  }
  return false;
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, { status: 403 });
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 80) return new Response(null, { status: 400 });
  const body = await request.text();
  const [page, placement, destination] = body.split("/");
  if (clickKey(page, placement, destination) !== body) return new Response(null, { status: 400 });
  try {
    const saved = await increment(centralDay(), body);
    return new Response(null, { status: saved ? 204 : 503 });
  } catch {
    return new Response(null, { status: 503 });
  }
}

// The production report is private in Netlify Blobs. Only local previews expose test counts.
export function GET() {
  if (!local) return new Response(null, { status: 404 });
  return Response.json(Object.fromEntries(previewCounts), { headers: { "Cache-Control": "no-store" } });
}
