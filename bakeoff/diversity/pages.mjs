// The result page of pilot 2 (the own-author cross, run "diversity-1") and the harness-standard
// table of both pilots. Code only: it reads the scores file of run.mjs and the call records, and it
// types no number by hand. The frozen runner and scorers are not changed.
//
//   node bakeoff/diversity/pages.mjs [--freeze <text>]
//     writes benchmark/RESULTS-DIVERSITY-PILOT-2.md and adds the harness table to
//     benchmark/RESULTS-DIVERSITY-PILOT-1.md (when that page exists)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const rows = (p) => (existsSync(p) ? readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const pct = (x) => (x === null || x === undefined ? '—' : `${Math.round(x * 100)} %`);

// The 10-point harness standard of 5 Dec, and what each pilot meets. Fixed text, not a result.
export const STANDARD = [
  ['1. Flight recorder', 'Partly. One line per call in `calls.jsonl` (case, role, model, prompt hash, request hash, options, seed, tokens, wall time, error class); the raw messages are in the per-case trace outside the repo. The model digest is in the freeze file, and the parsed result is in the case record, not in the call line.',
    'Partly. One line per call in `calls.jsonl` (case, role, model, prompt hash, request hash, settings, seed, reply hash, output tokens, wall time, error class). The model digest and the parsed result are in the row files, not in the call line.'],
  ['2. Durable and idempotent', 'Met. A run with a record is not made again; records are written with "fail if it exists".', 'Met. A row that exists is not made again; rows are only appended.'],
  ['3. Circuit breaker', 'Partly. 600 s per call; stop after 3 failed cases in a row; error classes counted. No retry on an invalid reply: the frozen arm D loop has none (it has at most 8 turns).', 'Met. Time limit per call; one retry on an invalid reviewer reply; stop after 3 failed calls in a row; error classes counted.'],
  ['4. Checks by code', 'Met. The scorer reads the guard outcome and the finding severity, not the model name or the reason text; it is a separate program from the runner.', 'Met. The truth is the hidden check and the protected tests; the scorer is separate and reads no reason text.'],
  ['5. No edits in transit', 'Met. The packets are the stored arm D packets; no model wrote the changes, and no author name is in them.', 'Met. The reviewer prompt has no author name (a test checks it).'],
  ['6. Guardrails', 'Met. The reviewer has read-only tools; nothing it writes is applied or run.', 'Met. Edits must apply to the one case file; the checks run in a sandbox with no network; model text is data only.'],
  ['7. Frozen config', 'Met. `bakeoff/diversity/scores/pilot-1-freeze.txt`, committed before the first call; its hash and the commit are on the page.', 'Met. `bakeoff/diversity/scores/diversity-1-freeze.txt`, updated and committed before the first call; its hash and the commit are on the page.'],
  ['8. Tests first', 'Partly. Offline stub tests (`test/arm-d-harness.test.js`, `test/pilot1-score.test.js`) and a dry run of the packets with no model. The network was not blocked by a system rule during the dry run; the dry run makes no network call.', 'Partly. Offline tests (`test/diversity.test.js`) and a scripted dry run of all 6 cases. The network was not blocked by a system rule; the dry run makes no network call, and the checks run in the no-network sandbox.'],
  ['9. Cost is a result', 'Met. Calls, failed calls, output tokens and wall time per reviewer.', 'Met. Calls, failed calls, output tokens and wall time per model and hat.'],
  ['10. Page from the records', 'Met. `pilot1.mjs score` writes the page.', 'Met. `pages.mjs` writes the page from the scores file and the call records.'],
];

export function standardTable() {
  const L = ['## Harness standard (10 points)', '', '| Point | Pilot 1 | Pilot 2 |', '|---|---|---|'];
  for (const [p, a, b] of STANDARD) L.push(`| ${p} | ${a} | ${b} |`);
  return L.join('\n');
}

export function costRows(calls) {
  const by = new Map();
  for (const c of calls) {
    const k = `${c.model}|${c.role}`;
    const r = by.get(k) ?? { model: c.model, role: c.role, calls: 0, failed: 0, tokens: 0, wallS: 0 };
    r.calls += 1;
    r.failed += c.error ? 1 : 0;
    r.tokens += c.outputTokens ?? 0;
    r.wallS += c.wallS ?? 0;
    by.set(k, r);
  }
  return [...by.values()];
}

export function page2(scores, calls, plan, freeze) {
  const L = [];
  L.push('# Pilot 2: own-author cross (run diversity-1, 5 Dec 2026)', '');
  L.push('**Development data.** The six repair cases are development cases. This is a pilot. No Devpost sentence comes from it.', '');
  L.push('**What it can show.** With this few wrong claims the run cannot refute the hypothesis; at most it can show "opposite". The bars and the "not measurable today" rule were fixed before the first model call (`docs/MODEL-DIVERSITY-PROPOSAL.md`, sections 5 and 5.1).', '');
  L.push(`Generated by \`node bakeoff/diversity/pages.mjs\` from \`bakeoff/diversity/scores/diversity-1-scores.json\` and the call records; no number on this page is typed by hand. ${freeze}`, '');
  if (!scores) {
    L.push('**Not run.** There is no scores file.', '');
    return `${L.join('\n')}\n\n${standardTable()}\n`;
  }
  L.push('## Claims of each author', '', '| Author | Good | Wrong | No claim |', '|---|---|---|---|');
  for (const a of scores.perAuthor) L.push(`| ${a.author} | ${a.good} | ${a.wrong} | ${a.noClaim} |`);
  L.push('', `Total: ${scores.counts.good} good, ${scores.counts.wrong} wrong, ${scores.counts.noClaim} no claim. Measurable today: ${scores.measurable ? 'yes' : 'no'}.`, '');
  const notFinished = plan.reviewers.map((r) => r.model).filter((m) => !scores.finished.includes(m));
  L.push('## Reviewers', '', `Finished every claim: ${scores.finished.join(', ') || 'none'}. Not finished or not run: ${notFinished.join(', ') || 'none'}.`, '');
  L.push('| Reviewer | Author | Same model | Same provider | Wrong claims | Called supported (FA) | Good claims | Called not supported (FR) | No answer |', '|---|---|---|---|---|---|---|---|---|');
  for (const t of scores.table) {
    L.push(`| ${t.reviewer} | ${t.author} | ${t.sameModel ? 'yes' : 'no'} | ${t.sameProvider ? 'yes' : 'no'} | ${t.wrongClaims} | ${t.falseAccepts} (${pct(t.FA)}) | ${t.goodClaims} | ${t.falseRefusals} (${pct(t.FR)}) | ${t.noAnswer} |`);
  }
  L.push('', '## Own-author contrast', '', '| Self-reviewer | SP (own FA − other-provider FA) | Note |', '|---|---|---|');
  for (const s of scores.selfPreference.perReviewer) L.push(`| ${s.reviewer} | ${s.SP ?? '—'} | ${s.why ?? ''} |`);
  L.push('', `Mean SP: ${scores.selfPreference.SP ?? '—'}. Bar decision: ${scores.selfPreference.decision}.`, '');
  L.push(`**Result: ${scores.selfPreference.reported}.**`, '');
  L.push('## Cost', '', '| Model | Hat | Calls | Failed calls | Output tokens | Wall time (min) |', '|---|---|---|---|---|---|');
  for (const r of costRows(calls)) L.push(`| ${r.model} | ${r.role} | ${r.calls} | ${r.failed} | ${r.tokens} | ${(r.wallS / 60).toFixed(1)} |`);
  return `${L.join('\n')}\n\n${standardTable()}\n`;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const freeze = args.includes('--freeze') ? args[args.indexOf('--freeze') + 1] : '';
  const plan = read(join(ROOT, 'bakeoff/diversity/plan.json'));
  const sf = join(ROOT, 'bakeoff/diversity/scores/diversity-1-scores.json');
  const calls = rows(join(ROOT, 'bakeoff/results/diversity-1/calls.jsonl'));
  writeFileSync(join(ROOT, 'benchmark/RESULTS-DIVERSITY-PILOT-2.md'), page2(existsSync(sf) ? read(sf) : null, calls, plan, freeze));
  const p1 = join(ROOT, 'benchmark/RESULTS-DIVERSITY-PILOT-1.md');
  if (existsSync(p1)) {
    const text = readFileSync(p1, 'utf8').split('\n## Harness standard')[0].trimEnd();
    writeFileSync(p1, `${text}\n\n${standardTable()}\n`);
  }
  console.log('written');
}
