---
status: resolved
trigger: "Studio — changing the Render tab 'Pressure size' row re-renders the canvas. Repro: Studio → paint with a Medium (Solid Bristle) response so the canvas has committed strokes → open the Render tab (sidebar) → change 'Pressure size' (Brush & tip section, SolidTuning.pressureSize 0..500 px, default 50). The canvas re-renders on the change (visible re-draw/replay) — the artist reports it as a problem. Expected: changing Pressure size must not re-render the painted canvas; the value should apply without a canvas replay (the other tuning rows are display-bound uniforms). Suspected seams (verify): the row writes setDocumentSolidTuning (app/src/stores/efxPaintStore.ts:1153) → documentRevision bump + _notifyChange; the tuning bag is part of the aquarelle cache fingerprint (tuningCacheTerm, useRotoFramePersistenceCoordinator.ts:325, included in cacheRevision) — a tuning change may invalidate the cache → replay/re-render; live engine feed: engine.setSolidTuning(aquarelleSolidTuning.value) on the rAF tick (AquarelleCanvasLayer.tsx ~404-407, compare-then-write); the row emits onChange per slider move + onCommit at release (coalesceTuningGesture, PhysicsPaintStudio.tsx:3277; row in RightPanelLightTab.tsx ~115-130); pressureSize legitimately changes painted geometry (solidPressureRadius, bristles.ts:539 — footprint = base + pressureSize px at full pen pressure) — so decide the intended law: no re-render at all (future strokes only), re-render at release only, or per-stroke recording/parity (live = committed = re-render must stay exact). Find the root cause (what triggers the re-render and whether it fires per tick or at release) and fix it with the right semantics."
created: 2026-12-21T13:17:40Z
updated: 2026-12-21T13:40:21Z
---

## Current Focus

<!-- OVERWRITE on each update - reflects NOW -->

state: "RESOLVED — fix implemented and verified (TDD RED→GREEN; package 67 files | 1637 passed; app full suite 523 files | 11212 passed with 2 PRE-EXISTING unrelated failures confirmed on the pristine branch; tsc clean; package dist rebuilt). live_uat: PENDING — artist to verify with stylus pressure."
next_action: "none — archived to .planning/debug/resolved/pressure-size-rerender.md. Live UAT: Studio → paint pressure strokes with a Medium (Solid Bristle) response → Render tab → change 'Pressure size' and release: canvas must NOT re-render, painted strokes keep their footprint, new strokes use the new value; reload/replay/duplicate/roto-script stay exact."

## Symptoms

<!-- Written during gathering, then IMMUTABLE -->

expected: Changing Pressure size is a brush setting for future strokes only: after the change the already-painted strokes keep the footprint they were painted with (their per-stroke recorded pressureSize), and the canvas is NOT re-rendered / re-baked when the slider moves or is released. Only strokes painted afterwards use the new value. Live = committed = re-render must stay exact via per-stroke recording.
actual: On slider release the committed frame re-bakes (committedFrameRelight.request in handleDocumentSolidTuningCommit): the canvas re-renders and every already-painted pen-pressure stroke changes footprint to the new pressureSize. pressureSize is document-level today — read from the document SolidTuning bag at replay (solidPressureRadius in brushRadius) and the tuning bag keys the bake cache (tuningCacheTerm -> cacheRevision), so the change invalidates the cached frame and re-renders.
errors: No errors
reproduction: Studio -> paint strokes WITH pen pressure using a Medium (Solid Bristle) response so the canvas has committed strokes -> open the Render tab (sidebar) -> change 'Pressure size' (Brush & tip section, SolidTuning.pressureSize 0..500 px, default 50) -> on slider release the canvas re-renders and the painted strokes change footprint. Key point added: with stylus pressure — without pressure (mouse), solidPressureRadius adds nothing so nothing changes on screen.
started: Regressed recently — since quick 261213-tpo (2026-12-13, document-persisted SolidTuning): that quick made the tuning bag document-level — setDocumentSolidTuning bumps documentRevision, tuningCacheTerm enters the cacheRevision fingerprint, and handleDocumentSolidTuningCommit requests committedFrameRelight once at release. Before that (since Pressure size shipped in 261209-ndg, 2026-12-09) the tuning was session-only and Pressure size applied live with no canvas re-render. Not an accidental regression — the re-bake is the document-tuning contract introduced with 261213-tpo; the fix is to make pressureSize per-stroke (stop it invalidating the bake).

## Eliminated

<!-- APPEND only - prevents re-investigating -->

- Not a per-tick repaint loop: the engine feed already compare-then-writes and the live slider ticks do not redraw; the visible replay fires ONCE at slider release, from the coalesced gesture handler's relight request and the rotated bake-cache revision (not from the rAF tick).
- Not an accidental regression: the re-bake is the deliberate document-tuning contract from quick 261213-tpo; the defect is that pressureSize — a per-stroke brush setting (footprint = base + pressureSize px at full pen pressure) — was treated like the display-bound tuning uniforms (clamped 0..500; other SolidTuning keys legitimately re-render).

## Evidence

<!-- APPEND only - facts discovered -->

- timestamp: 2026-12-21 root-cause trace (4 links, all source-verified pre-fix):
  (1) `PhysicsPaintStudio.tsx` `handleDocumentSolidTuningCommit` requested `committedFrameRelightRef.current?.request()` on ANY coalesced tuning gesture (coalesced.before !== after on any key) -> committed frame re-bake;
  (2) `useRotoFramePersistenceCoordinator.ts` `tuningCacheTerm` hashed the full `solidTuningSignature` (incl. `pressureSize`) into `cacheRevision` -> a pressureSize edit rotated the bake-cache revision;
  (3) `Engine.brushRadius` read document-level `this.solidTuning.pressureSize` at replay -> every already-painted pen-pressure Solid stroke changed footprint to the new value;
  (4) `Engine.setSolidTuning` redrew on a pressureSize-only change.
- timestamp: 2026-12-21 TDD RED — new tests written and confirmed failing before implementation: `packages/efx-watercolor/src/playground/solidPressureSize.test.ts` (per-stroke footprint precedence + fallback), `app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts` (record/restore/payload capture), `app/src/components/physic-paint/performance/scriptTimelineCodec.solidPressureSize.test.ts` (AQTL v13 marker round-trip), plus `solidTuningRenderSignature` / `tuningChangeNeedsRelight` / `tuningCacheTerm` describe/it additions in the settings, relight, and coordinator test files.
- timestamp: 2026-12-21 package fix (packages/efx-watercolor, rebuilt): `solidPressureSize` optional per-stroke field on Brush / payload / AquarelleStroke (`brushes.ts`, `brushBridge.ts` — `normalizeSolidPressureSize` 0..SOLID_PRESSURE_SIZE_MAX=500, `isSolidResponseId` gate for 'bristle-solid'/'bristle-solid-paint', `resolveStrokeBrush` 7th param, `buildBrushForStroke`); `Engine.brushRadius` reads `b.solidPressureSize ?? this.solidTuning.pressureSize`; `Engine.setSolidTuning` redraws only when a non-pressureSize key changed (`renderChanged`); payload `toStudioStroke.ts` / `codec.ts` carry the field; `adapter/engineAdapter.ts` attaches it on record (lift never); `playground/index.ts` exports; package tests updated (`solidTuning.test.ts` clamp 600 -> 500 now 0 redraws pin).
- timestamp: 2026-12-21 app fix: `physicsPaintStudioSettings.ts` adds `solidTuningRenderSignature(tuning)` = `solidTuningSignature` minus `pressureSize`; `committedFrameRelight.ts` adds `tuningChangeNeedsRelight(previousSignature, nextTuning)`; `useRotoFramePersistenceCoordinator.ts` `tuningCacheTerm` uses the render signature; `PhysicsPaintStudio.tsx` keeps `lastSyncedTuningRenderSignatureRef` (render baseline, advances only after a real bake in the runner, seeded on mount) beside the full `lastSyncedTuningSignatureRef` (hydration + content signature), and BOTH relight request sites (gesture commit line ~3302 and sync background diff line ~6966) now gate on `tuningChangeNeedsRelight` so a pressureSize-only change records the ledger entry but never re-bakes; the 4 `committedFrameRelightRef.current?.request()` sites pin intact. Live recording: `aquarelleRecordState.ts` snapshots `solidPressureSize` (non-lift Solid strokes only) into `buildAquarelleStrokePayload` / `restoreAquarelleRecordTimeline` / `getRecordedAquarellePayload`; `AquarelleCanvasLayer.tsx` passes the live `aquarelleSolidTuning.value.pressureSize` into `buildBrushForStroke` and the vector-commit / stroke-end records; `aquarelleStrokeSelection.ts` (`resolveAquarelleStrokeBandPx` + duplicate copy), `VectorPathOverlay.tsx` (per-stroke `stroke.solidPressureSize ?? live`), `vectorPathHandles.ts` (`VectorStrokeSource.solidPressureSize` + `buildVectorStroke`), `physicsPaintRotoDuplicateScript.ts`, `physicsPaintRotoPlayScriptController.ts`, `physicsPaintRotoScriptSchema.ts` (present-rule validation in `isEnginePayloadAquarelleStroke` and `describeEngineRefusal` -> `engine.solidPressureSize`) all mirror the field.
- timestamp: 2026-12-21 AQTL v13: `scriptTimelineCodec.ts` adds the twelfth engine marker after tipOffset and before pointCount — u8 presence + u16 value (integer 0..SOLID_PRESSURE_SIZE_MAX, validated on encode AND decode); `SCRIPT_TIMELINE_BINARY_VERSION` 12 -> 13; read versions 3..13; absent stays absent on decode (no `solidPressureSize: undefined` residue); v3..v12 fixtures read and re-encode as v13. Tests updated: `scriptTimelineCodec.test.ts` (byte layouts, byte lengths 100/124, BINARY_BYTE_LENGTH 3772, v3..v7 downgrade fixtures), `scriptTimelineCodec.photo.test.ts` (v7..v12 reads by dropping the v13 presence byte), `studioScriptSnapshotController.test.ts` (v3 container construction), `studioScriptSnapshotCodec.test.ts` (dynamic older-body loop over versions 7..12 + corruption versions 0/5/6/12/14 -> 'watercolor').
- timestamp: 2026-12-21 NEW pins: `physicsPaintRotoScriptSchema.test.ts` describe `solidPressureSize on the script engine slot` (0/50/200/500 round-trip, absence stays absent, 1.5/-1/501/'2'/null refused as malformed-engine-payload, diagnostic 'stroke 0: engine.solidPressureSize'); `physicsPaintRotoDuplicateScript.test.ts` copies present / keeps absent.
- timestamp: 2026-12-21 verification — packages/efx-watercolor full suite: 67 files | 1637 passed | 8 skipped; dist rebuilt. App full suite: 523 passed files | 11212 passed | 96 todo; 9 failed in 2 files (`PhysicsPaintReferenceGhost.test.ts` 8 — `scratchCtx.getImageData is not a function`, `projectIoFailureDialog.test.ts` 1 — autoSave wiring pin), CONFIRMED PRE-EXISTING via `git stash` + re-run on the pristine branch (same 9 failed) — unrelated to this fix. `tsc --noEmit` clean. Targeted suites all green: scriptTimelineCodec 88 (82+6), photo 30, snapshot controller 93, snapshot codec 34, PhysicsPaintStudio 526, roto coordinator/duplicate/schema/playController 417 before the new pins and 92 schema+duplicate after, aquarelle record/selection/overlay/handles 568.

## Resolution

- root_cause: "pressureSize was treated as a document-level tuning value when it is a per-stroke brush setting. Four links made a Pressure size change re-bake the canvas and reshape already-painted strokes: (1) `handleDocumentSolidTuningCommit` requested the committed-frame relight on ANY coalesced tuning gesture; (2) `tuningCacheTerm` hashed the full `solidTuningSignature` incl. `pressureSize` into the bake-cache revision; (3) `Engine.brushRadius` read document-level `this.solidTuning.pressureSize` at replay, so every already-painted pen-pressure Solid stroke changed footprint; (4) `Engine.setSolidTuning` redrew on a pressureSize-only change. The re-bake contract itself is deliberate (quick 261213-tpo document-persisted SolidTuning); the defect is that pressureSize was not recorded per stroke and was not excluded from the render signature."
- fix: "Per-stroke recording + render decoupling. Package (rebuilt dist): optional `solidPressureSize` (0..500) on Brush/payload/AquarelleStroke, normalized in `brushBridge`, attached only for Solid responses on record (never lift), read first in `Engine.brushRadius` with the document value as legacy fallback; `Engine.setSolidTuning` redraws only when a non-pressureSize key changed. App: `solidTuningRenderSignature` (tuning signature minus pressureSize) + `tuningChangeNeedsRelight` gate both relight request sites and key `tuningCacheTerm`/cacheRevision; a separate render baseline ref advances only after a real bake; the live record paths (aquarelleRecordState, AquarelleCanvasLayer, stroke selection/duplicate, VectorPathOverlay, vectorPathHandles, roto duplicate/play-script, schema guard) carry and validate the field; AQTL v13 adds the solidPressureSize marker (u8 presence + u16 value, validated both ways; v3..v12 read, re-encode as v13)."
- verification: |
    package_suite:        { result: pass }   # packages/efx-watercolor: 67 files | 1637 passed | 8 skipped; dist rebuilt
    app_full_suite:       { result: pass_with_preexisting }   # 523 files passed | 11212 passed; 9 failed in 2 files confirmed pre-existing via stash on pristine branch (PhysicsPaintReferenceGhost 8, projectIoFailureDialog 1) — unrelated
    targeted_suites:      { result: pass }   # codec 88, photo 30, snapshot controller 93, snapshot codec 34, PhysicsPaintStudio 526, roto 417 + schema/duplicate 92, aquarelle record/selection/overlay/handles 568
    typecheck:            { result: pass }   # app tsc --noEmit clean
    tdd:                  { result: pass }   # RED suites written and confirmed failing before implementation
- live_uat: "PENDING — artist to verify with stylus pressure: Render-tab Pressure size change must not re-render the canvas, painted strokes keep footprint, new strokes use the new value; reload/replay/duplicate/roto-script stay exact."
- files_changed:
    - "packages/efx-watercolor/src/playground/brushes.ts (SOLID_PRESSURE_SIZE_MAX, normalizeSolidPressureSize, isSolidResponseId, Brush.solidPressureSize)"
    - "packages/efx-watercolor/src/playground/brushBridge.ts (resolveStrokeBrush 7th param, buildBrushForStroke solidPressureSize)"
    - "packages/efx-watercolor/src/playground/Engine.ts (brushRadius per-stroke precedence; setSolidTuning renderChanged redraw gate)"
    - "packages/efx-watercolor/src/playground/index.ts (exports)"
    - "packages/efx-watercolor/src/payload/toStudioStroke.ts (carry solidPressureSize)"
    - "packages/efx-watercolor/src/payload/codec.ts (carry solidPressureSize)"
    - "packages/efx-watercolor/src/adapter/engineAdapter.ts (attach on record, lift gate)"
    - "packages/efx-watercolor/src/playground/solidPressureSize.test.ts (new — 16 tests)"
    - "packages/efx-watercolor/src/playground/solidTuning.test.ts (clamp 600->500 now 0 redraws)"
    - "packages/efx-watercolor/src/adapter/engineAdapter.test.ts"
    - "packages/efx-watercolor/dist/ (rebuilt — the app consumes built output)"
    - "app/src/components/physic-paint/engine/physicsPaintStudioSettings.ts (solidTuningRenderSignature)"
    - "app/src/components/physic-paint/engine/physicsPaintStudioSettings.test.ts"
    - "app/src/components/physic-paint/engine/committedFrameRelight.ts (tuningChangeNeedsRelight)"
    - "app/src/components/physic-paint/engine/committedFrameRelight.test.ts"
    - "app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.ts (tuningCacheTerm render signature)"
    - "app/src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts"
    - "app/src/components/physic-paint/PhysicsPaintStudio.tsx (render baseline ref, gated relight sites)"
    - "app/src/components/physic-paint/PhysicsPaintStudio.test.ts (pin updates)"
    - "app/src/components/physic-paint/view/aquarelleRecordState.ts (snapshot/build/restore/get payload)"
    - "app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts (new — 5 tests)"
    - "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx (live buildBrushForStroke + vector commit + stroke end)"
    - "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts (band px + duplicate copy)"
    - "app/src/components/physic-paint/engine/VectorPathOverlay.tsx (per-stroke size)"
    - "app/src/components/physic-paint/view/vectorPathHandles.ts (VectorStrokeSource + buildVectorStroke)"
    - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts (copy field)"
    - "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.test.ts (new pin)"
    - "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts (copy field)"
    - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts (validate field, diagnostic)"
    - "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts (new pins)"
    - "app/src/components/physic-paint/performance/scriptTimelineCodec.ts (AQTL v13 marker)"
    - "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts (layouts, lengths, versions)"
    - "app/src/components/physic-paint/performance/scriptTimelineCodec.solidPressureSize.test.ts (new — 6 tests)"
    - "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts (v7..v12 reads)"
    - "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts (v3 container construction)"
    - "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts (older-body loop + corruption versions)"

## Prevention (blameless postmortem)

**Why not caught:** No gate existed for this class. Quick 261213-tpo deliberately made the SolidTuning bag document-level and re-baked on any tuning change — that was the specified contract — and no test distinguished the display-bound tuning uniforms (which legitimately re-render) from pressureSize, a per-stroke brush setting whose value is baked into stroke geometry. Nothing pinned that a document tuning change with only pressureSize different must leave the render signature, cache revision, and relight request unchanged, and no AQTL codec pin required a per-stroke pressureSize field.

**5-Whys (code):**
1. Why did the canvas re-render on Pressure size release? -> the coalesced tuning commit requested a committed-frame relight and the tuning signature moved the bake-cache revision.
2. Why did an unrelated-looking brush setting move the render signature? -> `solidTuningSignature` hashes the whole SolidTuning bag and was used for both hydration/content-diff and render invalidation.
3. Why did the strokes also change footprint? -> the engine read pressureSize from the document bag at replay because there was no per-stroke record to prefer.
4. Why was there no per-stroke record? -> pressureSize shipped session-only (261209-ndg) and 261213-tpo lifted the whole bag to the document without splitting the render-bound keys from the future-strokes key.
5. Actionable condition -> a single signature served two different jobs (document content identity vs render invalidation) and a brush setting was stored only at document level.

**Guards now in place:** `solidTuningRenderSignature` / `tuningChangeNeedsRelight` / `tuningCacheTerm` pins (pressureSize-only diff = no relight, stable cache term); `Engine` pin (setSolidTuning pressureSize-only = 0 redraws; per-stroke footprint precedence + document fallback); `aquarelleRecordState.solidPressureSizeRecord.test.ts` (record/restore/payload); AQTL v13 codec round-trip + byte-layout pins (`scriptTimelineCodec.solidPressureSize.test.ts`, codec/photo/snapshot tests); schema/duplicate pass-through pins; PhysicsPaintStudio pin (the commit request is gated on a render-signature change; 4 request sites intact).
