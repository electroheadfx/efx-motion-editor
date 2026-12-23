---
phase: 261223-nih-milestone-v2-2-1-quick-edge-thickness-de
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - packages/efx-watercolor/src/playground/edgeRidge.test.ts
  - packages/efx-watercolor/src/playground/toothGate.ts
  - packages/efx-watercolor/src/playground/toothGate.test.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  - .claude/skills/efx-studio-paint/SKILL.md
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .claude/skills/efx-paint-decal-relief/SKILL.md
  - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
  - .planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md
autonomous: true
requirements:
  - nih-01
  - nih-02
  - nih-03
  - nih-04
  - nih-05
  - nih-06
  - nih-07
  - nih-08
estimate:
  tokens: 70000
  raw_tokens: 140000
  tasks: 3
  confidence: low
must_haves:
  truths:
    - "The eight Medium surface presets (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint) default reliefEdge 20 in brushes.ts; Pen 1B stays 0; every old-50 pin (package + app) and every skill-doc sentence state 20; DEFAULT_CANONICAL_PARAMS.reliefEdge 0, the medium records, DEFAULT_AQUARELLE_PARAMS.reliefEdge 0, the Paint-tab Edge thickness row, AquarelleGlobalsPanel.test.ts's explicit 50 pass-through and the probe's reliefEdge: 0 builder pins are untouched."
    - "A watercolor-group brush stroke (engine 'brush', brushGroupOf(this.brush) === 'watercolor') and a Water tool stroke ('water') erode the thickness field per dab: relief <- relief * (1 - dilute * m(x)) drawn via drawRelief under ZERO / ONE_MINUS_SRC_COLOR (reliefErode's blend), with dilute = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX), wetAmount = the exact amount handed to brushWet (the watercolor brush's wet, the Water tool's amp), and m(x) the wet stamp's own footprint (same radius, angle, grain, grainThr and round: watercolor brush b.wetRound, Water tool Math.max(b.wetRound, 0.3)) through the new trailing round argument of drawRelief/reliefErode (default 0, every other caller byte-identical)."
    - "Medium surface responses and Pen 1B (group 'acrylic', wet 0.06) pass dilute 0 -> no extra draw, byte-identical; the erode is drawn AFTER brushWet inside the same wet stamp rect (brushWet's touch snapshots this.relief first; one Cmd+Z restores paint + relief together; no new touch, target or shader); the layer path is not involved; replay/live parity rides eachDab in the shared stamp path."
    - "toothGate exports RELIEF_DILUTE_GAIN 0.25, RELIEF_DILUTE_MAX 0.5 (starting values, calibrated once on probe row 12 + live UAT, then recorded) and the reliefDilute(wetAmount) twin (clamp(gain * wet, 0, max), non-finite -> 0); brushGroupOf accepts a group-carrying preset shape so Engine can gate on it."
    - "Probe row 12 water-dilute on COLD paper between row 11 and row 8: a Medium stroke (emboss > 0, reliefEdge 50) then (a) a watercolor-group brush stroke (preset 'round') and (b) a Water tool stroke across it -> overlap mean T drops vs the no-pass control; T outside the water footprint unchanged; water-amount monotone (low vs high canonical water) for both tools; Water tool pressure monotone; Pen 1B over the Medium stroke leaves the digest identical; the Medium-only digest equals row 11's level-50 acrylic p=1 ladder digest (byte-identical to the pre-change baseline); replay digest equality; rows 1-11 + digests unchanged vs /tmp/medium-engine/tooth-burial-nih-baseline.json; row12.pass true."
    - "Gates green: package build + check + vitest run, app tsc --noEmit + vitest run, the tooth-burial probe rows 1-11 unchanged with row 12 pass; the four skill docs record default 20 and the water dilution law; the eight live UAT rows are recorded PENDING in the SUMMARY."
  artifacts:
    - "packages/efx-watercolor/src/playground/brushes.ts (8 Medium surface presets reliefEdge 20; brushGroupOf widened to Pick<BrushPreset, 'group'>)"
    - "packages/efx-watercolor/src/playground/toothGate.ts (RELIEF_DILUTE_GAIN, RELIEF_DILUTE_MAX, reliefDilute)"
    - "packages/efx-watercolor/src/playground/Engine.ts (drawRelief/reliefErode trailing round arg; watercolor-gate dilute in case 'brush' + Water-tool dilute in case 'water', both after brushWet)"
    - "packages/efx-watercolor/src/playground/toothGate.test.ts (dilute constants + twin pins)"
    - "packages/efx-watercolor/src/playground/relief.test.ts (updated count/body pins + dilute source pins)"
    - "packages/efx-watercolor/src/playground/brushes.test.ts + edgeRidge.test.ts (default 20 pins)"
    - "packages/efx-watercolor/probe/medium-engine/probe.ts (row 12 water-dilute + THRESHOLDS.row12 + capture row12 + dilute constants)"
    - "packages/efx-watercolor/probe/medium-engine/harness.test.ts (row 12 pins + capture order + dilute import pins)"
    - "app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts, brushGroupMedium.test.ts, aquarelleToolFamily.test.ts, aquarelleRecordState.sessionMemory.test.ts (default 20 pins)"
    - ".claude/skills/efx-paint-decal-relief/SKILL.md + references/decal-relief.md, .claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-paint-solid-bristle/SKILL.md + references/seams-and-files.md, surface-law.md, verification-gates.md, .claude/skills/efx-studio-paint/SKILL.md (default 20 + dilution law)"
    - ".planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md (UAT rows PENDING)"
  key_links:
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/toothGate.ts
      via: "reliefDilute(wetAmount) feeds the per-dab erode amount at both wet sites"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/brushes.ts
      via: "brushGroupOf(b) === 'watercolor' gates the brush-path erode (Medium + Pen group 'acrylic' excluded)"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "drawRelief binds uRound through bindFootprint so reliefFS draws the wet stamp's own footprint"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/playground/toothGate.ts
      via: "row 12 imports RELIEF_DILUTE_GAIN / RELIEF_DILUTE_MAX / reliefDilute and records the constants in the capture"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "row 12 drives the shipped adapter strokes (Medium then watercolor brush / Water tool) and reads the T field via toothBurialV3ReadField / toothBurialV3TargetDigest"
---

<objective>
Two Studio changes after the vo7 UAT approval: (1) the eight Medium surface presets default Edge thickness (reliefEdge) 20 instead of 50 (Pen 1B stays 0), with every pin and skill sentence updated; (2) the Watercolor brush and the Water tool dilute the emboss (thickness) with the paint — a per-dab multiplicative thickness erode on their own wet footprint, proportional to the wet amount the dab lays down.

Purpose: the artist ruled the 50 edge ridge is too thick by default, and wants the wet tools to visibly soften the impasto relief where they pass — the water thins the paint, so it should thin the emboss too, while Medium strokes alone and Pen 1B stay untouched.

Output: preset default 20 end-to-end (package + app pins + skill docs), the water dilution law in toothGate + Engine (RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5 starting values, reliefDilute twin, round-aware wet-footprint erode, undo-safe after brushWet), probe row 12 water-dilute with the numeric assertions, updated skill docs, gates green, and the eight live UAT rows recorded PENDING in the SUMMARY.

Calibration watch (record, never tune during execution):
- reliefEdge preset default: 50 -> 20 on the eight Medium surface presets; Pen 1B 0.
- RELIEF_DILUTE_GAIN = 0.25, RELIEF_DILUTE_MAX = 0.5 — starting values, calibrated once on probe row 12 + live UAT, then recorded in the SUMMARY.
- Row 12 proves the LAW (drop, footprint, monotone, identity, replay); never change the law to make a threshold pass.

Requirement map:
- nih-01: eight Medium presets default reliefEdge 20, Pen 1B 0 (Task 1)
- nih-02: dilution law — toothGate constants + reliefDilute twin, drawRelief/reliefErode round arg, gated erode after brushWet at both wet sites (Task 2)
- nih-03: undo single-step, replay/live parity, Medium/Pen identity (Task 2)
- nih-04: probe row 12 water-dilute with the numeric arms + harness pins (Task 3)
- nih-05: every old-50 pin and the Engine source pins updated to the new truth (Tasks 1 + 2)
- nih-06: skill docs — default 20 + the water dilution law in the four skills (Tasks 1 + 3)
- nih-07: gates — package build/check/vitest, app tsc + vitest, probe row 12 pass with rows 1-11 unchanged (Task 3)
- nih-08: eight UAT rows recorded PENDING in the SUMMARY (Task 3)
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.claude/skills/efx-studio-paint/SKILL.md
@.claude/skills/efx-paint-decal-relief/SKILL.md
@.claude/skills/efx-paint-emboss-light/SKILL.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@packages/efx-watercolor/src/playground/toothGate.ts

Anchor spot-check at HEAD 8e7f3283b (verified during planning — line numbers may drift by a few lines; grep the exact identifier to relocate):

- packages/efx-watercolor/src/playground/brushes.ts: 8 Medium surface presets carry `reliefEdge: 50` at lines 640 (bristle-round), 670 (bristle-acrylic), 695 (bristle-impasto-soft), 722 (bristle-impasto-hard), 748 (bristle-chalk), 773 (bristle-fiber-soft), 813 (bristle-solid), 842 (bristle-solid-paint); pen `reliefEdge: 0` at 873; `export function brushGroupOf(preset: BrushPreset): MediumId` at 465 (`return preset.group ?? DEFAULT_MEDIUM_ID;`); `Brush extends Omit<BrushPreset, 'tip'>` (~151) keeps `group`; `BASE` carries wetRound 0.6 / water 1; `ACRYLIC_RESPONSE_PHYSICS` group 'acrylic' (water 0.06); watercolor-group presets (round id 'round' ~506, etc.) group 'watercolor'; pen preset defaults emboss 0, reliefReplace 0, reliefEdge 0 (~866-875).
- packages/efx-watercolor/src/playground/toothGate.ts: file ends at line 311 with ridgeBasePress; append the dilute block after it. No imports (no cycle).
- packages/efx-watercolor/src/playground/Engine.ts: line 1 imports from './brushes' (add brushGroupOf there); line 67 imports from './toothGate' (`LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefTaper, ridgeBasePress, tiltAcross` — add reliefDilute); stamp() switch: `case 'brush': {` at 4755, `case 'water': {` at 5069, `case 'pen': {` at 5086, `case 'lift': {` at 5095; brush case: replace erode calls at 5042 / 5056, `if (wet > 0) this.brushWet(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, wet, b.wetRound, dryness, grainThr);` at 5061; water case: `const amp = (0.35 + 0.65 * P.water) * (0.5 + 0.5 * pr) * clamp(b.water, 0.6, 1.5) * (0.7 + 0.3 * reservoir);` at 5072, `this.brushWet(dx, dy, dr, angle, amp, Math.max(b.wetRound, 0.3), dryness, grainThr);` at 5076 inside `this.eachDab(s, x, y, r, (dx, dy, dr, angle) => { ... });`; `private bindFootprint(p, x, y, r, angle, round, grain, grainThr, b: Brush = this.brush, rough, jitter)` at 5154 binds `uRound` at 5166; `private drawStamp(` at 5173; `private drawRelief(amount, x, y, r, angle, grain, grainThr, b: Brush = this.brush, rect = this.stampRect(x, y, r, this.dw, this.dh, 1.5), rough: number = b.roughness ?? 0, jitter: number = b.stampJitter ?? 0)` at 5191 with body `this.bindFootprint(p, x, y, r, angle, 0, grain, grainThr, b, rough, jitter); gl.uniform1f(p.u.uAmount, amount); g.draw(this.relief, rect);`; `private brushRelief(` 5197; `private reliefErode(x, y, r, angle, amount, grain, grainThr)` at 5252 calling `this.drawRelief(amount, x, y, r, angle, grain, grainThr);` under `gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);`; `private bristleReliefErode(` 5270; `private reliefDig(` 5290 (calls drawRelief at 5301 + 5303); `private brushWet(x, y, r, angle, amount, round, grain, grainThr)` at 5430: `this.touch(this.stampRect(x, y, r, this.dw, this.dh, 1.5));` then a MAX drawStamp with the round argument; `private stampRect(x, y, r, w, h, extent)` at 5443; lift calls `this.drawRelief(amount, x, y, r, angle, 0, 0, b, rect, 0, 0);` at 6644; `touch(` 6522; `snapshotLayers()` 6536 (this.relief at index 4).
- packages/efx-watercolor/src/playground/shaders.ts: `reliefFS` (~211-243) already computes the full footprint half including `float f = mix(sharp, round, uRound);` and `o0 = vec4(uAmount * f);` — NO shader change; reliefFS is the stampFS footprint twin.
- packages/efx-watercolor/src/playground/relief.test.ts pins: drawRelief slice (~470-477: must contain `this.bindFootprint(`, `gl.uniform1f(p.u.uAmount, amount);`, `g.draw(this.relief, rect)` and NOT the not-contains tokens listed there); brushRelief literal 531; lift literal 547 (`... 0, 0, b, rect, 0, 0);` — stays verbatim); count block (~570-585: `this.brushRelief(` 1, `this.drawRelief(` 5, `this.bristleReliefPass(` 1, `this.reliefErode(` 2, `this.bristleReliefErode(` 2, brush-slice `this.reliefErode(` 2, brush-slice `this.bristleReliefErode(` 2; the brush slice is sliceBetween `"case 'brush': {"` .. `"case 'water': {"`); signed-emboss pins (~641-662: positive -> erode -> wet order, wetAt = index of `'if (wet > 0) this.brushWet('`, erodeBranch not this.cover / this.ink / this.fixed); reliefErode body literal `this.drawRelief(amount, x, y, r, angle, grain, grainThr);` (~669) plus not this.ink / this.fixed / this.cover / `touch(`; static counts (~757-774).
- packages/efx-watercolor/src/playground/edgeRidge.test.ts: ridge pins (~340-360: `P.reliefEdge` count 3, `this.params.reliefEdge` count 0, `uEdgePress = clamp(pr, 0, 1)` count 1); `never carries the ridge on the smoothRelief dig, drawRelief or reliefFS` (~370: the drawRelief slice must NOT contain `reliefEdge`); the 50-default test (~406-418: test name, `.toBe(50)`, `BRUSHES_SOURCE.match(/reliefEdge: 50/g)` length 8, `reliefEdge: 0` length 1).
- packages/efx-watercolor/src/playground/toothGate.test.ts: `LevelExports` type (~35-63) lists constants as optional members (cast `TG as unknown as LevelExports`); ridge twin block ~348; pressure-split block ~383 — mirror this shape for the dilute pins.
- packages/efx-watercolor/src/playground/brushes.test.ts: 8 expected bag `reliefEdge: 50` at 567, 587, 607, 629, 650, 670, 690, 710; comment ~546; pen `reliefEdge: 0` at 773; key list 'reliefEdge' ~794; brushGroupOf helper cast ~34 (`(preset: BrushPreset) => MediumIdLike`).
- App pins (all 50 -> 20): app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts: 8 bag `reliefEdge: 50` at 130, 150, 170, 192, 213, 233, 255, 276; `.toBe(50)` at 377; `bag.reliefEdge` at 423 is derived (auto-follows); pen `.toBe(0)` at 479 untouched. app/src/components/physic-paint/view/brushGroupMedium.test.ts: ACRYLIC_BAG `reliefEdge: 50` at 137; comment 114; `reliefEdge: 0` at 190 untouched. app/src/components/physic-paint/view/aquarelleToolFamily.test.ts: 106 `expect(aquarelleParams.value.reliefEdge, 'Gouache bag reliefEdge').toBe(50)`; comment 67. app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts: 436 `expect(result.params.reliefEdge).toBe(50)`; 418 key-exclusion loop untouched. app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts: 1365 `setAquarelleParam('reliefEdge', 50)` is an explicit pass-through — UNTOUCHED (277 / 322 default 0 untouched).
- packages/efx-watercolor/probe/medium-engine/probe.ts: STROKE_PARAMS (~369-379; water 50, size 12 = strokeSize default); ScriptEntry (~788-894; `tool?: 'lift' | 'water'`, `brushId?`, `params?`, `points` required); paramsBag (~898; entry.params replaces STROKE_PARAMS verbatim); makeStroke (~912; `tool: entry.tool ?? 'brush'`, `brushId: entry.brushId ?? BRUSH_ID` with BRUSH_ID 'round'); LINE_Y 0.5, LINE_COLOR, LINE_MUTATION_ID 0x7ee400 (~1935-1939); toothGate import block (~310-339, ends ~339); TOOTH_BURIAL_V3_RIDGE_* constants (~10178-10189) incl. TOOTH_BURIAL_V3_RIDGE_STROKE_SIZE = STROKE_PARAMS['size']; TOOTH_BURIAL_V3_THRESHOLDS (~10190-10195, row11 literal last); toothBurialV3Params (~10202; spreads acrylic params + preset defaults, `emboss: preset.defaults?.emboss || 1`, `reliefEdge: 0`, overrides last); toothBurialV3Entry (~10225; options {y?, points?, mutationOffset?, overrides?}; mutationId = LINE_MUTATION_ID + offset); toothBurialV3VerticalPoints (~10244; x 0.5, y 0.15..0.85, given pressure); ToothBurialV3Field/README ~10375; toothBurialV3ReadField (~10388; {sheet, lanes, T, paperG, solidW, solidBury, solidAmp}); toothBurialV3HalfExtent (~10424); toothBurialV3RidgeBands (~10486); toothBurialV3TargetDigest (~11024); scenario 'tooth-burial' (~12991): tb, settleAll (~12995), freshSheet (~13005: adapter.resetSheet + pinStrokeStart), paint (~13009: adapter.applyStroke(makeStroke) + settleAll), paintOpen (~13013), closeStroke (~13016), levelRadiusPxFor (~13019), crossBox (~13040); row11 IIFE 14213-14904 (returns ladder with per-arm digests [arms[0]=level 0, arms[1]=level 50, arms[2]=level 100], pressureRamp, pressureSplit, studyTip, tilt, replay, layerParity, pass; `radiusUvFor(brushId, pressure)` calibration pattern inside ~14220); `// Row 8` comment at 14905 and `const row8 = (() => {` at 14912 (immediately switches paper to TONED — row 12 must precede it, on COLD paper); toothBurialCapture assembly at 15123 (constants block incl. ridge + thresholds; rows row1..row7, row9, row10, row11, row8); toothBurialReport spread (~15664).
- packages/efx-watercolor/probe/medium-engine/harness.test.ts: tooth-burial describe (~4158-4277): row9 literal 4185; capture-order literal 4199 `'        row7,\n        row9,\n        row10,\n        row11,\n        row8,'`; row10 literal 4210; `'const row10 = (() => {'` 4214; `'        row10,'` 4216; row11 literal 4229; `'const row11 = (() => {'` 4234; `'        row11,'` 4235; toothGateImport pins (~4240+: RIDGE_GAIN etc.); capture `ridge: {...}` literal (~4256); `toothBurialParams` `reliefEdge: 0,` pin (~4280) and solidLanding `reliefEdge: 0,` pin — keep.
- packages/efx-watercolor/src/adapter/engineAdapter.ts: PAYLOAD_TOOL_TO_ENGINE (~212-218: brush->'brush', watercolor->'brush', water->'water', pen->'pen', lift->'lift').
- Skill doc 50 spots (sentence text ONLY — do not touch probe ladder levels '0 / 50 / 100', do not touch Pressure size 'default 50'): .claude/skills/efx-studio-paint/SKILL.md 3, 123, 151; .claude/skills/efx-paint-emboss-light/SKILL.md 3, 286, 373; .claude/skills/efx-paint-solid-bristle/SKILL.md 3, 26; references/seams-and-files.md 8; references/surface-law.md 169; references/verification-gates.md 148 (NOT 23 / 87 — Pressure size / burial lane prose; NOT references/dynamic-size.md 5 — Pressure size default 50); .claude/skills/efx-paint-decal-relief/SKILL.md 3, 427, 445; references/decal-relief.md 12, 368, 435 (NOT the ladder levels in SKILL.md 308 / decal-relief.md 389).

Key conventions:
- All body paths are repo-root-relative; every `<automated>` command assumes cwd at the repo checkout root (pnpm is `pnpm --dir <pkg> ...`; never npm).
- Never start the dev server. Never run vitest in watch mode — always `vitest run`.
- Max 3 tasks per quick plan; atomic commits are owned by the orchestrator (do not commit yourself).
- No fenced code blocks inside `<action>`; describe identifiers/signatures/behavior in prose. Comment-text discipline: never write into a source comment a token a nearby test pin forbids verbatim (read the not-contains pins you are touching before adding comments — notably inside drawRelief and the signed erode slice).
- Update literals to the exact new source, never loosen or delete an assertion.
- Order law: the dilute erode MUST be drawn AFTER brushWet on the same dab (brushWet's touch snapshots this.relief into history first; an erode drawn before the touch would be captured as the "before" state and Cmd+Z would not restore the un-eroded relief). Do NOT wrap the existing `if (wet > 0) this.brushWet(...)` single line in a block — a source pin matches that exact literal prefix.
- No new touch, target, shader, uniform or bind: reliefFS already carries the footprint half including round (bound via bindFootprint's uRound); only the Engine's drawRelief hardcoded 0.
- The layer path is not involved (watercolor/water tools never open a layer stroke — layerStrokeActive opens only for isBristleResponse brushes); the erode draws on this.relief.
- Medium/Pen identity: brushGroupOf(b) === 'watercolor' excludes every Medium surface response and Pen 1B (group 'acrylic'); the Water tool gate is the case itself.
- drawRelief / reliefErode round arg defaults 0 -> every existing caller (brushRelief, reliefDig x2, lift, the two replace erodes) stays byte-identical; do not touch the brushRelief and lift call literals.
- Probe baseline: BEFORE any edit capture `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (writes /tmp/medium-engine/tooth-burial.json, headless Chrome, several minutes), then `cp /tmp/medium-engine/tooth-burial.json /tmp/medium-engine/tooth-burial-nih-baseline.json`. After each task re-run and diff rows 1-11 + the digest fields against it.
- Row 12 goes on COLD paper between row 11 and row 8; capture key order becomes row7, row9, row10, row11, row12, row8; update the harness literal at harness.test.ts ~4199 to match.
- Record every UAT row as PENDING in the SUMMARY (no done before live UAT). Pre-existing unrelated app test failures may remain; every test touched by this plan must pass.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: default edge thickness 20 — eight Medium surface presets + every old-50 pin + skill sentences</name>
  <files>
    packages/efx-watercolor/src/playground/brushes.ts,
    packages/efx-watercolor/src/playground/brushes.test.ts,
    packages/efx-watercolor/src/playground/edgeRidge.test.ts,
    app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts,
    app/src/components/physic-paint/view/brushGroupMedium.test.ts,
    app/src/components/physic-paint/view/aquarelleToolFamily.test.ts,
    app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts,
    .claude/skills/efx-studio-paint/SKILL.md,
    .claude/skills/efx-paint-emboss-light/SKILL.md,
    .claude/skills/efx-paint-solid-bristle/SKILL.md,
    .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md,
    .claude/skills/efx-paint-solid-bristle/references/surface-law.md,
    .claude/skills/efx-paint-solid-bristle/references/verification-gates.md,
    .claude/skills/efx-paint-decal-relief/SKILL.md,
    .claude/skills/efx-paint-decal-relief/references/decal-relief.md
  </files>
  <behavior>
    - The eight Medium surface presets (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint) default reliefEdge 20 in brushes.ts; Pen 1B stays 0; the source contains `reliefEdge: 20` exactly 8 times and `reliefEdge: 0` exactly 1 time.
    - edgeRidge.test.ts 'brushes: the eight Medium surface presets default reliefEdge 20, Pen 1B 0' passes for all eight ids (toHaveLength 8 on the `reliefEdge: 20` source match); every other ridge pin in that file is unchanged.
    - App pins agree: aquarelleBrushDefaults 8 bags + `.toBe(20)` pass; brushGroupMedium EXPECTED bag 20; aquarelleToolFamily Gouache bag 20; aquarelleRecordState.sessionMemory Reset restores 20; the pen 0 pins still pass.
    - DEFAULT_CANONICAL_PARAMS.reliefEdge 0, the medium records (watercolor derives 0, acrylic 0), DEFAULT_AQUARELLE_PARAMS.reliefEdge 0, the Paint-tab Edge thickness row, AquarelleGlobalsPanel.test.ts's explicit 50 pass-through and the probe reliefEdge: 0 builder pins are untouched.
    - The skill-doc sentences state default 20 (the probe ladder levels and Pressure size lines are unchanged).
    - The tooth-burial probe rows 1-11 and the digest fields equal the pre-change baseline (identity).
  </behavior>
  <action>
Step 0 (BEFORE any edit — the tree is clean at HEAD 8e7f3283b): capture the baseline tooth-burial probe output so identity can be proven after the changes. Run `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (writes /tmp/medium-engine/tooth-burial.json, headless Chrome, several minutes), then `cp /tmp/medium-engine/tooth-burial.json /tmp/medium-engine/tooth-burial-nih-baseline.json`. Do not edit anything before this baseline copy exists.

1. RED-first pins (default 50 -> 20). Update every pin of the old 50 default to the new truth — never weaken an assertion:
   - packages/efx-watercolor/src/playground/brushes.test.ts: the eight expected bag literals `reliefEdge: 50` (~567, 587, 607, 629, 650, 670, 690, 710) become `reliefEdge: 20` and the comment above the block (~546) states 20; keep the pen `reliefEdge: 0` literal (~773) and the key list (~794).
   - packages/efx-watercolor/src/playground/edgeRidge.test.ts: the test name 'brushes: the eight Medium surface presets default reliefEdge 50, Pen 1B 0' (~407) becomes '... default reliefEdge 20, Pen 1B 0'; `expect(preset?.defaults?.reliefEdge, ...).toBe(50)` (~411) -> `.toBe(20)`; the source match `reliefEdge: 50` with toHaveLength(8) (~416) -> `reliefEdge: 20`; keep `reliefEdge: 0` length 1 (~417) and every other pin in the file (ridge pins, P.reliefEdge count 3, this.params.reliefEdge 0).
   - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts: the eight expected bag objects `reliefEdge: 50` (~130, 150, 170, 192, 213, 233, 255, 276) -> `reliefEdge: 20`; `expect(aquarelleParams.value.reliefEdge).toBe(50)` (~377) -> `.toBe(20)`; the derived `bag.reliefEdge` pin (~423) follows on its own; the pen `.toBe(0)` (~479) stays.
   - app/src/components/physic-paint/view/brushGroupMedium.test.ts: the EXPECTED bag `reliefEdge: 50` (~137) -> 20 and the comment (~114) -> 20; the `reliefEdge: 0` at ~190 stays.
   - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts: `expect(aquarelleParams.value.reliefEdge, 'Gouache bag reliefEdge').toBe(50)` (~106) -> `.toBe(20)` and the comment (~67) -> 20.
   - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts: `expect(result.params.reliefEdge).toBe(50)` (~436) -> `.toBe(20)`; the key-exclusion loop (~418) stays.
   Run `pnpm --dir packages/efx-watercolor exec vitest run brushes edgeRidge` and observe the new pins fail against the unchanged brushes.ts (RED).
2. packages/efx-watercolor/src/playground/brushes.ts — change `reliefEdge: 50` to `reliefEdge: 20` in the defaults bags of the eight Medium surface presets only (bristle-round ~640, bristle-acrylic ~670, bristle-impasto-soft ~695, bristle-impasto-hard ~722, bristle-chalk ~748, bristle-fiber-soft ~773, bristle-solid ~813, bristle-solid-paint ~842). Leave Pen 1B (~873) at reliefEdge: 0. Change nothing else in the file.
3. Do NOT touch: DEFAULT_CANONICAL_PARAMS.reliefEdge 0, the medium records (watercolor derives 0, acrylic 0), DEFAULT_AQUARELLE_PARAMS.reliefEdge 0, the Paint-tab 'Edge thickness' row (Relief group beside Emboss, BRISTLE_MEDIA gate, 0..100), AquarelleGlobalsPanel.test.ts (explicit 50 pass-through at ~1365), the probe (toothBurialV3Params and solidLandingParams already pin reliefEdge: 0 — harness.test.ts pins those literals; never edit them).
4. Skill docs — change the '8 Medium surface presets reliefEdge 50' sentences to 20 (sentence text only): .claude/skills/efx-studio-paint/SKILL.md (~3 description, ~123, ~151); .claude/skills/efx-paint-emboss-light/SKILL.md (~3, ~286, ~373); .claude/skills/efx-paint-solid-bristle/SKILL.md (~3, ~26); .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md (~8), references/surface-law.md (~169), references/verification-gates.md (~148 only — NOT ~23 / ~87, which are Pressure size / burial-lane prose); .claude/skills/efx-paint-decal-relief/SKILL.md (~3, ~427, ~445); .claude/skills/efx-paint-decal-relief/references/decal-relief.md (~12, ~368, ~435). Do NOT touch references/dynamic-size.md:5 (Pressure size default 50) or the probe ladder levels '0 / 50 / 100'.
5. Verify: the targeted package + app tests pass, then re-run the tooth-burial probe (same command as Step 0) and diff the baseline rows + digests with the node one-liner in the verify block below (iterate the baseline keys: every digest field and every row* key must be JSON-equal). If a baseline row drifts after the default change, find the probe param builder that spreads an unpinned preset defaults bag and pin reliefEdge: 0 there — never chase the diff by relaxing the baseline check.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial && node -e "const a=require('/tmp/medium-engine/tooth-burial-nih-baseline.json'),b=require('/tmp/medium-engine/tooth-burial.json');const cap=x=>x.scenarios?x.scenarios['tooth-burial']||x:x;const A=cap(a),B=cap(b);for(const k of Object.keys(A)){if(k==='scenarios')continue;if(['digest','digestPigment','digestRelief','digestPaper','digestCoverage'].includes(k)||k.startsWith('row')){if(JSON.stringify(A[k])!==JSON.stringify(B[k])){console.error('DIFF',k);process.exit(1)}}}console.log('baseline rows+digests identical')" && pnpm --dir packages/efx-watercolor exec vitest run brushes edgeRidge toothGate && pnpm --dir app exec vitest run aquarelleBrushDefaults brushGroupMedium aquarelleToolFamily aquarelleRecordState.sessionMemory</automated>
  </verify>
  <done>
    The eight Medium surface presets default reliefEdge 20 and Pen 1B 0 in brushes.ts; every old-50 pin in the package and app tests and the skill sentences state 20; the untouched surfaces (DEFAULT_CANONICAL_PARAMS.reliefEdge 0, medium records, DEFAULT_AQUARELLE_PARAMS.reliefEdge 0, Paint-tab row, probe pins) are unchanged; the tooth-burial probe rows 1-11 + digests equal /tmp/medium-engine/tooth-burial-nih-baseline.json; the targeted package and app tests pass.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: water dilution law — toothGate constants + reliefDilute twin, round-aware drawRelief/reliefErode, gated per-dab erode after brushWet (Engine)</name>
  <files>
    packages/efx-watercolor/src/playground/toothGate.ts,
    packages/efx-watercolor/src/playground/toothGate.test.ts,
    packages/efx-watercolor/src/playground/brushes.ts,
    packages/efx-watercolor/src/playground/Engine.ts,
    packages/efx-watercolor/src/playground/relief.test.ts
  </files>
  <behavior>
    - toothGate exports RELIEF_DILUTE_GAIN 0.25, RELIEF_DILUTE_MAX 0.5 and reliefDilute(wetAmount) = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX); non-finite -> 0; reliefDilute(0) 0, reliefDilute(0.2) 0.05, reliefDilute(1) 0.25, reliefDilute(2) 0.5, reliefDilute(10) 0.5, reliefDilute(-1) 0.
    - brushGroupOf accepts a group-carrying preset shape (Pick<BrushPreset, 'group'>) so Engine can call it with this.brush (Brush carries group); existing call sites and the brushes.test.ts helper cast stay valid.
    - drawRelief gains a trailing round parameter defaulting 0 and forwards it to bindFootprint's round slot (was the literal 0); reliefErode gains the same trailing round parameter defaulting 0 and forwards it to drawRelief; every existing caller (brushRelief, reliefDig x2, lift, the two replace erodes) passes unchanged and stays byte-identical.
    - Engine case 'brush': after the existing `if (wet > 0) this.brushWet(...)` line (verbatim), when wet > 0 and brushGroupOf(b) === 'watercolor', reliefErode is called with amount reliefDilute(wet), the same wet footprint (radius dr * (1 + 0.12 * b.wetRound), angle, dryness, grainThr, round b.wetRound).
    - Engine case 'water': inside eachDab after the existing brushWet line, reliefErode is called with amount reliefDilute(amp), same footprint (dr, angle, dryness, grainThr, round Math.max(b.wetRound, 0.3)).
    - Medium surface responses and Pen 1B (group 'acrylic') pass dilute 0 -> no extra draw, byte-identical; the erode is drawn after brushWet inside the same stampRect (extent 1.5) brushWet's touch already protected; no new touch; the layer path and all shaders untouched; the erode rides eachDab (replay/live parity).
  </behavior>
  <action>
1. packages/efx-watercolor/src/playground/toothGate.ts — append the dilution block after ridgeBasePress (the file ends ~line 311; no imports). Export `RELIEF_DILUTE_GAIN = 0.25` and `RELIEF_DILUTE_MAX = 0.5` (starting values — calibrated once on probe row 12 + live UAT, then recorded; never retune them to force a probe pass after the fact). Export the TS twin `reliefDilute(wetAmount: number): number`: return 0 for a non-finite wetAmount, else Math.min(RELIEF_DILUTE_MAX, Math.max(0, RELIEF_DILUTE_GAIN * wetAmount)). Add a short doc comment stating the law: the per-dab multiplicative thickness erode the wet tools lay on their own wet footprint: dilute = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX); relief <- relief * (1 - dilute * m(x)); wetAmount = the exact amount the dab hands to brushWet (the Water tool's amp, the watercolor brush's wet); m(x) = the wet stamp's own footprint (same radius, angle, grain, grainThr and round).

2. packages/efx-watercolor/src/playground/toothGate.test.ts — extend LevelExports (~35-63) with RELIEF_DILUTE_GAIN?: number, RELIEF_DILUTE_MAX?: number, reliefDilute?: (wetAmount: number) => number; add a describe block (mirror the ridge twin block ~348 and the pressure-split block ~383) pinning the behavior bullets above with toBeCloseTo where needed.

3. packages/efx-watercolor/src/playground/brushes.ts — widen brushGroupOf's parameter from BrushPreset to Pick<BrushPreset, 'group'> (~465) so Engine can call it with this.brush. No call-site change (BrushPreset and Brush both satisfy it; the brushes.test.ts helper cast ~34 stays valid).

4. packages/efx-watercolor/src/playground/Engine.ts:
   a. Imports: add brushGroupOf to the './brushes' import at line 1; add reliefDilute to the './toothGate' import (~67).
   b. drawRelief (~5191): add a trailing parameter `round: number = 0` after jitter, and pass `round` instead of the literal 0 in the bindFootprint call: `this.bindFootprint(p, x, y, r, angle, round, grain, grainThr, b, rough, jitter);`. Everything else in the function stays verbatim — read the relief.test.ts drawRelief slice pins (~470-477) first and keep any comment you add free of the tokens that pin forbids.
   c. reliefErode (~5252): add the same trailing `round: number = 0` parameter and forward it in the body draw: `this.drawRelief(amount, x, y, r, angle, grain, grainThr, this.brush, undefined, undefined, undefined, round);` (b explicit this.brush — what the default resolved to; rect/rough/jitter keep their defaults). The blend lines and the no-touch law are unchanged.
   d. stamp() case 'brush' (~4755-5085): leave the line `if (wet > 0) this.brushWet(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, wet, b.wetRound, dryness, grainThr);` (~5061) EXACTLY verbatim on its own line (a relief.test.ts pin matches that literal prefix; do not wrap it in a block). AFTER it, inside the same eachDab callback, add the gated dilute: when wet > 0 and brushGroupOf(b) === 'watercolor', let dilute = reliefDilute(wet) and, when dilute > 0, call this.reliefErode(dx, dy, dr * (1 + 0.12 * b.wetRound), angle, dilute, dryness, grainThr, b.wetRound) — the exact wet stamp footprint the brushWet line above uses (same radius expression, angle, grain, grainThr and round b.wetRound). The AFTER-order is mandatory: brushWet calls touch(stampRect(extent 1.5)) BEFORE drawing, and drawRelief's default rect is the same stampRect(extent 1.5) for the same r — so the erode lands inside the rect already snapshotted for undo (one Cmd+Z restores paint + relief together) and no new touch is added. Medium surface responses and Pen 1B (group 'acrylic') fail the gate -> no draw, byte-identical.
   e. stamp() case 'water' (~5069-5085): inside the eachDab callback, after the existing line `this.brushWet(dx, dy, dr, angle, amp, Math.max(b.wetRound, 0.3), dryness, grainThr);` (~5076), add: let dilute = reliefDilute(amp); when dilute > 0 call this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr, Math.max(b.wetRound, 0.3)) — same dr, angle, dryness, grainThr and round the brushWet line uses. The Water tool gate is the case itself (s.tool === 'water').
   f. Do NOT touch: brushWet, drawStamp, bindFootprint, reliefFS / any shader, the bristle paths (bristleReliefPass / bristleReliefErode), reliefDig, lift, touch / snapshotLayers, the layer paths, or add any P.reliefEdge / this.params.reliefEdge read (edgeRidge.test.ts pins the counts 3 / 0). Do not change the drawRelief / reliefErode existing call-site literals pinned by relief.test.ts (brushRelief ~531, lift ~547).
   g. Replay/live parity: the erode rides the shared stamp path / eachDab — no recording, bake or replay code changes; no new target or uniform.

5. Update the pins to the new truth (never loosen): packages/efx-watercolor/src/playground/relief.test.ts — the static count block (~570-585): `this.reliefErode(` in ENGINE_SOURCE goes 2 -> 4 and in the brush slice (`case 'brush': {` .. `case 'water': {`) 2 -> 3 (the water-case call sits outside that slice); keep every other count (this.brushRelief( 1, this.drawRelief( 5, this.bristleReliefPass( 1, this.bristleReliefErode( 2, brush-slice bristle 2). The reliefErode body pin (~669 `this.drawRelief(amount, x, y, r, angle, grain, grainThr);`) becomes the exact new forwarding literal from step 4c. Keep the erode-branch slice pins (~641-662: positive -> erode -> wet order, erodeBranch not this.cover / this.ink / this.fixed) — the branch text before the wet line is untouched. Keep the lift literal (~547), the brushRelief literal (~531) and the drawRelief slice pins (~470-477). Add new source pins (new describe or in the existing deposit describe) for the dilution law: the brush slice contains the watercolor gate (brushGroupOf(b) === 'watercolor') and the dilute reliefErode call with b.wetRound AFTER the `if (wet > 0) this.brushWet(` line (index order proves the undo-safe order); the water slice (sliceBetween `"case 'water': {"` .. `"case 'pen': {"`) contains the amp dilute reliefErode call with Math.max(b.wetRound, 0.3); drawRelief's signature carries the trailing `round: number = 0` and passes `round` to bindFootprint; reliefErode's signature carries `round: number = 0` and forwards it; the Engine './toothGate' import contains reliefDilute; the Engine './brushes' import contains brushGroupOf.

6. Verify: `pnpm --dir packages/efx-watercolor exec vitest run toothGate relief edgeRidge brushes` (edgeRidge must still pass — Task 1 set its default to 20 and this task adds no reliefEdge reads), then `pnpm --dir packages/efx-watercolor run check` (tsc).
  </action>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run toothGate relief edgeRidge brushes && pnpm --dir packages/efx-watercolor run check</automated>
  </verify>
  <done>
    toothGate exports RELIEF_DILUTE_GAIN 0.25, RELIEF_DILUTE_MAX 0.5 and reliefDilute with numeric pins; brushGroupOf accepts Pick<BrushPreset, 'group'>; drawRelief/reliefErode carry a trailing round argument (default 0) and forward it to bindFootprint; the brush case erodes only watercolor-group brushes after brushWet with b.wetRound; the water case erodes with Math.max(b.wetRound, 0.3) after brushWet; the relief.test.ts pins are updated to the new truth plus the new dilute source pins; the targeted package tests and package check pass.
  </done>
</task>

<task type="auto" tdd="true">
  <name>Task 3: probe row 12 water-dilute + harness pins + skill docs (dilution law) + full gates + SUMMARY UAT rows PENDING</name>
  <files>
    packages/efx-watercolor/probe/medium-engine/probe.ts,
    packages/efx-watercolor/probe/medium-engine/harness.test.ts,
    .claude/skills/efx-studio-paint/SKILL.md,
    .claude/skills/efx-paint-emboss-light/SKILL.md,
    .claude/skills/efx-paint-solid-bristle/SKILL.md,
    .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md,
    .claude/skills/efx-paint-solid-bristle/references/surface-law.md,
    .claude/skills/efx-paint-solid-bristle/references/verification-gates.md,
    .claude/skills/efx-paint-decal-relief/SKILL.md,
    .claude/skills/efx-paint-decal-relief/references/decal-relief.md,
    .planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md
  </files>
  <behavior>
    - Probe row 12 'water-dilute' rides the tooth-burial v3 capture on COLD paper between row 11 and row 8; capture key order row7, row9, row10, row11, row12, row8.
    - Medium stroke (bristle-acrylic, pressure 1, reliefEdge 50 — emboss from the preset default > 0) then (a) a watercolor-group brush vertical stroke across it (brushId 'round', engine 'brush', STROKE_PARAMS bag) and (b) an engine 'water' tool vertical stroke across it: overlap mean T drops vs the no-pass Medium-only control (drop > dropTol); T outside the water footprint unchanged (max abs delta <= outsideTol).
    - Water-amount monotone for both tools: canonical water LOW (20) vs HIGH (80) -> overlap drop HIGH > LOW + monotoneTol.
    - Water tool pressure monotone: same water bag, stroke pressure 0.4 vs 1.0 -> drop(1.0) > drop(0.4) + monotoneTol.
    - Pen 1B over the Medium stroke (brushId 'pen', wet 0.06 but group 'acrylic') leaves the relief digest identical to the Medium-only digest (identity, max abs delta <= identityTol).
    - The Medium-only digest equals row 11's ladder level-50 bristle-acrylic pressure-1 arm digest (the same entry expression -> byte-identical to the pre-change baseline through the rows 1-11 identity gate).
    - Replay: re-running the watercolor arm on a fresh sheet reproduces its digest (equal) and T within replayTol.
    - Rows 1-11 and the digest fields equal /tmp/medium-engine/tooth-burial-nih-baseline.json; row12.pass is true; harness.test.ts pins row 12 (thresholds literal, `const row12 = (() => {`, capture `row12,`, capture order, toothGate import pins for the dilute names, dilute constants block).
    - Skill docs record the default 20 (Task 1) and the water dilution law; the SUMMARY records the gates, measured row 12 numbers, and the eight live UAT rows PENDING.
  </behavior>
  <action>
1. packages/efx-watercolor/probe/medium-engine/probe.ts:
   a. toothGate import block (~310-339): add RELIEF_DILUTE_GAIN, RELIEF_DILUTE_MAX, reliefDilute.
   b. Constants beside the TOOTH_BURIAL_V3_RIDGE_* cluster (~10178-10189): the Medium arm brush 'bristle-acrylic', the watercolor brush preset 'round', the Pen preset 'pen', TOOTH_BURIAL_V3_DILUTE_EDGE = 50 (the Medium arm's reliefEdge override — the same value row 11's ladder uses for arms[1]), the canonical water levels LOW 20 / HIGH 80, the Water tool pressures [0.4, 1], and the water stroke pressure 1. Use strokeSize / STROKE_PARAMS['size'] the way row 11 does.
   c. TOOTH_BURIAL_V3_THRESHOLDS (~10190-10195): add the row12 literal after row11 (keep every existing row literal unchanged): row12 with dropTol, outsideTol, monotoneTol, identityTol, replayTol — pick concrete numbers the law clears with margin (suggested: dropTol 1e-4, outsideTol 1e-6, monotoneTol 1e-4, identityTol 1e-6, replayTol 1e-9); document each in the row result.
   d. Row 12 IIFE: insert between the closing of the row 11 IIFE (~line 14904) and the `// Row 8` comment (~14905), on COLD paper (row 8 switches the paper to TONED at ~14912 — row 12 must precede it): `const row12 = (() => { const t12 = TOOTH_BURIAL_V3_THRESHOLDS.row12; ... return result })()`. Reuse the scenario helpers (freshSheet, paint) and toothBurialV3Entry.
      - The Medium entry: toothBurialV3Entry('bristle-acrylic', strokeSize, 1, { overrides: { reliefEdge: TOOTH_BURIAL_V3_DILUTE_EDGE } }) — the EXACT entry expression of row 11's ladder arm (bristle-acrylic, pressure 1, level 50), so the Medium-only digest MUST equal row 11's `ladder.find(r => r.brush === 'bristle-acrylic' && r.pressure === 1).arms[1].digest` (the level-50 arm; row11 is in scope). Record mediumOnlyDigest and the equality check.
      - Arms (freshSheet before each; read T via toothBurialV3ReadField(engine, sheet) and digest via toothBurialV3TargetDigest(engine, tb.relief.views[0]!, sheet, 1)):
        * control: paint(mediumEntry) -> T_control (fresh sheet, every other arm is compared to this).
        * (a) watercolor brush arm: paint(mediumEntry); paint a vertical crossing entry { color: LINE_COLOR, points: toothBurialV3VerticalPoints(1), mutationId: LINE_MUTATION_ID + 1201, brushId: 'round', params: { ...STROKE_PARAMS } } (tool omitted -> 'brush'; preset 'round' is group 'watercolor').
        * (b) Water tool arm: paint(mediumEntry); paint { color: LINE_COLOR, points: toothBurialV3VerticalPoints(1), mutationId: LINE_MUTATION_ID + 1202, tool: 'water', params: { ...STROKE_PARAMS } }.
        * water-amount monotone: repeat (a) and (b) with params { ...STROKE_PARAMS, water: 20 } (LOW) and { ...STROKE_PARAMS, water: 80 } (HIGH) at their own mutationIds; drop(HIGH) > drop(LOW) + monotoneTol for both tools.
        * Water tool pressure monotone: the (b) geometry with params { ...STROKE_PARAMS, water: 50 } and points toothBurialV3VerticalPoints(0.4) vs toothBurialV3VerticalPoints(1.0); drop(1.0) > drop(0.4) + monotoneTol.
        * Pen arm: paint(mediumEntry); paint { color: LINE_COLOR, points: toothBurialV3VerticalPoints(1), mutationId: LINE_MUTATION_ID + 1203, brushId: 'pen', params: { ...STROKE_PARAMS } }; digest === mediumOnlyDigest and max abs T delta <= identityTol (Pen 1B's emboss 0 deposits nothing and its wet 0.06 must NOT dilute — group 'acrylic').
        * replay: freshSheet(); repaint the (a) pair with the same entries in the same order; digest equals the (a) digest and max abs ΔT <= replayTol.
      - Regions: overlap = the painted Medium lane texels inside the water stroke's own footprint around the crossing (a band sized from the wet dab radius in uv — calibrate with the same tb.radius(tool, pressure, 0, 1) call level row 11's radiusUvFor uses; the watercolor brush uses tool 'brush', the Water tool 'water'); outside = the painted Medium lane texels beyond that footprint (e.g. |u - 0.5| beyond 1.6 x the wet dab radius) — record both band sizes and texel counts. Overlap drop = mean(T_control) - mean(T_arm) over the overlap texels (requiring both means > 0); outside max abs delta = max |T_arm - T_control| over the outside texels (<= outsideTol).
      - Return: { thresholds: t12, brush: ..., waterLevels, pressures, control: { digest, meanT, texels }, watercolor: { drop, outsideMaxAbsDelta, digest, band, checks }, waterTool: { ... }, waterAmount: { ... }, pressure: { ... }, pen: { digest, digestEqual, maxAbsDelta, pass }, replay: { digest, digestEqual, maxAbsDelta, pass }, checks, pass } where pass is the AND of every arm's checks (mirror row 11's allPass composition).
   e. Capture: add `row12,` between `row11,` and `row8,` in the toothBurialCapture assembly (~15148) and add a dilute constants entry to the capture `constants` block (e.g. `dilute: { gain: RELIEF_DILUTE_GAIN, max: RELIEF_DILUTE_MAX }`). Do not modify rows 1-11 or the row 8 code; row 8 calls freshSheet() and setPaper(TONED) itself, so leaving the engine after row 12 is safe.
   Calibration note: the row proves the LAW. If an arm fails, fix the measurement/geometry or the law binding (the dilute amount, footprint, gate, order) — never lower a threshold below what the behavior requires and never change RELIEF_DILUTE_GAIN/MAX to force a pass; report the measured numbers.

2. packages/efx-watercolor/probe/medium-engine/harness.test.ts — update the tooth-burial describe (~4158-4277): the capture-order literal `'        row7,\n        row9,\n        row10,\n        row11,\n        row8,'` (~4199) becomes `'        row7,\n        row9,\n        row10,\n        row11,\n        row12,\n        row8,'`; add pins mirroring row 11's: the row12 thresholds literal (exactly the new TOOTH_BURIAL_V3_THRESHOLDS.row12 line), `expectContains(PROBE, 'const row12 = (() => {')`, `expectContains(PROBE, '        row12,')`, the toothGate import pins for RELIEF_DILUTE_GAIN, RELIEF_DILUTE_MAX and reliefDilute, and the dilute constants block literal. Keep the existing reliefEdge: 0 pins (toothBurialV3Params ~4280, solidLandingParams) and every row 1-11 pin intact.

3. Skill docs — add the water dilution law to the four skills (detail in .claude/skills/efx-paint-decal-relief/SKILL.md + references/decal-relief.md, cross-references in .claude/skills/efx-studio-paint/SKILL.md, .claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-paint-solid-bristle/SKILL.md + references/seams-and-files.md, surface-law.md, verification-gates.md): the law (dilute = clamp(RELIEF_DILUTE_GAIN * wetAmount, 0, RELIEF_DILUTE_MAX); relief <- relief * (1 - dilute * m(x)) via drawRelief under ZERO / ONE_MINUS_SRC_COLOR), constants RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5 (starting values calibrated on probe row 12 + live UAT), wetAmount = the amount handed to brushWet (Water tool amp / watercolor brush wet), m(x) = the wet stamp footprint incl. round (drawRelief/reliefErode trailing round arg default 0; Water tool Math.max(b.wetRound, 0.3), watercolor brush b.wetRound), the gate (Water tool; brushGroupOf(b) === 'watercolor'; Medium + Pen 1B group 'acrylic' unaffected), undo rides brushWet's touch rect (one Cmd+Z restores both), the layer path is not involved, replay/live parity via eachDab, probe row 12 water-dilute. Keep the default reliefEdge 20 sentences from Task 1.

4. SUMMARY — write .planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md recording: what changed, the recorded constants (RELIEF_DILUTE_GAIN / RELIEF_DILUTE_MAX), the gate outputs, the probe row 12 measured numbers (drops, outside deltas, monotone deltas, digests), and the EIGHT live UAT rows recorded PENDING: 1) pick each Medium brush -> Paint tab Relief group shows Edge thickness 20 (Pen 1B 0) -> paint: the edge ridge is present, thinner than at 50; 2) thick Medium stroke, then the Watercolor tool across it -> the emboss (interior relief + edge ridge) fades where the watercolor passed while the paint dilutes as before; 3) same with the Water tool; 4) Water row higher -> stronger dilution, lower -> weaker, a light pass leaves a visible remnant; 5) a Medium stroke alone unchanged (no self-dilution); 6) Cmd+Z after the water pass restores relief and paint together; 7) re-render / replay identical; 8) Eraser (Lift) unchanged.

5. Gates (cwd at the repo checkout root, in this order): `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run`, `pnpm --dir app exec tsc --noEmit`, `pnpm --dir app exec vitest run`. Fix every failure the change caused; pre-existing unrelated app failures may remain — record their names in the SUMMARY. Then re-run the tooth-burial probe and assert (i) the baseline rows 1-11 + digests equal /tmp/medium-engine/tooth-burial-nih-baseline.json, (ii) row12.pass === true.
  </action>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial && node -e "const a=require('/tmp/medium-engine/tooth-burial-nih-baseline.json'),b=require('/tmp/medium-engine/tooth-burial.json');const cap=x=>x.scenarios?x.scenarios['tooth-burial']||x:x;const A=cap(a),B=cap(b);for(const k of Object.keys(A)){if(k==='scenarios')continue;if(['digest','digestPigment','digestRelief','digestPaper','digestCoverage'].includes(k)||k.startsWith('row')){if(JSON.stringify(A[k])!==JSON.stringify(B[k])){console.error('DIFF',k);process.exit(1)}}}if(!B.row12||B.row12.pass!==true){console.error('row12 missing or failed');process.exit(1)}console.log('rows 1-11 identical, row12 PASS')" && pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec tsc --noEmit && pnpm --dir app exec vitest run</automated>
  </verify>
  <done>
    probe.ts carries row 12 water-dilute on COLD paper between row 11 and row 8 with the Medium-control, watercolor-brush, Water-tool, water-amount, pressure, Pen and replay arms and their pass verdicts; harness.test.ts pins row 12 + the new capture order + the dilute imports; the tooth-burial capture keeps rows 1-11 + digests byte-identical to the baseline with row12.pass true; the four skill docs record default 20 and the water dilution law; package build/check/vitest and app tsc/vitest pass; the SUMMARY records the measured numbers and the eight UAT rows PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Engine dab path -> thickness target (`this.relief`) | the dilute erode writes the shared relief target; its footprint and amount must match the wet stamp, and it must never touch Medium/Pen or leave the undo rect |
| probe row 12 -> shipped engine | the probe drives the shipped adapter strokes and reads the T field; it proves the law without relaxing thresholds |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261223-nih-01 | Tampering | the dilute footprint (reliefFS uRound via drawRelief/reliefErode round arg) | high | mitigate | trailing round arg defaults 0 (every other caller byte-identical); the erode passes the exact wet round (b.wetRound / Math.max(b.wetRound, 0.3)); probe row 12 outside-footprint identity (outsideTol) proves m(x) matches the wet stamp footprint |
| T-261223-nih-02 | Repudiation | identity regression for Medium surface responses and Pen 1B | high | mitigate | gate `brushGroupOf(b) === 'watercolor'` + the water case; dilute 0 -> no draw; probe row 12 Pen arm digest equals the Medium-only digest; rows 1-11 baseline diff; relief.test.ts source pins on the gate literal |
| T-261223-nih-03 | Tampering | undo integrity (erode vs brushWet's touch) | medium | mitigate | erode drawn AFTER brushWet inside the same stampRect (extent 1.5); no new touch; relief.test.ts erode slice keeps its not-contains touch pin; UAT row 6 Cmd+Z restores relief + paint together |
| T-261223-nih-04 | Tampering | replay/live parity | medium | mitigate | the erode rides eachDab in the shared stamp path; no recording/bake/replay code changes; probe row 12 replay digest equality; UAT row 7 re-render identical |
| T-261223-nih-05 | Denial of service | numeric runaway in reliefDilute / constants | low | mitigate | clamp to RELIEF_DILUTE_MAX and >= 0; non-finite -> 0; numeric pins in toothGate.test.ts |
| T-261223-nih-06 | Tampering | preset default change reliefEdge 20 vs the untouched 0 surfaces | low | mitigate | every old-50 pin updated to 20 (package + app) + edgeRidge source count pins; DEFAULT_CANONICAL_PARAMS.reliefEdge 0, medium records, DEFAULT_AQUARELLE_PARAMS.reliefEdge 0 and the probe reliefEdge: 0 builder pins untouched; baseline rows 1-11 diff |
| T-261223-nih-SC | Tampering | npm/pnpm installs | high | mitigate | no new dependencies in this quick task — no package-manager install steps; if one is introduced it needs the package-legitimacy gate + blocking human checkpoint |
</threat_model>

<verification>
- Packages: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run` all pass.
- App: `pnpm --dir app exec tsc --noEmit` and `pnpm --dir app exec vitest run` pass (pre-existing unrelated failures named in the SUMMARY).
- Probe: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` — rows 1-11 + digests equal /tmp/medium-engine/tooth-burial-nih-baseline.json and row12.pass is true.
- Skill docs record reliefEdge default 20 on the 8 Medium surface presets + the water dilution law (RELIEF_DILUTE_GAIN 0.25 / RELIEF_DILUTE_MAX 0.5 starting values, the footprint round, the gate, undo, probe row 12).
- SUMMARY records the gates, the measured row 12 numbers and the eight UAT rows PENDING.
</verification>

<success_criteria>
- The eight Medium surface presets default reliefEdge 20 (Pen 1B 0); every old-50 pin and skill sentence says 20; nothing else in the reliefEdge plumbing moved.
- Watercolor-group brush strokes and Water tool strokes erode thickness on their own wet footprint (same radius, angle, grain, grainThr, round), proportional to the wet amount, after brushWet inside the same touch rect; Medium surface responses and Pen 1B are byte-identical; no new target, shader, uniform or touch; the layer path is untouched.
- toothGate exports RELIEF_DILUTE_GAIN 0.25, RELIEF_DILUTE_MAX 0.5, reliefDilute with numeric pins; brushGroupOf accepts Pick<BrushPreset, 'group'>.
- Probe row 12 water-dilute passes with the baseline rows 1-11 unchanged; harness pins updated; all gates green.
- The eight live UAT rows are recorded PENDING in /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md.
</success_criteria>

<output>
Create `.planning/quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/261223-nih-SUMMARY.md` when done
</output>
