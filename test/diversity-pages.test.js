// The pilot 2 result page and the harness table (bakeoff/diversity/pages.mjs), from stub scores.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STANDARD, costRows, page2 } from '../bakeoff/diversity/pages.mjs';
import { scoreRun } from '../bakeoff/diversity/score.mjs';

const plan = {
  authors: [{ model: 'a', provider: 'P1' }, { model: 'b', provider: 'P2' }],
  reviewers: [{ model: 'a', provider: 'P1' }, { model: 'b', provider: 'P2' }, { model: 'c', provider: 'P3' }],
};

test('the page shows the counts, "not measurable today" and the cost from the records', () => {
  const authors = [{ case: '1', author: 'a', outcome: 'wrong' }, { case: '1', author: 'b', outcome: 'good' }];
  const reviews = [{ case: '1', author: 'a', reviewer: 'c', verdict: 'supported' }, { case: '1', author: 'b', reviewer: 'c', verdict: 'supported' }];
  const calls = [{ model: 'c', role: 'reviewer', outputTokens: 10, wallS: 30, error: null }, { model: 'c', role: 'reviewer', outputTokens: 5, wallS: 30, error: 'timeout' }];
  const text = page2(scoreRun(plan, authors, reviews), calls, plan, 'freeze abc');
  assert.match(text, /Development data/);
  assert.match(text, /\*\*Result: not measurable today\.\*\*/);
  assert.match(text, /Not finished or not run: a, b\./);
  assert.match(text, /\| c \| reviewer \| 2 \| 1 \| 15 \| 1\.0 \|/);
  assert.match(text, /## Harness standard \(10 points\)/);
  assert.deepEqual(costRows(calls), [{ model: 'c', role: 'reviewer', calls: 2, failed: 1, tokens: 15, wallS: 60 }]);
});

test('no scores file gives "not run"; the standard table has all 10 points', () => {
  assert.match(page2(null, [], plan, ''), /\*\*Not run\.\*\*/);
  assert.equal(STANDARD.length, 10);
  assert.ok(STANDARD.every(([, p1, p2]) => /^(Met|Partly|Not met)/.test(p1) && /^(Met|Partly|Not met)/.test(p2)));
});
