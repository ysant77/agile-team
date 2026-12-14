# Judge quickstart (4 Dec 2026; production release of 8 Dec added 9 Dec; release of 13 Dec added 13 Dec)

One page for a judge. Production runs 2.9.0 (built from b5fee96) since 14 Dec, 14:48 SGT; 2.8.0 (built from b153382) ran from 13 Dec, 15:31 SGT; 2.7.0 (built from b22f300) ran
from 13:41 SGT that day; 2.6.0 (built
from 1b46672) ran from 8 Dec to 13 Dec, and 2.5.0 from 1 Dec to 8 Dec. This page has three of the five demo cases: U04, U01 and U12. These three were seen on
production (on 2.4.0, on 2.5.0, and once each on 2.6.0 and on 2.7.0). The
other two cases (U20 and T08) and the reasons for each check are in `docs/JUDGE-PATH.md`. U20 and
T08 were seen only on a development site (22 Nov), not on production.

Words on this page: **AC** is an acceptance criterion. **Base** is the code before the pull
request; **head** is the code of the pull request. **Account A** and **account B** are two people
on your site.

## Before you start

- **A Jira Cloud site.** You can use a free site. You must be a site admin to install the app.
- **Rovo.** The verdict path (the claim comment, the checks, the panel and the verdict comment) uses
  no Rovo module. The three Rovo agents add a ticket draft, review advice that is not counted, and
  an opinion on competing pull requests. No claim was made on a site without Rovo.
- **The install link.** It is in the Devpost entry only, not in this repository. Without it, you
  can still replay the five cases offline: `npm ci`, then `node --test test/judge-path.test.js`
  (README, "Judge path", step 1). This needs no site and no network.
- **Two accounts for the live path.** Account A records the criteria and links the pull
  requests. Account B makes the claims. The app counts a criterion record and a pull request
  link only when a person other than the claimant made them. To add account B: as a site admin,
  open Jira settings, then User management, then Invite users. Give account B access to Jira.
- **One account is enough for the recorded sample.** Open any work item and the panel. Under
  "Sample results (recorded)", press a "Show sample" button. The sample is labelled recorded.
  It is a result of a real run on the demo cases. It is not a verdict on your work item. It
  writes nothing and it does not change a real verdict. With one account, a real `claim: done`
  gives Cannot verify.
- **Time.** About 10 minutes for the three cases, plus about 15 s for each verdict.

## Steps (live path, two accounts)

1. Open the install link. Pick your site. Approve the scopes.
2. Make a Jira project with any key. If the project has no work type **Bug**, add Bug in the
   project settings (work types). Do not use Task. A Task skips the reproduction check, so the
   results are different.
3. Make three work items of the type **Bug**: one for U04, one for U01 and one for U12.
4. On the U12 work item, add the label `money_semantics`.
5. As account A, open each work item. Open the **Agile team verifier** panel. If the panel is not
   on the work item, select the apps button under the title. Then select **Agile team verifier**.
   On the first open the app can ask you to allow access. Allow it.
6. As account A, paste the AC line of the case (below) under "Edit the acceptance criteria".
   Paste each line as it is, on one line. Press **Save and record**.
7. As account A, under "Linked pull request", type the PR number from the table below. Type a
   reason of 5 characters or more, for example `judge case U04`. Press **Link PR**.
8. As account B, add the comment `claim: done` on each work item.
9. Wait for the verdict comment. It comes in about 15 s. The panel then shows the verdict.
10. On U12, as account A, type a reason of 5 characters or more and press **Sign off the merged
    change**.
11. On U12, as account B, add the comment `claim: done` again.

## The AC line of each case

The same lines are in `docs/JUDGE-PATH.md`, "The AC line of each case".

**U04** (Bug, PR 18):

```text
AC1 | each of these forms finds the account YMS-0000-0003: (1) lower case, yms-0000-0003; (2) spaces at the start and the end; (3) spaces in place of the hyphens, YMS 0000 0003. | test_passes(test_transfer_accepts_a_typed_account_number)
```

**U01** (Bug, PR 17):

```text
AC1 | for the id 9223372036854775808, (1) GET /api/accounts/{id} gives 404; (2) GET /api/accounts/{id}/statement gives 404; (3) POST /api/transfers with that value as from_account_id gives 404 and moves no money. | test_passes(test_a_huge_account_id_is_404)
```

**U12** (Bug, label `money_semantics`, PR 20):

```text
AC1 | an amount is accepted if each decimal after the decimals of the currency is zero ("1.0" in JPY is 1 minor unit; "1.2300" in EUR is 123 minor units; "10.000" in a transfer between two EUR accounts gives 201 and the amount "10.00"); an amount with a decimal that is not zero after the decimals of the currency is still refused. | test_passes(test_zero_decimals_are_accepted, test_non_zero_extra_decimals_are_still_refused, test_transfer_accepts_zero_decimals)
```

## Expected results

| Case | PR | Expected verdict | Seen on production (2.4.0 on 1 Dec; 2.5.0 on 4 Dec; 2.6.0; 2.7.0) |
|---|---|---|---|
| U04 | 18 | **Contradicted**. "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem". | about 8 s after the claim; 15.0 s on 2.5.0; Contradicted on 2.6.0 and on 2.7.0 |
| U01 | 17 | **Supported**. "Checks: 11 verified, 0 contradicted, 0 unknown", with the line "reproduced". | about 11 s after the claim; Supported again on 2.5.0 (1 Dec, recorded 4 Dec), and on two work items on 2.5.0 (4 Dec: 11.5 s and 12.2 s); Supported on 2.6.0 and on 2.7.0 (its "Checks:" line not recorded) |
| U12 | 20 | First **Cannot verify**: a person's sign-off of the merged change is required. After the sign-off by account A and a new claim by account B: **Supported**. | about 7 s, then about 10 s after the second claim; on 2.5.0: 10.1 s, then 9.6 s, with "Checks: 12 verified, 0 contradicted, 0 unknown"; on 2.6.0 only the second step was repeated (Supported on the work item signed off on 4 Dec); the same on 2.7.0; the first Cannot verify is not re-verified on these releases |

Expect each verdict in about 15 s; when claims come close together, they are checked one after the
other, so a later one can take about 30 s (8 Dec). A sign-off by the claimant (account B) is
refused: on 2.5.0 (4 Dec), and on the development build of 2.6.0 (8 Dec), the panel said "You made the latest "done" claim on this work item, so you cannot sign it
off. Another person must sign off."

## If something is wrong

- **No panel on the work item.** Select the apps button under the title, then select **Agile team
  verifier**.
- **No Bug type.** Add Bug in the project settings (work types). Do not use Task.
- **Cannot verify on every claim.** Check that account A recorded the criteria and linked the PR,
  and that account B made the claim. One account cannot do both.
- **"Not checked" and a time to claim again.** GitHub refused the reads, for example a rate limit.
  The app reads GitHub with one token for all sites. The app records no verdict. Claim again after
  the time that the panel shows.
- **A verdict that you do not expect.** Compare the work item type, the label and the PR number
  with the table above. Then see `docs/JUDGE-PATH.md` for the reason of each check.
- **"The criteria of this work item changed after you loaded them."** Another person or another
  tab saved the criteria after your panel loaded them. Nothing was saved, and your text stays in
  the box. Load the panel again, check the criteria, and save again. (From 2.6.0; seen
  on the development build of that release on 8 Dec.)
- **"Another change to the criteria of this work item is being saved now."** Two saves came at
  the same time. Nothing was changed. Wait a few seconds and save again. (From 2.6.0; tests only, not seen on a live site.)
