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

// Site c: the ticket spec aat.ticket, read and written back as the user by saveAcs and adoptCheck.
import { saveAcsAction, adoptCheckAction } from '../src/ac-editor.js';
import { SPEC_BUSY, SPEC_CHANGED, SPEC_LOCK_MS, specHash, specLockKey } from '../src/spec-lock.js';

function specWorld(s, initial) {
  const jira = { spec: structuredClone(initial), writes: 0, audits: [] };
  const pause = { read: null };
  const deps = {
    store: s,
    canEdit: async () => true,
    readSpec: async () => {
      const v = structuredClone(jira.spec);
      if (pause.read) { const p = pause.read; pause.read = null; await p(); }
      return v;
    },
    writeSpec: async (_k, next) => { jira.spec = structuredClone(next); jira.writes += 1; return { ok: true, status: 200 }; },
    readAcs: async () => structuredClone(jira.spec?.acceptanceCriteria ?? []),
    appendAudit: async (e) => { jira.audits.push(e); return { seq: jira.audits.length, at: '2026-12-07T10:00:00.000Z' }; },
  };
  return { jira, pause, deps };
}
const LINE_A = 'AC1 | credits only | test_passes(test_a)';
const LINE_B = 'AC1 | credits only | test_passes(test_b)';

test('site c: two saves that overlap: no save reports done while its text is lost', async () => {
  const s = store();
  const { jira, pause, deps } = specWorld(s, { version: 1, acceptanceCriteria: [] });
  const aRead = gate();
  const aGo = gate();
  pause.read = async () => { aRead.open(); await aGo.p; }; // A has read the spec; it waits before its write
  const a = quiet(() => saveAcsAction({ key: 'BANK-8', accountId: 'a', payload: { text: LINE_A } }, deps));
  await aRead.p;
  const b = await quiet(() => saveAcsAction({ key: 'BANK-8', accountId: 'b', payload: { text: LINE_B } }, deps));
  aGo.open();
  const ra = await a;
  const stored = jira.spec.acceptanceCriteria[0].check.args[0];
  for (const [r, test] of [[ra, 'test_a'], [b, 'test_b']]) {
    if (r.ok) assert.equal(stored, test, 'a save that reports done has its text stored');
  }
  assert.equal(b.ok, false, 'the second save is refused while the first holds the lock');
  assert.equal(b.error, SPEC_BUSY);
  assert.equal(jira.writes, 1, 'one write');
  assert.equal(jira.audits.filter((e) => e.event === 'acs.recorded').length, 1, 'one record of the ACs');
  assert.equal(s.map.get(specLockKey('BANK-8')), undefined, 'the lock is given back');
  // The person saves again a moment later: done.
  assert.equal((await quiet(() => saveAcsAction({ key: 'BANK-8', accountId: 'b', payload: { text: LINE_B } }, deps))).ok, true);
});

test('site c: an adoption after the person loaded the criteria: the save is refused with a message, nothing is written', async () => {
  const s = store();
  const loaded = { version: 1, acceptanceCriteria: [{ acId: 'AC1', statement: 'credits only', check: { type: 'manual' } }] };
  const { jira, deps } = specWorld(s, loaded);
  const shownHash = specHash(loaded); // what the panel showed (getPanel answers specHash)
  const review = { outcome: 'review', prNumber: 5, at: '2026-12-07T09:00:00.000Z', review: { proposedChecks: [{ ac: 'AC1', testName: 'test_credit', file: 'tests/test_x.py', asserts: 'x' }] } };
  const adopted = await quiet(() => adoptCheckAction({ key: 'BANK-9', accountId: 'lead', payload: { prNumber: 5, testName: 'test_credit', reason: 'the review is right', specHash: shownHash } },
    { ...deps, readReviews: async () => [review], recordAcs: async () => ({ ok: true, auditSeq: 9 }) }));
  assert.equal(adopted.ok, true, adopted.error);
  const afterAdoption = structuredClone(jira.spec);
  const writes = jira.writes;
  const r = await quiet(() => saveAcsAction({ key: 'BANK-9', accountId: 'po', payload: { text: LINE_A, specHash: shownHash } }, deps));
  assert.deepEqual(r, { ok: false, error: SPEC_CHANGED });
  assert.deepEqual(jira.spec, afterAdoption, 'the adoption is kept');
  assert.equal(jira.writes, writes, 'nothing is written');
  // With the hash of the new spec (the panel loaded again), the save is done.
  assert.equal((await quiet(() => saveAcsAction({ key: 'BANK-9', accountId: 'po', payload: { text: LINE_A, specHash: specHash(afterAdoption) } }, deps))).ok, true);
  // A caller that sends no hash (an older panel) is not checked, as before.
  assert.equal((await quiet(() => saveAcsAction({ key: 'BANK-9', accountId: 'po', payload: { text: LINE_B } }, deps))).ok, true);
});

test('site c: a stale lock (older than SPEC_LOCK_MS) is taken over; a fresh one refuses', async () => {
  const s = store();
  const { deps } = specWorld(s, { version: 1, acceptanceCriteria: [] });
  s.map.set(specLockKey('BANK-10'), { at: Date.now() - 1000, token: 'other' });
  assert.equal((await quiet(() => saveAcsAction({ key: 'BANK-10', accountId: 'a', payload: { text: LINE_A } }, deps))).error, SPEC_BUSY);
  assert.equal(s.map.get(specLockKey('BANK-10')).token, 'other', 'the lock of the other action stays');
  s.map.set(specLockKey('BANK-10'), { at: Date.now() - SPEC_LOCK_MS - 1000, token: 'other' });
  assert.equal((await quiet(() => saveAcsAction({ key: 'BANK-10', accountId: 'a', payload: { text: LINE_A } }, deps))).ok, true);
  assert.equal(s.map.get(specLockKey('BANK-10')), undefined);
});

// Site d: values of the app's store that more than one action reads and writes back. Each runs
// under the lock of its value (src/value-lock.js).
import { approveTest, recordAcsAction } from '../src/approval-actions.js';
import { approvalsKey, readApprovals } from '../src/approvals.js';

// A holds the value after its read; B starts; A writes; B goes on. Returns both answers.
async function overlap(s, key, first, second) {
  const aRead = gate();
  const aGo = gate();
  let pausedOnce = false;
  s.hooks.afterGet = async (k) => {
    if (k !== key || pausedOnce) return;
    pausedOnce = true;
    aRead.open();
    await aGo.p;
  };
  const a = first();
  await aRead.p;
  const b = second();
  await new Promise((r) => setTimeout(r, 20)); // B has read (no lock) or waits for the lock
  aGo.open();
  const out = [await a, await b];
  s.hooks.afterGet = null;
  return out;
}

test('site d, approvals: a test approval and an AC record that overlap on one work item both stay', async () => {
  const s = store();
  const events = [];
  const deps = {
    store: s,
    canEdit: async () => true,
    readAcs: async () => [{ acId: 'AC1', statement: 's', check: { type: 'manual' } }],
    appendAudit: async (e) => { events.push(e); return { seq: events.length, at: '2026-12-07T10:00:00.000Z' }; },
  };
  const [a, b] = await overlap(s, approvalsKey('BANK-11'),
    () => approveTest({ key: 'BANK-11', accountId: 'lead', payload: { kind: 'removal', test: 'test_old', reason: 'the old test is wrong' } }, deps),
    () => recordAcsAction({ key: 'BANK-11', accountId: 'po' }, deps));
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  const stored = await readApprovals('BANK-11', s);
  assert.deepEqual(stored.removals.map((r) => r.test), ['test_old'], 'the approval stays');
  assert.equal(stored.acs?.by, 'po', 'the AC record stays');
  assert.equal(events.length, 2, 'one audit event for each action');
});

import { linkPrAction } from '../src/pr-link.js';

test('site d, PR links: two links that overlap on one work item both stay, one audit event each', async () => {
  const s = store();
  const events = [];
  const deps = {
    store: s,
    canEdit: async () => true,
    repo: 'o/r',
    readPr: async (n) => ({ number: n, headRepo: 'o/r' }),
    appendAudit: async (e) => { events.push(e); return { seq: events.length, at: '2026-12-07T10:00:00.000Z' }; },
  };
  const link = (pr, who) => () => linkPrAction({ key: 'BANK-12', accountId: who, payload: { pr: String(pr), reason: 'the PR of this work item' } }, deps);
  const [a, b] = await overlap(s, 'pr-links:BANK-12', link(17, 'a'), link(18, 'b'));
  assert.equal(a.ok, true, a.error);
  assert.equal(b.ok, true, b.error);
  assert.deepEqual((await s.get('pr-links:BANK-12')).map((e) => e.prNumber).sort(), [17, 18], 'both links stay');
  assert.equal(events.length, 2, 'one audit event for each link');
});

import { rawIndexKey, storeRawCopy } from '../src/trace.js';

test('site d, reply copies: two copies in one scope at the same time are both in its index', async () => {
  const s = store();
  const scope = 'code-reviewer:BANK-13:5';
  const [a, b] = await overlap(s, rawIndexKey(scope),
    () => storeRawCopy(s, scope, 'a'.repeat(64), { text: 'reply a' }, { now: 1000 }),
    () => storeRawCopy(s, scope, 'b'.repeat(64), { text: 'reply b' }, { now: 2000 }));
  assert.ok(a && b, 'both copies are kept');
  assert.deepEqual(s.map.get(rawIndexKey(scope)).map((e) => e.hash[0]).sort(), ['a', 'b'], 'both are in the index');
});
