// W3C PROV export of the audit chain of one work item (PROV-DM, serialised as PROV-JSON).
// Pure functions: the input is the stored audit events, and the output is plain JSON. Nothing is
// read or written here, and the input is not changed. The export records what the app recorded.
// It is not a proof that the work is correct.
//
// Privacy: the export holds no account id, no display name, no site name and no email. A person is
// a pseudonym of this export only (person-1, person-2, in order of first appearance) with role
// labels (claimant, recorder, linker, signer). Text that a person typed (a link reason, a sign-off
// reason) is not in the export. Check reasons are not in the export, because they can name an
// account id. A verdict reason is code text; each account id in it becomes its pseudonym.

import { canonical, sha256, verifyChain } from './audit.js';
import { ACS_EVENT } from './approvals.js';

export const PROV_NS = 'urn:agile-team:prov:';
const VERIFIER_ACTOR = 'team-lead-verifier';
const ADVICE_ACTORS = new Set(['code-reviewer']);
const SIGNOFF_EVENT = 'change.signed_off';
const PR_LINK_EVENT = 'pr.linked';

const q = (type) => ({ $: type, type: 'prov:QUALIFIED_NAME' });
const local = (s) => String(s).replace(/[^A-Za-z0-9._-]/g, '.');
const eventKey = (e) => e?.data?.issueKey ?? e?.data?.key ?? null;
const hashOk = (e) => {
  if (!e || typeof e !== 'object' || typeof e.hash !== 'string') return false;
  const { hash, ...body } = e;
  return sha256(canonical(body)) === hash;
};

// Pseudonyms for the people of one export. The same account id gives the same pseudonym.
function people() {
  const ids = new Map();
  const roles = new Map();
  return {
    agent(accountId, role) {
      if (typeof accountId !== 'string' || !accountId) return null;
      if (!ids.has(accountId)) ids.set(accountId, `aat:person-${ids.size + 1}`);
      const id = ids.get(accountId);
      if (!roles.has(id)) roles.set(id, new Set());
      roles.get(id).add(role);
      return id;
    },
    // Each known account id in a code text becomes its pseudonym.
    scrub(text) {
      let out = String(text ?? '');
      for (const [accountId, id] of [...ids].sort((a, b) => b[0].length - a[0].length)) {
        out = out.split(accountId).join(id.slice(4));
      }
      return out;
    },
    roles,
  };
}

// The PROV-JSON document for one work item. `events` is the whole audit chain in order (so its hash
// links can be checked); only the events of `issueKey` are mapped.
export function provExport({ issueKey, events }) {
  const all = Array.isArray(events) ? events : [];
  const chain = verifyChain(all);
  const mine = all.filter((e) => e && eventKey(e) === issueKey);
  const doc = {
    prefix: { aat: PROV_NS },
    entity: {}, activity: {}, agent: {},
    used: {}, wasGeneratedBy: {}, wasDerivedFrom: {}, wasAssociatedWith: {}, wasAttributedTo: {}, actedOnBehalfOf: {},
  };
  let n = 0;
  const rel = (kind, body) => { n += 1; doc[kind][`_:r${n}`] = body; };
  const used = (activity, entity, time) => rel('used', { 'prov:activity': activity, 'prov:entity': entity, ...(time ? { 'prov:time': time } : {}) });
  const generated = (entity, activity, time) => rel('wasGeneratedBy', { 'prov:entity': entity, 'prov:activity': activity, ...(time ? { 'prov:time': time } : {}) });
  const derived = (gen, src) => rel('wasDerivedFrom', { 'prov:generatedEntity': gen, 'prov:usedEntity': src });
  const associated = (activity, agent, role) => rel('wasAssociatedWith', { 'prov:activity': activity, 'prov:agent': agent, ...(role ? { 'prov:role': role } : {}) });
  const attributed = (entity, agent) => rel('wasAttributedTo', { 'prov:entity': entity, 'prov:agent': agent });
  const ev = (e) => ({ 'aat:auditSeq': e.seq, 'aat:auditHash': e.hash, 'aat:eventHashMatches': hashOk(e) });
  const ppl = people();

  doc.agent['aat:app'] = { 'prov:type': q('prov:SoftwareAgent'), 'prov:label': 'agile-team' };
  doc.entity['aat:audit-chain'] = {
    'prov:label': 'the audit hash chain of the app',
    'aat:chainVerified': chain.ok,
    ...(chain.ok ? { 'aat:length': chain.length, 'aat:head': chain.head } : { 'aat:brokenAt': chain.at ?? null, 'aat:reason': chain.reason }),
    'aat:eventsOfThisItem': mine.length,
  };

  // The newest entity of a kind that an event before `seq` made.
  const latest = { criteria: [], prLink: [], verdict: [] };
  const before = (list, seq) => list.filter((x) => x.seq < seq).at(-1) ?? null;
  const commit = (sha, role) => {
    if (typeof sha !== 'string' || !sha) return null;
    const id = `aat:commit-${local(sha)}`;
    doc.entity[id] ??= { 'prov:type': 'aat:Commit', 'aat:sha': sha, 'aat:roles': [] };
    if (!doc.entity[id]['aat:roles'].includes(role)) doc.entity[id]['aat:roles'].push(role);
    return id;
  };
  const verifier = (version) => {
    const id = `aat:${local(version ?? 'verifier.unknown')}`;
    if (!doc.agent[id]) {
      doc.agent[id] = { 'prov:type': q('prov:SoftwareAgent'), 'prov:label': 'verifier', 'aat:version': version ?? null };
      rel('actedOnBehalfOf', { 'prov:delegate': id, 'prov:responsible': 'aat:app' });
    }
    return id;
  };
  const adviceAgent = () => {
    if (!doc.agent['aat:advice-agent']) {
      doc.agent['aat:advice-agent'] = { 'prov:type': q('prov:SoftwareAgent'), 'prov:label': 'advice from a model, not counted' };
      rel('actedOnBehalfOf', { 'prov:delegate': 'aat:advice-agent', 'prov:responsible': 'aat:app' });
    }
    return 'aat:advice-agent';
  };
  const evidenceByClaim = new Map();
  const notMapped = {};

  // Pass 1: pseudonyms in order of first appearance, so that a verdict reason can be scrubbed.
  for (const e of mine) {
    if (e.event === ACS_EVENT) ppl.agent(e.actor, 'recorder');
    else if (e.event === PR_LINK_EVENT) ppl.agent(e.actor, 'linker');
    else if (e.event === SIGNOFF_EVENT) ppl.agent(e.actor, 'signer');
    else if (e.event === 'verdict' && e.actor === VERIFIER_ACTOR) ppl.agent(e.data?.claimant, 'claimant');
  }
  for (const e of mine) if (e.event === 'done_evidence' && e.actor === VERIFIER_ACTOR) evidenceByClaim.set(e.data?.claimId, e);

  for (const e of mine) {
    const d = e.data ?? {};
    if (e.event === ACS_EVENT) {
      const act = `aat:record-criteria-${e.seq}`;
      const ent = `aat:criteria-${e.seq}`;
      doc.activity[act] = { 'prov:type': 'aat:RecordCriteria', 'prov:endTime': e.at ?? null, ...ev(e) };
      doc.entity[ent] = { 'prov:type': 'aat:AcceptanceCriteriaRecord', 'aat:acHash': d.acHash ?? null, ...(Array.isArray(d.marks) ? { 'aat:marks': d.marks } : {}), ...ev(e) };
      associated(act, ppl.agent(e.actor, 'recorder'), 'aat:recorder');
      generated(ent, act, e.at);
      attributed(ent, ppl.agent(e.actor, 'recorder'));
      latest.criteria.push({ seq: e.seq, id: ent });
    } else if (e.event === PR_LINK_EVENT) {
      const act = `aat:link-pr-${e.seq}`;
      const ent = `aat:pr-link-${e.seq}`;
      const pr = `aat:pr-${local(d.repo)}-${d.prNumber}`;
      doc.entity[pr] ??= { 'prov:type': 'aat:PullRequest', 'aat:repo': d.repo ?? null, 'aat:number': d.prNumber ?? null };
      doc.activity[act] = { 'prov:type': 'aat:LinkPullRequest', 'prov:endTime': e.at ?? null, ...ev(e) };
      doc.entity[ent] = { 'prov:type': 'aat:PullRequestLink', 'aat:repo': d.repo ?? null, 'aat:number': d.prNumber ?? null, ...ev(e) };
      associated(act, ppl.agent(e.actor, 'linker'), 'aat:linker');
      used(act, pr);
      generated(ent, act, e.at);
      derived(ent, pr);
      latest.prLink.push({ seq: e.seq, id: ent, pr, prNumber: d.prNumber });
    } else if (e.event === SIGNOFF_EVENT) {
      const act = `aat:sign-off-${e.seq}`;
      const ent = `aat:sign-off-record-${e.seq}`;
      const signer = ppl.agent(e.actor, 'signer');
      doc.activity[act] = { 'prov:type': 'aat:SignOff', 'prov:endTime': e.at ?? null, ...ev(e) };
      doc.entity[ent] = { 'prov:type': 'aat:SignOffRecord', 'aat:sha': d.sha ?? null, ...ev(e) };
      associated(act, signer, 'aat:signer');
      // The sign-off button reads the latest done verdict and names its merge commit.
      const read = before(latest.verdict.filter((v) => v.type === 'done'), e.seq);
      if (read) used(act, read.id);
      const merge = commit(d.sha, 'merge');
      if (merge) used(act, merge);
      generated(ent, act, e.at);
      attributed(ent, signer);
    } else if (e.event === 'verdict' && e.actor === VERIFIER_ACTOR) {
      const claimId = d.claimId;
      const tag = local(claimId);
      const run = `aat:verification-run-${tag}`;
      const claiming = `aat:claiming-${tag}`;
      const claimEnt = `aat:claim-${tag}`;
      const verdict = `aat:verdict-${tag}`;
      const comment = `aat:verdict-comment-${tag}`;
      const claimant = ppl.agent(d.claimant, 'claimant');
      const agent = verifier(d.checker);
      // The claim is a Jira comment; the chain keeps its id and its type, not its text.
      doc.activity[claiming] = { 'prov:type': 'aat:Claim', 'aat:claimType': d.type ?? null };
      doc.entity[claimEnt] = { 'prov:type': 'aat:Claim', 'aat:claimId': claimId, 'aat:claimType': d.type ?? null };
      if (claimant) {
        associated(claiming, claimant, 'aat:claimant');
        attributed(claimEnt, claimant);
      }
      generated(claimEnt, claiming);
      doc.activity[run] = { 'prov:type': 'aat:VerificationRun', 'prov:endTime': d.at ?? null };
      associated(run, agent, 'aat:verifier');
      used(run, claimEnt);
      const criteria = before(latest.criteria, e.seq);
      if (criteria) used(run, criteria.id);
      const link = before(latest.prLink, e.seq);
      if (link) used(run, link.id);
      const evidence = evidenceByClaim.get(claimId) ?? null;
      const head = commit(evidence?.data?.headSha ?? d.headSha, 'head');
      const merge = commit(evidence?.data?.mergeSha ?? d.mergeSha, 'merge');
      if (head) used(run, head);
      if (merge) used(run, merge);
      // A sign-off counts in this run when the evidence record names its audit event.
      for (const h of evidence?.data?.humanDecisions ?? []) {
        if (Number.isInteger(h?.seq) && doc.entity[`aat:sign-off-record-${h.seq}`]) used(run, `aat:sign-off-record-${h.seq}`);
      }
      doc.entity[verdict] = {
        'prov:type': 'aat:Verdict', 'aat:claimId': claimId, 'aat:claimType': d.type ?? null, 'aat:result': d.result ?? null,
        'aat:reason': ppl.scrub(d.reason), 'aat:checker': d.checker ?? null, 'aat:headSha': d.headSha ?? null,
        'aat:mergeSha': d.mergeSha ?? null, 'aat:evidenceHash': d.evidenceHash ?? null, ...ev(e),
      };
      generated(verdict, run, d.at);
      attributed(verdict, agent);
      // Each named check result. The verdict view reads them; the evidence record keeps them.
      const checkIds = [];
      for (const c of Array.isArray(d.checks) ? d.checks : []) {
        if (!c?.name) continue;
        const id = `aat:check-${tag}-${local(c.name)}`;
        if (doc.entity[id]) continue;
        doc.entity[id] = { 'prov:type': 'aat:CheckResult', 'aat:name': c.name, 'aat:status': c.status ?? null, ...(c.advisory ? { 'aat:advisory': true } : {}) };
        generated(id, run, d.at);
        checkIds.push(id);
      }
      if (evidence) {
        const evId = `aat:evidence-${tag}`;
        doc.entity[evId] = {
          'prov:type': 'aat:EvidenceRecord', 'aat:hash': evidence.data?.hash ?? null, 'aat:codeWork': evidence.data?.codeWork ?? null,
          'aat:headSha': evidence.data?.headSha ?? null, 'aat:mergeSha': evidence.data?.mergeSha ?? null,
          'aat:ciRunUrl': evidence.data?.ciRunUrl ?? null, ...ev(evidence),
        };
        generated(evId, run, evidence.at);
        attributed(evId, agent);
        for (const c of checkIds) derived(evId, c);
        derived(verdict, evId);
      } else {
        for (const c of checkIds) derived(verdict, c);
      }
      // The comment is in Jira, not in the chain: its marker is known, its text is not stored.
      doc.entity[comment] = { 'prov:type': 'aat:VerdictComment', 'aat:marker': `[verdict ${claimId}]`, 'aat:textInChain': false };
      generated(comment, run);
      derived(comment, verdict);
      if (evidence) derived(comment, `aat:evidence-${tag}`);
      // Advice is shown in the comment. It never derives a verdict, a check or an evidence record.
      (Array.isArray(d.advice) ? d.advice : []).forEach((a, i) => {
        const id = `aat:advice-${tag}-${i + 1}`;
        doc.entity[id] = { 'prov:type': 'aat:Advice', 'prov:label': 'advice from a model, not counted', 'aat:severity': a?.severity ?? null, 'aat:hunk': a?.hunk ?? null };
        attributed(id, adviceAgent());
        derived(comment, id);
      });
      latest.verdict.push({ seq: e.seq, id: verdict, type: d.type, claimant });
    } else if (e.event === 'done_evidence' && e.actor === VERIFIER_ACTOR) {
      // Mapped with its verdict above.
    } else if (e.event === 'review' && ADVICE_ACTORS.has(e.actor)) {
      const id = `aat:review-${e.seq}`;
      doc.entity[id] = { 'prov:type': 'aat:Advice', 'prov:label': 'stored review, advice from a model, not counted', 'aat:outcome': d.outcome ?? null, 'aat:prNumber': d.prNumber ?? null, ...ev(e) };
      attributed(id, adviceAgent());
    } else {
      notMapped[e.event] = (notMapped[e.event] ?? 0) + 1;
    }
  }
  // An evidence record with no verdict event: it stays in the export, with no run.
  for (const [claimId, evidence] of evidenceByClaim) {
    const evId = `aat:evidence-${local(claimId)}`;
    if (!doc.entity[evId]) doc.entity[evId] = { 'prov:type': 'aat:EvidenceRecord', 'aat:hash': evidence.data?.hash ?? null, ...ev(evidence) };
  }
  for (const [id, roles] of ppl.roles) {
    doc.agent[id] = { 'prov:type': q('prov:Person'), 'aat:roles': [...roles].sort() };
  }
  doc.entity['aat:audit-chain']['aat:eventsNotMapped'] = notMapped;
  for (const k of Object.keys(doc)) if (k !== 'prefix' && Object.keys(doc[k]).length === 0) delete doc[k];
  return doc;
}

const kind = (doc, id) => doc.entity?.[id]?.['prov:type'] ?? doc.activity?.[id]?.['prov:type'] ?? null;
const rels = (doc, name) => Object.values(doc[name] ?? {});

// Checks the structure of an export. Returns { ok, problems }. It checks what the export records;
// it does not check that a verdict is right.
export function checkProv(doc) {
  const problems = [];
  const entities = doc?.entity ?? {};
  const ofType = (t) => Object.keys(entities).filter((id) => entities[id]['prov:type'] === t);
  const derivedFrom = (id) => rels(doc, 'wasDerivedFrom').filter((r) => r['prov:generatedEntity'] === id).map((r) => r['prov:usedEntity']);
  const generatedBy = (id) => rels(doc, 'wasGeneratedBy').filter((r) => r['prov:entity'] === id).map((r) => r['prov:activity']);
  const usedBy = (act) => rels(doc, 'used').filter((r) => r['prov:activity'] === act).map((r) => r['prov:entity']);

  const chain = entities['aat:audit-chain'];
  if (!chain || chain['aat:chainVerified'] !== true) problems.push(`audit chain not verified${chain?.['aat:reason'] ? `: ${chain['aat:reason']} at seq ${chain['aat:brokenAt']}` : ''}`);
  for (const [id, e] of Object.entries(entities)) {
    if (e['aat:eventHashMatches'] === false) problems.push(`${id}: the stored event does not match its hash`);
  }
  for (const [id, a] of Object.entries(doc?.activity ?? {})) {
    if (a['aat:eventHashMatches'] === false) problems.push(`${id}: the stored event does not match its hash`);
  }

  // 1. Each done verdict derives from exactly one evidence record, with the same hash.
  for (const v of ofType('aat:Verdict')) {
    const ev = derivedFrom(v).filter((s) => kind(doc, s) === 'aat:EvidenceRecord');
    if (entities[v]['aat:claimType'] === 'done') {
      if (ev.length !== 1) problems.push(`${v}: derives from ${ev.length} evidence records, not 1`);
      else if (entities[ev[0]]['aat:hash'] !== entities[v]['aat:evidenceHash']) problems.push(`${v}: the evidence hash does not match ${ev[0]}`);
    }
  }
  // 2. Each evidence record was generated by exactly one verification run, which used the
  //    criteria record and the commits that the record names.
  for (const ev of ofType('aat:EvidenceRecord')) {
    const runs = generatedBy(ev).filter((a) => kind(doc, a) === 'aat:VerificationRun');
    if (runs.length !== 1) {
      problems.push(`${ev}: generated by ${runs.length} verification runs, not 1`);
      continue;
    }
    const inputs = usedBy(runs[0]);
    if (!inputs.some((i) => kind(doc, i) === 'aat:AcceptanceCriteriaRecord')) problems.push(`${runs[0]}: used no acceptance-criteria record`);
    for (const role of ['headSha', 'mergeSha']) {
      const sha = entities[ev][`aat:${role}`];
      if (sha && !inputs.some((i) => kind(doc, i) === 'aat:Commit' && entities[i]['aat:sha'] === sha)) problems.push(`${runs[0]}: did not use the ${role === 'headSha' ? 'head' : 'merge'} commit ${sha.slice(0, 7)}`);
    }
  }
  // 3. A sign-off is associated with a person who is not the claimant of the verdict it read.
  const assoc = (act) => rels(doc, 'wasAssociatedWith').filter((r) => r['prov:activity'] === act).map((r) => r['prov:agent']);
  const claimantOf = (verdictId) => {
    const run = generatedBy(verdictId)[0];
    const claim = usedBy(run).find((i) => kind(doc, i) === 'aat:Claim');
    return rels(doc, 'wasAttributedTo').find((r) => r['prov:entity'] === claim)?.['prov:agent'] ?? null;
  };
  for (const [act, a] of Object.entries(doc?.activity ?? {})) {
    if (a['prov:type'] !== 'aat:SignOff') continue;
    const signers = assoc(act);
    if (signers.length !== 1) {
      problems.push(`${act}: associated with ${signers.length} agents, not 1`);
      continue;
    }
    if (doc.agent?.[signers[0]]?.['prov:type']?.$ !== 'prov:Person') problems.push(`${act}: the signer is not a person`);
    for (const v of usedBy(act).filter((i) => kind(doc, i) === 'aat:Verdict')) {
      if (claimantOf(v) === signers[0]) problems.push(`${act}: the signer is the claimant of ${v}`);
    }
  }
  // 4. Advice never derives a verdict, a check result or an evidence record.
  for (const r of rels(doc, 'wasDerivedFrom')) {
    if (kind(doc, r['prov:usedEntity']) === 'aat:Advice' && ['aat:Verdict', 'aat:CheckResult', 'aat:EvidenceRecord'].includes(kind(doc, r['prov:generatedEntity']))) {
      problems.push(`${r['prov:generatedEntity']}: derives from advice ${r['prov:usedEntity']}`);
    }
  }
  // 5. No cycle: an edge goes from a thing to what it came from (derived from, generated by, used).
  const edges = new Map();
  const add = (a, b) => { if (!edges.has(a)) edges.set(a, []); edges.get(a).push(b); };
  for (const r of rels(doc, 'wasDerivedFrom')) add(r['prov:generatedEntity'], r['prov:usedEntity']);
  for (const r of rels(doc, 'wasGeneratedBy')) add(r['prov:entity'], r['prov:activity']);
  for (const r of rels(doc, 'used')) add(r['prov:activity'], r['prov:entity']);
  const state = new Map();
  const visit = (node, path) => {
    state.set(node, 1);
    for (const next of edges.get(node) ?? []) {
      if (state.get(next) === 1) {
        const from = [...path, node];
        problems.push(`cycle: ${[...from.slice(from.indexOf(next)), next].join(' -> ')}`);
        return true;
      }
      if (!state.has(next) && visit(next, [...path, node])) return true;
    }
    state.set(node, 2);
    return false;
  };
  for (const node of [...edges.keys()].sort()) if (!state.has(node) && visit(node, [])) break;
  // 6. Each relation names a node that exists.
  const exists = (id) => Boolean(entities[id] || doc?.activity?.[id] || doc?.agent?.[id]);
  for (const name of ['used', 'wasGeneratedBy', 'wasDerivedFrom', 'wasAssociatedWith', 'wasAttributedTo', 'actedOnBehalfOf']) {
    for (const [rid, r] of Object.entries(doc?.[name] ?? {})) {
      for (const [k, id] of Object.entries(r)) if (k !== 'prov:time' && k !== 'prov:role' && !exists(id)) problems.push(`${name} ${rid}: ${id} does not exist`);
    }
  }
  return { ok: problems.length === 0, problems };
}
