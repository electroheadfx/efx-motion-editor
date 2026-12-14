---
phase: 261130-rvr
plan: 01
subsystem: studio-paint
tags: [per-stroke-visibility, render-scope-predicate, aqtl-v5, presence-byte, marker-only-edit, undo-snapshot, preact-signals]

requires:
  - phase: quick 261128-pfd
    provides: the smoothRelief present-must-be-true marker precedent (conditional-LAST projection spread, duplicated schema rules)
  - phase: quick 261116-inu
    provides: the AQTL textureRotation presence byte (the version-bump + old-version-reader precedent)
provides:
  - hidden?: true marker on the runtime AquarelleStroke and the engine payload, written conditional-LAST through the ONE projection
  - marker-only visibility edit (updateAquarelleStrokesHiddenInScript + beginAquarelleVisibilityEdit, no seed re-roll, one snapshot pair)
  - the ONE render-scope predicate isAquarelleEventRenderVisible applied at four render seams (live replay, offscreen bake, reveal tail, live seed)
  - Studio stroke-settings eye row, handleAquarelleVisibilityStrokes, and the bundle setStrokesHidden capability
  - canvas absence for hidden strokes (overlay skip, hit-test skip, lasso skip)
  - AQTL v5 persistence with a v3/v4/v5 reader; JSON present-must-be-true at both validators; reopen reverse projection
affects: [Studio stroke settings, script replay and bake seams, AQTL snapshot format, Roto script schema, .mce persistence]

actuals:
  tokens: 31830
  tasks: 3
  commits: 7

commits: 7
plan_head_before: de336e7a47cced5268fc680a3fcb62bf2a04440c
plan_head_after: 8579ab3d74ffe7c879fbd12a2538af563eec141f

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Marker-only record edit: rebuild the stroke by spread, add/remove ONLY the marker, reproject through toStudioStroke at the SAME payloadTimeline index (seeds, points and params untouched)"
    - "ONE render-scope predicate at every render seam; record/listing/truth/copy paths keep the full timeline"
    - "Versioned presence byte with an old-version reader (AQTL v5 reads v3/v4)"
    - "Duplicated present-must-be-true validator rule at every boundary the value can cross (package codec + Roto schema)"

key-files:
  created:
    - app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts
  modified:
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/view/scriptStrokeEdition.ts
    - app/src/components/physic-paint/view/strokeSettingsModel.ts
    - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx

key-decisions:
  - "hidden is a RENDER-INPUT marker exactly like smoothRelief/vectorDrawn: present must be true, absent means visible, a visible record carries no key"
  - "ONE predicate governs every render seam; nothing is deleted, filtered or re-sorted in the record/listing/truth/copy paths"
  - "The visibility edit never bumps paint seed salts — an unhide must replay texture-identical paint"
  - "AQTL v5 adds its own presence byte after textureRotation (no vector-flag bit claimed), readers keep v3 and v4"
  - "A hidden stroke is born-visible on Duplicate (clone builder copies fields explicitly and never the marker)"

patterns-established:
  - "Marker-only script edits: spread-rebuild + reproject at the same index + one revision bump, zero-change batches refuse"
  - "Render scope vs record truth: the full timeline stays authoritative; only the seam consumers filter"
  - "Presence-byte versioning: bump the format, refuse non-0/1 markers with the typed codec error, read the predecessor bodies"

requirements-completed: [261130-rvr]

coverage:
  - id: D1
    description: "hidden?: true marker on the record + engine payload; marker-only visibility edit (hide writes the key, show removes it, seeds/points/params untouched, one revision bump)"
    requirement: "261130-rvr"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts#261130-rvr updateAquarelleStrokesHiddenInScript"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts#beginAquarelleVisibilityEdit rows"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/toStudioStroke.test.ts#hidden conditional-LAST projection"
        status: pass
    human_judgment: false
  - id: D2
    description: "ONE render predicate (isAquarelleEventRenderVisible) filters every script render seam while the full timeline stays intact"
    requirement: "261130-rvr"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts#applyAquarelleTimeline hidden filter"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts#bake source pin"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#seed/reveal pins"
        status: pass
    human_judgment: false
  - id: D3
    description: "Hidden strokes have no canvas presence (overlay outline, hit-test, drag press, freehand lasso) but stay listed and selectable in the modal"
    requirement: "261130-rvr"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts#hit/lasso exclusion"
        status: pass
    human_judgment: false
  - id: D4
    description: "Studio stroke-settings List rows carry an eye button (Eye/EyeOff, aria-pressed, sentence-case Show/Hide); the handler mirrors the appearance template; one undoable script edit per toggle"
    requirement: "261130-rvr"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts#row visibility rows"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#ensure-count 12 + handler pins"
        status: pass
    human_judgment: false
  - id: D5
    description: "AQTL v5 presence byte round-trips the marker (v3/v4 still readable), SNAP container unchanged, both JSON validators present-must-be-true, reopen restores the marker"
    requirement: "261130-rvr"
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts#AQTL v5 hidden-stroke marker"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts#hidden round-trip"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts#persistence round-trip"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/codec.test.ts#refuses a present non-true visibility marker"
        status: pass
    human_judgment: false
  - id: D6
    description: "The eight live UAT rows: eye placement/feel, Live hide/show with identical paint on show, undo/redo, Draft immediacy and settle, Move/Edit absence, save/reopen persistence, hidden-only frame still painted, Duplicate born visible"
    requirement: "261130-rvr"
    verification: []
    human_judgment: true
    rationale: "Artist-visible behavior (paint appearance, hover feel, Draft settle timing) — project law: automated checks are necessary, not sufficient; no done before UAT."

# Metrics
duration: ~55min
completed: 2026-11-30
status: complete
---

# Phase 261130-rvr Plan 01: Studio per-stroke visibility eye Summary

**A per-stroke eye in the Studio stroke-settings List tab hides/shows any recorded stroke as one undoable marker-only edit, excluded from every render seam through one predicate, persisted through AQTL v5 and both JSON carriers, with the record, listing, frame truth and copy paths untouched.**

## Performance

- **Duration:** ~55 min
- **Started:** 2026-11-30T19:03:30Z (session start; first task commit 19:27:12Z)
- **Completed:** 2026-11-30T19:53:21Z
- **Tasks:** 3 (each TDD: RED test commit, then GREEN feat commit)
- **Files modified:** 27 (25 modified, 2 created) — +1734 / −109

## Accomplishments

- The `hidden?: true` render-input marker rides the runtime stroke, the conditional-LAST projection spread, undo snapshots, AQTL v5 and every JSON carrier; absent stays absent (no `hidden: undefined` residue).
- `updateAquarelleStrokesHiddenInScript` + `beginAquarelleVisibilityEdit` implement the marker-only edit: same payloadTimeline index, seeds/points/params byte-identical, zero-change batches refuse with no revision bump, hide + show never re-rolls the paint seed.
- One predicate, `isAquarelleEventRenderVisible`, now scopes all four render seams (live replay, offscreen bake, reveal tail, live seed) while the recorded timeline, modal listing, stack order, frame truth (`getAquarelleEventsForFrame` / `hasAquarelleScriptForFrame`) and copy/duplicate ports keep the FULL script — a frame whose only stroke is hidden still counts as painted.
- Canvas absence: the overlay draws nothing for a hidden entry, hit-test passes through it, and the lasso never adds it; the modal row remains its only handle and Duplicate births a visible copy.
- The Studio handler mirrors the appearance template exactly (guard order, durable-base await, post-await Draft read, Draft/Live tails with restore-on-failure); the ensure-count pin moved 11 → 12 only by the one new recovery call.
- AQTL v5 adds one `u8 hidden presence` byte after textureRotation; the decoder reads v3, v4 and v5; a non-0/1 marker refuses as `invalid-value`; the SNAP container stays v5 and round-trips the marker.

## Task Commits

Each TDD task produced a RED test commit followed by a GREEN implementation commit:

1. **Task 1: Studio eye toggle, Live end-to-end** — `6a5ed1984` (test) → `b4e687027` (feat)
2. **Task 2: Preview + canvas law, offscreen/seed/reveal seams** — `6d7627f56` (test) → `ff7e0ae98` (feat)
3. **Task 3: AQTL v5 presence byte, JSON validators, reopen reverse projection** — `236a5583e` (test) → `009f3f417` (feat)
4. **Rule 1 fix from the plan-level full suite** — `8579ab3d7` (fix)

**Measured:** `commits: 7` from `git rev-list --count de336e7a..HEAD`; plan ledger `de336e7a47cced5268fc680a3fcb62bf2a04440c` → HEAD `8579ab3d74ffe7c879fbd12a2538af563eec141f`.

**TDD evidence:** `.gsd/tdd-evidence/261130-rvr-01/` holds the per-task RED records (task1-app, task1-package, task2-app, task3-app, task3-package); every `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` (`target_test_failed`) before the GREEN commit.

## Files Created/Modified

- `packages/efx-watercolor/src/payload/toStudioStroke.ts` — `hidden?: true` on `AquarelleStrokePayload` and `AquarelleStroke`; projection writes it conditional-LAST.
- `packages/efx-watercolor/src/payload/codec.ts` — `isStrokeShape` refuses a present non-true `engine.hidden`.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `updateAquarelleStrokesHiddenInScript`, `isAquarelleEventRenderVisible` (total over engine-less stubs), reopen reverse marker in `restoreAquarelleRecordTimeline`.
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` — `beginAquarelleVisibilityEdit`; hit-test and lasso skip hidden; listing rows carry `hidden: true`.
- `app/src/components/physic-paint/view/scriptStrokeEdition.ts`, `strokeSettingsModel.ts` — row metadata + optional `setStrokesHidden` capability.
- `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx`, `physicsPaintStudio.css` — the eye sibling button, `.is-hidden` row state, chrome/reveal/focus CSS.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — `handleAquarelleVisibilityStrokes`, bundle `setStrokesHidden`, seed filter, reveal-tail filter.
- `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` — hidden entries draw nothing.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts` — `applyAquarelleTimeline` filters through the predicate at its ONE seam.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` — bake helper composes the predicate with the wet-mode Dry filter.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` — present-must-be-true at the Roto boundary.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` — v5 version/read-set, encoder presence byte, decoder branch, engine rebuild spread.
- New suites: `aquarelleRecordState.visibility.test.ts`, `ScriptStrokeOverlay.visibility.test.ts`; extended: dialog, selection, clipboard, bake (source pin), Roto schema, codec, snapshot codec, Studio pins, package `codec.test.ts` + `toStudioStroke.test.ts`.

## Decisions Made

- The marker is render INPUT, not record truth: nothing is deleted, re-ordered or filtered in the record paths, so a hidden stroke keeps its serial, stack position, undo history and reapplication behavior.
- The AQTL v5 byte lives AFTER textureRotation and BEFORE pointCount (every pre-existing offset stays stable); no vector-flag bit was claimed for it.
- The predicate fails open on an engine-less stub (no engine = no marker = renders) — a total function that can never drop paint at a render seam.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Out-of-plan `studioScriptSnapshotController.test.ts` fixture update**
- **Found during:** Task 3 (persistence)
- **Issue:** Two tests in this suite are inherently coupled to the AQTL byte layout (`v3AqtlContainer` byte math; the "current-version restore" constant pinned at 4). The mandated v5 bump would fail them for reasons that have nothing to do with their intent.
- **Fix:** `v3AqtlContainer` now drops the 22nd byte (rotation) and 21st byte (hidden presence) from the end of the body instead of one byte; the current-version restore case uses `retiredAqtlContainer(5)`; test titles/comments updated. No assertion weakened — every v3/v4/v5 read is still exercised.
- **Files modified:** `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts`
- **Verification:** suite green (93 tests); committed in `236a5583e` (Task 3 RED).
- **Why not a plan scope change:** the alternative was leaving a suite red that this change broke, violating the plan's own full-suite verification requirement.

**2. [Rule 1 - Bug] `isAquarelleEventRenderVisible` crashed on engine-less stub events**
- **Found during:** plan-level full app suite (after Task 3 GREEN)
- **Issue:** `physicsPaintRotoPlayScriptApplyBake.test.ts` (not in the plan's file list) feeds bare `{ kind: 'stroke', pts, ... }` stubs with no `engine` block through `bakeAquarelleEventsToFrame`; reading `event.engine.hidden` threw `TypeError: Cannot read properties of undefined`, failing 3 tests.
- **Fix:** made the predicate total — `(event as { engine?: AquarelleStrokePayload }).engine?.hidden !== true` — with a fresh pin in the visibility suite ("a bare stroke stub with no engine block renders, never crashes") and a doc cross-reference to the minting edit.
- **Files modified:** `app/src/components/physic-paint/view/aquarelleRecordState.ts`, `app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts`
- **Verification:** ApplyBake suite 8/8 green; target suites 1320/1320 green; committed in `8579ab3d7`.

### Pins legitimately moved (the plan's Task 3 RED scope)

- `SCRIPT_TIMELINE_BINARY_VERSION` 4 → 5 (plan-named) and the ensure-count 11 → 12 (plan-named).
- Inside `scriptTimelineCodec.test.ts` (authorized by Task 3): fixture byte length 3752 → 3757 (one byte per stroke), measured ratio 4.82 → 4.81, minimal buffer 96 → 97, `MINIMAL_POINT_COUNT_OFFSET` 76 → 77, hand-painted fixture `+2` → `+3`, colourless vector 96 → 97 / 120 → 121, the v3 fixture now drops TWO bytes, the WR-12 current-version decode moved to `writeVersion(5)` and the unsupported list to `writeVersion(6)`. Every pin was changed only where the v5 layout makes the old number false.
- `studioScriptSnapshotCodec.test.ts` WR-12: same v4 → v5 current-version move (same authorized file).

### Verification variances (no code change needed beyond the doc reference)

- Grep baseline `beginAquarelleVisibilityEdit` in `PhysicsPaintStudio.tsx`: plan expected `= 1`; actual count is 2 GREP LINES (the import at :311 and the one call at :9956). Exactly one call site exists — an import is unavoidable and the pin's intent (one handler invocation) holds.
- Grep baseline `updateAquarelleStrokesHiddenInScript` in `aquarelleRecordState.ts`: initially 1 (declaration only); the plan expected ≥ 2 (declaration + doc reference). Added a genuine cross-reference in `isAquarelleEventRenderVisible`'s doc naming the minting edit (committed in `8579ab3d7`); now 2.

---

**Total deviations:** 2 auto-fixed (1 Rule 1, 1 Rule 3) + 1 doc-reference baseline closure. **Impact on plan:** both auto-fixes were required to keep the suite green for reasons the change itself created; no behavior beyond the plan's intent was added.

## Issues Encountered

- **TAP filter regex:** `vitest -t "refuses a present non-true visibility marker (261130-rvr)"` treats parentheses as a regex group and matched nothing (exit 0). Reran the package evidence without parentheses — single-line failure captured, `RED_EVIDENCE_OK`.
- **v3 fixture arithmetic, self-caught:** after switching the v3 test fixture from dropping one byte to dropping two, the length field initially still subtracted 1; corrected before the RED run.
- **Pre-existing flaky failure, not fixed (plan-level check 4):** `src/lib/physicPaintBridge.test.ts > 63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` (with an unhandled `@tauri-apps/api` `unregisterListener` rejection after `cleanup()`). Full-suite runs on this branch: 1 failed test + 1 error in two of three runs; the file is untouched by this plan and its module graph (it does not import any changed module). Isolation reruns on this tree: 1 pass / 2 fails in 3 runs — i.e. the test is flaky by itself. A scratch worktree at the base commit `de336e7a` ran the full suite GREEN including this file (excluding `viteBuild.test.ts`, which only fails in the scratch worktree's symlinked-node_modules environment); another base run failed one unrelated test. Recorded by exact name, not fixed here per the plan instruction.

## Known Stubs

None — every path is wired; no placeholder values or empty-data rendering was introduced. The eight live UAT rows are PENDING (see below), not stubs.

## Threat Flags

None — the change adds no new network endpoint, auth path or file-access surface. The plan's threat register (T-261130-rvr-01..04) mitigations are all implemented and pinned.

## User Setup Required

None — no external service configuration required.

## Verification Results (final tree, HEAD `8579ab3d7`)

- `pnpm -C packages/efx-watercolor build` clean; `pnpm -C app run typecheck` clean; `pnpm -C packages/efx-watercolor run check` clean.
- Targeted suites: 14 files / 1320 tests green (the plan's 11-file list + snapshot controller, controller, ApplyBake). Package suites: 77 tests green.
- Full app suite: 476 passed files, 10104 passed tests, 1 skipped, 96 todo; the ONLY failure is the pre-existing flaky `physicPaintBridge.test.ts` test above (also reproduced in isolation).
- Diff confined to the plan's declared files plus the one Rule 3 deviation file; zero changes under `app/src/components/canvas/**`; `getAquarelleEventsForFrame` / `hasAquarelleScriptForFrame` / `cloneAquarelleStrokeForDuplicate` unmodified; `bumpAquarellePaintSeedSalts` untouched by the visibility path.
- Grep baselines: `setStrokesHidden` app/src = 13 (≥ 4); `updateAquarelleStrokesHiddenInScript` record-state = 2 (≥ 2); `beginAquarelleVisibilityEdit` selection = 1, Studio = one call site; `isAquarelleEventRenderVisible` record-state = 1, clipboard = 2, controller = 2, Studio = 3; `stroke-settings-row-visibility` dialog = 2, CSS = 7; `hidden?: true` toStudioStroke.ts = 2; `SCRIPT_TIMELINE_BINARY_VERSION = 5` = 1; ensure count = 12.

## Live UAT Rows the Artist Runs (PENDING)

1. Studio paint (NOT the inline editor): stroke-settings modal → List tab — every stroke row shows an eye button between the row label and the duplicate/trash actions.
2. Live: click the eye on a visible stroke — the sheet re-renders WITHOUT that stroke in ONE undoable step; the row stays listed, dimmed, showing EyeOff; its canvas outline is gone.
3. Click the eye again — the stroke returns with the exact same boundaries/texture (same seed), one more undo step.
4. Undo once (after a hide): the stroke reappears on the sheet; redo: it hides again.
5. Draft mode: toggling the eye hides/shows the stroke's canvas outline immediately and marks the draft; after the next settle the Draft preview matches; switching Draft OFF commits the same visibility in one step.
6. Move/Edit (A): a hidden stroke cannot be clicked, dragged or transform-grabbed; a freehand lasso over it selects nothing; the modal row is still selectable and its eye still works.
7. Save and reopen the project (or close/reopen the Studio): hidden strokes are still hidden, visible ones still visible; hiding never deletes a stroke (row, serial and undo history intact).
8. A frame whose only stroke is hidden still counts as painted (no empty-frame promotion); Duplicate of a stroke from a hidden row creates a VISIBLE copy.

## Next Phase Readiness

- Automated side complete; the feature awaits the eight live UAT rows (project law: no done before UAT).
- No blockers. The only red in the full suite is the pre-existing `physicPaintBridge.test.ts` flake documented above.

## Self-Check: PASSED

- Created files exist: `aquarelleRecordState.visibility.test.ts`, `ScriptStrokeOverlay.visibility.test.ts`, this SUMMARY.
- All 7 plan commits are ancestors of HEAD: 6a5ed1984, b4e687027, 6d7627f56, ff7e0ae98, 236a5583e, 009f3f417, 8579ab3d7.
