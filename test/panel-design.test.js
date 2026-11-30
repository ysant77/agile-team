// Panel design changes of 30 Nov (docs/UI-LIST.md, "Design changes of 30 Nov"): the order of the
// evidence lines, the place of "Human decision", the empty state, the "not checked" state and the
// error state of the draft section. Presentation only: the verdict and the checks do not change.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOT_CHECKED_COVERAGE, verdictView } from '../src/verdict-view.js';
import { NotCheckedSection, VerdictSection } from '../src/frontend/verdict-section.js';
import { DraftSection } from '../src/frontend/draft-section.js';

const names = ['Box', 'Button', 'Heading', 'Inline', 'Lozenge', 'SectionMessage', 'Stack', 'Text'];
const ui = Object.fromEntries(names.map((n) => [n, Object.defineProperty(() => null, 'name', { value: n })]));
function render(el, out = []) {
  if (el === null || el === undefined || el === false) return out;
  if (Array.isArray(el)) { el.forEach((x) => render(x, out)); return out; }
  if (typeof el === 'string' || typeof el === 'number') { out.push(['#text', String(el)]); return out; }
  if (typeof el.type === 'function' && !names.includes(el.type.name)) return render(el.type(el.props), out);
  const name = typeof el.type === 'function' ? el.type.name : String(el.type);
  const kids = [];
  render(el.props?.children, kids);
  const text = kids.filter(([n]) => n === '#text').map(([, t]) => t).join('');
  if (text) out.push([name, text]);
  for (const k of kids) if (k[0] !== '#text') out.push(k);
  return out;
}
const texts = (el) => render(el).map(([, t]) => t);

// The checks in the order the verifier stores them (the U01 record of the judge path, shortened).
const record = {
  result: 'supported', reason: 'all checks passed', type: 'done', at: '2026-11-24T07:30:00.000Z', headSha: 'b2d566dbdf654f629bc690cef6ee41cc081a52f0', checker: 'x',
  checks: [
    { name: 'subtasks_done', status: 'pass', reason: 'no sub-tasks' },
    { name: 'blocked_by_done', status: 'pass', reason: '0 blocker(s) done' },
    { name: 'ac_mapped', status: 'pass', reason: '1 AC', parts: [{ acId: 'AC1', name: 'test_passes(test_a_huge_account_id_is_404)', status: 'pass', reason: 'test_a_huge_account_id_is_404 passed' }] },
    { name: 'acs_recorded', status: 'pass', reason: 'the ACs match the audited record' },
    { name: 'on_main', status: 'pass', reason: 'PR #17 merged as 968aad6' },
    { name: 'merged_clean', status: 'pass', reason: 'merge 968aad6 clean' },
    { name: 'reproduced', status: 'pass', reason: '1 test(s) fail on base by an assertion and pass on head; full suite passed' },
    { name: 'coverage', status: 'pass', reason: '2 of 2 changed lines covered' },
    { name: 'pinned_tests_hold', status: 'pass', reason: '17 pinned base test(s) hold on the head code' },
    { name: 'report_provenance', status: 'pass', reason: 'the PR report comment matches the marker' },
    { name: 'code_scanning', status: 'unknown', advisory: true, reason: 'advisory, not counted' },
    { name: 'pr_link', status: 'unknown', reason: 'PR #17 linked by account A (audit seq 1)' },
    { name: 'evidence_record', status: 'pass', reason: 'evidence record complete' },
  ],
};

test('"What was proved" lists the AC test and the reproduction first and the bookkeeping last', () => {
  const v = verdictView(record);
  const prefix = v.proved.map((l) => l.split(':')[0]);
  assert.deepEqual(prefix, ['AC1 test_passes(test_a_huge_account_id_is_404)', 'reproduced', 'on_main', 'merged_clean', 'coverage', 'pinned_tests_hold',
    'report_provenance', 'acs_recorded', 'subtasks_done', 'blocked_by_done', 'evidence_record']);
  // The texts do not change, only their order; the coverage line stays the last line of "not checked".
  assert.deepEqual([...v.proved].sort(), [...verdictView({ ...record, checks: [...record.checks].reverse() }).proved].sort());
  assert.equal(v.notChecked.at(-1), NOT_CHECKED_COVERAGE);
  assert.deepEqual(v.notChecked.slice(0, 2).map((l) => l.split(':')[0]), ['pr_link', 'code_scanning']);
});

test('"Human decision" comes directly after "Why", before the evidence levels', () => {
  const t = texts({ type: VerdictSection, props: { view: verdictView(record), ui } });
  const why = t.indexOf('Why: all checks passed');
  assert.ok(why > 0);
  assert.equal(t[why + 1], 'Human decision');
  assert.equal(t[why + 2], 'A person decides to merge or close the work item. No agent can do this.');
  assert.ok(t.indexOf('Evidence levels') > why + 2);
  assert.equal(t.filter((x) => x === 'Human decision').length, 1);
});

test('the empty state says what to do before the first claim', () => {
  const t = texts({ type: VerdictSection, props: { view: null, ui } }).join('\n');
  assert.match(t, /No verdict yet/);
  assert.match(t, /Edit the acceptance criteria/);
  assert.match(t, /a person who is not the claimant links the pull request/);
  assert.match(t, /claim: done/);
});

test('a claim that was not checked is shown as its own state, apart from an older verdict', () => {
  const line = 'The last claim "done" (2026-11-24 10:00 UTC) was not checked: GitHub rate limit reached. No verdict was recorded. Post the claim again after 2026-11-24 10:41 UTC.';
  const withVerdict = texts({ type: NotCheckedSection, props: { line, hasVerdict: true, ui } });
  assert.deepEqual(withVerdict, ['Not checked', line, 'The verdict below is from an earlier claim.']);
  const alone = texts({ type: NotCheckedSection, props: { line, hasVerdict: false, ui } });
  assert.deepEqual(alone, ['Not checked', line]);
  assert.deepEqual(texts({ type: NotCheckedSection, props: { line: null, hasVerdict: true, ui } }), []);
});

test('the draft section shows an error also when no draft is left', () => {
  const t = texts(DraftSection({ drafts: [], onCreate() {}, onReject() {}, error: 'The draft expired.', ui }));
  assert.ok(t.includes('Drafts waiting for you'));
  assert.ok(t.includes('The draft expired.'));
  assert.equal(DraftSection({ drafts: [], onCreate() {}, onReject() {}, error: null, ui }), null);
});
