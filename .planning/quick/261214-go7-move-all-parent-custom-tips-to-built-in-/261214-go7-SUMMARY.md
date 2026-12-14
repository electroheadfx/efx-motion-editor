---
phase: 261214-go7
plan: 01
status: complete
subsystem: studio-paint
tags: [brush-tips, builtin-brush-tips, studio-tips-cli, manifest, mask-registry, clones, preact-signals]

# Dependency graph
requires: []
provides:
  - "Built-in manifest rows may carry `children: [{variant, file}]`; `builtinBrushTips` registers each valid child at boot via `cloneIdFor` as `${id}#vN` (exact fetched array, registry entries only, never chips)"
  - "`builtinMaskEntries()` now includes child entries after the base entries (payload and delete seams keep them by identity)"
  - "`studio-tips` 1.3.0: children-aware `move` in both directions (`--children` carry, `--drop-children` drop, ambiguous move refuses naming both, both flags refused), built-in `list` children count + CHILDREN column"
  - "19 parent custom tips (Brush-001 … Brush-018, Knife-paint-001) + 76 child masks live in the built-in bundle; machine library holds 18 childless tips / 0 clone rows"
affects: [app/src/stores/builtinBrushTips.ts, app/src/assets/brush-tips/manifest.json, scripts/studio-tips.mjs, .claude/skills/efx-studio-tips/SKILL.md, WatercolorTextureStrip chip badge, aquarelleBrushCatalog payload seams, brushLibrary delete seam]

# Actuals (#2632) — pairs with the plan's estimate to calibrate future estimates.
# Same estimateTokens scale (chars/4 over the realized diff), never a harness token count.
actuals:
  tokens: 26424
  tasks: 3
  commits: 3
  plan_head_before: 845e16817e1122ef30f8a440663ec68694297ddf
  plan_head_after: f3da301f54a3c5e88c0b5ddca4e59eda74e0efa4

metrics:
  duration: "~10m (plan 12:07 → Task 3 12:16 local)"
  completed: 2026-12-14

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Built-in manifest row children: `{variant: 0..3, file: '<slug>-vN.mask'}` beside the base — registered at boot via `cloneIdFor(id, variant)` (never a hand-rolled `#vN`), appended to `builtinMaskEntries()` after the bases, never added to the `builtinBrushTips` signal"
    - "A bad child skips only that child; a base that fails skips its children too (no orphan clone entry)"
    - "`loadBuiltinBrushTips(port, rawTips)` accepts an optional fixture manifest override for tests; production call sites unchanged"
    - "CLI move children law: `--children` carries, `--drop-children` drops, neither with children present refuses naming both flags, both together refused; built-in asset writes/deletes refuse symlinks and non-regular files"

key-files:
  created:
    - app/src/assets/brush-tips/brush-001.mask … brush-018.mask
    - app/src/assets/brush-tips/brush-001-v0..v3.mask … brush-018-v0..v3.mask
    - app/src/assets/brush-tips/knife-paint-001.mask + knife-paint-001-v0..v3.mask (95 new .mask files)
  modified:
    - app/src/stores/builtinBrushTips.ts
    - app/src/stores/builtinBrushTips.test.ts
    - app/src/stores/aquarelleBrushCatalog.test.ts
    - app/src/lib/brushLibrary.test.ts
    - app/src/components/physic-paint/view/watercolorTextureStrip.clones.test.ts
    - scripts/studio-tips.mjs
    - .claude/skills/efx-studio-tips/SKILL.md
    - app/src/assets/brush-tips/manifest.json

key-decisions:
  - "Fixture manifest override (`rawTips`) on `loadBuiltinBrushTips` keeps the child laws independent of the live manifest"
  - "`builtinTipRows` counts only valid child specs (lenient for `list`); `move --to custom` parses strictly and throws on malformed child entries"
  - "Library mask reads now refuse symlinks (`lstatSync`), matching the existing symlink-refusal delete law and threat T-261214-go7-02"
  - "Slug mapping: Brush-NNN → brush-NNN, Knife-paint-001 → knife-paint-001"

requirements-completed: [261214-go7]
---

# Quick 261214-go7: Move all parent custom tips to built-in Summary

**Built-in tip rows now carry optional `children: [{variant, file}]` that the boot loader registers as `${id}#vN` clone masks, studio-tips 1.3.0 moves children both ways, and all 19 parent custom tips with their 76 child masks now ship as built-ins (44 tips / 120 .mask files) while the machine library keeps 18 childless tips with 0 clone rows.**

## Performance

- **Duration:** ~10m (plan committed 12:07 local, Task 3 committed 12:16 local)
- **Started:** 2026-12-14T12:07:44+01:00
- **Completed:** 2026-12-14T12:16:05+01:00
- **Tasks:** 3/3
- **Files modified:** 103 (1268 insertions, 143 deletions from the plan base; includes 95 new binary `.mask` assets)

## Accomplishments

- `builtinBrushTips.ts`: manifest rows may carry `children: [{variant, file}]`; each valid child (integer variant 0..3 unique per tip, plain-basename file, exactly `TIP_MASK_BYTES`, `registerMask` accepted) registers via `cloneIdFor(id, variant)` as `${id}#vN` with the exact fetched array and appends to `builtinMaskEntries()` after base entries. A malformed/unreadable child skips only itself (one warn, clone id in `skipped`); a failed base skips its children too. Children never enter the `builtinBrushTips` signal/chips. Optional `rawTips` override for fixture tests.
- Manifest-driven tests + fixture child laws: `builtinBrushTips.test.ts` (children fixture tests 1-4, load tests 6-7, manifest checks) and clone badge test in `watercolorTextureStrip.clones.test.ts` (fixture built-in with 4 children lights the passive orange-dot span with `data-clone-count` 4, `4 variations`, no onClick — zero strip change); `aquarelleBrushCatalog.test.ts` proves a built-in base + child mask survive `applyBrushCatalogPayload` by identity.
- `studio-tips` 1.3.0: `list --category builtin --json` reports numeric `children`; built-in text table gains a CHILDREN column; `move` carries (`--children`) or drops (`--drop-children`) children in both directions, refuses ambiguous moves naming both flags, refuses both flags together, validates clone-row digests/variants, collision-checks target id + every planned base/child file against manifest ids/files and on-disk paths before any write, and refuses symlinked/non-regular assets on read and delete.
- Real data move through the CLI: Brush-001 … Brush-018 → `wc/default-brush-001` … `018`, Knife-paint-001 → `wc/default-knife-paint-001`, each with `children` v0..v3 (`<slug>-vN.mask`). Bundle: 44 tips, 120 `.mask` files. Machine library: 18 tips, 0 clone rows, 18 WebPs.
- `efx-studio-tips` skill updated to 1.3.0 (realm table, manifest shape, move semantics, list output, on-disk children paragraph, recipes).

## Task Commits

Each task was committed atomically:

1. **Task 1: Built-in children in the app loader (manifest schema, boot registration, manifest-driven tests)** - `829f7fd7f` (feat)
2. **Task 2: studio-tips 1.3.0 — children-aware move both ways, builtin list children count, skill law** - `87929df7c` (feat)
3. **Task 3: Move the 19 parent custom tips to built-in, verify both realms, final gates** - `f3da301f5` (feat)

_Plan metadata commit (SUMMARY/STATE) is handled by the orchestrator's docs step._

## Files Created/Modified

- `app/src/stores/builtinBrushTips.ts` — parses manifest `children`, registers valid children as `${id}#vN` via `cloneIdFor`, appends child entries to `builtinMaskEntries()`, optional `rawTips` override
- `app/src/stores/builtinBrushTips.test.ts` — manifest-driven counts, fixture child-law tests (1-4), load tests (6-7), bundled id clone-id acceptance
- `app/src/stores/aquarelleBrushCatalog.test.ts` — manifest-length load count + fixture payload survival by identity
- `app/src/lib/brushLibrary.test.ts` — manifest-length load count
- `app/src/components/physic-paint/view/watercolorTextureStrip.clones.test.ts` — built-in child-bearing chip shows the passive orange-dot badge
- `scripts/studio-tips.mjs` — VERSION 1.3.0, children-aware `builtinTipRows`/`commandList`/`commandMove`, strict child parsing, collision/symlink/digest guards
- `.claude/skills/efx-studio-tips/SKILL.md` — 1.3.0 law and recipes
- `app/src/assets/brush-tips/manifest.json` — 44 tips (19 new rows with `children: [{variant, file}]`)
- 95 new `app/src/assets/brush-tips/*.mask` files — 19 moved bases + 76 children, each 262,144 bytes

## Decisions Made

- **Fixture override instead of mutating tests against the live manifest** — `loadBuiltinBrushTips(port, rawTips)` lets child laws run on independent fixture manifests.
- **Lenient count vs strict move parse** — `builtinTipRows` counts valid child specs for `list`; `move --to custom` uses `requireBuiltinChildren` and throws on any malformed child entry.
- **Read-path symlink refusal** — `readStoredMask` and the new `readBuiltinMaskFile` use `lstatSync` and refuse symlinks/non-regular files (threat T-261214-go7-02).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Symlinked library/base asset read refusal**
- **Found during:** Task 2 (studio-tips move rewrite)
- **Issue:** `readStoredMask` used `statSync` (follows symlinks) while the threat model requires refusing symlinked/non-regular files on read and delete; the built-in base asset read was also `statSync`-based.
- **Fix:** `readStoredMask` now uses `lstatSync` and refuses symlinks; built-in base and child `.mask` reads go through `readBuiltinMaskFile` (lstat, refuse symlink/non-regular, exact `TIP_MASK_BYTES`); deletion target symlinks are checked before any write.
- **Files modified:** `scripts/studio-tips.mjs`
- **Verification:** Temp-dir round-trip + extra drop/collision/both-flags/generate CLI run green.
- **Committed in:** `87929df7c` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Hardening strictly aligned with the plan's threat model T-261214-go7-02; no scope creep.

## Issues Encountered

- The plan noted `.planning/phases/64-medium-engine/64-BEADS-RECALL.md` was modified at planning time; at Task 3 commit time `git status` showed it clean, so it was not part of the commit (per the "if dirty" instruction).

## Gates Run (final state)

| Gate | Command | Result |
|---|---|---|
| Task 1 unit suites | `pnpm --dir app exec vitest run src/stores/builtinBrushTips.test.ts src/stores/aquarelleBrushCatalog.test.ts src/lib/brushLibrary.test.ts src/components/physic-paint/view/watercolorTextureStrip.clones.test.ts` | PASS — 4 files, 73 tests |
| Task 1 typecheck | `pnpm --dir app exec tsc --noEmit` | PASS |
| Task 2 version | `node scripts/studio-tips.mjs --version` | `studio-tips 1.3.0` |
| Task 2 self-test | `node scripts/studio-tips.mjs self-test --amplitude 0.01..0.03` | PASS |
| Task 2 round-trip | temp-dir import → refuse → move `--children` to builtin → list children 4 → move back `--children` | PASS (`wc/custom-6e4345cde941` restored) |
| Task 2 extra laws | drop-children, collision refusal, both-flags refusal both directions, childless + `--children` generate, builtin text CHILDREN column | PASS |
| Task 3 data move | assertion script (44 built-ins, 19×4 children, 120 masks, 18 custom / 0 children, 0 clone rows, 18 WebPs) | PASS |
| Task 3 unit suites | `pnpm --dir app exec vitest run` on the 7 focused suites | PASS — 7 files, 147 tests |
| Task 3 typecheck | `pnpm --dir app exec tsc --noEmit` | PASS |
| Task 3 self-test | `node scripts/studio-tips.mjs self-test --amplitude 0.01..0.03` | PASS |

The dev server was never started; the user rebuilds the app for live Studio UAT.

## UAT (APPROVED 2026-12-14 — artist's live pass)

| Row | Status |
|---|---|
| Built-in section lists the 19 moved parents (Brush-001 … Brush-018, Knife-paint-001); a parent chip shows the orange-dot clone badge | APPROVED |
| Clone painting with a moved built-in parent works; "Your tips" holds the 18 childless customs | APPROVED |

Artist approved live UAT 2026-12-14 after rebuilding the app.

## Known Stubs

None — no placeholder values or unwired data sources were introduced.

## Threat Flags

None beyond the plan's `<threat_model>`: child `file` fields are validated plain basenames and resolved via the eager `import.meta.glob` URL map; move validates digests/variants before any path join, refuses manifest/on-disk collisions before any write, and refuses symlinks/non-regular files on read and delete.

## Next Phase Readiness

- Complete: built-in manifest children schema + boot loader + CLI 1.3.0 + skill doc + real move of 19 parents with 76 children; all focused gates green.
- DONE: artist's live Studio UAT APPROVED 2026-12-14 after rebuilding the app — the 19 moved parents show in Built-in and the orange-dot clone badge lights through the registry walk.

---

*Quick: 261214-go7-move-all-parent-custom-tips-to-built-in*
*Completed: 2026-12-14*

## Self-Check: PASSED

- FOUND: .planning/quick/261214-go7-move-all-parent-custom-tips-to-built-in-/261214-go7-SUMMARY.md
- FOUND: 829f7fd7f, 87929df7c, f3da301f5 (all ancestors of HEAD)
- FOUND: app/src/stores/builtinBrushTips.ts, scripts/studio-tips.mjs, .claude/skills/efx-studio-tips/SKILL.md, app/src/assets/brush-tips/manifest.json, brush-001.mask, knife-paint-001-v3.mask
- Data: 120 `.mask` files; builtin 44 tips (19 with 4 children); custom 18 tips (0 with children)
