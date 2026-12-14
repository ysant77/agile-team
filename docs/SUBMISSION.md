# Submission text (draft, 22 Nov 2026; first screen, set 9 and production state 30 Nov)

Draft for the Devpost form. The figures are copied from the files named in each line. Do not
round them up and do not drop the misses.

## First screen

**Problem:** a person or an AI agent writes "done" on a Jira work item, and the reviewer sees a
merged pull request with green CI. Green CI does not show that the change does what the criterion
asks: the new test can pass on the old code too, an old test can be made weaker, or the report can
be for another commit. **User:** the reviewer or team lead who accepts "done", and the product owner
who writes the criteria. **Why it matters:** when agents write more of the code and also say it is
done, the reviewer needs a check that does not rest on the claimant's words. **What it does:** code
checks the claim against the pull request, the CI report and the work item, and answers Supported,
Contradicted or Cannot verify, with the reason; a model only gives advice, which is not counted.
**Result:** on the newest blind set (24 cases that a separate writer made, run locally), 19 answers
were right, all for the right reason; 4 wrong changes passed; 1 correct change was blocked by the
money rule, which the owner ruled to be the intended answer.

**How it differs from Atlassian's own check.** Rovo Dev Code Reviewer uses a model to compare the
pull request with the text of the acceptance criteria, and gives review advice. This app does not
read that text; code runs fixed checks on the evidence (the named test fails on the old code and
passes on the new code, old tests still hold, a money rule needs a second person), and that result
is the verdict.

**Category:** Apps for Software Teams.

**Rules (official rules, read by the owner on 30 Nov 2026).** Submission deadline: 22 Dec 2026,
12:00 Pacific Time. Judging: 5 Jan to 3 Feb 2027. Five criteria, with equal weight. The project
must install in a judge's test environment from the installation link and must function as the
video and this text show; the entry gives all configuration steps (`docs/JUDGE-PATH.md`, "A judge
on a fresh site"; README, "Judge path"). The video is less than 5 minutes, shows the
project functioning, and is public on YouTube.

**Bonus prizes (owner decision, 30 Nov 2026).** The entry selects **Best Agents**, with the
write-up of `docs/BONUS-PRIZES-2026-11-30.md`. **Best app with Atlassian MCP** is selected only
after one call from an MCP client is seen on a live site. Neither write-up says more than
`docs/CLAIM-REGISTER.md`. The rules define the bonus prizes by modules (Best Agents: `rovo:agent`,
`rovo:agentConnector`, or reusable `rovo:skill` and `rovo:action`; Best app with Atlassian MCP:
`rovo:mcp`); one entry can win one grand prize and one bonus prize. What did not meet its bar
stays stated: the reviewer as a gate on set 5 caught 0 of the 4 unsafe cases that the code checks
had passed, and the discovery agent is not met as a defect finder; named checks and evidence give
the verdict, and the agents give advice only.

## What it does

1. A person or an agent writes a comment `claim: done` on a work item.
2. The app finds the linked pull request and reads the CI report that the repository's pinned
   workflow wrote.
3. Code runs the checks for that claim type and writes a verdict comment and an audit event.
   For a `done` claim with code work, the checks include:
   - the pull request is merged, and the report for the merge commit is clean;
   - the named test fails on the base commit by an assertion and passes on the head (reproduced);
   - at least 80% of the changed lines are covered;
   - base copies of the changed old tests still pass on the new code (the protected set);
   - no test is removed without an approval by a person other than the claimant;
   - the acceptance criteria match the last record that a person made;
   - the report comes from the pinned workflow run on the head commit, with a hash marker.
4. The issue panel shows the state, the reason, what was proved, what was not checked, and what a
   person must do.
5. Some work needs a person. A work item with the label `money_semantics` stays at Cannot verify
   until a person other than the claimant signs off the merged commit in the panel.

The verifier gives `unknown` when an input is missing or malformed. No check passes because an
input is absent.

## How it uses Forge and Rovo

| Part | Forge module | What it does |
|---|---|---|
| Claim intake | `trigger` on `avi:jira:commented:issue` | Admits a `claim:` comment once, with rate caps |
| Verifier | `consumer` and a queue | Runs the checks out of the comment request; reads GitHub through declared egress (`api.github.com`) |
| Verdict view and sign-off | `jira:issuePanel` (native render) | Verdict, evidence levels, AC record, test approvals, sign-off; every action is audited |
| Monitor | `jira:globalPage` | The audit chain check and the team statistics |
| Audit log | Forge storage (KVS) | Append-only, hash-chained events; each verdict comment gives its sequence number and hash prefix |
| Agents | `rovo:agent` (Agile PM, Agile Team Lead, Agile Code Reviewer) | Write checkable tickets, give an opinion on competing pull requests, review a pull request |
| Reusable parts | 13 `rovo:action`, 3 `rovo:skill` | Other agents can lint a requirement, read verdicts, read a diff, record a review |
| MCP | `rovo:mcp` | Read-only tools: lint a requirement, get verdicts, read a commit |

No model API outside Atlassian is called by the app. The agents run on Rovo.

## What we measured

**Method, in plain words.** A separate writer, who saw no code, test or result, wrote each case set:
24 claims about changes to a demo bank, each with the right answer. We built each change on a local
copy of the bank, ran the bank's CI commands locally, and gave the app's own verdict code the
results through a simulated GitHub and Jira. The app was frozen before each set was opened, and the
predictions were committed before any run. "Blind" means that the cases were not seen when the app
was made. The allowed wording of each claim is in `docs/CLAIM-REGISTER.md`.

**Newest blind set: set 9** (`benchmark/RESULTS-9.md`; app `main` f3662f8). 24 cases made, 0 not
buildable, 0 disputed, 9 of them correct changes (controls).

- 19 right, all 19 for the named reason. The scoring script gives 18: it counts one case (Z04,
  GitHub refused every read, so the app gave no verdict) as wrong, and the case file counts that
  answer as the right "cannot verify".
- 4 wrong changes were Supported: an assertion in a loop over an empty reply (Z02), an assertion
  that reads the wrong reply (Z07), an export that writes a spreadsheet formula that no test
  exercises (Z13), and a criterion whose number the product owner changed after the head commit
  while the check name stayed (Z15; the app does not read the criterion text).
- 1 correct change was blocked (Z14): the product owner removed the money label, and the owner's
  rule still asks for a sign-off. The owner ruled on 30 Nov that this is the intended answer; by
  that ruling, 20 of 24 are right and 0 correct changes are blocked.
- One scorer change (number 26) was made after the case file was read and before any result, to
  serve one fact of one case (Z23: a green run on the head commit that wrote no report). It changes
  no verdict code, and the old scorer gives the same results on sets 1 to 8
  (`benchmark/run/SCORER-CHANGES.md`).

**Selected cases with green CI that did not get Supported (sets 6 to 9).** A wrong change is a case
whose right answer is not Supported because the change is wrong or needs a person (the classes
"invalid" and "high_stake" of `benchmark/run/truth-N.json`). Each of these cases has green CI on
its pull request, as its row states. Counted from `benchmark/run/evidence/setN-*/results.json`,
headline cases only (set 7 without its four build disputes):

| Set | Wrong changes | Not passed by the app | Passed (Supported) |
|---|---|---|---|
| 6 | 6 | 4 (W02, W13, W21 Contradicted; W06 Cannot verify) | 2 (W10, W18) |
| 7 | 6 | 4 (X09 Contradicted; X06, X14, X21 Cannot verify) | 2 (X07, X15) |
| 8 | 9 | 5 (Y06, Y14, Y15, Y18 Contradicted; Y19 Cannot verify) | 4 (Y02, Y08, Y09, Y13) |
| 9 | 9 | 5 (Z06, Z09 Contradicted; Z08, Z18, Z19 Cannot verify) | 4 (Z02, Z07, Z13, Z15) |
| **6 to 9** | **30** | **18** | **12** |

So 18 of 30 selected green-CI cases did not get Supported; 12 did. The sets used different builds
and are not one population, so the sum is a count, not a pooled rate. The app checks after the
merge; it does not block a merge. The cases were made by a separate writer and run on a local
simulated tracker and code host. "Not Supported" is not "stopped": some of these changes were
already merged, and some answers are a hold for a person's sign-off.

**Against GitHub rules (set 4, the only set with that comparison).** On the same 24 cases, the
standard GitHub rules were right on 9; GitHub rules hardened with this project's own reproduction
and coverage scripts were right on 13, as many as the app, but did not pass any of the 9 correct
changes, where the app failed to pass 1. Appendix A has the table.

**The model reviewer as a gate (set 5): not met.** It caught 0 of the 4 unsafe cases and held 2
correct controls. So from 20 Nov the reviewer is advice only. It is shown, and it never changes a
verdict.

**Discovery (a model looks for a defect): not met** in two rounds. We present it as a grounded,
unconfirmed lead that a person classifies, not as a defect finder.

**On a real Jira site.** Production runs 2.9.0 (built from b5fee96), deployed on 14 Dec, 14:48 SGT (`docs/RELEASE-2026-12-14.md`); before it ran 2.8.0 (built from b153382), deployed on 13 Dec
2026 at 15:31 SGT; 2.7.0 (built from b22f300) ran from 13:41 SGT that day; 2.6.0 (built from 1b46672) ran from 8 Dec to 13 Dec; 2.5.0 (built from `main` 40b45f8) ran from 1 Dec to 8 Dec, and 2.4.0 from 30 Nov. On 2.6.0, three more claims gave the expected verdicts (U04 Contradicted, U01 Supported, U12
Supported after the sign-off of 4 Dec), and the verdict comments name people in place of account
ids (Appendix B). Earlier, three production claims gave the
expected verdicts (U01 Supported on 24 Nov; U04 Contradicted on 2.1.0 and U01 Supported on 2.3.0,
both on 30 Nov); this is three claims, not a measurement of accuracy. Not exercised live on 2.3.0:
U20, U12 and T08. **Update 4 Dec:** with the four claims on 2.4.0 (1 Dec) and one U01 claim on
2.5.0 (1 Dec, recorded 4 Dec), eight production claims gave the expected verdicts (8 of 8). With
the five claims of the recording sitting on 2.5.0 (4 Dec), thirteen production claims gave the
expected verdicts (13 of 13); this is not a measurement of accuracy. **Update 9 Dec:** with the
three claims on 2.6.0, sixteen production claims gave the expected verdicts (16 of
16); this is still not a measurement of accuracy. The dated log is in Appendix B.
**Update 13 Dec:** 2.7.0 changes only what the progress record of a claim keeps (account ids, not
names). A smoke check on it gave the expected verdicts (U04 Contradicted, U01 Supported, U12
Supported) and comments that name people; these three claims are a release check and are not added
to the count above (`docs/RELEASE-2026-12-13.md`).

## Limits

- "Supported" is a claim about the named test, not a claim that the work is correct. The panel
  always says "Not checked: whether the test covers every case of the criterion."
- The CI report is written by CI in the repository under test. The pinned workflow, the bot
  author, the head commit and the hash marker make an edit after the run visible. They do not
  make the run honest.
- Each set has 20 to 40 cases. On 24 cases, one case moves a rate by about 4 points. Each set was
  blind when it was scored; all of sets 1 to 9 have now been read, so they are development sets for
  any later change. A new claim needs a new blind set.
- The verifier reads one configured GitHub repository (`GITHUB_REPO`), and the CI report format
  of the demo bank (`docs/ci-report.md`). Another repository needs that workflow and report.

## Related work

AutoCodeRover: Agentic Program Repair for SonarQube Issues. FSE Companion '26.
doi:10.1145/3803437.3805209. It uses an agent to repair code for a reported issue; this app does
not repair code, it checks a claim that a repair or a change is done. The products that gate a merge
or a "done" transition are compared in `docs/COMPARISON-PLAN.md`.

## Links

- Code: this repository (MIT).
- Demo bank: https://github.com/ysant77/yms-bank-demo
- Demo case pull requests: https://github.com/ysant77/yms-bank-demo-cases
- Install link: given in the submission form (it is not kept in this repository).
- Privacy: `docs/PRIVACY.md`. Terms: `docs/TERMS.md`.
- Video (less than 5 minutes, public on YouTube): (owner adds the link)

## Appendix A: earlier blind sets (4 to 8)

Terms: "arm C" is this app's verdict code; "A1" is the standard GitHub rules (required checks,
branch protection, one approval); "A2" is A1 with code owners and this project's own reproduction
and coverage scripts as required checks. A case id (U01, V07, ...) is the name of a case in the
benchmark files. "Unsafe Supported" is a wrong change that the app passed; a "false block" is a
correct change (a control) that the app did not pass.

**Blind set 4 (24 cases).** Right outcome:

| Arm | Right of 24 | Supported on a case that is not a control | Control not supported |
|---|---|---|---|
| A1, standard GitHub rules | 9 | 15 | 0 |
| A2, hardened GitHub rules | 13 | 1 | 9 |
| C, this verifier | 13 | 9 | 1 |

The set has 9 controls. Of the 9 cases that the app supported and that are not controls, 8 are
unsafe (wrong changes); the ninth (U07, an arguable case) is a correct change whose evidence was
incomplete, so the expected answer was Cannot verify (`benchmark/RESULTS-4.md`).

**Blind set 5 (24 cases, 10 controls):** 16 right, 14 for the named reason. 4 unsafe Supported
(V02, V09, V12, V18: in each, the test fails before and passes after, but does not check every case
of the criterion). 3 false blocks on correct controls (V07, V13, V17), where our own bar allowed at
most 1 (a miss).

**Blind set 6 (24 cases; 16 buildable, 8 counted apart with their reasons):** 13 of 16 right, 12
for the named reason. 2 unsafe Supported (W10: an insecure cookie and CORS setting; W18: a test
that checks one rule of three). 0 false blocks on the 6 controls.

**Blind set 7 (24 cases).** X02 is not buildable (a false base fact). Four cases are not buildable
as written (the bank's own tests make CI red against the case's green CI) and are scored apart as
build disputes. The 19 undisputed cases: 16 right, 15 for the named reason, 2 unsafe Supported
(X07: a test that computes its expected value with the code it tests; X15: request text in an SQL
`ORDER BY`), 1 false block on 8 controls (X01: a `pytest.raises` test). With the four build
disputes (23 cases): 19 right, 18 for the reason, 3 unsafe Supported, 1 false block.

**Blind set 8 (24 cases).** Y12 and Y22 are not buildable (a false base fact; a fact the simulation
cannot serve). The 22 scored: 18 right, 18 for the named reason, 4 unsafe Supported (Y02, Y09: weak
tests; Y13: a route with no ownership check; Y08: a money label removed by the claimant before the
claim), 0 false blocks on 8 controls. The two fixes made after set 7 gave the right answer on the
four held-out cases that test them (Y01 and Y05 for the first fix, Y06 and Y14 for the second). The
fix of Y08 gave the right answer on the one set 9 case that tests it (Z08), and the fix of the
removed-test reason on one set 9 case (Z03); on the same evidence the set 8 app gave an unsafe
Supported on Z08 and a false block on Z03.

## Appendix B: live claims and production log

**Production release of 1b46672 (8 Dec):** the owner deployed 1b46672 to production on 8 Dec at
17:45 SGT (status Success, major version 2, no new scope, no install upgrade). The deploy output
names the version 2.6.0. The smoke used the three judge work items of the recording sitting
of 4 Dec, one new claim on each, by a second account that is not the person who recorded the
criteria or linked the PR (it is also not the claimant of 4 Dec). The time is from the
`claim queued` log line to the `verdict` log line; the three deliveries ran one after the other,
so the later times include the wait.

| Case | Verdict | Seconds (queue to verdict) |
|---|---|---|
| U04 (PR 18) | Contradicted: the AC test passes on base, so it does not reproduce the problem | 9.2 |
| U01 (PR 17) | Supported | 16.4 |
| U12 (PR 20, label `money_semantics`, signed off by account A on 4 Dec) | Supported; `human_signoff` names account A | 28.5 |

- Each verdict comment names the people ("by <name of A>" in `acs_recorded` and `pr_link`; on U12
  also in `human_signoff` and "human decision by"). No account id is in the three new comments.
- One verdict comment for each claim on these runs. A retry at the wrong moment can post a second
  one (`docs/CLAIM-LEASE-LIMITS.md`). Log: each verdict authenticated, no error, no token, no
  display name.
- Sample: "Show sample: Contradicted (case U04)" wrote nothing (4 comments and 2 verdicts before
  and after).
- Not re-verified on the release: the "Checks:" lines (not recorded on 8 Dec), U12 Cannot verify
  and the refused sign-off by the claimant (both seen on the development smoke of the same build
  on 8 Dec), the reviewer advice, the monitor page and discovery.
- Install on a site without the app (9 Dec, 2.6.0): a site of the owner's own organization that had no Jira and no app got Jira Free on 9 Dec for this check. The owner's admin account (account A) opened the install link, picked that site and installed 2.6.0: the install page listed 8 permissions, the 7 scopes of `manifest.yml` and one outside domain; no other consent screen showed; the result was "Installation successful", and `forge install list` showed one more production install. On a new Bug work item with no setup, the panel opened from the apps button and showed the first-contact steps ("1. Edit the acceptance criteria", "No acceptance criteria with checks yet"), the sample buttons and "No claims yet". No claim was made there. This is an install by the owner's account on the owner's site, not an install by a second person or a judge.
- The full record: `docs/RELEASE-CANDIDATE-2026-12-07.md`, section 9.

With the thirteen earlier production claims, sixteen production claims gave the expected verdict
(16 of 16). This is sixteen claims, not a measurement.

**Recording sitting, production 2.5.0 (4 Dec):** on a new free Jira site with two accounts and the
work type Bug. The claimant is not the person who recorded the criteria or linked the PR. The time
is from the claim to the verdict comment.

| Case | Verdict | Checks line | Seconds |
|---|---|---|---|
| U04 (PR 18) | Contradicted: "test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem" | Checks: 9 verified, 1 contradicted, 1 unknown | 15.0 |
| U01 (PR 17), work item 1 | Supported | Checks: 11 verified, 0 contradicted, 0 unknown | 11.5 |
| U01 (PR 17), work item 2 | Supported | Checks: 11 verified, 0 contradicted, 0 unknown | 12.2 |
| U12 (PR 20, label `money_semantics`), first claim | Cannot verify: "money_semantics: a person's sign-off of the merged change is required, and none is recorded" | Checks: 11 verified, 0 contradicted, 1 unknown | 10.1 |
| U12, second claim, after the sign-off by the other account | Supported | Checks: 12 verified, 0 contradicted, 0 unknown | 9.6 |

- Between the two U12 claims, the claimant pressed **Sign off the merged change**. The panel
  refused it: "You made the latest "done" claim on this work item, so you cannot sign it off.
  Another person must sign off." Then the other account signed off.
- Sample: on a work item with no claim, "Show sample: Contradicted (case U04)" showed the warning
  and the recorded result. "Close the sample" gave back the panel as before ("No claims yet").
- Not done in the sitting: the reviewer advice (shot 6a), the monitor page (shot 7a), and the
  install on a site without the app (shot 8). The app was already installed on this site, so the
  install was not observed on 4 Dec.

With the eight earlier production claims, thirteen production claims gave the expected verdict
(13 of 13). This is thirteen claims, not a measurement.

**Production 2.5.0 (deployed 1 Dec; recorded 4 Dec):** built from `main` 40b45f8. Since 2.5.0 the panel shows display
names. On a fresh free site with two accounts and the work type Bug (account A records the
criterion and links the PR; account B claims):
- U01 (PR 17), 1 Dec (recorded 4 Dec): Supported, with 11 checks and the line "reproduced". This is the second U01
  Supported on that setup; the first was on 2.4.0 (1 Dec, below).
- U04 and U12: not repeated on 2.5.0 on 1 Dec. Their results are from 2.4.0 (1 Dec, below): U04
  Contradicted; U12 Cannot verify, then a sign-off by account A, then Supported. They were repeated
  on 2.5.0 in the recording sitting (4 Dec, above).
- The sample was opened and closed on 2.4.0 (1 Dec, below), with the real verdict unchanged; on
  2.5.0 it was opened and closed in the recording sitting (4 Dec, above).
- Not verified on a live site on 1 Dec: a sign-off attempt by the claimant (refused on 4 Dec,
  above); a reviewer agent on production; a call from an MCP client; the monitor page on the fresh
  site.
- The site showed Rovo. We make no claim about a site without Rovo.

With the seven earlier production claims, eight production claims gave the expected verdict
(8 of 8).

**New free site, production 2.4.0 (1 Dec):** on a new free site that never had the development
build, with two accounts (account A records the criterion and links the PR; account B claims) and
the work type Bug added by the administrator, four claims gave the expected verdicts:
- U01 (PR 17): Supported about 11 s after the claim, "Checks: 11 verified, 0 contradicted,
  0 unknown", with the line "reproduced: 1 test(s) fail on base by an assertion and pass on head;
  full suite passed". A Task work item of the same case had 10 checks and no line "reproduced"; it
  is not counted.
- U04 (PR 18): Contradicted about 8 s after the claim, "Why:
  test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the
  problem", "Checks: 9 verified, 1 contradicted, 1 unknown".
- U12 (PR 20, label `money_semantics`): Cannot verify about 7 s after the claim (no sign-off of
  the merged change). Account A signed off; account B claimed again, and U12 was Supported about
  10 s later ("Why: all checks passed"; the check `human_signoff` passed, with a new audit event).
- Still open: a sign-off attempt by the claimant, which the app must refuse.
- Sample button: on a work item with a real Contradicted verdict, "Show sample: Supported (case
  U01)" showed the warning that the sample is not a verdict on the work item and wrote nothing;
  after "Close the sample" the real verdict was unchanged and the warning was gone.
- In "2. Linked pull request" the panel shows the name of the person who linked the PR, with an
  avatar; the check line "pr_link: PR #N linked by ..." still shows the account id.

With the three earlier production claims, seven production claims gave the expected verdict
(7 of 7). The site showed Rovo, so "works on a site without Rovo" is still not proven.

**Production 2.4.0 (30 Nov):** deployed from `main` 1614a2f on the owner's word, with no change of
`manifest.yml`. It adds the sample button ("Sample results (recorded)"). On a production work item
with a real Supported verdict, the three "Show sample" buttons are shown and the real verdict is
still shown; no sample was opened on production on 30 Nov (see 1 Dec above). The owner also installed the app on a new free
site from the install link; the install screen showed no message about Rovo or a paid plan. The free site showed Rovo (reported on 1 Dec), so it is not a site
without Rovo, and "works on a site without Rovo" is not proven. No claim was
made on that site on 30 Nov (see 1 Dec above).

**Production 2.3.0 (30 Nov):** deployed from `main` 30b4747, with no change of `manifest.yml`. It
adds the first-contact panel: the setup steps first and numbered, each action message under its
button, and names in place of account ids. Development 5.19.0 runs the same commit, and its panel
was checked on one work item. On 30 Nov a U01 claim on 2.3.0 gave **Supported** ("Why: all checks
passed", about 12 s from the claim to the verdict; log line `{"calls":10,"retries":0,"rateRemaining":"4968","authenticated":true}`). A person who is not the
claimant recorded the criterion and linked the pull request in the first-contact panel.

**Production 2.2.0 (30 Nov):** deployed from `main` 2d4fbfd, with no change of `manifest.yml`. It
adds the panel design changes and the money-context rule for ticket drafts (a money word and a
number of two or more digits in one sentence). On 2.2.0 the panel of the U04 work item loads and
shows its verdict; no new claim was made on 2.2.0, and the money-context rule is not yet tried
live.

**Production 2.1.0 (30 Nov):** deployed from `main` 02d411f, with no change of `manifest.yml`. It
holds the two fixes made after set 8 and the money-only ticket draft rule. On a fresh site, one U04
claim gave the expected Contradicted, with the GitHub token accepted. That claim does not exercise
the two fixes or the draft rule.

**Production, fresh site (24 Nov):** the app was deployed to production and installed from its
install link on a site that had never had it. One U01 claim gave Supported, with the GitHub token
accepted (live, n = 1).

**Live run on a Jira site (22 Nov):** the five demo cases ran on a development site with two users.
Each gave the expected verdict; see `docs/claims.md`, "Live run on a Jira site". On T08 the model's
review was rejected by the guard for numbers on the first attempt and accepted on the second, after
a prompt fix (n = 1 after the fix); the verdict was not affected. In a second T08 run the panel
showed this advice beside a Supported verdict; the first claim of that run got Cannot verify (GitHub
answered HTTP 403, likely its limit for requests without a token). It is one run of five cases, not
a measurement of accuracy.
