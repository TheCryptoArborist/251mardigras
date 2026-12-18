// The Float J captain review is hosted separately so its private schedule and
// password never enter this public repository or the community calendar.
const FLOAT_J_REVIEW_URL = "https://mobile-mystics-float-j.arborist63.chatgpt.site/";

export const dynamic = "force-dynamic";

function openFloatJ() {
  return new Response(null, {
    status: 307,
    headers: {
      Location: FLOAT_J_REVIEW_URL,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export function GET() {
  return openFloatJ();
}

export function HEAD() {
  return openFloatJ();
}
