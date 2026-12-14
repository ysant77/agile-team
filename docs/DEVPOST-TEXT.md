# Devpost form text (30 Nov 2026; claim audit 4 Dec 2026; production 2.6.0 added 9 Dec)

Text to paste into the Devpost form. Every figure is copied from `docs/SUBMISSION.md` and its
sources; every sentence is allowed by `docs/CLAIM-REGISTER.md`. Do not round the figures and do not
drop the misses. Paste only the quoted blocks (the lines that start with ">"); the other lines
are notes for the owner. The row of each sentence is in `docs/DEVPOST-CLAIM-AUDIT.md`.

**Field limits.** We have not seen the form. Where Devpost has a usual limit, it is given and marked
"not confirmed on this form"; check each field in the form before you paste. An unknown limit is
marked "unknown".

## Project name

Limit: unknown.

> Agile team verifier for Jira

## Elevator pitch (tagline)

Limit: 200 characters (the usual Devpost limit; not confirmed on this form). This text: 175
characters.

> Code checks a "done" claim on a Jira work item against the pull request, the CI report and the
> criteria, and answers Supported, Contradicted or Cannot verify, with the reason.

## About the project (description)

Limit: unknown (Devpost usually has no limit on this field; not confirmed on this form). About 590
words.

> **The problem.** A person or an AI agent writes "done" on a Jira work item. The reviewer sees a
> merged pull request and green CI, and accepts it. In our selected cases, a green CI was not
> sufficient: the new test can pass on the old code too, an old test can be made weaker, or the
> report can be for another commit. On our blind case sets 6 to 9, 30 selected cases had green CI,
> and the right answer was not Supported.
>
> **The user.** The reviewer or team lead who accepts "done", and the product owner who writes the
> criteria.
>
> **What it does.** The claimant comments `claim: done`. Code (not a model) checks the claim
> against the linked pull request, the CI report of the merge commit and the work item, and answers
> **Supported**, **Contradicted** or **Cannot verify**, with the reason. The checks include: the
> named test fails on the old code by an assertion and passes on the new code; old tests still
> hold; changed lines are covered; the report is from the pinned workflow on the right commit. The
> acceptance criteria and the pull request link count only when a person who is not the claimant
> made them. A money rule needs a sign-off of the merged commit by a person who is not the
> claimant; the claimant is refused (built and measured; seen once on production, 4 Dec). Every
> verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks.
>
> **What "Supported" means.** The named test passes for the reasons the panel lists. It is not a
> claim that the work is correct. The panel lists what was not checked, and what the code checks
> never check, for example the text of the criterion.
>
> **What we measured.** A separate writer, who saw no code, wrote each blind case set: 24 claims
> about changes to a demo bank, each with the right answer. We ran them locally with a simulated
> GitHub and Jira. On blind set 9, 19 of 24 were right, all with the reason, with one hand
> correction (the scoring script gives 18); 4 wrong changes were Supported; 1 correct change was
> blocked by the money rule, which the owner ruled to be the intended answer. Across sets 6 to 9,
> 18 of 30 selected green-CI cases did not get Supported; 12 did. Each set used a different build,
> so this is a count, not a pooled rate. The app checks after the merge; it does not block a merge.
> Weak tests, and harmful changes that no test exercises, still pass.
>
> **Agents.** Three Rovo agents help: the Agile PM drafts a ticket whose criteria a pipeline can
> check; the Agile Code Reviewer gives advice that is shown and not counted; the Agile Team Lead
> gives an opinion when pull requests compete, and a person decides. Model advice is not counted in the verdict. As a
> gate on set 5, a model reviewer caught 0 of the 4 unsafe cases that the code checks had passed,
> so it gives advice only.
>
> **On a real site.** The app is deployed to production and can be installed from its install
> link; sixteen production claims gave the expected verdicts: eight before 4 Dec (Supported,
> Contradicted, Supported, Supported, Contradicted, Cannot verify, Supported, Supported), five
> on production 2.5.0 on 4 Dec (U04 Contradicted; U01 Supported twice; U12 Cannot verify, then
> Supported after a sign-off by another person) and three on production 2.6.0 (U04
> Contradicted; U01 Supported; U12 Supported). This is sixteen claims, not a measurement.
>
> **How it differs from Atlassian's own check.** Rovo Dev Code Reviewer uses a model to compare the
> pull request with the text of the criteria and gives advice. This app does not read that text;
> named checks and evidence give the verdict, and a person decides.
>
> **What's next (not built).** A per-site repository setting, and a workflow rule that keeps a
> work item from "Done" without a Supported verdict.

## How the project meets the technology requirement

Limit: unknown. We were not given the exact text of the requirement; check this answer against the
rules page. About 125 words.

> The app is a Forge app for Jira Cloud (runtime `nodejs24.x`), with no server of its own. A
> `trigger` on comment events takes a `claim: done` comment; a Forge queue and `consumer` run the
> checks; the verdict, the records and the hash-chained audit log are in Forge storage. The UI is
> UI Kit with native render: a `jira:issuePanel` (the verdict, the setup steps and the sign-off) and
> a `jira:globalPage` (the audit chain check). The only outside call is a read of GitHub, through
> the declared egress `api.github.com`. Rovo: three `rovo:agent` modules, 13 `rovo:action` and 3
> `rovo:skill` modules, and a `rovo:mcp` module with three read-only tools. The app's own code
> calls no model; the agents run on Rovo. Scopes: `read:jira-work`, `write:jira-work`,
> `read:jira-user`, `read:project:jira`, `read:board-scope:jira-software`,
> `read:board-scope.admin:jira-software`, `storage:app`.

## Configuration steps for a judge

Limit: unknown. About 290 words. The full route, with the AC line of each case, is in
`docs/JUDGE-PATH.md`, "A judge on a fresh site"; give its link with these steps.

> **You need:** a Jira Cloud site and two accounts on it. Account A records the criteria and links
> the pull requests; account B makes the claims. The app counts a record and a link only when a
> person who is not the claimant made them. With one account every claim is Cannot verify; the
> panel section "Sample results (recorded)" still shows a recorded result of a real run on the demo
> cases for each answer (it is not a verdict on your work item, and it writes nothing).
>
> 1. **Install.** Open the installation link, pick your site, and approve the scopes. There is no
>    other setting: the app reads the public demo cases repository with its own read-only token.
> 2. **Work items.** Make a project with any key. Make one work item for each case: U01, U04, U20
>    and U12 are of the type Bug, T08 is a Story. A new project can have no Bug or Story type: add it in
>    the project settings (work types). Do not use Task: the app does not run the reproduction check
>    for a Task, so U04 gives Cannot verify, not Contradicted. Add the label `money_semantics` to U12.
> 3. **Criteria (account A).** In the **Agile team verifier** panel of each work item, paste the AC
>    line of the case (in `docs/JUDGE-PATH.md`) under "1. Edit the acceptance criteria" and press
>    **Save and record**.
> 4. **Pull request (account A).** Under "2. Linked pull request", type the case's pull request
>    (U01: 17, U04: 18, U20: 19, U12: 20, T08: 21) and a reason of 5 characters or more, and
>    press **Link PR**.
> 5. **Claim (account B).** Comment `claim: done`. The verdict comes in about 15 s.
> 6. **Sign-off (U12).** The first U12 claim is Cannot verify. Account A presses **Sign off the
>    merged change** with a reason of 5 characters or more; account B claims again; the verdict is Supported.
>
> Expected: U01 Supported; U04 Contradicted; U20 Contradicted; U12 Cannot verify, then Supported;
> T08 Supported (the reviewer's advice shows only if the Agile Code Reviewer was run on PR 21
> first). U01, U04 and U12 were seen on production (also on 2.5.0, 4 Dec, and on 2.6.0); U20 and T08 only on a development site
> (22 Nov). A one-page version with three cases is `docs/JUDGE-QUICKSTART.md`.

Owner check before you paste: the claim in step 1 ("no other setting") is true for production on
30 Nov: `GITHUB_REPO` and `GITHUB_TOKEN` are set for the production environment
(`docs/OWNER-HELD-STEPS.md`, section 3).

## Bonus prizes

Owner decision of 30 Nov 2026: select **Best Agents** with its write-up (below, copied from
`docs/BONUS-PRIZES-2026-11-30.md`; at most 120 words). Select **Best app with Atlassian MCP** only
after one call from an MCP client is seen on a live site; then use the MCP write-up of that note.

Best Agents write-up:

> Three Rovo agents work around a verdict that named checks give. The Agile PM drafts a ticket with
> checkable criteria; a draft that states money waits for the person who asked. The Agile Code
> Reviewer gives advice that is shown and not counted. The Agile Team Lead gives an opinion on
> competing pull requests; a person decides. Thirteen `rovo:action` and three `rovo:skill` modules
> are declared for reuse by other agents; that reuse is not verified. What did not meet its bar:
> as a gate on four unsafe cases, the model reviewer caught none, so it is advice only; the discovery
> agent is not a defect finder. Live, the reviewer's advice was shown beside a verdict once, on
> development.

## Built with

Limit: tags. Forge, JavaScript, Node.js, Jira, Rovo, UI Kit, GitHub Actions, Python (the demo
bank).

## Links

- Code: the public repository of the app.
- Installation link: in the form only, not in this repository.
- Video: the YouTube link (public, less than 5 minutes). Added after the recording sitting.

## After the recording sitting (4 Dec)

The owner's recording sitting was on production 2.5.0 on 4 Dec, on a new free Jira site with two
accounts and the work type Bug (`docs/SUBMISSION.md`, Appendix B). These items are now closed in
the text above:

- **Row 19** (the production count): thirteen production claims, 13 of 13 as expected.
- **Row 23** (U04 Contradicted): seen on 2.5.0.
- **U12 on 2.5.0** (row 11): Cannot verify, then Supported after a sign-off by the other account.
- **The claimant's own sign-off is refused** (rows 11 and 35, shot 5a): seen once on 2.5.0. The
  panel said that the claimant made the latest "done" claim and that another person must sign off.

These items stay open, and the text above does not state them as done:

- **The install on a fresh site** (row 19): not observed on 4 Dec. The app was already installed on
  the site of the sitting (shot 8 was not recorded).
- **Reviewer advice on production** (shot 6a) and **the monitor page** (shot 7a): not tried in the
  sitting (row 35).
- **The video:** the final voice is not recorded, and the video link is not added.

## After the production release (8 Dec)

The owner deployed 1b46672 to production on 8 Dec (`docs/RELEASE-CANDIDATE-2026-12-07.md`,
section 9). Closed in the text above:

- **Row 19** (the production count): sixteen production claims, 16 of 16 as expected. The three
  new claims are U04 Contradicted, U01 Supported and U12 Supported, on the judge work items of 4 Dec.
- **Row 46** (names in the verdict comment): the three new verdict comments name the people and
  hold no account id. The text above does not say this yet; row 46 allows it. Do not add "the
  app stores no names": in 2.6.0 the progress record of a claim keeps the comment text.
  From 2.7.0 (13 Dec) a new progress record keeps account ids, but the records that 2.6.0 wrote
  still keep the names, so the warning stays.

Install on a site without the app: seen once on 9 Dec, on 2.6.0, by the owner's admin account on a
site of the owner's own organization (row 19); not by a second person. Still open, and not stated as done: U12 Cannot verify
and the refused sign-off on production on the release (seen on the development build of the same
commit); the "Checks:" lines on the release; reviewer advice on production; the monitor page.

## After production 2.9.0 and the story film v3 (14 Dec)

Production runs 2.9.0 (b5fee96) since 14 Dec, 14:48 SGT (`docs/RELEASE-2026-12-14.md`). The
display-only smoke check on 14 Dec closes these items for display (no new claim was made):

- **The "Checks:" lines on the release:** U04 "9 verified, 1 contradicted, 1 unknown", U01 "11
  verified", U12 "12 verified", on 2.9.0.
- **The monitor page on production:** "Chain verified to seq 51 (52 events)", on 2.9.0.
- **U12 Cannot verify, then Supported:** the panel on 2.9.0 lists both verdicts in order (the claims
  of 4 Dec, on 2.5.0).

The form text above agrees with the story film v3 (`docs/video/STORY-V3-SCRIPT.md`): the film says
nothing that the text does not say, and no figure differs. Still open, and not stated as done:
reviewer advice on production; the dark theme of the panel on 2.9.0; the video link (the owner
uploads the film and adds the link).
