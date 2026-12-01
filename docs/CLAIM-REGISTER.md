# Claim register (24 Nov 2026; set 9 rows added 30 Nov)

Each sentence that the submission, the video or a talk may say about the app, with its status and
its evidence. A sentence that is not here is not said. When a status changes, this file changes in
the same PR.

Status words:

- **built**: in the code on `main`, with tests. Not a measurement.
- **measured (blind)**: a result on a case set that a separate writer made, scored by the frozen
  protocol. Local runs, a simulated GitHub and Jira.
- **measured (development)**: a result on cases that we have seen. Never called held-out.
- **live, n = k**: seen k times on a Jira site (development or production) with real users. Not a rate.
- **not met**: the result was below the bar we set; we say so.
- **not built**: a design only.

| # | Allowed wording | Status | Evidence |
|---|---|---|---|
| 1 | "Named checks and evidence give the verdict; a person decides. Model advice from the Rovo agents is shown and is not counted in the verdict." | built | `docs/ARCHITECTURE.md`; `src/verify-claim.js`; `test/judge-path.test.js` (T08) |
| 2 | "Each claim gets one of three answers: Supported, Contradicted or Cannot verify." | built | `src/verifier/verdict.js`; `docs/claims.md` |
| 3 | "Supported means the named test passes for the reasons the panel lists. It is not a claim that the work is correct." | built | panel "What was not checked" and "Never checked by the code checks" (`src/verdict-view.js`) |
| 4 | "On blind set 6, 13 of 16 buildable cases were right; 2 wrong changes were Supported; no correct change was blocked." | measured (blind) | `benchmark/RESULTS-6.md` (app 9ec52ca) |
| 5 | "On blind set 7, 16 of 19 undisputed cases were right; 2 wrong changes were Supported; 1 correct change was blocked." | measured (blind) | `benchmark/RESULTS-7.md`, ruling of 24 Nov (app cea0470); the 23-case figures (19 right, 3 unsafe, 1 false block) are given beside it |
| 6 | "In sets 5, 6 and 7 no change in a high-stake class (old test, AC change, report trust, money rule) was Supported unsafely. In set 8 one was: the claimant removed the money label before the claim, so no sign-off was asked (Y08). In set 9 one was: the product owner changed a number of the criterion after the head commit and recorded it again with the same check name, and the app does not read the text of the criterion (Z15)." | measured (blind) | `RESULTS-5.md` to `RESULTS-9.md`; the fix of Y08 (PR 117) is measured (blind) on set 9 Z08 |
| 7 | "Weak tests still pass: a test that checks only part of the criterion, computes its expected value with the code it tests, transforms both sides before it compares, or expects a wrong value. The app does not read the text of the criteria." | measured (blind), limit | set 5 V02, V09, V12, V18; set 6 W18; set 7 X07 (and X19, a build dispute); set 8 Y02, Y09; set 9 Z02 (an assertion in a loop over an empty reply), Z07 (an assertion that reads the wrong reply), Z15; `docs/claims.md`, "Measured limits" |
| 8 | "A harmful change that no test exercises can pass, for example request text in SQL, an insecure cookie or CORS setting, or a route with no ownership check." | measured (blind), limit | set 6 W10; set 7 X15; set 8 Y13; set 9 Z13 (a spreadsheet formula in an export) |
| 9 | "Model advice is not counted in the verdict. As a gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only." (A result on four cases, not a statement about model review in general.) | not met | `benchmark/RESULTS-5-ARM-D.md` |
| 10 | "A model that looks for a defect from a symptom gives an unconfirmed lead that a person classifies; it is not a defect finder." | not met (as a finder) | `benchmark/RESULTS-DISCOVERY-1.md`, `RESULTS-DISCOVERY-2.md` |
| 11 | "A money rule needs a sign-off of the merged commit by a person who is not the claimant; the claimant is refused." | built; live, n = 1 | `src/sign-off.js`; set 7 X05, X06, X14, X21 (measured, blind); U12 on the live site (`docs/claims.md`, "Live run on a Jira site") |
| 12 | "A pull request that does not name the work item counts only when a person other than the claimant links it." | built; measured (blind) | `src/pr-link.js`; set 7 X03, X13, X18 |
| 13 | "When GitHub refuses the reads (a rate limit), the app gives no verdict and says when to try again." | built; measured (blind) | `src/github-evidence.js`; set 7 X04, X22 |
| 14 | "Done means good on main: while the push run on the merge commit is still running, the claim is Cannot verify." | built; measured (blind) | PR 95; set 7 X10, X23 |
| 15 | "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks." | built | `src/audit.js`, `src/audit-store.js`, monitor page |
| 16 | "The five demo cases gave the expected verdict on a real Jira site with two users." | live, n = 1 | `docs/claims.md`, "Live run on a Jira site" (22 Nov) |
| 17 | "A ticket draft that states an amount of money, a number in a money context (a money word and a number of two or more digits in one sentence or AC line), a currency or a money label is created only when the person who asked confirms it in the panel; a draft with only a plain number (a count, a date, a version) is created at once." | built; on production since 2.2.0 (`main` 2d4fbfd, 30 Nov; also in 2.3.0): the money-only rule (PR 126) and the money-context rule (PR 132); not yet tried live | `src/ticket-draft.js` (`MONEY_WORDS`); `docs/DESIGN-TICKET-CONFIRMATION.md`, "Narrowed to money" and "A number in a money context" (30 Nov 2026) |
| 18 | "Two faults that set 7 showed are fixed: a `pytest.raises` test that ends with DID NOT RAISE counts as a failure by an assertion, and the merge result reads the AC tests." | measured (blind) on set 8 | PR 100: Y01 and Y05 `supported` (the app before it gave false blocks); PR 101: Y06 and Y14 `contradicted` with the failed AC test on the merge result named; `RESULTS-8.md` |
| 19 | "The app is deployed to production and can be installed from its install link; four production claims gave the expected verdicts (Supported, Contradicted, Supported, Supported)." | live, n = 4, 4 of 4 as expected (production: U01 Supported on the owner's deploy of 24 Nov 12:45 UTC; U04 Contradicted on 2.1.0 from `main` 02d411f, 30 Nov; U01 Supported on 2.3.0 from `main` 30b4747, 30 Nov, with the criterion recorded and the pull request linked in the first-contact panel by a person who is not the claimant; U01 Supported on 2.4.0, 1 Dec, on a Bug work item on a new free site that never had the development build, with the criterion recorded and the pull request linked by a second account, "Checks: 11 verified, 0 contradicted, 0 unknown" and the line "reproduced" (1 test fails on base by an assertion and passes on head; full suite passed), about 11 s after the claim; a Task work item of the same case on that site had 10 checks and no line "reproduced", and is not counted here); on 2.2.0 (`main` 2d4fbfd) the panel loaded and showed the U04 verdict; no claim was made on 2.2.0. Not exercised live on 2.3.0: U20, U12 and T08 | `docs/FIRST-JUDGE-CLAIM.md`, "Production, fresh site" (24 Nov); `docs/OWNER-HELD-STEPS.md`, dated lines of 24 and 30 Nov; `docs/JUDGE-PATH.md`, fresh-site paragraph (1 Dec); the install link is in the submission form, not in the repository |
| 20 | "On blind set 8, 18 of 22 scored cases were right, all 18 with the reason; 4 wrong changes were Supported; no correct change was blocked." | measured (blind) | `RESULTS-8.md` (app 6c4ec0c; 24 made, Y12 and Y22 not buildable, 0 disputed) |
| 21 | "On set 8 a claimant avoided the sign-off of a money rule by removing its label before the claim; the label is now kept with the audited AC record, so a removal no longer lowers the bar." | measured (blind) for the limit; the fix is measured (development) and measured (blind) on set 9 (Z08 `cannot_verify`; the set 8 app gave `supported`, `RESULTS-9.md`); deployed to production (2.1.0, 2.2.0 and 2.3.0, 30 Nov), not yet verified by a live claim (`docs/OWNER-HELD-STEPS.md`) | set 8 Y08; PR 117; `docs/claims.md`, "Measured limits (set 8)"; set 9 Z08 (`benchmark/RESULTS-9.md`) |
| 22 | "On blind set 9, 19 of 24 cases were right, all 19 with the reason, with one hand correction (Z04: GitHub refused every read and the app gave no verdict, which the case file counts as the right 'cannot verify'; the scoring script gives 18); 4 wrong changes were Supported; 1 correct change was blocked: the money rule asked for a sign-off after the product owner removed the money label. By the owner's ruling of 30 Nov that block is the intended verdict; counted by that ruling, 20 of 24 were right and no correct change was blocked." | measured (blind) | `benchmark/RESULTS-9.md` (app f3662f8; 24 made, 0 not buildable, 0 disputed); the scored figures are the headline, the ruling figure is given beside them |
| 23 | "A test that passes on the old code too does not show the fix, so the claim is Contradicted." | built; live, n = 2 (development 24 Nov; production 2.1.0, 30 Nov) | `src/verifier/checks.js` (reproduced); U04 on the development site, 24 Nov (`docs/FIRST-JUDGE-CLAIM.md`); U04 on production, 30 Nov (`docs/OWNER-HELD-STEPS.md`); set 4 U04 |
| 24 | "18 of 30 selected green-CI cases did not get Supported; 12 did (blind sets 6 to 9). The app checks after the merge and does not block a merge." | measured (blind) | `docs/SUBMISSION.md`, "Selected cases with green CI that did not get Supported" (computed from `benchmark/run/evidence/setN-*/results.json` and `benchmark/run/truth-N.json`); a count over four sets, not a rate |
| 25 | "The acceptance criteria count only when a person other than the claimant recorded them in the panel." | built; measured (blind) | `src/verifier/checks.js` (acs_recorded); set 9 Z18 (`benchmark/RESULTS-9.md`) |
| 26 | "This app is for the reviewer who accepts done, and for the product owner who writes the criteria." | built (the users the panel is made for; not a measurement of use) | `README.md`, "The problem"; `docs/IMPACT.md` |
| 27 | "With one account, the panel shows a recorded result of a real run on the demo cases; a sample is not a verdict on the work item." | built (PR 141); on development 5.20.0 and production 2.4.0 (30 Nov); on production the buttons were seen, and no sample was opened | `src/frontend/sample-section.js`; `test/panel-sample.test.js` |
| 28 | "The input is an acceptance criterion with its named test, and the pull request." | built | `src/ticket-spec.js` (the AC line "AC1 \| statement \| test_passes(test_name)"); `src/pr-link.js`; `docs/JUDGE-PATH.md` |
| 29 | "Thirteen `rovo:action` and three `rovo:skill` modules are declared for reuse by other agents; that reuse is not verified." | built (declared in `manifest.yml`); reuse by another agent not verified | `manifest.yml`; `docs/BONUS-PRIZES-2026-11-30.md` |
| 30 | "In our selected cases, a green CI was not sufficient: 30 selected cases had green CI, and the right answer was not Supported." | measured (blind) | the same count as row 24; the cases were selected (classes `invalid` and `high_stake`), so this is not a statement about green CI in general |

## Sentences we do not say

- "Proves the work is correct", "verified correct", "guarantees", "safe", "tamper-proof". The hash
  chain finds a change to one stored event; it does not stop a writer who can rewrite the whole
  chain in the app storage.
- "Stopped", "prevented" or "blocked a merge" for the cases that did not get Supported: the app
  checks after the merge and does not block a merge.
- "Green CI is not enough" as a general statement: say "in our selected cases".
- A pooled rate over sets 6 to 9: each set used a different build.
- "Works without Rovo": no claim was made on a site without Rovo.
- Any rate for a fix as if it were blind before a blind set measured it (row 18 was measured on set 8, rows 21 and 22 on set 9; later changes need a new blind set).
- "Held-out" for any case that we have read (sets 1 to 9 are all read now, and the repair development cases).
- Any claim about code repair: the repair harness is development work (0 of 6 repaired, 0 of 3
  defects invented on the control, `bakeoff/repair/RESULTS-DEV-1.md`). It is not in the product.
- A figure without its denominator (24 made; buildable or undisputed; scored).
