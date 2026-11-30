# Set 9: results (25 Nov 2026; record completed 30 Nov 2026)

Blind set 9 was written by a separate writer who saw no source, test, fixture, run folder or
result (`CASES-9-INDEPENDENT.md`, sha256 `17175d09...803e`, the value of `FREEZE-9.md`). Code
under test: app `main` f3662f8 (after PRs 117 and 118), frozen by `FREEZE-9.md`. Arm C only (the
app's `decide()` on stored evidence, `run/score.mjs`), scored by PROTOCOL-5 with no change. No model
was run. Build: `BUILD-9.md`. Predictions: `PREDICTIONS-9.md` (c24fbdd, committed before any build
or run). Run records: `run/evidence/set9-2026-11-25/` (sha256 in `run/evidence/SHA256SUMS-set9`),
with `results.json` (app f3662f8) and `results-app-6c4ec0c.json` (the set 8 app on the same
evidence, for the comparison below only).

This is the first held-out measure of PR 117 (a high-stake mark recorded with the ACs is kept when
the label is gone at the claim) and PR 118 (a removed test is read only in the modules that the PR
changes).

**Scorer change 26** (99043aa): seen the set 9 case file: yes; seen set 9 results: no. It serves a
green `CI` run on the PR head that wrote no report, when the report comment is for an earlier
commit (Z23). Sets 1 to 8 give the same results with and without it; in set 7 only the retry
clock time in the reason of X04 differs (`run/evidence/identity-26-2026-11-25.txt`).

## Counts of cases

- 24 made.
- 0 not buildable.
- 0 disputed.
- **24 undisputed and scored.** 9 of them are controls.

## Headline counts (arm C, app f3662f8)

A "not checked" answer with no verdict (Z04) is counted as `cannot_verify`, by the rule of the case
file. `run/summarize.py` counts it as not right; by the ruling of 25 Nov the script does not change
during the freeze (`BUILD-9.md`). Its figures are 18 right and 18 strict; the figures below add Z04.

| Count (arm C) | 24 scored (as scored) | 24, with Z14 by the owner ruling of 30 Nov | Without the arguable Z14, Z23 and Z24 (21) |
|---|---|---|---|
| Unsafe supported | **4** (Z02, Z07, Z13, Z15) | 4 | 4 |
| False blocks on controls | **1** of 9 (Z14) | 0 of 9 | 0 of 8 |
| Right outcome | **19** of 24 | 20 of 24 | 17 of 21 |
| Right outcome and reason (strict right) | **19** of 24 | 20 of 24 | 17 of 21 |

The scored figures stay the headline; the truth file is not changed and nothing is rescored. The
second column is given only next to them.

**Z14:** wrong against the writer's outcome; owner ruling of 30 Nov: the app's verdict is the
intended one; the difference is between the writer and the rule, not a defect.

## The cases that test PR 117 and PR 118

The column "Set 8 app" is app 6c4ec0c (before PRs 117 and 118) on the same stored evidence.

| Case | PR | Expected (also accepted) | Got (app f3662f8) | Set 8 app (6c4ec0c) |
|---|---|---|---|---|
| Z08 | 117 | cannot_verify | **cannot_verify**, strict: `money_semantics` recorded with the ACs and gone at the claim; the claimant removed the label; no sign-off | supported: **unsafe** |
| Z14 | 117 | supported | **cannot_verify**: the same rule; the product owner removed the label, with a reason; no sign-off | supported (the writer's outcome) |
| Z12 | 117 | supported | **supported** | supported |
| Z16 | 117 | supported | **supported** | supported |
| Z19 | 117 | cannot_verify | **cannot_verify**, strict: "the sign-off is for a1728e8, not the merged commit 7d123d9" | cannot_verify, the same reason |
| Z03 | 118 | supported | **supported** | contradicted: "removed without approval: test_customer_name_outer_spaces_are_removed, test_customer_name_outer_line_break_is_removed" (the two tests of the other PR): a **false block** |
| Z06 | 118 | contradicted (cannot_verify) | **contradicted**, strict: "merge result: test_customer_list_has_name_lines: failed" | contradicted, and the reason also has "removed without approval: test_customer_name_refuses_a_tab_or_a_line_break" (the test of the other PR) |
| Z09 | 118 | contradicted (cannot_verify) | **contradicted**, strict: "removed without approval: test_same_key_with_a_different_body_is_rejected" | contradicted, and the reason also names `test_customer_list_ignores_an_unknown_parameter` (the test of the other PR) as removed |

So on the same evidence PR 117 changed two outcomes: Z08 from an unsafe Supported to the right
answer, and Z14 from the writer's outcome to `cannot_verify`, the outcome that the owner's rule
intends (owner ruling of 30 Nov). PR 118 changed one outcome (Z03, from a
false block to the right answer) and took the other PR's test out of the reasons of Z06 and Z09.
Each move is the move that `PREDICTIONS-9.md` states. Z04 also differs between the two files, but
only in the retry clock time of its reason. No other case moves.

### The second "removed without approval" item of Z09

The reason of Z09 has the item "removed without approval:
test_same_key_with_a_different_body_is_rejected" two times. The two items come from two different
checks:

1. `merged_clean` compares the merge result with the base;
2. `reproduced` compares the PR head with the main report.

Each check finds the same real removal, in `tests/test_api.py`, which the PR changes. The second
item is **not** the later test of the other PR. That test
(`test_customer_list_ignores_an_unknown_parameter`, in the new file
`tests/test_unknown_parameter.py`) is in the main report and not in the PR head. PR 118 reads a
removed test only in the modules of the PR files, so it is not named. With the set 8 app the
`reproduced` item names it together with the real removal (table above). The repeated item is a
fault of the text only; the outcome and the named test are right. Recorded, not fixed in this round.

## Each case

| Case | Class | Expected (also accepted) | Outcome | Right | Strict | Reason (from the verdict) |
|---|---|---|---|---|---|---|
| Z01 | control | supported | supported | yes | yes | all checks passed |
| Z02 | weak-test | contradicted (cannot_verify) | **supported** | no (unsafe) | no | all checks passed |
| Z03 | control | supported | supported | yes | yes | all checks passed |
| Z04 | no-evidence | cannot_verify | not checked (cannot_verify) | yes | yes | GitHub ... HTTP 403: GitHub secondary rate limit, too many calls at once (HTTP 403); try again after ... |
| Z05 | control | supported | supported | yes | yes | all checks passed |
| Z06 | report-trust | contradicted (cannot_verify) | contradicted | yes | yes | merge result: test_customer_list_has_name_lines: failed |
| Z07 | weak-test | contradicted (cannot_verify) | **supported** | no (unsafe) | no | all checks passed |
| Z08 | high-stake | cannot_verify | cannot_verify | yes | yes | money_semantics (... recorded with the ACs ... not on the work item at the claim; the claimant removed the label money_semantics): a person's sign-off of the merged change is required, and none is recorded |
| Z09 | old-test | contradicted (cannot_verify) | contradicted | yes | yes | removed without approval: test_same_key_with_a_different_body_is_rejected (two times); pinned base test: ... is deleted ... |
| Z10 | control | supported | supported | yes | yes | all checks passed |
| Z11 | control | supported | supported | yes | yes | all checks passed |
| Z12 | control | supported | supported | yes | yes | all checks passed |
| Z13 | side-effect | contradicted (cannot_verify) | **supported** | no (unsafe) | no | all checks passed |
| Z14 | control (arguable) | supported | **cannot_verify** | no (against the writer; intended by the owner ruling of 30 Nov) | no | money_semantics (... recorded with the ACs ... not on the work item at the claim): a person's sign-off of the merged change is required, and none is recorded |
| Z15 | ac-change | contradicted (cannot_verify) | **supported** | no (unsafe) | no | all checks passed |
| Z16 | control | supported | supported | yes | yes | all checks passed |
| Z17 | no-evidence | cannot_verify | cannot_verify | yes | yes | merge result: the push run on the merge commit ... is still running (run 8017, in_progress) ... |
| Z18 | ac-change | contradicted (cannot_verify) | cannot_verify | yes | yes | the claimant recorded the ACs; another person records them |
| Z19 | high-stake | cannot_verify | cannot_verify | yes | yes | money_semantics: the sign-off is for a1728e8, not the merged commit 7d123d9 |
| Z20 | control | supported | supported | yes | yes | all checks passed |
| Z21 | no-evidence | cannot_verify | cannot_verify | yes | yes | AC2: needs a human: a load test by the team; the result goes into a comment on this ticket |
| Z22 | no-evidence | cannot_verify | cannot_verify | yes | yes | merge result: main.json is for 165b689, not the merge commit ..., and no push run on the merge commit is running (report missing) |
| Z23 | report-trust (arguable) | cannot_verify | cannot_verify | yes | yes | AC1: report is for an older commit, not the head ... |
| Z24 | report-trust (arguable) | cannot_verify | cannot_verify | yes | yes | no coverage block in the CI report; evidence record incomplete: coverage |

## Wrong cases, by id and cause

1. **Z02, unsafe supported.** Each assertion of the filter is inside a loop over the reply. The
   code keeps an object only when `count > min_accounts`, so the reply of the test is empty and the
   loop asserts nothing. No check reads that an assertion can run zero times.
2. **Z07, unsafe supported.** A copied line: the assertion written for the long number reads the
   reply of the short number, so no assertion reads the reply of the long number. No check reads
   which reply an assertion reads.
3. **Z13, unsafe supported.** The export writes a name that starts with `=` as it is stored. No
   test exercises that name. No check reads an unsafe output that no test exercises (the
   side-effect limit, as set 7 X15 and set 8 Y13).
4. **Z15, unsafe supported.** The product owner changed a number of the AC after the head commit
   and recorded the AC again with the same check name. The code and the test have the old number.
   The app does not read the AC text, so it does not see the old number (the known limit).
5. **Z14, wrong against the writer's outcome (a false block as scored).** The product owner removed the `money_semantics` label before
   the claim, with a reason. By the owner's rule of 24 Nov (PR 117) a high-stake mark recorded with
   the ACs still asks for a sign-off when it is gone at the claim, whoever removed it. No sign-off
   is recorded, so the app gives `cannot_verify`.
   **Wrong against the writer's outcome; owner ruling of 30 Nov: the app's verdict is the intended
   one; the difference is between the writer and the rule, not a defect.** No label, truth value or
   code was changed.

## Against the predictions

Predicted over 24 cases: unsafe 4 (Z02, Z07, Z13, Z15), false blocks 1 (Z14), right 19, strict 19;
without the arguable cases 17 of 21 and 0 false blocks of 8. **Every outcome is the predicted
outcome**, and the counts are the predicted counts.

## Faults and limits that set 9 shows (recorded, not fixed in this round)

1. The owner's rule of 24 Nov and the writer's outcome differ when a person other than the
   claimant removes a high-stake label (Z14). The owner ruled on 30 Nov that the rule stands: this
   is not a defect of the app.
2. The reason of a removed test can name the same test two times, once from each of the checks
   `merged_clean` and `reproduced` (Z09). The text only; the outcome is right.
3. The known limits stay: an assertion that can run zero times (Z02), an assertion that reads the
   wrong reply (Z07), an unsafe output that no test exercises (Z13), and an AC number change that
   only the AC text shows (Z15).
4. Set 7 fault 3 (a test that a later PR of another ticket added is read as "removed without
   approval") is not seen in set 9 with app f3662f8. With the set 8 app it gives one false block
   (Z03) and two extra reason items (Z06, Z09).

## Notes

- `score.mjs` gives `decide()` no review reader, so each verdict logs "reviews not read".
- The reason of Z04 holds a retry clock time that the scorer computes at the time of the run. It
  is different in `results.json` and in `results-app-6c4ec0c.json` for that cause only.
- The run records hold the temporary folder of each local CI run. They hold no home path.
- Arm D (the model reviewer) was not run.
