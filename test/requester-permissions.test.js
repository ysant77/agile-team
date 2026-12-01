// Requester permissions (outside review of 1 Dec, item C03). The panel action getFindingAction
// (src/finding-view.js) and the monitor page (monitorForViewer, src/monitor.js) answer the person
// that Jira names. These tests take each kind of requester in turn: the owner of the finding, a
// permitted viewer, an unrelated user, a call with no context, a person whose permission was
// removed after the finding, and a work item outside the person's scope. In each case, no data of
// a work item that the person cannot browse comes back.
//
// The resolvers pass context.accountId and a browse check made as the user (src/resolvers.js). Here
// the browse check is a table, which a test can change between two calls.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextEvent } from '../src/audit.js';
import { FINDING_NOT_FOUND, getFindingAction } from '../src/finding-view.js';
import { monitorForViewer } from '../src/monitor.js';

const NOT_FOUND = { ok: false, error: FINDING_NOT_FOUND };
const ID_A = 'F-0123456789ab-89abcdef';
const ID_B = 'F-ba9876543210-fedcba98';

const finding = (findingId, by, secret) => ({
  findingId, investigationId: 'INV-0123456789ab', symptom: `symptom ${secret}`, repo: 'o/demo', commit: 'c'.repeat(40),
  by, status: 'unconfirmed', kind: 'defect', hypothesis: `hypothesis ${secret}`,
  citations: [{ file: 'docs/rules.md', line: 3 }], reproducer: null, severity: null, priority: null,
  openQuestions: [], at: '2026-11-23T10:00:00.000Z',
});

function storeOf(entries) {
  const m = new Map(entries);
  return { map: m, get: async (k) => structuredClone(m.get(k)), set: async (k, v) => { m.set(k, structuredClone(v)); } };
}

// Finding A is by the owner and linked to PA-1. Finding B is by another investigator and linked to
// PB-1 (another project).
const store = () => storeOf([
  [`finding:${ID_A}`, finding(ID_A, 'owner', 'SECRET-A')],
  [`finding-links:${ID_A}`, ['PA-1']],
  [`finding:${ID_B}`, finding(ID_B, 'investigator-b', 'SECRET-B')],
  [`finding-links:${ID_B}`, ['PB-1']],
]);

// The work items each person can browse. A test changes it to remove a permission.
function browse(table) {
  const asked = [];
  const canBrowse = async (key) => { asked.push(key); return (table[key] ?? []).includes(browse.who); };
  return { canBrowse, asked };
}
async function findingAs(s, accountId, findingId, table) {
  browse.who = accountId;
  const b = browse(table);
  const r = await getFindingAction({ findingId }, { store: s, accountId, canBrowse: b.canBrowse });
  return { r, asked: b.asked };
}
const SCOPE = { 'PA-1': ['owner', 'viewer'], 'PB-1': ['investigator-b', 'other-team'] };
const leaks = (value, ...words) => words.filter((w) => JSON.stringify(value ?? null).includes(w));

test('finding, owner: the investigator reads the finding, with no browse check', async () => {
  const { r, asked } = await findingAs(store(), 'owner', ID_A, {});
  assert.equal(r.ok, true);
  assert.equal(r.view.findingId, ID_A);
  assert.deepEqual(asked, [], 'the owner needs no work item permission');
});

test('finding, permitted viewer: a person who can browse the linked work item reads it', async () => {
  const { r, asked } = await findingAs(store(), 'viewer', ID_A, SCOPE);
  assert.equal(r.ok, true);
  assert.deepEqual(asked, ['PA-1'], 'only the linked work item of this finding is checked');
  assert.deepEqual(leaks(r, 'SECRET-B', 'PB-1'), [], 'nothing of the other finding or work item');
});

test('finding, unrelated user: the not-found text, the same as for an id that does not exist', async () => {
  const s = store();
  for (const who of ['unrelated', 'other-team']) {
    const { r } = await findingAs(s, who, ID_A, SCOPE);
    assert.deepEqual(r, NOT_FOUND, who);
  }
  assert.deepEqual((await findingAs(s, 'unrelated', 'F-000000000000-00000000', SCOPE)).r, NOT_FOUND);
});

test('finding, missing context: no account id gives the not-found text and asks Jira nothing', async () => {
  const s = store();
  for (const accountId of [undefined, null, '', 0, {}, ['owner']]) {
    const { r, asked } = await findingAs(s, accountId, ID_A, SCOPE);
    assert.deepEqual(r, NOT_FOUND, JSON.stringify(accountId));
    assert.deepEqual(asked, []);
  }
  for (const payload of [undefined, null, {}, { findingId: 7 }]) {
    assert.deepEqual(await getFindingAction(payload, { store: s, accountId: 'owner', canBrowse: async () => true }), NOT_FOUND);
  }
});

test('finding, permission removed after the finding: the next read is refused (nothing is cached)', async () => {
  const s = store();
  const table = { 'PA-1': ['owner', 'viewer'] };
  assert.equal((await findingAs(s, 'viewer', ID_A, table)).r.ok, true, 'before the removal');
  table['PA-1'] = ['owner'];
  assert.deepEqual((await findingAs(s, 'viewer', ID_A, table)).r, NOT_FOUND, 'after the removal');
  assert.equal((await findingAs(s, 'owner', ID_A, table)).r.ok, true, 'the owner still reads it');
});

test('finding, work item outside the scope: a viewer of project A cannot read a finding linked to project B', async () => {
  const s = store();
  const { r, asked } = await findingAs(s, 'viewer', ID_B, SCOPE);
  assert.deepEqual(r, NOT_FOUND);
  assert.deepEqual(asked, ['PB-1'], 'only the link of the asked finding is checked');
  assert.deepEqual(leaks(r, 'SECRET-B', 'PB-1', 'investigator-b'), []);
});

test('finding, a malformed key in the link record is never sent to Jira and opens nothing', async () => {
  const s = store();
  s.map.set(`finding-links:${ID_B}`, ['pb-1', 'PB-1/../PA-1', 'PA-1 OR 1=1', '']);
  const { r, asked } = await findingAs(s, 'viewer', ID_B, { ...SCOPE, 'pb-1': ['viewer'] });
  assert.deepEqual(r, NOT_FOUND);
  assert.deepEqual(asked, []);
});

test('finding, a browse check that fails gives no data of the finding', async () => {
  const s = store();
  const r = await getFindingAction({ findingId: ID_A }, { store: s, accountId: 'viewer', canBrowse: async () => { throw new Error('Jira HTTP 500'); } })
    .catch((error) => ({ thrown: error.message }));
  assert.notEqual(r.ok, true);
  assert.deepEqual(leaks(r, 'SECRET-A', 'owner', 'PA-1'), []);
});

// The monitor page. The chain holds events of two projects; the viewer sees only what Jira lets
// them browse.
function chain(items) {
  let prev = null;
  return items.map(([event, data]) => {
    prev = nextEvent(prev, { actor: 'team-lead-verifier', event, data, at: '2026-11-30T00:00:00Z' });
    return prev;
  });
}
const events = chain([
  ['verdict', { issueKey: 'PA-1', type: 'done', result: 'supported', twin: 'Raj', origin: 'scripted', skill: 'ledger', claimant: 'acc-a' }],
  ['verdict', { issueKey: 'PB-1', type: 'done', result: 'contradicted', twin: 'Mia', origin: 'scripted', skill: 'secret-skill', claimant: 'acc-hidden' }],
  ['decision', { issueKey: 'PA-1', side: 'PR5', by: 'acc-a' }],
  ['decision', { issueKey: 'PB-1', side: 'PR9', by: 'acc-hidden' }],
  ['human_signoff', { issueKey: 'PB-1', by: 'acc-hidden', mergeSha: 'f'.repeat(40) }],
  ['pr_link', { issueKey: 'PB-1', prNumber: 9, by: 'acc-hidden', reason: 'hidden reason' }],
]);
async function monitorAs(who, table) {
  const asked = [];
  const m = await monitorForViewer(events, async (key) => { asked.push(key); return (table[key] ?? []).includes(who); });
  return { m, asked };
}
const keysOf = (m) => [...m.tickets.map((t) => t.issueKey), ...m.decisions.map((d) => d.issueKey)];
const HIDDEN = ['PB-1', 'acc-hidden', 'hidden reason', 'PR9'];

test('monitor, owner and permitted viewer: only the work items they can browse', async () => {
  for (const who of ['owner', 'viewer']) {
    const { m, asked } = await monitorAs(who, SCOPE);
    assert.deepEqual([...new Set(keysOf(m))], ['PA-1'], who);
    assert.deepEqual(asked.sort(), ['PA-1', 'PB-1'], 'one check per work item that has a row');
    assert.deepEqual(leaks({ tickets: m.tickets, decisions: m.decisions }, ...HIDDEN), [], who);
    assert.equal(m.chain.ok, true, 'the chain is still checked over all events');
    assert.equal(m.chain.length, events.length);
  }
});

test('monitor, unrelated user: no work items, and no key or account id of any work item', async () => {
  const { m } = await monitorAs('unrelated', SCOPE);
  assert.deepEqual(m.tickets, []);
  assert.deepEqual(m.decisions, []);
  assert.deepEqual(leaks(m, 'PA-1', 'PB-1', 'acc-a', 'acc-hidden', 'hidden reason'), []);
});

test('monitor, missing context: a browse check that gives no clear yes hides the work item', async () => {
  for (const answer of [undefined, null, 'true', 1, { ok: true }]) {
    const m = await monitorForViewer(events, async () => answer);
    assert.deepEqual(keysOf(m), [], JSON.stringify(answer));
  }
  const m = await monitorForViewer(events, async () => { throw new Error('no context'); });
  assert.deepEqual(keysOf(m), []);
});

test('monitor, permission removed: the next read leaves the work item out', async () => {
  const table = { 'PA-1': ['viewer'], 'PB-1': ['viewer'] };
  assert.deepEqual([...new Set(keysOf((await monitorAs('viewer', table)).m))].sort(), ['PA-1', 'PB-1']);
  table['PB-1'] = [];
  const { m } = await monitorAs('viewer', table);
  assert.deepEqual([...new Set(keysOf(m))], ['PA-1']);
  assert.deepEqual(leaks({ tickets: m.tickets, decisions: m.decisions }, ...HIDDEN), []);
});

test('monitor, work item outside the scope: the totals per twin and skill hold no key or account id', async () => {
  const { m } = await monitorAs('viewer', SCOPE);
  assert.deepEqual(leaks(m.posteriors, 'PA-1', 'PB-1', 'acc-a', 'acc-hidden'), []);
  // A broken chain on a hidden event names the sequence number only.
  const broken = structuredClone(events);
  broken[3].data.side = 'PR10';
  const b = await monitorForViewer(broken, async (key) => key === 'PA-1');
  assert.equal(b.chain.ok, false);
  assert.deepEqual(leaks(b.chain, ...HIDDEN, 'PR10'), []);
});
