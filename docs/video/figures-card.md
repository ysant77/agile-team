# Figures card (shot 10)

Text for one image, 16:9. Use the lines and the table as they are; do not round and do not drop
the misses.

---

**Measured on blind case sets** (cases that a separate writer made; run locally with a simulated
GitHub and Jira)

| Blind set | Scored | Right (with the reason) | Wrong changes passed | Correct changes blocked |
|---|---|---|---|---|
| 6 | 16 | 13 (12) | 2 | 0 of 6 |
| 7 | 19 | 16 (15) | 2 | 1 of 8 |
| 8 | 22 | 18 (18) | 4 | 0 of 8 |
| 9 | 24 | 19 (19) | 4 | 1 of 9 |

Of 30 wrong changes with green CI, the app stopped **18** and passed **12**.

Still passed: weak tests, and harmful changes that no test exercises.

*Set 9: the one blocked change is the money rule; the owner ruled it the intended answer.*
*A model reviewer as a gate caught 0 of 4 unsafe cases; it gives advice only.*

---

Sources: `benchmark/RESULTS-6.md` to `benchmark/RESULTS-9.md`; `docs/SUBMISSION.md`; rows 9, 22
and 24 of `docs/CLAIM-REGISTER.md`.

Image: `docs/video/cards/figures-card.png` (1920x1080), made by `node scripts/render-cards.mjs`.
