# Story film v3: voice script (14 Dec 2026)

The voice of the story film v3 (about 2:30). The beats, the captions, the tags and the claim register
rows are in `docs/video/story-v3-shots.json`. The voice is short: one line for each beat, in plain
spoken English. No sentence says more than its register row. The table "Each sentence and its
source" gives the row of every sentence, or says that it is a text the panel shows in that beat, or a
question.

Build: `node scripts/final-cut.mjs --manifest docs/video/story-v3-shots.json --script
docs/video/STORY-V3-SCRIPT.md`. The picture-only cut is the same command with `--silent`.

## The voice, as one script

> [1, today] A developer or an AI agent marks a Jira bug done.

> [2, U04 item] Take case U04.

> [3, merged] The pull request is merged.

> [4, CI] CI is green.

> [5, accept] So the bug is accepted as done.

> [6, gap 1] But does the test fail before the fix?

> [7, gap 2] Is the CI report from this commit?

> [8, gap 3] Who recorded the criteria?

> [9, gap 4] And who signs off a money rule?

> [10, broken] In U04, the regression test also passes on the broken version.

> [11, green CI] In our selected cases, a green CI was not sufficient.

> [12, title] Agile team verifier checks the claim against the evidence.

> [13, panel] It is one panel on the Jira work item.

> [14, verdicts] Each claim gets one of three answers: Supported, Contradicted or Cannot verify.

> [15, checks] Named checks and evidence give the verdict.

> [16, U01] On U01, the named test fails on the base and passes on the head.

> [17, limits] The panel also names what was not checked.

> [18, decision] A person decides.

> [19, U04 band] Back to U04. It comes back Contradicted.

> [20, U04 why] The named test passes on the old code too.

> [21, U04 tiles] So it does not show the fix.

> [22, U04 next] Fix the change or the test, then claim again.

> [23, U12] Case U12 has a money rule. The first claim is Cannot verify.

> [24, U12 refused] The claimant is refused.

> [25, U12 sign-off] A person who is not the claimant signs off the merged commit.

> [26, U12 history] The claim is made again, and now it is Supported.

> [27, monitor] Every verdict and sign-off is an event in a hash chain that the monitor checks.

> [28, loop] Model advice from the Rovo agents is shown and is not counted in the verdict.

> [29, weak] Weak tests still pass. The app does not read the text of the criteria.

> [30, set 9] On blind set 9, 19 of 24 cases were right, with one hand correction.

> [31, unsafe] 4 wrong changes were Supported. The app checks after the merge.

> [32, question] So, is done really done?

> [33, end] Named checks establish the evidence. Agents assist the team. People keep the final
> decision.

## Each sentence and its source

| Sentence | Source |
|---|---|
| A developer or an AI agent marks a Jira bug done. | row 31 |
| Take case U04. | screen |
| The pull request is merged. | row 31 |
| CI is green. | row 31 |
| So the bug is accepted as done. | row 31 (composed illustration) |
| But does the test fail before the fix? | question |
| Is the CI report from this commit? | question |
| Who recorded the criteria? | question |
| And who signs off a money rule? | question |
| In U04, the regression test also passes on the broken version. | row 31 |
| In our selected cases, a green CI was not sufficient. | row 30 |
| Agile team verifier checks the claim against the evidence. | rows 1, 2 |
| It is one panel on the Jira work item. | screen |
| Each claim gets one of three answers: Supported, Contradicted or Cannot verify. | row 2 |
| Named checks and evidence give the verdict. | row 1 |
| On U01, the named test fails on the base and passes on the head. | row 36 |
| The panel also names what was not checked. | panel (tab "Limits") |
| A person decides. | row 1; panel ("Human decision") |
| Back to U04. | screen |
| It comes back Contradicted. | row 23; panel |
| The named test passes on the old code too. | row 23; panel |
| So it does not show the fix. | row 23; panel ("Bug reproduced: failed.") |
| Fix the change or the test, then claim again. | panel ("Human decision") |
| Case U12 has a money rule. | row 11 |
| The first claim is Cannot verify. | row 11; panel ("Verdicts") |
| The claimant is refused. | row 11 |
| A person who is not the claimant signs off the merged commit. | row 11 |
| The claim is made again, and now it is Supported. | row 11; panel ("Verdicts") |
| Every verdict and sign-off is an event in a hash chain that the monitor checks. | row 15 |
| Model advice from the Rovo agents is shown and is not counted in the verdict. | row 1 |
| Weak tests still pass. | row 7 |
| The app does not read the text of the criteria. | row 7 |
| On blind set 9, 19 of 24 cases were right, with one hand correction. | rows 22, 34 |
| 4 wrong changes were Supported. | rows 22, 34 |
| The app checks after the merge. | row 24 |
| So, is done really done? | question |
| Named checks establish the evidence. Agents assist the team. People keep the final decision. | row 33 |
