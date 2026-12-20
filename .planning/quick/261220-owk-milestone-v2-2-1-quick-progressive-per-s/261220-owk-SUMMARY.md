---
phase: 261220-owk
plan: 01
subsystem: paint-engine
tags: [replace, relief, erode, layer-merge, shader, gl, probe, medium-engine, solid-bristle, app-plumbing, skill-docs]

# Dependency graph
requires:
  - phase: 67
    provides: display surface shader family (displaySurfaceFS / displaySurfaceLayerFS), relief field, the RG16F per-stroke Emboss marker
  - phase: 261220-ibm
    provides: per-stroke Emboss amplitude in the RG16F surface marker (the progressive Replace law sits beside it)
provides:
  - "Progressive per-stroke Replace: canonical reliefReplace 0..100 default 0, engine lambda = canonical/100 clamped 0..1, pre-deposit erode via bristleReliefErode/reliefErode before the deposit inside if (reliefAmount > 0) (lambda = 0 skips the draw)"
  - "Layer path parity: bristleReliefErode targets layerRelief when open; merge pass 3 strokeLayerReliefFS and live reliefAt both compute relief_S*(1 - uLayerReplace*aEff) + ... with the float uniform uLayerReplace bound from this.params.reliefReplace"
  - "App plumbing: Medium-only Replace row (0..100) beside Emboss in AQUARELLE_PARAM_ROWS, top-bar slider physics-aquarelle-relief-replace with optional hide tiers (900 / 765), record-state key + Reset/apply-bag paths"
  - "relief-replace-pair headless probe scene proving the overlap law at lambda 0 / 50 / 100, switch invariance, replay determinism, absent-key equality, layer pair; registrations in run.mjs / compare.mjs / harness.test.ts"
  - "Skill docs (efx-paint-emboss-light, efx-paint-solid-bristle + references) describe the progressive Replace law"
affects: [67, efx-paint-emboss-light, efx-paint-solid-bristle, medium-engine-probe]

# Actuals (#2632) — chars/4 over the realized diff (same scale as the plan's estimate.tokens 40000)
actuals:
  tokens: 32430
  tasks: 3
  commits: 3
commits: 3
plan_head_before: a1ca9bf34479cbc8d33b790dd244f09fc1152726
plan_head_after: e7aaa735e8c6c9da0c4ef582c0ebeeb877fa3bee

tech-stack:
  added: []
  patterns:
    - "Pre-deposit erode gate inside the positive relief half: c' = c*(1 - lambda*a) + a*reliefAmount via the existing erode primitives (blend ZERO / ONE_MINUS_SRC_COLOR); lambda = 0 skips the erode draw entirely (byte-identical additive deposit)"
    - "Float uniform uLayerReplace (no new sampler): merge pass 3 strokeLayerReliefFS and the live reliefAt layer arm carry identical Replace formulas bound from this.params.reliefReplace"
    - "Medium-only canonical 0..100 parameter row beside Emboss with the shared visibility law + optional top-bar hide tiers"

key-files:
  created: []
  modified:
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

key-decisions:
  - "The unified law c' = c*(1 - lambda*a) + a*reliefAmount reuses the existing erode primitives (bristleReliefErode / reliefErode, blend ZERO / ONE_MINUS_SRC_COLOR, amount = lambda) drawn BEFORE the deposit inside if (reliefAmount > 0); lambda = 0 skips the erode draw entirely"
  - "Canonical reliefReplace 0..100 (default 0 on every medium record and preset bag) maps in toEngineParams to the engine lambda = clamp01(canonical / 100); every mode defaults reliefReplace: 0 — artist UAT drives any per-response numbers later"
  - "Layer parity rides the float uniform uLayerReplace (no new shader, target or sampler; display sampler budget 11/15/12/16 unchanged) bound from this.params.reliefReplace at merge pass 3 and the drawDisplay layerLive block; bristleReliefErode targets layerRelief when the layer is open"
  - "The relief-replace-pair scene defaults to a 2048 sheet when --size is absent: on the 1024 sheet the neighbouring row's fix-drain active rect reaches the adjacent box (the engine settle growth the solid-emboss-pair note records), mutating the prior box's digest"
  - "The Replace row is Medium-only (paint: BRISTLE_MEDIA, label 'Replace' mixed case, 0..100) beside Emboss; the Watercolor context never renders it"

patterns-established:
  - "Pre-deposit erode gate inside the dab callback shares the dab's own touch, so one undo step restores relief and paint together"
  - "Replace row plumbing follows the Emboss row tiers: AQUARELLE_PARAM_ROWS row -> isAquarelleParamRowVisible -> TopBarSlider with the optional hide tiers (900 / 765 comma-listed beside Emboss)"

requirements-completed: [owk-01, owk-02, owk-03, owk-04]

coverage:
  - id: D1
    description: "Progressive Replace engine law: canonical reliefReplace 0..100 default 0 mapped to lambda = clamp01(canonical/100), pre-deposit erode gate via bristleReliefErode/reliefErode before the deposit inside if (reliefAmount > 0), lambda = 0 skips the draw, layer branch + uLayerReplace on merge pass 3 and live reliefAt; no new sampler (budget 11/15/12/16)"
    requirement: owk-02
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/params.test.ts src/playground/mediums.test.ts src/playground/brushes.test.ts src/playground/relief.test.ts src/playground/shaders.test.ts src/playground/edgeBlur.test.ts"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair + assertion script (relief-replace-pair assertions OK)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Canonical reliefReplace plumbing + app: record state (AQUARELLE_GLOBAL_KEYS, defaults, apply-bag, reset), Medium-only Replace row (0..100) beside Emboss, top-bar slider physics-aquarelle-relief-replace with optional hide tiers (900 / 765), nine app test files updated"
    requirement: owk-01
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/view/mediumSelection.test.ts src/components/physic-paint/view/aquarelleParamVisibility.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/stores/aquarelleBrushResponses.test.ts + pnpm --dir app exec tsc --noEmit"
        status: pass
    human_judgment: false
  - id: D3
    description: "relief-replace-pair probe scene + registration pins: 7 rows (pair/lone at lambda 0 / 50 / 100 + absent-key pair), row switch, replay, layer pair, screen evidence; run.mjs / compare.mjs / harness.test.ts literal chain pins"
    requirement: owk-03
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair; /tmp/medium-engine/relief-replace-pair.json verdict MEDIUM-ENGINE CAPTURED (2048x2048)"
        status: pass
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts (237 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Skill docs describe the progressive Replace law (efx-paint-emboss-light SKILL.md, efx-paint-solid-bristle SKILL.md + surface-law.md + seams-and-files.md + verification-gates.md); guardrails hold (default 0 identity, lambda = 0 skips the erode, undo rides the dab touch, budget 11/15/12/16); full gate matrix + neutral-identity baseline PASS"
    requirement: owk-04
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run (66 files, 1618 passed | 8 skipped) + pnpm --dir packages/efx-watercolor run check + pnpm --dir app exec tsc --noEmit + neutral-identity run + compare.mjs PASS"
        status: pass
    human_judgment: false
  - id: D5
    description: "Live Studio UAT — live / committed / re-render look of the progressive Replace law (Replace 0 vs 50 vs 100 on a bump, Opacity < 100 open Edge layer, partial value, Medium-only row, one-undo restore, Apply / Play / undo-redo / export parity)"
    requirement: owk-03
    verification: []
    human_judgment: true
    rationale: "Artist live visual UAT rows are user-side and pending — automation (headless probe, unit pins, screen evidence) cannot judge the visible look; never claimed complete by the executor"

duration: 20min
completed: 2026-12-20
status: complete
---

# Phase 261220-owk Plan 01: Progressive per-stroke Replace

**Progressive per-stroke Replace for the Medium surface responses: the canonical `reliefReplace` 0..100 key maps to engine lambda = canonical/100, the pre-deposit erode gate runs the existing `bristleReliefErode` / `reliefErode` primitives before the deposit inside `if (reliefAmount > 0)` (lambda = 0 skips the draw, byte-identical), the layer path shares the formula through the float uniform `uLayerReplace` (merge pass 3 + live `reliefAt`), the Medium-only Replace row sits beside Emboss, and the new `relief-replace-pair` probe proves the overlap law at lambda 0 / 50 / 100.**

## Performance

- **Duration:** 20 min
- **Started:** 2026-12-20T17:54:27Z (ledger written 18:54:27 +0100)
- **Completed:** 2026-12-20T18:14:32Z (final task commit 19:11:44 +0100)
- **Tasks:** 3/3
- **Files modified:** 33 (681 insertions / 98 deletions); 1 planning artifact added (this SUMMARY)

## Accomplishments

- **Task 1 — progressive Replace engine law** (`d10387a47`):
  - `params.ts`: `Params.reliefReplace` doc field; `DEFAULT_CANONICAL_PARAMS.reliefReplace: 0`; `toEngineParams` maps `reliefReplace: clamp01(num(p.reliefReplace, d.reliefReplace) / 100)` (always returned).
  - `mediums.ts`: `MediumParamKey` gains `'reliefReplace'`; watercolor record derives `DEFAULT_CANONICAL_PARAMS.reliefReplace`; acrylic record literal `reliefReplace: 0` between `emboss` and `feather`; header counts twenty-one.
  - `brushes.ts`: `BrushDefaults.reliefReplace?: number`; all 9 preset defaults bags carry `reliefReplace: 0` beside `emboss`.
  - `Engine.ts`: `Params.reliefReplace` + `DEFAULT_PARAMS.reliefReplace: 0`; `const replace = P.reliefReplace;` after the `reliefAmount` ternary in `stamp()`; inside `if (reliefAmount > 0) {` and BEFORE the deposit calls: `if (replace > 0) { if (bristle) this.bristleReliefErode(dx, dy, dr, angle, replace, contactPr, alongPx, this.bristleEndCap); else this.reliefErode(dx, dy, dr, angle, replace, dryness, grainThr); }` (lambda = 0 draws nothing); `bristleReliefErode` gains the layer branch `if (this.layerOpen && this.layerRelief !== null) g.draw(this.layerRelief, this.stampRect(x, y, r, this.dw, this.dh, 1.6)); else ...` (mirror of `bristleReliefPass`; `private reliefErode` unchanged); merge pass 3 binds `gl.uniform1f(r.u.uLayerReplace!, this.params.reliefReplace);` after `this.edgeBlurUniforms(r);`; `drawDisplay` layerLive binds `gl.uniform1f(p.u.uLayerReplace!, this.params.reliefReplace);` after `this.edgeBlurUniforms(p);`.
  - `shaders.ts`: `strokeLayerReliefFS` declares `uniform float uLayerReplace;` and both arms compute `texture(uReliefS, uv).x * (1.0 - uLayerReplace * layerAEff(uv)) + ...`; `layerUniforms` gains `uniform float uLayerReplace;`; `reliefAt` layer arm computes `texture(uRelief, ${uv}).x * (1.0 - uLayerReplace * layerAeff) + ...`. `: '';` counts and sampler budget untouched.
  - Tests (RED first): `relief.test.ts` (Replace law describe: pre-deposit gate literals, ordering positiveAt < replaceGateAt < depositAt, erode layer branch, merge pass bind order, counts 2/1), `shaders.test.ts` (blur/non-blur reliefUnion pins, displayLayerFS reliefAt pin, free needless `'uLayerReplace'`), `params.test.ts` (clamp matrix 0/50/100/250/-40/NaN/-Infinity, defaults), `mediums.test.ts` (twenty-one keys, records), `brushes.test.ts` (16 landing values, keys), `edgeBlur.test.ts` (strokeLayerReliefFS pin).
- **Task 2 — app plumbing** (`f6fe18004`):
  - `aquarelleRecordState.ts`: `AquarelleGlobalParams.reliefReplace`; `'reliefReplace',` in `AQUARELLE_GLOBAL_KEYS`; `reliefReplace: 0,` in `DEFAULT_AQUARELLE_PARAMS`; `applyAquarelleBrushDefaults` and `resetAquarellePaintSettings` handle the key.
  - `aquarelleParamVisibility.ts`: `AQUARELLE_PARAM_ROWS` row `{ key: 'reliefReplace', label: 'Replace', group: 'relief', min: 0, max: 100, paint: BRISTLE_MEDIA }` between Emboss and Lift (Medium-only, mixed-case label); header count twenty-three rows.
  - `PhysicsPaintTopBar.tsx`: `const reliefReplaceRowVisible = isAquarelleParamRowVisible(activeTool, selectedMediumId, 'reliefReplace');` and the `<TopBarSlider id="physics-aquarelle-relief-replace" label="Replace" min={0} max={100} value={aquarelleParams.value.reliefReplace} onChange={...setAquarelleParam('reliefReplace', value)} onCommit={...commitAquarelleSelectionParam('reliefReplace', value)} class="physics-paint-topbar-optional-relief-replace" />` block after Emboss.
  - `physicsPaintStudio.css`: both the 900px and 765px container rules comma-list `.physics-paint-topbar-primary .physics-paint-topbar-optional-relief-replace` after the emboss selector.
  - Tests (RED first, nine files): `mediumSelection.test.ts` (key list, 27 bag keys, per-stroke snapshot), `aquarelleParamVisibility.test.ts` (P-A 14 rows, row table 23, relief group `'emboss|reliefReplace'`, band 0..100, water hidden), `PhysicsPaintTopBar.test.ts` (hide tiers, visible ids, source pin `setAquarelleParam('reliefReplace'`, `isAquarelleParamRowVisible` count 11, release patch 6), `AquarelleGlobalsPanel.test.ts` (RESET_EXPECTED / ACRYLIC_RESET_EXPECTED order, Replace sliderProps, hidden in watercolor), `aquarelleBrushDefaults.test.ts` (sixteen values), `brushGroupMedium.test.ts`, `aquarelleToolFamily.test.ts`, `aquarelleRecordState.sessionMemory.test.ts`, `aquarelleBrushResponses.test.ts` (ACRYLIC_SAVE_KEYS).
- **Task 3 — `relief-replace-pair` probe scene + skill docs + gate matrix** (`e7aaa735e`):
  - `probe.ts` (+309/-15 across Task 3 files): `RELIEF_REPLACE_PAIR_PAD` 0.06, `RELIEF_REPLACE_PAIR_ROWS` (7 rows: 0.93 pair 0, 0.79 pair 50, 0.65 pair 100, 0.51 lone 0, 0.37 lone 50, 0.23 lone 100, 0.09 pair undefined), `reliefReplacePairBox`, `reliefReplacePairEntry`, `let reliefReplacePairCapture`, the scene block (rows, per-row stats + region digest, row switch `engine.setParams({ reliefReplace: 1 })` switchStats/switchDigests, fresh-sheet replay, absent-key pair at row 0, layer pair via `edgeFade: 45` open layer + `renderPartialStrokes` live screen evidence, `layerPair0`/`layerPair100`/`layerSwitchDigest`), the skip line, report `reliefReplacePairReport` spread, readScenario chain + message.
  - `run.mjs`: scenario chain, usage `solid-emboss-pair|relief-replace-pair]`, message, and the default-sheet block `if (scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined) size = 2048` (deviation 2).
  - `compare.mjs`: `data.scenario === 'relief-replace-pair'` clause in the bristle predicate.
  - `harness.test.ts`: chain-tail / usage / skip / loop-list / spread-list pins updated, new describe `the relief-replace-pair scene registration (quick 261220-owk)` (237 passed).
  - Skill docs: `.claude/skills/efx-paint-emboss-light/SKILL.md` (description keywords, new **Progressive Replace (quick 261220-owk)** paragraph, Seams row, Verification gates bullet); `.claude/skills/efx-paint-solid-bristle/SKILL.md` router row; `references/surface-law.md` (progressive Replace law paragraph); `references/seams-and-files.md` (concern row); `references/verification-gates.md` (new gate bullet).

## Task Commits

Each task was committed atomically:

1. **Task 1: Progressive Replace end-to-end — canonical reliefReplace key, pre-deposit erode gate, layer merge + live reliefAt** - `d10387a47` (feat)
2. **Task 2: App plumbing — progressive Replace row, record-state key and top-bar slider** - `f6fe18004` (feat)
3. **Task 3: Probe scene relief-replace-pair + progressive Replace skill docs** - `e7aaa735e` (feat)

**Plan metadata:** not committed here — the orchestrator handles the docs-artifact commit (Step 8).

Measured from the plan ledger (`$(git rev-parse --git-dir)/gsd-plan-head-before-261220-owk-01` = `a1ca9bf34479cbc8d33b790dd244f09fc1152726`): `commits: 3`, HEAD after = `e7aaa735e8c6c9da0c4ef582c0ebeeb877fa3bee`.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/params.ts` — `Params.reliefReplace`, `DEFAULT_CANONICAL_PARAMS.reliefReplace: 0`, `toEngineParams` lambda mapping `clamp01(... / 100)`
- `packages/efx-watercolor/src/playground/mediums.ts` — `MediumParamKey` + both medium records (0), header counts twenty-one
- `packages/efx-watercolor/src/playground/brushes.ts` — `BrushDefaults.reliefReplace?: number`, all 9 preset bags `reliefReplace: 0`
- `packages/efx-watercolor/src/playground/Engine.ts` — Params/DEFAULT_PARAMS, `const replace`, pre-deposit erode gate inside `if (reliefAmount > 0)`, `bristleReliefErode` layer branch, merge pass 3 + drawDisplay `uLayerReplace` binds
- `packages/efx-watercolor/src/playground/shaders.ts` — `strokeLayerReliefFS` Replace law + `uLayerReplace`, `layerUniforms` uniform, `reliefAt` layer arm
- `packages/efx-watercolor/src/playground/params.test.ts` — clamp block, defaults, toEqual literal
- `packages/efx-watercolor/src/playground/mediums.test.ts` — twenty-one keys, records, derivation
- `packages/efx-watercolor/src/playground/brushes.test.ts` — bag keys, counts
- `packages/efx-watercolor/src/playground/relief.test.ts` — Replace law describe (gate literals, ordering, layer branch, bind order, counts)
- `packages/efx-watercolor/src/playground/shaders.test.ts` — reliefUnion pins, displayLayerFS reliefAt pin, free needless
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts` — strokeLayerReliefFS pin
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — interface field, global keys, defaults, apply-bag, reset (5 lines)
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — Replace row beside Emboss (1 line)
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` — `reliefReplaceRowVisible`, `physics-aquarelle-relief-replace` TopBarSlider
- `app/src/components/physic-paint/physicsPaintStudio.css` — optional hide tiers (900 / 765 comma list)
- `app/src/components/physic-paint/view/mediumSelection.test.ts` — key list, 27 bag keys, snapshot
- `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` — 14 P-A rows, row table 23, band, water hidden
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` — hide tiers, visible ids, source pin, release patch 6
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — RESET_EXPECTED order, Replace sliderProps, hidden in watercolor
- `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` — sixteen landing values
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — key lists, bag counts
- `app/src/components/physic-paint/view/aquarelleToolFamily.test.ts` — Gouache bag reliefReplace
- `app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts` — skip list + 0 default
- `app/src/stores/aquarelleBrushResponses.test.ts` — ACRYLIC_SAVE_KEYS
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — `relief-replace-pair` scene, helpers, capture, report, chain
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — scenario registration, usage, message, default 2048 sheet
- `packages/efx-watercolor/probe/medium-engine/compare.mjs` — bristle predicate scene clause
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — chain-tail / usage / skip / spread pins, new describe
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — description, Progressive Replace paragraph, Seams row, Verification gates bullet
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — router row wording
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — progressive Replace law paragraph
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — concern row
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — Progressive Replace gate bullet

## Decisions Made

- **Erode primitives reused, not extended**: the unified law `c' = c*(1 - lambda*a) + a*reliefAmount` runs through the existing `bristleReliefErode` / `reliefErode` draws (blend ZERO / ONE_MINUS_SRC_COLOR, amount = lambda) BEFORE the deposit inside `if (reliefAmount > 0)`; lambda = 0 skips the draw entirely so the additive deposit stays byte-identical.
- **Float uniform `uLayerReplace` over a new sampler**: merge pass 3 (`strokeLayerReliefFS`) and the live `reliefAt` layer arm share the formula bound from `this.params.reliefReplace`; display sampler budget stays 11/15/12/16 and `: '';` counts untouched.
- **Lambda lives in the engine, canonical 0..100 in the app**: `toEngineParams` divides by 100 and clamps 0..1; the canonical key is the record/UI value, always returned.
- **Per-brush defaults all 0**: every preset bag gains `reliefReplace: 0`; per-response numbers are deferred to artist UAT.
- **Scene default sheet 2048**: at 1024 the neighbouring row's fix-drain active rect reaches the adjacent box (engine settle growth), mutating the prior committed box digest on row switches; 2048 keeps each box clean (precedent: `solid-emboss-pair` default 512).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Rebuilt the gitignored package dist after Task 1**
- **Found during:** Task 2 (app test run)
- **Issue:** The app imports the BUILT `packages/efx-watercolor/dist` (gitignored), which still lacked Task 1's engine changes and the new canonical key, so app tests/resolution failed/stale.
- **Fix:** Ran `pnpm --dir packages/efx-watercolor run build` after Task 1 (and again before the final gate matrix); no tracked files changed.
- **Files modified:** none tracked (`dist/` is gitignored)
- **Verification:** App tests and `tsc --noEmit` run against the rebuilt dist; both clean.
- **Committed in:** not applicable (build artifact)

**2. [Rule 1 - Bug] `relief-replace-pair` default sheet raised 1024 -> 2048**
- **Found during:** Task 3 (probe assertion script `switchDigest 0..5` failed)
- **Issue:** During each next row's fix-drain ticks the engine's `tick()` grows the active rect (`growCarry += 0.4 + ...` per tick) across the box gap; at 1024 the reach (~105 px from the line) crosses the 0.02-doc gap into the previous row's box, and the scissored settle/advect passes (residual mobile ink) mutate its committed pixels, so `switchDigests[i] !== rows[i].digest` for rows 0..5 (row 6, no following row, matched). The `solid-emboss-pair` scene recorded the same phenomenon and solved it with a larger default sheet (512).
- **Fix:** `run.mjs` sets `if (scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined) size = 2048` (comment added) and the `probe.ts` scene comment notes the 2048 default; no harness pin changed (pins only the `scenarioRaw === 'relief-replace-pair' && sizeRaw === undefined` line).
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/run.mjs`, `packages/efx-watercolor/probe/medium-engine/probe.ts` (comment)
- **Verification:** At 2048 all 7 switch digests equal the phase-1 digests, all 7 replay digests equal, absent-key pair equals row 0, and the assertion script prints `relief-replace-pair assertions OK`.
- **Committed in:** `e7aaa735e` (Task 3 commit)

**3. [Rule 3 - Out of scope] Pre-existing app vitest failures in unrelated files**
- **Found during:** Task 3 (full app suite)
- **Issue:** `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed: `TypeError: scratchCtx.getImageData is not a function` at `PhysicsPaintReferenceGhost.ts:119` / line 230 in `drawReferenceGhost`) and `app/src/lib/projectIoFailureDialog.test.ts` (1 failed: wiring pin expects `countCalls(source, 'reportLatchedIoFailure')` === 2 in `src/lib/autoSave.ts`, only one call site exists at line 40; `autoSave.ts` last changed by unrelated pre-existing commit `6e64c966e` "fix: defer Studio autosave while painting (studio-paint-1s-stall)"). Pre-existing, unrelated to this plan's app diff.
- **Fix:** Not fixed (scope boundary) — logged to `deferred-items.md` in this phase directory; excluded from this plan's gate judgement. Package suite, package check and app `tsc --noEmit` are clean.
- **Files modified:** none
- **Verification:** Zero diff between base `a1ca9bf34` and HEAD for those test files and their sources; the failing files fail identically without this plan's changes.
- **Committed in:** not applicable (out of scope)

---

**Total deviations:** 3 documented (1 blocking build step, 1 bug fix in the probe default sheet, 1 out-of-scope pre-existing failure log)
**Impact on plan:** No behavior altered. The only numeric change from a plan literal is the probe scene's default sheet (1024 -> 2048) required for the switch-invariance assertion to be physically valid; all plan assertion thresholds and pins hold.

## Gate Matrix — Commands Run and Results

| Gate | Command | Result |
| --- | --- | --- |
| Dist rebuild | `pnpm --dir packages/efx-watercolor run build` | pass |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 66 files passed, 1618 passed | 8 skipped (1626) |
| Probe harness | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 237 passed |
| relief-replace-pair probe | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair` | `MEDIUM-ENGINE CAPTURED`, 2048x2048 (scenario default) |
| relief-replace-pair assertions | `node -e` assertion script over `/tmp/medium-engine/relief-replace-pair.json` | `relief-replace-pair assertions OK` |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| App suite | `pnpm --dir app exec vitest run` | 521 passed files, 11194 passed, 9 failed in 2 pre-existing unrelated files (deviation 3) |
| Neutral identity run | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` | OK (1381 ms) |
| Neutral identity compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` |

### relief-replace-pair probe outcome

- **Verdict:** `MEDIUM-ENGINE CAPTURED`; sheet 2048x2048 (scenario default).
- **Row stats** (peak / mean / roughness, digest):

| Row | replace | peak | mean | roughness | digest |
| --- | --- | --- | --- | --- | --- |
| pair 0 | 0 | 0.018784 | 0.003002 | 0.000109 | a4a36c82 |
| pair 50 | 50 | 0.000958 | 0.000228 | 0.000007 | f1758833 |
| pair 100 | 100 | 0.000480 | 0.000115 | 0.000003 | 01038c9e |
| lone 0 | 0 | 0.009422 | 0.001504 | 0.000053 | f949c766 |
| lone 50 | 50 | 0.000954 | 0.000225 | 0.000006 | 7d88aeaf |
| lone 100 | 100 | 0.000480 | 0.000115 | 0.000003 | 7beddb0e |
| pair absent-key | null | 0.018738 | 0.003011 | 0.000104 | deaa3603 |

- **Ratios / ordering:** pair0/lone0 = 1.994 (> 1.5); pair50/lone50 = 1.004; pair100/lone100 = 1.000 (both inside [0.85, 1.15]); pair peaks ordered 0 > 50 > 100; lone peaks ordered 0 > 50 > 100; lambda 50/100 peaks > 0.
- **Switch invariance:** `switchStats[i]` JSON-equal `rows[i].stats` and `switchDigests[i] === rows[i].digest` for all 7 rows (switch to engine lambda 1 leaves every committed box byte-identical).
- **Replay:** `replayDigests[i] === rows[i].digest` and `replayStats[i]` JSON-equal `rows[i].stats` for all 7 rows.
- **Absent-key equality:** `absentPairStats` JSON-equal `rows[0].stats`; `absentPairDigest` = `a4a36c82` = row 0 digest.
- **Layer pair (edgeFade 45, open layer):** `layerPair0 { peak: 0.012054, mean: 0.001919, roughness: 0.000068 }`, `layerPair100 { peak: 0.000480, mean: 0.000114, roughness: 0.000003 }`; ordering `layerPair0.peak > layerPair100.peak > 0`; `layerPair0Digest 7b7131cd`, `layerPair100Digest a3074e1a`, `layerSwitchDigest a3074e1a` (equal after setParams back to 0).
- **Screen evidence only (never asserted equal):** `liveScreenDigest 9e50e8c6`, `committedScreenDigest 78529be7`, `screenPairDiffValue { differingBytes: 6922, maxAbsDelta: 38, p95AbsDelta: 6 }`.

### Guardrail note

- **Default 0 byte-identical:** every medium record and preset bag defaults `reliefReplace: 0`; lambda = 0 skips the erode draw entirely (no extra draw, additive deposit byte-identical); the neutral-identity baseline gate PASSES (all 12 fields equal).
- **lambda = 0 skip:** the Replace gate `if (replace > 0)` never draws `bristleReliefErode` / `reliefErode`; the pre-deposit erode runs strictly before the deposit calls inside `if (reliefAmount > 0)`.
- **Undo:** the erode draw sits inside the dab callback after the ink pass, protected by the dab's own `touch()` — one undo step restores relief and paint together.
- **No new shader, target or sampler:** `uLayerReplace` is a float uniform; display sampler budget 11/15/12/16 unchanged (`decalNormal.test.ts` untouched), `: '';` counts 9 file-wide / 8 generator slice unchanged.
- **Live = committed = re-render:** layer branch (`bristleReliefErode` -> `layerRelief`), merge pass 3 (`strokeLayerReliefFS`) and the live `reliefAt` arm carry identical Replace formulas; recorded params replay the canonical key per stroke through `toEngineParams`.
- **Medium-only:** the Replace row paints `BRISTLE_MEDIA` and is hidden in the Watercolor context; the label is mixed-case `Replace`; no `MediumSettingsPanel` row was added.

## Pending Live UAT Rows (user-side — NOT claimed complete by automation)

- **Live:** paint a bump (thick impasto / Emboss > 0), then paint a second stroke over it with Replace 100 — the second stroke planes the bump where its coverage lands and leaves its own slab; Replace 0 stacks on the bump exactly as before.
- **Committed:** the same pair with Replace 50 partially levels the underlayer; the committed sheet matches what the live stroke showed (live = committed).
- **Opacity < 100 (open Edge layer, Edge blur > 0):** the Replace second stroke on the open layer matches the committed look after release (live = committed = layer merge pass 3 + live reliefAt).
- **Partial value:** a Replace slider value between 0 and 100 (e.g. 25) leaves a partially levelled bump; the slider is Medium-only (hidden in the watercolor context).
- **Undo:** one undo restores the bump and the paint together (the erode rides the dab's own touch).
- **Re-render:** Apply / Play / undo-redo / export re-renders the per-stroke Replace result identically (recorded params replay per stroke).

## Known Stubs

None — no placeholder values, no unwired data sources.

## Threat Flags

None — no new trust boundary, endpoint, file access or schema change; the plan's threat register mitigations (T-261220-owk-01..06, plus T-261220-owk-SC no new dependency) are implemented and pinned: pre-deposit gate strictly before the deposit (relief.test.ts ordering), layer parity via shared formula literals + `this.params.reliefReplace` binds (probe layer pair + switch digest), `reliefReplace: 0` on every bag and the lambda = 0 skip (absent-key equality + neutral-identity baseline), erode inside the dab's own touch (undo), `uLayerReplace` as a float uniform with budget 11/15/12/16 and `: '';` counts intact, canonical key in `AQUARELLE_GLOBAL_KEYS` + record snapshot with replay equality.

## Issues Encountered

- The probe switch-digest failure at 1024 (see Deviation 2) — diagnosed as the engine's settle-growth active rect reaching the adjacent box; solved by the scenario default 2048 sheet.
- Pre-existing app vitest failures in `PhysicsPaintReferenceGhost.test.ts` and `projectIoFailureDialog.test.ts` (Deviation 3) — out of scope, logged to `deferred-items.md`.

## Auth Gates

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 261220-owk / 01 executed; all three task commits on `gsd/phase-67-decal-relief-paper-grain`; working tree clean apart from this SUMMARY (not committed here — orchestrator handles Step 8 of the quick flow).
- Pending: the live UAT rows above (artist sign-off); no code blocker.
- Deferred (out of scope): the two pre-existing app test failures in `deferred-items.md`.

---
*Phase: 261220-owk*
*Completed: 2026-12-20*

## Self-Check: PASSED

- SUMMARY file exists: `.planning/quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/261220-owk-SUMMARY.md` (frontmatter `status: complete`)
- Task commits are ancestors of HEAD: `d10387a47`, `f6fe18004`, `e7aaa735e`
- All 33 source/probe/doc files listed under key-files exist in the working tree
- Measured: `commits: 3` from ledger `a1ca9bf34479cbc8d33b790dd244f09fc1152726` to `e7aaa735e8c6c9da0c4ef582c0ebeeb877fa3bee`

---

## UAT approval (2026-12-20)

**Artist UAT: APPROVED (2026-12-20)** — live Studio verification approved the
pending rows above: progressive per-stroke Replace relief law on the Medium
responses (live, committed, Opacity < 100 open Edge layer, partial value,
undo, re-render).
