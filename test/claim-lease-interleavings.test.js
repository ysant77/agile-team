// Claim lease interleavings (outside review of 1 Dec, item C02). verifyClaim (src/verify-claim.js)
// holds a lease per claim, keeps a progress record, and writes the audit event once per claim
// (appendAuditOnce). These tests run two deliveries of one claim against a store double that lets
// a test stop a delivery at a chosen step, make its lease stale, and start a second delivery.
// The audit chain is the real one (src/audit-store.js) on the store double.
//
// What each test asserts, after every delivery and every queue retry has ended:
// - one logical verdict: one verdict comment on the work item, and the stored progress is done;
// - one audit event of type "verdict" for the claim;
// - no stale progress overwrite: a delivery whose lease was taken over does not replace the
//   progress record of the delivery that took over.
//
// C02-a and C02-b were found on 1 Dec as known failures; the fix (a fence before every progress
// write, and a comment search on every attempt) makes them pass. The queue runs one claim job at a time (concurrency limit 1), so these
// interleavings need the platform to run a second delivery while the first is alive.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendAudit, readAudit } from '../src/audit-store.js';
import { LEASE_MS, verifyClaim } from '../src/verify-claim.js';

// A store double with the two Forge KVS behaviours that the code uses: FAIL_IF_EXISTS and the
// atomic swap returnValue 'PREVIOUS'. Values are copied in and out, as with a remote store.
// hooks.beforeSet(key, value) can stop a write (await) or make it fail (throw).
function store() {
  const m = new Map();
  const hooks = { beforeSet: null, afterGet: null };
  return {
    map: m,
    hooks,
    get: async (k) => {
      const v = structuredClone(m.get(k));
      if (hooks.afterGet) await hooks.afterGet(k, v);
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
  };
}

const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };
const leaseKey = (claim) => `claim-lease:${claim.id}`;
const progressKey = (claim) => `claim-progress:${claim.id}`;
const makeStale = (s, claim) => s.map.set(leaseKey(claim), { ...s.map.get(leaseKey(claim)), at: Date.now() - LEASE_MS - 1000 });

// The Jira side of the claim. pause.<step>(n) is awaited inside the Jira call, n = the number of
// that call (1 for the first delivery's call). fail.<step>(n) makes the call throw after it took
// effect (the reply is lost).
function jira(s, { pause = {}, fail = {} } = {}) {
  const sink = { decides: 0, properties: 0, comments: [] };
  const n = { decide: 0, property: 0, comment: 0 };
  const deps = {
    store: s,
    env: () => ({ repo: null }),
    appendAudit: (e) => appendAudit(e, s),
    readAudit: (seq, count) => readAudit(seq, count, s),
    collectJira: async () => {
      n.decide += 1; sink.decides += 1;
      if (pause.decide) await pause.decide(n.decide);
      return { key: 'BANK-1', type: 'Story', acceptanceCriteria: [], subtasks: [], links: [], labels: [] };
    },
    addVerdictProperty: async () => {
      n.property += 1; sink.properties += 1;
      if (pause.property) await pause.property(n.property);
    },
    addComment: async (_k, text) => {
      n.comment += 1;
      if (pause.comment) await pause.comment(n.comment);
      sink.comments.push(text);
      if (fail.comment?.(n.comment)) throw new Error('socket hang up (the reply was lost)');
    },
    findComment: async (_k, marker) => sink.comments.some((t) => t.includes(marker)),
    releaseClaim: async () => {},
  };
  return { deps, sink };
}

// The queue delivers a job again when it throws. Runs one delivery and its retries until one ends
// without an error (at most `tries`).
async function deliver(claim, deps, tries = 4) {
  let last;
  for (let i = 0; i < tries; i += 1) {
    try {
      return await quiet(() => verifyClaim({ issueKey: 'BANK-1', claim }, deps));
    } catch (error) {
      last = error;
    }
  }
  throw last;
}

// The three properties as one value, so a failure shows all of them: whether the stopped delivery
// replaced the done progress before its retry, and the counts after the retry.
async function afterTakeover(s, sink, claim, a, deps, doneByB) {
  const first = await a.then(() => 'ended', () => 'threw');
  const overwrite = JSON.stringify(s.map.get(progressKey(claim))) !== JSON.stringify(doneByB);
  await deliver(claim, deps); // the queue delivers the job of A again
  return { first, staleProgressOverwrite: overwrite, verdictComments: sink.comments.length, verdictAuditEvents: verdictEvents(s, claim).length, done: s.map.get(progressKey(claim))?.done === true };
}
const EXPECTED = { first: 'threw', staleProgressOverwrite: false, verdictComments: 1, verdictAuditEvents: 1, done: true };

const verdictEvents = (s, claim) => [...s.map.entries()]
  .filter(([k, v]) => k.startsWith('audit:') && v?.event === 'verdict' && v?.data?.opId === `verdict:${claim.id}`);

function assertOneVerdict(s, sink, claim) {
  assert.equal(sink.comments.length, 1, `one verdict comment (got ${sink.comments.length})`);
  assert.equal(verdictEvents(s, claim).length, 1, 'one audit event of type verdict for the claim');
  const progress = s.map.get(progressKey(claim));
  assert.equal(progress?.done, true, 'the stored progress is done');
  assert.ok(sink.comments[0].includes(`Audit seq ${progress.steps.audit.seq},`), 'the comment names the stored audit event');
}

test('two deliveries read the same stale lease: one runs the claim, the other retries and reuses it', async () => {
  const s = store();
  const claim = { id: 'BANK-1:31', type: 'fixed' };
  s.map.set(leaseKey(claim), { at: Date.now() - LEASE_MS - 1000, token: 'dead-worker' });
  let reads = 0;
  const both = gate();
  s.hooks.afterGet = async (k) => {
    if (k !== leaseKey(claim)) return;
    reads += 1;
    if (reads === 2) both.open();
    if (reads <= 2) await both.p;
  };
  const { deps, sink } = jira(s);
  const once = () => quiet(() => verifyClaim({ issueKey: 'BANK-1', claim }, deps));
  const runs = await Promise.allSettled([once(), once()]);
  s.hooks.afterGet = null;
  assert.deepEqual(runs.map((r) => r.status).sort(), ['fulfilled', 'rejected'], 'one delivery goes on, one throws');
  await deliver(claim, deps); // the queue delivers the one that threw again
  assert.equal(sink.decides, 1, 'the claim is decided once');
  assertOneVerdict(s, sink, claim);
});

test('a delivery that read no progress before another delivery finished does not run the claim again', async () => {
  const s = store();
  const claim = { id: 'BANK-1:32', type: 'fixed' };
  const { deps, sink } = jira(s);
  // B reads the progress (none) and stops before it takes the lease; A runs the claim to the end.
  const bRead = gate(); const bGo = gate();
  let first = true;
  s.hooks.afterGet = async (k) => {
    if (k === progressKey(claim) && first) { first = false; bRead.open(); await bGo.p; }
  };
  const b = deliver(claim, deps);
  await bRead.p;
  s.hooks.afterGet = null;
  await deliver(claim, deps);
  bGo.open();
  await b;
  assert.equal(sink.decides, 1, 'B finds the done progress under the lease and stops');
  assertOneVerdict(s, sink, claim);
});

// Found 1 Dec, fixed on the same day. The smallest interleaving (before the fix):
//   1. A takes the lease and calls Jira to set the verdict property; the call is slow.
//   2. The lease of A goes stale. B takes it over and runs the claim to the end (progress done,
//      one audit event, one comment), then releases its lease.
//   3. The Jira call of A returns. A saves ITS progress record ({ property: true }, not done) over
//      the done record of B: save() has no lease check. A's next fence throws.
//   4. The queue delivers A's job again. The progress is not done, so the retry runs the steps:
//      the audit event is reused (appendAuditOnce), but the comment marker is new in A's record,
//      so the retry posts a second verdict comment without a search for the first one.
test('C02-a: a delivery that waits on Jira while its lease is taken over does not save its stale progress', async () => {
  const s = store();
  const claim = { id: 'BANK-1:33', type: 'fixed' };
  const aIn = gate(); const aGo = gate();
  const { deps, sink } = jira(s, { pause: { property: async (n) => { if (n === 1) { aIn.open(); await aGo.p; } } } });
  const a = quiet(() => verifyClaim({ issueKey: 'BANK-1', claim }, deps));
  await aIn.p;
  makeStale(s, claim);
  await deliver(claim, deps); // B takes over and ends.
  const doneByB = structuredClone(s.map.get(progressKey(claim)));
  assert.equal(doneByB.done, true);
  aGo.open();
  assert.deepEqual(await afterTakeover(s, sink, claim, a, deps, doneByB), EXPECTED);
});

// Found 1 Dec, fixed on the same day. The smallest interleaving (before the fix):
//   1. A takes the lease, reads no progress, and starts decide() (collectJira is slow).
//   2. The lease of A goes stale. B takes it over, decides, and runs the claim to the end.
//   3. decide() of A returns. A writes a new progress record over B's done record: the write
//      after decide() has no lease check. A's next fence throws.
//   4. The queue delivers A's job again. It finds A's record (not done) and posts A's verdict as a
//      second comment; with evidence that changed between the two reads, the two comments can
//      give different verdicts.
test('C02-b: a delivery whose lease is taken over during decide() does not write its own verdict', async () => {
  const s = store();
  const claim = { id: 'BANK-1:34', type: 'fixed' };
  const aIn = gate(); const aGo = gate();
  const { deps, sink } = jira(s, { pause: { decide: async (n) => { if (n === 1) { aIn.open(); await aGo.p; } } } });
  const a = quiet(() => verifyClaim({ issueKey: 'BANK-1', claim }, deps));
  await aIn.p;
  makeStale(s, claim);
  await deliver(claim, deps); // B takes over and ends.
  const doneByB = structuredClone(s.map.get(progressKey(claim)));
  assert.equal(doneByB.done, true);
  aGo.open();
  assert.deepEqual(await afterTakeover(s, sink, claim, a, deps, doneByB), EXPECTED);
});

test('the verdict comment is written but its reply is lost: the retry finds the marker and posts nothing', async () => {
  const s = store();
  const claim = { id: 'BANK-1:35', type: 'fixed' };
  const { deps, sink } = jira(s, { fail: { comment: (n) => n === 1 } });
  await deliver(claim, deps);
  assertOneVerdict(s, sink, claim);
});

test('the reply of the comment is lost and the save of the marker step fails: still one comment', async () => {
  const s = store();
  const claim = { id: 'BANK-1:36', type: 'fixed' };
  const { deps, sink } = jira(s, { fail: { comment: (n) => n === 1 } });
  // The first save after the comment step fails too (the store is down for a moment).
  let failed = false;
  s.hooks.beforeSet = async (k, v) => {
    if (!failed && k === progressKey(claim) && v?.steps?.commentMarker && sink.comments.length === 1) {
      failed = true;
      throw new Error('storage unavailable');
    }
  };
  await deliver(claim, deps);
  s.hooks.beforeSet = null;
  assertOneVerdict(s, sink, claim);
});

test('a crash after the audit event and before the progress save: the retry reuses the event', async () => {
  const s = store();
  const claim = { id: 'BANK-1:37', type: 'fixed' };
  const { deps, sink } = jira(s);
  let crashed = false;
  s.hooks.beforeSet = async (k, v) => {
    if (!crashed && k === progressKey(claim) && v?.steps?.audit) { crashed = true; throw new Error('the delivery stopped'); }
  };
  await deliver(claim, deps);
  s.hooks.beforeSet = null;
  assert.ok(crashed);
  assertOneVerdict(s, sink, claim);
});

test('a crash after the audit event and before its operation key names it: the retry finds the event', async () => {
  const s = store();
  const claim = { id: 'BANK-1:38', type: 'fixed' };
  const { deps, sink } = jira(s);
  let crashed = false;
  s.hooks.beforeSet = async (k, v) => {
    if (!crashed && k === `audit-op:verdict:${claim.id}` && Number.isInteger(v?.seq)) { crashed = true; throw new Error('the delivery stopped'); }
  };
  await deliver(claim, deps);
  s.hooks.beforeSet = null;
  assert.ok(crashed, 'the crash point was reached');
  assertOneVerdict(s, sink, claim);
});

test('a crash after the audit head write fails: the event is kept and the retry reuses it', async () => {
  const s = store();
  const claim = { id: 'BANK-1:39', type: 'fixed' };
  const { deps, sink } = jira(s);
  let crashed = false;
  s.hooks.beforeSet = async (k, v) => {
    if (!crashed && k === 'audit-head' && v?.seq === 0) { crashed = true; throw new Error('the delivery stopped'); }
  };
  await deliver(claim, deps);
  s.hooks.beforeSet = null;
  assert.ok(crashed, 'the crash point was reached');
  assertOneVerdict(s, sink, claim);
});

test('C02: the retry of the stale delivery after the takeover posts nothing and writes nothing', async () => {
  const s = store();
  const claim = { id: 'BANK-1:40', type: 'fixed' };
  // A stops after its property call; its lease goes stale and B takes over and ends.
  const pIn = gate(); const pGo = gate();
  const j = jira(s, { pause: { property: async (n) => { if (n === 1) { pIn.open(); await pGo.p; } } } });
  const a = quiet(() => verifyClaim({ issueKey: 'BANK-1', claim }, j.deps));
  await pIn.p;
  makeStale(s, claim);
  await deliver(claim, j.deps); // B takes over and ends.
  const snapshot = structuredClone([...s.map.entries()]);
  const counts = { comments: j.sink.comments.length, properties: j.sink.properties, decides: j.sink.decides };
  const writes = [];
  const set = s.set; const del = s.delete;
  s.set = async (k, ...rest) => { writes.push(['set', k]); return set(k, ...rest); };
  s.delete = async (k) => { writes.push(['delete', k]); return del(k); };
  pGo.open();
  await assert.rejects(a, /taken over/, 'A stops at its fence');
  await deliver(claim, j.deps); // the queue delivers the job of A again
  assert.deepEqual(writes, [], 'no store write and no delete by A or by its retry');
  assert.deepEqual([...s.map.entries()], snapshot, 'the store is as B left it');
  assert.deepEqual({ comments: j.sink.comments.length, properties: j.sink.properties, decides: j.sink.decides }, counts, 'no comment, no property, no decide');
  assertOneVerdict(s, j.sink, claim);
});
