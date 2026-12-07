# AGENTS.md of app_frontend/

The web app starter: a mobile-first app on Vite, React 19 and TypeScript. It holds the stack, the base design system and a gallery of it; screens come next. The layout will change, so everything visual goes through tokens.

Checks before a commit: `npm run lint && npm test && npm run build`. `make app` runs the gallery on http://localhost:5173; `make web-check` checks both frontends.

## Keeping the stack current

The stack is the main value of this folder, so it must not rot:

- Renovate (`renovate.json`, Mondays) groups minor and patch updates of the npm packages into one PR and opens each major (Vite, React, TypeScript, Vitest, oxlint) as its own PR: merge only with the three checks above green.
- At the start of a real project run `npm outdated` and take every pending major, one at a time, each with the checks green.
- Upgrade `app_frontend` and `admin_frontend` together: they share the stack, the tokens approach and the component rules, so a fix of one usually belongs to the other.
- The Node version of CI (`.github/workflows/app.yml` and `admin.yml`) and the pinned wrangler (`WRANGLER_VERSION` in the `Makefile`) move with it.
- Watch the bundle size `npm run build` prints; a jump after an upgrade is a finding.

## Layout

- `src/ui/` the design system. Import everything from `src/ui` (its `index.ts`), never from inner files.
- `src/ui/tokens.css` the only place with raw values, in three layers:
  1. palette (`--palette-*`, `--accent`), read only inside this file, and scales (`--space-N`, `--radius-N`, `--font-size-N`), which components may use for their inner gaps;
  2. semantic tokens (`--color-text`, `--color-fill`, `--type-body`, `--space-page`, `--radius-card`), what components read;
  3. component tokens (`--button-height-lg`, `--avatar-md`), the measures of each component.
- `src/showcase/` the gallery: one section per component. Add every new component there.
- `scripts/check-tokens.mjs`, part of `npm run lint`: fails on a hex, rgb, px or ms value in `src/ui` styles, on the palette or `--accent` read outside `tokens.css`, on `var(--x)` that is never defined, and when `Stack/space.ts` and the spacing scale differ.
- `wrangler.jsonc` and `public/_headers` the Cloudflare Pages deploy.

## Changing the design

- A new color, size or spacing: change the token, never the component. A component measure that is not a token yet becomes one in layer 3.
- The accent is `--accent`; its shades (`--color-accent-soft`) derive from it. Set it on `:root`, or on an element with `data-accent` to theme a subtree.
- Sizes are names (`size="md"`), never pixels: Icon, Spinner, Avatar, Button and IconButton map them to tokens.

## Rules

- One component per folder: `Name.tsx`, `Name.module.css`, `Name.test.tsx` for behavior. Constants and helpers live in their own `.ts` files, so component files export only components (fast refresh).
- Props: extend the native element props where the component renders one; `variant` for the look (`primary`, `secondary`, `plain`…), `size` for the measure, `tone` for a color; controlled inputs take `value` or `checked` with `onValueChange` or `onCheckedChange`. No `forwardRef`: React 19 passes `ref` as a prop.
- Copy belongs to screens: components take text as props. A default screen reader label goes to a `labels.ts` next to the components, in one place for translation.
- Accessibility as drawn: real `button`, `a`, `input`, `label`, `dialog`; icon-only buttons need `label`; touch targets at least `--size-touch`; text inputs at 16px so iOS does not zoom.
- Speed: CSS Modules only, no CSS-in-JS, no UI kits, `lucide-react` icons imported one by one, the Onest font self-hosted.
