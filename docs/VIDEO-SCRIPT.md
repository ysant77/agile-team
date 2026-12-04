# Demo video: shot list (4 Dec 2026, fourth version)

This version replaces the shot list of 30 Nov (third version, 15 shots, 4:38). The shot list here
and `docs/video/RECORDING-PLAN.md` use the same shot numbers. The check for each shot is in
`docs/video/SHOT-TO-CLAIM-CHECKLIST.md`.

**Limit and target.** The official rules (read by the owner on 30 Nov 2026): the video is **less
than 5 minutes**, shows the project functioning, and is **public on YouTube**, with no third-party
trademarks and no copyrighted music without permission. Target: **about 3:30** for the main cut.
Three shots are conditional (5a, 6a and 7a). Use each one only if it is captured live; else cut
it. With all three the cut is about 4:15.

**Voice rule.** Each sentence of the voice is a row of `docs/CLAIM-REGISTER.md` (the column
"Row"). A sentence that is not in the register is not said. Obey "Sentences we do not say" in the
register. Do not say that the app blocks a merge: the app verifies after the merge.

## Where the expected texts come from

The expected panel texts are from a stored record: the GitHub answers of the five judge pull
requests, recorded on 24 Nov (`fixtures/judge-live/`), replayed through the panel's own actions,
`verifyClaim` and `src/verdict-view.js` (`scripts/judge-live.mjs`; `test/judge-live.test.js` checks
the verdicts). The live results of 1 Dec (production 2.4.0 and, for U01, 2.5.0; recorded 4 Dec) are in
`docs/SUBMISSION.md`, Appendix B.

**Version.** Production runs 2.5.0 (built from `main` 40b45f8). Since 2.5.0 the panel shows display
names. On 2.5.0, U01 was Supported with 11 checks and the line "reproduced". U04 and U12 were seen
on 2.4.0 only. Check U04 and U12 on 2.5.0 before the recording, and write the version in the run
notes.

If a text on the screen is different from the text in this file, stop the recording and write the
difference in the run notes. Do not record over a different result.

## Source labels

Each shot has one source. The video shows it as a small caption.

- **live recording**: a screen recording of the Jira site in the recording sitting, with real
  Jira users and the real judge pull requests of the cases repository.
- **live screenshot**: one still frame from the live site.
- **replay**: the recorded GitHub answers in `fixtures/judge-live/`, replayed by
  `scripts/judge-live.mjs`. Use it only to check a text before the recording. No main shot uses a
  replay on the screen.
- **card**: an image that we prepared (`docs/video/cards/*.png`, made from `docs/video/*.md`).

## Shot list

**Cut each wait.** A verdict comes about 15 s after the claim. Cut from the claim comment straight
to the verdict.

| # | Time | Source | On the screen | Voice | Row |
|---|---|---|---|---|---|
| 1 | 0:00-0:12 | live recording | U04 (Bug, PR 18). The merged pull request 18 with its green CI check. Then the comment `claim: done` by account B. Then the panel lozenge **Contradicted**. | "A developer or an AI agent marks a Jira bug done. The pull request is merged and CI is green. But the regression test also passes on the broken version." | 31 |
| 2 | 0:12-0:35 | live recording | U04 panel at "Verdict": "Not done: the evidence contradicts the claim." and "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". | "Each claim gets one of three answers: Supported, Contradicted or Cannot verify. A test that passes on the old code too does not show the fix, so the claim is Contradicted." | 2, 23 |
| 3 | 0:35-1:00 | live recording | A new Bug work item for U01. Account A pastes the AC line, presses **Save and record**, types 17 and a reason, presses **Link PR**. Account B comments `claim: done`. | "The input is an acceptance criterion with its named test, and the pull request. A person who is not the claimant records the criteria and links the pull request." | 28, 25, 12 |
| 4 | 1:00-1:30 | live recording | U01 panel: lozenge **Supported**; "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed"; "Checks: 11 verified, 0 contradicted, 0 unknown"; then "Not checked: whether the test covers every case of the criterion." | "On case U01 the named test fails on the base and passes on the head, and the panel lists 11 verified checks. Supported means the named test passes for the reasons the panel lists; it is not a claim that the work is correct." | 36, 3 |
| 5 | 1:30-2:00 | live recording | U12 (Bug, label `money_semantics`, PR 20). Account B claims: **Cannot verify**, "Why: money_semantics: a person's sign-off of the merged change is required, and none is recorded". Account A presses **Sign off the merged change**. Account B claims again: **Supported**. | "A money rule needs a sign-off of the merged commit by a person who is not the claimant. With the sign-off of the merged commit, the claim is Supported." | 11 |
| 5a | +0:10 | live recording; **only if captured live; else cut** | U12, account B presses **Sign off the merged change** and the panel refuses it: "The person who made the claim cannot sign off." | "The claimant is refused." | 11, 35 |
| 6 | 2:00-2:25 | card (`docs/video/cards/advice-card.png`) | A diagram: the verdict path (named checks, then the verdict, then a person decides). Beside it the PM, team lead and reviewer agents, labelled "advice, not counted in the verdict". Apart from it the autonomous repair team, labelled "research, not in this release". | "The PM, team lead and reviewer agents give advice; the advice is not counted in the verdict. The autonomous repair team is research and is not in this release." | 32 |
| 6a | +0:20 | live recording; **only if captured live; else cut** | T08 (Story, PR 21) after a review by the Agile Code Reviewer: lozenge **Supported**, then "Advice from a model, not counted". | "Model advice is shown and is not counted in the verdict. As a gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only." | 1, 9, 35 |
| 7 | 2:25-2:45 | live recording | One account. A work item with no verdict: under "Sample results (recorded)" press **Show sample: Contradicted (case U04)**. The warning "It is not a verdict on this work item". Then **Close the sample**. | "With one account, the panel shows a recorded result of a real run on the demo cases; a sample is not a verdict on the work item." | 27 |
| 7a | +0:15 | live recording; **only if captured live; else cut** | The page **Agile team monitor**, at "Audit chain". Frame check applies. | "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks." | 15, 35 |
| 8 | 2:45-3:00 | live recording | The install path: open the install link, pick the site, approve the scopes; then the panel on a new work item. Frame check applies (site name). | "The app is deployed to production and installs from its installation link." | 19 |
| 9 | 3:00-3:18 | card | The figures card (`docs/video/cards/figures-card.png`). | "Set 9: 18 of 24 by the automated scorer, 19 of 24 with one documented hand correction; 4 unsafe Supported. 18 of 30 selected green-CI cases did not get Supported; 12 did; several builds; not a pooled rate; the app verifies after the merge." | 34 (22, 24) |
| 10 | 3:18-3:30 | card | The end card (`docs/video/cards/end-card.png`). | "Named checks establish the evidence. Agents assist the team. People keep the final decision." | 33 |

Length: the main cut (shots 1 to 10) is 3:30. With 5a, 6a and 7a it is 4:15.

**Conditional shots.** Before the sitting of 4 Dec these screens were not verified on a live
production site (row 35). The sitting captured 5a only:

- **5a (claimant refusal).** The refusal is built and measured (row 11). It was seen once on
  production 2.5.0 in the recording sitting (4 Dec), and captured as a still picture, not a clip.
- **6a (reviewer advice).** A reviewer agent was not verified on production. Not tried in the
  sitting of 4 Dec, so cut it. Shot 6 says the same point as a diagram.
- **7a (monitor).** The monitor page was not checked on the fresh site. Not tried in the sitting of
  4 Dec, so cut it.

## Cards

The cards are made by `node scripts/render-cards.mjs` from `docs/video/*.md`, and
`test/video-cards.test.js` checks them (the committed HTML equals a fresh build; the figures card
keeps the misses and the qualifications; the end card and the advice card keep their text).

- The opening card is not in the new cut. Shot 1 is a live recording.
- **Shot 6, advice card:** `docs/video/cards/advice-card.png`, from `docs/video/advice-card.md`.
  The verdict path (named checks, then the verdict, then a person decides), the PM, team lead and
  reviewer agents labelled "advice, not counted in the verdict", and the autonomous repair team
  labelled "research, not in this release".
- **Shot 9, figures card:** `docs/video/cards/figures-card.png`. Four large numerals with short
  labels: "18 of 24" (set 9, by the automated scorer), "19 of 24" (set 9, with one documented hand
  correction), "4 unsafe" (set 9: changes that got Supported) and "18 of 30" (selected green-CI
  cases not Supported; 12 were). Under them, in small type: the three kinds of the 4, "sets 6 to 9,
  several builds, not a pooled rate", and "The app verifies after the merge. It does not block a
  merge."
- **Shot 10, end card:** `docs/video/cards/end-card.png`: "Named checks establish the evidence.
  Agents assist the team. People keep the final decision."

## The voice, as one script

Read this aloud in one take, or shot by shot. Each sentence is a row of the claim register. The
bracketed lines are not read.

> [1, U04 claim] A developer or an AI agent marks a Jira bug done. The pull request is merged and
> CI is green. But the regression test also passes on the broken version.
>
> [2, U04 verdict] Each claim gets one of three answers: Supported, Contradicted or Cannot verify.
> A test that passes on the old code too does not show the fix, so the claim is Contradicted.
>
> [3, setup] The input is an acceptance criterion with its named test, and the pull request. A
> person who is not the claimant records the criteria and links the pull request.
>
> [4, U01] On case U01 the named test fails on the base and passes on the head, and the panel
> lists 11 verified checks. Supported means the named test passes for the reasons the panel lists;
> it is not a claim that the work is correct.
>
> [5, U12] A money rule needs a sign-off of the merged commit by a person who is not the claimant.
> With the sign-off of the merged commit, the claim is Supported.
>
> [5a, only if captured live] The claimant is refused.
>
> [6, advice diagram] The PM, team lead and reviewer agents give advice; the advice is not counted
> in the verdict. The autonomous repair team is research and is not in this release.
>
> [6a, only if captured live] Model advice is shown and is not counted in the verdict. As a gate on
> set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is
> advice only.
>
> [7, sample] With one account, the panel shows a recorded result of a real run on the demo cases;
> a sample is not a verdict on the work item.
>
> [7a, only if captured live] Every verdict, approval, link and sign-off is an event in a hash chain
> that the monitor page checks.
>
> [8, install] The app is deployed to production and installs from its installation link.
>
> [9, figures] Set 9: 18 of 24 by the automated scorer, 19 of 24 with one documented hand
> correction; 4 unsafe Supported. 18 of 30 selected green-CI cases did not get Supported; 12 did;
> several builds; not a pooled rate; the app verifies after the merge.
>
> [10, close] Named checks establish the evidence. Agents assist the team. People keep the final
> decision.

## After the recording

- Write the version of the site, the work item keys, and each verdict in the run notes.
- Write any text that was different from this file, with the shot number.
- Tick each line of `docs/video/SHOT-TO-CLAIM-CHECKLIST.md`.
- Do the frame check (`docs/video/RECORDING-PLAN.md`) on the cut.
- Check the length (less than 5 minutes), upload to YouTube as public, and put the link in
  `docs/SUBMISSION.md`, "Links".
