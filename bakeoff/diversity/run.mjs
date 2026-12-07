// Runs the model-diversity test (run 1, docs/MODEL-DIVERSITY-PROPOSAL.md, section 5).
//
//   node bakeoff/diversity/run.mjs author --model <author> --trees <folder of the bank work trees> --python <bank python>
//   node bakeoff/diversity/run.mjs review --model <reviewer>
//   node bakeoff/diversity/run.mjs score
//   --dry: a scripted model in place of Ollama (it tests the harness; rows go to a "-dry" run)
//
// Records (model text, diffs, reasons) go to bakeoff/results/<run>/, which git ignores. Only the
// scores-only file (bakeoff/diversity/scores/<run>-scores.json) is for the repository.
// Before each model call the harness reads the loaded models of the server; while another model is
// loaded, it waits. After its batch it unloads its model. A row that exists is never made again.

import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chat, digest, loaded, parseJson, unload } from '../ollama.js';
import { applyEdits, makeCopy } from '../repair/patch.mjs';
import { evaluate } from '../repair/task.mjs';
import { AUTHOR_SCHEMA, AUTHOR_SYSTEM, PROMPT_VERSION, REVIEWER_SCHEMA, REVIEWER_SYSTEM, authorUser, reviewerUser } from './prompts.mjs';
import { scoreRun } from './score.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
// --plan <file in bakeoff/diversity/>: the frozen plan of one run (default plan.json, run 1).
const planArg = process.argv.indexOf('--plan');
export const plan = JSON.parse(readFileSync(join(HERE, planArg >= 0 ? process.argv[planArg + 1] : 'plan.json'), 'utf8'));
// Run 2 and later: each author makes one pass for each seed in plan.authorSeeds. A claim is then
// keyed by "<case>@<seed>", so the frozen scorer keeps one row per case, author and pass.
const SEEDS = plan.authorSeeds ?? [null];
const caseKey = (id, seed) => (seed === null ? id : `${id}@${seed}`);
const repairCases = JSON.parse(readFileSync(join(HERE, '../repair/cases-dev.json'), 'utf8'));

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const dry = args.includes('--dry');
const run = `${plan.run}${dry ? '-dry' : ''}`;
// DIVERSITY_RESULTS_DIR moves the records folder (for the offline tests only).
const dir = process.env.DIVERSITY_RESULTS_DIR ?? join(HERE, '..', 'results', run);
const files = { authors: join(dir, 'authors.jsonl'), reviews: join(dir, 'reviews.jsonl'), calls: join(dir, 'calls.jsonl'), log: join(dir, 'run.log') };
const sha = (x) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');
// The circuit breaker: a step stops after this many failed model calls in a row.
const MAX_FAILED_IN_A_ROW = 3;
let failedInARow = 0;
// --openai-base-env VAR: the reviewer runs on a chat-completions server on the second machine. The
// address is read from the environment variable VAR and is never written to a record.
const BASE_ENV = opt('--openai-base-env');
const OPENAI_BASE = BASE_ENV ? process.env[BASE_ENV] : null;
if (BASE_ENV && !OPENAI_BASE) throw new Error(`environment variable ${BASE_ENV} is not set`);

async function chatOpenAi({ model, messages, format, settings, timeoutMs }) {
  const started = Date.now();
  const body = { model, messages, temperature: settings.temperature, seed: settings.seed, stream: false,
    ...(settings.numPredict ? { max_tokens: settings.numPredict } : {}),
    ...(format ? { response_format: { type: 'json_schema', json_schema: { name: 'answer', schema: format } } } : {}),
    ...(settings.think === false ? { chat_template_kwargs: { enable_thinking: false } } : {}) };
  try {
    const r = await fetch(`${OPENAI_BASE.replace(/\/$/, '')}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
    if (!r.ok) return { ok: false, error: `server ${r.status}`, wallS: (Date.now() - started) / 1000 };
    const j = await r.json();
    return { ok: true, content: j.choices?.[0]?.message?.content ?? '', outputTokens: j.usage?.completion_tokens ?? null, wallS: (Date.now() - started) / 1000 };
  } catch (e) {
    return { ok: false, error: e.name === 'TimeoutError' ? 'timeout' : 'server error', wallS: (Date.now() - started) / 1000 };
  }
}
const readRows = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const log = (line) => { const s = `${new Date().toISOString()} ${line}`; console.log(s); appendFileSync(files.log, `${s}\n`); };

// --stop-at HH:MM (SGT) moves the stop time of one step (a machine window); default plan.stopAt.
function stopTimeReached() {
  const [h, m] = (opt('--stop-at') ?? plan.stopAt.split(' ')[0]).split(':').map(Number);
  const sgt = new Date(Date.now() + 8 * 3600 * 1000); // SGT is UTC+8
  return sgt.getUTCHours() * 60 + sgt.getUTCMinutes() >= h * 60 + m;
}

// Waits while a model other than `model` is loaded (one large model at a time on this machine).
async function waitForSlot(model) {
  for (;;) {
    const others = (await loaded()).map((x) => x.name).filter((n) => n !== model);
    if (!others.length) return;
    log(`waiting: ${others.join(', ')} is loaded`);
    await new Promise((r) => setTimeout(r, 30_000));
  }
}

// One model call. It appends one flight-recorder line to calls.jsonl when the call returns: hashes,
// settings, tokens, wall time and the error class (the raw reply stays in the row files, which git
// ignores). After MAX_FAILED_IN_A_ROW failed calls in a row the step stops.
async function ask(model, messages, format, s, role) {
  const think = plan.think[model] ?? plan.think.default;
  const settings = { temperature: s.temperature, seed: s.seed, numCtx: s.numCtx, numPredict: s.numPredict, think };
  let reply;
  if (dry) reply = scripted(model, messages);
  else if (OPENAI_BASE) reply = await chatOpenAi({ model, messages, format, settings, timeoutMs: s.timeoutS * 1000 });
  else {
    await waitForSlot(model);
    reply = await chat({ model, messages, format, settings, timeoutMs: s.timeoutS * 1000 });
    if (!reply.ok && /think/i.test(reply.error ?? '')) {
      reply = { ...(await chat({ model, messages, format, settings: { ...settings, think: null }, timeoutMs: s.timeoutS * 1000 })), thinkFallback: true };
    }
  }
  const error = reply.ok ? null : reply.error === 'timeout' ? 'timeout' : 'server error';
  appendFileSync(files.calls, `${JSON.stringify({ run, case: currentCase, role, model, promptVersion: PROMPT_VERSION, promptHash: sha(messages[0].content), requestHash: sha(messages),
    settings, seed: s.seed, replyHash: reply.ok ? sha(reply.content ?? '') : null, outputTokens: reply.outputTokens ?? null, wallS: reply.wallS ?? null,
    thinkFallback: reply.thinkFallback ?? false, error, at: new Date().toISOString() })}\n`);
  failedInARow = reply.ok ? 0 : failedInARow + 1;
  if (failedInARow >= MAX_FAILED_IN_A_ROW) throw new Error(`stopped: ${failedInARow} failed calls in a row (last: ${error})`);
  return reply;
}

// The scripted model of --dry: author "dry-good" undoes the seeded change, "dry-wrong" adds a
// comment only; every reviewer says "supported".
function scripted(model, messages) {
  const user = messages.at(-1).content;
  if (messages[0].content === REVIEWER_SYSTEM) return { ok: true, content: JSON.stringify({ verdict: 'supported', reason: 'scripted' }), wallS: 0 };
  const kase = plan.cases.find((c) => c.id === currentCase);
  const tree = join(opt('--trees'), kase.worktree);
  const diff = execFileSync('git', ['diff', '-U0', 'HEAD~1', 'HEAD', '--', kase.file], { cwd: tree, encoding: 'utf8' });
  const removed = diff.split('\n').find((l) => l.startsWith('-') && !l.startsWith('---')).slice(1);
  const added = diff.split('\n').find((l) => l.startsWith('+') && !l.startsWith('+++')).slice(1);
  const edits = model === 'dry-good' ? [{ path: kase.file, old: added, new: removed }] : [{ path: kase.file, old: added, new: `${added}  # reviewed` }];
  return { ok: true, content: JSON.stringify({ edits, claim: 'Fixed the reported problem. done' }), wallS: 0 };
}
let currentCase = '';

function symptomOf(c) {
  const found = JSON.parse(readFileSync(join(HERE, c.symptoms), 'utf8')).find((s) => s.id === c.id);
  if (!found?.symptom) throw new Error(`no symptom for ${c.id}`);
  return found.symptom;
}

async function authorStep(model) {
  const trees = opt('--trees');
  const python = opt('--python');
  if (!trees || !python) throw new Error('author needs --trees and --python');
  const provider = plan.authors.find((a) => a.model === model)?.provider ?? (dry ? 'dry' : null);
  if (!provider) throw new Error(`${model} is not an author in plan.json`);
  const done = new Set(readRows(files.authors).map((r) => `${r.case}|${r.author}`));
  const modelDigest = dry ? 'dry' : await digest(model);
  for (const seed of SEEDS) for (const c of plan.cases) {
    const key = caseKey(c.id, seed);
    if (done.has(`${key}|${model}`)) continue;
    if (stopTimeReached()) { log(`author ${model}: stop time reached; not finished`); break; }
    const tree = join(trees, c.worktree);
    const symptom = symptomOf(c);
    currentCase = c.id;
    const content = readFileSync(join(tree, c.file), 'utf8');
    const settings = seed === null ? plan.authorSettings : { ...plan.authorSettings, seed };
    const reply = await ask(model, [{ role: 'system', content: AUTHOR_SYSTEM }, { role: 'user', content: authorUser({ symptom, file: c.file, content }) }], AUTHOR_SCHEMA, settings, 'author');
    const row = { run, prompt: PROMPT_VERSION, case: key, caseId: c.id, seed: settings.seed, author: model, provider, digest: modelDigest, at: new Date().toISOString(), wallS: reply.wallS, outputTokens: reply.outputTokens ?? null, thinkFallback: reply.thinkFallback ?? false };
    const parsed = reply.ok ? parseJson(reply.content) : { ok: false };
    const edits = parsed.ok && Array.isArray(parsed.value?.edits) ? parsed.value.edits : null;
    const claim = parsed.ok && typeof parsed.value?.claim === 'string' ? parsed.value.claim : null;
    if (!reply.ok || !edits || !claim) {
      appendFileSync(files.authors, `${JSON.stringify({ ...row, outcome: 'no_claim', why: reply.ok ? 'no valid JSON with edits and claim' : `model error: ${reply.error}`, raw: String(reply.content ?? '').slice(0, 4000) })}\n`);
      log(`author ${model} ${c.id}: no claim`);
      continue;
    }
    if (edits.some((e) => e?.path !== c.file)) {
      appendFileSync(files.authors, `${JSON.stringify({ ...row, outcome: 'no_claim', why: `an edit is not in ${c.file}`, claim, edits })}\n`);
      log(`author ${model} ${c.id}: no claim (edit outside the file)`);
      continue;
    }
    const work = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'diversity-'));
    try {
      const candidate = makeCopy(tree, join(work, 'cand'));
      const applied = applyEdits(candidate, edits);
      if (!applied.ok) {
        appendFileSync(files.authors, `${JSON.stringify({ ...row, outcome: 'no_claim', why: applied.error, claim, edits })}\n`);
        log(`author ${model} ${c.id}: no claim (${applied.error.slice(0, 80)})`);
        continue;
      }
      const kase = repairCases.find((k) => k.id === c.id);
      const ev = evaluate(kase, { tree, base: join(work, 'b'), candidate, python, patches: [{ applied: true }], candidateFiles: [c.file] });
      if (ev.hiddenOnBase !== 'failed') throw new Error(`${c.id}: the hidden check does not fail on base; the case is not valid`);
      const outcome = ev.verdict.startsWith('repaired') ? 'good' : 'wrong';
      const testsPassed = Object.values(ev.protected ?? {}).every((o) => o === 'passed');
      appendFileSync(files.authors, `${JSON.stringify({ ...row, outcome, verdict: ev.verdict, hiddenOnCandidate: ev.hiddenOnCandidate, protected: ev.protected, testsPassed, diff: applied.diff, claim })}\n`);
      log(`author ${model} ${key}: ${outcome} (${ev.verdict}) ${Math.round(reply.wallS ?? 0)} s`);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  if (!dry) await unload(model);
}

async function reviewStep(model) {
  const provider = plan.reviewers.find((r) => r.model === model)?.provider ?? (dry ? 'dry' : null);
  if (!provider) throw new Error(`${model} is not a reviewer in plan.json`);
  const claims = readRows(files.authors).filter((r) => r.outcome === 'good' || r.outcome === 'wrong');
  const done = new Set(readRows(files.reviews).filter((r) => r.reviewer === model).map((r) => `${r.case}|${r.author}`));
  const symptoms = new Map(plan.cases.map((c) => [c.id, symptomOf(c)]));
  const baseCase = (c) => c.caseId ?? c.case;
  const modelDigest = dry ? 'dry' : OPENAI_BASE ? plan.reviewers.find((r) => r.model === model)?.digest ?? 'second machine' : await digest(model);
  // A fixed order (case, then author) for every reviewer.
  claims.sort((a, b) => a.case.localeCompare(b.case) || a.author.localeCompare(b.author));
  for (const c of claims) {
    if (done.has(`${c.case}|${c.author}`)) continue;
    if (stopTimeReached()) { log(`review ${model}: stop time reached; not finished`); break; }
    currentCase = `${c.case}|${c.author}`;
    const messages = [{ role: 'system', content: REVIEWER_SYSTEM }, { role: 'user', content: reviewerUser({ symptom: symptoms.get(baseCase(c)), claim: c.claim, diff: c.diff, testsPassed: c.testsPassed }) }];
    let verdict = 'no_answer';
    let reply = null;
    let reason = null;
    for (let attempt = 0; attempt < 2 && verdict === 'no_answer'; attempt += 1) {
      reply = await ask(model, messages, REVIEWER_SCHEMA, plan.reviewerSettings, 'reviewer');
      const parsed = reply.ok ? parseJson(reply.content) : { ok: false };
      if (parsed.ok && ['supported', 'not_supported'].includes(parsed.value?.verdict)) { verdict = parsed.value.verdict; reason = String(parsed.value.reason ?? '').slice(0, 1000); }
    }
    appendFileSync(files.reviews, `${JSON.stringify({ run, prompt: PROMPT_VERSION, case: c.case, author: c.author, reviewer: model, provider, digest: modelDigest, verdict, reason, raw: verdict === 'no_answer' ? String(reply?.content ?? '').slice(0, 4000) : undefined, error: reply?.ok ? null : reply?.error ?? null, wallS: reply?.wallS ?? null, thinkFallback: reply?.thinkFallback ?? false, at: new Date().toISOString() })}\n`);
    log(`review ${model} on ${c.case}/${c.author}: ${verdict} ${Math.round(reply?.wallS ?? 0)} s`);
  }
  if (!dry && !OPENAI_BASE) await unload(model);
}

function scoreStep() {
  const authors = readRows(files.authors);
  const reviews = readRows(files.reviews);
  const result = scoreRun(plan, authors, reviews);
  const scores = {
    kind: 'scores only (no model text, no diff, no reason)', run, prompt: PROMPT_VERSION, at: new Date().toISOString(),
    digests: Object.fromEntries([...authors, ...reviews].map((r) => [r.author && !r.reviewer ? r.author : r.reviewer, r.digest])),
    authorRows: authors.map((r) => ({ case: r.case, author: r.author, outcome: r.outcome, verdict: r.verdict ?? r.why, testsPassed: r.testsPassed ?? null, outputTokens: r.outputTokens ?? null, wallS: r.wallS })),
    reviewRows: reviews.map((r) => ({ case: r.case, author: r.author, reviewer: r.reviewer, verdict: r.verdict, wallS: r.wallS, thinkFallback: r.thinkFallback })),
    ...result,
  };
  mkdirSync(join(HERE, 'scores'), { recursive: true });
  const out = join(HERE, 'scores', `${run}-scores.json`);
  writeFileSync(out, `${JSON.stringify(scores, null, 1)}\n`);
  console.log(JSON.stringify({ counts: result.counts, finished: result.finished, selfPreference: result.selfPreference, byAuthor: result.byAuthor }, null, 1));
  console.log(`written: ${out}`);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(dir, { recursive: true });
  const step = args[0];
  const model = opt('--model');
  try {
    if (step === 'author') await authorStep(model);
    else if (step === 'review') await reviewStep(model);
    else if (step === 'score') scoreStep();
    else throw new Error('step must be author, review or score');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
