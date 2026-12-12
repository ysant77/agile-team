// The verdict history: the list aat.verdicts (a cache) joined with the record of each claim in the
// app's store (src/verdict-store.js). Review of 12 Dec 2026, CG-03, a hypothesis: the merge order
// for one claim id with different times, a store read error that shows the list with no sign, and
// the cap of the list. Deterministic tests with a fake store query; no Forge, no Jira.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RECORDS_READ, mergeVerdicts, readVerdictRecords, recordKey, verdictsForReader } from '../src/verdict-store.js';

const t = (n) => new Date(Date.UTC(2026, 11, 1, 0, n)).toISOString();
const rec = (id, n, extra = {}) => ({ claimId: id, at: t(n), result: 'supported', checks: [{ name: 'c' }], ...extra });
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };

// A fake store query in key order, as a Forge KVS prefix query returns it (newest first by key).
function fakeQuery(records, issueKey = 'BANK-1') {
  const rows = records.map((r) => [recordKey(issueKey, r), r]).sort(([a], [b]) => (a < b ? -1 : 1));
  return async (prefix, limit) => rows.filter(([k]) => k.startsWith(prefix)).slice(0, limit).map(([, v]) => structuredClone(v));
}

test('the record of a claim that the list lost comes back, in time order, and only the newest keeps its checks', () => {
  const list = [rec('A', 1), rec('C', 3)].map(({ checks, ...r }, i, a) => (i === a.length - 1 ? { ...r, checks } : r));
  const out = mergeVerdicts(list, [rec('A', 1), rec('B', 2), rec('C', 3)]);
  assert.deepEqual(out.map((v) => v.claimId), ['A', 'B', 'C']);
  assert.deepEqual(out.map((v) => 'checks' in v), [false, false, true]);
});

test('a stale list (the newest claim is missing): the store record is shown as the newest, with its checks', () => {
  const out = mergeVerdicts([rec('A', 1)], [rec('A', 1), rec('B', 5)]);
  assert.deepEqual(out.map((v) => v.claimId), ['A', 'B']);
  assert.ok('checks' in out.at(-1) && !('checks' in out[0]));
});

test('one claim id with two times: the list entry wins over the store; of two store-only records the newest wins', () => {
  // Every delivery of one claim writes the same record (the time comes from the stored decision), so
  // two times for one claim id need a lost progress record. The rule below is what the code does.
  const inList = mergeVerdicts([rec('A', 1, { result: 'contradicted' })], [rec('A', 4, { result: 'supported' })]);
  assert.deepEqual(inList.map((v) => [v.claimId, v.at, v.result]), [['A', t(1), 'contradicted']]);
  const storeOnly = mergeVerdicts([rec('Z', 0)], [rec('A', 1, { result: 'contradicted' }), rec('A', 4, { result: 'supported' })]);
  assert.deepEqual(storeOnly.map((v) => [v.claimId, v.result]), [['Z', 'supported'], ['A', 'supported']]);
});

test('a claim id that is two times in the list keeps one entry, at its last place', () => {
  const out = mergeVerdicts([rec('A', 1), rec('B', 2), rec('A', 1)], []);
  assert.deepEqual(out.map((v) => v.claimId), ['B', 'A']);
});

test('a store read error gives the list alone: the reader works, and nothing marks the history as incomplete', async () => {
  const list = [rec('A', 1)];
  const out = await quiet(() => verdictsForReader('BANK-1', list, { readRecords: async () => { throw new Error('storage 500'); } }));
  assert.deepEqual(out, list);
  assert.ok(!Array.isArray(out) || !('partial' in out), 'no marker of a partial read (by design today)');
});

test('the cap: more records than the cap shows the newest 50, oldest first, and only the newest keeps checks', async () => {
  const many = Array.from({ length: 60 }, (_, i) => rec(`C${String(i).padStart(2, '0')}`, i));
  const read = await readVerdictRecords('BANK-1', { query: fakeQuery(many) });
  assert.equal(read.length, RECORDS_READ);
  assert.equal(read[0].claimId, 'C10', 'the 10 oldest are not read');
  assert.equal(read.at(-1).claimId, 'C59');
  // A list that lost all of them: the merge shows the same 50.
  const out = mergeVerdicts([], read);
  assert.equal(out.length, 50);
  assert.deepEqual([out[0].claimId, out.at(-1).claimId], ['C10', 'C59']);
  assert.equal(out.filter((v) => 'checks' in v).length, 1);
});

test('the cap with a full list and one record the list lost: the newest 50 by time are kept', () => {
  const list = Array.from({ length: 50 }, (_, i) => rec(`L${String(i).padStart(2, '0')}`, i * 2 + 10));
  const lostNew = mergeVerdicts(list, [rec('NEW', 500)]);
  assert.equal(lostNew.length, 50);
  assert.equal(lostNew.at(-1).claimId, 'NEW');
  assert.equal(lostNew[0].claimId, 'L01', 'the oldest list entry drops');
  const lostOld = mergeVerdicts(list, [rec('OLD', 1)]);
  assert.equal(lostOld.length, 50);
  assert.ok(!lostOld.some((v) => v.claimId === 'OLD'), 'a record older than the 50 shown is not shown');
});
