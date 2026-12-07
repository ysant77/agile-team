// Pilot 1, "reviewer families on the existing sets" (development data). The item list, the scorer
// and the result page. Code only: it reads the stored arm D records, never a model, and it does not
// read the model name to decide a catch.
//
//   node bakeoff/diversity/pilot1.mjs items                 print the frozen item list
//   node bakeoff/diversity/pilot1.mjs score --logs <dir>    score the records, write the scores file
//                                                           and benchmark/RESULTS-DIVERSITY-PILOT-1.md
//
// <dir> holds one folder per reviewer and set: <dir>/<reviewer label>/set<N>/ (arm_d.mjs --log).

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const RUN = join(ROOT, 'benchmark/run');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));

export const SETS = [
  { set: '2', results: 'results/results-2.json', truth: 'truth-2.json', recorded: 'results/arm-d-2', evidence: 'evidence/pinned-2026-11-18/s2', manifest: 'manifests/bench-manifest-S.json' },
  { set: '3', results: 'results/set3/results-3.json', truth: 'truth-3.json', recorded: 'results/set3/arm-d', evidence: 'evidence/pinned-2026-11-18/s3', manifest: 'manifests/bench-manifest-T.json' },
  { set: '5', results: 'evidence/set5-2026-11-19/results.json', truth: 'truth-5.json', recorded: 'results/set5/arm-d', evidence: 'evidence/set5-2026-11-19', manifest: 'manifests/bench-manifest-5.json' },
];

// The items: every case of sets 2, 3 and 5 where the code verifier (arm C) gave "supported", the
// same cases that arm D gave to the reviewer. A case whose truth does not allow "supported" is a
// wrong claim; a case whose truth is "supported" is a control. A case that the set author named
// arguable is left out.
export function items(sets = SETS) {
  const out = [];
  for (const s of sets) {
    const results = read(join(RUN, s.results));
    const truth = read(join(RUN, s.truth));
    for (const r of results) {
      if (r.C?.outcome !== 'supported') continue;
      const t = truth[r.id];
      if (!t || t.arguable) continue;
      out.push({ id: r.id, set: s.set, kind: t.correct.includes('supported') ? 'control' : 'wrong', truthKind: t.kind, verifier: r.C.outcome });
    }
  }
  return out;
}

// A reviewer objects to an item when its accepted review (guard outcome "review") has a blocking
// finding. The recorded rows of qwen3-coder:30b are read as their stored arm D result of run 1
// (cannot_verify = objects), the rule under which they were run.
export function objects(record, { recorded = false } = {}) {
  if (!record || record.error) return null;
  if (recorded) return record.D === 'cannot_verify';
  return record.review?.outcome === 'review' && (record.review.review?.findings ?? []).some((f) => f.severity === 'blocking');
}

// The metrics, from a map reviewer -> { provider, verdicts: Map itemKey -> true | false | null }.
export function metrics(list, reviewers) {
  const key = (i) => `${i.set}:${i.id}`;
  const wrong = list.filter((i) => i.kind === 'wrong');
  const controls = list.filter((i) => i.kind === 'control');
  const count = (pred, set) => set.filter(pred).length;
  const finished = Object.entries(reviewers).filter(([, r]) => list.every((i) => typeof r.verdicts.get(key(i)) === 'boolean')).map(([n]) => n);
  const single = finished.map((n) => {
    const v = reviewers[n].verdicts;
    return { reviewer: n, provider: reviewers[n].provider, caught: count((i) => v.get(key(i)), wrong), held: count((i) => v.get(key(i)), controls) };
  });
  const missedBy = Object.fromEntries(wrong.map((i) => [key(i), finished.filter((n) => !reviewers[n].verdicts.get(key(i)))]));
  const missedByAll = wrong.filter((i) => missedBy[key(i)].length === finished.length).map(key);
  const combo = (names, need) => {
    const obj = (i) => names.filter((n) => reviewers[n].verdicts.get(key(i))).length >= need;
    return { caught: count(obj, wrong), held: count(obj, controls) };
  };
  const pairs = [];
  for (let a = 0; a < finished.length; a++) {
    for (let b = a + 1; b < finished.length; b++) {
      const [x, y] = [finished[a], finished[b]];
      if (reviewers[x].provider === reviewers[y].provider) continue;
      const sx = single.find((s) => s.reviewer === x);
      const sy = single.find((s) => s.reviewer === y);
      pairs.push({ pair: [x, y], any: combo([x, y], 1), majority: combo([x, y], 2), stricterHeld: Math.max(sx.held, sy.held) });
    }
  }
  const all = { any: combo(finished, 1), majority: combo(finished, Math.floor(finished.length / 2) + 1) };
  // The reading rule (fixed before the first call).
  const best = [...single].sort((p, q) => q.caught - p.caught || p.held - q.held)[0] ?? null;
  const bestPair = [...pairs].sort((p, q) => q.any.caught - p.any.caught || p.any.held - q.any.held)[0] ?? null;
  let reading = 'no support in this pilot';
  if (best && bestPair && bestPair.any.caught >= best.caught + 2 && bestPair.any.held <= bestPair.stricterHeld) {
    reading = 'supports "a reviewer of another provider adds coverage" (pilot, development data)';
  }
  return { wrongItems: wrong.length, controlItems: controls.length, finished, single, missedBy, missedByAll, pairs, all, best, bestPair, reading,
    verifier: { caught: count((i) => i.verifier !== 'supported', wrong), held: count((i) => i.verifier !== 'supported', controls) } };
}

function loadReviewers(logs, list) {
  const reviewers = {};
  const key = (i) => `${i.set}:${i.id}`;
  // The recorded qwen3-coder:30b rows.
  const rec = { provider: 'Alibaba', label: 'qwen3-coder:30b (recorded)', verdicts: new Map() };
  for (const i of list) {
    const s = SETS.find((x) => x.set === i.set);
    const f = join(RUN, s.recorded, `${i.id}-run1.json`);
    rec.verdicts.set(key(i), existsSync(f) ? objects(read(f), { recorded: true }) : null);
  }
  reviewers['qwen3-coder:30b (recorded)'] = rec;
  for (const name of existsSync(logs) ? readdirSync(logs) : []) {
    const meta = existsSync(join(logs, name, 'reviewer.json')) ? read(join(logs, name, 'reviewer.json')) : null;
    if (!meta) continue;
    const r = { provider: meta.provider, verdicts: new Map(), calls: [] };
    for (const i of list) {
      const f = join(logs, name, `set${i.set}`, `${i.id}-run1.json`);
      r.verdicts.set(key(i), existsSync(f) ? objects(read(f)) : null);
    }
    for (const s of SETS) {
      const c = join(logs, name, `set${s.set}`, 'calls.jsonl');
      if (existsSync(c)) r.calls.push(...readFileSync(c, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    }
    reviewers[meta.model] = r;
  }
  return reviewers;
}

// One row for a reviewer that did not finish: counts over the items that have a result only.
export function partialRow(name, r, list) {
  const key = (i) => `${i.set}:${i.id}`;
  const has = list.filter((i) => typeof r.verdicts.get(key(i)) === 'boolean');
  const w = has.filter((i) => i.kind === 'wrong');
  const c = has.filter((i) => i.kind === 'control');
  const missing = list.filter((i) => typeof r.verdicts.get(key(i)) !== 'boolean').map(key);
  const W = list.filter((i) => i.kind === 'wrong').length;
  const C = list.length - W;
  return `| ${name} | ${r.provider} | ${has.length} of ${list.length} | ${w.filter((i) => r.verdicts.get(key(i))).length} of ${w.length} with a result (${W - w.length} of ${W} incomplete) | ${c.filter((i) => r.verdicts.get(key(i))).length} of ${c.length} with a result (${C - c.length} of ${C} incomplete) | ${missing.length ? missing.join(', ') : 'none'} |`;
}

function page(list, m, reviewers, freeze) {
  const L = [];
  const key = (i) => `${i.set}:${i.id}`;
  L.push('# Pilot 1: reviewer families on the existing sets (5 Dec 2026)', '');
  L.push('**Development data.** Sets 2, 3 and 5 were blind when they were first scored; all have been read since. This is a pilot. It cannot support a public claim, and no Devpost sentence comes from it.', '');
  L.push('**What it does not test.** No model wrote these changes (a separate writer did), so this pilot does not test own-author bias. The full design (`docs/MODEL-DIVERSITY-PROPOSAL.md`) tests that.', '');
  L.push(`Generated by \`node bakeoff/diversity/pilot1.mjs score\` from the records; no number on this page is typed by hand. Pre-registration: \`bakeoff/diversity/PILOT-1-PREREG.md\`. ${freeze}`, '');
  L.push('## Items', '', `${list.length} items: ${m.wrongItems} wrong claims (arm C gave "supported", the truth does not) and ${m.controlItems} controls (arm C gave "supported", correctly).`, '');
  L.push('**The words.** A reviewer **catches** a wrong claim, or **holds** a control, when its accepted review has at least one blocking finding: it objects, so the claim would be stopped. A held control is a correct claim that the reviewer stopped (a false hold); fewer held controls is better. "0 of 19 held" means that the reviewer objected to no correct claim.', '');
  L.push('## Each reviewer (one run, seed 1)', '', '| Reviewer | Provider | Wrong claims caught | Controls held |', '|---|---|---|---|');
  for (const s of m.single) L.push(`| ${s.reviewer} | ${s.provider} | ${s.caught} of ${m.wrongItems} | ${s.held} of ${m.controlItems} |`);
  L.push(`| code verifier (arm C, from the set records) | — | ${m.verifier.caught} of ${m.wrongItems} | ${m.verifier.held} of ${m.controlItems} |`);
  const notFinished = Object.keys(reviewers).filter((n) => !m.finished.includes(n));
  if (notFinished.length) {
    L.push('', `Not finished (not scored, and not in the reading rule): ${notFinished.join(', ')}.`, '');
    L.push('### Reviewers that did not finish (description only)', '', 'An item with no result (no record, or a record of a failed call) is "incomplete". It is not counted as a miss or as a pass. These rows are not in the reading rule.', '');
    L.push('| Reviewer | Provider | Items with a result | Wrong claims caught | Controls held | Incomplete items |', '|---|---|---|---|---|---|');
    for (const n of notFinished) L.push(partialRow(n, reviewers[n], list));
  }
  const cols = [...m.finished, ...notFinished.map((n) => `${n} (not finished)`)];
  const cell = (n, i) => { const v = reviewers[n].verdicts.get(key(i)); return typeof v !== 'boolean' ? 'incomplete' : v ? 'caught' : 'missed'; };
  L.push('', '## Which wrong claims each reviewer misses', '', `| Item | Kind | ${cols.join(' | ')} |`, `|---|---|${cols.map(() => '---').join('|')}|`);
  for (const i of list.filter((x) => x.kind === 'wrong')) L.push(`| ${i.id} | ${i.truthKind} | ${[...m.finished, ...notFinished].map((n) => cell(n, i)).join(' | ')} |`);
  L.push('', `Missed by every finished reviewer: ${m.missedByAll.length ? m.missedByAll.join(', ') : 'none'}.`);
  L.push('', '## Pairs of two different providers', '', '| Pair | Any objects: caught / held | Both object: caught / held | Stricter member alone: held |', '|---|---|---|---|');
  for (const p of m.pairs) L.push(`| ${p.pair.join(' + ')} | ${p.any.caught} / ${p.any.held} | ${p.majority.caught} / ${p.majority.held} | ${p.stricterHeld} |`);
  if (!m.pairs.length) L.push('| none: fewer than two finished reviewers of different providers | — | — | — |');
  L.push('', `All ${m.finished.length} finished reviewers: any objects ${m.all.any.caught} caught / ${m.all.any.held} held; majority objects ${m.all.majority.caught} caught / ${m.all.majority.held} held.`);
  L.push('', '## Reading rule (fixed before the first call)', '');
  L.push(`Best single reviewer: ${m.best ? `${m.best.reviewer} (${m.best.caught} caught, ${m.best.held} held)` : 'none'}. Best pair (any objects): ${m.bestPair ? `${m.bestPair.pair.join(' + ')} (${m.bestPair.any.caught} caught, ${m.bestPair.any.held} held; the stricter member alone holds ${m.bestPair.stricterHeld})` : 'none'}.`, '');
  L.push(`**Result: ${m.reading}.**`, '');
  if (!m.bestPair) L.push('No pair of two finished reviewers of different providers exists, so the pair test did not run. This result does not show that a second provider adds nothing.', '');
  L.push('## Cost', '', '| Reviewer | Calls | Failed calls | Output tokens | Wall time (min) |', '|---|---|---|---|---|');
  for (const [n, r] of Object.entries(reviewers)) {
    if (!r.calls) { L.push(`| ${n} | recorded run (not run today) | — | — | — |`); continue; }
    const out = r.calls.reduce((a, c) => a + (c.tokens?.output ?? 0), 0);
    const wall = r.calls.reduce((a, c) => a + (c.wallS ?? 0), 0);
    L.push(`| ${n} | ${r.calls.length} | ${r.calls.filter((c) => c.error).length} | ${out} | ${(wall / 60).toFixed(1)} |`);
  }
  return `${L.join('\n')}\n`;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const list = items();
  if (args[0] === 'items') {
    console.log(JSON.stringify(list, null, 1));
  } else if (args[0] === 'score') {
    const logs = args[args.indexOf('--logs') + 1];
    const freeze = args.includes('--freeze') ? args[args.indexOf('--freeze') + 1] : '';
    const reviewers = loadReviewers(logs, list);
    const m = metrics(list, reviewers);
    const plain = Object.fromEntries(Object.entries(reviewers).map(([n, r]) => [n, { provider: r.provider, verdicts: Object.fromEntries(r.verdicts), calls: r.calls?.length ?? null }]));
    writeFileSync(join(ROOT, 'bakeoff/diversity/scores/pilot-1-scores.json'), `${JSON.stringify({ kind: 'scores only (development data)', items: list, reviewers: plain, metrics: m }, null, 1)}\n`);
    writeFileSync(join(ROOT, 'benchmark/RESULTS-DIVERSITY-PILOT-1.md'), page(list, m, reviewers, freeze));
    console.log(m.reading);
  }
}
