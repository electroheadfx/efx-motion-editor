# Quick 261129-ip7 — Gouache volume: brush cross-section (flat ↔ rounded) — Research

**Researched:** 2026-11-29
**Domain:** efx-watercolor bristle engine (GLSL gather/deposit/relief + TS params/UI)
**Confidence:** HIGH on seams and mechanism; MEDIUM on the GAIN calibration (artist-dialled)

## Summary

The candidate law is sound and its seams exist exactly where it needs them. Three corrections/refinements: (1) the profile must be ONE GLSL function declared in the **shared** `bristleGatherSource` body — present in BOTH variants (the `fiberLane` precedent, shaders.ts:1407), because the four consumer programs are shared text that call it and the neutral consumers are `.replace(BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL)` — and called from three sites — the gather's film fade, `bristleDepositFS`'s S write, and `bristleReliefFS`'s thickness write — not a new `Gathered` field and not a new render target; (2) the permutation gate must be `featherLawActive() || volumeLawActive()` with `volumeLawActive() = params.volume > 0` — `volumeFalloff ≠ 0.5` alone must NOT compile the extended variant (profile is exactly 1.0 at volume 0); (3) the film converges to a per-dab fixed point, so a repeated identical pass is idempotent, but **relief is additive by design** — the probe must pin second-pass film equality without pinning relief flat. Because the gather scales `g.cA/g.cB` *before* the pickup smear mixes toward the snapshot, pickup dilutes the profile toward the under at pickup > 0 (same accepted behaviour as the Fibers lane) — probe both pickup 0 and 100 as controls.

**Primary recommendation:** add `volumeProfile(float acrossAbs)` to the shared gather generator body (both variants — the neutral consumer programs call it, the `fiberLane` precedent), multiply `g.cA/g.cB` at the film fade, mirror the factor on the deposit's S and the relief's `uAmount*a`, gate the extended variant on `params.volume > 0`, and ship `BRISTLE_VOLUME_GAIN = 1.0` in `bristles.ts`. Volume 0 must leave every shipped byte identical.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Cross-section film scaling (K and S) | GPU — extended gather + deposit FS | — | Film lives in the two ink attachments; only the gather knows `across` |
| Cross-section thickness | GPU — relief FS | — | One program serves deposit and signed erode |
| Param/record/UI plumbing | Engine TS + Preact panel | Probe harness | Same checklist as Edge blur (record keys, not Fiber-appended keys) |

## The validated law (build this)

```
// in the SHARED bristleGatherSource body (both variants), beside fiberLane (shaders.ts:1407)
float volumeProfile(float acrossAbs) {
  float u = clamp(acrossAbs / 0.9, 0.0, 1.0);   // BRISTLE_LAYER_EDGE, injected
  float shape = u;                               // uVolumeFalloff == 0.5: skip pow
  if (uVolumeFalloff != 0.5) shape = pow(u, exp2(2.0*uVolumeFalloff - 1.0));
  return 1.0 + uVolume * BRISTLE_VOLUME_GAIN * (1.0 - shape);  // GAIN injected
}
```

- Exactly 1.0 at `u = 1` (the VISUAL edge — `BRISTLE_LAYER_EDGE = 0.9` is documented as "u = 1 at the coverage's visible end", `bristles.ts:283-290`) and outside it (clamp). Centre-line = `1 + volume·GAIN`. Rim stays BASE density/thickness (scope bar honoured: no taper-to-zero).
- Exponent: `volumeFalloff` reuses the ONE map `e = 2^(2b−1)` clamped `[0.5, 2]`, b = falloff/100, JS mirror `edgeFalloffExponent(bias)` `[VERIFIED: packages/efx-watercolor/src/playground/bristles.ts:463-466 — "export function edgeFalloffExponent(bias: number): number { if (!Number.isFinite(bias)) return 1; return clamp(2 ** (2 * clamp01(bias) - 1), 0.5, 2); }"]`. 50 → e = 1 linear; higher → centre-weighted dome; lower → flatter slab. The feather branch already carries the identical inline form and the `0.5` skip (shaders.ts 1054-1140).
- **Never scale `a`, `g.coverage`, or `g.alpha`.** `a = clamp(g.coverage, 0, 1)` is the attenuation weight AND the carried weight AND the cover write — scaling it is the retired alpha-law family (zebra band) `[VERIFIED: .claude/skills/efx-studio-paint/references/edge-transparency.md §5 — "No lateral alpha (rim fade, interior plateau, u^e shape). The artist retired it"].`

### Q1 — FILM arm data flow

1. Gather computes `across` (`q.x`) at shaders.ts:1432, `lateral = abs(across)` at 1515 — the profile input.
2. Film fade block at 1673-1677: `g.coverage = inked * featherFade; g.cA *= filmFade; g.cB *= filmFade; g.alpha *= filmFade;` `[VERIFIED: shaders.ts:1673-1677]`. Insert `g.cA *= volumeProfile(lateral); g.cB *= volumeProfile(lateral);` here (or fold into `filmFade` — one call, same result). This scales carried pigment K in coefficient space; the cover/alpha branches are untouched above it.
3. `bristleDepositFS` mode 0 (carried half) writes `oA = cA * a; oB = vec4(cB * a, uScatter * a * fiberLane(g.nearest, uAlongPx + q.y * uHalfWidthPx));` `[VERIFIED: shaders.ts:1878-1879]`. The K arm rides the already-scaled `cA/cB`; the **S arm must be multiplied by `volumeProfile(abs(q.x))`** — the deposit already recomputes the identical `q` at 1758. K and S together ⇒ same hue, thicker film (KM scaling argument: scaling both K and S scales optical thickness; K alone desaturates to gray — the Fibers live-report, shaders.ts 1873-1877).
4. Mode 1 (attenuation half, `oA = oB = vec4(a)`, 1863-1868) and `bristleCoverFS`/`bristleCoverLayerFS` (1908, 2203) read coverage only — no change, footprint preserved.
5. Pickup consequence: the smear (1769-1861) mixes `cA/cB` toward the snapshot AFTER the gather scaling, so at pickup > 0 the under's share arrives unscaled while the brush's own share (and S) is scaled. This is the fiber precedent (1695-1712 + 1879, UAT-approved 2026-11-28) — document it, probe pickup 0 and 100 as controls.
6. No new render target, no new struct field: `Gathered` carries only `cA, cB, alpha, coverage, nearest` (1414-1420); the profile is recomputed from `q.x` at each site, exactly like `fiberLane` (1407-1412) is called from both the gather and the deposit.

### Q2 — THICKNESS arm

`bristleReliefFS` `[VERIFIED: shaders.ts:1938-1951]` recomputes `q` at 1946 and writes `o0 = vec4(uAmount * a);` at 1950 — change to `o0 = vec4(uAmount * a * volumeProfile(abs(q.x)));`. The function is in scope because the relief FS embeds `${BRISTLE_GATHER}` (1938). Engine: `bristleReliefPass` (Engine.ts:3763-3777) and `bristleReliefErode` (3801-3812) share `this.gatherProgram('bristleRelief')` and the same relief target; only the blend (`(ONE,ONE)` vs `(ZERO, ONE_MINUS_SRC_COLOR)`) and `uAmount` sign differ — the dome erodes symmetrically, as the scope requires. **Relief is additive per dab** (same blend): thickness accumulates across passes by existing law — do not make it idempotent.

### Q3 — Permutation mechanism

Neutral programs are compiled at construction and are literally the pre-change source; law-bearing variants compile lazily in `gatherProgram` `[VERIFIED: Engine.ts:4260-4271 — "if (!this.featherLawActive()) return this.programs[which]!; this.gatherLaw ??= { ... ExtendedFS };"]`. The gate is `featherLawActive()` (4278-4284: drive > 0 || clean < 1 || falloff ≠ 0.5). Add OR `this.params.volume > 0` and rename nothing. Uniforms: bind `uVolume`/`uVolumeFalloff` in `bindGather` (4286+) beside the fiber binds (4406-4416); neutral programs have null locations and bindGather tolerates them. Volume 0 must keep the neutral path even at falloff ≠ 50 (profile is exactly 1.0 — guard on amplitude only). Known risk: any added code in the shared extended source may shift driven-feather codegen ~1 LSB; `featherNoise.mjs` bar 1 pins only slider-20 NEUTRAL digests and driven states are reading-based, so this is a verify/re-baseline item, not a bar break. Do not build a third variant.

### Q5 — Params / records / UI plumbing checklist

| # | File | Site | Change |
|---|---|---|---|
| 1 | `packages/efx-watercolor/src/playground/params.ts` | `AquarelleCanonicalParams` 28-150; `DEFAULT_CANONICAL_PARAMS` 152-185; `toEngineParams` 263-310 | add `volume` (0..100, default 0), `volumeFalloff` (0..100, default 50); engine mapping `clamp01(num(...)/100)` |
| 2 | `packages/efx-watercolor/src/playground/Engine.ts` | `Params` 129-161; `DEFAULT_PARAMS` 163-195 | `volume: 0`, `volumeFalloff: 0.5` |
| 3 | `packages/efx-watercolor/src/playground/mediums.ts` | `MediumParamKey` 50-70; `WATERCOLOR_PARAMS` 89-115; acrylic record 146-190 | two keys (20 → 22); watercolor derives from defaults; acrylic literal `volume: 0, volumeFalloff: 50` |
| 4 | `app/src/components/physic-paint/view/aquarelleRecordState.ts` | interface 70-161; `AQUARELLE_GLOBAL_KEYS` 166-193; defaults 195+ | two interface fields, two keys (26 → 28), defaults 0 / 50 — per-stroke bag is automatic via `snapshotAquarelleRecord` (1084-1119) |
| 5 | `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | row table after Edge blur pair 201-207; comment 166 | two rows in `paint` group after `edgeBlurFalloff`, `paint: BRISTLE_MEDIA`: **Volume** (`volume`, 0..100, default 0) and **Volume falloff** (`volumeFalloff`, 0..100, default 50) |
| 6 | `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | `onReset` 204-215 | **no change** — record spread covers record keys; only the four Fiber keys append extra defaults |

Tests to update (each pins counts): `aquarelleParamVisibility.test.ts` ≈119 `"reproduces the gated row counts: P-A 13, P-W 7, W 5, L 1"` → P-A 15; ≈223 `"holds exactly the twenty-two Matrix 2 rows in order"` → twenty-four; `mediums.test.ts` 68 `"carries exactly the twenty medium keys..."` → twenty-two; `edgeBlur.test.ts` 511 `"adds both keys to the twenty-key medium record"`; `params.test.ts` per-key mapping; `AquarelleGlobalsPanel.test.ts` labels/Reset; `scattering.test.ts` pins fiber's 2 consumers and `expectNotContains(g, 'g.alpha *= fiber;')` — copy that pattern for volume (pin the 3 call sites, forbid `g.alpha *=`/`g.coverage *=`).

### Q6 — What the one-lerp does to a density-scaled film across passes

Per dab, `Engine.bristleInk` runs two blend draws `[VERIFIED: Engine.ts:4482-4498]`: (1) `ink.read` and `fixed` × `(1−a)` via `gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR)`; (2) `ink.read += carried·a` via `gl.ONE, gl.ONE`. Fixed point: ink → carried (S → `uScatter`, per the shader comment 1870-1872 "can never accumulate past uScatter"). With both halves scaled by P, the equilibrium becomes `P·carried` / `P·uScatter` — **a second identical pass converges to the same film (no build-up)**; the probe pins this. The attenuation half is `a` alone — coverage, footprint and edge geometry unchanged. Cover: `cover ← cover·(1−a) + bodyAlpha·g.alpha·a` (`bristleCoverFS`, draw at 4506-4513) — untouched.

### Q7 — GAIN calibration (ASSUMED)

`export const BRISTLE_VOLUME_GAIN = 1.0;` in `bristles.ts` beside `BRISTLE_LAYER_EDGE` (290) — volume 100 → core film exactly ×2. Rationale: the shipped carried absorbance is O(0.2-1.5) in KM space and the display compresses beyond it; ×2 reads as a solid dome without crushing hue (K and S scale together). `[ASSUMED]` default — the artist dials it live; probe a volume sweep 0/25/50/100. Alternative if ×2 reads blown: 0.8.

### Q8 — Probe/test inventory and proposed `volume.mjs`

Existing harness: `probe/medium-engine/run.mjs` (spawns headless render, `/tmp/medium-engine/<gate>.json`), `compare.mjs`, bars scripts `edgeBlur.mjs` (9 declared bars, `--gate edge-blur`), `featherNoise.mjs` (6 bars; bar 1 pins slider-20 neutral digests, driven states are readings), `end-density.mjs`, `end-gap.mjs`, `ridgeEnvelope.mjs`; `baselines/` holds 18 JSONs incl. `neutral-identity.json` and `edge-layer-neutral.json`. Proposed `volume.mjs`, same declared-bars pattern, new `--scenario volume` + operands in `probe.ts` (large: 10.5k lines — planner-scale task):

1. **Neutral identity** — volume 0 digests byte-identical to `neutral-identity.json` cells (the volume-0 capture).
2. **Core/rim film** — at volume 100 over a flat under: centre committed film ≈ (1+GAIN)× the volume-0 control; the silhouette texel equals the control (rim base density; no taper).
3. **Cover isolation** — footprint, cover channel, edge geometry identical to the volume-0 control.
4. **Second-pass idempotence** — paint the same stroke twice at volume 100: committed film equal within 1 LSB (relief may grow — not a failure).
5. **Pickup controls** — pickup 0 and pickup 100 scenes (profile dilution toward the under at high pickup is the accepted fiber-precedent behaviour).
6. **Relief dome** — centre/rim thickness ratio ≈ (1+GAIN) at volume 100; signed-erode scene erodes the dome symmetrically.
7. **Live = committed** — `drawDisplay` vs committed sheet parity (layer merge is pointwise, so the profile survives).
8. **Compatibility** — `featherNoise.mjs` and `edgeBlur.mjs` bars re-run green at volume 0.
Scenes: the artist's recipe — gouache yellow over blue under and same colour over itself, plus blank paper; short stroke at 2048 and the `--band 48` thin cell for the rim read.

### Q9 — Pitfalls (from the shipped-law memory + recent history)

- No lateral alpha / rim fade / interior plateau / `u^e` alpha — the retired law read as a zebra band wherever a stroke crossed a contrasting under (edge-transparency.md §2.2, §5).
- Never scale the cover channel, `g.alpha` or `a` — cover is the base-replacement weight; the Fibers law's `g.alpha *= fiber` is pinned forbidden (`scattering.test.ts`).
- Never a band/display-space mix — the film is coefficient space end-to-end (edge-transparency.md §2.3).
- Do not touch emboss shading (`EMBOSS_GAIN 2.3` / `EMBOSS_SHADE_MAX 1.5`, Engine.ts ~320-336), the one-lerp, stroke-layer merge/display, Edge blur (HEAD `cc35cf54b` — Edge blur now sits after Opacity in the paint group with fail-if-returned pins), Feather noise, capture or bake.
- Do not add a render-target channel or a `Gathered` field — recompute the profile at each consumer (the `fiberLane` pattern).
- Volume 0 must avoid the extended variant entirely (structural bypass, counter-style identity — the `edge-layer-neutral` precedent).
- Adding to the shared extended source risks a ~1 LSB feather codegen shift: re-run `featherNoise.mjs` before/after.
- Volume is not Body or Opacity: Body decides film target opacity and base replacement; Opacity/Edge blur act on the transient layer film; Volume scales the cross-section of the carried film — they compose, never fold.

## Seams table (Q10)

| Concern | File | Symbol / lines | Change |
|---|---|---|---|
| Profile GLSL | `packages/efx-watercolor/src/playground/shaders.ts` | shared `bristleGatherSource` body (both variants); beside `fiberLane` 1407-1412 | ADD one function; inject `BRISTLE_LAYER_EDGE`/GAIN via template |
| Film scale | shaders.ts | gather film fade 1673-1677 | `g.cA *= volumeProfile(lateral); g.cB *= volumeProfile(lateral);` |
| S pairing | shaders.ts | `bristleDepositFS` oB 1879 | multiply the oB.a term by `volumeProfile(abs(q.x))` |
| Thickness | shaders.ts | `bristleReliefFS` 1950 | `o0 = vec4(uAmount * a * volumeProfile(abs(q.x)))` |
| Gate | `Engine.ts` | `gatherProgram` 4260-4271, `featherLawActive` 4278-4284 | OR in `volumeLawActive()` → `params.volume > 0` |
| Uniforms | Engine.ts | `bindGather` 4286-4429 (fiber binds 4406-4416 nearby) | bind `uVolume`, `uVolumeFalloff`; null-safe |
| GAIN | `bristles.ts` | near `BRISTLE_LAYER_EDGE` 290 | `export const BRISTLE_VOLUME_GAIN = 1.0` |
| Params/records/UI | see Q5 table | — | six files + six test files |
| Read-only | shaders.ts | cover 1899-1929, coverLayer 2192-2203, feather law 1054-1140, fiber 1695-1712, display 2898-2927; Engine relief passes 3763-3812, `bristleInk` 4458-4515, `bristleLayerInk` 4612+; stroke-layer composite/merge | no edits |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|---|---|---|
| A1 | `BRISTLE_VOLUME_GAIN = 1.0` (core ×2 at volume 100) is the artist's starting calibration | Q7 | Probe/UAT dial to 0.8 or similar; constant-only change |
| A2 | Pickup diluting the profile toward the under is acceptable (fiber precedent) | Q1 | If refused: move the profile multiply after the smear (deposit-only placement) — a design change, not a seam move |
| A3 | A ~1 LSB codegen shift in the shared extended source is acceptable if feather readings hold | Q3 | Would force a third permutation variant — larger scope |

## Sources

- `shaders.ts`, `Engine.ts`, `bristles.ts`, `params.ts`, `mediums.ts`, `aquarelleRecordState.ts`, `aquarelleParamVisibility.ts`, `AquarelleGlobalsPanel.tsx` — read in repo this session (HIGH)
- `Skill("efx-studio-paint")` + `references/edge-transparency.md` — shipped laws, traps (HIGH)
- `probe/medium-engine/*.mjs`, `baselines/` — harness patterns (HIGH)
- No external packages are installed by this work — Package Legitimacy Audit not applicable.

**Research date:** 2026-11-29
