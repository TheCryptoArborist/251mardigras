# MG251 private submission alerts

Phase 1 sends a Telegram direct message for new community event and Mardi Gras ball submissions. It does not publish anything, modify either form, or alert for older submissions. A ball marked private, or submitted without a recognized publication preference, triggers a notice without identifying details. Submitter contact details and uploads stay in Jotform. The queue clears the alert text after delivery and retains the submission ID to suppress repeats.

## Activation

1. Create a dedicated bot through [BotFather](https://t.me/BotFather). In the [MG251 Netlify project](https://app.netlify.com/projects/251mardigras/configuration/env), set the following variables for **Production** and the **Functions** scope. Enter the bot token directly in Netlify, marked as a secret.
   - `MG251_TELEGRAM_BOT_TOKEN`: the BotFather token.
   - `MG251_TELEGRAM_PAIRING_CODE`: an independent random 32-character hex string.
   - `MG251_JOTFORM_WEBHOOK_KEY`: an independent random 64-character hex string. Treat the webhook URL containing this key as private.
2. Deploy to production to apply the database migration and pick up the environment variables. In a private chat with the new bot, send `/start PAIRING_CODE`, replacing the placeholder with the pairing code. The scheduled worker pairs one Telegram chat and sends a confirmation. If the chat was already paired, it cannot be reassigned from Telegram.
3. In Jotform, open each intended form and use **Settings → Integrations → Webhooks**. Add the following URL without removing any unrelated integrations.

   ```text
   https://mg251.xyz/.netlify/functions/mg251-jotform?key=WEBHOOK_KEY
   ```

   - Community event form: [builder](https://www.jotform.com/build/262217749749067).
   - Mardi Gras ball form: [builder](https://www.jotform.com/build/263255927154058).

4. Submit one clearly marked test through each active form’s regular Submit button. Verify that the private Telegram chat receives one alert for each, that the Inbox links open, and that nothing appears on the public calendar. Remove the test submissions in Jotform when finished. A disabled form cannot deliver new alerts until it is reopened.

## Operations

The webhook queues the alert before returning HTTP 202. It attempts delivery immediately, with a scheduled retry every two minutes. Telegram has no idempotency key for sending messages, so a rare duplicate is possible if Telegram accepts a message but the worker cannot save the delivery receipt. Normal duplicate Jotform webhook requests are suppressed.

Use `node --test tests/mg251-telegram.test.mjs` to check message parsing, privacy, pairing and retry behavior. The live test above is still needed after pairing and webhook installation.
