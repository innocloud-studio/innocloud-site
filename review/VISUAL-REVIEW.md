# Visual review (AD-08)

38 captures of 6 routes at 1280x800 and 375x812 (`visual-review.ts` against `wrangler dev`, production build), plus dark mode, the open phone menu and the form's error and failure states. Screenshots are regenerated on demand and not committed.

## Probe flags
- `no [data-scene] on /` at 1280 and 375: **left as is, intentional.** A studio's home page is a list of real work and plain answers; a scroll scene would add motion with nothing to explain, and the brief asked for restraint.

## Inspection log
All 38 were read on the first capture. After the polish pass the changed areas were re-shot and re-read (folds, footers, affected full pages). P7 was applied last and confirmed by measuring the gap at both widths and re-reading the `/contact` 1280 fold. "P1".."P8" point to the polish pass below.

| Route | Viewport | Part | Verdict |
|---|---|---|---|
| `/` | 1280 | fold | ok after P1, P2, P3 |
| `/` | 1280 | footer | ok after P5 |
| `/` | 1280 | full | ok after P4; see note on the church capture |
| `/` | 375 | fold | ok after P3; see note on the headline |
| `/` | 375 | footer | ok after P5 |
| `/` | 375 | full | ok |
| `/work` | 1280 | fold | ok after P6 |
| `/work` | 1280 | footer | ok after P5 |
| `/work` | 1280 | full | ok; see note on the church capture |
| `/work` | 375 | fold | ok |
| `/work` | 375 | footer | ok after P5 |
| `/work` | 375 | full | ok; text inside the captures is small at this width, as thumbnails are |
| `/services` | 1280 | fold | ok after P6 |
| `/services` | 1280 | footer | ok after P5 |
| `/services` | 1280 | full | ok after P4 |
| `/services` | 375 | fold | ok |
| `/services` | 375 | footer | ok after P5 |
| `/services` | 375 | full | ok; the comparison table restacks cleanly |
| `/about` | 1280 | fold | ok |
| `/about` | 1280 | footer | ok after P5 |
| `/about` | 1280 | full | ok |
| `/about` | 375 | fold | ok |
| `/about` | 375 | footer | ok after P5 |
| `/about` | 375 | full | ok |
| `/contact` | 1280 | fold | ok after P6, P7 |
| `/contact` | 1280 | tool | ok |
| `/contact` | 1280 | footer | ok after P5 |
| `/contact` | 1280 | full | ok after P7 |
| `/contact` | 375 | fold | ok |
| `/contact` | 375 | tool | ok |
| `/contact` | 375 | footer | ok after P5 |
| `/contact` | 375 | full | ok |
| `/privacy` | 1280 | fold | ok after P6 |
| `/privacy` | 1280 | footer | ok after P5 |
| `/privacy` | 1280 | full | ok after P6 |
| `/privacy` | 375 | fold | ok |
| `/privacy` | 375 | footer | ok after P5 |
| `/privacy` | 375 | full | ok |
| dark: `/`, `/contact`, `/services` | 1280, 375 | fold | ok; accent, hairlines and muted text stay legible |
| menu | 375 | open | ok after P8 |
| form | 375 | errors, not sent | ok; each error sits under its field, and the failure offers a ready-made email |

Notes
- The St. Mary & St. George capture is that site's real first screen at 1280x800, so the next section's heading is cut by the frame. Kept: it is not staged.
- At 375px the headline wraps "built by / hand". Forcing the phrase onto its own line adds a third line and pushes the proof block below the fold.

## Polish pass
| # | Flaw | Fix | Checked on |
|---|---|---|---|
| P1 | 1280 headline split "built by / hand" | from 80rem the copy spans 8 columns and breaks at the comma (`.hero__line`) | `home-1280-fold` |
| P2 | 1280 home fold ended in an empty band | hero bottom padding `--space-7` from 80rem, so "Selected work" shows whole | `home-1280-fold` |
| P3 | "Pittsburgh" three times in one desktop fold | kicker is now "Design and edge engineering" | `home-1280-fold`, `home-375-fold` |
| P4 | engagement footnotes at different heights | equal-height columns, footnote pinned to the bottom | `home-1280-full`, `services-1280-full` |
| P5 | footer links unevenly spaced, short of the right edge, "Privacy" orphaned on phones | link padding instead of wide gaps, right-aligned from 48rem | footers at both widths |
| P6 | one-paragraph page intros off the heading's baseline | `align-self: last baseline` | `work`, `contact`, `privacy` at 1280 |
| P7 | "Your inquiry" crowded the first label | form margin `--space-6` (measured 32px gap) | `contact-1280-fold` |
| P8 | open menu cut through the text behind it | the menu fills the page below the header | open menu at 375 |
