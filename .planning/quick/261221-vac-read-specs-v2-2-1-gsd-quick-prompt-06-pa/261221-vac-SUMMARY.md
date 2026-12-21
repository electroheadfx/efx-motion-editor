---
phase: 261221-vac
plan: 01
subsystem: paint-engine
tags: [paper-tooth-v2, paper-free-deposit, SOLID_HEIGHT, normalized-film, toothVisibility, TOOTH_BURIAL_FRACTION, MEDIUM_FILM_REFERENCE, filmReferenceFor, uToothFilmRef, paperColourVis, granGate, solidSurf, reliefReplace, tooth-burial-probe, skill-docs]

# Dependency graph
requires:
  - phase: 261220-gs6
    provides: thickness-gated display tooth law (toothGate / toothVisibility raw TOOTH_BURIAL_THICKNESS 0.008, TOOTH_GATE_GLSL interpolated once via toothHelpers, reliefTooth + solidSurf tooth term, pure deposits, 16-unit display budget)
provides:
  - "Law 1 — paper-free surface deposit: SOLID_HEIGHT is the constant '  float height = 0.5;'; uPaper / uSolidToothLo / uSolidToothHi dropped from SOLID_GATHER_UNIFORMS and Engine.bindGather (unit-12 base bind and every tip uniform stay); the deposited thickness is the paint's own tip/footprint shape (probe paperFree |paperCorr| 0.075 <= 0.1)"
  - "Law 2 — display-only tooth via the UNSQUARED normalized film gate: toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)), TOOTH_BURIAL_FRACTION = 0.5 (film 0.25 -> tooth 0.5 exactly), MEDIUM_FILM_REFERENCE (8 calibrated entries), filmReferenceFor(id) (0 for watercolor / Pen 1B / unknown), GLSL uniform float uToothFilmRef bound from Engine.setBrush/drawDisplay; legacy raw TOOTH_BURIAL_THICKNESS 0.008 preserved for filmRef 0; the five gated paper reads: reliefTooth, solidSurf's paper term, paperColourVis (paperColour delegates at 1.0), display granulation via granGate (layer arm max proxy), study paper tint"
  - "Law 3 — relative solidSurf: return amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5)); keeping float h = thickness * uSolidFilmScale; the paper emboss is a bounded +/- uSolidPaperDepth/2 modulation of the paint relief (probe dominance ratio 0.031, bareTooth 1)"
  - "Law 4 — manual-only Replace: Medium survey presets reliefReplace: 0 (8 presets; pen stays 0), const replace = P.reliefReplace; (no replaceDrive / replaceSpeed / speedDrive / REPLACE_SPEED_*); the owk erode gate, the RG Y-lane weight and the Render-tab Replace row stay; neutral identity (reliefReplace 0) byte-identical"
  - "Rebuilt tooth-burial v2 probe scene (default brush bristle-acrylic, sheet 1024): filmDistribution with toothAtMedian/toothAtP90/toothAtP99 + calibratedRef + calibrationError, paperFree, dominance, emboss/colour seed-toggle rows, colour bands, fallback rows, light p = 0.25 row, repeat 1/2/4/8 accumulation rows; probe JSON assertions ALL PASS; neutral-identity compare PASS"
  - "Four paint skill families updated to the v2 law with documented limits; 11 live UAT rows left PENDING"
affects: [efx-paint-decal-relief, efx-paint-emboss-light, efx-studio-paint, efx-paint-solid-bristle, toothGate, shaders, Engine, brushes, medium-engine probe]

# Actuals (#2632) — chars/4 over the realized diff (205,796 bytes / 4 = 51,449; same scale as the plan's estimate.tokens 60000)
actuals:
  tokens: 51449
  tasks: 3
  commits: 3
commits: 3
plan_head_before: feafa23351aba0b34d85c751ab667d461faaace1
plan_head_after: a14e6592cc7466d942069ca1a07a1d7b80cead4b

tech-stack:
  added: []
  patterns:
    - "Paper-free deposit: SOLID_HEIGHT reduced to the constant band centre 0.5; the gather carries no paper sampler and no solid tooth band uniforms — relief measures the paint's own thickness only"
    - "UNSQUARED normalized film gate: toothVisibility(thickness, filmRef = 0) branches on uniform float uToothFilmRef before the untouched legacy raw return (filmRef 0 reproduces the raw gate byte-for-byte); filmReferenceFor fails closed to 0"
    - "Calibration rule: MEDIUM_FILM_REFERENCE[id] = Number((2 * medianFilm).toPrecision(4)) from ONE full-pressure p = 1.0 single stroke on a fresh sheet (canonical Medium landing bag); probe asserts calibrationError <= 0.01 and toothAtMedian <= 1e-4, toothAtP90/P99 === 0"
    - "Relative paper-emboss modulation: solidSurf = amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5)) — bounded, vanishes at thickness 0 and tooth 0.5, cannot out-shout the paint relief at any thickness"
    - "TS granGate helper for the display granulation line (runs before layerMix): non-layer texture(uRelief, uv).x, layer max of uRelief/uLayerRelief"

key-files:
  created:
    - .planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md (this file, uncommitted — orchestrator commits quick docs)
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/underlayPickup.test.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/solid-tuning.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md

key-decisions:
  - "Law 3 implemented as the RELATIVE modulation with the existing uSolidPaperDepth (0.4 default), keeping float h = thickness * uSolidFilmScale; no uniform or constant added; the dominance row passed at the default (paperGradient/paintGradient 0.031), so the SOLID_PAPER_RELIEF_WEIGHT fallback lever was NOT installed"
  - "The gate is UNSQUARED: toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)) — film 0.25 -> tooth 0.5 exactly; om0's squared gate is NOT resurrected"
  - "MEDIUM_FILM_REFERENCE calibrated as Number((2 * medianFilm).toPrecision(4)) from one full-pressure p = 1.0 single stroke on a fresh sheet, canonical Medium landing bag; default probe brush bristle-acrylic (pressure-driven); bristle-solid / bristle-solid-paint calibrated but pressure-invariant by shipped law (not used for the light/accumulation rows)"
  - "Display granulation gated via TS helper granGate (layer arm = max of uRelief / uLayerRelief) because the granulation line runs before layerMix and reliefAt is not in scope there; filmPresence granulation in advectInkFS untouched"
  - "paperColourVis(paper, base, vis) with paperColour delegating at vis 1.0 so paperSwatchFS / paperSheetFS stay byte-identical"
  - "Law 4: Medium surface presets reliefReplace 0 (8 preset bags; pen stays 0), const replace = P.reliefReplace; the pressure/speed drive removed completely; the owk erode gate, the layer per-texel weight (slbReplaceW / layerReplaceW / mlbFieldY) and the Render-tab Replace row stay manual-only, default 0 = inert"
  - "No om0 deposit mechanisms resurrected: no uReliefSnap uniform, no gather-side TOOTH_GATE_GLSL interpolation or uToothFilmRef bind, no beginBristles blit"

patterns-established:
  - "Paper-free gather + display-only thickness-gated tooth: the deposit carries only paint shape; every paper read (emboss taps, solidSurf paper term, colour tint, granulation, study tint) multiplies by toothVisibility of the paint's own thickness"
  - "Per-response calibrated film reference (full-pressure median film x2) with fail-closed filmReferenceFor and raw 0.008 fallback for ids without an entry"
  - "Probe evidence rows as executable assertions: calibrationError <= 0.01, tooth quantiles, |paperCorr| <= 0.1, dominance ratio, seed-toggle emboss/colour byte identity in the buried interior, light p = 0.25 tooth > 0, accumulation 1/2/4/8 monotone"

requirements-completed: [vac-01, vac-02, vac-03, vac-04]

coverage:
  - id: D1
    description: "Laws 1-3: paper-free SOLID_HEIGHT + gather uniform drops, unsquared normalized film gate + uToothFilmRef, gated display paper reads (reliefTooth, solidSurf relative term, paperColourVis, granGate, study tint), Engine wire + pin updates"
    requirement: vac-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/scattering.test.ts src/playground/underlayPickup.test.ts src/playground/decalNormal.test.ts src/playground/decalRelief.test.ts src/playground/coverageLifecycle.test.ts (green)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Law 3 dominance row on the probe: paperGradient <= paintGradient at film >= 0.25, bareTooth 1; relative solidSurf literal pinned"
    requirement: vac-02
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial -> dominance.ratio 0.0310, bareTooth 1, filmFloor 0.007385 (= 0.25 * filmRef)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Law 4 Replace retirement (presets 0, drive gone, const replace = P.reliefReplace), tooth-burial v2 probe scene, 8-response MEDIUM_FILM_REFERENCE calibration, probe rows assertions, neutral identity"
    requirement: vac-03
    verification:
      - kind: integration
        ref: "eight tooth-burial captures + node assertion script -> ALL ASSERTIONS PASS; neutral-identity compare -> RESULT: PASS — all 12 fields equal; package vitest 67 files 1658 passed 8 skipped"
        status: pass
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts (green)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Skill docs updated to the v2 law + documented limits; full gate matrix; SUMMARY with measured table, probe rows and 11 PENDING live UAT rows"
    requirement: vac-04
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec tsc --noEmit (all green)"
        status: pass
      - kind: other
        ref: "pnpm --dir app exec vitest run — 524 passed | 2 failed files (9 tests), both pre-existing and byte-identical at base feafa2335 (deferred-items.md)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The 11 live UAT rows on the artist's screen (big-pressure Medium smooth, light single stroke grain weaker, pressure ramp fades, stacked light strokes bury, high-pressure beside stack, feathered edge, bare paper, watercolor, accumulate over bump, manual Replace planes, leave/reopen re-render)"
    verification: []
    human_judgment: true
    rationale: "Paper-grain look is an artist visual judgment on the Studio live / committed / re-render surfaces — cannot be automated; all 11 rows stay PENDING until the artist's live UAT."

# Metrics
duration: 2h 32m
completed: 2026-12-21
status: complete
uat: failed
reverted: 9bb48cd96
---

# Phase 261221-vac Plan 01: paper tooth v2 — Summary

**Paper tooth v2: paper-free surface deposit, unsquared normalized film gate with calibrated `MEDIUM_FILM_REFERENCE`, relative `solidSurf`, manual-only Replace, rebuilt tooth-burial v2 probe and 11 PENDING live UAT rows**

## Performance

- **Duration:** 2h 32m
- **Started:** 2026-12-21T20:42:45+01:00 (base commit feafa2335)
- **Completed:** 2026-12-21T23:14:35+01:00 (Task 3 commit a14e6592c)
- **Tasks:** 3 completed
- **Files modified:** 29 (19 package/probe + 4 app tests + 10 skill docs; 29 files, 1427 insertions, 479 deletions)

## Accomplishments

- **Law 1 — paper-free deposit.** `SOLID_HEIGHT` is now the constant `'  float height = 0.5;'`; `uPaper`, `uSolidToothLo`, `uSolidToothHi` are dropped from `SOLID_GATHER_UNIFORMS` and `Engine.bindGather` (unit-12 base bind and every tip uniform stay). The deposited thickness is the paint's own tip/footprint shape — the probe's paper-free row measures `paperCorr` 0.0748 (≤ 0.1).
- **Law 2 — display-only tooth, unsquared normalized film gate.** `toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))` with `TOOTH_BURIAL_FRACTION = 0.5` (film 0.25 → tooth 0.5 exactly). `MEDIUM_FILM_REFERENCE` holds the eight calibrated values; `filmReferenceFor(id)` falls back to 0 (raw `TOOTH_BURIAL_THICKNESS` 0.008 gate) for watercolor / Pen 1B / unknown ids. `TOOTH_GATE_GLSL` declares `uniform float uToothFilmRef` and the filmRef branch before the byte-identical legacy return; `Engine.setBrush` stores `this.toothFilmRef = filmReferenceFor(b.id)`; `Engine.drawDisplay` binds `uToothFilmRef`. The five gated paper reads: `reliefTooth`, `solidSurf`'s paper term, `paperColourVis` (with `paperColour` delegating at vis 1.0 → swatch/sheet byte-identical), the display granulation via TS helper `granGate` (layer arm = `max(texture(uRelief, uv).x, texture(uLayerRelief, uv).x)`), and the study paper tint.
- **Law 3 — relative `solidSurf`.** `return amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5));` keeping `float h = thickness * uSolidFilmScale;` — a bounded ±`uSolidPaperDepth`/2 modulation that vanishes at thickness 0 and tooth 0.5. The probe dominance row passes at the 0.4 default (ratio 0.031): the `SOLID_PAPER_RELIEF_WEIGHT` fallback lever was not needed or installed.
- **Law 4 — manual-only Replace.** Medium surface presets carry `reliefReplace: 0` (8 presets; pen stays 0); the pressure/speed drive is gone (`replaceDrive`, `replaceSpeed`, `speedDrive`, `REPLACE_SPEED_*` removed); `const replace = P.reliefReplace;`. The owk erode gate, the layer per-texel weight and the Render-tab Replace row stay manual-only, default 0 = inert; neutral identity compares PASS.
- **Probe scene `tooth-burial` v2** (default brush `bristle-acrylic`, sheet 1024): `filmDistribution` (with `toothAtMedian`/`toothAtP90`/`toothAtP99`, `calibratedRef`, `calibrationError`), `paperFree`, `dominance`, `emboss`/`colourSeed` seed-toggle rows, four `colour` bands, `fallbackRows` (round, filmRef 0), `light` p = 0.25 row, `repeat` 1/2/4/8 accumulation rows. All eight response JSONs pass the assertion script (`ALL ASSERTIONS PASS`); omitting `--brush` resolves `bristle-acrylic` and equals the explicit capture on all 15 fields.
- **Skill docs**: the four families (`efx-studio-paint`, `efx-paint-decal-relief`, `efx-paint-emboss-light`, `efx-paint-solid-bristle` + references) carry the v2 law, the calibrated table, the probe gate and the documented limits; the withdrawn fte drive UAT rows are removed.

## Task Commits

Each task was committed atomically on `gsd/phase-67-decal-relief-paper-grain`:

1. **Task 1: The v2 law end-to-end — paper-free deposit, unsquared normalized film gate, gated paper reads, relative solidSurf, Engine uToothFilmRef wire** - `ab66014aa` (feat, 9 files, +307/−81)
2. **Task 2: Retire the light-touch Replace drive and rebuild + calibrate the tooth-burial probe scene** - `8227f230d` (fix, 13 files, +864/−251)
3. **Task 3: Skill docs — carry the paper tooth v2 law through the four paint skill families** - `a14e6592c` (docs, 10 files, +268/−159)

**Plan metadata (docs commit):** not made here — the orchestrator commits the quick docs artifacts (`261221-vac-SUMMARY.md`, `deferred-items.md` left uncommitted); no ROADMAP/STATE update was made by this executor.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `TOOTH_BURIAL_FRACTION` 0.5, `MEDIUM_FILM_REFERENCE` (8 calibrated values), `filmReferenceFor`, normalized `toothVisibility(thickness, filmRef = 0)` (UNSQUARED) with raw fallback
- `packages/efx-watercolor/src/playground/toothGate.test.ts` — normalized law pins (ref 0.0095 fixtures: 0 → 1, 0.125 → 0.84375, 0.25 → 0.5 exact, 0.5 → 0, ≥ ref → 0, negative → 1), legacy fallback pins (omitted / 0 / NaN / negative), fail-closed, 8-id table shape, `filmReferenceFor`
- `packages/efx-watercolor/src/playground/shaders.ts` — `TOOTH_BURIAL_FRACTION` import + interpolated const, `uniform float uToothFilmRef;` + filmRef branch in `TOOTH_GATE_GLSL`, `SOLID_HEIGHT` constant 0.5, gather uniform drops, `paperColourVis` + `paperColour` delegate, display paper line + granulation gate + study tint gate, relative `solidSurf`
- `packages/efx-watercolor/src/playground/Engine.ts` — `toothFilmRef` field, `setBrush` store, `drawDisplay` bind; gather paper/tooth-band binds + imports removed; Replace drive removed; `const replace = P.reliefReplace;`
- `packages/efx-watercolor/src/playground/brushes.ts` — eight Medium surface presets `reliefReplace: 0`
- `packages/efx-watercolor/src/playground/relief.test.ts`, `solidMarker.test.ts`, `solidTuning.test.ts`, `scattering.test.ts`, `underlayPickup.test.ts`, `brushes.test.ts` — gate-body/display/Engine source pins, gather uniform removals, Replace pin flips, preset fixtures
- `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts`, `aquarelleToolFamily.test.ts`, `brushGroupMedium.test.ts`, `aquarelleRecordState.sessionMemory.test.ts` — preset `reliefReplace: 0` fixtures
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — fte drive helpers removed; tooth-burial v2 scene (`toothBurialParams`, `toothBurialEntry` with pressure, `toothBurialDominance`, `toothBurialFilmShape`, `toothBurialPaperG`, `toothBurialBandRaster`, `toothBurialBoxDiff`, `TOOTH_BURIAL_BANDS`, `TOOTH_BURIAL_FALLBACK_BANDS`, `TOOTH_BURIAL_REPEAT_COUNTS`) + registration
- `packages/efx-watercolor/probe/medium-engine/run.mjs`, `compare.mjs`, `harness.test.ts` — tooth-burial gate/scenario/brush/size registration, compare predicate, harness pins (fte drive symbols pinned absent; tooth-burial describe)
- `.claude/skills/efx-studio-paint/SKILL.md` — v2 law, limits, table rows, debugging item 8
- `.claude/skills/efx-paint-decal-relief/SKILL.md`, `references/decal-relief.md` — v2 tooth law section, calibrated table, formulas, seams (new tooth-gate TS twin row), gates
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — manual Replace (fte drive retired), thickness paragraph, gates/UAT
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/surface-law.md`, `solid-tuning.md`, `seams-and-files.md`, `verification-gates.md`, `shared-engine.md` — paper-free gather + calibrated film reference, relative solidSurf, manual Replace, tooth-burial gate row, documented limits

## Calibrated `MEDIUM_FILM_REFERENCE` (`tooth-burial` probe, full-pressure p = 1.0 single stroke, sheet 1024)

Reference rule: `ref = Number((2 * medianFilm).toPrecision(4))` — calibrationError is `|toothFilmRef - calibratedRef| / calibratedRef` on the final re-run with the shipped table.

| response | medianFilm | filmP90 | filmP99 | reference | calibrationError |
| --- | --- | --- | --- | --- | --- |
| bristle-round | 0.035247802734375 | 0.05804443359375 | 0.06011962890625 | 0.0705 | 0 |
| bristle-acrylic | 0.0147705078125 | 0.027740478515625 | 0.0291290283203125 | 0.02954 | 0 |
| bristle-impasto-soft | 0.0665283203125 | 0.1134033203125 | 0.11749267578125 | 0.1331 | 0 |
| bristle-impasto-hard | 0.0543212890625 | 0.09515380859375 | 0.1055908203125 | 0.1086 | 0 |
| bristle-chalk | 0.034027099609375 | 0.057525634765625 | 0.059906005859375 | 0.06805 | 0 |
| bristle-fiber-soft | 0.003513336181640625 | 0.006977081298828125 | 0.00726318359375 | 0.007027 | 0 |
| bristle-solid | 0.01210784912109375 | 0.0229949951171875 | 0.0239105224609375 | 0.02422 | 0 |
| bristle-solid-paint | 0.0120849609375 | 0.02294921875 | 0.0238800048828125 | 0.02417 | 0 |

Calibration guard: all eight within `calibrationError <= 0.01` (all 0); `toothAtMedian <= 1e-4` (max 3.18e-07 on impasto-soft); `toothAtP90 === 0` and `toothAtP99 === 0` for every response. Measured reliefPeak / coveredTexels per response: round 0.0618896484375 / 235269; acrylic 0.0301666259765625 / 223350; impasto-soft 0.12005615234375 / 211417; impasto-hard 0.1114501953125 / 331590; chalk 0.06158447265625 / 144035; fiber-soft 0.0074462890625 / 286977; solid 0.024505615234375 / 280535; solid-paint 0.024444580078125 / 280535.

## Probe evidence — default run (`bristle-acrylic`, sheet 1024)

- `filmRef` 0.02954, `burialRaw` 0.01477 (= 0.5 × filmRef), `calibratedRef` 0.02954, `calibrationError` 0
- `filmDistribution`: `reliefPeak` 0.0301666259765625, `medianFilm` 0.0147705078125, `filmP90` 0.027740478515625, `filmP99` 0.0291290283203125, `coveredTexels` 223350, `toothAtMedian` 0, `toothAtP90` 0, `toothAtP99` 0
- `paperFree` (repeat box, 21320 texels, 21320 covered): meanThickness 0.023729820680886676, peakThickness 0.02996826171875, thicknessStd 0.006268836642668263, **paperCorr 0.07482601059804997** (≤ 0.1), paperSlope 0.0033215454736188737, paperModulation 0.00046907203706173943, belowBurialFraction 0.1428236397748593, meanToothVisibility 0.01931066015725361, gradient 0.00019364259994704362
- `dominance` (21320 texels): paintGradient 0.00019364259994704362, paperGradient 6.007644890635542e-06, **ratio 0.031024396967808128**, filmFloor 0.007385 (= 0.25 × filmRef), bareTooth 1
- `emboss` (paper-seed toggle on `exportCanvas('reliefShade')`, seeds 0.021141508361324668 → 1.0211415083613247): buriedInteriorTexels 103953 / **buriedInteriorDifferingBytes 0**; thinRimTexels 77511 / **thinRimDifferingBytes 7731**
- `colourSeed` (paper-seed toggle on `exportCanvas('paper')`): buriedInteriorTexels 103953 / **buriedInteriorDifferingBytes 0**; thinRimTexels 77511 / **thinRimDifferingBytes 214829**
- `colour` rows (`depositDecalRelief` bands, `exportCanvas('paper', true|false)`):

| band | thickness | tooth | differingBytes | maxAbsDelta | texels |
| --- | --- | --- | --- | --- | --- |
| bare | 0 | 1 | 201255 | 19 | 73954 |
| thin | 0.002954 | 0.896 | 200104 | 17 | 73954 |
| half | 0.01477 | 0 | 0 | 0 | 74672 |
| thick | 0.02954 | 0 | 0 | 0 | 73954 |

- `fallbackFilmRef` 0, `fallbackRows` (`round` brush, legacy raw gate):

| row | thickness | tooth | differingBytes | maxAbsDelta | texels |
| --- | --- | --- | --- | --- | --- |
| legacy-thin | 0.004 | 0.5 | 183331 | 9 | 73954 |
| legacy-buried | 0.008 | 0 | 0 | 0 | 73954 |

- `light` (p = 0.25 single stroke): pressure 0.25, coveredTexels 75425, medianThickness 0.004486083984375, reliefPeak 0.0061492919921875, **tooth 0.7792843055110364** (> 0, < 1)
- `repeat` accumulation rows (p = 0.25; texels 21320, coveredTexels 21320 each):

| strokes | meanThickness | peakThickness | thicknessStd | paperCorr | paperSlope | paperModulation | belowBurialFraction | meanToothVisibility | gradient |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0.0048606229879619035 | 0.006011962890625 | 0.0012716930305767403 | 0.08369904132776752 | 0.000753708535279968 | 0.00010643948752247653 | 1 | 0.7365457968981843 | 5.7273503698355966e-05 |
| 2 | 0.009594090749801436 | 0.01187896728515625 | 0.0025731400832911277 | 0.08667676382663826 | 0.0015793077870109784 | 0.00022303145529228136 | 1 | 0.2916950955303405 | 8.754227362529692e-05 |
| 4 | 0.018963853145406124 | 0.023529052734375 | 0.005102254842963862 | 0.09437210836149515 | 0.003409623791832284 | 0.000481510546928149 | 0.16641651031894936 | 0.06646504085300685 | 0.00012452687515779017 |
| 8 | 0.03740149689436406 | 0.046722412109375 | 0.009806870275189606 | 0.09945814709032443 | 0.006906713688500203 | 0.0009753731463255381 | 0.06055347091932458 | 0.014905980561510948 | 0.0001757432423092867 |

meanThickness strictly increases, meanToothVisibility strictly decreases (0.737 → 0.015 ≤ 0.05 at 8 strokes).

- Default-brush check: `tooth-burial-default.json` equals the explicit `bristle-acrylic` capture on all 15 fields (omitting `--brush` resolves `bristle-acrylic`).
- Assertion script over the eight captures → `ALL ASSERTIONS PASS`.

## Neutral identity

`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` → `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` (exit 0). Digests: digestPaper d2bd637a, digestTransparent 291d4a11, digestWhite 6ba88334, digestPigment 13b8af1d; byteLength 262144 (256×256); opaqueExportMinAlpha 255 (surface paper); visibleAlphaMaxDelta 0; visibleAlphaSamples 1637; visibleAlphaWorstAt x=169, y=94. Manual Replace at 0 stays inert and byte-identical.

## Gate results (Task 3 full matrix)

- `pnpm --dir packages/efx-watercolor run build` — green
- `pnpm --dir packages/efx-watercolor run check` (`tsc --noEmit`) — green
- `pnpm --dir packages/efx-watercolor exec vitest run` — 67 files, **1658 passed**, 8 skipped (1666), 0 failed
- `pnpm --dir app exec vitest run` — 524 passed | 2 failed files (2 skipped), 11251 passed | 9 failed | 1 skipped | 96 todo. The 9 failures are **pre-existing and unrelated** (our diff touches none of these files; `git diff feafa2335..HEAD` does not include them): `PhysicsPaintReferenceGhost.test.ts` (8, `scratchCtx.getImageData is not a function` — test stub lacks the scratch-canvas methods; logged in 261220-gs6/ibm/f3y deferred-items) and `projectIoFailureDialog.test.ts` (1, `autoSave.ts` latch source-pin count 1 vs 2). Logged in this quick's `deferred-items.md`, not fixed (scope boundary)
- `pnpm --dir app exec tsc --noEmit` — exit 0
- Tooth-burial probe + assertion script — `ALL ASSERTIONS PASS`
- Neutral-identity run + `compare.mjs neutral-identity` — PASS (12 fields)

## Documented limits

- `bristle-solid` and `bristle-solid-paint` are pressure-invariant by shipped law (concentration gated to 1, `SOLID_EMBOSS_REFERENCE` emboss) — their `MEDIUM_FILM_REFERENCE` entries are calibrated but are NOT used for the light-stroke / accumulation probe rows (those run on `bristle-acrylic`).
- Watercolor, Pen 1B and unknown response ids keep the raw `TOOTH_BURIAL_THICKNESS` 0.008 gate (`filmRef` 0) — unchanged by design.
- The layer granulation gate uses `max(texture(uRelief, uv).x, texture(uLayerRelief, uv).x)` because the display granulation line runs before `${layerMix}` — `reliefAt` is not yet in scope there (proxy).
- One scalar `uToothFilmRef` follows the current/last brush (`setBrush` → `filmReferenceFor(b.id)`, same model as `uSolidLive`): a sheet mixing responses reads the last brush's reference.
- Law-3 fallback lever `SOLID_PAPER_RELIEF_WEIGHT` (≤ 0.25) exists only as a documented lever — NOT installed; the dominance row passed at the 0.4 default (ratio 0.031).
- The probe ink-parity bundle is stale and out of scope (not touched).
- `filmReferenceFor` fails closed to 0 for non-finite / non-positive / name-collision ids (`'toString'`/`'constructor'`); non-finite thickness fails closed to 0.

## Pending LIVE UAT rows (NOT DONE — awaiting the artist's live UAT)

_Automated evidence above is green, but every row below stays **PENDING** until the artist verifies it live in the Studio. Do not mark them done before that._

| # | Scenario | Expected | Surface | Status |
| --- | --- | --- | --- | --- |
| 1 | Pen, big pressure, Medium response | smooth paint, NO paper grain — neither in the emboss shading nor in the colour; only the paint's own relief | Studio paint | PENDING |
| 2 | Pen, light pressure, single stroke | thin paint, the paper grain shows — weaker than before (the paper emboss no longer out-shouts the paint relief) | Studio paint | PENDING |
| 3 | Pressure ramp light → hard on one stroke | the grain fades continuously to 0 (all transitions) | Studio paint | PENDING |
| 4 | Light-pressure strokes stacked on the same spot | the thickness accumulates, the grain disappears as the film builds | Studio paint | PENDING |
| 5 | High-pressure stroke beside a stack | both read smooth; the paint relief (ridges, edges) reads stronger than the paper grain | Studio paint | PENDING |
| 6 | A thick stroke's feathered / sketched edge | the grain returns on the thin edge | Studio paint | PENDING |
| 7 | Bare paper | full tooth, unchanged | Studio paper | PENDING |
| 8 | Watercolor | unchanged (raw gate, no film reference) | Studio paint (watercolor) | PENDING |
| 9 | Stroke over a previous bump, light pressure | it ACCUMULATES (additive) — no light-pressure planing; the Replace row at 0 is inert | Studio paint | PENDING |
| 10 | Replace row set by hand (e.g. 100) | the manual owk Replace still planes the relief | Studio Render tab (Replace row) + Studio paint | PENDING |
| 11 | Leave/reopen + forced re-render | live = committed = export | Studio paint (re-render) | PENDING |

## Decisions Made

- Law 3 relative modulation with the existing `uSolidPaperDepth` (0.4 default), keeping `float h = thickness * uSolidFilmScale;` — no new uniform/constant; dominance row passed → fallback lever not needed.
- Unsquared normalized gate (film 0.25 → tooth exactly 0.5), `TOOTH_BURIAL_FRACTION` 0.5, raw 0.008 fallback for `filmRef` 0.
- `MEDIUM_FILM_REFERENCE` calibrated from one full-pressure p = 1.0 single stroke on a fresh sheet, `ref = Number((2 * medianFilm).toPrecision(4))`; default probe brush `bristle-acrylic`.
- Display granulation gated through TS helper `granGate` (layer arm max proxy) since the line precedes `layerMix`.
- `paperColourVis` with `paperColour` vis-1.0 delegate (swatch/sheet byte-identical).
- Law 4 manual-only Replace: presets `reliefReplace: 0`, `const replace = P.reliefReplace;`, owk erode/layer weight + Render row stay; drive symbols removed.
- No om0 deposit mechanisms resurrected.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `resolvedBrush` ternary kept contiguous for the harness pin**
- **Found during:** Task 2 (probe registration)
- **Issue:** The pinned substring `scenario === 'tooth-burial' ? 'bristle-acrylic'` in `harness.test.ts` requires the ternary on one line; the formatter had split it across lines, failing the harness pin.
- **Fix:** kept the ternary single-line (`resolvedBrush` chain) with the explanatory comment on the preceding line.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` green; default run resolves `bristle-acrylic`
- **Committed in:** `8227f230d` (Task 2 commit)

**2. [Rule 1 - Bug] non-existent `toothBurial.test.ts` referenced in skill docs**
- **Found during:** Task 3 (verification-gates / seams sweep)
- **Issue:** Three skill doc spots named a `toothBurial.test.ts` that does not exist in the repo.
- **Fix:** replaced with the real test files (`toothGate.test.ts`, `relief.test.ts`, `solidMarker.test.ts`, `solidTuning.test.ts`) in `references/decal-relief.md`, `references/seams-and-files.md`, `references/verification-gates.md`.
- **Files modified:** `.claude/skills/efx-paint-decal-relief/references/decal-relief.md`, `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md`, `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md`
- **Verification:** `ls packages/efx-watercolor/src/playground/toothGate.test.ts` etc. exist; grep shows no `toothBurial.test.ts` reference
- **Committed in:** `a14e6592c` (Task 3 commit)

---

**Total deviations:** 2 auto-fixed (2 Rule 1 bugs)
**Impact on plan:** Both were small correctness fixes to probe registration pin + doc accuracy. No scope creep — no deposit, param, UI, watercolor or sampler change beyond the plan.

## Issues Encountered

- Pre-existing app test failures in `pnpm --dir app exec vitest run` (9 tests in 2 unrelated files: `PhysicsPaintReferenceGhost.test.ts` ×8, `projectIoFailureDialog.test.ts` ×1) — verified byte-identical between base `feafa2335` and HEAD, logged in `deferred-items.md`, not fixed (scope boundary).
- Inline in-task errors (already fixed, no deviation): Edit tool required a prior Read on `run.mjs` / `compare.mjs` before editing; a comment mentioning `uToothFilmRef` would have broken the `grep -c 'uToothFilmRef' ... == 1` guard (comment reworded); template-literal escaping in the shader snippet fixed on the spot.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- The paper tooth v2 law (laws 1–4) is implemented, pinned and evidence-backed (probe `ALL ASSERTIONS PASS`, neutral-identity PASS, package vitest green, app tsc green, app vitest green except the 2 pre-existing unrelated files).
- **Blocker for closing:** the 11 live UAT rows above stay PENDING until the artist's live Studio verification.
- Orchestrator Step 8 handles the docs commit (`261221-vac-SUMMARY.md`, `deferred-items.md`) — no ROADMAP/STATE update was made by this executor. `deferred-items.md` records the pre-existing app failures.

## Self-Check: PASSED

- SUMMARY file exists: `261221-vac-SUMMARY.md` (status: complete, uat: pending)
- Key files exist: toothGate.ts, shaders.ts, Engine.ts, brushes.ts, probe.ts, the 10 skill docs
- Commits exist and are ancestors of HEAD: `ab66014aa`, `8227f230d`, `a14e6592c`
- Measured ledger: `commits: 3`, `plan_head_before: feafa23351aba0b34d85c751ab667d461faaace1`, `plan_head_after: a14e6592cc7466d942069ca1a07a1d7b80cead4b`

---

## Failed live UAT (artist, 2026-12-21) — closed as failed, reverted

The artist's live verdict on Quick 06: « c'est un échec » —

- **le rendu est moins beau** — the paper-free deposit + relative `solidSurf` changed the paint look; the artist wants the previous render back;
- **le relief a toujours le relief du papier** — the paper tooth is still read in the relief;
- **le relief du papier est plus naturel dans l'ensemble mais il s'applique uniformément** — the display-side paper tooth reads more natural overall, but uniformly;
- **superposer les coups de pinceau donne un rendu de montagne pas naturel** — stacked strokes read as unnatural mountains (the paper-free constant-threshold gather deposit + the flat accumulation).

**Closure:** code reverted in `9bb48cd96` (`revert(261221-vac): withdraw the paper tooth v2 law after failed live UAT`) — the code tree is restored to `feafa2335`; this artifact keeps the measured record and the failure analysis.
