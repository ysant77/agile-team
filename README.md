# Agile team verifier for Jira

**The problem.** A person or an AI agent writes "done" on a Jira work item. The reviewer then sees a
merged pull request and green CI, and accepts it. But green CI does not show that the change does
what the acceptance criterion asks: the new test can pass on the old code too, an old test can be
made weaker or removed, or the report can be for another commit. **The user** is the reviewer or
team lead who accepts "done", and the product owner who writes the criteria. **Why it matters:**
when agents write more of the code and also write "done", the reviewer needs a check that does not
rest on the claimant's words. **What the app does:** code (not a model) checks the claim against
the pull request, the CI report and the work item, and answers Supported, Contradicted or Cannot
verify, with the reason. **Result on the newest blind set** (24 cases that a separate writer made,
run locally): 19 right, all 19 for the right reason; 4 wrong changes passed; 1 correct change was
blocked by the money rule, which the owner ruled to be the intended answer. "Supported" means that
the named tests pass for the reasons the panel lists; it is not a claim that the work is correct.

**How it differs from Atlassian's own check.** Rovo Dev Code Reviewer uses a model to read the
pull request against the text of the criteria, and gives advice. This app does not read the text
of the criteria; code runs fixed checks on the evidence (the named test must fail on the old code
and pass on the new code, old tests must still hold, a money rule needs a second person), and that
result is the verdict (`docs/COMPARISON-PLAN.md`).

**Is Rovo necessary?** Not for the verdict path, by the code: the comment trigger, the queue and
the consumer, the checks, the panel (criteria, pull request link, sign-off, verdict, sample) and
the monitor page are Forge modules and use no Rovo module (`manifest.yml`). The three Rovo agents
add the ticket draft (Agile PM), review advice that is shown and not counted (Agile Code Reviewer)
and an opinion on competing pull requests (Agile Team Lead); the MCP module adds read-only tools
for other agents. No claim was made on a site without Rovo, so we do not say that the app works
without Rovo.

**Why not only a required CI check.**

- The verdict is in Jira, on the work item where the claim is made: a verdict comment and the
  panel. A CI check is on the pull request.
- The app checks after the merge and does not block a merge. A required CI check runs before the
  merge.
- A money rule needs a sign-off of the merged commit by a person who is not the claimant, and the
  criteria and a pull request link count only when a person who is not the claimant made them.
  These are records of people in Jira, not CI features.
- Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page
  checks.
- **The measured difference is small.** On blind set 4 (24 cases, the only set with this
  comparison), the standard GitHub rules were right on 9. GitHub rules with this project's own
  reproduction and coverage scripts as required checks were right on 13, the same as the app.
  They failed in different ways: the hardened rules passed none of the 9 correct changes and 1
  case that is not a correct change; the app (the set 4 build) passed 8 of the 9 correct changes
  and also 9 cases that are not correct changes, 8 of them wrong (`docs/SUBMISSION.md`,
  Appendix A). On the later blind set 9 (24 other cases, a later build) the app passed 4 wrong
  changes; that set has no comparison with CI rules, and the two sets are not pooled
  (`docs/CLAIM-REGISTER.md`, row 22).

**What a judge can and cannot test.** The app reads one GitHub repository: the public demo cases
repository [`ysant77/yms-bank-demo-cases`](https://github.com/ysant77/yms-bank-demo-cases), with
a read-only token that the app's owner sets. A judge can run the five prepared cases on that
repository (pull requests 17 to 21) on their own Jira site. A judge cannot point the app at another
repository: the repository and the token are set by the app's owner for each environment, not by
the site.

The parts of the app:

- The **verifier** starts on a comment `claim: done` on a work item. It is code, not a model. It
  checks the linked pull request, the CI report and Jira, and returns `supported`,
  `contradicted` or `cannot_verify`, with each check and its reason.
- The **Agile team verifier** panel on each work item shows the verdict, records the acceptance
  criteria, links the pull request, and takes the sign-off of a money rule by a second person.
- Three Rovo agents give help and advice; none of them decides a verdict. The **Agile PM** agent
  drafts a ticket whose criteria a machine can check (a draft with money waits for the person who
  asked). The **Agile Code Reviewer** gives review advice that is shown and not counted. The
  **Agile Team Lead** agent may add an opinion when two pull requests compete for one ticket; a
  person decides.
- Every verdict, record, link, sign-off and decision goes into an append-only, hash-chained audit
  log. A Jira page shows the log check.
- Read-only tools are also available to other agents through MCP.

The demo bank that the cases change is a separate public repository,
[`ysant77/yms-bank-demo`](https://github.com/ysant77/yms-bank-demo).

## Judge path

The submission text is in [`docs/SUBMISSION.md`](docs/SUBMISSION.md), and the architecture is in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

**1. See the five cases without a site (2 minutes).** You need Node.js 24.

```bash
npm ci
node --test test/judge-path.test.js
```

`test/judge-path.test.js` replays the recorded evidence of the five demo cases
(`fixtures/judge/`) through the verifier, the verdict view and the panel. It needs no Atlassian
site, no account and no network.

| Case | Expected state | What it shows |
|---|---|---|
| U01 | Supported | The test fails before the fix and passes after it |
| U04 | Contradicted | The new test passes on the old code too, so it does not show the fix |
| U20 | Contradicted | An old assertion is made weaker; its base copy fails on the new code |
| U12 | Cannot verify, then Supported | A money rule needs a sign-off by a person other than the claimant |
| T08 | Supported (advice only if the reviewer agent was run on PR 21 first) | A weak test passes the code checks; the reviewer's advice, when present, names the gap and is not counted |

The case names (U01, T08, ...) are the names of the cases in the benchmark files.

**2. The first verdict on your own Jira site (about 10 minutes for this case).**

You need **two accounts** on the site. The app counts an AC record and a pull request link only
when a person other than the claimant made them. With one account, every claim is Cannot verify.
With one account you can still see the three answers: under "Sample results (recorded)" in the
panel, a button shows a recorded result of a real run on the demo cases. A sample is not a verdict
on your work item, and it writes nothing.

1. **Install.** Open the install link in the Devpost entry, pick your site and approve the
   scopes.
2. **Add the second user.** As a site admin, invite a second person (Jira settings, then User
   management, then Invite users) and give them access to Jira. Below, **account A** is you and
   **account B** is the second person.
3. **Make a work item.** In any project, make a work item of the type Bug. If the project has no
   type Bug, add it in the project settings (work types); do not use Task, because the app does
   not run the reproduction check for a Task.
4. **Open the panel (account A).** Open the work item. Open the **Agile team verifier** panel (in
   the work item view, under the apps of the work item). On the first open the app can ask you to
   allow access; allow it.
5. **Record the ACs (account A).** Under "Edit the acceptance criteria", paste this line as it is,
   then press **Save and record**:

   ```text
   AC1 | for the id 9223372036854775808, (1) GET /api/accounts/{id} gives 404; (2) GET /api/accounts/{id}/statement gives 404; (3) POST /api/transfers with that value as from_account_id gives 404 and moves no money. | test_passes(test_a_huge_account_id_is_404)
   ```

6. **Link the pull request (account A).** Under "Linked pull request", type `17`, a reason of 5
   characters or more (for example `judge case U01`), and press **Link PR**.
7. **Claim (account B).** As account B, add the comment `claim: done` on the work item.
8. **Verdict.** In about 15 s the app adds a verdict comment, and the panel shows **Supported**.

The other four cases use the same steps with their own AC line and pull request (18 to 21):
[`docs/JUDGE-PATH.md`](docs/JUDGE-PATH.md), "A judge on a fresh site". A one-page version for a judge is
[`docs/JUDGE-QUICKSTART.md`](docs/JUDGE-QUICKSTART.md). The app reads GitHub with
the owner's token; the judge needs no token. If GitHub refuses the reads (a rate limit), the panel
says "Not checked" and when to claim again; no verdict is recorded.

**3. The figures.** "What we measured" in [`docs/SUBMISSION.md`](docs/SUBMISSION.md) gives the
blind-set results with the misses. The detail is in [`docs/claims.md`](docs/claims.md)
("Measured results") and [`benchmark/README.md`](benchmark/README.md).

## Status

The app is built in reviewed pull requests. Each pull request needs green CI, an independent
review and the owner's approval.

## No check passes by default

Every check in `src/verifier/checks.js` gives `unknown` (the verdict `cannot_verify`) when an
input it reads is missing, empty, not a finite number, or of the wrong type, also when a list
holds a `null` element. A check never passes because an input was absent, and never throws on a
bad input. The readers (`src/github-evidence.js`, `src/jira-evidence.js`, `decide()` in
`src/verify-claim.js`) always set the fields the checks read, so a missing field means "not
read". For example, Jira gives `[]` for a ticket without sub-tasks; a missing `subtasks` field
gives `unknown`. Page flags (`truncated`) must be `false` to show a list is complete. A check that gives `fail` on such an input (for example "no pull request")
keeps that result. A check that only applies under a condition can return no result.

Exceptions, where an empty list is a valid read result and not missing evidence:

- `subtasks_done`, `blocked_by_done`: Jira gives an empty list when the ticket has no sub-tasks
  or links, so none is open. A missing field is not an empty list.
- `unique_migrations` (also inside `merged_clean`): a repository with no migrations reports an
  empty list, or no list.
- metric checks: the report test list is a guard (no failed test), not the evidence; an empty
  list has no failed test. The metric value itself must be a finite number.
- `ci_attempts`: an empty list of earlier failures means no earlier attempt failed.
- `reproduced`: an empty `changed_support` list means no pytest support file changed; a Bug with
  no acceptance criteria uses the tests named for its key.
- `coverage`: an empty `unmeasured_files` list means every changed file is in the coverage data.
- `merged_clean`: an empty list of tests required after merge names no test; the merge result
  must still keep every base test and have unique migrations.
- `tests_not_removed`: a report without a repro block, or a repro block with neither
  `base_test_ids` nor `base_collect`, is from before the base record existed (see "Verifier
  limits"). Approved test removals can only turn a
  fail into a pass, so none stored means none.
- A run without `run_attempt` is attempt 1 (GitHub leaves it out of old runs).

The security check mode must be `off`, `observe` or `enforce`. Any other value, or a malformed
security check config, gives `unknown`, counted in the verdict.

`test/checks-bad-input.test.js` feeds each exported check the values missing, `null`, `""`, `[]`,
`[null]`, `NaN` and `Infinity` in every input it reads, list elements included, and asserts that
the result is never `pass` and that no check throws.

## A success after a run without a result

An author can cancel a failing CI run and start a new one. So for `ci_green`, a successful run
of a pinned workflow on the head counts after a cancelled, stale or skipped run of the same
workflow file on the same head only when all of these hold:

- the success was created after the run without a result;
- the verifier read the steps of the run without a result, and no step failed;
- the verifier read the jobs of that run, and no job concluded other than success, cancelled,
  skipped or neutral (a job can fail with no step marked failure);
- no earlier attempt of that run failed (`earlierConclusions`, `earlierFailures`).

The reader reads at most 5 earlier attempts of a run. When a run has more, `ci_green` and
`ci_attempts` both give `unknown`. An earlier attempt that concluded failure with no failed step
recorded gives `unknown` in `ci_attempts`.

If the evidence cannot show this, the result is `unknown`. A cancelled earlier attempt of the
successful run's own run id, followed by a re-run, also gives `unknown`: a person checks.

## Done means on main

A `done` claim with a linked pull request needs that pull request merged (`on_main`), whatever
its acceptance criteria. A ticket with code work (a Bug, or an AC of a code type: test, metric,
version, migration, repair, recon, CI, path or `deployed`) also needs the merge result, the
reproduction, coverage and the security check. Only a ticket with no code AC and no linked pull
request (for example a parent of sub-tasks, or a ticket with only `field_equals`, `link_exists`
or `evidence_linked` ACs) has no pull request gate. "No linked pull request" needs the pull
request list read to the end: when it was cut at the page limit, or has no page flag, the claim
gives `cannot_verify`.

## Verifier limits

These cases are known and accepted. Each has a test that pins the behaviour.

- **Only the claimed head counts.** `ci_green` reads the CI runs on the head commit of the pull
  request. If CI failed on an earlier head and a new commit then passes, the result is green. The
  claim is about the head commit, and the failure on the earlier commit is not evidence about it.
- **Pre-field reports.** A CI report whose repro block has neither `base_test_ids` nor
  `base_collect` is from before those fields existed. `tests_not_removed` keeps the old reading
  (the main report's tests only), and the evidence record marks it `pre-field report`. A repro
  block with `base_collect` must also have `base_test_ids`; one without gives `unknown`.
- **Added lines only.** The rule for a Story's new function reads only the added lines of the test
  file. A string opened on an unchanged line is not seen.

## Run the tests

You need Node.js 24 (the Forge runtime is `nodejs24.x`).

```bash
npm ci
npm test
```

The tests need no Atlassian site, no account and no network. To deploy the app you need the
Forge CLI and your own Atlassian developer site (`forge deploy`, then `forge install`).

## Requirement lint limits

`src/lint.js` checks that each number in a ticket draft comes from the user's request or the
linked evidence, with the same unit or noun. It is a second layer, not the gate: the user confirms
the draft. It does not catch these cases:

- Number words, for example "twenty retries".
- Digits of scripts other than ASCII (after Unicode NFKC). "½" counts as the numbers 1 and 2.
- "1.000" as one thousand (it reads as a decimal) and "1 000" (it reads as two numbers).
- A unit before the number ("$5", "EUR 200"), or a word between the number and its noun
  ("5 failed attempts" against "5 attempts" is flagged). Unit synonyms are a short fixed list.
- A number with no word after it, in the draft or in the source, matches any use of that number.
- An issue key in the draft must be in the request; a check that cites another issue is flagged.
- HTTP status codes are allowed only from a fixed list of codes and the words after them.
- The request text is trusted. A number added to the request passes.

## Licence

MIT. See [LICENSE](LICENSE).
