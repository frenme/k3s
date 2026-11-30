# admin_frontend

The admin panel: Vite, React 19, TypeScript and CSS Modules, the same stack as `app_frontend`. It calls the `admin` API through the gateway (`/api/v1/admin/...`): users, orders and the scheduler jobs.

```bash
make admin          # from the repository root, http://localhost:3000
npm run lint        # oxlint and the token check
npm test            # component tests in jsdom
npm run build       # type check and production build into dist/
make web-deploy WEB=admin_frontend   # publish to Cloudflare Pages (see wrangler.jsonc)
```

The backend URL (by default `http://localhost:8080`) and the admin JWT are set in the sidebar and kept in the browser's `localStorage`, one token per URL.

## Stack

- Vite 8, React 19, TypeScript 7, a small router on the History API.
- CSS Modules over the tokens in `src/ui/tokens.css`, the Onest font, `lucide-react` icons.
- SWR for requests, sonner for toasts.
- oxlint with the React, TypeScript and jsx-a11y rules; Vitest and Testing Library.

## Token

The gateway checks a JWT signed with `JWT_SECRET` of `infra/deploy/environments/<env>.env` (claims `sub` and `exp`), and `/api/v1/admin/**` needs the `admin` role of that user in `users`. Nothing in the backend issues tokens: use the token of your own login service. For the local cluster the seeded admin is `00000000-0000-4000-8000-000000000001`, the secret is `dev-jwt-secret`, so an HS256 token with `{"sub": "00000000-0000-4000-8000-000000000001", "exp": <future>}` works.

The gateway must allow the panel's origin: `CORS_ORIGINS` contains `http://localhost:3000` locally; set the real origin of the panel in `<env>.env`.

## Deploy

`wrangler.jsonc` sets the Cloudflare Pages project; rename it, then create the project once: `npx wrangler pages project create <name> --production-branch main` (with the token in the environment). `public/_headers` sets the security headers and the cache of `/assets`, and marks the panel `noindex`. `make web-deploy` needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `secrets.local` or the environment.
