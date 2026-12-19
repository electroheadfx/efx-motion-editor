---
phase: 67-decal-relief-paper-grain
plan: 01
subsystem: watercolor-display-shader
tags: [glsl, watercolor, emboss, relief, light-response, export-mode, tdd, shader-source-scan]
requires: []
provides:
  - "displaySource emboss/light law: EMBOSS_STRIDE 2.0 two-texel taps, EMBOSS_SHADE_FLOOR 0.35 clamp, additive crestGlint after hue tint, mode-4 neutral guard + lit-derived straight alpha, litLinear neutral condition — emitted identically into displayFS, displayLayerFS, displaySurfaceFS and displaySurfaceLayerFS"
  - "lightResponse.test.ts: source-scan pins of the PROJ-14/PROJ-17 emboss/light law, pure-TS numeric mirrors (floor 0.35, cap 1.5, uFlat 1 neutrality, flat-field zero, grazing-vs-high elevation contrast, 90-degree neutral) and the mode-5 relief shade export contract"
  - "Relief shade export: shader uMode 5 encodes shade (R, neutral byte 128) and crestGlint (G), out-of-sheet returns 128/255 red; Engine ExportBackground/MODE gains reliefShade = 5; app AquarelleExportBackground mirrors it"
affects:
  - 67-02
  - 67-05
  - 67-07
actuals:
  tokens: 13670
  tasks: 2
  commits: 5
plan_head_before: 5fb7415ad34c6e66e037eb58ece76dda33deff3b
plan_head_after: f9e2aeaa29a6c2979b6a1da2d030a9abf853451a
tech-stack:
  added: []
  patterns:
    - "One displaySource template emits the emboss law and the mode-5 export into all four display variants so live, committed and baked re-render agree by construction"
    - "Neutral identity by condition: legacy byte paths stay exact under shade == 1.0 && crestGlint == 0.0 (mode-4 guard and litLinear)"
    - "Source-scan pins report the missing literal in the assertion message instead of dumping the shader source"
key-files:
  created:
    - packages/efx-watercolor/src/playground/lightResponse.test.ts
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/emboss.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - app/src/components/physic-paint/engine/aquarelleEnginePort.ts
key-decisions:
  - "The Blinn sheen leaves the multiplicative shade sum: crestGlint = specDelta * (1.0 - uFlat) is added as vec3(crestGlint) to lit after the hue tint, so crests exceed the EMBOSS_SHADE_MAX 1.5 cap while the EMBOSS_SHADE_FLOOR 0.35 keeps shadows legible (D-16, D-17, PROJ-14)."
  - "The central difference widens to two document texels (EMBOSS_STRIDE 2.0) in both the neutral and surface arms — same five relief taps, ten samplers and two normalizes; flat field still gives n = (0,0,1) and delta exactly 0 (D-18, D-22)."
  - "Mode 4 keeps the shipped pigment reconstruction byte-identical under the neutral guard shade == 1.0 && crestGlint == 0.0 and derives straight alpha from lit via litMin subtraction otherwise; the surfaceMode4 fragment is deleted and one shared guard serves all four variants (D-19, D-22)."
  - "reliefShade is a closed export background: shader uMode 5 early-returns R = floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0, G = clamp(crestGlint, 0.0, 1.0), B 0, A 1; out-of-sheet texels return 128/255 red; Engine MODE maps reliefShade to 5 and the app port union mirrors it (PROJ-14, D-19)."
  - "DEFAULT_LIGHT (125/75/2), the Light panel ranges and the physical Lambert response are unchanged; no new sampler, uniform or dependency is added (D-20, D-21)."
patterns-established:
  - "Shared display law: EMBOSS_STRIDE, EMBOSS_SHADE_FLOOR, crestGlint and the mode-5 export live in the single displaySource template so every display variant carries identical literals."
  - "Neutral condition guards (shade == 1.0 && crestGlint == 0.0) preserve byte-exact legacy paths for mode 4 and litLinear while carrying the lit response everywhere else."
requirements-completed: [PROJ-14, PROJ-17]
coverage:
  - id: D1
    description: "displaySource emboss law: two-texel EMBOSS_STRIDE 2.0 taps, EMBOSS_SHADE_FLOOR 0.35 shade clamp and additive crestGlint after the hue tint, identical in all four display variants"
    requirement: PROJ-14
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#declares EMBOSS_STRIDE 2.0 and EMBOSS_SHADE_FLOOR 0.35 beside EMBOSS_SHADE_MAX"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#reads the four central-difference taps two document texels out in every variant"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#clamps the shade at the 0.35 floor and rides the sheen as the additive crest glint"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#adds the crest glint after the hue tint and keeps the glint out of the shade sum"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidMarker.test.ts#emits every study token in both surface variants"
        status: pass
    human_judgment: false
  - id: D2
    description: "Exact neutral identities: flat field gives n = (0,0,1) and delta exactly 0, uFlat 1 zeroes the lit delta and glint, mode-4 neutral guard keeps the shipped lines, litLinear stays rgb on the neutral condition"
    requirement: PROJ-17
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#a flat field gives n = (0,0,1) and delta exactly 0 at any intensity"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#uFlat 1 yields shade exactly 1 and glint exactly 0"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#wraps the shipped mode-4 lines in the neutral guard with the lit-derived else"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/emboss.test.ts#shades once in pigment space before the early returns, and mode 4 derives alpha from the unshaded reconstruction"
        status: pass
    human_judgment: false
  - id: D3
    description: "Physical Lambert elevation contrast: grazing elevation raises |delta| on a fixed slope over high elevation, 90 degrees is neutral, shade clamps at 0.35/1.5"
    requirement: PROJ-17
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#grazing elevation raises |delta| on a fixed slope over the high elevation"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#elevation 90 puts L = (0,0,1) and delta exactly 0 on a flat field"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#clamps the shade at the 0.35 floor and the 1.5 cap"
        status: pass
    human_judgment: false
  - id: D4
    description: "Relief shade export mode 5: R encodes shade around the neutral 128 byte (1.0→128, 0.35→45, 1.5→192), G the crest glint, out-of-sheet texels return 128/255 red, Engine MODE.reliefShade = 5 and the app port union mirrors reliefShade"
    requirement: PROJ-14
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#early-returns the encoded shade and crest glint in all four display variants"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#returns the encoded neutral 128 byte for out-of-sheet texels and keeps the compositor clear"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#Engine maps reliefShade to mode 5 and ExportBackground carries the member"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#encodes shade 1.0 as byte 128, floor 0.35 as 45 and cap 1.5 as 192"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/lightResponse.test.ts#mirrors reliefShade in the app port union"
        status: pass
    human_judgment: false
duration: 7 min
completed: 2026-12-19
status: complete
---

# Phase 67 Plan 01: Relief, Grain & Light Response Emboss Law and Relief Shade Export Summary

**displaySource now reads a stride-2 emboss normal with a 0.35 shadow floor and additive white crest glint, keeps every neutral identity exact through conditional legacy guards, and exports the encoded shade/glint channels through a new reliefShade mode 5 across the shader, Engine and app port**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-19T10:02:34Z
- **Completed:** 2026-12-19T10:09:34Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Added `EMBOSS_STRIDE = 2.0` and `EMBOSS_SHADE_FLOOR = 0.35` beside `EMBOSS_SHADE_MAX`; both emboss arms (neutral and surface) read their four central-difference taps two document texels out (`uTexel * EMBOSS_STRIDE`), keeping the five relief taps, ten samplers and two normalizes unchanged (D-18, T-67-03).
- Split the Blinn sheen out of the multiplicative shade: `shade = clamp(1.0 + litDelta * (1.0 - uFlat), EMBOSS_SHADE_FLOOR, EMBOSS_SHADE_MAX)` and `crestGlint = specDelta * (1.0 - uFlat)`, then `lit += vec3(crestGlint);` after the hue tint, so crests lift past the unshaded pigment and the 1.5 cap while shadows never crush below 0.35 (D-16, D-17, PROJ-14).
- Kept every neutral identity exact: `litLinear = shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit)`; mode 4 wraps the shipped pigment lines in `if (shade == 1.0 && crestGlint == 0.0){ ... } else { float litMin = ...; o = vec4(clamp(lit - vec3(litMin), 0.0, 1.0), clamp(1.0 - litMin, 0.0, 1.0)); }` with the `surfaceMode4` fragment deleted, so one shared guard serves all four variants (D-19, D-22).
- Added shader `uMode == 5` early return encoding shade in R (`floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0`, neutral byte 128) and crest glint in G, with out-of-sheet mode-5 texels returning `vec4(128.0 / 255.0, 0.0, 0.0, 1.0)`; Engine `ExportBackground` gains `'reliefShade'`, `MODE` gains `reliefShade: 5`, and the app `AquarelleExportBackground` union mirrors it (PROJ-14, D-19).
- Created `lightResponse.test.ts` with 18 tests: source-scan pins for the new law literals across all four display variants, pure-TS numeric mirrors (floor/cap, uFlat 1 neutrality, flat-field zero, grazing-vs-high elevation contrast, 90-degree neutral), the mode-5 export pins, and the numeric encoding proof (128/45/192 bytes, range [0,1]); updated emboss, solidMarker and scattering pins to the new law text without loosening any assertion.

## Task Commits

Each task was committed atomically (TDD RED → GREEN):

1. **Task 1 (RED): End-to-end emboss/light response law** - `c1635d4b1` (test)
2. **Task 1 (test fix): drop bogus variant-name assertion in stride test** - `99308b89e` (test)
3. **Task 1 (GREEN): End-to-end emboss/light response law** - `2d3c69f0e` (feat)
4. **Task 2 (RED): Relief shade export mode** - `c5b824fb2` (test)
5. **Task 2 (GREEN): Relief shade export mode** - `f9e2aeaa2` (feat)

**Plan metadata:** final `docs(67-01)` commit.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/lightResponse.test.ts` - new: source-scan pins and numeric mirrors for the emboss/light law and the mode-5 relief shade export
- `packages/efx-watercolor/src/playground/shaders.ts` - EMBOSS_STRIDE/EMBOSS_SHADE_FLOOR constants, stride taps in both arms, additive crestGlint after hue tint, conditional mode-4 guard with lit-derived else, deleted surfaceMode4, mode-5 export arm, out-of-sheet neutral branch, uMode comment
- `packages/efx-watercolor/src/playground/Engine.ts` - `ExportBackground` gains `'reliefShade'`; `MODE` gains `reliefShade: 5`
- `packages/efx-watercolor/src/playground/emboss.test.ts` - pins updated to the stride-2 taps, 0.35 floor clamp, crestGlint line, new litLinear condition, mode-4 guard and lit-derived else
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` - surface tokens updated (neutralCrestGlint, new clamp, crestGlint line), neutral-shade sequence literal extended, surfaceMode4 removed from gated fragment list
- `packages/efx-watercolor/src/playground/scattering.test.ts` - litLinear pin updated to the neutral-condition form
- `app/src/components/physic-paint/engine/aquarelleEnginePort.ts` - `AquarelleExportBackground` gains `'reliefShade'`

## Decisions Made

- The sheen leaves the multiplicative shade sum: `crestGlint = specDelta * (1.0 - uFlat)` is added as `vec3(crestGlint)` to `lit` after the hue tint, so crests exceed the `EMBOSS_SHADE_MAX` 1.5 cap while the `EMBOSS_SHADE_FLOOR` 0.35 keeps shadows legible (D-16, D-17, PROJ-14).
- The central difference widens to two document texels (`EMBOSS_STRIDE 2.0`) in both neutral and surface arms; same five relief taps, ten samplers and two normalizes; flat field still gives n = (0,0,1) and delta exactly 0 (D-18, D-22).
- Mode 4 keeps the shipped pigment reconstruction byte-identical under the neutral guard `shade == 1.0 && crestGlint == 0.0` and derives straight alpha from `lit` via `litMin` subtraction otherwise; the `surfaceMode4` fragment is deleted and one shared guard serves all four variants (D-19, D-22).
- `reliefShade` is a closed export background: shader `uMode 5` early-returns R = `floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0`, G = `clamp(crestGlint, 0.0, 1.0)`, B 0, A 1; out-of-sheet texels return 128/255 red; Engine `MODE` maps `reliefShade` to 5 and the app port union mirrors it (PROJ-14, D-19).
- `DEFAULT_LIGHT` (125/75/2), the Light panel ranges and the physical Lambert response are unchanged; no new sampler, uniform or dependency is added (D-20, D-21).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed a bogus assertion from the new lightResponse stride test**
- **Found during:** Task 1 GREEN (first verify run)
- **Issue:** The neutral-variant loop asserted `block.includes(name)` where `name` is the export name (`displayFS`/`displayLayerFS`) while `block` is a slice of shader body text — it could never be true and failed unrelated to the law implementation.
- **Fix:** Dropped the assertion and kept the anchor-based slice; the surrounding absence pins on the old one-texel taps remain.
- **Files modified:** packages/efx-watercolor/src/playground/lightResponse.test.ts
- **Verification:** full Task 1 verify command exits 0 (211 tests passed, check exit 0)
- **Committed in:** `99308b89e` (separate test commit after RED, before GREEN)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Test-only correction of a self-introduced assertion; no production scope change.

## Issues Encountered

- Vitest `--reporter=tap` emits nested block subtests whose diagnostics trip the strict TAP adapter (`Non-TAP data in report`, `Malformed TAP` → `INVALID_RED`). Switched the RED evidence capture to `--reporter=junit` with an absolute `--outputFile` under `.gsd/tdd-evidence/67-01/`; the JUnit report parsed cleanly and `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for both tasks.
- Relative `--outputFile=.gsd/...` under `pnpm --filter` resolves inside the package directory (`packages/efx-watercolor/.gsd/...`); the first JUnit run wrote there, was moved into `.gsd/tdd-evidence/67-01/` and the stray package directory removed. Later captures used absolute paths.
- The app tsconfig resolves `@efxlab/efx-watercolor` through package exports to the gitignored `dist` declarations, so `pnpm --filter @efxlab/efx-watercolor run build` was run after the Engine union edit and before `pnpm --filter efx-motion-editor exec tsc --noEmit`; both exited 0.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The shared display law is in place: stride-2 emboss normal, 0.35 shade floor, additive crest glint, exact neutral identities and the reliefShade export mode 5 — unblocking the relief deposit work (67-02/67-05) and the shared tooth gate (67-07) that shade through this same displaySource block.
- Verify evidence: `pnpm --filter @efxlab/efx-watercolor exec vitest run` over lightResponse/emboss/solidMarker/scattering/shaders/coverage/coverageLifecycle tests — 7 files, 218 passed; `pnpm --filter @efxlab/efx-watercolor check` exit 0; `pnpm --filter @efxlab/efx-watercolor run build` exit 0; `pnpm --filter efx-motion-editor exec tsc --noEmit` exit 0; app `aquarelleLayerContract.test.ts` 32 passed.
- No blockers for the remaining phase work; PROJ-14 and PROJ-17 are claimed by this plan through the ready-ids gate.

---

*Phase: 67-decal-relief-paper-grain*
*Completed: 2026-12-19*

## TDD Gate Compliance

- **Task 1 RED:** `c1635d4b1` (`test(67-01): add failing light response and relief law tests`) — target `lightResponse.test.ts > displaySource emboss law — wider stride, shadow floor, additive crest glint (PROJ-14, D-16..D-22) > clamps the shade at the 0.35 floor and rides the sheen as the additive crest glint` failed on planned source pins (missing `EMBOSS_STRIDE`, stride taps, `crestGlint`, mode-4 guard; `surfaceMode4` still present); 211 collected, 191 passed, 20 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-01/record-task1.json`, raw `.gsd/tdd-evidence/67-01/runtime-task1-red.junit.xml`).
- **Task 1 GREEN:** `2d3c69f0e` — descends from RED (with test-only fix `99308b89e`); Task 1 verify command exits 0: 7 files, 211 passed, package check exit 0.
- **Task 2 RED:** `c5b824fb2` (`test(67-01): pin relief shade export mode contract`) — target `lightResponse.test.ts > relief shade export mode (PROJ-14, D-19, D-22) > early-returns the encoded shade and crest glint in all four display variants` failed on planned source pins (missing uMode 5 arm, out-of-sheet neutral branch, uMode comment, Engine MODE/ExportBackground member, app port union member); 218 collected, 213 passed, 5 failed; verdict `RED_EVIDENCE_OK` (record `.gsd/tdd-evidence/67-01/record-task2.json`, raw `.gsd/tdd-evidence/67-01/runtime-task2-red.junit.xml`).
- **Task 2 GREEN:** `f9e2aeaa2` — descends from RED; Task 2 verify command exits 0: 7 files, 218 passed, package check exit 0, package build exit 0, app tsc exit 0.
- **Semantic assessment:** every RED failure was a planned exact-literal source pin against not-yet-written law text (no import, syntax, setup or fixture faults); the pure-TS numeric mirror tests passed by construction in both RED runs; no pre-existing test regressed (existing pins updated to the new law text, not loosened).
- **REFACTOR:** none committed (not needed).

## Self-Check: PASSED

- SUMMARY file found on disk.
- All 7 modified/created files found on disk.
- All 5 task commits found in HEAD ancestry: `c1635d4b1`, `99308b89e`, `2d3c69f0e`, `c5b824fb2`, `f9e2aeaa2`.
