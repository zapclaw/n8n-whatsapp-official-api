// Checks the shape of the n8n workflow in workflows/answer-whatsapp-messages.json.
// No n8n and no network: it reads the JSON and asserts what an import relies on.
// Run with `node --test` (or `npm test`) from the repository root.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FILE = new URL('../workflows/answer-whatsapp-messages.json', import.meta.url);
const raw = readFileSync(FILE, 'utf8');
const workflow = JSON.parse(raw);

const WEBHOOK = 'ZapClaw webhook';
const FILTER = 'Incoming text only';
const REPLY = 'Reply through ZapClaw';
const SEND_TEXT_URL = 'https://api.zapclaw.app/api/v1/send/text';

const node = (name) => {
  const found = workflow.nodes.find((n) => n.name === name);
  assert.ok(found, `node "${name}" is missing`);
  return found;
};

test('has exactly three nodes, with the expected types', () => {
  assert.deepEqual(
    workflow.nodes.map((n) => [n.name, n.type]),
    [
      [WEBHOOK, 'n8n-nodes-base.webhook'],
      [FILTER, 'n8n-nodes-base.filter'],
      [REPLY, 'n8n-nodes-base.httpRequest'],
    ],
  );
  const ids = workflow.nodes.map((n) => n.id);
  assert.equal(new Set(ids).size, ids.length, 'node ids must be unique');
});

test('connects the webhook to the filter and the filter to the reply, nothing else', () => {
  const edges = [];
  for (const [source, outputs] of Object.entries(workflow.connections)) {
    for (const [kind, branches] of Object.entries(outputs)) {
      branches.forEach((targets, output) => {
        for (const target of targets) {
          edges.push([source, kind, output, target.node, target.type, target.index]);
        }
      });
    }
  }
  assert.deepEqual(edges, [
    [WEBHOOK, 'main', 0, FILTER, 'main', 0],
    [FILTER, 'main', 0, REPLY, 'main', 0],
  ]);
});

test('the webhook takes POST on a fixed path, with a fixed webhookId', () => {
  const webhook = node(WEBHOOK);
  assert.equal(webhook.parameters.httpMethod, 'POST');
  assert.equal(webhook.parameters.path, 'zapclaw-whatsapp');
  // Without a webhookId, a workflow imported through the n8n CLI or public API
  // registers its webhook under a generated path and /webhook/zapclaw-whatsapp
  // answers 404.
  assert.match(webhook.webhookId, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
});

test('the filter lets through only an incoming text message', () => {
  const { conditions } = node(FILTER).parameters;
  assert.equal(conditions.combinator, 'and');
  assert.deepEqual(
    conditions.conditions.map((c) => [c.leftValue, c.operator.type, c.operator.operation, c.rightValue]),
    [
      ['={{ $json.body.event }}', 'string', 'equals', 'message.received'],
      ['={{ $json.body.data.type }}', 'string', 'equals', 'text'],
    ],
  );
});

test('the reply posts to the ZapClaw send text endpoint with Header Auth', () => {
  const { parameters } = node(REPLY);
  assert.equal(parameters.method, 'POST');
  assert.equal(parameters.url, SEND_TEXT_URL);
  assert.equal(parameters.authentication, 'genericCredentialType');
  assert.equal(parameters.genericAuthType, 'httpHeaderAuth');
  assert.equal(parameters.sendBody, true);
  assert.deepEqual(
    Object.fromEntries(parameters.bodyParameters.parameters.map((p) => [p.name, p.value])),
    {
      from: '={{ $json.body.account.display_phone_number || $json.body.account.phone_number_id }}',
      to: '={{ $json.body.data.from || $json.body.data.user_id }}',
      text: '={{ $json.body.data.text.body }}',
    },
  );
});

test('ships no credential and no API key', () => {
  for (const n of workflow.nodes) {
    assert.equal('credentials' in n, false, `node "${n.name}" carries a credential`);
  }
  assert.doesNotMatch(raw, /zc_(live|test)_/i);
});
