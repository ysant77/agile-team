# Impact (30 Nov 2026)

**No real team has used the app.** Each figure below is from blind case sets that a separate writer
made, run locally with a simulated GitHub and Jira, or from claims that we made on our own Jira
sites. Nothing here is a result of use by a team.

## Who the user is

- **The reviewer or team lead** who reads "done" on a Jira work item and decides to accept it. The
  app gives that person one answer (Supported, Contradicted or Cannot verify), the reason, what was
  proved and what was not checked.
- **The product owner** who records the acceptance criteria and their checks in the panel. The app
  counts an AC record and a pull request link only when a person other than the claimant made it.
- **The finance or domain owner** who signs off a change to a money rule. The claimant cannot sign
  off.
- **The claimant**, a person or an agent, who writes `claim: done`. The claimant gets a verdict
  that code decided; an agent cannot change it.

## The failure it looks for

A green CI run and a merged pull request do not show that the change does what the criterion
asks. The test can pass on the old code too, an old test can be made weaker or removed, the report
can be for another commit, or the change can touch a money rule that needs a person. When agents
write more of the code and also write "done", a reviewer needs a check that does not rest on the
claimant's words. The app checks the claim after the merge and gives a verdict; it does not block
the merge or the transition to Done.

## What the blind sets measured (sets 6 to 9, the app's verdict code)

| Set | Scored | Right | Right with the reason | Wrong changes Supported | Correct changes blocked |
|---|---|---|---|---|---|
| 6 | 16 of 24 buildable | 13 | 12 | 2 (W10, W18) | 0 of 6 |
| 7 | 19 of 24 undisputed | 16 | 15 | 2 (X07, X15) | 1 of 8 (X01) |
| 8 | 22 of 24 buildable | 18 | 18 | 4 (Y02, Y08, Y09, Y13) | 0 of 8 |
| 9 | 24 of 24 | 19 | 19 | 4 (Z02, Z07, Z13, Z15) | 1 of 9 (Z14) |
| **6 to 9** | **81** | **66** | **64** | **12** | **2 of 31** |

Sources: `benchmark/RESULTS-6.md` to `benchmark/RESULTS-9.md`. Each set has its own frozen app;
the sets are not one population, so the sum is a count, not a rate. Set 9 Z14 is the intended
verdict by the owner's ruling of 30 Nov (a removed money label still asks for a sign-off); counted
by that ruling, set 9 has 20 right and 0 blocked. Set 9 Z04 (GitHub refused every read, so no
verdict) is counted right, by the case file; the scoring script counts it wrong (18).

**Selected green-CI cases that did not get Supported.** Each wrong change of sets 6 to 9 had green
CI on its pull request. Of these 30, 18 did not get Supported (Contradicted or Cannot verify) and
12 did:
set 6, 4 of 6; set 7, 4 of 6; set 8, 5 of 9; set 9, 5 of 9 (`docs/SUBMISSION.md`, "Selected
cases with green CI that did not get Supported"). The app checks after the merge; it does not block
a merge, and the sum is a count, not a pooled rate.

**The limit classes of the 12 wrong changes that were Supported:**

| Class | Cases | What the app does not see |
|---|---|---|
| Weak test | 6: W18, X07, Y02, Y09, Z02, Z07 | A test that checks only part of the criterion, computes its expected value with the code it tests, transforms both sides, expects a wrong value, asserts in a loop over an empty reply, or reads the wrong reply |
| Harmful change that no test exercises | 4: W10, X15, Y13, Z13 | An insecure cookie or CORS setting, request text in SQL, a route with no ownership check, a spreadsheet formula in an export |
| High-stake class | 2: Y08, Z15 | Y08: the claimant removed the money label before the claim (fixed by PR 117; set 9 Z08 measured the fix). Z15: the product owner changed a number of the criterion and kept the check name; the app does not read the text of the criterion |

So "Supported" means that the named tests pass for the reasons the panel lists. It is not a claim
that the work is correct (`docs/CLAIM-REGISTER.md`, rows 3, 7 and 8).

## What a team must do to adopt it

The path is `docs/FIRST-JUDGE-CLAIM.md`. The times are **estimates**, not timed runs, except where
a measured value is named.

| Step | Who | Time |
|---|---|---|
| See the five cases with no site: `npm ci`, then `node --test test/judge-path.test.js` | anyone | about 2 minutes (README) |
| Install the app from the install link and approve the scopes | a Jira admin | about 5 minutes (estimate) |
| Make a work item; record the ACs in the panel ("Edit the acceptance criteria", "Save and record") | product owner | about 2 minutes for each work item (estimate) |
| Link the pull request ("Linked pull request", a reason, "Link PR") | a person who is not the claimant | under 1 minute (estimate) |
| Comment `claim: done` | claimant | the verdict comes in about 15 s (`docs/FIRST-JUDGE-CLAIM.md`, the live claims of 24 Nov) |
| For a money rule: sign off the merged commit | finance or domain owner | under 1 minute (estimate) |

What a team's own repository needs, before the first claim on its own code:

- The pinned CI workflow that writes the report in the format of `docs/ci-report.md`: the test
  results, the reproduction on the base commit, the changed-line coverage, the protected set and
  the hash marker. This is the largest step; we have not timed it on a repository other than the
  demo bank.
- The app reads one configured GitHub repository (`GITHUB_REPO`) with a read-only token that the
  app's owner sets for each environment. Today a team cannot set its own repository from the
  install; a trial on another repository needs that variable for the environment that the team
  uses.

## Owner steps for one real trial (the owner decides)

These steps are a proposal. None is done, and none is pre-approved.

1. **Choose the team and the repository.** One team with a test suite in CI, and work items in a
   Jira project of the owner's site. Ask the team in writing and record its consent.
2. **Add the report workflow** to that repository through a pull request that the team reviews
   (`docs/ci-report.md`). Check on one merged PR that the report has its marker.
3. **Point one environment at the repository** (`GITHUB_REPO` and a read-only token, as in
   `docs/OWNER-HELD-STEPS.md`, section 3). Use development first, not production.
4. **Agree the rules with the team:** who records the ACs, who links the PRs, which labels mark a
   money rule, and who signs off.
5. **Run for two weeks** on real work items. Keep each verdict; the team marks each verdict as
   right or wrong with a reason. Do not change the verifier during the trial.
6. **Write the result** with its denominator: claims made, verdicts right, wrong changes Supported,
   correct changes blocked, and the time from the claim to the verdict. Add it to
   `docs/CLAIM-REGISTER.md` only as "trial, n = <claims>", not as a rate for other teams.
