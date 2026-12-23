---
phase: 261223-nih-milestone-v2-2-1-quick-edge-thickness-de
plan: 01
subsystem: paint (medium engine relief dilution law + edge-thickness default)
tags: [efx-watercolor, medium-engine, toothGate, reliefDilute, reliefErode, brushGroupOf, water-dilute, probe, row-12, reliefEdge, skill-docs, chunk-budget]

# Dependency graph
requires:
  - phase: 261222-vo7
    provides: Medium edge-thickness ridge (reliefEdge 0..100, RIDGE_GLSL ridgeEdge / ridgePress, ridgeBasePress, uReliefEdge / uEdgePress / uTiltAcross, probe row 11 edge-ridge) — the ridge this quick lowers to default 20 and dilutes with water
  - phase: 261222-fhh + 261222-sdc
    provides: tooth-burial v3 probe scene rows 1-11 (relief grain leveling, pressure taper, emboss-paper-invariance, edge-ridge) and the RELIEF_TAPER_* / burial laws
provides:
  - Eight Medium surface presets default reliefEdge 20 (was 50); Pen 1B 0 — every old-50 pin (package + app) and skill sentence updated
  - Water dilution law — toothGate.ts RELIEF_DILUTE_GAIN 0.25, RELIEF_DILUTE_MAX 0.5, reliefDilute(wetAmount) twin; brushes.ts brushGroupOf(preset: Pick<BrushPreset, 'group'>); Engine.ts drawRelief / reliefErode trailing round arg (default 0) forwarded to bindFootprint; gated per-dab erode AFTER brushWet in the brush case (wet > 0 && brushGroupOf(b) === 'watercolor', round b.wetRound) and the water case (round Math.max(b.wetRound, 0.3))
  - Probe row 12 water-dilute on COLD paper between row 11 and row 8 (Medium control = row 11 level-50 arm, watercolor-brush / Water-tool overlap drop + outside identity, water-amount 20/80 monotone, Water pressure 0.4/1 monotone, Pen 1B identity, replay) + capture `dilute` constants + harness pins
  - Skill docs: the water dilution law and default 20 in efx-paint-decal-relief (+reference), efx-paint-emboss-light, efx-paint-solid-bristle (+ surface-law, seams-and-files, verification-gates), efx-studio-paint
  - Desktop chunk budget 2048 → 2560 kB (2.5 MiB) with the measured 2,048.28 kB trail (app/vite.config.ts + app/src/viteBuild.test.ts pins)
affects: [efx-paint-decal-relief, efx-paint-emboss-light, efx-paint-solid-bristle, efx-studio-paint, probe-medium-engine-tooth-burial, app-viteBuild-gate]

# Actuals (#2632) — pairs with the plan's estimate (tokens 70000 / raw_tokens 140000 / tasks 3 / confidence low)
actuals:
  tokens: 49570
  tasks: 3
  commits: 4
plan_head_before: 8e7f3283bbc418ee59fe6b5611f83e85cbdc42a1
plan_head_after: 7b326c53672b01edc4c9aeb2cddc7b8e72211e59

tech-stack:
  added: []
  patterns:
    - "Per-dab multiplicative thickness erode: the wet tools erode relief AFTER brushWet inside the same stampRect (brushWet's touch snapshots this.relief first, so one Cmd+Z restores paint + relief together; no new touch, target, shader or uniform)"
    - "The wet footprint incl. round rides the existing reliefFS uRound slot via a trailing round argument on drawRelief / reliefErode (default 0 — every other caller byte-identical)"
    - "Probe row 12 rides the tooth-burial v3 scene on COLD paper before row 8 switches to TONED; arms compare overlap drop + outside identity, water-amount / pressure monotone, Pen identity, replay"

key-files:
  created:
    - .planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/edgeRidge.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - app/vite.config.ts
    - app/src/viteBuild.test.ts
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Eight Medium surface presets default reliefEdge 20 (was 50); Pen 1B 0; every old-50 pin (package + app) and skill sentence updated to 20"
  - "Water dilution law constants recorded, never tuned: RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5; dilute = clamp(GAIN * wetAmount, 0, MAX), non-finite -> 0; relief <- relief * (1 - dilute * m(x)) via drawRelief under ZERO / ONE_MINUS_SRC_COLOR"
  - "wetAmount = the amount handed to brushWet (watercolor brush wet, Water tool amp); m(x) = the wet stamp footprint (same radius, angle, grain, grainThr, round: b.wetRound / Math.max(b.wetRound, 0.3)); gate brushGroupOf(b) === 'watercolor' + the Water tool case; Medium surface responses and Pen 1B byte-identical"
  - "The erode is drawn AFTER brushWet inside the same stampRect (undo-safe, no new touch); the layer path is not involved; replay/live parity rides eachDab"
  - "Probe row 12 on COLD paper between row 11 and row 8: Medium control digest equals row 11's ladder level-50 arm; rows 1-11 + digests byte-identical to the pre-change baseline; row12.pass true"
  - "Desktop chunk budget crossed by 0.28 kB (2,048.28 kB vs 2048): raised 2048 → 2560 (2.5 MiB) with the measured trail per the user's standing desktop-budget rule — flagged for the user's explicit confirmation"

patterns-established:
  - "Water dilution law: the wet tools erode the emboss thickness on their own wet footprint after the wet pass (toothGate.ts TS twin + Engine.ts two gated reliefErode calls)"
  - "Calibration watch: the starting constants RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5 are calibrated once on probe row 12 + live UAT, then recorded — never retuned to force a probe pass"

requirements-completed: [nih-01, nih-02, nih-03, nih-04, nih-05, nih-06, nih-07, nih-08]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Eight Medium surface presets default reliefEdge 20 (Pen 1B 0); every old-50 pin (package + app) and skill sentence updated to 20"
    requirement: nih-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/brushes.test.ts src/playground/edgeRidge.test.ts"
        status: pass
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Water dilution law: RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5 / reliefDilute twin, brushGroupOf(Pick<BrushPreset, 'group'>), drawRelief / reliefErode trailing round arg, gated per-dab reliefErode after brushWet (watercolor brush + Water tool), Medium + Pen 1B byte-identical"
    requirement: nih-02
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/edgeRidge.test.ts src/playground/brushes.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Probe row 12 water-dilute: Medium control = row 11 level-50 arm, watercolor-brush / Water-tool overlap drop + outside identity, water-amount 20/80 monotone, Water pressure 0.4/1 monotone, Pen 1B identity, replay; rows 1-11 + digests byte-identical to baseline; harness pins; capture `dilute` constants"
    requirement: nih-04
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial -> /tmp/medium-engine/tooth-burial.json carries row12 (pass true, rows 1-11 identical to /tmp/medium-engine/tooth-burial-nih-baseline.json)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts (243 tests, row 12 pins + capture order)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Skill docs: the water dilution law + default 20 in efx-paint-decal-relief (+reference), efx-paint-emboss-light, efx-paint-solid-bristle (+ surface-law, seams-and-files, verification-gates), efx-studio-paint; probe gate rows 1-12"
    requirement: nih-06
    verification:
      - kind: other
        ref: "grep acceptance: RELIEF_DILUTE_GAIN / RELIEF_DILUTE_MAX / reliefDilute / brushGroupOf / row 12 water-dilute present in the 8 skill files; no 'rows 1-11' leftovers"
        status: pass
    human_judgment: false
  - id: D5
    description: "Live UAT — eight rows (Edge thickness 20 ridge present thinner than 50; watercolor tool / Water tool dilution; Water row strength + remnant; Medium alone unchanged; Cmd+Z restores relief + paint; re-render / replay identical; Eraser Lift unchanged)"
    verification: []
    human_judgment: true
    rationale: "Live visible artist UAT on the real canvas is the authority for the ridge feel, the dilution strength and the undo/re-render look — automated probes cannot sign off the visual result; all 8 live UAT rows APPROVED (artist) 2026-12-23."

# Metrics
duration: 41min
completed: 2026-12-23
status: complete
uat: approved
uat_approved: 2026-12-23
---

# Quick 261223-nih Plan 01: Edge thickness default 20 + water dilution law — Summary

**The eight Medium surface presets now default Edge thickness (reliefEdge) 20 instead of 50 (Pen 1B 0) and the watercolor brush + Water tool erode the emboss thickness per dab on their own wet footprint (`dilute = clamp(0.25 * wetAmount, 0, 0.5)`, drawn after `brushWet` inside the same undo touch rect, gated on `brushGroupOf(b) === 'watercolor'` + the Water case so Medium / Pen 1B stay byte-identical); probe row 12 water-dilute passes all arms with rows 1-11 byte-identical to baseline, and the 8 live UAT rows ALL APPROVED (artist) 2026-12-23.**

## Performance

- **Duration:** 41 min
- **Started:** 2026-12-23T15:55:33Z
- **Completed:** 2026-12-23T16:36:50Z
- **Tasks:** 3/3
- **Files modified:** 23 tracked files (+859 / −92 across the plan diff) + this SUMMARY

## What shipped

### Task 1 — Edge thickness default 20 (commit 8853b5f6d, 15 files)

- `brushes.ts`: 8 Medium surface presets (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint) `reliefEdge: 50` → `reliefEdge: 20`; Pen 1B stays 0.
- Every old-50 pin updated to 20: `brushes.test.ts` (8 bag literals + comment), `edgeRidge.test.ts` (test name, `.toBe(20)`, source count `reliefEdge: 20` ×8), app `aquarelleBrushDefaults.test.ts` (8 bags + `.toBe(20)`), `brushGroupMedium.test.ts`, `aquarelleToolFamily.test.ts`, `aquarelleRecordState.sessionMemory.test.ts`.
- Skill sentences updated to 20 (8 skill files; ladder levels 0/50/100 and Pressure size default 50 untouched).
- Untouched: `DEFAULT_CANONICAL_PARAMS.reliefEdge` 0, medium records, `DEFAULT_AQUARELLE_PARAMS.reliefEdge` 0, the Paint-tab Edge thickness row, `AquarelleGlobalsPanel.test.ts` explicit 50 pass-through, probe `reliefEdge: 0` builder pins.
- Tracer feedback gate: the task-1 slice was verified end-to-end before expansion (`⚡ Tracer verified end-to-end — expanding`); probe rows 1-11 byte-identical to baseline.

### Task 2 — Water dilution law (commit e6cc333d1, 6 files)

- `toothGate.ts`: `RELIEF_DILUTE_GAIN = 0.25`, `RELIEF_DILUTE_MAX = 0.5`, `reliefDilute(wetAmount)` = `Math.min(MAX, Math.max(0, GAIN * wetAmount))`, non-finite → 0 (starting values — calibrated once on probe row 12 + live UAT, then recorded).
- `brushes.ts`: `brushGroupOf(preset: Pick<BrushPreset, 'group'>): MediumId` (widened so Engine can gate on `this.brush`).
- `Engine.ts`:
  - `drawRelief(..., round: number = 0)` forwards `round` to `bindFootprint` (was the literal 0); `reliefErode(..., round: number = 0)` forwards it through `drawRelief`; every existing caller (brushRelief, reliefDig ×2, lift, the two replace erodes) stays byte-identical.
  - brush case: after the verbatim line `if (wet > 0) this.brushWet(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, wet, b.wetRound, dryness, grainThr);`, `if (wet > 0 && brushGroupOf(b) === 'watercolor')` → `const dilute = reliefDilute(wet); if (dilute > 0) this.reliefErode(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, dilute, dryness, grainThr, b.wetRound);`
  - water case: after `this.brushWet(dx, dy, dr, angle, amp, Math.max(b.wetRound, 0.3), dryness, grainThr);`, `const dilute = reliefDilute(amp); if (dilute > 0) this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, Math.max(b.wetRound, 0.3));`
  - Order: erode AFTER `brushWet` inside the same `stampRect(x, y, r, dw, dh, 1.5)` — `brushWet`'s `touch` snapshots `this.relief` first, so one Cmd+Z restores paint + relief together; no new touch, target, shader, uniform or bind; the layer path is not involved; replay/live parity rides `eachDab`.
  - Medium surface responses and Pen 1B (group `'acrylic'`) fail the gate → no draw, byte-identical.
- Pins: `toothGate.test.ts` (constants + twin numerics: 0 / 0.05 / 0.25 / 0.5 / 0.5 / 0 for 0, 0.2, 1, 2, 10, −1; non-finite → 0), `relief.test.ts` (counts `this.reliefErode(` 2 → 4, brush slice 2 → 3; new reliefErode body literal; new dilute source pins — gate literal, order after `if (wet > 0) this.brushWet(`, water-slice amp call, trailing round arg, imports), `edgeRidge.test.ts` (the exact `./toothGate` import literal now carries `reliefDilute`).

### Task 3 — Probe row 12 water-dilute + harness pins + skill docs (commit 86cb5198d, 10 files)

- `probe.ts`: toothGate import gains `paintedWeight, RELIEF_DILUTE_GAIN, RELIEF_DILUTE_MAX, reliefDilute`; `TOOTH_BURIAL_V3_DILUTE_*` constants (bristle-acrylic, 'round', 'pen', edge 50, water 20/80, pressures 0.4/1, pressure 1, water 50, stroke size); `TOOTH_BURIAL_V3_THRESHOLDS.row12 = { dropTol: 1e-4, outsideTol: 1e-6, monotoneTol: 1e-4, identityTol: 1e-6, replayTol: 1e-9 }`; `const row12 = (() => { ... })()` inserted between the row 11 IIFE and `// Row 8` (COLD paper); capture adds `dilute: { gain: RELIEF_DILUTE_GAIN, max: RELIEF_DILUTE_MAX }` and `row12,` between `row11,` and `row8,`.
- `harness.test.ts`: capture-order literal `row7, row9, row10, row11, row12, row8`; new test `registers the row 12 water-dilution arms (261223-nih)` pinning the constants, thresholds literal, `const row12 = (() => {`, `row12,`, the toothGate dilute imports and the `dilute` capture literal.
- Skill docs (8 files): the water dilution law (formula, constants, footprint round, gate, undo, layer path, replay/live parity, probe row 12 + capture `dilute`) and rows 1-12 probe-gate wording, with cross-references in `efx-studio-paint`, `efx-paint-emboss-light` and `efx-paint-solid-bristle` (+ `surface-law.md`, `seams-and-files.md`, `verification-gates.md`) and the main detail in `efx-paint-decal-relief` (+ `decal-relief.md`).

## Recorded constants (starting values, calibrated once on probe row 12 + live UAT — never tuned to force a pass)

| Constant | Value | Notes |
| --- | --- | --- |
| `RELIEF_DILUTE_GAIN` | 0.25 | per-dab thickness dilution per unit wet amount |
| `RELIEF_DILUTE_MAX` | 0.5 | per-dab dilution ceiling |
| `reliefDilute(wetAmount)` | `clamp(GAIN * wetAmount, 0, MAX)` | non-finite → 0 |
| `reliefEdge` preset default | 20 | 8 Medium surface presets; Pen 1B 0 |

## Probe evidence — tooth-burial v3 row 12 water-dilute

`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (exit 0, total 93,965 ms; bake 92,065 ms / render 79 ms; WebKit WebGL; paper c9084134, transparent 215d0eb4, white 8ad7deed, pigment 0dbdefdf):

- Baseline diff vs `/tmp/medium-engine/tooth-burial-nih-baseline.json`: `diffs: 0` — rows 1-11 + digests byte-identical; `row12 present: true, pass: true`.
- Medium control: digest `48a2ec00` = row 11 ladder level-50 bristle-acrylic p=1 arm digest `48a2ec00` (`digestEqual: true`), meanT 0.013911, texels 227480.
- Radii (uv): watercolorDab 0.030393, watercolorWet 0.032582, waterToolDab 0.039511, waterToolWet 0.051365, pressureLowDab 0.021020.

| Arm | Measured | Threshold | Pass |
| --- | --- | --- | --- |
| watercolor brush (water 50, p 1) | drop 0.008959 (control 0.017681 → arm 0.008722); outside max abs delta 0 (9714 overlap / 197035 outside texels); digest `b9d8c173` | > 1e-4 / ≤ 1e-6 | true |
| Water tool (water 50, p 1) | drop 0.009377 (control 0.017681 → arm 0.008304); outside max abs delta 0 (11434 / 190060 texels); digest `5b0cd3f1` | > 1e-4 / ≤ 1e-6 | true |
| water-amount monotone — watercolor | low 20 drop 0.006228 (digest `d5345a29`), high 80 drop 0.011142 (`9e08f9a2`), delta 0.004915 | > 1e-4 | true |
| water-amount monotone — Water tool | low 20 drop 0.007215 (`617fc360`), high 80 drop 0.011165 (`aed5a49c`), delta 0.003950 | > 1e-4 | true |
| Water pressure monotone | p 0.4 drop 0.007076 (`d544f24f`), p 1 drop 0.009820 (`5b0cd3f1`), delta 0.002744 | > 1e-4 | true |
| Pen 1B identity | digest `48a2ec00` = control, digestEqual true, max abs ΔT 0 | ≤ 1e-6 | true |
| Replay | digest `b9d8c173` = watercolor arm, digestEqual true, max abs ΔT 0 | ≤ 1e-9 | true |

Row 12 `checks` all pass; `pass: true`.

## Gate matrix (HEAD 7b326c536, working tree clean apart from the untracked quick dir)

| Gate | Command | Result |
| --- | --- | --- |
| package build | `pnpm --dir packages/efx-watercolor run build` | PASS (tsup + dts) |
| package check | `pnpm --dir packages/efx-watercolor run check` | PASS (`tsc --noEmit`, exit 0) |
| package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 69 files, 1750 passed, 8 skipped (1758); harness.test.ts 243 tests |
| app tsc | `pnpm --dir app exec tsc --noEmit` | PASS (exit 0) |
| app vitest | `pnpm --dir app exec vitest run` | 2 failed files / 524 passed / 2 skipped (528); 9 failed / 11287 passed / 1 skipped / 96 todo (11393) — the 9 are the pre-existing unrelated failures (`PhysicsPaintReferenceGhost.test.ts` ×8 `scratchCtx.getImageData is not a function`, `projectIoFailureDialog.test.ts` ×1 `reportLatchedIoFailure` count 1 vs 2) |
| probe + baseline | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` + baseline diff node check | PASS — rows 1-11 identical, `row12.pass === true` |

Note: the first `pnpm --dir app exec vitest run` (before the budget fix) reported 3 failed files / 10 failed tests — the 9 above plus the NEW `src/viteBuild.test.ts` 'emits no chunk-size warning at the 2048 desktop budget' (main chunk 2,048.28 kB vs 2048 kB). Fixed by the deviation below; the suite returned to the 9 pre-existing failures only.

## Task commits (measured)

`PLAN_HEAD_BEFORE` (ledger) = `8e7f3283bbc418ee59fe6b5611f83e85cbdc42a1`; `PLAN_HEAD_AFTER` = `7b326c53672b01edc4c9aeb2cddc7b8e72211e59`; `git rev-list --count` = **4**; realized diff `git diff base..HEAD | wc -c` = 198,281 chars → 49,570 tokens (chars/4).

1. **Task 1: default edge thickness 20** — `8853b5f6d` (feat) — 15 files, +53/−53
2. **Task 2: water dilution law** — `e6cc333d1` (feat) — 6 files, +130/−14
3. **Task 3: probe row 12 water-dilute, harness pins, skill docs** — `86cb5198d` (feat) — 10 files, +664/−27
4. **Deviation: chunk budget raise 2048 → 2560** — `7b326c536` (chore) — 2 files, +19/−5

Plan diff: 23 files, +859/−92.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` — `RELIEF_DILUTE_GAIN` 0.25, `RELIEF_DILUTE_MAX` 0.5, `reliefDilute` twin
- `packages/efx-watercolor/src/playground/toothGate.test.ts` — LevelExports extension + dilute numeric pins
- `packages/efx-watercolor/src/playground/brushes.ts` — 8 Medium presets `reliefEdge: 20`; `brushGroupOf(Pick<BrushPreset, 'group'>)`
- `packages/efx-watercolor/src/playground/brushes.test.ts` — 8 expected bags 20 + comment
- `packages/efx-watercolor/src/playground/Engine.ts` — trailing round arg on drawRelief/reliefErode; gated dilute reliefErode after brushWet in the brush + water cases
- `packages/efx-watercolor/src/playground/relief.test.ts` — count/body pins + dilute source pins
- `packages/efx-watercolor/src/playground/edgeRidge.test.ts` — default 20 pins; toothGate import literal + `reliefDilute`
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — row 12 water-dilute + thresholds + capture `dilute` + `row12,`
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — row 12 pins, capture order, dilute import pins
- `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` — 8 bags + `.toBe(20)`
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — expected bag 20 + comment
- `app/src/components/physic-paint/view/aquarelleToolFamily.test.ts` — Gouache bag 20 + comment
- `app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts` — Reset restores 20
- `app/vite.config.ts` — `chunkSizeWarningLimit` 2048 → 2560 + measured trail comment (deviation)
- `app/src/viteBuild.test.ts` — 2048 → 2560 pins (expect, test names, messages, trail comment) (deviation)
- `.claude/skills/efx-paint-decal-relief/SKILL.md` + `references/decal-relief.md` — water dilution law section, constants, seams row, probe row 12, gates
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — dilution law paragraph, rows 1-12, seams row, verification bullet
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` + `references/surface-law.md` + `references/seams-and-files.md` + `references/verification-gates.md` — dilution law pointer/section, seams row, probe rows 1-12, verification bullet
- `.claude/skills/efx-studio-paint/SKILL.md` — dilution law bullet, keywords, rows 1-12, decal-relief table row

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Raised the documented desktop chunk budget 2048 → 2560 kB**
- **Found during:** Task 3 (full gates: `pnpm --dir app exec vitest run`)
- **Issue:** NEW failure `app/src/viteBuild.test.ts` 'emits no chunk-size warning at the 2048 desktop budget' — the production main chunk grew to 2,048.28 kB (0.28 kB over the 2048 kB ceiling) from the water dilution law code (~0.6 kB in the main chunk); the gate was green at the plan base (vo7 recorded only the 9 pre-existing failures).
- **Fix:** raised `chunkSizeWarningLimit` 2048 → 2560 (2.5 MiB; measured + ~512 kB headroom) in `app/vite.config.ts` with the measured 2026-12-23 trail comment, and updated the 2048 pins in `app/src/viteBuild.test.ts` (resolved-limit expect, two test names, two messages, trail comment) to 2560. Applied per the user's standing desktop-budget rule (user decisions 2026-10-13 "monte cette limite à 2 MO" and 2026-12-19: desktop app — raise the limit on shipped-feature growth, no kB-reclaim hunting); **flagged for the user's explicit confirmation — renumber or revert if another ceiling is preferred.**
- **Files modified:** `app/vite.config.ts`, `app/src/viteBuild.test.ts`
- **Verification:** `pnpm --dir app exec vitest run src/viteBuild.test.ts` 13/13 pass; full app suite back to only the 9 pre-existing failures; `pnpm --dir app exec tsc --noEmit` exit 0.
- **Committed in:** `7b326c536` (separate chore commit, so the budget raise is trivially revertible)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** the only unplanned change is the chunk-budget ceiling + its two pins; the water dilution law, preset default and probe are unaffected.

## Issues Encountered

- **Pre-existing app test failures** (not caused by this quick, same as the 261221-vac deferred-items baseline): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` ×8 (`scratchCtx.getImageData is not a function`) and `src/lib/projectIoFailureDialog.test.ts` ×1 (`autoSave.ts reportLatchedIoFailure` count 1 vs expected 2). Not fixed (scope boundary).
- **New failure from this change**: the chunk-budget gate (see Deviations #1) — resolved.
- Task 2 also updated an exact `./toothGate` import literal pin in `edgeRidge.test.ts` (the import list gained `reliefDilute`) — a pin update required by the change, no assertion loosened.

## Live UAT — EIGHT rows APPROVED (artist live UAT 2026-12-23)

| # | Row | Status |
| --- | --- | --- |
| 1 | Pick each Medium brush → Paint tab Relief group shows Edge thickness 20 (Pen 1B 0) → paint: the edge ridge is present, thinner than at 50 | APPROVED |
| 2 | Thick Medium stroke, then the Watercolor tool across it → the emboss (interior relief + edge ridge) fades where the watercolor passed while the paint dilutes as before | APPROVED |
| 3 | Same with the Water tool | APPROVED |
| 4 | Water row higher → stronger dilution, lower → weaker; a light pass leaves a visible remnant | APPROVED |
| 5 | A Medium stroke alone unchanged (no self-dilution) | APPROVED |
| 6 | Cmd+Z after the water pass restores relief and paint together | APPROVED |
| 7 | Re-render / replay identical | APPROVED |
| 8 | Eraser (Lift) unchanged | APPROVED |

## Live UAT — artist APPROVED (2026-12-23)

_All 8 rows above: artist APPROVED live in the Studio on 2026-12-23._

- Calibration accepted as shipped: `RELIEF_DILUTE_GAIN` 0.25, `RELIEF_DILUTE_MAX` 0.5 (starting values confirmed by the approved UAT — no retune).
- Default Edge thickness 20 accepted on the eight Medium surface presets (Pen 1B 0).
- Commits: `8853b5f6d`, `e6cc333d1`, `86cb5198d` (plan), `7b326c536` (chunk budget); docs `92c0da73d`.

## Decisions Made

- Eight Medium presets default `reliefEdge` 20 (Pen 1B 0); every old-50 pin and skill sentence updated.
- The water dilution law constants 0.25 / 0.5 are starting values, recorded and never tuned to force a probe pass.
- The erode is drawn AFTER `brushWet` inside the same stamp rect (undo-safe, no new touch).
- Probe row 12 on COLD paper between row 11 and row 8; Medium control digest = row 11 ladder level-50 arm.
- Chunk budget 2048 → 2560 (2.5 MiB) with the measured trail — flagged for user confirmation.

## Stub scan / Threat flags

- Stub scan: no stubs introduced (no hardcoded empty UI values, placeholder text or unwired data sources).
- Threat flags: none — no new network endpoint, auth path, file-access pattern or schema change; the plan threat-model mitigations (footprint round arg, identity gates, undo via brushWet's touch rect, replay via eachDab, clamp/non-finite, default-20 pins, no new deps) are implemented and pinned.

## Next Phase Readiness

- Live UAT: artist APPROVED all 8 rows on 2026-12-23 (see the "Live UAT — artist APPROVED" section).
- Chunk budget 2048 → 2560 (2.5 MiB) shipped with the approved build.

## Self-Check: PASSED

- Created files exist: `.planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md` ✓
- Commits exist and are ancestors of HEAD: `8853b5f6d`, `e6cc333d1`, `86cb5198d`, `7b326c536` ✓
- Measured commits (ledger 8e7f3283b..HEAD = 4), plan_head_after 7b326c53672b01edc4c9aeb2cddc7b8e72211e59 ✓
- Probe baseline diff: 0 diffs on rows 1-11 + digests; row12.pass true ✓
