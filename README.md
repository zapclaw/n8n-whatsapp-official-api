# WhatsApp in n8n on the official Cloud API: a ready workflow

A ready n8n workflow that receives WhatsApp messages in a **Webhook** node and answers
with one **HTTP Request**, on Meta's WhatsApp Cloud API through [ZapClaw][home]. The
number keeps working in the WhatsApp Business app on your phone, through WhatsApp
Coexistence. There is no community node to install and no Meta app of your own to create.

**[Start free][register]** · [n8n guide][guide] · [Webhook reference][docs-webhook] · [Pricing][pricing] · [Português](README.pt-BR.md) · [Español](README.es.md)

## What is in this repository

| Path | What it is |
|---|---|
| [`workflows/answer-whatsapp-messages.json`](workflows/answer-whatsapp-messages.json) | The workflow, three nodes, ready to import. The same JSON as the flow on the [n8n guide][guide]. |
| [`workflows/README.md`](workflows/README.md) | The ways to import it and notes on the file. |
| [`test/workflow.test.mjs`](test/workflow.test.mjs) | Checks the nodes, their connections and the endpoint, with `node --test`. |

An earlier revision of this workflow, identical except for the `phone_number_id` fallback in
the `from` field, was imported and run in n8n 2.43.6, self-hosted, on 2026-10-15, with the
send call pointed at a local mock of the ZapClaw API.

## How it works

```
customer's WhatsApp → Meta Cloud API → ZapClaw → n8n Webhook node
n8n HTTP Request node → ZapClaw send API → Meta Cloud API → customer's WhatsApp
```

1. A customer writes to your number. Meta delivers the message to ZapClaw, and ZapClaw
   posts it to your n8n Webhook URL as a `message.received` event, signed with
   `X-ZapClaw-Signature`.
2. The Filter node keeps incoming text messages and drops every other event.
3. The HTTP Request node calls `POST https://api.zapclaw.app/api/v1/send/text` with your
   API key in the `X-API-Key` header, and the answer goes out from the same number.

## Why the official API

- **No unofficial library behind your workflow.** Integrations that imitate WhatsApp Web
  go against WhatsApp's terms and put the number at risk. ZapClaw uses Meta's Cloud API,
  and Meta's policies apply as they do to any business on it.
- **The app stays on the phone.** With Coexistence your team keeps answering in the
  WhatsApp Business app while n8n works the same number.
- **Plain HTTP on both sides.** A Webhook node in, an HTTP Request node out. Moving a flow
  from another WhatsApp API means changing the URL, the key and a few field names.

## Set it up

Connecting a number needs the WhatsApp Business app on it and a few other things:
[the checklist][req].

1. **Connect your number.** [Sign up at ZapClaw][register] and connect the number through
   Meta's Embedded Signup. The free trial covers 2,000 messages, sent and received, once,
   with no card and no deadline.
2. **Create an API key.** In ZapClaw, open **API Keys**, create a key and copy it right
   away: it is not shown again.
3. **Import the workflow.** In n8n, open the workflow menu (the three dots in the canvas
   header), choose **Import from URL** and paste:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
   ```

   **Import from File** with the downloaded file works too, and so does pasting the JSON
   on an empty canvas with Ctrl+V (Cmd+V on a Mac).
4. **Add your key.** Open **Reply through ZapClaw** and attach the Header Auth credential
   described [below](#the-header-auth-credential).
5. **Publish the workflow** (older n8n versions call it **Activate**). Open
   **ZapClaw webhook** and copy its **Production URL**, which ends in
   `/webhook/zapclaw-whatsapp`.
6. **Point ZapClaw at it.** In ZapClaw, open **Webhook**, paste the URL, save and press
   **Send test event**. The **Executions** tab in n8n shows a run that stops at the
   Filter: the test event is not a message, so nothing is sent.
7. **Try it.** From another phone, send a WhatsApp message to your number. The workflow
   answers with the same text.

ZapClaw delivers only to a public `https://` address and refuses `localhost` and private
networks. n8n Cloud gives you one. A self-hosted n8n needs one in front of it, such as your
own domain behind a reverse proxy.

## The nodes

### ZapClaw webhook (Webhook)

- Takes `POST` on the path `zapclaw-whatsapp`, so the production URL is
  `https://<your n8n>/webhook/zapclaw-whatsapp`.
- Answers as soon as the request arrives, so ZapClaw records the delivery before the rest
  of the workflow runs. ZapClaw waits up to 10 seconds for a `2xx` and makes up to 3
  attempts in total (right away, then 30 and 120 seconds after a failure). If you set
  **Respond** to wait for the last node, keep the workflow under 10 seconds, or a retry
  runs it a second time.
- Carries a fixed `webhookId`, so the path is the same however you import the file. If
  another workflow on your n8n already listens on `zapclaw-whatsapp`, change the path in
  one of them.

### Incoming text only (Filter)

Two conditions, both required:

- `{{ $json.body.event }}` equals `message.received`
- `{{ $json.body.data.type }}` equals `text`

Everything else stops here: the dashboard's `webhook.test`, delivery statuses
(`message.status`), messages your team sends from the app (`message.echo`, when you
subscribe to it), account events and media messages. The answer the workflow sends never
comes back as `message.received`, so it cannot answer itself in a loop.

### Reply through ZapClaw (HTTP Request)

`POST https://api.zapclaw.app/api/v1/send/text`, with **Authentication** set to
**Generic Credential Type** and **Generic Auth Type** to **Header Auth**. The JSON body has
three fields:

| Field | Expression | What it is |
|---|---|---|
| `from` | `{{ $json.body.account.display_phone_number \|\| $json.body.account.phone_number_id }}` | Your number that received the message. The API accepts the display number as it comes, formatting included, or the Phone Number ID. |
| `to` | `{{ $json.body.data.from \|\| $json.body.data.user_id }}` | The customer: the phone number, or the BSUID for a contact who shows only a username. |
| `text` | `{{ $json.body.data.text.body }}` | What to send. The example echoes what it received. |

Replace `text` with your own logic: an AI Agent node, a lookup in your CRM or a fixed
answer. A sent message answers `201`.

## The Header Auth credential

1. In **Reply through ZapClaw**, open the credential field under **Header Auth** and
   create a new credential.
2. **Name**: `X-API-Key`
3. **Value**: your ZapClaw API key, which starts with `zc_live_`.
4. Save it under a name you will recognize, such as `ZapClaw API key`, and check that the
   node uses it.

The workflow file holds no credential, so your key never travels with the JSON. Keep it
that way when you share a workflow: an n8n export carries the names and IDs of the
credentials it uses ([n8n][n8n-export]).

## What reaches the Webhook node

n8n hands the request over as `headers`, `params`, `query` and `body`, so every field of
ZapClaw's event sits under `body`. The `body` of an incoming text looks like this:

```json
{
  "event": "message.received",
  "sequence": 1042,
  "timestamp": "2026-10-15T14:00:00.000Z",
  "data": {
    "from": "15555550123",
    "user_id": "US.1A2B3C4D5E6F7G8H9I0J",
    "contact_name": "Alex Doe",
    "contact_username": null,
    "message_id": "wamid.HBgL...",
    "type": "text",
    "timestamp": "1792072800",
    "text": { "body": "Hello" }
  },
  "account": {
    "phone_number_id": "100000000000001",
    "display_name": "My Business",
    "display_phone_number": "+1 555 555-0100"
  }
}
```

| Path in n8n | What it holds |
|---|---|
| `body.event` | The event: `message.received`, `message.status`, `message.echo`, `account.<field>` or `webhook.test`. |
| `body.data.type` | The message type: `text`, `image`, `audio`, `video`, `document`, `sticker` and others. |
| `body.data.text.body` | The text, present only when `type` is `text`. |
| `body.data.from` | The customer's phone number in E.164 digits. It can be `null` the first time a contact who uses a WhatsApp username writes to you. |
| `body.data.user_id` | The customer's BSUID (Business-Scoped User ID), in the form `CC.alphanumeric`. Always present and stable for your business: store it as the contact's key. |
| `body.account.display_phone_number` | Your number that received the message. |
| `body.account.phone_number_id` | Meta's ID for that number. With several numbers connected, use it to tell them apart. |

Also useful: `body.data.contact_name` (the profile name, which can be `null`),
`body.data.message_id` (to drop a repeated delivery; a replay you start from the dashboard
carries the header `X-ZapClaw-Redelivery`) and, on media messages, a `media_url` you
download with your API key. Every event and field: [webhook reference][docs-webhook].

### Check the signature

Every request carries `X-ZapClaw-Signature: sha256=<hex>`, an HMAC-SHA256 of the raw
request body keyed with your webhook signing secret (in ZapClaw, **Webhook**). The sample
workflow does not check it. Before you act on messages in production, verify it: the HMAC
needs the raw body (the Webhook node's **Raw Body** option) and a constant-time
comparison. Code samples: [signature verification][docs-signature].

## Outside the 24-hour window: templates

Each time a customer writes to you, Meta opens a 24-hour customer service window, and
while it is open you can send free text ([Meta][meta-window]). This workflow answers within
seconds, so it is always inside the window. To write first, or more than 24 hours after
the customer's last message, Meta accepts only an approved template. Call
`POST /api/v1/send/template` instead; free text outside the window answers `422` with
`meta_code: 131047`.

```json
{
  "from": "15555550100",
  "to": "15555550123",
  "templateName": "order_update",
  "language": "en_US",
  "components": [
    { "type": "body", "parameters": [ { "type": "text", "text": "#4821" } ] }
  ]
}
```

In n8n that is a second HTTP Request node with the same Header Auth credential, the URL
`https://api.zapclaw.app/api/v1/send/template` and **Specify Body** set to
**Using JSON**. Always send `language` with your template's language code: without it the
API uses `pt_BR`. You create templates in ZapClaw under **Templates**, and Meta approves
them. [Template reference][docs-template].

## Make and Zapier

The pattern works in any tool with a webhook trigger and an HTTP step: ZapClaw posts to
the tool's URL, a filter keeps `event` equal to `message.received` and `data.type` equal
to `text`, and an HTTP step calls the send API with the `X-API-Key` header. Neither tool
wraps the payload in `body`, so map `data.text.body`, `data.from` (or `data.user_id`) and
`account.display_phone_number` straight from the trigger. When the trigger waits for a
sample, send a real WhatsApp message to your number: the dashboard's test event has no
message fields to learn from.

**Make** ([Custom webhook][make-webhooks], [HTTP][make-http], [API key][make-apikey],
[filters][make-filter]):

1. **Webhooks > Custom webhook**: click **Add**, name it and paste its URL in ZapClaw's
   **Webhook** page.
2. **HTTP > Make a request**: URL `https://api.zapclaw.app/api/v1/send/text`, method
   `POST`, **Authentication type** `API key` with a keychain whose
   **API key placement** is the header and **API key parameter name** is `X-API-Key`,
   **Body content type** `application/json`, and the fields `from`, `to` and `text`.
3. On the link between the two modules, set the filter on `event` and `data.type`.

**Zapier** ([Catch Hook][zapier-catch], [webhook actions][zapier-send],
[Filter][zapier-filter]):

1. Trigger **Webhooks by Zapier**, event **Catch Hook**. Paste its URL in ZapClaw and test
   the trigger after your sample message arrives.
2. A **Filter** step on `event` and the data type.
3. Action **Webhooks by Zapier**, event **POST**: the send URL, **Payload Type** `json`,
   the **Data** fields `from`, `to` and `text`, and the header `X-API-Key` with your key.

Zapier's help pages list Webhooks by Zapier and Filter for its paid plans only. To check
the signature there, the **Catch Raw Hook** trigger keeps the raw body and the headers.
The Make and Zapier details were checked on their documentation on 2026-10-15.

## Troubleshooting

- **ZapClaw reports a 404 from n8n.** The workflow is not published, or the URL in
  ZapClaw is the **Test URL**, which n8n listens on only while the editor waits for a test
  event. Publish the workflow and use the **Production URL**.
- **The Production URL starts with `http://localhost`.** A self-hosted n8n builds it from
  its own address unless `N8N_WEBHOOK_URL` (`WEBHOOK_URL` before n8n 2.35.0) holds your
  public HTTPS address ([n8n][n8n-webhook-url]).
- **The answer fails with 401.** The credential's **Name** must be exactly `X-API-Key`
  and its **Value** the whole key.
- **The answer fails with 422 and `meta_code: 131047`.** The 24-hour window is closed:
  send a template.
- **The answer fails with 402.** Read `code` in the answer.
  `message_quota_exceeded`: the free trial's 2,000 messages are used up. Until you
  subscribe, sending pauses and new messages wait in a queue instead of being posted to
  your webhook, so messages also stop reaching n8n.
  `credit_balance_depleted`: a paid plan went past its included messages with the prepaid
  balance used up. Until you add credit in the dashboard or the next cycle begins, sending
  pauses and new messages wait in the queue the same way. [Plans][pricing].
- **One message runs the workflow twice.** n8n took more than 10 seconds to answer, or
  did not answer `2xx`, and ZapClaw tried again. Keep the Webhook node answering right
  away, or drop repeats by `body.data.message_id`.

## Run the test

```sh
node --test
```

Node.js 22 or newer, no dependencies. It parses the workflow and checks the three nodes,
their types and connections, the webhook path, the filter conditions, the send endpoint
and that the file holds no credential.

## Going further

- [WhatsApp in n8n][guide]: the guide this workflow comes from, with the requirements and
  the plans.
- [The official WhatsApp API with ZapClaw][official], and the [send API][docs-api] and
  [webhook][docs-webhook] references.
- Other tools: [Make][make-guide], [Typebot][typebot-guide], [Dify][dify-guide] and
  [Flowise][flowise-guide].
- Moving from another WhatsApp API: [Evolution API][migrate-evolution], [Z-API][migrate-zapi],
  [WAHA][migrate-waha], and [unofficial vs official][unofficial]. Comparisons:
  [ZapClaw vs Evolution API][vs-evolution], [ZapClaw vs Z-API][vs-zapi].
- More from ZapClaw on GitHub: [whatsapp-api-examples][repo-examples],
  [migrate-to-whatsapp-official-api][repo-migrate], [chatwoot-zapclaw][repo-chatwoot].
- [About ZapClaw][about].

## Security

Issues here are public. Never paste an API key, a webhook signing secret or a customer's
phone number into one. If a key has leaked, revoke it in ZapClaw under **API Keys** and
create a new one. To report a vulnerability, write to
[contato@zapclaw.app](mailto:contato@zapclaw.app) with a subject starting `SECURITY:`.

## License

MIT. See [LICENSE](LICENSE).

This repository is maintained by ZapClaw and is not affiliated with or endorsed by n8n,
Make, Zapier or Meta. WhatsApp is a trademark of Meta Platforms, Inc.

[home]: https://zapclaw.app/?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[register]: https://app.zapclaw.app/register?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[guide]: https://zapclaw.app/n8n-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[official]: https://zapclaw.app/whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[pricing]: https://zapclaw.app/pricing.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[req]: https://zapclaw.app/coexistence-requirements.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[docs-api]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#api
[docs-webhook]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#webhook
[docs-signature]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#webhook-signature
[docs-template]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#send-template
[make-guide]: https://zapclaw.app/make-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[typebot-guide]: https://zapclaw.app/typebot-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[dify-guide]: https://zapclaw.app/dify-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[flowise-guide]: https://zapclaw.app/flowise-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-evolution]: https://zapclaw.app/migrate-evolution-api-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-zapi]: https://zapclaw.app/migrate-z-api-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-waha]: https://zapclaw.app/migrate-waha-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[unofficial]: https://zapclaw.app/unofficial-vs-official-whatsapp-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[vs-evolution]: https://zapclaw.app/zapclaw-vs-evolution-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[vs-zapi]: https://zapclaw.app/zapclaw-vs-z-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[about]: https://zapclaw.app/about.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[repo-examples]: https://github.com/zapclaw/whatsapp-api-examples
[repo-migrate]: https://github.com/zapclaw/migrate-to-whatsapp-official-api
[repo-chatwoot]: https://github.com/zapclaw/chatwoot-zapclaw
[meta-window]: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages
[n8n-export]: https://docs.n8n.io/workflows/export-import/
[n8n-webhook-url]: https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/
[make-webhooks]: https://apps.make.com/gateway
[make-http]: https://apps.make.com/http
[make-apikey]: https://apps.make.com/api-key-authentication-type
[make-filter]: https://help.make.com/filtering
[zapier-catch]: https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks
[zapier-send]: https://help.zapier.com/hc/en-us/articles/8496326446989-Send-webhooks-in-Zaps
[zapier-filter]: https://help.zapier.com/hc/en-us/articles/8496276332557-Add-conditions-to-Zap-workflows-with-filters
