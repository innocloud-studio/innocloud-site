# Visual review (AD-08)

Captured 42 screenshots of 6 route(s) at 1280x800 and 375x812 from http://127.0.0.1:8795.

## Probe flags
- AD-06 sticky inside a scene below 768px (`/` at 375): `div.draft__stage`. Kept on purpose, see Pass 7.

The first Pass 2 run raised one flag, AD-06 stacked text on the drafting table: the page layer and the drawer layer met on the same line. Q8 fixed it, and the run above is clean.

## Pass 8 — launch audit polish (2026-12-15)

Copy, naming and structured data, plus two layout-visible changes: the home title block now leads with outcomes, and /about has a founders ledger. Captured at 1280x800 and 390x844 against `wrangler dev` (production build) with reduced motion, and read: `/` fold, studio block and opened FAQ answer, `/about` and `/contact` full page, `/services` and `/work` folds, and the footer. Zero console errors and no sideways scroll at either size. The gate result for this pass is in the PR description.

| # | Flaw | Fix | Checked on |
|---|---|---|---|
| Q45 | "Loads in about a second on a phone" overstated the measured speed: Lighthouse mobile (Slow 4G, 4x CPU, 375x812) gave LCP 1.35 to 1.65 s over three runs | the claim now reads "under 2 seconds on slow mobile data", with the measured score range as its support line | `lcp.mjs` run on the production build; `showcase.spec.ts` |
| Q46 | at 390px the proof line "Zero lock-in" broke between "Zero" and "lock-in" | the phrase is kept whole | `/` fold at 390 |
| Q47 | the founders ledger needed to sit under the intro without a new card row or a photo box | reuses the `principles` hairline ledger, no new CSS | `/about` at 1280 and 390 |

Not changed on purpose: the Specimen's four Lighthouse dials are fixed at 100, while the gate measured Best Practices at 96 on a local origin (the analytics beacon's refused request). Raised in the PR for the studio to decide.

## Pass 7 — pinned drafting table and menu sheet on phones (2026-12-14)

Asked for by the studio after testing on a real phone. The 42 captures were regenerated against `wrangler dev` (production build, port 8795) and read as contact sheets. Also read: the pinned table at 375x624, 375x667, 390x844 and 768x1024, and the open menu at 390x664 (light and dark), 375x667 (WebKit) and 667x375. Not re-checked on a physical phone.

| # | Flaw | Fix | Checked on |
|---|---|---|---|
| Q39 | on a phone one swipe passed all four beats | the stage holds under the header while the scroll walks four whole steps over a 200svh track, then releases | `mobile.spec.ts`: walk down and up in Chromium and WebKit |
| Q40 | the active step showed its text under a short tab name | its number and full name head the text; all four share one cell, so switching moves nothing, and the incoming one fades in | scene captures at 375 |
| Q41 | the sheet was taller than the screen left for it | the sheet is sized from the height the steps and words leave; under 360px wide or 39rem tall (52rem on a tablet) the layout is still, with tap steps, and stays so until the width changes, so a toolbar sliding away cannot start a pin | fit specs at six sizes; toolbar spec |
| Q42 | on a narrow sheet, panel headings clipped and two cursors sat on words | headings set closer, dials smaller and two cursor targets moved in below a 17.5rem sheet | cursor overlap test at 16 sizes |
| Q43 | the menu was a popover box, and closed with a snap on a real phone | a full-width sheet under the header that slides and fades both ways; "Menu" turns to "Close"; the page holds still and is inert behind it | menu specs, frame by frame |
| Q44 | on a phone turned sideways the menu cut its action in half | closer rows in windows under 30rem tall | 667x375 |

The AD-06 exception: below 768px AD-06 asks for a still scene with nothing sticky. The pin above bends that, for the studio's reason in Q39. The rest of AD-06 holds: one text at a time, and no scroll trap (two screens of track, released after beat 4). Reduced motion, small windows and no-script keep the still layout.

Notes on this pass
- In `home-375-full.png` the space under the table is the sticky track, which a full-page capture draws once.
- The QA gate fails one check, `console.errors`: the analytics beacon's request is refused on a `127.0.0.1` origin. CLS is 0.0000 at 375 and 1280.

## Pass 6 — menu, questions and the drafting table on phones (2026-12-14)

Asked for by the studio. Captured at 375x812 in Chromium (light and dark) and WebKit (iPhone 13 profile), against the local production build; the wide header was compared byte for byte with the previous deploy at 768 and 1280.

| # | Was | Now | Checked on |
|---|---|---|---|
| Q35 | the pill said "Preview full page", though a capture is a tall highlight, not the whole page | "Scroll preview"; "Back to top" once down | phone pill |
| Q36 | on phones the beats changed only on a tap, so the cursors rarely moved | below 64rem the table steps through its beats as the page scrolls it past | four beats in both engines, cursor overlap test |
| Q37 | the phone menu popped in over the whole page | the list slides from under the header and the page dims behind it | open menu, light and dark |
| Q38 | answers snapped open and shut | they open and close over 300ms | first answer in both engines, frame by frame |

Noted, not changed: beats on a phone are discrete steps, not a scrub and not pinned, so AD-06's still layout below 768px holds for layout though the beat now follows the scroll. Q38 animates grid rows, which R-BAN-08 forbids; the studio asked for it, and it runs only on a press.

## Pass 5 — preview on touchscreen laptops (2026-12-14)

Reported on a real Chromebook: resting the trackpad pointer on a preview did nothing. The pan was gated on `(hover: hover) and (pointer: fine)`, which is false there. Captured in emulation at 1366x768 (Chromium as a laptop and as a touch-first hybrid, reduced motion, WebKit); not re-captured on the Chromebook.

| # | Flaw | Fix | Checked on |
|---|---|---|---|
| Q32 | no hover pan on a touchscreen laptop | the pointer is read from each `pointerenter` (`mouse`, `pen`), not from media queries | hybrid rest, mid-glide, foot of page |
| Q33 | a click on the pill fell through to the client's site | the pill takes clicks: down, then back to top; it returns to full strength when pointed at | pill over the foot of the page reads "Back to top" |
| Q34 | reduced motion hid the pill, so the rest of the page could not be seen | the pill shows and jumps down and back; no glide, no rail | reduced motion rest and after one click |

## Pass 4 (2026-12-14): four builds, browser frames, new hero, comparison ledger, ink band

42 captures regenerated against `wrangler dev` (production build, port 8795), probes clean, read as contact sheets. Also read: hero, work, ledger and closing band in dark mode at 1280 and 375; the preview at rest, mid-pan and after a tap, in Chromium and in WebKit (iPhone 13 and desktop Safari profiles).

| # | Flaw (route, viewport, part) | Fix (file, token or value) | Checked in |
|---|---|---|---|
| Q26 | closing band rendered on the light page with unreadable text | its `.band` class was already the specimen's (`app/stage.css`), which positions it absolutely; renamed `.section--ink` | every route with the band, light and dark; `showcase.spec.ts` |
| Q27 | hero proof claims crowded, breaking "Client-/Owned" | proof grid `grid-column: 8 / -1`, hero copy `1 / span 7`, compound words held by `.nowrap` | `home-1280-fold`, `home-375-fold` |
| Q28 | preview rail could flash and drain on load | rail and fill carry transitions only while panning (`app/globals.css`) | `showcase.spec.ts` |
| Q29 | five resting underlines in the footer menu read as noise | footer menu links draw on hover only | footer captures at 375 and 1280 |
| Q30 | studio column of the ledger barely separated from the linen band in dark mode | dark `--color-card` `#22201c` → `#282520` | ledger, dark, 1280 and 375 |
| Q31 | the band's email link turned brick red on hover, about 2.5:1 on the ink | links in the band stay paper on hover (`app/globals.css`) | `showcase.spec.ts`, light and dark |

| Route | Viewport | Files | Verdict |
|---|---|---|---|
| `/` | 1280 | `screens/home-1280-{fold,full,footer,scene1-entry,scene1-mid}.png` | ok after Q26, Q27, Q29 |
| `/` | 375 | `screens/home-375-{fold,full,footer,scene1-entry,scene1-mid}.png` | ok after Q26, Q27, Q29 |
| `/work` | 1280, 375 | `screens/work-{1280,375}-{fold,full,footer}.png` | ok after Q26, Q29; nobody pictured in the previews but Mariam Kaldas, in their own portrait |
| `/services`, `/about` | 1280, 375 | `screens/{services,about}-*.png` | ok after Q26, Q29 |
| `/contact`, `/privacy` | 1280, 375 | `screens/{contact,privacy}-*.png` | ok after Q29 |

Notes on this pass
- AD-01 (one tonal shift): this pass has two, linen bands and one ink band. Asked for by the studio for tonal rhythm; still one accent, and no new hue.
- The capture script emulates no touch, so its 375 frames show the mouse label "Hover to scroll". Under phone emulation the pill reads "Preview full page" (`showcase.spec.ts`).
- The QA gate fails one check, `console.errors`: the analytics beacon's request is refused on a `127.0.0.1` origin.

## Pass 3 (2026-12-14): favicon, work order, cursors, header button

42 captures regenerated against `wrangler dev` (production build, port 8795), probes clean. Read as contact sheets, plus separate captures of the four beats (320, 375 and 1280; dark at 375 and 1280), the open phone menu and the dark header. The inspection table below is Pass 2's.

| # | Flaw (route, viewport, part) | Fix (file, token or value) | Checked in |
|---|---|---|---|
| Q18 | tab icon did not say whose site it was | "IC" drawn as paths on a 32-unit grid (`app/icon.svg`), rasters from `scripts/make-icons.mjs` | 16 and 32px on light and dark grounds |
| Q19 | a typographic card in the first work slot read as a missing image | Dragon's Den moved last (`lib/work.ts`); first shot on `/work` eager and out of the scroll settle | `home`, `work` full pages |
| Q20 | cursors drifted, and could rest part of the way across text | one target per beat in `app/stage.css`, reached by a timed ease-out glide, not scrubbed | four beats; `studio.spec.ts` at eight sizes and mid-beat |
| Q21 | header action was a faint outline | solid ink `.button--ink` | header and menu, light and dark |
| Q22 | ruler ticks and sheet grid competed with the type | `--color-grid-line`, `--color-ruler-tick`, fainter `--color-redline-faint` (site hairlines unchanged) | four beats, light and dark |
| Q23 | two letters in the tab icon (Q18) were cramped at 16px | replaced by a paper pillar and half arch on the accent red, no letters (`app/icon.svg`) | 16, 32 and the 180px touch icon on light and dark grounds |
| Q24 | the home heading named a different partner from the drafting table's cursors | "Zeke & Andrew" (`app/page.tsx`); the hero and title block keep father-and-son | `/` at 375 and 1280 |
| Q25 | the footer, share card, `llms.txt` and `/about` carried a different studio name from the header | "InnoCloud Web Studio" (`lib/site.ts`, `app/about/page.tsx`, `content/llms.txt`, `public/og.png`) | `/about`, footer and share card |

Notes on this pass
- AD-03 (one filled action per viewport): on `/` the header button and the hero button are both filled. Kept on purpose, as asked: ink anchors the navigation and redline stays the page's action.
- `home-1280-scene1-mid` can catch the cursors during their half-second glide. The settled frames are what the tests hold clear of text and dials.
- The QA gate fails one check, `console.errors`: the analytics beacon's request is refused on a `127.0.0.1` origin.

## Inspection log
Open every file. Verdict = `ok` or the flaw seen (spacing balance, type hierarchy, crop, contrast, consistency with `/`).

| Route | Viewport | Part | File | Verdict |
|---|---|---|---|---|
| `/` | 1280 | fold | `screens/home-1280-fold.png` | ok; unchanged from Pass 1 apart from the ink tick under the hero |
| `/` | 1280 | scene1-entry | `screens/home-1280-scene1-entry.png` | ok after Q1, Q2 |
| `/` | 1280 | scene1-mid | `screens/home-1280-scene1-mid.png` | ok after Q2, Q3; see note on the empty dials |
| `/` | 1280 | footer | `screens/home-1280-footer.png` | ok |
| `/` | 1280 | full | `screens/home-1280-full.png` | ok after Q9; see note on the blank track |
| `/` | 375 | fold | `screens/home-375-fold.png` | ok |
| `/` | 375 | scene1-entry | `screens/home-375-scene1-entry.png` | ok after Q1, Q5, Q12 |
| `/` | 375 | scene1-mid | `screens/home-375-scene1-mid.png` | ok after Q12; same as entry, the phone layout does not scrub |
| `/` | 375 | footer | `screens/home-375-footer.png` | ok |
| `/` | 375 | full | `screens/home-375-full.png` | ok after Q9, Q10, Q12; see note on the gap under the short path |
| `/work` | 1280 | fold | `screens/work-1280-fold.png` | ok |
| `/work` | 1280 | footer | `screens/work-1280-footer.png` | ok |
| `/work` | 1280 | full | `screens/work-1280-full.png` | ok; badges sit between the summary and the detail list |
| `/work` | 375 | fold | `screens/work-375-fold.png` | ok |
| `/work` | 375 | footer | `screens/work-375-footer.png` | ok |
| `/work` | 375 | full | `screens/work-375-full.png` | ok |
| `/services` | 1280 | fold | `screens/services-1280-fold.png` | ok |
| `/services` | 1280 | footer | `screens/services-1280-footer.png` | ok |
| `/services` | 1280 | full | `screens/services-1280-full.png` | ok |
| `/services` | 375 | fold | `screens/services-375-fold.png` | ok |
| `/services` | 375 | footer | `screens/services-375-footer.png` | ok |
| `/services` | 375 | full | `screens/services-375-full.png` | ok |
| `/about` | 1280 | fold | `screens/about-1280-fold.png` | ok |
| `/about` | 1280 | footer | `screens/about-1280-footer.png` | ok |
| `/about` | 1280 | full | `screens/about-1280-full.png` | ok |
| `/about` | 375 | fold | `screens/about-375-fold.png` | ok |
| `/about` | 375 | footer | `screens/about-375-footer.png` | ok |
| `/about` | 375 | full | `screens/about-375-full.png` | ok |
| `/contact` | 1280 | fold | `screens/contact-1280-fold.png` | ok; copy button sits beside the address |
| `/contact` | 1280 | tool | `screens/contact-1280-tool.png` | ok |
| `/contact` | 1280 | footer | `screens/contact-1280-footer.png` | ok |
| `/contact` | 1280 | full | `screens/contact-1280-full.png` | ok |
| `/contact` | 375 | fold | `screens/contact-375-fold.png` | ok |
| `/contact` | 375 | tool | `screens/contact-375-tool.png` | ok |
| `/contact` | 375 | footer | `screens/contact-375-footer.png` | ok; both copy buttons align with their addresses |
| `/contact` | 375 | full | `screens/contact-375-full.png` | ok |
| `/privacy` | 1280 | fold | `screens/privacy-1280-fold.png` | ok |
| `/privacy` | 1280 | footer | `screens/privacy-1280-footer.png` | ok |
| `/privacy` | 1280 | full | `screens/privacy-1280-full.png` | ok |
| `/privacy` | 375 | fold | `screens/privacy-375-fold.png` | ok |
| `/privacy` | 375 | footer | `screens/privacy-375-footer.png` | ok |
| `/privacy` | 375 | full | `screens/privacy-375-full.png` | ok |

## Polish pass
| # | Flaw (route, viewport, part) | Fix (file, token or value) | Re-shot file |
|---|---|---|---|
| Q1 | stray double rules beside "0 CLS" (`/`, all, beat 1) | `writing-mode` had rotated the logical borders; physical borders in `app/stage.css` | `home-1280-scene1-entry` |
| Q2 | edge arcs did not reach their labels (`/`, all, beat 4) | the SVG was letterboxing; one viewBox per frame shape in `Specimen.tsx` | `home-1280-full`, beat 4 |
| Q3 | cursors sat on "Get in touch", ledger text, the dials and the plate caption | new waypoints in `public/studio.js` and matching frames in `app/stage.css` | all four beats, 320 to 1920 wide |
| Q4 | address text ran into the status word (320px) | sheet number hidden under 22.5rem, address clips | beats at 320 |
| Q5 | edge-panel heading wrapped and clipped the node labels (320px) | heading on one line, tracking 0.02em | beats at 320 |
| Q6 | four-step column barely fit a 1024x672 window | tighter titles and notes under 48rem of height | 1024x672, beats 1 and 4 |
| Q7 | section tick would drift off the content column on very wide screens | `left: max(var(--grid-margin), ...)` in `app/motion.scroll.css` | `home-1280-fold` |
| Q8 | AD-06 probe: page and drawer layers shared a pixel row | page layer stops 0.5% short (`inset` bottom 29.5%) | `home-1280-scene1-mid` |
| Q9 | specimen blank in full-page captures | offscreen layout skip now ends once the script starts the table | `home-1280-full`, `home-375-full` |
| Q10 | tall gap under the shorter request path on phones | step number inline with the name, less space between hops | both paths at 375 |
| Q11 | unpinned on a short window the sheet ran past the fold, hiding the status line and station labels | the size cap in `app/stage.css` now allows for the sheet's own chrome | 1366x657 reduced motion, 1280x580 |
| Q12 | on phones the specimen button touched the photo plate and read as one black shape | text block set tighter and plate lowered under 40rem in `app/stage.css` | beats at 375 and 320 |
| Q13 | 1366x768 laptops fell outside the pinned table | pin from 38rem of window height, not 42rem | 1366x657 and 1280x610, four beats each |
| Q14 | `/work` largest element was a lazy-loaded screenshot | first shot loads eagerly (`components/WorkList.tsx`); no longer needed after Q16 | no visual change |
| Q15 | the specimen's plate and status bar still read as placeholders | plate set in Caslon on CSS cap, x and baseline rules (`app/stage.css`); wording says "example page" | beat 2 at 320, 375 and 1280, light and dark |
| Q16 | a client photograph whose releases are unconfirmed sat in a public repository | screenshot removed; a typographic card in its slot (`components/WorkList.tsx`, `app/globals.css`) | `home` and `work` at 320, 375 and 1280, light and dark |
| Q17 | analytics added on `main` made the privacy wording and the lab LCP figure untrue | wording rewritten (`app/privacy/page.tsx`); figure 92 → 104 ms (`lib/build.ts`) | `/privacy` at 375 and 1280, light |

The 42 captures were regenerated after Q14 with probes clean. The areas Q11 to Q13 change were re-read in separate captures.

Also checked outside the 42 captures: all four beats at 320, 375, 768, 1024, 1280 and 1920 wide, both request paths at 375 and 1280, dark mode (fold, gate drawer, copy button), work hover, an open FAQ item and the copied state.

| Layout | Size | Verdict |
|---|---|---|
| reduced motion, unpinned | 1280x800 beats 1 to 4, 1366x657 beats 3 and 4 | ok after Q11; the current beat is marked by its red number and darker note |
| short window, unpinned | 1280x580 beats 1 and 4 | ok after Q11 |
| short window, pinned | 1366x657 and 1280x610 beats 1 to 4 | ok after Q13 |
| no JavaScript, specimen and four steps | 1280 and 375 | ok after Q12; finished sheet, every step readable |
| no JavaScript, request paths | 1280 and 375 | ok; both paths stack under their own headings |

Notes
- The blank band under "How we build" in `home-1280-full` is the pinned scroll track (280vh). A full-page capture does not scroll, so the sheet cannot travel down it.
- On phones both request paths share one box sized to the longer one, so switching never moves the page. The shorter path leaves space below it.
- Beat 3 mid-frames show empty dials and dots for checks not yet reached. They fill with scroll.
- The specimen's plate is set in type. No client work or stock photograph stands in for a specimen.
- Dragon's Den shows a typographic card until its photo releases are confirmed. After Q15 and Q16 the 42 captures were regenerated with probes clean, and the home and work full pages were re-read at both widths.

## Pass 1 log (kept for history)

38 captures of 6 routes at 1280x800 and 375x812 (`visual-review.ts` against `wrangler dev`, production build), plus dark mode, the open phone menu and the form's error and failure states. Screenshots are regenerated on demand and not committed.

### Probe flags
- `no [data-scene] on /` at 1280 and 375: **left as is, intentional.** A studio's home page is a list of real work and plain answers; a scroll scene would add motion with nothing to explain, and the brief asked for restraint.

### Inspection log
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

### Polish pass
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
