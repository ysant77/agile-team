# Figures card (shot 9 of the shot list, draft 2 of 7 Dec)

Text for one image, 16:9. Use the lines as they are; do not round and do not drop the misses.
The full table (sets 6 to 9, and the three counts of set 9: 18 by the scoring script, 19 with the
hand correction of Z04, 20 by the owner's ruling on Z14) is in `docs/SUBMISSION.md`.

---
**Results on blind case sets**

{18 of 24} set 9, by the automated scorer
{19 of 24} set 9, with one documented hand correction
{4 of 24} set 9: wrong changes that got Supported (unsafe)

{18 of 30} selected green-CI cases in sets 6 to 9 did not get Supported; 12 of 30 did

*The 4 unsafe: weak tests, an unsafe output that no test exercises, a criterion changed after the commit.*
*18 of 30 is a count over several builds, not a pooled rate.*
*The app verifies after the merge. It does not block a merge.*
*16 expected verdicts in production smoke checks across versions, 3 on 2.6.0. Prepared cases, not an accuracy figure.*
---

Sources: `benchmark/RESULTS-6.md` to `benchmark/RESULTS-9.md`; `docs/SUBMISSION.md`; rows 7, 8, 19, 22
and 24 of `docs/CLAIM-REGISTER.md`.

Image: `docs/video/cards/figures-card.png` (1920x1080), made by `node scripts/render-cards.mjs`.

The line on the 16 expected verdicts is draft 5 wording (12 Dec). The owner has not yet approved it.
