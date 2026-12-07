// Review of 7 Dec 2026 (CG-04): addVerdictProperty (src/jira-evidence.js) reads the work item
// property aat.verdicts, adds one record and writes the list back. The lease fence of a claim
// (beforeWrite) runs between the read and the write, but it guards one claim only: two different
// claims on one work item each hold their own lease, so the fence stops neither.
//
// The Jira double holds the property. Claim A stops in its fence step, after its read and before
// its write: claim A reads the list; claim B reads the same list; B writes; A writes.
// The test asserts the ACTUAL result of the list alone, which still loses B: since the fix of
// 7 Dec the list is a cache, and the readers join it with the record of each claim in the app's
// store (test/verdict-record-per-claim.test.js shows both claims). docs/CLAIM-LEASE-LIMITS.md, R7.
// This is a unit test with a Jira double, not a proof on a live site.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import api from '@forge/api';
import { addVerdictProperty } from '../src/jira-evidence.js';

const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
const pathOf = (r) => r?.value_ ?? String(r);

// The property store of Jira for one work item: a GET gives the stored list, a PUT replaces it.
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

const rec = (claimId) => ({ claimId, type: 'done', result: 'supported', reason: 'all checks passed', at: '2026-12-07T10:00:00.000Z', checks: [{ name: 'x', status: 'pass' }] });
const ids = (list) => list.map((v) => v.claimId);

test('R7 (residual): A reads, B reads, B writes, A writes: the record of claim B is lost', async (t) => {
  const jira = jiraDouble(t, [rec('BANK-1:1')]);
  // A stops after its read, before its write: its fence step waits (and then passes: A holds its
  // own lease).
  const aRead = gate();
  const aWrite = gate();
  const a = addVerdictProperty('BANK-1', rec('BANK-1:2'), { beforeWrite: async () => { aRead.open(); await aWrite.p; } });
  await aRead.p;
  // B reads the same list (A has not written), and B writes first.
  const b = await addVerdictProperty('BANK-1', rec('BANK-1:3'), { beforeWrite: async () => {} });
  assert.equal(b, true, 'B reports its write as done');
  assert.deepEqual(ids(jira.state.value), ['BANK-1:1', 'BANK-1:3'], 'after B: B is in the list');
  // A writes the list it read before B wrote.
  aWrite.open();
  assert.equal(await a, true, 'A reports its write as done');
  const after = ids(jira.state.value);
  assert.deepEqual(after, ['BANK-1:1', 'BANK-1:2'], 'the actual result: B is gone');
  assert.ok(!after.includes('BANK-1:3'), 'RESIDUAL: claim B is lost from aat.verdicts');
  assert.equal(jira.state.puts, 2);
});

test('R7: what the panel shows from that list: claim A one time, claim B no time', async (t) => {
  const jira = jiraDouble(t, []);
  const aRead = gate();
  const aWrite = gate();
  const a = addVerdictProperty('BANK-2', rec('BANK-2:1'), { beforeWrite: async () => { aRead.open(); await aWrite.p; } });
  await aRead.p;
  await addVerdictProperty('BANK-2', rec('BANK-2:2'));
  aWrite.open();
  await a;
  // The panel (getPanel in src/resolvers.js, the list in src/frontend/panel.jsx) draws one row
  // for each entry of the property, newest first, at most 10. It does not join entries by claim id.
  const rows = [...jira.state.value].reverse().slice(0, 10).map((v) => v.claimId);
  const times = (id) => rows.filter((r) => r === id).length;
  assert.equal(times('BANK-2:1'), 1, 'claim A: one row');
  assert.equal(times('BANK-2:2'), 0, 'claim B: no row (RESIDUAL)');
});

test('the same two claims one after the other keep both records, each one time', async (t) => {
  const jira = jiraDouble(t, []);
  await addVerdictProperty('BANK-3', rec('BANK-3:1'));
  await addVerdictProperty('BANK-3', rec('BANK-3:2'));
  assert.deepEqual(ids(jira.state.value), ['BANK-3:1', 'BANK-3:2']);
  assert.equal(jira.state.value[0].checks, undefined, 'only the newest record keeps its checks');
  assert.ok(Array.isArray(jira.state.value[1].checks));
});

test('a fence that throws between the read and the write stops the write (the R6 fix), for one claim only', async (t) => {
  const jira = jiraDouble(t, [rec('BANK-4:1')]);
  await assert.rejects(addVerdictProperty('BANK-4', rec('BANK-4:2'), { beforeWrite: async () => { throw new Error('lease lost'); } }), /lease lost/);
  assert.deepEqual(ids(jira.state.value), ['BANK-4:1'], 'nothing written');
  assert.equal(jira.state.puts, 0);
});
