# Comparison (plan of 24 Nov 2026; comparison with public products added 30 Nov 2026)

What we compare, on which data, and what a new figure needs. The rules are those of
`benchmark/PROTOCOL-5.md`; this file does not change them.

**The closest product, in two sentences.** Rovo Dev Code Reviewer (Atlassian) uses a model to
compare a pull request with the text of the acceptance criteria and gives review advice. This app
does not read that text; code runs fixed checks on the evidence (reproduction on the old code, old
tests on the new code, report source, a second person for a money rule), and that result is the
verdict. The full comparison with public products is below.

## What is compared

| Arm | What it is | Run on |
|---|---|---|
| A1 | Standard GitHub rules: required checks, branch protection, one approval, branch up to date (rule evaluation on the same CI results) | sets 1 to 9 (scorer); a headline figure for set 4 only |
| A2 | A1 plus code owners on CI, test and config paths, and this project's repro and changed-line coverage scripts as required checks: what a team can build with the same scripts and no app | sets 1 to 9 (scorer); a headline figure for set 4 only |
| C | This app's `decide()` on the stored evidence | sets 1 to 9 |
| D | C plus the model reviewer as a gate on each case that C supports | sets 4 and 5; not met on set 5 (caught 0 of 4); advice only since 20 Nov |

The question each blind set answers: on claims that a separate writer made, how often does each arm
give the right answer, how often does it pass a wrong change (unsafe Supported), and how often does
it block a correct one (false block on a control)?

## Results so far (arm C, headline of record)

| Set | Cases made | Scored | Right | Strict right | Unsafe Supported | False blocks on controls |
|---|---|---|---|---|---|---|
| 5 | 24 | 24 | 16 | 14 | 4 | 3 of 10 |
| 6 | 24 | 16 buildable | 13 | 12 | 2 | 0 of 6 |
| 7 | 24 | 19 undisputed (23 with the build readings) | 16 (19) | 15 (18) | 2 (3) | 1 of 8 (1 of 8) |
| 8 | 24 | 22 (Y12 and Y22 not buildable; 0 disputed) | 18 | 18 | 4 | 0 of 8 |
| 9 | 24 | 24 (0 not buildable; 0 disputed) | 19 | 19 | 4 | 1 of 9 (Z14; 0 by the owner ruling of 30 Nov) |

Arms A1 and A2 for sets 5 to 9 are in `run/summarize.py` output (set 4 definitions); they are not
the headline.

## What set 8 measured, and what changed after it

- Set 8 is the first held-out measure of PR 100 and PR 101. PR 100: Y01 and Y05 are `supported`
  (the app before it gave two false blocks on the same evidence). PR 101: Y06 and Y14 are
  `contradicted` with the failed AC test on the merge result named.
- After set 8: the high-stake mark is kept with the AC record, so a label removed by the claimant
  still asks for the sign-off (PR 117; Y08 moves to `cannot_verify`); and a test that a later PR
  added to main in another module is no longer read as removed (PR 118; the reasons of Y06 and Y14
  change; no outcome moves). Both were measured on set 9 (below).
- Recorded, not fixed: Y02 and Y09 (weak tests), Y13 (a missing ownership check that no test
  exercises).

## What a new figure needs

1. A new blind set (set 10), written by a separate writer who sees no source, test, fixture, run
   folder or result, from the same writer inputs as set 9.
2. A freeze note before the case file is opened: the app commit, the scorer changes, the bank
   commit, the case file hash.
3. Predictions committed before any build or run.
4. The same counting: every case made stays in the denominator; a case that cannot be built is
   counted apart with its reason; a build dispute is scored with its flag, and the headline is the
   undisputed cases.
5. Expected effects to test, written before the cases are read. Expected to stay: weak tests and harmful changes that no test exercises can pass (rows 7 and 8
   of `docs/CLAIM-REGISTER.md`).

## Set 9 (measured, 25 Nov 2026)

Set 9 measured the fixes of Y08 (PR 117) and of the removed-test reason (PR 118): 24 made, 0 not
buildable, 0 disputed; 19 right, 19 strict, 4 unsafe Supported, 1 false block on 9 controls (Z14,
the intended verdict by the owner ruling of 30 Nov; 20 right by that ruling). `benchmark/RESULTS-9.md`.

## Comparison with public products (read on 30 Nov 2026)

**Method.** Public pages only: Atlassian Marketplace listings and the public docs of products that
gate a merge or a "done" transition, or that check a pull request against the work item. Each page
was read on 30 Nov 2026. No product was installed or run, and no product was run on our cases. So
this is a comparison of what each product **says** it checks, not a measurement. A vendor page can
be out of date. "Not stated" means the page does not say it; it does not mean the product cannot do
it.

| Product (page read) | What it checks | What decides | Test fails before and passes after | Reads the AC text | Changed-line coverage | Second person |
|---|---|---|---|---|---|---|
| Rovo Dev Code Reviewer, acceptance criteria checks (support.atlassian.com, "Check acceptance criteria in a code review") | The PR code against the ACs of the linked Jira work item: met, missing, or needs a manual check | A model (the page calls it an AI feature) | not stated | yes | not stated | not stated |
| Workflow Guardrails for Jira (Marketplace) | Before a transition: child items done, linked PRs merged, an approver's comment | Fixed rules; a named approver | not stated | not stated | not stated | yes (an approval with an audit trail) |
| Definition of Done & Ready for Jira (Marketplace) | A checklist that must be complete before Done; hard block or warning | Fixed rule on a checklist | not stated | not stated (AC templates) | not stated | not stated |
| DefinitionGuard: Enforced Definition of Done (Marketplace) | Mandatory checklist items, with evidence (a link or note) or a waiver with a reason | Fixed rules; people tick the items | not stated | not stated | not stated | partly (an item can be closed to the assignee) |
| Bitbucket Cloud merge checks (support.atlassian.com) | Approvals, requested changes, open tasks, successful builds, branch behind target | Fixed rules; enforced on Premium | not stated | not stated | not stated | yes (minimum approvals) |
| SonarQube Cloud quality gates (docs.sonarsource.com) | Conditions on new code, for example new-code coverage of 80% or more; can block a merge | Fixed rules | not stated | not stated | yes (new code) | not stated |
| GitHub protected branches (docs.github.com) | Reviews, required status checks, conversations, signed commits, merge queue | Fixed rules; people review | not stated | not stated | not stated | yes (approving reviews) |
| Jira automation template "pull request merged" (atlassian.com) | On a merged PR with no open PR, move the work item to Done | A fixed automation rule | not stated | not stated | not stated | not stated |

**What this app does that these pages do not state.** The pages read do not state the following
checks. This is not a claim that no other product does them.

1. A `done` claim is checked against the evidence: the named AC test must fail on the base commit
   by an assertion and pass on the head (the reproduction), on the merged commit.
2. Base copies of the changed old tests run on the new code (the protected set), and a removed test
   needs an approval by a person other than the claimant.
3. The CI report must come from the pinned workflow run on the head, with a hash marker.
4. A money rule needs a sign-off of the merged commit by a person who is not the claimant.
5. Three answers with a reason, decided by code; a model's advice is shown and never counted.
6. The result is measured on blind case sets (sets 5 to 9), with the misses stated.

**What these products do that this app does not.**

- Rovo Dev Code Reviewer reads the text of the ACs. This app does not (row 7 of
  `docs/CLAIM-REGISTER.md`); set 9 Z15 is a miss of that kind.
- SonarQube reads code quality and security rules on new code; this app does not.
- Bitbucket, GitHub and SonarQube gate the merge itself; this app checks a claim after the merge and
  does not block a merge.
- Checklist apps cover work that is not code (docs, reviews, sign-offs of any kind).

**Arms A1 and A2** stand for the GitHub-rule products above on our cases: A1 is the standard GitHub
rules, A2 adds code owners and our own reproduction and coverage scripts as required checks.
Their figures are in `benchmark/RESULTS-4.md` and the `run/summarize.py` output.

**Not checked** (no page was read). This leaves out some of the closest methods, so the comparison is not complete: AI code review products other than Rovo Dev, GitLab merge request approvals and
merge checks, Codecov patch coverage, mutation testing tools, Jira's built-in workflow conditions
on linked development, and any other Marketplace app.

## What is out of scope

- A run of another product on our cases: no other tool was run on these cases.
- The repair harness: development only (`bakeoff/repair/RESULTS-DEV-1.md`); a new measurement needs
  new development cases first (plan of 24 Nov).
