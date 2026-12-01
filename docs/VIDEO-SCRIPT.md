# Demo video: shot list (30 Nov 2026, third version; updated 1 Dec)

**Limit and target.** The official rules (read by the owner on 30 Nov 2026): the video is **less
than 5 minutes**, shows the project functioning, and is **public on YouTube**, with no third-party
trademarks and no copyrighted music without permission. Target: **4:15 to 4:40**. The full cut
below is 4:38. One shot is conditional (shot 11, T08 advice); the fallback is at the end of the
table.

**Voice rule.** Each sentence of the voice is a row of `docs/CLAIM-REGISTER.md` (the column
"Row"). A sentence that is not in the register is not said. Do not say "proves the work is
correct", "stopped", "prevented", "tamper-proof" or "safe" (see "Sentences we do not say"
in the register).

**How to record.** `docs/video/RECORDING-PLAN.md` gives the work items, who does each click, what
to cut and the frame check, for one sitting.

## Where the expected texts come from

The expected panel texts are from a stored record: the GitHub answers of the five judge pull
requests, recorded on 24 Nov (`fixtures/judge-live/`), replayed through the panel's own actions,
`verifyClaim` and `src/verdict-view.js` (`scripts/judge-live.mjs`; `test/judge-live.test.js` checks
the verdicts). Commit hashes, coverage figures, check names and test names on the screen are the
same as in the replay. Times, audit sequence numbers and people are different on the site.

**Version.** The texts are those of the first-contact panel (`docs/UI-LIST.md`), which is on
development 5.19.0 and on production 2.3.0 (`main` 30b4747). Shot 13 needs the sample button
(PR 141), which is on development 5.20.0 and on production 2.4.0 (30 Nov); on production 2.4.0 on
1 Dec a sample was opened and closed, and the real verdict was unchanged. Write the version in the run notes. At the panel width the name after "linked by" and
"Signed off by" is on its own line, with its avatar; that is the expected layout.

If a text on the screen is different from the text in this file, stop the recording and write the
difference in the run notes. Do not record over a different result.

## Source labels

Each shot has one label, and the video shows it as a small caption.

- **live**: a screen recording of the Jira site during this sitting, with real Jira users and the
  real judge pull requests of the cases repository.
- **scripted**: a card that we prepared (`docs/video/cards/*.png`, made from `docs/video/*.md`).

## Shot list

**Cut each wait.** A verdict comes about 15 s after the claim. Cut from the claim comment straight
to the verdict; do not record the wait.

| # | Time | Source | Work item and click path | Expected text on the screen | Voice | Row |
|---|---|---|---|---|---|---|
| 1 | 0:00-0:20 | scripted | The opening card (`docs/video/cards/opening-card.png`) | The card text | "A person or an AI agent writes done on a work item, and the reviewer sees green CI. In our selected cases, a green CI was not sufficient: 30 selected cases had green CI, and the right answer was not Supported. This app is for the reviewer who accepts done, and for the product owner who writes the criteria." | 30, 26 |
| 2 | 0:20-0:40 | live | A Jira site that does not have the app: open the installation link, pick the site, approve the scopes; then open a new work item and show the panel **Agile team verifier**. | The consent screen with the app's scopes; then the panel with "1. Edit the acceptance criteria", "2. Linked pull request", "3. Claim". | "The app is deployed to production and installs from its installation link." | 19 |
| 3 | 0:40-1:05 | live | Work item U01, account A. In the other tab, pull request 17 of the demo cases repository: its title and the test `test_a_huge_account_id_is_404`. Back in the panel: paste the AC line under "1. Edit the acceptance criteria", press **Save and record**; under "2. Linked pull request" type 17 and a reason, press **Link PR**. | "1 AC(s) saved and recorded. Audit seq N."; "PR #17, linked by", the name of account A | "The input is an acceptance criterion with its named test, and the pull request; a person who is not the claimant records the criteria and links the pull request." | 28, 25, 12 |
| 4 | 1:05-1:15 | live | Work item U01, account B: add the comment `claim: done`. | The comment `claim: done` | "Each claim gets one of three answers: Supported, Contradicted or Cannot verify." | 2 |
| 5 | 1:15-1:45 | live | U01: the panel at "Verdict"; scroll to "What was not checked". Frame check applies. | Lozenge **Supported**. "Done by the code checks. A person decides to merge or close." "Why: all checks passed". "Human decision": "A person decides to merge or close the work item. No agent can do this." Under "What was proved", first: "AC1 test_passes(test_a_huge_account_id_is_404): test_a_huge_account_id_is_404 passed", "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed". Under "What was not checked": "Not checked: whether the test covers every case of the criterion." | "Supported means the named test passes for the reasons the panel lists; it is not a claim that the work is correct." | 3 |
| 6 | 1:45-2:10 | live | Work item U04, account B: `claim: done`; cut to the panel at "Verdict" and "What failed". | Lozenge **Contradicted**. "Not done: the evidence contradicts the claim." "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". | "A test that passes on the old code too does not show the fix, so the claim is Contradicted." | 23 |
| 7 | 2:10-2:30 | live | Work item U12, account B: `claim: done`; cut to the panel at "Verdict". | Lozenge **Cannot verify**. "Not decided: some evidence is missing or not trusted." "Why: money_semantics: a person's sign-off of the merged change is required, and none is recorded". "Human decision": "Supply the missing evidence (see "What was not checked"), then claim again. For a money rule, a person who is not the claimant signs off under "Sign-off of the merged change"." | "A money rule needs a sign-off of the merged commit by a person who is not the claimant." | 11 |
| 8 | 2:30-2:42 | live | U12, account B. "Sign-off of the merged change": type a reason, press **Sign off the merged change**. | "Merged commit b601a06. The person who made the claim cannot sign off." Then: "You made the latest "done" claim on this work item, so you cannot sign it off. Another person must sign off." | "The claimant is refused." | 11 |
| 9 | 2:42-2:55 | live | U12, account A. Type a reason, press **Sign off the merged change**. | "Signed off by", the name of account A, "for commit b601a06 on <date>. Audit seq <N>." | "A second person signs off the merged commit." | 11 |
| 10 | 2:55-3:07 | live | U12, account B: `claim: done` again; cut to the panel at "Verdict". Do not show the "human_signoff" line. | Lozenge **Supported**. "Why: all checks passed". | "With the sign-off of the merged commit, the claim is Supported." | 11 |
| 11 | 3:07-3:27 | live, **conditional** | Work item T08, account B: `claim: done`; cut to the panel at "Verdict", then scroll to the advice. Needs a review of pull request 21 by the Agile Code Reviewer (account A, Rovo chat) **before** the claim, and the check in the recording plan. | Lozenge **Supported**; then "Advice from a model, not counted" with the reviewer's findings. | "Model advice is shown and is not counted in the verdict. As a gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only." | 1, 9 |
| 12 | 3:27-3:45 | live | The page **Agile team monitor** (Apps menu), account A, at "Audit chain". Frame check applies. | "Chain verified to seq N (M events). Head hash ...". | "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks." | 15 |
| 13 | 3:45-4:00 | live | A new work item with no verdict, account B (one account): under "Sample results (recorded)" press **Show sample: Contradicted (case U04)**; then **Close the sample**. | The warning "Sample: a recorded result of a real run on the demo cases (case U04, ...). It is not a verdict on this work item. ..."; the sample result; after "Close the sample", the panel as before. | "With one account, the panel shows a recorded result of a real run on the demo cases; a sample is not a verdict on the work item." | 27 |
| 14 | 4:00-4:25 | scripted, then live | The figures card (`docs/video/cards/figures-card.png`), then the U01 panel at "Never checked by the code checks". | The card text; then the five lines of "Never checked by the code checks", for example "The text of the acceptance criteria: only the named tests and the mechanical checks are run." | "On blind set 9, 19 of 24 cases were right, with one hand correction; the scoring script gives 18. 4 unsafe changes got Supported. Weak tests and harmful changes that no test exercises still pass. The app checks after the merge; it does not block a merge." | 22, 8, 24 |
| 15 | 4:25-4:38 | scripted | The end card (`docs/video/cards/end-card.png`) | The card text | "Named checks and evidence give the verdict; a person decides." | 1 |

**Fallbacks for the conditional shots.**

- **Shot 11 (T08 advice).** The advice was shown beside a verdict once, on development on 22 Nov;
  it was never verified on production (`docs/BONUS-PRIZES-2026-11-30.md`). Record it only if the
  check in the recording plan shows the advice on the recording site. Else cut it (-20 s), and say
  row 1 and row 9 over shot 14's figures card instead: no new screen.
- **Shot 13 (sample button).** Not conditional since 1 Dec: on production 2.4.0 a sample was
  opened and closed, and the real verdict was unchanged. If a take fails, cut it (-15 s).
- **With both cut** the cut is 4:03. To stay in the target, add the person check (20 s, after shot
  4): account B links pull request 18 on a new U04 work item, claims, and gets **Cannot verify**
  with "the link to PR #18 was made by the claimant, so it does not count; another person links the
  PR". Voice: "A pull request that does not name the work item counts only when a person other than
  the claimant links it." (row 12). This screen was not seen live before; check it in the
  preparation.

## The voice, as one script

Read this aloud in one take, or shot by shot. Each sentence is a row of the claim register. The
bracketed lines are not read.

> [1, opening card] A person or an AI agent writes done on a work item, and the reviewer sees
> green CI. In our selected cases, a green CI was not sufficient: 30 selected cases had green CI,
> and the right answer was not Supported. This app is for the reviewer who accepts done, and for
> the product owner who writes the criteria.
>
> [2, install] The app is deployed to production and installs from its installation link.
>
> [3, input] The input is an acceptance criterion with its named test, and the pull request; a
> person who is not the claimant records the criteria and links the pull request.
>
> [4, claim] Each claim gets one of three answers: Supported, Contradicted or Cannot verify.
>
> [5, Supported] Supported means the named test passes for the reasons the panel lists; it is not a
> claim that the work is correct.
>
> [6, Contradicted] A test that passes on the old code too does not show the fix, so the claim is
> Contradicted.
>
> [7, Cannot verify] A money rule needs a sign-off of the merged commit by a person who is not the
> claimant.
>
> [8] The claimant is refused.
>
> [9] A second person signs off the merged commit.
>
> [10] With the sign-off of the merged commit, the claim is Supported.
>
> [11, advice, conditional] Model advice is shown and is not counted in the verdict. As a gate on
> set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it
> is advice only.
>
> [12, audit chain] Every verdict, approval, link and sign-off is an event in a hash chain that
> the monitor page checks.
>
> [13, sample] With one account, the panel shows a recorded result of a real run on
> the demo cases; a sample is not a verdict on the work item.
>
> [14, figures] On blind set 9, 19 of 24 cases were right, with one hand correction; the scoring
> script gives 18. 4 unsafe changes got Supported. Weak tests and harmful changes that no test
> exercises still pass. The app checks after the merge; it does not block a merge.
>
> [15, end card] Named checks and evidence give the verdict; a person decides.

## After the recording

- Write the version of the site, the work item keys, and each verdict in the run notes.
- Write any text that was different from this file, with the shot number.
- Do the frame check (`docs/video/RECORDING-PLAN.md`) on the cut.
- Check the length (less than 5 minutes), upload to YouTube as public, and put the link in
  `docs/SUBMISSION.md`, "Links".
