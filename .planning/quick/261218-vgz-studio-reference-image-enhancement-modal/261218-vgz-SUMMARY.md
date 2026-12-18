---
phase: 261218-vgz
plan: 01
subsystem: physic-paint-studio
tags:
  - preact-signals
  - photo-reference
  - blend-mode
  - aqtl-v9
  - watercolor-bake
  - dialog-ui

# Dependency graph
requires:
  - phase: 261218-qrc
    provides: Photo Reference dialog position memory, toggle behavior and Auto-color layering
provides:
  - PhotoReferenceTrack.blendMode persistence plus live ghost preview through a shared blendModeCss map
  - AQTL binary v9 photo blend byte with v8 read support and fail-closed JSON validation
  - Presence-mask bake blend law with an all-normal byte-identical path
  - Photo Reference dialog accordion overhaul (Colour reference / Geometry / Compositing)
  - Source-choose auto-enable plus decode-wait canvas auto-fit helper
  - Paint-success toggle-off plus dialog close lifecycle
affects:
  - Studio Photo Reference dialog and controller
  - AQTL script codec and snapshot codec tests
  - Aquarelle photo event payload, schema, record state and bake

# Actuals (#2632) — pairs with the plan estimate (60000 tokens, 3 tasks)
actuals:
  tokens: 50575
  tasks: 3
  commits: 5
plan_head_before: 0086f5d77a1775cac79e0953a33b38cdb946dd84
plan_head_after: 6d92447d3bb2f8766891593926d2fe218f6c89f6

tech-stack:
  added: []
  patterns:
    - "Shared blendModeCss map (blendModeCss.ts) consumed by canvas mount and reference ghost wrapper"
    - "Decode-wait auto-fit guarded by accepted track id + revision"
    - "Signal draft plus preview/commit pair for dialog numeric controls"

key-files:
  created:
    - app/src/components/physic-paint/blendModeCss.ts
    - app/src/components/physic-paint/blendModeCss.test.ts
    - app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts
    - app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts
  modified:
    - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
    - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/efx-paint/document/efxPaintDocument.ts
    - app/src/efx-paint/document/efxPaintDocumentParsers.ts
    - app/src/efx-paint/document/efxPaintDocumentRevision.ts
    - app/src/stores/efxPaintStore.ts
    - app/src/stores/physicPaintStore.ts
    - packages/efx-watercolor/src/payload/photoEvent.ts
    - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts

key-decisions:
  - "Toggle Lock pressed = unlocked (movable); Toggle Visible pressed = visibleInStudio; source-choose sets both ON, paint success sets both OFF and closes the dialog"
  - "Geometry width/height convert px to scale via the decoded image size preserving the existing scale sign; equal-value writes are skipped; rotation commits degrees without requiring imageSize"
  - "Auto-fit applies only when the decoded reference exceeds the canvas on at least one axis (uniform min ratio) and only while the accepted track id + revision still match"
  - "AQTL v9 adds a trailing u8 blend byte; v8 buffers read as blendMode normal; unknown codes fail invalid-value"
  - "Blend membership is fail-closed in document parsers, payload and schema; no back-compat default for recorded events"
  - "All-normal bake placements keep the byte-identical existing path"

requirements-completed:
  - vgz-01
  - vgz-02
  - vgz-03
  - vgz-04
  - vgz-05
  - vgz-06
  - vgz-07

coverage:
  - id: D1
    description: "Paint button is compact and neutral with orange hover on the actions row before Remove (no footer full-width blue button), native disabled with its reason title"
    requirement: vgz-01
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts"
        status: pass
    human_judgment: true
    rationale: "Button look, orange hover and row placement are live visual UAT checks (no UI/CSS contract tests per project rules)"
  - id: D2
    description: "Selected Colour reference row renders as bold orange text with no blue selection fill or dot marker; clicking designates and trash deletes as before"
    requirement: vgz-02
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts"
        status: pass
    human_judgment: true
    rationale: "Selection styling (bold orange, no blue) is a live visual UAT check"
  - id: D3
    description: "Dialog toggle row reads Toggle Lock and Toggle Visible with pressed meaning unlocked / visible, using the generic toggle flavour"
    requirement: vgz-03
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts"
        status: pass
    human_judgment: true
    rationale: "Visible labels and pressed-state look are live UAT checks; unit tests pin aria-pressed semantics and tooltips"
  - id: D4
    description: "Choosing a source turns both toggles ON and auto-fits an oversized reference image into the canvas uniformly once, sign/rotation preserved, guarded by accepted id + revision"
    requirement: vgz-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts"
        status: pass
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts"
        status: pass
    human_judgment: true
    rationale: "Auto-fit math and Studio pins are unit-proven; live check that a 4K image fits the canvas and handles can enlarge it again requires UAT"
  - id: D5
    description: "Painting the reference turns both toggles OFF and closes the dialog after the painted-to-key capsule"
    requirement: vgz-05
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts"
        status: pass
    human_judgment: true
    rationale: "Ordered tail is unit-pinned; live paint flow toggling OFF and closing the modal requires UAT"
  - id: D6
    description: "One accordion card with collapsed Colour reference (conditional), Geometry (Width/Height/Rotation numeric) and Compositing (Blend mode select + Opacity moved in) panels"
    requirement: vgz-06
    verification:
      - kind: unit
        ref: "pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts"
        status: pass
    human_judgment: true
    rationale: "Mockup match, chevron rotation and live preview look require visual UAT; structure and control behavior are unit-pinned"
  - id: D7
    description: "Blend mode persists on the reference track, drives the shared ghost preview map, is recorded on the photo event, carried by AQTL v9, validated fail-closed and applied by the bake compositor"
    requirement: vgz-07
    verification:
      - kind: unit
        ref: "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/stores/efxPaintStore.photoReference.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/blendModeCss.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoEvent.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts"
        status: pass
    human_judgment: false
  - id: D8
    description: "Compositing blend select previews live on the reference ghost and bakes into the painted output"
    requirement: vgz-07
    verification:
      - kind: manual_procedural
        ref: "live UAT: Compositing blend select previews live and bakes"
        status: unknown
    human_judgment: true
    rationale: "Live visual preview and baked look are render-path judgment calls reserved for UAT"

# Metrics
duration: 19min
completed: 2026-12-18
status: complete
---

# Quick task 261218-vgz: Studio reference image enhancement modal Summary

**Photo Reference dialog becomes a compact accordion surface (Colour reference / Geometry / Compositing) with persisted, previewed and baked blend mode, decode-wait canvas auto-fit, and source/paint toggle lifecycle**

## Performance

- **Duration:** 19 min (23:18:35 -> 23:37:44 local, 2026-12-18)
- **Started:** 2026-12-18T22:18:35Z
- **Completed:** 2026-12-18T22:37:44Z
- **Tasks:** 3
- **Files modified:** 51 (4 created, 47 modified)
- **Commits:** 5 (measured: `git rev-list --count 0086f5d77a1775cac79e0953a33b38cdb946dd84..HEAD`)
- **Actuals tokens:** 50575 (chars/4 over the realized diff, 202303 bytes) against estimate 60000

## Accomplishments

- Blend mode is now a real referenced-track property: `PhotoReferenceTrack.blendMode` (legacy JSON defaults to `normal`), canonical display encoding includes it, `setPhotoReferenceBlendMode` is a fail-closed display preference write (no undo, no revision bump), and the ghost preview uses the shared `blendModeCss` map (`normal/screen/multiply/overlay/add`).
- Blend mode flows end-to-end into paint: `AquarellePhotoEvent.blendMode` validated fail-closed, AQTL binary bumped to v9 with a trailing blend byte (v8 buffers still read as `normal`, unknown codes fail `invalid-value`), JSON events require blendMode, schema checks membership, record state carries it, and the bake compositor applies a bounded presence-mask blend law while all-normal placements stay byte-identical.
- Photo Reference dialog overhauled: Toggle Lock / Toggle Visible row with pressed = unlocked / visible, one accordion card with collapsed Colour reference (conditional), Geometry (Width/Height px + Rotation) and Compositing (Blend mode select + Opacity) panels, bold orange selected colour reference, and a compact neutral Paint button with orange hover on the actions row before Remove.
- Source-choose sets Toggle Lock ON and Toggle Visible ON and runs a decode-wait auto-fit (`computeReferenceAutoFitScale` + `physicPaintStore.whenDecodedImage`) guarded by accepted track id + revision, preserving scale signs and rotation; paint success sets both toggles OFF and closes the dialog after the painted-to-key capsule.
- Geometry edits convert px to scale through the decoded image size with sign preservation, skip equal-value writes, reject invalid input, and commit rotation without needing an image size; the Studio decode probe now carries `imageSize` and feeds `referenceImageSize` into the dialog memo.

## Task Commits

Each task was committed atomically (code only; docs artifacts left to the orchestrator):

1. **Task 1: PhotoReferenceTrack.blendMode + shared blendModeCss map + live ghost preview** (tracer, tdd=true)
   - `8a70474c3` (test) — RED
   - `0cbff8048` (feat) — GREEN
2. **Task 2: Blend mode through photo event payload, AQTL v9, schema, record state and bake** (auto, tdd=true)
   - `dd7c55aad` (test) — RED
   - `fc4760a2e` (feat) — GREEN
3. **Task 3: Dialog accordion overhaul, toggles, actions row, auto-fit, source/paint toggle flows and CSS** (auto)
   - `6d92447d3` (feat)

**Plan metadata:** not committed by executor — orchestrator handles the docs commit (SUMMARY.md, STATE.md, ROADMAP.md).

## Files Created/Modified

Created:
- `app/src/components/physic-paint/blendModeCss.ts` — shared `TRACK_BLEND_TO_CSS_MIX` map
- `app/src/components/physic-paint/blendModeCss.test.ts` — map membership tests
- `app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts` — `computeReferenceAutoFitScale` uniform contain-fit
- `app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts` — auto-fit edge tests

Key modified:
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` — accordion card, toggles, geometry/blend/opacity controls, compact Paint button
- `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` — transform/blendMode exposure, geometry draft + preview/commit, blend commit
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — ports setTransform/setBlendMode, auto-fit after source confirm, source/paint toggle flows, decode probe imageSize
- `app/src/components/physic-paint/physicsPaintStudio.css` — green lock override removed; accordion, geometry, blend and compact Paint rules
- `app/src/efx-paint/document/efxPaintDocument.ts`, `efxPaintDocumentParsers.ts`, `efxPaintDocumentRevision.ts` — blendMode field, fail-closed parse, canonical encoding
- `app/src/stores/efxPaintStore.ts`, `app/src/stores/physicPaintStore.ts` — `setPhotoReferenceBlendMode`, `whenDecodedImage`
- `packages/efx-watercolor/src/payload/photoEvent.ts` — required blendMode on AquarellePhotoEvent
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`, `roto/physicsPaintPhotoPlacementBake.ts`, `roto/physicsPaintRotoScriptSchema.ts`, `view/aquarelleRecordState.ts` — AQTL v9, bake blend law, schema/record state membership
- Tests updated across all touched surfaces (see `git diff --name-status 0086f5d77a..HEAD`): 47 modified files total including `PhysicsPaintStudio.test.ts`, `PhysicsPaintPhotoReferenceDialog.test.ts`, codec/build/parser/store/schema tests.

## Decisions Made

- Toggle Lock pressed means unlocked (movable); Toggle Visible pressed means visible in studio; source-choose flips both ON, paint success flips both OFF and closes the dialog after the capsule.
- Geometry width/height convert px to scale via the decoded image size preserving the existing scale sign; equal live values are not written; rotation commits degrees without requiring imageSize.
- Auto-fit returns null for non-finite/non-positive inputs and only runs while the accepted track id + revision still match; it preserves x, y, rotation and scale signs.
- AQTL v9 adds a trailing u8 blend byte; v8 buffers read as `normal`; unknown codes fail `invalid-value`.
- Blend membership is fail-closed in parsers, payload and schema with no back-compat default for recorded events; all-normal bake placements keep the byte-identical existing path.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stale AQTL v8 pins in two codec test files after the v9 bump**
- **Found during:** Task 3 full-suite verification (consequence of Task 2's AQTL v9 bump)
- **Issue:** `scriptTimelineCodec.test.ts` still pinned `SCRIPT_TIMELINE_BINARY_VERSION` 8 and upgraded header 8 (5 failures); `studioScriptSnapshotCodec.test.ts` treated v9 as a retired future body expecting a codec error (1 failure).
- **Fix:** updated the pins/comments to v9, made v8 the readable predecessor in the snapshot codec test and moved the "future version" probe to v10.
- **Files modified:** `app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts`, `app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts`
- **Verification:** both files pass (115 tests); full suite green.
- **Committed in:** `6d92447d3` (Task 3 commit)

### Plan wording adjustments (implementation details, not behavior changes)

- Geometry CSS grid selector scoped to `.physics-paint-photo-reference-accordion-body > .physics-paint-photo-reference-geometry` because the `<details>` element itself carries the `physics-paint-photo-reference-accordion` class; a bare class selector would grid the details shell.
- `referencePaintReferenceImageSize` derivation placed immediately after the decode probe effect (rather than directly after `referencePaintSourceBytes` as step 20 words it) because the probe signal is declared later in the component — avoids TDZ.
- Count baseline "Overlay opacity" measures 1 (module doc-comment line 19) instead of expected 0; harmless informational mismatch, explicitly not chased per planner note.
- Count baseline Studio `referenceImageSize` measures 1 (memo prop key; the derived signal is the capital-R `referencePaintReferenceImageSize`) against informational expected >=2; all executable pins pass.

---

**Total deviations:** 1 auto-fixed (1 bug) plus 4 documented implementation/count notes.
**Impact on plan:** No scope creep; all auto-fixes were required for the full suite to pass after the planned v9 bump.

## TDD Gate Compliance

- **Task 1 (tracer, tdd=true):** RED `8a70474c3` -> GREEN `0cbff8048`. `gsd_run check tdd-red-evidence .gsd/tdd-evidence/261218-vgz-01/record-task1.json` returned `RED_EVIDENCE_OK` (target test "defaults a missing blendMode to normal (legacy document JSON)" failed exit 1 on the planned assertion).
- **Task 2 (auto, tdd=true):** RED `dd7c55aad` -> GREEN `fc4760a2e`. `gsd_run check tdd-red-evidence .gsd/tdd-evidence/261218-vgz-01/record-task2.json` returned `RED_EVIDENCE_OK` (target test "encodes at header version 9 and round-trips [stroke, photo, dry] in order" failed exit 1 on the planned assertion).
- **Task 3 (auto, not TDD):** no RED/GREEN gate applies.

## Verification gates

- **Task 1:** targeted 17-file vitest command passed; typecheck passed.
- **Task 2:** watercolor package tests passed, `pnpm --filter @efxlab/efx-watercolor run build` passed, targeted 16-file app vitest command passed; typecheck passed.
- **Task 3:** targeted 4 files passed (756 tests: autoFit 7, dialog 75, studio 522, store 152); full suite `pnpm --filter efx-motion-editor exec vitest run` passed (516 files passed | 2 skipped, 11017 tests passed | 1 skipped | 96 todo); `pnpm --filter efx-motion-editor run typecheck` clean; watercolor build current (no Task 3 watercolor src edits).
- One full-suite flake encountered and cleared: `physicPaintBridge.test.ts > 63-05 brush-tip realm channels > import round trip through the main realm > answers with the same operationId and publishes the catalog before the answer` timed out at 20000ms under full-suite load; it passed standalone (212 passed | 1 skipped) and the full suite re-run was green.

## Count-pin baselines (informational, measured after)

| File | Literal | Expected after | Measured |
|------|---------|----------------|----------|
| PhysicsPaintPhotoReferenceDialog.tsx | referenceImageSize | >0 | 11 |
| PhysicsPaintPhotoReferenceDialog.tsx | useState( | 0 | 0 |
| PhysicsPaintPhotoReferenceDialog.tsx | Overlay opacity | 0 | 1 (module doc-comment, harmless) |
| PhysicsPaintPhotoReferenceDialog.tsx | Toggle Lock | >=2 | 2 |
| PhysicsPaintPhotoReferenceDialog.tsx | Toggle Visible | >=2 | 2 |
| PhysicsPaintPhotoReferenceDialog.tsx | physics-paint-photo-reference-refs | 2 | 2 |
| physicsPaintPhotoReferenceController.ts | setBlendMode | >=2 | 4 |
| efxPaintDocument.ts | blendMode | 3 | 4 |
| efxPaintDocumentParsers.ts | PHOTO_REFERENCE_KEYS | 2 | 2 |
| efxPaintDocumentParsers.ts | blendMode | >5 | 12 |
| efxPaintDocumentRevision.ts | encodeCanonicalPhotoReferenceDisplay | 2 | 2 |
| efxPaintStore.ts | setPhotoReferenceBlendMode | >=1 | 2 |
| efxPaintStore.ts | invalid-opacity | 2 | 2 |
| physicPaintStore.ts | whenDecodedImage | >=1 | 1 |
| packages/efx-watercolor/src/payload/photoEvent.ts | blendMode | >0 | 6 |
| scriptTimelineCodec.ts | SCRIPT_TIMELINE_BINARY_VERSION = 8 | 0 | 0 |
| scriptTimelineCodec.ts | blendMode | >0 | 9 |
| physicsPaintPhotoPlacementBake.ts | blendMode | >0 | 12 |
| physicsPaintRotoScriptSchema.ts | blendMode | >0 | 8 |
| aquarelleRecordState.ts | blendMode | >0 | 2 |
| physicsPaintStudio.css | physics-paint-transform-lock-toggle | 0 | 0 |
| physicsPaintStudio.css | physics-paint-photo-reference-refs | 2 | 2 |
| PhysicsPaintStudio.tsx | referenceImageSize | >=2 | 1 (memo prop key; signal is capital-R referencePaintReferenceImageSize; executable pins pass) |
| PhysicsPaintStudio.tsx | referencePaintReferenceImageSize | >=2 | 3 |
| PhysicsPaintStudio.tsx | setPhotoReferenceBlendMode | >=2 | 2 |
| PhysicsPaintStudio.tsx | blendMode: referenceTrack.blendMode | 1 | 1 |
| PhysicsPaintStudio.tsx | setPhotoReferenceTransformLocked(layerId, true); | 3 | 3 |
| PhysicsPaintStudio.tsx | setPhotoReferenceVisible(layerId, false); | 1 | 1 |
| PhysicsPaintStudio.tsx | referenceDialogOpen.value = false; | 2 | 2 |
| PhysicsPaintStudio.tsx | blendMode | >2 | 5 |
| PhysicsPaintStudioView.tsx | TRACK_BLEND_TO_CSS_MIX | >=2 | 2 |
| PhysicsPaintReferenceGhostLayer.tsx | blendMode | >=1 | 1 |
| PhysicsPaintCanvasMount.tsx | TRACK_BLEND_TO_CSS_MIX | >=2 | 2 |
| PhysicsPaintStudio.test.ts | blendMode | >=2 | 3 |

## Threat Flags

No new security-relevant surface was introduced beyond the plan's threat model. Plan mitigations T-261218-vgz-01..06 and T-261218-vgz-SC are implemented as planned: fail-closed blend membership in parsers/payload/schema/AQTL, no new dependency (icons from existing lucide-preact), numeric geometry guarded against non-finite values, bake blend math bounded and clamped.

## Known Stubs

None.

## Live UAT rows handed to the user

- Paint button look and row placement (compact neutral button with orange hover on the actions row before Remove).
- Bold orange selected colour reference row.
- Toggle Lock / Toggle Visible labels and pressed states.
- Choosing a source flips both toggles ON and fits a 4K image into the canvas (resizable again via handles).
- Painting flips both toggles OFF and closes the dialog.
- Accordion collapse/expand with rotating chevrons.
- Geometry width/height/rotation edits move the reference and keep signs.
- Compositing blend select previews live and bakes.
- Opacity lives in the Compositing accordion.

## Issues Encountered

- Full-suite 20s timeout flake in `physicPaintBridge.test.ts` under load (passes standalone and on full re-run).
- Dialog test helper cannot find function-component vnodes (ChevronDown) through `findByClass`; the test scans `childrenOf(summary)` for the class token instead.
- During Task 3 TDD view test work, `Overlay opacity` and Studio `referenceImageSize` count baselines are informational mismatches (see Deviations) while all executable pins pass.

## User Setup Required

None.

## Next Phase Readiness

Quick task 261218-vgz is complete and committed code-only (`8a70474c3`, `0cbff8048`, `dd7c55aad`, `fc4760a2e`, `6d92447d3`). Docs artifacts (this SUMMARY, STATE.md, ROADMAP.md) were intentionally not committed or updated by the executor — the orchestrator handles the docs commit and ROADMAP progress per constraints. Live UAT rows above await user verification.

## Self-Check: PASSED

- Created files verified on disk: `blendModeCss.ts`, `blendModeCss.test.ts`, `physicsPaintReferenceAutoFit.ts`, `physicsPaintReferenceAutoFit.test.ts`, this SUMMARY.
- Commits verified as ancestors of HEAD: `8a70474c3`, `0cbff8048`, `dd7c55aad`, `fc4760a2e`, `6d92447d3`.
- Working tree after Task 3 commit contains only this uncommitted SUMMARY.md (docs commit left to the orchestrator).
