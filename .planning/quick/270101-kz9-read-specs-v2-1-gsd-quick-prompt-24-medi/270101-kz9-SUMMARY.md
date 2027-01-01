---
phase: 270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi
plan: 01
subsystem: watercolor-paint
tags: [watercolor, relief, crest-light, emboss, shaders, probe, harness, calibration-accepted]
status: complete

# Dependency graph
requires:
  - phase: quick 261206-gjh
    provides: Solid Bristle Q2b study surface law — solidAmp / solidW / solidBury, crestGlint, surface display variants
  - phase: quick 261220-ibm
    provides: per-stroke Emboss gain (solidAmp, SOLID_EMBOSS_REFERENCE, SOLID_TUNING rows)
  - phase: quick 261222-tgt
    provides: paper-emboss split (uPaperEmboss)
  - phase: quick 261222-fhh
    provides: study display law (uPaperFond / fondComp / neutralGate; studyShadeC, SOLID_SHADE_MIN / SOLID_SHADE_MAX)
  - phase: quick 261222-vo7
    provides: Medium edge-thickness ridge / relief deposit (reliefAmount, RIDGE_GAIN)
provides:
  - RELIEF_CREST_GAIN in packages/efx-watercolor/src/playground/bristles.ts (committed 4.0 — calibration accepted by the human after the ladder stop)
  - surface-arm crestLift law in shaders.ts displaySource — declared after nSurf, computed after studyShadeC, applied bounded after lit += vec3(crestGlint) inside the existing fondComp surface template
  - mode-4 surface guard gains && crestLift == 0.0 (neutral guard unchanged); litLinear unchanged; mode 5 not widened
  - relief-crest probe scenario (six rows, all pass) + committed baselines/relief-crest.json + harness baseline/row-evidence pins
  - recalibrated probe bars (crestLiftMin 0.03, crestMaxLiftMin 0.3, nearPaperLumaMin 0.7 near-paper fringe exclusion)
affects: [efx-paint-emboss-light skill, efx-paint-solid-bristle surface-law reference, medium-engine probe harness, live UAT]

# Actuals (#2632) — pairs with the plan's estimate (tokens 70000, tasks 3, confidence low)
actuals:
  tokens: 330000
  basis: touched
  tasks: 3
  commits: 4

# Measured commit ledger (#3968)
commits: 4
plan_head_before: 2c5ccfebf0e105f1a0aca40b533d4bc36fa91800
plan_head_after: d4c4b0358c5d55389acbeff15f04a0861d337265

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Additive crest light on the surface display arm: crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * glslFloat(RELIEF_CREST_GAIN), applied as min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0))"
    - "Surface-only shader output embedded at the top of the existing fondComp surface template (no new interpolation, no new ': \"\";' fragment; neutral display bytes identical)"
    - "Value-agnostic gain pins via glsl(BRISTLES_NS.RELIEF_CREST_GAIN!) so the calibration loop never fails a test"
    - "Probe scene writes the canonical (0..100) Solid landing bag (solidCanonicalParams) so the adapter configure() converts ONCE and Emboss row 2 lands solidAmp 1"
    - "Near-paper fringe exclusion: painted texels whose intensity-0 gate luma >= nearPaperLumaMin (0.7) are excluded from the clip count and reported in fringeClipped (evidence)"

key-files:
  created:
    - packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json
  modified:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/lightResponse.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md

key-decisions:
  - "Crest apply embedded at the TOP of the existing fondComp surface template literal — the ${fondComp} interpolation sits directly after lit += vec3(crestGlint); and falls back to the same ': \"\";', so no new interpolation and no new surface fragment (ten ': \"\";' fragments, eight fragment names stay pinned; neutral displayFS/displayLayerFS bytes identical)"
  - "Declaration goes AFTER vec3 nSurf = vec3(0.0, 0.0, 1.0); (contiguous 4-line chunk pin stays intact); compute goes directly after shade = neutralShade + solidW * (studyShadeC - neutralShade); inside the uFlat < 0.5 && solidW > 0.0 study block"
  - "Mode-4 surface guard gains && crestLift == 0.0 (the crest light is a lit-only lift; while crestLift > 0 the lit-derived else runs); neutral guard stays if (shade == 1.0 && crestGlint == 0.0){; litLinear unchanged; mode 5 reliefShade export NOT widened"
  - "Calibration ACCEPTED at 4.0 (human checkpoint decision): do NOT raise the gain to ~16 (would blow the crests); the probe bars were recalibrated to the achieved read — crestLiftMin 0.03 (measured meanPositiveLift 0.0371) and crestMaxLiftMin 0.3 (measured maxLift 0.3383). The committed baseline is captured at 4.0 with the measured values"
  - "lightControl near-paper fringe exclusion (human checkpoint decision): a clipped texel counts against lightControl only where the paint is REAL — painted texels (pigment alpha >= 8) whose intensity-0 gate luma >= nearPaperLumaMin 0.7 (178.5/255) are excluded from clippedPainted and maxChannelLit and counted in fringeClipped. Grounded in the measured fringe texel: gate (185,178,169) -> luma 178.8 = 0.7011 at pigment alpha 18/255 (7% coverage) — the crest light's min(lit, vec3(1.0)) bound lifts a near-paper fringe texel to paper white (a clip of the documented bound, not a blown crest). The same exclusion excludes the 4 near-paper fringe clips of the dark stroke (gate lumas 185.0 / 192.9 / 201.5 / 201.8)"
  - "Light pigment sweep at gain 4.0: #b8ad9c clipped 40 -> #8f8576 clipped 7 -> #6f6558 clipped 1 fringe texel -> with the near-paper fringe exclusion clippedPainted 0; committed LIGHT_PIGMENT #6f6558"
  - "liveVsCommitted row uses the single-dab open-layer stroke (Q2b ruling: byte-exact live/committed screen equality is not an engine invariant for a multi-dab stroke; one dab through the open-layer path is exact — tooth-burial v3 row 6(c) precedent); blankScreenDigest guards against a vacuous pair"
  - "Probe row semantics: intensity 1 vs intensity 0 control twin (uLightIntensity 0 -> studyShadeC 1 -> crestLift 0 exactly); painted mask = pigment export alpha >= 8; luma = 0.2126 r + 0.7152 g + 0.0722 b; embossZero asserts marker amp 0 (ampMax 0, gMax 0) + center-band exact identity, whole-stroke paper-tooth study response recorded as evidence only"
  - "relief-crest defaults to sheet size 512 (run.mjs default + usage doc), like watercolor-gradient"
  - "relief-crest is a bristle-solid scene and carries the bristle film-blur visible-alpha skip: probe.ts visibleAlpha predicate and compare.mjs alphaLawFailures bristle clause both gained the relief-crest clause (kept identical clause for clause)"

requirements-completed: [kz9-01, kz9-02, kz9-03, kz9-04]

# Metrics
duration: 35min
started: 2027-01-01T14:43:57Z
completed: 2027-01-01T15:18:41Z
---

# Quick 270101-kz9 Plan 01: Medium relief crest light Summary

**Surface-arm crest light shipped (crestLift = solidAmp × max(studyShadeC − 1, 0) × RELIEF_CREST_GAIN 4.0, bounded at paper white, neutral bytes untouched), the relief-crest probe scene passes all six rows with the recalibrated bars (crestLiftMin 0.03, crestMaxLiftMin 0.3) and the committed baselines/relief-crest.json, and the emboss-light + solid-bristle skill docs record the law and the probe gate.**

## Human checkpoint decision — resolved (blocking-human)

The first executor run stopped at a `checkpoint:human-verify` (Gate: blocking-human) with an open calibration question (the SPEC bar 0.15 sRGB was unreachable on the locked gain ladder 2.0 → 4.0; lightControl clipped 1 near-paper fringe texel at the lightest pigment). The human resolved both questions:

1. **Calibration** — accept `RELIEF_CREST_GAIN` 4.0 and recalibrate the probe bars to the achieved read; do NOT raise the gain (≈ 16 was rejected — it would blow the crests). Commit the `relief-crest` baseline at gain 4.0 with the measured values; set the calibration targets to the achieved read (`crestLiftMin` ≈ 0.03 — the measured 0.0371 clears it with margin; plus a strong-crest maxLift bar at 0.3 — the measured 0.3383 clears it). The `thresholds` object and the row `pass` criteria reflect the recalibrated bars so the capture's `pass` is true.
2. **lightControl** — exclude near-paper fringe texels from the clip count: count clipped texels only where the paint is real (exclude near-paper-white thin-fringe texels, documented threshold grounded in the measured fringe texel). Document the criterion in the probe scene comment. With the fringe exclusion the lightControl row passes at the committed LIGHT_PIGMENT.

## Performance

- **Duration:** 35min (including the human checkpoint pause between the two executor runs)
- **Started:** 2027-01-01T14:43:57Z (first executor dispatch)
- **Completed:** 2027-01-01T15:18:41Z (continuation run after the checkpoint)
- **Tasks:** 3 completed of 3 (Task 1 + Task 2 in the first run, Task 2 continuation + Task 3 after the checkpoint)
- **Commits:** 4 measured from `plan_head_before` (d5f648faa, 977821b67, e6e6e6af0, d4c4b0358)

## Accomplishments — what changed per requirement

### kz9-01 — COMPLETE (Task 1, `d5f648faa`; gain doc `e6e6e6af0`)

- **Constant** — `export const RELIEF_CREST_GAIN = 4.0;` in `packages/efx-watercolor/src/playground/bristles.ts` right after `SOLID_GLOSS`, doc-commented (the law, the crest-only/flat-field/shadow-side zero guarantees, the scale chain, the accepted calibration at 4.0 with the recalibrated bars and the near-paper fringe note). Committed at 2.0 in `d5f648faa`, retuned to 4.0 in `977821b67`, JSDoc updated to the accepted state in `e6e6e6af0`.
- **Shader law** — `packages/efx-watercolor/src/playground/shaders.ts` displaySource surface arm only:
  - `RELIEF_CREST_GAIN` imported from `./bristles` (first entry of the destructure) and interpolated via `glslFloat(RELIEF_CREST_GAIN)`.
  - `float crestLift = 0.0;` declared directly after `vec3 nSurf = vec3(0.0, 0.0, 1.0);` (the contiguous 4-line declaration chunk pin stays green).
  - `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) * ${glslFloat(RELIEF_CREST_GAIN)};` computed inside the `if (uFlat < 0.5 && solidW > 0.0){` study block directly after `shade = neutralShade + solidW * (studyShadeC - neutralShade);`.
  - Apply embedded at the TOP of the existing `fondComp` surface template literal (the `${fondComp}` interpolation point sits right after `lit += vec3(crestGlint);`): `if (crestLift > 0.0) lit = min(lit + vec3(crestLift * solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));` — neutral fallback stays the SAME `: '';` (no new interpolation, no new surface fragment; the ten `: '';` fragments and eight fragment names stay pinned).
  - Mode-4 neutral shortcut: `const neutralGate = surface ? ' && uPaperFond < 0.5 && crestLift == 0.0' : '';` → the surface guard reads `if (shade == 1.0 && crestGlint == 0.0 && uPaperFond < 0.5 && crestLift == 0.0){`; the neutral guard stays `if (shade == 1.0 && crestGlint == 0.0){`.
  - NOT changed: `litLinear`, the mode-5 export, hueTint, paperTint, the study glint, the alpha law (tMin), the neutral arm, any deposit/gather code. No new sampler, no new uniform (16-unit display budget 11/15/12/16 unchanged), no new UI row, no codec/AQTL/record change.
- **Pins** — `solidMarker.test.ts`: neutral forbidden-token list gains `'crestLift'`; surface guard pin becomes the `&& crestLift == 0.0` literal; a new `it('adds the Medium relief crest light on the surface arm only (270101-kz9)')` pins declaration / compute / apply + ordering (compute < apply; glint < apply < mode 5 and < mode 4), with the gain pin value-agnostic via `glsl(BRISTLES_NS.RELIEF_CREST_GAIN!)`. `lightResponse.test.ts`: surface guard literal updated; new `it('adds the Medium relief crest light after the glint on the surface arm only (270101-kz9)')` (surface ordering + neutral `crestLift` absence). `emboss.test.ts`, `decalNormal.test.ts`, `relief.test.ts`, `shaders.test.ts`, `toothGate.test.ts`, `scattering.test.ts` untouched and green.

### kz9-02 — COMPLETE (Task 2 `977821b67` + continuation `e6e6e6af0`)

- **Scene registered** — `relief-crest` exists in `probe.ts` (dispatch block after the watercolor-gradient scene, early return, `reliefCrestCapture` let, `reliefCrestReport` const + spread, `solidScene` chain, closed list, invalid message) and `run.mjs` (usage doc block, usage string `|photo-tips|watercolor-gradient|relief-crest]`, closed list, invalid message, default sheet 512). Six rows: `darkCrestContrast`, `lightControl`, `flatNeutral`, `embossZero`, `replayDigest`, `liveVsCommitted`; `brush: 'bristle-solid'`; `pass` = conjunction of the six row passes. Scene sets the probe light itself (`azimuth PROBE_LIGHT_AZIMUTH 130`, `elevation PROBE_LIGHT_ELEVATION 38`, intensity 1) and pins `setSolidTuning({ pressureSize: 0 })`; strokes use the canonical (0..100) Solid landing bag (`solidCanonicalParams`) so Emboss row 2 lands `solidAmp 1`.
- **Recalibrated bars (after the human checkpoint)** — `thresholds = { crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }`; `darkCrestContrast.pass` now also requires `maxLift >= thresholds.crestMaxLiftMin`; `liftReport` excludes painted texels whose intensity-0 gate luma is at or above `nearPaperLumaMin * 255` from `clippedPainted` and `maxChannelLit` and counts them in `fringeClipped` (criterion documented in the probe scene comment, grounded in the measured fringe texel). All six rows pass; top-level `pass: true`.
- **Baseline committed** — `packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json` copied verbatim from `/tmp/medium-engine/relief-crest.json` (never hand-edited); `compare.mjs relief-crest` PASS (all 12 fields equal). Determinism: two consecutive runs differ only in `bakeMs` / `renderMs`.
- **Alpha-law clause** — `relief-crest` is a bristle-solid scene, so the bristle film-blur visible-alpha skip applies: probe.ts `visibleAlpha` predicate and compare.mjs `alphaLawFailures` `bristle` clause each gained `relief-crest` (clause sets stay identical clause for clause); the capture reports `visibleAlphaSkip` with `visibleAlphaMaxDelta null` / `visibleAlphaSamples 0`.
- **Harness pins** — closed-list tails both sides, all usage-bracket pins, a new `describe('medium-engine probe — relief-crest scenario')` with: registration pins (incl. the new thresholds literal and the compare.mjs clause pin), baseline structure (six rows, gate/scenario/brush/512×512/pass/verdict/visible-alpha skip, every row pass true), thresholds echo `{ crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }`, per-row evidence (dark: pigment `#2a1a12`, meanPositiveLift ≥ 0.03, maxLift ≥ 0.3, fringeClipped 4, clippedPainted 0; light: `#6f6558`, clippedPainted 0, fringeClipped 1, maxChannelLit ≤ 254; flatNeutral exact bytes; embossZero amp 0 + center-band identity; replay digest equality; live = committed byte-equal). The sorted baselines list gains `'relief-crest.json'`; every existing baseline stays byte-identical.

### kz9-03 — COMPLETE (gates green; app failures pre-existing and outside the touched files)

- `pnpm --dir packages/efx-watercolor run build` — ESM + DTS Build success.
- `pnpm --dir packages/efx-watercolor run check` (`tsc --noEmit`) — exit 0.
- `pnpm --dir packages/efx-watercolor exec vitest run` — 80 files passed, 2193 passed | 8 skipped (2201); harness.test.ts 281 tests.
- `pnpm --dir app exec tsc --noEmit` — exit 0.
- `pnpm --dir app exec vitest run` — 4 failed | 534 passed | 2 skipped (540) files; 11 failed | 11740 passed | 1 skipped | 96 todo (11848) tests. The 4 failing files are pre-existing app failures outside this quick's touched files (no app source was touched): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 tests: `scratchCtx.getImageData is not a function` — jsdom canvas limitation), `src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts` (1 test: `Cannot read properties of undefined (reading 'value')`), `src/components/physic-paint/view/PhysicsPaintWorkflowStrip.viewport.test.ts` (1 test: expected `'233px'` to be `'225px'` — CSS layout), `src/lib/projectIoFailureDialog.test.ts` (1 test: expected 1 to be 2). An earlier run of the same command showed 5 failed files / 12 failed tests (one additional failure not stable between runs). Recorded, not fixed (out of scope).
- Probe gates PASS: `relief-crest` (pass true, six rows pass), `neutral-identity`, `watercolor-50` (`--scenario watercolor-50 --size 1080`), `color-stops` — compare.mjs all 12 fields equal on each.
- `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` before the commit showed only `?? packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json` — no existing baseline changed.

### kz9-04 — COMPLETE (Task 3, `d4c4b0358` + this SUMMARY)

- `.claude/skills/efx-paint-emboss-light/SKILL.md` — the UAT round-1 `neutralGate` sentence names the surface-only `&& crestLift == 0.0` term; the Emboss per-stroke amplitude paragraph adds the crest light to the amplitude-scaled list (`RELIEF_CREST_GAIN`); a new **Medium relief crest light (quick 270101-kz9)** paragraph carries the law, the safe-by-construction zero guarantees, the neutral byte identity, the mode-4 surface guard, the un-widened mode-5 export, the no-UI-row note and the probe scene with its recalibrated bars; the Seams table rows (Emboss / sheen / light; Medium relief depth) name `RELIEF_CREST_GAIN`, `crestLift`, the `fondComp` apply, the pins and the `relief-crest` probe scene; the Verification gates gain the relief-crest gate line.
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — a new **The relief crest light (quick 270101-kz9)** paragraph after the hue-tint law (formula, constant, zero guarantees, scale chain, bound, surface-only embedding, mode-4 guard, unchanged litLinear / mode-5 export, probe scene); the UAT round-1 paragraph records `uPaperFond < 0.5 && crestLift == 0.0` on the surface arm; the probe gate line appends the relief-crest gate.
- `270101-kz9-SUMMARY.md` — this file (gates verbatim, calibrated gain + light pigment + ladder, design decisions, SPEC acceptance rows 1-11 verbatim each PENDING — live UAT).

## Calibration and bars (final, committed state)

### Gain ladder (locked: 2.0 → 2.5 → 3.0 → 4.0; original SPEC bar 0.15 meanPositiveLift)

| RELIEF_CREST_GAIN | darkCrestContrast.meanPositiveLift | darkCrestContrast.maxLift | Original bar 0.15 |
|---|---|---|---|
| 2.0 | 0.0198 | 0.1862 | below |
| 2.5 | 0.0241 | 0.2243 | below |
| 3.0 | 0.0285 | 0.2633 | below |
| 4.0 | 0.0371 | 0.3383 | below — ACCEPTED by human decision (bar recalibrated) |

Why the original bar was recalibrated: `meanPositiveLift` scales linearly with the gain (≈ 0.0093 per 1.0 gain); the measured `studyShadeC − 1` peaks around **0.085**, so 0.15 mean lift would need a gain near **16**, which the human rejected as blowing the crests. Recalibrated bars: `crestLiftMin` **0.03** (measured 0.0371 clears it) and `crestMaxLiftMin` **0.3** (measured maxLift 0.3383 clears it).

### Light pigment sweep (at RELIEF_CREST_GAIN 4.0)

| LIGHT_PIGMENT | lightControl.clippedPainted (before the fringe exclusion) |
|---|---|
| `#b8ad9c` | 40 |
| `#8f8576` | 7 |
| `#6f6558` | 1 — committed in the scene |

The remaining clipped texel is a near-paper fringe texel: intensity-0 gate (185,178,169) → luma 178.8 = **0.7011** at pigment alpha 18/255 (7 % coverage). The near-paper fringe exclusion (`nearPaperLumaMin: 0.7` = 178.5/255 — painted texels with gate luma ≥ the threshold are excluded from `clippedPainted` and `maxChannelLit`, counted in `fringeClipped`) gives `lightControl.clippedPainted = 0` with `fringeClipped = 1`; the dark stroke's 4 near-paper fringe clips (gate lumas 185.0 / 192.9 / 201.5 / 201.8) are excluded the same way (`fringeClipped = 4`).

### Final capture at committed state (gain 4.0, LIGHT_PIGMENT `#6f6558`, sheet 512×512, `pass: true`)

Top-level: `gate: relief-crest`, `scenario: relief-crest`, `brush: bristle-solid`, `thresholds: { crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }`, `pass: true`, `verdict: MEDIUM-ENGINE CAPTURED`, digests `digestPaper 8739dcd8`, `digestTransparent 4bec9dc5`, `digestWhite 8819cb26`, `digestPigment 545c9dc5`, `digestRelief 6abc9dc5`, `visibleAlphaSkip` = the bristle film-blur reason, `visibleAlphaMaxDelta null`, `visibleAlphaSamples 0`.

| Row | Values | Pass |
|---|---|---|
| darkCrestContrast | pigment `#2a1a12`, paintedTexels 14232, positiveTexels 6461, meanPositiveLift **0.0371**, meanSignedLift 0.016, maxLift **0.3383**, maxAbsLumaDelta 0.3383, clippedPainted 0, fringeClipped 4, maxChannelLit 250, digestsEqual false, litDigest `80ee782e`, gateDigest `4f89da5e` | true |
| lightControl | pigment `#6f6558`, paintedTexels 14181, positiveTexels 6418, meanPositiveLift 0.0393, meanSignedLift 0.0155, maxLift 0.3496, maxAbsLumaDelta 0.3496, clippedPainted **0**, fringeClipped 1, maxChannelLit 243, digestsEqual false, litDigest `c2a42071`, gateDigest `4ef6cd69` | true |
| flatNeutral | litDigest `4bec9dc5`, gateDigest `4bec9dc5`, digestsEqual true, exactBytesEqual true, maxAbsLumaDelta 0 | true |
| embossZero | ampMax 0, gMax 0, paintedTexels 13992, centerBandDigestsEqual true, centerBandMaxLift 0, centerBandMeanPositiveLift 0, wholeStrokeMeanPositiveLift 0.0016, wholeStrokeMaxLift 0.0045 | true |
| replayDigest | digestA `939bf478`, digestB `939bf478` | true |
| liveVsCommitted | liveScreenDigest `79eb58ba`, committedScreenDigest `79eb58ba`, blankScreenDigest `5578e772`, liveNonEmpty true, screenPairDiff { differingBytes 0, maxAbsDelta 0, p95AbsDelta 0 }, digestsEqual true | true |

Determinism: two consecutive runs at the committed code differ only in `bakeMs` / `renderMs` (DETERMINISM_OK).

## Task Commits

Each task was committed atomically:

1. **Task 1: Medium relief crest light — RELIEF_CREST_GAIN + surface crestLift law + mode-4 surface guard** - `d5f648faa` (feat)
2. **Task 2: relief-crest probe scene + calibration ladder stop at gain 4.0** - `977821b67` (feat)
3. **Task 2 continuation: recalibrated bars + near-paper fringe exclusion + committed baseline + harness pins + compare alpha-law clause** - `e6e6e6af0` (feat)
4. **Task 3: skill docs (emboss-light + solid-bristle surface-law)** - `d4c4b0358` (docs)

Measured ledger: `plan_head_before: 2c5ccfebf0e105f1a0aca40b533d4bc36fa91800`, `commits: 4` (`git rev-list --count 2c5ccfebf..HEAD`), `plan_head_after: d4c4b0358c5d55389acbeff15f04a0861d337265`. This SUMMARY is left uncommitted for the orchestrator's docs commit.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/bristles.ts` — `RELIEF_CREST_GAIN` export + JSDoc (calibration start 2.0 in Task 1, retuned to 4.0 in Task 2, JSDoc updated to the accepted calibration at 4.0 + recalibrated bars + fringe note in `e6e6e6af0`)
- `packages/efx-watercolor/src/playground/shaders.ts` — `RELIEF_CREST_GAIN` import; `crestLift` declaration after nSurf; study compute after studyShadeC; bounded apply embedded at the top of the `fondComp` surface template; `neutralGate` gains `&& crestLift == 0.0`
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — neutral forbidden token `'crestLift'`; surface guard pin; new crest-light surface-only test (value-agnostic gain pin)
- `packages/efx-watercolor/src/playground/lightResponse.test.ts` — surface guard literal; new crest ordering / neutral-absence test
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — relief-crest scene (six rows, `liftReport` with the near-paper fringe exclusion, `solidCanonicalParams` helper, `entryAt`), recalibrated thresholds `{ crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }`, dark pass adds `maxLift >= thresholds.crestMaxLiftMin`, `reliefCrestCapture` / `reliefCrestReport`, early return, closed list + invalid message, `solidScene` chain, visible-alpha skip predicate gains `scenario === 'relief-crest'`
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — usage doc block, usage string, closed list, invalid message, default sheet 512
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — closed-list tails, usage-bracket pins, `describe('medium-engine probe — relief-crest scenario')` with registration + baseline structure + thresholds echo + row-evidence pins, compare clause pin, sorted baselines list entry `'relief-crest.json'`
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` — `alphaLawFailures` `bristle` clause gains `data.scenario === 'relief-crest'` (+ comment)
- `packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json` — NEW, copied verbatim from `/tmp/medium-engine/relief-crest.json` (all six rows pass)
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — crest light law paragraph, `neutralGate` surface term, Emboss amplitude list, Seams table rows, relief-crest verification gate
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — Study crest light paragraph, UAT round-1 `neutralGate` sentence, probe gate line
- `.planning/quick/270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi/270101-kz9-SUMMARY.md` — this file

## Gates — commands and outcomes (verbatim)

### Task 1 verify (first run)

```
pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidMarker.test.ts src/playground/lightResponse.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/toothGate.test.ts
 ✓ src/playground/shaders.test.ts (16 tests) 4ms
 ✓ src/playground/decalNormal.test.ts (12 tests) 4ms
 ✓ src/playground/lightResponse.test.ts (19 tests) 5ms
 ✓ src/playground/toothGate.test.ts (47 tests) 15ms
 ✓ src/playground/solidMarker.test.ts (59 tests) 16ms
 ✓ src/playground/relief.test.ts (57 tests) 73ms
 ✓ src/playground/emboss.test.ts (19 tests) 126ms

 Test Files  7 passed (7)
      Tests  229 passed (229)

pnpm --dir packages/efx-watercolor run check → tsc --noEmit, exit 0
pnpm --dir packages/efx-watercolor run build → ESM + DTS Build success
```

### Continuation gates (after the checkpoint, at the committed state)

```
pnpm --dir packages/efx-watercolor run build → ESM + DTS Build success
pnpm --dir packages/efx-watercolor run check → tsc --noEmit, exit 0
pnpm --dir packages/efx-watercolor exec vitest run
 Test Files  80 passed (80)
      Tests  2193 passed | 8 skipped (2201)
   ✓ probe/medium-engine/harness.test.ts (281 tests) 3510ms

pnpm --dir app exec tsc --noEmit → exit 0
pnpm --dir app exec vitest run
 Test Files  4 failed | 534 passed | 2 skipped (540)
      Tests  11 failed | 11740 passed | 1 skipped | 96 todo (11848)
  failing files (pre-existing, outside the touched files):
    src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts (8) — scratchCtx.getImageData is not a function
    src/components/physic-paint/view/PhysicsPaintLoopClipRail.test.tsx.test.ts (1) — Cannot read properties of undefined (reading 'value')
    src/components/physic-paint/view/PhysicsPaintWorkflowStrip.viewport.test.ts (1) — expected '233px' to be '225px'
    src/lib/projectIoFailureDialog.test.ts (1) — expected 1 to be 2

node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-crest --scenario relief-crest → exit 0
  → /tmp/medium-engine/relief-crest.json: pass true, verdict MEDIUM-ENGINE CAPTURED, all six rows pass, visibleAlphaSkip present
  → determinism: two consecutive runs differ only in bakeMs / renderMs (DETERMINISM_OK)
  → cp /tmp/medium-engine/relief-crest.json → baselines/relief-crest.json (verbatim)
node packages/efx-watercolor/probe/medium-engine/compare.mjs relief-crest
  → RESULT: PASS — all 12 fields equal (relief-crest vs baseline)

node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity → exit 0
node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity
  → RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)

node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 → exit 0
node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50
  → RESULT: PASS — all 12 fields equal (watercolor-50 vs baseline)

node packages/efx-watercolor/probe/medium-engine/run.mjs --gate color-stops --scenario color-stops → exit 0
node packages/efx-watercolor/probe/medium-engine/compare.mjs color-stops
  → RESULT: PASS — all 12 fields equal (color-stops vs baseline)

git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines
  → ?? packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json (only the new baseline; every existing baseline byte-identical)
```

## Design Decisions

- **fondComp-embedded apply for neutral byte identity** — the crest apply is the first line of the existing `fondComp` surface template literal; the `${fondComp}` placeholder already sits directly after `lit += vec3(crestGlint);`, and its neutral fallback is the same `: '';`. Ten `: '';` surface fragments and eight fragment names stay pinned; neutral displayFS/displayLayerFS text is byte-identical.
- **Declaration after nSurf; compute after studyShadeC** — the contiguous 4-line declaration chunk pin stays green; the compute sits directly after the blended shade line inside the study block (guarded by `uFlat < 0.5 && solidW > 0.0`), and the existing shared-chunk pin ends at the shade line so it remains a valid substring.
- **Surface-only neutralGate `&& crestLift == 0.0`; litLinear unchanged** — the crest light is a lit-only lift: while any crest light is present (`crestLift > 0`) the mode-4 surface arm must take the lit-derived else. `litLinear` stays `shade == 1.0 && crestGlint == 0.0 ? rgb : fromSRGB(lit)`. Mode 5 (`reliefShade` export) is NOT widened (`clamp(crestGlint, 0.0, 1.0)` unchanged).
- **Value-agnostic gain pins** — `glsl(BRISTLES_NS.RELIEF_CREST_GAIN!)` in solidMarker.test.ts so the calibration ladder never fails a test; committed value is the probe-calibrated 4.0.
- **Recalibrated bars (human decision)** — `thresholds = { crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }`; darkCrestContrast requires both the mean bar and the strong-crest maxLift bar; gain stays 4.0 (never raised toward 16).
- **Near-paper fringe criterion (human decision)** — a clipped texel counts against `lightControl` only where the paint is real: painted texels (pigment alpha ≥ 8) with intensity-0 gate luma ≥ `nearPaperLumaMin * 255` (178.5) are excluded from `clippedPainted` / `maxChannelLit` and counted in `fringeClipped`. Documented in the probe scene comment; the same wash excludes the dark stroke's 4 fringe clips (evidence, not a fail).
- **Light pigment** — `LIGHT_PIGMENT = '#6f6558'` (sweep recorded in the probe.ts comment and in the calibration section above).
- **liveVsCommitted single-dab row** — Q2b ruling recorded in the probe comment: byte-exact live/committed screen equality is not an engine invariant for a multi-dab stroke (measured on the LINE stroke twin through this open-layer path: 30275 differing bytes vs 0 for the single dab); single-dab open-layer path is exact (tooth-burial v3 row 6(c) precedent); `blankScreenDigest` guards against a vacuous pair.
- **embossZero evidence** — asserts marker amp 0 (`ampMax 0`, `gMax 0` → solidAmp 0 → crestLift 0 analytically) + thick-paint center-band exact identity (`centerBandDigestsEqual true`, `centerBandMaxLift 0`); the whole-stroke paper-tooth study response at thin edges (`wholeStrokeMeanPositiveLift 0.0016`, `wholeStrokeMaxLift 0.0045`) is recorded as evidence, NOT asserted to zero (acceptance row 4: paper tooth still at Paper emboss).
- **Scene light** — the scene sets `engine.setLight({ azimuth: PROBE_LIGHT_AZIMUTH, elevation: PROBE_LIGHT_ELEVATION, intensity: 1 })` itself because the shared setLight runs after the scenario blocks.
- **Bristle film-blur visible-alpha skip** — the relief-crest scene paints the bristle-solid line; probe.ts `visibleAlpha` predicate and compare.mjs `alphaLawFailures` `bristle` clause both carry `relief-crest` so the two clause sets stay identical.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Solid landing bag double conversion — `entryAt` built with `bristleTipScript` params landed solidAmp 0.01 at Emboss row 2**
- **Found during:** Task 2 (relief-crest scene build)
- **Issue:** `bristleTipScript` / `solidEmbossPairScript` return the ENGINE-space bag from `solidLandingParams` (`toEngineParams(canonical)`), and `makeStroke` → the adapter's `configure()` runs `toEngineParams` on the payload params a second time — Emboss row 2 → engine 0.0002 → solidAmp 0.01 (1/100 of the Studio's real amplitude). The calibration must measure the artist's real amplitude (Emboss row 2 → engine 0.02 → solidAmp 1).
- **Fix:** Added `solidCanonicalParams(strokeSize, embossOverride)` in probe.ts (the canonical 0..100 bag BEFORE the engine conversion; `solidLandingParams` now delegates to it) and the relief-crest `entryAt` writes that canonical bag + the entry-level `pickup` (the canonical value rides `paramsBag`, since `bristleTipScript`'s pickup is the engine-space one); `configure()` converts ONCE. Verified: Emboss row 0 → ampMax 0, gMax 0 (embossZero row); Emboss row 2 → the full calibration amplitude readings.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** embossZero ampMax 0 + gMax 0; the calibration ladder readings at the real amplitude.
- **Committed in:** `977821b67` (Task 2 commit)

**2. [Rule 1 - Bug] `liveVsCommitted` row was un-passable with a multi-dab stroke (Q2b ruling)**
- **Found during:** Task 2 (relief-crest row 6)
- **Issue:** the planned full-length LINE stroke live-vs-committed screen comparison failed: the multi-dab open-layer live/committed screen equality is not an engine invariant — the shipped bristle-round brush fails it identically through the same layer path (solid-parity's control; measured 30275 differing bytes spread over the whole stroke bbox in this scene's twin).
- **Fix:** the row uses the single-dab open-layer stroke at x 0.5, p 0.75 with edgeFade 45 (tooth-burial v3 row 6(c) precedent: one dab through `renderPartialStrokes` + `processInput` is exact) and adds a `blankScreenDigest` guard (`liveNonEmpty`). The reason is recorded in the probe.ts comment.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** liveVsCommitted `digestsEqual true`, `screenPairDiff.differingBytes 0`, `liveNonEmpty true` (digests `79eb58ba` both arms, blank `5578e772`).
- **Committed in:** `977821b67` (Task 2 commit)

**3. [Rule 3 - Blocking] `compare.mjs relief-crest` failed the alpha-law invariant — the bristle film-blur skip predicate lacked the relief-crest clause**
- **Found during:** Task 2 continuation (first `compare.mjs relief-crest` run against the committed baseline)
- **Issue:** `INVARIANT the visible-alpha check cannot be skipped for this scenario (visibleAlphaSkip undefined, visibleAlphaMaxDelta null)` (exit 1; all 12 FIELDS equal). `relief-crest` is a bristle-solid scene, so it must carry the bristle film-blur exclusion — but neither the probe.ts `visibleAlpha` predicate nor the compare.mjs `alphaLawFailures` `bristle` clause listed it.
- **Fix:** both clause sets gained the `relief-crest` clause (`scenario === 'relief-crest'` in probe.ts next to `tooth-burial`; `data.scenario === 'relief-crest'` in compare.mjs + comment), plus a harness pin `expectContains(COMPARE, "data.scenario === 'relief-crest'")`. The capture now reports `visibleAlphaSkip` (bristle film blur reason) with `visibleAlphaMaxDelta null` / `visibleAlphaSamples 0`.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`, `packages/efx-watercolor/probe/medium-engine/compare.mjs`, `packages/efx-watercolor/probe/medium-engine/harness.test.ts`
- **Verification:** re-captured → determinism DETERMINISM_OK → baseline re-copied verbatim → `compare.mjs relief-crest` PASS (all 12 fields equal).
- **Committed in:** `e6e6e6af0`

### Human checkpoint decision (plan-directed recalibration, resolved)

**4. [Human checkpoint decision — calibration] `RELIEF_CREST_GAIN` stays 4.0; probe bars recalibrated to the achieved read**
- **Found during:** Task 2 calibration loop (first run stopped at the ladder top 4.0 with `meanPositiveLift` 0.0371 < 0.15 and `lightControl.clippedPainted` 1)
- **Decision:** accept 4.0 (raising to ≈ 16 was rejected — it would blow the crests); recalibrate the bars to the achieved read — `crestLiftMin` 0.03 and `crestMaxLiftMin` 0.3 — so the committed baseline passes.
- **Implemented:** `thresholds = { crestLiftMin: 0.03, crestMaxLiftMin: 0.3, nearPaperLumaMin: 0.7 }`; `darkCrestContrast.pass` adds `maxLift >= thresholds.crestMaxLiftMin`; scene header comment records the accepted calibration and the rejected original bar; the harness echoes the new thresholds and pins both bars.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`, `packages/efx-watercolor/probe/medium-engine/harness.test.ts`, `packages/efx-watercolor/src/playground/bristles.ts` (JSDoc)
- **Verification:** capture `pass: true`, all six rows pass; determinism OK; compare PASS.
- **Committed in:** `e6e6e6af0`

**5. [Human checkpoint decision — lightControl] Near-paper fringe texels excluded from the clip count**
- **Found during:** Task 2 continuation
- **Decision:** count clipped texels only where the paint is real — exclude near-paper-white thin-fringe texels with a documented threshold grounded in the measured fringe texel.
- **Implemented:** `liftReport` computes the intensity-0 gate luma per painted texel (pigment alpha ≥ 8); texels with gate luma ≥ `nearPaperLumaMin * 255` (0.7 = 178.5) are excluded from `clippedPainted` and `maxChannelLit` and counted in `fringeClipped`. Threshold grounded in the measured lightControl fringe texel: gate (185,178,169) → luma 178.8 = 0.7011 at pigment alpha 18/255 (7 % coverage). Documented in the probe scene comment.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`, `packages/efx-watercolor/probe/medium-engine/harness.test.ts`
- **Verification:** lightControl `clippedPainted 0`, `fringeClipped 1`, `maxChannelLit 243` — pass true; darkCrestContrast `clippedPainted 0`, `fringeClipped 4`.
- **Committed in:** `e6e6e6af0`

### Plan verify-command omission (documented, no code change)

The plan's Task 2 verify command runs `run.mjs --gate watercolor-50 --size 1080` **without** `--scenario watercolor-50`. Run that way, `probe.ts readScenario()` defaults to `'neutral'` and compare fails 6 fields (digestPaper `61bc4591` vs `2b4a86d7`, digestTransparent `7c2a3d4d` vs `7f56e401`, digestWhite `8020d61c` vs `bc74be59`, digestPigment `634c70bb` vs `432f3a3f`, visibleAlphaSamples `24510` vs `89358`, visibleAlphaWorstAt `x=704,y=418` vs `x=1046,y=395`) — the same plan-command omission documented in the 270101-fsi SUMMARY. Re-running with `--scenario watercolor-50 --size 1080` reproduces the committed baseline exactly (all 12 fields equal). No file change.

---

**Total deviations:** 3 auto-fixed (2 Rule 1 bugs + 1 Rule 3 alpha-law clause), 2 human-checkpoint-directed recalibrations (bars + near-paper fringe exclusion), 1 plan-command omission documented
**Impact on plan:** The shader law, the constant, the probe scene and the probe gates are as planned; the calibration bar and the light-control clip were resolved by the human checkpoint decision (accepted 4.0, recalibrated bars, documented near-paper fringe exclusion) and the baseline is committed at that state. App vitest failures are pre-existing in untouched app files.

## Issues Encountered

- Calibration bar unreachable on the locked ladder at the original SPEC bar — resolved by the human decision (accepted 4.0, recalibrated to 0.03 / 0.3).
- `lightControl.clippedPainted` never reached 0 across the pigment sweep — the remaining clip was a thin-fringe near-paper texel (gate luma 0.7011) — resolved by the documented near-paper fringe exclusion.
- `compare.mjs relief-crest` failed the alpha-law invariant until the relief-crest clause was added to both skip predicates (Rule 3 above).
- `replayDigest` verified `939bf478` (two fresh replays agree; two consecutive probe runs identical except bakeMs/renderMs).
- App vitest: 4 failing files (pre-existing, untouched app files — jsdom canvas `getImageData`, a Loop Clip rail TypeError, a CSS px height assertion, an autoSave wiring pin); recorded, not fixed.

## Code review resolution (review WR-01 / WR-02 — human-approved 2027-01-01)

`270101-kz9-REVIEW.md` returned 0 critical / 2 warning / 1 info. The human approved fixing both warnings.

- **WR-01 (paper-path neutral shortcut ignored the crest lift).** `displaySource`'s surface arm now adds a surface-only `litLinearCrestGate = surface ? ' && crestLift == 0.0' : ''` beside `neutralGate`, and the shared `litLinear` line reads `shade == 1.0 && crestGlint == 0.0${litLinearCrestGate} ? rgb : fromSRGB(lit);` — the surface arm closes the paper-path shortcut while any crest light is present (a coincident `shade == 1.0` texel no longer drops the lift); the neutral arm's `litLinear` stays byte-identical (no `crestLift` token in the neutral variants). Pins updated: `lightResponse.test.ts` surface `litLinear` pin (+ header note), `solidMarker.test.ts` surface-gated name list gains `litLinearCrestGate` and the `: '';` fragment count 10 → 11; the two skill docs corrected.
- **WR-02 (`compare.mjs relief-crest` enforced none of the six rows).** `reliefCrestFailures(data)` added and registered in `SCENARIO_INVARIANTS` (`'relief-crest': reliefCrestFailures`): asserts `pass === true`, the recalibrated thresholds echo (`crestLiftMin` 0.03 / `crestMaxLiftMin` 0.3 / `nearPaperLumaMin` 0.7), the six row `pass` flags, the darkCrestContrast bars and `lightControl.clippedPainted === 0`. `harness.test.ts` pins the registration (`'relief-crest': reliefCrestFailures,`, `function reliefCrestFailures(data) {`) beside the alphaLaw clause pin. Verified: a capture with `pass: false` now fails compare (`INVARIANT relief-crest capture reports pass !== true` / `row darkCrestContrast did not pass`).
- **IN-01 (info, not changed):** `liftReport` rows measure the total light response (shade + glint + crest lift) and the near-paper fringe texels accumulate before the fringe `continue` — recorded as an information finding, no code change.

Re-ran gates after the fixes: package vitest 80 files / 2193 passed | 8 skipped; `pnpm --dir packages/efx-watercolor run build` + `run check` OK; `pnpm --dir app exec tsc --noEmit` OK; probes `relief-crest` (+ compare PASS, invariant holds), `neutral-identity` PASS, `watercolor-50 --scenario watercolor-50 --size 1080` PASS, `color-stops --scenario color-stops` PASS.

## Next Phase Readiness

- All three tasks complete; baseline committed and compare-clean; identity gates PASS; package suite green (80 files / 2193 passed | 8 skipped); app tsc green; app test failures pre-existing outside the touched files.
- Live UAT remains the authority for the SPEC acceptance rows 1-11 (below) — nothing is marked done before the artist's live UAT.
- Pre-existing unrelated `67-BEADS-RECALL.md` modification left untouched, as instructed. This quick's SUMMARY is left for the orchestrator's docs commit (STATE.md, ROADMAP.md not touched by this executor).

## SPEC acceptance — live UAT rows (PENDING)

Rows 1-11 verbatim from `SPECS/v2.2.1/GSD-QUICK-PROMPT-24-medium-relief-crest-light.md` lines 87-99 — live UAT is the authority; nothing here is marked done before the artist's live UAT.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Dark-on-dark — a dark pigment stroke (dark brown / near-black) with a Medium surface response | light-facing ridge crests read brighter (lit ridges); shadow sides stay deep; the relief reads where today it is flat | PENDING — live UAT |
| 2 | Same-colour second stroke over a dried stroke | the new stroke's own relief shows lit crests — no colour contrast needed | PENDING — live UAT |
| 3 | Light / medium paint at the artist's usual settings | unchanged look — no blown-out white crests, the shipped relief read stays | PENDING — live UAT |
| 4 | Emboss 0 | flat paint relief (crest light 0; paper tooth still at Paper emboss) | PENDING — live UAT |
| 5 | Light Intensity 0 | unlit — no crest light, no shade | PENDING — live UAT |
| 6 | Region pick (flat read) | unshaded sheet | PENDING — live UAT |
| 7 | Shade lift row (Settings → Surface law) 0 → high | 0 kills the crest light and the shade; raising it strengthens both | PENDING — live UAT |
| 8 | Azimuth / Elevation sweep (Render tab) | the lit crest side follows the light direction | PENDING — live UAT |
| 9 | Opacity < 100 + Edge blur (open stroke layer) | live = committed | PENDING — live UAT |
| 10 | Undo / redo, old recorded strokes, re-render / replay | identical — the crest light is a display law, replay produces it bit-equal | PENDING — live UAT |
| 11 | Pen 1B / watercolor strokes on the same sheet | unchanged neutral emboss (no crest light) | PENDING — live UAT |

## Self-Check: PASSED

- Created files: `.planning/quick/270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi/270101-kz9-SUMMARY.md` (FOUND); `packages/efx-watercolor/probe/medium-engine/baselines/relief-crest.json` (FOUND, committed in `e6e6e6af0`).
- Commits exist in history: `d5f648faa` (FOUND), `977821b67` (FOUND), `e6e6e6af0` (FOUND), `d4c4b0358` (FOUND). Measured ledger: 4 commits from `2c5ccfebf` to `d4c4b0358`.
- Coverage block: skipped (quick task — no `coverage:` block required).
