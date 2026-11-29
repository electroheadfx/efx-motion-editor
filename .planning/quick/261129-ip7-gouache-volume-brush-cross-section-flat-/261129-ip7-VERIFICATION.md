---
phase: 261129-ip7
verified: 2026-11-29T15:58:01Z
uat: failed
reverted: 0de78edf2
status: gaps_found
score: 6/6 must-haves verified
covered_files: [".planning/quick/261129-ip7-gouache-volume-brush-cross-section-flat-/261129-ip7-PLAN.md", ".planning/quick/261129-ip7-gouache-volume-brush-cross-section-flat-/261129-ip7-SUMMARY.md", "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts", "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts", "app/src/components/physic-paint/view/aquarelleParamVisibility.ts", "app/src/components/physic-paint/view/aquarelleRecordState.ts", "app/src/components/physic-paint/view/brushGroupMedium.test.ts", "app/src/components/physic-paint/view/mediumSelection.test.ts", "packages/efx-watercolor/probe/medium-engine/harness.test.ts", "packages/efx-watercolor/probe/medium-engine/probe.ts", "packages/efx-watercolor/probe/medium-engine/run.mjs", "packages/efx-watercolor/probe/medium-engine/volume.mjs", "packages/efx-watercolor/src/playground/Engine.ts", "packages/efx-watercolor/src/playground/bristles.ts", "packages/efx-watercolor/src/playground/edgeBlur.test.ts", "packages/efx-watercolor/src/playground/mediums.test.ts", "packages/efx-watercolor/src/playground/mediums.ts", "packages/efx-watercolor/src/playground/params.test.ts", "packages/efx-watercolor/src/playground/params.ts", "packages/efx-watercolor/src/playground/relief.test.ts", "packages/efx-watercolor/src/playground/scattering.test.ts", "packages/efx-watercolor/src/playground/shaders.ts", "packages/efx-watercolor/src/playground/volume.test.ts"]
covered_digest: "v4:sha256:abc55c6fd4f14a90b0a593254b30b85d143f1dbf29794ae1219b586459c405e7"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "UAT 1 — Volume 0 on a normal stroke (Studio canvas, bristle brush, Medium panel > Paint & reservoir)."
    expected: "Visually identical to the committed build."
    why_human: "Pixel identity at Volume 0 is proven by the probe digests, but a live check that the shipped look did not drift is the artist's eye."
  - test: "UAT 2 — Volume 100 on a light glaze over paper."
    expected: "The stroke core is visibly denser; the hue is preserved (no grey veil)."
    why_human: "K and S lift together is measured (bar 3, k x1.995 / s x1.995), but the perceived colour of the denser core is a visual judgement."
  - test: "UAT 3 — Volume 100 + Emboss 5, then a negative Emboss."
    expected: "The ridge reads rounded (centre thicker), not a flat slab; a negative Emboss carves centre-weighted."
    why_human: "The relief dome and the erode mirror are measured (bars 8/9); the rendered ridge's read is a visual judgement."
  - test: "UAT 4 — Volume 100 over the blue under with Edge blur and Feather on."
    expected: "No transparency, no zebra band, no hue shift; the mark keeps its footprint."
    why_human: "Cover isolation is measured bitwise (bar 5/11) and the feather composition sub-cell is declared SKIPPED on bristle-line; the composition look needs the live composition row."
  - test: "UAT 5 — a second identical stroke at Volume 100."
    expected: "The same dome, no deeper colour."
    why_human: "Film idempotence is measured (bar 10, core 124 rows 0 beyond 1 %); the live second-pass look is a visual judgement."
  - test: "UAT 6 — Fibers on, then Undo/Redo, leave/reopen."
    expected: "The fiber lanes ride the denser core; live = committed = bake."
    why_human: "Surface equality is measured bitwise across postApply/postSettle/postFix; the live UI equality across reopen and bake is a human row."
---

# Phase 261129-ip7: Gouache volume — brush cross-section (flat ↔ rounded) Verification Report

**Phase Goal:** Gouache volume — ONE brush-level cross-section profile (stored per medium) shaping BOTH pigment density (K and S together) and relief thickness.
**Verified:** 2026-11-29T15:58:01Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Live UAT — FAILED and REVERTED (2026-11-29)

The six automated must-haves were verified (6/6), but the artist's live read rejected the law:

- **The core reads as a central line, not a smooth dome.** The profile is built on `|across|` — a V with a cusp on the centre line; at falloff 50 the lift creases at the centre. The twelve bars measured per-row film agreement with that V; no bar measured the centre crease (second difference across the centre), so the perceptual failure could not trip the instrument.
- **With Pickup on, an inverted colour.** The gather applies the volume factor BEFORE the pickup smear: the under's share arrives unscaled while the brush's own K and S are scaled at the core (research assumption A2 was this exact interaction).

**Verdict:** the law is WITHDRAWN — revert `0de78edf2` restores the code tree to `6c66ab22a` (`git diff 6c66ab22a -- packages app` empty). The evidence above remains the record of the automated verification of the withdrawn build, not of the current tree. Any re-attempt needs a cusp-free profile, a crease metric, a pickup-on scene, and its own live UAT.

## Goal Achievement

All twelve probe bars were independently re-derived from the 21 capture JSONs under `/tmp/medium-engine/` (not read from the driver's PASS lines), then the driver was re-run end to end by the verifier on the current tree (sweep `261129-ip7-verify`). Every reading below is the verifier's own recomputation or a command re-run.

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Volume 0 renders byte-identically on every capture surface, and Volume falloff alone never flips the gather program | ✓ VERIFIED | Re-run bar 1 at falloff 0 / 50 / 100 / absent: four digests equal the STEP 0 `vol-base` baseline and all three surfaces' across profiles equal (601 rows) in all four cells. `Engine.featherLawActive()` ORs only `this.params.volume > 0` (Engine.ts:4296); `bindGather` never feeds `volumeFalloff` to the gate (Engine.ts:4436-4438); volume.test.ts pin "gates the extended program on volume > 0 and NEVER on volumeFalloff" passes |
| 2 | At Volume 100 the core film is denser with K and S lifted by the SAME factor, and the visual edge is exactly 1 | ✓ VERIFIED | Bar 3: centre k ×1.9952 / s ×1.9954 (v100), k ×1.3979 / s ×1.3985 (v40); 208 interior rows, K-vs-S worst 0.070 % / 0.045 % (5 rows excluded by the declared 1e-3 control-S readback floor, printed). Bar 6 twin (f0/f50/f100): 210/212/212 rows, 0 failures (worst residual 25.910 % / 11.011 % / 9.136 % — all held by the 1e-5 film floor, |film| max 8.23e-7 / 4.47e-6 / 8.10e-7). Bar 4 rim: 24 nonzero within 1 % (worst k 0.274 %), 752 zero-control rows stay zero. Bar 7 layer commit: postFix core k ×1.9952 / s ×1.9954 |
| 3 | Volume + Emboss reads as a rounded ridge; negative Emboss removes relief with the same centre-weighted dome; Emboss never changes the film | ✓ VERIFIED | Bar 8: relief centre 0.323222 / control 0.162019 = ×1.9950; rim 8 nonzero within 2 % (worst 0.000 %), 380 zero-control rows stay zero. Bar 9: centre removal delta 0.321382 vs rim max 0.000040; film vs the TWO-pass emboss-5 control 225 rows within 1 % (worst 0.000 %) |
| 4 | Cover, coverage, footprint and the one-lerp are untouched | ✓ VERIFIED | Bar 5 PRIMARY: v100 vs v40 cover rows bitwise identical (0 rows differ, max \|d\| 0, support 225 identical); SECONDARY vs neutral 0 rows beyond 1e-5 (max 6.0e-6). Bar 11 over cell reproduces both clauses. Source: `oA = cA * a;` unchanged (scattering.test.ts:636/1468), S term carries `* volume` (644/1471); volume.test.ts expectNotContains forbids `g.coverage *= volume`, `g.alpha *= volume`, `filmFade *= volume`; Gathered struct unchanged (shaders.ts:1445-1451) |
| 5 | A second identical pass keeps the film at the first pass's density (per-dab fixed point); relief printed, never pinned flat | ✓ VERIFIED | Bar 10: core (control cover ≥ 0.999) 124 rows, 0 beyond 1 % (worst 0.429 % at o=18); fringe PRINTED never pinned (101 rows, 80 beyond 1 %); linearity k 224 rows / s 208 rows 0 beyond 3 % vs the volume-0 second pass × the row's twin (worst 0.465 % / 0.139 %); below the 1e-4 delta floor printed (max 5.70e-5 / 9.70e-5); relief printed (0.000000 both passes — the cell carries no emboss) |
| 6 | live = committed = bake and run-to-run determinism hold at Volume > 0, with no rect artefacts at the capture bounds | ✓ VERIFIED | Independent check of the captures: at v100 falloff 0 / 50 / 100 and the `--edge 50` layer cell, the cross-section rows are BITWISE identical across postApply / postSettle / postFix (max \|apply−fix\| 0.000 on cover/k/s/relief). Bar 12: a second run reproduces the four digests, the three surfaces and the volume readout exactly. Volume is a pointwise gather multiplier with no spatial operator and no commit-rect growth, so no rect artefact exists by construction; bar 7 exercises the layer commit path at `--edge 50` |

**Score:** 6/6 truths verified (0 present, behavior-unverified)

### Gate Evidence (personally re-run on the current tree)

| Gate | Command | Result | Verdict |
| --- | --- | --- | --- |
| Volume driver | `node packages/efx-watercolor/probe/medium-engine/volume.mjs --sweep 261129-ip7-verify` | exit 0; `PASS: 21 cells rendered, twelve bars hold`; bar 11 feather sub-cell SKIPPED by declaration with printed rationale | PASS |
| featherNoise driver | `node packages/efx-watercolor/probe/medium-engine/featherNoise.mjs --sweep 261129-ip7-verify-fn` | exit 0; `PASS: 10 cells rendered, six bars hold` | PASS |
| edgeBlur driver | `node packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs --sweep 261129-ip7-verify-eb` | exit 0; `PASS: 35 combinations rendered, nine bars hold`; bar (h) thin core film `75eda4d6` byte-identical, display 0 LSB; bar (i) foot −4.39 px vs −7.10 px, gain 2.71 | PASS |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 46 files, 1244 passed, 8 skipped | PASS |
| Package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 | PASS |
| App suite | `pnpm --dir app exec vitest run` | 467 passed / 2 skipped files; 9919 passed, 1 failed, 1 skipped, 96 todo | PASS except the one pre-existing, out-of-scope pin (below) |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | PASS |
| Volume law pins | `npx vitest run src/playground/volume.test.ts` | 11 passed | PASS |
| Harness pins | `npx vitest run probe/medium-engine/harness.test.ts` | 228 passed | PASS |
| Documented commits | `gsd_run query verify.commits 502814b5f eab562a9d 9cdef0792` | `all_valid: true`, 3/3 | PASS |

Note on the count: the task's "volume 12/12" is the twelve-bar PROBE, not the unit-test count — `volume.test.ts` carries 11 source pins (all passing) and `harness.test.ts` pins the probe harness (228, all passing).

**Pre-existing app failure (proven out of scope):** `app/src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts:118` asserts `expect(layer).toContain('onStrokeEnd(tool)')` while the source at `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx:731` is `onStrokeEnd(tool, smoothRelief)`. The only commit touching that file is `1bf43b285` (feat 261128-pfd), which is an ancestor of the pre-task base `6c66ab22a`; the pin fails in isolation (1 failed / 29 passed) and no quick commit touches either file. Unrelated to this quick.

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/bristles.ts` | `BRISTLE_VOLUME_GAIN = 1` | ✓ VERIFIED | Line 303 with the centre-film-lift doc comment; imported by Engine.ts:34 and used in the bind at Engine.ts:4436 |
| `packages/efx-watercolor/src/playground/shaders.ts` | `volumeProfile` in the SHARED gather body, three uniforms, film / deposit-S / relief arms | ✓ VERIFIED | Uniforms 1271-1276; helper 1437-1443 (`uVolume <= 0.0` early return, `/ uVolumeAnchor`, `exp2(2·b−1)` with the 0.5 skip); film arm 1738-1741 (`g.cA *= volume; g.cB *= volume;` after the fiber block, before the value arm); deposit `float volume = volumeProfile(abs(q.x));` 1813/1934 with `oB` S `* volume` and `oA = cA * a;` unchanged; relief 2010-2011 `o0 = vec4(uAmount * a * volume);`. The snippet is static shared template, so it is present in BOTH the neutral and extended gathers; `Gathered` unchanged; no new render-target channel |
| `packages/efx-watercolor/src/playground/Engine.ts` | Params, DEFAULT_PARAMS, three clamped binds, the `featherLawActive` OR | ✓ VERIFIED | Params 151-152; defaults 190-191 (0 / 0.5); binds 4436-4438 (`clamp(volume,0,1) * BRISTLE_VOLUME_GAIN`, `clamp(volumeFalloff,0,1)`, `BRISTLE_LAYER_EDGE`); gate 4296 |
| `packages/efx-watercolor/src/playground/params.ts` + `mediums.ts` | canonical pair (0 / 50) in DEFAULT_CANONICAL_PARAMS and both medium records | ✓ VERIFIED | params.ts fields 130/136, defaults 196-197, mapping 322-323 (`clamp01(num/100)`); mediums.ts `MediumParamKey` 76-77 after `edgeBlurFalloff`, Watercolor derived from the canonical pair 123-124, acrylic literal 200-201 |
| `packages/efx-watercolor/probe/medium-engine/volume.mjs` + `probe.ts`/`run.mjs` | the declared bars and the four operands | ✓ VERIFIED | Driver re-run, 21 cells, twelve bars; run.mjs 771-772 / 777 / 795 / 806-810 / 944-947; probe.ts 2003 / 2066 / 2071-2073 / 2083 / 2180; harness pins 228 passing |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` + `aquarelleParamVisibility.ts` | bag keys and the Volume / Volume falloff rows (bristle-only, after Edge blur) | ✓ VERIFIED | Bag fields 148-149, keys 200-201 (28-key pin passing), defaults 235-236; rows 218-224 after the Edge-blur pair with `paint: BRISTLE_MEDIA`; visibility test P-A 15 including `volume|volumeFalloff`; Reset through the medium-record spread (AquarelleGlobalsPanel 44-test file green) |

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `Engine.ts` | `shaders.ts` | three binds feed `volumeProfile` in the shared gather at film / S / relief call sites | ✓ WIRED | Engine.ts:4436-4438 bind the uniforms; shaders.ts consumes them at 1738-1741 / 1813 / 1934 / 2010-2011; volume.test.ts pins both directions |
| `params.ts` | `aquarelleRecordState.ts` | canonical pair (0 / 50) through `toEngineParams` clamp01(/100), the bag keys and the records | ✓ WIRED | params.ts 322-323; record fields 148-149 and keys 200-201; medium records carry the pair; the no-operand capture echoes the record pair 0 / 50 (bar 2) |
| `volume.mjs` | `probe.ts` | the four operands drive every bar against `vol-base.json` | ✓ WIRED | Operand readers in run.mjs; `readVolumeOverrides` and the `volumeBlock` spread into BOTH `readLineOverrides` branches (probe.ts 2066-2073); the driver re-run rendered all 21 cells |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| Volume / Volume falloff rows | `volume`, `volumeFalloff` | medium record / per-stroke bag → `toEngineParams` clamp01(/100) → Engine params → `bindGather` uniforms → `volumeProfile` → film cA/cB, deposit S, relief → live/committed/bake surfaces | Yes — the probe captures show the film and S move by exactly the profile factor at v40/v100 and the relief dome at emboss 5 | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Volume 0 byte identity | `node …/volume.mjs --sweep 261129-ip7-verify` | bar 1: four digests equal `vol-base`, all surfaces 601 rows equal | ✓ PASS |
| Feather law untouched | `node …/featherNoise.mjs --sweep 261129-ip7-verify-fn` | 10 cells, six bars | ✓ PASS |
| Edge blur law untouched | `node …/edgeBlur.mjs --sweep 261129-ip7-verify-eb` | 35 combinations, nine bars; thin core `75eda4d6` byte-identical | ✓ PASS |
| Law + harness source pins | `npx vitest run src/playground/volume.test.ts probe/medium-engine/harness.test.ts` | 239 passed (11 + 228) | ✓ PASS |
| Pre-existing lift pin | `npx vitest run src/components/physic-paint/roto/aquarelleLiftEraseContract.test.ts` | 1 failed / 29 passed — pre-existing (provenance above) | ✓ reproduced (out of scope) |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| `packages/efx-watercolor/probe/medium-engine/volume.mjs` | `node … --sweep 261129-ip7-verify` | 21 cells; bars (1)-(12) PASS; bar 11 feather sub-cell SKIPPED by declaration (`--feather` refused on bristle-line at `probe.ts:3483-3487`, not plumbed through `readLineOverrides`; the feather law is covered by featherNoise.mjs) | PASS |
| `packages/efx-watercolor/probe/medium-engine/featherNoise.mjs` | `node … --sweep 261129-ip7-verify-fn` | 10 cells; six bars PASS | PASS |
| `packages/efx-watercolor/probe/medium-engine/edgeBlur.mjs` | `node … --sweep 261129-ip7-verify-eb` | 35 combinations + 2 thin cells; nine bars PASS | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| 261129-ip7 | `261129-ip7-PLAN.md` (frontmatter) | ONE brush-level cross-section profile (stored per medium) shaping BOTH pigment density (K and S together) and relief thickness | ✓ SATISFIED (automated) | Truths 1-6; no REQUIREMENTS.md mapping exists for quick tasks — the requirement lives in the PLAN frontmatter |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` debt markers across all 21 changed files | — | None |
| — | — | No stub returns in the new law/test files; the `return null` matches in `volume.mjs` are the operand readers implementing the additive-operand contract (an omitted operand writes no key) | — | None |
| `packages/efx-watercolor/probe/medium-engine/volume.mjs` | 22-24 vs 48-61 | Header paragraph says the permutation codegen shifts the film "by ~1e-3 absolute", while the operative FINAL CORRECTION and the measured held readings put the ABSOLUTE film shift at 4.5e-6 (max held 4.47e-6) with the declared floor 1e-5; the ~1e-3 figure matches the RELATIVE residual (5.39e-4), not the absolute one | ℹ️ Info | Documentation-only: the operative tolerances use the FINAL numbers, the row set is never narrowed, and no bar reads the stale figure |

### Human Verification Required

1. **Volume 0 identity** — Volume 0 on a normal stroke; expected visually identical to the committed build. Why human: the probe digests prove pixel identity, but the shipped-look confirmation is the artist's eye.
2. **Volume 100 density and hue** — Volume 100 on a light glaze over paper; expected a visibly denser core with the hue preserved (no grey veil). Why human: K/S together is measured; perceived colour is a visual judgement.
3. **Rounded ridge + signed erode** — Volume 100 + Emboss 5, then a negative Emboss; expected a rounded ridge and a centre-weighted carve. Why human: relief values are measured; the rendered read is visual.
4. **Composition over the blue under** — Volume 100 over the blue under with Edge blur and Feather on; expected no transparency, no zebra band, no hue shift, footprint kept. Why human: cover isolation is measured bitwise, but the feather composition sub-cell is declared skipped and needs the live row.
5. **Second pass** — a second identical stroke at Volume 100; expected the same dome, no deeper colour. Why human: film idempotence is measured; the live look is visual.
6. **Fibers + Undo/Redo + reopen** — Fibers on, then Undo/Redo and leave/reopen; expected the fiber lanes ride the denser core and live = committed = bake. Why human: the probe proves surface equality; the live UI equality across reopen is a human row.

### Gaps Summary

None. All six automated must-haves are verified with evidence the verifier re-derived or re-ran: the law sits in the SHARED gather body (both variants), multiplies only `g.cA` / `g.cB` plus the deposit S and the relief thickness, never the cover / alpha / film fade, with no component clamp, no new `Gathered` field and no new render-target channel; Volume 0 is byte-identical (four digests at three falloffs plus absent); K and S lift by the same measured factor with an exact-1 rim; cover rows are bitwise identical between extended cells; the relief dome and the signed erode mirror measure; a second pass is film-idempotent and linear ×P; the three surfaces (postApply / postSettle / postFix) are bitwise equal at Volume 100. The six live UAT rows are recorded as PENDING in both the PLAN and the SUMMARY, and the SUMMARY itself names them as "the remaining gate before the artist signs the cross-section off" — that is the only reason this report is `human_needed` rather than `passed`; no automated must-have is unmet.

Out-of-scope observations re-verified from `deferred-items.md` (not phase gaps): the pre-existing lift-erase source pin (provenance above), the `physicPaintBridge.test.ts` 63-05 flake under full-suite load (it passed in this verification's full run), and the environment note that the app suite resolves the package's gitignored `dist/` (rebuilt during the quick; the volume symbols are present and the app suite is green).

---

_Verified: 2026-11-29T15:58:01Z_
_Verifier: Claude (gsd-verifier)_
