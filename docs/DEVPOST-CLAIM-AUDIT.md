# Devpost text against the claim register (4 Dec 2026)

Each sentence of the quoted blocks of `docs/DEVPOST-TEXT.md`, with its row of
`docs/CLAIM-REGISTER.md`. A sentence with no row is not pasted. The column "Change" gives what
this audit changed.

## Elevator pitch and project name

| Sentence (start) | Row | Change |
|---|---|---|
| "Agile team verifier for Jira" (name) | not a claim | none |
| "Code checks a "done" claim on a Jira work item against the pull request, the CI report and the criteria, and answers Supported, Contradicted or Cannot verify, with the reason." | 1, 2 | none |

## About the project

| Sentence (start) | Row | Change |
|---|---|---|
| "A person or an AI agent writes "done" ... and accepts it." | 31 (the problem), 26 | none |
| "In our selected cases, a green CI was not sufficient: ... another commit." | 30 | none |
| "On our blind case sets 6 to 9, 30 selected cases had green CI, and the right answer was not Supported." | 30, 24 | none |
| "The reviewer or team lead who accepts "done", and the product owner who writes the criteria." | 26 | none |
| "The claimant comments `claim: done`. Code (not a model) checks the claim ... with the reason." | 1, 2 | none |
| "The checks include: the named test fails on the old code ... on the right commit." | 37 (new) | row added |
| "The acceptance criteria and the pull request link count only when a person who is not the claimant made them." | 25, 12 | none |
| "A money rule needs a sign-off of the merged commit by a person who is not the claimant; the claimant is refused (built and measured; seen once on production, 4 Dec)." | 11, 35 | reworded to row 11; the refusal marked as not seen live; after the recording sitting (4 Dec) marked as seen once on production |
| "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor page checks." | 15 | reworded to row 15 ("a Jira page" was not the row wording) |
| "The named test passes for the reasons the panel lists. It is not a claim that the work is correct." | 3 | none |
| "The panel lists what was not checked, and what the code checks never check, for example the text of the criterion." | 3 (evidence), 7 | none |
| "A separate writer, who saw no code, wrote each blind case set ... simulated GitHub and Jira." | status "measured (blind)" in the register head; 22 | none |
| "On blind set 9, 19 of 24 were right ... the intended answer." | 22 | none |
| "Across sets 6 to 9, 18 of 30 selected green-CI cases did not get Supported; 12 did." | 24 | none |
| "Each set used a different build, so this is a count, not a pooled rate. The app checks after the merge; it does not block a merge." | 24, 34 | none |
| "Weak tests, and harmful changes that no test exercises, still pass." | 7, 8 | none |
| "Three Rovo agents help: ... and a person decides." | 38 (new), 32 | row added; "and a person decides" added from row 1 |
| "Model advice is not counted in the verdict. As a gate on set 5 ... advice only." | 9 | none |
| "The app is deployed to production ... thirteen production claims gave the expected verdicts (...)." | 19 | after the recording sitting (4 Dec): eight changed to thirteen, with the five claims of the sitting (below); 9 Dec: thirteen changed to sixteen, with the three claims of the 8 Dec production release |
| "This is thirteen claims, not a measurement." | 19 (status "live, n = k") | eight changed to thirteen; 9 Dec: thirteen changed to sixteen |
| "Rovo Dev Code Reviewer uses a model ... named checks and evidence give the verdict, and a person decides." | 42 (new), 1 | row added |
| "What's next (not built). ..." | 40 (new) | marked "not built"; "blocks Done" reworded to "keeps a work item from Done" |

## Technology requirement

| Sentence (start) | Row | Change |
|---|---|---|
| The whole paragraph (Forge app, trigger, queue, storage, UI Kit, egress, Rovo modules, scopes) | 39 (new), 29 | row added |

## Configuration steps

The numbered steps are instructions, not claims. The claims in them:

| Sentence (start) | Row | Change |
|---|---|---|
| "With one account every claim is Cannot verify; the panel section "Sample results (recorded)" ..." | 27, 25 | none |
| "There is no other setting: the app reads the public demo cases repository with its own read-only token." | owner note under the steps (`docs/OWNER-HELD-STEPS.md`, section 3) | none |
| "Do not use Task: ... U04 gives Cannot verify, not Contradicted." | 23 (evidence) | none |
| "The verdict comes in about 15 s." | 19, 36 (times in `docs/SUBMISSION.md`, Appendix B) | none |
| "Expected: U01 Supported; U04 Contradicted; U20 Contradicted; U12 Cannot verify, then Supported; T08 Supported" | 16, 36, 23, 11 | added: the T08 advice condition, and that U20 and T08 were seen only on a development site (22 Nov) |

## Bonus prizes (Best Agents write-up)

| Sentence (start) | Row | Change |
|---|---|---|
| "Three Rovo agents work around a verdict that named checks give." | 1, 38 | none |
| "The Agile PM drafts a ticket with checkable criteria; a draft that states money waits for the person who asked." | 38, 17 | none |
| "The Agile Code Reviewer gives advice that is shown and not counted. The Agile Team Lead gives an opinion on competing pull requests; a person decides." | 38, 32 | none |
| "Thirteen `rovo:action` and three `rovo:skill` modules are declared for reuse by other agents; that reuse is not verified." | 29 | none |
| "as a gate on four unsafe cases, the model reviewer caught none, so it is advice only; the discovery agent is not a defect finder." | 9, 10 | none |
| "Live, the reviewer's advice was shown beside a verdict once, on development." | 41 (new) | row added |

## Rows after the recording sitting (4 Dec)

`docs/DEVPOST-TEXT.md`, "After the recording sitting (4 Dec)", lists them. Closed by the sitting on
production 2.5.0:

- row 19: the production count and list (thirteen claims, 13 of 13 as expected);
- row 23: U04 Contradicted on 2.5.0;
- row 11: U12 Cannot verify, then Supported on 2.5.0;
- rows 11 and 35: the claimant's own sign-off refused on a live site (once; shot 5a).

Still open: the install on a fresh site (row 19; the app was already installed on the site of the
sitting), shots 6a and 7a (row 35), and the final voice of the video.

## PR 157 (no account id in the verdict comment)

**Update 9 Dec.** PR 157 is in the 8 Dec production release (1b46672), with the hardening of PR 173.
On the release the three new verdict comments named the people and held no account id (row 46).
The text below is the state of 4 Dec, before the release.

On 4 Dec, PR 157 was on `main` and not on production 2.5.0. A search of `README.md`, `docs/DEVPOST-TEXT.md`,
`docs/JUDGE-QUICKSTART.md`, `docs/JUDGE-PATH.md` and `docs/SUBMISSION.md` found no text that says
production has it. The texts about names say that the **panel** shows display names since 2.5.0
(and names in place of account ids since 2.3.0); `docs/JUDGE-PATH.md` says that a check line still
shows the account id. `docs/DEVPOST-TEXT.md` says so under "After the recording sitting (4 Dec)".
