# WhatsApp direct to NOVA (no bot)

Owner decision 2026-12-06: the pharmacy bot (Google Apps Script) is no longer wanted. WhatsApp messages
must only be **stored** in NOVA for later review. The team keeps replying from the WhatsApp Business
app on the phone. Media is kept in Cloudflare KV with no expiry (option B: no R2, no payment card).

## What the code does (`backend/src/wa-meta-direct.js`)

- Meta webhook `POST /api/v1/webhooks/whatsapp` (signature checked with `WA_APP_SECRET`) writes straight into
  `inbox_conversations` / `inbox_messages` (tenant `WA_HISTORY_TENANT`, the same tables the conversations page reads).
- Field `messages`: customer messages, id `wa_<wamid>`.
- Field `smb_message_echoes`: replies typed in the WhatsApp Business app on the phone, id `we_<wamid>`,
  shown on the staff side and counted as a staff reply in the metrics.
- Photos, voice notes, videos, documents: downloaded from the Graph API with `WA_TOKEN` after the webhook has
  answered, stored in KV under `wamedia:<tenant>:<message id>` with no expiry (max 20 MB a file).
  The token is only sent to `graph.facebook.com` and Meta's media host. An interrupted download is retried once
  by the minute cron (rows 2 minutes to 2 days old, 5 per run).
- Location, contacts, reactions, button replies become readable text. Delivery statuses are ignored.
- Nothing is ever sent to a customer. No Google, no bot.
- KV media written by the old bot bridge before this change keeps its old 30-day expiry.

## Switch-on checklist (owner does the account steps; secrets never go in chat)

1. Merge, then deploy the backend (staging, where the conversations page reads today).
2. Cloudflare, Worker `nova-rx-api-staging`, Settings, Variables and Secrets:
   - secret `WA_APP_SECRET` = Meta app secret (Meta app dashboard, App settings, Basic).
   - secret `WA_TOKEN` = the permanent WhatsApp access token (System user token).
   - secret `WA_VERIFY_TOKEN` = any long random text you choose (used once by Meta to verify the URL).
   - variable `NOVA_WA_META_DIRECT` = `1`.
3. Meta app dashboard, WhatsApp, Configuration, Webhook:
   - Callback URL: `https://nova-rx-api-staging.elsousypharmacy.workers.dev/api/v1/webhooks/whatsapp`
   - Verify token: the same text as `WA_VERIFY_TOKEN`.
   - Subscribe the fields `messages` and `smb_message_echoes`.
4. Test: send a text and a photo from another phone, reply from the pharmacy phone; both must appear in the
   conversations page within seconds, the reply on the staff side, the photo opening.
5. Rollback (one minute): put the old Apps Script URL back as the Callback URL in Meta.

## What stops when the bot no longer receives WhatsApp

- Automatic replies (AI answers, prices, greetings, order summaries).
- Telegram alerts to the owner for photos, locations, voice notes and "customer waiting".
- Photos saved to Google Drive and the bot chat log in the Google Sheet (dashboard bot-chats section).
- Automatic saving of a customer's WhatsApp number into the customer list.
- Owner commands typed from WhatsApp (bot on/off/test).
- Sending from the NOVA conversations page (it goes through the bot today).
- The Telegram side of the bot is not affected.

## Not done yet

- Nightly archive of media to Google Drive (planned as a small timed job; not built).
- Moving the conversations store from staging to production.
- Import of the old chat history from the Google Sheet (adapter exists in `inbox-backfill.js`, not run).
