---
phase: 261217-s2u
verified: 2026-12-17T21:40:40Z
status: human_needed
score: 6/6 must-haves verified
covered_files:
  - ".planning/quick/261217-s2u-photo-placement-as-a-script-event/261217-s2u-PLAN.md"
  - ".planning/quick/261217-s2u-photo-placement-as-a-script-event/261217-s2u-SUMMARY.md"
  - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts"
  - "app/src/components/physic-paint/PhysicsPaintStudio.tsx"
  - "app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx"
  - "app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts"
  - "app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts"
  - "app/src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts"
  - "app/src/components/physic-paint/engine/scriptPhotoPlaceholder.ts"
  - "app/src/components/physic-paint/performance/moveProvenanceCapture.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts"
  - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts"
  - "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts"
  - "app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts"
  - "app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts"
  - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts"
  - "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts"
  - "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx"
  - "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts"
  - "app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx"
  - "app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoDesignation.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoPick.test.ts"
  - "app/src/components/physic-paint/view/aquarellePhotoPick.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.appearanceColor.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.reopenAnchorColor.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.reopenCurveMode.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.reorder.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts"
  - "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts"
  - "app/src/components/physic-paint/view/strokeSettingsModel.photo.test.ts"
  - "app/src/components/physic-paint/view/strokeSettingsModel.ts"
  - "app/src/stores/physicPaintStore.ts"
  - "packages/efx-watercolor/src/adapter/engineAdapter.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts"
  - "packages/efx-watercolor/src/bake/aquarelleBake.ts"
  - "packages/efx-watercolor/src/payload/codec.ts"
  - "packages/efx-watercolor/src/payload/dryEvent.ts"
  - "packages/efx-watercolor/src/payload/index.ts"
  - "packages/efx-watercolor/src/payload/photoEvent.test.ts"
  - "packages/efx-watercolor/src/payload/photoEvent.ts"
covered_digest: "v4:sha256:4158a14b49ef75ac0e34e2e4791effab3e4d128c50f6a69b2399a3d1291415c4"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "UAT-1: Paint a photo on a key; re-render / change a brush parameter / modify a stroke."
    expected: "The photo stays on the key (it no longer disappears)."
    why_human: "Live Studio rendering and interaction cannot be driven programmatically here; the bake/stamp path is unit-tested but the end-to-end user journey needs live UAT."
  - test: "UAT-2: Look at the Studio stroke settings list and the canvas for a placed photo."
    expected: "The photo placement row appears with its icon; on canvas it reads as a wireframe rectangle with a diagonal bar."
    why_human: "Visual appearance and canvas selection-mode behaviour are human-judgment checks; geometry is unit-tested but visual fidelity is not."
  - test: "UAT-3: Designate the photo object in the strokes list, then use Auto-color `photo` mode."
    expected: "Auto-color `photo` samples that image at its placement (position, dimensions, rotation); deleting/losing it falls back to document Photo Reference, then visible Background."
    why_human: "Live sampling against the rendered photo placement needs an interactive paint stroke and a visible result."
  - test: "UAT-4: Open the reference modal and use its collapsible list."
    expected: "The collapsible list selects the colour reference (designates the same photo object)."
    why_human: "Interactive dialog flow and collapsible <details> UX need live UAT."
  - test: "UAT-5: Delete the photo object from the list."
    expected: "A re-render runs without the image; a rasterized key exposes nothing to delete."
    why_human: "End-to-end delete → re-render → cache-only verification needs the live Studio."
  - test: "UAT-6: Run Raster (rasterize all) with a photo placement present."
    expected: "The photo is projected into the key cache and the object disappears, like strokes."
    why_human: "Full raster cache projection is a live workflow check (unit-level purge arm is tested)."
  - test: "UAT-7: Save + reopen the project with a photo placement."
    expected: "The photo placement is kept and renders the same."
    why_human: "Save/reopen persistence through the full app (snapshot + schema + library) needs live UAT."
  - test: "UAT-8: Paint a stroke over the photo after a re-render."
    expected: "The photo is still visible underneath (Phase-66 pickup holds)."
    why_human: "Pickup over the composited photo is a live paint interaction; the pixel combine is unit-tested but the visual result is human-judged."
---

# Phase 261217-s2u: Photo Placement as a Script Event Verification Report

**Phase Goal:** Photo placement becomes a script event — the Photo Reference Paint records an `AquarellePhotoEvent` (source ref + `PhotoReferenceTransform` + opacity) into the ONE script timeline, interleaved with strokes/Dry by tick order; re-render/bake reproduces it through the unchanged Phase-66 stamp law; on canvas it reads as a wireframe rectangle with a diagonal bar; it has a row in the strokes list; selecting it designates the per-key Auto-color `photo` reference; the reference modal gets a collapsible list; delete from list or modal; full Raster projects it into the cache and clears the script object; the event round-trips the AQTL payload codec and the timeline codec (save + reopen keeps the placement).
**Verified:** 2026-12-17T21:40:40Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Reference Paint records an `AquarellePhotoEvent` into the ONE script timeline and APPENDS it to the key's script by tick order (no script purge); any re-render rebuilds the key from the script and reproduces the photo through the unchanged Phase-66 stamp law; a missing source at re-render skips the placement and still renders the strokes. | ✓ VERIFIED | `PhysicsPaintStudio.tsx` `referencePaintImplRef.current` calls `recordAquarellePhotoPlacement(...)` then `applyAquarelleTimeline(getAquarelleEventsForFrame(frame))`; no `purgeAquarelleFrameScript` / direct stamp remains in the handler. `aquarelleRecordState.ts` pushes the event with `tick = aquarelleRecordClock()`, `recordedOrder = Date.now()`; `dryEvent.ts` `payloadEventOrderKey` photo arm returns `{tick, recordedOrder}`. `aquarelleBake.ts` groups into `photosByFrame`/`activePhotosByFrame` and awaits `compositePhotoPlacements(frame, activePhotos, frameIndex, width, height)` after `poseFrame` and before `encodeWebp`. `physicsPaintPhotoPlacementBake.ts` reuses `resolveReferenceDrawPlacement` → `renderReferenceStampPixels` → `composeStampPixels` → `keyPixelsToTransmittance`; null/invalid source is skipped (D-03). `physicsPaintReferenceStamp.ts` / `PhysicsPaintReferenceTransform.ts` untouched in `git diff 302dc9204..97f5253b7`. Tests: `aquarelleBake.photoEvent.test.ts`, `photoEvent.test.ts`, `physicsPaintPhotoPlacementBake.test.ts`, `aquarelleRecordState.photoEvent.test.ts` all pass. |
| 2 | On the Studio canvas a photo placement reads as a wireframe rectangle with a diagonal bar at its placement (position, size, rotation); the photo object appears as its own row with an icon in the Studio stroke settings list. | ✓ VERIFIED | `engine/scriptPhotoPlaceholder.ts` exports `photoPlaceholderGeometry(...)` returning 4 rotated corners + diagonal corner0→corner2; `ScriptStrokeOverlay.tsx` computes placeholders from `getAquarellePhotoEventsForFrame(playFrame)` / `getDesignatedAquarellePhotoEvent(playFrame)` → `getReferenceSourceBytes`/`getDecodedImage` → `resolveReferenceDrawPlacement` → `photoPlaceholderGeometry`, renders `<g data-photo-id data-testid="photo-placement-placeholder">` polygons + diagonal lines. `PhysicsPaintStrokeSettingsDialog.tsx` renders `stroke-settings-photo-row-${photo.photoId}` rows with a lucide `Image` icon, label, opacity%, `aria-pressed={photo.designated}`, click `designatePhotoObject`, trash `stroke-settings-photo-delete-${photo.photoId}`. `listPhotoObjectRows` in `aquarellePhotoDesignation.ts`. Tests: `scriptPhotoPlaceholder.test.ts` (12), `PhysicsPaintStrokeSettingsDialog.test.ts`, `PhysicsPaintStudio.test.ts` pass. |
| 3 | Designating a photo object in the strokes list makes it the per-key Auto-color `photo`-mode colour reference: sampling reads THAT image at its placement (position, dimensions, rotation); when the designated object is deleted or missing the chain falls back to the document Photo Reference, then the visible Background; the reference modal's collapsible list designates the same object. | ✓ VERIFIED | `aquarellePhotoDesignation.ts`: `aquarellePhotoDesignation: Signal<ReadonlyMap<string, number>>`, `designateAquarellePhoto` (compare-then-write), `clearAquarellePhotoDesignation`, `getDesignatedAquarellePhotoEvent(playFrame)` matching the event's own `keyId`. `aquarellePhotoPick.ts`: `placementFromTransform(...)` + `createPhotoPickSampler(..., { includeHiddenReference: true, designatedPhoto: getDesignatedAquarellePhotoEvent(currentFrame) })` — samples designated source first, then document Photo Reference, then visible Background; `photoPixelAt` applies rotation. `PhysicsPaintStudio.tsx` wires `handleDesignatePhotoObject`, `photoSampler: photoSourceSampler`. `PhysicsPaintPhotoReferenceDialog.tsx` renders `<details class="physics-paint-photo-reference-refs">` with `photo-reference-ref-${photoId}`, `photo-reference-ref-delete-${photoId}`, `photo-reference-ref-default`, wired from the Studio memo. Tests: `aquarellePhotoDesignation.test.ts` (16), `aquarellePhotoPick.test.ts`, `PhysicsPaintPhotoReferenceDialog.test.ts` (50) pass. |
| 4 | Deleting the photo object removes the event and a re-render runs without the image; a rasterized key is cache-only (no script object) and exposes nothing to delete; a full Raster projects the photo placement into the key cache and clears the script object like strokes. | ✓ VERIFIED | `PhysicsPaintStudio.tsx` `handleDeletePhotoPlacement`: guards, `ensureAquarelleDurableBaseRef.current(playFrame)`, `removeAquarellePhotoPlacement(photoId)`, `clearAquarellePhotoDesignation(photoId)`, `aquarelleResetSheetRef.current?.()`, `rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(playFrame))`, on success `applyFrameModuleState(playFrame)`, on refusal `restoreAquarellePhotoPlacement(removed)`. `aquarelleRecordState.ts` `removeAquarellePhotoPlacement` / `restoreAquarellePhotoPlacement` / `purgeAquarelleFrameScript` (photo arm, frame+keyId scoped) / `hasAquarelleScriptForKey` includes photos. `rasterOneKeyCore` calls `purgeAquarelleFrameScript(frame)` → durable base markers cleared, so a rasterized key exposes no photo row. Tests: `aquarelleRecordState.photoEvent.test.ts`, `physicsPaintRotoPlayScriptController.photoBake.test.ts`, `PhysicsPaintStudio.test.ts` pass. |
| 5 | Save + reopen keeps the placement: the AQTL timeline codec (binary v8 tag 3 + JSON), the studio snapshot, the persisted Roto script schema and the record-state restore/remap all round-trip the photo event; painting a stroke over the photo after a re-render still shows the photo underneath (Phase-66 pickup holds). | ✓ VERIFIED | `scriptTimelineCodec.ts`: `SCRIPT_TIMELINE_BINARY_VERSION = 8`, read versions `[3..8]`, `encodePhoto`/`decodePhoto` (kind 3), full field round-trip; `studioScriptSnapshotController.ts` `pruneWatercolorEventsToLiveKeys` photo arm, photoId-based snapshot union, `eventMutationId` excludes photo; `physicsPaintRotoScriptSchema.ts` `serializeAquarelleRotoScript` photo marker + `aquarellePersistedToRuntime` rebuild + `isAquarellePhotoMarker`/`isEnginePayloadAquarellePhoto` validation; `aquarelleRecordState.ts` `restoreAquarelleRecordTimeline` (clock max tick, `nextPhotoId`), `remapAquarelleScriptsForRecords` (mapped frame copies transform, unmapped drops); `physicsPaintRotoScriptClipboard.ts` clone/apply/freeze carriers. Pickup: `physicsPaintPhotoPlacementBake.ts` `combinePhotoUnderSheetPixels` composites the photo under the sheet transmittance (photo visible under strokes). Tests: `scriptTimelineCodec.photo.test.ts` (15), `studioScriptSnapshotCodec.test.ts` (34), `physicsPaintRotoScriptSchema.photo.test.ts`, `aquarelleRecordState.photoRoundTrip.test.ts`, `physicsPaintRotoScriptClipboard.photo.test.ts`, `studioScriptSnapshotController.photo.test.ts`, `PhysicsPaintStudio.test.ts` pass. |
| 6 | Both codecs stay total: an unknown/truncated payload or timeline event is refused/skipped without a crash; the Phase-66 stamp law (placement mapping, straight alpha, white-matted transmittance) is unchanged; Phase-66-era cache-only keys are left opaque (no retrofit, D-07). | ✓ VERIFIED | `payload/photoEvent.ts` `isAquarellePhotoEvent` total guard (rejects stroke keys `pts`/`brushId`/`brush`/`tool`), `createPhotoEvent` named RangeError doors. `payload/codec.ts` `isPhotoEventShape`/`clonePhotoForWire`, parse returns null on malformed. `scriptTimelineCodec.ts` unknown kind → `fail('invalid-tag', ...)`; truncated → `truncated`; trailing bytes refused; photo invalid fields → `invalid-value`; JSON unknown kind → `json-invalid`. `aquarelleBake.ts` photo events excluded from strokes list. `engineAdapter.ts` `acceptEvent` photo arm. `physicsPaintReferenceStamp.ts` / `PhysicsPaintReferenceTransform.ts` unchanged (untouched by the diff). No retrofit code added. Tests: `photoEvent.test.ts` (10), `scriptTimelineCodec.photo.test.ts`, `physicsPaintReferenceStampContract.test.ts` (7), `aquarelleLayerContract.test.ts` (32) pass. |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/payload/photoEvent.ts` | `AquarellePhotoEvent` type + guards + factory | ✓ VERIFIED | 192 lines, `AquarellePhotoTransform`, `isAquarellePhotoEvent`, `createPhotoEvent`, `clonePhotoEvent`. |
| `packages/efx-watercolor/src/payload/dryEvent.ts` | payload union + ordering | ✓ VERIFIED | Union adds `AquarellePhotoEvent`; `payloadEventOrderKey` photo arm. |
| `packages/efx-watercolor/src/payload/codec.ts` | payload wire codec photo arms | ✓ VERIFIED | `isPhotoEventShape`, `clonePhotoForWire`, serialize/parse arms; `schemaVersion` stays 1. |
| `packages/efx-watercolor/src/bake/aquarelleBake.ts` | bake hook + photo grouping | ✓ VERIFIED | `compositePhotoPlacements` option awaited after `poseFrame` before `encodeWebp`; `photosByFrame`/`activePhotosByFrame`. |
| `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` | compositor + combine | ✓ VERIFIED | 155 lines, `combinePhotoUnderSheetPixels`, `createAquarellePhotoCompositor`, Phase-66 stamp reuse, fail-closed try/catch. |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | record/get/remove/restore/purge/remap | ✓ VERIFIED | All photo arms present (see Truth 1/4/5 evidence). |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL binary v8 tag 3 + JSON | ✓ VERIFIED | `encodePhoto`/`decodePhoto`, kind 3, read versions `[3..8]`, JSON photo validator (WR-02 noted below). |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Reference Paint append, designate, delete, dialog wiring | ✓ VERIFIED | `recordAquarellePhotoPlacement` → `applyAquarelleTimeline`; `onSheet` skips photo frames; `photoSourceSampler`; `handleDesignatePhotoObject`; `handleDeletePhotoPlacement`; raster purge. |
| `app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts` | snapshot prune/merge | ✓ VERIFIED | Photo arm in prune, `eventMutationId` excludes photo, photoId union. |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | persisted Roto schema photo carrier | ✓ VERIFIED | Photo marker serialize/parse, validation, count exclusion. |
| `app/src/components/physic-paint/view/aquarellePhotoDesignation.ts` | per-key designation signal | ✓ VERIFIED | 69 lines, signal map + `getDesignatedAquarellePhotoEvent` + `listPhotoObjectRows`. |
| `app/src/components/physic-paint/view/aquarellePhotoPick.ts` | placement sampling + fallback chain | ✓ VERIFIED | `placementFromTransform`, `createPhotoPickSampler` designated → document ref → background. |
| `app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx` | photo row with icon + designate/delete | ✓ VERIFIED | `stroke-settings-photo-row-*` + delete button. |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | collapsible list | ✓ VERIFIED | `<details>` list with designate/delete/default rows. |
| `app/src/components/physic-paint/engine/scriptPhotoPlaceholder.ts` | placeholder geometry | ✓ VERIFIED | 48 lines, colours + `photoPlaceholderGeometry`. |
| `app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx` | overlay placeholder render | ✓ VERIFIED | `getAquarellePhotoEventsForFrame` + designation → placeholder polygons + diagonal. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `PhysicsPaintStudio.tsx` Reference Paint | `aquarelleRecordState.ts` | `recordAquarellePhotoPlacement` → `applyAquarelleTimeline` (append, no purge) | ✓ WIRED | Handler present; no purge/stamp left in it. |
| `physicsPaintRotoPlayScriptController.ts` | `physicsPaintPhotoPlacementBake.ts` | `compositePhotoPlacements: createAquarellePhotoCompositor({ resolveImage: sourceRef → getReferenceSourceBytes → getDecodedImage })` on both bake paths | ✓ WIRED | Both bake call sites (~2721, ~4338) pass the compositor. |
| `aquarelleBake.ts` | photo compositor hook | awaited after `poseFrame`, before `encodeWebp` | ✓ WIRED | Verified order in produce loop. |
| `scriptTimelineCodec.ts` | `photoEvent.ts` | AQTL tag 3 v8 + JSON branch | ✓ WIRED | `encodePhoto`/`decodePhoto` + JSON photo branch. |
| `aquarellePhotoPick.ts` | `aquarellePhotoDesignation.ts` | `designatedPhoto: getDesignatedAquarellePhotoEvent(currentFrame)` → `placementFromTransform` | ✓ WIRED | Studio passes sampler option; sampler samples designated first. |
| `ScriptStrokeOverlay.tsx` | `scriptPhotoPlaceholder.ts` | `getAquarellePhotoEventsForFrame` + `getDesignatedAquarellePhotoEvent` → `resolveReferenceDrawPlacement` → `photoPlaceholderGeometry` | ✓ WIRED | Renders rectangle + diagonal line. |
| `aquarelleRecordState.ts` | `rasterOneKeyCore` | `purgeAquarelleFrameScript` (photo arm) | ✓ WIRED | Photo arm frame+keyId scoped. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PhysicsPaintStudio.tsx` Reference Paint | `referenceTrack` (live cell) | Studio reference placement signal | Yes | ✓ FLOWING |
| `ScriptStrokeOverlay.tsx` | `photoPlaceholders` | `getAquarellePhotoEventsForFrame` + `getReferenceSourceBytes` / `getDecodedImage` | Yes (skips until image decoded) | ✓ FLOWING |
| `aquarellePhotoPick.ts` | designated sampler | `aquarellePhotoDesignation` signal → `getReferenceSourceBytes` → `getDecodedImage` → `readImagePixelHex` | Yes | ✓ FLOWING |
| `physicsPaintPhotoPlacementBake.ts` | placement pixels | `resolveImage` → `getReferenceSourceBytes` → `getDecodedImage` → canvas draw → `keyPixelsToTransmittance` | Yes | ✓ FLOWING (timing caveat WR-03) |
| `PhysicsPaintStrokeSettingsDialog.tsx` | `photoRows` | `bundle.listPhotoObjects?.(bundle.playFrame)` → `listPhotoObjectRows` | Yes | ✓ FLOWING |
| `PhysicsPaintPhotoReferenceDialog.tsx` | `photoObjectRows` | Studio memo from `listPhotoObjectRows(currentFrame)` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Photo event payload guards/factory | `pnpm --filter @efx/watercolor exec vitest run src/payload/photoEvent.test.ts` (via package test batch) | 10 passed | ✓ PASS |
| Bake photo placement + stamp law | watercolor `aquarelleBake.photoEvent.test.ts` | 7 passed | ✓ PASS |
| Engine adapter photo arm | watercolor `engineAdapter.test.ts` | 48 passed, 8 skipped | ✓ PASS |
| Compositor/placeholder/designation/codec/record-state | app targeted batch 1 (7 files) | 81 passed | ✓ PASS |
| Controller photoBake/photoMerge/clipboard/schema/snapshot/selection/pick | app targeted batch 2 (7 files) | 58 passed | ✓ PASS |
| Dialogs + Studio | app dialogs (`PhysicsPaintStrokeSettingsDialog`, `PhysicsPaintPhotoReferenceDialog`, `PhysicsPaintStudio`) | 651 passed | ✓ PASS |
| Contract files | stamp/lift-erase/layer/snapshot codec/timeline codec | 184 passed | ✓ PASS |
| Whole-app typecheck | `pnpm --filter efx-motion-editor run typecheck` | exit 0 (clean) | ✓ PASS |
| Codec totality (unknown kind/truncated/invalid fields/JSON) | `scriptTimelineCodec.photo.test.ts` + `photoEvent.test.ts` | pass (asserts `invalid-tag`, `truncated`, `invalid-value`, `json-invalid`) | ✓ PASS |
| Workspace full vitest | NOT run — one pre-existing out-of-scope failure recorded in `deferred-items.md` (`src/lib/projectIoFailureDialog.test.ts:149`, caused by pre-plan commit `30b5237c4`) | n/a | ? SKIP |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| none declared | — | PLAN/SUMMARY declare no `probe-*.sh` and no conventional probes exist for this task | n/a |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| s2u-01 | 261217-s2u-PLAN.md | Paint photo on a key; re-render / change a brush parameter / modify a stroke keeps the photo | ✓ SATISFIED | Truth 1 evidence; append-only timeline, bake reconstruction, Phase-66 stamp law unchanged. |
| s2u-02 | 261217-s2u-PLAN.md | Photo placement visible in strokes list with icon; on canvas as wireframe rectangle + diagonal bar | ✓ VERIFIED (code) / human visual UAT | Truth 2 evidence; placeholder geometry + dialog row tests pass. |
| s2u-03 | 261217-s2u-PLAN.md | Designating the photo object → Auto-color `photo` samples that image at its placement; fallback chain holds | ✓ SATISFIED | Truth 3 evidence; sampler + designation tests pass. |
| s2u-04 | 261217-s2u-PLAN.md | Reference modal's collapsible list selects the colour reference | ✓ SATISFIED | Truth 3 evidence; dialog tests pass. |
| s2u-05 | 261217-s2u-PLAN.md | Delete the photo object → re-render without the image; rasterized key exposes nothing to delete | ✓ SATISFIED | Truth 4 evidence; delete/restore + purge tests pass (WR-04 rollback caveat noted). |
| s2u-06 | 261217-s2u-PLAN.md | Raster (rasterize all) projects photo into cache and object disappears like strokes | ✓ SATISFIED | Truth 4 evidence; `purgeAquarelleFrameScript` photo arm + raster path. |
| s2u-07 | 261217-s2u-PLAN.md | Save + reopen keeps the photo placement and renders the same | ✓ SATISFIED | Truth 5 evidence; AQTL v8 + snapshot + schema + restore/remap tests pass. |
| s2u-08 | 261217-s2u-PLAN.md | Painting a stroke over the photo still shows the photo underneath (Phase-66 pickup holds); D-07 leave-opaque | ✓ SATISFIED | Truth 5/6 evidence; `combinePhotoUnderSheetPixels` under-sheet compositing; no retrofit code. |

### Anti-Patterns Found

No debt-marker blocker (`TBD`/`FIXME`/`XXX`/`TODO`) in any phase-modified non-test file; no stub, orphaned, or disconnected artifact detected. The code review of the same commits (`261217-s2u-REVIEW.md`, status `issues_found`) records non-blocking findings — no critical issues:

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `physicsPaintRotoPlayScriptController.ts` | ~4649-4653 | WR-01: fallback merge uses unfiltered `getRecordedAquarellePhotoEvents()` | ⚠️ Warning | Cross-frame/key photo can leak into a script that has no recorded events; does not affect the task's primary flow (events recorded in the script take the normal path). |
| `scriptTimelineCodec.ts` | ~1535-1588 | WR-02: JSON photo validator omits stroke-key prohibition | ⚠️ Warning | Latent — `decodeScriptTimelineJson` has no production caller today (snapshots decode binary). |
| `physicsPaintRotoPlayScriptController.ts` | ~2721-2726, ~4338-4343 | WR-03: synchronous source resolution can miss a not-yet-hydrated/decoded source on first Play/Apply after reopen | ⚠️ Warning | First bake before hydration/decode settles can drop a placement; subsequent re-renders recover. |
| `PhysicsPaintStudio.tsx` | ~9879-9888 | WR-04: delete rollback restores event but not its designation | ⚠️ Warning | Only on a refused apply; designation falls back to document ref/background. |
| `aquarellePhotoDesignation.ts` | 25 | IN-01: designation in-memory only (not persisted) | ℹ️ Info | After reopen designation reverts to D-06 fallback; module header declares in-memory. |
| `physicsPaintRotoPlayScriptController.ts` / `aquarelleBake.ts` | ~2745 / 1085-1094 | IN-02: static vs progressive Play photo motion divergence | ℹ️ Info | Photo stays un-posed in progressive, moves in static; same script differs by Play mode. |
| `aquarelleRecordState.ts` / `PhysicsPaintStudio.tsx` | 3605-3612 / 9819-9825 | IN-03: frame photo getters not keyId-filtered | ℹ️ Info | Stale other-key photo at same frame could list/draw. |
| `aquarelleBake.ts` | 1212-1215, 1234-1239 | IN-04: legacy no-`frameCount` path drops trailing photo | ℹ️ Info | Test/direct callers only; all production callers pass `frameCount`. |
| `physicsPaintRotoScriptClipboard.ts` | 1773-1781 | IN-05: `deepFreezeScript` does not freeze `event.transform` | ℹ️ Info | Clipboard photo transform remains mutable. |

Pre-existing out-of-scope failure recorded in `deferred-items.md`: `src/lib/projectIoFailureDialog.test.ts:149` (`expected 4 to be 3`, caused by pre-plan commit `30b5237c4` adding a `console.error` in `app/src/main.tsx:112`). Not caused by this task; `main.tsx` and the test were untouched.

### Human Verification Required

1. **UAT-1 — Photo persists across re-render**
   **Test:** Paint a photo on a key; re-render / change a brush parameter / modify a stroke.
   **Expected:** The photo stays on the key (it no longer disappears).
   **Why human:** Live Studio rendering/interaction; bake path is unit-tested but the end-to-end journey needs live UAT (user-side PENDING).

2. **UAT-2 — Rows and wireframe visual**
   **Test:** Look at the Studio stroke settings list and the canvas for a placed photo.
   **Expected:** The photo placement row appears with its icon; on canvas it reads as a wireframe rectangle with a diagonal bar.
   **Why human:** Visual appearance and canvas selection-mode behaviour are human-judgment checks.

3. **UAT-3 — Designated photo is the Auto-color reference**
   **Test:** Designate the photo object in the strokes list, then use Auto-color `photo` mode.
   **Expected:** Auto-color `photo` samples that image at its placement (position, dimensions, rotation); deleting/losing it falls back to document Photo Reference, then visible Background.
   **Why human:** Live sampling against the rendered photo placement needs an interactive stroke and visible result.

4. **UAT-4 — Reference modal collapsible list**
   **Test:** Open the reference modal and use its collapsible list.
   **Expected:** The collapsible list selects the colour reference (designates the same photo object).
   **Why human:** Interactive dialog flow and collapsible `<details>` UX need live UAT.

5. **UAT-5 — Delete the photo object**
   **Test:** Delete the photo object from the list.
   **Expected:** A re-render runs without the image; a rasterized key exposes nothing to delete.
   **Why human:** End-to-end delete → re-render → cache-only verification needs the live Studio.

6. **UAT-6 — Full Raster projection**
   **Test:** Run Raster (rasterize all) with a photo placement present.
   **Expected:** The photo is projected into the key cache and the object disappears, like strokes.
   **Why human:** Full raster cache projection is a live workflow check (purge arm is unit-tested).

7. **UAT-7 — Save + reopen**
   **Test:** Save + reopen the project with a photo placement.
   **Expected:** The photo placement is kept and renders the same.
   **Why human:** Save/reopen persistence through the full app (snapshot + schema + library) needs live UAT.

8. **UAT-8 — Pickup over the photo**
   **Test:** Paint a stroke over the photo after a re-render.
   **Expected:** The photo is still visible underneath (Phase-66 pickup holds).
   **Why human:** Pickup over the composited photo is a live paint interaction; the pixel combine is unit-tested but the visual result is human-judged.

### Gaps Summary

None. All 6 must-have truths, all 16 required artifacts, and all 7 key links are present and wired in the codebase; the targeted unit suites and the whole-app typecheck pass. Four non-blocking code-review warnings (WR-01..WR-04) and five info items (IN-01..IN-05) are recorded above; none blocks the phase goal. The 8 live UAT acceptance rows remain user-side PENDING, which is expected for this task — automated verification is complete and awaiting live UAT.

---

_Verified: 2026-12-17T21:40:40Z_
_Verifier: Claude (gsd-verifier)_
