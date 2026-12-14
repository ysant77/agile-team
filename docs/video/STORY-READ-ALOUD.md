# Read-aloud sheet (made from docs/video/STORY-SCRIPT.md and docs/video/story-shots.json)

Read each block in its time window, at a calm speed. Stop for a short breath between sentences.
Each block must end before the next time; it may end up to 2 s early. Do not add words: each
sentence is a row of docs/CLAIM-REGISTER.md. Optional shots (marked "only if captured") are read
only when that shot is in the cut; they move the later times by their length.

Record one file for each shot: voice-01.m4a, voice-02.m4a, ... voice-05a.m4a, voice-10.m4a, in a quiet
room, 20 cm to 30 cm from the microphone. The build sets the level to the target of the manifest.

## Shot 1 (0:00 to 0:12, 12 s; 27 words)

A developer, or an AI agent, marks a Jira bug done.

The pull request is merged.

CI is green.

But who checks the claim against the evidence?

## Shot 2 (0:12 to 0:24, 12 s; 16 words)

Take case U04.

It looks finished.

But its regression test also passes on the broken version.

## Shot 3 (0:24 to 0:42, 18 s; 42 words)

Here is how the app works.

A teammate records the acceptance criterion, with its named test, and links the pull request.

The claimant comments claim: done.

Named checks read the evidence and give one of three answers: Supported, Contradicted or Cannot verify.

## Shot 4 (0:42 to 1:07, 25 s; 55 words)

On a new bug, account A records the criterion and links pull request 17.

First the criterion is saved, with its named test.

Then the pull request is linked.

That has to be a person other than the claimant.

Otherwise the criteria and the link do not count.

Then the claimant asks for a verdict.

## Shot 5 (1:07 to 1:33, 26 s; 52 words)

U04 comes back Contradicted.

The panel says why.

The named test passes on the old code too.

So it does not show the fix.

Under the verdict, the panel lists what was proved, what failed, and what was not checked.

The app checks after the merge.

It does not block a merge.

## Shot 6 (1:33 to 2:04, 31 s; 63 words)

U01 is different.

The named test fails on the old code and passes on the new code.

The panel lists 11 verified checks.

Old tests still hold, changed lines are covered, and the report comes from the pinned workflow.

Supported means the test passes for the reasons listed.

It does not say the work is correct.

A person decides to merge or close.

## Shot 7 (2:04 to 2:30, 26 s; 50 words)

Case U12 has a money rule.

A person who is not the claimant must sign off the merged commit.

The first claim is Cannot verify, because no sign-off is recorded.

Account A signs off.

The claimant claims again, and now it is Supported.

The panel keeps both verdicts, in order.

## Shot 8 (2:30 to 2:36, 6 s; 13 words)

The claimant cannot sign off their own claim.

Another person must sign off.

## Shot 9 (2:36 to 2:56, 20 s; 51 words)

Three Rovo agents help the team.

The Agile PM drafts tickets with checkable criteria.

The Code Reviewer gives advice.

The Team Lead gives an opinion when pull requests compete.

Their advice is shown, and it is not counted in the verdict.

An autonomous repair team is research, not in this release.

## Shot 10 (2:56 to 3:12, 16 s; 35 words)

On blind set 9, the automated scorer counted 18 of 24 cases right.

4 wrong changes still got Supported.

The green-CI figures on the card are a count over several builds, not a pooled rate.

## Shot 11 (3:12 to 3:22, 10 s; 19 words)

Here is the app on a new site.

The panel is open.

No claim is made on this site.

## Shot 12 (3:22 to 3:39, 17 s; 34 words)

With one account, you can still look.

Show sample opens a recorded result of a real run on the demo cases.

A sample is not a verdict.

It writes nothing to the work item.

## Shot 13 (3:39 to 3:50, 11 s; 24 words)

With two accounts, you can claim done on the five demo cases yourself.

Production now runs 2.7.0.

Each recording says which version it shows.

## Shot 14 (3:50 to 3:57, 7 s; 14 words)

Named checks establish the evidence.

Agents assist the team.

People keep the final decision.

Main cut: 3:57 (237 s).
