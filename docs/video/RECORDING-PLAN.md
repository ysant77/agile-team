# Recording plan: one sitting (30 Nov 2026; updated 4 Dec for the fourth shot list; voice and length updated 7 Dec for draft 2)

For the shot list in `docs/VIDEO-SCRIPT.md` (fourth version, 4 Dec, about 3:30). The shot numbers
here are the shot numbers there. The one-page run sheet for the day is `docs/video/RUN-SHEET.md`.
Two people, two windows:

- **Account A** (the product owner): the lead, in the lead's browser. Account A installs the app if
  it is the site administrator, records the criteria, links the pull requests, signs off, asks the
  Agile Code Reviewer for the T08 review (shot 6a), and opens the monitor page (shot 7a).
- **Account B** (the claimant): the owner, in a second, separate window (a second browser profile
  or a private window). The owner records the screen. Account B writes every `claim: done` and
  presses the refused sign-off (shot 5a).

Both accounts are on the same Jira site, with the work type Bug. Use demo accounts whose names may
be shown: since production 2.5.0 the panel shows display names, and since the 8 Dec production
release (1b46672) the verdict comment does too.

## Order of the sitting (about 60 minutes)

| Step | Who | What | Filmed |
|---|---|---|---|
| 1 | Owner | Start the screen recording of the browser content area only (not the address bar, not the desktop). | - |
| 2 | Account A | Make the work items in the table below (keys left blank: write them in). Set up U04, U12 and T08: AC line, **Save and record**, link the pull request. Do not claim yet. Leave U01 without setup. | No |
| 3 | Account A | T08 check (for shot 6a): in Rovo chat, ask the Agile Code Reviewer to review pull request 21 on the T08 work item. Write in the run notes whether a review is stored. If no review is stored, shot 6a is cut. | No |
| 4 | Account B | Shots 1 and 2: show pull request 18 merged with its green CI check; `claim: done` on U04; cut to **Contradicted**; show "Why". | Shots 1, 2 |
| 5 | Account A, then B | Shot 3: on U01, paste the AC line, **Save and record**, link pull request 17 with a reason. Account B comments `claim: done`. | Shot 3 |
| 6 | Account B | Shot 4: the U01 panel at **Supported**, the line "reproduced", "Checks: 11 verified, 0 contradicted, 0 unknown", then "Not checked: whether the test covers every case of the criterion." | Shot 4 |
| 7 | Account B, then A, then B | Shot 5 on U12: B claims (**Cannot verify**); for shot 5a, B presses **Sign off the merged change** (only if the refusal shows; else cut 5a); A signs off; B claims again (**Supported**). | Shots 5, 5a |
| 8 | Account B | Shot 6a (only if step 3 stored a review): `claim: done` on T08; scroll to "Advice from a model, not counted". | Shot 6a |
| 9 | Account B | Shot 7: the sample work item; **Show sample: Contradicted (case U04)**, then **Close the sample**. | Shot 7 |
| 10 | Account A | Shot 7a (only if captured live): the Apps menu, **Agile team monitor**, "Audit chain". | Shot 7a |
| 11 | Site administrator, on a site that does not have the app | Shot 8: open the install link, pick the site, approve the scopes; open a new work item and show the panel. If that site is not ready, record shot 8 first on a new site and keep the rest. | Shot 8 |
| 12 | Owner | Stop the recording. Write the run notes: version, keys, each verdict, any text that was different. | - |

Shots 6, 9 and 10 are cards; they are not filmed.

## Work items to prepare (account A)

The AC line of each case is in `docs/JUDGE-PATH.md`, "The AC line of each case"; paste it as it is.

| Case | Key (write in) | Type | Label | Pull request | Expected verdict | Shot |
|---|---|---|---|---|---|---|
| U04 | `______` | Bug | none | 18 | Contradicted | 1, 2 |
| U01 | `______` | Bug | none | 17 (linked on camera) | Supported, 11 checks, line "reproduced" | 3, 4 |
| U12 | `______` | Bug | `money_semantics` | 20 | Cannot verify, then Supported after the sign-off | 5, 5a |
| T08 | `______` | Story | none | 21 | Supported, with advice not counted | 6a (only if captured live) |
| Sample | `______` | any | none | none (no setup) | no verdict; the sample only | 7 |

Do not use work items that already have verdicts: a new claim on a work item with an old sign-off
is Supported at once. U04 and U12 were seen on production 2.4.0 only; check them on 2.5.0 before
the sitting. (Done: both were seen on 2.5.0 on 4 Dec, and again on the 8 Dec production release.)

## What to cut

- The wait between `claim: done` and the verdict (about 15 s).
- Typing: start the cut when the AC line is already in the box, or speed the typing up.
- Page loads, sign-in screens and any menu that shows a profile or an email address.
- Any frame from the frame check below that cannot be framed out.
- Shots 5a, 6a and 7a unless they are captured live (`docs/VIDEO-SCRIPT.md`, "Conditional shots").

## Frame check (each frame of the cut)

- **Account ids.** Since production 2.5.0 the panel shows display names. The verdict comment
  shows names only from PR 157, which is in the 8 Dec production release (1b46672) and not in
  2.5.0. Comments made on 2.5.0 or earlier keep their account ids. Check each verdict line
  on the recording site before the sitting. On production 2.4.0 and older versions the
  verdict lines show account ids: "acs_recorded: ... (audit seq N, by
  ...)", "pr_link: PR #N linked by ...", "human_signoff: ... signed off by ...". Frame the verdict
  so that these lines are not in the shot, or cover them in the edit.
- **The verdict comment** on the work item lists every check with the same account ids. Show only
  its first line ("Team lead verifier: claim "done" on ... is ...").
- **The monitor page** can show account ids in "Human decisions on arbitration cases" ("By (account
  id)"). Show only "Audit chain".
- **Names.** "linked by" and "Signed off by" show a real name and picture: demo accounts only.
- **The consent screen** of the install (shot 8) and the Jira header can show the site name. Only
  the demo site may be shown.
- **Rovo chat** (step 3) is not filmed; it shows the user's name.
- No frame shows an email address, a token, a browser profile name or the browser address bar.
- No third-party logo or trademark other than the Jira and GitHub screens that the app runs on; no
  music unless it is free to use or we have permission.
- The cards are `docs/video/cards/*.png`; they have no logo.

## The voice

- **The owner's own voice is preferred.** A machine voice is a stand-in for the drafts only. Draft 2
  of 7 Dec uses a machine voice, and it is marked DRAFT.
- Read `docs/video/READ-ALOUD.md`: the plain lines of each shot with its time window. It is made
  from `docs/VIDEO-SCRIPT.md` and `docs/video/shots.json` (`node scripts/final-cut.mjs --read-aloud`).
  Do not add words: each sentence is a row of the claim register.
- Record one file for each shot (`voice-01.m4a` and so on) in a quiet room, 20 cm to 30 cm from the
  microphone. Each file ends 1 s to 2 s before the end of its shot, so that no time with no voice is
  longer than 3 s.
- The build sets each voice to the loudness of the manifest, about -16 LUFS (integrated), with a true
  peak of -1.5 dB. It prints the loudness of the cut; check that it is from -17 to -15 LUFS.
- No music.

## Length check

Main cut (shots 1 to 10) 3:19. With shot 5a: 3:25. With 5a, 6a and 7a: 4:00. The target is about
3:30. The limit is less than 5 minutes; stop at 4:45 at the latest.
