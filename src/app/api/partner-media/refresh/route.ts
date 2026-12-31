import { getSnapshot, keyMatches, putSnapshot, validSnapshot } from "@/lib/private-media-kit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Netlify-CDN-Cache-Control": "no-store",
    "CDN-Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer"
  };
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1] || "";
  if (!keyMatches(token, process.env.MG251_MEDIA_KIT_REFRESH_KEY)) return Response.json({ error: "Not found" }, { status: 404, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: "Expected JSON" }, { status: 415, headers });
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 32000) return Response.json({ error: "Snapshot too large" }, { status: 413, headers });
    body = JSON.parse(raw);
  } catch { return Response.json({ error: "Invalid JSON" }, { status: 400, headers }); }
  if (!validSnapshot(body)) return Response.json({ error: "Invalid snapshot" }, { status: 400, headers });
  // Reject accidental replacement by an older or future-dated snapshot.
  const previous = await getSnapshot();
  const incoming = Date.parse(body.updatedAt);
  if (incoming > Date.now() + 5 * 60 * 1000 || (previous && incoming <= Date.parse(previous.updatedAt))) {
    return Response.json({ error: "Snapshot is not newer" }, { status: 409, headers });
  }
  await putSnapshot(body);
  return Response.json({ ok: true, updatedAt: body.updatedAt }, { headers });
}
