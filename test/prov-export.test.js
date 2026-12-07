// The PROV export of the audit chain (src/prov-export.js) on the replayed judge cases U01, U04 and
// U12 (scripts/judge-live.mjs), and on chains that are broken on purpose. The export only reads:
// the events, the verdict records and the hash chain are the same before and after.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CASES, fixturePath, recordedFetch, runCase } from '../scripts/judge-live.mjs';
import { canonical, nextEvent, verifyChain } from '../src/audit.js';
import { checkProv, provExport } from '../src/prov-export.js';

const replay = async (id) => runCase(id, recordedFetch(JSON.parse(readFileSync(fixturePath(id), 'utf8')).responses));
const exportOf = (id, events) => provExport({ issueKey: CASES[id].key, events });
const ofType = (doc, t) => Object.keys(doc.entity).filter((k) => doc.entity[k]['prov:type'] === t);
const rels = (doc, name) => Object.values(doc[name] ?? {});

// A new chain from changed event bodies, with correct hashes: the export must find the fault in
// the records, not in the hashes.
function rechain(events, change) {
  let prev = null;
  return events.map((e) => {
    const { actor, event, data, at } = change(structuredClone(e)) ?? e;
    prev = nextEvent(prev, { actor, event, data, at });
    return prev;
  });
}

function deepFreeze(v) {
  if (v && typeof v === 'object') {
    for (const x of Object.values(v)) deepFreeze(x);
    Object.freeze(v);
  }
  return v;
}

const EXPECT = {
  U01: { verdicts: ['supported'], signoffs: 0 },
  U04: { verdicts: ['contradicted'], signoffs: 0 },
  U12: { verdicts: ['cannot_verify', 'supported'], signoffs: 1 },
};

for (const id of Object.keys(EXPECT)) {
  test(`PROV export of ${id}: the checker passes and the graph has the recorded steps`, async () => {
    const { audit, records } = await replay(id);
    const doc = exportOf(id, audit);
    assert.deepEqual(checkProv(doc), { ok: true, problems: [] });
    assert.equal(doc.entity['aat:audit-chain']['aat:chainVerified'], true);
    assert.deepEqual(doc.entity['aat:audit-chain']['aat:eventsNotMapped'], {});
    const verdicts = ofType(doc, 'aat:Verdict');
    assert.deepEqual(verdicts.map((v) => doc.entity[v]['aat:result']), EXPECT[id].verdicts);
    assert.equal(ofType(doc, 'aat:EvidenceRecord').length, EXPECT[id].verdicts.length);
    assert.equal(ofType(doc, 'aat:AcceptanceCriteriaRecord').length, 1);
    assert.equal(ofType(doc, 'aat:PullRequestLink').length, 1);
    assert.equal(ofType(doc, 'aat:SignOffRecord').length, EXPECT[id].signoffs);
    // The evidence hash and the commits are the ones of the stored verdict records.
    verdicts.forEach((v, i) => {
      assert.equal(doc.entity[v]['aat:evidenceHash'], records[i].evidenceHash);
      assert.equal(doc.entity[v]['aat:headSha'], records[i].headSha);
      assert.equal(doc.entity[v]['aat:mergeSha'], records[i].mergeSha);
    });
    // Each named check of each verdict is an entity, and the evidence record derives from it.
    const checks = ofType(doc, 'aat:CheckResult');
    assert.equal(checks.length, records.reduce((s, r) => s + r.checks.length, 0));
    // Two people: account A (recorder, linker and, in U12, signer) and the claimant.
    const persons = Object.entries(doc.agent).filter(([, a]) => a['prov:type'].$ === 'prov:Person');
    assert.deepEqual(persons.map(([k, a]) => [k, a['aat:roles']]), [
      ['aat:person-1', id === 'U12' ? ['linker', 'recorder', 'signer'] : ['linker', 'recorder']],
      ['aat:person-2', ['claimant']],
    ]);
    assert.ok(doc.agent['aat:verifier.2']);
    assert.equal(doc.agent['aat:verifier.2']['aat:version'], 'verifier/2');
    assert.ok(rels(doc, 'actedOnBehalfOf').some((r) => r['prov:delegate'] === 'aat:verifier.2' && r['prov:responsible'] === 'aat:app'));
    // No advice is recorded in these cases, so there is no advice agent.
    assert.equal(doc.agent['aat:advice-agent'], undefined);
  });
}

test('PROV export of U12: the second run used the sign-off, and the signer is not the claimant', async () => {
  const { audit } = await replay('U12');
  const doc = exportOf('U12', audit);
  const [signoff] = Object.keys(doc.activity).filter((k) => doc.activity[k]['prov:type'] === 'aat:SignOff');
  const signer = rels(doc, 'wasAssociatedWith').find((r) => r['prov:activity'] === signoff)['prov:agent'];
  assert.equal(signer, 'aat:person-1');
  // The sign-off read the first verdict and the merge commit.
  const read = rels(doc, 'used').filter((r) => r['prov:activity'] === signoff).map((r) => r['prov:entity']);
  assert.deepEqual(read, ['aat:verdict-BANK-13.1', `aat:commit-${doc.entity['aat:verdict-BANK-13.1']['aat:mergeSha']}`]);
  const second = rels(doc, 'used').filter((r) => r['prov:activity'] === 'aat:verification-run-BANK-13.2').map((r) => r['prov:entity']);
  assert.ok(second.includes(`aat:sign-off-record-${doc.activity[signoff]['aat:auditSeq']}`));
  const first = rels(doc, 'used').filter((r) => r['prov:activity'] === 'aat:verification-run-BANK-13.1').map((r) => r['prov:entity']);
  assert.ok(!first.some((e) => e.startsWith('aat:sign-off-record-')));
});

test('PROV export: no account id, no typed reason and no email; the same input gives the same document', async () => {
  for (const id of Object.keys(EXPECT)) {
    const { audit } = await replay(id);
    const text = JSON.stringify(exportOf(id, audit));
    assert.doesNotMatch(text, /judge-account/);
    assert.doesNotMatch(text, /@/);
    assert.doesNotMatch(text, /judge PR of the case/);
    assert.doesNotMatch(text, /the money rule of the change is right/);
    // Check reasons are left out: they can name an account id.
    assert.doesNotMatch(text, /linked by/);
    assert.equal(text, JSON.stringify(exportOf(id, structuredClone(audit))));
  }
});

test('PROV export: an account id in a verdict reason becomes the pseudonym', async () => {
  const { audit } = await replay('U01');
  const events = rechain(audit, (e) => {
    if (e.event === 'verdict') e.data.reason = 'a check named judge-account-a and judge-account-b';
    return e;
  });
  const doc = exportOf('U01', events);
  assert.equal(doc.entity['aat:verdict-BANK-10.1']['aat:reason'], 'a check named person-1 and person-2');
  assert.equal(checkProv(doc).ok, true);
});

test('PROV export changes nothing: the events, the verdict records and the hash chain are byte-identical', async () => {
  for (const id of Object.keys(EXPECT)) {
    const { audit, records } = await replay(id);
    const before = { events: canonical(audit), records: canonical(records), head: verifyChain(audit).head };
    // A frozen input: any write to it throws.
    exportOf(id, deepFreeze(audit));
    checkProv(exportOf(id, audit));
    assert.equal(canonical(audit), before.events);
    assert.equal(canonical(records), before.records);
    assert.equal(verifyChain(audit).head, before.head);
  }
});

test('broken chain: a removed evidence event is a sequence gap and a verdict with no evidence record', async () => {
  const { audit } = await replay('U12');
  const first = audit.find((e) => e.event === 'done_evidence');
  const doc = exportOf('U12', audit.filter((e) => e !== first));
  const { ok, problems } = checkProv(doc);
  assert.equal(ok, false);
  assert.ok(problems.includes(`audit chain not verified: sequence gap at seq ${first.seq + 1}`), problems.join('\n'));
  assert.ok(problems.includes('aat:verdict-BANK-13.1: derives from 0 evidence records, not 1'), problems.join('\n'));
  assert.ok(!problems.some((p) => p.includes('BANK-13.2')), problems.join('\n'));
});

test('broken chain: a changed stored verdict does not match its hash', async () => {
  const { audit } = await replay('U04');
  const events = structuredClone(audit);
  events.find((e) => e.event === 'verdict').data.result = 'supported';
  const { ok, problems } = checkProv(exportOf('U04', events));
  assert.equal(ok, false);
  assert.ok(problems.some((p) => /hash mismatch/.test(p)), problems.join('\n'));
  assert.ok(problems.includes('aat:verdict-BANK-11.1: the stored event does not match its hash'), problems.join('\n'));
});

test('broken chain: a verdict whose evidence hash differs from the evidence record', async () => {
  const { audit } = await replay('U01');
  const events = rechain(audit, (e) => {
    if (e.event === 'verdict') e.data.evidenceHash = '0'.repeat(64);
    return e;
  });
  const { ok, problems } = checkProv(exportOf('U01', events));
  assert.equal(ok, false);
  assert.deepEqual(problems, ['aat:verdict-BANK-10.1: the evidence hash does not match aat:evidence-BANK-10.1']);
});

test('broken chain: a sign-off by the claimant is found', async () => {
  const { audit } = await replay('U12');
  const events = rechain(audit, (e) => {
    if (e.event === 'change.signed_off') e.actor = 'judge-account-b';
    return e;
  });
  const { ok, problems } = checkProv(exportOf('U12', events));
  assert.equal(ok, false);
  assert.ok(problems.some((p) => /aat:sign-off-4: the signer is the claimant of aat:verdict-BANK-13.1/.test(p)), problems.join('\n'));
});

test('broken chain: a run with no criteria record and no merge commit is found', async () => {
  const { audit } = await replay('U01');
  const events = rechain(audit.filter((e) => e.event !== 'acs.recorded'), (e) => {
    if (e.event === 'verdict') e.data.mergeSha = null;
    return e;
  });
  const doc = exportOf('U01', events);
  // The run still uses the merge commit of the evidence record; take it out of the export.
  for (const [k, r] of Object.entries(doc.used)) if (r['prov:entity'].startsWith('aat:commit-') && doc.entity[r['prov:entity']]['aat:roles'].includes('merge')) delete doc.used[k];
  const { problems } = checkProv(doc);
  assert.ok(problems.includes('aat:verification-run-BANK-10.1: used no acceptance-criteria record'), problems.join('\n'));
  assert.ok(problems.some((p) => /did not use the merge commit/.test(p)), problems.join('\n'));
});

test('advice is recorded with its agent and never derives a verdict; a derivation from advice is found', async () => {
  const { audit } = await replay('U01');
  const events = rechain(audit, (e) => {
    if (e.event === 'verdict') e.data.advice = [{ label: 'advice from a model, not counted', hunk: 'P1:H1', file: 'a.py', line: 3, quote: null, severity: 'note', ac: null, text: 'The rounding is off.' }];
    return e;
  });
  const doc = exportOf('U01', events);
  assert.deepEqual(checkProv(doc), { ok: true, problems: [] });
  assert.ok(doc.agent['aat:advice-agent']);
  const fromAdvice = rels(doc, 'wasDerivedFrom').filter((r) => r['prov:usedEntity'] === 'aat:advice-BANK-10.1-1');
  assert.deepEqual(fromAdvice.map((r) => r['prov:generatedEntity']), ['aat:verdict-comment-BANK-10.1']);
  // The advice text is not in the export.
  assert.doesNotMatch(JSON.stringify(doc), /rounding/);
  doc.wasDerivedFrom['_:bad'] = { 'prov:generatedEntity': 'aat:verdict-BANK-10.1', 'prov:usedEntity': 'aat:advice-BANK-10.1-1' };
  assert.deepEqual(checkProv(doc).problems, ['aat:verdict-BANK-10.1: derives from advice aat:advice-BANK-10.1-1']);
});

test('broken chain: a cycle and a relation to a node that does not exist are found', async () => {
  const { audit } = await replay('U01');
  const doc = exportOf('U01', audit);
  doc.wasDerivedFrom['_:loop'] = { 'prov:generatedEntity': 'aat:criteria-0', 'prov:usedEntity': 'aat:verdict-BANK-10.1' };
  doc.used['_:ghost'] = { 'prov:activity': 'aat:verification-run-BANK-10.1', 'prov:entity': 'aat:nothing' };
  const { ok, problems } = checkProv(doc);
  assert.equal(ok, false);
  assert.ok(problems.some((p) => p.startsWith('cycle: ') && p.includes('aat:criteria-0') && p.includes('aat:verdict-BANK-10.1')), problems.join('\n'));
  assert.ok(problems.includes('used _:ghost: aat:nothing does not exist'), problems.join('\n'));
});

test('PROV export maps only the events of the asked work item, and counts the events it does not map', async () => {
  const { audit } = await replay('U01');
  let prev = audit.at(-1);
  const extra = [
    { actor: 'judge-account-c', event: 'acs.recorded', data: { key: 'OTHER-1', acHash: 'x' }, at: '2026-12-07T00:00:00.000Z' },
    { actor: 'judge-account-a', event: 'requirement.approved', data: { key: 'BANK-10', reason: 'fine' }, at: '2026-12-07T00:00:01.000Z' },
  ].map((e) => (prev = nextEvent(prev, e)));
  const doc = exportOf('U01', [...audit, ...extra]);
  assert.equal(checkProv(doc).ok, true);
  assert.deepEqual(doc.entity['aat:audit-chain']['aat:eventsNotMapped'], { 'requirement.approved': 1 });
  assert.equal(ofType(doc, 'aat:AcceptanceCriteriaRecord').length, 1);
  assert.doesNotMatch(JSON.stringify(doc), /judge-account|OTHER-1/);
});
