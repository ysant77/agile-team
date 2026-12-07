# Read-aloud sheet (made from docs/VIDEO-SCRIPT.md and docs/video/shots.json)

Read each block in its time window, at a calm speed. Stop for a short breath between sentences.
Each block must end before the next time; it may end up to 2 s early. Do not add words: each
sentence is a row of docs/CLAIM-REGISTER.md. Optional shots (marked "only if captured") are read
only when that shot is in the cut; they move the later times by their length.

Record one file for each shot: voice-01.m4a, voice-02.m4a, ... voice-05a.m4a, voice-10.m4a, in a quiet
room, 20 cm to 30 cm from the microphone. The build sets the level to the target of the manifest.

## Shot 1 (0:00 to 0:12, 12 s; 30 words)

A developer or an AI agent marks a Jira bug done.

The pull request is merged and CI is green.

But the regression test also passes on the broken version.

## Shot 2 (0:12 to 0:35, 23 s; 61 words)

Each claim gets one of three answers: Supported, Contradicted or Cannot verify.

A test that passes on the old code too does not show the fix, so the claim is Contradicted.

This app is for the reviewer who accepts done, and for the product owner who writes the criteria.

The app checks after the merge and does not block a merge.

## Shot 3 (0:35 to 1:00, 25 s; 62 words)

The input is an acceptance criterion with its named test, and the pull request.

The acceptance criteria count only when a person other than the claimant recorded them in the panel.

A pull request that does not name the work item counts only when a person other than the claimant links it.

Named checks and evidence give the verdict; a person decides.

## Shot 4 (1:00 to 1:30, 30 s; 83 words)

On case U01 the named test fails on the base and passes on the head, and the panel lists 11 verified checks.

The checks include: the named test fails on the old code by an assertion and passes on the new code; old tests still hold; changed lines are covered; the report is from the pinned workflow on the right commit.

Supported means the named test passes for the reasons the panel lists.

It is not a claim that the work is correct.

## Shot 5 (1:30 to 1:55, 25 s; 54 words)

A money rule needs a sign-off of the merged commit by a person who is not the claimant.

On case U12 the first claim is Cannot verify: no sign-off is recorded.

Another person signs off the merged commit, and the claimant claims again.

With the sign-off of the merged commit, the claim is Supported.

## Shot 5a (only if captured, +6 s; 11 words)

The claimant's own sign-off is refused; another person must sign off.

## Shot 6 (1:55 to 2:20, 25 s; 72 words)

The PM, team lead and reviewer agents give advice; the advice is not counted in the verdict.

The autonomous repair team is research and is not in this release.

Three Rovo agents help: the Agile PM drafts a ticket whose criteria a pipeline can check; the Agile Code Reviewer gives advice that is shown and not counted; the Agile Team Lead gives an opinion when pull requests compete, and a person decides.

## Shot 6a (only if captured, +20 s; 38 words)

Model advice is shown and is not counted in the verdict.

As a gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only.

## Shot 7 (2:20 to 2:37, 17 s; 44 words)

With one account, the panel shows a recorded result of a real run on the demo cases; a sample is not a verdict on the work item.

Showing a sample writes nothing to the work item: no comment, no verdict and no audit event.

## Shot 7a (only if captured, +15 s; 18 words)

Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks.

## Shot 8 (2:37 to 2:47, 10 s; 21 words)

The app is deployed to production and can be installed from its install link.

Thirteen production claims gave the expected verdicts.

## Shot 9 (2:47 to 3:11, 24 s; 68 words)

On blind set 9, the automated scorer counted 18 of 24 cases right, and 19 of 24 with one documented hand correction.

4 of the 24 were wrong changes that got Supported.

In blind sets 6 to 9, 18 of 30 selected green-CI cases did not get Supported, and 12 did.

This is a count over several builds, not a pooled rate.

The app verifies after the merge.

## Shot 10 (3:11 to 3:19, 8 s; 14 words)

Named checks establish the evidence.

Agents assist the team.

People keep the final decision.

Main cut: 3:19 (199 s).
