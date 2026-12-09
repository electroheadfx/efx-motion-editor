---
phase: 261209-ndg
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
  - app/src/components/physic-paint/view/RightPanelLightTab.tsx
  - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  - packages/efx-watercolor/src/playground/index.ts
  - app/src/components/physic-paint/engine/aquarelleFootprint.ts
  - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
  - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261209-ndg-medium-bristle-has-no-pen-pressure-manag/261209-ndg-SUMMARY.md
autonomous: true
requirements: [261209-ndg]
estimate:
  tokens: 30000
  raw_tokens: 60000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Render > Brush & tip shows a fourth row, Pressure size, FIRST in the section (above Tip blur), a LINEAR SliderStepper 0..100 (step 1, precision 0, default 0) whose bounds come from SOLID_TUNING_BANDS.pressureSize and whose value rides the existing aquarelleSolidTuning signal — no new state, no record field."
    - "With the row at its shipped default 0 the engine footprint is byte-identical: solidPressureFactor returns exactly 1, so every existing session and every other response paints exactly as at HEAD (the preset's pressureSize exponent stays 0, the concentration and film stay pressure-free, the sampler/motif law is untouched)."
    - "For bristle-solid only, at amount v (0..100) and pen pressure p the footprint is base · (1 − (v/100)·(1 − p)): full pressure always paints the Size-set base (the top bar's full-pressure number stays true), lighter pressure tapers by up to v percent; the factor is exactly 1 for every other response id, so no response double-counts its own pressureSize exponent."
    - "The cursor ring uses the SAME exported factor the engine uses (one law, two consumers): the ring's radius is the local brush-law radius times solidPressureFactor(brush.id, pressureSize, pressure), with the water branch's ×1.3 composed on top; omitting the input keeps the shipped ring."
    - "The law is live-only session memory: Engine.setSolidTuning auto-covers the new key through the band loop, the app setter clamps it through the same table, the per-tick feed reaches the engine, and nothing serializes it or feeds the bake engine — the artist picks a value in Studio UAT and a follow-up quick bakes it."
    - "Studio live UAT is PENDING (human_needed, user-side): row present first in Brush & tip; 0 unchanged; 50 tapers light strokes while preserving the motif character; 100 safe at zero pressure (dab floors, no hang); ring matches the painted footprint; live stroke = committed stroke on pen-up; undo one step."
  artifacts:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/index.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidMotif.test.ts
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
    - app/src/components/physic-paint/engine/aquarelleFootprint.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .planning/quick/261209-ndg-medium-bristle-has-no-pen-pressure-manag/261209-ndg-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "Engine.brushRadius multiplies its shipped radius by solidPressureFactor(b.id, this.solidTuning.pressureSize, pr) — the ONE law, returning exactly 1 for every id but bristle-solid"
    - from: app/src/components/physic-paint/view/RightPanelLightTab.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "the row reads aquarelleSolidTuning.value.pressureSize and commits setAquarelleSolidTuning({ pressureSize: value }) — the existing finite-guarded, band-clamped, compare-then-write setter"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: packages/efx-watercolor/src/playground/index.ts
      via: "the cursor passes aquarelleSolidTuning.value.pressureSize into aquarelleFootprintFor, whose radius multiplies the package-root solidPressureFactor — the engine and the ring can never drift"
    - from: app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "the per-tick engine.setSolidTuning(aquarelleSolidTuning.value) feed already carries the new key to the engine bag (the band loop covers it automatically)"
---

<objective>
Give the Medium / Solid Bristle response pen-pressure management on the brush footprint: add the artist's Render-tab "Pressure size" option — the percentage of the full-pressure radius the footprint may lose as pen pressure falls to zero — implemented as ONE factor law multiplying Engine.brushRadius for bristle-solid only.

Purpose: the artist's request (2026-12-09) — "Medium/Bristle has no pen pressure management on brush size; add it and maybe a Render tab option for the pressure variation from the base value." The Solid Bristle preset pinned its pressureSize exponent to 0 (the 261206-gjh "I have to press very hard" fix), so today every pressure paints the same footprint. The new row restores a controlled, artist-chosen taper WITHOUT re-introducing the nonlinear exponent that caused the report: the full-pressure base is always the Size-set footprint, and the taper is a linear percentage below it.

The law (D-1): `factor = 1 − (v/100) · (1 − clamp01(p))`, where v = SolidTuning.pressureSize (band 0..100, step 1, precision 0, default SOLID_PRESSURE_SIZE = 0, ceiling SOLID_PRESSURE_SIZE_MAX = 100) and p = pen pressure. Full pressure (p = 1) always paints the base; zero pressure loses v percent. v = 0 returns exactly 1. The factor is exactly 1 for every response id except 'bristle-solid' (D-2, G-1).

Source audit:
- GOAL (quick 261209-ndg description): pressure → brush size for the Medium/Bristle (Solid Bristle) response, exposed as a Render-tab option expressing the pressure variation from the base value — COVERED by tasks 1–2.
- REQ (261209-ndg): the factor law + bag row + band + both consumers + the pin updates — COVERED by tasks 1–3.
- RESEARCH: no RESEARCH.md (quick mode, no research phase). Ground truth is live reading: bristles.ts (SolidTuning 375-410, DEFAULT 439-453, SOLID_TUNING_BANDS 464-486, clamp/clamp01 657-658), Engine.ts (brushRadius 3541-3546, setSolidTuning 2547-2562, solidFilm 3840 / conc 3856), brushes.ts (BASE 394-400, ACRYLIC_RESPONSE_PHYSICS 459, bristle-solid 739-745), RightPanelLightTab.tsx (Brush & tip section 97-138), aquarelleFootprint.ts (input 36-56, local brushRadius 124-128, caller 151-180), AquarelleCanvasLayer.tsx (cursor 189-199, feed 367), the three pin suites, and the paint skill. No open items.
- CONTEXT: quick-full guardrails G-1..G-4 — every item maps to a task or a verification step; no gaps. API-coverage checkpoint: not detected (no external API). Assumption-delta: no identity-model change (one session scalar on the existing session bag, no record field, no serialization) — nothing to model.

Guardrails (hard):
- G-1 Solid-Bristle-only. The factor is gated on the brush id 'bristle-solid'; the six other surface responses keep their own BrushPreset.pressureSize exponents untouched — the factor must never stack on them.
- G-2 Byte-identical default, untouched paint. Default 0 (early return exactly 1); no shader, uniform, gather, sampler, ink-concentration or film change; the preset exponent stays 0; the 261206-q3u motif/sampler law and its pins survive unchanged (only comments scoped).
- G-3 Session memory only. One signal (aquarelleSolidTuning), one band table (SOLID_TUNING_BANDS), both existing setters clamp; no record field, no serialization, not fed to the bake engine. The artist tunes live first; a follow-up quick bakes the chosen default.
- G-4 Process. `vitest run` only (never watch), no dev server (the user runs it), no push. Studio live UAT is user-side and stays PENDING (human_needed) in the SUMMARY.

Decision trace:
- D-1 The factor form `1 − (v/100)(1 − p)` because the artist asked for "pressure variation from the base value": p = 1 is exactly the base (the top bar's full-pressure footprint), p = 0 loses v percent. The same law covers "no management" (v = 0) and full taper (v = 100).
- D-2 ONE exported pure helper, solidPressureFactor(brushId, amount, pressure), because three consumers read one law (the same "one law" contract as aquarelleFootprint): Engine.brushRadius and the app cursor mirror import it; the bake path does not receive session tuning (existing, accepted limitation — not expanded).
- D-3 The row rides the existing SolidTuning plumbing end-to-end: one interface key, one constant pair, one band row, one multiply in brushRadius, one SliderStepper. The app setter and Engine.setSolidTuning iterate SOLID_TUNING_BANDS, so the new key is covered with no setter edits.
- D-4 No single cross-package tracer: the package bag key must land (and dist rebuild) before the app row can typecheck, and an end-to-end task spanning both count-pin suites would touch six files and leave a suite red mid-flight (the >5-file rule and the always-green rule). The plan is three vertical slices — engine law (leading tracer, proven through the real setter → radius path), panel row, cursor mirror — each green on its own verify.
- D-5 The paint skill's current absolute prohibition on a pressure term is superseded by this artist decision; the skill, the panel comments and the motif comment are updated in the same quick so no doc contradicts the shipped law.

Output: a "Pressure size" Render-tab row driving one Solid-Bristle-only footprint factor through the engine and the cursor ring, byte-identical at the shipped default, with updated pins and the paint skill aligned. Studio live UAT — row presence, 0 unchanged, 50 taper, 100 safety, ring match — is user-side and stays PENDING in the SUMMARY.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/index.ts
@packages/efx-watercolor/src/playground/solidTuning.test.ts
@packages/efx-watercolor/src/playground/solidMotif.test.ts
@app/src/components/physic-paint/view/RightPanelLightTab.tsx
@app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
@app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
@app/src/components/physic-paint/view/aquarelleRecordState.ts
@app/src/components/physic-paint/engine/aquarelleFootprint.ts
@app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
@app/src/components/physic-paint/engine/aquarelleFootprint.test.ts

Load Skill("efx-studio-paint") before touching the Solid Bristle law, its comments or the skill doc — the pressure factor is a footprint-only scalar and must not drift into the concentration, film or sampler laws. Load Skill("efx-preact-reactivity") before editing the panel row and the cursor (direct signal reads, the existing idempotent setters — no useState, no render-body signal writes).

Build dependency: app tests and app typecheck resolve @efxlab/efx-watercolor from packages/efx-watercolor/dist (app/vitest.config.ts has no aliases). Run `pnpm --dir packages/efx-watercolor run build` after every package src edit before the app checks.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The pressure-size law end-to-end — bag key, band, one factor helper, and the engine footprint multiply</name>
  <files>packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/solidMotif.test.ts</files>
  <reversibility rating="reversible">One session-memory scalar on the existing tuning bag with a default of 0 that returns exactly 1; no persisted format, no shader, git reverts trivially.</reversibility>
  <behavior>
    Write the pins FIRST and watch them fail (RED), then implement (GREEN), in solidTuning.test.ts (the suite's namespace-cast idiom keeps a not-yet-exported symbol a per-test failure):
    - Shape and table: SolidTuningShape gains pressureSize: number; TUNING_KEYS gains 'pressureSize' (the 14 keys, sorted); SHIPPED_DEFAULTS gains pressureSize: 0; SHIPPED_BANDS gains pressureSize: { min: 0, max: 100, step: 1, precision: 0 }; the defaults-are-constants test gains `expect(defaults.pressureSize).toBe(BRISTLES.SOLID_PRESSURE_SIZE)`; the key-set title reads fourteen keys.
    - Direct factor pins (extend the BRISTLES namespace cast with `solidPressureFactor?: (brushId: string, amount: number, pressure: number) => number` and `SOLID_PRESSURE_SIZE?: number`):
      1. At the shipped default the factor is exactly 1 (toBe) for pressure 0, 0.4 and 1 — byte-identical.
      2. Linear taper: amount 50 gives 0.5 at pressure 0, 0.7 at 0.4, and exactly 1 (toBe) at pressure 1; amount 100 gives 0.4 at pressure 0.4 (1 − 1·(1 − 0.4)).
      3. Inert for every other response id: 'round', 'bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-chalk', 'bristle-fiber-soft', 'pen' at amount 100 / pressure 0.4 are exactly 1 (toBe).
      4. Guards: amount 150 equals the amount-100 result; amount −5 and a NaN amount are exactly 1; a NaN pressure with amount 50 reads as pressure 0 (0.5).
    - Engine pins (prototype-seeded, the engineTraceSpacing precedent): an Object.create(WatercolorEngine.prototype) harness seeded with params { size }, brush = buildBrush of the bristle-solid preset (import BRUSH_PRESETS / buildBrush from './brushes') and a spread copy of DEFAULT_SOLID_TUNING; drive the bag through the REAL engine.setSolidTuning({ pressureSize: v }) (end-to-end: proposal → band clamp → bag → radius):
      5. v = 0: brushRadius(0, 0, 1) and brushRadius(0.4, 0, 1) equal the shipped literal (size[1] · sizeMult · 0.8, since the preset exponent is 0).
      6. v = 50: brushRadius(0.4, 0, 1) ≈ shipped × 0.7, brushRadius(1, 0, 1) ≈ shipped.
      7. Auto-coverage and clamp through the setter: setSolidTuning({ pressureSize: 150 }) stores 100 and redraws once; a same-value proposal is a no-op.
      8. Inert on another brush: the bristle-round preset with the bag at 100 still equals its own literal (size[0] + Δ·pr^pressureSize) · sizeMult · 0.8.
    - Structural pin over the existing comment-stripped ENGINE source: it contains the call `solidPressureFactor(b.id, this.solidTuning.pressureSize, pr)` and still contains the conc gate `solidFilm ? 1 : 0.4 + 0.6 * pr` (the paint is untouched).
  </behavior>
  <action>
    In bristles.ts add the SOLID_PRESSURE_SIZE = 0 and SOLID_PRESSURE_SIZE_MAX = 100 constants with comments naming the artist decision (2026-12-09, quick 261209-ndg), add `pressureSize: number` as the last SolidTuning interface key with a JSDoc block (the Solid-Bristle-only footprint taper: percent of the full-pressure radius lost as pressure falls to 0; 0 = shipped byte-identical; 100 = the factor reaches 0 at zero pressure, kept safe by the engine's dab floors; band 0..100), add `pressureSize: SOLID_PRESSURE_SIZE` to DEFAULT_SOLID_TUNING and `pressureSize: { min: 0, max: SOLID_PRESSURE_SIZE_MAX, step: 1, precision: 0 }` to SOLID_TUNING_BANDS with a comment, then add the ONE exported helper after the band table: `export function solidPressureFactor(brushId: string, amount: number, pressure: number): number` returning exactly 1 unless brushId === 'bristle-solid'; otherwise v = clamp01(finite amount ? amount/100 : 0), early-return exactly 1 when v === 0, p = clamp01(finite pressure ? pressure : 0), return 1 − v·(1 − p). Document that full pressure always paints the base and that the gate prevents stacking on the other responses' own pressureSize exponents.
    In Engine.ts import solidPressureFactor in the existing './bristles' import block and multiply the returned radius in brushRadius by `solidPressureFactor(b.id, this.solidTuning.pressureSize, pr)` as the LAST factor (after · sizeMult · 0.8), with a one-line comment. Do not touch radius(), the conc gate, reliefAmount, the dab amount, the gathers, the shaders, the uniforms or the sampler laws.
    In solidTuning.test.ts apply the behavior block: update the header laws comment, the shape/keys/defaults/bands and add the new describe with the direct, engine and structural pins (new imports: BRUSH_PRESETS, buildBrush and the Brush type from './brushes'; keep the WatercolorEngine import). In solidMotif.test.ts reword ONLY the describe title and its comment so the preset-exponent/contact-gate claim is scoped and the new Solid-Bristle-only footprint row is named; the four preset pins (pressureSize 0, speedThin 0, pressureLink 0, speedLink 0) and every value stay byte-identical.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMotif.test.ts && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build</automated>
    Count gates (comment lines filtered; run against the tree): `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "solidPressureFactor"` [HEAD=0 EXPECT==2] (the import + the call); `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "pressureSize"` [HEAD=0 EXPECT==3] (interface key, defaults entry, band row); `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "solidFilm ? 1 : 0.4 + 0.6 \* pr"` [HEAD=1 EXPECT==1 GUARD MUTATION: the solidTuning.test.ts structural pin — any edit to the solidFilm conc expression in Engine.ts turns it red] (regression guard: the conc gate untouched); `grep -c "already ignores pressure and speed elsewhere" packages/efx-watercolor/src/playground/solidMotif.test.ts` [HEAD=1 EXPECT==0] (unfiltered: the claim lives in a comment/describe and is the target). HEAD baseline (measured): solidTuning.test.ts 25 tests and solidMotif.test.ts 9 tests pass (34 total); package check green.
  </verify>
  <done>The SolidTuning bag carries pressureSize (default 0, band 0..100, one band table), solidPressureFactor is exported and pinned, Engine.brushRadius multiplies by it last, the bag value travels through the real setSolidTuning, v = 0 is exactly 1 (byte-identical) and non-solid ids are inert, the conc gate and the preset exponent are untouched, the motif comment is scoped, and the focused suites plus check and build are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: The Render tab row — Pressure size first in Brush & tip, linear over its band, signal-fed</name>
  <files>app/src/components/physic-paint/view/RightPanelLightTab.tsx, app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts, app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts</files>
  <behavior>
    Extend the RED pins before the implementation:
    - physicsPaintRightPanelPaperSingleHome.test.ts: the label list gains 'Pressure size'; the <SliderStepper count goes 6 → 7 with the message "the three light rows + the four Brush & tip rows"; the onChange={ count goes 6 → 7 with the message reading four Brush & tip rows (the onCommit count stays exactly 3 — the new row is a live onChange row like the sampler rows, never a document commit); the label/ariaLabel loops and the linear-mapping key loop gain 'Pressure size' / 'pressureSize'; the band literal pin gains `expect(SOLID_TUNING_BANDS.pressureSize).toEqual({ min: 0, max: 100, step: 1, precision: 0 })`; the section-order pins additionally require the Brush & tip header before label="Pressure size" and label="Pressure size" before label="Tip blur"; the stale "three sampler rows" comments read four Brush & tip rows and the mapping test title names both quicks (261208-h8g / 261209-ndg).
    - physicsPaintRightPanelModuleGate.test.ts: the light-tab <SliderStepper pin goes 6 → 7 with its message reading the four Brush & tip rows.
  </behavior>
  <action>
    In RightPanelLightTab.tsx insert the new row as the FIRST row inside data-testid="right-panel-brush-tip-section" — directly after the RuleSectionHeader, before the Tip blur row — using the existing idiom: SliderStepper studioBar, label and ariaLabel "Pressure size", value={aquarelleSolidTuning.value.pressureSize}, onChange={(value) => setAquarelleSolidTuning({ pressureSize: value })}, step/min/max/precision from SOLID_TUNING_BANDS.pressureSize, disabled={props.disabled}, no onCommit, no new state or hook, no import change (every symbol is already imported). Rewrite the section block comment to the final law: four rows — Pressure size scales the Solid Bristle footprint from its full-pressure base (0..100 % taper, default 0 = shipped, inert on every other response because their own pressure exponents already own their taper), then the three sampler rows (Tip blur pre-filters the mask, Sampling multiplies the along-stroke repetition, Motion blur is the directional blur); all linear over SOLID_TUNING_BANDS, all session memory through the one solid-tuning signal. Do not change the three light rows or any value. In the two test files apply the behavior block (labels, counts, key loops, band literal, ordering), leaving the light rows' onCommit pins untouched.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts</automated>
    Count gates: `grep -c 'label="Pressure size"' app/src/components/physic-paint/view/RightPanelLightTab.tsx` [HEAD=0 EXPECT==1]; `grep -c "toHaveLength(6)" app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` [HEAD=2 EXPECT==0]; `grep -c "toHaveLength(6)" app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` [HEAD=1 EXPECT==0]. HEAD baseline (measured): both suites green with 6 SliderSteppers / 6 onChange / 3 onCommit; app typecheck green against the task-1 dist.
  </verify>
  <done>Render > Brush & tip shows Pressure size as the first row, 0..100 linear over SOLID_TUNING_BANDS.pressureSize, default 0, committing through the existing signal setter; the panel suites pin 7 SliderSteppers, 7 onChange, 3 onCommit, the band literal and the section ordering; app typecheck and both focused suites are green.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: The cursor mirror — one exported factor through the package root, the ring and the footprint pins; align the paint skill</name>
  <files>packages/efx-watercolor/src/playground/index.ts, app/src/components/physic-paint/engine/aquarelleFootprint.ts, app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx, app/src/components/physic-paint/engine/aquarelleFootprint.test.ts, .claude/skills/efx-studio-paint/SKILL.md</files>
  <behavior>
    Write the pins FIRST in aquarelleFootprint.test.ts (reduce them with the existing fp() helper, whose extra spread already accepts the new optional input) and watch them fail (RED — the helper is not yet exported from the package root, and the factor is not yet applied):
    - Inert default: fp('brush', 'bristle-solid') and fp('brush', 'bristle-solid', { pressureSize: 0 }) equal the shipped literal radius (size[0] + Δ·pr^pressureSize) · sizeMult · 0.8 at pressure 0.4 — byte-inert.
    - Solid taper: { pressureSize: 50, pressure: 0.4 } ≈ shipped × 0.7; { pressureSize: 50, pressure: 1 } equals shipped; { pressureSize: 100, pressure: 0.4 } ≈ shipped × 0.4 (1 − 1·(1 − 0.4)); { pressureSize: 100, pressure: 0 } is 0.
    - Non-solid inert: 'round' and 'bristle-round' at { pressureSize: 100, pressure: 0.4 } equal their own shipped literal.
    - Water composition: fp('water', 'bristle-solid', { pressureSize: 50, pressure: 0.4 }) equals fp('brush', 'bristle-solid', { pressureSize: 50, pressure: 0.4 }) × 1.3.
    - One law: the same footprint equals the shipped literal × solidPressureFactor('bristle-solid', 50, 0.4) imported from '@efxlab/efx-watercolor' (the app and the engine share the exported helper — the existing vi.mock spreads the actual module, so the helper resolves through it).
  </behavior>
  <action>
    In packages/efx-watercolor/src/playground/index.ts add solidPressureFactor to the bristles export line (DEFAULT_SOLID_TUNING, SOLID_TUNING_BANDS, solidPressureFactor) and extend the comment: the ONE Solid Bristle pressure-size factor, shared by the engine and the app cursor mirror. In app/src/components/physic-paint/engine/aquarelleFootprint.ts import solidPressureFactor from '@efxlab/efx-watercolor', add the optional `pressureSize?: number` field to AquarelleFootprintInput with a JSDoc block (the Render-tab Pressure size row, 0..100 %, Solid Bristle only; undefined/0 = shipped; full pressure always the base), multiply the local brush-radius result by solidPressureFactor(brush.id, input.pressureSize ?? 0, input.pressure) inside aquarelleFootprintFor (the water branch's ×1.3 composes on the factored radius, matching Engine.radius order), and extend the module header comment to name the factor as part of the mirrored law. Do not apply it to the pen or lift branches (the engine's radius does not use brushRadius there). In AquarelleCanvasLayer.tsx pass `pressureSize: aquarelleSolidTuning.value.pressureSize` inside the AquarelleBrushCursor aquarelleFootprintFor call with a one-line comment (261209-ndg) — the ring must shrink with the row at the hover pressure. Apply the behavior block pins in aquarelleFootprint.test.ts.
    In .claude/skills/efx-studio-paint/SKILL.md update three statements and nothing else: (a) the Solid Bristle pressure sentence — replace the absolute prohibition with the artist's 2026-12-09 decision (the preset exponent stays 0 and the ink concentration and film stay pressure-free; the Render tab's Pressure size row adds an OPTIONAL Solid-Bristle-only footprint taper from the full-pressure base, 0..100 %, 0 = shipped byte-identical, full pressure always the Size-set base); (b) the Live tuning paragraph — the bag now has fourteen values and the Render tab exposes Pressure size first, then the three sampler rows (linear over SOLID_TUNING_BANDS; live on every surface response, Pressure size scaling the Solid Bristle footprint only); (c) leave the Solid Bristle laws gate command unchanged (solidTuning.test.ts already carries the new law pins).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir app run typecheck && pnpm --dir app exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts</automated>
    Count gates: `grep -vE '^\s*(//|\*|/\*)' app/src/components/physic-paint/engine/aquarelleFootprint.ts | grep -c "solidPressureFactor"` [HEAD=0 EXPECT==2] (import + call); `grep -c "solidPressureFactor" packages/efx-watercolor/src/playground/index.ts` [HEAD=0 EXPECT==1]; `grep -c "pressureSize: aquarelleSolidTuning.value.pressureSize" app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` [HEAD=0 EXPECT==1]; skill doc: `grep -c "add a pressure term" .claude/skills/efx-studio-paint/SKILL.md` [HEAD=1 EXPECT==0], `grep -c "13 values" .claude/skills/efx-studio-paint/SKILL.md` [HEAD=1 EXPECT==0], `grep -c "exposes Tip blur / Sampling / Motion blur" .claude/skills/efx-studio-paint/SKILL.md` [HEAD=1 EXPECT==0], `grep -c "Pressure size" .claude/skills/efx-studio-paint/SKILL.md` [HEAD=0 EXPECT==2], `grep -c "14 values" .claude/skills/efx-studio-paint/SKILL.md` [HEAD=0 EXPECT==1]. HEAD baseline (measured): the footprint suite is green and app typecheck passes against the task-2 dist.
  </verify>
  <done>The package root exports solidPressureFactor; aquarelleFootprintFor accepts the optional pressureSize and multiplies by the shared helper (inert at undefined/0, water composes ×1.3, pen/lift untouched); the cursor passes the live bag value so the ring matches the painted footprint; the footprint pins prove the one-law contract; the paint skill documents the artist's decision, the fourteen-value bag and the four-row Render tab; build, check, app typecheck and the focused suite are green.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Render tab slider → tuning signal → Engine bag → footprint radius | User-driven numeric input crosses from the panel into engine state that shapes every stamp |
| package root → app cursor mirror | The cursor imports the factor helper from dist; a stale or divergent copy would desynchronise the ring from the paint |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261209-ndg-01 | Tampering | RightPanelLightTab row → setAquarelleSolidTuning / Engine.setSolidTuning → solidPressureFactor | low | mitigate | Both setters finite-guard and clamp to SOLID_TUNING_BANDS (0..100), and the helper clamps amount and pressure with clamp01 (NaN amount reads 0, NaN pressure reads 0) — no out-of-band factor can reach the radius. |
| T-261209-ndg-02 | Denial of service | collapsed footprint at 100 % taper with near-zero pressure feeding the dab loop | medium | mitigate | The engine's existing floors absorb r → 0: trace() clamps the fine spacing at 1e-5 and the dab count to 1..48, beginBristles floors the half-width at 1 texel, bristleTravel divides by max(2r·dh, 1e-3), and engineTraceSpacing.test.ts's MAX_DABS recorder fails fast on a runaway loop; the new pins exercise the factor-0 extreme. |
| T-261209-ndg-03 | Tampering | engine vs cursor mirror drift | low | mitigate | ONE exported pure helper consumed by both sides plus pins that the cursor radius equals shipped × the package-root helper for the same inputs; the barrel export is the single import surface. |
| T-261209-ndg-SC | Tampering | package installs | low | accept | No dependency is added or updated; the quick edits existing workspace-package source only. |
</threat_model>

<verification>
Run from the repository root (the engine build is local and uncommitted; the app resolves the package from dist):

1. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite)
2. `pnpm --dir packages/efx-watercolor run check`
3. `pnpm --dir packages/efx-watercolor run build`
4. `pnpm --dir app run typecheck`
5. `pnpm --dir app exec vitest run` (full app suite — `vitest run` only, never watch)

Focused regression set if a full run is interrupted: solidTuning.test.ts, solidMotif.test.ts, physicsPaintRightPanelPaperSingleHome.test.ts, physicsPaintRightPanelModuleGate.test.ts, aquarelleFootprint.test.ts.

Grep gates (HEAD baselines recorded in each task): Engine "solidPressureFactor" 0→2; bristles "pressureSize" 0→3; Engine conc literal 1→1; solidMotif claim 1→0; light tab label 0→1; single-home toHaveLength(6) 2→0; module-gate toHaveLength(6) 1→0; index.ts helper 0→1; footprint helper 0→2; cursor pressureSize line 0→1; SKILL.md "add a pressure term" 1→0, "13 values" 1→0, "exposes Tip blur / Sampling / Motion blur" 1→0, "Pressure size" 0→2, "14 values" 0→1.

Studio UAT (artist, user-side — record as PENDING rows in the SUMMARY, never claim as passed):
- Full Studio relaunch with a Solid Bristle stroke: Render > Brush & tip shows Pressure size as the first row; it runs 0..100 linearly.
- With the row at 0, painting is byte-identical to the previous build.
- At 50, light strokes taper visibly while full-pressure strokes match the Size-set base and the motif character (broken hair lanes, dry edge) is preserved.
- At 100, zero-pressure contact approaches the minimum without a hang or an error (the dab floors hold).
- The cursor ring shrinks with the row at hover pressure and matches the painted footprint; live stroke = committed stroke on pen-up; undo is one step.
- The artist picks the value to bake; until then the default stays 0 and nothing is serialized.
</verification>

<success_criteria>
- The SolidTuning bag has pressureSize (0..100, step 1, precision 0, default 0) in the ONE band table; both existing setters cover it with no setter edits.
- solidPressureFactor is the one exported law: exactly 1 at v = 0 and for every non-bristle-solid id; 1 − (v/100)(1 − p) otherwise.
- Engine.brushRadius multiplies by the factor last; concentration, film, relief, gathers, shaders, uniforms and the sampler/ink laws are untouched; the preset exponent stays 0.
- Render > Brush & tip shows Pressure size first, linear over its band, committing through the one signal with no onCommit and no new state.
- The cursor ring and aquarelleFootprintFor use the same package-root helper; pen and lift remain unfactored; water composes ×1.3.
- The pins follow: solidTuning (14 keys, defaults, bands, the factor and engine laws), solidMotif (scoped comment only), the two panel suites (7/7/3 counts, band literal, ordering), aquarelleFootprint (default inert, taper, water composition, one-law).
- Package check/build, app typecheck and the full package + app suites are green; the SUMMARY records the pending Studio UAT rows and the tune-then-bake follow-up.
</success_criteria>

<output>
Create `.planning/quick/261209-ndg-medium-bristle-has-no-pen-pressure-manag/261209-ndg-SUMMARY.md` when done
</output>
