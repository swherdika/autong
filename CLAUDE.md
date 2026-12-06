# Autong

Follow the team workflow — roles, gates, Definitions of Ready/Done, templates:
@docs/workflow.md

At the start of each session, if a sprint is running (`docs/sprints/`), first report done / next / blockers and add that line to the sprint file's `Progress log`.

## Commands

- `npm run dev` — dev server (port 5173)
- `npm test` — unit tests (vitest)
- `npm run test:e2e` — browser layout tests (Playwright, headless Chromium); starts its own dev server on port 5180
- `npx playwright install chromium` — one-time browser download before the first `test:e2e`
- `npm run lint` — oxlint
- `npm run build` — typecheck (`tsc -b`) + production build
