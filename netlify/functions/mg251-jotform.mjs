import { getAlert, readJotform, secretMatches } from "../lib/mg251-telegram.mjs";
import { deliver, enqueue, findOwner } from "../lib/mg251-telegram-queue.mjs";

export const config = { method: "POST" };

export default async function receiveJotform(request, context) {
  const token = Netlify.env.get("MG251_TELEGRAM_BOT_TOKEN");
  const secret = Netlify.env.get("MG251_JOTFORM_WEBHOOK_KEY");
  const formKey = new URL(request.url).searchParams.get("key");
  if (!token || !secretMatches(secret, formKey)) return new Response(null, { status: 404 });

  let alert;
  try {
    alert = getAlert(await readJotform(request));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!alert) return new Response(null, { status: 400 });

  try {
    const inserted = await enqueue(alert);
    if (inserted && context.waitUntil) {
      context.waitUntil((async () => {
        const owner = await findOwner();
        if (owner) await deliver({ token, owner, id: alert.submissionId });
      })().catch(() => console.warn("MG251 Telegram immediate delivery deferred")));
    }
    return new Response(null, { status: 202 });
  } catch {
    // Keep private payloads and webhook credentials out of logs.
    console.warn("MG251 Telegram queue write failed");
    return new Response(null, { status: 503 });
  }
}
