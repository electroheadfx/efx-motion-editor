---
phase: 261229-fu7-medium-photo-tips-per-stroke-phototips-b
reviewed: 2026-12-29T13:14:43Z
depth: quick
files_reviewed: 55
files_reviewed_list:
  - .claude/skills/efx-paint-auto-color/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/AquarelleParamsPanel.test.tsx
  - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
  - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
  - app/src/components/physic-paint/view/WatercolorModuleSection.tsx
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/view/panelSplitShell.test.tsx
  - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/bake/aquarelleBakeFailure.test.ts
  - packages/efx-watercolor/src/bake/aquarelleHiddenStroke.test.ts
  - packages/efx-watercolor/src/determinismContract.test.ts
  - packages/efx-watercolor/src/payload/codec.ts
  - packages/efx-watercolor/src/payload/photoTips.test.ts
  - packages/efx-watercolor/src/payload/toStudioStroke.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/coverage.test.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/edgeRidge.test.ts
  - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
  - packages/efx-watercolor/src/playground/photoPrint.test.ts
  - packages/efx-watercolor/src/playground/pressureThickness.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
findings:
  critical: 0
  warning: 2
  info: 1
  total: 3
status: issues_found
---

# Phase 261229-fu7: Code Review Report

**Reviewed:** 2026-12-29T13:14:43Z
**Depth:** quick
**Files Reviewed:** 55
**Status:** issues_found

## Summary

Quick-depth review of Quick 261229-fu7 (Medium photo tips) across the 55 files changed in `a8da9e96c..9cf8522cf` (commits `bd802ec28`, `81d231cbf`, `93d80470e`, `7ba6af74f`, `9cf8522cf`), checked against `SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md`.

Pattern scans (hardcoded secrets, dangerous functions, debug artifacts, empty catch blocks, commented-out code) found nothing; there are no CI/CD or shell files in scope. Targeted verification of the diff confirmed:

- Neutral identity: bag absent → single tip, zero extra seeded RNG draws, no `photoTips` / `tipColors` keys on decode; the live print/lift/pen paths are untouched.
- Gating: lift never reaches `eachDab`, `brushBridge.normalizePhotoTips` + `isSurfaceBristleResponse` drop the bag for Pen 1B and non-Medium responses, watercolor responses excluded via `SURFACE_BRISTLE_RESPONSE_IDS`.
- Projected dab geometry: `a = frame + rng()*2π`, `m = sqrt(rng())*spread*dr`, `tr = dr*(1 - sizeJitter*rng())`, aspect-corrected x offset matches `eachDab`'s scatter law; the `coverRect` growth covers the far tip (checked for portrait and landscape documents).
- Live/replay seam: `(u, 1 - v)` v-flip matches the app sampler's y-down uv; `resolveTipColorFeed` is reset per `scriptBegin` and cleared in `configure`; a short feed holds its last colour.
- Fail-closed validation: `payload/codec.ts` (`isValidPhotoTips`, `isValidTipColors`, present-iff pair, fresh clones), `physicsPaintRotoScriptSchema.ts` mirror, AQTL v17 encoder validates before writing the presence byte and the decoder guards presence 0/1, per-field ranges, and the `colourCount * 3 > reader.remaining` truncation case.
- Carriers (`aquarelleStrokeSelection`, `physicsPaintRotoDuplicateScript`, `physicsPaintRotoPlayScriptController`) copy the pair fresh and all-or-nothing; `AquarelleCanvasLayer` drains `strokeTipColors` before the empty-stroke early return.
- Test hygiene: no `.only` / `.skip` introduced.

Two warnings were found: (1) a photo-less frame with a stale `enabled: true` still paints scattered single-colour tips, violating spec §3 / acceptance row 7; (2) the null-sample replay fallback records the press-time base colour while the live engine paints the running continuous Auto-color pigment, breaking live = committed for that combination. One info observation on the inert angle `frame` term.

## Narrative Findings (AI reviewer)

### Warnings

#### WR-01: Photo-less frame with a stale `enabled: true` still paints scattered single-colour tips

**File:** `app/src/components/physic-paint/PhysicsPaintStudio.tsx:3201-3208` (also `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:470-476`, `app/src/components/physic-paint/view/aquarelleRecordState.ts:1992-2001`, `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx:636-641`)

**Issue:** `aquarellePhotoTips.enabled` is never cleared when the frame loses its photo. `AquarelleGlobalsPanel` only greys the toggle (`disabled={!photoTipsPhotoAvailable}` at line 640) while it stays `checked={photoTips.enabled}` (line 639); the state itself keeps `enabled: true`.

On the next stroke with the photo gone:

- `handleAquarellePhotoTipsPress` (`PhysicsPaintStudio.tsx:3202`) checks only `enabled` and the lift tool, then installs a null-returning source: `pushAquarellePhotoTipSource(photoSourceSampler ?? (() => null))` (line 3207). The comment at 3198-3200 acknowledges the seam installs a null source on a photo-less frame and relies on "the greyed toggle is the prevention" — but greying does not clear the state.
- `applyLiveConfig` (`AquarelleCanvasLayer.tsx:470-476`) binds the `photoTips` bag on `aquarellePhotoTips.value.enabled` alone, so the engine runs the projected-dab branch (`Engine.ts:5580-5592`): `count` full Medium tips per dab, three seeded RNG draws each.
- Each tip samples the null source → `this.pigment` stays the base pigment (`Engine.ts:5600-5606`): every tip paints the same colour while scattered with size jitter.

The result is exactly the "silent single-colour stroke" that `SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md:45` (§3 "No photo object on the frame → the mode is gated (greyed) … no silent single-colour strokes") and acceptance row 7 (`:90`) forbid. The stroke also records `photoTips` + `tipColors` (the wrapper at `AquarelleCanvasLayer.tsx:1120-1121` pushes the fallback base colour per tip, so `tipColors.length > 0` passes the all-or-nothing spread at line 1001; `snapshotAquarelleRecord` gates `photoTips` on `enabled` alone at `aquarelleRecordState.ts:1992-2001`), persisting a valid but semantically wrong photo-tips stroke into the record.

Relevant availability plumbing: `photoTipsPhotoAvailable` is computed only for the panel at `PhysicsPaintStudio.tsx:8546` (`listPhotoObjectRows(currentFrame).length > 0` inside `rightPanelPropsMemo`); no engine-side gate reads it.

**Fix:** Fold photo availability into the effective enable condition at every gate. Add a session availability signal (set wherever `aquarelleStrokesRevision` bumps / alongside the `photoTipsPhotoAvailable` computation at `PhysicsPaintStudio.tsx:8546`) and gate on it:

```ts
// aquarelleRecordState.ts — new session signal, set by Studio from listPhotoObjectRows(currentFrame).length > 0
export const aquarellePhotoTipsAvailable = signal(false);

// aquarelleRecordState.ts:1992-2001 (snapshotAquarelleRecord)
const photoTips =
  aquarelleActiveTool.value !== 'lift' &&
  isSurfaceBristleResponseId(selection.brushId) &&
  aquarellePhotoTips.value.enabled &&
  aquarellePhotoTipsAvailable.value
    ? { count: …, spread: …, sizeJitter: … }
    : undefined;

// AquarelleCanvasLayer.tsx:470-476 (applyLiveConfig)
photoTips:
  aquarellePhotoTips.value.enabled && aquarellePhotoTipsAvailable.value
    ? { count: …, spread: …, sizeJitter: … }
    : undefined,

// PhysicsPaintStudio.tsx:3202 (press seam)
if (
  !aquarellePhotoTips.peek().enabled ||
  !aquarellePhotoTipsAvailable.peek() ||
  aquarelleActiveTool.peek() === 'lift'
) {
  pushAquarellePhotoTipSource(null);
  return;
}
```

With the bag absent, the engine takes the single-tip neutral path (zero RNG draws); the recorded stroke is byte-identical to a plain one. Optionally display `checked={photoTips.enabled && photoTipsPhotoAvailable}` at `AquarelleGlobalsPanel.tsx:639` so the greyed toggle never shows checked while inactive.

#### WR-02: Null tip sample records the press-base colour while live paints the running Auto-color pigment (live ≠ committed)

**File:** `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:1113-1124` (also `packages/efx-watercolor/src/playground/Engine.ts:5598-5606`, `packages/efx-watercolor/src/playground/Engine.ts:4499-4510`, `packages/efx-watercolor/src/adapter/engineAdapter.ts:352-360`)

**Issue:** On a null photo sample the live wrapper records the press-time base colour:

```ts
// AquarelleCanvasLayer.tsx:1118-1123
engine.setTipColorSource((u, v) => {
  const hex = source(u, 1 - v);
  const resolved = (hex ?? (strokeBaseColor ?? colorRef.current)).toLowerCase();
  strokeTipColors.push(resolved);
  return hex;
});
```

The comment at 1110-1112 assumes a null sample means the tip paints the base pigment, so replay (`resolveTipColorFeed`, which feeds the recorded `resolved` hex) reproduces the live tip. That assumption holds only when the stroke's `this.pigment` is the base pigment for the whole dab. In the engine, a null sample leaves `this.pigment` at `basePigment` captured at `Engine.ts:5598` — and `basePigment` is `this.pigment` at the moment of the dab, which for a stroke carrying per-sample pigments (continuous Auto-color, `261227-ikj`) is the interpolated running pigment that `stampScripted` installs around the stamp (`Engine.ts:4499-4510`; live samples carry `pig` via `onSamplePigment`, `AquarelleCanvasLayer.tsx:904-907`). Meanwhile `strokeBaseColor` is the press colour (`AquarelleCanvasLayer.tsx:893`), i.e. the press-sampled Auto-color colour, not the mid-stroke running colour.

Consequence: for a stroke combining Photo tips with continuous Auto-color, every tip whose photo sample is null paints the current running Auto-color pigment live, while re-render / undo-redo / bake / Play Script replay paint the recorded press-base colour at that tip. Null samples are routine — tips landing outside the photo placement or background rect return `null` from `createPhotoPickSampler` (`aquarellePhotoPick.ts:298-335`); the probe baseline shows the sampled band only covers u ≈ 0.29..0.69 on a stroke spanning the sheet. Violates spec §4 "Live = committed" and acceptance row 5 (`SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md:47-53, :88`).

**Fix:** Make live and replay agree for a null tip by painting a defined, recorded colour in both arms. Two workable shapes:

1. Engine-side (deterministic, no app bookkeeping): in the photo-tips tip loop (`Engine.ts:5600-5606`), keep a stroke-level base pigment alongside `basePigment` — e.g. capture the pre-swap pigment in `stampScripted` (`const previous = this.pigment;` at 4504, store it on a compact field such as `this.photoTipNullPigment = previous` before stamping, cleared on stroke end) and on a null sample set `this.pigment = this.photoTipNullPigment ?? basePigment`. Then a null tip paints the configured stroke-base pigment live, which equals the `strokeBaseColor` the wrapper records, and replay matches. (Note `strokeBasePigment` currently exists only on the `scriptBegin` path, `Engine.ts:2959`, so the live path needs its own capture.)
2. Or make the recorded fallback the exact pigment painted: have the engine pass the dab's effective pigment colour to the tip-source callback (or expose a getter the wrapper reads synchronously after the call) and push that hex when `hex === null`. Recording an app-side "last pushed Auto-color hex" is not sufficient because the engine interpolates `pigFrom → pigTo` per dab (`pigmentAt`, `Engine.ts:4466-4477`).

### Info

#### IN-01: The `frame` term in the tip-angle draw is distributionally inert

**File:** `packages/efx-watercolor/src/playground/Engine.ts:5584-5590`

**Issue:** The tip angle is drawn as `const a = frame + this.rng() * Math.PI * 2;` over the full circle, where `frame = s.azimuth ?? this.tipStrokeAngle` (pen-tilt azimuth or the stable stroke heading). Because the uniform full-circle draw is rotation-invariant, adding `frame` leaves the distribution unchanged — the pen tilt / stable heading the comment and the spec (§2, "scattered around the direction frame") describe has no observable effect on where the tips land. The comment at 5576-5578 ("framed on the pen-tilt azimuth when reported and the stable stroke heading otherwise") reads as if `frame` shapes the scatter, which will mislead a maintainer tuning tip placement.

**Fix:** Either make the distribution actually frame-relative (e.g. a half-circle fan `frame + (rng() - 0.5) * Math.PI`, or bias the angle toward `frame`) and re-record the `photo-tips` probe baseline, or drop the `+ frame` term and correct the comment so the code states the scatter is isotropic. Change the probe baseline only in the second commit if the fan is adopted, since the seeded draw order stays three draws per tip.

---

_Reviewed: 2026-12-29T13:14:43Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
