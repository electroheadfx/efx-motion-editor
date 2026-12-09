---
phase: 261209-rlo
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/bristles.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - app/src/components/physic-paint/view/RightPanelLightTab.tsx
  - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
  - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
autonomous: true
requirements: [261209-rlo]
estimate:
  tokens: 35000
  raw_tokens: 70000
  tasks: 3
  confidence: med
must_haves:
  truths:
    - "The Render tab's Brush & tip section carries an INDEPENDENT row labelled exactly 'Pressure sampling' immediately AFTER Sampling (before Motion blur): a SliderStepper like its neighbours, band 0..5000 (step 1, precision 0, default 500) read from SOLID_TUNING_BANDS, session memory through the ONE aquarelleSolidTuning signal — no record field."
    - "The per-dab sampling law's amplitude source is the NEW bag field, not Pressure size: samplingEff = clamp(Sampling + PressureSampling · t², 0, SOLID_TIP_SAMPLE_MAX), where Sampling = SolidTuning.tipSample (unchanged base), PressureSampling = SolidTuning.tipSamplePressure (0..5000, default 500, sampling units) and t = the SAME real per-dab pen pressure the dynamic-size law reads (stroke.sizePr, 0..1; mouse/trackpad t = 0). Pressure size returns to size-only; solidPressureRadius/SOLID_PRESSURE_SIZE/_MAX and brushRadius are untouched."
    - "Exact-base identities: Pressure sampling 0 returns byte-identical base sampling at every pressure and every Sampling value; a mouse/trackpad paints exactly base; the six other surface responses (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft) and every other id return EXACTLY base under pen pressure."
    - "The artist's calibration point holds: Sampling 1000 + default Pressure sampling 500 at full pen pressure -> 1500 effective sampling (the 800–1500 good band, dose 0.3); the t² rise keeps light pressure near base (0.5 adds 25 %, 0.25 adds 6.25 %)."
    - "ONE pure law, ONE consumer: Engine.bindGather's uTipSample bind feeds this.solidTuning.tipSamplePressure and this.stroke?.sizePr ?? 0; the shader's uTipSample clamp, the S1 union law, the q4m tip heading, edge/opacity, fibers, emboss, the Tip blur and Motion blur rows, the footprint and the hover cursor ring are untouched."
    - "Deterministic and parity-safe for a given bag: the per-dab value derives only from the two bag rows and the recorded stroke.sizePr (set only from the raw sample p at the two existing processInput sites) — same stroke script + same bag -> same value, live and on the bake replay, through the same processInput/bindGather path; no new state, no new record field (the bag is session memory, unchanged by this quick)."
    - "Studio live UAT (human, PENDING in the SUMMARY, never claimed as passed): Solid Bristle, Sampling 1000, Pressure sampling 500 — light pen pressure near base density, full pressure visibly denser along the chip; Pressure sampling 0 identical to today at any pressure and any Sampling; mouse identical; live = re-render/bake; the six other surface responses unchanged."
  artifacts:
    - packages/efx-watercolor/src/playground/bristles.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/solidTuning.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/MediumSettingsPanel.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "bindGather binds uTipSample to solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.tipSamplePressure, this.stroke?.sizePr ?? 0) — the ONE consumer of the ONE law; no second bind"
    - from: app/src/components/physic-paint/view/RightPanelLightTab.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "the new row reads aquarelleSolidTuning.value.tipSamplePressure and writes setAquarelleSolidTuning({ tipSamplePressure: value }) — the same generic band-clamping setter as the other rows; AquarelleCanvasLayer feeds the bag to Engine.setSolidTuning every rAF tick"
    - from: app/src/components/physic-paint/view/RightPanelLightTab.tsx
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "the row's step/min/max/precision come from SOLID_TUNING_BANDS.tipSamplePressure (the ONE band table both setters clamp to and the engine law re-guards)"
---

<objective>
Give Solid Bristle (Medium) an INDEPENDENT Render-tab row "Pressure sampling" that owns the per-dab pen-pressure sampling amplitude: `samplingEff = clamp(tipSample + tipSamplePressure · t², 0, SOLID_TIP_SAMPLE_MAX)`, with `t` = the SAME real per-dab pen pressure the dynamic-size law reads (`stroke.sizePr`), the new row band 0..5000 default 500 in sampling units, and Pressure size returned to size-only.

Purpose: quick 261209-qxd coupled the sampling growth to the Pressure size row (0..500 px, default 200 — only +200 sampling at full pressure, "very poor" for the artist). This quick supersedes that coupling with the artist's own amplitude row: at full pressure Sampling 1000 + default 500 → 1500 effective sampling (the 800–1500 "good sampling" band the artist named, dose 0.3), the t² rise keeps light pressure near base, row 0 is exactly the shipped base, and a mouse adds nothing. The dynamic-size law (solidPressureRadius, Pressure size) is untouched.

Output: the new constants/default/band and bag field in `bristles.ts`, the law re-sourced and the `uTipSample` bind re-fed in `Engine.bindGather`, the new SliderStepper row in `RightPanelLightTab.tsx` (plus the MediumSettingsPanel label-map completeness entry), the re-pinned package and app suites, and the Solid Bristle skill aligned (law text, row name/band/default, SolidTuning 14 → 15, the Render rows list).
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@packages/efx-watercolor/src/playground/bristles.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/solidTuning.test.ts
@packages/efx-watercolor/src/playground/solidMarker.test.ts
@app/src/components/physic-paint/view/RightPanelLightTab.tsx
@app/src/components/physic-paint/view/MediumSettingsPanel.tsx
@app/src/components/physic-paint/view/aquarelleRecordState.ts
@app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
@app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts

Load `Skill("efx-studio-paint")` then `Skill("efx-paint-solid-bristle")` before editing (the one dab law, the SolidTuning bag, the S1 union sampling law and the pressure-size precedent are its laws), and `Skill("efx-paint-parity-cache")` for the bake/determinism contract (live = committed; the replay is the arbiter; never replay strokes to "fix" a render).

Project rules: NEVER run the dev server; NEVER run vitest in watch mode (`vitest run` only); pnpm, not npm. The app resolves `@efxlab/efx-watercolor` from `packages/efx-watercolor/dist`, so run `pnpm --dir packages/efx-watercolor run build` after source edits before the app typecheck AND before the focused app suites (the tests import SOLID_TUNING_BANDS from dist).

Current state at HEAD ba1d539d8 (verified 2026-12-09 — re-locate any anchor that has moved):
- `bristles.ts`: `SolidTuning` interface :375 (tipSample :400, pressureSize :418); sampler constants `SOLID_TIP_BLUR`/`SOLID_TIP_SAMPLE`/`SOLID_TIP_MOTION_BLUR` + `_MAX` :427-436; `SOLID_PRESSURE_SIZE` :452 / `SOLID_PRESSURE_SIZE_MAX` :456; `DEFAULT_SOLID_TUNING` (14 keys, pressureSize :474) :460; `SOLID_TUNING_BANDS` (pressureSize :512) :486; `solidPressureRadius` :535-550; the qxd law `solidTipSampleEffective(brushId, base, pressureSize, pressure)` :576-590 — its growth clamp is `SOLID_PRESSURE_SIZE_MAX` :584-585; module-private `clamp`/`clamp01`.
- `Engine.ts`: `solidTipSampleEffective` in the `./bristles` import :51; `brushRadius` feeds `this.solidTuning.pressureSize` into `solidPressureRadius` :3585 (untouched); sampler-rows comment :4907-4918 (names the qxd coupling); the ONE bind :4921 `gl.uniform1f(p.u.uTipSample!, solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.pressureSize, this.stroke?.sizePr ?? 0));`; `s.sizePr = q.p >= 0` at exactly two sites (the dynamic-size law's real-pressure source).
- `solidTuning.test.ts`: `SolidTuningShape` :50-65; the `BRISTLES` namespace cast :74-104 (law cast :98-103, constants :87-91); `TUNING_KEYS` (14, sorted) :119-134; `SHIPPED_DEFAULTS` :137-153; `SHIPPED_BANDS` :156-179; comment-stripped `ENGINE` const :182; "fourteen keys" test :198; defaults-are-constants test :204-219; band coverage test :221-239 (min ≤ default < max); the qxd law suite :434-542 (exact-base pins :441-453, full-pressure additions :455-461, t² rise :463-468, eight-id gate :470-484, ceilings :486-495, guards :497-511, determinism :513-516, ONE-consumer bind pins :518-541); section header law 5 :28-34.
- `solidMarker.test.ts`: the bindGather slice pin :1086-1112 ("binds the study stamp threshold from the engine tuning bag") — already asserts `solidTipSampleEffective(` and `this.stroke?.sizePr ?? 0`; comments name the qxd coupling; shader pins :954/:969 untouched.
- App: `RightPanelLightTab.tsx` Brush & tip rows :107-161 (Pressure size :109-121, Tip blur :122-134, Sampling :135-147, Motion blur :148-160); `MediumSettingsPanel.tsx` `ROW_LABELS: Record<keyof SolidTuning, string>` :34-55 (compile-critical completeness map — pressureSize :51 is labelled here although the row lives in the Render tab); `aquarelleRecordState.ts` signal `signal<SolidTuning>({ ...DEFAULT_SOLID_TUNING })` :306 and the generic band-clamping `setAquarelleSolidTuning` :314-328 (no per-key list); `AquarelleCanvasLayer.tsx` feeds `engine.setSolidTuning(aquarelleSolidTuning.value)` every tick :391.
- App pins: `physicsPaintRightPanelPaperSingleHome.test.ts` — Render label/labels loop :218-241 (label list includes 'Pressure size', 'Tip blur', 'Sampling', 'Motion blur'; SliderStepper count `toHaveLength(7)` :238-241), linear-band loop over four keys :268-286, label/aria loop :287-290, band equalities :296-299; `physicsPaintRightPanelModuleGate.test.ts` — the same SliderStepper count `toHaveLength(7)` :344-348.
- `Engine.setSolidTuning` :2558-2573 and the app setter both iterate `Object.keys(SOLID_TUNING_BANDS)` — a new band key clamps automatically at both sites; no per-key code.
- Skill `.claude/skills/efx-paint-solid-bristle/SKILL.md`: description "14-value" + the rows list :3; the Pressure-size/sampling coupling sentence :33-37; the law paragraph :93-104 (old amplitude = Pressure size); Live tuning "SolidTuning (14 values)" :138-149 (Render list "Pressure size first, then the three sampler rows"); seams rows :155 and :158.
- The qxd SUMMARY records qxd's UAT as PENDING; this quick supersedes its sampling amplitude source and therefore its sampling UAT rows.

Determinism note (binding for the SUMMARY and the skill): the bag is session memory (live) — `AquarelleCanvasLayer` feeds it every tick; the bake adapter feeds only `setWorkingHeight` (`engineAdapter.ts` :335) and starts from `DEFAULT_SOLID_TUNING`, exactly as the Sampling row and the qxd law already shipped. The law itself is pure: same bag + same recorded script → same value, live and on replay; no new state, no new record field.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The independent Pressure sampling amplitude end-to-end — constants, bag field, re-sourced law, unit pins, and the uTipSample bind</name>
  <files>packages/efx-watercolor/src/playground/bristles.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts</files>
  <reversibility rating="reversible">Pure math constants plus a one-statement uniform-bind change; no shader, no record, no persisted format — git reverts trivially.</reversibility>
  <precondition>The working tree is at the HEAD state described in context: `solidTipSampleEffective` exists with the `pressureSize`-fed amplitude, `DEFAULT_SOLID_TUNING` carries 14 keys, and `Engine.bindGather` binds uTipSample through the law from `this.solidTuning.pressureSize`; if any anchor has moved, re-locate it before editing (the law is edited in place, the bind is replaced in place).</precondition>
  <behavior>
    Write the pins FIRST and watch them fail (RED — the bag field and constants do not exist, so the namespace-cast symbols are undefined and the new pins miss), then implement (GREEN).

    In solidTuning.test.ts:
    - Header: revise law 5 (:28-34) to the rlo law — amplitude = the independent Pressure sampling row (0..5000, default 500), independent of Pressure size; qxd remains the law's origin.
    - SolidTuningShape: add `tipSamplePressure: number`.
    - BRISTLES cast: add `SOLID_TIP_SAMPLE_PRESSURE?: number` and `SOLID_TIP_SAMPLE_PRESSURE_MAX?: number`; the law cast stays positionally typed (rename the third parameter to `samplePressure` in the cast for readability).
    - TUNING_KEYS: insert 'tipSamplePressure' after 'tipSample' (15 keys, sorted); update its comment.
    - SHIPPED_DEFAULTS: add `tipSamplePressure: 500` with a comment naming quick 261209-rlo (the artist's default). SHIPPED_BANDS: add `tipSamplePressure: { min: 0, max: 5000, step: 1, precision: 0 }`.
    - "fourteen keys" test title (:198) → "fifteen keys".
    - defaults-are-constants test (:204-219): add `expect(defaults.tipSamplePressure, 'the Pressure sampling default').toBe(BRISTLES.SOLID_TIP_SAMPLE_PRESSURE)`.
    - Re-pin the qxd law suite (:434-542) against the NEW amplitude source (keep the exact-value, gate, guard and determinism style):
      * pressure 0 returns EXACTLY base: f('bristle-solid', 1000, 500, 0) → 1000 and f('bristle-solid', 1000, 5000, 0) → 1000 (toBe).
      * "Pressure sampling 0 is byte-identical base sampling at every pressure": f('bristle-solid', 1000, 0, p) → 1000 for p in [0, 0.4, 1].
      * At full pressure the added sampling equals the Pressure sampling value: (1000, 500, 1) → 1500 (the artist's calibration point); (1000, 200, 1) → 1200; the shipped rows (0, 500, 1) → 500.
      * t² rise: (1000, 500, 0.5) → 1125; (1000, 500, 0.25) → 1031.25.
      * Gate over the eight other ids ('round', 'bristle-round', 'bristle-acrylic', 'bristle-impasto-soft', 'bristle-impasto-hard', 'bristle-chalk', 'bristle-fiber-soft', 'pen') at (1000, 5000, 1) → exactly 1000.
      * Ceilings: (9900, 500, 1) → 10000; (10000, 5000, 1) → 10000; (-5, 500, 0) → 0; (1000, 6000, 1) → 6000 (6000 reads as the 5000 growth ceiling); (1000, -5, 1) → 1000.
      * Guards: non-finite base reads 0 (visible at pressure 0); non-finite amplitude or pressure reads as the base (mouse semantics); non-finite inputs never yield NaN.
      * Determinism: f('bristle-solid', 1000, 500, 0.73) equals itself.
      * Bind pins (comment-stripped ENGINE): contains 'solidTipSampleEffective('; contains 'this.solidTuning.tipSamplePressure'; does NOT contain the law call fed from the size-row bag field (assert `ENGINE.includes('solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.pressureSize')` is false); `this.stroke?.sizePr ?? 0` count 2; `p.u.uTipSample!` count 1; the old direct-bag bind `gl.uniform1f(p.u.uTipSample!, this.solidTuning.tipSample);` absent; `solidPressureRadius` count 2; `s.sizePr = q.p >= 0` count 2; the shader sDose clamp line still exactly present in BRISTLE_GATHER_SURFACE.

    In solidMarker.test.ts (the bindGather slice pin :1086-1112): add `expectContains(bind, 'gl.uniform1f(p.u.uTipSample!, solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.tipSamplePressure, this.stroke?.sizePr ?? 0));')` (the exact statement) and `expectNotContains(bind, 'this.solidTuning.pressureSize')` (the bind slice no longer references the size-row bag field); update the slice comment to the rlo law (amplitude = the independent Pressure sampling row, 0..5000 default 500; Pressure size is size-only). Keep the uTipBlur / uTipMotionBlur / alpha pins byte-identical.
  </behavior>
  <action>
    In packages/efx-watercolor/src/playground/bristles.ts:
    - Add the sampler-row constants beside SOLID_TIP_MOTION_BLUR_MAX (:436) with a JSDoc naming the law and the units: `SOLID_TIP_SAMPLE_PRESSURE = 500` (the artist's default amplitude in sampling units) and `SOLID_TIP_SAMPLE_PRESSURE_MAX = 5000` (the row's band ceiling).
    - Add `tipSamplePressure: number` to the SolidTuning interface after pressureSize (:418) with a JSDoc: quick 261209-rlo supersedes the qxd Pressure-size coupling — the row is the INDEPENDENT per-dab sampling amplitude (band 0..5000, default 500) consumed by solidTipSampleEffective; 0 disables the addition (byte-identical base); a pressure-less pointer adds nothing; Pressure size stays size-only.
    - DEFAULT_SOLID_TUNING: add `tipSamplePressure: SOLID_TIP_SAMPLE_PRESSURE` (15 keys).
    - SOLID_TUNING_BANDS: add `tipSamplePressure: { min: 0, max: SOLID_TIP_SAMPLE_PRESSURE_MAX, step: 1, precision: 0 }`.
    - solidTipSampleEffective (:576-590): rename the amplitude parameter `pressureSize` → `samplePressure`; clamp the growth to 0..SOLID_TIP_SAMPLE_PRESSURE_MAX (not the size ceiling); keep the finite-guarded base 0..SOLID_TIP_SAMPLE_MAX, the bristle-solid gate, the clamp01 pressure, the early return on growth 0 or p 0 (byte-identity, no arithmetic) and the final Math.min to SOLID_TIP_SAMPLE_MAX. Revise the JSDoc: formula `clamp(base + samplePressure · clamp01(pressure)², 0, SOLID_TIP_SAMPLE_MAX)`; base = the Sampling row; samplePressure = the Pressure sampling row (0..5000, default 500, sampling units) and INDEPENDENT of Pressure size; at full pressure base 1000 + the default 500 → 1500; the t² rise; same gate/identity/guard/determinism text as shipped, with the new source row named; the source pressure is the recorded stroke.sizePr.
    Do NOT modify solidPressureRadius, SOLID_PRESSURE_SIZE, SOLID_PRESSURE_SIZE_MAX, the pressureSize field/band/default, or any other bag key.

    In packages/efx-watercolor/src/playground/Engine.ts: replace the uTipSample bind (:4921) so the law's third argument is `this.solidTuning.tipSamplePressure` (the statement keeps `this.stroke?.sizePr ?? 0` and stays a single line, one bind); update the sampler-rows comment (:4907-4918) to name the rlo law — samplingEff = clamp(base + samplePressure · sizePr², 0, SOLID_TIP_SAMPLE_MAX), base = the Sampling row, samplePressure = the independent Pressure sampling row, bristle-solid only, exactly base at pressure 0 / row 0 / every other response id, Pressure size no longer feeds sampling (its dynamic-size law is untouched), the shader's own clamp and the S1 union law unchanged. Keep new comments free of tokens pinned by the comment-stripped gates (do not restate the removed bind argument sequence).

    Do NOT touch: the two s.sizePr set sites, brushRadius/its pressureSize argument (:3585), the shaders (uTipSample declaration and sDose clamp), the Tip blur and Motion blur binds, the tip-heading law, the edge/opacity/fibers/emboss paths, the six other responses' routing, any record field or capture path, the cursor ring, and index.ts (no app consumer of the law or the new constants; the engine and the unit tests import from './bristles' directly).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build</automated>
    Count gates (comment lines filtered; run against the tree, cwd at the checkout root; positive counts use `>=` — exact-count enforcement lives in the unit pins):
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "export function solidTipSampleEffective"` [HEAD=1 EXPECT>=1 GUARD MUTATION: forking a second law function]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "export const SOLID_TIP_SAMPLE_PRESSURE = 500"` [HEAD=0 EXPECT>=1] (the constant declaration exists; the default value 500 is pinned by the unit tests)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "tipSamplePressure: SOLID_TIP_SAMPLE_PRESSURE,"` [HEAD=0 EXPECT>=1] (the defaults bag consumes the new constant; the band pins the max)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "max: SOLID_TIP_SAMPLE_PRESSURE_MAX"` [HEAD=0 EXPECT>=1]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "tipSamplePressure"` [HEAD=0 EXPECT>=3] (interface, defaults, band)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "pressureSize, 0, SOLID_PRESSURE_SIZE_MAX"` [HEAD=1 EXPECT==0 GUARD MUTATION: the sampling law still clamping to the size ceiling] (the law's growth clamp must read the new constant; the dynamic-size law's own band lines stay)
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/bristles.ts | grep -c "SOLID_PRESSURE_SIZE_MAX"` [HEAD=4 EXPECT>=3 GUARD MUTATION: deleting the size law or its band]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "this.solidTuning.tipSamplePressure"` [HEAD=0 EXPECT>=1]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "solidTipSampleEffective(this.brush.id, this.solidTuning.tipSample, this.solidTuning.pressureSize"` [HEAD=1 EXPECT==0 GUARD MUTATION: the sampling bind still fed by the size row]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "p.u.uTipSample!"` [HEAD=1 EXPECT>=1 GUARD MUTATION: adding a second uTipSample bind]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "this.stroke?.sizePr ?? 0"` [HEAD=2 EXPECT>=2 GUARD MUTATION: rewiring the real-pressure source]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "solidPressureRadius"` [HEAD=2 EXPECT>=2 GUARD MUTATION: folding sampling into the size law]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/Engine.ts | grep -c "s.sizePr = q.p >= 0"` [HEAD=2 EXPECT>=2 GUARD MUTATION: rewiring the real-pressure gate]
    `grep -vE '^\s*(//|\*|/\*)' packages/efx-watercolor/src/playground/shaders.ts | grep -c "float sDose = clamp(uTipSample, 0.0, 5000.0) \* 0.0002;"` [HEAD=1 EXPECT>=1 GUARD MUTATION: editing the shader clamp or the S1 union law]
    HEAD baseline (measured 2026-12-09): the three focused suites are green at HEAD; package check and build green; Engine comment-stripped counts uTipSample bind 1 / pressureSize 2 / sizePr 2; bristles SOLID_PRESSURE_SIZE_MAX 4.
  </verify>
  <done>The bag carries `tipSamplePressure` (default 500, band 0..5000) with the two new constants; the ONE law is fed by the new row and clamps growth to 5000 with exact-base identities at pressure 0 / row 0 / every other id and the 1500 calibration point pinned; the uTipSample bind is the law's only runtime consumer, fed from the new bag field and the stroke's real per-dab sizePr; the marker pin asserts the exact new statement; the three focused suites, package check and build are green; the shader, the dynamic-size law, the sizePr set sites, the sampler-row neighbours and the ring are untouched.</done>
</task>

<task type="auto">
  <name>Task 2: The Render-tab "Pressure sampling" row and its app pins</name>
  <files>app/src/components/physic-paint/view/RightPanelLightTab.tsx, app/src/components/physic-paint/view/MediumSettingsPanel.tsx, app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts, app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts</files>
  <reversibility rating="reversible">One SliderStepper row plus label-map and source-scan pin updates; no store, no persistence — git reverts trivially.</reversibility>
  <precondition>Task 1 is committed and `pnpm --dir packages/efx-watercolor run build` has been run since — the app resolves the package (types and SOLID_TUNING_BANDS) from dist, so the new bag key and band must be in the built artifacts before the app typecheck and the focused app suites can pass.</precondition>
  <action>
    In app/src/components/physic-paint/view/RightPanelLightTab.tsx: add a SliderStepper row labelled exactly "Pressure sampling" (ariaLabel identical) immediately AFTER the Sampling row (:135-147) and BEFORE Motion blur (:148-160), cloning the neighbours' pattern: `value={aquarelleSolidTuning.value.tipSamplePressure}`, `onChange={(value) => setAquarelleSolidTuning({ tipSamplePressure: value })}`, and step/min/max/precision read from `SOLID_TUNING_BANDS.tipSamplePressure` (never retyped bounds); `disabled={props.disabled}`. Update the Brush & tip section comment (:88-106): five rows now; the new row is the INDEPENDENT per-dab sampling amplitude (band 0..5000, default 500, sampling units) consumed through the rlo law by the uTipSample bind — 0 returns exactly the Sampling base, a mouse adds nothing, Pressure size stays size-only (quick 261209-rlo supersedes the qxd coupling).

    In app/src/components/physic-paint/view/MediumSettingsPanel.tsx: add `tipSamplePressure: 'Pressure sampling'` to the ROW_LABELS map (:34-55) with a short comment — labelled for the Record-key completeness only; the row lives in the Render tab (the map is a `Record<keyof SolidTuning, string>`, so the app typecheck fails without it).

    In app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts:
    - The Render label loop (:225-237): add 'Pressure sampling' to the label list.
    - The SliderStepper count (:238-241): `toHaveLength(7)` → `toHaveLength(8)`, comment "the three light rows + the five Brush & tip rows".
    - The linear-band key list (:271): add 'tipSamplePressure' (value/onChange/step/min/max/precision pins ride the same loop).
    - The label/aria loop (:287-290): add 'Pressure sampling'.
    - The band equalities (:296-299): add `expect(SOLID_TUNING_BANDS.tipSamplePressure).toEqual({ min: 0, max: 5000, step: 1, precision: 0 })`.
    - Add an ordering pin in the same describe: the new row sits immediately after Sampling — `body.indexOf('label="Sampling"')` < `body.indexOf('label="Pressure sampling"')` < `body.indexOf('label="Motion blur"')`, and both sit inside the Brush & tip section (after `data-testid="right-panel-brush-tip-section"`). Update the test title to name 261209-rlo.

    In app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts: the SliderStepper count (:344-348): `toHaveLength(7)` → `toHaveLength(8)`, comment "261209-rlo: the five Brush & tip rows (Pressure size first) join the three light rows".

    Do NOT touch: the Pressure size / Tip blur / Motion blur rows' bindings or bands, the Medium panel's ten-row layout (its TUNING_ORDER and sections are the ten scope keys — unchanged), the Light rows, the aquarelleRecordState setter (its generic band loop picks the new key up automatically), the signal's initialisation, any CSS, and the SliderStepper component.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx && pnpm --dir app run typecheck</automated>
    Count gates (comment lines filtered where noted; run against the tree, cwd at the checkout root; positive counts use `>=`):
    `grep -vE '^\s*(//|\*|/\*)' app/src/components/physic-paint/view/RightPanelLightTab.tsx | grep -c 'label="Pressure sampling"'` [HEAD=0 EXPECT>=1]
    `grep -vE '^\s*(//|\*|/\*)' app/src/components/physic-paint/view/RightPanelLightTab.tsx | grep -c "tipSamplePressure"` [HEAD=0 EXPECT>=6] (value, onChange, four band props)
    `grep -vE '^\s*(//|\*|/\*)' app/src/components/physic-paint/view/RightPanelLightTab.tsx | grep -c 'label="Sampling"'` [HEAD=1 EXPECT>=1 GUARD MUTATION: renaming the Sampling row]
    `grep -c "tipSamplePressure: 'Pressure sampling'" app/src/components/physic-paint/view/MediumSettingsPanel.tsx` [HEAD=0 EXPECT>=1]
    `grep -c "tipSamplePressure" app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` [HEAD=0 EXPECT>=2]
    `grep -c "toHaveLength(8)" app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` [HEAD=0 EXPECT>=1]
    `grep -c "toHaveLength(8)" app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` [HEAD=0 EXPECT>=1]
    `grep -c "toHaveLength(7)" app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` [HEAD=2 (one per file) EXPECT==0]
    HEAD baseline (measured 2026-12-09): the focused app suites are green at HEAD; app typecheck green (after a package build).
  </verify>
  <done>The Render tab's Brush & tip section shows five rows — Pressure size, Tip blur, Sampling, Pressure sampling, Motion blur — the new row bound to the new bag field through the ONE signal and the ONE band table, immediately after Sampling; the Medium panel's label map stays complete (Record-key completeness); the two app source-scan suites pin the 8-stepper layout, the new row's linear band, its exact label/aria label and its position; the focused app suites and the app typecheck are green.</done>
</task>

<task type="auto">
  <name>Task 3: Align the Solid Bristle skill, run the full gate sweep, and write the quick SUMMARY</name>
  <files>.claude/skills/efx-paint-solid-bristle/SKILL.md, .planning/quick/261209-rlo-solid-bristle-pressure-sampling-slider/261209-rlo-SUMMARY.md</files>
  <action>
    Update .claude/skills/efx-paint-solid-bristle/SKILL.md, minimal and keyword-rich (no incident narrative):
    - Description (:3): "Tip blur / Sampling / Motion blur rows" → "Tip blur / Sampling / Pressure sampling / Motion blur rows"; "14-value" → "15-value"; add "Pressure sampling" to the Keywords list.
    - The Pressure size paragraph (:20-40): REPLACE the coupling sentence (:33-37, "The same row also scales the Sampling row per dab … size AND density.") — the row is size-only again; the INDEPENDENT Render-tab **Pressure sampling** row (0..5000, default 500) owns the per-dab sampling amplitude (quick 261209-rlo supersedes the qxd coupling); 0 disables the sampling addition and a mouse adds nothing.
    - The tip-sampler law text (:93-104): samplingEff = clamp(base + samplePressure · t², 0, SOLID_TIP_SAMPLE_MAX) — base = the Sampling row; samplePressure = the Pressure sampling row (0..5000, default 500, sampling units, INDEPENDENT of Pressure size); t = the SAME real per-dab pen pressure the dynamic-size law reads (`stroke.sizePr`; mouse/trackpad t = 0); bristle-solid only (the six other surface responses keep base sampling); pressure 0 / Pressure sampling 0 / mouse → exactly base (byte-identical); the t² rise keeps light pressure near base; at full pressure Sampling 1000 + default 500 → 1500 effective; the shader clamp and the S1 union law untouched; the per-dab value derives only from the recorded sample pressure, so live and the bake replay recompute identically (same bag).
    - Live tuning paragraph (:138-149): "SolidTuning (14 values)" → 15 values; the Render tab exposes Pressure size first, then Tip blur, Sampling, **Pressure sampling**, Motion blur (all linear over SOLID_TUNING_BANDS; the bag is session memory — no record fields).
    - Seams: the first row's bristles.ts law list (:155) — extend the parenthetical with `SOLID_TIP_SAMPLE_PRESSURE`/`_MAX`; the Medium Settings sheet row (:158) — the RightPanelLightTab list becomes "Pressure size / Tip blur / Sampling / Pressure sampling / Motion blur".
    Leave the two approved laws' wording (dynamic size, stable heading), the shared-engine rule, the Pen 1B exception and every other section intact; change nothing else.

    Run the full gate sweep from the checkout root and record the results in the SUMMARY:
    1. `pnpm --dir packages/efx-watercolor exec vitest run` (full engine suite — vitest run only, never watch)
    2. `pnpm --dir packages/efx-watercolor run check`
    3. `pnpm --dir packages/efx-watercolor run build`
    4. `pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx`
    5. `pnpm --dir app run typecheck`
    Record the rationale: only two app UI files changed, both covered by the focused suites plus the typecheck; the full app suite is not required for this quick.

    Write `.planning/quick/261209-rlo-solid-bristle-pressure-sampling-slider/261209-rlo-SUMMARY.md` with: the must-haves status table, the changed files, the gate results (including the task-1 and task-2 grep-gate tables with HEAD → after values), the determinism note (the uniform value derives only from the recorded sizePr plus the two bag rows through the existing processInput/bindGather path; no new state; the bag is session memory — the bake starts from DEFAULT_SOLID_TUNING exactly as the Sampling row and qxd already did, unchanged by this quick), a "Relationship to 261209-qxd" section naming it as the dependency this quick revises (its sampling UAT rows are superseded), and the Studio UAT rows marked PENDING (human_needed, user-side, never claimed as passed):
    - Solid Bristle, Sampling 1000, Pressure sampling 500: light pen pressure paints near the base chip density, full pressure visibly denser along the chip (effective 1500).
    - Pressure sampling 0: identical to today at any pen pressure and any Sampling value.
    - Mouse / trackpad: identical to today at any rows.
    - A live stroke equals its re-render/bake (force a re-render and compare; the bag at the shipped defaults, since the bag is session memory).
    - The six other surface responses keep today's sampling under pen pressure.
    - The hover cursor ring is unchanged (it draws the footprint, not the taps).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor run build && pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx && pnpm --dir app run typecheck</automated>
    Count gates (skill doc): `grep -c "Pressure sampling" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=0 EXPECT>=3]; `grep -c "(15 values)" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=0 EXPECT>=1]; `grep -c "(14 values)" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=1 EXPECT==0]; `grep -c "14-value" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=1 EXPECT==0]; `grep -c "SOLID_TIP_SAMPLE_PRESSURE" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=0 EXPECT>=1]; `grep -c "samplePressure" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=0 EXPECT>=1] (the law text names the independent amplitude); `grep -c "solidTipSampleEffective" .claude/skills/efx-paint-solid-bristle/SKILL.md` [HEAD=2 EXPECT>=1 GUARD MUTATION: dropping the law from the skill].
    HEAD baseline (measured 2026-12-09): the full engine suite is green; package check/build green; the focused app suites and app typecheck green.
  </verify>
  <done>The skill states the independent Pressure sampling row and law (formula, band/default, independence from Pressure size, exact-base identities, the 1000+500→1500 calibration, determinism) with SolidTuning at 15 values and the five-row Render list; the full engine suite, package check/build, the focused app suites and app typecheck are green; the SUMMARY records the gate evidence, the qxd relationship and the PENDING Studio UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| pointer/stylus pressure stream -> Stroke.sizePr -> uTipSample uniform | Untrusted device input crosses into a per-dab shader uniform that shapes the surface-response stamp density |
| tuning bag (app signal -> engine setter) -> per-dab composition | Session-tuned row values cross into the per-dab law; a bad value must never poison the uniform |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261209-rlo-01 | Tampering | solidTipSampleEffective <- sample pressure / the two bag rows | low | mitigate | Non-finite guards on base, samplePressure and pressure (NaN/Infinity read as 0/base); base clamped to 0..SOLID_TIP_SAMPLE_MAX and growth to 0..SOLID_TIP_SAMPLE_PRESSURE_MAX inside the law; both setters already clamp every bag key through SOLID_TUNING_BANDS; the unchanged shader re-clamps to 0..5000, so no out-of-band value can reach the sampler. |
| T-261209-rlo-02 | Denial of service | per-dab cost in bindGather | low | accept | The law is O(1) scalar arithmetic (a few Number.isFinite/min/max ops), no allocations, no loops — the per-dab bind cadence is unchanged; one extra row adds no per-dab work beyond one bag field read. |
| T-261209-rlo-SC | Tampering | package installs | low | accept | No dependency is added, removed or updated; only workspace source, two app test files, app UI files and one skill document are edited. |
</threat_model>

<verification>
Run from the repository root (vitest run only, never watch; never start the dev server):

1. Focused package (task 1): `pnpm --dir packages/efx-watercolor exec vitest run src/playground/solidTuning.test.ts src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts`
2. Package gates: `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor run build`
3. Focused app (task 2, after the build): `pnpm --dir app exec vitest run src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/components/physic-paint/view/MediumSettingsPanel.test.tsx` and `pnpm --dir app run typecheck`
4. Full engine suite (task 3): `pnpm --dir packages/efx-watercolor exec vitest run`

Grep gates (HEAD baselines measured 2026-12-09; comment-filtered where noted):
- bristles.ts `export function solidTipSampleEffective` 1 → 1
- bristles.ts `SOLID_TIP_SAMPLE_PRESSURE = 500` 0 → 1; `SOLID_TIP_SAMPLE_PRESSURE_MAX = 5000` 0 → 1; `tipSamplePressure` 0 → 3
- bristles.ts `SOLID_PRESSURE_SIZE_MAX` 4 → 3 (the sampling law stops clamping to the size ceiling; the size law and its band stay)
- Engine.ts `this.solidTuning.tipSamplePressure` 0 → 1; `this.solidTuning.pressureSize` 2 → 1 (brushRadius only); `p.u.uTipSample!` 1 → 1; `this.stroke?.sizePr ?? 0` 2 → 2; `solidPressureRadius` 2 → 2; `s.sizePr = q.p >= 0` 2 → 2
- shaders.ts sDose clamp line 1 → 1
- RightPanelLightTab.tsx `label="Pressure sampling"` 0 → 1; `tipSamplePressure` 0 → 6; `label="Sampling"` 1 → 1
- MediumSettingsPanel.tsx `tipSamplePressure: 'Pressure sampling'` 0 → 1
- PaperSingleHome / ModuleGate `toHaveLength(7)` 2 → 0; `toHaveLength(8)` 0 → 2
- SKILL.md `Pressure sampling` 0 → >= 3; `(15 values)` 0 → 1; `(14 values)` 1 → 0; `14-value` 1 → 0; `SOLID_TIP_SAMPLE_PRESSURE` 0 → >= 1

No new pixel probe is added: the change is a per-dab uniform VALUE whose pixel judgment is the Studio UAT row (the paint family's "a law change shown in a probe or a live UAT row" gate is satisfied by the live row). The committed tipLaw probe cells run on bristle-round, which the 'bristle-solid' gate leaves byte-identical, and the probe baselines contain no bristle-solid capture; determinism/parity is by construction — the value derives only from the two bag rows and the recorded sample pressure at the two existing sizePr sites, so live and the bake replay (same bag) bind the same per-dab number.

Studio UAT (artist, user-side — PENDING rows in the SUMMARY, never claimed as passed):
- Solid Bristle, Sampling 1000, Pressure sampling 500: light pen pressure paints near the base density, full pressure visibly denser along the chip (effective 1500).
- Pressure sampling 0: identical to today at any pen pressure and any Sampling value.
- Mouse/trackpad: identical to today at any rows.
- Live stroke equals its re-render/bake (bag at the shipped defaults — the bag is session memory).
- The six other surface responses unchanged under pen pressure; the hover cursor ring unchanged.
</verification>

<success_criteria>
- An INDEPENDENT "Pressure sampling" row (label exact, band 0..5000, default 500, step 1, precision 0) sits immediately after Sampling in Render > Brush & tip, bound through aquarelleSolidTuning with no record field; the Medium panel label map stays complete.
- The ONE law implements clamp(tipSample + tipSamplePressure · clamp01(t)², 0, SOLID_TIP_SAMPLE_MAX), gated to 'bristle-solid', with exact-base identities pinned at pressure 0 / row 0 / every other response id, the 1000+500→1500 calibration point, the t² rise and the growth ceiling 5000.
- Engine.bindGather's uTipSample bind is the law's only runtime consumer, fed from this.solidTuning.tipSamplePressure and this.stroke?.sizePr ?? 0; Pressure size returns to size-only (brushRadius untouched); deterministic and parity-safe for a given bag (no new state, no record field).
- The shader (uTipSample clamp, S1 union law), the dynamic-size law, the footprint, the q4m tip-heading law, edge/opacity, fibers, emboss, the Tip blur and Motion blur rows, the cursor ring and the six other surface responses are untouched — pinned by the unchanged guards and the updated marker pin.
- Focused package suites, the full engine suite, package check/build, the focused app suites and app typecheck are green; the skill documents the new row and law (15-value bag); the SUMMARY records the gate evidence, the qxd relationship and the PENDING Studio UAT rows.
</success_criteria>

<output>
Create `.planning/quick/261209-rlo-solid-bristle-pressure-sampling-slider/261209-rlo-SUMMARY.md` when done
</output>
