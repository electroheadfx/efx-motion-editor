---
phase: 261217-s2u
reviewed: 2026-12-17T21:36:48Z
depth: quick
files_reviewed: 61
files_reviewed_list:
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/engine/aquarelleLayerContract.test.ts
  - app/src/components/physic-paint/engine/aquarelleTextureParity.test.ts
  - app/src/components/physic-paint/engine/scriptPhotoPlaceholder.test.ts
  - app/src/components/physic-paint/engine/scriptPhotoPlaceholder.ts
  - app/src/components/physic-paint/performance/moveProvenanceCapture.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
  - app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts
  - app/src/components/physic-paint/roto/physicsPaintReferenceStampContract.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptLibrary.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts
  - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintStrokeSettingsDialog.tsx
  - app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts
  - app/src/components/physic-paint/view/aquarellePhotoDesignation.ts
  - app/src/components/physic-paint/view/aquarellePhotoPick.test.ts
  - app/src/components/physic-paint/view/aquarellePhotoPick.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.appearanceColor.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.reopenAnchorColor.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.reopenCurveMode.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.reopenTexture.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.reorder.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.visibility.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.clone.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.photo.test.ts
  - app/src/components/physic-paint/view/strokeSettingsModel.ts
  - app/src/stores/physicPaintStore.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.ts
  - packages/efx-watercolor/src/payload/codec.ts
  - packages/efx-watercolor/src/payload/dryEvent.ts
  - packages/efx-watercolor/src/payload/index.ts
  - packages/efx-watercolor/src/payload/photoEvent.test.ts
  - packages/efx-watercolor/src/payload/photoEvent.ts
findings:
  critical: 0
  warning: 4
  info: 5
  total: 9
status: issues_found
---

# Phase 261217-s2u: Code Review Report

**Reviewed:** 2026-12-17T21:36:48Z
**Depth:** quick (adversarial, production files traced)
**Files Reviewed:** 61
**Status:** issues_found

## Summary

Reviewed the photo-placement-as-a-script-event changes (commits `9b726c806`, `f6c6abf02`, `97f5253b7` over base `302dc9204`). The main guardrails hold: the AQTL binary codec stays total (v8, tag 3, unknown tags still fail `invalid-tag`), the photo payload round-trips through payload codec / AQTL / schema / snapshot / clipboard / library carriers, the Phase-66 stamp law (`resolveReferenceDrawPlacement`, `renderReferenceStampPixels`, `composeStampPixels`, `keyPixelsToTransmittance`) is reused unchanged, the compositor is fail-closed (missing/invalid source skips the placement, any throw returns the input frame), designation falls back designated → document Photo Reference → visible Background, the new code is signals-only with no render-body signal writes, and raster purges photo events through the existing `purgeAquarelleFrameScript`. No critical issues (no security, data-loss, or crash bugs reachable in normal use) were found.

Four Warnings remain: a cross-frame photo leak in the fallback event merge, a JSON-codec validation gap on photo events, a decode/hydration race that can silently bake the first frame without its photo, and a delete-rollback path that loses the photo designation. Five Info items cover the in-memory-only designation, static-vs-progressive motion divergence for the photo, key-unaware frame getters, the legacy bake path dropping trailing placements, and an unfrozen photo transform in the clipboard.

## Warnings

### WR-01: Fallback event merge injects every recorded photo placement into the script

**File:** `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts:4649-4653` (via `app/src/components/physic-paint/view/aquarelleRecordState.ts:3598-3602`)
**Issue:** In `aquarelleEventsFromScript`, the fallback branch (script has no non-empty `script.aquarelleEvents`) merges `getRecordedAquarellePhotoEvents()`, which returns *all* photo events in the module payload timeline — unfiltered by `playFrame` or `keyId`. The bake places photos relative to the next stroke turn in the merged event order (`packages/efx-watercolor/src/bake/aquarelleBake.ts:796-827`), not by the event's `playFrame`, so a photo placed on another frame/key earlier in the session is stamped into this script's bake (trailing photos land on the last frame). The same all-frames shape pre-exists for `getRecordedAquarelleDryEvents()`; the photo stream extends the leak to frame/key-owned events.
**Fix:** filter the photo stream to the script being baked (match its frame/key, or skip photos entirely when the script cannot identify its own placements) before the merge:
```ts
return mergeAquarelleEventsByRecordedOrder(
  events,
  getRecordedAquarelleDryEvents(),
  getRecordedAquarellePhotoEvents().filter((event) => event.keyId === script.keyId /* or frame match */),
);
```

### WR-02: JSON photo validator accepts stroke-family keys that the guard rejects

**File:** `app/src/components/physic-paint/performance/scriptTimelineCodec.ts:1535-1588` (return at `1687-1688`)
**Issue:** `validateJsonEvent`'s `kind === 'photo'` branch validates every photo field but omits the D-16 prohibition enforced by `isAquarellePhotoEvent` (`packages/efx-watercolor/src/payload/photoEvent.ts:95-98`): a photo object carrying `pts`, `brushId`, `brush`, or `tool` passes `decodeScriptTimelineJson` and is returned raw as `AquarellePayloadEvent[]`. Downstream discriminators (`isAquarellePhotoEvent`, `isAquarelleDryEvent`) reject it, so the bake/apply cast it to a stroke and read `event.pts` / `event.engine` (e.g., `aquarelleBake.ts:573` sends it into the stroke path). Reachability: today `decodeScriptTimelineJson` has no production caller (snapshots decode binary only — `studioScriptSnapshotCodec.ts:622`), so this is a latent contract gap in the exported "JSON baseline" codec, not a live crash.
**Fix:** reject the stroke fields in the photo branch:
```ts
if ('pts' in event || 'brushId' in event || 'brush' in event || 'tool' in event) {
  fail('json-invalid', 'photo event must not carry stroke fields');
}
```

### WR-03: First Play/Apply after reopen (or before source decode) silently bakes the photo-less frame

**File:** `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts:2721-2726`, `4338-4343` (compositor resolve at `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts:110-111, 124`)
**Issue:** The compositor's `resolveImage` is synchronous and treats a null as "missing source, skip". `physicPaintStore.getReferenceSourceBytes` is a plain Map lookup (`app/src/stores/physicPaintStore.ts:4213-4215`) that is null until the async `hydrateReferenceSourceImagesFromLibrary` finishes (`efxPaintStore.ts:2258`, `usePhysicsPaintLaunchIntegration.ts:255`), and `getDecodedImage` returns null while its async decode is pending (`physicPaintStore.ts:4227-4229`). A Play/Apply started before hydration + decode settles drops the placement for that frame; the async decode's `physicPaintVersion` bump repaints the ghost/overlay but does not retry or invalidate the finished bake, so a single-frame static/Apply bake (`frameCount: 1`) can commit a photo-less frame with no visible error.
**Fix:** resolve all placement sources (await hydration bytes + decode) before `bake.bake(events)` begins, or let the compositor await a decode promise / retry once after the decode settles instead of conflating "pending" with "missing".

### WR-04: Delete rollback restores the photo event but not its designation

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:9879-9888`
**Issue:** `handleDeletePhotoPlacement` clears the designation with `clearAquarellePhotoDesignation(photoId)` (line 9879) before `applyAquarelleTimeline`. When the apply refuses, line 9888 restores the event with `restoreAquarellePhotoPlacement(removed)` but the designation is gone, so Auto-color `photo` silently falls back to the document Photo Reference / Background even though the placement is back. The boolean return of `restoreAquarellePhotoPlacement` is also ignored.
**Fix:** capture whether the photo was designated before clearing and restore it on failure (and check the restore result):
```ts
const wasDesignated = getDesignatedAquarellePhotoEvent(playFrame)?.photoId === photoId;
...
if (!ok) {
  const restored = restoreAquarellePhotoPlacement(removed);
  if (restored && wasDesignated) designateAquarellePhoto(removed.event.keyId, photoId);
  ...
}
```

## Info

### IN-01: Photo designation is in-memory only and lost on save/reopen

**File:** `app/src/components/physic-paint/view/aquarellePhotoDesignation.ts:25`
**Issue:** `aquarellePhotoDesignation` is a module-level signal Map that no snapshot, schema, clipboard, or library carrier persists. After reopen/restore a previously designated photo reverts to the D-06 fallback (document Photo Reference, then Background). The module header declares it in-memory only; if that is the D-05 intent it is a documented UX limit, otherwise it is a missing carrier.
**Fix:** persist the designation with the script (e.g., a `designated` flag on the photo event or a key→photoId map in the snapshot/schema), or document the fallback after reopen.

### IN-02: Static and progressive Play apply motion to the photo differently

**File:** `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts:2745`, `2808-2811`; `packages/efx-watercolor/src/bake/aquarelleBake.ts:1085-1094`
**Issue:** In progressive mode the bake runs `poseFrame(captured, frameIndex)` (line 1086) and only then calls the photo compositor (line 1093), so the photo stays un-posed while the paint deforms. In static mode the single composited frame (photo included, `frameCount: 1`) is then passed through `drawAquarelleSheetDeform` / `applyAquarelleSheetRigidWiggle` (lines 2808, 2811), so the photo moves with the paint. Same script produces different photo motion by Play mode.
**Fix:** pick one law: either composite the photo after posing in static too (bake frame → pose → composite) or composite before `poseFrame` in progressive.

### IN-03: Frame-scoped photo getters do not filter by `keyId`

**File:** `app/src/components/physic-paint/view/aquarelleRecordState.ts:3605-3612`; `app/src/components/physic-paint/PhysicsPaintStudio.tsx:9819-9825`
**Issue:** `getAquarellePhotoEventsForFrame` filters by `playFrame` only, whereas `hasAquarelleScriptForKey`, `purgeAquarelleFrameScript`, and the snapshot prune are key-scoped. `listPhotoObjectRows`, the wireframe overlay, delete (`.find` by photoId on the frame) and `handleDesignatePhotoObject` (which takes `events[0]?.keyId`) therefore operate across keys at the frame; a stale photo from another key would list, draw, and bind the designation to the first event's key.
**Fix:** add an optional `keyId` filter to `getAquarellePhotoEventsForFrame` (or a key-scoped sibling) and use the matched event's `keyId` in the Studio handler.

### IN-04: Legacy (no-`frameCount`) bake path drops a trailing photo placement

**File:** `packages/efx-watercolor/src/bake/aquarelleBake.ts:1212-1215`, `1234-1239`
**Issue:** The legacy one-frame-per-stroke path snapshots `activePhotos` only at a following stroke turn, so a photo placement with no later stroke never reaches any output frame (acknowledged in the inline comment). Every production caller passes `frameCount` (Play at line 2731, Apply at line 4346), so this is reachable only from direct/test callers.
**Fix:** fail the precondition when photo events are present without `frameCount` (same shape as the `paintSeedVariation` check at 1198-1201), or land trailing placements on the last turn.

### IN-05: `deepFreezeScript` freezes a photo event but not its `transform`

**File:** `app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.ts:1773-1781`
**Issue:** The loop skips `pts`/`engine` freezing for photo events and only calls `Object.freeze(event)`; the nested `event.transform` object remains mutable on a clipboard script that is otherwise frozen. An in-place transform edit would corrupt the clipboard payload for all future pastes.
**Fix:** inside the loop add `if (isAquarellePhotoEvent(event)) Object.freeze(event.transform);`.

---

_Reviewed: 2026-12-17T21:36:48Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
