// Residual races of the claim lease (src/verify-claim.js). The lease is a plain KVS key, and Forge
// KVS has no compare-and-set for a plain key. So `fence()` and then `store.set` is not atomic, and
// the delete of the lease in `finally` is a read and then a delete. These tests put a delivery
// exactly in each gap and record what happens. R1 and R6 were residual races until the fix of
// 4 Dec (a swap for the progress write, and a fence inside the property update); they are SAFE now.
//
// Each test asserts the ACTUAL result, also when the result is a residual race. A residual race
// has a visible effect; the test name and the comment above the test say which effect:
//   SAFE      one verdict comment, one audit event of type "verdict", the stored progress is done
//             and its verdict is the one of the delivery that finished.
//   RESIDUAL  the effect that the test shows (a second comment, a stale progress record, a stale or
//             duplicate entry in the work item property aat.verdicts).
// docs/CLAIM-LEASE-LIMITS.md lists the results. The app does not claim exactly-once.
//
// Every race here needs a delivery to stop for longer than the rest of its lease (LEASE_MS, 5
// minutes, not renewed) at one exact point. The tests make the lease stale by hand.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appendAudit, readAudit } from '../src/audit-store.js';
import { LEASE_MS, verifyClaim } from '../src/verify-claim.js';

// A store double with the Forge KVS behaviours that the code uses: FAIL_IF_EXISTS and the atomic
// swap returnValue 'PREVIOUS'. Values are copied in and out. hooks.beforeSet(key, value, opts) and
// hooks.beforeDelete(key) run before the write takes effect; they can wait (await) or throw.
function store() {
  const m = new Map();
  const hooks = { beforeSet: null, beforeDelete: null };
  return {
    map: m,
    hooks,
    get: async (k) => structuredClone(m.get(k)),
    set: async (k, v, opts) => {
      if (hooks.beforeSet) await hooks.beforeSet(k, v, opts);
      if (opts?.keyPolicy === 'FAIL_IF_EXISTS' && m.has(k)) throw new Error('key exists');
      const prev = m.get(k);
      m.set(k, structuredClone(v));
      if (opts?.returnValue === 'PREVIOUS') return prev === undefined ? undefined : { key: k, value: structuredClone(prev) };
      return undefined;
    },
    delete: async (k) => {
      if (hooks.beforeDelete) await hooks.beforeDelete(k);
      m.delete(k);
    },
  };
}

const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };
const leaseKey = (claim) => `claim-lease:${claim.id}`;
const progressKey = (claim) => `claim-progress:${claim.id}`;
const makeStale = (s, claim) => s.map.set(leaseKey(claim), { ...s.map.get(leaseKey(claim)), at: Date.now() - LEASE_MS - 1000 });

// The Jira side, modelled as Jira does it:
// - the verdict property is a list; addVerdictProperty reads it, appends the record, and writes it
//   back (src/jira-evidence.js), so the write lands when the call ends;
// - a comment exists from the moment the call lands; findComment sees every landed comment.
// pause.<step>(n) is awaited inside call n of that step, BEFORE the call lands (the request is in
// flight). fail.<step>(n) makes call n throw AFTER it landed (the reply is lost).
function jira(s, { pause = {}, fail = {} } = {}) {
  const sink = { decides: 0, propertyCalls: 0, property: [], comments: [] };
  const n = { decide: 0, property: 0, comment: 0 };
  let decideNo = 0;
  const deps = {
    store: s,
    env: () => ({ repo: null }),
    appendAudit: (e) => appendAudit(e, s),
    readAudit: (seq, count) => readAudit(seq, count, s),
    collectJira: async () => {
      n.decide += 1; sink.decides += 1; decideNo += 1;
      const mine = decideNo;
      if (pause.decide) await pause.decide(n.decide);
      // Each decide() is told apart by a label, so a test can see whose verdict is stored.
      return { key: 'BANK-1', type: 'Story', acceptanceCriteria: [], subtasks: [], links: [], labels: [`decide-${mine}`] };
    },
    addVerdictProperty: async (_k, record, opts) => {
      n.property += 1; sink.propertyCalls += 1;
      const call = n.property;
      const read = structuredClone(sink.property);
      if (pause.property) await pause.property(call);
      if (opts?.beforeWrite) await opts.beforeWrite(); // the fence between the read and the PUT
      sink.property = [...read, structuredClone(record)];
      if (fail.property?.(call)) throw new Error('Jira 503 (the reply was lost)');
    },
    addComment: async (_k, text) => {
      n.comment += 1;
      const call = n.comment;
      if (pause.comment) await pause.comment(call);
      sink.comments.push(text);
      if (fail.comment?.(call)) throw new Error('socket hang up (the reply was lost)');
    },
    findComment: async (_k, marker) => sink.comments.some((t) => t.includes(marker)),
    releaseClaim: async () => {},
  };
  return { deps, sink };
}

// The queue delivers a job again when it throws: one delivery and its retries, until one ends.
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
const start = (claim, deps) => quiet(() => verifyClaim({ issueKey: 'BANK-1', claim }, deps));
const settle = (p) => p.then(() => 'ended', (e) => `threw: ${e.message}`);

const verdictEvents = (s, claim) => [...s.map.entries()]
  .filter(([k, v]) => k.startsWith('audit:') && v?.event === 'verdict' && v?.data?.opId === `verdict:${claim.id}`);

// One summary value per test, so a change in behaviour shows every field at once.
function outcome(s, sink, claim) {
  const progress = s.map.get(progressKey(claim));
  return {
    verdictComments: sink.comments.length,
    verdictAuditEvents: verdictEvents(s, claim).length,
    progressDone: progress?.done === true,
    storedVerdictFrom: progress?.record?.skill ?? null,
    propertyEntries: sink.property.map((r) => r.skill),
  };
}

// SAFE since 4 Dec (was RESIDUAL: stale progress, duplicate property entry). The gap is
// `await fence()` and then the progress write after decide(). A passes the fence, stops, B takes
// the stale lease over and ends, then A's write lands over B's done record. The write is a swap
// that returns the record it replaced (src/verify-claim.js, writeProgress): A sees that it replaced
// a done record, puts B's record back and stops. A's retry finds the done progress and returns.
// Between A's write and the put-back, a reader can see A's record for one KVS round trip.
test('a delivery stops between its fence and its progress write while another takes the lease: the done record is put back', async () => {
  const s = store();
  const claim = { id: 'BANK-1:51', type: 'fixed' };
  const { deps, sink } = jira(s);
  const aIn = gate(); const aGo = gate();
  let first = true;
  s.hooks.beforeSet = async (k, v) => {
    if (first && k === progressKey(claim) && v && !v.done && Object.keys(v.steps ?? {}).length === 0) {
      first = false; aIn.open(); await aGo.p;
    }
  };
  const a = start(claim, deps);
  await aIn.p; // A passed its fence and its write is in flight
  makeStale(s, claim);
  await deliver(claim, deps); // B takes over and ends
  const doneByB = structuredClone(s.map.get(progressKey(claim)));
  assert.equal(doneByB.done, true, 'B ended with done progress');
  aGo.open();
  const aResult = await settle(a);
  assert.match(aResult, /another delivery finished this claim/);
  assert.deepEqual(s.map.get(progressKey(claim)), doneByB, 'B\'s done record is back');
  await deliver(claim, deps); // the queue delivers the job of A again
  assert.deepEqual(s.map.get(progressKey(claim)), doneByB, 'the retry writes nothing');
  assert.deepEqual(outcome(s, sink, claim), {
    verdictComments: 1,
    verdictAuditEvents: 1,
    progressDone: true,
    storedVerdictFrom: 'decide-2', // B's verdict, the same as the comment and the audit event
    propertyEntries: ['decide-2'],
  });
});

// SAFE. A decides, writes its progress, and stops inside its property call. B takes the stale
// lease over, reuses A's progress (it is stored, so B does not decide again) and stops inside its
// property call too. C takes over and ends. Then B goes on, then A. The fence inside the property
// call (since 4 Dec) stops the write of each, and both retries find C's done progress and return.
// The property is called three times and written once (by C).
test('three deliveries take the lease over in turn: one comment, one audit event, one decide', async () => {
  const s = store();
  const claim = { id: 'BANK-1:52', type: 'fixed' };
  const inside = [gate(), gate()]; const go = [gate(), gate()];
  const { deps, sink } = jira(s, { pause: { property: async (n) => { if (n <= 2) { inside[n - 1].open(); await go[n - 1].p; } } } });
  const a = start(claim, deps);
  await inside[0].p;
  makeStale(s, claim);
  const b = start(claim, deps);
  await inside[1].p;
  makeStale(s, claim);
  await deliver(claim, deps); // C takes over and ends
  go[1].open();
  const bResult = await settle(b);
  go[0].open();
  const aResult = await settle(a);
  await deliver(claim, deps); // retry of B
  await deliver(claim, deps); // retry of A
  assert.match(bResult, /taken over/);
  assert.match(aResult, /taken over/);
  assert.equal(sink.decides, 1, 'B and C reuse the progress that A stored');
  assert.equal(sink.propertyCalls, 3, 'each delivery calls the property update; only C writes');
  assert.deepEqual(outcome(s, sink, claim), {
    verdictComments: 1,
    verdictAuditEvents: 1,
    progressDone: true,
    storedVerdictFrom: 'decide-1',
    propertyEntries: ['decide-1'],
  });
});

// SAFE. The comment lands in Jira, but the reply is lost and the delivery throws. Its lease is
// taken over before its retry. The delivery that takes over searches by the marker (the claim id,
// the same on every delivery), finds the comment, and posts nothing.
test('a lost reply after the comment was created: the delivery that takes over finds the marker and posts nothing', async () => {
  const s = store();
  const claim = { id: 'BANK-1:53', type: 'fixed' };
  const { deps, sink } = jira(s, { fail: { comment: (n) => n === 1 } });
  const aResult = await settle(start(claim, deps));
  assert.match(aResult, /reply was lost/);
  assert.equal(sink.comments.length, 1, 'the comment exists in Jira');
  // A's lease was released in finally; a stale lease left by a crash is taken over the same way.
  s.map.set(leaseKey(claim), { at: Date.now() - LEASE_MS - 1000, token: 'crashed-delivery' });
  await deliver(claim, deps);
  assert.deepEqual(outcome(s, sink, claim), {
    verdictComments: 1,
    verdictAuditEvents: 1,
    progressDone: true,
    storedVerdictFrom: 'decide-1',
    propertyEntries: ['decide-1'],
  });
});

// RESIDUAL (second comment). The lease ends while A's comment request is in flight: A passed its
// fence and its search found nothing. B takes over, searches, finds nothing (A's comment has not
// landed), and posts. Then A's comment lands. A's next save throws at the fence. Two verdict
// comments with the same marker are on the work item; the audit event and the progress are B's.
test('residual race: the lease ends during the comment call, and two verdict comments are posted', async () => {
  const s = store();
  const claim = { id: 'BANK-1:54', type: 'fixed' };
  const aIn = gate(); const aGo = gate();
  const { deps, sink } = jira(s, { pause: { comment: async (n) => { if (n === 1) { aIn.open(); await aGo.p; } } } });
  const a = start(claim, deps);
  await aIn.p;
  makeStale(s, claim);
  await deliver(claim, deps); // B takes over and ends
  aGo.open();
  const aResult = await settle(a);
  await deliver(claim, deps); // retry of A: the progress is done
  assert.match(aResult, /taken over/);
  const marker = `[verdict ${claim.id}]`;
  assert.equal(sink.comments.filter((t) => t.includes(marker)).length, 2, 'RESIDUAL: two comments with the same marker');
  assert.deepEqual(outcome(s, sink, claim), {
    verdictComments: 2,
    verdictAuditEvents: 1,
    progressDone: true,
    storedVerdictFrom: 'decide-1',
    propertyEntries: ['decide-1'],
  });
});

// SAFE for comments, audit and progress; RESIDUAL for the lease and the property. A's property call
// lands but its reply is lost, so A goes to `finally`. A reads the lease (still its own) and stops
// before the delete. A's lease goes stale, and B takes it over and stops inside its property call.
// Then A's delete lands and removes B's lease. C finds no lease, takes a new one, and ends while B
// is still alive: two deliveries ran at once. B's fence then throws (the lease is not B's), and
// B's retry finds C's done progress. B and C reuse A's stored decision; the property list gets the
// same record twice (A's landed call, then C's call). B's fence stops its property write.
test('the lease delete in finally by a delivery that no longer holds the lease: two deliveries overlap, the fence stops the old one', async () => {
  const s = store();
  const claim = { id: 'BANK-1:55', type: 'fixed' };
  const aDel = gate(); const aDelGo = gate();
  const bIn = gate(); const bGo = gate();
  let deletes = 0;
  s.hooks.beforeDelete = async (k) => {
    if (k !== leaseKey(claim)) return;
    deletes += 1;
    if (deletes === 1) { aDel.open(); await aDelGo.p; }
  };
  const { deps, sink } = jira(s, {
    fail: { property: (n) => n === 1 },
    pause: { property: async (n) => { if (n === 2) { bIn.open(); await bGo.p; } } },
  });
  const a = start(claim, deps);
  await aDel.p; // A checked that it holds the lease and its delete is in flight
  makeStale(s, claim);
  const b = start(claim, deps);
  await bIn.p; // B took the lease over and is inside its property call
  const bToken = s.map.get(leaseKey(claim)).token;
  aDelGo.open();
  const aResult = await settle(a);
  const leaseAfterADelete = s.map.get(leaseKey(claim)) ?? null;
  await deliver(claim, deps); // C takes a new lease and ends while B is alive
  bGo.open();
  const bResult = await settle(b);
  await deliver(claim, deps); // retry of B
  assert.match(aResult, /reply was lost/);
  assert.ok(bToken, 'B held a lease');
  assert.equal(leaseAfterADelete, null, 'RESIDUAL: the delete of A removed the lease of B');
  assert.match(bResult, /taken over/, 'the fence stops B');
  assert.deepEqual(outcome(s, sink, claim), {
    verdictComments: 1,
    verdictAuditEvents: 1,
    progressDone: true,
    storedVerdictFrom: 'decide-1',
    propertyEntries: ['decide-1', 'decide-1'], // RESIDUAL: the same verdict twice in the list
  });
});

// SAFE since 4 Dec (was RESIDUAL: a lost entry of another claim in the property list).
// addVerdictProperty reads the list and writes it back (src/jira-evidence.js). The lease fence now
// runs between the read and the write (beforeWrite). A is inside its property call, after its read.
// B takes over and ends (entry of claim 1). A second claim on the same work item ends (entry of
// claim 2). Then A goes on: its fence throws before the write, so the old list is not written.
// The fence and the PUT are still two steps: a PUT that is in flight when the lease ends can still
// land (docs/CLAIM-LEASE-LIMITS.md).
test('a delivery that lost its lease during the property call does not write its old list over newer entries', async () => {
  const s = store();
  const claim = { id: 'BANK-1:56', type: 'fixed' };
  const other = { id: 'BANK-1:57', type: 'fixed' };
  const aIn = gate(); const aGo = gate();
  const { deps, sink } = jira(s, { pause: { property: async (n) => { if (n === 1) { aIn.open(); await aGo.p; } } } });
  const a = start(claim, deps);
  await aIn.p;
  makeStale(s, claim);
  await deliver(claim, deps); // B takes over and ends
  await deliver(other, deps); // the second claim ends
  assert.deepEqual(sink.property.map((r) => r.claimId), [claim.id, other.id], 'before A goes on: both entries');
  aGo.open();
  const aResult = await settle(a);
  await deliver(claim, deps); // retry of A: the progress is done
  assert.match(aResult, /taken over/);
  assert.deepEqual(sink.property.map((r) => r.claimId), [claim.id, other.id], 'both entries stay');
  assert.equal(verdictEvents(s, other).length, 1);
  assert.equal(sink.comments.filter((t) => t.includes(`[verdict ${other.id}]`)).length, 1);
});
