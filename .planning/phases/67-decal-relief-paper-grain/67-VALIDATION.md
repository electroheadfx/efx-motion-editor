---
phase: "67"
slug: "decal-relief-paper-grain"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-19"
---

# Phase 67 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 2.1.9 (app + `@efxlab/efx-watercolor` package) |
| **Config file** | `app/vitest.config.ts`, `packages/efx-watercolor/vitest.config.ts` |
| **Quick run command** | `pnpm --filter efx-motion-editor exec vitest run <file>` (app) · `pnpm --filter @efxlab/efx-watercolor exec vitest run <file>` (watercolor) |
| **Full suite command** | `pnpm --filter efx-motion-editor exec vitest run` and `pnpm --filter @efxlab/efx-watercolor exec vitest run` |
| **Estimated runtime** | ~26 s full app suite (518 files); watercolor package suite ~2 min (65 files); single test file 1–4 s |

---

## Sampling Rate

- **After every task commit:** Run the task's `<automated>` verify command (targeted test file(s) + `tsc --noEmit` / watercolor `check`)
- **After every plan wave:** Run `pnpm run build` and the full app suite `pnpm --filter efx-motion-editor exec vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green (both app and watercolor)
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 67-01-01 | 01 | 1 | PROJ-14, PROJ-17 | T-67-01, T-67-03 | `lightResponse.test.ts` pins the exact emboss law literals (EMBOSS_STRIDE, EMBOSS_SHADE_FLOOR, clamp line, crestGlint, litLinear neutral condition, mode-4 guard) and mirrors the numeric identities; stride adds zero fetches (accepted) | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/lightResponse.test.ts src/playground/emboss.test.ts src/playground/solidMarker.test.ts src/playground/scattering.test.ts src/playground/shaders.test.ts src/playground/coverage.test.ts src/playground/coverageLifecycle.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-01-02 | 01 | 1 | PROJ-14, PROJ-17 | T-67-02 | reliefShade is a closed union member mapped by the MODE table to 5, mirrored in the app AquarelleExportBackground; out-of-sheet texels emit the encoded neutral 128/255 red, alpha 1 | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/lightResponse.test.ts src/playground/emboss.test.ts src/playground/solidMarker.test.ts src/playground/scattering.test.ts src/playground/shaders.test.ts src/playground/coverage.test.ts src/playground/coverageLifecycle.test.ts && pnpm --filter @efxlab/efx-watercolor check && pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 67-02-01 | 02 | 2 | PROJ-16 | T-67-07, T-67-08, T-67-09 | Source-scan pins assert the dig branch is the first statement of `case 'brush'`, `digAmount = Math.abs(reliefAmount)`, the subtract draw under FUNC_ADD / ONE / ONE then the gl.MAX `drawRelief(0)` clamp; absence pins assert zero stale smoothing symbols | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/underlayPickup.test.ts src/playground/emboss.test.ts src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts src/playground/scattering.test.ts src/playground/shaders.test.ts src/playground/coverage.test.ts src/playground/coverageLifecycle.test.ts src/playground/motionLayer.test.ts src/playground/edgeBlur.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-02-02 | 02 | 2 | PROJ-16 | T-67-07, T-67-08, T-67-09 | Numeric mirror of the erosion arithmetic (never negative, converges at 0), determinism wording updated to relief-erosion, Cmd+drag shortcut help reads "Erode the relief (no paint)" | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/relief.test.ts src/determinismContract.test.ts && pnpm --filter @efxlab/efx-watercolor check && pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/physicsPaintShortcutsHelp.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 67-03-01 | 03 | 3 | PROJ-13 | T-67-04 | `AquarellePhotoEvent.reliefDepth` finite 0..1 with RangeError guard and clone copy; missing/NaN/out-of-range rejected at the payload boundary | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/payload/photoEvent.test.ts src/bake/aquarelleBake.photoEvent.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-03-02 | 03 | 3 | PROJ-13 | T-67-04 | AQTL v10 photo arm appends the f64 reliefDepth after the blend byte (116-byte body); v9/v8 trim-decode with reliefDepth 1; JSON arm requires finite 0..1 (json-invalid otherwise); encode rejects out-of-range | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts src/components/physic-paint/performance/scriptTimelineCodec.test.ts` | ✅ | ✅ green |
| 67-03-03 | 03 | 3 | PROJ-13 | T-67-04 | Roto script schema enumerate/rebuild carries reliefDepth; `isEnginePayloadAquarellePhoto` rejects a photo marker without finite 0..1 reliefDepth | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintRotoScriptSchema.photo.test.ts` | ✅ | ✅ green |
| 67-04-01 | 04 | 7 | PROJ-13 | T-67-10 | Non-finite height/paper/depth/mask fail closed to 0; depth <= 0 returns before touching the field (exact neutral); mask clamps opacity; additive non-negative accumulator (double application = double field) | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/decalRelief.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-04-02 | 04 | 7 | PROJ-13 | T-67-11, T-67-12 | Raster guards return null (never throw) on non-integer/non-positive dims or projectWidth; loader memoizes one decode per URL per instance and never rejects | unit | `pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 67-05-01 | 05 | 8 | PROJ-13 | T-67-13 | `decalReliefFS` mirrors the 67-04 law with interpolated tooth constants; `Engine.depositDecalRelief` returns before GL work on non-finite/<=0 depth or opacity and on mismatched raster dims; additive ONE/ONE into `this.relief` only | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/decalReliefEngine.test.ts src/playground/relief.test.ts src/playground/scattering.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-05-02 | 05 | 8 | PROJ-13 | T-67-14 | Adapter seam returns early when disposed / engine null and never throws without a WebGL2 context; host `EngineAdapter<P>` interface untouched | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/adapter/engineAdapter.test.ts && pnpm --filter @efxlab/efx-watercolor check && pnpm --filter @efxlab/efx-watercolor run build` | ✅ | ✅ green |
| 67-06-01 | 06 | 9 | PROJ-13 | T-67-15 | Three call-site lists derive from the same photo event maps the compositor reads (OFF delta, paintSeedVariation cumulative after resetSheet, legacy per-turn delta); deposit awaited before capture | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/bake/aquarelleBake.photoEvent.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-06-02 | 06 | 9 | PROJ-13 | T-67-16, T-67-17 | URL built only from the validated manifest decal set; depth-0 and missing-image placements skipped; loader memoized per seam; both Play and Apply bake option literals wired | unit | `pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoBake.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |
| 67-07-01 | 07 | 10 | PROJ-15 | T-67-21 | ONE `TOOTH_GATE_GLSL` snippet + the CPU `toothGate.ts` spec; gated decal mirror: RangeError on cover length mismatch before any indexing; non-finite fails closed | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/decalRelief.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-07-02 | 07 | 10 | PROJ-15 | T-67-18, T-67-19, T-67-20 | `TOOTH_GATE_GLSL` interpolated into both `reliefFS` and `decalReliefFS`; uCover on unit 2 after bindFootprint units 0/1; uTooth default; mask = t.a * clamp01(uOpacity), cover = clamp(tex...) | unit | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/decalReliefEngine.test.ts src/playground/toothGate.test.ts src/playground/decalRelief.test.ts src/playground/underlayPickup.test.ts src/playground/emboss.test.ts src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts src/playground/scattering.test.ts src/playground/shaders.test.ts src/playground/coverage.test.ts src/playground/coverageLifecycle.test.ts src/playground/motionLayer.test.ts src/playground/edgeBlur.test.ts && pnpm --filter @efxlab/efx-watercolor check` | ✅ | ✅ green |
| 67-08-01 | 08 | 4 | PROJ-13 | T-67-22 | `reliefDepth` is a required `AquarellePhotoPlacementInput` field forwarded verbatim into `createPhotoEvent` (no default at the record-state door) | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleRecordState.photoEvent.test.ts src/components/physic-paint/view/aquarelleRecordState.photoRoundTrip.test.ts` | ✅ | ✅ green |
| 67-08-02 | 08 | 4 | PROJ-13 | T-67-22 | Five photo-event fixture files swept with `reliefDepth: 1`; they feed `createPhotoEvent` and pass `isAquarellePhotoEvent` | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarellePhotoDesignation.test.ts src/components/physic-paint/view/aquarellePhotoPick.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.photo.test.ts src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.photoMerge.test.ts` | ✅ | ✅ green |
| 67-09-01 | 09 | 4 | PROJ-13 | T-67-06 | `parsePhotoReferenceTrack` allowlist gains reliefDepth (unknown members still throw); missing → default 1; invalid → exact reject message | unit | `pnpm --filter efx-motion-editor exec vitest run src/efx-paint/document/efxPaintDocumentParsers.test.ts src/efx-paint/document/efxPaintDocumentParsers.reveal.test.ts` | ✅ | ✅ green |
| 67-09-02 | 09 | 4 | PROJ-13 | T-67-06 | Typed `PhotoReferenceTrack` literal fixtures swept (`reliefDepth: 1`) across document, store and package round-trip | unit | `pnpm --filter efx-motion-editor exec vitest run src/efx-paint/document/efxPaintBackgroundTransform.test.ts src/stores/efxPaintStore.test.ts src/stores/projectStore.test.ts src/lib/efxPaintPackageRoundTrip.test.ts` | ✅ | ✅ green |
| 67-10-01 | 10 | 5 | PROJ-13 | T-67-05 | `setPhotoReferenceReliefDepth` rejects non-number/non-finite/out-of-range with `invalid-relief-depth` before any write; same-value no-op; new track default `reliefDepth: 1` | unit | `pnpm --filter efx-motion-editor exec vitest run src/stores/efxPaintStore.photoReference.test.ts` | ✅ | ✅ green |
| 67-10-02 | 10 | 5 | PROJ-13 | T-67-23 | reliefDepth joins the single display encoder so the sync fingerprint, save fingerprint and layer change token rotate; revision legs stay byte-identical | unit | `pnpm --filter efx-motion-editor exec vitest run src/efx-paint/document/efxPaintDisplaySaveToken.test.ts` | ✅ | ✅ green |
| 67-10-03 | 10 | 5 | PROJ-13 | T-67-23 | Last two typed `PhotoReferenceTrack` literals swept (launch-pack bytes, document sync push guard) | unit | `pnpm --filter efx-motion-editor exec vitest run src/lib/physicPaintBridge.launchPackBytes.test.ts src/components/physic-paint/bridge/documentSyncPushGuard.test.ts` | ✅ | ✅ green |
| 67-11-01 | 11 | 6 | PROJ-13 | T-67-24 | Controller `reliefDepthPercent`/`commitReliefDepth`/`setReliefDepth` port; dialog Relief depth slider row with readout and disabled/title gate | unit | `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.test.ts` | ✅ | ✅ green |
| 67-11-02 | 11 | 6 | PROJ-13 | T-67-24 | Availability gate enables the Relief depth row only for a converted decal with a Height map; record path writes the live track's reliefDepth into each `AquarellePhotoEvent`; ripple-closing `tsc --noEmit` exit 0 | unit | `pnpm --filter @efxlab/efx-watercolor run build && pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/PhysicsPaintStudio.test.ts src/components/physic-paint/roto/physicsPaintRotoScriptClipboard.photo.test.ts src/components/physic-paint/snapshot/studioScriptSnapshotController.photo.test.ts && pnpm --filter efx-motion-editor exec tsc --noEmit` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

All 24 tasks (11 plans) carry an `<automated>` verify block and every block was executed at GREEN during its plan (TDD RED→GREEN evidence recorded per plan). At validation time: watercolor package suite — 65 files / 1,591 passed / 8 skipped (pre-existing GPU skips); app suite — 516 files passed / 2 skipped, 11,081 passed / 1 skipped / 96 todo with one known load-related 20 s timeout flake in `src/lib/physicPaintBridge.test.ts` (passes alone, 212 passed); `pnpm run build` exit 0; `tsc --noEmit` exit 0.

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements — no stubs, fixtures or framework installs were needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Relief reads on dark pigments and thick strokes at high Emboss amplitude (crest glint, shadow floor) | PROJ-14, PROJ-17 | visual/live surface | In Studio, paint a dark pigment; raise Emboss and Light intensity; confirm crests read brighter than the unshaded pigment and shadows keep colour |
| Cmd-held relief erosion — no paint laid, relief digs to a hole; shortcut help wording | PROJ-16 | visual/live surface | Hold Cmd and drag over built relief with a dry brush; confirm the relief digs down and no pigment is laid; check the shortcut help reads "Erode the relief (no paint)" |
| Photo Reference dialog Relief depth row — slider, readout, disabled gate | PROJ-13 | visual/live surface | Open the Photo Reference modal; confirm the Relief depth row (0..100%, default 100%) is enabled only for a converted decal with a Height map and disabled otherwise |
| Decal placement relief shaded under light with paper tooth | PROJ-13 | visual/live surface | Place a converted decal (Height map); confirm its relief shades under the Light panel and the paper tooth shows on thin areas only |
| Shared tooth gate fade: decal/brush tooth full where thin, zero where opaque | PROJ-15 | visual/live surface | Stack opaque placements/strokes; confirm the canvas weave fades to zero where coverage is full and survives where paint is thin |

All automated behaviors otherwise map to passing unit tests in the Per-Task Verification Map.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none were MISSING)
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-19 (automated reconstruction from PLAN/SUMMARY artifacts; 5/5 phase requirement IDs mapped — PROJ-13, PROJ-14, PROJ-15, PROJ-16, PROJ-17; 24/24 tasks carry automated verify; watercolor suite 1,591 passed; app suite 11,081 passed + 1 known timeout flake; `pnpm run build` and `tsc --noEmit` exit 0); 0 gaps.

## Validation Audit 2026-12-19

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
