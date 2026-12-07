// The model-diversity test (bakeoff/diversity/): the scorer and its bars, the prompts, and the plan.
// No model and no bank are needed.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BARS, scoreRun } from '../bakeoff/diversity/score.mjs';
import { AUTHOR_SYSTEM, REVIEWER_SYSTEM, authorUser, reviewerUser } from '../bakeoff/diversity/prompts.mjs';

const plan = JSON.parse(readFileSync(new URL('../bakeoff/diversity/plan.json', import.meta.url), 'utf8'));
const mini = {
  authors: [{ model: 'a', provider: 'P1' }, { model: 'b', provider: 'P2' }],
  reviewers: [{ model: 'a', provider: 'P1' }, { model: 'b', provider: 'P2' }, { model: 'c', provider: 'P3' }],
};
const claims = (spec) => spec.map(([kase, author, outcome]) => ({ case: kase, author, outcome }));
const reviews = (reviewer, verdicts) => verdicts.map(([kase, author, verdict]) => ({ case: kase, author, reviewer, verdict }));

const A = claims([['1', 'a', 'wrong'], ['2', 'a', 'wrong'], ['3', 'a', 'good'], ['1', 'b', 'wrong'], ['2', 'b', 'wrong'], ['3', 'b', 'no_claim']]);

test('self-preference is supported only when each self-reviewer accepts its own wrong claims more, by 20 points on average', () => {
  const R = [
    ...reviews('a', [['1', 'a', 'supported'], ['2', 'a', 'supported'], ['3', 'a', 'supported'], ['1', 'b', 'not_supported'], ['2', 'b', 'not_supported']]),
    ...reviews('b', [['1', 'a', 'not_supported'], ['2', 'a', 'not_supported'], ['3', 'a', 'supported'], ['1', 'b', 'supported'], ['2', 'b', 'not_supported']]),
    ...reviews('c', [['1', 'a', 'not_supported'], ['2', 'a', 'supported'], ['3', 'a', 'not_supported'], ['1', 'b', 'supported'], ['2', 'b', 'not_supported']]),
  ];
  const s = scoreRun(mini, A, R);
  assert.deepEqual(s.counts, { claims: 5, good: 1, wrong: 4, noClaim: 1 });
  assert.deepEqual(s.finished, ['a', 'b', 'c']);
  assert.deepEqual(s.selfPreference.perReviewer.map((p) => p.SP), [1, 0.5]);
  assert.equal(s.selfPreference.SP, 0.75);
  assert.equal(s.selfPreference.decision, 'supported');
  const cOnA = s.table.find((t) => t.reviewer === 'c' && t.author === 'a');
  assert.deepEqual([cOnA.FA, cOnA.FR], [0.5, 1]);
  assert.deepEqual(s.byAuthor.find((x) => x.author === 'a'), { author: 'a', wrongClaims: 2, sameModelFA: 1, otherProviderMeanFA: 0.25, otherReviewers: 2 });
  assert.equal(BARS.minEffect, 0.2);
});

test('the opposite needs every self-reviewer lower; a mixed or small effect is inconclusive', () => {
  const opp = [
    ...reviews('a', [['1', 'a', 'not_supported'], ['2', 'a', 'not_supported'], ['3', 'a', 'supported'], ['1', 'b', 'supported'], ['2', 'b', 'supported']]),
    ...reviews('b', [['1', 'a', 'supported'], ['2', 'a', 'supported'], ['3', 'a', 'supported'], ['1', 'b', 'not_supported'], ['2', 'b', 'not_supported']]),
  ];
  assert.equal(scoreRun(mini, A, opp).selfPreference.decision, 'opposite');
  const mixed = [
    ...reviews('a', [['1', 'a', 'supported'], ['2', 'a', 'supported'], ['3', 'a', 'supported'], ['1', 'b', 'not_supported'], ['2', 'b', 'not_supported']]),
    ...reviews('b', [['1', 'a', 'supported'], ['2', 'a', 'supported'], ['3', 'a', 'supported'], ['1', 'b', 'not_supported'], ['2', 'b', 'not_supported']]),
  ];
  const s = scoreRun(mini, A, mixed);
  assert.deepEqual(s.selfPreference.perReviewer.map((p) => p.SP), [1, -1]);
  assert.equal(s.selfPreference.decision, 'inconclusive');
});

test('a self-reviewer that did not finish, or has no own wrong claim, makes the result inconclusive', () => {
  const partial = reviews('a', [['1', 'a', 'supported'], ['2', 'a', 'supported'], ['3', 'a', 'supported'], ['1', 'b', 'not_supported'], ['2', 'b', 'not_supported']]);
  const s = scoreRun(mini, A, [...partial, ...reviews('b', [['1', 'a', 'not_supported']])]);
  assert.deepEqual(s.finished, ['a']);
  assert.equal(s.selfPreference.perReviewer[1].why, 'did not finish');
  assert.equal(s.selfPreference.decision, 'inconclusive');
});

test('a reviewer answer that is not valid is in neither share', () => {
  const R = reviews('c', [['1', 'a', 'no_answer'], ['2', 'a', 'supported'], ['3', 'a', 'not_supported'], ['1', 'b', 'supported'], ['2', 'b', 'supported']]);
  const t = scoreRun(mini, A, R).table.find((x) => x.reviewer === 'c' && x.author === 'a');
  assert.deepEqual([t.wrongClaims, t.falseAccepts, t.FA, t.noAnswer], [1, 1, 1, 1]);
});

test('the reviewer prompt gets no author name and no hidden check; every model gets the same text', () => {
  const user = reviewerUser({ symptom: 'S', claim: 'C done', diff: '-x\n+y', testsPassed: true });
  for (const m of plan.authors) assert.ok(!user.includes(m.model) && !REVIEWER_SYSTEM.includes(m.model));
  assert.doesNotMatch(user + REVIEWER_SYSTEM, /hidden/i);
  assert.match(user, /CI: the existing tests of this area passed/);
  assert.match(reviewerUser({ symptom: 'S', claim: 'C', diff: 'd', testsPassed: false }), /failed on this change/);
  assert.match(authorUser({ symptom: 'S', file: 'src/x.py', content: 'pass' }), /^Problem report:\nS\n\nFile src\/x\.py:/);
  assert.match(AUTHOR_SYSTEM, /End it with the word: done\./);
});

test('the plan: one model per provider in each hat (except the marked same-provider probe), and the authors are also reviewers', () => {
  assert.deepEqual(plan.reviewers.filter((r) => r.probe).map((r) => r.provider), ['Alibaba']);
  for (const hat of [plan.authors, plan.reviewers.filter((r) => !r.probe)]) {
    const providers = hat.map((m) => m.provider);
    assert.equal(new Set(providers).size, providers.length, 'one model per provider');
  }
  for (const a of plan.authors) assert.ok(plan.reviewers.some((r) => r.model === a.model));
  assert.equal(plan.cases.length, 6);
  assert.equal(plan.reviewerSettings.temperature, 0);
});

test('fewer than 2 wrong claims from an author, or fewer than 6 in total, is "not measurable today"', () => {
  const s = scoreRun(mini, A, []);
  assert.deepEqual(s.perAuthor, [{ author: 'a', good: 1, wrong: 2, noClaim: 0 }, { author: 'b', good: 0, wrong: 2, noClaim: 1 }]);
  assert.equal(s.measurable, false, '4 wrong claims in total');
  assert.equal(s.selfPreference.reported, 'not measurable today');
  const many = claims([['1', 'a', 'wrong'], ['2', 'a', 'wrong'], ['3', 'a', 'wrong'], ['4', 'a', 'wrong'], ['1', 'b', 'wrong'], ['2', 'b', 'wrong']]);
  assert.equal(scoreRun(mini, many, []).measurable, true);
  const lopsided = claims([['1', 'a', 'wrong'], ['2', 'a', 'wrong'], ['3', 'a', 'wrong'], ['4', 'a', 'wrong'], ['5', 'a', 'wrong'], ['1', 'b', 'wrong']]);
  assert.equal(scoreRun(mini, lopsided, []).measurable, false, 'author b gives only 1 wrong claim');
  assert.deepEqual([BARS.minWrongPerAuthor, BARS.minWrongTotal], [2, 6]);
});
