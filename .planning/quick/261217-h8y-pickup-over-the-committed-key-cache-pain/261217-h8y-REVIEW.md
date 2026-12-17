---
phase: 261217-h8y-pickup-over-the-committed-key-cache-pain
reviewed: 2026-12-17T12:53:38Z
depth: quick
files_reviewed: 6
files_reviewed_list:
  - packages/efx-watercolor/probe/pickup-collapse/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/spectral.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
findings:
  critical: 0
  warning: 1
  info: 1
  total: 2
status: issues_found
---

# Phase 261217-h8y: Code Review Report

**Reviewed:** 2026-12-17T12:53:38Z
**Depth:** quick
**Files Reviewed:** 6
**Status:** issues_found

## Summary

Reviewed the diff `55f2179b3..5726f7826` (quick 261217-h8y: pickup over the committed key cache): the GPU base-coefficient conversion pass (`pigmentFromDisplayGLSL` / `baseCanvasFS`), the base-aware carrier / snapshot / gather shader permutations in `shaders.ts`, the Engine lifecycle (`underlayBase` allocation, conversion, release, re-conversion on document size change) and program selection (`baseGatherProgram`, `gatherProgram`, `carrierPass`, `bindGather`, `bristleSnapshot`), the probe CPU mirror, and the new `underlayPickup.test.ts` source-pin suite.

No Critical (correctness-breaking or security) issues were found. Verified against the locked decisions and the shipped code: the emitted conversion pass matches `pigmentFromHex` / `reflectance` and the darkness-alpha law (`1 - min(t)` on raw sRGB, same as `rasterAlpha.ts` / `displayFS` mode 4); the union law (`c_eff = c_sheet + c_base * (1 - cs)`, weight `cs + ba * (1 - cs)`) is applied identically across carrier, snapshot, gather wetAt, solid gate and cover target; every `.replace()` derivation targets text that exists verbatim in the neutral source (a silent no-op would have left the derived program neutral — the 70 tests in `underlayPickup.test.ts` + `solidMarker.test.ts` pass and assert the derived content); `underlayBase` is outside `docTargets()` and is freed/re-converted on every document (re)allocation and `destroy`; texture units are within the enforced `MAX_TEXTURE_IMAGE_UNITS >= 16` budget; neutral paths (no underlay bound) are byte-identical and the neutral shader strings are untouched; exports remain stroke-only because the host unbinds the underlay and `basePickupActive()` requires both `underlayTex` and `underlayBase`. `tsc --noEmit` for the package is clean.

One Warning (mid-stroke shader compile regression in the new base-pickup surface path, plus a wasted compile of the neutral corner set while a base is bound) and one Info (cover-share clamp inconsistency between carrier and snapshot) are recorded below.

## Narrative Findings (AI reviewer)

## Critical Issues

None.

## Warnings

### WR-01: Base surface gather corner/offset permutations are never pre-warmed; trace-start warm compiles the unused neutral set when a base is bound

**File:** `packages/efx-watercolor/src/playground/Engine.ts:4147-4150` (warm call site), `packages/efx-watercolor/src/playground/Engine.ts:5400-5431` (`baseGatherProgram` surface branches)
**Severity:** WARNING

**Issue:** The neutral surface path explicitly pre-warms the corner / offset-corner gather permutations at the first live trace (`warmCornerSurfaceGather()` / `warmOffsetCornerSurfaceGather()` at lines 4147-4150, and defensively inside `gatherProgram` at 5344-5357). The comment at lines 5279-5284 states the contract: the one-time compile must land at stroke start "instead of mid-stroke at the first sealed corner; also called defensively from gatherProgram on any dose>0 selection so a corner can never draw with a missing program." The new `baseGatherProgram` has no warm helpers at all: its surface corner / offset / offset-corner branches compile all five base programs (`??=`) lazily at the first dab that reaches them — i.e. mid-stroke at the first corner adoption on exactly the new base-pickup feature.

Worse, when `basePickupActive()` is true the trace-start warm at 4147-4150 still runs `warmCornerSurfaceGather()` / `warmOffsetCornerSurfaceGather()` on the **neutral** sets (`gatherSurfaceCorner` / `gatherSurfaceOffsetCorner`), which that stroke will never select (every `gatherProgram` call routes to `baseGatherProgram` while a base is bound). So the stroke pays a 5-program compile at trace start for programs it does not use, and then pays another 5-program compile mid-stroke for the base corner set it actually uses.

**Fix:** Add base warm helpers mirroring the neutral ones and consult them at the same two sites:

```ts
private warmBaseCornerSurfaceGather(): void {
  this.gatherBaseSurfaceCorner ??= {
    bristleDeposit: this.g.program(S.bristleDepositBaseSurfaceCornerFS),
    bristleCover: this.g.program(S.bristleCoverBaseSurfaceCornerFS),
    bristleRelief: this.g.program(S.bristleReliefBaseSurfaceCornerFS),
    bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceCornerFS),
    bristleMarker: this.g.program(S.bristleMarkerBaseSurfaceCornerFS),
  };
}
private warmBaseOffsetCornerSurfaceGather(): void {
  this.gatherBaseSurfaceOffsetCorner ??= {
    bristleDeposit: this.g.program(S.bristleDepositBaseSurfaceOffsetCornerFS),
    bristleCover: this.g.program(S.bristleCoverBaseSurfaceOffsetCornerFS),
    bristleRelief: this.g.program(S.bristleReliefBaseSurfaceOffsetCornerFS),
    bristleCoverLayer: this.g.program(S.bristleCoverLayerBaseSurfaceOffsetCornerFS),
    bristleMarker: this.g.program(S.bristleMarkerBaseSurfaceOffsetCornerFS),
  };
}
```

At the trace-start warm (Engine.ts:4147-4150), branch on `basePickupActive()` first so the neutral sets are not compiled while a base is bound:

```ts
if (holdTail) {
  const offset = (this.brush.tipOffset ?? 1) !== 1;
  if (this.basePickupActive()) {
    if (offset) this.warmBaseOffsetCornerSurfaceGather();
    else this.warmBaseCornerSurfaceGather();
  } else if (offset) {
    this.warmOffsetCornerSurfaceGather();
  } else {
    this.warmCornerSurfaceGather();
  }
}
```

And in `baseGatherProgram` surface branches, call the base warm helper before returning (defensive parity with `gatherProgram` lines 5344-5357), e.g. `this.warmBaseCornerSurfaceGather(); return this.gatherBaseSurfaceCorner[which];`.

## Info

### IN-01: Cover share to the base is unclamped in the carrier base permutation but clamped in the snapshot (and probe)

**File:** `packages/efx-watercolor/src/playground/shaders.ts:4092-4100` (carrier base `w_i` / `c_eff`) vs `packages/efx-watercolor/src/playground/shaders.ts:4161` (snapshot `share = 1.0 - clamp(texture(uCover, vUv).x, 0.0, 1.0)`) and `packages/efx-watercolor/src/playground/shaders.ts:4055,4131` (wetAt `clamp`); probe mirror `packages/efx-watercolor/probe/pickup-collapse/probe.ts:405,586` (`clamp01`)
**Severity:** INFO

**Issue:** The base share `(1 - cs)` is computed from the raw `a0/a1/a2` samples in `bristleCarrierBaseFS`, while the snapshot `share` and both wetAt blocks clamp the sheet cover to `[0, 1]` first. Today this cannot diverge: the cover write is `target + dst * (1 - a)` with `target <= a <= 1`, so cover stays in `[0, 1]` by induction, and the probe `wetAtUV` additionally clamps `coverRaw` where the shader does not. This is a consistency-only observation, not a current misbehavior; if the cover channel ever gains a path that can exceed 1 (e.g. a new blend), the carrier would subtract from the base coefficients while snapshot and wetAt saturate.

**Fix:** For defensive parity, clamp the tap covers once in the carrier base derivation and reuse them:

```glsl
float a0 = clamp(texture(uCover, pos - tapUv).x, 0.0, 1.0);
// same for a1, a2 — then the union weight and (1.0 - a) shares agree with the snapshot
```

(Or, if raw taps are required for byte-identical neutral math, keep the neutral carrier untouched and only clamp in the base derivation via the existing `.replace()` for the `float a0 = ...` lines.)

---

_Reviewed: 2026-12-17T12:53:38Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
