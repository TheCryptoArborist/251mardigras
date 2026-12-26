import { deliver, pairOwner } from "../lib/mg251-telegram-queue.mjs";

export const config = { schedule: "*/2 * * * *" };

export default async function retryAlerts() {
  const token = Netlify.env.get("MG251_TELEGRAM_BOT_TOKEN");
  if (!token) return new Response(null, { status: 204 });
  try {
    const owner = await pairOwner(token, Netlify.env.get("MG251_TELEGRAM_PAIRING_CODE"));
    if (owner) {
      const deadline = Date.now() + 13000;
      for (let i = 0; i < 5 && Date.now() < deadline; i++) {
        if (!await deliver({ token, owner })) break;
      }
    }
    return new Response(null, { status: 204 });
  } catch {
    console.warn("MG251 Telegram retry invocation failed");
    return new Response(null, { status: 503 });
  }
}
