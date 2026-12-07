// Review of 7 Dec 2026, R7 closed: each claim writes its verdict record once, under its own key in
// the app's store (src/verdict-store.js), and the readers join these records with the work item
// property aat.verdicts by claim id. The property is still read and written back, so it can still
// lose a record (test/property-update-interleaving.test.js keeps that test of the list alone);
// what a reader shows no longer depends on it.
// These are unit tests with a store double and a Jira double, not a proof on a live site.

import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import api from '@forge/api';
import { appendAudit, readAudit } from '../src/audit-store.js';
import { addVerdictProperty } from '../src/jira-evidence.js';
import { verifyClaim } from '../src/verify-claim.js';
import { getVerdicts } from '../src/verdicts-action.js';
import { RECORDS_READ, mergeVerdicts, readVerdictRecords, recordKey, verdictsForReader, writeVerdictRecord } from '../src/verdict-store.js';
import { fixturePath, recordedFetch, runCase } from '../scripts/judge-live.mjs';

// A store double with FAIL_IF_EXISTS, the swap returnValue 'PREVIOUS' and a prefix query in key
// order (the order of a Forge KVS query). hooks.beforeSet can wait or throw.
function store() {
  const m = new Map();
  const hooks = { beforeSet: null };
  const s = {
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
    delete: async (k) => { m.delete(k); },
    query: async (prefix, limit) => [...m.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((k) => structuredClone(m.get(k))),
  };
  return s;
}
const readFrom = (s) => (issueKey) => readVerdictRecords(issueKey, { query: s.query });
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };
const rec = (claimId, at = '2026-12-07T10:00:00.000Z') => ({ claimId, type: 'done', result: 'supported', reason: 'all checks passed', at, checks: [{ name: 'x', status: 'pass' }] });
const ids = (list) => list.map((v) => v.claimId);
const pathOf = (r) => r?.value_ ?? String(r);

function jiraDouble(t, initial = []) {
  const state = { value: structuredClone(initial), puts: 0 };
  t.mock.method(api, 'asApp', () => ({
    requestJira: async (route, opts) => {
      assert.match(pathOf(route), /\/properties\/aat\.verdicts$/);
      if ((opts?.method ?? 'GET') === 'GET') return { ok: true, status: 200, json: async () => ({ key: 'aat.verdicts', value: structuredClone(state.value) }) };
      state.value = JSON.parse(opts.body);
      state.puts += 1;
      return { ok: true, status: 200 };
    },
  }));
  return { state };
}

// The property step as verifyClaim runs it: the record of the claim under its own key, then the list.
const propertyStep = async (s, issueKey, record, beforeWrite) => {
  await writeVerdictRecord(issueKey, record, s);
  return addVerdictProperty(issueKey, record, { beforeWrite });
};

test('R7 closed: A reads, B reads, B writes, A writes: the list loses B, the reader shows A and B one time each', async (t) => {
  const s = store();
  const jira = jiraDouble(t, [rec('BANK-1:1', '2026-12-07T09:00:00.000Z')]);
  const aRead = gate();
  const aWrite = gate();
  const a = propertyStep(s, 'BANK-1', rec('BANK-1:2', '2026-12-07T10:00:00.000Z'), async () => { aRead.open(); await aWrite.p; });
  await aRead.p;
  await propertyStep(s, 'BANK-1', rec('BANK-1:3', '2026-12-07T10:00:01.000Z'), async () => {});
  aWrite.open();
  await a;
  assert.deepEqual(ids(jira.state.value), ['BANK-1:1', 'BANK-1:2'], 'the list alone still loses B (a cache)');
  const shown = await verdictsForReader('BANK-1', jira.state.value, { readRecords: readFrom(s) });
  assert.deepEqual(ids(shown), ['BANK-1:1', 'BANK-1:2', 'BANK-1:3'], 'the reader shows every claim, in time order');
  // The panel draws one row for each entry, newest first, at most 10 (src/frontend/panel.jsx).
  const rows = [...shown].reverse().slice(0, 10).map((v) => v.claimId);
  for (const id of ['BANK-1:2', 'BANK-1:3']) assert.equal(rows.filter((r) => r === id).length, 1, `${id}: one row`);
  assert.ok(Array.isArray(shown.at(-1).checks), 'the newest entry keeps its checks');
  assert.equal(shown[1].checks, undefined, 'an older entry has no checks, as in the list');
});

test('R7 closed in verifyClaim: two claims on one work item whose property updates overlap both show', async () => {
  const s = store();
  const sink = { property: [], comments: [] };
  const pauseFirst = { in: gate(), go: gate() };
  let calls = 0;
  const deps = {
    store: s,
    env: () => ({ repo: null }),
    appendAudit: (e) => appendAudit(e, s),
    readAudit: (seq, count) => readAudit(seq, count, s),
    collectJira: async () => ({ key: 'BANK-1', type: 'Story', acceptanceCriteria: [], subtasks: [], links: [], labels: [] }),
    addVerdictProperty: async (_k, record, opts) => {
      calls += 1;
      const read = structuredClone(sink.property);
      if (calls === 1) { pauseFirst.in.open(); await pauseFirst.go.p; }
      if (opts?.beforeWrite) await opts.beforeWrite();
      sink.property = [...read, structuredClone(record)];
    },
    addComment: async (_k, text) => { sink.comments.push(text); },
    findComment: async (_k, marker) => sink.comments.some((c) => c.includes(marker)),
    releaseClaim: async () => {},
  };
  const a = quiet(() => verifyClaim({ issueKey: 'BANK-1', claim: { id: 'BANK-1:61', type: 'fixed' } }, deps));
  await pauseFirst.in.p;
  await quiet(() => verifyClaim({ issueKey: 'BANK-1', claim: { id: 'BANK-1:62', type: 'fixed' } }, deps));
  pauseFirst.go.open();
  await a;
  assert.deepEqual(ids(sink.property), ['BANK-1:61'], 'the list lost claim 62 (the old race)');
  const shown = await verdictsForReader('BANK-1', sink.property, { readRecords: readFrom(s) });
  assert.deepEqual(ids(shown).sort(), ['BANK-1:61', 'BANK-1:62'], 'the reader shows both claims');
  assert.equal(sink.comments.length, 2, 'one comment for each claim, no more');
  const verdictEvents = [...s.map.values()].filter((e) => e?.event === 'verdict');
  assert.equal(verdictEvents.length, 2, 'one audit event for each claim, no more');
  assert.equal([...s.map.keys()].filter((k) => k.startsWith('verdict-record:')).length, 2, 'one record for each claim');
});

test('the same claim delivered twice writes one record and shows one row (also with the R5 duplicate in the list)', async () => {
  const s = store();
  const r = rec('BANK-2:1');
  assert.deepEqual((await writeVerdictRecord('BANK-2', r, s)).written, true);
  assert.deepEqual((await writeVerdictRecord('BANK-2', { ...r, reason: 'a later delivery' }, s)).written, false, 'the second write finds the key');
  const keys = [...s.map.keys()].filter((k) => k.startsWith('verdict-record:'));
  assert.equal(keys.length, 1);
  assert.equal(s.map.get(keys[0]).reason, 'all checks passed', 'the first write wins');
  const list = [rec('BANK-2:0', '2026-12-07T09:00:00.000Z'), r, r]; // R5: the list holds the record two times
  const shown = await verdictsForReader('BANK-2', list.map((v, i) => (i < 2 ? { ...v, checks: undefined } : v)), { readRecords: readFrom(s) });
  assert.deepEqual(ids(shown), ['BANK-2:0', 'BANK-2:1'], 'one row for the claim');
});

test('an old work item with a list and no records shows as before, the same object', async () => {
  const list = [rec('BANK-3:1', '2026-12-01T00:00:00.000Z'), rec('BANK-3:2', '2026-12-02T00:00:00.000Z')];
  list[0] = { ...list[0] };
  delete list[0].checks;
  assert.equal(mergeVerdicts(list, []), list);
  const shown = await verdictsForReader('BANK-3', list, { readRecords: async () => [] });
  assert.equal(shown, list);
  assert.equal(mergeVerdicts(null, []).length, 0, 'no list and no records: nothing');
  // A list entry with no claim id (older data) stays where it is.
  const old = [{ type: 'done', result: 'supported', at: '2026-11-01T00:00:00.000Z' }];
  assert.equal(mergeVerdicts(old, []), old);
});

test('a failed per-claim write throws: the verdict is not reported as stored, no list write, no audit event, no comment', async () => {
  const s = store();
  const sink = { property: 0, comments: [] };
  s.hooks.beforeSet = async (k) => { if (k.startsWith('verdict-record:')) throw new Error('storage unavailable'); };
  const deps = {
    store: s,
    env: () => ({ repo: null }),
    appendAudit: (e) => appendAudit(e, s),
    readAudit: (seq, count) => readAudit(seq, count, s),
    collectJira: async () => ({ key: 'BANK-4', type: 'Story', acceptanceCriteria: [], subtasks: [], links: [], labels: [] }),
    addVerdictProperty: async () => { sink.property += 1; },
    addComment: async (_k, text) => { sink.comments.push(text); },
    findComment: async (_k, marker) => sink.comments.some((c) => c.includes(marker)),
    releaseClaim: async () => {},
  };
  const claim = { id: 'BANK-4:1', type: 'fixed' };
  await assert.rejects(quiet(() => verifyClaim({ issueKey: 'BANK-4', claim }, deps)), /storage unavailable/);
  const progress = s.map.get(`claim-progress:${claim.id}`);
  assert.notEqual(progress?.steps?.property, true, 'the step is not marked done');
  assert.equal(sink.property, 0, 'no list write');
  assert.equal([...s.map.values()].filter((e) => e?.event === 'verdict').length, 0, 'no audit event');
  assert.equal(sink.comments.length, 0, 'no comment');
  // The retry of the queue, with the store back: one record, one list write, one event, one comment.
  s.hooks.beforeSet = null;
  await quiet(() => verifyClaim({ issueKey: 'BANK-4', claim }, deps));
  assert.equal([...s.map.keys()].filter((k) => k.startsWith('verdict-record:')).length, 1);
  assert.equal(sink.property, 1);
  assert.equal([...s.map.values()].filter((e) => e?.event === 'verdict').length, 1);
  assert.equal(sink.comments.length, 1);
});

test('a storage error that is not a conflict is thrown by writeVerdictRecord', async () => {
  const s = store();
  s.hooks.beforeSet = async () => { throw new Error('quota'); };
  await assert.rejects(writeVerdictRecord('BANK-5', rec('BANK-5:1'), s), /quota/);
  await assert.rejects(writeVerdictRecord('BANK-5', { ...rec('BANK-5:1'), at: 'not a time' }, s), /must have a time/);
});

test('the refused callers get the equal refusal, and no record is read for them', async () => {
  const s = store();
  await writeVerdictRecord('BANK-9', rec('BANK-9:1'), s);
  let reads = 0;
  const readRecords = async (k) => { reads += 1; return readFrom(s)(k); };
  const kv = { get: async () => null };
  const withRecords = await getVerdicts({ issueKey: 'BANK-9' }, { readProperty: async () => ({ visible: false }), store: kv, readRecords });
  const without = await getVerdicts({ issueKey: 'BANK-8' }, { readProperty: async () => ({ visible: false }), store: kv, readRecords });
  assert.deepEqual(withRecords, { ok: false, error: 'BANK-9 was not found, or you cannot see it' });
  assert.deepEqual(without, { ok: false, error: 'BANK-8 was not found, or you cannot see it' });
  assert.equal(reads, 0, 'no record is read before the browse check passes');
  // A caller who can see the work item gets the record that the list lost.
  const seen = await quiet(() => getVerdicts({ issueKey: 'BANK-9' }, { readProperty: async () => ({ visible: true, verdicts: [] }), store: kv, readRecords }));
  assert.deepEqual(seen.verdicts.map((v) => v.claimId), ['BANK-9:1']);
  assert.equal(reads, 1);
});

test('records are read for one work item only, newest first in key order, at most 50', async () => {
  const s = store();
  for (let i = 0; i < 60; i += 1) await writeVerdictRecord('BANK-1', rec(`BANK-1:${i}`, new Date(Date.parse('2026-12-01T00:00:00.000Z') + i * 60000).toISOString()), s);
  await writeVerdictRecord('BANK-10', rec('BANK-10:1'), s);
  let asked;
  const got = await readVerdictRecords('BANK-1', { query: async (prefix, limit) => { asked = { prefix, limit }; return s.query(prefix, limit); } });
  assert.deepEqual(asked, { prefix: 'verdict-record:BANK-1:', limit: RECORDS_READ });
  assert.equal(RECORDS_READ, 50);
  assert.equal(got.length, 50);
  assert.ok(got.every((r) => r.claimId.startsWith('BANK-1:')), 'no record of BANK-10');
  assert.equal(got.at(-1).claimId, 'BANK-1:59', 'the newest record is read');
  assert.equal(got[0].claimId, 'BANK-1:10', 'the oldest 10 are not read');
  assert.ok(recordKey('BANK-1', rec('X:2', '2026-12-08T00:00:00.000Z')) < recordKey('BANK-1', rec('X:1', '2026-12-07T00:00:00.000Z')), 'a newer record sorts first');
});

test('a store error on read gives the list alone', async () => {
  const list = [rec('BANK-6:1')];
  const shown = await quiet(() => verdictsForReader('BANK-6', list, { readRecords: async () => { throw new Error('storage unavailable'); } }));
  assert.equal(shown, list);
});

// U01, U04 and U12 through the real verifyClaim with a fixed clock: the verdicts, the list
// records, the audit events and the comments are the same as on the base of this change
// (origin/main f47dd64), byte for byte. The hashes were taken on the base.
const BASE = {
  U01: 'aeb678b607683cce3824a6b8a8a7efd093da3a7edbbb4592da2381e573ce1901',
  U04: '73ec2e6ef2094e8178c732eaa5d14913bc9cff88f18c31e6bba6592e41beac30',
  U12: 'cc908db562c95c299caac3fcafeeba45d3cf2471cc1fe7688b6734516d0e56aa',
};
for (const id of Object.keys(BASE)) {
  test(`${id}: replay verdicts, records, audit events and comments are unchanged byte for byte`, async () => {
    const { responses } = JSON.parse(readFileSync(fixturePath(id), 'utf8'));
    const comments = [];
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-07T00:00:00.000Z') });
    let r;
    try {
      r = await runCase(id, recordedFetch(responses), { deps: { addComment: async (_k, t) => { comments.push(t); return true; } } });
    } finally {
      mock.timers.reset();
    }
    const text = JSON.stringify({ verdicts: r.verdicts, records: r.records, audit: r.audit, comments });
    assert.equal(createHash('sha256').update(text).digest('hex'), BASE[id]);
  });
}
