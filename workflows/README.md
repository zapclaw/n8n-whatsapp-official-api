# Workflows

| File | What it does |
|---|---|
| [`answer-whatsapp-messages.json`](answer-whatsapp-messages.json) | Receives ZapClaw's webhook, keeps incoming text messages and answers each one with the same text through `POST /api/v1/send/text`. |

Setup, the node by node explanation and the payload paths are in the
[main README](../README.md).

## Import it

Any of the three ways n8n offers ([n8n docs](https://docs.n8n.io/workflows/export-import/)):

- **Import from URL**, in the workflow menu (the three dots in the canvas header), with
  `https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json`
- **Import from File**, in the same menu, with the downloaded file.
- Copy the JSON and paste it on an empty canvas with Ctrl+V (Cmd+V on a Mac).

Then attach your Header Auth credential (**Name** `X-API-Key`, **Value** your ZapClaw API
key) to **Reply through ZapClaw**, publish the workflow and paste the Webhook node's
**Production URL** in ZapClaw under **Webhook**.

## About the file

- It is the same JSON, byte for byte, as the flow on the
  [n8n guide](https://zapclaw.app/n8n-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#n8n-flow).
  An earlier revision, identical except for the `phone_number_id` fallback in the `from`
  field, was imported and run in n8n 2.43.6 on 2026-10-15, with the send call pointed at a
  local mock of the ZapClaw API.
- The Webhook node carries a fixed `webhookId`. Without one, a workflow imported through
  n8n's command line or public API registered its webhook under a generated path, and
  `POST /webhook/zapclaw-whatsapp` answered 404.
- No credential is stored in it. You attach yours after the import, so the file can be
  shared as it is.
- Everything you would change is in **Reply through ZapClaw**: replace the `text` field
  with your own logic and keep `from` and `to` as they are.
