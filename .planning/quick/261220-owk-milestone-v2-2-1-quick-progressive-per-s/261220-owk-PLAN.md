---
phase: 261220-owk
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/mediums.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/params.test.ts
  - packages/efx-watercolor/src/playground/mediums.test.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/shaders.test.ts
  - packages/efx-watercolor/src/playground/edgeBlur.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/view/mediumSelection.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  - app/src/stores/aquarelleBrushResponses.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .planning/quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/261220-owk-SUMMARY.md
autonomous: true
requirements:
  - owk-01
  - owk-02
  - owk-03
  - owk-04
estimate:
  tokens: 40000
  raw_tokens: 80000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Progressive per-stroke Replace key wired end-to-end: canonical `reliefReplace` 0..100 default 0 in `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS`, `DEFAULT_CANONICAL_PARAMS`, `Engine.Params`/`DEFAULT_PARAMS` (engine λ = `clamp01(canonical / 100)`), `toEngineParams`, `MediumParamKey` + both medium records (0), `BrushDefaults` + all 9 `BRUSH_PRESETS` defaults bags (0), `AQUARELLE_PARAM_ROWS` row `{ key: 'reliefReplace', label: 'Replace', group: 'relief', paint: BRISTLE_MEDIA, min: 0, max: 100 }` beside Emboss (Medium context only, label 'Replace' mixed case), the top-bar `TopBarSlider` `physics-aquarelle-relief-replace` with the optional hide tiers beside Emboss (900 / 765), and `applyAquarelleBrushDefaults`/`resetAquarellePaintSettings` handle the key."
    - "Unified law `c' = c·(1 − λ·a) + a·reliefAmount`: in `stamp()`'s dab loop, `const replace = P.reliefReplace;` follows `reliefAmount`; inside `if (reliefAmount > 0) {` and BEFORE the deposit calls, `if (replace > 0) { if (bristle) this.bristleReliefErode(dx, dy, dr, angle, replace, contactPr, alongPx, this.bristleEndCap); else this.reliefErode(dx, dy, dr, angle, replace, dryness, grainThr); }` — the existing erode primitives (blend ZERO/ONE_MINUS_SRC_COLOR, amount = λ) suppress the relief under the dab through the same gather/brush coverage. λ = 0 skips the erode draw entirely (no extra draw, additive deposit byte-identical); λ = 1 planes the underlayer through coverage a and leaves the dab's own slab; partial values level partially. No new shader, no new target."
    - "Layer path parity (Opacity / Edge blur open): `bristleReliefErode` draws into `this.layerRelief` when `this.layerOpen && this.layerRelief !== null` (mirroring `bristleReliefPass`) and into `this.relief` otherwise; merge pass 3 (`strokeLayerReliefFS`) computes `texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + ...` in BOTH the blur (`lateralWeight(uEdgeFade) * slbProduct(...)`) and non-blur (`layerAEff(uv) * texture(uReliefL, uv).x`) arms with `uniform float uLayerReplace;` declared in `strokeLayerReliefFS` and in `layerUniforms`; the live display `reliefAt` layer arm computes `texture(uRelief, ${uv}).x * (1.0 - uLayerReplace * layerAeff) + (...)`; `mergeStrokeLayer` pass 3 and `drawDisplay`'s layerLive block both bind `gl.uniform1f(<prog>.u.uLayerReplace!, this.params.reliefReplace);` — live = committed."
    - "Guardrails: default 0 everywhere keeps every identity baseline, determinism run and existing look byte-identical; the pre-deposit erode sits inside the dab callback after the ink pass (the dab's own touch protects the rect) so one undo step restores relief and paint together; the recorded stroke bag picks `reliefReplace` up through `AQUARELLE_GLOBAL_KEYS` in `snapshotAquarelleRecord` and replay applies it per stroke through `configure() → toEngineParams`; no new sampler — display sampler budget 11/15/12/16 unchanged (`uLayerReplace` is a float uniform), displaySource `: '';` count stays 8, `bindTex(14,`/`bindTex(15,` stay each 1."
    - "New probe scene `relief-replace-pair` runs headless, writes /tmp/medium-engine/relief-replace-pair.json with verdict 'MEDIUM-ENGINE CAPTURED', and proves the overlap law: pair-0 peak > 1.5× lone-0 peak, pair/lone peak ratios within [0.85, 1.15] at 50 and 100, ordered peaks (pair 0 > 50 > 100; lone 0 > 50 > 100), λ = 50/100 peaks > 0, replay digests/stats equal phase 1, absent-key pair equals row 0, switch to engine λ 1 leaves every committed box byte-identical, layer arm layerPair0.peak > layerPair100.peak > 0 and layerSwitchDigest === layerPair100Digest, live/committed screen digests + diff recorded as evidence only; harness.test.ts / run.mjs / compare.mjs carry the scene registration pins; full gate matrix green; SUMMARY lists the pending live UAT rows naming live / committed / re-render surfaces."
  artifacts:
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/physicsPaintStudio.css
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/compare.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
    - .planning/quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/261220-owk-SUMMARY.md
  key_links:
    - from: packages/efx-watercolor/src/playground/params.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "canonical `reliefReplace` 0..100 defaults (DEFAULT_CANONICAL_PARAMS) mapped by `toEngineParams` as `reliefReplace: clamp01(num(p.reliefReplace, d.reliefReplace) / 100)` into `Params`/`DEFAULT_PARAMS`; Engine reads `const replace = P.reliefReplace;` in stamp() and binds `this.params.reliefReplace` at merge pass 3 + drawDisplay layerLive"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "dab loop inside `if (reliefAmount > 0) {`: the Replace gate `if (replace > 0) { ... }` calls `this.bristleReliefErode(dx, dy, dr, angle, replace, contactPr, alongPx, this.bristleEndCap)` / `this.reliefErode(dx, dy, dr, angle, replace, dryness, grainThr)` BEFORE the deposit calls; `bristleReliefErode` gains the layer branch `if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));`"
    - from: packages/efx-watercolor/src/playground/shaders.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "`strokeLayerReliefFS` declares `uniform float uLayerReplace;` and computes `texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + ...` in both arms; `layerUniforms` gains `uniform float uLayerReplace;`; the display `reliefAt` layer arm computes `texture(uRelief, ${uv}).x * (1.0 - uLayerReplace * layerAeff) + (...)`; Engine binds `gl.uniform1f(r.u.uLayerReplace!, this.params.reliefReplace);` (merge pass 3 after edgeBlurUniforms) and `gl.uniform1f(p.u.uLayerReplace!, this.params.reliefReplace);` (drawDisplay layerLive after edgeBlurUniforms)"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
      via: "canonical `reliefReplace` in AQUARELLE_GLOBAL_KEYS + DEFAULT_AQUARELLE_PARAMS + applyAquarelleBrushDefaults/resetAquarellePaintSettings; the `Replace` row `{ key: 'reliefReplace', label: 'Replace', group: 'relief', min: 0, max: 100, paint: BRISTLE_MEDIA }` beside Emboss in AQUARELLE_PARAM_ROWS; TopBarSlider `physics-aquarelle-relief-replace` gated by `reliefReplaceRowVisible` (`isAquarelleParamRowVisible`), optional hide tiers in physicsPaintStudio.css (900 / 765 comma-listed with emboss)"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/run.mjs
      via: "the `relief-replace-pair` scenario is literal-identical in the three closed chains: probe.ts readScenario (`raw !== 'relief-replace-pair'`) + error message, run.mjs scenario chain (`scenarioRaw !== 'relief-replace-pair'`) + message + usage, compare.mjs bristle predicate (`data.scenario === 'relief-replace-pair'`); harness.test.ts pins the tails"
    - from: .claude/skills/efx-paint-solid-bristle/references/surface-law.md
      to: .claude/skills/efx-paint-emboss-light/SKILL.md
      via: "both skill docs describe the progressive Replace law beside the per-stroke Emboss amplitude (reliefReplace 0..100 Medium-only Replace row, pre-deposit erode via bristleReliefErode/reliefErode ZERO/ONE_MINUS_SRC_COLOR, λ=0 skips the erode draw, uLayerReplace float uniform, sampler budget 11/15/12/16 unchanged, probe scene relief-replace-pair)"
---

<objective>
Make the Medium responses' relief deposit PROGRESSIVE with a per-stroke Replace amount: before a dab deposits its own thickness, it suppresses the relief under itself through the same gather coverage.

Purpose: the thickness deposit is purely additive today (`bristleReliefPass` / `brushRelief`: FUNC_ADD / ONE / ONE), so a second stroke stacks on the first and never levels it. Add a progressive per-stroke "Replace" amount (λ 0..100 canonical, default 0) exposed on every Medium surface response: the unified law is `c' = c·(1 − λ·a) + a·reliefAmount` (a = gather coverage, reliefAmount = the dab's existing deposit). λ = 0 → today's additive deposit, byte-identical (the erode draw is skipped entirely, no extra draw); λ = 1 → full coverage replace (`mix(c, reliefAmount, a)`): the underlayer is planed and the brush leaves its own slab; values in between partially level.

Fix (unified law `c' = c·(1 − λ·a) + a·reliefAmount`, existing primitives only — no new shader, no new target):
- Canonical key `reliefReplace` (0..100, default 0): `AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS`, `DEFAULT_CANONICAL_PARAMS`, `Engine.Params`/`DEFAULT_PARAMS` (λ = canonical/100, clamp 0..1), `toEngineParams`, `MediumParamKey` + both medium records (0), `BRUSH_PRESETS` defaults bags (`reliefReplace: 0` on every preset — per-brush defaults come later from artist UAT), `AQUARELLE_PARAM_ROWS` row `{ key: 'reliefReplace', label: 'Replace', group: 'relief', paint: BRISTLE_MEDIA, min: 0, max: 100 }` beside Emboss (Medium context only, no uppercase), top-bar `TopBarSlider` with the optional hide tiers.
- Engine dab loop: `const replace = P.reliefReplace;` after `reliefAmount`; inside `if (reliefAmount > 0)` BEFORE the existing deposit draw, `if (replace > 0)` calls the existing erode primitives (`bristleReliefErode` for a bristle response, `reliefErode` for the brush; blend ZERO/ONE_MINUS_SRC_COLOR, amount = λ) — the erode of `bristleReliefErode` / `reliefErode` is the supplied primitive; the erode draw runs through the deposit's own footprint/coverage. λ = 0 skips the erode draw entirely.
- Layer path (Opacity / Edge blur open): `bristleReliefErode` targets `layerRelief` when the layer is open (mirror `bristleReliefPass`'s layer branch); merge pass 3 `strokeLayerReliefFS` becomes `relief_S·(1 − uLayerReplace·aEff) + ...` for both arms (uniform bound from the open stroke's λ); the live layer display arm (`reliefAt`) evaluates the same formula — live = committed.
- Plumbing: the recorded stroke bag picks the key up through `AQUARELLE_GLOBAL_KEYS` (`snapshotAquarelleRecord`) and replay applies it per stroke through `configure() → toEngineParams`.

Output: `params.ts`/`mediums.ts`/`brushes.ts` (canonical key + λ mapping + preset bags); `Engine.ts` (Params/DEFAULT_PARAMS, `const replace`, pre-deposit erode gate, bristleReliefErode layer branch, merge pass 3 + drawDisplay `uLayerReplace` binds); `shaders.ts` (`strokeLayerReliefFS` Replace law + uniform, `layerUniforms` uniform, `reliefAt` layer arm); updated package tests; `aquarelleRecordState.ts`/`aquarelleParamVisibility.ts`/`PhysicsPaintTopBar.tsx`/`physicsPaintStudio.css` + updated app tests; the `relief-replace-pair` probe scene + runner/compare/harness pins; skill docs; SUMMARY with pending live UAT rows.

Guardrails honoured (verbatim from the task):
- "Default 0 everywhere: all identity baselines, determinism runs and every existing look byte-identical; λ=0 never draws the erode pass."
- "Undo: the erode draw sits inside the dab's own touched rect (coverPass precedent) — one undo step restores relief and paint together."
- "Live = committed = re-render parity (efx-paint-parity-cache); recorded params replay per stroke."
- "Gates: pnpm --dir packages/efx-watercolor exec vitest run; pnpm --dir app exec vitest run; pnpm --dir app exec tsc --noEmit; probe scene through the real engine (overlapping strokes at λ 0 / 50 / 100, neutral identity at 0); live UAT rows: paint a bump, second stroke over it with Replace 0 vs 100, partial value, Opacity < 100, undo, re-render."

Out of scope (noted residuals): the Watercolor context never renders the Replace row (the row paint is `BRISTLE_MEDIA`); per-brush `reliefReplace` defaults are 0 on every preset (artist UAT drives any per-response numbers later); the signed emboss erode negative half (`reliefErode` / `bristleReliefErode` callers) and `reliefDig` are untouched; no `MediumSettingsPanel` row is added; no new shader, target or sampler; same-wave same-file overlap is avoided by the 3-task sequential split (Task 2 consumes Task 1's `reliefReplace` record key; Task 3 consumes Task 1's engine law). The `solid-emboss-pair` scene and its committed baseline stay untouched (default 0 skips the new erode, so identity holds).

Requirement map (frontmatter requirement IDs → guardrail acceptance items):
- owk-01 → canonical `reliefReplace` plumbing across params/mediums/brushes/record state/rows/slider + engine λ mapping (Tasks 1, 2).
- owk-02 → unified law `c' = c·(1 − λ·a) + a·reliefAmount` in the engine (pre-deposit erode gate, λ=0 skip, no new shader/target) + the layer path (bristleReliefErode layer branch, merge pass 3, live `reliefAt`, `uLayerReplace` binds) (Task 1).
- owk-03 → probe scene `relief-replace-pair` + JSON assertions + live UAT rows + SUMMARY (Task 3).
- owk-04 → guardrails: default 0 identity (baselines byte-identical, λ=0 skips the erode), undo rides the dab's own touch, live = committed = re-render parity + replay per stroke, full gate matrix + neutral-identity baseline + live UAT rows (Tasks 1-3).

Planning note (single plan): the quick workflow mandates one plan with 1-3 focused tasks, so this plan is not split. The estimate is calibrated — raw projection 80000 × factor 0.5 = 40000 tokens (`estimate-calibration`: factor 0.5, sample_count 48 → confidence high), inside the smart-zone budget. Task 1 is the tracer slice (params/mediums/brushes + Engine + shaders + test pins, RED first); Task 2 wires the app plumbing (record state, visibility row, top-bar slider, CSS + app tests, RED first); Task 3 adds the `relief-replace-pair` probe scene + registrations, rewrites the skill docs, runs the full gate matrix and writes the SUMMARY. New code comments must describe the law by concept so the pinned source counts hold — avoid the literal tokens `reliefReplace`, `this.params.reliefReplace`, `P.reliefReplace`, `uLayerReplace` in comments.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.claude/skills/efx-paint-emboss-light/SKILL.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@.claude/skills/efx-paint-solid-bristle/references/surface-law.md
@.claude/skills/efx-paint-solid-bristle/references/shared-engine.md
@.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
@.planning/phases/67-decal-relief-paper-grain/67-BEADS-RECALL.md
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Progressive Replace end-to-end — canonical reliefReplace key, pre-deposit erode gate, layer merge + live reliefAt Replace law</name>
  <files>packages/efx-watercolor/src/playground/params.ts, packages/efx-watercolor/src/playground/mediums.ts, packages/efx-watercolor/src/playground/brushes.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/params.test.ts, packages/efx-watercolor/src/playground/mediums.test.ts, packages/efx-watercolor/src/playground/brushes.test.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/shaders.test.ts, packages/efx-watercolor/src/playground/edgeBlur.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/params.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/mediums.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushes.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/Engine.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/shaders.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/params.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/mediums.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/brushes.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/relief.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/shaders.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/edgeBlur.test.ts
  </read_first>
  <behavior>
    - RED first: edit the six test files BEFORE any source edit; run `pnpm --dir packages/efx-watercolor exec vitest run src/playground/params.test.ts src/playground/mediums.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/edgeBlur.test.ts` and confirm the new pins fail on the old source.
    - params.test.ts: the toEqual literal (line ~69) gains `reliefReplace: 0,` after `emboss: 0,` (before `feather: 0,`); add a reliefReplace clamp block beside the emboss clamp block (~85-110): `toEngineParams({ reliefReplace: 0 }).reliefReplace` 0, 50 → 0.5, 100 → 1, 250 → 1, -40 → 0, `toEngineParams({}).reliefReplace` 0, `Number.NaN` → 0, `Number.NEGATIVE_INFINITY` → 0; `expect(DEFAULT_CANONICAL_PARAMS.reliefReplace).toBe(0)` and `expect(DEFAULT_PARAMS.reliefReplace).toBe(0)`; extend the two test titles mentioning "Body or Emboss" / "Body and Emboss" to include Replace.
    - mediums.test.ts: header comment "twenty" → "twenty-one" (lines ~4-8, ~29); add `'reliefReplace'` to the MEDIUM_KEYS list (lines ~18-40) after `'emboss'`; title (line ~68) "carries exactly the twenty medium keys and never size or lift" → twenty-one; the watercolor toEqual (~94) and acrylic toEqual (~127) literals gain `reliefReplace: 0,` after `emboss: 0,`; the derivation test (~201-206) adds `expect(recordOf('watercolor').params.reliefReplace).toBe(DEFAULT_CANONICAL_PARAMS.reliefReplace)`.
    - brushes.test.ts: `DefaultsBag` interface (~528) gains `reliefReplace?: number;`; the 8 SIX_BAGS entries (~561, 579, 597, 617, 636, 654, 672, 690) gain `reliefReplace: 0,` after each `emboss: N,`; the pen bag toEqual (~751) gains `reliefReplace: 0,` after `emboss: 0,`; the sorted key list (~755-774) inserts `'reliefReplace',` after `'pickup',` before `'sizePx',`; update the counts: title (~695) "exact 15 values" → 16, `expectedKeys = 16 + …` → `17 + …` (~702-703), comment (~700) "15 landing values + the texture binding key" → 16, title/message (~755) "exactly the eighteen landing keys" → nineteen, comment (~542) "The artist's exact 15 values per response" → 16.
    - relief.test.ts: the five-site count test (~540-555): title mentions the Replace pre-deposit pair as the second caller; `this.reliefErode(` ENGINE 1 → 2 and brush 1 → 2; `this.bristleReliefErode(` ENGINE 1 → 2 and brush 1 → 2; `this.brushRelief(` 1, `this.drawRelief(` 5, `this.bristleReliefPass(` 1+1 stay; comment (~549-550) "called once each from the negative half" → "the signed negative half and the progressive Replace pre-deposit pair". ADD a new describe (Replace law) with a `beforeEach`-free set of its: (a) `const brush = sliceBetween(ENGINE_SOURCE, "case 'brush': {", "case 'water': {")` contains `const replace = P.reliefReplace;`, `if (replace > 0) {`, `if (bristle) this.bristleReliefErode(dx, dy, dr, angle, replace, contactPr, alongPx, this.bristleEndCap);`, `else this.reliefErode(dx, dy, dr, angle, replace, dryness, grainThr);`; (b) ordering: `positiveAt = brush.indexOf('if (reliefAmount > 0) {')`, `replaceGateAt = brush.indexOf('if (replace > 0) {')`, `depositAt = brush.indexOf('this.bristleReliefPass(dx, dy, dr, angle, reliefAmount')` with `positiveAt >= 0`, `positiveAt < replaceGateAt`, `replaceGateAt < depositAt`; (c) erode slice `sliceBetween(ENGINE_SOURCE, 'private bristleReliefErode(', 'private reliefDig(')` contains `if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));`; the `sliceBetween(ENGINE_SOURCE, 'private reliefErode(', 'private bristleReliefErode(')` slice contains no `reliefReplace` (`expect(...).not.toContain('reliefReplace')`); (d) merge pass 3 slice `sliceBetween(ENGINE_SOURCE, '// Pass 3:', '// Pass 4')` contains `gl.uniform1f(r.u.uLayerReplace!, this.params.reliefReplace);` and it is AFTER `this.edgeBlurUniforms(r);` (`indexOf` order); `ENGINE_SOURCE` contains `gl.uniform1f(p.u.uLayerReplace!, this.params.reliefReplace);` and it is AFTER `this.edgeBlurUniforms(p);`; counts: `(ENGINE_SOURCE.match(/this\.params\.reliefReplace/g) ?? []).length` 2 and `(ENGINE_SOURCE.match(/P\.reliefReplace/g) ?? []).length` 1. Existing erode/positive-branch/signed tests stay untouched and green (the else-branch keeps the old `g.draw(this.relief, ...)` literal as a substring).
    - shaders.test.ts: the reliefUnion blur pin (line ~273) becomes `'texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x'`; the reliefUnion non-blur pin (~275) becomes `'texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + layerAEff(uv) * texture(uReliefL, uv).x'`; add `expect(reliefUnion.includes('uniform float uLayerReplace;')).toBe(true)`; the layer-uniform `pin('uniform float uEdgeFade;')` (~305) stays and a new `pin('uniform float uLayerReplace;')` joins it; the displayLayerFS reliefAt pin (~341) becomes `'texture(uRelief, uv).x * (1.0 - uLayerReplace * layerAeff) + (uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, uv).x : layerAeff * texture(uLayerRelief, uv).x)'`; the displayFS free-needle list (~345-349) gains `'uLayerReplace'`.
    - edgeBlur.test.ts: the strokeLayerReliefFS pin (~265-269) becomes `'texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x'`.
  </behavior>
  <action>
Implement the progressive Replace tracer slice end-to-end across params/mediums/brushes, the Engine dab loop + layer binds and the GLSL layer-merge/display laws, RED first. No new shader, no new target, no new sampler. Never put the literal tokens in new comments (the pin counts below depend on code-only occurrences).

1. packages/efx-watercolor/src/playground/params.ts:
   - `Params` interface (~line 63): after `emboss: number` add `  reliefReplace: number` with a doc comment describing the progressive Replace amount (0..1 lambda: 0 additive deposit, 1 full coverage replace; the canonical key is 0..100) — comment avoids the literal token.
   - `DEFAULT_CANONICAL_PARAMS` (~line 164): after `emboss: 0,` add `  reliefReplace: 0,` (before `feather: 0,`).
   - `toEngineParams` (~line 281): after `emboss: clampSignedUnit(num(p.emboss, d.emboss) / 100),` add `    reliefReplace: clamp01(num(p.reliefReplace, d.reliefReplace) / 100),`.
   - Optionally add the key to the header key list (~line 24) by concept.

2. packages/efx-watercolor/src/playground/mediums.ts:
   - Header comments: "exactly the twenty medium keys" (~4-8) → "twenty-one"; "The twenty keys a medium may set." (~29) → "twenty-one".
   - `MediumParamKey` (~line 60): after `| 'emboss'` add `  | 'reliefReplace'`.
   - `WATERCOLOR_PARAMS` (~line 99): after `emboss: DEFAULT_CANONICAL_PARAMS.emboss,` add `  reliefReplace: DEFAULT_CANONICAL_PARAMS.reliefReplace,` (before `feather:`).
   - Acrylic record (~line 170): after `emboss: 0,` add `      reliefReplace: 0,` (before `feather: 85,`). Keep the record key ORDER emboss → reliefReplace → feather (Reset's JSON.stringify is order-sensitive).

3. packages/efx-watercolor/src/playground/brushes.ts:
   - `BrushDefaults` (~line 36): after `emboss?: number;` add `  reliefReplace?: number;`.
   - Add `reliefReplace: 0,` after `emboss:` in ALL 9 preset defaults bags at lines ~629, 657, 680, 705, 729, 752, 790, 817, 846 (bristle-round 1, bristle-acrylic 2, bristle-impasto-soft 2, bristle-impasto-hard 2, bristle-chalk 1, bristle-fiber-soft 0, bristle-solid 1, bristle-solid-paint 1, pen 0). Do not change any other value.

4. packages/efx-watercolor/src/playground/Engine.ts:
   - `Params` interface (~line 154): after the `emboss: number;      // …` line add `  reliefReplace: number;` + a token-free comment (0..1 λ: 0 additive, 1 full cover; canonical 0..100).
   - `DEFAULT_PARAMS` (~line 181): after `  emboss: 0,` add `  reliefReplace: 0,`.
   - `stamp()`: after the `reliefAmount` ternary (lines 4549-4551, ending `: P.emboss * amount * RELIEF_GAIN * embossPress;`) insert `    const replace = P.reliefReplace;` (after the const, before the `coverAmount` comment).
   - Dab loop: inside the existing `if (reliefAmount > 0) {` (line ~4672), BEFORE the two deposit calls, insert a token-free comment block (the progressive Replace: before the dab deposits its own thickness it suppresses the relief under itself through the same gather/brush coverage — c' = c·(1 − λ·a) + a·reliefAmount; λ 0 skips the erode draw entirely) followed by:
     `if (replace > 0) {`
     `  if (bristle) this.bristleReliefErode(dx, dy, dr, angle, replace, contactPr, alongPx, this.bristleEndCap);`
     `  else this.reliefErode(dx, dy, dr, angle, replace, dryness, grainThr);`
     `}`
     (indentation matched to the surrounding deposit lines). Keep the existing deposit calls and the `else if (reliefAmount < 0)` branch byte-identical. Extend the signed-Emboss comment above (~4663-4671) with one sentence: the Replace gate rides the same positive half and the same dab touch protects the rect (token-free).
   - `bristleReliefErode` (~line 4885-4896): replace the single `    g.draw(this.relief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));` line with:
     `    if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));`
     `    else g.draw(this.relief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));`
     (mirror of `bristleReliefPass` lines ~4858-4859; the else-branch preserves the existing relief.test.ts literal). `private reliefErode(` (~4871-4878) is UNCHANGED.
   - `mergeStrokeLayer` pass 3 (~1742-1752): rewrite the pass-3 comment (`// Pass 3: `relief_out = relief_S + aEff · relief_L` into the scratch.`) to the progressive Replace law by concept (relief_out = relief_S·(1 − λ·aEff) + aEff·relief_L) WITHOUT the literal token; after `this.edgeBlurUniforms(r);` and before `g.draw(this.mergeRelief!, rect);` add `    gl.uniform1f(r.u.uLayerReplace!, this.params.reliefReplace);`.
   - `drawDisplay` layerLive block (~6569-6583): after `this.edgeBlurUniforms(p);` (inside the `if (layerLive) { … }` block, before the closing brace at ~6583) add `      gl.uniform1f(p.u.uLayerReplace!, this.params.reliefReplace);`. Leave the `if (solidPick) {` block and `surfaceGain()` untouched.

5. packages/efx-watercolor/src/playground/shaders.ts:
   - `strokeLayerReliefFS` (~2909-2923): add `uniform float uLayerReplace;` after `uniform vec2 uOutSize;`; blur arm becomes `    o0 = vec4(texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + lateralWeight(uEdgeFade) * slbProduct(uReliefL, uCoverL, uv).x);`; non-blur arm becomes `  o0 = vec4(texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + layerAEff(uv) * texture(uReliefL, uv).x);`. Rewrite the doc comment (~2903-2908) to the progressive Replace law WITHOUT naming the uniform token.
   - `layerUniforms` (~3343-3349): append a new line inside the template literal right after the `uniform float uEdgeFade;              // the global transparency amount` line (keeping the closing backtick after the new line): `uniform float uLayerReplace;          // the open stroke's progressive Replace amount`.
   - `reliefAt` (~3431-3438): the layer arm becomes `` `texture(uRelief, ${uv}).x * (1.0 - uLayerReplace * layerAeff) + (uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, ${uv}).x : layerAeff * texture(uLayerRelief, ${uv}).x)` `` (note `layerAeff` lowercase f in reliefAt; non-layer arm unchanged). Rewrite the comment above (~3431-3434) by concept WITHOUT the token.
   - Do NOT change the displaySource `: '';` structure (`: '';` count stays 9 file-wide / 8 in the generator slice) or any sampler declaration / decalNormalDetail block.

6. Update the six test files per `<behavior>`, then run RED → GREEN: `pnpm --dir packages/efx-watercolor exec vitest run src/playground/params.test.ts src/playground/mediums.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/edgeBlur.test.ts src/playground/solidMarker.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts && pnpm --dir packages/efx-watercolor run check`. `solidMarker.test.ts`, `emboss.test.ts`, `decalNormal.test.ts` stay untouched and must stay green (sampler budget 11/15/12/16; `: '';` generator-slice count 8; solidMarker bindTex(14/15) each 1).

Acceptance: `reliefReplace` canonical key is in every bag (params/mediums/brushes/engine); the dab loop runs the Replace erode through the existing primitives before the deposit inside the positive half; λ = 0 skips the erode draw; the bristle erode targets the layer when open; merge pass 3 and the live `reliefAt` both carry the Replace formula with the float uniform `uLayerReplace` bound from `this.params.reliefReplace`; no new sampler; `: '';` count unchanged.
  </action>
  <acceptance_criteria>
    - params.ts: `Params` has `reliefReplace: number`; `DEFAULT_CANONICAL_PARAMS.reliefReplace` 0; `toEngineParams` maps `clamp01(num(p.reliefReplace, d.reliefReplace) / 100)`; `reliefReplace` in params.ts [HEAD=0 EXPECT==3].
    - mediums.ts: `MediumParamKey` includes `'reliefReplace'`; watercolor record derives `DEFAULT_CANONICAL_PARAMS.reliefReplace`; acrylic record literal `reliefReplace: 0` sits between `emboss` and `feather`; `reliefReplace` in mediums.ts [HEAD=0 EXPECT==3]; header says twenty-one.
    - brushes.ts: `BrushDefaults` has `reliefReplace?: number`; all 9 preset bags carry `reliefReplace: 0`; `reliefReplace` in brushes.ts [HEAD=0 EXPECT==10].
    - Engine.ts: `const replace = P.reliefReplace;` follows the reliefAmount ternary; `if (replace > 0) {` sits inside `if (reliefAmount > 0) {` strictly before the deposit calls; `bristleReliefErode` has the layer branch `if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6));`; merge pass 3 binds `gl.uniform1f(r.u.uLayerReplace!, this.params.reliefReplace);` after `this.edgeBlurUniforms(r);`; drawDisplay layerLive binds `gl.uniform1f(p.u.uLayerReplace!, this.params.reliefReplace);` after `this.edgeBlurUniforms(p);`; `private reliefErode(` body unchanged. Counts in Engine.ts: `reliefReplace` [HEAD=0 EXPECT==5], `this.params.reliefReplace` [HEAD=0 EXPECT==2], `P.reliefReplace` [HEAD=0 EXPECT==1], `uLayerReplace` [HEAD=0 EXPECT==2], `this.reliefErode(` [HEAD=1 EXPECT==2], `this.bristleReliefErode(` [HEAD=1 EXPECT==2], `if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief` [HEAD=1 EXPECT==2]; unchanged guards: `this.drawRelief(` [HEAD=5 EXPECT==5 GUARD MUTATION: a relief deposit call is dropped or rerouted in Engine.ts], `this.brushRelief(` [HEAD=1 EXPECT==1 GUARD MUTATION: the brush deposit switch is dropped], `this.bristleReliefPass(` [HEAD=1 EXPECT==1 GUARD MUTATION: the bristle deposit call is dropped], `this.surfaceGain()` [HEAD=4 EXPECT==4 GUARD MUTATION: a per-stroke gain read is removed], `SOLID_EMBOSS_REFERENCE` [HEAD=4 EXPECT==4 GUARD MUTATION: the Emboss reference constant is retuned], `bindTex(14,` [HEAD=1 EXPECT==1 GUARD MUTATION: an extra texture bind unit is added or removed], `bindTex(15,` [HEAD=1 EXPECT==1 GUARD MUTATION: an extra texture bind unit is added or removed].
    - shaders.ts: `strokeLayerReliefFS` declares `uniform float uLayerReplace;` and both arms use `texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + ...`; `layerUniforms` carries `uniform float uLayerReplace;`; the reliefAt layer arm uses `texture(uRelief, ${uv}).x * (1.0 - uLayerReplace * layerAeff) + ...`. Counts in shaders.ts: `uLayerReplace` [HEAD=0 EXPECT==5], `uniform float uLayerReplace;` [HEAD=0 EXPECT==2]; unchanged guards: `: '';` (file-wide) [HEAD=9 EXPECT==9 GUARD MUTATION: the displaySource `: '';` generator structure is edited], displaySource generator-slice `: '';` pin 8 (solidMarker.test.ts), display sampler counts 11/15/12/16 (decalNormal.test.ts), `o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);` [HEAD=1 EXPECT==1 GUARD MUTATION: the bristleCoverLayerFS coverage line is edited].
    - The six updated test files, solidMarker.test.ts, emboss.test.ts and decalNormal.test.ts are green; `pnpm --dir packages/efx-watercolor run check` passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/params.test.ts src/playground/mediums.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/edgeBlur.test.ts src/playground/solidMarker.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <fails_when>A new shader, target or sampler is added (16-unit budget); the Replace erode draw is placed after the deposit or outside `if (reliefAmount > 0)`; λ = 0 draws the erode or the erode gate is unconditional; the signed `reliefErode` body or the negative `reliefAmount < 0` branch is changed; `bristleReliefErode` loses the layer branch or drops the `this.relief` else-branch; merge pass 3 or the reliefAt layer arm formulas diverge; the uniform binds sit outside the merge pass-3 / layerLive blocks or are bound from anything other than `this.params.reliefReplace`; the `: '';` count or sampler budget pins move; new comments contain the pinned literal tokens (count drift); the medium record key order breaks the Reset JSON literal.
  </fails_when>
  <done>The canonical reliefReplace key is wired (params/mediums/brushes/engine); the dab loop erodes through the existing primitives before depositing inside the positive half with a λ = 0 skip; the bristle erode targets the layer when open; merge pass 3 and the live reliefAt both carry the progressive Replace formula with uLayerReplace bound from this.params.reliefReplace; no new sampler; the targeted package tests and the package typecheck pass.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: App plumbing — canonical reliefReplace in record state, Replace row beside Emboss (Medium-only), top-bar slider + CSS hide tiers</name>
  <files>app/src/components/physic-paint/view/aquarelleRecordState.ts, app/src/components/physic-paint/view/aquarelleParamVisibility.ts, app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx, app/src/components/physic-paint/physicsPaintStudio.css, app/src/components/physic-paint/view/mediumSelection.test.ts, app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts, app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts, app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts, app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts, app/src/components/physic-paint/view/brushGroupMedium.test.ts, app/src/components/physic-paint/view/aquarelleToolFamily.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts, app/src/stores/aquarelleBrushResponses.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/physicsPaintStudio.css
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/mediumSelection.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/app/src/stores/aquarelleBrushResponses.test.ts
  </read_first>
  <behavior>
    - RED first: edit the nine test files BEFORE any app source edit; run `pnpm --dir app exec vitest run src/components/physic-paint/view/mediumSelection.test.ts src/components/physic-paint/view/aquarelleParamVisibility.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/stores/aquarelleBrushResponses.test.ts` and confirm the new pins fail on the old source.
    - mediumSelection.test.ts: the emboss key-list test (~99) adds `expect(AQUARELLE_GLOBAL_KEYS).toContain('reliefReplace')`, `expect(DEFAULT_AQUARELLE_PARAMS.reliefReplace).toBe(0)`, `expect(aquarelleParams.value.reliefReplace).toBe(0)`; the length pin (~121-122) `toHaveLength(26)` → 27 (update the comment "24 + 2 = 26" with the new key); the sorted bag keys (~186-213) insert `'reliefReplace',` after `'refill',` before `'size',`; the 'records all three keys in the per-stroke snapshot' test (~234) retitles to four keys and adds reliefReplace 0 initial / `setAquarelleParam('reliefReplace', 60)` / snapshot 60.
    - aquarelleParamVisibility.test.ts: comment line 54 "renders thirteen rows" → fourteen; `const P_A = 'load|pickup|edgeFade|edgeBlur|edgeBlurFalloff|fiberWarp|fiberLine|fiberCell|fiberValue|dry|featherNoise|featherFalloff|emboss';` appends `|reliefReplace`; the gated-counts test (~123) title "P-A 13, P-W 7, W 6, L 1" → "P-A 14, P-W 7, W 6, L 1" and P-A `toHaveLength(13)` → 14 (P-W 7, W 6, L 1 unchanged); the Emboss-row test (~132-145) adds Replace assertions: visible for acrylic for every PAINT_TOOLS, hidden for watercolor, `paint` equals `['acrylic']`, label `'Replace'`, min 0, max 100; the relief group keys pin (~201) `toBe('emboss')` → `toBe('emboss|reliefReplace')`; the row-table test (~227) title "twenty-two Matrix 2 rows" → twenty-three and the expected list inserts `'reliefReplace',` after `'emboss',` before `'lift',`; the band test (~263-278) asserts the reliefReplace row min 0 / max 100 and adds `'reliefReplace'` to `const banded = new Set(['emboss', 'fiberLine', 'fiberCell'])`; the water-hidden loop (~477) adds `'reliefReplace'` to the key list.
    - PhysicsPaintTopBar.test.ts: the hide-tier test (~173-203) adds `expect(body).toContain('class="physics-paint-topbar-optional-relief-replace"')`, defines `const replaceSelector = '.physics-paint-topbar-primary .physics-paint-topbar-optional-relief-replace';`, adds `expect(block.indexOf(replaceSelector), 'Replace has a tier').toBeGreaterThan(-1);` inside the `for (const block of [wide, narrow])` loop, and adds the comma-list assertions `expect(wide, …).toContain('@container (max-width: 900px) {\n    ' + embossSelector + ',\n    ' + replaceSelector)` and `expect(narrow, …).toContain('@container (max-width: 765px) {\n    ' + embossSelector + ',\n    ' + replaceSelector)`; the Water forbidden list (~608-615) adds `'physics-aquarelle-relief-replace'`; the brush+acrylic visible ids list (~648-654) adds `'physics-aquarelle-relief-replace',` after `'physics-aquarelle-emboss',`; the source-pin test (~841-868) adds `expect(body).toContain("setAquarelleParam('reliefReplace'")` and changes `expect(body.split('isAquarelleParamRowVisible').length - 1).toBe(10)` → 11 (comment "one import + nine call sites" → ten); the released array (~1336-1342) adds `['physics-aquarelle-relief-replace', 'reliefReplace'],` after emboss, `expect(calls, 'one patch per release').toHaveLength(5)` → 6, and the ids expectation (~1371-1373) gains a sixth `[10701]` (the reliefReplace commit forwards 37 verbatim); the watercolor hidden list (~1392-1399) adds `'physics-aquarelle-relief-replace'`; the acrylic visible list (~1415-1421) adds `'physics-aquarelle-relief-replace'`.
    - AquarelleGlobalsPanel.test.ts: `RESET_EXPECTED` (~263-301) inserts `reliefReplace: 0,` after `emboss: 0,` (before `feather: 0,`); `ACRYLIC_RESET_EXPECTED` (~306-334) inserts `reliefReplace: 0,` after `emboss: 0,` (before `feather: 85,`) — order mirrors the medium records; the reset test (~488-545) adds `setAquarelleParam('reliefReplace', 55);` after `setAquarelleParam('emboss', 55);` and `expect(params.reliefReplace, 'reliefReplace → the record').toBe(RESET_EXPECTED.reliefReplace);` after the emboss assertion; the '261127 emboss 0..5 test band' describe (~1292-1336) adds a Replace sliderProps test (applyAquarelleMedium('acrylic'), `setAquarelleParam('reliefReplace', 40)`, `sliderProps('Replace')` min 0, max 100, value 40) and adds `expect(labels).not.toContain('Replace');` in the watercolor-context test.
    - aquarelleBrushDefaults.test.ts: `ExpectedBag` (~104) gains `reliefReplace: number;`; the 8 SIX_BAGS entries (~126-258) gain `reliefReplace: 0,` after each `emboss: N,`; header comments (~9/13/15/21) "fifteen" → sixteen; the first landing test (~336) title → sixteen values and adds `expect(aquarelleParams.value.reliefReplace).toBe(0);` after the emboss assertion (~357); the per-id test (~382) title → sixteen and adds `expect(aquarelleParams.value.reliefReplace).toBe(bag.reliefReplace);` after the emboss assertion (~401); the Pen test adds `expect(aquarelleParams.value.reliefReplace).toBe(0);` after its emboss assertion (~455).
    - brushGroupMedium.test.ts: `MEDIUM_KEYS` (~82-95) adds `'reliefReplace'` after `'emboss'`; `ACRYLIC_BAG_KEYS` (~113-122) adds `'reliefReplace'` after `'emboss'`; `ACRYLIC_BAG` (~131) adds `reliefReplace: 0,` after `emboss: 1,`; `PEN_BAG_KEYS` (~160-170) adds `'reliefReplace'`; `PEN_BAG` (~180) adds `reliefReplace: 0,` after `emboss: 0,`; comments: "twenty globals" (~19) → twenty-one, "The twenty keys" (~82) → twenty-one, "eight medium keys" (~110) → nine, "twelve of the twenty" (~133) → "twelve of the twenty-one", "The eight bag keys" (~144) → nine, "NINE of the twenty" (~151) → "TEN of the twenty-one", "nine of the twenty" (~182) → "eleven of the twenty-one", "The nine record-only keys" (~185) → eleven, "The nine bag keys" (~196) → ten; the sorted-key message (~504) "the bag keeps its twenty-six keys" → twenty-seven (the expected list is derived from MEDIUM_KEYS + members so it grows automatically).
    - aquarelleToolFamily.test.ts: `ACRYLIC_BAG_KEYS` (~67-76) adds `'reliefReplace'` after `'emboss'`; comments (~22/63) "eight of the twenty" → "nine of the twenty-one"; "The eight Gouache bag keys" (~92) → nine; adds `expect(aquarelleParams.value.reliefReplace, 'Gouache bag reliefReplace').toBe(0);` after the emboss assertion (~101).
    - aquarelleRecordState.sessionMemory.test.ts: the skip list (~418) adds `'reliefReplace'`; `expect(result.params.reliefReplace).toBe(0);` after the emboss assertion (~434).
    - app/src/stores/aquarelleBrushResponses.test.ts: `ACRYLIC_SAVE_KEYS` (~59-74) appends `'reliefReplace',` after `'pickup',` (alphabetical, last).
  </behavior>
  <action>
Wire the canonical `reliefReplace` key and the Replace row through the app plumbing (record state → visibility row table → top-bar slider + CSS hide tiers), RED first. No dev server, no watch mode, no new dependency.

1. app/src/components/physic-paint/view/aquarelleRecordState.ts:
   - `AquarelleGlobalParams` interface (~110): after `emboss: number;` add `  reliefReplace: number;` with a token-free doc comment (0..100 canonical, default 0; the engine maps it to λ = value/100 clamped 0..1).
   - `AQUARELLE_GLOBAL_KEYS` (~193): after `'emboss',` add `  'reliefReplace',`.
   - `DEFAULT_AQUARELLE_PARAMS` (~222): after `emboss: 0,` add `  reliefReplace: 0,` (before `feather: 0,`).
   - `applyAquarelleBrushDefaults` (~488): after `if (bag.emboss !== undefined) partial.emboss = bag.emboss;` add `  if (bag.reliefReplace !== undefined) partial.reliefReplace = bag.reliefReplace;`.
   - `resetAquarellePaintSettings` (~1173): after `if (bag.emboss !== undefined) params.emboss = bag.emboss;` add `  if (bag.reliefReplace !== undefined) params.reliefReplace = bag.reliefReplace;`.
   - New comments avoid the literal token (count pin: 5 lines containing it).

2. app/src/components/physic-paint/view/aquarelleParamVisibility.ts:
   - Header (~169-174): "The twenty-two rows … (twenty-one canvas rows …)" → "The twenty-three rows … (twenty-two canvas rows …)"; keep the Eraser-context Lift note.
   - After the emboss `Object.freeze({ key: 'emboss', … })` block (~295-302) and before `Object.freeze({ key: 'lift', label: 'Lift', group: 'eraser', lift: true }),` (~303) insert a token-free comment (the progressive Replace row: Medium-only, 0..100, beside Emboss) plus:
     `Object.freeze({`
     `  key: 'reliefReplace',`
     `  label: 'Replace',`
     `  group: 'relief',`
     `  min: 0,`
     `  max: 100,`
     `  paint: BRISTLE_MEDIA,`
     `}),`
     (label mixed case — never uppercase).

3. app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx:
   - After the `embossRowVisible` const (~518) add `  const reliefReplaceRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefReplace');`.
   - After the emboss `{embossRowVisible && ( <TopBarSlider … /> )}` block (~712-729) add a token-free comment (Replace: Medium context only, 0..100 beside Emboss) and the matching JSX block:
     `{reliefReplaceRowVisible && (`
     `  <TopBarSlider`
     `    id="physics-aquarelle-relief-replace"`
     `    label="Replace"`
     `    min={0}`
     `    max={100}`
     `    value={aquarelleParams.value.reliefReplace}`
     `    onChange={(value) => setAquarelleParam('reliefReplace', value)}`
     `    onCommit={(value) => {`
     `      void commitAquarelleSelectionParam('reliefReplace', value);`
     `    }}`
     `    disabled={disabled}`
     `    class="physics-paint-topbar-optional-relief-replace"`
     `  />`
     `)}`
     (matching the emboss block's indentation). Do not add any other `isAquarelleParamRowVisible` call (the stripped-body count moves 10 → 11).

4. app/src/components/physic-paint/physicsPaintStudio.css: in BOTH @container blocks (~592-594 at 900px inside the wide media block, and ~607-609 at 765px inside the narrow media block) turn the single-row hide rule into a comma list:
   `.physics-paint-topbar-primary .physics-paint-topbar-optional-emboss,`
   `.physics-paint-topbar-primary .physics-paint-topbar-optional-relief-replace { display: none; }`
   (keep the existing emboss selector first so the existing `'@container (max-width: 900px) {\n    ' + embossSelector` pins stay true).

5. Update the nine app test files per `<behavior>`, then run RED → GREEN:
   `pnpm --dir app exec vitest run src/components/physic-paint/view/mediumSelection.test.ts src/components/physic-paint/view/aquarelleParamVisibility.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/stores/aquarelleBrushResponses.test.ts && pnpm --dir app exec tsc --noEmit`.

Acceptance: the canonical key rides the live bag, the record snapshot and the reset/apply-bag paths; the Replace row stays Medium-only (hidden for watercolor), 0..100, mixed-case label; the top-bar slider is wired with the optional hide tiers beside Emboss; all nine app test files and the app typecheck pass.
  </action>
  <acceptance_criteria>
    - aquarelleRecordState.ts: interface field, `'reliefReplace',` in AQUARELLE_GLOBAL_KEYS, `reliefReplace: 0,` in DEFAULT_AQUARELLE_PARAMS, both bag branches handle the key; `reliefReplace` lines in aquarelleRecordState.ts [HEAD=0 EXPECT==5].
    - aquarelleParamVisibility.ts: AQUARELLE_PARAM_ROWS carries the row `{ key: 'reliefReplace', label: 'Replace', group: 'relief', min: 0, max: 100, paint: BRISTLE_MEDIA }` between Emboss and Lift; `reliefReplace` lines [HEAD=0 EXPECT==1].
    - PhysicsPaintTopBar.tsx: `const reliefReplaceRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefReplace');` plus the `<TopBarSlider id="physics-aquarelle-relief-replace" label="Replace" min={0} max={100} value={aquarelleParams.value.reliefReplace} …>` block with both `setAquarelleParam('reliefReplace'` and `commitAquarelleSelectionParam('reliefReplace'`. Counts: `reliefReplace` lines [HEAD=0 EXPECT==5], `reliefReplaceRowVisible` [HEAD=0 EXPECT==2], `physics-aquarelle-relief-replace` [HEAD=0 EXPECT==1], `isAquarelleParamRowVisible` raw lines [HEAD=11 EXPECT==12] (stripped-body pin 10 → 11 in PhysicsPaintTopBar.test.ts).
    - physicsPaintStudio.css: both the 900px and the 765px container rules comma-list `.physics-paint-topbar-primary .physics-paint-topbar-optional-relief-replace` after the emboss selector; `physics-paint-topbar-optional-relief-replace` lines [HEAD=0 EXPECT==2].
    - All nine app test files pinned per `<behavior>` are green (bag 27 keys; P-A 14 rows; row table 23; relief group 'emboss|reliefReplace'; RESET_EXPECTED/AQUARELLE_BAG/brush-group/tool-family counts) and `pnpm --dir app exec tsc --noEmit` passes.
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir app exec vitest run src/components/physic-paint/view/mediumSelection.test.ts src/components/physic-paint/view/aquarelleParamVisibility.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/stores/aquarelleBrushResponses.test.ts && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <fails_when>The Replace row renders in the watercolor context or under any non-paint tool; the label is uppercase or differs from 'Replace'; the row lacks the 0..100 band; the top-bar slider is not gated by `isAquarelleParamRowVisible` or lacks a hide tier; the CSS comma-list drops the emboss selector (breaks the existing hides-at-widest-threshold pins); RESET_EXPECTED / ACRYLIC_RESET_EXPECTED key order diverges from the medium records (JSON.stringify order-sensitive); the record snapshot or Reset path drops the key; a test count is relaxed instead of updated.
  </fails_when>
  <done>The canonical reliefReplace key flows through the app bag, record snapshot and Reset/apply-bag paths; the Replace row (Medium-only, 0..100, label 'Replace') sits beside Emboss; the top-bar Replace slider is gated by the shared row law with the optional hide tiers; the nine app test files and app tsc pass.</done>
</task>

<task type="auto">
  <name>Task 3: Probe scene relief-replace-pair + skill docs Replace law, full gate matrix, SUMMARY with pending live UAT rows</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/compare.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts, .claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-solid-bristle/references/surface-law.md, .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md, .claude/skills/efx-paint-solid-bristle/references/verification-gates.md, .planning/quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/261220-owk-SUMMARY.md</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/probe.ts
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/run.mjs
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/compare.mjs
    - /Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-emboss-light/SKILL.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/SKILL.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - /Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  </read_first>
  <behavior>
    - RED first: update harness.test.ts BEFORE the probe/run/compare edits; `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` fails on the new pins.
    - harness.test.ts (~3556-3557): the two chain-tail pins become `"raw !== 'edge-blur' && raw !== 'solid-mixed' && raw !== 'solid-twin' && raw !== 'solid-parity' && raw !== 'solid-emboss-pair' && raw !== 'relief-replace-pair')"` and `"scenarioRaw !== 'edge-blur' && scenarioRaw !== 'solid-mixed' && scenarioRaw !== 'solid-twin' && scenarioRaw !== 'solid-parity' && scenarioRaw !== 'solid-emboss-pair' && scenarioRaw !== 'relief-replace-pair')"`.
    - harness.test.ts (~3932): the usage pin becomes `'relief-blur|edge-blur|solid-mixed|solid-twin|solid-parity|solid-emboss-pair|relief-replace-pair]'`; the loop array (~3944) adds `'relief-replace-pair'`; the shared-loop skip pin `"if (scenario === 'solid-mixed' || scenario === 'solid-twin' || scenario === 'solid-parity') return"` stays verbatim; add `expectContains(PROBE, "if (scenario === 'relief-replace-pair') return")`.
    - harness.test.ts (~4083-4090): add `'...reliefReplacePairReport,'` to the spread list after `'...solidEmbossPairReport,'`; add a new describe (quick 261220-owk) pinning `expectContains(PROBE, "if (scenario === 'relief-replace-pair') {")`, `expectContains(PROBE, "if (scenario === 'relief-replace-pair') return")`, `expectContains(PROBE, 'const RELIEF_REPLACE_PAIR_ROWS')`, `expectContains(PROBE, 'function reliefReplacePairEntry(')`, `expectContains(PROBE, 'function reliefReplacePairBox(')`, `expectContains(PROBE, 'let reliefReplacePairCapture')`, `expectContains(RUN, "scenarioRaw !== 'relief-replace-pair'")`, `expectContains(PROBE, "raw !== 'relief-replace-pair'")`, `expectContains(COMPARE, "data.scenario === 'relief-replace-pair'")`, `expectContains(RUN, '"relief-replace-pair", ')`, `expectContains(PROBE, '"relief-replace-pair", ')`, `expectContains(RUN, 'solid-emboss-pair|relief-replace-pair]')`, `expectContains(RUN, "scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined")`.
    - Do not touch the `--texture` gate pins or the existing solid-emboss-pair describe (~4096-4110).
  </behavior>
  <action>
Add the `relief-replace-pair` probe scene proving the progressive Replace law end-to-end through the real engine (overlapping strokes at λ 0 / 50 / 100, lone twin rows, neutral identity at 0, replay determinism, layer pair), register it across probe.ts / run.mjs / compare.mjs / harness.test.ts, update the skill docs, rebuild, run the full gate matrix and write the SUMMARY. Never start the dev server; vitest run only (never watch); never push; no new dependency.

1. packages/efx-watercolor/probe/medium-engine/probe.ts — scene helpers (after `solidEmbossPairScript`, ~line 9981):
   - `const RELIEF_REPLACE_PAIR_PAD = 0.06`
   - `const RELIEF_REPLACE_PAIR_ROWS = [{ y: 0.93, kind: 'pair', replace: 0 }, { y: 0.79, kind: 'pair', replace: 50 }, { y: 0.65, kind: 'pair', replace: 100 }, { y: 0.51, kind: 'lone', replace: 0 }, { y: 0.37, kind: 'lone', replace: 50 }, { y: 0.23, kind: 'lone', replace: 100 }, { y: 0.09, kind: 'pair', replace: undefined }] as const` — 7 rows on a 1024 sheet: pair rows paint two overlapping straight strokes (mutation offsets 0 and 1), lone rows one, row 6 is a pair with the key absent (default 0).
   - `function reliefReplacePairBox(y: number): BandBox { return { x0: 0.05, y0: y - RELIEF_REPLACE_PAIR_PAD, x1: 0.95, y1: y + RELIEF_REPLACE_PAIR_PAD } }`
   - `function reliefReplacePairEntry(strokeSize: number, y: number, replace: number | undefined, mutationOffset: number): ScriptEntry` — clone `bristleTipScript('bristle-solid', strokeSize)[0]!`; copy its params into a mutable record; when `replace === undefined` delete the `'reliefReplace'` key, else assign `replace` (canonical 0 / 50 / 100 — the probe adapter's `configure()` runs `toEngineParams` again, yielding engine λ 0 / 0.5 / 1); return `{ ...base, points: straightLine(y), params, mutationId: LINE_MUTATION_ID + mutationOffset }`.
   - Add a token-free comment noting the geometry: the solid stroke radius is ≈0.014 doc heights so rows at 0.14 with a 0.06 pad never touch; pair strokes share the line and mutation offsets 0/1.

2. probe.ts — capture declaration right after the `solidEmbossPairCapture` declaration (~11157):
   `let reliefReplacePairCapture: { rows: Array<{ kind: 'pair' | 'lone'; replace: number | null; stats: { mean: number; peak: number; roughness: number }; digest: string }>; switchStats: Array<{ mean: number; peak: number; roughness: number }>; switchDigests: string[]; replayStats: Array<{ mean: number; peak: number; roughness: number }>; replayDigests: string[]; absentPairStats: { mean: number; peak: number; roughness: number }; absentPairDigest: string; layerPair0: { mean: number; peak: number; roughness: number }; layerPair100: { mean: number; peak: number; roughness: number }; layerPair0Digest: string; layerPair100Digest: string; layerSwitchDigest: string; liveScreenDigest: string; committedScreenDigest: string; screenPairDiffValue: { differingBytes: number; maxAbsDelta: number; p95AbsDelta: number } } | null = null`

3. probe.ts — scene block after the solid-emboss-pair block's closing brace (~11433) and before the `if (scenario === 'bristle-tip') {` block (~11435), mirroring the solid-emboss-pair block's local helpers:
   `if (scenario === 'relief-replace-pair') {`
   - `const boxAt = (i: number) => reliefReplacePairBox(RELIEF_REPLACE_PAIR_ROWS[i]!.y)`
   - `const drain = () => { let settleDrain = 0; while (adapter.isAwake() && settleDrain < 1200) { adapter.stepTick(0); settleDrain += 1 } adapter.stepTick(0) }`
   - `const paintEntry = (entry: ScriptEntry) => { adapter.applyStroke(makeStroke(entry)); for (let tick = 0; tick <= SETTLE_TICKS; tick += 1) adapter.stepTick(tick); adapter.fix(); drain() }`
   - `const paintRow = (i: number) => { const row = RELIEF_REPLACE_PAIR_ROWS[i]!; paintEntry(reliefReplacePairEntry(strokeSize, row.y, row.replace, 0)); if (row.kind === 'pair') paintEntry(reliefReplacePairEntry(strokeSize, row.y, row.replace, 1)); return { stats: reliefBandStats(engine, sheet, boxAt(i)), digest: regionDigest(engine.exportCanvas('transparent'), boxAt(i), sheet) } }`
   - Phase 1: `pinStrokeStart(engine)`; loop i = 0..6 calling `paintRow(i)` and pushing `{ kind, replace: row.replace ?? null, stats, digest }` into `rows`.
   - Row switch: `engine.setParams({ reliefReplace: 1 })`; `switchStats = RELIEF_REPLACE_PAIR_ROWS.map((_, i) => reliefBandStats(engine, sheet, boxAt(i)))`; `switchDigests = RELIEF_REPLACE_PAIR_ROWS.map((_, i) => regionDigest(engine.exportCanvas('transparent'), boxAt(i), sheet))`; `engine.setParams({ reliefReplace: 0 })`.
   - Replay: `adapter.resetSheet(); pinStrokeStart(engine);` loop i = 0..6 calling `paintRow(i)` into `replayStats` / `replayDigests`.
   - Absent-key pair: `adapter.resetSheet(); pinStrokeStart(engine);` `paintEntry(reliefReplacePairEntry(strokeSize, RELIEF_REPLACE_PAIR_ROWS[0]!.y, undefined, 0))`; `paintEntry(reliefReplacePairEntry(strokeSize, RELIEF_REPLACE_PAIR_ROWS[0]!.y, undefined, 1))`; `absentPairStats = reliefBandStats(engine, sheet, boxAt(0))`; `absentPairDigest = regionDigest(engine.exportCanvas('transparent'), boxAt(0), sheet)`.
   - Layer pair helper `paintLayerPair = (i: number) => { adapter.resetSheet(); pinStrokeStart(engine); const row = RELIEF_REPLACE_PAIR_ROWS[i]!; paintEntry(reliefReplacePairEntry(strokeSize, row.y, row.replace, 0)); const second = reliefReplacePairEntry(strokeSize, row.y, row.replace, 1); const layerStroke = makeStroke({ ...second, params: { ...(second.params as Record<string, number>), edgeFade: 45 } }); adapter.renderPartialStrokes([{ stroke: layerStroke, pointCount: Number.MAX_SAFE_INTEGER }]); const livePixels = screenPixels(engine); const liveScreenDigest = digestScreenPixels(livePixels); (engine as unknown as { processInput: (dt: number) => void }).processInput(1 / 60); const committedPixels = screenPixels(engine); const committedScreenDigest = digestScreenPixels(committedPixels); const screenPairDiffValue = screenPairDiff(engine …)` — i.e. `screenPairDiff(livePixels, committedPixels)`; `adapter.stepTick(0); for (let tick = 0; tick <= SETTLE_TICKS; tick += 1) adapter.stepTick(tick); adapter.fix(); drain();` return `{ stats: reliefBandStats(engine, sheet, boxAt(i)), digest: regionDigest(engine.exportCanvas('transparent'), boxAt(i), sheet), liveScreenDigest, committedScreenDigest, screenPairDiffValue }`. Run `const layer0 = paintLayerPair(0)` (pair λ 0) and `const layer100 = paintLayerPair(2)` (pair λ 100); then `engine.setParams({ reliefReplace: 0 })` → `layerSwitchDigest = regionDigest(engine.exportCanvas('transparent'), boxAt(2), sheet)`.
   - Assign `reliefReplacePairCapture = { rows, switchStats, switchDigests, replayStats, replayDigests, absentPairStats, absentPairDigest, layerPair0: layer0.stats, layerPair100: layer100.stats, layerPair0Digest: layer0.digest, layerPair100Digest: layer100.digest, layerSwitchDigest, liveScreenDigest: layer100.liveScreenDigest, committedScreenDigest: layer100.committedScreenDigest, screenPairDiffValue: layer100.screenPairDiffValue }`.

4. probe.ts — registration:
   - `solidScene` (~10590): append ` || scenario === 'relief-replace-pair'` to the chain.
   - Shared stroke loop: keep `if (scenario === 'solid-mixed' || scenario === 'solid-twin' || scenario === 'solid-parity') return` byte-identical; right after the existing `if (scenario === 'solid-emboss-pair') return` (~11463) add `      if (scenario === 'relief-replace-pair') return` (with its own comment line).
   - visibleAlpha chain (~11612): append ` ||` + newline + `      scenario === 'relief-replace-pair'` after `scenario === 'solid-emboss-pair'`.
   - readScenario chain (~12087): append ` && raw !== 'relief-replace-pair'` right before the closing `) {`.
   - readScenario message (~12093): insert `"relief-replace-pair", ` right after `"solid-emboss-pair", `.
   - Report (~11940-11941): after `const solidEmbossPairReport = …` add `    const reliefReplacePairReport = scenario === 'relief-replace-pair' && reliefReplacePairCapture !== null ? reliefReplacePairCapture : {}`; in `writeResult` (~11983) add `      ...reliefReplacePairReport,` right after `      ...solidEmbossPairReport,`.

5. packages/efx-watercolor/probe/medium-engine/run.mjs:
   - Usage line (~404): insert `|relief-replace-pair` before the closing `]` after `solid-emboss-pair`.
   - Scenario chain (~478): append ` && scenarioRaw !== 'relief-replace-pair'` before `) {`.
   - Message (~480): insert `"relief-replace-pair", ` right after `"solid-emboss-pair", `.
   - Default size: after the solid-emboss-pair default-size block (~584-588) add:
     `// quick 261220-owk: the relief-replace-pair scene lays seven rows on one`
     `// sheet (3 pair + 3 lone + 1 absent-key pair), so the scenario's default`
     `// sheet is 1024 unless --size is given.`
     `if (scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined) size = 1024`

6. packages/efx-watercolor/probe/medium-engine/compare.mjs — bristle predicate (~294-302): append ` ||\n    data.scenario === 'relief-replace-pair'` after `data.scenario === 'solid-emboss-pair'` and add a comment line (quick 261220-owk adds the relief-replace-pair scene — the same bristle gather).

7. Update harness.test.ts per `<behavior>`, then run the scene: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair` (writes /tmp/medium-engine/relief-replace-pair.json), assert the JSON with the node -e script in `<verify>`, and run `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts`.

8. Skill docs (markdown only — keyword-rich standards, no incident-report prose):
   - .claude/skills/efx-paint-emboss-light/SKILL.md: add `reliefReplace`/`Replace`/`uLayerReplace`/`relief-replace-pair` keywords to the description line 3; add a "**Progressive Replace (quick 261220-owk).**" paragraph after the per-stroke Emboss paragraph (~line 46): canonical `reliefReplace` 0..100 (default 0), Medium-only `Replace` row beside Emboss (`AQUARELLE_PARAM_ROWS` `{ key: 'reliefReplace', label: 'Replace', group: 'relief', paint: BRISTLE_MEDIA, min: 0, max: 100 }`), engine λ = canonical/100 clamped 0..1; unified law `c' = c·(1 − λ·a) + a·reliefAmount` via the existing erode primitives (`bristleReliefErode` / `reliefErode`, blend ZERO/ONE_MINUS_SRC_COLOR, amount = λ) BEFORE the deposit draw inside `if (reliefAmount > 0)`; λ = 0 skips the erode draw entirely (byte-identical additive deposit); λ = 1 planes the underlayer through coverage a and leaves the dab's own slab; layer path: `bristleReliefErode` targets `layerRelief` when the layer is open, merge pass 3 `strokeLayerReliefFS` and the live `reliefAt` both compute `relief_S·(1 − uLayerReplace·aEff) + ...` with the float uniform `uLayerReplace` bound from `this.params.reliefReplace`; sampler budget 11/15/12/16 unchanged; undo rides the dab's own touch; probe scene `relief-replace-pair`; default 0 on every preset bag. Add the `reliefReplace` erode + `uLayerReplace` to the Seams table row (~107) and the new probe gate to Verification gates (~110-120).
   - .claude/skills/efx-paint-solid-bristle/SKILL.md (~26): append "the progressive Replace law (reliefReplace, uLayerReplace)" to the surface-law router row.
   - .claude/skills/efx-paint-solid-bristle/references/surface-law.md: add a "**The progressive Replace law (quick 261220-owk).**" paragraph after the per-stroke Emboss paragraph (line ~28) — the unified law, pre-deposit erode through the existing primitives, λ = 0 skip, layer merge pass 3 + live reliefAt with `uLayerReplace`, default 0 identity.
   - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md (line 5 row): add `reliefReplace`/Replace row, the Replace pre-deposit erode pair (`bristleReliefErode`/`reliefErode`), `uLayerReplace` (merge pass 3 + drawDisplay), the probe scene `relief-replace-pair`.
   - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md: add a bullet "Progressive Replace (quick 261220-owk)": the relief/shaders/params/mediums/brushes/edgeBlur vitest pins, the `relief-replace-pair` probe gate (overlapping strokes at λ 0 / 50 / 100, lone twin rows, neutral identity at 0, replay, layer pair), and the live UAT rows.

9. Rebuild and run the full gate matrix from the repo root:
   `pnpm --dir packages/efx-watercolor run build`
   `pnpm --dir packages/efx-watercolor exec vitest run`
   `pnpm --dir app exec vitest run`
   `pnpm --dir packages/efx-watercolor run check`
   `pnpm --dir app exec tsc --noEmit`
   `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity`
   `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity`

10. Write `.planning/quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/261220-owk-SUMMARY.md` per the summary template: status, files changed, commands run and their results, the relief-replace-pair probe outcome (the pair/lone peaks and ratios at λ 0 / 50 / 100, replay equality, absent-key equality, layer pair ordering + switch invariance, the recorded live/committed screen digests and diff as evidence), the guardrail note (default 0 byte-identical, λ = 0 skips the erode draw, undo rides the dab touch, no new shader/target/sampler, budget 11/15/12/16, live = committed = re-render), and the live UAT rows below marked user-side/pending (never claimed complete by automation):
   - Live: paint a bump (thick impasto / Emboss > 0), then paint a second stroke over it with Replace 100 — the second stroke planes the bump where its coverage lands and leaves its own slab; Replace 0 stacks on the bump exactly as before.
   - Committed: the same pair with Replace 50 partially levels the underlayer; the committed sheet matches what the live stroke showed (live = committed).
   - Opacity < 100 (open Edge layer, Edge blur > 0): the Replace second stroke on the open layer matches the committed look after release (live = committed = layer merge pass 3 + live reliefAt).
   - Partial value: a Replace slider value between 0 and 100 (e.g. 25) leaves a partially levelled bump; the slider is Medium-only (hidden in the watercolor context).
   - Undo: one undo restores the bump and the paint together (the erode rides the dab's own touch).
   - Re-render: Apply / Play / undo-redo / export re-renders the per-stroke Replace result identically (recorded params replay per stroke).
  </action>
  <acceptance_criteria>
    - probe.ts: `RELIEF_REPLACE_PAIR_ROWS` (7 rows: 0.93 pair 0, 0.79 pair 50, 0.65 pair 100, 0.51 lone 0, 0.37 lone 50, 0.23 lone 100, 0.09 pair undefined), `RELIEF_REPLACE_PAIR_PAD` 0.06, `reliefReplacePairBox`, `reliefReplacePairEntry`, `let reliefReplacePairCapture`, the scene block, the new skip line and the report spread exist. Counts in probe.ts: `scenario === 'relief-replace-pair'` lines [HEAD=0 EXPECT==5], `if (scenario === 'relief-replace-pair') return` [HEAD=0 EXPECT==1], ` && raw !== 'relief-replace-pair')` [HEAD=0 EXPECT==1], `"relief-replace-pair", ` [HEAD=0 EXPECT==1], `let reliefReplacePairCapture` [HEAD=0 EXPECT==1], `const RELIEF_REPLACE_PAIR_ROWS` [HEAD=0 EXPECT==1], `function reliefReplacePairEntry(` [HEAD=0 EXPECT==1], `function reliefReplacePairBox(` [HEAD=0 EXPECT==1]; unchanged guards: `scenario === 'solid-emboss-pair'` lines [HEAD=5 EXPECT==5 GUARD MUTATION: a solid-emboss-pair registration line is removed or duplicated], shared-loop skip pin [HEAD=1 EXPECT==1 GUARD MUTATION: the old shared-loop skip pin is edited instead of adding a new skip line].
    - run.mjs: ` && scenarioRaw !== 'relief-replace-pair')` [HEAD=0 EXPECT==1], `solid-emboss-pair|relief-replace-pair]` [HEAD=0 EXPECT==1], `"relief-replace-pair", ` [HEAD=0 EXPECT==1], `scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined` [HEAD=0 EXPECT==1]; the `--texture` gate lines untouched.
    - compare.mjs: `data.scenario === 'relief-replace-pair'` [HEAD=0 EXPECT==1].
    - harness.test.ts: `solid-emboss-pair|relief-replace-pair]` [HEAD=0 EXPECT==1]; updated chain-tail pins, spread pin and the new describe green; shared-loop skip pin and `--texture` gate pins untouched.
    - `/tmp/medium-engine/relief-replace-pair.json` exists with verdict 'MEDIUM-ENGINE CAPTURED' and the node -e assertions in `<verify>` pass: 7 rows with row 6 replace null; pair-0 peak > 1.5× lone-0 peak; pair/lone peak ratios within [0.85, 1.15] at 50 and 100; pair peaks ordered 0 > 50 > 100; lone peaks ordered 0 > 50 > 100; rows[2].peak > 0 and rows[5].peak > 0; switch stats JSON-equal rows and switch digests equal row digests for all 7; replay digests equal and replay stats JSON-equal for all 7; absent-key pair stats JSON-equal row 0 stats and digest equal; layerPair0.peak > layerPair100.peak, layerPair100.peak > 0, layerSwitchDigest === layerPair100Digest, layerPair0Digest/layerPair100Digest strings; liveScreenDigest/committedScreenDigest strings and screenPairDiffValue.differingBytes a number (EVIDENCE ONLY — never assert 0 or equality).
    - `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` passes.
    - The five skill docs describe the progressive Replace law beside the per-stroke Emboss amplitude; no `uLayerReplace` or `reliefReplace` token rules broken; MediumSettingsPanel untouched.
    - Dist rebuilt; both full vitest suites, both typechecks, the neutral-identity baseline gate (run + compare) and the relief-replace-pair probe gate pass; the SUMMARY records every command and result, the probe outcome, and lists the live UAT rows as pending/user-side naming live / committed / re-render surfaces.
  </acceptance_criteria>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair && node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("/tmp/medium-engine/relief-replace-pair.json","utf8"));const fail=[];const ok=(c,m)=>{if(!c)fail.push(m)};ok(j.verdict==="MEDIUM-ENGINE CAPTURED","verdict");ok(Array.isArray(j.rows)&&j.rows.length===7,"rows length");ok(j.rows[6].replace===null,"row6 replace null");ok(j.rows[0].stats.peak>1.5*j.rows[3].stats.peak,"pair0 > 1.5 lone0");const r100=j.rows[2].stats.peak/Math.max(j.rows[5].stats.peak,1e-12);ok(r100>=0.85&&r100<=1.15,"pair100/lone100 ratio "+r100);const r50=j.rows[1].stats.peak/Math.max(j.rows[4].stats.peak,1e-12);ok(r50>=0.85&&r50<=1.15,"pair50/lone50 ratio "+r50);ok(j.rows[5].stats.peak<j.rows[4].stats.peak&&j.rows[4].stats.peak<j.rows[3].stats.peak,"lone order 0>50>100");ok(j.rows[0].stats.peak>j.rows[1].stats.peak&&j.rows[1].stats.peak>j.rows[2].stats.peak,"pair order 0>50>100");ok(j.rows[2].stats.peak>0&&j.rows[5].stats.peak>0,"lambda peaks > 0");for(let i=0;i<7;i++){ok(JSON.stringify(j.switchStats[i])===JSON.stringify(j.rows[i].stats),"switchStats "+i);ok(j.switchDigests[i]===j.rows[i].digest,"switchDigest "+i);ok(j.replayDigests[i]===j.rows[i].digest,"replayDigest "+i);ok(JSON.stringify(j.replayStats[i])===JSON.stringify(j.rows[i].stats),"replayStats "+i)}ok(JSON.stringify(j.absentPairStats)===JSON.stringify(j.rows[0].stats),"absent stats");ok(j.absentPairDigest===j.rows[0].digest,"absent digest");ok(j.layerPair0.peak>j.layerPair100.peak,"layer pair order");ok(j.layerPair100.peak>0,"layer pair100 > 0");ok(j.layerSwitchDigest===j.layerPair100Digest,"layer switch digest");ok(typeof j.layerPair0Digest==="string"&&typeof j.layerPair100Digest==="string","layer digests");ok(typeof j.liveScreenDigest==="string"&&typeof j.committedScreenDigest==="string","screen digests");ok(j.screenPairDiffValue&&typeof j.screenPairDiffValue.differingBytes==="number","screen diff");if(fail.length){console.error("FAIL",fail);process.exit(1)}console.log("relief-replace-pair assertions OK")' && pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts && pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir packages/efx-watercolor run check && pnpm --dir app exec tsc --noEmit && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity</automated>
  </verify>
  <fails_when>The probe/run/compare scenario chains drift (a name accepted in one closed list but not the others); the shared-loop skip old pin is edited instead of adding a new skip line; the `--texture` gate is widened; a live/committed screen-pair equality is asserted as 0 (it is evidence only); a row switch changes committed box digests (it must not); replay digests diverge (determinism broken); the absent-key pair differs from row 0; the layer pair ordering or switch digest fails; harness.test.ts pins are relaxed instead of updated; a skill doc still omits the Replace law or claims the erode draws at λ = 0.
  </fails_when>
  <done>The `relief-replace-pair` scene captures the overlap law at λ 0 / 50 / 100 (pair vs lone peaks, ordering, ratios), the switch invariance, replay determinism, absent-key equality and the layer pair; run.mjs / compare.mjs / harness.test.ts register the scene literal-identically; the five skill docs describe the progressive Replace law; the full gate matrix + neutral-identity baseline + probe gate pass; the SUMMARY is written with results and pending live UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| canonical reliefReplace -> engine λ | `toEngineParams` maps the 0..100 canonical key to λ = clamp01(value/100) in `Params`; a wrong mapping or a non-zero default changes the additive identity of every existing look |
| dab loop ordering -> undo / rect protection | The pre-deposit erode draw must sit inside the dab callback after the ink pass (which already calls `touch` on the dab's rect) and before the deposit inside `if (reliefAmount > 0)`; a misplaced draw erodes outside the protected rect or after the deposit |
| open layer path -> display / merge | `bristleReliefErode` must target `layerRelief` while the layer is open; merge pass 3 (`strokeLayerReliefFS`) and the live display `reliefAt` must carry the identical `(1 − uLayerReplace·aEff)` formula bound from `this.params.reliefReplace` — live = committed |
| float uniform -> 16-texture-unit budget | `uLayerReplace` is a float uniform declared in `strokeLayerReliefFS` and `layerUniforms`; a new sampler or a changed `: '';` template shape breaks the budget / existing pins |
| probe JSON -> gate assertions | The `relief-replace-pair` capture relies on the probe adapter's double `toEngineParams` conversion (entry canonical 0 / 50 / 100 → engine λ 0 / 0.5 / 1) and ratio/ordering assertions; the screen digests are evidence only |

## STRIDE Threat Register

Threat IDs are unique for this quick task (`T-261220-owk-*`).

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|----------|-----------------|
| T-261220-owk-01 | Tampering (wrong render output) | the Replace erode draws after the deposit, erodes at λ = 0, or uses the deposit's amount instead of λ | high | mitigate | `const replace = P.reliefReplace;` + `if (replace > 0)` gate pinned strictly before the deposit inside `if (reliefAmount > 0)` (relief.test.ts ordering pins); the erode primitives keep ZERO/ONE_MINUS_SRC_COLOR; the relief-replace-pair probe asserts pair-0 > 1.5× lone-0, ordered peaks and ratios at 50/100 |
| T-261220-owk-02 | Tampering (live ≠ committed) | the open layer stroke shows one result live and commits another (layer erode target, merge pass 3 vs reliefAt divergence, or a stale `this.params.reliefReplace`) | high | mitigate | bristleReliefErode layer branch mirrors bristleReliefPass; strokeLayerReliefFS and reliefAt share the same formula literal; both binds come from `this.params.reliefReplace`; the probe pins layerPair0.peak > layerPair100.peak > 0, layerSwitchDigest === layerPair100Digest and the live/committed screen digests |
| T-261220-owk-03 | Tampering (neutral identity / default 0) | a non-zero default or an always-on erode draw changes existing baselines and determinism runs | high | mitigate | `reliefReplace: 0` on every canonical/engine/medium/preset bag (params/mediums/brushes/app tests); the erode is skipped at λ = 0; the absent-key pair equals row 0 in the probe; neutral-identity run + compare gate in Task 3 |
| T-261220-owk-04 | Tampering (undo corruption) | the pre-deposit erode draws outside the dab's protected rect | medium | mitigate | the erode stays inside the dab callback after the ink/bristleInk pass (same touch protection, no new touch() call); existing relief.test.ts erode slices contain no `touch(`; live UAT undo row |
| T-261220-owk-05 | Denial of service (GPU link / texture units) | a new sampler or program pushes a display variant past 16 units | high | mitigate | `uLayerReplace` is a float uniform; no new shader/target; decalNormal.test.ts budget pin 11/15/12/16 stays green; `: '';` count stays 9 (generator slice 8); full package suite gate |
| T-261220-owk-06 | Tampering (replay / record drift) | the recorded stroke bag drops the key or the display applies the current slider value instead of the per-stroke λ | medium | mitigate | canonical key in AQUARELLE_GLOBAL_KEYS + snapshotAquarelleRecord (mediumSelection, sessionMemory tests); engine switch `setParams({ reliefReplace: 1 })` leaves every committed box digest byte-identical; the probe replay phase equals phase 1 |
| T-261220-owk-SC | Tampering | npm/pip/cargo installs | high | mitigate | No new dependency is introduced by this plan; a blocking human checkpoint is required before any [ASSUMED]/[SUS] package install (none present in this plan) |
</threat_model>

<verification>
Per-task automated gates are in each `<task>`; phase-level gates (from the repo root):

1. Targeted package pins after Task 1:
   `pnpm --dir packages/efx-watercolor exec vitest run src/playground/params.test.ts src/playground/mediums.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/edgeBlur.test.ts src/playground/solidMarker.test.ts src/playground/emboss.test.ts src/playground/decalNormal.test.ts`
   `pnpm --dir packages/efx-watercolor run check`
2. Targeted app pins after Task 2:
   `pnpm --dir app exec vitest run src/components/physic-paint/view/mediumSelection.test.ts src/components/physic-paint/view/aquarelleParamVisibility.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/stores/aquarelleBrushResponses.test.ts`
   `pnpm --dir app exec tsc --noEmit`
3. Probe gate after Task 3:
   `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair` + the node -e JSON assertions in the Task 3 `<verify>`
   `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts`
4. Full gate matrix after Task 3:
   `pnpm --dir packages/efx-watercolor run build`
   `pnpm --dir packages/efx-watercolor exec vitest run`
   `pnpm --dir app exec vitest run`
   `pnpm --dir packages/efx-watercolor run check`
   `pnpm --dir app exec tsc --noEmit`
   `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity`
   `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity`
5. Live UAT (user-side, after execution) — naming the surfaces (live = open Edge layer stroke / current paint; committed = after stroke end / merge; re-render = Apply / Play / undo-redo / export):
   - Live: paint a bump (thick impasto / Emboss > 0), then paint a second stroke over it with Replace 100 — the second stroke planes the bump where its coverage lands and leaves its own slab; Replace 0 stacks on the bump exactly as before.
   - Committed: Replace 50 partially levels the underlayer; the committed sheet matches the live stroke (live = committed).
   - Opacity < 100 (open Edge layer, Edge blur > 0): the Replace second stroke on the open layer matches the committed look after release.
   - Partial value: a Replace value between 0 and 100 (e.g. 25) leaves a partially levelled bump; the slider is Medium-only (hidden in the watercolor context).
   - Undo: one undo restores the bump and the paint together.
   - Re-render: Apply / Play / undo-redo / export re-renders the per-stroke Replace result identically.

Count-pin baselines at HEAD (source counts, must hold after the plan):

| Pin | Baseline |
|-----|----------|
| `reliefReplace` lines in packages/efx-watercolor/src/playground/Engine.ts | [HEAD=0 EXPECT==5] |
| `this.params.reliefReplace` in Engine.ts | [HEAD=0 EXPECT==2] |
| `P.reliefReplace` in Engine.ts | [HEAD=0 EXPECT==1] |
| `uLayerReplace` in Engine.ts | [HEAD=0 EXPECT==2] |
| `reliefReplace` in packages/efx-watercolor/src/playground/params.ts | [HEAD=0 EXPECT==3] |
| `reliefReplace` in packages/efx-watercolor/src/playground/mediums.ts | [HEAD=0 EXPECT==3] |
| `reliefReplace` in packages/efx-watercolor/src/playground/brushes.ts | [HEAD=0 EXPECT==10] |
| `uLayerReplace` in packages/efx-watercolor/src/playground/shaders.ts | [HEAD=0 EXPECT==5] |
| `uniform float uLayerReplace;` in shaders.ts | [HEAD=0 EXPECT==2] |
| `this.reliefErode(` in Engine.ts | [HEAD=1 EXPECT==2] |
| `this.bristleReliefErode(` in Engine.ts | [HEAD=1 EXPECT==2] |
| `this.drawRelief(` in Engine.ts | [HEAD=5 EXPECT==5] |
| `this.brushRelief(` in Engine.ts | [HEAD=1 EXPECT==1] |
| `this.bristleReliefPass(` in Engine.ts | [HEAD=1 EXPECT==1] |
| `if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief` in Engine.ts | [HEAD=1 EXPECT==2] |
| `SOLID_EMBOSS_REFERENCE` in Engine.ts | [HEAD=4 EXPECT==4] |
| `this.surfaceGain()` in Engine.ts | [HEAD=4 EXPECT==4] |
| `bindTex(14,` in Engine.ts | [HEAD=1 EXPECT==1] |
| `bindTex(15,` in Engine.ts | [HEAD=1 EXPECT==1] |
| `: '';` in shaders.ts (file-wide) | [HEAD=9 EXPECT==9] |
| `: '';` in the displaySource generator slice (solidMarker.test.ts pin) | [HEAD=8 EXPECT==8] |
| display sampler counts: displayFS 11 / displayLayerFS 15 / displaySurfaceFS 12 / displaySurfaceLayerFS 16 (decalNormal.test.ts, untouched) | [HEAD=11/15/12/16 EXPECT==11/15/12/16] |
| `o2 = vec4(g.alpha, 0.0, 0.0, g.alpha);` (bristleCoverLayerFS, untouched) | [HEAD=1 EXPECT==1] |
| `reliefReplace` lines in app aquarelleRecordState.ts | [HEAD=0 EXPECT==5] |
| `reliefReplace` lines in aquarelleParamVisibility.ts | [HEAD=0 EXPECT==1] |
| `reliefReplace` lines in PhysicsPaintTopBar.tsx | [HEAD=0 EXPECT==5] |
| `reliefReplaceRowVisible` in PhysicsPaintTopBar.tsx | [HEAD=0 EXPECT==2] |
| `physics-aquarelle-relief-replace` in PhysicsPaintTopBar.tsx | [HEAD=0 EXPECT==1] |
| `isAquarelleParamRowVisible` raw lines in PhysicsPaintTopBar.tsx | [HEAD=11 EXPECT==12] |
| `physics-paint-topbar-optional-relief-replace` lines in physicsPaintStudio.css | [HEAD=0 EXPECT==2] |
| `scenario === 'relief-replace-pair'` lines in probe.ts | [HEAD=0 EXPECT==5] |
| `if (scenario === 'relief-replace-pair') return` in probe.ts | [HEAD=0 EXPECT==1] |
| ` && raw !== 'relief-replace-pair')` in probe.ts | [HEAD=0 EXPECT==1] |
| `"relief-replace-pair", ` in probe.ts | [HEAD=0 EXPECT==1] |
| `let reliefReplacePairCapture` in probe.ts | [HEAD=0 EXPECT==1] |
| `const RELIEF_REPLACE_PAIR_ROWS` in probe.ts | [HEAD=0 EXPECT==1] |
| `function reliefReplacePairEntry(` in probe.ts | [HEAD=0 EXPECT==1] |
| `function reliefReplacePairBox(` in probe.ts | [HEAD=0 EXPECT==1] |
| `scenario === 'solid-emboss-pair'` lines in probe.ts (unchanged) | [HEAD=5 EXPECT==5] |
| shared-loop skip pin in probe.ts (unchanged) | [HEAD=1 EXPECT==1] |
| ` && scenarioRaw !== 'relief-replace-pair')` in run.mjs | [HEAD=0 EXPECT==1] |
| `solid-emboss-pair\|relief-replace-pair]` in run.mjs | [HEAD=0 EXPECT==1] |
| `"relief-replace-pair", ` in run.mjs | [HEAD=0 EXPECT==1] |
| `scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined` in run.mjs | [HEAD=0 EXPECT==1] |
| `data.scenario === 'relief-replace-pair'` in compare.mjs | [HEAD=0 EXPECT==1] |
| `relief-replace-pair` lines in harness.test.ts (registration pins + new describe) | [HEAD=0 EXPECT==>0] |

(The 5 `reliefReplace` lines in Engine.ts are the Params field, DEFAULT_PARAMS, `const replace = P.reliefReplace;` and the two uniform binds; new comments avoid the token so the pin counts stay exact. `reliefReplace` in aquarelleRecordState.ts = interface + key list + default + the two bag branches. The `: '';` and sampler-budget pins are untouched by design: `uLayerReplace` is a float uniform, no new sampler.)
</verification>

<success_criteria>
- All `must_haves.truths` hold, backed by the updated source pins, the `relief-replace-pair` probe assertions, the full gate matrix and the neutral-identity baseline gate.
- The canonical `reliefReplace` key flows end-to-end: AQUARELLE_GLOBAL_KEYS/DEFAULT_AQUARELLE_PARAMS → record snapshot → Engine Params (λ = canonical/100 clamped 0..1) → toEngineParams; defaults 0 on every medium record and preset bag; the Replace row (Medium-only, 0..100) sits beside Emboss with the top-bar slider and hide tiers.
- The unified law `c' = c·(1 − λ·a) + a·reliefAmount` runs through the existing erode primitives before the deposit draw inside `if (reliefAmount > 0)`; λ = 0 skips the erode draw entirely (byte-identical additive deposit); λ = 1 planes the underlayer through coverage and leaves the dab's slab; partial values level partially; no new shader, target or sampler.
- Layer path parity: `bristleReliefErode` targets the layer when open; merge pass 3 and the live `reliefAt` carry identical Replace formulas with `uLayerReplace` bound from `this.params.reliefReplace`; undo rides the dab's own touch; replay applies the key per stroke; the 16-unit budget (11/15/12/16) and `: '';` count stay intact.
- The `relief-replace-pair` probe proves the overlap law (pair vs lone peaks, ordering, ratios at 0 / 50 / 100, replay, absent-key equality, layer pair), harness/run/compare pin the scene; both full suites, both typechecks, the dist rebuild, the neutral-identity gate and the probe gate pass; the SUMMARY lists the live UAT rows as pending with the surfaces named live / committed / re-render.
</success_criteria>

<output>
Create `.planning/quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/261220-owk-SUMMARY.md` when done
</output>
