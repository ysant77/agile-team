# Optional items: feasibility (30 Nov 2026)

The owner asked: "can we do all the optional stuff?" This note covers the items that we left out on
purpose, and the smaller items of the independent review's list "after the freeze". **Nothing in
this note is built.** The owner decides from it. The freeze date is 9 Dec 2026.

Facts that apply to all items:

- Verdict logic (`decide()`, `src/verifier/`), the draft rule, the stored verdict lines and
  `manifest.yml` are frozen (lead, 30 Nov). An item that changes one of them breaks the freeze.
- The figures of blind sets 6 to 9 (`docs/CLAIM-REGISTER.md`, rows 20, 22 and 24) are valid only for
  the verdict logic that was measured. A change to a check or to the evidence that a check reads
  needs a new blind set before we state a figure for it.
- Forge sets an environment variable (`GITHUB_REPO`, `GITHUB_TOKEN`) for each environment, not for
  each site. All sites that install production read the same repository with the same token.
- A change to the scopes or to the egress list in `manifest.yml` makes a major version: each
  installed site must consent again. **To confirm before a build:** whether a new module with no
  new scope and no new egress also needs consent. Our reading of the Forge versions page is that it
  does not, but we did not test it.
- Estimates are for one person who knows this code, and include the tests and the documents, not a
  live check on a site.

## (a) A per-site setting for the repository and the token

| Field | Answer |
|---|---|
| What a judge gains | Little. A judge uses the demo cases repository, which production already reads. The gain is for a real team: it can point the app at its own repository without a new deploy. The review found a conflict here (PRIVACY and TERMS against IMPACT, "who sets the repository"); this item would remove it in code, but a document fix removes it too. |
| Files that change | `manifest.yml` (a `jira:adminPage` module and its resource); a new `src/frontend/settings.jsx`; a new `src/site-settings.js` (read, validate and store the repository name; store the token with the Forge secret store); `src/resolvers.js` (L66-74), `src/verify-claim.js` (`env()`, L108), `src/review-actions.js` (L60-62), `src/case-actions.js` (L44-46), `src/github.js` (L11), `src/discovery-actions.js` (L23, L32): read the site setting, with the environment variable as the fallback. Documents: PRIVACY, TERMS, IMPACT, README, JUDGE-PATH, UI-LIST. |
| manifest.yml | Yes: one new module and one resource. Scopes: no change (`storage:app` covers the secret store; `read:jira-user` is already there). Egress: no change while the host is `api.github.com`. Consent: see "To confirm" above. |
| Verdict logic or stored line | No change to a check. The `pr_link` audit event already stores `repo`, so a link stays tied to its repository. Sets 6 to 9 stay valid. |
| Tests needed | Validation of the repository name (`owner/name` only); the fallback to the environment variable; a non-administrator cannot read or write the setting; the token is never returned to the frontend or written to a log; `test/manifest-scopes.test.js` still passes with no new scope; a claim made before a change of the setting keeps the repository of its link. |
| Risk for the production install | Medium. A wrong setting on a judge's site gives Cannot verify on every claim. A token is a secret that a site administrator types into our page; one leak path in a log or a resolver answer is a security defect. An admin page is a new screen that a judge can see and that we have not tested live. |
| Estimate | 10 to 14 hours, plus a live check on development and a fresh site. |
| What I would cut | The token field: keep the token in the environment, and let only the repository be a site setting (a public repository needs no token, at a lower rate limit). That removes the secret risk and cuts about 4 hours. |

## (b) A one-account demo mode, or a "load a sample case" button

Two different things. They have different answers.

**(b1) A one-account demo mode** (the claimant may record the ACs and link the pull request).

| Field | Answer |
|---|---|
| What a judge gains | No second account. With one account every claim is Cannot verify today (README L76-77). |
| Files that change | `src/verifier/checks.js` (L829-831, the `acs_recorded` rule), `src/pr-link.js` (L73), `src/sign-off.js`, and a switch in the settings. |
| manifest.yml | No change, if the switch is an environment variable. |
| Verdict logic or stored line | **Yes.** It removes the rule "a person other than the claimant" (register row 25, and the sign-off of a money rule, row 11). Sets 6 to 9 measured the rule with the person check, so a site in demo mode runs a verdict logic that no blind set measured. |
| Tests needed | Every test of the person check, in both modes; a demo-mode verdict must say "demo mode" on the panel and in the comment. |
| Risk for the production install | High. The person check is the core of the product's claim. A judge on a demo-mode site sees a product without it. |
| Estimate | 6 to 8 hours. |
| What I would cut | All of it. **Do not.** |

**(b2) A "load a sample case" button** (the panel shows a recorded result, and runs no claim).

| Field | Answer |
|---|---|
| What a judge gains | A judge with one account sees the three verdicts (Supported, Contradicted, Cannot verify) with their reasons in the real panel, in about one minute, before setting up a second account. |
| Files that change | A new `src/sample-cases.json` (the verdict view of the five judge cases, made once by `scripts/judge-live.mjs` from `fixtures/judge-live/`; a few kilobytes, not the 1.7 MB of recordings); a new resolver in `src/resolvers.js`; `src/frontend/panel.jsx` (the button and the sample view); `src/frontend/setup-section.js` (`panelSections`); `src/frontend/verdict-section.js` (a banner "Sample, recorded on 24 Nov; not a claim on this work item"). Documents: README, JUDGE-PATH, UI-LIST, VIDEO-SCRIPT. |
| manifest.yml | No change. No consent. |
| Verdict logic or stored line | No change. The sample is display only: it writes no verdict, no audit event, no comment and no issue property. Sets 6 to 9 stay valid. |
| Tests needed | The sample file equals a fresh replay of `fixtures/judge-live/` (so it cannot go stale); the sample writes nothing to the store or to Jira; the banner is on every sample screen; a real verdict on the work item is never hidden or replaced by the sample; the panel section order with and without a sample. |
| Risk for the production install | Low to medium. The risk is confusion: a judge can read a sample as a live result. The banner and a separate section reduce this. A new deploy of production is needed. |
| Estimate | 5 to 7 hours, plus a look at the panel on development. |
| What I would cut | Show only U01 (Supported), U04 (Contradicted) and U12 (Cannot verify); leave U20 and T08 out. |

## (c) A check that reads the text of the acceptance criterion

| Field | Answer |
|---|---|
| What a judge gains | An answer to the gap that the video and the panel state: "The text of the acceptance criteria: only the named tests and the mechanical checks are run." Set 9 had 4 wrong changes that were Supported, through weak tests. |
| Files that change | As a counted check: `src/verifier/checks.js`, `src/verifier/verdict.js`, `src/verify-claim.js`, `src/verdict-view.js` (`NEVER_CHECKED`), and a model call. As advice only: nothing new; the Agile Code Reviewer already reads the AC text and the patch, and its advice is shown and not counted (T08). |
| manifest.yml | A counted model check in the verdict path would need a model call from the consumer; no change if it uses the Rovo reviewer as today (advice only). |
| Verdict logic or stored line | **Yes**, as a counted check. Sets 6 to 9 would not be valid for it, and a new blind set is needed before any figure. The model reviewer as a gate was measured: 0 of 4 unsafe cases caught (register row 9, not met). |
| Tests needed | A new blind set, and tests for every new reason string. |
| Risk for the production install | High. It changes the verdicts that judges see, with a component that did not meet its bar. |
| Estimate | 20 hours or more, plus a blind set. |
| What I would cut | All of it before the freeze. **Do not.** |

## Smaller items from the review's list

**Display names in stored verdict lines.**

| Field | Answer |
|---|---|
| What a judge gains | The verdict reasons ("linked by ...", "by ..." in `acs_recorded`, "signed off by ...") show a name in place of an account id. The video frame check would get shorter. |
| Files that change | As stored lines: `src/verifier/checks.js`, `src/pr-link.js`, `src/sign-off.js`. As display only (the stored line keeps the id): `src/frontend/verdict-section.js` puts the UI Kit `User` component in place of an account id in the reasons, as `src/frontend/sign-off-section.js` already does. |
| manifest.yml | No change (`read:jira-user` is already there). |
| Verdict logic or stored line | Stored lines are frozen: **do not** change them. The display-only form changes no stored line and no check. Sets 6 to 9 stay valid. The verdict comment on the work item keeps the id. |
| Tests needed | The account id in a reason is found only in the fixed reason forms (not in free text); the stored line is unchanged; a reason with no account id renders as before. |
| Risk for the production install | Low. The open cosmetic point (the name wraps onto its own line) also applies here. |
| Estimate | 3 to 4 hours (display only). |
| What I would cut | Do only the three fixed forms ("linked by", "by" in the AC record, "signed off by"). |

**A reader for a standard report format** (for example JUnit XML in place of the cases repository's own report).

| Field | Answer |
|---|---|
| What a judge gains | Nothing on the judge path: the demo cases repository writes the app's own report. A real team with a standard CI report could use the app without the report script. |
| Files that change | `src/github-evidence.js`, `src/verifier/evidence.js`, `src/verifier/checks.js` (the checks read the report fields: base and head results, the reproduction record, the collection record). |
| manifest.yml | No change. |
| Verdict logic or stored line | **Yes**: the checks read different evidence. A standard report does not have the base run that the `reproduced` check needs, so that check would be unknown or need a new rule. Sets 6 to 9 would not cover it. |
| Tests needed | A fixture for each format and each check; a new blind set. |
| Risk for the production install | Medium to high. |
| Estimate | 12 to 16 hours, plus a blind set. |
| What I would cut | All of it. **Do not.** |

**A workflow validator that blocks the Done transition.**

| Field | Answer |
|---|---|
| What a judge gains | The verdict becomes a gate in Jira: a work item without a Supported verdict for its latest claim cannot go to Done. This is a strong product point. |
| Files that change | `manifest.yml` (a `jira:workflowValidator` module and its function); a new `src/done-validator.js` (reads the latest stored verdict of the work item); documents (a site administrator adds the validator to the workflow: one more setup step for a judge). |
| manifest.yml | Yes: one new module. Scopes: probably none (`read:jira-work` and `storage:app` are there); **to confirm** on the module page. Consent: see "To confirm" above. |
| Verdict logic or stored line | No change: the validator reads the stored verdict and decides nothing new. Sets 6 to 9 stay valid. |
| Tests needed | No verdict, Contradicted, Cannot verify and a stale verdict (the ACs or the pull request changed after it) block; Supported passes; a read error blocks with a clear message; the message names the panel. |
| Risk for the production install | Medium. A fault in the validator blocks Done for the whole workflow on a judge's site. It also needs a workflow edit that we have not tested on a fresh site. |
| Estimate | 8 to 12 hours, plus a live check on development. |
| What I would cut | Ship it as an optional setup step, off by default, with a document; do not add it to the judge path. |

## Extra shots (the video limit is less than 5 minutes)

The official rules (read by the owner on 30 Nov 2026) give a limit of less than 5 minutes; the
shot list (`docs/VIDEO-SCRIPT.md`) is 2:55. That leaves about 2 minutes; keep 15 s or more as a
margin. The rules also say that the video must show the project functioning. A voice sentence is
said only when it is a row of `docs/CLAIM-REGISTER.md`; a shot marked "needs a row" needs a new row
first. A shot of something that was not verified live is recorded only after it works live.

The five criteria are taken as: technological implementation, design, potential impact, quality of
the idea (innovation), and presentation.

| Order | Shot | Length | Criterion it helps | Register row | Verified live? |
|---|---|---|---|---|---|
| 1 | Install from the installation link on a fresh site, the scope consent, and the panel on a new work item. Frame the browser content only, not the address bar. | 20 s | Technological implementation (the rules ask that the app installs and functions in a judge's test environment) | 19 | Yes (fresh-site installs on 24 and 30 Nov; on production 2.3.0, U01 gave Supported on 30 Nov) |
| 2 | The person check: account B links the pull request itself, claims, and gets Cannot verify ("the link ... was made by the claimant, so it does not count"). | 20 s | Quality of the idea (the claimant cannot supply its own evidence) | 12, 25 | Built and measured on blind sets; this exact screen: not verified live |
| 3 | The optional T08 shot: Supported, then "Advice from a model, not counted". | 20 s | Quality of the idea; the bonus write-ups if selected | 1, 9 | Yes, n = 1 (development, 22 Nov); not on production |
| 4 | The monitor page: the audit chain check. | 15 s | Technological implementation | 15 | Not verified live in this note; check before recording |
| 5 | The PM agent in Rovo chat: a ticket draft with "a transfer above 10000 EUR" waits for the person who asked. | 25 s | Design and potential impact; Best Agents if selected | 17 | **Not verified live** (the money-context rule is not exercised live) |
| 6 | An MCP client calls `get-verdicts` and gets the verdict of the U01 work item. | 15 s | Best app with Atlassian MCP if selected | needs a row | **Not verified live** |

**My pick for the 2 minutes:** shots 1, 2 and 3 (60 s) first, because each is verified or close to
it, and each shows the product function that the rules and the criteria ask for. Then shot 4
(15 s) after a check on the site. Shots 5 and 6 only if the owner selects the bonus prize that
they support and each works live before the recording. Total with all six: about 4:50, which is
too close to the limit; with shots 1 to 4: about 4:10.

## Recommended order, and do or do not before 9 Dec

1. **(b2) "Load a sample case" button: do.** It removes the largest judge problem (one account
   gives only Cannot verify), changes no verdict logic, no stored line and no manifest, and the
   sample is tested against the recordings.
2. **Display names in the verdict reasons, display only: do**, after (b2) and only if time is left.
   No stored line changes.
3. **(a) Per-site setting: do not** before the freeze. Fix the documents instead (PRIVACY, TERMS
   and IMPACT say the same thing: the environment sets the repository). If the owner wants it,
   build the repository field only, without the token field.
4. **Workflow validator: do not** before the freeze. It is a manifest change with a live risk on the
   judges' sites. Record it as the next step after the competition.
5. **(b1) One-account demo mode: do not.** It removes the person check that the claim rests on.
6. **(c) A check that reads the AC text: do not.** It changes verdict logic, needs a new blind set,
   and the measured model gate did not meet its bar.
7. **A standard report reader: do not.** It changes the evidence that the checks read.
