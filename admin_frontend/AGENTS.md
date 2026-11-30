# AGENTS.md of admin_frontend/

The admin panel: a desktop web app on Vite, React 19 and TypeScript, the same stack as `app_frontend`. It calls the `admin` API through the gateway. Keep the stack current: see `app_frontend/AGENTS.md`.

Checks before a commit: `npm run lint && npm test && npm run build`. `make admin` runs it on http://localhost:3000; the port is fixed because the gateway allows it in `CORS_ORIGINS`.

## Layout

- `src/ui/` the components, imported from `src/ui` (its `index.ts`). `tokens.css` is the only place with raw values: palette, then semantic tokens (`--color-text-muted`), then component tokens (`--button-height-sm`).
- `src/pages/` one file per page; `routes.ts` lists them for the router and the sidebar. A new admin page is a page file, a line in `routes.ts` and its types in `src/lib/types.ts`.
- `src/router/` a small router on the History API: `usePath`, `navigate`, `Link`.
- `src/lib/` the API client (`useApi`, `useApiPages`, `apiFetch` on SWR), the backend URL and token in `localStorage`, response types, formatting.
- `src/layout/Sidebar.tsx` the connection form and the navigation.
- `scripts/check-tokens.mjs`, part of `npm run lint`: fails on a hex, rgb, px or ms value in a `.module.css`, on the palette read outside `tokens.css`, and on `var(--x)` that is never defined.
- `wrangler.jsonc` and `public/_headers` the Cloudflare Pages deploy.

## Rules

- One component per folder: `Name.tsx`, `Name.module.css`, `Name.test.tsx` for behavior. Component files export only components.
- A new color or size is a token, never a raw value in a component. Element selectors in a CSS Module go under a class.
- Props follow `app_frontend`: `variant` for the look, `size` for the measure, `tone` for a color, `onValueChange` for a controlled value. Icon-only buttons need `label`.
- Tables are `DataTable` with `Column` objects; the look of a cell is `tone`, `truncate` or `actions`, not a class.
- Lists use the cursor pages of the backend (`useApiPages`: `cursor` and `next_cursor`).
- Response types in `src/lib/types.ts` follow `app_backend/internal/admin/<resource>/v1/dto.go` (and `app_backend/openapi/admin.yaml`); change them together.
