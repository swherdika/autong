# Sprint 02 — 2026-12-12 → 2026-12-18
Goal: CI guards the live web app, and the layout holds up with large text and long amounts.

## Stories
Order: S-4 T1, S-3 and S-5 T1 start together, each in its own worktree. S-4 merges first, so S-3 and S-5 reach `main` through the new CI gate. S-5 T2 starts after S-3 is merged: both edit `src/App.css`.

- [x] S-4 Run the Playwright tests in CI, and deploy the web app only after CI passes (S) — tasks: T1, T2, T3
  - **T1: Run e2e in CI and gate the Pages deploy on it.** Developer, one session. Branch `feat/S-4-ci-e2e-deploy-gate`. No app or test code change.
    - Files:
      - `.github/workflows/ci.yml`:
        - `web` job, after Build: `npx playwright install --with-deps --only-shell chromium`, then `npm run test:e2e`. Upload of `web-dist` stays.
        - A `deploy` job, moved in from `deploy-pages.yml` with its steps unchanged: checkout, setup-node, `npm ci`, build with `VITE_BASE: /autong/`, configure-pages, upload-pages-artifact, deploy-pages, `environment: github-pages`.
        - Header comment updated (it now also deploys).
      - `.github/workflows/deploy-pages.yml`: deleted.
      - `docs/design.md`: Testing strategy (line 99 on) and the Layout tests row (line 122) say the e2e tests run locally and in CI and the Pages deploy waits for CI; drop "Local only, not in CI" and "CI would only report after deploy". One new Design decisions row for the deploy gate. Update "Last updated".
      - `docs/roadmap.md` line 49: the workflow file name `deploy-pages.yml` → `ci.yml`, nothing else on that line.
      - Not touched: `.github/workflows/release.yml`, `playwright.config.ts`, `package.json`, `e2e/`, `src/`.
    - Wiring (the story leaves it to the tech lead):
      - One workflow, two jobs. `deploy` has `needs: web` and `if: github.ref == 'refs/heads/main'`. Both jobs run in the same workflow run and check out the same `github.sha`, so the deployed commit is the tested commit (AC 3). An `if` without a status function gets an implicit `success()`, so a failed or cancelled `web` skips `deploy` (AC 4). The `if` must not contain `always()`, `!cancelled()` or `failure()`.
      - Pull requests (ref `refs/pull/…`) and manual runs on other branches never deploy. A manual run on `main` runs the checks, then deploys (AC 6).
      - No `workflow_run` trigger: it checks out the default branch's latest commit instead of the tested one, starts whatever CI's conclusion, and its `branches` filter also matches a fork's pull request from a branch named `main`. One workflow has none of these.
      - Concurrency moves from workflow level to job level. `web`: `group: ci-${{ github.ref }}`, `cancel-in-progress: true` (as today). `deploy`: `group: pages`, `cancel-in-progress: false` (as `deploy-pages.yml` today). Kept at workflow level, a newer push would cancel the whole older run, including a publish under way. At job level, a newer push cancels only an older `web` that is still running (its `deploy` is then skipped); a running publish finishes; a `deploy` waiting behind it is replaced by the newer one, because GitHub keeps one pending job per group. The live site ends on the newest passing commit (AC 5).
      - Permissions: `contents: read` at workflow level; the `deploy` job adds `pages: write` and `id-token: write`. Today `ci.yml` sets none and gets the repo default.
      - The `deploy` job builds the tested commit again with the Pages base path, as today.
    - Also prepare for T2, do not push: a throwaway local branch `test/S-4-red-ci` from T1's branch, with two commits: (1) `deploy`'s `if` also accepts `refs/heads/test/S-4-red-ci`; (2) the 320px smoke test forced to fail (e.g. a temporary 400px-wide element in `e2e/smoke.e2e.ts`). The forced failure lives in a test file, never in `src/`, so even a leaked deploy would publish the same app as the live one.
    - Local evidence: `npm run lint`, `npm test`, `npm run build` pass; `npm run test:e2e` passes as on `main` (AC 7).
  - **T2: Prove the gate on GitHub before the merge.** Orchestrator, after T1; needs decision 1. The reviewer then reviews T1 with these runs.
    1. Confirm which GitHub account `gh` uses. The `github-pages` environment allows deploys from `main` only (custom branch policy, checked 2026-12-12), so no other branch can publish: a second net under T2.
    2. Push T1's branch (never `main`) and run `gh workflow run ci.yml --ref feat/S-4-ci-e2e-deploy-gate`. Expect `web` green with every e2e test listed in the log (AC 1), and `deploy` skipped (not `main`).
    3. Push the throwaway branch at commit (1), run CI on it, and cancel the run while `web` is still going (`gh run cancel <id>`). Expect: run cancelled, `deploy` never starts (AC 4, cancelled).
    4. Push commit (2) and run CI on it. Expect: `web` red, the log naming "no horizontal scroll at 320px" (AC 2); `deploy` skipped (AC 4, red).
    5. After steps 2–4, the newest Pages deployment (`gh api repos/{owner}/{repo}/deployments?environment=github-pages`) is still the live commit. Then delete the throwaway branch locally and on GitHub.
  - **T3: Prove it on `main` after the merge.** Orchestrator, after the human's ok and the merge.
    - AC 3: the merge push runs `web`, then `deploy`, in one run; that run's head sha, the newest Pages deployment's sha and `main` are the same commit.
    - AC 5: push the "S-4 done" docs commit while the merge run's `deploy` job is in progress. Expect: that publish ends in `success`, not cancelled; the docs commit's run deploys after it; the newest deployment is the docs commit. Both commits are good, so nothing broken goes live.
    - AC 6: `gh workflow run ci.yml --ref main`: `web`, then `deploy` (republishes the same commit).
    - If any of these fails, the live site stays on the last good commit (the gate can only remove deploys); fix forward on a new branch.
  - Evidence per acceptance criterion:
    | AC | Evidence | Result (2026-12-12) |
    |---|---|---|
    | 1 e2e in CI, every test listed | T2 step 2 run log | Pass: run 48972533394, 11 e2e passed on Linux |
    | 2 Failing e2e fails CI, names test and width | T2 step 4 run log | Pass: run 48972610130, "no horizontal scroll at 320px", Expected 320, Received 400 |
    | 3 Green CI deploys the tested commit | T3: run sha = deployment sha = `main` | Pass: run 48974202701 tested and deployed c1532e6 |
    | 4 Red or cancelled CI deploys nothing | T2 steps 3–5; the reviewer checks `needs: web` and an `if` with no status function | Pass: cancelled run 48972537399 (deploy 0 steps) and red run 48972610130 (deploy skipped); newest deployment stayed 6a238ba |
    | 5 Two close pushes end on the newer commit, publish not cancelled | T3 docs-commit push; the reviewer checks concurrency sits on the jobs, not the workflow | Pass: c4d4777 pushed while c1532e6's deploy ran; that deploy succeeded, then c4d4777 deployed (run 48974287276) |
    | 6 Manual run checks first | T3 dispatch on `main`; T2 step 2 for a branch | Pass: run 48974454042 on `main`, `web` then `deploy` |
    | 7 Docs updated, `release.yml` unchanged, local e2e as before | The diff; T1's local run | Pass: reviewer; e2e 11/11 locally |
  - Step 5 check for the human: the red run's graph in the Actions tab (`web` failed, `deploy` skipped).

- [x] S-3 Theme menu covers its button when the toolbar text is large (S) — tasks: T1
  - One developer, one session, branch `fix/S-3-theme-menu-large-text`. No design task (S), no API task.
  - No test change: the product owner dropped test-first for this one-line fix (2026-12-12). `e2e/theme-menu.e2e.ts` stays as it is.
  - **T1: Fix.** File: `src/App.css`, the `.theme-wrap` and `.theme-pop` rules (lines 223–236) only.
    - Cause (story): `.theme-wrap` stretches to the tallest tool button while the 32px theme button stays at its top, so `bottom: 42px` moves down onto the button as the text grows.
    - The S-1 reviewer's suggestion, `bottom: calc(100% + 10px)`, anchors the menu to the top of the wrapper, which is the top of the button: a 10px gap at every text size. `align-self: flex-start` on `.theme-wrap` does the same. Developer's choice.
  - Not touched: `src/App.tsx`, `e2e/`; `.icon-pop` and large text at 320–375px (out of scope in the story).
  - Evidence: a one-off measurement in the browser, not committed: the signed gap between menu and button with the export and import text at 15, 22 and 36px, before and after the fix (AC 1, 2); `npm run test:e2e` still passes (AC 3); lint, unit tests and build pass.
  - Step 5 check for the human: open the theme menu with a large minimum font size (Chrome Settings → Appearance → Customize fonts) and look at where it sits.

- [x] S-5 Long Rupiah amounts on a 320px screen (S) — tasks: T1, T2, T3
  - One developer, branch `fix/S-5-long-amounts-320`. T1 and T2 may be separate sessions; the branch carries the work.
  - **T1: Failing test first, which is also the measurement.** File: `e2e/long-amounts.e2e.ts` (new), nothing else.
    - Fixed date: `page.clock.setFixedTime(…)` before `page.goto`, e.g. a day in August 2026 (31 days: daily × 31, weekly × 5), so needs never change with today's date.
    - Seed the budget before the page loads: `page.addInitScript` writes `autong.state.v1` as `{ preset, income }`, the shape `src/storage.ts` reads.
    - Budgets (decision 2). A, every place 9 digits, e.g.: income 999.999.999; a two-item pocket with a monthly item of 299.999.999 and a weekly item of 100.000.000 (need 500.000.000, pocket total 799.999.999); a one-item pocket, monthly 100.000.000; total need 899.999.999, remaining 100.000.000. B, the widest summary row: income 0; one pocket, monthly 999.999.999; total need `Rp999.999.999`, remaining `Rp-999.999.999`. Typo (AC 4): an item amount of 13 digits, at 320px only.
    - One test per budget and width (320, 360, 375, 521, 720), with both in the title; fresh context; wait for the title, the wordmark and `document.fonts.ready`.
    - Checks:
      - AC 1: document `scrollWidth === clientWidth`.
      - AC 2: `#income` and each `.amount-input`, not focused: `scrollWidth <= clientWidth`. Each `.stat-value`, `.comp-total` and `.item-need`: its box inside its `.summary` or `.card`, and inside `0..clientWidth` (horizontal only; the list scrolls vertically).
      - AC 3: in each `.item`, `.solo-row`, `.comp-head`, no amount box overlaps another control (name input, pill, `.item-calc`, `.del`); the two stats do not overlap each other.
      - Collect every problem into one list per test, as `e2e/theme-menu.e2e.ts` does, so one run shows the whole picture.
    - Commit the test alone. The developer's report lists what fails: element, width, budget, by how many px. That data feeds the stop rule below. If everything passes, S-5 ends here: no CSS change, and the test stays as a guard (AC 5).
  - T1 result (2026-12-12, commit 6efc9ad after the rebase; first 944aab4): 4 of 11 tests red, only the summary stats. Budget A at 320px: "remaining" 22px past `.summary`, page scrolls 7px. Budget B at 320 and 360px: `Rp-999.999.999` breaks onto 2 lines. Typo at 320px: page scrolls 96px. Item rows fit 9 digits. T1 added a check the plan did not list: a shown amount stays on one line, so `Rp-` cannot break from its digits. The product owner kept it as part of AC 2 (2026-12-12).
  - **T2: Fix.** Starts after S-3 is merged: first rebase the branch on `main` (no conflict: T1 only adds a file). File: `src/App.css`, the amount and summary rules (lines 104–140 and 260–309) only.
    - Stop rule (the story's "may grow to M"): S covers changes to existing rules in `src/App.css` that keep every element in its current row and order: font size, width, gap, `min-width`, overflow and ellipsis on long amounts. Stop and report, with T1's measurements and the options, if the fix needs any of these: a stat, the income field or an amount moved to another line or position (e.g. the two stats stacked); a markup change in `src/App.tsx`; a change to the amount format. Also stop if the test is still red at the end of the session. The human then decides: accept the change as S and judge the look at step 5, or make it M with a design step.
    - Not a fix: `overflow-x: hidden` or `clip` on `html`, `body`, `.app` or `.list`. It hides the scroll without fitting the amounts, and it would blind S-2's smoke test.
    - Leave a few px of room on tight fits (e.g. 9 digits in the 96px `.amount-input`): CI renders on Linux, where text can be a pixel or two wider or narrower than on Windows.
  - T2 result (2026-12-12, commit d091c39 after the rebase; first ea13f2e): 22/22 e2e green on Windows and on Linux CI (run 48975537355). Summary stats drop to 18px at 520px and below; amounts past 9 digits get an ellipsis.
  - **T3: Pocket rows inside the card (AC 6, added by the product owner on 2026-12-12).** Same branch; first rebase it on `main`.
    - Test first: add the AC 6 check to `e2e/long-amounts.e2e.ts` (each control in `.item`, `.solo-row` and `.comp-head` inside its `.card`'s content box, budgets A and B, all five widths), run it, record what fails, commit the test alone.
    - Fix: `src/App.css`, the pocket and item row rules only. T2's stop rule applies, and so does its rule against hiding overflow.
  - T3 result (2026-12-12): test 3252c32 red in 2 of 11 tests, 320px only: ✕ 7–27px past the content box. Fix add6231: 4px gaps in the money row and a 15px one-item pocket total at 520px and below.
  - Review fix (2026-12-12): the reviewer found `0` is the widest digit, so `Rp500.000.000` was cut by 2px at 320px; budget B could not see it. Test 4a2ba2a adds budget C (`Rp500.000.000` / `Rp-500.000.000`, a daily `× 31` row), red at 320px only. Fix fabb500: summary stats 17px at 520px and below (9px spare). Fix b9f69cd: the `.item-need` ellipsis applies only at 520px and below, so a 10-digit need shows in full on wider screens, as before. Final: 27/27 e2e on Windows and on Linux CI (run 48989331067). Not fixed: a typo in a one-item pocket puts ✕ on the card's border (AC 4 allows it); the widest daily 9-digit need leaves about 2.9px, computed, not tested.
  - Evidence: T1's red output and T2's green `npm run test:e2e` run, test names per AC; lint, unit tests and build pass.
  - Step 5 check for the human: Chrome device mode at 320px, type a 9-digit income and a 9-digit item amount, look at the summary and that row.

Parallel groups:
- Group 1, from day 1, three worktrees: S-4 T1 ‖ S-3 T1 ‖ S-5 T1. No common files: S-4 touches `.github/workflows/ci.yml`, `.github/workflows/deploy-pages.yml`, `docs/design.md`, `docs/roadmap.md`; S-3 touches `src/App.css` only; S-5 T1 only adds `e2e/long-amounts.e2e.ts`. They share the `e2e/` folder, not a file. Each worktree needs its own `npm ci`.
- Not in parallel: S-3 T1 and S-5 T2 both edit `src/App.css`, so S-5 T2 starts from `main` after S-3 is merged. Inside S-4 and S-5, T2 follows T1 (S-5: test first; S-4 T2 needs T1, T3 needs the merge).
- Merge order: S-4, then S-3, then S-5. After S-4 is merged, rebase S-3 and S-5 on `main` before their branch CI runs (decision 1), so the run includes the e2e step.
- The sprint file and `docs/backlog.md` are edited only by the orchestrator, on `main`, after each merge.

### Risks
- The 11 existing e2e tests have never run on Linux. Symbols that are not in the bundled fonts (⬇ ⬆ ✕ ×) fall back to system fonts with other widths on the Ubuntu runner; the 480px large-text theme-menu case ("the `.tools` row still fits") is the closest call. T2 step 2 shows the result before the merge. If a test fails only on Linux, the developer stops and reports and never loosens a test silently; a real overflow becomes a backlog item. S-4 cannot merge with a red CI, as that would block every deploy.
- Without a CI run on the branch before the merge, a test that passes on Windows and fails on Linux would leave `main` red: nothing deployed, every later deploy blocked until fixed (decision 1).
- Every deploy now waits for lint, unit tests, build, OS packages, a browser download and the e2e run: a few minutes slower, docs-only commits included. A flaky test now blocks a deploy (no retries, story assumption); Vite's first-start reload (Sprint 01) is the likeliest cause.
- The deploy publishes a second build of the tested commit, with the Pages base path; the e2e tests run on the dev server (accepted, S-2 decision 3).
- S-4 AC 3, 5 and 6 can only be shown on `main`, after the merge (T3). If one fails, the live site stays on the last good commit.
- The red proof pushes a throwaway branch with a widened `if`. Its forced failure is in a test file, not the app, and the environment's branch rule (`main` only, checked 2026-12-12) refuses a deploy from it anyway.
- Port 5180 is shared by parallel worktrees and reviewers: a second e2e run at the same time stops with a port error. That is a collision, not a test failure: rerun once the other run ends. A per-worktree port would be a config change; it becomes a backlog item if it keeps getting in the way.
- S-3: with normal text the menu moves from 9px to 10px above the button. The human checks the look at step 5.
- S-5: the overflow is a guess from estimated glyph widths (story assumption); T1 measures it. The 13-digit case likely needs overflow handling on the `nowrap` amounts. A smaller `.stat-value` at narrow widths is within S, but changes how every amount looks there; the human judges it at step 5.
- S-5 test-first: T2's rebase gives the test commit a new sha; the reviewer checks out the rebased one.
- Release: as in Sprint 01, push `main` after each merge; the web app now updates only once CI passes. The desktop app (a v1.1.1 tag) waits; no story covers it this sprint.

### Decisions for the human
1. Push each story branch (never `main`) to GitHub and run CI on it with `gh workflow run ci.yml --ref <branch>` before the step 5 gate: S-4's proof runs in T2 (including the throwaway branch), and S-3's and S-5's e2e tests on Linux. Branches are deleted after the merge. Recommended: yes. Without it, the only way to show "red CI deploys nothing" is a broken commit on `main`, and a Linux-only failure is found after the merge.
2. S-5's first three criteria cannot all hold in one budget: with a 9-digit income, a remaining of `Rp-999.999.999` needs a 10-digit total need. Recommended: two budgets per width, A (every place 9 digits) and B (total need `Rp999.999.999`, remaining `Rp-999.999.999`, income 0), as in S-5 T1. Together they cover every place at 9 digits and the widest shortfall; the story text stays as it is.

## Progress log (one line per session)
- 2026-12-12: done plan approved (S-3 without test-first; decisions 1 and 2 as recommended) / next S-4 T1, S-3 T1, S-5 T1 in parallel / blockers none
- 2026-12-12: done S-4 merged (7/7 AC on GitHub), S-3 merged (3/3 AC, gap 10px), S-5 T1 test committed (4 of 11 red, only the summary stats) / next S-5 T2 CSS fix / blockers the human's call on S-5's extra one-line check
- 2026-12-12: done S-5 T2, T3 (AC 6) and the review fix, merged (6/6 AC, 27/27 e2e on Linux CI) / next sprint 02 review and retro / blockers none

## Retro notes (added any time during the sprint)
- Applied mid-sprint: S-5 AC 6 (pocket rows inside the card) and task T3, added by the product owner on 2026-12-12 after T2 found ✕ pushed out of the card at 320px.
- The test budgets used only the digit 9, but `0` is the widest digit in Comic Neue Bold; the reviewer caught a 2px clip the test could not see. Width tests need the widest glyphs, measured, not assumed.

## Review
Held 2026-12-12, six days early: the sprint goal was met.

Shipped: S-4 e2e in CI and the Pages deploy gated on it (3 commits), S-3 theme menu anchored above its button (1 commit), S-5 long Rupiah amounts at 320px (7 commits: 3 tests, 4 fixes). All merged and live; CI and the Pages deploy passed on `67e16cd`. The desktop release (a v1.1.1 tag) still waits. · Not shipped (why): none. · Feedback → backlog: S-6 CI on every story branch push, S-7 theme menu test misses an overlap, S-8 one-item pocket at 521px and long typos, S-9 deploy job nits (all `draft`).

Data: most rework was S-5, with two extra rounds: AC 6 added mid-sprint (✕ pushed out of the card), then one must-fix from the reviewer (`0` is the widest digit, so `Rp500.000.000` was cut by 2px). S-3 and S-4 merged as built. Where an agent misunderstood: the business analyst and the tech lead took `Rp-999.999.999` as the widest amount without measuring it, and the developer repeated it in a CSS comment; the S-5 reviewer left a `python.exe` running; two e2e runs in parallel worktrees clashed on port 5180; the orchestrator's working folder drifted into the S-3 worktree.

## Retro
Good: the agents worked on their own; CI now guards the live web app; the reviewer caught the widest-digit bug the tests could not see. · Annoying: S-5 went three rounds; gate reports are still too long (now at planning, not only step 5); Windows friction (rtk garbles output, port clashes, leftover processes). · Try next sprint: the human picked four changes, above the limit of two, on 2026-12-12:
1. Every gate report fits on one screen: a table, the order, the main risk and the decisions to make. The detail stays in the file.
2. Layout tests use the worst case, measured (for example the widest glyphs in the app's font), not a guess. Written into the developer and reviewer agents.
3. A defect found in a running story's own area may join that story as a new acceptance criterion if the human says so. The story's stop rule still applies; the change is logged in `Retro notes`.
4. The human may waive test-first for a one-line CSS fix whose bug was measured once in the browser; the developer and reviewer then measure the fix once instead.
