// Shared values (review of 7 Dec 2026): each place in src/ where more than one writer reads a
// value, changes it and writes it back. Each test puts two writers in the gap between the read and
// the write, and asserts what a reader then sees. docs/CLAIM-LEASE-LIMITS.md, "Shared values".
// These are unit tests with a store double and a Jira double, not a proof on a live site.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendAudit, readAudit } from '../src/audit-store.js';
import { latestNotChecked, notCheckedKey, verifyClaim } from '../src/verify-claim.js';
import { notCheckedForReader, readNotCheckedRecords } from '../src/verdict-store.js';

// A store double with FAIL_IF_EXISTS, the swap returnValue 'PREVIOUS' and a prefix query in key
// order. hooks.afterGet(key) runs after a read and before the value is returned; it can wait.
function store() {
  const m = new Map();
  const hooks = { afterGet: null, beforeSet: null };
  return {
    map: m,
    hooks,
    get: async (k) => {
      const v = structuredClone(m.get(k));
      if (hooks.afterGet) await hooks.afterGet(k);
      return v;
    },
    set: async (k, v, opts) => {
      if (hooks.beforeSet) await hooks.beforeSet(k, v, opts);
      if (opts?.keyPolicy === 'FAIL_IF_EXISTS' && m.has(k)) throw new Error('key exists');
      const prev = m.get(k);
      m.set(k, structuredClone(v));
      if (opts?.returnValue === 'PREVIOUS') return prev === undefined ? undefined : { key: k, value: structuredClone(prev) };
      return undefined;
    },
    delete: async (k) => { m.delete(k); },
    query: async (prefix, limit) => [...m.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((k) => structuredClone(m.get(k))),
  };
}
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };

// Site b: the not-checked list of a work item (src/verify-claim.js). Each claim holds its own
// lease, so the lease does not stop two claims on one work item: the list is a shared value.
function transientDeps(s, comments) {
  const rate = Object.assign(new Error('GitHub rate limit'), { transient: true, kind: 'rate_limited', retryAt: null });
  return {
    store: s,
    env: () => ({ repo: 'o/r', token: 't' }),
    appendAudit: (e) => appendAudit(e, s),
    readAudit: (seq, count) => readAudit(seq, count, s),
    collectJira: async () => ({ key: 'BANK-7', type: 'Story', acceptanceCriteria: [], subtasks: [], links: [], labels: [] }),
    collectGithub: async () => { throw rate; },
    addVerdictProperty: async () => { throw new Error('no verdict for a claim that was not checked'); },
    addComment: async (_k, text) => { comments.push(text); },
    findComment: async (_k, marker) => comments.some((c) => c.includes(marker)),
    releaseClaim: async () => {},
  };
}

test('site b: two claims not checked on one work item: the list loses one, the panel reader shows both and the newest', async () => {
  const s = store();
  const comments = [];
  const deps = transientDeps(s, comments);
  const aRead = gate();
  const aGo = gate();
  let reads = 0;
  s.hooks.afterGet = async (k) => {
    if (k !== notCheckedKey('BANK-7')) return;
    reads += 1;
    if (reads === 1) { aRead.open(); await aGo.p; } // A has read the list; it waits before its write
  };
  const a = quiet(() => verifyClaim({ issueKey: 'BANK-7', claim: { id: 'BANK-7:1', type: 'done' } }, deps));
  await aRead.p;
  await new Promise((r) => setTimeout(r, 5)); // B's outcome is newer than A's
  await quiet(() => verifyClaim({ issueKey: 'BANK-7', claim: { id: 'BANK-7:2', type: 'done' } }, deps));
  aGo.open();
  await a;
  s.hooks.afterGet = null;
  const list = s.map.get(notCheckedKey('BANK-7'));
  assert.deepEqual(list.map((e) => e.claimId), ['BANK-7:1'], 'the list alone lost claim 2 (a cache)');
  const shown = await notCheckedForReader('BANK-7', list, { readRecords: (k) => readNotCheckedRecords(k, { query: s.query }) });
  assert.deepEqual(shown.map((e) => e.claimId), ['BANK-7:1', 'BANK-7:2'], 'the reader shows both, in time order');
  assert.equal(latestNotChecked(shown, []).claimId, 'BANK-7:2', 'the panel line is the newest outcome');
  assert.equal(comments.length, 2, 'one comment for each claim');
  assert.equal([...s.map.values()].filter((e) => e?.event).length, 0, 'no audit event for a claim that was not checked');
});

test('site b: a retry of one claim shows one outcome, and a failed record write stops the step', async () => {
  const s = store();
  const comments = [];
  const deps = transientDeps(s, comments);
  s.hooks.beforeSet = async (k) => { if (k.startsWith('not-checked-record:')) throw new Error('storage unavailable'); };
  await assert.rejects(quiet(() => verifyClaim({ issueKey: 'BANK-7', claim: { id: 'BANK-7:3', type: 'done' } }, deps)), /storage unavailable/);
  assert.equal(s.map.get(notCheckedKey('BANK-7')), undefined, 'the list is not written');
  assert.equal(comments.length, 0, 'no comment');
  s.hooks.beforeSet = null;
  await quiet(() => verifyClaim({ issueKey: 'BANK-7', claim: { id: 'BANK-7:3', type: 'done' } }, deps));
  await quiet(() => verifyClaim({ issueKey: 'BANK-7', claim: { id: 'BANK-7:3', type: 'done' } }, deps));
  const shown = await notCheckedForReader('BANK-7', s.map.get(notCheckedKey('BANK-7')), { readRecords: (k) => readNotCheckedRecords(k, { query: s.query }) });
  assert.deepEqual(shown.map((e) => e.claimId), ['BANK-7:3']);
  assert.equal(comments.length, 1, 'one comment');
});
