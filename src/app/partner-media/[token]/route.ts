import { getSnapshot, keyMatches, secureHeaders } from "@/lib/private-media-kit";
import { renderMediaKit } from "@/lib/private-media-kit-template";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!keyMatches(token, process.env.MG251_MEDIA_KIT_SHARE_KEY)) {
    return new Response("Not found", { status: 404, headers: secureHeaders() });
  }
  const snapshot = await getSnapshot();
  if (!snapshot) {
    return new Response("Media kit temporarily unavailable.", { status: 503, headers: secureHeaders() });
  }
  return new Response(renderMediaKit(snapshot), { headers: secureHeaders() });
}
