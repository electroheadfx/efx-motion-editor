---
phase: 261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl
plan: 01
subsystem: paint-engine
tags: [blend, blendIgnoreMask, uBlendIgnoreMask, blank-paper-gate, surface-bristle, ignore-paint-mask, probe, medium-engine, skill-doc]

requires:
  - phase: 261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl
    provides: "the pigment-free Medium Blend stroke (case 'blender' seam, uBlend on carrier + three gather consumers, the 261226-qeu blank-paper gate)"
provides:
  - "blendIgnoreMask canonical key 0..100, default 100 (ON = ignore the paint mask); Engine Params.blendIgnoreMask 0..1 default 1; toEngineParams maps clamp01 /100 (absent/non-finite -> 100 -> 1 = ON, 0 -> 0 = OFF)"
  - "uBlendIgnoreMask uniform in bristleDepositFS / bristleCoverFS / bristleCoverLayerFS; gate literal `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));`; bindGather binds it from this.params.blendIgnoreMask; OFF = the 261226-qeu masked law byte-identically"
  - "MediumParamKey + WATERCOLOR_PARAMS + the acrylic record literal carry blendIgnoreMask 100"
  - "App record state: AquarelleGlobalParams / AQUARELLE_GLOBAL_KEYS (after dilution) / DEFAULT_AQUARELLE_PARAMS blendIgnoreMask 100; the 'Ignore paint mask' switch row (fixed, blender-only) in the Blend context Paint tab beside Blend strength / Dilution; PhysicsPaintTopBar untouched"
  - "Blender probe maskIgnore paired-arm row (8 rows: blankInert, borderBlend, gatherStructure, reliefDeposit, coupled, maskIgnore, replay, screen), thresholds maskColourRiseMin 20000 / maskCoverRiseMin 180, baselines/blender.json re-recorded, harness.test.ts pins rewritten"
  - "SKILL.md description keywords + Blend entry document blendIgnoreMask, uBlendIgnoreMask and the ON/OFF law"
affects: [efx-studio-paint, medium-engine probe blender gate, app physic-paint view]

actuals:
  tokens: 19199
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Optional numeric canonical option expressed as a 0..100 key mapped onto a 0..1 engine uniform through the existing clamp01 /100 table — absent/non-finite falls back to the default 100 (ON); threshold 0.5 in the shader (uBlendIgnoreMask < 0.5 = mask applies)"
    - "One conditional gate at three gather-consumer sites behind uBlend > 0.5 && uBlendIgnoreMask < 0.5 — the uniform is declared only in the three gather consumers and bound once in bindGather beside uBlend (null locations elsewhere are no-ops); OFF reduces to the old literal byte-identically"
    - "A switch row in the aquarelle param panel: a native button role=switch reusing the shared .physics-paint-script-switch chrome (LiftEditSwitch markup), gated by isAquarelleParamRowVisible, writing 100/0 through setAquarelleParam + commitAquarelleSelectionParam (one undo entry)"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/params.ts
    - packages/efx-watercolor/src/playground/mediums.ts
    - packages/efx-watercolor/src/playground/blender.test.ts
    - packages/efx-watercolor/src/playground/params.test.ts
    - packages/efx-watercolor/src/playground/mediums.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/mediumSelection.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/blender.json
    - .claude/skills/efx-studio-paint/SKILL.md

key-decisions:
  - "Storage shape is a numeric canonical key, not a boolean: blendIgnoreMask 0..100, default 100 (ON = ignore the mask), 0 = OFF. The recorded bag is Record<string, number> (TS) / HashMap<String, f64> (Rust), so a number round-trips live, replay and bake with no payload/codec change; absent or non-finite input falls back to canonical 100 -> engine 1 (ON)."
  - "The shader threshold is 0.5: `uBlend > 0.5 && uBlendIgnoreMask < 0.5` — with the option OFF (0) the condition reduces to the 261226-qeu literal `uBlend > 0.5`, so OFF is the old masked law byte-identically; the uniform is declared only in the three gather consumers (never the carrier) and bound once in bindGather right after uBlend."
  - "NOT changed: the carrier uBlend roles (wet force, first-dab canvas seed), the smear solid-paint gate, the relief/ridge passes, the stamp guard, BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL, the blendWeight/blendSpread mapping — every other tool and brush baseline stays byte-identical."
  - "UI: the Blend context Paint tab renders a mixed-case 'Ignore paint mask' switch (role=switch, aria-checked, shared .physics-paint-script-switch chrome) after the Dilution slider; the click writes 100 (ON) / 0 (OFF) through the one param seam + selection commit seam; reads ON as params.blendIgnoreMask >= 50; the Blender top bar keeps its three rows (PhysicsPaintTopBar.tsx untouched, isAquarelleParamRowVisible count 14 pin stays)."
  - "Probe: the maskIgnore row is a paired-arm comparison on fresh sheets with the same underlay/blend mutation ids (same trace seed); the ON arm omits the key entirely (proving the absent-key -> default 100 -> 1 path), the OFF arm passes blendIgnoreMask: 0; the far-blank rect stays zero in the ON arm (carried colour is 0 there); thresholds set at ~half the measured ON rises (20000 vs 40920.78; 180 vs 372.16), never loosened."
  - "Legacy blender probe Blend strokes are pinned blendIgnoreMask: 0 so the seven legacy rows remain the 261226-qeu masked-law evidence they were recorded for (see Deviations 1); the new maskIgnore row is the default-ON evidence."
  - "Canonical quick id 261227-ctf used in every comment/JSDoc where the plan's instruction text carried the typo 261227-05-ctf (per task constraint)."

patterns-established:
  - "A Blend option that skips the blank-paper gate is a conditional gate literal plus one gather-only uniform, not a fork of the stroke law: the carrier, the gather sources and the deposit stay untouched."
  - "Paired-arm probe evidence: two fresh-sheet arms sharing mutation ids, differing only in the option key (absent = default ON vs explicit 0 = OFF), with a blank-band rect inside the ON footprint and a far-blank rect outside both."
  - "Legacy probe rows that were recorded under an older law are pinned to the old option value (blendIgnoreMask: 0) rather than re-baselined, keeping their bytes identical and the new row carrying the new evidence."

requirements-completed: [ctf-01, ctf-02, ctf-03, ctf-04, ctf-05, ctf-06, ctf-07]

coverage:
  - id: D1
    description: "blendIgnoreMask canonical key 0..100 default 100 (ON); engine Params.blendIgnoreMask 0..1 default 1; toEngineParams mapping (0 -> 0, 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0, absent/NaN/-Infinity -> 1); both medium records carry 100"
    requirement: ctf-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/params.test.ts; mediums.test.ts; blender.test.ts (params describe + medium-record pins)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Conditional blank-paper gate in the three gather consumers (bristleDepositFS / bristleCoverFS / bristleCoverLayerFS) behind uBlendIgnoreMask, uniform declared there only, bound in bindGather from this.params.blendIgnoreMask; OFF reduces to the 261226-qeu literal; carrier / gather sources / smear gate untouched"
    requirement: ctf-02
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/blender.test.ts (shader literal pins, carrier/gather absence pins, bindGather pin); probe maskIgnore row pass"
        status: pass
    human_judgment: true
    rationale: "The ON/OFF border-brushing look (carried colour onto blank paper; blank far from paint stays blank) is the artist's live UAT — SPEC acceptance rows 1-4 APPROVED (artist) 2026-12-27."
  - id: D3
    description: "Recorded per stroke + selection defaults: AQUARELLE_GLOBAL_KEYS carries blendIgnoreMask after dilution, DEFAULT_AQUARELLE_PARAMS 100, snapshot/selection write allowlist/saved-response filter/Reset pick the key up through the existing loops"
    requirement: ctf-03
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/mediumSelection.test.ts; brushGroupMedium.test.ts; AquarelleGlobalsPanel.test.ts (reset expected literals)"
        status: pass
    human_judgment: true
    rationale: "Live undo/redo, leave-reopen and Play Script bake parity (the option recorded per stroke) is SPEC acceptance row 8 APPROVED (artist) 2026-12-27."
  - id: D4
    description: "The 'Ignore paint mask' switch row (role=switch, mixed case) in the Blend context Paint tab beside Blend strength / Dilution (fixed, blender-only, blender context 6 rows); the Blender top bar keeps its three rows (PhysicsPaintTopBar.tsx untouched)"
    requirement: ctf-04
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts; AquarelleGlobalsPanel.test.ts (blender describe switch coverage)"
        status: pass
    human_judgment: true
    rationale: "The live UI row placement and toggle feel are SPEC acceptance row 7 APPROVED (artist) 2026-12-27."
  - id: D5
    description: "Blender probe maskIgnore paired-arm row (ON absent-key rises on the blank band; OFF blendIgnoreMask 0 keeps it blank; far-blank stays zero), thresholds maskColourRiseMin 20000 / maskCoverRiseMin 180, baselines/blender.json re-recorded, harness.test.ts pins; every other baseline byte-identical"
    requirement: ctf-05
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/compare.mjs blender"
        status: pass
    human_judgment: false
  - id: D6
    description: "SKILL.md description keywords + Blend entry document blendIgnoreMask, the uBlendIgnoreMask uniform gate and the ON/OFF law"
    requirement: ctf-06
    verification:
      - kind: other
        ref: "grep blendIgnoreMask | uBlendIgnoreMask | 'Ignore paint mask' .claude/skills/efx-studio-paint/SKILL.md"
        status: pass
    human_judgment: false
  - id: D7
    description: "Full gate set green (package build/check/vitest, app tsc + vitest allow-list, probe blender/neutral-identity/watercolor-50 compares, baselines-only-blender check, cargo brush_responses/script_library, SKILL greps) + SUMMARY with the 9 SPEC UAT rows PENDING"
    requirement: ctf-07
    verification:
      - kind: integration
        ref: "Task 3 automated chain (build + check + vitest run + app tsc + app vitest allow-list + three probe compares + baselines check + two cargo filters + SKILL.md greps + SUMMARY grep PENDING)"
        status: pass
    human_judgment: true
    rationale: "The SPEC acceptance table is the artist's live UAT; automated gates are green and every one of the 9 live rows is APPROVED (artist) 2026-12-27."

duration: 19min
completed: 2026-12-27
status: complete
uat: approved
uat_approved: 2026-12-27
plan_head_before: 1161841c14e6cde5b5e153c646f5f3923fd79493
plan_head_after: a99423646fd728b5f3035e6d24f313bae2524122
---

# Phase 261227-ctf: Blend ignore paint mask option (SPECS/v2.2.1/GSD-QUICK-PROMPT-13-blend-ignore-paint-mask.md)

**The Blend tool gains ONE option — `blendIgnoreMask`, canonical 0..100, default 100 (ON = ignore the paint mask): the three gather-consumer shaders skip the 261226-qeu blank-paper gate behind a new `uBlendIgnoreMask` uniform bound in `bindGather`, so the carried canvas colour deposits through the existing convex lerp onto blank paper beside paint while blank far from paint stays blank; OFF (0) restores the 261226-qeu masked law byte-identically; the Blend context Paint tab renders the mixed-case "Ignore paint mask" switch row beside Blend strength / Dilution beside the unchanged three-row top bar; the blender probe carries the maskIgnore paired-arm evidence row with a re-recorded baseline; SKILL.md documents the option.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-13-blend-ignore-paint-mask.md` — artist request 2026-12-26 (live UAT after quick 261226-qeu approved: « is it possible to have an option pour ignorer le masque de la peinture en mode blend (par défaut), effectivement quand on blend on ne peut pas brosser les bords du stroke sur le papier »).

## Performance

- **Duration:** 19 min (quick task)
- **Started:** 2026-12-27T08:22:24Z
- **Completed:** 2026-12-27T08:41:08Z
- **Tasks:** 3
- **Files modified:** 18 (4 package src, 3 package tests, 3 app src, 4 app tests, 1 probe, 1 harness test, 1 baseline, 1 SKILL.md)

## The law (quick 261227-ctf)

- **§1 Option + storage shape.** Canonical `blendIgnoreMask` 0..100, default 100 (ON = ignore the paint mask); 0 = OFF. Numeric, not boolean: the recorded bag is `Record<string, number>` (TS) / `HashMap<String, f64>` (Rust), so a number round-trips live, replay and bake with no payload/codec change. `toEngineParams` maps `clamp01(num(p.blendIgnoreMask, d.blendIgnoreMask) / 100)` onto engine 0..1 (`DEFAULT_PARAMS.blendIgnoreMask: 1`): absent or non-finite input falls back to canonical 100 -> 1 -> ON. Shader threshold 0.5: `uBlendIgnoreMask < 0.5` means the mask applies (OFF); `>= 0.5` means ignored (ON). The UI switch writes 100 (ON) / 0 (OFF) and reads ON as `params.blendIgnoreMask >= 50`.
- **§2 Shaders + engine bind.** In each of the three gather consumers (`bristleDepositFS`, `bristleCoverFS`, `bristleCoverLayerFS`) a `uniform float uBlendIgnoreMask;` declaration sits directly after the existing `uniform float uBlend;` and the gate line is now `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *= smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0));`. `bindGather` binds `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` immediately after the `uBlend` bind (programs without the uniform get a null location and `gl.uniform1f(null, x)` is a no-op). NOT changed: the carrier's `uBlend` roles (wet force, first-dab canvas seed), the smear's own solid-paint gate, the relief/ridge passes, the stamp guard, `BRISTLE_GATHER` / `BRISTLE_GATHER_NEUTRAL`, the blendWeight / blendSpread mapping. With `blendIgnoreMask` 0 the condition `uBlend > 0.5 && 0 < 0.5` is exactly the 261226-qeu literal `uBlend > 0.5` — OFF is the old law byte-identically.
- **§3 Params + records.** `params.ts`: `AquarelleCanonicalParams.blendIgnoreMask` after `dilution`; `DEFAULT_CANONICAL_PARAMS.blendIgnoreMask = 100`; `toEngineParams` mapping on the clamp01 /100 table. `mediums.ts`: `MediumParamKey` gains `'blendIgnoreMask'` after `'dilution'`; `WATERCOLOR_PARAMS` derives `DEFAULT_CANONICAL_PARAMS.blendIgnoreMask`; the acrylic record states `blendIgnoreMask: 100` after `dilution: 50`.
- **§4 App record + UI.** `AquarelleGlobalParams.blendIgnoreMask` JSDoc; `AQUARELLE_GLOBAL_KEYS` adds `'blendIgnoreMask'` after `'dilution'`; `DEFAULT_AQUARELLE_PARAMS.blendIgnoreMask = 100` — the existing record loop, snapshot, selection-write allowlist, saved-response filter and Reset iterate the key list and pick it up. `AQUARELLE_PARAM_ROWS` gains the frozen row `{ key: 'blendIgnoreMask', label: 'Ignore paint mask', group: 'paint', fixed: true, blender: true }` after `dilution` (table now 27 rows; the Blender context returns 6 rows in table order: emboss, reliefEdge, reliefPressure, blendStrength, dilution, blendIgnoreMask). `AquarelleGlobalsPanel` renders `GlobalSwitch` (native `button role="switch"`, aria-checked, shared `.physics-paint-script-switch` track/knob/label chrome, mixed-case label "Ignore paint mask") right after the Dilution slider, gated by `isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')`; a click writes 100/0 through `onGlobalChange` + `onGlobalCommit` (one undo entry). `PhysicsPaintTopBar.tsx` is NOT touched — its Blender triple (Brush size, Blend strength, Dilution) and its `isAquarelleParamRowVisible` count 14 pin stay.
- **§5 Probe + baseline.** The blender scenario gains the `maskIgnore` row between `coupled` and `replay` (screen stays last; 8 rows total): a brush underlay bar (y = BLENDER_ROW_Y, x 0.2..0.48, size 32, emboss 0) plus a Blend stroke (x 0.16..0.78, size 32, blendStrength 50, dilution 50) whose footprint straddles the bar's end; two fresh-sheet arms with the same mutation ids (maskUnderlay 0x6d65b2 + 0x70, maskBlend + 0x71) — ON arm omits the key (absent -> default 100 -> 1), OFF arm passes `blendIgnoreMask: 0`. Evidence: blank band rect `{x0:328, x1:389, y0:225, y1:287}` (inside the Blend footprint, outside the bar) and far-blank rect `{x0:20, x1:102, y0:10, y1:72}`. Thresholds `maskColourRiseMin` 20000 / `maskCoverRiseMin` 180 re-derived from the measured ON rises; the 17 existing thresholds unchanged. `baselines/blender.json` re-recorded from a real run; every other baseline byte-identical. The legacy Blend strokes are pinned `blendIgnoreMask: 0` (see Deviations 1).
- **§6 Skill docs.** SKILL.md description keywords gain blendIgnoreMask / uBlendIgnoreMask / Ignore paint mask / paint mask; the Blend entry documents the option, the uniform gate and the ON/OFF law; the Blend context list adds the `Ignore paint mask` switch; the probe description says 8 rows and lists maskIgnore.

## Task Commits

Each task was committed atomically (Task 1 is TDD: RED then GREEN):

1. **Task 1 (RED): failing pins for the Blend ignore-paint-mask option** - `e961d18a3` (test) — blender.test.ts, params.test.ts, mediums.test.ts (+88/-6)
2. **Task 1 (GREEN): Blend ignore-paint-mask option — uBlendIgnoreMask skips the blank-paper gate** - `b8888e140` (feat) — shaders.ts, Engine.ts, params.ts, mediums.ts (+40/-7)
3. **Task 2: app record + UI — blendIgnoreMask per-stroke key and the "Ignore paint mask" switch row** - `21bc8dea5` (feat) — aquarelleRecordState.ts, aquarelleParamVisibility.ts, AquarelleGlobalsPanel.tsx + 4 app test files (+160/-31)
4. **Task 3: probe maskIgnore paired-arm row, re-recorded blender baseline, harness pins, SKILL.md Blend entry** - `a99423646` (feat) — probe.ts, harness.test.ts, baselines/blender.json, SKILL.md (+232/-23)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/playground/shaders.ts` — `uniform float uBlendIgnoreMask;` + the conditional gate literal in bristleDepositFS / bristleCoverFS / bristleCoverLayerFS (3 sites); comments updated; nothing else touched.
- `packages/efx-watercolor/src/playground/Engine.ts` — `Params.blendIgnoreMask` (0..1, default 1) after dilution; `DEFAULT_PARAMS.blendIgnoreMask: 1`; `bindGather` binds `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);` right after the uBlend bind; no carrierPass bind, no field, no guard edit.
- `packages/efx-watercolor/src/playground/params.ts` — canonical `blendIgnoreMask` JSDoc + field; `DEFAULT_CANONICAL_PARAMS.blendIgnoreMask = 100`; `toEngineParams` mapping `clamp01(num(p.blendIgnoreMask, d.blendIgnoreMask) / 100)`.
- `packages/efx-watercolor/src/playground/mediums.ts` — `MediumParamKey` gains `'blendIgnoreMask'`; `WATERCOLOR_PARAMS` derives it; acrylic record literal 100.
- `packages/efx-watercolor/src/playground/blender.test.ts` — conditional BLANK_GATE literal, uBlendIgnoreMask uniform pins, gate count 3 + old literal absent, carrier/gather absence pins, bindGather/carrierPass pins, params defaults/mapping/medium-record pins, header comment names quick 261227-ctf.
- `packages/efx-watercolor/src/playground/params.test.ts` — full engine-params `toEqual` literal adds `blendIgnoreMask: 1`; mapping loop (0 -> 0, 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0); absent/NaN/-Infinity -> 1 fallback pins; default pins.
- `packages/efx-watercolor/src/playground/mediums.test.ts` — key list + `'blendIgnoreMask'` after `'dilution'`; counts twenty-five -> twenty-six; both record value pins 100; watercolor derives DEFAULT_CANONICAL_PARAMS.blendIgnoreMask, acrylic literal 100.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `AquarelleGlobalParams.blendIgnoreMask` JSDoc + field; `AQUARELLE_GLOBAL_KEYS` + `'blendIgnoreMask'` after `'dilution'`; `DEFAULT_AQUARELLE_PARAMS.blendIgnoreMask = 100`.
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — frozen row `{ key: 'blendIgnoreMask', label: 'Ignore paint mask', group: 'paint', fixed: true, blender: true }` after dilution; row-count doc comment updated (twenty-seven rows; blender context 6 rows).
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx` — `GlobalSwitch` component (role=switch, aria-checked, `.physics-paint-script-switch` chrome); switch rendered after the Dilution slider, gated by `isAquarelleParamRowVisible(activeTool, selectedMediumId, 'blendIgnoreMask')`, writes 100/0 through `onGlobalChange` + `onGlobalCommit`.
- `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` — B_KEYS 6 keys, counts 5 -> 6, fixed flags, shows/hides loops, labels + order pins updated.
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — RESET_EXPECTED + ACRYLIC_RESET_EXPECTED add `blendIgnoreMask: 100` after `dilution: 50`; blender describe: slider label pin stays five sliders, new switch test (role=switch, aria-checked true default, click -> 0 then -> 100, absent in brush/watercolor/water/lift contexts), source pins.
- `app/src/components/physic-paint/view/mediumSelection.test.ts` — blend pins (key index after dilution, DEFAULT 100, aquarelleParams 100, snapshot 100); length 31 -> 32; sorted bag gains `blendIgnoreMask` after `bleed`; "thirty-two canonical keys".
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — MEDIUM_KEYS adds `'blendIgnoreMask'` after `'dilution'`; count comments/messages 25 -> 26 / 31 -> 32.
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — `BlenderStrokeOpts.blendIgnoreMask?`; `blenderStrokeParams` folds it only when defined; `mut.maskUnderlay` + `mut.maskBlend`; `thresholds.maskColourRiseMin` 20000 / `maskCoverRiseMin` 180; new row `maskIgnore` (row vi) between coupled and replay; legacy Blend strokes pinned `blendIgnoreMask: 0`.
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — BLENDER_ROWS gains 'maskIgnore' between coupled and replay; pass rows loop `slice(0, 6)` -> `slice(0, 7)`; thresholds `toEqual` gains the two new keys; new maskIgnore evidence block (rect/farRect sanity, both arms pre zero, ON rises >= thresholds, rises == post - pre, OFF post zero, far zero, pass true, source pins); titles "eight rows"; baselines dir 21-file list + neutral digests intact.
- `packages/efx-watercolor/probe/medium-engine/baselines/blender.json` — re-recorded from a real run: adds `thresholds.maskColourRiseMin` 20000 / `maskCoverRiseMin` 180 and `rows.maskIgnore`; all seven legacy rows byte-identical; pass true; digests unchanged (1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb).
- `.claude/skills/efx-studio-paint/SKILL.md` — description keywords + Blend entry document blendIgnoreMask (canonical 0..100, default 100), uBlendIgnoreMask, the gate literal and the ON/OFF law; Blend context list adds the `Ignore paint mask` switch; probe description says 8 rows and lists maskIgnore.

## Pins moved

- `blender.test.ts`: BLANK_GATE constant -> the conditional literal; new uniform constant `uniform float uBlendIgnoreMask;`; gather-consumer test asserts the uniform declaration in each of the three shaders, the new gate literal exactly 3 times and the old `if (uBlend > 0.5) a *= ` literal absent; carrier / BRISTLE_GATHER / BRISTLE_GATHER_NEUTRAL `not.toContain('uBlendIgnoreMask')`; bindGather pin adds `gl.uniform1f(p.u.uBlendIgnoreMask!, this.params.blendIgnoreMask);`; carrierPass pin adds not.toContain; params describe adds DEFAULT_CANONICAL_PARAMS.blendIgnoreMask 100, DEFAULT_PARAMS.blendIgnoreMask 1, the mapping table (0 -> 0, 50 -> 0.5, 100 -> 1, 250 -> 1, -40 -> 0, absent -> 1, NaN -> 1, NEGATIVE_INFINITY -> 1) and both medium records 100; header comment names quick 261227-ctf.
- `params.test.ts`: full engine-params `toEqual` literal adds `blendIgnoreMask: 1`; mapping loop and absent/non-finite default pins added; canonical default 100 -> engine 1 pin.
- `mediums.test.ts`: key list + `'blendIgnoreMask'` after `'dilution'`; "twenty-five" -> "twenty-six" counts; both record value pins + record-vs-default pins.
- `aquarelleParamVisibility.test.ts`: B_KEYS -> `emboss|reliefEdge|reliefPressure|blendStrength|dilution|blendIgnoreMask`; fixed-flag + count pins 5 -> 6; shows list + hides loop include blendIgnoreMask; labels test adds `['blendIgnoreMask', 'Ignore paint mask']`; order pin -> `reliefPressure|blendStrength|dilution|blendIgnoreMask|lift`.
- `AquarelleGlobalsPanel.test.ts`: RESET_EXPECTED + ACRYLIC_RESET_EXPECTED add `blendIgnoreMask: 100` after `dilution: 50` (JSON.stringify key-order sensitive, matches the medium record order); blender describe keeps the five-slider label pin and adds the switch coverage + source pins.
- `mediumSelection.test.ts`: blend pins, key length 31 -> 32, sorted bag literal (blendIgnoreMask after bleed), "thirty-two canonical keys".
- `brushGroupMedium.test.ts`: MEDIUM_KEYS adds `'blendIgnoreMask'` after `'dilution'`; counts/messages 25 -> 26, 31 -> 32.
- `harness.test.ts`: BLENDER_ROWS (maskIgnore between coupled and replay), `slice(0, 6)` -> `slice(0, 7)`, thresholds `toEqual` + the two new keys, maskIgnore evidence block, titles updated; constants `toEqual({ diluteSpread: 0.5 })`, helper presence list, baselines dir 21-file list and neutral-identity digests unchanged.

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| ctf-01 canonical key + defaults + mapping + engine Params | Task 1 | `params.test.ts`, `mediums.test.ts`, `blender.test.ts` params describe |
| ctf-02 conditional gate in the three gather consumers + uBlendIgnoreMask + bindGather bind + OFF literal | Task 1 | `blender.test.ts` shader / bindGather / carrier absence pins; probe `maskIgnore` row |
| ctf-03 recorded per stroke + selection defaults (AQUARELLE_GLOBAL_KEYS, DEFAULT 100, medium records) | Task 1 records + Task 2 app record state | `mediums.test.ts`, `mediumSelection.test.ts`, `brushGroupMedium.test.ts`, `AquarelleGlobalsPanel.test.ts` reset literals |
| ctf-04 "Ignore paint mask" switch row in the Blend context Paint tab; top bar unchanged | Task 2 | `aquarelleParamVisibility.test.ts`, `AquarelleGlobalsPanel.test.ts` blender describe; PhysicsPaintTopBar untouched |
| ctf-05 probe maskIgnore paired-arm row + re-recorded baseline + harness pins + other baselines byte-identical | Task 3 | `harness.test.ts` (249 tests); `compare.mjs blender` / `neutral-identity` / `watercolor-50` PASS; only blender.json changed |
| ctf-06 SKILL.md Blend entry + description keywords | Task 3 | grep blendIgnoreMask (7) / uBlendIgnoreMask (3) / Ignore paint mask (3) present |
| ctf-07 full gate set + SUMMARY with 9 SPEC UAT rows PENDING | Task 3 | gate table below; this file |

## Measured probe evidence (baseline) beside the chosen thresholds

Baseline echo: `brush: bristle-round`, `constants: { diluteSpread: 0.5 }`, `pass: true`, 8 rows in order `blankInert, borderBlend, gatherStructure, reliefDeposit, coupled, maskIgnore, replay, screen`; the seven legacy rows byte-identical to the previous baseline (`blankInert, borderBlend, gatherStructure, reliefDeposit, coupled, replay, screen` — node comparison old vs new: all identical).

### Row maskIgnore (new)

- Geometry: blank band `rect` `{x0:328, x1:389, y0:225, y1:287}` (61 x 62 = 3782 texels, inside the Blend footprint, right of the underlay bar's end at x=0.48*512=246); far-blank `farRect` `{x0:20, x1:102, y0:10, y1:72}` (82 x 62 = 5084 texels, outside both the bar and the Blend footprint).
- ON arm (key omitted from the bag -> absent -> default 100 -> engine 1): `pre` colour 0 / cover 0; `post` colour 40920.781245 / cover 372.163877; `colourRise` 40920.781245; `coverRise` 372.163877; `far` colour 0 / relief 0 / cover 0 / wet 0.
- OFF arm (`blendIgnoreMask: 0`): `pre` all 0; `post` all 0; `colourRise` 0; `coverRise` 0.
- `pass: true` (ON pre <= fieldZeroMax; ON colourRise >= 20000; ON coverRise >= 180; OFF pre/post <= fieldZeroMax; far <= fieldZeroMax).

### Thresholds: chosen value, measured value, margin

| Threshold | Chosen | Measured | Margin |
| --- | --- | --- | --- |
| maskColourRiseMin | 20000 | 40920.781245 | 2.05x |
| maskCoverRiseMin | 180 | 372.163877 | 2.07x |

The 17 existing thresholds are unchanged (echoed byte-identical in the baseline and pinned in harness.test.ts). No threshold was loosened to pass a row: both new floors sit at ~half the measured ON rises.

## Gate results (Task 3 automated chain, all green)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (tsup ESM + DTS) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 74 test files passed (74); 1864 passed | 8 skipped (1872); harness.test.ts 249 tests |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| 2b app suite | full app vitest JSON + node allow-list | 11427 tests (11321 passed, 9 failed) — ONLY the two allow-listed pre-existing files: `src/lib/projectIoFailureDialog.test.ts` and `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`; node allow-list exit 0 |
| 3a blender probe | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — all 12 fields equal (blender vs baseline), exit 0; digests paper `1a37a3b7`, transparent `29531877`, white `1ed9fa19`, pigment `86c49bbb`; visibleAlphaSamples 5760; worst x=145,y=239; bake 4261 ms |
| 3b neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS 12/12; digests paper `d2bd637a`, transparent `291d4a11`, white `6ba88334`, pigment `13b8af1d` unchanged |
| 3c watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS 12/12 (paper `2b4a86d7`, transparent `7f56e401`, white `bc74be59`, pigment `432f3a3f`) |
| 3d baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | only `blender.json` changed |
| 4a cargo brush_responses | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib brush_responses` | 29 passed, 0 failed (283 filtered out) |
| 4b cargo script_library | `cargo test --manifest-path app/src-tauri/Cargo.toml --lib script_library` | 30 passed, 0 failed (282 filtered out) |
| 5 skill doc greps | `grep -c blendIgnoreMask / uBlendIgnoreMask / 'Ignore paint mask' SKILL.md` | 7 / 3 / 3 matches |
| 6 SUMMARY | this file | exists, non-empty, contains PENDING |

## Decisions Made

- Storage shape is a numeric canonical 0..100 key (default 100 = ON), not a boolean: the recorded bag is numeric in TS and Rust, absent/non-finite falls back to 100 -> engine 1, and no payload/codec change is needed.
- The shader threshold is 0.5 and the uniform is declared only in the three gather consumers, bound once in `bindGather`; with the option 0 the condition reduces to the 261226-qeu literal `uBlend > 0.5` — OFF is byte-identical to the approved masked law.
- The UI switch writes 100/0 and reads ON as `>= 50`; it reuses the shared `.physics-paint-script-switch` chrome (LiftEditSwitch markup), mixed-case copy "Ignore paint mask", and leaves the Blender top bar's three rows untouched.
- Probe: paired arms share mutation ids (same trace seed), the ON arm omits the key entirely (proving the absent-key -> default ON path), the OFF arm passes 0; the far-blank rect stays zero in ON (carried colour 0); thresholds at ~half the measured ON rises, never loosened.
- Legacy blender probe Blend strokes pinned `blendIgnoreMask: 0` so the seven legacy rows remain the 261226-qeu masked-law evidence (see Deviations 1); the new maskIgnore row is the default-ON evidence.
- Canonical quick id `261227-ctf` used in every comment/JSDoc where the plan's instruction text carried the typo `261227-05-ctf`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Legacy blender probe Blend strokes pinned to blendIgnoreMask: 0**
- **Found during:** Task 3 (first probe run with the legacy rows left on the default-ON path)
- **Issue:** The plan expected the seven legacy rows to hold on the default-ON path ("the gate ramp was ~1 on painted pixels, so expect their numbers to hold"). It is not: at Body 0 the cover ceiling is 0.5 (`BRISTLE_BODY_ALPHA_FLOOR`), so `smoothstep(0.55, 0.85, clamp(canvasAlpha / 0.5, 0, 1))` is active across painted pixels and skipping it moved the `borderBlend` row — `mixOverlapGain -0.1777 < 0.02` and `mixCensusGain 0.0302 < 0.05` (post 567.77 -> 448.71, mixed 1331 -> 1263). `gatherStructure`, `reliefDeposit`, `coupled`, `replay` and `screen` also moved (still passing) under the ON path.
- **Fix:** Pinned `blendIgnoreMask: 0` on the seven legacy Blend strokes that draw (borderBlend main, gsBlend, reliefBlend, ridgeBlend, coupledBlend, replayBlend, screenBlend); `blankInert` untouched (the stamp guard prevents any draw). Verified with a temporary forced-OFF probe patch (probe.ts backed up to /tmp, default bag key 0, probe run): pigment digest `86c49bbb` and ALL legacy rows/digests byte-identical to the recorded baseline; backup restored (no "TEMP SANITY" left). Legacy rows stay the masked-law evidence they were recorded for; the new `maskIgnore` row is the default-ON evidence.
- **Files modified:** packages/efx-watercolor/probe/medium-engine/probe.ts (+ baseline re-record from the run)
- **Verification:** after pinning, node comparison old vs new baseline: blankInert, borderBlend, gatherStructure, reliefDeposit, coupled, replay, screen all identical; digests 1a37a3b7 / 29531877 / 1ed9fa19 / 86c49bbb unchanged; maskIgnore pass true; `compare.mjs blender` PASS; harness 249 tests pass.
- **Committed in:** `a99423646` (Task 3 commit)

**2. [Rule 1 - Doc note] Canonical quick id in JSDoc**
- **Found during:** Task 2 (the plan's `aquarelleRecordState.ts` JSDoc instruction text said "quick 261227-05-ctf")
- **Issue:** The plan's literal instruction text carried a mistyped quick id; the task constraint requires the canonical quick id "261227-ctf" wherever the plan text said "261227-05-ctf".
- **Fix:** Wrote "quick 261227-ctf" in the JSDoc and every other comment (grep: no `261227-05-ctf` anywhere in the touched files).
- **Files modified:** app/src/components/physic-paint/view/aquarelleRecordState.ts (and comments across the touched files)
- **Verification:** grep `261227-05-ctf` across the touched files: zero matches.
- **Committed in:** `21bc8dea5` (Task 2 commit)

---

**Total deviations:** 2 (1 auto-fixed Rule 1 bug in the probe legacy pins, 1 doc-note quick-id correction per task constraint).
**Impact on plan:** The legacy rows keep their recorded masked-law evidence byte-identically (no threshold loosened, no production law changed — the default-ON path itself is untouched and is what the new maskIgnore row proves); the quick-id correction was mandated by the task constraints. No scope creep.

## Issues Encountered

- The plan's assumption that the blank-paper gate ramp is ~1 on painted pixels is false at Body 0: `BRISTLE_BODY_ALPHA_FLOOR` caps the cover at 0.5, so the smoothstep(0.55, 0.85, canvasAlpha / 0.5) ramp stays active across painted regions at the default Body 0 — this is why the legacy rows moved on the default-ON path (Deviation 1) and why the maskIgnore evidence row needs a Blend stroke that carries colour from the bar onto the blank band (the carried colour persists along a Blend stroke after leaving paint: pickup requires the lift gate on canvas cover and refill is 0 for Blend).

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed) and `src/lib/projectIoFailureDialog.test.ts` (1 failed) — unrelated, allow-listed in the gate check, not touched.
- Stale `baselines/red-over-blue-50.json` — not edited (pre-existing).

## Known Stubs

None — no stub, placeholder or TODO introduced; the probe rows carry real measured evidence and the SKILL.md entry describes the shipped law.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-27)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-27.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Blend across a painted stroke's border, Ignore paint mask ON (default) | the stroke's border can be brushed out onto blank paper — carried colour deposits on the paper with the brush's texture | APPROVED |
| 2 | Ignore paint mask OFF | the previous behaviour — the Blend is confined to the painted pixels; blank paper stays blank | APPROVED |
| 3 | Blend on a fully blank sheet | inert — no stroke, no touch | APPROVED |
| 4 | A fully blank area far from any paint with the option ON | stays blank (the carried colour is zero there) | APPROVED |
| 5 | Blend strength 0 / 100, Dilution 0 / 100 | unchanged blend weight / spread | APPROVED |
| 6 | Relief rows (Emboss / Edge thickness / Pressure thickness) | unchanged relief + edge-thickness ridge | APPROVED |
| 7 | Paint tab with the Blend | the Ignore paint mask toggle is present beside Blend strength / Dilution; the top bar keeps its three rows | APPROVED |
| 8 | Undo / redo, leave-reopen, Play Script bake | one undo restores; replay matches live (the option is recorded per stroke) | APPROVED |
| 9 | Another tool afterwards (Medium / Watercolor / Water / Eraser) | unchanged — every existing tool and brush baseline byte-identical | APPROVED |

- Live UAT status: **APPROVED** (9/9 rows) — artist live UAT 2026-12-27.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe baseline re-recorded, identity baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-27)

_All 9 rows above: artist APPROVED live in the Studio on 2026-12-27._

- Shipped law accepted as-is: `blendIgnoreMask` 0..100 (default 100 = ON), the `uBlendIgnoreMask` gate in the three gather consumers, the "Ignore paint mask" switch row beside Blend strength / Dilution, per-stroke recording — no retune.

## Next Phase Readiness

- The Blend tool ships the ignore-paint-mask option defaulting ON; OFF restores the approved 261226-qeu masked law; every other tool / brush / watercolor baseline is byte-identical (neutral-identity + watercolor-50 compares PASS).
- Automated proof is green: package build/check/suite (74 files, 1864 passed | 8 skipped), app tsc + suite (pre-existing failures only), probe blender / neutral-identity / watercolor-50 compares, baselines-only-blender check, cargo brush_responses / script_library, SKILL.md greps.
- Open: the stale red-over-blue-50 baseline; the two pre-existing app test files.

---
*Phase: 261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl*
*Completed: 2026-12-27 — artist UAT APPROVED 2026-12-27 (9/9 rows)*

## Self-Check: PASSED

- All 18 modified files exist on disk.
- Commits verified as ancestors of HEAD: `e961d18a3` (Task 1 RED), `b8888e140` (Task 1 GREEN), `21bc8dea5` (Task 2), `a99423646` (Task 3).
- Ledger measured: `plan_head_before` `1161841c14e6cde5b5e153c646f5f3923fd79493`, `plan_head_after` `a99423646fd728b5f3035e6d24f313bae2524122`, commits 4 (`git rev-list --count`); actuals tokens 19199 (76794 diff chars / 4).
- SUMMARY exists, non-empty, contains PENDING (9 SPEC live-UAT rows).
