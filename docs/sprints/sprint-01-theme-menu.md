# Sprint 01 — 2026-12-06 → 2026-12-12
Goal: Theme menu opens fully on every screen from 320px up

## Stories
Order: S-2, then S-1, one after the other. S-1's test runs on S-2's harness, and S-1's branch starts from `main` after S-2 is merged.

- [x] S-2 Browser layout tests with Playwright (S) — tasks: T1
  - **T1: Playwright harness and smoke test.** One developer session. Branch `feat/S-2-playwright-e2e`. No design, API or app code change. Not split further: one branch per story, and every file below follows from the same config choices.
    - Files:
      - `package.json`, `package-lock.json`: `@playwright/test` as a devDependency; script `"test:e2e": "playwright test"`.
      - `playwright.config.ts` (new, repo root).
      - `e2e/smoke.e2e.ts` (new).
      - `tsconfig.e2e.json` (new) and `tsconfig.json` (add it to `references`).
      - `.gitignore`: `test-results/`, `playwright-report/`.
      - `CLAUDE.md` → Commands: `npm run test:e2e` and the one-time `npx playwright install chromium`.
      - `docs/design.md`: "Testing strategy" says how UI layout is tested; one "Design decisions" row (Playwright, Chromium only, local only, its own dev server).
      - Not touched: `vite.config.ts`, `.github/workflows/ci.yml`, anything in `src/`.
    - Config (tech lead's recommendation; the developer may change a choice if a criterion needs it, and says why):
      - Keep the two runners apart by file name, with no change to `vite.config.ts`: Playwright `testDir: './e2e'`, `testMatch: '**/*.e2e.ts'`. Vitest collects only `*.test.*` and `*.spec.*`, so it never sees `*.e2e.ts`; Playwright looks only in `e2e/`, so it never sees `src/**/*.test.ts`.
      - `webServer`: command `npm run dev -- --port <port> --strictPort`, `reuseExistingServer: false`, `url` and `baseURL` on that port. Use a dedicated port, not 5173, so the human's own `npm run dev` or `npm run tauri dev` (which needs 5173) never blocks an e2e run. `--strictPort` makes Vite exit on a busy port instead of moving to the next one; `reuseExistingServer: false` makes Playwright stop with a "port already used" error instead of testing a server it did not start.
      - `reporter: 'list'`: no HTML report server, so a failing run exits by itself.
      - One project: Chromium (`devices['Desktop Chrome']`), viewport set per test.
      - `tsconfig.e2e.json`: like `tsconfig.node.json`, but `lib: ["ES2023", "DOM"]` (code passed to `page.evaluate` uses `document`), `include: ["playwright.config.ts", "e2e"]`, its own `tsBuildInfoFile`. `npm run build` then type-checks the tests. CI keeps passing: `npm ci` installs the `@playwright/test` types, and the typecheck needs no browser.
    - Smoke test: one test per viewport (320×568, 1280×800) with the width in the test title, so a failure names it. Fresh context (empty storage). Wait for title "Autong", the wordmark visible and `document.fonts.ready`; then expect `scrollWidth === clientWidth` on `document.documentElement`. No fixed sleeps.
    - Evidence per acceptance criterion:
      | AC | Evidence |
      |---|---|
      | 1 Starts the app itself, headless Chromium, all pass | `npm run test:e2e` output, with no dev server running beforehand |
      | 2 No horizontal scroll at 320 and 1280, menu closed | The smoke test |
      | 3 Smoke test catches an overflow | A temporary `width: 400px` element: the failing output naming 320px, and the non-zero exit code. Never committed |
      | 4 Runners stay apart | `npm test` runs the same two engine test files as on `main`; `npx playwright test --list` lists only `e2e/` tests |
      | 5 No hang on failure | The failing run from AC 3 returned by itself |
      | 6 Missing browser | The error text from a run with `PLAYWRIGHT_BROWSERS_PATH` pointed at an empty folder (or from the first run, before installing) names `npx playwright install`; `CLAUDE.md` lists both commands |
      | 7 Busy port | Start a server on the e2e port by hand, run the e2e script, record the error naming the port, stop that server |
      | 8 No untracked files | `git status` after a passing and after a failing run |
      | 9 lint, test, build; devDependency only | Command output; the `package.json` diff |
      | 10 `docs/design.md` updated | The diff |
      | 11 CI unchanged | `ci.yml` not in the diff; lint, test and build pass locally; CI confirms after the push to `main` |
    - If the smoke test fails on today's `main`, stop and report (story assumption); the overflow becomes a backlog item.
    - The browser install downloads Chromium (a few hundred MB) into `%LOCALAPPDATA%\ms-playwright`, outside the repo. Covered by S-2's approval (decision 2 of the story).

- [x] S-1 Colour theme menu goes off-screen on narrow screens (S) — tasks: T1
  - **T1: Keep the theme menu on screen, with a Playwright regression test.** One developer session. Branch `fix/S-1-theme-menu-narrow`, from `main` after S-2 is merged. No design task (S story), no API task (API: none).
    - Files: `e2e/theme-menu.e2e.ts` (new; named by the convention S-2 merged), `src/App.css` (the `.theme-pop` rule only, lines 230–236). Not touched: `src/App.tsx` (select-and-close at lines 563–566 stays as it is), `src/themes.ts`, `src-tauri/tauri.conf.json`, the S-2 config.
    - Cause: `.theme-pop` uses `right: 0`, so the 150px menu grows leftward from the theme button's right edge. When the toolbar wraps (320px), `.tools` moves to the left edge and the menu goes off-screen to the left.
    - Likely fix, to be confirmed by the test: `left: 0` instead of `right: 0`, the same anchor `.icon-pop` uses. On a one-line toolbar, `.tools` is right-aligned and about 208px wide (wider than the menu), so a menu growing rightward from the button's left edge ends inside the toolbar. On a wrapped toolbar, `.tools` starts at the left edge, and the narrowest toolbar (320px viewport) is 284px wide, enough for 150px. No JavaScript positioning is needed.
    - Test first: commit the test before the fix. On today's CSS (`right: 0`) it must fail at 320px and in the wrapped-toolbar cases (menu left edge near -100px) and pass at the other widths. Record that failing output in the developer's report (commit messages stay one line). If the 320px case passes on today's CSS, the test does not catch the bug: fix the test before touching the CSS. The fix commit then turns it green, and the reviewer can check out the test commit to see it fail.
    - The test: one case per width, the width in its title, fresh context each time.
      - Widths: 320, 360, 375 (AC 1); 720, 1280 (AC 2); 380 and 363 (AC 4: 363 is 380 minus a classic Windows scrollbar of about 17px, which headless Chromium is not expected to draw). Heights: 568 for phone widths, 800 for desktop.
      - Open the menu with the theme button (`aria-label` "change color theme").
      - Inside the viewport: the menu box, each `.theme-choice` and each `.theme-dot` lie within `0..clientWidth` and `0..innerHeight`. The 320×568 case scrolls to the bottom first, where the toolbar sits (vertical edge case). Four options labelled Cream, Rosé, Mint and Sky; no label clipped (`scrollWidth <= clientWidth` on each option).
      - Next to the button (AC 2), without fixing a placement (where it opens is the developer's choice): the menu's horizontal range overlaps the button's, and the gap between them is small (e.g. at most 16px).
      - Wrapped toolbar (AC 3): at 320 it wraps by itself; at 480 and 720 a style injected by the test (`page.addStyleTag`, never app CSS) enlarges the toolbar text until it wraps. Each wrapped case first asserts the wrap (`.tools` top below `.save-note` top), so it cannot quietly test a one-line toolbar. Enlarge the text so the toolbar wraps without the `.tools` row itself getting wider than the screen (see Risks).
      - No horizontal scroll with the menu open (AC 6): `scrollWidth === clientWidth`.
      - Select and close (AC 5): click an option's dot, expect `html[data-theme]` to be that key and the menu gone; reopen, click another option on its label, same checks. Playwright refuses to click an element that is off-screen or covered (e.g. by the pinned header), so this also proves the option can be tapped. Spread the four themes across the widths.
    - Evidence: AC 1–6 and the vertical edge case come from the test names and the `npm run test:e2e` output, red before the fix and green after. Also `npm run lint`, `npm test` and `npm run build` pass.
    - Left for a person (a test can't judge it):
      - The look of where the menu now opens: the human, at step 5 (decision 1).
      - Optional: the menu in the desktop app (`npm run tauri dev`) at its minimum width. Not required; the product owner accepted Chromium evidence.

Parallel groups: none. S-2 T1, then S-1 T1, one developer at a time.

### Risks
- S-2's smoke test has never run on `main`. If it fails there (an existing overflow), S-2 stops by its own rule and S-1 has no harness to build on (decision 4).
- One fixed port, never reused: two e2e runs at once (parallel worktrees, or a reviewer while another run is up) make the second stop with a port error. No issue this sprint (one developer at a time); it will matter when developers run in parallel. On Windows a run killed with Ctrl+C can leave the dev server holding the port.
- On its first start Vite pre-bundles dependencies and may reload the page once. The tests wait for the loaded state, never a fixed sleep; a flaky first run is the sign.
- Tests run against the dev server, not the production build (S-2 decision 3). Same CSS for this fix; a build-only problem would not be caught.
- Larger text is simulated with an injected style. The app sets font sizes in px, so Chrome's desktop font-size setting does not wrap the toolbar; page zoom shrinks the CSS viewport and is covered by the width tests.
- With very large text at 320px, the `.tools` row itself (flex, no wrap) can get wider than the screen. That overflow is not caused by the menu but would fail AC 6 (decision 2).
- Chromium only: the macOS and Linux desktop apps use WebKit engines, which are not tested (accepted with S-1's Chromium decision).
- Merged is not live: the web app deploys on a push to `main` (`.github/workflows/deploy-pages.yml`); the desktop app needs a `v*` tag (`.github/workflows/release.yml`).

### Decisions for the human
1. Step 5 checks. S-1: a 5-minute look in Chrome device mode at 320px, plus one wrapped-toolbar or 380px case, at where the menu opens; the tests prove it fits but cannot judge the look. S-2 (nothing visible changes): run `npm run test:e2e` once on your machine. Recommended: yes to both.
2. Overflow the menu does not cause (S-2's smoke test failing on `main`, or the `.tools` row with very large text) becomes a new backlog item and is not fixed in S-1 or S-2. Recommended: yes.
3. Release. Recommended: push `main` after each merge (S-2's push only adds tests and lets CI confirm it still passes; S-1's push puts the fix on the web app this sprint); tag the desktop release (e.g. v1.1.1) later, not this sprint.
4. If S-2 gets stuck (its smoke test fails on `main`, or Playwright will not run on this machine), S-1 falls back to hand-run browser measurements as its evidence, and its theme-menu test becomes a follow-up story, so the sprint goal still ships. Recommended: yes.

## Progress log (one line per session)
- 2026-12-07: done S-2 merged (11/11 AC, 3 review fixes) / next S-1 T1, test first, then the `.theme-pop` fix / blockers none

## Retro notes (added any time during the sprint)
- Sprint file names now carry the sprint's main topic (`sprint-NN-<topic>.md`). Raised by the human during planning; applied before the sprint started.
- "Standups" renamed to "Progress log": with one human there is no meeting, only a line per session so the next session knows where the sprint stands. Raised by the human during planning; applied before the sprint started.
- Playwright e2e tests (S-2) added to the developer's and reviewer's checks and to the Definition of Done. Decided with S-2's Ready gate; applied before the sprint started.

## Review
Held 2026-12-07, five days early: the sprint goal was met.

Shipped: S-2 Playwright layout tests (7 commits, 3 of them review fixes) and S-1 theme menu fix (2 commits: test, then fix). Both merged and pushed; CI and the Pages deploy passed on `f5dd1ba`, so the fix is live on the web app. The desktop release (a v1.1.1 tag) waits, per decision 3. · Not shipped (why): none. · Feedback → backlog: S-3 theme menu covers its button with large text, S-4 Playwright tests in CI, S-5 long Rupiah amounts at 320px (all `draft`). Offered and not taken: the theme menu's accessibility (`role="menu"` without `menuitem` children, no Escape to close, no `aria-expanded` on the button).

Data: most rework was S-2, with one fix round of 3 commits from the reviewer's nice-to-haves; S-1 merged as built. Where an agent misunderstood: the business analyst read the sprint as already running; the tech lead asked for failing test output in a commit body, against the one-line commit rule; the S-2 reviewer copied the repo after being asked not to; agents called the human "he". The orchestrator caught each one before the human's decisions.

## Retro
Good: the agents worked on their own and the human only decided at the gates; the Playwright harness now catches layout bugs. · Annoying: gate reports are too long; too many gate questions; Windows friction (PowerShell blocks `npm.ps1`, the rtk wrapper garbles output and exit codes). · Try next sprint (max 2):
1. Standing rules live in the agent definitions, so briefs stop repeating them: one-line commits with no trailer, they/them for the human, `npm.cmd` and `rtk bypass` on Windows, leave the human's dev server alone, and the reviewer proves test-first on the test commit. The human picked "rules in the agents" and "reviewer test-first check" separately; they are merged here because both move brief text into agent files, keeping the limit of two.
2. The step 5 gate report fits on one screen.

"Too many gate questions" gets no change this time.
