# Steps held for the owner: a judge on a fresh site (23 Nov 2026; state updated 24 Nov)

**State on 30 Nov 2026.** Every step of the fresh-site route is done: production runs 2.4.0
(`main` 1614a2f), the install link is in the submission form, and three production claims gave
the expected verdicts (3 of 3). **Update 1 Dec:** seven production claims gave the expected verdicts
(7 of 7: Supported, Contradicted, Supported, Supported, Contradicted, Cannot verify, Supported); 4 of
them are on a new free site that never had the development build (U01, U04, U12 twice, type Bug);
a sign-off attempt by the claimant there is still open (`docs/JUDGE-PATH.md`). **Update 4 Dec:**
production runs **2.5.0**, built from `main` 40b45f8; since 2.5.0 the panel shows display names. On
a fresh free site (two accounts, type Bug) U01 was Supported on 2.5.0 on 1 Dec (recorded 4 Dec) with 11 checks and the line
"reproduced", so eight production claims gave the expected verdicts (8 of 8). In the recording
sitting on 2.5.0 (4 Dec) five more claims gave the expected verdicts (U04 Contradicted; U01
Supported twice; U12 Cannot verify, then Supported), so thirteen production claims gave the
expected verdicts (13 of 13), and the panel refused a sign-off by the claimant
(`docs/SUBMISSION.md`, Appendix B). **Update 14 Dec:** production runs 2.9.0 (built from b5fee96) since 14 Dec, 14:48 SGT (`docs/RELEASE-2026-12-14.md`). **Update 13 Dec:** production ran 2.8.0 (built from b153382) from 15:31 SGT, after
2.7.0 (built from b22f300) from 13:41 SGT, both deployed by the owner on 13 Dec; the smoke check is in `docs/RELEASE-2026-12-13.md` and is not added to
the count below. **Update 9 Dec:** production ran 2.6.0 (built from 1b46672), deployed on 8 Dec
(the owner ran the deploy). On it three more claims gave the expected verdicts (U04 Contradicted;
U01 Supported; U12 Supported), so sixteen production claims gave the expected verdicts (16 of 16),
and the verdict comments name people in place of account ids. Still not verified on a live site: a reviewer agent on
production, a call from an MCP client, and the monitor page on the fresh site. The install was not
observed on 4 Dec: the app was already installed on the site of the sitting.
The text below is the dated record of the steps; lines such as
"not deployed" are true of their date only.

These steps finish the fresh-site route (`docs/JUDGE-PATH.md`, "A judge on a fresh site"). The
app side is in code (panel AC editor, panel PR link, base report per branch). Each step below
changes something outside the app's repository or the live app, so each one waits for the owner's
word for that step. The order matters: steps 1 and 2 make the evidence, steps 3 to 5 make the
app reachable for a judge.

Status on 23 Nov: the owner approved steps 1 and 2 (the cases workflow change and the five judge
branches) and the deploy of development. Steps 1 and 2 are done: the workflow change is cases
PR 16, and the judge PRs are cases PRs 17 to 21 (the table in `docs/JUDGE-PATH.md`). Each judge
branch has its report file. Step 3 is done on 23 Nov: the owner set `GITHUB_REPO` and
`GITHUB_TOKEN` on development and on production. Step 3a is done for development; the
discovery variables of production, the production deploy (step 4) and the install link (step 5)
are open.

Status on 24 Nov: the first judge claims were made on development with two accounts, 6 of 6
verdicts as expected, token authenticated (`docs/FIRST-JUDGE-CLAIM.md`, "The first live claims").
Still open: the discovery variables of production, the production deploy (step 4), the install
link (step 5) and a claim on a fresh site.

## State after 24 Nov, and what the owner does on return

Versions on development: 5.13.0 (520811a) for the live claims of 24 Nov; then 5.14.0 (aa62146),
5.15.0 (1d093ef), 5.16.0 (3862696) and **5.17.0 (`main` 4bb45fb, 24 Nov)**, each deployed
non-interactively with no change of `manifest.yml` against 520811a, so no new scope.

**Production version (dated line, 24 Nov 2026).** Production runs the version that the owner
deployed on 24 Nov at 12:45 UTC. That it was built from `main` e1bcb72 (after PR 107, the last
merge before that time) is an inference from the time of the deploy, not a proof; the owner can
confirm it. If so, production holds PR 103 (ticket drafts) and PR 106 (the panel line for a claim
that was not checked), and does **not** hold PR 117 (the high-stake mark kept with the AC record)
or PR 118 (a later test of another module is not read as removed). PR 108 is docs only. A
production deploy by the owner is needed to bring PR 117 and PR 118; the manifest has not changed
since 520811a, so no prompt is expected, and if one comes, stop and decide.

**Production version (dated line, 30 Nov 2026).** On the owner's word, the reviewer deployed
production on 30 Nov: version **2.1.0**, built from `main` 02d411f. `manifest.yml` did not change, and
the deploy returned 0. So production now holds PR 117 (the high-stake mark kept with the AC record),
PR 118 (a removed test is read only in the modules of the PR) and PR 126 (a ticket draft waits only
for an amount of money, a currency or a money label), in addition to the PRs before them. **Not yet
verified by a live claim** on production. The line of 24 Nov below is kept as the record of the
earlier version. (30 Nov, later: one live claim was made on 2.1.0; see the next paragraph.)

**Production live claim (30 Nov 2026).** On 2.1.0 (`main` 02d411f), on a fresh site: work item
JT-2, case U04, cases PR 18. Verdict **Contradicted**, as expected: "test_transfer_accepts_a_typed_account_number
passes on base, so it does not reproduce the problem" (9 verified, 1 contradicted, 1 unknown). Log:
10 calls, 0 retries, rate remaining 4906, `"authenticated":true`. Production live claims so far: 2 of
2 as expected (U01 on 24 Nov, U04 on 30 Nov). This claim does not exercise PR 117, PR 118 or PR 126.

**Production version (dated line, 30 Nov 2026, later).** On the owner's word, the reviewer deployed
production again: version **2.2.0**, built from `main` 2d4fbfd. `manifest.yml` did not change; 1114
tests passed with 0 failures, and the deploy returned 0. 2.2.0 adds the panel design changes (PR 129)
and the money-context rule for ticket drafts (PR 132). Check done: on the fresh site the panel of
JT-2 loads on 2.2.0, shows Contradicted, and "Human decision" is directly under "Why". **No new
claim was made on 2.2.0**, and the money-context draft rule is not yet exercised live. From this
deploy, the verdict logic and the ticket-draft rule are frozen.

**Official rules (read by the owner, 30 Nov 2026).** Submission deadline 22 Dec 2026, 12:00
Pacific Time; judging 5 Jan to 3 Feb 2027. The video is less than 5 minutes, shows the project
functioning, is public on YouTube, and has no third-party trademarks or copyrighted music without
permission. The project must install in a judge's test environment from the installation link
and function as the video and the text show; the entry gives all configuration steps. Bonus
prizes are defined by modules (Best Agents: `rovo:agent`, `rovo:agentConnector`, or reusable
`rovo:skill` and `rovo:action`; Best app with Atlassian MCP: `rovo:mcp`; Best Marketplace app:
published or submitted for listing). One entry can win one grand prize and one bonus prize; the
entry selects its bonus prizes with a write-up for each. **Decided on 30 Nov:** see "Bonus prizes" below.

**Production 2.9.0 (b5fee96; recorded 14 Dec 2026).** Production runs the build of `main`
b5fee96 since 14 Dec, 14:48 SGT; the record is `docs/RELEASE-2026-12-14.md`.

**Production 2.8.0 (b153382; recorded 14 Dec 2026).** Production ran the build of `main`
b153382 from 13 Dec, 15:31 SGT, to 14 Dec, 14:48 SGT; the record is `docs/RELEASE-2026-12-13.md`, section 4.

**Production 2.7.0 (b22f300; recorded 13 Dec 2026).** Production ran the build of `main`
b22f300 from 13 Dec, 13:41 SGT, to 15:31 SGT; the record is `docs/RELEASE-2026-12-13.md`.

**Production 2.6.0 (1b46672; recorded 9 Dec 2026).** Production ran the build of
`main` 1b46672 from 8 Dec, 17:45 SGT, to 13 Dec; the record is `docs/RELEASE-CANDIDATE-2026-12-07.md`,
section 9. The paragraph below is the state before it.

**Production 2.5.0 (deployed 1 Dec; recorded 4 Dec 2026).** Production ran **2.5.0** from 1 Dec to 8 Dec, built from `main` 40b45f8. Since
2.5.0 the panel shows display names. On a fresh free site with two accounts and the work type Bug
(account A records the criterion and links the PR; account B claims), U01 was Supported on 1 Dec (recorded 4 Dec) with 11
checks and the line "reproduced", as on 2.4.0. U04 (Contradicted on 2.4.0) and U12 (Cannot verify,
then a sign-off by account A, then Supported, on 2.4.0) were repeated on 2.5.0 in the recording
sitting of 4 Dec, and the panel refused a sign-off by the claimant there. Not verified: a reviewer
agent on production, a call from an MCP client, and the monitor page on the fresh site. The site showed Rovo; no claim is made about a
site without Rovo.

**Production 2.4.0 (30 Nov 2026).** On the owner's word ("go ahead with prod deploy of the sample
button"), the lead deployed production **2.4.0** from `main` 1614a2f; `manifest.yml` did not change.
On a production work item with a real Supported verdict, the three "Show sample" buttons are shown
and the real verdict is still shown. No sample was opened on production. The owner installed the app
on a new free site from the install link; the install screen showed no message about Rovo or a paid
plan. The free site showed Rovo (reported on 1 Dec), so it is not a site
without Rovo, and "works on a site without Rovo" is not proven. No claim was made on that site yet.

**Bonus prizes (owner decision, 30 Nov 2026).** The owner's words: "if it helps us improve project
- yes then approved". As read by the lead and told to the owner: the entry selects **Best Agents**
with the write-up of `docs/BONUS-PRIZES-2026-11-30.md`; **Best app with Atlassian MCP** is selected
only after one call from an MCP client is seen on a live site; neither write-up says more than the
claim register. The branch `docs/drop-best-agents-claim` stays unmerged. The four checks of the
note stay open:

| Check | Who | State |
|---|---|---|
| The Agile Code Reviewer reviews pull request 21 before a T08 claim, and the advice shows beside the verdict on production | the lead, as account A, in the lead's browser | open |
| The Agile PM drafts a ticket with "refuse a transfer above 10000 EUR", and the draft waits under "Drafts waiting for you" | the lead, as account A, in the lead's browser | open |
| An MCP client connected to the site calls `get-verdicts` for a work item with a verdict | the owner or the lead | open; Best app with Atlassian MCP waits for it |
| One claim on the new free site (the site has Rovo; a site without Rovo is a separate check) | waits for a second user on that site | open |

**Production live claim on 2.3.0 (30 Nov 2026).** Case U01, type Bug, pull request 17. A person who
is not the claimant recorded the criterion and linked the pull request in the 2.3.0 first-contact
panel; the claimant commented `claim: done`. Verdict **Supported**, "Why: all checks passed", about
12 s from the claim to the verdict. Log line: `{"calls":10,"retries":0,"rateRemaining":"4968","authenticated":true}`. Production live claims are now 3 of 3 as
expected (U01 on 24 Nov, U04 on 2.1.0, U01 on 2.3.0). Still not exercised live: the money-context
rule of the ticket draft, and cases U20, U12 and T08 on 2.3.0.

**Development and production (30 Nov 2026, latest).** Development was deployed: 5.19.0 from `main`
30b4747; the bundle built. On the U12 work item of the development site the panel renders: the
setup shows as steps 1 to 3 with the help line, "linked by" and "Signed off by" show the person's
name with an avatar, and the Verdicts list is right. On the owner's word, the reviewer then deployed
production: **2.3.0** from `main` 30b4747. `manifest.yml` did not change; 1122 tests passed with 0
failures, and the deploy returned 0. Open point (cosmetic, for later): at the panel width the name after
"linked by" and "Signed off by" wraps onto its own line.

**Development (30 Nov 2026).** Development was deployed: 5.18.0 from `main` 9ee9eb1, with the panel
design changes of PR 129 (`docs/UI-LIST.md`, "Design changes of 30 Nov"). The bundle built with no
error, so the build checked the JSX of the panel.

**Production (24 Nov, done by the owner).** Production was deployed on 24 Nov (12:45 UTC) by the owner, and distribution is set to sharing. A fresh-site install from the install link and one U01 claim gave **Supported** (live, n = 1): a work item on a new site, 11 checks verified. The production log has the verdict line with `"authenticated":true` and a rate limit of the 5,000 class (written by the queue consumer, about 9 s after the trigger's "claim queued" line). The install link is given in the submission form, not in this repository. Of the list below, the production deploy
(step 1), the install link (step 2), the fresh-site U01 claim (step 3) and the log read (step 4;
`retries` was 0) are done. Not confirmed here: the discovery variables of production. Open: step 5
("Drafts waiting for you"). Privacy and terms pages for the distribution form:
`docs/PRIVACY.md`, `docs/TERMS.md`.

What 5.14.0 to 5.16.0 added over the version of the live claims: the retry record in the log
(`"retried"`), the "pull request linked only by the claimant" rule (Cannot verify), the "push run
still running" reason, the DID NOT RAISE rule, the merge result that reads the AC tests, two more
lines under "Never checked by the code checks", and "Drafts waiting for you" in the panel (a
ticket draft with a number or money waits for the person who asked). 5.17.0 adds the panel line
for a claim that was not checked (a GitHub rate limit, PR 106), the high-stake mark kept with the
AC record (PR 117) and the removed-test reason that reads only the modules of the PR (PR 118).
PR 106 is also on production (if production is e1bcb72); PR 117 and PR 118 are on development only.
(30 Nov: superseded. Production 2.1.0 from 02d411f holds PR 106, PR 117, PR 118 and PR 126.)

On return, in this order (each step needs the owner's word; details in the sections below and in
`docs/FIRST-JUDGE-CLAIM.md`):

1. **Production deploy** (section 4): `forge deploy -e production` in a terminal, so any prompt is
   seen. The manifest has not changed since 520811a, so a scope prompt is not expected; if one
   comes, stop and decide. Before it, set the discovery variables of production (section 3a).
2. **Install link** (section 5), into `docs/SUBMISSION.md`.
3. **A fresh-site U01 claim**: install from the link on a site that has never had the app, type
   the ACs of U01 in the panel, link PR 17 with the second account, and claim `done` with the
   first. Expected: Supported (`docs/FIRST-JUDGE-CLAIM.md`, "On return").
4. **One claim to read the retry log**: after any claim, `forge logs -e <env> --limit 50`; read the
   `retries` and, if not 0, the new `"retried"` field (kind, status, path).
5. **A check of "Drafts waiting for you"**: ask the PM agent for a ticket whose text has a number
   (for example "refuse a transfer above 10000 EUR"). Expected: the agent says it is not created
   yet; the panel of any work item shows the draft beside the request; **Create** makes the work
   item once; the monitor page shows `ticket.drafted` and `ticket.draft_confirmed`.

## 1. The workflow change on the cases repository

Repository: `ysant77/yms-bank-demo-cases`. One pull request, merged on green CI. In words:

- `on.push.branches`: `[main]` becomes `[main, 'judge/**']`, so a merge into a judge branch runs
  the push job.
- The job `publish-main-report` runs for `refs/heads/main` (as now) and for `refs/heads/judge/*`.
  For `main` it writes `main.json` on the `ci-reports` branch, as now. For a judge branch it
  writes `reports/<branch with / as ->.json` (for example `reports/judge-U01.json`), the path
  the app reads for that base branch.
- The pull request job reads the base report of its base branch (the same path) for the base
  coverage total, instead of always `main.json`.

The exact diff goes to the reviewer with the plan; nothing is pushed before the reviewer's "go".

## 2. The five judge branches

For each case (U01, U04, U20, U12, T08), on the cases repository:

1. Make `judge/<case>` from the current `main` (its tree is the base `e0c82ae`):
   `git push origin origin/main:refs/heads/judge/<case>`
2. Open a pull request from the case's branch (`case/U01`, `case/U04`, `case/U20`, `case/U12`,
   `case/T08`) into `judge/<case>`, wait for green CI and the bot report, then merge it with a
   merge commit. The push run on the judge branch writes `reports/judge-<case>.json`.
3. Write the judge PR number into the table of `docs/JUDGE-PATH.md`.

Each judge branch then has exactly one merged case and the report of its merge commit, so a claim
on any of the five is checked against its own merge (a main report counts only for its own merge
commit). The `main` branch and the history of BANK-5 to BANK-9 do not change.

## 3. The environment for judges (done on 23 Nov)

Done on 23 Nov, with the owner's approval. On development and on production, `GITHUB_REPO` is
`ysant77/yms-bank-demo-cases` and `GITHUB_TOKEN` is set (encrypted). Development was deployed
from app `main` dbf5555 (5.11.0), from 0bc97a8 (5.12.0), and from 520811a (5.13.0). Production
was not deployed on that date (step 4; it was deployed on 24 Nov). The commands below are kept as
the record of the step.

The live app reads `GITHUB_REPO` and `GITHUB_TOKEN` of its environment. For a judge environment
(production is the usual choice), in a terminal in the app's folder:

```bash
forge variables set -e production GITHUB_REPO ysant77/yms-bank-demo-cases
```

```bash
forge variables set -e production --encrypt GITHUB_TOKEN
```

The second command asks for the value when it is left out. Type the read-only token there; do not
paste it into a chat, a file or a commit. Check with `forge variables list -e production` (the
token shows as encrypted, with no value).

## 3a. The discovery variables (done for development on 23 Nov; production open)

Discovery from symptoms starts no investigation until the environment names the repository and
the investigated branch. On 23 Nov the owner set both on development, and development was
deployed with them (5.13.0). Production has no discovery variable. The investigated
branch is `investigate/symptoms` of the cases repository (head `45a211d` on 23 Nov). In a
terminal, in the app's folder:

```bash
forge variables set -e development DISCOVERY_REPO ysant77/yms-bank-demo-cases
```

```bash
forge variables set -e development DISCOVERY_REF investigate/symptoms
```

Then deploy development one time, so that the values are used. Discovery sends `GITHUB_TOKEN`
when it is set, so it needs no token of its own. The panel section "Discovery finding" shows a
recorded finding by its id (`docs/DISCOVERY.md`). For a judge environment, set the same two
variables with `-e production` before step 4.

## 4. The deploy

```bash
forge deploy -e production
```

Run it in a terminal, not with `--non-interactive`, so any prompt about scopes or permissions is
shown to the person who approves. If it asks for an install upgrade or shows a scope change, stop
and decide before going on.

## 5. The install link

In the developer console (developer.atlassian.com, **Developer console** → the app
**agile-team** → **Distribution**):

1. Under **Distribution controls**, press **Edit**, set **Sharing** to enabled, fill in the
   requested fields (vendor, privacy and security answers), and press **Save changes**.
2. Copy the **Installation link** for the production environment.
3. Put the link in the Devpost entry (`docs/SUBMISSION.md`, "Install link").

The menu names above are from the console's documentation; they were not checked in a browser.

Not checked: whether a judge's site needs a paid plan for the install, and whether Rovo (for the
T08 advice) is on the judge's site.
