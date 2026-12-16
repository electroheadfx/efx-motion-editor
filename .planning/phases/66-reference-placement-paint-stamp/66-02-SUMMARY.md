---
phase: 66-reference-placement-paint-stamp
plan: 02
subsystem: studio-photo-reference-paint-availability
tags: [preact, signals, photo-reference, tdd, vitest]
requires:
  - phase: 66-reference-placement-paint-stamp
    provides: "66-01 Photo Reference dialog Paint footer button + Cmd/Ctrl+Enter + onPaint wiring and the Studio referencePaintImplRef fail-closed handler"
provides:
  - "referencePaintPresentation.ts: ReferencePaintPresentation, ReferencePaintAvailabilityInput, resolveReferencePaintPresentation and the eight locked paint reason constants (READY/MUTATION shared from rasterKeyPresentation)"
  - "PhysicsPaintPhotoReferenceDialog paintAvailability prop: native disabled + title reason for every non-paintable state, 66-01 no-source/no-onPaint fallback preserved, click and Cmd/Ctrl+Enter gated on the same paintDisabled"
  - "Studio availability wiring: paintAvailability resolved from live state (source presence/verdict, current cell kind, key inline-bytes carrier, visibleInStudio, opacity, isPlaying, readyToApply, mutation lock) and carried through the referenceDialog identity memo with every availability input in its deps"
  - "rasterKeyPresentation.ts exports READY_REASON and MUTATION_REASON so both availability matrices share the two literals"
affects:
  - 66-03
  - 66-04
actuals:
  tokens: 6246
  tasks: 2
  commits: 4
plan_head_before: 6ab10cae60cdf6116f21d1c9711a49d5eef0f17a
plan_head_after: a09ab0a7c248428508b8fb4c19490426c3f1b5f5
tech-stack:
  added: []
  patterns:
    - "Pure ordered availability resolver (rasterKeyPresentation.ts role) returning {disabled, reason} with locked copy; dialog leaf stays a render-only shell binding native disabled + title"
    - "Shared reason literals imported from the adjacent presentation module instead of duplicated strings"
    - "Availability computed from live Studio state before an identity memo and passed as a bundle field, with all primitive inputs listed as Object.is memo deps"
    - "Reference-only media carrier (no inline renderedFrame.bytes) surfaces as a disabled 'Key image not loaded' control instead of an enabled button that fails closed"
key-files:
  created:
    - app/src/components/physic-paint/view/referencePaintPresentation.ts
    - app/src/components/physic-paint/view/referencePaintPresentation.test.ts
  modified:
    - app/src/components/physic-paint/view/rasterKeyPresentation.ts
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
key-decisions:
  - "resolveReferencePaintPresentation returns the shared ENABLED constant for the enabled state and a fresh object per disabled reason; order is source presence -> source asset -> cell kind -> key inline bytes -> hidden -> opacity -> playback -> engine readiness -> mutation lock"
  - "READY_REASON and MUTATION_REASON are exported from rasterKeyPresentation.ts and re-exported as READY_PAINT_REASON / MUTATION_PAINT_REASON so no locked literal is duplicated"
  - "keyPixelsAvailable is computed only for real-key cells via physicPaintStore.getRotoPhysicalRenderSource(layerId, trackId, currentFrame)?.kind === 'real' && renderedFrame.bytes !== undefined, avoiding generated-frame interpolation work and disabling reference-only media carriers with 'Key image not loaded'"
  - "paintAvailability is trusted over the 66-01 (!hasSource || !onPaint) fallback when provided; a provided disabled availability without a reason falls back to PHOTO_REFERENCE_EMPTY_SOURCE; no ARIA state replaces native disabled and the reason lives only in the button title"
  - "The Studio reuses the handler lock expression (isPhysicalMutationLocked() || rotoScript.applying.peek() || rotoScript.mutationLocked.peek() || rotoCachedPlayback.isActive), which is reactive because the render body already subscribes to mutationLocked/physicalMutationAvailable and the referenceDialog memo deps include the derived lock boolean"
  - "No CSS edit was needed: physicsPaintStudio.css already carried the .physics-paint-photo-reference-paint:disabled treatment from 66-01"
patterns-established:
  - "Pure ordered availability matrix with exact locked copy, tested one case per condition plus precedence pairs and purity/import pins"
  - "Dialog availability prop gated both on click and on the Cmd/Ctrl+Enter shortcut while the Studio handler keeps independent call-time fail-closed re-validation"
requirements-completed: [PROJ-06, PROJ-04]
coverage:
  - id: D1
    description: "resolveReferencePaintPresentation returns the exact locked disabled reason for every non-paintable state in the documented order (incl. 0/negative/NaN opacity -> 'Overlay opacity is 0%', real key without inline bytes -> 'Key image not loaded') and {disabled:false, reason:null} for a valid current real key with a visible non-zero-opacity source outside playback"
    requirement: PROJ-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/referencePaintPresentation.test.ts#resolveReferencePaintPresentation (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06)"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts (14 tests passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The dialog Paint button binds paintAvailability through the native disabled attribute with the exact per-state title for all ten locked reasons, ignores click and Cmd/Ctrl+Enter while disabled, routes both to onPaint when enabled, keeps the 66-01 empty-source fallback when paintAvailability is omitted, and renders no reason as a standing warning line or ARIA state"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog Paint availability matrix (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > binds the Paint button natively and carries the disabled reason only in its title (no modal warning line)"
        status: pass
    human_judgment: true
    rationale: "Unit tests pin the rendered native props, title text and click/keydown behaviour; the live disabled button appearance and the floating-dialog interaction inside the Studio need live Studio UAT."
  - id: D3
    description: "The Studio resolves paintAvailability reactively from live state — source presence and verdict, current cell kind, current key inline-byte carrier, photoReference visibleInStudio and opacity, isPlaying, readyToApply and the mutation lock — passes it through the referenceDialog bundle with every availability input in the memo deps, and preserves the handler's call-time fail-closed guards"
    requirement: PROJ-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-01 reference Paint handler contract (D-01, D-02, D-03, D-14, PROJ-04) > guards fail closed before any mutation"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit (3 files, 542 tests passed, exit 0)"
        status: pass
    human_judgment: true
    rationale: "Studio tests are source contract pins (wiring, deps, guards); the live button state changing as cell, visibility, opacity, playback or readiness change needs live Studio UAT."
  - id: D4
    description: "No new dependency, no ARIA replacement for native disabled, no styled-but-enabled Paint control, no standing warning line and no weakened Studio handler guards"
    requirement: PROJ-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/PhysicsPaintStudio.test.ts#66-02 Paint availability wiring (D-04, D-05, D-06, D-07, D-14, PROJ-06) > keeps the Studio handler call-time fail-closed guards intact (T-66-05)"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts#PhysicsPaintPhotoReferenceDialog Paint availability matrix (66-02 D-04, D-05, D-06, D-07, D-14, PROJ-06)"
        status: pass
    human_judgment: false
duration: 6min
completed: 2026-12-16
status: complete
---

# Phase 66 Plan 02: Paint Availability Resolver and Dialog Native Disabled Matrix Summary

**Pure ordered Paint availability resolver with the ten locked reason strings, wired through the Photo Reference dialog's native disabled attribute and title from live Studio state, with a reference-only media carrier key disabled as 'Key image not loaded'**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-16T16:11:07Z
- **Completed:** 2026-12-16T16:16:51Z
- **Tasks:** 2
- **Files modified:** 7 (2 created, 5 modified)

## Accomplishments

- `app/src/components/physic-paint/view/rasterKeyPresentation.ts` only gains `export` on `READY_REASON` and `MUTATION_REASON` (existing behavior and its 43 tests stay green).
- `app/src/components/physic-paint/view/referencePaintPresentation.ts` exports `ReferencePaintPresentation`, `ReferencePaintAvailabilityInput`, the eight locked reason constants (`NO_SOURCE_REASON`, `SOURCE_MISSING_REASON`, `NO_KEY_REASON`, `INTERPOLATED_CELL_REASON`, `KEY_IMAGE_UNAVAILABLE_REASON`, `HIDDEN_REASON`, `ZERO_OPACITY_REASON`, `PLAYBACK_PAINT_REASON`), `READY_PAINT_REASON`/`MUTATION_PAINT_REASON` re-exported from `rasterKeyPresentation`, and `resolveReferencePaintPresentation` evaluating the ordered checks: `!hasSource` -> 'No source imported'; `sourceMissing` -> 'Source missing'; `cellKind === 'empty'` -> 'No key at this frame'; `cellKind === 'generated-interpolation'` -> 'Interpolated cell — select a real key'; `!keyPixelsAvailable` -> 'Key image not loaded'; `!visibleInStudio` -> 'Reference hidden in studio'; `!(opacityPercent > 0)` -> 'Overlay opacity is 0%' (0, negative and NaN); `isPlaying` -> 'Stop playback before painting a key.'; `!readyToApply` -> 'The engine is not ready yet.'; `mutationLocked` -> 'A timeline edit is in progress.'; else `{disabled:false, reason:null}`. Pure: no Preact/signal/document/CSS imports.
- `referencePaintPresentation.test.ts`: 14 tests — enabled cases (opacity 1/100/50), one per blocked condition, 0/-10/NaN opacity, a 9-pair precedence table, a source pin that the shared literals are imported (not duplicated), and a purity pin.
- `PhysicsPaintPhotoReferenceDialog.tsx`: new optional `paintAvailability?: ReferencePaintPresentation` prop after `onPaint`; `paintDisabled = paintAvailability ? paintAvailability.disabled : (!hasSource || !onPaint)`; `paintReason = paintDisabled ? (paintAvailability?.reason ?? PHOTO_REFERENCE_EMPTY_SOURCE) : null`; the Paint button binds `disabled={paintDisabled}` and `title={paintReason ?? undefined}`; click (`requestPaint`) and the root Cmd/Ctrl+Enter path share the same `paintDisabled` gate; Escape unchanged; no ARIA state, no modal warning line.
- `PhysicsPaintStudio.tsx`: imports `resolveReferencePaintPresentation` and, right before the `referenceDialogPropsMemo.resolve` call, reads `referenceDialogLayerId`, the active track id, `getEfxPaintDocument(layerId)?.photoReference`, `hasSource = sourceFrameRefs.length > 0`, `sourceMissing = hasSource && getReferenceSourceFrameVerdict(layerId, currentFrame) === null`, `keyPixelsAvailable` from `getRotoPhysicalRenderSource(layerId, trackId, currentFrame)` only when `currentFrameSelectionKind === 'real-key'` (`kind === 'real' && renderedFrame.bytes !== undefined`), `visibleInStudio`, `Math.round(opacity * 100)`, `isPlaying`, `readyToApply`, and `mutationLocked = isPhysicalMutationLocked() || rotoScript.applying.peek() || rotoScript.mutationLocked.peek() || rotoCachedPlayback.isActive`. The result rides the bundle as `paintAvailability: referencePaintAvailability`, and `referenceDialogPropsMemo.resolve` deps now include `currentFrame`, `currentFrameSelectionKind`, `referencePaintHasSource`, `referencePaintSourceMissing`, `referencePaintKeyPixelsAvailable`, `referencePaintVisibleInStudio`, `referencePaintOpacityPercent`, `isPlaying`, `readyToApply`, `referencePaintMutationLocked` alongside the existing five. The `referencePaintImplRef` handler and its fail-closed guards are untouched.
- Tests extended: dialog `PhysicsPaintPhotoReferenceDialog.test.ts` (41 tests total) adds the ten-reason native-disabled/title matrix with silent click and Cmd/Ctrl+Enter, the enabled-state click/shortcut routing, provided-availability precedence and the omitted-availability 66-01 fallback; Studio `PhysicsPaintStudio.test.ts` (487 tests total) updates the WR-03 and 66-01 `referenceDialog` pins and adds five 66-02 availability wiring pins (live inputs, lock expression, bundle + memo deps, preserved handler guards, title-only reason).
- No CSS edit required: `.physics-paint-photo-reference-paint:disabled` was already added in 66-01.

## Task Commits

Each task was committed atomically (TDD RED -> GREEN):

1. **Task 1 (RED): Paint availability resolver tests** - `ba041435f` (test)
2. **Task 1 (GREEN): Paint availability resolver implementation** - `c08af3d26` (feat)
3. **Task 2 (RED): Dialog availability matrix + Studio wiring pins** - `728fc791d` (test)
4. **Task 2 (GREEN): Dialog native disabled matrix + Studio availability wiring** - `a09ab0a7c` (feat)

**Plan metadata:** final `docs(66-02)` commit.

## Files Created/Modified

- `app/src/components/physic-paint/view/referencePaintPresentation.ts` - pure ordered Paint availability resolver + locked reason constants
- `app/src/components/physic-paint/view/referencePaintPresentation.test.ts` - 14 resolver tests (conditions, precedence, opacity edge cases, shared-import + purity pins)
- `app/src/components/physic-paint/view/rasterKeyPresentation.ts` - `export` added to `READY_REASON` and `MUTATION_REASON` only
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` - `paintAvailability` prop, `paintDisabled`/`paintReason`, native disabled + title binding
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` - 14 new availability matrix tests + reason imports
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` - live availability computation, bundle field, memo deps
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` - updated referenceDialog pins + five 66-02 wiring pins

## Decisions Made

- The resolver returns a shared `ENABLED` constant for the enabled state and a fresh `{disabled: true, reason}` object per blocked state; the order is source presence -> source asset -> cell kind -> key inline bytes -> hidden -> opacity -> playback -> engine readiness -> mutation lock.
- `READY_REASON` and `MUTATION_REASON` are exported from `rasterKeyPresentation.ts` and re-exported as `READY_PAINT_REASON` / `MUTATION_PAINT_REASON`; the module never repeats the two literals (source-pinned).
- `keyPixelsAvailable` calls `physicPaintStore.getRotoPhysicalRenderSource` only for `real-key` cells (avoids generated-frame interpolation work in the render body) and requires `kind === 'real'` with inline `renderedFrame.bytes !== undefined`, so a reopened package's reference-only media carrier disables with 'Key image not loaded' rather than enabling and failing closed.
- When `paintAvailability` is provided it decides the button state (a provided disabled availability overrides a present source and `onPaint`); when omitted, the 66-01 `(!hasSource || !onPaint)` fallback and `PHOTO_REFERENCE_EMPTY_SOURCE` title remain. A disabled availability with a null reason falls back to `PHOTO_REFERENCE_EMPTY_SOURCE`.
- The Studio's lock term mirrors the handler guard expression (`isPhysicalMutationLocked() || rotoScript.applying.peek() || rotoScript.mutationLocked.peek() || rotoCachedPlayback.isActive`); reactivity comes from the existing render-body `mutationLocked` subscription (`rotoScript.mutationLocked.value || !physicalMutationAvailable.value`) plus the memo deps, and `rotoCachedPlayback.isActive` is hook state read in the render body — no new per-tick signal read was added.
- No CSS change was needed because 66-01 already shipped `.physics-paint-photo-reference-paint:disabled` (opacity 0.5, not-allowed cursor, muted background).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] RED evidence uses a stub seam instead of a missing module**
- **Found during:** Task 1 (RED)
- **Issue:** The plan's Task 1 action said to create the test and "confirm it fails before the module exists", but importing a nonexistent module produces a load/collect error (classified `INVALID_RED` by the TDD gate), not a failing assertion.
- **Fix:** Committed a stub seam `referencePaintPresentation.ts` (contract types, locked reason constants, resolver returning `ENABLED`; `rasterKeyPresentation.ts` exports added) together with the test in the RED commit so the 14 tests execute and 11 fail on planned assertions (`0 errors`), matching 66-01's stub-seam RED pattern.
- **Files modified:** `app/src/components/physic-paint/view/referencePaintPresentation.ts`, `app/src/components/physic-paint/view/rasterKeyPresentation.ts`
- **Verification:** JUnit report 14 tests / 11 failures / 0 errors; `gsd_run check tdd-red-evidence` verdict `RED_EVIDENCE_OK` (`target_test_failed`).
- **Committed in:** `ba041435f` (Task 1 RED commit)

**2. [Rule 1 - Bug] Task 2 test slice anchors corrected during GREEN**
- **Found during:** Task 2 (GREEN)
- **Issue:** The first Task 2 test run failed on three of my own slice helpers: the availability block slice started at `const referencePaintAvailability = ...` so it missed the inputs computed above it, and `photoReferenceDialog.indexOf('  return (')` matched the `useEffect` early `return () => window.clearTimeout(...)` instead of the JSX return.
- **Fix:** Anchored the availability slice at `const referenceDialogLayerId = launchContext?.layerId ?? null;` and the JSX return at `'  return (\n    <div'`. No product code changed for this.
- **Files modified:** `app/src/components/physic-paint/PhysicsPaintStudio.test.ts`
- **Verification:** 3 test files / 542 tests pass; `tsc --noEmit` exit 0.
- **Committed in:** `a09ab0a7c` (Task 2 GREEN commit)

**3. [Rule 3 - Blocking] Verify command test paths are app-relative**
- **Found during:** Task 1 and Task 2 (RED/GREEN)
- **Issue:** The plan's `<verify>` command passes `app/src/...` paths to `pnpm --filter efx-motion-editor exec vitest run`, but `pnpm --filter exec` runs in `app/`, so Vitest would report no test files.
- **Fix:** Ran the same files with `src/...` paths for every verify run (`pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit`). No source files changed for this.
- **Verification:** 3 files / 542 tests passed; `tsc --noEmit` exit 0.
- **Committed in:** n/a (invocation only)

---

**Total deviations:** 2 auto-fixed test/RED-seam corrections (Rule 1) + 1 invocation-path fix (Rule 3)
**Impact on plan:** No behavior or scope change; the RED seam made the TDD gate meaningful and the test slices were corrected during GREEN.

## Issues Encountered

- Task 1 RED evidence tooling: the JUnit reporter output (`--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-02/red.junit.xml`) plus `.gsd/tdd-evidence/66-02/red.json` (gitignored) was validated by `gsd_run check tdd-red-evidence` -> `RED_EVIDENCE_OK` (`target_test_failed`, 14 tests / 3 passed / 11 failed, 0 errors).
- Task 2 RED evidence: re-ran the three-file verify with `--reporter=junit --outputFile=/Users/lmarques/Dev/efx-motion-editor/.gsd/tdd-evidence/66-02/red-task2.junit.xml` (542 tests / 17 failures / 0 errors) and recorded `.gsd/tdd-evidence/66-02/red-task2.json` -> `RED_EVIDENCE_OK` (`target_test_failed`, 542 tests / 525 passed / 17 failed). All 17 failures were the new/updated 66-02 expectations (10 reason cases + 1 override in the dialog test; 4 new wiring pins + 2 updated bundle pins in the Studio test).
- `gsd_run task resolve-content` returned `{"resolved": false, "reason": "no-resolver"}` (exit 0); executed from the inline `66-02-PLAN.md` task content.

## User Setup Required

None - no external service configuration required.

## Threat Surface

No new trust-boundary surface beyond the plan's `<threat_model>`: T-66-04 mitigated (one pure ordered resolver returns the disabled flag and locked reason; the Studio feeds live cell kind, key inline-byte carrier, visibleInStudio, opacity, source verdict, playback, readyToApply and lock state; the dialog binds native disabled + title; resolver tests cover every reason, precedence and enabled state); T-66-05 mitigated (click and Cmd/Ctrl+Enter share the same `paintDisabled` gate; the Studio handler retains its call-time fail-closed re-validation — pinned intact by the 66-01 and 66-02 tests); T-66-SC satisfied (no dependency added). No threat flags raised.

## TDD Gate Compliance

- **Task 1 RED commit:** `ba041435f` (`test(66-02): add failing paint availability resolver tests`) — 14 resolver tests against the stub seam; 11 fail on AssertionError, 0 errors; classifier `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/66-02/red.json`).
- **Task 1 GREEN commit:** `c08af3d26` (`feat(66-02): implement paint availability resolver`) — descends from RED; 14/14 resolver tests pass, `tsc --noEmit` exit 0; rasterKeyPresentation suites 43/43 pass.
- **Task 2 RED commit:** `728fc791d` (`test(66-02): add failing Paint availability matrix and wiring pins`) — dialog matrix + Studio pins; 542 tests / 17 failures / 0 errors; classifier `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/66-02/red-task2.json`).
- **Task 2 GREEN commit:** `a09ab0a7c` (`feat(66-02): wire Paint availability into the dialog and Studio`) — descends from RED; 3 files / 542 tests pass, `tsc --noEmit` exit 0.
- **Semantic assessment:** Task 1 RED failures were planned assertion failures against the stub resolver (it returned `{disabled:false, reason:null}` for blocked states), not imports/setup; Task 2 RED failures were the new dialog disabled-matrix assertions on the un-wired dialog and the Studio source pins against the old five-dep bundle, not load errors; both GREEN runs verified the same target tests pass.
- **REFACTOR:** none committed (not needed).

## Next Phase Readiness

- 66-03 can build the scripted-key confirmation flow on top of the availability matrix: the resolver stays the single source of truth for Paint's disabled state, and the handler's `resolveFrameScriptOwner` guard is untouched.
- 66-04's ghost-draw migration can reuse the same live inputs (`visibleInStudio`, `opacityPercent`, verdict) already read in the Studio availability block.
- Verify is green: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/referencePaintPresentation.test.ts src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts src/components/physic-paint/PhysicsPaintStudio.test.ts` (3 files, 542 passed), `rasterKeyPresentation.test.ts` + `rasterKeyStripWiring.test.ts` (43 passed), `tsc --noEmit` exit 0. Live Studio UAT pending (disabled appearance, reasons on hover, live state transitions); no blockers.

---
*Phase: 66-reference-placement-paint-stamp*
*Completed: 2026-12-16*

## Self-Check: PASSED

- All 7 created/modified files found on disk.
- All 4 task commits found in HEAD ancestry: `ba041435f`, `c08af3d26`, `728fc791d`, `a09ab0a7c`.
