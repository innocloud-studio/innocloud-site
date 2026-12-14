# InnoCloud Golden Starter (`innocloud-starter`)

Template repository for **InnoCloud Studio** small-business websites hosted on **Cloudflare Workers Static Assets**, with automatic PR previews on `innocloud.net` (Account B) and human-approved production deploys to `innocloud.com` (Account A).

## Quick Start (Local Dev)
```bash
# Run static HTML, security header, workflow & secret checks (<1s)
npm run check

# Preview the site locally on http://localhost:8787
npm run dev
```

## Branch → Preview → Production Workflow
1. Create a feature branch:
   ```bash
   git switch main && git pull
   git switch -c feat/update-hero-copy
   ```
2. Edit files in `public/` and run `npm run check`.
3. Open a Pull Request (`gh pr create --fill`).
   - GitHub Actions runs `preview.yml`, injects `X-Robots-Tag: noindex, nofollow`, deploys a live preview to **Cloudflare Account B (`innocloud.net` sandbox)**, and comments the preview link on your PR.
4. Review the preview on desktop and phone, then approve & merge the PR into `main`.
   - GitHub Actions triggers `production.yml`, pauses at the **`production` Environment approval gate**, and deploys `innocloud-web` in **Cloudflare Account A (`innocloud.com`)** only after a human reviewer clicks **Approve**.

## Optional: Enabling the `/api/contact` Form Worker
1. Uncomment `"main": "src/worker.ts"` and `"binding": "ASSETS"` in `wrangler.jsonc`.
2. Add your Cloudflare Turnstile widget to `public/index.html`.
3. Set Worker secrets in Cloudflare (never in `.env` or Git):
   - `TURNSTILE_SECRET_KEY`
   - `RESEND_API_KEY`
   - `CONTACT_TO_EMAIL`

## Analytics & SEO Basics (Default Free Stack)
- **Cloudflare Web Analytics (`$0`, zero cookies):** Enable in the client's Cloudflare dashboard (**Analytics & Logs → Web Analytics**). `public/_headers` already allowlists `https://static.cloudflareinsights.com` (`script-src`) and `https://cloudflareinsights.com` (`connect-src`). If a Cloudflare Workers Static Assets custom domain does not auto-inject the beacon, add this single tag before `</head>` in `public/index.html`:
  ```html
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "<SITE_TOKEN>"}'></script>
  ```
- **Google Search Console (`$0`, zero JS/cookies):** Verify ownership via a single Cloudflare DNS `TXT` record to track real Google search queries, impressions, clicks, and indexing health.
- **Google Analytics (GA4 — Opt-In Only):** Skip by default to avoid tracking cookies and consent banners; add only if a client runs Google Ads or explicitly requests it.

## AI Agent Guardrails
This repo includes `.claude/settings.json`, `CLAUDE.md`, and `GEMINI.md` so Claude Code and Gemini CLI stay strictly on feature branches and never touch `main`, `innocloud.com` DNS, or production deploy credentials.
