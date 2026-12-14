---
phase: 261206-gjh-v2-2-0-in-milestone-solid-bristle-q2b-co
reviewed: 2026-12-06T13:11:57Z
depth: quick
files_reviewed: 24
files_reviewed_list:
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - app/src/assets/brush-tips/bristle-solid.mask
  - app/src/assets/brush-tips/manifest.json
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/lib/brushLibrary.test.ts
  - app/src/stores/aquarelleBrushCatalog.test.ts
  - app/src/stores/builtinBrushTips.test.ts
  - app/src/stores/builtinBrushTips.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - packages/efx-watercolor/src/playground/emboss.test.ts
  - packages/efx-watercolor/src/playground/lastTouch.test.ts
  - packages/efx-watercolor/src/playground/liveSeed.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - scripts/gen-bristle-solid-mask.mjs
findings:
  critical: 1
  warning: 2
  info: 4
  total: 7
status: issues_found
---

# Phase 261206-gjh: Code Review Report

**Reviewed:** 2026-12-06T13:11:57Z
**Depth:** quick
**Files Reviewed:** 24
**Status:** issues_found

## Summary

Adversarial review of the Solid Bristle Q2b corrective quick. The core marker plumbing holds up under tracing: the 7-entry history pool-0 formats, `snapshotLayers()` views, and `travel()` pool-0 map are consistent (marker sixth, cover seventh) in every direction; `readHalf` returns a fresh buffer so the probe's `digestMarker` aliasing is safe; all shader string interpolations are compile-time constants (no injection surface); the guarded divisions (`bodyAlpha`, `slbCover`, study normalization `max(gtotal, 1e-4)`, `uSolidGain` clamp) have no NaN path; and texture units 0-15 are disjoint (`edgeBlurUniforms` is scalar-only). Two real defects were found in the new surface law: an undo-after-clear desync that silently drops the entire Solid Bristle look (Critical), and a fallback-path wrong-channel write that breaks direct-vs-layer twin parity on machines without per-buffer blend (Warning), plus a flat-mode neutrality regression reachable via `readFlat()` (Warning). The generator script, manifest ordering, and app-side catalog count updates are clean.

## Critical Issues

### CR-01: Undo after Clear leaves nonzero marker bytes with `markerContent = false` — the Solid Bristle surface look disappears

**File:** `packages/efx-watercolor/src/playground/Engine.ts:2896-2951` (travel), `Engine.ts:2797-2820` (clear), `Engine.ts:5068-5074` (beginStep/currentMeta)
**Issue:** `clear()` is a regular history step: `protectHistory(0, everPainted, snapshotLayers())` saves the marker tiles (snapshotLayers includes the marker pair sixth), then sets `this.markerContent = false`. Undo of that step runs `travel()`, whose pool-0 map restores the marker pair's bytes (`[[inkA],[inkB],[wet],[relief],[lastTouch],[marker],[cover]]`, line 2917-2920) but never restores or re-derives `markerContent` — the `StepMeta` recorded by `beginStep`/`currentMeta()` carries only `wetAgo/wetPeak/active/painted/doc`. Result: after painting with bristle-solid, pressing Clear, then Undo, the restored marker texture is nonzero but `markerContent` stays `false`, so `drawDisplay`'s `solidPick` (line 5304) is false (no live layer either) and the sheet renders through the neutral `displaySurfaceFS` — the entire study shade/hue/paper term of the restored strokes vanishes until a new solid dab or a boundary undo. The shipped `bristleContent` flag has the same stale-flag shape (its consequences — edge darken, film blur — likewise don't come back on undo), so this is a pre-existing pattern that the new flag inherits, but for markerContent the consequence is the whole surface law, not a subtle edge term.
**Fix:** Carry the flags in `StepMeta`: add `bristleContent` and `markerContent` to `currentMeta()`/`beginStep()` and `travel()`'s meta restore, mirroring how `wet`/`doc` restore flags from `res.meta`. If meta plumbing is undesirable, re-derive at boundaries: after a boundary undo/redo, sample the restored marker texture (`hasNonzeroTex`) instead of trusting the step record — but note the same treatment is then owed to `bristleContent`.

## Warnings

### WR-01: `bristleLayerInk` fallback arm writes the body-weighted cover into the law texture — only fragment output 0 exists on a view FBO

**File:** `packages/efx-watercolor/src/playground/Engine.ts:4890-4898`
**Issue:** The extension arm (4882-4889) correctly programs per-buffer blends: `blend(0, ONE, ONE_MINUS_SRC_ALPHA)`, `equation(1, MIN)`, `blend(2, ONE, ONE_MINUS_SRC_ALPHA)`, then one MRT draw of `bristleCoverLayerFS`. The fallback arm (no core `blendFunci`/`OES_draw_buffers_indexed`) instead draws the SAME 3-output program three times via `drawView(layerFilm, i, rect)`. A view FBO attaches texture `i` to `COLOR_ATTACHMENT0` only (`gl.ts:107`), so only fragment output location 0 lands — meaning attachment 2 (the surface law) receives `o0 = vec4(a * uCoverTarget * g.alpha, 0, 0, a)` (the cover payload) instead of the intended `o2 = vec4(g.alpha, 0, 0, g.alpha)` (shaders.ts:2339). The law texture then carries the per-dab opacity factor `a·uCoverTarget`, violating the documented invariant ("the opacity factor must not enter the law") and diverging from the direct-stamp twin `bristleMarkerFS` (o0 = raw `g.alpha`). Additionally the attachment-1 (lateral) fallback draw is dead — lateral was retired 2026-11-27. This is rare in practice (Chrome/Electron expose the extension, so the probe gates and the studio never exercise the fallback), which is exactly why no test saw it.
**Fix:** In the fallback arm, bind the single-output `bristleMarkerFS` (same gather/cull path, `o0 = vec4(g.alpha, ...)`) with `bindGather` + `FUNC_ADD` + `blendFunc(ONE, ONE_MINUS_SRC_ALPHA)` for the attachment-2 draw, mirroring `bristleInk`'s direct stamp (4717-4727). Drop the deceased attachment-1 fallback draw, or draw a single-output MIN pass if the lateral texture must keep its reset value.

### WR-02: `paperTint` study delta is not `uFlat`-gated — reading a solid-painted sheet as flat changes its colour

**File:** `packages/efx-watercolor/src/playground/shaders.ts:3145-3153`
**Issue:** Every other study term in `displaySource` is gated (`hueTint` at 3130-3142 requires `uFlat < 0.5 && solidW > 0.0 && …`; glint at 3157-3168 carries a `(1.0 - uFlat)` factor; the emboss study block at 3035 is `uFlat`-gated), but the paper term at 3151 is not:
`paperCol *= 1.0 + solidW * uSolidGain * ((0.976 + 0.035 * paper.g) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0);`
At `uFlat = 1` the study blocks never run, so `shade == 1` (neutralShade) and `occ == 0`, leaving a nonzero delta `solidW · uSolidGain · (0.035·paper.g − 0.024)` — up to ~1.1 % per unit gain at typical paper green, and larger at study gain > 1. The comment at 3144-3150 claims "At uFlat 1 the paper keeps its shipped tint", which is false. This is reachable: `readFlat()` (`Engine.ts:2008-2012` → `readback(true)` at 3019-3022, `MODE.paper`) renders any sheet with `markerContent` through this path, breaking the readFlat contract that flat areas read as one colour.
**Fix:** Multiply the delta by `(1.0 - uFlat)`:
```glsl
paperCol *= 1.0 + (1.0 - uFlat) * solidW * uSolidGain * ((0.976 + 0.035 * paper.g) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0);
```
and add a flat-neutrality pin to `solidMarker.test.ts` (the current study-token pin at line 272 should then be updated to the gated literal).

## Info

### IN-01: `restoreSheet` overwrites the uploadWhole re-derivation with the record's flag

**File:** `packages/efx-watercolor/src/playground/Engine.ts:1781`
**Issue:** `uploadWhole` re-derives `markerContent` from the uploaded bytes (1666-1676, `mk[i] !== 0`) and the pins at `solidMarker.test.ts:451-457` assert that "never trusts the record flag" behaviour — but `restoreSheet` immediately overwrites it at 1781 with `this.markerContent = s.markerContent;`. Benign in-build (in-memory records are self-consistent), but the two pins describe contradictory laws, and a future persisted-record path would resurrect the flag desync. Either drop the overwrite (trust the re-derivation) or document why the record wins.
**Fix:** Delete `this.markerContent = s.markerContent;` and let the uploadWhole re-derivation stand, or align the comment at 451 to state the overwrite is intentional.

### IN-02: `markerContent = true` set before the empty-rect early return

**File:** `packages/efx-watercolor/src/playground/Engine.ts:1453-1457`
**Issue:** `mergeStrokeLayer` sets `this.markerContent = true;` at 1453, then returns early at 1456-1457 if the expanded rect is empty — so a merge that wrote nothing can still flip the flag. Harmless in practice (an empty merge leaves zero marker bytes, and neutral output at `solidW = 0` matches the unflagged program's output), but the flag then means "a solid merge happened" rather than "the marker texture may be nonzero", weakening its invariant.
**Fix:** Move the assignment below the empty-rect guard.

### IN-03: Stale comments — "ONLY document-sized addition" and the openLayer reset doc

**File:** `packages/efx-watercolor/src/playground/Engine.ts:740-741`, `Engine.ts:1227-1230`
**Issue:** Line 740-741 still says lastTouch is "the medium engine's ONLY document-sized addition", but the marker pair (743-750) is now a second document-sized allocation. Separately, `openLayer`'s doc comment (1227-1230) says the film resets to "cover 0, lateral 1" but `strokeLayerClearFS` also zeroes attachment 2 (law), the channel this quick adds a consumer for.
**Fix:** Update both comments; the reset law is now "cover 0, lateral 1, law 0".

### IN-04: Retired lateral attachment still allocated and written (pre-existing)

**File:** `packages/efx-motion-editor/packages/efx-watercolor/src/playground/Engine.ts:1206-1224` (layerFilm), `shaders.ts:2298-2340` (o1)
**Issue:** `layerFilm`'s attachment 1 (lateral) has had no consumer since the 2026-11-27 retirement, yet it is still allocated (counted in the 42 B/px figure) and written by every ink pass (o1 in `bristleCoverLayerFS`). Pre-existing, not introduced by this quick, but the quick adds a third attachment to the same target without revisiting the dead one.
**Fix:** Out of scope for a fix here; record as a follow-up cleanup candidate (drop attachment 1 from layerFilm and its writes).

---

_Reviewed: 2026-12-06T13:11:57Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
