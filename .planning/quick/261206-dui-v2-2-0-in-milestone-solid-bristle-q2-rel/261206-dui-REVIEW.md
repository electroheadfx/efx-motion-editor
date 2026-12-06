---
phase: 261206-dui
reviewed: 2026-12-06T10:19:38Z
depth: quick
files_reviewed: 9
files_reviewed_list:
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/liveSeed.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/surfaceLaw.test.ts
findings:
  critical: 0
  warning: 1
  info: 3
  total: 4
status: issues_found
---

# Phase 261206-dui: Code Review Report

**Reviewed:** 2026-12-06T10:19:38Z
**Depth:** quick
**Files Reviewed:** 9
**Status:** issues_found

## Summary

Reviewed quick 261206-dui (Solid Bristle Q2 response-gated relief surface) against its focal contracts. Verified: the neutral generated shader arms are byte-identical by construction (every surface fragment emits `''`; the neutral `embossBlock` is the shipped text verbatim; `${surfaceHelpers}`/`${paperTint}`/`${glint}` insertions reproduce the prior newlines), the surface gather is a single-line tooth permutation built from the extended text, `uPaper` takes the free gather unit 11 with `css / uSheet == uv` aligning to the display paper sampling, missing uniform locations are null no-ops on the neutral/extended programs, the sheet-sticky `surfaceLaw` lifecycle matches the plan pins (one set in `beginBristles`, two drops in `clear()`/`resetSheet()`, carried by `SheetSnapshot` only), the surface programs compile lazily on first draw, `compare.mjs`'s `digestRelief` block is additive and same-session-only, and the shader math reproduces `study-src/renderer.js:47-145` (surf/paintPx, ±1/±2 px normals with 1.2/1.8 gains and 0.8 mix, groove radii 3/7 with light bias and /j weights, shade lift 0.7, cavity 0.07×2, clamp [0.55, 1.45], hue-tint power, paper tint/shade, 33-shine Blinn on `uSpecHalf`) with one divergence below. One Warning and three Info items found; no Critical issues. The known G5 plan-gate instrument defect is excluded per instruction, and no committed baselines were written.

## Warnings

### WR-01: Surface shade and glint ignore `uLightIntensity` — the light-intensity control goes inert on Solid Bristle sheets

**File:** `packages/efx-watercolor/src/playground/shaders.ts:2974` (glint at `3053-3054`; shipped reference at `2995`/`3014`)
**Issue:** The surface arm swaps out the shipped emboss block and with it the `uLightIntensity` factor. The neutral law multiplies both `litDelta` (line `2995`) and `specDelta` (line `3014`) by `uLightIntensity`, so intensity 0 renders unshaded everywhere else. The surface arm keeps `uLightAzimuth`/`uLightElevation` (L at `2934-2937`) but computes `shade = 1.0 + 0.7 * (diff - L.z)` (`2974`) and the glint (`3053-3054`) with no intensity term. PLAN Task 2 B(2) names the shipped `uLightAzimuth/uLightElevation/uLightIntensity` uniforms as the surface's light, and CONTEXT D-4 says the sheet's `LightSettings` drive it. Because `surfaceLaw` is sheet-sticky, an entire solid sheet stays lit at intensity 0 while every other sheet goes unlit, the LightSettings intensity slider becomes a no-op on that sheet, and every export mode (0/1/2/3) diverges the same way.
**Fix:** Fold intensity into the study delta (the exact-zero flat-field identity is preserved: `diff - L.z` is still exactly 0, and 0 × intensity is 0):
```glsl
// replace line 2974
shade = 1.0 + 0.7 * uLightIntensity * (diff - L.z);
```
```glsl
// replace lines 3053-3054
float specT = max(0.0, pow(max(dot(nSurf, uSpecHalf), 0.0), 33.0) - pow(uSpecHalf.z, 33.0)) * uLightIntensity;
col += specT * 0.06 * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 - uFlat);
```
Alternatively, if the omission is deliberate, record it in the SUMMARY and pin it — but the current text claims the shipped light drives the surface.

## Info

### IN-01: The surface-layer glint gates coverage on the committed sheet's `uCover`, not the layer union `coverRead`

**File:** `packages/efx-watercolor/src/playground/shaders.ts:3052` (union read at `2896-2898`)
**Issue:** `covT` reads `texture(uCover, uv).x` in both surface variants, while the layer variant's committed coverage is `coverRead` (`1 − (1 − cover_S)(1 − layerAeff)`, used by the underlay at `3225`). While an Edge stroke's dabs live in `layerFilm`, `uCover` still carries only the pre-stroke sheet, so a live mode-0 draw (non-compositor engine, `layerLive` true, `surfaceLaw` true) shows the surface without the glint and the glint pops in at merge. Studio's live compositor returns at `3191` (mode 4) before the paper section, so Studio never reaches it — but the engine is shared with the editor, where `compositorLayer` is false.
**Fix:** Use the same union expression the underlay uses: `float covT = ${coverRead};` (in scope after `${layerMix}`).

### IN-02: `surfaceLaw` survives undo of the first Solid Bristle stroke and is absent from `DocumentSnapshot.restore()`

**File:** `packages/efx-watercolor/src/playground/Engine.ts:4126` (set); `2749`, `2778` (drops); `1714` (SheetSnapshot only)
**Issue:** History travel restores pigment layers but not the flag, so undoing the stroke that set `surfaceLaw` leaves the sheet re-lit by a surface whose paint is gone, until `clear()`/`resetSheet()`. `restore(DocumentSnapshot)` likewise cannot re-establish the flag from a saved document (recorded in the SUMMARY). Both are deliberate, plan-accepted (D-1) gaps mirroring the pre-existing `bristleContent` behavior, pinned by `surfaceLaw.test.ts`; noted so a later reviewer does not mistake them for drift.
**Fix:** None required for this quick. If revisited, carry the flag on `DocumentSnapshot` and drop it on history travel.

### IN-03: The surface-consumer composition pin is tautological against the implementation expression

**File:** `packages/efx-watercolor/src/playground/surfaceLaw.test.ts:488-490`
**Issue:** `expect(surfaceConsumer).toBe((extended ?? '').replace(gatherFS(), surface))` recomputes the exact `.replace` production performs, from the same runtime exports, so it can only catch a typo inside the export line itself — not a production drift (e.g., composing from a different base or a second replace). The content pins at `491-492` (surface height present, shipped line absent) and the one-tooth-line pin at `454` carry the real coverage; this check is weaker than its "composed via one replace" label reads.
**Fix:** Keep the content pins; optionally compare against a literal-derived base (a frozen pre-change gather string) or drop the tautological equality.

---

_Reviewed: 2026-12-06T10:19:38Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
