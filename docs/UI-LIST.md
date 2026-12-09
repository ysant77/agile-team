# UI list (24 Nov 2026; versions updated 30 Nov)

Every screen that a person sees and where it is. Every section below is on development 5.22.0 (with PR 147) and on
production 2.4.0 (`main` 1614a2f), deployed on 30 Nov, except where a row says otherwise. **Update
4 Dec:** production runs 2.5.0, built from `main` 40b45f8; since 2.5.0 the panel shows display
names. **Update 9 Dec:** production runs the 8 Dec production release (1b46672), deployed on 8 Dec; its panel shows the same texts, plus two refusal texts for a save of the criteria
("The criteria of this work item changed after you loaded them. ..." and "Another change to the
criteria of this work item is being saved now. ..."). The rows below were checked on 2.4.0; a row that says "production 2.4.0" is the dated record. The column
"Version" gives the first development version that showed the section.

## Jira issue panel (`aat-issue-panel`, `src/frontend/panel.jsx`)

| Section | What it shows and does | Version |
|---|---|---|
| Acceptance criteria | The ACs of the stored ticket spec, with the check of each | 5.14.0 |
| Edit the acceptance criteria | A person types AC lines; the app writes the spec as the user and records the ACs (audit event) | 5.14.0 |
| Linked pull request | The latest PR link, who made it and its audit sequence; a field to link a PR with a reason. A claim counts it only when the claimant did not make it | 5.14.0 |
| Approval | Approve the requirement with a reason; "Record these ACs" | 5.14.0 |
| Verdict | The newest verdict: lozenge, "Why", evidence scope, evidence levels, what was proved, what failed, what was not checked, "Never checked by the code checks", human decision, and "Advice from a model, not counted" | 5.14.0 |
| Sign-off of the merged change | For a high-stake ticket: the merged commit of the latest done claim and a sign-off with a reason; the claimant is refused | 5.14.0 |
| Approve an old test change | Approve the removal or change of one old test, with a reason | 5.14.0 |
| Reviews (not verified) | The reviewer agent's stored reviews, marked "review, not verified"; adopt a proposed check with a reason | 5.14.0 |
| Verdicts | The last 10 verdicts with time and reason | 5.14.0 |
| Sample results (recorded) | Buttons that show a recorded result of a real run on the demo cases (U01 Supported, U04 Contradicted, U12 Cannot verify), with a banner above and below: "It is not a verdict on this work item". Display only: it writes nothing, and the work item's own verdict stays above it. "Close the sample" returns to the real state. Made by `scripts/sample-cases.mjs` from `fixtures/judge-live/` | development 5.20.0 (30 Nov, PR 141; panel checked: three buttons, banner above and end line below, close returns, own verdict stays above); production 2.4.0 (30 Nov; the three buttons seen beside a real Supported verdict, which stays shown; no sample opened on production) |
| Verdict reasons with a person | The lines of acs_recorded, pr_link and human_signoff show the check line without the account id, and under it "Recorded by", "Linked by" or "Signed off by" with the person's name and picture (UI Kit `User`). Display only: the stored verdict line and the verdict comment keep the account id (`src/frontend/person-line.js`) | development 5.21.0 (30 Nov; names in three narrow columns); the two-row layout on development 5.22.0 (30 Nov, PR 147; checked in the panel); not on production 2.4.0 |
| Discovery finding | Show a stored finding by its id (investigator, or a person who can browse a linked work item) | 5.14.0 |
| Drafts waiting for you | The viewer's stored ticket drafts that state an amount of money, a number in a money context, a currency or a money label, beside the request; Create and Reject | 5.15.0 (the money rules: 2.2.0 and 5.18.0) |

## Design changes of 30 Nov (on development since 5.18.0, `main` 9ee9eb1; on production since 2.2.0, `main` 2d4fbfd)

Presentation only: no verdict, check, scorer or manifest change. Tests: `test/panel-design.test.js`.

| Section | Before | After |
|---|---|---|
| Verdict | "Human decision" at the end, after the lists and the meaning of "supported" | "Human decision" directly under "Why", so the next step is visible without a scroll |
| Verdict, "What was proved", "What failed", "What was not checked" | lines in the stored order of the checks: sub-tasks and blockers first | the AC test lines first, then the reproduction, sign-off, merge, coverage, old tests, report source, AC record, PR link and code scanning; sub-tasks, blockers and the evidence record last. The texts do not change; the coverage line stays the last line of "What was not checked" |
| Verdict, no verdict yet | "No verdict yet. Comment "claim: fixed" or "claim: done" to verify." | the three steps before a claim: the ACs ("Edit the acceptance criteria", "Save and record"), a PR link by a person who is not the claimant, then the claim comment |
| A claim that was not checked | one warning line above the verdict; the older verdict below looks like the answer to the last claim | a warning section with the heading "Not checked", the line, and "The verdict below is from an earlier claim." when an older verdict exists |
| Drafts waiting for you | an error of Create or Reject is hidden when no draft is left | the section and its error stay visible; with no draft and no error the section is not shown |

## First-contact changes (review of 30 Nov; on development since 5.19.0 and on production since 2.3.0, `main` 30b4747)

Presentation only: no verdict, check, stored verdict line, scorer or manifest change. Tests:
`test/panel-first-contact.test.js`. Code: `src/frontend/setup-section.js`.

| Item | Before | After |
|---|---|---|
| Order with no verdict | the empty verdict, then the ACs, the PR link, the approval, the old-test approval, the reviews, the verdicts, the drafts, the discovery finding | the setup steps first, numbered "1. Edit the acceptance criteria", "2. Linked pull request", "3. Claim"; then sign-off, verdicts, drafts, reviews; approval, old-test approval and discovery last. With a verdict, the verdict comes first and the same order follows |
| First hint | "No claims yet. Comment "claim: fixed" or "claim: done" to verify." | "No claims yet. Comment "claim: done" to verify." (and no `claim: fixed` in the empty verdict text) |
| Action messages | one message box in the middle of the panel for every button | each message under the button that made it |
| "linked by", "Signed off by" | the account id as text | the person's name and picture (UI Kit `User` component; it takes the account id; no new scope, the app already has `read:jira-user`); the stored records keep the account id |
| Help line | none for the three record buttons | one line under step 1 that tells "Save and record" from "Record these ACs" and "Approve requirement" |
| AC box | empty | an example line as the placeholder |
| Cannot verify advice | "Supply the missing evidence (see "Not checked"), or a person signs off ..." | names "What was not checked" and "Sign-off of the merged change" |

## Monitor page (`aat-monitor`, `src/frontend/monitor.jsx`)

| Section | What it shows | Version |
|---|---|---|
| Audit chain | The chain check (hash links) and its length; the events the viewer may browse | 5.14.0 |
| Runs (tickets with claims) | Each ticket with claims and its latest verdict | 5.14.0 |
| Human decisions on arbitration cases | Decisions of the lead agent's cases that a person made | 5.14.0 |
| Assignment posterior per twin and skill | The assignment figures of the lead agent | 5.14.0 |

## Jira comments

- A verdict comment on the work item after each claim: the answer, the reason, the audit sequence
  and the evidence hash. Version 5.14.0.

## Rovo agents and actions (`manifest.yml`)

| Agent | What a person does with it | Writes |
|---|---|---|
| PM agent | Lints a requirement and drafts a checkable ticket (`create-ticket`); investigates a symptom (discovery actions) and records an unconfirmed finding | a work item, or a stored draft for a draft with an amount of money, a currency or a money label; a finding |
| Lead agent | Opens an arbitration case and records an opinion; reads verdicts | case and opinion records |
| Reviewer agent | Reads a PR diff and records a review, shown as advice | a review record |

## Not a screen

- The benchmark, the scorer and the repair harness have no UI in the app. Their results are in
  `benchmark/` and `bakeoff/repair/`.
