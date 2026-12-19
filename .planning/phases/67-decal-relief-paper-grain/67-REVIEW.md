---
phase: "67-decal-relief-paper-grain"
reviewed: 2026-12-19T11:44:47Z
depth: deep
files_reviewed: 68
files_reviewed_list:
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/bridge/documentSyncPushGuard.test.ts
  - app/src/components/physic-paint/engine/aquarelleEnginePort.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts
  - app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts
  - app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts
  - app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
  - app/src/components/physic-paint/view/aquarellePhotoDesignation.test.ts
  - app/src/components/physic-paint/view/aquarellePhotoPick.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts
  - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - app/src/efx-paint/document/efxPaintBackgroundTransform.test.ts
  - app/src/efx-paint/document/efxPaintDisplaySaveToken.test.ts
  - app/src/efx-paint/document/efxPaintDocument.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.test.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.ts
  - app/src/efx-paint/document/efxPaintDocumentRevision.ts
  - app/src/lib/physicPaintBridge.launchPackBytes.test.ts
  - app/src/stores/efxPaintStore.photoReference.test.ts
  - app/src/stores/efxPaintStore.test.ts
  - app/src/stores/efxPaintStore.ts
  - app/src/stores/projectStore.test.ts
  - app/src/testUtils/packageFixture.ts
  - app/src/viteBuild.test.ts
  - app/vite.config.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.ts
  - packages/efx-watercolor/src/determinismContract.test.ts
  - packages/efx-watercolor/src/payload/photoEvent.test.ts
  - packages/efx-watercolor/src/payload/photoEvent.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/decalRelief.test.ts
  - packages/efx-watercolor/src/playground/decalRelief.ts
  - packages/efx-watercolor/src/playground/decalReliefEngine.test.ts
  - packages/efx-watercolor/src/playground/emboss.test.ts
  - packages/efx-watercolor/src/playground/lightResponse.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/toothGate.test.ts
  - packages/efx-watercolor/src/playground/toothGate.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
findings:
  critical: 0
  warning: 1
  info: 3
  total: 4
  necessity: 1
status: issues_found
---

# Phase 67: Code Review Report

**Reviewed:** 2026-12-19T11:44:47Z
**Depth:** deep
**Files Reviewed:** 68
**Status:** issues_found

## Summary

Deep review of all 68 source files changed in `25a2beabf51e074b8e513b62058a18596f83aebb..HEAD` for Phase 67 (decal relief, relief erosion, paper grain, light response): 25 production files and 43 test files (tests were checked only for reliability patterns — none found). Scope covered the WebGL2 engine changes (`Engine.ts`, `shaders.ts`, new `decalRelief.ts` / `toothGate.ts`), the bake pipeline (`aquarelleBake.ts`, `physicsPaintDecalReliefBake.ts`, `engineAdapter.ts`), the AQTL v10 binary codec and roto script schema, the persisted PhotoReferenceTrack plumbing (document parsers, store, canonical display encoder), and the Studio record/dialog wiring.

Cross-layer parity was traced and holds: the CPU `decalReliefDeposit` / `toothGate` laws mirror `decalReliefFS` / `TOOTH_GATE_GLSL` term-for-term (including `aboveComposite`, the `smoothstep` clamp and `max(0, …)`); the three bake placement lists (OFF delta, ON cumulative after `resetSheet`, legacy per-turn delta) all derive from the same photo-event maps and are awaited before capture; AQTL v8/v9 trim-decode default `reliefDepth` to 1 and the v10 body layout matches the encode order; `smoothRelief` propagates through record/replay; the `uCover` unit-2 binding does not collide with `bindFootprint`; `layerStrokeActive` excludes Cmd-dig strokes; `resetSheet()` clears the relief target via `docTargets()`. No Critical (BLOCKER) issues were found. One Warning (a necessity category finding) and three Info items are listed below.

## Narrative Findings (AI reviewer)

### Warnings

#### WR-01: Redundant `assertFinite` on `photo.reliefDepth` in `encodePhoto` (unreachable failure branch)

**Severity:** Warning
**Category:** necessity (subtype: already-defended-elsewhere / impossible-state guard within the same function)
**File:** `app/src/components/physic-paint/performance/scriptTimelineCodec.ts:1046`
**Issue:** Lines 1010-1017 already reject any non-number, non-finite, or out-of-range `reliefDepth` via `fail('invalid-value', 'photo.reliefDepth must be a finite number within 0..1')`. `fail` is declared `: never` (lines 361-367) and always throws `ScriptTimelineCodecError`, so control cannot reach line 1046 with a non-finite `event.reliefDepth` — the failure branch inside `assertFinite` (lines 369-374) is unreachable. The two neighbouring f64 fields written directly after their own guard blocks — `writer.f64(event.opacity)` (1043) and `writer.f64(event.projectWidth)` (1044) — do not re-assert, so `reliefDepth` is the odd one out. Evidence the guarded state cannot occur is local and provable from the repo: guard at 1010-1017 + `fail(...): never` at 361-367.
**Fix:**
```ts
writer.f64(event.reliefDepth);
```

### Info

#### IN-01: "Emboss 0 yields digAmount 0 (inert …)" comment is false for solid-response brushes

**Severity:** Info
**File:** `packages/efx-watercolor/src/playground/Engine.ts:4382-4383` (in the `if (s.smoothRelief)` branch at 4379-4400)
**Issue:** The comment states "…and Emboss 0 yields digAmount 0 (inert: no eachDab, no rng, no touch, no draw)". That holds only for non-solid brushes (`P.emboss * amount * RELIEF_GAIN * embossPress`, line 4396). For solid-response brushes (`solidDig = SOLID_RESPONSE_IDS.has(b.id)`, line 4385) the ternary at 4394-4396 yields `reliefAmount = SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`, independent of `P.emboss` — so a Cmd-held dig with Emboss 0 on a solid brush still runs `eachDab`/`reliefDig` (rng, touch, draw) and digs. This matches the normal solid deposit law at lines 4457-4459 (Emboss is applied only in the display via `uSolidGain`), so the behaviour is consistent; only the comment (and the matching wording in plan 67-02) misstates the inert condition.
**Fix:** Qualify the comment, e.g. "…and for non-solid brushes Emboss 0 yields digAmount 0 (inert: no eachDab, no rng, no touch, no draw); solid-response brushes dig at SOLID_EMBOSS_REFERENCE regardless of Emboss, matching the normal deposit (Emboss scales solid relief only in the display)."

#### IN-02: `referenceTrack` snapshot read before awaits — new `reliefDepth` rides the pre-existing stale-snapshot window

**Severity:** Info
**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:11259` (used at `11345`)
**Issue:** `const referenceTrack = getEfxPaintDocument(layerId)?.photoReference ?? null` is captured at line 11259, before `await flushAquarellePixels(frame)` (11273) and `await ensureAquarelleDurableBaseRef.current(frame)` (11319). The re-validation `stillValid()` (11301-11310) checks launch context, active track/cell/keyId and content revision, but not the photo-reference track, so a reference edit landing during those awaits is not detected and the recorded `AquarellePhotoEvent` keeps the pre-await `reliefDepth` (as it already does for transform/opacity/blendMode). Phase 67 adds `reliefDepth: referenceTrack.reliefDepth` (11345) to that same stale-snapshot path.
**Fix:** Re-read `const trackNow = getEfxPaintDocument(layerId)?.photoReference ?? null` after the awaits (or fold it into `stillValid()`: fail when it is null / not visible) and build `recordAquarellePhotoPlacement` from the current track's fields.

#### IN-03: `ExportOptions.background` now admits `'reliefShade'` with no doc comment for its encoding

**Severity:** Info
**File:** `packages/efx-watercolor/src/playground/Engine.ts:265-267` (also `exportImage` comment at 3405-3410)
**Issue:** `ExportBackground` gained `'reliefShade'` (line 265) and `ExportOptions.background` is `Exclude<ExportBackground, 'coverage'>` (line 267), so `'reliefShade'` is accepted by `exportImage`/`exportCanvas`. Neither the `ExportBackground` doc block (lines 259-264) nor the `exportImage` comment (3405-3410) describes the mode's output: per `displaySource` (`shaders.ts:3781-3784`) R = `floor(128 + (shade − 1) × 128 + 0.5)/255` (128 ≈ neutral), G = clamped crest glint, B = 0, A = 1, and out-of-sheet texels emit R = 128/255 (`shaders.ts:3720`). Only the `MODE` comment and the shader itself carry that contract.
**Fix:** Extend the `ExportBackground` / `ExportOptions` doc comment (and the `MODE` table comment) to state the reliefShade encoding: R = shade centred on the 128 neutral, G = additive crest glint, B = 0, A = 1; out-of-sheet texels = 128/255 red, alpha 1.

---

_Reviewed: 2026-12-19T11:44:47Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_
