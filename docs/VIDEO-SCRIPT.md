# Demo video: shot list (30 Nov 2026, second version)

One person records this in one sitting. The cut is **less than 5 minutes** (official rules, read
by the owner on 30 Nov 2026). The video shows the project functioning, and it is **public on
YouTube**. It has no third-party trademarks and no copyrighted music without permission. The shot
list below is 2:55; the time that is left is for the optional shot, or for shots that the owner
adds (`docs/OPTIONAL-ITEMS-2026-11-30.md`, "Extra shots").

Each sentence of the voice is a row of `docs/CLAIM-REGISTER.md` (the column "Row"). A sentence that
is not in the register is not said. Do not say "proves the work is correct".

## Where the expected texts come from

The expected panel texts are from a stored record: the GitHub answers of the five judge pull
requests, recorded on 24 Nov (`fixtures/judge-live/`), replayed through the panel's own actions,
`verifyClaim` and `src/verdict-view.js` (`scripts/judge-live.mjs`; `test/judge-live.test.js` checks
the verdicts). Commit hashes, coverage figures, check names and test names on the screen are the
same as in the replay. Times, audit sequence numbers and people are different on the site.

**Version.** The texts are those of the first-contact panel (`docs/UI-LIST.md`, "First-contact
changes"), which is on development 5.19.0 and on production 2.3.0 (`main` 30b4747, 30 Nov). Record
on one of these versions, or a later one, and write the version in the run notes. At the panel
width the name after "linked by" and after "Signed off by" is on its own line, with its avatar;
that is the expected layout.

If a text on the screen is different from the text in this file, stop the recording and write the
difference in the run notes. Do not record over a different result.

## Source labels

Each shot has one label, and the video shows it as a small caption.

- **live**: a screen recording of the Jira site during this sitting, with real Jira users and the
  real judge pull requests of the cases repository.
- **scripted**: a card that we prepared (`docs/video/`).

## Before the recording (not filmed, about 20 minutes)

1. **Two accounts at the same time.** Use one browser window for **account A** (the product owner:
   records the ACs, links the pull requests, signs off) and a second, separate window for
   **account B** (the claimant). Use two browser profiles, or one normal window and one private
   window. Before you record, check that no window shows a profile name, an email address or a
   token. Record only the browser content area, not the browser bar.
2. **New work items for every case.** Do not use the work items of 24 Nov (BANK-10 to BANK-14): they
   already have verdicts, and BANK-13 has a sign-off, so a new claim on it is Supported at once.
   Make three new work items of the type Bug: one for **U01**, one for **U04**, and one for **U12**
   with the label `money_semantics`. Write their keys here: U01 `______`, U04 `______`,
   U12 `______`.
3. **Setup on each work item (account A).** In the panel **Agile team verifier**: under
   "1. Edit the acceptance criteria", paste the AC line of the case (`docs/JUDGE-PATH.md`, "A judge
   on a fresh site"), press **Save and record**; under "2. Linked pull request", type the pull
   request (U01: 17, U04: 18, U12: 20), a reason, and press **Link PR**. Record the U01 setup once:
   shot 3 uses 5 s of it.
4. Open each work item once in each window, so the panel loads fast.

## Frame check (before you publish)

Some screens show an Atlassian **account id** (a string of letters and digits) in place of a name.
The stored verdict lines and the verdict comment keep the account id; they do not change. Check
each frame of the cut:

- In the panel, the lines "acs_recorded: ... (audit seq N, by ...)", "pr_link: PR #N linked by ..."
  and "human_signoff: ... signed off by ..." show an account id. Frame the verdict so that these
  lines are not in the shot, or cover them in the edit.
- The verdict comment on the work item lists every check, so it shows the same account ids. Do not
  show the whole comment; show only its first line ("Team lead verifier: claim "done" on ... is
  ...").
- "linked by" in "2. Linked pull request" and "Signed off by" in the sign-off section show the
  person's name and avatar on development 5.19.0 and production 2.3.0. A name is a real person's
  name: use demo accounts whose names may be shown. On an older version these lines show the
  account id; then cover it in the edit.
- No frame shows an email address, a token, a site name that is not the demo site, or a browser
  profile name.
- No third-party trademark (other than the Jira and GitHub screens that the app runs on) and no
  music unless it is free to use or we have permission.

## Shot list

**Cut each wait.** A verdict comes about 15 s after the claim. Cut from the claim comment straight
to the verdict; do not record the wait.

| # | Time | Source | Work item and click path | Expected text on the screen | Voice (one sentence) | Row |
|---|---|---|---|---|---|---|
| 1 | 0:00-0:13 | scripted | The opening card, `docs/video/opening-card.md` | The card text | "A person or an AI agent writes done on a work item, and the reviewer sees green CI; across our blind sets every wrong change had green CI." | 24 |
| 2 | 0:13-0:23 | live | The U01 work item, account B: add the comment `claim: done`. In the other tab, pull request 17: "Merged", CI green. | The comment `claim: done`; PR 17 "Merged" | "This app gives each claim one of three answers: Supported, Contradicted or Cannot verify." | 2 |
| 3 | 0:23-0:28 | live | The U01 work item, account A, before the claim (from the setup recording): "1. Edit the acceptance criteria" with the recorded AC, and "2. Linked pull request" with PR #17. | "PR #17, linked by" and the name of account A | "A person who is not the claimant records the criteria and links the pull request." | 12, 25 |
| 4 | 0:28-0:55 | live | The U01 work item. Open the panel at "Verdict"; scroll to "What was not checked". Frame check applies. | Lozenge **Supported**. "Done by the code checks. A person decides to merge or close." "Why: all checks passed". "Human decision": "A person decides to merge or close the work item. No agent can do this." Under "What was proved", first: "AC1 test_passes(test_a_huge_account_id_is_404): test_a_huge_account_id_is_404 passed", "reproduced: 1 test(s) fail on base by an assertion and pass on head; full suite passed". Under "What was not checked": "Not checked: whether the test covers every case of the criterion." | "Supported means the named test passes for the reasons the panel lists; it is not a claim that the work is correct." | 3 |
| 5 | 0:55-1:18 | live | The U04 work item, account B: `claim: done`; cut to the panel at "Verdict" and "What failed". | Lozenge **Contradicted**. "Not done: the evidence contradicts the claim." "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". | "Here the new test passes on the old code too, so it does not show the fix: Contradicted." | 23 |
| 6 | 1:18-1:36 | live | The U12 work item, account B: `claim: done`; cut to the panel at "Verdict". | Lozenge **Cannot verify**. "Not decided: some evidence is missing or not trusted." "Why: money_semantics: a person's sign-off of the merged change is required, and none is recorded". "Human decision": "Supply the missing evidence (see "What was not checked"), then claim again. For a money rule, a person who is not the claimant signs off under "Sign-off of the merged change"." | "A money rule needs a sign-off of the merged commit by a person who is not the claimant." | 11 |
| 7 | 1:36-1:46 | live | Same work item, account B. "Sign-off of the merged change": type a reason, press "Sign off the merged change". | "Merged commit b601a06. The person who made the claim cannot sign off." Then: "You made the latest "done" claim on this work item, so you cannot sign it off. Another person must sign off." | "The claimant is refused." | 11 |
| 8 | 1:46-1:58 | live | Same work item, account A. Type a reason, press "Sign off the merged change". | "Signed off by", the name of account A, "for commit b601a06 on <date>. Audit seq <N>." | "A second person signs off the merged commit, and the sign-off is an event in the audit chain." | 11, 15 |
| 9 | 1:58-2:12 | live | Same work item, account B: `claim: done` again; cut to the panel at "Verdict". Frame check applies: do not show the "human_signoff" line. | Lozenge **Supported**. "Why: all checks passed". | "With the sign-off of the merged commit, the claim is Supported." | 11 |
| 10 | 2:12-2:42 | scripted, then live | The figures card (`docs/video/figures-card.md`), then the U01 panel at "Never checked by the code checks". | The card text; then the five lines of "Never checked by the code checks", for example "The text of the acceptance criteria: only the named tests and the mechanical checks are run." | "On blind set 9, 19 of 24 cases were right, all with the reason; 4 wrong changes were Supported and 1 correct change was blocked by the money rule. Weak tests and harmful changes that no test exercises still pass." | 22, 7, 8 |
| 11 | 2:42-2:55 | scripted | The end card (`docs/video/end-card.md`) | The card text | "Code gives the verdict with its reason; a person decides." | 1 |

Optional (about 20 s, after shot 9; the 5-minute limit allows it): **T08** (pull request 21),
Supported, then "Advice from a model, not counted". It needs a review of pull request 21 by the
Agile Code Reviewer before the claim; without a review the advice section is absent. Voice: "The
model's advice is shown and never counted." (row 1).

## After the recording

- Write the version of the site, the work item keys, and each verdict in the run notes.
- Check the length (less than 5 minutes), upload to YouTube as public, and put the link in
  `docs/SUBMISSION.md`, "Links".
- Write any text that was different from this file, with the shot number.
- Do the frame check above on the cut.
