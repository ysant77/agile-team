# Bonus prizes: facts for the owner's decision (30 Nov 2026)

The owner decides which bonus prizes the entry selects. This note gives the facts and two draft
write-ups.

**Decision (owner, 30 Nov 2026).** The owner's words: "if it helps us improve project - yes then
approved". As read by the lead and told to the owner: the entry selects **Best Agents** with the
write-up below; **Best app with Atlassian MCP** is selected only after one call from an MCP client is
seen on a live site; neither write-up says more than `docs/CLAIM-REGISTER.md`. The checks at the end
of this note stay open (who does each: `docs/OWNER-HELD-STEPS.md`, "Bonus prizes").

## What the rules say (official rules, read by the owner on 30 Nov 2026)

- The bonus prizes are defined by modules, not by how good an agent is.
  - **Best Agents:** an app that includes the `rovo:agent` module, the `rovo:agentConnector` module,
    or reusable `rovo:skill` and `rovo:action` modules that other agents can invoke.
  - **Best app with Atlassian MCP:** an app that exposes tools through the Atlassian MCP server with
    the `rovo:mcp` module.
  - **Best Marketplace app:** an app that is published or submitted for listing. This app is not
    published or submitted, so it is not eligible today.
- One entry can win one grand prize and one bonus prize. The entry selects its bonus prizes and
  gives a write-up for each.

## Facts that apply to both

- **Named checks and evidence give the verdict.** No agent and no model decides Supported, Contradicted or Cannot
  verify (`docs/CLAIM-REGISTER.md`, row 1). The agents give advice only.
- **What did not meet its bar.** The model reviewer as a gate on set 5 caught 0 of the 4 unsafe
  cases that the code checks had passed, so it is advice only (row 9, not met; a result on four
  cases). The discovery agent gives an unconfirmed lead that a person
  classifies; it is not a defect finder (row 10, not met).
- **Rovo.** The agents run on Rovo; the app's own code calls no model (`docs/PRIVACY.md`). The
  verdict path (the comment trigger, the panel, the checks) does not use Rovo: without the reviewer
  agent, the verdict is the same and the advice section is absent (`docs/JUDGE-PATH.md`). **Not
  verified:** that the panel and the trigger work on a site that has no Rovo. No record says
  whether Rovo was on the fresh sites of the production claims.
- **Production.** Production runs 2.4.0 (`main` 1614a2f, 30 Nov; `manifest.yml` unchanged since
  2.3.0). The manifest has all the modules below, so they are installed with production 2.4.0.
  **Update 4 Dec:** production runs 2.5.0, built from `main` 40b45f8. Still not verified on
  production: a reviewer agent and a call from an MCP client. **Update 9 Dec:** production runs the 8 Dec production release (1b46672), deployed on 8 Dec
  (`manifest.yml` unchanged, so the same modules). The same two items are still not verified.
- **A site without Rovo.** The owner installed the app on a new free site on 30 Nov; the install
  screen showed no message about Rovo or a paid plan. The free site showed Rovo (reported on 1 Dec), so it is not a site
without Rovo, and "works on a site without Rovo" is not proven. No claim was made there.

## Best Agents

### The modules that make the app eligible (`manifest.yml`)

| Module type | Keys |
|---|---|
| `rovo:agent` | `pm-agent` (Agile PM), `lead-agent` (Agile Team Lead), `reviewer-agent` (Agile Code Reviewer) |
| `rovo:action` (13) | `lint-requirement`, `create-ticket`, `read-github-commit`, `start-investigation`, `list-repo-files`, `read-repo-file`, `read-ci-results`, `record-finding`, `open-case`, `record-opinion`, `get-verdicts`, `get-pr-diff`, `record-review` |
| `rovo:skill` (3) | `write-checkable-ticket` (uses `lint-requirement`), `explain-verdicts` (uses `get-verdicts`), `review-pull-request` (uses `get-pr-diff`, `record-review`) |

`rovo:agentConnector` is not used.

### What each does on production 2.4.0, and what was verified live

| Module | What it does | Verified live | Never verified live |
|---|---|---|---|
| `pm-agent` | Drafts a ticket with checkable acceptance criteria and story points, after the user confirms; a draft that states money waits for the person who asked (row 17). With the discovery actions, it investigates a symptom and records an unconfirmed finding. | 13 Nov 2026: one `lint-requirement` answer in Rovo chat, kept as a test fixture (`test/fixtures-style/live-2026-11-13.json`, `live-pm-1`). The answer invented numbers; the prompt rule against invented numbers was added after it. Environment not recorded. | `create-ticket` from chat; the money-context draft rule (rows 17; `docs/OWNER-HELD-STEPS.md`); the discovery actions with Rovo (`docs/DISCOVERY.md`: "Live runs with Rovo ... wait for the owner"). The discovery variables are not confirmed on production. |
| `lead-agent` | Explains verdicts; opens a case when two or three pull requests compete for one ticket, and records an opinion that a person reviews. It never changes a ticket and never decides. | 13 Nov 2026: one `get-verdicts` answer in Rovo chat, kept as a test fixture (`live-lead-1`). Environment not recorded. | `open-case` and `record-opinion` (no live record). |
| `reviewer-agent` | Reads the patch hunks of a pull request with the criteria and records review advice; the panel shows it as "Advice from a model, not counted". | 22 Nov 2026, development: attempt 1 (5.1.0) rejected by the number guard; attempt 2 (5.3.0, after a prompt fix) accepted; in a third run (5.6.0) the advice was shown beside a Supported verdict, once (n = 1). | Any run on production (2.1.0 to 2.4.0). |
| `rovo:action` (13) | The actions above; the state-changing ones check that the caller can see the work item and are audited. | Only through the agent runs above. | **Not verified:** that an agent other than our three can invoke them. |
| `rovo:skill` (3) | Instructions that tie an agent to the actions above. | No record that names a skill. | **Not verified:** that a skill was used in any live run, or by another agent. |

### Draft write-up (at most 120 words)

> Three Rovo agents work around a verdict that named checks give. The Agile PM drafts a ticket with
> checkable criteria; a draft that states money waits for the person who asked. The Agile Code
> Reviewer gives advice that is shown and not counted. The Agile Team Lead gives an opinion on
> competing pull requests; a person decides. Thirteen `rovo:action` and three `rovo:skill` modules
> are declared for reuse by other agents; that reuse is not verified. What did not meet its bar:
> as a gate on four unsafe cases, the model reviewer caught none, so it is advice only; the discovery
> agent is not a defect finder. Live, the reviewer's advice was shown beside a verdict once, on
> development.

## Best app with Atlassian MCP

### The module that makes the app eligible (`manifest.yml`)

| Module type | Key | Tools |
|---|---|---|
| `rovo:mcp` | `agile-team-mcp` (name "Agile Team Verifier") | `lint-requirement`, `get-verdicts`, `read-github-commit` |

All three tools only read (`actionVerb: GET`; `docs/SYSTEM-SCENARIOS.md`, scenario 24). None writes
to Jira or changes a verdict.

### What each does on production 2.4.0, and what was verified live

| Tool | What it does | Verified live | Never verified live |
|---|---|---|---|
| `lint-requirement` | Says whether a requirement is checkable and what to fix. | Only through the PM agent (13 Nov, above). | A call from an MCP client. |
| `get-verdicts` | Returns the verdicts of a work item that code decided, with their reasons. | Only through the lead agent (13 Nov, above). | A call from an MCP client. |
| `read-github-commit` | Reads the latest commit of a public GitHub repository. | No live record. | A call from an MCP client. |

**Not verified:** no call from an MCP client was made on a live site. We do not know which MCP
clients a judge's site connects, or whether the site needs Rovo for it.

### Draft write-up (at most 120 words)

> The app exposes three read-only tools through the Atlassian MCP server (`rovo:mcp`,
> `agile-team-mcp`). `get-verdicts` returns the verdicts of a work item, each decided by code with
> its reasons; `lint-requirement` says whether a requirement is checkable; `read-github-commit`
> reads the latest commit of a public repository. An MCP client can ask whether a claim of "done"
> on a work item is Supported, and why. The tools only read: none writes to Jira or changes a
> verdict. Not verified: no call from an MCP client was made on a live site.

## Checks that would change "not verified" (open on 30 Nov; who does each: `docs/OWNER-HELD-STEPS.md`)

1. On production, ask the Agile Code Reviewer for a review of pull request 21 before a T08 claim,
   and see the advice beside the verdict.
2. On production, ask the Agile PM for a ticket with "refuse a transfer above 10000 EUR" and see
   the draft wait (`docs/OWNER-HELD-STEPS.md`, the "Drafts waiting for you" check).
3. From an MCP client connected to the site, call `get-verdicts` for a work item with a verdict.
4. Install on a site without Rovo, make one claim, and see the verdict.

Each result goes into `docs/CLAIM-REGISTER.md` before a write-up says it.
