// Rovo actions for arbitration: open a case from two or three pull requests, and record the AI
// team lead's opinion on it. Code decides whatever it can; an opinion never decides.

import { rawCopy, storeRawCopy } from './trace.js';
import { fetch } from '@forge/api';
import { kvs } from '@forge/kvs';
import { ValueBusyError, updateValue } from './value-lock.js';
import { HUMAN_DOMAINS } from './arbitration.js';
import { appendAudit } from './audit-store.js';
import { cannotSee, userCanBrowse } from './action-guard.js';
import { buildPacket, caseInputErrors, formatCase, formatOpinion, QUESTIONS } from './case.js';
import { collectGithub, collectPrStats, githubFailure } from './github-evidence.js';
import { addComment } from './jira.js';
import { collectJira } from './jira-evidence.js';
import { applyGuards, OPINION_PROMPT_VERSION } from './opinion.js';
import { styleGate } from './opinion-style.js';
import { configFor } from './verify-claim.js';
import { verify } from './verifier/verdict.js';

const caseKey = (issueKey) => `case:${issueKey}`;
// The case is one value of the app's store that openCase, recordOpinion and a human decision
// (src/index.js) read and write back. Each write is a change of the value read under its lock
// (src/value-lock.js; review of 7 Dec, shared values, site d).
const CASE_BUSY = 'another change to the arbitration case of this work item is being saved now; nothing was changed; try again in a few seconds';
async function changeCase(issueKey, change) {
  try {
    return { value: await updateValue(kvs, caseKey(issueKey), change) };
  } catch (error) {
    if (error instanceof ValueBusyError) return { busy: { ok: false, error: CASE_BUSY } };
    throw error;
  }
}

export function parseCaseInput(payload) {
  const issueKey = String(payload?.issueKey ?? '').trim().toUpperCase();
  const prNumbers = String(payload?.prNumbers ?? '').split(/[\s,]+/).filter(Boolean).map(Number);
  const question = String(payload?.question ?? 'winner').trim();
  const domain = String(payload?.domain ?? '').trim() || null;
  const errors = [];
  if (!/^[A-Z][A-Z0-9]*-[1-9][0-9]*$/.test(issueKey)) errors.push('issueKey must look like BANK-32');
  if (prNumbers.length < 2 || prNumbers.length > 3 || prNumbers.some((n) => !Number.isInteger(n) || n < 1)) {
    errors.push('prNumbers must list 2 or 3 pull request numbers');
  }
  if (new Set(prNumbers).size !== prNumbers.length) errors.push('prNumbers must not repeat a number');
  if (!QUESTIONS.includes(question)) errors.push(`question must be one of ${QUESTIONS.join(', ')}`);
  if (domain && !HUMAN_DOMAINS.includes(domain)) errors.push(`domain must be empty or one of ${HUMAN_DOMAINS.join(', ')}`);
  // metric, direction and domain are checked against the ticket in openCase; the case itself
  // takes them only from the ticket (unit 2 review, items 1 and 2).
  return { errors, issueKey, prNumbers, question, domain };
}

export async function openCase(payload) {
  const input = parseCaseInput(payload);
  if (input.errors.length) return { ok: false, error: input.errors.join('; ') };
  // The app reads and writes as itself below, so the person must be able to see the work item.
  if (!(await userCanBrowse(input.issueKey))) return cannotSee(input.issueKey);
  const repo = process.env.GITHUB_REPO;
  if (!repo) return { ok: false, error: 'no repository configured' };
  const token = process.env.GITHUB_TOKEN;
  const ticket = await collectJira(input.issueKey);
  const disagree = caseInputErrors(payload, ticket);
  if (disagree.length) return { ok: false, error: disagree.join('; ') };
  const evidence = [];
  for (const prNumber of input.prNumbers) {
    let github;
    try {
      github = await collectGithub({ repo, key: input.issueKey, token, fetchFn: fetch, prNumber });
    } catch (error) {
      return githubFailure(error);
    }
    if (!github.pr) {
      const where = github.truncated?.pulls ? `the latest 500 pull requests of ${repo}` : repo;
      return { ok: false, error: `pull request ${prNumber} not found in ${where}` };
    }
    // A PR given by number must still name the ticket and come from this repository (item 7).
    if (!github.pr.linked) return { ok: false, error: `pull request ${prNumber} does not name ${input.issueKey} or comes from a fork` };
    // A size that cannot be read is unknown, and an unknown size sends the case to a human (item 8).
    let stats = { diffLines: null, files: null };
    try {
      stats = await collectPrStats({ repo, prNumber, token, fetchFn: fetch });
    } catch (error) {
      console.log('PR size not read', prNumber, error.message);
    }
    // The file list from collectGithub: every page, or null when it is cut.
    const verdict = verify({ id: `case:${input.issueKey}:${prNumber}`, type: 'ready', text: '' }, { ticket, ...github, config: configFor(repo) });
    evidence.push({ prNumber, pr: github.pr, report: github.report, baseReport: github.baseReport, verdict, ...stats });
  }
  const built = buildPacket({ ...input, ticket, evidence });
  // Opening a case again keeps the earlier case and its opinions as history (item 10).
  // humanDecision stays null until a person records the choice; no code path fills it.
  // The GitHub author of each side: a PR author may not decide the case (src/decision.js).
  const prAuthors = Object.fromEntries(evidence.map((e) => [`PR${e.prNumber}`, e.pr.author ?? null]));
  const written = await changeCase(input.issueKey, (previous) => {
    const history = previous ? [...(previous.history ?? []), { arbitration: previous.arbitration, opinions: previous.opinions, openedAt: previous.openedAt }].slice(-5) : [];
    return { ...built, prNumbers: input.prNumbers, prAuthors, openedAt: new Date().toISOString(), opinions: [], humanDecision: null, history };
  });
  if (written.busy) return written.busy;
  const stored = written.value;
  const audit = await appendAudit({ actor: 'arbitration', event: 'case_opened', data: {
    issueKey: input.issueKey, prNumbers: input.prNumbers, decidedBy: built.arbitration.decidedBy,
    winner: built.arbitration.winner, basis: built.arbitration.basis,
    recommended: built.arbitration.recommendation?.id ?? null, rule: built.arbitration.rule } });
  await addComment(input.issueKey, `${formatCase(input.issueKey, stored)}\nAudit seq ${audit.seq}.`);
  return { ok: true, arbitration: built.arbitration, opinionAllowed: built.opinionAllowed, highStake: built.highStake, packet: built.packet };
}

export async function recordOpinion(payload) {
  const issueKey = String(payload?.issueKey ?? '').trim().toUpperCase();
  // The app reads and writes as itself below, so the person must be able to see the work item.
  if (!(await userCanBrowse(issueKey))) return cannotSee(issueKey);
  const stored = await kvs.get(caseKey(issueKey));
  if (!stored) return { ok: false, error: `no open arbitration case on ${issueKey}; call open-case first` };
  if (!stored.opinionAllowed && !stored.highStake) {
    return { ok: false, error: `code already decided this case (${stored.arbitration.rule}); no opinion is needed` };
  }
  // Model "rovo": Forge does not tell the app which model Rovo used (src/trace.js).
  const raw = payload?.opinion ?? '';
  const guarded = applyGuards(raw, stored.packet, { model: 'rovo', promptVersion: OPINION_PROMPT_VERSION });
  const gate = styleGate(guarded, stored.styleRetries ?? 0);
  // A bounded copy of every reply; the copy of a saved record is pinned (src/trace.js retention).
  await storeRawCopy(kvs, `ai-team-lead:${issueKey}`, guarded.raw.hash, rawCopy(raw, guarded, { issueKey, actor: 'ai-team-lead' }), { pin: gate.action !== 'retry' });
  // The change goes into the case as it is now, and only into the same case: a case that was
  // opened again while the reply was checked is not changed.
  const sameCase = (apply) => changeCase(issueKey, (fresh) => (fresh && fresh.openedAt === stored.openedAt ? apply(fresh) : undefined));
  const reopened = { ok: false, error: `the arbitration case on ${issueKey} was opened again while the opinion was checked; call record-opinion again` };
  if (gate.action === 'retry') {
    const written = await sameCase((fresh) => ({ ...fresh, styleRetries: (fresh.styleRetries ?? 0) + 1 }));
    if (written.busy) return written.busy;
    if (written.value === undefined) return reopened;
    return { ok: false, error: gate.message };
  }
  const record = gate.record;
  const written = await sameCase((fresh) => ({ ...fresh, styleRetries: 0, opinions: [...(fresh.opinions ?? []), { ...record, at: new Date().toISOString() }] }));
  if (written.busy) return written.busy;
  if (written.value === undefined) return reopened;
  const audit = await appendAudit({ actor: 'ai-team-lead', event: 'opinion', data: {
    issueKey, outcome: record.outcome, guard: record.guard, decision: record.opinion?.decision ?? null,
    confidence: record.opinion?.confidence ?? null, inputHash: record.inputHash, rawHash: record.raw?.hash ?? null,
    errorClass: record.errorClass ?? null } });
  await addComment(issueKey, `${formatOpinion(issueKey, record, stored.arbitration)}\nAudit seq ${audit.seq}.`);
  return { ok: true, outcome: record.outcome, guard: record.guard, reasons: record.reasons, finalDecision: 'human' };
}
