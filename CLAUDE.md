# Main setup

- Please use the project-local GSD install from `.claude/gsd-core`.
- **Please do not run the server** I do on my side

# Test

- utiliser vitest run
- ne jamais lancer Vitest en mode watch
- ne plus répéter cette contrainte dans chaque prompt GSD

# Spike findings

- **Spike findings for efx-motion-editor** (acrylic coverage + bristle-deposit shader laws, measured costs, determinism contracts, headless-Chrome harness patterns) → `Skill("spike-findings-efx-motion-editor")`

# Studio paint

- **Studio paint engine** — the paint skill FAMILY, routed by `Skill("efx-studio-paint")` (the one dab law + Body cliff + debugging discipline + the map). Load the router first, then the focused skill it names: `efx-paint-edge-layer` (Opacity / Edge blur / Feather noise / stroke layer), `efx-paint-fibers`, `efx-paint-emboss-light`, `efx-paint-solid-bristle` (Medium response, tip sampler, SolidTuning, Pressure size dynamic size), `efx-paint-parity-cache` (live = committed, bake, KEY = CACHE, sheet cache, capture merge). Load before changing anything that affects what the paint looks like.

# Studio scripts

- **Studio script library + referenced-action transactions** — `Skill("efx-studio-script-transactions")`: the prepare/commit/settle/acknowledge protocol for Script delete/detach/play, committed-restart recovery law, Studio-realm launch identity, post-settle document sync. Load before touching the Scripts panel, script library controllers, rail attach/detach via a Script, Play Script staging, or Studio launch/bridge code.

# Preact

This project uses **Preact + @preact/signals**, not React. Before writing or reviewing any component, hook, effect, store setter, or signal subscription, consult the **`efx-preact-reactivity`** skill — it holds the project's mandatory reactivity rules (idempotent store setters, identity-stable effect deps, narrow signal reads, no render-body signal writes, loop termination). Use the `developing-preact` skill for general Preact guidance. Never apply React patterns by default.

# UI copy

UI copy is never uppercase: no CSS `text-transform: uppercase` on labels, buttons or headings, and no ALL-CAPS source strings. Write mixed case, e.g. "No More" instead of "NO MORE" (artist ruling 2026-12-19, Photo Reference modal).

## Git index lock recovery

If a Git command fails because `.git/index.lock` exists:

1. Check whether a process is holding it with `lsof .git/index.lock`.
2. If no process holds the lock and no Git operation is running, treat it as stale.
3. Remove only `.git/index.lock`, never other `.git/*` files.
4. Retry the blocked Git command.
5. If any process is holding the lock, or the situation is unclear, stop and ask the user.


<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:1105d646 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->

## Beads artifacts are committed with the work

Standing rule (user, 2026-11-28): Beads planning artifacts are ALWAYS committed with the work that produced them. Any `.planning/**/BEADS-RECALL.md` or `*-BEADS.md` written or modified by the Beads hooks must be staged and committed in the same session — never left as a stray working-tree change. This is standing authority to commit those files even under the conservative git profile. `.beads/` itself stays gitignored and syncs through `refs/dolt/data`; never `git add` it.
