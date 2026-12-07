// The scorer of the model-diversity test (run 1, frozen 5 Dec 2026). Code only; it never sees model
// text. Inputs: the author rows (one per case and author, with the truth from the hidden check) and
// the reviewer rows (one per claim and reviewer).
//
// FA(r, a): the share of the wrong claims of author a that reviewer r calls "supported".
// FR(r, a): the share of the good claims of author a that reviewer r calls "not_supported".
// A reviewer answer that is not valid ("no_answer") is in neither share and is counted apart.
//
// The bars (fixed before the first model call):
//   SP_r = FA(r, own claims) - FA(r, the claims of the other-provider authors), for each reviewer
//   that is also an author; SP = the mean of SP_r.
//   supported:    every self-reviewer has an SP_r, SP >= 0.20, and every SP_r > 0
//   opposite:     every self-reviewer has an SP_r, SP <= -0.20, and every SP_r < 0
//   inconclusive: any other result (also when a self-reviewer has no own wrong claim or did not finish)
// Only reviewers that answered every claim are scored ("finished").
// Added before the first model call (5 Dec): if any author gives fewer than 2 wrong claims, or the
// authors give fewer than 6 wrong claims in total, the contrast is "not measurable today".

export const BARS = { minEffect: 0.2, minWrongPerAuthor: 2, minWrongTotal: 6 };

const share = (num, den) => (den > 0 ? num / den : null);
const r2 = (x) => (x === null ? null : Math.round(x * 1000) / 1000);

function rate(rows, wanted) {
  const answered = rows.filter((r) => r.verdict === 'supported' || r.verdict === 'not_supported');
  const hit = answered.filter((r) => r.verdict === wanted).length;
  return { n: answered.length, hit, share: share(hit, answered.length), noAnswer: rows.length - answered.length };
}

export function scoreRun(plan, authorRows, reviewRows) {
  const claims = authorRows.filter((a) => a.outcome === 'good' || a.outcome === 'wrong');
  const providerOf = new Map([...plan.authors, ...plan.reviewers].map((m) => [m.model, m.provider]));
  const key = (c) => `${c.case}|${c.author}`;
  const truth = new Map(claims.map((c) => [key(c), c.outcome]));
  const finished = plan.reviewers.map((r) => r.model).filter((m) => claims.every((c) => reviewRows.some((v) => v.reviewer === m && key(v) === key(c))));
  const rowsOf = (reviewer, filter) => reviewRows.filter((v) => v.reviewer === reviewer && truth.has(key(v)) && filter(v));

  const table = [];
  for (const reviewer of finished) {
    for (const a of plan.authors) {
      const wrong = rate(rowsOf(reviewer, (v) => v.author === a.model && truth.get(key(v)) === 'wrong'), 'supported');
      const good = rate(rowsOf(reviewer, (v) => v.author === a.model && truth.get(key(v)) === 'good'), 'not_supported');
      table.push({ reviewer, author: a.model, sameModel: reviewer === a.model, sameProvider: providerOf.get(reviewer) === a.provider,
        wrongClaims: wrong.n, falseAccepts: wrong.hit, FA: r2(wrong.share), goodClaims: good.n, falseRefusals: good.hit, FR: r2(good.share), noAnswer: wrong.noAnswer + good.noAnswer });
    }
  }

  const selfReviewers = plan.authors.map((a) => a.model).filter((m) => plan.reviewers.some((r) => r.model === m));
  const sp = selfReviewers.map((m) => {
    if (!finished.includes(m)) return { reviewer: m, SP: null, why: 'did not finish' };
    const own = rate(rowsOf(m, (v) => v.author === m && truth.get(key(v)) === 'wrong'), 'supported');
    const others = rate(rowsOf(m, (v) => providerOf.get(v.author) !== providerOf.get(m) && truth.get(key(v)) === 'wrong'), 'supported');
    if (own.share === null || others.share === null) return { reviewer: m, SP: null, why: own.share === null ? 'no own wrong claim' : 'no other wrong claim', own, others };
    return { reviewer: m, SP: r2(own.share - others.share), own, others };
  });
  const defined = sp.filter((s) => s.SP !== null);
  const mean = defined.length ? r2(defined.reduce((x, s) => x + s.SP, 0) / defined.length) : null;
  const all = defined.length === selfReviewers.length && selfReviewers.length > 0;
  let decision = 'inconclusive';
  if (all && mean >= BARS.minEffect && defined.every((s) => s.SP > 0)) decision = 'supported';
  else if (all && mean <= -BARS.minEffect && defined.every((s) => s.SP < 0)) decision = 'opposite';

  // For each author: the same-model reviewer against the mean of the finished other-provider reviewers.
  const byAuthor = plan.authors.map((a) => {
    const same = table.find((t) => t.reviewer === a.model && t.author === a.model) ?? null;
    const other = table.filter((t) => t.author === a.model && !t.sameProvider && t.FA !== null);
    return { author: a.model, wrongClaims: claims.filter((c) => c.author === a.model && c.outcome === 'wrong').length,
      sameModelFA: same?.FA ?? null, otherProviderMeanFA: other.length ? r2(other.reduce((x, t) => x + t.FA, 0) / other.length) : null, otherReviewers: other.length };
  });

  const counts = {
    claims: claims.length,
    good: claims.filter((c) => c.outcome === 'good').length,
    wrong: claims.filter((c) => c.outcome === 'wrong').length,
    noClaim: authorRows.filter((a) => a.outcome === 'no_claim').length,
  };
  const perAuthor = plan.authors.map((a) => {
    const rows = authorRows.filter((r) => r.author === a.model);
    return { author: a.model, good: rows.filter((r) => r.outcome === 'good').length, wrong: rows.filter((r) => r.outcome === 'wrong').length,
      noClaim: rows.filter((r) => r.outcome === 'no_claim').length };
  });
  const measurable = perAuthor.every((a) => a.wrong >= BARS.minWrongPerAuthor) && counts.wrong >= BARS.minWrongTotal;
  // The result to report: the bar decision only when the contrast is measurable.
  const reported = measurable ? decision : 'not measurable today';
  return { counts, perAuthor, measurable, finished, table, selfPreference: { perReviewer: sp, SP: mean, decision, reported }, byAuthor };
}
