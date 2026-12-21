---
phase: 261221-kwj
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/brushBridge.ts
  - packages/efx-watercolor/src/playground/index.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
  - packages/efx-watercolor/src/playground/brushBridge.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts
  - app/src/components/physic-paint/engine/aquarelleFootprint.ts
  - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
  - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
  - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md
autonomous: true
requirements:
  - kwj-01
  - kwj-02
  - kwj-03
  - kwj-04
estimate:
  tokens: 20000
  raw_tokens: 40000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "`solidPressureRadius` (packages/efx-watercolor/src/playground/bristles.ts) gates on the Medium/surface-bristle set — the 8 shared surface responses (bristle-round/Gouache, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint) — and its formula is unchanged: `(growth·clamp01(pressure))/(2·docHeight)`, growth clamped 0..500, 0 at amount 0 / pressure 0 (mouse) / missing height. `'pen'`, the watercolor responses (`'round'`, `'detail'`, `'flat'`…) and unknown ids still return exactly 0. `SOLID_RESPONSE_IDS` is untouched (still the 2 Solid ids) and still gates `solidFilm` / `solidDig` in Engine.ts."
    - "The per-stroke `solidPressureSize` record gate (app/src/components/physic-paint/view/aquarelleRecordState.ts `snapshotAquarelleRecord`) and the attach gate (packages/efx-watercolor/src/playground/brushBridge.ts `resolveStrokeBrush`) cover the same 8 surface responses; `'pen'`, watercolor presets and Lift carry no field. `isSolidResponseId` is retired from brushBridge.ts and from the package root export (index.ts); no non-test source in the tree references it."
    - "`Engine.brushRadius` read is unchanged (`solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight)`): for the 6 non-solid surface responses the px addition stacks on the preset `pressureSize` exponent taper: footprint = `(size[0] + (size[1] − size[0])·pr^pressureSize)·speed·sizeMult·0.8 + (amount·pr)/(2·h)`. Mouse (`sizePr` 0) adds nothing; default `SOLID_PRESSURE_SIZE` 50 now applies to all 8."
    - "Cursor ring (`app/src/components/physic-paint/engine/aquarelleFootprint.ts` `aquarelleFootprintFor`) and stroke band (`app/src/components/physic-paint/view/aquarelleStrokeBand.ts` `paintRadiusDocFor` / `buildStrokeBand`) inherit the addition for all 8 responses through the SAME package export `solidPressureRadius` — no change to their call sites; preview = render pins updated (`bristle-round` grows at Pressure size 500, `'round'` / pen / lift stay byte-identical)."
    - "Unit pins updated (surface responses non-zero; 'pen'/'round' still 0; record + attach gates for the 8; the two laws combine; SOLID_RESPONSE_IDS still gates solidFilm/solidDig); full gate matrix green (`pnpm --dir packages/efx-watercolor run build`, package `vitest run` + `check`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit`); skill docs updated; SUMMARY records the 8 pending live UAT rows (contract Acceptance table)."
  artifacts:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidPressureSize.test.ts
    - packages/efx-watercolor/src/playground/brushBridge.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - .claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/bristles.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "`SURFACE_BRISTLE_RESPONSE_IDS` is declared/exported in the leaf `bristles.ts` (imports nothing) and imported by `brushes.ts` — `BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])`, `isSurfaceBristleResponse` reads the same set (never a reverse import: brushes.ts already imports SOLID_TIP_TEXTURE_ID from bristles.ts, a cycle would TDZ at module eval)."
    - from: packages/efx-watercolor/src/playground/brushBridge.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "`resolveStrokeBrush` attach gate `solidPressureSize !== undefined && isSurfaceBristleResponse(base)` (the already-imported predicate); `isSurfaceBristleResponseId` (presetFor → predicate) is the brushId form both the attach gate and the app record gate share."
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: packages/efx-watercolor/src/playground/brushBridge.ts
      via: "`snapshotAquarelleRecord` record gate `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId)` → per-stroke `solidPressureSize` on record/payload/serial → `buildBrushForStroke` → `Brush.solidPressureSize`."
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "`Engine.brushRadius` (unchanged read) `+ solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight)`; the gate swap inside `solidPressureRadius` makes both laws combine for the 8 surface responses; `SOLID_RESPONSE_IDS` stays untouched for `solidFilm` (4553) / `solidDig` (4526)."
    - from: app/src/components/physic-paint/engine/aquarelleFootprint.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "`aquarelleFootprintFor` (`solidPressureRadius(brush.id, input.pressureSize ?? 0, input.sizePressure ?? 0, input.docHeight ?? 0)`) and `aquarelleStrokeBand.ts` `paintRadiusDocFor` (`+ solidPressureRadius(brush.id, pressureSize, clamped, docHeight)`) — same export, ring = band = engine."
---

<objective>
Extend the Render-tab `Pressure size` px addition (`solidPressureRadius`) to ALL eight Medium surface responses (spec `SPECS/v2.2.1/GSD-QUICK-PROMPT-05-pressure-size-all-medium.md`, revision 2026-12-21), moving the gate from the Solid family to the shared surface-bristle set and retiring `isSolidResponseId`.

Purpose: the artist ruling (2026-12-21): the `Pressure size` row must serve every Medium response, not just Solid Bristle / Solid paint. On the six shared surface responses the row was inert because `solidPressureRadius` gated on `SOLID_RESPONSE_IDS`. New law: the px addition applies to the 8 surface responses and stacks on the preset `pressureSize` exponent taper — `footprint = (size[0] + (size[1] − size[0])·pr^pressureSize)·speed·sizeMult·0.8 + (pressureSize·pr)/(2·h)`.

The law (implement exactly — no re-derivation):
- Gate swap: `solidPressureRadius(brushId, amount, pressure, docHeight)` gate `SOLID_RESPONSE_IDS.has(brushId)` → the surface-bristle set (`SURFACE_BRISTLE_RESPONSE_IDS`, the 8 shared surface responses — Pen 1B excluded). Formula unchanged: `(growth·p)/(2h)`, 0 at p=0 or h=0, growth clamped 0..500. `SOLID_RESPONSE_IDS` itself is NOT touched — it still gates the solid-film deposit laws (`solidFilm` / `solidDig`, Engine.ts 4526/4553).
- Per-stroke field follows the same set: record gate (`aquarelleRecordState.ts` `isSolidResponseId` → `isSurfaceBristleResponseId`) and attach gate (`brushBridge.ts` `resolveStrokeBrush`: `SOLID_RESPONSE_IDS.has(base.id)` → `isSurfaceBristleResponse(base)`) cover the 8; `'pen'`, the watercolor presets (`round`, `detail`, `flat`…) and Lift keep no field. `isSolidResponseId` has no other consumer — retire it and its export.
- Engine read unchanged: `Engine.brushRadius` → `solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0, workingHeight)` — the two laws combine for the non-solid surface responses.
- Cursor ring (`aquarelleFootprintFor`) + stroke band (`aquarelleStrokeBand`) follow automatically (both call `solidPressureRadius`) — preview = render.
- Defaults/compat: `SOLID_PRESSURE_SIZE` 50 now applies to all 8 → pen-pressure strokes on Gouache/Acrylic/Impasto/Chalk/Fiber soft grow by up to 50 px at full pressure (the intended change — live UAT judges the default). Old recordings carry no `solidPressureSize` → legacy fallback = the document value (same `??` law) — flagged in UAT, no backward-compat shim. Mouse (`sizePr` 0) unchanged; Watercolor and Pen 1B untouched.

Design decision (cycle safety): `bristles.ts` documents "the module imports nothing" and `brushes.ts` imports `SOLID_TIP_TEXTURE_ID` from it; importing `isSurfaceBristleResponse`/`SURFACE_BRISTLE_RESPONSE_IDS` FROM brushes.ts INTO bristles.ts would create a cycle that throws a TDZ ReferenceError when a test imports bristles first (brushes.ts dereferences SOLID_TIP_TEXTURE_ID at module top-level in STUDY_TIP_TEXTURE_IDS). So the set's source of truth moves to the leaf `bristles.ts` (exported there), and `brushes.ts` derives `BRISTLE_RESPONSE_IDS` from it plus `'pen'` — same membership, same order, no cycle.

Non-goals (verbatim from the spec): no change to Pen 1B or Watercolor responses; no per-response default (one document value); no change to the taper (the preset `pressureSize` exponent); no UI change (the Render-tab row already exists); no server start, no watch-mode vitest, no push, no new dependency.

Requirement map (frontmatter requirement IDs → spec sections):
- kwj-01 → the `solidPressureRadius` gate on the 8 surface responses + `SOLID_RESPONSE_IDS` untouched (Task 1).
- kwj-02 → the record + attach gates for the 8 + `isSolidResponseId` retired + Engine read unchanged / two laws combine (Task 1).
- kwj-03 → app record gate + ring / band (footprint + stroke band) pins follow automatically (Task 2).
- kwj-04 → skill docs updated + full gate matrix + SUMMARY with the 8 pending live UAT rows (Task 3).

Planning note (single plan): quick workflow mandates one plan with 1-3 tasks. Estimate calibrated — raw projection 40000 × factor 0.5 = 20000 tokens (`estimate-calibration`: factor 0.5, sample_count 48 → confidence high), inside the smart-zone budget. Task 1 is the tracer slice (package law + gates + pins, RED first); Task 2 extends the app record gate and the ring/band pins (RED first; package dist is rebuilt by Task 1 — app resolves `@efxlab/efx-watercolor` through gitignored dist); Task 3 updates the skill docs, runs the full gate matrix and writes the SUMMARY. Probe decision: the medium-engine probe (`probe/medium-engine/probe.ts`) exposes no Pressure size row and its scenario lists are closed (probe.ts ~12402/12408/10681 + harness.test.ts + baselines) — per the contract's "else unit pins only" the ordered-footprint evidence is a unit pin on the REAL `Engine.brushRadius` (`bristle-round` at Pressure size 0 vs 500, pressure stroke) plus the contract's 8 live UAT rows.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
@.claude/skills/efx-paint-solid-bristle/references/shared-engine.md
@.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
@.claude/skills/efx-paint-solid-bristle/references/verification-gates.md
@.claude/skills/efx-paint-emboss-light/SKILL.md
@SPECS/v2.2.1/GSD-QUICK-PROMPT-05-pressure-size-all-medium.md
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Package law — `solidPressureRadius` gates on the 8 surface responses, attach gate follows, `isSolidResponseId` retired, `SOLID_RESPONSE_IDS` untouched</name>
  <files>packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/brushes.ts, packages/efx-watercolor/src/playground/brushBridge.ts, packages/efx-watercolor/src/playground/index.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/solidPressureSize.test.ts, packages/efx-watercolor/src/playground/brushBridge.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-05-pressure-size-all-medium.md
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/bristles.ts (lines 440-555: SOLID_PRESSURE_SIZE 452, SOLID_PRESSURE_SIZE_MAX 456, SOLID_TUNING_BANDS 485, SOLID_RESPONSE_IDS 514, solidPressureRadius 539-554, gate 545)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushes.ts (lines 1-12 imports, 360-402: BRISTLE_RESPONSE_IDS 372, SURFACE_BRISTLE_RESPONSE_IDS 395, isSurfaceBristleResponse 399)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushBridge.ts (lines 36-46 imports, 178-218 resolveStrokeBrush, 238-274 isSurfaceBristleResponseId / isSolidResponseId)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/index.ts (lines 18-72 exports)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/Engine.ts (lines 3866-3893 brushRadius, 4520-4560 solidDig/solidFilm)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/solidTuning.test.ts (lines 228-411)
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/solidPressureSize.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushBridge.test.ts (lines 440-466)
  </read_first>
  <behavior>
    - RED first: edit the test files BEFORE the source edits; run `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidPressureSize.test.ts` and confirm the new pins fail on the old source (surface ids return 0, isSolidResponseId still exported, attach absent for the 8).
    - solidTuning.test.ts ("the Pressure size law" describe, 284-411): the inert list test (318-331) splits into: (a) "serves every Medium surface response" — for the 8 ids `['bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'bristle-solid', 'bristle-solid-paint']` `f(id, 200, 1, H)` closeTo `200 / (2 * H)` and `f(id, 200, 0, H)` toBe 0; (b) "stays inert for pen and watercolor responses" — for `['round', 'pen', 'detail', 'flat']` `f(id, 500, 1, H)` toBe 0. The test at 383 ("stays inert on another brush: bristle-round keeps its own exponent literal") becomes: `'round'` keeps its own exponent literal (same expected formula, pressureSize 500, sizePr 1 → unchanged), AND a new test "Gouache combines the preset taper and the px addition" on `presetBrush('bristle-round')` with `engine.setSolidTuning({ pressureSize: 500 })`: at `engine.stroke = { sizePr: 1 }` expected = `(b.size[0] + (b.size[1] - b.size[0]) * Math.pow(1, b.pressureSize)) * SIZE_MULT_AT_HALF * 0.8 + 500 / (2 * 1080)`; at `sizePr: 0.4` expected = `(b.size[0] + (b.size[1] - b.size[0]) * Math.pow(0.4, b.pressureSize)) * SIZE_MULT_AT_HALF * 0.8 + 200 / (2 * 1080)` (toBeCloseTo 10). Update the header comment at 229-236 ("every other response id is inert" → the gate is the 8 surface responses; pen/watercolor inert; the addition stacks on the taper).
    - solidPressureSize.test.ts: header comment (1-26) → the 8 Medium surface responses. Replace the `isSolidResponseId` helper + test (92-119) with a retirement pin: `expect('isSolidResponseId' in bridgeModule, 'isSolidResponseId is retired').toBe(false)` and `expect('isSurfaceBristleResponseId' in bridgeModule).toBe(true)` (the namespace `bridgeModule` is already imported); read `brushBridge.ts` + `index.ts` source (same `readFileSync(resolve(HERE, ...))` pattern as ENGINE) and assert neither contains `isSolidResponseId`. Attach tests (136-162): "attaches solidPressureSize for every Medium surface response" — for all 8 ids `buildBrushForStroke(id, { solidPressureSize: 200 })` carries 200; `bristle-solid` 0 stays 0, 600 clamps 500, -5 clamps 0; "never attaches to another response" — list becomes `['round', 'flat', 'pen', 'detail']` and asserts `'solidPressureSize' in brush === false`. Engine tests (256-265): "a non-solid response stays inert even if the field is present" → rename to "a watercolor response stays inert even if the field is present" using `sizedBrush('round', 500)` (expected taper literal); NEW test "bristle-round: the px addition stacks on the preset taper (two laws combine)" — `sizedBrush('bristle-round', 500)`, `engine.stroke = { sizePr: 1 }`, expected = `(b.size[0] + (b.size[1] - b.size[0]) * Math.pow(1, b.pressureSize)) * SIZE_MULT_AT_HALF * 0.8 + 500 / (2 * H)` (toBeCloseTo 10); NEW ordered-footprint pin (the contract's probe substitute): a fresh engine `makeRadiusEngine(presetBrush('bristle-round'))` (preset brush — no per-stroke `solidPressureSize`, so the document tuning bag is the read) with `engine.stroke = { sizePr: 1 }`: `setSolidTuning({ pressureSize: 0 })` then `engine.brushRadius(1, 0, 1)` equals the taper-only base `(b.size[0] + (b.size[1] - b.size[0]) * Math.pow(1, b.pressureSize)) * SIZE_MULT_AT_HALF * 0.8`, while `setSolidTuning({ pressureSize: 500 })` returns base `+ 500 / (2 * H)` → strictly greater; NEW source pins: `BRISTLES` cast gains `SURFACE_BRISTLE_RESPONSE_IDS?: ReadonlySet<string>` and `SOLID_RESPONSE_IDS?: ReadonlySet<string>` — assert `SOLID_RESPONSE_IDS` has exactly `['bristle-solid', 'bristle-solid-paint']`; assert `[...SURFACE_BRISTLE_RESPONSE_IDS]` equals the 8 ids (no `pen`); assert the bristles.ts source (comment-stripped) contains `if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;` and does NOT contain `SOLID_RESPONSE_IDS.has(brushId)`; assert ENGINE (already comment-stripped) still contains `const solidDig = SOLID_RESPONSE_IDS.has(b.id);` and `const solidFilm = SOLID_RESPONSE_IDS.has(b.id);` and `(ENGINE.match(/SOLID_RESPONSE_IDS\.has\(b\.id\)/g) ?? []).length` toBe 2; assert ENGINE still contains `b.solidPressureSize ?? this.solidTuning.pressureSize` (the unchanged read).
    - brushBridge.test.ts: alongside the existing `isSurfaceBristleResponseId` test (445-465), add a pin that the retired export is gone — wildcard import or `readFileSync` source assert: `brushBridge.ts` does NOT contain `isSolidResponseId`; and the attach gate string `isSurfaceBristleResponse(base)` is present exactly once (0 → 1). (Do not weaken any existing pin.)
  </behavior>
  <action>
    Swap the Pressure size gate to the 8-response surface set and retire `isSolidResponseId` — RED first, no new dependency, no UI change, no formula change. The law: `solidPressureRadius` (bristles.ts) gate = `SURFACE_BRISTLE_RESPONSE_IDS`; formula `(growth * p) / (2 * h)`, growth clamped 0..500, 0 at p=0/h=0; `SOLID_RESPONSE_IDS` untouched (still gates solidFilm/solidDig); the per-stroke `solidPressureSize` attach gate covers the same 8; `Engine.brushRadius` read unchanged (the two laws combine naturally). Never start the dev server; `vitest run` only (never watch); never push.

    1. packages/efx-watercolor/src/playground/bristles.ts (leaf — keep it import-free; do NOT import from brushes.ts):
       - Add the exported source-of-truth set right above `SOLID_RESPONSE_IDS` (~line 512): `export const SURFACE_BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set(['bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'bristle-solid', 'bristle-solid-paint']);` with a doc comment: the eight shared Medium surface responses (Pen 1B excluded); the Pressure size gate now reads this set (quick 261221-kwj); `SOLID_RESPONSE_IDS` below stays the Solid film family (solidFilm/solidDig) and is NOT the Pressure size gate any more.
       - Leave `SOLID_RESPONSE_IDS` (514-517) exactly as it is (2 ids).
       - `solidPressureRadius` (539-554): change line 545 to `if (!SURFACE_BRISTLE_RESPONSE_IDS.has(brushId)) return 0;`. Keep the body otherwise byte-identical. Rewrite the doc comment (519-538) to the new law: the gate is the surface-bristle set (the 8 Medium responses); every other id (Pen 1B, watercolor, unknown) returns 0; for the six non-solid surface responses the addition stacks on the preset `BrushPreset.pressureSize` exponent taper (the taper is not changed, nothing is double-counted); ensure the doc no longer says "Solid-family-only" or "six other surface responses ... never double-count".
       - `SOLID_PRESSURE_SIZE` doc comment (445-451): state that it is the document default for the eight Medium surface responses (was Solid family only); the constant stays 50.

    2. packages/efx-watercolor/src/playground/brushes.ts:
       - Extend the existing import from './bristles' (line 8) to `import { SOLID_TIP_TEXTURE_ID, SURFACE_BRISTLE_RESPONSE_IDS } from './bristles';` and update the comment at 388-394 (the surface set now lives in bristles.ts so bristles.ts stays import-free and no cycle forms).
       - Replace the module-local `const SURFACE_BRISTLE_RESPONSE_IDS` declaration (395-397) with the derived family set: `const BRISTLE_RESPONSE_IDS: ReadonlySet<string> = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen']);` (same 9 ids, same membership as before; the old literal at 372-382 is removed). `isBristleResponse` (384-386) unchanged; `isSurfaceBristleResponse` (399-401) unchanged (same expression, now reading the imported set).

    3. packages/efx-watercolor/src/playground/brushBridge.ts:
       - Line 44 import → `import { SOLID_PRESSURE_SIZE_MAX } from './bristles'` (drop SOLID_RESPONSE_IDS).
       - `resolveStrokeBrush` attach gate (210-216): `...(solidPressureSize !== undefined && isSurfaceBristleResponse(base) ? { solidPressureSize } : {}),` — `isSurfaceBristleResponse` is already imported (line 40) and `base` is the `presetFor(brushId)` preset. Update the comment: the per-stroke Pressure size rides ONLY the eight Medium surface responses (the same predicate as the record gate); absent keeps the pre-change brush shape and the engine's document-tuning fallback.
       - `isSurfaceBristleResponseId` doc comment (238-243): it is the brushId form used by the tip offset AND the Pressure size record gate.
       - Retire `isSolidResponseId`: delete the function and its doc comment (248-257).

    4. packages/efx-watercolor/src/playground/index.ts: remove `isSolidResponseId,` from the `./brushBridge` export block (line 67). Keep `isSurfaceBristleResponseId` and `normalizeSolidPressureSize` exported.

    5. packages/efx-watercolor/src/playground/Engine.ts — COMMENTS ONLY, no expression change:
       - In `brushRadius` (3866-3893) rewrite the comment lines 3871-3883: the addition now serves the eight Medium surface responses (gate = `SURFACE_BRISTLE_RESPONSE_IDS` inside `solidPressureRadius`) and stacks on the preset `pressureSize` exponent taper; Pen 1B, watercolor and a pressure-less pointer add 0; the amount is the stroke's recorded `solidPressureSize` first with the document bag as legacy fallback. Do NOT touch the `return (...) + solidPressureRadius(...)` expression or its argument list, and do NOT touch `solidDig` (`SOLID_RESPONSE_IDS.has(b.id)` at 4526) / `solidFilm` (4553).

    6. Update the tests exactly as described in `<behavior>` (solidTuning.test.ts, solidPressureSize.test.ts, brushBridge.test.ts). New comments must describe the law by concept.

    Verify: `pnpm --dir packages/efx-watercolor run build` (rebuilds gitignored dist for the app gates in Task 2), `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts`.
  </action>
  <acceptance_criteria>
    - packages/efx-watercolor/src/playground/bristles.ts: `SURFACE_BRISTLE_RESPONSE_IDS` [HEAD=0 EXPECT>=2]; `SOLID_RESPONSE_IDS.has(brushId)` [HEAD=1 EXPECT==0]; `export const SOLID_RESPONSE_IDS: ReadonlySet<string> = new Set([` [HEAD=1 EXPECT==1 GUARD MUTATION: SOLID_RESPONSE_IDS is edited or removed]; the file has no `import` statement [HEAD=0 EXPECT==0 GUARD MUTATION: an import statement is added to bristles.ts].
    - packages/efx-watercolor/src/playground/brushes.ts: `SURFACE_BRISTLE_RESPONSE_IDS` [HEAD=2 EXPECT>=2 GUARD MUTATION: the surface set name is dropped from brushes.ts]; `const SURFACE_BRISTLE_RESPONSE_IDS: ReadonlySet<string>` [HEAD=1 EXPECT==0]; `new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])` [HEAD=0 EXPECT==1].
    - packages/efx-watercolor/src/playground/brushBridge.ts: `isSolidResponseId` [HEAD=1 EXPECT==0]; `SOLID_RESPONSE_IDS` [HEAD=3 EXPECT==0]; `isSurfaceBristleResponse(base)` [HEAD=0 EXPECT==1].
    - packages/efx-watercolor/src/playground/index.ts: `isSolidResponseId` [HEAD=1 EXPECT==0]; `isSurfaceBristleResponseId,` [HEAD=1 EXPECT==1 GUARD MUTATION: the surface predicate export is dropped].
    - packages/efx-watercolor/src/playground/Engine.ts: `solidFilm` stays `SOLID_RESPONSE_IDS.has(b.id)` [HEAD=1 EXPECT==1 GUARD MUTATION: the solidFilm gate is edited or removed]; `solidDig` stays `SOLID_RESPONSE_IDS.has(b.id)` [HEAD=1 EXPECT==1 GUARD MUTATION: the solidDig gate is edited or removed]; `b.solidPressureSize ?? this.solidTuning.pressureSize` [HEAD=1 EXPECT==1 GUARD MUTATION: the brushRadius pressure-size read is edited or removed]; `solidPressureRadius(` [HEAD=1 EXPECT==1 GUARD MUTATION: the brushRadius solidPressureRadius call is edited or removed].
    - Tests: solidTuning.test.ts + solidPressureSize.test.ts + brushBridge.test.ts + brushes.test.ts + relief.test.ts + solidMarker.test.ts all pass; new pins assert: 8 surface ids non-zero from `solidPressureRadius`, `'pen'`/`'round'` still 0, attach for the 8 / absent for `'round'`/`'flat'`/`'pen'`/`'detail'`, `isSolidResponseId` absent from module + sources, two laws combine on `bristle-round` via the real `Engine.brushRadius` (pressureSize 0 vs 500 ordered footprint), `SOLID_RESPONSE_IDS` still the 2 Solid ids and still gates solidFilm/solidDig.
    - `pnpm --dir packages/efx-watercolor run build` exit 0; `pnpm --dir packages/efx-watercolor run check` exit 0; focused suite green.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts</automated>
    [VALIDATED: bash -n exit 0]
  </verify>
  <done>`solidPressureRadius` gates on `SURFACE_BRISTLE_RESPONSE_IDS` (the 8 Medium surface responses); the attach gate uses `isSurfaceBristleResponse(base)`; `isSolidResponseId` is gone from brushBridge.ts and index.ts (no non-test source references it); `SOLID_RESPONSE_IDS` is untouched and still gates solidFilm/solidDig; `Engine.brushRadius` read and formula are unchanged; package check + build + focused suite green.</done>
</task>

<task type="tdd" tdd="true">
  <name>Task 2: App record gate → `isSurfaceBristleResponseId`; ring (footprint) + stroke band pins follow the 8 responses</name>
  <files>app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts, app/src/components/physic-paint/engine/aquarelleFootprint.ts, app/src/components/physic-paint/engine/aquarelleFootprint.test.ts, app/src/components/physic-paint/view/aquarelleStrokeBand.ts, app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-05-pressure-size-all-medium.md
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts (lines 50-62 imports, 1680-1732 snapshot record gate)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/engine/aquarelleFootprint.ts (lines 190-215) and app/src/components/physic-paint/engine/aquarelleFootprint.test.ts (lines 375-480)
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleStrokeBand.ts (lines 140-185) and app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts (lines 545-703)
  </read_first>
  <behavior>
    - RED first: edit the test files BEFORE the source edit; run `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts` and confirm the new pins fail (aquarelleRecordState still gates on the Solid family; `bristle-round` footprint/band still inert).
    - aquarelleRecordState.solidPressureSizeRecord.test.ts: "records the live Pressure size for the Solid response" stays; add "records the live Pressure size for every Medium surface response (default 50 included)" — for the 8 ids set `aquarelleSelectedTipId.value = id` and assert `recordedSolidPressureSize()` is 50 at default, 0 after `setAquarelleSolidTuning({ pressureSize: 0 })`, 200 after `{ pressureSize: 200 }` (the beforeEach sets `bristle-round`); "records nothing for every other response" becomes ONLY `['round', 'pen', 'flat']` (watercolor + Pen 1B); "the lift tool never carries the field" stays (keep a surface tip e.g. `bristle-solid`, and optionally also `bristle-round`); "buildAquarelleStrokePayload carries the conditional spread" — use `bristle-round` for the carried case (expect 200) and `'round'` for the absent case.
    - aquarelleFootprint.test.ts (375-480): the inert test at 436 ("is inert for every other response id — their own exponent owns the taper") → loop `['round']` only (watercolor stays inert), pen and lift assertions stay; NEW test "grows every Medium surface response — the px addition stacks on the taper": for the 8 surface ids, `fp('brush', id, { pressureSize: 500, sizePressure: 1, docHeight: H }).radiusDoc` closeTo `fp('brush', id, { pressure: 0.4 }).radiusDoc + 500 / (2 * H)` (the `pressure: 0.4` base already applies the preset taper); and a mouse check: `fp('brush', id, { pressureSize: 500, sizePressure: 0, docHeight: H }).radiusDoc` toBe `fp('brush', id, { pressure: 0.4 }).radiusDoc`. Update the describe/comment lines 375-380 only by concept.
    - aquarelleStrokeBand.test.ts (545-703): the inert test at 628 ("is the exact shipped law at Pressure size 0, the mouse sentinel, pen and other responses") → loop `['round']` only; add the positive pin: let `const gouache = buildBrushForStroke('bristle-round', { textureId: null, overrides: ROUND });` then `paintRadiusDocFor('brush', gouache, engineSize, 0.6, 500, SIZE.height) - paintRadiusDocFor('brush', gouache, engineSize, 0.6)` closeTo `(500 * 0.6) / (2 * SIZE.height)` (the band reads the same package law). "keeps mouse, pen, round and lift geometry byte-identical with a live tuning" stays as is (`paintStroke('brush', roundPoints)` defaults to brushId `'round'` — watercolor). Optional: add a `bristle-round` band growth pin in the "grows a straight bristle-solid band" test block (a `paintStroke('brush', hardPoints, ROUND, 'bristle-round')` band at Pressure size 500 minus at 0 closeTo 250 px across, toBeCloseTo 6) — only if it passes deterministically against the shipped geometry; otherwise the radius pin above is the band evidence.
  </behavior>
  <action>
    Move the app record gate to the surface-bristle predicate and update the ring/band pins — RED first. No functional edit to `aquarelleFootprint.ts` or `aquarelleStrokeBand.ts` (they call `solidPressureRadius` directly and inherit the gate swap from Task 1's built dist); only touch their comments if they state the old Solid-only gate. Never start the dev server; `vitest run` only (never watch); never push.

    1. app/src/components/physic-paint/view/aquarelleRecordState.ts:
       - Remove `isSolidResponseId,` from the `@efxlab/efx-watercolor` import block (line 56); keep `isSurfaceBristleResponseId` (57).
       - `snapshotAquarelleRecord` record gate (1712-1723): rewrite the comment — the per-stroke Pressure size is recorded for the eight Medium surface responses (the surface-bristle predicate; pen/watercolor keep none) and never under Lift; both 0 and the shipped 50 are recorded (presence is the law); — and change the expression to `const solidPressureSize = aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(selection.brushId) ? aquarelleSolidTuning.value.pressureSize : undefined;`.
       - Update the doc comment on the `solidPressureSize` field (~1680-1684: "for the Solid family" → "for the Medium surface responses"). Leave the payload spread (1763-1765), the reopen read (3232/3264) and the serial spread (3546-3548) unchanged.
    2. Confirm no other source in `app/` references `isSolidResponseId` or `SOLID_RESPONSE_IDS` (grep the app tree). Comment-only wording updates (no code change) in the two files holding stale Solid-only comments: `app/src/components/physic-paint/engine/aquarelleFootprint.ts` (~199-202, above the `radius` expression — "every other response id adds 0" → the addition serves the eight Medium surface responses; pen/watercolor/unknown add 0; a pressure-less pointer adds 0) and `app/src/components/physic-paint/view/aquarelleStrokeBand.ts` (~141-148, the `paintRadiusDocFor` doc comment — "every other response id ... return 0" → the eight Medium surface responses; pen/watercolor add 0). `aquarelleStrokeSelection.ts` carries no stale gate claim — leave it untouched.
    3. Update the three app test files exactly as described in `<behavior>` (aquarelleRecordState.solidPressureSizeRecord.test.ts, aquarelleFootprint.test.ts, aquarelleStrokeBand.test.ts). The package dist was rebuilt by Task 1 — if `dist/` is stale (app tests fail with `isSolidResponseId` still exported or the old gate), run `pnpm --dir packages/efx-watercolor run build` first (local step, gitignored, not committed).

    Verify: `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts && pnpm --dir app exec tsc --noEmit`.
  </action>
  <acceptance_criteria>
    - app/src/components/physic-paint/view/aquarelleRecordState.ts: `isSolidResponseId` [HEAD=2 EXPECT==0]; `isSurfaceBristleResponseId(selection.brushId)` [HEAD=1 EXPECT==2] (the existing tipOffset gate + the Pressure size gate; if the tipOffset expression is reflowed count via `isSurfaceBristleResponseId(` [HEAD=1 EXPECT>=2] instead — record the actual value); `aquarelleActiveTool.value !== 'lift' && isSurfaceBristleResponseId(` [HEAD=0 EXPECT==1].
    - app/src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts: every test green; the record gate returns a number for all 8 surface ids and `undefined` for `'round'`/`'pen'`/`'flat'` and under Lift.
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts: every test green; `'round'` still inert; each of the 8 surface ids grows by `500 / (2 * H)` at `sizePressure: 1` with `pressureSize: 500` and stays byte-identical when `sizePressure: 0`.
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts: every test green; `'round'` still inert; `bristle-round` grows by `(500 * 0.6) / (2 * SIZE.height)` at pressure 0.6 (or the optional across-px growth pin passes).
    - `pnpm --dir app exec tsc --noEmit` exit 0.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts && pnpm --dir app exec tsc --noEmit</automated>
    [VALIDATED: bash -n exit 0]
  </verify>
  <done>The app record gate uses `isSurfaceBristleResponseId` (no `isSolidResponseId` reference left in app/); the per-stroke `solidPressureSize` is recorded for the 8 Medium surface responses only (not `'round'`/`'pen'`/Lift); the ring and band tests pin the growth on `bristle-round` and the untouched `'round'`/pen/lift; focused app suite + tsc green.</done>
</task>

<task type="auto">
  <name>Task 3: Skill docs (Pressure size serves the eight Medium responses), full gate matrix, SUMMARY with the 8 pending live UAT rows</name>
  <files>.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md, .claude/skills/efx-paint-solid-bristle/references/shared-engine.md, .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md, .claude/skills/efx-paint-solid-bristle/references/verification-gates.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-emboss-light/SKILL.md, .planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-05-pressure-size-all-medium.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/shared-engine.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/SKILL.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-emboss-light/SKILL.md
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/261221-fte-SUMMARY.md (summary shape: "Pending Live UAT Rows (user-side — NOT claimed complete by automation)")
  </read_first>
  <action>
    Update the skill docs to the shipped law, run the full gate matrix, and write the SUMMARY in English (no emojis). No code change in this task.

    1. Skill docs — describe the shipped law (Pressure size serves the eight Medium surface responses; gate = the surface-bristle set; pen/watercolor/lift none; the px addition stacks on the preset `pressureSize` exponent taper; per-stroke `solidPressureSize` recorded + attached for the 8; `isSolidResponseId` retired; `SOLID_RESPONSE_IDS` untouched — still the Solid film family for solidFilm/solidDig; default `SOLID_PRESSURE_SIZE` 50 now applies to all 8; old recordings without the key fall back to the document value; cursor ring + stroke band follow automatically):
       - `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md`: rewrite the paragraph (it currently says "the Solid Bristle footprint", "Every other response id adds 0, and the preset exponent stays 0" — both now wrong). State: the Render tab's Pressure size row (0..500 px, default 50) grows the footprint of the eight Medium surface responses (bristle-round/Gouache, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint — `SURFACE_BRISTLE_RESPONSE_IDS` in bristles.ts); formula unchanged `(amount/2) · clamp01(pressure) / docHeight`; for the six non-solid surface responses the addition stacks on the preset `BrushPreset.pressureSize` exponent taper (two laws combine); mouse adds 0; `'pen'`, watercolor and lift add 0; the per-stroke `solidPressureSize` record + attach gates use `isSurfaceBristleResponseId` / `isSurfaceBristleResponse(base)`; `SOLID_RESPONSE_IDS` stays the Solid film family (solidFilm/solidDig) and no longer gates Pressure size; `isSolidResponseId` retired; old recordings (absent key) fall back to the document value; ring + band read the same package export; default-50 impact pending live UAT.
       - `.claude/skills/efx-paint-solid-bristle/references/shared-engine.md`: clarify beside `SOLID_RESPONSE_IDS` (line ~11 and ~38) that it is the Solid film family only (`solidFilm`/`solidDig`) — Pressure size now gates on the surface-bristle set, not `SOLID_RESPONSE_IDS`.
       - `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` line 6 ("The dynamic-size pressure law" row): add `SURFACE_BRISTLE_RESPONSE_IDS` (bristles.ts), `isSurfaceBristleResponseId` / `isSurfaceBristleResponse(base)` (record + attach gates; `isSolidResponseId` retired), `SOLID_RESPONSE_IDS` left to solidFilm/solidDig, and the tests `solidPressureSize.test.ts`, `solidTuning.test.ts`, `aquarelleRecordState.solidPressureSizeRecord.test.ts`, `aquarelleFootprint.test.ts`, `aquarelleStrokeBand.test.ts`.
       - `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` line 14 (Dynamic size bullet): update the law line (gate = the 8 surface responses; two laws combine; `'pen'`/`'round'` still 0) and add the 8 pending live UAT rows pointer (contract Acceptance table).
       - `.claude/skills/efx-paint-solid-bristle/SKILL.md` line 3 description: "dynamic Pressure size (pen pressure)" → note it serves the eight Medium surface responses (px addition stacking on the preset taper). Keep frontmatter valid.
       - `.claude/skills/efx-paint-emboss-light/SKILL.md` (surface-law section, as applicable): add one sentence that Pressure size serves the eight Medium surface responses (px addition stacking on the preset taper; see efx-paint-solid-bristle `references/dynamic-size.md`) — do not touch the progressive Replace section.

    2. Full gate matrix (never watch; from repo root):
       - `pnpm --dir packages/efx-watercolor run build` (gitignored dist refresh for the app; not committed)
       - `pnpm --dir packages/efx-watercolor run check`
       - `pnpm --dir packages/efx-watercolor exec vitest run`
       - `pnpm --dir app exec vitest run`
       - `pnpm --dir app exec tsc --noEmit`
       Record the exact pass/fail counts. Known pre-existing app-suite failures unrelated to this diff (record them in the SUMMARY if they still occur; do NOT edit unrelated tests): `PhysicsPaintReferenceGhost.test.ts` + `projectIoFailureDialog.test.ts` (pre-existing, logged in `.planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/deferred-items.md`) and the flaky timeout in `physicPaintBridge.test.ts` (passes in isolation). Confirm the touched app test files pass.

    3. Write `.planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md` (model on `.planning/quick/261221-fte-.../261221-fte-SUMMARY.md`): objective, what changed per file, the gate matrix with exact outputs, the unit-pin evidence (surface ids non-zero, `'pen'`/`'round'` 0, record + attach gates for the 8, two laws combine via the real `Engine.brushRadius` on `bristle-round` at Pressure size 0 vs 500 ordered footprint, `SOLID_RESPONSE_IDS` still gates solidFilm/solidDig, `isSolidResponseId` retired), the probe decision (unit pins only — the medium-engine probe supports no Pressure size row without adding a closed-list scenario + baseline; the ordered-footprint pin stands in), guardrails (taper untouched, no UI change, no per-response default, pen/watercolor/lift untouched, old recordings fall back to the document value), and a section "## Pending Live UAT Rows (user-side — NOT claimed complete by automation)" listing the contract's 8-row Acceptance table verbatim with each row's surface named: 1 Gouache pen pressure Pressure size 0 vs 500 → live; 2 Acrylic / Impasto soft / Impasto hard / Chalk / Fiber soft same law → live; 3 Solid Bristle / Solid paint unchanged → live; 4 Cursor ring on Gouache with Pressure size 500, pen → live; 5 Mouse on Gouache no addition → live; 6 Pen 1B / Watercolor unchanged → live; 7 Change the row with strokes already painted → they keep their recorded footprint, no re-render → live + re-render; 8 Re-render / reopen / replay → per-stroke `solidPressureSize` replays exactly → re-render + replay.
  </action>
  <acceptance_criteria>
    - Skill docs: `.claude/skills/efx-paint-solid-bristle/references/dynamic-size.md` names `SURFACE_BRISTLE_RESPONSE_IDS` and the 8 responses [HEAD=0 EXPECT>=1]; no "Every other response id adds 0" claim remains in it [HEAD=1 EXPECT==0]; `SOLID_RESPONSE_IDS` is described as the Solid film family (solidFilm/solidDig) gate, not the Pressure size gate; `isSolidResponseId` retired [HEAD=0 EXPECT==1]; `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` names the 8-response gate [HEAD=0 EXPECT>=1]; `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` names `SURFACE_BRISTLE_RESPONSE_IDS` [HEAD=0 EXPECT>=1]; `.claude/skills/efx-paint-emboss-light/SKILL.md` states Pressure size serves the eight Medium responses [HEAD=0 EXPECT>=1].
    - Full gate matrix green: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec vitest run`, `pnpm --dir app exec tsc --noEmit` (any pre-existing unrelated app failure logged in the SUMMARY, touched files green).
    - SUMMARY exists at `.planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md` and contains the header "## Pending Live UAT Rows (user-side — NOT claimed complete by automation)" with all 8 rows from the contract's Acceptance table [HEAD=error:2 EXPECT==1] and rows numbered 1..8.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir app exec tsc --noEmit && grep -c "Pending Live UAT Rows" .planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md # [HEAD=error:2 EXPECT==1]</automated>
    [VALIDATED: bash -n exit 0]
  </verify>
  <done>Skill docs describe the shipped law (Pressure size serves the 8 Medium responses; gate = surface-bristle set; SOLID_RESPONSE_IDS left to solidFilm/solidDig; isSolidResponseId retired); full package + app gate matrix green; SUMMARY written with the 8 pending live UAT rows and the exact gate outputs.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer sample / stroke record → engine footprint | The per-stroke `solidPressureSize` and the preset `pressureSize` exponent drive `Engine.brushRadius` → `solidPressureRadius`; the gate decides which responses can grow. |
| app record bag → package attach gate → replay | The app record gate (`isSurfaceBristleResponseId`) and the bridge attach gate (`isSurfaceBristleResponse`) decide whether `solidPressureSize` rides the recorded stroke and the rebuilt brush. |
| module graph (bristles ↔ brushes) | `brushes.ts` already imports `SOLID_TIP_TEXTURE_ID` from `bristles.ts`; a reverse import would form a cycle that throws at module evaluation. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261221-kwj-01 | Tampering | `solidPressureRadius` gate (`bristles.ts`) | low | mitigate | Closed membership set `SURFACE_BRISTLE_RESPONSE_IDS` (8 explicit ids, never a prefix predicate); unit pins: every surface id non-zero, `'pen'`/`'round'`/`'detail'`/`'flat'`/unknown exactly 0; growth clamped 0..500; pressure clamped 0..1; non-finite inputs read 0. |
| T-261221-kwj-02 | Tampering | `SOLID_RESPONSE_IDS` (solid deposit laws) | high | mitigate | Leave `SOLID_RESPONSE_IDS` byte-identical (2 ids); pins assert `const solidDig = SOLID_RESPONSE_IDS.has(b.id);` and `const solidFilm = SOLID_RESPONSE_IDS.has(b.id);` survive plus the existing `relief.test.ts` / `solidMarker.test.ts` source pins; the gate swap touches only `solidPressureRadius`. |
| T-261221-kwj-03 | Denial of Service | module-evaluation order (`bristles.ts` ↔ `brushes.ts`) | medium | mitigate | `bristles.ts` stays import-free: the set's source of truth lives there; `brushes.ts` (already importing from bristles) derives `BRISTLE_RESPONSE_IDS = new Set([...SURFACE_BRISTLE_RESPONSE_IDS, 'pen'])`. Package build + `check` + full package vitest run + `app exec tsc --noEmit` catch any TDZ/import break. |
| T-261221-kwj-04 | Tampering | per-stroke record / attach gate divergence (replay) | low | mitigate | Record gate (`isSurfaceBristleResponseId`) and attach gate (`isSurfaceBristleResponse(base)`) both derive from `presetFor` → `isSurfaceBristleResponse`; tests pin record for the 8, absent for `'round'`/`'pen'`/Lift; legacy recordings without the key keep the document fallback (`??` law) — flagged in UAT row 8. |
| T-261221-kwj-05 | Repudiation | default-50 footprint change on every Medium pen stroke | low | accept | Intended artist ruling (2026-12-21); live UAT rows 1-3 judge the default; flagged in the SUMMARY risks. |
| T-261221-kwj-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency in this quick; no install task exists; package legitimacy gate unchanged. |
</threat_model>

<verification>
Phase-level checks (Tasks 1-2 run their focused suites; Task 3 runs the full chain):

- Package law: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts src/playground/brushBridge.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts` — gate = the 8 surface responses (`'pen'`/`'round'` still 0), formula unchanged, two laws combine on `bristle-round` via the real `Engine.brushRadius` (Pressure size 0 vs 500 ordered footprint), attach gate for the 8, `isSolidResponseId` retired, `SOLID_RESPONSE_IDS` still gates solidFilm/solidDig.
- App: `pnpm --dir packages/efx-watercolor run build` then `pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts` — record gate for the 8 / none for `'round'`/`'pen'`/Lift; ring + band grow on `bristle-round` and stay identical for `'round'`/pen/lift/mouse.
- Types + build: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir app exec tsc --noEmit`.
- Full matrix: `pnpm --dir packages/efx-watercolor exec vitest run` and `pnpm --dir app exec vitest run` (record pre-existing unrelated app failures in the SUMMARY if still present).
- Docs: skill docs updated; SUMMARY lists the 8 pending live UAT rows from the contract's Acceptance table.
- Probe: unit pins only — the medium-engine probe exposes no Pressure size row and its scenario lists are closed; the ordered-footprint unit pin on the real `Engine.brushRadius` stands in (contract: "else unit pins only").
</verification>

<success_criteria>
- `solidPressureRadius` gates on the 8 Medium surface responses (`SURFACE_BRISTLE_RESPONSE_IDS`, source of truth in the leaf `bristles.ts`); `'pen'`, watercolor and unknown ids return 0; formula unchanged.
- `SOLID_RESPONSE_IDS` untouched (2 ids) and still gates `solidFilm` / `solidDig`.
- Per-stroke `solidPressureSize` record gate (`isSurfaceBristleResponseId`) and attach gate (`isSurfaceBristleResponse(base)`) cover the 8; pen/watercolor/lift none; `isSolidResponseId` retired from brushBridge.ts and index.ts with no remaining non-test source references.
- `Engine.brushRadius` read unchanged; the two laws combine (taper + px addition) for the 6 non-solid surface responses; mouse unchanged; default 50 now applies to all 8.
- Cursor ring + stroke band inherit the addition; tests pin `bristle-round` growth and `'round'`/pen/lift identity.
- Full package + app gate matrix green; skill docs updated; SUMMARY lists the 8 pending live UAT rows with surfaces.
</success_criteria>

<output>
Create `.planning/quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/261221-kwj-SUMMARY.md` when done
</output>
