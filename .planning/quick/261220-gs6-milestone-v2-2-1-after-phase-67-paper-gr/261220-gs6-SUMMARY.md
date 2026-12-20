---
phase: 261220-gs6
plan: 01
subsystem: studio-paint
tags: [efx-watercolor, glsl, shaders, relief, tooth-gate, solid-bristle, solid-tuning, decal-relief, studio-paint, label-rename, vitest]

# Dependency graph
requires: []
provides:
  - "thickness-gated display tooth law: TOOTH_BURIAL_THICKNESS 0.008 + toothVisibility(thickness) = toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS)) in toothGate.ts; ONE TOOTH_GATE_GLSL (toothGate, toothVisibility, TOOTH_BURIAL_THICKNESS, the two decal tooth constants) interpolated ONLY in displaySource via toothHelpers; aboveComposite deleted"
  - "reliefTooth(uv, thickness) = thickness * (1 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thickness) * (paper.g - DECAL_RELIEF_PAPER_HEIGHT_MID)) wrapping the four emboss taps (l, r, b, t) in both emboss arms; centre c stays the raw thickness; reliefTooth(uv, 0) = 0 exactly"
  - "pure deposits: reliefFS o0 = vec4(uAmount * f); decalReliefFS c = max(0.0, uDepth * mask * t.r); decalReliefDeposit(height, depth, mask) = max(0, depth * mask * height); Engine.drawRelief loses the tooth param and uCover/uTooth binds; Engine.depositDecalRelief binds only uHeight/uDepth/uOpacity"
  - "solidSurf tooth term toothVisibility(thickness) (no exp(-h * 400.0), no floor); SOLID_BODY_GRAIN / SolidTuning.bodyGrain / DEFAULT_SOLID_TUNING.bodyGrain / SOLID_TUNING_BANDS.bodyGrain / uSolidBodyGrain / Medium panel Body grain row removed — 13 tuning keys; a bag carrying bodyGrain is rejected fail-closed (clean break)"
  - "Studio Pickup slider reads Blend (PhysicsPaintTopBar label=\"Blend\" + aquarelleParamVisibility label: 'Blend'); stored key pickup, id physics-aquarelle-pickup and uPickupRate untouched"
  - "five paint skill docs updated to the thickness-gated display tooth law + pure deposits"
affects: [studio-paint, emboss-light, decal-relief, solid-bristle, medium-settings]

# Actuals (#2632) — pairs with the plan's estimate (tokens 35000, tasks 3).
# Same estimateTokens scale (chars/4 over the realized diff): 122223 diff bytes / 4.
actuals:
  tokens: 30556
  tasks: 3
  commits: 3
plan_head_before: f985e7e28504ea567dd35b08d2628603b297741a
plan_head_after: 30a234f0b76fb1ab09825a8b8a16a45e95357aee

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "display-only thickness-gated tooth: one GLSL snippet (TOOTH_GATE_GLSL) interpolated only in displaySource via toothHelpers; reliefTooth wraps only the 4 emboss taps, the centre stays raw; relative modulation gives reliefTooth(uv, 0) = 0 exactly"
    - "deposits are pure thickness again (GPU fragment == CPU mirror); the tooth is a display-time modulation of sampled thickness"
    - "calibration + TS twin in toothGate.ts; shaders.ts imports TOOTH_BURIAL_THICKNESS and interpolates it with glslFloat"
    - "removed tuning member rejected fail-closed by the existing parser (key set derives from DEFAULT_SOLID_TUNING) — no migration shim"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/toothGate.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/decalRelief.ts
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/toothGate.test.ts
    - packages/efx-watercolor/src/playground/decalRelief.test.ts
    - packages/efx-watercolor/src/playground/decalReliefEngine.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx
    - app/src/efx-paint/document/efxPaintDocument.ts
    - app/src/efx-paint/document/paintDocumentSolidTuning.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - .claude/skills/efx-paint-decal-relief/SKILL.md
    - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/solid-tuning.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md

key-decisions:
  - "ONE shared law: toothVisibility(thickness) = toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS)), TOOTH_BURIAL_THICKNESS = 0.008 raw relief units (median 0.006397 → ≈0.104, p99 0.008881 → 0); TS twin in toothGate.ts, GLSL in the single TOOTH_GATE_GLSL"
  - "Display-time relative modulation: reliefTooth(uv, thickness) wraps the four emboss taps in both arms; the centre c stays raw → reliefTooth(uv, 0) = 0 exactly (neutral identity holds)"
  - "Deposits pure again: reliefFS o0 = vec4(uAmount * f); decalReliefFS c = max(0.0, uDepth * mask * t.r); decalReliefDeposit CPU mirror = max(0, depth * mask * height); Engine.drawRelief loses the tooth param, uCover and uTooth"
  - "Body grain removed end-to-end (clean break): 13 SolidTuning keys; a legacy solidTuning bag carrying bodyGrain is rejected fail-closed as unknown members (parser derives keys from DEFAULT_SOLID_TUNING; parser file unedited)"
  - "Pickup → Blend is label only: stored key pickup, id physics-aquarelle-pickup and uPickupRate untouched"
  - "Decal ghost preview needed no code change: its CPU field now equals the pure deposit exactly; at decal thickness ≥ 0.008 the shared tooth law is zero"
  - "TOOTH_GATE_GLSL interpolated only in displaySource (toothHelpers before surfaceHelpers); reliefFS/decalReliefFS no longer carry it; no new sampler (16-unit budget 11/15/12/16 unchanged)"

requirements-completed: [gs6-01, gs6-02, gs6-03, gs6-04]

coverage:
  - id: D1
    description: "Thickness-gated display tooth law (one shared toothVisibility) across emboss + Solid surface; deposits pure thickness (reliefFS, decalReliefFS, decalReliefDeposit)"
    requirement: gs6-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/toothGate.test.ts, decalRelief.test.ts, decalReliefEngine.test.ts, relief.test.ts, emboss.test.ts (92 tests passed) + decalNormal.test.ts budget pin 11/15/12/16 + full package suite 1613 passed"
        status: pass
    human_judgment: true
    rationale: "Thin wash shows the paper tooth and thick impasto reads smooth with its own relief only — visual judgment in the Studio (live UAT pending)."
  - id: D2
    description: "Body grain floor removed end-to-end (constant, SolidTuning member, default, band, uniform bind, Medium panel row, parser clean break); 13 tuning keys"
    requirement: gs6-02
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/solidTuning.test.ts (35 passed), solidMarker.test.ts + app paintDocumentSolidTuning.test.ts (13-key shape, bodyGrain fail-closed rejection test), MediumSettingsPanel.test.tsx line (9 rows, Paper depth only)"
        status: pass
    human_judgment: true
    rationale: "Medium Settings Paper terms shows Paper depth only and thick impasto shows no permanent tooth floor — live Studio UAT."
  - id: D3
    description: "Studio Pickup slider label renamed to Blend (top bar + parameter visibility table) — label only; stored key/id/binding unchanged"
    requirement: gs6-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts (label list ['Brush size', 'Blend', 'Opacity', 'Feather noise', 'Emboss']), AquarelleGlobalsPanel.test.ts (Blend in the acrylic list, absent for watercolor), aquarelleParamVisibility.ts label: 'Blend' (141 label tests passed)"
        status: pass
    human_judgment: true
    rationale: "The visible Studio top bar slider reading Blend with unchanged value/persistence is live UAT."
  - id: D4
    description: "Regression pins, dist rebuild, full gate matrix, neutral-identity baseline equality, skill docs refreshed, live UAT rows handed pending"
    requirement: gs6-04
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor run build; vitest run (package 1613 passed | 8 skipped); pnpm --dir app exec tsc --noEmit; pnpm --dir packages/efx-watercolor run check; probe run.mjs --gate neutral-identity + compare.mjs neutral-identity RESULT: PASS (12/12 fields); app suite full: 520 passed, pre-existing failures in untouched files logged to deferred-items.md"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-20
status: complete
---

# Quick 261220-gs6: Paper grain gated by paint thickness (thickness-gated display tooth) + Solid Bristle Body grain removal + Pickup → Blend — Summary

**Paper-tooth visibility is now a display-time function of the paint's own thickness (`toothVisibility`, buried at 0.008 relief units) with pure thickness deposits, the Solid Bristle Body grain floor deleted end-to-end (13 tuning keys, fail-closed clean break), and the Studio Pickup slider relabelled Blend (label only)**

## Performance

- **Duration:** 11min
- **Started:** 2026-12-20T11:28:19Z
- **Completed:** 2026-12-20T11:39:45Z
- **Tasks:** 3
- **Files modified:** 25 tracked (0 created) + `deferred-items.md` + this SUMMARY (left for the orchestrator docs commit)

## Accomplishments

- **Task 1 (tracer, TDD) — thickness-gated paper tooth law, pure deposits:**
  - `packages/efx-watercolor/src/playground/toothGate.ts`: `TOOTH_BURIAL_THICKNESS = 0.008`, `toothVisibility(thickness) = toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))` (non-finite → 0); `aboveComposite` deleted.
  - `packages/efx-watercolor/src/playground/shaders.ts`: the single `TOOTH_GATE_GLSL` now carries `toothGate` + `toothVisibility` + `TOOTH_BURIAL_THICKNESS` (via `glslFloat`) + the two decal tooth calibration constants (`DECAL_RELIEF_TOOTH_WEIGHT` 0.25, `DECAL_RELIEF_PAPER_HEIGHT_MID` 0.5); interpolated ONCE through module-scope `toothHelpers` before `surfaceHelpers` in `displaySource` — `reliefFS` and `decalReliefFS` no longer interpolate it. `reliefTooth(uv, thickness) = thickness * (1 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thickness) * (paper.g - DECAL_RELIEF_PAPER_HEIGHT_MID))` wraps the four emboss taps (l, r, b, t) in both emboss arms; the centre `c` stays the raw thickness read. `reliefFS` writes `o0 = vec4(uAmount * f);`; `decalReliefFS` writes `float c = max(0.0, uDepth * mask * t.r);`; `solidSurf` tooth term is `toothVisibility(thickness)`; the `uSolidBodyGrain` uniform is gone.
  - `packages/efx-watercolor/src/playground/Engine.ts`: `drawRelief` loses its tooth parameter and the `uCover`/`uTooth` binds; `brushRelief` calls it without the trailing 1; `depositDecalRelief` binds only `uHeight`/`uDepth`/`uOpacity`; `drawDisplay` drops the `uSolidBodyGrain` bind.
  - `packages/efx-watercolor/src/playground/decalRelief.ts`: pure CPU mirror `decalReliefDeposit(height, depth, mask) = max(0, depth * mask * height)` and `depositDecalReliefIntoField(field, raster, width, height, depth, opacity)`; display calibration constants stay exported; the `aboveComposite`/`toothGate` import deleted.
  - Tests: `toothGate.test.ts`, `decalRelief.test.ts`, `decalReliefEngine.test.ts`, `relief.test.ts` updated to the new law (targeted gate: 5 files, 92 tests passed; `decalNormal.test.ts` budget pin 11/15/12/16 green; `check` clean).
  - Tracer feedback gate: auto mode inactive, automated-only verify re-run → passed → continued to expansion.
- **Task 2 — Solid Bristle Body grain floor removed end-to-end:**
  - `packages/efx-watercolor/src/playground/bristles.ts`: `SOLID_BODY_GRAIN`, `SolidTuning.bodyGrain`, `DEFAULT_SOLID_TUNING.bodyGrain`, `SOLID_TUNING_BANDS.bodyGrain` removed (14 → 13 keys); `SOLID_PAPER_DEPTH` doc updated to the thickness-gated tooth.
  - `app/src/components/physic-paint/view/MediumSettingsPanel.tsx`: 9 rows; Paper terms = Paper depth only (no Body grain row).
  - `app/src/efx-paint/document/efxPaintDocument.ts`: prose only (fourteen → thirteen rows / members). Parser untouched — the key set derives from `DEFAULT_SOLID_TUNING`, so a `solidTuning` bag carrying `bodyGrain` throws `unknown members` fail-closed.
  - Tests: `solidMarker.test.ts`, `solidTuning.test.ts` (13-key shape/cast/defaults/bands, solidSurf literal, six calibration uniforms), `MediumSettingsPanel.test.tsx` (9 rows), `paintDocumentSolidTuning.test.ts` (13 bands + new fail-closed rejection test naming `bodyGrain`), `physicsPaintRotoPlayScriptApplyBake.test.ts` (fixture without `bodyGrain`).
  - RED→GREEN: `solidTuning.test.ts` failed 5 tests on the 13-key shape before the change; after: 84 package tests (`solidMarker` + `solidTuning`) + `check` + `build` + 68 app tests green; pins `bodyGrain`=1 (the new parser test), `SOLID_BODY_GRAIN`=0, `uSolidBodyGrain`=0, `exp(-h * 400.0)`=0.
- **Task 3 — Pickup → Blend label rename, skill docs, dist rebuild, full gate matrix:**
  - `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx`: `label="Blend"` (id `physics-aquarelle-pickup`, key `pickup` untouched); comments updated.
  - `app/src/components/physic-paint/view/aquarelleParamVisibility.ts`: row `label: 'Blend'` (key `'pickup'` unchanged); comments updated.
  - `PhysicsPaintTopBar.test.ts` + `AquarelleGlobalsPanel.test.ts`: 4 label assertions updated; 141 label tests passed (`AquarelleGlobalsPanel.test.ts`, `PhysicsPaintTopBar.test.ts`, aquarelleParamVisibility tests); `'Pickup'`/`"Pickup"` quoted literals in `app/src` = 0; Blend label literals = 2 (`label="Blend"` + `label: 'Blend'`).
  - Five skill docs refreshed: `.claude/skills/efx-paint-decal-relief/SKILL.md` and `references/decal-relief.md`, `.claude/skills/efx-paint-emboss-light/SKILL.md`, `.claude/skills/efx-paint-solid-bristle/references/solid-tuning.md` and `references/surface-law.md` — pure deposits, `toothVisibility`/`TOOTH_BURIAL_THICKNESS 0.008`, `reliefTooth` wrapping the emboss taps, Body grain removed, SolidTuning 13 values. (`efx-studio-paint/SKILL.md` verified accurate — untouched.)

## Task Commits

Each task was committed atomically:

1. **Task 1: thickness-gated paper tooth law — pure deposits, display toothVisibility** - `8267645f1` (feat)
2. **Task 2: remove the Solid Bristle Body grain floor end-to-end** - `fcb84051b` (fix)
3. **Task 3: rename the Studio Pickup slider to Blend, refresh the paint skill docs** - `30a234f0b` (feat)

**Plan metadata:** not committed by executor — orchestrator handles the docs commit in Step 8

_Note: TDD tasks were committed as RED+GREEN in one feat/fix commit per task after RED was observed locally._

## Files Created/Modified

- `packages/efx-watercolor/src/playground/toothGate.ts` - `TOOTH_BURIAL_THICKNESS` 0.008 + `toothVisibility`; `aboveComposite` deleted
- `packages/efx-watercolor/src/playground/shaders.ts` - `TOOTH_GATE_GLSL` (toothGate + toothVisibility + constants), `toothHelpers`/`reliefTooth`, pure `reliefFS`/`decalReliefFS`, `solidSurf` via `toothVisibility`, `uSolidBodyGrain` removed
- `packages/efx-watercolor/src/playground/Engine.ts` - `drawRelief` tooth param + uCover/uTooth binds removed, `depositDecalRelief` binds uHeight/uDepth/uOpacity only, `drawDisplay` drops `uSolidBodyGrain`
- `packages/efx-watercolor/src/playground/decalRelief.ts` - pure `decalReliefDeposit`/`depositDecalReliefIntoField`
- `packages/efx-watercolor/src/playground/bristles.ts` - `SOLID_BODY_GRAIN` / `bodyGrain` removed (13 keys), `SOLID_PAPER_DEPTH` doc updated
- `packages/efx-watercolor/src/playground/toothGate.test.ts` - thickness-gated law tests
- `packages/efx-watercolor/src/playground/decalRelief.test.ts` - pure deposit mirror tests
- `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts` - engine deposit parity tests
- `packages/efx-watercolor/src/playground/relief.test.ts` - reliefFS pure / `reliefTooth` sites / negative `uTooth` pins
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` - solidSurf literal + six calibration uniforms + token pins
- `packages/efx-watercolor/src/playground/solidTuning.test.ts` - 13-key shape/cast/defaults/bands/uniforms/binds
- `app/src/components/physic-paint/view/MediumSettingsPanel.tsx` - 9 rows; Paper terms: Paper depth only
- `app/src/components/physic-paint/view/MediumSettingsPanel.test.tsx` - 9 rows / bodyGrain removed (collected via the `MediumSettingsPanel.test.tsx.test.ts` launcher)
- `app/src/efx-paint/document/efxPaintDocument.ts` - prose only: fourteen → thirteen
- `app/src/efx-paint/document/paintDocumentSolidTuning.test.ts` - 13 bands + fail-closed `bodyGrain` rejection test
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptApplyBake.test.ts` - fixture drops `bodyGrain`
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` - `label="Blend"` + comments
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` - Blend label list
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` - row `label: 'Blend'` + comments
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` - 4 label assertions updated
- `.claude/skills/efx-paint-decal-relief/SKILL.md` - thickness-gated display tooth law section, pure deposit formula, seams
- `.claude/skills/efx-paint-decal-relief/references/decal-relief.md` - tooth-law row, pure deposit + `reliefTooth` formulas, constants (`TOOTH_BURIAL_THICKNESS`), tests list
- `.claude/skills/efx-paint-emboss-light/SKILL.md` - paper tooth is display-time thickness-gated, pure `reliefFS`
- `.claude/skills/efx-paint-solid-bristle/references/solid-tuning.md` - SolidTuning 13 values, Paper depth only, bodyGrain clean break
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` - `toothVisibility(thickness)`, no deposit gate / body grain floor

## Gate Matrix (Task 3 full matrix, from repo root)

| Command | Result |
| --- | --- |
| `pnpm --dir packages/efx-watercolor run build` | success (ESM + DTS) |
| `pnpm --dir packages/efx-watercolor exec vitest run` | 66 files passed; 1613 passed, 8 skipped (1621) |
| `pnpm --dir app exec vitest run` | 520 files passed, 2 skipped; 11191 passed, 10 failed — 9 deterministic pre-existing failures in 2 untouched files + 1 timing flake (see Issues Encountered / `deferred-items.md`) |
| `pnpm --dir packages/efx-watercolor run check` | pass (tsc --noEmit clean) |
| `pnpm --dir app exec tsc --noEmit` | pass (clean) |
| `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` | exit 0; digests paper `d2bd637a`, transparent `291d4a11`, white `6ba88334`, pigment `13b8af1d` |
| `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | **RESULT: PASS** — all 12 fields equal to the committed baseline |

Count pins measured after Task 3 (base → now):

| Pin | Base | Now |
| --- | --- | --- |
| `aboveComposite` (toothGate.ts + decalRelief.ts + tests) | 27 | **0** |
| `uTooth` in packages/efx-watercolor/src | 12 | **2** — both are the required negative assertions in `relief.test.ts` (lines 363, 453); no live code carries it |
| `uSolidBodyGrain` in packages/efx-watercolor/src | 10 | **0** |
| `SOLID_BODY_GRAIN` in packages/efx-watercolor/src | 8 | **0** |
| `bodyGrain` in packages/efx-watercolor/src + app/src | 21 | **1** — the new fail-closed parser test naming the removed member |
| `exp(-h * 400.0)` in packages/efx-watercolor/src | 5 | **0** |
| `${TOOTH_GATE_GLSL}` / `const TOOTH_GATE_GLSL = ` in shaders.ts | 0 / 0 | **1 / 1** |
| `TOOTH_BURIAL_THICKNESS` in toothGate.ts / shaders.ts | 0 / 0 | present in both (6 occurrences each) |
| `'Pickup'` / `"Pickup"` quoted literals in app/src | 6 | **0** |
| Blend label literals (PhysicsPaintTopBar.tsx `label="Blend"` + aquarelleParamVisibility.ts `label: 'Blend'`) | 0 | **2** |
| `uSolidPaperDepth` in shaders.ts | 2 | 2 (untouched) |
| `float c = texture(uRelief, uv).x;` in shaders.ts | 0 | 0 — the literal is `${reliefAt('uv')}`; the 2 emboss-arm centre lines are unchanged |
| `this.drawRelief(` in Engine.ts | 5 | 5 (unchanged) |
| display sampler counts (decalNormal.test.ts) | 11/15/12/16 | 11/15/12/16 (pinned, green) |

Plan-baseline note: the plan's count table listed approximate HEAD counts (`float c…` HEAD=2, `this.drawRelief(` HEAD=6, `uSolidPaperDepth` HEAD=1, `TOOTH_BURIAL_THICKNESS` EXPECT==2). Re-measured against `git show f985e7e28` they were 0, 5, 2, 0 respectively — measurement artifacts of the table, not code drift; every semantic pin is enforced by assertions and passes.

## Decisions Made

- ONE shared law `toothVisibility(thickness) = toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))`, `TOOTH_BURIAL_THICKNESS = 0.008` raw relief units (measured solid film: median 0.006397 → ≈0.104, p99 0.008881 → 0); TS twin in `toothGate.ts`, GLSL in the single `TOOTH_GATE_GLSL`.
- Display-time relative modulation: `reliefTooth` wraps the four emboss taps in both arms; the centre `c` stays the raw thickness read → `reliefTooth(uv, 0) = 0` exactly (bare paper / Emboss 0 neutral identities hold).
- Deposits pure again: `reliefFS` `o0 = vec4(uAmount * f);`, `decalReliefFS` `c = max(0.0, uDepth * mask * t.r);`, CPU mirror `decalReliefDeposit(height, depth, mask) = max(0, depth * mask * height)`; `Engine.drawRelief`/`depositDecalRelief` drop the tooth/cover binds.
- Body grain removed end-to-end (clean break): 13 `SolidTuning` keys; a legacy `solidTuning` bag carrying `bodyGrain` is rejected fail-closed as unknown members (parser derives keys from `DEFAULT_SOLID_TUNING`; parser file unedited).
- Pickup → Blend is label only: stored key `pickup`, id `physics-aquarelle-pickup`, `uPickupRate` bindings untouched.
- Decal ghost preview needed no code change: its CPU field now equals the pure deposit exactly; at decal thickness ≥ 0.008 the shared tooth law is zero.
- `TOOTH_GATE_GLSL` interpolated only in `displaySource`; no new sampler (16-texture-unit budget 11/15/12/16 unchanged).

## Decal behavior note

The decal relief deposit is now pure Height (`c = max(0, depth · mask · height.r)`) — byte-identical to the CPU mirror and the ghost preview's field. The decal's tooth is the same shared thickness-gated display law: zero at its typical thickness ≥ `TOOTH_BURIAL_THICKNESS` (0.008), so an opaque decal shows no paper tooth, and the relief-shade mode-5 export / ghost preview / AO / normal detail are untouched. Height/Normal/AO, Relief depth, fold and ghost preview remain intact (all Task 1/2/3 and full-suite decal tests green).

## Clean-break note

A document saved by the previous build whose `solidTuning` bag carries `bodyGrain` is rejected fail-closed at parse (`EfxPaintDocument: solidTuning has unknown members (bodyGrain); expected exactly the SolidTuning members.` — pinned by the new `paintDocumentSolidTuning.test.ts` test). Per project policy there is no migration shim: re-create the tuning or use a fresh document.

## Deviations from Plan

### Plan-ambiguity / baseline notes (no code deviation)

- Plan count-table HEAD counts for `float c = texture(uRelief, uv).x;`, `this.drawRelief(`, `uSolidPaperDepth` and `TOOTH_BURIAL_THICKNESS` were approximations; re-measured against `f985e7e28` they were unchanged (see Count pins). Semantic pins are enforced by tests.
- `MediumSettingsPanel.test.tsx` is collected through the 4-line launcher `MediumSettingsPanel.test.tsx.test.ts` (repo vitest include is `*.test.ts`); the edited `MediumSettingsPanel.test.tsx` was exercised (11 tests passed) via that launcher.
- `uTooth` still appears twice in `relief.test.ts` as required negative assertions (`not.toContain('uTooth')`); no live code carries it.

### Auto-fixed Issues

None — plan executed as written.

---

**Total deviations:** 0 auto-fixed (3 baseline/collection notes)
**Impact on plan:** No scope creep.

## Issues Encountered

Pre-existing app-suite failures discovered when running the Task 3 full `vitest run` (out of scope — paths untouched between the planner base `f985e7e28` and HEAD; logged to `.planning/quick/261220-gs6-milestone-v2-2-1-after-phase-67-paper-gr/deferred-items.md`, NOT fixed):

1. `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` — 8 failures, `TypeError: scratchCtx.getImageData is not a function` at `physicsPaintReferenceColorGrade.ts:228`. Cause: quick 261219-p9u-01 (`0c4a95363`) made the photo-reference new-track defaults `saturation: 0.1` / `contrast: 0.1` (non-neutral), so the plain ghost routes through the graded scratch path whose test stub defines no `getImageData`/`createImageData`.
2. `app/src/lib/projectIoFailureDialog.test.ts` — 1 failure at line 155 (`reportLatchedIoFailure` count 1, expected 2). Cause: `6e64c966e` (defer Studio autosave while painting) consolidated the save path; the source-pin test was not updated.
3. `app/src/lib/physicPaintBridge.test.ts` — 1 timing flake under full-suite parallel load ("answers with the same operationId and publishes the catalog before the answer"); passes in isolation (222 passed, 1 skipped).

All other app tests pass (520 files); package suite, both typechecks and the neutral-identity probe gate are fully green.

## User Setup Required

None - no external service configuration required.

## Live UAT (user, pending — not claimed complete by automation)

- **Thin wash:** a light, low-Emboss brush stroke (any paint medium) shows the paper tooth through the paint (full paper relief where the film is thin).
- **Thick impasto:** stacked Solid Bristle (Medium) strokes / high pressure read smooth with their own relief only — the uniform paper grain disappears as the paint thickens; no permanent tooth floor at any thickness.
- **Neutral:** bare paper is unchanged; Emboss 0 + neutral settings render identically (no paper grain re-appears); Medium Settings Paper terms shows Paper depth only (no Body grain row).
- **Decal relief:** place a decal (Height/Normal/AO), Relief depth > 0 → relief, ghost preview and relief-shade unchanged; an opaque decal shows no paper tooth.
- **Studio top bar:** the Pickup slider now reads "Blend"; its value, persistence and effect are unchanged.
- **Compatibility:** a pre-existing document whose solidTuning bag carries `bodyGrain` is rejected fail-closed (expected clean break).

## Next Phase Readiness

- All three tasks complete and committed; dist rebuilt; package suite, both typechecks and the neutral-identity baseline equality gate green.
- Live UAT rows pending on the user side (project convention: live UAT is the user's).
- Pre-existing app-suite failures tracked in `deferred-items.md` (out of scope for this quick task).

---
*Quick: 261220-gs6*
*Completed: 2026-12-20*

## Self-Check: PASSED

- SUMMARY.md and deferred-items.md exist on disk.
- Commits 8267645f1, fcb84051b and 30a234f0b are ancestors of HEAD; ledger count = 3 (plan_head_before f985e7e28 → plan_head_after 30a234f0b).
- Working tree carries only the untracked `.planning/quick/261220-gs6-.../261220-gs6-SUMMARY.md` and `deferred-items.md` (left for the orchestrator docs commit).

---

## UAT approval (2026-12-20)

**Artist UAT: APPROVED (2026-12-20)** — live Studio verification: the thin
wash shows the paper tooth through the paint; thick / stacked impasto reads
smooth with its own relief only (no uniform paper grain, no permanent tooth
floor); bare paper / Emboss 0 + neutral settings unchanged and Medium
Settings shows Paper depth only (no Body grain row); decal relief unchanged;
the Studio top bar slider reads "Blend"; a legacy `bodyGrain` document is
rejected fail-closed (expected clean break).

Paint skill family updated to the approved law: `efx-studio-paint` (one-law
bullet + debugging item 8 + router row + keywords), `efx-paint-decal-relief`
(SKILL + reference), `efx-paint-emboss-light`, `efx-paint-solid-bristle`
(surface-law + solid-tuning), `efx-paint-edge-layer` (Blend label).
