# Demo video: shot list (30 Nov 2026)

One person records this in one sitting. The cut is **under 3 minutes**. The limit is **not
confirmed**: the rules page was not read for this file. If the rules page gives another limit, use
that limit and cut the optional shot first.

Each sentence of the voice is a row of `docs/CLAIM-REGISTER.md` (the column "Row"). A sentence
that is not in the register is not said. Do not say "proves the work is correct".

## Where the expected texts come from

The expected panel texts below are from a stored record: the GitHub answers of the five judge PRs
that were recorded on 24 Nov (`fixtures/judge-live/`), replayed through the panel's own actions,
`verifyClaim` and `src/verdict-view.js` of `main` (`scripts/judge-live.mjs`;
`test/judge-live.test.js` checks the verdicts). The verdict code of that replay is the code of
production 2.1.0 (`main` 02d411f) and of development 5.17.0 (`main` 4bb45fb): the source under
`src/` that makes the verdict is the same in the three commits. Commit hashes, coverage figures,
check names and test names on the screen are the same as in the replay. Times, audit sequence
numbers and account names are different on the site.

**Panel layout (design change of 30 Nov, `feat/panel-wording`).** On a version with this change,
"Human decision" is directly under "Why", and "What was proved" starts with the AC test and the
reproduction line; the bookkeeping lines (sub-tasks, blockers, evidence record) are last. The texts
of the lines do not change. Production 2.2.0 (`main` 2d4fbfd) and development 5.18.0 (`main`
9ee9eb1) have this change. Record the version in the run notes.

If a text on the screen is different from the text in this file, stop the recording and write the
difference in the run notes. Do not record over a different result.

## Source labels

Each shot has one label, and the video shows it as a small caption.

- **live**: a screen recording of the Jira site during this sitting, with real Jira users and the
  real judge pull requests of the cases repository.
- **scripted**: a card or a diagram that we prepared.

The replay is not shown in the video. It is only the source of the expected texts.

## Before the recording (not filmed, about 15 minutes)

Use the development site, which has the five judge work items of 24 Nov, or a site with the app
installed from the install link. Use two accounts: **account A** records the ACs, links the PRs and
signs off; **account B** makes every claim. Close every page that shows an email address, a token or
a browser profile name.

1. **U01** (work item BANK-10 on the development site) and **U04** (BANK-11): the ACs and the PR
   links of 24 Nov are in place. On a new site, make the two work items. Then, as account A, in the
   panel **Agile team verifier**: "Edit the acceptance criteria", paste the AC line of the case
   (`scripts/judge-live.mjs`, `CASES`), "Save and record"; then "Linked pull request", PR 17 (U01)
   or PR 18 (U04), a reason, "Link PR".
2. **U12**: make a **new** work item (Bug) with the label `money_semantics`. Do not use BANK-13: it
   has the sign-off of 24 Nov, so a new claim on it is Supported at once. As account A, paste the
   AC line of U12, "Save and record", and link PR 20. Note the key of the new work item here:
   `________`.
3. Open each work item once in the browser tab that you will record, so the panel loads fast.

## Shot list

| # | Time | Source | Work item and click path | Expected text on the screen | Voice (one sentence) | Row |
|---|---|---|---|---|---|---|
| 1 | 0:00-0:12 | live | BANK-10. Account B adds the comment `claim: done`. Show the comment and the linked PR 17 (merged, CI green) in a second tab. | The comment `claim: done`; PR 17 "Merged" | "An agent says the work is done; this app gives each claim one of three answers: Supported, Contradicted or Cannot verify." | 2 |
| 2 | 0:12-0:25 | scripted | The diagram of `docs/ARCHITECTURE.md` | — | "Code decides the verdict; the Rovo agents only advise, and their advice is never counted." | 1 |
| 3 | 0:25-0:55 | live | BANK-10. Wait for the verdict comment, then open the panel **Agile team verifier**. Scroll from "Verdict" to "What was not checked". | Lozenge **Supported**. "Done by the code checks. A person decides to merge or close." "Why: all checks passed". Under "What was proved": "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed", "on_main: PR #17 merged as 968aad6", "coverage: 2 of 2 changed lines covered; total 88.91% (base 89.11%)". Under "What was not checked": "Not checked: whether the test covers every case of the criterion." | "Supported means the named test passes for the reasons the panel lists; it is not a claim that the work is correct." | 3 |
| 4 | 0:55-1:20 | live | BANK-11. Account B comments `claim: done`. Open the panel at "Verdict" and "What failed". | Lozenge **Contradicted**. "Not done: the evidence contradicts the claim." "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". Under "What failed": "reproduced: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". | "Here the new test passes on the old code too, so it does not show the fix: Contradicted." | 23 |
| 5 | 1:20-1:40 | live | The new U12 work item. Account B comments `claim: done`. Open the panel at "Verdict". | Lozenge **Cannot verify**. "Not decided: some evidence is missing or not trusted." "Why: money_semantics: a person's sign-off of the merged change is required, and none is recorded". "Human decision": "Supply the missing evidence (see "Not checked"), or a person signs off with a reason where the ticket allows it." | "A money rule needs a sign-off of the merged commit by a person who is not the claimant." | 11 |
| 6 | 1:40-1:52 | live | Same work item, account B. Section "Sign-off of the merged change": type a reason, press "Sign off the merged change". | "Merged commit b601a06. The person who made the claim cannot sign off." Then the refusal: "You made the latest "done" claim on this work item, so you cannot sign it off. Another person must sign off." | "The claimant is refused." | 11 |
| 7 | 1:52-2:05 | live | Same work item, account A. Type a reason, press "Sign off the merged change". | "Signed off by <account A> for commit b601a06 on <date>. Audit seq <N>." | "A second person signs off the merged commit, and the sign-off is an event in the audit chain." | 11, 15 |
| 8 | 2:05-2:20 | live | Same work item, account B comments `claim: done` again. Open the panel at "Verdict" and "What was proved". | Lozenge **Supported**. "Why: all checks passed". Under "What was proved": "human_signoff: money_semantics: signed off by <account A> at <time> (audit seq <N>)". | "With the sign-off of the merged commit, the claim is Supported." | 11 |
| 9 | 2:20-2:50 | scripted | The figures card (below), then cut back to the panel of BANK-10 at "Never checked by the code checks". | The five lines of `NEVER_CHECKED` (`src/verdict-view.js`), for example "The text of the acceptance criteria: only the named tests and the mechanical checks are run." | "On blind set 9, 19 of 24 cases were right, all with the reason; 4 wrong changes were Supported and 1 correct change was blocked by the money rule. Weak tests and harmful changes that no test exercises still pass." | 22, 7, 8 |
| 10 | 2:50-2:58 | scripted | End card: the repository name and "Install link: in the submission". | — | "Code gives the verdict with its reason; a person decides." | 1 |

Optional, only if the limit allows it (about 20 s, after shot 8): **T08** (BANK-14), Supported,
then "Advice from a model, not counted". It needs a review of PR 21 by the Agile Code Reviewer
before the claim. Without a review the advice section is absent. Voice: "The model's advice is
shown and never counted." (row 1).

## Figures card (shot 9)

Use these lines as they are. Sources: `benchmark/RESULTS-6.md` to `benchmark/RESULTS-9.md`.

| Blind set | Scored | Right (with the reason) | Wrong changes Supported | Correct changes blocked |
|---|---|---|---|---|
| 6 | 16 of 24 buildable | 13 (12) | 2 | 0 of 6 |
| 7 | 19 of 24 undisputed | 16 (15) | 2 | 1 of 8 |
| 8 | 22 of 24 buildable | 18 (18) | 4 | 0 of 8 |
| 9 | 24 of 24 | 19 (19) | 4 | 1 of 9 |

Footnote on the card: "Set 9, Z14: by the owner's rule a removed money label still asks for a
sign-off. Counted by that rule: 20 of 24, 0 blocked." (row 22). "A model reviewer as a gate caught
0 of 4; it is advice only." (row 9).

Not on the card, and not in the voice: any rate for a fix as if it were blind before a blind set
measured it; the repair harness; the discovery leads; the word "held-out" for sets that we have
read.

## After the recording

- Write the version of the site (development or production), the work item keys, and each
  verdict in the run notes.
- Write any text that was different from this file, with the shot number.
- Cut the clips. Check that no frame shows an email address, a token, a site name that is not the
  demo site, or a browser profile name.
