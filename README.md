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

## AI Agent Guardrails
This repo includes `.claude/settings.json`, `CLAUDE.md`, and `GEMINI.md` so Claude Code and Gemini CLI stay strictly on feature branches and never touch `main`, `innocloud.com` DNS, or production deploy credentials.
