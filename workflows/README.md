# Workflows

| File | What it does | What it needs |
|---|---|---|
| [`answer-with-zapclaw-node.json`](answer-with-zapclaw-node.json) | Starts on each incoming message, keeps the texts and answers each one with the same text. | [n8n-nodes-zapclaw](https://github.com/zapclaw/n8n-nodes-zapclaw) |
| [`ai-assistant-with-team-handover.json`](ai-assistant-with-team-handover.json) | Answers customers from a text about your business, tells the customer that a person will reply when it cannot answer, and goes silent in a chat when your team replies there from the phone. | n8n-nodes-zapclaw and a chat model (Claude in the file) |
| [`answer-whatsapp-messages.json`](answer-whatsapp-messages.json) | The same as the first, with n8n's Webhook and HTTP Request nodes and `POST /api/v1/send/text`. | Nothing to install |

Setup, the node by node explanation and the payload paths are in the
[main README](../README.md).

## Import one

With the address of the file ([n8n docs](https://docs.n8n.io/workflows/export-import/)):

```
https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-with-zapclaw-node.json
https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/ai-assistant-with-team-handover.json
https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
```

- Open the address in your browser, copy all of the text and paste it on an empty canvas
  with Ctrl+V (Cmd+V on a Mac). If n8n asks whether this comes from an AI tool, choose
  **Skip**.
- Or download the file and choose **Import JSON** in the workflow menu (the three dots in
  the canvas header).
- Before n8n 3.0, the same menu has an option to import from a file and another to import
  from the address itself.

For the two workflows that use the ZapClaw node (the first two of the table), install the
node before the import: search for **ZapClaw** in the nodes panel, click it in the results
and click **Install node**
([n8n's steps](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes)).

## About the files

All three:

- Hold no credential. You attach yours after the import, so a file can be shared as it is.
- Carry a fixed `webhookId`. Without one, a workflow imported through n8n's command line or
  public API registered its webhook under a generated path, and the address answered 404.
- Were imported and run on a self-hosted n8n 3.7.9 on 2027-01-02, the first two with version
  1.0.3 of the node. The ZapClaw API and the chat model were local stand-ins: no message
  reached WhatsApp and no model was called.

`answer-with-zapclaw-node.json`:

- Everything you would change is in **Reply through ZapClaw**: replace the **Text** with
  your own logic and keep **From** and **To** as they are.

`ai-assistant-with-team-handover.json`:

- Everything you would change is in **Your settings**: the text about the business, the
  time zone, the notice the customer gets, the hours of silence and how old a message can be
  when it arrives (15 minutes: an older one gets nothing).
- It needs n8n 2.37.0 or newer.
- It looks for a pause twice, before the model writes and before anything goes out, so a
  reply of your team that arrives in between stops the answer.
- A reply typed in Chatwoot or in the ZapClaw dashboard does not silence it: this workflow
  does not read the `message.sent` event.
- When the model fails, the customer is told that a person will reply, the AI goes silent in
  that chat and the execution ends in error.
- It keeps one row per chat in an n8n data table, `whatsapp_ai_pauses`, which it creates on
  the first event.
- A chat is identified by the number that received the message plus the customer's
  `user_id`. A reply of your team can arrive without that ID, so the workflow also finds the
  chat by the customer's phone number. A Brazilian mobile counts as the same number with or
  without its 9th digit.
- The two nodes that send carry an idempotency key, so a retry of n8n never sends twice and
  several photos at once get one notice.

`answer-whatsapp-messages.json`:

- It is the same JSON, byte for byte, as the flow on the
  [n8n guide](https://zapclaw.app/n8n-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#n8n-flow).
- It needs a Header Auth credential (**Name** `X-API-Key`, **Value** your ZapClaw API key)
  in **Reply through ZapClaw**. Everything you would change is in that node: replace the
  `text` field with your own logic and keep `from` and `to` as they are.
