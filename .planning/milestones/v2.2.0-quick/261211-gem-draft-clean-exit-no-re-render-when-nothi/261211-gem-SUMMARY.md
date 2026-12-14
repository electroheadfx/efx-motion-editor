---
phase: 261211-gem
plan: 01
subsystem: studio-paint
tags: [draft-mode, settle, clean-exit, parity-cache, no-recompute, tdd, source-pins]
status: complete

# Dependency graph
requires:
  - phase: 261101-o2m (61-18 / 61-26 / 61-27 / 62-03 / 62-04)
    provides: the Draft settle seam, draftPixelsDirty as the ONE memory, the single-flight join and the busy refusal
  - phase: quick-261210-rfv
    provides: the wireframe latch removal that leaves settleDraftScript with its shipped gates only
provides:
  - a clean Draft exit settles synchronously through setDraftMode(false) with no invalidate, base recovery, sheet reset, bake, or deferred snapshot/revision/module write
  - the dirty full settle stays byte-identical (nine-step leave order untouched)
affects: [studio-paint, draft-mode, parity-cache, settle-consumers]

# Actuals (#2632) — same estimateTokens scale (chars/4 over the realized diff).
actuals:
  tokens: 2174
  tasks: 1
  commits: 2

# Plan commit ledger (#3968)
plan_head_before: c59de06eb47046541d6ca7ea3961d2312d51b36d
plan_head_after: 5b8f30d2f5c7e3fd06ad35f44be1d2b661e6166a

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Clean-exit branch after the join and busy gates, before the full-settle run: synchronous flip, no promise registration"
    - "Dirty flag stays the ONE discriminator; the flip goes through the ONE latch setter (cache eye + Preview)"

key-files:
  created: []
  modified:
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts

key-decisions:
  - "The clean guard (`draftMode.peek() && !draftPixelsDirty.peek()`) sits AFTER the single-flight join and the four-term busy gate and BEFORE the full-settle run — a clean flip has no race window, the join still covers a concurrent dirty settle"
  - "The clean path returns Promise.resolve(true) synchronously with no promise registration: nothing to clear, nothing to join"
  - "Draft OFF only through setDraftMode(false) — the setter owns the cache eye and Preview forcing; no raw draftMode.value / setFrozenCacheVisible / setStrokeSizePreview writes in the branch"
  - "The dirty run, its refusal copy, handleRebakeScript and armDraftBase are untouched; Draft OFF with dirty pixels still takes the full settle"

patterns-established:
  - "Settle seam branches by the shipped modification memory: clean leaves instantly, dirty runs the shipped recompute byte-identical"

requirements-completed: [261211-gem]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "A clean Draft exit flips Draft OFF through setDraftMode(false) and resolves true after the join and the busy gates, running no invalidate/base recovery/sheet reset/bake/snapshot/revision/module write; the dirty settle is byte-identical"
    requirement: 261211-gem
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#quick 261211-gem — the clean Draft exit skips the recompute > leaves a clean Draft through the ONE setter with no recompute and no deferred writes"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#quick 261211-gem — the clean Draft exit skips the recompute > orders the clean exit after the join and the busy gate, before the full settle"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#quick 261211-gem — the clean Draft exit skips the recompute > keeps the dirty settle byte-identical: the nine-step leave order is untouched"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts (existing 261101-o2m settle pins, 61-27 busy pins, edit-arming pins) + 8 cross-surface suites — 968 tests green"
        status: pass
    human_judgment: false
  - id: D2
    description: "Artist Studio UAT — Draft ON, touch nothing, Draft OFF is instant with no re-render and the frame shows the cached pixels; Draft ON + move a stroke, Draft OFF re-bakes as today and the move persists; Draft ON clean + frame navigation / track switch / play with no bake hitch; the top-bar Re-render still forces the bake"
    requirement: 261211-gem
    verification:
      - kind: manual
        ref: "Artist Studio UAT — approved 2026-12-11"
        status: pass
    human_judgment: true
    rationale: "Live visual/timing judgment on the running Studio (instant exit, cached pixels, no bake hitch) required the artist's eyes; automated pins prove the source shape and the suites, never the felt behavior. UAT APPROVED (artist) 2026-12-11 — all four rows confirmed."

# Metrics
duration: 2min
completed: 2026-12-11
---

# Quick 261211-gem: Clean Draft exit — no re-render when nothing diverged

**A clean Draft ON -> OFF cycle now settles synchronously through `setDraftMode(false)` with no invalidate, durable-base recovery, sheet reset, bake, or deferred snapshot/revision/module write; the dirty settle is byte-identical.**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-11T10:55:23Z
- **Completed:** 2026-12-11T10:57:31Z
- **Tasks:** 1 (TDD: RED -> GREEN)
- **Files modified:** 2

## TDD Gate Compliance

| Gate | Required | Commit | Verdict |
|------|----------|--------|---------|
| RED | Yes | `fd5210573 test(261211-gem-01): pin the clean Draft exit skipping the recompute` | `RED_EVIDENCE_OK` (target test failed as expected, exit 1) |
| GREEN | Yes | `5b8f30d2f feat(261211-gem-01): skip the Draft recompute when nothing diverged` | 3/3 target pins pass; 968 tests green |
| REFACTOR | Optional | — | Not needed |

### RED evidence

- **Command:** `pnpm --dir app exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts -t "quick 261211-gem" --reporter=junit --outputFile=.../red-junit.xml`
- **Exit code:** 1 (three target tests failed on the planned assertions; no syntax/fixture/discovery failure)
- **Target:** `quick 261211-gem — the clean Draft exit skips the recompute > leaves a clean Draft through the ONE setter with no recompute and no deferred writes`
- **Classifier:** `gsd_run check tdd-red-evidence` -> `RED_EVIDENCE_OK`, reason `target_test_failed`, format `junit`, 3 failing tests (the guard literal absent at HEAD: `expected -1 to be greater than -1`)
- **Semantic assessment:** the failures name exactly the missing clean-exit branch (guard missing, clean ordering missing, dirty-settle guard literal absent); no fixture or load faults.

### GREEN evidence

- Target run: 3 passed | 449 skipped.
- Full affected set (9 suites): 968 passed, 0 failed.
- `pnpm --dir app run typecheck`: exit 0.
- Hash gates equal to HEAD: `scriptStrokeEdition.ts`, `PhysicsPaintStrokeSettingsDialog.tsx`, `strokeSettingsModel.ts` (the ONE memory did not move).
- `git diff --name-only -- app` after the GREEN commit and before docs: empty; across the plan, exactly the two files_modified.

## Accomplishments

- `settleDraftScript` gains the clean branch after the single-flight join and the four-term busy gate: `if (draftMode.peek() && !draftPixelsDirty.peek()) { setDraftMode(false); return Promise.resolve(true); }` — no invalidate, no `ensureAquarelleDurableBaseRef`, no sheet reset, no `applyAquarelleTimeline`, no `markDirty`, no `notifySourceRevision`, no `applyFrameModuleState`, no dirty write.
- The dirty full settle and its deps array are untouched; the nine-step leave order (invalidate -> ensure -> reset -> apply -> dirty clear -> Draft clear -> markDirty -> notify -> applyFrameModuleState) is pinned byte-identical.
- Three new source pins land in `PhysicsPaintStudio.test.ts` (clean shape and negatives, strict join -> busy -> clean -> run ordering with promise registration/clearance, dirty nine-step order).
- The docblock above the Draft seam now names both leave routes (clean: no recompute; dirty: full settle).

## Task Commits

1. **RED — failing pins** — `fd5210573` (test)
2. **GREEN — clean exit implementation + docblock** — `5b8f30d2f` (feat)

**Plan metadata:** the orchestrator's docs commit (SUMMARY/STATE).

## Files Modified

- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — clean Draft exit branch in `settleDraftScript`; docblock note on the two leave routes
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — new describe `quick 261211-gem — the clean Draft exit skips the recompute` (3 pins)

## Decisions Made

- Clean guard placed after the join and the busy gate, before the run: keeps the shipped refusal semantics (busy resolves false ahead of both branches) while a clean flip stays synchronous and race-free.
- No promise registration on the clean path: the single-flight join above already covers a concurrent dirty settle; a synchronous flip cannot interleave.
- The flip goes through the ONE latch setter so the frozen cache returns visible and Preview stroke turns off via the shipped runtime laws; the branch is pinned against raw signal/write bypasses.
- Test 3 pins the dirty path as an ordered nine-literal sequence rather than re-asserting implementation text elsewhere.

## Deviations from Plan

None — plan executed exactly as written. (Evidence-process note only: the first RED capture used the TAP reporter, whose failure YAML Vitest 2.1.9 emits in a shape the strict TAP classifier rejects (`Malformed TAP` / `Non-TAP data`). Per the tdd.md reporter-rerun rule, the target was rerun with the supported JUnit reporter and the classifier returned `RED_EVIDENCE_OK`; the code work is unchanged by this.)

## Issues Encountered

- TAP reporter incompatibility with the strict TAP parser (above) — resolved by the JUnit rerun; both runs exited 1 with the same three target failures.

## User Setup Required

None — no external service configuration required.

## UAT (APPROVED — artist, 2026-12-11)

- Draft ON, touch nothing, Draft OFF — instant with no re-render; the frame shows the cached pixels. Confirmed.
- Draft ON, move a stroke, Draft OFF — re-bakes as today and the move persists. Confirmed.
- Draft ON clean + frame navigation / track switch / play — no bake hitch. Confirmed.
- Top-bar Re-render still forces the bake. Confirmed.

## Next Phase Readiness

- Done: the clean exit is source-pinned, the dirty settle is regression-pinned, and the artist Studio UAT is approved (2026-12-11); quick closed.
- No new surface, no schema/document/persisted change, no new signal or flag; `handleRebakeScript`, `armDraftBase`, the engine, the save/export contract and the frame-navigation law are untouched.

---
*Quick task: 261211-gem*
*Completed: 2026-12-11*

## Self-Check: PASSED

- SUMMARY.md exists at `.planning/quick/261211-gem-draft-clean-exit-no-re-render-when-nothi/261211-gem-SUMMARY.md`
- Commit `fd5210573` (RED) is an ancestor of HEAD
- Commit `5b8f30d2f` (GREEN) is an ancestor of HEAD
- Working tree: only the pre-existing `64-BEADS-RECALL.md` modification (orchestrator-owned) and this SUMMARY (orchestrator-committed)
