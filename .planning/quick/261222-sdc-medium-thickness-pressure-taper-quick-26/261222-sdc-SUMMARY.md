---
phase: 261222-sdc
plan: 01
subsystem: paint-engine
tags: [efx-watercolor, paint, relief, pressure-taper, reliefTaper, buryFromPress, toothGate, probe, tooth-burial, skill-docs, UAT-round-1]

# Dependency graph
requires:
  - phase: 261222-fhh
    provides: relief grain leveling (MEDIUM_BURIAL_THICKNESS, burialThickFor, LEVEL_BASE / REPLACE_KEEP_BASE, visRelief / evalBase twins, tooth-burial probe rows 1-8) and the UAT round-1 display law (uPaperFond / fondComp / paperFondAligned, row 8 corrScreenPaperLuma)
provides:
  - reliefTaper(p) twist-free pressure taper twin + RELIEF_TAPER_LOW / _P_LO / _P_HI / _HIGH in toothGate.ts (0 below 0.25, 0.28 at 0.60, 1 at 1)
  - Engine reliefPress = reliefTaper(pr) at both reliefAmount sites (normal + smoothRelief dig), EMBOSS_PRESS_FLOOR / embossPress deleted, conc law + solid arms untouched
  - shaders.ts SOLID_HEIGHT gather burial ramp buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask
  - probe row 9 thickness pressure taper sweep (2 brushes x 7 pressures + p = 0.2 stack gate + p = 1 digests) on COLD paper before row 8 + harness pins
  - 10 skill docs carrying the taper constants and the UAT round-1 Studio-screen display law
affects: [efx-paint-decal-relief, efx-paint-emboss-light, efx-paint-solid-bristle, efx-studio-paint, efx-paint-editor-composite, probe-medium-engine-tooth-burial]

# Actuals (#2632) — pairs with the plan's estimate (tokens 45000 / tasks 2 / confidence high)
actuals:
  tokens: 28782
  tasks: 2
  commits: 3
plan_head_before: 2f4db3d15981b97cbc02082c81a02cbce819ace9
plan_head_after: 99c13fc8bdc651c0cc0b25d1c298f048c4f4a046

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "reliefTaper is the single authority for the thickness pressure taper: shipped TS twin in toothGate.ts, imported by Engine.ts; the gather burial ramp shares the same 0.25 / 0.60 anchors"
    - "probe row 9 rides the existing tooth-burial scenario on COLD paper before row 8 switches to TONED paper; evaluates the shipped TS twins (reliefTaper, visRelief, burialThickFor) — no duplicated helper"

key-files:
  created:
    - .planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-editor-composite/SKILL.md
    - .claude/skills/efx-paint-editor-composite/references/editor-composite.md

key-decisions:
  - "reliefTaper reuses the existing private clamp01 + glslSmoothstep (no new helper, no import); formula 0.28*smoothstep(0.25, 0.60, p) + 0.72*smoothstep(0.60, 1.0, p)"
  - "reliefTaper(1) === 1 exactly: p = 1 deposit is unchanged; only the gather burial ramp literal changed (mandated) and its contact-pressure delta on bristle-impasto-hard is documented, not tuned away"
  - "row 9 highVis misses at p = 0.60 (acrylic 0.3519, impasto-hard 0.1028 vs 0.05) — recorded under Open calibration; RELIEF_TAPER_* and row 9 thresholds left untouched"
  - "row 1 / row 3 (p = 0.25) now zero-thickness and row 5 flips pass true -> false as consequences of reliefTaper(0.25) = 0 — recorded, thresholds untouched"
  - "4 live UAT rows stay PENDING — live artist UAT is the authority"

patterns-established:
  - "Thickness pressure taper: pressure sets paint thickness via reliefTaper(pr) multiplying only the emboss factor; conc stays (0.4 + 0.6 * pr); solid arms stay pressure-free"
  - "Calibration watch: probe arithmetic predicted the p = 0.60 highVis miss; record measured numbers, never tune constants or thresholds to make a gate pass"

requirements-completed: [sdc-01, sdc-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Thickness pressure taper law: reliefTaper twin + RELIEF_TAPER_* constants, Engine reliefPress at both reliefAmount sites (EMBOSS_PRESS_FLOOR deleted), gather burial ramp smoothstep(0.25, 0.60, uPressure), pinned literals updated"
    requirement: sdc-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (67 files, 1703 passed | 8 skipped)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Probe row 9 pressure taper sweep on bristle-acrylic + bristle-impasto-hard (7 pressures + 2-stroke p = 0.2 stack + p = 1 digest) on COLD paper before row 8; harness pins; neutral-identity PASS"
    requirement: sdc-02
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial -> /tmp/medium-engine/tooth-burial.json carries row9 (2 brushes x 7 pressures + stack)"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity (exit 0, PASS — all 12 fields equal)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts#registers the row 9 thickness pressure taper sweep (quick 261222-sdc)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Skill docs document the taper constants (reliefTaper / RELIEF_TAPER_* / reliefPress / buryFromPress 0.25-0.60) and the UAT round-1 Studio-screen display law (uPaperFond / fondComp / neutralGate / paperFondAligned, DOM fond-on-paper-seed, row 8 corrScreenPaperLuma, rows 8-9)"
    requirement: sdc-02
    verification:
      - kind: other
        ref: "grep acceptance: reliefTaper 6x + uPaperFond 7x + '0.25, 0.60' 4x in efx-paint-decal-relief/SKILL.md; uPaperFond|paperFondAligned >= 1 in solid-bristle/ (4 files), emboss-light (7x), studio-paint (5x)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Live UAT: pen pressure reads as paint thickness (light stroke shows the paper grain, 25-60 % ramps thickness progressively masking the grain, above 60 % buries the grain, two stacked light strokes still show the grain)"
    verification: []
    human_judgment: true
    rationale: "Live pen-pressure feel and grain visibility on the real canvas are artist judgment — automated probes cannot sign off the visual result; all 4 live UAT rows are PENDING."

# Metrics
duration: 15min
completed: 2026-12-22
status: complete
uat: approved
uat_approved: 2026-12-22
---

# Phase 261222-sdc Plan 01: Medium thickness pressure taper Summary

**Pen pressure sets paint thickness: `reliefTaper(pr)` (0 below 0.25, 0.28 at 0.60, 1 at 1) replaces the embossPress floor at both Engine reliefAmount sites and the SOLID_HEIGHT gather burial ramp; probe row 9 sweeps 7 pressures on bristle-acrylic + bristle-impasto-hard; skill docs updated; 4 live UAT rows (artist-approved 2026-12-22)**

## Performance

- **Duration:** 15 min (921 s)
- **Started:** 2026-12-22T19:34:40Z
- **Completed:** 2026-12-22T19:52Z
- **Tasks:** 2/2
- **Files modified:** 19 (7 Task 1 + 12 Task 2) + this SUMMARY

## Accomplishments

- `reliefTaper(p) = 0.28*smoothstep(0.25, 0.60, p) + 0.72*smoothstep(0.60, 1.0, p)` shipped as the TS twin in `toothGate.ts` with `RELIEF_TAPER_LOW = 0.28`, `RELIEF_TAPER_P_LO = 0.25`, `RELIEF_TAPER_P_HI = 0.60`, `RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW` (0.72): 0 at p <= 0.25, 0.28 exactly at 0.60 (the T_bury anchor), 1 exactly at 1, clamped, monotone non-decreasing.
- `Engine.ts` replaces the `EMBOSS_PRESS_FLOOR` / `embossPress` factor with `const reliefPress = reliefTaper(pr);` and `: P.emboss * amount * RELIEF_GAIN * reliefPress;` at BOTH `reliefAmount` sites (normal branch and smoothRelief dig branch); the conc literals `(solidFilm ? 1 : 0.4 + 0.6 * pr)` and `(solidDig ? 1 : 0.4 + 0.6 * pr)` and both solid arms (`? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN`) are untouched.
- `shaders.ts` SOLID_HEIGHT: `float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;` (was 0.65-0.95), still inside the single `uBurialOn` gate; the stale `EMBOSS_PRESS_FLOOR` comment now points to `reliefTaper in toothGate.ts`.
- Probe row 9 registered on COLD paper BEFORE row 8 (which switches the engine to TONED paper + `setPaperFondAligned`): 2 brushes x 7 pressures + 2-stroke p = 0.2 stack gate + p = 1 digests; carried in `toothBurialCapture` between `row7` and `row8`, with `constants.taper = { low: 0.28, pLo: 0.25, pHi: 0.6 }`; harness pins added.
- 10 skill docs carry the taper constants and the UAT round-1 Studio-screen display law (uPaperFond / fondComp / neutralGate / paperFondAligned; DOM fond, onion and flatten on the document paper seed; probe row 8 `corrScreenPaperLuma` diagnostics).
- Gates green: package build + check clean, package vitest 1703 passed | 8 skipped (67 files), app tsc clean, app vitest 11257 passed with only the 9 pre-existing unrelated failures, neutral-identity compare PASS.

## Task Commits

Each task was committed atomically:

1. **Task 1 (tracer, tdd): Pressure taper law end-to-end** — `460d0f0f4` (test, RED) + `735a3ef16` (feat, GREEN)
2. **Task 2 (auto, tdd): Probe row 9 + harness pins + skill docs** — `99c13fc8b` (feat)

**Plan metadata:** docs commit (SUMMARY.md / STATE.md) is handled by the orchestrator — this executor did not commit `.planning/` (quick task: ROADMAP.md unchanged).

_Note: TDD task 1 has two commits (failing pins → implementation)._

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — exports `RELIEF_TAPER_LOW = 0.28`, `RELIEF_TAPER_P_LO = 0.25`, `RELIEF_TAPER_P_HI = 0.60`, `RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW` and `reliefTaper(p)` (uses existing private `clamp01` + `glslSmoothstep`; no new helper).
- `packages/efx-watercolor/src/playground/toothGate.test.ts` — RED-first numeric pins: 0 at 0 / 0.05 / 0.1 / 0.2 / 0.25; 0.1102040816326531 at 0.4; 0.22448979591836735 at 0.5; 0.28 exact at 0.6; 0.3925 at 0.7; 0.6400000000000001 at 0.8; 0.8875000000000002 at 0.9; 1 exact at 1 and 1.2; 0 at -0.5 (clamped); monotone; formula check at 0.5.
- `packages/efx-watercolor/src/playground/Engine.ts` — `./toothGate` import gains `reliefTaper`; `EMBOSS_PRESS_FLOOR` + doc comment deleted; `const reliefPress = reliefTaper(pr);` + `: P.emboss * amount * RELIEF_GAIN * reliefPress;` at both reliefAmount sites; conc lines and solid arms untouched.
- `packages/efx-watercolor/src/playground/shaders.ts` — line 1276 `float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;`; comment at 3491 now references `reliefTaper in toothGate.ts` (no `EMBOSS_PRESS_FLOOR`; no `smoothstep(0.65, 0.95, uPressure)`).
- `packages/efx-watercolor/src/playground/relief.test.ts` — EMBOSS_PRESS_FLOOR pin dropped; pins `const reliefPress = reliefTaper(pr);`, `not.toContain('EMBOSS_PRESS_FLOOR')`, `not.toContain('embossPress')`; `': P.emboss * amount * RELIEF_GAIN * reliefPress;'` in both slices; numeric mirror uses the shipped `reliefTaper`; import literal updated.
- `packages/efx-watercolor/src/playground/solidMotif.test.ts` — `': P.emboss * amount * RELIEF_GAIN * reliefPress;'` pin and header comment.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — SOLID_GATHER_HEIGHT snippet + token list pin `smoothstep(0.25, 0.60, uPressure)` (x2) and no `smoothstep(0.65, 0.95, uPressure)`.
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — toothGate import adds `RELIEF_TAPER_LOW, RELIEF_TAPER_P_HI, RELIEF_TAPER_P_LO, reliefTaper`; `TOOTH_BURIAL_V3_TAPER_PRESSURES = [0.05, 0.1, 0.25, 0.4, 0.6, 0.8, 1.0] as const`, `TOOTH_BURIAL_V3_TAPER_BRUSHES = ['bristle-acrylic', 'bristle-impasto-hard'] as const`, `TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE = 0.2`; `TOOTH_BURIAL_V3_THRESHOLDS.row9: { lowVis: 0.85, highVis: 0.05 }`; row 9 IIFE (top level, COLD paper, between row 7 and the Row 8 comment); `toothBurialCapture` gains `row9` (between `row7` and `row8`) and `constants.taper`. Row 8, run.mjs and compare.mjs unchanged.
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — `it('registers the row 9 thickness pressure taper sweep (quick 261222-sdc)')` pins the constants, thresholds literal, toothGate import block and capture order.
- `.claude/skills/efx-paint-decal-relief/SKILL.md` — buryFromPress quote -> `smoothstep(0.25, 0.60, uPressure) · interiorMask`; new "The thickness pressure taper" section + new "The UAT round-1 Studio-screen display law" section; probe gate rows 1-9; keywords in description (reliefTaper, RELIEF_TAPER_LOW, uPaperFond, fondComp, paperFondAligned, corrScreenPaperLuma, row 8, row 9).
- `.claude/skills/efx-paint-decal-relief/references/decal-relief.md` — file table, constants table (`RELIEF_TAPER_LOW / _P_LO / _P_HI / _HIGH | 0.28 / 0.25 / 0.60 / 0.72`), buryFromPress 0.25/0.60, taper law + UAT round-1 display law sections, probe gate extended to rows 1-9 (row 8 TONED diagnostics, row 9 COLD sweep).
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — deposit burial ramp, taper block, UAT round-1 display law block, rows 1-9, verification bullets (reliefTaper pins, solidMotif.test.ts, 4 live UAT rows PENDING).
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/surface-law.md` + `references/seams-and-files.md` + `references/verification-gates.md` — keywords; Law 1 buryFromPress 0.25/0.60; taper paragraph; UAT round-1 display law paragraph; seams row (reliefTaper, RELIEF_TAPER_*, reliefPress, uPaperFond, fondComp, neutralGate, paperFondAligned, rows 1-9); gates bullet (taper constants + 4 live UAT rows PENDING).
- `.claude/skills/efx-studio-paint/SKILL.md` — description; new taper + UAT round-1 display law bullet; decal-relief table row (taper, round-1 law, rows 1-9).
- `.claude/skills/efx-paint-editor-composite/SKILL.md` + `references/editor-composite.md` — keywords; UAT round-1 pre-compensation paragraph (uPaperFond / fondComp / neutralGate; paperFondAligned / setPaperFondAligned / getPaperFondAligned; engineAdapter `paperFondAligned` option, created engines only; DOM fond, onion and flatten on the document paper seed); Studio-side wiring row (`getAquarellePaperFondAligned` -> `PhysicsPaintCanvasMount` -> `AquarelleCanvasLayer.setPaperFondAligned` in `applyLiveConfig`; `physicsPaintRotoPlayScriptController.ts` `paperFondAligned` on bakes; probe row 8 `corrScreenPaperLuma`).

## Row 9 sweep — measured

Command: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` -> `/tmp/medium-engine/tooth-burial.json` (1024x1024 sheet, COLD paper, shipped TS twins `reliefTaper` / `visRelief` / `burialThickFor`). Thresholds: `{ lowVis: 0.85, highVis: 0.05 }`. T_bury: bristle-acrylic 0.0084, bristle-impasto-hard 0.025.

### bristle-acrylic

| pressure | taper | bodyMeanT | visAtMeanT | gate |
| --- | --- | --- | --- | --- |
| 0.05 | 0 | 0 | 1 | lowVis ok |
| 0.1 | 0 | 0 | 1 | lowVis ok |
| 0.25 | 0 | 0 | 1 | lowVis ok |
| 0.4 | 0.1102040816326531 | 0.0017585941401356802 | 0.9250261421415162 | ok |
| 0.6 | 0.28 | 0.005208627722502431 | 0.3518867304800751 | highVis miss |
| 0.8 | 0.6400000000000001 | 0.013605599574982875 | 0 | highVis ok |
| 1.0 | 1 | 0.023324778768421324 | 0 | highVis ok, digest `c7be17c1` |

Stack (two strokes p = 0.2): bodyMeanT 0, visAtMeanT 1, stackOk true. lowOk true, highOk false, monotone true, pass false.

### bristle-impasto-hard

| pressure | taper | bodyMeanT | visAtMeanT | gate |
| --- | --- | --- | --- | --- |
| 0.05 | 0 | 0 | 1 | lowVis ok |
| 0.1 | 0 | 0 | 1 | lowVis ok |
| 0.25 | 0 | 0 | 1 | lowVis ok |
| 0.4 | 0.1102040816326531 | 0.007132465922498409 | 0.8463487981777393 | ok |
| 0.6 | 0.28 | 0.02027934921332066 | 0.10281642644666522 | highVis miss |
| 0.8 | 0.6400000000000001 | 0.050416487119930645 | 0 | highVis ok |
| 1.0 | 1 | 0.08238082335901059 | 0 | highVis ok, digest `0c08f658` |

Stack (two strokes p = 0.2): bodyMeanT 0, visAtMeanT 1, stackOk true. lowOk true, highOk false, monotone true, pass false.

(The extra recorded fields `bodyMeanVisRelief` / `bodyMeanGPaper` are in the capture for every sample; visAtMeanT = `visRelief(bodyMeanT, burialThickFor(brush))`.)

## Baseline comparison (`/tmp/medium-engine/tooth-burial-sdc-baseline.json`, captured on clean HEAD 2f4db3d15 before any edit)

- **Row 2 (p = 1, 8 Medium brushes):** 7 of 8 brushes strictly equal the baseline; `bristle-acrylic` strictly equal (byte-identical, bodyMeanT 0.023324778768421324 both). `bristle-impasto-hard` differs by ~3e-6 relative: bodyMeanT 0.08238082335901059 vs baseline 0.08238108781305553 (delta -2.6445e-7); bodyMeanRatio 3.2960376310491077 vs 3.296048211794094; corrTpaper 0.02303926118808976 vs 0.02305520631371574; bodyStdT 0.016353429046458614 vs 0.016353746547982526; lateralBands[0].meanT 0.08389897667390538 vs 0.08389917483999709; lateralBands[1].meanT 0.08199057295254 vs 0.0819912434920412.
- **Root cause (isolated):** the mandated gather burial ramp change (`smoothstep(0.65, 0.95, uPressure)` -> `smoothstep(0.25, 0.60, uPressure)`) is evaluated on the gather `uPressure` = the brush CONTACT pressure (`bristleContactPressure(...)` in Engine `bindGather`, not raw authored p); only `bristle-solid` pins pressureLink/speedLink 0, so bristle-impasto-hard has contact pressure marginally below 1 at authored p = 1. Isolation experiment: reverting ONLY the shader literal to `smoothstep(0.65, 0.95, uPressure)` restores strict row 2 baseline equality (TRUE) — the deposit taper is NOT the cause (`reliefTaper(1) === 1` exactly). The mandated ramp was kept (must_have truth 4); see Deviations.
- **Row 9 p = 1 bodyMeanT:** acrylic 0.023324778768421324 equals baseline row 2 row bodyMeanT exactly; impasto-hard 0.08238082335901059 equals the changed-tree row 2 (same contact-pressure delta vs baseline 0.08238108781305553).
- **Row 9 p = 1 digests:** acrylic `c7be17c1`, impasto-hard `0c08f658`.
- **Row 7** (identity & regression digests) pass true, unchanged; **row 8** still records (TONED paper diagnostics incl. `corrScreenPaperLuma`; its firstStroke/thick diagnostics shift for the p = 0.25 / 0.8 / 0.9 strokes — expected, diagnostics only, not a gate).

## Consequence table — pre-existing tooth-burial rows before -> after (recorded, never tuned)

| row | what | pressure(s) | before | after |
| --- | --- | --- | --- | --- |
| 1 | replace baseline plateau (1/2/4/8 strokes) | 0.25 | meanT 0.004716 / 0.009154 / 0.017054 / 0.029487; meanVisRelief 0.427 / 0.097 / 0.029 / 0.004 | all zero-thickness: meanT 0, meanVisRelief 0, coveredTexels 0 |
| 3 | accumulation 1/2/4/8 strokes | 0.25 | acrylic meanT 0.004716..0.029487, increasingT true | acrylic meanT 0, increasingT false, pass false (gate expected to fail — the taper's law; thresholds untouched) |
| 4 | cross scene 2H + 1V | 0.9 | acrylic oldMean 0.041529; impasto-hard row recorded | acrylic oldMean 0.0402449 (0.8875x taper; pass false before and after) |
| 5 | no self-smoothing (p = 0.8 over old relief) | 0.8 (old prep 0.25) | b.maskTexels 40962, ratio 5.0699, pass true | maskTexels 0, ratio 0, pass false — old-prep stroke at p = 0.25 is now zero-thickness (reliefTaper(0.25) = 0) |
| 6 | telescoping & parity (fixed pressure) | 1.0 (+ 0.9 sweeps) | a.maxDeltaT 0.0006647 (pass false before and after) | a.maxDeltaT 0, maskTexels 0 (p = 0.25/0.9 strokes reduced; still pass false, same as before) |
| 2 | single p = 1 stroke, 8 Medium brushes | 1.0 | 2 pass (bristle-round, bristle-fiber-soft) | per-brush pass unchanged; 7/8 rows strictly equal; impasto-hard ~3e-6 contact-pressure delta (see Baseline) |
| 7 | identity & regression digests + paperTint drift | 1.0 | pass true | pass true (unchanged) |

Consequence summary (plan wording): rows 1 (p = 0.25 plateau) and 3 (p = 0.25 accumulation) become zero-thickness because reliefTaper(0.25) = 0; rows 4/5/6 (p = 0.8/0.9) lay 0.64x / 0.8875x of the old thickness; row 2 (p = 1) and row 7 stay unchanged (except the impasto-hard gather-ramp delta).

## Open calibration (recorded, NEVER tuned)

- **Row 9 highVis misses at p = 0.60 only.** Measured visAtMeanT at p = 0.60: bristle-acrylic **0.3518867304800751**, bristle-impasto-hard **0.10281642644666522** (threshold 0.05). At p = 0.8 and p = 1.0 both read 0 (<= 0.05). This matches the plan's arithmetic prediction: conc still scales by `0.4 + 0.6p`, so at p = 0.60 the effective factor is `reliefTaper(0.60) * (0.4 + 0.6*0.60) = 0.28 * 0.76 = 0.2128x` the p = 1 thickness. The measured p = 0.60 values (0.3519 acrylic / 0.1028 impasto-hard) are slightly below the predicted ~0.40 / ~0.24 — i.e. the transition lands a little earlier than the arithmetic model. **lowVis (p <= 0.25), monotone and stack gates all hold; highOk false; row9.pass false.** `RELIEF_TAPER_*` constants and the row 9 thresholds (`lowVis 0.85, highVis 0.05`) are UNCHANGED — the artist's live UAT is the authority.
- **Row 1 / row 3 zero-thickness** at p = 0.25 and **row 5 pass true -> false** are direct consequences of `reliefTaper(0.25) = 0` (the old p = 0.25 stroke no longer leaves relief); pre-existing gate thresholds untouched.
- Probe row 9 p = 0.4 values: acrylic visAtMeanT 0.9250 (bodyMeanT 0.001759), impasto-hard 0.8463 (bodyMeanT 0.007132) — the progressive 0.25-0.60 transition is visible in the sweep.

## Probe commands

- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` -> `/tmp/medium-engine/tooth-burial.json` (row9 present: 2 brushes x 7 pressures + stack sample; row 8 still records). Two identical runs on the changed tree (run1/run2 JSON identical).
- `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` -> **RESULT: PASS — all 12 fields equal** (exit 0); digests paper d2bd637a, transparent 291d4a11, white 6ba88334, pigment 13b8af1d.

## Gate results

- `pnpm --dir packages/efx-watercolor run build` — success (ESM + DTS build success).
- `pnpm --dir packages/efx-watercolor run check` — clean (tsc --noEmit, no output).
- `pnpm --dir packages/efx-watercolor exec vitest run` — 67 test files passed; **1703 passed | 8 skipped (1711)**, exit 0.
- `pnpm --dir app exec tsc --noEmit` — clean.
- `pnpm --dir app exec vitest run` — 9 failed | **11257 passed** | 1 skipped | 96 todo (11363); the 9 failures are the pre-existing unrelated ones (PhysicsPaintReferenceGhost.test.ts x8, src/lib/projectIoFailureDialog.test.ts x1) — **no new failure**.
- Grep acceptance (skill docs): `reliefTaper` 6, `uPaperFond` 7, `0.25, 0.60` 4 in `.claude/skills/efx-paint-decal-relief/SKILL.md`; `uPaperFond|paperFondAligned` counts: solid-bristle/SKILL.md 1, seams-and-files.md 1, verification-gates.md 1, surface-law.md 4, studio-paint/SKILL.md 5, emboss-light/SKILL.md 7 (all >= 1). Probe.ts: `TOOTH_BURIAL_V3_TAPER_PRESSURES` 2, `TOOTH_BURIAL_V3_TAPER_BRUSHES` 2, `TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE` 3, `reliefTaper` 3, `row9` 4. harness.test.ts: `reliefTaper` 1, `TOOTH_BURIAL_V3_TAPER_PRESSURES` 2.

## TDD Gate Compliance

- **Task 1 (tracer, tdd=true):** RED commit `460d0f0f4` (failing `reliefTaper` numeric pins in toothGate.test.ts; evidence `.gsd/tdd-evidence/261222-sdc-01/record-task1.json`, exit 1, TAP `not ok 1 - src/playground/toothGate.test.ts`) -> GREEN commit `735a3ef16` (`toothGate relief solidMotif solidMarker` pass).
- **Task 2 (auto, tdd=true):** harness row 9 pins (`reliefTaper`, `TOOTH_BURIAL_V3_TAPER_PRESSURES`, capture order) committed with the probe row 9 implementation in `99c13fc8b`; the probe run (`row9` present, 2 brushes x 7 pressures + stack) and neutral-identity PASS are the integration gates.

## LIVE UAT rows — artist APPROVED (2026-12-22)

_Automated evidence above is green (build/check/tsc/vitest, neutral-identity PASS, probe rows recorded). The artist verified the rows live in the Studio on 2026-12-22 — **APPROVED**._

Surfaces: Studio live paint canvas, brushes `bristle-acrylic` and `bristle-impasto-hard` (all Medium surface responses share the taper).

| # | What to verify | Surface / how | Status |
| --- | --- | --- | --- |
| 1 | Light pen stroke (p <= 0.25) -> paper grain visible (thickness ~0) | Studio live, bristle-acrylic + bristle-impasto-hard | APPROVED |
| 2 | Pressure ramp 25-60 % -> thickness appears progressively, masking the grain | Studio live pen pressure ramp | APPROVED |
| 3 | p > 60 % -> grain gone | Studio live | APPROVED |
| 4 | Two stacked light strokes (p ~ 0.2) -> grain still visible | Studio live, two light strokes | APPROVED |

## Decisions Made

- `reliefTaper` reuses the existing private `clamp01` + `glslSmoothstep` in toothGate.ts — one shipped twin, imported by Engine.ts, evaluated by the probe (no duplicated helper).
- `reliefTaper(1) === 1` exactly preserves the p = 1 deposit; the mandated gather burial ramp (`smoothstep(0.25, 0.60, uPressure)`) is on contact pressure, so impasto-hard p = 1 has a ~3e-6 relative stat delta (isolated to the ramp literal) — kept and documented.
- Row 9 `highVis` miss at p = 0.60 recorded under Open calibration; no tuning of `RELIEF_TAPER_*` or row 9 thresholds.
- Skill doc wiring for the UAT round-1 law written from the actual grep-verified wiring (`PhysicsPaintStudio.tsx` `getAquarellePaperFondAligned` -> `PhysicsPaintCanvasMount` -> `AquarelleCanvasLayer.setPaperFondAligned`, plus `physicsPaintRotoPlayScriptController.ts` `paperFondAligned` on bakes) — corrected before commit.
- 4 live UAT rows kept PENDING at execution; artist-approved 2026-12-22 (see "UAT approval").

## Deviations from Plan

### Documented behavior deviation (mandated ramp side effect)

**1. [Documented — must_have truth 4 side effect] Row 2 p = 1 strict equality holds for 7/8 brushes; bristle-impasto-hard differs ~3e-6 relative**
- **Found during:** Task 2 (baseline comparison of the changed-tree probe capture against `/tmp/medium-engine/tooth-burial-sdc-baseline.json`)
- **Issue:** The plan's acceptance says "row 2 rows strictly equal the saved baseline" and the must_have truth says the p = 1 row 2 stats for all 8 brushes are identical. In the changed tree, 7 of 8 brushes are strictly equal and `bristle-acrylic` is byte-identical; `bristle-impasto-hard` differs at ~3e-6 relative (bodyMeanT 0.08238082335901059 vs 0.08238108781305553; delta -2.6445e-7).
- **Root cause (isolated):** the mandated gather burial ramp change (`shaders.ts` `buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask`, must_have truth 4) reads the gather `uPressure` = brush CONTACT pressure (`bristleContactPressure` bound in Engine `bindGather`), not authored p; only `bristle-solid` pins pressureLink 0, so impasto-hard contact pressure is marginally below 1 at authored p = 1. Isolation experiment: reverting ONLY the shader literal to `smoothstep(0.65, 0.95, uPressure)` restores strict row 2 baseline equality (TRUE). The deposit taper is not the cause (`reliefTaper(1) === 1` exactly; acrylic p = 1 exact).
- **Resolution:** kept the mandated ramp (must_have truth 4); did NOT change `RELIEF_TAPER_*`, thresholds, pins or the conc/solid laws; measured delta recorded here and in the Baseline section. Final `shaders.ts` restored from the experiment backup (`/tmp/shaders-sdc-final.ts`) and re-verified.
- **Files modified:** none beyond the plan (`shaders.ts` line 1276 as planned).
- **Verification:** `/tmp/medium-engine/tooth-burial.json` (changed tree run2) vs baseline; `git diff` clean after restore; package build/check/vitest + app tsc/vitest green.

---

**Total deviations:** 1 documented (mandated-ramp side effect; no rule auto-fix required)
**Impact on plan:** must_have truths hold otherwise (taper law, p = 1 deposit identity via reliefTaper(1) === 1, row 9 sweep, row 8 still records, neutral-identity PASS, skill docs, gates, 4 UAT rows PENDING). The ~3e-6 impasto-hard delta is the gather burial ramp's intended new pressure law, not a deposit change.

## Issues Encountered

- Probe harness row 9 must run BEFORE row 8: row 8 switches the engine to TONED paper + `setPaperFondAligned`, so row 9 sits at the scene top level between row 7 and the Row 8 comment on COLD paper (verified in capture order `row7`, `row9`, `row8`).
- `compare.mjs`/`run.mjs` untouched: row 9 rides the existing `tooth-burial` scenario.

## User Setup Required

None - no external service configuration required. Live UAT round 2 (4 rows above) closed — artist-approved 2026-12-22.

## UAT approval (2026-12-22)

**Artist UAT: APPROVED (2026-12-22)** — the artist tested the thickness pressure taper live in the
Studio (`bristle-acrylic` + `bristle-impasto-hard`) and confirms it works: a light pen stroke
(p <= 0.25) shows the paper grain, the 25-60 % pressure ramp brings thickness in progressively and
masks the grain, above 60 % the grain is gone, and two stacked light strokes (p ~ 0.2) still show
the grain.

- The 4 live UAT rows above are approved (2026-12-22).
- The row 9 `highVis` miss at p = 0.60 (0.3519 acrylic / 0.1028 impasto-hard vs 0.05) stays
  recorded as an **accepted open calibration item, not a blocker**; `RELIEF_TAPER_*` constants and
  the probe thresholds stay untouched (nothing was tuned silently).

## Next Phase Readiness

- **Closed:** the artist approved the 4 live UAT rows on 2026-12-22 (see "UAT approval").
- Open calibration item accepted, not a blocker: row 9 `highVis` at p = 0.60 (measured 0.3519 acrylic / 0.1028 impasto-hard vs 0.05) — revisit only on artist UAT feedback; constants and thresholds untouched.
- Skill docs for the taper + UAT round-1 display law committed with Task 2 (12 files in `99c13fc8b`).

---

*Phase: 261222-sdc*
*Completed: 2026-12-22*

## Self-Check: PASSED

- SUMMARY.md exists at `.planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md` (frontmatter `status: complete`)
- Commits exist as ancestors of HEAD: `460d0f0f4`, `735a3ef16`, `99c13fc8b`
- Live UAT section carries 4 rows, all APPROVED by the artist (2026-12-22)
- Measured commits: 3 (`git rev-list --count 2f4db3d15981b97cbc02082c81a02cbce819ace9..HEAD`); plan_head_after `99c13fc8bdc651c0cc0b25d1c298f048c4f4a046`
- Code files claimed modified exist in the committed diff (19 files) — verified via `git diff --stat 2f4db3d15..HEAD`
