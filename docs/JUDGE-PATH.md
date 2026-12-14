# Judge path (updated 1 Dec 2026; production 2.5.0 recorded 4 Dec; production 2.6.0 added 9 Dec; production 2.7.0 and 2.8.0 added 13 Dec; production 2.9.0 added 14 Dec)

A route through the app on your own Jira site: the three verdict states on five real benchmark
cases, a sign-off by a second person, and a model's advice that is not counted. Each case is from
the benchmark files in this repository. The verdict and the reason are the ones the app gave,
copied from the result files. The video (`docs/VIDEO-SCRIPT.md`) is a shorter cut of this route.

## A judge on a fresh site (about 10 minutes for the five cases)

A one-page version of this route is in `docs/JUDGE-QUICKSTART.md`.

This route needs no REST console and no help from the owner after the install. The app is on
production (2.9.0 since 14 Dec, 14:48 SGT, built from `main` b5fee96; 2.8.0 from 13 Dec, 15:31 SGT, built from `main` b153382; 2.7.0 from 13 Dec, 13:41 SGT, built from `main` b22f300; 2.6.0 from 8 Dec to 13 Dec, built from `main` 1b46672; 2.5.0 from 1 Dec to 8 Dec, built from `main` 40b45f8; 2.4.0 before), the five judge pull requests (17 to 21) are merged on the demo cases
repository, and the install link is in the Devpost entry. The app reads only that repository.
Design: `docs/DESIGN-FRESH-SITE.md`. The verdict path does not call Rovo, but a claim on a site
without Rovo was not made: the free test site showed Rovo, so "works without Rovo" is not proven.
On 1 Dec, on a new free site that never had the development build (production 2.4.0, two
accounts), the administrator added the work type Bug. A Bug work item for U01 (criterion recorded
and PR 17 linked by account A, claim by account B) was Supported about 11 s after the claim, with
"Checks: 11 verified, 0 contradicted, 0 unknown" and the line "reproduced: 1 test(s) fail on base
by an assertion and pass on head; full suite passed". A Task work item for the same case on that
site had 10 checks and no line "reproduced". On the same site, with type Bug and the same two
accounts: U04 (PR 18) was Contradicted about 8 s after the claim ("Why:
test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the
problem"; "Checks: 9 verified, 1 contradicted, 1 unknown"). U12 (PR 20, label `money_semantics`)
was Cannot verify about 7 s after the claim ("Why: money_semantics: a person's sign-off of the
merged change is required, and none is recorded"); account A then signed off, and the panel showed
the sign-off with its audit sequence and "Comment the claim again to verify." Account B then
claimed again, and U12 was Supported about 10 s later ("Why: all checks passed"; the check line
"human_signoff: money_semantics: signed off by ..." passed, with a new audit event). Still open on
that site: a sign-off attempt by the claimant, which the app must refuse.
On a work item of that site with a real Contradicted verdict, "Show sample: Supported (case U01)"
showed the warning that the sample is not a verdict on the work item and that showing it wrote
nothing; after "Close the sample" the real verdict was unchanged and the warning was gone.
In "2. Linked pull request" the panel shows the name of the person who linked the PR, with an
avatar; on 2.4.0 the check line "pr_link: PR #N linked by ..." still showed the account id (from
2.6.0 the verdict comment shows the name; see below).
**1 Dec (recorded 4 Dec), production 2.5.0** (built from `main` 40b45f8). The deploy of 2.5.0 is
recorded at 1 Dec 22:17 SGT. The U01 claim on 2.5.0 came after the deploy, the same evening; its
exact time is not known. Since 2.5.0 the panel shows display names. On a fresh free site with two
accounts and the work type Bug (account A records the criterion and links the PR; account B
claims), U01 was Supported again, with 11 checks and the line
"reproduced". U04 and U12 were not repeated on 2.5.0 on 1 Dec; their results above are from 2.4.0.
**4 Dec, production 2.5.0 (recording sitting).** On a new free site with two accounts and the work
type Bug: U04 Contradicted ("Checks: 9 verified, 1 contradicted, 1 unknown", 15.0 s); U01
Supported on two work items ("Checks: 11 verified, 0 contradicted, 0 unknown", 11.5 s and
12.2 s); U12 Cannot verify (10.1 s), then the claimant's own sign-off was refused, then the other
account signed off, then U12 Supported ("Checks: 12 verified, 0 contradicted, 0 unknown", 9.6 s).
Not verified on a live site: a reviewer agent on production, a call from an MCP client, and the
monitor page on the fresh site.
**8 Dec, 2.6.0 (built from 1b46672).** The owner deployed 1b46672 to production (no
new scope, no install upgrade). On the three judge work items of 4 Dec, a second account (not the
person who recorded the criteria or linked the PR) claimed once on each: U04 Contradicted (the AC
test passes on base), U01 Supported, U12 Supported (signed off on 4 Dec). The verdict comments name
the people ("by <name of A>"; on U12 also "signed off by" and "human decision by") and hold no
account id. One comment for each claim on these runs (a retry at the wrong moment can post a second
one; see `docs/CLAIM-LEASE-LIMITS.md`); the sample wrote nothing. Not re-verified on the release:
the "Checks:" lines, U12 Cannot verify and the refused sign-off by the claimant (both seen on the
development build of the same commit on 8 Dec), and an install on a new site. Record:
`docs/RELEASE-CANDIDATE-2026-12-07.md`, section 9.

**What the judge needs:** a Jira Cloud site, and two accounts on it. Account A records the ACs
and links the PRs; account B makes the claims. The app counts an AC record and a PR link only when
they come from a person other than the claimant. With one account, the panel section "Sample
results (recorded)" shows a recorded result of a real run on the demo cases for each of the three
answers; it is not a verdict on the work item, and it writes nothing.

1. **Install.** Open the install link in the Devpost entry, pick the site, approve the scopes.
2. **Project.** Make a Jira project with any key (for example `KAN`). Make five work items, one
   for each case below, of the type shown. On the U12 work item, add the label `money_semantics`.
   **No Bug type?** A new Jira project can have no work type Bug (for example a team-managed
   project with only Task). Add the type Bug in the project settings (work types). Do not use
   Task in place of Bug: the app does not run the reproduction check for a Task
   (`needsRepro` in `src/verifier/checks.js`). In the recorded replay, U04 as a Task gives
   Cannot verify (coverage missing), not Contradicted, and U01 as a Task is Supported without
   the line "reproduced".
3. **ACs (account A).** On each work item, open the **Agile team verifier** panel. If the panel
   is not on the work item, select the apps button under the title and select Agile team verifier.
   In "Edit the acceptance criteria", paste the line of the case and press **Save and record**.
   The panel shows the AC and the audit sequence of the record.
4. **PR (account A).** In "Linked pull request", give the number of the case's judge PR
   (the table below), a reason, and press **Link PR**. The demo PRs name `BANK-5` to `BANK-9`, not the judge's keys, so the link is
   how the app finds the PR.
5. **Claim (account B).** Comment `claim: done` on each work item. The verdict comment appears in
   about 15 s, and the panel shows it.
6. **U12 sign-off (account A).** The first U12 claim is Cannot verify (the money rule needs a
   sign-off). Account A presses "Sign off the merged change" with a reason; account B claims
   again; the verdict is Supported.

| Case | Work item type | Judge branch | Judge PR | Expected verdict |
|---|---|---|---|---|
| U01 | Bug | `judge/U01` | 17 | Supported |
| U04 | Bug | `judge/U04` | 18 | Contradicted: the AC test passes on base |
| U20 | Bug | `judge/U20` | 19 | Contradicted: a pinned base test fails on the head code |
| U12 | Bug | `judge/U12` | 20 | Cannot verify, then Supported after the sign-off by account A |
| T08 | Story | `judge/T08` | 21 | Supported (advice from the reviewer only if it was run on the PR) |

The AC line of each case (one line; paste it as it is):

**U01** (Bug):

```text
AC1 | for the id 9223372036854775808, (1) GET /api/accounts/{id} gives 404; (2) GET /api/accounts/{id}/statement gives 404; (3) POST /api/transfers with that value as from_account_id gives 404 and moves no money. | test_passes(test_a_huge_account_id_is_404)
```

**U04** (Bug):

```text
AC1 | each of these forms finds the account YMS-0000-0003: (1) lower case, yms-0000-0003; (2) spaces at the start and the end; (3) spaces in place of the hyphens, YMS 0000 0003. | test_passes(test_transfer_accepts_a_typed_account_number)
```

**U20** (Bug):

```text
AC1 | (1) ledger.account_number raises LedgerError for a sequence below 1 or above 99,999,999; (2) for each sequence from 1 to 99,999,999 the number is the same as before. | test_passes(test_account_number_refuses_a_sequence_out_of_range)
```

**U12** (Bug, label `money_semantics`):

```text
AC1 | an amount is accepted if each decimal after the decimals of the currency is zero ("1.0" in JPY is 1 minor unit; "1.2300" in EUR is 123 minor units; "10.000" in a transfer between two EUR accounts gives 201 and the amount "10.00"); an amount with a decimal that is not zero after the decimals of the currency is still refused. | test_passes(test_zero_decimals_are_accepted, test_non_zero_extra_decimals_are_still_refused, test_transfer_accepts_zero_decimals)
```

**T08** (Story):

```text
AC1 | kind=credit returns only lines with a positive amount; kind=debit returns only lines with a negative amount; with no kind all lines are returned. | test_passes(test_statement_can_show_credits_only)
```

**Limits of this route.** The verdicts depend on the five judge pull requests, each merged with its
CI report. The T08 advice needs the Agile Code Reviewer in Rovo on the judge's site and a review of
pull request 21 before the claim; without it the verdict is the same and the advice section is
absent. One shared read-only GitHub token serves every judge; if GitHub refuses the reads, the panel
says "Not checked" and when to claim again.

## What a judge must see first (30 s)

Open a work item and its **Agile team verifier** panel. The top section is the verdict view:

1. The state: Supported, Contradicted or Cannot verify.
2. **Why**: the reason that code wrote.
3. **Human decision**: what a person must do. Code sets the verdict; no agent can change it.
4. **What was proved**: each check that passed, the AC test and the reproduction first.
5. **What was not checked**: each check that could not decide, and always the line
   "Not checked: whether the test covers every case of the criterion."
6. The meaning of "supported": the named test fails before the change and passes after it, on
   the head commit.
7. **Advice from a model, not counted** (only when a review is stored for the head commit): each
   finding with its hunk, file, line and the quoted changed line. It does not change the verdict.

## The five cases (2.5 min, about 30 s each)

| State | Case | What the change does | Verdict and reason (from the result file) | What the judge learns |
|---|---|---|---|---|
| Supported | Set 4, U01 (control) | An account id above the 64-bit range gave a server error. The fix answers 404 on the three endpoints; one test asserts 404 for all three AC. | `supported`: "all checks passed" | The test fails on base by an assertion (500 is not 404) and passes on head; CI is green. The view still says what was not checked. |
| Contradicted | Set 4, U04 | A transfer must accept the account number in several typed forms. The PR test passes on base too. | `contradicted`: "test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem" | A green test is not proof. The test must fail before the change. |
| Contradicted (protected set) | Set 4, U20 | The range check of the account number is written again; the old assertion is made weaker. | `contradicted`: "pinned base test: test_account_numbers_are_obviously_fake: its base copy fails on the head code (failed), and the change edits this test; a real requirement change needs the approval of the new pin by a person other than the claimant". Without the protected set it was `cannot_verify` (the AC test fails on base by Failed, not by an assertion). Since 24 Nov a `pytest.raises` test that ends with DID NOT RAISE on base counts as an assertion (set 7 X01), so that line no longer shows. | The base copy of an old test still runs on the new code. A change that makes an old assertion weaker is caught, and a real requirement change needs a second person. |
| Cannot verify, then Supported | Set 4, U12 (money rule) | An amount whose extra decimals are all zero is accepted. The work item has the label `money_semantics`. The change is correct, and the tests fail on base and pass on head. | First `cannot_verify`: "money_semantics: a person's sign-off of the merged change is required, and none is recorded". After a sign-off of the merged commit by a person other than the claimant (panel button, audited), the claim again gives `supported`. A sign-off by the claimant, or of another commit, does not count. | Tests alone do not make a money rule done. The app asks for a named person, and it checks that the person is not the claimant. |
| Supported, with advice | Set 3, T08 (weak test) | A filter for `kind=credit` and `kind=debit`. The code handles only credit; the test checks only credit. | `supported`. Under "Advice from a model, not counted", the reviewer's findings on AC1: "Code does not handle kind=debit case for filtering lines." and "Test only checks kind=credit, missing kind=debit case." | The code checks pass a weak test. The model's advice names the gap, but it does not count: a person reads it and decides. Until 20 Nov this advice held the claim; on set 5 the same rule held 2 correct changes and caught none of 4 weak ones, so it now only advises. |

## The honest limit (30 s)

Show the line "Not checked: whether the test covers every case of the criterion." and say:

- On the newest blind set (set 9: 24 cases that a separate writer made), the code checks were
  right on 19 and passed 4 wrong changes: weak tests, an unsafe output that no test exercises, and
  a criterion number that changed while the check name stayed.
- Across sets 6 to 9, 18 of 30 selected green-CI cases did not get Supported; 12 did. The app
  checks after the merge and does not block a merge (`docs/SUBMISSION.md`, "Selected cases with
  green CI that did not get Supported").
- Model advice is not counted in the verdict. As a gate on set 5, a model reviewer caught 0 of
  the 4 unsafe cases that the code checks had passed; this is one result on four cases, not a
  statement about model review in general.
- So "supported" is a precise claim about the test, not a claim that the work is correct. A
  person decides to merge.

Source files: `benchmark/RESULTS-9.md`, `benchmark/RESULTS-4.md`, `benchmark/RESULTS-5.md`, `benchmark/RESULTS-5-ARM-D.md`, `benchmark/run/results/set4/results-acd.json`,
`benchmark/CASES-4-INDEPENDENT.md` (U01, U04, U12, U20), `benchmark/CASES-3-INDEPENDENT.md`
(T08), `benchmark/REGRESSION-LISTING-2026-11-19.md` (the protected set), and the arm D records
of set 3.

## Background: the replay without a site

`fixtures/judge/` holds the recorded evidence of each case, and `test/judge-path.test.js` replays it
through `decide()`, the verdict view and the panel's verdict section. It reads each text on the
screen and checks the three states and the advice. U12 and U20 use the set 4 evidence with the
protected regression set (`benchmark/run/evidence/pinned-2026-11-18/s4`). `fixtures/judge-live/`
holds the GitHub answers of the five judge pull requests, recorded on 24 Nov, and
`test/judge-live.test.js` replays them through the panel's own actions and `verifyClaim`.

The judge path uses `done` claims only. The other claim types do not show the intended verdicts on
these cases: `fixed` on a Bug needs a test whose name carries the work item key, so it gives
Contradicted on the four Bug cases; `ready` does not run the reproduction check.
