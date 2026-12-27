---
phase: 261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/mediums.ts
  - packages/efx-watercolor/src/playground/blender.test.ts
  - packages/efx-watercolor/src/playground/params.test.ts
  - packages/efx-watercolor/src/playground/mediums.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
  - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  - app/src/components/physic-paint/view/mediumSelection.test.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - .claude/skills/efx-studio-paint/SKILL.md
  - .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md
autonomous: true
requirements:
  - ctf-01
  - ctf-02
  - ctf-03
  - ctf-04
  - ctf-05
  - ctf-06
  - ctf-07
estimate:
  tokens: 60000
  raw_tokens: 120000
  tasks: 3
  confidence: high
assumption_delta_decision:
  primary_noun: "the Blend tool's stroke law (the 261226-qeu pigment-free Medium stroke and its blank-paper gate)"
  decision: no-change
  rationale: "The 2026-12-26 artist request adds ONE Blend option on top of the approved 261226-qeu law: a numeric canonical key blendIgnoreMask (0..100, default 100 = ON) that skips the existing uBlend blank-paper gate in the three gather-consumer shaders through one new uniform bound in bindGather. The stroke law (pigment-free Medium, convex deposit, relief/ridge passes, stamp guard, carrier uBlend roles, smear solid-paint gate, blendWeight/blendSpread mapping) is untouched; OFF (0) restores the 261226-qeu gate byte-identically; every other tool and brush baseline stays byte-identical."
must_haves:
  truths:
    - "The Blend option blendIgnoreMask exists as a canonical 0..100 key with default 100 (ON = ignore the paint mask); absent or non-finite input maps to the default 100 -> engine 1 (ON); 0 maps to engine 0 (OFF, the 261226-qeu masked law)."
    - "With the option ON the three gather-consumer shaders skip the blank-paper gate (the gate condition requires uBlendIgnoreMask < 0.5): the carried canvas colour deposits through the existing convex lerp onto previously-blank pixels beside painted paint, while blank far from any paint stays blank (carried 0)."
    - "With the option OFF the gate condition reduces to the 261226-qeu literal (uBlend > 0.5) and the Blend is clipped to the painted area byte-identically; the carrier uBlend roles, the smear solid-paint gate, the relief passes and the stamp guard are unchanged."
    - "The Blend context Paint tab shows a mixed-case switch row 'Ignore paint mask' beside Blend strength and Dilution (fixed, blender-only); the Blender top bar keeps its three rows (Brush size, Blend strength, Dilution)."
    - "The option is recorded per stroke (numeric bag key in AQUARELLE_GLOBAL_KEYS, default 100 in DEFAULT_AQUARELLE_PARAMS and both medium records); live, replay and bake read the same value through toEngineParams; undo/redo and saved-response handling use the same key list."
    - "The blender probe scenario carries the maskIgnore evidence row (ON arm with the key absent rises on the blank band; OFF arm with 0 keeps it blank; a far-blank rect stays zero in the ON arm); baselines/blender.json is re-recorded; every other baseline (neutral-identity, watercolor-50, every brush baseline) is byte-identical."
    - "SKILL.md documents the blendIgnoreMask option, the uBlendIgnoreMask uniform gate and the ON/OFF law; the full gate set is green and the SUMMARY lists the 9 SPEC live-UAT rows PENDING (automated verification is not live UAT)."
  artifacts:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - .claude/skills/efx-studio-paint/SKILL.md
    - .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md
  key_links:
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: packages/efx-watercolor/src/playground/params.ts
      via: "blendIgnoreMask rides AQUARELLE_GLOBAL_KEYS into every recorded bag; toEngineParams maps 0..100 onto 0..1 (absent/non-finite -> default 100 -> 1)"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "bindGather binds uBlendIgnoreMask from this.params.blendIgnoreMask beside uBlend; the three gather consumers gate with `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= ...`"
    - from: app/src/components/physic-paint/view/aquarelleParamVisibility.ts
      to: app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
      via: "the fixed blender row 'Ignore paint mask' (blendIgnoreMask) renders as a role=switch row beside Blend strength / Dilution through isAquarelleParamRowVisible"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/probe/medium-engine/baselines/blender.json
      via: "the maskIgnore paired-arm row recorded into baselines/blender.json and checked by run.mjs --gate blender / compare.mjs blender and harness.test.ts"
---

<objective>
Add ONE Blend option — `blendIgnoreMask`, default ON (ignore the paint mask) — per SPECS/v2.2.1/GSD-QUICK-PROMPT-13-blend-ignore-paint-mask.md (artist request 2026-12-26, live UAT after 261226-qeu approved: "is it possible to have an option pour ignorer le masque de la peinture en mode blend (par défaut), effectivement quand on blend on ne peut pas brosser les bords du stroke sur le papier").

Purpose: the 261226-qeu Blend stroke is clipped to the painted area by the blank-paper gate (`a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0))` under `uBlend > 0.5`). This option lets the artist brush the stroke's border out onto blank paper: with the option ON the gate is skipped and the carried canvas colour deposits through the existing convex lerp `ink <- ink*(1-a) + carried*a` onto blank pixels; blank far from any paint stays blank by construction (carried 0). OFF restores the 261226-qeu law byte-identically.

Output: `blendIgnoreMask` canonical key (0..100, default 100) + engine `Params.blendIgnoreMask` (0..1, default 1); the conditional gate + `uBlendIgnoreMask` uniform in bristleDepositFS / bristleCoverFS / bristleCoverLayerFS bound in bindGather; the medium records and the app record state carry the key; a switch row "Ignore paint mask" in the Blend context Paint tab; the probe maskIgnore row with re-recorded baselines/blender.json and rewritten pins; SKILL.md Blend entry; full gate set green; SUMMARY.md with the 9 SPEC UAT rows PENDING.

The law (settled for this plan):
- §1 Option + storage shape — canonical `blendIgnoreMask` 0..100, default 100 (ON = ignore the mask); 0 = OFF. Numeric, not boolean: the recorded bag is `Record<string, number>` (TS) / `HashMap<String, f64>` (Rust), so a number is the only shape that round-trips live, replay and bake without a payload/codec change. `toEngineParams` maps `clamp01(num(p.blendIgnoreMask, d.blendIgnoreMask) / 100)` onto engine 0..1 (`DEFAULT_PARAMS.blendIgnoreMask: 1`): absent or non-finite input falls back to canonical 100 -> 1 -> ON. Shader threshold at 0.5: `uBlendIgnoreMask < 0.5` means the mask applies (OFF); `>= 0.5` means ignored (ON). The UI switch writes 100 (ON) / 0 (OFF) and reads ON as `params.blendIgnoreMask >= 50`.
- §2 Shaders + engine bind — in each of the three gather consumers (`bristleDepositFS` 2244/2257, `bristleCoverFS` 2398/2408, `bristleCoverLayerFS` 2994/3004) add `uniform float uBlendIgnoreMask;` right after the existing `uniform float uBlend;` and change the gate line to `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));`. `bindGather` binds `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` immediately after the `uBlend` bind (Engine.ts:6591); `setParams` (Object.assign) has already applied the stroke's mapped params so the bind reads the current dab's option. Programs that do not declare the uniform get a null location and `gl.uniform1f(null, x)` is a no-op (existing pattern). NOT changed: the carrier's `uBlend` roles (shaders.ts 937/1041/1055; carrierPass 6101), the smear's own solid-paint gate (`smear *= smoothstep(...snapB.a...)` — the general §3 pickup law, shaders.ts 2276), the relief passes, the stamp guard (Engine.ts:5124), BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL, the blendWeight/blendSpread mapping. With `blendIgnoreMask` 0 the condition `uBlend > 0.5 && 0 < 0.5` is exactly the 261226-qeu literal `uBlend > 0.5` — OFF is the old law byte-identically.
- §3 Params + records — params.ts `AquarelleCanonicalParams` gains `blendIgnoreMask: number` (beside blendStrength / dilution); `DEFAULT_CANONICAL_PARAMS.blendIgnoreMask = 100`; `toEngineParams` maps it on the clamp01 /100 table. mediums.ts `MediumParamKey` gains `'blendIgnoreMask'` after `'dilution'`; `WATERCOLOR_PARAMS` derives `DEFAULT_CANONICAL_PARAMS.blendIgnoreMask`; the acrylic record states `blendIgnoreMask: 100` after `dilution: 50` — so Reset restores ON and `applyAquarelleMedium` lands it like its two neighbours.
- §4 App record + UI — `AquarelleGlobalParams.blendIgnoreMask: number` (JSDoc), `AQUARELLE_GLOBAL_KEYS` adds `'blendIgnoreMask'` after `'dilution'`, `DEFAULT_AQUARELLE_PARAMS.blendIgnoreMask = 100`. The existing record loop, snapshot, selection-write allowlist, saved-response filter and Reset all iterate the key list — no other record-state code changes. `AQUARELLE_PARAM_ROWS` gains a frozen row `{ key: 'blendIgnoreMask', label: 'Ignore paint mask', group: 'paint', fixed: true, blender: true }` after `dilution` and before `lift`; the blender arm already harvests `blender === true` rows (now 6: the three Relief rows + the three fixed rows). `AquarelleGlobalsPanel` renders a switch row (role="switch", `.physics-paint-script-switch` chrome, mixed-case label "Ignore paint mask") right after the Dilution slider, gated by `isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')`; a click writes 100/0 through `setAquarelleParam` then `commitAquarelleSelectionParam`. PhysicsPaintTopBar.tsx is NOT touched — its explicit key lookups keep the three Blender rows (Brush size, Blend strength, Dilution) and its `isAquarelleParamRowVisible` occurrence count stays 14.
- §5 Probe + baseline — the blender scenario gains the `maskIgnore` row between `coupled` and `replay` (the screen row MUST stay last — it leaves the sheet painted): a painted underlay bar plus a Blend stroke whose footprint straddles the bar's border, two arms on fresh sheets with the same mutation ids (same trace seed), the only difference the option — ON arm omits the key from the bag (the absent-key path -> default 100 -> ON), OFF arm passes `blendIgnoreMask: 0`. Evidence: a blank band rect inside the Blend footprint but outside the bar (pre sums zero) rises in the ON arm (colour + cover) and stays zero in the OFF arm; a far-blank rect stays zero in the ON arm. Two new thresholds re-derived from measurement (`maskColourRiseMin`, `maskCoverRiseMin`), never loosened to pass. Re-record baselines/blender.json from a real run; every other baseline (neutral-identity, watercolor-50, every brush baseline) byte-identical.
- §6 Skill docs — SKILL.md description keywords gain blendIgnoreMask / uBlendIgnoreMask / Ignore paint mask; the Blend entry (175-246) documents the option, the uniform gate and the ON/OFF law.

Requirement map:
- ctf-01: blendIgnoreMask canonical key + default 100 + toEngineParams mapping + engine Params/DEFAULT_PARAMS (Task 1)
- ctf-02: conditional blank-paper gate in the three gather consumers + uBlendIgnoreMask uniform + bindGather bind + OFF reduces to the 261226-qeu literal (Task 1)
- ctf-03: recorded per stroke + selection defaults — AQUARELLE_GLOBAL_KEYS, DEFAULT_AQUARELLE_PARAMS, medium records, MediumParamKey (Task 1 records, Task 2 app record state)
- ctf-04: the "Ignore paint mask" switch row in the Blend context Paint tab beside Blend strength / Dilution; top bar unchanged (Task 2)
- ctf-05: probe maskIgnore paired-arm row + re-recorded baselines/blender.json + harness pins + every other baseline byte-identical (Task 3)
- ctf-06: SKILL.md Blend entry + description keywords (Task 3)
- ctf-07: full gate set + SUMMARY.md with the 9 SPEC UAT rows PENDING (Task 3)
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@SPECS/v2.2.1/GSD-QUICK-PROMPT-13-blend-ignore-paint-mask.md
@.planning/quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/261226-qeu-PLAN.md
@packages/efx-watercolor/src/playground/shaders.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/playground/params.ts
@packages/efx-watercolor/src/playground/mediums.ts
@packages/efx-watercolor/src/playground/blender.test.ts
@packages/efx-watercolor/src/playground/params.test.ts
@packages/efx-watercolor/src/playground/mediums.test.ts
@packages/efx-watercolor/probe/medium-engine/probe.ts
@packages/efx-watercolor/probe/medium-engine/harness.test.ts
@packages/efx-watercolor/probe/medium-engine/baselines/blender.json
@app/src/components/physic-paint/view/aquarelleParamVisibility.ts
@app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
@app/src/components/physic-paint/view/aquarelleRecordState.ts
@app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
@app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
@app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
@app/src/components/physic-paint/view/mediumSelection.test.ts
@app/src/components/physic-paint/view/brushGroupMedium.test.ts
@.claude/skills/efx-studio-paint/SKILL.md

Anchor spot-check verified at HEAD aa0df5faa (branch dev) — line numbers may drift a few lines; grep the exact identifier to relocate:

- packages/efx-watercolor/src/playground/shaders.ts: carrier `uniform float uBlend;` 937, `wet = mix(wet, 1.0, uBlend);` 1041, `if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0;` 1055; bristleDepositFS gate pair 2244 (`uniform float uBlend;` + comment) / 2257 (gate line) / 2270 (smear mix) / 2276 (smear solid-paint gate — unchanged); bristleCoverFS 2398 / 2408 / 2415; bristleCoverLayerFS 2994 / 3004 / 3017. Each gate line is preceded by `float a = clamp(g.coverage, 0.0, 1.0);` + `if (a <= 1e-3) discard;` and followed by a second `if (a <= 1e-3) discard;`.
- packages/efx-watercolor/src/playground/Engine.ts: Params blend keys 173-174; DEFAULT_PARAMS blend defaults 205-207; `private dabBlend = false;` 838; stamp guard 5124; carrierPass `uBlend` bind 6101; bindGather `uWetSeconds` 6590, `uBlend` 6591, closing `}` 6592; `ZERO_PIGMENT` 6080; `setParams(p: Partial<Params>) { Object.assign(this.params, p); }` 2638; radius('blender') 4302; snapshot gate 6632.
- packages/efx-watercolor/src/playground/params.ts: blendStrength/dilution JSDoc + fields 85-99; DEFAULT_CANONICAL_PARAMS blend pair 204-206; `num` 229-231; `clamp01` 239-241; toEngineParams blend mapping 330-333.
- packages/efx-watercolor/src/playground/mediums.ts: MediumParamKey union 53-78 (blendStrength 67, dilution 68); WATERCOLOR_PARAMS 97-128 (blendStrength 111, dilution 112); acrylic record literal 187-188.
- packages/efx-watercolor/src/playground/blender.test.ts (453 lines): constants 73-80 (`BLANK_GATE` at 77-78); gather-consumer gate loop 161-174; gather untouched 176-184; o78 deletions 186-189 (`SHADERS_SOURCE` not `/blender/i` — blendIgnoreMask / uBlendIgnoreMask do not match); bindGather pins 313-321; params pins 349-388; payload/adapter/deposit pins 394-452.
- packages/efx-watercolor/src/playground/params.test.ts: full engine-params `toEqual` literal 69; blend pair mapping loop 128-138; absent/non-finite fallback pins 157-162; default pins 178-181.
- packages/efx-watercolor/src/playground/mediums.test.ts: medium key list 34-35; value pins 105-107 and 144-145; record-vs-default pins 228-229.
- packages/efx-watercolor/probe/medium-engine/probe.ts: blender helpers 10125-10195 (BLENDER_SCENE_BRUSH 'bristle-round' 10128; BLENDER_MUTATION_BASE 0x6d65b2 10129; BlenderStrokeOpts 10141-10149; blenderStrokeParams 10152-10161; blenderEntry 10165-10182; blenderRun / blenderRunVertical 10185-10203); blenderRectSums 10309-10330; blenderFieldDigest 10333-10348; blenderColourMagnitude 10441-10451; blender scenario 16413-17053 (`mut` 16449-16470; thresholds 16488-16506; row blankInert 16520; row borderBlend 16569-16752; row gatherStructure 16754-16801; row reliefDeposit 16803-16900; row coupled 16902-16952; row replay 16954-17005; row screen 17007-17029; `rows` 17031-17039; blenderCapture 17040-17052); dispatch `if (scenario === 'blender') return` ~17085.
- packages/efx-watercolor/probe/medium-engine/harness.test.ts: blender describe 4379-4627 (BLENDER_ROWS 4382-4390; registration pins 4392-4436; helper presence list 4439-4466; baseline shape 4467-4485 (`slice(0, 6)` at 4477); constants `toEqual({ diluteSpread: 0.5 })` 4487-4488; thresholds 17-key `toEqual` 4489-4507; row evidence 4524-4594; baselines dir 21-file list + neutral digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d 4596-4626).
- app/src/components/physic-paint/view/aquarelleParamVisibility.ts: row-count doc comment 187-198 ("twenty-six rows"); blendStrength row 348-356, dilution row 357-363, lift 364; blender arm 384-389 (`(row.blender === true || row.group === 'relief') && row.hidden !== true`); visibleAquarelleParamGroups 420-432.
- app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx: GlobalSlider 110-144; onGlobalChange 197-199; onGlobalCommit 206-208; fixed rows 534-567 (blendStrength 535-542, dilution 543-550, edgeFade 551-559, Grain `activeTool !== 'blender'` 560-567); groups loop 569-585.
- app/src/components/physic-paint/view/aquarelleRecordState.ts: AquarelleGlobalParams blend JSDoc + keys 133-144; AQUARELLE_GLOBAL_KEYS 215-247 (blendStrength 231, dilution 232); DEFAULT_AQUARELLE_PARAMS 249-287 (blend 266-267); applyAquarelleMedium 479-493; aquarelleParamsEqual 990-998; landAquarelleSavedResponse 1154-1170; resetAquarellePaintSettings 1189-1246; setAquarelleParam 1249-1254; snapshotAquarelleRecord 1759-1824 (record loop 1779-1781); updateAquarelleStrokesInScript key allowlist + finite check 2241-2242.
- app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx (NOT edited): ScriptRecordingSwitch 222-250, LiftEditSwitch 261-288 (the `.physics-paint-script-switch` markup precedent — track/knob/label spans, class from physicsPaintStudio.css 873-950); blendStrengthRowVisible / dilutionRowVisible 569-570; blend sliders 713-746. Its `isAquarelleParamRowVisible` count pin is 14 (PhysicsPaintTopBar.test.ts 905).
- app tests: aquarelleParamVisibility.test.ts — B_KEYS 79, fixed flags 133-140, shows loop 150-156, hides loop 186-189, count pins 206-213, labels test 573-599 (order pin 598); AquarelleGlobalsPanel.test.ts — RESET_EXPECTED 266-311 (blend 283-284) and ACRYLIC_RESET_EXPECTED 316-350 (blend 332-333) are JSON.stringify order-sensitive, blender describe 1149-1255; mediumSelection.test.ts — blend pins 124-140, `toHaveLength(31)` 157, sorted bag 218-250; brushGroupMedium.test.ts — MEDIUM_KEYS 85-114 (blend 99-100), bag key pin 524-527 (message "thirty-one keys"), record-vs-default derived from MEDIUM_KEYS.
- .claude/skills/efx-studio-paint/SKILL.md: description line 3 keywords (Blend tool ... Blend blank-paper gate); Blend entry 175-246.

Key conventions:
- All body paths are repo-root-relative; every `<automated>` command assumes cwd at the repo checkout root. pnpm only (`pnpm --dir <pkg> ...`), never npm. Never start the dev server. Never run vitest in watch mode — always `vitest run` (the app `test` script IS watch mode: never call it).
- 3 tasks; atomic commits are owned by the orchestrator (do not commit yourself).
- No fenced code blocks inside <action>; describe identifiers, signatures, uniforms and behavior in prose.
- The package `run check` (tsc) covers src/**/*.ts only — probe.ts is not type-checked by it and no test imports probe.ts (harness.test.ts reads it as a string). The app resolves the package from its built dist: Task 2 runs after Task 1's `run build` (the `MediumParamKey` union gains the key in dist types). Task 1 runs only its three touched test files; the full package vitest (which includes probe/medium-engine/harness.test.ts pinning the current baseline) runs in Task 3 after the probe and baseline are updated.
- No new dependencies (package.json / lockfile / Cargo.toml untouched). No payload/codec changes — the numeric bag key rides the existing `Record<string, number>` / `HashMap<String, f64>`. No `useState` in app code; Preact signals only; no render-body signal writes.
- UI copy is never uppercase (mixed case: "Ignore paint mask"). Reuse the shared `.physics-paint-script-switch` switch chrome (track/knob/label spans) and the `.physics-paint-option-row aquarelle-param-row` wrapper.
- Live UAT rows stay PENDING (artist sign-off) — no done before live UAT; automated verification is not live UAT.
- The 261226-qeu stroke law stays intact: the guard (`blend && (!isSurfaceBristleResponse(this.brush) || P.blendStrength <= 0 || !(this.hasPaint || this.wetPeak > 0))`), the pigment-free carrier, the convex deposit, the relief/ridge passes, the carrier uBlend roles and the smear solid-paint gate are not edited.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: blendIgnoreMask params + the conditional blank-paper gate (three gather consumers) + uBlendIgnoreMask uniform bound in bindGather + package test pins</name>
  <files>
    packages/efx-watercolor/src/playground/shaders.ts,
    packages/efx-watercolor/src/playground/Engine.ts,
    packages/efx-watercolor/src/playground/params.ts,
    packages/efx-watercolor/src/playground/mediums.ts,
    packages/efx-watercolor/src/playground/blender.test.ts,
    packages/efx-watercolor/src/playground/params.test.ts,
    packages/efx-watercolor/src/playground/mediums.test.ts
  </files>
  <behavior>
    - params.ts: DEFAULT_CANONICAL_PARAMS.blendIgnoreMask === 100 (canonical 0..100, default ON); DEFAULT_PARAMS.blendIgnoreMask === 1 (engine 0..1); the canonical type carries blendIgnoreMask.
    - toEngineParams: blendIgnoreMask 0 -> 0 (OFF = the masked 261226-qeu law), 50 -> 0.5, 100 -> 1 (ON), 250 -> 1, -40 -> 0; absent {} -> 1, NaN -> 1, NEGATIVE_INFINITY -> 1 (absent/non-finite defaults ON, never OFF).
    - mediums.ts: MediumParamKey includes 'blendIgnoreMask' after 'dilution'; both medium records (watercolor via WATERCOLOR_PARAMS derived from DEFAULT_CANONICAL_PARAMS, and the acrylic record literal) state blendIgnoreMask 100; Object.keys of the watercolor record equals the other medium keys (the record remains a full Record<MediumParamKey, number>).
    - shaders.ts: each of bristleDepositFS, bristleCoverFS, bristleCoverLayerFS declares `uniform float uBlendIgnoreMask;` beside its `uniform float uBlend;` and carries the conditional gate literal `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));` after the coverage line with the post-gate discard after it; the old unconditional gate literal `if (uBlend > 0.5) a *= ...` no longer exists anywhere in SHADERS_SOURCE; bristleCarrierFS declares NO uBlendIgnoreMask and keeps its uBlend roles (wet mix, first-dab seed) unchanged; BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL contain no uBlendIgnoreMask; the smear solid-paint gate and the smear wet mix are unchanged.
    - Engine.ts: bindGather contains `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` immediately after the `uBlend` bind; carrierPass contains NO uBlendIgnoreMask bind; the stamp guard, the carrier uBlend bind, the relief passes, the dabBlend flag and the snapshot gate are unchanged.
    - params.ts JSDoc documents the option (0..100, default 100 = ON = skip the blank-paper gate; 0 = OFF = the 261226-qeu masked law).
  </behavior>
  <action>
Per the settled law in <objective> §1-§3 and §6. Settle the exact storage shape as a numeric canonical key: blendIgnoreMask 0..100, default 100 = ON (ignore the paint mask), mapped onto engine 0..1 by the clamp01 /100 table, shader gate active when the uniform < 0.5. Work in this order so src stays type-clean:

1. packages/efx-watercolor/src/playground/params.ts:
   - AquarelleCanonicalParams: after the `dilution: number` field (99) add a JSDoc block and `blendIgnoreMask: number`: quick 261227-ctf — the Blend tool's paint-mask option, 0..100, default 100 (ON). 100 = ignore the paint mask: the engine maps it to the uBlendIgnoreMask uniform 1 and the three gather-consumer shaders skip the uBlend blank-paper gate, so the carried canvas colour deposits onto blank pixels through the convex lerp (blank far from paint stays blank: carried 0). 0 = OFF: the gate runs (the 261226-qeu masked law, byte-identical). The engine normalises it to 0..1; the shader gate requires uBlendIgnoreMask < 0.5.
   - DEFAULT_CANONICAL_PARAMS: after `dilution: 50,` (206) add `blendIgnoreMask: 100,` with a one-line comment (default ON — ignore the paint mask).
   - toEngineParams: after the `dilution: clamp01(...)` line (333) add `blendIgnoreMask: clamp01(num(p.blendIgnoreMask, d.blendIgnoreMask) / 100),` with a comment naming the 261227-ctf option and the ON default (absent/non-finite -> d.blendIgnoreMask 100 -> 1).

2. packages/efx-watercolor/src/playground/mediums.ts:
   - MediumParamKey union: add `| 'blendIgnoreMask'` directly after `| 'dilution'` (68).
   - WATERCOLOR_PARAMS: after `dilution: DEFAULT_CANONICAL_PARAMS.dilution,` (112) add `blendIgnoreMask: DEFAULT_CANONICAL_PARAMS.blendIgnoreMask,` (derived, never retyped — 100).
   - The acrylic record literal: after `dilution: 50,` (188) add `blendIgnoreMask: 100,` with a short comment (quick 261227-ctf: ON by default in both records).

3. packages/efx-watercolor/src/playground/shaders.ts — one gate, three sites, nothing else:
   - In bristleDepositFS, bristleCoverFS and bristleCoverLayerFS: add a `uniform float uBlendIgnoreMask;` declaration line with a short comment ("261227-ctf: 1 = ignore the Blend paint mask (skip the blank-paper gate)") directly after each shader's existing `uniform float uBlend;` line (2244 / 2398 / 2994).
   - Replace the gate line at 2257 / 2408 / 3004 with the conditional form: `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));`. Adjust the one-line comment above each gate so it reads as the blank-paper gate that runs unless the ignore-mask option is on. Leave the preceding coverage line, the following `if (a <= 1e-3) discard;`, the smear wet mix (2270 / 2415 / 3017) and the smear solid-paint gate (2276) byte-identical.
   - Do NOT touch bristleCarrierFS (its uBlend roles at 937 / 1041 / 1055 stay), BRISTLE_GATHER, BRISTLE_GATHER_NEUTRAL, wetAt, smearWeight, smoothSmearMean or gatherBristle.

4. packages/efx-watercolor/src/playground/Engine.ts:
   - Params: after `dilution: number;` (174) add `blendIgnoreMask: number;` with a comment: 261227-ctf — 1 = ignore the Blend blank-paper paint mask (0..1, default 1 = ON); bound to uBlendIgnoreMask in bindGather.
   - DEFAULT_PARAMS: after `dilution: 0.5,` (207) add `blendIgnoreMask: 1,` with a comment (ON — the 261226-qeu gate is skipped by default).
   - bindGather: immediately after `gl.uniform1f(p.u.uBlend!, this.dabBlend ? 1 : 0);` (6591) add `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` with a short comment (261227-ctf: read the current stroke's option; the uniform is declared only in the three gather consumers, null elsewhere -> no-op). Nothing else in Engine.ts changes: no carrierPass bind, no new field, no guard edit, the uSmear if/else, ZERO_PIGMENT, the uBodyFloor/uNow/uWetSeconds binds, the snapshot gate (6632) and the stamp guard (5124) stay.

5. Package tests — move every literal pin the change breaks to the new truth, never delete an assertion:
   - blender.test.ts: change the BLANK_GATE constant (77-78) to the new conditional literal; add a constant for `uniform float uBlendIgnoreMask;`. Extend the gather-consumer test (161-174) to assert the new uniform declaration in each of the three shaders and keep the BLANK_GATE ordering checks; add an assertion that SHADERS_SOURCE carries the new gate literal exactly 3 times and no longer carries the old `if (uBlend > 0.5) a *= ` literal. Extend the carrier test (142-159) with `expect(carrier).not.toContain('uBlendIgnoreMask')` and extend the gather test (176-184) with `expect(BRISTLE_GATHER).not.toContain('uBlendIgnoreMask')` / `expect(BRISTLE_GATHER_NEUTRAL).not.toContain('uBlendIgnoreMask')`. Extend the bindGather pin (313-321) with the exact `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` literal and extend the carrierPass pin (298-311) with `expect(carrier).not.toContain('uBlendIgnoreMask')`. In the params describe (349-388): add DEFAULT_CANONICAL_PARAMS.blendIgnoreMask 100 / DEFAULT_PARAMS.blendIgnoreMask 1 pins, a mapping table (0 -> 0, 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0, absent -> 1, NaN -> 1, NEGATIVE_INFINITY -> 1), and medium-record pins (both MEDIUMS carry blendIgnoreMask 100); keep the existing blendStrength / dilution pins. Update the file header comment to name quick 261227-ctf.
   - params.test.ts: the full `toEqual` literal (69) adds `blendIgnoreMask: 1`; the fallback block (157-162) and the defaults block (178-181) add the blendIgnoreMask pins (absent/NaN/NEGATIVE_INFINITY -> 1; canonical 100 -> engine 1); add a small mapping loop for blendIgnoreMask on the same 0..100 -> 0..1 clamp01 table (0 -> 0, 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0).
   - mediums.test.ts: add 'blendIgnoreMask' to the key list after 'dilution' (34-35); add blendIgnoreMask: 100 to both record value pin blocks (105-107, 144-145); add the record-vs-default pin beside 228-229 (`recordOf('watercolor').params.blendIgnoreMask === DEFAULT_CANONICAL_PARAMS.blendIgnoreMask`, and the acrylic record is 100).
   - If any other package test breaks from the new key or the gate line, update its literal to the new law with a one-line comment naming 261227-ctf; never remove the assertion.
Do not commit yourself. Report the touched files, the verify output, and every pin you moved with its reason.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run src/playground/blender.test.ts src/playground/params.test.ts src/playground/mediums.test.ts</automated>
  </verify>
  <done>
DEFAULT_CANONICAL_PARAMS.blendIgnoreMask is 100 and DEFAULT_PARAMS.blendIgnoreMask is 1; toEngineParams maps 0 -> 0, 100 -> 1 and absent/non-finite -> 1; both medium records carry 100; the three gather consumers declare `uniform float uBlendIgnoreMask;` and gate with `uBlend > 0.5 && uBlendIgnoreMask < 0.5` while the carrier, BRISTLE_GATHER and the smear gate are untouched; bindGather binds the uniform from this.params.blendIgnoreMask right after uBlend; the package build and tsc check pass and the three touched test files pass with the new pins.
  </done>
</task>

<task type="auto">
  <name>Task 2: App plumbing + UI — the blendIgnoreMask global key/defaults and the 'Ignore paint mask' switch row in the Blend context Paint tab, app test pins</name>
  <files>
    app/src/components/physic-paint/view/aquarelleParamVisibility.ts,
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx,
    app/src/components/physic-paint/view/aquarelleRecordState.ts,
    app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts,
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts,
    app/src/components/physic-paint/view/mediumSelection.test.ts,
    app/src/components/physic-paint/view/brushGroupMedium.test.ts
  </files>
  <action>
Per SPEC §3-§4 and the settled law <objective> §3-§4. Depends on Task 1's package build (the dist MediumParamKey union carries 'blendIgnoreMask'). Preact signals only: compare-then-write through the existing setters, no useState, no render-body signal writes, mixed-case copy. PhysicsPaintTopBar.tsx is NOT edited (the Blender top bar keeps its three rows and the isAquarelleParamRowVisible count stays 14).

1. app/src/components/physic-paint/view/aquarelleRecordState.ts — three additions only (everything else in the file iterates AQUARELLE_GLOBAL_KEYS and picks the key up automatically: aquarelleParamsEqual, landAquarelleSavedResponse, resetAquarellePaintSettings, the snapshotAquarelleRecord record loop 1779-1781, the updateAquarelleStrokesInScript allowlist + finite-number check 2241-2242):
   - AquarelleGlobalParams: after `dilution: number;` (144) add a JSDoc block and `blendIgnoreMask: number`: quick 261227-05-ctf — the Blend tool's paint-mask option, 0..100, default 100 (ON). 100 = ignore the paint mask (the engine skips the blank-paper gate so the Blend can brush its stroke border out on blank paper; blank far from paint stays blank); 0 = the 261226-qeu masked law (the Blend is clipped to the painted area). Rides the record loop and the selection write allowlist; the blender context alone renders it as the "Ignore paint mask" switch row.
   - AQUARELLE_GLOBAL_KEYS: add 'blendIgnoreMask' directly after 'dilution' (232) so the key order stays reliefPressure, blendStrength, dilution, blendIgnoreMask, feather...
   - DEFAULT_AQUARELLE_PARAMS: after `dilution: 50,` (267) add `blendIgnoreMask: 100,` with a short comment (default ON).
   - Do NOT edit toStudioStroke.ts / engineAdapter.ts — the single toEngineParams mapping already carries the key live, on replay and on bake.

2. app/src/components/physic-paint/view/aquarelleParamVisibility.ts:
   - Directly after the `dilution` row object (357-363) and before the `lift` row (364), add a frozen row: key 'blendIgnoreMask', label 'Ignore paint mask', group 'paint', fixed: true, blender: true (same shape as the blendStrength / dilution rows — `blender: true` alone, `fixed: true` keeps it out of every group heading). Add the one-line comment naming quick 261227-ctf (the Blend context's paint-mask switch, default ON).
   - Update the row-count doc comment (187-198): the table now has twenty-seven rows, plus the Blend paint-mask option row (blendIgnoreMask) beside the blender pair before Lift. The blender arm (384-389) needs no code change — it already harvests `row.blender === true || row.group === 'relief'` — so the Blender context now returns 6 rows in table order: emboss, reliefEdge, reliefPressure, blendStrength, dilution, blendIgnoreMask (visibleAquarelleParamGroups('blender', ...) stays ['relief'] because the four fixed rows are dropped from groups).

3. app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx:
   - Add a local `GlobalSwitch` component beside `GlobalSlider`: props { label: string; checked: boolean; onChange: (next: boolean) => void; testId: string }. Render a `<div class="physics-paint-option-row aquarelle-param-row">` wrapping a native `<button type="button" role="switch" aria-checked={checked ? 'true' : 'false'} class={`physics-paint-script-switch${checked ? ' is-on' : ''}`} data-testid={testId} onClick={() => onChange(!checked)}>` with the shared switch chrome from LiftEditSwitch (PhysicsPaintTopBar.tsx 270-287): `<span class="physics-paint-script-switch-track" aria-hidden="true"><span class="physics-paint-script-switch-knob" /></span>` and `<span class="physics-paint-script-switch-label">{label}</span>`. (The switch CSS lives in physicsPaintStudio.css 873-950 — no new CSS.)
   - In the panel body, directly after the Dilution slider row (543-550) and before the Opacity row (551), render it gated by `isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')`: label "Ignore paint mask", testId "aquarelle-blend-ignore-mask", `checked={params.blendIgnoreMask >= 50}` (ON = 50..100; the stored value is numeric 100/0), `onChange={(on) => { const next = on ? 100 : 0; onGlobalChange('blendIgnoreMask')(next); onGlobalCommit('blendIgnoreMask')(next); }}` — the toggle writes the bag (live) and commits the selection patch (one undo entry) through the same two seams the sliders use. Update the fixed-rows comment above 534-567 to name the new row.

4. App tests — move the pins the change breaks and add the new switch coverage; never delete an assertion:
   - aquarelleParamVisibility.test.ts: B_KEYS (79) becomes 'emboss|reliefEdge|reliefPressure|blendStrength|dilution|blendIgnoreMask'; the fixed-flag pin (133-140) becomes [undefined, undefined, undefined, true, true, true] with the rows count 5 -> 6; add 'blendIgnoreMask' to the blender shows list (150-156); add 'blendIgnoreMask' to the other-tools hides loop (186-189); the count pins at 206-213 move B 5 -> 6; the labels test (573-599) adds ['blendIgnoreMask', 'Ignore paint mask'] and the non-blender aside loop excludes it; the order pin (598) becomes 'reliefPressure|blendStrength|dilution|blendIgnoreMask|lift'; fix any other row-list/count pin the new row breaks.
   - AquarelleGlobalsPanel.test.ts: RESET_EXPECTED (266-311) and ACRYLIC_RESET_EXPECTED (316-350) add `blendIgnoreMask: 100,` directly after `dilution: 50,` (the batch is compared via JSON.stringify — key order matters and must match the medium record order from Task 1). In the blender describe (1149-1255): the slider labels pin stays the five sliders ('Blend strength|Dilution|Emboss|Edge thickness|Pressure thickness' — the switch is not a slider-stepper); add a test that the switch renders in the Blender context with label 'Ignore paint mask', role="switch", aria-checked 'true' by default, that a click writes aquarelleParams.value.blendIgnoreMask 0 and a second click writes 100, and that the switch is absent in the brush, watercolor, water and lift contexts (visibleAquarelleParamRows driven); extend the source pins (1227-1254) with `isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')`, 'Ignore paint mask' and `role="switch"`.
   - mediumSelection.test.ts: in the blend pins (124-140) add AQUARELLE_GLOBAL_KEYS.indexOf('blendIgnoreMask') === indexOf('dilution') + 1, DEFAULT_AQUARELLE_PARAMS.blendIgnoreMask 100, aquarelleParams.value.blendIgnoreMask 100, snapshotAquarelleRecord().params.blendIgnoreMask 100; `toHaveLength(31)` (157) -> 32 and update the running count comment; the sorted bag literal (218-250) gains 'blendIgnoreMask' right after 'bleed' (sorted: bleed, blendIgnoreMask, blendStrength, body, dilution, ...); update the "thirty-one canonical keys" title/message to thirty-two.
   - brushGroupMedium.test.ts: MEDIUM_KEYS (85-114) adds 'blendIgnoreMask' after 'dilution' (derived record-vs-bag partitions follow automatically; ACRYLIC_BAG_KEYS and PEN_BAG_KEYS are unchanged — the bag never names it); update the count comments ("the twenty-five keys" -> twenty-six, record-only counts, the "thirty-one keys" message at 524 -> thirty-two).
   - Run the whole view directory (verify) and fix any other literal pin to the new truth; never delete an assertion.
Do not commit yourself. Report touched files, the verify output and each pin moved.
  </action>
  <verify>
    <automated>pnpm --dir app exec tsc --noEmit && rm -f /tmp/qeu-app-vitest.json && (pnpm --dir app exec vitest run src/components/physic-paint/view --reporter=json --outputFile=/tmp/qeu-app-vitest.json || true) && node -e "const r=JSON.parse(require('fs').readFileSync('/tmp/qeu-app-vitest.json','utf8'));const want=['src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts','src/lib/projectIoFailureDialog.test.ts'];const bad=r.testResults.filter(t=>t.status==='failed').map(t=>t.name.replace(/^.*\/app\//,''));const unexpected=bad.filter(f=>!want.includes(f));if(unexpected.length>0){console.error('unexpected app vitest failing files:',JSON.stringify(unexpected));process.exit(1)}console.log('app vitest: only pre-existing failures',JSON.stringify(bad))"</automated>
  </verify>
  <done>
app tsc passes; the physic-paint view test suite passes except the pre-existing PhysicsPaintReferenceGhost failure (projectIoFailureDialog stays in the full-run allow-list); AQUARELLE_GLOBAL_KEYS carries blendIgnoreMask after dilution with default 100 and the snapshot includes it; the Blend context Paint tab renders the mixed-case "Ignore paint mask" switch row beside Blend strength and Dilution (fixed, blender-only, 6 visible rows), the switch flips 100 <-> 0 through the one param seam + selection commit seam, and the other contexts never see it; PhysicsPaintTopBar.tsx is untouched.
  </done>
</task>

<task type="auto">
  <name>Task 3: Probe maskIgnore paired-arm row + re-recorded baselines/blender.json + harness pins, SKILL.md Blend entry, full gate set, SUMMARY with the 9 SPEC UAT rows PENDING</name>
  <files>
    packages/efx-watercolor/probe/medium-engine/probe.ts,
    packages/efx-watercolor/probe/medium-engine/harness.test.ts,
    packages/efx-watercolor/probe/medium-engine/baselines/blender.json,
    .claude/skills/efx-studio-paint/SKILL.md,
    .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md
  </files>
  <action>
Per SPEC §5-§6. The package build already carries the new engine (Task 1); probe.ts is read only as a string by harness.test.ts and is not covered by package tsc.

1. packages/efx-watercolor/probe/medium-engine/probe.ts:
   - Add `readonly blendIgnoreMask?: number` to BlenderStrokeOpts (10141-10149). In blenderStrokeParams (10152-10161) fold it ONLY when defined: `if (opts.blendIgnoreMask !== undefined) bag['blendIgnoreMask'] = opts.blendIgnoreMask` — the ON arm must be able to omit the key entirely (the absent-key path through toEngineParams -> default 100 -> engine 1).
   - Extend `mut` (16449-16470) with `maskUnderlay: BLENDER_MUTATION_BASE + 0x70` and `maskBlend: BLENDER_MUTATION_BASE + 0x71`.
   - New row `maskIgnore`, inserted after the coupled row (16952) and before the replay row (16954) — the screen row (17007) MUST stay LAST because it leaves the sheet painted. Scene: a fresh sheet, a painted underlay bar via a brush stroke (brushEntry, blenderRun, STROKE_COLOR, { size: 32, emboss: 0 }, mut.maskUnderlay), then a Blend stroke (blendEntry, size 24 or 32, blendStrength 50, dilution 50) whose footprint straddles the bar's border so part of its footprint lies on paint and part on previously-blank paper. Two arms, each on a fresh sheet with the SAME underlay mutation id and the SAME Blend mutation id (mut.maskBlend — paired arms reuse the id so the trace seed is identical and the only variable is the option):
     - ON arm: blendIgnoreMask omitted from the opts/bag (the default-ON path).
     - OFF arm: `blendIgnoreMask: 0` in the opts (the 261226-qeu masked law).
     Geometry calibration: place the bar and the Blend stroke so that a blank band rect inside the Blend footprint but clearly outside the painted bar reads pre-stroke sums of exactly 0 in both arms (a pre sum > fieldZeroMax means the rect is not blank — move the rect/stroke, never the threshold); widen/shift until the ON arm's post sums on that band rise visibly. Record both rects in the row (`rect`, `farRect` — farRect far from any paint, outside the bar and the Blend footprint).
   - Measure with blenderRectSums(engine, sheet, rect) (colour, relief, cover, wet): for each arm take pre and post sums of the blank band; take the far-blank sums on the ON arm. Row shape (harness pins these names):
     rowMaskIgnore = { rect, farRect, on: { pre, post, colourRise, coverRise }, off: { pre, post, colourRise, coverRise }, far: { colour, relief, cover, wet }, pass }
     with rises rounded like the other rows (round6 post - pre).
   - pass: maskPreOn.colour and .cover <= thresholds.fieldZeroMax; maskPreOff.colour and .cover <= thresholds.fieldZeroMax; maskOnColourRise >= thresholds.maskColourRiseMin; maskOnCoverRise >= thresholds.maskCoverRiseMin; maskPostOff.colour and .cover <= thresholds.fieldZeroMax (the 261226-qeu gate keeps the blank band blank with the option OFF); maskFarOn.colour and .cover <= thresholds.fieldZeroMax (blank far from paint stays blank — the carrier's canvas sample is zero there -> carried 0).
   - Thresholds: add `maskColourRiseMin` and `maskCoverRiseMin` to the thresholds object (16488-16506), re-derived from the measured ON rises (a fraction of the measured evidence that a real deposit passes with margin — record the measured rise and the chosen threshold in the SUMMARY; never loosen to pass). The existing 17 thresholds stay unchanged.
   - Add `maskIgnore: rowMaskIgnore` to the `rows` object after `coupled` (17031-17039) and add `rowMaskIgnore.pass &&` to blenderCapture.pass (17040-17052).
   - The seven legacy rows stay unchanged in code: their Blend strokes carry no blendIgnoreMask key, so they now run on the default-ON path (the gate ramp was ~1 on painted pixels, so expect their numbers to hold); re-record and confirm every legacy pass condition still holds. If a legacy number moves, re-record it — never loosen a threshold.
   - Re-record the baseline: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender` writes /tmp/medium-engine/blender.json; copy that JSON over packages/efx-watercolor/probe/medium-engine/baselines/blender.json; confirm `node packages/efx-watercolor/probe/medium-engine/compare.mjs blender` exits 0. Do NOT touch any other file under baselines/ (neutral-identity d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d, watercolor-50 and every brush baseline stay byte-identical).

2. packages/efx-watercolor/probe/medium-engine/harness.test.ts — update the blender describe (4379-4627):
   - BLENDER_ROWS (4382-4390) gains 'maskIgnore' between 'coupled' and 'replay'; the baseline-shape loop at 4477 (`BLENDER_ROWS.slice(0, 6)`) becomes slice(0, 7) so all seven pass-carrying rows (including maskIgnore) are asserted `pass === true` in the baseline; the test title "all seven rows" becomes eight rows.
   - The thresholds `toEqual` (4489-4507) gains the two new keys with the measured numbers.
   - Add the maskIgnore evidence block beside the coupled/replay assertions: ON pre colour and cover <= T.fieldZeroMax; ON colourRise >= T.maskColourRiseMin and ON coverRise >= T.maskCoverRiseMin; OFF pre zero and OFF post colour/cover <= T.fieldZeroMax; far colour and cover <= T.fieldZeroMax; `row.pass === true`.
   - Keep the constants `toEqual({ diluteSpread: 0.5 })`, the helper presence list, the baselines dir 21-file list and the neutral-identity digest pins intact; extend the helper list only if a new helper function is added (prefer reusing blenderRectSums — no new helper is needed).

3. .claude/skills/efx-studio-paint/SKILL.md — description line 3: add the keywords blendIgnoreMask, uBlendIgnoreMask, Ignore paint mask, paint mask (keep the existing Blend keywords). Blend entry (175-246), extend the law with the option: `blendIgnoreMask` — the Blend tool's paint-mask option, canonical 0..100, default 100 (ON = ignore the paint mask); engine Params.blendIgnoreMask 0..1 (default 1) via toEngineParams (absent/non-finite -> 100 -> 1); the `uBlendIgnoreMask` uniform (1 = ignore) is declared in the three gather-consumer shaders (bristleDepositFS, bristleCoverFS, bristleCoverLayerFS — not the carrier) and bound in bindGather beside uBlend from `this.params.blendIgnoreMask`; the gate condition is `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));` — ON skips the gate (carried canvas colour deposits onto blank pixels through the convex lerp; blank far from paint stays blank because carried is 0), OFF runs the gate (the 261226-qeu masked law, byte-identical); the Blend context Paint tab renders the "Ignore paint mask" switch row beside Blend strength / Dilution (fixed, blender-only; the top bar keeps its three rows); the option is recorded per stroke; the blender probe row `maskIgnore` is the ON/OFF paired-arm evidence.

4. Full gates + SUMMARY — run the verify command below (build + check + full package vitest + app tsc + app vitest JSON allow-list + probe blender / neutral-identity / watercolor-50 gates + baselines-only-blender check + cargo brush_responses / script_library + SKILL.md keyword greps). Then write .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md: header (quick 261227-ctf, the SPEC path, the settled law — numeric blendIgnoreMask 0..100 default 100 = ON, the gate literal, the bind, the switch row), the requirement map ctf-01..ctf-07, the files touched, the pins moved, the measured probe evidence beside the two new thresholds, the gate outputs, and the SPEC acceptance live UAT table — all 9 rows verbatim, every status PENDING (artist sign-off) — automated verification is not live UAT, so no done before the live UAT passes.
Do not commit yourself.
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec tsc --noEmit && rm -f /tmp/qeu-app-vitest.json && (pnpm --dir app exec vitest run --reporter=json --outputFile=/tmp/qeu-app-vitest.json || true) && node -e "const r=JSON.parse(require('fs').readFileSync('/tmp/qeu-app-vitest.json','utf8'));const want=['src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts','src/lib/projectIoFailureDialog.test.ts'];const bad=r.testResults.filter(t=>t.status==='failed').map(t=>t.name.replace(/^.*\/app\//,''));const unexpected=bad.filter(f=>!want.includes(f));if(unexpected.length>0){console.error('unexpected app vitest failing files:',JSON.stringify(unexpected));process.exit(1)}console.log('app vitest: only pre-existing failures',JSON.stringify(bad))" && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate blender --scenario blender && node packages/efx-watercolor/probe/medium-engine/compare.mjs blender && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity && node packages/efx-watercolor/probe/medium-engine/run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080 && node packages/efx-watercolor/probe/medium-engine/compare.mjs watercolor-50 && node -e "const{execFileSync}=require('child_process');const out=execFileSync('git',['status','--porcelain','--','packages/efx-watercolor/probe/medium-engine/baselines'],{encoding:'utf8'}).trim();const bad=out.split('\n').filter(l=>l.trim()&&!l.includes('blender.json'));if(bad.length){console.error('unexpected baseline changes:',bad);process.exit(1)}console.log('baselines: only blender.json changed')" && cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses && cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library && grep -q "blendIgnoreMask" .claude/skills/efx-studio-paint/SKILL.md && grep -q "uBlendIgnoreMask" .claude/skills/efx-studio-paint/SKILL.md && grep -q "Ignore paint mask" .claude/skills/efx-studio-paint/SKILL.md && test -s .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md && grep -q "PENDING" .planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md</automated>
  </verify>
  <done>
probe.ts carries the maskIgnore paired-arm row (ON arm with the key absent rises on the blank band; OFF arm with blendIgnoreMask 0 keeps it blank; a far-blank rect stays zero in the ON arm); baselines/blender.json is re-recorded and compare.mjs blender exits 0 with only blender.json changed under baselines/; neutral-identity and watercolor-50 compare exits 0 with their digests unchanged; harness.test.ts pins the eight rows, the two new thresholds and the maskIgnore evidence; SKILL.md carries the blendIgnoreMask / uBlendIgnoreMask / Ignore paint mask Blend entry; the full package vitest, app tsc, app vitest allow-list and cargo tests pass; SUMMARY.md lists the 9 SPEC UAT rows PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded stroke bag (numeric blendIgnoreMask 0..100) -> toEngineParams -> Engine.params -> bindGather | the per-stroke option crosses from persisted params into the uBlendIgnoreMask uniform |
| Engine -> fragment shaders | uBlendIgnoreMask crosses the GL uniform boundary into the three gather consumers (bristleDepositFS, bristleCoverFS, bristleCoverLayerFS) — and nowhere else |
| app Blend context -> record state | the "Ignore paint mask" switch writes the bag and commits the selection patch; the top bar and other tools must never see the row |
| probe thresholds + evidence -> baselines/blender.json -> harness.test.ts pins | probe evidence is the only automated proof of the ON/OFF law; a loosened pin could hide a masked-law regression or a far-blank leak |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261227-ctf-01 | Tampering | blank-paper gate weakened for non-Blend strokes (brush / water / watercolor / other baselines) | high | mitigate | the gate still runs only under `uBlend > 0.5` (set from dabBlend, unchanged); the uniform is declared only in the three gather consumers and bound once in bindGather; bristleCarrierFS and BRISTLE_GATHER carry no uBlendIgnoreMask (pinned in blender.test.ts); neutral-identity and watercolor-50 compares exit 0 with digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d; only baselines/blender.json changes under baselines/ |
| T-261227-ctf-02 | Tampering | option ON leaking pigment onto far-blank paper (unbounded darkening) | high | mitigate | blank far from paint stays blank by construction (the carrier's canvas sample is zero -> carried 0 -> the convex lerp output stays 0); the probe maskIgnore row measures a far-blank rect (<= fieldZeroMax) and the blankInert row stays all-zero; the ON deposit stays the existing convex lerp (no new pigment source) |
| T-261227-ctf-03 | Tampering | OFF (blendIgnoreMask 0) does not restore the 261226-qeu masked law | high | mitigate | with the uniform 0 the gate condition `uBlend > 0.5 && uBlendIgnoreMask < 0.5` reduces to the 261226-qeu literal `uBlend > 0.5`; the exact conditional literal is pinned 3 times in blender.test.ts and the old unconditional literal is asserted absent; bindGather binds `this.params.blendIgnoreMask` (not a constant); the probe OFF arm leaves the blank band at <= fieldZeroMax while the ON arm rises — harness pins both arms |
| T-261227-ctf-04 | Tampering | recorded bag shape drifts live vs replay/bake, or an absent key defaults OFF | medium | mitigate | numeric canonical 0..100 (the bag is Record<string, number> / HashMap<String, f64> — no codec change); toEngineParams maps absent/non-finite -> default 100 -> engine 1 (pinned in params.test.ts and blender.test.ts); live, replay and bake all read the one toEngineParams mapping; the ON probe arm omits the key, proving absent = ON; the updateAquarelleStrokesInScript allowlist + finite check reject unknown/non-finite keys; snapshot/medium-key tests pin 100 |
| T-261227-ctf-05 | Tampering | probe thresholds loosened to pass / baseline hand-edited | high | mitigate | the two new thresholds are re-derived from the measured ON rises (measured value + margin recorded in the SUMMARY); the baseline is recorded only from run.mjs and confirmed by compare.mjs blender; harness pins the thresholds object equal to the baseline and every row pass true; the baselines dir list and neutral digests are unchanged |
| T-261227-ctf-06 | Tampering | UI switch row leaks beyond the Blend context / uppercase copy / top bar regression | medium | mitigate | the row is `blender: true, fixed: true` only (blender arm alone harvests it; other contexts' tests assert it hidden); the label is mixed case "Ignore paint mask"; PhysicsPaintTopBar.tsx is untouched (its three Blender ids/labels and the isAquarelleParamRowVisible count 14 pins stay); panel test covers the switch role/aria and the 100 <-> 0 writes |
| T-261227-ctf-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependencies; package.json / lockfile / Cargo.toml untouched; no install step in any task |
</threat_model>

<verification>
- Task 1: pnpm --dir packages/efx-watercolor run build + run check pass; blender.test.ts, params.test.ts and mediums.test.ts pass with the new pins; the three gather consumers carry the conditional gate and uBlendIgnoreMask; bindGather binds the uniform right after uBlend; the carrier, BRISTLE_GATHER and the smear gate are untouched.
- Task 2: pnpm --dir app exec tsc --noEmit passes; the physic-paint view vitest run passes with the allow-list (only the pre-existing PhysicsPaintReferenceGhost test file fails; projectIoFailureDialog stays in the allow-list for the full run); the switch row renders only in the Blend context (6 visible rows) and flips 100 <-> 0; the top bar is unchanged.
- Task 3: full package vitest (including probe/medium-engine/harness.test.ts) passes; app vitest allow-list passes; probe gates: run.mjs --gate blender --scenario blender + compare.mjs blender exit 0 on a freshly re-recorded baseline; neutral-identity compare exits 0 with digests d2bd637a / 291d4a11 / 6ba88334 / 13b8af1d unchanged; watercolor-50 (--scenario watercolor-50 --size 1080) compare exits 0; only baselines/blender.json changed under baselines/; cargo test --lib brush_responses and --lib script_library pass; SKILL.md carries blendIgnoreMask / uBlendIgnoreMask / Ignore paint mask; SUMMARY.md exists with PENDING.
- Probe rows (SPEC §5): maskIgnore (ON arm: the previously-blank band inside the Blend footprint rises in colour + cover; OFF arm: the band stays <= fieldZeroMax; far-blank rect stays zero in the ON arm); the seven legacy rows keep their pass conditions on the default-ON path.
- Live UAT (artist, after execution): the 9 SPEC acceptance rows — all PENDING. Automated verification is not live UAT; no done before the live UAT passes.
</verification>

<success_criteria>
- blendIgnoreMask is a canonical 0..100 key with default 100 (ON): DEFAULT_CANONICAL_PARAMS 100, DEFAULT_PARAMS 1, toEngineParams 0 -> 0 / 100 -> 1 / absent and non-finite -> 1; both medium records carry 100 and MediumParamKey includes it.
- The three gather-consumer shaders declare `uniform float uBlendIgnoreMask;` and gate with `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));`; bindGather binds `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` right after uBlend; the carrier, BRISTLE_GATHER, the smear solid-paint gate, the relief passes and the stamp guard are unchanged; with the option 0 the law is the 261226-qeu masked law byte-identically.
- The app records the option per stroke (AQUARELLE_GLOBAL_KEYS after dilution, DEFAULT_AQUARELLE_PARAMS 100, snapshot 100); the Blend context Paint tab renders the mixed-case "Ignore paint mask" switch row beside Blend strength and Dilution (fixed, blender-only, 6 visible rows) and the Blender top bar keeps its three rows.
- Probe: the maskIgnore paired-arm row is in the blender scenario and baseline; baselines/blender.json is re-recorded from a real run and compare.mjs blender exits 0; neutral-identity, watercolor-50 and every other baseline are byte-identical; harness.test.ts pins the eight rows, the two new thresholds and the maskIgnore evidence.
- SKILL.md documents the option, the uniform gate and the ON/OFF law; the full gate set is green and the SUMMARY lists the 9 SPEC acceptance rows PENDING.
</success_criteria>

<assumption_delta_decision>
no-change — the artist request adds ONE Blend option on top of the approved 261226-qeu law: a numeric canonical key blendIgnoreMask (0..100, default 100 = ON) that skips the existing uBlend blank-paper gate through one new uniform (uBlendIgnoreMask) bound in bindGather. The identity noun (the Blend tool's pigment-free Medium stroke law), the existing blendStrength / dilution keys and defaults, the recorded tool 'blender' and the convex deposit stay; nothing becomes optional in the payload/codec (the bag is numeric); OFF (0) reduces the gate condition to the 261226-qeu literal, and every other tool and brush baseline stays byte-identical.
</assumption_delta_decision>

<output>
Create `.planning/quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/261227-ctf-SUMMARY.md` when done
</output>
