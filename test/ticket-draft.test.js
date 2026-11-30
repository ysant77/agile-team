// Narrow ticket confirmation (owner decision 24 Nov; docs/DESIGN-TICKET-CONFIRMATION.md, middle
// way; narrowed to money on 30 Nov): a draft with an amount of money, a currency or a money label is stored, not created. The person who
// drafted it creates it from the panel; the resolver checks the person, the time limit and the
// stored hash. Other drafts are created at once, as before.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextEvent } from '../src/audit.js';
import { confirmDraft, listDrafts, needsConfirmation, rejectDraft, storeDraft, DRAFT_TTL_MS } from '../src/ticket-draft.js';

function deps(now = 1_000_000) {
  const data = new Map();
  const events = [];
  let prev = null;
  const created = [];
  return {
    data, events, created, clock: { now },
    store: { get: async (k) => structuredClone(data.get(k)), set: async (k, v) => { data.set(k, structuredClone(v)); } },
    appendAudit: async (e) => { const ev = nextEvent(prev, { ...e, at: new Date(now).toISOString() }); prev = ev; events.push(ev); return ev; },
    create: async (draft, by) => { created.push({ draft, by }); return { ok: true, key: `BANK-${400 + created.length}` }; },
    now() { return this.clock.now; },
  };
}
const plain = { projectKey: 'BANK', summary: 'Show the customer name on the statement', description: 'The statement header shows the name.', issueType: 'Story', storyPoints: 3, acceptanceCriteria: [{ acId: 'AC1', text: 'the header has the customer name' }] };
const withNumber = { ...plain, summary: 'Refuse a transfer above 10000 EUR', acceptanceCriteria: [{ acId: 'AC1', text: 'an amount above 10000 gives 422' }] };

test('only a draft with an amount of money, a currency or a money label needs confirmation', () => {
  assert.deepEqual(needsConfirmation(plain), []);
  assert.ok(needsConfirmation(withNumber).length > 0);
  assert.ok(needsConfirmation({ ...plain, description: 'Fees are charged in EUR.' }).includes('a currency'));
  assert.ok(needsConfirmation({ ...plain, description: 'The fee is shown in €.' }).includes('a currency'));
  assert.ok(needsConfirmation({ ...plain, labels: ['money_semantics'] }).includes('the label money_semantics'));
  // Story points are an estimate, not a number of the requirement.
  assert.deepEqual(needsConfirmation({ ...plain, storyPoints: 8 }), []);
});

// Owner decision 30 Nov: the confirmation is for money. A plain number (a count, a date, a time, a
// version) does not make a draft wait; an amount of money or a money label does.
test('a draft with a plain number such as a count or a date does not wait', () => {
  for (const text of ['Show the last 20 customers', 'From 2026-12-01 the list has 3 columns', 'Retry 3 times, then wait 30 s',
    'Run the job at 02:15 each day', 'Upgrade the client to version 2.4.1', 'The page shows 50 rows']) {
    assert.deepEqual(needsConfirmation({ ...plain, summary: text }), [], text);
    assert.deepEqual(needsConfirmation({ ...plain, acceptanceCriteria: [{ acId: 'AC1', text }] }), [], text);
  }
});

test('a draft with an amount of money or a money label waits', () => {
  for (const text of ['Refuse a transfer above 10000 EUR', 'The fee is EUR 2.50', 'A fee of €5 is charged', 'Limit: $1,234.50',
    'The cap is 5 € a day', 'Refund up to USD 12.50', 'Show 1 000 JPY as 1,000 JPY', 'A minimum of £0.99']) {
    assert.ok(needsConfirmation({ ...plain, description: text }).includes('an amount of money'), text);
  }
  assert.ok(needsConfirmation({ ...plain, acceptanceCriteria: [{ acId: 'AC1', text: 'an amount above 10000 SGD gives 422' }] }).includes('an amount of money'));
  assert.deepEqual(needsConfirmation({ ...plain, summary: 'Show 20 customers', labels: ['money_semantics'] }), ['the label money_semantics']);
});

// Owner request of 30 Nov: a number in a money context waits too, with no currency. The rule is a
// word list and a number shape (src/ticket-draft.js, MONEY_WORDS), not a parser.
test('a number of two or more digits in a sentence with a money word waits', () => {
  for (const text of ['Refuse a transfer above 10000', 'The fee is 2.50', 'A payment of 1,250 is refused', 'Refunds above 500 need a second check',
    'The overdraft limit is 2000', 'Deposits of 10.000 are reported', 'A withdrawal above 300 per day is refused', 'Charge 15 percent interest',
    'The price is 99.', 'Invoices over 1,000,000 go to finance']) {
    assert.ok(needsConfirmation({ ...plain, description: text }).includes('a number in a money context'), text);
  }
  assert.ok(needsConfirmation({ ...plain, acceptanceCriteria: [{ acId: 'AC1', text: 'a transfer above 10000 gives 422' }] }).includes('a number in a money context'));
});

test('a number with no money word in its sentence, a date, a time, a version, a key or a PR number does not wait', () => {
  for (const text of ['Retry 3 times, then wait 30 s', 'Answer within 30 seconds', 'Show page 2 of 10', 'An unknown account gives HTTP 404',
    'From 2026-12-01 the list has 20 rows', 'Run the transfer job at 02:15 each day', 'Upgrade the payment client to version 2.4.1',
    'The refund screen of BANK-14 is fixed', 'The transfer fix is in PR 21', 'The transfer fix is in PR #21', 'A limit of 50 requests per minute',
    'Show the balance of the last 20 customers', 'The fee page loads. It shows 25 rows']) {
    assert.ok(!needsConfirmation({ ...plain, description: text }).includes('a number in a money context'), text);
  }
  // A money word in one AC line and a number in another line is not a money context.
  assert.deepEqual(needsConfirmation({ ...plain, acceptanceCriteria: [{ acId: 'AC1', text: 'the transfer form has a note' }, { acId: 'AC2', text: 'the list has 50 rows' }] }), []);
});

test('a stored draft creates nothing and writes a ticket.drafted event with its hash', async () => {
  const d = deps();
  const r = await storeDraft({ by: 'pm-1', draft: withNumber, request: 'refuse transfers above 10000 EUR' }, d);
  assert.equal(r.ok, true);
  assert.equal(d.created.length, 0);
  assert.equal(d.events[0].event, 'ticket.drafted');
  assert.equal(d.events[0].data.hash, r.hash);
  const list = await listDrafts('pm-1', d);
  assert.deepEqual(list.map((x) => [x.draftId, x.draft.summary, x.request]), [[r.draftId, withNumber.summary, 'refuse transfers above 10000 EUR']]);
  assert.deepEqual(await listDrafts('someone-else', d), []);
});

test('the person who drafted it creates exactly the stored draft; a second Create returns the first work item', async () => {
  const d = deps();
  const { draftId, hash } = await storeDraft({ by: 'pm-1', draft: withNumber, request: 'r' }, d);
  const first = await confirmDraft({ draftId, accountId: 'pm-1' }, d);
  assert.equal(first.ok, true, first.error);
  assert.equal(first.key, 'BANK-401');
  assert.deepEqual(d.created[0], { draft: withNumber, by: 'pm-1' });
  const again = await confirmDraft({ draftId, accountId: 'pm-1' }, d);
  assert.deepEqual([again.ok, again.key, again.duplicate], [true, 'BANK-401', true]);
  assert.equal(d.created.length, 1);
  assert.ok(d.events.some((e) => e.event === 'ticket.draft_confirmed' && e.data.hash === hash && e.data.key === 'BANK-401'));
  assert.deepEqual(await listDrafts('pm-1', d), []);
});

test('another person, an expired draft, a changed stored draft or an unknown id is refused, and nothing is created', async () => {
  const d = deps();
  const { draftId } = await storeDraft({ by: 'pm-1', draft: withNumber, request: 'r' }, d);
  assert.match((await confirmDraft({ draftId, accountId: 'pm-2' }, d)).error, /only the person who drafted it/);
  assert.match((await confirmDraft({ draftId: 'nope', accountId: 'pm-1' }, d)).error, /no draft/);
  const stored = d.data.get(`ticket-draft:${draftId}`);
  d.data.set(`ticket-draft:${draftId}`, { ...stored, draft: { ...stored.draft, summary: 'Refuse a transfer above 99999 EUR' } });
  assert.match((await confirmDraft({ draftId, accountId: 'pm-1' }, d)).error, /changed after it was drafted/);
  d.data.set(`ticket-draft:${draftId}`, stored);
  d.clock.now += DRAFT_TTL_MS + 1;
  assert.match((await confirmDraft({ draftId, accountId: 'pm-1' }, d)).error, /expired/);
  assert.equal(d.created.length, 0);
});

test('Reject marks the draft rejected with an event; it can no longer be created', async () => {
  const d = deps();
  const { draftId } = await storeDraft({ by: 'pm-1', draft: withNumber, request: 'r' }, d);
  assert.match((await rejectDraft({ draftId, accountId: 'pm-2' }, d)).error, /only the person who drafted it/);
  assert.equal((await rejectDraft({ draftId, accountId: 'pm-1' }, d)).ok, true);
  assert.ok(d.events.some((e) => e.event === 'ticket.draft_rejected'));
  assert.match((await confirmDraft({ draftId, accountId: 'pm-1' }, d)).error, /rejected/);
  assert.equal(d.created.length, 0);
});

test('a failed create leaves the draft pending, so the person may try again', async () => {
  const d = deps();
  const { draftId } = await storeDraft({ by: 'pm-1', draft: withNumber, request: 'r' }, d);
  d.create = async () => ({ ok: false, error: 'Jira refused (HTTP 400)' });
  assert.equal((await confirmDraft({ draftId, accountId: 'pm-1' }, d)).ok, false);
  assert.equal((await listDrafts('pm-1', d)).length, 1);
});
