# Run sheet: the second sitting (draft 2, 7 Dec 2026)

One page for the owner. It lists only what the cut of draft 2 still needs: shot 8, which is a
placeholder in draft 2, and three optional shots. The shots and the voice are in
`docs/VIDEO-SCRIPT.md`. The frame check is in `docs/video/RECORDING-PLAN.md`. The read-aloud sheet
for the voice is `docs/video/READ-ALOUD.md`. Tick each box on the day.

**The first sitting (4 Dec).** Captured: shots 1, 2, 3, 4, 5, 5a (a still picture) and 7. Not
captured: 6a, 7a and 8. All claims gave the expected verdicts (`docs/SUBMISSION.md`, Appendix B).

**Freeze.** The cut is frozen on 14 Dec. Plan no sitting on 13 Dec.

**Version (9 Dec; update 14 Dec).** Production ran 2.6.0 (built from 1b46672) from 8 Dec, ran
2.7.0 (built from b22f300) from 13 Dec, 13:41 SGT, ran 2.8.0 (built from b153382) from 13 Dec,
15:31 SGT, and runs 2.9.0 (built from b5fee96) from 14 Dec, 14:48 SGT; 2.7.0 changes only what the app stores, and 2.8.0 and 2.9.0 only the panel and monitor screens. A new claim on it
gives a verdict comment with names, not account ids. The verdict comments of 4 Dec on the same
work items still show account ids, so the rule below stays: no verdict comment in a frame.

## 1. Rules for every shot

- **Synthetic accounts only.** Use the demo accounts "Account A" and "Account B" and the demo site.
  No real name and no picture of a person.
- **Never in a frame:** an account id, the site name, an email address, a token or a password, a
  browser profile name, the browser address bar, a notification, or the labels and the coloured
  edge of the screen recorder.
- **Version.** Do not deploy for the sitting. Nothing goes to production until the owner approves
  a deploy. Write the version that the site shows in the private run notes.
- **Recorder.** Record the content area only, with `screencapture -v -V <seconds>`. Let each
  recording end by its time limit: if you stop it early, it discards the file.
- **After each shot.** Cut it into `video-footage/` (section 3). Look at each frame after each zoom
  or crop.
- **When a shot is not safe, omit it.** An optional shot that cannot meet these rules is cut. The
  main cut does not need it.

## 2. The shots

### Shot 8: the install on a fresh site (10 s; required; row 19)

The voice (draft 5, approved by the owner on 13 Dec): "Version 2.6.0, installed on a new site in our
own organization. The panel is open. No claim is made on this site."

The label (approved by the owner on 13 Dec): "Recorded on production 2.6.0, 9 Dec", at the bottom right, in the
same style as the label of shots 4, 5 and 5a. It is put on the footage in the cut, not on screen
during the recording.

Steps:

1. Make a new free site (or use a site that does not have the app). The administrator account
   must be a synthetic account. Do not sign in on camera.
2. Start the recording of the content area. Open the install link of the production app.
3. On the consent screen, pick the site and approve the scopes. If the site picker shows the site
   name, crop it out in the cut, or pick the site before the recording starts.
4. Open a new work item (work type Bug) and show the panel "Agile team verifier".
5. Stop by the time limit (give 60 s). In the cut, keep about 4 s of the consent screen (the
   scopes) and about 6 s of the panel.

Must be on the screen: the scopes of the consent screen; the panel on a new work item.

Must not be on the screen: the site name (in the picker, the Jira header or the URL); the email of
the administrator; the account menu; the browser address bar; the work item key of the private
site (crop the breadcrumb row).

### Shot 6a: one live Rovo advice action (20 s; optional; rows 1, 9, 35)

The voice: "Model advice is shown and is not counted in the verdict. As a gate on set 5, a model
reviewer caught 0 of the 4 unsafe cases that the code checks had passed, so it is advice only."

**On development only.** A reviewer agent was not verified on production (row 35). Use production
only if a new production run with a stored review exists before the sitting, and then write the
version in the run notes. If neither is possible, omit the shot.

Steps:

1. Not filmed: as account A, in Rovo chat, ask the Agile Code Reviewer to review pull request 21 on
   the T08 work item. Rovo chat shows the user's name, so do not record it. Write in the run notes
   whether a review is stored. If no review is stored, omit the shot.
2. Start the recording. As account B, comment `claim: done` on T08. Cut the wait.
3. Show the lozenge **Supported**, then scroll to "Advice from a model, not counted".
4. In the cut, hold "Advice from a model, not counted" for at least 4 s.

Must be on the screen: the verdict lozenge; the line "Advice from a model, not counted".

Must not be on the screen: the Rovo chat; the verdict comment (comments of 2.5.0 and older show account ids); the site
name; a label that says the shot is on production (it is on development).

### Shot 7a: the audit chain on the monitor page (15 s; optional; rows 15, 35)

The voice: "Every verdict, approval, link and sign-off is an event in a hash chain that the monitor
page checks."

Steps:

1. Start the recording. As account A, open the Apps menu and select **Agile team monitor**.
2. Show only the section "Audit chain" and its line "Chain verified to seq N".
3. Stop by the time limit (give 40 s).

Must be on the screen: "Audit chain" and "Chain verified to seq N".

Must not be on the screen: the section "Human decisions on arbitration cases" (it shows account
ids); the site name; the account menu. If the page cannot be framed without these, omit the shot.
Do not say that the chain is tamper-proof.

### Optional PROV shot: the record of one work item (8 s to 10 s; optional; row 45)

The voice, if the shot is used: "The audit chain of one work item can be exported as a W3C PROV
document: a record of what the app recorded, not a proof of correctness."

**From the replay data only.** The export is not reachable in the app yet, and it was not run on a
live site (row 45). Do not show it as a feature of the app. The source label is "replay data, not
in the app". This shot is not in `docs/video/shots.json`: if the owner wants it, add it to the
manifest, the shot list, the voice script and the checklist first, in the same change.

Steps:

1. In a terminal with a large font and a dark theme, at the top of the repository, run:

   ```bash
   node --input-type=module -e "import {readFileSync} from 'node:fs'; import {CASES,fixturePath,recordedFetch,runCase} from './scripts/judge-live.mjs'; import {provExport,checkProv} from './src/prov-export.js'; const {audit}=await runCase('U12',recordedFetch(JSON.parse(readFileSync(fixturePath('U12'),'utf8')).responses)); const d=provExport({issueKey:CASES.U12.key,events:audit}); for (const r of Object.values(d.wasDerivedFrom)) if (!/check-/.test(r['prov:usedEntity'])) console.log(r['prov:generatedEntity'],'derived from',r['prov:usedEntity']); console.log('checker:',checkProv(d).ok?'ok (the form of the graph only)':'problems')" 2>/dev/null
   ```

2. Record the terminal for 10 s. In the cut, crop to the output lines.

Must be on the screen: the lines "verdict ... derived from evidence ..." and the checker line "ok
(the form of the graph only)"; the label "replay data, not in the app".

Must not be on the screen: the shell prompt (it can show the user name and the machine name); a
home folder path; any other window.

## 3. The cut (after the sitting)

1. Put the raw recordings in `video-footage/` and write their segments in
   `video-footage/segments.json` (`docs/video/segments.example.json` shows the form). Crop out the
   recorder labels, the browser header row and the Jira breadcrumb row.
2. Run `node scripts/cut-shots.mjs --check`, then `node scripts/cut-shots.mjs`. The check also
   checks the edit plan of the manifest: the opening of shot 1 and the zoom of shots 2 and 4.
3. Put one voice file for each shot in `video-footage/` (`voice-01.m4a` and so on). The owner's own
   voice is preferred (`docs/video/RECORDING-PLAN.md`, "The voice").
4. Run `node scripts/final-cut.mjs --check`, then `node scripts/final-cut.mjs`. The build sets the
   voice to -16 LUFS, writes `video-build/captions.srt`, and prints the length, the loudness and
   the longest time with no voice.
5. Do the frame check on each frame of the cut. Tick `docs/video/SHOT-TO-CLAIM-CHECKLIST.md`.
6. Publish only with the owner's approval.
