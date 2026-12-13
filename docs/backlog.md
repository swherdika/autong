# Backlog

All Autong stories, written with the story template in `docs/workflow.md`; only the human moves a story to `ready`, except fast-lane items (see `docs/workflow.md`), which the business analyst sets to `ready`.

### S-1: Colour theme menu goes off-screen on narrow screens — S — done
As an Autong user on a small phone (about 320px wide) or with large text settings, I want the colour theme menu to open fully on screen, so that I can pick a colour theme (a v1.1.0 feature).

Context: found in a code review of v1.1.0 (commit c286f5e, theme picker). Checked in Chromium with emulated viewports:
- At 375px and 360px the toolbar stays on one line and the menu fits (360px: button x=134..166, menu x=16..166).
- At 320px the toolbar wraps, the theme button moves to the left edge (x=18..50) and the 150px menu, which grows leftward from the button's right edge, spans x=-100..50. Two-thirds of it is off-screen, the colour dots and most labels are hidden, and the page cannot be scrolled to them (scrollWidth equals the viewport width).
- Larger text can make the toolbar wrap at wider screens too (not measured).

Acceptance criteria
- Given a phone-sized viewport 320px, 360px or 375px wide, when I tap the theme button, then the whole menu is inside the viewport: all four options (Cream, Rosé, Mint, Sky), each with its full colour dot and full label, and no part of the menu is past the left or right edge.
- Given a desktop-sized window 720px wide (the desktop app's default) or 1280px wide, when I click the theme button, then the whole menu is inside the window and opens next to the theme button.
- Given the toolbar has wrapped onto two lines at any width of 320px or more (narrow screen or larger text), when I open the theme menu, then the whole menu is inside the viewport.
- Given the desktop app (Tauri) window is resized to its minimum width (`minWidth: 380` in `src-tauri/tauri.conf.json`), when I open the theme menu, then the whole menu is inside the window.
- Given the theme menu is open at any width above, when I tap the colour dot or the label of any option, then that theme is applied and the menu closes (current behaviour, kept).
- Given the theme menu is open at any width above, then the page has no horizontal scroll (document scrollWidth equals the viewport width).

Edge cases:
- Large text: browser zoom shrinks the CSS viewport (e.g. 200% zoom on a 640px window = 320px, covered by the first criterion); phone system font size and desktop text-only zoom may wrap the toolbar at wider widths, covered by the wrapped-toolbar criterion. Not measured yet.
- Desktop app resized narrow: the window cannot go below 380px; Windows display scaling above 100% not measured.
- Phone rotated or window resized while the menu is open: the menu either stays fully visible or closes; both are acceptable (assumption).
- Vertical placement: the menu opens upward from the toolbar near the bottom of the page. No vertical clipping was reported or measured (e.g. under the pinned header when the toolbar is near the top of the screen); the developer checks it once, otherwise out of scope.
- Longer labels or more themes in the future: today's labels are short (longest "Cream"); out of scope.
- Empty, loading, error, long numbers: not applicable. The menu is a fixed list of four themes from `src/themes.ts`; no data, no network.
- Context only: the icon picker menu (`.icon-pop`, `left: 0`) does not have this problem.

Decisions (product owner, 2026-12-06):
- 320px is the narrowest width Autong supports. Anything narrower (e.g. the cover screen of a folded phone) is out of scope. 320 CSS px is also the width WCAG 2.1 uses for its Reflow criterion (https://www.w3.org/WAI/WCAG21/Understanding/reflow.html).
- Chromium device emulation is enough evidence for the criteria; no check on a real phone is required.

Assumptions:
- Where the menu opens (left, right, above, below) is up to the developer as long as every criterion passes; the step 5 review covers the look (S story, no Figma).

API: none
Design: none (S)
Open questions: none

### S-2: Browser layout tests with Playwright — S — done
As a developer (human or agent) changing Autong's UI code, I want a command that loads the app in a real browser at real screen widths and checks its layout, so that layout bugs like S-1 are caught automatically instead of by hand.

Context (checked in the repo on 2026-12-06; tool chosen by the product owner):
- No browser or layout tests exist. `npm test` runs `vitest run`. There is no `vitest.config.*` and no `test` block in `vite.config.ts`, so Vitest runs in its default Node environment with no DOM. The only tests are `src/engine/occurrences.test.ts` and `src/engine/totals.test.ts`.
- Vitest 4.1.10 (installed) collects `**/*.{test,spec}.?(c|m)[jt]s?(x)` from the whole repo, excluding only `**/node_modules/**` and `**/.git/**` (`node_modules/vitest/dist/chunks/defaults.9aQKnqFk.js`). A Playwright file named `*.spec.ts` or `*.test.ts` anywhere in the repo would be run by `npm test` and fail there.
- Playwright looks for the same kind of names (`**/*.@(spec|test).?(c|m)[jt]s?(x)`) under the folder of its config file by default (https://playwright.dev/docs/api/class-testconfig), so a config at the repo root would also run the engine tests.
- Typecheck: `npm run build` runs `tsc -b`, which covers `src/` (`tsconfig.app.json`) and `vite.config.ts` (`tsconfig.node.json`) only. A Playwright config or test file outside `src/` is not type-checked unless a tsconfig includes it.
- `vite.config.ts`: base path is `process.env.VITE_BASE ?? '/'` (`/autong/` only in the Pages deploy). No `server` or `preview` block, so Vite's defaults apply: dev port 5173, preview port 4173, and a busy port makes Vite move to the next free port unless `strictPort` is set (https://vite.dev/config/server-options). The desktop shell expects the dev server at `http://localhost:5173` (`src-tauri/tauri.conf.json`). The `VitePWA` config has no `devOptions`, so the service worker exists only in the production build.
- CI (`.github/workflows/ci.yml`): one job on `ubuntu-latest`, Node 22: `npm ci`, `npm run lint`, `npm test`, `npm run build`, then uploads `dist`. Runs on a push to `main`, on pull requests into `main`, and by hand. With no pull requests on this solo project, CI runs only after a merge to `main`, at the same time as the Pages deploy (`deploy-pages.yml`, also on a push to `main`); a failing CI does not stop that deploy. `release.yml` also uses Node 22.
- Node: Playwright supports Node "latest 22.x, 24.x or 26.x" and Windows 11+ (https://playwright.dev/docs/intro). CI's Node 22 fits. The repo pins no Node version (no `.nvmrc`, no `engines`); the local Node version was not checked during refinement.
- A fresh browser (empty `localStorage`) shows the sample budget (`initialPreset`, `DEFAULT_INCOME` in `src/App.tsx`) in the default Cream theme. The month defaults to the current month, so the totals on screen change with the date. Fonts are bundled (`@fontsource/*` in `src/main.tsx`); nothing loads from the network. The four themes change colours only (`src/index.css`), not sizes.
- S-1 measured 320px with the theme menu open: `scrollWidth` equals the viewport width. The menu-closed state at 320px and 1280px was not recorded.

Acceptance criteria
- Given a clone of `main` with this change and the Playwright browser installed, when I run `npm run test:e2e` (name per decision 4), then Playwright starts the app by itself, runs the tests in headless Chromium, and every test passes. No server has to be started by hand.
- Given a fresh browser (empty storage) at 320×568 and at 1280×800, when the app has loaded (page title "Autong", the header wordmark visible, web fonts finished loading), then `document.documentElement.scrollWidth` equals `document.documentElement.clientWidth` while the theme menu is closed.
- Given a temporary CSS change that makes the page wider than the viewport at 320px (for example an element with `width: 400px`), when I run the e2e script, then the smoke test fails, the failure names the viewport width, and the command exits with a non-zero code. The temporary change is never committed; the developer records the failing output as evidence.
- Given `npm test`, then Vitest runs the same unit tests as on `main` and no Playwright file. Given the e2e script, then Playwright runs only the browser tests and none of `src/**/*.test.ts`.
- Given a test fails on a developer machine, then the e2e command still exits by itself; it does not wait on a report server or any prompt, so an agent's terminal never hangs.
- Given a machine without the Playwright browser, when I run the e2e script, then it fails with a message that names the install command. `CLAUDE.md` → Commands lists the e2e script and the one-time browser install command.
- Given a server is already listening on the port the e2e run uses (the developer's own `npm run dev`, another worktree's run, or another app), when I run the e2e script, then it either tests a server it started itself or stops with a message naming the busy port. It never runs the tests against a server it did not start (default from decision 3).
- Given any e2e run, pass or fail, then `git status` shows no new untracked files (Playwright's output folders, by default `test-results/` and `playwright-report/`, are ignored).
- Given the change, then `npm run lint`, `npm test` and `npm run build` pass, and `@playwright/test` is a devDependency only.
- Given the change, then `docs/design.md` → "Testing strategy" says how UI layout is tested and "Design decisions" has one entry for Playwright with Chromium.
- Given CI stays local-only (default from decision 1), then `.github/workflows/ci.yml` is unchanged and still passes.

Edge cases:
- First run needs a browser download. `npx playwright install chromium` fetches both the full Chromium and the separate headless shell; `--only-shell` fetches only the headless shell, enough for headless runs (https://playwright.dev/docs/browsers, https://github.com/microsoft/playwright/issues/33566). Sizes: one GitHub Actions log (Playwright 1.59.1, linux64) shows Chrome for Testing at 170.4 MiB and Chrome Headless Shell at 112 MiB (https://github.com/microsoft/playwright/issues/41133); Playwright's docs say browsers "take a few hundred megabytes of disk space when installed". Windows download sizes are unknown. On Windows the browsers go to `%USERPROFILE%\AppData\Local\ms-playwright`, outside the repo, shared by every project on the machine that uses the same Playwright version.
- Port in use: Vite silently moves to the next free port, while Playwright waits on the configured URL. If Playwright may reuse an existing server, it tests whatever answers on that port; if not, it stops with an error (https://playwright.dev/docs/test-webserver). Up to three developers may run in parallel worktrees (`docs/workflow.md`), each wanting the same port.
- Windows: the repo path contains a space (`Github Projects`); the server command and paths must work from it. Playwright ignores `gracefulShutdown` on Windows and force-kills the server; a run interrupted with Ctrl+C can leave a dev server holding the port (covered by the port criterion).
- Slow server start: Playwright waits 60 s for the server by default. On a first start Vite pre-bundles dependencies and may reload the page once; a preview server needs a full `npm run build` first. The test waits for the loaded state in the second criterion, never a fixed sleep.
- Loading: web fonts arrive after the first paint, and measuring before they load could pass or fail by chance; the second criterion waits for fonts.
- Empty: a fresh browser shows the sample budget, not an empty one. A budget with no pockets is not covered by S-2.
- Error: if the app throws on load, the wordmark is missing and the smoke test fails, as it should.
- Long numbers: the smoke test uses the sample budget, whose totals depend on the current month. Very long Rupiah amounts at 320px are not tested, and whether they overflow today is unknown, so they stay out of S-2 (it must be green on `main`). Candidate follow-up story.
- Small screens: 320px is the narrowest supported width (S-1 decision); nothing narrower is tested.
- Scrollbars: whether headless Chromium draws a classic scrollbar was not checked. Comparing `scrollWidth` with `clientWidth` (not `innerWidth`) works either way.
- Desktop app engines: Tauri uses WebView2 (Chromium) on Windows, WKWebView (WebKit) on macOS and WebKitGTK on Linux (https://v2.tauri.app/reference/webview-versions/). Chromium-only tests do not cover the macOS and Linux desktop engines; accepted under the S-1 decision that Chromium evidence is enough.

Out of scope:
- The theme-menu-in-viewport test. It is S-1's regression test, added after S-2 lands (see decision 5).
- Other browsers, visual screenshot comparison, interaction tests beyond loading the page.

Assumptions:
- Approving S-2 also approves adding `@playwright/test` as a devDependency (`.claude/agents/developer.md`: no new dependencies without asking).
- `npm ci` and `npm install` do not download browsers; only `npx playwright install` does (https://playwright.dev/docs/browsers describes browser install as its own step). The developer confirms this on the first install.
- The smoke test passes on today's `main`. It was not run during refinement (no shell in this session). If it fails on `main`, the developer stops and reports; the overflow becomes a new backlog item and is not fixed inside S-2.
- Viewport heights (568, 800) are the developer's choice; they do not affect the horizontal check.

Size: S. One dev dependency, one config, one smoke test, one script, ignore rules and two doc updates; no app code changes. It grows (still S) if CI is added (decision 1) or test files are type-checked (decision 6).

API: none
Design: none (S)
Open questions: none. The questions below were decided by the product owner on 2026-12-06, each with its recommended default (referred to above as decision 1–6), and the process changes after them were approved and applied at once.

Decisions:
1. Run the e2e tests in CI, or locally only? CI runs only after a merge to `main` (no pull requests here) and does not block the Pages deploy, so it would report a layout bug after it is already live. Each CI run would download the headless shell (about 112 MiB on linux64 per the log above) and install OS packages with `--with-deps`; Playwright advises against caching browsers because restoring the cache takes about as long as downloading (https://playwright.dev/docs/ci). Actions minutes on standard runners are free for public repos (https://docs.github.com/en/billing/concepts/product-billing/github-actions); this repo's visibility was not checked. Recommended: local only for S-2, with the developer and reviewer running it (see "Process changes to decide" below); add a CI job later as its own S story if a change ever slips through.
2. Which browsers? Recommended: Chromium only, matching the S-1 decision that Chromium emulation is enough evidence. Locally install the full Chromium (`npx playwright install chromium`) so `--headed` and `--ui` debugging work; `--only-shell` is the smaller choice if CI is added.
3. Dev server or production preview build? Recommended: the dev server. It is how S-1's evidence was taken, starts in seconds, needs no build and has no service worker. The trade-off: the bundled production CSS is not what is tested. Also recommended: the e2e run uses its own server and never reuses one already running (the port criterion), which keeps parallel worktrees and other apps from being tested by mistake; the cost is a few seconds per run and closing a server that holds the port.
4. npm script name? Recommended: `test:e2e`, with `npm test` staying unit-only so CI and the existing habit do not change.
5. Order with Sprint 01. Sprint 01's plan is not approved yet, so the sprint has not started and S-2 can still enter it. Options: (a) S-2 first, then S-1's fix with the theme-menu-in-viewport test as its dev test, both in Sprint 01; (b) S-1 as planned (browser measurements, no dev test), S-2 after it, and the theme-menu test as a follow-up story. Recommended: (a): the guard is written once, and S-1's evidence comes from that test instead of a hand-run script.
6. Type-check the Playwright config and tests? `tsc -b` does not cover them today, and Playwright runs TypeScript without type-checking. Recommended: yes, include them so `npm run build` catches type errors in tests.

Process changes (not part of S-2's code; approved and applied on 2026-12-06, before Sprint 01 started):
- `.claude/agents/developer.md` line 21: add `npm run test:e2e` to the commands that must pass. Lines 20 and 22: for layout work, a Playwright test can be the dev test and the evidence for a criterion.
- `.claude/agents/reviewer.md` line 22: add `npm run test:e2e`. The reviewer has a shell, so it can re-run the layout checks itself; this partly answers the Sprint 01 risk that the reviewer cannot measure again.
- `docs/workflow.md` step 4 ("runs lint, typecheck and tests") and Definition of Done ("Lint, typecheck and tests pass"): say whether "tests" includes the e2e script.
- `.claude/agents/tech-lead.md` line 17: optionally, plan a layout test task for UI stories.

### S-3: Theme menu covers its button when the toolbar text is large — S — done
As a user with large text, I want the theme menu to open beside its button instead of on top of it, so that I can still see which button opened it.

Known (Sprint 01 review, measured by the S-1 reviewer; cause re-read in the code on 2026-12-12):
- With 36px toolbar text, injected by `e2e/theme-menu.e2e.ts`, the menu covers the top of the theme button by about 13px at 480px and 720px. With normal text there is a 9px gap.
- Cause: `.theme-pop` sits at `bottom: 42px` from `.theme-wrap` (`src/App.css`). `.theme-wrap` is a flex item of `.tools`, so it stretches to the tallest tool button, while the 32px theme button stays at its top. Larger text makes the export and import buttons taller, so the menu's bottom edge moves down onto the theme button.
- The test misses it: its gap check (`e2e/theme-menu.e2e.ts:91`) turns an overlap into a gap of 0, which passes `<= 16`.
- The reviewer's suggested fix: `bottom: calc(100% + 10px)`. The fix is the developer's choice.
- Measured on 2026-12-12 (dev server, only the export and import text enlarged): the gap is 9px at 15px text and 2px at 20px; the menu starts to cover the button at 22px (the buttons grow to 43px) and covers 20px of it at 36px. Browser page zoom scales everything and does not cause it; text-only scaling does (Chrome Android text scaling, Firefox "Zoom Text Only", a large minimum font size). The product owner judged it minor but cheap to fix and kept it.
- Closing still works: a tap outside the menu closes it.

Acceptance criteria
- Given each case in `e2e/theme-menu.e2e.ts` (320, 360, 375, 380, 363, 720 and 1280px with normal text; 480 and 720px with 36px toolbar text), when the theme menu opens, then the menu's box does not overlap the theme button's box.
- Given the same cases, then the gap between the menu and the button is at least 4px and at most 16px (open question 1).
- Given the fix, then every other check in `e2e/theme-menu.e2e.ts` still passes (menu on screen, four options, select by dot and by label, no sideways scroll), and `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` pass.

Edge cases:
- Large text at 320–375px is not covered: with 36px text the `.tools` row itself gets wider than the screen (Sprint 01 risk). That is a different bug; candidate backlog item, not S-3.
- Where the menu opens (above, below, which side) stays the developer's choice, as in S-1; the human checks the look at step 5.
- The icon picker (`.icon-pop`, `top: 42px`) uses the same pattern, but its wrapper is not stretched (`.comp-title` centres its items). Not measured; out of scope.
- Empty, loading, error, long numbers: not applicable (a fixed list of four themes, no data).

API: none
Design: none (S)
Open questions: none. The question below was decided by the product owner on 2026-12-12, with its recommended default. Also decided then: no test change for this fix; the developer and reviewer measure the gap once in the browser.
1. Gap bound 4–16px? Recommended: yes. 16px is the existing "next to the button" bound from S-1. 4px is the menu's drop shadow (`box-shadow: 4px 4px 0`), so a smaller gap would put the shadow on the button. Today's normal gap is 9px; the suggested fix gives 10px at every text size.

### S-4: Run the Playwright tests in CI, and deploy the web app only after CI passes — S — done
As the product owner, I want every push to `main` to run the layout tests in CI and to reach the live web app only after all CI checks pass, so that a red build never goes live, even when a local run was skipped.

Known (checked in the repo on 2026-12-12):
- `.github/workflows/ci.yml`: one job on `ubuntu-latest`, Node 22: `npm ci`, lint, `npm test`, `npm run build`, upload `dist`. Runs on a push to `main`, on pull requests into `main`, and by hand. A newer run on the same ref cancels an older one (`cancel-in-progress: true`). No e2e step, no browser install.
- `.github/workflows/deploy-pages.yml`: on a push to `main` (and by hand) it builds with `VITE_BASE=/autong/` and publishes to Pages, with no link to CI, so a red build still goes live. Pages deploys never cancel each other (`group: pages`, `cancel-in-progress: false`).
- `playwright.config.ts`: one project (chromium), its own dev server on port 5180, `reporter: 'list'`, `forbidOnly: true`, no retries. Headless runs use Playwright's Chromium headless shell by default (https://playwright.dev/docs/browsers), about 112 MiB on linux64 (S-2).
- `docs/design.md` says the e2e tests are "Local only, not in CI" (Testing strategy, and the Layout tests row, whose reason "CI would only report after deploy" goes away with this story).

Decisions (product owner, 2026-12-12):
- The Pages deploy waits for CI to pass.
- No `dev` branch. Feature branches merge into `main` after the human's ok; `main` is the release line, and every merge to it deploys the web app.
- Desktop builds stay tag-triggered (`.github/workflows/release.yml`, `v*` tags); out of scope.
- The repo is public, so Actions minutes on standard runners are free.

Acceptance criteria
- Given a push to `main`, then CI runs `npm run test:e2e` as well as lint, unit tests and build, and the log lists every e2e test with its result.
- Given an e2e test fails in CI, then the CI run fails, and the log names the failing test, including its viewport width.
- Given a push to `main` whose CI run passes, then the Pages deploy runs and publishes exactly the commit CI tested.
- Given a push to `main` whose CI run fails or is cancelled, then no Pages deploy runs for it, and the live site stays on the last commit that passed.
- Given two pushes to `main` close together, then the live site ends on the newer commit once its CI passes, and a publish already under way is not cancelled.
- Given a manual run from the Actions tab, then the checks run first and the deploy follows only if they pass (assumption below).
- Given the change, then `docs/design.md` (Testing strategy and the Layout tests row) says the e2e tests run in CI and the deploy waits for CI; `release.yml` is unchanged, and `npm run test:e2e` on the human's machine behaves as before.

Edge cases:
- Wrong commit: a deploy started by the `workflow_run` event checks out "Last commit on default branch", not the commit CI tested, and starts "regardless of the conclusion" of CI unless it checks for `success` (https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows). Either can put an untested commit live; the third and fourth criteria guard against both. How the deploy is wired is the tech lead's call.
- Cancel rule: `ci.yml` cancels an older run when a newer push lands. Whatever the wiring, that rule must not stop a Pages publish already under way.
- Every CI run is a first start of the dev server: Vite pre-bundles dependencies and may reload the page once (Sprint 01 risk). The tests already wait for the loaded state; a flaky failure now blocks a deploy.
- Pull requests: CI also runs on pull requests into `main` (none today); a pull request never deploys.
- Slower release: the site goes live after CI (browser download, OS packages, e2e run) instead of at the same time.
- Still not caught: the tests run against the dev server, not the Pages build with `/autong/` (S-2 decision 3).
- Proving "red CI does not deploy" without leaving a broken commit on `main` is the tech lead's call.
- Empty, loading, error, long numbers, small screens: not applicable (no UI change).

Assumptions:
- The manual deploy (`workflow_dispatch`) stays, and also runs the checks first, so no path skips CI.
- No retries in CI, as locally: a flaky test is fixed, not retried. If flakiness blocks deploys, it becomes a backlog item.
- Approving S-4 approves `--with-deps` installing OS packages on the CI runner (nothing changes in the repo).

Size: S, kept. Two workflow files and one doc; no app code. The deploy gate was folded in by the product owner's decision.

API: none
Design: none (S)
Open questions: none. The questions below were decided by the product owner on 2026-12-12, each with its recommended default.
1. Browsers in CI? Recommended: Chromium only, headless shell (`npx playwright install --with-deps --only-shell chromium`), the same as local runs and the S-1 decision that Chromium evidence is enough. WebKit (iPhone Safari, the macOS desktop app) has never run here, so its result on today's layout is unknown and a failure would block deploys; a separate story if a bug ever shows up there.
2. Cache the browser download? Recommended: no. Playwright's CI guide says caching browser binaries "is not recommended": restoring the cache takes about as long as downloading, and the OS packages cannot be cached (https://playwright.dev/docs/ci). Minutes are free on this public repo.

### S-5: Long Rupiah amounts on a 320px screen — S — done
As a user on a small phone, I want long Rupiah amounts to stay readable and on screen, so that I can check my budget at any width.

Known (read in the code on 2026-12-12; nothing measured):
- Amounts show as `Rp` plus `toLocaleString('id-ID')`, with dots between thousands (`rp()` in `src/App.tsx`): `Rp7.000.000`. A shortfall shows as `Rp-1.500.000`. Input fields show the number without `Rp`.
- Seven places show an amount (`src/App.tsx`, `src/App.css`, all bold): the income field `#income` (16px; 150px wide, the full row at 520px and below); the summary's "total need" and "remaining" (`.stat-value`, 22px, side by side in `.stats`, which does not wrap); a pocket's total and a one-item pocket's need (`.comp-total`, 18px, `nowrap`); an item's amount (`.amount-input`, 15px, fixed 96px); an item's need (`.item-need`, 15px, `nowrap`, at least 96px).
- At 320px the summary's content is about 251px wide (320 minus 2×14 page padding, 2×18 card padding, 2×2.5 border), shared by both stats and a 16px gap.
- A daily item's need is its amount × 28–31, so needs and totals run longer than the amounts typed.
- The layout switches at 520px (`@media (max-width: 520px)`). At 521px the one-line item rows return with the least room they ever get; from 640px up the page width is capped (`.app`, `max-width: 640px`).
- Typing has no limit: the inputs keep every digit typed.

Longest realistic amount (open question 1): 9 digits, `Rp999.999.999` (13 characters), and `Rp-999.999.999` (14) for a shortfall. For scale: the highest provincial minimum wage in 2026 is Jakarta's Rp5.729.876 a month (https://ekonomi.bisnis.com/read/20251224/12/1939424/sah-ump-dki-jakarta-2026-naik-617-tembus-rp572-juta), and the sample income is Rp7.000.000; 9 digits cover more than 100 times that.

Acceptance criteria
- Given a budget where all seven places show a 9-digit amount and "remaining" shows `Rp-999.999.999`, at viewport widths 320, 360, 375, 521 and 720px (open question 2), when the page has loaded (fonts ready), then the document has no horizontal scroll (`scrollWidth` equals `clientWidth`).
- Given the same budget and widths, then every amount is shown in full: an input's text fits it while not focused (`scrollWidth <= clientWidth`), and a shown amount's box lies inside its card and the viewport.
- Given the same budget and widths, then no amount overlaps another control in its row (name field, frequency pill, `× N`, the ✕ delete button).
- Given an amount longer than the bound (a typo with extra zeros, 13 digits), at 320px, then the page still has no horizontal scroll; the amount need not be fully readable.
- Given today's CSS, the new Playwright test is committed first and its result is recorded: it fails where the layout breaks today. If it passes everywhere, no CSS changes and the test stays as a guard. Then `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` pass.
- Given the same budget and widths, then every control in a pocket's rows (name field, frequency pill, amount, `× N`, need, the ✕ delete button) lies inside its card's content box, not in its padding. Added by the product owner on 2026-12-12, during the sprint: S-5 T2 found that at 320px a one-item pocket with a 9-digit total pushes ✕ 8px past the card's edge, and 9-digit item rows run 10–16px into the card's padding. Both were already on `main` before S-5.

Edge cases:
- Shortfall: "remaining" adds a minus sign; the bound includes it. The format itself (`Rp-`, dot separators) stays as it is.
- Date: needs depend on the month's length; the test's values must not change with today's date.
- Empty: a budget with no pockets shows only the summary; its amounts are short.
- Pocket names: a longer total squeezes the name field (it can shrink to 40px). Names are only covered by the overlap criterion.
- Typing more than 15 digits loses precision (JavaScript numbers); out of scope.
- Large text: font sizes are in px; out of scope.
- Small screens: 320px is the narrowest supported width (S-1 decision). Loading, error: not applicable (local data only).

Assumptions:
- That it breaks today is a guess from estimated glyph widths (Comic Neue Bold digits about 0.55em, not measured): two 9-digit stats at 22px would need about 150px each, more than the roughly 117px each gets at 320px; the 96px item inputs may clip 9 digits. The test measures it first.
- If the fix needs a new summary layout rather than a CSS tweak, the story may grow to M with a design step; the developer stops and reports.

API: none
Design: none (S); the human checks the look at step 5.
Open questions: none. The questions below were decided by the product owner on 2026-12-12, each with its recommended default.
1. Longest realistic amount: 9 digits (`Rp999.999.999`)? Recommended: yes, for income, totals and item amounts alike. Beyond it, only "no horizontal scroll" is required (fourth criterion).
2. Widths: 320, 360, 375, 521, 720px? Recommended: yes. 320 is the narrowest supported width, 360 and 375 are the phone widths S-1 used, 521 is the tightest one-line layout, and 720 is the desktop app's default (wider screens look the same, capped at 640px).

### S-6: Run CI on every story branch push — S — done
As the product owner, I want CI to run by itself when a story branch is pushed, so that every step 5 report has a Linux run without a manual start.

Known (Sprint 02 retro, 2026-12-12): `.github/workflows/ci.yml` runs on pushes to `main`, pull requests to `main` and `workflow_dispatch`. Story branches need `gh workflow run ci.yml --ref <branch>` after each push. The deploy job already runs only for `refs/heads/main`.

Also known (re-read in `ci.yml` on 2026-12-13): the `deploy` job has `needs: web` and `if: github.ref == 'refs/heads/main'` with the implicit `success()`. The `web` job cancels older runs on the same ref only (`group: ci-${{ github.ref }}`), so runs on different branches never cancel each other. `v*` tags are built by `.github/workflows/release.yml`. Branch filters: `'**'` "matches all branch and tag names", slashes included, and when only `branches` is set, a tag push does not start the workflow (https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax, `on.push` filters and the filter pattern cheat sheet). A plain `on: push` would also run on tags.

Acceptance criteria
- Given a push of any branch other than `main` (for example `feat/S-6-ci-on-branches`), when it reaches GitHub, then CI starts by itself, the `web` job runs every check (lint, unit tests, build, e2e), and `deploy` is skipped.
- Given a push to `main`, then exactly one CI run starts for it, and the deploy follows only if `web` passes (as today).
- Given a push of a `v*` tag, then `ci.yml` does not start (only `release.yml` does); given a manual run from the Actions tab on any branch, then CI still runs.
- Given the change, then the comment at the top of `ci.yml` describes the new triggers, and `release.yml` is unchanged.

Edge cases:
- A throwaway branch pushed to prove a failure (as in Sprint 02 T2) now runs CI by itself; no manual start is needed.
- More runs: one per branch push. The repo is public, so standard runners are free (S-4 decision).
- Forks: with no `pull_request` trigger, a pull request from a fork gets no CI run. None are expected on this solo project; add the trigger back if that changes.
- Empty, loading, error, long numbers, small screens: not applicable (no UI change).

API: none
Design: none (S)
Open questions: none. Decided in fast-lane refinement on 2026-12-13: (1) every branch, not only `feat/**` and `fix/**`, so a branch with any other name (a throwaway test branch, `docs/…`) is checked too and no naming rule has to be remembered; (2) a push to `main` runs once, as today; (3) the `pull_request` trigger is removed: there are no pull requests here, and a pull request from a branch of this repo would run CI twice (once for the push, once for the pull request); (4) `workflow_dispatch` stays; (5) the `deploy` job's condition is unchanged. The exact YAML is the developer's choice.

### S-7: Theme menu test misses an overlap — S — done
As the product owner, I want the theme menu test to fail when the menu covers its button, so that undoing S-3's fix cannot pass CI.

Known (S-3 reviewer, 2026-12-12): the gap check at `e2e/theme-menu.e2e.ts:91` turns an overlap into a gap of 0, which passes. With S-3's fix reverted, the e2e suite stays green.

Also known (re-read in the code on 2026-12-13): line 91 is `Math.max(m.y - (b.y + b.height), b.y - (m.y + m.height), 0)`, checked only with `toBeLessThanOrEqual(16)`. S-3's fix is `.theme-pop { bottom: calc(100% + 10px) }` in `src/App.css`; before it was `bottom: 42px`. With the old rule S-3 measured a 9px gap at normal text and a 20px overlap at 36px toolbar text, the size the test's two large-text cases (480 and 720px) inject. S-3's agreed bound: no overlap, gap 4–16px.

Acceptance criteria
- Given each case in `e2e/theme-menu.e2e.ts`, when the menu is open, then the test fails if the menu's box overlaps the theme button's box, and it checks that the vertical gap between them is at least 4px and at most 16px; a failure message gives the measured gap or overlap in px.
- Given `.theme-pop` set back to `bottom: 42px` in `src/App.css` (a temporary change, never committed), when `npm run test:e2e` runs, then the two large-text cases fail and the command exits with a non-zero code. The developer records the failing output as evidence.
- Given today's CSS, then every test in `e2e/theme-menu.e2e.ts` passes, no file in `src/` changes, and `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` pass.

Edge cases:
- With the old rule the normal-text cases keep a 9px gap and still pass; only the large-text cases catch the revert. That is enough: the bug only shows with large text.
- The menu opens above the button today. The check holds whichever side it opens on, since S-1 leaves the side to the developer.
- Empty, loading, error, long numbers: not applicable (a fixed list of four themes). Small screens: the 320–375px cases are already in the test.

API: none
Design: none (S)
Open questions: none. Decided in fast-lane refinement on 2026-12-13: the test uses S-3's 4–16px bound, already agreed by the product owner, instead of only "no overlap"; test-only change, no CSS change; the revert is shown once by hand and not kept as a separate test.

### S-8: One-item pocket at 521px, and long typos in it — S — done
As a user, I want a one-item pocket's name and amounts to stay readable at every width, so that a large amount does not hide what the pocket is.

Known (S-5 developer and reviewer, 2026-12-12, measured on Windows):
- At 521px with a 9-digit amount, a one-item pocket's name field shrinks to its 40px minimum, so a name like "House" may be cut. The pill spills 7.3px out of `.solo-id` (2.6px with income 0). It stays inside the card and overlaps nothing.
- At 320px, a 13-digit typo in a one-item pocket puts ✕ 21px past the card's content box, on its border. S-5's AC 4 allows it. The reviewer's suggested fix: `max-width: 7em; overflow: hidden; text-overflow: ellipsis` on `.solo-val .comp-total`, as `.item-need` has.
- At 320px, the widest daily 9-digit need would leave about 2.9px in its row. Computed from measured glyph widths, not tested.

Also known (re-read in the code on 2026-12-13):
- At 521px and up the one-item row is one line (`src/App.css`): `.solo-id` (34px icon, name field with `flex: 1; min-width: 40px` in the 22px hand font, pill) shares `.solo-row` with `.solo-val` (`flex: none`: 96px amount field, `× N`, `.comp-total` at 18px, ✕), all with 10px gaps. `.solo-val` never shrinks, so a longer need takes its room from the name field. At 520px and below the row wraps onto two lines, and `.solo-val` gets 4px gaps and a 15px total.
- `e2e/long-amounts.e2e.ts`: the one-item pockets are "House" in budget A (need `Rp100.000.000`) and budget B (`Rp999.999.999`). The 13-digit typo sits in a two-item pocket, and the typo case checks only for sideways scroll. The only daily item is budget C's "Meals" (need `Rp310.000.000`). Nothing checks the name field's width or the pill against `.solo-id`.
- Rough estimate (glyph widths of the name font not measured): giving the one-line row the narrow-screen values (4px gaps in `.solo-val`, a 15px total) frees about 38px; showing "House" in full needs about 20–30px more than today. So a fix inside the row looks possible.

Acceptance criteria
- Given each one-item pocket in `e2e/long-amounts.e2e.ts` with a 9-digit need, at every width the test runs (320, 360, 375, 521 and 720px), when the page has loaded, then the name field shows its 5-letter name (for example "House") in full while not focused (`scrollWidth <= clientWidth`, S-5's check for inputs), and the pill's box lies inside `.solo-id`.
- Given the typo case at 320px with a one-item pocket whose amount has 13 digits, then its ✕ and every other control in its row lie inside the card's content box, and the page has no sideways scroll; the need may be cut with an ellipsis.
- Given a daily item with the widest 9-digit need (`× 31`), added to the test both as an item in a multi-item pocket and as a one-item pocket, then every S-5 check and the checks above pass for it at every width the test runs.
- Given today's CSS, the new checks are committed first and their result is recorded (they fail where the layout breaks today); after the fix, `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` pass, locally on Windows and in CI on Linux.

Edge cases:
- Stop rule: if the first criterion can pass at 521px only by moving part of the row onto a second line at 521px and up (for example raising the 520px breakpoint for one-item pockets), by a markup change, or by cutting a 9-digit need, the developer stops and reports. That part needs a product decision and leaves the fast lane; the 320px parts can still ship on their own.
- Look: smaller gaps or a smaller total in the one-line row change the desktop look of one-item pockets; the product owner sees it at the gate.
- Linux CI may render text a pixel or two wider or narrower than Windows (Sprint 02); leave a few px of room on tight fits.
- The widest daily need's value is the developer's pick from glyph widths, as budget C's comment does; the test month stays August 2026 (`× 31`).
- Names longer than 5 letters may still be cut at 521px next to a 9-digit need; out of scope. An empty name (placeholder "pocket name") is not checked.
- A 13-digit typo at 521px and up is not covered; S-5 asks only for no sideways scroll at 320px.
- Loading, error: not applicable (local data only). Small screens: 320px is the narrowest supported width (S-1 decision).

API: none
Design: none (S)
Open questions: none. Decided in fast-lane refinement on 2026-12-13: (1) "readable" means a 5-letter name, "House" (the name in the test and in the measured case), shows in full; this is used instead of a px floor because the name font's glyph widths were not measured, so any px number would be a guess; (2) widths: every width the test already runs; (3) the typo case gets a one-item pocket with a 13-digit amount, and the existing two-item typo stays; the need may be cut with an ellipsis, as `.item-need` and `.stat-value` already are; (4) the widest daily need is checked both in an item row and in a one-item pocket, because the 2.9px estimate does not say which row it is for; (5) how to fix is the developer's choice within the stop rule.

### S-9: Deploy job nits — S — done
As the product owner, I want the live web app to show only the newest `main`, and a failed CI run to keep its build, so that a rerun cannot roll the site back and a failure is easier to check.

Known (S-4 reviewer, 2026-12-12): re-running an old `main` run publishes that old commit to Pages again (this was so before S-4 too). The `web-dist` upload now comes after the e2e step, so a run whose e2e tests fail leaves no build artifact.

Also known (re-read in `.github/workflows/ci.yml` on 2026-12-13): `Upload PWA build` (`web-dist`) is the last step of `web`, after `Layout tests (e2e)`. The `deploy` job does not use that artifact; it builds again with `VITE_BASE=/autong/`. `deploy` has `needs: web` and `if: github.ref == 'refs/heads/main'` with no status function, so a red `web` skips it (the file's comment: never add `always()`, `!cancelled()` or `failure()`). A re-run uses the same `GITHUB_SHA` and `GITHUB_REF` as the original run (https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs).

Acceptance criteria
- Given a CI run whose build passes and whose e2e tests fail, then the run is red, it still has the `web-dist` artifact, and `deploy` is skipped.
- Given a re-run of an older `main` run whose commit is no longer the head of `main`, then the `actions/deploy-pages` step does not run, the log says the commit is not the head of `main` and names both commits, and the run is not marked failed for that reason.
- Given a push to `main`, a manual run on `main`, or a re-run of the newest `main` run, then the deploy publishes that commit, as today.
- Given the change, then `deploy` still runs only after a green `web` on `main` (no `always()`, `!cancelled()` or `failure()` on it), and the head check adds no third-party action and no secret.

Edge cases:
- Old runs: a re-run uses its run's commit, and so (inferred) that commit's `ci.yml`. Runs made before this change have no head check, so re-running them can still publish an old commit. Proof for the second criterion therefore needs two `main` commits made after the merge; until then, the developer shows the check's logic on the branch (for example the comparison run against an older commit and the head).
- Race: if a newer push lands on `main` while an older run is still in CI, the older run's deploy now skips. If the newer run then fails, the live site stays on the commit before both until a later push passes. Rare with one human; accepted. S-4's "the live site ends on the newer commit once its CI passes" still holds.
- Whether the check is a step inside `deploy` or a small job before it, and where in the job it runs, is the developer's choice; closer to the publish step leaves a smaller window.
- A failed build (not e2e) still leaves no artifact, since there is no `dist` to upload.
- Empty, loading, error, long numbers, small screens: not applicable (no UI change).

API: none
Design: none (S)
Open questions: none. Decided in fast-lane refinement on 2026-12-13: both are fixed, since each is a few lines in `ci.yml`; (a) the upload moves to right after the build step, so it needs no status function; (b) the deploy compares its commit with the current head of `main` and skips the publish when they differ; that run ends green, not red, because nothing is broken; a re-run of the newest run still deploys.

### S-10: CI actions on Node 24 — S — ready
As the product owner, I want the workflows on action versions that run on Node 24, so that CI and releases keep working when GitHub drops Node 20.

Known (CI annotations, checked by the orchestrator on 2026-12-13): GitHub warns "Node.js 20 is deprecated. The following actions target Node.js 20 but are being forced to run on Node.js 24" for:
- `.github/workflows/ci.yml`: `actions/checkout@v4`, `actions/setup-node@v4` and more. The file also uses `actions/upload-artifact@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`.
- `.github/workflows/release.yml`: `actions/checkout@v4`, `actions/setup-node@v4`. The file also uses `dtolnay/rust-toolchain@stable`, `swatinem/rust-cache@v2`, `tauri-apps/tauri-action@v0`, and has `workflow_dispatch`.

Acceptance criteria
- Given a CI run (the `web` and `deploy` jobs) and a release build, then neither shows the Node 20 deprecation annotation.
- Given the change, when CI runs on a branch and when the deploy runs on `main`, then both still pass.
- Given a manual `workflow_dispatch` run of `release.yml`, then the build still produces all 7 installers; the draft release it creates is deleted afterwards.
- Given the change, then only the major versions of the warned actions are bumped, and nothing else in the workflows changes.

Edge cases:
- The annotation names only some actions ("and more"); the developer reads each run's full annotation list and bumps every action it names.
- A new major version may change inputs or defaults; the developer checks each action's release notes and stops if a bump needs more than a version change (that leaves the fast lane).
- Empty, loading, error, long numbers, small screens: not applicable (no UI change).

API: none
Design: none (S)
Open questions: none. Decided in fast-lane refinement on 2026-12-13: only major-version bumps of the warned actions and no other workflow change; the release build is proved by one manual `workflow_dispatch` run, with its draft release deleted afterwards, instead of a real tag.
