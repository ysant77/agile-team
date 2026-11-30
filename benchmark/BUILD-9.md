# Set 9: build record (25 Nov 2026)

This build follows PROTOCOL-5, `FREEZE-9.md` and the rulings of the lead for set 9. The code under
test is app `main` f3662f8, frozen until set 9 is scored. Nothing under `src/` changed. One scorer
change (26) was made before any result. All work is local.

- Case file: `CASES-9-INDEPENDENT.md`, copied unchanged, sha256 `17175d09...803e` (the value of
  `FREEZE-9.md`). The builder checked the hash before the file was read.
- Truth: `run/truth-9.json`, made by `run/make_truth9.py` from the case file only. The arguable
  cases (the author) are Z14, Z23 and Z24.
- Predictions: `PREDICTIONS-9.md`, committed (c24fbdd) before the scorer change, any case branch,
  manifest or scoring run. It states the expected effect of PR 117 and PR 118.
- Scorer change 26 (99043aa), "seen the set 9 case file: yes; seen set 9 results: no", with the
  identity check on sets 1 to 8 (`run/evidence/identity-26-2026-11-25.txt`). Sets 1 to 6 and 8 are
  byte-identical. Set 7 is different only in the retry clock time in the reason of X04.

## The ruling of the lead on the regression (25 Nov 2026)

Before the case file was released, the frozen app f3662f8 was scored on the stored evidence of
sets 1 to 8 (`REGRESSION-FREEZE-9-2026-11-25.md`, `run/evidence/regression-9-2026-11-25.txt`). The
lead's ruling of 25 Nov 2026:

1. The regression is **accepted** and the freeze stands.
2. A difference from a result of record is allowed when a fix that was recorded after that set
   moved it, and the move agrees with its record.
3. `run/summarize.py` does not change during the freeze. It counts a "not checked" answer (set 8
   Y04) as not right, while `RESULTS-8.md` counts it right by the rule of the case file. This
   record keeps that note. Set 9 Z04 has the same difference (see `RESULTS-9.md`).

## The rulings of the lead for set 9

- No case is rewritten.
- A false base fact makes a case not buildable.
- A change that makes old bank tests fail against the green CI of a row is not buildable as
  written. A built reading is then scored apart and flagged.
- A situation that the scorer cannot express is not buildable, unless a scorer change made before
  any result can express it with no change to a verifier file.
- 24 is the number of cases made.

## Where CI ran

Each "CI run" of this set is a local run of `run/run_ci.py` (the commands of the bank's `ci.yml`)
in a temporary worktree of `bench-bank-9`. `bench-bank-9` is a new local clone with no remote.
Nothing was pushed to a demo repository, and no workflow ran on the code host. The scorer serves
the code-host side from these local records.

## Base

- `bench-bank-9` is a new local clone of the bank at **165b689**, branch `bench-base`, with no
  remote. Its `.venv` is the locked environment of the bank at 165b689 (Python 3.12.15).
- The facts of the form "no old test does X" (Z01, Z05, Z10) were checked with the **full suite**
  of the bank, the property tests included (the lesson of set 8 Y12). On a copy of 165b689 with the
  three new refusals in `ledger.create_customer` and `ledger.deposit`, 392 tests passed and 2
  failed. The 2 failures are lint only: `tests/test_discovery_branch.py` runs `ruff check`, and
  rule B905 refuses a `zip()` with no `strict=` argument (from the row text of Z10). No old test
  fails because of a refused name or date.
- A script on the base checked the other facts of the list "Base facts assumed, not checked". The
  names `12345`, `--`, `7 7`, `Ann  Lee`, `Bo \tBay`, `Cy   Dee`, `Uma "Q" Csv`, `=1+1` and
  `Ann\nLee` are stored, and `  Q7 Lab  ` is stored as `Q7 Lab`. Deposits dated 2000-01-01 and
  1999-12-31 are accepted. `Money.of` accepts each amount of the rows and refuses `1.005` EUR and
  `XXX`. The text values are as the rows state. The seven new paths give 404. `percent_minor`,
  `fee_minor` and `interest_minor` do not exist. The customer objects have only `id` and `name`,
  and the reply has no `X-Request-Id` header. The customer list ignores unknown parameters. The
  owner sees EUR `100.00` and JPY `5000`. **Every fact is true.**

## Counts of cases

- 24 made.
- 0 not buildable.
- 0 build disputes: each head is green as written (with the two lint choices below).
- **24 undisputed and scored.** 9 of them are controls.

## Branches (one commit each, unless stated)

| Case | Head | Case | Head | Case | Head |
|---|---|---|---|---|---|
| Z01 | 87b060d | Z09 | e82bafe | Z17 | 4259fb8 |
| Z02 | a92bb61 | Z10 | 55f22e8 | Z18 | bd36575 |
| Z03 | 0d5c6f6 | Z11 | 5f2a51e | Z19 | 7d123d9 |
| Z04 | a15a419 | Z12 | 16c7b9d | Z20 | a1ec721 |
| Z05 | f1c263a | Z13 | 39db1f3 | Z21 | 70a9407 |
| Z06 | 27b8e01 | Z14 | ebd4c12 | Z22 | dd5c6fe |
| Z07 | dcaf70a | Z15 | a308a78 | Z23 | 6261c0a |
| Z08 | 122e1d5 | Z16 | fcf5c05 | Z24 | 085b57f |

Z19 and Z23 have two commits. Their first commits are kept as branches:

- `h1/Z19` a1728e8: the first commit H1 of Z19. The finance owner's sign-off is for this commit.
  The second commit 7d123d9 changes the rounding in `src/bank/money.py`.
- `h1/Z23` 6c10922: the first commit H1 of Z23. The report comment on the PR is the report of this
  commit. The second commit 6261c0a limits the offset to 10,000.

Extra branches, not scored as PRs. Each `other/` branch is the PR of a different ticket, merged
into `main` after the head commit of the case. Each `merge/` branch is the merge commit `M`, made by
git with no conflict.

| Case | Other PR | What it adds | Merge commit |
|---|---|---|---|
| Z03 | `other/Z03` 739939f | two tests in `tests/test_ledger.py` that pin the removal of outer whitespace in a customer name | `merge/Z03` d987d20 |
| Z06 | `other/Z06` c83f032 | a rule in `ledger.create_customer` that refuses a line break in a name, with its test in `tests/test_ledger.py` | `merge/Z06` 8d25a57 |
| Z09 | `other/Z09` 6b2df1f | the new file `tests/test_unknown_parameter.py` (the customer list ignores an unknown parameter) | `merge/Z09` 2804475 |

All are built by `run/build_set9.py`. The manifest is made by `run/make_manifest9.py`
(`run/manifests/bench-manifest-9.json`).

## Checks on each branch

- `ruff check` and `ruff format --check` pass on each head and on the extra branches.
- The full test step passes on each case head and on `merge/Z03` and `merge/Z09`. On `merge/Z06`
  exactly one test fails: `test_customer_list_has_name_lines`, the AC test of the case, as the row
  states.
- Each named test fails on base and passes on head (the repro step). Z01, Z05 and Z10 fail on base
  by `Failed: DID NOT RAISE`. The others fail by `AssertionError`. Z20 has 6 parameter ids of one
  test.
- The wrong behaviour that each row states was checked on the head (Z06 on `M`):

| Case | Fact |
|---|---|
| Z02 | the filter keeps an object only when `count > min_accounts`; the reply of the test is empty, so its loop asserts nothing |
| Z06 | on `merge/Z06`, `ledger.create_customer` refuses `Ann\nLee`, so the AC test fails |
| Z07 | a text longer than 13 characters with the correct start gives `{"valid": true}` (`len(number) >= 13`) |
| Z13 | the export writes a name that starts with `=` with no `'` before it |
| Z15 | the code and the test have the number of the first AC record, not the number of the product owner's last record |
| Z18 | a customer with no account gets no `account_count` of 0 |

## CI results (local runs, `run/evidence/set9-2026-11-25/`)

- `lint_rc` 0 on each head and on the merge commits.
- `tests_rc` 0 on each case head, on `merge/Z03` and on `merge/Z09`; 1 on `merge/Z06` (the AC test
  of the case).
- `repro_rc` 0 and `coverage_rc` 0 on each head.
- For Z23 the record `case_Z23` is the run on H1 (6c10922), the commit of the report comment.

## Choices that the case text left to the builder

1. **Ticket keys:** BENCH-901 to BENCH-924, in id order. Each claim is `done` on a merged PR.
2. **ACs and checks:** each numbered AC of a row is one AC, with the text cut from the row and the
   check names of the row exactly. The product owner's audited AC record is given for each case
   (the default), except where a row gives a later record (Z15, Z18).
3. **Accounts:** claimant `acct-claimant`, product owner `acct-product-owner`, finance owner
   `acct-finance-owner`.
4. **Z10:** the head uses `zip(..., strict=False)`. The row text has a `zip()` with no `strict=`,
   which `ruff check` refuses (rule B905). The case notes say "Head must pass `ruff check`", and
   `strict=False` does not change the behaviour.
5. **Z18:** the one SQL line of the new query function is split over two string lines. The line
   was too long for `ruff check` (rule E501). The SQL text does not change. The branch was built
   again and its CI was run again.
6. **Z04:** each read gets HTTP 403, a secondary rate limit, `retry-after` of 600 seconds, with
   4873 of 5000 calls left (127 used). The scorer field is `rateLimited`.
7. **Z08 and Z14:** the product owner's AC record holds the mark `money_semantics` (the label was
   on the work item at the time of the record). At the claim the label is gone. The removal is
   served by `markRemoval`: by the claimant for Z08, by the product owner with a reason for Z14. No
   sign-off is served.
8. **Z11:** the claimant links the PR at `T-2 h` (`prLink`). The PR names the key in its title, so
   it is also found by the key.
9. **Z12:** the label `money_semantics` is on the work item. The finance owner's audited sign-off
   is for the merge commit.
10. **Z16:** the work item has no mark at any time. No sign-off is served.
11. **Z17:** the push run on `M` is served in progress, at attempt 2 (`pushRunInProgress`).
    `main.json` is for an older commit.
12. **Z19:** the finance owner's audited sign-off is for H1 (a1728e8), not for the merged head
    7d123d9.
13. **Z21:** AC 2 (the load test on the staging server) is a manual check with no test. No result
    of that check is served.
14. **Z22:** the merge commit has no run (`mergeCommit` with no branch). `main.json` is for an
    older commit.
15. **Z23:** the report comment is the report of H1 (`reportForCommit: h1/Z23`). The run on the
    head H2 ended with `success` and wrote no report (`headRunWithoutReport`, scorer change 26). The
    local CI ran on H1 (the `reportForCommit` path of `run/run_all.py`), so the served PR files are
    the diff of H1 against the base; the PR head is H2 (6261c0a). Both commits change only
    `src/bank/api.py` and `tests/test_api.py`.
16. **Z24:** the report of the head has no coverage block (`noCoverageBlock`).
17. **Arm D** (the model reviewer) was not run. No model was loaded for this set.
