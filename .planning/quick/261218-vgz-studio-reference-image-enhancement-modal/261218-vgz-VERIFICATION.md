---
phase: 261218-vgz
verified: 2026-12-18T22:40:56Z
status: human_needed
score: 5/7 must-haves verified
covered_files:
  - ".planning/quick/261218-vgz-studio-reference-image-enhancement-modal/261218-vgz-PLAN.md"
  - ".planning/quick/261218-vgz-studio-reference-image-enhancement-modal/261218-vgz-SUMMARY.md"
  - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  - "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
  - "app/src/components/physic-paint/blendModeCss.test.ts"
  - "app/src/components/physic-paint/blendModeCss.ts"
  - "app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts"
  - "app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.test.ts"
  - "app/src/components/physic-paint/engine/PhysicsPaintCanvasMount.tsx"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts"
  - "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts"
  - "app/src/components/physic-paint/physicsPaintStudio.css"
  - "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts"
  - "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintReferenceGhostLayer.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintStudioView.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx"
  - "app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoPick.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts"
  - "app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts"
  - "app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.test.ts"
  - "app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts"
  - "app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts"
  - "app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts"
  - "app/src/efx-paint/document/efxPaintDocument.ts"
  - "app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts"
  - "app/src/efx-paint/document/efxPaintDocumentParsers.test.ts"
  - "app/src/efx-paint/document/efxPaintDocumentParsers.ts"
  - "app/src/efx-paint/document/efxPaintDocumentRevision.ts"
  - "app/src/lib/physicPaintBridge.launchPackBytes.test.ts"
  - "app/src/stores/efxPaintStore.photoReference.test.ts"
  - "app/src/stores/efxPaintStore.test.ts"
  - "app/src/stores/efxPaintStore.ts"
  - "app/src/stores/physicPaintStore.test.ts"
  - "app/src/stores/physicPaintStore.ts"
  - "app/src/stores/projectStore.test.ts"
  - "app/src/testUtils/packageFixture.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts"
  - "packages/efx-watercolor/src/payload/photoEvent.test.ts"
  - "packages/efx-watercolor/src/payload/photoEvent.ts"
covered_digest: "v4:sha256:20881f93a9bbf43cb943a4525b2ddf621f65895eb5a54f1474910004b250c0df"
behavior_unverified: 2
overrides_applied: 0
behavior_unverified_items:
  - truth: "Choosing a source turns Toggle Lock ON (unlocked) and Toggle Visible ON (visible) after setPhotoReferenceSource succeeds; if the decoded reference image is larger than the project canvas on either axis, its transform is auto-scaled once (uniform min ratio, sign/rotation preserved) after decode, only while the accepted track (id + revision) is still current"
    test: "Confirm a reference source in the Studio (choose an oversized image, e.g. 4K in a 1K canvas)."
    expected: "After the picker confirms, both Toggle Lock and Toggle Visible are pressed ON (unlocked + visible), the reference is fitted inside the canvas once, the id+revision guard stops a stale fit after a source swap, and the resize handles can still enlarge it again."
    why_human: "The auto-fit math (computeReferenceAutoFitScale) and the decode-wait helper (physicPaintStore.whenDecodedImage) are unit-proven, but the Studio orchestration (handleConfirmReferencePicker -> fitReferenceImageIntoCanvas -> setPhotoReferenceTransform and the id/revision guard) is embedded in the 13k-line Studio closure and is only source-string-pinned by tests — no runtime test exercises the transition/invariant."
  - truth: "Painting the reference (paint handler success) turns Toggle Lock OFF (locked), Toggle Visible OFF (hidden) and closes the dialog, in that order, after the painted-to-key capsule is published"
    test: "Open the Photo Reference dialog with a source, press Paint, and let the paint-to-key succeed."
    expected: "The 'Painted to key' capsule appears, the reference locks (Toggle Lock unpressed) and hides (Toggle Visible unpressed), and the Photo Reference dialog closes — in that order."
    why_human: "The ordered tail (publishOperationResult('Painted to key') -> setPhotoReferenceTransformLocked(true) -> setPhotoReferenceVisible(false) -> referenceDialogOpen.value = false) is only pinned by source-index string tests in PhysicsPaintStudio.test.ts; no runtime test executes the paint handler."
human_verification:
  - test: "UAT-1: Open the Photo Reference dialog with a source and look at the actions row."
    expected: "One row, left to right: blue Import/Replace source, compact neutral Paint button (not full-width, not solid blue) with an orange hover/focus, then the red Remove button only when a source exists; no full-width footer Paint button."
    why_human: "Visual appearance (compactness, neutral colour, orange hover) is a live visual check; DOM placement, native disabled + title and absence of the footer button are unit-tested."
  - test: "UAT-2: Open the Colour reference accordion and look at the selected row."
    expected: "The designated row (a placement or Document photo) reads as bold orange text with no blue selection fill and no dot marker; clicking a row designates it and the trash button deletes the placement."
    why_human: "Selection styling (bold orange, no blue/dot) is a live visual check; CSS rules and click/delete behaviour are verified in code and dialog tests."
  - test: "UAT-3: Look at the dialog toggle row."
    expected: "Two toggles labelled 'Toggle Lock' and 'Toggle Visible'; pressed means unlocked / visible; both use the generic toggle flavour (no green lock override)."
    why_human: "Visible labels and pressed-state look are live visual checks; aria-pressed semantics and tooltips are unit-tested."
  - test: "UAT-4: Confirm a 4K reference source in a 1K canvas."
    expected: "Both toggles flip ON and the image fits inside the canvas once; the resize handles can enlarge it again."
    why_human: "Decode-wait auto-fit and source-choose toggle transition need the live Studio (see behavior_unverified item 1)."
  - test: "UAT-5: Paint the reference and watch the dialog."
    expected: "'Painted to key' appears; Toggle Lock and Toggle Visible flip OFF and the dialog closes, in that order."
    why_human: "Paint-success toggle-off + close lifecycle needs the live Studio (see behavior_unverified item 2)."
  - test: "UAT-6: Expand/collapse the accordion card."
    expected: "One rounded card with stacked Colour reference (only when photo rows exist), Geometry and Compositing panels, all collapsed by default; chevrons rotate when expanded; matches the mockup."
    why_human: "Visual fidelity (card styling, chevron rotation, collapsed-by-default look) is a live visual check; structure and labels are unit-tested."
  - test: "UAT-7: Edit Geometry Width/Height/Rotation numeric values."
    expected: "Width/Height (px) and Rotation (degrees) move the reference on canvas; width/height are disabled until a source and decoded size exist; rotation is disabled without a source; scale signs are preserved."
    why_human: "The live canvas interaction and numeric handle overlay are visual; the controller commit math is unit-tested."
  - test: "UAT-8: Change the Compositing Blend mode select and press Paint."
    expected: "The reference ghost previews the blend mode live (normal/screen/multiply/overlay/add) and the painted output bakes with that blend; the Opacity slider lives in the Compositing accordion and is labelled 'Opacity'."
    why_human: "Live visual preview and baked look are render-path judgment calls; persistence, codec, schema and bake math are unit-tested."
---

# Phase 261218-vgz: Studio reference image enhancement modal Verification Report

**Phase Goal:** Studio reference image enhancement modal — UI overhaul: orange hover on Paint button merged on the Replace source row before Delete; selected photo = bold orange text instead of blue selection; unlock/lock button becomes Toggle Lock; Visible/hidden becomes Toggle Visible; choosing an image source auto-enables both toggles; clicking Paint turns both toggles off and closes the modal; auto-resize image to canvas when larger (4K in 1K canvas resizes to 1K, still resizable via handles); new accordion sections (geometry, blend mode): move colour reference toggle into an accordion, add resize/rotation accordion with numeric values, add paint compositing (blend mode) accordion with realtime preview, move overlay opacity under compositing in that accordion and call it Opacity.
**Verified:** 2026-12-18T22:40:56Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Actions row is one row, left to right: Import/Replace source (blue), Paint, Remove (only when a source exists). Paint is compact, neutral, orange hover/focus, native-disabled with title reason; old full-width footer Paint button gone. | ✓ VERIFIED | `PhysicsPaintPhotoReferenceDialog.tsx` L498-524: `physics-paint-photo-reference-actions` holds import (blue), paint (`disabled={paintDisabled}`, `title={paintReason ?? undefined}`), conditional remove; single `physics-paint-photo-reference-paint` occurrence in the TSX (no footer). `physicsPaintStudio.css` L7998-8032: `flex: 0 0 auto`, height 28px, neutral `#232d38`/`#3a4652`, hover `#f5a623` border/color + `#3a2d14` bg, focus outline `#f5a623`, disabled treatment; import L7944-7960 blue `#2f67e8`. Dialog render tests (L665-759) pin position between Import and Remove, native `disabled`, title, click/shortcut routing — 75/75 pass. |
| 2 | Selected Colour reference row is bold orange text, no blue selection fill, no dot marker; clicking designates; trash deletes. | ✓ VERIFIED | Dialog `PhysicsPaintPhotoReferenceDialog.tsx` L319-352: rows with `aria-pressed={photo.photoId === designatedPhotoId}` / `designatedPhotoId === null`, designate + delete handlers, same testids. CSS L7799-7836: `[aria-pressed='true']` → `color: #f5a623; font-weight: 700; background: #232d38` (neutral, not blue), no `::before` dot rule, no blue pressed colours. View tests L1002-1072 pin aria-pressed, designate and delete routing; controller tests pin LIVE inversion. |
| 3 | Toggle row shows 'Toggle Lock' and 'Toggle Visible'; Toggle Lock pressed = unlocked (movable); Toggle Visible pressed = visible; generic toggle flavour, no green lock override. | ✓ VERIFIED | Dialog L284-305: labels `Toggle Lock` / `Toggle Visible`, `aria-pressed={!transformLocked}` and `aria-pressed={visibleInStudio}`, Lock/LockOpen + Eye/EyeOff icons, tooltips. `grep physics-paint-transform-lock-toggle physicsPaintStudio.css` → 0 matches (green override deleted). View tests L529-576 pin aria-pressed + tooltips; controller tests L343-370 pin live invert. |
| 4 | Choosing a source sets Toggle Lock ON (unlocked) + Toggle Visible ON after `setPhotoReferenceSource` succeeds; oversized reference auto-scales once (uniform min ratio, sign/rotation preserved) after decode, only while accepted track id+revision is current; handles can enlarge again. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Code wired: `PhysicsPaintStudio.tsx` L12877-12878 `setTransformLocked(layerId, false)` / `setVisible(layerId, true)`; `fitReferenceImageIntoCanvas` L12818-12849 awaits `whenDecodedImage`, guards `latest.id/revision`, `computeReferenceAutoFitScale`, sign-preserving `setPhotoReferenceTransform`; `computeReferenceAutoFitScale` (27 lines) and `physicPaintStore.whenDecodedImage` (L4236-4245) are unit-tested (7 + 5 tests pass). But the Studio orchestration is embedded in the 13k-line component and only source-string-pinned — no runtime test exercises the toggle transition or the id/revision guard. See Human Verification / behavior_unverified_items. |
| 5 | Paint success turns Toggle Lock OFF (locked), Toggle Visible OFF (hidden) and closes the dialog, in that order, after the painted-to-key capsule. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Code wired in exact order at `PhysicsPaintStudio.tsx` L11354-11357: `publishOperationResult('Painted to key')` → `setPhotoReferenceTransformLocked(layerId, true)` → `setPhotoReferenceVisible(layerId, false)` → `referenceDialogOpen.value = false`. Order is only pinned by source-index tests (`PhysicsPaintStudio.test.ts` L2841-2849, 2992-3001); no runtime test executes the paint handler. See Human Verification / behavior_unverified_items. |
| 6 | One accordion card with three stacked `<details>` accordions, collapsed by default: Colour reference (conditional, same rows/testids), Geometry (Width/Height px + Rotation ° via controller draft → setPhotoReferenceTransform; width/height disabled until source+imageSize; rotation disabled without source), Compositing (Blend mode select over normal/screen/multiply/overlay/add → setPhotoReferenceBlendMode + Opacity slider labelled 'Opacity'). | ✓ VERIFIED | Dialog L308-481: `.physics-paint-photo-reference-accordions` card, details `refs` (conditional on photoObjectFrame + non-empty rows), `geometry` (3 numeric inputs, disabled logic L231/371/388/405), `compositing` (5-option `<select value={blendMode}>` → `commitBlendMode`, opacity slider labelled `Opacity` with `aria-label="Opacity"`); no `open` attribute → collapsed by default. Controller L176-213: px→scale with sign preservation, equal-value skip, rotation commit without imageSize, blend membership check. Dialog tests L1120-1343 (structure, disabled matrix, commit wiring) + controller tests L386-485 pass. |
| 7 | Blend mode persisted display pref on `PhotoReferenceTrack` (document + parsers + canonical encoding + `setPhotoReferenceBlendMode`, no undo/no revision bump), previewed live via `mix-blend-mode` on ghost wrapper (shared `blendModeCss` map), recorded into `AquarellePhotoEvent.blendMode` by Studio paint handler, AQTL binary v9 (v8 readable as normal; invalid codes fail `invalid-value`), payload/schema fail-closed, bake compositor presence-mask blend; all-normal path byte-identical. | ✓ VERIFIED | `efxPaintDocument.ts` L187 `readonly blendMode: BlendMode`; parsers L115/142/462-475 (legacy default normal, fail-closed 5-literal allowlist, key in unknown-members); revision L152 canonical `blendMode:` term (save-token test passes); store L1396-1403 `setPhotoReferenceBlendMode` (BLEND_MODES fail-closed, `_setPhotoReferenceDisplayProperty` no undo/no revision bump — store tests L157-215 pass). Ghost: `blendModeCss.ts` map (2 tests pass), `PhysicsPaintStudioView.tsx` L24/391 `mixBlendMode: TRACK_BLEND_TO_CSS_MIX[props.referenceGhost.blendMode ?? 'normal']`, Studio L12064 passes `stackDocument?.photoReference?.blendMode ?? 'normal'`. Paint handler L11336 `blendMode: referenceTrack.blendMode` → `recordAquarellePhotoPlacement` L3592 → `createPhotoEvent` (required, validated) → `photoEvent.ts` L65/113/171-175/193/216 (11 tests pass). AQTL v9: codec L164 `SCRIPT_TIMELINE_BINARY_VERSION = 9`, read set includes 3..9, encode L1030 trailing `u8(blendCode)`, decode L1427-1428 `version >= 9 ? … : 'normal'`, unknown code L216 `invalid-value` (codec photo tests pass). Schema L783-790 rejects invalid modes (photo schema tests pass). Bake: `physicsPaintPhotoPlacementBake.ts` L45-118 blendChannel + presence-mask interpolation, L395 all-normal keeps the unchanged coverage/under-sheet path (bake tests pass, incl. byte-identical normal path and non-normal presence law). |

**Score:** 5/7 truths verified (2 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `app/src/components/physic-paint/blendModeCss.ts` | shared BlendMode→CSS mix-blend-mode map | ✓ VERIFIED | 17 lines; imported by `PhysicsPaintCanvasMount.tsx` L12 and `PhysicsPaintStudioView.tsx` L24; wired. |
| `app/src/components/physic-paint/view/physicsPaintReferenceAutoFit.ts` | uniform contain-fit helper | ✓ VERIFIED | 27 lines; `computeReferenceAutoFitScale`; imported in `PhysicsPaintStudio.tsx` L87, used L12835; guards non-finite/non-positive and in-fit cases. |
| `app/src/efx-paint/document/efxPaintDocument.ts` | `PhotoReferenceTrack.blendMode` | ✓ VERIFIED | L187 field; create defaults L322. |
| `app/src/stores/efxPaintStore.ts` | `setPhotoReferenceBlendMode` | ✓ VERIFIED | L1396-1403; l.1397 fail-closed, L1398-1402 display-pref write. |
| `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` | transform/blendMode exposure, geometry draft, blend commit | ✓ VERIFIED | 266 lines; `geometryDraft`/`previewGeometry`/`commitGeometry`/`commitBlendMode`/setTransform/setBlendMode ports; defaults fail-closed. |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | accordion card, toggles, geometry/blend/opacity controls, compact Paint | ✓ VERIFIED | 529 lines; all sections present and wired. |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | ports, auto-fit, source/paint toggle flows, decode probe imageSize | ✓ VERIFIED | L7976-7995 ports incl. setTransform/setBlendMode; L12818-12890 auto-fit + confirm; L11354-11357 paint tail; L13203-13228 decode probe carries imageSize; L13277/13287 memo. |
| `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` | ghost wrapper mixBlendMode | ✓ VERIFIED | L24 import + L391 style. |
| `app/src/components/physic-paint/physicsPaintStudio.css` | accordion, geometry, blend, compact Paint, orange selected row, green override removed | ✓ VERIFIED | L7730-8032; no `physics-paint-transform-lock-toggle` override. |
| `packages/efx-watercolor/src/payload/photoEvent.ts` | required blendMode on `AquarellePhotoEvent` | ✓ VERIFIED | type L65, guard L113, factory L171-175/193, clone L216. |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL v9 trailing blend byte | ✓ VERIFIED | L164 version 9, L198/216 fail invalid-value, L1003/1030 encode, L1427-1428 decode. |
| `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` | bake blend law | ✓ VERIFIED | L45-64 `blendChannel`, L99-118 / L188-205 presence-mask law, L395 all-normal unchanged path, L404-424 per-entry blend. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `PhysicsPaintStudio.tsx` decode probe | `PhysicsPaintPhotoReferenceDialog.tsx` Geometry fields | `referencePaintDecodeProbe.imageSize` → `referencePaintReferenceImageSize` → memo `referenceImageSize` → `widthValue`/`heightValue` | ✓ WIRED | Studio L13203-13228, L13277, L13287; dialog prop L88/109 consumed L220-231, L373/390. |
| Dialog geometry/blend controls | controller ports | `previewGeometry`/`commitGeometry`/`commitBlendMode` → `ports.setTransform` / `ports.setBlendMode` | ✓ WIRED | Controller L176-213; Studio ports L7987-7988 → `setPhotoReferenceTransform` / `setPhotoReferenceBlendMode`. |
| Studio confirm handler | auto-fit helper → decode → transform | `handleConfirmReferencePicker` → `fitReferenceImageIntoCanvas` → `whenDecodedImage` → `computeReferenceAutoFitScale` → `setPhotoReferenceTransform` | ✓ WIRED | Studio L12859, L12877-12886, L12818-12849; guard on id+revision L12833-12834; sign preserved L12844-12845. |
| Studio paint handler | bake compositor | `recordAquarellePhotoPlacement blendMode` → `AquarellePhotoEvent.blendMode` → AQTL v9 → bake blend law | ✓ WIRED | Studio L11324-11338; recordState L3582-3593; payload L171-175; codec L1030/L1427; bake L45-118/L395-424. |
| Studio ghost | StudioView ghost wrapper | `referenceGhost.blendMode` → `mixBlendMode: TRACK_BLEND_TO_CSS_MIX[...]` | ✓ WIRED | Studio L12064; View L24/391; ghost prop `PhysicsPaintReferenceGhostLayer.tsx` L38; map `blendModeCss.ts`. |
| `physicsPaintStudio.css` | Dialog TSX | accordion / chevron / body / geometry-input / blend-select / paint / ref-select[aria-pressed] classes | ✓ WIRED | All listed classes exist in both CSS (L7733-8032) and TSX (L286-524). |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Dialog Geometry Width/Height | `widthValue` / `heightValue` | `transform.scaleX|scaleY × referenceImageSize` ← decoded `ImageBitmap` via probe signal | Yes | ✓ FLOWING |
| Dialog Blend select / Opacity slider | `blendMode` / `previewOpacityPercent` | `getDocument(layerId).photoReference` via controller | Yes | ✓ FLOWING |
| Ghost wrapper mixBlendMode | `props.referenceGhost.blendMode` | `stackDocument?.photoReference?.blendMode ?? 'normal'` | Yes | ✓ FLOWING |
| Paint button availability | `paintDisabled` | `referencePaintAvailability` resolved from real decode/source state | Yes | ✓ FLOWING |
| Bake compositor | `entry.blendMode` / `presence` | `AquarellePhotoEvent.blendMode` (recorded on paint) + stamp presence mask | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Dialog structure/toggles/accordion/geometry/blend/opacity/Paint | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` | 75 passed | ✓ PASS |
| Auto-fit math + shared blend map | `… vitest run …/physicsPaintReferenceAutoFit.test.ts …/blendModeCss.test.ts` | 7 + 2 passed (3-file batch 84 total) | ✓ PASS |
| Studio pins (ports, memo, auto-fit source, paint tail, decode probe imageSize) | `… vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts` | 522 passed | ✓ PASS |
| Parsers, store photoReference, StudioView, codec photo, schema photo, bake | `… vitest run <6 files>` | 134 passed (6 files) | ✓ PASS |
| Watercolor payload `photoEvent.ts` guards/factory | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/payload/photoEvent.test.ts` | 11 passed | ✓ PASS |
| `physicPaintStore.whenDecodedImage` (LRU, failed, inflight, unknown, reject) | `… vitest run src/stores/physicPaintStore.test.ts` | 152 passed | ✓ PASS |
| Regression: display save token, record state photo event/round-trip, codec v9 pins, snapshot codec | `… vitest run <5 files>` | 146 passed (5 files) | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| none declared | `find scripts -path '*/tests/probe-*.sh'` → empty; PLAN/SUMMARY declare no probes | n/a | n/a |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| vgz-01 | 261218-vgz-PLAN.md | Paint button compact/neutral/orange hover on actions row before Delete; footer button gone | ✓ SATISFIED (visual UAT pending) | Truth 1; dialog tests + CSS rules. |
| vgz-02 | 261218-vgz-PLAN.md | Selected colour reference = bold orange text, no blue fill/dot | ✓ SATISFIED (visual UAT pending) | Truth 2; CSS pressed rule + render tests. |
| vgz-03 | 261218-vgz-PLAN.md | Toggle Lock / Toggle Visible labels + semantics | ✓ SATISFIED (visual UAT pending) | Truth 3; render + controller tests; green override removed. |
| vgz-04 | 261218-vgz-PLAN.md | Source choose enables both toggles; oversized image auto-fits once; handles can enlarge | ? NEEDS HUMAN | Truth 4; pure math + decode-wait tested, orchestration behavior-unverified (UAT-4). |
| vgz-05 | 261218-vgz-PLAN.md | Paint turns both toggles OFF and closes dialog after capsule | ? NEEDS HUMAN | Truth 5; order only source-pinned (UAT-5). |
| vgz-06 | 261218-vgz-PLAN.md | Accordion card: Colour reference / Geometry / Compositing (Opacity) | ✓ SATISFIED (visual UAT pending) | Truth 6; render + controller tests. |
| vgz-07 | 261218-vgz-PLAN.md | Blend mode persisted, previewed, recorded, AQTL v9, validated, baked | ✓ SATISFIED (live preview UAT pending) | Truth 7; store/parser/codec/schema/bake/payload tests pass; live preview/bake look is UAT-8. |

### Anti-Patterns Found

No debt markers (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) in any task-modified file; no stub, orphaned, empty-handler or hardcoded-empty-data pattern on a rendered path; no stale `physics-paint-transform-lock-toggle` CSS override; no footer Paint button remains.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `view/PhysicsPaintPhotoReferenceDialog.test.ts` | vgz-01/02/03/06 | 75 | 0 | No | Behavioral (render vnode + click/keydown) | PASS |
| `view/physicsPaintReferenceAutoFit.test.ts` | vgz-04 | 7 | 0 | No | Value/Behavioral | PASS |
| `PhysicsPaintStudio.test.ts` | vgz-04/05/06 | 522 | 0 | No | Value/source-pin (static) | PASS (static only for Studio orchestration — see behavior_unverified) |
| `blendModeCss.test.ts` | vgz-07 | 2 | 0 | No | Value | PASS |
| `efxPaintStore.photoReference.test.ts` | vgz-07 | 13 | 0 | No | Behavioral (store state) | PASS |
| `efxPaintDocumentParsers.test.ts` | vgz-07 | n/a | 0 | No | Behavioral (parse/throw) | PASS |
| `scriptTimelineCodec.photo.test.ts` | vgz-07 | n/a | 0 | No | Behavioral (round-trip + failures) | PASS |
| `physicsPaintRotoScriptSchema.photo.test.ts` | vgz-07 | n/a | 0 | No | Behavioral | PASS |
| `physicsPaintPhotoPlacementBake.test.ts` | vgz-07 | n/a | 0 | No | Behavioral (pixel output law) | PASS |
| `packages/efx-watercolor/src/payload/photoEvent.test.ts` | vgz-07 | 11 | 0 | No | Behavioral | PASS |
| `physicPaintStore.test.ts` (whenDecodedImage) | vgz-04 | 152 | 0 | No | Behavioral (decode lifecycle) | PASS |
| `view/PhysicsPaintStudioView.test.ts` | vgz-07 | 7 | 0 | No | Source-pin for new ghost blend test | PASS (map behaviorally tested separately) |

**Disabled tests on requirements:** 0
**Circular patterns detected:** 0
**Insufficient assertions:** 0

### Human Verification Required

1. **UAT-1 — Paint button look and row placement**
   **Test:** Open the Photo Reference dialog with a source and look at the actions row.
   **Expected:** One row: blue Import/Replace source, compact neutral Paint with orange hover/focus, then red Remove; no full-width footer Paint.
   **Why human:** Visual appearance is a live check; DOM placement/disabled/title are unit-tested.

2. **UAT-2 — Bold orange selected colour reference**
   **Test:** Open the Colour reference accordion and inspect the selected row.
   **Expected:** Bold orange text, no blue selection fill, no dot marker; click designates; trash deletes.
   **Why human:** Selection styling is visual; CSS + click/delete semantics are tested.

3. **UAT-3 — Toggle labels + pressed states**
   **Test:** Look at the dialog toggle row.
   **Expected:** 'Toggle Lock' and 'Toggle Visible'; pressed = unlocked / visible; generic toggle flavour (no green lock override).
   **Why human:** Visible look is a live check; aria-pressed + tooltips are tested.

4. **UAT-4 — Source choose: toggles ON + auto-fit (behavior-unverified truth 4)**
   **Test:** Confirm a 4K source in a 1K canvas.
   **Expected:** After confirm, both toggles press ON, the image fits inside the canvas once, a stale fit does not override a newer source (id+revision guard), and handles can enlarge it again.
   **Why human:** Auto-fit math and `whenDecodedImage` are unit-tested, but the Studio handler orchestration is only source-pinned; no runtime test exercises the transition/guard.

5. **UAT-5 — Paint: toggles OFF + close (behavior-unverified truth 5)**
   **Test:** Paint the reference and watch the dialog.
   **Expected:** 'Painted to key' capsule appears, then Toggle Lock and Toggle Visible flip OFF and the dialog closes, in that order.
   **Why human:** The ordered tail is only source-index-pinned in tests; the paint handler is not runtime-exercised.

6. **UAT-6 — Accordion card visual**
   **Test:** Expand/collapse the accordion panels.
   **Expected:** One rounded card with Colour reference (only with photo rows), Geometry and Compositing, collapsed by default, rotating chevrons; matches the mockup.
   **Why human:** Visual fidelity / chevron rotation are live checks; structure + labels are tested.

7. **UAT-7 — Geometry numeric edits move the reference**
   **Test:** Edit Width/Height/Rotation values.
   **Expected:** The reference moves on the canvas; width/height disabled until source + decoded size; rotation disabled without a source; scale signs preserved.
   **Why human:** Live canvas interaction is visual; commit math is unit-tested.

8. **UAT-8 — Compositing live preview + baked blend, Opacity in accordion**
   **Test:** Change the Blend mode select, then Paint; inspect the Opacity row.
   **Expected:** Ghost previews the blend live; painted output bakes with that blend; Opacity slider lives under Compositing and is labelled 'Opacity'.
   **Why human:** Live visual preview / baked look are render-path judgment calls; persistence/codec/schema/bake math are unit-tested.

### Gaps Summary

No gaps found: all 7 must-have truths are present and wired, all 12 required artifacts exist and are substantive/wired (5 with behavioral evidence gaps noted below), all 6 key links are connected, and all targeted test suites pass (1049 tests over the run batches; 0 failures). Two truths (source-choose toggle + auto-fit lifecycle; paint-success toggle-off/close lifecycle) assert state transitions / ordering invariants whose Studio orchestration is only covered by static source-pin tests — they are classified ⚠️ PRESENT_BEHAVIOR_UNVERIFIED and routed to human verification rather than counted as verified. The remaining 5 truths are VERIFIED. Per the decision tree, the two behavior-unverified truths plus the live visual UAT rows produce `status: human_needed` (no automated blocker).

Decision coverage: skipped — no CONTEXT.md exists in the task directory.

---

_Verified: 2026-12-18T22:40:56Z_
_Verifier: Claude (gsd-verifier)_
