import { timingSafeEqual } from "node:crypto";

const FORMS = {
  "262217749749067": "community event",
  "263255927154058": "Mardi Gras ball",
};

export function secretMatches(expected, actual) {
  if (typeof expected !== "string" || typeof actual !== "string" || !expected || !actual) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function readJotform(request) {
  const limit = 2 * 1024 * 1024;
  const contentType = request.headers.get("content-type") || "";
  if (!/^(multipart\/form-data|application\/(?:x-www-form-urlencoded|json))(?:;|$)/i.test(contentType)) {
    throw new Error("Unsupported submission encoding");
  }
  if (!request.body || Number(request.headers.get("content-length")) > limit) {
    throw new Error("Invalid submission size");
  }
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error("Invalid submission size");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Response(Buffer.concat(chunks), { headers: { "content-type": contentType } });
  return contentType.toLowerCase().startsWith("application/json")
    ? body.json()
    : Object.fromEntries(await body.formData());
}

function clean(value) {
  return typeof value === "string"
    ? value.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160)
    : "";
}

function field(raw, aliases) {
  for (const [key, value] of Object.entries(raw)) {
    const normalized = key.replace(/^(?:q\d+_)+/i, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (aliases.includes(normalized)) return value;
  }
  // Some Jotform versions flatten date parts into bracketed keys.
  const parts = {};
  for (const [key, value] of Object.entries(raw)) {
    const match = key.match(/^(.*)\[(month|day|year)\]$/i);
    if (!match) continue;
    const name = match[1].replace(/^(?:q\d+_)+/i, "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (aliases.includes(name)) parts[match[2].toLowerCase()] = value;
  }
  return Object.keys(parts).length ? parts : undefined;
}

function dateLabel(input) {
  if (input && typeof input === "object" && !Array.isArray(input)) {
    const { month, day, year } = input;
    if (/^\d{1,2}$/.test(String(month)) && /^\d{1,2}$/.test(String(day)) && /^\d{4}$/.test(String(year))) {
      const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
      if (date.getUTCFullYear() === Number(year) && date.getUTCMonth() + 1 === Number(month) && date.getUTCDate() === Number(day)) {
        return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
      }
    }
    return "";
  }
  const text = clean(input);
  return /^[\d/. -]{6,12}$/.test(text) ? text : "";
}

export function getAlert(payload) {
  if (!payload || typeof payload !== "object") return null;
  const formId = String(payload.formID ?? payload.form_id ?? "");
  const submissionId = String(payload.submissionID ?? payload.submission_id ?? "");
  if (!Object.hasOwn(FORMS, formId) || !/^\d{10,30}$/.test(submissionId)) return null;

  let raw = payload.rawRequest ?? payload;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch { raw = {}; }
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) raw = {};
  const isBall = formId === "263255927154058";
  const permission = clean(field(raw, ["radio9", "publicationpermission"])).toLowerCase();
  const privateBall = isBall && permission !== "full listing" && permission !== "date only";
  const title = isBall
    ? clean(field(raw, ["textbox11", "ballname"]))
    : clean(field(raw, ["eventname", "eventname3", "nameofevent"]));
  const host = clean(field(raw, isBall
    ? ["textbox1", "societyname"]
    : ["organizationname", "organizationname1", "hostorganization"]));
  const date = dateLabel(field(raw, isBall
    ? ["datetime12", "balldate"]
    : ["eventdate", "eventdate5", "dateofevent"]));
  return {
    submissionId,
    message: [
      `🎭 MG251 · New ${FORMS[formId]} submission`,
      privateBall ? "Private or unconfirmed publication permission" : "",
      !privateBall && (!isBall || permission === "full listing") && title ? `Event: ${title}` : "",
      !privateBall && host ? `Organization: ${host}` : "",
      !privateBall && date ? `Date: ${date}` : "",
      "Pending review. Nothing was published.",
      `https://www.jotform.com/inbox/${formId}`,
    ].filter(Boolean).join("\n"),
  };
}

export async function telegram(token, method, body, fetcher = fetch) {
  try {
    const response = await fetcher(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(7000),
    });
    const result = await response.json();
    if (response.ok && result.ok) return { ok: true, result: result.result };
    return { ok: false, retryAfter: Number(result?.parameters?.retry_after) || 0 };
  } catch {
    // Never log Telegram's request URL, which contains the bot token.
    return { ok: false, retryAfter: 0 };
  }
}

export function sendTelegram(token, owner, message) {
  return telegram(token, "sendMessage", {
    chat_id: owner,
    text: message,
    link_preview_options: { is_disabled: true },
  });
}

export function privatePairingChat(updates, code) {
  if (!code || !Array.isArray(updates)) return null;
  const matches = new Set();
  for (const { message } of updates) {
    if (message?.chat?.type !== "private" || message.from?.id !== message.chat.id || (!Number.isSafeInteger(message.chat.id) || message.chat.id <= 0)) continue;
    if (secretMatches(`/start ${code}`, message.text)) matches.add(String(message.chat.id));
  }
  return matches.size === 1 ? [...matches][0] : null;
}
