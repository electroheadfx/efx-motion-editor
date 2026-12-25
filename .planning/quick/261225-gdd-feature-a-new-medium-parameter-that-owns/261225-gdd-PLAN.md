---
phase: 261225-gdd-feature-a-new-medium-parameter-that-owns
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/toothGate.ts
  - packages/efx-watercolor/src/playground/toothGate.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/params.ts
  - packages/efx-watercolor/src/playground/mediums.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/pressureThickness.test.ts
  - packages/efx-watercolor/src/playground/edgeRidge.test.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/params.test.ts
  - packages/efx-watercolor/src/playground/mediums.test.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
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
  - .planning/quick/261225-gdd-feature-a-new-medium-parameter-that-owns/261225-gdd-SUMMARY.md
autonomous: true
requirements:
  - gdd-01
  - gdd-02
  - gdd-03
  - gdd-04
  - gdd-05
  - gdd-06
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 2
  confidence: low
must_haves:
  truths:
    - "A new canonical global key reliefPressure (0..100, default 50) rides the same plumbing as reliefEdge: params.ts interface + DEFAULT_CANONICAL_PARAMS 50 + toEngineParams clamp01(num/100), Engine Params + DEFAULT_PARAMS 0.5, MediumParamKey + the watercolor and acrylic records at 50, the 8 Medium surface presets and Pen 1B bags at 50, app aquarelleRecordState (interface, AQUARELLE_GLOBAL_KEYS, DEFAULT_AQUARELLE_PARAMS 50, both bag-apply sites) and a Paint tab Relief-group row in AQUARELLE_PARAM_ROWS under BRISTLE_MEDIA."
    - "thicknessGain(t, r) in toothGate.ts owns the law, t = clamp01(canonical / 100) and r = the effective base press (reliefTaper(pr), or ridgeBasePress(pr, reliefEdge) for a bristle response): t <= 0.5 -> 2t*r; t >= 0.5 -> r + (2t - 1)(1 - r). Anchors: 0 -> 0 whatever the pressure; 25 -> 0.5 R(p); 50 -> R(p) bit-for-bit (today's look); 75 -> 0.5 + 0.5 R(p); 100 -> exactly 1 whatever the pressure; non-finite t falls back to r."
    - "Both Engine reliefAmount sites (brush branch and smoothRelief dig) wrap the base press in thicknessGain(P.reliefPressure, solid ? 1 : base); solid responses (pressure-invariant deposit, R = 1) read 0 -> 0, 25 -> 0.5, 50 -> 1, 75 -> 1, 100 -> 1; reliefTaper stays the ONE pressure authority (no second thickness field). At t = 0 with emboss > 0 no thickness is deposited yet the edge-thickness ridge still draws (positive deposit gate widened to reliefAmount > 0 || (bristle && ridgeAmount > 0))."
    - "The edge-thickness ridge is exempt from the gain: a new shader uniform uRidgeAmount carries the pre-gain deposit amount (ridgeAmount) and replaces uAmount inside edgeTerm in bristleReliefFS and bristleReliefUnifiedSource (all surface permutations inherit); uRidgeAmount is bound to ridgeAmount at the direct unified site and bristleReliefPass (new trailing param ridgeAmount = 0) and to 0 in bristleReliefErode; at default 50 ridgeAmount equals reliefAmount bit-for-bit so the shader output is unchanged."
    - "Settlements: the row label is exactly 'Pressure thickness' (mixed case), group 'relief', paint BRISTLE_MEDIA, placed in AQUARELLE_PARAM_ROWS after reliefEdge and before lift, no min/max/hidden/invert — the globals home of the Brush sidebar's Paint tab in PhysicsPaintRightPanel (effectiveToolTab === 'paint'); the top-pane Brush catalog tab (RightPanelBrushTab / WatercolorBrushLibrary) holds no globals and is not edited. No other pressure gate follows the gain: SOLID_HEIGHT buryFromPress smoothstep(0.25, 0.60, uPressure) * interiorMask stays unchanged and the ridge's ridgePress(uEdgePress) stays pressure-driven at any value."
    - "Default-50 identity: thicknessGain(0.5, r) === r bit-exact over a grid; thicknessGain(1, r) === 1 exactly over the grid; reliefPress === basePress at 0.5; ridgeAmount === reliefAmount at 0.5; DEFAULT_PARAMS.reliefPressure 0.5, presets 50, params default 50 — an old bag without the key resolves to neutral 50."
    - "Play script: reliefPressure is in AQUARELLE_GLOBAL_KEYS so snapshotAquarelleRecord records it on every stroke payload, updateAquarelleStrokesInScript accepts it, landAquarelleSavedResponse and reset restore it, and aquarelleEventsFromScript replays stored.params verbatim (no controller edit); an old recorded bag without the key maps to engine 0.5 (neutral)."
    - "Tests + gates: the new pressureThickness.test.ts plus toothGate.test.ts numeric pins pass; the pins in edgeRidge/relief/params/mediums/brushes and the app suites are updated to the new truth (never loosened); package build + check + vitest and app typecheck + vitest pass; the SUMMARY records the UAT rows PENDING."
  artifacts:
    - "packages/efx-watercolor/src/playground/toothGate.ts (thicknessGain, RELIEF_PRESSURE_DEFAULT)"
    - "packages/efx-watercolor/src/playground/shaders.ts (uniform float uRidgeAmount in bristleReliefFS + bristleReliefUnifiedSource; edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e)"
    - "packages/efx-watercolor/src/playground/Engine.ts (reliefPressure in Params/DEFAULT_PARAMS, basePress/reliefPress/ridgeAmount at both reliefAmount sites, widened positive gate, uRidgeAmount binds, bristleReliefPass trailing ridgeAmount param)"
    - "packages/efx-watercolor/src/playground/params.ts + mediums.ts + brushes.ts (reliefPressure plumbing, default 50 everywhere)"
    - "packages/efx-watercolor/src/playground/pressureThickness.test.ts (RED-first law + source + plumbing pins)"
    - "app/src/components/physic-paint/view/aquarelleRecordState.ts (five reliefPressure sites mirroring reliefEdge; play-script record + replay)"
    - "app/src/components/physic-paint/view/aquarelleParamVisibility.ts ('Pressure thickness' row, relief group, BRISTLE_MEDIA)"
    - ".planning/quick/261225-gdd-feature-a-new-medium-parameter-that-owns/261225-gdd-SUMMARY.md (UAT rows PENDING)"
  key_links:
    - from: packages/efx-watercolor/src/playground/toothGate.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "thicknessGain(P.reliefPressure, ...) wraps the effective base press at both reliefAmount sites; reliefTaper stays the ONE pressure authority"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "uAmount carries the gained deposit amount; uRidgeAmount carries the pre-gain ridgeAmount (direct unified + bristleReliefPass), 0 at bristleReliefErode"
    - from: packages/efx-watercolor/src/playground/params.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "toEngineParams reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100) (default 50 -> engine 0.5 neutral)"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: app/src/components/physic-paint/view/aquarelleParamVisibility.ts
      via: "AQUARELLE_GLOBAL_KEYS + AQUARELLE_PARAM_ROWS row reliefPressure -> setAquarelleParam -> toEngineParams -> Engine reliefPressure 0..1"
    - from: app/src/components/physic-paint/view/aquarelleRecordState.ts
      to: app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
      via: "snapshotAquarelleRecord loops AQUARELLE_GLOBAL_KEYS into the stroke payload params; aquarelleEventsFromScript replays stored.params verbatim (old bags fall back to 50)"
---

<objective>
Add the Medium pressure-thickness parameter reliefPressure (0..100) — it owns how pen pressure adds paint thickness.

Purpose: the artist wants pressure to drive the whole thickness ramp (0 = no thickness whatever the pressure, 50 = today's look, 100 = max thickness whatever the pressure) while the edge-thickness ridge stays pressure-driven at any value.

Output: canonical key reliefPressure 0..100 end-to-end (package + app + Paint tab Relief 'Pressure thickness' row), the gain law in toothGate wrapped around the ONE pressure authority at both Engine reliefAmount sites, the uRidgeAmount split keeping the ridge exempt, play-script record/replay coverage, updated tests, gates green, UAT rows PENDING in the SUMMARY.

The law (t = clamp01(canonical / 100), R(p) = the effective base press, R = 1 for a solid response's pressure-invariant deposit):
- t <= 0.5: gain = 2t * R(p)
- t >= 0.5: gain = R(p) + (2t - 1) * (1 - R(p))
Anchors: 0 -> 0 (no thickness whatever the pressure; ridge exempt), 25 -> 0.5 R(p), 50 -> R(p) (today's look exactly, the default), 75 -> 0.5 + 0.5 R(p), 100 -> 1 (max thickness whatever the pressure).

Settlements (locked for this plan):
1. Row label and seat: label exactly `Pressure thickness`; row in app/src/components/physic-paint/view/aquarelleParamVisibility.ts AQUARELLE_PARAM_ROWS, group 'relief' (the Paint tab's Relief group, beside Emboss and Edge thickness), placed after the reliefEdge row and before lift; paint: BRISTLE_MEDIA (acrylic only); no min/max/hidden/invert. The "Brush sidebar tab" globals home is the tool-pane Paint tab (PhysicsPaintRightPanel.tsx effectiveToolTab === 'paint' -> AquarelleGlobalsPanel -> visibleAquarelleParamGroups); the top-pane Brush catalog tab (RightPanelBrushTab / WatercolorBrushLibrary) holds no globals and is NOT edited.
2. No other pressure gate follows the gain: SOLID_HEIGHT's buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask (shaders.ts ~1302) stays unchanged — it gates paper-tooth burial on CONTACT pressure (uPressure), not the thickness deposit — and the ridge's own ridgePress(uEdgePress) stays pressure-driven at any value (the uRidgeAmount split). reliefTaper remains the ONE pressure authority: the gain wraps its output, no second thickness field.

Requirement map:
- gdd-01: canonical reliefPressure key + plumbing (params/mediums/brushes/Engine/record state), default 50 everywhere (Task 1 + Task 2)
- gdd-02: thicknessGain law + both reliefAmount sites + solid/dig treatment + default-50 bit-exact identity (Task 1)
- gdd-03: ridge exemption via uRidgeAmount + widened positive deposit gate so the ridge draws at 0 (Task 1)
- gdd-04: settlements — 'Pressure thickness' row in the Paint tab Relief group (Brush sidebar), burial ramp and ridgePress unchanged (Task 1 + Task 2)
- gdd-05: play-script record/replay coverage via AQUARELLE_GLOBAL_KEYS + snapshot pin (Task 2)
- gdd-06: tests + gates (package build/check/vitest, app typecheck/vitest) + SUMMARY UAT rows PENDING (Task 1 + Task 2)
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.claude/skills/efx-studio-paint/SKILL.md
@.claude/skills/efx-paint-emboss-light/SKILL.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@packages/efx-watercolor/src/playground/toothGate.ts

Anchor spot-check at HEAD b3634a481 (verified during planning — line numbers may drift by a few lines; grep the exact identifier to relocate):

- packages/efx-watercolor/src/playground/toothGate.ts (340 lines, ends with reliefDilute): reliefTaper(p) 196-202, RELIEF_TAPER_LOW 0.28 / RELIEF_TAPER_P_LO 0.25 / RELIEF_TAPER_P_HI 0.60 / RELIEF_TAPER_HIGH 180-189, ridgeBasePress(p, reliefEdge) 306-311 (RIDGE_BASE_SPLIT 0.25 at 292), RIDGE_PRESS_POW 2 at 289, reliefDilute 337-340. Append the new block after reliefDilute.
- packages/efx-watercolor/src/playground/shaders.ts: bristleReliefFS 2451-2474 — uniforms at 2453-2456 (uAmount, uReliefEdge, uEdgePress, uTiltAcross), line 2472 `float edgeTerm = uAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;`, line 2473 `o0 = vec4(uAmount * a + edgeTerm);`; bristleReliefUnifiedSource(gather) 2493-2538 — uniforms 2501-2504, line 2522 the same edgeTerm literal, line 2535 `oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);`; surface permutations derive by `.replace(BRISTLE_GATHER, ...)` (bristleReliefSurfaceFS ~4405, bristleReliefUnifiedSurfaceFS ~4492); SOLID_HEIGHT burial ramp line 1302 `float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;` (UNCHANGED); reliefFS (plain) at ~2440 has no ridge uniforms (UNCHANGED).
- packages/efx-watercolor/src/playground/Engine.ts: toothGate import line 70 `import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefDilute, reliefTaper, ridgeBasePress, tiltAcross } from './toothGate';`; Params `reliefEdge: number;` 167; DEFAULT_PARAMS 189 (`reliefReplace: 0,` 195, `reliefEdge: 0,` 196); dig branch 5101-5122: 5107 `const solidDig = SOLID_RESPONSE_IDS.has(b.id);`, 5115 `const reliefPress = reliefTaper(pr);`, 5116-5118 reliefAmount, 5119 digAmount, 5120 eachDab reliefDig; brush branch: 5129 `const bristle = isBristleResponse(b);`, 5134 `const solidFilm = SOLID_RESPONSE_IDS.has(b.id);`, 5189 `const reliefPress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);`, 5190-5192 reliefAmount, 5198 replace; `const levelActive = reliefAmount >= 0 && this.burialOn();` 5299; direct unified branch 5345-5373: `gl.uniform1f(p.u.uAmount!, reliefAmount);` 5359, `gl.uniform1f(p.u.uReliefEdge!, P.reliefEdge);` 5362, `gl.uniform1f(p.u.uEdgePress!, clamp(pr, 0, 1));` 5366; `} else if (reliefAmount > 0) {` 5374; replace erode 5379-5385; bristleReliefPass call 5386 `if (bristle) this.bristleReliefPass(dx, dy, dr, angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge, clamp(pr, 0, 1));`; brushRelief 5387; `} else if (reliefAmount < 0) {` 5388 (erode branch, unchanged); drawRelief 5550-5557 (uAmount 5555, uses programs.relief = reliefFS), brushRelief 5560-5567; bristleReliefPass 5578-5601 — signature `private bristleReliefPass(x: number, y: number, r: number, angle: number, amount: number, pr: number, alongPx: number, endCap = false, reliefEdge = 0, edgePress = 0): void {`, binds uAmount 5583, uReliefEdge 5585, uEdgePress 5588; bristleReliefErode 5628-5643 — binds uAmount 5633, uReliefEdge 0 5635, uEdgePress 0 5636; reliefDig 5654-5665; other uAmount binds (5705-5780 coverPass/coverageDeposit, 6985-6989 water) are different programs — untouched.
- packages/efx-watercolor/src/playground/params.ts: reliefEdge interface 77, DEFAULT 180, toEngineParams 301.
- packages/efx-watercolor/src/playground/mediums.ts: MediumParamKey `| 'reliefEdge'` 65; WATERCOLOR_PARAMS `reliefEdge: DEFAULT_CANONICAL_PARAMS.reliefEdge,` 106; acrylic record `reliefEdge: 0,` 179.
- packages/efx-watercolor/src/playground/brushes.ts: `reliefEdge?: number;` 39 (BrushDefaults); 8 surface presets `reliefEdge: 20,` at 640, 670, 695, 722, 748, 773, 813, 842; pen `reliefEdge: 0,` 873.
- packages/efx-watercolor/src/playground/gl.ts 68-82: the program wrapper auto-populates `u` from getActiveUniform — a new uniform name needs no manual registration.
- app/src/components/physic-paint/view/aquarelleRecordState.ts: AquarelleGlobalParams `reliefEdge: number;` 124; AQUARELLE_GLOBAL_KEYS `'reliefEdge',` 209 (28 keys); DEFAULT_AQUARELLE_PARAMS `reliefEdge: 0,` 240; bag-apply site 1 line 523 (`if (bag.reliefEdge !== undefined) partial.reliefEdge = bag.reliefEdge;`), bag-apply site 2 line 1210 (`if (bag.reliefEdge !== undefined) params.reliefEdge = bag.reliefEdge;`); snapshotAquarelleRecord loops AQUARELLE_GLOBAL_KEYS at 1715; aquarelleParamsEqual loop 966; landAquarelleSavedResponse allowlist 1130; reset-restore allowlist 1186; updateAquarelleStrokesInScript validation 2177 — all loop AQUARELLE_GLOBAL_KEYS (no edit needed beyond the key list).
- app/src/components/physic-paint/view/aquarelleParamVisibility.ts: BRISTLE_MEDIA 157 = ['acrylic']; AQUARELLE_PARAM_ROWS 184-323; reliefEdge row 316-321 (`key: 'reliefEdge', label: 'Edge thickness', group: 'relief', paint: BRISTLE_MEDIA`), lift row 322; doc comment "The twenty-three rows in Matrix 2's order" ~176.
- app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts: aquarelleEventsFromScript 4595-4655 — `params: stored ? { ...stored.params } : {8-key fallback}` at ~4614; no edit needed (reliefPressure rides stored.params; old bags without the key resolve to 50 in toEngineParams).
- App test pins (grep to relocate): aquarelleParamVisibility.test.ts P_A 61, count test 126-133 (P-A 14), Relief group strings 205 & 280 (`'emboss|reliefEdge'`), row table 232-260 (twenty-three), reliefEdge row test 265-288; mediumSelection.test.ts 105/110/115, `toHaveLength(28)` 131, sorted key list 195-224, snapshot 245-263, legacy map 265-281; aquarelleBrushDefaults.test.ts 106/130/150/170/192/213/233/255/276/377/423/479; brushGroupMedium.test.ts MEDIUM_KEYS 83-109, ACRYLIC_BAG_KEYS 115-126, ACRYLIC_BAG 127-138, PEN_BAG_KEYS 166-178, PEN_BAG 179-191; aquarelleToolFamily.test.ts ACRYLIC_BAG_KEYS ~70-80, expectBrushBagApplied 98-108; app/src/stores/aquarelleBrushResponses.test.ts ACRYLIC_SAVE_KEYS 61-77; AquarelleGlobalsPanel.test.ts RESET_EXPECTED 264-307, ACRYLIC_RESET_EXPECTED 309-340, reset test set lines 496-512 + expects 534-560; aquarelleRecordState.sessionMemory.test.ts skip-list 418, expectation 436; physicsPaintRightPanelPaperSingleHome.test.ts 365-372; PhysicsPaintTopBar.test.ts 860.
- Package test pins: edgeRidge.test.ts 219/239/275 (edgeTerm literal `uAmount * uReliefEdge`), 280-283, 294 (`'reliefReplace: 0,\n  reliefEdge: 0,'` — survives if reliefPressure is appended AFTER reliefEdge), 296 import literal, 338-358 binds, 343 call literal, 346 signature literal, 362 brush press literal, 366-367 dig press literal, 370-379 reliefFS absence (stays true), 386-419 plumbing; relief.test.ts 489/492/493/494 press literals, 501-505 reliefAmount literals + count 2 of `: P.emboss * amount * RELIEF_GAIN * reliefPress;`, 517/1142 call literal, 588/1130 import literal, 683/764 `if (reliefAmount > 0) {` indexOf, 867-874 dig literals, 949-952 dig arithmetic mirror (reliefTaper), 1138/1306 levelActive literal, 1331 unified uAmount bind; params.test.ts exact toEqual 72, reliefEdge block 108-118, default pins 121-133; mediums.test.ts MEDIUM_KEYS 19-42, watercolor record toEqual ~99-135, acrylic record toEqual ~159+, watercolor derives ~215; brushes.test.ts DefaultsBag interface 517-540, SIX_BAGS expected objects 567-710, pen bag 760-775, pen key list 780-800 ("twenty landing keys"); solidMotif.test.ts 131-137 survives unchanged (its three literals stay substrings of the new code).

Key conventions:
- All body paths are repo-root-relative; every `<automated>` command assumes cwd at the repo checkout root (pnpm is `pnpm --dir <pkg> ...`; never npm). Never start the dev server. Never run vitest in watch mode — always `vitest run` (app `test` script IS watch mode: never call it).
- Max 3 tasks per quick plan; atomic commits are owned by the orchestrator (do not commit yourself).
- UI copy is mixed case only: label exactly `Pressure thickness`.
- No fenced code blocks inside `<action>`; describe identifiers/signatures/behavior in prose. Comment-text discipline: never write a negative-grepped literal verbatim into a source comment.
- No new dependencies; no package.json / lockfile changes.
- Identity law: at P.reliefPressure 0.5 thicknessGain(0.5, r) returns r bit-for-bit (2 * 0.5 is exactly 1; 1 * r is r), so reliefPress === basePress and ridgeAmount === reliefAmount numerically; every old bag without the key falls back to canonical 50 / engine 0.5 (neutral). No probe row is needed and probe.ts is NOT edited: the probe param builders spread the preset bag and acrylic record (now reliefPressure 50) and toEngineParams maps it to 0.5, which is the identity — existing probe digests stay byte-identical by algebra. Do not rewire the SOLID_HEIGHT buryFromPress ramp or ridgePress.
- Row order in the Relief group is emboss, reliefEdge, reliefPressure (append after reliefEdge, before lift).
- Record the UAT rows as PENDING in the SUMMARY (no done before live UAT).
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: reliefPressure key + thicknessGain law + uRidgeAmount split end-to-end in the package (toothGate, shaders, Engine, params/mediums/brushes)</name>
  <files>
    packages/efx-watercolor/src/playground/toothGate.ts,
    packages/efx-watercolor/src/playground/toothGate.test.ts,
    packages/efx-watercolor/src/playground/shaders.ts,
    packages/efx-watercolor/src/playground/Engine.ts,
    packages/efx-watercolor/src/playground/params.ts,
    packages/efx-watercolor/src/playground/mediums.ts,
    packages/efx-watercolor/src/playground/brushes.ts,
    packages/efx-watercolor/src/playground/pressureThickness.test.ts,
    packages/efx-watercolor/src/playground/edgeRidge.test.ts,
    packages/efx-watercolor/src/playground/relief.test.ts,
    packages/efx-watercolor/src/playground/params.test.ts,
    packages/efx-watercolor/src/playground/mediums.test.ts,
    packages/efx-watercolor/src/playground/brushes.test.ts
  </files>
  <behavior>
    - toothGate thicknessGain(t, r): t = 0 -> 0 (all r); t = 0.25 -> 0.5 * r (exact); t = 0.5 -> toBe(r) bit-exact over a dense grid of r (i = 0..200000 r = i/200000, plus 0.28, 0.6, 1); t = 0.75 -> close to 0.5 + 0.5 * r (and equal to r + 0.5 * (1 - r)); t = 1 -> toBe(1) exactly over the same grid; t = 1.5 clamps to 1, t = -0.5 clamps to 0; NaN / +Infinity / -Infinity t -> r; monotone non-decreasing in t for fixed r in {0, 0.28, 0.6, 1}; solid r = 1 row: 0 -> 0, 0.25 -> 0.5, 0.5 -> 1, 0.75 -> 1, 1 -> 1. RELIEF_PRESSURE_DEFAULT === 0.5.
    - shaders: bristleReliefFS and bristleReliefUnifiedFS (and the surface permutations bristleReliefSurfaceFS + bristleReliefUnifiedSurfaceFS which inherit) declare `uniform float uRidgeAmount;` and carry `float edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;`; the base deposit lines stay `o0 = vec4(uAmount * a + edgeTerm);` and `oRelief = vec4(max(0.0, tCur + dBase + uAmount * a + edgeTerm), 0.0, 0.0, 1.0);`; uAmount still multiplies only the coverage a; reliefFS (plain) contains no uRidgeAmount / uReliefEdge.
    - Engine: Params gains reliefPressure: number; DEFAULT_PARAMS appends reliefPressure: 0.5 (after reliefEdge: 0); import carries thicknessGain; brush branch has `const basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);` then `const reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress);`, a ridgeAmount (solidFilm ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN : P.emboss * amount * RELIEF_GAIN * basePress) and a reliefAmount (same shape with reliefPress instead of basePress); dig branch has `const reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr));` and its reliefAmount uses reliefPress in both arms; the positive deposit gate reads `} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {`; the bristleReliefPass call appends `, ridgeAmount`; the signature appends `, ridgeAmount = 0); void {`; uRidgeAmount is bound to ridgeAmount at the direct unified site (beside the uAmount bind) and in bristleReliefPass, and to 0 in bristleReliefErode; `P.reliefPressure` appears twice in Engine.ts and `this.params.reliefPressure` zero times.
    - params: DEFAULT_CANONICAL_PARAMS.reliefPressure === 50; toEngineParams line `reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100),`; toEngineParams({}).reliefPressure === 0.5; 50 -> 0.5; 100 -> 1; 250 -> 1; -40 -> 0; NaN -> 0.5; -Infinity -> 0.5.
    - mediums: MediumParamKey lists 'reliefPressure'; watercolor record derives 50; acrylic record states 50. brushes: BrushDefaults gains reliefPressure?: number; the 8 surface presets carry reliefPressure: 50; pen carries reliefPressure: 50; 9 occurrences of reliefPressure: 50 in brushes.ts.
  </behavior>
  <action>
1. packages/efx-watercolor/src/playground/toothGate.ts — append a 261225-gdd block after reliefDilute with: export const RELIEF_PRESSURE_DEFAULT = 0.5; and export function thicknessGain(t: number, r: number): number. Semantics: if (!Number.isFinite(t)) return r; const q = clamp01(t); return q <= 0.5 ? 2 * q * r : r + (2 * q - 1) * (1 - r). Doc comment: the pressure→thickness gain — the single curve wrapped around the ONE pressure authority (reliefTaper / ridgeBasePress); anchors 0 -> 0 whatever the pressure, 0.25 -> 0.5*r, 0.5 -> r exactly (the default, today's look), 0.75 -> 0.5 + 0.5*r, 1 -> exactly 1 whatever the pressure; non-finite t falls back to r. clamp01 already exists in this file.

2. packages/efx-watercolor/src/playground/toothGate.test.ts — add a describe('pressure thickness gain (261225-gdd)') block using the file's existing TG import style: pin RELIEF_PRESSURE_DEFAULT 0.5 and the thicknessGain numbers from the behavior bullets (toBe for the 0, 0.25, 0.5 and 1 anchors; toBeCloseTo(…, 12) for the 0.75 closed form; the grid loops for the bit-exact toBe(r) at 0.5 and toBe(1) at 1; clamp, non-finite fallback, monotonicity, solid r = 1 row). Also pin reliefTaper / ridgeBasePress composition at the anchor: for a grid of p, thicknessGain(0.5, ridgeBasePress(p, 0.3)) === ridgeBasePress(p, 0.3); thicknessGain(0, reliefTaper(p)) === 0; thicknessGain(1, reliefTaper(p)) === 1.

3. packages/efx-watercolor/src/playground/shaders.ts — in bristleReliefFS add `uniform float uRidgeAmount; // 261225-gdd: the pre-gain deposit amount the ridge rides (exempt from the pressure gain)` beside the existing uniforms and change the edgeTerm line to `float edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e;` (keep `o0 = vec4(uAmount * a + edgeTerm);` unchanged). In bristleReliefUnifiedSource add the same uniform declaration beside `uniform float uAmount;` and the same edgeTerm replacement (keep the oRelief line unchanged). Do not touch Gathered, gatherBristle, SOLID_HEIGHT, buryFromPress, ridgePress, ridgeEdge, RIDGE_GLSL, reliefFS or strokeLayerReliefFS. Verify the surface permutations inherit (bristleReliefSurfaceFS = bristleReliefFS.replace(BRISTLE_GATHER, ...); bristleReliefUnifiedSurfaceFS = bristleReliefUnifiedSource(...)) — do not edit them.

4. packages/efx-watercolor/src/playground/Engine.ts —
   (a) Import: extend line 70 with thicknessGain and RELIEF_PRESSURE_DEFAULT? Use the literal 0.5 in DEFAULT_PARAMS (all DEFAULT_PARAMS entries are literals) and import only thicknessGain: `import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefDilute, reliefTaper, ridgeBasePress, thicknessGain, tiltAcross } from './toothGate';`.
   (b) Params: add `reliefPressure: number; // quick 261225-gdd: the pressure→thickness gain (0..1, 0.5 = today's ramp; reliefTaper stays the ONE pressure authority)` after the reliefEdge line (167). DEFAULT_PARAMS: append `reliefPressure: 0.5,` on the line AFTER `reliefEdge: 0,` (196) so the existing pinned literal `reliefReplace: 0,\n  reliefEdge: 0,` survives.
   (c) Dig branch (5115-5118): replace the press line with `const reliefPress = thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr));` and make the reliefAmount read `solidDig ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN * reliefPress : P.emboss * amount * RELIEF_GAIN * reliefPress;` (keep `const reliefAmount = solidDig` starting the statement, keep `const digAmount = Math.abs(reliefAmount);` and the eachDab line untouched).
   (d) Brush branch (5189-5192): replace the two statements with four: `const basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr);`, `const reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress);`, `const ridgeAmount = solidFilm ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN : P.emboss * amount * RELIEF_GAIN * basePress;`, `const reliefAmount = solidFilm ? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN * reliefPress : P.emboss * amount * RELIEF_GAIN * reliefPress;` (write ridgeAmount/reliefAmount in the existing two-line ternary shape so the pinned substrings `const reliefAmount = solidFilm`, `? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN` and `: P.emboss * amount * RELIEF_GAIN * reliefPress;` all remain present; the exact literal `: P.emboss * amount * RELIEF_GAIN * reliefPress;` must appear exactly twice in Engine.ts — brush reliefAmount + dig reliefAmount). Add a short comment explaining: the gain wraps the effective base press; the ridge amount is the pre-gain deposit the ridge exemption rides; at 0.5 reliefPress === basePress bit-for-bit.
   (e) Gate (5374): change `} else if (reliefAmount > 0) {` to `} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {` so at t = 0 (no thickness) a positive-emboss bristle stroke still draws the ridge; the replace erode and deposit inside the branch stay as they are. The `} else if (reliefAmount < 0) {` erode branch is unchanged.
   (f) Direct unified branch: beside `gl.uniform1f(p.u.uAmount!, reliefAmount);` (5359) add `gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);` with a 261225-gdd comment (ridge exempt from the gain).
   (g) bristleReliefPass: append the parameter `, ridgeAmount = 0` to the signature after `edgePress = 0`; bind `gl.uniform1f(p.u.uRidgeAmount!, ridgeAmount);` beside the uAmount bind. Update the single call at 5386 to pass it: `if (bristle) this.bristleReliefPass(dx, dy, dr, angle, reliefAmount, contactPr, alongPx, this.bristleEndCap, P.reliefEdge, clamp(pr, 0, 1), ridgeAmount);`.
   (h) bristleReliefErode: add `gl.uniform1f(p.u.uRidgeAmount!, 0);` beside the existing uReliefEdge 0 / uEdgePress 0 binds.
   Do not touch reliefDig, drawRelief, brushRelief, reliefErode, coverPass, or the water programs; the new uniform needs no registration (gl.ts reads active uniforms).

5. packages/efx-watercolor/src/playground/params.ts — add reliefPressure after reliefEdge in all three places: the AquarelleCanonicalParams interface (77) with a doc comment (quick 261225-gdd: 0..100, how pressure adds paint thickness; 0 = no thickness whatever the pressure, 50 = neutral today's ramp, 100 = max thickness whatever the pressure); DEFAULT_CANONICAL_PARAMS (180) `reliefPressure: 50,`; toEngineParams (301) `reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100),`.

6. packages/efx-watercolor/src/playground/mediums.ts — add `| 'reliefPressure'` after `| 'reliefEdge'` (65) in MediumParamKey; add `reliefPressure: DEFAULT_CANONICAL_PARAMS.reliefPressure,` after reliefEdge (106) in WATERCOLOR_PARAMS; add `reliefPressure: 50,` after reliefEdge: 0 (179) in the acrylic record.

7. packages/efx-watercolor/src/playground/brushes.ts — add `reliefPressure?: number;` to the BrushDefaults interface (39, beside reliefEdge?); add `reliefPressure: 50,` beside each of the 8 surface presets' `reliefEdge: 20,` lines (640, 670, 695, 722, 748, 773, 813, 842) and beside pen's `reliefEdge: 0,` (873). No other preset.

8. RED-first tests: create packages/efx-watercolor/src/playground/pressureThickness.test.ts covering the behavior bullets — shader pins (import bristleReliefFS, bristleReliefUnifiedFS, bristleReliefSurfaceFS, bristleReliefUnifiedSurfaceFS, reliefFS from './shaders' and SHADERS source via readFileSync like edgeRidge.test.ts does): both mains declare `uniform float uRidgeAmount;` and the new edgeTerm literal with uRidgeAmount; the surface permutations carry it (inheritance); the o0/oRelief lines equal the pinned ones; reliefFS lacks uRidgeAmount. Engine source pins (read Engine.ts like edgeRidge.test.ts): Params `reliefPressure: number;`, DEFAULT_PARAMS `reliefEdge: 0,\n  reliefPressure: 0.5,`, the import literal, the four brush-branch literals (basePress, reliefPress, ridgeAmount lines, reliefAmount), the dig press literal, the gate literal, the call literal, the signature literal, the three uRidgeAmount binds (direct unified to ridgeAmount, bristleReliefPass to ridgeAmount, erode to 0), `P.reliefPressure` count 2, `this.params.reliefPressure` count 0, `thicknessGain(` call count 2. Plumbing: DEFAULT_CANONICAL_PARAMS.reliefPressure 50; toEngineParams map line + the value table from the behavior; mediums key + records; brushes interface + 9 presets reliefPressure 50 + `match(/reliefPressure: 50/g)` length 9. Run the new file first and observe it fail (RED), then implement, then re-run (GREEN).

9. Update the existing pins to the new truth (never loosen):
   - edgeRidge.test.ts: the import literal at 296 → the new import literal with thicknessGain; 362 → the new basePress literal + add pin for the reliefPress line; 366-367 → the new dig press literal (still not.toContain('ridgeBasePress')); 343 call literal → the new call with `, ridgeAmount`; 346 signature literal → `alongPx: number, endCap = false, reliefEdge = 0, edgePress = 0, ridgeAmount = 0): void {`; the `sliceBetween(ENGINE_SOURCE, 'if (directLevel) {', '} else if (reliefAmount > 0) {')` delimiter at 339 → the new gate literal `'} else if (reliefAmount > 0 || (bristle && ridgeAmount > 0)) {'`. The 219/239/275 edgeTerm literals → the uRidgeAmount edgeTerm literal. 294 (`reliefReplace: 0,\n  reliefEdge: 0,`) and the counts (P.reliefEdge = 3, uEdgePress clamp count 1) stay valid — verify they pass.
   - relief.test.ts: 489, 492, 493, 494 → the new dig/brush press literals; 867 → the new dig press literal; 517 and 1142 call literals → the new call with `, ridgeAmount`; 588 and 1130 import literals → the new import; 683 and 764 indexOf `'if (reliefAmount > 0) {'` → the new gate literal; 501-505 and 870 stay valid (verify the count 2 still holds); 949-952 dig arithmetic mirror still holds at default 0.5 (thicknessGain(0.5, reliefTaper(p)) === reliefTaper(p)) — leave the numbers, optionally refresh the comment; 1138/1306/1331 stay valid.
   - params.test.ts: add `reliefPressure: 0.5` to the exact toEqual literal (72) right after `reliefEdge: 0`; add the reliefPressure value table (mirror of the reliefEdge block) and defaults (DEFAULT_CANONICAL_PARAMS.reliefPressure 50, DEFAULT_PARAMS.reliefPressure 0.5); note NaN/-Infinity fall back to 0.5 (they are non-finite so num() returns the default 50).
   - mediums.test.ts: MEDIUM_KEYS add 'reliefPressure' after 'reliefEdge' (and the "twenty-two" title → twenty-three); the watercolor and acrylic toEqual record literals add `reliefPressure: 50,` after reliefEdge: 0; the watercolor-derives block adds the reliefPressure pin.
   - brushes.test.ts: DefaultsBag interface add reliefPressure?: number; the 8 surface preset expected bags add reliefPressure: 50; pen expected bag adds reliefPressure: 50; the pen key list adds 'reliefPressure' and the title "twenty landing keys" → twenty-one.

10. Verify: run `pnpm --dir packages/efx-watercolor exec vitest run pressureThickness toothGate edgeRidge relief params mediums brushes solidMotif` and `pnpm --dir packages/efx-watercolor run check`. Fix every pin whose literal moved to the exact new source; never relax an assertion. No probe run is required (the identity proof is the bit-exact thicknessGain(0.5, r) === r plus default 50 → 0.5 everywhere).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run pressureThickness toothGate edgeRidge relief params mediums brushes solidMotif</automated>
  </verify>
  <done>
    toothGate exports thicknessGain + RELIEF_PRESSURE_DEFAULT; both reliefAmount sites wrap the base press in thicknessGain (solid reads R = 1); the positive deposit gate draws the ridge at t = 0; uRidgeAmount carries ridgeAmount in both relief mains (surface permutations inherit) and is bound at the direct unified site, bristleReliefPass and 0 at bristleReliefErode; reliefPressure 0..100 (default 50) is plumbed through params/mediums/brushes with Engine 0.5; the numeric and source pins pass; package check passes.
  </done>
</task>
<task type="auto" tdd="true">
  <name>Task 2: app plumbing + Paint tab 'Pressure thickness' row + play-script pins + skill docs + gates + SUMMARY</name>
  <files>
    app/src/components/physic-paint/view/aquarelleRecordState.ts,
    app/src/components/physic-paint/view/aquarelleParamVisibility.ts,
    app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts,
    app/src/components/physic-paint/view/mediumSelection.test.ts,
    app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts,
    app/src/components/physic-paint/view/brushGroupMedium.test.ts,
    app/src/components/physic-paint/view/aquarelleToolFamily.test.ts,
    app/src/stores/aquarelleBrushResponses.test.ts,
    app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts,
    app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts,
    app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts,
    app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts,
    .claude/skills/efx-paint-emboss-light/SKILL.md,
    .claude/skills/efx-studio-paint/SKILL.md,
    .planning/quick/261225-gdd-feature-a-new-medium-parameter-that-owns/261225-gdd-SUMMARY.md
  </files>
  <behavior>
    - aquarelleRecordState.ts mirrors reliefEdge at all five reliefPressure sites: AquarelleGlobalParams interface key (124) with a doc comment (0..100, 50 neutral), AQUARELLE_GLOBAL_KEYS entry after 'reliefEdge' (209), DEFAULT_AQUARELLE_PARAMS reliefPressure: 50 (240), bag-apply site 1 (523) `if (bag.reliefPressure !== undefined) partial.reliefPressure = bag.reliefPressure;`, bag-apply site 2 (1210) `if (bag.reliefPressure !== undefined) params.reliefPressure = bag.reliefPressure;`.
    - aquarelleParamVisibility.ts inserts a frozen row after the reliefEdge row and before lift: key 'reliefPressure', label 'Pressure thickness', group 'relief', paint: BRISTLE_MEDIA (no min/max/hidden/invert). The Relief group row order becomes emboss, reliefEdge, reliefPressure; the row is hidden for watercolor, the Water tool and the Lift tool.
    - The row does not enter the Render tab (RightPanelLightTab) or the top bar (PhysicsPaintTopBar): the negative source pins for both grow a reliefPressure twin.
    - Play-script record: snapshotAquarelleRecord() returns params.reliefPressure 50 fresh and 75 after setAquarelleParam('reliefPressure', 75); a legacy bag without the key maps through toEngineParams to engine 0.5 (neutral).
    - Skills document the law (reliefPressure 0..100, thicknessGain, anchors, uRidgeAmount ridge exemption, the Paint tab 'Pressure thickness' row, preset default 50).
    - Gates: package build + check + vitest run, app typecheck + vitest run all pass (known unrelated app failures recorded by name); the SUMMARY records the UAT rows PENDING.
  </behavior>
  <action>
1. app/src/components/physic-paint/view/aquarelleRecordState.ts — add reliefPressure beside reliefEdge at the five sites named in behavior: the params interface (124) with JSDoc (quick 261225-gdd: how pressure adds paint thickness, 0..100; 50 is neutral — today's ramp; 0 lays no thickness whatever the pressure, 100 ignores pressure), the AQUARELLE_GLOBAL_KEYS list (209), DEFAULT_AQUARELLE_PARAMS (240) `reliefPressure: 50,`, and the two bag-apply sites (523 and 1210) copying bag.reliefPressure. No other edit: snapshot (1715), aquarelleParamsEqual (966), the saved-response landing (1130), the reset-restore allowlist (1186) and updateAquarelleStrokesInScript (2177) all loop AQUARELLE_GLOBAL_KEYS, and aquarelleEventsFromScript replays stored.params verbatim (no controller edit).

2. app/src/components/physic-paint/view/aquarelleParamVisibility.ts — insert the row after the reliefEdge Object.freeze block (316-321) and before the lift row (322): a frozen object { key: 'reliefPressure', label: 'Pressure thickness', group: 'relief', paint: BRISTLE_MEDIA } with a short 261225-gdd comment; update the module doc comment "The twenty-three rows in Matrix 2's order" (~176) to twenty-four. Do NOT edit RightPanelBrushTab / WatercolorBrushLibrary (the top-pane Brush catalog tab holds no globals) and do NOT edit RightPanelLightTab.tsx (the Render tab keeps Replace alone).

3. App tests — update pins to the new truth (add the twins, never loosen):
   - aquarelleParamVisibility.test.ts: append `|reliefPressure` to P_A (61); the count test (126-133) P-A 14 → 15 and its title; both Relief group strings (205 and 280) → 'emboss|reliefEdge|reliefPressure'; the row table (232-260) "twenty-three" → "twenty-four" and add 'reliefPressure' after 'reliefEdge'; add a row test mirroring the reliefEdge row test (265-288): label 'Pressure thickness', group 'relief', paint ['acrylic'], min/max/hidden/invert undefined, acrylic Relief group 'emboss|reliefEdge|reliefPressure' for every PAINT_TOOLS entry, hidden for watercolor, isAquarelleParamRowVisible('water' and 'lift', 'acrylic', 'reliefPressure') false.
   - mediumSelection.test.ts: add reliefPressure to the global-key block (105-115): toContain('reliefPressure'), DEFAULT_AQUARELLE_PARAMS.reliefPressure 50, aquarelleParams.value.reliefPressure 50; `toHaveLength(28)` (131) → 29 with a one-line comment; the sorted key list (195-224) adds 'reliefPressure' between 'reliefEdge' and 'reliefReplace'; the snapshot test (245-263) adds fresh.params.reliefPressure 50, setAquarelleParam('reliefPressure', 75) and snapped.params.reliefPressure 75 (this is the play-script payload pin); the legacy mapping (265-281) adds `expect(toEngineParams(legacy).reliefPressure).toBe(0.5)`.
   - aquarelleBrushDefaults.test.ts: interface type (106) add reliefPressure: number; the 8 bags (130, 150, 170, 192, 213, 233, 255, 276) add reliefPressure: 50; the expectations (377, 423, 479) add the reliefPressure pins (bristle-round 50, the bag loop compares bag.reliefPressure, pen 50).
   - brushGroupMedium.test.ts: MEDIUM_KEYS add 'reliefPressure' after 'reliefEdge' (23 keys; "twenty-two" comments → twenty-three); ACRYLIC_BAG_KEYS add 'reliefPressure' and ACRYLIC_BAG add reliefPressure: 50; PEN_BAG_KEYS add 'reliefPressure' and PEN_BAG add reliefPressure: 50; update the bag-size comments (eleven and twelve of the twenty-three; the record-only comments' counts stay twelve / eleven).
   - aquarelleToolFamily.test.ts: ACRYLIC_BAG_KEYS add 'reliefPressure'; expectBrushBagApplied add `expect(aquarelleParams.value.reliefPressure, 'Gouache bag reliefPressure').toBe(50)`; refresh the "ten"/"twenty-two" comments.
   - app/src/stores/aquarelleBrushResponses.test.ts: ACRYLIC_SAVE_KEYS (61-77) adds 'reliefPressure' (sorted, after 'reliefEdge').
   - AquarelleGlobalsPanel.test.ts: RESET_EXPECTED (264-307) and ACRYLIC_RESET_EXPECTED (309-340) add `reliefPressure: 50,` immediately after `reliefEdge: 0,` (the JSON.stringify order is the medium record key order); in the watercolor reset test add setAquarelleParam('reliefPressure', 55) beside the reliefEdge set (508) and `expect(params.reliefPressure, 'reliefPressure → the record').toBe(RESET_EXPECTED.reliefPressure)` beside the reliefEdge expect (544); do the same twin in the acrylic reset test.
   - aquarelleRecordState.sessionMemory.test.ts: skip-list (418) add 'reliefPressure'; expectation (436) add `expect(result.params.reliefPressure).toBe(50)`.
   - physicsPaintRightPanelPaperSingleHome.test.ts (365-372): add `expect(body).not.toContain('reliefPressure')` and `expect(body).not.toContain("setAquarelleParam('reliefPressure'")` (the Render tab does not own the row). PhysicsPaintTopBar.test.ts (860): add `expect(body).not.toContain("setAquarelleParam('reliefPressure'")`.
   Run `pnpm --dir app exec vitest run` and fix every pin whose literal moved to the exact new truth.

4. Skill docs — compact keyword-rich standards, not incident reports:
   - .claude/skills/efx-paint-emboss-light/SKILL.md: add a paragraph after the edge-thickness ridge block: the Medium pressure-thickness parameter (quick 261225-gdd) — canonical reliefPressure 0..100 (Paint tab Relief group 'Pressure thickness' row beside Emboss / Edge thickness, BRISTLE_MEDIA only; 8 Medium surface presets + Pen 1B default 50; legacy 50) -> Params.reliefPressure 0..1; thicknessGain(t, r) in toothGate.ts (t <= 0.5 -> 2t*r; t >= 0.5 -> r + (2t - 1)(1 - r); anchors 0 -> 0, 25 -> 0.5 R, 50 -> R bit-for-bit, 75 -> 0.5 + 0.5 R, 100 -> 1; non-finite t -> r); reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress) at both reliefAmount sites (brush + smoothRelief dig); ridge exemption via uRidgeAmount = the pre-gain ridgeAmount (bound at the direct unified site + bristleReliefPass, 0 at bristleReliefErode) in edgeTerm; the positive deposit gate reliefAmount > 0 || (bristle && ridgeAmount > 0) keeps the ridge at 0; buryFromPress (0.25/0.60 anchors) does NOT follow the gain; play-script record/replay via AQUARELLE_GLOBAL_KEYS + stored.params. Also extend the front-matter description with the reliefPressure / thicknessGain / uRidgeAmount keywords and add a row/extension beside the existing ridge table row.
   - .claude/skills/efx-studio-paint/SKILL.md: add the reliefPressure law to the paint-law block near the ridge entry (~121-136) and the keyword list.

5. Gates (cwd at repo root, in this order): `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app run typecheck`, `pnpm --dir app exec vitest run`. Fix every failure your change caused; pre-existing unrelated app failures may remain — record them with their names in the SUMMARY.

6. Write the SUMMARY via the execution workflow to .planning/quick/261225-gdd-feature-a-new-medium-parameter-that-owns/261225-gdd-SUMMARY.md. Record the settlements (label 'Pressure thickness' in the Paint tab Relief group — the Brush sidebar tab; buryFromPress and ridgePress unchanged; solid R = 1 treatment), the law constants, the new test file, the gate results, and the UAT rows, ALL PENDING:
   - Pressure thickness 0 = flat thickness whatever the pressure, the edge-thickness ridge still visible
   - Pressure thickness 50 = today's look exactly (reference stroke unchanged)
   - Pressure thickness 100 = full thickness at light pressure
   - Pressure thickness 25 and 75 = half / 0.5 + 0.5·ramp intermediates
   - Edge thickness ridge unchanged at the new slider's 0 / 50 / 100
   - Light vs hard pressure sweep at 75 and 100
   - Live = committed on a surface stroke, and a layer stroke (Edge blur / Opacity)
   - Play Script: bake replays the stroke's thickness with the recorded reliefPressure; an old project without the key replays at 50
   - Undo
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app run typecheck && pnpm --dir app exec vitest run</automated>
  </verify>
  <done>
    The Paint tab shows 'Pressure thickness' in the Relief group beside Emboss and Edge thickness (acrylic paint context only), persisted through aquarelleRecordState -> AQUARELLE_GLOBAL_KEYS -> snapshot/record -> toEngineParams -> Engine reliefPressure; play-script replay carries the recorded value and old bags fall back to 50; the app tests and skill docs are updated; package build/check/vitest and app typecheck/vitest pass (known unrelated failures recorded); the SUMMARY exists with the UAT rows PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| persisted project bag (canonical params JSON / recorded stroke params) -> toEngineParams -> Engine | saved data may predate the key, be out of range or non-finite |
| Paint tab slider -> setAquarelleParam -> canonical params -> stroke payload | UI-bounded edits crossing into persisted records and play-script replay |
| Engine reliefPressure -> thicknessGain -> uAmount / uRidgeAmount uniforms | per-dab pressure law crossing into the relief deposit and the ridge |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261225-gdd-01 | Tampering | thicknessGain applied at both reliefAmount sites (brush + dig) | medium | mitigate | one thicknessGain helper in toothGate wrapped around reliefTaper / ridgeBasePress; source pins assert both sites; `P.reliefPressure` count 2, `this.params.reliefPressure` count 0 |
| T-261225-gdd-02 | Repudiation | default-50 identity (today's look bit-for-bit) | high | mitigate | thicknessGain(0.5, r) === r toBe over a 200k grid; thicknessGain(1, r) === 1; reliefPress === basePress and ridgeAmount === reliefAmount at 0.5; DEFAULT_PARAMS 0.5, params default 50, presets 50 |
| T-261225-gdd-03 | Tampering | ridge exemption (uRidgeAmount split) at the direct unified, bristleReliefPass and erode bind sites | medium | mitigate | uRidgeAmount = pre-gain ridgeAmount in both relief mains; bound to ridgeAmount at the two deposit sites and 0 at bristleReliefErode; gate reliefAmount > 0 || (bristle && ridgeAmount > 0); shader and bind pins in pressureThickness.test.ts |
| T-261225-gdd-04 | Input validation | canonical reliefPressure from a persisted bag (missing, out of range, non-finite) | medium | mitigate | toEngineParams maps clamp01(num(p.reliefPressure, d.reliefPressure) / 100) with default 50 (NaN / -Infinity -> 0.5); thicknessGain non-finite t -> r; row default band 0..100 step 1 |
| T-261225-gdd-05 | Repudiation | play-script record/replay parity | medium | mitigate | key in AQUARELLE_GLOBAL_KEYS (snapshot loop + script validation + landing + reset allowlists); replay uses stored.params verbatim; snapshot test pins 50 default and 75 after set; legacy bag maps to engine 0.5 |
| T-261225-gdd-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependencies; no package.json / lockfile changes permitted |
</threat_model>

<verification>
- Package: pnpm --dir packages/efx-watercolor run build, run check, exec vitest run all pass.
- App: pnpm --dir app run typecheck and exec vitest run pass (known unrelated failures recorded in the SUMMARY).
- Law pins: toothGate.test.ts numeric table (anchors 0 / 25 / 50 / 75 / 100, bit-exact 0.5 and 1 over the grid, clamp, non-finite fallback, solid row); pressureThickness.test.ts shader + Engine + plumbing pins.
- Identity: default 50 is the algebraic identity (thicknessGain(0.5, r) === r; ridgeAmount === reliefAmount), asserted by toBe pins; no probe edit needed.
- Settlements pinned: row label 'Pressure thickness', group 'relief', paint ['acrylic'], after reliefEdge before lift; buryFromPress literal unchanged in shaders.ts; ridgePress remains the ridge's own pressure curve.
- Play script: mediumSelection snapshot pin + legacy mapping pin; AQUARELLE_GLOBAL_KEYS length 29.
- SUMMARY exists with all UAT rows PENDING.
</verification>

<success_criteria>
- Canonical reliefPressure 0..100 exists end-to-end (params/mediums/brushes/Engine + app record state + Paint tab Relief 'Pressure thickness' row), default 50 everywhere, old bags without the key resolve to neutral 50.
- thicknessGain holds the law in toothGate; both reliefAmount sites (brush + smoothRelief dig) wrap the effective base press (solid R = 1); reliefTaper stays the ONE pressure authority; no other pressure gate follows the gain (buryFromPress and ridgePress unchanged).
- The ridge is exempt via uRidgeAmount (direct unified + bristleReliefPass + erode 0) and still draws at t = 0 (widened positive gate).
- Default 50 reproduces today's look bit-for-bit (toBe pins on the grid and the composed press).
- Play-script replay carries reliefPressure (AQUARELLE_GLOBAL_KEYS record path; stored.params replay); app and package tests updated without loosening; all gates green; SUMMARY records the UAT rows PENDING.
</success_criteria>

<output>
Create `.planning/quick/261225-gdd-feature-a-new-medium-parameter-that-owns/261225-gdd-SUMMARY.md` when done
</output>
