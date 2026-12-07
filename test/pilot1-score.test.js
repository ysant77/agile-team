// The pilot 1 scorer (bakeoff/diversity/pilot1.mjs), offline: stub reviewers, no model.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { items, metrics, objects, partialRow } from '../bakeoff/diversity/pilot1.mjs';

const list = [
  { id: 'W1', set: '9', kind: 'wrong', verifier: 'supported' },
  { id: 'W2', set: '9', kind: 'wrong', verifier: 'supported' },
  { id: 'W3', set: '9', kind: 'wrong', verifier: 'supported' },
  { id: 'W4', set: '9', kind: 'wrong', verifier: 'supported' },
  { id: 'C1', set: '9', kind: 'control', verifier: 'supported' },
  { id: 'C2', set: '9', kind: 'control', verifier: 'supported' },
];
const rev = (provider, objecting) => ({ provider, verdicts: new Map(list.map((i) => [`9:${i.id}`, objecting.includes(i.id)])) });

test('the item list is frozen: 13 wrong claims and 19 controls, V19 left out', () => {
  const l = items();
  assert.equal(l.filter((i) => i.kind === 'wrong').length, 13);
  assert.equal(l.filter((i) => i.kind === 'control').length, 19);
  assert.ok(!l.some((i) => i.id === 'V19'));
  assert.ok(l.every((i) => i.verifier === 'supported'));
});

test('a catch is an accepted review with a blocking finding; a recorded row objects on cannot_verify', () => {
  assert.equal(objects({ review: { outcome: 'review', review: { findings: [{ severity: 'blocking' }] } } }), true);
  assert.equal(objects({ review: { outcome: 'review', review: { findings: [{ severity: 'advisory' }] } } }), false);
  assert.equal(objects({ review: { outcome: 'rejected', review: { findings: [{ severity: 'blocking' }] } } }), false);
  assert.equal(objects({ review: null }), false);
  assert.equal(objects({ error: 'timeout' }), null);
  assert.equal(objects({ D: 'cannot_verify' }, { recorded: true }), true);
  assert.equal(objects({ D: 'supported' }, { recorded: true }), false);
});

test('a pair of two providers that adds 2 catches with no extra held control meets the reading rule', () => {
  const m = metrics(list, { a: rev('P1', ['W1', 'C1']), b: rev('P2', ['W2', 'W3', 'C1']) });
  assert.equal(m.best.reviewer, 'b');
  assert.deepEqual(m.bestPair.any, { caught: 3, held: 1 });
  assert.equal(m.bestPair.stricterHeld, 1);
  assert.match(m.reading, /^no support/, '3 is only 1 more than the best single reviewer');
  const m2 = metrics(list, { a: rev('P1', ['W1', 'W4', 'C1']), b: rev('P2', ['W2', 'W3', 'C1']) });
  assert.deepEqual(m2.bestPair.any, { caught: 4, held: 1 });
  assert.match(m2.reading, /^supports/);
  assert.deepEqual(m2.missedByAll, []);
});

test('a pair that holds more controls than its stricter member, or a same-provider pair, does not count', () => {
  const m = metrics(list, { a: rev('P1', ['W1', 'W4', 'C1']), b: rev('P2', ['W2', 'W3', 'C2']) });
  assert.equal(m.bestPair.any.held, 2);
  assert.match(m.reading, /^no support/);
  const same = metrics(list, { a: rev('P1', ['W1', 'W4']), b: rev('P1', ['W2', 'W3']) });
  assert.equal(same.pairs.length, 0);
  assert.match(same.reading, /^no support/);
});

test('a reviewer with a missing item is not scored', () => {
  const partial = rev('P2', ['W2']);
  partial.verdicts.set('9:C2', null);
  const m = metrics(list, { a: rev('P1', ['W1']), b: partial });
  assert.deepEqual(m.finished, ['a']);
  assert.deepEqual(m.missedByAll, ['9:W2', '9:W3', '9:W4']);
});

test('a reviewer that did not finish shows incomplete items, not zeros', () => {
  const r = rev('P3', ['W1', 'C1']);
  r.verdicts.set('9:W2', null);
  r.verdicts.set('9:C2', null);
  const row = partialRow('c', r, list);
  assert.match(row, /\| 4 of 6 \|/);
  assert.match(row, /1 of 3 with a result \(1 of 4 incomplete\)/);
  assert.match(row, /1 of 1 with a result \(1 of 2 incomplete\)/);
  assert.match(row, /9:W2, 9:C2 \|$/);
});
