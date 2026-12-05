# Run sheet: the recording sitting (about 45 minutes; 4 Dec 2026)

One page for the owner's sitting. The shots and the voice are in `docs/VIDEO-SCRIPT.md`; the full
plan and the frame check are in `docs/video/RECORDING-PLAN.md`. Tick each box on the day.

**Result of the sitting (4 Dec).** Captured: shots 1, 2, 3, 4, 5, 5a (as a still picture, not a
clip) and 7. Not captured: 6a, 7a and 8 (the app was already installed on the site, so the install
was not recorded). The final voice is not recorded. All claims gave the expected verdicts; the
results are in `docs/SUBMISSION.md`, Appendix B.

**Recorder limit.** If you stop the macOS screen recorder early, it discards the file. Let each
recording end by its time limit, then trim the clip.

**Version.** Record on production 2.5.0. Do not deploy before or during the sitting. Nothing new
goes to production until the owner approves a deploy. The comment-name change (PR 157: the verdict
comment shows a name or a role word, not an account id) is on `main` but **not on production
2.5.0**. On 2.5.0 the panel shows display names, but the verdict comment still shows account ids.

## 1. Pre-flight (10 minutes, before the recording starts)

- [ ] **Two accounts on one site.** Account A records, links and signs off. Account B claims. Use
  two windows: a second browser profile or a private window for account B.
- [ ] **Neutral display names.** In the profile of each account, set the full name to a neutral
  name, for example "Account A" and "Account B". No real name, no picture of a person.
- [ ] **Work type Bug.** The project has the work type Bug. If not, add it in the project settings
  (work types). Do not use Task: a Task skips the reproduction check.
- [ ] **The app.** The app is installed and the panel opens on a work item. If the panel is not on
  the work item, select the apps button under the title and select Agile team verifier.
- [ ] **Version.** Write the app version that the site shows. It must be 2.5.0.
- [ ] **New work items.** Make the work items of `docs/video/RECORDING-PLAN.md` ("Work items to
  prepare"): U04, U01, U12 (label `money_semantics`), the sample item, and T08 only if shot 6a is
  tried. Use new work items with no old verdict and no old sign-off.
- [ ] **Setup by account A.** On U04 and U12: paste the AC line, press **Save and record**, link
  the pull request (18 and 20) with a reason. Leave U01 without setup: it is set up on camera.
- [ ] **Private text off the screen.** Record the browser content area only. Check that no frame
  shows: the address bar, the site name in the Jira header, an email address, a token, a browser
  profile name, a work item key of a private site, or a notification with a person's name.
- [ ] **Comment lines.** The verdict comment on 2.5.0 lists account ids. Plan to show only its
  first line ("Team lead verifier: claim "done" on ... is ...").
- [ ] **Cards ready.** `docs/video/cards/advice-card.png` (shot 6), `figures-card.png` (shot 9)
  and `end-card.png` (shot 10). They are not filmed.

## 2. The sitting, in shot order (30 minutes)

Cut each wait: a verdict comes about 15 s after the claim.

| Shot | Who | Do | Expect | Done |
|---|---|---|---|---|
| 1 | B | Show pull request 18 merged with its green CI check. Comment `claim: done` on U04. | Lozenge **Contradicted** | [x] captured |
| 2 | B | Show the U04 panel at "Verdict" and "Why". | "Why: test_transfer_accepts_a_typed_account_number passes on base, so it does not reproduce the problem" | [x] captured |
| 3 | A, then B | On U01: paste the AC line, **Save and record**, link PR 17 with a reason. B comments `claim: done`. | The AC and the link in the panel | [x] captured |
| 4 | B | Show the U01 panel. | **Supported**; the line "reproduced"; "Checks: 11 verified, 0 contradicted, 0 unknown" | [x] captured |
| 5 | B, A, B | B comments `claim: done` on U12. A presses **Sign off the merged change** with a reason. B comments `claim: done` again. | **Cannot verify** ("a person's sign-off of the merged change is required"), then **Supported** | [x] captured |
| 5a | B | Only if captured live; else cut. Before A's sign-off, B presses **Sign off the merged change**. | The panel refuses it | [x] still picture |
| 6a | B | Only if captured live; else cut. `claim: done` on T08 after a stored review. | "Advice from a model, not counted" | [ ] not captured |
| 7 | B | On the sample item: **Show sample: Contradicted (case U04)**, then **Close the sample**. | The warning, then the panel as before | [x] captured |
| 7a | A | Only if captured live; else cut. Apps menu, **Agile team monitor**, "Audit chain" only. | "Chain verified to seq N" | [ ] not captured |
| 8 | Administrator | On a site without the app: install link, pick the site, approve the scopes, open the panel. | The panel on a new work item | [ ] not captured |

Shots 6, 9 and 10 are cards.

## 3. Run notes (5 minutes, right after the sitting)

Write the run notes in a private file, not in the repository: they hold the site and the work
item keys. For each claim write:

- the date, the app version (2.5.0) and the case (U04, U01, U12, T08);
- the verdict and the time from the claim to the verdict comment;
- the "Checks:" line (verified, contradicted, unknown);
- any panel text that is different from `docs/VIDEO-SCRIPT.md`;
- which of shots 5a, 6a and 7a were captured.

**The repeat of U04 and U12 on 2.5.0.** Done on 4 Dec: U04 Contradicted, U12 Cannot verify, then
Supported, as expected (rows 19 and 23 and `docs/SUBMISSION.md`, Appendix B, are updated). Shots
1, 2 and 5 were the first claims of U04 and U12 on production 2.5.0 (before, seen on 2.4.0 only). After the sitting, give the lead the verdicts,
times and "Checks:" lines without keys or site names. The lead then updates claim register rows
19 and 23 and `docs/SUBMISSION.md`, Appendix B. If a verdict is not the expected one, stop and
report it before the edit.

## 4. The cut (after the sitting)

### 4.1 Record and cut the live shots

The recorder:

- Record with `screencapture -v -V <seconds>`. Let each recording end by its time limit. If you
  stop it early, it discards the file. Give a limit a little longer than the shot needs.
- Record the page area only, not the full screen.
- In the cut, crop out the browser header row and the Jira breadcrumb row. They can show the site
  name and the work item key.
- Do not show the verdict comment of 2.5.0: it shows account ids. Show the panel.

The cut of the live shots is one command. It makes the files `shot-NN.mp4` that step 4.2 reads.

1. Put the raw recordings and the still pictures in `video-footage/`.
2. Copy `docs/video/segments.example.json` to `video-footage/segments.json`. For each shot, write
   its segments: the clip (or the still picture), the start and the length in seconds, the crop
   (`w:h:x:y` in the pixels of the clip, or the name of a preset) and the pad colour. Put your crop
   presets in this file, not in the repository. A Retina recording has two pixels for each screen
   point.
3. Run `node scripts/cut-shots.mjs --check`. It checks that each shot is a live shot of the
   manifest, that each clip exists, that each segment is inside its clip and each crop inside the
   frame, and that no `.mov` or `.m4v` of the same shot is in the folder (`final-cut.mjs` would take
   it first). It prints the total of each shot against the target of the manifest.
4. Run `node scripts/cut-shots.mjs` (or `--only 2,5a` for some shots). Each segment is cropped,
   scaled into 1920x1080 on the pad colour, and the segments are joined. The files have no sound;
   the voice comes in step 4.2. A re-cut after a review is a change of `segments.json` and the
   same command.

### 4.2 Build the cut

One command builds the 3:30 cut from the shot manifest `docs/video/shots.json` (same shot order
as this sheet). It needs ffmpeg and ffprobe.

1. Put the clips in the folder `video-footage/` at the top of the repository. Git ignores this
   folder and `video-build/`. Clip names: `shot-01.mov` to `shot-08.mov` (also `.mp4` or `.m4v`),
   and `shot-05a`, `shot-06a`, `shot-07a` only if captured. Trim each wait before you copy a clip.
2. Put one voice file for each shot in the same folder: `voice-01.m4a` to `voice-10.m4a` (also
   `.wav`, `.aiff` or `.mp3`), and `voice-05a` and so on for a captured optional shot. Read the
   sentence of `docs/VIDEO-SCRIPT.md`, "The voice, as one script".
3. Run `node scripts/final-cut.mjs --check`. It lists each missing clip, each missing voice file,
   a shot with no claim row, and a total over 3:30 plus 10 s. Fix each line, then run
   `node scripts/final-cut.mjs`. The result is `video-build/final-cut.mp4` with a caption track,
   and `video-build/captions.srt` for the YouTube upload.

Before the sitting, `node scripts/final-cut.mjs --draft` builds a timing draft
(`video-build/draft-timing-NOT-EVIDENCE.mp4`). Each live shot that is not recorded is a grey frame
marked "DRAFT, NOT EVIDENCE". Never upload the draft. The ffmpeg on this machine has no text
filter, so the captions are a sidecar file and a soft track, not burned in. A captured optional
shot makes the cut longer than 3:40 and the build stops; to keep it, cut other waits, or set
`--max-seconds` (less than 300) after the owner agrees.
