# Story film: voice script (13 Dec 2026, candidate 2)

The voice of the story film (4:00 to 4:50). The shots, the overlays and the claim register rows are
in `docs/video/story-shots.json`. `node scripts/final-cut.mjs --manifest docs/video/story-shots.json
--script docs/video/STORY-SCRIPT.md` builds it; `test/story-film.test.js` checks that this file, the
manifest and `docs/CLAIM-REGISTER.md` agree.

The voice is plain spoken English: short sentences, one idea each. No sentence says more than its
register row. The table "Each sentence and its source" gives the row of every sentence, or says that
it is a text the panel shows in that shot, a question, or a description of the screen.

The tags on screen say which version each recording shows. Production runs 2.7.0 since 13 Dec
(`docs/RELEASE-2026-12-13.md`). The 3:24 cut (`docs/VIDEO-SCRIPT.md`, `docs/video/shots.json`) is the
fallback.

## The voice, as one script

> [1, pain card] A developer, or an AI agent, marks a Jira bug done. The pull request is merged. CI
> is green. But who checks the claim against the evidence?

> [2, U04 claim] Take case U04. It looks finished. But its regression test also passes on the broken
> version.

> [3, how card] Here is how the app works. A teammate records the acceptance criterion, with its
> named test, and links the pull request. The claimant comments claim: done. Named checks read the
> evidence and give one of three answers: Supported, Contradicted or Cannot verify.

> [4, U01 setup] On a new bug, account A records the criterion and links pull request 17. First the
> criterion is saved, with its named test. Then the pull request is linked. That has to be a person
> other than the claimant. Otherwise the criteria and the link do not count. Then the claimant asks
> for a verdict.

> [5, U04 verdict] U04 comes back Contradicted. The panel says why. The named test passes on the old
> code too. So it does not show the fix. Under the verdict, the panel lists what was proved, what
> failed, and what was not checked. The app checks after the merge. It does not block a merge.

> [6, U01 verdict] U01 is different. The named test fails on the old code and passes on the new code.
> The panel lists 11 verified checks. Old tests still hold, changed lines are covered, and the report
> comes from the pinned workflow. Supported means the test passes for the reasons listed. It does not
> say the work is correct. A person decides to merge or close.

> [7, U12] Case U12 has a money rule. A person who is not the claimant must sign off the merged
> commit. The first claim is Cannot verify, because no sign-off is recorded. Account A signs off. The
> claimant claims again, and now it is Supported. The panel keeps both verdicts, in order.

> [8, U12 refused] The claimant cannot sign off their own claim. Another person must sign off.

> [9, advice card] Three Rovo agents help the team. The Agile PM drafts tickets with checkable
> criteria. The Code Reviewer gives advice. The Team Lead gives an opinion when pull requests compete.
> Their advice is shown, and it is not counted in the verdict. An autonomous repair team is research,
> not in this release.

> [10, figures card] On blind set 9, the automated scorer counted 18 of 24 cases right. 4 wrong
> changes still got Supported. The green-CI figures on the card are a count over several builds, not
> a pooled rate.

> [11, install] Here is the app on a new site. The panel is open. No claim is made on this site.

> [12, sample] With one account, you can still look. Show sample opens a recorded result of a real
> run on the demo cases. A sample is not a verdict. It writes nothing to the work item.

> [13, try card] With two accounts, you can claim done on the five demo cases yourself. Production now
> runs 2.7.0. Each recording says which version it shows.

> [14, close] Named checks establish the evidence. Agents assist the team. People keep the final
> decision.

## Each sentence and its source

| Sentence | Source |
|---|---|
| A developer, or an AI agent, marks a Jira bug done. | row 31 |
| The pull request is merged. | row 31 |
| CI is green. | row 31 |
| But who checks the claim against the evidence? | question |
| Take case U04. | screen |
| It looks finished. | row 31 |
| But its regression test also passes on the broken version. | row 31 |
| Here is how the app works. | screen |
| A teammate records the acceptance criterion, with its named test, and links the pull request. | rows 28, 25, 12 |
| The claimant comments claim: done. | row 28; docs/JUDGE-PATH.md |
| Named checks read the evidence and give one of three answers: Supported, Contradicted or Cannot verify. | rows 1, 2 |
| On a new bug, account A records the criterion and links pull request 17. | screen |
| First the criterion is saved, with its named test. | screen; row 28 |
| Then the pull request is linked. | screen; row 12 |
| That has to be a person other than the claimant. | rows 25, 12 |
| Otherwise the criteria and the link do not count. | rows 25, 12 |
| Then the claimant asks for a verdict. | row 28 |
| U04 comes back Contradicted. | row 23; panel |
| The panel says why. | panel |
| The named test passes on the old code too. | row 23; panel |
| So it does not show the fix. | row 23 |
| Under the verdict, the panel lists what was proved, what failed, and what was not checked. | panel |
| The app checks after the merge. | row 24 |
| It does not block a merge. | row 24 |
| U01 is different. | screen |
| The named test fails on the old code and passes on the new code. | row 36 |
| The panel lists 11 verified checks. | row 36 |
| Old tests still hold, changed lines are covered, and the report comes from the pinned workflow. | row 37 |
| Supported means the test passes for the reasons listed. | row 3 |
| It does not say the work is correct. | row 3 |
| A person decides to merge or close. | panel; row 1 |
| Case U12 has a money rule. | row 11 |
| A person who is not the claimant must sign off the merged commit. | row 11 |
| The first claim is Cannot verify, because no sign-off is recorded. | rows 11, 2; panel |
| Account A signs off. | row 11; screen |
| The claimant claims again, and now it is Supported. | row 11 |
| The panel keeps both verdicts, in order. | panel |
| The claimant cannot sign off their own claim. | row 11 |
| Another person must sign off. | row 11 |
| Three Rovo agents help the team. | row 38 |
| The Agile PM drafts tickets with checkable criteria. | row 38 |
| The Code Reviewer gives advice. | row 38 |
| The Team Lead gives an opinion when pull requests compete. | row 38 |
| Their advice is shown, and it is not counted in the verdict. | rows 1, 38 |
| An autonomous repair team is research, not in this release. | row 32 |
| On blind set 9, the automated scorer counted 18 of 24 cases right. | rows 34, 22 |
| 4 wrong changes still got Supported. | rows 34, 22 |
| The green-CI figures on the card are a count over several builds, not a pooled rate. | rows 34, 24 |
| Here is the app on a new site. | row 19; screen |
| The panel is open. | screen |
| No claim is made on this site. | screen |
| With one account, you can still look. | row 27 |
| Show sample opens a recorded result of a real run on the demo cases. | row 27 |
| A sample is not a verdict. | row 27 |
| It writes nothing to the work item. | row 27; panel |
| With two accounts, you can claim done on the five demo cases yourself. | rows 16, 19 |
| Production now runs 2.7.0. | docs/RELEASE-2026-12-13.md |
| Each recording says which version it shows. | screen |
| Named checks establish the evidence. | row 33 |
| Agents assist the team. | row 33 |
| People keep the final decision. | row 33 |
