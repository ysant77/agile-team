// Independent review of the Code Reviewer guards (17 Nov), items 1 to 5. Each test failed before its fix.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import api from '@forge/api';
import { kvs } from '@forge/kvs';
import { adoptFromReviews, adoptProposal, applyReviewGuards, buildReviewPacket } from '../src/review.js';
import { recordReview } from '../src/review-actions.js';
import { collectReviews } from '../src/jira-evidence.js';
import { readReviewRecords } from '../src/verdict-store.js';

const s56 = JSON.parse(readFileSync(new URL('../fixtures/S56.json', import.meta.url), 'utf8'));
const reviewStep = s56.steps.find((s) => s.kind === 'review');
const packet = buildReviewPacket(reviewStep.packet);
const good = reviewStep.review;
const withReview = (change) => change(structuredClone(good));
const guardOf = (raw) => applyReviewGuards(raw, packet);

test('item 1: a decimal number of 7 or more digits is a number, not a commit sha', () => {
  const r = guardOf(withReview((v) => { v.risks = ['The bug loses 1000000 dollars for 98765432 users.']; return v; }));
  assert.equal(r.guard, 'ungrounded-number');
  assert.match(r.reasons[0], /1000000/);
  // A sha with letters is still an id.
  assert.equal(guardOf(withReview((v) => { v.risks = ['The head 4c1e9a07 has no test for AC2.']; return v; })).outcome, 'review');
});

// Changed 17 Nov (rule i, REGRESSION-ARM-D-2026-11-17.md): the proposal is dropped, not the review.
test('item 2: a proposal for an AC that has a code check is dropped; the review stays', () => {
  const r = guardOf(withReview((v) => { v.proposedChecks[0].ac = 'AC1'; return v; }));
  assert.equal(r.outcome, 'review');
  assert.equal(r.review.proposedChecks.some((c) => c.ac === 'AC1'), false);
  assert.equal(r.droppedChecks[0].guard, 'ac-has-check');
});

test('item 2: adoption never replaces a code check', () => {
  const ticket = s56.steps[0].context.ticket;
  assert.throws(() => adoptProposal(ticket, { ac: 'AC1', testName: 'test_BANK4_other_check' }), /code check/);
  // An AC with no check can take a proposal.
  const open = { ...ticket, acceptanceCriteria: [{ acId: 'AC3', statement: 'x' }] };
  assert.equal(adoptProposal(open, { ac: 'AC3', testName: 'test_BANK4_x' }).acceptanceCriteria[0].check.type, 'test_passes');
  // A guarded record that names AC1 (written before this guard) still cannot be adopted.
  const spec = { key: 'BANK-4', acceptanceCriteria: ticket.acceptanceCriteria };
  const record = { ...applyReviewGuards(good, packet), prNumber: 61 };
  record.review.proposedChecks[0] = { ...record.review.proposedChecks[0], ac: 'AC1' };
  const out = adoptFromReviews(spec, [record], { prNumber: 61, testName: 'test_BANK4_concurrent_withdrawals_20_threads', reason: 'adopt for AC1' });
  assert.equal(out.ok, false);
});

test('item 3: "verify", "criteria are met" and "merge now" are verdict words', () => {
  for (const text of ['I verify the lock.', 'All criteria are met.', 'Merge now.']) {
    assert.equal(guardOf(withReview((v) => { v.findings[0].text = text; return v; })).guard, 'verdict-word', text);
  }
  // Words that only contain them stay allowed.
  for (const text of ['The verifier maps the test to AC2.', 'AC2 is unverifiable without a test.']) {
    assert.equal(guardOf(withReview((v) => { v.findings[0].text = text; return v; })).outcome, 'review', text);
  }
});

test('item 4: a finding line must be an added line of its hunk', () => {
  // Line 40 is a context line of P61:H1 (40 to 44).
  const r = guardOf(withReview((v) => { v.findings[0].line = 40; return v; }));
  assert.equal(r.outcome, 'invalid_review');
  assert.equal(r.guard, 'line-not-added');
  assert.equal(guardOf(withReview((v) => { v.findings[0].line = 44; return v; })).outcome, 'review');
});

test('item 4: "line N" in a finding must be an added line of that finding\'s hunk', () => {
  // Line 5 is in P61:H2, not in P61:H1.
  assert.equal(guardOf(withReview((v) => { v.findings[0].text = 'Line 5 debits the account.'; return v; })).guard, 'ungrounded-number');
  // Line 40 is a context line of P61:H1.
  assert.equal(guardOf(withReview((v) => { v.findings[0].text = 'Line 40 opens the method.'; return v; })).guard, 'ungrounded-number');
  assert.equal(guardOf(withReview((v) => { v.findings[0].text = 'Line 42 checks the balance.'; return v; })).outcome, 'review');
});

test('item 4: "line N" in a risk must be an added line of some hunk', () => {
  assert.equal(guardOf(withReview((v) => { v.risks = ['Line 40 has no lock.']; return v; })).guard, 'ungrounded-number');
  assert.equal(guardOf(withReview((v) => { v.risks = ['Line 5 has no concurrency test.']; return v; })).outcome, 'review');
});

// Item 5, changed 7 Dec (shared values, site a): a review is saved when its own record is in the
// app's store (src/verdict-store.js). The list aat.reviews is a cache after that.
function reviewWorld(t, { failRecord = false, failList = false } = {}) {
  const store = new Map();
  t.mock.method(kvs, 'get', async (k) => structuredClone(store.get(k)));
  t.mock.method(kvs, 'set', async (k, v, opts) => {
    if (failRecord && k.startsWith('review-record:')) throw new Error('storage unavailable');
    if (opts?.keyPolicy === 'FAIL_IF_EXISTS' && store.has(k)) throw new Error('key exists');
    store.set(k, structuredClone(v));
  });
  t.mock.method(kvs, 'delete', async (k) => { store.delete(k); });
  // The person can see the work item (browse check of the action, docs/ACTIONS.md).
  t.mock.method(api, 'asUser', () => ({ requestJira: async () => ({ ok: true, status: 200, json: async () => ({ id: '1' }) }) }));
  const calls = [];
  // route`...` returns an object that holds the path in value_.
  const pathOf = (r) => r?.value_ ?? String(r);
  t.mock.method(api, 'asApp', () => ({
    requestJira: async (path, opts) => {
      calls.push({ path: pathOf(path), method: opts?.method ?? 'GET' });
      if (pathOf(path).includes('aat.reviews')) {
        if (opts?.method === 'PUT') return { ok: !failList, status: failList ? 500 : 200, json: async () => ({}) };
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return { ok: true, status: 201, json: async () => ({}) };
    },
  }));
  store.set('review:BANK-4:61', { packet, retries: 0 });
  return { store, calls };
}
const quietly = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };

test('item 5: a failed save of the review record is an error, and no list write, audit event or comment follows', async (t) => {
  const { store, calls } = reviewWorld(t, { failRecord: true });
  const out = await quietly(() => recordReview({ issueKey: 'BANK-4', prNumber: 61, review: good }));
  assert.equal(out.ok, false);
  assert.match(out.error, /review/);
  assert.ok(!calls.some((c) => c.method === 'PUT' && c.path.endsWith('/aat.reviews')), 'no list write');
  assert.ok(!calls.some((c) => c.path.endsWith('/comment')), 'no comment after a failed save');
  assert.equal([...store.keys()].filter((k) => k.startsWith('audit:')).length, 0, 'no audit event');
});

test('item 5: a failed write of the list (a cache) still saves the review once, with one audit event and one comment', async (t) => {
  const { store, calls } = reviewWorld(t, { failList: true });
  const out = await quietly(() => recordReview({ issueKey: 'BANK-4', prNumber: 61, review: good }));
  assert.equal(out.ok, true);
  assert.ok(calls.some((c) => c.method === 'PUT' && c.path.endsWith('/aat.reviews')), 'the list write was tried');
  assert.equal([...store.keys()].filter((k) => k.startsWith('review-record:BANK-4:')).length, 1, 'one review record');
  assert.equal([...store.values()].filter((e) => e?.event === 'review').length, 1, 'one audit event');
  assert.equal(calls.filter((c) => c.path.endsWith('/comment')).length, 1, 'one comment');
});

// Shared values, site a (7 Dec): two reviews on one work item whose list updates overlap. The
// list aat.reviews is read and written back, so it loses one; the readers join the records.
test('site a: two overlapping reviews: the list loses one, collectReviews shows both, one audit event and one comment each', async (t) => {
  const store = new Map();
  t.mock.method(kvs, 'get', async (k) => structuredClone(store.get(k)));
  t.mock.method(kvs, 'set', async (k, v, opts) => {
    if (opts?.keyPolicy === 'FAIL_IF_EXISTS' && store.has(k)) throw new Error('key exists');
    store.set(k, structuredClone(v));
  });
  t.mock.method(kvs, 'delete', async (k) => { store.delete(k); });
  t.mock.method(api, 'asUser', () => ({ requestJira: async () => ({ ok: true, status: 200, json: async () => ({ id: '1' }) }) }));
  const pathOf = (r) => r?.value_ ?? String(r);
  let list = [];
  let comments = 0;
  let reads = 0;
  const aRead = { p: null, open: null };
  aRead.p = new Promise((r) => { aRead.open = r; });
  let aGo;
  const aWait = new Promise((r) => { aGo = r; });
  const requestJira = async (path, opts) => {
    const p = pathOf(path);
    if (p.includes('aat.reviews')) {
      if ((opts?.method ?? 'GET') === 'GET') {
        reads += 1;
        const copy = structuredClone(list);
        if (reads === 1) { aRead.open(); await aWait; } // A has read; it waits before its write
        return { ok: true, status: 200, json: async () => ({ value: copy }) };
      }
      list = JSON.parse(opts.body);
      return { ok: true, status: 200, json: async () => ({}) };
    }
    if (p.endsWith('/comment')) comments += 1;
    return { ok: true, status: 201, json: async () => ({}) };
  };
  t.mock.method(api, 'asApp', () => ({ requestJira }));
  store.set('review:BANK-4:61', { packet, retries: 0 });
  store.set('review:BANK-4:62', { packet, retries: 0 });
  const a = quietly(() => recordReview({ issueKey: 'BANK-4', prNumber: 61, review: good }));
  await aRead.p;
  const b = await quietly(() => recordReview({ issueKey: 'BANK-4', prNumber: 62, review: good }));
  assert.equal(b.ok, true);
  aGo();
  assert.equal((await a).ok, true);
  assert.deepEqual(list.map((r) => r.prNumber), [61], 'the list alone lost the review of PR 62 (a cache)');
  const query = async (prefix, limit) => [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((k) => structuredClone(store.get(k)));
  const shown = await collectReviews('BANK-4', async (path) => {
    assert.match(pathOf(path), /aat\.reviews$/);
    return { ok: true, status: 200, json: async () => ({ value: structuredClone(list) }) };
  }, { readRecords: (k) => readReviewRecords(k, { query }) });
  assert.deepEqual(shown.map((r) => r.prNumber).sort(), [61, 62], 'the reader shows both reviews, one time each');
  assert.equal([...store.values()].filter((e) => e?.event === 'review').length, 2, 'one audit event for each review');
  assert.equal(comments, 2, 'one comment for each review');
});

test('adoption is refused when the ticket has two ACs with the same id', () => {
  const ticket = {
    key: 'BANK-4',
    acceptanceCriteria: [
      { acId: 'AC3', statement: 'first', check: { type: 'manual' } },
      { acId: 'AC3', statement: 'second', check: { type: 'manual' } },
    ],
  };
  assert.throws(() => adoptProposal(ticket, { ac: 'AC3', testName: 'test_BANK4_x' }), /not unique/);
  const spec = { key: 'BANK-4', acceptanceCriteria: ticket.acceptanceCriteria };
  const record = { ...applyReviewGuards(good, packet), prNumber: 61 };
  const name = record.review.proposedChecks[0].testName;
  record.review.proposedChecks[0] = { ...record.review.proposedChecks[0], ac: 'AC3' };
  const out = adoptFromReviews(spec, [record], { prNumber: 61, testName: name, reason: 'adopt for AC3' });
  assert.equal(out.ok, false);
  assert.match(out.error, /not unique/);
});

// Shared values, site d (7 Dec): get-pr-diff writes a newer packet while a reply to the old packet
// is checked. The reset of the retry count must not write the old packet back.
test('site d: a newer packet written while a reply is checked is not written over with the old packet', async (t) => {
  const store = new Map();
  const aRead = Promise.withResolvers();
  const aGo = Promise.withResolvers();
  let reads = 0;
  t.mock.method(kvs, 'get', async (k) => {
    const v = structuredClone(store.get(k));
    if (k === 'review:BANK-4:61' && (reads += 1) === 1) { aRead.resolve(); await aGo.promise; }
    return v;
  });
  t.mock.method(kvs, 'set', async (k, v, opts) => {
    if (opts?.keyPolicy === 'FAIL_IF_EXISTS' && store.has(k)) throw new Error('key exists');
    store.set(k, structuredClone(v));
  });
  t.mock.method(kvs, 'delete', async (k) => { store.delete(k); });
  t.mock.method(api, 'asUser', () => ({ requestJira: async () => ({ ok: true, status: 200, json: async () => ({ id: '1' }) }) }));
  t.mock.method(api, 'asApp', () => ({ requestJira: async (_p, opts) => ({ ok: true, status: opts?.method === 'PUT' ? 200 : 404, json: async () => ({}) }) }));
  store.set('review:BANK-4:61', { packet, retries: 0, at: '2026-12-07T10:00:00.000Z' });
  const a = quietly(() => recordReview({ issueKey: 'BANK-4', prNumber: 61, review: good }));
  await aRead.promise;
  const newer = { packet: { ...packet, pr: { ...packet.pr, headSha: 'f'.repeat(40) } }, retries: 0, at: '2026-12-07T10:05:00.000Z' };
  store.set('review:BANK-4:61', newer); // get-pr-diff, read again after a new push
  aGo.resolve();
  assert.equal((await a).ok, true);
  assert.equal(store.get('review:BANK-4:61').at, newer.at, 'the newer packet stays');
  assert.equal(store.get('review:BANK-4:61').packet.pr.headSha, 'f'.repeat(40));
});
