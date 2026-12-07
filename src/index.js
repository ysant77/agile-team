import { updateValue, withValueLock } from './value-lock.js';
import { Queue } from '@forge/events';
import { kvs } from '@forge/kvs';
import { appendAudit, appendAuditOnce } from './audit-store.js';
import { canonical, sha256 } from './audit.js';
import { createOnce, currentAccountId } from './action-guard.js';
import { findingLinksKey, readFindingFor } from './discovery.js';
import { applyDecision, deciderRule, formatDecision, parseDecision, parseGithubAccounts } from './decision.js';
import { admitClaim } from './claim-intake.js';
import { readLatestCommit } from './github.js';
import { addComment, createIssue, getComment } from './jira.js';
import { acLineErrors, normaliseAcs, parseAcLines } from './ticket-spec.js';
import { needsConfirmation, storeDraft } from './ticket-draft.js';
import { lintRequirement } from './lint.js';
import { adfToText, checkStoryPoints, parseClaim } from './text.js';

// Rovo action: create a work item and set story points. Rules (docs/ACTIONS.md): every input is
// checked before any Jira call; Jira checks the user's create permission (the call is made as the
// user); the same draft from the same person within 24 hours creates one work item (idempotency
// key in KVS); each creation writes the audit event ticket.created. The user's confirmation of
// the draft is the Rovo agent's step; the code cannot see the chat (limit, docs/ACTIONS.md).
const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,9}$/;
export const ISSUE_TYPES = ['Task', 'Story', 'Bug'];
const CREATE_PENDING_MS = 10 * 60 * 1000;
const CREATE_WINDOW_MS = 24 * 60 * 60 * 1000;

export async function createTicket(payload) {
  if (!payload || typeof payload !== 'object') return { ok: false, error: 'no input' };
  const projectKey = String(payload.projectKey ?? '').trim().toUpperCase();
  if (!PROJECT_KEY.test(projectKey)) return { ok: false, error: 'projectKey must be a Jira project key, for example BANK' };
  const issueType = payload.issueType === undefined || payload.issueType === null || payload.issueType === '' ? 'Task' : String(payload.issueType).trim();
  if (!ISSUE_TYPES.includes(issueType)) return { ok: false, error: `issueType must be one of ${ISSUE_TYPES.join(', ')}` };
  const storyPoints = checkStoryPoints(payload.storyPoints);
  // The same AC line rules as the panel's AC editor (src/ac-editor.js).
  const lineError = acLineErrors(payload.acceptanceCriteria);
  if (lineError) return { ok: false, error: lineError };
  const grounding = ticketGrounding(payload);
  if (grounding) return { ok: false, error: grounding };
  // A ticket from a discovery finding (Mode B): the finding must exist and name a defect. The
  // ticket names it and is labelled "unconfirmed" until a CI report shows the reproducer fails on
  // base. Removing the label is a person's step after a reproduced verdict.
  const by = await currentAccountId();
  if (!by) return { ok: false, error: 'Jira did not say who is asking, so no work item is created' };
  // Review of 24 Nov, finding access: only the investigator makes a ticket from a finding (no
  // link opens this). Another person gets the same text as for an id that does not exist.
  let finding = null;
  if (payload.findingId !== undefined && payload.findingId !== null && payload.findingId !== '') {
    finding = await readFindingFor(payload.findingId, { store: kvs, accountId: by });
    if (!finding) return { ok: false, error: `there is no finding ${String(payload.findingId).slice(0, 40)}; record one with record-finding first` };
    if (finding.kind !== 'defect') return { ok: false, error: `finding ${finding.findingId} found no defect, so no bug ticket is created from it` };
  }
  const description = String(payload.description ?? '');
  const draft = {
    projectKey,
    summary: String(payload.summary ?? '').trim(),
    description: finding ? `${description}\n\n${findingNote(finding)}` : description,
    issueType,
    storyPoints,
    acceptanceCriteria: normaliseAcs(parseAcLines(payload.acceptanceCriteria), projectKey),
    ...(finding ? { findingId: finding.findingId, labels: ['unconfirmed'] } : {}),
  };
  // Owner decisions 24 and 30 Nov (docs/DESIGN-TICKET-CONFIRMATION.md, middle way): a draft that
  // states an amount of money, a currency or a money label is stored, not created. The person creates exactly the
  // stored draft from the issue panel (src/ticket-draft.js). The check reads the text that was
  // passed in, not the finding note that the app adds.
  const why = needsConfirmation({ ...draft, description });
  if (why.length) {
    const stored = await storeDraft({ by, draft, request: payload.request, findingId: finding?.findingId ?? null },
      { store: kvs, appendAudit, now: () => Date.now() });
    return { ok: true, pending: true, draftId: stored.draftId, created: false,
      note: `Not created yet: the draft states ${why.join(' and ')}. Open the Agile Team panel on any work item, check the draft under "Drafts waiting for you", and press Create (within 30 minutes).` };
  }
  return createFromDraft(by, draft, finding);
}

// Creates the work item of a checked draft, once per draft and person. Used by createTicket and by
// the panel's Create of a stored draft (src/ticket-draft.js). finding: the finding object, or
// undefined to read it again from draft.findingId (with the same access rule).
export async function createFromDraft(by, draft, finding, { draftHash } = {}) {
  if (finding === undefined) {
    finding = draft.findingId ? await readFindingFor(draft.findingId, { store: kvs, accountId: by }) : null;
    if (draft.findingId && !finding) return { ok: false, error: `there is no finding ${String(draft.findingId).slice(0, 40)}` };
  }
  // One work item per draft and person: a retried or repeated call returns the first result.
  const onceKey = `ticket-create:${sha256(canonical({ by, ...draft }))}`;
  const now = Date.now();
  if (!(await createOnce(kvs, onceKey, { state: 'pending', at: now }))) {
    const prior = await kvs.get(onceKey);
    if (prior?.state === 'done' && now - prior.at < CREATE_WINDOW_MS) {
      // A call that stopped after the create may have left the finding link or the event
      // unwritten; this writes them, each once.
      await linkFinding(finding, prior.key);
      await appendAuditOnce(`ticket.created:${onceKey}`, createdEvent(by, prior.key, draft, finding, draftHash));
      return { ok: true, key: prior.key, duplicate: true, note: `This draft was already created as ${prior.key}; no second work item.` };
    }
    if (prior?.state === 'pending' && now - prior.at < CREATE_PENDING_MS) {
      return { ok: false, error: 'the same draft is being created now; check Jira before you try again' };
    }
    // An old or stale entry: take it over with one swap (review of 7 Dec, shared values, site d).
    // The swap returns the entry it replaced. When that is not the entry read above, another call
    // took the stale entry over first: its entry is put back, and this call creates nothing.
    const prev = await kvs.set(onceKey, { state: 'pending', at: now }, { keyPolicy: 'OVERRIDE', returnValue: 'PREVIOUS' });
    if (canonical(prev?.value ?? null) !== canonical(prior ?? null)) {
      if (prev?.value) await kvs.set(onceKey, prev.value, { keyPolicy: 'OVERRIDE' });
      return { ok: false, error: 'the same draft is being created now; check Jira before you try again' };
    }
  }
  let result;
  try {
    result = await createIssue(draft);
  } catch (error) {
    await kvs.delete(onceKey);
    throw error;
  }
  console.log('create-ticket result', JSON.stringify(result));
  if (!result.ok) {
    await kvs.delete(onceKey); // nothing was created: the person may try again
    return result;
  }
  await kvs.set(onceKey, { state: 'done', key: result.key, at: now });
  await linkFinding(finding, result.key);
  const audit = await appendAuditOnce(`ticket.created:${onceKey}`, createdEvent(by, result.key, draft, finding, draftHash));
  return { ...result, auditSeq: audit.seq };
}

// The new work item is the explicit link of the finding: a person who can browse it may read the
// finding (src/discovery.js readFindingFor). At most 20 links are kept; a key already linked is
// not added again, so a retry writes nothing new.
// The read and the write run under the lock of the list (src/value-lock.js; review of 7 Dec, shared
// values, site d), so two work items made from one finding at the same time both stay linked.
async function linkFinding(finding, key) {
  if (!finding) return;
  await updateValue(kvs, findingLinksKey(finding.findingId), (links) => {
    const kept = Array.isArray(links) ? links.filter((k) => typeof k === 'string') : [];
    return kept.includes(key) ? undefined : [...kept, key].slice(-20);
  });
}

// The ticket.created event (one per draft and person: appendAuditOnce with the idempotency key).
// Limit (review of 24 Nov): if the "done" write fails after Jira made the issue, the key stays
// "pending"; after 10 minutes a repeated call makes a second issue. The app cannot ask Jira for
// the first one without an indexed issue property (a manifest change).
function createdEvent(by, key, draft, finding, draftHash) {
  return { actor: by, event: 'ticket.created', data: {
    key, projectKey: draft.projectKey, issueType: draft.issueType, storyPoints: draft.storyPoints, acHash: sha256(canonical(draft.acceptanceCriteria)),
    ...(finding ? { findingId: finding.findingId } : {}), ...(draftHash ? { draftHash } : {}) } };
}

function findingNote(f) {
  const lines = [`Finding ${f.findingId} (unconfirmed): ${f.hypothesis}`];
  if (f.symptom) lines.push(`Answers the report: "${f.symptom}"`);
  if (f.reproducer) lines.push(`Proposed reproducer: ${f.reproducer.testName} in ${f.reproducer.file}; it must fail on base. ${f.reproducer.asserts}`);
  return lines.join('\n');
}

// Every number, unit or threshold in a ticket must come from the user's request; otherwise the
// ticket states an open question instead (owner rule, 13 Nov). Returns an error text or null.
// Known limit: the agent supplies "request", and the code cannot read the user's chat. An agent
// that adds a number to "request" passes this check. The check stops a number that is in the
// draft only; the user's confirmation of the draft is the control for the request text. The
// lint-requirement action has the same limit.
export function ticketGrounding(payload) {
  const request = String(payload?.request ?? '').trim();
  if (!request) return 'Pass the user\'s request in their own words as "request", so the numbers can be checked.';
  const draft = {
    summary: payload.summary ?? '',
    description: String(payload.description ?? '').replace(/\\n/g, '\n'),
    acceptanceCriteria: parseAcLines(payload.acceptanceCriteria),
  };
  const bad = lintRequirement(draft, [request]).findings.filter((f) => f.rule === 'ungrounded-number');
  if (!bad.length) return null;
  return `These numbers are not in the request: ${bad.map((f) => f.message.split(' ')[0]).join(', ')}. ` +
    'Do not invent a number, unit or threshold. Remove it, or write "Open question: <what is missing>" in the description and ask the user.';
}

// Rovo action: read the latest commit of a public repository through egress.
export async function readGithubCommit(payload) {
  const result = await readLatestCommit(payload?.repository);
  console.log('read-github-commit result', JSON.stringify(result));
  return result;
}

// Trigger: a comment that starts with "claim:" queues a verification job.
// One concurrency key keeps verdicts (and audit appends) in order.
const verifyQueue = new Queue({ key: 'verify-queue' });

export async function onComment(event) {
  const issueKey = event?.issue?.key;
  const commentId = event?.comment?.id;
  if (!issueKey || !commentId) {
    console.log('comment event without issue or comment id');
    return;
  }
  const comment = await getComment(issueKey, commentId);
  if (comment?.author?.accountType === 'app') return; // ignore our own comments
  const text = adfToText(comment.body);
  const decision = parseDecision(text);
  if (decision) {
    // A comment event can be delivered twice: one comment records one decision (finding E3).
    const seen = `decision-seen:${issueKey}:${commentId}`;
    if (!(await createOnce(kvs, seen, { at: new Date().toISOString() }))) {
      console.log('decision comment already recorded', issueKey, commentId);
      return;
    }
    try {
      await recordDecision(issueKey, decision, { by: comment.author?.accountId ?? null, at: new Date().toISOString() });
    } catch (error) {
      await kvs.delete(seen); // not recorded: a later delivery may try again
      throw error;
    }
    return;
  }
  const claim = parseClaim(text);
  if (!claim) return;
  const admitted = await admitClaim({ issueKey, commentId, authorId: comment?.author?.accountId }, kvs);
  if (!admitted.ok) {
    console.log('claim not queued', issueKey, admitted.reason);
    return;
  }
  // The latest claimant may not decide an arbitration case on this work item (deciderRule).
  await kvs.set(latestClaimKey(issueKey), { by: comment?.author?.accountId ?? null, commentId, at: new Date().toISOString() });
  await verifyQueue.push({
    // The claimant: a sign-off by the same person does not count.
    body: { issueKey, claim: { id: `${issueKey}:${commentId}`, type: claim.type, text: claim.detail, by: comment?.author?.accountId ?? null } },
    concurrency: { key: 'verify', limit: 1 },
  });
  console.log('claim queued', issueKey, claim.type);
}

const latestClaimKey = (issueKey) => `latest-claim:${issueKey}`;

// A human's "decision: PR<n> because ..." comment on an open arbitration case. The latest claimant
// may not decide; a PR author may not decide when GITHUB_ACCOUNTS links the decider, and otherwise
// the decision says "PR author not compared" (src/decision.js). A refusal changes nothing and is
// not audited, and the reply says why.
async function recordDecision(issueKey, parsed, meta) {
  const key = `case:${issueKey}`;
  // The read, the rule and the write of the case run under the lock of the case (src/value-lock.js;
  // review of 7 Dec, shared values, site d): an opinion, a new case or another decision on this work
  // item cannot lose this decision, and this decision cannot lose theirs. A lock that stays held
  // throws: onComment gives the comment back for a later delivery.
  const outcome = await withValueLock(kvs, key, async () => {
    const kase = await kvs.get(key);
    let authorCheck = null;
    if (kase) {
      const rule = deciderRule({ by: meta.by, kase, latestClaim: (await kvs.get(latestClaimKey(issueKey))) ?? null, accounts: parseGithubAccounts(process.env.GITHUB_ACCOUNTS) });
      if (rule.refused) return { refused: rule.refused };
      authorCheck = rule.authorCheck;
    }
    const result = applyDecision(kase, parsed, { ...meta, authorCheck });
    if (!result.ok) return { error: result.error };
    await kvs.set(key, result.kase);
    return { record: result.record };
  });
  if (outcome.refused) {
    await addComment(issueKey, `Decision not recorded: ${outcome.refused}.`);
    console.log('decision refused', issueKey);
    return;
  }
  if (outcome.error) {
    await addComment(issueKey, `Decision not recorded: ${outcome.error}.`);
    return;
  }
  const audit = await appendAudit({ actor: meta.by ?? 'unknown', event: 'decision', data: { issueKey, ...outcome.record } });
  await addComment(issueKey, `${formatDecision(issueKey, outcome.record)}\nAudit seq ${audit.seq}.`);
  console.log('decision recorded', issueKey, outcome.record.side);
}

export { lintRequirementAction } from './lint-action.js';
export {
  listRepoFilesAction, readCiResultsAction, readRepoFileAction, recordFindingAction, startInvestigationAction,
} from './discovery-actions.js';
export { openCase, recordOpinion } from './case-actions.js';
export { getVerdicts } from './verdicts-action.js';
export { getPrDiff, recordReview } from './review-actions.js';
