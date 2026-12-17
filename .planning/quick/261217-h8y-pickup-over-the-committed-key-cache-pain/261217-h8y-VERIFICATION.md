---
phase: 261217-h8y
verified: 2026-12-17T13:00:07Z
status: human_needed
score: 5/6 must-haves verified
covered_files:
  - .planning/quick/261217-h8y-pickup-over-the-committed-key-cache-pain/261217-h8y-PLAN.md
  - .planning/quick/261217-h8y-pickup-over-the-committed-key-cache-pain/261217-h8y-SUMMARY.md
  - packages/efx-watercolor/probe/pickup-collapse/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/spectral.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
covered_digest: "v4:sha256:37e9746a8e47cf37e58974daf4f7e74e3886e55034e59c9cc4a0d3c3cc3518df"
behavior_unverified: 1
overrides_applied: 0
behavior_unverified_items:
  - truth: "The committed base coefficient pair survives clear()/resetSheet() and is re-converted on setUnderlay and on any document (re)allocation."
    test: "With the committed cache bound as the underlay, paint a stroke, call clear() then resetSheet() and paint again; also resize the document, apply a whole-document change and restore a snapshot, painting over the base after each transition."
    expected: "underlayBase survives clear()/resetSheet() (it is outside docTargets()) and is re-created/re-converted after every document (re)allocation; the yellow stroke still picks up the base in every case."
    why_human: "The lifecycle transition needs a live WebGL2 context. vitest has no GL runtime and underlayPickup.test.ts only source-pins the Engine methods (readFileSync), so no test executes clear()/resetSheet()/reallocation after setUnderlay; the probe's app-live arm calls resetSheet() only before setUnderlay()."
human_verification:
  - test: "Live UAT row 1: stamp a reference on a key, then paint a yellow stroke over the stamped image."
    expected: "The yellow stroke picks up the image colours (blend), the same as yellow over blue strokes."
    why_human: "The app-visible blend is the user-side acceptance authority (SUMMARY Live UAT row 1 PENDING); the probe measures the engine surface, not the app view."
  - test: "Live UAT row 2: in the same session, paint blue then yellow and compare pickup with the current behaviour."
    expected: "Same-session blue -> yellow pickup is unchanged."
    why_human: "Visible comparison in the live app is user-side (SUMMARY Live UAT row 2 PENDING)."
  - test: "Live UAT row 3: re-open a key on its committed cache (first visit, blank sheet) and paint the first stroke over the stamped image."
    expected: "The first stroke picks up the committed base image on the key."
    why_human: "The app reopen/committed-cache flow is user-side (SUMMARY Live UAT row 3 PENDING)."
  - test: "Live UAT row 4: capture merge, reload and re-render the key with the stamp; export the document."
    expected: "The stamped image stays through merge/reload/re-render and exports stay stroke-only; probe baselines remain green (already PASS)."
    why_human: "App persistence and visible re-render are user-side (SUMMARY Live UAT row 4 PENDING)."
  - test: "Base lifecycle invariant: with the committed cache bound, paint, then clear()/resetSheet() and paint again; also resize the document, apply a whole-document change and restore a snapshot, painting over the base after each."
    expected: "The yellow stroke still picks up the base after each transition: underlayBase survives clear()/resetSheet() and is re-converted on every document (re)allocation."
    why_human: "The lifecycle transition needs a live WebGL2 context; vitest has no GL runtime and underlayPickup.test.ts only source-pins the Engine methods."
---

# Phase 261217-h8y: Pickup over the committed key cache Verification Report

**Phase Goal:** pickup over the committed key cache — painting on a reference-stamped key blends with the image
**Verified:** 2026-12-17T13:00:07Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Painting a yellow stroke over a reference-stamped key picks up the stamped image colours (blend), the same as yellow over blue strokes. | ✓ VERIFIED | Behavioral (fresh probe, real `WatercolorEngine` in headless Chrome, blank sheet + `engine.setUnderlay(sheet)`): `verif-live-b100` texels 13435, meanRgb [166.2,174.3,80.1], greenShift +8.09 vs Pickup-0 control `verif-zero-b100` greenShift -28.03 (texels 7103, meanRgb [223,195,47.2]) — the yellow film moves toward the base. Code: `bristleCarrierBaseFS` union weights/canvas (shaders.ts:4092-4100), `carrierPass` selects `bristleCarrierBaseFS` when `basePickupActive()` (Engine.ts:5145), base gather/snapshot selection (Engine.ts:5400-5459, 5792-5806). App-visible row 1 pending human UAT. |
| 2 | A committed-base texel reads ALWAYS WET: its wetness is its normalized cover weight only, with the age term treated as 0 — pickup over the cached image works any time on the key. | ✓ VERIFIED | Behavioral: `verif-live-b100-g0` (gap 0) metrics identical to `verif-live-b100` (gap 20000): texels 13435, meanRgb [166.2,174.3,80.1], greenShift 8.09, greenOverBlue 94.25 — the base pickup does not age. Code: `CARRIER_BASE_WETAT` baseWet `min(texture(uBaseB, uv).a * (1.0 - cs) / uBodyFloor, 1.0)` has no age term (shaders.ts:4054-4065); `applyGatherBase` wetAt does the same (shaders.ts:4124-4141); `baseUnionGate` / `baseUnionTarget` union weight (shaders.ts:4169-4182). |
| 3 | Where the live sheet has paint the sheet wins; where it has none the committed base image is the canvas — carrier preview and gather pickup read the same effective canvas (c_eff = c_sheet + c_base*(1 - cover), union weight cs + ba*(1 - cs)). | ✓ VERIFIED | Code: carrier union `w0 = a0 + texture(uBaseB, ...).a * (1.0 - a0)` and effective canvas additions (shaders.ts:4092-4100); snapshot `share = 1.0 - clamp(texture(uCover, vUv).x, 0.0, 1.0)` then `inkA + fixedA + baseA * share` (shaders.ts:4154-4166); gather wetAt sheet `cs = clamp(uSnapB.a)` (shaders.ts:4124-4141). Behavioral: `app-live` pickup PASS (truth 1), `verif-bake-b100` (base in sheet) texels 13674 greenShift -7.95 vs live 13435/+8.09, and `verif-seeded-b100` metrics equal `verif-bake-b100` exactly (re-bake arbiter unchanged). Note IN-01 (clamp consistency only). |
| 4 | With no underlay bound the neutral programs stay selected and every probe baseline (neutral-identity and the medium-engine gate) is byte-identical. | ✓ VERIFIED | Fresh `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` PASS: all 12 compared fields equal — digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, byteLength 262144, width/height 256, opaqueExportMinAlpha 255, visibleAlphaMaxDelta 0, visibleAlphaSamples 1637. Code: `basePickupActive()` requires both `underlayTex` and `underlayBase` (Engine.ts:2301-2303); neutral branches unchanged (`carrierPass` 5145, `gatherProgram` 5337/5368, `bristleSnapshot` 5792-5806); neutral shader exports untouched (source pins pass). Historic bristle baselines outside the gate contract noted below. |
| 5 | Exports and committed captures stay stroke-only — the base read never writes the image into ink/fixed/cover. | ✓ VERIFIED | Static trace: `uBaseA`/`uBaseB` are read-only `texture()` taps bound only in carrier (units 11/12), gather (unit 12, bindGather 5612) and snapshot (units 5/6, bristleSnapshot 5792-5806); the only base-consuming target is `smearCanvas` via `bristleCanvasBaseFS`; `underlayBase` is outside `docTargets()` (Engine.ts:1329) and never bound in export paths; `syncUnderlay` binds the underlay to display only and `drawDisplay` underlayLive branch unchanged (Engine.ts:6461); neutral-identity export fields unchanged (opaqueExportMinAlpha 255). |
| 6 | The committed base coefficient pair survives clear()/resetSheet() and is re-converted on setUnderlay and on any document (re)allocation. | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Present + wired: `underlayBase` outside `docTargets()` (Engine.ts:1329) so clear()/resetSheet() (3225-3276) do not iterate it; `setUnderlay` calls `convertUnderlay()` (2355); all 4 `allocateTargets()` call sites re-convert when `underlayTex !== null` (`createDocument` 1837-1842, `resizeDocument` 1893-1897, `applyWhole` 2023-2027, `restore` 2156-2162); `destroy` releases it (3493-3496). Source pins in underlayPickup.test.ts pass. Partial runtime coverage: probe app-live calls `engine.resetSheet(); engine.setUnderlay(sheet)` (probe.ts:1811-1812) and pickup works — setUnderlay conversion is exercised; survival across clear()/resetSheet() after binding and re-conversion on document reallocation are source-pinned only (no GL runtime in vitest) — see behavior_unverified_items and Human Verification. |

**Score:** 5/6 truths verified (1 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/spectral.ts` | GPU display-to-coefficient conversion GLSL emitter | ✓ VERIFIED | Exists (266 lines); `pigmentFromDisplayGLSL()` at 229-266 emits `uUnderlay`/`oA`/`oB` from PRIMARIES/BASIS/SPECTRAL_EPSILON; wired: imported and consumed at shaders.ts:1 and 4049. |
| `packages/efx-watercolor/src/playground/shaders.ts` | Base conversion/carrier/gather/snapshot permutations + 30 consumer exports | ✓ VERIFIED | Exists (4221 lines); base section 4029-4221 (`baseCanvasFS` 4049, `CARRIER_BASE_WETAT` 4054-4065, `bristleCarrierBaseFS` 4084-4103, `applyGatherBase` 4124-4141, six `BRISTLE_GATHER_BASE*` 4144-4149, `bristleCanvasBaseFS` 4154-4166, `baseUnionGate`/`baseUnionTarget` 4169-4182, 30 base exports 4187-4221). All `.replace()` derivation targets exist verbatim in the neutral sources (no silent no-op); neutral strings untouched; wired into Engine selection/binds. |
| `packages/efx-watercolor/src/playground/Engine.ts` | `underlayBase` lifecycle, base program selection, `uBaseA`/`uBaseB` binds | ✓ VERIFIED | Exists (6594 lines); `underlayBase` 849, `convertUnderlay` 2312-2323, `releaseUnderlayBase` 2326-2331, `setUnderlay` 2333-2356, `basePickupActive` 2301-2303, reallocation hooks 1837-1842 / 1893-1897 / 2023-2027 / 2156-2162, destroy 3485-3496, `carrierPass` 5145 + binds 5237-5239, `gatherProgram` 5337/5368, `baseGatherProgram` 5400-5459, `bindGather` 5612, `bristleSnapshot` 5792-5806. |
| `packages/efx-watercolor/src/playground/underlayPickup.test.ts` | Source-pin suite for the base pickup surface | ✓ VERIFIED | Exists (619 lines); 21/21 tests pass (fresh run). Covers conversion pass, carrier, lifecycle, gather permutations, snapshot, 30 exports, Engine selections. |
| `packages/efx-watercolor/probe/pickup-collapse/probe.ts` | CPU mirror of the base law + five probe scenes | ✓ VERIFIED | Exists (1968 lines); `underlayCoeffsCpu` 301, `baseAlphaAt` 383, `wetAtUV`/tap/gather mirrors, `app-live` scene `resetSheet(); setUnderlay(sheet)` 1811-1812; fresh 5 runs PASS (see Probe Execution). |

Note: the automated `gsd_run query verify.artifacts` returned `{all_passed: false, passed: 0, total: 0, artifacts: []}` (exit 1) because the PLAN's `must_haves.artifacts` are bare strings and the verb skips bare-string entries (positive-evidence floor, #3956) — a plan-format artifact, not a missing or stub artifact. Every artifact was checked manually at the three levels above; all exist, are substantive and are wired.

### Key Link Verification

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `Engine.ts` | `shaders.ts` | setUnderlay -> convertUnderlay draws baseCanvasFS into underlayBase; basePickupActive() selects the base carrier/gather/snapshot variants and binds uBaseA/uBaseB | ✓ WIRED | `import * as S from './shaders'` (Engine.ts:66); `convertUnderlay` binds `S.baseCanvasFS` and draws `underlayBase` (2312-2323); `carrierPass` selects `S.bristleCarrierBaseFS` (5145) and binds `uBaseA` unit 11 / `uBaseB` unit 12 (5237-5239); `baseGatherProgram` selects `S.bristle*Base*` (5400-5459); `bristleSnapshot` selects `S.bristleCanvasBaseFS` and binds `uBaseA` 5 / `uBaseB` 6; `bindGather` binds `uBaseB` 12 (5612). |
| `shaders.ts` | `spectral.ts` | baseCanvasFS interpolates `${HEADER}${pigmentFromDisplayGLSL()}` so the coefficient tables have one source (PRIMARIES / BASIS / SPECTRAL_EPSILON) | ✓ WIRED | `import { displayBasisGLSL, pigmentFromDisplayGLSL } from './spectral'` (shaders.ts:1); `export const baseCanvasFS = `${HEADER}${pigmentFromDisplayGLSL()}`` (shaders.ts:4049); the emitted block uses the tables from spectral.ts. |
| `probe.ts` | `shaders.ts` | the probe CPU mirror implements the same conversion, union weight and always-wet base law as the base shader variants | ✓ WIRED | Probe drives the real `WatercolorEngine` (actual shaders) and mirrors the base law in CPU: `underlayCoeffsCpu` (301) mirrors `pigmentFromDisplayGLSL`; `baseAlphaAt` (383) mirrors the `1 - min(t)` alpha; `wetAtUV`/tap/gather mirrors implement `cs + ba*(1-cs)` with no age term (probe.ts:408, 591-593, 661). Fresh probe metrics confirm the mirror against the engine. |

Note: `gsd_run query verify.key-links` returned `all_verified: false` with detail "Target not referenced in source" for all three links — the verb checks a literal substring of the `to:` path in the `from:` source, and this codebase wires via relative imports (`./shaders`, `./spectral`) and a semantic CPU mirror in the probe, so the literal-path heuristic cannot see them. Manual wiring verification above finds all three WIRED.

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| spectral.ts `pigmentFromDisplayGLSL` | coefficient tables (PRIMARIES / BASIS / SPECTRAL_EPSILON) | spectral.ts tables (`spectralData`) | Yes — same tables as `pigmentFromHex` / display basis | ✓ FLOWING |
| shaders.ts `baseCanvasFS` | `oA`/`oB` | conversion pass sampling `uUnderlay` | Yes — real sRGB -> 7 absorbance coefficients + darkness alpha `1 - min(t)` | ✓ FLOWING |
| Engine.ts `underlayBase` | Target pair (`HALF_FLOAT_RGBA` x2, LINEAR) | `g.target(dw, dh, ...)` drawn by `convertUnderlay` from the texture uploaded in `setUnderlay` | Yes | ✓ FLOWING |
| shaders.ts base carrier/gather/snapshot | `uBaseA` / `uBaseB` | `underlayBase.tex[0..1]` bound in `carrierPass` (11/12), `bindGather` (12), `bristleSnapshot` (5/6) | Yes | ✓ FLOWING |
| probe.ts CPU mirror | `baseTap` / `underlayCoeffsCpu` / `baseAlphaAt` | uploaded underlay bytes (`getImageData`) | Mirror of the same law; compared against engine readbacks | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Base pickup source pins | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/underlayPickup.test.ts` | 21 passed | ✓ PASS |
| Watercolor package suite | `pnpm --filter @efxlab/efx-watercolor exec vitest run` | 59 files, 1504 passed, 8 skipped | ✓ PASS |
| App suite | `pnpm --filter efx-motion-editor exec vitest run` | 497 passed files (2 skipped), 10714 passed, 1 skipped, 96 todo | ✓ PASS |
| Type check | `pnpm --filter @efxlab/efx-watercolor run check` | exit 0 (tsc clean) | ✓ PASS |
| Neutral baseline gate | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` | PASS — 12/12 fields equal (digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, byteLength 262144, opaqueExportMinAlpha 255, visibleAlphaMaxDelta 0) | ✓ PASS |
| Base pickup probe (live / bake / zero / gap-0 / seeded) | 5 fresh `node packages/efx-watercolor/probe/pickup-collapse/run.mjs ...` runs | all verdicts `PICKUP-COLLAPSE CAPTURED`; live greenShift 8.09 > zero -28.03; gap-0 == gap-20000; seeded == bake | ✓ PASS |
| Commits exist | `gsd_run query verify.commits 55f2179b3 045bc9610 81ebc0ea3 39c83d436 5726f7826 d14d6e722 fbe7cc0ee 1f18d8013` | 8/8 valid (`all_valid: true`) | ✓ PASS |
| Debt markers / stub grep | `grep -n -E "TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER"` over the 6 changed files | no matches | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| pickup-collapse live | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label verif-live-b100 --scene app-live --gap 20000 --body 100` | verdict `PICKUP-COLLAPSE CAPTURED`; texels 13435, meanRgb [166.2,174.3,80.1], greenShift 8.09, greenOverBlue 94.25 | ✓ PASS |
| pickup-collapse bake | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label verif-bake-b100 --scene app-bake --gap 20000 --body 100` | verdict `PICKUP-COLLAPSE CAPTURED`; texels 13674, meanRgb [194.3,186.3,72.3], greenShift -7.95, greenOverBlue 114.06 | ✓ PASS |
| pickup-collapse zero control | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label verif-zero-b100 --scene app-live --gap 20000 --pickup 0 --body 100` | verdict `PICKUP-COLLAPSE CAPTURED`; texels 7103, meanRgb [223,195,47.2], greenShift -28.03, greenOverBlue 147.73; live greenShift 8.09 > -28.03 | ✓ PASS |
| pickup-collapse live gap 0 | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label verif-live-b100-g0 --scene app-live --gap 0 --body 100` | verdict `PICKUP-COLLAPSE CAPTURED`; metrics identical to gap 20000 live exactly | ✓ PASS |
| pickup-collapse seeded | `node packages/efx-watercolor/probe/pickup-collapse/run.mjs --label verif-seeded-b100 --scene app-seeded --gap 20000 --body 100` | verdict `PICKUP-COLLAPSE CAPTURED`; metrics equal `app-bake` exactly | ✓ PASS |
| medium-engine neutral-identity | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` | PASS — 12/12 fields equal; byteLength 262144; width/height 256; opaqueExportMinAlpha 255; visibleAlphaMaxDelta 0; visibleAlphaSamples 1637 | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| h8y-01 | 261217-h8y-PLAN.md | Acceptance 1 — a yellow stroke over the stamped image blends with its colours | ? NEEDS HUMAN | Engine evidence ✓: base carrier/gather/snapshot pickup + probe live vs zero (greenShift 8.09 vs -28.03). App-visible live UAT row 1 PENDING (user-side authority). |
| h8y-02 | 261217-h8y-PLAN.md | Acceptance 2 — same-session blue -> yellow pickup unchanged | ? NEEDS HUMAN | Automated evidence ✓: neutral exports byte-identical (source pins + neutral-identity gate 12/12 fields equal); both suites green. Live UAT row 2 PENDING. |
| h8y-03 | 261217-h8y-PLAN.md | Acceptance 3 — re-opened committed-cache key first stroke picks up the base | ? NEEDS HUMAN | Automated evidence ✓: GPU conversion at setUnderlay + Engine wiring + probe app-live (blank sheet + setUnderlay). Live UAT row 3 PENDING. |
| h8y-04 | 261217-h8y-PLAN.md | Acceptance 4 — capture merge/reload/re-render keep the stamped image; exports stay stroke-only; probe baselines green | ? NEEDS HUMAN | Automated evidence ✓: base targets outside docTargets() / lifecycle cleanup, neutral-identity gate PASS, full vitest suites green, seeded == bake. Live UAT row 4 PENDING; lifecycle behavior-unverified (truth 6). |

No orphaned requirements: the quick task has no REQUIREMENTS.md phase mapping; h8y-01..04 are quick-local IDs declared in the PLAN frontmatter and mapped in its requirement map to the four CONTEXT acceptance items.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/Engine.ts` | 4147-4150, 5400-5431 | Code-review WR-01: base surface gather corner/offset permutations are never pre-warmed; trace-start warm compiles the unused neutral corner set while a base is bound; the first sealed corner with a base bound compiles 5 base programs mid-stroke | ⚠️ Warning (non-blocking) | Compile-timing only; does not contradict any must-have. Fix proposed in 261217-h8y-REVIEW.md (add `warmBaseCornerSurfaceGather` / `warmBaseOffsetCornerSurfaceGather`, branch on `basePickupActive()` at the trace-start warm, call defensively in `baseGatherProgram`). |
| `packages/efx-watercolor/src/playground/shaders.ts` | 4092-4100 vs 4161 | Code-review IN-01: carrier base share uses raw `a0`/`a1`/`a2` while snapshot/wetAt clamp cover to [0,1] | ℹ️ Info | Consistency only — cover stays in [0,1] by induction (`target + dst * (1 - a)`), so no current divergence; defensive clamp proposed in the REVIEW. |
| `packages/efx-watercolor/probe/medium-engine` historic baselines | n/a | Two historic bristle baselines (`bristle-round-body0-1080`, `bristle-wet-1080`) fail compare (differing `digestPaper`, missing fields); two consecutive captures differ in `digestPaper` | ℹ️ Info | Pre-existing nondeterminism outside this quick's declared gate contract (PLAN gate = `--gate neutral-identity`, which PASSES); not touched by this quick. |

No debt markers (`TBD` / `FIXME` / `XXX` / unreferenced `TODO` / `HACK` / `PLACEHOLDER`) in any of the six changed files; no stub implementations found (the stubs/placeholders grep returned nothing).

### Human Verification Required

1. **Live UAT row 1 — yellow over stamped reference**
   - **Test:** stamp a reference on a key, then paint a yellow stroke over the stamped image.
   - **Expected:** the yellow stroke picks up the image colours (blend), the same as yellow over blue strokes.
   - **Why human:** the app-visible blend is the user-side acceptance authority (SUMMARY Live UAT row 1 PENDING); the probe measures the engine surface, not the app view.

2. **Live UAT row 2 — same-session blue -> yellow pickup unchanged**
   - **Test:** in the same session, paint blue then yellow and compare pickup with the current behaviour.
   - **Expected:** same-session blue -> yellow pickup is unchanged.
   - **Why human:** visible comparison in the live app is user-side (SUMMARY Live UAT row 2 PENDING).

3. **Live UAT row 3 — re-opened committed-cache key, first stroke**
   - **Test:** re-open a key on its committed cache (first visit, blank sheet) and paint the first stroke over the stamped image.
   - **Expected:** the first stroke picks up the committed base image on the key.
   - **Why human:** the app reopen/committed-cache flow is user-side (SUMMARY Live UAT row 3 PENDING).

4. **Live UAT row 4 — capture merge / reload / re-render; export unchanged**
   - **Test:** capture merge, reload and re-render the key with the stamp; export the document.
   - **Expected:** the stamped image stays through merge/reload/re-render and exports stay stroke-only; probe baselines remain green (already PASS).
   - **Why human:** app persistence and visible re-render are user-side (SUMMARY Live UAT row 4 PENDING).

5. **Base lifecycle invariant (present, behavior-unverified)**
   - **Test:** with the committed cache bound, paint, then `clear()` / `resetSheet()` and paint again; also resize the document, apply a whole-document change and restore a snapshot, painting over the base after each transition.
   - **Expected:** the yellow stroke still picks up the base after each transition — `underlayBase` survives `clear()`/`resetSheet()` and is re-created/re-converted on every document (re)allocation.
   - **Why human:** the lifecycle transition needs a live WebGL2 context; vitest has no GL runtime and `underlayPickup.test.ts` only source-pins the Engine methods (readFileSync). The probe's app-live arm only calls `resetSheet()` before `setUnderlay()`.

No `<human-check>` blocks were present in the PLAN; the items above are the SUMMARY's four user-side live UAT rows plus the behavior-unverified lifecycle truth.

### Gaps Summary

No must-have gaps found. All six must-have truths are present and wired; five are VERIFIED (truths 1-5) and one (truth 6, the clear/resetSheet survival and reallocation re-conversion invariant) is PRESENT_BEHAVIOR_UNVERIFIED — source-pinned only, no test executes the transition at runtime — so the verified score is 5/6 and the phase status is `human_needed` on the four user-side live UAT rows plus the lifecycle check. All five artifacts exist, are substantive and wired; all three key links are WIRED (the automated `verify.artifacts` / `verify.key-links` queries returned negative only because the PLAN artifact list is bare strings and the key-link `to:` paths are wired via relative imports / a semantic CPU mirror, which the literal-path heuristics cannot resolve). Gates re-run independently: underlayPickup 21 passed; efx-watercolor 1504 passed / 8 skipped; app 10714 passed / 1 skipped / 96 todo; tsc clean; neutral-identity PASS 12/12; five fresh probe runs match the executor's recorded metrics exactly; 8/8 commits valid. Non-blocking observations: code-review WR-01 (base surface gather pre-warm) and IN-01 (cover-share clamp consistency), and two stale historic medium-engine baselines outside this quick's gate contract.

---

_Verified: 2026-12-17T13:00:07Z_
_Verifier: Claude (gsd-verifier)_
