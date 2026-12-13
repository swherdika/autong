# Roadmap

_Last updated: 2026-07-19_

Milestones roughly in order. Each builds on the last; scope intentionally starts
tiny and grows.

## M0 — Planning & design ✅

- [x] Define the problem, users, scope, non-goals ([planning](planning.md))
- [x] Architecture, domain model, engine spec ([design](design.md))
- [x] Scaffold React + TypeScript + Vite

## M1 — Calc engine ✅

The brain, before any UI.

- [x] Domain types (`Preset`, `Component`, `Item`, `Frequency`)
- [x] `occurrences`, `itemNeed`, `componentTotal`, `monthlyTotal`, `remaining`
- [x] Vitest unit tests (20), incl. month-length and weekly-`ceil` edge cases

## M2 — Minimal planner UI ✅

The first thing you can actually use in a browser.

- [x] Add / edit / remove components and items
- [x] Live per-component totals and monthly grand total
- [x] Income input → remaining (surplus / shortfall) display
- [x] Rupiah formatting

## M3 — Persistence (local-only) ✅

Stop re-typing your budget every payday. No backend, no database.

- [x] Auto-save to `localStorage` on every change; reload on refresh
- [x] JSON export / import — a portable "memory file" the user owns
- [x] Sensible default (sample) budget on first run
- [x] Choose a doodle icon per pocket (14-icon picker)
- [ ] Named presets / multiple profiles (later)

## M4 — Polish & cross-platform reach

**v1.0.0 shipped 2026-07-19 — first complete release: web + desktop, no stores.**
**v1.1.0 — whole-app colour theme picker (Cream / Rosé / Mint / Sky).**
**v1.1.1 (2026-12-13) — layout fixes: theme menu, long amounts, one-item pockets on small screens.**

- [x] Responsive layout / mobile-friendly UI
- [x] PWA (installable) — the cheapest path to "it's on my phone"
- [x] Web deployed to GitHub Pages — live at
      https://swherdika.github.io/autong/ (installable PWA, `ci.yml`)
- [x] Desktop (Tauri) — Windows / macOS (universal) / Linux installers built
      by `release.yml` on a version tag, published as a GitHub Release
- [ ] _Deferred (post-v1):_ Android (Capacitor, buildable on Windows) and
      iOS (Capacitor; needs a CI macOS runner + paid Apple signing)
- [ ] _Deferred:_ code signing for Windows/macOS to drop the unsigned
      SmartScreen / Gatekeeper warnings (paid certs)

## M5 — Reporting

- [ ] Log finalized monthly plans
- [ ] Yearly report / trends

## Someday — the dream 🌅

- [ ] Bank / open-banking integration to *execute* the allocation automatically
      (regulated, hard; explicitly out of scope until much later)
