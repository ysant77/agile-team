# Demo video: shot list and narration (7 Dec 2026, draft 2; draft 5 lines of 12 Dec)

> **Draft 5 wording: approved by the owner on 13 Dec 2026.** The shot 8 voice, the extra line of
> the figures card and the "Recorded on production 2.5.0, 4 Dec" label of shots 4, 5 and 5a are the
> wording of video draft 5. The owner approved draft 5 as it is, with the label position and the
> automation cursor in shot 8. The earlier wording is in the history of this file.
> **Shot 8 label: approved by the owner on 13 Dec 2026.** Shot 8 carries the label
> "Recorded on production 2.6.0, 9 Dec", in the same style and corner as the label of shots 4, 5 and 5a.

This version replaces the shot list of 4 Dec (fourth version). It keeps the order of the shots and
changes four things, from the review of the 4 Dec draft:

1. **Narration for the full cut.** The 4 Dec draft had about 110 s of 200 s with no voice, with
   gaps of 11 to 22 s. Each shot now has narration that fills it: the shot length is the voice length
   plus at most 2 s. No gap with no narration is longer than 3 s.
2. **Zoom and hold.** Shots 2 and 4 cut to a zoomed view of the verdict ("Why" line) and hold it for
   4 to 5 s. Shot 1 opens on the merged pull request, zoomed, for 8 s.
3. **No recorder labels.** The labels of the recording tool ("Clicking", "Finding on page") are cut
   out of shots 3, 5 and 7, or cropped away.
4. **Figures card.** Set 9 has three figures with the denominator 24; "18 of 30" is a line of its own;
   the notes are in a size that reads on a laptop screen.

The shots, their lengths, their edits and their rows come from one file, the shot manifest
`docs/video/shots.json`. The plain read-aloud lines with times are in `docs/video/READ-ALOUD.md`.
The steps for the owner's recording sitting are in `docs/video/RUN-SHEET.md`.

**Limit and target.** The official rules: the video is **less than 5 minutes**, shows the project
functioning, and is **public on YouTube**, with no third-party trademarks and no copyrighted music.
Target: **about 3:30**. The main cut (shots 1 to 10) is now 3:19. Shots 5a, 6a and 7a are
conditional; use each one only if it is captured live. With 5a the cut is 3:25; with all three it
is 4:00. No music.

**Voice rule.** Each sentence of the voice is a row of `docs/CLAIM-REGISTER.md` (the column
"Row"). A sentence that is not in the register is not said. Obey "Sentences we do not say" in the
register. Do not say that the app blocks a merge: the app verifies after the merge. Do not name a
result of the repair research, and do not say that a mix of model providers is better. If a pilot
figure is named, "held" means a correct control that the reviewer stopped, so fewer held controls
is better.

**The suggested first 30 seconds.** The review of 7 Dec suggests an opening. Shots 1 and 2 use its
order (the merged pull request, the claim, the reason, the three answers, "it does not block the
merge") with the register sentences of rows 31, 2, 23, 26 and 24. Two of its sentences are not in
the register, so they are not said: "The reviewer sees the reason and can ask for the missing proof"
and "it does not decide correctness for you" (row 3 says this in shot 4).

## Where the expected texts come from

The expected panel texts are from the recording sitting of 4 Dec (production 2.5.0, two accounts,
type Bug; `docs/SUBMISSION.md`, Appendix B) and from the stored GitHub answers of the five judge
pull requests (`fixtures/judge-live/`, replayed by `scripts/judge-live.mjs`). If a text on the screen
is different from the text in this file, stop and write the difference in the run notes. Do not
record over a different result.

**Version.** The 4 Dec footage is of production 2.5.0. Production ran 2.6.0 (1b46672; `docs/RELEASE-CANDIDATE-2026-12-07.md`, section 9) from 8 Dec, ran 2.7.0 (b22f300) from 13 Dec, 13:41 SGT, ran 2.8.0 (b153382; `docs/RELEASE-2026-12-13.md`, section 5) from 13 Dec, 15:31 SGT, and runs 2.9.0 (b5fee96; `docs/RELEASE-2026-12-14.md`) from 14 Dec, 14:48 SGT. 2.8.0 changes only the panel and monitor screens. 2.7.0 changes only what the app stores, so the panel and the comments look the same. On the release the verdict
comments name people in place of account ids. The panel files did not change in a way that shows
(`src/frontend/panel.jsx` sends one more value on save) and the checks did not change
(`src/verifier/` is the same), so the panel texts of shots 1 to 7 are the same; the footage of
4 Dec stays valid. It still must not show a verdict comment of 4 Dec, because those comments show
account ids. From draft 5 (12 Dec), the voice of shot 8 says only what the shot shows: version 2.6.0 installed
on a new site, the panel open, no claim made. The count of production claims moved to a small line
of the figures card (row 19): 16 expected verdicts across versions, 3 on 2.6.0, prepared cases and
not an accuracy figure. Shots 4, 5 and 5a carry the label "Recorded on production 2.5.0, 4 Dec".
Shot 8 carries the label "Recorded on production 2.6.0, 9 Dec" (approved by the owner on 13 Dec): production runs
2.9.0 since 14 Dec, and the shot shows the install of 2.6.0 on 9 Dec.

## Source labels

Each shot has one source. The video shows it as a small caption.

- **live recording**: a screen recording of the Jira site, with real Jira users and the real
  judge pull requests of the cases repository.
- **live screenshot**: one still frame from the live site.
- **card**: an image that we prepared (`docs/video/cards/*.png`, made from `docs/video/*.md`).

## Shot list

**Cut each wait.** A verdict comes 10 s to 15 s after the claim. Cut from the claim comment straight
to the verdict.

| # | Time | Source | On the screen | Voice | Row |
|---|---|---|---|---|---|
| 1 | 0:00-0:12 | live recording | U04 (Bug, PR 18). **8 s:** the merged pull request 18, zoomed: title, **Merged**, the green check. **2 s:** the comment `claim: done` by account B. **2 s:** the panel lozenge **Contradicted**. | "A developer or an AI agent marks a Jira bug done. The pull request is merged and CI is green. But the regression test also passes on the broken version." | 31 |
| 2 | 0:12-0:35 | live recording | U04 panel at "Verdict". Then **zoom and hold 5 s** on "Not done: the evidence contradicts the claim." and "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". Then the panel again. | "Each claim gets one of three answers: Supported, Contradicted or Cannot verify. A test that passes on the old code too does not show the fix, so the claim is Contradicted. This app is for the reviewer who accepts done, and for the product owner who writes the criteria. The app checks after the merge and does not block a merge." | 2, 23, 26, 24 |
| 3 | 0:35-1:00 | live recording | A new Bug work item for U01. Account A pastes the AC line, presses **Save and record**, types 17 and a reason, presses **Link PR**. Account B comments `claim: done`. | "The input is an acceptance criterion with its named test, and the pull request. The acceptance criteria count only when a person other than the claimant recorded them in the panel. A pull request that does not name the work item counts only when a person other than the claimant links it. Named checks and evidence give the verdict; a person decides." | 28, 25, 12, 1 |
| 4 | 1:00-1:30 | live recording; label "Recorded on production 2.5.0, 4 Dec" | U01 panel: lozenge **Supported**. Then **zoom and hold 4.5 s** on "Why: all checks passed", "A person decides to merge or close the work item. No agent can do this.", "Checks: 11 verified, 0 contradicted, 0 unknown." and "reproduced: 1 test(s) fail on base by an assertion and pass on head". Then the panel again. | "On case U01 the named test fails on the base and passes on the head, and the panel lists 11 verified checks. The checks include: the named test fails on the old code by an assertion and passes on the new code; old tests still hold; changed lines are covered; the report is from the pinned workflow on the right commit. Supported means the named test passes for the reasons the panel lists. It is not a claim that the work is correct." | 36, 37, 3 |
| 5 | 1:30-1:55 | live recording; label "Recorded on production 2.5.0, 4 Dec" | U12 (Bug, label `money_semantics`, PR 20). Account B claims: **Cannot verify**, "Why: money_semantics: a person's sign-off of the merged change is required, and none is recorded". Account A presses **Sign off the merged change**. Account B claims again: **Supported**. | "A money rule needs a sign-off of the merged commit by a person who is not the claimant. On case U12 the first claim is Cannot verify: no sign-off is recorded. Another person signs off the merged commit, and the claimant claims again. With the sign-off of the merged commit, the claim is Supported." | 11 |
| 5a | +0:06 | live screenshot; label "Recorded on production 2.5.0, 4 Dec"; **only if captured live; else cut** | U12, account B presses **Sign off the merged change** and the panel refuses it. The 4 Dec capture is a still picture; label it "live screenshot". | "The claimant's own sign-off is refused; another person must sign off." | 11, 35 |
| 6 | 1:55-2:20 | card (`docs/video/cards/advice-card.png`) | The verdict path (named checks, then the verdict, then a person decides). Beside it the PM, team lead and reviewer agents, "advice, not counted in the verdict". Apart from it the autonomous repair team, "research, not in this release". | "The PM, team lead and reviewer agents give advice; the advice is not counted in the verdict. The autonomous repair team is research and is not in this release. Three Rovo agents help: the Agile PM drafts a ticket whose criteria a pipeline can check; the Agile Code Reviewer gives advice that is shown and not counted; the Agile Team Lead gives an opinion when pull requests compete, and a person decides." | 32, 38 |
| 6a | +0:20 | live recording; **only if captured live; else cut** | One Rovo advice action on development (`docs/video/RUN-SHEET.md`, shot 6a): T08 after a review by the Agile Code Reviewer, lozenge **Supported**, then "Advice from a model, not counted". | "Model advice is shown and is not counted in the verdict. As a gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only." | 1, 9, 35 |
| 7 | 2:20-2:37 | live recording | One account. A work item with no verdict: under "Sample results (recorded)" press **Show sample: Contradicted (case U04)**. The warning "It is not a verdict on this work item". Then **Close the sample**. | "With one account, the panel shows a recorded result of a real run on the demo cases; a sample is not a verdict on the work item. Showing a sample writes nothing to the work item: no comment, no verdict and no audit event." | 27 |
| 7a | +0:15 | live recording; **only if captured live; else cut** | The page **Agile team monitor**, at "Audit chain". Frame check applies. | "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks." | 15, 35 |
| 8 | 2:37-2:47 | live recording; label "Recorded on production 2.6.0, 9 Dec" (approved by the owner on 13 Dec) | The install path on a fresh site: the install link, the site pick (name hidden), the scopes; then the panel on a new work item. Frame check applies. | "Version 2.6.0, installed on a new site in our own organization. The panel is open. No claim is made on this site." | 19 |
| 9 | 2:47-3:11 | card | The figures card (`docs/video/cards/figures-card.png`). | "On blind set 9, the automated scorer counted 18 of 24 cases right, and 19 of 24 with one documented hand correction. 4 of the 24 were wrong changes that got Supported. In blind sets 6 to 9, 18 of 30 selected green-CI cases did not get Supported, and 12 did. This is a count over several builds, not a pooled rate. The app verifies after the merge." | 34 (22, 24) |
| 10 | 3:11-3:19 | card | The end card (`docs/video/cards/end-card.png`). | "Named checks establish the evidence. Agents assist the team. People keep the final decision." | 33 |

Length: the main cut (shots 1 to 10) is 3:19. With 5a it is 3:25. With 5a, 6a and 7a it is 4:00.

**Conditional shots.**

- **5a (claimant refusal).** Seen once on production 2.5.0 in the sitting of 4 Dec (row 11), and
  captured as a still picture in the dark theme. The same text was seen on the development build
  of 2.6.0 (8 Dec); it is not re-verified on production on the release. Draft 2 uses it.
- **6a (reviewer advice).** A reviewer agent was not verified on production (row 35). Record it on
  development only, by the steps of the run sheet, or cut it. Shot 6 says the same point as a card.
- **7a (monitor).** The monitor page was not checked on the fresh site. Record it by the steps of the
  run sheet, or cut it.

## Cards

The cards are made by `node scripts/render-cards.mjs` from `docs/video/*.md`, and
`test/video-cards.test.js` checks them.

- **Shot 6, advice card:** `docs/video/cards/advice-card.png`.
- **Shot 9, figures card:** `docs/video/cards/figures-card.png`. One row of three large numerals for
  set 9: "18 of 24" (by the automated scorer), "19 of 24" (with one documented hand correction) and
  "4 of 24" (wrong changes that got Supported, unsafe). A row of its own: "18 of 30" selected
  green-CI cases in sets 6 to 9 did not get Supported; 12 of 30 did. The notes, at 38 px on a
  1920 px frame (25 px at 1280 px): the three kinds of the 4 unsafe; "a count over several builds,
  not a pooled rate"; "The app verifies after the merge. It does not block a merge."
- **Shot 10, end card:** `docs/video/cards/end-card.png`.

## The voice, as one script

Read this aloud in one take, or shot by shot. Each sentence is a row of the claim register. The
bracketed lines are not read. The times are in `docs/video/READ-ALOUD.md`.

> [1, U04 claim] A developer or an AI agent marks a Jira bug done. The pull request is merged and
> CI is green. But the regression test also passes on the broken version.
>
> [2, U04 verdict] Each claim gets one of three answers: Supported, Contradicted or Cannot verify.
> A test that passes on the old code too does not show the fix, so the claim is Contradicted. This
> app is for the reviewer who accepts done, and for the product owner who writes the criteria. The
> app checks after the merge and does not block a merge.
>
> [3, setup] The input is an acceptance criterion with its named test, and the pull request. The
> acceptance criteria count only when a person other than the claimant recorded them in the panel.
> A pull request that does not name the work item counts only when a person other than the claimant
> links it. Named checks and evidence give the verdict; a person decides.
>
> [4, U01] On case U01 the named test fails on the base and passes on the head, and the panel lists
> 11 verified checks. The checks include: the named test fails on the old code by an assertion and
> passes on the new code; old tests still hold; changed lines are covered; the report is from the
> pinned workflow on the right commit. Supported means the named test passes for the reasons the
> panel lists. It is not a claim that the work is correct.
>
> [5, U12] A money rule needs a sign-off of the merged commit by a person who is not the claimant.
> On case U12 the first claim is Cannot verify: no sign-off is recorded. Another person signs off
> the merged commit, and the claimant claims again. With the sign-off of the merged commit, the
> claim is Supported.
>
> [5a, only if captured live] The claimant's own sign-off is refused; another person must sign off.
>
> [6, advice card] The PM, team lead and reviewer agents give advice; the advice is not counted in
> the verdict. The autonomous repair team is research and is not in this release. Three Rovo agents
> help: the Agile PM drafts a ticket whose criteria a pipeline can check; the Agile Code Reviewer
> gives advice that is shown and not counted; the Agile Team Lead gives an opinion when pull requests
> compete, and a person decides.
>
> [6a, only if captured live] Model advice is shown and is not counted in the verdict. As a gate on
> set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is
> advice only.
>
> [7, sample] With one account, the panel shows a recorded result of a real run on the demo cases;
> a sample is not a verdict on the work item. Showing a sample writes nothing to the work item: no
> comment, no verdict and no audit event.
>
> [7a, only if captured live] Every verdict, approval, link and sign-off is an event in a hash chain
> that the monitor page checks.
>
> [8, install] Version 2.6.0, installed on a new site in our own organization.
> The panel is open. No claim is made on this site.
>
> [9, figures] On blind set 9, the automated scorer counted 18 of 24 cases right, and 19 of 24 with
> one documented hand correction. 4 of the 24 were wrong changes that got Supported. In blind sets 6
> to 9, 18 of 30 selected green-CI cases did not get Supported, and 12 did. This is a count over
> several builds, not a pooled rate. The app verifies after the merge.
>
> [10, close] Named checks establish the evidence. Agents assist the team. People keep the final
> decision.

## After the recording

- Write the version of the site, the work item keys, and each verdict in the run notes.
- Write any text that was different from this file, with the shot number.
- Tick each line of `docs/video/SHOT-TO-CLAIM-CHECKLIST.md`.
- Do the frame check (`docs/video/RECORDING-PLAN.md`) on the cut, also after each zoom or crop.
- Check the length (less than 5 minutes). Publish only with the owner's approval.
