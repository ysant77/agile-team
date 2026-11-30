# Recording plan: one sitting (30 Nov 2026)

For the shot list in `docs/VIDEO-SCRIPT.md` (third version). Two people, two windows:

- **Account A** (the product owner): the lead, in the lead's browser. Account A installs the app if
  it is the site administrator, records the criteria, links the pull requests, signs off, asks the
  Agile Code Reviewer for the T08 review, and opens the monitor page.
- **Account B** (the claimant): the owner, in a second, separate window (a second browser profile
  or a private window). The owner records the screen. Account B writes every `claim: done` and
  presses the refused sign-off.

Both accounts are on the same Jira site. Use demo accounts whose names may be shown: the panel
shows the name and the picture after "linked by" and "Signed off by".

## Order of the sitting (about 60 minutes)

| Step | Who | What | Filmed |
|---|---|---|---|
| 1 | Owner | Start the screen recording of the browser content area only (not the address bar, not the desktop). | - |
| 2 | Site administrator (A or B) | Shot 2: open the installation link, pick the site, approve the scopes. If account A installs, the owner records the lead's window for this step. | Shot 2 |
| 3 | Account A | Make the work items in the table below (keys left blank: write them in). Do not claim yet. | No |
| 4 | Account A | Shot 3: on U01, paste the AC line and press **Save and record**; link pull request 17 with a reason. Show pull request 17 in a second tab first. | Shot 3 |
| 5 | Account A | Set up U04, U12 and T08 the same way (AC line, **Save and record**, link the pull request). | No |
| 6 | Account A | T08 check (for shot 11): in Rovo chat, ask the Agile Code Reviewer to review pull request 21 on the T08 work item. Write in the run notes whether a review is stored ("Reviews (not verified)" in the panel). If Rovo is not on the site, or no review is stored, shot 11 is cut. | No |
| 7 | Account B | Shots 4 and 5: `claim: done` on U01; wait for the verdict (cut the wait); scroll the panel. | Shots 4, 5 |
| 8 | Account B | Shot 6: `claim: done` on U04. | Shot 6 |
| 9 | Account B, then A, then B | Shots 7 to 10 on U12: claim; B presses sign-off and is refused; A signs off; B claims again. | Shots 7-10 |
| 10 | Account B | Shot 11 (only if step 6 stored a review): `claim: done` on T08; scroll to the advice. | Shot 11 |
| 11 | Account A | Shot 12: the Apps menu, **Agile team monitor**, "Audit chain". | Shot 12 |
| 12 | Account B | Shot 13 (only on a version with the sample button): the sample work item; **Show sample: Contradicted (case U04)**, then **Close the sample**. | Shot 13 |
| 13 | Account B | Shot 14 (second half): the U01 panel at "Never checked by the code checks". | Shot 14 |
| 14 | Owner | Stop the recording. Write the run notes: version, keys, each verdict, any text that was different. | - |

## Work items to prepare (account A)

The AC line of each case is in `docs/JUDGE-PATH.md`, "The AC line of each case"; paste it as it is.

| Case | Key (write in) | Type | Label | Pull request | Expected verdict | Shot |
|---|---|---|---|---|---|---|
| U01 | `______` | Bug | none | 17 | Supported | 3, 4, 5, 14 |
| U04 | `______` | Bug | none | 18 | Contradicted | 6 |
| U12 | `______` | Bug | `money_semantics` | 20 | Cannot verify, then Supported after the sign-off | 7-10 |
| T08 | `______` | Story | none | 21 | Supported, with advice not counted | 11 (conditional) |
| Sample | `______` | any | none | none (no setup) | no verdict; the sample only | 13 (conditional) |
| Person check (fallback) | `______` | Bug | none | 18, linked by **account B** | Cannot verify | fallback after shot 4 |

Do not use work items that already have verdicts: a new claim on a work item with an old sign-off
is Supported at once.

## What to cut

- The wait between `claim: done` and the verdict (about 15 s).
- Typing: start the cut when the AC line is already in the box, or speed the typing up.
- Page loads, sign-in screens and any menu that shows a profile or an email address.
- Any frame from the frame check below that cannot be framed out.
- Shot 11 and shot 13 when their condition fails (fallbacks in `docs/VIDEO-SCRIPT.md`).

## Frame check (each frame of the cut)

- **Account ids.** On a version with names in the verdict reasons (not deployed on 30 Nov), the panel
  shows names in these lines and only the verdict comment keeps the ids. On 5.20.0 and 2.3.0 the
  verdict lines show account ids: "acs_recorded: ... (audit seq N, by
  ...)", "pr_link: PR #N linked by ...", "human_signoff: ... signed off by ...". Frame the verdict
  so that these lines are not in the shot, or cover them in the edit.
- **The verdict comment** on the work item lists every check with the same account ids. Show only
  its first line ("Team lead verifier: claim "done" on ... is ...").
- **The monitor page** can show account ids in "Human decisions on arbitration cases" ("By (account
  id)"). Show only "Audit chain".
- **Names.** "linked by" and "Signed off by" show a real name and picture: demo accounts only.
- **The consent screen** of the install (shot 2) and the Jira header can show the site name. Only
  the demo site may be shown.
- **Rovo chat** (step 6) is not filmed; it shows the user's name.
- No frame shows an email address, a token, a browser profile name or the browser address bar.
- No third-party logo or trademark other than the Jira and GitHub screens that the app runs on; no
  music unless it is free to use or we have permission.
- The cards are `docs/video/cards/*.png`; they have no logo.

## Length check

Full cut 4:38. Without shot 11: 4:18. Without shot 13: 4:23. Without both, plus the person-check
fallback: 4:23. The limit is less than 5 minutes; stop at 4:45 at the latest.
