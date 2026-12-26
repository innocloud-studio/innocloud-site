# CLAUDE.md — InnoCloud Studio Agent Guardrails

You are working inside an **InnoCloud Studio** website repository managed via GitHub and Cloudflare Workers Static Assets.

## Hard Rules (Never Violate)
1. **Never push directly to `main`.** Always create a feature branch (`git switch -c feat/<short-name>`), run `npm run check`, and open a Pull Request (`gh pr create`).
2. **Never deploy directly to production (`innocloud.com`).** Production deploys run **only** through `.github/workflows/production.yml` after human review and GitHub `production` Environment approval.
3. **Never touch `innocloud.com` DNS or email records.** `innocloud.com` carries live Google Workspace mail (`MX`, `SPF`, `DKIM`, `DMARC`).
4. **Never commit secrets or read `.env*` / `.dev.vars` / `~/.ssh/**`.** Cloudflare Worker secrets (`TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`) live only in Cloudflare / GitHub Secrets.
5. **Keep previews isolated on `innocloud.net`.** Every PR automatically deploys a noindex preview to Account B (`innocloud.net`).

## Daily Workflow
1. `git switch main && git pull`
2. `git switch -c feat/<change>`
3. Edit pages in `app/`, `components/` and `lib/` (and `worker/` only if modifying `/api/contact`).
4. Run `npm run check` (must exit `0`) and test locally with `npm run dev`.
5. Commit cleanly and run `gh pr create --fill` to generate a live `innocloud.net` preview link for review.
