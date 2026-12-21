# innocloud.com

The website of **InnoCloud Web Studio** (Pittsburgh), hosted on **Cloudflare Workers Static Assets**, with automatic PR previews on `innocloud.net` and human-approved production deploys to `innocloud.com`.

## Quick start

```bash
npm install
npm run dev        # builds a noindex preview and serves it on http://localhost:8787
```

| Command | What it does |
|---|---|
| `npm run check` | Repository invariants: required files, workflow gates, page metadata, secret scan. Needs no install. |
| `npm run typecheck` | Route types, then `tsc` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests: the contact API, the mailer, the post-build step, color contrast |
| `npm run test:e2e` | Browser tests against a local `wrangler dev`; the phone layouts run in WebKit too (first run: `npx playwright install chromium webkit`) |
| `npm run build:preview` / `build:production` | Write the site to `out/` without serving it |

## How it works

- Pages are built with Next.js as a **static export**. `scripts/postbuild.mjs` then removes the framework's JavaScript, so the only scripts of our own are `public/studio.js` (every page) and `public/form.js` (the contact form). Neither needs a build step. Production builds also load the Cloudflare Web Analytics beacon. Do not add `'use client'` components: the build fails on them.
- Cloudflare serves `out/` directly. The Worker (`src/worker.ts`) runs **only** for `/api/*`.
- `wrangler.jsonc` has a `build.command`, so `wrangler deploy` builds the site itself. The GitHub workflows need no build step.
- Only `--env production` builds an indexable site, with `sitemap.xml`, `llms.txt` and structured data. Everything else is `noindex` with `Disallow: /`.
- Security headers for pages are in `public/_headers`. `_headers` does not apply to Worker responses, so `/api/*` sets its own in `worker/respond.ts`.

| To change | Edit |
|---|---|
| Studio facts, navigation, form options | `lib/site.ts` |
| Portfolio entries | `lib/work.ts` |
| FAQ (page and `FAQPage` JSON-LD) | `lib/faq.ts` |
| Page copy and layout | `app/`, `components/` |
| Drafting table beats, request paths, lab figures | `lib/build.ts` |
| Colors | `app/styles/brand.tokens.css` |
| Tab and touch icons | `app/icon.svg`, then `node scripts/make-icons.mjs` |

### The drafting table

The home page's "How we build" section is the one scroll scene. `app/stage.css` draws every frame from custom properties and decides when the table pins (wide, tall enough, motion allowed). `public/studio.js` turns scroll progress into those properties. The four settled frames appear in both files, and `test/unit/studio.test.ts` fails if they drift apart. The two cursors are not scrubbed: each beat gives them one target in `app/stage.css`, and they glide to it. Below 64rem (phones and tablets) it pins without scrubbing: the sheet, the four steps and the active step's words hold under the header while the scroll walks the beats one at a time, and a tapped step scrolls to its beat. The sheet is sized from the height the words leave. It pins from 360px wide and 39rem tall (52rem on a tablet); a smaller window, or reduced motion, gets the still layout with tap steps. A window that loaded too small stays that way until its width changes, so a phone's toolbar sliding away cannot start a pin mid-scroll. The pin on a phone bends AD-06, which asks for a still scene there. Without JavaScript the finished frame shows with all four steps.

The gate figures shown inside it are typed by hand in `lib/build.ts`. Measure again before changing them, and after any change that could move them.

### The phone menu and the questions

The phone menu is a sheet hung from the header. `public/studio.js` marks `<html>` with `data-menu-open`, holds the page still and makes everything behind the header `inert`; `app/globals.css` moves it with transforms and opacity, and it stays rendered while closed (hidden by `visibility`) so it can be seen leaving. The button under the list is its backdrop. Without the script the same markup is a native `popover`, which `studio.js` removes when it starts. Each question is a `<details>`, so its state and keyboard need no script. The answers animate grid rows on `::details-content`, the site's one animation of layout; a browser without that pseudo-element, or a visitor who prefers reduced motion, gets the plain toggle.

### The preview windows

Each project in `lib/work.ts` shows a capture about two and a half to three screens tall inside a plain browser frame. A mouse or pen resting on it glides down the page; the pill takes it down and back for a click, a tap or the keyboard. It is CSS (`app/globals.css`) plus a few lines in `public/studio.js` that set attributes: no iframe and no inner scroll box, so the page keeps the wheel. Which pointer is in use is read from each pointer event, not from `(hover: hover)` or `(pointer: fine)`, which are both false on a touchscreen laptop whose trackpad works. Without the script, plain `:hover` still pans. Under reduced motion nothing glides: the pill jumps down and back.

Portfolio images are committed, and this repository is public. To retake them, run `npm run capture:work`, then **look at every image** before committing it: identifiable people, above all children, stay out of frame (the Boaz Fishing window starts below its photographs, and the script stops if one slips in). If a capture's height changes, copy it into `shot.height`.

## Branch → preview → production

1. `git switch main && git pull && git switch -c feat/<change>`
2. Edit, then run `npm run check && npm run typecheck && npm run lint && npm test`.
3. Open a pull request (`gh pr create --fill`). `preview.yml` deploys a noindex preview to the `innocloud.net` sandbox account and comments the link. It skips the deploy, without failing, if the sandbox secrets are not set.
4. Review on desktop and phone, then merge. `production.yml` waits at the **`production` environment approval gate** and deploys `innocloud-web` only after a reviewer approves.

## Turn on email delivery (about 5 minutes)

Until this is done, the contact form validates each inquiry, then says plainly that nothing was sent and offers a ready-made email to `zeke@innocloud.com`. No package needs installing.

### Option A: Resend

1. **A person, not an agent:** in Resend, add and verify a sending **subdomain** (for example `send.innocloud.com`). This adds DNS records. Leave the apex `MX`, `SPF`, `DKIM` and `DMARC` records alone: they carry the studio's live email.
2. Create a sending-only API key, then:
   ```bash
   npx wrangler secret put RESEND_API_KEY --env production
   npx wrangler secret put CONTACT_TO_EMAIL --env production      # where inquiries arrive
   npx wrangler secret put CONTACT_FROM_EMAIL --env production    # e.g. InnoCloud <hello@send.innocloud.com>
   ```
   Without `CONTACT_FROM_EMAIL` the sender is `noreply@innocloud.com`, which works only if the apex domain is verified.
3. Send a test from `/contact`. Failures are logged as an HTTP status (`npx wrangler tail --env production`).

### Option B: webhook

Set `CONTACT_WEBHOOK_URL` to an `https` endpoint. It receives a JSON `POST` with `name`, `email`, `business`, `projectType`, `message` and a readable `text`. It is used only when the Resend variables are unset.

SMTP is not built in: it would need an SMTP client in the Worker. Use a mail provider's HTTP API, or a webhook that relays to SMTP. Delivery lives in one file, `worker/mailer.ts` (`sendInquiryEmail(payload, env)`), so changing provider touches nothing else.

To try delivery locally, put the variables from `.env.example` in `.dev.vars` (gitignored). PR previews have no mail secrets, so they never send.

## Turnstile (optional)

Order matters: with the secret set and no widget on the page, every submission is rejected.

1. Create a Turnstile widget for `innocloud.com` and `www.innocloud.com`.
2. Put its **site key** (public) in `lib/site.ts` as the fallback value of `TURNSTILE_SITE_KEY`. The deploy workflows pass no build variables. Merge and deploy.
3. Then run `npx wrangler secret put TURNSTILE_SECRET_KEY --env production` and send a test.

## Abuse controls on `/api/contact`

Same-origin check, hidden honeypot field, 16 KB body limit, field validation, and two rate limits (5 per 10 minutes per IP in the Worker's memory; 5 per minute per location through the `CONTACT_LIMITER` binding). Both limits are best-effort, not a global count.

## Health check, logs and timeouts

- `GET /api/health` returns `{"ok":true,"commit":"<sha>"}` and checks no dependency, so it is safe to poll publicly. The deploy workflows pass the commit with `--var COMMIT_SHA:<sha>` (`commit` is `unknown` for a local `wrangler dev`). Point an uptime monitor at it and compare `commit` with `main` to confirm a deploy landed.
- Worker logs are one JSON line per event (`worker/log.ts`): `contact.sent`, `contact.refused` (with `code` and `status`), `contact.honeypot` and `upstream` (with `label`, `status`, `ms`). They never carry a visitor's name, email, message or IP address, and `/privacy` says so; `test/unit/log.test.ts` fails if they do. Watch them live with `npx wrangler tail --env production`. Workers Logs (`observability` in `wrangler.jsonc`) is not enabled.
- Every call the Worker makes to another service goes through `timedFetch` (`worker/http.ts`): 8 seconds, then it is abandoned and logged. `public/form.js` gives up after 20 seconds.

## Cost

$0 a month at a studio site's traffic: static asset requests are free, and `/api/contact` fits in the Workers free tier.

## Analytics & SEO Basics (Default Free Stack)
- **Cloudflare Web Analytics (`$0`, zero cookies):** Enable in the client's Cloudflare dashboard (**Analytics & Logs → Web Analytics**). `public/_headers` already allowlists `https://static.cloudflareinsights.com` (`script-src`) and `https://cloudflareinsights.com` (`connect-src`). A Cloudflare Workers Static Assets custom domain does not inject the beacon by itself, so this site renders the tag from `app/layout.tsx` on production builds only, with its site token in `lib/site.ts`. For a client site, add this single tag before `</head>`:
  ```html
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "<SITE_TOKEN>"}'></script>
  ```
- **Google Search Console (`$0`, zero JS/cookies):** Verify ownership via a single Cloudflare DNS `TXT` record to track real Google search queries, impressions, clicks, and indexing health.
- **Google Analytics (GA4 — Opt-In Only):** Skip by default to avoid tracking cookies and consent banners; add only if a client runs Google Ads or explicitly requests it.

## AI agent guardrails

This repo includes `.claude/settings.json`, `CLAUDE.md` and `GEMINI.md` so Claude Code and Gemini CLI stay on feature branches and never touch `main`, `innocloud.com` DNS or production deploy credentials. This repository is public: no secrets, and no internal documents.
