---
phase: 261221-vac
verified: 2026-12-21T22:19:31Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - ".claude/skills/efx-paint-decal-relief/SKILL.md"
  - ".claude/skills/efx-paint-decal-relief/references/decal-relief.md"
  - ".claude/skills/efx-paint-emboss-light/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/SKILL.md"
  - ".claude/skills/efx-paint-solid-bristle/references/seams-and-files.md"
  - ".claude/skills/efx-paint-solid-bristle/references/shared-engine.md"
  - ".claude/skills/efx-paint-solid-bristle/references/solid-tuning.md"
  - ".claude/skills/efx-paint-solid-bristle/references/surface-law.md"
  - ".claude/skills/efx-paint-solid-bristle/references/verification-gates.md"
  - ".claude/skills/efx-studio-paint/SKILL.md"
  - ".planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-PLAN.md"
  - ".planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md"
  - "app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts"
  - "app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts"
  - "app/src/components/physic-paint/view/aquarelleToolFamily.test.ts"
  - "app/src/components/physic-paint/view/brushGroupMedium.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/compare.mjs"
  - "packages/efx-watercolor/probe/medium-engine/harness.test.ts"
  - "packages/efx-watercolor/probe/medium-engine/probe.ts"
  - "packages/efx-watercolor/probe/medium-engine/run.mjs"
  - "packages/efx-watercolor/src/playground/Engine.ts"
  - "packages/efx-watercolor/src/playground/brushes.test.ts"
  - "packages/efx-watercolor/src/playground/brushes.ts"
  - "packages/efx-watercolor/src/playground/relief.test.ts"
  - "packages/efx-watercolor/src/playground/scattering.test.ts"
  - "packages/efx-watercolor/src/playground/shaders.ts"
  - "packages/efx-watercolor/src/playground/solidMarker.test.ts"
  - "packages/efx-watercolor/src/playground/solidTuning.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.test.ts"
  - "packages/efx-watercolor/src/playground/toothGate.ts"
  - "packages/efx-watercolor/src/playground/underlayPickup.test.ts"
covered_digest: "v4:sha256:b563cb2e1175704a754cac3c1edbdef60807652c4a5104f2cc536b5d33c30258"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Pen, big pressure, Medium response (live Studio)"
    expected: "Smooth paint, NO paper grain — neither in the emboss shading nor in the colour; only the paint's own relief"
    why_human: "Artist visual judgment of the live Studio look — the probe proves the thickness quantiles and seed-toggle byte identity, not the perceived grain"
  - test: "Pen, light pressure, single stroke (live Studio)"
    expected: "Thin paint, the paper grain shows — weaker than before (the paper emboss no longer out-shouts the paint relief)"
    why_human: "Visual look judgment on live canvas — the probe dominance row measures the gradient ratio, the artist's eye is the reference"
  - test: "Pressure ramp light → hard on one stroke (live Studio)"
    expected: "The grain fades continuously to 0 (all transitions)"
    why_human: "Continuous-stroke visible progression — only an artist can judge seamlessness"
  - test: "Light-pressure strokes stacked on the same spot (live Studio)"
    expected: "The thickness accumulates, the grain disappears as the film builds"
    why_human: "Live cumulative-look judgment — the probe repeat rows show thickness up / tooth down, not the visible result"
  - test: "High-pressure stroke beside a stack (live Studio)"
    expected: "Both read smooth; the paint relief (ridges, edges) reads stronger than the paper grain"
    why_human: "Live visual comparison of relief dominance"
  - test: "A thick stroke's feathered / sketched edge (live Studio)"
    expected: "The grain returns on the thin edge"
    why_human: "Live visual judgment of the thin rim"
  - test: "Bare paper (live Studio)"
    expected: "Full tooth, unchanged"
    why_human: "Live visual regression check against the shipped paper"
  - test: "Watercolor (live Studio)"
    expected: "Unchanged (raw gate, no film reference)"
    why_human: "Live regression check for the untouched watercolor path"
  - test: "Stroke over a previous bump, light pressure (live Studio)"
    expected: "It ACCUMULATES (additive) — no light-pressure planing; the Replace row at 0 is inert"
    why_human: "Live visual accumulation check; the neutral-identity probe is automated but the visible bump behaviour is human-judged"
  - test: "Replace row set by hand (e.g. 100) in the Studio Render tab"
    expected: "The manual owk Replace still planes the relief"
    why_human: "Live UI interaction + visible relief planing"
  - test: "Leave/reopen + forced re-render (live Studio)"
    expected: "live = committed = export"
    why_human: "Live vs committed visual parity after re-render"
---

# Phase 261221-vac: Paper tooth v2 — paper-free thickness, paint relief over the paper grain, additive pressure Verification Report

**Phase Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md and implement it exactly. Scope: paper tooth v2 — the surface gather's deposit drops its paper operand (SOLID_HEIGHT → float height = 0.5; drop uPaper/uSolidToothLo/Hi from the surface gather and its binds) so the thickness carries no paper grain; the paper tooth stays display-only, gated by the paint's own thickness (toothVisibility, normalized film per Medium response with MEDIUM_FILM_REFERENCE recalibrated on a full-pressure stroke after the deposit change, TOOTH_BURIAL_FRACTION 0.5, grain 0 at half film) across the emboss, the solidSurf paper term, the paperColourVis colour multiply, the display granulation and the study paper tint; the paint's own relief dominates the paper emboss (relative paper modulation or cut weight); retire the light-touch Replace (Medium presets reliefReplace 0, drop the pressure/speed drive; the manual Render Replace row + owk law stay); probe calibration + accumulation/dominance rows + neutral identity; UAT rows 1-11.
**Verified:** 2026-12-21T22:19:31Z (HEAD `a14e6592c`, 3 commits after base `feafa2335`)
**Status:** human_needed
**Re-verification:** No — initial verification (no previous VERIFICATION.md)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Law 1: the surface gather deposits thickness with a paper-free height (SOLID_HEIGHT is the constant 0.5) and carries no paper sampler or tooth band uniforms; the neutral and extended gathers stay byte-identical; the thickness field no longer correlates with the paper layout | ✓ VERIFIED | `shaders.ts` L1228 `const SOLID_HEIGHT = \`  float height = 0.5;\`;`; L1254-1255 `featherBody` replaces the extended gather's `float height = mix(grainHeight(css, uAxis), 0.5, rimClean);` on the surface arm only, neutral arm keeps `NEUTRAL_HEIGHT` (L1259) and non-surface extended keeps `FEATHER_LAW_BODY`; `SOLID_GATHER_UNIFORMS` (L1230-1252) holds only `uTipAlphaLo/Hi/StudyRibbon/Blur/Sample/MotionBlur` — no `uPaper`, `uSolidToothLo`, `uSolidToothHi`; `Engine.bindGather` drops the unit-11 paper bind and the two tooth band binds, unit-12 `uBaseB` bind stays; `solidMarker.test.ts` pins surface gather `float height = mix(` count 0, `float height = 0.5;` present, `rimClean);` absent, rimClean declaration stays, neutral/extended pins green (49 tests); probe `paperFree.paperCorr` 0.0748 ≤ 0.1 over 21320 texels |
| 2 | Law 2: every paper read in the display is gated by toothVisibility of the paint's own thickness — reliefTooth, solidSurf's paper term, paperColourVis's colour multiply, the display granulation and the study paper tint — while paperColour stays a vis-1.0 delegate so the paper swatch/sheet stay byte-identical | ✓ VERIFIED | `TOOTH_GATE_GLSL` L119-138 (`toothVisibility(float thickness)`), `reliefTooth` L144 already gated; `PAPER_COLOUR` L3249-3255 `paperColourVis(paper, base, vis)` with `float tex = uTexture * vis;` scaling both the relief/mottle term and the fleck term, `paperColour` = `paperColourVis(paper, base, 1.0)`; `paperSwatchFS` / `paperSheetFS` keep `vec3 c = paperColour(paper, uPaperTint);` (L3265, L3282); display paper line L4026 `paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(${reliefAt('uv')}))`; display granulation L3910 `* toothVisibility(${granGate})` with `granGate` L3500 (non-layer `texture(uRelief, uv).x`, layer `max(texture(uRelief, uv).x, texture(uLayerRelief, uv).x)`); filmPresence granulation L443 untouched, `1.0 + uGranulation * (0.5 - paper.g) * 2.2` count === 2; study tint L3766 `0.035 * solidTooth(uv) * toothVisibility(${reliefAt('uv')})`; `relief.test.ts` display-variants + gate pins and `scattering.test.ts` paper-line pin green |
| 3 | Law 2 calibration: toothVisibility takes a per-response film reference (MEDIUM_FILM_REFERENCE over the eight Medium surface responses, calibrated from a full-pressure p = 1.0 stroke, filmReferenceFor) with TOOTH_BURIAL_FRACTION 0.5 and the UNSQUARED gate: full tooth at film 0, exactly 0 at film >= 0.5; responses without an entry (watercolor, Pen 1B, unknown ids) keep the raw 0.008 gate; Engine.setBrush stores filmReferenceFor(b.id) and drawDisplay binds it as uToothFilmRef | ✓ VERIFIED | `toothGate.ts` L61 `TOOTH_BURIAL_FRACTION = 0.5`; L74-83 `MEDIUM_FILM_REFERENCE` frozen over the 8 ids with the measured `Number((2*medianFilm).toPrecision(4))` values; L90-95 `filmReferenceFor` own-property lookup, finite > 0 else 0; L104-110 `toothVisibility(thickness, filmRef = 0)` non-finite thickness → 0, finite filmRef > 0 → `toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))` UNSQUARED (film 0.25 → 0.5 exact, `toothGate.test.ts` L131-140), else raw 0.008; GLSL L121 fraction const, L123 `uniform float uToothFilmRef;`, L134 filmRef branch BEFORE unchanged L135 legacy return; `Engine.ts` L60 `import { filmReferenceFor } from './toothGate';`, L646 field, L3027 `setBrush` store, L6573 drawDisplay bind; 8 probe JSONs: filmRef === calibratedRef, calibrationError 0, toothAtMedian ≤ 3.18e-7, toothAtP90/P99 === 0 |
| 4 | Law 3: solidSurf's paper term is a relative modulation of the paint relief (amp * h * uSolidReliefUnits * (1 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5))); the measured paper-emboss gradient is <= the paint-relief gradient at film >= 0.25 on a painted stroke and bare paper keeps its full tooth | ✓ VERIFIED | `shaders.ts` L3565-3567 keeps `float h = thickness * uSolidFilmScale;` and returns the relative form; no `6.0 * toothVisibility` anywhere (grep 0); probe `dominance` (21320 texels): paintGradient 1.9364e-4, paperGradient 6.0076e-6, ratio 0.0310, filmFloor 0.007385 === 0.25 × 0.02954, bareTooth === 1; `solidMarker.test.ts` / `solidTuning.test.ts` / `relief.test.ts` surface literal pins updated and green; `DECAL_RELIEF_TOOTH_WEIGHT` stays 0.25 (`decalRelief.ts` L37) |
| 5 | Law 4: the light-touch Replace drive is gone (Medium presets reliefReplace: 0, no pressure/speed drive in the engine); `const replace = P.reliefReplace;`; the canonical key, the Render-tab Replace row, the record key and the owk erode/layer law stay; neutral identity (reliefReplace 0) is byte-identical and light strokes accumulate additively | ✓ VERIFIED | `brushes.ts` 9 × `reliefReplace: 0,` (8 Medium + pen), 0 × `reliefReplace: 100,`; `Engine.ts` guards: `REPLACE_SPEED_` 0, `speedDrive` 0, `s.replaceSpeed` 0, `s.replaceDrive` 0, `replaceSpeed: 0,` 0, `replaceDrive` 0; `const replace = P.reliefReplace;` exactly 1, `P.reliefReplace` 1; the `if (replace > 0)` erode gate + `bristleReliefErode` + layer weight pins in `relief.test.ts` green; `params.ts` L173 default 0 / L292 `/100`; `RightPanelLightTab.tsx` L130-133 Render Replace row; `aquarelleRecordState.ts` L200 key + L230 default; `compare.mjs neutral-identity` re-run → `RESULT: PASS — all 12 fields equal` exit 0; probe `repeat` meanThickness 0.00486 → 0.00959 → 0.01896 → 0.03740 strictly increasing, meanToothVisibility 0.7365 → 0.2917 → 0.0665 → 0.0149 strictly decreasing (last ≤ 0.05) |
| 6 | Probe: the tooth-burial scene (default brush bristle-acrylic, 1024 sheet) reports the full-pressure film distribution with the calibration reference, the paper-free deposit proof (\|paperCorr\| <= 0.1), the emboss dominance row, the emboss/colour seed-toggle rows, the light p = 0.25 single-stroke tooth > 0, the 1/2/4/8 light-pressure accumulation rows (thickness rises, toothVisibility -> 0), and the legacy raw-gate fallback rows | ✓ VERIFIED | `probe.ts` registration: resolvedBrush L10845 `scenario === 'tooth-burial' ? 'bristle-acrylic'`, solidScene L10937, scene L12047 `if (scenario === 'tooth-burial') {`, shared-loop skip L12383, visibleAlpha L12536, report L12868 + spread L12913, readScenario L13017, message L13023; helpers `toothBurialParams/Entry/BandRaster/BoxDiff/FilmShape/Dominance` at L10043-10299, `TOOTH_BURIAL_BANDS`, `TOOTH_BURIAL_REPEAT_COUNTS = [1, 2, 4, 8] as const`, `DEFAULT_SOLID_TUNING.paperDepth`; `run.mjs` L404/478/480/599, `compare.mjs` L297-306, `harness.test.ts` tooth-burial describe L4160 + chain-tail pins L3556/3557/3935/3950/4138; default-brush capture equals explicit bristle-acrylic on all 15 data fields (only `gate`/`bakeMs`/`renderMs` differ); all SPEC acceptance rows re-checked on the JSON: ALL ASSERTIONS PASS; emboss buriedInteriorTexels 103953 / differing 0, thinRim 77511 / differing 7731; colourSeed buried 0 / thin 214829; colour bare/thin/half/thick tooth 1 / 0.896 / 0 / 0 and differingBytes 201255 / 200104 / 0 / 0; fallbackFilmRef 0, legacy-thin tooth 0.5 differing 183331, legacy-buried tooth 0 differing 0; light p=0.25 coveredTexels 75425, median 0.004486, tooth 0.7793 |
| 7 | Docs + gates: the four skill families carry the v2 law; package + app vitest run, package check, app tsc --noEmit, the probe runs and the neutral-identity compare all pass; the SUMMARY records the measured MEDIUM_FILM_REFERENCE table, the probe rows and the 11 live UAT rows from the spec marked PENDING | ✓ VERIFIED | 10 skill docs changed in the docs-only commit `a14e6592c` (no source/test changed after the last code commit `8227f230d`); diffs inspected: efx-studio-paint / efx-paint-decal-relief (+reference) carry the v2 law + calibrated table + limits, efx-paint-emboss-light rewrote Replace to manual-only, efx-paint-solid-bristle + references carry paper-free gather / relative solidSurf / manual Replace / gate row; re-run gates: package `build` exit 0, `run check` exit 0, package vitest 67 files / 1658 passed / 8 skipped; app `tsc --noEmit` exit 0; app vitest 524 passed files \| 2 failed files (9 tests) — the 2 pre-existing unrelated files `PhysicsPaintReferenceGhost.test.ts` (8, jsdom stub `scratchCtx.getImageData`) and `projectIoFailureDialog.test.ts` (1, source-pin count in untouched `autoSave.ts`), neither in the diff nor importing a changed module, logged in `deferred-items.md`; the 4 quick-touched app test files 75 passed; probe eight-JSON table guard PASS; neutral-identity compare PASS; SUMMARY L191-200 holds the 8-row measured table, probe evidence rows, and L271-283 lists the 11 UAT rows each marked PENDING with its surface named |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

`gsd_run query verify.artifacts` returned `total: 0` (the quick PLAN lists artifacts as bare strings, not `{path}` objects) — verified manually (existence, substance, wiring):

| Artifact | Expected | Status | Details |
| --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | exports `TOOTH_BURIAL_FRACTION`, `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`, `toothVisibility(thickness, filmRef)` | ✓ VERIFIED | 111 lines; `Object.freeze` over the 8 ids, own-property lookup, UNSQUARED normalized gate, raw 0.008 fallback; `toothGate.test.ts` 17 tests green |
| `packages/efx-watercolor/src/playground/shaders.ts` | paper-free `SOLID_HEIGHT`, `uToothFilmRef` branch in `TOOTH_GATE_GLSL`, `paperColourVis`, `granGate`, gated study tint, relative `solidSurf` | ✓ VERIFIED | 84-line diff; all seven changes inspected; `TOOTH_GATE_GLSL` interpolated once via `toothHelpers` (L3873 only); filmPresence granulation untouched |
| `packages/efx-watercolor/src/playground/Engine.ts` | `toothFilmRef` field + `setBrush` store + `drawDisplay` bind; gather paper/tooth-band binds and imports removed; Replace drive removed | ✓ VERIFIED | 59-line diff; import L60, field L646, store L3027, bind L6573; bindGather unit-11 + two `uniform1f` binds removed, unit-12 bind kept; drive fields/constants/EMA/snapshot/restore removed, `const replace = P.reliefReplace;` at L4587 |
| `packages/efx-watercolor/src/playground/brushes.ts` | 8 Medium presets `reliefReplace: 0`, pen stays 0 | ✓ VERIFIED | 9 × `reliefReplace: 0,` at L637/666/690/716/741/765/804/832/862; no `reliefReplace: 100,` |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` + `run.mjs` + `compare.mjs` + `harness.test.ts` | tooth-burial v2 scene registered and pinned | ✓ VERIFIED | Scene + helpers + capture shape inspected (L10043-10330, L11531, L12047, L12380, L12534, L12868, L12913, L13017); run/compare/harness registrations present; harness 239 tests green |
| `.planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md` | measured table + probe rows + 11 UAT rows PENDING | ✓ VERIFIED | 341 lines; measured table L191-200 (8 rows), probe rows, gate results, documented limits, 11 PENDING UAT rows L271-283 with surfaces; untracked on purpose (orchestrator commits) |

### Key Link Verification

`gsd_run query verify.key-links` reported `verified: false` with detail "Target not referenced in source" for all 3 links — the verb's heuristic looks for the literal `to` path text inside the `from` file, while these links are relative-import wirings. All three were verified manually against the source:

| From | To | Via | Status | Details |
| --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | `TOOTH_GATE_GLSL` interpolates `TOOTH_BURIAL_FRACTION` and branches on `uniform float uToothFilmRef` before the unchanged legacy raw return | WIRED | `shaders.ts` L16 `import { TOOTH_BURIAL_FRACTION, TOOTH_BURIAL_THICKNESS } from './toothGate';`; L121 const, L123 uniform, L134 filmRef branch, L135 unchanged raw return; `relief.test.ts` gate-body pin (incl. branch index < legacy return index) green |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | `setBrush` stores `filmReferenceFor(b.id)`; `drawDisplay` binds `uToothFilmRef` so the display shader gates every paper read | WIRED | `Engine.ts` L60 import, L3027 store, L6573 `gl.uniform1f(p.u.uToothFilmRef, this.toothFilmRef);`; `relief.test.ts` Engine pins green |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/src/playground/toothGate.ts` | the tooth-burial scene calibrates `MEDIUM_FILM_REFERENCE` from `surfacePrecisionReport.medianFilm` and evaluates the shipped `toothVisibility` law | WIRED | `probe.ts` L259-263 imports `TOOTH_BURIAL_FRACTION, TOOTH_BURIAL_THICKNESS, filmReferenceFor, toothVisibility` from `'../../src/playground/toothGate'`; scene uses `filmReferenceFor(toothBrushId)` and `toothVisibility(...)` throughout; `calibratedRef = Number((2 * filmDistribution.medianFilm).toPrecision(4))` L12312 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| --- | --- | --- | --- | --- |
| `shaders.ts` display filmTooth gate | `uToothFilmRef` | `Engine.setBrush` → `filmReferenceFor(b.id)` → `Engine.drawDisplay` bind | Yes (measured per-response table, 8 entries) | ✓ FLOWING |
| `shaders.ts` surface gather deposit | `height` | `SOLID_HEIGHT` constant `0.5` (paper-free) | Yes (no paper operand) | ✓ FLOWING |
| `shaders.ts` display paper reads | `toothVisibility(...)` | `uRelief` relief-field thickness (`reliefAt(uv)` / `granGate`) | Yes (live thickness field; probe seed-toggle byte identity) | ✓ FLOWING |
| `shaders.ts` relative `solidSurf` | `tooth` ← `solidTooth(uv)` | `texture(uPaper, uv).g` mapped over `SOLID_TOOTH_LO..HI` | Yes (real paper texture; `bareTooth` 1, dominance row) | ✓ FLOWING |
| `Engine.ts` per-dab replace | `P.reliefReplace` | canonical param bag → `toEngineParams` `/100` (default 0; Render row writer) | Yes (manual-only, 0 = inert) | ✓ FLOWING |
| `probe.ts` tooth-burial scene | `toothBurialCapture` fields | real engine strokes (p = 1.0 / 0.25), `surfacePrecisionReport`, `readHalf` thickness, `exportCanvas` diff | Yes (all 8 JSON captures + default capture re-checked by verifier) | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| unsquared normalized gate (video 0.25 → 0.5 exact, legacy raw fallback) | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts` | 17 tests passed | ✓ PASS |
| shader gate/display/Engine source pins | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/scattering.test.ts src/playground/underlayPickup.test.ts src/playground/decalNormal.test.ts src/playground/decalRelief.test.ts src/playground/coverageLifecycle.test.ts` | 9 files, 303 tests passed | ✓ PASS |
| Replace retirement pins + brushes fixtures + harness registration | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/brushes.test.ts src/playground/toothGate.test.ts probe/medium-engine/harness.test.ts` | 4 files, 326 tests passed | ✓ PASS |
| preset fixtures in the app | `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts` | 4 files, 75 tests passed | ✓ PASS |
| full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 67 files passed, 1658 passed \| 8 skipped | ✓ PASS |
| package build + typecheck | `pnpm --dir packages/efx-watercolor run build`; `pnpm --dir packages/efx-watercolor run check` | exits 0 | ✓ PASS |
| app typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| full app suite | `pnpm --dir app exec vitest run` | 524 passed files \| 2 failed files (9 tests): pre-existing unrelated `PhysicsPaintReferenceGhost.test.ts` (8) + `projectIoFailureDialog.test.ts` (1), neither in diff nor importing a changed module | ✓ PASS (in-scope) — pre-existing, see Anti-Patterns |
| eight-brush calibration table guard | node script over `/tmp/medium-engine/tooth-burial-<id>.json` | all 8: filmRef === calibratedRef (error 0), medianFilm > 0 | ✓ PASS |
| default-brush probe JSON assertions | node script over `/tmp/medium-engine/tooth-burial-bristle-acrylic.json` | ALL ASSERTIONS PASS (all SPEC acceptance rows: calibration, tooth quantiles, paperCorr 0.0748, dominance 0.031 / bareTooth 1, emboss/colourSeed, colour bands, fallback rows, light 0.7793, repeat monotonic 0.737→0.015) | ✓ PASS |
| default brush == explicit bristle-acrylic | node script comparing `tooth-burial-default.json` vs `tooth-burial-bristle-acrylic.json` | 15/15 data fields equal (only gate name + bakeMs/renderMs differ) | ✓ PASS |
| neutral identity | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal`, exit 0 | ✓ PASS |
| source count guards (Task 1 + Task 2) | grep guards from the PLAN acceptance criteria | all 27 guards match expected baselines | ✓ PASS |
| debt-marker scan | grep `TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER` over all 21 changed non-doc files | clean | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| --- | --- | --- | --- |
| `tooth-burial` (default brush) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (captured 23:07-23:08, source unchanged since the 23:09 code commit; all assertions re-checked by verifier against `/tmp/medium-engine/tooth-burial-bristle-acrylic.json`) | ALL ASSERTIONS PASS; capture shape complete (filmDistribution, paperFree, dominance, emboss, colourSeed, colour, fallbackFilmRef, fallbackRows, light, repeat) | PASS |
| eight-response calibration | eight `/tmp/medium-engine/tooth-burial-<id>.json` captures | table guard PASS: every filmRef === calibratedRef (calibrationError 0), toothAtMedian ≤ 3.18e-7, P90/P99 === 0 | PASS |
| `neutral-identity` | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | exit 0 — RESULT: PASS — all 12 fields equal (neutral-identity vs baseline) | PASS |

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `packages/efx-watercolor/src/playground/toothGate.test.ts` | vac-01 | 17 | 0 | none | Value (exact numeric) | ✓ PASS |
| `packages/efx-watercolor/src/playground/relief.test.ts` | vac-01/02/03 | 39 | 0 | none | Value + source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/solidMarker.test.ts` | vac-01/02 | 49 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/solidTuning.test.ts` | vac-02 | 37 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/scattering.test.ts` | vac-01 | 67 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/underlayPickup.test.ts` | vac-01 | 26 | 0 | none | Source pins | ✓ PASS |
| `packages/efx-watercolor/src/playground/brushes.test.ts` | vac-03 | 31 | 0 | none | Value fixtures | ✓ PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | vac-03 | 239 | 0 | none | Source pins | ✓ PASS |
| app preset tests (4 files) | vac-03 | 75 | 0 | none | Value fixtures | ✓ PASS |

**Disabled tests on requirements:** 0 → no blocker
**Circular patterns detected:** 0 → no blocker (probe evidence values are computed from the real engine and re-derived independently by the verifier's own node scripts; no fixture-generation loop)
**Insufficient assertions:** 0

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| vac-01 | 261221-vac-01 | Laws 1-2: paper-free deposit, unsquared normalized film gate + calibrated table, gated display paper reads, Engine wire | ✓ SATISFIED | Truths 1, 2, 3; toothGate/relief/solidMarker/scattering/underlay tests green; probe calibration guard |
| vac-02 | 261221-vac-01 | Law 3: relative solidSurf, probe dominance row | ✓ SATISFIED | Truth 4; shader literal + dominance ratio 0.031 / bareTooth 1 |
| vac-03 | 261221-vac-01 | Law 4: Replace retirement, tooth-burial v2 scene, probe rows, neutral identity | ✓ SATISFIED | Truths 5, 6; guards, probe captures, neutral-identity PASS |
| vac-04 | 261221-vac-01 | Docs + gates + SUMMARY (measured table + 11 PENDING UAT rows) | ✓ SATISFIED | Truth 7; skill doc diffs, re-run gates, SUMMARY inspection |

**Orphaned requirements:** none — REQUIREMENTS.md maps no requirement to quick `261221-vac` (quick-local IDs, all four claimed by the plan).

### Decision Coverage

No `CONTEXT.md` in the quick task directory (quick tasks carry no `<decisions>` block) — decision coverage gate N/A.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| — | — | No `TBD` / `FIXME` / `XXX` / `TODO` / `HACK` / `PLACEHOLDER` markers in any of the 21 changed non-doc files (scan clean); no empty stubs / hollow props found in the changed paths | — | — |
| `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`, `app/src/lib/projectIoFailureDialog.test.ts` | — | Pre-existing failures (8 + 1) in files NOT modified by this quick; untouched since base `feafa2335`, neither imports a changed module | ℹ️ Info | Logged in `deferred-items.md`; not a quick gap |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | L10043+ | `bristle-solid` / `bristle-solid-paint` are pressure-invariant by shipped law — calibrated in the table but not used for the light/accumulation rows | ℹ️ Info | Documented limit in SUMMARY + skill docs |

### Human Verification Required

The 11 live Studio UAT rows from the SPEC acceptance table are pending (artist sign-off). None are code gaps; automation cannot judge the visible look / grain / relief dominance. (Per the orchestrator note: these rows are PENDING by design and are NOT a verification gap — `status: human_needed` only records them for the artist's live UAT, same as the prior quick reports.)

#### 1. Pen, big pressure, Medium response (Studio paint)
**Test:** Paint a stroke with a big pen pressure on a Medium response.
**Expected:** Smooth paint, NO paper grain — neither in the emboss shading nor in the colour; only the paint's own relief.
**Why human:** Artist visual judgment of the live Studio look; the probe proves the film quantiles and seed-toggle byte identity, not the perceived grain.

#### 2. Pen, light pressure, single stroke (Studio paint)
**Test:** Paint one light-pressure stroke.
**Expected:** Thin paint, the paper grain shows — weaker than before (the paper emboss no longer out-shouts the paint relief).
**Why human:** Visual look judgment; the probe dominance row measures the gradient ratio, the artist's eye is the reference.

#### 3. Pressure ramp light → hard on one stroke (Studio paint)
**Test:** One continuous stroke ramping pressure light → hard.
**Expected:** The grain fades continuously to 0 (all transitions).
**Why human:** Continuous-stroke visible progression and seamlessness.

#### 4. Light-pressure strokes stacked on the same spot (Studio paint)
**Test:** Stack several light-pressure strokes on the same spot.
**Expected:** The thickness accumulates, the grain disappears as the film builds.
**Why human:** Live cumulative-look judgment; the probe repeat rows show thickness up / tooth down, not the visible result.

#### 5. High-pressure stroke beside a stack (Studio paint)
**Test:** Paint a high-pressure stroke beside a stack.
**Expected:** Both read smooth; the paint relief (ridges, edges) reads stronger than the paper grain.
**Why human:** Live visual comparison of relief dominance.

#### 6. A thick stroke's feathered / sketched edge (Studio paint)
**Test:** Inspect the feathered / sketched edge of a thick stroke.
**Expected:** The grain returns on the thin edge.
**Why human:** Live visual judgment of the thin rim.

#### 7. Bare paper (Studio paper)
**Test:** Look at bare paper.
**Expected:** Full tooth, unchanged.
**Why human:** Live visual regression check against the shipped paper.

#### 8. Watercolor (Studio paint, watercolor)
**Test:** Paint with watercolor.
**Expected:** Unchanged (raw gate, no film reference).
**Why human:** Live regression check for the untouched watercolor path.

#### 9. Stroke over a previous bump, light pressure (Studio paint)
**Test:** Light-pressure stroke over a previous bump.
**Expected:** It ACCUMULATES (additive) — no light-pressure planing; the Replace row at 0 is inert.
**Why human:** Live visual accumulation check; the neutral-identity probe is automated but the visible bump behaviour is human-judged.

#### 10. Replace row set by hand (e.g. 100) (Studio Render tab + Studio paint)
**Test:** Set the Render-tab Replace row to a positive value (e.g. 100) and paint.
**Expected:** The manual owk Replace still planes the relief.
**Why human:** Live UI interaction + visible relief planing.

#### 11. Leave/reopen + forced re-render (Studio paint, re-render)
**Test:** Leave/reopen the document and force a re-render.
**Expected:** live = committed = export.
**Why human:** Live vs committed visual parity after re-render.

### Gaps Summary

No gaps. All seven must-have truths, all six artifacts and all three key links were verified against the actual code at HEAD `a14e6592c` (not just the SUMMARY): the paper-free surface gather (`SOLID_HEIGHT` constant 0.5, gather paper/tooth-band uniforms and binds dropped), the UNSQUARED normalized film gate with the calibrated 8-entry `MEDIUM_FILM_REFERENCE` (all eight probe captures show `calibrationError` 0 and buried quantiles), the five gated display paper reads with the `paperColour` vis-1.0 delegate, the relative `solidSurf` (dominance ratio 0.031, `bareTooth` 1), the full retirement of the light-touch Replace drive with the manual key/Render row/owk law intact, and the rebuilt tooth-burial v2 probe scene with all SPEC assertion rows passing, the eight-brush table guard, and the neutral-identity compare PASS. Re-run gates: package build/check exit 0, package suite 67 files / 1658 passed, app `tsc --noEmit` exit 0, quick-touched app tests 75 passed, full package + source-guard pins match the PLAN baselines.

The full app suite reports the same 2 pre-existing unrelated failing files (9 tests) untouched since base `feafa2335` and logged in `deferred-items.md` — not a quick gap.

The quick exits as `human_needed` because the 11 live Studio UAT rows (pending by design) are artist-judgment items.

---

_Verified: 2026-12-21T22:19:31Z_
_Verifier: Claude (gsd-verifier)_
