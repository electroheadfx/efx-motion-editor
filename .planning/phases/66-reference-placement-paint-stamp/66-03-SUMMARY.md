---
phase: 66-reference-placement-paint-stamp
plan: 03
subsystem: studio-photo-reference-paint-stamp
tags: [preact, signals, photo-reference, paint-stamp, tdd, vitest]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-01 shared resolveReferenceDrawPlacement geometry, prefiltered sampler (drawReferencePlacement / selectReferencePrefilterSize / renderReferenceStampPixels), pure straight-alpha composeStampPixels and the Studio referencePaintImplRef fail-closed handler with a temporary scripted-key refusal"
  - phase: 66-reference-placement-paint-stamp
    provides: "66-02 referencePaintPresentation resolver and Photo Reference dialog paintAvailability prop/title binding"
provides:
  - "PhysicsPaintPhotoReferenceDialog: paintScripted/paintTargetKeyId props, lazily-created signal-in-ref Cancel-first confirmation overlay (heading 'Paint over script?', Cancel focused first, destructive 'Paint key'), Escape closes only the confirmation, Tab cycles, Cmd/Ctrl+Enter ignored while open, reset on paintScripted flip or target key change"
  - "Studio referenceDialog bundle passes paintScripted (resolveFrameScriptOwner(currentFrame, resolveStudioScriptCell(currentFrame)) !== null) and paintTargetKeyId with both in the resolve deps"
  - "Studio referencePaint handler: pure stamp work (decode, placement, renderReferenceStampPixels, composeStampPixels, encode, payload) before any side effect; scripted keys follow rasterOneKeyCore ordering (flushAquarellePixels -> stillValid -> retained-raster check -> live-frame preview reload -> purgeAquarelleFrameScript 0=stale -> durable-base deletes for keyId -> post-purge getRotoPhysicalContentRevision -> CAS upsertCachedFrame -> applyFrameModuleState -> persistAfterPurge -> 'Painted to key'); 66-01 temporary scripted-key refusal removed"
  - "physicsPaintReferenceStamp.test.ts: repeat accumulation vs straight-alpha law twice, moved frozen transform, determinism/no cross-call state, opacity 0 and transparent-source byte-identity copies"
  - "physicsPaintReferenceStampContract.test.ts: strict import allowlists (stamp + referencePaintPresentation), watercolor-path absence, Studio handler-region forbidden-identifier scan and required compositor/codec calls"
  - "PhysicsPaintStudio.test.ts: 66-03 scripted-key purge ordering pins, failure-message/guard pins, post-purge CAS revision pins, repeat getRotoPhysicalRenderSource pins and placement-untouched pins"
affects:
  - 67
  - 68
actuals:
  tokens: 11356
  tasks: 3
  commits: 5
plan_head_before: c40a302877df9f235dc730b966cfcc0c7f1676f6
plan_head_after: 46177ee3ae21e0ea9367d427817c42231cc25a81
tech-stack:
  added: []
  patterns:
    - "Signal-in-ref latch for a dialog-local confirmation (useRef<Signal<boolean> | null>(null) + lazily created signal; no useState, no render-body signal writes, identity-stable primitive effect deps)"
    - "Target-key-scoped confirmation: confirmationOpen derives from the latched signal AND paintScripted AND confirmationOpenTargetRef === paintTargetKeyId, plus a reset effect on [open, paintScripted, paintTargetKeyId]"
    - "Pinned source-contract ordering with indexOf token chains mirroring rasterOneKeyCore (flush, retained raster, preview reload, purge, durable-base deletes, post-purge canonical revision, CAS write, frame refresh, persist, capsule)"
    - "No-brush contract test reading source with node:fs: import allowlist regex + handler-region forbidden-identifier scan + required compositor/codec call pins"
key-files:
  created:
    - app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts
key-decisions:
  - "Scripted-key confirmation uses one lazily created signal latched in a ref plus a target-key ref; confirmationOpen requires paintScripted === true and the target key id to match, and an effect resets the latch when the dialog closes, paintScripted flips or the target key changes"
  - "Escape inside the confirmation closes only the confirmation (preventDefault + stopPropagation on the confirmation keydown) so the floating Photo Reference dialog stays open; Tab wraps between Cancel and Paint key using document.activeElement; Cmd/Ctrl+Enter is ignored while the confirmation is open"
  - "Studio handler snapshots the pre-purge canonical content revision with physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId) (never getRotoPhysicalRenderSource(...).contentRevision, which is rasterRevision), and re-reads it after the purge for the CAS write; the stillValid closure checks launch identity and live cell kind/keyId after the flush"
  - "Scripted purge failure copy: unavailable -> \"The key's painted pixels are not available — nothing changed.\", reload-failed -> \"The key's painted pixels could not be reloaded — nothing changed.\", 0 purge -> \"The key's script changed — nothing changed.\" (stale, no durable-base delete, no write)"
  - "persistAfterPurge runs only for the scripted path after applyFrameModuleState(frame); scriptless keys write with the snapshotted canonical revision and skip flush/reload/purge/durable-base steps"
  - "Task 3 is a test-locking task: the repeat/determinism/no-brush invariants were already delivered by 66-01 pure functions and the Task 2 handler, so the new tests were green on first run and no production file changed"
patterns-established:
  - "Cancel-first confirmation overlay for destructive script-clearing actions on the Photo Reference dialog (shared physics-paint-memory-confirm-cancel / physics-paint-memory-confirm-ok destructive styling)"
  - "Rasterize-then-stamp ordering on a scripted key: pure stamp work first, then the rasterOneKeyCore purge sequence, then a CAS write with the post-purge canonical revision"
  - "Contract tests read the Studio handler region from source (first 'referencePaintImplRef.current = async' to the following 'referencePaintInFlightRef.current = false;') and enforce pure raster compositor reach only"
requirements-completed: [PROJ-04, PROJ-05, PROJ-07, PROJ-12]
coverage:
  - id: D1
    description: "A scripted key's Paint click or Cmd/Ctrl+Enter opens a Cancel-first confirmation naming that the script will be cleared; Cancel is first and focused, confirming calls onPaint once and closes, Escape closes only the confirmation, Tab cycles, Cmd/Ctrl+Enter is ignored while open, the confirmation never carries across keys or scriptless flips, and scriptless keys stamp immediately"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog scripted-key Paint confirmation (66-03 D-09, PROJ-04)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 scripted-key Paint confirmation wiring (D-09, PROJ-04)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts (54 tests passed)"
        status: pass
    human_judgment: true
    rationale: "Unit tests pin the confirmation DOM order, labels, focus target, Tab/Escape/shortcut behavior and bundle wiring; the live overlay look and keyboard feel inside the floating Studio window need live Studio UAT."
  - id: D2
    description: "Scripted-key Paint prepares all pure stamp work before any side effect, then flushes painted pixels, checks the retained raster, reloads the live-frame preview, purges the script (0 = stale), deletes the key's durable-base and recovered-base markers only after those gates, re-reads the canonical content revision, and writes the stamped payload through the CAS upsertCachedFrame with the post-purge revision; every pre-purge failure changes nothing; the 66-01 refusal is gone"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 scripted-key Paint purge ordering (D-08, D-09, D-15, PROJ-04)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-01 reference Paint handler contract (D-01, D-02, D-03, D-14, PROJ-04)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts (497 tests passed)"
        status: pass
    human_judgment: true
    rationale: "Source pins prove the ordering, failure copy, guard blocks and CAS revision source; painting a live scripted key (flush, preview reload, purge, stamped pixels, capsule) needs live Studio UAT."
  - id: D3
    description: "Repeat Paints accumulate on the same current key: layer A at P1 then layer B at P2 equals the straight-alpha law applied twice, a moved frozen transform changes the second result, frozen inputs are never mutated, compositing is deterministic across calls with no cross-call state, opacity 0 and fully transparent sources return byte-identical copies, and the Studio handler re-reads getRotoPhysicalRenderSource per Paint without touching the transform"
    requirement: PROJ-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts#66-03 repeat accumulation, determinism identities and no cross-call state (D-12, D-15, PROJ-05, PROJ-07)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-03 repeat Paint and placement-untouched pins (D-15, PROJ-05)"
        status: pass
    human_judgment: false
  - id: D4
    description: "No-brush contract: physicsPaintReferenceStamp.ts imports only the shared placement type and never references the watercolor package path, referencePaintPresentation.ts imports only ./rasterKeyPresentation, and the Studio reference-paint handler region contains none of the forbidden tip/brush/dab/deposit/watercolor identifiers while calling decodeWebpFrame, composeStampPixels, encodeWebpFrame and upsertCachedFrame"
    requirement: PROJ-12
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts#no-brush contract: module import allowlists (66-03 D-16, PROJ-12)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts#no-brush contract: Studio reference-paint handler region (66-03 D-16, PROJ-12)"
        status: pass
    human_judgment: false
duration: 9min
completed: 2026-12-16
status: complete
---

> **Superseded (2026-12-17, `451af6bf0`):** D-09's Cancel-first confirmation was removed at the user's request after live UAT — Paint stamps directly on scripted keys (the script is still purged per D-08). The `paintScripted`/`paintTargetKeyId` props, the confirmation overlay and its tests described below no longer exist; the handler's flush/reload/purge/CAS ordering, repeat-accumulation pins and no-brush contract still stand.

# Phase 66 Plan 03: Scripted-Key Paint Confirmation, Rasterize-Then-Stamp Ordering and Invariant Locks Summary

**Cancel-first scripted-key Paint confirmation plus rasterOneKeyCore-ordered flush/reload/purge/CAS stamp write, locked by repeat-accumulation, determinism and no-brush contract tests**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-16T16:26:21Z
- **Completed:** 2026-12-16T16:35:40Z
- **Tasks:** 3
- **Files modified:** 6 (1 created, 5 modified)

## Accomplishments

- `PhysicsPaintPhotoReferenceDialog.tsx` gains `paintScripted` / `paintTargetKeyId` and a Cancel-first confirmation overlay: a lazily created signal latched in a ref (`useRef<Signal<boolean> | null>(null)`, `if (confirmationOpenRef.current === null) confirmationOpenRef.current = signal(false)`), derived `confirmationOpen` (signal && paintScripted && target key matches), Cancel-focused effect with identity-stable deps, a reset effect on `[open, paintScripted, paintTargetKeyId]`, Escape inside the confirmation closing only the confirmation, Tab wrap between Cancel and Paint key, Cmd/Ctrl+Enter ignored while open, and `requestPaint` opening the confirmation instead of calling `onPaint` for scripted keys. Classes reuse `physics-paint-memory-confirm-cancel` / `physics-paint-memory-confirm-ok destructive`.
- `PhysicsPaintStudio.tsx`: the availability block computes `referencePaintScripted` and `referencePaintTargetKeyId` and passes `paintScripted`/`paintTargetKeyId` through the `referenceDialog` bundle (both in the resolve deps). The reference-paint handler keeps all 66-01/66-02 guards, replaces the 66-01 scripted-key refusal with `const scripted = resolveFrameScriptOwner(frame, scriptCell) !== null;`, prepares all pure work (decode, `resolveReferenceDrawPlacement`, `renderReferenceStampPixels`, `composeStampPixels`, `encodeWebpFrame`, payload) before any side effect, then for scripted keys runs `await flushAquarellePixels(frame)` → `stillValid()` → retained-raster check → live-frame `previewBasePort` clear/reset/clear + `loadCachedRotoReferenceFrame` → `purgeAquarelleFrameScript(frame) === 0` stale guard → `aquarelleDurableBaseByKeyRef` / `aquarelleRecoveredBaseKeyIdsRef` deletes for `keyId` → post-purge `getRotoPhysicalContentRevision` → CAS `upsertCachedFrame(..., keyId, expectedContentRevision, trackId)` → `applyFrameModuleState(frame)` → `persistAfterPurge()` (scripted) → `publishOperationResult('Painted to key')`. Scriptless keys keep the snapshotted canonical revision write.
- `PhysicsPaintPhotoReferenceDialog.test.ts` adds the full confirmation suite with a cursor-based `preact/hooks` mock (`beginRender`/`flushEffects`), `refOf(node)` for Preact 11 vnode refs, focus/Escape/Tab/shortcut/target-key-reset/disabled cases and a source pin (no `useState(`, signal-in-ref latch, exact effect deps, exact confirmation classes).
- `PhysicsPaintStudio.test.ts` adds the 66-03 scripted-key purge ordering pins (token order, exact guard blocks/messages, post-purge CAS revision, placement-mutation absence), 66-03 confirmation wiring pins, and 66-03 repeat pins (single `getRotoPhysicalRenderSource` call site re-executed per Paint, no `useRef` in handler, no `setOpacity`/`setTransformLocked`/`setVisible`, transform read-only).
- `physicsPaintReferenceStamp.test.ts` adds 3 tests: repeat accumulation vs an independent straight-alpha-twice reference law with frozen transforms/placements, determinism/no cross-call state (A then B then A), and opacity-0 / transparent-source byte-identical copies.
- `physicsPaintReferenceStampContract.test.ts` (new) enforces the no-brush contract: strict import allowlists for `physicsPaintReferenceStamp.ts` (only `import type` from `../view/PhysicsPaintReferenceTransform`) and `referencePaintPresentation.ts` (only `./rasterKeyPresentation`), no watercolor reference in the stamp module, and a forbidden-identifier scan (`deriveMask`, `tipImport`, `importTip`, `watercolor`, `Watercolor`, `applyDab`, `depositDab`, `brushTip`) plus required calls (`decodeWebpFrame`, `composeStampPixels`, `encodeWebpFrame`, `upsertCachedFrame`) over the Studio handler region.

## Task Commits

Each task was committed atomically:

1. **Task 1: Scripted-key Paint confirmation: Cancel-first overlay and target-key reset** — `7e1d2812f` (test RED), `be444908f` (feat GREEN)
2. **Task 2: Scripted-key Paint: prepare, reload, purge script and durable base, then stamped CAS write** — `ad1f67097` (test RED), `ef97eafa9` (feat GREEN)
3. **Task 3: Repeat accumulation, determinism identities and the no-brush contract test** — `46177ee3a` (test; test-locking, no production change required)

**Plan metadata:** docs commit recorded after this summary (see STATE/ROADMAP)

## Files Created/Modified

- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` - paintScripted/paintTargetKeyId props, signal-in-ref confirmation latch, Cancel-first confirmation markup, Escape/Tab/Cmd-Enter handling, target-key reset effect, requestPaint gating
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` - confirmation suite + hooks mock effects/ref support + source pins
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - referencePaintScripted/TargetKeyId bundle wiring; referencePaint handler restructured to pure-work-first + scripted rasterOneKeyCore purge sequence + post-purge CAS write
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - 66-03 confirmation wiring pins, purge ordering/message/revision pins, repeat/placement-untouched pins; updated 66-01 pins and durable-base delete count (2 -> 3)
- `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts` - repeat accumulation, determinism/no cross-call state and byte-identity tests
- `app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts` - new no-brush contract test (import allowlists + handler-region scan)

## Decisions Made

- Confirmation state is one lazily created signal in a ref plus a target-key ref; `confirmationOpen` is derived (never written in render) and a separate effect resets the latch when the dialog closes, `paintScripted` flips or the target key id changes.
- Escape inside the confirmation stops propagation and closes only the confirmation; the dialog root Escape still closes the dialog; Cmd/Ctrl+Enter is suppressed while the confirmation is open.
- The handler snapshots the canonical content revision with `getRotoPhysicalContentRevision(layerId, trackId)` and re-reads it after the scripted purge for the CAS write — never the render source's `contentRevision` field.
- Scripted purge failure copy is `"The key's painted pixels are not available — nothing changed."`, `"The key's painted pixels could not be reloaded — nothing changed."` and `"The key's script changed — nothing changed."` (0 purge = stale, no durable-base delete, no write).
- `persistAfterPurge()` runs only on the scripted path after `applyFrameModuleState(frame)`; scriptless keys skip flush/reload/purge/durable-base steps.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Dialog test ref access adapted to Preact 11 vnodes**
- **Found during:** Task 1 (GREEN)
- **Issue:** Preact 11 stores the ref on `vnode.ref` (not `vnode.props.ref`), so the confirmation test harness could not populate `cancelRef`/`confirmButtonRef` from `props.ref`.
- **Fix:** Added a `refOf(node)` helper reading `node.ref ?? node.props.ref`; patched the hooks mock with `effects`/`effectQueue`/`cursor`/`effectCursor`/`reset()`/`beginRender()`/`flushEffects()` and `vi.stubGlobal` document/window stubs for effect-flush tests; pinned `not.toContain('useState(')` because existing comments mention the word.
- **Files modified:** app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
- **Verification:** 543 tests passed after Task 1 GREEN; tsc clean.
- **Committed in:** `be444908f` (Task 1 GREEN commit)

**2. [Rule 2 - Missing Critical] Fail-closed null guard after the post-purge revision re-read**
- **Found during:** Task 2 (GREEN)
- **Issue:** After `purgeAquarelleFrameScript` the handler re-reads `getRotoPhysicalContentRevision(layerId, trackId)`, which is nullable; a null would have been passed to the CAS write.
- **Fix:** Added `if (postPurgeContentRevision === null) { reportNothingChanged('The current key is no longer editable — nothing changed.'); return; }` before assigning `expectedContentRevision`.
- **Files modified:** app/src/components/physic-paint/PhysicsPaintStudio.tsx
- **Verification:** PhysicsPaintStudio.test.ts 494 tests passed; tsc clean.
- **Committed in:** `ef97eafa9` (Task 2 GREEN commit)

**3. [Rule 1 - Bug] Durable-base delete count pin updated for the new legitimate invalidation site**
- **Found during:** Task 2 (GREEN)
- **Issue:** Existing 261028 pin expected exactly 2 `aquarelleDurableBaseByKeyRef.current.delete(` occurrences (Raster + Trash full reset); the new scripted-key Paint purge is a third legitimate content-replacing invalidation.
- **Fix:** Updated the pin comment and count to 3 describing the 66-03 scripted-key Paint invalidation.
- **Files modified:** app/src/components/physic-paint/PhysicsPaintStudio.test.ts
- **Verification:** PhysicsPaintStudio.test.ts 494 tests passed.
- **Committed in:** `ef97eafa9` (Task 2 GREEN commit)

**4. [Rule 3 - Blocking] Verify commands run with app-relative paths**
- **Found during:** Task 1 (RED)
- **Issue:** Plan verify commands pass `app/src/...` to `pnpm --filter efx-motion-editor exec vitest`, which runs with cwd `app/`, so the paths resolve to `app/app/src/...`.
- **Fix:** Invoked the same verify commands with `src/...` paths (identical files); the RED evidence records use the `src/...` command forms.
- **Files modified:** none (invocation only)
- **Verification:** All four files ran and passed (577 tests) plus `tsc --noEmit` exit 0.
- **Committed in:** n/a

**5. [Rule 1 - Bug] Task 3 test-locking task was green on first run (no production change needed)**
- **Found during:** Task 3 (RED attempt)
- **Issue:** The repeat accumulation, determinism/no-cross-call-state, byte-identity and no-brush contract assertions all passed against the existing 66-01 pure functions and the Task 2 handler; Fail-Fast Rule 1 investigation confirmed the features already exist (`composeStampPixels` is a pure per-call buffer computation; stamp/document imports comply; the handler region has none of the forbidden identifiers and calls decode/compose/encode/upsert).
- **Fix:** No production change was made; the new tests are committed as a test-locking commit. No separate GREEN `feat` commit exists for Task 3.
- **Files modified:** physicsPaintReferenceStamp.test.ts, physicsPaintReferenceStampContract.test.ts, PhysicsPaintStudio.test.ts (tests only)
- **Verification:** 3 files / 523 tests passed; full 4-file verify 577 tests passed; tsc clean.
- **Committed in:** `46177ee3a` (Task 3 commit)

---

**Total deviations:** 4 auto-fixed (Rule 1 x2, Rule 2 x1) + 1 invocation adaptation + 1 test-locking outcome
**Impact on plan:** All changes stay within the plan's files and contract; no scope creep, no production behavior beyond the plan's behavior clauses.

## Issues Encountered

- None beyond the deviations above.

## TDD Gate Compliance

- **Task 1 RED commit:** `7e1d2812f` (`test(66-03): add failing scripted-key Paint confirmation and bundle pins`) — 543 tests / 15 failures / 0 errors; target test `PhysicsPaintPhotoReferenceDialog scripted-key Paint confirmation (66-03 D-09, PROJ-04) > opens a Cancel-first confirmation on a scripted Paint click without calling onPaint`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-03/red.json`, self-ignored). Failures were assertion failures in the new confirmation suite and Studio bundle/props pins; no setup/collection/import errors.
- **Task 1 GREEN commit:** `be444908f` (`feat(66-03): add Cancel-first scripted-key Paint confirmation and target reset`) — descends from `7e1d2812f`; 2 files / 543 tests passed, `tsc --noEmit` exit 0.
- **Task 2 RED commit:** `ad1f67097` (`test(66-03): add failing scripted-key Paint purge ordering pins`) — 494 tests / 7 failures / 0 errors; target test `66-03 scripted-key Paint purge ordering (D-08, D-09, D-15, PROJ-04) > prepares all pure work before any scripted-key side effect`; classifier `RED_EVIDENCE_OK` (`target_test_failed`, record `.gsd/tdd-evidence/66-03/red-task2.json`, self-ignored). Failures were assertion failures in the new ordering/message/revision pins and the updated 66-01 handler pins.
- **Task 2 GREEN commit:** `ef97eafa9` (`feat(66-03): purge scripted keys in raster order before the stamped CAS write`) — descends from `ad1f67097`; PhysicsPaintStudio.test.ts 494 tests passed, `tsc --noEmit` exit 0.
- **Task 3 commit:** `46177ee3a` (`test(66-03): lock repeat accumulation, determinism and no-brush contract`) — test-locking task; no RED/GREEN split because all targeted invariants were already satisfied by 66-01 + Task 2 (Fail-Fast Rule 1 investigation, see Deviations #5). The plan is `type: execute` (not a `type: tdd` plan), so no plan-level TDD gate violation applies.
- **Final verify:** `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintReferenceStamp.test.ts src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` — 4 files / 577 tests passed, exit 0.

## Next Phase Readiness

- Reference Paint is complete for scripted and scriptless keys: confirmation guards, raster-first purge ordering, CAS stamped write, repeat/determinism identities and the no-brush contract are all pinned.
- Phase 67 undo/cache invalidation and Phase 68 relief were not touched, per plan prohibitions.
- Live Studio UAT remains the authority for the confirmation overlay visuals and the live scripted-key paint experience (D1/D2 coverage entries marked human judgment).

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-16*

## Self-Check: PASSED

- FOUND: `/Users/lmarques/Dev/efx-motion-editor/.planning/phases/66-reference-placement-paint-stamp/66-03-SUMMARY.md`
- FOUND: `/Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts`
- FOUND: `7e1d2812f` (Task 1 RED)
- FOUND: `be444908f` (Task 1 GREEN)
- FOUND: `ad1f67097` (Task 2 RED)
- FOUND: `ef97eafa9` (Task 2 GREEN)
- FOUND: `46177ee3a` (Task 3)
