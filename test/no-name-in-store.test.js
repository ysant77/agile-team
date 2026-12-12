// No display name in the app's storage (review of 12 Dec 2026, CG-01). Up to 2.6.0, decide() put
// the names into the verdict comment and verifyClaim kept that comment in the progress record of
// the claim (`claim-progress:<claim id>`), which stays after the claim is done. Now the stored
// comment keeps account ids, and the names go in at post time, on each attempt. The posted comment
// still names the people. The judge cases run through the real verifyClaim with a synthetic name.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fixturePath, memoryStore, recordedFetch, runCase } from '../scripts/judge-live.mjs';

const NAME = 'Synthetic Reviewer';
const displayName = async () => NAME;
const keysWithName = (store) => [...store.map].filter(([, v]) => JSON.stringify(v).includes(NAME)).map(([k]) => k);
const fetchOf = (id) => recordedFetch(JSON.parse(readFileSync(fixturePath(id), 'utf8')).responses);

async function run(id, { addComment, store = memoryStore(), redeliver = 0, extra = {} } = {}) {
  const comments = [];
  const post = addComment ?? (async (_k, t) => { comments.push(t); return true; });
  const r = await runCase(id, fetchOf(id), {
    redeliver, store,
    deps: { displayName, addComment: async (k, t) => post(k, t, comments), findComment: async (_k, m) => comments.some((t) => t.includes(m)), ...extra },
  });
  return { ...r, comments };
}

for (const id of ['U01', 'U04', 'U12']) {
  test(`${id}: after a normal claim no key of the store holds the display name; the comment does`, async () => {
    const r = await run(id);
    assert.deepEqual(keysWithName(r.store), []);
    assert.ok(r.comments.length >= 1);
    assert.ok(r.comments.every((c) => c.includes(NAME)), 'each posted comment names the people');
    const progress = [...r.store.map.keys()].filter((k) => k.startsWith('claim-progress:'));
    assert.ok(progress.length >= 1 && progress.every((k) => r.store.map.get(k).done === true), 'the progress records are kept, done');
  });
}

test('a post that fails once and then works: one comment with the name, no name in the store, same marker', async () => {
  let fails = 1;
  const r = await run('U01', {
    redeliver: 2,
    addComment: async (_k, t, comments) => {
      if (fails > 0) { fails -= 1; throw new Error('Jira 503'); }
      comments.push(t);
      return true;
    },
  });
  assert.equal(fails, 0, 'the first post failed');
  assert.equal(r.comments.length, 1, 'one comment');
  assert.ok(r.comments[0].includes(NAME));
  assert.match(r.comments[0], /\[verdict BANK-\d+:1\]$/);
  assert.deepEqual(keysWithName(r.store), []);
  assert.equal(r.verdicts.length, 1);
});

test('a save that fails after the post: the retry finds the marker and does not post again; no name in the store', async () => {
  const store = memoryStore();
  const set = store.set;
  let failed = false;
  let posted = false;
  store.set = async (k, v, o) => {
    // The first save of a progress record after the post fails.
    if (posted && !failed && k.startsWith('claim-progress:')) { failed = true; throw new Error('storage 500'); }
    return set(k, v, o);
  };
  const r = await run('U01', {
    store, redeliver: 2,
    addComment: async (_k, t, comments) => { comments.push(t); posted = true; return true; },
  });
  assert.equal(failed, true, 'the save after the post failed');
  assert.equal(r.comments.length, 1, 'no second comment');
  assert.ok(r.comments[0].includes(NAME));
  assert.deepEqual(keysWithName(r.store), []);
});

test('a not-checked claim (GitHub transient error): no name in the store', async () => {
  const err = Object.assign(new Error('GitHub rate limit'), { transient: true, kind: 'rate_limit' });
  const r = await run('U04', { extra: { collectGithub: async () => { throw err; } } });
  assert.equal(r.verdicts[0].result, 'not_checked');
  assert.equal(r.comments.length, 1);
  assert.match(r.comments[0], /was not checked/);
  assert.deepEqual(keysWithName(r.store), []);
});

test('the posted comment is the same as when the names were stored: names in, then the marker line', async () => {
  const r = await run('U12');
  for (const c of r.comments) {
    assert.ok(!c.includes('judge-account-a'), 'no account id in a comment');
    assert.match(c.split('\n').at(-1), /^Audit seq \d+, hash [0-9a-f]{12}\. \[verdict BANK-\d+:\d\]$/);
  }
  const progress = [...r.store.map].filter(([k]) => k.startsWith('claim-progress:')).map(([, v]) => v.comment);
  assert.ok(progress.some((c) => c.includes('judge-account-a')), 'the stored comment keeps the account id');
});
