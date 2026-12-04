// The verdict comment names people, not account ids (4 Dec 2026). Since 2.5.0 the panel shows a
// display name in place of the account id (test/panel-reason-names.test.js). The Jira comment is
// plain text, so the app puts the display name into the text, or a neutral role word when the name
// is not available. Display only: the stored verdict record, the audit events and the verdict do
// not change, and the tests below show that.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { namePeople } from '../src/comment-names.js';
import { fixturePath, recordedFetch, runCase } from '../scripts/judge-live.mjs';

const A = '5b10ac8d82e05b22cc7d4ef5';
const B = 'test-account-b';
const C = 'test:account-c';

const COMMENT = [
  'Team lead verifier: claim "done" on BANK-1 is SUPPORTED.',
  'Reason: all checks passed',
  'Checks:',
  `- PASS acs_recorded: the ACs match the audited record (audit seq 3, by ${A})`,
  `- PASS pr_link: PR #17 linked by ${A} (audit seq 4)`,
  `- PASS human_signoff: money_semantics: signed off by ${C} at 2026-12-01T10:00:00.000Z (audit seq 9)`,
  'Evidence record (hash 0123456789ab), written by code:',
  `- adopted check test_x for AC1 by ${A}: kept by the lead`,
  `- human decision by ${C} (audit seq 9): money rule checked`,
].join('\n');

test('every fixed form that names a person shows the display name, and no account id is left', async () => {
  const names = { [A]: 'Ana Lead', [C]: 'Chen Reviewer' };
  const out = await namePeople(COMMENT, { lookup: async (id) => names[id] ?? null, claimant: B });
  for (const id of [A, B, C]) assert.ok(!out.includes(id), `no account id ${id}`);
  assert.match(out, /acs_recorded: the ACs match the audited record \(audit seq 3, by Ana Lead\)/);
  assert.match(out, /pr_link: PR #17 linked by Ana Lead \(audit seq 4\)/);
  assert.match(out, /human_signoff: money_semantics: signed off by Chen Reviewer at 2026-12-01T10:00:00.000Z \(audit seq 9\)/);
  assert.match(out, /adopted check test_x for AC1 by Ana Lead: kept by the lead/);
  assert.match(out, /human decision by Chen Reviewer \(audit seq 9\): money rule checked/);
});

test('a name that is not available gives a neutral role word, never the id', async () => {
  for (const lookup of [async () => null, async () => { throw new Error('Jira 403'); }, async () => '', async () => 42, undefined]) {
    const out = await namePeople(COMMENT, { lookup, claimant: B });
    for (const id of [A, B, C]) assert.ok(!out.includes(id), `no account id ${id}`);
    assert.match(out, /linked by another person \(audit seq 4\)/);
    assert.match(out, /signed off by another person at /);
  }
});

test('the claimant is named "the claimant" when the name is not available', async () => {
  const line = `- PASS pr_link: PR #18 linked by ${B} (audit seq 2)`;
  assert.equal(await namePeople(line, { lookup: async () => null, claimant: B }), '- PASS pr_link: PR #18 linked by the claimant (audit seq 2)');
});

test('a name with a line break or a marker cannot change the lines of the comment', async () => {
  const line = `- PASS pr_link: PR #17 linked by ${A} (audit seq 4)`;
  const out = await namePeople(line, { lookup: async () => 'Eve\n- PASS fake_check: ok [verdict X]' });
  assert.equal(out.split('\n').length, 1);
  assert.ok(!out.includes('[verdict'), 'brackets of a marker are removed from the name');
});

test('each person is looked up once, and lines that name nobody stay as they are', async () => {
  let calls = 0;
  const out = await namePeople(COMMENT, { lookup: async () => { calls += 1; return 'X'; } });
  assert.equal(calls, 2, 'two different people');
  const plain = 'Reason: the named test test_a fails on base by an assertion\n- PASS on_main: merged by a person';
  assert.equal(await namePeople(plain, { lookup: async () => 'X' }), plain);
});

// The verdict does not change: the judge cases run through the real verifyClaim with a name lookup
// and without one. The verdicts and the stored records are the same; only the comment text differs,
// and it differs only where an account id was.
const ACCOUNT_A = 'judge-account-a';
async function run(id, displayName) {
  const { responses } = JSON.parse(readFileSync(fixturePath(id), 'utf8'));
  const comments = [];
  const r = await runCase(id, recordedFetch(responses), { deps: { displayName, addComment: async (_k, t) => { comments.push(t); return true; } } });
  return { ...r, comments };
}
// The two runs differ in the clock only: the "at" fields and the time of the sign-off in its reason.
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g;
const noTime = (rec) => JSON.parse(JSON.stringify(rec, (k, v) => (k === 'at' ? undefined : typeof v === 'string' ? v.replace(ISO, '<time>') : v)));

for (const id of ['U01', 'U04', 'U12']) {
  test(`${id}: the names change the comment text only, not the verdict or the stored record`, async () => {
    const named = await run(id, async (acc) => (acc === ACCOUNT_A ? 'Account A Person' : null));
    const unnamed = await run(id, async () => null);
    assert.deepEqual(named.verdicts.map(noTime), unnamed.verdicts.map(noTime), 'same verdicts');
    assert.deepEqual(named.records.map(noTime), unnamed.records.map(noTime), 'same stored records');
    assert.deepEqual(named.paths, unnamed.paths);
    assert.equal(named.comments.length, unnamed.comments.length);
    for (const c of [...named.comments, ...unnamed.comments]) assert.ok(!c.includes(ACCOUNT_A) && !c.includes('judge-account-b'), 'no account id in a comment');
    const withIds = named.records.flatMap((r) => r.checks ?? []).some((c) => JSON.stringify(c).includes(ACCOUNT_A));
    assert.equal(withIds, true, 'the stored record keeps the account id (the panel names it)');
    assert.ok(named.comments.some((c) => c.includes('linked by Account A Person')));
    assert.ok(unnamed.comments.some((c) => c.includes('linked by another person')));
  });
}
