---
phase: 261221-vac
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - packages/efx-watercolor/src/playground/toothGate.ts
  - packages/efx-watercolor/src/playground/toothGate.test.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/brushes.ts
  - packages/efx-watercolor/src/playground/relief.test.ts
  - packages/efx-watercolor/src/playground/solidMarker.test.ts
  - packages/efx-watercolor/src/playground/solidTuning.test.ts
  - packages/efx-watercolor/src/playground/scattering.test.ts
  - packages/efx-watercolor/src/playground/underlayPickup.test.ts
  - packages/efx-watercolor/src/playground/brushes.test.ts
  - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
  - app/src/components/physic-paint/view/brushGroupMedium.test.ts
  - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  - packages/efx-watercolor/probe/medium-engine/probe.ts
  - packages/efx-watercolor/probe/medium-engine/run.mjs
  - packages/efx-watercolor/probe/medium-engine/compare.mjs
  - packages/efx-watercolor/probe/medium-engine/harness.test.ts
  - .claude/skills/efx-studio-paint/SKILL.md
  - .claude/skills/efx-paint-decal-relief/SKILL.md
  - .claude/skills/efx-paint-decal-relief/references/decal-relief.md
  - .claude/skills/efx-paint-emboss-light/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/SKILL.md
  - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
  - .claude/skills/efx-paint-solid-bristle/references/solid-tuning.md
  - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
  - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md
  - .claude/skills/efx-paint-solid-bristle/references/shared-engine.md
  - .planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md
autonomous: true
requirements: [vac-01, vac-02, vac-03, vac-04]
estimate:
  tokens: 60000
  raw_tokens: 120000
  tasks: 3
  confidence: high
must_haves:
  truths:
    - "Law 1: the surface gather deposits thickness with a paper-free height (SOLID_HEIGHT is the constant 0.5) and carries no paper sampler or tooth band uniforms; the neutral and extended gathers stay byte-identical; the thickness field no longer correlates with the paper layout"
    - "Law 2: every paper read in the display is gated by toothVisibility of the paint's own thickness — reliefTooth, solidSurf's paper term, paperColourVis's colour multiply, the display granulation and the study paper tint — while paperColour stays a vis-1.0 delegate so the paper swatch/sheet stay byte-identical"
    - "Law 2 calibration: toothVisibility takes a per-response film reference (MEDIUM_FILM_REFERENCE over the eight Medium surface responses, calibrated from a full-pressure p = 1.0 stroke, filmReferenceFor) with TOOTH_BURIAL_FRACTION 0.5 and the UNSQUARED gate: full tooth at film 0, exactly 0 at film >= 0.5; responses without an entry (watercolor, Pen 1B, unknown ids) keep the raw 0.008 gate; Engine.setBrush stores filmReferenceFor(b.id) and drawDisplay binds it as uToothFilmRef"
    - "Law 3: solidSurf's paper term is a relative modulation of the paint relief (amp * h * uSolidReliefUnits * (1 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5))); the measured paper-emboss gradient is <= the paint-relief gradient at film >= 0.25 on a painted stroke and bare paper keeps its full tooth"
    - "Law 4: the light-touch Replace drive is gone (Medium presets reliefReplace: 0, no pressure/speed drive in the engine); const replace = P.reliefReplace; the canonical key, the Render-tab Replace row, the record key and the owk erode/layer law stay; neutral identity (reliefReplace 0) is byte-identical and light strokes accumulate additively"
    - "Probe: the tooth-burial scene (default brush bristle-acrylic, 1024 sheet) reports the full-pressure film distribution with the calibration reference, the paper-free deposit proof (|paperCorr| <= 0.1), the emboss dominance row, the emboss/colour seed-toggle rows, the light p = 0.25 single-stroke tooth > 0, the 1/2/4/8 light-pressure accumulation rows (thickness rises, toothVisibility -> 0), and the legacy raw-gate fallback rows"
    - "Docs + gates: the four skill families carry the v2 law; package + app vitest run, package check, app tsc --noEmit, the probe runs and the neutral-identity compare all pass; the SUMMARY records the measured MEDIUM_FILM_REFERENCE table, the probe rows and the 11 live UAT rows from the spec marked PENDING"
  artifacts:
    - "packages/efx-watercolor/src/playground/toothGate.ts exports TOOTH_BURIAL_FRACTION, MEDIUM_FILM_REFERENCE, filmReferenceFor, toothVisibility(thickness, filmRef)"
    - "packages/efx-watercolor/src/playground/shaders.ts: paper-free SOLID_HEIGHT, uToothFilmRef branch in TOOTH_GATE_GLSL, paperColourVis, granGate, gated study tint, relative solidSurf"
    - "packages/efx-watercolor/src/playground/Engine.ts: toothFilmRef field + setBrush store + drawDisplay bind; gather paper/tooth-band binds and imports removed; Replace drive removed"
    - "packages/efx-watercolor/probe/medium-engine/probe.ts + run.mjs + compare.mjs + harness.test.ts: tooth-burial v2 scene registered and pinned"
    - ".planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md with the measured table and the 11 UAT rows"
  key_links:
    - from: packages/efx-watercolor/src/playground/toothGate.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "TOOTH_GATE_GLSL interpolates TOOTH_BURIAL_FRACTION and branches on uniform float uToothFilmRef before the unchanged legacy raw return"
    - from: packages/efx-watercolor/src/playground/Engine.ts
      to: packages/efx-watercolor/src/playground/shaders.ts
      via: "setBrush stores filmReferenceFor(b.id); drawDisplay binds uToothFilmRef so the display shader gates every paper read"
    - from: packages/efx-watercolor/probe/medium-engine/probe.ts
      to: packages/efx-watercolor/src/playground/toothGate.ts
      via: "the tooth-burial scene calibrates MEDIUM_FILM_REFERENCE from surfacePrecisionReport.medianFilm and evaluates the shipped toothVisibility law"
---

<objective>
Implement SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md (quick 261221-vac, paper tooth v2) exactly, replacing the failed and reverted quick 261221-om0 (artist verdict « C'est une catastrophe »: grain too strong on light paint, the thickest paint still shows the paper grain, the light-touch Replace no longer suits them).

The law (SPEC laws 1-4):
1. Paper-free thickness — the surface gather's deposit drops its paper operand (SOLID_HEIGHT becomes the constant 0.5; drop the paper sampler and the two solid tooth band uniforms from SOLID_GATHER_UNIFORMS and their binds in Engine.bindGather). The deposited thickness is the paint's own tip/footprint shape, never paper-shaped.
2. The paper tooth is display-only, gated by the paint's own thickness — reliefTooth (already gated), solidSurf's paper term (weight: law 3), the paperColourVis colour multiply, the display granulation, the study paper tint. Calibration: film = thickness / MEDIUM_FILM_REFERENCE[responseId], toothVisibility = toothGate(clamp01(film / TOOTH_BURIAL_FRACTION)), TOOTH_BURIAL_FRACTION = 0.5 — full tooth at film 0, exactly 0 at film >= 0.5; a response without an entry keeps the raw 0.008 gate.
3. The paint's own relief dominates the paper emboss — the study surface's paper term becomes a relative modulation (or an absolute cut); the planner picks ONE (see decisions).
4. Pressure -> thickness; the light-touch Replace (quick 261221-fte) is retired — Medium presets reliefReplace 0, the pressure/speed drive removed, const replace = P.reliefReplace (the owk law); the canonical key, the Render-tab Replace row and the record key stay manual-only, default 0 = inert.

Purpose: the thickness field carries only the paint's own shape; the paper grain is a display-only modulation that fades continuously to exact 0 at half the response's full-pressure film; the paint's relief always out-reads the paper emboss; light strokes accumulate instead of planing.

Requirement map:
- vac-01 (laws 1-2): Task 1 — toothGate.ts, TOOTH_GATE_GLSL, SOLID_HEIGHT, gather uniform drops, paperColourVis, granulation/study-tint gates, Engine wire; Task 2 calibrates the table.
- vac-02 (law 3): Task 1 — relative solidSurf; Task 2 dominance row.
- vac-03 (law 4 + probe): Task 2 — Replace retirement, tooth-burial v2 scene, calibration, paperFree/dominance/accumulation/light rows, neutral identity.
- vac-04 (docs + gates + SUMMARY): Task 3.

Planning decisions (locked for the executor):
- Law 3 option: RELATIVE modulation with the existing uSolidPaperDepth weight (0.4 default), keeping the existing `float h = thickness * uSolidFilmScale;`: the paper term is a bounded ±uSolidPaperDepth/2 modulation of the paint relief and vanishes at thickness 0 and at tooth 0.5 — it can never out-shout the paint relief at any thickness, adds no uniform/constant, and keeps the solidTuning/solidMarker `float h` pins. The probe dominance row + live UAT judge the look. Documented fallback lever if the dominance row fails at 0.4: an exported SOLID_PAPER_RELIEF_WEIGHT (<= 0.25) const installed as (uSolidPaperDepth * ${glslFloat(SOLID_PAPER_RELIEF_WEIGHT)}) — see Task 1 step 7.
- Calibration rule: MEDIUM_FILM_REFERENCE[id] = Number((2 * medianFilm).toPrecision(4)), where medianFilm = surfacePrecisionReport(engine, sheet).medianFilm of ONE full-pressure (p = 1.0) single stroke on a fresh sheet (canonical Medium preset landing bag, reliefReplace 0) after law 1. Grain = 0 at film >= 0.5, so the full-pressure median is buried (toothAtMedian <= 1e-4) and p90/p99 are exactly 0; a light p = 0.25 single stroke keeps tooth > 0. Seed the table at 0.01 in Task 1 so the code type-checks; Task 2 replaces all eight with the measured values.
- The gate is UNSQUARED: toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)) — do NOT copy om0's squared gate from b9db4b8cc (film 0.25 -> tooth exactly 0.5, not 0.25).
- Default probe brush is bristle-acrylic (pressure-driven). bristle-solid and bristle-solid-paint are pressure-invariant by shipped law (conc gated to 1, SOLID_EMBOSS_REFERENCE emboss) — they are still calibrated, but the light-stroke/accumulation rows run on bristle-acrylic.
- Do NOT resurrect om0's reverted mechanisms: no uReliefSnap uniform, no gather-side TOOTH_GATE_GLSL interpolation or uToothFilmRef bind in bindGather, no beginBristles blit, no straightLine default change. Law 1 removes the paper operand from the deposit outright.
- The display granulation line (3889) runs BEFORE ${layerMix} (3896), so its gate operand is a TS helper granGate (layer variant: max of the two relief channels; non-layer: texture(uRelief, uv).x). The filmPresence granulation at line 435 (advectInkFS, not display) stays byte-identical.
- om0's tooth-burial probe scene + helpers are recoverable from git at commit b9db4b8cc; rebuild from that text and apply the v2 changes in Task 2.
- Anchors verified 2026-12-21 at HEAD feafa2335 (= revert d74ef96fb + the om0 SUMMARY commit).

Output: the v2 law in toothGate.ts / shaders.ts / Engine.ts / brushes.ts + pin updates, the rebuilt + calibrated tooth-burial probe scene, updated skill docs, and the SUMMARY with the measured table and UAT rows.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@/Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md
@/Users/lmarques/Dev/efx-motion-editor/.planning/quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/261221-om0-SUMMARY.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-studio-paint/SKILL.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-decal-relief/SKILL.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-emboss-light/SKILL.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/skills/efx-paint-solid-bristle/SKILL.md
@/Users/lmarques/Dev/efx-motion-editor/packages/efx-watercolor/src/playground/toothGate.ts
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The v2 law end-to-end — paper-free deposit, unsquared normalized film gate, gated paper reads, relative solidSurf, Engine wire</name>
  <files>packages/efx-watercolor/src/playground/toothGate.ts, packages/efx-watercolor/src/playground/toothGate.test.ts, packages/efx-watercolor/src/playground/shaders.ts, packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/solidMarker.test.ts, packages/efx-watercolor/src/playground/solidTuning.test.ts, packages/efx-watercolor/src/playground/scattering.test.ts, packages/efx-watercolor/src/playground/underlayPickup.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md (the contract)
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/261221-om0-SUMMARY.md (measured record + failure analysis)
    - packages/efx-watercolor/src/playground/toothGate.ts lines 1-59; toothGate.test.ts lines 1-108
    - packages/efx-watercolor/src/playground/shaders.ts lines 13-16, 112-137, 430-440, 1205-1252, 3238-3252, 3478-3492, 3540-3556, 3734-3750, 3884-3900, 3998-4020
    - packages/efx-watercolor/src/playground/Engine.ts lines 36-42, 56-62, 658-664, 3036-3050, 5742-5762, 6595-6610
    - packages/efx-watercolor/src/playground/relief.test.ts lines 398-432; solidMarker.test.ts lines 258-318, 376-390, 428-440, 920-995, 1088-1160; solidTuning.test.ts lines 455-475, 525-545; scattering.test.ts lines 275-300; underlayPickup.test.ts lines 580-600
    - git show b9db4b8cc:packages/efx-watercolor/src/playground/toothGate.ts (om0 shape only — its squared gate is NOT the law and its table is the old uncalibrated one)
  </read_first>
  <behavior>
    - toothGate.test.ts new describe 'normalized medium film burial (261221-vac)': TOOTH_BURIAL_FRACTION === 0.5; fixture ref 0.0095: toothVisibility(0, ref) === 1, toothVisibility(ref * 0.125, ref) === 0.84375 (exact), toothVisibility(ref * 0.25, ref) === 0.5 exactly (unsquared proof), toothVisibility(ref * 0.375, ref) toBeCloseTo(0.15625), toothVisibility(ref * 0.5, ref) === 0, toothVisibility(ref, ref) === 0, toothVisibility(2 * ref, ref) === 0, toothVisibility(-1, ref) === 1; legacy fallback with omitted ref / 0 / NaN / negative reproduces the raw gate (0.004 -> 0.5, 0.008 -> 0); non-finite thickness with a ref -> 0; MEDIUM_FILM_REFERENCE has exactly the eight surface response ids, each finite > 0; filmReferenceFor returns the table value for a known id and 0 for 'round', 'pen', 'wc/round-small', '', 'bristle-unknown', 'toString'; do not pin concrete table values (calibrated in Task 2, evidenced in the probe JSON + SUMMARY)
    - relief.test.ts gate-body test: contains the fraction const interpolation, the uniform declaration and the filmRef branch line verbatim; keeps the legacy return line verbatim
    - relief.test.ts display-variants test: new solidSurf literal present; paperColourVis definition + delegate present; display paper line gated (non-layer exact literal, layer via reliefAt); display granulation gated (non-layer exact literal, layer max proxy); study tint gated; swatch/sheet keep the ungated paperColour call
    - Engine source pins: filmReferenceFor import, private toothFilmRef field, setBrush store, drawDisplay bind present; the gather paper sampler bind and the two tooth band binds/imports absent; the unit-12 base bind stays
    - existing raw toothGate tests stay green unmodified
  </behavior>
  <action>
1. RED — write the failing expectations first: the new toothGate.test.ts describe, the TOOTH_GATE_GLSL gate-body pins in relief.test.ts, the display pins (paper line, granulation gate, study tint, paperColourVis), the relative solidSurf literal, and the Engine pins. Run the package vitest on the listed files and confirm the new assertions fail against the current gs6-revert tree.
2. toothGate.ts — add exported TOOTH_BURIAL_FRACTION = 0.5. Add MEDIUM_FILM_REFERENCE: Readonly<Record<string, number>> = Object.freeze({ ... }) with exactly the eight Medium surface response ids from bristles.ts SURFACE_BRISTLE_RESPONSE_IDS (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint), each seeded 0.01 with a comment that Task 2 calibrates them on a full-pressure stroke. Do not import bristles.ts — toothGate.ts stays import-free. Add filmReferenceFor(responseId: string): number returning the table value when typeof is 'number' && Number.isFinite && value > 0, else 0 (safe lookup so 'toString'/'constructor' miss). Extend toothVisibility(thickness: number, filmRef = 0): keep the non-finite-thickness fail-closed return 0 first; then if Number.isFinite(filmRef) && filmRef > 0 return toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)) (UNSQUARED — the om0 gate was squared and rejected); otherwise the existing raw return (thickness / TOOTH_BURIAL_THICKNESS) unchanged.
3. shaders.ts TOOTH_GATE_GLSL — import TOOTH_BURIAL_FRACTION beside TOOTH_BURIAL_THICKNESS at line 16. Inside the snippet add: the fraction const interpolated via glslFloat (the same pattern as the two existing const lines), the declaration 'uniform float uToothFilmRef;' with a short comment (the response's full-pressure raw film thickness; 0 = legacy raw gate), and inside toothVisibility, BEFORE the legacy return, the branch '  if (uToothFilmRef > 0.0) return toothGate(clamp(thickness / uToothFilmRef / TOOTH_BURIAL_FRACTION, 0.0, 1.0));'. The legacy return line stays byte-identical. Leave reliefTooth and DECAL_RELIEF_TOOTH_WEIGHT 0.25 untouched.
4. Law 1 — set SOLID_HEIGHT to '  float height = 0.5;' and update the Q2 comment above it (paper-free deposit: the coverage threshold is the uniform band centre; the deposited thickness is the paint's own tip/footprint shape; the feather arm's featherShift stays). Remove the three declarations from SOLID_GATHER_UNIFORMS (the paper sampler and the two tooth band uniforms, lines 1225-1227) and leave every tip uniform intact. The featherBody replace, the neutral gather and the extended gather stay unchanged.
5. PAPER_COLOUR — add 'vec3 paperColourVis(vec4 paper, vec3 base, float vis){' as the body with 'float tex = uTexture * vis;' (tex replaces uTexture in both the relief/mottle term and the fleck term), and reduce paperColour to 'vec3 paperColour(vec4 paper, vec3 base){ return paperColourVis(paper, base, 1.0); }' so the swatch and the sheet stay byte-identical.
6. Law 2 display gates — add a TS helper granGate right after reliefAt (line 3486): layer ? 'max(texture(uRelief, uv).x, texture(uLayerRelief, uv).x)' : 'texture(uRelief, uv).x'. Gate the DISPLAY granulation line at 3889 with '* toothVisibility(${granGate})'. Do NOT touch the granulation line at 435 (filmPresence, advectInkFS — not display). In the study paper tint (paperTint, line 3747) multiply the solidTooth term: (0.976 + 0.035 * solidTooth(uv) * toothVisibility(${reliefAt('uv')})). Change the display paper line at 4002 to paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(${reliefAt('uv')})); the paperTint block expands at 4003, after layerMix — reliefAt is in scope; granGate expands before layerMix by construction.
7. Law 3 — rewrite solidSurf's return to the relative modulation, keeping the existing 'float h = thickness * uSolidFilmScale;' line: return amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5));. If the Task 2 dominance row fails at the 0.4 default, the fallback lever is an exported SOLID_PAPER_RELIEF_WEIGHT (<= 0.25) const installed as (uSolidPaperDepth * ${glslFloat(SOLID_PAPER_RELIEF_WEIGHT)}) plus probe import + pin updates — do not add it pre-emptively.
8. Engine.ts — remove the two solid-tooth band constant imports from the bristles import block (lines 38-39; shaders.ts keeps its own import for solidTooth) and add 'import { filmReferenceFor } from './toothGate';' beside the params import (line 59). Add 'private toothFilmRef = 0;' beside the brush field (line 660). In setBrush (line 3039) after 'this.brush = b;' add 'this.toothFilmRef = filmReferenceFor(b.id);'. In drawDisplay after the uFlat bind (line 6602) add 'gl.uniform1f(p.u.uToothFilmRef, this.toothFilmRef);'. In bindGather remove the Q2 comment block and the three bind lines (the unit-11 paper sampler bind at 5749 and the two tooth band uniform binds at 5755-5756); keep the unit-12 base bind and every tip bind. Do not add any om0-era mechanism (no uReliefSnap, no gather-side gate interpolation, no beginBristles blit).
9. Update the existing pins in the same change: relief.test.ts (gate-body contains; display-variants solidSurf literal; add the paperColourVis, display paper line, granulation and study tint pins per acceptance criteria); solidMarker.test.ts (token list at 262-312, the surface assertions at 376-390 and 428-440, the SOLID_GATHER_HEIGHT const at 926-927, the one-height-match count at 985 to 0, the rimClean line at 989 to expectNotContains, the three surface uniform assertions at 991-993 to expectNotContains); solidTuning.test.ts (line 540 solidSurf literal); scattering.test.ts (line 290 display paper literal); underlayPickup.test.ts (line 594 paper bind to expectNotContains, keep the unit-12 expectContains). Do not touch unrelated test expectations.
10. Run the source count guards and the verification command listed in the acceptance criteria.
  </action>
  <acceptance_criteria>
    - toothGate.ts exports TOOTH_BURIAL_FRACTION = 0.5; MEDIUM_FILM_REFERENCE (Object.freeze over the eight surface ids, seeded 0.01 with a calibration-pending comment); filmReferenceFor(responseId) (finite > 0 -> value, else 0); toothVisibility(thickness, filmRef = 0): non-finite thickness -> 0, else finite filmRef > 0 -> toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION)) (UNSQUARED), else the unchanged raw return
    - shaders.ts line 16 imports TOOTH_BURIAL_FRACTION; TOOTH_GATE_GLSL contains 'const float TOOTH_BURIAL_FRACTION = ${glslFloat(TOOTH_BURIAL_FRACTION)};', 'uniform float uToothFilmRef;', '  if (uToothFilmRef > 0.0) return toothGate(clamp(thickness / uToothFilmRef / TOOTH_BURIAL_FRACTION, 0.0, 1.0));' before the unchanged '  return toothGate(clamp(thickness / TOOTH_BURIAL_THICKNESS, 0.0, 1.0));'; TOOTH_GATE_GLSL interpolated once via toothHelpers
    - shaders.ts SOLID_HEIGHT === '  float height = 0.5;'; SOLID_GATHER_UNIFORMS contains none of 'uniform sampler2D uPaper;', 'uniform float uSolidToothLo;', 'uniform float uSolidToothHi;'; the surface gather slice contains neither 'float height = mix(' nor 'rimClean);' (the rimClean declaration stays, unused)
    - shaders.ts PAPER_COLOUR defines 'vec3 paperColourVis(vec4 paper, vec3 base, float vis){' (tex = uTexture * vis scales both terms) and 'vec3 paperColour(vec4 paper, vec3 base){ return paperColourVis(paper, base, 1.0); }'; paperSwatchFS / paperSheetFS keep 'vec3 c = paperColour(paper, uPaperTint);'
    - shaders.ts display paper line: non-layer variants contain 'vec3 paperCol = paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(texture(uRelief, uv).x));'; layer variants contain 'paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(' and 'layerReplaceW'
    - shaders.ts display granulation: non-layer variants contain 'float gran = 1.0 + uGranulation * (0.5 - paper.g) * 2.2 * toothVisibility(texture(uRelief, uv).x);'; layer variants contain 'toothVisibility(max(texture(uRelief, uv).x, texture(uLayerRelief, uv).x))'; the filmPresence line at 435 stays; countOccurrences(SHADERS, '1.0 + uGranulation * (0.5 - paper.g) * 2.2') === 2 (coverageLifecycle pin holds)
    - shaders.ts study paper tint (surface variants) contains 'paperCol *= 1.0 + (1.0 - uFlat) * solidW * solidAmp * ((0.976 + 0.035 * solidTooth(uv) * toothVisibility('
    - shaders.ts solidSurf contains 'return amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth * toothVisibility(thickness) * (tooth - 0.5));' and 'float h = thickness * uSolidFilmScale;'; shaders.ts contains no '6.0 * toothVisibility'; reliefTooth and DECAL_RELIEF_TOOTH_WEIGHT 0.25 unchanged
    - Engine.ts contains 'import { filmReferenceFor } from ' + "'./toothGate';" (single-quoted import), 'private toothFilmRef = 0;', 'this.toothFilmRef = filmReferenceFor(b.id);', 'gl.uniform1f(p.u.uToothFilmRef, this.toothFilmRef);'; bindGather contains none of 'gl.uniform1i(p.u.uPaper!, g.bindTex(11, this.paper.tex[0]!));', 'gl.uniform1f(p.u.uSolidToothLo!, SOLID_TOOTH_LO);', 'gl.uniform1f(p.u.uSolidToothHi!, SOLID_TOOTH_HI);'; Engine no longer contains '  SOLID_TOOTH_LO,' or '  SOLID_TOOTH_HI,'; the unit-12 base bind stays
    - source count guards (run from repo root; baselines measured on HEAD feafa2335): `grep -c 'TOOTH_BURIAL_FRACTION' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT>=3]; `grep -c 'uniform float uToothFilmRef;' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT==1]; `grep -c 'uToothFilmRef' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=0 EXPECT==1]; `grep -c 'toothFilmRef' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=0 EXPECT>=3]; `grep -c 'float height = [0]\.5;' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT==1]; `grep -c 'paperColourVis' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT>=3]; `grep -c 'toothVisibility(' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=3 EXPECT>=6]; `grep -c '6\.0 \* toothVisibility' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=1 EXPECT==0]; `grep -c 'uSolidToothLo' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=1 EXPECT==0]; `grep -c 'uSolidToothHi' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=1 EXPECT==0]; `grep -c 'bindTex(11, this.paper.tex\[0\]' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=1 EXPECT==0]; `grep -c '1.0 + uGranulation \* (0.5 - paper.g) \* 2.2 \* toothVisibility' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT==1]; `grep -c '0.035 \* solidTooth(uv) \* toothVisibility' packages/efx-watercolor/src/playground/shaders.ts` [HEAD=0 EXPECT==1]
    - pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/scattering.test.ts src/playground/underlayPickup.test.ts src/playground/decalNormal.test.ts src/playground/decalRelief.test.ts src/playground/coverageLifecycle.test.ts passes
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/solidMarker.test.ts src/playground/solidTuning.test.ts src/playground/scattering.test.ts src/playground/underlayPickup.test.ts src/playground/decalNormal.test.ts src/playground/decalRelief.test.ts src/playground/coverageLifecycle.test.ts</automated>
  </verify>
  <fails_when>
    - The normalized gate is squared (film 0.25 -> tooth 0.25 instead of 0.5) or the filmRef branch is placed after / replaces the legacy raw return
    - Any display paper read is still ungated, or the display granulation gate lands before layerMix, or the filmPresence granulation at line 435 is touched
    - The gathered deposit still carries the paper height or the gather still binds the paper sampler / tooth band uniforms
    - solidSurf keeps an absolute paper term that can exceed the paint relief, or drops the paint term
    - The paper swatch / sheet colour changes (paperColour does not delegate at vis 1.0)
  </fails_when>
  <done>The v2 law is wired end-to-end (toothGate TS -> TOOTH_GATE_GLSL -> display paper reads -> Engine uToothFilmRef binding), the surface gather deposit is paper-free, the package tests listed are green, and the source count guards hold.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Retire the light-touch Replace drive and rebuild + calibrate the tooth-burial probe scene</name>
  <files>packages/efx-watercolor/src/playground/Engine.ts, packages/efx-watercolor/src/playground/brushes.ts, packages/efx-watercolor/src/playground/toothGate.ts, packages/efx-watercolor/src/playground/relief.test.ts, packages/efx-watercolor/src/playground/brushes.test.ts, app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts, app/src/components/physic-paint/view/aquarelleToolFamily.test.ts, app/src/components/physic-paint/view/brushGroupMedium.test.ts, app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts, packages/efx-watercolor/probe/medium-engine/probe.ts, packages/efx-watercolor/probe/medium-engine/run.mjs, packages/efx-watercolor/probe/medium-engine/compare.mjs, packages/efx-watercolor/probe/medium-engine/harness.test.ts</files>
  <read_first>
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md (laws 2-4, gates, risks)
    - /Users/lmarques/Dev/efx-motion-editor/.planning/quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/261221-om0-SUMMARY.md (the old measured table + failure analysis)
    - packages/efx-watercolor/src/playground/Engine.ts lines 418-426, 460-468, 558-568, 622-630, 2536-2544, 3650-3658, 3932-3940, 3960-3966, 3973-3979, 4094-4100, 4186-4199, 4220-4226, 4602-4614
    - packages/efx-watercolor/src/playground/brushes.ts lines 630-640, 660-670, 685-695, 710-720, 735-745, 760-770, 798-808, 826-836, 858-866
    - packages/efx-watercolor/src/playground/relief.test.ts lines 665-750; brushes.test.ts lines 525-790
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts lines 10-15, 100-130, 360-370, 460-470; aquarelleToolFamily.test.ts lines 95-108; brushGroupMedium.test.ts lines 120-190; aquarelleRecordState.sessionMemory.test.ts lines 405-440
    - packages/efx-watercolor/probe/medium-engine/probe.ts lines 244-290, 322, 875, 1120-1200 (LINE_* consts at 1898-1902), 1898-1902, 1977-1983, 3761, 7391, 7487-7565, 7690, 9850-9860, 10000-10070, 10571-10595, 10678-10690, 11245-11285, 11680-11780, 11915-11930, 12245-12305, 12395-12415
    - packages/efx-watercolor/probe/medium-engine/run.mjs lines 400-410, 468-485, 574-596; compare.mjs lines 290-310; harness.test.ts lines 80-90, 3545-3575, 3890-3960, 4080-4165
    - git show b9db4b8cc:packages/efx-watercolor/probe/medium-engine/probe.ts (om0 tooth-burial scene + helpers; /tmp/om0-probe-revert.diff if present holds the revert diff)
  </read_first>
  <behavior>
    - relief.test.ts Replace describe: the erode source pin is 'const replace = P.reliefReplace;'; ENGINE_SOURCE contains none of the removed drive literals listed in acceptance criteria; the erode gating pins and the owk layer-weight pins stay green; P.reliefReplace still appears exactly once in Engine.ts
    - brushes.test.ts: the eight surface bag fixtures pin reliefReplace: 0 and the pen bag stays 0
    - app tests: aquarelleBrushDefaults eight fixtures + the surface toBe(0); aquarelleToolFamily toBe(0); brushGroupMedium ACRYLIC_BAG reliefReplace 0; aquarelleRecordState.sessionMemory toBe(0)
    - harness.test.ts: the fte drive-row pins are comment-stripped expectNotContains on the removed drive symbols; a new tooth-burial describe pins every registration/helper string; the usage-tail and scenario-chain pins carry the tooth-burial clause
    - probe evidence JSON: capture shape per acceptance criteria; values meet the calibration + rows assertions
  </behavior>
  <action>
1. RED — flip the tests first: relief.test.ts Replace describe (erode pin to 'const replace = P.reliefReplace;', the fte drive test to negative pins; keep the erode gating + layer weight pins), brushes.test.ts (eight bag fixtures reliefReplace 0, comment at 544), the four app tests (fixtures + toBe(0)), harness.test.ts (fte drive-row pins to comment-stripped expectNotContains; scenario-chain, usage-tail and spread pins; new tooth-burial describe). Run the package + app tests and confirm the new assertions fail.
2. Engine.ts law 4 — remove the light-touch Replace drive completely: the drive field on the HeldDab record (line 422) and the two drive fields on the Stroke record (lines 463-464), the three replace-speed consts and their comment (lines 562-564), the speed-drive helper and its comment (lines 625-627), the per-sample drive reset/assignment (3936-3938), the replace-speed EMA line (3963), the per-sample drive assignment in the segment loop (3976), the dab snapshot field (4098), the destructure tail (4189), the dab carry line (4197), the restore line (4223), and the two Stroke literal initializer fields (2540 and 3654 — the drive fields listed between sizePr and carry). Replace the per-dab replace expression at 4610 with 'const replace = P.reliefReplace;' and rewrite the fte comment above it to the owk law (manual Replace only; zero skips the erode, byte-identical neutral). The erode path stays untouched: 'if (replace > 0) {', bristleReliefErode / reliefErode, the layer per-texel weight, bristleLayerInk's uReplaceW bind.
3. brushes.ts — set the eight Medium surface presets' reliefReplace default to 0 (lines 637, 666, 690, 716, 741, 765, 804, 832); the pen preset at 862 stays 0.
4. Package + app test updates — brushes.test.ts: eight bag fixtures reliefReplace 0, comment at 544 updated; app aquarelleBrushDefaults.test.ts (line 13 comment; fixtures at 128/147/166/187/207/226/247/267 -> 0; line 367 toBe(0)), aquarelleToolFamily.test.ts line 103 toBe(0), brushGroupMedium.test.ts line 134 ACRYLIC_BAG reliefReplace 0 (PEN_BAG at 185 stays), aquarelleRecordState.sessionMemory.test.ts line 435 toBe(0). Leave params/mediums/AquarelleGlobalsPanel/physicsPaintRightPanelPaperSingleHome/PhysicsPaintTopBar/mediumSelection tests untouched (the canonical key, the Render row and the owk law stay).
5. probe.ts fte removal — delete the fte drive helpers at 10028-10070 (the speed sweep list, the drive entry builder, the pen-pressure-ramp line builder, the speed-sweep line builder and their comments), the capture type's two drive-row fields (11270-11279), and the pair scene's drive rows block (11682-11744: the drive Y setup, the pen-ramp and speed-sweep loop, the two capture keys). Keep reliefReplacePairEntry, reliefReplacePairBox, RELIEF_REPLACE_PAIR_ROWS, the pair scene itself, and straightLine's default p = 0.75 (the pair rows pin straightLine(y, 0)).
6. tooth-burial v2 registration in probe.ts — import { TOOTH_BURIAL_FRACTION, TOOTH_BURIAL_THICKNESS, filmReferenceFor, toothVisibility } from '../../src/playground/toothGate' beside the brushBridge import (line 256); extend the bristles import block (274-287) with SOLID_TOOTH_LO, SOLID_TOOTH_HI, DEFAULT_SOLID_TUNING. resolvedBrush chain (10571-10595): insert ': scenario === 'tooth-burial' ? 'bristle-acrylic'' before ': undefined'. solidScene (10681): append ' || scenario === 'tooth-burial''. Declare 'let toothBurialCapture: { ... } | null = null' beside 11249 with the v2 capture shape (acceptance criteria). Insert the scene block 'if (scenario === 'tooth-burial') { ... }' after the pair scene block (ends ~11746, before the '// 2026-12-07: the Render tab's sampler rows' comment). Shared loop skip: add 'if (scenario === 'tooth-burial') return' after the relief-replace-pair skip (11774). visibleAlpha chain (11923-11924): append ' || scenario === 'tooth-burial''. Report: 'const toothBurialReport = scenario === 'tooth-burial' && toothBurialCapture !== null ? toothBurialCapture : {}' beside 12254; spread '...toothBurialReport,' after '...reliefReplacePairReport,' (12298). readScenario chain (12402): append " && raw !== 'tooth-burial'". Message (12408): insert '"tooth-burial", ' before '"edge-rim"'.
7. Rebuild the om0 scene helpers — recover the om0 text from git commit b9db4b8cc (git show b9db4b8cc:packages/efx-watercolor/probe/medium-engine/probe.ts) or /tmp/om0-probe-revert.diff if present, and re-apply with these v2 changes: toothBurialParams, toothBurialBandRaster, TOOTH_BURIAL_BANDS, TOOTH_BURIAL_BAND_HALF, TOOTH_BURIAL_FALLBACK_BANDS, TOOTH_BURIAL_REPEAT_COUNTS, TOOTH_BURIAL_REPEAT_HALF, toothBurialPaperG, toothBurialFilmShape, toothBurialBoxDiff come back verbatim; toothBurialEntry gains an explicit pressure parameter (points: straightLine(LINE_Y, pressure)); add toothBurialDominance(thickness, paperG, box, filmRef, paperDepth) returning { texels, paintGradient, paperGradient, ratio, filmFloor, bareTooth }: qualifying texels are thickness / filmRef >= 0.25, mapped tooth = clamp((paperG - SOLID_TOOTH_LO) / (SOLID_TOOTH_HI - SOLID_TOOTH_LO), 0, 1), paintHeight = thickness, paperHeight = thickness * paperDepth * toothVisibility(thickness, filmRef) * (tooth - 0.5), both gradients are mean absolute neighbour differences over both axes on the same qualifying neighbour pairs, ratio = paintGradient > 0 ? paperGradient / paintGradient : 0, filmFloor = 0.25 * filmRef, bareTooth = toothVisibility(0, filmRef). The scene's default brush fallback is 'bristle-acrylic'.
8. Scene phases (v2) — Phase A: one FULL-PRESSURE stroke (toothBurialEntry(toothBrushId, strokeSize, 1)), surfacePrecisionReport, full-sheet thickness read + the seed-toggle emboss classification exactly as om0, and ADD the repeat-box measurements: repeatBoxPx { x0: Math.floor(0.3 * sheet), x1: Math.ceil(0.7 * sheet), y0: Math.floor((LINE_Y - TOOTH_BURIAL_REPEAT_HALF) * sheet), y1: Math.ceil((LINE_Y + TOOTH_BURIAL_REPEAT_HALF) * sheet) }, repeatPaperG = toothBurialPaperG(engine, repeatBoxPx), box thickness via readHalf(..., repeatBoxPx) + fromHalf -> paperFree = toothBurialFilmShape(boxThickness, repeatPaperG, repeatBoxPx, burialRaw, toothFilmRef) and dominance = toothBurialDominance(boxThickness, repeatPaperG, repeatBoxPx, toothFilmRef, DEFAULT_SOLID_TUNING.paperDepth). Phase B colour bands + fallback rows as om0 (bands thin filmRef * 0.1 / half filmRef * 0.5 / thick filmRef; box x 0.15..0.85, y band ± 0.05; fallback with brush 'round'). NEW Phase C light single stroke: adapter.resetSheet(), pinStrokeStart, one stroke at pressure 0.25 (toothBurialEntry(..., 0.25)), settle, surfacePrecisionReport -> light { pressure: 0.25, coveredTexels: report.coveredTexels, medianThickness: report.medianFilm, reliefPeak: report.reliefPeak, tooth: toothVisibility(report.medianFilm, toothFilmRef) }. Phase D accumulation: adapter.resetSheet(), pinStrokeStart, repeatBoxPx + repeatPaperG, loop TOOTH_BURIAL_REPEAT_COUNTS painting entries at pressure 0.25 with mutationId LINE_MUTATION_ID + paintedStrokes, each count read the box + filmShape -> repeat rows (om0 Phase C logic, pressure 0.25). Capture fields per acceptance criteria (filmDistribution extended with toothAtMedian / toothAtP90 / toothAtP99 computed with the shipped toothVisibility; calibratedRef = Number((2 * medianFilm).toPrecision(4)); calibrationError = Math.abs(toothFilmRef - calibratedRef) / calibratedRef; plus paperFree, dominance, light).
9. run.mjs / compare.mjs / harness.test.ts — run.mjs: append '|tooth-burial' to the usage alternation at 404; append " && scenarioRaw !== 'tooth-burial'" to the validation chain at 478; insert '"tooth-burial", ' before '"edge-rim"' in the message at 480; after the relief-replace-pair default-size line (594) add "if (scenarioRaw === 'tooth-burial' && sizeRaw === undefined) size = 1024". compare.mjs: append " ||\n    data.scenario === 'tooth-burial'" to the bristle predicate (296-304). harness.test.ts: update the two chain-tail pins (3556-3557) to end "... && raw !== 'relief-replace-pair' && raw !== 'tooth-burial')" / "... && scenarioRaw !== 'relief-replace-pair' && scenarioRaw !== 'tooth-burial')"; update the usage-tail pin (3935) and the pair describe usage-tail pin (4137) to end '...|relief-replace-pair|tooth-burial]'; add 'tooth-burial' to the for-loop list (3950); add '...toothBurialReport,' to the spread pins (~4095); replace the fte drive-rows test (4145-4155) with comment-stripped expectNotContains on the removed drive symbols; add a tooth-burial describe pinning the registration/helper strings in acceptance criteria.
10. Calibrate — run the scene for each of the eight ids: node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial-<id> --scenario tooth-burial --brush <id> (the scene default sheet is 1024; run.mjs rebuilds the bundle). From /tmp/medium-engine/tooth-burial-<id>.json read filmDistribution.medianFilm and set MEDIUM_FILM_REFERENCE[id] = Number((2 * medianFilm).toPrecision(4)) in toothGate.ts (replace the 0.01 seeds). The deposit is display-independent, so one measurement pass per id is exact; re-run all eight with the final table and confirm calibrationError <= 0.01 for each.
11. Assert — for the default brush run (--brush bristle-acrylic; also confirm omitting --brush resolves bristle-acrylic), assert the checks in acceptance criteria from /tmp/medium-engine/tooth-burial-bristle-acrylic.json with a node -e one-liner (not committed), and loop the eight JSON files for the table guard (filmRef === calibratedRef within 1%).
12. Neutral identity + guards — run node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity, then node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity -> PASS; then the source count guards in acceptance criteria.
  </action>
  <acceptance_criteria>
    - Engine.ts contains none of: 'const replace = P.reliefReplace * s.replaceDrive;', 'REPLACE_SPEED_SMOOTHING', 'REPLACE_SPEED_LO', 'REPLACE_SPEED_HI', 'function speedDrive(', 's.replaceSpeed', 's.replaceDrive', 'replaceSpeed: 0,', 'replaceDrive: s.replaceDrive,', 'replaceDrive = s.replaceDrive', 'replaceDrive = dab.replaceDrive', 's.replaceDrive = replaceDrive;', 'replaceDrive: number;'; contains 'const replace = P.reliefReplace;'; P.reliefReplace occurs exactly 1 time; the 'if (replace > 0) {' gate, both erode calls and the layer weight pins stay
    - brushes.ts contains zero 'reliefReplace: 100,' and nine 'reliefReplace: 0,' (eight surface presets + the pen preset)
    - relief.test.ts erode pin is 'const replace = P.reliefReplace;'; the drive negative pins are comment-stripped or literal per above; the owk test 'P.reliefReplace' count === 1 stays
    - brushes.test.ts eight bag fixtures reliefReplace: 0; app tests: aquarelleBrushDefaults.ts fixtures -> 0 and line 367 toBe(0), aquarelleToolFamily toBe(0), brushGroupMedium line 134 reliefReplace: 0, aquarelleRecordState.sessionMemory line 435 toBe(0)
    - probe.ts contains none of: 'RELIEF_REPLACE_SWEEP_SPEEDS', 'reliefReplaceDriveEntry', 'pressureRampLine', 'speedSweepLine', 'penRamp', 'speedSweep'; keeps 'function reliefReplacePairEntry(', 'points: straightLine(y, 0),', 'function straightLine(y: number, p = 0.75): readonly AquarellePoint[] {'
    - probe.ts tooth-burial registration: "import {" + toothGate names from '../../src/playground/toothGate'; "scenario === 'tooth-burial' ? 'bristle-acrylic'"; "|| scenario === 'tooth-burial'" in solidScene, visibleAlpha and the shared-loop skip; "if (scenario === 'tooth-burial') {"; 'let toothBurialCapture'; "const toothBurialReport = scenario === 'tooth-burial' && toothBurialCapture !== null ? toothBurialCapture : {}"; '...toothBurialReport,'; "raw !== 'tooth-burial'" in readScenario; '"tooth-burial", ' in the message
    - probe.ts helper pins: 'function toothBurialParams(', 'function toothBurialEntry(', 'function toothBurialBandRaster(', 'function toothBurialBoxDiff(', 'function toothBurialFilmShape(', 'function toothBurialDominance(', 'const TOOTH_BURIAL_BANDS', 'const TOOTH_BURIAL_REPEAT_COUNTS = [1, 2, 4, 8] as const', 'DEFAULT_SOLID_TUNING.paperDepth'
    - probe.ts capture shape: { brush, filmRef, burialRaw, calibratedRef, calibrationError, filmDistribution: { reliefPeak, medianFilm, filmP90, filmP99, coveredTexels, toothAtMedian, toothAtP90, toothAtP99 }, paperFree: { texels, coveredTexels, meanThickness, peakThickness, thicknessStd, paperCorr, paperSlope, paperModulation, belowBurialFraction, meanToothVisibility, gradient }, dominance: { texels, paintGradient, paperGradient, ratio, filmFloor, bareTooth }, emboss: { seedA, seedB, buriedInteriorTexels, buriedInteriorDifferingBytes, thinRimTexels, thinRimDifferingBytes }, colourSeed: { buriedInteriorTexels, buriedInteriorDifferingBytes, thinRimTexels, thinRimDifferingBytes }, colour: Array<{ name, thickness, tooth, differingBytes, maxAbsDelta, texels }>, fallbackFilmRef, fallbackRows: Array<{ name, thickness, tooth, differingBytes, maxAbsDelta, texels }>, light: { pressure, coveredTexels, medianThickness, reliefPeak, tooth }, repeat: Array<{ strokes, texels, coveredTexels, meanThickness, peakThickness, thicknessStd, paperCorr, paperSlope, paperModulation, belowBurialFraction, meanToothVisibility, gradient }> }
    - run.mjs contains "scenarioRaw !== 'tooth-burial'", '"tooth-burial", ', 'solid-emboss-pair|relief-replace-pair|tooth-burial]', "scenarioRaw === 'tooth-burial' && sizeRaw === undefined"; compare.mjs contains "data.scenario === 'tooth-burial'"; harness.test.ts contains the updated chain-tail pins, the tooth-burial describe pins ('if (scenario === 'tooth-burial') {', 'if (scenario === 'tooth-burial') return', 'let toothBurialCapture', "scenario === 'tooth-burial' ? 'bristle-acrylic'", 'filmReferenceFor', 'function toothBurialParams(', 'function toothBurialEntry(', 'function toothBurialDominance(', 'function toothBurialFilmShape(', 'const TOOTH_BURIAL_BANDS', '...toothBurialReport,') and the fte drive symbols are comment-stripped expectNotContains
    - toothGate.ts MEDIUM_FILM_REFERENCE: all eight entries replaced with the measured Number((2 * medianFilm).toPrecision(4)) values (no 0.01 seed left)
    - default-brush probe JSON (tooth-burial-bristle-acrylic): brush === 'bristle-acrylic'; filmRef > 0; burialRaw === 0.5 * filmRef; calibratedRef === Number((2 * medianFilm).toPrecision(4)); calibrationError <= 0.01; filmDistribution.medianFilm > 0, coveredTexels > 0, toothAtMedian <= 1e-4, toothAtP90 === 0, toothAtP99 === 0; paperFree.coveredTexels > 0 and Math.abs(paperFree.paperCorr) <= 0.1; dominance.texels > 0, dominance.filmFloor === 0.25 * filmRef, dominance.paperGradient <= dominance.paintGradient, dominance.bareTooth === 1; emboss.buriedInteriorTexels > 0 with buriedInteriorDifferingBytes === 0 and thinRimTexels > 0 with thinRimDifferingBytes > 0; colourSeed buried interior differing bytes === 0 and thin rim > 0; colour rows names ['bare','thin','half','thick'] with tooth [=== 1, > 0.5, === 0, === 0] and differingBytes [> 0, > 0, === 0, === 0]; fallbackFilmRef === 0, fallbackRows legacy-thin tooth === 0.5 with differingBytes > 0 and legacy-buried tooth === 0 with differingBytes === 0; light.pressure === 0.25, light.coveredTexels > 0, light.medianThickness > 0, light.tooth > 0 and < 1; repeat length 4 with strokes [1, 2, 4, 8], meanThickness strictly increasing, meanToothVisibility strictly decreasing, last meanToothVisibility <= 0.05
    - eight-brush table guard: for every id in MEDIUM_FILM_REFERENCE, the /tmp/medium-engine/tooth-burial-<id>.json filmRef > 0 and Math.abs(filmRef - calibratedRef) / calibratedRef <= 0.01 and medianFilm > 0
    - neutral identity: node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity exits 0 (PASS)
    - source count guards (repo root; HEAD baselines): `grep -c 'REPLACE_SPEED_' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=5 EXPECT==0]; `grep -c 'speedDrive' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=3 EXPECT==0]; `grep -c 's.replaceSpeed' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=3 EXPECT==0]; `grep -c 's.replaceDrive' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=7 EXPECT==0]; `grep -c 'replaceSpeed: 0,' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=2 EXPECT==0]; `grep -c 'replaceDrive' packages/efx-watercolor/src/playground/Engine.ts` [HEAD>=8 EXPECT==0]; `grep -c 'const replace = P\.reliefReplace;' packages/efx-watercolor/src/playground/Engine.ts` [HEAD=0 EXPECT==1]; `grep -c 'reliefReplace: 100,' packages/efx-watercolor/src/playground/brushes.ts` [HEAD=8 EXPECT==0]; `grep -c 'reliefReplace: 0,' packages/efx-watercolor/src/playground/brushes.ts` [HEAD=1 EXPECT==9]; `grep -c 'reliefReplaceDriveEntry' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=7 EXPECT==0]; `grep -c 'pressureRampLine\|speedSweepLine' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=4 EXPECT==0]; `grep -c 'RELIEF_REPLACE_SWEEP_SPEEDS' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=2 EXPECT==0]; `grep -c 'penRamp' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=3 EXPECT==0]; `grep -c 'speedSweep' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=6 EXPECT==0]; `grep -c 'tooth-burial' packages/efx-watercolor/probe/medium-engine/probe.ts` [HEAD=0 EXPECT>=1]
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/brushes.test.ts src/playground/toothGate.test.ts probe/medium-engine/harness.test.ts && pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts</automated>
  </verify>
  <fails_when>
    - Any Removed drive literal survives in Engine.ts, or the owk manual Replace law (P.reliefReplace, the erode gate, the layer weight) is altered
    - A non-Medium preset or the manual Render Replace row / canonical key is changed
    - The tooth-burial scene is registered with the raw squared gate, with the pressure-invariant solid brush as default, or with the om0 deposit mechanisms (uReliefSnap / gather gate / beginBristles blit) reintroduced
    - The calibration table keeps a 0.01 seed, or any brush's calibrationError exceeds 0.01, or toothAtMedian > 1e-4 / toothAtP90 or toothAtP99 !== 0
    - paperFree |paperCorr| > 0.1 (deposit still paper-shaped), dominance fails (paperGradient > paintGradient), or the accumulation row does not end at meanToothVisibility <= 0.05
    - neutral-identity compare fails (reliefReplace 0 must be byte-identical)
  </fails_when>
  <done>Law 4 shipped (presets 0, drive gone, manual Replace intact), the tooth-burial v2 scene is registered and pinned, all eight MEDIUM_FILM_REFERENCE entries are calibrated and pass the guard, the probe rows pass every assertion, and neutral identity compares PASS.</done>
</task>

<task type="auto">
  <name>Task 3: Skill docs, full gate matrix, SUMMARY with the measured table and the 11 live UAT rows</name>
  <files>.claude/skills/efx-studio-paint/SKILL.md, .claude/skills/efx-paint-decal-relief/SKILL.md, .claude/skills/efx-paint-decal-relief/references/decal-relief.md, .claude/skills/efx-paint-emboss-light/SKILL.md, .claude/skills/efx-paint-solid-bristle/SKILL.md, .claude/skills/efx-paint-solid-bristle/references/surface-law.md, .claude/skills/efx-paint-solid-bristle/references/solid-tuning.md, .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md, .claude/skills/efx-paint-solid-bristle/references/verification-gates.md, .claude/skills/efx-paint-solid-bristle/references/shared-engine.md, .planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md</files>
  <read_first>
    - .claude/skills/efx-studio-paint/SKILL.md lines 1-10, 65-100, 140-160
    - .claude/skills/efx-paint-decal-relief/SKILL.md lines 1-10, 35-50, 105-140, 155-180; references/decal-relief.md lines 1-120
    - .claude/skills/efx-paint-emboss-light/SKILL.md lines 1-10, 20-110, 160-220
    - .claude/skills/efx-paint-solid-bristle/SKILL.md; references/surface-law.md lines 1-60; references/solid-tuning.md lines 15-40; references/seams-and-files.md; references/verification-gates.md lines 55-80; references/shared-engine.md
    - /Users/lmarques/Dev/efx-motion-editor/SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md (Acceptance table rows 1-11, Gates, Non-goals)
  </read_first>
  <action>
1. Update the four skill families to the v2 law (standards-style, keyword-rich, no incident prose): efx-studio-paint SKILL.md (description at 3, the paper tooth bullet at 69-83, the summary table row at 95, the debugging item 8 at 147-152): paper-free surface deposit (SOLID_HEIGHT constant; gather carries no paper sampler/tooth-band uniforms), display-only tooth gated by toothVisibility(thickness, filmRef) with the UNSQUARED normalized film gate (TOOTH_BURIAL_FRACTION 0.5; MEDIUM_FILM_REFERENCE calibrated from a full-pressure p = 1.0 stroke; filmReferenceFor; uToothFilmRef bound from Engine.setBrush/drawDisplay; raw 0.008 fallback for watercolor/Pen 1B/unknown ids), the five gated reads (reliefTooth, solidSurf relative term, paperColourVis, display granulation via granGate, study tint), the manual-only Replace (presets 0, drive retired, Render row + owk law stay). efx-paint-decal-relief SKILL.md (3, 41, 46, 113, the tooth law section at 121-138, the seams table 160-161, gates 174) + references/decal-relief.md (10, 29, 50-51, 55, 103). efx-paint-emboss-light SKILL.md (description at 3 drops the fte drive; 28-30; rewrite the Progressive Replace section at 58-103 to manual Replace only; table row 166; gates/UAT 178-217). efx-paint-solid-bristle SKILL.md + references/surface-law.md (12-13, 36-44), references/solid-tuning.md (23, 31), references/seams-and-files.md, references/verification-gates.md (67-68), references/shared-engine.md. Record the documented limits: bristle-solid / bristle-solid-paint are pressure-invariant (calibrated, not used for the light/accumulation rows); watercolor and Pen 1B keep the raw gate; the layer granulation gate uses the max of the two relief channels (reliefAt is not yet in scope before layerMix); the law-3 fallback lever SOLID_PAPER_RELIEF_WEIGHT if the 0.4 weight fails dominance; the probe ink-parity bundle is stale and out of scope.
2. Run the full gate matrix in order (package build first — the app consumes dist): pnpm --dir packages/efx-watercolor run build; pnpm --dir packages/efx-watercolor run check; pnpm --dir packages/efx-watercolor exec vitest run (never watch); pnpm --dir app exec vitest run; pnpm --dir app exec tsc --noEmit. Re-run the tooth-burial assertion on the eight JSON files and the neutral-identity compare if any source changed since Task 2.
3. Write 261221-vac-SUMMARY.md: the measured MEDIUM_FILM_REFERENCE table (all eight ids with medianFilm and the ref = Number((2 * medianFilm).toPrecision(4))), the probe rows (filmDistribution incl. toothAtMedian/toothAtP90/toothAtP99, paperFree paperCorr, dominance paintGradient vs paperGradient + ratio + bareTooth, emboss + colourSeed seed-toggle rows, colour rows, fallback rows, light row, repeat rows 1/2/4/8), the calibrationError guard, the neutral-identity result, the gate results, the documented limits, and the 11 live UAT rows from the SPEC acceptance table (1 big-pressure Medium smooth paint no grain; 2 light single stroke grain weaker; 3 pressure ramp fades to 0; 4 stacked light strokes accumulate and bury; 5 high-pressure stroke beside a stack both smooth and paint relief stronger; 6 thick stroke feathered edge grain returns; 7 bare paper full tooth unchanged; 8 watercolor unchanged; 9 light stroke over a bump accumulates, Replace row 0 inert; 10 Replace row set by hand planes relief; 11 leave/reopen + forced re-render live = committed = export), each naming its surface (Studio paint / Studio Render tab / Studio paper) and marked PENDING — nothing DONE before live UAT.
  </action>
  <acceptance_criteria>
    - All four skill families updated with laws 1-4, the calibrated gate procedure, the probe scene rows, and the documented limits
    - Gate matrix green: pnpm --dir packages/efx-watercolor run build; pnpm --dir packages/efx-watercolor run check; pnpm --dir packages/efx-watercolor exec vitest run; pnpm --dir app exec vitest run; pnpm --dir app exec tsc --noEmit
    - .planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md exists with the eight-row measured table, the probe numbers, the gate results and the 11 UAT rows each marked PENDING with its surface named
    - No source or test file changed in this task except none (docs + SUMMARY only)
  </acceptance_criteria>
  <verify>
    <automated>pnpm --dir packages/efx-watercolor run build && pnpm --dir packages/efx-watercolor run check && pnpm --dir packages/efx-watercolor exec vitest run && pnpm --dir app exec vitest run && pnpm --dir app exec tsc --noEmit</automated>
  </verify>
  <fails_when>
    - Any gate fails
    - The SUMMARY omits the measured table, a probe row, or any of the 11 UAT rows, or marks a UAT row DONE
  </fails_when>
  <done>The skill docs carry the v2 law, the full gate matrix is green, and the SUMMARY records the measured table, probe rows and the 11 PENDING live UAT rows.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| response id -> display gate | Engine.setBrush maps an arbitrary brush id (persisted strokes replay) to a film reference via filmReferenceFor — an unknown/foreign id must not yield a non-finite or negative reference |
| thickness texels -> toothVisibility | relief-field texels (float16 readback; non-finite/negative values reachable from NaN deposits) feed the display gate |
| Engine -> display uniforms | uToothFilmRef is a float uniform bound per draw; a missing bind would leave a stale reference |
| probe harness -> evidence JSON | the tooth-burial capture feeds the calibration table and the SUMMARY — a misparsed scene could report a false pass |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261221-vac-01 | Tampering | toothVisibility / filmReferenceFor (toothGate.ts) | high | mitigate | non-finite thickness fails closed to 0; filmRef only used when finite and > 0; unknown id -> 0 -> raw 0.008 gate; unit tests pin NaN/Infinity/negative/'toString' cases |
| T-261221-vac-02 | Denial of service | display shader uniform/sampler budget | medium | mitigate | uToothFilmRef is a scalar uniform (no new sampler); the removed gather sampler frees unit 11; TOOTH_GATE_GLSL stays interpolated once via toothHelpers (pinned) |
| T-261221-vac-03 | Tampering | paperColour / paperColourVis (shaders.ts) | medium | mitigate | paperSwatchFS / paperSheetFS keep the ungated vis-1.0 delegate so no paper-facing swatch changes; display-only scaling pinned in relief/scattering tests |
| T-261221-vac-04 | Spoofing | Engine brush id -> film reference | medium | mitigate | the reference comes only from filmReferenceFor(b.id) in setBrush; no canonical param/UI path writes it; unknown ids fall to the legacy gate (pinned) |
| T-261221-vac-05 | Tampering | surface gather deposit law | high | mitigate | SOLID_HEIGHT constant 0.5 pinned; neutral/extended gathers stay byte-identical (solidMarker pins); the three gather uniform removals pinned negative; the probe paper-free row bounds abs(paperCorr) <= 0.1 |
| T-261221-vac-06 | Repudiation | Replace retirement (Engine / brushes / probe) | medium | mitigate | drive symbols pinned absent; the manual Replace law (P.reliefReplace, Render row, record key, owk layer weight) pinned present; the pair scene stays green; neutral identity compares against the committed baseline |
| T-261221-vac-07 | Tampering | calibration evidence (probe.ts / SUMMARY) | low | accept | the calibration reproduces from the committed probe scene; assertions check calibrationError <= 0.01 and the tooth quantiles; the measured table is recorded in the SUMMARY; no runtime trust decision depends on it |
| T-261221-vac-SC | Tampering | npm/pip/cargo installs | high | mitigate | no new dependency in this quick (no package.json change); no package-manager install task exists |
</threat_model>

<verification>
- Package gates: pnpm --dir packages/efx-watercolor run build; pnpm --dir packages/efx-watercolor run check; pnpm --dir packages/efx-watercolor exec vitest run (never watch)
- App gates: pnpm --dir app exec vitest run; pnpm --dir app exec tsc --noEmit (after the package build — the app consumes dist)
- Probe: node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial-bristle-acrylic --scenario tooth-burial --brush bristle-acrylic, assert the JSON rows (Task 2 acceptance criteria); one run per Medium response for the calibrated table (filmRef === Number((2 * medianFilm).toPrecision(4)) within 1%); node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity -> PASS
- Source pins: the paper-free SOLID_HEIGHT, the paperColourVis / granulation / study-tint gates, the unsquared normalized gate + table, the Medium presets reliefReplace 0, the drive symbols absent, the Render Replace row still present (existing app pins)
- Live UAT rows 1-11: recorded PENDING in the SUMMARY (human, --validate)
</verification>

<success_criteria>
- Laws 1-4 implemented exactly per SPECS/v2.2.1/GSD-QUICK-PROMPT-06-paper-tooth-v2.md, with the planner decisions in the objective honored (relative solidSurf, unsquared gate, bristle-acrylic default, calibration rule, no om0 deposit mechanisms)
- MEDIUM_FILM_REFERENCE holds the eight measured values (full-pressure p = 1.0 stroke, ref = Number((2 * medianFilm).toPrecision(4))), calibrationError <= 0.01 for every response, toothAtMedian <= 1e-4, toothAtP90/P99 === 0
- The tooth-burial probe rows pass every assertion: paper-free deposit |paperCorr| <= 0.1, dominance paperGradient <= paintGradient + bareTooth === 1, emboss/colour seed-toggle rows, light p = 0.25 tooth > 0, accumulation 1/2/4/8 monotonic thickness up / tooth down to <= 0.05, legacy fallback rows, neutral-identity compare PASS
- All package + app gates green (build, check, vitest run, app tsc --noEmit)
- Skill docs updated; SUMMARY written with the measured table, the probe rows, the gate results and the 11 live UAT rows PENDING
</success_criteria>

<output>
Create `.planning/quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/261221-vac-SUMMARY.md` when done
</output>
