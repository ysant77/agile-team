// Display helpers of the issue panel and the monitor page. Pure functions: they read the view
// model (src/verdict-view.js) and the monitor data (src/monitor.js) and shape them for layout. They
// never change a verdict, a reason or a check line: every text they return is a part of the input,
// copied as it is (test/display.test.js). Presentation only.

// The colour of each verdict. A verdict keeps one colour everywhere: the lozenge (view.tone), the
// card behind it and the counts of the monitor page. Tokens only, so light and dark theme follow Jira.
export const VERDICT_STYLE = {
  supported: { lozenge: 'success', background: 'color.background.success', border: 'color.border.success', icon: 'check-circle', iconColor: 'color.icon.success' },
  contradicted: { lozenge: 'removed', background: 'color.background.danger', border: 'color.border.danger', icon: 'cross-circle', iconColor: 'color.icon.danger' },
  cannot_verify: { lozenge: 'moved', background: 'color.background.warning', border: 'color.border.warning', icon: 'question-circle', iconColor: 'color.icon.warning' },
};
export const NEUTRAL_STYLE = { lozenge: 'default', background: 'color.background.neutral', border: 'color.border', icon: 'question-circle', iconColor: 'color.icon.subtle' };

export const verdictStyle = (state) => VERDICT_STYLE[state] ?? NEUTRAL_STYLE;

// The label of a stored result ("cannot_verify" -> "Cannot verify"), as the view model writes it.
const LABEL = { supported: 'Supported', contradicted: 'Contradicted', cannot_verify: 'Cannot verify' };
export const resultLabel = (result) => LABEL[result] ?? String(result ?? 'unknown').replace(/_/g, ' ');

// The state mark of one check line or one evidence level: an icon and its colour. The mark comes
// from the list the line is in (proved, failed, not checked) or from the level's status word.
const MARK = {
  proved: { glyph: 'check-circle', color: 'color.icon.success', label: 'proved' },
  failed: { glyph: 'cross-circle', color: 'color.icon.danger', label: 'failed' },
  'not proved': { glyph: 'question-circle', color: 'color.icon.warning', label: 'not proved' },
  'not checked': { glyph: 'minus', color: 'color.icon.subtle', label: 'not checked' },
};
export const markOf = (status) => MARK[status] ?? MARK['not checked'];

// A short time for a list: "2026-12-04 13:50".
export const shortTime = (iso) => (typeof iso === 'string' && iso.length >= 16 ? iso.slice(0, 16).replace('T', ' ') : '');

// The facts of the evidence card, read from the view model: the commits, the evidence record, the
// checker and the time of the read (from view.scope, the sentence src/verdict-view.js writes), the
// pull request number and the named tests (from the check lines). A fact that is not in the data is
// left out; nothing is guessed.
const SCOPE_RE = /^This verdict rests on the evidence read at (.+?) UTC: (?:head ([0-9a-f]{7})|no head commit), (?:merge commit ([0-9a-f]{7})|no merge commit), (?:evidence record ([0-9a-f]{12})|no evidence record), checker (.+?)\. /;
export function evidenceFacts(view) {
  if (!view || typeof view !== 'object') return [];
  const facts = [];
  const m = SCOPE_RE.exec(String(view.scope ?? ''));
  const lines = [...(view.proved ?? []), ...(view.failed ?? []), ...(view.notChecked ?? [])].filter((l) => typeof l === 'string');
  const pr = lines.map((l) => /\bPR #(\d+)\b/.exec(l)).find(Boolean);
  if (pr) facts.push({ key: 'pr', label: 'Pull request', value: `#${pr[1]}` });
  const head = m?.[2] ?? view.meta?.head ?? null;
  if (head) facts.push({ key: 'head', label: 'Head commit', value: head, code: true });
  if (m?.[3]) facts.push({ key: 'merge', label: 'Merge commit', value: m[3], code: true });
  if (m?.[4]) facts.push({ key: 'record', label: 'Evidence record', value: m[4], code: true });
  const checker = m?.[5] ?? view.meta?.checker ?? null;
  if (checker && checker !== 'unknown') facts.push({ key: 'checker', label: 'Checker', value: checker, code: true });
  if (m?.[1] && m[1] !== 'an unknown time') facts.push({ key: 'read', label: 'Evidence read', value: `${m[1]} UTC` });
  return facts;
}

// The named tests of the claim, in the order of the check lines, each once.
export function namedTests(view) {
  const lines = [...(view?.proved ?? []), ...(view?.failed ?? []), ...(view?.notChecked ?? [])].filter((l) => typeof l === 'string');
  const seen = [];
  // A check can name several tests: "test_passes(test_a, test_b)". A name cut short by the stored
  // text keeps its mark ("test_c..."), so the list is never shorter than the check.
  for (const l of lines) {
    for (const m of l.matchAll(/test_passes\(([^):]*)/g)) {
      for (const name of m[1].split(',').map((x) => x.trim())) if (/^test_\w+(\.\.\.|…)?$/.test(name) && !seen.includes(name)) seen.push(name);
    }
  }
  return seen;
}

// The evidence levels of the view as the steps of a trail, in the order the view gives them: the
// text of each step is the level line as the panel always showed it, with its state mark.
export function levelSteps(view) {
  return (view?.levels ?? []).map((l, i) => ({ key: `${i}-${l.level}`, text: `${l.level}: ${l.status}. ${l.detail}`, mark: markOf(l.status) }));
}

// The earlier verdicts of the work item for the history list: newest first, at most `max`; the
// newest one is shown above as the verdict, so it is left out when `skipLatest` is true.
export function historyRows(verdicts, { max = 10, skipLatest = false } = {}) {
  const list = (Array.isArray(verdicts) ? verdicts : []).filter((v) => v && typeof v === 'object');
  const newest = [...list].reverse();
  return (skipLatest ? newest.slice(1) : newest).slice(0, max).map((v) => ({
    key: `${v.claimId ?? ''}-${v.at ?? ''}`,
    result: v.result,
    label: resultLabel(v.result),
    lozenge: verdictStyle(v.result).lozenge,
    meta: [v.type, shortTime(v.at)].filter(Boolean).join(' · '),
    reason: typeof v.reason === 'string' ? v.reason : '',
  }));
}

// The monitor page: one row per claim (newest first) and the counts per verdict, from the tickets
// that the monitor resolver returns. `latest` counts each work item once, by its newest claim.
export function monitorOverview(tickets) {
  const list = Array.isArray(tickets) ? tickets : [];
  const claims = [];
  const latest = { supported: 0, contradicted: 0, cannot_verify: 0, other: 0 };
  const all = { supported: 0, contradicted: 0, cannot_verify: 0, other: 0 };
  for (const t of list) {
    const cs = Array.isArray(t?.claims) ? t.claims : [];
    for (const c of cs) {
      claims.push({ issueKey: t.issueKey, seq: c.seq, type: c.type, result: c.result, at: c.at ?? null });
      all[c.result in all ? c.result : 'other'] += 1;
    }
    const last = cs.at(-1);
    if (last) latest[last.result in latest ? last.result : 'other'] += 1;
  }
  claims.sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0));
  return { claims, latest, all, workItems: list.length, claimCount: claims.length };
}
