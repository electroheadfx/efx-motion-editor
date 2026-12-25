---
phase: 261225-gdd-feature-a-new-medium-parameter-that-owns
plan: 01
subsystem: paint (Medium pressure-thickness law — reliefPressure / thicknessGain / ridge exemption / gather burial ramp gain)
tags: [efx-watercolor, medium-engine, reliefPressure, thicknessGain, uRidgeAmount, uReliefPressure, SOLID_HEIGHT, gather-burial, relief-taper, paint-tab, pressure-size, skill-docs]

# Dependency graph
requires:
  - phase: 261222-sdc
    provides: reliefTaper(p) with the RELIEF_TAPER_LOW 0.28 / P_LO 0.25 / P_HI 0.60 / HIGH 180 anchors (toothGate.ts) and the SOLID_HEIGHT gather burial ramp sharing those 0.25 / 0.60 anchors
  - phase: 261222-vo7
    provides: the Medium edge-thickness ridge (reliefEdge 0..100, ridgeBasePress(p, reliefEdge) with RIDGE_BASE_SPLIT 0.25, ridgePress(uEdgePress) p² with RIDGE_PRESS_POW 2, RIDGE_GAIN 128.0) and the Paint tab Relief group
provides:
  - reliefPressure canonical 0..100 (default 50) end-to-end — params.ts (interface, DEFAULT_CANONICAL_PARAMS 50, toEngineParams clamp01(num/100)), Engine Params + DEFAULT_PARAMS 0.5, MediumParamKey + watercolor derived 50 + acrylic 50, the 8 Medium surface presets + Pen 1B at 50, app aquarelleRecordState (interface, AQUARELLE_GLOBAL_KEYS, DEFAULT_AQUARELLE_PARAMS 50, both bag-apply sites)
  - thicknessGain(t, r) + RELIEF_PRESSURE_DEFAULT = 0.5 in toothGate.ts: t <= 0.5 -> 2t*r; t >= 0.5 -> r + (2t - 1)(1 - r); anchors 0 -> 0, 25 -> 0.5 R, 50 -> R bit-for-bit, 75 -> 0.5 + 0.5 R, 100 -> 1; non-finite t -> r
  - Engine basePress / reliefPress / ridgeAmount at the brush branch and reliefPress at the smoothRelief dig branch (solid R = 1); widened positive deposit gate reliefAmount > 0 || (bristle && ridgeAmount > 0)
  - uRidgeAmount uniform carrying the pre-gain ridgeAmount into edgeTerm (bristleReliefFS + bristleReliefUnifiedSource, surface permutations inherit), bound at the direct unified site + bristleReliefPass (trailing ridgeAmount = 0), 0 at bristleReliefErode — the ridge is exempt from the pressure gain
  - SOLID_HEIGHT gather burial ramp through the surface-only uReliefPressure (declared once in SOLID_GATHER_UNIFORMS after uSolidBurialThick, bound unconditionally in bindGather from clamp(this.params.reliefPressure, 0, 1), interiorMask outside the gain; neutral/extended gathers byte-identical)
  - Paint tab Relief group row 'Pressure thickness' (key reliefPressure, paint BRISTLE_MEDIA) after Edge thickness before lift; play-script record/replay via AQUARELLE_GLOBAL_KEYS (29 keys) + snapshot pin (50 -> 75) + legacy bag -> engine 0.5
  - new pressureThickness.test.ts (18 tests) + updated pins across 17 package/app test files (never loosened); 7 skill docs updated (decal-relief, solid-bristle, emboss-light, studio-paint)
affects: [efx-paint-solid-bristle, efx-paint-decal-relief, efx-paint-emboss-light, efx-studio-paint, paint-tab-relief-group, play-script-params]

# Actuals (#2632) — pairs with the plan's estimate (tokens 45000 / raw_tokens 90000 / tasks 2 / confidence low)
actuals:
  tokens: 62562
  tasks: 2
  commits: 4
plan_head_before: da87965639d0a17d43857764e0ee98a3a9868c98
plan_head_after: f5d34889532c48a3e6f55f17fc6563839860b64c
commits: 4

tech-stack:
  added: []
  patterns:
    - "ONE exported gain helper thicknessGain(t, r) + RELIEF_PRESSURE_DEFAULT in toothGate.ts wrapped around the ONE deposit pressure authority (reliefTaper / ridgeBasePress) at both Engine reliefAmount sites and mirrored inline in SOLID_HEIGHT (buryPress / buryGain / buryFromPress) — the GLSL twin uses the same <= 0.5 branch and product order so 0.5 is bit-exact"
    - "Pre-gain vs gained deposit amount split: reliefAmount is the gained uAmount; ridgeAmount (pre-gain) rides its own uRidgeAmount uniform so ridgePress stays the only exempt pressure curve; the positive gate widens to (bristle && ridgeAmount > 0)"
    - "Surface-only uniform: uReliefPressure declared once in SOLID_GATHER_UNIFORMS and bound unconditionally in bindGather (missing location null on neutral / extended gathers — the file's established pattern), no new Engine param field"
    - "TDD per task: pins first (RED), then the minimal law change (GREEN); exact literals pinned in source + numeric tables (grid bit-exact toBe at 0.5 and 1)"

key-files:
  created:
    - packages/efx-watercolor/src/playground/pressureThickness.test.ts
    - .planning/quick/261225-gdd-feature-a-new-medium-parameter-that-owns/261225-gdd-SUMMARY.md
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/params.test.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/src/playground/mediums.test.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/edgeRidge.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
    - app/src/components/physic-paint/view/mediumSelection.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
    - app/src/stores/aquarelleBrushResponses.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-studio-paint/SKILL.md
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md

key-decisions:
  - "thicknessGain(t, r) in toothGate.ts is the ONE gain curve; t = clamp01(canonical / 100), r = the effective base press (reliefTaper(pr), or ridgeBasePress(pr, reliefEdge) for a bristle response); anchors 0 -> 0, 25 -> 0.5 R, 50 -> R bit-for-bit, 75 -> 0.5 + 0.5 R, 100 -> 1; non-finite t falls back to r; RELIEF_PRESSURE_DEFAULT 0.5"
  - "Engine wrap: basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr); reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress) (brush branch) and thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr)) (dig branch); solid responses read R = 1 (0 -> 0, 25 -> 0.5, 50 -> 1, 75 -> 1, 100 -> 1); reliefTaper stays the ONE deposit pressure authority"
  - "Ridge exemption: uRidgeAmount carries ridgeAmount (the pre-gain deposit) and replaces uAmount inside edgeTerm in bristleReliefFS + bristleReliefUnifiedSource (surface permutations inherit); bound to ridgeAmount at the direct unified site and bristleReliefPass (new trailing ridgeAmount = 0), 0 at bristleReliefErode; gate widened to reliefAmount > 0 || (bristle && ridgeAmount > 0) so the ridge still draws at reliefPressure 0; at 0.5 ridgeAmount === reliefAmount bit-for-bit"
  - "SOLID_HEIGHT gather burial ramp rides the same gain: buryPress = smoothstep(0.25, 0.60, uPressure); buryGain = clamp(uReliefPressure, 0.0, 1.0); buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask (interiorMask OUTSIDE the gain); uReliefPressure declared once in SOLID_GATHER_UNIFORMS (surface gather only) and bound unconditionally in bindGather from clamp(this.params.reliefPressure, 0, 1); neutral/extended gathers byte-identical"
  - "Canonical reliefPressure 0..100, default 50 everywhere (params default 50 / toEngineParams clamp01(num/100) / Engine DEFAULT_PARAMS 0.5 / 8 surface presets + Pen 1B 50 / app DEFAULT_AQUARELLE_PARAMS 50); old bags without the key resolve to neutral 50; default-50 identity proven by bit-exact toBe pins (thicknessGain(0.5, r) === r, thicknessGain(1, r) === 1) so the committed probe digests stand (no probe edit, no new row)"
  - "Paint tab Relief group row: label exactly 'Pressure thickness' (mixed case), key reliefPressure, group 'relief', paint BRISTLE_MEDIA, after reliefEdge and before lift; Render tab and top bar negative pins grow a reliefPressure twin; play-script record/replay via AQUARELLE_GLOBAL_KEYS (length 29) + snapshot pin 50 -> 75 + legacy mapping 0.5"

patterns-established:
  - "A pressure gain law lives as ONE exported TS helper (thicknessGain) + an exact GLSL inline twin in SOLID_HEIGHT sharing the <= 0.5 branch and product order — the 0.5 identity is bit-exact on both sides (2.0 * 0.5 = 1.0 exactly)"
  - "A surface-only uniform (uReliefPressure) is declared once in SOLID_GATHER_UNIFORMS and bound unconditionally in bindGather (missing location is null on neutral/extended gathers) — no new Engine param field, neutral/extended gather bytes unchanged"
  - "An exempt pressure curve rides a pre-gain amount uniform (uRidgeAmount) alongside the gained uAmount, with the positive deposit gate widened so the exempt curve still draws when the gained amount is zero"
  - "Pins updated to the exact new source literals (RED first), never loosened; numeric anchors pinned with toBe over dense grids"

requirements-completed: [gdd-01, gdd-02, gdd-03, gdd-04, gdd-05, gdd-06]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Canonical reliefPressure 0..100 (default 50) rides the reliefEdge plumbing: params.ts interface + DEFAULT_CANONICAL_PARAMS 50 + toEngineParams clamp01(num(...)/100), Engine Params + DEFAULT_PARAMS 0.5, MediumParamKey + watercolor derived 50 + acrylic 50, the 8 Medium surface presets and Pen 1B at 50, app aquarelleRecordState (interface, AQUARELLE_GLOBAL_KEYS, DEFAULT_AQUARELLE_PARAMS 50, both bag-apply sites); old bags without the key resolve to neutral 50"
    requirement: gdd-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/pressureThickness.test.ts#canonical reliefPressure plumbing (261225-gdd); packages/efx-watercolor/src/playground/params.test.ts; mediums.test.ts; brushes.test.ts"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/mediumSelection.test.ts; aquarelleBrushDefaults.test.ts; brushGroupMedium.test.ts; aquarelleToolFamily.test.ts; app/src/stores/aquarelleBrushResponses.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "thicknessGain(t, r) in toothGate.ts owns the law (anchors 0 -> 0, 25 -> 0.5 R, 50 -> R bit-for-bit, 75 -> 0.5 + 0.5 R, 100 -> 1; non-finite t -> r); both Engine reliefAmount sites (brush + smoothRelief dig) wrap the effective base press, solid R = 1; the SOLID_HEIGHT gather burial ramp rides the same gain through the surface-only uReliefPressure (declared once in SOLID_GATHER_UNIFORMS after uSolidBurialThick, bound unconditionally in bindGather from clamp(this.params.reliefPressure, 0, 1), interiorMask outside the gain, neutral/extended gathers byte-identical)"
    requirement: gdd-02
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts#pressure thickness gain (261225-gdd) — 8 tests (anchors, bit-exact default 0.5 grid, clamps, monotone, solid row, reliefTaper/ridgeBasePress composition, gather-ramp mirror)"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/pressureThickness.test.ts#Engine: reliefPressure, thicknessGain at both reliefAmount sites, ridge exempt (261225-gdd); #SOLID_HEIGHT gather burial ramp rides the thicknessGain twin (261225-gdd); packages/efx-watercolor/src/playground/solidMarker.test.ts (gained SOLID_GATHER_HEIGHT snippet, tokens, declaration-once loop incl. uReliefPressure, neutral/extended negatives, regex, bind pin)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Ridge exemption: uRidgeAmount carries the pre-gain ridgeAmount and replaces uAmount inside edgeTerm in bristleReliefFS + bristleReliefUnifiedSource (surface permutations inherit); bound at the direct unified site + bristleReliefPass (trailing ridgeAmount = 0), 0 at bristleReliefErode; the positive deposit gate reliefAmount > 0 || (bristle && ridgeAmount > 0) keeps the ridge drawn at reliefPressure 0; at 0.5 ridgeAmount === reliefAmount bit-for-bit"
    requirement: gdd-03
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/pressureThickness.test.ts#uRidgeAmount: the ridge is exempt from the pressure gain (261225-gdd) — 5 tests; #the positive deposit gate draws the ridge at reliefPressure 0; #uRidgeAmount is bound to ridgeAmount at the direct unified site and bristleReliefPass, and to 0 at bristleReliefErode"
        status: pass
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/edgeRidge.test.ts (edgeTerm uRidgeAmount literals ×3, binds, call/signature literals, gate delimiter); relief.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Settlements: row label exactly 'Pressure thickness', group 'relief', paint BRISTLE_MEDIA, placed after reliefEdge and before lift; every pressure gate sharing the reliefTaper 0.25 / 0.60 anchors follows the same gain (the SOLID_HEIGHT gather burial ramp is the only other one); ridgePress(uEdgePress) is the ONLY exempt pressure curve"
    requirement: gdd-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts#puts Pressure thickness in the Relief group after Edge thickness (acrylic paint only); #reproduces the gated row counts: P-A 15, P-W 7, W 6, L 1; #holds exactly the twenty-four Matrix 2 rows in order"
        status: pass
      - kind: unit
        ref: "app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts (rendered acrylic row list + reset literals); physicsPaintRightPanelPaperSingleHome.test.ts + PhysicsPaintTopBar.test.ts negative reliefPressure twins"
        status: pass
    human_judgment: false
  - id: D5
    description: "Play script: reliefPressure is in AQUARELLE_GLOBAL_KEYS (snapshotAquarelleRecord records it; updateAquarelleStrokesInScript / land / reset loop the list); aquarelleEventsFromScript replays stored.params verbatim; an old bag without the key maps to engine 0.5; snapshot pins 50 fresh and 75 after setAquarelleParam"
    requirement: gdd-05
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/mediumSelection.test.ts (toHaveLength 29, sorted key list, snapshot 50 -> 75, legacy mapping toEngineParams(legacy).reliefPressure 0.5); aquarelleRecordState.sessionMemory.test.ts (skip-list + 50 expectation)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Gates green (package build/check/vitest, app tsc/vitest — pre-existing unrelated failures named), new pressureThickness.test.ts + updated pins (never loosened), 7 skill docs updated, SUMMARY records the settlements, law constants and the 11 UAT rows PENDING"
    requirement: gdd-06
    verification:
      - kind: unit
        ref: "package vitest 73 files / 1823 passed | 8 skipped; app tsc exit 0; app vitest 3 failed files (pre-existing unrelated) / 523 passed | 2 skipped; targeted 10 app suites 296 tests pass; package build + check pass"
        status: pass
    human_judgment: false
  - id: D7
    description: "Live UAT — eleven rows recorded PENDING (pressure thickness 0 / 50 / 100 looks, grain burial vs contact pressure, ridge unchanged at 0 / 50 / 100, light vs hard sweep at 75 and 100, live = committed, Play Script bake replay + old-project fallback 50, Undo)"
    requirement: gdd-06
    verification: []
    human_judgment: true
    rationale: "The thickness response, grain burial and live/committed parity on the real canvas are artist live-UAT judgments — automation cannot sign off the live look. All eleven rows APPROVED (artist) 2026-12-25."

# Metrics
duration: 18min
completed: 2026-12-25
status: complete
uat: approved
uat_approved: 2026-12-25
---

# Quick 261225-gdd Plan 01: Medium pressure-thickness parameter — Summary

**A new canonical Medium parameter `reliefPressure` (0..100, default 50) owns how pen pressure adds paint thickness: `thicknessGain(t, r)` in `toothGate.ts` wraps the ONE deposit pressure authority at both Engine `reliefAmount` sites (0 = no thickness whatever the pressure, 50 = today's look bit-for-bit, 100 = max thickness whatever the pressure), the SOLID_HEIGHT gather burial ramp rides the same gain through the surface-only `uReliefPressure`, the edge-thickness ridge is exempt via `uRidgeAmount` (still drawn at 0 through the widened positive gate), the Paint tab Relief group shows the 'Pressure thickness' row after Edge thickness, play-script record/replay covers the key, all gates are green and the eleven live UAT rows ALL APPROVED (artist) 2026-12-25.**

## Performance

- **Duration:** 18 min
- **Started:** 2026-12-25T11:06:43Z (plan-revise head `da8796563`)
- **Completed:** 2026-12-25T11:24:33Z
- **Tasks:** 2
- **Files modified:** 33 (32 committed across 4 task commits + this SUMMARY)

## Accomplishments

- `thicknessGain(t, r)` + `RELIEF_PRESSURE_DEFAULT = 0.5` added to `toothGate.ts`: `t = clamp01(canonical/100)`, `t <= 0.5 -> 2t*r`, `t >= 0.5 -> r + (2t - 1)(1 - r)`; anchors 0 -> 0, 25 -> 0.5 R, 50 -> R bit-for-bit, 75 -> 0.5 + 0.5 R, 100 -> exactly 1; non-finite t falls back to r.
- Both Engine `reliefAmount` sites wrap the effective base press: brush branch `basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)` then `reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)` with a separate pre-gain `ridgeAmount`; dig branch `reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))`. `reliefTaper` stays the ONE deposit pressure authority.
- Ridge exemption: `uRidgeAmount` replaces `uAmount` inside `edgeTerm` in `bristleReliefFS` + `bristleReliefUnifiedSource` (surface permutations inherit), bound to `ridgeAmount` at the direct unified site and `bristleReliefPass` (new trailing `ridgeAmount = 0`), and to 0 in `bristleReliefErode`; the positive deposit gate becomes `reliefAmount > 0 || (bristle && ridgeAmount > 0)` so the ridge still draws at `reliefPressure` 0.
- `SOLID_HEIGHT` gather burial ramp rides the same gain: `buryPress = smoothstep(0.25, 0.60, uPressure)`, `buryGain = clamp(uReliefPressure, 0.0, 1.0)`, `buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask` — `interiorMask` outside the gain; `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS` (surface gather only, after `uSolidBurialThick`) and bound unconditionally in `bindGather` from `clamp(this.params.reliefPressure, 0, 1)`; neutral/extended gathers stay byte-identical.
- `reliefPressure` 0..100 (default 50) plumbed through `params.ts`, `mediums.ts`, `brushes.ts` (8 surface presets + Pen 1B at 50, 9 occurrences) and `Engine.ts` (0.5) — old bags without the key resolve to neutral 50 and default 50 reproduces today's look bit-for-bit.
- App: `aquarelleRecordState.ts` gains the key at its five sites (interface, `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS` 50, both bag-apply sites); `aquarelleParamVisibility.ts` adds the `reliefPressure` row, label exactly `Pressure thickness`, group `relief`, paint `BRISTLE_MEDIA`, after Edge thickness and before lift; play-script snapshot pin (50 fresh, 75 after set) + legacy bag -> engine 0.5.
- New `pressureThickness.test.ts` (18 tests) + numeric pins in `toothGate.test.ts` (8 tests) + updated pins in `solidMarker`, `edgeRidge`, `relief`, `params`, `mediums`, `brushes` and 10 app test files; 7 skill docs updated with the gained burial ramp, the ridge exemption and the 'Pressure thickness' row.
- Gates: package build + check + vitest green; app tsc green; app vitest green except 3 pre-existing unrelated failing files (named below).

## Settlements (locked by the plan)

1. **Row label and seat:** label exactly `Pressure thickness` (mixed case); key `reliefPressure`; row in `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` `AQUARELLE_PARAM_ROWS`, group `relief` (Paint tab Relief group beside Emboss and Edge thickness), placed after the `reliefEdge` row and before `lift`; `paint: BRISTLE_MEDIA` (acrylic only); no min/max/hidden/invert. The globals home is the tool-pane Paint tab (`PhysicsPaintRightPanel.tsx` effectiveToolTab === 'paint' -> `AquarelleGlobalsPanel` -> `visibleAquarelleParamGroups`); the top-pane Brush catalog tab and `RightPanelLightTab.tsx` are not edited (negative pins).
2. **Pressure gates:** every pressure gate sharing the `reliefTaper` 0.25 / 0.60 anchors follows the same `thicknessGain` — the `SOLID_HEIGHT` gather burial ramp is the only other one (`buryFromPress = thicknessGain(uReliefPressure, smoothstep(0.25, 0.60, uPressure)) * interiorMask`, `interiorMask` OUTSIDE the gain; gain 0 -> 0 burial whatever the contact pressure, 0.5 -> bit-identical to today, 1 -> `interiorMask` whatever the pressure). `uReliefPressure` is declared once in `SOLID_GATHER_UNIFORMS` (surface gather only — neutral/extended gathers stay byte-identical, no new uniform, no new tokens) and bound unconditionally in `bindGather` from `clamp(this.params.reliefPressure, 0, 1)` (no new Engine param field). The edge-thickness ridge's `ridgePress(uEdgePress)` is the ONLY exempt pressure curve (pressure-driven at any value through the `uRidgeAmount` split). `reliefTaper` remains the ONE pressure authority for the deposit thickness.
3. **Solid R = 1 treatment:** solid responses (`solidFilm` brush + `solidDig` dig) wrap `1`: 0 -> 0, 25 -> 0.5, 50 -> 1, 75 -> 1, 100 -> 1.

## Law constants

- `RELIEF_PRESSURE_DEFAULT` = 0.5 (canonical 50).
- `thicknessGain(t, r)`: t = clamp01(canonical / 100); r = effective base press; `t <= 0.5 -> 2 * t * r`; `t >= 0.5 -> r + (2 * t - 1) * (1 - r)`; non-finite t -> r.
- Anchors: 0 -> 0 (all r); 0.25 -> 0.5 r; 0.5 -> r bit-exact over the dense grid (0..200000, i/200000, plus 0.28, 0.6, 1); 0.75 -> 0.5 + 0.5 r (equals r + 0.5 (1 - r)); 1 -> exactly 1 over the same grid; t = 1.5 clamps to 1, t = -0.5 clamps to 0; NaN / +-Infinity -> r.
- Solid row (r = 1): 0 -> 0, 0.25 -> 0.5, 0.5 -> 1, 0.75 -> 1, 1 -> 1.
- Engine: `basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`; `reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)`; `ridgeAmount = solidFilm ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN : P.emboss * amount * RELIEF_GAIN * basePress`; `reliefAmount` = same shape with `reliefPress`; dig `reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))`.
- GLSL twin: `buryPress = smoothstep(0.25, 0.60, uPressure)`; `buryGain = clamp(uReliefPressure, 0.0, 1.0)`; `buryFromPress = (buryGain <= 0.5 ? 2.0 * buryGain * buryPress : buryPress + (2.0 * buryGain - 1.0) * (1.0 - buryPress)) * interiorMask`. At 0.5: `2.0 * 0.5 = 1.0` exactly so `buryFromPress === buryPress * interiorMask` bit-for-bit.
- Default-50 identity: `thicknessGain(0.5, r) === r` (toBe over the grid), `thicknessGain(1, r) === 1` (toBe over the grid), `reliefPress === basePress`, `ridgeAmount === reliefAmount` at 0.5; `DEFAULT_PARAMS.reliefPressure 0.5`, `DEFAULT_CANONICAL_PARAMS.reliefPressure 50`, presets 50 — committed probe digests stay byte-identical (no probe edit, no new row).
- Edges: `params.ts` maps `clamp01(num(p.reliefPressure, d.reliefPressure) / 100)` — 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0, NaN / -Infinity -> 0.5.

## What changed (per file)

- `packages/efx-watercolor/src/playground/toothGate.ts` — appended `RELIEF_PRESSURE_DEFAULT = 0.5` and `export function thicknessGain(t, r)` after `reliefDilute`: `if (!Number.isFinite(t)) return r; const q = clamp01(t); return q <= 0.5 ? 2 * q * r : r + (2 * q - 1) * (1 - r);` with the doc comment naming both wrappers (the deposit `reliefPress` and the gather burial ramp).
- `packages/efx-watercolor/src/playground/shaders.ts` — `bristleReliefFS` and `bristleReliefUnifiedSource`: new `uniform float uRidgeAmount;` beside the uniforms and `edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;` (`o0` / `oRelief` lines unchanged); `SOLID_GATHER_UNIFORMS` declares `uniform float uReliefPressure;` once after `uSolidBurialThick`; `SOLID_HEIGHT` replaces the single `buryFromPress` line with the three-line GLSL twin (`buryPress` / `buryGain` / `buryFromPress`); `bury = max(buryFromFilm, buryFromPress);` and every other SOLID_HEIGHT line untouched.
- `packages/efx-watercolor/src/playground/Engine.ts` — import adds `thicknessGain`; `Params` gains `reliefPressure: number;` and `DEFAULT_PARAMS` appends `reliefPressure: 0.5,` after `reliefEdge: 0,`; brush branch `basePress` / `reliefPress` / `ridgeAmount` / `reliefAmount`; dig branch `reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))`; gate `} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {`; `gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);` at the direct unified site and in `bristleReliefPass`; `bristleReliefPass` trailing param `ridgeAmount = 0` + call appends `, ridgeAmount`; `bristleReliefErode` binds `uRidgeAmount` 0; `bindGather` binds `gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1));` unconditionally right after `uSolidBurialThick`.
- `packages/efx-watercolor/src/playground/params.ts` — interface key `reliefPressure` after `reliefEdge` with doc comment; `DEFAULT_CANONICAL_PARAMS reliefPressure: 50,`; `toEngineParams reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100),`.
- `packages/efx-watercolor/src/playground/mediums.ts` — `MediumParamKey` gains `'reliefPressure'`; `WATERCOLOR_PARAMS` derives `DEFAULT_CANONICAL_PARAMS.reliefPressure`; acrylic record states `reliefPressure: 50`.
- `packages/efx-watercolor/src/playground/brushes.ts` — `BrushDefaults` gains `reliefPressure?: number;`; the 8 surface presets and Pen 1B each carry `reliefPressure: 50` (9 occurrences).
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `reliefPressure` at the five reliefEdge-twin sites: interface + JSDoc, `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS` 50, both bag-apply sites (`if (bag.reliefPressure !== undefined) ...`).
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — row `{ key: 'reliefPressure', label: 'Pressure thickness', group: 'relief', paint: BRISTLE_MEDIA }` inserted after the `reliefEdge` block and before `lift`; module doc comment updated to twenty-four rows.
- Skill docs (7 files) — see "Skill docs" below.

## Pins added / rewritten (per test file)

### packages/efx-watercolor/src/playground/pressureThickness.test.ts (NEW — 18 tests)
- `'uRidgeAmount: the ridge is exempt from the pressure gain (261225-gdd)'` (5): `bristleReliefFS` declares `uRidgeAmount` once + edgeTerm reads it (uAmount keeps coverage a); `bristleReliefUnifiedSource` declares it + edgeTerm reads it (oRelief keeps uAmount * a); surface permutations inherit; `reliefFS` (plain) carries no ridge uniform/edge term; the two relief mains are the only declarations and edgeTerm literals in the shader source.
- `'SOLID_HEIGHT gather burial ramp rides the thicknessGain twin (261225-gdd)'` (3): `SOLID_GATHER_UNIFORMS` declares `uReliefPressure` once on the surface gather after `uSolidBurialThick`; `SOLID_HEIGHT` computes buryPress / buryGain / buryFromPress with interiorMask outside the gain; neutral and extended gathers byte-identical (no `uReliefPressure`, no `buryGain` / `buryPress`).
- `'Engine: reliefPressure, thicknessGain at both reliefAmount sites, ridge exempt (261225-gdd)'` (7): Params + DEFAULT_PARAMS + import; brush branch literals; dig branch literal; `P.reliefPressure` ×2, `this.params.reliefPressure` ×1, `thicknessGain(` ×2; positive gate literal; `uRidgeAmount` binds (direct unified ridgeAmount, bristleReliefPass ridgeAmount, erode 0); `bindGather` uReliefPressure bind right after uSolidBurialThick.
- `'canonical reliefPressure plumbing (261225-gdd)'` (3): params default 50 / 0..100 -> 0..1 map line / value table; mediums key + watercolor derives 50 + acrylic states 50; brushes interface + 9 × `reliefPressure: 50`.

### packages/efx-watercolor/src/playground/toothGate.test.ts (8 new tests)
- `'pressure thickness gain (261225-gdd)'`: RELIEF_PRESSURE_DEFAULT 0.5; anchors 0 -> 0, 0.25 -> 0.5 r, 0.5 -> r bit-exact, 0.75 -> 0.5 + 0.5 r, 1 -> 1; default 0.5 algebraic identity over the dense grid + 1 exactly 1; clamps + non-finite fallback; monotone non-decreasing; solid row r = 1 (0 -> 0, 0.25 -> 0.5, 0.5 -> 1, 0.75 -> 1, 1 -> 1); composition with reliefTaper / ridgeBasePress bit-exact at 0.5; gather-ramp mirror (smoothstep(0.25, 0.60, p) through the same gain).

### packages/efx-watercolor/src/playground/solidMarker.test.ts
- `SOLID_GATHER_HEIGHT` constant mirrors the three new lines; burial token list swaps the old single line for `buryPress` / `buryGain` / `buryFromPress`; declaration-once loop adds `'uReliefPressure'` (five surface uniforms); neutral/extended negative loop adds `uReliefPressure` + `buryGain`; anchor test retitled + gained regex (0.65 / 0.95 not-match lines kept); bind pin `gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1));`.

### packages/efx-watercolor/src/playground/edgeRidge.test.ts
- edgeTerm literals ×3 → `uRidgeAmount`; import literal adds `thicknessGain`; signature literal adds `ridgeAmount = 0`; brush literal split into `basePress` + `reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)`; dig press → `thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))`; call adds `, ridgeAmount`; gate slice delimiter → the widened gate literal.

### packages/efx-watercolor/src/playground/relief.test.ts
- dig / brush press literals, call literals, import literals, gate literal indexOf, dig arithmetic mirror stays valid at default 0.5 (thicknessGain(0.5, reliefTaper(p)) === reliefTaper(p)); counts (2 × reliefAmount literal) hold.

### packages/efx-watercolor/src/playground/params.test.ts
- exact `toEqual` literal adds `reliefPressure: 0.5` after `reliefEdge: 0`; reliefPressure value table (0 -> 0, 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0, missing / NaN / -Infinity -> 0.5); defaults pins (`DEFAULT_CANONICAL_PARAMS.reliefPressure 50`, `DEFAULT_PARAMS.reliefPressure 0.5`).

### packages/efx-watercolor/src/playground/mediums.test.ts
- MEDIUM_KEYS adds `'reliefPressure'` after `'reliefEdge'` ("twenty-two" → "twenty-three"); watercolor + acrylic record literals add `reliefPressure: 50`; watercolor-derives pin.

### packages/efx-watercolor/src/playground/brushes.test.ts
- `DefaultsBag` interface + `reliefPressure?: number`; 8 surface preset expected bags + pen bag add `reliefPressure: 50`; pen key list adds `'reliefPressure'` ("twenty landing keys" → "twenty-one landing keys").

### app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
- P_A gains `|reliefPressure`; counts P-A 15, P-W 7, W 6, L 1; row table twenty-four rows; both Relief group strings `'emboss|reliefEdge|reliefPressure'`; new row test (label 'Pressure thickness', group 'relief', paint ['acrylic'], min/max/hidden/invert undefined, every paint tool, hidden for watercolor / water / lift).

### app/src/components/physic-paint/view/mediumSelection.test.ts
- global-key block + DEFAULT 50 + aquarelleParams 50; `toHaveLength(28)` → 29; sorted key list adds `'reliefPressure'`; snapshot fresh 50 and setAquarelleParam('reliefPressure', 75) → snapped 75; legacy mapping `toEngineParams(legacy).reliefPressure` 0.5.

### other app test files
- `aquarelleBrushDefaults.test.ts` — interface + 8 bags + expectations reliefPressure 50.
- `brushGroupMedium.test.ts` — MEDIUM_KEYS + ACRYLIC_BAG(_KEYS) + PEN_BAG(_KEYS) add `'reliefPressure'` / `reliefPressure: 50` (twenty-three keys).
- `aquarelleToolFamily.test.ts` — ACRYLIC_BAG_KEYS + expectBrushBagApplied 50.
- `app/src/stores/aquarelleBrushResponses.test.ts` — ACRYLIC_SAVE_KEYS adds `'reliefPressure'`.
- `AquarelleGlobalsPanel.test.ts` — RESET_EXPECTED + ACRYLIC_RESET_EXPECTED add `reliefPressure: 50` after `reliefEdge: 0`; reset set/expects in both contexts; rendered acrylic row list.
- `aquarelleRecordState.sessionMemory.test.ts` — skip-list + `expect(result.params.reliefPressure).toBe(50)`.
- `physicsPaintRightPanelPaperSingleHome.test.ts` + `PhysicsPaintTopBar.test.ts` — negative pins (Render tab / top bar do not own `reliefPressure`).

## Stayed untouched

- `probe.ts` and `harness.test.ts` (no probe edit, no new probe row — the default-50 identity keeps the committed digests byte-identical); `solidMotif.test.ts`.
- `reliefTaper` / `ridgeBasePress` / `ridgePress` formulas, `RIDGE_GAIN`, the `0.65 / 0.95` old ramp absence, `buryFromFilm`, the `uBurialOn` gate, `edgeMask` / `interiorMask` / `paperH` / the height mix.
- `RightPanelBrushTab` / `WatercolorBrushLibrary` / `RightPanelLightTab.tsx` (the Render tab keeps Replace alone); `physicsPaintRotoPlayScriptController.ts` (replays stored.params verbatim).
- `reliefFS` (plain), stroke layer relief, `drawRelief`, `brushRelief`, `reliefDig`, `reliefErode`, coverPass, water programs; `gl.ts` uniform registration (auto-populated).
- No new dependencies; no `package.json` / lockfile changes. SUMMARY / PLAN / STATE / ROADMAP are left to the orchestrator (docs commit, Step 8).

## Gates (full, from the repo checkout root)

| Gate | Command | Result |
| --- | --- | --- |
| package build | `pnpm --dir packages/efx-watercolor run build` | PASS — tsup ESM + DTS |
| package check | `pnpm --dir packages/efx-watercolor run check` | PASS — tsc --noEmit clean |
| package vitest | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 73 files, 1823 passed \| 8 skipped (1831), 4.17 s |
| app tsc | `pnpm --dir app run typecheck` | PASS — tsc --noEmit clean |
| app vitest | `pnpm --dir app exec vitest run` | PASS baseline — 3 failed files / 523 passed / 2 skipped (528), 10 failed / 11298 passed / 1 skipped / 96 todo (11405) — the 3 are pre-existing unrelated: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` ×8 (`scratchCtx.getImageData is not a function`), `src/lib/projectIoFailureDialog.test.ts` ×1 (`autoSave.ts reportLatchedIoFailure` count 1 vs 2), `src/lib/physicPaintBridge.test.ts` ×1 (20 s timeout under full-suite load) |
| targeted app suites | 10 test files (aquarelleParamVisibility, AquarelleGlobalsPanel, mediumSelection, aquarelleBrushDefaults, brushGroupMedium, aquarelleToolFamily, aquarelleRecordState.sessionMemory, physicsPaintRightPanelPaperSingleHome, PhysicsPaintTopBar, aquarelleBrushResponses) | PASS — 10 files / 296 tests |

## Skill docs (7 files)

- `.claude/skills/efx-paint-emboss-light/SKILL.md` — Medium pressure-thickness paragraph (reliefPressure 0..100, thicknessGain, anchors, both reliefAmount sites, burial ramp gain via uReliefPressure, ridge exemption via uRidgeAmount, enlarged gate); stale buryFromPress statements replaced by the gained form; seam row + description keywords.
- `.claude/skills/efx-studio-paint/SKILL.md` — reliefPressure law beside the taper / ridge entries; gained burial form replaces the stale sentence; ridge exemption note; description keywords (reliefPressure / thicknessGain / uReliefPressure).
- `.claude/skills/efx-paint-decal-relief/SKILL.md` — thicknessGain law + 'Pressure thickness' row + burial gain + ridge split; stale buryFromPress spots updated; seams table row 11 / 12 and gates line updated.
- `.claude/skills/efx-paint-decal-relief/references/decal-relief.md` — seam row 11 (thicknessGain + RELIEF_PRESSURE_DEFAULT + Engine wrap + bindGather) and row 12 (uRidgeAmount, basePress / reliefPress / ridgeAmount, widened gate, binds incl. erode 0); RELIEF_TAPER constant row + new RELIEF_PRESSURE_DEFAULT row; deposit-burial paragraph → buryPress / buryGain / buryFromPress + uReliefPressure; new pressure-thickness gain subsection; edgeTerm → uRidgeAmount; tests bullets.
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — burial paragraph gained form + uReliefPressure (declared once in SOLID_GATHER_UNIFORMS, bindGather bind, interiorMask outside); pressure-thickness gain paragraph; ridge heading + edgeTerm → uRidgeAmount; pressure-split paragraph basePress / reliefPress / ridgeAmount + widened gate; bind paragraph.
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — relief-grain/taper bullet expanded (pressureThickness.test.ts, burial twin, thicknessGain numerics, both sites, uRidgeAmount, widened gate); new "Medium pressure-thickness gain (quick 261225-gdd; live UAT rows PENDING)" bullet with the package + app commands and all 11 UAT rows PENDING; ridge bullet uRidgeAmount binds + erode 0.
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — row 7 rewritten (thicknessGain + RELIEF_PRESSURE_DEFAULT, uReliefPressure once in SOLID_GATHER_UNIFORMS, Engine wrap + dig + bindGather, params / mediums / brushes / app rows, pressureThickness.test.ts); row 8 updated (uRidgeAmount, widened gate, binds incl. erode 0/0/0, Pressure thickness row note).

## Task Commits

Each task was committed atomically (TDD tasks: RED then GREEN):

1. **Task 1 (RED): failing pins for the pressure thickness gain + ridge split** - `d1f216cff` (test)
2. **Task 1 (GREEN): pressure→thickness gain + ridge split across teeth, shaders, engine, params, medium and brush records** - `b1af02294` (feat)
3. **Task 2 (RED): failing app pins for the Pressure thickness row, record key, preset bags and play-script snapshot** - `9e2fd22d8` (test)
4. **Task 2 (GREEN): wire reliefPressure through the app and record the pressure-thickness gain in the skill docs** - `f5d348895` (feat)

**Plan metadata:** SUMMARY / PLAN are left to the orchestrator (docs commit, Step 8); the plan-head ledger `.git/gsd-plan-head-before-261225-gdd-01` = `da87965639d0a17d43857764e0ee98a3a9868c98`; measured `git rev-list --count base..HEAD` = 4; realized diff 33 files, 1056 insertions / 201 deletions, 250,250 chars → 62,562 tokens (chars/4).

## Decisions Made

- ONE exported gain helper `thicknessGain(t, r)` + `RELIEF_PRESSURE_DEFAULT` in `toothGate.ts` wrapped around the effective base press at both Engine `reliefAmount` sites (brush + smoothRelief dig) and mirrored inline in `SOLID_HEIGHT` (same `<= 0.5` branch and product order, so 0.5 is bit-exact on both sides).
- The pre-gain `ridgeAmount` rides its own `uRidgeAmount` uniform (direct unified + `bristleReliefPass`, 0 at `bristleReliefErode`) — the ridge is exempt from the gain and still draws at `reliefPressure` 0 through the widened positive gate; `ridgePress` is the only exempt pressure curve.
- `uReliefPressure` is a surface-only uniform declared once in `SOLID_GATHER_UNIFORMS` and bound unconditionally in `bindGather` from `clamp(this.params.reliefPressure, 0, 1)`; `interiorMask` stays outside the gain; neutral/extended gathers stay byte-identical.
- Canonical default 50 = the algebraic identity (`thicknessGain(0.5, r) === r`), so old bags without the key resolve to neutral 50 and the committed probe digests stand with no probe edit.
- Paint tab Relief group row label exactly `Pressure thickness`, after Edge thickness before lift, acrylic only; Render tab and top bar keep negative pins; play-script record/replay via `AQUARELLE_GLOBAL_KEYS` (29 keys).
- Every affected assertion re-derived from the new law; none deleted or loosened; live UAT rows recorded PENDING.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- **Pre-existing unrelated app test failures** (not caused by this quick, same baseline as 261223-pep): `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` ×8 (`scratchCtx.getImageData is not a function`), `src/lib/projectIoFailureDialog.test.ts` ×1 (`autoSave.ts reportLatchedIoFailure` count 1 vs expected 2), `src/lib/physicPaintBridge.test.ts` ×1 (20 s timeout under full-suite load; passes in isolation). Not fixed (scope boundary).
- The app imports `@efxlab/efx-watercolor` from its built `dist/`, so `pnpm --dir packages/efx-watercolor run build` ran first in the gate order (as the plan orders it) before the app typecheck / vitest could see the new package source.
- Task 1 is `type="tracer"`: its automated `<verify>` was re-run after the GREEN commit and passed (package check + the 9 targeted package files); with auto mode off and `HUMAN_VERIFY_MODE=end-of-phase` the run continued to Task 2 without a checkpoint (#3299).
- The plan-head ledger for this plan was created at session start with the pre-plan HEAD (`da8796563`), before any task commit.

## Live UAT — ELEVEN rows APPROVED (artist live UAT 2026-12-25)

| # | Row | Status |
| --- | --- | --- |
| 1 | Pressure thickness 0 = flat thickness whatever the pressure, the edge-thickness ridge still visible | APPROVED |
| 2 | Pressure thickness 0 = paper grain stays visible at full contact pressure on a surface response with Emboss > 0 and Replace > 0 (the gather burial ramp gain 0) | APPROVED |
| 3 | Pressure thickness 50 = today's look exactly (reference stroke unchanged; the grain burial identical) | APPROVED |
| 4 | Pressure thickness 100 = full thickness at light pressure, and the gather burial ramp buries the paper grain across the stroke interior even at light contact pressure | APPROVED |
| 5 | Pressure thickness 25 and 75 = half / 0.5 + 0.5·ramp intermediates | APPROVED |
| 6 | Edge thickness ridge unchanged at the new slider's 0 / 50 / 100 | APPROVED |
| 7 | Light vs hard pressure sweep at 75 and 100 | APPROVED |
| 8 | Grain burial vs contact pressure at 0 / 50 / 100 (surface response, Emboss > 0, Replace > 0) | APPROVED |
| 9 | Live = committed on a surface stroke, and a layer stroke (Edge blur / Opacity) | APPROVED |
| 10 | Play Script: bake replays the stroke's thickness with the recorded reliefPressure; an old project without the key replays at 50 | APPROVED |
| 11 | Undo | APPROVED |

## Live UAT — artist APPROVED (2026-12-25)

_All 11 rows above: artist APPROVED live in the Studio on 2026-12-25._

- Shipped law accepted as-is: `reliefPressure` 0..100 (default 50), `thicknessGain` wrapping `reliefTaper` / `ridgeBasePress` at both `reliefAmount` sites, the SOLID_HEIGHT burial-ramp twin (`uReliefPressure`), ridge exemption (`uRidgeAmount`), Paint tab 'Pressure thickness' row, play-script record/replay — no retune.
- Top-bar follow-up (same day, commit `adb021ac5`): Edge thickness + Pressure thickness cloned beside Emboss in the Studio top bar through the shared row law (Medium/acrylic only, same keys, 0..100; `physics-paint-topbar-optional-relief` hide tiers 1050 / 890) — artist APPROVED 2026-12-25.
- Dual-band slider (Brush/Max size style) considered for the two thickness knobs and DECLINED by the artist — two plain sliders kept (the additive Brush+Max track does not fit independent 0..100 values).
- Commits: `d1f216cff`, `b1af02294`, `9e2fd22d8`, `f5d348895` (code + skill docs); docs `0101a63f0`; follow-up `adb021ac5`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Automated-ready: all gates green (3 pre-existing unrelated app failing files named above).
- Live UAT: artist APPROVED all 11 rows on 2026-12-25 (see the "Live UAT — artist APPROVED" section); top-bar clone follow-up `adb021ac5` also APPROVED.

---
*Phase: 261225-gdd-feature-a-new-medium-parameter-that-owns*
*Completed: 2026-12-25 (UAT APPROVED — artist)*

## Self-Check: PASSED

- Created files exist: pressureThickness.test.ts, toothGate.ts, shaders.ts, Engine.ts, params.ts, mediums.ts, brushes.ts, aquarelleRecordState.ts, aquarelleParamVisibility.ts, 7 skill docs, SUMMARY.md — all FOUND.
- Commits exist (ancestors of HEAD): d1f216cff, b1af02294, 9e2fd22d8, f5d348895 — all FOUND.
