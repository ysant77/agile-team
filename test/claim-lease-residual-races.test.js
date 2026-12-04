// Residual races of the claim lease (src/verify-claim.js). The lease is a plain KVS key, and Forge
// KVS has no compare-and-set for a plain key. So `fence()` and then `store.set` is not atomic, and
// the delete of the lease in `finally` is a read and then a delete. These tests put a delivery
// exactly in each gap and record what happens. They do not change the code.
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
    addVerdictProperty: async (_k, record) => {
      n.property += 1; sink.propertyCalls += 1;
      const call = n.property;
      const read = structuredClone(sink.property);
      if (pause.property) await pause.property(call);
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

// RESIDUAL (stale progress, duplicate property entry). The gap is `await fence()` and then
// `store.set(progressKey)` after decide(). A passes the fence, stops, B takes the stale lease over
// and ends, then A's write lands over B's done record. A's next fence throws. The retry of A finds
// a progress record that is not done, so it runs the steps again: it writes the verdict property
// a second time with A's verdict, reuses B's audit event (appendAuditOnce) and finds B's comment by
// its marker (no second comment). At the end the progress record is done but holds A's verdict,
// while the comment and the audit event hold B's verdict. With the same evidence both verdicts are
// equal; with evidence that changed between the two decide() calls they can differ.
test('residual race: a delivery stops between its fence and its progress write while another takes the lease', async () => {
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
  assert.equal(s.map.get(progressKey(claim)).done, true, 'B ended with done progress');
  aGo.open();
  const aResult = await settle(a);
  const staleRecordStored = s.map.get(progressKey(claim)).done !== true;
  await deliver(claim, deps); // the queue delivers the job of A again
  assert.match(aResult, /taken over/);
  assert.equal(staleRecordStored, true, 'RESIDUAL: A wrote its not-done progress over the done progress of B');
  assert.deepEqual(outcome(s, sink, claim), {
    verdictComments: 1,
    verdictAuditEvents: 1,
    progressDone: true,
    storedVerdictFrom: 'decide-1', // A's verdict, not B's
    propertyEntries: ['decide-2', 'decide-1'], // RESIDUAL: two entries for one claim
  });
});

// SAFE. A decides, writes its progress, and stops inside its property call. B takes the stale
// lease over, reuses A's progress (it is stored, so B does not decide again) and stops inside its
// property call too. C takes over and ends. Then B's call lands, then A's. Both fences throw, and
// both retries find C's done progress and return. The property is written three times with the
// same record; each call read the list before the others landed, so the list ends with one entry.
// (The read and write of the property list is not atomic either: see the next test.)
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
  assert.equal(sink.propertyCalls, 3, 'the property is written once by each delivery');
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
// same record twice (A's landed call, then C's call; B's late write keeps the same list).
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

// RESIDUAL (a lost entry of another claim in the property list). addVerdictProperty reads the list
// and writes it back (src/jira-evidence.js); a delivery whose write is in flight when its lease
// ends writes the list it read before. A is inside its property call. B takes over and ends (entry
// of claim 1). A second claim on the same work item ends (entry of claim 2). Then A's write lands:
// it holds only what A read (nothing) plus its record, so the entry of claim 2 is gone from the
// property. The audit chain keeps both verdict events; only the property list (the panel's history)
// loses the line.
test('residual race: a stale property write drops the entry of another claim from the property list', async () => {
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
  assert.deepEqual(sink.property.map((r) => r.claimId), [claim.id, other.id], 'before A lands: both entries');
  aGo.open();
  const aResult = await settle(a);
  await deliver(claim, deps); // retry of A: the progress is done
  assert.match(aResult, /taken over/);
  assert.deepEqual(sink.property.map((r) => r.claimId), [claim.id], 'RESIDUAL: the entry of the second claim is lost');
  assert.equal(verdictEvents(s, other).length, 1, 'the audit chain keeps the verdict event of the second claim');
  assert.equal(sink.comments.filter((t) => t.includes(`[verdict ${other.id}]`)).length, 1, 'the comment of the second claim stays');
});
