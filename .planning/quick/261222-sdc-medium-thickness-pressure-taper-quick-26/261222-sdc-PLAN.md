---
phase: 261222-sdc
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/toothGate.ts
  - packages/efx-watercolor/src/playground/toothGate.test.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/solidMotif.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - .claude/skills/efx-paint-decal-relief/SKILL.md
  - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .claude/skills/efx-studio-paint/SKILL.md
  - .claude/skills/efx-paint-editor-composite/SKILL.md
  - .claude/skills/efx-paint-editor-composite/references/editor-composite.md
  - .planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md
autonomous: true
requirements: [sdc-01, sdc-02]
estimate:
  tokens: 45000
  raw_tokens: 90000
  tasks: 2
  confidence: high
must_haves:
  truths:
    - "A light pen (p <= 0.25) deposits zero thickness: reliefPress = reliefTaper(pr) = 0, so a single light stroke and two stacked p = 0.2 strokes leave the paper tooth fully visible (visRelief(mean body T, T_bury) >= 0.85 with T = 0)"
    - "The thickness pressure taper replaces ONLY the reliefAmount pressure factor: reliefPress = reliefTaper(pr) = 0.28*smoothstep(0.25, 0.60, p) + 0.72*smoothstep(0.60, 1.0, p) in both the normal and the smoothRelief dig branch; the pigment conc law (0.4 + 0.6*pr), the solidFilm / solidDig pressure-free arms and SOLID_EMBOSS_REFERENCE stay untouched"
    - "p = 1 deposits exactly today's thickness (reliefTaper(1) === 1; the old embossPress(1) === 1): the p = 1 probe row 2 stats for all 8 Medium brushes and the row 9 p = 1 bodyMeanT of bristle-acrylic + bristle-impasto-hard are identical to the pre-change baseline; reliefTaper(0.60) === 0.28 exactly (the T_bury anchor), reliefTaper(0.40) === 0.1102040816326531, reliefTaper(0.80) === 0.6400000000000001, monotone non-decreasing, 0 below 0.25 and 1 at and above 1"
    - "The gather pressure burial ramp matches the taper: SOLID_HEIGHT buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask (was 0.65-0.95), still inside the single uBurialOn gate"
    - "Probe row 9 records the single-stroke pressure sweep p = 0.05, 0.1, 0.25, 0.4, 0.6, 0.8, 1.0 on bristle-acrylic + bristle-impasto-hard with visRelief(bodyMeanT, burialThickFor(brush)) per pressure, the 2-stroke p = 0.2 stack gate and the p = 1 digest; row 8 (UAT round 1) still records; neutral-identity compare PASS"
    - "The skill docs document the taper constants and the UAT round-1 display law (Studio screen composites the DOM fond x tracks group with CSS mix-blend-mode: multiply; live/capture display surface modes return before the Law 1 paper section; uPaperFond / paperFondAligned pre-compensates the surface against the aligned DOM fond; DOM fond, onion and flatten on the document paper seed; probe row 8 corrScreenPaperLuma); the gates pass and the SUMMARY keeps the 4 live UAT rows PENDING"
  artifacts:
    - "packages/efx-watercolor/src/playground/toothGate.ts exports RELIEF_TAPER_LOW = 0.28, RELIEF_TAPER_P_LO = 0.25, RELIEF_TAPER_P_HI = 0.60, RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW and reliefTaper(p)"
    - "packages/efx-watercolor/src/playground/Engine.ts: const reliefPress = reliefTaper(pr); at both reliefAmount sites (normal branch and smoothRelief dig branch), reliefAmount uses reliefPress, EMBOSS_PRESS_FLOOR is deleted, the ./toothGate import carries reliefTaper"
    - "packages/efx-watercolor/src/playground/shaders.ts:1276 buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask; the comment at 3491 no longer mentions EMBOSS_PRESS_FLOOR"
    - "packages/efx-watercolor/src/playground/toothGate.test.ts + relief.test.ts + solidMotif.test.ts + solidMarker.test.ts: reliefTaper numeric pins (0 / 0.28 / 1 anchors) and the updated reliefPress / buryFromPress literals"
    - "packages/efx-watercolor/probe/medium-engine/probe.ts: TOOTH_BURIAL_V3_TAPER_PRESSURES, TOOTH_BURIAL_V3_TAPER_BRUSHES, TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE, TOOTH_BURIAL_V3_THRESHOLDS.row9 { lowVis: 0.85, highVis: 0.05 }, the row9 IIFE before row 8, toothBurialCapture.row9"
    - "packages/efx-watercolor/probe/medium-engine/harness.test.ts: row 9 pins"
    - "the skill files in files_modified carry the taper constants and the UAT round-1 display law"
    - ".planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md with the sweep numbers, baseline comparison, gate results and the 4 live UAT rows PENDING"
  key_links:
    - from: packages/efx-watercolor/src/playground/toothGate.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "reliefTaper(pr) imported from ./toothGate is the one authority for the pressure taper; Engine binds reliefPress into reliefAmount at both dab sites"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "the deposit taper (reliefPress) and the gather burial ramp (buryFromPress smoothstep(0.25, 0.60, uPressure)) share the same 0.25 / 0.60 pressure anchors"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/playground/toothGate.ts
      via: "row 9 imports reliefTaper / RELIEF_TAPER_* and evaluates visRelief(bodyMeanT, burialThickFor(brush)) per pressure from the shipped TS twins"
---

<objective>
Quick 261222-sdc "Medium thickness pressure taper" — the follow-up to quick 261222-fhh (relief grain leveling). Artist UAT round 2: a light pen stroke (~5-10 % pressure) already reads as full thickness (grain everywhere then nothing, no middle). Wanted, on a single stroke vs pen pressure p (0..1): p <= 0.25 -> paper grain visible (thickness ~0); 0.25-0.60 -> progressive transition, thickness rises and masks the grain; p >= 0.60 -> grain fully buried; two stacked light strokes (p ~ 0.2) still show the paper grain.

The change (constants only):
- toothGate.ts gains the one TS twin reliefTaper(p) = 0.28*smoothstep(0.25, 0.60, p) + 0.72*smoothstep(0.60, 1.0, p) with RELIEF_TAPER_LOW = 0.28, RELIEF_TAPER_P_LO = 0.25, RELIEF_TAPER_P_HI = 0.60, RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW (0 below 0.25; 0.28 exactly at p = 0.60; 1 exactly at p = 1).
- Engine.ts replaces ONLY the reliefAmount pressure factor: `const reliefPress = reliefTaper(pr);` replaces `embossPress = EMBOSS_PRESS_FLOOR + (1 - EMBOSS_PRESS_FLOOR) * clamp(pr, 0, 1)` at both sites (normal brush branch ~4794 and smoothRelief dig branch ~4729) and EMBOSS_PRESS_FLOOR is deleted. The pigment conc law (0.4 + 0.6 * pr) stays; the solidFilm / solidDig arms stay pressure-free; the smoothRelief dig branch uses the same taper.
- shaders.ts SOLID_HEIGHT: buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask (was 0.65-0.95), same uBurialOn gate.
- probe.ts row 9 (thickness pressure taper sweep) + harness pins; test pins updated; skill docs updated with the taper and the UAT round-1 display law; gates run; SUMMARY written with the 4 live UAT rows PENDING.

Calibration watch (arithmetic — record, never tune): at p = 0.60 the effective factor is reliefTaper(0.60) * (0.4 + 0.6*0.60) = 0.28 * 0.76 = 0.2128 of the p = 1 baseline because conc still scales with p. On the measured fhh row-2 p = 1 bodyMeanT (acrylic 0.02332, T_bury 0.0084; impasto-hard 0.08238, T_bury 0.0250) the predicted p = 0.60 bodyMeanT is ~0.00496 (0.59*b, visRelief ~0.40) for acrylic and ~0.01753 (0.70*b, visRelief ~0.24) for impasto-hard; p = 0.80 lands at 0.5632x the baseline (1.56*b / 1.86*b, visRelief 0). So the row-9 highVis <= 0.05 bound is expected to miss at p = 0.60 and hold from p = 0.80. Record the measured sweep and flag p = 0.60 under Open calibration in the SUMMARY; NEVER change RELIEF_TAPER_* or the row thresholds (the artist's live UAT is the authority).

Requirement map: sdc-01 = task 1 (the taper law + gather ramp + pins + baseline capture), sdc-02 = task 2 (probe row 9 + skill docs + full gates + SUMMARY).
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@packages/efx-watercolor/src/playground/toothGate.ts
@.claude/skills/efx-paint-decal-relief/SKILL.md
@.claude/skills/efx-paint-emboss-light/SKILL.md
@.claude/skills/efx-paint-solid-bristle/SKILL.md
@.claude/skills/efx-studio-paint/SKILL.md
@.planning/quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/261222-fhh-SUMMARY.md
@.planning/quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/261222-fhh-UAT-FEEDBACK.md

Anchor spot-check at HEAD 2f4db3d15 (verified): Engine.ts EMBOSS_PRESS_FLOOR 380 (3 grep lines with the name: 380, 4729, 4794), smoothRelief dig branch 4729-4733 (conc 4725), normal branch 4794-4797 (conc 4764), toothGate import 63 (`import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx } from './toothGate';`), clamp 632; shaders.ts SOLID_HEIGHT buryFromPress 1276 (bury = max 1277), comment 3491 "see EMBOSS_PRESS_FLOOR", uPaperFond 3576, fondComp 3979-3994, neutralGate 3994; toothGate.ts clamp01 25, smooth, glslSmoothstep 149, visRelief 155, visColorFn 160, paintedWeight 165 (file ends 167 — append reliefTaper there); relief.test.ts pins 482-484 / 495 (normal branch), 811-814 (dig branch), 887-944 (numeric mirror), 1074 (toothGate import literal), header comment 29; solidMotif.test.ts 25 / 136; solidMarker.test.ts 955 (SOLID_GATHER_HEIGHT doc snippet) / 1259 (token list), 964-975 (the doc snippet is used by a contains pin); toothGate.test.ts 27-44 (LevelExports + levelApi), file 280 lines; probe.ts toothGate imports 310-324, v3 constants 10103-10139 (TOOTH_BURIAL_V3_THRESHOLDS row2..row7 at 10130-10137), toothBurialV3ReadField 10310, toothBurialV3Stats 10398 (interface 10365-10399), toothBurialV3TargetDigest 10998, tooth-burial scene 12697, `if (fhhPresent)` 12825-13548 (rows 2-6), row 7 13550-13608, row 8 IIFE 13610-13826, toothBurialCapture 13828-13849, scene close 13850; harness.test.ts tooth-burial describe 4158-4177 (file 4206 lines); skills: efx-paint-decal-relief/SKILL.md 171 + description line 3, references/decal-relief.md 140-141 / 180-186 / 226 / 244; efx-paint-emboss-light/SKILL.md 43-54 / 188 / 239-251; efx-paint-solid-bristle/SKILL.md description line 3, references/surface-law.md 81-115, references/seams-and-files.md 7, references/verification-gates.md 108-120; efx-studio-paint/SKILL.md 84-97 / 110; efx-paint-editor-composite/SKILL.md 48-55, references/editor-composite.md 64-70.

Verified numerics (node): reliefTaper = 0 at 0 / 0.05 / 0.1 / 0.2 / 0.25; 0.1102040816326531 at 0.4; 0.22448979591836735 at 0.5; 0.28 exact at 0.6; 0.3925 at 0.7; 0.6400000000000001 at 0.8; 0.8875000000000002 at 0.9; 1 exact at 1.0 and above; 0 below 0. In JS `0.15 + 0.85 === 1`, `1 - 0.28 === 0.72`, `0.28 + 0.72 === 1`. Old embossPress: 0.15 at 0, 1 at 1. fhh row-2 measured p = 1 bodyMeanT: bristle-acrylic 0.02332 (T_bury 0.0084), bristle-impasto-hard 0.08238 (T_bury 0.0250); fhh row 3 p = 0.25 meanT acr 0.004716 -> 0.009154 -> 0.017054 -> 0.029487.

Key conventions the executor MUST respect:
- NEVER place fenced code blocks in <action>; the exact literals are named in the task steps and acceptance criteria.
- Keep the pigment conc law (0.4 + 0.6 * pr) untouched; keep the solidFilm / solidDig arms pressure-free (SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN with no pressure factor); ONLY the `: P.emboss * amount * RELIEF_GAIN * embossPress;` arm changes to reliefPress.
- The taper lives ONCE in toothGate.ts (TS twin; Engine is TS so no GLSL copy is needed); the probe imports it — never a private copy.
- The probe baseline MUST be captured on the clean HEAD tree BEFORE any edit (task 1 step 0).
- vitest always `vitest run` (never watch); never start the dev server; use pnpm. App vitest has 9 pre-existing unrelated failures (PhysicsPaintReferenceGhost.test.ts x8, projectIoFailureDialog.test.ts x1) — any NEW failure is a regression.
- UAT rows recorded PENDING; never mark DONE (no done before live UAT).
- Record the calibration consequences of the taper (no silent tuning): row 1 (p = 0.25 plateau) and row 3 (p = 0.25 accumulation) become zero-thickness because reliefTaper(0.25) = 0; rows 4/5/6 (p = 0.8/0.9) lay 0.64x / 0.8875x of the old thickness; row 2 (p = 1) and row 7 stay unchanged.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Pressure taper law end-to-end — reliefTaper twin, Engine reliefPress, gather burial ramp, pins, baseline capture</name>
  <files>packages/efx-watercolor/src/playground/toothGate.ts, packages/efx-watercolor/src/playground/toothGate.test.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/solidMotif.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts</files>
  <read_first>
    packages/efx-watercolor/src/playground/toothGate.ts (whole file, 167 lines: clamp01 25, smooth, glslSmoothstep 149, visRelief 155, visColorFn 160, paintedWeight 165)
    packages/efx-watercolor/src/playground/toothGate.test.ts (LevelExports + levelApi 27-44, tail 240-280)
    packages/efx-watercolor/src/playground/Engine.ts lines 375-383 (EMBOSS_PRESS_FLOOR), 55-66 (./toothGate imports), 4716-4736 (smoothRelief dig branch), 4786-4800 (normal branch)
    packages/efx-watercolor/src/playground/shaders.ts lines 1262-1282 (SOLID_HEIGHT), 3484-3496 (comment)
    packages/efx-watercolor/src/playground/relief.test.ts lines 25-32, 475-500, 800-820, 885-945, 1070-1078
    packages/efx-watercolor/src/playground/solidMotif.test.ts lines 20-30, 128-140
    packages/efx-watercolor/src/playground/solidMarker.test.ts lines 942-962, 1250-1266
  </read_first>
  <behavior>
    - toothGate.test.ts (RED first — add reliefTaper to LevelExports and the constants): RELIEF_TAPER_LOW === 0.28, RELIEF_TAPER_P_LO === 0.25, RELIEF_TAPER_P_HI === 0.60, RELIEF_TAPER_HIGH === 1 - RELIEF_TAPER_LOW (0.72); reliefTaper(0) / (0.05) / (0.1) / (0.2) / (0.25) === 0 exactly; reliefTaper(0.4) === 0.1102040816326531; reliefTaper(0.6) === 0.28 exactly; reliefTaper(0.8) === 0.6400000000000001; reliefTaper(0.9) === 0.8875000000000002; reliefTaper(1) === 1 exactly; reliefTaper(1.2) === 1 and reliefTaper(-0.5) === 0 (clamped); monotone non-decreasing over a 0..1 grid; reliefTaper(0.5) === 0.28 * smoothstep(0.25, 0.60, 0.5) (the second smoothstep term is 0 below 0.60)
    - Engine pins: ENGINE_SOURCE contains "import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefTaper } from './toothGate';", contains 'const reliefPress = reliefTaper(pr);' exactly twice (normal + dig), contains ': P.emboss * amount * RELIEF_GAIN * reliefPress;' twice, does NOT contain 'EMBOSS_PRESS_FLOOR' and does NOT contain 'embossPress'; the conc literals stay pinned verbatim — '(solidDig ? 1 : 0.4 + 0.6 * pr)' in the dig slice and '(solidFilm ? 1 : 0.4 + 0.6 * pr)' in the brush slice; both solid arms stay '? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN' pressure-free
    - relief.test.ts numeric mirror (887-944): replace the local EMBOSS_PRESS_FLOOR / embossPressAt twin with the shipped reliefTaper (import it from './toothGate'); digAmountAt(1, 0.2, 0.5) > 0 and digAmountAt(1, 0.2, 1) > digAmountAt(1, 0.2, 0.5) still hold (reliefTaper(0.5) = 0.22448979591836735, reliefTaper(1) = 1); the sign-symmetry assertion holds
    - shader pin: SOLID_HEIGHT contains 'float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;' and does not contain 'smoothstep(0.65, 0.95, uPressure)'; SHADERS_SOURCE does not contain 'EMBOSS_PRESS_FLOOR'
  </behavior>
  <action>
    Step 0 — capture the pre-change baseline BEFORE touching any source file (the tree is clean at HEAD 2f4db3d15): run `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` then `cp /tmp/medium-engine/tooth-burial.json /tmp/medium-engine/tooth-burial-sdc-baseline.json`. This baseline holds the pre-taper row 2 p = 1 stats that task 2 compares against. Do not edit anything before this copy exists.

    Step 1 — toothGate.ts (write the numeric pins in toothGate.test.ts FIRST and watch them fail with `pnpm --dir packages/efx-watercolor exec vitest run toothGate`): append after paintedWeight (file ends at line 167) the four constants RELIEF_TAPER_LOW = 0.28, RELIEF_TAPER_P_LO = 0.25, RELIEF_TAPER_P_HI = 0.60, RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW and `export function reliefTaper(p: number): number` returning RELIEF_TAPER_LOW * glslSmoothstep(RELIEF_TAPER_P_LO, RELIEF_TAPER_P_HI, clamp01(p)) + RELIEF_TAPER_HIGH * glslSmoothstep(RELIEF_TAPER_P_HI, 1, clamp01(p)). Use the existing private clamp01 and glslSmoothstep (no new helper, no import). Comment: the thickness pressure taper (quick 261222-sdc) — 0 below 0.25, 0.28 exactly at 0.60 (the T_bury anchor), 1 exactly at 1 (equal to the old full-press factor). Add the RED-first numeric pins from <behavior> to toothGate.test.ts.

    Step 2 — Engine.ts: add reliefTaper to the ./toothGate import on line 63 so it reads `import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefTaper } from './toothGate';` (the pin at relief.test.ts:1074 is updated to this exact literal in step 4). Delete the EMBOSS_PRESS_FLOOR constant and its doc comment (lines 379-380). At BOTH reliefAmount sites replace the embossPress line with `const reliefPress = reliefTaper(pr);` (normal branch ~4794; smoothRelief dig branch ~4729) and the fallback arm with `: P.emboss * amount * RELIEF_GAIN * reliefPress;` (was embossPress). Leave the conc lines untouched (4725, 4764), leave both solid arms untouched (`? SOLID_EMBOSS_REFERENCE * amount * RELIEF_GAIN` — solidFilm / solidDig stay pressure-free), touch nothing in the pigment deposit. Do NOT wrap reliefTaper(pr) in an extra clamp: the twin clamps its own input.

    Step 3 — shaders.ts: line 1276 change SOLID_HEIGHT `float buryFromPress = smoothstep(0.65, 0.95, uPressure) * interiorMask;` to `float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;` (the same 0.25 / 0.60 anchors as reliefTaper; bury = max(buryFromFilm, buryFromPress) and the single uBurialOn gate stay). Line 3491 comment: change "see EMBOSS_PRESS_FLOOR" to "see reliefTaper in toothGate.ts".

    Step 4 — update the pinned literals that encode the old text (never loosen a pin into a regex that no longer checks the law):
      - relief.test.ts 482: drop the EMBOSS_PRESS_FLOOR pin and pin the new literals — `expect(ENGINE_SOURCE).toContain('const reliefPress = reliefTaper(pr);')`, `expect(ENGINE_SOURCE).not.toContain('EMBOSS_PRESS_FLOOR')`, `expect(ENGINE_SOURCE).not.toContain('embossPress')`; 484: the embossPress literal becomes 'const reliefPress = reliefTaper(pr);'; 495: ': P.emboss * amount * RELIEF_GAIN * embossPress;' becomes ': P.emboss * amount * RELIEF_GAIN * reliefPress;'; update the comment at 478-481 and the header comment at line 29 (EMBOSS_PRESS_FLOOR -> reliefTaper).
      - relief.test.ts 811/814: same replacement inside the dig-branch slice; keep the conc pin at 808 verbatim.
      - relief.test.ts 887-944: the numeric mirror uses the shipped reliefTaper (add `import { reliefTaper } from './toothGate'` to the test imports) — reliefPressAt uses reliefTaper(pressure) and digAmountAt uses it; keep every assertion.
      - relief.test.ts 1074: import literal becomes "import { LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, reliefTaper } from './toothGate';".
      - solidMotif.test.ts 136: ': P.emboss * amount * RELIEF_GAIN * embossPress;' becomes ': P.emboss * amount * RELIEF_GAIN * reliefPress;' and the header comment at line 25.
      - solidMarker.test.ts 955 (SOLID_GATHER_HEIGHT doc snippet) and 1259 (token list): 'float buryFromPress = smoothstep(0.65, 0.95, uPressure) * interiorMask;' becomes 'float buryFromPress = smoothstep(0.25, 0.60, uPressure) * interiorMask;'. Add a pin that 'smoothstep(0.65, 0.95, uPressure)' no longer appears in shaders.ts.
  </action>
  <acceptance_criteria>
    - `grep -c 'export function reliefTaper' packages/efx-watercolor/src/playground/toothGate.ts` [HEAD=0 EXPECT==1]
    - `grep -cE 'RELIEF_TAPER_LOW[[:space:]]*=[[:space:]]*0\.28' packages/efx-watercolor/src/playground/toothGate.ts` [HEAD=0 EXPECT==1]; `grep -cE 'RELIEF_TAPER_P_LO[[:space:]]*=[[:space:]]*0\.25' packages/efx-watercolor/src/playground/toothGate.ts` [HEAD=0 EXPECT==1]; `grep -cE 'RELIEF_TAPER_P_HI[[:space:]]*=[[:space:]]*0\.60' packages/efx-watercolor/src/playground/toothGate.ts` [HEAD=0 EXPECT==1]
    - `grep -c 'reliefTaper(pr)' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=0 EXPECT==2]; `grep -F -c 'RELIEF_GAIN * reliefPress' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=0 EXPECT==2]; `grep -c 'EMBOSS_PRESS_FLOOR' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=3 EXPECT==0]; `grep -F -c '(solidFilm ? 1 : 0.4 + 0.6 * pr)' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=1 EXPECT==1 GUARD MUTATION: multiplying the solidFilm conc literal by reliefPress drops the count to 0]; `grep -F -c '(solidDig ? 1 : 0.4 + 0.6 * pr)' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=1 EXPECT==1 GUARD MUTATION: multiplying the solidDig conc literal by reliefPress drops the count to 0]
    - `grep -F -c 'smoothstep(0.25, 0.60, uPressure)' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT==1]; `grep -F -c 'smoothstep(0.65, 0.95, uPressure)' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=1 EXPECT==0]; `grep -c 'EMBOSS_PRESS_FLOOR' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=1 EXPECT==0]
    - `grep -F -c 'smoothstep(0.25, 0.60, uPressure)' packages/efx-watercolor/src/playground/solidMarker.test.ts` [HEAD=0 EXPECT==2]; `grep -F -c 'smoothstep(0.65, 0.95, uPressure)' packages/efx-watercolor/src/playground/solidMarker.test.ts` [HEAD=2 EXPECT==0]
    - `grep -c 'reliefTaper' packages/efx-watercolor/src/playground/relief.test.ts` [HEAD=0 EXPECT>=4]; `grep -c 'reliefPress' packages/efx-watercolor/src/playground/relief.test.ts` [HEAD=0 EXPECT>=3]; `grep -c 'reliefPress' packages/efx-watercolor/src/playground/solidMotif.test.ts` [HEAD=0 EXPECT>=1]; `grep -c 'reliefTaper' packages/efx-watercolor/src/playground/toothGate.test.ts` [HEAD=0 EXPECT>=2]
    - `pnpm --dir packages/efx-watercolor exec vitest run toothGate relief solidMotif solidMarker` passes
    - the baseline capture exists: `test -s /tmp/medium-engine/tooth-burial-sdc-baseline.json`
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run toothGate relief solidMotif solidMarker</automated>
  </verify>
  <fails_when>The pigment conc law or a solidFilm / solidDig arm is touched; the taper is duplicated in Engine.ts instead of imported from toothGate.ts; p = 1 does not reach exactly 1 (reliefTaper(1) !== 1 or the multiplication order changes); the baseline was not captured before the edits; a pin is loosened instead of updated; shaders, the gather ramp or a comment still mentions EMBOSS_PRESS_FLOOR or 0.65, 0.95.</fails_when>
  <done>toothGate.ts exports RELIEF_TAPER_* + reliefTaper (TS twin, verified numerics); Engine.ts uses `const reliefPress = reliefTaper(pr);` and `* reliefPress` at both reliefAmount sites with EMBOSS_PRESS_FLOOR deleted and the conc / solid arms untouched; shaders.ts SOLID_HEIGHT buryFromPress is smoothstep(0.25, 0.60, uPressure) * interiorMask; all pinned test literals updated and the RED-first toothGate pins pass; baseline JSON saved.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Probe row 9 pressure sweep + harness pins + skill docs (taper + UAT round 1) + gates + SUMMARY with UAT rows PENDING</name>
  <files>packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/harness.test.ts, .claude/skills/efx-paint-decal-relief/SKILL.md, .claude/skills/efx-paint-decal-relief/references/decal-relief.md, .claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-solid-bristle/references/surface-law.md, .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md, .claude/skills/efx-paint-solid-bristle/references/verification-gates.md, .claude/skills/efx-studio-paint/SKILL.md, .claude/skills/efx-paint-editor-composite/SKILL.md, .claude/skills/efx-paint-editor-composite/references/editor-composite.md, .planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md</files>
  <read_first>
    packages/efx-watercolor/probe/medium-engine/probe.ts lines 300-330 (toothGate imports), 10100-10145 (v3 constants + thresholds), 10300-10400 (ReadField / Stats interface), 10398-10510 (Stats body), 10995-11010 (TargetDigest), 12820-12845 (row 2 loop — the freshSheet/paint/stats pattern to reuse), 13600-13620 (row 7 end / row 8 start), 13826-13850 (toothBurialCapture + scene close)
    packages/efx-watercolor/probe/medium-engine/harness.test.ts lines 4155-4178 (tooth-burial v3 describe) and the file tail
    .claude/skills/efx-paint-decal-relief/SKILL.md lines 1-4, 140-205, 220-250
    .claude/skills/efx-paint-decal-relief/references/decal-relief.md lines 115-190, 210-250
    .claude/skills/efx-paint-emboss-light/SKILL.md lines 36-56, 184-192, 236-256
    .claude/skills/efx-paint-solid-bristle/SKILL.md lines 1-30; references/surface-law.md lines 80-118; references/seams-and-files.md line 7; references/verification-gates.md lines 100-125
    .claude/skills/efx-studio-paint/SKILL.md lines 1-6, 80-112
    .claude/skills/efx-paint-editor-composite/SKILL.md lines 40-60; references/editor-composite.md lines 55-75
  </read_first>
  <behavior>
    - probe.ts row 9 — thickness pressure taper (quick 261222-sdc): constants TOOTH_BURIAL_V3_TAPER_PRESSURES = [0.05, 0.1, 0.25, 0.4, 0.6, 0.8, 1.0], TOOTH_BURIAL_V3_TAPER_BRUSHES = ['bristle-acrylic', 'bristle-impasto-hard'], TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE = 0.2; TOOTH_BURIAL_V3_THRESHOLDS.row9 = { lowVis: 0.85, highVis: 0.05 }; the toothGate import adds reliefTaper, RELIEF_TAPER_LOW, RELIEF_TAPER_P_LO, RELIEF_TAPER_P_HI
    - row 9 per brush: for each pressure — freshSheet(); paint(toothBurialV3Entry(brushId, strokeSize, pressure)); const st = toothBurialV3Stats(toothBurialV3ReadField(engine, sheet), 'h', LINE_Y); bury = burialThickFor(brushId); visAtMeanT = visRelief(st.bodyMeanT, bury); the sample records { pressure, taper: reliefTaper(pressure), bodyMeanT, bodyMeanVisRelief, visAtMeanT, bodyMeanGPaper, digest: pressure === 1.0 ? toothBurialV3TargetDigest(engine, tb.relief.views[0]!, sheet, 1) : null }; gates: lowOk = every pressure <= 0.25 has visAtMeanT >= lowVis; highOk = every pressure >= 0.60 has visAtMeanT <= highVis; monotone = bodyMeanT non-decreasing (tolerance 1e-9) and visAtMeanT non-increasing over the sweep; stack: freshSheet(); paint p = 0.2 (mutationOffset 0) then paint p = 0.2 (mutationOffset 1), sample the same way, stackOk = visAtMeanT >= lowVis; brushPass = lowOk && highOk && monotone && stackOk; row9 = { thresholds, rows: [{ brush, samples, lowOk, highOk, monotone, stack: { bodyMeanT, visAtMeanT, stackOk }, pass }], pass }
    - row 9 placement: after row 7 (line 13608) and BEFORE the row 8 IIFE (line 13610), at the scene top level (6-space indent) because rows 1-7 and row 9 use the COLD paper pin while row 8 switches the engine to TONED paper + setPaperFondAligned; toothBurialCapture gains `row9,` (between row7 and row8) and `taper: { low: RELIEF_TAPER_LOW, pLo: RELIEF_TAPER_P_LO, pHi: RELIEF_TAPER_P_HI }` in its constants block
    - harness.test.ts: pins the constants, the thresholds row9 { lowVis: 0.85, highVis: 0.05 }, 'TOOTH_BURIAL_V3_TAPER_PRESSURES', 'TOOTH_BURIAL_V3_TAPER_BRUSHES', 'reliefTaper' in the probe toothGate import block and 'row9' in the capture object
  </behavior>
  <action>
    1. probe.ts: add reliefTaper, RELIEF_TAPER_LOW, RELIEF_TAPER_P_LO, RELIEF_TAPER_P_HI to the toothGate import block (310-324). Add the three TOOTH_BURIAL_V3_TAPER_* constants beside TOOTH_BURIAL_V3_VARIABLE_PRESSURES (10122) and `row9: { lowVis: 0.85, highVis: 0.05 }` to TOOTH_BURIAL_V3_THRESHOLDS (10130-10137). Insert the row 9 IIFE (per <behavior>) between row 7 (line 13608) and the Row 8 comment (line 13610) — COLD paper, no setPaper call; use the existing helpers only (freshSheet, paint, toothBurialV3Entry, toothBurialV3ReadField, toothBurialV3Stats, toothBurialV3TargetDigest, burialThickFor, visRelief, reliefTaper). Add `row9,` to toothBurialCapture (between row7 and row8 at 13847-13848) and the taper constants to its constants block. Do not change row 8 and do not touch run.mjs / compare.mjs (row 9 rides the existing tooth-burial scenario).
    2. harness.test.ts: add the row 9 pins from <behavior> (keep the existing tooth-burial describe intact).
    3. Run the probe on the changed tree: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (writes /tmp/medium-engine/tooth-burial.json) and confirm row9 is in the output. Compare against the pre-change baseline /tmp/medium-engine/tooth-burial-sdc-baseline.json with a node one-liner: (a) the FULL row2.rows of the new capture strictly equals the baseline row2.rows (all 8 Medium brushes at p = 1 — reliefTaper(1) === 1 must be byte-for-byte the old deposit); (b) for each row9 brush the p = 1 sample bodyMeanT strictly equals the baseline row2 row bodyMeanT for that brush; (c) record row9's p = 1 digest. Then run the standing identity gate: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` followed by `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` — must exit 0 (PASS).
    4. Record (never tune) the taper's calibration consequences in the SUMMARY: rows 1 (p = 0.25 plateau) and 3 (p = 0.25 accumulation) become zero-thickness because reliefTaper(0.25) = 0 (row 3's strictly-increasing gate is expected to fail — the taper's law, do not adjust thresholds); rows 4/5/6 (p = 0.8/0.9) lay 0.64x / 0.8875x of the old thickness; row 2 (p = 1) and row 7 unchanged. For row 9: the arithmetic prediction is that the p = 0.60 sample lands near visRelief 0.40 (acrylic) / 0.24 (impasto-hard) because conc still scales by 0.4 + 0.6p (0.28 * 0.76 = 0.2128x the p = 1 thickness), while p = 0.8 and 1.0 read 0 — if highVis misses only at p = 0.60, record the measured numbers under Open calibration and NEVER change RELIEF_TAPER_* or the row thresholds.
    5. Update the skill docs (keyword-rich standards, not incident reports):
       - .claude/skills/efx-paint-decal-relief/SKILL.md: line 171 buryFromPress quote -> smoothstep(0.25, 0.60, uPressure) · interiorMask; add the thickness pressure taper paragraph (reliefTaper(p) = 0.28*smoothstep(0.25, 0.60, p) + 0.72*smoothstep(0.60, 1.0, p), RELIEF_TAPER_LOW 0.28 / RELIEF_TAPER_P_LO 0.25 / RELIEF_TAPER_P_HI 0.60 / RELIEF_TAPER_HIGH = 1 - RELIEF_TAPER_LOW, 0 below 0.25, 0.28 at 0.60, 1 at 1; Engine `reliefPress = reliefTaper(pr)` replaces EMBOSS_PRESS_FLOOR + embossPress in the normal and smoothRelief dig branches, conc law untouched, solid arms pressure-free; probe row 9 sweep) AND the UAT round-1 display law paragraph: the Studio screen composites the DOM fond x tracks group with CSS mix-blend-mode: multiply; the live (mode 4) and capture (mode 2) display surface modes return BEFORE the Law 1 paper section; uPaperFond (surface-only uniform) + fondComp (modes 4/2 when uPaperFond > 0.5: lit = min(targetSrgb / max(fondSrgb, 1e-4), 1)) pre-compensate the surface against the aligned DOM fond; neutralGate `&& uPaperFond < 0.5`; paperFondAligned / setPaperFondAligned / getPaperFondAligned on the Engine + the engineAdapter `paperFondAligned` option (never on an injected engine); DOM fond, onion and flatten on the document paper seed; probe row 8 corrScreenPaperLuma. Add the keywords to description line 3 (reliefTaper, RELIEF_TAPER_LOW, uPaperFond, fondComp, paperFondAligned, corrScreenPaperLuma, row 9).
       - .claude/skills/efx-paint-decal-relief/references/decal-relief.md: lines 140-141 buryFromPress -> 0.25, 0.60; add the taper law + row 9 to the relief grain leveling section; extend the probe-gate paragraph (180-186) to rows 1-9 with row 8 (UAT round-1 corrScreenPaperLuma diagnostics) and row 9 (pressure sweep); update the file table row (226) and the gate line (244) with reliefTaper / RELIEF_TAPER_* / reliefPress / uPaperFond / fondComp / paperFondAligned / row 8 / row 9.
       - .claude/skills/efx-paint-emboss-light/SKILL.md: lines 43-54 (deposit burial buryFromPress 0.25-0.60 + the taper + the UAT round-1 uPaperFond law), table row 188, verification bullets 239-251.
       - .claude/skills/efx-paint-solid-bristle/SKILL.md (description keywords) + references/surface-law.md (93-115: buryFromPress, taper, round-1 uPaperFond law, row 9), references/seams-and-files.md line 7, references/verification-gates.md lines 108-120.
       - .claude/skills/efx-studio-paint/SKILL.md: lines 84-97 (taper + UAT round-1 law + rows 8/9), table row 110, description keywords.
       - .claude/skills/efx-paint-editor-composite/SKILL.md (48-55) and references/editor-composite.md (64-70): add the round-1 pre-compensation note (uPaperFond / paperFondAligned — the surface display pre-compensates against the aligned DOM multiply fond; DOM fond, onion and flatten on the document paper seed).
    6. Run the gates and record the outputs in the SUMMARY: `pnpm --dir packages/efx-watercolor run build`; `pnpm --dir packages/efx-watercolor run check`; `pnpm --dir packages/efx-watercolor exec vitest run`; `pnpm --dir app exec tsc --noEmit`; `pnpm --dir app exec vitest run` (the 9 pre-existing unrelated failures: PhysicsPaintReferenceGhost.test.ts x8, projectIoFailureDialog.test.ts x1 — any NEW failure is a regression).
    7. Write .planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md: what changed (files + pinned literals), the full row 9 sweep table (pressure, taper, bodyMeanT, visAtMeanT, pass per brush), the baseline comparison result (row 2 p = 1 equality, row 9 p = 1 digest), the row 1/3/4/5/6 consequence table before -> after, the Open calibration note for p = 0.60 if the highVis bound misses, the probe commands + neutral-identity PASS, the gate results, and the 4 live UAT rows ALL marked PENDING with their surfaces: (1) light stroke (p <= 0.25) -> paper grain visible; (2) pressure ramp 25-60 % -> thickness appears progressively, masking the grain; (3) p > 60 % -> grain gone; (4) two stacked light strokes (p ~ 0.2) -> grain still visible. Never mark a UAT row DONE.
  </action>
  <acceptance_criteria>
    - `grep -c 'TOOTH_BURIAL_V3_TAPER_PRESSURES' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=0 EXPECT>=2]; `grep -c 'TOOTH_BURIAL_V3_TAPER_BRUSHES' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=0 EXPECT>=2]; `grep -c 'TOOTH_BURIAL_V3_TAPER_STACK_PRESSURE' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=0 EXPECT>=2]; `grep -c 'reliefTaper' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=0 EXPECT>=2]; `grep -c 'row9' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=0 EXPECT>=3]
    - `grep -c 'reliefTaper' packages/efx-watercolor/probe/medium-engine/harness.test.ts` [HEAD=0 EXPECT>=1]; `grep -c 'TOOTH_BURIAL_V3_TAPER_PRESSURES' packages/efx-watercolor/probe/medium-engine/harness.test.ts` [HEAD=0 EXPECT>=1]
    - the new capture /tmp/medium-engine/tooth-burial.json carries row9 with 2 brushes x 7 pressures + the stack sample; row 2 rows strictly equal the saved baseline /tmp/medium-engine/tooth-burial-sdc-baseline.json; row 9 p = 1 bodyMeanT equals the baseline row 2 bodyMeanT
    - `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` exits 0 (PASS) after re-running `run.mjs --gate neutral-identity`
    - the lowVis / monotone / stack gates hold; the highVis gate is recorded per pressure (p = 0.8 / 1.0 <= 0.05; if p = 0.60 misses, it is recorded under Open calibration — the constants and thresholds are unchanged)
    - skill docs carry the taper and the round-1 UAT law: `grep -c 'reliefTaper' .claude/skills/efx-paint-decal-relief/SKILL.md` [HEAD=0 EXPECT>=1]; `grep -c 'uPaperFond' .claude/skills/efx-paint-decal-relief/SKILL.md` [HEAD=0 EXPECT>=1]; `grep -c '0.25, 0.60' .claude/skills/efx-paint-decal-relief/SKILL.md` [HEAD=0 EXPECT>=1]; `grep -rc 'uPaperFond\|paperFondAligned' .claude/skills/efx-paint-solid-bristle/ .claude/skills/efx-paint-emboss-light/SKILL.md .claude/skills/efx-studio-paint/SKILL.md` each >= 1
    - `pnpm --dir packages/efx-watercolor run build` and `run check` exit 0; `pnpm --dir packages/efx-watercolor exec vitest run` exits 0; `pnpm --dir app exec tsc --noEmit` exits 0; `pnpm --dir app exec vitest run` has no NEW failure
    - `grep -c 'PENDING' .planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md` [HEAD=error:2 EXPECT>=4] and no UAT row is marked DONE
  </acceptance_criteria>
  <verify>
    <automated>node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run</automated>
  </verify>
  <fails_when>p = 1 is not byte-identical to the baseline (the taper broke the full-press identity); the row 9 sweep is computed after row 8 switched the paper to TONED; a probe helper is duplicated instead of importing reliefTaper / visRelief / burialThickFor from toothGate.ts; the executor tunes RELIEF_TAPER_* or the row 9 thresholds to make the gate pass; a UAT row is marked DONE; neutral-identity compare fails; a new app vitest failure appears.</fails_when>
  <done>probe row 9 registered (constants, thresholds, sweep, stack sample, p = 1 digest) before row 8 on COLD paper and carried in toothBurialCapture; harness pins added; probe run recorded with row 2 p = 1 strictly equal to the baseline; neutral-identity PASS; skill docs carry the taper constants and the UAT round-1 display law; package build/check/vitest + app tsc/vitest recorded; SUMMARY written with the sweep table, consequences and the 4 UAT rows PENDING.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| TS pressure factor -> GPU thickness deposit | reliefPress is the single pressure authority; a second pressure copy or an altered conc law silently changes every Medium stroke |
| gather height field -> SOLID_HEIGHT burial ramp | buryFromPress and the deposit taper must share the 0.25 / 0.60 anchors, inside the existing uBurialOn gate |
| probe baseline -> post-change capture | the p = 1 byte-equality proof depends on a pre-edit baseline captured on the clean tree |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261222-sdc-01 | Tampering | Engine.ts reliefAmount (normal + smoothRelief dig) | high | mitigate | replace only the embossPress factor with reliefTaper(pr); conc law and solidFilm / solidDig arms pinned unchanged; tests assert the exact literals |
| T-261222-sdc-02 | Tampering | shaders.ts SOLID_HEIGHT buryFromPress | medium | mitigate | update the ramp inside the single uBurialOn gate + the solidMarker.test.ts literal pins; neutral / extended gathers never declare the block |
| T-261222-sdc-03 | Repudiation | p = 1 thickness baseline proof | medium | mitigate | capture /tmp/medium-engine/tooth-burial-sdc-baseline.json before any edit; strict row 2 p = 1 equality + row 9 p = 1 digest |
| T-261222-sdc-SC | Tampering | npm/pnpm installs | high | mitigate | no new dependency and no package-manager install task in this quick (reserved) |
</threat_model>

<verification>
- Package: `pnpm --dir packages/efx-watercolor run build`, `pnpm --dir packages/efx-watercolor run check`, `pnpm --dir packages/efx-watercolor exec vitest run` (never watch) — all green.
- App: `pnpm --dir app exec tsc --noEmit` green; `pnpm --dir app exec vitest run` with only the 9 pre-existing unrelated failures (PhysicsPaintReferenceGhost.test.ts x8, projectIoFailureDialog.test.ts x1).
- Probe: tooth-burial rows 2/7 unchanged vs baseline, row 9 sweep recorded; neutral-identity compare PASS; row 1/3 zero-thickness and row 4/5/6 reductions recorded as consequences.
- Source pins: `grep -c` gates in each task's acceptance criteria; no positive gate added with its HEAD baseline unmeasured; negative checks are vitest `not.toContain` assertions where the token lives in comments.
- No preset change, no UI copy change, no new canonical key, no package install.
</verification>

<success_criteria>
- Both tasks' <done> criteria met; every must_haves truth holds in the final tree.
- reliefTaper is the single pressure authority (toothGate.ts) and Engine.ts uses it at both reliefAmount sites; conc law and solid arms untouched; p = 1 byte-identical to the baseline.
- buryFromPress uses smoothstep(0.25, 0.60, uPressure) under the same uBurialOn gate.
- Probe row 9 registered and run; skill docs carry the taper constants and the UAT round-1 display law; gates green; SUMMARY written with the 4 live UAT rows PENDING.
</success_criteria>

<output>
Create `.planning/quick/261222-sdc-medium-thickness-pressure-taper-quick-26/261222-sdc-SUMMARY.md` when done
</output>
