# app_frontend

The web app starter: the stack and a small base library of components, no screens yet. It will use the public API through the gateway (`/api/v1/<service>/...`). For now it shows a gallery of the components.

```bash
make app            # from the repository root, http://localhost:5173
npm run lint        # oxlint and the token check
npm test            # component tests in jsdom
npm run build       # type check and production build into dist/
make web-deploy WEB=app_frontend   # publish to Cloudflare Pages (see wrangler.jsonc)
```

## Stack

- Vite 8, React 19, TypeScript 7.
- CSS Modules over CSS variables, no runtime styling.
- `lucide-react` icons, the Onest variable font from `@fontsource-variable/onest`.
- oxlint with the React, TypeScript and jsx-a11y rules; Vitest and Testing Library.

The stack is part of the template: keep it up to date (see [AGENTS.md](AGENTS.md)).

## Design system

`src/ui`, imported as one module:

```tsx
import { Button, Card, Stack, Text } from './ui'
```

- Foundation: `tokens.css` (palette, scales, semantic and component tokens), `base.css`.
- Layout: `Stack`, `Card`, `Divider`.
- Text: `Text`, `VisuallyHidden`.
- Actions: `Button` and `buttonClass` for links, `IconButton`.
- Inputs: `TextField`, `TextArea`, `Switch`.
- Status: `Tag`, `Dot`, `Spinner`, `Skeleton`.
- People: `Avatar`.

How tokens are layered and how to change the design: [AGENTS.md](AGENTS.md).

## Deploy

`wrangler.jsonc` sets the Cloudflare Pages project; rename it, then create the project once: `npx wrangler pages project create <name> --production-branch main` (with the token in the environment). `public/_headers` sets the security headers and the cache of `/assets`. `make web-deploy` needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `secrets.local` or the environment.
