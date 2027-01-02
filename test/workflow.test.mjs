// Checks the shape of the n8n workflows in workflows/.
// No n8n and no network: it reads the JSON and asserts what an import relies on.
// Run with `node --test` (or `npm test`) from the repository root.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const DIR = new URL('../workflows/', import.meta.url);
const HTTP = 'answer-whatsapp-messages.json';
const NODE = 'answer-with-zapclaw-node.json';
const ASSISTANT = 'ai-assistant-with-team-handover.json';

const files = Object.fromEntries(
  readdirSync(DIR).filter((name) => name.endsWith('.json')).sort().map((name) => {
    const raw = readFileSync(new URL(name, DIR), 'utf8');
    return [name, { raw, workflow: JSON.parse(raw) }];
  }),
);

const nodeOf = (file, name) => {
  const found = files[file].workflow.nodes.find((n) => n.name === name);
  assert.ok(found, `${file}: node "${name}" is missing`);
  return found;
};

/** Every connection as [source, kind, output, target]. */
const edgesOf = (file) => Object.entries(files[file].workflow.connections).flatMap(([source, outputs]) => (
  Object.entries(outputs).flatMap(([kind, branches]) => (
    branches.flatMap((targets, output) => targets.map((t) => [source, kind, output, t.node]))
  ))
));

const isNote = (n) => n.type === 'n8n-nodes-base.stickyNote';
const fieldsOf = (n) => Object.fromEntries(n.parameters.assignments.assignments.map((a) => [a.name, a.value]));
const rulesOf = (n) => n.parameters.rules.values.map((r) => [r.outputKey, r.conditions.conditions[0]]);

/** Runs an n8n expression ("={{ ... }}" alone, or text with {{ }} inside) as JavaScript, with the names it reads. */
const evaluate = (expression, names) => {
  const run = (code) => new Function(...Object.keys(names), `return (${code});`)(...Object.values(names));
  const whole = /^=\{\{([\s\S]*)\}\}$/.exec(expression);
  if (whole && !whole[1].includes('{{')) return run(whole[1]);
  return expression.replace(/^=/, '').replace(/\{\{([\s\S]*?)\}\}/g, (_, code) => run(code));
};

test('the repository holds the three workflows', () => {
  assert.deepEqual(Object.keys(files), [ASSISTANT, HTTP, NODE].sort());
});

for (const [file, { raw, workflow }] of Object.entries(files)) {
  test(`${file}: nodes have unique names and ids, and every connection reaches one`, () => {
    for (const key of ['id', 'name']) {
      const values = workflow.nodes.map((n) => n[key]);
      assert.equal(new Set(values).size, values.length, `node ${key}s must be unique`);
    }
    const names = new Set(workflow.nodes.map((n) => n.name));
    for (const [source, , , target] of edgesOf(file)) {
      assert.ok(names.has(source), `unknown source "${source}"`);
      assert.ok(names.has(target), `unknown target "${target}"`);
    }
  });

  test(`${file}: no node is turned off`, () => {
    assert.deepEqual(workflow.nodes.filter((n) => n.disabled).map((n) => n.name), []);
  });

  test(`${file}: the one webhook has a fixed webhookId`, () => {
    // Without it, a workflow imported through the n8n CLI or public API registers its
    // webhook under a generated path and the address answers 404.
    const hooks = workflow.nodes.filter((n) => 'webhookId' in n);
    assert.equal(hooks.length, 1);
    assert.match(hooks[0].webhookId, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  test(`${file}: ships no credential, no key and no recorded data`, () => {
    for (const n of workflow.nodes) {
      assert.equal('credentials' in n, false, `node "${n.name}" carries a credential`);
    }
    assert.doesNotMatch(raw, /zc_(live|test|agent|admin)_|sk-ant-/i);
    assert.equal('pinData' in workflow, false);
    assert.equal('meta' in workflow, false);
  });
}

test('the HTTP workflow: webhook, filter and reply, in that order', () => {
  assert.deepEqual(files[HTTP].workflow.nodes.map((n) => [n.name, n.type]), [
    ['ZapClaw webhook', 'n8n-nodes-base.webhook'],
    ['Incoming text only', 'n8n-nodes-base.filter'],
    ['Reply through ZapClaw', 'n8n-nodes-base.httpRequest'],
  ]);
  assert.deepEqual(edgesOf(HTTP), [
    ['ZapClaw webhook', 'main', 0, 'Incoming text only'],
    ['Incoming text only', 'main', 0, 'Reply through ZapClaw'],
  ]);
  const webhook = nodeOf(HTTP, 'ZapClaw webhook');
  assert.equal(webhook.parameters.httpMethod, 'POST');
  assert.equal(webhook.parameters.path, 'zapclaw-whatsapp');
});

test('the HTTP workflow: the filter lets through only an incoming text message', () => {
  const { conditions } = nodeOf(HTTP, 'Incoming text only').parameters;
  assert.equal(conditions.combinator, 'and');
  assert.deepEqual(
    conditions.conditions.map((c) => [c.leftValue, c.operator.type, c.operator.operation, c.rightValue]),
    [
      ['={{ $json.body.event }}', 'string', 'equals', 'message.received'],
      ['={{ $json.body.data.type }}', 'string', 'equals', 'text'],
    ],
  );
});

test('the HTTP workflow: the reply posts to the send text endpoint with Header Auth', () => {
  const { parameters } = nodeOf(HTTP, 'Reply through ZapClaw');
  assert.equal(parameters.method, 'POST');
  assert.equal(parameters.url, 'https://api.zapclaw.app/api/v1/send/text');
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

test('the node workflow: trigger, filter and reply, in that order', () => {
  assert.deepEqual(files[NODE].workflow.nodes.map((n) => [n.name, n.type]), [
    ['WhatsApp message received', 'n8n-nodes-zapclaw.zapClawTrigger'],
    ['Incoming text only', 'n8n-nodes-base.filter'],
    ['Reply through ZapClaw', 'n8n-nodes-zapclaw.zapClaw'],
  ]);
  assert.deepEqual(edgesOf(NODE), [
    ['WhatsApp message received', 'main', 0, 'Incoming text only'],
    ['Incoming text only', 'main', 0, 'Reply through ZapClaw'],
  ]);
  assert.deepEqual(nodeOf(NODE, 'WhatsApp message received').parameters.events, ['message.received']);
  // The trigger always lets the dashboard's test event through: the filter stops it.
  const [condition, ...rest] = nodeOf(NODE, 'Incoming text only').parameters.conditions.conditions;
  assert.deepEqual([condition.leftValue, condition.operator.operation, condition.rightValue, rest.length],
    ['={{ $json.data.type }}', 'equals', 'text', 0]);
});

test('the node workflow: the reply goes to who wrote, from the number that received', () => {
  const { resource, operation, from, to, text } = nodeOf(NODE, 'Reply through ZapClaw').parameters;
  assert.deepEqual([resource, operation, from.mode], ['message', 'sendText', 'number']);
  const $json = { data: { from: null, user_id: 'US.1A', text: { body: 'Hi' } }, account: { display_phone_number: '+1 555-010-0100' } };
  assert.equal(evaluate(from.value, { $json }), '+1 555-010-0100');
  assert.equal(evaluate(to, { $json }), 'US.1A');
  assert.equal(evaluate(to, { $json: { ...$json, data: { ...$json.data, from: '15555550111' } } }), '15555550111');
  assert.equal(evaluate(text, { $json }), 'Hi');
});

const NOW = Date.parse('2027-01-02T12:00:00Z');
/** The moment this many minutes ago, in the seconds WhatsApp writes. */
const minutesAgo = (minutes) => String(NOW / 1000 - minutes * 60);
/** n8n's $now, as far as the workflow needs it: setZone() keeps a zone it knows. */
const $now = {
  setZone: (zone) => ({ isValid: ['America/New_York', 'Europe/Madrid'].includes(zone), toFormat: () => `the time in ${zone}` }),
  toFormat: () => 'the time in the zone of n8n',
  toSeconds: () => NOW / 1000,
  valueOf: () => NOW,
};
const DateTime = { fromISO: (text) => new Date(text) };

/** What "Read the event" makes of one event of ZapClaw, with this time zone in "Your settings". */
const read = (event, timezone = 'America/New_York') => {
  const names = { $: (name) => { assert.equal(name, 'WhatsApp events'); return { first: () => ({ json: event }) }; }, $json: { timezone }, $now };
  return Object.fromEntries(Object.entries(fieldsOf(nodeOf(ASSISTANT, 'Read the event'))).map(([k, v]) => [k, evaluate(v, names)]));
};
const account = { phone_number_id: '100000000000001', display_phone_number: '+1 555-010-0100' };
const received = (data) => ({ event: 'message.received', account, data: { message_id: 'wamid.1', type: 'text', timestamp: minutesAgo(0), text: { body: 'Hi' }, ...data } });
// In a message the business sent, "from" is the business and "to" is the customer.
const echo = (data) => ({ event: 'message.echo', account, data: { from: '15550100100', message_id: 'wamid.2', type: 'text', timestamp: minutesAgo(0), text: { body: 'Hello' }, ...data } });

const OPERATORS = {
  true: (left) => left === true,
  empty: (left) => left === '',
  notEmpty: (left) => left !== '',
  equals: (left, right) => left === right,
  contains: (left, right) => left.includes(right),
  regex: (left, right) => new RegExp(right).test(left),
};
const holds = ({ combinator, conditions }, names) => conditions[combinator === 'or' ? 'some' : 'every'](
  (c) => OPERATORS[c.operator.operation](evaluate(c.leftValue, names), c.rightValue),
);

/**
 * Follows one event through the assistant, as n8n does, and returns the names of the nodes it ran. "before" and "after"
 * are the pause found before and after the model wrote, and "answer" is the item that left the model.
 */
const walk = (event, { before = {}, after = before, answer = { output: 'Yes.' } } = {}) => {
  const items = {
    'WhatsApp events': event,
    'Read the event': { ...fieldsOf(nodeOf(ASSISTANT, 'Your settings')), ...read(event) },
    'Look for a pause': before,
    'Write the answer': answer,
    'Look again for a pause': after,
  };
  const ran = []; let $json = event; let name = 'WhatsApp events';
  while (name) {
    ran.push(name); $json = items[name] ?? $json;
    const $ = (other) => ({ isExecuted: ran.includes(other), first: () => ({ json: items[other] }) });
    const { type, parameters } = nodeOf(ASSISTANT, name); const names = { $, $json, $now, DateTime };
    let output = 0;
    if (type === 'n8n-nodes-base.if') output = holds(parameters.conditions, names) ? 0 : 1;
    if (type === 'n8n-nodes-base.switch') {
      const rules = parameters.rules.values; output = rules.findIndex((r) => holds(r.conditions, names));
      if (output < 0) output = parameters.options.fallbackOutput === 'extra' ? rules.length : Infinity;
    }
    const next = files[ASSISTANT].workflow.connections[name]?.main?.[output] ?? [];
    assert.ok(next.length < 2, `"${name}" goes to more than one node`); name = next[0]?.node;
  }
  return ran;
};
const ANSWER = 'Send the answer'; const NOTICE = 'Say that a person will reply'; const PAUSE = 'Pause the AI in this chat';
/** What reaches the customer, or pauses the chat, after one event. */
const outcome = (...args) => walk(...args).filter((name) => [ANSWER, NOTICE, PAUSE].includes(name));
const paused = { paused_until: new Date(NOW + 60_000).toISOString() }; const over = { paused_until: new Date(NOW - 60_000).toISOString() };

test('the assistant: every node is reached from the trigger', () => {
  const edges = edgesOf(ASSISTANT);
  const seen = new Set(['WhatsApp events']);
  for (let grew = true; grew;) {
    grew = false;
    for (const [source, kind, , target] of edges) {
      // A model or a memory points at the agent it serves, so it is reached backwards.
      const [known, next] = kind === 'main' ? [source, target] : [target, source];
      if (seen.has(known) && !seen.has(next)) { seen.add(next); grew = true; }
    }
  }
  assert.deepEqual(files[ASSISTANT].workflow.nodes.filter((n) => !isNote(n) && !seen.has(n.name)).map((n) => n.name), []);
});

test('the assistant: listens to customers and to the team, and each takes its own path', () => {
  assert.deepEqual(nodeOf(ASSISTANT, 'WhatsApp events').parameters.events, ['message.received', 'message.echo']);
  assert.deepEqual(rulesOf(nodeOf(ASSISTANT, 'Customer or team?')).map(([key, c]) => [key, c.leftValue, c.rightValue]), [
    ['Customer wrote', '={{ $json.event }}', 'message.received'],
    ['Team replied', '={{ $json.event }}', 'message.echo'],
  ]);
  assert.deepEqual(edgesOf(ASSISTANT).filter(([source]) => source === 'Customer or team?'), [
    ['Customer or team?', 'main', 0, 'Skip repeated deliveries'],
    ['Customer or team?', 'main', 1, 'Pause the AI in this chat'],
  ]);
});

test('the assistant: a customer and the team replying to them are the same chat', () => {
  const customer = read(received({ from: '5511987654321', user_id: 'BR.1A' }));
  assert.equal(customer.chat, read(echo({ to: '551187654321', user_id: 'BR.1A' })).chat);
  // An echo can come without the ID: the phone finds the chat, with or without the Brazilian 9th digit.
  assert.equal(customer.chat_by_phone, read(echo({ to: '551187654321' })).chat);
  assert.equal(customer.chat_by_phone, read(echo({ to: '5511987654321' })).chat);
  // A 9th digit followed by 1 to 5 belongs to the number: without it, it is another one, a landline.
  assert.notEqual(read(received({ from: '5511943210987' })).chat, read(received({ from: '551143210987' })).chat);
  // Nobody else has a rule like that.
  assert.match(read(received({ from: '15559876543' })).chat, /15559876543$/);
});

test('the assistant: a message sent from ZapClaw has the shape of an echo and finds the same chat', () => {
  // The workflow does not subscribe to message.sent yet: its keys are ready for when it does.
  const sent = (data) => ({ ...echo(data), event: 'message.sent', data: { ...echo(data).data, origin: 'dashboard' } });
  const customer = read(received({ from: '5511987654321', user_id: 'BR.1A' }));
  assert.equal(read(sent({ to: '551187654321', user_id: 'BR.1A' })).chat, customer.chat);
  assert.equal(read(sent({ to: '551187654321' })).chat, customer.chat_by_phone);
});

test('the assistant: a chat belongs to one number of the business', () => {
  const other = { ...received({ from: '15555550111', user_id: 'US.1A' }), account: { ...account, phone_number_id: '100000000000002' } };
  assert.notEqual(read(other).chat, read(received({ from: '15555550111', user_id: 'US.1A' })).chat);
});

test('the assistant: a contact with no phone is answered by ID, and the test event breaks nothing', () => {
  const contact = read(received({ from: null, user_id: 'US.1A' }));
  assert.equal(contact.reply_to, 'US.1A');
  assert.equal(contact.chat_by_phone, contact.chat);
  assert.equal(read({ event: 'webhook.test', data: { message: 'Test' } }).event, 'webhook.test');
});

test('the assistant: the pause is written under the chat it belongs to', () => {
  const { operation: make, options } = nodeOf(ASSISTANT, 'Create the pause table').parameters;
  assert.deepEqual([make, options.createIfNotExists], ['create', true]);
  for (const name of ['Pause the AI in this chat', 'Pause until a person is done']) {
    const { operation, filters, columns } = nodeOf(ASSISTANT, name).parameters;
    assert.equal(operation, 'upsert');
    assert.deepEqual(filters.conditions.map((c) => [c.keyName, c.keyValue]), [['chat', columns.value.chat]]);
    assert.match(columns.value.chat, /\$\('Read the event'\)\.first\(\)\.json\.chat /);
    assert.match(columns.value.paused_until, /pause_hours/);
  }
});

test('the assistant: the same ID twice is one message, unless the first came as unsupported', () => {
  const { operation, dedupeValue } = nodeOf(ASSISTANT, 'Skip repeated deliveries').parameters;
  // ZapClaw delivers again in another execution, so the node has to remember the earlier ones.
  assert.equal(operation, 'removeItemsSeenInPreviousExecutions');
  const key = (type) => evaluate(dedupeValue, { $json: read(received({ type })) });
  assert.equal(key('text'), key('text'));
  assert.notEqual(key('unsupported'), key('text'));
});

test('the assistant: a text goes to the model, a file, a place or an order to a person, a reaction to nobody', () => {
  const [[, person], [, model]] = rulesOf(nodeOf(ASSISTANT, 'What did they send?'));
  assert.deepEqual(edgesOf(ASSISTANT).filter(([source]) => source === 'What did they send?').map(([, , output, target]) => [output, target]),
    [[0, 'Say that a person will reply'], [1, 'Write the answer']]);
  const calls = new RegExp(person.rightValue);
  for (const type of ['image', 'audio', 'video', 'document', 'location', 'contacts', 'order']) assert.match(type, calls);
  for (const type of ['text', 'reaction', 'sticker', 'button', 'interactive', 'unsupported']) assert.doesNotMatch(type, calls);
  assert.equal(model.rightValue, 'text');
});

test('the assistant: each send has an idempotency key, one per message and one per handover', () => {
  const $ = () => ({ first: () => ({ json: read(received({ from: '15555550111', user_id: 'US.1A' })) }) });
  const key = (name) => evaluate(nodeOf(ASSISTANT, name).parameters.options.idempotencyKey, { $ });
  assert.equal(key('Send the answer'), 'answer-wamid.1');
  assert.equal(key('Say that a person will reply'), 'handover-100000000000001/US.1A');
  for (const name of ['Send the answer', 'Say that a person will reply']) assert.equal(nodeOf(ASSISTANT, name).retryOnFail, true);
});

test('the assistant: the notes follow the rules of the n8n template gallery', () => {
  const words = (text) => text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
  const notes = files[ASSISTANT].workflow.nodes.filter(isNote);
  const overview = notes.filter((n) => !('color' in n.parameters)).map((n) => n.parameters.content);
  assert.equal(overview.length, 1);
  assert.match(overview[0], /### How it works\n[\s\S]*### Setup\n/);
  assert.ok(words(overview[0]) >= 100 && words(overview[0]) <= 300, `${words(overview[0])} words`);
  for (const n of notes.filter((x) => 'color' in x.parameters)) assert.ok(words(n.parameters.content) < 50, n.name);
});

test('the assistant: the time zone is a field, and the prompt gets the time in it', () => {
  assert.equal(fieldsOf(nodeOf(ASSISTANT, 'Your settings')).timezone, 'America/New_York');
  const event = received({ from: '15555550111' });
  assert.equal(read(event, 'Europe/Madrid').local_time, 'the time in Europe/Madrid');
  for (const wrong of ['Brazil time', '']) assert.equal(read(event, wrong).local_time, 'the time in the zone of n8n');
  const { systemMessage } = nodeOf(ASSISTANT, 'Write the answer').parameters.options;
  assert.ok(systemMessage.includes("Now it is {{ $('Read the event').first().json.local_time }}."));
  assert.doesNotMatch(systemMessage, /\$now/);
});

test('the assistant: when the model fails, the run ends in error after the notice and the pause', () => {
  const edges = edgesOf(ASSISTANT).map(([source, , output, target]) => `${source} [${output}] ${target}`);
  for (const edge of [
    'Say that a person will reply [0] Pause until a person is done',
    'Pause until a person is done [0] Did the model fail?',
    'Did the model fail? [0] Show the model failure',
  ]) assert.ok(edges.includes(edge), edge);
  assert.equal(nodeOf(ASSISTANT, 'Write the answer').onError, 'continueRegularOutput');
  assert.equal(nodeOf(ASSISTANT, 'Show the model failure').type, 'n8n-nodes-base.stopAndError');
  const [condition] = nodeOf(ASSISTANT, 'Did the model fail?').parameters.conditions.conditions;
  assert.equal(condition.operator.operation, 'notEmpty');
  const failure = (executed, json) => evaluate(condition.leftValue, { $: () => ({ isExecuted: executed, first: () => ({ json }) }) });
  assert.equal(failure(true, { error: 'No credit' }), 'No credit');
  assert.equal(failure(true, { output: 'HANDOVER' }), '');
  // A photo goes to a person without the model having run.
  assert.equal(failure(false, undefined), '');
});

test('the assistant: the customer gets the answer of the model, or the notice that a person will reply', () => {
  const text = received({ from: '15555550111', user_id: 'US.1A' });
  assert.deepEqual(outcome(text), [ANSWER]);
  for (const answer of [{ output: 'HANDOVER' }, { output: 'HANDOVER.' }, { output: '' }, { output: '  \n ' }, { error: 'No credit' }, {}]) {
    assert.deepEqual(outcome(text, { answer }), [NOTICE], JSON.stringify(answer));
  }
  assert.deepEqual(outcome(received({ from: '15555550111', type: 'image' })), [NOTICE]);
  assert.deepEqual(outcome(received({ from: '15555550111', type: 'reaction' })), []);
  assert.deepEqual(outcome({ event: 'webhook.test', data: { message: 'Test' } }), []);
  assert.equal(walk(text, { answer: { error: 'No credit' } }).at(-1), 'Show the model failure');
  assert.notEqual(walk(text, { answer: { output: 'HANDOVER' } }).at(-1), 'Show the model failure');
});

test('the assistant: a reply of the team pauses the chat, and nothing goes out there until the pause ends', () => {
  const customer = { from: '15555550111', user_id: 'US.1A' };
  assert.deepEqual(outcome(echo({ to: '15555550111', user_id: 'US.1A' })), [PAUSE]);
  for (const event of [received(customer), received({ ...customer, type: 'image' })]) {
    assert.deepEqual(outcome(event, { before: paused }), []);
    assert.equal(outcome(event, { before: over }).length, 1);
  }
  const { pause_hours: hours } = fieldsOf(nodeOf(ASSISTANT, 'Your settings'));
  assert.ok(hours > 0, 'pause_hours');
});

test('the assistant: a reply of the team while the model writes stops the answer and the notice', () => {
  const text = received({ from: '15555550111', user_id: 'US.1A' });
  for (const answer of [{ output: 'Yes.' }, { output: 'HANDOVER' }, { error: 'No credit' }]) {
    assert.deepEqual(outcome(text, { before: {}, after: paused, answer }), []);
  }
  assert.deepEqual(outcome(text, { before: over, after: over }), [ANSWER]);
});

test('the assistant: a message that arrives late gets nothing', () => {
  const sent = (timestamp, type = 'text') => outcome(received({ from: '15555550111', user_id: 'US.1A', timestamp, type }));
  assert.equal(fieldsOf(nodeOf(ASSISTANT, 'Your settings')).answer_within_minutes, 15);
  assert.deepEqual(sent(minutesAgo(14)), [ANSWER]);
  for (const late of [16, 40 * 60]) for (const type of ['text', 'image']) assert.deepEqual(sent(minutesAgo(late), type), []);
});

test('the assistant: both looks for a pause find the newest one, and go on when there is none', () => {
  const $ = (name) => { assert.equal(name, 'Read the event'); return { first: () => ({ json: { chat: 'A', chat_by_phone: 'B' } }) }; };
  // What enters the first look is the event, and what enters the second is the answer of the model.
  for (const [name, $json] of [['Look for a pause', { chat: 'A', chat_by_phone: 'B' }], ['Look again for a pause', { output: 'Yes.' }]]) {
    const { parameters: p, alwaysOutputData } = nodeOf(ASSISTANT, name);
    assert.equal(alwaysOutputData, true, name);
    assert.deepEqual([p.operation, p.matchType, p.orderBy, p.orderByColumn, p.orderByDirection, p.limit], ['get', 'anyCondition', true, 'paused_until', 'DESC', 1]);
    assert.deepEqual(p.filters.conditions.map((c) => [c.keyName, c.condition, evaluate(c.keyValue, { $, $json })]), [['chat', 'eq', 'A'], ['chat', 'eq', 'B']]);
  }
});

test('the assistant: what it sends goes to who wrote, from the number that received, and each chat has its own memory', () => {
  const event = received({ from: '15555550111', user_id: 'US.1A' });
  const $ = (name) => ({ first: () => ({ json: name === 'Write the answer' ? { output: ' **Yes**, until 6 pm. ' } : { ...fieldsOf(nodeOf(ASSISTANT, 'Your settings')), ...read(event) } }) });
  for (const name of [ANSWER, NOTICE]) {
    const { to, from, text } = nodeOf(ASSISTANT, name).parameters;
    assert.equal(evaluate(to, { $ }), '15555550111');
    assert.equal(evaluate(from.value, { $ }), '+1 555-010-0100');
    assert.equal(evaluate(text, { $ }), name === ANSWER ? '*Yes*, until 6 pm.' : fieldsOf(nodeOf(ASSISTANT, 'Your settings')).handover_message);
  }
  assert.equal(evaluate(nodeOf(ASSISTANT, 'Chat memory').parameters.sessionKey, { $ }), '100000000000001/US.1A');
  assert.equal(evaluate(nodeOf(ASSISTANT, 'Write the answer').parameters.text, { $ }), 'Hi');
});

test('every workflow has the settings that n8n\'s public API asks for', () => {
  for (const [file, { workflow }] of Object.entries(files)) assert.deepEqual(workflow.settings, { executionOrder: 'v1' }, file);
  // The same bytes as the flow on the site's n8n guide, which ends like this and has no final newline.
  assert.ok(files[HTTP].raw.endsWith('    }\n  },\n  "settings": { "executionOrder": "v1" }\n}'));
});

test('the assistant: "WhatsApp" is in the name, and the note carries the same title', () => {
  const { name } = files[ASSISTANT].workflow;
  assert.match(name, /WhatsApp/);
  assert.equal(nodeOf(ASSISTANT, 'Overview').parameters.content.split('\n')[0], `## ${name}`);
});

const READMES = ['README.md', 'README.pt-BR.md', 'README.es.md', 'workflows/README.md'];
const readme = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('every link to a section of a README points at a heading that exists', () => {
  // The anchor GitHub gives a heading: lower case, punctuation out, each space a hyphen.
  const slug = (title) => title.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');
  for (const name of READMES) {
    const text = readme(name).replace(/^ *```[\s\S]*?^ *```/gm, '');
    const headings = new Set([...text.matchAll(/^#{1,6} +(.+?) *$/gm)].map(([, title]) => slug(title)));
    for (const [, anchor] of text.matchAll(/\]\(#([^)]*)\)/g)) assert.ok(headings.has(anchor), `${name}: #${anchor}`);
  }
});

test('the READMEs do not send anyone to an import option that n8n 3 removed', () => {
  for (const name of READMES) {
    assert.doesNotMatch(readme(name).replace(/\s+/g, ' '), /Import from (URL|File)/i, name);
    assert.match(readme(name), /\*\*Import JSON\*\*/, name);
  }
});
