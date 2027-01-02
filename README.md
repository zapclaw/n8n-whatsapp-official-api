# WhatsApp in n8n on the official Cloud API: ready workflows

Ready n8n workflows that receive WhatsApp messages and answer them on Meta's WhatsApp
Cloud API through [ZapClaw][home]: with the **ZapClaw node**, verified by n8n, with an
**AI assistant** that goes silent when your team replies from the phone, or with n8n's own
**Webhook** and **HTTP Request** nodes. The number keeps working in the WhatsApp Business
app on your phone, through WhatsApp Coexistence, and there is no Meta app of your own to
create.

**[Start free][register]** · [n8n guide][guide] · [ZapClaw node][repo-node] · [Webhook reference][docs-webhook] · [Pricing][pricing] · [Português](README.pt-BR.md) · [Español](README.es.md)

## The workflows

| Workflow | What it does | What it needs |
|---|---|---|
| [`answer-with-zapclaw-node.json`](workflows/answer-with-zapclaw-node.json) | Answers each incoming text, in three nodes. Start here and put your logic in the middle. Events its trigger ignores, such as delivery statuses, start no execution in n8n. | The ZapClaw node |
| [`ai-assistant-with-team-handover.json`](workflows/ai-assistant-with-team-handover.json) | Answers customers from a text about your business and steps aside when a person is needed. [More below](#the-ai-assistant-that-steps-aside). | The ZapClaw node and a chat model (Claude in the file) |
| [`answer-whatsapp-messages.json`](workflows/answer-whatsapp-messages.json) | The same as the first, with a Webhook and an HTTP Request; every event ZapClaw sends becomes an execution. The same JSON as the flow on the [n8n guide][guide]. | Nothing to install. No signature check: for trying it out |

The ways to import them and notes on each file are in
[`workflows/README.md`](workflows/README.md).

All three were imported and run on a self-hosted n8n 3.7.9 on 2027-01-02, the first two
with version 1.0.3 of the node. In those runs the ZapClaw API and the chat model were
local stand-ins. The AI assistant needs n8n 2.37.0 or newer.

## How it works

```
customer's WhatsApp → Meta Cloud API → ZapClaw → your n8n workflow
your n8n workflow → ZapClaw send API → Meta Cloud API → customer's WhatsApp
```

1. A customer writes to your number. Meta delivers the message to ZapClaw, and ZapClaw
   posts it to your workflow as a `message.received` event, signed with
   `X-ZapClaw-Signature`.
2. The workflow keeps the messages it wants and decides the answer.
3. It calls ZapClaw's send API with your API key, and the answer goes out from the same
   number.

## Why the official API

- **No unofficial library behind your workflow.** Integrations that imitate WhatsApp Web
  go against WhatsApp's terms and put the number at risk. ZapClaw uses Meta's Cloud API,
  and Meta's policies apply as they do to any business on it.
- **The app stays on the phone.** With Coexistence your team keeps answering in the
  WhatsApp Business app while n8n works the same number.
- **A node, or plain HTTP.** The ZapClaw node checks the signature of every event and lists
  your numbers for you. Over plain HTTP, moving a flow from another WhatsApp API means
  changing the URL, the key and a few field names.

## Set it up with the ZapClaw node

Connecting a number needs the WhatsApp Business app on it and a few other things:
[the checklist][req].

n8n needs a public `https://` address: ZapClaw delivers only there and refuses `localhost`
and private networks. n8n Cloud gives you one. A self-hosted n8n needs one in front of it,
such as your own domain behind a reverse proxy.

1. **Connect your number.** [Sign up at ZapClaw][register] and connect the number through
   Meta's Embedded Signup. The free trial covers 2,000 messages, sent and received, once,
   with no card and no deadline.
2. **Create an API key.** In ZapClaw, open **API keys**, create a key and copy it right
   away: it is not shown again.
3. **Install the node.** In n8n, open the nodes panel, search for **ZapClaw**, click it in
   the results and click **Install node** ([n8n's steps][n8n-verified]). It is a community
   node verified by n8n, so it works on n8n Cloud and on a self-hosted n8n. Only the owner
   and the admins of the instance can install it.
4. **Import the workflow.** Open this address in your browser, select all of the text and
   copy it:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-with-zapclaw-node.json
   ```

   Then open an empty workflow in n8n, click the canvas and paste with Ctrl+V (Cmd+V on a
   Mac). If n8n asks whether this comes from an AI tool, choose **Skip**. The downloaded
   file works too: in the workflow menu (the three dots in the canvas header), choose
   **Import JSON**. Before n8n 3.0 the same menu has an option to import from a file and
   another to import from the address itself.
5. **Give its address to ZapClaw.** Open **WhatsApp message received** and copy the
   **Production URL**. In ZapClaw, open **Webhook**, click **Connect my system**, paste the
   URL and save. Your signing secret appears there.

   If the account already sends to Chatwoot or to a system of yours, that button is not
   there: on the **Your system** tab, paste the URL in **Address (URL)** and save. An
   address that was there before stops receiving. The signing secret is then under
   **Security and IDs**, and the test button of step 7 is **Send test**.
6. **Add the credentials.** The signing secret goes in **WhatsApp message received** and the
   API key in **Reply through ZapClaw**. n8n does not publish the workflow without them.
7. **Publish the workflow** (older n8n versions call it **Activate**) and click **Send test
   event** in ZapClaw. The **Executions** tab in n8n shows a run that stops at the Filter:
   the test event is not a message, so nothing is sent.
8. **Try it.** From a phone whose number is not connected to ZapClaw, send a WhatsApp
   message to your number. The workflow answers with the same text.

Then replace the **Text** of **Reply through ZapClaw** with your own logic: an AI Agent
node, a lookup in your CRM or a fixed answer. The node also sends media and templates, and
its trigger starts on delivery statuses and account events: [its README][repo-node] has
every field.

## The AI assistant that steps aside

[![The workflow on the n8n canvas, from the WhatsApp event to the answer or the handover](images/ai-assistant-with-team-handover.png)](images/ai-assistant-with-team-handover.png)

For a business that talks to its customers in the WhatsApp Business app and wants help with
the common questions. The AI answers from a text you write about the business, and your
team sees every answer in the app.

| What happens in the chat | What the workflow does |
|---|---|
| The customer asks something your text answers | Answers, in the customer's language |
| Your text has no answer, or the customer asks for a person, complains or wants a refund, a discount, a change or a cancellation | Says that a person will reply, then goes silent in that chat |
| The customer sends a photo, a voice note, a file, a location or an order | The same |
| The model fails or returns nothing | The same |
| Your team replies from the phone or from WhatsApp Web | Goes silent in that chat. An answer the AI was still writing is not sent |
| The customer sends a reaction, a sticker or a button tap | Nothing |

The silence lasts 12 hours and starts again at each reply of your team. The hours are
`pause_hours`, in **Your settings**.

Your n8n needs a public `https://` address, as above. Follow the steps above, with this file
in step 4:

```
https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/ai-assistant-with-team-handover.json
```

What changes:

- **Step 5.** The address is in **WhatsApp events**. In ZapClaw, before you save, click
  the row that starts with **Events** and tick **Messages sent from the WhatsApp Business
  app** as well: that is how the workflow knows that your team replied. On a webhook you
  already have, it is under **Advanced events**, as **Sent from the phone**.
- **Step 6.** The signing secret goes in **WhatsApp events**, the API key in **Say that a
  person will reply** and in **Send the answer**, and your Anthropic key in **Claude**.
  Any other chat model of n8n works in its place.
- **Before step 7.** Replace the sample text in **Your settings** and set `timezone` there
  to the time zone of your business, a name such as `America/New_York`: the AI gets the
  current day and time from it, and an empty or invalid value uses n8n's own time zone.
  Change the notice the customer gets if you want other words.
- **Steps 7 and 8.** The run of the test event ends at **Customer or team?**, since this
  workflow has no Filter, and the answer to your message comes from your business text.
- **In the app.** Turn off the greeting and away messages of WhatsApp Business: the
  workflow may take one for a reply of your team.

Good to know:

- It is for your customers, with answers about your business only. It is not a general
  purpose assistant.
- ZapClaw posts the events of every number of the account to the same address, so the AI
  answers on all of them. To keep it on one number, add a Filter after **Read the event**
  where `{{ $json.our_number }}` is equal to that number written as ZapClaw sends it,
  spaces included, for example `+1 555 555-0100`. Copy the value from the output of **Read
  the event** in an execution.
- Some replies do not silence it: one sent from WhatsApp for Windows, which Meta does not
  report, and one sent from the ZapClaw dashboard or from a Chatwoot connected to ZapClaw,
  which arrives as another event (`message.sent`) that this workflow does not read. If
  your team answers in Chatwoot, the AI keeps answering alongside them.
- It does not read what your team and the customer said during the silence. After a
  silence of an hour or more (12 by default), it answers again knowing your business text
  and nothing of the earlier conversation.
- While a chat goes on, it remembers its own last exchanges there. They live in n8n's
  memory, which forgets a chat one hour after the last message the AI read in it and
  forgets everything at a restart. Queue mode needs another memory node, such as Postgres
  Chat Memory or Redis Chat Memory.
- When the model fails, the customer still gets the notice that a person will reply.
  Before the first test, check that your account at the provider has credit. When the
  provider is only unstable, n8n tries it again several times first, so the notice can
  take about a minute and a half to go out. [Troubleshooting](#troubleshooting) has the
  failure that does not pass.
- A message that reaches n8n more than 15 minutes after the customer sent it gets nothing:
  an answer hours later can be wrong. It happens when your n8n was down, or when ZapClaw
  held the messages because the trial or the credit had ended. The limit is
  `answer_within_minutes`, in **Your settings**.
- There is no limit of answers per chat. If the other side is also an automatic system, or
  another number of yours connected to ZapClaw, the two keep answering each other.
- Each received message and each reply of your team from the phone is one execution in
  n8n.
- Two messages in a row get two answers. If one of them is handed to a person while the AI is still writing the other, only the notice goes out.
- The text of each message it answers goes to the provider of the model, under your own
  account there.

## Without a community node

**This workflow does not check who is calling.** Its address ends the same way on every
n8n (`/webhook/zapclaw-whatsapp`), so anyone who finds your n8n can post a made-up message
to it, and the answer goes out from your number, with your API key and on your plan, to a
phone of their choice that wrote to you in the last 24 hours. Use it to try things out.
For real customers, use the first workflow, whose trigger refuses a request that ZapClaw
did not sign. If you keep this one, change **Path** in **ZapClaw webhook** to a long
random value, publish the workflow (a Path that is only saved changes nothing: the old
address keeps answering until you publish again), and add the check described in
[Check the signature](#check-the-signature).

The third workflow has nothing to install. Your n8n needs a public `https://` address here
too. Connect your number and create an API key, as in steps 1 and 2 above, and then:

1. **Import the workflow**, in the same way, from:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
   ```

2. **Add your key.** Open **Reply through ZapClaw** and attach the Header Auth credential
   described [below](#the-header-auth-credential).
3. **Publish the workflow.** Open **ZapClaw webhook** and copy its **Production URL**, which
   ends in `/webhook/zapclaw-whatsapp` (or in the Path you chose).
4. **Give its address to ZapClaw.** In ZapClaw, open **Webhook**, click **Connect my
   system**, paste the URL, save and click **Send test event** (with a system already there,
   do it as in step 5 above). The run stops at the Filter, as it should.

On n8n Cloud, each event ZapClaw sends to this workflow is one execution, delivery
statuses included. To stop receiving the statuses, open **Webhook** in ZapClaw, then
**Advanced events**, and untick **Delivery status** (while you set up the first webhook,
click the row that starts with **Events** and untick **Status updates**).

### ZapClaw webhook (Webhook)

- Takes `POST` on the path `zapclaw-whatsapp`, so the production URL is
  `https://<your n8n>/webhook/zapclaw-whatsapp`.
- Answers as soon as the request arrives, so ZapClaw records the delivery before the rest
  of the workflow runs. ZapClaw waits up to 10 seconds for a `2xx` and makes up to 3
  attempts in total (right away, then 30 and 120 seconds after a failure). Keep
  **Respond** as it is. Set to wait for the last node, n8n answers with an error every
  event that stops at **Incoming text only** (delivery statuses, photos and voice notes,
  the dashboard's test event, which then shows as failed). ZapClaw retries each failed
  delivery, and a run of them pauses your address.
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
comes back as `message.received`, so it cannot answer itself in a loop. Two numbers of yours
connected to ZapClaw can: each one answers the other.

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

### The Header Auth credential

1. In **Reply through ZapClaw**, open the credential field under **Header Auth** and
   create a new credential.
2. **Name**: `X-API-Key`
3. **Value**: your ZapClaw API key, which starts with `zc_live_`.
4. Save it under a name you will recognize, such as `ZapClaw API key`, and check that the
   node uses it.

The workflow file holds no credential, so your key never travels with the JSON. Keep it
that way when you share a workflow: an n8n export carries the names and IDs of the
credentials it uses ([n8n][n8n-export]).

## What reaches n8n

ZapClaw posts one JSON per event. The Webhook node hands the request over as `headers`,
`params`, `query` and `body`, so every field sits under `body`. The ZapClaw trigger puts the
same fields at the top of the item: drop `body.` from the paths below. The JSON of an
incoming text looks like this:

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
`body.data.message_id` and, on media messages, a `media_url` you download with your API key.
Use the ID together with the type to drop a repeated delivery: Meta can send a message it
could not read as `unsupported` and, seconds later, the same ID with the content. A replay
you start from the dashboard carries the header `X-ZapClaw-Redelivery`. Every event and
field: [webhook reference][docs-webhook].

### Check the signature

Every request carries `X-ZapClaw-Signature: sha256=<hex>`, an HMAC-SHA256 of the raw
request body keyed with your webhook signing secret (in ZapClaw, **Webhook**). The ZapClaw
trigger checks it and refuses a wrong one with `401`. The workflow with the Webhook node
does not check it. To add the check with n8n's own nodes: in **ZapClaw webhook**, add the
option **Raw Body**; after it, add a **Crypto** node with **Action** `Hmac`, **Binary
File** on, **Binary Property Name** `data`, **Type** `SHA256`, **Property Name**
`computed_hmac` and **Encoding** `HEX`, and give it a Crypto credential whose **Hmac
Secret** is your signing secret; then, in the Filter, add the condition
`{{ 'sha256=' + $json.computed_hmac }}` is equal to
`{{ $json.headers['x-zapclaw-signature'] ?? '' }}`. A request that ZapClaw did not sign
then stops at the Filter. In code of your own, the HMAC needs the raw body and a
constant-time comparison. Code samples: [signature verification][docs-signature].

## Outside the 24-hour window: templates

Each time a customer writes to you, Meta opens a 24-hour customer service window, and
while it is open you can send free text ([Meta][meta-window]). These workflows answer
within seconds, so they are always inside the window. To write first, or more than 24
hours after the customer's last message, Meta accepts only an approved template. Free text
or media sent outside the window is accepted by the API (`201`) and refused afterwards:
the refusal arrives in a `message.status` event whose `data.status` is `failed` and whose
`data.error_code` is `WINDOW_CLOSED` (Meta's code `131047` is in `data.errors[0].code`).
Sometimes the send itself answers `422` with `code: WINDOW_CLOSED`. With the ZapClaw node,
use **Send Template**. Over HTTP, call `POST /api/v1/send/template`:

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

In n8n, that is a second HTTP Request node with the same Header Auth credential, the URL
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
   `POST`, **Authentication type** `API key` with a keychain whose **API key placement**
   is the header and **API key parameter name** is `X-API-Key`, **Body content type**
   `application/json`, and the fields `from`, `to` and `text`. If the keychain shows
   **Restrict requests to service URLs**, leave it on and list `https://api.zapclaw.app`
   in **Allowed service origins**.
3. On the link between the two modules, set the filter on `event` and `data.type`.

**Zapier** ([Catch Hook][zapier-catch], [webhook actions][zapier-send],
[Filter][zapier-filter]):

1. Trigger **Webhooks by Zapier**, event **Catch Hook**. Paste its URL in ZapClaw and test
   the trigger after your sample message arrives.
2. A **Filter** step on `event` and the data type.
3. Action **Webhooks by Zapier**, event **POST**: the send URL, **Payload Type** `json`,
   the **Data** fields `from`, `to` and `text`, and the header `X-API-Key` with your key.

Zapier's help pages list Webhooks by Zapier and Filter for its paid plans only. To check
the signature there, the **Catch Raw Hook** trigger keeps the raw body and the headers. A
key typed in a webhook step is stored as plain text in the Zap, and anyone who can open
the Zap can read it. Zapier now asks to keep keys out of these steps and to send the
request with **API by Zapier** (in beta, paid plans), where the key stays in a connection
of the type **Static Headers (API key)**. Its **API Request** action takes the body as
JSON you write yourself, and Zapier asks you to make sure it is still valid when a
customer's text goes into it. The Make and Zapier details were checked on their
documentation on 2027-01-01.

## Troubleshooting

- **ZapClaw reports a 404 from n8n.** The workflow is not published, or the URL in
  ZapClaw is the **Test URL**, which n8n listens on only while the editor waits for a test
  event. Publish the workflow and use the **Production URL**.
- **ZapClaw reports a 401 from n8n.** The ZapClaw trigger refused the signature: the secret
  in its credential is not the one ZapClaw shows now, in **Webhook**, **Security and IDs**.
  Copy it again.
- **The Production URL starts with `http://localhost`.** A self-hosted n8n builds it from
  its own address unless `N8N_WEBHOOK_URL` (`WEBHOOK_URL` before n8n 2.35.0) holds your
  public HTTPS address ([n8n][n8n-webhook-url]).
- **The answer fails with 401.** The API key is wrong, incomplete or revoked. In the Header
  Auth credential, the **Name** must also be exactly `X-API-Key`.
- **The answer is accepted with `201` but never arrives.** Meta took the send and refused
  it afterwards. The reason comes in a `message.status` event whose `data.status` is
  `failed`: read `data.error_code` and `data.error_action`. `WINDOW_CLOSED` means that the
  24-hour window is closed: send a template. When those two fields are missing,
  `data.errors` holds Meta's own code. To receive the event with the ZapClaw trigger, add
  **Message Status** to its **Events**.
- **The answer fails with `422` and `code: WINDOW_CLOSED`.** Less often, the closed window
  is reported on the spot. Send a template.
- **The answer fails with 402.** Read `code` in the answer.
  `message_quota_exceeded`: the free trial's 2,000 messages are used up. Until you
  subscribe, sending pauses and new messages wait in a queue instead of being posted to
  your webhook, so messages also stop reaching n8n.
  `credit_balance_depleted`: a paid plan went past its included messages with the prepaid
  balance used up. Until you add credit in the dashboard or the next cycle begins, sending
  pauses and new messages wait in the queue the same way. [Plans][pricing].
- **The AI does not answer.** The chat is in a pause: to end it, delete the chat's row in the
  `whatsapp_ai_pauses` table (in your n8n project, **Data tables**). Or the clock of your n8n
  server is more than 15 minutes fast, and every message looks old.
- **The AI keeps answering after your team replied.** The event **Messages sent from the
  WhatsApp Business app** is off in ZapClaw, or the reply was sent from WhatsApp for
  Windows, which Meta does not report, or from the ZapClaw dashboard or Chatwoot, which
  this workflow does not read.
- **Every customer gets the notice that a person will reply.** The model is failing: a
  wrong key, no credit at the provider or a retired model. The execution ends in error:
  open it and look at the **Claude** node for the provider's message. To test again in the
  same chat, end its pause as described above. The notice is not sent twice to the same chat
  within 10 minutes.
- **One message runs the workflow twice.** n8n took more than 10 seconds to answer, or
  did not answer `2xx`, and ZapClaw tried again. The ZapClaw trigger always answers right
  away. Keep the Webhook node doing the same, or drop repeats by ID and type.

## Run the test

```sh
node --test
```

Node.js 22 or newer, no dependencies. It parses the three workflows and checks their nodes,
connections, webhook addresses, conditions and fields, the rules that recognize a chat and
a repeated message, and that no file holds a credential.

## Going further

- [WhatsApp in n8n][guide]: the guide, with the requirements and the plans.
- [n8n-nodes-zapclaw][repo-node]: every operation, credential and error of the node.
- [The official WhatsApp API with ZapClaw][official], and the [send API][docs-api] and
  [webhook][docs-webhook] references.
- Other tools: [Make][make-guide], [Typebot][typebot-guide], [Dify][dify-guide] and
  [Flowise][flowise-guide].
- Moving from another WhatsApp API: [Evolution API][migrate-evolution],
  [Z-API][migrate-zapi], [WAHA][migrate-waha], and [unofficial vs official][unofficial].
  Comparisons: [ZapClaw vs Evolution API][vs-evolution], [ZapClaw vs Z-API][vs-zapi].
- More from ZapClaw on GitHub: [whatsapp-api-examples][repo-examples],
  [migrate-to-whatsapp-official-api][repo-migrate], [chatwoot-zapclaw][repo-chatwoot].
- [About ZapClaw][about].

## Security

Issues here are public. Never paste an API key, a webhook signing secret or a customer's
phone number into one. If a key has leaked, revoke it in ZapClaw under **API keys** and
create a new one. To report a vulnerability, write to
[contato@zapclaw.app](mailto:contato@zapclaw.app) with what you found and how to reproduce
it.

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
[repo-node]: https://github.com/zapclaw/n8n-nodes-zapclaw
[repo-examples]: https://github.com/zapclaw/whatsapp-api-examples
[repo-migrate]: https://github.com/zapclaw/migrate-to-whatsapp-official-api
[repo-chatwoot]: https://github.com/zapclaw/chatwoot-zapclaw
[meta-window]: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages
[n8n-verified]: https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes
[n8n-export]: https://docs.n8n.io/workflows/export-import/
[n8n-webhook-url]: https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/
[make-webhooks]: https://apps.make.com/gateway
[make-http]: https://apps.make.com/http
[make-apikey]: https://apps.make.com/api-key-authentication-type
[make-filter]: https://help.make.com/filtering
[zapier-catch]: https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks
[zapier-send]: https://help.zapier.com/hc/en-us/articles/8496326446989-Send-webhooks-in-Zaps
[zapier-filter]: https://help.zapier.com/hc/en-us/articles/8496276332557-Add-conditions-to-Zap-workflows-with-filters
