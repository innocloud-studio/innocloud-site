# GEMINI.md — InnoCloud Studio Agent Guardrails

You are working inside an **InnoCloud Studio** website repository managed via GitHub and Cloudflare Workers Static Assets.

## Hard Rules (Never Violate)
1. **Never push directly to `main`.** Always work on a feature branch (`git switch -c feat/<short-name>`), verify with `npm run check`, and open a Pull Request (`gh pr create`).
2. **Never deploy directly to production (`innocloud.com`).** Production deploys happen exclusively via `.github/workflows/production.yml` after human PR approval and the GitHub `production` Environment gate.
3. **Never modify `innocloud.com` DNS or email records.** `innocloud.com` hosts live Google Workspace email (`MX`, `SPF`, `DKIM`, `DMARC`).
4. **Never commit API keys, tokens, or `.env*` / `.dev.vars` files.** All runtime secrets belong strictly in Cloudflare Worker Secrets or GitHub Environment Secrets.
5. **Keep all staging/experiments on `innocloud.net`.** Preview builds automatically inject `X-Robots-Tag: noindex, nofollow` so search engines never index staging URLs.

## Verification Before Every PR
- Run `npm run check` and confirm zero errors.
- Confirm accessible semantic HTML, responsive layout, and dark/light `color-scheme` support in `app/` (colours: `app/styles/brand.tokens.css`).
