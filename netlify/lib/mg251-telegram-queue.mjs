import { getDatabase } from "@netlify/database";
import { randomUUID } from "node:crypto";
import { privatePairingChat, sendTelegram, telegram } from "./mg251-telegram.mjs";

const db = () => getDatabase().pool;

export async function enqueue(alert, pool = db()) {
  const { rowCount } = await pool.query(
    "INSERT INTO mg251_telegram_alerts (submission_id, message) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [alert.submissionId, alert.message],
  );
  return rowCount === 1;
}

export async function findOwner(pool = db()) {
  const { rows } = await pool.query("SELECT chat_id FROM mg251_telegram_owner WHERE singleton");
  return rows[0]?.chat_id ?? null;
}

export async function pairOwner(token, code, pool = db()) {
  const owner = await findOwner(pool);
  if (owner || !code) return owner;
  const updates = await telegram(token, "getUpdates", { offset: -100, allowed_updates: ["message"] });
  const chat = updates.ok ? privatePairingChat(updates.result, code) : null;
  if (!chat) return null;
  const result = await pool.query(
    "INSERT INTO mg251_telegram_owner (chat_id) VALUES ($1) ON CONFLICT DO NOTHING",
    [chat],
  );
  if (result.rowCount !== 1) return findOwner(pool);
  await sendTelegram(token, chat, "🎭 MG251 Alerts is connected. You’ll get new submission notices here.");
  return chat;
}

export async function deliver({ token, owner, id = null, pool = db(), send = sendTelegram }) {
  const claim = randomUUID();
  const { rows } = await pool.query(
    `UPDATE mg251_telegram_alerts
      SET claim = $1, due_at = now() + interval '1 minute', attempts = attempts + 1
      WHERE submission_id IN (
        SELECT submission_id FROM mg251_telegram_alerts
        WHERE sent_at IS NULL AND due_at <= now() AND ($2::text IS NULL OR submission_id = $2)
        ORDER BY due_at, submission_id LIMIT 1 FOR UPDATE SKIP LOCKED
      ) RETURNING submission_id, message, attempts`,
    [claim, id],
  );
  if (!rows.length) return false;
  const item = rows[0];
  const result = await send(token, owner, item.message);
  if (result.ok) {
    await pool.query(
      "UPDATE mg251_telegram_alerts SET sent_at = now(), message = NULL, claim = NULL WHERE submission_id = $1 AND claim = $2",
      [item.submission_id, claim],
    );
  } else {
    const backoff = Math.min(3600, 30 * 2 ** Math.min(item.attempts, 7));
    const delay = Math.min(86400, Math.max(backoff, Math.ceil(result.retryAfter || 0)));
    await pool.query(
      "UPDATE mg251_telegram_alerts SET due_at = now() + $3::int * interval '1 second', claim = NULL WHERE submission_id = $1 AND claim = $2",
      [item.submission_id, claim, delay],
    );
    console.warn("MG251 Telegram delivery will retry");
  }
  return true;
}
