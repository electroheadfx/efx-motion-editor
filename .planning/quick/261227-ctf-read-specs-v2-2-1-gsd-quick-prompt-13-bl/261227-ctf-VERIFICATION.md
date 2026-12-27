---
phase: 261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl
verified: 2026-12-27T08:45:14.607Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-PLAN.md
  - .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/mediumSelection.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/mediums.test.ts
  - packages/efx-watercolor/src/playground/mediums.ts
  - packages/efx-watercolor/src/playground/params.test.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/shaders.ts
covered_digest: "v4:sha256:2a54a863dfc22324cbe9f98a06b51cb6680febb120e4d563fc0b06071cb1f09a"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Blend across a painted stroke's border with Ignore paint mask ON (default) (SPEC acceptance row 1)."
    expected: "The stroke's border can be brushed out onto blank paper — carried colour deposits on the paper with the brush's texture."
    why_human: "Whether the live border reads as brushed-out pigment with the brush's own texture is the artist's look judgment; the probe maskIgnore row asserts a numeric colour/cover rise on a synthetic blank band only."
  - test: "Ignore paint mask OFF (SPEC acceptance row 2)."
    expected: "The previous behaviour — the Blend is confined to the painted pixels; blank paper stays blank."
    why_human: "Live visual clipping to the painted area is on-screen; the probe OFF arm stays zero on its blank band and the legacy rows are byte-identical, but the artist's confirmation is user-side."
  - test: "Blend on a fully blank sheet (SPEC acceptance row 3)."
    expected: "Inert — no stroke, no touch."
    why_human: "Live no-touch behaviour is interactive; the probe blankInert row (digest equality, sums all zero) plus the stamp guard are automated-only evidence."
  - test: "A fully blank area far from any paint with the option ON (SPEC acceptance row 4)."
    expected: "Stays blank (the carried colour is zero there)."
    why_human: "The live far-blank appearance is a visual check; the probe farRect measures zero of the synthetic scene only."
  - test: "Blend strength 0 / 100, Dilution 0 / 100 (SPEC acceptance row 5)."
    expected: "Unchanged blend weight / spread."
    why_human: "Calibrated feel at the range ends is a human judgment; automated tests and the probe exercise the 0.5 defaults and the 0-inert control."
  - test: "Relief rows (Emboss / Edge thickness / Pressure thickness) (SPEC acceptance row 6)."
    expected: "Unchanged relief + edge-thickness ridge."
    why_human: "The live relief look is a visual judgment; the probe reliefDeposit row and source checks are automated-only."
  - test: "Paint tab with the Blend (SPEC acceptance row 7)."
    expected: "The Ignore paint mask toggle is present beside Blend strength / Dilution; the top bar keeps its three rows."
    why_human: "Live Paint-tab row rendering/order and the top-bar layout are on screen; render tests assert the switch role, aria-checked, label, 100 <-> 0 writes, 6 blender rows and the untouched top bar."
  - test: "Undo / redo, leave-reopen, Play Script bake (SPEC acceptance row 8)."
    expected: "One undo restores; replay matches live (the option is recorded per stroke)."
    why_human: "Undo/redo, leave-reopen and Play Script bake are live-app flows; the record-state tests and probe replay row assert the record loop and engine-level replay only."
  - test: "Another tool afterwards — Medium / Watercolor / Water / Eraser (SPEC acceptance row 9)."
    expected: "Unchanged — every existing tool and brush baseline byte-identical."
    why_human: "The live no-regression check is user-side; the fresh neutral-identity and watercolor-50 compares plus the baselines diff assert engine-level identity."
---

# Phase 261227-ctf: Blend ignore paint mask option — Verification Report

**Phase Goal:** Read `SPECS/v2.2.1/GSD-QUICK-PROMPT-13-blend-ignore-paint-mask.md` and implement it exactly. Scope: add the Blend option `blendIgnoreMask` (default ON = ignore the paint mask) — skip the uBlend blank-paper gate in the three gather-consumer shaders (bristleDepositFS / bristleCoverFS / bristleCoverLayerFS) through a new uniform set in bindGather, so the carried canvas colour deposits through the existing convex lerp onto blank pixels while blank far from paint stays blank; OFF restores the 261226-qeu masked law byte-identically; a switch row 'Ignore paint mask' in the Blend context Paint tab beside Blend strength / Dilution, recorded per stroke (absent key = ON); probe blender evidence row + baselines/blender.json re-recorded, pins + skill docs updated; every existing tool and brush baseline byte-identical.
**Verified:** 2026-12-27T08:45:14.607Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | The Blend option blendIgnoreMask exists as a canonical 0..100 key with default 100 (ON); absent or non-finite input maps to default 100 → engine 1; 0 maps to engine 0 (OFF). | ✓ VERIFIED | `packages/efx-watercolor/src/playground/params.ts:103-110` JSDoc + field; `DEFAULT_CANONICAL_PARAMS.blendIgnoreMask: 100` (219); `toEngineParams` line 349 `clamp01(num(p.blendIgnoreMask, d.blendIgnoreMask) / 100)`; `Engine.ts:175` `Params.blendIgnoreMask: number`, `DEFAULT_PARAMS.blendIgnoreMask: 1` (211); `mediums.ts:69` `MediumParamKey` `'blendIgnoreMask'` after `'dilution'`, `WATERCOLOR_PARAMS` derives it (115), acrylic record `100` (193). Tests re-run: `params.test.ts` 27 passed (mapping 0→0, 50→0.5, 100→1, 250→1, −40→0; absent/NaN/−Infinity→1; defaults 100/1), `blender.test.ts` 35 passed (defaults + mapping + medium records), `mediums.test.ts` 11 passed (key list, counts 26, both records 100, record-vs-default) — all in the 322-passed package run |
| 2 | With the option ON the three gather-consumer shaders skip the blank-paper gate (gate condition requires `uBlendIgnoreMask < 0.5`): the carried canvas colour deposits through the existing convex lerp onto previously-blank pixels beside painted paint, while blank far from paint stays blank (carried 0). | ✓ VERIFIED | `shaders.ts`: `uniform float uBlendIgnoreMask;` at 2245 (bristleDepositFS), 2401 (bristleCoverFS), 2999 (bristleCoverLayerFS); the conditional gate literal at 2259 / 2412 / 3010 exactly `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));` (3 occurrences; old `if (uBlend > 0.5) a *= ` literal 0 occurrences); `Engine.ts:6597` bindGather `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` immediately after the `uBlend` bind (6595). Behaviour: fresh headless-Chrome run `run.mjs --gate blender --scenario blender` + `compare.mjs blender` exit 0 PASS — `rows.maskIgnore.pass true`: ON arm (key omitted from the bag) `pre {colour 0, cover 0}`, `post colour 40920.781245 / cover 372.163877`, `colourRise 40920.781245 >= maskColourRiseMin 20000`, `coverRise 372.163877 >= maskCoverRiseMin 180`, `far {colour 0, relief 0, cover 0, wet 0} <= fieldZeroMax 1e-6` |
| 3 | With the option OFF the gate condition reduces to the 261226-qeu literal (`uBlend > 0.5`) and the Blend is clipped to the painted area byte-identically; the carrier uBlend roles, the smear solid-paint gate, the relief passes and the stamp guard are unchanged. | ✓ VERIFIED | Condition is algebraically `uBlend > 0.5` when `uBlendIgnoreMask = 0` (0 < 0.5 true); probe OFF arm (`maskArm({ blendIgnoreMask: 0 })`, probe.ts:17017) pre/post all zero, colourRise 0, coverRise 0 — blank band clipped. Byte-identity: the 7 pre-task rows of `baselines/blender.json` (blankInert, borderBlend, gatherStructure, reliefDeposit, coupled, replay, screen) are JSON-identical between pre-task commit `1161841c1` and the re-recorded baseline (legacy Blend strokes pinned `blendIgnoreMask: 0`), and a fresh probe run reproduces them; digests paper 1a37a3b7 / transparent 29531877 / white 1ed9fa19 / pigment 86c49bbb. Unchanged: carrier `uBlend` roles at shaders.ts 937 / 1041 / 1055 (grep: no `uBlendIgnoreMask` in bristleCarrierFS; `blender.test.ts:156,334` not.toContain pins), smear solid-paint gate at 2278 untouched, BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL carry no `uBlendIgnoreMask` (`blender.test.ts:200-201`), carrierPass has no `uBlendIgnoreMask` bind (Engine.ts only occurrence besides field/default is 6597), stamp guard `Engine.ts:5128` unchanged, and the Engine.ts diff is only Params field + default + bindGather bind (+ comments) |
| 4 | The Blend context Paint tab shows a mixed-case switch row 'Ignore paint mask' beside Blend strength and Dilution (fixed, blender-only); the Blender top bar keeps its three rows (Brush size, Blend strength, Dilution). | ✓ VERIFIED | `aquarelleParamVisibility.ts:368-376` frozen row `{key:'blendIgnoreMask', label:'Ignore paint mask', group:'paint', fixed:true, blender:true}` after `dilution` and before `lift` (table 27 rows); blender arm (400-402) returns 6 rows in table order emboss, reliefEdge, reliefPressure, blendStrength, dilution, blendIgnoreMask; `AquarelleGlobalsPanel.tsx:146-170` `GlobalSwitch` (native `button role="switch"`, aria-checked, `.physics-paint-script-switch` track/knob/label chrome), rendered at 580-592 after the Dilution slider and before Opacity, gated by `isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')`; `checked={params.blendIgnoreMask >= 50}`; toggle writes 100/0 through `onGlobalChange` (setAquarelleParam) + `onGlobalCommit` (commitAquarelleSelectionParam) (222-233). `PhysicsPaintTopBar.tsx` untouched by the 4 commits (git diff empty), its 65 tests pass incl. the `isAquarelleParamRowVisible` split count 14 pin (test line 905). App tests re-run: `aquarelleParamVisibility.test.ts` 36 passed; `AquarelleGlobalsPanel.test.ts` 61 passed incl. the switch test (role switch, aria-checked true default, click → 0, second click → 100, absent in brush/watercolor/water/lift contexts, source pins) |
| 5 | The option is recorded per stroke (numeric bag key in AQUARELLE_GLOBAL_KEYS, default 100 in DEFAULT_AQUARELLE_PARAMS and both medium records); live, replay and bake read the same value through toEngineParams; undo/redo and saved-response handling use the same key list. | ✓ VERIFIED | `aquarelleRecordState.ts:154` field + JSDoc; `AQUARELLE_GLOBAL_KEYS` line 243 after `dilution` (242); `DEFAULT_AQUARELLE_PARAMS.blendIgnoreMask: 100` (280); snapshot record loop iterates `AQUARELLE_GLOBAL_KEYS` (1792), equality 1007, `landAquarelleSavedResponse` 1171, reset 1227, `updateAquarelleStrokesInScript` allowlist + finite check 2254 all keyed on the same list; `packages/efx-watercolor/src/adapter/engineAdapter.ts:513` `engine.setParams(toEngineParams(payload.params))` is the single mapping live/replay/bake path; `Engine.setParams` `Object.assign` at 2642. Tests re-run: `mediumSelection.test.ts` 22 passed (index after dilution, DEFAULT 100, aquarelleParams 100, snapshot 100, key length 32, sorted bag blendIgnoreMask after bleed), `brushGroupMedium.test.ts` 16 passed (MEDIUM_KEYS includes blendIgnoreMask), `AquarelleGlobalsPanel.test.ts` reset literals carry `blendIgnoreMask: 100` after `dilution: 50` |
| 6 | The blender probe scenario carries the maskIgnore evidence row (ON arm with the key absent rises on the blank band; OFF arm with 0 keeps it blank; far-blank rect stays zero in the ON arm); baselines/blender.json is re-recorded; every other baseline is byte-identical. | ✓ VERIFIED | `probe.ts`: `BlenderStrokeOpts.blendIgnoreMask?` (10148), fold only when defined (10163), `mut.maskUnderlay`/`maskBlend` (16474-16475), thresholds `maskColourRiseMin 20000` / `maskCoverRiseMin 180` (16515-16516), row `maskIgnore` (16974-17045) between `coupled` and `replay` with the same mutation ids on fresh-sheet paired arms, `rows` order 17122-17131 (… coupled, maskIgnore, replay, screen — screen last), `blenderCapture.pass` includes `rowMaskIgnore.pass`. Fresh probe run reproduces the recorded baseline exactly (rows, thresholds, digests; only bakeMs/renderMs differ) and `compare.mjs blender` PASS 12/12. `git diff --name-only 1161841c1..HEAD -- baselines` lists only `blender.json` (+58/−3): 7 legacy rows identical, new maskIgnore row, 2 new thresholds, 17 old thresholds unchanged, constants `{diluteSpread: 0.5}` + digests unchanged, pass true. Fresh `neutral-identity` compare PASS (d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d unchanged); fresh `watercolor-50` compare PASS (2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f). `harness.test.ts` pins 8 BLENDER_ROWS, `slice(0, 7)` pass loop, thresholds toEqual with the two new keys, maskIgnore evidence block, 21-file baselines dir list + neutral digests — 249 tests passed |
| 7 | SKILL.md documents the blendIgnoreMask option, the uBlendIgnoreMask uniform gate and the ON/OFF law; the full gate set is green and the SUMMARY lists the 9 SPEC live-UAT rows PENDING. | ✓ VERIFIED | SKILL.md description line 3 keywords include blendIgnoreMask / uBlendIgnoreMask / Ignore paint mask / paint mask; Blend entry lines 226-243 documents the option (0..100 default 100), engine Params 0..1 via toEngineParams (absent/non-finite → 100 → 1), the uniform gate literal, the ON/OFF law, the switch row and per-stroke recording; grep counts 7 / 3 / 3. Gates re-run in this verification: package build exit 0; package `run check` exit 0; full package vitest 74 files, 1864 passed | 8 skipped; app `tsc --noEmit` exit 0; app view dir 156 files passed + only the allow-listed pre-existing `PhysicsPaintReferenceGhost.test.ts` fails (8 failed of 3620); probe blender / neutral-identity / watercolor-50 fresh PASS; cargo brush_responses 29 passed, script_library 30 passed. SUMMARY has 9 `| PENDING |` rows matching the SPEC acceptance table (lines 304-321) |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Deferred Items

None — quick task; no later milestone phase covers any item.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/shaders.ts` | `uniform float uBlendIgnoreMask;` + conditional gate at the three gather consumers; carrier / gather sources / smear gate byte-identical | ✓ VERIFIED | 3 uniform declarations (2245/2401/2999), 3 gate literals (2259/2412/3010), old literal absent; carrier untouched (156,334 pins) |
| `packages/efx-watercolor/src/playground/Engine.ts` | Params.blendIgnoreMask + DEFAULT 1; bindGather bind after uBlend; no carrierPass bind/field/guard edit | ✓ VERIFIED | 175, 211, 6597; only 6 added lines in diff; stamp guard 5128 unchanged |
| `packages/efx-watercolor/src/playground/params.ts` | canonical field, default 100, toEngineParams mapping | ✓ VERIFIED | 103-110, 219, 349 |
| `packages/efx-watercolor/src/playground/mediums.ts` | MediumParamKey + both records 100 | ✓ VERIFIED | 69, 115, 193; mediums.test 11 passed |
| `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | re-recorded: 8 rows, 19 thresholds, pass true | ✓ VERIFIED | equal to a fresh probe run excluding timings; compare PASS; only baseline changed |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | 8 rows, slice(0,7), thresholds toEqual, maskIgnore evidence block, dir/digest pins intact | ✓ VERIFIED | 249 tests passed in this verification |
| `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | GlobalSwitch + gated render after Dilution | ✓ VERIFIED | 146-170, 580-592; 61 tests passed |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | field, key after dilution, default 100 | ✓ VERIFIED | 154, 243, 280; existing loops pick it up |
| `.claude/skills/efx-studio-paint/SKILL.md` | Blend entry + description keywords | ✓ VERIFIED | lines 3, 226-243; greps 7/3/3 |
| `.planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md` | law + evidence + gates + 9 UAT rows PENDING | ✓ VERIFIED | exists; 9 `| PENDING |` rows; untracked in git (orchestrator docs commit pending — same as prior quick precedent) |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | BlenderStrokeOpts.blendIgnoreMask, mut ids, maskIgnore row, thresholds, order | ✓ VERIFIED | 10148, 10163, 16474-16475, 16515-16516, 16974-17045, 17122-17139 |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | frozen blender row after dilution; doc 27 rows | ✓ VERIFIED | 368-376; table 27 rows; blender 6 rows |
| `app/src/components/physic-paint/view/{aquarelleParamVisibility,AquarelleGlobalsPanel,mediumSelection,brushGroupMedium}.test.ts` | pins moved + switch coverage | ✓ VERIFIED | 36 + 61 + 22 + 16 = 135 passed |
| `packages/efx-watercolor/src/playground/{blender,params,mediums}.test.ts` | pins for gate/uniform/bind/defaults/records | ✓ VERIFIED | 35 + 27 + 11 = 73 passed |

**Artifacts:** all 9 must-have artifacts verified; all 18 committed task files present.

## Key Link Verification

`gsd_run query verify.artifacts` returned `total: 0` (the plan's `must_haves.artifacts` are plain path strings, not objects — nothing to check). `gsd_run query verify.key-links` returned `total: 4, verified: 0` with `Target not referenced in source` on every link because the verb greps literal repo-relative paths while the code imports relative specifiers / crosses via runtime data. Both re-checked manually against the code below; the link list is 4/4.

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | `packages/efx-watercolor/src/playground/params.ts` | blendIgnoreMask rides AQUARELLE_GLOBAL_KEYS into every recorded bag; toEngineParams maps 0..100 onto 0..1 (absent/non-finite → default 100 → 1) | ✓ WIRED | record state 154/243/280; record loop 1792 writes `params[key] = live[key]`; engineAdapter 513 `engine.setParams(toEngineParams(payload.params))`; params.ts 349 maps it; tests pin index after dilution, default 100, snapshot 100 |
| `packages/efx-watercolor/src/playground/Engine.ts` | `packages/efx-watercolor/src/playground/shaders.ts` | bindGather binds uBlendIgnoreMask from this.params.blendIgnoreMask beside uBlend; the three gather consumers gate with `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= ...` | ✓ WIRED | Engine 6595 uBlend bind then 6597 `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);`; shaders uniform 2245/2401/2999 and gate 2259/2412/3010; `blender.test.ts:334-349` pins (carrier not.toContain + bindGather literal + ordering); probe maskIgnore row exercises the path |
| `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` | `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` | the fixed blender row 'Ignore paint mask' (blendIgnoreMask) renders as a role=switch row beside Blend strength / Dilution through isAquarelleParamRowVisible | ✓ WIRED | visibility row 368-376, blender arm 400-402; panel imports isAquarelleParamRowVisible (93), render 580-592 with GlobalSwitch (146-170); visibility + panel tests pass (36 + 61) |
| `packages/efx-watercolor/probe/medium-engine/probe.ts` | `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` | the maskIgnore paired-arm row recorded into baselines/blender.json and checked by run.mjs --gate blender / compare.mjs blender and harness.test.ts | ✓ WIRED | probe row 16974-17045; rows 17122-17131; baseline carries `rows.maskIgnore` pass true; fresh run reproduced the baseline; compare.mjs blender PASS 12/12; harness.test reads baselines/blender.json (249 passed) |

**Wiring:** 4/4 connections verified

## Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `AquarelleGlobalsPanel.tsx` GlobalSwitch → `aquarelleRecordState.ts` → `engineAdapter` → `Engine.bindGather` → three gather-consumer shaders | `aquarelleParams.value.blendIgnoreMask` → recorded bag `params.blendIgnoreMask` → `toEngineParams` → `this.params.blendIgnoreMask` → `uBlendIgnoreMask` uniform | live signal + recorded stroke bag + toEngineParams mapping | Yes — switch test writes 100 ↔ 0 through the record seam; snapshot carries 100; probe ON/OFF arms (0 vs default 100) produce 40920.78 vs 0 colour rise on the same blank band | ✓ FLOWING |
| `probe.ts` maskIgnore row → `baselines/blender.json` → `harness.test.ts` | paired-arm pre/post/far rect sums + rises | real headless-WebGL2 engine run (`run.mjs`) | Yes — fresh re-run reproduced the baseline excluding timing; compare PASS | ✓ FLOWING |
| `mediums.ts` records + `params.ts` defaults → `DEFAULT_AQUARELLE_PARAMS` → Reset / selection defaults | `blendIgnoreMask` 100 | constants derived (`DEFAULT_CANONICAL_PARAMS`) + acrylic literal | Yes — reset expected literals + mediumSelection defaults pin 100 | ✓ FLOWING |

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package tests for touched files + harness | `pnpm --dir packages/efx-watercolor exec vitest run src/playground/blender.test.ts src/playground/params.test.ts src/playground/mediums.test.ts probe/medium-engine/harness.test.ts` | 4 files passed; 322 tests passed (blender 35, params 27, mediums 11, harness 249) | ✓ PASS |
| Full package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 74 files passed; 1864 passed \| 8 skipped (1872) | ✓ PASS |
| Package build / check | `pnpm --dir packages/efx-watercolor run build` / `run check` | build exit 0 (tsup ESM + DTS); check (tsc --noEmit) exit 0 | ✓ PASS |
| App types | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App view tests (touched files) | `pnpm --dir app exec vitest run src/components/physic-paint/view/{aquarelleParamVisibility,AquarelleGlobalsPanel,mediumSelection,brushGroupMedium}.test.ts` | 4 files passed; 135 tests passed | ✓ PASS |
| App view directory | `pnpm --dir app exec vitest run src/components/physic-paint/view` | 156 files passed, 3612 passed; only the pre-existing allow-listed `PhysicsPaintReferenceGhost.test.ts` fails (8 failed) | ✓ PASS |
| Top bar unchanged | `pnpm --dir app exec vitest run src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` | 65 passed; source diff empty for PhysicsPaintTopBar.tsx across the 4 commits | ✓ PASS |
| Cargo brush_responses | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | 29 passed, 0 failed | ✓ PASS |
| Cargo script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | 30 passed, 0 failed | ✓ PASS |
| Debt-marker scan over changed files | `git diff --name-only 1161841c1..HEAD \| xargs grep -n -E "TBD\|FIXME\|XXX\|TODO\|HACK\|PLACEHOLDER"` | 0 matches | ✓ PASS |
| SKILL.md keywords | `grep -c blendIgnoreMask / uBlendIgnoreMask / "Ignore paint mask" SKILL.md` | 7 / 3 / 3 | ✓ PASS |
| Typo quick-id scan | `grep -rn "261227-05-ctf" app packages .claude` | 0 matches | ✓ PASS |
| Task commits valid | `gsd-tools query verify.commits e961d18a3 b8888e140 21bc8dea5 a99423646` | all_valid true (4/4); HEAD a99423646 | ✓ PASS |

## Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| blender (fresh re-run) | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` then `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` | exit 0; pass true; 8 rows (blankInert, borderBlend, gatherStructure, reliefDeposit, coupled, maskIgnore, replay, screen); maskIgnore pass true (ON rise colour 40920.781245 / cover 372.163877, OFF post zero, far zero); digests paper 1a37a3b7 / transparent 29531877 / white 1ed9fa19 / pigment 86c49bbb; visibleAlphaSamples 5760; compare PASS 12/12; rows/thresholds/digests equal to committed baseline excluding timings | ✓ PASS |
| neutral-identity (fresh re-run) | `run.mjs --gate neutral-identity` then `compare.mjs neutral-identity` | exit 0; PASS 12/12; digests paper d2bd637a / transparent 291d4a11 / white 6ba88334 / pigment 13b8af1d unchanged | ✓ PASS |
| watercolor-50 (fresh re-run) | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` then `compare.mjs watercolor-50` | exit 0; PASS 12/12; digests 2b4a86d7 / 7f56e401 / bc74be59 / 432f3a3f; baseline untouched | ✓ PASS |

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| ctf-01 | 261227-ctf-PLAN.md | canonical key + defaults + toEngineParams mapping + engine Params/DEFAULT_PARAMS | ✓ SATISFIED | Truth 1; params.test 27 + blender.test 35 + mediums.test 11 passed |
| ctf-02 | 261227-ctf-PLAN.md | conditional gate in the three gather consumers + uBlendIgnoreMask + bindGather bind + OFF literal | ✓ SATISFIED | Truths 2, 3; shaders 3 uniforms + 3 gate literals; Engine 6597; probe maskIgnore row |
| ctf-03 | 261227-ctf-PLAN.md | recorded per stroke + selection defaults (AQUARELLE_GLOBAL_KEYS, DEFAULT 100, medium records) | ✓ SATISFIED | Truth 5; record state 154/243/280; mediumSelection 22 + brushGroupMedium 16 passed |
| ctf-04 | 261227-ctf-PLAN.md | "Ignore paint mask" switch row in Blend context Paint tab; top bar unchanged | ✓ SATISFIED | Truth 4; panel 61 + visibility 36 passed; PhysicsPaintTopBar untouched (65 passed) |
| ctf-05 | 261227-ctf-PLAN.md | probe maskIgnore paired-arm row + re-recorded baseline + harness pins + other baselines byte-identical | ✓ SATISFIED | Truth 6; fresh probe + compare PASS; baselines diff only blender.json; harness 249 passed |
| ctf-06 | 261227-ctf-PLAN.md | SKILL.md Blend entry + description keywords | ✓ SATISFIED | Truth 7; SKILL.md lines 3, 226-243; greps 7/3/3 |
| ctf-07 | 261227-ctf-PLAN.md | full gate set + SUMMARY with 9 SPEC UAT rows PENDING | ✓ SATISFIED (live sign-off is human) | Truth 7; all gates re-run green; SUMMARY 9 `| PENDING |` rows |

**Coverage:** 7/7 requirements satisfied (no orphaned requirements — quick task has no REQUIREMENTS.md mapping).

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------ | ------- | -------- | --------------- | ------- |
| `packages/efx-watercolor/src/playground/blender.test.ts` | ctf-01, ctf-02 | 35 | 0 | No | Value + behavioural pins (shader text, Engine wiring, params mapping, medium records) | PASS |
| `packages/efx-watercolor/src/playground/params.test.ts` | ctf-01 | 27 | 0 | No | Value (mapping, defaults, fallbacks) | PASS |
| `packages/efx-watercolor/src/playground/mediums.test.ts` | ctf-01, ctf-03 | 11 | 0 | No | Value (key list, records, record-vs-default) | PASS |
| `packages/efx-watercolor/probe/medium-engine/harness.test.ts` | ctf-05 | 249 | 0 | No (pins the recorded baseline; probe independently re-run reproduced it) | Value | PASS |
| `app/.../aquarelleParamVisibility.test.ts` | ctf-04 | 36 | 0 | No | Value (row law, order, counts, labels) | PASS |
| `app/.../AquarelleGlobalsPanel.test.ts` | ctf-03, ctf-04 | 61 | 0 | No | Render/behaviour (role=switch, aria-checked, click writes 100 ↔ 0, hidden in other contexts) + source pins | PASS |
| `app/.../mediumSelection.test.ts` | ctf-03 | 22 | 0 | No | Value (key order, defaults, snapshot, key count 32) | PASS |
| `app/.../brushGroupMedium.test.ts` | ctf-03 | 16 | 0 | No | Value (MEDIUM_KEYS, counts) | PASS |

**Disabled tests on requirements:** 0 → no blocker
**Circular patterns detected:** 0 → no blocker (probe baseline independently reproduced by a fresh run)
**Insufficient assertions:** 0

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | none (TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER scan over all 18 committed task files: 0 matches; no stub/placeholder introduced — GlobalSwitch writes through real setters, shader gate is the real gate, probe row carries measured evidence) | — | — |

**Anti-patterns:** 0 found (0 blockers, 0 warnings)

Informational observations (not findings):
- Documented deviation (accepted by orchestrator): the 7 legacy blender probe Blend strokes are pinned `blendIgnoreMask: 0` instead of running on the default-ON path — the default-ON path moves `borderBlend` below its threshold at Body 0 (cover ceiling 0.5 keeps the 0.55–0.85 ramp active on painted pixels). The legacy rows therefore remain the 261226-qeu masked-law evidence (byte-identical to the pre-task baseline, verified old vs new: all 7 rows IDENTICAL), while the new `maskIgnore` paired-arm row is the default-ON evidence (ON arm omits the key; OFF arm passes 0). No must-have truth or SPEC requirement is affected.
- `extract` note: `aquarelleRecordState.ts` JSDoc says "quick 261227-ctf" (plan text carried the mistyped "261227-05-ctf"); canonical id used throughout, 0 stray matches.
- `261227-ctf-SUMMARY.md` is present but untracked in git (the SUMMARY states the orchestrator owns the docs commit) — same as the o78/qeu precedent; artifact exists as the plan requires.
- Pre-existing app test failure: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed of 17) — allow-listed, untouched by this task.

## Human Verification Required

### 1. Blend across a painted stroke's border, Ignore paint mask ON (default) — SPEC row 1

**Test:** Paint a stroke, select Blend with Ignore paint mask ON (default) and blend across the stroke's border onto blank paper.
**Expected:** The stroke's border can be brushed out onto blank paper — carried colour deposits on the paper with the brush's texture.
**Why human:** Whether the live border reads as brushed-out pigment with the brush's own texture is the artist's look judgment; the probe maskIgnore row asserts a numeric colour/cover rise on a synthetic blank band only.

### 2. Ignore paint mask OFF — SPEC row 2

**Test:** Turn Ignore paint mask OFF and repeat the border blend.
**Expected:** The previous behaviour — the Blend is confined to the painted pixels; blank paper stays blank.
**Why human:** Live visual clipping to the painted area is on-screen; the probe OFF arm stays zero on its blank band and the legacy rows are byte-identical, but the artist's confirmation is user-side.

### 3. Blend on a fully blank sheet — SPEC row 3

**Test:** Select Blend on a blank sheet and stroke.
**Expected:** Inert — no stroke, no touch.
**Why human:** Live no-touch behaviour is interactive; the probe blankInert row (digest equality, sums all zero) plus the stamp guard are automated-only evidence.

### 4. A fully blank area far from any paint with the option ON — SPEC row 4

**Test:** With Ignore paint mask ON, blend over a painted area and extend far beyond it onto blank paper.
**Expected:** The fully blank area far from paint stays blank (the carried colour is zero there).
**Why human:** The live far-blank appearance is a visual check; the probe farRect measures zero of the synthetic scene only.

### 5. Blend strength 0 / 100, Dilution 0 / 100 — SPEC row 5

**Test:** Compare Blend strength 0 and 100, then Dilution 0 and 100.
**Expected:** Unchanged blend weight / spread.
**Why human:** Calibrated feel at the range ends is a human judgment; automated tests and the probe exercise the 0.5 defaults and the 0-inert control.

### 6. Relief rows (Emboss / Edge thickness / Pressure thickness) — SPEC row 6

**Test:** Set Emboss / Edge thickness / Pressure thickness in the Blend context and stroke.
**Expected:** Unchanged relief + edge-thickness ridge.
**Why human:** The live relief look is a visual judgment; the probe reliefDeposit row and source checks are automated-only.

### 7. Paint tab with the Blend — SPEC row 7

**Test:** Open the Paint tab with the Blend tool selected.
**Expected:** The Ignore paint mask toggle is present beside Blend strength / Dilution; the top bar keeps its three rows.
**Why human:** Live Paint-tab row rendering/order and the top-bar layout are on screen; render tests assert the switch role, aria-checked, label, 100 ↔ 0 writes, 6 blender rows and the untouched top bar.

### 8. Undo / redo, leave-reopen, Play Script bake — SPEC row 8

**Test:** Draw a Blend stroke with the switch toggled, undo, redo, leave/reopen, run Play Script bake.
**Expected:** One undo restores; replay matches live (the option is recorded per stroke).
**Why human:** Undo/redo, leave-reopen and Play Script bake are live-app flows; the record-state tests and probe replay row assert the record loop and engine-level replay only.

### 9. Another tool afterwards (Medium / Watercolor / Water / Eraser) — SPEC row 9

**Test:** After a Blend stroke, use Medium / Watercolor / Water / Eraser.
**Expected:** Unchanged — every existing tool and brush baseline byte-identical.
**Why human:** The live no-regression check is user-side; the fresh neutral-identity and watercolor-50 compares plus the baselines diff assert engine-level identity.

## Gaps Summary

**No gaps found.** All 7 must-have truths are verified in the codebase against fresh probe runs and reproduced tests: the canonical 0..100 / default 100 key and its 0..1 engine mapping; the conditional blank-paper gate in the three gather consumers behind the `uBlendIgnoreMask` uniform bound in `bindGather` (behaviourally proven by the fresh `maskIgnore` probe row — ON rises 40920.78 colour / 372.16 cover, OFF and far-zero); OFF reducing to the 261226-qeu literal with the legacy rows byte-identical; the mixed-case `Ignore paint mask` switch row (6 blender rows, top bar untouched); the per-stroke recording through `AQUARELLE_GLOBAL_KEYS` / defaults / medium records and the single `toEngineParams` seam; the re-recorded `baselines/blender.json` with only that baseline changed and neutral-identity / watercolor-50 freshly reproduced; and SKILL.md plus the green gate set with the 9 SPEC live-UAT rows PENDING. The 9 SPEC acceptance rows are the artist's live UAT and remain PENDING (never marked passed); the status is therefore `human_needed`, not `passed`.

## Verification Metadata

**Verification approach:** Goal-backward (quick-task PLAN must_haves; ROADMAP has no phase entry for a quick task)
**Must-haves source:** 261227-ctf-PLAN.md frontmatter (7 truths, 9 artifacts, 4 key_links)
**Automated checks:** package build/check + full package vitest (74 files, 1864 passed | 8 skipped) + touched package tests (322) + harness (249) + app tsc + app touched tests (135) + app view dir (156 files, only allow-listed failure) + PhysicsPaintTopBar (65) + fresh blender / neutral-identity / watercolor-50 probes + compares + cargo brush_responses (29) / script_library (30) + baselines scope diff + debt-marker scan + SKILL.md keyword greps + commit validity (4/4)
**Human checks required:** 9 (SPEC live UAT rows PENDING) + 0 behaviour-unverified truths
**Re-verification:** No — initial verification

---

_Verified: 2026-12-27T08:45:14.607Z_
_Verifier: Claude (gsd-verifier)_
