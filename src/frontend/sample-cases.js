// Made by scripts/sample-cases.mjs from fixtures/judge-live/. Do not edit by hand.
// Recorded results of a real run on the demo cases, shown by the panel's sample button.
export const SAMPLE_CASES = [
 {
  "id": "U01",
  "pr": 17,
  "repo": "yms-bank-demo-cases",
  "recordedOn": "2026-11-24",
  "view": {
   "state": "supported",
   "label": "Supported",
   "tone": "success",
   "headline": "Done by the code checks. A person decides to merge or close.",
   "why": "all checks passed",
   "meaning": "Supported means: for each criterion, the named test fails before the change and passes after it, on the head commit.",
   "proved": [
    "AC1 test_passes(test_a_huge_account_id_is_404): test_a_huge_account_id_is_404 passed",
    "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed",
    "on_main: PR #17 merged as 968aad6",
    "merged_clean: merge 968aad6 clean",
    "coverage: 2 of 2 changed lines covered; total 88.91% (base 89.11%)",
    "pinned_tests_hold: 17 pinned base test(s) hold on the head code",
    "report_provenance: the PR report comment matches the marker of run 45147637897 attempt 1; main.json matches the marker of run 45147983818 attempt 1",
    "acs_recorded: the ACs match the audited record (audit seq 0, by account A)",
    "subtasks_done: no sub-tasks",
    "blocked_by_done: 0 blocker(s) done",
    "evidence_record: evidence record complete"
   ],
   "failed": [],
   "notChecked": [
    "pr_link: PR #17 linked by account A (audit seq 1)",
    "code_scanning: advisory, not counted: no code-scanning result on the head (scanning off, or not run for this commit)",
    "Not checked: whether the test covers every case of the criterion."
   ],
   "human": "A person decides to merge or close the work item. No agent can do this.",
   "levels": [
    {
     "level": "CI passed",
     "status": "proved",
     "detail": "merged_clean: merge 968aad6 clean"
    },
    {
     "level": "Bug reproduced",
     "status": "proved",
     "detail": "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed"
    },
    {
     "level": "The named AC test passed",
     "status": "proved",
     "detail": "AC1 test_passes(test_a_huge_account_id_is_404): test_a_huge_account_id_is_404 passed"
    },
    {
     "level": "Each AC has a mechanical check that passed",
     "status": "proved",
     "acs": [
      {
       "acId": "AC1",
       "status": "proved",
       "detail": "by test_passes(test_a_huge_account_id_is_404): test_a_huge_account_id_is_404 passed"
      }
     ],
     "detail": "AC1 proved"
    },
    {
     "level": "The tests cover every case of each AC",
     "status": "not checked",
     "detail": "Not checked: a passing test does not show it. Protected regression set: old behaviour held by 17 pinned tests; they do not cover the new AC. A person's sign-off can accept the coverage."
    }
   ],
   "scope": "This verdict rests on the evidence read at 2026-11-24 07:28 UTC: head b2d566d, merge commit 968aad6, evidence record cc78ca78c769, checker verifier/2. A later push, merge or change of the ACs is not covered; claim again.",
   "kinds": {
    "verified": 11,
    "contradicted": 0,
    "unknown": 0
   },
   "neverChecked": [
    "Whether the tests cover every case of the criterion (a test may assert only part of it).",
    "The text of the acceptance criteria: only the named tests and the mechanical checks are run.",
    "A side effect that no test asserts (for example a changed cookie, header or log).",
    "Whether a test computes its expected value with the code it tests (it then agrees with any result).",
    "Request text that reaches a query (for example SQL) when no test sends that text."
   ],
   "advice": null,
   "meta": {
    "claim": "done",
    "at": "2026-11-24T07:28:31.229Z",
    "head": "b2d566d",
    "checker": "verifier/2",
    "decidedBy": "code"
   }
  }
 },
 {
  "id": "U04",
  "pr": 18,
  "repo": "yms-bank-demo-cases",
  "recordedOn": "2026-11-24",
  "view": {
   "state": "contradicted",
   "label": "Contradicted",
   "tone": "removed",
   "headline": "Not done: the evidence contradicts the claim.",
   "why": "test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem",
   "meaning": "Supported means: for each criterion, the named test fails before the change and passes after it, on the head commit.",
   "proved": [
    "AC1 test_passes(test_transfer_accepts_a_typed_account_number): test_transfer_accepts_a_typed_account_number passed",
    "on_main: PR #18 merged as 18f8647",
    "merged_clean: merge 18f8647 clean",
    "pinned_tests_hold: 17 pinned base test(s) hold on the head code",
    "report_provenance: the PR report comment matches the marker of run 45148436262 attempt 1; main.json matches the marker of run 45148761734 attempt 1",
    "acs_recorded: the ACs match the audited record (audit seq 0, by account A)",
    "subtasks_done: no sub-tasks",
    "blocked_by_done: 0 blocker(s) done",
    "evidence_record: evidence record complete"
   ],
   "failed": [
    "reproduced: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem"
   ],
   "notChecked": [
    "coverage: head or base total coverage missing, or not a percentage from 0 to 100",
    "pr_link: PR #18 linked by account A (audit seq 1)",
    "code_scanning: advisory, not counted: no code-scanning result on the head (scanning off, or not run for this commit)",
    "Not checked: whether the test covers every case of the criterion."
   ],
   "human": "Fix the change or the test, then claim again. If the evidence is wrong, a person records a decision with a reason.",
   "levels": [
    {
     "level": "CI passed",
     "status": "proved",
     "detail": "merged_clean: merge 18f8647 clean"
    },
    {
     "level": "Bug reproduced",
     "status": "failed",
     "detail": "reproduced: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem"
    },
    {
     "level": "The named AC test passed",
     "status": "proved",
     "detail": "AC1 test_passes(test_transfer_accepts_a_typed_account_number): test_transfer_accepts_a_typed_account_number passed"
    },
    {
     "level": "Each AC has a mechanical check that passed",
     "status": "proved",
     "acs": [
      {
       "acId": "AC1",
       "status": "proved",
       "detail": "by test_passes(test_transfer_accepts_a_typed_account_number): test_transfer_accepts_a_typed_account_number passed"
      }
     ],
     "detail": "AC1 proved"
    },
    {
     "level": "The tests cover every case of each AC",
     "status": "not checked",
     "detail": "Not checked: a passing test does not show it. Protected regression set: old behaviour held by 17 pinned tests; they do not cover the new AC. A person's sign-off can accept the coverage."
    }
   ],
   "scope": "This verdict rests on the evidence read at 2026-11-24 07:28 UTC: head 232a47e, merge commit 18f8647, evidence record 51c24d748dbb, checker verifier/2. A later push, merge or change of the ACs is not covered; claim again.",
   "kinds": {
    "verified": 9,
    "contradicted": 1,
    "unknown": 1
   },
   "neverChecked": [
    "Whether the tests cover every case of the criterion (a test may assert only part of it).",
    "The text of the acceptance criteria: only the named tests and the mechanical checks are run.",
    "A side effect that no test asserts (for example a changed cookie, header or log).",
    "Whether a test computes its expected value with the code it tests (it then agrees with any result).",
    "Request text that reaches a query (for example SQL) when no test sends that text."
   ],
   "advice": null,
   "meta": {
    "claim": "done",
    "at": "2026-11-24T07:28:50.115Z",
    "head": "232a47e",
    "checker": "verifier/2",
    "decidedBy": "code"
   }
  }
 },
 {
  "id": "U12",
  "pr": 20,
  "repo": "yms-bank-demo-cases",
  "recordedOn": "2026-11-24",
  "view": {
   "state": "cannot_verify",
   "label": "Cannot verify",
   "tone": "moved",
   "headline": "Not decided: some evidence is missing or not trusted.",
   "why": "money_semantics: a person's sign-off of the merged change is required, and none is recorded",
   "meaning": "Supported means: for each criterion, the named test fails before the change and passes after it, on the head commit.",
   "proved": [
    "AC1 test_passes(test_zero_decimals_are_accepted, test_non_zero_extra_decimals_are_still_refused, test_transfer_accepts_zero…: test_zero_decimals_are_accepted passed; test_non_zero_extra_decimals_are_still_refused passed; test_transfer_accepts_zero_decimals passed",
    "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed",
    "on_main: PR #20 merged as b601a06",
    "merged_clean: merge b601a06 clean",
    "coverage: 4 of 4 changed lines covered; total 88.91% (base 88.89%)",
    "pinned_tests_hold: 27 pinned base test(s) hold on the head code",
    "report_provenance: the PR report comment matches the marker of run 45149990134 attempt 1; main.json matches the marker of run 45150310359 attempt 1",
    "acs_recorded: the ACs match the audited record (audit seq 0, by account A)",
    "subtasks_done: no sub-tasks",
    "blocked_by_done: 0 blocker(s) done",
    "evidence_record: evidence record complete"
   ],
   "failed": [],
   "notChecked": [
    "human_signoff: money_semantics: a person's sign-off of the merged change is required, and none is recorded",
    "pr_link: PR #20 linked by account A (audit seq 1)",
    "code_scanning: advisory, not counted: no code-scanning result on the head (scanning off, or not run for this commit)",
    "Not checked: whether the test covers every case of the criterion."
   ],
   "human": "Supply the missing evidence (see \"What was not checked\"), then claim again. For a money rule, a person who is not the claimant signs off under \"Sign-off of the merged change\".",
   "levels": [
    {
     "level": "CI passed",
     "status": "proved",
     "detail": "merged_clean: merge b601a06 clean"
    },
    {
     "level": "Bug reproduced",
     "status": "proved",
     "detail": "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed"
    },
    {
     "level": "The named AC test passed",
     "status": "proved",
     "detail": "AC1 test_passes(test_zero_decimals_are_accepted, test_non_zero_extra_decimals_are_still_refused, test_transfer_accepts_zero…: test_zero_decimals_are_accepted passed; test_non_zero_extra_decimals_are_still_refused passed; test_transfer_accepts_zero_decimals passed"
    },
    {
     "level": "Each AC has a mechanical check that passed",
     "status": "proved",
     "acs": [
      {
       "acId": "AC1",
       "status": "proved",
       "detail": "by test_passes(test_zero_decimals_are_accepted, test_non_zero_extra_decimals_are_still_refused, test_transfer_accepts_zero…: test_zero_decimals_are_accepted passed; test_non_zero_extra_decimals_are_still_refused passed; test_transfer_accepts_zero_decimals passed"
      }
     ],
     "detail": "AC1 proved"
    },
    {
     "level": "The tests cover every case of each AC",
     "status": "not checked",
     "detail": "Not checked: a passing test does not show it. Protected regression set: old behaviour held by 27 pinned tests; they do not cover the new AC. A person's sign-off can accept the coverage."
    }
   ],
   "scope": "This verdict rests on the evidence read at 2026-11-24 07:29 UTC: head 7f3d60f, merge commit b601a06, evidence record f5685b70e85c, checker verifier/2. A later push, merge or change of the ACs is not covered; claim again.",
   "kinds": {
    "verified": 11,
    "contradicted": 0,
    "unknown": 1
   },
   "neverChecked": [
    "Whether the tests cover every case of the criterion (a test may assert only part of it).",
    "The text of the acceptance criteria: only the named tests and the mechanical checks are run.",
    "A side effect that no test asserts (for example a changed cookie, header or log).",
    "Whether a test computes its expected value with the code it tests (it then agrees with any result).",
    "Request text that reaches a query (for example SQL) when no test sends that text."
   ],
   "advice": null,
   "meta": {
    "claim": "done",
    "at": "2026-11-24T07:29:12.787Z",
    "head": "7f3d60f",
    "checker": "verifier/2",
    "decidedBy": "code"
   }
  }
 }
];
