import assert from "node:assert/strict";
import test from "node:test";
import { getAlert, privatePairingChat, readJotform, secretMatches, telegram } from "../netlify/lib/mg251-telegram.mjs";
import { deliver, enqueue } from "../netlify/lib/mg251-telegram-queue.mjs";

const event = "262217749749067";
const ball = "263255927154058";
const submission = "1038288202812345678";
const payload = (formID, fields) => ({
  formID, submissionID: submission, rawRequest: JSON.stringify(fields),
});

test("reads Jotform multipart and only includes selected community event fields", async () => {
  const form = new FormData();
  for (const [k, v] of Object.entries(payload(event, {
    q4_eventName: "Snow on\nDauphin",
    q2_organizationName: "Mobile Friends",
    "q6_eventDate[day]": 30,
    "q6_eventDate[month]": 1,
    "q6_eventDate[year]": 2027,
    q21_privateSubmitterName: "Private Name",
    q22_privateSubmitterEmail: "private@example.test",
    q19_eventFlyerUpload: ["https://example.test/private.pdf"],
  }))) form.set(k, v);
  const alert = getAlert(await readJotform(new Request("https://example.test", { method: "POST", body: form })));
  assert.equal(alert.submissionId, submission);
  assert.match(alert.message, /New community event submission/);
  assert.match(alert.message, /Snow on Dauphin/);
  assert.match(alert.message, /Jan 30, 2027/);
  assert.match(alert.message, /Mobile Friends/);
  assert.match(alert.message, new RegExp(`jotform.com/inbox/${event}`));
  assert.doesNotMatch(alert.message, /Private Name|private@example|private.pdf/);
});

test("respects private and date-only permissions on the verified ball field names", () => {
  const fields = {
    q3_textbox1: "Mobile Society", q11_radio9: "Full listing",
    q13_textbox11: "The Annual Ball", q14_datetime12: { month: "01", day: "29", year: "2027" },
    q18_textbox16: "Example Venue", q8_email6: "rep@example.test",
  };
  const full = getAlert(payload(ball, fields)).message;
  assert.match(full, /New mardi gras ball submission/i);
  assert.match(full, /The Annual Ball/);
  assert.match(full, /Jan 29, 2027/);
  assert.doesNotMatch(full, /Example Venue|rep@example/);

  const dateOnly = getAlert(payload(ball, { ...fields, q11_radio9: "Date only" })).message;
  assert.match(dateOnly, /Mobile Society/);
  assert.match(dateOnly, /Jan 29, 2027/);
  assert.doesNotMatch(dateOnly, /The Annual Ball/);

  for (const permission of ["Keep private", "", "unknown"]) {
    const message = getAlert(payload(ball, { ...fields, q11_radio9: permission })).message;
    assert.match(message, /Pending review/);
    assert.doesNotMatch(message, /Mobile Society|Annual Ball|Jan 29/);
  }
});

test("rejects unknown forms, invalid IDs, and invalid body encodings without dumping data", async () => {
  assert.equal(getAlert(payload("999999999999", {})), null);
  assert.equal(getAlert({ ...payload(ball, {}), submissionID: "not-an-id" }), null);
  assert.match(getAlert({ ...payload(event, {}), rawRequest: "{" }).message, /Pending review/);
  await assert.rejects(readJotform(new Request("https://example.test", { method: "POST", body: "raw text" })));
  await assert.rejects(readJotform(new Request("https://example.test", {
    method: "POST", body: JSON.stringify({ junk: "x".repeat(2 * 1024 * 1024) }),
    headers: { "content-type": "application/json" },
  })));
});

test("checks the pairing code and permits exactly one matching direct chat", () => {
  const update = (id, type = "private", text = "/start correct") => ({ message: { from: { id }, chat: { id, type }, text } });
  assert.equal(secretMatches("secret", "secret"), true);
  assert.equal(secretMatches("secret", "wrong!"), false);
  assert.equal(secretMatches("", ""), false);
  assert.equal(privatePairingChat([update(42), update(42), update(3, "group")], "correct"), "42");
  assert.equal(privatePairingChat([update(42), update(43)], "correct"), null);
  assert.equal(privatePairingChat([update(42, "group"), update(42, "private", "/start")], "correct"), null);
});

test("Telegram errors are redacted and rate-limit hints are retained", async () => {
  const result = await telegram("test-token", "sendMessage", {}, async () => Response.json({
    ok: false, parameters: { retry_after: 120 },
  }, { status: 429 }));
  assert.deepEqual(result, { ok: false, retryAfter: 120 });
  const offline = await telegram("test-token", "sendMessage", {}, async (url) => { throw new Error(url); });
  assert.deepEqual(offline, { ok: false, retryAfter: 0 });
});

test("a replay does not create a second queue entry", async () => {
  const keys = new Set();
  const pool = { async query(sql, [id]) {
    assert.match(sql, /ON CONFLICT DO NOTHING/);
    const fresh = !keys.has(id);
    keys.add(id);
    return { rowCount: fresh ? 1 : 0 };
  } };
  const alert = getAlert(payload(event, {}));
  assert.equal(await enqueue(alert, pool), true);
  assert.equal(await enqueue(alert, pool), false);
});

test("queue claims an alert and drops message text only after Telegram accepts it", async () => {
  for (const shouldSend of [true, false]) {
    const calls = [];
    const pool = { async query(sql, params) {
      calls.push({ sql, params });
      return { rows: [{ submission_id: submission, message: "private alert", attempts: 1 }] };
    } };
    const send = async (token, owner, message) => {
      assert.deepEqual([token, owner, message], ["fake", "42", "private alert"]);
      return shouldSend ? { ok: true } : { ok: false, retryAfter: 120 };
    };
    assert.equal(await deliver({ token: "fake", owner: "42", id: submission, pool, send }), true);
    assert.match(calls[0].sql, /FOR UPDATE SKIP LOCKED/);
    assert.equal(calls[0].params[1], submission);
    assert.equal(calls[1].params[1], calls[0].params[0]);
    if (shouldSend) assert.match(calls[1].sql, /message = NULL/);
    else assert.equal(calls[1].params[2], 120);
  }
});
