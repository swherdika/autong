# Workflow — solo Scrum with AI agents

How work moves from idea to merged code. One human (Dika) and a small team of
AI agents. Being trialled on Autong first; if it works, this file is the
playbook for work projects too (open a GitLab MR only where the team requires one).

## Roles

- **Human — Product Owner + reviewer.** Owns the *why* and every decision:
  priorities, scope, trade-offs, "does this feel right", and the ok before
  anything is merged.
- **Orchestrator — the main Claude session.** Talks to the human, runs the
  gates, sends work to the role agents, checks what they return before
  reporting it, and keeps the sprint file up to date.
- **Role agents** (`.claude/agents/`), at least one per step:

| Step | Agent | Writes |
|---|---|---|
| 1 Refinement | `business-analyst` | stories in `docs/backlog.md`, PRD for M/L |
| 2 Planning | `tech-lead` | `docs/sprints/sprint-NN-<topic>.md` |
| 3 Design | `designer` | Figma screens |
| 4 Build | `developer` ×1–3 | a branch with code and dev tests |
| 5 Review | `reviewer`, one per developer | findings (never edits) |
| 6 Review + retro | none | the orchestrator summarises |

- **Gates (◆):** no agent moves past a gate without the human's explicit
  approval in chat. Every gate report fits on one screen: a table, the order,
  the main risk and the decisions to make. The detail stays in the file.
- **Handoffs go through files** in `docs/`, never through one agent's summary
  of another's work.
- **The reviewer is never the author.** It starts with fresh context.
- **Parallel developers** only on tasks that touch no common files, each in
  its own git worktree.

## Where things live

| What | Where |
|---|---|
| Product requirements | `docs/planning.md` (whole product); `docs/prd/<feature>.md` for an M/L feature, same headings |
| Technical decisions | `docs/design.md` → "Design decisions" (one short entry per big decision) |
| Backlog (all stories) | `docs/backlog.md` |
| Sprint plan, progress log, review, retro | `docs/sprints/sprint-NN-<topic>.md`, topic = the sprint's main subject in a few words (e.g. `sprint-01-theme-menu.md`) |
| Designs | Figma (M/L stories only) |
| Code | git: one branch per story, merged into `main` after the human's ok (no PR on a solo project) |

## Sprint rules

- Timebox: **1 week**. Finished early? Still do review + retro, then start the
  next sprint.
- Nothing new enters a running sprint. New ideas go to the backlog.
  Exception: a defect found in a running story's own area may join that story
  as a new acceptance criterion if the human says so. The story's stop rule
  still applies, and the change is logged in `Retro notes`.
- Story size: **S** (small tweak or bug), **M** (a screen or flow), **L** (a
  feature; split it if you can).

## Fast lane — small technical or nice-to-have work

For an S item with no product decision in it: a nice-to-have from a review, a
test or CI fix, a small technical change. The full flow is for features.
- No refinement gate, no planning, no design, no sprint needed. Not discussed
  in chat beyond one line.
- `business-analyst` writes the story with acceptance criteria straight to
  `ready`; `developer` builds it on its own branch with its test; CI passes on
  the branch.
- No reviewer pass, unless the change touches stored data, money calculation
  or security.
- One gate: the orchestrator reports in a few lines (what changed, evidence,
  commits) and merges after the human's ok. Several fast-lane items share one
  report.
- An item that turns out to need a product decision leaves the fast lane and
  takes the normal flow.

## The flow

### 0. Setup — once per project ◆
- Orchestrator: this file, `CLAUDE.md`, the role agents in `.claude/agents/`,
  folders as they are first needed.
- Human: picks tools, points to the API source of truth, sets limits on
  reference apps (copy patterns, never logos, assets or brand colours).
- ◆ Human approves this file.

### 1. Backlog refinement — whenever a request comes in ◆
- Human: explains who it is for, why now, what success looks like; drops
  references; answers open questions; sets priority and what is out of scope.
- `business-analyst`: researches the business context the request needs;
  writes stories with acceptance criteria (template below); lists edge cases
  (empty, loading, error, long numbers, small screens); maps API needs; sizes
  S/M/L; writes assumptions down instead of guessing. M/L feature → a PRD in
  `docs/prd/`.
- ◆ Human approves → story status `ready` (passes the Definition of Ready).

### 2. Sprint planning — day 1 ◆
- Human: writes the sprint goal (one sentence), picks the stories.
- `tech-lead`: splits stories into tasks, orders them, marks which can run in
  parallel, flags risks, creates `docs/sprints/sprint-NN-<topic>.md`.
- ◆ Human approves the plan.

### 3. Design — M/L stories only, before code ◆
- `designer`: user flow → wireframe (two options if there is a real choice) →
  hi-fi in Figma with every state (default, loading, empty, error, disabled)
  and agreed screen widths.
- Human: picks, reviews the feel, shows a stakeholder if needed.
- ◆ Human approves the design. S stories skip this; their design is reviewed
  at step 5.

### 4. Build
- `developer` (1–3): branch `feat/<story-id>-<name>` or `fix/…`; builds from
  the design; writes dev tests for logic (unit) and key interactions; small
  commits; runs lint, typecheck, unit tests and e2e tests. Big technical choice → ask the
  human, then record it in `docs/design.md`.
- Test first, when the plan asks for it: the failing test is committed alone,
  before the fix. The human may waive it for a one-line CSS fix whose bug was
  measured once in the browser; the developer and reviewer then measure the fix
  once instead.
- Orchestrator, at the start of every session: reads the sprint file and
  reports *done / next / blockers*, and adds one line to `Progress log`. Not a
  meeting: a new session starts with no memory, and this line tells it where
  the sprint stands.
- Human: answers blockers and trade-offs. No line-by-line code review here.

### 5. Dev test, review, merge ◆
- `reviewer` (one per developer, fresh context): `code-review` for
  correctness, `security-audit` in guidance mode on the diff, lint/tests/build,
  a pass/fail per acceptance criterion. It never edits.
- `developer`: fixes the findings; the orchestrator reports in chat, on one
  screen: a pass/fail line per AC with its evidence, the review findings, the
  branch's commits, and the one check the human should do.
- Human: tries it for 5–10 minutes (main path + one odd case) when there is
  time; at minimum reads that report. Asks for changes or says ok.
- Orchestrator: only after that ok, merges the branch into `main`. Nothing
  reaches `main` without it.
- ◆ Merge = story done (passes the Definition of Done).

### 6. Sprint review + retro — end of sprint, ~20 min ◆
- During the sprint: whenever the human says "note for retro: …", the
  orchestrator appends it to `Retro notes` in the sprint file.
- Process changes wait for the retro, so a sprint is judged by the rules it
  started with. Exception: a step that blocks or wastes time right now is
  fixed at once and still logged in `Retro notes` as "applied mid-sprint".
  Outside a sprint (e.g. during Setup), changes apply at once.
- Orchestrator: summary (shipped, not shipped and why), the retro notes, data
  (which story needed the most rework, where an agent misunderstood), proposed
  process fixes.
- Human: demos to stakeholders, turns feedback into backlog items, answers
  *good / annoying / try next*, picks at most two process changes.
- ◆ Human approves the changes; the agent updates this file.

## Definition of Ready

A story may enter a sprint when:
- [ ] The user and the problem are clear.
- [ ] Acceptance criteria are written and testable.
- [ ] API needs are known (or a mock is agreed). "None" counts.
- [ ] A design reference exists (M/L), or the story is S.
- [ ] No open question blocks it.
- [ ] It is sized S/M/L.

## Definition of Done

A story is done when:
- [ ] Every acceptance criterion is shown to pass.
- [ ] It matches the approved design in every state (M/L).
- [ ] Lint, typecheck, unit tests and e2e tests pass; new logic has a dev test.
- [ ] The human approved the review result and the branch is merged.
- [ ] Backlog status and docs are updated.

## Templates

### Story (in `docs/backlog.md`)

```md
### S-<n>: <title> — <S|M|L> — <draft|ready|in sprint|done>
As a <user>, I want <goal>, so that <reason>.

Acceptance criteria
- Given <state>, when <action>, then <result>.

Edge cases: …
API: none | <endpoint>
Design: none (S) | <Figma link>
Open questions: none | …
```

### Sprint (`docs/sprints/sprint-NN-<topic>.md`)

```md
# Sprint NN — <start> → <end>
Goal: <one sentence>

## Stories
- [ ] S-<n> <title> — tasks: …

## Progress log (one line per session)
- <date>: done … / next … / blockers …

## Retro notes (added any time during the sprint)
- …

## Review
Shipped: … · Not shipped (why): … · Feedback → backlog: …

## Retro
Good: … · Annoying: … · Try next sprint (max 2): …
```
