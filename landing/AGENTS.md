# AGENTS.md of landing/

A one-page landing template. Static files, no build: everything in `public/` is the site, served by Cloudflare Pages (project name in `wrangler.jsonc`).

- `make landing` previews it on http://localhost:8000; `make web-deploy WEB=landing` publishes `public/` (needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `secrets.local` or the environment). Create the project once: `npx wrangler pages project create <name> --production-branch main`. Deploys are manual: merge, then deploy from `main`.
- AI crawlers: `public/robots.txt` disallows the known AI bots and `index.html` carries `noai`. Polite bots obey this; real blocking is the Cloudflare "Block AI bots" setting of the zone.
- `public/_headers` sets the security headers.
- Keep it small with no dependencies: styles and scripts stay inline. Only files meant to be public go into `public/`. Add a privacy page before adding any analytics.
