# Judge quickstart (4 Dec 2026)

One page for a judge. The full route, with all five cases and the reasons, is in
`docs/JUDGE-PATH.md`. This page does not change that route. Production runs 2.5.0.

## Before you start

- **A Jira Cloud site.** You can use a free site.
- **Two accounts for the live path.** Account A records the criteria and links the pull
  requests. Account B makes the claims. The app counts a criterion record and a pull request
  link only when a person other than the claimant made them.
- **One account is enough for the recorded sample.** Open any work item and the panel. Under
  "Sample results (recorded)", press a "Show sample" button. The sample is labelled recorded.
  It is a result of a real run on the demo cases. It is not a verdict on your work item. It
  writes nothing and it does not change a real verdict.
- **The install link.** It is in the Devpost entry.

## Steps (live path, two accounts)

1. Open the install link. Pick your site. Approve the scopes.
2. Make a Jira project with any key.
3. Make three work items of the type **Bug**: one for U04, one for U01 and one for U12.
4. On the U12 work item, add the label `money_semantics`.
5. If the project has no Bug type, add Bug in the project settings (work types). Do not use Task.
   A Task skips the reproduction check, so the results are different.
6. As account A, open each work item. Open the **Agile team verifier** panel.
7. If the panel is not on the work item, select the apps button under the title. Then select
   **Agile team verifier**.
8. As account A, paste the AC line of the case under "Edit the acceptance criteria". Press
   **Save and record**. The AC lines are in `docs/JUDGE-PATH.md`, "The AC line of each case".
   Paste each line as it is.
9. As account A, under "Linked pull request", type the PR number from the table below. Type a
   reason. Press **Link PR**.
10. As account B, add the comment `claim: done` on each work item.
11. Wait for the verdict comment. It comes in about 15 s. The panel then shows the verdict.
12. On U12, as account A, type a reason and press **Sign off the merged change**.
13. On U12, as account B, add the comment `claim: done` again.

## Expected results

| Case | PR | Expected verdict | Seen on production (1 Dec, 2.4.0) |
|---|---|---|---|
| U04 | 18 | **Contradicted**. "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". | about 8 s after the claim |
| U01 | 17 | **Supported**. "Checks: 11 verified, 0 contradicted, 0 unknown", with the line "reproduced". | about 11 s after the claim; Supported again on 2.5.0 (1 Dec, recorded 4 Dec) |
| U12 | 20 | First **Cannot verify**: a person's sign-off of the merged change is required. After the sign-off by account A and a new claim by account B: **Supported**. | about 7 s, then about 10 s after the second claim |

Expect each verdict in about 15 s. U04 and U12 were not yet repeated on 2.5.0.

## If something is wrong

- **No panel on the work item.** Select the apps button under the title, then select **Agile team
  verifier**.
- **No Bug type.** Add Bug in the project settings (work types). Do not use Task.
- **Cannot verify on every claim.** Check that account A recorded the criteria and linked the PR,
  and that account B made the claim. One account cannot do both.
- **"Not checked" and a time to claim again.** GitHub refused the reads, for example a rate limit.
  The app records no verdict. Claim again after the time that the panel shows.
- **A verdict that you do not expect.** Compare the work item type, the label and the PR number
  with the table above. Then see `docs/JUDGE-PATH.md` for the reason of each check.
